import type { BuildingEdge, BuildingNode, MobilityProfile } from '../types';

export const profiles: Record<MobilityProfile, { label: string; description: string }> = {
  wheelchair: { label: 'Wheelchair user', description: 'Step-free route, lift access required' },
  crutches: { label: 'Using crutches', description: 'Avoid stairs where possible, rest stops preferred' },
};

export const buildingNodes: BuildingNode[] = [
  { id: 'reception', label: 'Reception', floor: 0, kind: 'reception', x: 9, y: 72, accessible: { wheelchair: true, crutches: true } },
  { id: 'corridor-south', label: 'South corridor', floor: 0, kind: 'corridor', x: 31, y: 72, accessible: { wheelchair: true, crutches: true } },
  { id: 'lift-a-0', label: 'Lift A · Ground', floor: 0, kind: 'lift', x: 50, y: 72, accessible: { wheelchair: true, crutches: true } },
  { id: 'stairs-0', label: 'North stairs', floor: 0, kind: 'stairs', x: 67, y: 72, accessible: { wheelchair: false, crutches: true } },
  { id: 'pharmacy', label: 'Pharmacy', floor: 0, kind: 'room', x: 88, y: 72, accessible: { wheelchair: true, crutches: true } },
  { id: 'lift-a-1', label: 'Lift A · Level 1', floor: 1, kind: 'lift', x: 50, y: 27, accessible: { wheelchair: true, crutches: true } },
  { id: 'stairs-1', label: 'North stairs · Level 1', floor: 1, kind: 'stairs', x: 67, y: 27, accessible: { wheelchair: false, crutches: true } },
  { id: 'corridor-north', label: 'North corridor', floor: 1, kind: 'corridor', x: 31, y: 27, accessible: { wheelchair: true, crutches: true } },
  { id: 'radiology', label: 'Radiology', floor: 1, kind: 'room', x: 9, y: 27, accessible: { wheelchair: true, crutches: true } },
  { id: 'lift-b-0', label: 'Lift B · Ground', floor: 0, kind: 'lift', x: 50, y: 88, accessible: { wheelchair: true, crutches: true } },
  { id: 'lift-b-1', label: 'Lift B · Level 1', floor: 1, kind: 'lift', x: 50, y: 11, accessible: { wheelchair: true, crutches: true } },
  { id: 'cardiology', label: 'Cardiology', floor: 1, kind: 'room', x: 88, y: 27, accessible: { wheelchair: true, crutches: true } },
];

export const buildingEdges: BuildingEdge[] = [
  { from: 'reception', to: 'corridor-south', distance: 18, accessible: { wheelchair: true, crutches: true }, label: 'South corridor' },
  { from: 'corridor-south', to: 'lift-a-0', distance: 15, accessible: { wheelchair: true, crutches: true }, label: 'South corridor' },
  { from: 'lift-a-0', to: 'pharmacy', distance: 25, accessible: { wheelchair: true, crutches: true }, label: 'Pharmacy corridor' },
  { from: 'corridor-south', to: 'lift-b-0', distance: 14, accessible: { wheelchair: true, crutches: true }, label: 'South corridor' },
  { from: 'lift-b-0', to: 'lift-b-1', distance: 2, accessible: { wheelchair: true, crutches: true }, label: 'Lift B' },
  { from: 'corridor-south', to: 'stairs-0', distance: 16, accessible: { wheelchair: false, crutches: true }, label: 'North stairs approach' },
  { from: 'lift-a-0', to: 'lift-a-1', distance: 2, accessible: { wheelchair: true, crutches: true }, label: 'Lift A' },
  { from: 'lift-a-1', to: 'corridor-north', distance: 15, accessible: { wheelchair: true, crutches: true }, label: 'North corridor' },
  { from: 'lift-b-1', to: 'corridor-north', distance: 14, accessible: { wheelchair: true, crutches: true }, label: 'North corridor' },
  { from: 'corridor-north', to: 'radiology', distance: 22, accessible: { wheelchair: true, crutches: true }, label: 'Radiology corridor' },
  { from: 'corridor-north', to: 'cardiology', distance: 25, accessible: { wheelchair: true, crutches: true }, label: 'Cardiology corridor' },
  { from: 'stairs-0', to: 'stairs-1', distance: 1, accessible: { wheelchair: false, crutches: true }, label: 'Stairs' },
  { from: 'lift-a-0', to: 'stairs-0', distance: 10, accessible: { wheelchair: true, crutches: true }, label: 'Ground link' },
  { from: 'lift-a-1', to: 'stairs-1', distance: 10, accessible: { wheelchair: true, crutches: true }, label: 'Level 1 link' },
];

export const nodeById = new Map(buildingNodes.map((node) => [node.id, node]));
