import * as THREE from 'three';
import { setLine, type Block, type FaceName, type InkFile } from '../../../core/writing';
import { COMMON, UPRIGHT, inst, maker, put, quad, type LookKind, type Rgb3, type Uniforms } from './glsl';

const PX = 66; // pixels to an em in the sheet
const PAD = 0.2; // ems of halo round every glyph
const WIDTH = 2048;
const MAX_TEXTS = 160;
const MAX_GLYPHS = 6000;
/** How many glyphs are written in a second */
export const PEN = 55;

/** Every glyph once, from its outline: red is the letter, green the soft light round it */
function sheet(ink: InkFile): { tex: THREE.DataTexture; cells: Float32Array; count: number } {
  const n = ink.outlines.length;
  const boxes = ink.outlines.map((d) => {
    // Outlines are absolute M, L, H, V, Q, C, Z: the box round their points is close enough, and never too small.
    let [x0, y0, x1, y1] = [Infinity, Infinity, -Infinity, -Infinity];
    let [x, y] = [0, 0];
    const see = () => { x0 = Math.min(x0, x); x1 = Math.max(x1, x); y0 = Math.min(y0, y); y1 = Math.max(y1, y); };
    for (const [, c, args] of d.matchAll(/([MLHVQCZ])([^MLHVQCZ]*)/g)) {
      const v = (args!.match(/-?\d*\.?\d+/g) ?? []).map(Number);
      if (c === 'H') for (const a of v) { x = a; see(); }
      else if (c === 'V') for (const a of v) { y = a; see(); }
      else for (let i = 0; i + 1 < v.length; i += 2) { x = v[i]!; y = v[i + 1]!; see(); }
    }
    return Number.isFinite(x0) ? [x0 / ink.em, y0 / ink.em, x1 / ink.em, y1 / ink.em] : [0, 0, 0, 0];
  });
  const order = boxes.map((_, i) => i).sort((a, b) => boxes[b]![3]! - boxes[b]![1]! - (boxes[a]![3]! - boxes[a]![1]!));
  const spot: [number, number][] = [];
  let [sx, sy, row] = [0, 0, 0];
  for (const i of order) {
    const b = boxes[i]!;
    const w = Math.ceil((b[2]! - b[0]! + 2 * PAD) * PX) + 2;
    const h = Math.ceil((b[3]! - b[1]! + 2 * PAD) * PX) + 2;
    if (sx + w > WIDTH) {
      sx = 0;
      sy += row;
      row = 0;
    }
    spot[i] = [sx, sy];
    sx += w;
    row = Math.max(row, h);
  }
  const height = Math.ceil((sy + row) / 256) * 256;
  const canvas = document.createElement('canvas');
  canvas.width = WIDTH;
  canvas.height = height;
  const pen = canvas.getContext('2d', { willReadFrequently: true })!;
  pen.fillStyle = '#fff';
  const cells = new Float32Array(n * 2 * 4);
  for (let i = 0; i < n; i++) {
    const b = boxes[i]!;
    const [x, y] = spot[i]!;
    // y runs up on the sheet as it does in the glyph
    pen.setTransform(PX / ink.em, 0, 0, PX / ink.em, x + (PAD - b[0]!) * PX, y + (PAD - b[1]!) * PX);
    pen.fill(new Path2D(ink.outlines[i]!));
    const ex = [b[0]! - PAD, b[1]! - PAD, b[2]! + PAD, b[3]! + PAD] as const;
    cells.set(ex, i * 4);
    cells.set([x / WIDTH, y / height, ((ex[2] - ex[0]) * PX) / WIDTH, ((ex[3] - ex[1]) * PX) / height], (n + i) * 4);
  }
  const seen = pen.getImageData(0, 0, WIDTH, height).data;
  const N = WIDTH * height;
  let soft = new Float32Array(N);
  for (let i = 0; i < N; i++) soft[i] = seen[i * 4 + 3]! / 255;
  const out = new Uint8Array(N * 2);
  for (let i = 0; i < N; i++) out[i * 2] = seen[i * 4 + 3]!;
  // two passes of a box each way are near enough to a soft round blur
  const R = Math.round(PX * 0.07);
  for (let pass = 0; pass < 4; pass++) {
    const across = pass % 2 === 0;
    const [len, step, lines, skip] = across ? [WIDTH, 1, height, WIDTH] : [height, WIDTH, WIDTH, 1];
    const to = new Float32Array(N);
    for (let l = 0; l < lines; l++) {
      const o = l * skip;
      let sum = 0;
      for (let k = 0; k < R; k++) sum += soft[o + k * step]!;
      for (let k = 0; k < len; k++) {
        if (k + R < len) sum += soft[o + (k + R) * step]!;
        if (k - R - 1 >= 0) sum -= soft[o + (k - R - 1) * step]!;
        to[o + k * step] = sum / (2 * R + 1);
      }
    }
    soft = to;
  }
  for (let i = 0; i < N; i++) out[i * 2 + 1] = Math.min(255, soft[i]! * 255);
  const tex = new THREE.DataTexture(out, WIDTH, height, THREE.RGFormat);
  tex.magFilter = THREE.LinearFilter;
  tex.minFilter = THREE.LinearMipmapLinearFilter;
  tex.generateMipmaps = true;
  tex.anisotropy = 4;
  tex.unpackAlignment = 2;
  tex.needsUpdate = true;
  return { tex, cells, count: n };
}

