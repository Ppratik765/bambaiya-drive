// The two office towers that face each other across the junction, Exchange Tower with its stepped crown and Interchange 21 with the
// slanting western wall, and what stands behind them: The Continent and Citi Smart.
import { band, shift } from '../silom/masonry.js';
import { beam, cut, foot, frame, lengths, on, V, wedge, U } from './both.js';
const quiet = { program: 'none', beacons: false };
// ---- Exchange Tower ----
/* prettier-ignore */
const SHAFT = [[3321,-1023],[3328,-1024.4],[3360,-1030.6],[3367,-1032],[3368.7,-1024],[3375,-993.5],[3370.8,-983.4],[3373.4,-966.4],[3366,-968.9],[3338,-978.6],[3331,-981],[3329.4,-989]];
/* prettier-ignore */
const TIERS = [
  [130.5, 142, [[3324.4,-1019.6],[3363.4,-1027.2],[3370.2,-993.6],[3366.4,-984],[3367.6,-972.6],[3333.4,-984]]],
  [142, 157, [[3326.6,-1016.6],[3356.8,-1022.6],[3363,-994.6],[3358.6,-985.4],[3335.2,-988.4]]],
  [157, 171, [[3329,-1015.6],[3331.4,-1018.4],[3346.6,-1021.4],[3349.4,-1019.4],[3354.4,-1001.4],[3352,-997],[3337,-992.6],[3334,-994.6]]],
];
export function exchange(t) {
  const G = 'aq-ex-glass',
    seed = 0.23;
  t.mass(SHAFT, 0, 130.5, 'aq-ex-stone', { styles: { 1: G, 8: G }, seed, roof: { ...quiet, parapet: 1.2 } });
  TIERS.forEach(([a, b, P], i) => t.mass(P, a - 1.3, b, i === 2 ? 'aq-ex-crown' : 'aq-ex-stone', { seed, styles: i < 2 ? { 0: G, [P.length - 2]: G } : {}, roof: i < 2 ? quiet : { program: 'office', parapet: 1.6, beacons: true } })); // prettier-ignore
  // the shopping floors on the Sukhumvit side, with a bent screen towards the junction
  const N = [[3337.4, -941.8], [3330.6, -977.4], [3337.8, -979.6], [3373.4, -966.2], [3377.2, -949.6], [3358.5, -946]]; // prettier-ignore
  t.mass(N, 0, 32, 'aq-ex-base', { seed, roof: { ...quiet, parapet: 1.2 } });
  t.solid((b) => {
    // pale bands on every setback; they are what the eye reads as the crown
    b.ink(0xe9e6dc, 35);
    for (const [P, h] of [[SHAFT, 130.5], [TIERS[0][2], 142], [TIERS[1][2], 157], [TIERS[2][2], 171]]) // prettier-ignore
      band(b, P, [[0, h - 2.6], [0.9, h - 2.2], [0.9, h + 0.9], [0, h + 1]]); // prettier-ignore
    b.ink(0xd9d5c9, 33);
    band(b, N, [
      [0, 6.4],
      [0.8, 6.6],
      [0.8, 7.5],
      [0, 7.6],
    ]);
    band(b, N, [
      [0, 30],
      [0.7, 30.3],
      [0.7, 32.3],
      [0, 32.4],
    ]);
  });
  t.fine((k) => {
    const { clean, grille, neon } = k.H,
      wash = (P, h, high, power, step = 4.2) =>
        P.forEach((p, i) => {
          const q = P[(i + 1) % P.length];
          if (Math.hypot(q[0] - p[0], q[1] - p[1]) > 5) k.wash(p, q, h, high, { step, out: 1.4, power, color: 0xffd9a6 });
        });
    wash(SHAFT, 114, 17, 2.2);
    wash(TIERS[0][2], 131.4, 11, 3.2);
    wash(TIERS[1][2], 143, 14, 3.4);
    wash(TIERS[2][2], 158, 14, 4);
    k.solid((b) => {
      b.ink(0xffdca8, neon);
      for (const [P, h] of [[SHAFT, 131.6], [TIERS[0][2], 143.1], [TIERS[1][2], 158.1]]) band(b, P, [[0.5, h - 0.05], [0.78, h], [0.5, h + 0.12]]); // prettier-ignore
      // seven oval cowls of the food hall's kitchens in one long casing
      const a = Math.atan2(-5.2, 25);
      b.at(3357.5, -953.4, a, 31).ink(0xdad6ca, clean).box(0, 0, 0, 25, 3, 6.4);
      for (let i = 0; i < 7; i++) b.ink(0x4a4e50, grille).loft([[1.15, 3], [1.15, 3.5], [0.02, 3.6]], 10, -10.2 + i * 3.4, 0, 0); // prettier-ignore
    });
    const T = TIERS[2][2];
    k.sign({
      text: 'EXCHANGE TOWER',
      wall: [T[1], T[2]],
      h: 163,
      w: 15,
      high: 2.6,
      out: 0.5,
      style: 'letters',
      color: 0xffffff,
      bright: 2.2,
    });
    k.sign({
      text: 'EXCHANGE TOWER',
      wall: [T[3], T[4]],
      h: 163,
      w: 16,
      high: 2.6,
      out: 0.5,
      style: 'letters',
      color: 0xffffff,
      bright: 2.2,
    });
    k.sign({
      text: 'EXCHANGE TOWER',
      wall: [T[5], T[6]],
      h: 163,
      w: 14.5,
      high: 2.6,
      out: 0.5,
      style: 'letters',
      color: 0xffffff,
      bright: 2.2,
    });
    k.sign({
      text: 'EXCHANGE',
      wall: [T[7], T[0]],
      h: 163,
      w: 14.5,
      high: 2.8,
      out: 0.5,
      style: 'letters',
      color: 0xffffff,
      bright: 2.2,
    });
    k.screen({ wall: [N[5], N[0]], h: 12, w: 17, high: 15, power: 1.25, seed: 0.19 });
    k.screen({ wall: [N[4], N[5]], t: 0.5, h: 13, w: 13, high: 13, power: 1, seed: 0.83 });
    k.board({ wall: [N[0], N[1]], t: 0.5, h: 11, w: 24, high: 16, seed: 0.41 });
    k.sign({ text: 'EXCHANGE TOWER', wall: [N[4], N[5]], h: 7.9, w: 13, high: 1.5, out: 0.9, style: 'letters', color: 0xffffff });
    // glass roof over the way in from the skywalk
    k.solid((b) => {
      b.ink(0xc6d6d8, k.H.pane).quad(V(3359, -946, 12.4), V(3372.6, -948.8, 12.4), V(3374, -940.4, 13.4), V(3360.4, -937.6, 13.4)); // prettier-ignore
      b.ink(0xe9e9e4, k.H.steel);
      for (let i = 0; i <= 4; i++) beam(b, [3359 + i * 3.4, -946 - i * 0.7, 12.5], [3360.4 + i * 3.4, -937.6 - i * 0.7, 13.5], 0.16, 0.3); // prettier-ignore
    });
  });
}
// ---- Interchange 21 ----
const POD = foot('ic21'),
  // west wing with the curved front, east wing with the car park; the tower stands between them
  WEST = [...POD.slice(1, 11)],
  EAST = [[3408, -868.9], [3446.1, -871.5], [3447.8, -842.7], [3408, -840.6]], // prettier-ignore
  IC = [[3357, -870.3], [3409.6, -868.4], [3409.6, -841.4], [3356.5, -838.4], [3350, -845]]; // prettier-ignore
