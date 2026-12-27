import { describe, expect, it } from 'vitest';
import { planJourney } from './agent';

describe('frontend agent workflow contract', () => {
  it('records the actual deterministic fallback tools in order', () => {
    const plan = planJourney({ start: 'reception', destination: 'cardiology', profile: 'wheelchair' });
    expect(plan.events.map((item) => item.tool)).toEqual([
      'parse_request',
      'check_accessibility',
      'plan_route',
      'calculate_backup',
      'verify_route',
    ]);
    expect(plan.events[plan.events.length - 1]?.detail).toContain('simulated and unverified');
  });

  it('replans after a reported lift barrier without fabricating verification', () => {
    const plan = planJourney({
      start: 'reception',
      destination: 'cardiology',
      profile: 'wheelchair',
      blockedEdges: new Set(['lift-a-0::lift-a-1', 'lift-b-0::lift-b-1']),
    });
    expect(plan.routeStatus).toBe('blocked');
    expect(plan.primary).toBeNull();
    expect(plan.events.some((item) => item.state === 'warning')).toBe(true);
  });
});
