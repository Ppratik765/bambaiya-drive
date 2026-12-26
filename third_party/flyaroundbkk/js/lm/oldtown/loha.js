// Loha Prasat, the metal castle, with the halls of Wat Ratchanatdaram round it; Wat Thepthidaram to the south; Mahakan fort, the last stretch of the
// white city wall and the bridge over the canal.
import { T, SHEET, LIME, GOLD, TERRA, DKGREEN, R2, R3, hall, gableRoof, terrace, stairs, chedi, pillars, around, square, redent } from './halls.js'; // prettier-ignore
import { farTurret, spireOf } from './models.js';
import { cloister } from './mount.js';
import { inset } from './mk.js';
export const C = [-2872, 1120.5],
  TURN = -0.2566;
const PI = Math.PI,
  { cos, sin, hypot, atan2, abs } = Math,
  WHITE = 0xf0ecdf,
  GREEN = 0x47792a;
const quarter = (S, f) => {
  for (let k = 0; k < 4; k++) {
    S.push().turn((k * PI) / 2);
    f(k);
    S.pop();
  }
};
// pointed opening in the wall z = const, its sill at y
function arch(S, x, y, z, w, h, { frame = 1, lamp = 0xffa848 } = {}) {
  const b = S.far;
  b.ink(0xa8977c, T.opening, lamp).panel(w, h);
  b.poly([[x - w / 2, y, z + 0.03], [x + w / 2, y, z + 0.03], [x + w / 2, y + h * 0.79, z + 0.03], [x, y + h, z + 0.03], [x - w / 2, y + h * 0.79, z + 0.03]], [[0, 0], [w, 0], [w, h * 0.79], [w / 2, h], [0, h * 0.79]]).panel(0, 0); // prettier-ignore
  if (frame) S.put('arch', x, y, z, 0, [w, h, 1.5], { tint: WHITE, light: frame });
}
// one storey: square of half width r, walls from y0 to y1, openings in rows [[y, w, h, count], ...], turrets on the rim at half width q, n a side
function storey(S, r, y0, y1, rows, q, n, light) {
  const b = S.far,
    H = y1 - y0;
  b.ink(WHITE, T.plaster).panel(0.6, 0).flood(light, y0, 11);
  b.loft([[r + 0.45, y0], [r + 0.45, y0 + 0.7], [r, y0 + 0.95], [r, y1 - 1.15], [r + 0.25, y1 - 1.0], [r + 0.25, y1 - 0.75], [r + 0.7, y1 - 0.35], [r + 0.7, y1]], square); // prettier-ignore
  b.ink(0x9b8b7a, T.paving).panel(0.6, 0.6).flood(light * 0.6, y1, 4).poly([[-r - 0.7, y1, r + 0.7], [r + 0.7, y1, r + 0.7], [r + 0.7, y1, -r - 0.7], [-r - 0.7, y1, -r - 0.7]]).panel(0, 0); // prettier-ignore
  b.ink(WHITE, T.plaster);
  quarter(S, () => {
    for (const [y, w, h, c] of rows) for (let i = 0; i < c; i++) arch(S, ((i + 0.5) / c - 0.5) * r * 1.93, y, r, w, h);
    const c = rows[0][3];
    S.near.ink(WHITE, T.plaster).panel(0.6, 0).flood(light, y0, 11);
    for (let i = 0; i <= c; i++) {
      // pilasters with a moulded head between the bays
      const x = Math.max(-r + 0.3, Math.min(r - 0.3, (i / c - 0.5) * r * 1.93));
      S.near
        .box(x, y0 + 0.9, r + 0.09, 0.55, H - 2, 0.2, 1, { lid: false })
        .box(x, y1 - 1.7, r + 0.12, 0.78, 0.22, 0.3)
        .box(x, y1 - 1.45, r + 0.14, 0.95, 0.18, 0.36);
    }
    for (const [y, k, d] of [[y0 + 0.7, 0.1, 0.5], [y1 - 1.2, 0.1, 0.32], [y1 - 0.5, 0.12, 0.72], [y1 - 0.16, 0.16, 0.86]]) S.near.box(0, y, r + d / 2, 2 * r + 2 * d, k, d); // prettier-ignore
    // leaves standing on the cornice
    const m = Math.round((2 * r) / 0.75);
    for (let i = 0; i < m; i++) S.put('leaf', ((i + 0.5) / m - 0.5) * (2 * r + 1), y1, r + 0.55, 0, 0.62, { tint: WHITE, light });
    if (!n) return;
    for (let i = 0; i < n - 1; i++) turret(S, ((i / (n - 1)) * 2 - 1) * q, y1, q, light);
  });
  S.near.panel(0, 0).flood(0);
}
function turret(S, x, y, z, light) {
  S.put('turret', x, y, z, 0, [1.08, 0.97, 1.08], { light });
  S.lod
    .push()
    .move(x, y, z)
    .size(1.08, 0.97, 1.08)
    .flood(light, S.lod.m[7] + 1, 14);
  farTurret(S.lod);
  S.lod.pop();
}
export function* loha(S, trees) {
  const b = S.far;
  S.at(...C, TURN);
  // ---- the castle ----
  b.ink(LIME, T.plaster).flood(0.6, 0, 8).loft([[19.1, 0], [19.1, 0.5], [18.8, 0.55], [18.2, 0.55], [18.2, 1.05]], square); // prettier-ignore
  b.ink(0x9b8b7a, T.paving).panel(0.7, 0.7).flood(0.3, 1, 5).loft([[18.2, 1.05], [16, 1.05]], square).panel(0, 0); // prettier-ignore
  storey(S, 16.85, 1.05, 7.2, [[1.6, 1.75, 3.7, 7]], 14.7, 7, 1);
  yield;
  // (nine windows in each of the two middle rows, seven bays below, three above: counted from the air)
  storey(S, 12.2, 7.2, 12.4, [[8.3, 1.2, 2.6, 9]], 0, 0, 1.05);
  storey(S, 11, 12.4, 17.1, [[13.2, 1.05, 2.3, 9]], 9.6, 4, 1.05);
  storey(S, 5.6, 17.1, 24.3, [[18.4, 1.5, 3.6, 3]], 0, 0, 1.1);
  yield;
  // the great spire
  const R = redent(3, 0.1);
  b.ink(WHITE, T.plaster).flood(1.2, 22, 14).loft([[4.1, 24.3], [4.1, 24.8], [3.5, 25], [3.5, 26], [3.8, 26.2], [3.8, 26.5]], R); // prettier-ignore
  quarter(S, () => {
    S.push().move(0, 24.3, 3.85);
    b.ink(GOLD, T.gilt).flood(1.2, 22, 14).box(0, 0, -0.6, 1.9, 2.4, 1.6).ink(0x3a2410, T.opening, 0xffb050).panel(1, 1.7).poly([[-0.5, 0.3, 0.22], [0.5, 0.3, 0.22], [0.5, 1.5, 0.22], [0, 2.1, 0.22], [-0.5, 1.5, 0.22]], [[0, 0], [1, 0], [1, 1.2], [0.5, 1.7], [0, 1.2]]).panel(0, 0); // prettier-ignore
    b.ink(GOLD, T.gilt).poly([[-1.2, 2.4, 0.3], [1.2, 2.4, 0.3], [0, 4.4, -0.2]]).poly([[1.2, 2.4, 0.3], [1.2, 2.4, -1.4], [0, 4.4, -1.4], [0, 4.4, -0.2]]).poly([[-1.2, 2.4, -1.4], [-1.2, 2.4, 0.3], [0, 4.4, -0.2], [0, 4.4, -1.4]]); // prettier-ignore
    S.put('chofa', 0, 4.2, -0.2, -PI / 2, 0.75);
    S.pop();
  });
  S.both((q, fine) => {
    q.ink(0xffffff, T.spire).flood(1.3, 24, 16).push().move(0, 26.5, 0).size(3.4, 1, 3.4);
    if (fine) spireOf(q, 0, 10, R);
    else q.loft([[1.1, 0], [0.8, 1.7], [0.56, 3.4], [0.28, 5.6], [0.1, 7.4], [0.004, 10]], redent(1, 0.2)); // prettier-ignore
    q.pop().flood(0);
  });
  // stairs on the four sides, spots, clipped trees in pots, the court and its wall
  quarter(S, () => {
    stairs(S, 0, 20.4, PI / 2, 0, 1.05, 4.4, 2.3, { cheek: 0.5, light: 0.7 });
    for (let i = -6; i <= 6; i++)
      if (abs(i) > 1) S.put('topiary', i * 2.8, 0, 21.6, i, 1.2, { tint: [0x35558a, 0x9a4a2c, 0x3c6e5e][(i + 6) % 3] });
    for (const x of [-13, -7.5, 7.5, 13]) S.put('spot', x, 0.02, 23.6, PI, 1.2);
    b.ink(LIME, T.plaster).flood(0.25, 0, 4);
    for (const s of [1, -1])
      b.box(s * 15.6, 0, 26.2, 21.7, 1.5, 0.4)
        .box(s * 4.6, 0, 26.2, 0.7, 2.3, 0.7)
        .box(s * 26.2, 0, 26.2, 0.8, 1.9, 0.8);
    b.flood(0);
  });
  S.folk(-24.3, 0.03, 0, 2, 40, 10).folk(0, 0.03, 24.3, 38, 2, 9).folk(0, 7.2, 13, 24, 1.6, 6).folk(-13, 7.2, 0, 1.6, 24, 6);
  yield;
  // ---- the halls beside it ----
  const roof = (o) => ({ field: 0x4c4b48, rim: 0xb9aa90, layers: R3, ...o });
  S.at(-2830.7, 1109.8, TURN + PI / 2);
  hall(S, { L: 28, W: 15.5, y: 1.8, h: 7.6, cella: [20.5, 10], bays: [7, 3], win: 5, base: [[36, 22, 0.8], [32, 19, 1.8]], roof: roof({ field: TERRA, rim: DKGREEN, hr: 9.4, segs: [[10, 0], [13, 1], [15.5, 1.9]], over: 1.6 }) }); // prettier-ignore
  yield;
  for (const [x, z, L] of [
    [-2819.4, 1144.6, 20],
    [-2837, 1075.1, 20],
  ]) {
    S.at(x, z, TURN);
    hall(S, { L, W: 11.5, y: 1.5, h: 6.6, cella: [14.5, 7.4], bays: [6, 3], win: 5, base: [[L + 6, 17, 1.5]], roof: roof({ hr: 8.6, segs: [[6.2, 0], [L / 2 - 1.4, 1], [L / 2 + 0.2, 1.9]], over: 1.3 }) }); // prettier-ignore
  }
  yield;
  // the pavilion on the lawn: a cross of gables on gilded pillars
  S.at(-2837, 1202, TURN);
  terrace(S, 17, 17, 0, 0.7, { rail: false });
  terrace(S, 13.6, 13.6, 0.7, 1.4, { gaps: [['N', 0], ['S', 0], ['E', 0], ['W', 0]], open: 3 }); // prettier-ignore
  const col = []; // under the arms of the cross only
  for (const s of [1, -1]) for (const t of [1, -1]) col.push([s * 2.7, t * 2.7], [s * 2.7, t * 5.7], [s * 5.7, t * 2.7]);
  pillars(S, col, 1.4, 5, 0.5, { light: 1, c: GOLD, mat: T.mosaic });
  for (const a of [0, PI / 2]) {
    S.push().turn(a);
    gableRoof(S, { W: 7.4, y: 6.8, hr: 4.6, segs: [[4.4, 0], [5.9, 0.7], [7.2, 1.3]], layers: R3, field: 0xd07a30, rim: DKGREEN, open: true, light: 1 }); // prettier-ignore
    for (const s of [1, -1]) stairs(S, s * 9.4, 0, s > 0 ? PI : 0, 0, 1.4, 3, 2.6, { cheek: 0.35 });
    // beams from pillar to pillar carry the roof
    S.near.ink(0x7d2a1c, T.lacquer).flood(0.7, 1.4, 9);
    for (const s of [1, -1]) S.near.box(0, 6.38, s * 2.7, 11.9, 0.5, 0.42).box(s * 5.7, 6.38, 0, 0.42, 0.5, 5);
    S.near.ink(GOLD, T.gilt);
    for (const s of [1, -1]) S.near.box(0, 6.34, s * 2.7, 11.96, 0.08, 0.5).box(s * 5.7, 6.34, 0, 0.5, 0.08, 5);
    // boarded ceiling, and carved boards that close the gable above the beam
    S.near.ink(0x6a2114, T.lacquer).poly([[-5.7, 6.86, -2.7], [5.7, 6.86, -2.7], [5.7, 6.86, 2.7], [-5.7, 6.86, 2.7]]); // prettier-ignore
    for (const s of [1, -1]) {
      S.push()
        .move(s * 5.62, 0, 0)
        .turn((s * PI) / 2);
      S.near.ink(GOLD, T.carve, 0x18306a).panel(SHEET.scroll, 0).poly([[-2.75, 6.86, 0], [2.75, 6.86, 0], [1.8, 8.2, 0], [-1.8, 8.2, 0]], [[0, 0], [5, 0], [4.27, 1], [0.73, 1]]).panel(0, 0); // prettier-ignore
      S.pop();
    }
    S.near.flood(0);
    S.pop();
  }
  yield;
  garden(S, trees);
  yield* thep(S);
  yield* fort(S, trees);
}
// The garden round the pavilion, measured from above: lawns with stepped clipped edges between paved walks, a round bed in the middle.
export const GARDEN = [[-2862, 1201.6], [-2768.5, 1167.8], [-2766, 1222], [-2849, 1238]]; // prettier-ignore
export const BEDS = [
  [[-2821.8, 1218], [-2819, 1215], [-2809.7, 1215], [-2809.7, 1218], [-2807.5, 1218], [-2807.5, 1220.7], [-2805.4, 1220.7], [-2805.4, 1225.6], [-2812.3, 1227.1], [-2818.7, 1225]],
  [[-2804, 1223.5], [-2798.7, 1221.5], [-2798.7, 1218.5], [-2796.6, 1218.5], [-2796.6, 1214], [-2794.5, 1214], [-2794.5, 1209.8], [-2786, 1208], [-2784.6, 1214.5], [-2788, 1219.5], [-2793, 1222.5], [-2804, 1225.3]],
  [[-2823.9, 1208], [-2818.4, 1205], [-2816, 1200.6], [-2809, 1198.2], [-2809, 1205], [-2812.3, 1205], [-2812.3, 1208.5], [-2815.4, 1208.5], [-2815.4, 1211], [-2820, 1213.4], [-2823.3, 1212.8]],
  [[-2805.6, 1196.3], [-2797.7, 1195], [-2788, 1200], [-2787.4, 1204.3], [-2790, 1206], [-2798.5, 1207.3], [-2798.5, 1204.3], [-2802, 1203.7], [-2802, 1201.2], [-2805.4, 1200]],
  [[-2824, 1190.2], [-2819.7, 1189], [-2812.3, 1189], [-2810, 1194], [-2817, 1195.7], [-2821.5, 1194]],
  [[-2807.5, 1187.2], [-2803.2, 1184.7], [-2799.2, 1186], [-2799.5, 1191.5], [-2806.2, 1193], [-2807.7, 1191.5]],
  [[-2781.2, 1198.8], [-2776.4, 1192.7], [-2772.7, 1187.8], [-2768.4, 1188.4], [-2771, 1212.8], [-2777.2, 1213.4], [-2780, 1208.5], [-2780.6, 1203.7]],
  [[-2780, 1172], [-2775.8, 1170.7], [-2767.9, 1167.7], [-2768, 1180.5], [-2773, 1183.5], [-2777.6, 1184], [-2778.2, 1178]],
]; // prettier-ignore
function garden(S, trees) {
  // hedges knee high along the lawns, now and then a taller cushion at a corner
  BEDS.forEach((P, k) => {
    S.at(0, 0, 0);
    const I = inset(P, 0.55);
    S.near.ink(0x3f6a26, T.leaf).prism(P, 0, 0.5).prism(I.slice().reverse(), 0, 0.5).flat(P, 0.5, [I]);
    P.forEach(([x, y], i) => {
      if ((i + k) % 3 === 0) S.put('bush', x, 0, -y, i * 2 + k, 0.95 + ((i * 7 + k) % 5) * 0.09, { tint: GREEN });
    });
    const c = P.reduce((q, p) => [q[0] + p[0] / P.length, q[1] + p[1] / P.length], [0, 0]);
    trees.push([c[0], -c[1], 2.4 + (k % 3) * 0.7, ['frangipani', 'shrub', 'frangipani'][k % 3]]);
  });
  // the round bed
  S.at(-2804.2, 1211.6, 0);
  S.far.ink(0xd8d0be, T.stone).loft([[3.1, 0], [3.1, 0.5], [2.7, 0.5], [2.7, 0.36]], 20).ink(0x4c3a28, T.soil).poly(Array.from({ length: 12 }, (_, i) => [cos((i / 6) * PI) * 2.75, 0.38, -sin((i / 6) * PI) * 2.75])); // prettier-ignore
  for (let i = 0; i < 8; i++) S.put('bush', cos((i * PI) / 4) * 1.9, 0.38, sin((i * PI) / 4) * 1.9, i, 0.8, { tint: 0xb0466a });
  S.put('bush', 0, 0.38, 0, 1, 1.7, { tint: GREEN });
  // lamps along the walks
  for (const [x, y] of [
    [-2826, 1216],
    [-2826, 1198],
    [-2807, 1207.4],
    [-2784, 1206],
    [-2784, 1190],
    [-2794, 1182],
    [-2808, 1182],
  ]) {
    S.at(x, y, 0);
    S.put('lamp', 0, 0, 0, 0, 0.9);
  }
  // white wall with posts between garden and temple, and along the street of the city wall
  const O = [[-2906, 1208], [-2867.5, 1194.5], [-2768, 1159], [-2777.5, 1112.5], [-2787.5, 1062.5]]; // prettier-ignore
  for (let i = 1; i < O.length; i++) {
    const [a, c] = [O[i - 1], O[i]],
      l = hypot(c[0] - a[0], c[1] - a[1]),
      n = Math.round(l / 5);
    S.at((a[0] + c[0]) / 2, (a[1] + c[1]) / 2, atan2(c[1] - a[1], c[0] - a[0]));
    S.far.ink(WHITE, T.plaster).flood(0.3, 0, 4).box(0, 0, 0, l, 1.7, 0.4).flood(0);
    S.near.ink(WHITE, T.plaster).flood(0.3, 0, 4).box(0, 1.7, 0, l, 0.16, 0.62);
    for (let k = 0; k <= n; k++) S.near.box((k / n - 0.5) * l, 0, 0, 0.62, 2.05, 0.62).loft([[0.42, 2.05], [0.3, 2.2], [0.005, 2.5]], square, (k / n - 0.5) * l); // prettier-ignore
    S.near.flood(0);
  }
}
function* thep(S) {
  const b = S.far;
  const roof = (o) => ({ field: 0x6e4436, rim: 0xc9b89a, layers: R3, ...o }),
    TN = -0.262;
  S.at(-2865.7, 963.1, TN);
  hall(S, { L: 23, W: 13.5, y: 1.5, h: 7, cella: [16.5, 8.4], bays: [7, 3], win: 5, base: [[30, 20, 0.8], [26.5, 17, 1.5]], roof: roof({ field: 0x44423f, hr: 8.6, segs: [[7.6, 0], [10, 1], [11.9, 1.9]], over: 1.5 }) }); // prettier-ignore
  for (const [x, y] of [
    [-2849.5, 939.8],
    [-2841.1, 977],
    [-2895.6, 950.5],
    [-2886.4, 986.9],
  ]) {
    // four slender prangs at the corners, white with broken china
    S.at(x, y, TN);
    const P = [[3.4, 0], [3.4, 0.9], [2.9, 1], [2.9, 2.2], [3.1, 2.4], [3.1, 2.8], [2.3, 3], [2.2, 4.8], [2.4, 5], [2.4, 5.3], [1.75, 5.5], [1.7, 7.6], [1.95, 7.8], [1.9, 8.3], [1.75, 10], [1.45, 11.6], [0.95, 12.9], [0.3, 13.6], [0.1, 13.8], [0.06, 15.6], [0.004, 15.8]]; // prettier-ignore
    S.near.ink(LIME, T.china).flood(0.8, 0, 14).loft(P, redent(3, 0.1)).flood(0);
    S.lod.ink(0xd9d2c4, T.plaster).flood(0.8, 0, 14).loft([[3.3, 0], [2.9, 2.9], [2.3, 3], [2.3, 5.3], [1.8, 5.5], [1.8, 9.6], [1.0, 12.6], [0.004, 15.4]], square).flood(0); // prettier-ignore
  }
  // a low white wall from prang to prang, a gabled gate in the middle of each side
  S.at(-2868.1, 963.7, TN);
  for (const [r, half, t] of [
    [19, 24, 0],
    [24, 19, 1],
    [19, 24, 2],
    [24, 19, 3],
  ]) {
    S.push()
      .turn((t * PI) / 2)
      .move(0, 0, r);
    b.ink(LIME, T.plaster).flood(0.3, 0, 4);
    for (const s of [1, -1]) {
      const l = half - 5.2;
      b.box(s * (1.9 + l / 2), 0, 0, l, 1.7, 0.45);
      S.near
        .ink(LIME, T.plaster)
        .flood(0.3, 0, 4)
        .box(s * (1.9 + l / 2), 1.7, 0, l, 0.16, 0.7);
      b.box(s * 1.6, 0, 0, 0.8, 3, 1.5);
    }
    b.flood(0);
    S.near.flood(0);
    S.push().turn(PI / 2);
    gableRoof(S, { W: 5, y: 2.9, hr: 2.5, segs: [[1.5, 0], [2.2, 0.4]], layers: R2, field: 0x6e4436, rim: 0xc9b89a, light: 0.5 }); // prettier-ignore
    S.pop();
    S.pop();
  }
  // the vihara to the north and the preaching hall to the south
  for (const [x, y] of [
    [-2858, 996.6],
    [-2874.2, 924.5],
  ]) {
    S.at(x, y, TN);
    hall(S, { L: 20, W: 11.5, y: 1.1, h: 5.8, cella: [14.5, 7.4], bays: [6, 3], win: 4, roof: roof({ hr: 6.8, segs: [[6.6, 0], [9, 0.9], [10.8, 1.6]], over: 1.3 }) }); // prettier-ignore
  }
  yield;
}
// straight wall with battlements from a to b (plan metres), its top at h
function wall(S, a, c, h, w, { merlons = true, light = 0.7, y0 = 0 } = {}) {
  const l = hypot(c[0] - a[0], c[1] - a[1]),
    b = S.far;
  S.push();
  S.at((a[0] + c[0]) / 2, (a[1] + c[1]) / 2, atan2(c[1] - a[1], c[0] - a[0]));
  b.ink(0xe6e1d3, T.plaster).flood(light, 0, 6).box(0, y0, 0, l + w * 0.5, h - y0, w, 0.99, { lid: false }).ink(0xa39885, T.paving).panel(0.8, 0.8).poly([[-l / 2, h, w / 2], [l / 2, h, w / 2], [l / 2, h, -w / 2], [-l / 2, h, -w / 2]]).panel(0, 0); // prettier-ignore
  b.ink(0xe6e1d3, T.plaster).box(0, h - 0.35, 0, l + w * 0.5, 0.25, w + 0.4);
  // foot and a second moulding below the walk
  S.near.ink(0xe6e1d3, T.plaster).flood(light, 0, 6).box(0, y0, 0, l + w * 0.5, 0.6, w + 0.26).box(0, h - 0.8, 0, l + w * 0.5, 0.16, w + 0.2).flood(0); // prettier-ignore
  if (merlons) {
    const n = Math.max(1, Math.round(l / 1.35));
    for (let i = 0; i < n; i++) S.put('merlon', ((i + 0.5) / n - 0.5) * l, h, w / 2 - 0.25, 0, [1.1, 1.15, 1], { light });
    S.lod
      .ink(0xe6e1d3, T.plaster)
      .flood(light, 0, 6)
      .box(0, h, w / 2 - 0.25, l, 0.95, 0.4);
  }
  b.flood(0);
  S.pop();
}
const poly = (cx, cy, r, n, a0) =>
  Array.from({ length: n }, (_, i) => [cx + cos(a0 + (i / n) * 2 * PI) * r, cy + sin(a0 + (i / n) * 2 * PI) * r]);
