// Upstream on the Noto Sans Devanagari side: Santa Cruz church with its octagonal dome, the great white chedi of Wat Prayun, the river condominium between.
import { M, U, masses, cos, sin, PI, local, stained, lathe, spline, hash } from './lib.js';
import { thaiRoof } from '../../build.js';
import { floodlit } from './floodlit.js';
const SC = [-3989.6, -644.7, 1.272], // x runs north, to the river front
  WP = [-3821, -817],
  PARK = [[-3073.9, -598.1], [-3061.6, -550.4], [-3091.2, -542.9], [-3103.6, -591.1], [-3101.5, -598.8], [-3079.7, -604.4]]; // prettier-ignore
// the bell of Wat Prayun: [radius, height], 60 m to the tip
const BELL = [[17.6, 11.4], [17.6, 13], [16.9, 13.2], [16.9, 14.6], [16.2, 14.8], [16.2, 16], [15.6, 16.2], [15.4, 17.4], [14.9, 17.6], [14.4, 18.4], [13.2, 20.4], [12.3, 23], [11.6, 26], [10.8, 29], [9.6, 31.6], [7.8, 33.6], [5.8, 34.6], [5.8, 35.2], [4.7, 35.3], [4.7, 37.4], [5.1, 37.5], [5.1, 38.2], [3.3, 38.4]]; // prettier-ignore
// the drum measures 29 m across, the gallery round it 51 m; the bell itself is one smooth curve
const SLIM = [...BELL.slice(0, 13), ...spline(BELL.slice(13, 21), 0.9), ...BELL.slice(21)].map(([r, y]) => [r * 0.84, y]);
const NEEDLE = () => {
  const P = [];
  for (let i = 0; i < 16; i++) {
    const t = i / 16,
      r = 2.6 * (1 - t) ** 1.1 + 0.4,
      y = 38.4 + t * 13.6;
    P.push([r * 0.8, y], [r, y + 0.25], [r, y + 0.55], [r * 0.78, y + 0.8]);
  }
  return [...P, [0.4, 52], [0.55, 52.6], [0.3, 53.4], [0.05, 60.4]];
};
// the bell in short steps, so that the light on it runs smoothly
const fine = (P, d = 1.2) =>
  P.flatMap(([r, y], i) => {
    const q = P[i + 1];
    if (!q) return [[r, y]];
    const n = Math.max(1, Math.round(Math.hypot(q[0] - r, q[1] - y) / d));
    return Array.from({ length: n }, (_, j) => [r + ((q[0] - r) * j) / n, y + ((q[1] - y) * j) / n]);
  });
const ring = (n, r, h, f, o, t0 = 0) =>
  Array.from({ length: n }, (_, i) => {
    const t = ((i + 0.5) / n) * 2 * PI + t0,
      p = (q, y) => [WP[0] + q * cos(t), WP[1] + q * sin(t), y];
    return { at: p(r, h), aim: p(...f), ...o };
  });
