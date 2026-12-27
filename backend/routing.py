"""Deterministic backend routing primitives used by every agent tool."""

from __future__ import annotations

import heapq
from typing import Any, Optional

from .building import EDGES, NODES


def edge_key(a: str, b: str) -> str:
    return "::".join(sorted((a, b)))


def route_edges(route: dict[str, Any]) -> list[str]:
    return [edge_key(route["node_ids"][i], route["node_ids"][i + 1]) for i in range(len(route["node_ids"]) - 1)]


def find_route(start: str, destination: str, profile: str, blocked_edges: Optional[set[str]] = None, blocked_nodes: Optional[set[str]] = None) -> Optional[dict[str, Any]]:
    if profile not in ("wheelchair", "crutches") or start not in NODES or destination not in NODES:
        return None
    blocked_edges = blocked_edges or set()
    blocked_nodes = blocked_nodes or set()
    if start in blocked_nodes or destination in blocked_nodes or not NODES[start]["accessible"].get(profile) or not NODES[destination]["accessible"].get(profile):
        return None
    distances = {node_id: float("inf") for node_id in NODES}
    previous: dict[str, str] = {}
    distances[start] = 0
    queue: list[tuple[float, str]] = [(0, start)]
    while queue:
        distance, current = heapq.heappop(queue)
        if distance != distances[current]:
            continue
        if current == destination:
            break
        for a, b, weight, wheelchair_ok, crutches_ok, _label in EDGES:
            if current not in (a, b):
                continue
            next_node = b if current == a else a
            allowed = wheelchair_ok if profile == "wheelchair" else crutches_ok
            if next_node in blocked_nodes or current in blocked_nodes or not allowed or not NODES[next_node]["accessible"].get(profile):
                continue
            if edge_key(a, b) in blocked_edges:
                continue
            candidate = distance + weight
            if candidate < distances[next_node]:
                distances[next_node] = candidate
                previous[next_node] = current
                heapq.heappush(queue, (candidate, next_node))
    if distances[destination] == float("inf"):
        return None
    node_ids: list[str] = []
    current: Optional[str] = destination
    while current is not None:
        node_ids.insert(0, current)
        current = previous.get(current)
    floor_changes = sum(NODES[node_ids[i]]["floor"] != NODES[node_ids[i - 1]]["floor"] for i in range(1, len(node_ids)))
    caveats = ["Accessibility metadata is simulated and unverified."]
    if floor_changes:
        caveats.append("Lift availability should be confirmed on arrival.")
    return {
        "node_ids": node_ids,
        "labels": [NODES[node_id]["label"] for node_id in node_ids],
        "distance": distances[destination],
        "minutes": max(2, -(-int(distances[destination]) // 12)),
        "verified": False,
        "caveats": caveats,
    }


def independent(primary: Optional[dict[str, Any]], backup: Optional[dict[str, Any]]) -> bool:
    if not primary or not backup:
        return False
    return any(edge not in set(route_edges(primary)) for edge in route_edges(backup))


def find_backup(start: str, destination: str, profile: str, primary: Optional[dict[str, Any]], blocked_edges: Optional[set[str]] = None, blocked_nodes: Optional[set[str]] = None) -> Optional[dict[str, Any]]:
    if not primary or len(primary["node_ids"]) < 3:
        return None
    base = set(blocked_edges or set())
    candidates = []
    for index in range(1, len(primary["node_ids"]) - 1):
        forced = base | {edge_key(primary["node_ids"][index], primary["node_ids"][index + 1])}
        candidate = find_route(start, destination, profile, forced, blocked_nodes)
        if candidate and independent(primary, candidate):
            candidates.append(candidate)
    return min(candidates, key=lambda route: route["distance"], default=None)


def classify(primary: Optional[dict[str, Any]], backup: Optional[dict[str, Any]]) -> str:
    if not primary:
        return "blocked"
    if not independent(primary, backup):
        return "fragile"
    return "resilient"
