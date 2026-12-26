// Wat Suthat: the great vihara on its two terraces inside a cloister lined with Buddhas, the long ordination hall; the Giant Swing on its island in
// the traffic; the square of the City Hall.
import { T, SHEET, LIME, GOLD, TERRA, DKGREEN, R2, R3, R4, hall, gableRoof, terrace, stairs, window, pillars, around, square, redent } from './halls.js'; // prettier-ignore
import { cloister } from './mount.js';
import { swing } from './swing.js';
export const TURN = -0.116;
const PI = Math.PI,
  { cos, sin, hypot, abs } = Math;
export function* suthat(S, trees) {
  yield* vihara(S);
  yield* ubosot(S);
  S.at(-3209.4, 704.2, TURN);
  // (the measured outline: 90 m east-west, 100 m north-south; ridges along the wings, gables at corners and gates)
  yield;
  cloister(S, 90, 100, 7.6, {
    h: 4.8,
    hr: 4.9,
    layers: R3,
    field: TERRA,
    rim: DKGREEN,
    y: 1,
    buddhas: 2.02,
    gable: 2,
    light: 0.6,
    corners: true,
  });
  yield;
  // the court inside
  S.far.ink(0xa08c74, T.paving).panel(1.2, 1.2).poly([[-37.5, 0.05, 42.5], [37.5, 0.05, 42.5], [37.5, 0.05, -42.5], [-37.5, 0.05, -42.5]]).panel(0, 0); // prettier-ignore
  for (const s of [1, -1])
    for (let i = -3; i <= 3; i++) {
      S.put('topiary', s * 30.5, 0.05, i * 9.5, i, 1.5, { tint: 0x35558a });
      if (i % 2) S.put('guard', s * 32.5, 0.05, i * 9.5 + 4, s > 0 ? -PI / 2 : PI / 2, 1);
    }
  S.folk(0, 0.05, 34, 56, 7, 14).folk(-29, 0.05, 0, 5, 50, 8).folk(29, 0.05, 0, 5, 50, 8);
  // small halls and gates round the two courts
  for (const [x, y, a, L, W] of [
    [-3262, 668, PI / 2, 15, 8.5],
    [-3262, 742, PI / 2, 13, 8],
    [-3158, 668, PI / 2, 14, 8],
    [-3268, 640, PI / 2, 12, 7.5],
  ]) {
    // prettier-ignore
    S.at(x, y, TURN + a);
    hall(S, { L, W, y: 0.6, h: 4, cella: [L - 3.4, W - 3], bays: [5, 2], win: 4, roof: { field: TERRA, rim: DKGREEN, hr: 4.6, segs: [[L / 2 - 2, 0], [L / 2 + 1, 0.7]], over: 1 } }); // prettier-ignore
  }
  yield;
  // white boundary wall along the streets
  S.at(0, 0, 0);
  const O = [[-3154.5, 585], [-3142, 763], [-3255.5, 772.5], [-3276, 588]]; // prettier-ignore
  // the grounds are paved; pale walks divide the court between cloister and ordination hall and frame the hall
  S.far.ink(0x8d7f6c, T.paving).panel(1.6, 1.6).poly(O.map(([x, y]) => [x, 0.03, -y])).panel(0, 0); // prettier-ignore
  for (const [x, y, l, w, a] of [
    [-3202, 639.5, 92, 1.1, TURN],
    [-3236.6, 649.4, 17, 0.9, TURN + PI / 2],
    [-3216, 647, 17, 0.9, TURN + PI / 2],
    [-3194.6, 644.6, 17, 0.9, TURN + PI / 2],
    [-3166, 645, 112, 0.9, TURN + PI / 2],
  ]) {
    S.at(x, y, a);
    S.far.ink(0xc9c0ae, T.stone).box(0, 0, 0, l, 0.12, w, 1);
  }
  O.forEach((p, i) => {
    const q = O[(i + 1) % 4],
      l = hypot(q[0] - p[0], q[1] - p[1]);
    S.at((p[0] + q[0]) / 2, (p[1] + q[1]) / 2, Math.atan2(q[1] - p[1], q[0] - p[0]));
    S.far.ink(LIME, T.plaster).flood(0.35, 0, 5);
    const g = i === 1 ? 8 : 0;
    for (const s of g ? [1, -1] : [0]) {
      const L = g ? l / 2 - g : l;
      S.far.box(s * (g + L / 2), 0, 0, L, 2.3, 0.5).box(s * (g + L / 2), 2.3, 0, L, 0.3, 0.9, 0.6);
      const n = Math.round(L / 6);
      for (let k = 0; k <= n; k++)
        S.near
          .ink(LIME, T.plaster)
          .flood(0.35, 0, 5)
          .box(s * (g + (k / n) * L) - (s ? 0 : L / 2), 0, 0, 0.7, 2.75, 0.75)
          .flood(0);
    }
    if (g)
      for (const s of [1, -1]) {
        S.far.box(s * g, 0, 0, 1.3, 4.4, 1.3).box(s * g, 4.4, 0, 1.6, 0.25, 1.6).loft([[0.7, 4.65], [0.5, 5.2], [0.2, 5.6], [0.004, 6.6]], square, s * g); // prettier-ignore
        S.put('guard', s * (g - 2.2), 0, 1.4, 0, 1.25);
      }
    S.far.flood(0);
  });
  yield;
  // old trees between the courts and along the streets
  for (const [x, y, h, k] of [[-3255, 650, 9, 'fig'], [-3224, 648, 10, 'rain2'], [-3204, 646, 9, 'fig'], [-3268, 746, 9, 'tamarind'], [-3271, 706, 10, 'rain2'], [-3272, 680, 8, 'mango'], [-3150, 738, 9, 'tamarind'], [-3149, 712, 8, 'mango'], [-3151, 690, 10, 'fig'], [-3153, 656, 8, 'flame'], [-3156, 640, 9, 'mango'], [-3238, 765, 7, 'frangipani'], [-3208, 762, 8, 'tamarind'], [-3172, 760, 7, 'frangipani']]) trees.push([x, -y, h, k]); // prettier-ignore
  yield* swing(S, TURN);
  yield* cityHall(S, trees);
}
function* vihara(S) {
  const V = [-3208.2, 702.5],
    b = S.far;
  S.at(...V, TURN + PI / 2); // ridge runs north-south: local x points north
  // two terraces; 28 small Chinese pagodas stand along the lower railing
  terrace(S, 58.6, 45.6, 0, 1.3, { gaps: [['E', 0], ['W', 0], ['N', -9], ['N', 9], ['S', -9], ['S', 9]], open: 4, light: 0.5 }); // prettier-ignore
  terrace(S, 48, 35, 1.3, 2.9, {
    gaps: [
      ['E', 0],
      ['W', 0],
      ['N', 0],
      ['S', 0],
    ],
    open: 4.4,
    light: 0.6,
  });
  let n = 0;
  for (const s of [1, -1]) {
    for (const x of [3.2, 14.7, 20.9, 27.1]) for (const e of [1, -1]) S.put('pagoda', e * x, 1.3, s * 20.4, n++, 1.05);
    for (let i = 0; i < 6; i++) S.put('pagoda', s * 27, 1.3, -13.7 + i * 5.48, n++, 1.05);
    stairs(S, s * 31.6, 0, s > 0 ? PI : 0, 0, 1.3, 3.4, 2.3, { light: 0.5 });
    stairs(S, s * 26.9, 0, s > 0 ? PI : 0, 1.3, 2.9, 4.2, 2.9, { light: 0.5 });
    for (const x of [-9, 9]) stairs(S, x, s * 25.1, s > 0 ? PI / 2 : -PI / 2, 0, 1.3, 3.4, 2.3, { light: 0.5 }); // prettier-ignore
    // four narrow open pavilions beside the porches
    for (const x of [-20.6, 20.6]) {
      S.push().move(x, 2.9, s * 13.4);
      terrace(S, 7.4, 4.2, 0, 0.45, { rail: false, light: 0.6 });
      pillars(S, around(5.6, 2.6, 2, 1), 0.45, 2.7, 0.34, { light: 0.6, afar: false });
      gableRoof(S, {
        W: 4.4,
        y: 3.2,
        hr: 2.3,
        segs: [
          [2.6, 0],
          [3.9, 0.4],
        ],
        layers: R2,
        field: TERRA,
        rim: DKGREEN,
        light: 0.6,
        open: true,
      });
      S.pop();
    }
  }
  // the hall: square room, pillars all round, a porch at either end
  const y = 2.9,
    H = 12.2,
    L = 26.4,
    W = 25.6,
    G = 0.95;
  pillars(S, around(L - 1.6, W - 1.6, 5, 5), y, H, 1.25, { light: G });
  b.ink(LIME, T.plaster)
    .flood(G, y, 11)
    .box(0, y, 0, 20.5, H + 1.6, 18.4, 1, { lid: false });
  S.near.ink(LIME, T.plaster).flood(G, y, 11).box(0, y, 0, 21.3, 0.8, 19.2).box(0, y + 0.8, 0, 20.9, 0.4, 18.8).box(0, y + H - 0.9, 0, 21, 0.8, 18.9).flood(0); // prettier-ignore
  b.ink(GOLD, T.carve, 0x6a1713)
    .panel(SHEET.scroll, 0)
    .flood(G * 0.8, y, 12);
  for (let k = 0; k < 4; k++) {
    const l = k % 2 ? W : L,
      z = (k % 2 ? L : W) / 2 - 0.15;
    b.push().turn((k * PI) / 2).poly([[-l / 2, y + H, z], [l / 2, y + H, z], [l / 2, y + H + 1, z], [-l / 2, y + H + 1, z]], [[0, 0], [l / 1.4, 0], [l / 1.4, 1], [0, 1]]).pop(); // prettier-ignore
  }
  b.flood(0).panel(0, 0);
  S.near.ink(0x6d1a12, T.carve, 0).panel(SHEET.lacquer, 2).poly([[-L / 2, y + H + 0.05, -W / 2], [L / 2, y + H + 0.05, -W / 2], [L / 2, y + H + 0.05, W / 2], [-L / 2, y + H + 0.05, W / 2]], [[0, 0], [11, 0], [11, 10], [0, 10]]).panel(0, 0); // prettier-ignore
  for (const s of [1, -1]) {
    for (let i = 0; i < 5; i++) window(S, (i - 2) * 3.9 * s, y + 2.6, s * 9.22, s > 0 ? 0 : PI, 1.6, 4.1, { light: 1 });
    // three huge carved doors, the middle one tallest
    for (const z of [-5.6, 0, 5.6])
      window(S, s * 10.27, y + 0.5, z, (s * PI) / 2, z ? 2 : 2.5, z ? 5 : 6, { door: true, light: 1.1 });
    // porch: two more rows of pillars, lower
    const P = [];
    for (const x of [17, 21.4]) for (let i = 0; i < 4; i++) P.push([s * x, (i / 3 - 0.5) * 15]);
    pillars(S, P, y, 8.4, 1.05, { light: G });
    S.near.ink(0x6d1a12, T.carve, 0).panel(SHEET.lacquer, 2).poly([[s * 13, y + 8.5, -8.1], [s * 22, y + 8.5, -8.1], [s * 22, y + 8.5, 8.1], [s * 13, y + 8.5, 8.1]], [[0, 0], [3, 0], [3, 6.5], [0, 6.5]]).panel(0, 0); // prettier-ignore
    b.ink(GOLD, T.carve, 0x6a1713)
      .panel(SHEET.scroll, 0)
      .flood(G * 0.8, y, 12);
    b.push().turn((s * PI) / 2).poly([[-7.8, y + 8.4, 21.6], [7.8, y + 8.4, 21.6], [7.8, y + 9.05, 21.6], [-7.8, y + 9.05, 21.6]], [[0, 0], [12, 0], [12, 1], [0, 1]]).pop().panel(0, 0).flood(0); // prettier-ignore
  }
  yield;
  gableRoof(S, { W: 30.6, y: y + H + 0.6, hr: 14.6, segs: [[10.6, 0], [13.5, 1.35]], layers: R4, field: TERRA, rim: DKGREEN, glass: 0x1a3c5c, light: 0.75 }); // prettier-ignore
  gableRoof(S, { W: 19.4, y: y + 8.9, hr: 9.6, segs: [[19.8, 0], [23.6, 1.2]], from: 12, layers: R3, field: TERRA, rim: DKGREEN, glass: 0x1a3c5c, light: 0.75 }); // prettier-ignore
  for (const x of [-14, 0, 14]) for (const s of [1, -1]) S.put('spot', x, 2.92, s * 15.6, s > 0 ? PI : 0, 1.3); // prettier-ignore
  for (const s of [1, -1]) for (const x of [-20, 20]) S.put('lamp', x, 2.9, s * 14.8, 0, 1.1), S.put('guard', s * 24.8, 1.3, x * 0.16, s > 0 ? PI / 2 : -PI / 2, 1.15); // prettier-ignore
  yield;
}
function* ubosot(S) {
  const b = S.far;
  S.at(-3217.4, 617.2, -0.095);
  // the walled court with eight boundary stones in little houses
  terrace(S, 90, 38.5, 0, 1.0, { gaps: [['E', 0], ['W', 0], ['N', 0], ['S', 0]], open: 4.5, light: 0.5, railH: 1.5 }); // prettier-ignore
  terrace(S, 73, 25.6, 1.0, 2.6, {
    gaps: [
      ['E', 5],
      ['E', -5],
      ['W', 5],
      ['W', -5],
    ],
    open: 3.4,
    light: 0.6,
  });
  for (const [x, z] of [[-41.6, -16.2], [0, -16.2], [41.6, -16.2], [-41.6, 16.2], [0, 16.2], [41.6, 16.2], [-42, 0], [42, 0]]) S.put('sema', x, 1, z, 0, 1.15); // prettier-ignore
  for (const s of [1, -1]) {
    for (const z of [5, -5]) stairs(S, s * (36.5 + 2.7), z, s > 0 ? PI : 0, 1.0, 2.6, 3.2, 2.7, { light: 0.5 });
    stairs(S, s * 46.6, 0, s > 0 ? PI : 0, 0, 1.0, 4.2, 1.7, { light: 0.4 });
    stairs(S, 0, s * 20.9, s > 0 ? PI / 2 : -PI / 2, 0, 1.0, 4.2, 1.7, { light: 0.4 });
  }
  const y = 2.6,
    H = 9.6,
    L = 65.6,
    W = 19.8,
    G = 0.85;
  pillars(S, around(L - 1.4, W - 1.4, 17, 5), y, H, 1.1, { light: G });
  b.ink(LIME, T.plaster)
    .flood(G, y, 10)
    .box(0, y, 0, 53, H + 1.4, 13.2, 1, { lid: false });
  S.near
    .ink(LIME, T.plaster)
    .flood(G, y, 10)
    .box(0, y, 0, 53.8, 0.8, 14)
    .box(0, y + 0.8, 0, 53.4, 0.4, 13.6)
    .flood(0);
  b.ink(GOLD, T.carve, 0x6a1713)
    .panel(SHEET.scroll, 0)
    .flood(G * 0.8, y, 10);
  for (let k = 0; k < 4; k++) {
    const l = (k % 2 ? W : L) - 1,
      z = (k % 2 ? L : W) / 2 - 0.85;
    b.push().turn((k * PI) / 2).poly([[-l / 2, y + H, z], [l / 2, y + H, z], [l / 2, y + H + 0.36, z], [-l / 2, y + H + 0.36, z]], [[0, 0], [Math.round(l / 1.3), 0], [Math.round(l / 1.3), 1], [0, 1]]).pop(); // prettier-ignore
  }
  b.flood(0).panel(0, 0);
  S.near.ink(0x6d1a12, T.carve, 0).panel(SHEET.lacquer, 2).poly([[-L / 2, y + H + 0.05, -W / 2], [L / 2, y + H + 0.05, -W / 2], [L / 2, y + H + 0.05, W / 2], [-L / 2, y + H + 0.05, W / 2]], [[0, 0], [28, 0], [28, 9], [0, 9]]).panel(0, 0); // prettier-ignore
  for (const s of [1, -1]) {
    for (let i = 0; i < 13; i++) window(S, s * (i - 6) * 3.9, y + 2.2, s * 6.62, s > 0 ? 0 : PI, 1.45, 3.5, { light: 0.95 });
    for (const z of [-4, 4]) window(S, s * 26.52, y + 0.4, z, (s * PI) / 2, 2.2, 5, { door: true, light: 1 });
    for (let i = -3; i <= 3; i++) S.put('spot', i * 10, 1.02, s * 14.6, s > 0 ? PI : 0, 1.2);
  }
  gableRoof(S, { W: 22.8, y: y + H + 0.5, hr: 13.2, segs: [[23, 0], [29, 1.4], [34.4, 2.7]], layers: R4, field: 0x23302a, rim: 0xc4683f, glass: 0x1c3a30, light: 0.7 }); // prettier-ignore
  yield;
}
function* cityHall(S, trees) {
  // four dark basins, a sunk star, long seats, two double rows of small trees
  const b = S.far;
  const V = (x, y, a, f) => {
    S.at(x, y, a);
    f();
  };
  for (const [x, y] of [[-3160, 898], [-3144, 896], [-3167.4, 858], [-3150, 856.4]]) V(x, y, TURN, () => {
      b.ink(0xb9b2a4, T.stone).loft([[4.1, 0], [4.1, 0.55], [3.6, 0.55], [3.6, 0.2]], square); // prettier-ignore
      b.ink(0x0b1a1c, T.stone).poly([[-3.6, 0.42, 3.6], [3.6, 0.42, 3.6], [3.6, 0.42, -3.6], [-3.6, 0.42, -3.6]]); // prettier-ignore
      for (const [q, r] of square) S.put('lamp', q * 5.4, 0, r * 5.4, 0, 0.9);
    }); // prettier-ignore
  V(-3159.4, 838, TURN + PI / 4, () => {
    b.ink(0xc9c2b2, T.stone).loft([[5, 0], [5, 0.3], [4.4, 0.3], [4.4, 0.05]], square).ink(0x6e5a48, T.paving).panel(0.5, 0.5).poly([[-4.4, 0.08, 4.4], [4.4, 0.08, 4.4], [4.4, 0.08, -4.4], [-4.4, 0.08, -4.4]]).panel(0, 0); // prettier-ignore
  });
  // long seats and hedges along both edges
  for (const [x, y] of [[-3197.5, 890], [-3203.5, 838], [-3107, 885], [-3113, 836]]) V(x, y, TURN + PI / 2, () => {
      b.ink(0xd8d0c0, T.stone).box(0, 0, 0, 40, 0.5, 4.2).ink(0x9f8b76, T.paving).box(0, 0.5, 0, 39, 0.02, 1);
      for (const s of [1, -1]) b.ink(0x2a4a18, T.leaf).box(0, 0.5, s * 1.4, 39.4, 0.8, 0.9);
    }); // prettier-ignore
  V(-3162, 826.8, TURN, () =>
    b.ink(0x1c3014, T.leaf).box(0, 0, 0, 18, 1.2, 1.5).ink(0xd8d0c0, T.stone).box(0, 0, 0, 18.6, 0.4, 2.1),
  );
  for (const s of [1, -1])
    for (let i = 0; i < 9; i++)
      for (const k of [0, 1]) {
        const y = 826 + i * 11.4,
          x = -3158.5 + (y - 830) * 0.107 + s * (21.5 + k * 9);
        trees.push([x, -y, 5 + ((i * 7 + k * 3) % 5) * 0.4, 'tamarind']);
        if (!k)
          V(x - s * 4, y + 5, TURN + PI / 2, () => {
            b.ink(0xc9c2b2, T.stone).box(0, 0, 0, 7, 0.45, 1);
            if (i % 2) S.put('lamp', 0, 0, s * 2, 0, 1);
          });
      }
  yield;
}
