// The big empty lot north of Central Embassy: rough grass where a garden used to be, a service road along its southern side, walls and hedges.
// The outline data still shows the houses that stood here; the photo shows none of them.
import { frame, spline, evenly } from './plan.js';
const { cos, sin, PI, hypot, max } = Math;
const fract = (x) => x - Math.floor(x);
// free-standing wall along plan points: both faces, a coping, a post every few metres
export function yardWall(k, P, h, { style = 'pl-wall', thick = 0.24, post = 4.6, tint } = {}) {
  const off = P.map((p, i) => {
      const a = P[max(0, i - 1)],
        b = P[Math.min(P.length - 1, i + 1)],
        l = hypot(b[0] - a[0], b[1] - a[1]) || 1;
      return [(-(b[1] - a[1]) / l) * thick, ((b[0] - a[0]) / l) * thick];
    }),
    Q = P.map((p, i) => [p[0] + off[i][0], p[1] + off[i][1]]);
  k.wall(k.U.ccw([...P, ...[...Q].reverse()]), 0, h, style, { closed: true, blank: true, relief: false, tint });
  k.solid((b) => {
    b.ink(0xb9b3a6, k.H.concrete);
    for (let i = 1; i < P.length; i++) {
      const [p, q, d] = [P[i - 1], P[i], off[i]],
        l = hypot(q[0] - p[0], q[1] - p[1]),
        a = Math.atan2(q[1] - p[1], q[0] - p[0]),
        n = max(1, Math.round(l / post));
      b.at((p[0] + q[0]) / 2 + d[0] / 2, (p[1] + q[1]) / 2 + d[1] / 2, a, h).box(0, 0, 0, l + 0.1, 0.1, thick + 0.16);
      for (let j = 0; j < n; j++) b.box((j / n - 0.5) * l, -h, 0, 0.36, h + 0.22, thick + 0.18);
    }
  });
}
export function* field(k) {
  for (const id of [405, 198, 296, 1354, 317, 1383, 470, 1413, 382, 1027, 1348, 1355, 453, 769, 444, 1077]) k.take(id);
  k.style({ name: 'pl-meadow', from: 'lawn', wall: 0x646a45, dirt: 0.6 });
  k.style({ name: 'pl-wall', from: 'blank-plaster', wall: 0xb9b2a2, dirt: 0.9 });
  k.style({ name: 'pl-asphalt', from: 'roof-screed', wall: 0x77766f, dirt: 0.5 });
  k.style({ name: 'pl-earth', from: 'roof-screed', wall: 0x8a7458, dirt: 0.4 });
  const edge = [[1641, 13], [1722, -1], [1803, -13.6], [1809, 20], [1812.6, 48], [1829, 47], [1834, 82], [1837.6, 128], [1812, 137], [1776, 144], [1730, 152], [1690, 158], [1657, 161], [1650, 128], [1648, 92], [1645, 50]]; // prettier-ignore
  k.flat(edge, 0.2, 'pl-meadow', { a: -0.17 });
  // greener and drier patches, worn ground, the rests of a path
  const blob = (x, y, a, b, r, w = 0.16, n = 26) => Array.from({ length: n }, (_, i) => {
      const t = (i / n) * 2 * PI,
        q = 1 + w * sin(t * 3 + x) + w * 0.7 * sin(t * 5 + y) + w * 0.4 * sin(t * 9 + a),
        u = cos(t) * a * q,
        v = sin(t) * b * q;
      return [x + u * cos(r) - v * sin(r), y + u * sin(r) + v * cos(r)];
    }); // prettier-ignore
  for (const [x, y, a, b, r, style, tint] of [
    [1688, 62, 27, 15, 0.3, 'pl-meadow', [0.78, 0.92, 0.7]],
    [1768, 100, 32, 17, -0.4, 'pl-meadow', [1.22, 1.1, 0.95]],
    [1720, 120, 26, 10, -0.2, 'pl-meadow', [0.62, 0.72, 0.6]],
    [1668, 122, 9, 22, 0.1, 'pl-meadow', [0.8, 0.95, 0.75]],
    [1790, 24, 11, 22, 0.2, 'pl-meadow', [1.3, 1.16, 1]],
    [1745, 32, 20, 9, -0.5, 'pl-meadow', [1.12, 1.12, 0.9]],
    [1788, 58, 9, 4.4, -0.4, 'pl-earth', [1, 1, 1]],
    [1736, 14, 4.6, 11, 0.12, 'pl-earth', [0.92, 0.95, 0.9]],
    [1662, 152, 7, 5, 0.4, 'pl-earth', [1.05, 1, 0.95]],
    [1704, 86, 5, 2.4, 0.8, 'pl-earth', [0.9, 0.9, 0.85]],
  ])
    k.flat(blob(x, y, a, b, r), style === 'pl-earth' ? 0.29 : 0.25, style, { tint, a: r, seed: fract(x * 0.37) });
  // concrete drive from the service road to the gate house by Wireless Road
  k.flat([[1803.6, -13.8], [1808.4, -14.6], [1816.6, 47.4], [1829, 45.6], [1829.6, 50], [1812.8, 52]], 0.33, 'paving', { a: 0.13, tint: [0.95, 0.93, 0.88] }); // prettier-ignore
  k.flat([[1813, 26], [1826, 24], [1828, 38], [1815, 40]], 0.28, 'pl-asphalt', { a: 0.13, tint: [0.8, 0.8, 0.8] }); // prettier-ignore
  k.flat(
    [
      [1809.6, -12.6],
      [1824, -15],
      [1827, 8],
      [1813, 10.4],
    ],
    0.28,
    'pl-asphalt',
    { a: 0.13 },
  );
  yield;
  // service road between the lot and the mall, with its loading marks
  k.flat([[1620, 7.6], [1621, -3], [1636, -5.4], [1700, -17], [1806, -36.4], [1812, -14.6], [1722, -2.4], [1641, 11.4]], 0.2, 'pl-asphalt', { a: -0.17 }); // prettier-ignore
  k.solid((b) => {
    b.ink(0xe9e6da, k.H.plain);
    for (let i = 0; i < 24; i++) {
      const x = 1648 + i * 6.4,
        y = 6.6 - (x - 1648) * 0.172;
      b.at(x, y - 1, -0.17, 0.215).box(0, 0, 0, 0.12, 0.02, 4.6);
    }
  });
  yardWall(k, [[1641, 12.4], [1722, -1.4], [1802.6, -14.6]], 2.3); // prettier-ignore
  yardWall(
    k,
    [
      [1838.4, 129],
      [1835, 82],
      [1830, 51.6],
    ],
    2.6,
  );
  yardWall(
    k,
    [
      [1829.4, 44],
      [1826, 10],
      [1822.6, -24],
    ],
    2.6,
  );
  yardWall(
    k,
    [
      [1650, 160],
      [1643.4, 92],
      [1640, 48],
      [1640, 14],
    ],
    2.4,
  );
  // gate house and a flat white hut under the trees
  k.style({ name: 'pl-hut', from: 'house', wall: 0xdad5c8, floor: 3, bay: 2.4, street: 'none', lit: 0.6, relief: { ac: 0.3, cage: 0, awning: 0, laundry: 0, dish: 0 } }); // prettier-ignore
  const hut = (x, y, L, W, h, a) =>
    k.tower(frame(x, y, a).poly([[-L / 2, -W / 2], [L / 2, -W / 2], [L / 2, W / 2], [-L / 2, W / 2]]), 0, h, 'pl-hut', { roof: { program: 'none', parapet: 0.3, surface: 'roof-white', beacons: false } }); // prettier-ignore
  hut(1822.4, 79.6, 14.6, 5.4, 3.4, -0.1);
  hut(1826.6, 53.4, 4, 3, 2.9, 0.1);
  hut(1623.6, 4.6, 4.4, 3, 2.9, -0.17);
  k.lamp(1826.6, 51.6, 2.6, { color: 0xfff0d8, size: 0.2, power: 1.8 }).glow(1826, 48.6, 6, 0xffe8c8, 1.2);
  // hedge behind the wall on Wireless Road, bushes gone wild in the middle
  const bush = (x, y, s, i) => k.shrub(x, y, 0.1, s, [0x4a7a30, 0x3a6528, 0x57702f, 0x6a7a3a][i % 4]);
  evenly(spline([[1836.6, 128], [1833, 82], [1828, 55]]), 0, 1, 1.5).forEach((p, i) => bush(p[0], p[1], 1.5 + fract(i * 0.618) * 0.9, i)); // prettier-ignore
  for (let i = 0; i < 90; i++) {
    const a = i * 2.39996,
      r = Math.sqrt(i / 90),
      q = fract(i * 0.7548);
    bush(1722 + cos(a) * r * 27 + q * 3, 121 + sin(a) * r * 10 - cos(a) * r * 5, 0.8 + 1.9 * q * q, i);
    if (i % 3 === 0) bush(1655 + q * 12, 96 + fract(i * 0.367) * 58, 0.9 + 1.6 * q, i);
    if (i % 4 === 0) bush(1650 + i * 1.6, 13.5 - i * 0.27 + q, 1 + q, i);
  }
  for (const [x, y, h] of [[1716, 126, 5], [1727, 117, 6.4], [1738, 113, 4.6], [1702, 118, 4], [1650, 78, 11], [1652, 90, 12], [1649, 64, 9], [1655, 104, 10], [1840, 96, 12], [1842, 64, 13], [1833, 38, 10], [1645, 28, 9], [1647, 40, 8]]) k.tree(x, y, 0, h); // prettier-ignore
  yield;
}
