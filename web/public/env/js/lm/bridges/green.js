// Clipped trees in stone tubs and beds: round bays, and the cloud trees of Thai temple gardens.
import { S, stamp } from './mason.js';
import { limb } from './figures.js';
const puff = (b, x, y, z, r, n = 8) =>
  b.loft(
    [
      [0, -0.5],
      [0.72, -0.42],
      [1, -0.05],
      [0.86, 0.34],
      [0.45, 0.58],
      [0, 0.64],
    ].map(([p, h]) => [p * r, h * r]),
    n,
    { x, y, z, soft: 70 },
  );
let tree, cloud, ball;
export const bay = () =>
  (tree ??= stamp((b) => {
    b.ink(0xd6cfc0, S.chalk).box(0, 0, 0, 1, 0.75, 1, 1.12);
    b.ink(0x4d3b29, S.bronze).rod([0, 0.7, 0], [0, 1.7, 0], 0.06, 0.05, 5);
    b.ink(0x33521f, S.hedge).loft(
      [
        [0, 1.45],
        [0.62, 1.62],
        [0.92, 2.1],
        [0.9, 2.55],
        [0.58, 3],
        [0, 3.2],
      ],
      10,
      { soft: 60 },
    );
  }));
// a crooked stem whose every branch ends in a clipped cushion
export const cloudTree = () =>
  (cloud ??= stamp((b) => {
    const stem = [
      [0, 0, 0],
      [0.22, 0.7, 0.05],
      [-0.08, 1.4, 0.12],
      [0.12, 2.1, -0.04],
      [0, 2.75, 0],
    ];
    b.ink(0x5a4a36, S.concrete).tube(stem, (t) => 0.12 - 0.07 * t, 6);
    const tips = [
      [0.95, 1.15, 0.35, 0.46, 1],
      [-0.85, 1.55, 0.5, 0.42, 2],
      [0.1, 1.75, -0.95, 0.42, 2],
      [0.8, 2.15, -0.35, 0.38, 3],
      [-0.55, 2.4, -0.35, 0.36, 3],
      [0.25, 2.45, 0.6, 0.34, 3],
      [0, 2.95, 0, 0.42, 4],
    ];
    for (const [x, y, z, , k] of tips) if (k < 4) b.rod(stem[k], [x, y - 0.1, z], 0.045, 0.03, 4);
    b.ink(0x3d5a24, S.hedge);
    for (const [x, y, z, r] of tips) puff(b, x, y, z, r);
  }));
export const cushion = () => (ball ??= stamp((b) => puff(b.ink(0x4a6a2a, S.hedge), 0, 0.42, 0, 0.62, 9)));
// Young trees of a planted deck: two or three stems, and round the dark heart of every leafy mass a cloud of single leaf sprays
const rnd = (n) => Math.abs(Math.sin(n * 91.7 + 3.1) * 43758.5) % 1;
const heart = (b, x, y, z, r, n) =>
  limb(
    b,
    [
      [x, y - r * 0.5, z, r * 0.6, r * 0.6],
      [x, y, z, r * 0.8, r * 0.8],
      [x, y + r * 0.45, z, r * 0.6, r * 0.6],
    ],
    7,
    5,
    { round: 0.34, f: (a, t) => 1 + 0.2 * Math.sin(a * 3 + n * 5 + t * 7) },
  );
