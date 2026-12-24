import { SchemaError } from './schema';

/**
 * Writing as light: the glyph outlines of data/ink.json, and how to set a short line of the app's own.
 * Whole pages come already set from the pipeline (data/shore.json); this sets what is said on the way:
 * captions, names, numbers that change. Both give the same thing, a Block.
 */
export interface Block {
  /** Thousandths of an em */
  w: number;
  h: number;
  /** outline, x, y, size, part: five numbers a glyph, from the top left corner, y up */
  glyphs: number[];
  /** x, y, width, height, part */
  bars: number[];
  /** How many glyphs are written by the end of each line */
  lines: number[];
}

export type FaceName = 'text' | 'label';
export interface Face {
  /** outline, width in ems, size */
  chars: Record<string, [number, number, number]>;
  kern: Record<string, number>;
}

/** data/ink.json, written by pipeline/shore.py; docs/schemas/ink.schema.json */
export interface InkFile {
  schema_version: number;
  em: number;
  /** SVG paths, y up; outline 0 is a plain square */
  outlines: string[];
  faces: Record<FaceName, Face>;
}

export const INK_SCHEMA_VERSION = 1;

export function parseInk(json: unknown): InkFile {
  const f = json as InkFile;
  if (!f || typeof f !== 'object') throw new SchemaError('ink.json is not an object');
  if (f.schema_version !== INK_SCHEMA_VERSION) throw new SchemaError(`ink.json has schema version ${String(f.schema_version)}; this app reads ${INK_SCHEMA_VERSION}`);
  if (!Array.isArray(f.outlines) || !f.outlines.length || !(f.em > 0)) throw new SchemaError('ink: outlines');
  for (const name of ['text', 'label'] as const) {
    const face = f.faces?.[name];
    if (!face?.kern || !face.chars || !Object.values(face.chars).every((c) => c.length === 3 && c[0] < f.outlines.length)) throw new SchemaError(`ink: the face '${name}'`);
  }
  return f;
}

/** Is this a block whose glyphs all exist? */
export function isBlock(b: Block | undefined, outlines = Infinity): b is Block {
  if (!b || !(b.w >= 0) || !(b.h >= 0) || !Array.isArray(b.glyphs) || b.glyphs.length % 5 || !Array.isArray(b.bars) || b.bars.length % 5) return false;
  for (let i = 0; i < b.glyphs.length; i += 5) if (!(b.glyphs[i]! >= 0 && b.glyphs[i]! < outlines)) return false;
  return Array.isArray(b.lines) && b.lines.at(-1) === b.glyphs.length / 5;
}

const LEAD = 1.24;
const ASCENT = 0.92;
const ENTITIES: Record<string, string> = { '&nbsp;': '\u00a0', '&lt;': '<', '&gt;': '>', '&amp;': '&' };

interface Bit {
  w: number;
  up: number;
  down: number;
  g: number[][];
  b: number[][];
}
const empty = (): Bit => ({ w: 0, up: 0, down: 0, g: [], b: [] });

/** Put b after a, moved by dx, dy and scaled by k */
function join(a: Bit, b: Bit, dx = 0, dy = 0, k = 1): void {
  const x = a.w + dx;
  for (const [o, gx, gy, s, p] of b.g) a.g.push([o!, x + gx! * k, dy + gy! * k, s! * k, p!]);
  for (const [bx, by, w, h, p] of b.b) a.b.push([x + bx! * k, dy + by! * k, w! * k, h! * k, p!]);
  a.w = x + b.w * k;
  a.up = Math.max(a.up, dy + b.up * k);
  a.down = Math.max(a.down, b.down * k - dy);
}

