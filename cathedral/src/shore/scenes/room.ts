// @ts-nocheck: a drawing, kept as it was when it was approved; what it is given and gives back is typed in kit.ts
/* eslint-disable */
import type { Kit, Scene } from '../kit';

/**
 * The birthday problem, with every day equally likely and no February 29. Visitors get a day from the page's own seeded chance; the 200 rooms are
 * really drawn and really counted, so the tally comes out a little different from the exact chance, 1 - (365 x 364 x ... x 343) / 365^23 = 0.507.
 * The curve and the numbers on it are that product, computed.
 */
export default function room(kit: Kit): Scene {
  const { V, rnd, smooth, U, line, dot, spark, label, at, tell, GOLD, WHITE, BLUE, ROSE, MIST, screen, near, wake, bell, tone } = kit;
  let act = 'open';
  const BANK = 3.6, WIDE = { eye: V(0, 2.2, 0), pitch: .13, y: 3.95, S: 2.45, z: 9, gx: .52 }, TALL = { eye: V(0, 2.2, 0), pitch: .2, y: 5, S: 2.6, z: 9, gx: .29 };
  const D = 365, chance = [0];
  {
      let p = 1;
      for (let n = 1; n <= 80; n++) {
          p *= (D - n + 1) / D;
          chance[n] = 1 - p;
      }
  }
  const day = (d, r = 1) => { const a = d / D * 6.2832; return V(-kit.lay.S * r * Math.sin(a), kit.lay.y + kit.lay.S * r * Math.cos(a), kit.lay.z); };
  let folk = [], hit = null, hitAt = -99, guess = 0, rooms = [], roomsOn = false, pairsAt = -99, curveAt = -99, firsts = [];
  const OPT = [183, 70, 23], opts = OPT.map(o => { const l = label('', 30); l.html = String(o); return l; }), num = label('', 40), note = label('', 17), eq = label('', 24), marks = [10, 23, 40, 57].map(n => { const l = label('', 16); l.html = `${n}: ${(100 * chance[n]).toFixed(0)}%`; l.n = n; return l; });
  at(1.2, () => tell('A ring of 365 lights, one for every day of the year.', 6));
  at(8, () => tell('People walk into a room, one by one. Each brings a birthday.', 6.5));
  at(15.5, () => { act = 'guess'; tell('How many must come in, before it is more likely than not that two of them share a day? Touch your guess.', 60); });
  const invite = () => {
      const d = Math.floor(rnd() * D), i = folk.findIndex(p => p.d === d);
      folk.push({ d, at: kit.now, from: V((rnd() - .5) * 3, .2, 5) });
      bell(196 * Math.pow(2, d / D), .35);
      if (i >= 0) {
          hit = [i, folk.length - 1];
          hitAt = kit.now + .9;
          act = 'hit';
          firsts.push(folk.length);
          at(.9, () => { [220, 330, 440].forEach((f, k) => at(k * .12, () => bell(f, .6))); for (let k = 0; k < 60; k++)
              spark(day(d), GOLD, .9, 2); tell(`Two on the same day, and only ${folk.length} in the room.`, 6); });
          at(7.5, () => { if (firsts.length < 3) {
              folk = [];
              hit = null;
              act = 'invite';
              tell(firsts.length === 1 ? 'Luck, perhaps. Empty the room, and try again.' : 'And once more.', 20);
          }
          else {
              act = 'told';
              tell(`${firsts.join(', then ')}. Still luck? Let us fill 200 rooms, with only 23 people in each.`, 8);
              at(8.5, fill200);
          } });
      }
  };
  const fill200 = () => { folk = []; hit = null; roomsOn = true; tell('Gold, where two people share a day. Blue, where nobody does.', 12); };
  const after = () => {
      const g = rooms.filter(Boolean).length;
      tell(`${g} of the 200 rooms had a pair. About half, with 23 people and 365 days.`, 9);
      at(10, () => { roomsOn = false; rooms = []; for (let i = 0; i < 23; i++)
          folk.push({ d: Math.floor((i + .2 + .6 * rnd()) / 23 * D), at: kit.now + i * .06, from: V((rnd() - .5) * 3, .2, 5) }); act = 'pairs'; tell('It feels wrong because you think of your own birthday. But nobody asked for yours. Any two will do.', 9.5); });
      at(20.5, () => { pairsAt = kit.now; bell(277.2, .5); tell('Every two people are a chance of their own. Among 23 there are 253 pairs.', 9); });
      at(30.5, () => { eq.html = (kit.tall ? 'none shared:<br>' : 'none shared: &nbsp;') + '<span class="fr"><i>365</i><i>365</i></span> × <span class="fr"><i>364</i><i>365</i></span> × <span class="fr"><i>363</i><i>365</i></span> × … × <span class="fr"><i>343</i><i>365</i></span> = 0.493'; eq.show = 1; bell(330, .5); tell('Let them in one at a time. Each must miss every day already taken, and all those near-certain misses, multiplied, fall below one half.', 12); });
      at(43.5, () => { eq.show = 0; pairsAt = -99; folk = []; curveAt = kit.now; tell('Here is the chance, as the room fills. At 40 it is nearly sure. At 57 you could bet your house.', 10); });
      at(54.5, () => tell('When there are many ways for something to happen, the unlikely is only a matter of time.', 9));
      at(64.5, () => { act = 'end'; curveAt = -99; tell('Touch the ring, and let more people in.', 14); });
  };
  const pick = (x, y, reach) => { if (act === 'guess') {
      for (let i = 0; i < 3; i++)
          if (near(opts[i].p, x, y) < reach * 1.5)
              return 'g' + i;
      return null;
  } if (['invite', 'end'].includes(act)) {
      const [cx, cy] = screen(V(0, kit.lay.y, kit.lay.z)), [ex] = screen(day(D / 4));
      return Math.hypot(x - cx, y - cy) < Math.abs(ex - cx) + 20 ? 'ring' : null;
  } return null; };
  const touch = w => { wake(); if (w && w[0] === 'g' && act === 'guess') {
      guess = OPT[+w[1]];
      act = 'invite';
      bell(247.5, .6);
      tell(`${guess}. Let us see. Touch the ring, and let someone in. Keep going.`, 12);
      return true;
  } if (w === 'ring') {
      if (act === 'invite') {
          invite();
          return true;
      }
      if (act === 'end') {
          if (folk.length > 70 || hit) {
              folk = [];
              hit = null;
          }
          invite();
          if (act === 'hit') {
              kit.cues.length = 0;
              at(5, () => { act = 'end'; });
          }
          return true;
      }
  } return false; };
  const grab = () => false, hand = () => { };
  const key = k => { if (act === 'guess' && '123'.includes(k)) {
      touch('g' + (k - 1));
      return true;
  } if (k === 'Enter' || k === ' ') {
      touch('ring');
      return true;
  } return false; };
  const state = () => ({ folk: folk.length, firsts: [...firsts], guess, rooms: rooms.length, shared: rooms.filter(Boolean).length, c23: chance[23], c57: chance[57], opts: opts.map(o => screen(o.p)), mid: screen(V(0, kit.lay.y, kit.lay.z)) });
  let acc = 0;
  const update = dt => {
      const e = smooth(.8, 3.5, kit.now), pulse = .5 + .5 * Math.sin(kit.now * 2.6), quiet = roomsOn || curveAt > 0 ? .07 : 1;
      for (let d = 0; d < D; d++) {
          const on = d / D < smooth(.6, 4.5, kit.now);
          if (on)
              dot(day(d), MIST, (.42 + .18 * Math.sin(kit.now * 1.4 + d * 1.7)) * e * quiet, .17);
      }
      if (['invite', 'end'].includes(act))
          dot(V(0, kit.lay.y, kit.lay.z), WHITE, .7 - .3 * pulse, .5 + .16 * pulse, 1);
      folk.forEach((p, i) => { const u = smooth(0, .9, kit.now - p.at); if (kit.now < p.at)
          return; const q = p.from.clone().lerp(day(p.d), u); q.y += 1.2 * Math.sin(Math.PI * u) * .6; const two = hit && hit.includes(i) && kit.now > hitAt; dot(q, two ? GOLD : BLUE, two ? 1.8 : 1, two ? 1.2 : .6); line(V(0, kit.lay.y, kit.lay.z), day(p.d, u), two ? GOLD : BLUE, (two ? .8 : pairsAt > 0 ? .02 : .10) * u, two ? .03 : .012); });
      if (pairsAt > 0) {
          let k = 0;
          for (let i = 0; i < folk.length; i++)
              for (let j = i + 1; j < folk.length; j++) {
                  const g = smooth(k * .02, .5 + k * .02, kit.now - pairsAt);
                  line(day(folk[i].d), day(folk[j].d), i % 2 ? GOLD : ROSE, .28 * g, .013);
                  k++;
              }
      }
      if (roomsOn && rooms.length < 200) {
          acc += dt * 26;
          while (acc > 1 && rooms.length < 200) {
              acc--;
              const s = new Set();
              for (let i = 0; i < 23; i++)
                  s.add(Math.floor(rnd() * D));
              rooms.push(s.size < 23);
              if (rooms.length % 9 === 0)
                  tone(rooms[rooms.length - 1] ? 440 : 330, 0, .04, .8);
              if (rooms.length === 200)
                  at(2, after);
          }
      }
      if (roomsOn) {
          const c = kit.tall ? 14 : 20;
          rooms.forEach((g, i) => dot(V(-((i % c) - (c - 1) / 2) * (kit.tall ? .33 : .36), kit.lay.y + (kit.tall ? 2.4 : 1.7) - Math.floor(i / c) * (kit.tall ? .34 : .36), kit.lay.z - .1), g ? GOLD : BLUE, g ? 1.1 : .6, .42));
      }
      if (curveAt > 0) {
          const g = smooth(0, 5, kit.now - curveAt) * 70, W = kit.tall ? 5.4 : 9, H = kit.tall ? 3.4 : 3, at3 = (n, c) => V(-(n / 70 - .5) * W, kit.lay.y - 1.7 + c * H, kit.lay.z);
          line(at3(0, 0), at3(70, 0), MIST, .4, .012);
          line(at3(0, .5), at3(70, .5), MIST, .25, .012);
          let was = at3(0, 0);
          for (let n = 1; n <= g; n++) {
              const q = at3(n, chance[n]);
              line(was, q, GOLD, 1.1, .035);
              was = q;
          }
          dot(was, WHITE, 1.3, .8);
          marks.forEach(l => { const q = at3(l.n, chance[l.n]); l.p.copy(q); l.p.y += l.n > 30 ? .34 : -.1; l.p.x -= l.n > 30 ? 0 : .75; l.show = g > l.n ? 1 : 0; if (g > l.n)
              dot(q, WHITE, .9, .5); });
      }
      else
          marks.forEach(l => { l.show = 0; });
      opts.forEach((l, i) => { l.p.copy(V((1 - i) * 1.35, kit.lay.y, kit.lay.z)); l.show = act === 'guess' ? 1 : 0; if (act === 'guess') {
          const q = l.p.clone();
          q.y -= .45;
          dot(q, GOLD, .8 + .3 * pulse + (kit.over === 'g' + i ? .5 : 0), .7);
      } });
      num.p.copy(V(0, kit.lay.y + .1, kit.lay.z));
      num.html = folk.length ? String(folk.length) : '';
      num.show = ['invite', 'hit', 'end'].includes(act) && folk.length ? 1 : 0;
      note.p.copy(V(0, kit.lay.y - .45, kit.lay.z));
      note.html = 'in the room';
      note.show = num.show * .7;
      eq.p.copy(V(0, kit.lay.y + kit.lay.S + (kit.tall ? .8 : .5), kit.lay.z));
      U.uGlow.value.set(0, kit.lay.y, kit.lay.z);
      U.uGlowC.value.copy(hit ? GOLD : BLUE).multiplyScalar(.5);
      U.uFin.value += ((act === 'end' ? .9 : .35) - U.uFin.value) * dt * .7;
  };
  kit.stand(WIDE, TALL, BANK);
  return { pick, touch, grab, hand, key, state, update, about: "A ring of 365 small lights, one for each day. Press the keys 1 to 3 to guess, and Enter to invite someone in.", get act() { return act; } };
}
