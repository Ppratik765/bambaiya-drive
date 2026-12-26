// Buses and lorries. One hull serves four kinds of bus: the vertex stage stretches it to height and leans its nose back, and shade-big.js
// paints windows, doors, lamps and boards where the table STYLES says. What only one kind carries hangs on its variant.
import { mix } from './mesh.js';
import { K } from './kinds.js';
import { wheel } from './cars.js';
import { cell } from './ink.js';
const BLACK = [0.013, 0.013, 0.014],
  GREY = [0.05, 0.05, 0.052],
  STEEL = [0.6, 0.6, 0.6],
  BODY = [1, 1, 1],
  FACE = [1, 0, 0],
  SIDE = [0, 0, 0],
  BACK = [2, 0, 0],
  ROOF = [3, 0, 0],
  BOX = [4, 0, 0];
const s2 = [1, -1];
// An upright shell on a rounded outline: x0 front, x1 rear, w half the width; rows [height, how far drawn in], from the sill to the roof
function hull(b, lod, { x0, x1, w, rows, r = 0.24, r1 = 0.14, bow = 0.12, n = 5 }) {
  const near = lod > 1,
    arc = near ? 4 : lod ? 2 : 1,
    zc = w - r,
    zb = w - r1,
    xa = x0 - bow - r,
    out = [], // [x, z, way outwards x, z, what it belongs to]
    q = (a) => (a * Math.PI) / 2;
  for (const f of near ? [0, 0.4, 0.75, 1] : [0, 1]) out.push([x0 - bow * f * f, f * zc, 1, (f * bow * 2) / w, FACE]);
  for (let i = 1; i <= arc; i++) out.push([xa + Math.cos(q(i / arc)) * r, zc + Math.sin(q(i / arc)) * r, Math.cos(q(i / arc)), Math.sin(q(i / arc)), i <= arc / 2 ? FACE : SIDE]); // prettier-ignore
  for (let i = 1; i < (lod ? n : 1); i++) out.push([mix(xa, x1 + r1, i / n), w, 0, 1, SIDE]);
  for (let i = 0; i <= arc; i++) out.push([x1 + r1 - Math.sin(q(i / arc)) * r1, zb + Math.cos(q(i / arc)) * r1, -Math.sin(q(i / arc)), Math.cos(q(i / arc)), i <= arc / 2 ? SIDE : BACK]); // prettier-ignore
  out.push([x1, 0, -1, 0, BACK]);
  const P = rows.map(([y, k]) => out.map(([x, z, a, c]) => [x - a * k, y, z < 1e-3 ? 0 : Math.max(z - c * k, 0)])),
    top = rows[rows.length - 1];
  P.push(P[P.length - 1].map(([x, , z]) => [x, top[0] + 0.02, z * 0.5]));
  P.push(P[P.length - 2].map(([x]) => [x, top[0] + 0.03, 0]));
  const I = rows.length;
  b.sheet(P, { mat: K.flank, ink: (i, j) => (i >= I - 2 ? ROOF : out[j + 1][4]), mirror: true, out: [(x0 + x1) / 2, 1.4, 0] });
}
// the hollow a wheel turns in
function well(b, x, r, R, w, lod) {
  if (!lod) return;
  for (const s of s2)
    b.ink(BLACK, K.dark).lathe([x, r, 0], 2, [[R, s * (w - 0.004)], [R, s * (w - 0.55)], [0, s * (w - 0.55)]], lod > 1 ? 14 : 8, { arc: [-0.4, Math.PI + 0.4], out: s * (lod ? -1 : 1) }); // prettier-ignore
}
const plates = (b, xf, yf, xr, yr) => {
  for (const [x, y, s] of [[xf, yf, 1], [xr, yr, -1]]) b.ink(BODY, K.plate).quad([x, y, s * 0.2], [x, y, -s * 0.2], [x, y + 0.11, -s * 0.2], [x, y + 0.11, s * 0.2], [[0, 0], [1, 0], [1, 1], [0, 1]], [s, 0, 0]); // prettier-ignore
};
// glass on an arm, out to one side of the nose
function mirror(b, lod, s, a, c, size = [0.05, 0.42, 0.22]) {
  const near = lod > 1;
  b.ink(BLACK, K.dark).tube([a, [c[0], a[1] + 0.02, mix(a[2], c[2], 0.9)], [c[0], c[1] + size[1] * 0.4, c[2]]].map(([x, y, z]) => [x, y, z * s]), 0.018, near ? 6 : 3); // prettier-ignore
  near
    ? b.soft(c[0], c[1], c[2] * s, 0.1, size[1], size[2], 0.035)
    : b.box(c[0], c[1] - size[1] / 2, c[2] * s, 0.1, size[1], size[2]);
  if (!near) return;
  const x = c[0] - 0.052,
    h = size[1] / 2 - 0.03,
    g = size[2] / 2 - 0.025,
    z = c[2] * s;
  b.ink(BODY, K.mirror).quad(
    [x, c[1] - h, z - g],
    [x, c[1] - h, z + g],
    [x, c[1] + h, z + g],
    [x, c[1] + h, z - g],
    [
      [-1, -1],
      [1, -1],
      [1, 1],
      [-1, 1],
    ],
    [-1, 0, 0],
  );
}
export const BUS = { L: 11.9, W: 2.5, front: 5.95, rear: -5.95, axles: [3.45, -2.55], r: 0.48, R: 0.62 };
export function bus(b, lod) {
  const near = lod > 1,
    { front, rear, axles, r, R } = BUS,
    w = BUS.W / 2;
  hull(b, lod, {
    x0: front,
    x1: rear,
    w, // prettier-ignore
    rows: lod ? (near ? [[0.32, 0.05], [0.4, 0], [1.0, 0], [1.7, 0.004], [2.5, 0.025], [2.74, 0.05], [2.9, 0.1], [3.0, 0.18], [3.05, 0.32]] : [[0.34, 0.02], [1.0, 0], [2.6, 0.03], [2.9, 0.1], [3.05, 0.3]]) : [[0.34, 0], [2.7, 0.03], [3.05, 0.25]], // prettier-ignore
  });
  b.ink(BLACK, K.dark).box(0, 0.24, 0, 11.3, lod ? 0.2 : 0.14, 2.1);
  for (const x of axles) {
    well(b, x, r, R, w, lod);
    for (const s of s2) wheel(b, x, r, s * (w - (x > 0 ? 0.17 : 0.3)), x > 0 ? 0.27 : 0.54, lod, [0, 14, 24][lod], 0.62);
  }
  if (!lod) return;
  plates(b, front + 0.02, 0.44, rear - 0.012, 0.62);
  // old: a steel bumper, ventilators on the roof, a rack of steps at the back
  b.only(1, () => {
    b.ink([0.55, 0.52, 0.42], K.flat);
    for (const [y, h] of near ? [[0.4, 0.17]] : [[0.42, 0.15]]) // prettier-ignore
      b.sheet([y - h / 2, y - h / 4, y + h / 4, y + h / 2].map((q, i) => [[front + 0.06 + (i % 3 ? 0.05 : 0), q, 0], [front + 0.02 + (i % 3 ? 0.05 : 0), q, 0.7], [front - 0.1 + (i % 3 ? 0.05 : 0), q, 1.1], [front - 0.36, q, 1.27 + (i % 3 ? 0.03 : 0)]]), { mirror: true, out: [5, y, 0] }); // prettier-ignore
    b.ink([0.42, 0.4, 0.34], K.flat);
    for (const x of near ? [3.4, 1.2, -1, -3.2] : [2.3, -2.1]) near ? b.soft(x, 3.1, 0, 0.62, 0.11, 0.62, 0.04) : b.box(x, 3.05, 0, 0.62, 0.11, 0.62); // prettier-ignore
    if (near) {
      b.ink([0.3, 0.3, 0.3], K.dark);
      for (const z of [-0.95, -0.62]) b.tube([[rear - 0.05, 1.1, z], [rear - 0.06, 2.95, z], [rear + 0.2, 3.1, z]], 0.014, 5); // prettier-ignore
      for (let i = 0; i < 6; i++)
        b.tube(
          [
            [rear - 0.055, 1.25 + i * 0.29, -0.95],
            [rear - 0.055, 1.25 + i * 0.29, -0.62],
          ],
          0.012,
          4,
        );
    }
    b.ink(BLACK, K.dark).tube(
      [
        [rear + 0.3, 0.3, 0.7],
        [rear - 0.1, 0.28, 0.7],
      ],
      0.05,
      near ? 8 : 4,
    );
  });
  // air conditioning on the roof
  b.only(2, () => {
    b.ink([0.5, 0.51, 0.52], K.flat);
    near ? b.soft(-0.6, 3.13, 0, 3.1, 0.2, 1.75, 0.07) : b.box(-0.6, 3.03, 0, 3.1, 0.2, 1.75, 0.95);
    if (near) {
      b.ink([0.03, 0.03, 0.03], K.dark);
      for (const x of [-1.5, -0.6, 0.3]) for (const z of [-0.42, 0.42]) b.lathe([x, 3.2, z], 1, [[0.27, 0.03], [0.25, 0.035], [0, 0.01]], 12, { out: 1 }); // prettier-ignore
    }
  });
  b.only(3, () => {
    b.ink(BODY, K.flat);
    const row = (x, h) => [[x, 3.0, 1.02], [x, 3.0 + h * 0.8, 0.98], [x, 3.0 + h, 0.8], [x, 3.0 + h, 0]]; // prettier-ignore
    b.sheet([row(4.6, 0.05), row(4.2, 0.24), row(-4.4, 0.24), row(-4.9, 0.05)], { mirror: true, hardJ: [1], out: [0, 2.8, 0] });
  });
  b.only(4, () => {
    b.ink([0.45, 0.46, 0.47], K.flat);
    near ? b.soft(-1.4, 3.09, 0, 2.6, 0.12, 1.7, 0.05) : b.box(-1.4, 3.03, 0, 2.6, 0.12, 1.7);
    // long mirrors hanging down in front of the glass
    for (const s of s2) {
      b.ink(BLACK, K.dark).tube([[5.3, 2.95, s * 1.12], [5.9, 2.93, s * 1.25], [6.22, 2.75, s * 1.3], [6.25, 2.55, s * 1.3]], [0.03, 0.035, 0.03, 0.03], near ? 7 : 4); // prettier-ignore
      near ? b.soft(6.24, 2.3, s * 1.3, 0.12, 0.5, 0.24, 0.05) : b.box(6.24, 2.05, s * 1.3, 0.12, 0.5, 0.24);
      if (near) b.ink(BODY, K.mirror).quad([6.175, 2.08, s * 1.3 - 0.09], [6.175, 2.08, s * 1.3 + 0.09], [6.175, 2.52, s * 1.3 + 0.09], [6.175, 2.52, s * 1.3 - 0.09], [[-1, -1], [1, -1], [1, 1], [-1, 1]], [-1, 0, 0]); // prettier-ignore
    }
  });
  for (const v of [1, 2, 3])
    b.only(v, () => {
      for (const s of s2) mirror(b, lod, s, [5.7, 2.2, 1.16], [5.98, 1.85, 1.42]);
    });
  // wipers at the foot of each windscreen
  if (near)
    [1.38, 1.08, 0.98, 1.2].forEach((y, i) =>
      b.only(i + 1, () => {
        b.ink(BLACK, K.dark);
        for (const s of s2) {
          const z = i === 0 ? s : 1; // the old one's part at the post, the others' lie side by side
          b.tube([[front + 0.03, y + 0.05, s * 0.55 - z * 0.45], [front, y + 0.08, s * 0.55], [front - 0.04, y + 0.06, s * 0.55 + z * 0.43]], 0.012, 4); // prettier-ignore
          b.tube([[front + 0.03, y - 0.06, s * 0.6], [front + 0.02, y + 0.08, s * 0.55]], 0.014, 4); // prettier-ignore
        }
      }),
    );
}
// ---- six-wheel lorry, cab over the engine ----
export const LORRY = { front: 3.6, back: 1.78, rear: -3.6, axles: [2.62, -1.85], r: 0.42, R: 0.53 };
const word = ([x, y, w, h], flip) => (flip ? [[x + w, y], [x, y], [x, y + h], [x + w, y + h]] : [[x, y], [x + w, y], [x + w, y + h], [x, y + h]]); // prettier-ignore
export function truck(b, lod) {
  const near = lod > 1,
    { front, back, rear, axles, r, R } = LORRY,
    w = 1.06;
  hull(b, lod, {
    x0: front,
    x1: back,
    w,
    r: 0.2,
    r1: 0.1,
    bow: 0.07,
    n: 2, // prettier-ignore
    rows: near ? [[0.5, 0.04], [0.56, 0], [1.1, 0], [1.42, 0.01], [2.12, 0.075], [2.26, 0.12], [2.35, 0.2], [2.39, 0.32]] : lod ? [[0.52, 0], [1.42, 0.01], [2.2, 0.09], [2.39, 0.28]] : [[0.52, 0], [1.42, 0], [2.39, 0.2]], // prettier-ignore
  });
  // frame, tank, battery box, mudguards, lamps behind
  b.ink(BLACK, K.dark).box(-0.2, 0.58, 0, 6.9, 0.22, 0.86);
  if (lod) {
    for (const s of s2) {
      b.ink(GREY, K.dark);
      near ? b.soft(0.55, 0.56, s * 0.8, 0.95, 0.42, 0.46, 0.06) : b.box(0.55, 0.36, s * 0.8, 0.95, 0.4, 0.46);
      // rail against cyclists falling under
      b.ink(STEEL, K.chrome)
        .box(-0.55, 0.52, s * 1.06, 0.85, 0.05, 0.03)
        .box(-0.55, 0.68, s * 1.06, 0.85, 0.05, 0.03);
      b.ink(BLACK, K.dark).box(-2.6, 0.2, s * 0.84, 0.015, 0.5, 0.5);
      b.ink(BODY, K.tail).quad([rear - 0.03, 0.62, s * 0.62], [rear - 0.03, 0.62, s * 1.02], [rear - 0.03, 0.76, s * 1.02], [rear - 0.03, 0.76, s * 0.62], [[-1, -1], [1, -1], [1, 1], [-1, 1]], [-1, 0, 0]); // prettier-ignore
      mirror(b, lod, s, [3.35, 2.05, 1.0], [3.62, 1.78, 1.28], [0.05, 0.38, 0.2]);
    }
    b.ink([0.35, 0.35, 0.34], K.dark).box(rear - 0.02, 0.5, 0, 0.05, 0.12, 2.1);
    b.ink(BLACK, K.dark).tube(
      [
        [1.2, 0.34, 0.5],
        [0.2, 0.32, 0.66],
        [-0.1, 0.3, 1.0],
      ],
      0.045,
      near ? 8 : 4,
    );
    plates(b, front + 0.02, 0.56, rear - 0.05, 0.44);
    if (near)
      for (const s of s2) b.ink(BLACK, K.dark).tube([[front + 0.02, 1.44, s * 0.35], [front - 0.01, 1.47, s * 0.86]], 0.011, 4); // prettier-ignore
  }
  for (const x of axles) {
    if (x > 0) well(b, x, r, R, w, lod);
    for (const s of s2) wheel(b, x, r, s * (x > 0 ? 0.92 : 0.8), x > 0 ? 0.24 : 0.5, lod, [0, 14, 24][lod], 0.62);
  }
  const x0 = 1.66,
    x1 = rear,
    xm = (x0 + x1) / 2,
    len = x0 - x1;
  // 1: a closed box, lettered on the sides, doors with their bars behind
  b.only(1, () => {
    b.ink(BOX, K.flank);
    const y0 = 0.86,
      y1 = 3.12,
      z = 1.15;
    for (const s of s2) b.quad([x0, y0, s * z], [x1, y0, s * z], [x1, y1, s * z], [x0, y1, s * z], null, [0, 0, s]);
    b.quad([x0, y0, z], [x0, y0, -z], [x0, y1, -z], [x0, y1, z], null, [1, 0, 0]);
    b.quad([x1, y0, z], [x1, y0, -z], [x1, y1, -z], [x1, y1, z], null, [-1, 0, 0]);
    b.quad([x0, y1, z], [x0, y1, -z], [x1, y1, -z], [x1, y1, z], null, [0, 1, 0]);
    if (!lod) return;
    b.ink([0.42, 0.43, 0.44], K.flat);
    for (const s of s2) {
      b.box(xm, y1 - 0.02, s * z, len + 0.04, 0.05, 0.05).box(xm, y0 - 0.05, s * z, len + 0.04, 0.09, 0.05);
      for (const x of [x0, x1]) b.box(x, y0, s * z, 0.05, y1 - y0, 0.05);
      if (near) b.ink([0.55, 0.55, 0.55], K.chrome).tube([[x1 - 0.04, y0 + 0.05, s * 0.32], [x1 - 0.04, y1 - 0.06, s * 0.32]], 0.016, 5).ink([0.42, 0.43, 0.44], K.flat); // prettier-ignore
    }
    for (const x of [x0, x1]) b.box(x, y1 - 0.02, 0, 0.05, 0.05, 2 * z);
  });
  // 2: high-sided bed, goods under a tarpaulin
  b.only(2, () => {
    b.ink(BODY, K.flat);
    for (const s of s2) {
      b.box(xm, 0.86, s * 1.12, len, 0.62, 0.05);
      if (lod)
        for (let i = 0; i < (near ? 7 : 4); i++)
          b.box(mix(x0 - 0.05, x1 + 0.05, i / (near ? 6 : 3)), 0.86, s * 1.15, 0.07, 1.42, 0.05);
      for (const y of lod ? [1.62, 1.84, 2.06, 2.26] : [1.9]) b.box(xm, y, s * 1.12, len, lod ? 0.075 : 0.4, 0.035);
    }
    b.box(x0, 0.86, 0, 0.05, 1.45, 2.24).box(x1, 0.86, 0, 0.05, 0.62, 2.24);
    b.ink([0.1, 0.13, 0.17], K.rough);
    const n = near ? 9 : lod ? 5 : 2,
      hump = (x, i) => [[x, 1.45, 1.08], [x, 2.28 + 0.05 * Math.sin(i * 2.4), 1.07], [x, 2.5 + 0.09 * Math.sin(i * 1.7), 0.7], [x, 2.62 + 0.08 * Math.sin(i * 2.9), 0]]; // prettier-ignore
    b.sheet(
      Array.from({ length: n + 1 }, (_, i) => hump(mix(x0 - 0.08, x1 + 0.12, i / n), i)),
      { mirror: true, out: [xm, 1.2, 0] },
    );
    b.quad([x1 + 0.12, 1.4, 1.07], [x1 + 0.12, 1.4, -1.07], [x1 + 0.12, 2.5, -0.75], [x1 + 0.12, 2.5, 0.75], null, [-1, 0, 0]);
    if (near) {
      b.ink([0.45, 0.4, 0.28], K.dark);
      for (let i = 1; i < 6; i++) {
        const x = mix(x0, x1, i / 6);
        b.tube([[x, 1.5, 1.17], [x + 0.03, 2.33, 1.1], [x + 0.05, 2.62, 0.6], [x, 2.72, 0], [x - 0.05, 2.62, -0.6], [x - 0.03, 2.33, -1.1], [x, 1.5, -1.17]], 0.009, 3); // prettier-ignore
      }
    }
  });
  // 3: refuse lorry: ribbed barrel, a hopper behind with what the last street left
  b.only(3, () => {
    const g = [0.02, 0.2, 0.09];
    b.ink(g, K.flat);
    const sec = (x, y, z, k = 1) => [[x, 0.86, z * 0.96], [x, 1.3, z], [x, y - 0.32, z], [x, y - 0.08, z * 0.86 * k], [x, y, z * 0.55], [x, y + 0.03, 0]]; // prettier-ignore
    b.sheet([sec(x0, 2.6, 1.05), sec(x0 - 0.12, 2.78, 1.12), sec(-0.8, 2.84, 1.14), sec(-2.1, 2.8, 1.13), sec(-2.3, 2.74, 1.1)], { mirror: true, out: [-0.3, 1.8, 0] }); // prettier-ignore
    b.quad([x0, 0.86, 1], [x0, 0.86, -1], [x0, 2.55, -0.9], [x0, 2.55, 0.9], null, [1, 0, 0]);
    const cheek = (x, y0, y1, z) => [[x, y0, 0], [x, y0, z], [x, y1, z], [x, y1, 0]]; // prettier-ignore
    b.ink([0.62, 0.35, 0.02], K.flat).sheet([cheek(-2.3, 0.7, 2.7, 1.13), cheek(-2.9, 0.66, 2.62, 1.13), cheek(-3.4, 0.72, 2.2, 1.12), cheek(-3.62, 0.85, 1.75, 1.1)], { mirror: true, hardJ: [1, 2], out: [-2.9, 1.5, 0] }); // prettier-ignore
    b.ink([0.015, 0.015, 0.016], K.dark).quad([-3.66, 1.12, 0.92], [-3.66, 1.12, -0.92], [-3.52, 1.95, -0.92], [-3.52, 1.95, 0.92], null, [-1, 0.2, 0]); // prettier-ignore
    if (!lod) return;
    if (near)
      for (let i = 0; i < 5; i++) for (const s of s2) b.ink(g, K.flat).box(1.2 - i * 0.72, 0.95, s * 1.135, 0.07, 1.55, 0.05);
    for (let i = 0; i < (near ? 9 : 4); i++) {
      const k = (Math.sin(i * 91.7) * 43758.5) % 1;
      b.ink(i % 3 ? [0.02, 0.021, 0.024] : [0.35, 0.36, 0.34], K.rough).ball(-3.52 - 0.1 * Math.abs(k), 1.16 + (i % 3) * 0.17, -0.7 + i * (near ? 0.18 : 0.42), 0.17, 0.17, 0.2, near ? 8 : 5, near ? 5 : 3); // prettier-ignore
    }
    b.ink([0.6, 0.6, 0.58], K.flat);
    for (const s of s2) b.box(-3.68, 0.92, s * 0.55, 0.03, 0.14, 0.7);
    b.ink([0.7, 0.3, 0.02], K.neon).box(-3.3, 2.36, 0, 0.1, 0.06, 0.4);
  });
  if (lod)
    b.only(1, () => {
      for (const s of s2) {
        const X = s > 0 ? [-2.9, 0.4] : [0.4, -2.9];
        b.ink([1, 1, 0.98], K.ink).quad([X[0], 1.75, s * 1.156], [X[1], 1.75, s * 1.156], [X[1], 2.3, s * 1.156], [X[0], 2.3, s * 1.156], word(cell(0, 10, 8)), [0, 0, s]); // prettier-ignore
      }
    });
}
// ---- what the shader has to know, by variant. Rows:
//  0  windows: sill, top, spacing, half a post        1  from x, to x, style (1 old, 2 cooled, 3 electric, 4 coach, 5 cab of a lorry), lamp style
//  2  doors on the kerb side: middle, half width, twice    3  door top, floor, ceiling, light kept out by the glass
//  4  windscreen: foot, top, half width; middle of the board over it      5  headlamp: out from the middle, height, half sizes      6  tail lamp
//  7  rear window: foot, top, half width; where the lower colour ends     8  stretch in height above 1 m, lean of the nose, line of the skirts, half the board
const OLD = [[1.52, 2.42, 0.98, 0.055], [4.35, -5.55, 1, 1], [4.95, 0.44, -0.2, 0.62], [2.5, 0.95, 2.86, 1], [1.38, 2.42, 1.08, 2.66], [0.86, 0.79, 0.26, 0.13], [1.03, 1.0, 0.1, 0.22], [1.6, 2.4, 0.95, 1.36], [0.99, 0.05, 0.78, 0.62]], // prettier-ignore
  COOL = [[1.38, 2.5, 1.42, 0.035], [4.25, -5.6, 2, 2], [4.93, 0.52, -0.1, 0.6], [2.5, 0.72, 2.9, 0.4], [1.08, 2.42, 1.12, 2.72], [0.9, 0.76, 0.24, 0.12], [1.05, 1.1, 0.09, 0.3], [1.75, 2.5, 0.95, 1.12], [1.05, 0.16, 0.8, 0.8]], // prettier-ignore
  ELEC = [[1.18, 2.56, 1.62, 0.02], [4.25, -5.7, 3, 3], [4.93, 0.56, 0.0, 0.66], [2.52, 0.5, 2.92, 0.36], [0.98, 2.56, 1.16, 2.86], [0.94, 0.72, 0.2, 0.075], [1.09, 1.35, 0.055, 0.42], [1.75, 2.5, 0.98, 0.7], [1.08, 0.3, 0.62, 0.86]], // prettier-ignore
  COACH = [[1.95, 3.0, 1.75, 0.018], [4.7, -5.6, 4, 3], [4.98, 0.42, -0.6, 0.4], [2.65, 1.45, 3.3, 0.2], [1.28, 3.2, 1.16, 3.42], [0.93, 0.74, 0.22, 0.13], [1.06, 1.15, 0.09, 0.36], [2.3, 3.05, 0.95, 1.25], [1.27, 0.42, 1.28, 0]], // prettier-ignore
  CAB = [[1.42, 2.1, 9, 0.02], [3.32, 1.98, 5, 1], [0, 0, 0, 0], [2.1, 0.9, 2.25, 0.62], [1.45, 2.14, 0.9, 9], [0.78, 0.88, 0.22, 0.105], [9, 9, 0, 0], [1.6, 2.1, 0.6, 0.72], [1, 0.12, 0.6, 0]]; // prettier-ignore
const pad = (R) => R.flatMap((r) => r.map((q) => [...q, 0, 0, 0, 0].slice(0, 4)));
export const STYLES = { bus: pad([OLD, COOL, ELEC, COACH]), truck: pad([CAB, CAB, CAB, CAB]) };
