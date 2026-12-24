import type { Ink, Text } from './ink';

export interface Seat {
  /** Where the eyes are, which way they face, and world units to a metre */
  x: number;
  y: number;
  z: number;
  yaw: number;
  unit: number;
  /** The place lies low, so what is said hangs above it */
  above?: boolean;
}
/** Metres ahead, and how far below the eyes: low enough to leave the sky alone, near enough to read */
const AHEAD = 3.7;
const BELOW = 0.74;
const EM = 0.088;

/** What is said on the way: on the page for a screen, low in the air in a headset. It fades by itself. */
export class Voice {
  text = '';
  private until = Infinity;
  private readonly line: Text;
  private readonly mark: Text;
  private yaw = NaN;

  constructor(
    private readonly ink: Ink,
    private readonly el: HTMLElement,
    private readonly draft: boolean,
  ) {
    this.line = ink.text();
    this.mark = ink.text().say('draft', { colour: [0.45, 0.4, 0.24] }, Infinity, 'label');
  }
  /** Say this for so many seconds; say nothing when it is empty */
  tell(html: string, now: number, secs: number, draft = this.draft): void {
    this.marked = draft;
    this.el.classList.toggle('gone', !html);
    this.until = html ? now + secs : Infinity;
    if (html) {
      this.el.innerHTML = html;
      this.el.dataset.draft = String(draft);
      this.line.say(html, { em: EM, ay: 0 }, 25);
      this.fresh = true;
    }
    this.text = html ? (this.el.textContent ?? '') : '';
  }
  private fresh = false;
  private marked = false;
  update(now: number, seat: Seat | null): void {
    if (now > this.until) this.tell('', now, 0);
    const on = !!this.text && !!seat;
    this.line.show = on ? 1 : 0;
    this.line.rate = on ? 3.5 : 2.2;
    if (seat && (this.fresh || Number.isNaN(this.yaw))) {
      this.fresh = false;
      this.line.alpha = 0;
      // Lines that follow one another stay in one place, unless the visitor has turned away from it.
      const off = Math.atan2(Math.sin(seat.yaw - this.yaw), Math.cos(seat.yaw - this.yaw));
      if (!(Math.abs(off) < 0.45)) this.yaw = seat.yaw;
      const { unit: k } = seat;
      this.line.em = EM * k;
      this.line.at(seat.x + AHEAD * k * Math.sin(this.yaw), seat.y + (seat.above ? 0.62 : -BELOW) * k, seat.z + AHEAD * k * Math.cos(this.yaw), this.yaw);
      this.mark.em = EM * 0.5 * k;
      this.mark.at(this.line.p.x, this.line.p.y - this.line.size[1] - 0.05 * k, this.line.p.z, this.yaw);
    }
    if (!seat) this.yaw = NaN;
    this.mark.show = on && this.marked ? 1 : 0;
  }
  /** Just under what is being said: where an answer to it can hang */
  under(): { x: number; y: number; z: number; yaw: number } {
    return { x: this.line.p.x, y: this.line.p.y - this.line.size[1], z: this.line.p.z, yaw: this.yaw };
  }
}
