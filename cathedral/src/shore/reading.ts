import type { Block } from '../../../core/writing';
import type { FigurePart, Place, ShoreFile } from '../../../core/shore';
import { Choice, Choices } from './choices';
import type { Ink, Text } from './ink';
import { WARM } from './ink';
import { mix, smooth } from './kit';
import type { Strokes } from './strokes';

export interface Frame {
  /** The eyes it is written for, which way it hangs from them, and how far */
  x: number;
  z: number;
  yaw: number;
  distance: number;
  /** Heights of its first line and its last */
  top: number;
  bottom: number;
  /** One above the other instead of side by side: a picture that is taller than wide */
  tall: boolean;
}
const GAP = 1.15; // ems between one line of thought and the next
const FIGURE = 11.5; // ems from the figure's column to the writing's
const DIM: readonly [number, number, number] = [0.86, 0.9, 1];

interface Item {
  t: Text;
  block: Block;
  /** Ems from the top of everything that has been written */
  from: number;
  asks: boolean;
}

/**
 * Why a place is true, written in the air a line at a time. Each new line is asked for. What it speaks of glows beside it,
 * in the colour of its own words. It hangs where it was opened, and fades when it is let go.
 */
export class Reading {
  frame: Frame | null = null;
  place: Place | null = null;
  /** How many lines have been asked for */
  said = 0;
  private now = 0;
  private titles: Choice[] = [];
  private items: Item[] = [];
  private head: Item | null = null;
  private more: Choice | null = null;
  private let: Choice | null = null;
  private moreAt = Infinity;
  private scroll = 0;
  private labels: { t: Text; part: number; at: [number, number] }[] = [];
  private lit: number[] = [];
  private show = 0;
  private want = 0;
  private readonly em: number;

  constructor(
    private readonly ink: Ink,
    private readonly choices: Choices,
    private readonly strokes: Strokes,
    private readonly file: ShoreFile,
    private readonly on: { opened(p: Place): void; closed(): void; chime(k: number): void },
  ) {
    this.em = file.reading.em;
  }

  get open(): boolean {
    return this.frame !== null;
  }
  /** A spot on the sheet of air: metres to the right of its middle, and height */
  private spot(right: number, y: number): [number, number, number, number] {
    const f = this.frame!;
    const [s, c] = [Math.sin(f.yaw), Math.cos(f.yaw)];
    return [f.x + f.distance * s - right * c, y, f.z + f.distance * c + right * s, f.yaw];
  }

  /** The titles of what has been found, to choose from */
  list(places: readonly Place[], frame: Frame): void {
    this.close(false);
    this.frame = frame;
    const rows = frame.tall || places.length <= 8 ? places.length : Math.ceil(places.length / 2);
    const step = Math.min(0.25, (frame.top - frame.bottom - 0.1) / Math.max(rows, 6));
    const mid = (frame.top + frame.bottom) / 2 + 0.1;
    this.titles = places.map((p, i) => {
      const column = Math.floor(i / rows);
      const x = places.length > rows ? (column - 0.5) * 2.1 : 0;
      const colour = [mix(p.hue[0], 1, 0.35), mix(p.hue[1], 1, 0.35), mix(p.hue[2], 1, 0.35)] as const;
      return this.choices.add(p.title, { em: 0.135, colour }, () => this.read(p)).at(...this.spot(x, mid + ((rows - 1) / 2 - (i % rows)) * step));
    });
    this.addClose();
  }
  private addClose(): void {
    const f = this.frame!;
    this.let = this.choices.add('Let it fade', { em: 0.085, colour: [0.55, 0.66, 0.9] }, () => this.close()).at(...this.spot(f.tall ? 0.72 : 1.45, f.bottom - 0.16));
  }

