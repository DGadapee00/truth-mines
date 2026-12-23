import { describe, expect, it } from 'vitest';
import { landing, pick, reach } from './pick';

const pillars = [{ n: 2, x: 0, z: 5, height: 1.2 }, { n: 3, x: 0, z: 10, height: 2 }, { n: 5, x: 5, z: 5, height: 2.8 }];
const all = () => true;
const unit = (x: number, y: number, z: number) => { const l = Math.hypot(x, y, z); return [x / l, y / l, z / l] as const; };

describe('pointing', () => {
  it('finds the pillar under the ray', () => {
    expect(pick([0, 1, 0], [0, 0, 1], pillars, all)?.n).toBe(2);
    expect(pick([0, 1.6, 0], unit(5, -0.3, 5), pillars, all)?.n).toBe(5);
  });
  it('sees past a low pillar to a tall one behind it', () => {
    expect(pick([0, 1.7, 0], unit(0, 0.03, 1), pillars, all)?.n).toBe(3);
  });
  it('skips what has fallen, what is behind, and empty air', () => {
    expect(pick([0, 1, 0], [0, 0, 1], pillars, (n) => n !== 2)?.n).toBe(3);
    expect(pick([0, 1, 0], [0, 0, -1], pillars, all)).toBeNull();
    expect(pick([0, 1, 0], unit(-1, 0, 1), pillars, all)).toBeNull();
    expect(pick([0, 1, 0], [0, 1, 0], pillars, all)).toBeNull();
  });
  it('says where on the pillar', () => {
    expect(pick([0, 1, 0], [0, 0, 1], pillars, all)?.at).toEqual([0, 1, 5]);
  });
  it('a hand inside a pillar touches it, and one above it does not', () => {
    expect(reach([0.1, 1, 5], pillars, all)).toBe(2);
    expect(reach([0.1, 1.8, 5], pillars, all)).toBe(0);
    expect(reach([1, 1, 5], pillars, all)).toBe(0);
  });
});

describe('landing', () => {
  it('stays in the field and out of the pillars', () => {
    expect(Math.hypot(...landing(40, 0, 24, pillars, all))).toBeCloseTo(24);
    expect(landing(1.5, 2, 24, pillars, all)).toEqual([1.5, 2]);
    for (const [x, z] of [[0, 5], [0.2, 5.1], [5, 4.6], [1, 5]] as const) {
      const at = landing(x, z, 24, pillars, all);
      for (const p of pillars) expect(Math.hypot(at[0] - p.x, at[1] - p.z)).toBeGreaterThan(0.89);
    }
    expect(landing(0, 5, 24, pillars, (n) => n !== 2)).toEqual([0, 5]);
  });
});
