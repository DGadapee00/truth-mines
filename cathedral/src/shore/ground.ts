import * as THREE from 'three';
import { waveTexture } from '../sieve/look';
import { COMMON, NOISE, SOLID, UPRIGHT, inst, maker, put, random, type LookKind, type Uniforms } from './glsl';

const SKY = /* glsl */ `
float fbm(vec3 p){float a=.5,s=0.;for(int i=0;i<OCT;i++){s+=a*ns(p);p=p*2.03+7.1;a*=.5;}return s;}
vec3 sky(vec3 d,float T,float fin){
  float y=max(d.y,0.);float x=dot(d,normalize(mix(vec3(.35,.8,-.5),vec3(-.5,.7,.35),uOther)))-.25;float band=exp(-x*x*7.);
  vec3 c=mix(vec3(.006,.015,.05),vec3(.0025,.004,.016),pow(y,.5));
  vec3 w=d*2.1+vec3(T*.004,0,0);float w1=fbm(w);float f=fbm(w*1.3+w1*2.2+3.);
  float m=smoothstep(-.01,.14,d.y)*smoothstep(.3,.95,f)*(.3+1.5*band);
  c+=m*mix(mix(vec3(.02,.05,.16),vec3(.012,.06,.15),uOther),mix(vec3(.13,.04,.16),vec3(.02,.13,.12),uOther),smoothstep(.25,.75,w1))*(1.+fin*1.4);
  c+=pow(max(1.-y,0.),14.)*vec3(.008,.028,.07)*(1.+fin);
  return c;}
`;

/** The night, the water, the grass you stand in and the fireflies: one ground, whichever place stands on it. */
export class Ground {
  readonly group = new THREE.Group();
  private readonly skies: THREE.WebGLCubeRenderTarget[] = [];
  private readonly paintSky: ((renderer: THREE.WebGLRenderer) => void) | null = null;

