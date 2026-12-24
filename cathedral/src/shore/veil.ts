import * as THREE from 'three';
import { put } from './glsl';

/**
 * Between the shore and a place: the light you chose swells until there is only its glow, and the place is there when it
 * thins. Nothing moves; it is only light that comes and goes, never brighter than a lamp seen through mist.
 */
export class Veil {
  private readonly u = { uV: { value: 0 }, uD: { value: new THREE.Vector3(0, 0, 1) }, uC: { value: new THREE.Color(1, 1, 1) }, uBare: { value: 0 } };
  readonly mesh: THREE.Mesh;
  constructor(head: boolean) {
    this.mesh = new THREE.Mesh(new THREE.SphereGeometry(50, 32, 24), new THREE.ShaderMaterial({
      side: THREE.BackSide, transparent: true, depthTest: false, depthWrite: false, uniforms: this.u,
      vertexShader: 'varying vec3 d;void main(){d=position;gl_Position=projectionMatrix*vec4(mat3(viewMatrix)*position,1.);}',
      fragmentShader: `uniform float uV;uniform vec3 uD,uC;varying vec3 d;void main(){float a=acos(clamp(dot(normalize(d),uD),-1.,1.));
        float reach=uV*4.2;float in0=smoothstep(reach,reach*.45-.02,a)*smoothstep(0.,.12,uV);
        vec3 c=uC*(.10+.30*exp(-a*a*1.6)*(1.-.5*uV))+vec3(1.,.95,.88)*.35*exp(-a*a*14.)*(1.-uV);
        gl_FragColor=vec4(c*${head ? '1.' : '.6'},in0);}`,
    }));
    put(new THREE.Group(), this.mesh, 25);
    this.mesh.visible = false;
  }
  /** How much of it there is, 0 to 1; towards which light, and its colour */
  set(v: number, to?: { x: number; y: number; z: number }, hue?: readonly [number, number, number]): void {
    this.u.uV.value = v;
    this.mesh.visible = v > 0.001;
    if (to) this.u.uD.value.set(to.x, to.y, to.z).normalize();
    if (hue) this.u.uC.value.setRGB(...hue);
  }
}