export interface Style {
  /** The height of an em, in the world's units */
  em?: number;
  colour?: Rgb3;
  /** The colours of parts 1, 2, ... */
  tints?: readonly Rgb3[];
  /** Where the block's own point lies: 0 its left or top, 1 its right or bottom */
  ax?: number;
  ay?: number;
  /** Written out letter by letter, instead of appearing whole */
  written?: boolean;
}

/** One piece of writing that hangs in the air */
export class Text {
  readonly p = new THREE.Vector3();
  /** Which way it faces: a turn about +Y, or null to face whoever looks */
  yaw: number | null = null;
  em = 0.1;
  /** What its brightness is eased towards, and how fast */
  show = 0;
  rate = 3;
  glow = 1;
  alpha = 0;
  /** When it began to be written; whole from the start when far in the past */
  born = -1e4;
  block: Block | null = null;
  style: Style = {};
  slot = -1;
  gone = false;
  constructor(private readonly ink: Ink) {}

  set(block: Block | null, style: Style = {}): this {
    this.block = block;
    this.style = { ...this.style, ...style };
    if (style.em) this.em = style.em;
    if (style.written) this.born = this.ink.now;
    this.ink.stale = true;
    return this;
  }
  /** Set a short line of the app's own */
  say(markup: string, style: Style = {}, measure = Infinity, face: FaceName = 'text'): this {
    return this.set(markup ? this.ink.line(markup, measure, face) : null, style);
  }
  at(x: number, y: number, z: number, yaw: number | null = this.yaw): this {
    this.p.set(x, y, z);
    this.yaw = yaw;
    return this;
  }
  /** Width and height in the world's units */
  get size(): [number, number] {
    return this.block ? [(this.block.w / 1000) * this.em, (this.block.h / 1000) * this.em] : [0, 0];
  }
  /** Seconds until all of it is written */
  get writing(): number {
    return this.block ? this.block.glyphs.length / 5 / PEN : 0;
  }
  /** Fade away and be forgotten */
  drop(): void {
    this.gone = true;
    this.show = 0;
  }
}

/**
 * All the writing there is, in one draw call: a quad for each glyph, cut from one sheet, and a small texture that says
 * where each piece of writing hangs and how bright it is.
 */
