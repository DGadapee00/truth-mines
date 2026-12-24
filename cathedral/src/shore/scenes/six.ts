// @ts-nocheck: a drawing, kept as it was when it was approved; what it is given and gives back is typed in kit.ts
/* eslint-disable */
import type { Kit, Scene } from '../kit';

/**
 * Ramsey's theorem in its smallest case, by hand: colour every thread among six stars gold or blue, and some three stars are joined
 * all in one colour. With five it can be avoided. Triangles are found from the colours each frame, and the argument at the end is run
 * on whatever colouring the visitor made.
 */
export default function six(kit: Kit): Scene {
  const { V, rnd, smooth, U, line, dot, spark, label, at, tell, GOLD, WHITE, BLUE, MIST, screen, near, wake, bell, tone } = kit;
  let act = 'open';
  const BANK = 3.6, WIDE = { eye: V(0, 2.2, 0), pitch: .13, y: 3.72, S: 2.2, z: 9 }, TALL = { eye: V(0, 2.2, 0), pitch: .2, y: 4.6, S: 2.2, z: 9 };
  kit.stand(WIDE, TALL, BANK);
  /* ---------- stars and threads ---------- */
  let n = 5, col = {}, moves = 0, chosen = -1, glowT = {}, proof = null, solvedAt = -99, sixAt = 1e9, tabbed = -1;
  const spots = Array.from({ length: 6 }, () => V(0, 0, 0));
  const goal = i => { const a = Math.PI / 2 + i / n * 6.2832 * -1; return V(kit.lay.S * Math.cos(a), kit.lay.y + kit.lay.S * Math.sin(a), kit.lay.z + .15 * Math.sin(i * 2)); };
  const pairs = () => { const a = []; for (let i = 0; i < n; i++)
      for (let j = i + 1; j < n; j++)
          a.push([i, j]); return a; }, id = (i, j) => (i < j ? i + '-' + j : j + '-' + i);
  const threes = () => { const a = []; for (let i = 0; i < n; i++)
      for (let j = i + 1; j < n; j++)
          for (let k = j + 1; k < n; k++) {
              const c = col[id(i, j)];
              if (c && c === col[id(j, k)] && c === col[id(i, k)])
                  a.push([i, j, k, c]);
          } return a; };
  const blank = () => pairs().filter(([i, j]) => !col[id(i, j)]).length, left = label('', 17);
  at(1.2, () => tell('Five stars. A thread runs between every two.', 6));
  at(7.5, () => { act = 'five'; tell('Touch a thread to make it gold. Touch it again to make it blue.', 9); });
  at(17, () => { if (act === 'five')
      tell('Colour them all, so that no three stars are joined all in one colour.', 30); });
  at(95, () => { if (act === 'five')
      tell('A whisper: what if the outside were all one colour?', 12); });
  const change = k => {
      col[k] = col[k] === 1 ? 2 : 1;
      moves++;
      glowT[k] = kit.now;
      bell(col[k] === 1 ? 330 : 247.5, .4);
      const bad = threes();
      if (bad.some(([a, b, c]) => [id(a, b), id(b, c), id(a, c)].includes(k)))
          tone(110, .05, .16, 1.6, 0, .03);
      if (act === 'five' && !blank() && !bad.length) {
          act = 'done5';
          solvedAt = kit.now;
          [220, 277.2, 330, 440].forEach((f, i) => at(i * .16, () => bell(f, .6)));
          tell('There. Not one triangle in a single colour. With five, it can be done.', 7);
          at(7.5, () => { n = 6; sixAt = kit.now; spots[5].set(0, kit.lay.y + 6, kit.lay.z + 6); act = 'six'; moves = 0; bell(550, .6); tell('Now a sixth star.', 5); });
          at(13, () => tell('Same again. Can you?', 20));
          at(13 + 75, () => offer());
      }
      if (act === 'six' && !blank() && moves > 11)
          offer();
  };
  const offer = () => { if (act !== 'six')
      return; act = 'offer'; tell('There is always one, somewhere. Keep trying, or touch any star to see why.', 60); };
  const reason = s => {
      pairs().forEach(([i, j]) => { const k = id(i, j); if (!col[k]) {
          col[k] = 1 + (i * 3 + j * 5) % 2;
          glowT[k] = kit.now;
      } });
      act = 'why';
      bell(220, .6);
      const others = [0, 1, 2, 3, 4, 5].filter(i => i !== s), gold = others.filter(i => col[id(s, i)] === 1), c = gold.length >= 3 ? 1 : 2, three = (c === 1 ? gold : others.filter(i => col[id(s, i)] === 2)).slice(0, 3), name = c === 1 ? 'gold' : 'blue', other = c === 1 ? 'blue' : 'gold';
      proof = { s, three, c, stage: 1 };
      tell('Stand at this star. Five threads leave it, in only two colours.', 7.5);
      at(8, () => { proof.stage = 2; bell(247.5, .5); tell(`So at least three of them share a colour. Here, ${name}.`, 7.5); });
      at(16, () => { proof.stage = 3; bell(277.2, .5); tell(`Look at the three stars they lead to. If any two of those are joined in ${name}, there is your triangle.`, 9.5); });
      at(26, () => { proof.stage = 4; bell(330, .5); tell(`And if none are, all three are joined in ${other}. And that is a triangle too.`, 9.5); });
      at(36, () => { proof = null; tell('So nobody can ever do it. Among any six, some order is always waiting.', 9); });
      at(46, () => { act = 'end'; tell('With enough stars, any pattern you name has to appear somewhere. Complete disorder is impossible.', 14); });
  };
  const segNear = (a, b, x, y) => { const [ax, ay] = screen(a), [bx, by] = screen(b), dx = bx - ax, dy = by - ay, t = Math.max(.12, Math.min(.88, ((x - ax) * dx + (y - ay) * dy) / (dx * dx + dy * dy))); return Math.hypot(x - ax - dx * t, y - ay - dy * t); };
  const pick = (x, y, reach) => {
      if (act === 'offer')
          for (let i = 0; i < n; i++)
              if (near(spots[i], x, y) < reach)
                  return 'star' + i;
      if (!['five', 'six', 'offer', 'end'].includes(act))
          return null;
      let best = null, d = reach;
      pairs().forEach(([i, j]) => { const q = segNear(spots[i], spots[j], x, y); if (q < d) {
          d = q;
          best = id(i, j);
      } });
      return best;
  };
  const touch = w => { wake(); if (!w)
      return false; if (w.startsWith('star')) {
      reason(+w.slice(4));
      return true;
  } if (['five', 'six', 'offer', 'end'].includes(act)) {
      change(w);
      return true;
  } return false; };
  const grab = () => false, hand = () => { };
  const key = k => { const a = pairs(); if (k === 'ArrowRight' || k === 'ArrowLeft') {
      tabbed = (tabbed + (k === 'ArrowRight' ? 1 : a.length - 1)) % a.length;
      return true;
  } if (k === 'Enter' || k === ' ') {
      if (tabbed < 0)
          tabbed = 0;
      touch(id(...a[tabbed % a.length]));
      return true;
  } if (k === 's' && act === 'offer') {
      reason(0);
      return true;
  } return false; };
  const state = () => ({ n, col: { ...col }, blank: blank(), threes: threes().length, proof: proof && { ...proof }, stars: spots.slice(0, n).map(screen), mid: Object.fromEntries(pairs().map(([i, j]) => [id(i, j), screen(spots[i].clone().lerp(spots[j], .3))])) });
  const update = dt => {
      for (let i = 0; i < 6; i++) {
          if (kit.now < 1)
              spots[i].copy(goal(i));
          else if (i < n)
              spots[i].lerp(goal(i), 1 - Math.exp(-dt * 1.6));
      }
      const pulse = .5 + .5 * Math.sin(kit.now * 2.6), bad = proof ? [] : threes(), inBad = {};
      bad.forEach(([a, b, c]) => [id(a, b), id(b, c), id(a, c)].forEach(k => { inBad[k] = 1; }));
      pairs().forEach(([i, j], m) => {
          const k = id(i, j), c = col[k], base = c === 1 ? GOLD : c === 2 ? BLUE : MIST, e0 = smooth(1.5 + m * .18, 3 + m * .18, kit.now) * (j === 5 ? smooth(1.5, 4, kit.now - sixAt) : 1);
          let e = c ? .8 : .22 + .10 * pulse, w = c ? .026 : .014;
          if (inBad[k]) {
              e = 1.15 + .5 * pulse;
              w = .04;
          }
          if (kit.over === k || (tabbed >= 0 && pairs()[tabbed % pairs().length].join('-') === k))
              e += .5;
          e += 1.2 * Math.max(0, 1 - (kit.now - (glowT[k] ?? -99)) / .8);
          if (proof) {
              const mine = i === proof.s || j === proof.s, o = i === proof.s ? j : i, tri = proof.three.includes(i) && proof.three.includes(j);
              e = mine ? (proof.stage === 1 || proof.three.includes(o) ? 1.2 : .12) : tri && proof.stage >= 3 ? 1 + .6 * pulse : .05;
          }
          const A = spots[i], B = spots[j], d = B.clone().sub(A), L = d.length(), px = -d.y / L, py = d.x / L;
          let was = [A, A];
          for (let q = 1; q <= 14; q++) {
              const t = q / 14, f = t * 14 + m + kit.now * .7, r = .05 * Math.sin(Math.PI * t), P = A.clone().lerp(B, t), a = P.clone(), b = P.clone();
              a.x += px * r * Math.sin(f);
              a.y += py * r * Math.sin(f);
              a.z += r * Math.cos(f);
              b.x -= px * r * Math.sin(f);
              b.y -= py * r * Math.sin(f);
              b.z -= r * Math.cos(f);
              const run = .8 + .5 * Math.pow(.5 + .5 * Math.sin(t * 5 - kit.now * 1.4 + m), 6);
              line(was[0], a, base, e * e0 * run, w);
              line(was[1], b, base, e * e0 * run * .7, w * .7);
              was = [a, b];
          }
      });
      for (let i = 0; i < n; i++) {
          const hot = kit.over === 'star' + i, on = proof ? (i === proof.s || (proof.stage >= 2 && proof.three.includes(i)) ? 1.3 : .4) : 1, e = smooth(.8 + i * .2, 2 + i * .2, kit.now);
          dot(spots[i], WHITE, 1.1 * on * e, .85 + (hot ? .3 : 0));
          dot(spots[i], MIST, .06 * on * e, 1.6, 2);
          if (act === 'offer' || (proof && i === proof.s))
              dot(spots[i], WHITE, .7 - .4 * pulse, .36 + .14 * pulse, 1);
      }
      const f = Math.max(0, 1 - (kit.now - solvedAt) / 3);
      if (f > .7)
          for (let i = 0; i < n; i++)
              spark(spots[i], rnd() < .5 ? GOLD : BLUE, .8, 2);
      left.p.set(0, kit.lay.y - kit.lay.S - .75, kit.lay.z);
      const b = blank();
      left.html = b ? `${b} to colour` : bad.length ? `${bad.length} ${bad.length === 1 ? 'triangle' : 'triangles'} in one colour` : '';
      left.show = ['five', 'six', 'offer', 'end'].includes(act) && moves + (act === 'six' ? 1 : 0) ? .75 : 0;
      U.uGlow.value.set(0, kit.lay.y, kit.lay.z);
      U.uGlowC.value.copy(bad.length ? (bad[0][3] === 1 ? GOLD : BLUE) : MIST).multiplyScalar(.35 + 1.2 * f);
      U.uFin.value += ((act === 'end' ? .9 : .35) - U.uFin.value) * dt * .7;
  };
  return { pick, touch, grab, hand, key, state, update, about: "Five stars, every two joined by a thread. Press Tab to move between threads, and Enter to change a colour.", get act() { return act; } };
}
