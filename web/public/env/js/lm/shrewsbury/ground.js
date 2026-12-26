// The ground of the campus, one mesh laid in painter's order over the plain ground of the city.
import { T } from './skin.js';
import { Site, mix } from './mk.js';
import { SITE, TRACK, LANE, POOLS } from './plan.js';
const Y = 0.045;
// strip along a line from a to b metres to its right
function strip(m, P, a, b, closed) {
  const n = P.length,
    B = [];
  let s = 0;
  for (let i = 0; i < n + (closed ? 1 : 0); i++) {
    const p = P[i % n],
      q = closed ? P[(i + n - 1) % n] : P[Math.max(0, i - 1)],
      r = closed ? P[(i + 1) % n] : P[Math.min(n - 1, i + 1)],
      l = Math.hypot(r[0] - q[0], r[1] - q[1]) || 1,
      x = (r[0] - q[0]) / l,
      y = (r[1] - q[1]) / l;
    if (i) s += Math.hypot(p[0] - P[(i - 1) % n][0], p[1] - P[(i - 1) % n][1]);
    B.push([[p[0] + y * a, Y, -(p[1] - x * a)], [p[0] + y * b, Y, -(p[1] - x * b)], s]); // prettier-ignore
  }
  m.base();
  for (let i = 1; i < B.length; i++) {
    const [p, q, s0] = B[i - 1],
      [r, t, s1] = B[i];
    m.poly([p, q, t, r], [[a, s0], [b, s0], [b, s1], [a, s1]]); // prettier-ignore
  }
}
// a line through the points, bent smoothly
export function smooth(P, closed, k = 4) {
  const n = P.length,
    o = [],
    g = (i) => (closed ? P[(i + n) % n] : P[Math.min(n - 1, Math.max(0, i))]);
  for (let i = 0; i < n - (closed ? 0 : 1); i++) {
    const [a, b, c, d] = [g(i - 1), g(i), g(i + 1), g(i + 2)];
    for (let j = 0; j < k; j++) {
      const t = j / k;
      o.push([0, 1].map((x) => 0.5 * (2 * b[x] + (c[x] - a[x]) * t + (2 * a[x] - 5 * b[x] + 4 * c[x] - d[x]) * t * t + (3 * b[x] - a[x] - 3 * c[x] + d[x]) * t ** 3))); // prettier-ignore
    }
  }
  if (!closed) o.push(P[n - 1]);
  return o;
}
const LOOP = [[109.1, 30.8], [109.2, 104.6], [110.4, 109.9], [112.1, 113.3], [114.1, 115.6], [118.6, 118], [124.4, 118.8], [140, 118.3], [143.8, 117.4], [147.1, 114.8], [148.8, 111], [149.5, 105.4], [148.8, 30.6], [148.5, 26.5], [147.2, 23.4], [144.4, 21.2], [140.6, 21], [120.3, 21.1], [116.8, 22.6], [112.5, 25.4]]; // prettier-ignore
const DROP = [[105, 5], [97.7, 7.9], [95, 9.1], [93.1, 10.9], [92.2, 13.7], [93.3, 51.5], [94.4, 53.8], [96.8, 55], [105.6, 55.2], [109.1, 57]]; // prettier-ignore
export const IN = [[144.5, -13.6], [133.5, -12.1], [128.7, -10.9], [122.5, -7.8], [110.2, -1.3], [105, 5]],
  OUT = [[105, 5], [114.8, 4.6], [127.1, -1.1], [138.3, -7.6], [144.5, -13.6]]; // prettier-ignore
