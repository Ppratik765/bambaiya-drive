// Paving, lawns, courtyard walls, the promenade with its parapet, the landing stages, lamps and trees.
import { K } from './skin.js';
import { off } from './prang.js';
import { LANDINGS, roof } from './halls.js';
const { PI, hypot, atan2, round, max, abs } = Math;
const LIME = 0xe9e5da,
  WARM = 0xddd7c8;
// measured on the plan in metres from a point 3.2 m west and 1.6 m south of the prang, u along the axis, v to the north
const R = (u, v) => [u - 3.2, 1.6 - v];
const P = (L) => L.map((q) => R(...q));
export const RIVER = [[63.6, 122], [66, 110], [66.6, 95.4], [73, 89], [77, 78], [80.3, 66], [79.6, 50.5], [83.5, 42], [90, 28], [95, 14], [98.5, 0], [101, -15], [103, -24], [105.6, -32]]; // prettier-ignore
const SITE = [[-95, 122], ...RIVER, [72, -36.4], [43, -38], [-37, -40], [-37, 12], [-81, 27], [-95, 45]]; // prettier-ignore
const COURT = [[-35, 39.4], [42.6, 39.4], [42.6, -36.6], [-33.8, -37.6]]; // prettier-ignore
const LAWNS = [
  [[24, 64.2], [55.4, 64.2], [55.4, 79.6], [24, 79.6]],
  [[24, 43.6], [55.4, 43.6], [55.4, 61.4], [24, 61.4]],
  [[57.6, 65], [69.4, 65], [69.4, 80.6], [57.6, 80.6]],
  [[45.6, 20.6], [68.6, 20.6], [68.6, 40], [45.6, 40]],
  [[-1, 104], [46, 104], [46, 120.4], [-1, 120.4]],
  [[3, 75], [21.6, 75], [21.6, 90], [8, 90], [3, 85]],
  [[24, 81.4], [46.5, 81.4], [46.5, 89.6], [24, 89.6]],
  [[73, 12], [84, 12], [82, 24], [78, 38], [73, 38]],
  [[75, -5], [85, -5], [84, 8.5], [75, 8.5]],
  [[75, -31], [91, -31], [90.6, -18.4], [75, -18.4]],
  [[-34, 41.6], [21, 41.6], [21, 56], [11.4, 56], [11.4, 51], [-34, 51]],
]; // prettier-ignore
// clipped hedges: along which lawns
const HEDGED = [0, 1, 2, 3, 4, 6, 8, 9];
const signed = (Q) =>
  Q.reduce((a, p, i) => ((p = Q[i]), a + p[0] * Q[(i + 1) % Q.length][1] - Q[(i + 1) % Q.length][0] * p[1]), 0);
