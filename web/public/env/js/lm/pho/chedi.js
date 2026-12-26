// The spires and the small things in stone and porcelain. Each model is drawn round the origin, foot at height 0.
import { Q, SQUARE, eight, folded, lerp, notched } from './mesh.js';
// The body of a great chedi from the foot up, in courses: [glaze, size of its flowers, colour of the edging, [[radius, height], ...]].
// Heights and radii were read off the two slanted photographs: three broad tiers up to 9.6 m, a short bell, its throne at 15 m, and more than half
// of the whole height in the spire. o: glaze (main), second (every other tier), light (cornices), line (thin courses), edge (see china in shade.js)
function courses(o, fine) {
  const L = [];
  for (const [r, a, b, k, i, on] of [[7.75, 1.7, 4.75, 1.0, 0, 6.4], [6.55, 4.75, 7.45, 0.92, 1, 5.3], [5.45, 7.45, 9.7, 0.82, 2, 4.5]]) {
    const h = b - a,
      q = (out, up) => [r - k * out, a + h * up],
      body = i === 1 ? o.second : o.glaze;
    if (fine)
      L.push(
        [o.light, 0.2, 0, [q(0, 0), q(0, 0.06), q(0.1, 0.08)]],
        [body, 0.34, o.edge, [q(0.1, 0.08), q(0.42, 0.2), q(0.66, 0.26)]],
        [o.line, 0.16, 0, [q(0.66, 0.26), q(0.6, 0.29), q(0.82, 0.32)]],
        [body, 0.6 - i * 0.08, o.edge, [q(0.82, 0.32), q(0.98, 0.42), q(0.98, 0.58), q(0.84, 0.68)]],
        [o.line, 0.16, 0, [q(0.84, 0.68), q(0.64, 0.71), q(0.68, 0.74)]],
        [body, 0.3, o.edge, [q(0.68, 0.74), q(0.5, 0.79), q(0.24, 0.9)]],
        [o.light, 0.2, 0, [q(0.24, 0.9), q(0.2, 0.955), q(0.4, 0.97), [on, b + 0.02]]],
      );
    else L.push([o.light, 0.2, 0, [q(0, 0), q(0.05, 0.13)]], [body, 0.5, o.edge, [q(0.05, 0.13), q(0.9, 0.36), q(0.9, 0.62), q(0.24, 0.84)]], [o.light, 0.2, 0, [q(0.24, 0.84), q(0.3, 0.95), [on, b]]]); // prettier-ignore
  } // prettier-ignore
  // lotus collar under the bell
  if (fine) L.push([o.line, 0.2, 0, [[4.62, 9.7], [4.78, 9.86], [4.42, 9.98]]], [o.glaze, 0.3, o.edge, [[4.42, 9.98], [4.36, 10.16], [4.6, 10.4]]], [o.light, 0.24, 0, [[4.6, 10.4], [4.62, 10.56], [4.2, 10.7]]]); // prettier-ignore
  else L.push([o.light, 0.24, 0, [[4.62, 9.7], [4.6, 10.45], [4.15, 10.7]]]); // prettier-ignore
  const bell = [],
    n = fine ? 7 : 3;
  for (let i = 0; i <= n; i++) {
    const t = i / n;
    bell.push([4.12 - 1.95 * Math.pow(t, 0.7) - 0.34 * Math.sin(Math.PI * t) * (1 - t), 10.7 + 4.1 * t]);
  }
  L.push([o.glaze, 0.46, o.edge, bell]);
  return L;
}
const FINE = notched([0.09, 0.125, 0.15, 0.125, 0.09]);
// One of the four great chedis, 42 m to the tip
export function great(g, o, fine) {
  const F = fine ? FINE : eight(0.45),
    O = eight(0.414),
    lit = (y) => Math.min(1, 0.34 + 0.72 * Math.exp(-Math.max(0, y - 1) / 11)),
    L = (P) => P.map(([r, y]) => [r, y, lit(y)]);
  g.push();
  // white terrace in the shape of an octagon
  g.ink(0xd9d2c2, Q.stone, 0.5).loft(fine ? [[9.25, 0], [9.25, 0.28], [9.05, 0.28]] : [[9.25, 0], [9.05, 0.3]], O); // prettier-ignore
  g.ink(0xf4f0e6, Q.white, 0.8).loft(fine ? [[9.05, 0.28], [9.05, 0.5], [8.92, 0.56], [8.92, 1.2], [9.04, 1.28], [9.12, 1.5], [8.7, 1.52], [8.7, 1.42]] : [[9.05, 0.3], [9.05, 1.5], [8.6, 1.5]], O); // prettier-ignore
  g.ink(0xcfc7b6, Q.stone, 0.7).loft([[8.7, 1.42], [7.95, 1.42], [7.95, 1.7], [5.5, 1.71]], O); // prettier-ignore
  for (const [c, p, e, P] of courses(o, fine)) g.ink(c, Q.china, 1, p, e).loft(L(P), F);
  // throne above the bell
  const S = fine ? notched([0.14, 0.17, 0.14]) : eight(0.5);
  g.ink(o.light, Q.china, 1, 0.2, 0).loft(L([[2.1, 14.8], [2.42, 14.92], [2.42, 15.05], [2.0, 15.2]]), S); // prettier-ignore
  g.ink(o.second, Q.china, 1, 0.34, o.edge).loft(L([[2.0, 15.2], [1.72, 15.36], [1.72, 16.0], [1.95, 16.14]]), S); // prettier-ignore
  g.ink(o.light, Q.china, 1, 0.2, 0).loft(L([[1.95, 16.14], [2.32, 16.3], [2.32, 16.46], [1.75, 16.62]]), S); // prettier-ignore
  // rising clusters of lotus, each smaller than the last
  const m = fine ? 17 : 6,
    at = (t) => 16.6 + 15.6 * (1 - Math.pow(1 - t, 1.22)),
    A = [],
    B = [];
  for (let i = 0; i < m; i++) {
    const t = i / m,
      y = at(t),
      h = at((i + 1) / m) - y,
      r = 1.62 * Math.pow(1 - t, 1.12) + 0.3;
    if (fine) {
      A.push([[r * 0.7, y - h * 0.06], [r, y + h * 0.26], [r * 0.99, y + h * 0.5]]); // prettier-ignore
      B.push([[r * 0.99, y + h * 0.5], [r * 0.7, y + h * 0.72], [r * 0.66, y + h]]); // prettier-ignore
    } else A.push([[r * 0.95, y + h * 0.25], [r * 0.7, y + h * 1.25]]); // prettier-ignore
  }
  const K = fine ? folded(1, 0.27) : 8;
  g.ink(o.glaze, Q.china, 1, 0.24, o.edge);
  for (const P of A) g.loft(L(P), K);
  g.ink(o.second, Q.china, 1, 0.2, o.edge);
  for (const P of B) g.loft(L(P), K);
  g.ink(o.light, Q.china, 0.6, 0.16, 0).loft(L([[0.24, 32.1], [0.4, 32.3], [0.4, 32.5], [0.3, 32.65]]), fine ? 10 : 6); // prettier-ignore
  g.ink(o.glaze, Q.china, 0.5, 0.16, o.edge).loft(L([[0.31, 32.6], [0.23, 37.0]]), fine ? 10 : 6); // prettier-ignore
  g.ink(o.light, Q.china, 0.6, 0.16, 0).loft(L([[0.23, 37.0], [0.38, 37.2], [0.4, 37.45], [0.24, 37.75], [0.13, 39.6]]), fine ? 10 : 6); // prettier-ignore
  g.ink(0xffffff, Q.gold, 0.6).loft([[0.13, 39.5], [0.24, 39.75], [0.15, 40.05], [0.05, 41.2], [0, 42]], 6); // prettier-ignore
  return g.pop();
}
// a small chedi, 2.6 m square and 7.4 m tall; parts drawn pure white take the glaze of the copy
export function small(g, fine) {
  const F = fine ? folded(2, 0.17) : eight(0.62),
    q = 0;
  if (!fine) {
    g.ink(0xe9e3d3, Q.stone, 0.5).loft([[1.36, 0], [1.3, 0.6]], SQUARE); // prettier-ignore
    g.ink(0xffffff, Q.china, 0.75, 0.2, q).loft([[1.2, 0.62], [0.98, 1.0], [0.98, 1.45], [1.12, 1.66], [0.84, 1.95], [0.92, 2.35], [0.68, 2.9], [0.42, 3.84], [0.48, 4.3]], F); // prettier-ignore
    g.loft([[0.3, 4.3], [0.1, 6.2], [0, 7.4]], 5); // prettier-ignore
    return g;
  }
  g.ink(0xe4dccb, Q.stone, 0.5).loft([[1.42, 0], [1.42, 0.22], [1.32, 0.22], [1.32, 0.62], [0, 0.63]], SQUARE); // prettier-ignore
  g.ink(0xffffff, Q.china, 0.75, 0.2, q);
  g.loft([[1.22, 0.62], [1.22, 0.78], [1.1, 0.84], [0.98, 1.0], [0.98, 1.42], [1.12, 1.56], [1.12, 1.68], [0.96, 1.72]], F); // prettier-ignore
  g.loft([[1.0, 1.72], [1.0, 1.82], [0.84, 1.94], [0.84, 2.18], [0.96, 2.3], [0.8, 2.38]], F); // prettier-ignore
  g.loft([[0.8, 2.38], [0.88, 2.52], [0.74, 2.62], [0.66, 2.9], [0.52, 3.42], [0.4, 3.86]], F); // prettier-ignore
  g.loft([[0.42, 3.86], [0.5, 3.94], [0.36, 4.02], [0.36, 4.2], [0.48, 4.32], [0.34, 4.4]], SQUARE); // prettier-ignore
  const R = [];
  for (let i = 0; i < 6; i++) {
    const r = 0.36 * (1 - i / 7),
      y = 4.4 + i * 0.24;
    R.push([r * 0.72, y], [r, y + 0.1]);
  }
  g.loft(R, 8).loft([[0.075, 5.84], [0.05, 6.5], [0.1, 6.58], [0.04, 6.7]], 6); // prettier-ignore
  g.ink(0xffffff, Q.gold, 0.6).loft([[0.045, 6.7], [0, 7.4]], 5); // prettier-ignore
  return g;
}
// the same and a gate, for the far distance
export const smallest = (g, c) => g.ink(c, Q.china, 0.75, 0.2, 0).loft([[1.32, 0], [1.0, 1.0], [0.95, 2.1], [0.36, 4], [0, 7.4]], SQUARE); // prettier-ignore
export const farGate = (g) => g.ink(0xf3eee2, Q.white, 0.7).box(0, 0, 0, 5, 3.9, 3.6).ink(0xd3e0cf, Q.china, 0.85, 0.34, 0.45).loft([[2.3, 3.9], [1.8, 6], [0.7, 8.1], [0, 11]], 5); // prettier-ignore
// five chedis on one base in the shape of a cross
export function five(g, x, y, a) {
  g.push().at(x, y, a);
  const arm = (w, y0, y1, l) => {
    g.box(0, y0, 0, l * 2, y1 - y0, w * 2);
    g.box(0, y0, 0, w * 2, y1 - y0 + 0.004, l * 2);
  };
  g.ink(0xe2dac8, Q.stone, 0.5);
  arm(2.55, 0, 0.5, 8.0);
  g.ink(0xf0ebde, Q.white, 0.6);
  arm(2.35, 0.5, 1.35, 7.8);
  g.ink(0xefeadd, Q.china, 0.7, 0.3, 0.45);
  arm(2.5, 1.35, 1.6, 7.95);
  g.pop();
}
// where its chedis stand: rows for the copies
export const places = (x, y, a, glaze) => [
  [x, y, 1.6, a, 1.62, glaze],
  ...[0, 1, 2, 3].map((k) => [
    x + Math.cos(a + (k * Math.PI) / 2) * 5.4,
    y + Math.sin(a + (k * Math.PI) / 2) * 5.4,
    1.6,
    a,
    1.05,
    glaze,
  ]),
];
// gate with a crown of porcelain; the way through runs along z, the wall along x
export function gate(g, fine) {
  const D = 2.0;
  g.ink(0xf3eee2, Q.white, 0.7);
  if (fine) {
    // piers and an arch of blocks between them
    for (const s of [1, -1]) {
      g.loft([[1, 0], [1, 0.5], [0.86, 0.6], [0.8, 0.8], [0.8, 3.3], [0.92, 3.45], [0.92, 3.7]].map(([r, h]) => [r * 1.05, h]), [[0.75, 1.9], [-0.75, 1.9], [-0.75, -1.9], [0.75, -1.9]], s * 1.75, 0, 0); // prettier-ignore
      g.ink(0xffffff, Q.china, 0.8, 0.3, 0.45).box(s * 1.75, 0.95, 0, 1.0, 2.1, D * 1.72);
      g.ink(0xf3eee2, Q.white, 0.7);
    }
    const n = 8;
    for (const s of [1, -1])
      for (let i = 0; i < n; i++) {
        const a = (i / n) * Math.PI,
          b = ((i + 1) / n) * Math.PI,
          p = (t) => [Math.cos(t) * 1.1, 2.3 + Math.sin(t) * 1.15];
        const [x0, y0] = p(a),
          [x1, y1] = p(b);
        g.quad([x1, y1, s * 1.62], [x0, y0, s * 1.62], [x0, 3.7, s * 1.62], [x1, 3.7, s * 1.62], { E: false });
        if (s > 0) g.quad([x0, y0, 1.62], [x1, y1, 1.62], [x1, y1, -1.62], [x0, y0, -1.62], { E: false });
      }
    // red leaves, open
    for (const s of [1, -1]) g.ink(0x8c1c14, Q.door, 0.5).box(s * 1.02, 0.08, 1.05, 0.09, 3.0, 1.15);
    g.ink(0xc9c0ae, Q.stone).box(0, 0, 0, 2.2, 0.12, 4.4);
  } else {
    g.box(0, 0, 0, 5, 3.7, 3.4);
    g.ink(0x7d7264, Q.inside, 0.35).quad([-1.05, 0, 1.75], [1.05, 0, 1.75], [1.05, 3.2, 1.75], [-1.05, 3.2, 1.75]);
    g.quad([1.05, 0, -1.75], [-1.05, 0, -1.75], [-1.05, 3.2, -1.75], [1.05, 3.2, -1.75]);
  }
  g.ink(0xf4efe4, Q.china, 0.85, 0.34, 0.45);
  const P = [
    [2.75, 3.7], [2.95, 3.95], [2.95, 4.2], [2.6, 4.35], [2.45, 4.8], [2.62, 5.05], [2.62, 5.25], [2.2, 5.4], [1.98, 5.9], [2.12, 6.1],
    [2.1, 6.25], [1.7, 6.4], [1.45, 6.95], [1.56, 7.15], [1.2, 7.3], [0.95, 7.85], [1.02, 8.0], [0.7, 8.15], [0.42, 8.9], [0.46, 9.05], [0.2, 9.2], [0.1, 10.2], [0, 11],
  ]; // prettier-ignore
  if (fine) g.loft(P, 20);
  else g.ink(0xd6e4d1, Q.china, 0.85, 0.34, 0.45).loft([[2.85, 3.7], [2.9, 4.25], [2.45, 4.75], [2.6, 5.25], [1.98, 5.85], [2.1, 6.25], [1.45, 6.9], [1.55, 7.15], [0.95, 7.85], [0.42, 8.9], [0, 11]], 8); // prettier-ignore
  if (fine)
    // little gables of glazed flowers over each face
    for (let k = 0; k < 4; k++) {
      g.push().turn((k * Math.PI) / 2);
      g.ink(0x2f7a52, Q.china, 0.9, 0.26, 0.3).tri([-1.3, 4.1, 2.98], [1.3, 4.1, 2.98], [0, 6.0, 2.62]);
      g.pop();
    }
  return g;
}
// door guardian of grey-green stone, brought as ballast in the junks; hat: 0 helmet with wings, 1 tall hat and stick
export function guard(g, hat, fine) {
  const S = 0xffffff;
  g.ink(S, Q.stone, 0.45, 1);
  if (!fine) {
    g.box(0, 0, 0, 1.2, 0.5, 1).loft([[0.44, 0.5], [0.4, 1.7], [0.5, 2.4], [0.14, 2.8], [0.2, 3.1], [0, 3.6]], 5); // prettier-ignore
    return hat ? g : g.tri([0.5, 0.5, 0.4], [0.62, 0.5, 0.4], [0.56, 3.6, 0.36]);
  }
  const ball = (x, y, z, r, h, n = 8) => g.loft([[0, -h], [r * 0.75, -h * 0.62], [r, 0], [r * 0.72, h * 0.66], [0, h]], n, x, y, z); // prettier-ignore
  g.box(0, 0, 0, 1.4, 0.3, 1.16).box(0, 0.3, 0, 1.2, 0.12, 0.98, 0.94);
  // boots under the skirt
  for (const s of [1, -1]) g.box(s * 0.2, 0.42, 0.14, 0.25, 0.17, 0.56, 0.86).loft([[0.15, 0.55], [0.17, 0.95]], 8, s * 0.2, 0, 0.02); // prettier-ignore
  // the body is broader than it is deep
  g.push().size(1, 1, 0.76);
  if (hat)
    g.loft([[0.4, 0.62], [0.47, 0.64], [0.42, 1.1], [0.36, 1.6], [0.34, 1.78], [0.4, 2.05], [0.43, 2.32], [0.38, 2.5], [0.2, 2.64], [0.13, 2.7], [0.13, 2.8]], 14); // prettier-ignore
  else {
    g.loft(
      [
        [0.42, 0.78],
        [0.53, 0.74],
        [0.5, 0.92],
        [0.46, 0.96],
        [0.42, 1.4],
        [0.36, 1.68],
      ],
      14,
    );
    g.loft([[0.36, 1.66], [0.43, 1.7], [0.43, 1.84], [0.37, 1.88], [0.44, 2.06], [0.48, 2.3], [0.42, 2.5], [0.24, 2.62], [0.24, 2.7], [0.13, 2.74], [0.13, 2.82]], 14); // prettier-ignore
  }
  g.pop();
  // front flap of the coat, buckle, collar
  const slab = (x, y, z0, z1, w, h) => g.quad([x - w, y, z0], [x + w, y, z0], [x + w * 0.8, y + h, z1], [x - w * 0.8, y + h, z1]).quad([x + w, y, z0], [x + w, y, z0 - 0.1], [x + w * 0.8, y + h, z1 - 0.1], [x + w * 0.8, y + h, z1]).quad([x - w, y, z0 - 0.1], [x - w, y, z0], [x - w * 0.8, y + h, z1], [x - w * 0.8, y + h, z1 - 0.1]); // prettier-ignore
  slab(0, 0.6, 0.45, 0.33, 0.15, 1.06);
  if (!hat) {
    for (const s of [1, -1]) slab(s * 0.27, 0.92, 0.38, 0.29, 0.1, 0.76);
    ball(0, 1.77, 0.32, 0.13, 0.12);
    ball(0, 2.2, 0.35, 0.15, 0.15);
  } else for (const y of [1.75, 1.98, 2.2, 2.4]) ball(0, y, 0.31, 0.035, 0.035, 5);
  // arms: one hand on the staff, the other at the belt; wide cuffs
  const arm = (P, Q) => {
    g.tube(P, 8);
    const [x, y, z] = P[P.length - 1];
    ball(x + Q[0], y + Q[1], z + Q[2], 0.085, 0.09, 7);
  };
  arm([[0.36, 2.44, 0, 0.13], [0.56, 2.18, 0, 0.15], [0.62, 1.96, 0.08, 0.13], [0.57, 1.86, 0.24, 0.15], [0.55, 1.84, 0.32, 0.16], [0.55, 1.84, 0.33, 0.06]], [0, 0, 0.06]); // prettier-ignore
  arm([[-0.36, 2.44, 0, 0.13], [-0.58, 2.16, 0, 0.15], [-0.62, 1.94, 0.06, 0.13], [-0.42, 1.8, 0.27, 0.14], [-0.33, 1.79, 0.34, 0.15], [-0.32, 1.79, 0.34, 0.06]], [0.07, 0, 0.02]); // prettier-ignore
  if (!hat) for (const s of [1, -1]) g.loft([[0.24, -0.17], [0.23, -0.06], [0.18, 0.08], [0.07, 0.17], [0, 0.18]], 9, s * 0.45, 2.42, 0); // prettier-ignore
  // head: brow, nose, cheeks, ears, and a beard in three locks
  g.loft(
    [
      [0.07, 2.74],
      [0.16, 2.8],
      [0.2, 2.92],
      [0.205, 3.05],
      [0.19, 3.18],
      [0.1, 3.28],
      [0, 3.3],
    ],
    12,
    0,
    0,
    0.03,
  );
  g.tri([-0.045, 2.96, 0.22], [0.045, 2.96, 0.22], [0, 2.955, 0.295]).tri([0.045, 2.96, 0.22], [0, 3.08, 0.23], [0, 2.955, 0.295]).tri([0, 3.08, 0.23], [-0.045, 2.96, 0.22], [0, 2.955, 0.295]); // prettier-ignore
  for (const s of [1, -1]) {
    g.tube(
      [
        [s * 0.02, 3.075, 0.232, 0.018],
        [s * 0.09, 3.1, 0.215, 0.022],
        [s * 0.16, 3.07, 0.16, 0],
      ],
      4,
    );
    ball(s * 0.075, 3.03, 0.205, 0.03, 0.02, 6);
    ball(s * 0.1, 2.93, 0.165, 0.055, 0.05, 6);
    g.box(s * 0.212, 2.93, 0.03, 0.035, 0.17, 0.08);
    g.tube(
      [
        [s * 0.02, 2.93, 0.235, 0.022],
        [s * 0.1, 2.88, 0.22, 0.026],
        [s * 0.14, 2.74, 0.21, 0],
      ],
      4,
    );
  }
  for (const [x, l] of [[-0.07, 0.42], [0, 0.6], [0.07, 0.42]]) g.tube([[x * 0.8, 2.85, 0.19, 0.05], [x, 2.7, 0.29, 0.055], [x * 1.1, 2.82 - l * 0.7, 0.34, 0.04], [x * 0.7, 2.82 - l, 0.35, 0]], 5); // prettier-ignore
  if (hat) {
    g.loft([[0.2, 3.13], [0.37, 3.12], [0.38, 3.15], [0.21, 3.18], [0.215, 3.24], [0.2, 3.25], [0.225, 3.58], [0, 3.6]], 16, 0, 0, 0.02); // prettier-ignore
    g.tube([[0.55, 0.42, 0.42, 0.035], [0.55, 1.9, 0.4, 0.045], [0.55, 1.97, 0.4, 0.075], [0.55, 2.05, 0.4, 0]], 7); // prettier-ignore
  } else {
    // helmet with its rim, ear flaps in the shape of clouds, a knob and a plume
    g.loft([[0.21, 3.08], [0.255, 3.08], [0.265, 3.14], [0.225, 3.17], [0.2, 3.3], [0.12, 3.4], [0.05, 3.44], [0.075, 3.5], [0.03, 3.56], [0, 3.74]], 12, 0, 0, 0.02); // prettier-ignore
    for (const s of [1, -1]) g.loft([[0.05, -0.16], [0.13, -0.02], [0.12, 0.1], [0.05, 0.2], [0, 0.34]], [[0.28, 1], [-0.28, 1], [-0.28, -1], [0.28, -1]], s * 0.27, 3.1, -0.04); // prettier-ignore
    g.tri([-0.1, 3.16, 0.25], [0.1, 3.16, 0.25], [0, 3.42, 0.22]);
    // halberd
    g.tube([[0.56, 0.42, 0.42, 0.04], [0.56, 3.02, 0.38, 0.04]], 6).loft([[0.045, 2.92], [0.09, 2.98], [0.045, 3.06]], 6, 0.56, 0, 0.38); // prettier-ignore
    const O = [[0.52, 3.04], [0.6, 3.04], [0.74, 3.22], [0.72, 3.5], [0.58, 3.78], [0.62, 3.46], [0.54, 3.26]]; // prettier-ignore
    for (let i = 1; i + 1 < O.length; i++)
      for (const z of [0.36, 0.4]) g.tri([...O[0], z], [...O[i], z], [...O[i + 1], z], { E: false });
  }
  return g;
}
// Chinese stone pagoda, 4.4 m
export function pagoda(g, fine) {
  g.ink(0xffffff, Q.stone, 0.45, 1);
  if (!fine) {
    const P = [[0.72, 0], [0.6, 0.8]]; // prettier-ignore
    for (let i = 0; i < 5; i++) P.push([0.62 * 0.85 ** i, 1.2 + i * 0.53], [0.34 * 0.85 ** i, 1.32 + i * 0.53]);
    return g.loft([...P, [0, 4.4]], 5);
  }
  const HEX = Array.from({ length: 6 }, (_, i) => [Math.cos((i * Math.PI) / 3), Math.sin((i * Math.PI) / 3)]);
  g.loft([[0.78, 0], [0.78, 0.26], [0.6, 0.32], [0.6, 0.6], [0.7, 0.68], [0.7, 0.8], [0, 0.81]], HEX); // prettier-ignore
  let r = 0.4,
    y = 0.8;
  for (let i = 0; i < 5; i++) {
    const h = 0.62 - i * 0.055,
      ring = (k, q, up) => [r * k * HEX[q % 6][0], y + h * up, r * k * HEX[q % 6][1]],
      half = (k, q, up) => lerp(ring(k, q, up), ring(k, q + 1, up), 0.5);
    g.ink(0xffffff, Q.stone, 0.45, 1).loft([[r, y], [r, y + h * 0.62]], HEX); // prettier-ignore
    for (let q = 0; q < 6; q++) {
      // eave that sweeps up to its corners, above and below
      const [a, m, b] = [ring(1.85, q, 0.86), half(1.72, q, 0.68), ring(1.85, q + 1, 0.86)];
      for (const [u, v, s, t] of [
        [a, m, 0, 0.5],
        [m, b, 0.5, 1],
      ]) {
        const at = (k, up, w) => lerp(ring(k, q, up), ring(k, q + 1, up), w);
        g.quad(v, u, at(0.86, 1, s), at(0.86, 1, t), { E: false }).quad(u, v, at(1, 0.6, t), at(1, 0.6, s), { E: false });
      }
    }
    // a small arched door on every other side
    g.ink(0x2a2a28, Q.plain, 0.2);
    for (let q = i % 2; q < 6; q += 2) {
      const at = (w, up) => lerp(ring(1.02, q, up), ring(1.02, q + 1, up), w);
      g.quad(at(0.66, 0.08), at(0.34, 0.08), at(0.34, 0.4), at(0.66, 0.4), { E: false }).tri(at(0.66, 0.4), at(0.34, 0.4), at(0.5, 0.54), { E: false }); // prettier-ignore
    }
    y += h;
    r *= 0.85;
  }
  g.ink(0xffffff, Q.stone, 0.45, 1).loft([[r * 0.9, y], [r * 1.15, y + 0.12], [r * 0.4, y + 0.28], [r * 0.6, y + 0.42], [0, y + 0.8]], 6); // prettier-ignore
  return g;
}
// seated image on its pedestal, 1.75 m: legs folded, one hand in the lap, the other over the knee to touch the earth
export function image(g, fine) {
  if (!fine) {
    g.ink(0x7a1c16, Q.carved, 0.5)
      .loft(
        [
          [0.64, 0],
          [0.57, 0.4],
          [0.3, 0.41],
        ],
        SQUARE,
      )
      .ink(0xffffff, Q.buddha, 0.75);
    for (const s of [1, -1]) g.tube([[s * 0.16, 1.36, 0, 0], [s * 0.33, 1.22, 0, 0.1], [s * 0.42, 0.93, 0, 0.09], [s > 0 ? 0.42 : 0, 0.66, 0.28, 0.05]], 3); // prettier-ignore
    g.push().size(1, 1, 0.7).loft([[0.6, 0.4], [0.66, 0.52], [0.26, 0.68]], 7).loft([[0.26, 0.6], [0.225, 0.84], [0.33, 1.2], [0.09, 1.42]], 6).pop(); // prettier-ignore
    return g.loft(
      [
        [0.09, 1.4],
        [0.145, 1.6],
        [0.145, 1.76],
        [0.06, 1.93],
        [0, 2.2],
      ],
      6,
    );
  }
  const gold = () => g.ink(0xffffff, Q.buddha, 0.75);
  g.ink(0x7a1c16, Q.carved, 0.5).loft([[0.68, 0], [0.62, 0.14], [0.5, 0.15]], eight(0.6)); // prettier-ignore
  g.ink(0xffffff, Q.gold, 0.5, 0, 1).loft([[0.54, 0.14], [0.68, 0.27], [0.54, 0.28]], eight(0.6)).loft([[0.56, 0.36], [0.66, 0.42], [0, 0.421]], eight(0.6)); // prettier-ignore
  g.ink(0x5a1712, Q.plain, 0.4).loft([[0.56, 0.27], [0.56, 0.36]], eight(0.6)); // prettier-ignore
  g.push().move(0, 0.4, -0.04);
  gold();
  for (const s of [1, -1]) g.tube([[s * 0.1, 0.17, -0.06, 0.15], [s * 0.38, 0.15, 0.04, 0.155], [s * 0.6, 0.11, 0.2, 0.115], [s * 0.42, 0.09 + 0.05 * s, 0.32, 0.1], [-s * 0.05, 0.1 + 0.07 * s, 0.39, 0.075], [-s * 0.3, 0.12 + 0.08 * s, 0.35, 0.05], [-s * 0.36, 0.12 + 0.08 * s, 0.32, 0]], 6); // prettier-ignore
  g.push().size(1, 1, 0.66);
  g.loft([[0.31, 0.08], [0.28, 0.24], [0.225, 0.42], [0.27, 0.62], [0.325, 0.8], [0.32, 0.88], [0.23, 0.96], [0.12, 0.99], [0.1, 1.03], [0.098, 1.12]], 9).pop(); // prettier-ignore
  g.tube([[0.22, 0.91, 0, 0.004], [0.3, 0.89, 0, 0.075], [0.37, 0.82, 0, 0.09], [0.43, 0.58, -0.02, 0.075], [0.42, 0.44, 0.06, 0.07], [0.43, 0.27, 0.27, 0.05], [0.44, 0.22, 0.33, 0.05], [0.44, 0.06, 0.37, 0.018]], 5); // prettier-ignore
  g.tube([[-0.22, 0.91, 0, 0.004], [-0.3, 0.89, 0, 0.075], [-0.37, 0.82, 0, 0.09], [-0.44, 0.58, 0, 0.075], [-0.4, 0.44, 0.08, 0.07], [-0.14, 0.29, 0.29, 0.05], [0.02, 0.27, 0.32, 0.055], [0.16, 0.27, 0.3, 0.012]], 5); // prettier-ignore
  // folded robe over the left shoulder, and its edge across the chest
  g.quad([-0.23, 0.36, 0.17], [-0.1, 0.36, 0.17], [-0.12, 0.93, 0.13], [-0.24, 0.92, 0.12]).quad([-0.24, 0.92, -0.12], [-0.12, 0.93, -0.13], [-0.1, 0.36, -0.17], [-0.23, 0.36, -0.17]); // prettier-ignore
  g.tube([[-0.13, 0.94, 0.12, 0.012], [0.05, 0.76, 0.215, 0.016], [0.27, 0.58, 0.12, 0.012]], 4); // prettier-ignore
  // head: chin, cheeks, curls, the flame; long ears
  g.loft([[0.05, 1.07], [0.1, 1.11], [0.132, 1.2], [0.142, 1.3], [0.135, 1.36]], 9, 0, 0, 0.012); // prettier-ignore
  g.ink(0xffffff, Q.buddha, 0.6, 1).loft([[0.145, 1.35], [0.13, 1.42], [0.075, 1.48], [0.062, 1.53]], 9, 0, 0, 0); // prettier-ignore
  gold().loft([[0.045, 1.52], [0.05, 1.56], [0.02, 1.68], [0, 1.8]], 5); // prettier-ignore
  for (const s of [1, -1]) g.box(s * 0.146, 1.1, -0.01, 0.022, 0.22, 0.06, 0.8, { E: false }); // prettier-ignore
  g.tri([-0.028, 1.2, 0.142], [0.028, 1.2, 0.142], [0, 1.205, 0.185]).tri([0.028, 1.2, 0.142], [0, 1.29, 0.148], [0, 1.205, 0.185]).tri([0, 1.29, 0.148], [-0.028, 1.2, 0.142], [0, 1.205, 0.185]); // prettier-ignore
  g.ink(0x2a180c, Q.plain, 0.3);
  for (const s of [1, -1]) g.quad([s * 0.055 - 0.032, 1.262, 0.149], [s * 0.055 + 0.032, 1.262, 0.145], [s * 0.055 + 0.03, 1.27, 0.147], [s * 0.055 - 0.03, 1.27, 0.151], { E: false }); // prettier-ignore
  g.quad([-0.036, 1.165, 0.135], [0.036, 1.165, 0.135], [0.036, 1.172, 0.137], [-0.036, 1.172, 0.137], { E: false }); // prettier-ignore
  return g.pop();
}
// tree clipped into cushions, in a stone ring
export function topiary(g, fine) {
  if (fine) g.ink(0xcfc7b6, Q.stone, 0.3).loft([[0.75, 0], [0.75, 0.42], [0.62, 0.42], [0.62, 0.3], [0, 0.3]], 8); // prettier-ignore
  else g.ink(0xcfc7b6, Q.stone, 0.3).loft([[0.75, 0], [0.7, 0.4]], 5); // prettier-ignore
  g.ink(0x5d4a38, Q.wood, 0.3);
  if (!fine) g.tube([[0, 0.3, 0, 0.13], [-0.05, 1.7, -0.08, 0.08], [0.05, 3.1, 0, 0.03]], 3); // prettier-ignore
  else g.tube([[0, 0.3, 0, 0.13], [0.18, 1.0, 0.05, 0.1], [-0.05, 1.7, -0.08, 0.08], [0.1, 2.5, 0.02, 0.05], [0.05, 3.1, 0, 0.03]], 5); // prettier-ignore
  const B = [[0.9, 1.35, 0.25, 0.46], [-0.85, 1.75, -0.2, 0.44], [0.2, 1.95, 0.85, 0.4], [-0.1, 2.2, -0.85, 0.38], [0.75, 2.45, -0.2, 0.36], [-0.55, 2.7, 0.3, 0.36], [0.08, 3.25, 0, 0.5]]; // prettier-ignore
  for (const [x, y, z, r] of B) {
    if (!fine) {
      g.ink(0x39592a, Q.leaf, 0.35).loft(
        [
          [0, y - 0.6 * r],
          [r, y],
          [0, y + 0.75 * r],
        ],
        5,
        x,
        0,
        z,
      );
      continue;
    }
    if (Math.hypot(x, z) > 0.2) g.ink(0x5d4a38, Q.wood, 0.3).tube([[0.04, y - 0.45, 0, 0.045], [x * 0.6, y - 0.3, z * 0.6, 0.04], [x, y - 0.1, z, 0.03]], 4); // prettier-ignore
    // cushions clipped flat below and domed above, each a little askew
    g.ink(0x3d5f2c, Q.leaf, 0.35).loft([[0, -0.32], [0.95, -0.34], [1.18, 0], [0.86, 0.44], [0, 0.68]].map(([u, v]) => [u * r, v * r * 1.15]), 10, x, y, z); // prettier-ignore
  }
  return g;
}
// glazed jar with a bush
export function pot(g) {
  g.ink(0xffffff, Q.china, 0.35, 0.22, 0).loft([[0.3, 0], [0.36, 0.1], [0.5, 0.42], [0.46, 0.66], [0.53, 0.74], [0.46, 0.74], [0.42, 0.66], [0, 0.66]], 10); // prettier-ignore
  g.ink(0x44682f, Q.leaf, 0.3).loft([[0, 0.6], [0.36, 0.78], [0.5, 1.05], [0.46, 1.35], [0.26, 1.58], [0, 1.66]], 9); // prettier-ignore
  return g;
}
// garden lamp: iron post with a white globe
export function lamp(g, fine) {
  if (!fine) {
    g.ink(0x2c3a30, Q.wood, 0.2).loft([[0.12, 0], [0.05, 0.6], [0.06, 2.95]], 3); // prettier-ignore
    return g.ink(0xfff0d4, Q.lamp).loft([[0, 2.95], [0.27, 3.22], [0, 3.6]], 5); // prettier-ignore
  }
  g.ink(0x2c3a30, Q.wood, 0.2).loft([[0.17, 0], [0.17, 0.25], [0.09, 0.4], [0.055, 0.6], [0.045, 2.7], [0.13, 2.85], [0.05, 2.95]], 7); // prettier-ignore
  g.ink(0xfff0d4, Q.lamp).loft([[0.08, 2.95], [0.21, 3.08], [0.25, 3.25], [0.2, 3.43], [0, 3.52]], 9); // prettier-ignore
  g.ink(0x2c3a30, Q.wood).loft([[0.1, 3.5], [0.03, 3.6], [0, 3.8]], 5); // prettier-ignore
  return g;
}