  constructor(kind: LookKind, private readonly u: Uniforms) {
    const head = kind === 'headset';
    const make = maker(kind, u);
    const rnd = random(11);
    const dome = new THREE.SphereGeometry(300, 48, 32);
    const skyU: Record<string, THREE.IUniform> = {};
    if (head) {
      // Painted once, as it is and as it brightens, then only looked up.
      for (let i = 0; i < 2; i++) this.skies.push(new THREE.WebGLCubeRenderTarget(512, { generateMipmaps: false, minFilter: THREE.LinearFilter }));
      skyU.sky0 = { value: this.skies[0]!.texture };
      skyU.sky1 = { value: this.skies[1]!.texture };
      this.paintSky = (renderer) => this.skies.forEach((target, fin) => {
        const m = new THREE.ShaderMaterial({
          ...SOLID, side: THREE.BackSide, defines: { HEAD: 1, OCT: 5 }, uniforms: { ...u, uShow: { value: 1 } },
          vertexShader: 'varying vec3 d;void main(){d=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
          fragmentShader: `${COMMON}${NOISE}${SKY}varying vec3 d;void main(){vec3 v=normalize(d);
            float n=fract(sin(dot(gl_FragCoord.xy,vec2(12.98,78.23)))*43758.54)-.5;gl_FragColor=vec4(paint(sky(v,0.,${fin}.)).rgb+n/200.,1.);}`,
        });
        const s = new THREE.Scene().add(new THREE.Mesh(dome, m));
        new THREE.CubeCamera(1, 600, target).update(renderer, s);
        m.dispose();
      });
    }
    // In the headset the sky is already painted for the display; on a computer it is still light.
    const skyAt = head
      ? 'uniform samplerCube sky0,sky1;vec3 skyAt(vec3 d){return mix(textureCube(sky0,d).rgb,textureCube(sky1,d).rgb,clamp(uFin,0.,1.));}'
      : `${NOISE}${SKY}vec3 skyAt(vec3 d){return sky(d,uT*uCalm,uFin);}`;
    put(this.group, new THREE.Mesh(dome, make({
      ...SOLID, side: THREE.BackSide, uniforms: skyU, defines: { OCT: 5 },
      vertexShader: 'varying vec3 d;void main(){d=position;gl_Position=projectionMatrix*vec4(mat3(viewMatrix)*position,1.);}',
      fragmentShader: `${COMMON}${skyAt}varying vec3 d;void main(){gl_FragColor=vec4(skyAt(normalize(d)),1.);}`,
    })), 0);

    const at: number[] = [];
    const b: number[] = [];
    for (let i = 0; i < 1700; i++) {
      const y = Math.pow(rnd(), 0.8);
      const a = rnd() * 2 * Math.PI;
      const r = Math.sqrt(1 - y * y);
      at.push(r * Math.cos(a), y, r * Math.sin(a));
      b.push(Math.pow(rnd(), 5), rnd());
    }
    const stars = new THREE.BufferGeometry();
    stars.setAttribute('position', new THREE.Float32BufferAttribute(at, 3));
    stars.setAttribute('b', new THREE.Float32BufferAttribute(b, 2));
    put(this.group, new THREE.Points(stars, make({
      uniforms: { uShow: { value: 1 } },
      vertexShader: `${COMMON}attribute vec2 b;varying vec3 vC;void main(){gl_Position=projectionMatrix*vec4(mat3(viewMatrix)*position*200.,1.);
        gl_PointSize=(1.6+3.4*b.x)*max(uRes.y/1100.,.8);float tw=.65+.35*sin(uT*uCalm*(.5+b.y*2.)+b.y*90.);
        vC=mix(vec3(.75,.85,1.),vec3(1.,.88,.76),step(.8,b.y))*(.1+1.2*b.x)*tw*smoothstep(.02,.3,position.y)*(1.-.4*uHush);}`,
      fragmentShader: `${COMMON}varying vec3 vC;void main(){vec2 u=gl_PointCoord*2.-1.;gl_FragColor=paint(vC*max(exp(-dot(u,u)*3.5)-.03,0.));}`,
    })), 1);

    const waves = head ? waveTexture() : null;
    // Its middle is off to one side: straight above the point where all its triangles meet, it can drop out of the picture.
    put(this.group, new THREE.Mesh(new THREE.CircleGeometry(320, 96).rotateX(-Math.PI / 2).translate(31, 0, -23), make({
      ...SOLID, uniforms: { ...skyU, ...(waves ? { waves: { value: waves } } : {}) }, defines: { OCT: 3 },
      vertexShader: `${COMMON}${UPRIGHT}varying vec3 w,v;void main(){w=position;v=position-camAt();gl_Position=projectionMatrix*viewMatrix*vec4(position,1.);}`,
      fragmentShader: `${COMMON}${skyAt}varying vec3 w,v;${head ? `uniform sampler2D waves;float some(vec2 p){return texture2D(waves,p).r;}` : 'float some(vec2 p){return ns(vec3(p*9.,1.));}'}
      void main(){float dist=length(v);vec3 d=v/dist;float T=uT*uCalm;vec2 q=w.xz;float sd=shore(q);float px=max(dist*2./uRes.y/max(-d.y,.02)*.5,.004);
       ${head
         ? 'vec2 g=(texture2D(waves,q*.13+T*vec2(.011,.007)).rg-.5)*.08+(texture2D(waves,q*.41+T*vec2(-.02,.017)).rg-.5)*.035;float glit=texture2D(waves,q*.33+T*vec2(.03,.02)).g;glit=pow(glit*texture2D(waves,q*.21-T*vec2(.02,.03)).r*3.2,3.)*.4;'
         : 'vec2 g=vec2(ns(vec3(q*1.1,T*.22))-.5,ns(vec3(q*1.1+31.,T*.22))-.5)*.05+vec2(ns(vec3(q*4.,T*.5))-.5,ns(vec3(q*4.+9.,T*.5))-.5)*.022;float glit=pow(ns(vec3(q*4.6,T*.75)),3.);'}
       float sw=uSurge*exp(-max(sd,0.)*.35)*step(0.,sd);g+=sw*.05*sin(sd*4.-T*5.)*normalize(q+vec2(.001,-1.));
       vec3 lit=uGlowC/(1.+dot(q-uGlow.xz,q-uGlow.xz)*.35);
       vec2 o=q-uRun.xy;float e=length(o);float x=e-uRun.z;float run=exp(-x*x*.5)*uRun.w;g+=normalize(o+1e-4)*run*.05*sin(x*3.);
       g*=exp(-dist*.02);vec3 n=normalize(vec3(g.x,1.,g.y));vec3 r=reflect(d,n);r.y=abs(r.y);
       float in0=smoothstep(-px,px,sd);float far=1.-exp(-dist*dist*.00012);float wide=max(.03,px*1.1);
       vec3 edge=vec3(.36,.62,1.)*(exp(-sd*sd/(wide*wide))*(.4+.5*uSurge)*min(.03/px*2.,1.)+step(0.,sd)*exp(-max(sd,0.)*2.6)*glit*(.2+.6*uSurge))*exp(-dist*.012);
       vec3 landLit=vec3(.0014,.0045,.012)*(.5+1.1*some(q*.05))+lit*.03;
       ${head
         ? `float fr=.08+.92*pow(1.-max(dot(-d,n),0.),4.);vec3 c=mix(paint(landLit).rgb,skyAt(r)*mix(.34,1.,fr)+paint(lit*.05*(.4+2.*glit)+uRunC*run*.12).rgb,in0);
            c=mix(c,skyAt(normalize(vec3(d.x,.001,d.z))),far);c+=paint(edge).rgb*(1.-c);`
         : `float fr=.2+.8*pow(1.-max(dot(-d,n),0.),3.);vec3 c=mix(landLit,vec3(.0015,.004,.012)+skyAt(normalize(r))*fr*.95+lit*.05*(.4+2.*glit)+uRunC*run*.1,in0);
            c=mix(c,skyAt(normalize(vec3(d.x,.001,d.z))),far);c+=edge;`}
       gl_FragColor=vec4(c,1.);}`,
    })), 2);

    // The grass is thickest where you stand, and goes all the way round you.
    {
      const g = new THREE.InstancedBufferGeometry();
      const n = head ? 15000 : 34000;
      const a = new Float32Array(n * 4);
      g.setAttribute('position', new THREE.Float32BufferAttribute([-1, 0, 0, 1, 0, 0, -0.7, 0.45, 0, 0.7, 0.45, 0, 0, 1, 0], 3));
      g.setIndex([0, 1, 2, 1, 3, 2, 2, 3, 4]);
      for (let i = 0; i < n; i++) {
        const t = rnd() * 2 * Math.PI;
        const r = 0.5 + 15 * Math.pow(rnd(), 0.72);
        a.set([r * Math.cos(t) * 1.15, r * Math.sin(t), rnd(), rnd()], i * 4);
      }
      inst(g, 'a', a, 4);
      g.instanceCount = n;
      put(this.group, new THREE.Mesh(g, make({
        vertexShader: `${COMMON}attribute vec4 a;varying vec3 vC;void main(){vec2 p=a.xy*uBank.y;float sd=-shore(p),T=uT*uCalm,h=(.2+.42*a.z*a.z)*smoothstep(.02,.6,sd)*uBank.y,t=position.y;
         float wind=sin(p.x*.5+T*.9)*.5+sin(p.y*.8-T*.7+a.w*3.)*.5;vec2 lean=vec2(cos(a.w*6.28),sin(a.w*6.28))*.35+vec2(.3,.1)*wind;
         vec4 q=viewMatrix*vec4(p.x+lean.x*h*t*t,h*t,p.y+lean.y*h*t*t,1.);float d=-q.z,wide=max(.014*uW,d*1.5/uRes.y/projectionMatrix[1][1]);q.x+=position.x*wide*.5;gl_Position=projectionMatrix*q;
         vec2 o=p-uGlow.xz;
         vC=(mix(vec3(.02,.10,.30),vec3(.02,.24,.27),a.w)*(.35+.5*(.5+.5*wind))+uGlowC*.25/(1.+dot(o,o)*.5)+vec3(.25,.7,1.)*pow(.5+.5*sin(T*(.4+a.z)+a.w*40.),8.)*.5*step(.75,a.w))*(.12*t+.88*t*t*t)*max(min(.014*uW/wide,1.),.3)*smoothstep(.5,1.7,d)*exp(-d*.03)*(1.-.5*uHush);
         if(h<.002||d<.25)gl_Position=vec4(2.,2.,2.,1.);}`,
        fragmentShader: `${COMMON}varying vec3 vC;void main(){gl_FragColor=paint(vC);}`,
      })), 6);
      const p: number[] = [];
      for (let i = 0; i < 700; i++) p.push((rnd() - 0.5) * 40, 0.1 + 3 * rnd() * rnd(), -6 + 38 * rnd());
      const f = new THREE.BufferGeometry();
      f.setAttribute('position', new THREE.Float32BufferAttribute(p, 3));
      put(this.group, new THREE.Points(f, make({
        vertexShader: `${COMMON}varying float e;void main(){vec3 p=position;float T=uT*uCalm;p+=.6*vec3(sin(T*.13+p.y*2.),.4*sin(T*.17+p.x),cos(T*.11+p.y*1.7));vec4 q=viewMatrix*vec4(p,1.);gl_Position=projectionMatrix*q;
         float s=.012*uW*projectionMatrix[1][1]*uRes.y*.5/max(-q.z,.4);gl_PointSize=clamp(s*2.4,HEAD==1?2.2:1.5,9.);e=min(s*2./1.5,1.)*(.06+.22*pow(.5+.5*sin(T*.9+p.x*9.),4.))*smoothstep(0.,5.,uT)*smoothstep(1.4,3.5,-q.z)*(1.-.6*uHush);}`,
        fragmentShader: `${COMMON}varying float e;void main(){vec2 u=gl_PointCoord*2.-1.;gl_FragColor=paint(vec3(.62,.78,1.)*e*max(exp(-dot(u,u)*4.)-.02,0.));}`,
      })), 7);
    }
  }

  /** Stand on another ground. The sky is painted again when it is another sky. */
  lay(o: { bank?: [number, number]; other?: number; lake?: number }, renderer: THREE.WebGLRenderer): void {
    this.u.uBank.value.set(...(o.bank ?? [3.6, 1]));
    this.u.uK.value = o.lake ?? -1;
    this.u.uSurge.value = this.u.uLands.value = 0;
    this.u.uRun.value.w = 0;
    this.u.uGlowC.value.setRGB(0, 0, 0);
    const other = o.other ?? this.u.uOther.value;
    if (this.painted !== other) {
      this.painted = this.u.uOther.value = other;
      const was = this.u.uShow.value;
      this.u.uShow.value = 1;
      this.paintSky?.(renderer);
      this.u.uShow.value = was;
    }
  }
  private painted = -1;
}
