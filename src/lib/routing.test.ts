import { describe, expect, it } from 'vitest';
import { areRoutesIndependent, classifyRoute, edgeKey, findBackupRoute, findRoute } from './routing';

describe('accessible routing', () => {
  it('finds a step-free wheelchair route to cardiology', () => {
    const route = findRoute('reception', 'cardiology', 'wheelchair');
    expect(route?.nodeIds.some((nodeId) => nodeId === 'lift-a-0' || nodeId === 'lift-b-0')).toBe(true);
    expect(route?.nodeIds).not.toContain('stairs-0');
    expect(route?.verified).toBe(false);
    expect(route?.caveats).toContain('Accessibility metadata is simulated and unverified.');
  });
  it('does not route a wheelchair through stairs', () => {
    expect(findRoute('reception', 'stairs-1', 'wheelchair')).toBeNull();
  });
  it('can use stairs for a crutch profile', () => {
    const route = findRoute('reception', 'radiology', 'crutches', { blockedNodes: new Set(['lift-a-0', 'lift-b-0']) });
    expect(route?.nodeIds).toContain('stairs-1');
  });

  it('recalculates through the other lift when the primary lift fails', () => {
    const primary = findRoute('reception', 'cardiology', 'wheelchair');
    expect(primary).not.toBeNull();
    const failedLift = primary?.nodeIds.includes('lift-a-0') ? edgeKey('lift-a-0', 'lift-a-1') : edgeKey('lift-b-0', 'lift-b-1');
    const replanned = findRoute('reception', 'cardiology', 'wheelchair', { blockedEdges: new Set([failedLift]) });
    expect(replanned).not.toBeNull();
    expect(replanned?.nodeIds).not.toEqual(primary?.nodeIds);
  });

  it('blocks a corridor and reports no route when every accessible connection is gone', () => {
    expect(findRoute('reception', 'cardiology', 'wheelchair', { blockedNodes: new Set(['corridor-north']) })).toBeNull();
    expect(findRoute('reception', 'cardiology', 'wheelchair', { blockedNodes: new Set(['lift-a-0', 'lift-b-0', 'corridor-north']) })).toBeNull();
  });

  it('calculates a genuinely independent backup route', () => {
    const primary = findRoute('reception', 'cardiology', 'wheelchair');
    const backup = findBackupRoute('reception', 'cardiology', 'wheelchair', primary);
    expect(backup).not.toBeNull();
    expect(areRoutesIndependent(primary, backup)).toBe(true);
    expect(backup?.nodeIds).not.toEqual(primary?.nodeIds);
  });

  it('classifies resilient, fragile and blocked conditions correctly', () => {
    const primary = findRoute('reception', 'cardiology', 'wheelchair');
    const backup = findBackupRoute('reception', 'cardiology', 'wheelchair', primary);
    expect(classifyRoute(primary, backup)).toBe('resilient');
    const fragilePrimary = findRoute('corridor-south', 'pharmacy', 'wheelchair', { blockedEdges: new Set([edgeKey('corridor-south', 'lift-b-0')]) });
    expect(classifyRoute(fragilePrimary, null)).toBe('fragile');
    expect(classifyRoute(null, null)).toBe('blocked');
  });
});
