// @ts-nocheck: a drawing, kept as it was when it was approved; what it is given and gives back is typed in kit.ts
/* eslint-disable */
import type { Kit, Scene } from '../kit';

/**
 * The bridges of Königsberg, walked. Each bridge goes dark once it is crossed. Passing through a land uses two bridges, so a land
 * with an odd number of them must be where a walk starts or ends; all four are odd, and a walk has only two ends. One more bridge anywhere
 * leaves just two odd lands, and then the walk exists. Whether you are stuck is computed from the bridges, not scripted.
 */
export default function bridges(kit: Kit): Scene {
  const { V, rnd, smooth, mix, U, line, dot, spark, label, at, tell, C, GOLD, WHITE, BLUE, ROSE, screen, near, wake, bell, tone } = kit;
  let act = 'open';
  const BANK = -99, SP = [[2.3, 14.0, 1.9], [.2, 20.6, 2.2], [-1.0, 9.7, 1.45], [-6.2, 14.8, 1.8]]; // island, far bank, near bank, the land to the right
  const WIDE = { eye: V(0, 5.4, .6), pitch: -.32, k: 1 }, TALL = { eye: V(0, 10, -2.2), pitch: -.47, k: .62 };
  const K = kit.tall ? .8 : 1, LAND = SP.map(([x, z, r]) => ({ x: x * K + (K < 1 ? 1.35 : 1.9), z, r: r * (K < 1 ? .9 : 1) }));
  kit.stand(WIDE, TALL, BANK);
  /* ---------- lands and bridges ---------- */
  LAND.forEach((l, i) => U.uLand.value[i].set(l.x, l.z, l.r));
  const SEVEN = [[0, 1, 1], [0, 1, -1], [0, 2, 1], [0, 2, -1], [0, 3, 0], [1, 3, 0], [2, 3, 0]]; // from, to, which side it bends
  let bridges = SEVEN.map(([a, b, s]) => ({ a, b, s, used: 0, born: 0 })), here = -1, walk = null, tries = 0, eighth = false, first = -1, steps = 0, wonAt = -99, chosen = -1, numbers = false, relit = -99;
  const HUE = [GOLD, BLUE, ROSE, C('#6fe0c8')], heart = i => V(LAND[i].x, .55, LAND[i].z);
  const along = (b, t) => { const A = LAND[b.a], B = LAND[b.b], dx = B.x - A.x, dz = B.z - A.z, L = Math.hypot(dx, dz), t0 = A.r * .72 / L, t1 = 1 - B.r * .72 / L, u = mix(t0, t1, t), side = b.s * (Math.abs(b.s) > 1 ? 1 : .95 * (K < 1 ? .8 : 1)) * Math.sin(Math.PI * t); return V(A.x + dx * u + dz / L * side, .12 + (.75 + L * .06) * Math.sin(Math.PI * t), A.z + dz * u - dx / L * side); };
  const left = () => bridges.filter(b => !b.used).length, open = i => bridges.filter(b => !b.used && (b.a === i || b.b === i)), degree = i => bridges.filter(b => b.a === i || b.b === i).length;
  const names = LAND.map((l, i) => { const e = label('', 24); e.p = V(l.x, 1.75, l.z); return e; }), tally = label('', 18);
  at(1.2, () => tell('Four lands in dark water, and seven bridges of light.', 6));
  at(7.5, () => tell('A bridge goes dark once you have crossed it. Can you cross all seven, each exactly once?', 8));
  at(14, () => { act = 'start'; tell('Touch a land to begin there.', 40); });
  const begin = i => { here = i; first = i; steps = 0; act = 'walk'; bell(220, .6); tell(tries ? '' : 'Now touch a bridge, or the land you want to reach.', 9); };
  const cross = b => { b.used = kit.now; walk = { b, back: b.a !== here, t: 0 }; act = 'crossing'; tell(''); bell(220 * [1, 9 / 8, 5 / 4, 3 / 2, 5 / 3, 2, 9 / 4, 5 / 2][steps % 8], .7); steps++; };
  const relight = () => { bridges.forEach(b => { b.used = 0; }); relit = kit.now; here = -1; bell(330, .4); };
  const arrived = () => {
      if (!left()) {
          act = 'won';
          wonAt = kit.now;
          here = -1;
          [220, 277.2, 330, 440].forEach((f, i) => at(i * .16, () => bell(f, .7)));
          tell('All eight, each exactly once.', 7);
          at(2, () => bridges.forEach(b => { b.used = 0; }));
          at(7.5, () => tell('You did not need luck, only to know which lands are odd.', 8));
          at(16, () => { act = 'end'; tell('Leonhard Euler saw this in 1736. Where things are never mattered, only how they are joined, and a new kind of mathematics began.', 14); });
          return;
      }
      if (open(here).length) {
          act = 'walk';
          return;
      }
      tries++;
      const n = left();
      act = 'stuck';
      tone(110, 0, .25, 3, 0, .05);
      tell(n === 1 ? 'No way on from here, and one bridge still burns.' : `No way on from here, and ${n} bridges still burn.`, 5);
      at(4.6, () => { relight(); if (eighth) {
          act = 'start';
          tell('It can be done now. Begin at a land with an <b>odd</b> number.', 14);
      }
      else if (tries < 3) {
          act = 'start';
          tell(['', 'Try again. Begin anywhere you like.', 'So close, every time. Once more?'][tries], 12);
      }
      else
          reason(); });
  };
  const reason = () => {
      act = 'reason';
      numbers = true;
      tell('It is not you. Count the bridges that meet at each land: 5, 3, 3 and 3.', 8);
      at(8.5, () => tell('Whenever you pass through a land, you use two bridges: one to arrive, one to leave.', 8));
      at(17, () => tell('So a land with an <b>odd</b> number always has one left over. Your walk must begin there, or end there.', 9));
      at(26.5, () => tell('But a walk has one beginning and one end, and here all four lands are odd. Nobody will ever do it.', 9));
      at(36, () => { act = 'build'; tell('Unless you change the world. Touch two lands, and build one more bridge between them.', 60); });
  };
  const build = i => {
      if (chosen < 0 || chosen === i) {
          chosen = chosen === i ? -1 : i;
          bell(247.5, .4);
          return;
      }
      const a = Math.min(chosen, i), b = Math.max(chosen, i), n = bridges.filter(q => q.a === a && q.b === b);
      const s = n.some(q => q.s === 0) ? 1 : 0;
      bridges.push({ a, b, s: a === 1 && b === 2 ? (K < 1 ? 2.1 : 3.4) : s, used: 0, born: kit.now });
      chosen = -1;
      eighth = true;
      act = 'built';
      bell(220);
      bell(330, .6);
      bell(440, .4);
      const odd = LAND.map((_, k) => k).filter(k => degree(k) % 2);
      for (let k = 0; k < 60; k++)
          spark(along(bridges[7], rnd()), WHITE, .7, 2.2);
      tell('Now only two lands are odd: one to begin at, and one to end at.', 7);
      at(6.5, () => { act = 'start'; tell('Touch an odd land, and walk.', 40); });
  };
  const again = () => { bridges = bridges.slice(0, 7); eighth = false; tries = 2; numbers = true; relight(); act = 'build'; tell('Seven again. Build the eighth somewhere else.', 14); };
  const go = i => { if (i === here)
      return false; const b = open(here).find(q => q.a === i || q.b === i); if (!b)
      return false; cross(b); return true; };
  const pick = (x, y, reach) => {
      if (!['start', 'walk', 'build', 'end'].includes(act))
          return null;
      if (act === 'end')
          return 'again';
      let best = null, d = reach + 14;
      LAND.forEach((l, i) => { const q = Math.min(near(heart(i), x, y), near(V(l.x, .1, l.z), x, y)) * .8; if (q < d) {
          d = q;
          best = 'land' + i;
      } });
      if (act === 'walk')
          open(here).forEach(b => { for (let k = 1; k < 12; k++) {
              const q = near(along(b, k / 12), x, y);
              if (q < d && q < reach) {
                  d = q;
                  best = 'bridge' + bridges.indexOf(b);
              }
          } });
      return best === 'land' + here && act === 'walk' ? null : best;
  };
  const touch = w => { wake(); if (!w)
      return false; if (w === 'again') {
      again();
      return true;
  } const n = +w.slice(-1); if (w.startsWith('bridge')) {
      cross(bridges[n]);
      return true;
  } if (act === 'start') {
      begin(n);
      return true;
  } if (act === 'build') {
      build(n);
      return true;
  } if (act === 'walk')
      return go(n); return false; };
  const grab = () => false, hand = () => { };
  const key = k => { if ('1234'.includes(k)) {
      touch('land' + (+k - 1));
      return true;
  } if (act === 'end' && k === 'Enter') {
      again();
      return true;
  } return false; };
  const state = () => ({ here, left: left(), n: bridges.length, tries, degrees: LAND.map((_, i) => degree(i)), lands: LAND.map((_, i) => screen(heart(i))), open: here < 0 ? [] : open(here).map(b => ({ to: b.a === here ? b.b : b.a, at: screen(along(b, .5)) })) });
  let walker = V(0, 0, 0);
  const update = dt => {
      const born = smooth(.8, 3.5, kit.now), pulse = .5 + .5 * Math.sin(kit.now * 2.6), won = act === 'won' || act === 'end' ? smooth(2, 4, kit.now - wonAt) : 0;
      if (walk) {
          walk.t = Math.min(1, walk.t + dt / 1.5);
          const t = walk.t * walk.t * (3 - 2 * walk.t);
          walker.copy(along(walk.b, walk.back ? 1 - t : t));
          walker.y += .12;
          if (rnd() < dt * 40)
              spark(walker, WHITE, .3, 1.4);
          if (walk.t >= 1) {
              here = walk.back ? walk.b.a : walk.b.b;
              walk = null;
              arrived();
          }
      }
      else if (here >= 0)
          walker.lerp(heart(here), 1 - Math.exp(-dt * 5));
      LAND.forEach((l, i) => {
          const h = heart(i), can = (act === 'start' && here < 0) || act === 'build' || (act === 'walk' && here >= 0 && open(here).some(b => b.a === i || b.b === i)), odd = numbers && degree(i) % 2, c = HUE[i], e = born * smooth(i * .5, i * .5 + 1.5, kit.now - .5);
          const hot = kit.over === 'land' + i || chosen === i ? 1 : 0;
          dot(h, c, (1 + .35 * hot + (can ? .25 * pulse : 0)) * e, 1.15);
          dot(h, c, .055 * e, 3.4, 2);
          if (can && act !== 'walk')
              dot(h, WHITE, (.55 - .3 * pulse) * e, .42 + .16 * pulse, 1);
          if (chosen === i)
              dot(h, WHITE, 1, .5, 1);
          // woven shores
          for (let r = 0; r < 3; r++) {
              const R = l.r * (.55 + .2 * r);
              let was = null;
              for (let k = 0; k <= 40; k++) {
                  const a = k / 40 * 6.2832, q = V(l.x + R * Math.cos(a), .12 + .10 * Math.sin(a * 5 + r * 2 + kit.now * .5) + .06 * r, l.z + R * Math.sin(a));
                  if (was)
                      line(was, q, c, .20 * e, .012);
                  was = q;
              }
          }
          names[i].html = String(degree(i));
          names[i].show = numbers ? (odd ? 1 : .5) : 0;
      });
      bridges.forEach((b, n) => {
          const e0 = born * smooth(2.2 + n * .45, 3.6 + n * .45, kit.now) * (b.born ? smooth(0, 1.6, kit.now - b.born) : 1), cross = b.used ? Math.max(0, 1 - (kit.now - b.used) / 1.7) : 1, back = smooth(0, 1.5, kit.now - relit), lit = b.used ? .05 + .95 * cross : mix(.3, 1, back) + .5 * won, ok = act === 'walk' && !b.used && (b.a === here || b.b === here), hot = kit.over === 'bridge' + n;
          const ca = HUE[b.a], cb = HUE[b.b], e = e0 * lit * (.62 + (ok ? .3 * pulse : 0) + (hot ? .5 : 0)), M = 26;
          const pts = [];
          for (let k = 0; k <= M; k++)
              pts.push(along(b, k / M));
          const reach = b.born ? smooth(0, 1.6, kit.now - b.born) : 1;
          for (let s = 0; s < 5; s++) {
              let was = null;
              for (let k = 0; k <= M * reach; k++) {
                  const t = k / M, f = t * 11 + s * 1.2566 + kit.now * .35, w = .13 * (1 - .3 * Math.sin(Math.PI * t)), q = pts[k].clone();
                  q.y += w * Math.sin(f);
                  const d = LAND[b.b].z - LAND[b.a].z, dx = LAND[b.b].x - LAND[b.a].x, L = Math.hypot(d, dx);
                  q.x += d / L * w * Math.cos(f);
                  q.z -= dx / L * w * Math.cos(f);
                  const c = ca.clone().lerp(cb, t), run = .75 + .6 * Math.pow(.5 + .5 * Math.sin(t * 9 - kit.now * 1.6 + n), 6);
                  if (was)
                      line(was.q, q, was.c, e * was.run, .018, c, e * run);
                  was = { q, c, run };
              }
          }
          for (let k = 1; k < 6; k++) {
              const q = pts[Math.round(k / 6 * M)].clone();
              q.y += .26;
              if (k / 6 <= reach)
                  dot(q, ca.clone().lerp(cb, k / 6), .8 * e, .42);
          }
      });
      if (here >= 0 || walk) {
          dot(walker, WHITE, 1.3, 1.1);
          dot(walker, WHITE, .06, 2.4, 2);
      }
      tally.p.copy(walker);
      tally.p.y += .8;
      tally.html = `${steps} of ${bridges.length}`;
      tally.show = steps && (here >= 0 || walk) ? .9 : 0;
      U.uGlow.value.copy(here >= 0 || walk ? walker : V(LAND[0].x, 1, LAND[0].z));
      U.uGlowC.value.copy(WHITE).multiplyScalar(here >= 0 || walk ? .8 : .3 + 1.2 * won);
      U.uFin.value += (.3 + .7 * won - U.uFin.value) * dt;
  };
  return { pick, touch, grab, hand, key, state, update, about: "Four lands in dark water, joined by seven bridges of light. Press the number keys 1 to 4 to go to a land.", get act() { return act; } };
}