// n sprays of size k on a ball round x, y, z, lighter towards the top
const sprays = (b, x, y, z, r, n, k, inks, seed) => {
  for (let i = 0; i < n; i++) {
    const v = 1 - (1.72 * (i + 0.5)) / n,
      a = i * 2.39996 + seed,
      h = Math.sqrt(1 - v * v),
      out = r * (0.78 + 0.42 * rnd(i + seed * 7)),
      N = [Math.cos(a) * h, v, Math.sin(a) * h],
      c = [x + N[0] * out, y + N[1] * out * 0.8, z + N[2] * out],
      t = rnd(i * 3 + seed) * 6.28,
      // two directions across the way outwards, turned and tilted
      U = [-Math.sin(a) * Math.cos(t) + 0.3 * N[0], 0.5 * Math.sin(t) + 0.2, Math.cos(a) * Math.cos(t) + 0.3 * N[2]],
      W = [N[1] * U[2] - N[2] * U[1], N[2] * U[0] - N[0] * U[2] + 0.35, N[0] * U[1] - N[1] * U[0]],
      q = (u, w) => c.map((o, j) => o + (U[j] * u + W[j] * w) * k * (0.75 + 0.6 * rnd(i + 11)));
    b.ink(inks[Math.floor(rnd(i * 5 + seed) * inks.length)], S.hedge).shade(0.62 + 0.38 * (0.5 + 0.5 * v));
    b.quad(q(-1, 0), q(0.05, -0.42), q(1, 0.05), q(-0.05, 0.42), undefined, [N, N, N, N]);
  }
  b.shade();
};
const LEAF = [
  [0x6d9038, 0x5a7d2f, 0x86a546],
  [0x587f33, 0x466c2b, 0x6f9440],
  [0x7e9a3a, 0x94ab4b, 0x66862f],
];
// where stems end and leaves grow, for tree k
const plan = (k) => {
  const h = 3.4 + 1.5 * rnd(k),
    n = 2 + (k % 2),
    T = [];
  for (let i = 0; i < n; i++) {
    const a = (i / n) * 6.28 + rnd(k + i) * 1.6,
      out = 0.5 + 0.6 * rnd(k * 3 + i),
      top = h * (0.62 + 0.22 * rnd(k * 7 + i)),
      [x, z] = [Math.cos(a) * out, Math.sin(a) * out],
      M = [0, 1, 2].map((j) => {
        const q = a + j * 2.1 + rnd(k + i * 5 + j),
          d = j ? 0.5 : 0.1;
        return [x + Math.cos(q) * d, top + (j ? -0.05 : 0.42) + 0.3 * rnd(k * 9 + j + i), z + Math.sin(q) * d, 0.62 + 0.26 * rnd(k + j * 11 + i * 3)]; // prettier-ignore
      });
    T.push({ x, z, top, M });
  }
  return T;
};
const young = [],
  leaves = [];
export const youngTree = (k) =>
  (young[k] ??= stamp((b) => {
    for (const { x, z, top, M } of plan(k)) {
      b.ink(0x6b5a45, S.concrete).tube(
        [
          [x * 0.12, 0, z * 0.12],
          [x * 0.3, top * 0.4, z * 0.3],
          [x * 0.62, top * 0.72, z * 0.72],
          [x, top, z],
        ],
        (t) => 0.085 - 0.045 * t,
        5,
      );
      b.ink(LEAF[k % 3][1], S.hedge).shade(0.6);
      M.forEach((m, j) => heart(b, ...m, k + j));
      b.shade();
    }
  }));
export const youngLeaves = (k) =>
  (leaves[k] ??= stamp((b) =>
    plan(k).forEach(({ M }, i) => M.forEach((m, j) => sprays(b, ...m, 34, 0.24, LEAF[k % 3], k + i * 3 + j))),
  ));
// low bushes: green, or in flower
const low = [];
const BUSH = [
  LEAF[0],
  LEAF[1],
  [0x5a7d2f, 0xc43d78, 0xd85a92, 0x6d9038],
  LEAF[2],
  [0x5a7d2f, 0xd9822c, 0xe5a03c, 0x587f33],
  [0x587f33, 0x8d4aa8, 0x6d9038, 0xa062ba],
];
export const bush = (k) =>
  (low[k] ??= stamp((b) => {
    heart(b.ink(0x466c2b, S.hedge).shade(0.6), 0, 0.28, 0, 0.5, k);
    sprays(b.shade(), 0, 0.3, 0, 0.5, 26, 0.17, BUSH[k], k);
  }));