export function churchesFar(b) {
  b.at(...WP).ink(0xefece4, M.white);
  b.loft([[25.6, 0], [25.6, 7.4], [18, 7.4], [18, 11.4], ...BELL.filter((_, i) => i % 2 === 0).map(([r, y]) => [r * 0.84, y]), [3.2, 38.4], [0.5, 52], [0.05, 60]], 24); // prettier-ignore
  b.at(...SC).ink(0xe9dcc0, M.white).box(-3, 0, 0, 40, 11, 14.6).box(19.4, 0, 0, 8, 20, 8.4); // prettier-ignore
  b.ink(0xb0644f, M.stone);
  for (const s of [1, -1])
    b.quad(b.P(-23.5 * s, 10.8, 7.6 * s), b.P(17 * s, 10.8, 7.6 * s), b.P(17 * s, 15.6, 0), b.P(-23.5 * s, 15.6, 0));
  b.ink(0xe9dcc0, M.white).loft(
    [
      [4, 20],
      [4, 26],
    ],
    8,
    19.4,
  );
  b.ink(0xa04a3a, M.stone).loft([[4.5, 26], [4.1, 28.4], [2.7, 31], [1.1, 32.4], [1.1, 34.8], [0.1, 37]], 8, 19.4); // prettier-ignore
  masses(b, [[PARK, 0, 118, 0xd2c8b6, M.rooms]]);
}
export function* churches(k) {
  const H = k.H;
  k.tower(PARK, 0, 118.5, 'rv-condo', { roof: { program: 'condo' } });
  // ---- Santa Cruz (1916): cream walls, maroon bands, a ribbed dome on an eight-sided lantern over the door ----
  const foot = { color: 0xffd6a0, power: 0.83, wide: 0.75, near: 8 },
    church = [];
  for (let i = 0; i < 6; i++)
    for (const s of [-1, 1])
      church.push({ at: local(SC, -20 + i * 7.4, s * 12.5, 0.3), aim: local(SC, -20 + i * 7.4, s * 7.4, 7), ...foot });
  for (const s of [-1, 1]) {
    church.push({ at: local(SC, 33, s * 7.5, 0.3), aim: local(SC, 21, s * 4.5, 9), ...foot, power: 0.72, near: 11 });
    church.push({ at: local(SC, 31, s * 3, 0.3), aim: local(SC, 22, 0, 19), color: 0xffe2b8, power: 0.95, wide: 0.5, near: 16 });
    church.push({
      at: local(SC, 14.4, s * 5.6, 16.4),
      aim: local(SC, 18.6, s * 2, 27),
      color: 0xffe6c4,
      power: 1.2,
      wide: 0.9,
      near: 7,
    });
    church.push({
      at: local(SC, 25.6, s * 5.4, 14),
      aim: local(SC, 20.6, s * 1.6, 28),
      color: 0xffe6c4,
      power: 1.2,
      wide: 0.9,
      near: 7,
    });
  }
  floodlit(k, church, (b) => {
    b.at(...SC);
    const cream = 0xefe0bf,
      red = 0x9e4a3c,
      // a round-headed window that faces n: [x, z] unit
      arch = (x, y, z, w, h, n) =>
        stained(b, H, (s, t, o) => b.P(x + n[0] * o - n[1] * -s, y + t, z + n[1] * o + n[0] * -s), w, h, { round: true, frame: red, seed: y }); // prettier-ignore
    b.ink(cream, H.clean).box(-3, 0, 0, 40.4, 11, 14.8);
    b.ink(red, H.clean).box(-3, 10.7, 0, 41.2, 0.6, 15.7).box(-3, 0, 0, 40.9, 0.9, 15.3);
    b.ink(0xb86a56, H.tile);
    for (const s of [1, -1]) b.quad(b.P(-24 * s, 11.1, 8 * s), b.P(17.6 * s, 11.1, 8 * s), b.P(17.6 * s, 16, 0), b.P(-24 * s, 16, 0), null, [[0, 0], [41, 0], [41, 9.4], [0, 9.4]]); // prettier-ignore
    b.ink(cream, H.clean).tri(b.P(-23.2, 11.2, -7.4), b.P(-23.2, 11.2, 7.4), b.P(-23.2, 15.8, 0));
    for (let i = 0; i < 9; i++)
      for (const s of [1, -1]) {
        b.ink(0xf6ecd2, H.clean).box(-21.5 + i * 4.6, 0.9, s * 7.5, 0.7, 9.8, 0.5);
        if (i < 8) arch(-19.2 + i * 4.6, 2.6, s * 7.42, 1.7, 5.6, [0, s]);
      }
    // front: a wide screen wall with scrolls, the tower in the middle
    b.ink(cream, H.clean).box(18.6, 0, 0, 3.6, 13, 15.4).box(19.6, 0, 0, 8, 20, 8.4);
    for (const y of [6.4, 12.8, 19.6]) b.ink(red, H.clean).box(19.6, y, 0, 8.5, 0.5, y > 15 ? 9 : 8.9); // prettier-ignore
    for (const s of [1, -1]) {
      b.ink(cream, H.clean);
      for (let i = 0; i < 6; i++) b.box(19, 13, s * (4.6 + i * 0.55), 1.4, 5.4 * (1 - i / 6) ** 1.7 + 0.3, 0.56);
      b.loft(
        [
          [0.5, 13],
          [0.5, 14.4],
          [0.75, 14.6],
          [0.1, 16.8],
        ],
        6,
        19,
        0,
        s * 7.2,
      );
      for (const z of [3.6, 5.4]) b.ink(0xf6ecd2, H.clean).loft([[0.5, 0.9], [0.4, 1.4], [0.36, 5.6], [0.52, 6.2]], 8, 23.9, 0, s * z); // prettier-ignore
      arch(20.44, 2, s * 6.4, 1.3, 4.4, [1, 0]);
      arch(19.6, 13.8, s * 4.2, 2, 4.8, [0, s]);
    }
    arch(23.62, 0.3, 0, 2.6, 5.4, [1, 0]);
    arch(23.62, 7.6, 0, 2, 4.4, [1, 0]);
    arch(23.62, 13.8, 0, 2, 4.8, [1, 0]);
    // the lantern and dome
    b.ink(cream, H.clean).loft(
      [
        [4.1, 20],
        [4.1, 26],
      ],
      8,
      19.6,
    );
    for (let i = 0; i < 8; i++) {
      const t = ((i + 0.5) / 8) * 2 * PI;
      arch(19.6 + 3.8 * cos(t), 20.9, 3.8 * sin(t), 1.5, 4, [cos(t), sin(t)]);
      const u = (i / 8) * 2 * PI,
        D = [[4.65, 26.3], [4.25, 28.6], [2.8, 31.2], [1.15, 32.6]]; // prettier-ignore
      b.ink(0xf0e2c4, H.clean);
      for (let j = 1; j < 4; j++) b.rod([19.6 + D[j - 1][0] * cos(u), D[j - 1][1], D[j - 1][0] * sin(u)], [19.6 + D[j][0] * cos(u), D[j][1], D[j][0] * sin(u)], 0.17, 0.17, 5); // prettier-ignore
    }
    b.ink(red, H.clean).loft([[4.9, 25.8], [4.9, 26.3], [4.55, 26.3], [4.45, 27.4], [4.1, 28.6], [3.5, 30], [2.7, 31.2], [1.9, 32], [1.1, 32.5]], 24, 19.6); // prettier-ignore
    b.ink(cream, H.clean).loft([[1.15, 32.4], [1.05, 34.8], [1.4, 35]], 8, 19.6).ink(red, H.clean).loft([[1.3, 35], [0.9, 36.2], [0.08, 37.2]], 8, 19.6); // prettier-ignore
    b.ink(0xe8c878, H.gilt).box(19.6, 37, 0, 0.12, 2, 0.12).box(19.6, 38.1, 0, 0.12, 0.12, 1);
  });
  k.glow(-3982, -616, 14, 0xffcf90, 1.6);
  yield;
  // ---- Wat Prayun: a white bell 60 m tall on two round terraces, the lower one an arcade ----
  const white = 0xf6f3ea,
    warm = { color: 0xffc684, power: 0.8, wide: 0.7, near: 4 };
  k.flat(U.circle(...WP, 34, 48), 0.12, 'rv-paving');
  // lamps on the terrace light the bell, a second ring on the drum the spire, a third on the ground the arcade
  floodlit(
    k,
    [
      ...ring(14, 23.6, 8, [10, 24], { color: 0xffe0b4, power: 0.62, wide: 0.62, near: 12 }),
      ...ring(9, 16.6, 11.8, [2, 44], { color: 0xffe9cc, power: 0.52, wide: 0.34, near: 17 }),
      ...ring(27, 30.5, 0.4, [25.4, 4], warm),
    ],
    (b) => {
      b.at(...WP).ink(white, H.clean);
      b.loft(fine([[26.2, 0], [26.2, 0.8], [25.4, 0.8], [25.4, 6.2], [26, 6.4], [26, 7.4], [19.5, 7.4], [19.5, 3], [17.7, 3], [17.7, 7.9], [18.1, 8], [18.1, 8.2], [17.7, 8.3], [17.7, 11.2], [18.1, 11.4], [14.6, 11.4]], 2.4), 72); // prettier-ignore
      lathe(b, fine(SLIM, 1.4), 60);
      b.loft(NEEDLE(), 24);
      b.ink(0xe8c878, H.gilt).loft([[0.5, 52], [0.6, 52.6], [0.34, 53.4], [0.06, 60.6]], 10); // prettier-ignore
      // arches: niches round the foot, a row of openings in the drum above; each a dark recess in a raised frame
      for (const [n, r, y, w, h] of [
        [54, 25.4, 0.9, 1.7, 4.4],
        [36, 17.7, 8.5, 1.3, 2.4],
      ])
        for (let i = 0; i < n; i++) {
          const t = (i / n) * 2 * PI,
            P = (s, y0, o = 0.05) => b.P((r + o) * cos(t) - s * sin(t), y + y0, (r + o) * sin(t) + s * cos(t)),
            A = [[-w / 2, 0], [w / 2, 0], [w / 2, h * 0.62], [w * 0.36, h * 0.82], [0, h], [-w * 0.36, h * 0.82], [-w / 2, h * 0.62]]; // prettier-ignore
          b.ink(i % 5 ? 0x4a3826 : 0x9a6a34, i % 5 ? H.clean : H.neon);
          for (let j = 1; j < 6; j++) b.tri(P(...A[0]), P(...A[j]), P(...A[j + 1]));
          b.ink(white, H.clean);
          for (let j = 1; j < 7; j++) {
            const [p, q] = [P(...A[j], 0.1), P(...A[(j + 1) % 7], 0.1)];
            if (j < 6) b.rod([p.x, p.y, p.z], [q.x, q.y, q.z], 0.13, 0.13, 4);
          }
        }
      // little columns between the bell and the needle
      for (let i = 0; i < 18; i++) {
        const t = (i / 18) * 2 * PI;
        b.loft([[0.22, 35.3], [0.2, 37.5]], 6, 4.75 * cos(t), 0, 4.75 * sin(t)); // prettier-ignore
      }
      // small chedis on the terrace
      for (let i = 0; i < 18; i++) {
        const t = ((i + 0.5) / 18) * 2 * PI;
        b.loft([[1.35, 7.4], [1.35, 8.4], [1.1, 8.5], [1.05, 9.2], [0.95, 9.5], [0.9, 10], [0.78, 10.8], [0.5, 11.5], [0.42, 12], [0.44, 12.1], [0.34, 12.2], [0.2, 13.4], [0.03, 15.6]], 12, 22 * cos(t), 0, 22 * sin(t)); // prettier-ignore
      }
      // balustrades with posts
      for (const [r, y, n] of [
        [25.8, 7.4, 54],
        [19.9, 7.4, 40],
        [17.9, 11.4, 36],
      ]) {
        // prettier-ignore
        b.loft([[r, y + 0.75], [r, y + 0.95], [r - 0.28, y + 0.95], [r - 0.28, y + 0.75], [r, y + 0.75]], 72); // prettier-ignore
        for (let i = 0; i < n * 2; i++) {
          const t = (i / (n * 2)) * 2 * PI;
          b.loft([[0.15, y], [0.1, y + 0.4], [0.15, y + 0.75]], 5, (r - 0.14) * cos(t), 0, (r - 0.14) * sin(t)); // prettier-ignore
        }
      }
    },
    { cut: 3.4 },
  );
  for (let i = 0; i < 12; i++) {
    const t = (i / 12) * 2 * PI;
    k.glow(WP[0] + 28.5 * cos(t), WP[1] + 28.5 * sin(t), 6, 0xffd29a, 1.3, 0.2);
  }
  yield;
  prayunHalls(k);
}
// the temple beside it: ordination hall and assembly hall in their white court, a long cloister, small pavilions. From the photographs.
const HALLS = [
  // [east, north, bearing of the ridge, length, width, wall, roof, bays, tiers]
  [-3777.6, -884.5, 1.51, 29, 18, 7.6, 9.2, 6, 3],
  [-3746, -881.6, 1.51, 25, 16.5, 7.2, 8.6, 5, 3],
  [-3824.5, -881.8, 1.45, 17.5, 10, 5.2, 5.6, 4, 2],
  [-3776.8, -816.8, 1.55, 17, 9, 5, 5.2, 4, 2],
  [-3761.5, -816.8, 1.55, 17, 11, 5, 5.6, 4, 2],
];
function prayunHalls(k) {
  const H = k.H,
    lamps = [];
  for (const [x, y, a, L, W] of HALLS)
    for (const s of [-1, 1]) {
      const at = (u, v, h) => local([x, y, a], u, v, h);
      for (const u of L > 20 ? [-L * 0.3, 0, L * 0.3] : [0]) lamps.push({ at: at(u, s * (W / 2 + 3.4), 0.4), aim: at(u, (s * W) / 2, 5), color: 0xffd29c, power: 0.75, wide: 0.75, near: 5 }); // prettier-ignore
      lamps.push({
        at: at(s * (L / 2 + 6), 0, 0.4),
        aim: at((s * L) / 2, 0, 9),
        color: 0xffdcae,
        power: 0.8,
        wide: 0.7,
        near: 8,
      });
    }
  k.flat([[-3795, -907], [-3734, -903], [-3733, -866], [-3794, -868]], 0.14, 'rv-paving'); // prettier-ignore
  floodlit(k, lamps, (b) => {
    const wall = 0xf4f0e4;
    for (const [x, y, a, L, W, h, hr, n, segs] of HALLS) {
      b.at(x, y, a, 0);
      const l = L - 6,
        w = W - 5;
      b.ink(0xe6e0d0, H.clean)
        .box(0, 0, 0, L + 1, 0.8, W + 1)
        .ink(wall, H.clean)
        .box(0, 0.8, 0, l, h - 0.8, w);
      // square pillars all round carry the eaves
      const post = (u, v) =>
        b
          .ink(wall, H.clean)
          .box(u, 0.8, v, 0.62, h - 0.7, 0.62)
          .ink(0xc89a3c, H.gilt)
          .box(u, h - 0.9, v, 0.8, 0.5, 0.8);
      for (let i = 0; i <= n; i++) for (const s of [-1, 1]) post(-L / 2 + 0.8 + (i * (L - 1.6)) / n, s * (W / 2 - 0.7));
      for (const s of [-1, 1]) for (const v of W > 14 ? [-0.3, -0.1, 0.1, 0.3] : [-0.17, 0.17]) post(s * (L / 2 - 0.8), v * W);
      // windows and doors: black lacquer and gold in white and gilded frames, a pointed crown over each
      const open = (u, v, side, w0, h0) => {
        const P = side ? (s, t, o) => b.P(u + s, t, v + o * side) : (s, t, o) => b.P(u + o * Math.sign(u), t, v + s);
        const box = (s0, s1, t0, t1, o) => b.quad(P(s0, t0, o), P(s1, t0, o), P(s1, t1, o), P(s0, t1, o));
        (b.ink(0xc8963c, H.gilt), box(-w0 * 0.68, w0 * 0.68, 1.2, h0 + 0.5, 0.05));
        (b.ink(0x3a1510, H.clean), box(-w0 / 2, w0 / 2, 1.4, h0, 0.09));
        b.ink(0xc8963c, H.gilt).tri(P(-w0 * 0.75, h0 + 0.45, 0.07), P(w0 * 0.75, h0 + 0.45, 0.07), P(0, h0 + 2.1, 0.07));
      };
      for (let i = 0; i < n; i++) for (const s of [-1, 1]) open(-l / 2 + ((i + 0.5) * l) / n, (s * w) / 2, s, 1.3, h * 0.52);
      for (const s of [-1, 1]) for (const v of W > 14 ? [-w * 0.26, w * 0.26] : [0]) open((s * l) / 2, v, 0, 1.6, h * 0.6);
      thaiRoof(b, L + 1.6, W + 2.2, h, hr, { segs, field: 0xa85236, rim: 0xe9e1cc, gable: 0xc8952e });
      // the triangle behind the lowest eave, closed in white
      for (const s of [-1, 1]) b.ink(wall, H.clean).box(s * (l / 2 - 0.2), h - 0.2, 0, 0.4, hr * 0.42, w * 0.6, 0.2);
    }
    // the long cloister with a cross roof at either end
    b.at(-3801, -885.5, 1.5, 0).ink(wall, H.clean).box(0, 0, 0, 34, 3.6, 7);
    thaiRoof(b, 26, 9.4, 3.8, 3.4, { segs: 1, field: 0xb0573a, rim: 0xe9e1cc, horn: 0 });
    for (const u of [-15, 15]) {
      const [x, y] = local([-3801, -885.5, 1.5], u, 0, 0);
      b.at(x, y, 1.5 + PI / 2, 0);
      thaiRoof(b, 11, 8.4, 4.2, 3.9, { segs: 2, field: 0xb0573a, rim: 0xe9e1cc, horn: 0.7 });
    }
    // a pavilion on a cross plan by the lane
    b.at(-3800, -855, 1.5, 0).ink(wall, H.clean).box(0, 0, 0, 13, 0.7, 11);
    for (const [u, v] of [[-5, -2], [-5, 2], [5, -2], [5, 2], [-2, -4.4], [2, -4.4], [-2, 4.4], [2, 4.4]]) b.box(u, 0.7, v, 0.4, 3.6, 0.4); // prettier-ignore
    thaiRoof(b, 13, 7, 4.2, 3.6, { segs: 2, field: 0xb0573a, rim: 0xe9e1cc, horn: 0.7 });
    b.at(-3800, -855, 1.5 + PI / 2, 0);
    thaiRoof(b, 11, 6.4, 4.15, 3.4, { segs: 2, field: 0xb0573a, rim: 0xe9e1cc, horn: 0.7 });
    // court wall with its posts
    for (const [x, y, a, L] of [
      [-3764, -905.4, 0.065, 61],
      [-3763.5, -867, 0.016, 61],
      [-3794.4, -887.5, 1.55, 39],
      [-3733.6, -884.5, 1.55, 37],
    ]) {
      // prettier-ignore
      b.at(x, y, a, 0).ink(wall, H.clean);
      const n = Math.round(L / 4.4);
      for (let i = 0; i < n; i++) if (Math.abs(i - (n - 1) / 2) > 0.8) b.box(-L / 2 + ((i + 0.5) * L) / n, 0, 0, L / n, 1.3, 0.3);
      for (let i = 0; i <= n; i++) b.box(-L / 2 + (i * L) / n, 0, 0, 0.6, 1.9, 0.6).loft([[0.36, 1.9], [0.1, 2.5]], 4, -L / 2 + (i * L) / n); // prettier-ignore
    }
  });
  // the temple's school by the canal road
  k.tower(U.rect(-3773.6, -798, 32, 16.4, 0.02), 0, 9.6, 'rv-colonial', {
    roof: { surface: 'roof-screed', program: 'none', parapet: 0.9 },
  });
  khaoMo(k);
  for (const [x, y] of [[-3790, -864], [-3762, -893], [-3764, -872], [-3731, -900], [-3808, -868], [-3812, -897]]) k.tree(x, y, 0.14, 6 + ((x * 7) % 4)); // prettier-ignore
}
// the rock garden between the halls and the chedi: a hill of stones in a turtle pond, little shrines on its ledges, a red iron fence round it
const MO = [-3812.6, -858];
function khaoMo(k) {
  const H = k.H,
    at = (t, r) => [MO[0] + 6.6 * r * cos(t), MO[1] + 11.5 * r * sin(t)],
    rim = Array.from({ length: 36 }, (_, i) => at((i / 36) * 2 * PI, 1)),
    lamps = [0.4, 1.7, 2.9, 4.2, 5.4].map((t) => ({ at: [...at(t, 0.85), 0.5], aim: [...at(t, 0.2), 4], color: 0xffd49a, power: 0.9, wide: 0.9, near: 5 })); // prettier-ignore
  floodlit(
    k,
    lamps,
    (b) => {
      const w = (p, y) => b.P(p[0], y, -p[1]);
      b.at(0, 0).ink(0x2c4a3a, H.water);
      for (let i = 1; i < 35; i++) b.tri(w(rim[0], 0.34), w(rim[i], 0.34), w(rim[i + 1], 0.34));
      rim.forEach((p, i) => {
        const q = rim[(i + 1) % 36],
          a = Math.atan2(q[1] - p[1], q[0] - p[0]),
          l = Math.hypot(q[0] - p[0], q[1] - p[1]);
        b.at((p[0] + q[0]) / 2, (p[1] + q[1]) / 2, a, 0)
          .ink(0xe6dfcf, H.clean)
          .box(0, 0, 0, l + 0.1, 0.62, 0.5);
        // the fence: spears cast in iron, painted red
        b.ink(0x9c2a20, H.steel).box(0, 1.5, 0, l, 0.06, 0.05);
        for (let j = 0; j < 4; j++)
          b.rod([-l / 2 + ((j + 0.5) * l) / 4, 0.6, 0], [-l / 2 + ((j + 0.5) * l) / 4, 1.95, 0], 0.035, 0.012, 4);
        if (i % 3 === 0) b.ink(0xe6dfcf, H.clean).box(-l / 2, 0.6, 0, 0.34, 1.35, 0.34);
      });
      // boulders, higher towards the middle, each a rough lump
      for (let i = 0; i < 46; i++) {
        const u = (i / 46) ** 0.6,
          p = at(i * 2.4, 0.68 * (1 - u) + 0.04),
          R = 1.5 + hash(i) * 1.3,
          h = 1.1 + u * 5.2 + hash(i, 3) * 1.2,
          S = Array.from({ length: 7 }, (_, j) => {
            const t = (j / 7) * 2 * PI,
              q = 0.7 + 0.5 * hash(i * 9 + j, 2);
            return [q * cos(t), -q * sin(t)];
          });
        b.at(p[0], p[1], hash(i, 7) * 6, 0).ink([0x8a8274, 0x786f62, 0x9a917f, 0x6c6a5a][i % 4], H.clean);
        b.loft([[R, 0], [R * 0.95, h * 0.55], [R * 0.6, h * 0.85], [0.05, h]], S); // prettier-ignore
      }
      // shrines and small chedis on the ledges
      for (const [t, r, y, s] of [[0.3, 0.42, 3.4, 1], [2.3, 0.45, 3, 0.8], [4.1, 0.4, 3.6, 0.9], [5.3, 0.1, 6.4, 1.2]]) // prettier-ignore
        b.at(...at(t, r), t, y).ink(0xf4efe2, H.clean).loft([[0.8 * s, 0], [0.8 * s, 0.7 * s], [0.62 * s, 0.75 * s], [0.6 * s, 1.1 * s], [0.42 * s, 1.7 * s], [0.2 * s, 2 * s], [0.03, 3.6 * s]], 10); // prettier-ignore
      b.at(...at(3.3, 0.55), 0.6, 2.2).ink(0xf4efe2, H.clean);
      for (const x of [-0.8, 0.8]) for (const z of [-0.8, 0.8]) b.box(x, 0, z, 0.18, 1.7, 0.18);
      thaiRoof(b, 2.6, 2.4, 1.7, 1.5, { segs: 2, field: 0xb0573a, rim: 0xe9e1cc, horn: 0.4 });
    },
    { cut: 3.5 },
  );
  for (let i = 0; i < 7; i++) k.tree(...at(i * 0.9 + 0.3, 0.3 + 0.3 * hash(i, 4)), 1.6 + hash(i) * 2, 3 + 3 * hash(i, 8));
  for (let i = 0; i < 9; i++) k.shrub(...at(i * 0.7, 0.55), 1.6, 0.9 + hash(i));
}
