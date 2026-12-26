// Modelled in the round: limbs drawn as skins over a bent spine, the pair of marble lions of Wat
// Benchamabophit, and the five bronze figures round the Victory Monument.
import { S, stamp } from './mason.js';
const TAU = Math.PI * 2;
const cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
const unit = (a) => {
  const l = Math.hypot(...a) || 1;
  return a.map((v) => v / l);
};
// smooth curve through rows of numbers, t from 0 to 1
function through(N, t) {
  const n = N.length - 1,
    i = Math.min(n - 1, Math.floor(t * n)),
    f = t * n - i,
    [a, b, c, d] = [N[Math.max(0, i - 1)], N[i], N[i + 1], N[Math.min(n, i + 2)]];
  return b.map(
    (v, k) => v + 0.5 * f * (c[k] - a[k] + f * (2 * a[k] - 5 * v + 4 * c[k] - d[k] + f * (3 * (v - c[k]) + d[k] - a[k]))),
  );
}
// A limb: nodes [x, y, z, half width across, half depth], drawn as one smooth skin with rounded ends.
// front: the direction its depth faces; o.f(a, t) swells the skin at angle a (0 = front) and height t.
export function limb(b, nodes, nu = 10, nv = 10, o = {}) {
  const front = o.front || [1, 0, 0],
    swell = o.f || (() => 1);
  return b.sheet(
    (s, t) => {
      const p = through(nodes, t),
        q = through(nodes, Math.min(1, t + 0.01)),
        r = through(nodes, Math.max(0, t - 0.01)),
        T = unit([q[0] - r[0], q[1] - r[1], q[2] - r[2]]),
        W = unit(cross(T, front)),
        D = cross(W, T),
        a = s * TAU,
        // the last bit at each end closes like a dome
        e = Math.min(1, Math.min(t, 1 - t) / (o.round ?? 0.12)),
        k = Math.sqrt(Math.max(1e-4, 1 - (1 - e) ** 2)) * swell(a, t),
        d = Math.cos(a) * p[4] * k,
        w = Math.sin(a) * p[3] * k;
      return [0, 1, 2].map((i) => p[i] + D[i] * d + W[i] * w);
    },
    nu,
    nv,
  );
}
let lion;
// Seated lion facing +x on a moulded block, mouth open, its mane in three rows of flames
export const lions = (marble) =>
  (lion ??= stamp((b) => {
    b.ink(marble, S.chalk);
    b.box(0, 0, 0, 2.5, 0.16, 1.6).box(0, 0.16, 0, 2.3, 0.6, 1.4, 0.95).box(0, 0.76, 0, 2.5, 0.14, 1.58, 1, '');
    b.push().move(0, 0.9, 0);
    // trunk: from the rump up a steep back to the shoulders and the neck
    limb(
      b,
      [
        [-0.72, 0.12, 0, 0.4, 0.3],
        [-0.55, 0.55, 0, 0.5, 0.46],
        [-0.12, 1.02, 0, 0.44, 0.45],
        [0.2, 1.5, 0, 0.46, 0.46],
        [0.32, 1.95, 0, 0.36, 0.38],
        [0.36, 2.25, 0, 0.28, 0.3],
      ],
      16,
      14,
    );
    for (const s of [1, -1]) {
      // forelegs, straight as posts, with a knee and a broad paw
      limb(
        b,
        [
          [0.34, 1.55, s * 0.3, 0.16, 0.24],
          [0.5, 1.05, s * 0.36, 0.17, 0.2],
          [0.56, 0.62, s * 0.36, 0.13, 0.14],
          [0.58, 0.3, s * 0.36, 0.12, 0.13],
          [0.6, 0.02, s * 0.36, 0.15, 0.17],
        ],
        9,
        10,
        { round: 0.06 },
      );
      limb(b, [[0.5, 0.1, s * 0.36, 0.17, 0.1], [0.72, 0.12, s * 0.36, 0.2, 0.12], [0.96, 0.07, s * 0.36, 0.17, 0.08]], 9, 6, { front: [0, 1, 0], round: 0.3 }); // prettier-ignore
      for (const t of [-0.1, 0, 0.1]) limb(b, [[0.84, 0.07, s * 0.36 + t, 0.055, 0.07], [1.03, 0.05, s * 0.36 + t * 1.15, 0.05, 0.05]], 6, 4, { front: [0, 1, 0], round: 0.4 }); // prettier-ignore
      // folded hind legs: thigh, shank along the block, paw
      limb(
        b,
        [
          [-0.72, 0.3, s * 0.42, 0.14, 0.3],
          [-0.42, 0.56, s * 0.47, 0.2, 0.42],
          [-0.02, 0.62, s * 0.5, 0.17, 0.32],
          [0.16, 0.42, s * 0.5, 0.12, 0.2],
        ],
        10,
        9,
        { front: [0, 1, 0], round: 0.2 },
      );
      limb(b, [[-0.55, 0.1, s * 0.54, 0.13, 0.1], [-0.1, 0.12, s * 0.56, 0.14, 0.12], [0.34, 0.08, s * 0.58, 0.16, 0.09]], 8, 6, { front: [0, 1, 0], round: 0.2 }); // prettier-ignore
      // ears, brows, eyes
      limb(b, [[0.42, 2.62, s * 0.22, 0.09, 0.05], [0.36, 2.76, s * 0.3, 0.1, 0.045], [0.3, 2.95, s * 0.34, 0.02, 0.02]], 6, 5); // prettier-ignore
      limb(b, [[0.72, 2.58, s * 0.05, 0.05, 0.05], [0.72, 2.64, s * 0.16, 0.06, 0.06], [0.6, 2.72, s * 0.27, 0.02, 0.02]], 6, 5); // prettier-ignore
      limb(
        b,
        [
          [0.7, 2.47, s * 0.15, 0.06, 0.05],
          [0.7, 2.58, s * 0.15, 0.06, 0.05],
        ],
        7,
        4,
        { round: 0.5 },
      );
    }
    // skull with the upper jaw, nose, and the lower jaw below the open mouth
    limb(b, [[0.12, 2.42, 0, 0.26, 0.26], [0.38, 2.5, 0, 0.33, 0.32], [0.66, 2.46, 0, 0.27, 0.22], [0.92, 2.42, 0, 0.21, 0.14], [1.04, 2.4, 0, 0.18, 0.11]], 14, 9, { front: [0, 1, 0], round: 0.14 }); // prettier-ignore
    limb(
      b,
      [
        [0.96, 2.5, 0, 0.1, 0.06],
        [1.09, 2.49, 0, 0.09, 0.06],
      ],
      7,
      4,
      { front: [0, 1, 0], round: 0.45 },
    );
    limb(b, [[0.42, 2.2, 0, 0.22, 0.12], [0.7, 2.14, 0, 0.19, 0.08], [0.95, 2.13, 0, 0.13, 0.06]], 10, 5, { front: [0, 1, 0], round: 0.2 }); // prettier-ignore
    b.shade(0.45).box(0.68, 2.18, 0, 0.5, 0.16, 0.26, 0.9, '').shade();
    for (const s of [1, -1]) b.push().move(0.98, 2.22, s * 0.11).loft([[0.001, 0], [0.035, 0.12]], 5).pop(); // prettier-ignore
    // chin tuft
    limb(
      b,
      [
        [0.86, 2.12, 0, 0.09, 0.07],
        [0.88, 1.98, 0, 0.08, 0.06],
        [0.96, 1.84, 0, 0.015, 0.015],
      ],
      6,
      5,
    );
    // mane: flames lying back in three rows round the face and down the chest
    b.ink(marble, S.chalk);
    for (const [n, r, x, y, l, k] of [
      [13, 0.33, 0.4, 2.44, 0.34, 0.09],
      [15, 0.4, 0.26, 2.32, 0.38, 0.11],
      [15, 0.46, 0.14, 2.12, 0.42, 0.13],
    ])
      for (let i = 0; i < n; i++) {
        const a = (i / n) * TAU,
          c = Math.cos(a),
          d = Math.sin(a),
          at = (f, back) => [x - back + 0.1 * c * f, y + c * f * 0.95 - (1 - c) * 0.06, d * f];
        limb(
          b,
          [
            [...at(r * 0.82, -0.06), k, 0.05],
            [...at(r * 1.08, 0.06), k, 0.055],
            [...at(r * 1.2, l * 0.6), k * 0.7, 0.045],
            [...at(r * 1.36, l), 0.012, 0.012],
          ],
          5,
          5,
          { front: [0.3, c, d], round: 0.12 },
        );
      }
    // breast collar with a pendant row, and the tail laid up the back in a flame
    for (let i = 0; i < 9; i++) {
      const a = (i / 8 - 0.5) * 2.7;
      b.push()
        .move(0.24 + Math.cos(a) * 0.45, 1.5 - Math.cos(a) * 0.06, Math.sin(a) * 0.45)
        .loft(
          [
            [0.001, -0.13],
            [0.06, 0],
            [0.03, 0.08],
            [0.001, 0.1],
          ],
          6,
        ) // prettier-ignore
        .pop();
    }
    limb(b, [[-0.95, 0.12, 0.1, 0.09, 0.09], [-1.04, 0.55, 0.05, 0.08, 0.08], [-0.78, 1.05, 0, 0.09, 0.08], [-0.5, 1.45, 0, 0.15, 0.09], [-0.42, 1.85, 0, 0.13, 0.07], [-0.55, 2.2, 0, 0.01, 0.01]], 8, 14, { round: 0.06 }); // prettier-ignore
    b.pop();
  }));

