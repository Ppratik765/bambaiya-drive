// The temple precinct: ordination hall, terrace with the golden bell, the scripture tower and the pantheon, side halls, towers, gallery.
import { P, CUT, redent, square, ring } from './make.js';
import { thai, skirt, pitch, ceiling, dip } from './roof.js';
import { chedi, prang, prasat, folded, small, needle } from './spire.js';
import {
  pillar,
  bracket,
  around,
  opening,
  steps,
  balustrade,
  giant,
  bearer,
  porter,
  lion,
  sala,
  pot,
  WHITE,
  MARBLE,
} from './parts.js';
import { CLOISTER, GATES, PRANGS, SALAS } from './plan.js';
const W = 0xffffff,
  PI = Math.PI;
const G0 = 0.3; // the paved court lies this much above the streets

// ---- ordination hall ----
export function ordination(m) {
  const f = m.fine;
  m.at(-4124.1, 707.8, 0.058, G0);
  const tiers = [
    [4.4, 18.2, 0, 24.2],
    [7.0, 15.3, 4.15, 17.9],
    [10.0, 12.85, 6.7, 15.0],
  ];
  // podium of marble steps, then the gallery floor
  m.ink(MARBLE, P.stone).box(0, 0, 0, 60.4, 0.42, 28.2).box(0, 0.42, 0, 58.6, 0.42, 26.4);
  m.ink(WHITE, P.plaster).box(0, 0.84, 0, 56.8, 0.5, 24.8, { cap: [0xc9c2b4, P.stone] });
  // base of the hall: swelling mouldings under gilding, with a row of bearers
  const R = [[1, 1], [1, -1], [-1, -1], [-1, 1]]; // prettier-ignore
  const base = (a, b, y0, y1, c, mat) => {
    m.ink(c, mat).loft(
      [
        [1, y0],
        [1, y1],
      ],
      R.map(([x, z]) => [x * a, z * b]),
    );
  };
  base(23.6, 9.2, 1.34, 1.62, W, P.gilt);
  base(23.3, 8.9, 1.62, 2.5, 0x7a1f16, P.lattice);
  base(23.7, 9.3, 2.5, 2.76, W, P.gilt);
  base(23.2, 8.8, 2.76, 3.0, W, P.gilt);
  // walls: gold flowers on blue and red glass
  m.shade(0.62).ink(0x1a4468, P.lattice).box(0, 3.0, 0, 45.6, 9.6, 17.2, { open: true });
  // windows along the sides, three doors at each end
  for (const s of [0, 1]) {
    m.push().turn(s * PI);
    for (let i = 0; i < 7; i++) opening(m, -18.6 + i * 6.2, 4.4, 8.62, 1.6, 3.6, { crown: 1.25 });
    m.pop();
    m.push().turn(PI / 2 + s * PI);
    for (let i = -1; i <= 1; i++) opening(m, i * 5.4, 3.0, 22.82, i ? 1.7 : 2.3, i ? 4.3 : 5.2, { crown: 1.3 });
    // stairs up to the doors
    m.push().move(0, 0, 29.6);
    steps(m, 0, 1.34, -1.2, 5.6, { cheek: 0.5 });
    m.pop();
    if (f)
      for (const d of [-1, 1])
        for (const e of [3.6, 7.2]) {
          m.push().move(d * e, 1.34, 25.6);
          lion(m, 1.5);
          m.pop();
        }
    m.pop();
  }
  if (f) {
    around(23.45, 9.05, 34, 13, (x, z, dx, dz) => {
      m.push().move(x + dx * 0.12, 1.62, z + dz * 0.12).turn(Math.atan2(dx, dz)); // prettier-ignore
      bearer(m, 0.86);
      m.pop();
    });
  }
  m.shade();
  // pillars of the open gallery
  around(27.2, 11.7, 14, 7, (x, z, dx, dz) => {
    pillar(m, x, z, 1.34, 10.6, 0.46, 0xa87a1e, P.lattice);
    bracket(m, x + dx * 0.4, 8.3, z + dz * 0.4, dx, dz, 1.5, 2.1);
  });
  for (const s of [1, -1]) for (const z of [-6.6, -2.4, 2.4, 6.6]) pillar(m, s * 25, z, 1.34, 12.2, 0.42, 0xa87a1e, P.lattice);
  if (f) m.ink(0x8a1e14, P.soffit).box(0, 10.6, 0, 54, 0.2, 23.2, { under: true });
  // roofs
  skirt(m, 29.7, 13.7, 10.5, 26.2, 9.6, 12.55, 0);
  skirt(m, 26.1, 10.0, 12.75, 22.2, 7.0, 14.9, 0);
  thai(m, { secs: [13.4, 17.8, 22.3], tiers, drop: 0.95, pal: 0, glass: 0x1c3c86, board: 0.5, inset: 0.9 });
  m.ink(W, P.gilt);
  if (f)
    for (const e of [1, -1]) {
      // beam and row of leaves under each pediment
      m.push().turn(e > 0 ? PI / 2 : -PI / 2);
      m.box(0, 11.9, 21.6, 19.4, 0.5, 0.5, { sides: 's' });
      m.ink(W, P.fringe, CUT.leaf).strip([[-5.4, 15.5, 21.7], [5.4, 15.5, 21.7]], 0.8); // prettier-ignore
      m.pop();
    }
  // eight little shrines for the boundary stones
  for (const [x, z] of [
    [33, 0],
    [-33, 0],
    [0, 17.4],
    [0, -17.4],
    [32, 16.4],
    [-32, 16.4],
    [32, -16.4],
    [-32, -16.4],
  ]) {
    // prettier-ignore
    m.push().move(x, 0, z);
    m.ink(MARBLE, P.stone).box(0, 0, 0, 2.1, 0.5, 2.1);
    m.ink(0x4a6a80, P.china).loft([[0.8, 0.5], [0.72, 0.8], [0.6, 0.9], [0.6, 2.3], [0.78, 2.4]], square); // prettier-ignore
    prasat(m, { r: 0.82, y: 2.45, h: 2.7, n: f ? 3 : 2, pal: 1 });
    m.pop();
  }
}
// ---- terrace and its three towers ----
const TERRACE = [
  [38, -19.5], [38, -4], [40.5, -4], [40.5, 5], [38, 5], [38, 18.8], [-38.5, 18.8], [-38.5, 15], [-43, 15], [-43, 10.5], [-47, 10.5],
  [-47, 6], [-51.3, 6], [-51.3, -3.4], [-47, -3.4], [-47, -7.9], [-43, -7.9], [-43, -12.4], [-38.5, -12.4], [-38.5, -16], [-17, -16],
  [-17, -29], [-6, -29], [-6, -19.5],
]; // prettier-ignore
export function terrace(m) {
  const H = 1.9;
  m.at(-4122, 759, 0.055, G0);
  const floor = (R, h) => {
    for (const [a, b, c, d] of R)
      m.quad([a, h, d], [b, h, d], [b, h, c], [a, h, c], [[0, 0], [b - a, 0], [b - a, d - c], [0, d - c]], b - a, d - c); // prettier-ignore
  };
  m.ink(WHITE, P.plaster).loft([[1, 0], [1, 0.3], [0.997, 0.34], [0.997, H - 0.2], [1, H - 0.14], [1, H]], TERRACE.slice().reverse()); // prettier-ignore
  m.ink(0xb9b2a4, P.stone);
  floor([[-38.5, 38, -16, 18.8], [-6, 38, -19.5, -16], [-17, -6, -29, -16], [38, 40.5, -4, 5], [-43, -38.5, -12.4, 15], [-47, -43, -7.9, 10.5], [-51.3, -47, -3.4, 6]], H); // prettier-ignore
  // lower step round the zigzag end, a lotus lamp on every corner
  const LOW = [[-38, 17.1], [-45.1, 17.1], [-45.1, 12.6], [-49.1, 12.6], [-49.1, 8.1], [-53.4, 8.1], [-53.4, -5.5], [-49.1, -5.5], [-49.1, -10], [-45.1, -10], [-45.1, -14.5], [-38, -14.5]]; // prettier-ignore
  m.ink(WHITE, P.plaster).loft([[1, 0], [1, 0.8]], LOW.slice().reverse()); // prettier-ignore
  m.ink(0xc9c2b4, P.stone);
  floor([[-45.1, -38, -14.5, 17.1], [-49.1, -45.1, -10, 12.6], [-53.4, -49.1, -5.5, 8.1]], 0.8); // prettier-ignore
  if (m.fine)
    LOW.slice(1, -1).forEach(([x, z]) => {
      const s = z > 1.3 ? -1 : 1;
      m.ink(WHITE, P.plaster).loft([[0.5, 0], [0.42, 0.12], [0.3, 0.2], [0.24, 1], [0.44, 1.15], [0.44, 1.25], [0.2, 1.3]], square, { x: x + 0.6, y: 0.8, z: z + s * 0.6 }); // prettier-ignore
      m.loft([[0.12, 0], [0.34, 0.22], [0.3, 0.42], [0.02, 0.85]], 8, { x: x + 0.6, y: 2.1, z: z + s * 0.6 }); // prettier-ignore
    });
  const RAILS = [
    [[38, 5], [38, 18.8], [27, 18.8]],
    [[21, 18.8], [12.4, 18.8]],
    [[5.6, 18.8], [-28.8, 18.8]],
    [[-36.2, 18.8], [-38.5, 18.8], [-38.5, 15], [-43, 15], [-43, 10.5], [-47, 10.5], [-47, 6], [-51.3, 6], [-51.3, -3.4], [-47, -3.4], [-47, -7.9], [-43, -7.9], [-43, -12.4], [-38.5, -12.4], [-38.5, -16], [-37.4, -16]],
    [[-29.6, -16], [-17, -16], [-17, -29], [-6, -29], [-6, -19.5], [5, -19.5]],
    [[13, -19.5], [38, -19.5], [38, -4]],
  ]; // prettier-ignore
  for (const Q of RAILS) balustrade(m, Q, H);
  // stairs: three to the south, two to the north, one to the east
  const STAIRS = [[24, 18.8, 0, 5.4], [9, 18.8, 0, 6], [-32.5, 18.8, 0, 7], [9, -19.5, PI, 7], [-33.5, -16, PI, 7.4], [40.5, 0.5, PI / 2, 8]]; // prettier-ignore
  for (const [x, z, a, w] of STAIRS) {
    m.push().move(x, 0, z).turn(a);
    steps(m, 0, H, 0, w, { cheek: 0.4 });
    m.pop();
  }
}
export function bell(m) {
  m.at(-4158.9, 755.7, 0.055, G0 + 1.9);
  chedi(m, 7.1, 39);
  for (const [x, z] of [
    [-4, 12.3],
    [-8, 7.4],
    [-4, -10.6],
    [-8, -5.8],
  ]) {
    // prettier-ignore
    m.push().move(x, 0, z);
    folded(m, 1.55, 6.8, { c: 0xb8c4b0, mat: P.china });
    m.pop();
  }
}
export function mondop(m) {
  const f = m.fine;
  m.at(-4137.6, 756.4, 0.055, G0 + 1.9);
  const S = redent(f ? 2 : 1, f ? 0.13 : 0.2);
  // three marble steps with gilded edges
  m.ink(WHITE, P.stone).loft([[7, 0], [7, 0.85], [6.7, 0.9]], S); // prettier-ignore
  m.ink(WHITE, P.stone).loft([[6.7, 0.9], [6.45, 0.95], [6.45, 1.7], [6.2, 1.76]], S); // prettier-ignore
  m.ink(W, P.gilt).loft([[6.2, 1.76], [6.05, 1.8], [5.9, 2.1], [6.05, 2.35], [6.05, 2.5], [0.5, 2.5]], S); // prettier-ignore
  if (f) {
    around(6.75, 6.75, 11, 11, (x, z, dx, dz) => {
      if (Math.abs(x) > 5.4 && Math.abs(z) > 5.4) return;
      m.push().move(x, 0.9, z).turn(Math.atan2(dx, dz)); // prettier-ignore
      bearer(m, 0.62);
      m.pop();
    });
  }
  // hall: dark green and gold glass
  m.shade(0.7).ink(0x1d5540, P.lattice).loft([[4.35, 2.5], [4.25, 11.6]], S).shade(); // prettier-ignore
  for (let k = 0; k < 4; k++) {
    m.push().turn((k * PI) / 2);
    opening(m, 0, 2.5, 4.3, 1.9, 4.4, { crown: 1.7, spire: 0.3 });
    steps(m, 0, 2.5, 6.05, 2.6, { cheek: 0.35, rise: 0.2, run: 0.24 });
    m.pop();
  }
  const n = 6;
  around(5.4, 5.4, n, n, (x, z, dx, dz) => {
    pillar(m, x, z, 2.5, 11.4, 0.3, 0xa87a1e, P.lattice);
    bracket(m, x + dx * 0.25, 9.6, z + dz * 0.25, dx, dz, 1.1, 1.6);
  });
  if (f) m.ink(0x8a1e14, P.soffit).box(0, 11.3, 0, 12, 0.2, 12, { under: true });
  m.ink(W, P.tile, 1).loft([[7.15, 11.2], [6.2, 12.3]], S); // prettier-ignore
  m.ink(W, P.gilt).loft([[6.25, 12.2], [6.3, 12.6]], S); // prettier-ignore
  prasat(m, { r: 6.45, y: 12.6, h: 22.6, n: 7, pal: 1, glass: 0x1d5540, share: 0.58, bend: 1.42 });
}
export function pantheon(m) {
  const f = m.fine,
    y0 = 2.3;
  m.at(-4113, 759.6, 0.052, G0 + 1.9);
  const A = [17.6, 15.6, 14.2, 15.4]; // reach of the arms: east, north, west, south
  // cross-shaped marble base
  const cross = (q, w) => {
    const [e, n, ww, s] = A.map((a) => a + q);
    return [[e, -w], [w, -w], [w, -n], [-w, -n], [-w, -w], [-ww, -w], [-ww, w], [-w, w], [-w, s], [w, s], [w, w], [e, w]]; // prettier-ignore
  };
  for (const [q, w, a, b] of [
    [1.2, 7, 0, 0.75],
    [0.5, 6.3, 0.75, 1.5],
    [-0.1, 5.7, 1.5, y0],
  ]) {
    // prettier-ignore
    m.ink(q > 1 ? MARBLE : WHITE, P.stone).loft([[1, a], [1, b]], cross(q, w)); // prettier-ignore
    const [e, n, ww, s] = A.map((v) => v + q);
    m.box((e - ww) / 2, b - 0.02, 0, e + ww, 0.02, 2 * w, { sides: '' }).box(0, b - 0.02, (s - n) / 2, 2 * w, 0.02, n + s, {
      sides: '',
    });
  }
  A.forEach((a, k) => {
    m.push().turn((k * PI) / 2); // arm k along local +x
    const t = a - 1 - (a > 17 ? 0.6 : 0),
      S = [t - 6.6, t - 4.4, t - 2.2, t + 0.6],
      low = dip(S, 0.78);
    // walls: small blue flowers
    m.shade(0.66).ink(0x3a5a80, P.china);
    for (const [p, q] of [[2.2, S[1]], [S[1], a - 2.4]]) m.box((p + q) / 2, y0, 0, q - p, 10.93 - low(q) - y0, 7.4, { open: true, sides: 'sne' }); // prettier-ignore
    m.shade();
    m.push().turn(PI / 2);
    opening(m, 0, y0, a - 2.4, 2.3, 4.8, { crown: 1.5 });
    m.pop();
    for (const s of [1, -1]) {
      m.push().turn(s > 0 ? 0 : PI);
      const n = 2;
      for (let i = 0; i < n; i++) opening(m, s * (6.6 + i * 3.9), y0 + 1.2, 3.72, 1.3, 3.1, { crown: 1.2 });
      m.pop();
    }
    // pillars with coloured mosaic
    const c = 5.05;
    const end = S[3] - 0.5, // the front row stands under the gable
      px = (i) => c + 0.4 + (i * (end - c - 0.4)) / 3;
    for (let i = 0; i < 4; i++) for (const s of [1, -1]) pillar(m, px(i), s * c, y0, 10.95 - low(px(i)), 0.33, 0xb98f45, P.china); // prettier-ignore
    for (const z of [-1.9, 1.9]) pillar(m, end, z, y0, 10.95 - low(end), 0.33, 0xb98f45, P.china);
    if (f) for (let i = 0; i < 4; i++) for (const s of [1, -1]) bracket(m, px(i), 9.1 - low(px(i)), s * (c + 0.28), 0, s, 1, 1.5); // prettier-ignore
    m.push().turn(PI / 2);
    steps(m, 0, y0, a + 0.1, 4.6, { cheek: 0.45, rise: 0.19, run: 0.26 });
    m.pop();
    ceiling(m, S, 0.78, 10.95, 11.4, 4);
    // roofs: four telescoped lengths, three slopes
    thai(m, {
      secs: S,
      start: 0,
      side: 1,
      tiers: pitch(5.9, 11.0, 18.9, 3),
      drop: 0.78,
      pal: 1,
      glass: 0x20407e,
      board: 0.36,
      inset: 0.75,
      lite: false,
    });
    m.pop();
  });
  // tower over the crossing
  m.ink(0x3a3a16, P.lattice).loft([[3.5, 15.6], [3.5, 18.2]], redent(2, 0.12)); // prettier-ignore
  m.ink(W, P.gilt).loft([[3.6, 18.1], [3.75, 18.3], [3.75, 18.65], [2, 18.7]], redent(2, 0.12)); // prettier-ignore
  m.push().move(0, 18.6, 0);
  prang(m, 4.3, 15.2, 0x6d7a3a, { oct: false, trim: 0xd8c078 });
  m.pop();
}
// stone model of the great Khmer temple on its own terrace, gilded figures and potted trees round the towers
export function terraceThings(m) {
  m.at(-4140, 775.4, 0.055, G0 + 1.9);
  m.ink(0x8d8778, P.stone)
    .box(0, -0.9, 0, 13, 1.4, 14)
    .box(0, 0.5, 0, 10.6, 0.35, 11.6)
    .box(0, 0.85, 0, 7.6, 0.4, 8.2)
    .box(0, 1.25, 0, 4.6, 0.5, 5);
  // lotus-bud towers: five on the top step, one at each corner of the lower galleries
  const bud = [[0.42, 0], [0.42, 0.18], [0.5, 0.2], [0.5, 0.26], [0.45, 0.3], [0.48, 0.42], [0.42, 0.45], [0.42, 0.56], [0.34, 0.59], [0.34, 0.69], [0.25, 0.72], [0.24, 0.8], [0.15, 0.83], [0.12, 0.91], [0.02, 1]]; // prettier-ignore
  const C = (a, b) => [[a, b], [-a, b], [a, -b], [-a, -b]]; // prettier-ignore
  for (const [x, z, h, y] of [[0, 0, 2.9, 1.75], ...C(1.7, 1.9).map((q) => [...q, 2, 1.75]), ...C(3.4, 3.7).map((q) => [...q, 1.3, 1.25])]) // prettier-ignore
    m.loft(bud.filter((_, i) => m.fine || i % 5 === 0 || i === 14).map(([r, t]) => [r * (0.62 + 0.16 * h), t * h]), m.fine ? redent(1, 0.2) : square, { x, y, z }); // prettier-ignore
  if (m.fine) {
    // roofed galleries on every step, with a porch and a steep stair in the middle of each side
    for (const [a, b, y, h] of [
      [5, 5.5, 0.85, 0.3],
      [3.4, 3.7, 1.25, 0.32],
      [1.7, 1.9, 1.75, 0.36],
    ])
      for (let k = 0; k < 4; k++) {
        const [l, d] = k % 2 ? [b + 0.15, a] : [a + 0.15, b];
        m.push().turn((k * PI) / 2);
        m.box(0, y, d, 2 * l, h, 0.3, { open: true, sides: 'sn' });
        m.quad([-l, y + h, d + 0.22], [l, y + h, d + 0.22], [l, y + h + 0.17, d], [-l, y + h + 0.17, d]);
        m.quad([l, y + h, d - 0.22], [-l, y + h, d - 0.22], [-l, y + h + 0.17, d], [l, y + h + 0.17, d]);
        m.box(0, y, d + 0.12, 0.62, h + 0.3, 0.66).box(0, y, d + 0.12, 0.34, h + 0.52, 0.4);
        m.quad([-0.2, y - 0.4, d + 0.95], [0.2, y - 0.4, d + 0.95], [0.2, y, d + 0.42], [-0.2, y, d + 0.42]);
        m.pop();
      }
  }
  if (!m.fine) return;
  m.at(-4122, 759, 0.055, G0 + 1.9);
  // half-human guardians in gold on marble pedestals
  const fig = (x, z, a) => {
    m.push().move(x, 0, z).turn(a);
    m.ink(MARBLE, P.stone).box(0, 0, 0, 0.9, 0.9, 0.9);
    m.ink(W, P.gilt);
    m.loft([[0.2, 0.9], [0.24, 1.3], [0.15, 1.7], [0.25, 2.05], [0.1, 2.2], [0.14, 2.35], [0.13, 2.5], [0.05, 2.7], [0.01, 3.1]], 7, { sz: 0.8 }); // prettier-ignore
    m.tube([[0, 1.1, -0.2, 0.12], [0, 1.5, -0.6, 0.12], [0, 2.1, -0.75, 0.02]], 4); // prettier-ignore
    for (const s of [1, -1]) m.tube([[s * 0.22, 2, 0, 0.07], [s * 0.36, 1.7, 0.12, 0.06], [s * 0.05, 1.9, 0.3, 0.05]], 4); // prettier-ignore
    m.pop();
  };
  for (const [x, z, a] of [[-4, 9.6, 0], [0, 9.6, 0], [13.6, 14.6, 0], [21, 14.6, 0], [-4.4, -9.6, PI], [1, -17.4, PI], [16, -17.4, PI], [27.4, -6, PI / 2], [27.4, 7, PI / 2], [-6.6, -11, PI], [-26, 10.4, 0], [-20, 12.6, 0]]) fig(x, z, a); // prettier-ignore
  for (const [x, z] of [
    [-10, 13.4],
    [-17, 13.2],
    [3, 15.4],
    [-9, -14.4],
    [-20, -14],
    [-31, 11],
    [-31, -11],
    [22, -18],
    [30, -18],
    [36.6, 9],
    [36.6, -9],
    [-37, 7.4],
    [-37, -7.4],
  ]) {
    // prettier-ignore
    m.push().move(x, 0, z);
    pot(m);
    m.pop();
  }
}
// twin golden chedis carried by demons, in front of the pantheon
const TWINS = [[-4092.2, 778.2], [-4088.9, 745.8]]; // prettier-ignore
export function twins(m) {
  for (const [x, y] of TWINS) {
    m.at(x, y, 0.06, G0 + 1.9);
    m.ink(MARBLE, P.stone).box(0, 0, 0, 8.2, 0.7, 8.2);
    m.ink(W, P.gilt).loft([[3.5, 0.7], [3.5, 1], [3, 1.05], [3, 2.2], [3.5, 2.3], [3.5, 2.6], [2.9, 2.61]], m.fine ? redent(2, 0.12) : square); // prettier-ignore
    m.push().move(0, 2.6, 0);
    folded(m, 3.1, 13.8, { k: 3, d: 0.1 });
    m.pop();
  }
}
// their bearers, five to a side; only made out from close by
export function porters(m) {
  for (const [x, y] of TWINS)
    for (let k = 0; k < 4; k++) {
      m.at(x, y, 0.06, G0 + 1.9).turn((k * PI) / 2);
      for (let i = 0; i < 5; i++) {
        m.push().move((i - 2) * 1.25, 1, 3.25);
        porter(m, 1.2, [0x4c6e58, 0x8e4a3c, 0x4a5f80, 0xb8b09a, 0x6a5570][i], [0x2f7a4c, 0xb0442e, 0x3c6c9a, 0xd8d0bc, 0x6b4a86][i]); // prettier-ignore
        m.pop();
      }
    }
}
// ---- side halls ----
export function vihans(m) {
  const f = m.fine;
  // white hall with a crown of porcelain
  m.at(-4137.2, 795.2, 0.08 + PI / 2, G0);
  m.ink(MARBLE, P.stone).box(0, 0, 0, 20.6, 0.8, 10.4).box(0, 0.8, 0, 19.4, 0.7, 9.2);
  m.ink(0xe6e2d6, P.china).box(0, 1.5, 0, 15.6, 6.4, 6.2, { open: true });
  m.box(0, 1.5, 0, 7, 7.2, 8, { open: true });
  for (const s of [0, 1]) {
    m.push().turn(s * PI);
    opening(m, 0, 1.5, 4.02, 1.7, 3.8, { crown: 1.8, frame: 0xd8d2b8, mat: P.china, spire: 0.4 });
    for (const x of [-5.6, 5.6]) opening(m, x, 2.4, 3.12, 1.2, 2.6, { frame: 0xd8d2b8, mat: P.china });
    m.pop();
    m.push().turn(PI / 2 + s * PI);
    opening(m, 0, 1.5, 7.82, 1.5, 3.4, { crown: 1.6, frame: 0xd8d2b8, mat: P.china });
    steps(m, 0, 1.5, 9.7, 3.4);
    m.pop();
  }
  around(8.9, 3.9, 7, 3, (x, z, dx, dz) => pillar(m, x, z, 1.5, 7.85 - dip([5.2, 7.4, 9.6], 0.7)(x), 0.3, 0xe6e2d6, P.china));
  thai(m, { secs: [5.2, 7.4, 9.6], tiers: pitch(4.9, 7.9, 13.4, 3), drop: 0.7, pal: 7, glass: 0xb8c4c0, board: 0.3, inset: 0.6 });
  m.push().turn(PI / 2);
  thai(m, { secs: [3.4, 4.9], tiers: pitch(3.6, 8.6, 13.0, 2), drop: 0.6, pal: 7, glass: 0xb8c4c0, board: 0.28, inset: 0.5 });
  m.pop();
  m.ink(0xe2dcc8, P.china).loft([[2.5, 12], [2.5, 13.6]], redent(1, 0.2)); // prettier-ignore
  // the crown: rounded tiers that lean inwards like a helmet
  const C = [];
  for (let i = 0; i <= 6; i += f ? 1 : 2) {
    const t = i / 6;
    C.push([2.7 * Math.pow(1 - t, 0.75) + 0.3, 13.6 + 5.2 * t], [2.45 * Math.pow(1 - t, 0.8) + 0.26, 13.9 + 5.2 * t]);
  }
  m.loft(C.slice(0, -1), f ? redent(2, 0.12) : redent(1, 0.2));
  if (f)
    for (let i = 0; i < 6; i++) {
      const w = C[i * 2][0];
      m.ink(0xe8e2cc, P.fringe, CUT.leaf).strip(redent(1, 0.2).map(([x, z]) => [x * w, C[i * 2][1], z * w]), 0.8, { closed: true }); // prettier-ignore
    }
  needle(m, 0.42, 18.7, 23.4);
  // north-west hall
  m.at(-4167.4, 799.8, 0.075, G0);
  hallPlain(m, { L: 24.6, W: 11.2, eave: 6.3, ridge: 12.6, pal: 5, wall: WHITE, mat: P.plaster, c: WHITE, glass: 0x7a2418 });
  // library, north-east
  m.at(-4106.3, 801, 0.1, G0);
  hallPlain(m, { L: 32.6, W: 16.8, eave: 7.2, ridge: 14.6, pal: 2, wall: 0x2b5a7c, mat: P.lattice, c: 0x9c6d22, cm: P.lattice, glass: 0x1f4a86, n: 6 }); // prettier-ignore
}
// long hall with a pillared gallery; secs three, slopes three
function hallPlain(m, { L, W: w, eave, ridge, pal, wall, mat, c, cm = P.plaster, glass, n = 5 }) {
  const a = L / 2,
    b = w / 2;
  m.ink(MARBLE, P.stone)
    .box(0, 0, 0, L, 0.7, w)
    .box(0, 0.7, 0, L - 1.2, 0.5, w - 1.2);
  m.shade(0.62)
    .ink(wall, mat)
    .box(0, 1.2, 0, L * 0.74, eave - 1.1, w * 0.56, { open: true });
  for (const s of [0, 1]) {
    m.push().turn(s * PI);
    for (let i = 0; i < n; i++) opening(m, -L * 0.3 + (i * L * 0.6) / (n - 1), 2.2, w * 0.28 + 0.02, 1.2, 2.5);
    m.pop();
    m.push().turn(PI / 2 + s * PI);
    for (const x of [-0.14, 0, 0.14]) opening(m, x * w, 1.2, L * 0.37 + 0.02, 1.3, x ? 2.8 : 3.4);
    steps(m, 0, 1.2, a - 0.4, w * 0.3);
    m.pop();
  }
  m.shade();
  const S = [a * 0.68, a * 0.85, a * 1.02],
    low = dip(S, 0.72);
  around(a * 0.92, b * 0.84, Math.round(L / 3.6), 5, (x, z, dx, dz) => {
    pillar(m, x, z, 1.2, eave + 0.02 - low(x), 0.3, c, cm);
    bracket(m, x + dx * 0.25, eave - 1.4 - low(x), z + dz * 0.25, dx, dz, 0.95, 1.35);
  });
  ceiling(m, S, 0.72, eave + 0.02, w * 0.98);
  const T = pitch(b * 1.06, eave, ridge, 3);
  thai(m, { secs: S, tiers: T, drop: 0.72, pal, glass, board: 0.38, inset: 0.9 });
}
export function southside(m) {
  const f = m.fine;
  // white tower shrine in the south-east corner
  m.at(-4075.8, 689, 0.09, G0);
  m.ink(MARBLE, P.stone).box(0, 0, 0, 10.4, 0.8, 10.4).box(0, 0.8, 0, 9.2, 0.8, 9.2);
  m.ink(0xe8e0c8, P.china).loft([[3.6, 1.6], [3.5, 7]], redent(2, 0.12)); // prettier-ignore
  m.box(0, 1.6, -5.4, 4.2, 4.6, 4.4, { open: true });
  for (let k = 0; k < 4; k++) {
    m.push().turn((k * PI) / 2);
    if (k !== 2) opening(m, 0, 2.4, 3.58, 1.3, 2.7, { crown: 1.5, frame: 0xd8b45a });
    m.pop();
  }
  m.push().move(0, 0, -6).turn(PI / 2); // prettier-ignore
  thai(m, { secs: [2.4, 3.6], tiers: pitch(3, 5.8, 9.6, 2), drop: 0.5, pal: 2, board: 0.24, inset: 0.5, start: -3, side: 1 });
  m.pop();
  m.ink(0xd8c48a, P.china).loft([[4.3, 6.9], [4.3, 7.2], [3.5, 8.2]], redent(2, 0.12)); // prettier-ignore
  m.push().move(0, 7.2, 0);
  prang(m, 4.9, 11.6, 0xe0d6b4, { oct: false });
  m.pop();
  if (f)
    for (const [x, z] of [
      [4, 4],
      [-4, 4],
      [4, -4],
      [-4, -4],
    ]) {
      // prettier-ignore
      m.push().move(x, 1.6, z);
      small(m, 0.5, 2.6, P.china, 0xe0d6b4);
      m.pop();
    }
  // bell tower
  m.at(-4122.3, 683.6, 0.06, G0);
  m.ink(0xc7b9a0, P.china).loft([[3.1, 0], [3.1, 0.5], [2.8, 0.6], [2.5, 3.4], [2.9, 3.7], [2.9, 4]], redent(2, 0.12)); // prettier-ignore
  m.quad([-2.6, 4, 2.6], [2.6, 4, 2.6], [2.6, 4, -2.6], [-2.6, 4, -2.6]);
  for (const x of [-1.5, 1.5]) for (const z of [-1.5, 1.5]) pillar(m, x, z, 4, 8.2, 0.26, 0xb98f45, P.china);
  m.ink(0x5b4a24, P.bronze).loft([[0.75, 5.6], [0.68, 6], [0.6, 7], [0.35, 7.5], [0.1, 7.6], [0.08, 8.4]], f ? 14 : 6); // prettier-ignore
  m.ink(W, P.tile, 1).loft([[2.6, 8.1], [1.9, 9.2]], redent(2, 0.12)); // prettier-ignore
  prasat(m, { r: 2, y: 9.2, h: 8.4, n: 5, pal: 1 });
  // pavilions
  for (const [x, y, q] of SALAS) {
    m.at(x, y, q ? PI / 2 + 0.085 : 0.06, G0);
    sala(m, q ? 6.2 : 6.7, q ? 3.8 : 3.4, { pal: 0, h: 3.1, rise: 2.5 });
  }
  // relic shrine west of the hall
  m.at(-4158.1, 705.6, 0.06, G0);
  m.ink(MARBLE, P.stone).box(0, 0, 0, 4.4, 0.6, 4.4);
  m.ink(0x4a6a80, P.china).loft([[1.3, 0.6], [1.2, 3.4], [1.5, 3.6]], redent(1, 0.2)); // prettier-ignore
  prasat(m, { r: 1.55, y: 3.6, h: 5, n: 4, pal: 1 });
}
export function towers(m) {
  for (const [x, y, c] of PRANGS) {
    m.at(x, y, 0.13, G0);
    prang(m, 4.75, 21.6, c);
  }
}
// ---- painted gallery with its gates ----
export function cloister(m) {
  const f = m.fine,
    n = CLOISTER.length,
    D = 7.2, // depth of the gallery
    off = (d) =>
      // the outline moved inwards by d
      CLOISTER.map((p, i) => {
        const a = CLOISTER[(i + n - 1) % n],
          b = CLOISTER[(i + 1) % n],
          e = [p[0] - a[0], p[1] - a[1]],
          g = [b[0] - p[0], b[1] - p[1]],
          l = Math.hypot(...e),
          k = Math.hypot(...g),
          u = [e[1] / l, -e[0] / l],
          v = [g[1] / k, -g[0] / k], // clockwise outline: inwards is on the right
          q = 1 + u[0] * v[0] + u[1] * v[1];
        return q < 0.05 ? p : [p[0] + ((u[0] + v[0]) * d) / q, p[1] + ((u[1] + v[1]) * d) / q];
      }),
    A = off(0),
    B = off(0.7),
    R = off(D / 2 - 0.2),
    E = off(-0.9),
    I = off(D + 0.7),
    C = off(D - 0.4),
    F = off(D);
  m.at(0, 0, 0, G0);
  const y0 = 0.9,
    ye = 4.1,
    yr = 7.6,
    T = (p, y) => [p[0], y, -p[1]];
  for (let i = 0; i < n; i++) {
    const j = (i + 1) % n,
      len = (P) => Math.hypot(P[j][0] - P[i][0], P[j][1] - P[i][1]),
      L = len(A);
    if (L < 2) continue;
    const U = (l, h) => [[0, 0], [l, 0], [l, h], [0, h]]; // prettier-ignore
    // outside wall, seen from outside the outline runs right to left
    m.ink(WHITE, P.plaster).quad(T(A[j], 0), T(A[i], 0), T(A[i], ye + 0.5), T(A[j], ye + 0.5), U(L, ye + 0.5), L, ye + 0.5);
    m.shade(0.5)
      .ink(0x6a5a2c, P.mural)
      .quad(T(B[i], y0), T(B[j], y0), T(B[j], ye + 0.7), T(B[i], ye + 0.7), U(len(B), ye), len(B), ye);
    m.shade(0.7).ink(0xb8aea0, P.stone).quad(T(F[i], y0), T(F[j], y0), T(B[j], y0), T(B[i], y0), U(L, D), L, D);
    m.shade().ink(MARBLE, P.stone).quad(T(F[i], 0), T(F[j], 0), T(F[j], y0), T(F[i], y0), U(L, y0), L, y0);
    // roof: two slopes to each side, the upper one steeper
    const roof = (O, sgn) => {
      const mix = (P, Q, t) => [P[0] + (Q[0] - P[0]) * t, P[1] + (Q[1] - P[1]) * t],
        q = (a0, a1, b0, b1, ya, yb) => {
          const l = Math.hypot(a1[0] - a0[0], a1[1] - a0[1]),
            t = Math.hypot(b1[0] - b0[0], b1[1] - b0[1]),
            h = Math.hypot(yb - ya, Math.hypot(b0[0] - a0[0], b0[1] - a0[1]) * 0.8);
          const s = (l - t) / 2;
          m.ink(W, P.tile, 6);
          sgn > 0
            ? m.quad(T(a0, ya), T(a1, ya), T(b1, yb), T(b0, yb), [[0, 0], [l, 0], [l - s, h], [s, h]], l, h, s / h) // prettier-ignore
            : m.quad(T(a1, ya), T(a0, ya), T(b0, yb), T(b1, yb), [[0, 0], [l, 0], [l - s, h], [s, h]], l, h, s / h); // prettier-ignore
        };
      q(O[i], O[j], mix(O[i], R[i], 0.47), mix(O[j], R[j], 0.47), ye, ye + 1.25);
      q(mix(O[i], R[i], 0.42), mix(O[j], R[j], 0.42), R[i], R[j], ye + 1.45, yr);
    };
    roof(I, 1);
    roof(E, -1);
    m.ink(0xece4d2, P.plaster).rod(T(R[i], yr), T(R[j], yr), 0.2, 0.2, f ? 4 : 3);
    if (f) {
      m.ink(0x8a1e14, P.soffit).quad(T(B[i], ye + 0.25), T(B[j], ye + 0.25), T(I[j], ye - 0.08), T(I[i], ye - 0.08));
      m.quad(T(E[i], ye - 0.05), T(E[j], ye - 0.05), T(A[j], ye), T(A[i], ye));
      m.ink(W, P.fringe, CUT.tooth).strip([T(I[i], ye - 0.24), T(I[j], ye - 0.24)], 0.3);
      m.strip([T(E[j], ye - 0.24), T(E[i], ye - 0.24)], 0.3);
    }
    const c = len(C),
      k = Math.max(1, Math.round(c / 3.5));
    for (let q = 0; q < k; q++) {
      const t = (q + 0.5) / k,
        p = [C[i][0] + (C[j][0] - C[i][0]) * t, C[i][1] + (C[j][1] - C[i][1]) * t];
      if (GATES.some((g) => Math.hypot(g[0] - p[0], g[1] - p[1]) < 5.4)) continue;
      if (f) pillar(m, p[0], -p[1], y0, ye + 0.2, 0.25, WHITE, P.plaster);
      else if (q % 4 === 1)
        m.ink(WHITE, P.plaster).box(p[0], y0, -p[1], 1, ye - y0, 1, {
          open: true,
          sides: Math.abs(C[i][0] - C[j][0]) > 20 ? 'sn' : 'ew',
        });
    }
  }
  // gates
  for (const [x, y, a, crown] of GATES) {
    m.at(x, y, a, G0);
    m.ink(MARBLE, P.stone).box(0, 0, 0, 11.4, 0.5, 7.4);
    m.ink(WHITE, P.plaster);
    for (const s of [1, -1]) m.box(0, 0.5, s * 2.6, 7.6, 6.6, 1.3, { open: true });
    m.box(0, 5, 0, 7.4, 2.1, 5, { under: true });
    for (const s of [0, 1]) {
      m.push().turn(PI / 2 + s * PI);
      opening(m, 0, 0.5, 3.85, 2.9, 4.4, { crown: 0.9, frame: 0xd8b45a });
      steps(m, 0, 0.5, 5.7, 5);
      for (const z of [-2.7, 2.7]) pillar(m, z, 5, 0.5, 6.4, 0.3, 0xb98f45, P.china);
      m.pop();
    }
    const T3 = pitch(4.4, 6.2, 11.4, 2);
    thai(m, { secs: [3.4, 4.8, 6.1], tiers: T3, drop: 0.62, pal: crown ? 1 : 2, glass: 0x8a2a1c, board: 0.3, inset: 0.6 });
    m.push().turn(PI / 2);
    if (m.fine || crown) thai(m, { secs: [3.2, 4.6], tiers: pitch(3.4, 6.6, 11, 2), drop: 0.55, pal: crown ? 1 : 2, glass: 0x8a2a1c, board: 0.26, inset: 0.5, lite: true }); // prettier-ignore
    m.pop();
    if (crown) {
      m.ink(W, P.gilt).loft([[1.7, 9.8], [1.7, 11.2]], redent(1, 0.2)); // prettier-ignore
      prasat(m, { r: 1.75, y: 11.2, h: 9.5, n: 5, pal: 1 });
    }
  }
}
// giants beside the gates, facing the hall: gate, side, then skin, face and trousers of each
const GIANTS = [
  [2, 1, 0x1f5a33, 0x2a7a47, 0x7c2a20, 0xb8b2a4, 0xd8d3c6, 0x27497c],
  [3, -1, 0x8c2a1e, 0xa83426, 0x27427c, 0x24407c, 0x2c4a94, 0x8c3024],
  [4, -1, 0x3c7432, 0x4a8c3c, 0x7c2a20, 0x553070, 0x6a3a86, 0x27683f],
  [1, 1, 0xa8862a, 0xc09a34, 0x26603c, 0x4c5058, 0x646a74, 0x8c2c24],
  [6, -1, 0x1c5f74, 0x24788f, 0x883024, 0x9c4c28, 0xb0582e, 0x27507f],
];
export const giants = GIANTS.map(([g, side, a, a1, a2, b, b1, b2]) => (m) => {
  const [x, y, t] = GATES[g];
  for (const s of [1, -1]) {
    m.at(x, y, t, G0);
    m.move(side * 8.4, 0, s * 3.8).turn((side * PI) / 2);
    s > 0 ? giant(m, a, a1, a2) : giant(m, b, b1, b2);
  }
});
export const GIANTS_AT = GIANTS.map(([g, side]) => [
  GATES[g][0] + side * 8.4 * Math.cos(GATES[g][2]),
  GATES[g][1] + side * 8.4 * Math.sin(GATES[g][2]),
]);
// trees in pots and small lamps on the court are placed in garden.js
export const TEMPLE = [ordination, terrace, terraceThings, bell, mondop, pantheon, twins, vihans, southside, towers, cloister];
export function temple(m) {
  for (const f of TEMPLE) f(m);
}
