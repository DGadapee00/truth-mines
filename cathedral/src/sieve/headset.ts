import * as THREE from 'three';
import type { SieveLightFile } from '../../../core/sieveLight';
import { landing, pick, reach, type Pillar } from './pick';

export interface HeadsetApp {
  file: SieveLightFile;
  pillars: readonly Pillar[];
  standing(n: number): boolean;
  /** Standing, and grown enough to answer */
  ready(n: number): boolean;
  touch(n: number): boolean;
  /** The visitor is somewhere else now */
  moved(x: number, z: number): void;
}

interface Hand {
  ray: THREE.Group;
  grip: THREE.Group;
  source: XRInputSource | null;
  /** The pillar this hand points at */
  over: number;
  /** The pillar this hand is inside, so that one reach is one touch */
  inside: number;
  turned: boolean;
  aiming: boolean;
  wisp: THREE.Mesh;
  ember: THREE.Mesh;
}

export interface Head {
  x: number;
  y: number;
  z: number;
  yaw: number;
}

const SNAP = Math.PI / 6;
const FARTHEST = 16; // metres a teleport can reach
const o = new THREE.Vector3();
const d = new THREE.Vector3();
const m4 = new THREE.Matrix4();

/**
 * Hands and feet in the headset. A trigger (or a pinch) touches what is pointed at, and so does reaching into
 * a pillar. Stick forward aims a teleport and letting go lands; stick sideways turns 30 degrees. Nothing here
 * moves or turns the visitor unless they asked (CLAUDE.md rule 6).
 */
export class Headset {
  head: Head = { x: 0, y: 1.6, z: 0, yaw: 0 };
  over = 0;
  private readonly hands: Hand[];
  private readonly landingRing: THREE.Mesh;
  private target: [number, number] | null = null;

  constructor(private readonly renderer: THREE.WebGLRenderer, private readonly rig: THREE.Group, scene: THREE.Scene, private readonly app: HeadsetApp) {
    const glow = (strength: number) => new THREE.ShaderMaterial({
      transparent: true, depthTest: false, depthWrite: false, blending: THREE.AdditiveBlending, uniforms: { k: { value: strength } },
      vertexShader: 'varying vec2 u;void main(){u=position.xy;vec4 q=modelViewMatrix*vec4(0.,0.,0.,1.);q.xy+=position.xy*length(modelMatrix[0].xyz);gl_Position=projectionMatrix*q;}',
      fragmentShader: 'varying vec2 u;uniform float k;void main(){float r=length(u);float f=max(1.-r,0.);gl_FragColor=vec4(mix(vec3(.5,.68,1.),vec3(1.),exp(-r*r*40.))*(exp(-r*r*70.)+.35*f*f*f)*k,1.);}',
    });
    const plane = new THREE.PlaneGeometry(2, 2);
    this.hands = [0, 1].map((i) => {
      const ray = renderer.xr.getController(i);
      const grip = renderer.xr.getControllerGrip(i);
      const wisp = new THREE.Mesh(plane, glow(1));
      const ember = new THREE.Mesh(plane, glow(0.55));
      wisp.renderOrder = ember.renderOrder = 19;
      wisp.frustumCulled = ember.frustumCulled = false;
      ember.scale.setScalar(0.09);
      wisp.visible = ember.visible = false;
      ray.add(ember);
      scene.add(wisp);
      rig.add(ray, grip);
      const h: Hand = { ray, grip, source: null, over: 0, inside: 0, turned: false, aiming: false, wisp, ember };
      const events = ray as unknown as THREE.EventDispatcher<{ connected: { data: XRInputSource }; disconnected: object; selectstart: object }>;
      events.addEventListener('connected', (e) => (h.source = e.data));
      events.addEventListener('disconnected', () => (h.source = null));
      events.addEventListener('selectstart', () => {
        this.point(h);
        if (h.over) this.touch(h, h.over);
      });
      return h;
    });
    this.landingRing = new THREE.Mesh(
      new THREE.PlaneGeometry(1.5, 1.5).rotateX(-Math.PI / 2),
      new THREE.ShaderMaterial({
        transparent: true, depthTest: false, depthWrite: false, blending: THREE.AdditiveBlending,
        vertexShader: 'varying vec2 u;void main(){u=uv*2.-1.;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
        fragmentShader: 'varying vec2 u;void main(){float r=length(u);gl_FragColor=vec4(vec3(.62,.78,1.)*(exp(-pow((r-.7)*16.,2.))+.35*exp(-pow((r-.45)*16.,2.))+.16*max(1.-r,0.)),1.);}',
      }),
    );
    this.landingRing.renderOrder = 18;
    this.landingRing.visible = false;
    scene.add(this.landingRing);
  }

  /** Stand the visitor here, facing this way, wherever they are in their room */
  arrive(x: number, z: number, yaw: number): void {
    this.rig.position.set(x, 0, z);
    this.rig.rotation.set(0, yaw + Math.PI, 0);
    this.rig.updateMatrixWorld(true);
    this.head = { x, y: this.head.y, z, yaw }; // until the headset first says where the head is
    for (const h of this.hands) h.inside = h.over = 0;
  }

