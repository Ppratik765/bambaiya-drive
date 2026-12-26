// The ground between the buildings: the lawn and round pond on the corner, yards full of parked cars, a gate with its guard, low lamps.
import { H } from '../solid.js';
import { frame, pt, plain, band, hedge, mix } from './tools.js';
const { atan2, hypot, cos, sin, PI } = Math;
const PAINT = [0xe9e9e6, 0xf1f1ee, 0xb9bcbf, 0x8b8f93, 0x2b2d30, 0x1c1d20, 0xe4e2da, 0x6d2226, 0x27405f, 0xa89c84];
// rows of bays [from, to, chance of a car]; cars stand at right angles to the row
const LOTS = [
  [[1354.8, 31], [1360.6, 65], 0.85],
  [[1326, 40.5], [1341, 37.8], 0.8],
  [[1334, 32], [1342, 30.6], 0.9],
  [[1504, 283.4], [1524, 280.4], 0.9],
  [[1574, 283], [1589, 266], 0.7],
]; // prettier-ignore
// lamps on short poles [east, north]
const LAMPS = [
  [1352, 30], [1357, 50], [1361, 68], [1333, 42], [1345, 30], [1356, 14], [1376, 11], [1396, 7], [1416, 2], [1358, -10], [1378, -20],
  [1502, 280], [1514, 278], [1527, 277], [1580, 279], [1590, 264], [1535, 214], [1552, 230], [1508, 206],
  [1322, -104], [1346, -110], [1372, -118], [1300, -196], [1330, -204], [1360, -210], [1512, -346], [1530, -356], [1546, -338],
]; // prettier-ignore
export default function (k) {
  const car = k.prop(
      'ch-car',
      (b) => {
        b.ink(0xffffff, H.steel).box(0, 0.3, 0, 4.35, 0.56, 1.74, 0.97).box(-0.25, 1.36, 0, 1.75, 0.08, 1.4);
        b.ink(0x1a2226, H.mirror).box(-0.25, 0.86, 0, 2.7, 0.5, 1.62, 0.74);
        b.ink(0x141516, H.white).box(0, 0.2, 0, 4.1, 0.12, 1.6);
        for (const x of [-1.35, 1.35]) b.box(x, 0, 0, 0.62, 0.6, 1.78, 0.98);
      },
      { range: 420, max: 400 },
    ),
    post = k.prop(
      'ch-yard-lamp',
      (b) => {
        b.ink(0x3a3d3f, H.steel).box(0, 0, 0, 0.3, 0.25, 0.3).box(0, 0.25, 0, 0.1, 3.9, 0.1).box(0, 4.24, 0, 0.6, 0.06, 0.6);
        b.ink(0xffe6bd, H.lamp).box(0, 4.05, 0, 0.44, 0.18, 0.44);
      },
      { range: 420, max: 200 },
    );
  LOTS.forEach(([p, q, full], j) => {
    const L = hypot(q[0] - p[0], q[1] - p[1]),
      a = atan2(q[1] - p[1], q[0] - p[0]),
      n = Math.floor(L / 2.6);
    k.solid((b) => {
      plain(b, 0xc9c6bb, H.white);
      for (let i = 0; i <= n; i++) {
        const x = p[0] + cos(a) * i * 2.6,
          y = p[1] + sin(a) * i * 2.6,
          c = [cos(a) * 0.05, sin(a) * 0.05],
          d = [-sin(a) * 2.5, cos(a) * 2.5],
          at = (s, t) => pt(b, [x + c[0] * s + d[0] * t, y + c[1] * s + d[1] * t], 0.07);
        b.quad(at(-1, -1), at(1, -1), at(1, 1), at(-1, 1));
      }
    });
    for (let i = 0; i < n; i++) {
      const r = (i * 0.618 + j * 0.37) % 1,
        t = (i + 0.5) * 2.6;
      if (r > full) continue;
      car(p[0] + cos(a) * t, p[1] + sin(a) * t, 0.06, {
        a: a + (r * 7 > 3 ? PI / 2 : -PI / 2) + (r - 0.5) * 0.05,
        size: [0.94 + r * 0.14, 1 + ((r * 5) % 1) * 0.18, 1],
        color: PAINT[Math.floor(r * 97) % PAINT.length],
      });
    }
  });
  LAMPS.forEach(([x, y]) => {
    post(x, y, 0.05);
    k.lamp(x, y, 4.1, { color: 0xffd9a0, size: 0.3, power: 1.5 }).glow(x, y, 6.5, 0xffc98c, 0.8);
  });
  // the lawn north of the bookshop corner, and grass that has taken hold on the empty land by the towers
  k.flat([[1351, -18], [1384, -24], [1417, -16], [1420, 15], [1358, 26]], 0.08, 'ch-lawn', { tint: [0.84, 0.66, 0.6] }); // prettier-ignore
  k.flat([[1288, 219], [1293, 214], [1312, 213], [1317, 222], [1320, 247], [1309, 256], [1297, 259], [1290, 248]], 0.07, 'ch-lawn', { tint: [0.72, 0.55, 0.52] }); // prettier-ignore
  k.flat([[1323, 226], [1331, 224], [1334, 240], [1329, 256], [1322, 257]], 0.07, 'ch-lawn', { tint: [0.78, 0.6, 0.56] }); // prettier-ignore
  hedge(k, [1421, -4], [1422, 14], 0.08, { step: 1.5, s: 1.2 });
  const [cx, cy] = [1368.3, -23.6],
    round = (r, n = 28) => Array.from({ length: n }, (_, i) => [cx + cos((i / n) * 2 * PI) * r, cy + sin((i / n) * 2 * PI) * r]);
  k.flat(round(7), 0.12, 'paving').flat(round(3.9), 0.42, 'pool');
  k.solid((b) => {
    band(plain(b, 0xb9b4a8, H.concrete), round(3.9), 0.1, 0.5, 0.45, 0.1);
    b.at(cx, cy, 0, 0.1).box(0, 0, 0, 1.1, 0.7, 1.1, 0.8).box(0, 0.7, 0, 0.4, 0.9, 0.4).box(0, 1.6, 0, 1.3, 0.14, 1.3);
  });
  for (let i = 0; i < 6; i++)
    k.lamp(cx + cos(i * 1.047) * 3.3, cy + sin(i * 1.047) * 3.3, 0.6, { color: 0xbfe6ff, size: 0.22, power: 1.4 });
  k.glow(cx, cy, 8, 0xbfdcff, 0.7);
  // gate of the yard from the lane by the station: a guard's hut and the raised bar
  k.solid((b) => {
    b.at(1357, -34, -0.17, 0.05).ink(0xdcd8cc, H.white).box(0, 0, 0, 2, 0.95, 2).box(0, 2.35, 0, 2.7, 0.16, 2.7);
    b.ink(0x223038, H.mirror).box(0, 0.95, 0, 1.92, 1.4, 1.92);
    b.ink(0xc23a2e, H.steel).box(-1.6, 0, 0, 0.3, 1.1, 0.3);
    for (let i = 0; i < 6; i++) b.ink(i % 2 ? 0xf2f0ea : 0xc23a2e, H.steel).box(-2.2 - i * 0.7, 0.95, 0, 0.7, 0.1, 0.08);
  });
  k.lamp(1357, -34, 2.3, { color: 0xeaf4ff, size: 0.4, power: 2 }).glow(1357, -34, 5, 0xdcecff, 0.8);
  tennis(k);
  emptySite(k);
  roofBars(k);
}

