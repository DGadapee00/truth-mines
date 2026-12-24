import * as THREE from 'three';
import type { Ink, Text } from './ink';
import type { Rgb3 } from './glsl';

type V3 = readonly [number, number, number];
export interface ChoiceLook {
  em: number;
  colour?: Rgb3;
  /** Words to a line, in ems */
  measure?: number;
  ax?: number;
  /** On the flat page this one is a plain button at the edge, not words in the air */
  corner?: boolean;
}

/** Words in the air that can be touched. Each is also a real button on the page, for a keyboard and a screen reader. */
export class Choice {
  readonly text: Text;
  readonly button: HTMLButtonElement;
  over = false;
  live = true;
  readonly p = new THREE.Vector3();
  constructor(
    private readonly all: Choices,
    readonly name: string,
    readonly look: ChoiceLook,
    readonly act: () => void,
  ) {
    this.text = all.ink.text().say(name, { em: look.em, colour: look.colour, ax: look.ax ?? 0.5 }, look.measure ?? 24, 'label');
    this.text.show = 1;
    this.button = document.createElement('button');
    this.button.innerHTML = name;
    this.button.addEventListener('click', () => this.live && this.act());
    this.button.addEventListener('focus', () => (this.over = this.button.matches(':focus-visible')));
    this.button.addEventListener('blur', () => (this.over = false));
    (look.corner ? all.corner : all.hidden).append(this.button);
  }
  /** Hang it here; a place built larger than it is seen needs larger words */
  at(x: number, y: number, z: number, yaw: number, unit = 1): this {
    this.p.set(x, y, z);
    this.text.em = this.look.em * unit;
    this.text.at(x, y, z, yaw);
    return this;
  }
  /** Where a ray meets these words: how far along it, or nothing */
  hit(o: V3, d: V3, slack: number): number {
    const { text } = this;
    if (!this.live || text.alpha < 0.3 || text.yaw === null) return Infinity;
    const [s, c] = [Math.sin(text.yaw), Math.cos(text.yaw)];
    const along = d[0] * s + d[2] * c;
    if (along < 0.05) return Infinity;
    const t = ((this.p.x - o[0]) * s + (this.p.z - o[2]) * c) / along;
    if (t <= 0) return Infinity;
    const [x, y, z] = [o[0] + d[0] * t - this.p.x, o[1] + d[1] * t - this.p.y, o[2] + d[2] * t - this.p.z];
    const right = -c * x + s * z;
    const [w, h] = text.size;
    const pad = slack * t;
    const ax = this.look.ax ?? 0.5;
    return right > -ax * w - pad && right < (1 - ax) * w + pad && Math.abs(y) < h / 2 + pad * 0.7 ? t : Infinity;
  }
  drop(): void {
    this.live = false;
    this.text.drop();
    this.button.remove();
    this.all.forget(this);
  }
}

export class Choices {
  private readonly list: Choice[] = [];
  constructor(
    readonly ink: Ink,
    readonly hidden: HTMLElement,
    readonly corner: HTMLElement,
  ) {}
  add(name: string, look: ChoiceLook, act: () => void): Choice {
    const c = new Choice(this, name, look, act);
    this.list.push(c);
    return c;
  }
  forget(c: Choice): void {
    const i = this.list.indexOf(c);
    if (i >= 0) this.list.splice(i, 1);
  }
  get names(): string[] {
    return this.list.filter((c) => c.live).map((c) => c.button.textContent ?? '');
  }
  named(name: string): Choice | undefined {
    return this.list.find((c) => c.live && c.button.textContent === name);
  }
  /** The words a ray points at, and where */
  aim(o: V3, d: V3, slack = 0.018): { what: Choice; at: V3 } | null {
    let best: Choice | null = null;
    let near = Infinity;
    for (const c of this.list) {
      const t = c.hit(o, d, slack);
      if (t < near) [best, near] = [c, t];
    }
    return best && { what: best, at: [o[0] + d[0] * near, o[1] + d[1] * near, o[2] + d[2] * near] };
  }
  update(now: number, over: Choice | null, flat: boolean): void {
    for (const c of this.list) {
      const seen = c.live && !(flat && c.look.corner);
      c.button.hidden = !c.live;
      c.text.show = seen ? 1 : 0;
      c.text.glow = c.over || c === over ? 1.45 : 0.78 + 0.12 * Math.sin(now * 2.2 + c.p.x);
    }
  }
}