  leave(): void {
    this.over = 0;
    this.target = null;
    this.landingRing.visible = false;
    for (const h of this.hands) {
      h.wisp.visible = h.ember.visible = h.aiming = h.turned = false;
      h.over = h.inside = 0;
    }
  }

  update(frame: XRFrame): void {
    const space = this.renderer.xr.getReferenceSpace();
    const pose = space && frame.getViewerPose(space);
    if (pose) this.readHead(pose.transform.matrix);
    this.over = 0;
    this.landingRing.visible = false;
    for (const h of this.hands) {
      this.sticks(h);
      const on = !!h.source;
      h.ember.visible = on;
      if (!on) {
        h.wisp.visible = false;
        h.over = h.inside = 0;
        continue;
      }
      this.point(h);
      if (h.over && (!this.over || h.source!.handedness === 'right')) this.over = h.over;
      this.reachIn(h);
    }
  }

  private readHead(local: Float32Array): void {
    this.rig.updateMatrixWorld(true);
    m4.multiplyMatrices(this.rig.matrixWorld, m4.fromArray(local));
    const e = m4.elements;
    this.head = { x: e[12]!, y: e[13]!, z: e[14]!, yaw: Math.atan2(-e[8]!, -e[10]!) };
  }

  /** Put the wisp where this hand points, and note what is there */
  private point(h: Hand): void {
    h.ray.updateWorldMatrix(true, false);
    o.setFromMatrixPosition(h.ray.matrixWorld);
    d.set(0, 0, -1).transformDirection(h.ray.matrixWorld);
    const hit = h.aiming ? null : pick([o.x, o.y, o.z], [d.x, d.y, d.z], this.app.pillars, (n) => this.app.ready(n));
    h.over = hit?.n ?? 0;
    const down = d.y < -0.02 ? -o.y / d.y : Infinity;
    if (hit) h.wisp.position.set(...hit.at);
    else h.wisp.position.copy(o).addScaledVector(d, Math.min(down, 5));
    h.wisp.scale.setScalar((0.035 + 0.022 * h.wisp.position.distanceTo(o)) * (hit ? 1.5 : 1));
    h.wisp.visible = !h.aiming;
    if (h.aiming) {
      const far = Math.min(down, FARTHEST);
      const flat = Math.hypot(d.x, d.z) || 1;
      const t = Number.isFinite(down) && down * flat <= FARTHEST ? down : far / flat;
      this.target = landing(o.x + d.x * t, o.z + d.z * t, this.app.file.roam_radius, this.app.pillars, (n) => this.app.standing(n));
      this.landingRing.position.set(this.target[0], 0.02, this.target[1]);
      this.landingRing.visible = true;
    }
  }

  private reachIn(h: Hand): void {
    const at = h.grip.visible ? h.grip : h.ray;
    at.updateWorldMatrix(true, false);
    o.setFromMatrixPosition(at.matrixWorld);
    const n = reach([o.x, o.y, o.z], this.app.pillars, (k) => this.app.ready(k));
    if (n && n !== h.inside) this.touch(h, n);
    h.inside = n;
  }

  private touch(h: Hand, n: number): void {
    if (!this.app.touch(n)) return;
    const motor = h.source?.gamepad?.hapticActuators?.[0] as { pulse?(strength: number, ms: number): unknown } | undefined;
    motor?.pulse?.(0.55, 90);
  }

  private sticks(h: Hand): void {
    const axes = h.source?.gamepad?.axes;
    const x = axes ? (axes[2] ?? axes[0] ?? 0) : 0;
    const y = axes ? (axes[3] ?? axes[1] ?? 0) : 0;
    if (h.aiming) {
      if (y > -0.35) {
        h.aiming = false;
        if (this.target && h.source) this.stand(...this.target);
        this.target = null;
      }
      return;
    }
    if (Math.abs(x) < 0.35) h.turned = false;
    if (y < -0.7 && Math.abs(x) < 0.6 && !this.hands.some((k) => k.aiming)) h.aiming = true;
    else if (Math.abs(x) > 0.7 && !h.turned) {
      h.turned = true;
      this.turn(x > 0 ? -SNAP : SNAP);
    }
  }

  /** The head, not the middle of the room, lands on the spot */
  stand(x: number, z: number): void {
    this.rig.position.x += x - this.head.x;
    this.rig.position.z += z - this.head.z;
    this.head = { ...this.head, x, z };
    this.app.moved(x, z);
  }

  /** Turn on the spot, about the head */
  private turn(a: number): void {
    const dx = this.rig.position.x - this.head.x;
    const dz = this.rig.position.z - this.head.z;
    this.rig.position.x = this.head.x + dx * Math.cos(a) + dz * Math.sin(a);
    this.rig.position.z = this.head.z - dx * Math.sin(a) + dz * Math.cos(a);
    this.rig.rotation.y += a;
    this.head = { ...this.head, yaw: this.head.yaw + a };
  }
}
