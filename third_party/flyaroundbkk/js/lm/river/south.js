// Downstream of Taksin Bridge: Saichol Mansion, Capella and the Four Seasons, the 300 m Four Seasons Private Residences, Chatrium,
// the Menam hotel and the Menam Residences.
import { M, U, flood, frame, ribbon, masses, cos, sin, PI } from './lib.js';
const CAPELLA = [[-2166.4, -3518], [-2170.9, -3527.4], [-2117.8, -3552], [-2102.9, -3520.1], [-2095, -3523.8], [-2081.9, -3496], [-2088.4, -3493], [-2069.5, -3452.8], [-2068.9, -3443.3], [-2101.6, -3428.1], [-2105.2, -3435.6], [-2115, -3431.1], [-2119.4, -3440.5], [-2093.9, -3452.4], [-2132.1, -3533.9]]; // prettier-ignore
const FA = -0.45, // the Four Seasons stands end-on to a river that runs from north-east to south-west
  fsp = frame(-2152.5, -3569, FA),
  // two tall slabs that slide past each other, each cut by sky terraces: [u, v, length, width, y0, y1]
  FSPR = [[-14, 6.8, 52, 14, 0, 299], [15, -6.8, 48, 14, 0, 276]].map(([u, v, L, W, a, b]) => [U.rect(...fsp(u, v), L, W, FA), a, b]); // prettier-ignore
const FSPOD = [[-2183.5, -3532.2], [-2200.7, -3567.6], [-2121.6, -3605.8], [-2104.3, -3570.4]]; // prettier-ignore
// Four Seasons hotel: courts and wings that step up away from the river: [outline, height]
const FS = [
  [[[-2079.2, -3617.9], [-2012.3, -3648.3], [-2050.8, -3728.8], [-2116.9, -3697], [-2109, -3680.1], [-2060, -3703], [-2036, -3657], [-2086, -3633]], 17], // prettier-ignore
  [
    [
      [-2118.8, -3614.9],
      [-2216, -3568.9],
      [-2226.1, -3590],
      [-2129, -3636],
    ],
    46,
  ],
  [[[-2129, -3636], [-2226.1, -3590], [-2233, -3604], [-2153.6, -3640], [-2162.5, -3658.9], [-2145.8, -3669.6]], 32], // prettier-ignore
  [[[-2168.8, -3674], [-2172, -3680.8], [-2215.4, -3660.7], [-2201.6, -3631.1], [-2215.2, -3624.8], [-2232.9, -3629.3], [-2246.7, -3658.7], [-2292.5, -3638.1], [-2301.5, -3653], [-2163, -3707.3], [-2129.7, -3714.4], [-2122.1, -3696.9]], 17], // prettier-ignore
];
const CHAT = [[-2346.1, -3701.2], [-2339.6, -3715], [-2137.8, -3779.2], [-2124.8, -3742.4], [-2314.9, -3681.8], [-2333.9, -3680.6], [-2345.6, -3694.2]]; // prettier-ignore
const CA = -0.31,
  ch = frame(-2232, -3729, CA),
  // three towers on the long podium; the one nearest the river is the tallest
  CHT = [[-62, 0, 42, 25, 128], [-4, 0, 42, 25, 119], [54, 0, 42, 25, 112]].map(([u, v, L, W, h]) => [U.box(U.rect(...ch(u, v), L, W, CA)), U.rect(...ch(u, v), L, W, CA), h]); // prettier-ignore
