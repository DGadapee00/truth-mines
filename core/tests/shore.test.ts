import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { memoryOf, parseShore, ShoreStory } from '../shore';

const read = () => JSON.parse(readFileSync('data/shore.json', 'utf8')) as Record<string, unknown>;
const file = parseShore(read());
const story = (side = 0) => new ShoreStory(file.shores[side]!, memoryOf(null));

describe('the shore', () => {
  it('refuses another version, and a page with a broken block', () => {
    expect(() => parseShore({ ...read(), schema_version: 2 })).toThrow(/version 2/);
    const bad = read() as { shores: { places: { page: { says: { glyphs: number[] } } }[] }[] };
    bad.shores[0]!.places[0]!.page.says.glyphs.pop();
    expect(() => parseShore(bad)).toThrow(/page of/);
  });

  it.each([0, 1])('shore %i can be walked from the first light to the last, one light waking after another', (side) => {
    const s = story(side);
    const seen: string[] = [];
    expect(s.awake(s.side.order[0]!)).toBe(true);
    for (let i = 0; i < 20; i++) {
      const w = s.waiting();
      if (w) {
        expect(s.finish(w.id)).toBe(true);
        expect(s.finish(w.id)).toBe(false);
        seen.push(w.id);
        continue;
      }
      const n = s.next();
      if (!n) break;
      s.wake(n.id);
    }
    expect(seen).toEqual(s.side.order);
    expect(s.whole).toBe(true);
    expect(s.risen).toBe(false);
    s.rise();
    expect(s.risen).toBe(true);
  });

  it('a light does not wake before what leads to it is done', () => {
    const s = story();
    expect(s.next()).toBeUndefined();
    s.finish(s.side.order[0]!);
    expect(s.next()?.id).toBe(s.side.order[1]);
  });

  it('remembers a guess and answers it, and says nothing where none was made', () => {
    const s = story();
    const p = s.side.places.find((q) => q.then)!;
    expect(s.answer(p.id)).toBe('');
    s.guess(p.id, 1);
    expect(s.answer(p.id)).toBe(p.then![1]);
  });

  it('counts the ideas beneath every place done, fewer as more are done', () => {
    const s = story();
    const [a, b] = s.side.order as [string, string];
    s.finish(a);
    const one = s.shared();
    s.finish(b);
    expect(one).toBeGreaterThan(0);
    expect(s.shared()).toBeLessThanOrEqual(one);
  });

  it('keeps what was done where the device allows it, and carries on where it does not', () => {
    const kept = new Map<string, string>();
    const store = { getItem: (k: string) => kept.get(k) ?? null, setItem: (k: string, v: string) => void kept.set(k, v) };
    memoryOf(store).set('done-x', '1');
    expect(memoryOf(store).get('done-x')).toBe('1');
    const shut = memoryOf({ getItem: () => { throw new Error('no'); }, setItem: () => { throw new Error('no'); } });
    shut.set('a', '1');
    expect(shut.get('a')).toBe('1');
    expect(shut.get('b')).toBeNull();
  });
});
