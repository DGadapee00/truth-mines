// @ts-nocheck: a drawing, kept as it was when it was approved; what it is given and gives back is typed in kit.ts
/* eslint-disable */
import type { Kit, Scene } from '../kit';

/**
 * The prime number theorem, looked at. The staircase is the real count of primes up to x, from a sieve run when the page opens, to a million; the
 * rose curve is x / ln x. Their ratio is computed, not quoted. The theorem says it tends to 1. That is proved in the record this place
 * hangs from, and only looked at here.
 */
export default function thin(kit: Kit): Scene {
  const { V, smooth, U, line, dot, label, at, tell, GOLD, BLUE, ROSE, MIST, screen, wake, bell, tone } = kit;
  let act = 'open';
  const BANK = 3.6, WIDE = { eye: V(0, 2.2, 0), pitch: .14, W: 10.4, H: 4.1, lo: 2.05, z: 9 }, TALL = { eye: V(0, 2.2, 0), pitch: .22, W: 5.4, H: 5.2, lo: 3.0, z: 9 };
  const TOP = 1e6, comp = new Uint8Array(TOP + 1), pi = new Uint32Array(TOP + 1);
  for (let i = 2; i * i <= TOP; i++)
      if (!comp[i])
          for (let j = i * i; j <= TOP; j += i)
              comp[j] = 1;
  for (let i = 2; i <= TOP; i++)
      pi[i] = pi[i - 1] + (comp[i] ? 0 : 1);
  let k = Math.log10(30), kT = k, steps = 0, curve = 0, curveT = 0, movedAt = -99;
  const NAME = ['', '', '100', '1,000', '10,000', '100,000', '1,000,000'], xl = label('', 20), yl = label('', 20), eq = label('', 27), strip2 = label('', 16);
  const P = (u, v) => V(-(u - .5) * kit.lay.W, kit.lay.lo + v * kit.lay.H, kit.lay.z), fmt = n => n.toString().replace(/\B(?=(\d{3})+$)/g, ',');
  at(1.2, () => tell('Walk along the numbers, and climb one step at every prime.', 6.5));
  at(8.5, () => tell('2, 3, 5, 7, 11, 13… Is there any pattern in the steps?', 7));
  at(16.5, () => { act = 'back'; tell('No one has ever found a simple one. Touch the staircase, to step back and see more of it.', 60); });
  const back = () => {
      steps++;
      kT = steps + 1;
      movedAt = kit.now;
      act = 'moving';
      bell(330 / Math.pow(1.19, steps), .7);
      tone(82, 0, .14, 5, 0, 1.5);
      tell('');
      at(4.5, () => {
          const X = 10 ** kT, lines2 = ['', `Up to 100 there are 25. Still ragged.`, 'Up to 1,000 there are 168. Something is happening to the edge.', 'Up to 10,000: 1,229 steps, and hardly a corner to be seen.', '100,000. Up close, no rule at all. From here, a single calm line.', 'A million. 78,498 primes, each one unforeseeable, and all together, this.'];
          tell(lines2[steps], 8);
          if (steps < 3)
              at(4, () => { act = 'back'; });
          else if (steps === 3) {
              at(8.5, () => tell('So there is a law after all. Not for each prime, but for the crowd of them. Can you guess what curve this is?', 9));
              at(18.5, () => { curveT = 1; eq.html = '<span class="fr"><i>x</i><i>ln x</i></span>'; eq.show = 1; bell(277.2, .5); tell('Gauss, at 15, filled notebooks with counts and guessed it: x divided by its natural logarithm, how long growth of the e kind takes to reach x.', 12); });
              at(31.5, () => { act = 'back'; tell('The count is a little above it. Step back, and watch the two.', 40); });
          }
          else if (steps === 4)
              at(6, () => { act = 'back'; });
          else {
              at(9, () => tell(`The count is now ${(pi[TOP] / (TOP / Math.log(TOP))).toFixed(3)} times the curve. At a thousand it was ${(168 / (1000 / Math.log(1000))).toFixed(3)}. Go on forever, and it becomes 1.`, 11));
              at(21, () => { bell(330, .5); tell('Near a million, about one number in 14 is prime, since ln 1,000,000 is 13.8. Near a million million, about one in 28.', 11); });
              at(33, () => tell('Gauss guessed it around 1792. It was proved in 1896, by two people, in the same year, apart. It is one of the deepest things in this record.', 12));
              at(46, () => { act = 'end'; tell('Touch it, to walk back in or out.', 14); });
          }
      });
  };
  const pick = (x, y) => { if (!['back', 'end'].includes(act))
      return null; const [ax, ay] = screen(P(0, 1)), [bx, by] = screen(P(1, 0)); return x > ax && x < bx && y > ay && y < by + 20 ? 'stairs' : null; };
  let dir = -1;
  const touch = w => { wake(); if (w !== 'stairs')
      return false; if (act === 'back') {
      back();
      return true;
  } if (act === 'end') {
      if (kT >= 6)
          dir = -1;
      if (kT <= 2)
          dir = 1;
      kT = Math.max(2, Math.min(6, kT + dir));
      movedAt = kit.now;
      bell(247.5, .5);
      return true;
  } return false; };
  const grab = () => false, hand = () => { };
  const key = q => { if (q === 'Enter' || q === ' ') {
      touch('stairs');
      return true;
  } return false; };
  const state = () => ({ steps, k, counts: [100, 1000, 1e4, 1e5, 1e6].map(x => pi[x]), mid: screen(P(.6, .3)), ratio: pi[TOP] / (TOP / Math.log(TOP)) });
  const update = dt => {
      k += Math.sign(kT - k) * Math.min(Math.abs(kT - k), dt * .32);
      curve += (curveT - curve) * (1 - Math.exp(-dt * .9));
      const X = Math.min(TOP, 10 ** k), top = pi[Math.floor(X)] * 1.12 + .5, pulse = .5 + .5 * Math.sin(kit.now * 2.6), draw = smooth(1.5, 8, kit.now), hot = act === 'back' ? .2 * pulse + (kit.over ? .2 : 0) : 0;
      line(P(0, 0), P(1, 0), MIST, .5, .014);
      line(P(0, 0), P(0, 1), MIST, .2, .012);
      const step1 = (a, b, y0, y1, e) => { if (y1 > y0)
          line(P(a, y0), P(a, y1), GOLD, e, .03); line(P(a, y1), P(b, y1), GOLD, e, .03); };
      if (X < 700) {
          let was = 0;
          for (let n = 2; n <= X * draw; n++)
              if (!comp[n] || n === Math.floor(X * draw)) {
                  const y = pi[n - 1] / top;
                  line(P(was / X, y), P(n / X, y), GOLD, 1 + hot, .03);
                  if (!comp[n]) {
                      line(P(n / X, y), P(n / X, pi[n] / top), GOLD, 1 + hot, .03);
                      if (X < 120)
                          dot(P(n / X, pi[n] / top), GOLD, .9, .5);
                  }
                  was = n;
              }
          for (let n = 1; n <= X; n++)
              if (X < 200 || !comp[n])
                  dot(P(n / X, -.045), comp[n] || n < 2 ? BLUE : GOLD, comp[n] || n < 2 ? .25 : .9, Math.min(.35, .12 + 6 / X));
      }
      else {
          const M = 420;
          let y0 = 0;
          for (let i = 1; i <= M; i++) {
              const y = pi[Math.floor(i / M * X)] / top;
              line(P((i - 1) / M, y0), P(i / M, y), GOLD, 1 + hot, .03);
              y0 = y;
          }
          for (let i = 0; i < 160; i++) {
              const n = Math.floor((i + .5) / 160 * X);
              dot(P((i + .5) / 160, -.045), GOLD, .9 * 6 / Math.log(n + 2) * .6, .2);
          }
      }
      for (let i = 1; i <= 60; i++) {
          const u = i / 60, y = pi[Math.floor(u * X * (X < 700 ? draw : 1))] / top;
          line(P(u, 0), P(u, X < 700 && u > draw ? 0 : y), GOLD, .10, kit.lay.W / 60 * .8, GOLD, .03, .5);
      }
      if (curve > .01) {
          let was = null;
          for (let i = 0; i <= 160; i++) {
              const u = Math.max(i / 160, 3 / X), x = u * X, q = P(u, x / Math.log(x) / top);
              if (was && x > 3)
                  line(was, q, ROSE, 1.1 * curve, .028);
              was = q;
          }
      }
      xl.p.copy(P(1, -.11));
      xl.html = fmt(Math.round(X));
      xl.show = kit.now > 6 ? .9 : 0;
      yl.p.copy(P(1, pi[Math.floor(X)] / top + .06));
      yl.html = Math.abs(k - kT) < .01 ? `${fmt(pi[Math.round(X)] ?? pi[TOP])} primes` : '';
      yl.show = Math.abs(k - kT) < .01 && kit.now > 8.5 ? 1 : 0;
      eq.p.copy(P(.3, .72));
      U.uGlow.value.copy(P(.6, .2));
      U.uGlowC.value.copy(GOLD).multiplyScalar(.55);
      U.uFin.value += ((act === 'end' ? .9 : .35) - U.uFin.value) * dt * .7;
  };
  kit.stand(WIDE, TALL, BANK);
  return { pick, touch, grab, hand, key, state, update, about: "A staircase of light that rises by one at every prime. Press Enter to step back.", get act() { return act; } };
}
