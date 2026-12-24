import '@fontsource/cormorant-garamond/300.css';
import '@fontsource/marcellus/400.css';
import './style.css';
import * as THREE from 'three';
import { FAR, parseSieveLight, SieveLight } from '../../../core/sieveLight';
import { sieve as lines } from '../copy';
import { bloomPicture } from './bloom';
import { FrameLog } from './frames';
import { Headset } from './headset';
import { buildLook, type Look, type LookKind } from './look';
import { numeralSheet } from './numerals';
import { landing, pick, reach } from './pick';
import { Sound } from './sound';
import { Shared } from './state';
import { whichWay, Words } from './words';

const EYE = 2.5; // metres: the computer's view is a little higher than a person's
const TARGET_FPS = 72;
const $ = <T extends HTMLElement>(id: string) => document.getElementById(id) as T;

async function start() {
  const canvas = $<HTMLCanvasElement>('c');
  const wanted = new URLSearchParams(location.search);
  const file = parseSieveLight(await (await fetch('./data/sieve-light.json')).json());
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, powerPreference: 'high-performance', multiviewStereo: wanted.has('multiview') } as THREE.WebGLRendererParameters);
  const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const rules = new SieveLight(file);
  const shared = new Shared(file, calm);
  const sound = new Sound(file);
  const words = new Words($('say'));
  const scene = new THREE.Scene();
  const rig = new THREE.Group();
  const cam = new THREE.PerspectiveCamera(58, 1, 0.05, 700);
  cam.rotation.order = 'YXZ';
  rig.add(cam);
  scene.add(rig, words.mesh);
  const pillars = file.numbers.filter((m) => m.n <= file.count).map((m) => ({ n: m.n, x: m.pos[0], z: m.pos[1], height: m.height }));

  let now = 0;
  let started = false;
  let spoken = false;
  let singing = false;
  let lost = 0;
  let sinceCall = 0;

  // ------------------------------------------------------------ looks
  const numerals = numeralSheet(file);
  const built: Partial<Record<LookKind, Look>> = {};
  const look = (kind: LookKind): Look => {
    let l = built[kind];
    if (!l) {
      l = built[kind] = buildLook(kind, file, shared, renderer, numerals);
      scene.add(l.group);
    }
    for (const other of Object.values(built)) other.group.visible = other === l;
    return l;
  };
  // A headset's own browser gets the headset's look on the flat page too: the other is far too heavy for it.
  const asked = wanted.get('look');
  const flatKind: LookKind = asked === 'headset' || (asked !== 'desk' && /OculusBrowser/.test(navigator.userAgent)) ? 'headset' : 'desk';
  const picture = flatKind === 'desk' ? bloomPicture(renderer, scene, cam) : null;
  let ratio = Math.min(devicePixelRatio || 1, 1.75);
  const size = () => {
    if (renderer.xr.isPresenting) return;
    const [w, h] = [innerWidth, innerHeight];
    cam.aspect = w / h;
    cam.fov = w < h ? 74 : 58;
    cam.updateProjectionMatrix();
    renderer.setPixelRatio(ratio);
    renderer.setSize(w, h, false);
    picture?.size(w, h, ratio);
    (shared.uniforms.uRes!.value as THREE.Vector2).set(w * ratio, h * ratio);
  };
  addEventListener('resize', size);
  document.addEventListener('visibilitychange', () => { if (!renderer.xr.isPresenting) sound.rest(document.hidden); });

  // ------------------------------------------------------------ touching
  const touch = (n: number): boolean => {
    sound.wake();
    const events = rules.touch(n, now);
    if (!events.length) return false;
    for (const e of events) {
      if (e.kind === 'ring') shared.ripple(e.n, now, rules.cleared && events.some((x) => x.kind === 'beyond') ? 2.4 : 1);
      if (e.kind !== 'again') shared.touched(e.n, e.at, e.by);
      if (e.kind === 'again') spoken = singing = false;
    }
    sound.play(events, now);
    if (n !== 1) {
      started = true;
      words.hush();
    }
    return true;
  };

  // ------------------------------------------------------------ the flat view
  const eye = new THREE.Vector3(file.start.pos[0], EYE, file.start.pos[1]);
  const goal = eye.clone();
  let yaw = file.start.yaw;
  let pitch = 0.13;
  let yawTo = yaw;
  let pitchTo = pitch;
  let mouse: { x: number; y: number } | null = null;
  let drag: { x: number; y: number; yaw: number; pitch: number; far: number } | null = null;
  const caster = new THREE.Raycaster();
  const under = (x: number, y: number, slack: number) => {
    caster.setFromCamera(new THREE.Vector2((x / innerWidth) * 2 - 1, 1 - (y / innerHeight) * 2), cam);
    const { origin: o, direction: d } = caster.ray;
    return pick([o.x, o.y, o.z], [d.x, d.y, d.z], pillars, (n) => rules.ready(n, now), slack)?.n ?? 0;
  };
  const glide = (k: number) => {
    goal.x += Math.sin(yaw) * k;
    goal.z += Math.cos(yaw) * k;
    const r = Math.hypot(goal.x, goal.z) / file.roam_radius;
    if (r > 1) goal.set(goal.x / r, EYE, goal.z / r);
  };
  canvas.addEventListener('pointerdown', (e) => {
    sound.wake();
    canvas.setPointerCapture(e.pointerId);
    mouse = { x: e.clientX, y: e.clientY };
    drag = { ...mouse, yaw: yawTo, pitch: pitchTo, far: 0 };
  });
  canvas.addEventListener('pointermove', (e) => {
    document.body.classList.toggle('mouse', e.pointerType === 'mouse');
    mouse = { x: e.clientX, y: e.clientY };
    if (!drag) return;
    const dx = mouse.x - drag.x;
    const dy = mouse.y - drag.y;
    drag.far = Math.max(drag.far, Math.hypot(dx, dy));
    if (drag.far > 7) {
      yawTo = drag.yaw + dx * 0.0028;
      pitchTo = Math.max(-0.7, Math.min(1.2, drag.pitch + dy * 0.0028));
    }
  });
  canvas.addEventListener('pointerup', (e) => {
    if (drag && drag.far <= 7) {
      const n = under(e.clientX, e.clientY, e.pointerType === 'mouse' ? 0.04 : 0.065);
      if (n) touch(n);
    }
    drag = null;
    if (e.pointerType !== 'mouse') mouse = null;
  });
  canvas.addEventListener('pointercancel', () => (drag = null));
  canvas.addEventListener('pointerleave', () => (mouse = null));
  canvas.addEventListener('wheel', (e) => {
    e.preventDefault();
    glide(-Math.sign(e.deltaY) * Math.min(Math.abs(e.deltaY), 100) * 0.014);
  }, { passive: false });
  addEventListener('keydown', (e) => {
    if (e.target instanceof HTMLButtonElement) return;
    if (e.key === 'ArrowLeft') yawTo += 0.14;
    else if (e.key === 'ArrowRight') yawTo -= 0.14;
    else if (e.key === 'ArrowUp' || e.key === 'w') glide(1);
    else if (e.key === 'ArrowDown' || e.key === 's') glide(-1);
    else if (e.key === 'Enter' || e.key === ' ') touch(rules.calling(now));
    else return;
    e.preventDefault();
  });

  // ------------------------------------------------------------ the headset
  const headset = new Headset<number>(renderer, rig, scene, {
    aim: (o, d) => {
      const hit = pick(o, d, pillars, (n) => rules.ready(n, now));
      return hit && { what: hit.n, at: hit.at };
    },
    reach: (hand) => reach(hand, pillars, (n) => rules.ready(n, now)) || null,
    land: (x, z) => landing(x, z, file.roam_radius, pillars, (n) => rules.standing(n)),
    touch,
    moved: (x, z) => look('headset').place(x, z),
  });
  renderer.xr.enabled = true;
  renderer.xr.setReferenceSpaceType('local-floor');
  const enter = $<HTMLButtonElement>('enter-vr');
  const note = $('note');
  let frames = new FrameLog(TARGET_FPS);
  let entering = false;
  let session: XRSession | null = null;
  const tellPage = (t: string) => {
    note.textContent = t;
    note.hidden = !t;
  };
  enter.addEventListener('click', async () => {
    if (session || entering || !navigator.xr) return;
    entering = true;
    sound.wake();
    tellPage('');
    try {
      const s = await navigator.xr.requestSession('immersive-vr', { requiredFeatures: ['local-floor'], optionalFeatures: ['hand-tracking', 'layers'] });
      session = s;
      s.addEventListener('visibilitychange', () => sound.rest(s.visibilityState === 'hidden'));
      s.addEventListener('end', () => {
        sound.rest(document.hidden);
        session = null;
        headset.leave();
        // carry on from where the visitor stood and faced
        eye.set(headset.head.x, EYE, headset.head.z);
        glideTo(eye);
        yaw = yawTo = headset.head.yaw;
        pitch = pitchTo = 0.13;
        detailed.set(NaN, 0, 0);
        look(flatKind);
        size();
        tellPage(frames.summary());
        enter.hidden = false;
      });
      look('headset').place(eye.x, eye.z);
      headset.arrive(eye.x, eye.z, yaw);
      cam.position.set(0, 0, 0);
      cam.rotation.set(0, 0, 0);
      frames = new FrameLog(TARGET_FPS);
      await renderer.xr.setSession(s);
      renderer.xr.setFoveation(0.5);
      const rate = s as XRSession & { supportedFrameRates?: Float32Array; updateTargetFrameRate?(r: number): Promise<void> };
      if (rate.supportedFrameRates?.includes(TARGET_FPS)) void rate.updateTargetFrameRate?.(TARGET_FPS).catch(() => {});
      enter.hidden = true;
      if (!started) words.say(lines.lookVr(), now, 12);
    } catch (e) {
      tellPage(`This headset would not start VR (${e instanceof Error ? e.message : String(e)}). The scene still works here.`);
      if (session) void session.end().catch(() => {});
      else look(flatKind);
    } finally {
      entering = false;
    }
  });
  const glideTo = (p: THREE.Vector3) => {
    const r = Math.max(1, Math.hypot(p.x, p.z) / file.roam_radius);
    p.set(p.x / r, EYE, p.z / r);
    goal.copy(p);
  };

  // ------------------------------------------------------------ time
  const wisp = $('wisp');
  const fwd = new THREE.Vector3();
  const up = new THREE.Vector3();
  const detailed = eye.clone(); // where the detail was last chosen for
  const step = (dt: number, frame?: XRFrame) => {
    now += dt;
    const inside = renderer.xr.isPresenting;
    let over = 0;
    if (inside) {
      if (frame) headset.update(frame);
      over = headset.over ?? 0;
      const v = renderer.xr.getCamera().cameras[0]?.viewport;
      if (v && v.w > 0) (shared.uniforms.uRes!.value as THREE.Vector2).set(v.z, v.w);
    } else {
      const k = 1 - Math.exp(-dt * 7);
      yaw += (yawTo - yaw) * k;
      pitch += (pitchTo - pitch) * k;
      eye.lerp(goal, 1 - Math.exp(-dt * 2.2));
      rig.position.set(eye.x, 0, eye.z);
      if (!(detailed.distanceTo(eye) < 1.5)) {
        detailed.copy(eye);
        look(flatKind).place(eye.x, eye.z);
      }
      rig.rotation.set(0, yaw + Math.PI, 0);
      cam.position.set(0, EYE, 0);
      cam.rotation.set(pitch, 0, 0);
      rig.updateMatrixWorld(true);
      over = mouse && !(drag && drag.far > 7) ? under(mouse.x, mouse.y, 0.04) : 0;
      wisp.style.transform = `translate(${mouse?.x ?? -99}px,${mouse?.y ?? -99}px) scale(${over ? 1.7 : 1})`;
    }
    shared.sync(rules, now, dt, over);
    const head = inside ? headset.head : { x: eye.x, y: EYE, z: eye.z, yaw };

    // what calls, calls: softly, from where it stands
    const calling = rules.calling(now);
    sinceCall = calling ? sinceCall + dt : 3;
    if (sinceCall > 4) {
      sinceCall = 0;
      sound.call(calling);
    }
    if (now > rules.lineAt && !spoken) {
      spoken = true;
      words.say(lines.who(), now, 7);
    }
    if (now > rules.finaleAt && rules.finaleAt < FAR && !singing) {
      singing = true;
      sound.sing(true);
    }
    const p = pillars[calling - 1];
    const half = inside ? 0.75 : Math.atan(Math.tan((cam.fov * Math.PI) / 360) * cam.aspect) * 0.92;
    const way = p && started ? whichWay(head.yaw, p.x - head.x, p.z - head.z, half) : null;
    lost = way ? lost + dt : 0;
    if (way && lost > 3) {
      lost = -9;
      words.say(way, now, 5);
    }
    words.update(now, dt, inside ? head : null);
    if (inside) fwd.set(Math.sin(head.yaw), 0, Math.cos(head.yaw));
    else cam.getWorldDirection(fwd);
    sound.listen(head, fwd, up.set(0, 1, 0));
  };
  let before = 0;
  let sum = 0;
  let count = 0;
  let still = false;
  renderer.setAnimationLoop((t: number, frame?: XRFrame) => {
    const raw = (t - before) / 1000;
    before = t;
    if (still && !renderer.xr.isPresenting) return;
    step(Math.min(Math.max(raw, 0), 0.05), frame);
    if (renderer.xr.isPresenting) {
      frames.frame(t);
      renderer.render(scene, cam);
      return;
    }
    draw();
    // a computer that cannot keep up gets a slightly softer picture instead of a stutter
    if (raw < 0.5 && now > 3) {
      sum += raw;
      if (++count === 50) {
        if (sum / 50 > 0.024 && ratio > 0.7) {
          ratio = Math.max(0.7, ratio * 0.82);
          size();
        }
        sum = count = 0;
      }
    }
  });
  const draw = () => (picture && !renderer.xr.isPresenting ? picture.render(now) : renderer.render(scene, cam));

  size();
  look(flatKind);
  rules.begin(0);
  words.say(lines.look(), 0, 20);
  const offerVr = async () => {
    const there = !!(await navigator.xr?.isSessionSupported('immersive-vr').catch(() => false));
    if (session || entering) return;
    if (there) {
      look('headset'); // ready beforehand, so that stepping in does not wait
      look(flatKind);
    }
    enter.hidden = !there;
  };
  await offerVr();
  // a headset can be plugged in or switched on while the page is open
  navigator.xr?.addEventListener('devicechange', () => void offerVr());

  // For tests and for taking stills: read the state, and move the clock by hand.
  Object.assign(window, {
    __sieve: {
      state: () => ({
        now, standing: pillars.filter((p) => p.n > 1 && rules.standing(p.n)).map((p) => p.n), calling: rules.calling(now), beyond: now > rules.birth[file.beyond]!, risen: now > rules.finaleAt,
        words: words.text, xr: renderer.xr.isPresenting, head: headset.head, eye: eye.toArray(), yaw, over: renderer.xr.isPresenting ? (headset.over ?? 0) : 0, look: Object.values(built).find((l) => l.group.visible)?.kind,
      }),
      go: (s: number) => { for (let i = 0; i < s * 20; i++) step(0.05); },
      touch,
      turnTo: (y: number, p: number) => { yaw = yawTo = y; pitch = pitchTo = p; },
      leave: () => session?.end(),
      stand: (x: number, z: number) => headset.stand(x, z),
      still: () => { still = true; },
      picture: () => { step(0.01); draw(); return canvas.toDataURL('image/png'); },
      cost: () => { renderer.info.autoReset = false; renderer.info.reset(); renderer.render(scene, cam); const { calls, triangles, points } = renderer.info.render; renderer.info.autoReset = true; return { calls, triangles, points }; },
    },
  });
}

start().catch((e: unknown) => {
  const note = $('note');
  note.textContent = `The scene could not start: ${e instanceof Error ? e.message : String(e)}`;
  note.hidden = false;
});
