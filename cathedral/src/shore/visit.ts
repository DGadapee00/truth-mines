import * as THREE from 'three';
import { FAR, parseSieveLight, SieveLight } from '../../../core/sieveLight';
import { sieve as lines, type Line } from '../copy';
import { buildLook, type Look } from '../sieve/look';
import { numeralSheet } from '../sieve/numerals';
import { landing, pick, reach, type V3 } from '../sieve/pick';
import { Sound } from '../sieve/sound';
import { Shared } from '../sieve/state';
import { whichWay } from '../sieve/words';
import { Kit, type Lay, type Pointer, type Scene, type World } from './kit';
import bridges from './scenes/bridges';
import cut from './scenes/cut';
import falling from './scenes/falling';
import lighthouses from './scenes/lighthouses';
import necklace from './scenes/necklace';
import ring from './scenes/ring';
import rising from './scenes/rising';
import room from './scenes/room';
import six from './scenes/six';
import squares from './scenes/squares';
import still from './scenes/still';
import sweep from './scenes/sweep';
import thin from './scenes/thin';
import turning from './scenes/turning';
import unlisted from './scenes/unlisted';

/** Where someone stands in a place, and how much larger it is built than it is seen */
export interface Stand {
  x: number;
  y: number;
  z: number;
  yaw: number;
  pitch: number;
  fov: number;
  unit: number;
}
export interface Hit {
  what: unknown;
  at: V3;
}
export interface Look3 {
  o: V3;
  d: V3;
}

/** A place someone has gone into */
export interface Visit {
  /** What it adds to the world, and whether the shore's own water and sky lie under it */
  readonly group: THREE.Object3D | null;
  readonly ground: { bank?: [number, number]; lake?: number } | null;
  readonly stand: Stand;
  readonly about: string;
  readonly done: boolean;
  aim(ray: Look3, reach: number): Hit | null;
  reach?(hand: V3): unknown;
  touch(what: unknown): boolean;
  grab(ray: Look3, reach: number): boolean;
  drag(ray: Look3): void;
  drop(): void;
  key(k: string): boolean;
  land(x: number, z: number): [number, number] | null;
  moved(x: number, z: number): void;
  step(dt: number, over: unknown, head: { x: number; y: number; z: number; yaw: number }, half: number): void;
  state(): Record<string, unknown>;
  leave(): void;
}

const SCENES: Record<string, (kit: Kit) => Scene> = {
  bridges, cut, falling, necklace, sweep, rising, room, squares, ring, still, turn: turning, far: thin, stars: six, sky: unlisted, lights: lighthouses,
};
/** A person's eyes are this high: a place drawn for eyes higher up is that much larger than life */
const EYE = 1.6;

/** A place drawn with the kit. What is pointed at is judged in a picture held in front of the hand or the eye that points. */
class KitVisit implements Visit {
  readonly ground: Visit['ground'];
  readonly stand: Stand;
  readonly group: THREE.Object3D | null;
  private readonly kit: Kit;
  private readonly scene: Scene;
  private readonly cam = new THREE.PerspectiveCamera(50, 16 / 9, 0.05, 700);
  private readonly from = new THREE.Vector3();
  private readonly to = new THREE.Vector3();
  private readonly pointer: Pointer;
  private readonly lay: Lay;
  private far = 0;
  private start = { x: 0, y: 0 };

