export type MobilityProfile = 'wheelchair' | 'crutches';
export type RouteStatus = 'resilient' | 'fragile' | 'blocked';
export type NodeKind = 'room' | 'corridor' | 'lift' | 'stairs' | 'reception';

export interface BuildingNode {
  id: string;
  label: string;
  floor: 0 | 1;
  kind: NodeKind;
  x: number;
  y: number;
  accessible: Record<MobilityProfile, boolean>;
}

export interface BuildingEdge {
  from: string;
  to: string;
  distance: number;
  accessible: Record<MobilityProfile, boolean>;
  label: string;
}

export interface RouteResult {
  nodeIds: string[];
  labels: string[];
  distance: number;
  minutes: number;
  status: RouteStatus;
  verified: boolean;
  caveats: string[];
}

export interface AgentEvent {
  id: string;
  tool: string;
  title: string;
  detail: string;
  state: 'complete' | 'active' | 'warning';
  timestamp: string;
}