  read(p: Place): void {
    for (const t of this.titles) t.drop();
    this.titles = [];
    this.place = p;
    this.said = 0;
    this.scroll = 0;
    this.want = 1;
    const { page } = p;
    this.lit = page.figure.parts.map(() => 0);
    this.head = this.write(page.says, 0, false);
    this.labels = page.figure.parts.flatMap((part, i) => part.labels.map((l) => ({ t: this.ink.text().set(l, { em: this.em, colour: part.hue, ax: 0.5, ay: 0.5 }), part: i, at: l.at })));
    this.moreAt = this.now + this.head.t.writing * 0.6 + 0.8;
    this.on.opened(p);
  }
  private write(block: Block, from: number, asks: boolean): Item {
    const t = this.ink.text().set(block, { em: this.em, colour: asks ? DIM : WARM, tints: this.place!.page.figure.parts.map((q) => q.hue), ax: 0, ay: 0, written: true });
    t.alpha = 1;
    t.show = 1;
    return { t, block, from, asks };
  }

  /** Everything there is to say, in order */
  private get script(): { block: Block; asks: boolean }[] {
    const { steps, questions, record } = this.place!.page;
    return [
      ...steps.map((block) => ({ block, asks: false })),
      ...questions.flatMap((q) => [{ block: q.ask, asks: true }, { block: q.answer, asks: false }]),
      { block: record, asks: false },
    ];
  }
  get length(): number {
    return this.place ? this.script.length : 0;
  }
  private get prompt(): string {
    const { steps, questions } = this.place!.page;
    if (this.said === 0) return 'Why?';
    if (this.said < steps.length) return 'And then?';
    const k = this.said - steps.length;
    if (k >= 2 * questions.length) return 'And in the record?';
    return k % 2 ? 'I have thought about it' : k ? 'Another question' : 'Something to think about';
  }

  next(): void {
    const { script } = this;
    const s = script[this.said];
    if (!s) return;
    this.more?.drop();
    this.more = null;
    const before = this.items.at(-1);
    const item = this.write(s.block, before ? before.from + before.block.h / 1000 + GAP : 0, s.asks);
    this.items.push(item);
    this.said++;
    this.on.chime(this.said);
    this.moreAt = this.said < script.length ? this.now + item.t.writing * 0.7 + 0.5 : Infinity;
  }

  close(tell = true): void {
    if (!this.frame) return;
    for (const c of [...this.titles, this.more, this.let]) c?.drop();
    for (const i of [this.head, ...this.items]) i?.t.drop();
    for (const l of this.labels) l.t.drop();
    this.titles = [];
    this.items = [];
    this.labels = [];
    this.head = this.more = this.let = null;
    this.moreAt = Infinity;
    this.want = 0;
    if (tell) {
      this.leaving = { frame: this.frame, place: this.place };
      this.frame = null;
      this.place = null;
      this.on.closed();
    }
  }
  /** What the figure needs while it fades */
  private leaving: { frame: Frame; place: Place | null } | null = null;

