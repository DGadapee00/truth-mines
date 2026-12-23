/**
 * How finely each pillar is woven in the headset, by its distance from the visitor. Chosen again after
 * each teleport. The nearest pillars keep the trial's full 40 threads: that is the look.
 */
export interface Tier {
  /** Pillars nearer than this (metres) */
  within: number;
  threads: number;
  segments: number;
  /** Reflections use this many of the threads */
  mirrored: number;
  /** Fewer threads are drawn wider and brighter, so a pillar keeps its light */
  gain: number;
}

export const TIERS: readonly Tier[] = [
  { within: 8, threads: 40, segments: 44, mirrored: 18, gain: 1 },
  { within: 17, threads: 26, segments: 28, mirrored: 12, gain: 1.25 },
  { within: Infinity, threads: 16, segments: 18, mirrored: 7, gain: 1.6 },
];

export const tierAt = (distance: number): number => TIERS.findIndex((t) => distance < t.within);

/** Threads for each strand of a pillar with this many prime factors */
export const perStrand = (threads: number, strands: number): number => Math.max(2, Math.round(threads / strands));

export function triangles(eye: readonly [number, number], numbers: readonly { pos: readonly [number, number]; factors: readonly number[] }[]): number {
  let sum = 0;
  for (const m of numbers) {
    const k = m.factors.length;
    if (!k) continue;
    const t = TIERS[tierAt(Math.hypot(m.pos[0] - eye[0], m.pos[1] - eye[1]))]!;
    sum += k * (perStrand(t.threads, k) + perStrand(t.mirrored, k)) * t.segments * 2;
  }
  return sum;
}
