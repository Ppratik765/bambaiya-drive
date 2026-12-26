// The small buildings people come to see: the Chinese clock tower and pavilion, the eight-sided salas, the Lanna sala, and the kiosks,
// shelters and sculptures along the paths.
import { stamp } from '../bridges/mason.js';
import { limb } from '../bridges/figures.js';
import { S, PI, cos, sin, max, STONE, RED, WOOD, STEEL, WARM } from './make.js';
import { roof, house, curl, tent, posts, plinth, box2, ringOf } from './make.js';
const rad = (a) => (a * PI) / 180;
const dim = (k) => WARM.map((c) => c * k);
const LACQUER = 0xa32a1c,
  JADE = 0x2f7a54,
  GILT = 0xd9b25a;
// fretwork between two posts: a frieze of crossed bars under the beam and small brackets
function frieze(b, l, y, z, h = 0.5) {
  b.ink(0x2c5e4a, S.smooth).box(0, y, z, l, 0.22, 0.16);
  b.ink(0x2a4f8a, S.smooth).box(0, y - 0.1, z, l, 0.1, 0.2);
  if (!b.fine) return;
  b.ink(GILT, S.smooth);
  for (const s of [-1, 0, 1]) b.box(s * l * 0.3, y + 0.05, z, l * 0.16, 0.12, 0.2);
  b.ink(0xb23a26, S.lattice).quad([-l / 2, y - 0.1 - h, z], [l / 2, y - 0.1 - h, z], [l / 2, y - 0.1, z], [-l / 2, y - 0.1, z]);
  b.ink(0xb23a26, S.smooth);
  for (const s of [1, -1]) b.beam([(s * l) / 2, y - 0.9, z], [(s * l) / 2 - s * 0.55, y - 0.1, z], 0.08, 0.1);
}
// The clock tower of 1925: three storeys, each under its own swept roof of green tiles, a clock face to every side at the top
export function clock(b) {
  const f = b.fine;
  b.push().at(1443.3, -1855.7, rad(30));
  b.flood(5, 0.3, 5, 2.2, 4, [1, 0.72, 0.42]).flood(-5, 0.3, 5, 2.2, 4, [1, 0.72, 0.42]);
  b.flood(5, 0.3, -5, 2.2, 4, [1, 0.72, 0.42]).flood(-5, 0.3, -5, 2.2, 4, [1, 0.72, 0.42]);
  plinth(b, box2(8.6, 8.6), 0.5, 0xc4bcab, 0.7);
  // ground floor: a masonry core with moon doors, an open walk round it on red columns
  const H1 = 4.1;
  b.ink(0xefe6d2, S.smooth);
  b.round(4, () => {
    const l = 4.6,
      z = l / 2;
    b.ink(0xefe6d2, S.smooth);
    if (f) {
      const moon = Array.from({ length: 18 }, (_, i) => [cos((i / 18) * 2 * PI) * 1.05, 1.85 + sin((i / 18) * 2 * PI) * 1.05]);
      b.plate(
        [
          [-z, 0.5],
          [z, 0.5],
          [z, H1 + 0.6],
          [-z, H1 + 0.6],
        ],
        [moon],
        z,
        z - 0.3,
      );
      b.ink(0x3a2a20, S.smooth).shine(dim(0.7)).quad([-1.1, 0.8, z - 0.29], [1.1, 0.8, z - 0.29], [1.1, 2.95, z - 0.29], [-1.1, 2.95, z - 0.29]).shine(null); // prettier-ignore
      b.ink(LACQUER, S.smooth);
      for (let i = 0; i < 18; i++) b.beam([moon[i][0] * 1.04, 1.85 + (moon[i][1] - 1.85) * 1.04, z + 0.02], [moon[(i + 1) % 18][0] * 1.04, 1.85 + (moon[(i + 1) % 18][1] - 1.85) * 1.04, z + 0.02], 0.12, 0.12); // prettier-ignore
    } else b.quad([-z, 0.5, z], [z, 0.5, z], [z, H1 + 0.6, z], [-z, H1 + 0.6, z]);
    b.push().move(0, 0, 3.5);
    frieze(b, 7, H1 - 0.3, 0);
    b.pop();
  });
  posts(b, [[-3.5, -3.5], [3.5, -3.5], [3.5, 3.5], [-3.5, 3.5], [-1.2, 3.5], [1.2, 3.5], [-1.2, -3.5], [1.2, -3.5], [3.5, -1.2], [3.5, 1.2], [-3.5, -1.2], [-3.5, 1.2]], H1, 0.34, { round: true, base: 0.5, colour: LACQUER }); // prettier-ignore
  curl(b, 4.75, 4.75, H1, 1.7, 2.35, 2.35, { lift: 0.75 });
  // second floor: windows of fretwork behind a red rail
  const y2 = H1 + 1.45,
    H2 = 2.5;
  b.round(4, () => {
    b.ink(0xefe6d2, S.smooth).quad([-1.9, y2, 1.9], [1.9, y2, 1.9], [1.9, y2 + H2, 1.9], [-1.9, y2 + H2, 1.9]);
    b.ink(LACQUER, S.smooth).box(1.9, y2, 1.9, 0.26, H2, 0.26);
    b.ink(0x51463a, S.glass).shine(dim(0.9)).quad([-1.15, y2 + 0.75, 1.93], [1.15, y2 + 0.75, 1.93], [1.15, y2 + 1.95, 1.93], [-1.15, y2 + 1.95, 1.93]).shine(null); // prettier-ignore
    b.ink(LACQUER, S.lattice).quad([-1.15, y2 + 0.75, 1.97], [1.15, y2 + 0.75, 1.97], [1.15, y2 + 1.95, 1.97], [-1.15, y2 + 1.95, 1.97]); // prettier-ignore
    if (f) {
      b.ink(LACQUER, S.smooth);
      for (const [x, y, l, h] of [[0, 0.65, 2.5, 0.1], [0, 1.95, 2.5, 0.1], [-1.2, 0.65, 0.1, 1.4], [1.2, 0.65, 0.1, 1.4], [0, 0.65, 0.06, 1.3]]) b.box(x, y2 + y, 1.96, l, h, 0.1); // prettier-ignore
      b.ink(JADE, S.lattice).quad([-2.4, y2 + 0.05, 2.45], [2.4, y2 + 0.05, 2.45], [2.4, y2 + 0.6, 2.45], [-2.4, y2 + 0.6, 2.45]);
      b.ink(LACQUER, S.smooth).box(0, y2 + 0.58, 2.45, 5, 0.08, 0.1);
    }
    b.push().move(0, 0, 1.95);
    frieze(b, 3.9, y2 + H2 - 0.35, 0, 0.3);
    b.pop();
  });
  curl(b, 3.1, 3.1, y2 + H2, 1.2, 1.55, 1.55, { lift: 0.6 });
  // the clock
  const y3 = y2 + H2 + 1.0,
    H3 = 2.05;
  b.round(4, () => {
    b.ink(0xefe6d2, S.smooth).quad([-1.45, y3, 1.45], [1.45, y3, 1.45], [1.45, y3 + H3, 1.45], [-1.45, y3 + H3, 1.45]);
    b.ink(LACQUER, S.smooth).box(1.45, y3, 1.45, 0.2, H3, 0.2);
    b.push().frame([0, y3 + 1.05, 1.46], [1, 0, 0], [0, 0, 1], [0, -1, 0]);
    const n = f ? 28 : 8;
    b.ink(GILT, S.gold).loft([[0.9, 0], [0.9, 0.09], [0.78, 0.09]], n); // prettier-ignore
    b.ink(0xfbf7ea, S.smooth).shine([1.5, 1.35, 1.0]).loft([[0.8, 0.05], [0.01, 0.055]], n).shine(null); // prettier-ignore
    b.ink(0x14171c, S.smooth);
    if (f) for (let i = 0; i < 12; i++) b.push().turn((i / 12) * 2 * PI).box(0.66, 0.05, 0, i % 3 ? 0.1 : 0.17, 0.02, i % 3 ? 0.03 : 0.06).pop(); // prettier-ignore
    // hands at ten past ten
    b.push().turn(rad(150)).box(0.2, 0.07, 0, 0.46, 0.02, 0.07).pop();
    b.push().turn(rad(30)).box(0.29, 0.09, 0, 0.66, 0.02, 0.05).pop();
    b.pop();
  });
  curl(b, 2.5, 2.5, y3 + H3, 1.55, 0.18, 0.18, { lift: 0.65 });
  b.ink(GILT, S.gold).loft([[0.24, 0], [0.34, 0.12], [0.16, 0.26], [0.3, 0.5], [0.14, 0.74], [0.2, 0.92], [0.02, 1.35]].map(([r, h]) => [r, y3 + H3 + 1.5 + h]), f ? 12 : 5); // prettier-ignore
  b.lights = [];
  b.pop();
}
// The Chinese pavilion by the pond: a square open hall under a double roof
export function chinese(b) {
  const f = b.fine;
  b.push().at(1314.3, -1710.5, rad(1));
  b.flood(0, 0.7, 0, 1.4, 4, [1, 0.72, 0.42], 0.5);
  plinth(b, box2(9.4, 9.4), 0.7, 0xc9c1b0, 0.9);
  const H = 3.9;
  posts(b, [-3.6, -1.3, 1.3, 3.6].flatMap((x) => [[x, -3.6], [x, 3.6], [-3.6, x], [3.6, x]]).filter(([x, z], i) => i % 4 < 2 || max(x * x, z * z) > 0 && (i > 3 && i < 12)), H, 0.36, { round: true, base: 0.7, colour: LACQUER }); // prettier-ignore
  posts(b, [[-1.9, -1.9], [1.9, -1.9], [1.9, 1.9], [-1.9, 1.9]], H + 1.9, 0.3, { round: true, base: 0.7, colour: LACQUER }); // prettier-ignore
  b.round(4, (i) => {
    b.push().move(0, 0, 3.6);
    frieze(b, 7.2, H - 0.3, 0, 0.45);
    // a bench with a leaning rail on three sides
    if (f && i !== 0) {
      b.ink(LACQUER, S.smooth).box(0, 1.1, -0.1, 7, 0.09, 0.5);
      b.ink(0x2c5e4a, S.lattice).quad([-3.5, 1.2, 0.16], [3.5, 1.2, 0.16], [3.5, 1.62, 0.3], [-3.5, 1.62, 0.3]);
      b.ink(LACQUER, S.smooth).box(0, 1.6, 0.3, 7.1, 0.08, 0.1);
    }
    b.pop();
    b.ink(LACQUER, S.lattice).quad([-2.2, H + 1.0, 2.2], [2.2, H + 1.0, 2.2], [2.2, H + 1.9, 2.2], [-2.2, H + 1.9, 2.2]);
    b.ink(LACQUER, S.smooth).box(2.2, H + 0.8, 2.2, 0.22, 1.2, 0.22);
  });
  curl(b, 5.0, 5.0, H, 1.35, 2.2, 2.2, { lift: 0.8 });
  curl(b, 3.3, 3.3, H + 1.95, 1.9, 0.2, 0.2, { lift: 0.75 });
  b.ink(GILT, S.gold).loft([[0.26, 0], [0.38, 0.16], [0.16, 0.34], [0.3, 0.6], [0.02, 1.2]].map(([r, h]) => [r, H + 3.8 + h]), f ? 12 : 5); // prettier-ignore
  if (f) b.ink(0x9b9384, S.granite).loft([[0.5, 0.7], [0.36, 0.8], [0.36, 1.35], [0.75, 1.45], [0.75, 1.52], [0.01, 1.52]], 14); // prettier-ignore
  b.lights = [];
  b.pop();
}
// Eight-sided salas: a red tent roof on white columns. r: radius at the eaves
export function octagon(b, x, y, a, r, h, base, colour = 0xb5442b, lantern = true) {
  b.push().at(x, y, rad(a), base);
  const t = PI / 8;
  plinth(b, ringOf(8, r * 0.9, t), 0.45, STONE, 0.45);
  posts(b, ringOf(8, r * 0.78, t), h, 0.34, { round: true, base: 0.45, colour: 0xf0ece0 });
  if (b.fine) {
    // beam, balustrade with two openings, and a round bench
    const P = ringOf(8, r * 0.78, t);
    for (let i = 0; i < 8; i++) {
      const p = P[i],
        q = P[(i + 1) % 8];
      b.ink(0xf0ece0, S.smooth).beam([p[0], h - 0.15, p[1]], [q[0], h - 0.15, q[1]], 0.22, 0.32);
      if (i % 4 === 1) continue;
      b.ink(0xf0ece0, S.baluster).quad([p[0], 0.45, p[1]], [q[0], 0.45, q[1]], [q[0], 1.2, q[1]], [p[0], 1.2, p[1]], [[0, 0], [2.6, 0], [2.6, 1], [0, 1]]); // prettier-ignore
      b.ink(0xf0ece0, S.smooth).beam([p[0], 1.24, p[1]], [q[0], 1.24, q[1]], 0.2, 0.1);
      b.ink(WOOD, S.smooth).beam([p[0] * 0.92, 0.88, p[1] * 0.92], [q[0] * 0.92, 0.88, q[1] * 0.92], 0.42, 0.07);
    }
    b.ink(0xfff2d8, S.lamp)
      .shine([2.4, 1.9, 1.2])
      .box(0, h - 0.3, 0, 0.5, 0.2, 0.5)
      .shine(null);
  }
  if (lantern) {
    tent(b, 8, r, h, r * 0.42, { colour, top: r * 0.3, turn: t, sag: 0.03, over: 0 });
    b.ink(0xf0ece0, S.smooth).loft([[r * 0.3, h + r * 0.4], [r * 0.3, h + r * 0.4 + 0.8]], 8, { turn: t }); // prettier-ignore
    tent(b, 8, r * 0.44, h + r * 0.4 + 0.8, r * 0.3, { colour, turn: t });
    b.ink(0xf4e7c4, S.smooth).loft([[0.14, 0], [0.24, 0.25], [0.08, 0.5], [0.02, 1.1]].map(([q, v]) => [q, h + r * 0.7 + 0.8 + v]), 8); // prettier-ignore
  } else {
    tent(b, 8, r, h, r * 0.55, { colour, turn: t });
    b.ink(0xf4e7c4, S.smooth).loft(
      [
        [0.14, 0],
        [0.24, 0.25],
        [0.02, 0.8],
      ].map(([q, v]) => [q, h + r * 0.53 + v]),
      8,
    );
  }
  b.pop();
}
// The Lanna sala of the north: teak on a white base, two crossing roofs in three overlapping tiers, V-shaped finials at the gable ends
export function lanna(b) {
  const f = b.fine,
    TEAK = 0x5a3322;
  b.push().at(852, -1507.5, rad(28.7));
  plinth(b, box2(12.4, 12.4), 0.8, 0xe4ded0, 0.6);
  posts(b, [-5, -1.8, 1.8, 5].flatMap((x) => [[x, -1.8], [x, 1.8], [-1.8, x], [1.8, x]]), 3.5, 0.3, { round: true, base: 0.8, colour: TEAK }); // prettier-ignore
  for (const [turn, up] of [
    [0, 0],
    [PI / 2, 0.02],
  ]) {
    b.push().turn(turn);
    // each lower tier reaches further out
    for (const [l, w, y, r] of [
      [11.6, 5.4, 3.5, 2.9],
      [8.4, 4.8, 4.2, 2.9],
      [5, 4.2, 4.9, 2.8],
    ]) {
      const k = y + up;
      roof(b, l, w, k, r, { hip: 0, over: 0.75, colour: 0x7a4630, gable: TEAK, fascia: TEAK, cap: false });
      if (f)
        for (const s of [1, -1]) {
          const x = s * (l / 2 + 0.75),
            t = k + r;
          b.ink(TEAK, S.smooth);
          // crossed boards that rise past the ridge like horns
          b.beam([x, t - 0.5, 0.5], [x, t + 0.95, -0.55], 0.07, 0.22).beam([x, t - 0.5, -0.5], [x, t + 0.95, 0.55], 0.07, 0.22);
          b.ink(GILT, S.carve).tri([(s * l) / 2 + s * 0.04, k + 0.1, (w / 2) * 0.85], [(s * l) / 2 + s * 0.04, k + 0.1, (-w / 2) * 0.85], [(s * l) / 2 + s * 0.04, t - 0.5, 0], [[-2, 0], [2, 0], [0, 2.4]]); // prettier-ignore
        }
    }
    b.pop();
  }
  if (f) {
    b.ink(TEAK, S.smooth);
    b.round(4, () => {
      b.box(0, 3.25, 1.8, 10.4, 0.28, 0.2).box(3.4, 1.2, 1.75, 3, 0.1, 0.45);
      b.ink(TEAK, S.rail).quad([1.8, 0.8, 1.95], [5, 0.8, 1.95], [5, 1.7, 1.95], [1.8, 1.7, 1.95]).ink(TEAK, S.smooth).box(3.4, 1.7, 1.95, 3.3, 0.08, 0.1); // prettier-ignore
    });
    b.ink(0xfff2d8, S.lamp).shine([2.2, 1.6, 0.9]).box(0, 3, 0, 0.35, 0.4, 0.35).shine(null);
  }
  b.pop();
}
// the pavilion of Thai and Chinese friendship: one square roof, stone terrace, two stone drums at the steps
export function friendship(b) {
  b.push().at(1399, -1639.4, rad(-1));
  plinth(b, box2(11, 10.6), 0.6, 0xcfc8b8, 0.8);
  b.flood(0, 0.7, 0, 1.2, 4, [1, 0.74, 0.44], 0.5);
  posts(b, [-3.6, -1.2, 1.2, 3.6].flatMap((x) => [[x, -3.4], [x, 3.4]]).concat([[-3.6, 0], [3.6, 0]]), 3.8, 0.38, { round: true, base: 0.6, colour: LACQUER }); // prettier-ignore
  b.round(4, () => {
    b.push().move(0, 0, 3.5);
    frieze(b, 7.2, 3.45, 0, 0.4);
    b.pop();
  });
  curl(b, 4.9, 4.7, 3.8, 2.5, 1.9, 0.12, { lift: 0.9, colour: 0xc58a2a, ridge: 0xd9b25a });
  b.ink(0xcf9a3a, S.smooth).box(0, 6.2, 0, 4, 0.35, 0.35);
  if (b.fine) for (const s of [1, -1]) b.box(s * 1.95, 6.2, 0, 0.3, 0.75, 0.35, 0.7).ink(0xcf9a3a, S.smooth);
  b.lights = [];
  b.pop();
  // the granite rings given by sister cities stand on the lawns
  for (const [x, y, a, h] of [
    [1295, -1733, 20, 2.6],
    [1328, -1774, 70, 3],
    [1223, -1723, 40, 3.4],
  ]) {
    // prettier-ignore
    b.push().at(x, y, rad(a));
    b.ink(0xbdb6a8, S.granite).box(0, 0, 0, 2.6, 0.5, 1.4).box(0, 0.5, 0, 1.7, 0.3, 0.9);
    const n = b.fine ? 20 : 6,
      P = Array.from({ length: n + 1 }, (_, i) => [cos((i / n) * 2 * PI - PI / 2) * h * 0.36, 0.8 + h * 0.4 + sin((i / n) * 2 * PI - PI / 2) * h * 0.4, sin((i / n) * 4 * PI) * 0.18]); // prettier-ignore
    b.ink(h > 3.2 ? 0x8a6a3c : 0x9aa3a6, S.bronze).tube(P, 0.17, b.fine ? 8 : 4);
    b.pop();
  }
}
// kiosks, shelters, toilets and huts that need no more than walls and a roof
export function huts(b, near) {
  for (const [x, y, a, l, w, h, c, r, kind] of [
    [1125.9, -1408.9, 31, 14.4, 9.6, 3.8, 0, 0xb4563a, 1],
    [1201, -1450, 0, 6.4, 4.6, 3, 0xefe7d4, 0xc05a3c, 0],
    [1324.5, -1360.9, 107, 7.3, 6.4, 3.2, 0, 0x9c4a33, 1],
    [1448.6, -1841.4, 78, 9, 9, 3.4, 0, 0x7b8a86, 1],
    [1225, -1722, 40, 7, 7, 3.3, 0, 0x9c4a33, 1],
    [838.5, -1632.7, 103, 7.4, 7, 3.6, 0xefe7d4, 0xa8432c, 0],
    [900.8, -1621.3, 10, 8, 5.7, 3.2, 0xefe7d4, 0xa8432c, 0],
    [862.6, -1593.6, 26, 6.8, 4.3, 3, 0xe9e2d0, 0x9d9a90, 2],
    [891, -1154, 162, 12.8, 6.8, 3.6, 0xf0eadb, 0xb4563a, 0],
    [1046, -1774, 150, 16.2, 6, 3.4, 0xe6ddc8, 0x9d9a90, 0],
    [1459, -1944, 34, 10.6, 8.6, 3.8, 0xefe7d4, 0xa8432c, 0],
    [1468.5, -1939.2, 35, 6.4, 4.6, 3, 0xefe7d4, 0xa8432c, 0],
    [1242.5, -1148.3, 177, 8.2, 4.4, 3, 0xe6ddc8, 0x9d9a90, 2],
    [1254.3, -1148.9, 2, 4.2, 3.8, 3, 0xe6ddc8, 0x9d9a90, 2],
    [943, -1726.2, 68, 6.7, 4, 3, 0xe6ddc8, 0x9d9a90, 0],
    [1142.4, -1399.9, 28, 7.2, 3.6, 2.9, 0xe9e2d0, 0xb4563a, 2],
    [880.7, -1634.7, 71, 5.2, 5, 3, 0xefe7d4, 0xa8432c, 0],
    [798.5, -1368.3, 67, 6.4, 4, 3, 0xe6ddc8, 0x9d9a90, 0],
    [1387.4, -1679.3, 3, 5.2, 4.2, 3, 0, 0x9c4a33, 1],
    [1283.8, -1737.2, 107, 5, 4, 2.9, 0xe9e2d0, 0xb4563a, 2],
    [997.3, -1501.5, 100, 5.8, 3, 2.8, 0xe6ddc8, 0x9d9a90, 2],
    [1261.5, -1374.8, 39, 4.3, 3.7, 2.9, 0, 0x9c4a33, 1],
    [813.2, -1523.3, 110, 4.2, 3.6, 2.9, 0xe6ddc8, 0x9d9a90, 2],
    [822, -1589.9, 109, 4.8, 3.1, 2.9, 0xe9e2d0, 0x7b8a86, 2],
    [1297.2, -1723.8, 98, 4.2, 3.3, 2.9, 0xe9e2d0, 0xb4563a, 2],
    [1436.3, -1251.5, 96, 3.9, 3.4, 2.9, 0xe9e2d0, 0x9d9a90, 0],
    [957, -1683, 159, 8, 6, 3.4, 0xe9e3d6, 0x9d9a90, 0],
    [1236.7, -1247.5, 0, 5.4, 5.4, 3.2, 0xe9e2d0, 0xa8432c, 0],
  ]) {
    if (near && !near(x, y)) continue;
    b.push().at(x, y, rad(a));
    const mat = r === 0x9d9a90 || r === 0x7b8a86 ? S.lead : S.tile;
    if (kind === 1) {
      // open shelter with benches
      plinth(b, box2(l - 0.8, w - 0.8), 0.25);
      posts(b, [-1, 1].flatMap((i) => [-1, 1].map((k) => [i * (l / 2 - 0.8), k * (w / 2 - 0.8)])), h, 0.26, { base: 0.25, colour: 0x6d3b24 }); // prettier-ignore
      roof(b, l - 1, w - 1, h, w * 0.3, { colour: r, mat, over: 0.9 });
      if (b.fine) for (const s of [1, -1]) b.ink(WOOD, S.smooth).box(0, 0.62, s * (w / 2 - 1.1), l - 2.4, 0.08, 0.45).ink(STONE, S.granite).box(-l / 4, 0.25, s * (w / 2 - 1.1), 0.3, 0.38, 0.4).box(l / 4, 0.25, s * (w / 2 - 1.1), 0.3, 0.38, 0.4); // prettier-ignore
    } else {
      house(b, l, w, h, { colour: c, every: 2.4, win: [1.3, 0.9, 1.4], rise: w * 0.26, roof: { colour: r, mat, over: 0.6 }, door: { 0: [0.3, 1, 2.1] }, glow: 0.9 }); // prettier-ignore
      if (kind === 2 && b.fine) {
        // a drinks kiosk: open counter, striped awning, a cold cabinet that glows
        b.ink(0xfff6e4, S.glass).shine([2.4, 2.2, 1.9]).quad([-l * 0.36, 1, w / 2 + 0.03], [l * 0.36, 1, w / 2 + 0.03], [l * 0.36, 2.2, w / 2 + 0.03], [-l * 0.36, 2.2, w / 2 + 0.03]).shine(null); // prettier-ignore
        b.ink(0xd8d2c4, S.steel).box(0, 0.9, w / 2 + 0.25, l * 0.76, 0.08, 0.5);
        const n = 8;
        for (let i = 0; i < n; i++) {
          const p = -l * 0.42 + (i / n) * l * 0.84,
            q = p + (l * 0.84) / n;
          b.ink(i % 2 ? 0xf2eee4 : 0x2f7f5c, S.smooth).quad([p, 2.35, w / 2 + 1.3], [q, 2.35, w / 2 + 1.3], [q, 2.75, w / 2], [p, 2.75, w / 2]); // prettier-ignore
        }
      }
    }
    b.pop();
  }
}
// A water monitor, two metres long: body along x, head at +x. swim: legs folded back, for the lake
export const lizard = (swim) =>
  stamp((b) => {
    b.ink(0x3a382c, S.bronze);
    const y = swim ? 0.02 : 0.2;
    limb(
      b,
      [
        [-1.15, y - 0.06, 0.34, 0.012, 0.02],
        [-0.8, y - 0.05, 0.12, 0.035, 0.05],
        [-0.45, y - 0.02, -0.03, 0.06, 0.07],
        [-0.1, y, 0, 0.13, 0.1],
        [0.25, y + 0.01, 0.03, 0.15, 0.11],
        [0.52, y + 0.03, 0.02, 0.09, 0.08],
        [0.72, y + 0.07, -0.03, 0.055, 0.055],
        [0.86, y + 0.09, -0.06, 0.06, 0.045],
        [1.04, y + 0.075, -0.09, 0.02, 0.02],
      ],
      8,
      18,
      { front: [0, 1, 0] },
    );
    for (const [x, s] of [[0.36, 1], [0.36, -1], [-0.12, 1], [-0.12, -1]]) // prettier-ignore
      if (swim) b.rod([x, y, s * 0.1], [x - 0.25, y - 0.04, s * 0.2], 0.035, 0.02, 5);
      else b.rod([x, y, s * 0.1], [x + 0.06, y + 0.02, s * 0.28], 0.04, 0.035, 5).rod([x + 0.06, y + 0.02, s * 0.28], [x + 0.14, 0, s * 0.33], 0.035, 0.02, 5); // prettier-ignore
  });
