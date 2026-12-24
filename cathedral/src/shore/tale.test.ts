import { readdirSync, readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { memoryOf, parseShore, ShoreStory } from '../../../core/shore';
import { parseInk, setLine } from '../../../core/writing';
import { REVIEWED_LINES, shore as lines } from '../copy';
import { Tale } from './tale';

const data = (f: string) => JSON.parse(readFileSync(new URL(`../../../data/${f}`, import.meta.url), 'utf8')) as unknown;
const file = parseShore(data('shore.json'));

function walk(side: number, headset = false) {
  const said: string[] = [];
  const log = { said, woken: [] as string[], offered: null as readonly [string, string] | null, rose: false };
  const story = new ShoreStory(file.shores[side]!, memoryOf(null));
  const tale = new Tale(story, side === 0, {
    headset,
    tell: (t) => void (t && said.push(t)),
    offer: (two) => void (log.offered = two),
    side: () => 0,
    rouse: (id) => void log.woken.push(id),
    rise: () => void (log.rose = true),
    bell: () => {},
  });
  const go = (s: number) => { for (let i = 0; i < s * 10; i++) tale.step(0.1); };
  return { log, story, tale, go };
}

describe('what is said on the shore', () => {
  it.each([0, 1])('leads on shore %i from the first light to the last, one light at a time, and then the roots rise', (side) => {
    const { log, story, tale, go } = walk(side);
    tale.greet();
    expect(log.said).toHaveLength(1);
    const { order } = story.side;
    let next: string | undefined = order[0];
    for (let i = 0; next && i < 20; i++) {
      story.finish(next);
      tale.greet(next);
      go(50);
      if (log.offered) {
        const { id } = tale.asking!;
        expect(log.woken).not.toContain(id); // it wakes once its question is answered
        tale.choose(i % 2 ? 1 : 0);
        expect(log.offered).toBeNull();
        go(30);
        expect(log.woken).toContain(id);
      }
      next = story.waiting()?.id;
    }
    expect(story.whole).toBe(true);
    expect([order[0], ...log.woken].sort()).toEqual([...order].sort());
    go(100);
    expect(log.rose).toBe(true);
    expect(tale.crossable).toBe(true);
  });

  it('opens the way across only after the last light on the first shore, and says how to touch things for the hands there are', () => {
    const flat = walk(0);
    flat.tale.greet();
    expect(flat.tale.crossable).toBe(false);
    const worn = walk(0, true);
    worn.tale.greet();
    expect(worn.log.said[0]).toMatch(/trigger/);
    expect(flat.log.said[0]).not.toMatch(/trigger/);
    expect(walk(1).tale.crossable).toBe(true);
  });

  it('plays the ending again, and still opens the way across, when it is cut short before the roots rise', () => {
    const { log, story, tale, go } = walk(0);
    for (const id of story.side.order) story.finish(id);
    tale.greet();
    go(3);
    tale.hush(); // the headset goes on, or the writing is opened
    go(20);
    expect(log.rose).toBe(false);
    tale.greet();
    go(100);
    expect(log.rose).toBe(true);
    expect(tale.crossable).toBe(true);
  });

  it('stops in the middle when someone goes to a light, and takes its question back', () => {
    const { log, story, tale, go } = walk(0);
    story.finish('bridges');
    tale.greet('bridges');
    go(50);
    expect(log.offered).not.toBeNull();
    tale.hush();
    expect(log.offered).toBeNull();
    const n = log.said.length;
    tale.here = false;
    go(60);
    expect(log.said).toHaveLength(n);
  });
});

describe('the shore’s words', () => {
  const every = () => [
    lines.lies('Three', 12, true), lines.held(300),
    ...Object.entries(lines).filter(([k]) => k !== 'lies' && k !== 'held').map(([, f]) => (f as () => ReturnType<typeof lines.first>)()),
  ];
  it('are drafts until a person approves them', () => {
    for (const l of every()) expect(l.draft, l.id).toBe(!REVIEWED_LINES.has(l.id));
    expect(file.reviewed).toBe(false);
  });

  it('can all be written in light: every letter the places, the lines and the prompts use is on the sheet', () => {
    const ink = parseInk(data('ink.json'));
    const here = new URL('.', import.meta.url);
    const sources = ['reading.ts', 'main.ts', ...readdirSync(new URL('scenes/', here)).map((f) => `scenes/${f}`)].map((f) => readFileSync(new URL(f, here), 'utf8'));
    const said = sources.flatMap((s) => [...s.matchAll(/(?:tell\(|html = |choices\.add\(|return )(?:[^'"`\n;]*?\? )?(['"`])((?:(?!\1).)*)\1/g)].map((m) => m[2]!.replace(/\$\{[^}]*\}/g, '0').replace(/\\u([\da-f]{4})/g, (_, h: string) => String.fromCharCode(parseInt(h, 16)))));
    expect(said.length).toBeGreaterThan(150);
    for (const t of [...said.filter((x) => !/[;{}]|^#|\bvec|gl_/.test(x)), ...every().map((l) => l.text)]) expect(() => setLine(ink, t, 25), t).not.toThrow();
    for (const p of file.shores.flatMap((s) => s.places)) for (const t of [p.title, p.question, ...(p.guess ?? [])]) expect(() => setLine(ink, t, 22, 'label'), t).not.toThrow();
  });
});
