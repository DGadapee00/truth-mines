// @ts-nocheck: a drawing, kept as it was when it was approved; what it is given and gives back is typed in kit.ts
/* eslint-disable */
import type { Kit, Scene } from '../kit';

/**
 * The square root of 2 is irrational, by Stanley Tennenbaum's picture. If b x b twice over fills a x a, put both in opposite corners: they
 * overlap in a square of side 2b - a and miss two squares of side a - b, so (2b - a)^2 = 2(a - b)^2, a smaller pair of whole numbers
 * that does the same. Whole numbers cannot shrink forever. The near misses are the convergents 3/2, 7/5, 17/12, 41/29, 99/70.
 */
export default function squares(kit: Kit): Scene {
  const { V, smooth, mix, U, line, dot, label, at, tell, GOLD, BLUE, ROSE, screen, wake, bell } = kit;
  let act = 'open';
  const BANK = 3.6, WIDE = { eye: V(0, 2.2, 0), pitch: .13, y: 3.95, S: 4.7, z: 9 }, TALL = { eye: V(0, 2.2, 0), pitch: .2, y: 5, S: 4.9, z: 9 };
  kit.stand(WIDE, TALL, BANK);
  /* ---------- squares: centre x, centre y (picture units, the big one has side 1), side ---------- */
  const Q = Math.SQRT1_2, NEAR = [[3, 2], [7, 5], [17, 12], [41, 29], [99, 70]];
  let k = -1, triedAt = -99, level = 0, moveAt = -99, moving = false, covered = 0;
  const la1 = label('', 26), la2 = label('', 22), la3 = label('', 22), sum = label('', 25), deep = label('', 20);
  const P = (x, y) => V(-x * kit.lay.S, kit.lay.y + y * kit.lay.S, kit.lay.z);
  const frameSq = (x, y, s, c, e, w = .03) => { const h = s / 2, C = [P(x - h, y - h), P(x + h, y - h), P(x + h, y + h), P(x - h, y + h)]; for (let i = 0; i < 4; i++) {
      const A = C[i], B = C[(i + 1) % 4];
      let a = A, b = A;
      for (let j = 1; j <= 10; j++) {
          const t = j / 10, q = A.clone().lerp(B, t), r = q.clone(), f = t * 12.566 + kit.now * .8 + i;
          r.x += .03 * Math.sin(f);
          r.y += .03 * Math.cos(f);
          const mir = kit.tall && y < -.6 ? .1 : 1;
          line(a, q, c, e, w, c, e, mir);
          line(b, r, c, e * .5, w * .5, c, e * .5, mir);
          a = q;
          b = r;
      }
      dot(A, c, .7 * e, .45);
  } };
  const fill = (x, y, s, c, e, n = 13) => { for (let i = 0; i < n; i++) {
      const t = (i + .5) / n - .5;
      line(P(x - s / 2, y + t * s), P(x + s / 2, y + t * s), c, e * (.8 + .4 * Math.sin(kit.now * 1.2 + i)), s * kit.lay.S / n * .55, c, e, .4);
  } };
  at(1.2, () => tell('A square, one step on each side.', 5));
  at(7, () => { act = 'twice'; tell('And a larger one, of exactly twice the size. It exists: two small squares hold just as much light as the large one.', 9); });
  at(17, () => tell('Now measure them both in whole steps. Can the two sides be whole numbers?', 8));
  at(25.5, () => { act = 'try'; tell('Touch the large square, to try some.', 40); });
  const tryNext = () => {
      k++;
      triedAt = kit.now;
      bell(220 * [1, 9 / 8, 5 / 4, 3 / 2, 5 / 3][k], .6);
      tell(['3 against 2. Two small squares hold 8, and the large one holds 9. One too many.', '7 against 5. That makes 50, and 49. One too few.', '17 against 12: 288, and 289. One too many.', '41 against 29: 1682, and 1681.', '99 against 70: 9800, and 9801. Always out by one. Will it ever land?'][k], 9);
      if (k === 4) {
          act = 'hold';
          at(8, () => tell('You could search all your life. Or you could look at the squares.', 7));
          at(15.5, () => { act = 'suppose'; k = -1; covered = 0; tell('Suppose it did land. Then two small squares, with whole sides, would exactly fill the large one. Touch it, and lay them in.', 60); });
      }
  };
  const lay2 = () => { act = 'laid'; covered = kit.now; bell(247.5, .6); tell('They overlap in the middle, and leave two corners bare.', 7); at(8, () => tell('But they were supposed to fill it exactly. So the light counted twice must equal the light left out.', 9)); at(18, () => { act = 'see'; tell('The middle square holds just as much as the two bare corners. Look: a square, and two smaller ones that fill it. Touch the middle.', 60); }); };
  const dive = () => {
      level++;
      moving = true;
      moveAt = kit.now;
      act = 'diving';
      bell(247.5 * [1, 9 / 8, 5 / 4, 3 / 2, 5 / 3][level % 5], .6);
      tell('');
      at(3.2, () => {
          moving = false;
          covered = kit.now;
          if (level < 4) {
              act = 'see';
              tell(['', 'The same picture again, with smaller whole numbers. So look in the middle.', 'Smaller still. And again?', 'And again?'][level], 40);
          }
          else {
              act = 'why';
              tell('It never stops. Every pair of whole numbers would hold a smaller pair inside it.', 9);
              at(9.5, () => { bell(330, .5); tell('But whole numbers cannot shrink forever. Sooner or later you reach 1, and there is nothing below.', 9); });
              at(19.5, () => tell('So there never was a first pair. No fraction, however long, is the square root of 2.', 9));
              at(29.5, () => { act = 'end'; tell('It is a length you can draw, and cannot count. Touch the middle, as deep as you like.', 14); });
          }
      });
  };
  const pick = (x, y, reach) => { const inside = s => { const [cx, cy] = screen(P(0, 0)), [ex] = screen(P(-s / 2, 0)); return Math.max(Math.abs(x - cx), Math.abs(y - cy)) < Math.abs(ex - cx) + 6; }; if ((act === 'try' && kit.now - triedAt > 2) || act === 'suppose')
      return inside(1) ? 'big' : null; if ((act === 'see' || act === 'end') && !moving && kit.now - covered > 1.5)
      return inside(Math.max(.42, 0)) ? 'mid' : null; return null; };
  const touch = w => { wake(); if (w === 'big' && act === 'try') {
      tryNext();
      return true;
  } if (w === 'big' && act === 'suppose') {
      lay2();
      return true;
  } if (w === 'mid') {
      if (act === 'end') {
          level++;
          moving = true;
          moveAt = kit.now;
          bell(247.5, .5);
          at(3.2, () => { moving = false; covered = kit.now; });
      }
      else
          dive();
      return true;
  } return false; };
  const grab = () => false, hand = () => { };
  const key = q => { if (q === 'Enter' || q === ' ') {
      touch(act === 'try' || act === 'suppose' ? 'big' : 'mid');
      return true;
  } return false; };
  const state = () => ({ k, level, moving, centre: screen(P(0, 0)), near: NEAR.map(([a, b]) => a * a - 2 * b * b), ratio: Q });
  const update = dt => {
      const b = Q, o = 2 * b - 1, u = 1 - b, pulse = .5 + .5 * Math.sin(kit.now * 2.6), hot = kit.over ? .3 : 0, cs = (1 - b) / 2, cu = (1 - u) / 2;
      const laid = ['laid', 'see', 'diving', 'why', 'end'].includes(act), early = act === 'open' || act === 'twice' || act === 'try' || act === 'hold' || act === 'suppose';
      if (early) {
          const e1 = smooth(1, 3, kit.now), g = smooth(7, 10, kit.now); // the small ones stand at each side of the large one
          if (kit.tall) {
              frameSq(0, 0, 1, GOLD, g * (.9 + hot + (act === 'try' || act === 'suppose' ? .25 * pulse : 0)));
              if (g < .05)
                  frameSq(0, 0, b, BLUE, e1);
              else {
                  const s = .45;
                  frameSq(-.27, -.80, b * s, BLUE, e1);
                  frameSq(.27, -.80, b * s, BLUE, g);
              }
          }
          else {
              frameSq(0, 0, 1, GOLD, g * (.9 + hot + (act === 'try' || act === 'suppose' ? .25 * pulse : 0)));
              const sx = mix(0, 1.0, g);
              frameSq(-sx, -.5 + b / 2, b, BLUE, e1);
              frameSq(sx, -.5 + b / 2, b, BLUE, g);
          }
          if (k >= 0) {
              const [A, B] = NEAR[k], e = smooth(0, 1.2, kit.now - triedAt), grid = Math.min(A, 41);
              for (let i = 1; i < grid; i++) {
                  const t = i / grid - .5;
                  line(P(t, -.5), P(t, .5), GOLD, .26 * e / (1 + grid / 30), .010);
                  line(P(-.5, t), P(.5, t), GOLD, .26 * e / (1 + grid / 30), .010);
              }
              const n = Math.min(B, 29);
              if (!kit.tall)
                  for (const sx of [-1, 1])
                      for (let i = 1; i < n; i++) {
                          const t = i / n - .5;
                          line(P(sx + t * b, -.5), P(sx + t * b, -.5 + b), BLUE, .26 * e / (1 + n / 30), .010);
                          line(P(sx - b / 2, -.5 + b / 2 + t * b), P(sx + b / 2, -.5 + b / 2 + t * b), BLUE, .26 * e / (1 + n / 30), .010);
                      }
          }
      }
      if (laid) {
          const t = moving ? smooth(0, 3, kit.now - moveAt) : 0, z = mix(1, 1 / o, t), a = moving ? 1 - smooth(0, 1.4, kit.now - moveAt) : 1, e = moving ? 1 : smooth(0, 1.6, kit.now - covered);
          const slide = level === 0 && !moving ? 1 - e : 0;
          frameSq(0, 0, 1 * (moving ? z : 1), GOLD, a, .028);
          for (const s of [-1, 1]) {
              const x = s * cs + s * slide * 1.1, y = s * cs;
              if (a > .02) {
                  frameSq(x * z, y * z, b * z, BLUE, a * .9);
                  fill(x * z, y * z, b * z, BLUE, .05 * a);
              }
          }
          frameSq(0, 0, o * z, GOLD, (.5 + (act === 'see' || act === 'end' ? .5 * pulse + hot : .3)) * (slide ? e : 1), .026);
          fill(0, 0, o * z, GOLD, .16 * (slide ? e : 1) * mix(1, .3, t), 9);
          for (const s of [-1, 1]) {
              const x0 = -s * cu, y0 = s * cu, x1 = s * (o / 2 - u / 2), y1 = s * (o / 2 - u / 2), x = mix(x0, x1, t) * z, y = mix(y0, y1, t) * z;
              frameSq(x, y, u * z, t > 0 ? BLUE : ROSE, .9 * (slide ? e : 1), .022);
              fill(x, y, u * z, t > .5 ? BLUE : ROSE, .10 * (slide ? e : 1), 7);
          }
      }
      const [A, B] = k >= 0 ? NEAR[k] : ['a', 'b'], e = early && (k >= 0 || act === 'suppose');
      la1.p.copy(P(0, .5 + (kit.tall ? .07 : .055)));
      la1.html = laid ? 'a' : String(A);
      la1.show = e || act === 'laid' ? 1 : 0;
      la2.p.copy(laid ? P(-.5 - .05, -.5 + b / 2) : kit.tall ? P(-.27, -.80) : P(-1, -.5 + b + .055));
      la2.html = laid ? 'b' : String(B);
      la2.show = la1.show;
      la3.p.copy(kit.tall ? P(.27, -.80) : P(1, -.5 + b + .055));
      la3.html = String(B);
      la3.show = e && !laid ? 1 : 0;
      sum.p.copy(laid ? P(0, .60) : P(0, 0));
      sum.html = k >= 0 ? `${A * A} &nbsp;and&nbsp; ${2 * B * B}` : '(2b − a)² = 2(a − b)²';
      sum.show = (k >= 0 && kit.now - triedAt > .8) || (laid && level === 0 && act === 'see') ? 1 : 0;
      deep.p.copy(P(0, .60));
      deep.html = level ? `${level} ${level === 1 ? 'step' : 'steps'} down, and still whole` : '';
      deep.show = level && !moving && act !== 'end' && act !== 'why' ? .8 : 0;
      U.uGlow.value.copy(P(0, 0));
      U.uGlowC.value.copy(GOLD).multiplyScalar(.5);
      U.uFin.value += ((act === 'end' ? .9 : .35) - U.uFin.value) * dt * .7;
  };
  return { pick, touch, grab, hand, key, state, update, about: "A square of light over dark water. Press Enter to go on.", get act() { return act; } };
}
