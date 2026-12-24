import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { isBlock, parseInk, setLine } from '../writing';

const ink = parseInk(JSON.parse(readFileSync('data/ink.json', 'utf8')));
const count = (s: string, w?: number) => { const b = setLine(ink, s, w); expect(isBlock(b, ink.outlines.length)).toBe(true); return b; };

describe('writing', () => {
  it('sets one glyph a letter, and wider words wider', () => {
    expect(count('light').glyphs).toHaveLength(25);
    expect(count('light on water').w).toBeGreaterThan(count('light').w);
  });

  it('breaks a line at the measure, between words, and centres each', () => {
    const b = count('There is a light on the water. Touch it.', 9);
    expect(b.lines.length).toBeGreaterThan(1);
    expect(b.w).toBeLessThanOrEqual(9000);
    expect(b.h).toBeGreaterThan(count('light').h * 1.9);
  });

  it('keeps words joined by a hard space together', () => {
    expect(count('a&nbsp;b c', 0.1).lines).toEqual([2, 3]);
  });

  it('raises a power and makes it smaller', () => {
    const [, , y0, s0, , , , y1, s1] = count('e<sup>x</sup>').glyphs;
    expect(y1!).toBeGreaterThan(y0!);
    expect(s1!).toBeLessThan(s0!);
  });

  it('stacks a fraction over a bar, also inside another', () => {
    const f = '<span class="fr"><i>1</i><i>2</i></span>';
    const b = count(f);
    expect(b.bars).toHaveLength(5);
    expect(b.glyphs[2]!).toBeGreaterThan(b.bars[1]!);
    expect(b.glyphs[7]!).toBeLessThan(b.bars[1]!);
    expect(count(`<span class="fr"><i>1</i><i>1 + ${f}</i></span>`).bars).toHaveLength(10);
  });

  it('says which letter is missing', () => {
    expect(() => setLine(ink, 'ж')).toThrow(/ж/);
    expect(() => setLine(ink, '<u>x</u>')).toThrow(/no such mark/);
  });
});
