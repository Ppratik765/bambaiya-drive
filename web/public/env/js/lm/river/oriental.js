// The hotel bank between the old Customs House and Taksin Bridge, and the towers that face it: Mandarin Oriental, East Asiatic, Shangri-La,
// The Peninsula, The River. Behind them the unfinished Sathorn Unique.
import { M, U, flood, frame, terrace, sheet, ribbon, masses, hip, tube, cos, sin, PI, min, max } from './lib.js';
import { cathedral, cathedralFar } from './cathedral.js';
import { yannawa, yannawaFar } from './yannawa.js';
import { thaiRoof } from '../../build.js';
const CUSTOMS = [[-1816.1, -2112.5], [-1814.9, -2122.4], [-1808, -2121.5], [-1804.7, -2146.4], [-1806.2, -2146.6], [-1804.4, -2160.7], [-1803, -2160.5], [-1799.9, -2183.9], [-1787.7, -2182.3], [-1790.8, -2158.4], [-1783.9, -2157.5], [-1785.4, -2146.6], [-1792.7, -2147.5], [-1796.4, -2119.6], [-1792.3, -2119.1], [-1793.6, -2109.6]]; // prettier-ignore
const WING = [[-1741.6, -2253.4], [-1817.1, -2264.4], [-1813.7, -2287.4], [-1738.2, -2276.4]]; // prettier-ignore
const VERANDAH = [[-1838.4, -2262.4], [-1835.3, -2286.4], [-1819, -2284.3], [-1822.4, -2257.5]]; // prettier-ignore
const EAC = [[-1758.2, -2349.1], [-1800.3, -2358.5], [-1798.9, -2364.9], [-1801.2, -2365.4], [-1799.1, -2374.4], [-1796.6, -2373.8], [-1794.8, -2381.5], [-1753, -2372.1]]; // prettier-ignore
const SHANG = [[-1806.8, -2531.1], [-1811.8, -2526.2], [-1815.6, -2527.6], [-1820, -2531.3], [-1822.6, -2534.8], [-1824.2, -2538.2], [-1825.5, -2544.3], [-1812.2, -2553.4], [-1804.1, -2561.1], [-1794.1, -2573.1], [-1788.8, -2582.7], [-1785.2, -2595.7], [-1771.8, -2591.9], [-1768, -2582.2], [-1760.4, -2573.6], [-1750.9, -2570.2], [-1751, -2555.5], [-1756.6, -2555.8], [-1768.9, -2553.2], [-1776.4, -2550.8], [-1786.7, -2546.4], [-1800.9, -2535.9]]; // prettier-ignore
const KRUNG = [[-1832.2, -2753.1], [-1828.3, -2736.4], [-1849.6, -2731.1], [-1854.4, -2749], [-1858.1, -2759.6], [-1861.3, -2767.1], [-1865.5, -2774.3], [-1873.2, -2783.3], [-1878.9, -2788.6], [-1886.2, -2793.7], [-1879.4, -2804.7], [-1868.1, -2796.1], [-1859.6, -2786.7], [-1853.8, -2779.1], [-1849.5, -2771.2], [-1838.8, -2773.6]]; // prettier-ignore
const KRUNG2 = [[-1807.8, -2736.3], [-1821.5, -2785.5], [-1805.7, -2789.8], [-1787.8, -2725.6], [-1810.9, -2719.5], [-1815, -2734.3]]; // prettier-ignore
const PEN = [[-2113.9, -2368.2], [-2120.9, -2374.7], [-2121.5, -2386.9], [-2114.9, -2393.2], [-2116.6, -2394.9], [-2116.5, -2400.7], [-2119.7, -2399.9], [-2125, -2404.3], [-2124.9, -2408], [-2119.1, -2414.5], [-2098.6, -2414.9], [-2098.8, -2405.6], [-2104.1, -2406], [-2100.2, -2402.3], [-2097.5, -2402.3], [-2095.1, -2399], [-2095.4, -2396.2], [-2099.6, -2391.9], [-2094.2, -2387.5], [-2094.2, -2376.9], [-2098.1, -2371.2], [-2094.6, -2368], [-2094.7, -2363.2], [-2105.2, -2354.9], [-2108.3, -2355.1], [-2116.2, -2361.9], [-2116, -2365.7]]; // prettier-ignore
const PENPOD = [[-2160, -2352], [-2128, -2350], [-2128, -2418], [-2198, -2414], [-2194, -2368], [-2160, -2369]]; // prettier-ignore
// The River: a row of upright white frames, each as wide as one flat, stepping up to the middle like organ pipes.
// [along, across, width, depth, height]
const RA = -0.182,
  PIPES = [
    [-42, 0, 15, 27, 206], [-27, 2, 17, 31, 236], [-9, 0, 19, 35, 265.6], [10, 2, 17, 31, 252], [26, 0, 15, 27, 222], // prettier-ignore
  ].map(([u, v, w, d, h]) => [frame(-2142.5, -2553, RA)(u, v), w, d, h, u]).concat(
    [[-30, 0, 18, 24, 128], [-11, -1.5, 20, 27, 149], [9, 0, 18, 24, 138], [26, -1, 15, 21, 118]].map(([u, v, w, d, h]) => [frame(-2150, -2608, RA)(u, v), w, d, h, u]), // prettier-ignore
  ),
  RIVPOD = [[-2203.3, -2577.4], [-2208.5, -2605.4], [-2200.2, -2618.3], [-2170.3, -2629.4], [-2130.6, -2632], [-2104.6, -2636.8], [-2080.7, -2547.5], [-2091, -2541], [-2191.9, -2523], [-2221.5, -2521.6], [-2241.1, -2518], [-2250.2, -2566.8]]; // prettier-ignore
