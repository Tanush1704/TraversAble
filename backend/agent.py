"""Server-side LLM orchestration with deterministic tool execution."""

from __future__ import annotations

import json
import os
import re
from pathlib import Path
from typing import Any, List, Optional

from dotenv import load_dotenv

from .tools import TOOL_FUNCTIONS

load_dotenv(Path(__file__).resolve().parents[1] / ".env")

TOOL_DEFINITIONS = [
    {"type": "function", "name": "check_accessibility", "description": "Check simulated accessibility metadata for a journey before routing. Always call this first.", "parameters": {"type": "object", "properties": {"start": {"type": "string"}, "destination": {"type": "string"}, "profile": {"type": "string", "enum": ["wheelchair", "crutches"]}}, "required": ["start", "destination", "profile"], "additionalProperties": False}},
    {"type": "function", "name": "plan_route", "description": "Calculate the deterministic accessible primary route after accessibility checks.", "parameters": {"type": "object", "properties": {}, "additionalProperties": False}},
    {"type": "function", "name": "calculate_backup_route", "description": "Calculate a genuinely independent accessible backup route.", "parameters": {"type": "object", "properties": {}, "additionalProperties": False}},
    {"type": "function", "name": "report_barrier", "description": "Record a broken lift or blocked corridor and trigger replanning.", "parameters": {"type": "object", "properties": {"barrier_type": {"type": "string", "enum": ["lift", "corridor"]}, "location": {"type": "string"}}, "required": ["barrier_type", "location"], "additionalProperties": False}},
]

INSTRUCTIONS = """You are TraversAble, an accessibility navigation agent for one fictional simulated hospital. Extract start, destination, and mobility profile from the user's request. Ask for clarification in your final response when any required field is missing. When fields are present, call check_accessibility first, then plan_route, then calculate_backup_route. If a barrier is reported, call report_barrier and re-run planning and backup tools. Never call simulated accessibility verified or safe: tool outputs are unverified evidence. Activity is recorded from actual function calls only."""


def _event(tool: str, arguments: dict[str, Any], result: dict[str, Any]) -> dict[str, Any]:
    return {"tool": tool, "arguments": arguments, "result": result, "outcome": result.get("outcome", "completed")}


def _extract_fallback(message: str, request: dict[str, Any]) -> dict[str, Any]:
    lowered = message.lower()
    destination = request.get("destination") or next((name for name in ("cardiology", "radiology", "pharmacy") if name in lowered), None)
    profile = request.get("profile") or ("crutches" if "crutch" in lowered else "wheelchair" if "wheelchair" in lowered else None)
    start = request.get("start") or ("reception" if "reception" in lowered else None)
    return {"start": start, "destination": destination, "profile": profile}


def deterministic_plan(request: dict[str, Any], reason: str = "No server-side LLM configured", pre_events: Optional[List[dict[str, Any]]] = None, fallback_label: str = "Deterministic fallback active") -> dict[str, Any]:
    fields = _extract_fallback(request.get("message", ""), request)
    events: list[dict[str, Any]] = list(pre_events or [])
    events.append({"tool": "fallback_parse_request", "arguments": request, "result": fields, "outcome": "deterministic_fallback"})
    if not all(fields.values()):
        missing = [name for name, value in fields.items() if not value]
        return {"mode": "deterministic-fallback", "fallback_label": fallback_label, "clarification": f"Please provide {', '.join(missing)}.", "primary": None, "backup": None, "route_status": "blocked", "verified": False, "events": events, "message": reason}
    state: dict[str, Any] = {"blocked_edges": request.get("blocked_edges", []), "blocked_nodes": request.get("blocked_nodes", [])}
    for name, args in (("check_accessibility", fields), ("plan_route", {}), ("calculate_backup_route", {})):
        result = TOOL_FUNCTIONS[name](state, **args) if args else TOOL_FUNCTIONS[name](state)
        events.append(_event(name, args, result))
    return {"mode": "deterministic-fallback", "fallback_label": fallback_label, "primary": state.get("primary"), "backup": state.get("backup"), "route_status": state.get("route_status", "blocked"), "verified": False, "events": events, "message": reason}


