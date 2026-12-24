import * as THREE from 'three';
import type { ShoreFile, ShoreSide } from '../../../core/shore';
import { ACROSS, COMMON, LINE, dispose, inst, maker, put, quad, strip, type LookKind, type Uniforms } from './glsl';

const MOST = 8;
/** How bright each place is, how much of its roots is lit, and how near it has come */
export interface Glow {
  pow: number[];
  root: number[];
}

/**
 * The lights of one shore, and what lies beneath them: a small likeness of each place far out over the water, and every idea it
 * rests on in the record, from what is only granted, at your feet, out to the light itself.
 */
export class Lights {
  readonly group = new THREE.Group();
  readonly at: THREE.Vector3[];
  readonly glow: Glow;
  readonly u;

  constructor(kind: LookKind, base: Uniforms, private readonly file: ShoreFile, readonly side: ShoreSide) {
    const { places, roots } = side;
    const fill = (v: number) => Array.from({ length: MOST }, () => v);
    this.at = places.map((p) => new THREE.Vector3(file.out * Math.sin(p.turn * file.spread), 0, file.out * Math.cos(p.turn * file.spread)));
    this.glow = { pow: fill(0), root: fill(0) };
    this.u = {
      uAt: { value: Array.from({ length: MOST }, (_, i) => this.at[i] ?? new THREE.Vector3(0, 0, 1)) },
      uCol: { value: Array.from({ length: MOST }, (_, i) => new THREE.Vector3(...(places[i]?.hue ?? [0, 0, 0]))) },
      uPow: { value: this.glow.pow }, uRoot: { value: this.glow.root }, uRise: { value: 0 },
    };
    const mk = maker(kind, base);
    const make: typeof mk = (o) => mk({ ...o, uniforms: { ...this.u, ...o.uniforms } });
    const HEADER = `${COMMON}uniform vec3 uAt[8],uCol[8];uniform float uPow[8],uRoot[8],uRise;
      // a spot in a place's own ground: across, up, and away from you
      vec3 local(int i,vec3 p){vec3 o=uAt[i];vec2 f=normalize(o.xz);return o+vec3(p.x*f.y+p.z*f.x,p.y,-p.x*f.x+p.z*f.y);}`;

    // ------------------------------------------------------------ the likenesses, and their pictures in the water
    const a: number[] = [];
    const b: number[] = [];
    const c: number[] = [];
    const dots: number[] = [];
    places.forEach((p, i) => {
      for (const [phase, white, ...v] of p.likeness.lines) {
        const n = v.length / 3 - 1;
        for (let k = 0; k < n; k++) {
          a.push(v[3 * k]!, v[3 * k + 1]!, v[3 * k + 2]!, i);
          b.push(v[3 * k + 3]!, v[3 * k + 4]!, v[3 * k + 5]!, white!);
          c.push(phase!, k / n, 1 / n);
        }
      }
      for (const [x, y, z, size, k] of p.likeness.dots) dots.push(x, y, z, i, size, k);
    });
    const threads = strip(1);
    inst(threads, 'a', a, 4);
    inst(threads, 'b', b, 4);
    inst(threads, 'c', c, 3);
    threads.instanceCount = a.length / 4;
    const lamps = quad();
    inst(lamps, 'a', dots.filter((_, k) => k % 6 < 4), 4);
    inst(lamps, 'b', dots.filter((_, k) => k % 6 > 3), 2);
    lamps.instanceCount = dots.length / 6;
    const sway = `vec3 stir(vec3 p,int i){float T=uT*uCalm;p.x+=.018*sin(p.y*4.+T*.9+float(i));p.z+=.05*sin(p.x*2.+T*.6+p.y*1.3);
      #if MIRROR
       p.x+=.07*sin(p.y*7.+T*1.4+p.z)*min(p.y,1.);p.y=-p.y;
      #endif
      return local(i,p);}`;
    for (const MIRROR of [1, 0]) {
      put(this.group, new THREE.Mesh(threads, make({
        defines: { MIRROR },
        vertexShader: `${HEADER}${LINE}${sway}attribute vec4 a,b;attribute vec3 c;varying vec3 vC;varying float vE;
         void main(){int i=int(a.w+.5);float t=position.x,s=c.y+c.z*t,th;vec3 A=stir(a.xyz,i),B=stir(b.xyz,i);ribbon(A,B,t,position.y,.0115,gl_Position,th);vE=position.y;
          float e=.7+.8*pow(.5+.5*sin(s*7.-uT*uCalm*1.3+c.x*40.),6.);
          vC=mix(uCol[i],vec3(1.,.95,.86),b.w*.5)*e*uPow[i]*th*.8;
          #if MIRROR
           vC*=.30*exp(-abs(mix(A.y,B.y,t))*.7);
          #endif
         }`,
        fragmentShader: `${COMMON}${ACROSS}varying vec3 vC;varying float vE;void main(){gl_FragColor=paint(vC*across(vE));}`,
      })), MIRROR ? 4 : 8);
      put(this.group, new THREE.Mesh(lamps, make({
        defines: { MIRROR },
        vertexShader: `${HEADER}${sway}attribute vec4 a;attribute vec2 b;varying vec2 u;varying vec3 vC;varying float vK;void main(){u=position.xy;vK=b.y;int i=int(a.w+.5);vec4 p=viewMatrix*vec4(stir(a.xyz,i),1.);
         float tw=.85+.15*sin(uT*uCalm*(1.+h1(a.x+a.y*7.)*2.)+a.x*30.);p.xy+=u*b.x*tw*uW;gl_Position=projectionMatrix*p;vC=uCol[i]*uPow[i]*(MIRROR==1?.25*exp(-a.y*.7):1.);}`,
        fragmentShader: `${COMMON}varying vec2 u;varying vec3 vC;varying float vK;void main(){float r=length(u),f=max(1.-r,0.);float M=max(vC.r,max(vC.g,vC.b));
         vec3 c=vK<.5?mix(vC,vec3(M),.35*exp(-r*r*60.))*(2.4*exp(-r*r*200.)+.24*exp(-r*r*18.)*f):vK<1.5?vC*smoothstep(.14,.0,abs(r-.8)):vC*f*f;gl_FragColor=paint(c);}`,
      })), MIRROR ? 4 : 9);
    }

    // ------------------------------------------------------------ the haze round each, its pool, and its path over the water to you
    const each = quad();
    inst(each, 'i', places.map((_, i) => i), 1);
    each.instanceCount = places.length;
    put(this.group, new THREE.Mesh(each, make({
      vertexShader: `${HEADER}attribute float i;varying vec2 u;varying vec3 vC;void main(){int k=int(i+.5);u=position.xy;vec4 p=viewMatrix*vec4(local(k,vec3(0.,1.25,0.)),1.);p.xy+=u*2.9*uW;gl_Position=projectionMatrix*p;vC=uCol[k]*uPow[k];}`,
      fragmentShader: `${COMMON}varying vec2 u;varying vec3 vC;void main(){float f=max(1.-length(u),0.);gl_FragColor=paint(vC*${kind === 'headset' ? '.11' : '.085'}*f*f*(1.+.5*f));}`,
    })), 7);
    put(this.group, new THREE.Mesh(each, make({
      vertexShader: `${HEADER}attribute float i;varying vec2 u,g;varying vec3 vC;void main(){int k=int(i+.5);u=position.xy;vec3 p=local(k,vec3(u.x*(u.y>0.?3.:1.5),.01,u.y*3.2*(u.y>0.?1.:3.4)));g=p.xz;gl_Position=projectionMatrix*viewMatrix*vec4(p,1.);vC=uCol[k]*uPow[k];}`,
      fragmentShader: `${COMMON}varying vec2 u,g;varying vec3 vC;void main(){float T=uT*uCalm;float y=u.y>0.?u.y:u.y*.9;float glit=pow(.5+.5*sin(g.x*9.+sin(g.y*7.-T*1.7)*2.4+T*.6),3.)*pow(.5+.5*sin(g.y*21.+sin(g.x*5.+T)*2.-T*2.3),2.);
       float pool=exp(-dot(u*vec2(1.3,1.),u*vec2(1.3,1.))*9.)*.16;float path=u.y<0.?exp(-u.x*u.x*26.)*(1.+u.y)*glit*.5:0.;
       gl_FragColor=paint(vC*(pool*(.6+.8*glit)+path)*smoothstep(-.02,.25,shore(g)));}`,
    })), 5);

    // ------------------------------------------------------------ the roots
    const near = 0.265 * file.out; // the nearest are just beyond the bank; steps are even to the eye, not to the ruler
    const spot = (n: number) => [roots.nodes[n]![0], near * (file.out / near) ** roots.nodes[n]![1]] as const;
    const ea: number[] = [];
    const eb: number[] = [];
    for (const [i, j] of roots.edges) {
      ea.push(...spot(i), ...spot(j));
      eb.push(roots.nodes[i]![1], roots.nodes[j]![1], roots.nodes[j]![2], roots.tips.includes(j) || roots.tips.includes(i) ? 1 : 0);
    }
    const VIEW = `
     vec3 deep(vec2 g){float T=uT*uCalm;float an=g.x*${file.spread.toFixed(3)};vec2 p=g.y*vec2(sin(an),cos(an));vec3 w=vec3(p.x+.04*sin(p.y*3.3+T*.8)*(1.+p.y*.04),0.,p.y+.032*sin(p.x*4.2-T*.7));
      float r=log(max(g.y,${near.toFixed(3)})/${near.toFixed(3)})/log(${(file.out / near).toFixed(4)}),k=smoothstep(r*.5,r*.5+.5,uRise);if(k<=0.)return w;      // at the very end: out of the water, and up
      float el=mix(.66,.07,r),az=g.x*1.25+.02*sin(T*.13+r*9.);vec3 up=vec3(0.,${file.eye.toFixed(2)},0.)+28.*vec3(cos(el)*sin(az),sin(el),cos(el)*cos(az));vec3 m=mix(w,up,k);m.y+=3.2*sin(3.1416*k);return m;}
     vec3 lit(float r,float own){float T=uT*uCalm;vec3 c=vec3(0.);float most=0.,k=0.;for(int s=0;s<8;s++){float me=mod(floor(own/exp2(float(s))+.001),2.);c+=uCol[s]*uRoot[s]*me;most=max(most,uRoot[s]*me);k+=me;}
      float wave=pow(.5+.5*sin(r*9.-T*.9),9.);float hot=.5+3.2*wave;      // light climbing from your feet to the places
      c*=most/max(max(c.r,max(c.g,c.b)),1e-4);c=mix(c,vec3(.95,.93,1.)*most,smoothstep(3.,8.,k)*.3);return c*hot*${kind === 'headset' ? '.42' : '1.'}*smoothstep(2.+r*4.,5.+r*4.,uT);}`;
    const g = strip(12);
    inst(g, 'a', ea, 4);
    inst(g, 'b', eb, 4);
    g.instanceCount = roots.edges.length;
    put(this.group, new THREE.Mesh(g, make({
      vertexShader: `${HEADER}${LINE}${VIEW}attribute vec4 a,b;varying vec3 vC;varying float vE;
       vec2 bend(float t){float k=h1(a.x*3.1+a.w)-.5;vec2 p=mix(a.xy,a.zw,vec2(t*t*(3.-2.*t),t));return p+vec2(.10*k*sin(3.1416*t),0.);}
       void main(){float t=position.x;float th;ribbon(deep(bend(t)),deep(bend(t+.02)),0.,position.y,.0085+.008*b.w,gl_Position,th);vE=position.y;vC=lit(mix(b.x,b.y,t),b.z)*th*(.34+.75*b.w);
        if(max(vC.r,max(vC.g,vC.b))<.0008)gl_Position=vec4(2.,2.,2.,1.);}`,
      fragmentShader: `${COMMON}${ACROSS}varying vec3 vC;varying float vE;void main(){gl_FragColor=paint(vC*across(vE));}`,
    })), 3);
    const q = quad();
    inst(q, 'n', roots.nodes.flatMap((v, i) => [...spot(i), v[1], v[2]]), 4);
    q.instanceCount = roots.nodes.length;
    put(this.group, new THREE.Mesh(q, make({
      vertexShader: `${HEADER}${VIEW}attribute vec4 n;varying vec2 u;varying vec3 vC;void main(){u=position.xy;vec4 p=viewMatrix*vec4(deep(n.xy),1.);float d=-p.z;float s=max(.077,d*7./uRes.y);p.xy+=u*s;gl_Position=projectionMatrix*p;vC=lit(n.z,n.w)*1.1*min(1.,.077/s+.3);}`,
      fragmentShader: `${COMMON}varying vec2 u;varying vec3 vC;void main(){float r=dot(u,u);gl_FragColor=paint(vC*max(exp(-r*22.)*1.5+exp(-r*4.)*.12-.004,0.));}`,
    })), 4);
  }

  /** The middle of a place's light, for pointing at */
  centre(i: number): THREE.Vector3 {
    return this.at[i]!.clone().setY(1.15);
  }
  dispose(): void {
    dispose(this.group);
  }
}
