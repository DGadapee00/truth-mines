// @ts-nocheck: a drawing, kept as it was when it was approved; what it is given and gives back is typed in kit.ts
/* eslint-disable */
import * as THREE from 'three';
import { ACROSS, COMMON, LINE, dispose, inst, put, quad, strip } from '../glsl';
import type { Kit, Scene } from '../kit';

/**
 * 1 + 1/4 + 1/9 + ... = pi^2 / 6, after Waestlund. You hold a globe on the shore of a round lake. One light stands across from you;
 * each time the lake doubles in size, every light gives itself to two, and what the globe receives does not change (the inverse
 * Pythagorean theorem). Endlessly wide, the shore is a line with a light at every odd step, both ways. What the globe shows is added
 * up from the lights that stand there. Nothing here ever moves whoever is looking.
 */
export default function lighthouses(kit: Kit): Scene {
  const { V, smooth, U, bell, tone, wake, at, screen, near } = kit, HEAD = kit.head || kit.phone; // fewer threads where the display is small or the machine is
  const tell = (t, secs = 0) => kit.tell(t, secs || 8);
const STEP = 5;                         // metres in one step along the shore
const LAST = 10;                        // doublings: 1024 lights
const LAMP = 1.62;                      // metres: every light, and your own, at one height
const kOf = k => Math.PI / 2 ** k;      // curvature of the kth lake, whose way around is 2^(k+1) steps
const arc = (s, K) => { const a = K * s; return Math.abs(K) < 1e-7 ? [-s, 0] : [-Math.sin(a) / K, (1 - Math.cos(a)) / K]; }; // right is -x
const FIRST = Math.PI ** 2 / 4;         // light from the first lake: 1 / (2/pi)^2
const HUES = ['#ffc56b', '#ff8a6b', '#ff6f9f', '#c07bff', '#7f8bff', '#4fa8ff', '#3fe0d0', '#7df0a0'];
const colour = s => { const j = Math.floor((Math.abs(s) - 1) / 2), c = new THREE.Color(HUES[(s % 2 === 0 ? j + 4 : s > 0 ? j : j + 2) % HUES.length]); return j > 7 ? c.lerp(new THREE.Color('#cfd8ff'), .45) : c; };

  let seed = 7;
  const rnd = () => { seed = (seed * 16807) % 2147483647; return seed / 2147483647; };
  const WIDE = { eye: V(3.5, 2.4, -5.7), pitch: .03, yaw: -.8, fov: 58, unit: 1.5 }, TALL = { eye: V(4, 2.8, -6.6), pitch: .03, yaw: -.62, fov: 78, unit: 1.5 };
  kit.stand(WIDE, TALL, 3.6); kit.lake = 0;
const W = 1024, SETS = 4, NEAR = HEAD ? 36 : 72;
const tex = new Float32Array(W * SETS * 2 * 4);   // first a row per set: x, z, strength, flash; then a row per set: colour, step
const lampTex = new THREE.DataTexture(tex, W, SETS * 2, THREE.RGBAFormat, THREE.FloatType);
const sets = Array.from({ length: SETS }, () => ({ s: [], K: 1, w: () => 0, flash: -1e6 }));
const fill = (i, steps) => {
  const set = sets[i]; set.s = steps;
  for (let j = 0; j < W; j++) { const o = ((i + SETS) * W + j) * 4, s = steps[j]; if (s === undefined) { tex[(i * W + j) * 4 + 2] = 0; continue; } const c = colour(s); tex.set([c.r, c.g, c.b, s], o); }
};
const shoreSteps = k => { const n = 2 ** k; if (!k) return [1]; const l = []; for (let s = 1; s < n; s += 2) l.push(s, -s); return l; };
fill(2, Array.from({ length: W }, (_, i) => 2 * (i + 1)));
fill(3, Array.from({ length: 200 }, (_, i) => i + 1)); for (let j = 0; j < 200; j++) tex.set([.62, .74, 1], ((3 + SETS) * W + j) * 4);


  const u = { uL: { value: lampTex }, uCall: { value: 0 }, uOrb: { value: 0 } };
  const group = new THREE.Group(), add = (g, uniforms, m, order) => put(group, new THREE.Mesh(g, kit.make({ uniforms, ...m })), order);
  const HEADER = COMMON + ACROSS + /* glsl */ `
uniform sampler2D uL; uniform float uCall,uOrb;
vec4 lampAt(float set,float j){return texelFetch(uL,ivec2(int(j+.5),int(set+.5)),0);}
vec4 lampCol(float set,float j){return texelFetch(uL,ivec2(int(j+.5),int(set+.5)+${SETS}),0);}
// does the picture of something under the water show here, or is there land in the way?
float mirrorOn(vec3 p){vec3 c=cameraPosition;vec3 h=mix(c,p,c.y/max(c.y-p.y,1e-3));return smoothstep(-.03,.05,shore(h.xz));}
`;
/* ---------- the pool of light at the foot of each ---------- */
{
  const g = quad(), a = []; for (let s = 0; s < SETS; s++) for (let j = 0; j < 36; j++) a.push(s, j); inst(g, 'a', a, 2); g.instanceCount = a.length / 2;
  add(g, u, {
    vertexShader: HEADER + `attribute vec2 a;varying vec2 v;varying vec3 vC;void main(){vec4 L=lampAt(a.x,a.y),C=lampCol(a.x,a.y);if(L.z<.004){gl_Position=vec4(2.,2.,2.,1.);return;}
     v=position.xy;vC=C.rgb*L.z;gl_Position=projectionMatrix*viewMatrix*vec4(L.x+v.x*4.,.01,L.y+v.y*4.,1.);}`,
    fragmentShader: HEADER + `varying vec2 v;varying vec3 vC;void main(){float f=max(1.-dot(v,v),0.);gl_FragColor=paint(vC*.028*f*f/(.12+dot(v,v)*4.));}`,
  }, 5);
}
const THREADS = HEAD ? 14 : 22;
const tower = strip(HEAD ? 20 : 34);
{ const a = [], b = []; for (let s = 0; s < SETS; s++) for (let j = 0; j < NEAR; j++) for (let k = 0; k < THREADS; k++) { a.push(s, j, k / THREADS, k % 2 ? 1 : -1); b.push(rnd()); } inst(tower, 'a', a, 4); inst(tower, 'b', b, 1); tower.instanceCount = b.length; }
const WEAVE = /* glsl */`
vec3 weave(vec4 L,float t,float ph,float dir){float T=uT*uCalm;
 float body=mix(.36,.13,pow(smoothstep(0.,.76,t),.75));
 float r=body+.085*exp(-pow((t-.785)*26.,2.));                       // the gallery
 r=mix(r,.155*sqrt(max(1.-pow((t-.9)/.1,2.),0.))+.0,smoothstep(.8,.84,t)); // the lantern, closing over the light
 float a=6.2832*ph+dir*t*5.2+T*.1*dir;
 return vec3(L.x+r*cos(a),t*1.8*L.z+.01,L.y+r*sin(a));}
`;
const threads = mirror => ({
  defines: { MIRROR: mirror },
  vertexShader: HEADER + WEAVE + `attribute vec4 a;attribute float b;varying vec3 vC,vW;varying float vE;
  vec3 at(vec4 L,float t){vec3 p=weave(L,t,a.z,a.w);
   #if MIRROR
    float T=uT*uCalm;p.x+=.05*sin(p.y*8.+T*1.3+p.z)*min(p.y,1.);p.z+=.04*sin(p.y*10.-T*1.1+p.x)*min(p.y,1.);p.y=-p.y;
   #endif
   return p;}
  void main(){vec4 L=lampAt(a.x,a.y),C=lampCol(a.x,a.y);if(L.z<.01){gl_Position=vec4(2.,2.,2.,1.);return;}
   float t=position.x;vec3 p=at(L,t);vec4 c0=projectionMatrix*viewMatrix*vec4(p,1.),c1=projectionMatrix*viewMatrix*vec4(at(L,t+.012),1.);
   vec2 asp=vec2(projectionMatrix[1][1]/projectionMatrix[0][0],1.);vec2 d=c1.xy/max(c1.w,.01)*asp-c0.xy/max(c0.w,.01)*asp;d=length(d)>1e-6?normalize(d):vec2(0,1);
   float want=.0052*uW*projectionMatrix[1][1]/max(c0.w,.05);float w=max(want,1.8/uRes.y);
   c0.xy+=vec2(-d.y,d.x)/asp*position.y*w*SKIRT*c0.w;gl_Position=c0;
   float ang=6.2832*a.z+a.w*t*5.2;float band=smoothstep(-.25,.25,sin(t*21.-ang*1.));     // the painted spiral
   float T=uT*uCalm;float pulse=pow(.5+.5*sin(t*8.-T*1.4+b*50.),10.);float fl=exp(-max(uT-L.w,0.)*1.3)*step(L.w,uT);
   float e=(.13+.6*band*(1.-step(.78,t))+.5*pulse+.7*exp(-t*16.)+.7*smoothstep(.76,.8,t))*(1.+2.*fl+uCall*(.4+.4*sin(uT*2.2)));
   vC=mix(C.rgb,vec3(1.),.1+.35*pulse+.2*smoothstep(.76,.8,t))*e*.62*min(want/w,1.)*L.z*exp(-max(c0.w-8.,0.)*.012);vE=position.y;vW=p;}`,
  fragmentShader: HEADER + `varying vec3 vC,vW;varying float vE;void main(){vec3 c=vC*across(vE);
   #if MIRROR
    c*=.5*exp(vW.y*.75)*mirrorOn(vW);
   #endif
   gl_FragColor=paint(c);}`,
});
add(tower, u, threads(1), 3); add(tower, u, threads(0), 7);

/* ---------- the lights themselves ---------- */
{
  const g = quad(), a = []; for (let s = 0; s < SETS; s++) for (let j = 0; j < W; j++) for (const m of [1, -1]) a.push(s, j, m);
  inst(g, 'a', a, 3); g.instanceCount = a.length / 3;
  add(g, u, {
    vertexShader: HEADER + `attribute vec3 a;varying vec2 u;varying vec3 vC,vW;varying float vM,vS;void main(){vec4 L=lampAt(a.x,a.y),C=lampCol(a.x,a.y);
     if(L.z<.004){gl_Position=vec4(2.,2.,2.,1.);return;}
     u=position.xy;vM=a.z;vec3 p=vec3(L.x,a.z*${LAMP}*mix(.35,1.,L.z),L.y);vec4 q=viewMatrix*vec4(p,1.);float d=max(-q.z/uW,.1);
     float size=max(.95,d*.0125);float T=uT*uCalm;vec2 o=position.xy*size*(a.z<0.?vec2(.8,2.1):vec2(1.));
     q.xy+=o*uW;gl_Position=projectionMatrix*q;vW=p+vec3(0.,o.y,0.);if(a.z<0.)vW.y=min(vW.y,-.02);
     float fl=exp(-max(uT-L.w,0.)*1.3)*step(L.w,uT);vS=size/.95;
     vC=mix(C.rgb,vec3(1.,.97,.9),.25)*L.z*(1.+1.6*fl+uCall*(.35+.35*sin(uT*2.2)))*exp(-d*.003)/vS;}`,
    fragmentShader: HEADER + `varying vec2 u;varying vec3 vC,vW;varying float vM,vS;void main(){float r=length(u);float f=max(1.-r,0.);
     float ray=exp(-abs(u.x)*70.)*exp(-abs(u.y)*7.)+exp(-abs(u.y)*70.)*exp(-abs(u.x)*7.);
     float e=vM>0.?2.6*exp(-r*r*260.)+.3*exp(-r*r*26.)*f+.07*f*f+.3*ray*f:(.42*exp(-u.x*u.x*170.)*(.6+.4*sin(vW.y*17.+uT*uCalm*2.+vW.x*3.))+.05*exp(-u.x*u.x*9.))*f*f;
     if(vM<0.)e*=mirrorOn(vW);
     vec3 c=mix(vC,vec3(max(vC.r,max(vC.g,vC.b))),vM>0.?exp(-r*r*330.)*.8:0.);gl_FragColor=paint(c*e);}`,
  }, 8);
}

/* ---------- light that reaches you: each ray as strong as its light is, seen from where you stand ---------- */
{
  const g = strip(24), a = []; for (let s = 0; s < SETS; s++) for (let j = 0; j < 40; j++) a.push(s, j); inst(g, 'a', a, 2); g.instanceCount = a.length / 2;
  add(g, u, {
    vertexShader: HEADER + LINE + `attribute vec2 a;varying vec3 vC;varying float vE,vT,vD;void main(){vec4 L=lampAt(a.x,a.y),C=lampCol(a.x,a.y);
     if(L.z<.004){gl_Position=vec4(2.,2.,2.,1.);return;}float d=length(L.xy);float share=pow(${(2 / Math.PI * STEP).toFixed(5)}/d,2.);
     float thin;ribbon(vec3(L.x,${LAMP},L.y),vec3(0.,${LAMP},0.),position.x,position.y,.016,gl_Position,thin);
     vE=position.y;vT=position.x;vD=d;vC=C.rgb*L.z*thin*pow(share,.6)*.75;}`,
    fragmentShader: HEADER + `varying vec3 vC;varying float vE,vT,vD;void main(){float x=vT*vD;float p=pow(.5+.5*sin(x*2.2-uT*uCalm*4.),6.);
     gl_FragColor=paint(vC*across(vE)*(.3+.9*p)*smoothstep(0.,.06,vT)*smoothstep(1.,.97,vT));}`,
  }, 6);
}

/* ---------- a light giving itself to two: along the straight line through the new lake's centre ---------- */
const PAIRS = 128, giveA = new Float32Array(PAIRS * 2 * 4), giveC = new Float32Array(PAIRS * 2 * 3), GU = { ...u, uGo: { value: 0 } };
const gives = strip(20); inst(gives, 'ends', giveA, 4); inst(gives, 'col', giveC, 3); gives.instanceCount = 0;
add(gives, GU, {
  vertexShader: HEADER + LINE + `attribute vec4 ends;attribute vec3 col;varying vec3 vC;varying float vE,vT;void main(){float thin;
   ribbon(vec3(ends.x,${LAMP},ends.y),vec3(ends.z,${LAMP},ends.w),position.x,position.y,.022,gl_Position,thin);vE=position.y;vT=position.x;vC=col*thin;}`,
  fragmentShader: HEADER + `uniform float uGo;varying vec3 vC;varying float vE,vT;void main(){float head=uGo*1.5;float x=head-vT;float e=step(0.,x)*(exp(-x*5.)*1.5+.16)*smoothstep(1.,.72,uGo)*smoothstep(0.,.05,uGo);gl_FragColor=paint(vC*e*across(vE));}`,
}, 6);
const gifts = new THREE.InstancedBufferGeometry();
{
  const q = quad(); gifts.setAttribute('position', q.getAttribute('position')); gifts.setIndex(q.getIndex()); const e = [], n = 5200;
  for (let i = 0; i < n; i++) e.push(i, rnd(), rnd(), rnd()); inst(gifts, 'e', e, 4); gifts.instanceCount = 0;
  const pairTex = new THREE.DataTexture(giveA, PAIRS * 2, 1, THREE.RGBAFormat, THREE.FloatType); GU.uPair = { value: pairTex }; GU.uPairs = { value: 1 }; GU.uShine = { value: 1 };
  add(gifts, GU, {
    vertexShader: HEADER + `uniform sampler2D uPair;uniform float uGo,uPairs;attribute vec4 e;varying vec2 u;varying vec3 vK;varying float vA;void main(){vK=mix(vec3(1.,.93,.82),vec3(.45,.65,1.),e.w*.8);
     vec4 L=texelFetch(uPair,ivec2(int(mod(e.x,uPairs)),0),0);float t=clamp(uGo*1.75-e.y*.75,0.,1.);float s=t*t*(3.-2.*t);
     vec2 p=mix(L.xy,L.zw,s);float b=sin(3.1416*t);float T=uT*uCalm;
     vec3 w=vec3(p.x+b*.9*(e.z-.5)*(1.+sin(T+e.w*9.)),${LAMP}+b*(1.5*(e.w-.3)*e.z+.25*sin(t*7.+e.z*20.)),p.y+b*.5*(e.w-.5));
     vec4 q=viewMatrix*vec4(w,1.);float sz=(.0045+.017*pow(fract(e.z*7.3),6.));float d=-q.z/uW;sz=max(sz,d*1.4/uRes.y);u=position.xy;q.xy+=u*sz*1.6*uW;gl_Position=projectionMatrix*q;
     vA=b*(.35+.65*e.w)*min(1.,.03/sz+.25);if(t<=0.||t>=1.||d<.2)gl_Position=vec4(2.,2.,2.,1.);}`,
    fragmentShader: HEADER + `uniform float uShine;varying vec2 u;varying vec3 vK;varying float vA;void main(){gl_FragColor=paint(vK*vA*max(exp(-dot(u,u)*4.)-.018,0.)*uShine);}`,
  }, 9);
}

/* ---------- what you hold: a glow that never changes, and a ring that shows who gives it ---------- */
const RN = 1024, ringData = new Float32Array(RN * 4), ringTex = new THREE.DataTexture(ringData, RN, 1, THREE.RGBAFormat, THREE.FloatType);
{
  const g = quad(); inst(g, 'm', [1, -1], 1); g.instanceCount = 2;
  add(g, { ...u, uRing: { value: ringTex } }, {
    vertexShader: HEADER + `attribute float m;varying vec2 u;varying float vM;varying vec3 vW;void main(){u=position.xy*1.5;vM=m;vec4 q=viewMatrix*vec4(0.,m*${LAMP},0.,1.);q.xy+=u*uW;vW=vec3(0.,min(m*${LAMP}+u.y,-.02),0.);gl_Position=projectionMatrix*q;}`,
    fragmentShader: HEADER + `uniform sampler2D uRing;varying vec2 u;varying float vM;varying vec3 vW;void main(){vec2 p=u;float T=uT*uCalm;if(vM<0.)p.x+=.03*sin(p.y*13.+T*2.);float r=length(p);
     float a=fract(atan(p.x,p.y*vM)/6.2832+1.);vec4 k=texelFetch(uRing,ivec2(int(a*${RN}.),0),0);
     float open=smoothstep(1.5,3.5,uT);
     float band=smoothstep(.83,.845,r)*smoothstep(.955,.94,r);float rim=exp(-pow((r-.89)*17.,2.));
     vec3 c=k.rgb*(band*.62+rim*.1)*k.a*open;
     c+=vec3(.3,.42,.7)*.1*(exp(-pow((r-.83)*120.,2.))+exp(-pow((r-.955)*120.,2.)))*open;            // the empty track
     // the glass: a rim, a heart, and slow light turning inside
     float R=.42;float z=sqrt(max(R*R-r*r,0.))/R;float glass=smoothstep(R,R-.012,r);
     float sw=.5+.5*sin(p.x*9.+sin(p.y*8.+T)*1.9+T*.7)*sin(p.y*15.-T*.6+sin(p.x*9.-T*.8));
     vec3 gold=vec3(1.,.83,.55);
     c+=glass*gold*(.5*pow(1.-z,5.)+.1*sw*sw*sw*z*z)+gold*(1.1*exp(-r*r*190.)+.13*exp(-r*r*26.))+gold*.02*max(1.-r/1.5,0.);
     c+=vec3(1.)*uOrb*(.5+.5*sin(uT*2.2))*.35*exp(-pow((r-.42)*12.,2.));
     if(vM<0.)c*=.3*mirrorOn(vW);gl_FragColor=paint(c);}`,
  }, 11);
}
let twoTone = 0; // 1: the ring shows only odd (gold) and even (blue)
const drawRing = () => {
  // from the top: the right-hand lights clockwise, the left-hand ones the other way, nearest first
  ringData.fill(0); const right = [], left = []; let all = 0;
  sets.slice(0, 3).forEach((set, i) => set.s.forEach((s, j) => { const o = (i * W + j) * 4, w = tex[o + 2]; if (w < 1e-4) return; const x = tex[o] / STEP, z = tex[o + 1] / STEP, share = w / (x * x + z * z) / FIRST; all += share; (s > 0 ? right : left).push([Math.abs(s) + (i === 2 && !act.startsWith('ask') ? 1e6 : 0), share, ((i + SETS) * W + j) * 4, i === 2 ? [.3, .62, 1] : [1, .72, .3]]); }));
  const paint = (list, dir) => {
    list.sort((a, b) => a[0] - b[0]); let at = 0, prev = 0;
    for (const [s, share, c, group] of list) { const from = at * RN; at += share; const to = at * RN; const gap = s !== prev && to - from > 5 ? 2 : 0; prev = s;
      for (let i = Math.floor(from); i < Math.min(Math.ceil(to), RN); i++) { const cover = Math.min(to, i + 1) - Math.max(from, i); if (cover <= 0) continue; const o = (dir > 0 ? i : RN - 1 - i) * 4, k = i < from + gap ? .12 : 1; for (let q = 0; q < 3; q++) ringData[o + q] += (tex[c + q] * (1 - twoTone) + group[q] * twoTone) * cover * k; ringData[o + 3] = 1; } }
  };
  paint(right, 1); paint(left, -1); ringTex.needsUpdate = true; return all;
};

/* ---------- measuring the first lake: a gold thread around its shore, then straight across ---------- */
const gauge = { ...u, uG: { value: 0 }, uRound: { value: 0 }, uStraight: { value: 0 } };
{
  const g = strip(160); inst(g, 'k', [0, 1], 1); g.instanceCount = 2;
  add(g, gauge, {
    vertexShader: HEADER + LINE + `attribute float k;varying float vE,vA,vT,vK;
     vec3 at(float t){float a=3.14159265*(t*2.-1.);float R=${(STEP / Math.PI).toFixed(6)};return vec3(-sin(a)*R,.03,(1.-cos(a))*R);}
     void main(){float t=position.x;float th;vec4 pos;if(k>.5)ribbon(vec3(0.,.03,0.),vec3(0.,.03,${(2 / Math.PI * STEP).toFixed(5)}),t,position.y,.022,pos,th);else ribbon(at(t),at(t+.004),0.,position.y,.03,pos,th);
      vE=position.y;vK=k;vT=k>.5?t:abs(t*2.-1.);vA=th;gl_Position=pos;}`,
    fragmentShader: HEADER + `uniform float uG,uRound,uStraight;varying float vE,vA,vT,vK;void main(){float head=vK>.5?uStraight:uRound;float x=head-vT;
     float e=step(0.,x)*step(.001,head)*(.95+2.5*exp(-x*22.)*step(head,.999));gl_FragColor=paint(vec3(1.,.78,.4)*uG*vA*across(vE)*e);}`,
  }, 5);
}

/* ---------- the numbers on the line, and what each one gives ---------- */
const atlas = document.createElement('canvas'); atlas.width = atlas.height = 2000;
const atlasTex = new THREE.CanvasTexture(atlas); atlasTex.anisotropy = 4;
const drawAtlas = () => {
  const x = atlas.getContext('2d'); x.fillStyle = '#000'; x.fillRect(0, 0, 2000, 2000); x.textAlign = 'center'; x.textBaseline = 'middle';
  for (let n = 1; n <= 99; n++) { const cx = ((n - 1) % 10 + .5) * 200, cy = Math.floor((n - 1) / 10) * 200; x.fillStyle = '#fff'; x.font = '400 92px Marcellus, Georgia, serif'; x.fillText(n, cx, cy + 62); x.fillStyle = '#b9b9b9'; x.font = '400 44px Marcellus, Georgia, serif'; x.fillText(n === 1 ? '1' : '1/' + n * n, cx, cy + 150); }
  atlasTex.needsUpdate = true;
};
drawAtlas(); Promise.all([document.fonts?.load('400 92px Marcellus', '0123456789/')]).then(drawAtlas).catch(() => {});
const NU = { ...u, uA: { value: atlasTex }, uNum: { value: 0 } };
{
  const g = quad(), a = []; for (let s = 0; s < 3; s++) for (let j = 0; j < 60; j++) a.push(s, j); inst(g, 'a', a, 2); g.instanceCount = a.length / 2;
  add(g, NU, {
    vertexShader: HEADER + `uniform float uNum;attribute vec2 a;varying vec2 u;varying vec3 vC;void main(){vec4 L=lampAt(a.x,a.y),C=lampCol(a.x,a.y);float n=abs(C.w);
     if(L.z*uNum<.01||n>99.5){gl_Position=vec4(2.,2.,2.,1.);return;}vec4 q=viewMatrix*vec4(L.x,2.55,L.y,1.);float d=-q.z/uW;q.xy+=position.xy*max(.5,d*.045)*uW;gl_Position=projectionMatrix*q;
     vC=mix(C.rgb,vec3(1.),.6)*L.z*uNum*smoothstep(40.,20.,d)*smoothstep(1.,3.,d);float id=n-1.;vec2 c=vec2(mod(id,10.),floor(id/10.));vec2 k=position.xy*.5+.5;u=vec2((c.x+k.x)/10.,1.-(c.y+1.-k.y)/10.);}`,
    fragmentShader: HEADER + `uniform sampler2D uA;varying vec2 u;varying vec3 vC;void main(){gl_FragColor=paint(vC*texture2D(uA,u).r);}`,
  }, 12);
}


/* ---------- words that stand in the world: the measurements, and what the globe holds ---------- */
  const word = (x, y, z, size) => { const l = kit.label('', size); l.p.set(x, y, z); l.rate = 30; return { say(v) { l.html = v; }, show(v) { l.show = v; } }; };
  const R0 = STEP / Math.PI, steps = [word(-R0 - .75, .25, R0 - .35, 24), word(R0 + .6, .25, R0, 24)]; steps.forEach(l => l.say('1 step'));
  const acrossLabel = word(-.6, .2, R0 - .15, 24); acrossLabel.say('2/π');
  const holds = word(0, LAMP + 1.62, 0, 50), exact = word(0, LAMP + 1.2, 0, 20);
  let note = '', held = '', heldAt = 0, holdsNow = 0;
  const hold = (v, under = '') => { heldAt = kit.now; held = v; note = under; };
  /* the light at step n sings the nth harmonic, as loud as the light it gives you: together the odd steps make a triangle wave */
  const voices = new Map(); for (let n = 1; n <= 24; n++) for (const side of n % 2 ? [1, -1] : [1]) voices.set(n * side, { hz: 110 * n + side * .11 * n, pan: side * Math.min(.85, .2 + n * .05) });
const hear = () => { const ac = kit.sing(voices); if (!ac) return; const v = new Map(); sets.slice(0, 3).forEach((set, i) => { for (let j = 0; j < Math.min(set.s.length, 26); j++) { const o = (i * W + j) * 4, w = tex[o + 2]; if (w > 0) v.set(set.s[j], (v.get(set.s[j]) || 0) + w * STEP * STEP / (tex[o] ** 2 + tex[o + 1] ** 2) / FIRST); } }); voices.forEach((o, s) => o.gain?.gain.setTargetAtTime((v.get(s) || 0) * .1, ac.currentTime, .15)); };
let k = 0, live = 0, turn = null, run = false, act = 'asking', since = 0, measured = 1e9, slid = 1e9, K = kOf(0), told = false;

let started = 0, curl = null, endless = 0;
// first the question: the row of lights at 1, 2, 3, 4..., and what they add up to
const begin = () => {
  since = kit.now; k = 0; live = 0; turn = curl = null; run = told = false; act = 'asking'; kit.cues = []; K = endless = 0; const t0 = kit.now;
  fill(0, Array.from({ length: 512 }, (_, i) => 2 * i + 1)); fill(1, []); sets.forEach(set => { set.K = 0; set.far = 1; set.flash = -1e6; });
  const w = s => (s < 0 ? 0 : smooth(0, .7, kit.now - t0 - 4 - 1.7 * Math.log(s))); sets[0].w = sets[2].w = w; sets[1].w = sets[3].w = () => 0;
  gauge.uG.value = gauge.uRound.value = gauge.uStraight.value = 0; measured = slid = 1e9; twoTone = 0; hold(''); U.uFin.value = .6;
  at(.5, () => tell('What is <b>1 + 1/4 + 1/9 + 1/16 + …</b>, added up forever?', 6.5));
  at(7.5, () => tell('Make each one a light. A light gives you 1 ÷ distance², so 3 steps away it gives 1/9.', 8));
  at(15, () => hold('?')); at(16.5, () => { act = 'ask'; tell('About 1.645. But what number is that, exactly?', 9); }); at(26.5, () => { if (act === 'ask') tell('Touch the globe.', 30); });
};
// then the hunt: the straight shore curls up into the smallest lake
const shrink = () => {
  act = 'curling'; const t0 = kit.now; bell(220); bell(330, .4); hold(''); tell('To find out, start with something much smaller.', 7);
  const was = [sets[0].w, sets[2].w]; sets[0].w = s => was[0](s) * (1 - smooth(0, 2.2, kit.now - t0)); sets[2].w = s => was[1](s) * (1 - smooth(0, 2.2, kit.now - t0));
  curl = t0;
  at(2.6, () => { endless = 0; fill(0, shoreSteps(0)); sets[0].K = kOf(0); sets[0].w = () => smooth(5.4, 7.4, kit.now - t0); sets[2].w = () => 0; });
  at(8, () => { curl = null; K = kOf(0); act = 'start'; started = kit.now - 2.6; tell('Touch the lighthouse.', 30); });
};
const double = secs => {
  const from = live, to = 1 - live, t0 = kit.now, k0 = k; k++; live = to; 
  fill(to, shoreSteps(k)); sets[to].K = kOf(k); turn = { t0, secs, k0, w: 0 };
  const w = () => smooth(.38, .86, (kit.now - t0) / secs); sets[from].w = () => 1 - w(); sets[to].w = w; sets[from].flash = kit.now; sets[to].flash = t0 + secs * .7;
  // each light's line to the two that take over from it
  const C = 2 ** k, steps = sets[from].s, n = Math.min(steps.length, PAIRS); // C: once around the old lake
  for (let i = 0; i < n; i++) { const s = steps[i], P = arc(s, kOf(k0)), c = colour(s); [s, s > 0 ? s - C : s + C].forEach((q, j) => { const Q = arc(q, kOf(k)); giveA.set([P[0] * STEP, P[1] * STEP, Q[0] * STEP, Q[1] * STEP], (2 * i + j) * 4); giveC.set([c.r, c.g, c.b], (2 * i + j) * 3); }); }
  gives.instanceCount = 2 * n; gives.getAttribute('ends').needsUpdate = gives.getAttribute('col').needsUpdate = true; GU.uPair.value.needsUpdate = true; GU.uPairs.value = 2 * n; gifts.instanceCount = Math.min(5200, 1100 * 2 * n); GU.uShine.value = n < 3 ? .8 : 1.1;
  bell(220 * [1, 9 / 8, 5 / 4, 3 / 2, 5 / 3, 2, 9 / 4, 5 / 2, 3, 10 / 3][k0], run ? .5 : 1); tone(55, 0, .22, secs * 1.4, 0, secs * .5);
};
const settled = () => {
  if (k === 1 && !told) { told = true; tell('Two lights, farther away. You still hold <b>π²/4</b>.', 8); }
  if (run && k < LAST) return double(Math.max(1.5, 3.4 - (k - 4) * .4));
  if (k === LAST) flatten();
};
const flatten = () => {
  act = 'unbend'; const t0 = kit.now, K0 = kOf(LAST);
  turn = { flat: true, t0, K0 }; at(1.5, () => tell('The lake is so wide that its shore is a straight line. No circle left.', 7.5)); at(9.5, () => tell('The lights stand 1, 3, 5, 7… steps away, on both sides. And you still hold <b>π²/4</b>.', 9)); at(13, () => { act = 'line'; });
};
const measure = () => {
  act = 'measure'; measured = kit.now; bell(220, .6);
  at(.6, () => tell('All the way around this lake is 2 steps: 1 each way.', 7));
  at(7.5, () => { bell(247.5, .5); hold('2/π', '0.637 steps away'); tell('Straight across is that, divided by π. It is the same for every circle.', 8); });
  at(16, () => { bell(275, .5); hold('4/π²', 'distance × distance = 0.405'); tell('Light fades by distance × distance. <b>2/π × 2/π = 4/π²</b>', 9); });
  at(25.5, () => { bell(330, .5); hold('π²/4', '1 ÷ 0.405 = 2.467'); tell('And your light is 1 divided by that. Dividing by a fraction flips it over: <b>π²/4</b>', 9.5); });
  at(35.5, () => { bell(440, .5); note = ''; tell('So this light has π in it, because the lake is round.', 7); });
  at(38, () => { act = 'lake'; }); at(43, () => { if (k === 0 && !turn) tell('Touch the lighthouse again, and watch that number.', 30); });
};
const half = () => {
  act = 'halving'; const t0 = kit.now; bell(220); bell(330, .5);
  sets[live].w = s => (s < 0 ? 1 - smooth(0, 3, kit.now - t0 - Math.min(Math.abs(s), 40) * .05) : 1);
  tell('One side alone is half of that.', 5); at(5.5, () => { hold('π²/8'); tell('<b>1 + 1/9 + 1/25 + 1/49 + … = π²/8</b>', 9); }); at(9, () => { act = 'half'; });
};
const every = () => {
  act = 'filling'; const t0 = kit.now; bell(220); bell(277.2, .5); hold('?');
  sets[2].w = s => smooth(0, 3, kit.now - t0 - .5 - Math.min(s, 40) * .09); sets[2].flash = kit.now + 1.5;
  tell('Now a light at every number: the row we began with.', 9); at(6, () => { act = 'every'; });
};
const slide = () => {
  act = 'sliding'; const t0 = kit.now; slid = kit.now; bell(220); bell(330, .5); bell(440, .3);
  sets[3].w = s => smooth(0, 1.6, kit.now - t0) * (1 - smooth(16, 18.5, kit.now - t0));
  tell('Slide a copy of the whole row twice as far away. Every light in it gives you a quarter as much.', 9);
  at(9.5, () => { sets[2].flash = kit.now; bell(440, .6); tell('It lands on 2, 4, 6, 8… So the even numbers give a quarter of everything.', 8); });
  at(18, () => tell('Then the odd numbers give the other three quarters, and that is <b>π²/8</b>.', 8));
  at(26.5, () => { hold('π²/6'); bell(220); bell(277.2, .5); bell(330, .5); tell('So that number is <b>1 + 1/4 + 1/9 + 1/16 + … = π²/6</b>', 16); }); at(34, () => { act = 'end'; });
};
const orbCalls = () => ['ask', 'line', 'half', 'every', 'end'].includes(act);
const lampsCall = () => (act === 'start' || act === 'lake') && !turn && !run && kit.now - started > 3.2;
const touch = what => {
  wake();
  if (what === 'orb' && orbCalls()) { tell(''); if (act === 'ask') shrink(); else if (act === 'line') half(); else if (act === 'half') every(); else if (act === 'every') slide(); else begin(); return true; }
  if (what === 'lamp' && lampsCall() && act === 'start') { measure(); return true; }
  if (what === 'lamp' && lampsCall()) { tell(''); if (k === 4) run = true; double(k < 4 ? 4.8 : 3.6); return true; }
  return false;
};

const beyond = () => (k < LAST ? endless : (1 - K / kOf(LAST))) * ((sets[live].w(1023) + sets[live].w(-1023)) / 2048 + sets[2].w(2048) / 4096) / FIRST;

  const nearTo = (x, y, z, r, px, py, reach) => { const p = V(x, y, z), d = near(p, px, py); return d < Math.max(reach, r * kit.H / p.distanceTo(kit.lay.eye)); };
  const pick = (x, y, reach) => {
    if (orbCalls() && nearTo(0, LAMP, 0, .95, x, y, reach)) return 'orb';
    if (lampsCall()) for (let j = 0; j < Math.min(sets[live].s.length, W); j++) { const o = (live * W + j) * 4; for (const h of [LAMP, 1, .4]) if (nearTo(tex[o], h, tex[o + 1], .4, x, y, reach)) return 'lamp'; }
    return null;
  };
  const grab = () => false, hand = () => {};
  const key = q => { if (q !== 'Enter' && q !== ' ') return false; touch(orbCalls() ? 'orb' : 'lamp'); return true; };
  let total = 0;
  const update = dt => {
    const now = kit.now; let surge = 0; GU.uGo.value = 0;
  if (turn?.flat) { const e = smooth(0, 7, now - turn.t0); K = turn.K0 * (1 - e); sets[live].K = K; U.uFin.value = .6 * e; NU.uNum.value = smooth(6, 10, now - turn.t0); }
  else if (curl) { const e = smooth(1, 7.6, now - curl); K = e ? 2e-4 * (kOf(0) / 2e-4) ** e : 0; if (now - curl < 2.5) sets[0].K = sets[2].K = K; else sets[2].K = 0; U.uFin.value = .6 * (1 - e); NU.uNum.value = 1 - smooth(0, 1.5, now - curl); surge = .8 * Math.sin(Math.PI * e); }
  else if (act.startsWith('ask')) { NU.uNum.value = 1; endless = smooth(0, 1.5, now - since - 16); }
  else if (turn) { const x = (now - turn.t0) / turn.secs; K = kOf(turn.k0 + smooth(.08, .86, x)); GU.uGo.value = Math.min(1, x / .95); surge = Math.sin(Math.PI * Math.min(1, x)); if (x >= 1) { turn = null; K = kOf(k); gives.instanceCount = gifts.instanceCount = 0; settled(); } }
  const m = now - measured, fade = 1 - U.uK.value / (kOf(0) / STEP), gone = Math.max(0, 1 - fade * 3);
  gauge.uG.value = m >= 0 ? gone : 0; gauge.uRound.value = smooth(.8, 4.5, m); gauge.uStraight.value = smooth(8, 10.5, m);
  steps.forEach(l => l.show(smooth(3, 4.5, m) * gone * (1 - .6 * smooth(9, 10, m)))); acrossLabel.show(smooth(9.5, 11, m) * gone);
  // the globe's number: what it is, and under it what the lights standing there really add up to
  holdsNow += ((held && now - heldAt > .5 ? 1 : 0) - holdsNow) * (1 - Math.exp(-dt * 4)); if (held && now - heldAt > .45) holds.say(held); else if (now - heldAt < .45) holdsNow *= Math.exp(-dt * 9);
  holds.show(holdsNow); if (!held || now - heldAt > .45) exact.say(note || (total * FIRST).toFixed(3)); exact.show(gauge.uStraight.value > 0 || k > 0 || act === 'end' ? smooth(7.8, 8.6, m) * .8 : act.startsWith('ask') ? smooth(4, 5, now - since) * .8 : curl ? .8 * (1 - smooth(0, 1, now - curl)) : 0);
  sets[3].far = 1 + smooth(2, 8.5, now - slid); twoTone += ((now - slid > 9.5 ? 1 : 0) - twoTone) * (1 - Math.exp(-dt * 1.5));
    U.uK.value = K / STEP; U.uSurge.value += (surge - U.uSurge.value) * (1 - Math.exp(-dt * 6)); U.uGlow.value.set(0, LAMP, 0); U.uGlowC.value.setRGB(.5, .43, .31);
    sets.forEach((set, i) => set.s.forEach((s, j) => { const o = (i * W + j) * 4, w = set.w(s); tex[o + 2] = w; if (w <= 0) return; const p = arc(s * (set.far || 1), set.K); tex[o] = p[0] * STEP; tex[o + 1] = p[1] * STEP; tex[o + 3] = set.flash + Math.min(j * .02, 1); }));
    lampTex.needsUpdate = true; total = drawRing() + beyond(); hear();
    const ease = 1 - Math.exp(-dt * 2); u.uCall.value += ((lampsCall() ? 1 : 0) - u.uCall.value) * ease; u.uOrb.value += ((orbCalls() ? 1 : 0) - u.uOrb.value) * ease;
  };
  begin();
  const state = () => ({ k, total, held, lamps: lampsCall(), orb: orbCalls() });
  return { pick, touch, grab, hand, key, state, update, group, dispose: () => { dispose(group); [lampTex, ringTex, atlasTex, GU.uPair.value].forEach(t => t.dispose()); }, about: 'A globe on the shore of a round lake, and a lighthouse. Press Enter to touch what is calling.', get act() { return act; } };
}
