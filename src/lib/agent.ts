import { buildingEdges, nodeById } from '../data/building';
import { classifyRoute, findRoute } from './routing';
import type { AgentEvent, MobilityProfile, RouteResult } from '../types';

export interface JourneyInput { start: string; destination: string; profile: MobilityProfile; blockedEdges?: Set<string>; }
export interface JourneyPlan { primary: RouteResult | null; backup: RouteResult | null; status: AgentEvent['state']; routeStatus: ReturnType<typeof classifyRoute>; events: AgentEvent[]; }

const now = () => new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
const event = (tool: string, title: string, detail: string, state: AgentEvent['state'] = 'complete'): AgentEvent => ({ id: crypto.randomUUID(), tool, title, detail, state, timestamp: now() });

export function planJourney(input: JourneyInput): JourneyPlan {
  const events: AgentEvent[] = [event('parse_request', 'Parsed navigation request', `${nodeById.get(input.start)?.label} → ${nodeById.get(input.destination)?.label}`)];
  events.push(event('check_accessibility', 'Checked accessibility constraints', `${input.profile === 'wheelchair' ? 'Wheelchair' : 'Crutches'} profile applied to ${buildingEdges.length} simulated connections.`));
  const primary = findRoute(input.start, input.destination, input.profile, { blockedEdges: input.blockedEdges });
  events.push(event('plan_route', primary ? 'Planned primary route' : 'No accessible route found', primary ? `${primary.distance} m · ${primary.minutes} min estimated` : 'Every accessible path is currently blocked.', primary ? 'complete' : 'warning'));
  const alternateBlocks = new Set(input.blockedEdges ?? []);
  if (primary && primary.nodeIds.length > 1) alternateBlocks.add([primary.nodeIds[0], primary.nodeIds[1]].sort().join('::'));
  const backup = findRoute(input.start, input.destination, input.profile, { blockedEdges: alternateBlocks });
  events.push(event('calculate_backup', backup ? 'Calculated backup route' : 'Backup route unavailable', backup ? `${backup.distance} m · ${backup.minutes} min estimated` : 'No independent accessible alternative in this simulation.', backup ? 'complete' : 'warning'));
  const routeStatus = classifyRoute(primary, backup);
  events.push(event('verify_route', routeStatus === 'resilient' ? 'Verified route resilience' : 'Flagged route resilience', routeStatus === 'resilient' ? 'Two accessible options are available.' : routeStatus === 'fragile' ? 'Only one accessible option is available.' : 'Journey cannot be completed with current conditions.', routeStatus === 'resilient' ? 'complete' : 'warning'));
  return { primary, backup, routeStatus, status: 'complete', events };
}
