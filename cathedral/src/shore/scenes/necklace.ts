// @ts-nocheck: a drawing, kept as it was when it was approved; what it is given and gives back is typed in kit.ts
/* eslint-disable */
import type { Kit, Scene } from '../kit';

/**
 * Fermat's little theorem by counting necklaces. With p beads and a colours there are a^p strings. Turning sorts them into families; when p is
 * prime a family has p members, unless every bead is the same colour, which happens a times. So p divides a^p - a. Families are found by
 * turning each string, not assumed. With 6 beads the families come out uneven, and 6 does not divide 62.
 */
export default function necklace(kit: Kit): Scene {
  const { V, smooth, U, line, dot, label, at, tell, GOLD, WHITE, BLUE, MIST, screen, near, wake, bell } = kit;
  let act = 'open';
  const BANK = 3.6, WIDE = { eye: V(0, 2.2, 0), pitch: .13, y: 3.95, S: 1.9, z: 9, cols: 8, gx: 1.5, gy: 1.12 }, TALL = { eye: V(0, 2.2, 0), pitch: .2, y: 5.2, S: 1.9, z: 9, cols: 5, gx: 1.1, gy: 1.12 };
  let n = 5, beads = [0, 0, 0, 0, 0], turn = 0, turnT = 0, orbit = [], all = 0, allAt = -99, seen = 0, six = false;
  const COLS = [BLUE, GOLD];
  const spin = b => [b[b.length - 1], ...b.slice(0, -1)], fam = b => { const s = new Set(); let q = b; for (let i = 0; i < b.length; i++) {
      s.add(q.join(''));
      q = spin(q);
  } return [...s]; };
  const families = m => { const left = new Set(Array.from({ length: 1 << m }, (_, i) => i.toString(2).padStart(m, '0'))), out = []; while (left.size) {
      const f = fam([...left][0].split('').map(Number));
      f.forEach(x => left.delete(x));
      out.push(f);
  } return out.sort((a, b) => b.length - a.length); };
  const at5 = (i, r = kit.lay.S, t = turn, m = n) => { const a = Math.PI / 2 - (i + t) / m * 6.2832; return V(-r * Math.cos(a), kit.lay.y + r * Math.sin(a), kit.lay.z); };
  const looksL = label('', 22), form = label('', 28);
  at(1.2, () => tell('A necklace of five beads.', 5));
  at(6.5, () => { act = 'colour'; tell('Touch any bead to change its colour. Make one you like, with both colours in it.', 40); });
  const flip = i => { beads[i] = 1 - beads[i]; bell(beads[i] ? 330 : 247.5, .5); orbit = []; if (act === 'colour' && beads.some(b => b !== beads[0])) {
      act = 'turn';
      tell('Now touch the middle, to turn it one place.', 40);
  } };
  const turnIt = () => {
      if (Math.abs(turnT - turn) > .02)
          return;
      if (!orbit.length)
          orbit = [beads.join('')];
      beads = spin(beads);
      turnT = 0;
      turn = -1;
      const s = beads.join(''), back = orbit.includes(s);
      if (!back)
          orbit.push(s);
      bell(220 * [1, 9 / 8, 5 / 4, 3 / 2, 5 / 3, 2][orbit.length % 6], .5);
      if (back) {
          const m = orbit.length;
          seen++;
          if (act === 'turn') {
              if (n === 5) {
                  tell(m === 1 ? 'One colour only: it looks the same however you turn it. Try one with both.' : `Back where it began. It passed through ${m} different looks.`, 8);
                  if (m > 1 && !six) {
                      act = 'more';
                      at(8.5, () => { act = 'turn2'; seen = 0; tell('Change some beads, and try another. Can you make one that comes home sooner?', 60); });
                  }
              }
          }
          else if (act === 'turn2') {
              tell(m === 1 ? 'One colour. That is the only kind that comes home early.' : 'Five again.', 6);
              if (seen >= 2 || m === 1) {
                  act = 'wait';
                  at(6, show5);
              }
          }
          else if (act === 'six') {
              tell(m < 6 && m > 1 ? `Home after only ${m}. With six beads, a pattern can repeat inside itself, because 6 can be split.` : m === 1 ? 'One colour, as before. Mix them.' : 'Six looks, this time. Try gold, blue, gold, blue, gold, blue.', 9);
              if (m < 6 && m > 1) {
                  act = 'wait';
                  at(9.5, show6);
              }
          }
          orbit = [];
      }
  };
  const show5 = () => {
      all = 5;
      allAt = kit.now;
      bell(330, .5);
      tell('Here is every necklace of five beads in two colours. There are 2 × 2 × 2 × 2 × 2 of them: 32.', 9);
      at(10, () => { all = 5.5; bell(277.2, .5); tell('Put each with the ones it can turn into. Five is prime, so no pattern can repeat inside it, and every family has exactly five.', 11); });
      at(22, () => { form.html = '2⁵ − 2 = 30 = 5 × 6'; form.show = 1; tell('Only the two plain ones stand alone. So 32, less 2, has to be a number of fives.', 9.5); });
      at(32.5, () => { all = 0; form.show = 0; n = 6; beads = [0, 0, 0, 0, 0, 0]; orbit = []; act = 'six'; tell('Would it work for any number? Try six beads. Look for one that comes home early.', 60); });
  };
  const show6 = () => {
      all = 6.5;
      allAt = kit.now;
      form.html = '2⁶ − 2 = 62';
      form.show = 1;
      tell('So the families come out uneven: sixes, but threes and a two as well. And 62 is not a number of sixes.', 10);
      at(11, () => { bell(330, .5); form.html = 'a<sup>p</sup> − a &nbsp;is always a multiple of p'; tell('For every prime p, and any number of colours a. Pierre de Fermat wrote it in a letter in 1640, and said his proof was too long to send.', 12); });
      at(24, () => tell('You have just seen one in a handful of beads. Today this law guards almost every secret sent over the internet.', 10));
      at(35, () => { act = 'end'; all = 0; form.show = 0; tell('Keep turning.', 10); });
  };
  const pick = (x, y, reach) => { if (all || !['colour', 'turn', 'turn2', 'six', 'end', 'more'].includes(act))
      return null; for (let i = 0; i < n; i++)
      if (near(at5(i, kit.lay.S, 0), x, y) < reach)
          return 'b' + i; return act !== 'colour' && near(V(0, kit.lay.y, kit.lay.z), x, y) < reach * 1.7 ? 'mid' : null; };
  const touch = w => { wake(); if (!w || all)
      return false; if (w === 'mid' && ['turn', 'turn2', 'six', 'end', 'more'].includes(act)) {
      turnIt();
      return true;
  } if (w[0] === 'b' && ['colour', 'turn', 'turn2', 'six', 'end', 'more'].includes(act)) {
      flip(+w[1]);
      return true;
  } return false; };
  const grab = () => false, hand = () => { };
  const key = k => { if (k >= '1' && k <= String(n)) {
      touch('b' + (k - 1));
      return true;
  } if (k === 'Enter' || k === ' ') {
      touch('mid');
      return true;
  } return false; };
  const state = () => ({ n, beads: beads.join(''), orbit: orbit.length, all, fam5: families(5).map(f => f.length), fam6: families(6).map(f => f.length), beadAt: Array.from({ length: n }, (_, i) => screen(at5(i, kit.lay.S, 0))), mid: screen(V(0, kit.lay.y, kit.lay.z)) });
  const F = { 5: families(5), 6: families(6) }, small = {};
  const ringAt = (c, r, str, e, size) => { const m = str.length; let was = null; for (let i = 0; i <= 24; i++) {
      const a = i / 24 * 6.2832, q = V(c.x - r * Math.cos(a), c.y + r * Math.sin(a), c.z);
      if (was)
          line(was, q, MIST, .28 * e, .010);
      was = q;
  } for (let i = 0; i < m; i++) {
      const a = Math.PI / 2 - i / m * 6.2832;
      dot(V(c.x - r * Math.cos(a), c.y + r * Math.sin(a), c.z), COLS[+str[i]], 1.0 * e, size);
  } };
  const update = dt => {
      turn += (turnT - turn) * (1 - Math.exp(-dt * 5));
      if (Math.abs(turn - turnT) < .004)
          turn = turnT;
      const pulse = .5 + .5 * Math.sin(kit.now * 2.6), e = smooth(.8, 2.6, kit.now) * (all ? 0 : 1);
      if (!all) {
          let was = null, w2 = null;
          for (let i = 0; i <= 90; i++) {
              const a = i / 90 * 6.2832, r = kit.lay.S, q = V(-r * Math.cos(a), kit.lay.y + r * Math.sin(a), kit.lay.z), r2 = r + .05 * Math.sin(a * 20 + kit.now), q2 = V(-r2 * Math.cos(a), kit.lay.y + r2 * Math.sin(a), kit.lay.z);
              if (was) {
                  line(was, q, MIST, .6 * e, .02);
                  line(w2, q2, MIST, .3 * e, .012);
              }
              was = q;
              w2 = q2;
          }
          for (let i = 0; i < n; i++) {
              const q = at5(i), c = COLS[beads[i]], hot = kit.over === 'b' + i;
              dot(q, c, 1.5 * e, 1.5 + (hot ? .4 : 0));
              dot(q, c, .12 * e, 1.6, 2);
              if (act === 'colour')
                  dot(q, WHITE, (.4 - .2 * pulse) * e, .5 + .1 * pulse, 1);
          }
          if (act !== 'colour' && act !== 'open') {
              const g = kit.over === 'mid' ? .4 : 0;
              for (let i = 0; i < 20; i++) {
                  const a = Math.PI * .9 - i / 20 * 4.6, b = a - .23;
                  line(V(-.5 * Math.cos(a), kit.lay.y + .5 * Math.sin(a), kit.lay.z), V(-.5 * Math.cos(b), kit.lay.y + .5 * Math.sin(b), kit.lay.z), WHITE, (.3 + .35 * pulse + g) * i / 20, .025);
              }
          }
      }
      if (all) {
          const m = Math.floor(all), sorted = all !== 5, list = F[m];
          let idx = 0;
          const W = kit.tall ? 6.2 : 13, H = kit.tall ? 9.4 : 4.6, y0 = kit.lay.y + (kit.tall ? 2.6 : 2.2);
          const tot = m === 5 ? 32 : 64, sc = m === 5 ? 1 : .72;
          list.forEach((f, fi) => f.forEach((s, si) => {
              let x, y;
              if (sorted) {
                  if (kit.tall) {
                      const big = f.length > 3, row = fi;
                      x = (si - (f.length - 1) / 2) * 1.02 * (m === 5 ? 1 : .92);
                      y = y0 - row * (m === 5 ? .98 : .56);
                  }
                  else {
                      const per = m === 5 ? 4 : 7, cx = fi % per, ry = Math.floor(fi / per);
                      const a = si / f.length * 6.2832;
                      x = (cx - (per - 1) / 2) * (m === 5 ? 3.3 : 1.86);
                      y = y0 - .35 - ry * (m === 5 ? 2.35 : 2.3);
                      if (f.length > 1) {
                          x += (m === 5 ? .85 : .62) * Math.sin(a);
                          y += (m === 5 ? .78 : .66) * Math.cos(a);
                      }
                  }
              }
              else {
                  const c = kit.tall ? 5 : 8;
                  x = (idx % c - (c - 1) / 2) * (kit.tall ? 1.2 : 1.5);
                  y = y0 - Math.floor(idx / c) * (kit.tall ? 1.12 : 1.15);
              }
              const key2 = m + s, to = V(-x, y, kit.lay.z), q = small[key2] ??= to.clone();
              q.lerp(to, 1 - Math.exp(-dt * 2));
              ringAt(q, (kit.tall ? .32 : .28) * (sorted ? sc * .92 : 1), s, smooth(idx * .05, .8 + idx * .05, kit.now - allAt), .30 * (m === 5 ? 1 : .8));
              idx++;
          }));
      }
      looksL.p.set(0, kit.lay.y - kit.lay.S - .62, kit.lay.z);
      looksL.html = orbit.length ? `${orbit.length} ${orbit.length === 1 ? 'look' : 'looks'} so far` : '';
      looksL.show = orbit.length && !all ? .85 : 0;
      form.p.set(0, kit.tall ? kit.lay.y + 4.1 : 1.05, kit.lay.z);
      U.uGlow.value.set(0, kit.lay.y, kit.lay.z);
      U.uGlowC.value.copy(beads.reduce((a, b) => a + b, 0) * 2 > n ? GOLD : BLUE).multiplyScalar(.5);
      U.uFin.value += ((act === 'end' ? .9 : .35) - U.uFin.value) * dt * .7;
  };
  kit.stand(WIDE, TALL, BANK);
  return { pick, touch, grab, hand, key, state, update, about: "A necklace of five beads. Press the keys 1 to 5 to change a bead, and Enter to turn it.", get act() { return act; } };
}
