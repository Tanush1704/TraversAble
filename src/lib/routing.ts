import { buildingEdges, nodeById } from '../data/building';
import type { MobilityProfile, RouteResult } from '../types';

export interface RoutingOptions { blockedNodes?: Set<string>; blockedEdges?: Set<string>; }

const edgeKey = (a: string, b: string) => [a, b].sort().join('::');

export function findRoute(start: string, destination: string, profile: MobilityProfile, options: RoutingOptions = {}): RouteResult | null {
  const distances = new Map<string, number>();
  const previous = new Map<string, string>();
  const queue = new Set<string>(nodeById.keys());
  for (const node of queue) distances.set(node, Number.POSITIVE_INFINITY);
  distances.set(start, 0);

  while (queue.size) {
    let current: string | undefined;
    for (const id of queue) if (!current || (distances.get(id) ?? Infinity) < (distances.get(current) ?? Infinity)) current = id;
    if (!current || distances.get(current) === Infinity) break;
    queue.delete(current);
    if (current === destination) break;
    const neighbors = buildingEdges.filter((edge) => edge.from === current || edge.to === current);
    for (const edge of neighbors) {
      const next = edge.from === current ? edge.to : edge.from;
      if (!queue.has(next) || options.blockedNodes?.has(next) || options.blockedNodes?.has(current) || !nodeById.get(next)?.accessible[profile]) continue;
      if (!edge.accessible[profile] || options.blockedEdges?.has(edgeKey(edge.from, edge.to))) continue;
      const alt = (distances.get(current) ?? Infinity) + edge.distance;
      if (alt < (distances.get(next) ?? Infinity)) { distances.set(next, alt); previous.set(next, current); }
    }
  }
  if (distances.get(destination) === Infinity) return null;
  const nodeIds: string[] = []; let step: string | undefined = destination;
  while (step) { nodeIds.unshift(step); step = previous.get(step); }
  const floorChanges = nodeIds.filter((id, i) => i > 0 && nodeById.get(id)?.floor !== nodeById.get(nodeIds[i - 1])?.floor).length;
  const caveats = floorChanges ? ['Lift availability is simulated and should be confirmed on arrival.'] : [];
  return { nodeIds, labels: nodeIds.map((id) => nodeById.get(id)?.label ?? id), distance: distances.get(destination) ?? 0, minutes: Math.max(2, Math.ceil((distances.get(destination) ?? 0) / 12)), status: 'resilient', caveats };
}

export function classifyRoute(primary: RouteResult | null, backup: RouteResult | null): RouteResult['status'] {
  if (!primary) return 'blocked';
  if (!backup || primary.nodeIds.length < 3) return 'fragile';
  return 'resilient';
}