  constructor(id: string, world: World, tall: boolean) {
    const kit = (this.kit = new Kit(world));
    kit.tall = tall;
    this.pointer = { cam: this.cam, w: 1600, h: 900, x: -1e5, y: -1e5, reach: 30, held: false };
    kit.aim(this.pointer);
    world.u.uFin.value = 0.3;
    this.scene = SCENES[id]!(kit);
    this.lay = kit.lay;
    const { eye, pitch, yaw = 0, fov = tall ? 74 : 50 } = this.lay;
    const unit = this.lay.unit ?? eye.y / EYE;
    this.stand = { x: eye.x, y: eye.y, z: eye.z, yaw, pitch, fov, unit };
    this.group = this.scene.group ?? null;
    world.u.uLands.value = kit.bank < 0 ? 1 : 0;
    // where the land is all out in the water, you still have grass under your feet
    this.ground = { bank: kit.bank < 0 ? [4.6 / unit, unit] : [kit.bank, 1], lake: kit.lake };
    this.cam.rotation.order = 'YXZ';
    this.cam.rotation.set(pitch, yaw + Math.PI, 0);
    this.see({ o: [eye.x, eye.y, eye.z], d: [0, -1, 0] });
  }
  get about(): string {
    return this.scene.about;
  }
  get done(): boolean {
    return this.scene.act === 'end';
  }
  /** Hold the picture where this ray starts, and see where in it the ray goes */
  private see({ o, d }: Look3): void {
    const { cam, pointer } = this;
    cam.position.set(...o);
    cam.updateMatrixWorld();
    this.from.set(...d).add(cam.position).project(cam);
    const ahead = this.to.set(...d).transformDirection(cam.matrixWorldInverse).z < -0.05;
    pointer.x = ahead ? ((this.from.x + 1) * pointer.w) / 2 : -1e5;
    pointer.y = ahead ? ((1 - this.from.y) * pointer.h) / 2 : -1e5;
  }
  aim(ray: Look3, near: number): Hit | null {
    this.see(ray);
    if (this.pointer.x < -9e4) return null;
    const what = this.scene.pick(this.pointer.x, this.pointer.y, near);
    if (what === null || what === undefined || what === -1 || what === false) return null;
    // most places stand on an upright sheet nine units out
    const { o, d } = ray;
    const [s, c] = [Math.sin(this.stand.yaw), Math.cos(this.stand.yaw)];
    const t = Math.max(2, Math.min(15, 8.6 / Math.max(d[0] * s + d[2] * c, 0.2)));
    return { what, at: [o[0] + d[0] * t, Math.max(0.05, o[1] + d[1] * t), o[2] + d[2] * t] };
  }
  touch(what: unknown): boolean {
    return this.scene.touch(what) !== false;
  }
  grab(ray: Look3, near: number): boolean {
    this.see(ray);
    this.far = 0;
    this.start = { x: this.pointer.x, y: this.pointer.y };
    const held = this.pointer.x > -9e4 && !!this.scene.grab(this.pointer.x, this.pointer.y, near);
    this.kit.down = held ? { hand: true } : null;
    this.pressed = held ? this.scene.pick(this.pointer.x, this.pointer.y, near) : null;
    return held;
  }
  private pressed: unknown = null;
  drag(ray: Look3): void {
    this.see(ray);
    if (this.pointer.x < -9e4) return;
    this.far = Math.max(this.far, Math.hypot(this.pointer.x - this.start.x, this.pointer.y - this.start.y));
    if (this.far > 12) this.scene.hand(this.pointer.x, this.pointer.y);
  }
  drop(): void {
    this.kit.down = null;
    // held and let go in one spot: that was a touch
    if (this.far <= 12 && this.pressed !== null && this.pressed !== undefined && this.pressed !== -1) this.scene.touch(this.pressed);
    this.pressed = null;
  }
  key(k: string): boolean {
    this.kit.focused = true;
    return this.scene.key(k);
  }
  land(): null {
    return null;
  }
  moved(): void {}
  step(dt: number, over: unknown): void {
    this.kit.over = this.kit.down ? null : (over ?? null);
    const { x, y, z } = this.stand;
    this.cam.position.set(x, y, z);
    this.cam.updateMatrixWorld();
    this.kit.step(dt, this.scene);
  }
  state(): Record<string, unknown> {
    return { act: this.scene.act, ...this.scene.state() };
  }
  leave(): void {
    this.kit.leave();
    this.scene.dispose?.();
  }
}

