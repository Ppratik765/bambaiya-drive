// The bend above ICONSIAM: Millennium Hilton with its rooftop saucer, the Jam Factory sheds, River City, Royal Orchid, Holy Rosary church.
import { M, U, flood, frame, ribbon, oval, masses, prism, shed, cos, sin, PI, spots, stained } from './lib.js';
import { floodlit } from './floodlit.js';
const HIL = [[-2159.8, -1764.4], [-2163.5, -1765.8], [-2167.5, -1770.7], [-2168.3, -1776.0], [-2166.0, -1780.6], [-2163.2, -1783.0], [-2159.9, -1784.6], [-2155.7, -1784.5], [-2110.4, -1777.0], [-2104.3, -1775.9], [-2104.3, -1753.2], [-2108.5, -1754.7], [-2113.9, -1756.1], [-2120.4, -1757.3]]; // prettier-ignore
const DRUM = U.circle(-2096.4, -1764, 15.4, 36);
const HILPOD = [[-2171, -1742], [-2069, -1742], [-2063, -1772], [-2066, -1790], [-2112, -1797], [-2173, -1789]]; // prettier-ignore
const ROH = [[-1874.9, -1693.1], [-1844.9, -1662], [-1819.6, -1657.1], [-1814.8, -1685], [-1826.8, -1704], [-1823.6, -1719.2], [-1818.5, -1742], [-1850.5, -1749.5], [-1857, -1716], [-1869, -1702]]; // prettier-ignore
const ROHPOD = [[-1888.6, -1696.2], [-1874.0, -1762.9], [-1854.4, -1759.0], [-1849.6, -1771.8], [-1800.0, -1757.4], [-1806.0, -1731.0], [-1823.6, -1719.2], [-1826.8, -1704.0], [-1814.8, -1685.0], [-1819.6, -1657.1], [-1844.9, -1662.0], [-1874.9, -1693.1]]; // prettier-ignore
const RC = [[-1832.7, -1599.3], [-1819.8, -1591.0], [-1830.0, -1526.2], [-1897.0, -1529.2], [-1900.3, -1520.8], [-1932.3, -1526.6], [-1922.9, -1552.2], [-1899.9, -1615.4], [-1889.3, -1644.3], [-1860.1, -1639.8], [-1843.8, -1623.9], [-1844.0, -1612.5]]; // prettier-ignore
const BANYAN = [[-2207.4, -1360.7], [-2226.4, -1324.3], [-2277, -1349.1], [-2270.9, -1361.4], [-2242, -1347.4], [-2232, -1361.2], [-2222.7, -1364.3], [-2214.3, -1363.7]]; // prettier-ignore
const BAANC = [[-2341.7, -1353.4], [-2359.6, -1362.9], [-2351.7, -1377.7], [-2325.6, -1363.9], [-2322.7, -1369.2], [-2224.1, -1317.1], [-2237.4, -1292.2], [-2338.2, -1345.5]]; // prettier-ignore
const C33 = [[-1772.9, -1347.4], [-1847.1, -1340.8], [-1839.5, -1368.4], [-1808.7, -1363.2], [-1795.7, -1366.5], [-1791.2, -1386.4], [-1772, -1379.9], [-1767.5, -1347.9]]; // prettier-ignore
// the telecom tower behind the post office: a slab bent round a quarter circle, its hollow side away from the river, 132 m
const arc = (r, n) =>
  Array.from({ length: n + 1 }, (_, i) => [
    -1757 + r * cos(PI / 2 + (i / n) * (PI / 2)),
    -2017 + r * sin(PI / 2 + (i / n) * (PI / 2)),
  ]);
