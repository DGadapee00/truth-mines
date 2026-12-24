import * as THREE from 'three';
import { ACROSS, COMMON, LINE, UPRIGHT, inst, maker, put, quad, strip, type LookKind, type Uniforms } from './glsl';

const MAX_LINES = 7000;
const MAX_DOTS = 1500;
export interface P3 { x: number; y: number; z: number }
export interface Rgb { r: number; g: number; b: number }

/**
 * Threads and lights that a place draws afresh each time it moves: line(a, b, colour...), dot(p, colour...).
 * Everything goes out in four draw calls: threads, lights, and the pictures of both in the water.
 */
export class Strokes {
  readonly group = new THREE.Group();
  lines = 0;
  dots = 0;
  private readonly la = new Float32Array(MAX_LINES * 4);
  private readonly lb = new Float32Array(MAX_LINES * 4);
  private readonly lc = new Float32Array(MAX_LINES * 3);
  private readonly ld = new Float32Array(MAX_LINES * 3);
  private readonly da = new Float32Array(MAX_DOTS * 4);
  private readonly dc = new Float32Array(MAX_DOTS * 4);
  private readonly gl = strip(1);
  private readonly gd = quad();
  private readonly sent: [THREE.InstancedBufferAttribute, boolean][];

  constructor(kind: LookKind, u: Uniforms) {
    const make = maker(kind, u);
    this.sent = ([[this.gl, 'a', this.la, 4], [this.gl, 'b', this.lb, 4], [this.gl, 'ca', this.lc, 3], [this.gl, 'cb', this.ld, 3], [this.gd, 'a', this.da, 4], [this.gd, 'k', this.dc, 4]] as const).map(([g, name, a, n]) => {
      const t = inst(g, name, a, n);
      t.setUsage(THREE.DynamicDrawUsage);
      return [t, g === this.gl];
    });
    this.gl.instanceCount = this.gd.instanceCount = 0;
    const under = `vec3 m(vec3 p){
      #if MIRROR
       p.x+=.05*sin(p.y*6.+uT*uCalm*1.3+p.z)*min(p.y,1.);p.y=-p.y;
      #endif
      return p;}`;
    const shown = `
      #if MIRROR
       vec3 h=mix(vEye,vW,vEye.y/max(vEye.y-vW.y,1e-3));c*=smoothstep(-.05,.05,shore(h.xz));
      #endif`;
    for (const MIRROR of [1, 0]) {
      put(this.group, new THREE.Mesh(this.gl, make({
        defines: { MIRROR },
        vertexShader: `${COMMON}${LINE}${UPRIGHT}attribute vec4 a,b;attribute vec3 ca,cb;varying vec3 vC,vW,vEye;varying float vE;${under}
         void main(){vec3 A=m(a.xyz),B=m(b.xyz);float th;vEye=camAt();ribbon(A,B,position.x,position.y,a.w,gl_Position,th);vE=position.y;vW=mix(A,B,position.x);vC=mix(ca,cb,position.x)*th;
         #if MIRROR
          vC*=.5*b.w*exp(vW.y*.16);if(b.w<=0.)gl_Position=vec4(2.,2.,2.,1.);
         #endif
         }`,
        fragmentShader: `${COMMON}${ACROSS}varying vec3 vC,vW,vEye;varying float vE;void main(){vec3 c=vC*across(vE);${shown}
         gl_FragColor=paint(c);}`,
      })), MIRROR ? 3 : 8);
      put(this.group, new THREE.Mesh(this.gd, make({
        defines: { MIRROR },
        vertexShader: `${COMMON}${UPRIGHT}attribute vec4 a,k;varying vec2 u;varying vec3 vC,vW,vEye;varying float vK,vP;${under}
         void main(){u=position.xy;vK=k.w;vec3 p=m(a.xyz);vec2 z=vec2(1.);vEye=camAt();
         #if MIRROR
          z=vec2(.8,1.7);
         #endif
         vec4 q=viewMatrix*vec4(p,1.);float d=max(-q.z,.1);q.xy+=u*a.w*uW*z;gl_Position=projectionMatrix*q;vW=p+vec3(0.,u.y*a.w*z.y,0.);vP=a.w*uW*projectionMatrix[1][1]*uRes.y*.5/d;vC=k.rgb;
         #if MIRROR
          vC*=.4*exp(p.y*.16);vW.y=min(vW.y,-.02);
         #endif
         }`,
        fragmentShader: `${COMMON}varying vec2 u;varying vec3 vC,vW,vEye;varying float vK,vP;void main(){float r=length(u),f=max(1.-r,0.);
         float ray=exp(-abs(u.x)*60.)*exp(-abs(u.y)*8.)+exp(-abs(u.y)*60.)*exp(-abs(u.x)*8.);float M=max(vC.r,max(vC.g,vC.b));
         vec3 c=vK<.5?mix(vC,vec3(M),exp(-r*r*160.)*.8)*(3.*exp(-r*r*150.)+.34*exp(-r*r*20.)*f+.34*ray*f):vK<1.5?vC*smoothstep(.05+2./vP,.0,abs(r-.86)):vC*f*f*(1.+f);${shown}
         gl_FragColor=paint(c);}`,
      })), MIRROR ? 4 : 9);
    }
  }

  clear(): void {
    this.lines = this.dots = 0;
  }
  line(a: P3, b: P3, c: Rgb, e = 1, w = 0.02, c2: Rgb = c, e2 = e, mirror = 1): void {
    if (this.lines >= MAX_LINES || (e < 0.003 && e2 < 0.003)) return;
    const i = this.lines++;
    const { la, lb, lc, ld } = this;
    let j = i * 4;
    la[j] = a.x; la[j + 1] = a.y; la[j + 2] = a.z; la[j + 3] = w;
    lb[j] = b.x; lb[j + 1] = b.y; lb[j + 2] = b.z; lb[j + 3] = mirror;
    j = i * 3;
    lc[j] = c.r * e; lc[j + 1] = c.g * e; lc[j + 2] = c.b * e;
    ld[j] = c2.r * e2; ld[j + 1] = c2.g * e2; ld[j + 2] = c2.b * e2;
  }
  /** kind 0 a light, 1 a thin ring, 2 a soft haze */
  dot(p: P3, c: Rgb, e = 1, size = 1, kind = 0): void {
    if (this.dots >= MAX_DOTS || e < 0.003) return;
    const j = this.dots++ * 4;
    const { da, dc } = this;
    da[j] = p.x; da[j + 1] = p.y; da[j + 2] = p.z; da[j + 3] = size;
    dc[j] = c.r * e; dc[j + 1] = c.g * e; dc[j + 2] = c.b * e; dc[j + 3] = kind;
  }
  /** Hand over what was drawn, and no more than that */
  send(): void {
    this.gl.instanceCount = this.lines;
    this.gd.instanceCount = this.dots;
    for (const [t, line] of this.sent) {
      const n = (line ? this.lines : this.dots) * t.itemSize;
      t.clearUpdateRanges();
      if (!n) continue;
      t.addUpdateRange(0, n);
      t.needsUpdate = true;
    }
  }
}