// ---- the cleared land west of Soi Chidlom: a tin fence along the lane, scrub, a track, two site huts, a digger left standing ----
function emptySite(k) {
  for (const id of [164, 228, 497, 573, 795, 1111, 1163]) k.take(id); // sheds and huts of the survey that the photo no longer shows
  const FENCE = [[1372.5, 296], [1366.4, 240], [1358.6, 195], [1350.2, 150], [1346.6, 104]], // prettier-ignore
    gate = [16, 23]; // left open in its second stretch
  k.solid((b) => {
    let run = 0;
    for (let i = 0; i + 1 < FENCE.length; i++) {
      const [p, q] = [FENCE[i], FENCE[i + 1]],
        L = hypot(q[0] - p[0], q[1] - p[1]),
        n = Math.round(L / 2.4);
      b.at(p[0], p[1], atan2(q[1] - p[1], q[0] - p[0]), 0);
      for (let j = 0; j < n; j++) {
        const x = ((j + 0.5) / n) * L,
          r = ((run + j) * 0.618) % 1;
        if (i === 1 && x > gate[0] && x < gate[1]) continue;
        b.ink([0x6f8f86, 0x7d9a92, 0x8aa39b, 0x64827a][Math.floor(r * 4)], H.sheet).box(
          x,
          0.12,
          0,
          L / n - 0.05,
          2.5 + (r > 0.9 ? 0.12 : 0),
          0.05,
        );
        if (j % 2 === 0) b.ink(0x77797a, H.steel).box(x - L / n / 2, 0, 0.12, 0.09, 2.7, 0.09);
      }
      run += n;
    }
    // site huts, one on top of the other, with a stair; pipes stacked on battens; spoil heaps
    b.at(1338, 226, -1.4, 0.05);
    b.ink(0xd9d8d0, H.sheet).box(0, 0.2, 0, 6.1, 2.6, 2.44).ink(0x3f6f94, H.sheet).box(0, 2.95, 0, 6.1, 2.6, 2.44);
    b.ink(0x1d262b, H.mirror);
    for (const h of [1.1, 3.85]) b.box(-1.4, h, 1.23, 1.5, 1, 0.04).box(1.6, h, 1.23, 1.5, 1, 0.04);
    b.ink(0x8b8d8c, H.steel);
    for (let i = 0; i < 10; i++) b.box(3.4 + i * 0.27, 2.7 - i * 0.28, 1.7, 0.3, 0.05, 0.8);
    b.at(1326, 201, -0.3, 0.05).ink(0xa9a59a, H.concrete);
    for (const [x, h] of [[-1.3, 0], [0, 0], [1.3, 0], [-0.65, 1.1], [0.65, 1.1]]) b.rod([-3, h + 0.65, x], [3, h + 0.65, x], 0.62, 0.62, 10); // prettier-ignore
    for (const [x, y, r, h, c] of [[1301, 268, 9, 2.8, 0x7a6248], [1312, 274, 6, 1.9, 0x846b50], [1290, 168, 7, 2.1, 0x6f5a43]]) b.at(x, y, r, 0).ink(c, H.plain).loft([[r, 0], [r * 0.62, h * 0.62], [r * 0.2, h], [0.05, h * 1.02]], 11); // prettier-ignore
    // digger
    b.at(1316, 262, 0.7, 0.05).ink(0x26282a, H.plain);
    for (const z of [-1.15, 1.15]) b.box(0, 0, z, 3.7, 0.85, 0.55, 0.92);
    b.ink(0xd99a1f, H.steel).box(-0.3, 1, 0, 2.9, 1.2, 2.3).box(-1.5, 1, 0, 0.7, 1.5, 2.3);
    b.ink(0x1b2226, H.mirror).box(0.75, 1.15, 0.62, 1.4, 1.75, 1);
    b.ink(0xd99a1f, H.steel).box(0.75, 2.9, 0.62, 1.5, 0.1, 1.1);
    b.rod([1, 1.7, -0.35], [3.1, 4.2, -0.35], 0.26, 0.2, 5).rod([3.1, 4.2, -0.35], [5.4, 2.6, -0.35], 0.2, 0.15, 5).rod([5.4, 2.6, -0.35], [5.1, 0.7, -0.35], 0.16, 0.12, 5); // prettier-ignore
    b.ink(0x4a4640, H.steel).box(4.9, 0.05, -0.35, 0.9, 0.8, 1.1, 0.7);
  });
  // scrub in thickets, thicker along the edges
  let r = 0.37;
  const next = () => (r = (r * 9301.7 + 0.2113) % 1);
  for (let i = 0; i < 260; i++) {
    const y = 104 + next() * 186,
      w0 = 1268 + (y - 104) * 0.13,
      w1 = 1344 + (y - 104) * 0.14,
      e = next(),
      x = next() < 0.6 ? (e < 0.5 ? w0 + e * 22 : w1 - (e - 0.5) * 16) : mix(w0, w1, e);
    if (sin(x * 0.13) + sin(y * 0.11 + x * 0.03) < -0.35) continue;
    k.shrub(x, y, 0, 0.7 + next() * 1.7, [0x5f7434, 0x76803c, 0x4a6a2e, 0x8a8548][Math.floor(next() * 4)]);
  }
  for (const [x, y, h] of [[1277, 118, 8], [1283, 131, 6], [1274, 146, 9], [1286, 186, 7], [1290, 205, 8], [1296, 282, 9], [1309, 288, 7], [1338, 121, 6], [1346, 171, 7]]) k.tree(x, y, 0, h); // prettier-ignore
  k.lamp(1335, 224, 5.8, { color: 0xeaf4ff, size: 0.45, power: 2.6 }).glow(1333, 220, 13, 0xdcecff, 1.1);
}

