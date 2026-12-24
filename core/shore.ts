import { SchemaError } from './schema';
import { isBlock, type Block } from './writing';

/**
 * Two shores of eight places: what is awake, what has been done, and what is said on the way from one to the next.
 * No graphics and no clock. The places, their pages and the roots beneath them are data/shore.json.
 */
export type Dot = [number, number, number, number];
export interface FigurePart {
  id: string;
  hue: [number, number, number];
  from: number;
  to: number;
  glow: number;
  /** x, y, x, y, ... */
  lines: number[][];
  /** x, y, size, kind */
  dots: Dot[];
  labels: (Block & { at: [number, number] })[];
}
export interface Page {
  says: Block;
  steps: Block[];
  questions: { ask: Block; answer: Block }[];
  record: Block;
  figure: { size: number; parts: FigurePart[] };
}
export interface Place {
  id: string;
  title: string;
  question: string;
  theorem: string;
  hue: [number, number, number];
  /** Places that must be done before this one can wake */
  after: string[];
  lead?: string;
  ask?: string;
  guess?: [string, string];
  then?: [string, string];
  /** Where on the arc, from 1 (left) to -1 (right) */
  turn: number;
  depth: number;
  likeness: { lines: number[][]; dots: [number, number, number, number, number][] };
  page: Page;
  words: { says: string; steps: string[]; questions: [string, string][] };
}
export interface Roots {
  /** turn, how far out (0 to 1), a bit for each place that rests on it */
  nodes: [number, number, number][];
  edges: [number, number][];
  /** For each place, the ideas it rests on */
  below: number[][];
  tips: number[];
}
export interface ShoreSide {
  order: string[];
  places: Place[];
  roots: Roots;
}
/** data/shore.json, written by pipeline/shore.py; docs/schemas/shore.schema.json */
export interface ShoreFile {
  schema_version: number;
  conventions: Record<string, string>;
  reviewed: boolean;
  eye: number;
  out: number;
  bank: number;
  spread: number;
  measure: number;
  /** Metres, except `em`: the height of an em in metres */
  reading: { distance: number; em: number; top: number; bottom: number };
  shores: ShoreSide[];
}

export const SHORE_SCHEMA_VERSION = 1;

export function parseShore(json: unknown): ShoreFile {
  const f = json as ShoreFile;
  if (!f || typeof f !== 'object') throw new SchemaError('shore.json is not an object');
  if (f.schema_version !== SHORE_SCHEMA_VERSION) throw new SchemaError(`shore.json has schema version ${String(f.schema_version)}; this app reads ${SHORE_SCHEMA_VERSION}`);
  if (![f.eye, f.out, f.bank, f.spread, f.reading?.distance, f.reading?.em].every((v) => v > 0)) throw new SchemaError('shore: distances');
  if (!Array.isArray(f.shores) || !f.shores.length) throw new SchemaError('shore: shores');
  for (const s of f.shores) {
    const ids = new Set(s.places?.map((p) => p.id));
    if (!s.places?.length || ids.size !== s.places.length || s.order?.length !== ids.size || !s.order.every((i) => ids.has(i))) throw new SchemaError('shore: the order of the places');
    const n = s.roots?.nodes?.length ?? 0;
    if (!s.roots?.edges?.every(([a, b]) => a < n && b < n) || s.roots.below.length !== ids.size || s.roots.tips.length !== ids.size) throw new SchemaError('shore: roots');
    for (const p of s.places) {
      const g = p.page;
      const blocks = [g?.says, g?.record, ...(g?.steps ?? []), ...(g?.questions ?? []).flatMap((q) => [q.ask, q.answer])];
      if (!g?.steps?.length || !blocks.every((b) => isBlock(b))) throw new SchemaError(`shore: the page of ${p.id}`);
      if (!p.after.every((a) => ids.has(a)) || (!!p.ask && (p.guess?.length !== 2 || p.then?.length !== 2))) throw new SchemaError(`shore: the way to ${p.id}`);
    }
  }
  return f;
}

/** Keeps what the visitor has done, where the device allows it */
export interface Memory {
  get(key: string): string | null;
  set(key: string, value: string): void;
}
export function memoryOf(store: Pick<Storage, 'getItem' | 'setItem'> | null, prefix = 'shore-'): Memory {
  const mine = new Map<string, string>();
  return {
    get(k) {
      try {
        return mine.get(k) ?? store?.getItem(prefix + k) ?? null;
      } catch {
        return mine.get(k) ?? null;
      }
    },
    set(k, v) {
      mine.set(k, v);
      try {
        store?.setItem(prefix + k, v);
      } catch {
        // a private window: it lasts as long as the page
      }
    },
  };
}

/** One shore, as far as this visitor has come */
export class ShoreStory {
  constructor(
    readonly side: ShoreSide,
    readonly memory: Memory,
  ) {}

  place(id: string): Place {
    const p = this.side.places.find((q) => q.id === id);
    if (!p) throw new Error(`no such place: ${id}`);
    return p;
  }
  done(id: string): boolean {
    return this.memory.get(`done-${id}`) === '1';
  }
  /** The first place is awake from the start */
  awake(id: string): boolean {
    return id === this.side.order[0] || this.done(id) || this.memory.get(`awake-${id}`) === '1';
  }
  /** True the first time only */
  finish(id: string): boolean {
    const first = !this.done(id);
    this.memory.set(`done-${id}`, '1');
    return first;
  }
  wake(id: string): void {
    this.memory.set(`awake-${id}`, '1');
  }
  get count(): number {
    return this.side.places.filter((p) => this.done(p.id)).length;
  }
  get whole(): boolean {
    return this.count === this.side.places.length;
  }
  /** Every light came up out of the water: seen once, it stays so */
  get risen(): boolean {
    return this.memory.get(`risen-${this.side.order[0]}`) === '1';
  }
  rise(): void {
    this.memory.set(`risen-${this.side.order[0]}`, '1');
  }
  /** The next light that can wake */
  next(): Place | undefined {
    return this.side.order.map((id) => this.place(id)).find((p) => !this.awake(p.id) && p.after.every((a) => this.done(a)));
  }
  /** A light that is awake and has not been to */
  waiting(): Place | undefined {
    return this.side.order.map((id) => this.place(id)).find((p) => this.awake(p.id) && !this.done(p.id));
  }
  guess(id: string, k: 0 | 1): void {
    this.memory.set(`guess-${id}`, String(k));
  }
  /** What to say on coming back from a place that was guessed at */
  answer(id: string): string {
    const k = this.memory.get(`guess-${id}`);
    const p = this.place(id);
    return k === '0' || k === '1' ? (p.then?.[Number(k) as 0 | 1] ?? '') : '';
  }
  /** Ideas that lie beneath every place done so far. One that rests on almost nothing can be left out. */
  shared(except?: string): number {
    const mine = this.side.places.map((p, i) => ({ p, i })).filter(({ p }) => this.done(p.id) && p.id !== except);
    const [first, ...rest] = mine.map(({ i }) => new Set(this.side.roots.below[i]));
    return first ? [...first].filter((k) => rest.every((s) => s.has(k))).length : 0;
  }
}
