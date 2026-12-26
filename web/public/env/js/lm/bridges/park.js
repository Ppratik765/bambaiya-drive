// The riverside park at the western foot of the Rama VIII Bridge: a promenade of rose-coloured paving along the bank, low seat walls in rings
// round the pylon's foot, a great lawn, flowering hedges, benches and lamps.
import { S, circle, stamp } from './mason.js';
import { lamps } from './span.js';
const BANK = [
  [-3823, 2650],
  [-3816, 2666],
  [-3808.5, 2682],
  [-3803, 2698],
  [-3797.8, 2714],
];
const WALK = [
  ...BANK,
  [-3782, 2721.5],
  [-3790, 2736],
  [-3806, 2747],
  [-3818, 2748],
  [-3826, 2740],
  [-3829, 2726],
  [-3821, 2712],
  [-3819, 2700],
  [-3823, 2686],
  [-3833, 2664],
  [-3839, 2650],
];
const LAWN = [
  [-3862, 2720],
  [-3850, 2724],
  [-3838, 2722],
  [-3827.5, 2711],
  [-3825, 2700],
  [-3829, 2686],
  [-3838, 2667],
  [-3846, 2656],
  [-3864, 2660],
  [-3868, 2690],
];
// the strip between the walk and the lawn, in a darker stone
const STRIP = [
  [-3839, 2650],
  [-3833, 2664],
  [-3823, 2686],
  [-3819, 2700],
  [-3821, 2712],
  [-3829, 2726],
  [-3836, 2729],
  [-3842, 2723],
  [-3830, 2712],
  [-3828, 2700],
  [-3832, 2686],
  [-3841, 2667],
  [-3848, 2655],
  [-3848, 2650],
];
const FOOT = [-3793.6, 2732.6];
const flat = (P) => P.map(([e, n]) => [e, -n]);
// points every so many metres along a line, with its direction
const walk = (P, step, f) => {
  let rest = step / 2;
  for (let i = 0; i + 1 < P.length; i++) {
    const [a, c] = [P[i], P[i + 1]],
      l = Math.hypot(c[0] - a[0], c[1] - a[1]);
    for (; rest < l; rest += step)
      f(a[0] + ((c[0] - a[0]) * rest) / l, a[1] + ((c[1] - a[1]) * rest) / l, Math.atan2(c[1] - a[1], c[0] - a[0]));
    rest -= l;
  }
};
// Catmull-Rom through the corners of a closed outline
const round = (P, k) =>
  P.flatMap((p, i) => {
    const q = (j) => P[(i + j + P.length) % P.length],
      [a, c, d] = [q(-1), q(1), q(2)];
    return Array.from({ length: k }, (_, j) => {
      const t = j / k;
      return [0, 1].map(
        (n) =>
          0.5 *
          (2 * p[n] +
            (c[n] - a[n]) * t +
            (2 * a[n] - 5 * p[n] + 4 * c[n] - d[n]) * t * t +
            (3 * p[n] - a[n] - 3 * c[n] + d[n]) * t * t * t),
      );
    });
  });
let seat;
const bench = () =>
  (seat ??= stamp((b) => {
    b.ink(0xb9b2a2, S.granite);
    for (const x of [-0.75, 0.75]) b.box(x, 0, 0, 0.16, 0.42, 0.5, 1);
    b.ink(0x7a5233, S.smooth);
    for (const z of [-0.17, 0, 0.17]) b.box(0, 0.42, z, 1.9, 0.05, 0.14, 1);
    b.box(0, 0.72, -0.3, 1.9, 0.14, 0.05, 1).box(0, 0.52, -0.28, 1.9, 0.14, 0.05, 1);
  }));
