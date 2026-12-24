import * as THREE from 'three';
import type { Bells } from './sound';
import type { Ink, Text } from './ink';
import { maker, random, type LookKind, type Make, type Uniforms } from './glsl';
import type { Strokes } from './strokes';

/** What is pointing: a mouse or a finger on a picture, or a hand seen as if from a picture held in front of it */
export interface Pointer {
  /** The picture it points at, and where. x is below nothing when it points nowhere. */
  cam: THREE.PerspectiveCamera;
  w: number;
  h: number;
  x: number;
  y: number;
  /** How near counts, in that picture's pixels */
  reach: number;
  held: boolean;
}

export type Vec = THREE.Vector3;
export interface Lay {
  eye: Vec;
  pitch: number;
  /** Which way you face on arriving, the height of the picture in degrees, and world units to a metre of your room */
  yaw?: number;
  fov?: number;
  unit?: number;
  [more: string]: unknown;
}
export interface Label {
  p: Vec;
  show: number;
  html: string;
  rate: number;
  [more: string]: unknown;
}

/** What a place gives back */
export interface Scene {
  pick(x: number, y: number, reach: number): unknown;
  touch(what: unknown): boolean;
  grab(x: number, y: number, reach: number): boolean;
  hand(x: number, y: number): void;
  key(k: string): boolean;
  state(): Record<string, unknown>;
  update(dt: number): void;
  /** Meshes of its own, beside what it draws with line and dot */
  group?: THREE.Object3D;
  dispose?(): void;
  readonly act: string;
  readonly about: string;
}

export interface Voice { hz: number; pan: number; gain?: GainNode }

export const smooth = (a: number, b: number, x: number): number => {
  const t = Math.max(0, Math.min(1, (x - a) / (b - a)));
  return t * t * (3 - 2 * t);
};
export const mix = (a: number, b: number, t: number): number => a + (b - a) * t;
const C = (h: THREE.ColorRepresentation) => new THREE.Color(h);

export interface World {
  kind: LookKind;
  u: Uniforms;
  ink: Ink;
  bells: Bells;
  strokes: Strokes;
  /** Say something, for so many seconds; nothing at all when empty */
  tell(html: string, secs: number): void;
  calm: boolean;
  phone: boolean;
}

/** A label's size was chosen in a page's pixels: how large that is, for each unit it stands away */
const PAGE = 0.00117;

/**
 * What a place is drawn and told with. A place stands upright over the water at its own scale; the visitor's eye is
 * where `stand` puts it, and the whole is seen smaller or larger by the page that holds it.
 */
export class Kit {
  now = 0;
  over: unknown = null;
  down: { hand: boolean } | null = null;
  tall = false;
  focused = false;
  cues: [number, () => void][] = [];
  bank = 3.6;
  /** Curvature of a round lake at your feet, where there is one instead of a bank */
  lake: number | undefined;
  readonly head: boolean;
  readonly make: Make;
  readonly U: Uniforms;
  readonly rnd = random(20);
  readonly smooth = smooth;
  readonly mix = mix;
  readonly calm: boolean;
  readonly phone: boolean;
  readonly C = C;
  readonly GOLD = C('#ffc56b');
  readonly WHITE = C('#fff3dc');
  readonly BLUE = C('#6fa8ff');
  readonly ROSE = C('#ff7fa8');
  readonly MIST = C('#7f95c8');
  private wide!: Lay;
  private high!: Lay;
  private pointer!: Pointer;
  private readonly labels: { l: Label; t: Text; was: string; px: number }[] = [];
  private readonly sparks: { p: Vec; v: Vec; c: THREE.Color; t: number; life: number }[] = [];
  private readonly q = new THREE.Vector3();

  constructor(private readonly world: World) {
    this.U = world.u;
    this.head = world.kind === 'headset';
    this.make = maker(world.kind, world.u);
    this.calm = world.calm;
    this.phone = world.phone;
  }

