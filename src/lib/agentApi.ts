import { featureFlags } from '../config/features';
import { planJourney } from './agent';
import type { AgentEvent, MobilityProfile, RouteResult } from '../types';
import type { JourneyInput, JourneyPlan } from './agent';

interface BackendRoute {
  node_ids: string[];
  labels: string[];
  distance: number;
  minutes: number;
  verified: boolean;
  caveats: string[];
}

interface BackendEvent {
  tool: string;
  arguments: Record<string, unknown>;
  result: Record<string, unknown>;
  outcome: string;
}

interface BackendPlan {
  mode: 'llm-tool-calling' | 'deterministic-fallback';
  fallback_label: string | null;
  clarification?: string;
  primary: BackendRoute | null;
  backup: BackendRoute | null;
  route_status: 'resilient' | 'fragile' | 'blocked';
  verified: boolean;
  events: BackendEvent[];
  message: string;
}

export interface AgentRequest {
  message: string;
  journey: JourneyInput;
  barrier?: { barrierType: 'lift' | 'corridor'; location: string };
}

export interface AgentResponse {
  plan: JourneyPlan;
  mode: BackendPlan['mode'] | 'local-fallback';
  fallbackLabel: string | null;
  clarification?: string;
  source: 'backend' | 'local-fallback';
}

const timestamp = () => new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });

function normalizeRoute(route: BackendRoute | null, status: BackendPlan['route_status']): RouteResult | null {
  if (!route) return null;
  return { ...route, nodeIds: route.node_ids, status, verified: route.verified, caveats: route.caveats };
}

function normalizeEvents(events: BackendEvent[]): AgentEvent[] {
  return events.map((event) => ({
    id: crypto.randomUUID(),
    tool: event.tool,
    title: event.tool === 'fallback_parse_request' ? 'Parsed with deterministic fallback' : `Executed ${event.tool}`,
    detail: `${event.outcome}${event.result?.verified === false ? ' · accessibility remains unverified' : ''}`,
    state: event.outcome.includes('no_') || event.outcome.includes('invalid') ? 'warning' : 'complete',
    timestamp: timestamp(),
  }));
}

function planFromBackend(response: BackendPlan): JourneyPlan {
  return {
    primary: normalizeRoute(response.primary, response.route_status),
    backup: normalizeRoute(response.backup, response.route_status),
    routeStatus: response.route_status,
    status: 'complete',
    events: normalizeEvents(response.events),
  };
}

export async function requestAgentPlan(request: AgentRequest): Promise<AgentResponse> {
  const apiUrl = import.meta.env.VITE_AGENT_API_URL ?? 'http://127.0.0.1:8000';
  if (!featureFlags.serverAgent) {
    return { plan: planJourney(request.journey), mode: 'local-fallback', fallbackLabel: 'Local deterministic fallback active', source: 'local-fallback' };
  }
  try {
    const response = await fetch(`${apiUrl}/agent/plan`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        message: request.message,
        start: request.journey.start,
        destination: request.journey.destination,
        profile: request.journey.profile,
        blocked_edges: [...(request.journey.blockedEdges ?? [])],
        blocked_nodes: [],
        barrier_type: request.barrier?.barrierType ?? null,
        barrier_location: request.barrier?.location ?? null,
      }),
    });
    if (!response.ok) throw new Error(`Agent API returned ${response.status}`);
    const data = await response.json() as BackendPlan;
    return { plan: planFromBackend(data), mode: data.mode, fallbackLabel: data.fallback_label, clarification: data.clarification, source: 'backend' };
  } catch (error) {
    const fallback = planJourney(request.journey);
    fallback.events.unshift({ id: crypto.randomUUID(), tool: 'backend_unavailable', title: 'Backend unavailable', detail: `${error instanceof Error ? error.message : 'request failed'} · local deterministic fallback active`, state: 'warning', timestamp: timestamp() });
    return { plan: fallback, mode: 'local-fallback', fallbackLabel: 'Local deterministic fallback active', source: 'local-fallback' };
  }
}
