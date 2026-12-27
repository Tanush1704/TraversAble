"""TraversAble API: orchestration boundary for real tool calling.

The frontend has a deterministic fallback for the demo. This service is the
production seam: an LLM adapter can call the same named tools without ever
claiming a route is verified unless the tools return evidence.
"""
from fastapi import FastAPI
from pydantic import BaseModel

app = FastAPI(title="TraversAble Agent API", version="0.1.0")

class PlanRequest(BaseModel):
    start: str
    destination: str
    profile: str
    blocked_edges: list[str] = []

@app.get("/health")
def health():
    return {"ok": True, "service": "traversable-agent", "data": "simulated"}

@app.post("/agent/plan")
def plan(request: PlanRequest):
    # Intentionally explicit until the LLM provider is configured server-side.
    # The client fallback keeps the hackathon demo functional without a secret.
    return {
        "status": "delegated",
        "message": "Configure the server-side LLM adapter to enable tool-calling orchestration.",
        "tools": ["check_accessibility", "plan_route", "calculate_backup_route", "report_barrier"],
        "request": request.model_dump(),
        "verified": False,
    }
