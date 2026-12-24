"""The ground the scenes share; page() writes one self-contained html file."""
import pathlib
P=str(pathlib.Path(__file__).resolve().parent.parent)+'/'
s=open(P+'shore.html').read()
i=lambda a,b:s[s.index(a):s.index(b,s.index(a))]
head=i('<link rel="stylesheet"','<style>'); wisp=i("body.mouse canvas","#say{position"); imports=i("import * as THREE","const EVERY")
sky=i("const SKY = ","const add = ").replace("float m=smoothstep(.3,.95,f)","float m=smoothstep(-.01,.11,d.y)*smoothstep(.3,.95,f)"); helpers=i("const add = ","/* ---------- sky and water"); dome=i("put(new THREE.SphereGeometry(5000","put(new THREE.CircleGeometry").rstrip()
line=i("const LINE = ","/* ---------- the roots"); grade=i("const grade = new ShaderPass","let ratio ="); sound=i("/* ---------- sound","/* ---------- the story")
def page(file,title,desc,aria,comment,setup,scene,css=''):
    html='''<!DOCTYPE html>
<!-- THROWAWAY SPIKE. '''+comment+''' -->
<html lang="en">
<head>
<meta charset="utf-8">
<title>'''+title+'''</title>
<meta name="description" content="'''+desc+'''">
<meta name="viewport" content="width=device-width, initial-scale=1">
'''+head+'''<style>
html,body{height:100%;margin:0;background:#02040d;color:#dfe8ff;color-scheme:dark;overflow:hidden}
body{font:300 21px/1.4 "Cormorant Garamond",Georgia,serif}
canvas{position:fixed;inset:0;width:100%;height:100%;display:block;touch-action:none;outline:none}
'''+wisp+'''#say{position:fixed;left:16px;right:16px;bottom:max(16px,4vh);text-align:center;pointer-events:none;opacity:1;transition:opacity 1.6s;text-shadow:0 0 18px #02040d,0 0 6px #02040d;font-variant-numeric:lining-nums}
#say.gone{opacity:0}
#say b{font:300 .92em Marcellus,Georgia,serif;white-space:nowrap}
#say::after{content:'draft';display:block;color:#a8955c;font:600 11px/1.5 ui-monospace,Menlo,monospace;letter-spacing:.08em;text-transform:uppercase}
.label{position:fixed;left:0;top:0;pointer-events:none;white-space:nowrap;opacity:0;color:#fff3dc;font:400 17px/1 Marcellus,Georgia,serif;text-align:center;text-shadow:0 0 .4em #ffc98066,0 0 8px #02040d,0 0 3px #02040d}
.label sup{font-size:.62em;vertical-align:baseline;position:relative;top:-.55em;line-height:0}
'''+css+'''</style>
</head>
<body>
<canvas id="c" tabindex="0" aria-label="'''+aria+'''"></canvas>
<div id="wisp"></div>
<div id="say" class="gone" aria-live="polite"></div>
<script type="module">
'''+imports+'''
/* ---------- you stand on the bank facing +z; right is -x ---------- */
const calm = matchMedia('(prefers-reduced-motion: reduce)').matches, phone = matchMedia('(pointer: coarse)').matches;
const V = (x, y, z) => new THREE.Vector3(x, y, z);
let seed = 20;
const rnd = () => { seed = (seed + 0x6D2B79F5) | 0; let t = Math.imul(seed ^ (seed >>> 15), 1 | seed); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
const smooth = (a, b, x) => { const t = Math.max(0, Math.min(1, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
const mix = (a, b, t) => a + (b - a) * t;
'''+setup+'''
const U = { uT: { value: 0 }, uFin: { value: .3 }, uCalm: { value: calm ? 0 : 1 }, uRes: { value: new THREE.Vector2(1, 1) }, uLand: { value: Array.from({ length: 4 }, () => V(0, 0, -99)) }, uGlow: { value: V(0, 0, 0) }, uGlowC: { value: new THREE.Color(0, 0, 0) } };
const COMMON = /* glsl */`
precision highp float; uniform float uT,uFin,uCalm; uniform vec2 uRes; uniform vec3 uLand[4],uGlow,uGlowC;
float bank(vec2 p){return p.y-(${BANK.toFixed(2)}+.45*sin(p.x*.38)+.22*sin(p.x*.93+1.3)+.012*p.x*p.x);}
// metres of water between here and the nearest land
float shore(vec2 p){float d=bank(p);for(int i=0;i<4;i++){vec2 o=p-uLand[i].xy;float a=atan(o.y,o.x);d=min(d,length(o)-uLand[i].z*(1.+.07*sin(a*3.+float(i)*2.)+.04*sin(a*7.+float(i))));}return d;}
`;
'''+sky+helpers+line+dome+'''
put(new THREE.CircleGeometry(4000, 96).rotateX(-Math.PI / 2), new THREE.ShaderMaterial({
  uniforms: U, depthWrite: false, depthTest: false, defines: { OCT: 3 },
  vertexShader: `varying vec3 w;void main(){w=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
  fragmentShader: COMMON + SKY + `varying vec3 w;
  void main(){vec3 v=normalize(w-cameraPosition);float dist=length(w-cameraPosition);float T=uT*uCalm;vec2 q=w.xz;
   float sd=shore(q);float px=max(dist*2./uRes.y/max(-v.y,.02)*.5,.004);
   vec2 g=vec2(ns(vec3(q*1.1,T*.22))-.5,ns(vec3(q*1.1+31.,T*.22))-.5)*.05+vec2(ns(vec3(q*4.,T*.5))-.5,ns(vec3(q*4.+9.,T*.5))-.5)*.022;g*=exp(-dist*.02);
   vec3 n=normalize(vec3(g.x,1.,g.y));vec3 r=reflect(v,n);r.y=abs(r.y);float fr=.2+.8*pow(1.-max(dot(-v,n),0.),3.);
   vec2 o=q-uGlow.xz;vec3 lit=uGlowC/(1.+dot(o,o)*.35);
   vec3 water=vec3(.0015,.004,.012)+sky(normalize(r))*fr*.95+lit*.05*(.4+2.*pow(ns(vec3(q*4.,T*.8)),3.));vec3 land=vec3(.0014,.0045,.012)*(.4+1.2*ns(vec3(q*.35,1.)))+lit*.03;
   vec3 c=mix(land,water,smoothstep(-px,px,sd));c=mix(c,sky(normalize(vec3(v.x,.001,v.z))),1.-exp(-dist*dist*.00006));
   float wide=max(.035,px*1.1);c+=vec3(.36,.62,1.)*(exp(-sd*sd/(wide*wide))*.4*min(.035/px*2.,1.)+step(0.,sd)*exp(-max(sd,0.)*2.6)*pow(ns(vec3(q*5.,T*.7)),3.)*.14)*exp(-dist*.01);
   gl_FragColor=vec4(c,1.);}`,
}), 1);

/* ---------- threads and lights, drawn afresh each frame: line(a, b, colour...), dot(p, colour...) ---------- */
const MAXL = 7000, MAXD = 1400, la = new Float32Array(MAXL * 4), lb = new Float32Array(MAXL * 4), lc = new Float32Array(MAXL * 3), ld = new Float32Array(MAXL * 3), da = new Float32Array(MAXD * 4), dc = new Float32Array(MAXD * 4);
let nl = 0, nd = 0; const lines = strip(1), dots = quad();
const dyn = (g, n, a, k) => { const t = new THREE.InstancedBufferAttribute(a, k); t.setUsage(THREE.DynamicDrawUsage); g.setAttribute(n, t); return t; };
const LA = [dyn(lines, 'a', la, 4), dyn(lines, 'b', lb, 4), dyn(lines, 'ca', lc, 3), dyn(lines, 'cb', ld, 3)], DA = [dyn(dots, 'a', da, 4), dyn(dots, 'k', dc, 4)];
const line = (a, b, c, e = 1, w = .02, c2 = c, e2 = e, mirror = 1) => { if (nl >= MAXL || (e < .003 && e2 < .003)) return; const i = nl++; la.set([a.x, a.y, a.z, w], i * 4); lb.set([b.x, b.y, b.z, mirror], i * 4); lc.set([c.r * e, c.g * e, c.b * e], i * 3); ld.set([c2.r * e2, c2.g * e2, c2.b * e2], i * 3); };
const dot = (p, c, e = 1, size = 1, kind = 0) => { if (nd >= MAXD || e < .003) return; const i = nd++; da.set([p.x, p.y, p.z, size], i * 4); dc.set([c.r * e, c.g * e, c.b * e, kind], i * 4); }; // kind 0 a light, 1 a thin ring, 2 a soft haze
for (const MIRROR of [1, 0]) {
  put(lines, new THREE.ShaderMaterial({ ...add, uniforms: U, side: THREE.DoubleSide, defines: { MIRROR },
    vertexShader: COMMON + LINE + `attribute vec4 a,b;attribute vec3 ca,cb;varying vec3 vC,vW;varying float vE;vec3 m(vec3 p){
     #if MIRROR
      p.x+=.05*sin(p.y*6.+uT*uCalm*1.3+p.z)*min(p.y,1.);p.y=-p.y;
     #endif
     return p;}
     void main(){vec3 A=m(a.xyz),B=m(b.xyz);float th;ribbon(A,B,position.x,position.y,a.w,gl_Position,th);vE=position.y;vW=mix(A,B,position.x);vC=mix(ca,cb,position.x)*th;
     #if MIRROR
      vC*=.5*b.w*exp(vW.y*.16);
     #endif
     }`,
    fragmentShader: COMMON + `varying vec3 vC,vW;varying float vE;void main(){vec3 c=vC*max(1.-vE*vE,0.);
     #if MIRROR
      vec3 h=mix(cameraPosition,vW,cameraPosition.y/max(cameraPosition.y-vW.y,1e-3));c*=smoothstep(-.05,.05,shore(h.xz));
     #endif
     gl_FragColor=vec4(c,1.);}` }), MIRROR ? 2 : 8);
  put(dots, new THREE.ShaderMaterial({ ...add, uniforms: U, side: THREE.DoubleSide, defines: { MIRROR },
    vertexShader: COMMON + `attribute vec4 a,k;varying vec2 u;varying vec3 vC,vW;varying float vK,vP;void main(){u=position.xy;vK=k.w;vec3 p=a.xyz;vec2 z=vec2(1.);
     #if MIRROR
      p.x+=.05*sin(p.y*6.+uT*uCalm*1.3+p.z)*min(p.y,1.);p.y=-p.y;z=vec2(.8,1.7);
     #endif
     vec4 q=viewMatrix*vec4(p,1.);float d=max(-q.z,.1);q.xy+=u*a.w*z;gl_Position=projectionMatrix*q;vW=p+vec3(0.,u.y*a.w*z.y,0.);vP=a.w*projectionMatrix[1][1]*uRes.y*.5/d;vC=k.rgb;
     #if MIRROR
      vC*=.4*exp(p.y*.16);vW.y=min(vW.y,-.02);
     #endif
     }`,
    fragmentShader: COMMON + `varying vec2 u;varying vec3 vC,vW;varying float vK,vP;void main(){float r=length(u),f=max(1.-r,0.);
     float ray=exp(-abs(u.x)*60.)*exp(-abs(u.y)*8.)+exp(-abs(u.y)*60.)*exp(-abs(u.x)*8.);float M=max(vC.r,max(vC.g,vC.b));
     vec3 c=vK<.5?mix(vC,vec3(M),exp(-r*r*160.)*.8)*(3.*exp(-r*r*150.)+.34*exp(-r*r*20.)*f+.34*ray*f):vK<1.5?vC*smoothstep(.05+2./vP,.0,abs(r-.86)):vC*f*f*(1.+f);
     #if MIRROR
      vec3 h=mix(cameraPosition,vW,cameraPosition.y/max(cameraPosition.y-vW.y,1e-3));c*=smoothstep(-.05,.05,shore(h.xz));
     #endif
     gl_FragColor=vec4(c,1.);}` }), MIRROR ? 3 : 9);
}
// sparks: thrown off, drifting, gone
const sparks = []; const spark = (p, c, v = .3, life = 1.6) => { if (sparks.length < 420) sparks.push({ p: p.clone(), v: V(rnd() - .5, rnd() - .4, rnd() - .5).multiplyScalar(v * 2), c, t: 0, life: life * (.5 + rnd()) }); };

/* ---------- grass on the land, and fireflies ---------- */
{
  const g = new THREE.InstancedBufferGeometry(), a = GRASS(phone ? .55 : 1), n = a.length / 4;
  g.setAttribute('position', new THREE.Float32BufferAttribute([-1, 0, 0, 1, 0, 0, -.7, .45, 0, .7, .45, 0, 0, 1, 0], 3)); g.setIndex([0, 1, 2, 1, 3, 2, 2, 3, 4]);
  inst(g, 'a', a, 4); g.instanceCount = n;
  put(g, new THREE.ShaderMaterial({ ...add, side: THREE.DoubleSide, uniforms: U,
    vertexShader: COMMON + `attribute vec4 a;varying vec3 vC;void main(){vec2 p=a.xy;float sd=-shore(p),T=uT*uCalm,h=(.2+.42*a.z*a.z)*smoothstep(.02,.5,sd),t=position.y;float wind=sin(p.x*.5+T*.9)*.5+sin(p.y*.8-T*.7+a.w*3.)*.5;vec2 lean=vec2(cos(a.w*6.28),sin(a.w*6.28))*.35+vec2(.3,.1)*wind;
     vec4 q=viewMatrix*vec4(p.x+lean.x*h*t*t,h*t,p.y+lean.y*h*t*t,1.);float d=-q.z,wide=max(.016,d*1.5/uRes.y/projectionMatrix[1][1]);q.x+=position.x*wide*.5;gl_Position=projectionMatrix*q;vec2 o=p-uGlow.xz;
     vC=(mix(vec3(.02,.10,.30),vec3(.02,.24,.27),a.w)*(.35+.5*(.5+.5*wind))+uGlowC*.25/(1.+dot(o,o)*.5)+vec3(.25,.7,1.)*pow(.5+.5*sin(T*(.4+a.z)+a.w*40.),8.)*.5*step(.75,a.w))*(.12*t+.88*t*t*t)*max(min(.016/wide,1.),.3)*smoothstep(.8,2.2,d);if(h<.002||d<.3)gl_Position=vec4(2.,2.,2.,1.);}`,
    fragmentShader: `varying vec3 vC;void main(){gl_FragColor=vec4(vC,1.);}` }), 6);
  const p = []; for (let i = 0; i < 700; i++) p.push((rnd() - .5) * 40, .1 + 3 * rnd() * rnd(), 2 + 30 * rnd()); const f = new THREE.BufferGeometry(); f.setAttribute('position', new THREE.Float32BufferAttribute(p, 3));
  put(f, new THREE.ShaderMaterial({ ...add, uniforms: U,
    vertexShader: COMMON + `varying float e;void main(){vec3 p=position;float T=uT*uCalm;p+=.6*vec3(sin(T*.13+p.y*2.),.4*sin(T*.17+p.x),cos(T*.11+p.y*1.7));vec4 q=viewMatrix*vec4(p,1.);gl_Position=projectionMatrix*q;float s=.012*projectionMatrix[1][1]*uRes.y*.5/max(-q.z,.4);gl_PointSize=clamp(s*2.4,1.5,8.);e=min(s*2./1.5,1.)*(.05+.2*pow(.5+.5*sin(T*.9+p.x*9.),4.))*smoothstep(0.,5.,uT)*smoothstep(2.,5.,-q.z);}`,
    fragmentShader: `varying float e;void main(){vec2 u=gl_PointCoord*2.-1.;gl_FragColor=vec4(vec3(.62,.78,1.)*e*max(exp(-dot(u,u)*4.)-.02,0.),1.);}` }), 7, THREE.Points);
}

/* ---------- camera and picture ---------- */
const $ = id => document.getElementById(id), canvas = $('c');
let renderer;
try { renderer = new THREE.WebGLRenderer({ canvas, antialias: false, powerPreference: 'high-performance' }); }
catch { $('say').textContent = 'This scene needs WebGL, and this browser has it switched off.'; $('say').classList.remove('gone'); throw new Error('no WebGL'); }
const cam = new THREE.PerspectiveCamera(50, 1, .05, 9000);
let now = 0, tall = false, lay = WIDE, yaw = 0, pitch = 0, yawT = 0, pitchT = 0;
const target = new THREE.WebGLRenderTarget(4, 4, { type: THREE.HalfFloatType, samples: phone ? 2 : 4 });
const composer = new EffectComposer(renderer, target);
composer.addPass(new RenderPass(scene, cam));
composer.addPass(new UnrealBloomPass(new THREE.Vector2(4, 4), .55, .7, .34));
'''+grade+'''let ratio = Math.min(devicePixelRatio || 1, 1.75);
const resize = () => {
  const w = innerWidth, h = innerHeight; tall = w < h; lay = tall ? TALL : WIDE; cam.aspect = w / h; cam.fov = tall ? 74 : 50; cam.updateProjectionMatrix(); cam.position.copy(lay.eye); if (now < 1) pitch = pitchT = lay.pitch;
  renderer.setPixelRatio(ratio); renderer.setSize(w, h, false); composer.setPixelRatio(ratio); composer.setSize(w, h); U.uRes.value.set(w * ratio, h * ratio);
};
addEventListener('resize', resize); resize();
const screen = p => { const q = p.clone().project(cam); return [(q.x + 1) * innerWidth / 2, (1 - q.y) * innerHeight / 2, q.z < 1]; };
const near = (p, x, y) => { const [a, b, ok] = screen(p); return ok ? Math.hypot(a - x, b - y) : 1e6; };
const labels = []; // words that stand in the world, kept inside the picture
const label = (cls = '', size = 0) => { const el = document.createElement('div'); el.className = 'label ' + cls; if (size) el.style.fontSize = size + 'px'; document.body.append(el); let a = 0; const l = { p: V(0, 0, 0), show: 0, html: '', rate: 4 }; let was = '';
  labels.push(dt => { a += (l.show - a) * (1 - Math.exp(-dt * l.rate)); if (l.html !== was && (l.show > 0 || a < .02)) el.innerHTML = was = l.html; el.style.opacity = a < .01 ? 0 : a; if (a < .01) return; const [x, y, ok] = screen(l.p), h = el.offsetWidth / 2 + 6; if (!ok) el.style.opacity = 0; el.style.transform = `translate(${Math.max(h, Math.min(innerWidth - h, x))}px,${y}px) translate(-50%,-50%)`; }); return l; };

'''+sound+'''
/* ---------- telling it ---------- */
let act = 'open', cues = [], hush = Infinity;
const at = (t, f) => cues.push([now + t, f]);
const tell = (t, secs = 8) => { if (t) $('say').innerHTML = t; $('say').classList.toggle('gone', !t); hush = t ? now + secs : Infinity; };
const C = h => new THREE.Color(h), GOLD = C('#ffc56b'), WHITE = C('#fff3dc'), BLUE = C('#6fa8ff'), ROSE = C('#ff7fa8'), MIST = C('#7f95c8');

'''+scene+'''

/* ---------- looking and touching ---------- */
let mx = -1, my = -1, over = null, down = null;
canvas.addEventListener('pointerdown', e => { wake(); canvas.setPointerCapture(e.pointerId); down = { x: e.clientX, y: e.clientY, yaw: yawT, pitch: pitchT, far: 0, hand: grab(e.clientX, e.clientY, e.pointerType === 'mouse' ? 30 : 46) }; });
canvas.addEventListener('pointermove', e => {
  document.body.classList.toggle('mouse', e.pointerType === 'mouse'); mx = e.clientX; my = e.clientY; if (!down) return;
  const dx = mx - down.x, dy = my - down.y; down.far = Math.max(down.far, Math.hypot(dx, dy)); if (down.far <= 7) return; if (down.hand) { hand(mx, my); return; }
  yawT = Math.max(-1.3, Math.min(1.3, down.yaw + dx * .0028)); pitchT = Math.max(-1, Math.min(1.3, down.pitch + dy * .0028));
});
canvas.addEventListener('pointerup', e => { if (down && down.far <= 7) touch(pick(e.clientX, e.clientY, e.pointerType === 'mouse' ? 30 : 46)); down = null; if (e.pointerType !== 'mouse') mx = my = -1; });
canvas.addEventListener('pointercancel', () => { down = null; }); canvas.addEventListener('pointerleave', () => { mx = my = -1; });
addEventListener('keydown', e => { wake(); if (key(e.key)) e.preventDefault(); });

/* ---------- time ---------- */
const step = dt => {
  now += dt; U.uT.value = now; grade.uniforms.t.value = now; grade.uniforms.open.value = Math.min(1, now / 2.5);
  const q = 1 - Math.exp(-dt * 7); yaw += (yawT - yaw) * q; pitch += (pitchT - pitch) * q; const e = lay.eye;
  cam.lookAt(e.x + Math.sin(yaw) * Math.cos(pitch), e.y + Math.sin(pitch), e.z + Math.cos(yaw) * Math.cos(pitch)); cam.updateMatrixWorld();
  for (const c of cues.filter(c => now >= c[0])) { const i = cues.indexOf(c); if (i < 0) continue; cues.splice(i, 1); c[1](); }
  if (now > hush) tell('');
  nl = nd = 0; over = down ? null : mx < 0 ? null : pick(mx, my, 30); update(dt);
  for (let i = sparks.length; i--;) { const s = sparks[i]; s.t += dt; if (s.t > s.life) { sparks.splice(i, 1); continue; } s.p.addScaledVector(s.v, dt); s.v.multiplyScalar(1 - dt * .8); dot(s.p, s.c, .7 * (1 - s.t / s.life) ** 2, .16); }
  lines.instanceCount = nl; dots.instanceCount = nd; LA.forEach(a => { a.needsUpdate = true; }); DA.forEach(a => { a.needsUpdate = true; });
  labels.forEach(f => f(dt)); $('wisp').style.transform = `translate(${mx}px,${my}px) scale(${over ? 1.7 : 1})`;
};
let prev = 0, slow = 0, count = 0, auto = true;
const frame = t => {
  if (!auto) return; requestAnimationFrame(frame); const raw = (t - prev) / 1000; prev = t; step(Math.min(Math.max(raw, 0), .05)); composer.render();
  if (raw < .5 && now > 3) { slow += raw; if (++count === 50) { if (slow / 50 > (phone ? .036 : .024) && ratio > (phone ? 1.1 : .7)) { ratio = Math.max(phone ? 1.1 : .7, ratio * .82); resize(); } slow = count = 0; } }
};
requestAnimationFrame(t => { prev = t; frame(t); });
// for stills and checks: stop the clock and move it by hand
window.place = { still() { auto = false; }, go(s) { for (let i = 0; i < s * 20; i++) step(.05); composer.render(); }, touch, screen: (x, y, z) => screen(V(x, y, z)), state: () => ({ now: +now.toFixed(1), act, words: $('say').classList.contains('gone') ? '' : $('say').textContent, nl, nd, ...state() }) };
</script>
</body>
</html>
'''
    open(P+file,'w').write(html)
