import { describe, expect, it } from 'vitest';
import { findRoute } from './routing';

describe('accessible routing', () => {
  it('finds a step-free wheelchair route to cardiology', () => {
    const route = findRoute('reception', 'cardiology', 'wheelchair');
    expect(route?.nodeIds.some((nodeId) => nodeId === 'lift-a-0' || nodeId === 'lift-b-0')).toBe(true);
    expect(route?.nodeIds).not.toContain('stairs-0');
  });
  it('does not route a wheelchair through stairs', () => {
    expect(findRoute('reception', 'stairs-1', 'wheelchair')).toBeNull();
  });
  it('can use stairs for a crutch profile', () => {
    const route = findRoute('reception', 'radiology', 'crutches', { blockedNodes: new Set(['lift-a-0', 'lift-b-0']) });
    expect(route?.nodeIds).toContain('stairs-1');
  });
});
