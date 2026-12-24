// @ts-nocheck: a drawing, kept as it was when it was approved; what it is given and gives back is typed in kit.ts
/* eslint-disable */
import type { Kit, Scene } from '../kit';

/**
 * Euclid's algorithm as a picture. Cutting the largest square from an a by b rectangle is one step of it; the last square's side is the
 * greatest common divisor, computed here from the cuts themselves. Whole sides always end. For the golden rectangle each cut leaves
 * the same shape, so it never ends, and x = 1 + 1/x. (Drawn to twelve squares; the shape is exact at each.)
 */
export default function cut(kit: Kit): Scene {
  const { V, rnd, smooth, U, line, dot, spark, label, at, tell, C, GOLD, WHITE, BLUE, ROSE, screen, wake, bell } = kit;
  let act = 'open';
  const BANK = 3.6, WIDE = { eye: V(0, 2.2, 0), pitch: .13, y: 3.9, S: 7.6, z: 9 }, TALL = { eye: V(0, 2.2, 0), pitch: .2, y: 5.2, S: 5.3, z: 9 };
  const PHI = (1 + Math.sqrt(5)) / 2, SET = [[45, 30], [35, 25], [34, 21], [PHI, 1]], HUES = [GOLD, ROSE, BLUE, C('#8fe0c0'), C('#c9a2ff')];
  let n = 0, rest = null, cuts = [], cutAt = -99, side = 0, whole = 1, laid = -99, arcs = 0;
  const wl = label('', 25), hl = label('', 25), gl = label('', 26), nums = Array.from({ length: 12 }, () => label('', 18)), eq = label('', 26);
  const P = (x, y) => { const [w, h] = SET[n], k = kit.lay.S / w; return V(-(x - w / 2) * k, kit.lay.y + (y - h / 2) * k, kit.lay.z); };
  const start = i => { n = i; const [w, h] = SET[i]; rest = { x: 0, y: 0, w, h }; cuts = []; side = 0; laid = kit.now; whole = i < 3; arcs = 0; };
  const cut = () => {
      const r = rest, s = Math.min(r.w, r.h), wide = r.w > r.h;
      let x = r.x, y = r.y;
      const d = cuts.length % 4;
      if (Math.abs(r.w - r.h) < 1e-9 * s) {
          rest = { ...r, w: 0, h: 0 };
      }
      else if (wide) {
          if (d === 2) {
              x = r.x + r.w - s;
              rest = { ...r, w: r.w - s };
          }
          else
              rest = { ...r, x: r.x + s, w: r.w - s };
      }
      else {
          if (d === 1) {
              y = r.y + r.h - s;
              rest = { ...r, h: r.h - s };
          }
          else
              rest = { ...r, y: r.y + s, h: r.h - s };
      }
      cuts.push({ x, y, s, at: kit.now, d });
      cutAt = kit.now;
      bell(165 * Math.pow(1.122, cuts.length * 2), .6);
      for (let i = 0; i < 24; i++)
          spark(P(x + rnd() * s, y + rnd() * s), HUES[(cuts.length - 1) % 5], .5, 1.4);
  };
  start(0);
  at(1.2, () => tell('A sheet of light, 45 steps wide and 30 high.', 5.5));
  at(7, () => tell('Is there a single square tile that would pave it exactly? What is the largest?', 8));
  at(15.5, () => { act = 'cut'; tell('Here is a way to find out. Touch the sheet, and cut off the largest square you can.', 40); });
  const done = () => rest.w * rest.h < 1e-12;
  const after = () => {
      if (n < 3 && !done()) {
          if (cuts.length === 1)
              tell('Now again, from what is left.', 20);
          return;
      }
      if (n === 0) {
          act = 'hold';
          at(1.2, () => tell('Nothing left. The last square is 15 across, and 15 paves it all: 3 one way, 2 the other.', 9));
          at(11, () => tell('Whatever paves the whole sheet must pave what is left after each cut. So the last square is the largest that can.', 9.5));
          at(21.5, () => { start(1); act = 'cut'; tell('Try 35 by 25. What do you expect?', 30); });
      }
      else if (n === 1) {
          act = 'hold';
          at(1.2, () => tell('5. This is the oldest recipe still in daily use. Euclid wrote it down 23 centuries ago.', 9));
          at(11, () => { start(2); act = 'cut'; tell('Now 34 by 21.', 30); });
      }
      else if (n === 2) {
          act = 'hold';
          at(1.2, () => tell('It took eight cuts, and it only stopped at 1. These two numbers have nothing in common.', 8.5));
          at(10.5, () => tell('With whole numbers it always stops. The squares keep shrinking, and they can never go below 1.', 9));
          at(20.5, () => { start(3); act = 'cut'; tell('But not every sheet has whole sides. Cut this one.', 30); });
      }
      else if (cuts.length === 1)
          tell('What is left has the very same shape as the sheet you began with. Cut again.', 30);
      else if (cuts.length === 4)
          tell('And again. And again.', 14);
      else if (cuts.length === 9) {
          act = 'hold';
          arcs = kit.now;
          bell(330, .5);
          tell('It will never stop. Each cut leaves the same shape, only smaller.', 8.5);
          at(9.5, () => tell('So no tile, however small, can ever pave it. Its sides share no measure at all.', 8.5));
          at(19, () => { eq.html = 'x = 1 + <span class="fr"><i>1</i><i>x</i></span>'; eq.show = 1; tell('Call its width x and its height 1. Cut off the square, and what is left is the same shape, turned on its side.', 10); });
          at(30, () => { eq.html = 'x = 1 + <span class="fr"><i>1</i><i>1 + <span class="fr"><i>1</i><i>1 + …</i></span></i></span> = 1.618…'; bell(440, .5); tell('So x is 1, plus 1 over itself, forever. This is the golden ratio, the number that is hardest of all to pin down with a fraction.', 11); });
          at(42, () => { act = 'end'; tell('Touch it to cut deeper. The spiral has no last turn.', 14); });
      }
  };
  const pick = (x, y) => { if (!['cut', 'end'].includes(act) || kit.now - cutAt < .5 || kit.now - laid < 1)
      return null; const [w, h] = SET[n], [ax, ay] = screen(P(0, h)), [bx, by] = screen(P(w, 0)); return x > ax - 12 && x < bx + 12 && y > ay - 12 && y < by + 12 ? 'sheet' : null; };
  const touch = w => { wake(); if (w !== 'sheet' || !['cut', 'end'].includes(act))
      return false; if (act === 'end') {
      if (cuts.length >= 12) {
          start(3);
          return true;
      }
      cut();
      return true;
  } cut(); after(); return true; };
  const grab = () => false, hand = () => { };
  const key = k => { if (k === 'Enter' || k === ' ') {
      touch('sheet');
      return true;
  } return false; };
  const state = () => ({ n, cuts: cuts.map(c => c.s), rest: { ...rest }, done: done(), centre: screen(P(SET[n][0] / 2, SET[n][1] / 2)) });
  const rect = (x, y, w, h, c, e, wd) => { const Z = [P(x, y), P(x + w, y), P(x + w, y + h), P(x, y + h)]; for (let i = 0; i < 4; i++) {
      const A = Z[i], B = Z[(i + 1) % 4];
      let a = A, b = A;
      for (let j = 1; j <= 12; j++) {
          const t = j / 12, q = A.clone().lerp(B, t), r = q.clone(), f = t * 12.566 + kit.now * .8 + i;
          r.x += .025 * Math.sin(f);
          r.y += .025 * Math.cos(f);
          line(a, q, c, e, wd);
          line(b, r, c, e * .5, wd * .5);
          a = q;
          b = r;
      }
  } };
  const update = dt => {
      const [w, h] = SET[n], e = smooth(0, 1.8, kit.now - laid) * smooth(.8, 2.5, kit.now), pulse = .5 + .5 * Math.sin(kit.now * 2.6);
      rect(0, 0, w, h, WHITE, .55 * e, .022);
      if (rest.w > 1e-9 && rest.h > 1e-9)
          rect(rest.x, rest.y, rest.w, rest.h, WHITE, (.35 + (act === 'cut' || act === 'end' ? .35 * pulse + (kit.over ? .3 : 0) : 0)) * e, .02);
      cuts.forEach((c, i) => {
          const g = smooth(0, .8, kit.now - c.at), col = HUES[i % 5], m = c.s * .5 * (1 - g) * .2, fl = Math.max(0, 1 - (kit.now - c.at) / 1.4);
          rect(c.x + m, c.y + m, c.s - 2 * m, c.s - 2 * m, col, (.8 + fl) * g, .026);
          const rows = Math.max(3, Math.min(14, Math.round(c.s / w * 26)));
          for (let j = 0; j < rows; j++) {
              const t = (j + .5) / rows * c.s;
              line(P(c.x, c.y + t), P(c.x + c.s, c.y + t), col, (.09 + .25 * fl) * g, c.s / rows * kit.lay.S / w * .5, col, (.09 + .25 * fl) * g, .4);
          }
          const px = c.s / w * kit.lay.S;
          nums[i % 12].p.copy(P(c.x + c.s / 2, c.y + c.s / 2));
          nums[i % 12].html = String(Math.round(c.s));
          nums[i % 12].want = whole && px > .32 ? g : 0;
      });
      nums.forEach((l, i) => { l.show = i < cuts.length ? l.want : 0; });
      if (arcs) {
          const g = smooth(0, 6, kit.now - arcs) * cuts.length;
          let was = null;
          cuts.forEach((c, i) => { for (let j = 0; j <= 14; j++) {
              const t = i + j / 14;
              if (t > g + .001 && act !== 'end')
                  return;
              const a = j / 14 * Math.PI / 2, s = c.s, q = [[c.x + s, c.y, Math.PI, -1], [c.x, c.y, Math.PI / 2, -1], [c.x, c.y + s, 0, -1], [c.x + s, c.y + s, -Math.PI / 2, -1]][c.d], an = q[2] - a, p = P(q[0] + s * Math.cos(an), q[1] + s * Math.sin(an));
              if (was && j)
                  line(was, p, WHITE, 1.2, .035);
              was = p;
          } });
          if (was)
              dot(was, WHITE, 1.2, .7);
      }
      wl.p.copy(P(w / 2, h));
      wl.p.y += .32;
      wl.html = whole ? String(w) : 'x';
      hl.p.copy(P(w, h / 2));
      hl.p.x -= .36;
      hl.html = whole ? String(h) : '1';
      wl.show = hl.show = e;
      const last = cuts[cuts.length - 1];
      gl.p.copy(P(w / 2, 0));
      gl.p.y -= .42;
      gl.html = whole && done() ? `the largest shared measure: ${Math.round(last.s)}` : '';
      gl.show = whole && done() ? 1 : 0;
      eq.p.copy(P(w / 2, 0));
      eq.p.y -= kit.tall ? .9 : .62;
      if (n !== 3)
          eq.show = 0;
      U.uGlow.value.copy(P(w / 2, h / 2));
      U.uGlowC.value.copy(cuts.length ? HUES[(cuts.length - 1) % 5] : WHITE).multiplyScalar(.6);
      U.uFin.value += ((act === 'end' ? .9 : .35) - U.uFin.value) * dt * .7;
  };
  kit.stand(WIDE, TALL, BANK);
  return { pick, touch, grab, hand, key, state, update, about: "A rectangle of light over dark water. Press Enter to cut a square from it.", get act() { return act; } };
}