function* fort(S, trees) {
  const F = [-2728.8, 1207.9],
    b = S.far,
    A = -0.13,
    O = poly(...F, 19.6, 8, A),
    I = poly(...F, 10.8, 8, A),
    K = poly(...F, 4.6, 8, A);
  // three drums, one inside the other; cannon look out between the battlements of the lowest
  const drum = (P, y0, h, w, floor, light) => {
    b.ink(0xcfc7b6, T.paving).panel(0.8, 0.8).flood(0.2, floor, 5).flat(P, floor, [], A).panel(0, 0); // prettier-ignore
    P.forEach((p, i) => wall(S, p, P[(i + 1) % P.length], h, w, { light, y0 }));
  };
  drum(O, 0, 4.6, 1.5, 3.9, 0.9);
  drum(I, 3.9, 8.8, 1.0, 8.2, 1);
  b.ink(0xe6e1d3, T.plaster).flood(1.1, 8, 9).prism(K, 8.2, 13.4).flat(poly(...F, 5, 8, A), 13.4).prism(poly(...F, 5, 8, A), 13.1, 13.5); // prettier-ignore
  S.at(...F, A + PI / 8);
  b.loft([[5.0, 13.4], [4.2, 14.6], [1.6, 16.6], [0.5, 17.2], [0.3, 18], [0.004, 19.4]], 8).flood(0); // prettier-ignore
  for (let k = 0; k < 8; k++) {
    S.push().turn((k * PI) / 4 + PI / 2);
    arch(S, 0, 9.2, 4.27, 1.15, 2.7, { frame: 1.1 });
    S.pop();
  }
  for (let i = 0; i < 14; i++) {
    const a = 0.272 + (i / 14) * 2 * PI;
    if (cos(a) < -0.85) continue; // the stairs are there
    S.at(F[0] + cos(a) * 16, F[1] + sin(a) * 16, a);
    S.put('fieldgun', 0, 3.9, 0, 0, 1);
  }
  for (let i = 0; i < 8; i++) {
    const a = A + ((i + 0.5) / 8) * 2 * PI,
      r = 19.6 * cos(PI / 8) + 0.76;
    S.at(F[0] + cos(a) * r, F[1] + sin(a) * r, a + PI / 2);
    for (const x of [-4.4, 0, 4.4]) arch(S, x, 1.0, 0, 0.9, 1.5, { frame: 0.8, lamp: 0x201408 });
  }
  S.at(F[0] - 13.8, F[1], 0.2);
  stairs(S, -6.5, 3, 0, 0, 3.9, 2.6, 7, { light: 0.6 });
  stairs(S, 2.4, -4.6, -0.9, 3.9, 8.2, 2, 6.5, { light: 0.8 });
  yield;
  // the city wall and its gate, park and trees behind it
  const W = [[-2738.6, 1183], [-2745.6, 1157], [-2752.2, 1133], [-2760.4, 1096], [-2768.6, 1057], [-2776, 1022]]; // prettier-ignore
  for (let i = 1; i < W.length; i++) wall(S, W[i], W[i - 1], 4.0, 2.4, { light: 0.75 });
  for (const i of [2, 4]) {
    const [x, y] = W[i];
    S.at(x, y, atan2(W[i - 1][1] - W[i + 1][1], W[i - 1][0] - W[i + 1][0]));
    b.ink(0xe6e1d3, T.plaster).flood(0.8, 0, 7).box(0, 0, 0, 5.2, 5.6, 3.6, 0.97).box(0, 5.4, 0, 5.6, 0.3, 4).flood(0); // prettier-ignore
    for (const s of [1, -1]) {
      S.push().turn(s > 0 ? 0 : PI);
      arch(S, 0, 0, 1.79, 1.9, 3.6);
      for (let q = -1.5; q <= 1.5; q++) S.put('merlon', q * 1.3, 5.7, 1.6, 0, [1.1, 1.1, 1]);
      S.pop();
    }
  }
  // big trees along the water and north-east of the fort, small ones by the wall, lawn between them
  const BIG = [[-2698, 1210, 11], [-2694.3, 1206.6, 12], [-2692.1, 1199.8, 11], [-2692, 1195.3, 11], [-2694.2, 1177.3, 12], [-2695.5, 1172.8, 11], [-2703, 1171, 9], [-2712, 1121, 11], [-2708.6, 1125, 10], [-2712, 1111, 11], [-2720, 1113, 12], [-2732, 1110, 11], [-2744, 1111, 9], [-2736, 1137, 9], [-2718, 1137, 10], [-2727, 1096, 12], [-2716, 1096, 11], [-2742, 1095, 10], [-2721, 1082, 10], [-2726, 1060, 11], [-2731, 1049, 11], [-2741, 1043, 11], [-2751, 1056, 9], [-2746, 1029, 10], [-2734, 1033, 10], [-2757, 1041, 8], [-2737, 1020, 9], [-2755, 1023, 8]], // prettier-ignore
    KINDS = ['rain', 'fig', 'rain2', 'tamarind', 'mango'];
  BIG.forEach(([x, y, h], i) => trees.push([x, -y, h, KINDS[i % 5]]));
  let seed = 31;
  const rnd = () => (seed = (seed * 48271) % 2147483647) / 2147483647;
  for (let i = 0; i < 46; i++) {
    const t = rnd(),
      j = Math.min(4, Math.floor(t * 5)),
      f = t * 5 - j,
      off = 3.5 + rnd() * 11;
    trees.push([W[j][0] + (W[j + 1][0] - W[j][0]) * f + off, -(W[j][1] + (W[j + 1][1] - W[j][1]) * f - off * 0.2), 2 + rnd() * 2.6, ['shrub', 'frangipani', 'shrub', 'flame'][i % 4]]); // prettier-ignore
  }
  // the bridge: white, with obelisk posts and lamps
  S.at(-2653.8, 1194.5, PI / 2);
  b.ink(0xe9e4d6, T.plaster).flood(0.5, 0, 6);
  for (const s of [1, -1]) {
    b.box(0, 0.1, s * 3.7, 44, 1.15, 0.35);
    for (const x of [-21.5, -7, 7, 21.5]) {
      b.box(x, 0, s * 3.7, 0.9, 2.1, 0.8)
        .box(x, 2.1, s * 3.7, 1.1, 0.18, 1)
        .box(x, 2.28, s * 3.7, 0.6, 0.9, 0.6, 0.15, { lid: false });
      if (abs(x) < 10) S.put('lamp', x * 0.4, 0.2, s * 3.7, 0, 1);
    }
  }
  b.flood(0);
  // the avenue crosses the canal beside the fort: stone piers with lanterns, cast-iron railings between them
  S.at(-2696.5, 1245.4, 0.605);
  b.ink(0xddd6c8, T.stone).flood(0.4, 0, 6).box(0, -0.2, 0, 25, 0.62, 0.7);
  for (const x of [-12, -4, 4, 12]) {
    const h = abs(x) > 9 ? 2.9 : 1.35;
    b.box(x, 0, 0, 1.25, 0.6, 1.25).box(x, 0.6, 0, 0.95, h - 0.6, 0.95, 0.94).box(x, h, 0, 1.2, 0.2, 1.2).box(x, h + 0.2, 0, 0.85, 0.22, 0.85, 0.7); // prettier-ignore
    if (abs(x) > 9) S.put('lamp', x, h + 0.35, 0, 0, 0.42);
  }
  b.flood(0);
  for (const x of [-8, 0, 8]) {
    S.near.ink(0x31503f, T.carve).panel(SHEET.scroll, 3).poly([[x - 3.4, 0.46, 0], [x + 3.4, 0.46, 0], [x + 3.4, 1.18, 0], [x - 3.4, 1.18, 0]], [[0, 0], [5, 0], [5, 1], [0, 1]]).panel(0, 0); // prettier-ignore
    S.both((q) => q.ink(0x31503f, T.bronze).box(x, 1.18, 0, 6.9, 0.09, 0.16));
  }
  yield;
}
