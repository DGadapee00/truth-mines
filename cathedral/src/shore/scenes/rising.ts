// @ts-nocheck: a drawing, kept as it was when it was approved; what it is given and gives back is typed in kit.ts
/* eslint-disable */
import type { Kit, Scene } from '../kit';

/**
 * The fundamental theorem of calculus on a curve the visitor draws. The upper curve is the running area under the lower one (trapezoids on 220
 * samples). Its slope is measured from the upper curve alone, as rise over run across a short step, and set beside the height of the
 * lower one. Nothing makes them agree except the theorem.
 */
export default function rising(kit: Kit): Scene {
  const { V, rnd, smooth, mix, U, line, dot, label, at, tell, GOLD, WHITE, BLUE, ROSE, MIST, screen, near, wake, bell, tone } = kit;
  let act = 'open';
  const BANK = 3.6, WIDE = { eye: V(0, 2.2, 0), pitch: .15, W: 10, lo: 1.6, hi: 4.55, h: 2.1, H: 2.5, z: 9 }, TALL = { eye: V(0, 2.2, 0), pitch: .22, W: 5.3, lo: 2.0, hi: 5.9, h: 2.7, H: 3.4, z: 9 };
  const M = 220, SPAN = 10, HM = 3, f = new Float32Array(M + 1), F = new Float32Array(M + 1);
  let pen = -1, level = 1.2, levelT = 1.2, probe = .5, probeT = .5, most = 1, held = false, sliceAt = -99, seenAt = [], probed = false, scaleT = 10;
  const X = u => -(u - .5) * kit.lay.W, LO = (u, v) => V(X(u), kit.lay.lo + v / HM * kit.lay.h, kit.lay.z), HI = (u, v) => V(X(u), kit.lay.hi + v / scaleT * kit.lay.H, kit.lay.z), valAt = (a, u) => { const x = Math.max(0, Math.min(1, u)) * M, i = Math.min(M - 1, Math.floor(x)); return a[i] + (a[i + 1] - a[i]) * (x - i); };
  const lh = label('', 21), ls = label('', 21), n1 = label('', 16), n2 = label('', 16), eq = label('', 27);
  n1.html = 'the stream';
  n2.html = 'all that has flowed so far';
  at(1.2, () => tell('Below, you will draw a stream of light: how fast it flows, moment by moment.', 7));
  at(9, () => tell('Above, you will see how much has gathered.', 5.5));
  at(15.5, () => { act = 'draw'; tell('Take hold of the light at the left, and move it up and down as it goes.', 60); });
  const begin = () => { if (pen >= 0)
      return; pen = 0; f[0] = level; F.fill(0); seenAt = []; act = 'drawing'; tell('Higher, and it gathers faster. Lower, and it slows.', 6); };
  const finished = () => {
      act = 'look';
      for (let r = 0; r < 4; r++) {
          let was = f[0];
          for (let i = 1; i < M; i++) {
              const v = (was + 2 * f[i] + f[i + 1]) / 4;
              was = f[i];
              f[i] = v;
          }
      }
      for (let i = 1; i <= M; i++)
          F[i] = F[i - 1] + (f[i] + f[i - 1]) / 2 * SPAN / M; // the hand's small jolts, smoothed
      bell(220);
      bell(330, .5);
      tell('Now look at the two of them. Where the stream was strong, what does the upper curve do?', 9);
      at(10, () => { act = 'probe'; tell('Slide the bright line along, and compare the two numbers.', 60); });
  };
  const compared = () => { if (probed)
      return; probed = true; at(7, () => tell('The steepness of the upper curve is the height of the lower one. Everywhere, whatever you drew.', 9)); at(17, () => { sliceAt = kit.now; bell(277.2, .5); tell('Why? Go one thin slice further. What gathers in it is a strip: as tall as the stream, and one slice wide.', 10); }); at(28, () => tell('So the rise, divided by the width, is just the height. Make the slice as thin as you like, and it is exact.', 10)); at(39, () => { eq.html = kit.tall ? 'the slope of the gathering<br>= the stream' : 'the slope of the gathering = the stream'; eq.show = 1; bell(330, .5); tell('Gathering and steepness undo each other. For two thousand years they were thought to be two different questions.', 10.5); }); at(50.5, () => { sliceAt = -99; tell('Isaac Newton and Gottfried Leibniz saw that they were one. Every orbit, bridge, wave and rocket since has leaned on it.', 10.5); }); at(62, () => { eq.show = 0; act = 'end'; tell('Slide the line, or take the light at the left and draw another.', 16); }); };
  const pick = (x, y, reach) => { if ((act === 'draw' || act === 'end') && near(LO(0, level), x, y) < reach * 1.5)
      return 'pen'; if (act === 'drawing')
      return 'pen'; if (['probe', 'end'].includes(act)) {
      const [a, , ok] = screen(LO(probe, 0));
      if (Math.abs(x - a) < reach * 1.6)
          return 'line';
  } return null; };
  const touch = w => { wake(); if (w === 'pen' && (act === 'draw' || act === 'end')) {
      pen = -1;
      eq.show = 0;
      begin();
      return true;
  } return w === 'line'; };
  const grab = (x, y, reach) => { const w = pick(x, y, reach); if (w === 'pen') {
      if (act !== 'drawing') {
          pen = -1;
          begin();
      }
      held = 'pen';
      return true;
  } if (w === 'line') {
      held = 'line';
      return true;
  } return false; };
  const hand = (x, y) => { if (held === 'pen') {
      const [, a] = screen(LO(.5, 0)), [, b] = screen(LO(.5, HM));
      levelT = Math.max(.05, Math.min(HM, (y - a) / (b - a) * HM));
  }
  else {
      const [a] = screen(LO(0, 0)), [b] = screen(LO(1, 0));
      probeT = Math.max(.01, Math.min(.985, (x - a) / (b - a)));
      compared();
  } };
  const key = k => { if (k === 'Enter' || k === ' ') {
      if (act === 'draw' || act === 'end') {
          pen = -1;
          begin();
      }
      return true;
  } if (act === 'drawing' && (k === 'ArrowUp' || k === 'ArrowDown')) {
      levelT = Math.max(.05, Math.min(HM, levelT + (k === 'ArrowUp' ? .3 : -.3)));
      return true;
  } if (['probe', 'end'].includes(act) && (k === 'ArrowLeft' || k === 'ArrowRight')) {
      probeT = Math.max(.01, Math.min(.985, probeT + (k === 'ArrowRight' ? .02 : -.02)));
      compared();
      return true;
  } return false; };
  const slopeAt = u => { const h = 1 / M; return (valAt(F, u + h / 2) - valAt(F, u - h / 2)) / (h * SPAN); };
  const state = () => ({ pen, level, pen0: screen(LO(0, level)), line: screen(LO(probe, .8)), to: [.1, .25, .6, .9].map(u => screen(LO(u, .8))), height: valAt(f, probe), slope: slopeAt(probe), worst: pen >= M ? Math.max(...Array.from({ length: 150 }, (_, i) => { const u = .05 + i / 170; return Math.abs(slopeAt(u) - valAt(f, u)); })) : null, total: F[M] });
  const update = dt => {
      level += (levelT - level) * (1 - Math.exp(-dt * 5));
      probe += (probeT - probe) * (1 - Math.exp(-dt * 9));
      const e = smooth(.8, 3, kit.now), pulse = .5 + .5 * Math.sin(kit.now * 2.6);
      if (act === 'drawing') {
          const was = Math.floor(pen);
          pen = Math.min(M, pen + dt * M / 11);
          const p1 = Math.floor(pen), l0 = f[was];
          for (let i = was + 1; i <= p1; i++) {
              f[i] = l0 + (level - l0) * (i - was) / Math.max(1, p1 - was);
              F[i] = F[i - 1] + (f[i] + f[i - 1]) / 2 * SPAN / M;
          }
          if (rnd() < dt * 5)
              tone(110 * Math.pow(2, level), 0, .05, 1.2);
          if (pen >= M) {
              pen = M;
              finished();
          }
      }
      const n = pen < 0 ? 0 : Math.floor(pen);
      scaleT += (Math.max(8, F[n] * 1.05) - scaleT) * (1 - Math.exp(-dt * 3));
      line(LO(0, 0), LO(1, 0), MIST, .4 * e, .014);
      line(HI(0, 0), HI(1, 0), MIST, .4 * e, .014);
      line(LO(0, 0), LO(0, HM), MIST, .15 * e, .012);
      line(HI(0, 0), HI(0, scaleT), MIST, .15 * e, .012);
      for (let i = 1; i <= n; i++) {
          const u0 = (i - 1) / M, u1 = i / M, fresh = 1 + 1.2 * Math.max(0, 1 - (n - i) / 14) * (act === 'drawing' ? 1 : 0);
          line(LO(u0, f[i - 1]), LO(u1, f[i]), BLUE, 1.0 * fresh, .035);
          line(HI(u0, F[i - 1]), HI(u1, F[i]), GOLD, 1.0 * fresh, .035);
          if (i % 2 === 0) {
              const under = ['probe', 'end'].includes(act) && u1 <= probe ? 1 : .45;
              line(LO(u1, 0), LO(u1, f[i]), BLUE, .22 * under, kit.lay.W / M * .9, BLUE, .10 * under, .5);
          }
          if (i % 11 === 0) {
              const s = (kit.now * .5 + i * .37) % 1;
              dot(LO(u1, f[i] * s), BLUE, .35, .22);
          }
      }
      if (act === 'draw' || act === 'end') {
          const q = LO(0, level);
          dot(q, WHITE, 1.2, .9);
          dot(q, WHITE, .8 - .4 * pulse, .4 + .14 * pulse, 1);
      }
      if (act === 'drawing') {
          const u = pen / M;
          dot(LO(u, level), WHITE, 1.5, 1);
          dot(HI(u, F[n]), GOLD, 1.5, 1);
          line(LO(u, level), HI(u, F[n]), WHITE, .15, .012);
      }
      if (['probe', 'end', 'look'].includes(act) && pen >= M && act !== 'look') {
          const h = valAt(f, probe), a = valAt(F, probe), s = slopeAt(probe);
          line(LO(probe, 0), HI(probe, scaleT), WHITE, .35 + .15 * pulse, .014);
          line(LO(probe, 0), LO(probe, h), WHITE, 1.1, .035);
          dot(LO(probe, h), WHITE, 1.2, .8);
          dot(HI(probe, a), WHITE, 1.2, .8);
          const d = kit.tall ? .2 : .13;
          line(HI(probe - d, a - s * d * SPAN), HI(probe + d, a + s * d * SPAN), ROSE, 1.2, .035);
          lh.html = `height ${h.toFixed(2)}`;
          ls.html = `slope ${s.toFixed(2)}`;
          lh.p.copy(LO(probe, h));
          lh.p.y += .3;
          lh.p.x += probe < .2 ? -.95 : .95;
          ls.p.copy(HI(probe, a));
          ls.p.y += .5;
          ls.p.x += probe < .2 ? -.8 : .8;
          if (sliceAt > 0) {
              const w = mix(.09, .012, smooth(9, 18, kit.now - sliceAt)), g = smooth(0, 1.5, kit.now - sliceAt);
              for (let i = 0; i <= 12; i++) {
                  const u = probe + w * i / 12;
                  line(LO(u, 0), LO(u, valAt(f, u)), ROSE, .7 * g, w * kit.lay.W / 12, ROSE, .7 * g, .5);
              }
              const b = valAt(F, probe + w);
              line(HI(probe, a), HI(probe + w, a), ROSE, g, .025);
              line(HI(probe + w, a), HI(probe + w, b), ROSE, 1.3 * g, .035);
          }
      }
      lh.show = ls.show = ['probe', 'end'].includes(act) && pen >= M ? 1 : 0;
      n1.p.copy(LO(.5, 0));
      n1.p.y -= .26;
      n2.p.copy(HI(.5, 0));
      n2.p.y -= .26;
      n1.show = n2.show = kit.now > 8 ? .65 : 0;
      eq.p.copy(HI(.5, scaleT));
      eq.p.y += kit.tall ? .5 : .1;
      U.uGlow.value.copy(LO(pen < 0 ? .05 : Math.min(1, pen / M), 1));
      U.uGlowC.value.copy(BLUE).multiplyScalar(.6);
      U.uFin.value += ((act === 'end' ? .9 : .35) - U.uFin.value) * dt * .7;
  };
  kit.stand(WIDE, TALL, BANK);
  return { pick, touch, grab, hand, key, state, update, about: "Two dark panes, one above the other. Press Enter to begin drawing, then the up and down arrows to raise and lower the light.", get act() { return act; } };
}
