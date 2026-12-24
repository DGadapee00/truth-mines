// @ts-nocheck: a drawing, kept as it was when it was approved; what it is given and gives back is typed in kit.ts
/* eslint-disable */
import type { Kit, Scene } from '../kit';

/**
 * e^(i pi) = -1, felt. A spark moves at a speed equal to its distance from the centre. Straight out, that is growth, z = e^t.
 * Turned a quarter (that is what i does), it can never get farther out, so it stays 1 step away at 1 step a second: after pi seconds it
 * has gone pi steps, half of a circle of radius 1, and stands at -1. The spark is always drawn at exp(t (cos a + i sin a)), exactly.
 */
export default function turning(kit: Kit): Scene {
  const { V, rnd, smooth, U, line, dot, spark, label, at, tell, GOLD, WHITE, BLUE, ROSE, MIST, screen, near, wake, bell, tone } = kit;
  let act = 'open';
  const BANK = 3.6, WIDE = { eye: V(0, 2.2, 0), pitch: .06, S: 1.75, y: 3.15, z: 9 }, TALL = { eye: V(0, 2.2, 0), pitch: .13, S: 1.02, y: 4, z: 9 };
  kit.stand(WIDE, TALL, BANK);
  /* ---------- the plane of numbers, standing upright over the water ---------- */
  const P = (x, y) => V(-x * kit.lay.S, kit.lay.y + y * kit.lay.S, kit.lay.z);
  const Z = (t, a) => { const r = Math.exp(t * Math.cos(a)), b = t * Math.sin(a); return [r * Math.cos(b), r * Math.sin(b)]; };
  let t = 0, angle = 0, angleT = 0, run = null, trail = [], ghost = [], ghostAt = -99, alive = 1, circle = 0, heard = 0;
  const ticks = [-1, 0, 1, 2].map(n => { const l = label('', 15); l.html = n < 0 ? '−' + -n : String(n); l.n = n; return l; });
  const gone = label('', 20), big = label('', 46), eLab = label('', 26);
  eLab.html = 'e = 2.718…';
  at(1.2, () => tell('A spark, 1 step from the centre.', 5));
  at(6.5, () => tell('The arrow is how it moves. It is 1 step out, so it moves 1 step a second, straight outward.', 8));
  at(13, () => { act = 'grow'; tell('Touch the spark.', 40); });
  const launch = (to, speed, end) => { run = { to, speed, end }; bell(220, .6); };
  const reset = () => { ghost = trail; ghostAt = kit.now; trail = []; t = 0; alive = 0; run = null; };
  const grow = () => {
      act = 'growing';
      tell('The farther out it is, the faster it goes.', 6);
      launch(1, .3, () => {
          bell(330, .6);
          eLab.show = 1;
          tell('After 1 second it is 2.718… steps out. Not 2, because it sped up all the way. That number is called <b>e</b>.', 9);
          at(9, () => { eLab.show = 0; tell('And on it goes, ever faster. That is what growing is.', 7); launch(2.6, .55, () => { reset(); at(2.5, () => { act = 'turn'; tell('Now turn the arrow a quarter, so that it always points sideways. Touch the arrow.', 40); }); }); });
      });
  };
  const turnIt = () => { act = 'turning'; angleT = Math.PI / 2; bell(247.5, .6); tell('It is still 1 step out, so it still moves 1 step a second. Where will it go?', 9); at(4, () => { act = 'side'; }); at(10, () => { if (act === 'side')
      tell('Make a guess. Then touch the spark.', 40); }); };
  const side = () => {
      act = 'round';
      tell('Sideways never takes it farther out. So it never speeds up, and it never slows.', 7.5);
      gone.show = 1;
      launch(Math.PI, .34, () => {
          bell(220);
          bell(330, .5);
          tell('It has gone 3.14159… steps, half way around the circle. That is <b>π</b>.', 8);
          at(8.5, () => { bell(247.5, .5); tell('And it stands at <b>−1</b>, exactly opposite where it began.', 7); });
          at(16, () => { bell(220); bell(277.2, .5); bell(330, .5); big.html = 'e<sup>iπ</sup> = −1'; big.show = 1; tell('Growing is <b>e</b>. The quarter turn is <b>i</b>. How far it went is <b>π</b>.', 11); });
          at(27.5, () => { act = 'half'; tell('Touch it, and let it come all the way home.', 40); });
      });
  };
  const rest = () => { act = 'homing'; big.show = 0; tell(''); launch(2 * Math.PI, .5, () => { bell(440, .7); big.html = 'e<sup>2πi</sup> = 1'; big.show = 1; tell('Twice as far, and it is back at 1.', 6); at(7, () => { big.show = 0; gone.show = 0; reset(); }); at(9, () => { act = 'end'; tell('Now turn the arrow any way you like, and touch the spark.', 16); }); }); };
  const play = () => { act = 'playing'; tell(''); gone.show = 0; launch(1e9, .5, () => { reset(); at(1.4, () => { act = 'end'; }); }); };
  const canSpark = () => ['grow', 'side', 'half', 'end'].includes(act), canArrow = () => act === 'turn' || act === 'end';
  const tip = () => { const [x, y] = Z(t, angle), r = Math.hypot(x, y) * .62, b = Math.atan2(y, x) + angle; return P(x + r * Math.cos(b), y + r * Math.sin(b)); };
  const pick = (x, y, reach) => { const p = P(...Z(t, angle)); const a = canSpark() ? near(p, x, y) : 1e6; let b = 1e6; if (canArrow())
      for (const k of [.5, .75, 1, 1.15])
          b = Math.min(b, near(p.clone().lerp(tip(), k), x, y)); return Math.min(a, b) > reach ? null : a <= b * .8 ? 'spark' : 'arrow'; };
  const touch = w => { wake(); if (w === 'spark' && canSpark()) {
      ({ grow, side, half: rest, end: play })[act]();
      return true;
  } if (w === 'arrow' && act === 'turn') {
      turnIt();
      return true;
  } return false; };
  const grab = (x, y, reach) => act === 'end' && pick(x, y, reach + 10) === 'arrow';
  const hand = (x, y) => { const [a, b] = screen(P(1, 0)); angleT = Math.max(-Math.PI, Math.min(Math.PI, Math.atan2(b - y, x - a))); };
  const key = k => { if (k === 'Enter' || k === ' ')
      return touch(act === 'turn' ? 'arrow' : 'spark') || true; if (act === 'end' && (k === 'ArrowLeft' || k === 'ArrowRight')) {
      angleT = Math.max(-Math.PI, Math.min(Math.PI, angleT + (k === 'ArrowLeft' ? .1 : -.1)));
      return true;
  } return false; };
  const state = () => { const [x, y] = Z(t, angle); return { t, x, y, angle, big: big.show ? big.html : '', spark: screen(P(x, y)), arrow: screen(tip()), can: [canSpark(), canArrow()] }; };
  const tint = r => GOLD.clone().lerp(ROSE, Math.min(1, Math.max(0, r - 1) / 3)).lerp(BLUE, Math.min(1, Math.max(0, 1 - r)));
  const drawTrail = (list, a) => {
      for (let i = 1; i < list.length; i++) {
          const p = list[i - 1], q = list[i], c = tint(Math.hypot(q[0], q[1]));
          line(P(p[0], p[1]), P(q[0], q[1]), c, 1.1 * a, .035);
          for (let s = 0; s < 3; s++) {
              const w = (u, k) => { const f = u[2] * 9 + s * 2.094 - kit.now * .8, d = .045 * Math.sin(f), n = Math.hypot(u[0], u[1]) || 1; const o = P(u[0] + u[3] * d, u[1] + u[4] * d); o.z += .09 * Math.cos(f); return o; };
              line(w(p), w(q), c, .5 * a, .012);
          }
      }
  };
  const update = dt => {
      angle += (angleT - angle) * (1 - Math.exp(-dt * 2.6));
      if (Math.abs(angleT - angle) < 1e-4)
          angle = angleT;
      if (run) {
          if (!trail.length)
              trail.push([1, 0, 0, Math.sin(angle), -Math.cos(angle)]);
          const t0 = t;
          t = Math.min(run.to, t + dt * run.speed);
          const n = Math.max(1, Math.ceil((t - t0) / .02));
          for (let i = 1; i <= n; i++) {
              const u = t0 + (t - t0) * i / n, [x, y] = Z(u, angle), b = u * Math.sin(angle) + angle;
              trail.push([x, y, u * Math.exp(Math.min(1, u * Math.cos(angle)) * .3), Math.sin(b), -Math.cos(b)]);
          }
          if (trail.length > 900)
              trail.splice(0, trail.length - 900);
          const [x, y] = Z(t, angle), r = Math.hypot(x, y);
          if (rnd() < dt * 26)
              spark(P(x, y), tint(r), .35);
          if (Math.floor(t * 4) > heard) {
              heard = Math.floor(t * 4);
              tone(220 * [1, 9 / 8, 5 / 4, 3 / 2, 5 / 3, 2][heard % 6], 0, .07, 2.4);
          }
          if (t >= run.to || (run.to > 1e8 && (r > 7 || r < .02 || t > 4 * Math.PI))) {
              const e = run.end;
              run = null;
              heard = 0;
              e();
          }
      }
      alive += (1 - alive) * (1 - Math.exp(-dt * 1.6));
      const [x, y] = Z(t, angle), r = Math.hypot(x, y), p = P(x, y), c = tint(r), born = smooth(.5, 3, kit.now);
      // the still centre, and the number line it sits on
      dot(P(0, 0), MIST, 1.1 * born, .5);
      line(P(-1.6, 0), P(0, 0), MIST, .0, .01, MIST, .22 * born);
      line(P(0, 0), P(kit.tall ? 3 : 4.2, 0), MIST, .22 * born, .01, MIST, 0);
      ticks.forEach(l => { l.p.copy(P(l.n, 0)); l.p.y -= .3; l.show = born * (l.n === 1 && r < 1.05 && x > .9 ? .8 : .6); if (l.n)
          dot(P(l.n, 0), MIST, .4 * born, .22); });
      if (kit.now - ghostAt < 4)
          drawTrail(ghost, 1 - (kit.now - ghostAt) / 4);
      drawTrail(trail, 1);
      line(P(0, 0), p, WHITE, .12 * born * alive, .012, c, .5 * alive * born); // how far out it is
      dot(p, c, 1.5 * born * alive, .95);
      dot(p, c, .10 * alive, 2.2, 2);
      const pulse = .5 + .5 * Math.sin(kit.now * 2.6);
      if (canSpark())
          dot(p, WHITE, (.7 - .4 * pulse) * (kit.over === 'spark' ? 1.5 : 1), .34 + .16 * pulse, 1);
      // the arrow: how it moves
      const see = smooth(5.5, 7.5, kit.now) * alive, q = tip(), glow = canArrow() ? .8 + .5 * pulse + (kit.over === 'arrow' ? .5 : 0) : .75;
      line(p, q, BLUE, .25 * see * glow, .03, BLUE, 1.5 * see * glow);
      const d = q.clone().sub(p), len = d.length();
      if (len > .01) {
          d.normalize();
          const h = Math.min(.24, len * .4), s = V(d.y, -d.x, 0);
          for (const k of [-1, 1])
              line(q, q.clone().addScaledVector(d, -h).addScaledVector(s, k * h * .55), BLUE, 1.5 * see * glow, .03, BLUE, .5 * see * glow);
      }
      if (act === 'turning' || act === 'side') {
          const a0 = angle;
          for (let i = 0; i < 20; i++) {
              const f = k => { const b = a0 * k / 20; return P(1 + .3 * Math.cos(b), .3 * Math.sin(b)); };
              line(f(i), f(i + 1), BLUE, .5, .012);
          }
      }
      gone.p.copy(P(x, y));
      gone.p.x += (x >= -.2 ? -1 : 1) * .75;
      gone.p.y += y > .3 || t > 3 ? .42 : .1;
      gone.html = t.toFixed(t >= 3.1415 && !run && act !== 'homing' ? 5 : 2) + (t >= 3.1415 && !run && Math.abs(t - Math.PI) < 1e-6 ? '…' : '') + ' steps';
      if (gone.show && act === 'homing')
          gone.show = 1;
      big.p.copy(P(0, kit.tall ? 2.1 : 1.52));
      eLab.p.copy(P(Math.E, 0));
      eLab.p.y += .55;
      U.uGlow.value.copy(p);
      U.uGlowC.value.copy(c).multiplyScalar(.9 * alive);
      U.uFin.value += ((big.show ? .9 : .3) - U.uFin.value) * dt * .7;
  };
  return { pick, touch, grab, hand, key, state, update, about: "A spark 1 step from a still centre, and an arrow that says how it moves. Press Enter to touch what is calling.", get act() { return act; } };
}