const CAT = [...arc(67, 14), ...arc(43, 10).reverse()];
const CATPOD = [[-1655.2, -2000.6], [-1658.6, -1967.4], [-1744.4, -1976.2], [-1751, -1964.6], [-1763.7, -1959.3], [-1757, -2011]]; // prettier-ignore
export function hotelsFar(b) {
  masses(b, [
    [HILPOD, 0, 13, 0xcfc4ac, M.rooms],
    [HIL, 13, 111, 0xd6ccb6, M.rooms],
    [DRUM, 13, 117.5, 0x5d7078, M.glass],
    [ROHPOD, 0, 13, 0xcabd9f, M.rooms],
    [ROH, 13, 96, 0xd5c8a8, M.rooms],
    [RC, 0, 19, 0x9f8462, M.rooms],
    [BANYAN, 0, 171, 0xc4b79f, M.rooms],
    [BAANC, 0, 98, 0xd6d0c2, M.rooms],
    [C33, 0, 108, 0xcfc8ba, M.rooms],
    [CAT, 0, 131, 0xc9bfa8, M.rooms],
    [CATPOD, 0, 25, 0xb5b0a4, M.rooms],
  ]);
  b.at(-2096.4, -1764, 0, 119).ink(0xc9ccca, M.metal);
  b.loft([[7, -3], [8, 0.5], [17.2, 2.6], [17.8, 3.4], [16.4, 6.6], [9, 8.4], [0.2, 8.8]], 24); // prettier-ignore
  b.ink(0xffe2b0, M.lamp).loft(
    [
      [17.3, 3.3],
      [16.6, 6.2],
    ],
    24,
  );
  rosaryFar(b);
}
const RO = frame(-1853, -1481.4, PI); // u: towards the river front, v: south
function rosaryFar(b) {
  b.at(-1853, -1481.4, PI);
  b.ink(0xe6dcc2, M.white).box(-1, 0, 0, 44, 11, 13);
  b.ink(0xb07a4a, M.stone);
  b.quad(b.P(-23, 11, 7), b.P(21, 11, 7), b.P(21, 19, 0), b.P(-23, 19, 0));
  b.quad(b.P(21, 11, -7), b.P(-23, 11, -7), b.P(-23, 19, 0), b.P(21, 19, 0));
  b.ink(0xe6dcc2, M.white).box(21, 0, 0, 7, 25, 7);
  b.loft(
    [
      [4.4, 25],
      [0.2, 41],
    ],
    4,
  );
}
// ---- a neo-gothic church: b's x runs towards the front, y = 0 is the ground ----
const ROS = [-1853, -1481.4, PI];
// four and eight flat sides, for spires
const sides = (n, t0) => Array.from({ length: n }, (_, i) => [cos((i / n) * 2 * PI + t0), -sin((i / n) * 2 * PI + t0)]),
  SQ = sides(4, PI / 4),
  OCT = sides(8, PI / 8);