/** The sieve of light keeps its own water, sky and sound, as it was approved; only the way in and out is the shore's. */
class SieveVisit implements Visit {
  readonly ground = null;
  readonly group: THREE.Object3D;
  readonly stand: Stand;
  readonly about = 'Pillars of light for the numbers 1 to 100. Press Enter to touch the one that is calling.';
  private now: number;
  private spoken = false;
  private singing = false;
  private lost = 0;
  private sinceCall = 0;
  private begun = false;
  constructor(private readonly s: SieveParts, private readonly tell: (l: Line, secs: number) => void, flat: boolean) {
    this.now = s.clock;
    this.group = s.look.group;
    const [x, z] = s.file.start.pos;
    this.stand = { x, y: flat ? 2.5 : EYE, z, yaw: s.file.start.yaw, pitch: 0.13, fov: flat && innerWidth < innerHeight ? 74 : 58, unit: 1 };
    s.rules.begin(this.now);
    s.sound.rest(false);
    s.sound.wake();
    s.look.place(x, z);
    this.tell(flat ? lines.look() : lines.lookVr(), 14);
  }
  private readonly ready = (n: number) => this.s.rules.ready(n, this.now);
  get done(): boolean {
    return this.s.rules.cleared;
  }
  aim({ o, d }: Look3, near: number): Hit | null {
    const hit = pick(o, d, this.s.pillars, this.ready, near > 40 ? 0.065 : 0.045);
    return hit && { what: hit.n, at: hit.at };
  }
  reach(hand: V3): unknown {
    return reach(hand, this.s.pillars, this.ready) || null;
  }
  touch(what: unknown): boolean {
    const { rules, shared, sound } = this.s;
    sound.wake();
    const events = rules.touch(Number(what), this.now);
    for (const e of events) {
      if (e.kind === 'ring') shared.ripple(e.n, this.now, rules.cleared && events.some((x) => x.kind === 'beyond') ? 2.4 : 1);
      if (e.kind !== 'again') shared.touched(e.n, e.at, e.by);
      else this.spoken = this.singing = false;
    }
    sound.play(events, this.now);
    if (events.length && what !== 1) this.begun = true;
    return events.length > 0;
  }
  grab(): boolean {
    return false;
  }
  drag(): void {}
  drop(): void {}
  key(k: string): boolean {
    return (k === 'Enter' || k === ' ') && this.touch(this.s.rules.calling(this.now));
  }
  land(x: number, z: number): [number, number] {
    return landing(x, z, this.s.file.roam_radius, this.s.pillars, (n) => this.s.rules.standing(n));
  }
  moved(x: number, z: number): void {
    this.s.look.place(x, z);
  }
  step(dt: number, over: unknown, head: { x: number; y: number; z: number; yaw: number }, half: number): void {
    const { rules, shared, sound, pillars } = this.s;
    const now = (this.s.clock = this.now += dt);
    shared.sync(rules, now, dt, Number(over ?? 0));
    const calling = rules.calling(now);
    this.sinceCall = calling ? this.sinceCall + dt : 3;
    if (this.sinceCall > 4) {
      this.sinceCall = 0;
      sound.call(calling);
    }
    if (now > rules.lineAt && !this.spoken) {
      this.spoken = true;
      this.tell(lines.who(), 7);
    }
    if (now > rules.finaleAt && rules.finaleAt < FAR && !this.singing) {
      this.singing = true;
      sound.sing(true);
    }
    const p = pillars[calling - 1];
    const way = p && this.begun ? whichWay(head.yaw, p.x - head.x, p.z - head.z, half) : null;
    this.lost = way ? this.lost + dt : 0;
    if (way && this.lost > 3) {
      this.lost = -9;
      this.tell(way, 5);
    }
    sound.listen(head, this.fwd.set(Math.sin(head.yaw), 0, Math.cos(head.yaw)), this.up);
  }
  private readonly fwd = new THREE.Vector3();
  private readonly up = new THREE.Vector3(0, 1, 0);
  state(): Record<string, unknown> {
    const { rules, pillars } = this.s;
    return { act: this.done ? 'end' : 'open', calling: rules.calling(this.now), standing: pillars.filter((p) => p.n > 1 && rules.standing(p.n)).length };
  }
  leave(): void {
    this.s.sound.sing(false);
    this.s.sound.rest(true);
  }
}
interface SieveParts {
  file: ReturnType<typeof parseSieveLight>;
  rules: SieveLight;
  shared: Shared;
  sound: Sound;
  look: Look;
  pillars: { n: number; x: number; z: number; height: number }[];
  clock: number;
}

/** Makes the places, and keeps the one that is slow to make */
export class Visits {
  private sieve: Promise<SieveParts> | null = null;
  constructor(private readonly world: World, private readonly renderer: THREE.WebGLRenderer, private readonly tell: (l: Line, secs: number) => void) {}
  private parts(): Promise<SieveParts> {
    return (this.sieve ??= (async () => {
      const file = parseSieveLight(await (await fetch('./data/sieve-light.json')).json());
      const shared = new Shared(file, this.world.calm);
      shared.uniforms.uRes = this.world.u.uRes;
      const pillars = file.numbers.filter((m) => m.n <= file.count).map((m) => ({ n: m.n, x: m.pos[0], z: m.pos[1], height: m.height }));
      return { file, rules: new SieveLight(file), shared, sound: new Sound(file), look: buildLook(this.world.kind, file, shared, this.renderer, numeralSheet(file)), pillars, clock: 0 };
    })().catch((e: unknown) => {
      this.sieve = null; // so that it can be tried again
      throw e;
    }));
  }
  /** Fetch and build whatever going there will need */
  async prepare(id: string): Promise<(flat: boolean, tall: boolean) => Visit> {
    if (id !== 'sieve') return (_, tall) => new KitVisit(id, this.world, tall);
    const parts = await this.parts();
    return (flat) => new SieveVisit(parts, this.tell, flat);
  }
}
