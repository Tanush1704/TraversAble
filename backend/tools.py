"""Named, deterministic tools exposed to the LLM and HTTP API."""

from __future__ import annotations

from typing import Any

from .building import NODES
from .routing import classify, find_backup, find_route


def check_accessibility(state: dict[str, Any], start: str, destination: str, profile: str) -> dict[str, Any]:
    state.update({"start": start, "destination": destination, "profile": profile})
    valid = start in NODES and destination in NODES and profile in ("wheelchair", "crutches")
    return {"accessible_metadata_available": valid, "verified": False, "data_source": "simulated building data", "caveat": "Accessibility status is unverified until on-site evidence is available."}


def plan_route(state: dict[str, Any]) -> dict[str, Any]:
    route = find_route(state["start"], state["destination"], state["profile"], set(state.get("blocked_edges", [])), set(state.get("blocked_nodes", [])))
    state["primary"] = route
    return {"route": route, "verified": bool(route and route["verified"]), "outcome": "route_found" if route else "no_accessible_route"}


def calculate_backup_route(state: dict[str, Any]) -> dict[str, Any]:
    backup = find_backup(state["start"], state["destination"], state["profile"], state.get("primary"), set(state.get("blocked_edges", [])), set(state.get("blocked_nodes", [])))
    state["backup"] = backup
    state["route_status"] = classify(state.get("primary"), backup)
    return {"route": backup, "independent": bool(backup), "route_status": state["route_status"], "outcome": "backup_found" if backup else "no_independent_backup"}


def report_barrier(state: dict[str, Any], barrier_type: str, location: str) -> dict[str, Any]:
    if barrier_type not in ("lift", "corridor") or location not in NODES:
        return {"accepted": False, "outcome": "invalid_barrier_location"}
    state.setdefault("blocked_nodes", []).append(location)
    return {"accepted": True, "blocked_location": location, "outcome": "environment_updated", "replan_required": True}


TOOL_FUNCTIONS = {
    "check_accessibility": check_accessibility,
    "plan_route": plan_route,
    "calculate_backup_route": calculate_backup_route,
    "report_barrier": report_barrier,
}