const SERVICE = [[-12.6, -77.5], [0.6, -77.7], [12.9, -76.7], [28, -81], [42.8, -84.9], [49, -83], [54.8, -80.4], [61.7, -82], [102.8, -94.5]]; // prettier-ignore
export function ground() {
  const m = new Site(),
    lay = (P, col, kind, a = 0, b = 0) => m.ink(col, kind).panel(a, b).top(P, Y);
  lay(SITE, 0xffffff, T.lawn);
  // the built part of the campus stands on paving
  lay([[-108, 24], [-33, 24], [-33, 17.4], [-20, 17.4], [-20, 14], [30, 14], [30, 5], [88, 5], [90, 10], [90, 126], [30, 126], [30, 131], [-24, 131], [-34, 120], [-34, 112], [-84, 112], [-95, 80], [-95, 62]], 0xb9a48c, T.pave, 0.5, 0.25); // prettier-ignore
  // gardens in the courts between the wings
  for (const P of [
    [
      [-92, 60],
      [-73.5, 60],
      [-73, 66],
      [-88, 66],
    ],
    [
      [-92.5, 72],
      [-73, 72],
      [-73, 77.6],
      [-90, 77.6],
    ],
    [
      [-47, 59],
      [-17, 59],
      [-17, 66],
      [-47, 66],
    ],
    [
      [-47, 72.2],
      [-24, 72.2],
      [-24, 77.4],
      [-47, 77.4],
    ],
    [
      [31, 59],
      [89, 59],
      [89, 66.2],
      [31, 66.2],
    ],
    [
      [31, 72.4],
      [89, 72.4],
      [89, 81.5],
      [31, 81.5],
    ],
    [
      [13, 97],
      [28.5, 97],
      [28.5, 124],
      [13, 124],
    ],
    [
      [77, 84],
      [89, 84],
      [89, 124],
      [77, 124],
    ],
  ]) {
    // prettier-ignore
    lay(P, 0xbdb6a8, T.kerb);
    const c = [0, 1].map((k) => P.reduce((s, p) => s + p[k], 0) / P.length);
    lay(P.map((p) => mix(p, c, 0.03)), 0xe6f0d8, T.lawn); // prettier-ignore
  }
  // the plaza before the entrance, and the way through it
  lay([[24, 55], [31, 55], [31, 84], [24, 84]], 0xc4a98a, T.pave, 0.6, 0.6); // prettier-ignore
  lay([[-20, 55], [31, 55], [31, 75], [-20, 75]], 0xc4a98a, T.pave, 0.6, 0.6); // prettier-ignore
  m.ink(0xc2a78a, T.pave).panel(0.6, 0.6);
  strip(
    m,
    [
      [-96, 69],
      [-20, 69.2],
    ],
    -1.5,
    1.5,
  );
  // the round brick steps where that path comes out at the river
  for (const [r, c] of [[6.5, 0xb59a7d], [5.7, 0xc9ab8a], [4.9, 0xb59a7d], [4.1, 0xc9ab8a]]) lay(Array.from({ length: 28 }, (_, i) => [-101.8 + r * Math.cos(i * 0.2244), 70.3 + r * Math.sin(i * 0.2244)]), c, T.pave, 0.5, 0.25); // prettier-ignore
  strip(
    m,
    [
      [31, 69.3],
      [92, 69.4],
    ],
    -2.2,
    2.2,
  );
  // orange-buff paving round the pools, between the halls and round the Innovation Centre
  const BUFF = 0xd9ab78;
  lay([[-20.5, 17], [-19.6, 9.1], [-19.3, -5.6], [-20.6, -13], [-24.3, -21], [-28.4, -27.4], [-30.2, -34], [-31.2, -44.2], [-32.6, -58], [-31.6, -66], [-24, -74.5], [-15, -80], [2, -81], [14, -79.5], [30, -82.5], [46, -84.5], [54, -80], [47, -72.6], [40.4, -65.6], [36.4, -57], [36.8, -32], [40.5, -30.6], [40.5, 4.8], [84, 4.8], [90, 5], [90, 13], [33, 13], [33, 40], [28, 43], [-14, 41], [-14, 17]], BUFF, T.buff); // prettier-ignore
  // beds: along the foot of the sports hall, beside the glass, below the tail
  for (const P of [
    [
      [34, 9.6],
      [81, 9.6],
      [81, 13],
      [34, 13],
    ],
    [
      [40.2, -28],
      [41.6, -28],
      [41.6, -1],
      [40.2, -1],
    ],
    [
      [-20.9, -27.5],
      [-24.6, -33.2],
      [-25.6, -39],
      [-23.4, -38.6],
      [-15.6, -30.9],
    ],
    [
      [-21.7, -56.2],
      [-26.4, -53.4],
      [-27.4, -59.6],
      [-23.6, -62.8],
    ],
    [
      [25.6, -53.8],
      [45.6, -73.4],
      [47.6, -71.2],
      [27.8, -51.8],
    ],
  ]) {
    // prettier-ignore
    lay(P, 0xc9c0b0, T.kerb);
    const c = [0, 1].map((k) => P.reduce((s, p) => s + p[k], 0) / P.length);
    lay(P.map((p) => mix(p, c, 0.05)), 0x7a6a50, T.earth); // prettier-ignore
  }
  // brick at the corner of the bend, by the water
  lay([[-144.3, -16.6], [-151, -19], [-156.6, -34], [-139, -38.6], [-131, -36.4], [-139, -26]], 0xc98a62, T.pave, 0.4, 0.4); // prettier-ignore
  // ---- Canterbury Field and its track ----
  const line = smooth(TRACK, true);
  m.ink(0xd8d6ce, T.kerb).panel(0, 0);
  strip(m, line, LANE + 0.02, LANE + 0.22, true);
  m.ink(0xffffff, T.turf).panel(0, 0).top(line, Y);
  m.ink(0xc8593a, T.track).panel(LANE, 0);
  // the straight runs on past the bend for the sprints
  strip(m, [[-52, -69], [-43.5, -72.7], [-35.6, -76.1]], -LANE, LANE); // prettier-ignore
  strip(m, line, -LANE - 0.03, LANE + 0.03, true);
  // ---- the pools ----
  for (const k in POOLS) {
    const P = POOLS[k],
      c = [0, 1].map((x) => P.reduce((s, p) => s + p[x], 0) / 4),
      l = Math.hypot(P[1][0] - P[0][0], P[1][1] - P[0][1]) / 2,
      w = Math.hypot(P[2][0] - P[1][0], P[2][1] - P[1][1]) / 2,
      big = P.map(([u, v]) => [u + Math.sign(u - c[0]) * 0.5, v + Math.sign(v - c[1]) * 0.5]);
    lay(big, 0xe3ded2, T.kerb);
    m.base()
      .ink(k === 'learner' ? 0x46aeb4 : 0x1793a4, T.water)
      .panel(k === 'learner' ? 0 : l, w);
    m.poly(P.map(([u, v]) => [u, Y, -v]).reverse(), [[-l, w], [l, w], [l, -w], [-l, -w]].reverse()); // prettier-ignore
  }
  // ---- the lawns to the south-east and east with their pitches ----
  lay([[40.4, -31.6], [40, -55], [44, -62.6], [105.6, -88.3], [107.2, -85], [91.6, -78.2], [98.4, -64], [113, -68.4], [139, -20.8], [84, 2], [83.6, -31.4]], 0xf2f6e4, T.lawn); // prettier-ignore
  const play = (P) => {
    const l = Math.hypot(P[1][0] - P[0][0], P[1][1] - P[0][1]) / 2,
      w = Math.hypot(P[2][0] - P[1][0], P[2][1] - P[1][1]) / 2;
    m.base()
      .ink(0xffffff, T.play)
      .panel(l - 0.8, w - 0.8);
    m.poly(P.map(([u, v]) => [u, Y, -v]), [[-l, -w], [l, -w], [l, w], [-l, w]]); // prettier-ignore
  };
  play([
    [42.6, -58],
    [75.9, -57.7],
    [75.8, -33.9],
    [42.5, -34.2],
  ]);
  play([
    [111.7, -66.6],
    [131.7, -23.5],
    [97, -7.6],
    [77, -50.7],
  ]);
  // ---- the drives ----
  const drives = [[LOOP, true, 3], [DROP, false, 3.6], [IN, false, 2.6], [OUT, false, 2.6], [[[109.1, 104.6], [108.8, 134]], false, 3], [[[105, 5], [108.6, 14.4], [109.1, 30.8]], false, 2.8], [SERVICE, false, 2.4]]; // prettier-ignore
  for (const [P, c, h] of drives) {
    m.ink(0xc6c2b8, T.kerb).panel(0, 0);
    strip(m, c ? P : smooth(P, false), -h - 0.28, h + 0.28, c);
  }
  for (const [P, c, h] of drives) {
    m.ink(0x8a867e, T.drive).panel(h, 0);
    strip(m, c ? P : smooth(P, false), -h, h, c);
  }
  m.base().ink(0xffffff, T.play).panel(0, 0);
  const F = [[114, 27], [143.6, 27], [144.2, 112.4], [114.4, 112.8]]; // prettier-ignore
  m.poly(F.map(([u, v]) => [u, Y, -v]), [[-15, -43], [15, -43], [15, 43], [-15, 43]].map(([a, b]) => [b, a])); // prettier-ignore
  return m;
}
