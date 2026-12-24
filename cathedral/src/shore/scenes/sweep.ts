// @ts-nocheck: a drawing, kept as it was when it was approved; what it is given and gives back is typed in kit.ts
/* eslint-disable */
import type { Kit, Scene } from '../kit';

/**
 * Every Pythagorean triple from one sweep. The line through (-1, 0) that crosses the upright at height t = p/q meets the circle again at
 * ((q^2 - p^2) / (q^2 + p^2), 2pq / (q^2 + p^2)); fractions go to fractions both ways, so this finds every triple, up to scale. The meeting
 * point drawn is that formula, and each triple shown is computed in whole numbers and checked by a^2 + b^2 = c^2.
 */
export default function sweep(kit: Kit): Scene {
  const { V, smooth, U, line, dot, spark, label, at, tell, GOLD, WHITE, BLUE, ROSE, MIST, screen, near, wake, bell } = kit;
  let act = 'open';
  const BANK = 3.6, WIDE = { eye: V(0, 2.2, 0), pitch: .13, y: 3.95, S: 2.45, z: 9 }, TALL = { eye: V(0, 2.2, 0), pitch: .2, y: 5, S: 2.5, z: 9 };
  const FR = [[1, 2], [1, 3], [2, 3], [1, 4], [3, 4], [1, 5], [2, 5], [3, 5], [4, 5]].sort((a, b) => a[0] / a[1] - b[0] / b[1]), P = (x, y) => V(-x * kit.lay.S, kit.lay.y + y * kit.lay.S, kit.lay.z);
  const gcd = (a, b) => (b ? gcd(b, a % b) : a), triple = ([p, q]) => { const a = q * q - p * p, b = 2 * p * q, c = q * q + p * p, g = gcd(gcd(a, b), c); return [a / g, b / g, c / g]; };
  let t = .5, tT = .5, aim = -1, found = {}, foundAt = -99, free = false, drew = false, kSel = 4;
  const flabs = FR.map(([p, q]) => { const l = label('', 14); l.html = `${p}/${q}`; return l; }), pt = label('', 20), trip = label('', 27), list = label('', 17), sideA = label('', 18), sideB = label('', 18), sideC = label('', 18);
  at(1.2, () => tell('3 steps across and 4 steps up, and you are exactly 5 steps away. Whole numbers, all three.', 7.5));
  at(9.5, () => tell('That is rare. Are there others? How would you find them all?', 7.5));
  at(18, () => { act = 'line'; tell('Make the long side 1, and every such triangle becomes a point on this circle. So look for points whose two coordinates are both fractions.', 11); });
  at(30, () => { act = 'aim'; tell('Here is a trick. Fix a line at the far left, and aim it. Touch one of the lights on the upright.', 60); });
  const go2 = i => {
      aim = i;
      tT = FR[i][0] / FR[i][1];
      free = false;
      act = act === 'end' ? 'end' : 'aim';
      const T = triple(FR[i]), key = T.slice().sort((a, b) => a - b).join(', '), first = !found[key];
      bell(196 * (1 + tT), .6);
      at(1.3, () => {
          foundAt = kit.now;
          found[key] = T;
          const [x, y] = xy(FR[i][0] / FR[i][1]);
          for (let k = 0; k < 30; k++)
              spark(P(x, y), GOLD, .6, 1.6);
          bell(392 * (1 + tT), .4);
          const m = Object.keys(found).length;
          if (act === 'end')
              return;
          if (!first)
              tell('The same triangle again, lying on its other side. Try another light.', 6);
          else if (m === 1)
              tell(`It meets the circle at a point made of fractions. Clear them away, and there is a whole triangle: ${T.join(', ')}.`, 8.5);
          else if (m === 2)
              tell('Another. Any more?', 6);
          else if (m === 3)
              tell('And another.', 5);
          else if (m === 4) {
              act = 'why';
              at(3, () => tell('It never misses. If the line has a fraction for its slope, it must land on fractions.', 8.5));
              at(12.5, () => { bell(330, .5); tell('And it works backwards. Every point made of fractions sends back a line with a fraction for its slope.', 9); });
              at(22.5, () => { act = 'sweep'; free = true; tell('So one sweep of the line passes over every such triangle there is. Take hold of the light on the circle, and sweep.', 40); });
          }
      });
  };
  const swept = () => { if (drew)
      return; drew = true; at(9, () => tell('Between any two fractions there is another. So between any two of these triangles there are endlessly many more.', 10)); at(20, () => { const c = Object.values(found).map(T => T[2]).sort((a, b) => a - b).join(', '); tell(`Look at the longest sides you have found: ${c}. You may have met some of these numbers before, inside another ring.`, 11); }); at(32, () => tell('And with cubes in place of squares? Not one. Fermat said so around 1637. It took 358 years to prove.', 10)); at(43, () => { act = 'end'; tell('Aim, or sweep, as you like.', 12); }); };
  const xy = s => { const d = 1 + s * s; return [(1 - s * s) / d, 2 * s / d]; };
  const pick = (x, y, reach) => { if (['sweep', 'end'].includes(act)) {
      const [a, b] = xy(t);
      if (near(P(a, b), x, y) < reach * 1.3)
          return 'hold';
  } if (['aim', 'end'].includes(act)) {
      let b = null, d = reach;
      FR.forEach(([p, q], i) => { const k = near(P(0, p / q), x, y); if (k < d) {
          d = k;
          b = 'f' + i;
      } });
      return b;
  } return null; };
  const touch = w => { wake(); if (w && w[0] === 'f' && ['aim', 'end'].includes(act) && !(aim >= 0 && kit.now - foundAt < 0)) {
      go2(+w.slice(1));
      return true;
  } return w === 'hold'; };
  const grab = (x, y, reach) => { if (pick(x, y, reach) !== 'hold')
      return false; free = true; swept(); return true; };
  const hand = (x, y) => { const [cx, cy] = screen(P(0, 0)), [ex] = screen(P(1, 0)), u = (x - cx) / (ex - cx), v = -(y - cy) / (ex - cx), a = Math.max(.02, Math.min(Math.PI - .5, Math.atan2(v, u) < -1.5 ? Math.PI : Math.atan2(v, u))); tT = Math.tan(a / 2); free = true; };
  const key = k => { if (k === 'ArrowUp' || k === 'ArrowDown') {
      if (act === 'sweep' || (act === 'end' && free)) {
          tT = Math.max(.02, Math.min(1.9, tT + (k === 'ArrowUp' ? .02 : -.02)));
          swept();
          return true;
      }
      kSel = Math.max(0, Math.min(FR.length - 1, kSel + (k === 'ArrowUp' ? 1 : -1)));
      return true;
  } if (k === 'Enter' || k === ' ') {
      touch('f' + kSel);
      return true;
  } return false; };
  const state = () => ({ t, found: Object.values(found), good: Object.values(found).every(([a, b, c]) => a * a + b * b === c * c), lights: FR.map(([p, q]) => screen(P(0, p / q))), hold: screen(P(...xy(t))), onCircle: Math.hypot(...xy(t)) });
  const update = dt => {
      t += (tT - t) * (1 - Math.exp(-dt * 4));
      if (Math.abs(t - tT) < 1e-4)
          t = tT;
      const pulse = .5 + .5 * Math.sin(kit.now * 2.6), e0 = smooth(.8, 2.6, kit.now), tri = 1 - smooth(17, 19, kit.now), ec = smooth(18.5, 21.5, kit.now), el = smooth(29, 31, kit.now);
      if (tri > 0) {
          const k = .42, o = [-.63, -.8];
          const A = P(o[0], o[1]), B = P(o[0] + 3 * k, o[1]), D = P(o[0] + 3 * k, o[1] + 4 * k), g = e0 * tri;
          [[A, B, BLUE, 3], [B, D, ROSE, 4], [A, D, GOLD, 5]].forEach(([a, b, c, n], j) => { const s = smooth(1.5 + j, 2.6 + j, kit.now); line(a, a.clone().lerp(b, s), c, g, .035); for (let i = 0; i <= n; i++)
              dot(a.clone().lerp(b, i / n), c, .8 * g * smooth(1.5 + j + i / n, 1.8 + j + i / n, kit.now), .42); });
      }
      if (ec > 0) {
          const M = 110;
          for (let s = 0; s < 3; s++) {
              let was = null;
              for (let i = 0; i <= M * ec; i++) {
                  const a = i / M * 6.2832 + Math.PI, r = 1 + .018 * Math.sin(a * 14 + s * 2.1 + kit.now), q = P(r * Math.cos(a), r * Math.sin(a));
                  if (was)
                      line(was, q, BLUE, s ? .35 : .8, s ? .014 : .026);
                  was = q;
              }
          }
          line(P(-1.15, 0), P(1.15, 0), MIST, .3 * ec, .012);
          line(P(0, -1.1), P(0, 1.1), MIST, .3 * ec, .012);
          dot(P(0, 0), WHITE, .6 * ec, .4);
      }
      if (el > 0) {
          const [x, y] = xy(t), L = 1.35, dx = x + 1, dy = y, m = Math.hypot(dx, dy) || 1, end = P(-1 + dx / m * (m + .35), dy / m * (m + .35)), on = aim >= 0 || free ? 1 : .35;
          line(P(-1, 0), end, WHITE, .95 * el * on, .03, WHITE, .1 * el);
          dot(P(-1, 0), WHITE, 1.1 * el, .8);
          const q = P(x, y), rel = aim >= 0 || free;
          dot(q, GOLD, 1.3 * el * on, 1);
          if (['sweep', 'end'].includes(act))
              dot(q, WHITE, .8 - .4 * pulse, .4 + .12 * pulse, 1);
          if (rel) {
              line(P(0, 0), P(x, 0), BLUE, .95, .03);
              line(P(x, 0), q, ROSE, .95, .03);
              line(P(0, 0), q, GOLD, .95, .03);
          }
          FR.forEach(([p, r], i) => { const f = P(0, p / r), hot = kit.over === 'f' + i || (act === 'aim' && i === kSel && kit.down === null && kit.focused); dot(f, aim === i && !free ? GOLD : MIST, (.7 + (act === 'aim' ? .3 * pulse : 0) + (hot ? .5 : 0)) * el, hot ? .7 : .45); const l = flabs[i]; l.p.copy(f); l.p.x += .34 * (i % 2 ? 1 : -1); l.show = el > .5 && !free ? .8 : 0; });
          Object.values(found).forEach(T => { for (const [a, b] of [[T[0], T[1]]]) {
              const w = P(a / T[2], b / T[2]);
              dot(w, GOLD, .8 * el, .5);
          } });
      }
      const [x, y] = xy(t), hit = aim >= 0 && !free && kit.now - foundAt < 1e6 && Math.abs(t - tT) < .01 && foundAt > 0, T = aim >= 0 ? triple(FR[aim]) : null;
      pt.p.copy(P(x, y));
      pt.p.x -= kit.tall ? .1 : .9;
      pt.p.y += .42;
      pt.html = free ? `${x.toFixed(3)}, ${y.toFixed(3)}` : T ? `${T[0]}/${T[2]}, &nbsp;${T[1]}/${T[2]}` : '';
      pt.show = hit || free ? 1 : 0;
      trip.p.copy(P(0, 1.36));
      trip.html = T ? `${T[0]}² + ${T[1]}² = ${T[2]}²` : '';
      trip.show = hit ? 1 : 0;
      list.p.copy(P(0, -1.24));
      list.html = Object.values(found).map(T => T.join('·')).join(' &nbsp; ');
      list.show = Object.keys(found).length > 1 && Object.keys(found).length < (kit.tall ? 5 : 7) ? .7 : 0;
      sideA.p.copy(P(.6 / 2 - .63 + .33, -.92));
      sideB.p.copy(P(.80, .04));
      sideC.p.copy(P(-.12, .14));
      sideA.html = '3';
      sideB.html = '4';
      sideC.html = '5';
      sideA.show = sideB.show = sideC.show = tri > .5 && kit.now > 4 ? 1 : 0;
      U.uGlow.value.copy(P(x, y));
      U.uGlowC.value.copy(GOLD).multiplyScalar(.5 * Math.max(el, .4));
      U.uFin.value += ((act === 'end' ? .9 : .35) - U.uFin.value) * dt * .7;
  };
  kit.stand(WIDE, TALL, BANK);
  return { pick, touch, grab, hand, key, state, update, about: "A circle of light with a line through its leftmost point. Press the up and down arrows to choose a light, and Enter to aim at it.", get act() { return act; } };
}