// the bronze lizard that children climb, and mother and child in plain rounded shapes
export function sculptures(b) {
  b.push().at(1183, -1352, 0.6);
  b.ink(0xb6ad9b, S.granite).loft([[2.6, 0], [2.4, 0.5], [0.01, 0.55]], b.fine ? 16 : 6); // prettier-ignore
  if (b.fine) b.put(lizard(false), 0, 0.5, 0, { s: 2.3 });
  b.pop();
  b.push().at(1514, -1687, 1.2);
  b.ink(0xb6ad9b, S.granite).box(0, 0, 0, 1.6, 0.8, 1.6);
  if (b.fine) {
    b.ink(0x6b5a40, S.bronze);
    limb(b, [[0, 0.8, 0, 0.5, 0.42], [0, 1.4, 0, 0.42, 0.36], [0.02, 2, 0, 0.36, 0.26], [0.02, 2.4, 0, 0.12, 0.12], [0.05, 2.62, 0, 0.17, 0.19], [0.05, 2.85, 0, 0.1, 0.1]], 12, 16); // prettier-ignore
    limb(b, [[0.42, 1.55, 0.1, 0.2, 0.18], [0.44, 1.85, 0.08, 0.17, 0.15], [0.42, 2.05, 0.08, 0.13, 0.13], [0.42, 2.25, 0.08, 0.08, 0.08]], 10, 10); // prettier-ignore
  }
  b.pop();
}
export { RED, STEEL };
