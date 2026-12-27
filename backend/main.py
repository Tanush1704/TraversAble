"""TraversAble API: orchestration boundary for real tool calling.

The frontend has a deterministic fallback for the demo. This service is the
production seam: an LLM adapter can call the same named tools without ever
claiming a route is verified unless the tools return evidence.
"""
from fastapi import FastAPI
from pydantic import BaseModel

from .agent import AgentService

app = FastAPI(title="TraversAble Agent API", version="0.1.0")

class PlanRequest(BaseModel):
    message: str = ""
    start: str = ""
    destination: str = ""
    profile: str = ""
    blocked_edges: list[str] = []
    blocked_nodes: list[str] = []

@app.get("/health")
def health():
    return {"ok": True, "service": "traversable-agent", "data": "simulated"}

@app.post("/agent/plan")
def plan(request: PlanRequest):
    return AgentService().plan(request.model_dump())