const ccw = (Q) => (signed(Q) > 0 ? [...Q].reverse() : Q); // counter-clockwise seen from above with z down the page
// level surfaces, drawn with an offset over the city's ground
export function ground(b, near) {
  b.foot(-1e3);
  b.ink(0x928b7f, K.slabs, 0.3).floor(ccw(P(SITE)), 0.05);
  b.ink(0x645f57, K.slabs, 0.3).floor(ccw(P(COURT)), 0.08);
  // the yard of the cloister, dark round a pale terrace
  b.ink(0x6f6a61, K.slabs, 0.3).floor(ccw(P([[-90, 76], [-28, 76], [-28, 121], [-90, 121]])), 0.08); // prettier-ignore
  b.ink(0xb3ac9d, K.slabs, 0.1).floor(ccw(P([[-83, 83], [-37.5, 83], [-37.5, 111.5], [-83, 111.5]])), 0.12); // prettier-ignore
  // avenue from the landing to the crowned gate, and the promenade
  b.ink(0xa88d78, K.slabs, 0.6).floor(
    ccw(
      P([
        [2, 91.4],
        [66, 91.4],
        [66.4, 102.6],
        [2, 102.6],
      ]),
    ),
    0.08,
  );
  b.ink(0xaea594, K.slabs, 0.9).floor(ccw(P([[56, 121], ...RIVER.slice(0, -1), [102, -30], [90, -30], [84, 4], [84.6, 12], [82.6, 25], [78.6, 39], [70, 48], [70.4, 81.6], [56.5, 81.6]])), 0.1); // prettier-ignore
  b.ink(0x9a9184, K.slabs, 0.6).floor(
    ccw(
      P([
        [69.4, -34],
        [72.4, -34],
        [72.4, 46],
        [69.4, 46],
      ]),
    ),
    0.12,
  );
  for (const L of LAWNS) {
    const Q = ccw(P(L));
    b.ink(0x5f7a35, K.lawn, 0.3).floor(Q, 0.16);
    if (near) curb(b, Q, 0.2, 0.22);
  }
}
const curb = (b, Q, w, h) => {
  b.ink(WARM, K.stone);
  Q.forEach((p, i) => {
    const q = Q[(i + 1) % Q.length],
      a = off(Q, i, w),
      c = off(Q, (i + 1) % Q.length, w);
    b.quad([a[0], 0, a[1]], [c[0], 0, c[1]], [c[0], h, c[1]], [a[0], h, a[1]]);
    b.quad([a[0], h, a[1]], [c[0], h, c[1]], [q[0], h, q[1]], [p[0], h, p[1]]);
  });
};
// box along a line on the ground
const along = (b, p, q, w, y, h, no = '') => {
  const l = hypot(q[0] - p[0], q[1] - p[1]);
  b.push()
    .move((p[0] + q[0]) / 2, 0, (p[1] + q[1]) / 2)
    .turn(-atan2(q[1] - p[1], q[0] - p[0]));
  b.box(0, y, 0, l, h, w, 1, no);
  b.pop();
};
const divide = (p, q, s) => {
  const n = max(1, round(hypot(q[0] - p[0], q[1] - p[1]) / s)),
    o = [];
  for (let i = 0; i <= n; i++) o.push([p[0] + ((q[0] - p[0]) * i) / n, p[1] + ((q[1] - p[1]) * i) / n]);
  return o;
};
// post with a cap and a lotus bud
const post = (b, [x, z], w, h, bud = true) => {
  b.ink(LIME, K.lime).box(x, 0, z, w, h, w, 1, 'Y');
  b.box(x, h - 0.02, z, w * 1.3, 0.12, w * 1.3);
  if (bud) b.rev([[w * 0.36, h + 0.1], [w * 0.5, h + 0.3], [0.001, h + 0.8]], 5, x, 0, z); // prettier-ignore
};
// white wall with iron railings between posts
function railed(b, line, near) {
  for (let i = 0; i < line.length - 1; i++) {
    const [p, q] = [line[i], line[i + 1]];
    if (!near) {
      b.foot(-0.3).ink(LIME, K.lime);
      along(b, p, q, 0.4, 0, 1.9);
      continue;
    }
    b.foot(-0.3).ink(LIME, K.lime);
    along(b, p, q, 0.42, 0, 0.75, '');
    b.ink(WARM, K.lime);
    along(b, p, q, 0.52, 0.72, 0.12);
    b.ink(0x25211d, K.bars).quad([p[0], 0.84, p[1]], [q[0], 0.84, q[1]], [q[0], 2.1, q[1]], [p[0], 2.1, p[1]]);
    for (const t of divide(p, q, 2.7)) post(b, t, 0.42, 2.25);
  }
}
const solid = (b, line, h, near) => {
  for (let i = 0; i < line.length - 1; i++) {
    b.foot(-1e3).ink(LIME, K.lime);
    along(b, line[i], line[i + 1], 0.36, 0, h);
    if (near) {
      b.ink(0xa8542f, K.china);
      along(b, line[i], line[i + 1], 0.62, h, 0.16);
      for (const t of divide(line[i], line[i + 1], 5)) post(b, t, 0.5, h + 0.25, false);
    }
  }
};
// quay, parapet of pierced panels, a break at every landing stage
const STAGES = [
  { at: [66.4, 97], out: [84, 97], size: [6, 21], turn: 0.24, roof: 0x2f6a4c, rim: 0 },
  { at: [80, 50.6], out: [85, 50.6], size: [2.6, 14], turn: 0.18 },
  { at: [97.8, 3], out: [107, 3.6], size: [6, 15], turn: 0.3, roof: 0xb7481f, rim: 0 },
  { at: [101.6, -18.4], out: [111, -17.6], size: [7, 17], turn: 0.12, roof: 0x2f6a4c, rim: 0 },
]; // prettier-ignore
function quay(b, near) {
  const Q = P(RIVER);
  b.foot(-1e3);
  for (let i = 0; i < Q.length - 1; i++) {
    const p = Q[i],
      q = Q[i + 1];
    b.ink(0x9b9484, K.stone).quad(
      [q[0], -3.2, q[1]],
      [p[0], -3.2, p[1]],
      [p[0], 0.12, p[1]],
      [q[0], 0.12, q[1]],
      [0.6, 0.6, 1, 1],
    );
    const l = hypot(q[0] - p[0], q[1] - p[1]),
      dx = (q[0] - p[0]) / l,
      dz = (q[1] - p[1]) / l;
    // breaks in the parapet
    const cuts = STAGES.map((s) => R(...s.at))
      .map((c) => [(c[0] - p[0]) * dx + (c[1] - p[1]) * dz, abs((c[0] - p[0]) * dz - (c[1] - p[1]) * dx)])
      .filter(([t, d]) => d < 3 && t > -1.5 && t < l + 1.5)
      .map(([t]) => [t - 1.5, t + 1.5]);
    let from = 0;
    const T = [...cuts, [l, l]].map(([a, e]) => ((a = [from, a]), (from = e), a)).filter(([a, e]) => e - a > 0.4);
    for (const [a, e] of T) {
      const A = [p[0] + dx * a, p[1] + dz * a],
        E = [p[0] + dx * e, p[1] + dz * e];
      b.ink(LIME, near ? K.pierced : K.lime, 0.4);
      along(b, A, E, 0.24, 0.1, 0.86);
      b.ink(WARM, K.lime);
      if (near) along(b, A, E, 0.36, 0.94, 0.12);
      if (near) for (const t of divide(A, E, 3.4)) post(b, t, 0.36, 1.12, true);
    }
  }
}
// gangway down to a floating stage
function stage(b, s, near) {
  const A = R(...s.at),
    B = R(...s.out),
    [w, l] = s.size,
    W = -1.6,
    d = W + 0.7,
    ax = B[0] - A[0],
    az = B[1] - A[1],
    L = hypot(ax, az);
  b.foot(-1e3);
  b.push().move(A[0], 0, A[1]).turn(-atan2(az, ax));
  const Y = (x) => 0.14 + ((d - 0.14) * x) / L;
  b.ink(0x7b8285, K.metal).quad([0, Y(0), 1.1], [L, Y(L), 1.1], [L, Y(L), -1.1], [0, Y(0), -1.1]);
  for (const s_ of [1, -1]) {
    b.quad([0, Y(0) - 0.25, s_ * 1.1], [L, Y(L) - 0.25, s_ * 1.1], [L, Y(L), s_ * 1.1], [0, Y(0), s_ * 1.1]);
    if (near) {
      for (let i = 0; i <= round(L / 1.6); i++) {
        const x = (L * i) / round(L / 1.6);
        b.box(x, Y(x), s_ * 1.08, 0.06, 1.05, 0.06, 1, 'Y');
      }
      for (const h of [0.55, 1.05]) b.limb([0, Y(0) + h, s_ * 1.08], [L, Y(L) + h, s_ * 1.08], 0.035, 0.035, 4);
    }
  }
  b.pop();
  b.push()
    .move(B[0] + w * 0.42, 0, B[1])
    .turn(s.turn);
  b.ink(0x44525a, K.metal).box(0, W - 0.6, 0, w, 1.18, l);
  b.ink(0x8c8577, K.wood).box(0, d - 0.12, 0, w + 0.2, 0.14, l + 0.2);
  if (near) {
    // tyres and mooring piles on the river side
    b.ink(0x17181a, K.paint);
    for (let i = 0; i < round(l / 1.7); i++) b.push().move(w / 2 + 0.16, W + 0.25, -l / 2 + 1 + i * 1.7).roll(PI / 2).rev([[0.2, -0.1], [0.42, -0.08], [0.42, 0.08], [0.2, 0.1]], 7).pop(); // prettier-ignore
    for (const z of [1, -1]) for (const x of [1, -1]) b.ink(0x4a4034, K.wood).limb([x * w * 0.5, W - 2, z * l * 0.52], [x * w * 0.5, d + 2.6, z * l * 0.52], 0.17, 0.15, 7).ink(0xd9b13a, K.paint).limb([x * w * 0.5, d + 2.0, z * l * 0.52], [x * w * 0.5, d + 2.6, z * l * 0.52], 0.18, 0.18, 7); // prettier-ignore
  }
  if (s.roof) {
    const r = l * 0.4,
      h = d + 2.9;
    b.ink(0xd9d5c9, K.metal);
    for (let i = 0; i <= 4; i++) for (const x of [1, -1]) b.box(x * w * 0.38, d, -r + (2 * r * i) / 4, 0.13, 2.9, 0.13, 1, 'Y');
    if (near) {
      // tiled temple roof on slim posts
      b.push().turn(PI / 2);
      roof(b, { y: h, W: w * 0.58, H: 2.1, secs: [[r - 1.3, -0.35], [r + 0.7, 0]], n: 2, c: s.roof, rim: s.rim, f: 0.75 }, true); // prettier-ignore
      b.pop();
    } else
      for (const x of [1, -1])
        b.ink(s.roof, K.china).quad([x * w * 0.55, h, x * (r + 0.7)], [x * w * 0.55, h, -x * (r + 0.7)], [0, h + 2, -x * (r + 0.7)], [0, h + 2, x * (r + 0.7)]); // prettier-ignore
    if (near) {
      b.ink(0xffe2b4, K.glow);
      for (const z of [-0.6, 0, 0.6]) b.box(0, h + 0.1, z * r, 0.12, 0.08, 1.5);
      b.ink(0x8a5a34, K.wood);
      for (const z of [-0.55, 0, 0.55]) b.box(-w * 0.28, d, z * r, 0.45, 0.45, 2.2);
    }
  }
  b.pop();
}
// ---- everything that stands on the ground, in one go ----
export const LAMPS = [
  [8, 90.2], [22, 90.4], [36, 90.4], [50, 90.4], [8, 103.4], [22, 103.4], [36, 103.4], [48, 103.4], // the avenue
  [70.6, 84], [74.6, 73], [76.6, 60], [75.4, 48], [81, 38], [86.6, 26], [91.6, 13], [94.8, 0], [97.4, -14], [100, -27], [64, 118], // the river front
  [22.4, 62.8], [56.5, 62.8], [44, 41.6], [68.8, 42], [71, 0], [71, -20], [-34, 60], [-34, 74], [-20, 74], [-52, 73.6], [-80, 73.6], [-38, 54], [-20, 90], [-20, 108],
].map((q) => R(...q)); // prettier-ignore
export function lampPost(b) {
  b.ink(0x39453f, K.metal).rev([[0.2, 0], [0.2, 0.25], [0.09, 0.4], [0.06, 0.9], [0.05, 3.1], [0.1, 3.16], [0.05, 3.25]], 5); // prettier-ignore
  b.ink(0xffdfae, K.glow).rev([[0.09, 3.25], [0.19, 3.4], [0.21, 3.6], [0.12, 3.78]], 6); // prettier-ignore
  b.ink(0xb98a2e, K.gold).rev([[0.16, 3.76], [0.17, 3.8], [0.05, 3.9], [0.01, 4.1]], 5); // prettier-ignore
}
export function furnish(b, near) {
  quay(b, near);
  for (const s of STAGES) stage(b, s, near);
  // courtyard: north, east on both sides of the old halls, south, west
  const C = P;
  railed(b, C([[-35, 39.4], [2.4, 39.4]]), near); // prettier-ignore
  railed(b, C([[7.2, 39.4], [42.6, 39.4], [42.6, 17.6]]), near); // prettier-ignore
  railed(b, C([[42.9, -15.2], [43.2, -36.8], [-33.8, -37.6], [-34.2, -13]]), near); // prettier-ignore
  railed(b, C([[-34.8, 13.6], [-35, 39.4]]), near); // prettier-ignore
  solid(b, C([[-26, 122], [63, 122]]), 2.1, near); // prettier-ignore
  solid(b, C([[-94, 45], [-94, 122], [-91, 122]]), 2.1, near); // prettier-ignore
  solid(b, C([[44, -37.8], [71, -36.2]]), 2.1, near); // prettier-ignore
  solid(b, C([[76, -35.6], [105, -32.2]]), 1.2, near); // prettier-ignore
  // long white awning on the west side of the courtyard
  const [x0, z0] = R(-31.8, 13.5),
    zl = 26;
  b.foot(-1e3).ink(0xe6e3da, K.cloth, 0.2);
  b.quad([x0 + 3.4, 3.1, z0 + zl], [x0 + 3.4, 3.1, z0], [x0, 4.3, z0], [x0, 4.3, z0 + zl]);
  b.quad([x0 - 3.4, 3.1, z0], [x0 - 3.4, 3.1, z0 + zl], [x0, 4.3, z0 + zl], [x0, 4.3, z0]);
  b.ink(0xb9b6ac, K.metal);
  for (let i = 0; i <= 5; i++) for (const s of [1, -1]) b.box(x0 + s * 3.2, 0, z0 + (zl * i) / 5, 0.1, 3.15, 0.1, 1, 'Y');
  // stalls under white canvas along the south side
  const [x1, z1] = R(57.5, -28);
  b.ink(0xe6e3da, K.cloth, 0.8);
  for (const s of [1, -1]) b.quad(...(s > 0 ? [[-12, 2.9, 3.6], [12, 2.9, 3.6], [12, 4, 0], [-12, 4, 0]] : [[12, 2.9, -3.6], [-12, 2.9, -3.6], [-12, 4, 0], [12, 4, 0]]).map((q) => [x1 + q[0], q[1], z1 + q[2] - q[0] * 0.045])); // prettier-ignore
  b.ink(0xb9b6ac, K.metal);
  for (let i = 0; i <= 6; i++)
    for (const s of [1, -1]) b.box(x1 - 12 + i * 4, 0, z1 + s * 3.4 + 0.54 - i * 0.18, 0.1, 2.95, 0.1, 1, 'Y');
  if (near) {
    // costumes for hire on their rails, tables with cloths
    const SILK = [0xa8274a, 0xd29a2a, 0x2c7488, 0x6d3a80, 0x2b8053, 0xd8c9ae, 0xc65f42, 0xd07f98, 0x35509a];
    for (let i = 0; i < 9; i++) {
      const X = x1 - 10.6 + (i % 5) * 5 + (i > 4 ? 2.4 : 0),
        Z = z1 + (i > 4 ? -1.7 : 1.5) + 0.54 - (i % 5) * 0.2;
      b.ink(0x8d9092, K.metal).limb([X - 1.1, 1.72, Z], [X + 1.1, 1.72, Z], 0.02, 0.02, 3).box(X - 1.1, 0, Z, 0.05, 1.74, 0.4, 0.4).box(X + 1.1, 0, Z, 0.05, 1.74, 0.4, 0.4); // prettier-ignore
      for (let k = 0; k < 9; k++) {
        const u = X - 0.96 + k * 0.24;
        b.ink(SILK[(i * 5 + k * 4 + (k >> 2)) % 9], K.cloth, 0.2).quad([u - 0.06, 0.42, Z + 0.26], [u + 0.05, 0.42, Z - 0.26], [u + 0.03, 1.68, Z - 0.14], [u - 0.03, 1.68, Z + 0.14]); // prettier-ignore
      }
    }
    for (let i = 0; i < 6; i++) {
      b.ink([0x8e2430, 0x2d5f7d, 0xe7e0cf][i % 3], K.cloth, 0.2).box(
        x0 + (i % 2 ? 1.2 : -1.2),
        0,
        z0 + 2.4 + i * 4.2,
        0.9,
        0.76,
        2.2,
      );
      b.ink(0xc9a24a, K.gold).rev([[0.12, 0.76], [0.2, 0.8], [0.05, 0.9], [0.07, 1.0], [0.01, 1.12]], 6, x0 + (i % 2 ? 1.2 : -1.2), 0, z0 + 2 + i * 4.2); // prettier-ignore
    }
  }
  // hedges, too low to be seen from the far shore
  if (!near) return;
  b.ink(0x46642b, K.hedge, 0.6);
  for (const i of HEDGED) {
    const Q = ccw(P(LAWNS[i]));
    Q.forEach((p, j) => {
      const a = off(Q, j, -0.7),
        c = off(Q, (j + 1) % Q.length, -0.7),
        l = hypot(c[0] - a[0], c[1] - a[1]);
      if (l < 9) return;
      // an opening in the middle of every long side
      const m = (t) => [a[0] + (c[0] - a[0]) * t, a[1] + (c[1] - a[1]) * t],
        g = 1.4 / l;
      along(b, m(0), m(0.5 - g), 0.7, 0.1, 0.62);
      along(b, m(0.5 + g), m(1), 0.7, 0.1, 0.62);
    });
  }
  // flower bed
  b.ink(0x4d6a2c, K.hedge, 0.9).box(...(([x, z]) => [x, 0.1, z])(R(35, 85.5)), 18, 0.4, 5);
}
// height in metres, kind
export const TREES = [
  [3, 116, 11, 'rain'], [12, 111, 13, 'fig'], [21, 116, 12, 'rain2'], [30, 113, 9, 'mango'], [38, 116, 7, 'frangipani'], [44, 109, 6, 'frangipani'],
  [6, 81, 10, 'fig'], [18, 81, 8, 'mango'], [14, 77, 10, 'tamarind'],
  [18, 66, 12, 'rain'], [27, 68, 8, 'mango'], [16, 55, 9, 'tamarind'], [36, 53, 11, 'rain2'], [30, 48, 6, 'frangipani'], [47, 56, 6, 'frangipani'], [61, 52, 8, 'mango'],
  [77, 33, 7, 'frangipani'], [76, 16, 10, 'fig'], [81, 15, 7, 'mango'], [77, 2, 7, 'tamarind'], [76, -12, 8, 'mango'], [80, -20, 6, 'frangipani'], [77, -27, 7, 'mango'],
  [60, 70, 4.5, 'frangipani'], [66, 76, 4.5, 'frangipani'], [61, 77, 4, 'frangipani'], [50, 36, 5, 'frangipani'], [64, 25, 5, 'frangipani'],
  [-20, 104, 8, 'frangipani'], [-20, 93, 7, 'frangipani'], [-16, 116, 9, 'mango'], [-24, 46, 7, 'mango'], [-8, 47, 8, 'tamarind'], [6, 46, 7, 'mango'], [-43, 50, 8, 'fig'], [-62, 50, 6, 'frangipani'], [-83, 52, 8, 'mango'],
  [60, -20, 5, 'frangipani'], [51, -18, 5, 'shrub'], [66, -10, 6, 'frangipani'], [64, 10, 5, 'frangipani'],
].map(([u, v, h, k]) => [...R(u, v), h, k]); // prettier-ignore
export { R };
