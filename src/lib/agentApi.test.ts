import { afterEach, describe, expect, it, vi } from 'vitest';
import { requestAgentPlan } from './agentApi';

afterEach(() => vi.restoreAllMocks());

describe('server agent adapter', () => {
  it('maps the backend route and real tool events without changing the route', async () => {
    vi.stubGlobal('fetch', vi.fn().mockResolvedValue(new Response(JSON.stringify({
      mode: 'deterministic-fallback',
      fallback_label: 'Deterministic fallback active',
      primary: { node_ids: ['reception', 'lift-b-0', 'radiology'], labels: ['Reception', 'Lift B · Ground', 'Radiology'], distance: 58, minutes: 5, verified: false, caveats: ['Accessibility metadata is simulated and unverified.'] },
      backup: null,
      route_status: 'fragile',
      verified: false,
      events: [{ tool: 'plan_route', arguments: {}, result: { verified: false }, outcome: 'route_found' }],
      message: 'ok',
    }), { status: 200, headers: { 'Content-Type': 'application/json' } })));

    const result = await requestAgentPlan({ message: 'route', journey: { start: 'reception', destination: 'radiology', profile: 'wheelchair' } });
    expect(result.source).toBe('backend');
    expect(result.plan.primary?.nodeIds).toEqual(['reception', 'lift-b-0', 'radiology']);
    expect(result.plan.events[0].tool).toBe('plan_route');
    expect(result.plan.primary?.verified).toBe(false);
  });

  it('labels a failed backend request as local deterministic fallback', async () => {
    vi.stubGlobal('fetch', vi.fn().mockRejectedValue(new Error('connection refused')));
    const result = await requestAgentPlan({ message: 'route', journey: { start: 'reception', destination: 'radiology', profile: 'wheelchair' } });
    expect(result.source).toBe('local-fallback');
    expect(result.mode).toBe('local-fallback');
    expect(result.fallbackLabel).toContain('Local deterministic fallback');
    expect(result.plan.events[0].tool).toBe('backend_unavailable');
  });
});
