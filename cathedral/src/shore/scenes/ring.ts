// @ts-nocheck: a drawing, kept as it was when it was approved; what it is given and gives back is typed in kit.ts
/* eslint-disable */
import type { Kit, Scene } from '../kit';

/**
 * Which primes are a sum of two squares? The ring for p has radius sqrt(p), so it meets a light at (a, b) exactly when a^2 + b^2 = p; the
 * test is that sum, not the picture. Counted in quarter turns (p mod 4), the caught ones stop at 1 and the others at 3. Squares stop at 0
 * or 1, so two squares never stop at 3: that half is proved here. The other half, that every prime stopping at 1 is caught, is set.mm's 2sq.
 */
export default function ring(kit: Kit): Scene {
  const { V, smooth, U, line, dot, spark, label, at, tell, GOLD, WHITE, BLUE, ROSE, MIST, screen, near, wake, bell, tone } = kit;
  let act = 'open';
  const BANK = 3.6, WIDE = { eye: V(0, 2.2, 0), pitch: .12, y: 4.0, S: .40, z: 9, row: 1, gap: .78 }, TALL = { eye: V(0, 2.2, 0), pitch: .21, y: 5.0, S: .39, z: 9, row: 2, gap: .92 };
  kit.stand(WIDE, TALL, BANK);
  /* ---------- the field, the ring, the primes ---------- */
  const PR = [5, 7, 13, 11, 17, 3, 29, 19, 37, 23], SQ = [0, 1, 4, 9, 16, 25, 36], P = (x, y) => V(-x * kit.lay.S, kit.lay.y + y * kit.lay.S, kit.lay.z);
  const pairOf = p => { for (let a = 1; a * a < p; a++) {
      const b = Math.sqrt(p - a * a);
      if (Number.isInteger(b))
          return [a, b];
  } return null; };
  let ring = null, tried = new Set(), sel = 0, phase = 0, phaseAt = -99, legs = 0, dial = 0;
  const nums = PR.map(p => { const l = label('', 22); l.html = String(p); l.p = V(0, 0, 9); l.n = p; return l; }), sqs = SQ.map(s => { const l = label('', 19); l.html = String(s); l.p = V(0, 0, 9); return l; }), says = label('', 24), stop = ['0', '1', '2', '3'].map(s => { const l = label('', 17); l.html = s; return l; });
  at(1.2, () => tell('A field of lights, one at every crossing.', 5.5));
  at(7, () => { legs = 1; tell('Go 2 across and 1 up. How far have you come? Two squares tell you: 2² + 1² = 5.', 9); });
  at(16.5, () => { legs = 2; send(5); tell('So the ring for 5 catches a light.', 7); });
  at(24, () => { legs = 0; act = 'try'; tell('Which primes can be caught? Touch one, and send its ring.', 30); });
  const send = p => { const q = pairOf(p); ring = { p, r: 0, to: Math.sqrt(p), q, at: kit.now, hit: false }; tone(110, 0, .12, 3, 0, 1); says.html = ''; };
  const landed = () => {
      ring.hit = true;
      ring.hitAt = kit.now;
      tried.add(ring.p);
      const { p, q } = ring;
      if (q) {
          bell(330, .7);
          bell(440, .4);
          for (const [a, b] of [q, [q[1], q[0]]])
              for (const s of [1, -1])
                  for (const u of [1, -1])
                      for (let k = 0; k < 9; k++)
                          spark(P(a * s, b * u), GOLD, .7, 1.8);
          says.html = `${p} = ${q[1]}² + ${q[0]}²`;
      }
      else {
          tone(165, 0, .16, 2.5, 0, .05);
          says.html = `${p} slips through`;
      }
      if (act === 'try' && tried.size === 4)
          tell('Some are caught. Some slip through every time.', 7);
      if (act === 'try' && tried.size === PR.length) {
          act = 'wonder';
          at(4, () => { ring = null; phase = 1; phaseAt = kit.now; tell('Gold were caught. Blue slipped through. Is there any telling which will be which?', 9); });
          at(14, () => tell('Look for it yourself, before you go on.', 9));
          at(24, () => { act = 'count'; tell('Touch the star when you want to look closer.', 60); });
      }
  };
  const closer = () => {
      act = 'turns';
      bell(220, .6);
      tell('Count each one out in quarter turns.', 6);
      at(3, () => { phase = 2; phaseAt = kit.now; });
      at(8.5, () => tell('Every gold one stops after 1. Every blue one stops after 3.', 9));
      at(18.5, () => { phase = 3; phaseAt = kit.now; bell(277.2, .5); tell('Now count out the squares: 1, 4, 9, 16, 25… They only ever stop at 0 or 1.', 10); });
      at(29.5, () => { tell('So two squares together can stop at 0, 1 or 2. <b>Never at 3.</b>', 9); bell(330, .5); });
      at(39.5, () => { phase = 4; phaseAt = kit.now; tell('That is why the blue ones slip through, and why they always will.', 9); });
      at(49.5, () => { bell(440, .5); tell('That every gold one is caught, however far you count, is harder. Fermat announced it in 1640. Euler proved it, a century later.', 12); });
      at(62, () => { act = 'end'; phase = 1; phaseAt = kit.now; tell('And 2, the only even prime, is caught too: 1² + 1². Send any ring you like.', 14); });
  };
  const seat = i => { const k = Math.ceil(PR.length / kit.lay.row), c = i % k, r = Math.floor(i / k); return V((k - 1) / 2 * kit.lay.gap - c * kit.lay.gap, kit.lay.y - kit.lay.S * 6.2 - (kit.tall ? .75 : .45) - r * .72, kit.lay.z); };
  const stand = [[1, 0], [0, 1], [-1, 0], [0, -1]], R = 6.1;
  const around = (s, k, n) => { const [x, y] = stand[s], o = (k - (n - 1) / 2) * 1.75; return P(x * R * .62 + (y ? o : 0), y * R * .62 + (x ? o : 0)); };
  const pick = (x, y, reach) => { if (act === 'count' && near(P(0, 0), x, y) < reach * 1.6)
      return 'star'; if (!['try', 'end'].includes(act) || (ring && !ring.hit))
      return null; let best = null, d = reach; nums.forEach((l, i) => { const q = near(l.p, x, y); if (q < d) {
      d = q;
      best = 'n' + i;
  } }); return best; };
  const touch = w => { wake(); if (w === 'star' && act === 'count') {
      closer();
      return true;
  } if (w && w[0] === 'n' && ['try', 'end'].includes(act)) {
      sel = +w.slice(1);
      send(PR[sel]);
      if (act === 'try' && tried.size < 3)
          tell('');
      return true;
  } return false; };
  const grab = () => false, hand = () => { };
  const key = k => { if (k === 'ArrowRight' || k === 'ArrowLeft') {
      sel = (sel + (k === 'ArrowRight' ? 1 : PR.length - 1)) % PR.length;
      return true;
  } if (k === 'Enter' || k === ' ') {
      touch(act === 'count' ? 'star' : 'n' + sel);
      return true;
  } return false; };
  const state = () => ({ tried: [...tried], ring: ring && { ...ring }, phase, says: says.html, star: screen(P(0, 0)), nums: nums.map(l => screen(l.p)), kinds: PR.map(p => [p, !!pairOf(p), p % 4]) });
  const update = dt => {
      const born = smooth(.6, 4, kit.now), pulse = .5 + .5 * Math.sin(kit.now * 2.6), dim = phase >= 2 ? 1 - .75 * smooth(0, 1.5, kit.now - (phase === 2 ? phaseAt : -99)) : 1;
      dial += ((phase >= 2 ? 1 : 0) - dial) * (1 - Math.exp(-dt * 1.5));
      if (ring) {
          const d = ring.to - ring.r;
          ring.r = ring.hit ? ring.to : Math.min(ring.to, ring.r + dt * (1.1 + .5 * d));
          if (!ring.hit && ring.r >= ring.to)
              landed();
      }
      for (let x = -6; x <= 6; x++)
          for (let y = -6; y <= 6; y++) {
              const d = Math.hypot(x, y);
              if (!d || d > 6.4)
                  continue;
              const wave = smooth(d * .35, 1.5 + d * .35, kit.now), hit = ring && ring.hit && x * x + y * y === ring.p, brush = ring && !ring.hit ? Math.exp(-((d - ring.r) ** 2) * 14) : 0;
              dot(P(x, y), hit ? GOLD : MIST, (hit ? 1.5 : .30 + .10 * Math.sin(kit.now * 1.3 + x * 2.1 + y * 3.7) + .8 * brush) * wave * dim, hit ? .75 : .30);
          }
      dot(P(0, 0), WHITE, 1.1 * born, .8);
      dot(P(0, 0), GOLD, .08 * born, 1.8, 2);
      if (act === 'count')
          dot(P(0, 0), WHITE, .8 - .4 * pulse, .36 + .16 * pulse, 1);
      if (legs) {
          const e = smooth(7.4, 8.6, kit.now), f = smooth(8.8, 9.8, kit.now), g = smooth(10.4, 11.6, kit.now);
          line(P(0, 0), P(2 * e, 0), BLUE, 1, .03);
          if (f)
              line(P(2, 0), P(2, f), ROSE, 1, .03);
          if (g)
              line(P(0, 0), P(2 * g, g), WHITE, .9, .03);
      }
      if (ring) {
          const c = !ring.hit ? WHITE : ring.q ? GOLD : BLUE, e = ring.hit ? 1.1 + 1.2 * Math.max(0, 1 - (kit.now - ring.hitAt) / 1.2) : .9, M = 120;
          for (let s = 0; s < 2; s++)
              for (let i = 0; i < M; i++) {
                  const a = i / M * 6.2832, b = (i + 1) / M * 6.2832, w = .07 * s, ra = ring.r + w * Math.sin(a * 15 + kit.now * 1.5), rb = ring.r + w * Math.sin(b * 15 + kit.now * 1.5);
                  line(P(ra * Math.cos(a), ra * Math.sin(a)), P(rb * Math.cos(b), rb * Math.sin(b)), c, e * (s ? .4 : 1), s ? .014 : .03);
              }
          if (ring.hit && ring.q && !legs) {
              const [a, b] = ring.q;
              line(P(0, 0), P(b, 0), BLUE, .8, .022);
              line(P(b, 0), P(b, a), ROSE, .8, .022);
          }
      }
      // the dial of quarter turns
      if (dial > .01) {
          const M = 96, spin = (kit.now * .22) % 1;
          for (let i = 0; i < M; i++) {
              const a = i / M * 6.2832, b = (i + 1) / M * 6.2832, q = R * .40, lead = Math.pow(1 - ((spin - i / M + 1) % 1), 5);
              line(P(q * Math.cos(a), q * Math.sin(a)), P(q * Math.cos(b), q * Math.sin(b)), WHITE, (.25 + .9 * lead) * dial, .02);
          }
          stand.forEach(([x, y], s) => dot(P(x * R * .40, y * R * .40), s === 1 ? GOLD : s === 3 ? BLUE : MIST, 1.1 * dial, .7));
      }
      stop.forEach((l, s) => { const [x, y] = stand[s]; l.p.copy(P(x * R * .27, y * R * .27)); l.show = dial * .9; });
      const golds = PR.filter(pairOf).sort((a, b) => a - b), blues = PR.filter(p => !pairOf(p)).sort((a, b) => a - b);
      nums.forEach((l, i) => {
          const p = PR[i], g = !!pairOf(p), list = g ? golds : blues, k = list.indexOf(p);
          let to = seat(i);
          if (phase === 1) {
              const o = kit.lay.row === 1 ? seat(g ? k : 5 + k) : seat((g ? 0 : 5) + k);
              to = o;
              if (kit.lay.row === 1)
                  to.x += g ? .3 : -.3;
          }
          if (phase >= 2)
              to = around(g ? 1 : 3, k, list.length);
          if (phase === 3)
              to.y += g ? .62 : 0;
          if (kit.now < 1)
              l.p.copy(to);
          else
              l.p.lerp(to, 1 - Math.exp(-dt * 2.2));
          const t = tried.has(p), c = !t ? MIST : g ? GOLD : BLUE, e = smooth(17 + i * .3, 19 + i * .3, kit.now) * (p === 5 || act !== 'open' ? 1 : .5), hot = kit.over === 'n' + i || (sel === i && ['try', 'end'].includes(act));
          l.show = e;
          const q = l.p.clone();
          q.y -= .30;
          dot(q, c, (t ? 1 : .5 + .3 * pulse * (act === 'try' ? 1 : 0)) * e, hot ? .85 : .55);
      });
      sqs.forEach((l, i) => { const s = SQ[i] % 4, list = SQ.filter(v => v % 4 === s), on = phase === 3 ? smooth(i * .4, 1 + i * .4, kit.now - phaseAt) : 0, to = around(s, list.indexOf(SQ[i]), list.length); if (s === 0)
          to.x -= .35; l.p.copy(to); l.show = on; if (on) {
          const q = to.clone();
          q.y -= .24;
          dot(q, WHITE, .8 * on, .4);
      } });
      says.p.set(0, kit.lay.y + kit.lay.S * 6.2 + .42, kit.lay.z);
      says.show = ring && ring.hit && !legs ? 1 : 0;
      U.uGlow.value.copy(P(0, 0));
      U.uGlowC.value.copy(ring && ring.hit ? (ring.q ? GOLD : BLUE) : MIST).multiplyScalar(.5);
      U.uFin.value += ((act === 'end' ? .9 : .35) - U.uFin.value) * dt * .7;
  };
  return { pick, touch, grab, hand, key, state, update, about: "A field of lights at every crossing of a grid. Press the left and right arrows to choose a prime, and Enter to send its ring.", get act() { return act; } };
}
