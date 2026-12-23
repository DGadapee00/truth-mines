import { describe, expect, it } from 'vitest';
import { FAR, parseSieveLight, SieveLight, type SieveLightFile } from '../sieveLight';

const factor = (n: number) => { const f: number[] = []; for (let p = 2; n > 1; p++) while (n % p === 0) { f.push(p); n /= p; } return f; };
const file: SieveLightFile = {
  schema_version: 1, conventions: {}, count: 100, beyond: 121, base_hz: 55, wave_speed: 7.5, roam_radius: 24, start: { pos: [-8.7, 7], yaw: 2.25 }, colours: {},
  numbers: [...Array.from({ length: 100 }, (_, i) => i + 1), 121].map((n) => {
    const q = Math.sqrt(n);
    return { n, pos: [2.6 * q * Math.cos(2 * Math.PI * q), 2.6 * q * Math.sin(2 * Math.PI * q)] as [number, number], height: 1, factors: factor(n), hz: 55 * n };
  }),
};
const PRIMES = Array.from({ length: 99 }, (_, i) => i + 2).filter((n) => factor(n).length === 1);
const grown = () => { const s = new SieveLight(file); s.begin(0); return { s, now: 20 }; };
const left = (s: SieveLight) => Array.from({ length: 99 }, (_, i) => i + 2).filter((n) => s.standing(n));

describe('the sieve of light', () => {
  it('calls 2, 3, 5 and 7 in turn, leaves 50, 34, 28 and 25 standing, then calls 11', () => {
    const { s } = grown();
    let now = 20;
    for (const [p, n] of [[2, 50], [3, 34], [5, 28], [7, 25]] as const) {
      expect(s.calling(now)).toBe(p);
      s.touch(p, now);
      expect(left(s)).toHaveLength(n);
      expect(s.calling(now)).toBe(0); // quiet while it settles
      now += 20;
    }
    expect(left(s)).toEqual(PRIMES);
    expect(s.calling(now)).toBe(11);
  });

  it('drops multiples as the ripple reaches them', () => {
    const { s, now } = grown();
    const e = s.touch(2, now);
    const at = (n: number) => e.find((x) => x.kind === 'fall' && x.n === n)!.at;
    const d = Math.hypot(file.numbers[3]!.pos[0] - file.numbers[1]!.pos[0], file.numbers[3]!.pos[1] - file.numbers[1]!.pos[1]);
    expect(at(4)).toBeCloseTo(now + d / 7.5);
    expect(e.filter((x) => x.kind === 'fall')).toHaveLength(49);
  });

  it('11 drops nothing: its multiples wake with their takers, then 121 grows past the edge', () => {
    const { s } = grown();
    [2, 3, 5, 7].forEach((p, i) => s.touch(p, 20 + 20 * i));
    const e = s.touch(11, 120);
    expect(e.some((x) => x.kind === 'fall')).toBe(false);
    expect(e.filter((x) => x.kind === 'wake').map((x) => [x.n, x.by])).toEqual([[22, 2], [33, 3], [44, 2], [55, 5], [66, 2], [77, 7], [88, 2], [99, 3]]);
    const beyond = e.find((x) => x.kind === 'beyond')!;
    expect(beyond.n).toBe(121);
    expect(beyond.at).toBeGreaterThan(Math.max(...e.filter((x) => x.kind === 'wake').map((x) => x.at)));
    expect(s.birth[121]).toBe(beyond.at);
    expect(s.lineAt).toBeGreaterThan(beyond.at);
    expect(s.finaleAt).toBeGreaterThan(s.lineAt);
    expect(s.calling(s.finaleAt - 1)).toBe(0);
    expect(s.calling(s.finaleAt + 20)).toBe(1);
  });

  it('ignores a number still growing, one that has fallen, and one it does not know', () => {
    const s = new SieveLight(file);
    s.begin(0);
    expect(s.touch(2, 0.5)).toEqual([]);
    s.touch(2, 20);
    expect(s.touch(4, 40)).toEqual([]);
    expect(s.touch(121, 40)).toEqual([]);
    expect(s.touch(500, 40)).toEqual([]);
  });

  it('a second touch only rings', () => {
    const { s, now } = grown();
    s.touch(2, now);
    expect(s.touch(2, now + 1).map((e) => e.kind)).toEqual(['ring']);
  });

  it('ends with the primes and the proof whatever the order, 11 and composites first included', () => {
    for (const order of [[11, 7, 5, 3, 2], [6, 11, 4, 97, 3, 2, 7, 5], [50, 49, 2, 3, 5, 7]]) {
      const { s } = grown();
      let now = 20;
      for (const n of order) { s.touch(n, now); now += 20; }
      expect(left(s)).toEqual(PRIMES);
      expect(s.calling(now)).toBe(11);
      expect(s.finaleAt).toBe(FAR);
      expect(s.touch(11, now).some((e) => e.kind === 'beyond')).toBe(true);
    }
  });

  it('the proof plays once', () => {
    const { s } = grown();
    [2, 3, 5, 7].forEach((p, i) => s.touch(p, 20 + 20 * i));
    s.touch(11, 120);
    const f = s.finaleAt;
    expect(s.touch(11, 125).map((e) => e.kind)).not.toContain('beyond');
    expect(s.finaleAt).toBe(f);
  });

  it('1 brings everything back, and does nothing before anything was touched', () => {
    const { s, now } = grown();
    expect(s.touch(1, now).map((e) => e.kind)).toEqual(['ring']);
    [2, 3, 5, 7].forEach((p, i) => s.touch(p, 20 + 20 * i));
    s.touch(11, 120);
    expect(s.touch(1, 200).map((e) => e.kind)).toContain('again');
    expect(left(s)).toHaveLength(99);
    expect(s.birth[121]).toBe(FAR);
    expect(s.calling(230)).toBe(2);
  });

  it('refuses data it does not understand', () => {
    expect(() => parseSieveLight({ ...file, schema_version: 9 })).toThrow(/schema version/);
    expect(() => parseSieveLight({ ...file, numbers: [] })).toThrow(/numbers/);
    expect(parseSieveLight(file)).toBe(file);
  });
});
