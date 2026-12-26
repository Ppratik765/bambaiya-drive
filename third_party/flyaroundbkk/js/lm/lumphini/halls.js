// The larger houses of the park: Lumphini Hall, the public library, the youth and sports centre with its pool, the vocational school,
// the bandstand, the food court and the offices. Each function draws one of them at its place on the map.
import { S, PI, cos, sin, hypot, max, CREAM, WHITE, STONE, RED, WOOD, STEEL, WARM } from './make.js';
import { walls, roof, house, posts, plinth, box2, ringOf, tent, edges } from './make.js';
const rad = (a) => (a * PI) / 180;
const dim = (k) => WARM.map((c) => c * k);
// Lumphini Hall, the dance hall of the 1950s: a long white hall under a low metal roof, an entrance block with a bowed front, and a
// round glazed stair that looks at the lotus pond
export function hall(b) {
  b.push().at(1139.4, -1674, rad(155.5));
  const f = b.fine,
    main = box2(54, 27, -9, 0.1),
    side = box2(54, 7.6, -9, -17.2);
  b.lights = [];
  for (let i = 0; i < 6; i++) b.flood(-32 + i * 9.4, 0.4, 17.5, 1.5, 5, [1, 0.74, 0.46]);
  for (let i = 0; i < 4; i++) b.flood(41, 0.4, -11 + i * 7.6, 1.5, 5, [1, 0.74, 0.46]);
  b.flood(25, 0.5, 23.5, 2, 5, [1, 0.72, 0.42]);
  plinth(b, box2(76, 38.5, -0.4, -1.6), 0.45);
  // the hall: tall windows between fins, clerestory above the aisle
  walls(b, main, 0.45, 8.4, { win: [2.3, 4.6, 1.5], every: 4.2, colour: WHITE, blind: [0], glow: 0.9 });
  walls(b, side, 0.45, 4.9, { win: [2.6, 2.1, 1.1], every: 4.2, colour: WHITE, glow: 0.7 });
  b.ink(0xd8d5cc, S.lead).floor(box2(55, 8.4, -9, -17.4), 5.0);
  if (f) b.ink(0xe8e4d8, S.smooth).mould(box2(55, 8.4, -9, -17.4), [[0, 4.6], [0.15, 4.6], [0.15, 5.1], [-0.1, 5.1]], { closed: true }); // prettier-ignore
  roof(b, 54, 27, 8.4, 2.9, { hip: 0, over: 1.1, colour: 0xe2e1db, mat: S.lead, x: -9, z: 0.1, cap: false, gable: WHITE });
  if (f) {
    b.ink(0xf3f0e8, S.smooth);
    for (let i = 0; i <= 12; i++) b.box(-34.2 + i * 4.2, 0.45, 13.95, 0.34, 8.1, 0.75);
    // ventilators along the ridge
    b.ink(0xc9c8c2, S.steel);
    for (let i = 0; i < 6; i++) b.box(-31 + i * 9, 11.1, 0.1, 2.6, 0.55, 1.3);
  }
  // entrance block with its bowed front
  const bow = [];
  for (let i = 0; i <= (f ? 12 : 5); i++) {
    const t = i / (f ? 12 : 5),
      z = -12.8 + t * 25.6;
    bow.push([34.2 + 3.1 * sin(PI * t), z]);
  }
  const front = [[18, -17], [33.4, -17], ...bow, [18, 13]]; // prettier-ignore
  walls(b, front, 0.45, 10.2, { blind: Array.from({ length: 30 }, (_, i) => i), colour: 0xf2efe7 });
  b.ink(0xbfbab0, S.concrete).floor(front, 9.9);
  b.ink(0xf2efe7, S.smooth).mould(front, [[0, 9.4], [0.35, 9.4], [0.35, 10.7], [-0.15, 10.7], [-0.15, 9.9]], { closed: true }); // prettier-ignore
  // glass and columns behind a deep canopy
  for (let i = 0; i + 1 < bow.length; i++) {
    const [p, q] = [bow[i], bow[i + 1]];
    b.ink(0x51605f, S.glass).shine(dim(1.1));
    b.quad([p[0] + 0.12, 0.6, p[1]], [q[0] + 0.12, 0.6, q[1]], [q[0] + 0.12, 4.3, q[1]], [p[0] + 0.12, 4.3, p[1]]);
    b.quad([p[0] + 0.12, 5.6, p[1]], [q[0] + 0.12, 5.6, q[1]], [q[0] + 0.12, 8.7, q[1]], [p[0] + 0.12, 8.7, p[1]]);
    b.shine(null);
    if (f) b.ink(0xf6f3ea, S.smooth).box(p[0] + 0.3, 0.45, p[1], 0.7, 9, 0.28);
  }
  const lip = bow.map(([x, z]) => [x + 3.6, z * 1.02]);
  b.ink(0xf4f1e8, S.smooth);
  for (let i = 0; i + 1 < bow.length; i++) {
    const [p, q, r, s] = [bow[i], bow[i + 1], lip[i + 1], lip[i]];
    b.quad([p[0], 4.95, p[1]], [q[0], 4.95, q[1]], [r[0], 4.95, r[1]], [s[0], 4.95, s[1]]);
    b.quad([s[0], 4.55, s[1]], [r[0], 4.55, r[1]], [r[0], 4.95, r[1]], [s[0], 4.95, s[1]]);
    if (f) b.shine(dim(0.35)).quad([p[0], 4.56, p[1]], [s[0], 4.56, s[1]], [r[0], 4.56, r[1]], [q[0], 4.56, q[1]]).shine(null); // prettier-ignore
  }
  if (f) for (let i = 1; i < bow.length; i += 2) b.ink(0xf6f3ea, S.smooth).rod([lip[i][0] - 0.5, 0, lip[i][1]], [lip[i][0] - 0.5, 4.6, lip[i][1]], 0.17, 0.17, 10); // prettier-ignore
  // round stair
  b.push().move(24.4, 0, 16.6);
  const n = f ? 22 : 9;
  b.ink(0x56676a, S.glass).shine(dim(1.3)).loft([[3.95, 0.7], [3.95, 8.3]], n).shine(null); // prettier-ignore
  b.ink(0xf4f1e9, S.smooth).loft([[4.3, 0], [4.3, 0.9], [4.0, 0.9]], n).loft([[4.0, 8.2], [4.45, 8.2], [4.45, 9.1], [0.02, 9.35]], n); // prettier-ignore
  if (f) for (const [x, z] of ringOf(16, 4.05)) b.box(x, 0.8, z, 0.24, 7.6, 0.24);
  b.pop();
  // stage tower at the far end
  walls(b, box2(9, 24, -40.5 + 8.6, 0.1), 8.4, 12.6, { blind: [0, 1, 2, 3], colour: WHITE });
  b.ink(0xbfbab0, S.concrete).floor(box2(9, 24, -31.9, 0.1), 12.6);
  b.lights = [];
  b.pop();
  // open-air stage and ring garden in front, towards Rama IV
  b.push().at(1117, -1713, rad(155.5));
  b.ink(0xcfc6b4, S.granite);
  if (f)
    for (let k = 0; k < 4; k++)
      b.mould(ringOf(1, 1).concat(Array.from({ length: 19 }, (_, i) => [cos(0.2 + (i / 18) * 2.75) * (8 + k * 1.7), sin(0.2 + (i / 18) * 2.75) * (8 + k * 1.7)])).slice(1), [[0.45, 0], [0.45, 0.35 + k * 0.28], [-0.45, 0.35 + k * 0.28], [-0.45, 0]], { ends: true }); // prettier-ignore
  b.ink(0xd8cfbd, S.paving).loft([[5.2, 0], [5.2, 0.6], [0.02, 0.6]], f ? 26 : 8); // prettier-ignore
  b.pop();
}
// The public library: two storeys under a red hipped roof, with a lower wing behind and an open porch towards the avenue
export function library(b) {
  const o = { win: [1.7, 1.6, 0.95], every: 3.1, rows: [0, 3.6], colour: 0xf0e6cf, glow: 0.9 };
  b.push().at(1081.7, -1522.4, rad(23.6));
  plinth(b, box2(43, 14.6, 0, 1.7), 0.4);
  walls(b, box2(41.6, 12.6, 0, 1.7), 0.4, 7.6, { ...o, door: { 2: [0.5, 3, 2.7] } });
  roof(b, 41.6, 12.6, 7.6, 3.9, { colour: 0xb1492f, z: 1.7, over: 1.4 });
  // porch
  posts(
    b,
    [-5.6, -2, 2, 5.6].flatMap((x) => [[x, -9.2]]),
    4,
    0.42,
    { round: true, base: 0.4, colour: WHITE },
  );
  roof(b, 13.4, 5.4, 4, 1.7, { colour: 0xb1492f, z: -7.2, over: 0.8 });
  plinth(b, box2(14, 5.6, 0, -7.2), 0.4);
  b.pop();
  b.push().at(1090.9, -1540.4, rad(113.8));
  plinth(b, box2(24.4, 11.4), 0.35);
  walls(b, box2(23.6, 10.6), 0.35, 4.6, { ...o, rows: [0] });
  roof(b, 23.6, 10.6, 4.6, 3.1, { colour: 0xb1492f, over: 1.2 });
  b.pop();
}
// a wide shed with a vaulted metal roof
function vault(b, l, w, y0, y1, rise, colour, over = 0.8) {
  const n = b.fine ? 14 : 5,
    P = (i, x) => {
      const t = (i / n) * 2 - 1;
      return [x, y1 + rise * (1 - t * t), t * (w / 2 + over)];
    };
  b.ink(colour, S.lead);
  for (let i = 0; i < n; i++) b.quad(P(i + 1, -l / 2 - over), P(i + 1, l / 2 + over), P(i, l / 2 + over), P(i, -l / 2 - over));
  for (const s of [1, -1]) {
    b.ink(CREAM, S.smooth);
    for (let i = 0; i < n; i++) {
      const p = P(i, (s * l) / 2),
        q = P(i + 1, (s * l) / 2);
      b.quad([p[0], y1 - 0.01, p[2]], [q[0], y1 - 0.01, q[2]], q, p);
    }
  }
  return y0;
}
// The youth centre by the Saladaeng gate: indoor sports hall, swimming pool in its court, the covered courts and the round-cornered clubhouse
export function sports(b) {
  const f = b.fine;
  b.push().at(902.9, -1668.7, rad(70));
  walls(b, box2(56, 37.4), 0, 8.8, { win: [3.4, 1.3, 6.1], every: 4.6, colour: 0xe4dac6, trim: 0x6d7a7c, door: { 0: [0.2, 4, 3], 3: [0.5, 5, 3] }, glow: 1.1 }); // prettier-ignore
  b.ink(0x4b7d74, S.smooth);
  edges(b, box2(56, 37.4), (l) => b.quad([0, 0.02, 0.06], [l, 0.02, 0.06], [l, 1.1, 0.06], [0, 1.1, 0.06]));
  vault(b, 56, 37.4, 0, 8.8, 4.4, 0xb3a79c);
  if (f) {
    b.ink(0xe4dac6, S.smooth);
    for (let i = 0; i <= 12; i++) for (const s of [1, -1]) b.box(-27.6 + i * 4.6, 0, s * 18.95, 0.5, 8.8, 0.5);
  }
  b.pop();
  // four houses round the pool
  const plain = { win: [1.6, 1.5, 1], every: 3, colour: 0xe9e3d6, flat: true, glow: 0.5 };
  for (const [x, y, a, l, w, h, s] of [
    [984.8, -1716.6, 66, 30.2, 14, 7.4, 2],
    [975.5, -1689.2, 159, 23.8, 14, 7.4, 2],
    [951.2, -1703.7, 68, 30.4, 10.8, 4.4, 1],
    [962.6, -1724.3, 161, 21, 12, 4.4, 1],
  ]) {
    b.push().at(x, y, rad(a));
    house(b, l, w, h, { ...plain, rows: s > 1 ? [0.1, 3.4] : [0.1] });
    b.pop();
  }
  b.push().at(967.5, -1706.8, rad(68));
  b.ink(0xd9d3c4, S.paving).floor(box2(20, 19), 0.1);
  b.ink(0xf2f0ea, S.granite).mould(box2(16.6, 10.6, 0, 1), [[0.35, 0.1], [0.35, 0.26], [0, 0.26], [0, 0.2]], { closed: true }); // prettier-ignore
  b.ink(0x2a9fb5, S.water)
    .shine([0.25, 0.9, 1.0])
    .floor(box2(16.6, 10.6, 0, 1), 0.21)
    .shine(null);
  if (f)
    for (let i = 0; i < 5; i++) {
      b.ink(0xe9ecec, S.smooth).box(-8.9, 0.1, -3 + i * 2, 0.6, 0.55, 0.6);
      if (i) b.ink(i % 2 ? 0xc23a2c : 0xf0ead8, S.smooth).rod([-8.2, 0.24, -4 + i * 2], [8.2, 0.24, -4 + i * 2], 0.05, 0.05, 4);
    }
  b.pop();
  // covered courts
  b.push().at(1017.5, -1727.7, rad(150.1));
  posts(b, [-18, -9, 0, 9, 18].flatMap((x) => [[x, -11], [x, 11]]), 7, 0.4, { colour: 0xcfcabd }); // prettier-ignore
  roof(b, 37, 23, 7, 2.6, { hip: 0, colour: 0xd9c9a8, mat: S.lead, cap: false, over: 0.6 });
  b.ink(0x3f6f58, S.smooth).floor(box2(36, 21.6), 0.06);
  b.ink(WHITE, S.smooth);
  if (f)
    for (const x of [-9, 9]) for (const [l, w, c, d] of [[13, 0.06, 0, -3], [13, 0.06, 0, 3], [0.06, 6, -6.5, 0], [0.06, 6, 6.5, 0], [0.05, 6, -2, 0], [0.05, 6, 2, 0]]) b.floor(box2(l, w, x + c, d), 0.08); // prettier-ignore
  b.pop();
  b.push().at(1025.3, -1713.2, rad(150));
  house(b, 27.6, 6.6, 3.8, { colour: 0xe9dcc4, every: 3, roof: { colour: 0xb8412c } });
  b.pop();
  // clubhouse
  b.push().at(946.9, -1643.1, rad(125.3));
  walls(b, box2(24, 8.4, 0, 4), 0, 5.2, { colour: 0xf1eada, every: 3, win: [1.8, 2.2, 0.8], glow: 0.8 });
  roof(b, 24, 8.4, 5.2, 1.7, { hip: 0, colour: 0xeee6d4, mat: S.lead, z: 4, cap: false });
  b.ink(0xf1eada, S.smooth);
  const n = f ? 20 : 8,
    half = Array.from({ length: n + 1 }, (_, i) => [cos((i / n) * PI) * 11.6, -0.2 - sin((i / n) * PI) * 7.8]);
  walls(b, half, 0, 3.6, { colour: 0xf1eada, every: 2.4, win: [1.4, 1.9, 0.8], glow: 0.8 });
  b.ink(0xd9cdb6, S.lead).floor(
    half.map(([x, z]) => [x * 1.06, z * 1.06]),
    3.65,
  );
  b.pop();
  // tennis and basketball: fences, nets, hoops
  for (const [x, y, a, l, w, net] of [
    [1035, -1751.5, 60, 21, 11, 1],
    [1050.5, -1760.5, 60, 21, 11, 1],
    [939.5, -1669.5, 65, 27, 14, 0],
    [923.5, -1704.5, 65, 29, 17, 0],
  ]) {
    // prettier-ignore
    b.push().at(x, y, rad(a));
    if (f) {
      b.ink(0xf2f2ee, S.smooth);
      for (const [p, q, c, d] of [[l - 2, 0.06, 0, w / 2 - 1], [l - 2, 0.06, 0, 1 - w / 2], [0.06, w - 2, l / 2 - 1, 0], [0.06, w - 2, 1 - l / 2, 0], [0.06, w - 2, 0, 0]]) b.floor(box2(p, q, c, d), 0.03); // prettier-ignore
      if (net)
        b.ink(0xe8e8e4, S.rail).quad([0, 0.05, -w / 2 + 0.6], [0, 0.05, w / 2 - 0.6], [0, 1, w / 2 - 0.6], [0, 1, -w / 2 + 0.6]); // prettier-ignore
      else
        for (const s of [1, -1]) {
          b.ink(STEEL, S.steel).rod([s * (l / 2 - 0.4), 0, 0], [s * (l / 2 - 0.4), 3.3, 0], 0.08, 0.08, 6);
          b.beam([s * (l / 2 - 0.4), 3.3, 0], [s * (l / 2 - 1.6), 3.3, 0], 0.08);
          b.ink(0xf4f4f0, S.smooth).box(s * (l / 2 - 1.7), 2.9, 0, 0.05, 1.1, 1.8);
          b.ink(0xd2551f, S.steel).box(s * (l / 2 - 2), 3.02, 0, 0.45, 0.04, 0.45);
        }
    }
    b.pop();
  }
}
// Food court by the southern ring road: open halls with deep roofs, long tables, lamps under the beams
export function food(b) {
  const f = b.fine;
  b.push().at(1186.7, -1792.5, rad(0.7));
  plinth(b, box2(33, 20), 0.2, 0xb0a797);
  posts(b, [-14, -7, 0, 7, 14].flatMap((x) => [[x, -8.2], [x, -0.8]]), 4, 0.32, { colour: 0x7a8c7c, base: 0.2 }); // prettier-ignore
  roof(b, 30, 9.4, 4, 2.5, { colour: 0x9c4a33, z: -4.4, over: 1.6 });
  walls(b, box2(17.2, 8, 1.1, 4.6), 0.2, 3.9, { colour: 0xe6dcc6, every: 2.8, win: [2, 1.3, 1.05], glow: 1.3 });
  roof(b, 17.2, 8, 3.9, 2.1, { colour: 0x9c4a33, x: 1.1, z: 4.6 });
  if (f) {
    for (let i = 0; i < 7; i++)
      for (const z of [-6.6, -3.6]) {
        const x = -12.6 + i * 4.1;
        b.ink(0xd8d4c8, S.smooth).box(x, 0.92, z, 2, 0.05, 0.9).ink(STEEL, S.steel).box(x, 0.2, z, 0.1, 0.72, 0.1);
        b.ink(i % 2 ? 0xb8352a : 0x2a6fa0, S.smooth);
        for (const s of [1, -1]) for (const q of [-0.6, 0.1, 0.7]) b.box(x + q, 0.2, z + s * 0.85, 0.34, 0.44, 0.34, 0.8);
      }
    b.ink(0xfff2d8, S.lamp).shine([3, 2.4, 1.6]);
    for (let i = 0; i < 5; i++) b.box(-12 + i * 6, 3.75, -4.6, 1.4, 0.08, 0.14);
    b.shine(null);
    // tables in the open under parasols
    for (const [i, [x, z]] of [
      [-13.6, 2.4],
      [-10.4, 5],
      [-13.6, 7.8],
      [12.4, 2.6],
      [14.2, 6.8],
    ].entries()) {
      b.ink(0xe4e0d4, S.smooth).loft([[0.6, 0.92], [0.6, 0.97], [0, 0.97]], 10, { x, z }).ink(STEEL, S.steel).rod([x, 0.2, z], [x, 2.75, z], 0.025, 0.025, 5); // prettier-ignore
      b.ink([0xb8352a, 0x2f7a4a, 0xd9a52a][i % 3], S.smooth).loft(
        [
          [1.45, 2.25],
          [1.45, 2.36],
          [0, 2.85],
        ],
        8,
        { x, z },
      );
      b.ink(0x2a6fa0, S.smooth);
      for (let k = 0; k < 4; k++) b.box(x + 1.0 * cos(k * 1.57 + 0.6), 0.2, z + 1.0 * sin(k * 1.57 + 0.6), 0.32, 0.44, 0.32, 0.8);
    }
  }
  b.pop();
  for (const [x, y, a, l, w] of [
    [1199.9, -1808.6, 78, 11, 4.2],
    [1193.5, -1810.3, 160, 6, 3.3],
  ]) {
    // prettier-ignore
    b.push().at(x, y, rad(a));
    house(b, l, w, 3, { colour: 0xdfd4bd, roof: { colour: 0x9c4a33 } });
    b.pop();
  }
}
// The bandstand, where the city's orchestra plays on winter Sundays: a stage under a ribbed white shell that opens to the great lawn
export function bandstand(b) {
  const f = b.fine;
  b.push().at(1437.6, -1571, rad(23));
  // the lawn lies to the north-west: -z
  b.ink(0xb7ad9c, S.paving).floor(box2(40, 13, 0, -1.5), 0.12);
  b.ink(0x8a6a48, S.smooth).mould(box2(27, 11, 0, 0), [[0, 0], [0, 1.1]], { closed: true }).floor(box2(27, 11, 0, 0), 1.1); // prettier-ignore
  b.flood(0, 1.4, -4, 2.4, 6, [1, 0.78, 0.5], 0.5);
  const R = (s, t, k = 0) => {
    // s from side to side, t from the front edge up and back down behind the players
    const a = PI * t * 0.94,
      q = s * 2 - 1,
      w = 12.6 - 3.4 * t * t;
    return [
      q * w,
      1.1 + sin(max(a, 0.001)) ** 0.8 * (8.4 - k) * (1 - 0.34 * q * q) * (t < 0.5 ? 0.86 + 0.28 * t : 1),
      -8.6 + 14 * t ** 1.15 - (1 - q * q) * 2 * (1 - t),
    ];
  };
  // only the part of the curve that hangs over the stage
  const cut = (s, t, k) => R(s, 0.24 + t * 0.76, k);
  const nu = f ? 22 : 6,
    nv = f ? 12 : 4;
  b.ink(0xf2efe6, S.smooth).sheet(
    (s, t) => cut(s, t, 0),
    nu,
    nv,
    (s, t) => [s * 25, t * 14],
  );
  if (f) {
    b.sheet((s, t) => cut(1 - s, t, 0.35), nu, nv);
    b.ink(0xd8cfba, S.smooth);
    for (let i = 0; i <= 8; i++)
      b.tube(
        Array.from({ length: 9 }, (_, j) => cut(0.02 + (i / 8) * 0.96, j / 8, 0.42)),
        0.09,
        4,
      );
    // rows of chairs and a rostrum
    for (let r = 0; r < 4; r++)
      for (let i = 0; i < 5 + r * 2; i++) {
        const a = PI * (0.12 + (0.76 * i) / (4 + r * 2)),
          q = 3 + r * 1.55,
          x = cos(a) * q * 1.15,
          z = -4 + sin(a) * q;
        b.ink(0x23262a, S.smooth).box(x, 1.5, z, 0.4, 0.06, 0.4).box(x + cos(a) * 0.2, 1.55, z + sin(a) * 0.2, 0.36, 0.42, 0.05).box(x, 1.1, z, 0.3, 0.4, 0.3, 1.1); // prettier-ignore
      }
    b.ink(0x5a3b22, S.smooth).box(0, 1.1, -4, 1.3, 0.35, 1.3);
    b.ink(STEEL, S.steel);
    for (const s of [1, -1]) b.beam([s * 15, 0, -6], [s * 15, 7, -6], 0.3).ink(0x1c1e20, S.smooth).box(s * 15, 3.4, -6, 1.1, 3.2, 0.9).ink(STEEL, S.steel); // prettier-ignore
  }
  b.lights = [];
  // dressing rooms behind
  walls(b, box2(36, 5.6, 0, 6.6), 0, 3.4, { colour: 0xe7dfcd, every: 3.2, glow: 0.4 });
  b.ink(0xbab4a6, S.concrete).floor(box2(37, 6.6, 0, 6.6), 3.45);
  b.pop();
}
// the vocational training school, the substation and the houses of the office at the north
export function north(b) {
  const f = b.fine;
  b.push().at(1352, -1199.3, rad(88));
  walls(b, box2(46.6, 34.4), 0, 8.2, {
    win: [2.2, 1.6, 1],
    every: 3.4,
    rows: [0, 3.9],
    colour: 0xe3d9c4,
    door: { 1: [0.5, 5, 3.2] },
  });
  for (const z of [-11.5, 0, 11.5])
    roof(b, 46.6, 11.5, 8.2, 2.3, { hip: 0, colour: z ? 0xaeb2b2 : 0xe6e6e2, mat: S.lead, z, over: 0.5, cap: false });
  b.pop();
  for (const [x, y, a, l, w, h, c, r] of [
    [1364, -1230.4, 87, 11.8, 10, 4, 0xe9dfca, 0xa8492f],
    [1353.1, -1229.7, 87, 11.2, 9.2, 4, 0xe9dfca, 0xa8492f],
    [1377.6, -1228.3, 87, 15.4, 11.3, 5, 0xd9d4c8, 0],
    [1392.9, -1199.6, 178, 31, 23.6, 9.5, 0xd4cfc3, 0],
    [1399.5, -1232, 177, 31, 11.4, 6, 0xd9d4c8, 0],
    [1422.5, -1222.7, 89, 19, 8.7, 5, 0xd9d4c8, 0],
    [1330.7, -1188.3, 92, 12.4, 5.2, 3.4, 0xe3d9c4, 0x9aa09f],
    // the park's own houses round the nursery and the playground
    [1255, -1266.6, 1, 13.6, 12.6, 4, 0xefe5d0, 0xa8432c],
    [1270.7, -1258.9, 90, 19.6, 11.4, 4.2, 0xefe5d0, 0xa8432c],
    [1202.2, -1268.6, 21, 13.4, 11.6, 3.8, 0xf1e8d4, 0xb4563a],
    [1211.2, -1292, 2, 10.4, 8.8, 3.6, 0xefe5d0, 0xb4563a],
    [1236.7, -1337, 0, 17.2, 6.8, 3.6, 0xefe5d0, 0xc06a3e],
    [1226, -1366.3, 45, 12.6, 5.8, 3.4, 0xe6ddc8, 0x9d9a90],
    [1234.3, -1353.1, 92, 8.7, 5.4, 3.2, 0xe6ddc8, 0xb4563a],
    [1397.4, -1286.9, 18, 11.2, 9, 3.8, 0xe6ddc8, 0xa8432c],
    [1413.6, -1278.5, 113, 13.4, 3.8, 3, 0xd9d4c8, 0x9d9a90],
    [1322.3, -1291.7, 2, 8.6, 8.4, 3.6, 0xe6ddc8, 0xa8432c],
    [1370.2, -1267.2, 2, 10.6, 4.5, 3.2, 0xe6ddc8, 0x9d9a90],
    [1345.6, -1271.4, 85, 6.7, 5.8, 3.4, 0xe6ddc8, 0xa8432c],
    [1396.4, -1321.4, 110, 9, 3.6, 3, 0xe6ddc8, 0x9d9a90],
    [1387.2, -1312, 107, 6, 4, 3, 0xe6ddc8, 0xb4563a],
  ]) {
    b.push().at(x, y, rad(a));
    house(b, l, w, h, { colour: c, every: 3, rows: h > 8 ? [0, 4] : [0], flat: !r, door: { 2: [0.35, 1.1, 2.2] }, roof: { colour: r || RED, mat: r === 0x9d9a90 || r === 0x9aa09f ? S.lead : S.tile } }); // prettier-ignore
    b.pop();
  }
  if (f) {
    // the substation's yard: transformers and gantries behind its wall
    b.push().at(1398, -1216, 0);
    b.ink(0x8d9494, S.steel);
    for (let i = 0; i < 3; i++) {
      b.box(-14 + i * 9, 0.3, 0, 4, 3, 3);
      for (const s of [-1, 0, 1]) b.ink(0x7a4a34, S.smooth).loft([[0.18, 3.3], [0.1, 3.6], [0.2, 3.9], [0.1, 4.2], [0.16, 4.5], [0.04, 4.9]], 6, { x: -14 + i * 9 + s }).ink(0x8d9494, S.steel); // prettier-ignore
    }
    b.pop();
  }
  b.push().at(1398, -1211, rad(0));
  const yard = [[-19.5, -24], [-19.5, -32], [3.5, -32], [22, -20], [27, -14], [29, 6], [18, 33], [-19, 33], [-19, 7]]; // prettier-ignore
  b.ink(0xcfc7b4, S.concrete).mould(yard, [[0.1, 0], [0.1, 2.6], [-0.1, 2.6], [-0.1, 0]], { closed: false }); // prettier-ignore
  b.pop();
  // the red-roofed house beside the basketball court
  b.push().at(1298.2, -1318.5, rad(6.7));
  house(b, 30, 16.6, 4.6, { colour: 0xf1e9d6, every: 3.2, roof: { colour: 0xb23c28 }, rise: 3.8 });
  b.pop();
}
// park office, seniors' centre, children's centre, the school by the Wireless gate
export function offices(b) {
  b.push().at(1452, -1284.5, rad(22.1));
  walls(b, box2(28.8, 15, 0, 1.8), 0, 7.4, { rows: [0, 3.5], colour: 0xeae4d6, every: 3 });
  walls(b, box2(14.2, 9, 7.4, -9.6), 0, 7.4, { rows: [0, 3.5], colour: 0xeae4d6, every: 3 });
  roof(b, 28.8, 15, 7.4, 3, { colour: 0xa8a49a, mat: S.lead, z: 1.8 });
  roof(b, 17, 9, 7.4, 2, { colour: 0xa8a49a, mat: S.lead, x: 6, z: -9.6 });
  b.pop();
  b.push().at(1466.7, -1316.1, rad(20));
  house(b, 19.6, 18.6, 4.4, { colour: 0xf0e7d2, every: 3, rise: 4.6, roof: { colour: 0xb06247 }, glow: 0.8 });
  b.pop();
  for (const [x, y, a, l, w, h, s] of [
    [1604.5, -1272.7, 81, 46.7, 13.4, 14.6, 4],
    [1575.7, -1262.4, 81, 48.6, 12.7, 11.2, 3],
    [1601.3, -1238.9, 171, 29.4, 18, 11.2, 3],
  ]) {
    b.push().at(x, y, rad(a));
    house(b, l, w, h, { colour: 0xefe3c8, every: 3.3, rows: [0, 1, 2, 3].slice(0, s).map((i) => 0.2 + i * 3.5), win: [2.4, 1.5, 1], rise: 2.2, roof: { colour: l < 40 ? 0x9a8f80 : 0xa7a096, mat: S.lead } }); // prettier-ignore
    b.pop();
  }
  b.push().at(1588.8, -1273.5, rad(81));
  posts(b, [-16, -8, 0, 8, 16].flatMap((x) => [[x, -6.8], [x, 6.8]]), 8, 0.35, { colour: 0xb9bcbc }); // prettier-ignore
  roof(b, 33.4, 14.8, 8, 2, { hip: 0, colour: 0x8aa3b0, mat: S.lead, cap: false });
  b.pop();
  for (const [x, y, a, l, w, h, r] of [
    [1574.7, -1179.4, 86, 23.6, 15.4, 7.2, 0xa8a49a],
    [1556.1, -1181.6, 87, 16.8, 12.4, 4.2, 0xa8a49a],
    [1591.9, -1223.6, 171, 20.8, 6.9, 3.6, 0xa8472f],
    [1580.7, -1230.9, 171, 8.7, 8, 3.6, 0xa8472f],
    [1584.7, -1331.5, 17, 6.3, 6.2, 3.2, 0xb4563a],
  ]) {
    b.push().at(x, y, rad(a));
    house(b, l, w, h, {
      colour: 0xe9e2d2,
      every: 3,
      rows: h > 6 ? [0, 3.5] : [0],
      roof: { colour: r, mat: r === 0xa8a49a ? S.lead : S.tile },
    });
    b.pop();
  }
  // the radio mast on its block of concrete in the pond
  b.push().at(1530.1, -1218.4, 0.3);
  b.ink(0xa9a59b, S.concrete).box(0, -2.2, 0, 3, 2.7, 3);
  const H = 46;
  for (let k = 0; k < 8; k++) {
    const y0 = (k * H) / 8,
      y1 = ((k + 1) * H) / 8,
      r = (y) => 0.95 * (1 - y / H) + 0.16;
    b.ink(k % 2 ? 0xf0eee8 : 0xc23a30, S.steel);
    for (let i = 0; i < 3; i++) {
      const P = (j, y) => [cos((j / 3) * 2 * PI) * r(y), y, sin((j / 3) * 2 * PI) * r(y)];
      b.beam(P(i, y0), P(i, y1), 0.1);
      if (b.fine)
        b.beam(P(i, y0), P(i + 1, y1), 0.05)
          .beam(P(i + 1, y0), P(i, y1), 0.05)
          .beam(P(i, y1), P(i + 1, y1), 0.05);
    }
  }
  b.ink(0xff3018, S.beacon).box(0, H, 0, 0.4, 0.5, 0.4);
  b.pop();
}
export function centres(b) {
  b.push().at(1358.9, -1361.9, rad(20.5));
  walls(b, box2(18.3, 15.6, -5.4, 3.3), 0, 4.2, { colour: 0xf0e8d6, every: 3 });
  roof(b, 18.3, 15.6, 4.2, 2.6, { colour: 0xddd2b9, mat: S.lead, x: -5.4, z: 3.3 });
  walls(b, box2(11, 5.8, 9.2, 8.3), 0, 3.6, { colour: 0xf0e8d6, every: 3 });
  roof(b, 11, 5.8, 3.6, 1.4, { colour: 0xddd2b9, mat: S.lead, x: 9.2, z: 8.3 });
  b.pop();
  b.push().at(1406.9, -1395.3, rad(109.3));
  house(b, 17.4, 13.4, 4.4, { colour: 0xf3dfa8, every: 2.9, trim: 0x2d6f8f, rise: 3.6, roof: { colour: 0x9c3f2c } });
  b.pop();
  b.push().at(1556.4, -1346.2, rad(109.6));
  house(b, 21.2, 13.2, 3.8, {
    colour: 0xf0eadb,
    every: 2.6,
    win: [1.5, 0.7, 2.3],
    rise: 2,
    glow: 1.2,
    roof: { colour: 0xe3d8c2, mat: S.lead },
  });
  b.pop();
  // the sala of the electricity authority, and the kiosks
  b.push().at(1279.6, -1605.7, rad(113));
  plinth(b, box2(14.6, 7.6), 0.35);
  posts(b, [-6.4, -2.2, 2.2, 6.4].flatMap((x) => [[x, -3], [x, 3]]), 3.6, 0.3, { base: 0.35, colour: 0x6d3b24 }); // prettier-ignore
  roof(b, 13.6, 6.6, 3.6, 2.7, { colour: 0xa64a30, over: 1.2 });
  if (b.fine) {
    b.ink(WOOD, S.smooth);
    for (const z of [-2.8, 2.8]) b.box(0, 0.35, z, 12, 0.45, 0.4);
  }
  b.pop();
}
// glass house on the lake island: white ribs over ferns
export function greenhouse(b) {
  b.push().at(1114.8, -1288.2, rad(53.6));
  const l = 22.6,
    w = 11.6,
    n = b.fine ? 10 : 4;
  b.ink(STONE, S.concrete).mould(box2(l, w), [[0.15, 0], [0.15, 0.7], [-0.1, 0.7]], { closed: true }); // prettier-ignore
  const P = (i, x) => {
    const a = (i / n) * PI;
    return [x, 0.7 + (i === 0 || i === n ? 0 : 1.9) + sin(a) * 4.1, (-cos(a) * w) / 2];
  };
  b.ink(0x9cc0b4, S.glass).shine([0.5, 0.75, 0.45]);
  for (let i = 0; i < n; i++) b.quad(P(i + 1, -l / 2), P(i + 1, l / 2), P(i, l / 2), P(i, -l / 2));
  for (const s of [1, -1]) for (let i = 1; i < n - 1; i++) b.tri(P(0, (s * l) / 2), P(i, (s * l) / 2), P(i + 1, (s * l) / 2)).tri(P(0, (s * l) / 2), P(n, (s * l) / 2), P(n - 1, (s * l) / 2)); // prettier-ignore
  b.shine(null);
  if (b.fine) {
    b.ink(0xf3f3ee, S.steel);
    for (let k = 0; k <= 9; k++)
      for (let i = 0; i < n; i++) b.beam(P(i, -l / 2 + (k * l) / 9), P(i + 1, -l / 2 + (k * l) / 9), 0.09);
    for (let i = 0; i <= n; i += 2) b.beam(P(i, -l / 2), P(i, l / 2), 0.07);
  }
  b.pop();
  for (const [x, y, a, l, w] of [
    [1099.5, -1287.5, 39, 10.8, 4.2],
    [1017.9, -1285.6, 37, 13.6, 8.6],
    [841.8, -1397.2, 17, 7.9, 7.1],
  ]) {
    // prettier-ignore
    b.push().at(x, y, rad(a));
    house(b, l, w, 3.3, { colour: 0xefe7d4, every: 2.6, win: [1.3, 0.8, 1.9], roof: { colour: 0x9c4a33 }, rise: 2 });
    b.pop();
  }
}
// nursery: two shade houses and rows of beds
export function nursery(b) {
  for (const [x, y, a] of [
    [1344.4, -1307.8, 18],
    [1348.8, -1322, 19],
  ]) {
    // prettier-ignore
    b.push().at(x, y, rad(a));
    const n = b.fine ? 8 : 3;
    b.ink(0x6f8f84, S.lattice);
    const P = (i, q) => [q, 2.3 + sin((i / n) * PI) * 1.9, (-cos((i / n) * PI) * 12.8) / 2];
    for (let i = 0; i < n; i++) b.quad(P(i + 1, -12.5), P(i + 1, 12.5), P(i, 12.5), P(i, -12.5));
    b.ink(0xc6cac6, S.steel);
    if (b.fine) {
      for (let k = 0; k <= 5; k++) {
        for (let i = 0; i < n; i++) b.beam(P(i, -12.5 + k * 5), P(i + 1, -12.5 + k * 5), 0.07);
        for (const s of [1, -1]) b.beam([-12.5 + k * 5, 0, s * 6.4], [-12.5 + k * 5, 2.3, s * 6.4], 0.09);
      }
      for (let r = 0; r < 4; r++) b.ink(0x4c6f2c, S.hedge).box(0, 0.5, -4.5 + r * 3, 23, 0.6, 1.4).ink(0x8f8a7e, S.concrete).box(0, 0.4, -4.5 + r * 3, 23.2, 0.12, 1.6); // prettier-ignore
    }
    b.pop();
  }
  if (!b.fine) return;
  b.push().at(1259, -1261, rad(8));
  for (let r = 0; r < 8; r++)
    b.ink(r % 3 ? 0x587f2e : 0x7f9a3a, S.hedge).box(-2 + (r % 2), 0, -12 + r * 1.5 + 14, 13, 0.4, 0.8, 0.8);
  b.pop();
}
export { tent, hypot };