// ---- strings of bulbs over the roof gardens ----
function roofBars(k) {
  const pop = frame(1137.3, 345.8, -0.168),
    viv = frame(1336, -330, -0.147),
    sail = frame(1473, 127.8, -0.176),
    cape = frame(1383, -388.3, -0.128);
  for (const [f, u0, w0, u1, w1, h, n] of [
    [pop, 12, 6, 24, 26, 48.2, 6],
    [viv, 20.5, 2, 29.4, 34, 29.2, 8],
    [sail, 16, 2, 26, 14, 11.4, 5],
    [cape, 6, 2, 16, 19.6, 44.2, 6],
  ])
    k.solid((b) => {
      const [x, y] = f(u0, w0),
        L = u1 - u0,
        W = w1 - w0;
      b.at(x, y, f.a, h).ink(0x4a4642, H.steel);
      for (const u of [0, L]) for (const w of [0, W / 2, W]) b.box(u, 0, -w, 0.08, 3.5, 0.08);
      for (let i = 0; i <= n; i++) {
        const w = (i / n) * W,
          sag = (t) => 3.45 - 0.7 * (1 - (2 * t - 1) ** 2);
        for (let j = 0; j < 4; j++)
          b.rod([(j / 4) * L, sag(j / 4), -w], [((j + 1) / 4) * L, sag((j + 1) / 4), -w], 0.012, 0.012, 3);
        for (let u = 0.6; u < L; u += 1.15)
          k.lamp(...f(u0 + u, w0 + w), h + sag(u / L) - 0.1, { color: 0xffb25c, size: 0.2, power: 1.5 });
      }
      for (let i = 0; i < 3; i++) k.glow(...f((u0 + u1) / 2, w0 + ((i + 0.5) / 3) * W), W / 3.2, 0xffb464, 0.9, h - 0.05 + 0.1);
    });
}