// Bronze figures, twice life size, each of another service, striding out of the block. Forward is +x, their left hand towards -z.
const bronzes = [];
export const bronze = (kind, colour) =>
  (bronzes[kind] ??= stamp((b) => {
    b.ink(colour, S.bronze);
    const up = { front: [0, 1, 0] },
      skin = (N, nu, nv, o) => limb(b, N, nu, nv, o),
      sailor = kind === 1,
      civil = kind === 4;
    // rough ground under the feet
    skin([[0, -0.15, 0, 1.15, 1.3], [0, 0.3, 0, 1.05, 1.22], [0, 0.52, 0, 0.9, 1.1], [0, 0.62, 0, 0.8, 1]], 11, 8, { round: 0.1, f: (a, t) => 1 + 0.07 * Math.sin(a * 3 + t * 5 + kind) }); // prettier-ignore
    // legs in stride: thigh, knee, boot top, ankle; wide trousers for the sailor and the civilian
    const wide = sailor || civil ? 1 : 0,
      folds = (a, t) => 1 + 0.05 * Math.sin(t * 26 + 2 * Math.cos(a)) * (1 - t) + 0.02 * Math.sin(a * 3);
    for (const [s, foot, knee] of [
      [1, 0.62, 0.52],
      [-1, -0.62, -0.18],
    ]) {
      const z = s * 0.24,
        lift = s < 0 ? 0.05 : 0;
      skin(
        [
          [foot - 0.04, 0.55 + lift, z * 1.35, 0.13 + 0.09 * wide, 0.15 + 0.1 * wide],
          [foot * 0.96 - 0.02, 0.95, z * 1.35, 0.17 + 0.04 * wide, 0.19 + 0.04 * wide],
          [knee, 1.45, z * 1.3, 0.19, 0.21],
          [knee * 0.55, 1.95, z * 1.12, 0.26, 0.28],
          [0, 2.4, z * 0.8, 0.27, 0.33],
        ],
        10,
        14,
        { f: folds, round: 0.05 },
      );
      skin([[foot - 0.2, 0.52 + lift, z * 1.38, 0.12, 0.1], [foot + 0.08, 0.55 + lift * 0.5, z * 1.42, 0.14, 0.13], [foot + 0.36, 0.5, z * 1.46, 0.14, 0.07]], 8, 6, { ...up, round: 0.25 }); // prettier-ignore
      if (!wide)
        skin(
          [
            [foot * 0.98, 1.1, z * 1.35, 0.2, 0.22],
            [foot * 0.93, 1.2, z * 1.35, 0.21, 0.23],
          ],
          10,
          3,
          { round: 0.5 },
        );
    }
    // jacket: skirt, waist with a belt, chest, shoulders
    skin(
      [
        [-0.02, civil ? 2.1 : 1.85, 0, 0.56, 0.45],
        [0, 2.25, 0, 0.5, 0.4],
        [0.03, 2.55, 0, 0.41, 0.31],
        [0.07, 2.95, 0, 0.5, 0.38],
        [0.05, 3.35, 0, 0.6, 0.39],
        [0, 3.62, 0, 0.56, 0.29],
        [0.02, 3.78, 0, 0.2, 0.18],
      ],
      18,
      18,
      {
        round: 0.03,
        f: (a, t) =>
          1 + 0.05 * Math.sin(a * 6 + 1) * Math.max(0, 0.32 - t) * 3 + (Math.cos(a) > 0.2 ? 0.02 * Math.cos(a * 9) : 0),
      },
    );
    if (!civil)
      skin(
        [
          [0.03, 2.5, 0, 0.45, 0.35],
          [0.03, 2.62, 0, 0.45, 0.35],
        ],
        16,
        3,
        { round: 0.5 },
      );
    // neck, skull, jaw, nose, brow, ears
    skin(
      [
        [0, 3.66, 0, 0.24, 0.21],
        [0.05, 3.92, 0, 0.165, 0.17],
        [0.08, 4.1, 0, 0.155, 0.16],
      ],
      9,
      4,
      { round: 0.1 },
    );
    skin([[0.13, 3.98, 0, 0.13, 0.13], [0.12, 4.15, 0, 0.185, 0.215], [0.08, 4.38, 0, 0.215, 0.255], [0.05, 4.62, 0, 0.15, 0.19]], 12, 9, { round: 0.25 }); // prettier-ignore
    skin(
      [
        [0.34, 4.17, 0, 0.055, 0.05],
        [0.33, 4.25, 0, 0.04, 0.05],
        [0.31, 4.36, 0, 0.03, 0.03],
      ],
      6,
      4,
      { round: 0.3 },
    );
    skin(
      [
        [0.26, 4.36, -0.16, 0.04, 0.035],
        [0.31, 4.38, 0, 0.04, 0.035],
        [0.26, 4.36, 0.16, 0.04, 0.035],
      ],
      6,
      6,
      up,
    );
    skin(
      [
        [0.3, 4.08, -0.07, 0.02, 0.025],
        [0.32, 4.08, 0, 0.025, 0.035],
        [0.3, 4.08, 0.07, 0.02, 0.025],
      ],
      6,
      4,
      up,
    );
    for (const s of [1, -1])
      skin(
        [
          [0.07, 4.2, s * 0.21, 0.03, 0.06],
          [0.05, 4.36, s * 0.22, 0.03, 0.07],
        ],
        6,
        4,
        { round: 0.4 },
      );
    // sleeve with creases, cuff, hand with thumb
    const arm = (s, elbow, hand) => {
      const mid = (a, c, t) => a.map((v, i) => v + (c[i] - v) * t),
        A = [0.02, 3.5, s * 0.5],
        way = unit(hand.map((v, i) => v - elbow[i])),
        wrist = hand.map((v, i) => v - way[i] * 0.12),
        tip = hand.map((v, i) => v + way[i] * 0.27);
      skin([[...A, 0.2, 0.22], [...mid(A, elbow, 0.5), 0.19, 0.2], [...elbow, 0.165, 0.165], [...mid(elbow, hand, 0.55), 0.15, 0.15], [...hand, 0.12, 0.12]], 9, 15, { front: [0.3, 0.2, -s], round: 0.07, f: (a, t) => 1 + 0.045 * Math.sin(t * 30 + 1.5 * Math.cos(a)) }); // prettier-ignore
      skin(
        [
          [...wrist, 0.085, 0.08],
          [...mid(hand, tip, 0.35), 0.115, 0.085],
          [...tip, 0.09, 0.07],
        ],
        8,
        6,
        { front: [0.3, 0.2, -s], round: 0.2 },
      );
    };
    if (kind === 0) {
      // soldier: steel helmet, pack and pouches, rifle with a long bayonet across the chest
      arm(1, [0.18, 2.86, 0.86], [0.66, 2.72, 0.34]);
      arm(-1, [0.3, 2.95, -0.8], [0.74, 3.42, -0.26]);
      const at = (t, d = 0) => [0.72 + 0.2 * t + d * 0.5, 2.1 + 2.5 * t - d * 0.4, 0.62 - 1.25 * t + d * 0.6];
      b.beam(at(-0.02), at(0.3), 0.24, 0.09).beam(at(0.3), at(0.72), 0.13, 0.1).rod(at(0.3), at(1.02), 0.045, 0.04, 6).beam(at(1.02), at(1.4), 0.07, 0.02); // prettier-ignore
      skin([[0.03, 4.36, 0, 0.36, 0.42], [0.05, 4.44, 0, 0.29, 0.34], [0.05, 4.62, 0, 0.26, 0.31], [0.05, 4.74, 0, 0.12, 0.15]], 14, 8, { round: 0.12 }); // prettier-ignore
      skin(
        [
          [-0.48, 2.65, 0, 0.36, 0.17],
          [-0.5, 3.4, 0, 0.36, 0.18],
        ],
        10,
        5,
        { round: 0.2 },
      );
      for (const s of [1, -1]) b.box(0.36, 2.45, s * 0.2, 0.14, 0.24, 0.22, 0.95, '');
    } else if (sailor) {
      // sailor: round cap, square collar, a heavy shell on the shoulder
      arm(1, [0.36, 3.06, 0.95], [0.5, 3.8, 0.72]);
      arm(-1, [0.05, 2.84, -0.84], [0.28, 2.22, -0.78]);
      const L = (x, r) => [x, 3.92 + 0.16 * (x + 0.6), 0.62, r, r];
      skin([L(-0.62, 0.2), L(-0.4, 0.22), L(0.5, 0.22), L(0.9, 0.17), L(1.28, 0.03)], 12, 12, { ...up, round: 0.05 });
      skin([[0.05, 4.46, 0, 0.23, 0.26], [0.05, 4.54, 0, 0.32, 0.36], [0.04, 4.64, 0, 0.31, 0.35], [0.03, 4.68, 0, 0.12, 0.14]], 14, 8, { round: 0.12 }); // prettier-ignore
      b.sheet((s, t) => [-0.34 - 0.05 * Math.sin(t * 3), 3.05 + 0.66 * t, (0.5 - s) * 0.84], 4, 3);
    } else if (kind === 2) {
      // airman: close flying helmet, goggles, scarf, a bomb held high
      arm(1, [0.16, 4.0, 0.92], [0.34, 4.82, 0.78]);
      arm(-1, [0.05, 2.88, -0.86], [0.46, 2.46, -0.72]);
      skin([[0.4, 4.86, 0.78, 0.05, 0.05], [0.42, 5.05, 0.79, 0.17, 0.17], [0.46, 5.5, 0.8, 0.18, 0.18], [0.5, 5.9, 0.82, 0.07, 0.07]], 10, 9); // prettier-ignore
      b.push().move(0.51, 5.84, 0.82).round(4, () => b.box(0.11, 0, 0, 0.18, 0.28, 0.03, 0.9)).pop(); // prettier-ignore
      skin(
        [
          [0.03, 4.06, 0, 0.225, 0.2],
          [0.02, 4.34, 0, 0.25, 0.25],
          [0.04, 4.58, 0, 0.21, 0.24],
          [0.04, 4.72, 0, 0.1, 0.12],
        ],
        12,
        8,
      );
      for (const s of [1, -1])
        skin(
          [
            [0.27, 4.42, s * 0.11, 0.09, 0.05],
            [0.27, 4.54, s * 0.11, 0.09, 0.05],
          ],
          8,
          4,
          { round: 0.5 },
        );
      skin(
        [
          [0.05, 3.72, 0, 0.28, 0.27],
          [0.06, 3.88, 0, 0.24, 0.25],
        ],
        10,
        4,
        { round: 0.45 },
      );
      b.sheet((s, t) => [-0.3 - 0.75 * t, 3.78 - 0.25 * t + 0.12 * Math.sin(t * 6), -0.1 - (0.5 - s) * 0.3 - 0.2 * t], 3, 7);
    } else if (kind === 3) {
      // policeman: peaked cap, cross strap, pistol forward
      arm(1, [0.5, 3.12, 0.78], [1.02, 3.42, 0.48]);
      arm(-1, [-0.1, 2.88, -0.86], [0.1, 2.24, -0.8]);
      b.box(1.36, 3.42, 0.46, 0.42, 0.11, 0.07, 1, '').box(1.2, 3.24, 0.46, 0.1, 0.2, 0.07, 1, '');
      skin([[0.05, 4.42, 0, 0.225, 0.26], [0.05, 4.54, 0, 0.24, 0.275], [0.06, 4.64, 0, 0.34, 0.37], [0.04, 4.73, 0, 0.28, 0.32]], 14, 8, { round: 0.08 }); // prettier-ignore
      skin(
        [
          [0.3, 4.46, 0, 0.19, 0.03],
          [0.46, 4.41, 0, 0.13, 0.02],
        ],
        9,
        3,
        { ...up, round: 0.4 },
      );
      b.beam([0.42, 2.6, 0.3], [0.38, 3.55, -0.32], 0.09, 0.03);
      b.box(-0.02, 2.2, 0.56, 0.3, 0.34, 0.12, 1, '');
    } else {
      // civil servant: open collar, bare head, a bound book in the hand
      arm(1, [0.2, 2.88, 0.84], [0.68, 3.02, 0.42]);
      arm(-1, [0.04, 2.84, -0.84], [0.22, 2.2, -0.8]);
      b.push().move(0.86, 2.86, 0.32).turn(0.35).lean(0.3).box(0, 0, 0, 0.13, 0.62, 0.46, 1, '').pop();
      skin([[-0.02, 4.32, 0, 0.225, 0.22], [0.02, 4.52, 0, 0.235, 0.27], [0.06, 4.68, 0, 0.17, 0.22]], 12, 7, { round: 0.2, f: (a) => 1 + 0.02 * Math.sin(a * 9) }); // prettier-ignore
      for (const s of [1, -1]) b.beam([0.4, 3.2, s * 0.03], [0.2, 3.74, s * 0.2], 0.14, 0.03);
    }
  }));
