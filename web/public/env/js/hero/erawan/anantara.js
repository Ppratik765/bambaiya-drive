// Anantara Siam: seven white storeys under tiled roofs with pale ridges, laid round garden courts; the great roof of the lobby in the middle,
// a pyramid over the carriage porch, lawns, pool and old trees to the east.
import { PI, RAD, frame, tiled, moulding, chaikin } from './tools.js';
const TILE = 0x554d48,
  EAVE = 23.4;
export default function (k) {
  const H = k.H;
  for (const i of [18, 232, 479, 276, 778]) k.take(i);
  k.style({ name: 'an-white', from: 'hotel-grid', bay: 3.1, floor: 3.25, corner: 0.6, crown: 0.5, side: 0.62, sill: 0.35, head: 0.55, recess: 0.55, mat: 'plaster', joint: [0, 0], wall: 0xf2eee4, trim: 0xc9bfae, glass: 0x232a2b, balcony: 0, slab: [0.22, 0.3], fins: [1, 0.28, 0.4], panes: [2, 1], lit: 0.62, warm: 1, curtain: 0.6, dirt: 0.55, street: 'lobby', ground: 4.2, streetBay: 4.6, relief: { canopy: 0, ac: 0 } }); // prettier-ignore
  k.style({ name: 'an-court', from: 'an-white', street: 'none', ground: 0, slab: [0.3, 0.6], fins: [1, 0.2, 0.7], lit: 0.7 });
  k.style({
    name: 'an-hall',
    from: 'an-white',
    bay: 4.2,
    floor: 7,
    side: 0.7,
    sill: 0.4,
    head: 1,
    round: 0.5,
    room: 'lobby',
    depth: 9,
    lit: 1.3,
    street: 'none',
    ground: 0,
  });
  const G = frame(1011.9, -331.4, -8.6 * RAD), // u east, v north
    block = (u0, v0, u1, v1, h, style = 'an-white', o = {}) =>
      k.tower(G.rect(u0, v0, u1, v1), 0, h, style, { seed: 0.27, roof: false, ...o });
  // ---- walls. Wings overlap at the corners, so every court gets its own walls ----
  block(-0.5, -38.5, 15.5, 3, EAVE);
  block(15, -13, 61, 3, EAVE);
  block(15, -41, 58, -26, EAVE);
  block(56.5, -36, 70.3, 3, EAVE);
  block(25.2, -26.5, 29.6, -12.5, EAVE - 1.6, 'an-court', {
    roof: { program: 'none', surface: 'roof-screed', parapet: 0.4, beacons: false },
  });
  block(2, -118, 14.4, -75, EAVE);
  block(12, -88.5, 31.4, -72, EAVE);
  block(28, -117, 43.4, -80, EAVE);
  block(12, -119.4, 34, -102.4, EAVE);
  block(43.4, -60.4, 58.6, -32, 18.6, 'an-hall');
  block(-2.2, -23.4, 0, -12.2, EAVE - 0.3);
  block(70, -23.4, 72.2, -12.2, EAVE - 0.3);
  block(0.4, -102.2, 2.4, -91, EAVE - 0.3);
  // flat-roofed rooms between the two halves, the link to the porch, the low hall behind
  block(27.4, -75, 37, -41, 21.4, 'an-white', {
    roof: { program: 'none', surface: 'roof-screed', parapet: 0.9, beacons: false },
  });
  block(37, -72, 41, -50, 9, 'an-white', { roof: { program: 'none', surface: 'roof-white', parapet: 0.5, beacons: false } });
  block(8, -60, 27.4, -44, 8.4, 'an-hall', { roof: { program: 'none', surface: 'roof-screed', parapet: 0.8, beacons: false } });
  block(39.4, -87.4, 57, -77, 8.6, 'an-white', {
    roof: { program: 'none', surface: 'roof-white', parapet: 0.8, beacons: false },
  });
  // ---- roofs ----
  k.solid((b) => {
    const T = (u0, v0, u1, v1, W, o = {}) =>
      tiled(b, H, G(u0, v0), G(u1, v1), W, o.y ?? EAVE, o.rise ?? 5.8, { tile: TILE, r: 0.3, ridge: 0xeae3d4, ...o });
    b.at(0, 0, 0, 0);
    T(7.5, 3, 7.5, -17.5, 16, { hip: [4.6, 0] });
    T(7.5, -17, 7.5, -38.5, 16, { hip: [0, 4.6], y: EAVE - 0.7 });
    T(13, -5, 29, -5, 16.4);
    T(28.4, -5, 42, -5, 16.4, { y: EAVE + 0.8 });
    T(41.4, -5, 60, -5, 16.4);
    T(63.4, 3, 63.4, -17.5, 13.8, { hip: [4.4, 0] });
    T(63.4, -17, 63.4, -36, 13.8, { hip: [0, 4.4], y: EAVE - 0.7 });
    T(12, -33.6, 58, -33.5, 15);
    T(51, -31.6, 51, -60.8, 15.4, { y: 18.8, rise: 9.4, hip: [3.4, 3.4] });
    T(8.2, -75, 8.2, -97, 12.4, { hip: [4.2, 0], rise: 5 });
    T(8.2, -96.5, 8.2, -118, 12.4, { hip: [0, 4.2], y: EAVE - 0.7, rise: 5 });
    T(11, -80.2, 32, -80.2, 16.5);
    T(35.7, -80, 35.7, -117, 15.4, { hip: [4.4, 4.4] });
    T(11, -111, 34, -111, 17);
    // bays in the middle of the long wings, with their own ridge across the main one and a gable towards the court
    T(-2.4, -17.8, 19.4, -17.8, 13, { hip: [4.2, 0], y: EAVE - 0.3, rise: 5.2 });
    T(51.4, -17.8, 72.6, -17.8, 13, { hip: [0, 4.2], y: EAVE - 0.3, rise: 5.2 });
    T(0.2, -96.6, 18.4, -96.6, 13, { hip: [4.2, 0], y: EAVE - 0.3, rise: 4.6 });
    // carriage porch: a pyramid on four white pillars
    const c = G(1.7, -52);
    b.at(...c, G.a, 0).ink(0xe9e4d7, H.white);
    for (const x of [-5.6, 5.6]) for (const z of [-5.6, 5.6]) b.box(x, 0, z, 1, 5.6, 1).box(x, 5.2, z, 1.4, 0.5, 1.4);
    b.box(0, 5.6, 0, 13.4, 0.8, 13.4).ink(TILE, H.tile);
    const P = [[-8.2, 8.2], [8.2, 8.2], [8.2, -8.2], [-8.2, -8.2]], q = 4.4; // prettier-ignore
    P.forEach((p, i) => {
      const e = P[(i + 1) % 4], s = q / 8.2; // prettier-ignore
      b.ink(TILE, H.tile);
      b.quad(b.P(p[0], 6, p[1]), b.P(e[0], 6, e[1]), b.P(e[0] * s, 8.2, e[1] * s), b.P(p[0] * s, 8.2, p[1] * s));
      b.tri(b.P(p[0] * s, 8.2, p[1] * s), b.P(e[0] * s, 8.2, e[1] * s), b.P(0, 12, 0)); // prettier-ignore
      b.ink(0xd9cfbf, H.white)
        .rod([p[0], 6.1, p[1]], [p[0] * s, 8.3, p[1] * s], 0.24, 0.24, 4)
        .rod([p[0] * s, 8.3, p[1] * s], [0, 12.1, 0], 0.24, 0.24, 4);
    });
    b.loft([[0.4, 11.9], [0.5, 12.3], [0.12, 13], [0.02, 14.2]], 8); // prettier-ignore
    // the pool house in the garden and the long low wing of the garden rooms
    tiled(b, H, G(69.4, -107), G(100.6, -107), 23, 5.4, 6.4, { tile: 0x4a4442, hip: [0, 6] });
    tiled(b, H, G(115, 6), G(115, -31), 13, 5.2, 4, { tile: TILE, hip: [5, 5] });
    tiled(b, H, G(90, -32), G(110, -32), 10, 5.2, 3.4, { tile: TILE, hip: [4, 0] });
    b.at(0, 0, 0, 0).ink(0xe9e4d7, H.white);
    for (const [u0, v0, u1, v1] of [[-0.5, -38.5, 15.5, 3], [56.5, -36, 70.3, 3], [2, -118, 14.4, -75], [28, -117, 43.4, -80]]) moulding(b, G.rect(u0, v0, u1, v1), EAVE - 0.9, [[0, 0], [0.5, 0.35], [0.5, 0.7], [0, 0.8]], { closed: true }); // prettier-ignore
    b.ink(0x4a3218, H.neon); // lamps hidden under the eaves
    for (const r of [[-0.5, -38.5, 15.5, 3], [15, -13, 61, 3], [56.5, -36, 70.3, 3], [2, -118, 14.4, -75], [12, -88.5, 31.4, -72], [28, -117, 43.4, -80], [12, -119.4, 34, -102.4], [43.4, -60.4, 58.6, -32]]) moulding(b, G.rect(...r), (r[0] === 43.4 ? 18.6 : EAVE) - 1.2, [[0.06, 0], [0.12, 0.28]], { closed: true }); // prettier-ignore
  });
  k.tower(G.rect(70.4, -117, 99.6, -97), 0, 5.4, 'an-hall', { roof: false });
  k.tower(G.rect(109.8, -30, 120.2, 5), 0, 5.2, 'an-court', { roof: false }).tower(
    G.rect(91, -36, 110, -28),
    0,
    5.2,
    'an-court',
    { roof: false },
  );
  // lantern-lit porch and lobby
  k.glow(...G(1.7, -52), 12, 0xffd29a, 2.6);
  for (const u of [-5, 1.7, 8]) for (const v of [-57, -47]) k.lamp(...G(u, v), 5.2, { color: 0xffd9a0, size: 0.4, power: 2.2 });
  k.sign({
    text: 'ANANTARA SIAM',
    wall: [G(-5, -45.4), G(-5, -58.6)],
    t: 0.5,
    out: 0.2,
    h: 6,
    w: 9.6,
    high: 0.8,
    style: 'letters',
    color: 0xffe8c0,
  });
  // small things on the flat roofs
  for (let i = 0; i < 5; i++) k.coolingCell(...G(29.6, -47 - i * 3.2), 20.5, 2.8, { a: G.a });
  for (let i = 0; i < 12; i++) k.part(i % 3 ? 'vrf' : 'hatch', ...G(33.6 + (i % 2) * 1.6, -46 - (i >> 1) * 4), 20.5, { a: G.a });
  k.duct([G(31.6, -64), G(31.6, -72)], 20.5, { w: 1.1 }).stairHut(...G(34, -72), 20.5, { a: G.a });
  for (let i = 0; i < 4; i++) k.part('hatch', ...G(43 + i * 3.6, -82), 7.8, { a: G.a, s: 1.6 });
  // ---- courts ----
  const court = (r, pond) => {
    const P = G.rect(...r);
    k.garden(P, 0.2, { trees: 0.02, shrubs: 0.22, grass: 'er-lawn', tall: [6, 11] });
    if (pond) {
      const c = [(r[0] + r[2]) / 2, (r[1] + r[3]) / 2],
        o = chaikin([[-3, -2.2], [2.6, -3], [3.6, 1], [0.6, 3], [-3.4, 2.2]].map(([x, y]) => G(c[0] + x, c[1] + y)), 2); // prettier-ignore
      k.flat(o, 0.32, 'er-pool', { tint: [0.6, 0.8, 0.62] }).glow(...G(...c), 6, 0xffd9a0, 1, 0.4);
    }
    for (const [x, y] of [
      [r[0] + 1.2, r[1] + 1.2],
      [r[2] - 1.2, r[3] - 1.2],
      [r[2] - 1.2, r[1] + 1.2],
    ])
      k.lamp(...G(x, y), 0.9, { color: 0xffc27a, size: 0.25, power: 2 });
  };
  court([15.6, -25.8, 25, -13.2], true);
  court([29.8, -25.8, 56.2, -13.2], true);
  court([14.6, -102.2, 27.8, -88.7], true);
  court([43.6, -76.6, 57, -61], false);
  // ---- gardens to the east ----
  const lawn = G.poly([[59.4, -38], [59, -92], [79, -94.4], [101, -94.4], [104, -72], [106, -40], [72, -37.6]].reverse()); // prettier-ignore
  k.flat(k.U.ccw(lawn), 0.16, 'er-lawn', { tint: [0.95, 0.92, 0.95] });
  const lake = k.U.ccw(
    chaikin(
      G.poly([
        [66, -48],
        [80, -46],
        [86, -52],
        [84, -62],
        [73, -64],
        [70, -58],
        [64, -57],
      ]),
      2,
    ),
  );
  k.flat(k.U.inset(lake, -1.3), 0.22, 'paving', { a: G.a, tint: [1.02, 0.9, 0.78] })
    .flat(lake, 0.3, 'er-pool')
    .glow(...G(75, -55), 11, 0x57c8d8, 0.3, 0.5);
  const R = k.U.rnd(41.3);
  for (let i = 0; i < 14; i++)
    k.part(i % 4 === 1 ? 'parasol' : 'lounger', ...G(66 + (i % 7) * 3, -66.6 - (i > 6 ? 3 : 0) + (i % 2) * 0.4), 0.25, {
      a: G.a + PI / 2,
      color: 0xf0ead8,
    });
  const inLake = (p) => k.U.insideP(k.U.inset(lake, -2), ...p);
  for (let i = 0; i < 70; i++) {
    const p = G(R.in(60, 106), R.in(-93, -39));
    if (!k.U.insideP(lawn, ...p) || inLake(p)) continue;
    i % 5 === 0
      ? k.palm(...p, 0.15, R.in(7, 12))
      : i % 5 < 3
        ? k.tree(...p, 0.15, R.in(7, 13))
        : k.shrub(...p, 0.15, R.in(1, 2.2));
  }
  // the old rain trees, whose crowns close over most of the garden
  for (const [x, y, h] of [
    [1086, -393, 17],
    [1091, -411, 18],
    [1101, -404, 15],
    [1083, -426, 16],
    [1084, -443, 17],
    [1088, -334, 15],
    [1100, -368, 11],
    [1096, -386, 12],
  ])
    if (!inLake([x, y])) k.tree(x, y, 0.15, h);
  // sun terrace with a white trellis in front of the pool house
  k.flat(G.rect(80, -94, 103, -83), 0.24, 'er-deck');
  k.solid((b) => {
    b.ink(0xece7da, H.white);
    for (let i = 0; i < 8; i++)
      b.at(...G(81.4 + i * 2.9, -90.6), G.a, 0.2)
        .box(0, 0, 2.6, 0.24, 3.2, 0.24)
        .box(0, 0, -2.6, 0.24, 3.2, 0.24)
        .box(0, 3.2, 0, 0.2, 0.3, 6.6);
    for (let i = 0; i < 6; i++) b.at(...G(91.6, -93 + i * 1), G.a, 3.7).box(0, 0, 0, 21.6, 0.1, 0.12);
  });
  for (let i = 0; i < 7; i++) k.part('parasol', ...G(82 + i * 3, -85.4), 0.25, { color: 0xfaf6ea }).lamp(...G(82 + i * 3, -90.6), 3, { color: 0xffcf90, size: 0.18, power: 1.6 }); // prettier-ignore
  // planting in front of the road side: hedge, palms, a pair of white gate posts
  for (let i = 0; i < 30; i++) {
    const v = 2 - i * 4.1;
    if (v < -44 && v > -62) continue;
    k.shrub(...G(-3.4 + (i % 2) * 0.6, v), 0.15, R.in(1.2, 2));
    if (i % 2) k.tree(...G(-6.6 + R.in(-1, 1), v), 0.15, R.in(8, 12));
    else k.palm(...G(-7 + R.in(-1, 1), v), 0.15, R.in(6, 9));
  }
  k.solid((b) => {
    b.ink(0xe9e4d7, H.white);
    for (const v of [-43.6, -60.4])
      b.at(...G(-8.6, v), G.a, 0)
        .box(0, 0, 0, 1.2, 2.8, 1.2)
        .box(0, 2.8, 0, 1.6, 0.25, 1.6)
        .ink(0xffd9a0, H.lamp)
        .box(0, 3.05, 0, 0.5, 0.6, 0.5)
        .ink(0xe9e4d7, H.white);
  });
  for (const v of [-43.6, -60.4]) k.lamp(...G(-8.6, v), 3.4, { color: 0xffd9a0, size: 0.35, power: 2.4 });
  for (let i = 0; i < 26; i++) k.shrub(...G(2 + i * 2.6, 4.6 + (i % 2) * 0.5), 0.12, R.in(1, 1.9));
  for (let i = 0; i < 9; i++) k.tree(...G(104 + (i % 3) * 5, -41 - i * 3.4), 0.15, R.in(8, 12));
}
