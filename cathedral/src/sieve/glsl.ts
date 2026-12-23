import { BlendFactors } from './blend';

/**
 * The shader code both looks share. `HEAD` picks the headset look: no bloom pass follows it, so each
 * light is painted ready for the display (tone and gamma here) and lights are laid over each other
 * like a photographic screen, which brightens without ever burning out to flat white.
 */
export const RINGS = 6;
export const blending = BlendFactors;

export const COMMON = /* glsl */ `
precision highp float; precision highp sampler2D;
uniform sampler2D uS; uniform float uT,uFin,uCalm,uOpen; uniform vec2 uRes;
vec4 st(float n){return texelFetch(uS,ivec2(int(n+.5),0),0);}    // birth, death, glow, touched
vec4 pl(float n){return texelFetch(uS,ivec2(int(n+.5),1),0);}    // x, z, height, calling
vec3 taker(float n){return texelFetch(uS,ivec2(int(n+.5),2),0).rgb;}
float h1(float x){return fract(sin(x*127.1)*43758.5453);}
const float DIS=2.6;                                              // seconds a pillar takes to come apart
#if HEAD
vec4 paint(vec3 c){c=max(c,0.)*1.35;c=clamp((c*(2.51*c+.03))/(c*(2.43*c+.59)+.14),0.,1.);return vec4(pow(c,vec3(1./2.2))*uOpen,1.);}
#else
vec4 paint(vec3 c){return vec4(c,1.);}
#endif
// a fallen number can be woken for a while: it shows in its taker's colour
float ghost(vec4 s){float a=uT-s.w;return step(s.y+1.,s.w)*smoothstep(0.,.7,a)*(1.-smoothstep(7.,10.,a));}
float flash(vec4 s,float k){return exp(-max(uT-s.w,0.)*k)*step(s.w,uT);}
float grown(float n){float g=clamp((uT-st(n).x)/3.2,0.,1.);return 1.-pow(1.-g,4.);}
// at the end the primes rise; 121 is not one
float tall(float n,float h){return h*(1.+uFin*step(1.5,n)*step(n,120.5)*(1.1+.5*h1(n)));}
`;

/** One point on one thread: t up the pillar, strand s of c, the thread's phase and spread */
export const WEAVE = /* glsl */ `
vec3 weave(float n,float t,float s,float c,float ph,float sp){
  vec4 p=pl(n);float T=uT*uCalm;float prime=step(c,1.5);
  float hh=mix(p.z,tall(n,p.z),prime);float girth=.5+.085*p.z;
  float foot=smoothstep(0.,.16,t);
  float R=step(1.5,c)*(.1+.05*c)*girth*(.25+.75*foot)*(1.-.35*smoothstep(.55,.95,t));
  float a=6.2832*s/c+t*(3.+p.z*.75)+T*.16+n;
  float r=girth*sp*(.05+.12*foot*sin(3.1416*min(t*1.05,1.))+prime*.05);
  float b=ph*6.2832+t*(5.-prime*2.)*(.7+.6*h1(ph+n))-T*.12;
  float crown=pow(t,5.)*(.18+.62*sp)*girth*(1.+.12*sin(T*.7+ph*9.+n));
  vec2 q=R*vec2(cos(a),sin(a))+(r+crown)*vec2(cos(b),sin(b));
  q+=.05*t*t*p.z*.35*vec2(sin(T*.42+n*1.7),cos(T*.36+n*2.3));
  float y=t*hh-pow(t,9.)*(.1+.5*sp)*girth*.8;
  return vec3(p.x+q.x,y*grown(n)+.015,p.y+q.y);
}
float fray(float t,float ph){return (1.-t)*.62+h1(ph*3.7)*.38;}   // when, as it comes apart, this bit lets go
`;

/** A flat thing that faces the viewer but stays upright, even when the head tilts */
export const UPRIGHT = /* glsl */ `
vec3 camAt(){return (inverse(viewMatrix)*vec4(0.,0.,0.,1.)).xyz;}
vec3 upright(vec3 c,vec2 off){vec2 d=normalize(c.xz-camAt().xz);return c+vec3(-d.y*off.x,off.y,d.x*off.x);}
`;

export const RIPPLES = (speed: number) => /* glsl */ `
uniform vec4 uRip[${RINGS}]; uniform vec3 uRipC[${RINGS}];
float ring(vec2 p,int i,out float d){d=distance(p,uRip[i].xy);float a=uT-uRip[i].z;if(a<0.||a>9.)return 0.;
  float x=d-a*${speed.toFixed(3)};return exp(-x*x*1.6)*exp(-a*.32)*uRip[i].w;}
`;

export const NOISE = /* glsl */ `
float hh3(vec3 p){p=fract(p*.3183+.1);p*=17.;return fract(p.x*p.y*p.z*(p.x+p.y+p.z));}
float ns(vec3 x){vec3 i=floor(x),f=fract(x);f=f*f*(3.-2.*f);
 return mix(mix(mix(hh3(i),hh3(i+vec3(1,0,0)),f.x),mix(hh3(i+vec3(0,1,0)),hh3(i+vec3(1,1,0)),f.x),f.y),
 mix(mix(hh3(i+vec3(0,0,1)),hh3(i+vec3(1,0,1)),f.x),mix(hh3(i+vec3(0,1,1)),hh3(i+vec3(1,1,1)),f.x),f.y),f.z);}
`;

export const SKY = (octaves: number) => /* glsl */ `
float fbm(vec3 p){float a=.5,s=0.;for(int i=0;i<${octaves};i++){s+=a*ns(p);p=p*2.03+7.1;a*=.5;}return s;}
float band(vec3 d){float x=dot(d,normalize(vec3(.35,.8,-.5)))-.25;return exp(-x*x*7.);}
vec3 sky(vec3 d,float T,float fin){
  float y=max(d.y,0.);
  vec3 c=mix(vec3(.006,.015,.05),vec3(.0025,.004,.016),pow(y,.5));
  vec3 w=d*2.1+vec3(T*.004,0,0);float w1=fbm(w);float f=fbm(w*1.3+w1*2.2+3.);
  float m=smoothstep(.3,.95,f)*(.3+1.5*band(d));
  c+=m*mix(vec3(.02,.05,.16),vec3(.13,.04,.16),smoothstep(.25,.75,w1))*(1.+fin*1.4);
  c+=pow(max(1.-y,0.),14.)*vec3(.008,.028,.07)*(1.+fin);
  return c;}
`;
