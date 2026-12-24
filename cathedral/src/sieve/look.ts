import * as THREE from 'three';
import type { SieveLightFile } from '../../../core/sieveLight';
import { COMMON, NOISE, RINGS, RIPPLES, SKY, UPRIGHT, WEAVE, blending } from './glsl';
import { perStrand, tierAt, TIERS } from './detail';
import type { Shared } from './state';

export type LookKind = 'desk' | 'headset';

/** Everything drawn, in one of two looks. Both read the same Shared state, so switching loses nothing. */
export interface Look {
  kind: LookKind;
  group: THREE.Group;
  /** Choose the detail again for a visitor standing here */
  place(x: number, z: number): void;
  dispose(): void;
}

/** The trial weaves 40 threads of 56 segments for every pillar */
const FULL = { threads: 40, segments: 56 };

function random(seed: number) {
  return () => (seed = (seed * 16807) % 2147483647) / 2147483647;
}

export function buildLook(kind: LookKind, file: SieveLightFile, shared: Shared, renderer: THREE.WebGLRenderer, numerals: THREE.Texture): Look {
  const head = kind === 'headset';
  const group = new THREE.Group();
  const trash: { dispose(): void }[] = [];
  const keep = <T extends { dispose(): void }>(x: T): T => (trash.push(x), x);
  const rnd = random(7);
  const light = head ? blending.screen : blending.add;
  const material = (o: THREE.ShaderMaterialParameters & { defines?: Record<string, unknown> }) =>
    keep(new THREE.ShaderMaterial({ side: THREE.DoubleSide, ...light, ...o, uniforms: { ...shared.uniforms, ...o.uniforms }, defines: { HEAD: head ? 1 : 0, ...o.defines } }));
  const put = <T extends THREE.Object3D>(o: T, order: number): T => {
    o.frustumCulled = false;
    o.renderOrder = order;
    group.add(o);
    return o;
  };
  const solid = { transparent: false, depthWrite: false, depthTest: false, blending: THREE.NoBlending } as const;
  const waves = RIPPLES(file.wave_speed);

  // ---------------------------------------------------------------- sky
  const dome = keep(new THREE.SphereGeometry(300, 48, 32));
  let skies: THREE.Texture[] = [];
  if (head) {
    // Painted once, as it is and as it brightens at the end, then only looked up.
    skies = [0, 1].map((fin) => {
      const target = keep(new THREE.WebGLCubeRenderTarget(512, { generateMipmaps: false, minFilter: THREE.LinearFilter }));
      const m = new THREE.ShaderMaterial({
        ...solid, side: THREE.BackSide, defines: { HEAD: 1 }, uniforms: { ...shared.uniforms, uOpen: { value: 1 } },
        vertexShader: 'varying vec3 d;void main(){d=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
        fragmentShader: `${COMMON}${NOISE}${SKY(5)}varying vec3 d;void main(){vec3 v=normalize(d);
          float n=fract(sin(dot(gl_FragCoord.xy,vec2(12.98,78.23)))*43758.54)-.5;gl_FragColor=vec4(paint(sky(v,0.,${fin}.)).rgb+n/200.,1.);}`,
      });
      const s = new THREE.Scene().add(new THREE.Mesh(dome, m));
      new THREE.CubeCamera(1, 600, target).update(renderer, s);
      m.dispose();
      return target.texture;
    });
  }
  const skyLook = head
    ? 'uniform samplerCube sky0,sky1;vec3 skyAt(vec3 d){return mix(textureCube(sky0,d).rgb,textureCube(sky1,d).rgb,uFin);}'
    : `${NOISE}${SKY(5)}vec3 skyAt(vec3 d){return sky(d,uT*uCalm,uFin);}`;
  const skyUniforms: Record<string, THREE.IUniform> = head ? { sky0: { value: skies[0] }, sky1: { value: skies[1] } } : {};
  put(new THREE.Mesh(dome, material({
    ...solid, side: THREE.BackSide, uniforms: skyUniforms,
    // the sky follows the visitor, so it is always endlessly far
    vertexShader: 'varying vec3 d;void main(){d=position;vec4 p=projectionMatrix*vec4(mat3(viewMatrix)*position,1.);gl_Position=p;}',
    fragmentShader: `${COMMON}${skyLook}varying vec3 d;void main(){gl_FragColor=vec4(skyAt(normalize(d))${head ? '*uOpen' : ''},1.);}`,
  })), 0);
  {
    const at: number[] = [];
    const b: number[] = [];
    for (let i = 0; i < 1500; i++) {
      const y = Math.pow(rnd(), 0.8);
      const a = rnd() * 2 * Math.PI;
      const r = Math.sqrt(1 - y * y);
      at.push(r * Math.cos(a), y, r * Math.sin(a));
      b.push(Math.pow(rnd(), 5), rnd());
    }
    const g = keep(new THREE.BufferGeometry());
    g.setAttribute('position', new THREE.Float32BufferAttribute(at, 3));
    g.setAttribute('b', new THREE.Float32BufferAttribute(b, 2));
    put(new THREE.Points(g, material({
      vertexShader: `${COMMON}attribute vec2 b;varying vec3 vC;void main(){gl_Position=projectionMatrix*vec4(mat3(viewMatrix)*position*200.,1.);
        gl_PointSize=(1.6+3.6*b.x)*max(uRes.y/1100.,.8);float tw=.65+.35*sin(uT*uCalm*(.5+b.y*2.)+b.y*90.);
        vC=mix(vec3(.75,.85,1.),vec3(1.,.88,.76),step(.8,b.y))*(.1+1.3*b.x)*tw*smoothstep(.02,.3,position.y);}`,
      fragmentShader: `${COMMON}varying vec3 vC;void main(){vec2 u=gl_PointCoord*2.-1.;gl_FragColor=paint(vC*max(exp(-dot(u,u)*3.5)-.03,0.));}`,
    })), 1);
  }

  // ---------------------------------------------------------------- water
  const wavy = head ? keep(waveTexture()) : null;
  put(new THREE.Mesh(keep(new THREE.CircleGeometry(280, 96).rotateX(-Math.PI / 2)), material({
    ...solid, uniforms: { ...skyUniforms, ...(wavy ? { waves: { value: wavy } } : {}) },
    vertexShader: `${COMMON}${UPRIGHT}varying vec3 w,v;void main(){w=position;v=position-camAt();gl_Position=projectionMatrix*viewMatrix*vec4(position,1.);}`,
    fragmentShader: `${COMMON}${skyLook}${waves}varying vec3 w,v;${wavy ? 'uniform sampler2D waves;' : ''}
    void main(){float dist=length(v);vec3 d=v/dist;float T=uT*uCalm;vec2 q=w.xz;
     ${wavy
       ? 'vec2 g=(texture2D(waves,q*.13+T*vec2(.011,.007)).rg-.5)*.08+(texture2D(waves,q*.41+T*vec2(-.02,.017)).rg-.5)*.035;'
       : 'vec2 g=vec2(ns(vec3(q*1.1,T*.22))-.5,ns(vec3(q*1.1+31.,T*.22))-.5)*.05+vec2(ns(vec3(q*4.,T*.5))-.5,ns(vec3(q*4.+9.,T*.5))-.5)*.022;'}
     vec3 lit=vec3(0.);
     for(int i=0;i<${RINGS};i++){float e;float r=ring(q,i,e);if(r<.002)continue;vec2 dir=(q-uRip[i].xy)/max(e,.01);
       g+=dir*r*.2*sin((e-(uT-uRip[i].z)*${file.wave_speed.toFixed(3)})*5.);lit+=uRipC[i]*r*.16*(.6+.4*sin(e*9.));}
     g*=exp(-dist*.02);vec3 n=normalize(vec3(g.x,1.,g.y));vec3 r=reflect(d,n);r.y=abs(r.y);
     float fr=.06+.94*pow(1.-max(dot(-d,n),0.),4.);float far=1.-exp(-dist*dist*.00012);
     ${head
       ? 'vec3 c=skyAt(r)*mix(.34,1.,fr)*uOpen+paint(lit).rgb;c=mix(c,skyAt(normalize(vec3(d.x,.001,d.z)))*uOpen,far);'
       : 'vec3 c=vec3(.0015,.004,.012)+skyAt(normalize(r))*fr*.95+lit;c=mix(c,skyAt(normalize(vec3(d.x,.001,d.z))),far);'}
     gl_FragColor=vec4(c,1.);}`,
  })), 2);

  // ---------------------------------------------------------------- threads and their reflections
  // Every thread of the finest weave is drawn from the seed once; coarser detail takes the first few of each strand.
  const strands = file.numbers.filter((m) => m.factors.length).map((m) => ({
    m,
    threads: m.factors.map((p, s) => {
      const c = shared.prime(p);
      return Array.from({ length: perStrand(FULL.threads, m.factors.length) }, () => [m.n, s, m.factors.length, rnd(), Math.pow(rnd(), 0.8), c.r, c.g, c.b]);
    }),
  }));
  const threadMaterial = (mirror: boolean, gain: number) => material({
    defines: { MIRROR: mirror ? 1 : 0 }, uniforms: { uGain: { value: gain } },
    vertexShader: `${COMMON}${WEAVE}${waves}uniform float uGain;attribute vec4 a,b;varying vec3 vC;varying float vT,vE,vF,vP;
    vec3 at(float t){vec3 p=weave(a.x,t,a.y,a.z,a.w,b.x);
     #if MIRROR
      float T=uT*uCalm;p.x+=.06*sin(p.y*7.+T*1.3+p.z)*min(p.y,1.);p.z+=.05*sin(p.y*9.-T*1.1+p.x)*min(p.y,1.);
      for(int i=0;i<${RINGS};i++){float d;float r=ring(p.xz,i,d);p.x+=r*.35*sin(p.y*6.+d*4.);}
      p.y=-p.y;
     #endif
     return p;}
    void main(){float t=position.x;vec4 s=st(a.x),L=pl(a.x);
     vec4 c0=projectionMatrix*viewMatrix*vec4(at(t),1.),c1=projectionMatrix*viewMatrix*vec4(at(min(t+.012,1.012)),1.);
     vec2 asp=vec2(projectionMatrix[1][1]/projectionMatrix[0][0],1.);
     vec2 d=(c1.xy/max(c1.w,.01)-c0.xy/max(c0.w,.01))*asp;d=length(d)>1e-6?normalize(d):vec2(0,1);
     float px=2./uRes.y;
     #if HEAD
      float want=.0085*uGain*projectionMatrix[1][1]/max(c0.w,.05);float w=max(want,px*1.35);
     #else
      float want=.0058*projectionMatrix[1][1]/max(c0.w,.05);float w=max(want,px*.9);
     #endif
     c0.xy+=vec2(-d.y,d.x)/asp*position.y*w*c0.w;gl_Position=c0;
     float prime=step(a.z,1.5);float dist=c0.w;float T=uT*uCalm;float pulse=pow(.5+.5*sin(t*9.-T*1.1+a.w*50.),10.);float fl=flash(s,1.3);
     float e=.2+.32*t*t+.55*pulse+.5*exp(-t*14.);
     e*=1.+s.z*2.2+L.w*(.6+.5*sin(uT*2.2))+fl*2.6+uFin*prime*(.25+.75*smoothstep(4.,16.,dist));
     e*=mix(.5,1.,smoothstep(1.,9.,dist));
     e*=mix(.55,1.,b.x)*min(want/w,1.)*exp(-max(dist-6.,0.)*.022)*uGain;
     #if HEAD
      e*=.6;
     #endif
     if(a.x>${file.count + 0.5})e*=2.6;
     vC=mix(b.yzw,vec3(1.),min(.12+.5*pulse*t+fl*.25+uFin*prime*.12*t,.7));
     vT=t;vE=position.y;vF=a.w;vP=(uT-s.y)/DIS;float A=e*smoothstep(0.,.25,(uT-s.x));
     float gh=ghost(s);if(gh>0.){vP=-1.;A*=gh*1.8;vC=mix(taker(a.x),vec3(1.),.08+.3*pulse*t);}
     // a pillar that is not there costs no pixels
     if(A<=0.||vP>1.05)gl_Position=vec4(2.,2.,2.,1.);
     vC*=A;}`,
    fragmentShader: `${COMMON}${WEAVE}varying vec3 vC;varying float vT,vE,vF,vP;
    void main(){float e=(1.-vE*vE)*smoothstep(1.,.88,vT);
     float k=fray(vT,vF);float gone=smoothstep(k-.02,k+.02,vP);float hot=smoothstep(k-.16,k,vP)*step(0.,vP);
     float m=max(vC.r,max(vC.g,vC.b));
     vec3 c=mix(vC,vec3(1.,.95,.88)*m,hot*.4)*e*(1.+hot*2.6)*(1.-gone);
     #if MIRROR
      c*=.42*exp(-vT*1.1);
     #endif
     gl_FragColor=paint(c);}`,
  });
  const tiers = (head ? TIERS : [{ within: Infinity, threads: FULL.threads, segments: FULL.segments, mirrored: FULL.threads, gain: 1 }]).map((t) => {
    const make = (mirror: boolean) => {
      const g = keep(ribbon(t.segments));
      const cap = strands.length * (t.threads + 8);
      const a = new THREE.InstancedBufferAttribute(new Float32Array(cap * 4), 4);
      const b = new THREE.InstancedBufferAttribute(new Float32Array(cap * 4), 4);
      g.setAttribute('a', a);
      g.setAttribute('b', b);
      g.instanceCount = 0;
      const mesh = put(new THREE.Mesh(g, threadMaterial(mirror, t.gain)), mirror ? 3 : 7);
      return { g, a, b, mesh, k: mirror ? t.mirrored : t.threads };
    };
    return [make(true), make(false)] as const;
  });
  const place = (x: number, z: number) => {
    const count = tiers.map(() => [0, 0]);
    for (const { m, threads } of strands) {
      const i = head ? tierAt(Math.hypot(m.pos[0] - x, m.pos[1] - z)) : 0;
      tiers[i]!.forEach((part, j) => {
        const k = perStrand(part.k, m.factors.length);
        for (const strand of threads) for (const f of strand.slice(0, k)) {
          const at = count[i]![j]!++;
          part.a.array.set(f.slice(0, 4), at * 4);
          part.b.array.set(f.slice(4), at * 4);
        }
      });
    }
    tiers.forEach((t, i) => t.forEach((part, j) => {
      part.g.instanceCount = count[i]![j]!;
      part.mesh.visible = part.g.instanceCount > 0;
      part.a.needsUpdate = part.b.needsUpdate = true;
    }));
  };

  // ---------------------------------------------------------------- one flat quad per number: pools, halos, numerals
  const perNumber = keep(quad());
  perNumber.setAttribute('n', new THREE.InstancedBufferAttribute(new Float32Array(file.numbers.map((m) => m.n)), 1));
  perNumber.setAttribute('col', new THREE.InstancedBufferAttribute(new Float32Array(file.numbers.flatMap((m) => shared.colour(m.n).toArray())), 3));
  perNumber.instanceCount = file.numbers.length;
  const past = (file.count + 0.5).toFixed(1);

  put(new THREE.Mesh(perNumber, material({
    vertexShader: `${COMMON}attribute float n;attribute vec3 col;varying vec2 u;varying vec3 vC;varying float vL,vB,vH;
    void main(){u=position.xy;vec4 s=st(n),p=pl(n);float r=(1.9+p.z*.2)*(1.+step(${past},n)*1.6);vC=col;vB=p.w;
     vL=grown(n)*(1.-smoothstep(.3,1.3,(uT-s.y)/DIS))*(1.+s.z*1.4+2.5*flash(s,1.2)+uFin);
     vH=smoothstep(.6,1.6,(uT-s.y)/DIS)*(1.-.5*uFin);
     float gh=ghost(s);if(gh>0.){vC=mix(vC,taker(n),gh);vL+=gh*1.3;}
     vec4 q=viewMatrix*vec4(p.x+u.x*r,.01,p.y+u.y*r,1.);vL*=exp(q.z*.03);gl_Position=projectionMatrix*q;}`,
    fragmentShader: `${COMMON}varying vec2 u;varying vec3 vC;varying float vL,vB,vH;
    void main(){float d=length(u);float f=max(1.-d,0.);
     #if HEAD
      float e=vL*(.075*f*f*f*f+.35*exp(-d*d*180.));
     #else
      float e=vL*(.13*f*f*f+.35*exp(-d*d*180.));
     #endif
     e+=vB*f*.5*pow(.5+.5*sin(d*17.-uT*2.2),14.);
     gl_FragColor=paint(vC*e+vC*vH*(.16*exp(-d*d*900.)+.012*f*f));}`,
  })), 4);

  if (head) put(new THREE.Mesh(perNumber, material({
    // the glow bloom would have given: a soft body of light behind the threads
    vertexShader: `${COMMON}${UPRIGHT}attribute float n;attribute vec3 col;varying vec2 u;varying vec3 vC;
    void main(){vec4 s=st(n),p=pl(n);u=position.xy;float hh=tall(n,p.z)*grown(n);float girth=.5+.085*p.z;
     vec3 at=upright(vec3(p.x,hh*.5,p.y),vec2(u.x*girth*1.55,u.y*(hh*.5+.7)));vec4 q=viewMatrix*vec4(at,1.);gl_Position=projectionMatrix*q;
     float e=smoothstep(0.,1.,uT-s.x)*(1.-smoothstep(.2,1.,(uT-s.y)/DIS))*(1.+1.5*s.z+1.2*p.w*(.6+.4*sin(uT*2.2))+2.*flash(s,1.3)+1.3*uFin);
     vec3 c=col;float gh=ghost(s);if(gh>0.){e=1.4*gh;c=taker(n);}if(n>${past})e*=2.2;
     e*=step(1.5,n)*smoothstep(.8,3.5,-q.z)*exp(min(q.z+6.,0.)*.02);if(e<=.002)gl_Position=vec4(2.,2.,2.,1.);vC=c*e;}`,
    fragmentShader: `${COMMON}varying vec2 u;varying vec3 vC;void main(){float x=1.-u.x*u.x,y=1.-u.y*u.y;float core=exp(-u.x*u.x*9.);
     gl_FragColor=paint(vC*x*x*y*y*(.012+.05*core)*(1.+.5*u.y));}`,
  })), 6);

  put(new THREE.Mesh(perNumber, material({
    uniforms: { uA: { value: numerals } },
    vertexShader: `${COMMON}${UPRIGHT}attribute float n;attribute vec3 col;varying vec2 u;varying vec3 vC;
    void main(){vec4 s=st(n),p=pl(n);vec3 at=vec3(p.x,tall(n,p.z)*grown(n)+.42+.03*p.z,p.y);float d=-(viewMatrix*vec4(at,1.)).z;
     float big=max(.42,d*.036)*(1.+.25*s.z);gl_Position=projectionMatrix*viewMatrix*vec4(upright(at,position.xy*big),1.);
     float e=.5*smoothstep(15.,5.,d)*smoothstep(1.2,2.6,d);e=max(e,max(s.z,p.w*.75));e*=smoothstep(2.,3.4,uT-s.x)*(1.-smoothstep(0.,.5,(uT-s.y)/DIS));
     float gh=ghost(s);e=max(e,gh);vC=mix(gh>0.?taker(n):col,vec3(1.),.6)*e*1.05;if(e<=.002)gl_Position=vec4(2.,2.,2.,1.);
     float id=min(n-1.,${file.count}.);vec2 c=vec2(mod(id,10.),floor(id/10.));vec2 k=position.xy*.5+.5;u=vec2((c.x+k.x)/10.,1.-(c.y+1.-k.y)/11.);}`,
    fragmentShader: `${COMMON}uniform sampler2D uA;varying vec2 u;varying vec3 vC;void main(){gl_FragColor=paint(vC*texture2D(uA,u).r);}`,
  })), 10);

  // ---------------------------------------------------------------- the thread that keeps the numbers in order
  {
    const v: number[] = [];
    const ix: number[] = [];
    const M = head ? 1400 : 3100;
    const c = Math.hypot(...file.numbers[0]!.pos);
    for (let i = 0; i <= M; i++) {
      const n = 1 + ((file.beyond - 1) * i) / M;
      const q = Math.sqrt(n);
      const a = 2 * Math.PI * q;
      for (const e of [-1, 1]) v.push((c * q + e * 0.035) * Math.cos(a), n, (c * q + e * 0.035) * Math.sin(a));
      if (i < M) ix.push(2 * i, 2 * i + 1, 2 * i + 2, 2 * i + 1, 2 * i + 3, 2 * i + 2);
    }
    const g = keep(new THREE.BufferGeometry());
    g.setAttribute('position', new THREE.Float32BufferAttribute(v, 3));
    g.setIndex(ix);
    put(new THREE.Mesh(g, material({
      vertexShader: `${COMMON}varying float n,z;void main(){n=position.y;vec4 q=viewMatrix*vec4(position.x,.012,position.z,1.);z=-q.z;gl_Position=projectionMatrix*q;}`,
      fragmentShader: `${COMMON}varying float n,z;void main(){float on=smoothstep(0.,.8,uT-st(max(floor(n),1.)).x);
        float p=pow(.5+.5*sin(sqrt(n)*6.2832-uT*uCalm*.8),16.);gl_FragColor=paint(vec3(.25,.42,.8)*on*(${head ? '.022' : '.07'}+.3*p)*exp(-z*.05));}`,
    })), 4);
  }

  // ---------------------------------------------------------------- sparks: what a pillar becomes
  {
    const a: number[] = [];
    const b: number[] = [];
    const c: number[] = [];
    const each = head ? 200 : 620;
    for (const m of file.numbers) {
      if (m.factors.length < 2 || m.n > file.count) continue;
      for (let k = 0; k < each; k++) {
        const s = k % m.factors.length;
        a.push(m.n, s, m.factors.length, rnd());
        b.push(rnd(), rnd(), rnd());
        c.push(...shared.prime(m.factors[s]!).toArray());
      }
    }
    const g = keep(new THREE.BufferGeometry());
    g.setAttribute('position', new THREE.Float32BufferAttribute(b, 3));
    g.setAttribute('a', new THREE.Float32BufferAttribute(a, 4));
    g.setAttribute('col', new THREE.Float32BufferAttribute(c, 3));
    put(new THREE.Points(g, material({
      vertexShader: `${COMMON}${WEAVE}attribute vec4 a;attribute vec3 col;varying vec3 vC;
      void main(){vec4 s=st(a.x);float t=a.w,ph=position.x,k=position.y,j=position.z;
       float age=uT-(s.y+fray(t,ph)*DIS);float life=3.+7.*k*k;
       if(age<0.||age>life){gl_Position=vec4(2.,2.,2.,1.);gl_PointSize=0.;return;}
       vec3 p=weave(a.x,t,a.y,a.z,ph,sqrt(j));vec4 b=pl(a.x);
       float A=1.-exp(-age*.55);vec2 o=normalize(p.xz-b.xy+vec2(.001));
       p.xz+=o*A*(.25+1.5*k);p.y+=A*(.2+2.4*j*j)+age*.1*j;
       p+=A*.75*vec3(sin(p.y*1.3+age*.5+ph*6.),.55*sin(p.x*1.1+age*.6+k*5.),cos(p.y*1.1-age*.45+j*6.));p.y=abs(p.y)+.02;
       vec4 q=viewMatrix*vec4(p,1.);gl_Position=projectionMatrix*q;
       float fade=1.-age/life;float tw=.55+.45*sin(age*(3.+9.*h1(ph))+k*40.);
       float sz=${head ? '(.018+.045*j*j*j)' : '(.013+.034*j*j*j)'}*(.5+.5*fade)*projectionMatrix[1][1]*uRes.y*.5/max(-q.z,.3);
       gl_PointSize=clamp(sz*2.6,${head ? '2.4,34.' : '1.6,26.'});float dim=min(sz*2.6/1.6,1.);
       vC=mix(col,vec3(1.,.96,.9),.75*exp(-age*1.6)+.12)*fade*fade*tw*dim*(.8+4.5*exp(-age*1.8))*exp(q.z*.018);}`,
      fragmentShader: `${COMMON}varying vec3 vC;void main(){vec2 u=gl_PointCoord*2.-1.;gl_FragColor=paint(vC*max(exp(-dot(u,u)*5.)-.0067,0.)*1.2);}`,
    })), 8);
  }

  // ---------------------------------------------------------------- dust, so the air has depth
  {
    const p: number[] = [];
    for (let i = 0; i < (head ? 1000 : 2600); i++) {
      const r = 34 * Math.sqrt(rnd());
      const a = rnd() * 2 * Math.PI;
      p.push(r * Math.cos(a), 0.1 + 11 * rnd() * rnd(), r * Math.sin(a));
    }
    const g = keep(new THREE.BufferGeometry());
    g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3));
    put(new THREE.Points(g, material({
      vertexShader: `${COMMON}varying float e;void main(){vec3 p=position;float T=uT*uCalm;p+=.5*vec3(sin(T*.11+p.y*2.),.5*sin(T*.13+p.x),cos(T*.09+p.y*1.7));
       vec4 q=viewMatrix*vec4(p,1.);gl_Position=projectionMatrix*q;float s=.012*projectionMatrix[1][1]*uRes.y*.5/max(-q.z,.4);
       gl_PointSize=clamp(s*2.,${head ? '2.2' : '1.5'},9.);e=min(s*2./1.5,1.)*(.12+.1*sin(T*.8+p.x*9.))*smoothstep(0.,6.,uT)*smoothstep(.4,1.6,-q.z);}`,
      fragmentShader: `${COMMON}varying float e;void main(){vec2 u=gl_PointCoord*2.-1.;gl_FragColor=paint(vec3(.5,.68,1.)*e*max(exp(-dot(u,u)*4.)-.02,0.));}`,
    })), 5);
  }

  // ---------------------------------------------------------------- the seed of light that is 1, and its reflection
  {
    const g = keep(quad());
    g.setAttribute('up', new THREE.InstancedBufferAttribute(new Float32Array([1, -1]), 1));
    g.instanceCount = 2;
    put(new THREE.Mesh(g, material({
      vertexShader: `${COMMON}${UPRIGHT}attribute float up;varying vec2 u;varying float e;void main(){u=position.xy;vec4 s=st(1.),p=pl(1.);
       gl_Position=projectionMatrix*viewMatrix*vec4(upright(vec3(p.x,up*(p.z-.05+.05*sin(uT*uCalm*.8)),p.y),u*1.1),1.);
       e=(1.+s.z*1.2+p.w*(.8+.6*sin(uT*2.))+4.*flash(s,1.2))*smoothstep(0.,1.5,uT-s.x)*(up<0.?.3:1.);}`,
      fragmentShader: `${COMMON}varying vec2 u;varying float e;void main(){float d=length(u);float f=max(1.-d,0.);
       gl_FragColor=paint(vec3(1.,.9,.72)*e*(1.6*exp(-d*d*420.)+${head ? '.1' : '.16'}*exp(-d*d*28.)*f+${head ? '.02' : '.05'}*f*f));}`,
    })), 9);
  }

  place(...file.start.pos);
  return {
    kind,
    group,
    place: head ? place : () => {},
    dispose() {
      for (const t of trash) t.dispose();
      group.removeFromParent();
    },
  };
}

