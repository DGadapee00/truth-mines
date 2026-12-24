// @ts-nocheck: a drawing, kept as it was when it was approved; what it is given and gives back is typed in kit.ts
/* eslint-disable */
import type { Kit, Scene } from '../kit';

/**
 * The binomial theorem. A spark turns left or right at each of n lights; the number of paths to place k is C(n, k), each entry the sum of the
 * two above. Expanding (a + b)^n makes the same choices. The numbers are computed by that addition; sparks use the page's own seeded
 * chance. The last picture marks the odd entries in 64 rows.
 */
export default function falling(kit: Kit): Scene {
  const { V, rnd, smooth, U, line, dot, spark, label, at, tell, GOLD, WHITE, BLUE, ROSE, screen, near, wake, bell, tone } = kit;
  let act = 'open';
  const BANK = 3.6, WIDE = { eye: V(0, 2.2, 0), pitch: .14, top: 7.1, dy: .50, dx: .62, z: 9 }, TALL = { eye: V(0, 2.2, 0), pitch: .22, top: 9.4, dy: .66, dx: .56, z: 9 };
  const N = 10, T = Array.from({ length: 64 }, () => []);
  for (let n = 0; n < 64; n++)
      for (let k = 0; k <= n; k++)
          T[n][k] = k === 0 || k === n ? 1 : (n < 40 ? T[n - 1][k - 1] + T[n - 1][k] : (T[n - 1][k - 1] + T[n - 1][k]) % 2);
  const peg = (n, k) => V(-(k - n / 2) * kit.lay.dx, kit.lay.top - n * kit.lay.dy, kit.lay.z);
  let falls = [], bins = Array(N + 1).fill(0), total = 0, pour = 0, chosen = null, chosenAt = -99, shown = 0, big = -99, lit = {};
  const nums = [];
  for (let n = 0; n <= N; n++)
      for (let k = 0; k <= n; k++) {
          const l = label('', 17);
          l.n = n;
          l.k = k;
          l.html = String(T[n][k]);
          nums.push(l);
      }
  const eq = label('', 24);
  at(1.2, () => tell('At every light, a falling spark turns left or right. Nothing decides which.', 7));
  at(8.7, () => { act = 'drop'; tell('Touch the topmost light, to let one fall.', 30); });
  const drop = () => { const path = [0]; let k = 0; for (let n = 1; n <= N; n++) {
      if (rnd() < .5)
          k++;
      path.push(k);
  } falls.push({ path, t: 0, v: 3.2 + rnd() * 1.4 }); };
  const land = f => {
      bins[f.path[N]]++;
      total++;
      tone([110, 130.8, 146.8, 165, 196, 220, 261.6, 293.7, 330, 392, 440][f.path[N]] * 2, 0, pour ? .025 : .12, 2, (f.path[N] - 5) / -6);
      if (act === 'drop' && total === 3) {
          act = 'guess';
          at(1, () => tell('You cannot say where the next one will land. But think of a thousand. What shape will they make?', 9));
          at(10.5, () => { act = 'pour'; tell('Picture it. Then touch the top.', 40); });
      }
      if (act === 'pouring' && total >= 500) {
          act = 'shape';
          pour = 0;
          at(3, () => tell('One spark is anybody\'s guess. A crowd of them is not.', 7));
          at(10.5, () => { act = 'choose'; tell('Why is the middle so full? Touch any light, and see every way of reaching it.', 60); });
      }
  };
  let looks = 0;
  const choose = (n, k) => {
      chosen = [n, k];
      chosenAt = kit.now;
      looks++;
      bell(220 + 22 * k, .5);
      if (act === 'choose') {
          tell(T[n][k] === 1 ? 'Only one way to reach this one.' : `${T[n][k]} ways to reach this one. Every path is as likely as any other.`, 7);
          if (looks === 3)
              at(6.5, () => {
                  act = 'numbers';
                  chosen = null;
                  shown = kit.now;
                  bell(330, .5);
                  tell('Here is the number of ways to every light. Can you see how each row comes from the one above?', 9.5);
                  at(10.5, () => { chosen = [6, 2]; chosenAt = kit.now; tell('The only way in is from above, on the left or on the right. So each number is the sum of the two over it: 5 + 10 = 15.', 10); });
                  at(21.5, () => { chosen = null; eq.show = 1; eq.html = '(a + b)³ = 1a³ + 3a²b + 3ab² + 1b³'; bell(277.2, .5); tell('And if left is a and right is b, then multiplying out (a + b)³ makes just the same choices. Look at the fourth row.', 11); });
                  at(33.5, () => { eq.show = 0; act = 'far'; big = kit.now; bell(440, .5); tell('One last thing. Light only the odd numbers, and go farther down.', 8); });
                  at(43, () => tell('Nobody put that there. It was in the adding all along.', 9));
                  at(53, () => { act = 'end'; tell('Touch the top to let more fall, or any light to count its ways.', 14); big = -99; });
              });
      }
  };
  const pick = (x, y, reach) => { if (['drop', 'pour', 'end'].includes(act) && near(peg(0, 0), x, y) < reach * 1.5)
      return 'top'; if (['choose', 'end'].includes(act)) {
      let b = null, d = reach;
      for (let n = 1; n <= N; n++)
          for (let k = 0; k <= n; k++) {
              const q = near(peg(n, k), x, y);
              if (q < d) {
                  d = q;
                  b = `p${n}-${k}`;
              }
          }
      return b;
  } return null; };
  const touch = w => { wake(); if (w === 'top') {
      if (act === 'drop') {
          if (falls.length < 3) {
              drop();
              tell(total ? '' : 'Left, right, by chance alone. Let another go.', 8);
          }
          return true;
      }
      if (act === 'pour') {
          act = 'pouring';
          pour = 1;
          tell('');
          return true;
      }
      if (act === 'end') {
          for (let i = 0; i < 12; i++)
              at(i * .12, drop);
          return true;
      }
  } if (w && w[0] === 'p' && ['choose', 'end'].includes(act)) {
      const [n, k] = w.slice(1).split('-').map(Number);
      choose(n, k);
      return true;
  } return false; };
  const grab = () => false, hand = () => { };
  let kn = 4, kk = 2;
  const key = q => { if (q === 'Enter' || q === ' ') {
      if (['choose'].includes(act))
          touch(`p${kn}-${kk}`);
      else
          touch('top');
      return true;
  } if (q.startsWith('Arrow')) {
      if (q === 'ArrowDown')
          kn = Math.min(N, kn + 1);
      if (q === 'ArrowUp') {
          kn = Math.max(1, kn - 1);
          kk = Math.min(kk, kn);
      }
      if (q === 'ArrowLeft')
          kk = Math.max(0, kk - 1);
      if (q === 'ArrowRight')
          kk = Math.min(kn, kk + 1);
      return true;
  } return false; };
  const state = () => ({ total, bins: [...bins], top: screen(peg(0, 0)), peg: [[4, 2], [3, 0], [6, 3]].map(([n, k]) => screen(peg(n, k))), row: T[10].join(), looks });
  const update = dt => {
      if (pour && rnd() < dt * 60 && falls.length < 130 && total + falls.length < 520) {
          drop();
          drop();
      }
      const born = n => smooth(.6 + n * .2, 1.8 + n * .2, kit.now), far = big > 0 ? smooth(0, 2.5, kit.now - big) : 0, pulse = .5 + .5 * Math.sin(kit.now * 2.6);
      for (let i = falls.length - 1; i >= 0; i--) {
          const f = falls[i];
          f.t += dt * f.v;
          if (f.t >= N) {
              land(f);
              falls.splice(i, 1);
              continue;
          }
          const n = Math.floor(f.t), u = f.t - n, a = peg(n, f.path[n]), b = peg(n + 1, f.path[n + 1]), q = a.lerp(b, u);
          q.y += .16 * Math.sin(Math.PI * u);
          dot(q, GOLD, 1.1, .5);
          if (rnd() < .3 && falls.length < 20)
              spark(q, GOLD, .15, .8);
          lit[n + '-' + f.path[n]] = kit.now;
      }
      if (far < 1)
          for (let n = 0; n <= N; n++)
              for (let k = 0; k <= n; k++) {
                  const p = peg(n, k), top = n === 0 && ['drop', 'pour', 'end'].includes(act), fl = Math.max(0, 1 - (kit.now - (lit[n + '-' + k] ?? -99)) * 2);
                  dot(p, n === 0 ? GOLD : BLUE, (.55 + fl + (top ? .4 * pulse : 0) + (act === 'choose' ? .15 * pulse : 0)) * born(n) * (1 - far), kit.over === `p${n}-${k}` ? .7 : .42);
                  if (top)
                      dot(p, WHITE, .8 - .4 * pulse, .3 + .12 * pulse, 1);
                  if (n < N)
                      for (const j of [0, 1])
                          line(p, peg(n + 1, k + j), BLUE, .10 * born(n + 1) * (1 - far), .010);
              }
      // every way to the chosen light: each thread is as bright as the number of ways that use it
      if (chosen) {
          const [cn, ck] = chosen, e = smooth(0, 1, kit.now - chosenAt), tot = T[cn][ck];
          for (let n = 0; n < cn; n++)
              for (let k = 0; k <= n; k++)
                  for (const j of [0, 1]) {
                      const kk2 = k + j, dn = cn - n - 1, dk = ck - kk2;
                      if (dk < 0 || dk > dn)
                          continue;
                      const ways = T[n][k] * T[dn][dk];
                      const run = .7 + .7 * Math.pow(.5 + .5 * Math.sin(n * 1.2 - kit.now * 3), 4);
                      line(peg(n, k), peg(n + 1, kk2), GOLD, (.25 + 1.2 * ways / tot) * e * run, .03);
                  }
          dot(peg(cn, ck), WHITE, 1.2 * e, .8);
      }
      // where they landed
      const base = kit.lay.top - N * kit.lay.dy - .25, most = Math.max(20, ...bins), H = kit.tall ? 2 : 1.25;
      bins.forEach((b, k) => { if (!b || far)
          return; const x = peg(N, k).x, h = H * b / most, s = 5; for (let i = 0; i < s; i++) {
          const dx = (i / (s - 1) - .5) * kit.lay.dx * .66;
          line(V(x + dx, base - H, kit.lay.z), V(x + dx, base - H + h, kit.lay.z), GOLD, .35, .035, WHITE, .75, kit.tall ? .1 : .5);
      } });
      if (total > 200 && !far) {
          let was = null;
          const m = Math.max(...T[10]);
          for (let i = 0; i <= 60; i++) {
              const k = i / 60 * N, z = (k - N / 2) / Math.sqrt(N / 4), h = H * Math.exp(-z * z / 2) * (total * m / 1024) / most, q = V(-(k - N / 2) * kit.lay.dx, base - H + h, kit.lay.z);
              if (was)
                  line(was, q, ROSE, .9 * smooth(200, 450, total), .02, ROSE, .9 * smooth(200, 450, total), kit.tall ? .1 : 1);
              was = q;
          }
      }
      nums.forEach(l => { l.p.copy(peg(l.n, l.k)); l.p.y += .2; l.show = far > .1 ? 0 : shown && kit.now > shown + l.n * .3 ? .95 : chosen && chosen[0] === l.n && chosen[1] === l.k ? 1 : 0; });
      if (far > 0) {
          const R = 48, s = Math.min(kit.lay.dy * 11.5 / R, kit.lay.dx * 9.6 / R), rows = Math.floor(R * smooth(.5, 8, kit.now - big));
          for (let n = 0; n < rows; n++)
              for (let k = 0; k <= n; k++)
                  if (T[n][k] % 2)
                      dot(V(-(k - n / 2) * s * 1.12, kit.lay.top - n * s, kit.lay.z), n % 16 < 8 ? GOLD : ROSE, .9 * far, s * 2.6);
      }
      eq.p.set(0, kit.lay.top + .62, kit.lay.z);
      U.uGlow.value.set(0, 2, kit.lay.z);
      U.uGlowC.value.copy(GOLD).multiplyScalar(.3 + .5 * Math.min(1, falls.length / 30));
      U.uFin.value += ((act === 'end' ? .9 : .35) - U.uFin.value) * dt * .7;
  };
  kit.stand(WIDE, TALL, BANK);
  return { pick, touch, grab, hand, key, state, update, about: "A triangle of small lights. Press Enter to let a spark fall.", get act() { return act; } };
}
