import '@fontsource/cormorant-garamond/300.css';
import '@fontsource/marcellus/400.css';
import './style.css';
import * as THREE from 'three';
import { memoryOf, parseShore, ShoreStory, type Place } from '../../../core/shore';
import { parseInk } from '../../../core/writing';
import { bloomPicture } from '../sieve/bloom';
import { FrameLog } from '../sieve/frames';
import { Headset } from '../sieve/headset';
import type { V3 } from '../sieve/pick';
import { Choice, Choices } from './choices';
import { uniforms, type LookKind } from './glsl';
import { Ground } from './ground';
import { Ink, type Text } from './ink';
import { smooth, type World } from './kit';
import { Lights } from './lights';
import { Reading, type Frame } from './reading';
import { Bells } from './sound';
import { Strokes } from './strokes';
import { Tale } from './tale';
import { Veil } from './veil';
import { Visits, type Look3, type Stand, type Visit } from './visit';
import { Voice } from './voice';

const TARGET_FPS = 72;
const $ = <T extends HTMLElement>(id: string) => document.getElementById(id) as T;
/** What each light sounds like, along the order they wake in */
const NOTES = [146.8, 165, 185, 220, 247.5, 277.2, 293.7, 330];
const [COMING, CLEARING] = [2.6, 3.2]; // seconds for a light to swell until it is all there is, and to thin again

type What = { choice: Choice } | { light: number } | { scene: unknown };