function quad(): THREE.InstancedBufferGeometry {
  const g = new THREE.InstancedBufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute([-1, -1, 0, 1, -1, 0, 1, 1, 0, -1, 1, 0], 3));
  g.setIndex([0, 1, 2, 0, 2, 3]);
  return g;
}

function ribbon(segments: number): THREE.InstancedBufferGeometry {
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

/** Slopes of a small patch of water that repeats without a seam: a sum of waves that each fit the patch exactly */
export function waveTexture(): THREE.DataTexture {
  const N = 128;
  const rnd = random(11);
  const waves = Array.from({ length: 26 }, () => {
    const k = 1 + Math.floor(rnd() * 9);
    const l = Math.round((rnd() * 2 - 1) * 9);
    return { k, l, ph: rnd() * 2 * Math.PI, a: 1 / Math.hypot(k, l) };
  });
  const out = new Uint8Array(N * N * 4);
  for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) {
    let gx = 0;
    let gy = 0;
    for (const w of waves) {
      const c = Math.cos((2 * Math.PI * (w.k * x + w.l * y)) / N + w.ph) * w.a;
      gx += c * w.k;
      gy += c * w.l;
    }
    out.set([128 + 18 * gx, 128 + 18 * gy, 0, 255].map((v) => Math.max(0, Math.min(255, Math.round(v)))), (y * N + x) * 4);
  }
  const t = new THREE.DataTexture(out, N, N);
  t.wrapS = t.wrapT = THREE.RepeatWrapping;
  t.magFilter = THREE.LinearFilter;
  t.minFilter = THREE.LinearMipmapLinearFilter;
  t.generateMipmaps = true;
  t.needsUpdate = true;
  return t;
}
