// Rolling stock for metre gauge. Every model stands on the rail (y = 0) and is as long as its real like; x along the track.
// Bodies are drawn by the `body` surface, which knows the liveries by the copy's kind: 0 red commuter train, 1 express coach, 2 old coach, 3 diesel.
import { M } from './mat.js';
const TINT = 0xffffff, // takes the colour of the copy
  IRON = 0x24221f;
// cross-sections, right half from the skirt to the middle of the roof: [z, y]
const TRAIN = [[1.36, 1.0], [1.4, 1.5], [1.4, 2.95], [1.3, 3.32], [1.02, 3.56], [0.5, 3.68], [0, 3.72]], // prettier-ignore
  CAR = [[1.33, 0.95], [1.4, 1.1], [1.4, 2.95], [1.22, 3.35], [0.75, 3.62], [0, 3.72]]; // prettier-ignore
// skin over a section from x0 to x1; roofFrom: index in the section from which it is roof
function hull(b, sec, L, roofFrom, mat = M.body) {
  const x = L / 2;
  for (const s of [1, -1])
    for (let i = 0; i + 1 < sec.length; i++) {
      const [z0, y0] = sec[i],
        [z1, y1] = sec[i + 1];
      if (i >= roofFrom) b.ink(TINT, M.top).panel(0, 0);
      else b.ink(TINT, mat).panel(mat === M.ribbed ? 1.1 : x, 0);
      const P = [[-x, y0, s * z0], [x, y0, s * z0], [x, y1, s * z1], [-x, y1, s * z1]]; // prettier-ignore
      const U = [[-x, y0], [x, y0], [x, y1], [-x, y1]]; // prettier-ignore
      s > 0 ? b.poly(P, U) : b.poly(P.reverse(), U.reverse());
    }
}
function gableEnd(b, sec, x, s, mat = M.body) {
  const P = [
    ...sec.map(([z, y]) => [z, y]),
    ...[...sec]
      .reverse()
      .slice(1)
      .map(([z, y]) => [-z, y]),
  ];
  b.ink(TINT, mat).panel(mat === M.ribbed ? 0.7 : 9, 1);
  // seen from outside, counter-clockwise
  const Q = s > 0 ? P.map(([z, y]) => [-z, y]).reverse() : [...P].reverse();
  b.poly(Q.map(([z, y]) => [x, y, z]).reverse(), Q.map(([z, y]) => [z, y]).reverse()); // prettier-ignore
}
function bogie(b, x, r = 0.43) {
  b.ink(IRON, M.dark).panel(0, 0);
  for (const s of [1, -1]) {
    b.box(x, 0.38, s * 0.86, 2.3, 0.32, 0.16);
    for (const d of [-0.95, 0.95]) {
      const P = Array.from({ length: 8 }, (_, i) => [Math.cos(i * 0.785 + 0.39) * r, Math.sin(i * 0.785 + 0.39) * r]);
      b.poly(P.map(([p, q]) => [x + d + p * s, r + q, s * 0.72]), P.map(() => [0, 0])); // prettier-ignore
    }
  }
}
const under = (b, L, h = 0.55) => b.ink(IRON, M.dark).box(0, 0.42, 0, L * 0.46, h, 2.1);
const coach = (b, sec, L, cab) => {
  hull(b, sec, L - (cab ? 0.5 : 0.6), sec.length - 4);
  under(b, L);
  for (const s of [1, -1]) bogie(b, s * (L / 2 - 3.1));
  gableEnd(b, sec, -(L / 2 - 0.3), -1);
  if (!cab) gableEnd(b, sec, L / 2 - 0.3, 1);
};
const pack = (b, x, l, w = 1.7) =>
  b
    .ink(0xb9bcbd, M.paint)
    .box(x, 3.62, 0, l, 0.32, w, 0.92)
    .ink(0x3c3e40, M.dark)
    .box(x, 3.945, 0, l * 0.3, 0.01, w * 0.6);
const link = (b, L) =>
  b
    .ink(0x1c1b1a, M.dark)
    .box(L / 2 - 0.05, 1, 0, 0.55, 2.3, 1.05)
    .box(-L / 2 + 0.05, 1, 0, 0.55, 2.3, 1.05); // gangways
