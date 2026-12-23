import { describe, expect, it } from 'vitest';
import { whichWay } from './words';

// Facing +Z (yaw 0), +X is on the left: pipeline/cathedral.py's convention.
describe('which way to turn', () => {
  const way = (x: number, z: number, yaw = 0) => whichWay(yaw, x, z, 0.6)?.id ?? null;
  it('points the short way round', () => {
    expect(way(0, 5)).toBeNull();
    expect(way(1, 5)).toBeNull();
    expect(way(5, 0)).toBe('sieve-left');
    expect(way(-5, 0)).toBe('sieve-right');
    expect(way(0.3, -5)).toBe('sieve-behind');
    expect(way(5, 0, Math.PI / 2)).toBeNull();
    expect(way(0, 5, Math.PI / 2)).toBe('sieve-right');
  });
});