async function start() {
  const canvas = $<HTMLCanvasElement>('c');
  const wanted = new URLSearchParams(location.search);
  const json = async (f: string) => (await fetch(`./data/${f}`)).json() as Promise<unknown>;
  const [file, inkFile] = await Promise.all([json('shore.json').then(parseShore), json('ink.json').then(parseInk)]);
  const supported = async () => !!(await navigator.xr?.isSessionSupported('immersive-vr').catch(() => false));
  // Everything is painted one way for a headset and another for a computer. Where there is a headset, its way is used from the start.
  const asked = wanted.get('look');
  const kind: LookKind = asked === 'headset' || asked === 'desk' ? asked : /OculusBrowser/.test(navigator.userAgent) || (await supported()) ? 'headset' : 'desk';
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, powerPreference: 'high-performance' });
  const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const phone = matchMedia('(pointer: coarse)').matches;

  const scene = new THREE.Scene();
  const rig = new THREE.Group();
  const cam = new THREE.PerspectiveCamera(50, 1, 0.05, 700);
  cam.rotation.order = 'YXZ';
  rig.add(cam);
  const u = uniforms(calm);
  const ground = new Ground(kind, u);
  const ink = new Ink(kind, u, inkFile);
  const strokes = new Strokes(kind, u);
  const figure = new Strokes(kind, u);
  const veil = new Veil(kind === 'headset');
  scene.add(rig, ground.group, strokes.group, figure.group, ink.group, veil.mesh);
  const bells = new Bells();
  const voice = new Voice(ink, $('say'), !file.reviewed);
  const choices = new Choices(ink, $('words'), $('corner'));
  let now = 0;
  const world: World = { kind, u, ink, bells, strokes, tell: (html, secs) => voice.tell(html, now, secs), calm, phone };
  const visits = new Visits(world, renderer, (l, secs) => voice.tell(l.text, now, secs, l.draft));
  const inside = () => renderer.xr.isPresenting;
  const tall = () => !inside() && innerWidth < innerHeight;

  // ------------------------------------------------------------ which shore, and how far along it
  let store: Storage | null = null;
  try {
    store = localStorage;
  } catch {
    // a private window: what is done lasts as long as the page
  }
  const memory = memoryOf(store);
  const stories = file.shores.map((s) => new ShoreStory(s, memory));
  let which = memory.get('side') === '2' && file.shores.length > 1 ? 1 : 0;
  let act: 'shore' | 'coming' | 'there' | 'leaving' | 'crossing' = 'shore';
  let since = 0; // seconds in this act
  let visit: Visit | null = null;
  let going = -1; // the light being gone to or come back from
  let fresh: string | null = null;
  let built: ((flat: boolean, tall: boolean) => Visit) | null = null;
  let guesses: Choice[] = [];

  let lights!: Lights;
  let tale!: Tale;
  let labels: { title: Text; asks: Text; button: HTMLButtonElement; over: boolean }[] = [];
  let lit: number[] = [];
  let wide: number[] = [];
  let over: number[] = [];
  let come: number[] = [];
  let woke: number[] = [];
  const side = () => file.shores[which]!;
  const story = () => stories[which]!;

  const settle = () => {
    lights?.dispose();
    for (const l of labels) {
      l.title.drop();
      l.asks.drop();
      l.button.remove();
    }
    lights = new Lights(kind, u, file, side());
    scene.add(lights.group);
    const { places } = side();
    lit = places.map((p) => (story().done(p.id) ? 1 : 0));
    wide = places.map((p) => (story().awake(p.id) ? 1 : 0));
    over = places.map(() => 0);
    come = places.map(() => 0);
    woke = places.map(() => -1e3);
    labels = places.map((p, i) => {
      const at = lights.at[i]!;
      const button = document.createElement('button');
      button.innerHTML = `${p.title}: ${p.question}`;
      const l = { title: ink.text().say(p.title, { em: 0.4, ay: 1 }, 22, 'label'), asks: ink.text().say(p.question, { em: 0.34, ay: 0, colour: [0.8, 0.88, 1] }, 17), button, over: false };
      l.title.at(at.x, 4.5, at.z, null);
      l.asks.at(at.x, 4.32, at.z, null);
      button.addEventListener('click', () => call(i));
      button.addEventListener('focus', () => {
        l.over = button.matches(':focus-visible');
        if (l.over && !inside()) view.yawTo = clampYaw(p.turn * file.spread);
      });
      button.addEventListener('blur', () => (l.over = false));
      $('words').append(button);
      return l;
    });
    tale = new Tale(story(), which === 0, {
      get headset() { return inside(); },
      tell: (html, secs) => voice.tell(html, now, secs),
      offer,
      side: (id) => {
        const p = story().place(id);
        const off = Math.atan2(Math.sin(p.turn * file.spread - head().yaw), Math.cos(p.turn * file.spread - head().yaw));
        return Math.abs(off) < halfView() ? 0 : off;
      },
      rouse: (id) => {
        const i = places.findIndex((p) => p.id === id);
        woke[i] = now;
        bells.bell(note(i), 0.8);
        bells.bell(note(i) * 1.5, 0.35);
      },
      rise: () => {},
      bell: (hz, v) => bells.bell(hz, v),
    });
  };
  const note = (i: number) => NOTES[side().order.indexOf(side().places[i]!.id)]! * (which ? 1.122 : 1);
  const offer = (two: readonly [string, string] | null) => {
    for (const g of guesses) g.drop();
    guesses = [];
    if (!two) return;
    const under = inside() ? voice.under() : null;
    const h = head();
    const yaw = under?.yaw ?? h.yaw;
    const [s, c] = [Math.sin(yaw), Math.cos(yaw)];
    const far = 3.7;
    guesses = two.map((t, k) => {
      const g = choices.add(t, { em: 0.125, colour: [1, 0.8, 0.46], measure: tall() ? 16 : 14 }, () => {
        bells.wake();
        bells.bell(220 * (k ? 1.5 : 1.25), 0.4);
        tale.choose(k as 0 | 1);
      });
      const right = tall() ? 0 : (k - 0.5) * 2.1;
      const y = under ? under.y - 0.26 : tall() ? 1.25 - k * 0.42 : 1.05;
      return g.at((under?.x ?? h.x + far * s) - right * c, y, (under?.z ?? h.z + far * c) + right * s, yaw);
    });
  };

  // ------------------------------------------------------------ standing and looking
  const home: Stand = { x: 0, y: file.eye, z: 0, yaw: 0, pitch: 0.1, fov: 50, unit: 1 };
  let place: Stand = home;
  const view = { x: 0, y: file.eye, z: 0, yaw: 0, pitch: 0.1, yawTo: 0, pitchTo: 0.1 };
  const halfView = () => (inside() ? 0.7 : Math.atan(Math.tan((cam.fov * Math.PI) / 360) * cam.aspect) * 0.92);
  const clampYaw = (y: number) => (visit?.ground === null ? y : Math.max(place.yaw - 1.4, Math.min(place.yaw + 1.4, y)));
  const head = () => (inside() ? headset.head : { x: view.x, y: view.y, z: view.z, yaw: view.yaw });
  const standAt = (s: Stand, yaw = s.yaw) => {
    place = s;
    Object.assign(view, { x: s.x, y: s.y, z: s.z, yaw, yawTo: yaw, pitch: s.pitch, pitchTo: s.pitch });
    if (inside()) headset.arrive(s.x, s.z, yaw, s.unit);
    u.uW.value = inside() ? 1 / s.unit : 1;
    size();
    seat();
  };
  const picture = kind === 'desk' ? bloomPicture(renderer, scene, cam) : null;
  const least = phone ? 1.1 : 0.7;
  let ratio = Math.min(devicePixelRatio || 1, 1.75);
  const size = () => {
    if (inside()) return;
    const [w, h] = [innerWidth, innerHeight];
    cam.aspect = w / h;
    cam.fov = place === home ? (w < h ? 74 : 50) : place.fov;
    cam.updateProjectionMatrix();
    renderer.setPixelRatio(ratio);
    renderer.setSize(w, h, false);
    picture?.size(w, h, ratio);
    u.uRes.value.set(w * ratio, h * ratio);
  };
  addEventListener('resize', size);

  // ------------------------------------------------------------ the words that are always there
  const writing = choices.add('In writing', { em: 0.1, corner: true }, () => openTitles());
  const back = choices.add('Back to the shore', { em: 0.085, corner: true }, () => goHome());
  const cross = choices.add('Cross to the other shore', { em: 0.14, corner: true }, () => crossOver());
  /** In a headset they hang at your side: to your left, out of the way, and the way to the other shore behind you */
  const seat = () => {
    const hang = (c: Choice, turn: number, far: number, y: number) => {
      const yaw = place.yaw + turn;
      const k = place.unit;
      c.at(place.x + far * k * Math.sin(yaw), y * k, place.z + far * k * Math.cos(yaw), yaw, k);
    };
    hang(writing, 1.3, 2.6, 1.35);
    hang(back, visit?.done ? 0.62 : 0.95, 2.7, 1.15);
    hang(cross, Math.PI, 3.2, 1.6);
  };
  const reading = new Reading(ink, choices, figure, file, {
    opened: (p) => {
      memory.set(`read-${p.id}`, '1');
      bells.bell(330, 0.35);
      script(p, -1);
    },
    chime: (k) => {
      bells.bell([330, 370, 440, 495, 550, 660, 740, 880][(k - 1) % 8]!, 0.22);
      script(reading.place!, k - 1);
    },
    closed: () => {
      $('reading').textContent = '';
      bells.bell(220, 0.3);
      view.pitchTo = place.pitch;
      tale.at(1.5, () => tale.onward());
    },
  });
  /** The same words for a screen reader */
  const script = (p: Place, k: number) => {
    const { says, steps, questions } = p.words;
    const all = [...steps, ...questions.flat(), p.theorem];
    const el = document.createElement('p');
    el.innerHTML = k < 0 ? says : (all[k] ?? '');
    if (k < 0) $('reading').textContent = '';
    $('reading').append(el);
  };
  const found = () => stories.flatMap((s) => s.side.order.map((id) => s.place(id)).filter((p) => s.done(p.id)));
  const frame = (): Frame => {
    const h = head();
    const { distance, top, bottom } = file.reading;
    if (inside()) {
      // for eyes at another height, the whole of it hangs higher or lower
      const lift = Math.max(-0.45, Math.min(0.25, h.y - file.eye));
      return { x: h.x, z: h.z, yaw: h.yaw, distance, top: top + lift, bottom: bottom + lift * 0.5, tall: false };
    }
    const t = Math.tan((cam.fov * Math.PI) / 360);
    if (cam.aspect >= 1) return { x: h.x, z: h.z, yaw: h.yaw, distance: Math.max(distance, 1.98 / (t * cam.aspect)), top, bottom, tall: false };
    const d = Math.max(2.9, 1.36 / (t * cam.aspect));
    const half = d * t;
    return { x: h.x, z: h.z, yaw: h.yaw, distance: d, top: 2.3 + half * 0.78, bottom: 2.3 - half * 0.74, tall: true };
  };
  const openTitles = () => {
    if (act !== 'shore' || reading.open || !found().length) return;
    bells.wake();
    tale.hush();
    const f = frame();
    reading.list(found(), f);
    if (!inside()) view.pitchTo = Math.atan2((f.top + f.bottom) / 2 - 0.06 - view.y, f.distance);
  };

  // ------------------------------------------------------------ going somewhere, and coming back
  const call = (i: number) => {
    const p = side().places[i];
    if (!p || act !== 'shore' || reading.open || !story().awake(p.id)) return;
    bells.wake();
    tale.hush();
    tale.here = false;
    act = 'coming';
    since = 0;
    going = i;
    built = null;
    bells.bell(note(i));
    bells.bell(note(i) * 1.5, 0.5);
    bells.tone(55, 0, 0.2, 7, 0, 3);
    visits.prepare(p.id).then((b) => (built = b)).catch(() => {
      if (act !== 'coming' || going !== i) return;
      act = 'leaving';
      since = COMING + CLEARING * (1 - smooth(0, COMING, since));
      voice.tell('That light would not come. Try it again.', now, 6, false);
    });
  };
  const goHome = () => {
    if (act !== 'there') return;
    act = 'leaving';
    since = 0;
    voice.tell('', now, 0);
    bells.wake();
    bells.bell(note(going) * 1.5, 0.5);
    bells.bell(note(going), 0.6);
  };
  const crossOver = () => {
    if (act !== 'shore' || reading.open || !tale.crossable) return;
    bells.wake();
    bells.bell(110);
    bells.bell(165, 0.6);
    tale.hush();
    tale.here = false;
    act = 'crossing';
    since = 0;
  };
  const enter = () => {
    const p = side().places[going]!;
    voice.tell('', now, 0);
    visit = built!(!inside(), tall());
    if (visit.ground) ground.lay(visit.ground, renderer);
    if (visit.ground && p.id === 'bridges') u.uLands.value = 1;
    ground.group.visible = strokes.group.visible = !!visit.ground;
    if (visit.group) scene.add(visit.group);
    lights.group.visible = false;
    canvas.setAttribute('aria-label', visit.about);
    standAt(visit.stand);
    goal.x = view.x;
    goal.z = view.z;
  };
  const ashore = () => {
    if (visit) {
      visit.leave();
      if (visit.group) scene.remove(visit.group);
      visit = null;
    }
    strokes.clear();
    strokes.send();
    ground.lay({ bank: [5.2, 0.64], other: which }, renderer);
    ground.group.visible = lights.group.visible = true;
    strokes.group.visible = false;
    canvas.setAttribute('aria-label', 'A dark shore at night, with lights out on the water. Tab moves between them.');
    cross.text.say(which ? 'Cross to the first shore' : 'Cross to the other shore', {}, 24, 'label');
    cross.button.textContent = which ? 'Cross to the first shore' : 'Cross to the other shore';
    home.pitch = 0.1;
    const yaw = going >= 0 ? side().places[going]!.turn * file.spread : 0;
    standAt(home, yaw);
  };
  /** How much of the light there is now, and what follows when it has come or gone */
  const passage = (dt: number): number => {
    since += dt;
    const swap = act === 'coming' || act === 'leaving' || act === 'crossing';
    if (!swap) {
      return act === 'there' && since < CLEARING ? 1 - smooth(0, CLEARING, since) : act === 'shore' && since < CLEARING && now > CLEARING ? 1 - smooth(0, CLEARING, since) : 0;
    }
    if (since < COMING) return smooth(0, COMING, since);
    if (act === 'coming') {
      if (!built) return 1;
      enter();
      act = 'there';
      since = 0;
      return 1;
    }
    if (act === 'crossing') {
      which = 1 - which;
      memory.set('side', which ? '2' : '1');
      going = -1;
      settle();
    }
    ashore();
    act = 'shore';
    since = 0;
    tale.here = true;
    const f = fresh;
    fresh = null;
    tale.at(CLEARING, () => tale.greet(f));
    return 1;
  };

  // ------------------------------------------------------------ what a ray touches
  const v = new THREE.Vector3();
  const light = (o: V3, d: V3, slack: number): { what: What; at: V3 } | null => {
    let best = -1;
    let score = 1;
    side().places.forEach((p, i) => {
      if (!story().awake(p.id)) return;
      v.set(lights.at[i]!.x - o[0], 1.9 - o[1], lights.at[i]!.z - o[2]);
      const far = v.length();
      const off = Math.atan2(d[0], d[2]) - Math.atan2(v.x, v.z);
      const s = Math.hypot(Math.atan2(Math.sin(off), Math.cos(off)) / (0.105 + slack * 0.6), (Math.asin(d[1]) - Math.asin(v.y / far)) / (0.2 + slack));
      if (s < score) {
        score = s;
        best = i;
      }
    });
    if (best < 0) return null;
    const t = file.out * 0.97;
    return { what: { light: best }, at: [o[0] + d[0] * t, Math.max(0.05, o[1] + d[1] * t), o[2] + d[2] * t] };
  };
  const aim = (ray: Look3, near: number): { what: What; at: V3 } | null => {
    if (since < 1 && act !== 'shore') return null;
    const c = choices.aim(ray.o, ray.d, near > 40 ? 0.03 : 0.014);
    if (c) return { what: { choice: c.what }, at: c.at };
    if (act === 'shore' && !reading.open) return light(ray.o, ray.d, near > 40 ? 0.05 : 0.02);
    if (act !== 'there') return null;
    const hit = visit!.aim(ray, near);
    return hit && { what: { scene: hit.what }, at: hit.at };
  };
  const touch = (w: What): boolean => {
    bells.wake();
    if ('choice' in w) w.choice.act();
    else if ('light' in w) call(w.light);
    else return visit?.touch(w.scene) ?? false;
    return true;
  };

  // ------------------------------------------------------------ the flat page
  let mouse: { x: number; y: number } | null = null;
  let drag: { x: number; y: number; yaw: number; pitch: number; far: number; hand: boolean } | null = null;
  const caster = new THREE.Raycaster();
  const ndc = new THREE.Vector2();
  const rayAt = (x: number, y: number): Look3 => {
    caster.setFromCamera(ndc.set((x / innerWidth) * 2 - 1, 1 - (y / innerHeight) * 2), cam);
    return { o: caster.ray.origin.toArray(), d: caster.ray.direction.toArray() };
  };
  const finger = (e: PointerEvent) => (e.pointerType === 'mouse' ? 30 : 46);
  canvas.addEventListener('pointerdown', (e) => {
    bells.wake();
    canvas.setPointerCapture(e.pointerId);
    mouse = { x: e.clientX, y: e.clientY };
    const ray = rayAt(mouse.x, mouse.y);
    const hand = act === 'there' && !choices.aim(ray.o, ray.d) && visit!.grab(ray, finger(e));
    drag = { ...mouse, yaw: view.yawTo, pitch: view.pitchTo, far: 0, hand };
  });
  canvas.addEventListener('pointermove', (e) => {
    document.body.classList.toggle('mouse', e.pointerType === 'mouse');
    mouse = { x: e.clientX, y: e.clientY };
    if (!drag) return;
    const [dx, dy] = [mouse.x - drag.x, mouse.y - drag.y];
    drag.far = Math.max(drag.far, Math.hypot(dx, dy));
    if (drag.far <= 7) return;
    if (drag.hand) visit?.drag(rayAt(mouse.x, mouse.y));
    else {
      view.yawTo = clampYaw(drag.yaw + dx * 0.0028);
      view.pitchTo = Math.max(-0.9, Math.min(1.3, drag.pitch + dy * 0.0028));
    }
  });
  canvas.addEventListener('pointerup', (e) => {
    if (drag?.hand) visit?.drop();
    else if (drag && drag.far <= 7) {
      const hit = aim(rayAt(e.clientX, e.clientY), finger(e));
      if (hit) touch(hit.what);
    }
    drag = null;
    if (e.pointerType !== 'mouse') mouse = null;
  });
  canvas.addEventListener('pointercancel', () => {
    if (drag?.hand) visit?.drop();
    drag = null;
  });
  canvas.addEventListener('pointerleave', () => (mouse = null));
  canvas.addEventListener('wheel', (e) => {
    e.preventDefault();
    glide(-Math.sign(e.deltaY) * Math.min(Math.abs(e.deltaY), 100) * 0.014);
  }, { passive: false });
  /** Only where there is somewhere to walk */
  const glide = (k: number) => {
    if (inside() || act !== 'there') return;
    const to = visit!.land(goal.x + Math.sin(view.yaw) * k, goal.z + Math.cos(view.yaw) * k);
    if (to) [goal.x, goal.z] = to;
  };
  const goal = { x: 0, z: 0 };
  addEventListener('keydown', (e) => {
    if (e.target instanceof HTMLButtonElement && e.key !== 'Escape') return;
    if (e.key === 'Escape') {
      if (reading.open) reading.close();
      else goHome();
    } else if (act === 'there' && visit!.key(e.key)) bells.wake();
    else if (e.key === 'ArrowLeft') view.yawTo = clampYaw(view.yawTo + 0.14);
    else if (e.key === 'ArrowRight') view.yawTo = clampYaw(view.yawTo - 0.14);
    else if (e.key === 'ArrowUp') glide(1);
    else if (e.key === 'ArrowDown') glide(-1);
    else return;
    e.preventDefault();
  });
  document.addEventListener('visibilitychange', () => { if (!inside()) bells.rest(document.hidden); });

  // ------------------------------------------------------------ the headset
  const HAND = 42; // how near counts, in the picture a hand points at
  const headset = new Headset<What>(renderer, rig, scene, {
    aim: (o, d) => aim({ o, d }, HAND - 4),
    reach: (hand) => {
      const n = act === 'there' ? visit!.reach?.(hand) : null;
      if (n === null || n === undefined) return (reached = null);
      if (!reached || reached.scene !== n) reached = { scene: n };
      return reached;
    },
    touch,
    grab: (o, d) => act === 'there' && !choices.aim(o, d) && visit!.grab({ o, d }, HAND),
    drag: (o, d) => visit?.drag({ o, d }),
    drop: () => visit?.drop(),
    land: (x, z) => (act === 'there' ? visit!.land(x, z) : null),
    moved: (x, z) => visit?.moved(x, z),
  });
  let reached: { scene: unknown } | null = null;
  renderer.xr.enabled = true;
  renderer.xr.setReferenceSpaceType('local-floor');
  const enterVr = $<HTMLButtonElement>('enter-vr');
  let frames = new FrameLog(TARGET_FPS);
  let entering = false;
  let session: XRSession | null = null;
  const tellPage = (t: string) => {
    $('note').textContent = t;
    $('note').hidden = !t;
  };
  enterVr.addEventListener('click', async () => {
    if (session || entering || !navigator.xr) return;
    if (kind === 'desk') {
      // The headset appeared after the page was painted for a computer: paint it again for the headset.
      wanted.set('look', 'headset');
      location.search = wanted.toString();
      return;
    }
    entering = true;
    bells.wake();
    tellPage('');
    try {
      const s = await navigator.xr.requestSession('immersive-vr', { requiredFeatures: ['local-floor'], optionalFeatures: ['hand-tracking', 'layers'] });
      session = s;
      s.addEventListener('visibilitychange', () => bells.rest(s.visibilityState === 'hidden'));
      s.addEventListener('end', () => {
        bells.rest(document.hidden);
        const { yaw } = headset.head;
        session = null;
        reading.close();
        headset.leave();
        standAt(place, clampYaw(yaw));
        goal.x = view.x;
        goal.z = view.z;
        tellPage(frames.summary());
        enterVr.hidden = false;
      });
      reading.close();
      const { yaw } = view;
      headset.arrive(place.x, place.z, yaw, place.unit);
      u.uW.value = 1 / place.unit;
      cam.position.set(0, 0, 0);
      cam.rotation.set(0, 0, 0);
      frames = new FrameLog(TARGET_FPS);
      await renderer.xr.setSession(s);
      renderer.xr.setFoveation(0.5);
      const rate = s as XRSession & { supportedFrameRates?: Float32Array; updateTargetFrameRate?(r: number): Promise<void> };
      if (rate.supportedFrameRates?.includes(TARGET_FPS)) void rate.updateTargetFrameRate?.(TARGET_FPS).catch(() => {});
      enterVr.hidden = true;
      if (act === 'shore') {
        tale.hush();
        tale.at(2.5, () => tale.greet());
      }
    } catch (e) {
      tellPage(`This headset would not start VR (${e instanceof Error ? e.message : String(e)}). The shore still works here.`);
      if (session) void session.end().catch(() => {});
      else {
        headset.leave();
        standAt(place, view.yaw);
      }
    } finally {
      entering = false;
    }
  });

  // ------------------------------------------------------------ time
  const wisp = $('wisp');
  let overWhat: What | null = null;
  let hush = 0;
  let spoken = 0; // in a headset the words hang in front of the roots, which step back for them
  const step = (dt: number, xr?: XRFrame) => {
    now += dt;
    u.uT.value = now;
    if (inside()) {
      if (xr) headset.update(xr);
      overWhat = headset.over;
      const port = renderer.xr.getCamera().cameras[0]?.viewport;
      if (port && port.w > 0) u.uRes.value.set(port.z, port.w);
    } else {
      const k = 1 - Math.exp(-dt * 7);
      view.yaw += (view.yawTo - view.yaw) * k;
      view.pitch += (view.pitchTo - view.pitch) * k;
      if (visit && !visit.ground) {
        const g = 1 - Math.exp(-dt * 2.2);
        const [wx, wz] = [view.x, view.z];
        view.x += (goal.x - view.x) * g;
        view.z += (goal.z - view.z) * g;
        if (Math.floor(wx) !== Math.floor(view.x) || Math.floor(wz) !== Math.floor(view.z)) visit.moved(view.x, view.z);
      }
      rig.position.set(view.x, 0, view.z);
      rig.rotation.set(0, view.yaw + Math.PI, 0);
      cam.position.set(0, view.y, 0);
      cam.rotation.set(view.pitch, 0, 0);
      rig.updateMatrixWorld(true);
      overWhat = mouse && !(drag && drag.far > 7) ? (aim(rayAt(mouse.x, mouse.y), 30)?.what ?? null) : null;
      wisp.style.transform = `translate(${mouse?.x ?? -99}px,${mouse?.y ?? -99}px) scale(${overWhat ? 1.7 : 1})`;
    }

    // the light between here and there
    const full = passage(dt);
    if (going >= 0 || act === 'crossing') {
      const p = side().places[going];
      const yaw = act === 'crossing' || !p ? head().yaw : visit ? head().yaw : p.turn * file.spread;
      veil.set(full, now, v.set(Math.sin(yaw), 0.12, Math.cos(yaw)), p?.hue ?? [0.25, 0.4, 0.8]);
    } else veil.set(full, now);

    if (visit) {
      visit.step(dt, overWhat && 'scene' in overWhat ? overWhat.scene : null, head(), halfView());
      if (visit.done && going >= 0 && story().finish(side().places[going]!.id)) fresh = side().places[going]!.id;
      if (visit.done && !ended) seat();
      ended = visit.done;
    } else {
      ended = false;
      shoreStep(dt);
    }
    if (act === 'shore' && !reading.open) tale.step(dt);
    writing.live = act === 'shore' && !reading.open && !tale.asking && found().length > 0;
    back.live = act === 'there';
    cross.live = act === 'shore' && !reading.open && file.shores.length > 1 && tale.crossable;
    reading.update(dt);
    voice.update(now, inside() ? { ...headset.head, unit: place.unit, above: place.pitch < -0.2 } : null);
    choices.update(now, overWhat && 'choice' in overWhat ? overWhat.choice : null, !inside());
    ink.update(dt);
  };
  let ended = false;
  const shoreStep = (dt: number) => {
    const { pow, root } = lights.glow;
    const n = lit.reduce((a, x) => a + x, 0);
    const up = smooth(0, 13, tale.now - tale.roseAt);
    hush += ((reading.open ? 1 : tale.asking ? 0.45 : 0) - hush) * (1 - Math.exp(-dt * 1.8));
    u.uHush.value = hush;
    spoken += ((inside() && voice.text ? 1 : 0) - spoken) * (1 - Math.exp(-dt * 2));
    lights.u.uRise.value = up;
    u.uFin.value = (0.35 + (0.3 * n) / lit.length) * (1 - 0.45 * hush);
    const some = overWhat && 'light' in overWhat ? overWhat.light : labels.findIndex((l) => l.over);
    const all = Math.max(...come);
    side().places.forEach((p, i) => {
      const awake = story().awake(p.id);
      if (awake) wide[i]! += (1 - wide[i]!) * (1 - Math.exp(-dt * 0.8));
      if (act === 'shore' && story().done(p.id)) lit[i]! += (1 - lit[i]!) * (1 - Math.exp(-dt * 0.7));
      over[i]! += ((some === i && act === 'shore' ? 1 : 0) - over[i]!) * (1 - Math.exp(-dt * 4));
      come[i] = i === going && act === 'coming' ? smooth(0, COMING, since) : 0;
      const stir = Math.max(0, 1 - (now - woke[i]!) / 7);
      const other = come[i] ? 0 : all;
      const [w, l, o] = [wide[i]!, lit[i]!, over[i]!];
      const open = smooth(1, 4, now);
      pow[i] = (0.42 + 0.07 * (1 - l) * Math.sin(now * 1.6 + i * 2.4) * u.uCalm.value + 0.16 * l + 0.22 * o + 0.55 * stir * w + 1.5 * come[i]!) * w * (1 - 0.94 * other) * open * (1 - 0.95 * hush);
      root[i] = (0.022 + (0.15 * l) / Math.max(1, n * 0.55) + 0.13 * o + 0.16 * stir + 0.1 * up) * w * (1 - other) * (1 + come[i]!) * (1 - 0.9 * hush) * (1 - 0.72 * spoken);
      const label = labels[i]!;
      const seen = awake && act === 'shore' && !reading.open && since > 1 ? smooth(3, 5, now) * w : 0;
      label.title.show = seen * (some === i ? 1 : some >= 0 ? 0.2 : 0.5) * (1 - hush);
      label.asks.show = some === i ? seen * (1 - hush) : 0;
      label.asks.rate = label.title.rate = 4;
      label.button.hidden = !awake || act !== 'shore' || reading.open;
    });
  };

  let before = 0;
  let sum = 0;
  let count = 0;
  let held = false; // the clock is moved by hand
  const draw = () => (picture && !inside() ? picture.render(now) : renderer.render(scene, cam));
  renderer.setAnimationLoop((t: number, xr?: XRFrame) => {
    const raw = (t - before) / 1000;
    before = t;
    if (held && !inside()) return;
    step(Math.min(Math.max(raw, 0), 0.05), xr);
    if (inside()) {
      frames.frame(t);
      renderer.render(scene, cam);
      return;
    }
    draw();
    // a computer that cannot keep up gets a slightly softer picture instead of a stutter
    if (raw < 0.5 && now > 3) {
      sum += raw;
      if (++count === 50) {
        if (sum / 50 > (phone ? 0.036 : 0.024) && ratio > least) {
          ratio = Math.max(least, ratio * 0.82);
          size();
        }
        sum = count = 0;
      }
    }
  });

  settle();
  ashore();
  tale.at(4.5, () => tale.greet());
  const offerVr = async () => {
    const there = await supported();
    if (!session && !entering) enterVr.hidden = !there;
  };
  await offerVr();
  navigator.xr?.addEventListener('devicechange', () => void offerVr());

  // For tests and for taking stills: read the state, and move the clock by hand.
  Object.assign(window, {
    __shore: {
      state: () => ({
        now, act, since, shore: which, here: act === 'there' && going >= 0 ? side().places[going]!.id : null, done: found().map((p) => p.id), awake: story().side.order.filter((id) => story().awake(id)),
        words: voice.text, choices: choices.names, scene: visit?.state() ?? null, reading: reading.open ? { place: reading.place?.id ?? null, said: reading.said, of: reading.length } : null,
        xr: inside(), head: headset.head, room: u.uW.value, yaw: view.yaw, over: overWhat && ('choice' in overWhat ? overWhat.choice.name : 'light' in overWhat ? side().places[overWhat.light]!.id : overWhat.scene), look: kind,
      }),
      go: (s: number, dt = 0.05) => { for (let i = 0; i < s / dt; i++) step(dt); },
      call: (id: string) => call(side().places.findIndex((p) => p.id === id)),
      press: (name: string) => { const c = choices.named(name); c?.act(); return !!c; },
      where: (name: string) => choices.named(name)?.p.toArray() ?? null,
      finish: (id: string) => { story().wake(id); story().finish(id); },
      greet: () => tale.greet(),
      choose: (k: 0 | 1) => tale.choose(k),
      touch: (what: unknown) => visit?.touch(what),
      pitch: () => view.pitch,
      turnTo: (y: number, p: number) => { view.yaw = view.yawTo = y; view.pitch = view.pitchTo = p; },
      still: () => { held = true; },
      leave: () => session?.end(),
      picture: () => { step(0.001); draw(); return canvas.toDataURL('image/png'); },
      cost: () => { renderer.info.autoReset = false; renderer.info.reset(); renderer.render(scene, cam); const { calls, triangles, points } = renderer.info.render; renderer.info.autoReset = true; return { calls, triangles, points }; },
    },
  });
}

start().catch((e: unknown) => {
  $('note').textContent = `The shore could not start: ${e instanceof Error ? e.message : String(e)}`;
  $('note').hidden = false;
});