class AgentService:
    def __init__(self, client: Any = None, model: Optional[str] = None, enable_llm: bool = True):
        self.enable_llm = enable_llm
        self.provider = os.getenv("LLM_PROVIDER", "groq").lower()
        self.base_url: Optional[str] = None
        if client is not None:
            self.client = client
            self.provider = "test-client"
            self.model = model or "test-model"
        elif enable_llm and self.provider == "groq" and os.getenv("GROQ_API_KEY"):
            from openai import OpenAI
            self.model = model or os.getenv("GROQ_MODEL", "openai/gpt-oss-20b")
            self.base_url = os.getenv("GROQ_BASE_URL", "https://api.groq.com/openai/v1")
            self.client = OpenAI(api_key=os.environ["GROQ_API_KEY"], base_url=self.base_url)
        elif enable_llm and self.provider == "openai" and os.getenv("OPENAI_API_KEY"):
            from openai import OpenAI
            self.model = model or os.getenv("OPENAI_MODEL", "gpt-4.1-mini")
            self.client = OpenAI(api_key=os.environ["OPENAI_API_KEY"])
        else:
            self.model = model or os.getenv("GROQ_MODEL", "openai/gpt-oss-20b")
            self.client = None

    def plan(self, request: dict[str, Any]) -> dict[str, Any]:
        state: dict[str, Any] = {
            "blocked_edges": request.get("blocked_edges", []),
            "blocked_nodes": request.get("blocked_nodes", []),
            "start": request.get("start", ""),
            "destination": request.get("destination", ""),
            "profile": request.get("profile", ""),
        }
        events: list[dict[str, Any]] = []
        pre_applied_barrier: Optional[dict[str, str]] = None
        if request.get("barrier_type") and request.get("barrier_location"):
            barrier_args = {"barrier_type": request["barrier_type"], "location": request["barrier_location"]}
            barrier_result = TOOL_FUNCTIONS["report_barrier"](state, **barrier_args)
            events.append(_event("report_barrier", barrier_args, barrier_result))
            pre_applied_barrier = barrier_args
            request = {**request, "blocked_nodes": state.get("blocked_nodes", [])}
        if self.client is None or not self.enable_llm:
            return deterministic_plan(request, pre_events=events)
        try:
            response = self.client.responses.create(model=self.model, instructions=INSTRUCTIONS, input=request.get("message", ""), tools=TOOL_DEFINITIONS)
            for _ in range(8):
                calls = [item for item in response.output if getattr(item, "type", None) == "function_call"]
                if not calls:
                    break
                outputs = []
                for call in calls:
                    arguments = json.loads(call.arguments or "{}")
                    if call.name == "report_barrier" and pre_applied_barrier:
                        # The HTTP boundary has already executed the user's
                        # explicit barrier report. Do not let the model infer
                        # and apply a second (possibly different) barrier.
                        result = {"accepted": True, "outcome": "already_reported", "replan_required": True}
                        outputs.append({"type": "function_call_output", "call_id": call.call_id, "output": json.dumps(result)})
                        continue
                    if call.name in ("check_accessibility", "report_barrier"):
                        result = TOOL_FUNCTIONS[call.name](state, **arguments)
                    else:
                        result = TOOL_FUNCTIONS[call.name](state)
                    events.append(_event(call.name, arguments, result))
                    outputs.append({"type": "function_call_output", "call_id": call.call_id, "output": json.dumps(result)})
                if self.provider == "groq":
                    # Groq's OpenAI-compatible Responses API does not accept
                    # previous_response_id. Preserve the tool-call turn in the
                    # next input instead.
                    response = self.client.responses.create(model=self.model, instructions=INSTRUCTIONS, input=[*response.output, *outputs], tools=TOOL_DEFINITIONS)
                else:
                    response = self.client.responses.create(model=self.model, instructions=INSTRUCTIONS, previous_response_id=response.id, input=outputs, tools=TOOL_DEFINITIONS)
            explicit_fields = {name: request.get(name) for name in ("start", "destination", "profile")}
            if all(explicit_fields.values()):
                # The HTTP contract is the canonical structured extraction
                # boundary. Keep deterministic tools aligned even if the model
                # emits incomplete or slightly different tool arguments.
                state.update(explicit_fields)
                if state.get("primary") is None:
                    result = TOOL_FUNCTIONS["plan_route"](state)
                    events.append(_event("plan_route", {}, result))
            if all(explicit_fields.values()) and not any(event["tool"] == "calculate_backup_route" for event in events):
                # Completion guardrail: the model must not leave a live route
                # without the independent-backup calculation required by the
                # product contract. This is a real deterministic tool call and
                # is recorded exactly like an LLM-selected call.
                result = TOOL_FUNCTIONS["calculate_backup_route"](state)
                events.append(_event("calculate_backup_route", {}, result))
            clarification = None
            if state.get("primary") is None:
                fields = _extract_fallback(request.get("message", ""), request)
                missing = [name for name, value in fields.items() if not value]
                if missing:
                    clarification = f"Please provide {', '.join(missing)}."
            return {"mode": "llm-tool-calling", "fallback_label": None, "clarification": clarification, "primary": state.get("primary"), "backup": state.get("backup"), "route_status": state.get("route_status", "blocked"), "verified": False, "events": events, "message": getattr(response, "output_text", "")}
        except Exception as error:
            # Provider failures must not make a journey look verified or hide the
            # deterministic behavior used for the local/demo path.
            error_name = type(error).__name__
            if "RateLimit" in error_name or "rate limit" in str(error).lower():
                fallback_label = f"{self.provider.title()} rate limit reached · deterministic fallback active"
            else:
                fallback_label = f"{self.provider.title()} unavailable · deterministic fallback active"
            return deterministic_plan(request, f"LLM tool calling unavailable; used deterministic fallback ({error_name}).", pre_events=events, fallback_label=fallback_label)