// ---- the tennis court in the gardens of Soi Somkid, where the survey took its floodlit fence for a house ----
function tennis(k) {
  for (const id of [828, 926, 1127]) k.take(id);
  const f = frame(1557.6, 171.6, -0.12);
  k.flat(f.box(0, 0, 15, 27.5), 0.1, 'ch-roof-grey', { a: f.a, tint: [0.42, 0.62, 0.52] });
  k.flat(f.box(3, 2.8, 12, 24.7), 0.13, 'ch-roof-grey', { a: f.a, tint: [0.34, 0.5, 0.72] });
  k.solid((b) => {
    b.at(...f(7.5, 13.75), f.a, 0.16).ink(0xeeeee8, H.plain);
    for (const x of [-4.4, -3.3, 3.3, 4.4]) b.box(x, 0, 0, 0.09, 0.02, 21.8);
    for (const z of [-10.9, 10.9]) b.box(0, 0, z, 8.9, 0.02, 0.09);
    for (const z of [-5.9, 5.9]) b.box(0, 0, z, 6.6, 0.02, 0.09);
    b.box(0, 0, 0, 0.09, 0.02, 11.8);
    b.ink(0x23282a, H.wire).box(0, 0, 0, 10.4, 0.92, 0.03);
    b.ink(0xf2f2ee, H.plain).box(0, 0.92, 0, 10.4, 0.07, 0.05);
    b.ink(0x4c5a52, H.steel);
    for (const x of [-7.4, 7.4]) for (let i = 0; i <= 6; i++) b.box(x, 0, -13.6 + i * 4.53, 0.07, 3.6, 0.07);
    for (const z of [-13.6, 13.6]) for (let i = 1; i < 4; i++) b.box(-7.4 + i * 3.7, 0, z, 0.07, 3.6, 0.07);
    b.ink(0x5d6d64, H.wire);
    const side = (p, q, l) => b.quad(b.P(p[0], 0, p[1]), b.P(q[0], 0, q[1]), b.P(q[0], 3.6, q[1]), b.P(p[0], 3.6, p[1]), null, [[0, 0], [l, 0], [l, 3.6], [0, 3.6]]); // prettier-ignore
    side([-7.4, -13.6], [7.4, -13.6], 14.8);
    side([7.4, -13.6], [7.4, 13.6], 27.2);
    side([7.4, 13.6], [-7.4, 13.6], 14.8);
    side([-7.4, 13.6], [-7.4, -13.6], 27.2);
    for (const x of [-7.6, 7.6])
      for (const z of [-6.4, 6.4]) {
        b.ink(0x8d9496, H.steel).rod([x, 0, z], [x, 8, z], 0.08, 0.06, 5);
        b.box(x * 0.93, 7.9, z, 1.1, 0.1, 0.5)
          .ink(0xf3f8ff, H.neon)
          .box(x * 0.93, 7.84, z, 0.95, 0.05, 0.42);
      }
  });
  for (const w of [7.3, 20.2]) k.glow(...f(7.5, w), 11, 0xe6f0ff, 1.7, 0.2);
}
