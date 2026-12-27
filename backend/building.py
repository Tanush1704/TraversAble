"""The simulated Mercy General graph used by backend tools."""

NODES = {
    "reception": {"label": "Reception", "floor": 0, "kind": "reception", "accessible": {"wheelchair": True, "crutches": True}},
    "corridor-south": {"label": "South corridor", "floor": 0, "kind": "corridor", "accessible": {"wheelchair": True, "crutches": True}},
    "lift-a-0": {"label": "Lift A · Ground", "floor": 0, "kind": "lift", "accessible": {"wheelchair": True, "crutches": True}},
    "stairs-0": {"label": "North stairs", "floor": 0, "kind": "stairs", "accessible": {"wheelchair": False, "crutches": True}},
    "pharmacy": {"label": "Pharmacy", "floor": 0, "kind": "room", "accessible": {"wheelchair": True, "crutches": True}},
    "lift-a-1": {"label": "Lift A · Level 1", "floor": 1, "kind": "lift", "accessible": {"wheelchair": True, "crutches": True}},
    "stairs-1": {"label": "North stairs · Level 1", "floor": 1, "kind": "stairs", "accessible": {"wheelchair": False, "crutches": True}},
    "corridor-north": {"label": "North corridor", "floor": 1, "kind": "corridor", "accessible": {"wheelchair": True, "crutches": True}},
    "radiology": {"label": "Radiology", "floor": 1, "kind": "room", "accessible": {"wheelchair": True, "crutches": True}},
    "lift-b-0": {"label": "Lift B · Ground", "floor": 0, "kind": "lift", "accessible": {"wheelchair": True, "crutches": True}},
    "lift-b-1": {"label": "Lift B · Level 1", "floor": 1, "kind": "lift", "accessible": {"wheelchair": True, "crutches": True}},
    "cardiology": {"label": "Cardiology", "floor": 1, "kind": "room", "accessible": {"wheelchair": True, "crutches": True}},
}

EDGES = [
    ("reception", "corridor-south", 18, True, True, "South corridor"),
    ("corridor-south", "lift-a-0", 15, True, True, "South corridor"),
    ("lift-a-0", "pharmacy", 25, True, True, "Pharmacy corridor"),
    ("corridor-south", "lift-b-0", 14, True, True, "South corridor"),
    ("lift-b-0", "lift-b-1", 2, True, True, "Lift B"),
    ("lift-a-0", "lift-a-1", 2, True, True, "Lift A"),
    ("lift-a-1", "corridor-north", 15, True, True, "North corridor"),
    ("lift-b-1", "corridor-north", 14, True, True, "North corridor"),
    ("corridor-north", "radiology", 22, True, True, "Radiology corridor"),
    ("corridor-north", "cardiology", 25, True, True, "Cardiology corridor"),
    ("stairs-0", "stairs-1", 1, False, True, "Stairs"),
    ("lift-a-0", "stairs-0", 10, True, True, "Ground link"),
    ("lift-a-1", "stairs-1", 10, True, True, "Level 1 link"),
    ("corridor-south", "stairs-0", 16, False, True, "North stairs approach"),
]
