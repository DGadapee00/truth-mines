import type { Place, ShoreStory } from '../../../core/shore';
import { shore as lines, type Line } from '../copy';

/** What the telling needs from whatever shows it */
export interface Stage {
  readonly headset: boolean;
  tell(html: string, secs: number): void;
  /** Offer two answers, or take them away */
  offer(two: readonly [string, string] | null): void;
  /** Which way to look for a place that is out of sight: more than nothing when to the left, less when to the right */
  side(id: string): number;
  /** A light wakes */
  rouse(id: string): void;
  /** The roots come up out of the water */
  rise(): void;
  bell(hz: number, v?: number): void;
}

/** What is said on a shore between one place and the next: one thing at a time, and only while you stand there. */
export class Tale {
  now = 0;
  /** Standing on the shore, and nothing is being read */
  here = true;
  asking: Place | null = null;
  roseAt: number;
  private cues: [number, () => void][] = [];

  constructor(
    readonly story: ShoreStory,
    readonly first: boolean,
    private readonly stage: Stage,
  ) {
    this.roseAt = story.risen ? -1e3 : Infinity;
  }

  step(dt: number): void {
    this.now += dt;
    for (const c of this.cues.filter((x) => this.now >= x[0])) {
      const i = this.cues.indexOf(c);
      if (i < 0) continue;
      this.cues.splice(i, 1);
      c[1]();
    }
  }
  at(t: number, f: () => void): void {
    this.cues.push([this.now + t, f]);
  }
  /** Say nothing more, and take back any question */
  hush(): void {
    this.cues = [];
    this.stage.tell('', 0);
    if (this.asking) this.stage.offer(null);
    this.asking = null;
  }
  private say(l: Line, secs: number): void {
    this.stage.tell(l.text, secs);
  }
  private where(p: Place): string {
    const s = this.stage.side(p.id);
    return s ? (s > 0 ? lines.left() : lines.right()).text : '';
  }

  /** On arriving, and on coming back from a place: `fresh` is one just finished for the first time */
  greet(fresh: string | null = null): void {
    const { story, stage } = this;
    this.cues = [];
    const n = story.count;
    if (fresh === null) {
      if (!n) return this.say(this.first ? (stage.headset ? lines.firstVr() : lines.first()) : lines.another(), 14);
      if (story.risen) return this.say(this.first ? lines.restOther() : lines.rest(), 10);
      const p = story.waiting();
      if (p && !story.next()) return stage.tell(`${lines.waiting().text} ${this.where(p)}`.trim(), 9);
      return this.onward();
    }
    let t = 0;
    const say = (html: string, secs: number) => {
      this.at(t, () => stage.tell(html, secs));
      t += secs + 0.7;
    };
    const answer = story.answer(fresh);
    if (answer) say(answer, 7);
    if (n === 1) say(lines.roots().text, 9);
    if (n === 1 && this.first) say((stage.headset ? lines.writingVr() : lines.writing()).text, 11);
    if (n === 3) {
      // the sky lies beneath everything and rests on almost nothing, so it is left out of the count
      const sky = this.first && story.done('sky');
      say(lines.lies('Three', story.shared(sky ? 'sky' : undefined), !sky).text, 8);
    }
    this.at(t, () => this.onward());
  }

  onward(): void {
    const { story, stage } = this;
    if (!this.here || this.asking) return;
    const p = story.next();
    if (p) {
      stage.tell(p.lead ?? '', 6.5);
      this.at(7, () => {
        if (p.ask && p.guess) {
          this.asking = p;
          stage.tell(p.ask, 1e6);
          this.at(1.6, () => this.asking === p && stage.offer(p.guess!));
        } else {
          this.rouse(p);
          const w = this.where(p);
          if (w) stage.tell(w, 5);
          this.at(6, () => this.onward());
        }
      });
    } else if (story.whole && !story.risen) this.rise();
  }

  choose(k: 0 | 1): void {
    const p = this.asking;
    if (!p) return;
    this.asking = null;
    this.stage.offer(null);
    this.story.guess(p.id, k);
    this.say(lines.go(), 4);
    this.at(1.2, () => {
      this.rouse(p);
      const w = this.where(p);
      if (w) this.at(3, () => this.stage.tell(`${lines.woken().text} ${w}`, 8));
      this.at(w ? 12 : 5, () => this.onward());
    });
  }

  private rouse(p: Place): void {
    this.story.wake(p.id);
    this.stage.rouse(p.id);
  }

  private rise(): void {
    const { story, stage } = this;
    this.say(lines.last(), 6);
    this.at(7, () => {
      story.rise(); // not before: if this is cut short, it is told again
      this.roseAt = this.now;
      stage.rise();
    });
    [110, 146.8, 165, 220, 277.2, 330, 440].forEach((hz, i) => this.at(7 + i * 1.5, () => stage.bell(hz, 0.7)));
    const say = (t: number, l: Line, secs: number) => this.at(t, () => this.say(l, secs));
    say(11, lines.held(story.side.roots.nodes.length - story.side.places.length), 10);
    if (this.first) {
      say(23, lines.sky(), 9);
      say(34, lines.one(), 12);
      say(48, stage.headset ? lines.behindVr() : lines.behind(), 12);
    } else {
      say(23, lines.turning(), 11);
      say(36, lines.falling(), 12);
      say(50, lines.deep(), 14);
      say(66, lines.proved(), 14);
    }
  }
  /** Whether the way to the other shore is open */
  get crossable(): boolean {
    return this.here && !this.asking && (!this.first || (this.story.risen && this.now - this.roseAt > 48));
  }
}