export class Ink {
  now = 0;
  stale = true;
  readonly group = new THREE.Group();
  private readonly texts: Text[] = [];
  private readonly free = Array.from({ length: MAX_TEXTS }, (_, i) => MAX_TEXTS - 1 - i);
  private readonly data = new Float32Array(MAX_TEXTS * 2 * 4);
  private readonly tex = new THREE.DataTexture(this.data, MAX_TEXTS, 2, THREE.RGBAFormat, THREE.FloatType);
  private readonly g = quad();
  private readonly a: THREE.InstancedBufferAttribute;
  private readonly b: THREE.InstancedBufferAttribute;
  private readonly c: THREE.InstancedBufferAttribute;
  private readonly clock = { value: 0 };
  private readonly known = new Map<string, Block>();

  constructor(kind: LookKind, u: Uniforms, readonly file: InkFile) {
    const { tex, cells, count } = sheet(file);
    const cellTex = new THREE.DataTexture(cells, count, 2, THREE.RGBAFormat, THREE.FloatType);
    cellTex.needsUpdate = true;
    this.a = inst(this.g, 'a', new Float32Array(MAX_GLYPHS * 4), 4);
    this.b = inst(this.g, 'b', new Float32Array(MAX_GLYPHS * 4), 4);
    this.c = inst(this.g, 'c', new Float32Array(MAX_GLYPHS * 2), 2);
    for (const t of [this.a, this.b, this.c]) t.setUsage(THREE.DynamicDrawUsage);
    this.g.instanceCount = 0;
    put(this.group, new THREE.Mesh(this.g, maker(kind, u)({
      // writing is not part of a place: it does not form and fade with it
      uniforms: { uSheet: { value: tex }, uCells: { value: cellTex }, uTexts: { value: this.tex }, uNow: this.clock, uShow: { value: 1 } },
      vertexShader: `${COMMON}${UPRIGHT}uniform sampler2D uCells,uTexts;uniform float uNow;attribute vec4 a,b;attribute vec2 c;varying vec2 u;varying vec3 vC;varying float vNew;
       void main(){int s=int(b.w+.5),g=int(c.x+.5);vec4 at=texelFetch(uTexts,ivec2(s,0),0),how=texelFetch(uTexts,ivec2(s,1),0);
        float age=(uNow-how.z)-c.y/${PEN}.;float come=clamp(age*2.6,0.,1.);if(how.y*come<=.004){gl_Position=vec4(2.,2.,2.,1.);return;}
        vec4 e=texelFetch(uCells,ivec2(g,0),0),t=texelFetch(uCells,ivec2(g,1),0);vec2 k=position.xy*.5+.5;
        vec2 off=(a.xy+mix(e.xy,e.zw,k)*a.zw)*at.w;off.y+=(1.-come)*(1.-come)*.12*at.w;
        vec3 w=how.x>90.?upright(at.xyz,off):at.xyz+vec3(-cos(how.x)*off.x,off.y,sin(how.x)*off.x);
        gl_Position=projectionMatrix*viewMatrix*vec4(w,1.);u=t.xy+t.zw*k;vNew=exp(-max(age,0.)*1.8);
        vC=mix(b.rgb,vec3(1.),.6*vNew)*how.y*come*(1.+1.4*vNew*how.w);}`,
      fragmentShader: `${COMMON}uniform sampler2D uSheet;varying vec2 u;varying vec3 vC;varying float vNew;void main(){vec2 s=texture2D(uSheet,u,-.6).rg;
        gl_FragColor=paint(vC*(smoothstep(.12,.8,s.r)*${kind === 'headset' ? '1.05+s.g*.16' : '.8+s.g*.14'}+s.g*.5*vNew));}`,
    })), 20);
  }

  line(markup: string, measure = Infinity, face: FaceName = 'text'): Block {
    const key = `${face}|${measure}|${markup}`;
    let b = this.known.get(key);
    if (!b) {
      if (this.known.size > 400) this.known.clear();
      this.known.set(key, (b = setLine(this.file, markup, measure, face)));
    }
    return b;
  }

