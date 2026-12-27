"""TraversAble API: orchestration boundary for real tool calling.

The frontend has a deterministic fallback for the demo. This service is the
production seam: an LLM adapter can call the same named tools without ever
claiming a route is verified unless the tools return evidence.
"""
from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
import os
from pydantic import BaseModel
from typing import Optional

from .agent import AgentService

app = FastAPI(title="TraversAble Agent API", version="0.1.0")
configured_origins = [origin.strip() for origin in os.getenv("CORS_ORIGINS", "http://127.0.0.1:5173,http://localhost:5173").split(",") if origin.strip()]
cors_origins = [origin for origin in configured_origins if origin != "*"]
if "https://travers-able.vercel.app" not in cors_origins:
    cors_origins.append("https://travers-able.vercel.app")
app.add_middleware(
    CORSMiddleware,
    allow_origins=cors_origins,
    allow_credentials=False,
    allow_methods=["GET", "POST"],
    allow_headers=["Content-Type"],
)

class PlanRequest(BaseModel):
    message: str = ""
    start: str = ""
    destination: str = ""
    profile: str = ""
    blocked_edges: list[str] = []
    blocked_nodes: list[str] = []
    barrier_type: Optional[str] = None
    barrier_location: Optional[str] = None

@app.get("/health")
def health():
    return {"ok": True, "service": "traversable-agent", "data": "simulated"}

@app.post("/agent/plan")
def plan(request: PlanRequest):
    return AgentService().plan(request.model_dump())