const MENAM = [[-2692, -4228.6], [-2668.1, -4244.6], [-2651.9, -4255.2], [-2623.5, -4224.9], [-2619.9, -4227.7], [-2610.7, -4217], [-2646.4, -4189.4], [-2652.8, -4192.3], [-2651.6, -4206.5], [-2652.7, -4209.6], [-2669.1, -4224.7], [-2685.7, -4219.8]]; // prettier-ignore
const MENAMT = U.rect(-2648, -4220, 48, 27, 0.73);
const RAMADA = [[-2699.2, -4091], [-2714.2, -4106.1], [-2676.7, -4140.4], [-2614.5, -4073.5], [-2652, -4039.1], [-2664.8, -4053.4], [-2642.8, -4073.7], [-2677.1, -4110.2]]; // prettier-ignore
const SAI = [[-2460.6, -3200.5], [-2468, -3191.5], [-2481.9, -3189.6], [-2500.2, -3190], [-2514.4, -3196.8], [-2506.9, -3206.9], [-2493.9, -3211.1], [-2472.4, -3204.9], [-2464.6, -3207.1], [-2470, -3215], [-2405, -3259], [-2397.2, -3268.3], [-2390.5, -3280.4], [-2383.6, -3286.9], [-2376.6, -3282.2], [-2376.8, -3261], [-2380.8, -3243.5], [-2390.6, -3236], [-2394.8, -3239.1]]; // prettier-ignore
export function southFar(b) {
  masses(b, [
    [CAPELLA, 0, 28, 0xcdc2ac, M.rooms],
    [FSPOD, 0, 16, 0xbcae94, M.rooms],
    ...FSPR.map(([P, y0, y1]) => [P, 16 + y0, y1, 0xa99f8a, M.rooms]),
    ...FS.map(([P, h]) => [P, 0, h, 0xc9bda6, M.rooms]),
    [CHAT, 0, 24, 0xd9d4c6, M.rooms],
    ...CHT.map(([, P, h]) => [P, 24, h, 0xd9d3c3, M.rooms]),
    [MENAM, 0, 26, 0xd2c8b4, M.rooms],
    [MENAMT, 26, 182, 0xcfc6b4, M.rooms],
    [RAMADA, 0, 56, 0xe0dccf, M.rooms],
    [SAI, 0, 128, 0xc9b79c, M.rooms],
  ]);
  b.at(0, 0).ink(0xf0d090, M.lamp);
  for (const [P, , y1] of FSPR) ribbon(b, U.ccw(P), y1 - 1.5, { out: 0.2, inn: 0.2, h: 1.2, closed: true });
}
export function* south(k) {
  const H = k.H;
  // ---- Capella: low, bronze and glass, open to the water ----
  k.style({ name: 'rv-capella', from: 'hotel-glass', bay: 4.2, floor: 4, wall: 0x7a6244, trim: 0xcbb288, glass: 0x33403e, slab: [0.5, 1.6], balcony: 1.5, rail: 'glass', mat: 'metal', fins: [1, 0.2, 0.4], lit: 1.2, warm: 0.96, street: 'lobby', ground: 5 }); // prettier-ignore
  k.tower(CAPELLA, 0, 28.5, 'rv-capella', { roof: { surface: 'roof-deck', program: 'hotel' } });
  k.garden(
    [
      [-2145.5, -3424],
      [-2136, -3428],
      [-2164, -3488],
      [-2134, -3518],
      [-2172, -3512],
      [-2196, -3520],
      [-2199.5, -3512],
    ],
    0.3,
    { grass: 'rv-lawn', trees: 0.018, shrubs: 0.06, tall: [6, 12] },
  );
  k.tower(U.rect(-2146, -3458, 66, 13, 1.13), 0, 8.4, 'rv-capella', { roof: { surface: 'roof-deck', program: 'none' } }); // prettier-ignore
  k.poolDeck(-2119, -3486, 0.4, { L: 44, W: 14, a: 1.13 });
  yield;
  // ---- Four Seasons Private Residences, 73 storeys: two slabs past each other, dark notches every fifteen floors, a lit crown ----
  k.tower(FSPOD, 0, 16.5, 'rv-podium', { roof: { surface: 'roof-deck', program: 'none' } });
  k.garden(U.inset(U.ccw(FSPOD), 2), 15.8, { grass: 'rv-lawn', trees: 0.008, shrubs: 0.05 });
  const cuts = [16.5, 74, 82, 144, 152, 214, 222];
  for (const [P, , top] of FSPR) {
    const In = U.inset(U.ccw(P), 1.7);
    for (let i = 0; i < cuts.length; i += 2) k.tower(P, cuts[i], cuts[i + 1] ?? top - 14, 'rv-fspr', { up: true, roof: { surface: 'roof-deck', program: 'none', parapet: 1.2 } }); // prettier-ignore
    for (let i = 1; i < cuts.length; i += 2) k.tower(In, cuts[i], cuts[i + 1], 'rv-mor-bay', { up: true, roof: false });
    k.tower(In, top - 14, top, 'rv-lantern', { up: true, roof: { surface: 'roof-dark', program: 'none', parapet: 0.8 } });
    yield;
    k.solid((b) => {
      b.at(0, 0);
      const Q = U.ccw(P);
      b.ink(0xd8c49a, H.gilt);
      ribbon(b, Q, top - 0.4, { out: 0.6, inn: 2.2, h: 1.1, closed: true });
      b.ink(0xffc87e, H.neon);
      for (const y of [74.2, 81.6, 144.2, 151.6, 214.2, 221.6, top - 14.2]) ribbon(b, Q, y, { out: 0.75, inn: -0.5, h: 0.2, closed: true }); // prettier-ignore
      // corner piers that tie the parts together
      b.ink(0xcbb893, H.clean);
      for (const [x, y] of U.inset(Q, 0.5)) b.at(x, y, FA).box(0, 16, 0, 1.5, top - 16, 1.5);
    });
    const c = U.box(P);
    k.beacon(c.x, c.y, top + 1, { size: 0.9 });
  }
  // ---- Four Seasons hotel ----
  k.style({ name: 'rv-fshotel', from: 'hotel-grid', bay: 4.4, floor: 3.9, wall: 0xcabda4, trim: 0xa8926a, glass: 0x34423f, slab: [0.45, 1.4], balcony: 1.3, rail: 'glass', side: 0.35, sill: 0.1, lit: 1.15, warm: 0.96, street: 'lobby', ground: 6 }); // prettier-ignore
  for (const [P, h] of FS) k.tower(P, 0, h + 0.5, 'rv-fshotel', { roof: { surface: 'roof-deck', program: h > 40 ? 'hotel' : 'none', parapet: 1.2 } }); // prettier-ignore
  for (const P of [[[-2144, -3427], [-2198.5, -3511]], [[-2286, -3623.5], [-2311, -3651]]]) k.fence(P, 0.3, { glass: true }); // prettier-ignore
  k.poolDeck(-2074, -3668, 0.4, { L: 44, W: 18, a: FA });
  for (const P of [[[-2100, -3646], [-2090, -3634], [-2040, -3660], [-2060, -3700], [-2106, -3678]], [[-2234, -3590], [-2262, -3592], [-2300, -3640], [-2250, -3655], [-2228, -3610]], [[-2170, -3672], [-2204, -3654], [-2198, -3634], [-2166, -3650]]]) k.garden(P, 0.2, { grass: 'rv-lawn', trees: 0.02, shrubs: 0.08, tall: [5, 10] }); // prettier-ignore
  yield;
  // ---- Chatrium: three sails of white balconies on a long podium ----
  k.style({ name: 'rv-chatrium', from: 'rv-white', bay: 4, floor: 3.2, wall: 0xe9e2d2, trim: 0xf4efe4, balcony: 1.5, slab: [0.4, 1.6], rail: 'glass', lit: 1.05, warm: 0.9 }); // prettier-ignore
  k.tower(CHAT, 0, 24.5, 'rv-podium', { roof: { surface: 'roof-deck', program: 'none' } });
  k.poolDeck(...ch(-33, 0), 23.8, { L: 30, W: 13, a: CA });
  for (const [f, P, h] of CHT) {
    k.tower(P, 24.5, h, 'rv-chatrium', { up: true, roof: { program: 'hotel' } });
    k.solid((b) => {
      // a curved white wing wraps the river end of each tower and stands above the roof
      const g = frame(f.x, f.y, CA),
        arc = Array.from({ length: 9 }, (_, i) => {
          const t = -0.9 + (i / 8) * 1.8;
          return g(-4 - 19.5 * cos(t * 0.8), -15 * sin(t));
        });
      b.at(0, 0).ink(0xf0eadc, H.clean);
      for (let y = 26; y < h; y += 3.2) ribbon(b, arc, y, { out: 0.9, inn: 0.6, h: 0.9 });
      ribbon(b, arc, h, { out: 1.1, inn: 0.5, h: 3.4 });
      b.ink(0x9fd0ff, H.neon);
      ribbon(b, arc, h + 3.4, { out: 1.14, inn: -0.8, h: 0.25 });
    });
    k.beacon(f.x, f.y, h + 5);
    yield;
  }
  k.sign({ text: 'CHATRIUM', wall: [U.ccw(CHT[0][1])[3], U.ccw(CHT[0][1])[0]], t: 0.5, h: 118, w: 18, high: 3.2, style: 'letters', color: 0xeaf2ff, bright: 1.4, out: 3.4 }); // prettier-ignore
  for (const [, P] of CHT) flood(k, P, 25, 50, { color: 0xffe4bc, power: 0.8, step: 5 });
  flood(k, FSPOD, 0.4, 16, { color: 0xffc98a, power: 1.2, step: 4 });
  flood(k, RAMADA, 0.4, 36, { color: 0xffe0b4, power: 0.9, step: 6 });
  // ---- Menam ----
  k.tower(RAMADA, 0, 56.5, 'rv-white', { roof: { program: 'hotel' } });
  k.tower(MENAM, 0, 26.5, 'rv-podium', { roof: { surface: 'roof-deck', program: 'none' } });
  k.tower(MENAMT, 26.5, 182.5, 'rv-condo', { up: true, roof: { program: 'condo' } });
  k.style({
    name: 'rv-saichol',
    from: 'condo-brown',
    wall: 0xc4ae8e,
    trim: 0xd8c8a8,
    rail: 'solid',
    lit: 0.7,
    relief: { ac: 0.12, laundry: 0.04, plants: 0.2 },
  });
  k.tower(SAI, 0, 128.5, 'rv-saichol', { smooth: 30, roof: { program: 'condo' } });
}
