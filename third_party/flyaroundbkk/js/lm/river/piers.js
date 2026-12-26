// What floats at the quays: hotel pontoons with their little roofs and gangways, teak barges, white dinner boats strung with light.
import { thaiRoof } from '../../build.js';
import { cos, sin, PI, terrace } from './lib.js';
const WL = -1.6;
// [east, north, bearing of the quay (the bank lies to its right), length, roof colour, kind]
export const PIERS = {
  bend: [
    [-2048, -1764, -1.5, 24, 0xe4ddcc, 'flat'], // Hilton
    [-1935.8, -1606, 2.02, 30, 0x8a5a3a, 'gable'], // River City
    [-1903, -1734, 1.36, 24, 0xb4552e, 'thai'], // Royal Orchid
    [-2070, -1669, -1.317, 18, 0x4a6a5a, 'gable'], // the Jam Factory
  ],
  icon: [
    [-2027.5, -2004, -1.56, 56, 0xd8b26a, 'flat'], // ICONSIAM
    [-2025.5, -2062, -1.56, 26, 0xd8b26a, 'flat'],
    [-2036, -1902, -1.53, 22, 0xe8e6de, 'flat'],
  ],
  mid: [
    [-1851, -2299, 1.46, 26, 0xb4552e, 'thai'], // the Oriental
    [-2017, -2238, -1.52, 18, 0xb4552e, 'thai'], // its dance hall across the river
    [-2040, -2384, -1.5, 26, 0x2f6a5c, 'thai'], // The Peninsula
    [-1871, -2660.5, 1.3, 26, 0xa8502e, 'thai'], // Shangri-La
    [-2053.3, -2565.6, -1.79, 24, 0xe8e6de, 'flat'], // The River
    [-1842.5, -2368, 1.43, 18, 0x8a5a3a, 'gable'],
  ],
  south: [
    [-2267.5, -3568.4, 0.989, 26, 0x6a5238, 'gable'], // Capella and the Four Seasons
    [-2297.7, -3616.2, 0.98, 26, 0x6a5238, 'flat'],
    [-2392.2, -3705.3, 0.758, 24, 0xe8e6de, 'flat'], // Chatrium
  ],
  asia: [[-3096, -4384, 0.73, 40, 0x7a3a2c, 'gable']],
};
// lamp rows and tables along the banks: [line with the river on its right, height, options]
const TERRACES = {
  bend: [
    [[[-1891, -1703], [-1873, -1777]], 0.15, { tables: false }], // Royal Orchid
    [[[-1927, -1545], [-1902.5, -1637]], 0.15, { tables: false }], // River City
    [[[-2059.6, -1783], [-2068, -1729]], 0.15, { tables: false }], // Hilton
    [[[-2070, -1724], [-2088.5, -1660]], 0.15, { shade: 0x5f7d6a, seed: 4 }], // the Jam Factory's lawn
  ],
  mid: [
    [[[-1834.8, -2323], [-1831, -2349]], 0.15, { step: 6 }], // the Oriental
    [[[-2054, -2410], [-2052.8, -2352]], 0.3, { shade: 0xe6efe8, seed: 2 }], // The Peninsula
    [[[-1851, -2660], [-1870.5, -2727]], 0.15, { shade: 0xf4dcae, seed: 3 }], // Shangri-La
    [[[-2087.5, -2650], [-2064.5, -2545]], 0.15, { step: 9, seed: 5 }], // The River
  ],
  south: [
    [[[-2236.6, -3560.8], [-2261.6, -3597.8]], 0.2, { seed: 6 }], // Four Seasons
    [[[-2282.4, -3622.5], [-2309.5, -3652]], 0.2, { seed: 7 }],
    [[[-2317, -3665], [-2341, -3688]], 0.2, { shade: 0x4f7f9c, seed: 8 }], // Chatrium
  ],
}; // prettier-ignore
function pontoon(b, H, [x, y, a, L, color, kind]) {
  b.at(x, y, a, WL);
  b.ink(0x5b6468, H.steel)
    .box(0, -0.5, 0, L, 1.35, 7)
    .ink(0xe6e6e0, H.clean)
    .box(0, 0.62, 0, L + 0.1, 0.24, 7.1);
  b.ink(0x8f6e4c, H.deck).box(0, 0.86, 0, L - 0.3, 0.06, 6.8);
  // tyres over the side, bollards
  b.ink(0x1c1c1c, H.plain);
  for (let i = 0; i <= L / 3.2; i++) b.loft([[0.42, 0], [0.42, 0.24]], 7, -L / 2 + 1 + i * 3.2, 0.15, -3.86); // prettier-ignore
  // on the bank side a gangway climbs to the quay
  b.ink(0x9a9c98, H.metal);
  const g = L * 0.28;
  for (const s of [-1, 1]) (b.rod([g + s, 1.9, 3.2], [g + s, 3.1, 13], 0.05, 0.05, 4), b.rod([g + s, 0.95, 3.2], [g + s, 2, 13], 0.08, 0.08, 4)); // prettier-ignore
  b.ink(0x8f6e4c, H.deck).quad(b.P(g + 1, 0.95, 3.2), b.P(g - 1, 0.95, 3.2), b.P(g - 1, 2, 13), b.P(g + 1, 2, 13));
  // roof on posts, a line of warm light under its edge
  const l = L * 0.66,
    n = Math.max(3, Math.round(l / 4));
  b.ink(kind === 'flat' ? 0xe8e4d8 : 0x6a4630, H.clean);
  for (let i = 0; i <= n; i++)
    for (const s of [-1, 1]) b.rod([-l / 2 + (i * l) / n, 0.9, s * 2.5], [-l / 2 + (i * l) / n, 4.1, s * 2.5], 0.1, 0.1, 5);
  if (kind === 'thai') thaiRoof(b, l + 2.4, 6.4, 4, 3.4, { segs: 2, horn: 0.6 });
  else if (kind === 'gable') {
    b.ink(color, H.sheet);
    for (const s of [1, -1]) b.quad(b.P((-l / 2 - 1) * s, 3.9, 3.5 * s), b.P((l / 2 + 1) * s, 3.9, 3.5 * s), b.P((l / 2 + 1) * s, 5.8, 0), b.P((-l / 2 - 1) * s, 5.8, 0), null, [[0, 0], [l, 0], [l, 4], [0, 4]]); // prettier-ignore
  } else b.ink(color, H.clean).box(0, 4.1, 0, l + 2, 0.35, 6.6);
  b.ink(0xffc070, H.neon);
  for (const s of [-1, 1]) b.box(0, 3.86, s * 2.62, l + 0.6, 0.12, 0.1);
  b.ink(0x5a4434, H.clean);
  for (let i = 0; i < n; i++) b.box(-l / 2 + ((i + 0.5) * l) / n, 0.9, 1.2, 2.4, 0.45, 0.6);
}
const HULL = [[0.5, 0], [0.4, -0.2], [0.24, -0.4], [0, -0.5], [-0.36, -0.5], [-0.48, -0.42], [-0.5, 0], [-0.48, 0.42], [-0.36, 0.5], [0, 0.5], [0.24, 0.4], [0.4, 0.2]]; // prettier-ignore
const hull = (b, L, W, lo, hi, flare = 0.86) => {
  // a boat's outline swept from the waterline up to its sheer
  b.push().size(L, 1, W);
  b.loft([[flare, lo], [0.97, (lo + hi) / 2], [1, hi], [0.985, hi]], HULL); // prettier-ignore
  b.pop();
};
// a rice barge turned dining boat: teak hull, curved roof, lanterns
function barge(b, H, x, y, a) {
  b.at(x, y, a, WL).ink(0x6a3f22, H.clean);
  hull(b, 23, 5, -0.4, 1.7);
  b.ink(0x8f6e4c, H.deck).box(0, 1.25, 0, 17, 0.1, 4.2);
  b.ink(0x8a4a2a, H.clean);
  for (let i = 0; i < 8; i++)
    for (const s of [-1, 1]) b.rod([-7 + i * 2, 1.3, s * 1.9], [-7 + i * 2, 3.5, s * 1.9], 0.07, 0.07, 4);
  const arc = (t) => [2.35 * cos(t), 3.5 + 1.15 * sin(t)];
  for (let i = 0; i < 6; i++) {
    const [p, q] = [arc((i / 6) * PI), arc(((i + 1) / 6) * PI)];
    b.quad(b.P(-8.2, p[1], p[0]), b.P(8.2, p[1], p[0]), b.P(8.2, q[1], q[0]), b.P(-8.2, q[1], q[0]));
  }
  b.ink(0xffb45a, H.neon);
  for (const s of [-1, 1]) b.box(0, 3.35, s * 2.1, 15.6, 0.1, 0.08);
  for (let i = 0; i < 7; i++) b.loft([[0.05, 2.7], [0.2, 2.9], [0.05, 3.15]], 6, -6 + i * 2); // prettier-ignore
}
// three open decks of tables under strings of light
function cruiser(b, H, x, y, a, tint = 0xffc878) {
  b.at(x, y, a, WL).ink(0xf2f2ee, H.clean);
  hull(b, 44, 10, -0.5, 2.4, 0.9);
  for (const [y0, L, W, s] of [
    [2.3, 36, 9, -1.5],
    [5.3, 32, 8.6, -2],
    [8.3, 26, 8, -3],
  ]) {
    b.ink(0xf2f2ee, H.clean).box(s, y0, 0, L, 0.3, W);
    if (y0 < 8) {
      b.ink(0x28353c, H.mirror).box(s - 1, y0 + 0.3, 0, L - 5, 2.5, W - 2.2);
      // lit cabin windows between mullions
      b.ink(0x7a5a34, H.neon);
      for (let i = 0; i < 12; i++) if (i % 5 !== 3) b.box(s - 1 - (L - 5.2) / 2 + ((i + 0.5) * (L - 5.2)) / 12, y0 + 0.8, 0, (L - 5.2) / 12 - 0.35, 1.6, W - 2.1); // prettier-ignore
    }
    b.ink(0xe8e8e4, H.steel);
    for (let i = 0; i < 10; i++)
      for (const t of [-1, 1])
        b.box(s - L / 2 + 0.6 + (i * (L - 1.2)) / 9, y0 + 0.3, (t * (W - 0.3)) / 2, 0.12, y0 < 8 ? 2.8 : 1.1, 0.12);
    b.ink(tint, H.neon);
    for (const t of [-1, 1]) b.box(s, y0 - 0.06, t * (W / 2 + 0.05), L, 0.14, 0.06);
  }
  b.ink(0xf2f2ee, H.clean).box(-3, 11.6, 0, 15, 0.25, 7.4);
  for (let i = 0; i < 4; i++) for (const t of [-1, 1]) b.box(-9 + i * 4, 8.6, t * 3.4, 0.14, 3, 0.14);
  b.ink(tint, H.neon).box(-3, 11.5, 3.75, 15, 0.12, 0.06).box(-3, 11.5, -3.75, 15, 0.12, 0.06);
}
export function piers(name) {
  return (k) => {
    const H = k.H;
    k.solid((b) => PIERS[name].forEach((p) => pontoon(b, H, p)));
    for (const t of TERRACES[name] || []) terrace(k, ...t);
    for (const [x, y, a, L] of PIERS[name]) {
      for (let i = -1; i <= 1; i++)
        k.lamp(x + i * L * 0.3 * cos(a), y + i * L * 0.3 * sin(a), 2.1, { color: 0xffc27a, size: 0.3, power: 2 });
      k.glow(x, y, L * 0.4, 0xffb768, 1.6, WL + 1);
    }
    k.solid((b) => {
      const side = ([x, y, a], d, along = 0) => [x - d * sin(a) + along * cos(a), y + d * cos(a) + along * sin(a), a];
      const P = PIERS[name];
      if (name === 'bend') cruiser(b, H, ...side(P[1], 9.6, 4), 0x7fb4ff);
      if (name === 'icon') cruiser(b, H, ...side(P[1], 9.6, 8)); // clear of the doors and the fountain
      if (name === 'mid') (barge(b, H, ...side(P[0], 6.6)), barge(b, H, ...side(P[2], 6.6)), barge(b, H, ...side(P[3], 6.6, 3)));
      if (name === 'asia') cruiser(b, H, ...side(P[0], 9.6, -4), 0xff8a5a);
      if (name === 'south') barge(b, H, ...side(P[0], 6.6));
    });
  };
}
