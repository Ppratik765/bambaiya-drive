// Two kinds of motorbike, the vendor's side-car, and the tuk-tuk, with everybody on them.
// Colour keys (see rider.js): BODY is the vehicle's own paint.
import { mix } from './mesh.js';
import { K } from './kinds.js';
import { person, rucksack, SHIRT, SHIRT2, LEGS2, HELMET } from './rider.js';
import { cell } from './ink.js';
const BODY = [1, 1, 1],
  BLACK = [0.013, 0.013, 0.014],
  GREY = [0.05, 0.05, 0.052],
  ALLOY = [0.3, 0.305, 0.31],
  STEEL = [0.7, 0.7, 0.7],
  DULL = [0.32, 0.32, 0.33],
  SEAT = [0.018, 0.017, 0.017];
const TAU = 2 * Math.PI;
// half a cross-section of bodywork: foot, bulge, shoulder, crown
const rib = (x, y0, y1, w, k = 0.6) => [[x, y0, 0], [x, y0, w * 0.45], [x, mix(y0, y1, 0.18), w * 0.88], [x, mix(y0, y1, 0.5), w], [x, mix(y0, y1, 0.82), w * 0.94], [x, y1, w * k], [x, y1 + 0.016, 0]]; // prettier-ignore
const lite = (b, rows, lod, mat, o = {}) => {
  const pick = lod > 1 ? rows : rows.map((r) => r.filter((_, i) => [0, 2, 3, 5, 6].includes(i)));
  return b.sheet(pick, { mirror: true, mat, ...o });
};
// thin wheel seen from both sides; style 0 wire spokes, 1 cast
function hoop(b, x, R, w, lod, style) {
  const n = [0, 16, 28][lod],
    r = R * 0.8,
    prof = lod > 1 ? [[r, w * 0.36], [R * 0.88, w * 0.5], [R * 0.96, w * 0.4], [R, 0], [R * 0.96, -w * 0.4], [R * 0.88, -w * 0.5], [r, -w * 0.36]] : [[r, w * 0.45], [R, 0], [r, -w * 0.45]]; // prettier-ignore
  b.ink(BLACK, K.tyre).lathe([x, R, 0], 2, prof, n, { uv: (a, k) => [prof[a][0] / R, k / n], out: [x, R, 0] });
  for (const s of [1, -1]) {
    const D = lod > 1 ? [[r, w * 0.36], [r * 0.93, w * 0.34], [r * 0.9, w * 0.2], [r * 0.25, w * 0.3], [r * 0.2, w * 0.55], [0, w * 0.55]] : [[r, w * 0.36], [r * 0.25, w * 0.3], [0, w * 0.4]]; // prettier-ignore
    b.ink([style, R, s], K.rim).lathe(
      [x, R, 0],
      2,
      D.map(([q, h]) => [q, h * s]),
      n,
      {
        // prettier-ignore
        uv: (a, k) => [(Math.cos((k / n) * TAU) * D[a][0]) / r, (Math.sin((k / n) * TAU) * D[a][0]) / r],
        out: [x, R, -s],
      },
    );
  }
}
// mudguard over a wheel, from angle a0 to a1
function guard(b, x, R, q, a0, a1, w, lod, col = BODY, mat = K.flat) {
  const n = lod > 1 ? 12 : 5,
    at = (k, dr, z) => {
      const a = mix(a0, a1, k / n);
      return [x + Math.cos(a) * (q + dr), R + Math.sin(a) * (q + dr), z];
    };
  b.ink(col, mat).sheet(
    Array.from({ length: n + 1 }, (_, k) => {
      const f = k === 0 || k === n ? 0.7 : 1;
      return lod > 1 ? [at(k, -0.035, w * f), at(k, -0.012, w * 0.98 * f), at(k, 0.006, w * 0.6 * f), at(k, 0.01, 0)] : [at(k, -0.03, w * f), at(k, 0.008, 0)]; // prettier-ignore
    }),
    { mirror: true, out: [x, R, 0] },
  );
}
function mirrors(b, lod, x, y, z, up = 0.2) {
  for (const s of [1, -1]) {
    b.ink(BLACK, K.dark);
    b.tube([[x, y, s * z], [x - 0.03, y + up * 0.6, s * (z + 0.05)], [x - 0.06, y + up, s * (z + 0.09)]], 0.006, lod > 1 ? 5 : 3); // prettier-ignore
    const c = [x - 0.07, y + up + 0.03, s * (z + 0.11)];
    lod > 1 ? b.ball(c[0] + 0.008, c[1], c[2], 0.02, 0.043, 0.066, 9, 4) : b.box(c[0], c[1] - 0.04, c[2], 0.02, 0.08, 0.12);
    if (lod > 1) b.ink(BODY, K.mirror).quad([c[0] - 0.0135, c[1] - 0.03, c[2] - 0.045], [c[0] - 0.0135, c[1] - 0.03, c[2] + 0.045], [c[0] - 0.0135, c[1] + 0.03, c[2] + 0.045], [c[0] - 0.0135, c[1] + 0.03, c[2] - 0.045], [[-1, -1], [1, -1], [1, 1], [-1, 1]], [-1, 0, 0]); // prettier-ignore
  }
}
function bars(b, lod, x, y, w, rise = 0.04) {
  b.ink(DULL, K.chrome).tube([[x - 0.05, y + rise, -w], [x - 0.02, y + rise * 0.7, -w * 0.55], [x, y, 0], [x - 0.02, y + rise * 0.7, w * 0.55], [x - 0.05, y + rise, w]], 0.011, lod > 1 ? 7 : 4); // prettier-ignore
  b.ink(BLACK, K.dark);
  for (const s of [1, -1]) {
    b.tube([[x - 0.035, y + rise * 0.86, s * w * 0.72], [x - 0.052, y + rise, s * (w + 0.005)]], 0.0165, lod > 1 ? 8 : 4, { cap: true }); // prettier-ignore
    if (lod > 1) {
      b.soft(x - 0.025, y + rise * 0.8, s * w * 0.62, 0.05, 0.045, 0.06, 0.012);
      b.tube(
        [
          [x + 0.012, y + rise * 0.8, s * w * 0.66],
          [x + 0.01, y + rise * 0.8 - 0.012, s * w * 0.98],
        ],
        0.0055,
        4,
      );
    }
  }
}
function lens(b, x, y, r, lod, kind = K.head, dir = 1, z = 0, bulge = 0.02) {
  const n = lod > 1 ? 14 : 8,
    rows = [[r, 0], [r * 0.7, bulge * 0.7], [0, bulge]]; // prettier-ignore
  b.ink(BODY, kind).lathe(
    [x, y, z],
    0,
    rows.map(([q, h]) => [q, h * dir]),
    n,
    {
      // prettier-ignore
      uv: (a, k) => [(Math.cos((k / n) * TAU) * rows[a][0]) / r, (Math.sin((k / n) * TAU) * rows[a][0]) / r],
      out: dir,
    },
  );
}
const block = (b, lod, ...a) => (lod > 1 ? b.soft(...a) : b.box(a[0], a[1] - a[4] / 2, a[2], a[3], a[4], a[5]));
function plate(b, x, y, tilt = 0) {
  b.ink(BODY, K.plate).quad([x, y, -0.1], [x, y, 0.1], [x + tilt, y + 0.16, 0.1], [x + tilt, y + 0.16, -0.1], [[0, 0], [1, 0], [1, 1], [0, 1]], [-1, 0.1, 0]); // prettier-ignore
}
function winkers(b, lod, x, y, z, s0 = 1) {
  if (lod < 2) return;
  for (const s of [1, -1]) {
    b.ink(BLACK, K.dark).tube(
      [
        [x, y, s * (z - 0.05)],
        [x, y, s * z],
      ],
      0.008,
      4,
    );
    b.ink([0.55, 0.2, 0.02], K.flat).ball(x + 0.004 * s0, y, s * (z + 0.02), 0.022, 0.022, 0.032, 7, 4);
  }
}
// ---- the light underbone that everybody owns ----
function underbone(b, lod) {
  const f = 0.62,
    r = -0.61,
    R = 0.285,
    near = lod > 1;
  hoop(b, f, R, 0.075, lod, 0);
  hoop(b, r, R, 0.085, lod, 0);
  guard(b, f, R, R + 0.03, 0.85, 2.85, 0.055, lod);
  guard(b, r, R, R + 0.045, 1.3, 2.95, 0.062, lod, BLACK, K.dark);
  // fork
  for (const s of [1, -1]) {
    b.ink(DULL, K.chrome).tube(
      [
        [f, R, s * 0.072],
        [0.53, 0.52, s * 0.072],
      ],
      0.021,
      near ? 7 : 4,
    );
    b.ink(BODY, K.flat).tube(
      [
        [0.54, 0.5, s * 0.07],
        [0.44, 0.82, s * 0.062],
      ],
      0.03,
      near ? 7 : 4,
    );
    // rear springs, chain case, swing arm
    b.ink(near ? STEEL : DULL, K.chrome).tube(
      [
        [r + 0.02, R + 0.03, s * 0.125],
        [-0.42, 0.63, s * 0.13],
      ],
      0.027,
      near ? 7 : 4,
    );
    b.ink(BLACK, K.dark).tube(
      [
        [r, R, s * 0.1],
        [-0.12, 0.3, s * 0.1],
      ],
      near ? 0.028 : 0.03,
      near ? 6 : 4,
    );
  }
  // engine: crankcase, cylinder lying forward, cooling ribs
  b.ink(ALLOY, K.chrome);
  block(b, lod, 0.0, 0.29, 0, 0.36, 0.17, 0.2, 0.05);
  b.ink(ALLOY, K.dark);
  if (near) {
    for (let i = 0; i < 5; i++) b.soft(0.24 + i * 0.03, 0.34 + i * 0.004, 0, 0.014, 0.13 - i * 0.004, 0.17, 0.004);
    for (const s of [1, -1]) b.lathe([-0.04, 0.29, s * 0.1], 2, [[0.085, 0], [0.08, s * 0.03], [0.045, s * 0.036], [0, s * 0.036]], 12, { out: [-0.04, 0.29, 0] }); // prettier-ignore
  } else b.box(0.29, 0.28, 0, 0.16, 0.12, 0.16);
  // exhaust on the right: pipe, silencer, shield
  b.ink(STEEL, K.chrome).tube([[0.32, 0.29, 0.05], [0.28, 0.18, 0.09], [-0.1, 0.19, 0.14], [-0.3, 0.23, 0.155]], 0.016, near ? 6 : 4); // prettier-ignore
  b.tube([[-0.28, 0.225, 0.155], [-0.34, 0.235, 0.158], [-0.84, 0.33, 0.165]], near ? [0.022, 0.044, 0.046] : 0.044, near ? 10 : 5); // prettier-ignore
  if (near)
    b.ink(BLACK, K.dark).tube(
      [
        [-0.84, 0.33, 0.165],
        [-0.85, 0.332, 0.165],
      ],
      [0.046, 0.018],
      10,
    );
  // pegs
  b.ink(BLACK, K.dark);
  for (const s of [1, -1]) {
    b.tube(
      [
        [0.08, 0.235, s * 0.08],
        [0.08, 0.235, s * 0.27],
      ],
      0.017,
      near ? 6 : 3,
    );
    b.tube(
      [
        [-0.42, 0.33, s * 0.1],
        [-0.42, 0.33, s * 0.25],
      ],
      0.014,
      near ? 6 : 3,
    );
  }
  // leg shield: two wings curving back from the column
  const wing = (x, y, z0, z1, back) => (near ? [0, 0.35, 0.7, 1] : [0, 1]).map((t) => [x - back * t * t, y, mix(z0, z1, t)]);
  b.ink(BODY, K.flat).sheet([wing(0.42, 0.36, 0.03, 0.12, 0.04), wing(0.47, 0.5, 0.03, 0.17, 0.08), wing(0.46, 0.68, 0.03, 0.195, 0.1), wing(0.42, 0.84, 0.03, 0.17, 0.08), wing(0.39, 0.93, 0.03, 0.1, 0.04)], { mirror: true, out: [-1, 0.6, 0] }); // prettier-ignore
  lite(b, [rib(0.5, 0.5, 0.86, 0.035), rib(0.46, 0.46, 0.94, 0.06), rib(0.38, 0.5, 0.95, 0.07)], lod, K.flat);
  // spine and seat hump
  lite(b, [rib(0.4, 0.42, 0.66, 0.07), rib(0.2, 0.38, 0.54, 0.085), rib(0.06, 0.4, 0.55, 0.095), rib(-0.06, 0.42, 0.68, 0.11), rib(-0.2, 0.46, 0.735, 0.125), rib(-0.45, 0.53, 0.745, 0.125), rib(-0.7, 0.61, 0.755, 0.095), rib(-0.86, 0.68, 0.76, 0.05)], lod, K.flat); // prettier-ignore
  // seat
  lite(b, [rib(0.03, 0.7, 0.735, 0.075), rib(-0.08, 0.7, 0.775, 0.115), rib(-0.3, 0.72, 0.785, 0.13), rib(-0.42, 0.73, 0.81, 0.13), rib(-0.66, 0.74, 0.815, 0.11), rib(-0.76, 0.755, 0.79, 0.07)], lod, K.vinyl, { ink: () => SEAT }); // prettier-ignore
  b.ink(STEEL, K.chrome).tube([[-0.6, 0.75, 0.13], [-0.82, 0.79, 0.12], [-0.9, 0.8, 0], [-0.82, 0.79, -0.12], [-0.6, 0.75, -0.13]], 0.011, near ? 6 : 3); // prettier-ignore
  // head: cowl, lamp, dials
  near
    ? b.ink(BODY, K.flat).ball(0.4, 0.99, 0, 0.115, 0.1, 0.125, 14, 8)
    : b.ink(BODY, K.flat).ball(0.4, 0.99, 0, 0.115, 0.1, 0.125, 7, 4);
  lens(b, 0.487, 0.985, 0.078, lod);
  b.ink(BLACK, K.flat).put([0.355, 1.06, 0], [0, 0.35, 0], null, (m) => (near ? m.soft(0, 0, 0, 0.09, 0.025, 0.16, 0.01) : m.box(0, 0, 0, 0.09, 0.02, 0.15))); // prettier-ignore
  bars(b, lod, 0.36, 0.99, 0.33);
  mirrors(b, lod, 0.33, 1.02, 0.2);
  winkers(b, lod, 0.46, 0.93, 0.15);
  winkers(b, lod, -0.8, 0.66, 0.12, -1);
  // tail
  b.ink(BODY, K.tail).put([-0.862, 0.715, 0], [Math.PI, 0, 0], null, (m) => m.quad([0, -0.035, 0.06], [0, -0.035, -0.06], [-0.012, 0.035, -0.055], [-0.012, 0.035, 0.055], [[-1, -1], [1, -1], [1, 1], [-1, 1]], [1, 0.2, 0])); // prettier-ignore
  b.ink(BLACK, K.dark).sheet([[[-0.7, 0.62, 0.05], [-0.7, 0.62, -0.05]], [[-0.84, 0.58, 0.075], [-0.84, 0.58, -0.075]], [[-0.93, 0.4, 0.07], [-0.93, 0.4, -0.07]]], { out: [-0.5, 0.4, 0] }); // prettier-ignore
  plate(b, -0.9, 0.46, 0.035);
}
// ---- the automatic scooter: flat floor, sharp apron ----
function scooter(b, lod) {
  const f = 0.6,
    r = -0.62,
    R = 0.25,
    near = lod > 1;
  hoop(b, f, R, 0.085, lod, 1);
  hoop(b, r, R, 0.1, lod, 1);
  guard(b, f, R, R + 0.03, 0.75, 2.7, 0.062, lod);
  guard(b, r, R, R + 0.05, 1.5, 3.05, 0.07, lod, BLACK, K.dark);
  for (const s of [1, -1])
    b.ink(DULL, K.chrome).tube(
      [
        [f, R, s * 0.078],
        [0.48, 0.62, s * 0.07],
      ],
      0.023,
      near ? 7 : 4,
    );
  // power unit on the left, silencer on the right
  b.ink(GREY, K.dark);
  block(b, lod, -0.4, 0.27, -0.12, 0.52, 0.15, 0.1, 0.05);
  block(b, lod, -0.22, 0.32, 0, 0.3, 0.16, 0.18, 0.04);
  b.ink(BLACK, K.dark).tube([[-0.25, 0.23, 0.1], [-0.36, 0.25, 0.15], [-0.8, 0.36, 0.165]], near ? [0.02, 0.05, 0.052] : 0.05, near ? 10 : 5); // prettier-ignore
  b.ink(STEEL, K.chrome).tube(
    [
      [-0.42, 0.29, 0.212],
      [-0.72, 0.36, 0.222],
    ],
    0.018,
    near ? 6 : 3,
  );
  b.tube(
    [
      [r, R, -0.14],
      [-0.5, 0.62, -0.13],
    ],
    0.026,
    near ? 7 : 4,
  );
  // apron: sections by height, a blunt wedge in plan
  const sec = (y, x, w, d, k = 0.5) => (near ? [[x, 0], [x - d * 0.12, w * 0.32], [x - d * 0.42, w * 0.72], [x - d, w], [x - d - 0.03, w * 0.96], [x - d + 0.03, w * k], [x - d + 0.05, 0]] : [[x, 0], [x - d * 0.42, w * 0.72], [x - d, w], [x - d + 0.05, 0]]).map(([a, z]) => [a, y, z]); // prettier-ignore
  b.ink(BODY, K.flat).sheet([sec(0.33, 0.4, 0.13, 0.1), sec(0.44, 0.48, 0.17, 0.17), sec(0.58, 0.58, 0.2, 0.25), sec(0.72, 0.6, 0.215, 0.26), sec(0.84, 0.52, 0.2, 0.18), sec(0.93, 0.44, 0.13, 0.1), sec(0.96, 0.4, 0.08, 0.06)], { mirror: true, out: [0.42, 0.65, 0], ink: (i, j) => (j >= (near ? 4 : 2) ? GREY : BODY), mat: (i, j) => (j >= (near ? 4 : 2) ? K.dark : K.flat) }); // prettier-ignore
  // twin lamps set into it, sloping
  for (const s of [1, -1])
    b.ink(BODY, K.head).quad([0.603, 0.665, s * 0.018], [0.562, 0.69, s * 0.128], [0.53, 0.775, s * 0.15], [0.59, 0.735, s * 0.018], [[-1, -1], [1, -1], [1, 1], [-1, 1]], [0.9, 0.25, s * 0.35]); // prettier-ignore
  // floor and what is under it
  b.ink(GREY, K.dark).box(0.14, 0.285, 0, 0.36, 0.035, 0.34);
  b.ink(BODY);
  lite(b, [rib(0.32, 0.18, 0.29, 0.15), rib(0.0, 0.17, 0.29, 0.165), rib(-0.1, 0.18, 0.32, 0.165)], lod, K.flat);
  // body under the seat, rising to the tail
  lite(b, [rib(0.0, 0.28, 0.5, 0.1), rib(-0.06, 0.29, 0.68, 0.135), rib(-0.2, 0.34, 0.735, 0.155), rib(-0.42, 0.46, 0.76, 0.15), rib(-0.66, 0.59, 0.79, 0.125), rib(-0.86, 0.69, 0.82, 0.075), rib(-0.93, 0.74, 0.815, 0.035)], lod, K.flat); // prettier-ignore
  lite(b, [rib(0.01, 0.68, 0.72, 0.08), rib(-0.1, 0.7, 0.775, 0.125), rib(-0.34, 0.73, 0.79, 0.145), rib(-0.44, 0.75, 0.83, 0.14), rib(-0.7, 0.78, 0.84, 0.115), rib(-0.8, 0.79, 0.82, 0.08)], lod, K.vinyl, { ink: () => SEAT }); // prettier-ignore
  b.ink(GREY, K.dark).tube([[-0.62, 0.79, 0.12], [-0.86, 0.86, 0.1], [-0.92, 0.865, 0], [-0.86, 0.86, -0.1], [-0.62, 0.79, -0.12]], 0.014, near ? 6 : 3); // prettier-ignore
  // handlebar pod
  near
    ? b.ink(BODY, K.flat).ball(0.4, 1.0, 0, 0.09, 0.055, 0.15, 12, 6)
    : b.ink(BODY, K.flat).ball(0.4, 1.0, 0, 0.09, 0.055, 0.15, 6, 4);
  b.ink(BLACK, K.flat).put([0.36, 1.045, 0], [0, 0.45, 0], null, (m) => m.box(0, 0, 0, 0.08, 0.015, 0.17));
  b.ink(GREY, K.dark).tube(
    [
      [0.44, 0.92, 0],
      [0.4, 1.0, 0],
    ],
    0.035,
    near ? 8 : 4,
  );
  bars(b, lod, 0.37, 1.0, 0.34, 0.035);
  mirrors(b, lod, 0.34, 1.03, 0.2, 0.21);
  winkers(b, lod, -0.86, 0.68, 0.11, -1);
  // tail
  for (const s of [1, -1]) b.ink(BODY, K.tail).quad([-0.905, 0.725, s * 0.012], [-0.862, 0.735, s * 0.072], [-0.858, 0.79, s * 0.076], [-0.93, 0.785, s * 0.012], [[0, -1], [1, -1], [1, 1], [0, 1]], [-1, 0, s * 0.45]); // prettier-ignore
  b.ink(BLACK, K.dark).sheet([[[-0.78, 0.66, 0.06], [-0.78, 0.66, -0.06]], [[-0.92, 0.6, 0.07], [-0.92, 0.6, -0.07]], [[-0.99, 0.42, 0.065], [-0.99, 0.42, -0.065]]], { out: [-0.5, 0.4, 0] }); // prettier-ignore
  plate(b, -0.965, 0.47, 0.035);
}
const word = (c) => {
  const [x, y, w, h] = c;
  return [[x, y], [x + w, y], [x + w, y + h], [x, y + h]]; // prettier-ignore
};
// everybody and everything on a bike
function aboard(b, lod, flat) {
  const hip = [-0.24, 0.89, 0],
    foot = flat ? [0.4, -0.57, 0.12] : [0.34, -0.635, 0.17];
  b.only(7, () => {
    person(b, lod, { hip, lean: 0.12, hand: [0.555, 0.155, 0.285], foot });
    // the vest of the motorbike taxi carries a number
  });
  b.only(1, () => person(b, lod, { hip: [-0.56, 0.935, 0], lean: 0.06, hand: [0.2, 0.06, 0.13], foot: [0.16, -0.6, 0.18], shirt: SHIRT2, legs: LEGS2, look: 0.35, knee: [0.6, 1, 0.55], size: 1 })); // prettier-ignore
  b.only(2, () => {
    // insulated box on the rack
    const y = 0.86,
      x = -0.72;
    b.ink(BLACK, K.dark).box(x, y - 0.02, 0, 0.42, 0.03, 0.4);
    b.ink(SHIRT2, K.vinyl);
    lod > 1 ? b.soft(x, y + 0.24, 0, 0.44, 0.44, 0.46, 0.03) : b.box(x, y + 0.02, 0, 0.44, 0.44, 0.46);
    b.ink([1, 1, 0.98], K.ink);
    const u = [[-0.17, 0.12], [0.17, 0.12], [0.17, 0.32], [-0.17, 0.32]]; // prettier-ignore
    b.quad(...u.map(([a, h]) => [x - 0.223, y + h, a]), word(cell(0, 12, 5)), [-1, 0, 0]); // prettier-ignore
    for (const s of [1, -1]) b.quad(...u.map(([a, h]) => [x + a * s, y + h, s * 0.233]), word(cell(10, 12, 6)), [0, 0, s]); // prettier-ignore
    if (lod > 1) b.ink([0.55, 0.55, 0.5], K.vinyl).box(x, y + 0.42, 0, 0.445, 0.012, 0.465);
  });
  b.only(3, () => rucksack(b, lod, hip, 0.12, [0.03, 0.035, 0.045]));
}
function distant(b, flat) {
  // a few faces, but the same outline: two wheels, sloping body, somebody leaning on the bars
  const R = flat ? 0.25 : 0.285;
  for (const x of [0.61, -0.615])
    for (const z of [1, -1]) b.ink([0.8, 1, z], K.disc).quad(...[[-1, -1], [1, -1], [1, 1], [-1, 1]].map(([u, v]) => [x + u * R, R + v * R, z * 0.03]), [[-1, -1], [1, -1], [1, 1], [-1, 1]], [0, 0, z]); // prettier-ignore
  b.ink(BLACK, K.dark).box(0, 0.2, 0, 0.62, 0.22, 0.2);
  const wedge = (x, y0, y1, w) => [[x, y0, 0], [x, y0, w], [x, y1, w * 0.8], [x, y1, 0]]; // prettier-ignore
  b.ink(BODY, K.flat).sheet(
    [wedge(0.06, flat ? 0.3 : 0.4, 0.62, 0.1), wedge(-0.25, 0.42, 0.74, 0.14), wedge(-0.88, 0.7, 0.8, 0.06)],
    { mirror: true },
  );
  b.sheet([wedge(0.6, 0.5, 0.7, 0.05), wedge(0.44, flat ? 0.3 : 0.38, 1.0, 0.17)], { mirror: true });
  b.ink(SEAT, K.vinyl).box(-0.4, 0.74, 0, 0.7, 0.05, 0.22);
  const lean = (x, y, h, l, w, k) => b.put([x, y, 0], [0, -k, 0], null, (m) => m.box(0, 0, 0, l, h, w, [0.95, 0.8])); // prettier-ignore
  b.only(7, () => {
    b.ink(SHIRT, K.cloth);
    lean(-0.24, 0.8, 0.56, 0.22, 0.38, 0.2);
    b.ink(HELMET, K.helmet).box(-0.07, 1.4, 0, 0.27, 0.25, 0.24, 0.72);
    for (const s of [1, -1]) {
      b.ink(SHIRT, K.cloth).quad([-0.1, 1.3, s * 0.2], [-0.12, 1.18, s * 0.22], [0.1, 1.02, s * 0.3], [0.12, 1.12, s * 0.29]);
      b.ink([0.38, 0.2, 0.115], K.skin).quad(
        [0.12, 1.12, s * 0.29],
        [0.1, 1.02, s * 0.3],
        [0.33, 1.0, s * 0.3],
        [0.33, 1.06, s * 0.3],
      );
      b.ink([0, 1, 1], K.cloth).quad([-0.3, 0.92, s * 0.13], [-0.26, 0.74, s * 0.16], [0.2, 0.7, s * 0.2], [0.2, 0.86, s * 0.18]);
      b.quad([0.06, 0.84, s * 0.19], [0.06, 0.28, s * 0.17], [0.2, 0.28, s * 0.17], [0.22, 0.82, s * 0.19]);
    }
  });
  b.only(1, () => {
    b.ink([0, 0, 1], K.cloth);
    lean(-0.58, 0.84, 0.56, 0.22, 0.37, 0.1);
    b.ink(HELMET, K.helmet).box(-0.49, 1.44, 0, 0.26, 0.25, 0.23, 0.72);
  });
  b.only(2, () => b.ink([0, 0, 1], K.vinyl).box(-0.72, 0.88, 0, 0.44, 0.44, 0.46));
}
export const moto = (b, lod) => (lod ? (underbone(b, lod), aboard(b, lod, false)) : distant(b, false));
export const scoot = (b, lod) => (lod ? (scooter(b, lod), aboard(b, lod, true)) : distant(b, true));
// ---- a street kitchen on a side-car ----
export function cart(b, lod) {
  const near = lod > 1,
    z0 = -0.42,
    z1 = -1.36,
    x0 = 0.62,
    x1 = -0.72,
    xm = (x0 + x1) / 2,
    zm = (z0 + z1) / 2;
  if (!lod) {
    distant(b, false);
    b.ink([0.42, 0.43, 0.43], K.flat).box(xm, 0.35, zm, x0 - x1, 0.6, z0 - z1);
    b.ink([0.5, 0.06, 0.05], K.vinyl).box(xm, 2.0, zm, 1.5, 0.12, 1.2, 0.6);
    return;
  }
  underbone(b, lod);
  b.only(7, () => person(b, lod, { hip: [-0.24, 0.89, 0], lean: 0.1, hand: [0.555, 0.155, 0.285], foot: [0.34, -0.635, 0.17], helmet: false, cap: [0.5, 0.42, 0.28] })); // prettier-ignore
  b.ink(DULL, K.chrome);
  const t = (p, r = 0.016) => b.tube(p, r, near ? 6 : 4);
  for (const x of [x0, x1]) t([[x, 0.36, 0.0], [x, 0.36, z1]]); // prettier-ignore
  for (const z of [z0, z1])
    t([
      [x0, 0.36, z],
      [x1, 0.36, z],
    ]);
  b.put([xm, 0, 0], null, null, () => hoop(b, 0, 0.26, 0.07, lod, 0)); // stands in the frame, outside
  // steel body, glass case with the goods, burner and pot
  b.ink([0.62, 0.63, 0.63], K.flat).box(xm, 0.4, zm, x0 - x1, 0.42, z0 - z1);
  b.ink([0.5, 0.5, 0.5], K.chrome).box(xm, 0.82, zm, x0 - x1 + 0.05, 0.03, z0 - z1 + 0.05);
  const g0 = x0 - 0.02,
    g1 = xm - 0.06;
  b.ink([0.5, 0.5, 0.5], K.chrome);
  for (const x of [g0, g1])
    for (const z of [z0 - 0.02, z1 + 0.02])
      t(
        [
          [x, 0.84, z],
          [x, 1.32, z],
        ],
        0.01,
      );
  b.box((g0 + g1) / 2, 1.32, zm, g0 - g1 + 0.04, 0.02, z0 - z1);
  b.ink([0.3, 0.13, 0.03], K.rough);
  for (let i = 0; i < (near ? 9 : 3); i++) near ? b.ball(g1 + 0.1 + (i % 3) * 0.17, 0.92 + (i % 2) * 0.02, zm - 0.24 + Math.floor(i / 3) * 0.24, 0.075, 0.06, 0.08, 7, 4) : b.box(g1 + 0.1 + i * 0.17, 0.86, zm, 0.13, 0.1, 0.6); // prettier-ignore
  b.ink([0.55, 0.56, 0.56], K.chrome).lathe([x1 + 0.3, 0.85, zm], 1, [[0.2, 0], [0.21, 0.24], [0.215, 0.26], [0.2, 0.28], [0.03, 0.33], [0, 0.33]], near ? 16 : 8); // prettier-ignore
  b.ink([0.12, 0.3, 0.16], K.rough).lathe(
    [x1 + 0.2, 0.42, z0 + 0.1],
    1,
    [
      [0.13, 0],
      [0.13, 0.3],
      [0.06, 0.38],
      [0, 0.4],
    ],
    near ? 12 : 6,
  );
  b.ink([1, 1, 0.98], K.ink).quad([x0 - 0.1, 0.5, z1 - 0.006], [x1 + 0.1, 0.5, z1 - 0.006], [x1 + 0.1, 0.72, z1 - 0.006], [x0 - 0.1, 0.72, z1 - 0.006], word(cell(8, 13, 8)), [0, 0, -1]); // prettier-ignore
  // parasol
  t(
    [
      [xm, 0.84, zm],
      [xm, 2.2, zm],
    ],
    0.014,
  );
  const n = near ? 16 : 8;
  b.sheet([[0.98, 1.92], [0.95, 1.99], [0.5, 2.13], [0, 2.22]].map(([r, y]) => Array.from({ length: n + 1 }, (_, k) => [xm + Math.cos((k / n) * TAU) * r, y, zm + Math.sin((k / n) * TAU) * r])), { mat: K.vinyl, ink: (i, j) => (j & 1 ? [0.6, 0.6, 0.56] : [0.5, 0.05, 0.04]), out: [xm, 1.4, zm], hardJ: Array.from({ length: n }, (_, k) => k) }); // prettier-ignore
}
// ---- tuk-tuk ----
export function tuk(b, lod) {
  const near = lod > 1,
    w = 0.63,
    s2 = [1, -1],
    t = (p, r = 0.018, o) => b.tube(p, r, near ? 7 : 4, o);
  const pan = (x, y0, y1, h) => (lod ? [[x, y0, 0], [x, y0, h * 0.8], [x, y0 + 0.05, h * 0.96], [x, mix(y0, y1, 0.5), h], [x, y1 - 0.02, h * 0.985], [x, y1, h * 0.93], [x, y1, 0]] : [[x, y0, 0], [x, y0, h], [x, y1, h * 0.95], [x, y1, 0]]); // prettier-ignore
  const roof = (x, y, k = 1) => (lod ? [[x, y - 0.13, 0.755 * k], [x, y - 0.02, 0.735 * k], [x, y + 0.05, 0.6 * k], [x, y + 0.085, 0.3 * k], [x, y + 0.095, 0]] : [[x, y - 0.12, 0.75], [x, y + 0.03, 0.62], [x, y + 0.09, 0]]); // prettier-ignore
  // nose: a cowl over the front wheel
  b.ink(BODY, K.flat);
  if (!lod) {
    b.sheet(
      [
        pan(1.42, 0.5, 0.92, 0.17),
        pan(1.15, 0.42, 0.96, 0.25),
        pan(1.1, 0.38, 0.98, 0.57),
        pan(0.9, 0.3, 0.97, 0.6),
        pan(0.5, 0.28, 0.4, 0.6),
      ],
      { mirror: true },
    );
    b.sheet([pan(0.05, 0.28, 0.85, w), pan(-1.42, 0.35, 0.95, w)], { mirror: true });
    b.ink([0, 0, 1], K.vinyl).sheet([roof(1.05, 1.82), roof(-1.4, 1.82)], { mirror: true });
    b.ink(DULL, K.chrome);
    for (const s of s2) for (const x of [0.92, 0.02, -1.34]) b.box(x, 0.8, s * 0.7, 0.05, 0.95, 0.05);
    b.ink(SHIRT, K.cloth)
      .box(0.38, 0.85, 0, 0.26, 0.55, 0.42, 0.7)
      .ink([0.02, 0.015, 0.012], K.cloth)
      .box(0.42, 1.42, 0, 0.18, 0.22, 0.16);
    b.ink([0.33, 0.02, 0.02], K.vinyl).box(-0.85, 0.8, 0, 0.7, 0.12, 1.1).box(-1.15, 0.9, 0, 0.12, 0.5, 1.1);
    b.ink(BODY, K.head).quad([1.47, 0.72, 0.09], [1.47, 0.72, -0.09], [1.47, 0.9, -0.09], [1.47, 0.9, 0.09], [[-1, -1], [1, -1], [1, 1], [-1, 1]], [1, 0, 0]); // prettier-ignore
    for (const [x, r, z] of [[1.27, 0.24, 0.04], [-0.95, 0.265, 0.6], [-0.95, 0.265, -0.6]]) b.ink(BLACK, K.disc).ink([0.66, 1, Math.sign(z)], K.disc).quad(...[[-1, -1], [1, -1], [1, 1], [-1, 1]].map(([u, v]) => [x + u * r, r + v * r, z + 0.06 * Math.sign(z)]), [[-1, -1], [1, -1], [1, 1], [-1, 1]], [0, 0, Math.sign(z)]); // prettier-ignore
    return;
  }
  // a flat front the width of the seat, the lamp on a snout in the middle
  b.sheet([pan(1.43, 0.58, 0.88, 0.11), pan(1.38, 0.52, 0.93, 0.165), pan(1.24, 0.47, 0.955, 0.2), pan(1.15, 0.43, 0.965, 0.28), pan(1.12, 0.4, 0.97, 0.43), pan(1.08, 0.38, 0.985, 0.55), pan(1.02, 0.36, 0.995, 0.6), pan(0.9, 0.34, 0.97, 0.6)], { mirror: true, out: [1.0, 0.7, 0] }); // prettier-ignore
  guard(b, 1.27, 0.24, 0.3, 0.2, 2.9, 0.1, lod);
  // floor and the tub of the passengers
  b.box(0.45, 0.28, 0, 1.0, 0.07, 1.16);
  b.sheet([pan(0.08, 0.27, 0.66, w - 0.02), pan(0.02, 0.26, 0.74, w), pan(-0.35, 0.26, 0.8, w + 0.02), pan(-0.75, 0.28, 0.88, w + 0.03), pan(-1.2, 0.3, 0.93, w + 0.02), pan(-1.42, 0.34, 0.94, w)], { mirror: true, out: [-0.7, 0.55, 0], mat: (i, j) => (j < 5 ? K.flat : -1) }); // prettier-ignore
  b.quad([-1.42, 0.34, w - 0.03], [-1.42, 0.34, 0.03 - w], [-1.42, 0.94, 0.05 - w], [-1.42, 0.94, w - 0.05], null, [-1, 0, 0]);
  // polished strips along the flank, painted panel between
  b.ink(STEEL, K.chrome);
  for (const s of s2) {
    t(
      [
        [0.04, 0.42, s * (w + 0.015)],
        [-1.42, 0.46, s * (w + 0.025)],
      ],
      0.011,
    );
    t(
      [
        [0.02, 0.75, s * w],
        [-0.75, 0.89, s * (w + 0.02)],
        [-1.42, 0.95, s * w],
      ],
      0.016,
    );
  }
  b.ink([0.62, 0.44, 0.04], K.flat);
  for (const s of s2) b.quad([-0.12, 0.5, s * (w + 0.014)], [-1.3, 0.53, s * (w + 0.026)], [-1.3, 0.78, s * (w + 0.026)], [-0.12, 0.68, s * (w + 0.012)], null, [0, 0, s]); // prettier-ignore
  b.ink([1, 1, 1], K.flat);
  for (const s of s2) b.quad([-0.17, 0.53, s * (w + 0.018)], [-1.25, 0.56, s * (w + 0.03)], [-1.25, 0.75, s * (w + 0.03)], [-0.17, 0.655, s * (w + 0.016)], null, [0, 0, s]); // prettier-ignore
  // benches
  b.ink([0.36, 0.02, 0.022], K.vinyl);
  block(b, lod, -0.78, 0.86, 0, 0.52, 0.13, 1.12, 0.04);
  b.put([-1.12, 1.16, 0], [0, 0.16, 0], null, () => block(b, lod, 0, 0, 0, 0.12, 0.52, 1.1, 0.04));
  block(b, lod, 0.36, 0.72, 0, 0.4, 0.12, 0.8, 0.035);
  b.ink(BODY, K.flat).box(0.36, 0.34, 0, 0.36, 0.33, 0.74);
  // roof, with a fringe
  const xs = near ? [1.1, 1.06, 0.95, 0.4, -0.2, -0.8, -1.3, -1.44, -1.48] : [1.1, 0.95, -0.2, -1.3, -1.48];
  b.ink([0, 0, 1], K.vinyl).sheet(xs.map((x, i) => roof(x, 1.86 - (i === 0 || i === xs.length - 1 ? 0.07 : Math.abs(x + 0.2) * 0.03), i === 0 || i === xs.length - 1 ? 0.97 : 1)), { mirror: true, out: [-0.2, 1.5, 0] }); // prettier-ignore
  b.ink([0.55, 0.4, 0.05], K.vinyl);
  const fr = near ? 22 : 8;
  for (const s of s2) b.sheet(Array.from({ length: fr + 1 }, (_, i) => { const x = mix(1.06, -1.44, i / fr), y = 1.74 - Math.abs(x + 0.2) * 0.03; return [[x, y, s * 0.758], [x, y - (i & 1 ? 0.075 : 0.045), s * 0.76]]; }), { out: [-0.2, 1.7, 0] }); // prettier-ignore
  // chromed frame
  b.ink(STEEL, K.chrome);
  for (const s of s2) {
    t(
      [
        [0.95, 0.98, s * 0.5],
        [0.86, 1.78, s * 0.68],
      ],
      0.02,
    );
    t(
      [
        [0.06, 0.74, s * w],
        [0.04, 1.8, s * 0.7],
      ],
      0.02,
    );
    t(
      [
        [-1.38, 0.94, s * (w - 0.02)],
        [-1.4, 1.78, s * 0.7],
      ],
      0.02,
    );
    t(
      [
        [0.02, 1.14, s * 0.665],
        [-0.7, 1.17, s * 0.68],
        [-1.39, 1.17, s * 0.655],
      ],
      0.016,
    );
    t(
      [
        [1.06, 1.77, s * 0.73],
        [-1.44, 1.77, s * 0.73],
      ],
      0.014,
    );
    t(
      [
        [1.32, 0.96, s * 0.19],
        [1.24, 0.3, s * 0.1],
      ],
      0.022,
    );
    // a step on either side
    t(
      [
        [0.75, 0.24, s * 0.66],
        [0.08, 0.24, s * 0.68],
      ],
      0.018,
    );
  }
  t(
    [
      [0.95, 0.99, 0.5],
      [0.95, 0.99, -0.5],
    ],
    0.02,
  );
  t(
    [
      [0.87, 1.74, 0.67],
      [0.87, 1.74, -0.67],
    ],
    0.018,
  );
  // bumpers with their loops
  t(
    [
      [1.42, 0.42, 0.34],
      [1.6, 0.44, 0.26],
      [1.62, 0.45, 0],
      [1.6, 0.44, -0.26],
      [1.42, 0.42, -0.34],
    ],
    0.022,
  );
  t(
    [
      [-1.44, 0.42, 0.56],
      [-1.56, 0.42, 0.44],
      [-1.56, 0.42, -0.44],
      [-1.44, 0.42, -0.56],
    ],
    0.024,
  );
  // screen, wiper, sign over it
  b.ink([1, 0.5, 0.5], K.pane).quad([0.955, 1.0, 0.49], [0.955, 1.0, -0.49], [0.88, 1.72, -0.64], [0.88, 1.72, 0.64], [[-1, 0], [1, 0], [1, 1], [-1, 1]], [1, 0.1, 0]); // prettier-ignore
  b.ink([1, 1, 1], K.sign);
  const [ux, uy, uw, uh] = [2, 0, 1, 1]; // from two on: the short word
  b.quad([1.0, 1.93, 0.24], [1.0, 1.93, -0.24], [0.98, 2.05, -0.24], [0.98, 2.05, 0.24], [[ux, uy], [ux + uw, uy], [ux + uw, uy + uh], [ux, uy + uh]], [1, 0.1, 0]); // prettier-ignore
  b.ink(BLACK, K.dark).box(0.94, 1.91, 0, 0.08, 0.13, 0.5);
  // lamps: one big one, two small ones, a row of colours along the roof
  b.ink(STEEL, K.chrome).lathe(
    [1.44, 0.82, 0],
    0,
    [
      [0.05, -0.06],
      [0.112, 0],
      [0.118, 0.045],
      [0.1, 0.05],
    ],
    near ? 16 : 8,
  );
  lens(b, 1.485, 0.82, 0.1, lod);
  for (const s of s2) {
    // two small lamps and the indicators on the front
    b.ink(STEEL, K.chrome).lathe([1.1, 0.82, s * 0.4], 0, [[0.05, -0.02], [0.07, 0.02], [0.072, 0.045], [0.06, 0.05]], near ? 12 : 6); // prettier-ignore
    lens(b, 1.145, 0.82, 0.062, lod, K.head, 1, s * 0.4, 0.012);
    b.ink([0.55, 0.2, 0.02], K.flat).ball(1.09, 0.66, s * 0.47, 0.035, 0.035, 0.04, near ? 8 : 5, 4);
    b.ink([1, 1, 1], K.tail).quad([-1.435, 0.6, s * 0.36], [-1.435, 0.6, s * 0.58], [-1.435, 0.76, s * 0.58], [-1.435, 0.76, s * 0.36], [[-1, -1], [1, -1], [1, 1], [-1, 1]], [-1, 0, 0]); // prettier-ignore
    b.ink([1, 1, 1], K.neon).box(-0.18, 1.735, s * 0.742, 2.4, 0.022, 0.014);
  }
  b.ink([1, 1, 1], K.neon).box(1.075, 1.75, 0, 0.014, 0.022, 1.36);
  plate(b, -1.436, 0.62);
  // wheels
  b.put([1.27, 0, 0], null, null, () => hoop(b, 0, 0.24, 0.11, lod, 1));
  b.ink(BLACK, K.dark);
  for (const s of s2) {
    b.put([-0.95, 0, s * 0.57], null, null, () => hoop(b, 0, 0.265, 0.14, lod, 1));
    b.box(-1.36, 0.1, s * 0.56, 0.012, 0.24, 0.16);
  }
  // handlebar and driver
  bars(b, lod, 0.9, 1.05, 0.3, 0.05);
  if (near) mirrors(b, lod, 0.95, 1.2, 0.42, 0.12);
  b.only(10, () => person(b, lod, { hip: [0.36, 0.86, 0], lean: 0.04, hand: [0.46, 0.24, 0.27], foot: [0.36, -0.51, 0.2], helmet: false, shirt: [0.2, 0.32, 0.5], legs: [0.025, 0.03, 0.045] })); // prettier-ignore
  b.only(1, () => {
    person(b, lod, { hip: [-0.76, 1.0, 0.29], lean: -0.05, hand: [0.28, 0.05, 0.12], foot: [0.45, -0.62, 0.1], helmet: false, shirt: SHIRT2, legs: LEGS2, look: -0.4 }); // prettier-ignore
    person(b, lod, { hip: [-0.76, 1.0, -0.27], lean: -0.06, hand: [0.3, 0.1, 0.1], foot: [0.42, -0.62, 0.1], helmet: false, shirt: [0.5, 0.44, 0.34], legs: [0.05, 0.06, 0.1], look: 0.3, long: 1 }); // prettier-ignore
  });
}
