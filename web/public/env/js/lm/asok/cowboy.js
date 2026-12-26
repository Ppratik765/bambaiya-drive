// Soi Cowboy: a lane of 130 metres between two rows of shophouses, all of it neon. And Sukhumvit Plaza, the Korean Town, up the road.
import { band } from '../silom/masonry.js';
import { person, stream } from './life.js';
import { beam, foot, frame, U, V } from './both.js';
const quiet = { program: 'none', beacons: false };
// the two street fronts, west to east, and how deep the houses are
const NORTH = [[3344.2, -803.4], [3456.4, -815.3], 17.6],
  SOUTH = [[3343.4, -809.4], [3457.5, -820.2], 21];
const PINK = 0xff2f8e,
  BLUE = 0x2f7dff,
  RED = 0xff2a1c,
  AMBER = 0xffa21e,
  GREEN = 0x2cff7a,
  VIOLET = 0xa23cff,
  WHITE = 0xffe9c8,
  CYAN = 0x27e4ff;
const TONES = [[PINK, BLUE], [RED, AMBER], [CYAN, PINK], [AMBER, GREEN], [VIOLET, CYAN], [BLUE, WHITE], [PINK, AMBER], [GREEN, VIOLET], [RED, CYAN]]; // prettier-ignore
/* prettier-ignore */
const NAMES = ['SILVER SPUR','DESERT ROSE','LUCKY HORSESHOE','BLUE BOOTS','RODEO ROAD','MOONLIGHT','TUMBLEWEED','PINK CACTUS','LASSO','SUNDOWN','COYOTE INN','RIO BRAVO','GOLD RUSH','PONY EXPRESS','LONE STAR','JUKEBOX','WAGON WHEEL','CANYON','DUSTY HAT','EL PASO','RED LANTERN','NINE LIVES','HONKY TONK','PRAIRIE'];
// ---- shapes of glass tube, drawn as lines in a unit square ----
const ring = (x, y, r, a0 = 0, a1 = 6.2832, n = 14) => Array.from({ length: n + 1 }, (_, i) => [x + Math.cos(a0 + ((a1 - a0) * i) / n) * r, y + Math.sin(a0 + ((a1 - a0) * i) / n) * r]); // prettier-ignore
const star = (x, y, r) => Array.from({ length: 11 }, (_, i) => [x + Math.sin((i * Math.PI) / 5) * r * (i % 2 ? 0.42 : 1), y + Math.cos((i * Math.PI) / 5) * r * (i % 2 ? 0.42 : 1)]); // prettier-ignore
/* prettier-ignore */
const SHAPES = {
  star: [star(.5, .5, .5), star(.5, .5, .3)],
  horseshoe: [ring(.5, .56, .42, -.9, 4.05), ring(.5, .56, .28, -.9, 4.05), [[.68, .2], [.8, .16]], [[.32, .2], [.2, .16]]],
  cactus: [[[.42, 0], [.42, .86], [.46, .96], [.54, .96], [.58, .86], [.58, 0]], [[.42, .36], [.2, .36], [.14, .44], [.14, .68]], [[.58, .48], [.8, .48], [.86, .56], [.86, .8]]],
  hat: [[[0, .3], [.12, .2], [.5, .14], [.88, .2], [1, .3]], [[.22, .22], [.28, .66], [.4, .74], [.5, .66], [.6, .74], [.72, .66], [.78, .22]], [[.24, .34], [.76, .34]]],
  glass: [[[.1, .94], [.5, .46], [.9, .94], [.1, .94]], [[.5, .46], [.5, .08]], [[.26, .05], [.74, .05]], ring(.72, .84, .08, 0, 6.28, 8)],
  boot: [[[.3, .98], [.62, .98], [.6, .42], [.92, .24], [.94, .08], [.62, .08], [.52, .16], [.44, .08], [.28, .08], [.34, .46], [.3, .98]], [[.33, .8], [.6, .8]]],
  moon: [ring(.5, .5, .46, .9, 5.4), ring(.72, .5, .36, 1.75, 4.55), star(.78, .62, .13)],
  palm: [[[.46, 0], [.52, .3], [.5, .62]], [[.5, .62], [.3, .8], [.06, .7]], [[.5, .62], [.22, .58], [.1, .42]], [[.5, .62], [.7, .84], [.94, .72]], [[.5, .62], [.78, .58], [.9, .4]], [[.5, .62], [.5, .92]]],
  guitar: [ring(.5, .24, .23), ring(.5, .52, .16), [[.47, .62], [.47, .92], [.53, .92], [.53, .62]], ring(.5, .3, .07, 0, 6.28, 8)],
  sun: [ring(.5, .2, .3, 0, 3.1416, 9), ...[.3, .8, 1.3, 1.84, 2.34, 2.84].map((a) => [[.5 + Math.cos(a) * .38, .2 + Math.sin(a) * .38], [.5 + Math.cos(a) * .6, .2 + Math.sin(a) * .6]]), [[0, .14], [1, .14]]],
};
const KEYS = Object.keys(SHAPES);
// letters bent from one or two lengths of tube, on a grid of four by six: pairs of digits are points, a stroke ends at the bar
/* prettier-ignore */
const FONT = { A: '002640|1232', B: '00063645443303|3342413000', C: '4536160501103041', D: '00062644422000', E: '46060040|0333', F: '460600|0333', G: '45361605011030414323', H: '0006|4046|0343', I: '2026', J: '4641301001', K: '0006|460340', L: '060040', M: '0006234640', N: '00064046', O: '103041453616050110', P: '00063645443303', Q: '103041453616050110|2240', R: '00063645443303|2340', S: '453616050413334241301001', T: '0646|2026', U: '060110304146', V: '062046', W: '0610233046', X: '0046|0640', Y: '062346|2320', Z: '06460040' };
// a line of text, or a column of single letters: strokes in metres from its left (upper) end
function script(text, high, column = false) {
  const L = [],
    s = high / 6;
  let u = 0;
  for (const c of text) {
    if (FONT[c]) for (const stroke of FONT[c].split('|')) L.push(stroke.match(/../g).map((d) => (column ? [(d[0] - 2) * s, u - high + d[1] * s] : [u + d[0] * s, d[1] * s]))); // prettier-ignore
    u += column ? -high * (c === ' ' ? 0.5 : 1.32) : s * (c === ' ' ? 3 : c === 'I' ? 4 : 5.6);
  }
  return { L, l: Math.abs(u) };
}
// lines of tube on a wall: f maps (along, up) to a point of the plan and a height
const tubes = (b, lines, f, r = 0.035) => {
  for (const L of lines)
    for (let i = 1; i < L.length; i++) {
      const [p, q] = [f(...L[i - 1]), f(...L[i])];
      b.at(0, 0).rod([p[0], p[2], -p[1]], [q[0], q[2], -q[1]], r, r, 4);
    }
};
export default function lane(t) {
  const r = U.rnd(404);
  let n = 0;
  for (const [row, [p, q, deep]] of [NORTH, SOUTH].entries()) {
    const l = Math.hypot(q[0] - p[0], q[1] - p[1]),
      a = Math.atan2(q[1] - p[1], q[0] - p[0]),
      f = frame(...p, a),
      side = row ? -1 : 1, // which way the houses stand from the front line
      m = 13;
    for (let i = 0; i < m; i++, n++) {
      const [u0, u1] = [(i / m) * l, ((i + 1) / m) * l],
        P = U.ccw(f.rect(u0, side * 1.6, u1, side * (row && !i ? 14 : deep))), // the first house backs on the underground's exit
        high = [10.4, 13.6, 7.4, 13.9, 10.8][(i * 3 + row * 2) % 5],
        c = 0.72 + r() * 0.6;
      t.mass(P, 0, high, 'aq-bar', { seed: r(), tint: [c, c * r.in(0.86, 1.05), c * r.in(0.8, 1.1)], roof: { program: 'small', parapet: 0.8, beacons: false } }); // prettier-ignore
      t.fine((k) => bar(k, f, u0, u1, side, high, n, r));
    }
  }
  t.fine(street);
}
// one bar front: a deep portal with tubes round it, its name, a figure above
function bar(k, f, u0, u1, side, high, n, r) {
  const { clean, neon, steel, bars, cloth } = k.H,
    w = u1 - u0,
    [A, B] = TONES[n % TONES.length],
    on = (d) => (u, h) => [...f(u, -side * d), h], // d metres in front of the building line
    face = f.a + (side > 0 ? 0 : Math.PI),
    g = on(0.12),
    mid = (u0 + u1) / 2;
  k.solid((b) => {
    // portal: side cheeks, a fascia, the dark front set back behind it
    b.at(...f(mid, side * 1.5), f.a, 0)
      .ink(0x17121c, clean)
      .box(0, 0, 0, w, 3.4, 0.2);
    b.ink(U.rnd(n).pick([0x2a1a30, 0x1d2036, 0x361a1e, 0x20262a]), clean);
    for (const u of [u0 + 0.25, u1 - 0.25]) b.at(...f(u, side * 0.75), f.a, 0).box(0, 0, 0, 0.4, 3.4, 1.7);
    b.at(...f(mid, side * 0.72), f.a, 3.3).box(0, 0, 0, w - 0.05, 1.5 + (n % 3) * 0.4, 1.6);
    // door and shuttered windows
    b.at(...f(mid, side * 1.36), f.a, 0)
      .ink(0x51202a, clean)
      .box(-0.7, 0, 0, 1.3, 2.4, 0.1)
      .box(0.7, 0, 0, 1.3, 2.4, 0.1);
    b.ink(0x3a3f42, bars)
      .box(-w * 0.34, 0.9, 0, w * 0.2, 1.6, 0.06)
      .box(w * 0.34, 0.9, 0, w * 0.2, 1.6, 0.06);
    b.ink(0xffb070, neon)
      .at(...f(mid, side * 1.3), f.a, 2.55)
      .box(0, 0, 0, 2.7, 0.12, 0.08);
    // one door stands open: coloured dusk inside, bottles on a lit shelf behind the window
    const dim = (c, s) => [16, 8, 0].reduce((v, i) => v + (Math.round(((c >> i) & 255) * s) << i), 0);
    b.ink(dim(A, 0.36), neon)
      .at(...f(mid - 0.7, side * 1.29), f.a, 0.05)
      .box(0, 0, 0, 1.2, 2.25, 0.04);
    b.ink(dim(B, 0.2), neon)
      .at(...f(mid + w * 0.34, side * 1.31), f.a, 0.95)
      .box(0, 0, 0, w * 0.2, 1.5, 0.03);
    b.ink(dim(A, 0.2), neon)
      .at(...f(mid - w * 0.34, side * 1.31), f.a, 0.95)
      .box(0, 0, 0, w * 0.2, 1.5, 0.03);
    for (let i = 0; i < 7; i++) b.ink([0x4a2c0c, 0x1a4024, 0x5a2210, 0x6a5a36][i % 4], neon).at(...f(mid + w * 0.34 + (i - 3) * 0.22, side * 1.27), f.a, 1.5).box(0, 0, 0, 0.08, 0.3 + (i % 3) * 0.06, 0.05); // prettier-ignore
  });
  k.solid((b) => {
    const top = 4.8 + (n % 3) * 0.4,
      e = 0.18;
    // tubes round the portal in two colours, then steps, waves or rays over the fascia
    b.ink(A, neon);
    tubes(b, [[[u0 + e, 0.2], [u0 + e, top - 0.15], [u1 - e, top - 0.15], [u1 - e, 0.2]]], g, 0.045); // prettier-ignore
    b.ink(B, neon);
    tubes(b, [[[u0 + 0.5, 0.2], [u0 + 0.5, 3.36], [u1 - 0.5, 3.36], [u1 - 0.5, 0.2]]], g, 0.04); // prettier-ignore
    const L = [];
    if (n % 4 === 0) for (let i = 0; i < 9; i++) L.push([[u0 + 0.6 + (i * (w - 1.2)) / 8, top], [u0 + 0.3 + (i * (w - 0.6)) / 8, top + 0.9]]); // prettier-ignore
    if (n % 4 === 1) L.push(Array.from({ length: 25 }, (_, i) => [u0 + 0.4 + (i * (w - 0.8)) / 24, top + 0.35 + Math.sin(i * 1.05) * 0.22])); // prettier-ignore
    if (n % 4 === 2) for (let j = 0; j < 3; j++) L.push([[u0 + 0.4 + j * 0.5, top + 0.25 * (j + 1)], [u1 - 0.4 - j * 0.5, top + 0.25 * (j + 1)]]); // prettier-ignore
    if (n % 4 === 3) L.push(...Array.from({ length: 6 }, (_, i) => ring(u0 + 0.8 + (i * (w - 1.6)) / 5, top + 0.42, 0.3, 0, 6.2832, 10))); // prettier-ignore
    tubes(b, L, g, 0.035);
    // the figure over the door
    const s = Math.min(3.4, high - top - 1.2),
      K = SHAPES[KEYS[(n * 7) % KEYS.length]];
    if (s > 1.6) {
      const u = mid + (n % 2 ? 1 : -1) * w * 0.22,
        F = on(-1.42);
      b.ink(n % 2 ? A : B, neon);
      tubes(b, K.map((l) => l.map(([x, y]) => [u + (x - 0.5) * s * (side > 0 ? 1 : -1), top + 1.1 + y * s])), (x, y) => F(x, y), 0.045); // prettier-ignore
      b.ink(0x33343a, steel).at(...f(u, side * 1.5), f.a, top + 1).box(0, 0, 0, s * 0.9, 0.08, 0.12).box(0, s * 0.9, 0, s * 0.9, 0.08, 0.12); // prettier-ignore
    }
    // upright blade that stands out over the lane, edged with tube
    if (n % 2 === 0) {
      const u = u0 + 0.3,
        q = (o, h) => [...f(u, -side * o), h],
        [h0, h1] = [4.4, Math.min(high + 1.5, 10.5)];
      b.ink(0x1b1720, clean)
        .at(...f(u, -side * 0.95), f.a, h0)
        .box(0, 0, 0, 0.22, h1 - h0, 1.5);
      b.ink(A, neon);
      const word = NAMES[n % NAMES.length].split(' ')[0],
        big = Math.min(0.85, (h1 - h0 - 0.7) / (word.length * 1.32)),
        T = script(word, big, true);
      for (const d of [-0.14, 0.14]) {
        const z = (o, h) => { const p = q(o, h), c = Math.cos(f.a) * d, s2 = Math.sin(f.a) * d; return [p[0] + c, p[1] + s2, p[2]]; }; // prettier-ignore
        tubes(b, [[[0.25, h0 + 0.1], [1.65, h0 + 0.1], [1.65, h1 - 0.1], [0.25, h1 - 0.1], [0.25, h0 + 0.1]]], z, 0.035); // prettier-ignore
        // the name runs down the blade; each side reads from left to right
        const o = d * (side > 0 ? 1 : -1) > 0 ? -1 : 1;
        b.ink(n % 4 ? WHITE : B, neon);
        tubes(b, T.L.map((l) => l.map(([x, y]) => [0.95 + x * o, (h0 + h1 + T.l) / 2 + y])), z, 0.032); // prettier-ignore
        b.ink(A, neon);
      }
    }
  });
  const name = NAMES[n % NAMES.length];
  // the name over the door, bent from tube like everything else
  const high0 = Math.min(0.78, (w - 1.5) / script(name, 1).l),
    T = script(name, high0);
  k.solid((b) => {
    b.ink(n % 3 ? WHITE : B, neon);
    tubes(b, T.L.map((l) => l.map(([x, y]) => [mid + side * (x - T.l / 2 + 0.08), 4.08 - high0 / 2 + y])), on(0.16), 0.028); // prettier-ignore
  });
  // coloured light on the lane
  k.glow(...f(mid, -side * 1.6), 5.2, A, 2.1);
  k.glow(...f(mid + (n % 2 ? 2 : -2), -side * 3), 4.4, B, 1.5);
  // stools and tables on the kerb, an awning here and there
  k.solid((b) => {
    if (n % 3 === 1)
      // an awning in stripes, falling towards the lane
      for (let i = 0; i < 9; i++) {
        const [a0, a1] = [i / 9, (i + 1) / 9].map((t) => u0 + 0.4 + t * (w - 0.8)),
          at = (u, d, h) => V(...f(u, -side * d), h);
        b.at(0, 0).ink(i % 2 ? 0xe8e0d0 : [0xa82a34, 0x24508c, 0x2c7a4a][(n >> 1) % 3], cloth);
        b.quad(at(a0, 0.1, 3.3), at(a1, 0.1, 3.3), at(a1, 1.5, 2.85), at(a0, 1.5, 2.85));
        b.quad(at(a0, 1.5, 2.85), at(a1, 1.5, 2.85), at(a1, 1.52, 2.58), at(a0, 1.52, 2.58));
      }
    for (const u of [u0 + 1.3, u1 - 1.3]) {
      const [x, y] = f(u, -side * r.in(0.6, 1));
      b.at(x, y, r() * 3, 0.15).ink(0x3b2a24, clean).loft([[0.05, 0], [0.05, 0.98], [0.34, 1], [0.34, 1.05], [0.02, 1.05]], 8); // prettier-ignore
      for (const d of [0.6, -0.6]) b.ink(0x7c2a30, clean).loft([[0.17, 0], [0.05, 0.05], [0.05, 0.7], [0.18, 0.72], [0.17, 0.8], [0.02, 0.8]], 7, d, 0, 0.1); // prettier-ignore
    }
  });
  if (r.is(0.75)) person(k, ...f(mid + r.in(-1.6, 1.6), -side * r.in(0.4, 1.1)), 0.15, face - Math.PI / 2, r);
  if (r.is(0.4)) person(k, ...f(u0 + 0.8, -side * 1.3), 0.15, r() * 6.28, r);
}
function street(k) {
  const steelBlack = 0x1c1d20;
  const { steel, neon, clean } = k.H,
    axis = [[3337, -805.6], [3346, -806.6], [3456.8, -817.8], [3474, -819.8]], // prettier-ignore
    a = Math.atan2(-11.2, 110.8),
    r = U.rnd(77);
  // the paving of the lane
  k.flat([[3343.6, -803.2], [3343, -809.6], [3457.6, -820.4], [3476, -822], [3476.4, -817.4], [3456.6, -815.1]], 0.16, 'aq-dark-pave', { a }); // prettier-ignore
  // strings of bulbs from roof to roof
  for (let i = 0; i < 17; i++) {
    const w = (i + 0.5) / 17,
      p = [NORTH[0][0] + (NORTH[1][0] - NORTH[0][0]) * w, NORTH[0][1] + (NORTH[1][1] - NORTH[0][1]) * w - 0.3, 6.6 + (i % 3) * 0.5],
      s = Math.min(1, w + (i % 2 ? 0.045 : -0.045)),
      q = [SOUTH[0][0] + (SOUTH[1][0] - SOUTH[0][0]) * s, SOUTH[0][1] + (SOUTH[1][1] - SOUTH[0][1]) * s + 0.3, 6.6 + ((i + 1) % 3) * 0.5]; // prettier-ignore
    k.solid((b) => {
      const at = (t) => [p[0] + (q[0] - p[0]) * t, p[1] + (q[1] - p[1]) * t, p[2] + (q[2] - p[2]) * t - 2.8 * t * (1 - t)];
      for (let j = 0; j < 8; j++) {
        b.ink(0x22242a, steel);
        beam(b, at(j / 8), at((j + 1) / 8), 0.025, 0.025);
        const c = at((j + 0.5) / 8);
        b.ink([AMBER, PINK, BLUE][i % 3], neon).at(c[0], c[1], 0, c[2] - 0.2).loft([[0.01, 0], [0.055, 0.015], [0.082, 0.06], [0.07, 0.115], [0.03, 0.17]], 8).ink(0x22242a, steel).loft([[0.034, 0.165], [0.03, 0.21]], 6); // prettier-ignore
      }
    });
  }
  // an arch of tubes over both ends of the lane
  for (const [x, y, w] of [
    [3343.4, -806.3, 6],
    [3458.4, -817.8, 5],
  ]) {
    // prettier-ignore
    const f = frame(x, y, a + Math.PI / 2);
    k.solid((b) => {
      b.ink(0x2a2c30, steel);
      for (const v of [-w / 2, w / 2]) b.at(...f(v, 0), 0, 0).box(0, 0, 0, 0.26, 6.3, 0.26);
      b.at(x, y, f.a, 5.2).box(0, 0, 0, w, 1.7, 0.3);
      const F = (d) => (u, h) => [...f(u, d), h];
      for (const d of [0.22, -0.22]) {
        b.ink(PINK, neon);
        tubes(b, [[[-w / 2, 5.1], [-w / 2, 7], [w / 2, 7], [w / 2, 5.1], [-w / 2, 5.1]]], F(d), 0.05); // prettier-ignore
        b.ink(AMBER, neon);
        tubes(b, [ring(0, 7, w / 2 - 0.2, 0, Math.PI, 16), ring(0, 7, w / 2 - 0.55, 0, Math.PI, 14)], F(d), 0.045); // prettier-ignore
        b.ink(CYAN, neon);
        tubes(b, SHAPES.hat.map((l) => l.map(([p, q]) => [(p - 0.5) * 2.4, 7.1 + q * 1.7])), F(d), 0.045); // prettier-ignore
      }
      b.ink(0x2a2c30, clean);
    });
    for (const s of [1, -1]) k.sign({ text: 'SOI COWBOY', th: 'ซอยคาวบอย', at: [...f(0, 0), 5.3], a: a + (s > 0 ? -1 : 1) * (Math.PI / 2), w: w * 0.9, high: 1.4, out: 0.24, style: 'neon', color: 0xff7ab8, bright: 0.85 }); // prettier-ignore
    k.glow(x, y, 7, PINK, 2);
  }
  // painted end walls towards Asok Montri Road and Soi 23
  const [n, s] = [NORTH, SOUTH].map(([p, q]) => [frame(...p, a), frame(...q, a)]);
  k.board({ wall: [s[0](-0.02, -2.2), s[0](-0.02, -12)], h: 3.6, w: 8.4, high: 6.2, seed: 0.66, bright: 1 });
  k.board({ wall: [n[0](-0.02, 15), n[0](-0.02, 2.4)], h: 3.4, w: 10, high: 6, seed: 0.29, bright: 1 });
  k.sign({
    text: 'LIVE MUSIC',
    wall: [s[0](-0.05, 0), s[0](-0.05, -1.7)],
    h: 1.2,
    w: 1.5,
    high: 1.7,
    style: 'neon',
    color: 0xffc060,
    bright: 0.8,
  });
  // the way in from Soi 23 runs between two blank walls: posters, a row of lanterns, coloured light
  const side = (p, q, words) => {
    const g = frame(...p, Math.atan2(q[1] - p[1], q[0] - p[0]));
    words.forEach(([text, th, bg, color], i) => k.sign({ text, th, wall: [p, q], t: (i + 0.5) / 4, h: 2.4 + (i % 2) * 0.5, w: 3, high: 1.3, bg, color, bright: 1.1 })); // prettier-ignore
    k.solid((b) => {
      for (let i = 0; i < 11; i++) {
        const [x, y] = g(1 + i * 1.3, -0.5);
        b.ink(steelBlack, clean).at(x, y, g.a, 5.2).box(0, 0.3, 0.22, 0.03, 0.03, 0.5);
        b.ink([RED, AMBER, PINK][i % 3], neon).loft([[0.03, -0.32], [0.17, -0.2], [0.2, -0.02], [0.15, 0.16], [0.04, 0.24]], 12); // prettier-ignore
      }
      b.ink(CYAN, neon);
      tubes(b, [[[0.4, 4.6], [14.4, 4.6]], [[0.4, 1.2], [14.4, 1.2]]], (u, h) => [...g(u, -0.08), h], 0.04); // prettier-ignore
    });
    for (let i = 0; i < 4; i++) k.glow(...g(2 + i * 3.6, -1.4), 4, [PINK, AMBER, CYAN, VIOLET][i], 1.7);
  };
  side([3457.6, -815.3], [3472.5, -816.6], [['OPEN TILL LATE', 'เปิดถึงดึก', 0x5a1238, 0xffe0f0], ['LIVE MUSIC', 'ดนตรีสด', 0x142a5a, 0xbfe8ff], ['POOL TABLES', 'โต๊ะพูล', 0x0f4a2c, 0xe0ffd0], ['NOODLES 24 HRS', 'ก๋วยเตี๋ยว', 0xb8261c, 0xfff0c0]]); // prettier-ignore
  side([3473.7, -821.4], [3458.9, -820.1], [['PAD THAI', 'ผัดไทย', 0xd88a18, 0x3a1400], ['HAPPY HOUR', '18.00 - 21.00', 0x2a1a5a, 0xffc8f0], ['MANGO STICKY RICE', 'ข้าวเหนียวมะม่วง', 0xf2c230, 0x4a2a00], ['TUK TUK', 'รถตุ๊กตุ๊ก', 0x14407a, 0xffffff]]); // prettier-ignore
  // food carts, a flower seller, people out for the evening
  const cart = k.prop(
    'aq-cart',
    (b) => {
      b.ink(0xc4cacc, steel).box(0, 0.45, 0, 1.7, 0.5, 0.8).ink(0xb7c9cc, k.H.pane).box(0, 0.95, 0, 1.4, 0.45, 0.6);
      b.ink(0xffe2a8, neon).box(0, 1.98, 0, 1.4, 0.06, 0.1).ink(0x3a3d40, steel);
      for (const x of [-0.7, 0.7]) b.box(x, 0.95, 0, 0.05, 1.15, 0.05);
      for (const x of [-0.55, 0.55]) for (const z of [-0.42, 0.42]) b.box(x, 0, z, 0.5, 0.5, 0.05, 0.7);
      b.ink(0xffffff, k.H.cloth).loft(
        [
          [1.35, 2.05],
          [0.9, 2.4],
          [0.04, 2.62],
        ],
        8,
      );
    },
    { range: 220 },
  );
  for (const [u, v, c] of [
    [8, 1.1, 0xc83a3a],
    [34, -1.4, 0x3a7ac8],
    [57, 1.2, 0xe0b030],
    [88, -1.1, 0x3aa05a],
    [121, 1.8, 0xc83a3a],
  ]) {
    // prettier-ignore
    const [x, y] = frame(3344, -806.4, a)(u, v);
    cart(x, y, 0.16, { a: a + r.in(-0.3, 0.3), color: c });
    k.glow(x, y, 3.4, 0xffd9a0, 1.6);
    person(k, x + 0.4, y + 1, 0.16, -1.6, r);
    person(k, x - 0.6, y - 1.1, 0.16, 1.5, r);
  }
  stream(k, axis, 0.16, 1.15, 1.7, 9, 0.35);
}
// ---- Sukhumvit Plaza: three wings round a narrow court, every floor behind its own sign boards ----
export function korea(t) {
  const P = foot('korea'),
    high = 17.4;
  t.mass(P, 0, high, 'aq-kor', { seed: 0.21, roof: { program: 'small', parapet: 1, beacons: false } });
  t.solid((b) => {
    b.ink(0x9c4a38, 33);
    band(b, P, [[0, high - 0.5], [1.2, high + 0.2], [1.2, high + 0.7], [0, high + 1.6]]); // prettier-ignore
  });
  t.fine((k) => {
    const r = U.rnd(12),
      BOARDS = [['SEOUL KITCHEN', 'ปิ้งย่างเกาหลี'], ['불고기 BULGOGI', 'หมูย่างเกาหลี'], ['HAN RIVER BBQ', '한강'], ['노래방 KARAOKE', 'คาราโอเกะ'], ['GINSENG & TEA', 'โสมเกาหลี'], ['KIMCHI HOUSE', 'กิมจิ'], ['한식당 KOREAN FOOD', 'อาหารเกาหลี'], ['MOON BAKERY', 'เบเกอรี่'], ['K-MART MINI', 'มินิมาร์ทเกาหลี'], ['LEMONGRASS SPA', 'ตะไคร้ สปา'], ['SOJU & CHICKEN', 'ไก่ทอดเกาหลี'], ['HAIR & NAILS', 'เสริมสวย']], // prettier-ignore
      BG = [0x9c1f24, 0x1f4a8a, 0xf2ead8, 0x1d6a42, 0xf2c230, 0x2a1b30],
      walls = P.map((p, i) => [p, P[(i + 1) % P.length]]).filter(([p, q]) => Math.hypot(q[0] - p[0], q[1] - p[1]) > 14);
    walls.forEach(([p, q], w) => {
      const l = Math.hypot(q[0] - p[0], q[1] - p[1]),
        m = Math.floor(l / 6);
      for (let i = 0; i < m; i++)
        for (let j = 0; j < 4; j++) {
          if (r.is(j ? 0.3 : 0.06)) continue;
          const [text, th] = BOARDS[(i * 5 + j * 3 + w) % BOARDS.length],
            bg = BG[(i + j * 2 + w) % BG.length];
          k.sign({ text, th, wall: [p, q], t: (i + 0.5) / m, h: 3.5 + j * 3.6, w: 5, high: 1.05, bg, color: bg > 0xe00000 ? 0x7a1a1a : 0xffffff, bright: 1.1 }); // prettier-ignore
          if (!j) k.glow(...frame(...p, Math.atan2(q[1] - p[1], q[0] - p[0]))(((i + 0.5) / m) * l, -2), 4, 0xffdcb0, 1.6);
        }
      k.wash(p, q, 14, 5, { step: 6, out: 0.8, power: 1, color: 0xffd0a0 });
    });
    // the gate on Sukhumvit: red posts and a tiled roof
    const g = frame(2964.2, -650.2, Math.atan2(-12, 6.5) + Math.PI / 2 + 0.03);
    k.solid((b) => {
      b.ink(0xb0302a, k.H.clean);
      for (const u of [-4.6, 4.6]) b.at(...g(u, 0), 0, 0).loft([[0.32, 0], [0.28, 5.6]], 12); // prettier-ignore
      b.at(...g(0, 0), g.a, 5)
        .box(0, 0, 0, 11, 0.5, 0.6)
        .ink(0x2c6a62, k.H.clean)
        .box(0, 0.6, 0, 10.4, 0.35, 0.8);
      b.ink(0x3a4246, k.H.tile);
      for (let i = 0; i < 4; i++) b.at(...g(0, 0), g.a, 6 + i * 0.4).box(0, 0, 0, 12.6 - i * 0.7, 0.42, 3.4 - i * 0.85, 0.97);
    });
    for (const s of [0, Math.PI]) k.sign({ text: 'KOREAN TOWN', th: 'สุขุมวิทพลาซ่า', at: [...g(0, 0), 4], a: g.a + s, w: 6, high: 1, out: 0.45, bg: 0x7a1f1c, color: 0xffe4a0, bright: 1.2 }); // prettier-ignore
    k.glow(2964, -651, 7, 0xffc890, 2);
    stream(k, [[2966, -646], [2956, -672], [2942, -707]], 0.1, 2.2, 1.6, 31, 0.3); // prettier-ignore
  });
}
