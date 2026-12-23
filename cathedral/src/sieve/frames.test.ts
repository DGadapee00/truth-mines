import { describe, expect, it } from 'vitest';
import { FrameLog } from './frames';

const run = (gaps: number[]) => { const f = new FrameLog(72); let t = 100; f.frame(t); for (const g of gaps) f.frame((t += g)); return f; };

describe('frame log', () => {
  it('averages, and counts frames over one and a half times the target', () => {
    const f = run([...Array<number>(90).fill(1000 / 72), ...Array<number>(10).fill(2000 / 72)]);
    expect(f.fps).toBeCloseTo((100 * 72) / 110, 1);
    expect(f.slowShare).toBeCloseTo(0.1);
    expect(f.summary()).toBe('Ran at 65 frames a second (aim 72); 10.0% of frames were late.');
  });
  it('ignores a long gap, and says nothing from a glimpse', () => {
    expect(run([...Array<number>(40).fill(1000 / 72), 9000]).fps).toBeCloseTo(72, 1);
    expect(run([14]).summary()).toMatch(/Too short/);
  });
});
