import * as THREE from 'three';
import { NOISE, UPRIGHT } from '../sieve/glsl';
import { BlendFactors } from '../sieve/blend';

export type LookKind = 'desk' | 'headset';
export type Rgb3 = readonly [number, number, number];
export { NOISE, UPRIGHT };

/**
 * What every shader on the shore reads. `HEAD` picks the headset look, as in the sieve: no bloom follows it, so each
 * light is painted ready for the display and laid over the others like a photographic screen.
 * `uW` turns the world's own units into metres of the visitor's room: a place may be built larger than it is seen.
 */
export function uniforms(calm: boolean) {
  return {
    uT: { value: 0 }, uFin: { value: 0.3 }, uCalm: { value: calm ? 0 : 1 }, uRes: { value: new THREE.Vector2(1, 1) }, uW: { value: 1 },
    /** How far this place has formed, 0 to 1 */
    uShow: { value: 1 },
    /** How much the lights step back while there is something to read */
    uHush: { value: 0 },
    uBank: { value: new THREE.Vector2(3.6, 1) },
    uLand: { value: Array.from({ length: 4 }, () => new THREE.Vector3(0, 0, -99)) }, uLands: { value: 0 },
    /** Curvature of a round lake that touches your feet, or -1 for a bank */
    uK: { value: -1 }, uSurge: { value: 0 },
    uGlow: { value: new THREE.Vector3() }, uGlowC: { value: new THREE.Color(0, 0, 0) },
    /** A ring of light running over the water: x, z, how far, strength */
    uRun: { value: new THREE.Vector4(0, 0, 0, 0) }, uRunC: { value: new THREE.Color(0, 0, 0) },
    /** 0 for the first shore's sky, 1 for the other's */
    uOther: { value: 0 },
  };
}
export type Uniforms = ReturnType<typeof uniforms>;

export const COMMON = /* glsl */ `
precision highp float; precision highp sampler2D;
uniform float uT,uFin,uCalm,uW,uShow,uHush,uLands,uK,uSurge,uOther; uniform vec2 uRes,uBank; uniform vec3 uLand[4],uGlow,uGlowC,uRunC; uniform vec4 uRun;
float h1(float x){return fract(sin(x*127.1)*43758.5453);}
float bank(vec2 p){vec2 q=p/uBank.y;return uBank.y*(q.y-(uBank.x+.45*sin(q.x*.38)+.22*sin(q.x*.93+1.3)+.012*q.x*q.x));}
// metres of water between here and the nearest land; less than nothing on land
float shore(vec2 p){
  if(uK>=0.)return (2.*p.y-uK*dot(p,p))/(length(vec2(uK*p.x,uK*p.y-1.))+1.);
  float d=bank(p);
  if(uLands>.5)for(int i=0;i<4;i++){vec2 o=p-uLand[i].xy;float a=atan(o.y,o.x);d=min(d,length(o)-uLand[i].z*(1.+.07*sin(a*3.+float(i)*2.)+.04*sin(a*7.+float(i))));}
  return d;}
#if HEAD
const float SKIRT=3.;
vec4 paint(vec3 c){c=max(c,0.)*1.35*uShow;c=clamp((c*(2.51*c+.03))/(c*(2.43*c+.59)+.14),0.,1.);return vec4(pow(c,vec3(1./2.2)),1.);}
#else
const float SKIRT=1.;
vec4 paint(vec3 c){return vec4(c*uShow,1.);}
#endif
`;

/** A thread between two points, as wide as asked and never thinner than the display can show */
export const LINE = /* glsl */ `
void ribbon(vec3 A,vec3 B,float t,float side,float wide,out vec4 pos,out float thin){vec4 a=projectionMatrix*viewMatrix*vec4(A,1.),b=projectionMatrix*viewMatrix*vec4(B,1.);
 // cut the line at the eye, so that one end behind you does not tear it
 float n=.06;if(a.w<n&&b.w<n){pos=vec4(2.,2.,2.,1.);thin=0.;return;}if(a.w<n)a=mix(a,b,(n-a.w)/(b.w-a.w));else if(b.w<n)b=mix(b,a,(n-b.w)/(a.w-b.w));
 vec2 asp=vec2(projectionMatrix[1][1]/projectionMatrix[0][0],1.);vec2 d=(b.xy/b.w-a.xy/a.w)*asp;d=length(d)>1e-6?normalize(d):vec2(1.,0.);pos=mix(a,b,t);
 float want=wide*uW*projectionMatrix[1][1]/pos.w;float w=max(want,(HEAD==1?2.3:1.9)/uRes.y);thin=min(want/w,1.);pos.xy+=vec2(-d.y,d.x)/asp*side*w*SKIRT*pos.w;}
`;

/** For the fragment shader of a thread */
export const ACROSS = /* glsl */ `
// across a thread: its core, and in the headset the soft light that bloom would have added
float across(float e){
#if HEAD
 float c=e*SKIRT;return max(1.-c*c,0.)+.13*(1.-e*e)*(1.-e*e);
#else
 return max(1.-e*e,0.);
#endif
}
`;

/** One shader material factory per look */
export type Make = (o: THREE.ShaderMaterialParameters & { defines?: Record<string, unknown> }) => THREE.ShaderMaterial;
export function maker(kind: LookKind, u: Uniforms): Make {
  const light = kind === 'headset' ? BlendFactors.screen : BlendFactors.add;
  return (o) => new THREE.ShaderMaterial({ side: THREE.DoubleSide, ...light, ...o, uniforms: { ...u, ...o.uniforms }, defines: { HEAD: kind === 'headset' ? 1 : 0, ...o.defines } });
}
export const SOLID = { transparent: false, depthWrite: false, depthTest: false, blending: THREE.NoBlending } as const;

export function quad(): THREE.InstancedBufferGeometry {
  const g = new THREE.InstancedBufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute([-1, -1, 0, 1, -1, 0, 1, 1, 0, -1, 1, 0], 3));
  g.setIndex([0, 1, 2, 0, 2, 3]);
  return g;
}
export function strip(segments: number): THREE.InstancedBufferGeometry {
  const g = new THREE.InstancedBufferGeometry();
  const v: number[] = [];
  const ix: number[] = [];
  for (let i = 0; i <= segments; i++) {
    v.push(i / segments, -1, 0, i / segments, 1, 0);
    if (i < segments) ix.push(2 * i, 2 * i + 1, 2 * i + 2, 2 * i + 1, 2 * i + 3, 2 * i + 2);
  }
  g.setAttribute('position', new THREE.Float32BufferAttribute(v, 3));
  g.setIndex(ix);
  return g;
}
export function inst(g: THREE.InstancedBufferGeometry, name: string, a: ArrayLike<number>, n: number): THREE.InstancedBufferAttribute {
  const t = new THREE.InstancedBufferAttribute(a instanceof Float32Array ? a : new Float32Array(a), n);
  g.setAttribute(name, t);
  return t;
}
export function put<T extends THREE.Object3D>(to: THREE.Object3D, o: T, order: number): T {
  o.frustumCulled = false;
  o.renderOrder = order;
  to.add(o);
  return o;
}
/** Throw away everything a group holds on the graphics card */
export function dispose(group: THREE.Object3D): void {
  group.traverse((o) => {
    const m = o as THREE.Mesh;
    m.geometry?.dispose();
    for (const x of Array.isArray(m.material) ? m.material : m.material ? [m.material] : []) x.dispose();
  });
  group.removeFromParent();
}

export function random(seed: number): () => number {
  return () => {
    seed = (seed + 0x6d2b79f5) | 0;
    let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