function rosary(k) {
  const H = k.H,
    cream = 0xeee4cb,
    trim = 0xb98a5a,
    warm = { color: 0xffd49c, power: 0.83, wide: 0.8, near: 7 },
    row = [-18, -10.4, -2.8, 4.8, 12.4].flatMap((x) => [-1, 1].map((s) => [x, s * 11.4, 0.3, x, s * 6.6, 6]));
  const lamps = [
    ...spots(ROS, row, warm),
    ...spots(ROS, [-1, 1].flatMap((s) => [[36, s * 6, 0.3, 23, s * 4, 9], [25.6, s * 9.4, 0.3, 21.6, s * 7.2, 12]]), { ...warm, power: 1, near: 11 }), // prettier-ignore
    ...spots(ROS, [-1, 1].flatMap((s) => [[37, s * 3, 0.3, 24, 0, 22], [16.4, s * 5.6, 17.8, 20, s * 1, 31], [27, s * 5.4, 16.8, 22.6, s * 1, 32]]), { color: 0xffe4be, power: 1.3, wide: 0.55, near: 14 }), // prettier-ignore
  ];
  floodlit(k, lamps, (b) => {
    b.at(...ROS);
    // side: +-1 on the long walls, 0 on the front
    const win = (x, y, z, w, h, side) =>
      stained(b, H, side ? (s, t, o) => b.P(x + s * side, y + t, z + o * side) : (s, t, o) => b.P(x + o, y + t, z - s), w, h, { frame: trim, seed: y }); // prettier-ignore
    const pin = (x, y, z, r, h) =>
      b.loft([[r, y], [r, y + h * 0.3], [r * 1.3, y + h * 0.32], [r * 1.3, y + h * 0.38], [r * 0.9, y + h * 0.42], [0.05, y + h]], SQ, x, 0, z).ink(trim, H.clean).loft([[0.02, y + h - 0.2], [0.16, y + h], [0.02, y + h + 0.3]], 5, x, 0, z).ink(cream, H.clean); // prettier-ignore
    b.ink(cream, H.clean).box(-1, 0, 0, 44, 11.2, 13);
    b.ink(0xb9804e, H.tile);
    for (const s of [1, -1]) b.quad(b.P(-23.4 * s, 10.9, 7.1 * s), b.P(21 * s, 10.9, 7.1 * s), b.P(21 * s, 19.4, 0), b.P(-23.4 * s, 19.4, 0), null, [[0, 0], [44, 0], [44, 11], [0, 11]]); // prettier-ignore
    b.ink(cream, H.clean).tri(b.P(-23, 11, -6.5), b.P(-23, 11, 6.5), b.P(-23, 19, 0));
    b.ink(trim, H.clean).box(-1, 0, 0, 44.4, 0.9, 13.5);
    for (const s of [1, -1]) b.box(-1, 10.6, s * 6.75, 44.4, 0.5, 0.5).box(-1, 2.5, s * 6.6, 44.2, 0.22, 0.4);
    // buttresses and windows down both sides
    for (let i = 0; i < 8; i++)
      for (const s of [1, -1]) {
        const x = -20.5 + i * 5.1;
        b.ink(cream, H.clean)
          .box(x, 0, s * 7.1, 0.9, 7, 1.7, 0.85)
          .box(x, 7, s * 6.95, 0.8, 3.4, 1.1, 0.8);
        b.ink(trim, H.clean)
          .box(x, 6.9, s * 7.05, 1, 0.22, 1.6)
          .ink(cream, H.clean);
        pin(x, 10.4, s * 7, 0.42, 4.6);
        if (i < 7) win(x + 2.55, 3, s * 6.52, 1.9, 6.4, s);
      }
    // front: a porch tower with a tall spire between two turrets
    b.box(21.5, 0, 0, 7.4, 25, 7.4).box(20.5, 0, 0, 5, 14, 15.6);
    // the shoulders of the front step up to the tower under a gable with a stone edge
    for (const s of [1, -1]) {
      b.ink(cream, H.clean).tri(b.P(22.9, 14, s * 7.8), b.P(22.9, 14, s * 3.6), b.P(22.9, 18.4, s * 3.6));
      b.ink(trim, H.clean).rod([22.9, 14.1, s * 7.8], [22.9, 18.5, s * 3.6], 0.22, 0.22, 4);
    }
    // corner piers climb the tower in three steps
    for (const x of [17.9, 25.1])
      for (const s of [1, -1])
        b.ink(cream, H.clean)
          .box(x, 0, s * 3.6, 1.5, 9, 1.5)
          .box(x, 9, s * 3.6, 1.2, 8, 1.2)
          .box(x, 17, s * 3.6, 0.95, 8, 0.95);
    for (const y of [8.8, 16.6, 24.4])
      b.ink(trim, H.clean)
        .box(21.5, y, 0, 8.3, 0.4, 8.3)
        .box(21.5, y + 0.4, 0, 7.9, 0.25, 7.9);
    b.ink(0xcdbb96, H.clean).loft([[4.3, 25], [3.4, 27.5], [2.36, 32], [1.24, 36.8], [0.12, 41.5]], OCT, 21.5); // prettier-ignore
    for (let i = 0; i < 8; i++) {
      const t = (i / 8) * 2 * PI;
      b.ink(trim, H.clean).rod([21.5 + 3.42 * cos(t), 27.5, 3.42 * sin(t)], [21.5, 41.4, 0], 0.11, 0.05, 4);
    }
    b.ink(0xe8c878, H.gilt).box(21.5, 41.4, 0, 0.14, 2.2, 0.14).box(21.5, 42.6, 0, 0.14, 0.14, 1.2);
    b.ink(cream, H.clean);
    for (const s of [1, -1]) {
      for (const x of [18.2, 24.8]) pin(x, 25, s * 3.4, 0.72, 6.8);
      b.box(21.6, 0, s * 7.2, 3, 16.5, 3);
      b.ink(trim, H.clean)
        .box(21.6, 13.6, s * 7.2, 3.3, 0.3, 3.3)
        .box(21.6, 16.2, s * 7.2, 3.4, 0.4, 3.4);
      b.ink(0xcdbb96, H.clean).loft([[2.3, 16.6], [1.1, 20.4], [0.08, 24.2]], SQ, 21.6, 0, s * 7.2).ink(cream, H.clean); // prettier-ignore
      win(23.12, 6.5, s * 7.2, 1.3, 5.5, 0);
      win(21.5, 17.8, s * 3.72, 1.9, 5.6, s);
      win(23.02, 0.4, s * 4.95, 1.1, 4, 0);
      b.ink(cream, H.clean);
    }
    win(25.22, 0.2, 0, 2.8, 6.4, 0);
    win(25.22, 9.8, 0, 3.2, 6, 0);
    win(25.22, 17.8, 0, 1.9, 5.6, 0);
  });
  for (const u of [-18, -6, 6, 18]) for (const s of [-1, 1]) k.glow(...RO(u, s * 10), 6, 0xffcf90, 1.3);
  k.glow(...RO(33, 0), 11, 0xffd8a4, 4);
  // forecourt towards the river lane: paving, a low wall with gate posts, trees
  k.flat([RO(24.5, -11.5), RO(42, -11.5), RO(42, 11.5), RO(24.5, 11.5)], 0.14, 'rv-paving');
  k.solid((b) => {
    b.at(...ROS);
    for (const s of [-1, 1]) {
      b.ink(cream, H.clean)
        .box(42, 0, s * 7.6, 0.3, 1.1, 8)
        .box(34, 0, s * 11.5, 16, 1.1, 0.3)
        .ink(trim, H.clean)
        .box(42, 1.1, s * 7.6, 0.45, 0.14, 8.1);
      b.ink(cream, H.clean).box(42, 0, s * 3.4, 0.7, 2.6, 0.7).loft([[0.6, 2.6], [0.6, 2.8], [0.05, 3.5]], SQ, 42, 0, s * 3.4); // prettier-ignore
    }
  });
  for (const [u, v] of [[38, -8.6], [38, 8.6], [29, -9.4], [29, 9.4]]) k.tree(...RO(u, v), 0.14, u > 30 ? 6.5 : 4.5); // prettier-ignore
}
const JAM = [
  // [centre x, y, length, width, bearing, eave, rise, number of roofs, roof colour, style]
  [-2168, -1724.3, 150.8, 16.6, 0.229, 6.5, 4, 1, 0x7a5a50, 'rv-brick'],
  [-2164.2, -1690.1, 51.2, 35.1, 0.223, 7, 3.2, 3, 0x8d948f, 'rv-ware'],
  [-2129.5, -1684.9, 33.3, 15.9, -1.343, 7, 3.4, 1, 0xa39a8a, 'rv-ware'],
  [-2112.3, -1680.1, 32.9, 18.2, -1.334, 7, 3.6, 1, 0xd8d4c6, 'rv-ware'],
  [-2219.9, -1702.6, 36.5, 24.7, -1.323, 7, 3.4, 2, 0x5a6a74, 'rv-ware'],
  [-2137.5, -1534.2, 51.4, 16.6, -1.306, 7, 4.2, 1, 0xa8503c, 'rv-brick'],
  [-2119.6, -1546, 32.2, 12, -1.313, 6, 3, 1, 0x9a4a3a, 'rv-brick'],
  [-2097.2, -1608.8, 52.8, 12.6, -1.324, 6, 3, 1, 0xb8b2a4, 'rv-brick'],
];
export function* hotels(k) {
  const H = k.H;
  k.tower(HILPOD, 0, 13.4, 'rv-podium', { roof: { surface: 'roof-deck', program: 'none' }, blind: [] });
  k.tower(HIL, 13.4, 111.5, 'rv-hilton', {
    up: true,
    smooth: 40,
    roof: { program: 'hotel', surface: 'roof-screed', parapet: 1.6 },
  });
  k.tower(DRUM, 13.4, 118, 'rv-drum', { smooth: 60, up: true, roof: { program: 'none', parapet: 0.8 } });
  k.poolDeck(-2084, -1749.5, 12.6, { L: 22, W: 10, a: 0.05 });
  k.garden(
    [
      [-2094, -1782],
      [-2068, -1780],
      [-2068, -1789],
      [-2110, -1795],
    ],
    12.7,
    { grass: 'rv-lawn', trees: 0.03, shrubs: 0.1 },
  );
  k.solid((b) => {
    // white bands round the drum and up the slab's round west end
    b.at(0, 0).ink(0xf0eadc, H.clean);
    for (let i = 0; i < 4; i++) ribbon(b, DRUM, 20 + i * 27, { out: 0.7, inn: 0.1, h: 1, closed: true });
    // the saucer: polished rim, slanting windows all round, a shallow dome
    b.at(-2096.4, -1764, 0, 119);
    b.ink(0xd9dcd9, H.clean).loft(
      [
        [7, -2],
        [7.6, 0.2],
        [17.4, 2.5],
        [18.2, 3.1],
        [18.1, 3.5],
      ],
      40,
    );
    b.ink(0xffd9a0, H.neon).loft(
      [
        [17.5, 3.45],
        [16.75, 5.9],
      ],
      40,
    );
    b.ink(0x24343a, H.mirror).loft(
      [
        [17.62, 3.4],
        [16.86, 5.95],
      ],
      40,
    );
    b.ink(0xe4e6e2, H.clean).loft(
      [
        [17.6, 5.9],
        [17.3, 6.5],
        [9, 8.3],
        [3.4, 8.9],
        [3.2, 11.4],
        [0.1, 11.6],
      ],
      40,
    );
    for (let i = 0; i < 40; i++) {
      const t = (i / 40) * 2 * PI;
      b.ink(0xe8eae6, H.steel).rod([17.75 * cos(t), 3.4, 17.75 * sin(t)], [16.95 * cos(t), 6, 16.95 * sin(t)], 0.09, 0.09, 4);
    }
    b.ink(0x5aa0ff, H.neon).loft(
      [
        [18.28, 3],
        [18.28, 3.25],
      ],
      40,
    );
    b.loft(
      [
        [7.9, -0.4],
        [7.9, 0],
      ],
      30,
    );
  });
  k.beacon(-2096.4, -1764, 130.8, { size: 0.8 });
  k.sign({ text: 'MILLENNIUM HILTON', wall: [[-2150, -1783.6], [-2110.4, -1777]], t: 0.5, h: 105.5, w: 33, high: 3.4, style: 'letters', color: 0xfff0d8, bright: 1.2, out: 0.3 }); // prettier-ignore
  k.sign({ text: 'MILLENNIUM HILTON', wall: [[-2113.9, -1756.1], [-2156, -1763.7]], t: 0.5, h: 105.5, w: 33, high: 3.4, style: 'letters', color: 0xfff0d8, bright: 1.2, out: 0.3 }); // prettier-ignore
  yield;
  for (const [x, y, L, W, a, e, r, n, roof, style] of JAM)
    shed(k, U.rect(x, y, L, W, a), e, r, { n, roof, style, vent: L > 100 });
  for (let i = 0; i < 12; i++) k.glow(-2100 - i * 12, -1704 - i * 2.8, 7, 0xffb768, 1.1);
  yield;
  // ---- the east bank ----
  k.tower(ROHPOD, 0, 13.4, 'rv-podium', { roof: { surface: 'roof-screed', program: 'none' } });
  k.tower(ROH, 13.4, 96, 'rv-cream', { up: true, roof: { program: 'hotel', parapet: 1.4 } });
  k.poolDeck(-1866, -1735, 12.7, { L: 26, W: 12, a: -1.36 });
  k.solid((b) => {
    b.at(0, 0).ink(0xe9dfc8, H.clean);
    ribbon(b, U.ccw(ROH), 95.4, { out: 1.6, inn: 0.1, h: 1.6, closed: true });
    b.ink(0xffc27a, H.neon);
    ribbon(b, U.ccw(ROH), 95, { out: 1.2, inn: -0.9, h: 0.2, closed: true });
  });
  // slim white piers at the corners of the river side, lit from top to bottom, and a lantern storey over the middle
  k.solid((b) => {
    for (const [x, y] of [ROH[0], ROH[1], ROH[6], ROH[7], ROH[8]]) {
      b.at(x, y, 0.8, 0).ink(0xefe8d8, H.clean).box(0, 13, 0, 1.7, 84.5, 1.7);
      b.ink(0xb89c70, H.neon);
      for (const [u, v] of [[0.88, 0], [-0.88, 0], [0, 0.88], [0, -0.88]]) b.box(u, 14, v, u ? 0.06 : 0.26, 82, u ? 0.26 : 0.06); // prettier-ignore
    }
  });
  k.tower(U.inset(U.ccw(ROH), 5), 96, 103.2, 'rv-lantern', {
    up: true,
    roof: { surface: 'roof-dark', program: 'none', parapet: 0.6 },
  });
  k.sign({ text: 'ROYAL ORCHID', wall: [[-1844.9, -1662], [-1874.9, -1693.1]], t: 0.5, h: 90, w: 30, high: 3.6, style: 'letters', color: 0xffe9c0, out: 0.8, bright: 1.2 }); // prettier-ignore
  k.style({ name: 'rv-rivercity', from: 'mall-panels', bay: 4.5, floor: 4.6, corner: 1, crown: 2.4, side: 0.6, sill: 0.5, head: 0.7, round: 1, recess: 0.4, mat: 'stone', wall: 0xa88a66, trim: 0xd8c49c, joint: [0.8, 0.4], shift: 0.5, slab: [0.4, 0.3], street: 'arcade', ground: 5, streetBay: 4.5, night: 'shop', room: 'shop', lit: 1.7, warm: 0.92 }); // prettier-ignore
  k.tower(RC, 0, 19.5, 'rv-rivercity', { roof: { program: 'mall', parapet: 1.5 } });
  k.skylight(U.rect(-1868, -1580, 34, 16, 0.2), 18.2, { H: 5 });
  // the art house shows moving pictures on its river front; an awning of light over the arcade, slim lit piers between the bays
  k.screen({ wall: [[-1922.9, -1552.2], [-1899.9, -1615.4]], t: 0.5, h: 6.6, w: 25, high: 8.6, power: 0.75, out: 1.4, seed: 0.37 }); // prettier-ignore
  k.solid((b) => {
    b.at(0, 0);
    const P = U.ccw(RC);
    b.ink(0xd8c49c, H.clean);
    ribbon(b, P, 5.1, { out: 2.6, inn: 0.1, h: 0.35, closed: true });
    ribbon(b, P, 19.3, { out: 1, inn: 0.4, h: 0.9, closed: true });
    b.ink(0xffc27a, H.neon);
    ribbon(b, P, 5, { out: 2.4, inn: -1.9, h: 0.1, closed: true });
    P.forEach((p, i) => {
      const q = P[(i + 1) % P.length],
        l = Math.hypot(q[0] - p[0], q[1] - p[1]),
        n = Math.floor(l / 9),
        a = Math.atan2(q[1] - p[1], q[0] - p[0]);
      for (let j = 0; j <= n && n; j++) {
        const t = j / n;
        b.at(p[0] + (q[0] - p[0]) * t, p[1] + (q[1] - p[1]) * t, a, 0)
          .ink(0xc8ab7c, H.clean)
          .box(0, 5.4, 0.3, 0.7, 13.8, 0.7);
      }
    });
  });
  k.sign({ text: 'RIVER CITY BANGKOK', wall: [[-1922.9, -1552.2], [-1899.9, -1615.4]], t: 0.5, h: 16.2, w: 34, high: 2.7, style: 'letters', color: 0xffdf9e, bright: 1.3, out: 1.3 }); // prettier-ignore
  yield;
  rosary(k);
  flood(k, HIL, 13.4, 50, { color: 0xffe0b4, power: 0.9, step: 6 });
  flood(k, ROH, 13.4, 50, { color: 0xffd9a0, power: 1, step: 6 });
  flood(k, RC, 0.4, 18, { color: 0xffc27a, power: 1.6, step: 4.5 });
  k.style({ name: 'rv-cat', from: 'office-bands', bay: 1.8, floor: 3.7, wall: 0xcabfa6, trim: 0xb9ab8c, glass: 0x2f4a52, slab: [0.5, 0.25], lit: 0.7, dirt: 0.3 }); // prettier-ignore
  k.tower(CATPOD, 0, 25.5, 'office-stone', { roof: { program: 'office' } });
  k.tower(CAT, 0, 131.5, 'rv-cat', { smooth: 30, roof: { program: 'office' } });
  k.tower(BANYAN, 0, 172, 'rv-condo', { smooth: 40, roof: { program: 'condo' } });
  k.tower(BAANC, 0, 98.5, 'condo-white', { roof: { program: 'condo' } });
  k.tower(C33, 0, 108.5, 'rv-condo', { roof: { program: 'condo' } });
}