const SAT = [[-2329.1, -2836.5], [-2341.5, -2833.7], [-2346, -2852.9], [-2349.8, -2852], [-2355.2, -2875.5], [-2352, -2876.2], [-2360.2, -2911.4], [-2346.6, -2914.5], [-2339.2, -2882.8], [-2332.4, -2878.7], [-2310.4, -2883.8], [-2305.4, -2862.2], [-2333.6, -2855.8]]; // prettier-ignore
const SUP = [[-2184.7, -2898.3], [-2189.3, -2903.6], [-2192.5, -2906.1], [-2191.8, -2917.4], [-2196.6, -2923.6], [-2193.7, -2927.5], [-2192.6, -2935.1], [-2186.3, -2936.5], [-2177.2, -2934.5], [-2173.8, -2926.6], [-2169.1, -2924.4], [-2168.7, -2916.3], [-2171.8, -2910.8], [-2172.5, -2905.8], [-2179.2, -2899.6]]; // prettier-ignore
const pipe = ([[x, y], w, d], g = 0) => U.rect(x, y, w - g, d - g, RA);
// ---- Sathorn Unique ----
const GA = -0.349,
  GX = -1655,
  GY = -3022.6,
  gh = frame(GX, GY, GA),
  GHOST = U.rect(GX, GY, 62, 31, GA),
  GPOD = [[-1680.1, -2995.1], [-1692.1, -3027.7], [-1630.1, -3050.3], [-1618, -3017.6]]; // prettier-ignore
