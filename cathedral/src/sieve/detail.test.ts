import { describe, expect, it } from 'vitest';
import { perStrand, tierAt, triangles } from './detail';

const factor = (n: number) => { const f: number[] = []; for (let p = 2; n > 1; p++) while (n % p === 0) { f.push(p); n /= p; } return f; };
const numbers = [...Array.from({ length: 100 }, (_, i) => i + 1), 121].map((n) => {
  const q = Math.sqrt(n);
  return { pos: [2.6 * q * Math.cos(2 * Math.PI * q), 2.6 * q * Math.sin(2 * Math.PI * q)] as [number, number], factors: factor(n) };
});

describe('detail by distance', () => {
  it('keeps the threads under 200k triangles from anywhere a visitor can stand', () => {
    expect(triangles([-8.7, 7.05], numbers)).toBeLessThan(200_000);
    let seed = 7;
    const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
    for (let i = 0; i < 200; i++) {
      const r = 24 * Math.sqrt(rnd());
      const a = rnd() * 2 * Math.PI;
      expect(triangles([r * Math.cos(a), r * Math.sin(a)], numbers)).toBeLessThan(200_000);
    }
  });
  it('is finest up close', () => {
    expect([0, 7.9, 8, 16.9, 17, 60].map(tierAt)).toEqual([0, 0, 1, 1, 2, 2]);
  });
  it('gives every strand some threads', () => {
    expect(perStrand(7, 6)).toBe(2);
    expect(perStrand(40, 1)).toBe(40);
  });
});
