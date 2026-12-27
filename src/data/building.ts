import buildingData from '../../shared/building.json';
import type { BuildingEdge, BuildingNode, MobilityProfile } from '../types';

export const profiles: Record<MobilityProfile, { label: string; description: string }> = {
  wheelchair: { label: 'Wheelchair user', description: 'Step-free route, lift access required' },
  crutches: { label: 'Using crutches', description: 'Avoid stairs where possible, rest stops preferred' },
};

export const buildingNodes = buildingData.nodes as BuildingNode[];
export const buildingEdges = buildingData.edges as BuildingEdge[];
export const nodeById = new Map(buildingNodes.map((node) => [node.id, node]));
