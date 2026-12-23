export interface Pillar {
  n: number;
  x: number;
  z: number;
  height: number;
}
export type V3 = readonly [number, number, number];
export interface Hit {
  n: number;
  /** The place on the pillar nearest the ray */
  at: [number, number, number];
}

/** The pillar a ray points at: the one nearest the ray in angle, with a little weight for being close by. */
export function pick(o: V3, d: V3, pillars: readonly Pillar[], ready: (n: number) => boolean, slack = 0.045): Hit | null {
  let best: Hit | null = null;
  let score = 1;
  for (const p of pillars) {
    if (!ready(p.n)) continue;
    // closest approach of the ray to the pillar's upright line, kept on the pillar
    const wx = p.x - o[0];
    const wz = p.z - o[2];
    const flat = d[0] * d[0] + d[2] * d[2];
    const along = flat > 1e-6 ? (wx * d[0] + wz * d[2]) / flat : 0;
    const y = Math.max(0.05, Math.min(p.height + 0.5, o[1] + d[1] * Math.max(along, 0)));
    const wy = y - o[1];
    const t = wx * d[0] + wy * d[1] + wz * d[2];
    if (t <= 0.05) continue;
    const off = Math.hypot(wx - d[0] * t, wy - d[1] * t, wz - d[2] * t);
    const limit = Math.max(slack, (0.25 + 0.03 * p.height) / t);
    const s = off / t / limit + t * 0.006;
    if (s < score) {
      score = s;
      best = { n: p.n, at: [p.x, y, p.z] };
    }
  }
  return best;
}

/** The pillar a hand is inside, if any */
export function reach(hand: V3, pillars: readonly Pillar[], ready: (n: number) => boolean): number {
  for (const p of pillars) if (ready(p.n) && hand[1] < p.height + 0.3 && Math.hypot(hand[0] - p.x, hand[2] - p.z) < 0.16 + 0.03 * p.height) return p.n;
  return 0;
}

/** Where a teleport lands: inside the numbers' field, and never inside a pillar */
export function landing(x: number, z: number, radius: number, pillars: readonly Pillar[], standing: (n: number) => boolean): [number, number] {
  for (let i = 0; i < 4; i++) {
    const r = Math.hypot(x, z);
    if (r > radius) [x, z] = [(x * radius) / r, (z * radius) / r];
    const p = pillars.find((q) => standing(q.n) && Math.hypot(q.x - x, q.z - z) < 0.9);
    if (!p) break;
    const d = Math.hypot(x - p.x, z - p.z) || 1;
    [x, z] = d < 1e-3 || d === 1 ? [p.x + 0.95, p.z] : [p.x + ((x - p.x) * 0.95) / d, p.z + ((z - p.z) * 0.95) / d];
  }
  return [x, z];
}
