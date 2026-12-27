"""Canonical simulated graph shared with the TypeScript client."""

import json
from pathlib import Path

with (Path(__file__).resolve().parents[1] / "shared" / "building.json").open(encoding="utf-8") as data_file:
    BUILDING = json.load(data_file)

NODES = {node["id"]: node for node in BUILDING["nodes"]}
EDGES = [
    (edge["from"], edge["to"], edge["distance"], edge["accessible"]["wheelchair"], edge["accessible"]["crutches"], edge["label"])
    for edge in BUILDING["edges"]
]