const CROWNS = [[-2106.5, -2363.5], [-2107.5, -2381.5], [-2108.5, -2406.5]]; // prettier-ignore
export function orientalFar(b) {
  cathedralFar(b);
  yannawaFar(b);
  masses(b, [
    [CUSTOMS, 0, 14, 0xd9c594, M.rooms],
    [WING, 0, 53, 0xe6e2d8, M.rooms],
    [EAC, 0, 17, 0xe6dcc2, M.rooms],
    [SHANG, 0, 92, 0xdccfb0, M.rooms],
    [KRUNG, 0, 44, 0xdccfb0, M.rooms],
    [KRUNG2, 0, 52, 0xdccfb0, M.rooms],
    [PENPOD, 0, 15, 0xd9ccae, M.rooms],
    [PEN, 0, 141, 0xd6caae, M.rooms],
    [U.inset(U.ccw(PEN), 2.6), 141, 147, 0x4f8a80, M.glass],
    [RIVPOD, 0, 21, 0xdedad0, M.rooms],
    ...PIPES.map((p) => [pipe(p), 21, p[3] - 1, 0xc9cccb, M.rooms]),
    [SAT, 0, 139, 0xd9d3c4, M.rooms],
    [SUP, 0, 117, 0xcdb99a, M.rooms],
    [GPOD, 0, 34, 0x8f887c, M.leaf],
    [U.inset(U.ccw(GHOST), 1.5), 34, 158, 0x3d3934, M.leaf],
    [U.rect(GX, GY, 44, 22, GA), 158, 176, 0x7c756a, M.leaf],
  ]);
  // the unfinished tower stays dark at night: bare slabs, every other one drawn
  b.at(0, 0).ink(0x9a9284, M.leaf);
  for (let y = 36; y < 158; y += 6.9) sheet(b, U.ccw(GHOST), y, y + 2.6, true);
  b.at(GX, GY, GA, 176).ink(0x7c756a, M.leaf);
  b.loft([[8.4, 0], [8.4, 3], [7.6, 6.5], [5, 9.4], [0.2, 10.6]], 12); // prettier-ignore
  // round corner balconies in outline
  for (const [u, v] of [[31, 15.5], [-31, 15.5], [-31, -15.5], [31, -15.5], [0, 15.5], [0, -15.5]]) b.at(...gh(u, v), 0, 0).ink(0x7d766a, M.leaf).loft([[4.2, 34], [4.2, 157]], 10); // prettier-ignore
  // lit lines that carry the towers' shapes after dark
  b.at(0, 0);
  for (const [P, y, c, h] of [
    [PEN, 139.6, 0xbfe6d8, 1.1],
    [SHANG, 88, 0xf4dca8, 4],
    [KRUNG2, 50.6, 0xf4dca8, 1],
    [WING, 52, 0xf4e4c0, 1],
    [KRUNG, 42.6, 0xf4dca8, 1],
  ]) {
    // prettier-ignore
    b.ink(c, M.lamp);
    ribbon(b, U.ccw(P), y, { out: 0.1, inn: 0.4, h, closed: true });
  }
  for (const [x, y] of CROWNS) b.at(x, y, 0, 146.5).ink(0x8fd6c2, M.lamp).loft([[5, 0], [5, 4]], 8).ink(0x4f8276, M.metal).loft([[5.8, 4], [2.6, 7.4], [0.1, 9]], 8); // prettier-ignore
  for (const [[x, y], w, d, h] of PIPES) {
    b.at(x, y, RA).ink(0xefede6, M.white);
    for (const s of [-1, 1]) for (const t of [-1, 1]) b.box((s * w) / 2, 21, (t * (d - 1.6)) / 2, 0.9, h - 21.4, 3);
    b.box(0, h - 1.4, 0, w, 1, d + 1.2);
  }
}
function* ghost(k) {
  const H = k.H,
    dark = { night: 'dark', room: 'none', lit: 0 };
  k.style({ name: 'rv-ghost', from: 'carpark', bay: 5.2, floor: 3.55, corner: 0.5, crown: 0.4, side: 0.32, sill: 0.12, head: 0.3, recess: 1.1, wall: 0xa59d8e, trim: 0x8f8778, glass: 0x0a0b0b, slab: [0.34, 0.5], street: 'none', dirt: 1, panes: [1, 1], ...dark }); // prettier-ignore
  k.style({ name: 'rv-ghost-pod', from: 'rv-ghost', bay: 8, floor: 3.4, sill: 0.9, side: 0.4, dirt: 1 });
  k.tower(GPOD, 0, 34, 'rv-ghost-pod', { roof: { surface: 'roof-screed', program: 'none', parapet: 1 } });
  k.tower(GHOST, 34, 158, 'rv-ghost', { up: true, roof: { surface: 'roof-screed', program: 'none', parapet: 1 } });
  yield;
  // four stacks of round balconies at the corners, a fifth and sixth at the middle of the long sides
  const con = 0xa79f90,
    dk = 0x6f6a60;
  for (const [u, v, a0, a1, r] of [
    [31, 15.5, -PI * 0.5, PI, 4.6],
    [-31, 15.5, 0, PI * 1.5, 4.6],
    [-31, -15.5, PI * 0.5, PI * 2, 4.6],
    [31, -15.5, PI, PI * 2.5, 4.6],
    [0, 15.5, 0, PI, 5.4],
    [0, -15.5, PI, PI * 2, 5.4],
  ]) {
    k.solid((b) => {
      b.at(0, 0);
      const [cx, cy] = gh(u, v),
        n = 9,
        arc = Array.from({ length: n + 1 }, (_, i) => {
          const t = a0 + ((a1 - a0) * i) / n + GA;
          return [cx + r * cos(t), cy + r * sin(t)];
        });
      for (let i = 0; i < 35; i++) {
        const y = 34 + i * 3.543;
        b.ink(con, H.concrete);
        ribbon(b, arc, y - 0.1, { out: 0.12, inn: 1.6, h: 0.34 });
        // some storeys never got their railings
        if ((i * 7 + round(u)) % 5) (b.ink(dk, H.concrete), ribbon(b, arc, y + 0.24, { out: 0.02, inn: 0.12, h: 0.8 }));
      }
      b.ink(con, H.concrete);
      for (const i of [1, 4, 5, 8])
        tube(
          b,
          [
            [...arc[i], 34],
            [...arc[i], 158],
          ],
          0.28,
          5,
        );
    });
    yield;
  }
  k.solid((b) => {
    // the crown: a temple front in the sky, two storeys of columns under a half-built dome
    b.at(GX, GY, GA, 158);
    b.ink(0x9d9586, H.concrete).box(0, 0, 0, 38, 17, 17).box(0, 16.6, 0, 47, 1.6, 25).box(0, 0, 0, 50, 0.9, 28);
    for (const s of [-1, 1]) {
      for (let i = 0; i < 9; i++) b.loft([[0.95, 0.9], [0.8, 1.6], [0.72, 15], [1, 16.6]], 8, -21.6 + i * 5.4, 0, s * 11); // prettier-ignore
      for (let i = 0; i < 4; i++) b.loft([[0.95, 0.9], [0.8, 1.6], [0.72, 15], [1, 16.6]], 8, s * 21.6, 0, -8 + i * 5.33); // prettier-ignore
      b.ink(0x9d9586, H.concrete);
      b.tri(b.P(-12, 18.2, s * 12.4), b.P(12, 18.2, s * 12.4), b.P(0, 23.6, s * 12.4));
    }
    b.ink(0x8f8778, H.concrete).loft(
      [
        [8.6, 18.2],
        [8.6, 21.4],
        [9.2, 21.6],
        [9.2, 22.4],
      ],
      16,
    );
    for (let i = 0; i < 16; i++) {
      const t = (i / 16) * 2 * PI,
        P = Array.from({ length: 6 }, (_, j) => [8.4 * cos((j / 5) * 1.35) * cos(t), 22.4 + 8.4 * sin((j / 5) * 1.35), 8.4 * cos((j / 5) * 1.35) * sin(t)]); // prettier-ignore
      for (let j = 1; j < 6; j++) b.rod(P[j - 1], P[j], 0.22, 0.22, 4);
    }
    b.loft(
      [
        [7.9, 22.4],
        [6.4, 27],
        [3.2, 30],
        [0.1, 30.6],
      ],
      16,
    );
  });
  for (const [u, v] of [[24, 12], [-24, -12]]) k.beacon(...gh(u, v), 177, { size: 0.8 }); // prettier-ignore
  k.mast(...gh(8, 0), 186, 12);
}
const round = Math.round;
export function* oriental(k) {
  const H = k.H;
  cathedral(k);
  yield;
  yannawa(k);
  yield;
  // ---- the old Customs House: three storeys of faded cream plaster, a clock in the pediment towards the river ----
  k.style({ name: 'rv-customs', from: 'rv-colonial', wall: 0xdcc58e, trim: 0xefe3c0, dirt: 0.95, lit: 0.12, bay: 3.6, floor: 4.6 }); // prettier-ignore
  k.tower(CUSTOMS, 0, 14.4, 'rv-customs', { roof: false });
  k.solid((b) => {
    b.at(0, 0);
    const tile = 0xb06a44,
      A = -1.44;
    hip(b, -1799, -2146, A, 74, 13, 14.2, 4.6, tile, H.tile);
    for (const [x, y] of [[-1804.8, -2116], [-1794.8, -2153]]) hip(b, x, y, A + PI / 2, 22, 13, 14.2, 4.8, tile, H.tile); // prettier-ignore
    b.at(-1805.6, -2147, A - PI / 2, 14).ink(0xe6d3a0, H.limelit); // x towards the river
    b.box(0, -14, 0, 3, 16.2, 13);
    b.tri(b.P(1.55, 2.2, 7), b.P(1.55, 2.2, -7), b.P(1.55, 6.2, 0));
    b.quad(b.P(1.6, 2.2, 7), b.P(1.6, 6.2, 0), b.P(-6, 6.2, 0), b.P(-6, 2.2, 7));
    b.quad(b.P(1.6, 6.2, 0), b.P(1.6, 2.2, -7), b.P(-6, 2.2, -7), b.P(-6, 6.2, 0));
    b.ink(0xf4efe0, H.neon).loft([[1.1, 0], [1.1, 0.01]], 20); // prettier-ignore
    b.push().move(1.62, 3.7, 0).ink(0xf2ecd8, H.clean);
    for (let i = 0; i < 20; i++) {
      const [t, u] = [(i / 20) * 2 * PI, ((i + 1) / 20) * 2 * PI];
      b.tri(b.P(0, 0, 0), b.P(0, 1.2 * sin(t), -1.2 * cos(t)), b.P(0, 1.2 * sin(u), -1.2 * cos(u)));
    }
    b.ink(0x2a2620, H.steel)
      .rod([0.05, 0, 0], [0.05, 0.9, 0.2], 0.05, 0.05, 4)
      .rod([0.05, 0, 0], [0.05, 0.2, -0.6], 0.06, 0.06, 4);
    b.pop();
  });
  yield;
  // ---- Mandarin Oriental ----
  k.style({ name: 'rv-oriental', from: 'rv-white', bay: 4.2, floor: 3.25, wall: 0xece8dc, trim: 0xf4f0e4, balcony: 1.4, slab: [0.5, 1.5], rail: 'solid', railH: 0.7, lit: 1.15, warm: 0.97 }); // prettier-ignore
  k.tower(WING, 0, 53.6, 'rv-oriental', { roof: { program: 'hotel', parapet: 1.6 } });
  k.sign({ text: 'THE ORIENTAL', wall: [WING[1], WING[2]], t: 0.5, h: 48.6, w: 20, high: 2.8, style: 'letters', color: 0xffe0a6, bright: 1.6, out: 1.7 }); // prettier-ignore
  k.tower(VERANDAH, 0, 7.4, 'rv-colonial', { roof: { surface: 'roof-white', program: 'none', parapet: 0.8 } });
  k.tower(U.rect(-1831, -2308.6, 25.2, 10.7, -1.506), 0, 6.2, 'rv-colonial', { roof: { surface: 'roof-white', program: 'none', parapet: 0.8 } }); // prettier-ignore
  k.garden([[-1817, -2292], [-1770, -2285], [-1768, -2302], [-1788, -2312], [-1822, -2318]], 0.25, { grass: 'rv-lawn', trees: 0.02, shrubs: 0.12, tall: [6, 12] }); // prettier-ignore
  k.poolDeck(-1800, -2325, 0.2, { L: 26, W: 13, a: -1.42 });
  // the ballroom behind the pool
  k.tower([[-1793, -2348], [-1764, -2343], [-1768, -2315], [-1797, -2319]], 0, 9.4, 'rv-colonial', { roof: false }); // prettier-ignore
  k.solid((b) => (b.at(0, 0), hip(b, -1780.5, -2331.2, 0.15, 29.5, 29, 9.2, 5.5, 0x8a4a36, H.tile, 1)));
  // the Authors' Wing: the first hotel of 1876, white timber and green shutters under a low tiled roof
  k.style({ name: 'rv-authors', from: 'rv-colonial', wall: 0xf2efe4, trim: 0x5d7a62, glass: 0x2e4034, bay: 3, floor: 4.6 });
  k.tower(U.rect(-1757.5, -2296, 24, 14, 0.144), 0, 9.6, 'rv-authors', { roof: false });
  k.solid((b) => (b.at(0, 0), hip(b, -1757.5, -2296, 0.144, 24, 14, 9.4, 4, 0x8a4a36, H.tile, 1.1)));
  // ---- East Asiatic Company: a Venetian front on the river, 1901 ----
  k.style({ name: 'rv-eac', from: 'rv-colonial', wall: 0xeee3c8, trim: 0xfaf4e2, bay: 4, floor: 5, glass: 0x33302a, lit: 0.8 });
  k.tower(EAC, 0, 16.6, 'rv-eac', { roof: { surface: 'roof-screed', program: 'none', parapet: 1.2 } });
  k.solid((b) => {
    b.at(-1800.4, -2370, 0.222 + PI, 0).ink(0xf3ead2, H.limelit);
    b.box(0, 0, 0, 2.4, 20, 9).box(0, 19.8, 0, 3.2, 0.7, 10);
    b.tri(b.P(1.3, 20.5, 5), b.P(1.3, 20.5, -5), b.P(1.3, 24.2, 0));
    b.tri(b.P(-1.1, 20.5, -5), b.P(-1.1, 20.5, 5), b.P(-1.1, 24.2, 0));
    b.quad(b.P(1.3, 20.5, 5), b.P(1.3, 24.2, 0), b.P(-1.1, 24.2, 0), b.P(-1.1, 20.5, 5));
    b.quad(b.P(1.3, 24.2, 0), b.P(1.3, 20.5, -5), b.P(-1.1, 20.5, -5), b.P(-1.1, 24.2, 0));
    for (const s of [-1, 1]) {
      b.box(0, 0, s * 10.6, 2.6, 18.6, 2.6).loft([[1.5, 18.6], [1.5, 21], [1.7, 21.1], [1.5, 22.4], [0.8, 23.6], [0.1, 25]], 8, 0, 0, s * 10.6); // prettier-ignore
      for (const y of [1.4, 7, 12.4]) for (let i = 0; i < 3; i++) b.loft([[0.24, 0], [0.18, 3.6], [0.28, 3.9]], 6, 1.5, y, s * (1.6 + i * 1.3)); // prettier-ignore
    }
    b.ink(0xffc06a, H.neon).box(1.35, 21.6, 0, 0.06, 1.2, 1.2);
  });
  yield;
  // ---- Shangri-La: two cream towers with rounded bays ----
  k.style({ name: 'rv-shangri', from: 'rv-cream', bay: 3.9, floor: 3.45, wall: 0xe4d8ba, trim: 0xb7a271, slab: [0.4, 0.5], balcony: 0, rail: 'none', side: 0.5, sill: 0.7, lit: 1.05 }); // prettier-ignore
  k.style({ name: 'rv-shangri-t', from: 'rv-shangri', balcony: 1.6, slab: [0.4, 1.7], rail: 'solid', side: 0.3, sill: 0.1 });
  k.tower(SHANG, 0, 88, 'rv-shangri', { smooth: 50, roof: { program: 'hotel', parapet: 1.4 } });
  k.tower(U.inset(U.ccw(SHANG), 1.8), 88, 93, 'rv-lantern', { smooth: 50, up: true, roof: { program: 'none' } });
  // the Krungthep Wing steps down to the river in terraces
  const KU = U.ccw(KRUNG);
  [[KRUNG, 0, 30], [U.inset(KU, 1.6), 30, 37], [U.inset(KU, 3.2), 37, 44]].forEach(([P, a, c]) => k.tower(P, a, c, 'rv-shangri-t', { smooth: 50, up: a > 0, roof: { surface: 'roof-deck', program: 'none' } })); // prettier-ignore
  k.tower(KRUNG2, 0, 52, 'rv-shangri-t', { roof: { program: 'hotel' } });
  k.solid((b) => {
    b.at(0, 0);
    for (const [P, y, o] of [
      [SHANG, 87.4, 1.3],
      [KRUNG, 29.6, 0.8],
      [KRUNG2, 51.4, 1],
    ]) {
      // prettier-ignore
      b.ink(0xf0e6cc, H.clean);
      ribbon(b, U.ccw(P), y, { out: o, inn: 0.1, h: 1.3, closed: true });
      b.ink(0xffbe70, H.neon);
      ribbon(b, U.ccw(P), y - 0.3, { out: o - 0.2, inn: 0.4 - o, h: 0.18, closed: true });
    }
  });
  k.sign({ text: 'SHANGRI-LA', wall: [SHANG[7], SHANG[9]], t: 0.4, h: 82, w: 17, high: 2.9, style: 'letters', color: 0xffe2a8, bright: 1.6, out: 0.9 }); // prettier-ignore
  k.fence(
    [
      [-1862.6, -2636],
      [-1853.6, -2652],
    ],
    0.25,
    { glass: true },
  );
  k.garden([[-1864, -2640], [-1826, -2632], [-1830, -2712], [-1848, -2716]], 0.25, { grass: 'rv-lawn', trees: 0.022, shrubs: 0.09, tall: [6, 12] }); // prettier-ignore
  k.poolDeck(-1836, -2612, 0.2, { L: 34, W: 16, a: 1.3 });
  k.poolDeck(-1845, -2676, 0.3, { L: 26, W: 12, a: 1.4, seed: 0.2 });
  yield;
  // floodlights
  flood(k, CUSTOMS, 0.3, 15, { color: 0xffcf8c, power: 1.1, step: 5 });
  flood(k, WING, 3, 46, { color: 0xffecd0, power: 0.9, step: 6 });
  flood(k, EAC, 0.4, 17, { color: 0xffd9a4, power: 1.5, step: 4 });
  flood(k, SHANG, 6, 60, { color: 0xffd49a, power: 1, step: 6 }, 5);
  flood(k, KRUNG, 3, 36, { color: 0xffd49a, power: 1, step: 5 }, 5);
  yield* west(k);
  yield* ghost(k);
}
function* west(k) {
  const H = k.H;
  // ---- The Peninsula ----
  k.tower(PENPOD, 0, 15, 'rv-podium', { roof: { surface: 'roof-deck', program: 'hotel' } });
  k.tower(PEN, 0, 141, 'rv-peninsula', { smooth: 34, roof: { program: 'none', parapet: 1.4 } });
  const P1 = U.inset(U.ccw(PEN), 2.2);
  k.tower(P1, 141, 147.5, 'rv-pen-crown', { smooth: 34, up: true, roof: { program: 'none', surface: 'roof-dark', parapet: 0.6 } }); // prettier-ignore
  k.solid((b) => {
    b.at(0, 0).ink(0xefe4c8, H.clean);
    for (const y of [22, 126, 140]) ribbon(b, U.ccw(PEN), y, { out: 1.1, inn: 0.1, h: 1.1, closed: true });
    ribbon(b, P1, 147, { out: 1, inn: 0.4, h: 0.8, closed: true });
    b.ink(0x7fe8cc, H.neon);
    for (const y of [139.7, 146.7]) ribbon(b, y > 140 ? P1 : U.ccw(PEN), y, { out: 0.8, inn: -0.5, h: 0.2, closed: true });
    // stepped pavilions with pyramid roofs over the three bays of the W
    for (const [x, y] of CROWNS) {
      b.at(x, y, 0, 147);
      b.ink(0x9fe6d2, H.neon).loft([[5.05, 0.6], [5.05, 4]], 8); // prettier-ignore
      b.ink(0x3f6c66, H.mirror).loft(
        [
          [5, 0.6],
          [5, 4.2],
        ],
        8,
      );
      b.ink(0xe6dabc, H.clean).loft([[5.2, 0], [5.2, 0.7]], 8).loft([[5.9, 4], [5.9, 4.6]], 8); // prettier-ignore
      b.ink(0x4f8276, H.clean).loft(
        [
          [5.7, 4.6],
          [2.6, 7.4],
          [0.12, 9],
        ],
        8,
      );
      b.ink(0xd0b070, H.gilt).rod([0, 8.8, 0], [0, 12, 0], 0.09, 0.03, 5);
    }
  });
  k.beacon(-2107.5, -2381.5, 159);
  flood(k, PEN, 8, 46, { color: 0xffdcae, power: 1.2, step: 4 }, 2);
  flood(k, PEN, 112, 30, { color: 0xb8f0dc, power: 0.9, step: 4 }, 2);
  k.sign({ text: 'THE PENINSULA', wall: [[-2094.2, -2387.5], [-2094.2, -2376.9]], t: 0.5, h: 142.2, w: 26, high: 3, style: 'letters', color: 0xffe6b8, bright: 1.7, out: 1.6 }); // prettier-ignore
  // river terrace: lawns, banyans, a pool in three steps
  k.garden(
    [
      [-2092, -2350],
      [-2056, -2352],
      [-2052, -2420],
      [-2090, -2422],
    ],
    0.3,
    { grass: 'rv-lawn', trees: 0.02, shrubs: 0.07, tall: [6, 13] },
  );
  for (let i = 0; i < 3; i++) k.poolDeck(-2072 - i * 27, -2434, 0.4 + i * 0.9, { L: 25, W: 13, a: 0.03, seed: 0.3 + i * 0.2 });
  yield;
  // ---- the Thai dance hall of the Oriental, across the water ----
  k.solid((b) => {
    b.at(-2055, -2237, 0.03);
    b.ink(0xe9e2d0, H.limelit).box(0, 0, 0, 40, 1, 15).box(0, 1, 0, 32, 4.6, 9);
    b.ink(0x6a2418, H.clean);
    for (let i = 0; i < 9; i++) for (const s of [-1, 1]) b.box(-18 + i * 4.5, 1, s * 6.6, 0.5, 4.6, 0.5);
    b.ink(0xffb85c, H.neon);
    for (let i = 0; i < 8; i++) for (const s of [-1, 1]) b.box(-15.75 + i * 4.5, 1.4, s * 4.56, 2.2, 3.2, 0.08);
    thaiRoof(b, 42, 16, 5.4, 9, { segs: 3 });
  });
  // ---- The River ----
  k.tower(RIVPOD, 0, 21, 'rv-podium', { roof: { surface: 'roof-deck', program: 'none' } });
  k.garden(U.inset(U.ccw(RIVPOD), 3), 20.3, { grass: 'rv-lawn', trees: 0.006, shrubs: 0.03 });
  k.poolDeck(-2110, -2585, 20.4, { L: 40, W: 12, a: RA });
  for (const p of PIPES) {
    const [[x, y], w, d, h, u] = p;
    k.tower(pipe(p, 0.9), 21, h - 5, 'rv-river', { up: true, roof: { program: h > 200 ? 'none' : 'condo', surface: 'roof-screed', parapet: 1 } }); // prettier-ignore
    // white frames: a pier at each corner that runs past the roof, joined over it
    k.solid((b) => {
      b.at(x, y, RA);
      for (const s of [-1, 1])
        for (const t of [-1, 1]) {
          b.ink(0xf4f2ec, H.clean).box((s * w) / 2, 21, (t * (d - 1.6)) / 2, 1, h - 21, 3.2);
          b.ink(0xb09468, H.neon).box((s * w) / 2, 24, t * (d / 2 + 0.86), 0.2, h - 24, 0.1);
          if (s * u > 20) b.box(s * (w / 2 + 0.56), 24, t * (d / 2 - 0.2), 0.1, h - 24, 0.2);
        }
      b.ink(0xf4f2ec, H.clean).box(0, h - 1.2, 0, w + 0.75, 1.2, d + 1.6);
      b.ink(0xffdca8, H.neon).box(0, h - 1.3, 0, w - 1, 0.1, d);
      // sky gardens cut through at two heights
      for (const y0 of [96, 158]) if (y0 < h - 30) b.ink(0xf4f2ec, H.clean).box(0, y0, 0, w, 0.9, d + 1.8).ink(0x9fe0b0, H.neon).box(0, y0 - 0.2, 0, w - 1, 0.2, d + 0.4); // prettier-ignore
    });
    if (h > 200) k.beacon(x, y, h, { size: 0.8 });
    yield;
  }
  k.style({
    name: 'rv-supakarn',
    from: 'condo-brown',
    wall: 0xcbb592,
    trim: 0x8b7350,
    lit: 0.75,
    relief: { ac: 0.12, laundry: 0.04, plants: 0.2 },
  });
  k.tower(SUP, 0, 117.6, 'rv-supakarn', { smooth: 30, roof: { program: 'condo' } });
  k.tower(SAT, 0, 139.6, 'rv-condo', { roof: { program: 'condo' } });
}
