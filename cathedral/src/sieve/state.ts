import * as THREE from 'three';
import { FAR, type SieveLight, type SieveLightFile } from '../../../core/sieveLight';
import { RINGS } from './glsl';

const W = 128;

/** What every shader reads: one small texture (a column per number) and a few uniforms. */
export class Shared {
  readonly data = new Float32Array(W * 3 * 4);
  readonly tex = new THREE.DataTexture(this.data, W, 3, THREE.RGBAFormat, THREE.FloatType);
  readonly uniforms: Record<string, THREE.IUniform>;
  private nextRing = 0;

  constructor(readonly file: SieveLightFile, calm: boolean) {
    this.uniforms = {
      uS: { value: this.tex }, uT: { value: 0 }, uFin: { value: 0 }, uCalm: { value: calm ? 0 : 1 }, uOpen: { value: 0 }, uRes: { value: new THREE.Vector2(1, 1) },
      uRip: { value: Array.from({ length: RINGS }, () => new THREE.Vector4(0, 0, -FAR, 0)) },
      uRipC: { value: Array.from({ length: RINGS }, () => new THREE.Color(0, 0, 0)) },
    };
    for (let n = 0; n < W; n++) this.data.set([FAR, FAR, 0, -FAR], n * 4);
    for (const m of file.numbers) this.data.set([m.pos[0], m.pos[1], m.height, 0], (W + m.n) * 4);
  }

  prime(p: number): THREE.Color {
    return new THREE.Color(this.file.colours[p] ?? '#fff0d0');
  }

  /** The colour of a number: its primes mixed */
  colour(n: number): THREE.Color {
    const f = this.file.numbers.find((m) => m.n === n)?.factors ?? [];
    if (!f.length) return new THREE.Color('#fff0d0');
    const c = new THREE.Color(0, 0, 0);
    for (const p of f) c.add(this.prime(p));
    return c.multiplyScalar(1 / f.length);
  }

  touched(n: number, at: number, by?: number): void {
    this.data[n * 4 + 3] = at;
    if (by) this.data.set(this.colour(by).toArray(), (2 * W + n) * 4);
  }

  ripple(n: number, at: number, strength: number): void {
    const i = this.nextRing++ % RINGS;
    const m = this.file.numbers.find((x) => x.n === n)!;
    (this.uniforms.uRip!.value as THREE.Vector4[])[i]!.set(m.pos[0], m.pos[1], at, strength);
    (this.uniforms.uRipC!.value as THREE.Color[])[i]!.copy(this.colour(n));
  }

  /** Copy the rules' times in, and ease what glows towards what is pointed at and what calls. */
  sync(s: SieveLight, now: number, dt: number, over: number): void {
    const calling = s.calling(now);
    const glow = 1 - Math.exp(-dt * 8);
    const call = 1 - Math.exp(-dt * 1.6);
    for (const { n } of this.file.numbers) {
      const i = n * 4;
      this.data[i] = s.birth[n]!;
      this.data[i + 1] = s.death[n]!;
      const lit = n === this.file.beyond ? (now > s.birth[n]! ? 0.9 : 0) : n === over ? 1 : 0;
      this.data[i + 2]! += (lit - this.data[i + 2]!) * glow;
      const c = (W + n) * 4 + 3;
      this.data[c]! += ((n === calling ? 1 : 0) - this.data[c]!) * call;
    }
    // the thread that orders the numbers runs on past the edge just before 121 appears
    const b = s.birth[this.file.beyond]!;
    for (let n = this.file.count + 1; n < this.file.beyond; n++) this.data[n * 4] = b === FAR ? FAR : b - (this.file.beyond - n) * 0.09;
    this.tex.needsUpdate = true;
    this.uniforms.uT!.value = now;
    const fin = this.uniforms.uFin!;
    const rising = now > s.finaleAt;
    fin.value += ((rising ? 1 : 0) - fin.value) * (1 - Math.exp(-dt * (rising ? 0.45 : 1.4)));
    this.uniforms.uOpen!.value = Math.min(1, now / 2.5);
  }
}