  text(): Text {
    const t = new Text(this);
    this.texts.push(t);
    return t;
  }

  update(dt: number): void {
    this.now += dt;
    this.clock.value = this.now;
    for (let i = this.texts.length; i--; ) {
      const t = this.texts[i]!;
      t.alpha += (t.show - t.alpha) * (1 - Math.exp(-dt * t.rate));
      if (t.show === 0 && t.alpha < 0.004) t.alpha = 0;
      const seen = !!t.block && (t.alpha > 0 || t.show > 0);
      if (seen && t.slot < 0 && this.free.length) {
        t.slot = this.free.pop()!;
        this.stale = true;
      } else if (!seen && t.slot >= 0) {
        this.free.push(t.slot);
        t.slot = -1;
        this.stale = true;
      }
      if (t.gone && t.slot < 0) {
        this.texts.splice(i, 1);
        continue;
      }
      if (t.slot < 0) continue;
      let j = t.slot * 4;
      this.data[j] = t.p.x; this.data[j + 1] = t.p.y; this.data[j + 2] = t.p.z; this.data[j + 3] = t.em;
      j += MAX_TEXTS * 4;
      this.data[j] = t.yaw ?? 100; this.data[j + 1] = t.alpha * t.glow; this.data[j + 2] = t.born; this.data[j + 3] = t.style.written ? 1 : 0;
    }
    this.tex.needsUpdate = true;
    if (this.stale) this.fill();
  }

  private fill(): void {
    this.stale = false;
    const a = this.a.array as Float32Array;
    const b = this.b.array as Float32Array;
    const c = this.c.array as Float32Array;
    let n = 0;
    for (const t of this.texts) {
      if (t.slot < 0 || !t.block) continue;
      const { glyphs, bars, w, h } = t.block;
      const { colour = WARM, tints = [], ax = 0.5, ay = 0.5 } = t.style;
      const [ox, oy] = [(-ax * w) / 1000, (ay * h) / 1000];
      const add = (o: number, x: number, y: number, sx: number, sy: number, part: number, order: number) => {
        if (n >= MAX_GLYPHS) return;
        const k = part ? (tints[part - 1] ?? colour) : colour;
        a[n * 4] = ox + x / 1000; a[n * 4 + 1] = oy + y / 1000; a[n * 4 + 2] = sx / 1000; a[n * 4 + 3] = sy / 1000;
        b[n * 4] = k[0]; b[n * 4 + 1] = k[1]; b[n * 4 + 2] = k[2]; b[n * 4 + 3] = t.slot;
        c[n * 2] = o; c[n * 2 + 1] = order;
        n++;
      };
      for (let i = 0; i < glyphs.length; i += 5) add(glyphs[i]!, glyphs[i + 1]!, glyphs[i + 2]!, glyphs[i + 3]!, glyphs[i + 3]!, glyphs[i + 4]!, i / 5);
      for (let i = 0; i < bars.length; i += 5) {
        // a bar is written with the glyph it stands nearest to
        let [best, order] = [Infinity, 0];
        for (let k = 0; k < glyphs.length; k += 5) {
          const d = Math.abs(glyphs[k + 1]! - bars[i]!) + 2 * Math.abs(glyphs[k + 2]! - bars[i + 1]!);
          if (d < best) [best, order] = [d, k / 5];
        }
        add(0, bars[i]!, bars[i + 1]!, bars[i + 2]!, bars[i + 3]!, bars[i + 4]!, order);
      }
    }
    this.g.instanceCount = n;
    if (n >= MAX_GLYPHS) console.warn('ink: more writing than there is room for');
    for (const t of [this.a, this.b, this.c]) {
      t.clearUpdateRanges();
      t.addUpdateRange(0, Math.max(1, n) * t.itemSize);
      t.needsUpdate = true;
    }
  }
}
export const WARM: Rgb3 = [1, 0.95, 0.86];