/** Set a line that may carry <b>, <i>, <sup>, <br> and fractions (<span class="fr"><i>over</i><i>under</i></span>) */
export function setLine(ink: InkFile, markup: string, measure = Infinity, face: FaceName = 'text', centred = true): Block {
  const tokens = markup.match(/<[^>]*>|&\w+;|[\s\S]/gu) ?? [];
  let at = 0;
  const lines: Bit[] = [empty()];

  const run = (until: string | null, name: FaceName, out: (word: Bit, space: number, brk: boolean) => void): void => {
    let word = empty();
    let last = '';
    let space = 0;
    const flush = (brk = false) => {
      if (word.g.length || word.b.length || brk) out(word, space, brk);
      word = empty();
      last = '';
      space = 0;
    };
    const inner = (end: string, f: FaceName): Bit => {
      const all = empty();
      run(end, f, (w, s) => join(all, w, all.w ? s : 0));
      return all;
    };
    while (at < tokens.length) {
      const t = tokens[at++]!;
      if (t === until) break;
      if (t === '<br>') flush(true);
      else if (t === '<sup>') {
        join(word, inner('</sup>', name), 0.02, 0.36, 0.62);
        last = '';
      } else if (t === '<b>') {
        // a bold run may be several words: keep them whole, as the page does
        join(word, inner('</b>', 'label'), 0, 0, name === 'label' ? 1 : 0.92);
        last = '';
      } else if (t === '<i>') {
        join(word, inner('</i>', name));
        last = '';
      } else if (t.startsWith('<span')) {
        const parts: Bit[] = [];
        while (at < tokens.length && tokens[at] !== '</span>') if (tokens[at++] === '<i>') parts.push(inner('</i>', name));
        at++;
        const [over, under] = [parts[0] ?? empty(), parts[1] ?? empty()];
        const k = 0.86;
        const w = Math.max(over.w, under.w) * k + 0.24;
        const f = empty();
        for (const [p, y] of [[over, 0.3 + 0.14 + over.down * k], [under, 0.3 - 0.14 - under.up * k]] as const) {
          f.w = 0;
          join(f, p, (w - p.w * k) / 2, y, k);
        }
        f.b.push([0.05, 0.28, w - 0.1, 0.045, 0]);
        f.w = w;
        join(word, f, 0.04);
        word.w += 0.04;
        last = '';
      } else if (t.startsWith('<')) throw new Error(`writing: no such mark: ${t}`);
      else {
        const c = ENTITIES[t] ?? t;
        if (/\s/.test(c) && c !== '\u00a0') {
          flush();
          space = ink.faces[name].chars[' ']![1];
          continue;
        }
        const f = ink.faces[name];
        if (c === '\u00a0') {
          word.w += f.chars[' ']![1];
          last = '';
          continue;
        }
        const m = f.chars[c];
        if (!m) throw new Error(`writing: no letter for ${JSON.stringify(c)} in data/ink.json`);
        join(word, { w: m[1], up: 0.72, down: 0.22, g: [[m[0], 0, 0, m[2], 0]], b: [] }, last ? (f.kern[last + c] ?? 0) : 0);
        last = c;
      }
    }
    flush();
  };

  run(null, face, (word, space, brk) => {
    let line = lines.at(-1)!;
    if (line.w && line.w + space + word.w > measure) lines.push((line = empty()));
    join(line, word, line.w ? space : 0);
    if (brk) lines.push(empty());
  });

  const set = lines.filter((l) => l.g.length || l.b.length);
  const w = Math.max(0, ...set.map((l) => l.w));
  const m = (v: number) => Math.round(v * 1000);
  const block: Block = { w: m(w), h: 0, glyphs: [], bars: [], lines: [] };
  let y = 0;
  for (const l of set) {
    const base = y - Math.max(ASCENT, l.up + 0.14);
    const x = centred ? (w - l.w) / 2 : 0;
    for (const [o, gx, gy, s, p] of l.g) block.glyphs.push(o!, m(x + gx!), m(base + gy!), m(s!), p!);
    for (const [bx, by, bw, bh, p] of l.b) block.bars.push(m(x + bx!), m(base + by!), m(bw!), m(bh!), p!);
    y = base - Math.max(LEAD - ASCENT, l.down + 0.1);
    block.lines.push(block.glyphs.length / 5);
  }
  block.h = m(-y);
  return block;
}
