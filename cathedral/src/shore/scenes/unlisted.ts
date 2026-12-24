// @ts-nocheck: a drawing, kept as it was when it was approved; what it is given and gives back is typed in kit.ts
/* eslint-disable */
import * as THREE from 'three';
import { ACROSS, COMMON, LINE, dispose, inst, put, quad, strip } from '../glsl';
import type { Kit, Scene } from '../kit';

/**
 * Cantor's diagonal, by hand. Star c of sky r hangs at O + cA + rB. Each sky is a row of lights, lit or dark; yours is made by
 * taking star n of sky n and turning it over, so it differs from sky n at star n, whatever the list. Adding yours to the top
 * and starting again finds another. What is lit is kept in one small texture that every shader reads.
 */
export default function unlisted(kit: Kit): Scene {
  const { V, rnd, smooth, U, bell, tone, wake, at, tell, screen } = kit;
  const N = 48, OWN = N, EYE = 2.2, FAR = 1e6;
  const WIDE = { eye: V(0, EYE, 0), pitch: .15, O: V(5.1, 2.75, 9.2), A: V(-1.02, 0, .2), B: V(0, .66, .5), D: V(0, -1.5, -.7), dome: 1 };
  const TALL = { eye: V(0, EYE, 0), pitch: .13, O: V(2.35, 2.9, 9.2), A: V(-.80, 0, .12), B: V(0, .80, .5), D: V(0, -1.7, -.6), dome: .42 };
  kit.stand(WIDE, TALL, 3.6);
  const group = new THREE.Group(), add = (g, order, uniforms, m) => put(group, new THREE.Mesh(g, kit.make({ uniforms, ...m })), order);
  const data = new Float32Array(N * (N + 1) * 4), stateTex = new THREE.DataTexture(data, N, N + 1, THREE.RGBAFormat, THREE.FloatType); // lit, born, flash, hue
  const cell = (r, c) => (r * N + c) * 4;
  const u = {
    uS: { value: stateTex }, uO: { value: V(0, 0, 0) }, uA: { value: V(0, 0, 0) }, uB: { value: V(0, 0, 0) }, uD: { value: V(0, 0, 0) }, uDome: { value: 1 },
    uRise: { value: new THREE.Vector2(1, 0) },   // how far sky 1, and yours, are up in the night instead of in their row
    uShift: { value: 0 },                        // your sky going on the list: everyone moves up one
    uCall: { value: V(-1, -1, 0) }, uRow: { value: new THREE.Vector2(-1, 0) }, uMarks: { value: 0 }, uDiag: { value: 0 }, uList: { value: 1 }, uOwnCall: { value: 0 },
  };
  const HEADER = COMMON + /* glsl */ `
uniform sampler2D uS; uniform float uDome,uShift,uMarks,uDiag,uList,uOwnCall; uniform vec2 uRise,uRow; uniform vec3 uO,uA,uB,uD,uCall;
float ez(float t){t=clamp(t,0.,1.);return t*t*(3.-2.*t);}

vec4 st(float r,float c){return texelFetch(uS,ivec2(int(c+.5),int(r+.5)),0);}
// a winding path of ${N} stars across the real sky
vec3 night(float c){float row=floor(c/8.),k=mod(c,8.);k=mod(row,2.)<.5?k:7.-k;float az=(k-3.5)*.155+.11*(h1(c+3.)-.5),el=(.66-row*.095+.09*(h1(c+9.)-.5))*(uDome>.7?.78:1.);az*=uDome;
 return vec3(-sin(az)*cos(el),sin(el),cos(az)*cos(el))*24.+vec3(0.,${EYE},0.);}
vec3 rowAt(float r,float c){float T=uT*uCalm;return uO+c*uA+r*uB+vec3(0.,.035*sin(c*.8+T*.6+r*1.7),0.);}
vec3 place(float r,float c){float T=uT*uCalm;vec3 p;
 if(r<${N}.-.5){p=rowAt(r+uShift,c);if(r<.5&&uRise.x>0.){float e=ez(uRise.x*1.6-c*.0125);p=mix(p,night(c),e)+vec3(0.,sin(3.1416*e)*1.5,0.);}}
 else{vec3 own=uO+c*uA+uD+vec3(0.,.04*sin(c*.7+T*.7),0.);p=own;
  float b=st(r,c).y;float t=ez((uT-b)/1.5);vec3 from=rowAt(c,c);p=mix(from,own,t)+vec3(0.,0.,-1.2)*sin(3.1416*t); // each of your stars comes down from the diagonal
  p=mix(p,rowAt(0.,c),ez(uShift*1.5-c*.012));if(uRise.y>0.){float e=ez(uRise.y*1.6-c*.0125);p=mix(p,night(c),e)+vec3(0.,sin(3.1416*e)*1.5,0.);}}
 return p;}
vec3 hue(float h){return h<-.5?vec3(1.,.74,.36):.62+.38*cos(6.2832*(h*.137+vec3(.62,.42,.22)));}
float far(float r,float c){return exp(-r*.085)*exp(-max(c-3.,0.)*.05);}
float weight(float r,float c){float own=step(${N}.-.5,r);float w=own>.5?1.35*exp(-max(c-6.,0.)*.04):far(r,c)*uList;
 float here=1.-smoothstep(.4,.6,abs(r-c));if(own<.5){w*=1.-uDiag*.62*(1.-here);w*=1.-uRow.y*.72*(1.-(1.-smoothstep(.4,.6,abs(r-uRow.x))));}
 float up=own>.5?uRise.y:(r<.5?uRise.x:0.);return mix(w,1.25,up);}
`;
/* ---------- the string each sky hangs on ---------- */
{
  const g = strip(3), a = []; for (const m of [-1, 1]) for (let r = 0; r <= N; r++) for (let c = 0; c < N - 1; c++) if (m > 0 || r === OWN || r < 3) a.push(r, c, m); inst(g, 'a', a, 3); g.instanceCount = a.length / 3;
  add(g, 8, u, {
    vertexShader: HEADER + LINE + `attribute vec3 a;varying vec3 vC;varying float vE;vec3 m(vec3 p){if(a.z<0.){p.x+=.05*sin(p.y*7.+uT*uCalm*1.3);p.y=-p.y;}return p;}
    void main(){vec4 s=st(a.x,a.y),n=st(a.x,a.y+1.);float born=max(s.y,n.y);if(uT<born){gl_Position=vec4(2.,2.,2.,1.);return;}
     vec3 A=m(place(a.x,a.y)),B=m(place(a.x,a.y+1.));float th;ribbon(A,B,position.x,position.y,.008,gl_Position,th);vE=position.y;
     float grown=a.x>${N}.-.5?ez((uT-born-1.2)*1.2):ez((uT-born)*.8);vC=mix(hue(s.w),vec3(.7,.8,1.),.35)*weight(a.x,a.y+position.x)*th*.20*grown*(a.z<0.?.25:1.);}`,
    fragmentShader: COMMON + ACROSS + `varying vec3 vC;varying float vE;void main(){gl_FragColor=paint(vC*across(vE));}` });
}
/* ---------- the stars: a lit one burns, a dark one is only a thin ring where a light could be ---------- */
{
  const g = quad(), a = []; for (const m of [-1, 1]) for (let r = 0; r <= N; r++) for (let c = 0; c < N; c++) if (m > 0 || r === OWN || r < 3) a.push(r, c, m); inst(g, 'a', a, 3); g.instanceCount = a.length / 3;
  add(g, 8, u, {
    vertexShader: HEADER + `attribute vec3 a;varying vec2 u;varying vec3 vC;varying float vL,vF,vK,vG,vP,vO;void main(){vec4 s=st(a.x,a.y);if(uT<s.y){gl_Position=vec4(2.,2.,2.,1.);return;}
     float own=step(${N}.-.5,a.x),T=uT*uCalm;vec3 p=place(a.x,a.y);if(a.z<0.){p.x+=.05*sin(p.y*7.+T*1.3);p.y=-p.y;}
     vec4 q=viewMatrix*vec4(p,1.);float d=-q.z;float t=uT-s.y;
     vL=own>.5?mix(1.-s.x,s.x,smoothstep(.55,.95,t)):s.x;                    // yours leaves as it was there, and turns over on the way
     vF=exp(-max(uT-s.z,0.)*1.1)*step(s.z,uT);
     float dia=(1.-own)*(1.-smoothstep(.4,.6,abs(a.x-a.y)));vG=dia*step(a.y+.5,uMarks);
     vK=(1.-own)*uCall.z*(1.-step(.5,abs(a.x-uCall.x)+abs(a.y-uCall.y))); vO=own*uOwnCall;
     float up=own>.5?uRise.y:(a.x<.5?uRise.x:0.);float size=.62*mix(1.,2.1,up);u=position.xy*(a.z<0.?vec2(1.,1.):vec2(1.));q.xy+=position.xy*size*uW*(a.z<0.?vec2(.8,1.7):vec2(1.));gl_Position=projectionMatrix*q;vP=size*uW*projectionMatrix[1][1]*uRes.y*.5/d;
     float grown=own>.5?ez(t*3.):ez(t*1.2);float tw=.88+.12*sin(T*(1.+h1(a.x*7.+a.y))+a.y*5.+a.x*3.);
     vC=mix(hue(s.w),vec3(1.),.12)*weight(a.x,a.y)*grown*tw*(1.+1.5*vF)*(a.z<0.?.22*(1.-.75*up):1.);}`,
    fragmentShader: HEADER + `varying vec2 u;varying vec3 vC;varying float vL,vF,vK,vG,vP,vO;void main(){float r=length(u),f=max(1.-r,0.);float soft=1.6/vP;
     float ray=exp(-abs(u.x)*60.)*exp(-abs(u.y)*8.)+exp(-abs(u.y)*60.)*exp(-abs(u.x)*8.);
     vec3 lit=mix(vC,vec3(max(vC.r,max(vC.g,vC.b))),exp(-r*r*160.)*.8)*(3.*exp(-r*r*150.)+.34*exp(-r*r*20.)*f+.34*ray*f);
     vec3 dark=vC*vec3(.6,.75,1.)*.42*smoothstep(.026+soft,.012,abs(r-.17));
     vec3 c=mix(dark,lit,vL)*(1.+vO*(.25+.35*sin(uT*2.2)));
     c+=vC*vG*.5*smoothstep(.02+soft,.006,abs(r-.34));                       // the diagonal, once you have been there
     float pulse=.5+.5*sin(uT*2.6);c+=vec3(1.,.93,.78)*vK*(smoothstep(.03+soft,.008,abs(r-.36-.14*pulse))*(.9-.5*pulse)+.14*f*f);
     gl_FragColor=paint(c);}` });
}
/* ---------- where two skies disagree: a thread down from one to the other ---------- */
const LU = { ...u, uP: { value: V(0, 0, 0) }, uQ: { value: V(0, 0, 0) }, uLink: { value: 0 } };
{ const g = strip(1); inst(g, 'one', [0], 1); g.instanceCount = 1;
  add(g, 9, LU, {
    vertexShader: HEADER + LINE + `uniform vec3 uP,uQ;varying float vE,vT,vH;void main(){ribbon(uP,uQ,position.x,position.y,.03,gl_Position,vH);vE=position.y;vT=position.x;}`,
    fragmentShader: COMMON + ACROSS + `uniform float uLink;varying float vE,vT,vH;void main(){float e=smoothstep(0.,.05,uLink*1.1-vT)*(.6+.8*pow(.5+.5*sin(vT*14.-uT*4.),4.))*min(uLink*2.,1.);gl_FragColor=paint(vec3(1.,.86,.6)*e*vH*across(vE)*smoothstep(0.,.06,vT)*smoothstep(1.,.94,vT));}` }); }

  const at3 = (r, c) => { const l = kit.lay, p = l.O.clone().addScaledVector(l.A, c); return r === OWN ? p.add(l.D) : p.addScaledVector(l.B, r); };
  const labels = [], label = (text, where, show, cls = '') => { const l = kit.label('', cls ? 17 : 16); l.html = String(text); l.rate = 3; labels.push(() => { l.p.copy(where()); l.show = show(); }); };
for (let r = 0; r < 7; r++) label('sky ' + (r + 1), () => at3(r, kit.tall ? -.78 : -.72), () => (listed > r ? .85 * Math.exp(-r * .1) * u.uList.value : 0) * (u.uShift.value > 0 ? 0 : 1));
label('yours', () => at3(OWN, kit.tall ? -.78 : -.72), () => (u.uMarks.value > 0 && u.uRise.value.y === 0 && u.uShift.value === 0 ? .95 : 0), 'own');
for (let c = 0; c < 7; c++) label(c ? c + 1 : 'star 1', () => at3(OWN, c).add(V(0, -.42, 0)), () => (u.uMarks.value > c && u.uRise.value.y === 0 && u.uShift.value === 0 ? .7 : 0), 'own');


const NOTE = [1, 9 / 8, 5 / 4, 3 / 2, 5 / 3]; const sing = (c, lit, v = 1) => { const f = 220 * NOTE[c % 5] * 2 ** Math.min(Math.floor(c / 5), 3); if (lit) bell(f, .55 * v); else tone(f / 2, 0, .12 * v, 1.6, 0, .02); };

/* ---------- the story ---------- */
let act = 'open', listed = 0, done = 0, round = 1, run = null, fold = null, going = null, rising = null, checked = 0, linkAt = -FAR, ready = 0, lastRow = -1, hues = N;


const lit = (r, c) => data[cell(r, c)] > .5;
const clearOwn = () => { for (let c = 0; c < N; c++) data.set([0, FAR, -FAR, -1], cell(OWN, c)); };
for (let r = 0; r < N; r++) for (let c = 0; c < N; c++) data.set([rnd() < .5 ? 1 : 0, FAR, -FAR, r], cell(r, c)); clearOwn();
// the first sky is a real one overhead; its stars come down into a row, and then the others hang above it
for (let c = 0; c < N; c++) data[cell(0, c) + 1] = .8 + c * .05;
at(1, () => tell('Here is a night sky. Every star is either lit or dark.', 6));
at(7.5, () => { fold = kit.now; bell(220, .6); tell('Hang its stars on a string: star 1, star 2, star 3, and on without end.', 7); });
at(12.5, () => { listed = 1; });
at(15, () => { tell('Now a second sky, a third… a list that never stops.', 7); for (let r = 1; r < N; r++) { const t = kit.now + 3.6 * Math.log2(r + 1) * .42; if (r < 9) at(t - kit.now, () => { listed = r + 1; tone(220 * NOTE[r % 5], 0, .1, 2.5); }); for (let c = 0; c < N; c++) data[cell(r, c) + 1] = t + c * .035; } });
at(23, () => tell('You are told that every possible sky is somewhere on it. Is that true?', 7));
at(30.5, () => { act = 'diagonal'; tell('Touch star 1 of sky 1.', 40); });

const SAID = [
  'Your own sky begins. Its star 1 is the opposite, so yours is not sky 1.',
  'Star 2 is the opposite of sky 2’s. So yours is not sky 2 either.',
  'Nor sky 3. Run your hand along.',
];
const take = c => { const v = lit(c, c); data[cell(c, c) + 2] = kit.now; data.set([v ? 0 : 1, kit.now, kit.now + 1.3, -1], cell(OWN, c)); done = c + 1; u.uMarks.value = done; sing(c, v, .8); if (c < 12) at(1.2, () => sing(c, !v)); ready = kit.now + (c < 2 ? 1.3 : .12); };
const diagonal = () => { // touch the one that calls
  const c = done; take(c); if (round === 1) { if (SAID[c]) tell(SAID[c], c === 2 ? 9 : 8); if (c === 5) sweep(); } else sweep();
};
const sweep = () => { act = 'sweeping'; run = { t0: kit.now, c0: done }; tell(round === 1 ? 'And on, along the whole list.' : 'Once more, along the whole list.', 5); };
const swept = () => {
  run = null;
  if (round === 1) { at(1.8, () => { act = 'check'; tell('Your sky is finished. Is it anywhere on the list? Touch any sky to compare.', 40); }); return; }
  if (round === 2) { at(1.6, () => tell('Another sky, and it is not on the new list either.', 7)); at(9, finish); return; }
  at(1.6, () => { act = 'end'; tell('Missing again. It always will be.', 9); });
};
const compare = r => {
  checked++; lastRow = r; linkAt = kit.now; u.uRow.value.x = r; LU.uP.value.copy(at3(r, r)); LU.uQ.value.copy(at3(OWN, r)); data[cell(r, r) + 2] = kit.now; data[cell(OWN, r) + 2] = kit.now + .4; sing(r, lit(r, r)); at(.45, () => sing(r, lit(OWN, r)));
  tell(checked === 1 ? `Not sky ${r + 1}. They disagree at star ${r + 1}, because you made it so.` : `Not sky ${r + 1}: they disagree at star ${r + 1}.`, 7);
  if (checked === 1) at(7.5, () => { if (act === 'check') tell('Try another. Or touch your own sky, and put it on the list.', 40); });
  else if (checked === 3) at(7.2, () => { if (act === 'check') tell('Sky n always disagrees at star n. Touch your own sky, and put it on the list.', 40); });
};
const enlist = () => {
  act = 'enlisting'; linkAt = -FAR; going = kit.now; rising = null; bell(220, .7); bell(330, .4); bell(440, .3); kit.cues = [];
  tell(round === 1 ? 'Now yours is sky 1, and the others all move up one. Is the list complete at last?' : 'On the list it goes.', 8);
};
const enlisted = () => {
  going = null; for (let r = N - 1; r > 0; r--) data.copyWithin(cell(r, 0), cell(r - 1, 0), cell(r, 0));
  data.copyWithin(cell(0, 0), cell(OWN, 0), cell(OWN + 1, 0)); hues++; for (let c = 0; c < N; c++) { const o = cell(0, c); data[o + 1] = kit.now - 20; data[o + 2] = -FAR; data[o + 3] = hues; }
  clearOwn(); u.uShift.value = 0; u.uRise.value.y = 0; done = 0; u.uMarks.value = 0; round++; at(round === 2 ? 3.5 : .6, () => { act = 'diagonal'; tell('Touch star 1 of sky 1.', 40); });
};
const finish = () => {
  act = 'rising'; rising = kit.now; bell(220); bell(277.2, .5); bell(330, .5);
  tell('Whatever list you are given, this finds a sky it has missed.', 8);
  at(8.6, () => tell('So the skies can never be listed, not even by a list without end.', 8));
  at(17.2, () => { bell(440, .5); tell('There are more of them than 1, 2, 3, … can ever count. A bigger infinity.', 11); }); at(20, () => { act = 'end'; }); at(29, () => { if (act === 'end') tell('Touch your sky to put this one on the list too, if you like.', 14); });
};
const calls = () => (act === 'diagonal' && kit.now > ready && !going ? { r: done, c: done } : null);
const ownCalls = () => (act === 'check' && checked > 0 && kit.now - linkAt > 3) || act === 'end';
const touch = w => {
  wake(); if (!w) return false;
  if (w === 'star' && calls()) { diagonal(); return true; }
  if (w === 'own' && ownCalls()) { enlist(); return true; }
  if (w.startsWith('row') && act === 'check') { compare(+w.slice(3)); return true; }
  return false;
};

const nearRow = (r, x, y) => { let best = FAR; for (let c = 0; c < 14; c++) { const [ax, ay] = screen(at3(r, c)), [bx, by] = screen(at3(r, c + 1)), L = (bx - ax) ** 2 + (by - ay) ** 2, t = Math.max(0, Math.min(1, ((x - ax) * (bx - ax) + (y - ay) * (by - ay)) / L)); best = Math.min(best, Math.hypot(ax + t * (bx - ax) - x, ay + t * (by - ay) - y)); } return best; };
const pick = (x, y, reach) => {
  const k = calls(); if (k) { const [sx, sy] = screen(at3(k.r, k.c)); if (Math.hypot(sx - x, sy - y) < reach) return 'star'; }
  if (ownCalls() && (act === 'end' && u.uRise.value.y > .5 ? y < kit.H * .75 : nearRow(OWN, x, y) < reach)) return 'own';
  if (act === 'check') { let row, best = reach; for (let r = 0; r < 14; r++) { const d = nearRow(r, x, y); if (d < best) { best = d; row = r; } } if (row !== undefined) return 'row' + row; }
  return null;
};

  const grab = (x, y, reach) => pick(x, y, reach) === 'star';
  const hand = (x, y) => { const w = pick(x, y, 40); if (w === 'star') touch(w); }; // running your hand along the diagonal
  const key = q => { if (q !== 'Enter' && q !== ' ') return false; touch(calls() ? 'star' : ownCalls() && (act === 'end' || checked > 2) ? 'own' : 'row' + (lastRow + 1) % 7); return true; };
  const update = dt => {
    const l = kit.lay, now = kit.now; u.uO.value.copy(l.O); u.uA.value.copy(l.A); u.uB.value.copy(l.B); u.uD.value.copy(l.D); u.uDome.value = l.dome;
    if (fold !== null) u.uRise.value.x = 1 - Math.min(1, (now - fold) / 4.5);
    if (run) { const want = Math.min(N, run.c0 + Math.floor(3 * (Math.exp((now - run.t0) * .55) - 1))); while (done < want) take(done); if (done >= N) swept(); }
    if (going !== null) { u.uShift.value = Math.min(1, (now - going) / 3.4); if (u.uRise.value.y > 0) u.uRise.value.y = Math.max(0, u.uRise.value.y - dt / 2.4); if (now - going > 3.5) enlisted(); }
    if (rising !== null) u.uRise.value.y = Math.max(0, Math.min(1, (now - rising - .5) / 5));
    const ease = (o, k, want, rate = 3) => { o[k] += (want - o[k]) * (1 - Math.exp(-dt * rate)); };
    const k = calls(); if (k) u.uCall.value.set(k.r, k.c, u.uCall.value.z); ease(u.uCall.value, 'z', k ? 1 : 0, k ? 3 : 14);
    ease(u.uDiag, 'value', act === 'diagonal' || act === 'sweeping' ? 1 : 0, 2); ease(u.uList, 'value', act === 'rising' || act === 'end' && rising !== null ? .16 : 1, 1.2); ease(u.uOwnCall, 'value', ownCalls() ? 1 : 0); ease(U.uFin, 'value', rising !== null ? 1 : .3, .7);
    const link = now - linkAt; ease(u.uRow.value, 'y', link >= 0 && link < 6 ? 1 : 0, 4); LU.uLink.value = link < 0 || link > 6.5 ? 0 : smooth(.1, .8, link) * (1 - smooth(5.5, 6.5, link));
    labels.forEach(f => f()); stateTex.needsUpdate = true;
  };
  const state = () => ({ done, round, checked, calls: calls(), own: ownCalls(), rise: u.uRise.value.y, spot: calls() && screen(at3(done, done)) });
  return { pick, touch, grab, hand, key, state, update, group, dispose: () => { dispose(group); stateTex.dispose(); }, about: 'A list of skies of stars, each lit or dark. Press Enter to touch the star that is calling.', get act() { return act; } };
}
