from kit import page
page('still-point.html','The still point','A ring in your hand, a ring around a star, and why every such equation has an answer.',
'A small ring, and the larger ring it is turned into, looping around a star. Press the down arrow to draw your ring in.',
'''The fundamental theorem of algebra, by hand. The equation turns each number z on your ring into another, p(z). A wide ring is
     turned into one that goes round zero as many times as the highest power; a point is turned into a point, which goes round no times. The
     count can only change when the big ring passes through zero, and there p(z) = 0. The curve and its count are computed from p each
     frame. Distances from the star are squeezed (by a logarithm) to fit the sky; that moves nothing across the star and changes no count.''',
'''const BANK = 3.6, WIDE = { eye: V(0, 2.2, 0), pitch: .10, inC: V(4.35, 2.75, 9), inS: .95, out: V(-2.15, 3.55, 9), big: 2.7 }, TALL = { eye: V(0, 2.2, 0), pitch: .26, inC: V(0, 2.75, 9), inS: .78, out: V(0, 7.15, 9), big: 2.7 };
const GRASS = q => { const a = []; for (let i = 0; i < 12000 * q; i++) a.push((rnd() - .5) * 20, .6 + rnd() * 4.4, rnd(), rnd()); return a; };''',
r'''
/* ---------- the equation: p(z) = (z - r1)(z - r2)..., known here only so that the picture can be drawn ---------- */
const N = 300, WIDEST = 1.8; let roots = [], most = 1, R = WIDEST, want = WIDEST, stick = 0, winding = 0, found = [], cur = [], since = 0, round = 0, flash = -99, told = false;
const pow = n => 'x' + ['', '', '²', '³', '⁴', '⁵'][n];
const p = (x, y) => { let a = 1, b = 0; for (const [u, v] of roots) { const c = x - u, d = y - v; [a, b] = [a * c - b * d, a * d + b * c]; } return [a, b]; };
const polar = (r, deg) => [r * Math.cos(deg * Math.PI / 180), r * Math.sin(deg * Math.PI / 180), r];
const deal = list => { roots = list.sort((a, b) => b[2] - a[2]); most = 0; for (let i = 0; i < 200; i++) most = Math.max(most, Math.hypot(...p(WIDEST * Math.cos(i / 200 * 6.2832), WIDEST * Math.sin(i / 200 * 6.2832)))); found = roots.map(() => 0); };
deal([polar(.52, 205), polar(.98, 72), polar(1.4, -38)]);
const inAt = (x, y) => V(lay.inC.x - x * lay.inS, lay.inC.y + y * lay.inS, lay.inC.z);
const outAt = ([x, y]) => { const m = Math.hypot(x, y), g = m ? lay.big * Math.log(1 + 3 * m) / Math.log(1 + 3 * most) / m : 0; return V(lay.out.x - x * g, lay.out.y + y * g, lay.out.z); };
const wheel = Array.from({ length: 48 }, (_, i) => { const c = new THREE.Color(); const h = i / 48 * 6.2832; return c.setRGB(.66 + .34 * Math.cos(h), .56 + .30 * Math.cos(h - 2.3), .72 + .28 * Math.cos(h - 4.0)); });
const tint = a => wheel[Math.floor(((a / 6.2832) % 1 + 1) % 1 * 48) % 48];
const times = label('', 40), under = label('', 16), yours = label('', 16), eq = label('', 20); yours.html = 'your ring'; eq.html = 'x³ + … = 0';
at(1.2, () => tell('Some equations hide their answers. Does every one of them have an answer to find?', 6.5));
at(8, () => { act = 'show1'; tell('Here is a ring of numbers, for you to hold.', 6); });
at(14.5, () => { act = 'show2'; tell('The equation turns each number into another, colour for colour. So it turns your ring into this one.', 8.5); });
at(23.5, () => { act = 'show3'; tell('The star is <b>zero</b>. If the big ring ever touches it, that number is an answer.', 8); });
at(32, () => { act = 'show4'; tell('Right now it only goes around the star. 3 times, without touching.', 7); });
at(39.5, () => { act = 'pull'; tell('Draw your ring in towards its centre, slowly, all the way to a point. Can you do it without touching the star?', 60); });
const caught = i => {
  found[i] = now; flash = now; stick = now + 2.4; bell(220 * [1, 5 / 4, 3 / 2, 5 / 3, 2][found.filter(f => f).length - 1]); bell(440, .4); const [x, y] = roots[i]; for (let k = 0; k < 90; k++) spark(outAt([0, 0]), tint(Math.atan2(y, x)), 1.5, 2.4); for (let k = 0; k < 30; k++) spark(inAt(x, y), tint(Math.atan2(y, x)), .5, 1.6);
  const n = found.filter(f => f).length; if (n === 1) tell('There. It touched. That number is an answer. Now it goes round one time fewer.', 8); else if (n < roots.length) tell('Again. Another answer.', 6); else tell('And the last one.', 6);
};
const point = () => {
  act = 'point'; bell(220); bell(330, .5);
  if (round) { tell(`Around ${roots.length} times, so ${roots.length} answers. It could not have been otherwise.`, 9); at(6, () => { act = 'end'; }); at(9.5, () => { if (act === 'end') tell('Touch the star for another equation.', 20); }); return; }
  tell('Your ring is a point now, and it is turned into a point. A point goes around nothing.', 8);
  at(8.5, () => tell('So 3 times around had to become 0. And it can only lose one by touching the star.', 9));
  at(18, () => tell('That is why there is always an answer, for every equation built from powers of x.', 9));
  at(27.5, () => { act = 'end'; tell('Touch the star for another equation, and try to slip past it.', 20); });
};
const another = () => { round++; act = 'dealing'; tell(''); bell(247.5, .7); since = now; const n = 3 + round % 3, list = []; for (let i = 0; i < n; i++) list.push(polar(.35 + 1.2 * (i + .25 + .5 * rnd()) / n, rnd() * 360)); R = want = .001; at(.6, () => { deal(list); eq.html = pow(n) + ' + … = 0'; want = WIDEST; stick = 0; }); at(4.6, () => { act = 'pull'; tell(`A new one. Now it goes around ${n} times. Draw your ring in.`, 14); }); };
const star = () => outAt([0, 0]);
const pick = (x, y, reach) => (act === 'end' && near(star(), x, y) < reach * 1.5 ? 'star' : act === 'pull' && near(lay.inC, x, y) < reach + 10 + lay.inS * WIDEST * innerHeight * .13 ? 'ring' : null);
const touch = w => { wake(); if (w === 'star' && act === 'end') { another(); return true; } if (w === 'ring' && act === 'pull') { want = Math.max(0, want - .22); return true; } return false; };
let held = 0; const reachOf = (x, y) => { const [a, b] = screen(lay.inC), [c] = screen(inAt(1, 0)); return Math.hypot(x - a, y - b) / Math.max(1, Math.abs(c - a)); };
const grab = (x, y, reach) => { if (pick(x, y, reach) !== 'ring') return false; held = reachOf(x, y) - want; return true; };
const hand = (x, y) => { if (act === 'pull') want = Math.max(0, Math.min(WIDEST, reachOf(x, y) - held)); };
const key = k => { if (act === 'pull' && (k === 'ArrowDown' || k === 'ArrowUp')) { want = Math.max(0, Math.min(WIDEST, want + (k === 'ArrowDown' ? -.08 : .08))); return true; } if (k === 'Enter' || k === ' ') { touch(act === 'end' ? 'star' : 'ring'); return true; } return false; };
const state = () => ({ R, want, winding, found: found.filter(f => f).length, n: roots.length, ring: screen(inAt(R, 0)), centre: screen(lay.inC), star: screen(star()), touching: Math.min(...cur.map(q => Math.hypot(...q))) });
const update = dt => {
  // the ring follows your hand, never so fast that a crossing is missed, and it stays a moment where it touches
  if (now > stick) { const d = want - R, lim = dt * (act === 'dealing' ? 1.1 : .5); let next = R + Math.max(-lim, Math.min(lim, d * (1 - Math.exp(-dt * 6)))); if (Math.abs(want - next) < .002) next = want;
    if (act === 'pull') for (let i = 0; i < roots.length; i++) if (!found[i] && (R - roots[i][2]) * (next - roots[i][2]) <= 0) { next = roots[i][2]; caught(i); break; }
    R = next; }
  if (act === 'pull' && R < .035 && found.every(f => f)) { want = 0; point(); }
  cur = []; for (let i = 0; i <= N; i++) { const a = i / N * 6.283185307; cur.push(p(R * Math.cos(a), R * Math.sin(a))); }
  if (now > stick) { let sum = 0; for (let i = 0; i < N; i++) { const [a, b] = cur[i], [c, d] = cur[i + 1]; sum += Math.atan2(a * d - b * c, a * c + b * d); } winding = Math.round(sum / 6.283185307); }
  const born = act === 'open' ? 0 : 1, b1 = born * smooth(8, 10, now), b2 = smooth(14.5, 18.5, now), b3 = smooth(23.5, 25, now), pulse = .5 + .5 * Math.sin(now * 2.6), fresh = act === 'dealing' ? smooth(.6, 1.6, now - since) : 1;
  const pullGlow = act === 'pull' ? .25 * pulse + (over === 'ring' || down?.hand ? .35 : 0) : 0;
  for (let i = 0; i < N; i++) { const a = i / N * 6.2832, b = (i + 1) / N * 6.2832, c = tint(a), c2 = tint(b); if (R > .004) line(inAt(R * Math.cos(a), R * Math.sin(a)), inAt(R * Math.cos(b), R * Math.sin(b)), c, (1 + pullGlow) * b1 * fresh, .035, c2, (1 + pullGlow) * b1 * fresh);
    if (i / N < b2) { const A = outAt(cur[i]), B = outAt(cur[i + 1]); line(A, B, c, 1.15 * fresh, .04, c2, 1.15 * fresh);
      const w = (P, k) => { const f = k * .35 - now * .9, q = P.clone(); q.y += .05 * Math.sin(f); q.z += .1 * Math.cos(f); return q; }; line(w(A, i), w(B, i + 1), c, .45 * fresh, .012, c2, .45 * fresh); } }
  // beads going round in step, each beside what it is turned into
  for (let k = 0; k < (R < .06 ? 1 : 3); k++) { const a = now * .45 + k * 2.0944, c = tint(a), q = p(R * Math.cos(a), R * Math.sin(a)); dot(inAt(R * Math.cos(a), R * Math.sin(a)), c, .9 * b1 * fresh, .42); if (b2 > .99) dot(outAt(q), c, 1.1 * fresh, .55); if (k === 0 && act === 'show2') line(inAt(R * Math.cos(a), R * Math.sin(a)), outAt(q), c, .3 * b2, .01); }
  dot(lay.inC, MIST, .5 * b1, .2);
  const f = Math.max(0, 1 - (now - flash) / 2.6), s = star(); dot(s, WHITE, (1.1 + 2 * f) * b3, .9 + .9 * f); dot(s, GOLD, (.10 + .5 * f) * b3, 1.4 + 2 * f, 2); if (act === 'end') dot(s, WHITE, .7 - .4 * pulse, .36 + .16 * pulse, 1);
  // the answers you found, and the star each one is turned into
  roots.forEach(([x, y], i) => { if (!found[i]) return; const q = inAt(x, y), c = tint(Math.atan2(y, x)), e = smooth(0, 1, now - found[i]) * fresh; dot(q, c, 1.2 * e, .6); dot(q, WHITE, .5 * e, .2, 1); const m = q.clone().lerp(s, .5); m.y += .5; let was = q; for (let k = 1; k <= 24; k++) { const t = k / 24, r = q.clone().multiplyScalar((1 - t) ** 2).addScaledVector(m, 2 * t * (1 - t)).addScaledVector(s, t * t); line(was, r, c, (.16 + .5 * Math.max(0, 1 - (now - found[i]) / 4)) * e, .014); was = r; } });
  const show = now > 32 && act !== 'dealing' ? 1 : 0; times.p.copy(lay.out); times.p.y += lay.big + (tall ? .95 : .62); times.html = String(winding); times.show = show; under.p.copy(times.p); under.p.y -= tall ? .52 : .4; under.html = winding === 1 ? 'time around' : 'times around'; under.show = show * .75;
  yours.p.copy(lay.inC); yours.p.y -= .38; yours.show = b1 > .5 && (act === 'show1' || act === 'show2') ? .8 : 0; if (tall) eq.p.copy(V(2.8, 4.25, 9)); else eq.p.set(lay.inC.x, lay.inC.y + lay.inS * WIDEST + .4, 9); eq.show = b2 > .5 && act !== 'dealing' ? .7 : 0;
  U.uGlow.value.copy(s); U.uGlowC.value.copy(GOLD).multiplyScalar(.4 * b3 + 2 * f); U.uFin.value += ((act === 'point' || act === 'end' ? .9 : .3) - U.uFin.value) * dt * .7;
};
''')
