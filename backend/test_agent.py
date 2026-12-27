import unittest
from types import SimpleNamespace
from unittest.mock import patch

from backend.agent import AgentService, deterministic_plan
from backend.main import app
from fastapi.testclient import TestClient


class FakeResponses:
    def __init__(self, calls):
        self.calls = calls
        self.index = 0

    def create(self, **_kwargs):
        if self.index < len(self.calls):
            name, arguments = self.calls[self.index]
            self.index += 1
            call = SimpleNamespace(type="function_call", name=name, arguments=arguments, call_id=f"call-{self.index}")
            return SimpleNamespace(id=f"response-{self.index}", output=[call], output_text="")
        return SimpleNamespace(id=f"response-{self.index}", output=[], output_text="Tool workflow complete")


class FakeClient:
    def __init__(self, calls):
        self.responses = FakeResponses(calls)


class RateLimitError(Exception):
    pass


class RateLimitedClient:
    class Responses:
        def create(self, **_kwargs):
            raise RateLimitError("free-tier rate limit")

    responses = Responses()


class AgentWorkflowTests(unittest.TestCase):
    def test_fallback_asks_for_missing_fields_and_is_labeled(self):
        result = deterministic_plan({"message": "Take me to cardiology"})
        self.assertEqual(result["mode"], "deterministic-fallback")
        self.assertIn("Deterministic fallback active", result["fallback_label"])
        self.assertIn("start", result["clarification"])

    def test_fallback_executes_actual_tools_and_keeps_accessibility_unverified(self):
        result = deterministic_plan({"message": "I use a wheelchair from reception to cardiology"})
        self.assertEqual([event["tool"] for event in result["events"]], ["fallback_parse_request", "check_accessibility", "plan_route", "calculate_backup_route"])
        self.assertFalse(result["verified"])
        self.assertIn(result["route_status"], {"resilient", "fragile"})

    def test_clientless_service_uses_explicit_fallback(self):
        result = AgentService(client=None, enable_llm=False).plan({"message": "I use crutches from reception to radiology"})
        self.assertEqual(result["mode"], "deterministic-fallback")
        self.assertTrue(result["events"])

    def test_llm_tool_loop_executes_function_calls_and_records_outcomes(self):
        client = FakeClient([
            ("check_accessibility", '{"start":"reception","destination":"cardiology","profile":"wheelchair"}'),
            ("plan_route", "{}"),
            ("calculate_backup_route", "{}"),
        ])
        result = AgentService(client=client).plan({"message": "route request"})
        self.assertEqual(result["mode"], "llm-tool-calling")
        self.assertEqual([event["tool"] for event in result["events"]], ["check_accessibility", "plan_route", "calculate_backup_route"])
        self.assertEqual(result["route_status"], "resilient")
        self.assertIn("outcome", result["events"][1])

    def test_live_completion_guardrail_adds_missing_backup_tool(self):
        client = FakeClient([
            ("check_accessibility", '{"start":"reception","destination":"radiology","profile":"wheelchair"}'),
            ("plan_route", "{}"),
        ])
        result = AgentService(client=client).plan({"message": "route request", "start": "reception", "destination": "radiology", "profile": "wheelchair"})
        self.assertEqual(result["mode"], "llm-tool-calling")
        self.assertEqual([event["tool"] for event in result["events"]], ["check_accessibility", "plan_route", "calculate_backup_route"])
        self.assertEqual(result["route_status"], "resilient")

    def test_barrier_tool_is_executed_before_replanning(self):
        client = FakeClient([
            ("report_barrier", '{"barrier_type":"lift","location":"lift-b-0"}'),
            ("check_accessibility", '{"start":"reception","destination":"cardiology","profile":"wheelchair"}'),
            ("plan_route", "{}"),
            ("calculate_backup_route", "{}"),
        ])
        result = AgentService(client=client).plan({"message": "the lift is broken"})
        self.assertEqual([event["tool"] for event in result["events"]], ["report_barrier", "check_accessibility", "plan_route", "calculate_backup_route"])
        self.assertNotIn("lift-b-0", result["primary"]["node_ids"])

    def test_explicit_barrier_is_not_applied_twice_by_llm(self):
        client = FakeClient([
            ("report_barrier", '{"barrier_type":"lift","location":"lift-a-0"}'),
            ("check_accessibility", '{"start":"reception","destination":"radiology","profile":"wheelchair"}'),
            ("plan_route", "{}"),
            ("calculate_backup_route", "{}"),
        ])
        result = AgentService(client=client).plan({
            "message": "Lift B is broken; replan.",
            "start": "reception",
            "destination": "radiology",
            "profile": "wheelchair",
            "barrier_type": "lift",
            "barrier_location": "lift-b-0",
        })
        self.assertEqual([event["tool"] for event in result["events"]], ["report_barrier", "check_accessibility", "plan_route", "calculate_backup_route"])
        self.assertEqual(result["primary"]["node_ids"][2], "lift-a-0")
        self.assertEqual(result["route_status"], "fragile")

    def test_health_and_plan_http_contract(self):
        with patch.dict("os.environ", {"OPENAI_API_KEY": "", "GROQ_API_KEY": "", "LLM_PROVIDER": "groq"}):
            client = TestClient(app)
            self.assertEqual(client.get("/health").status_code, 200)
            response = client.post("/agent/plan", json={"message": "I use a wheelchair from reception to cardiology"})
            self.assertEqual(response.status_code, 200)
            self.assertEqual(response.json()["mode"], "deterministic-fallback")
            self.assertFalse(response.json()["verified"])

    def test_provider_rate_limit_is_labeled_and_falls_back(self):
        service = AgentService(client=RateLimitedClient())
        service.provider = "groq"
        result = service.plan({"message": "I use a wheelchair from reception to radiology"})
        self.assertEqual(result["mode"], "deterministic-fallback")
        self.assertIn("rate limit", result["fallback_label"].lower())
        self.assertFalse(result["verified"])


if __name__ == "__main__":
    unittest.main()