// a smooth line through all points of P, n steps from one to the next
const smooth = (P, n) => {
  const L = [];
  for (let i = 0; i + 1 < P.length; i++) {
    const [a, b, c, d] = [P[Math.max(0, i - 1)], P[i], P[i + 1], P[Math.min(P.length - 1, i + 2)]];
    for (let j = 0; j < n; j++) {
      const s = j / n;
      L.push([0, 1].map((x) => b[x] + ((c[x] - a[x]) * s + (2 * a[x] - 5 * b[x] + 4 * c[x] - d[x]) * s * s + (3 * b[x] - a[x] - 3 * c[x] + d[x]) * s * s * s) / 2)); // prettier-ignore
    }
  }
  return [...L, P[P.length - 1]];
};
export function interchange(t) {
  const G = 'aq-ic-grid',
    seed = 0.61,
    top = 146,
    curve = smooth(WEST.slice(0, 8), t.near ? 4 : 1), // from the north round to the junction
    front = [...curve, ...WEST.slice(8)],
    long = lengths(curve).at(-1),
    ring = shift(smooth(WEST.slice(1, 7), t.near ? 4 : 1), -5.5);
  t.mass(IC, 0, top, G, { seed, roof: { program: 'office', parapet: 1.4, beacons: true } });
  // the podium: a glass lobby, over it a drum of dark glass between white hoops, and a smaller drum set back on its roof
  t.mass(front, 0, 9.6, 'aq-ic-pod', { seed, roof: quiet });
  t.mass(front, 9.5, 35, 'aq-ic-veil', { seed, roof: { ...quiet, parapet: 1.2, surface: 'roof-white' } });
  t.mass([...ring, [3362, -871], [3362, -842]], 34, 43, 'aq-ic-veil', {
    seed,
    roof: { ...quiet, parapet: 0.8, surface: 'roof-white' },
  });
  t.mass(EAST, 0, 36, 'aq-ic-park', { seed, roof: { program: 'mall', parapet: 1.1, beacons: false } });
  const [w0, w1] = [IC[4], IC[0]],
    lean = (p, h) => [p[0] + (h - top) * 0.42, p[1] - (h - top) * 0.1, h],
    west = frame(...w0, Math.atan2(w1[1] - w0[1], w1[0] - w0[0])),
    wide = Math.hypot(w1[0] - w0[0], w1[1] - w0[1]);
  t.solid((b) => {
    b.ink(0xe9ebea, 33);
    // the western wall runs on above the roof as a leaning lattice
    const n = 9;
    for (let i = 0; i <= n; i++) {
      const p = [w0[0] + ((w1[0] - w0[0]) * i) / n, w0[1] + ((w1[1] - w0[1]) * i) / n],
        s = i / n,
        h = 159 - 5 * s;
      beam(b, [p[0] - 0.5, p[1], top - 4], lean([p[0] - 0.5, p[1]], h), 0.4, 0.9);
    }
    for (let j = 0; j < 7; j++) {
      const h = top - 2 + j * 2.1;
      beam(b, lean([w0[0] - 0.7, w0[1] + 0.4], h), lean([w1[0] - 0.7, w1[1] - 0.4], Math.min(h, 154)), 0.3, 0.5);
    }
    // white hoops round the podium
    b.ink(0xf4f4f0, 33);
    band(b, curve, [[0, 8.6], [2, 9], [2.3, 10.8], [0, 11.4]], false); // prettier-ignore
    band(b, curve, [[0, 33], [2.3, 33.4], [2.6, 36.4], [0, 36.9]], false); // prettier-ignore
    band(b, ring, [[0, 41.8], [1.2, 42.1], [1.4, 43.8], [0, 44.1]], false); // prettier-ignore
    // pale teeth up both edges of the west wall, one for every storey and a bit
    for (let h = 45.6; h < top - 3; h += 4.9)
      for (const u of [1.7, wide - 1.7]) {
        if (t.near) b.at(...west(u, -0.45), west.a, h).box(0, 0, 0, 4.2, 2.45, 1.1);
        else b.at(0, 0).quad(V(...west(u - 2.1, -0.6), h), V(...west(u + 2.1, -0.6), h), V(...west(u + 2.1, -0.6), h + 2.45), V(...west(u - 2.1, -0.6), h + 2.45)); // prettier-ignore
      }
  });
  t.fine((k) => {
    const { clean, neon } = k.H;
    k.solid((b) => {
      // each tooth folds round its corner and carries a tube of cold light
      for (let h = 45.6; h < top - 3; h += 4.9) {
        for (const [p, q] of [
          [IC[4], IC[3]],
          [IC[0], IC[1]],
        ]) {
          // prettier-ignore
          const f = frame(...p, Math.atan2(q[1] - p[1], q[0] - p[0]));
          b.at(...f(1, p === IC[0] ? -0.35 : 0.35), f.a, h).ink(0xe9ebea, 33).box(0, 0, 0, 2.6, 2.45, 0.8); // prettier-ignore
        }
        for (const u of [1.7, wide - 1.7]) b.at(...west(u, -1.02), west.a, h - 0.1).ink(0xbfe0ff, neon).box(0, 0, 0, 4, 0.3, 0.14); // prettier-ignore
      }
      // slender posts divide the glass between the teeth
      for (let i = 0; i < 5; i++) b.at(...west(5.6 + ((wide - 11.2) * i) / 4, -0.2), west.a, 44).ink(0xcfd5d6, clean).box(0, 0, 0, 0.2, top - 44, 0.4); // prettier-ignore
      b.ink(0xffe6c0, neon);
      for (const [L, o, h] of [[curve, 1.9, 8.98], [curve, 2.2, 33.38], [ring, 1.1, 42.08]]) band(b, L, [[o, h - 0.02], [o + 0.12, h]], false); // prettier-ignore
      for (const [L, o, h] of [[curve, 2.32, 10.9], [curve, 2.62, 36.5]]) band(b, L, [[o - 0.12, h + 0.06], [o, h - 0.06]], false); // prettier-ignore
      beam(b, lean([w0[0] - 0.9, w0[1] + 0.4], 158.4), lean([w1[0] - 0.9, w1[1] - 0.4], 153.4), 0.16, 0.2);
      // round columns carry the drum over the pavement
      b.ink(0xe2e2dc, clean);
      for (let d = 6; d < long - 3; d += 7.4) b.at(...on(shift(curve, 1.3), d).slice(0, 2), 0, 0).loft([[0.42, 0], [0.42, 8.8]], 12); // prettier-ignore
    });
    // two tall screens in white frames at the ends of the drum: one looks up Asok Montri Road, one over the junction
    const out = shift(curve, 1.5);
    for (const [a, c, s, power] of [
      [6, 21, 0.31, 1.1],
      [long - 23, long - 4.5, 0.62, 0.95],
    ]) {
      // prettier-ignore
      const path = cut(out, a, c);
      k.screen({ path, h: 13, high: 18.6, power, seed: s });
      k.solid((b) => {
        b.ink(0xf4f4f0, 33);
        for (const d of [a, c]) {
          const p = on(out, d);
          b.at(p[0], p[1], p[2], 11).box(0, 0, 0, 0.7, 22.4, 1.6);
        }
      });
    }
    for (let i = 0; i + 1 < curve.length; i += 2) k.wash(curve[i], curve[Math.min(i + 2, curve.length - 1)], 11.4, 20, { step: 3, out: 0.5, power: 1.1, color: 0xffe2b8 }); // prettier-ignore
    k.sign({ text: 'INTERCHANGE 21', wall: [IC[4], IC[0]], h: 138.6, w: 17, high: 2.4, out: 0.7, style: 'letters', color: 0xffffff }); // prettier-ignore
    k.sign({ text: 'INTERCHANGE 21', wall: [IC[0], IC[1]], t: 0.55, h: 138, w: 30, high: 3.3, out: 0.4, style: 'letters', color: 0xffffff, bright: 2 }); // prettier-ignore
    k.sign({ text: 'INTERCHANGE 21', wall: [IC[1], IC[2]], h: 138, w: 24, high: 3, out: 0.4, style: 'letters', color: 0xffffff, bright: 2 }); // prettier-ignore
    const door = on(shift(curve, 2.4), long * 0.52);
    k.sign({ text: 'INTERCHANGE 21', at: [door[0], door[1], 9.05], a: door[2], w: 11, high: 1.5, out: 0.1, style: 'letters', color: 0xffffff }); // prettier-ignore
    for (let i = 0; i < 5; i++) k.wash(IC[i], IC[(i + 1) % 5], top - 14, 15, { step: 5, out: 1.1, power: 2, color: 0xd8e8ff });
    k.wash(w0, w1, 44, 60, { step: 5.2, out: 1.4, power: 1.5, color: 0xd8e8ff });
    k.board({ wall: [EAST[1], EAST[2]], t: 0.5, h: 12, w: 22, high: 14, seed: 0.93 });
  });
}
// ---- The Continent: a dark tower whose head is cut off at a slant ----
export function continent(t) {
  const P = foot('continent'),
    tops = P.map(([x]) => 150 - ((x - 3381) / 32.6) * 14);
  wedge(t, P, 0, tops, 'aq-cont', { seed: 0.77 });
  t.solid((b) => {
    b.ink(0xc9c4b6, 33);
    P.forEach((p, i) => {
      const j = (i + 1) % P.length;
      beam(b, [...p, tops[i] + 0.6], [...P[j], tops[j] + 0.6], 0.7, 1.6);
    });
  });
  t.fine((k) => {
    k.solid((b) => {
      b.ink(0xffd29a, k.H.neon);
      P.forEach((p, i) => {
        const j = (i + 1) % P.length;
        beam(b, [...p, tops[i] - 1.1], [...P[j], tops[j] - 1.1], 0.86, 0.16);
      });
    });
    k.sign({ text: 'THE CONTINENT', wall: [P[0], P[1]], h: 128, w: 15, high: 2, style: 'letters', color: 0xffe0b0 });
    k.sign({ text: 'THE CONTINENT', wall: [P[1], P[2]], h: 126, w: 14, high: 2, style: 'letters', color: 0xffe0b0 });
    k.beacon(...P[5], tops[5] + 0.6);
  });
}
// ---- Citi Smart ----
export function citi(t) {
  const P = foot('citismart'),
    seed = 0.35;
  t.mass(P, 0, 9, 'aq-pod', { seed, roof: quiet });
  t.mass(U.inset(P, 1.2), 8, 70, 'aq-citi', { seed, roof: { program: 'hotel', parapet: 1.3, beacons: false } });
  t.solid((b) => {
    b.ink(0xf0ece0, 33);
    band(b, U.inset(P, 1.2), [[0, 68.6], [0.8, 69], [0.8, 70.6], [0, 70.8]]); // prettier-ignore
  });
  t.fine((k) => {
    const Q = U.inset(P, 1.2);
    k.sign({ text: 'CITI SMART', wall: [Q[3], Q[4]], h: 63, w: 14, high: 2.4, out: 0.4, style: 'letters', color: 0xffffff });
    k.sign({ text: 'CITI SMART', wall: [Q[4], Q[5]], h: 63, w: 14, high: 2.4, out: 0.4, style: 'letters', color: 0xffffff });
    k.helipad?.(3431, -1032, 70.1, 7);
  });
}