export function park(b) {
  const f = b.fine;
  b.push().at(0, 0, 0, 0);
  b.ink(0x94806f, S.paving).floor(flat(STRIP), 0.085);
  b.ink(0xb58f7d, S.paving).floor(flat(WALK), 0.1);
  const lawn = flat(round(LAWN, f ? 5 : 1));
  b.ink(0xc4bba8, S.concrete).mould(
    lawn,
    [
      [0, 0],
      [0, 0.26],
      [-0.35, 0.26],
    ],
    { closed: true },
  );
  b.ink(0x46592b, S.grass).floor(lawn, 0.24);
  // rings round the foot: a dark band in the paving, then seat walls with openings
  const ring = (r, a0, a1, prof, c, m) =>
    b.ink(c, m).mould(circle(r, f ? 14 : 4, FOOT[0], -FOOT[1], a0, a1), prof, { ends: true });
  if (f) {
    ring(
      15.5,
      1.9,
      4.1,
      [
        [0.35, 0.115],
        [-0.35, 0.115],
      ],
      0x6f5146,
      S.paving,
    );
    ring(
      19.5,
      1.9,
      4.0,
      [
        [0.35, 0.115],
        [-0.35, 0.115],
      ],
      0x6f5146,
      S.paving,
    );
  }
  for (const [r, a, e] of [
    [23.5, 2.0, 2.6],
    [23.5, 2.75, 3.35],
    [26.5, 2.15, 2.6],
    [26.5, 2.75, 3.2],
  ]) {
    ring(
      r,
      a,
      e,
      [
        [0.35, 0],
        [0.35, 0.45],
        [-0.35, 0.45],
        [-0.35, 0],
      ],
      0xcdc3ae,
      S.granite,
    );
    ring(
      r + 1,
      a,
      e,
      [
        [0.6, 0],
        [0.55, 0.8],
        [0, 1.05],
        [-0.55, 0.8],
        [-0.6, 0],
      ],
      r > 25 ? 0x8a3f60 : 0x4a6b2c,
      S.hedge,
    );
  }
  // rail along the river
  const edge = flat([...BANK, [-3783, 2720.5]]);
  b.ink(0xd8d2c4, S.concrete).mould(edge, [
    [0.2, -0.4],
    [0.2, 0.35],
    [-0.2, 0.35],
    [-0.2, 0],
  ]);
  if (f) {
    b.ink(0xe4e0d4, S.rail);
    let u = 0;
    for (let i = 0; i + 1 < edge.length; i++) {
      const [a, c] = [edge[i], edge[i + 1]],
        l = Math.hypot(c[0] - a[0], c[1] - a[1]);
      b.quad(
        [a[0], 0.35, a[1]],
        [c[0], 0.35, c[1]],
        [c[0], 1.15, c[1]],
        [a[0], 1.15, a[1]],
        [
          [u, 0],
          [u + l, 0],
          [u + l, 1],
          [u, 1],
        ],
      );
      u += l;
    }
    b.ink(0xd8d2c4, S.concrete);
    walk(edge, 4.2, (x, z) => b.box(x, 0, z, 0.32, 1.3, 0.32, 0.94));
  }
  // lamps by the water, benches that look at it, flowering hedges between the walk and the lawn
  walk(flat(BANK.map(([e, n]) => [e - 4, n + 1])), 13, (x, z, a) => {
    b.small((t) => t.put(lamps().bowl, x, 0.1, z, { c: 0x39423d }));
    b.halo(x, 4.2, z, 0.4);
    b.small((t) => t.put(bench(), x + Math.cos(a) * 5, 0.1, z + Math.sin(a) * 5, { a: -a + Math.PI }));
  });
  const row = flat([
    [-3837, 2654],
    [-3831, 2667],
    [-3821, 2689],
    [-3817.5, 2700],
  ]);
  for (let i = 0; i + 1 < row.length; i++) {
    const [a, c] = [row[i], row[i + 1]],
      at = (t) => [a[0] + (c[0] - a[0]) * t, a[1] + (c[1] - a[1]) * t];
    b.ink(i % 2 ? 0x4a6b2c : 0x8a3f60, S.hedge).mould(
      [at(0.06), at(0.94)],
      [
        [0.6, 0],
        [0.6, 0.75],
        [0, 1],
        [-0.6, 0.75],
        [-0.6, 0],
      ],
      { ends: true },
    );
  }
  b.pop();
}