  // ------------------------------------------------------------ given to a place, by name
  readonly V = (x: number, y: number, z: number): Vec => new THREE.Vector3(x, y, z);
  readonly colour = (...a: THREE.ColorRepresentation[]): THREE.Color => (a.length ? C(a[0]!) : new THREE.Color());
  readonly line: Strokes['line'] = (...a) => this.world.strokes.line(...a);
  readonly dot: Strokes['dot'] = (...a) => this.world.strokes.dot(...a);
  /** Thrown off, drifting, gone */
  readonly spark = (p: Vec, c: THREE.Color, v = 0.3, life = 1.6): void => {
    const { rnd } = this;
    if (this.sparks.length < 420) this.sparks.push({ p: p.clone(), v: this.V(rnd() - 0.5, rnd() - 0.4, rnd() - 0.5).multiplyScalar(v * 2), c, t: 0, life: life * (0.5 + rnd()) });
  };
  readonly label = (_: string, size: number): Label => {
    const l: Label = { p: this.V(0, 0, 0), show: 0, html: '', rate: 4 };
    const t = this.world.ink.text();
    t.glow = 0.95;
    this.labels.push({ l, t, was: '', px: size || 17 });
    return l;
  };
  readonly at = (t: number, f: () => void): void => void this.cues.push([this.now + t, f]);
  readonly tell = (html: string, secs = 8): void => this.world.tell(html, secs);
  readonly wake = (): void => this.world.bells.wake();
  readonly bell = (hz: number, v = 1): void => this.world.bells.bell(hz, v);
  /** Keep a choir of steady voices, silent until their gain is raised; null while there is no sound */
  readonly sing = (voices: Map<number, Voice>): AudioContext | null => {
    const { ac } = this.world.bells;
    if (ac) for (const v of voices.values()) v.gain ??= this.world.bells.hold(v.hz, v.pan, this.held);
    return ac;
  };
  private readonly held: (() => void)[] = [];
  readonly tone: Bells['tone'] = (...a) => this.world.bells.tone(...a);
  readonly screen = (p: Vec): [number, number, boolean] => {
    const { cam, w, h } = this.pointer;
    const q = this.q.copy(p).project(cam);
    return [((q.x + 1) * w) / 2, ((1 - q.y) * h) / 2, q.z < 1];
  };
  readonly near = (p: Vec, x: number, y: number): number => {
    const [a, b, ok] = this.screen(p);
    return ok ? Math.hypot(a - x, b - y) : 1e6;
  };
  stand(wide: Lay, high: Lay, bank: number): void {
    this.wide = wide;
    this.high = high;
    this.bank = bank;
  }

  // ------------------------------------------------------------ for the page that holds the place
  get lay(): Lay {
    return this.tall ? this.high : this.wide;
  }
  /** The height of the picture that is pointed at */
  get H(): number {
    return this.pointer.h;
  }
  aim(p: Pointer): void {
    this.pointer = p;
  }
  step(dt: number, scene: Scene): void {
    this.now += dt;
    for (const c of this.cues.filter((x) => this.now >= x[0])) {
      const i = this.cues.indexOf(c);
      if (i < 0) continue; // an earlier one cleared the rest
      this.cues.splice(i, 1);
      c[1]();
    }
    const { strokes } = this.world;
    strokes.clear();
    scene.update(dt);
    for (let i = this.sparks.length; i--; ) {
      const s = this.sparks[i]!;
      s.t += dt;
      if (s.t > s.life) {
        this.sparks.splice(i, 1);
        continue;
      }
      s.p.addScaledVector(s.v, dt);
      s.v.multiplyScalar(1 - dt * 0.8);
      strokes.dot(s.p, s.c, 0.7 * (1 - s.t / s.life) ** 2, 0.16);
    }
    strokes.send();
    for (const x of this.labels) {
      const { l, t } = x;
      t.show = l.show;
      t.rate = l.rate;
      if (l.html !== x.was && (l.show > 0 || t.alpha < 0.02)) t.say((x.was = l.html));
      t.p.copy(l.p);
      t.em = x.px * PAGE * l.p.distanceTo(this.lay.eye);
    }
  }
  leave(): void {
    this.cues = [];
    for (const stop of this.held) stop();
    for (const { t } of this.labels) t.drop();
  }
}