  update(dt: number): void {
    this.now += dt;
    this.show += (this.want - this.show) * (1 - Math.exp(-dt * (this.want ? 1.6 : 3)));
    const { em } = this;
    if (this.frame && this.place) {
      const f = this.frame;
      const left = f.tall ? -(this.file.measure * em) / 2 : -(this.file.measure * em) / 2 + (FIGURE * em) / 2;
      const top = f.tall ? f.top - FIGURE * em * 1.04 : f.top;
      const headH = (this.head!.block.h / 1000 + GAP * 1.1) * em;
      const last = this.items.at(-1);
      const inRecord = last?.block === this.place.page.record;
      const room = top - (inRecord ? 0 : headH) - f.bottom;
      const all = last ? (last.from + last.block.h / 1000) * em : 0;
      // a very long line is read from its top, not its end
      const goal = !last ? 0 : inRecord ? last.from * em - Math.max(0, room - (last.block.h / 1000) * em) * 0.4 : Math.max(0, Math.min(all - room, last.from * em));
      this.scroll += (goal - this.scroll) * (1 - Math.exp(-dt * 2.6));
      this.head!.t.at(...this.spot(left, top));
      this.head!.t.show = inRecord ? 0 : 0.92;
      const under = top - (inRecord ? 0 : headH);
      for (const i of this.items) {
        const y = under - i.from * em + this.scroll;
        i.t.at(...this.spot(left, y));
        const hidden = smooth(under + 0.01, under + 0.16, y);
        i.t.show = i === last ? 1 : (inRecord ? 0 : 0.42) * (1 - hidden);
        i.t.rate = 2.4;
      }
      if (this.now > this.moreAt) {
        this.moreAt = Infinity;
        this.more = this.choices.add(this.prompt, { em: 0.105, colour: [1, 0.8, 0.46], ax: 0 }, () => this.next());
      }
      const end = last ? under - all + this.scroll : under;
      this.more?.at(...this.spot(left, Math.max(f.bottom - 0.16, end - 0.17)));
    }
    this.figure(dt, last(this.items));
  }

  /** What is spoken of, beside the words: the parts the newest line names glow in the colour of their names */
  private figure(dt: number, item: Item | undefined): void {
    const { em, strokes } = this;
    const f = this.frame ?? this.leaving?.frame;
    const place = this.place ?? this.leaving?.place;
    if (!f || !place || this.show < 0.004) {
      if (strokes.lines || strokes.dots) {
        strokes.clear();
        strokes.send();
      }
      if (this.show < 0.004) this.leaving = null;
      return;
    }
    const { parts, size } = place.page.figure;
    const step = Math.min(Math.max(this.said - 1, 0), place.page.steps.length - 1);
    const named = new Set<number>();
    const words = item ?? this.head;
    if (words) for (const list of [words.block.glyphs, words.block.bars]) for (let i = 4; i < list.length; i += 5) if (list[i]) named.add(list[i]! - 1);
    const half = (size * em) / 2;
    const width = this.file.measure * em;
    const cx = f.tall ? 0 : -(width + FIGURE * em) / 2 + half * 0.9;
    const cy = f.tall ? f.top - half : (f.top + f.bottom) / 2 + 0.12;
    const was = this.frame;
    this.frame = f;
    const at = (x: number, y: number) => {
      const s = this.spot(cx + x * half, cy + y * half);
      return { x: s[0], y: s[1], z: s[2] };
    };
    strokes.clear();
    parts.forEach((p: FigurePart, i) => {
      const here = step >= p.from && step <= p.to;
      const goal = here ? (named.has(i) ? 1 : 0.34) : 0;
      this.lit[i]! += (goal - this.lit[i]!) * (1 - Math.exp(-dt * 2.6));
      const e = this.lit[i]! * p.glow * this.show * (1 + (named.has(i) ? 0.14 * Math.sin(this.now * 2.1 + i) : 0));
      if (e < 0.004) return;
      const c = { r: p.hue[0], g: p.hue[1], b: p.hue[2] };
      for (const l of p.lines) {
        let a = at(l[0]!, l[1]!);
        for (let k = 2; k < l.length; k += 2) {
          const b = at(l[k]!, l[k + 1]!);
          strokes.line(a, b, c, e * 0.95, 0.0065, c, e * 0.95, 0);
          a = b;
        }
      }
      for (const [x, y, r, kind] of p.dots) strokes.dot(at(x, y), c, e * (kind === 2 ? 0.35 : 0.8), r * half, kind);
    });
    strokes.send();
    for (const l of this.labels) {
      const p = at(...l.at);
      l.t.at(p.x, p.y, p.z, f.yaw);
      l.t.show = Math.min(1, this.lit[l.part]! * 1.4) * this.show;
      l.t.rate = 8;
    }
    this.frame = was;
  }
}
const last = <T,>(a: readonly T[]): T | undefined => a[a.length - 1];