// frame of a goods wagon with its bogies
const frame = (b, L) => {
  b.ink(0x2f2a26, M.dark).box(0, 0.78, 0, L - 0.7, 0.26, 2.1);
  bogie(b, L / 2 - 2.1);
  bogie(b, -L / 2 + 2.1);
};
// name: length over couplers, near and plain model
export const STOCK = {
  cab: {
    L: 20,
    near(b) {
      coach(b, TRAIN, 20, true);
      // raked nose
      const A = TRAIN.map(([z, y]) => [9.75, y, z]),
        B = TRAIN.map(([z, y]) => [10.05 - 0.75 * Math.max(0, (y - 1.6) / 2.1) ** 1.5, y, z * 0.93]);
      for (const s of [1, -1])
        for (let i = 0; i + 1 < A.length; i++) {
          const P = [A[i], B[i], B[i + 1], A[i + 1]].map(([x, y, z]) => [x, y, z * s]);
          b.ink(i > 2 ? 0x7c0f16 : 0x7c0f16, M.paint)
            .panel(0, 0)
            .poly(s > 0 ? P : P.reverse());
        }
      b.ink(TINT, M.body).panel(9, 1);
      const F = [...B.map(([x, y, z]) => [x, y, -z]), ...[...B].reverse().slice(1)];
      b.poly(F.reverse(), F.map(([, y, z]) => [z, y])); // prettier-ignore
      pack(b, 2.5, 4.4);
      pack(b, -5, 3.4);
      b.ink(IRON, M.dark).box(9.8, 0.35, 0, 0.7, 0.55, 2.3);
    },
  },
  mid: {
    L: 20,
    near(b) {
      coach(b, TRAIN, 20, false);
      link(b, 20);
      pack(b, 4.4, 3.8);
      pack(b, -4.4, 3.8);
      // current collector, raised
      b.ink(0x55585a, M.paint).box(0.2, 3.7, 0, 1.7, 0.18, 1.2);
      b.rod([-0.6, 3.9, 0], [0.9, 4.5, 0], 0.04, 0.04, 4).rod([0.9, 4.5, 0], [-0.3, 5.15, 0], 0.03, 0.03, 4).box(-0.3, 5.15, 0, 0.3, 0.05, 1.5); // prettier-ignore
    },
  },
  coach: {
    L: 21.6,
    near(b) {
      coach(b, CAR, 21.6, false);
      link(b, 21.6);
      pack(b, 7.4, 3.2);
      pack(b, -7.4, 3.2);
    },
  },
  loco: {
    L: 19.4,
    near(b) {
      const S = [[1.38, 0.85], [1.4, 1.2], [1.4, 3.1], [1.15, 3.55], [0.6, 3.72], [0, 3.75]]; // prettier-ignore
      hull(b, S, 18.4, 3);
      gableEnd(b, S, 9.2, 1);
      gableEnd(b, S, -9.2, -1);
      b.ink(IRON, M.dark).box(0, 0.35, 0, 5.4, 0.6, 2.4).box(9.3, 0.3, 0, 0.3, 0.6, 2.6).box(-9.3, 0.3, 0, 0.3, 0.6, 2.6);
      for (const s of [1, -1]) bogie(b, s * 5.9, 0.48);
      b.ink(0x55585a, M.paint)
        .box(2, 3.7, 0, 3, 0.35, 1.5)
        .box(-3, 3.7, 0, 2, 0.3, 1.5)
        .ink(0x2a2a2a, M.dark)
        .box(-0.4, 3.72, 0, 0.7, 0.55, 0.5);
      b.ink(0xfff2d0, M.lamp).panel(0.7, 6);
      for (const s of [1, -1]) for (const z of [-0.8, 0.8]) b.box(s * 9.22, 1.5, z, 0.06, 0.2, 0.3);
    },
  },
  tank: {
    L: 14.2,
    near(b) {
      frame(b, 14.2);
      const n = 14,
        r = 1.28,
        c = 2.36;
      b.ink(TINT, M.ribbed).panel(4.1, 0);
      const ring = (x, k) => Array.from({ length: n + 1 }, (_, i) => [x, c + Math.sin((i / n) * 6.2832) * r * k, Math.cos((i / n) * 6.2832) * r * k]); // prettier-ignore
      const X = [[-6.55, 0.02], [-6.45, 0.6], [-6.1, 1], [6.1, 1], [6.45, 0.6], [6.55, 0.02]]; // prettier-ignore
      for (let j = 0; j + 1 < X.length; j++) {
        const A = ring(...X[j]),
          B = ring(...X[j + 1]),
          o = b.n,
          nx = j < 2 ? -0.7 : j > 2 ? 0.7 : 0;
        for (let i = 0; i <= n; i++) {
          const q = (i / n) * 6.2832;
          for (const p of [A[i], B[i]]) b.v(p[0], p[1], p[2], nx, Math.sin(q), Math.cos(q), p[0], q * r);
        }
        for (let i = 0; i < n; i++) {
          const a = o + i * 2;
          b.t3(a, a + 1, a + 3).t3(a, a + 3, a + 2);
        }
      }
      b.ink(0x3a3734, M.paint).loft([[0.45, 0], [0.45, 0.4], [0.01, 0.42]], 8, 0, 3.55, 0); // prettier-ignore
      b.box(0, 3.62, 0.62, 3.4, 0.05, 0.5).box(0, 3.62, -0.62, 3.4, 0.05, 0.5);
      for (const s of [1, -1]) b.rod([1.2, 0.9, s * 1.36], [1.2, 3.7, s * 0.75], 0.025, 0.025, 3).rod([1.6, 0.9, s * 1.36], [1.6, 3.7, s * 0.75], 0.025, 0.025, 3); // prettier-ignore
    },
  },
  van: {
    L: 14.2,
    near(b) {
      frame(b, 14.2);
      const S = [[1.3, 1.02], [1.3, 3.1], [0.95, 3.5], [0, 3.66]]; // prettier-ignore
      hull(b, S, 13.4, 1, M.ribbed);
      gableEnd(b, S, 6.7, 1, M.ribbed);
      gableEnd(b, S, -6.7, -1, M.ribbed);
      b.ink(TINT, M.ribbed).panel(0.35, 0);
      for (const s of [1, -1]) b.box(0, 1.1, s * 1.34, 2.9, 1.95, 0.07).push().ink(0x2c2724, M.dark).box(0, 3.06, s * 1.36, 5.8, 0.08, 0.1).pop(); // prettier-ignore
    },
  },
  flat: {
    L: 14.2,
    near(b) {
      frame(b, 14.2);
      b.ink(0x4a3a30, M.dark).box(0, 1.02, 0, 13.4, 0.1, 2.5);
      b.ink(TINT, M.ribbed).panel(0.3, 0).box(0, 1.14, 0, 12.19, 2.59, 2.44);
    },
  },
};
// one plain model for all: a body of the right outline with a dark strip for the running gear, 34 triangles
export const plain = (round) => (b) => {
  const S = round
    ? [[0.75, 1.12], [1.28, 2.0], [1.28, 2.75], [0.75, 3.55], [0, 3.66]] // prettier-ignore
    : [[1.4, 1.0], [1.4, 3.1], [0.95, 3.6], [0, 3.72]]; // prettier-ignore
  for (const s of [1, -1])
    for (let i = 0; i + 1 < S.length; i++) {
      const [z0, y0] = S[i],
        [z1, y1] = S[i + 1];
      if (!round && i > 0) b.ink(TINT, M.top).panel(0, 0);
      else b.ink(TINT, round ? M.ribbed : M.body).panel(round ? 4.1 : 9.7, 0);
      const P = [[-9.7, y0, s * z0], [9.7, y0, s * z0], [9.7, y1, s * z1], [-9.7, y1, s * z1]], // prettier-ignore
        U = P.map(([x, y]) => [x, y]);
      s > 0 ? b.poly(P, U) : b.poly(P.reverse(), U.reverse());
    }
  b.ink(TINT, round ? M.ribbed : M.body).panel(9, 1);
  for (const s of [1, -1]) {
    const Q = [
      ...S.map(([z, y]) => [s * 9.7, y, -z * s]),
      ...[...S]
        .reverse()
        .slice(1)
        .map(([z, y]) => [s * 9.7, y, z * s]),
    ];
    b.poly([...Q].reverse(), [...Q].reverse().map(([, y, z]) => [z, y])); // prettier-ignore
  }
  b.ink(IRON, M.dark).box(0, 0.3, 0, 17, 0.75, 1.7, 1, { lid: false });
};
// and a plainer one for further off: four sides and a lid
export const slab = (round) => (b) => {
  const [w, h] = round ? [1.2, 3.4] : [1.38, 3.68];
  for (const s of [1, -1]) {
    const P = (y0, y1, q) => [[-9.7 * s, y0, q * s], [9.7 * s, y0, q * s], [9.7 * s, y1, q * s], [-9.7 * s, y1, q * s]]; // prettier-ignore
    b.ink(TINT, round ? M.ribbed : M.body).panel(round ? 4.1 : 9.7, 0);
    b.poly(
      P(1, h, w),
      P(1, h, w).map(([x, y]) => [x, y]),
    );
    b.ink(IRON, M.dark).poly(P(0.2, 1, w * 0.8));
    b.ink(TINT, round ? M.ribbed : M.body).panel(9, 1);
    b.poly([[9.7 * s, 0.5, w * s], [9.7 * s, 0.5, -w * s], [9.7 * s, h, -w * s], [9.7 * s, h, w * s]], [[-w, 0.5], [w, 0.5], [w, h], [-w, h]]); // prettier-ignore
  }
  b.ink(TINT, M.top).panel(0, 0).poly([[-9.7, h, w], [9.7, h, w], [9.7, h, -w], [-9.7, h, -w]], [[-9.7, 0], [9.7, 0], [9.7, 2], [-9.7, 2]]); // prettier-ignore
};
