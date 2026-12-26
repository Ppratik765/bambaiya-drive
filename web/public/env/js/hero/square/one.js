// Siam Square One: an open-air mall. A long western bar and a theatre block stand either side of a canyon crossed by escalators; a folded pale
// roof at 50 to 61 m covers the middle, terraces step down to the east under a lattice of steel bars, and a black glass prow marks the corner.
// All corners in the mall's own grid (u east, v north), measured on both slanted photographs.
import { grid, rnd, mix, H, face3, plate, bar, slopeWall, court, brand, poster, cube, between } from './lib.js';
import { KEYS, FOOD, STYLE } from './brands.js';
const { PI, hypot, min, floor } = Math;
const F = [0, 6, 11.4, 16.8, 22.2, 27.6, 33]; // floors
export function* one(k) {
  k.take(10);
  k.take(356); // the mapped "tower" is the theatre under the roof
  const g = grid(272.8, 3.5, -0.171),
    r = rnd(10.1);
  k.style({ name: 'one-panel', from: 'mall-panels', wall: 0xc3beb2, trim: 0x34383a, bay: 5.2, floor: 5.4, joint: [2.6, 1.35], p: 0.74, side: 0.5, sill: 1.9, head: 1.4, recess: 0.5, ground: 6, streetBay: 5.2, crown: 1.6, dirt: 0.45, warm: 0.7 }); // prettier-ignore
  k.style({ name: 'one-shops', from: 'mall-glass', bay: 2.6, floor: 5.4, ground: 6, streetBay: 5.2, crown: 0.3, side: 0.04, sill: 0.1, head: 0.9, recess: 0.1, wall: 0x2a2d2f, trim: 0x3b3f41, glass: 0x3c4a4e, shine: 0.08, slab: [0.5, 0.1], fins: [2, 0.1, 0.16], roomBays: 2, depth: 7, lit: 1.35, warm: 0.72 }); // prettier-ignore
  k.style({ name: 'one-black', from: 'office-dark', bay: 2.2, floor: 2.7, corner: 0, crown: 0, sill: 0.02, head: 0.02, side: 0.02, wall: 0x0d1012, glass: 0x10171b, trim: 0x2c3133, shine: 0.38, fins: [0, 0, 0], slab: [0.08, 0.05], street: 'shop', ground: 6, streetBay: 5.5, night: 'shop', room: 'lobby', lit: 0.7, warm: 0.8, roomBays: 3, depth: 9 }); // prettier-ignore
  k.style({ name: 'one-theatre', from: 'mall-panels', bay: 1.8, floor: 5.4, corner: 0, crown: 0.5, side: 0.1, sill: 0.2, head: 0.2, recess: 0.1, wall: 0x8b867b, trim: 0xe3dfd4, glass: 0x23282a, fins: [1, 0.14, 0.75], pattern: 'grid', street: 'none', night: 'dark', room: 'none', led: [0xffc890, 'fins', 1, 1.5], dirt: 0.3 }); // prettier-ignore
  k.style({ name: 'one-pale', from: 'one-panel', wall: 0xd2cec3, p: 0.95, joint: [2.6, 2.7] });
  k.style({ name: 'one-lean', from: 'one-black', floor: 2.9, night: 'dark', room: 'none', led: [0xcfe2ff, 'slabs', 1, 0.7] });
  k.style({ name: 'one-lantern', from: 'one-black', floor: 5, night: 'all', lit: 0.75, warm: 0.85, glass: 0x2a3438 });
  // ---- western bar ----
  const deckW = 43,
    west = g.rect(0, 26, 17.2, 75);
  k.tower(west, 0, deckW, 'one-pale', { styles: { 1: 'one-shops' }, seed: 0.21, roof: { parapet: 1.1, surface: 'roof-membrane', tint: [1.12, 1.1, 1.05], program: 'none', beacons: false } }); // prettier-ignore
  k.tower(g.rect(0, 75, 17.2, 94.5), 0, 47, 'one-pale', { styles: { 1: 'one-shops' }, seed: 0.34, roof: { parapet: 0.8, surface: 'roof-white', program: 'none', beacons: false } }); // prettier-ignore
  const dw = deckW - 1.1;
  // rows of condensers in sunk troughs, as on the photographs, then a roof garden
  for (let i = 0; i < 4; i++) {
    const v = 42 + i * 5.7;
    k.solid((b) => b.at(...g(8.6, v), g.a, dw).ink(0x24282a, H.steel).box(0, 0, -1.7, 11.4, 1.5, 0.15).box(0, 0, 1.7, 11.4, 1.5, 0.15).ink(0x3a3f41, H.steel).box(0, 0, 0, 11.4, 0.1, 3.4)); // prettier-ignore
    for (let j = 0; j < 9; j++)
      for (const s of [-0.8, 0.8]) r.is(0.9) && k.part('vrf', ...g(4 + j * 1.15, v + s), dw + 0.1, { a: g.a });
  }
  k.garden(g.rect(1.2, 64, 16, 73.6), dw, { trees: 0.03, shrubs: 0.25, grass: 'lawn', tall: [3, 5] });
  // slots of glass climb across the western wall behind the escalators
  k.solid((b) => {
    for (const [v0, h0, v1, h1] of [
      [30, 9, 52, 21],
      [34, 22, 66, 38],
      [70, 30, 90, 41],
      [68, 10, 91, 22],
    ]) {
      // prettier-ignore
      b.ink(0x171c1f, H.glass);
      face3(b, [g.at(-0.1, v1, h1), g.at(-0.1, v0, h0), g.at(-0.1, v0, h0 + 3), g.at(-0.1, v1, h1 + 3)]);
      b.ink(0xffd9a4, H.neon);
      bar(b, g.at(-0.14, v0, h0 + 0.1), g.at(-0.14, v1, h1 + 0.1), 0.12);
      b.ink(0xeeebe2, H.white);
      bar(b, g.at(-0.2, v0, h0 + 3.1), g.at(-0.2, v1, h1 + 3.1), 0.35);
    }
  });
  k.duct([g(2, 29), g(2, 62)], dw, { w: 1.2, h: 1 }).pipes([g(15.6, 28), g(15.6, 62)], dw, { w: 1 });
  k.stairHut(...g(8, 36.4), dw, { a: g.a, L: 6, W: 3.4, H: 3 });
  for (let i = 0; i < 4; i++) k.part(i % 2 ? 'parasol' : 'planter', ...g(4 + i * 3, 31), dw, { a: g.a, color: 0xe8e0cc });
  for (let i = 0; i < 9; i++) k.lamp(...g(1.4, 28 + i * 5), dw + 0.9, { color: 0xffd6a0, size: 0.14 });
  k.chiller(...g(5, 84), 46.2, { a: g.a + PI / 2, L: 6 }).chiller(...g(9, 84), 46.2, { a: g.a + PI / 2, L: 6 });
  k.part('hatch', ...g(13, 90), 46.2, { a: g.a, s: 2 });
  // the black box at the south-western corner: upright to 17 m, then its front leans back under a pale lid that falls from 43 to 35 m
  const S = g.poly([[0.4, 6.6], [18.6, 6.4], [17.2, 26.4], [0.2, 25.2]]), // prettier-ignore
    lid = [35, 35.6, 41.6, 43],
    F0 = g.poly([[0, 0], [18.5, -3.8]]); // prettier-ignore
  k.tower([F0[0], F0[1], S[1], S[2], S[3]], 0, 17, 'one-black', { seed: 0.5, roof: false });
  k.surface((t, q) => [0, 1].map((i) => mix(mix(F0[0][i], F0[1][i], t), mix(S[0][i], S[1][i], t), q)).concat(17 + q * 18.2), 4, 2, 'one-lean', { L: 18.6, y0: 17, H: 18, up: true, seed: 0.56 }); // prettier-ignore
  slopeWall(k, S[1], S[2], 17, lid[1], lid[2], 'one-lean', { seed: 0.57 });
  slopeWall(k, S[3], S[0], 17, lid[3], lid[0], 'one-lean', { seed: 0.7 });
  k.solid((b) => {
    // cheeks of the leaning front
    b.at(0, 0, 0, 0).ink(0x14181a, H.metal);
    face3(b, [[...F0[1], 17], [...S[1], 17], [...S[1], lid[1]]]); // prettier-ignore
    face3(b, [[...S[0], 17], [...F0[0], 17], [...S[0], lid[0]]]); // prettier-ignore
  });
  k.solid((b) => {
    b.at(0, 0, 0, 0).ink(0xe3e1d9, H.steel);
    plate(b, S.map((p, i) => [...p, lid[i] + 0.5]), 0.7); // prettier-ignore
    b.ink(0xc9c5ba, H.steel);
    S.forEach((p, i) => {
      const j = (i + 1) % 4;
      bar(b, [...p, lid[i] + 0.7], [...S[j], lid[j] + 0.7], 0.9, 1);
    });
  });
  for (let i = 0; i < 3; i++) k.part('mushroom', ...g(5 + i * 4, 22), 41, { s: 1.4 });
  k.screen({ wall: F0, h: 6.4, w: 16.4, high: 11.4, out: 0.7, power: 1.15, seed: 0.13 });
  k.sign({ text: 'SIAM SQUARE ONE', wall: F0, h: 18.3, w: 16, high: 1.8, style: 'letters', out: 0.4, depth: 0.3 });
  yield;
  // ---- theatre block, and the shops under it ----
  const mid = g.rect(29, 38, 71.5, 74);
  k.tower(mid, 0, 33, 'one-shops', { seed: 0.62, roof: false });
  k.tower(g.rect(24.5, 42.4, 71, 74), 33, 50.5, 'one-theatre', {
    up: true,
    seed: 0.1,
    roof: { program: 'none', parapet: 0, beacons: false },
  });
  // the strip of floor that stays open below the overhang of the theatre
  k.flat(g.rect(29, 38, 71.5, 43), 33, 'paving', { a: g.a, tint: [0.8, 0.78, 0.74] });
  k.solid((b) => {
    b.at(...g(26.7, 58), g.a, 32.4)
      .ink(0x8d887d, H.concrete)
      .box(0, 0, 0, 5, 0.6, 32);
  });
  // fly tower: dark on the side of the slit
  const fly = g.poly([[23, 41.9], [36, 42.1], [36.2, 69], [23.2, 68.8]]); // prettier-ignore
  k.tower(fly, 44, 60.6, 'one-black', { up: true, seed: 0.9, lit: 0, roof: false, blank: true });
  canopy(k, g);
  // ---- southern shops with terraces, the deck at 26.5 m on its slanted struts ----
  k.tower(g.rect(29, 21, 71.5, 38), 0, 25, 'one-shops', { seed: 0.45, roof: false });
  k.tower(g.rect(36, 29, 62, 38), 25, 33, 'one-shops', {
    up: true,
    seed: 0.47,
    roof: { program: 'small', parapet: 1, beacons: false },
  });
  // glass pod with a folded face over the way in
  const pod = [[21.6, 3.6], [35, 5.8], [38.5, 14], [38, 21], [27.5, 21], [21.4, 14]]; // prettier-ignore
  const low = g.poly([[23.4, 7.5], [33, 9], [35, 14], [35.4, 21], [28.5, 21], [23.2, 14.6]]), // prettier-ignore
    hi = g.poly(pod);
  k.shell([{ y: 6, pts: low }, { y: 14, pts: g.poly([[21.4, 3], [36, 5.4], [40, 14], [39, 21], [27.6, 21], [21, 14]]) }, { y: 25.2, pts: hi }], 'one-lantern', { nu: 6, nv: 2, roof: false, seed: 0.33, lit: 1 }); // prettier-ignore
  k.solid((b) => {
    b.at(0, 0, 0, 0).ink(0x2b2f31, H.steel);
    const s = low.map((p) => [...p, 5.95]);
    face3(b, s);
    b.ink(0xffe3b8, H.lamp);
    for (let i = 0; i < 5; i++) b.at(...g(29, 9 + i * 2.4), g.a, 5.86).box(0, 0, 0, 7, 0.06, 0.16);
  });
  const deck = g.poly([[20.4, 2.9], [47, 8.8], [79, 9], [79, 24], [71.5, 26.4], [71.5, 38], [62, 38], [62, 29], [36, 29], [36, 38], [29, 38], [20.4, 27]]), // prettier-ignore
    holes = [g.poly([[40.6, 11], [46.8, 11.4], [46.8, 20], [40.6, 18.5]]), g.poly([[50, 11.6], [73, 12], [71, 20], [50, 20]])], // prettier-ignore
    dh = 26.5;
  k.tower(deck, 25.1, dh, 'coping', { blank: true, up: true, relief: false, roof: false, tint: [0.95, 0.93, 0.88] });
  k.flat(deck, dh, 'paving', { holes, a: g.a, tint: [0.9, 0.87, 0.82] });
  k.flat(deck, 25.1, 'roof-dark', { holes });
  for (const h of holes) {
    court(k, h, 25.1, dh, 'coping', { blank: true });
    k.fence([...h, h[0]], dh, { glass: true });
  }
  k.fence([...deck.slice(0, 6), deck[0]].slice(0, 5), dh, { glass: true });
  k.solid((b) => {
    // edge beam and the struts that carry it, meeting at one foot
    b.ink(0xd8d5cb, H.steel);
    bar(b, g.at(47, 8.4, 25.6), g.at(80, 8.6, 25.6), 1, 2.4);
    bar(b, g.at(47, 8.4, 25.6), g.at(20.4, 2.5, 25.6), 1, 2.4);
    b.ink(0x33383a, H.steel);
    for (const [u, v] of [[62, 9.4], [70, 9.4], [78, 9.4], [79, 20]]) bar(b, g.at(77.5, 6.4, 0), g.at(u, v, 25), 0.75); // prettier-ignore
    for (const [u, v] of [[45, 9.6], [56, 9.6], [49, 19.5]]) bar(b, g.at(50.5, 8, 0), g.at(u, v, 25), 0.6); // prettier-ignore
    b.at(...g(77.5, 6.4), g.a, 0)
      .ink(0x8c8a84, H.concrete)
      .box(0, 0, 0, 2, 0.9, 2);
    b.at(...g(50.5, 8), g.a, 0).box(0, 0, 0, 1.6, 0.9, 1.6);
  });
  k.sign({ text: 'SIAM SQUARE ONE · สยามสแควร์วัน · 7 FLOORS OF WEEKEND · FREE STAGE TONIGHT 19.00 · ', wall: [g(47.4, 7.9), g(79.6, 8.1)], h: 25.3, w: 30, high: 1.3, style: 'ticker', color: 0xffc85a, out: 0.1, depth: 0.12 }); // prettier-ignore
  // glass pavilion over the pod with a folded lid
  const pv = [[18.9, 13.5, 30.6], [34.9, 2.8, 27.8], [41.5, 9.8, 27.6], [28.5, 19, 30]]; // prettier-ignore
  pv.forEach(([u, v, h], i) => {
    const [p, q, t] = pv[(i + 1) % 4];
    slopeWall(k, g(u, v), g(p, q), dh, h, t, 'one-lantern', { seed: 0.31 + i * 0.1, lit: 1 });
  });
  k.solid((b) => {
    b.at(0, 0, 0, 0).ink(0xe3e0d6, H.steel);
    plate(b, pv.map(([u, v, h]) => g.at(31 + (u - 31) * 1.05, 11.3 + (v - 11.3) * 1.05, h + 0.4)), 0.4); // prettier-ignore
  });
  // glass house over the escalators from the lane, in a white frame
  k.tower(g.rect(60.4, 22.6, 68, 29), dh, dh + 3.8, 'one-lantern', { up: true, seed: 0.37, lit: 1, roof: { parapet: 0.3, surface: 'roof-dark', program: 'none', beacons: false } }); // prettier-ignore
  k.solid((b) => {
    b.ink(0xeceae2, H.steel);
    const q = [[60.2, 22.4], [68.2, 22.4], [68.2, 29.2], [60.2, 29.2]]; // prettier-ignore
    q.forEach((p, i) => {
      bar(b, g.at(...p, dh + 3.9), g.at(...q[(i + 1) % 4], dh + 3.9), 0.7, 0.6);
      bar(b, g.at(...p, dh), g.at(...p, dh + 3.9), 0.35);
    });
    // white upstand that closes the deck against the lattice
    bar(b, g.at(79, 9.6, dh + 0.7), g.at(79, 24, dh + 0.7), 0.5, 1.4);
    bar(b, g.at(79, 24, dh + 0.7), g.at(71.6, 26.4, dh + 0.7), 0.5, 1.4);
  });
  // roof cafe and planting on the deck
  for (const [u, v] of [[38, 12], [33, 24], [27, 25], [44, 24], [49, 25], [54, 24], [57.4, 25], [75, 22], [75, 14], [75, 18]]) k.part('parasol', ...g(u, v), dh, { color: r.pick([0xf1e8d4, 0x3f5f58, 0xf1e8d4]), s: 0.95, a: r() * 3 }); // prettier-ignore
  for (let i = 0; i < 22; i++) k.shrub(...g(22 + i * 2.5, 3.9 + min(i, 10) * 0.55), dh, r.in(0.9, 1.6));
  for (const [u, v] of [[36.5, 8.4], [48.5, 12], [48.5, 18], [70.4, 23.6], [22.5, 22]]) k.tree(...g(u, v), dh, r.in(4, 6)); // prettier-ignore
  for (let i = 0; i < 6; i++)
    k.bulbs(g.at(22 + i * 2, 5 + i * 0.4, dh + 3.6), g.at(24 + i * 2, 27, dh + 3.6), { n: 14, sag: 0.9 });
  k.glow(...g(29, 14), 13, 0xffb468, 2, dh + 0.1).glow(...g(56, 25), 14, 0xffb468, 1.6, dh + 0.1);
  yield;
  // ---- northern blocks towards the station ----
  k.tower(g.rect(26, 74, 42, 113.4), 0, 34.6, 'one-panel', { seed: 0.71, styles: { 1: 'one-shops' }, roof: { parapet: 2.2, thick: 0.9, surface: 'roof-screed', tint: [0.75, 0.74, 0.72], program: 'none', beacons: false } }); // prettier-ignore
  const n1 = g.rect(51, 74, 72, 113.4),
    tops = [45, 45, 30, 34];
  for (const [i, st] of [[1, 'one-shops'], [3, 'one-shops']]) slopeWall(k, n1[i], n1[(i + 1) % 4], 0, i === 1 ? 45 : 34, i === 1 ? 30 : 45, st, { seed: 0.2 + i * 0.1 }); // prettier-ignore
  slopeWall(k, n1[2], n1[3], 0, 30, 34, 'one-black', { seed: 0.8 });
  k.solid((b) => {
    b.at(0, 0, 0, 0).ink(0xd5d1c7, H.steel);
    const ridge = [g.at(51, 97, 38), g.at(72, 97, 37.6)];
    plate(
      b,
      [g.at(51, 74, 45.6), g.at(72, 74, 45.6), ridge[1], ridge[0]].map((p) => p),
      0.5,
    );
    plate(b, [ridge[0], ridge[1], g.at(72.4, 113.8, 30.4), g.at(50.6, 113.8, 34.4)], 0.5); // prettier-ignore
    b.ink(0xefece4, H.steel);
    for (const [p, q] of [[g.at(51, 74, 46), ridge[0]], [ridge[0], g.at(50.6, 113.8, 34.8)], [g.at(72, 74, 46), ridge[1]], [ridge[1], g.at(72.4, 113.8, 30.8)], [ridge[0], ridge[1]]]) bar(b, p, q, 0.35, 0.5); // prettier-ignore
  });
  yard(k, g, r);
  // link between them: shops on three floors over the way in, open below
  k.tower(g.rect(42, 90, 51, 102), 11.4, 28, 'one-shops', { up: true, seed: 0.5, roof: { program: 'plain', surface: 'roof-white', parapet: 0.8, beacons: false } }); // prettier-ignore
  k.solid((b) => {
    b.at(...g(46.5, 96), g.a, 11)
      .ink(0x33383a, H.steel)
      .box(0, 0, 0, 9, 0.4, 12)
      .ink(0xffe3b8, H.lamp);
    for (let i = 0; i < 6; i++) b.box(0, -0.05, -5 + i * 2, 8, 0.06, 0.18);
    b.at(...g(46.5, 104), g.a, 7)
      .ink(0x22272a, H.steel)
      .box(0, 0, 0, 9, 0.35, 8.5);
  });
  const N = (u0, u1, v = 113.4) => [g(u1, v), g(u0, v)];
  k.sign({ text: 'SIAM SQUARE ONE', wall: N(26, 42), h: 26, w: 14.6, high: 1.9, style: 'letters', out: 0.3, depth: 0.35 });
  poster(k, 'orchid', { wall: N(26, 42), h: 16.4, w: 14.6, out: 0.2, bright: 1.3 });
  k.screen({ wall: N(51, 72), h: 9, w: 18, high: 14, out: 0.7, power: 1.1, seed: 0.44 });
  k.screen({ wall: N(0, 17.2, 94.5), h: 26, w: 14, high: 17, out: 0.6, power: 1, seed: 0.71 });
  brand(k, 'velvet', 'letters', { wall: N(51, 72), h: 25.4, high: 2, out: 0.3 });
  yield;
  canyon(k, g, r);
  yield;
  east(k, g, r);
  prow(k, g);
  // forecourt: paving, planted mounds, trees, the cubes of light
  k.flat(g.poly([[18.6, -3.6], [47, -1], [80, 5], [80, 21], [17.4, 74], [17.2, 26], [18.2, 26]]), 0.07, 'paving', { a: g.a, tint: [0.85, 0.83, 0.8] }); // prettier-ignore
  for (const [u, v, l] of [
    [42, 12, 6],
    [57, 14, 8],
    [66, 5.6, 6],
    [68, 15, 7],
  ]) {
    // prettier-ignore
    k.tower(g.rect(u - l / 2, v - 1.3, u + l / 2, v + 1.3), 0, 0.55, 'coping', { blank: true, relief: false, roof: false });
    k.garden(g.rect(u - l / 2, v - 1.3, u + l / 2, v + 1.3), 0.5, {
      trees: 0.12,
      shrubs: 0.7,
      seed: u * 0.1,
      tall: [5, 8],
      grass: 'lawn',
    });
  }
  cube(k, ...g(40, 1.6), 4.2, 3.4, { a: g.a + 0.4, seed: 0.31, power: 1.2 });
  cube(k, ...g(60, 0.5), 3.4, 4.2, { a: g.a + 0.9, seed: 0.83, power: 1.1 });
}
// ---- the folded roof: standing seams on top, a white soffit with lamps, raking columns under its edge ----
function canopy(k, g) {
  const P = (u, v, h) => g.at(u, v, h),
    left = [P(14.7, 41.7, 46.9), P(23, 41.9, 51.9), P(23.4, 70.2, 50), P(15.6, 69.9, 46.1)],
    fly = [P(22.6, 41.7, 61.2), P(35.9, 42.1, 61.8), P(36.3, 69.1, 60.8), P(23.2, 68.8, 60.4)],
    fold = [P(35.9, 42.1, 61.8), P(50, 36.6, 53.4), P(50, 71.2, 53.6), P(36.3, 69.1, 60.8)],
    big = [
      P(50, 36.6, 53.4),
      P(58.4, 32.4, 51.2),
      P(72.6, 32.1, 51.4),
      P(72.6, 79.1, 51.6),
      P(66, 77.6, 52.4),
      P(50, 71.2, 53.6),
    ];
  k.solid((b) => {
    b.at(0, 0, 0, 0);
    for (const q of [left, fly, fold, big]) (b.ink(0xdcd8ce, H.steel), plate(b, q, 0.55, [0xc9c2b4, H.flood]));
    // seams
    b.ink(0xc4c0b6, H.steel);
    const seams = (q, n) => {
      for (let i = 1; i < n; i++) {
        const t = i / n,
          m = (a, c) => a.map((x, j) => x + (c[j] - x) * t);
        const p = m(q[0], q[3]),
          s = m(q[1], q[2]);
        bar(b, [p[0], p[1], p[2] + 0.02], [s[0], s[1], s[2] + 0.02], 0.07, 0.14);
      }
    };
    seams(left, 14);
    seams(fly, 13);
    seams(fold, 17);
    seams([P(50, 36.6, 53.4), P(72.6, 32.1, 51.4), P(72.6, 79.1, 51.6), P(50, 71.2, 53.6)], 23);
    // bright rim, and the steep fold along the southern edge
    b.at(0, 0, 0, 0).ink(0xf1efe8, H.steel);
    for (const [q, d, h] of [
      [[P(22.6, 41.7, 61.2), P(35.9, 42.1, 61.8)], 0.6, 6],
      [[P(14.7, 41.7, 46.9), P(23, 41.9, 51.9)], 0.8, 3],
      [[P(35.9, 42.1, 61.8), P(50, 36.6, 53.4)], 1.2, 5],
      [[P(50, 36.6, 53.4), P(58.4, 32.4, 51.2)], 1.6, 3.6],
      [[P(58.4, 32.4, 51.2), P(72.6, 32.1, 51.4)], 1.4, 3],
    ]) {
      const [p, s] = q,
        a = Math.atan2(s[1] - p[1], s[0] - p[0]),
        o = (z) => [z[0] + Math.sin(a) * d, z[1] - Math.cos(a) * d, z[2] - h];
      face3(b, [o(p), o(s), s, p]);
      face3(b, [[p[0], p[1], p[2] - h], [s[0], s[1], s[2] - h], o(s), o(p)]); // prettier-ignore
    }
    for (const [p, s] of [[big[2], big[3]], [big[3], big[4]], [big[4], big[5]], [fold[2], fold[3]], [left[2], left[3]], [left[3], left[0]], [fly[1], fly[2]]]) bar(b, p, s, 0.3, 0.6); // prettier-ignore
    // a line of light under every edge draws the folded roof at night
    b.ink(0xffe2b4, H.neon);
    for (const [p, s] of [[fly[0], fly[1]], [fold[0], fold[1]], [big[0], big[1]], [big[1], big[2]], [big[2], big[3]], [big[3], big[4]], [big[4], big[5]], [left[0], left[1]], [left[3], left[0]], [left[2], left[3]]]) bar(b, [p[0], p[1], p[2] - 0.72], [s[0], s[1], s[2] - 0.72], 0.16); // prettier-ignore
    // raking columns along the east and over the canyon
    b.ink(0x3a4043, H.steel);
    for (let i = 0; i < 5; i++) {
      const v = 38 + i * 9;
      bar(b, P(72.2, v, 27), P(72.2, v - 4, 50.8), 0.5);
      bar(b, P(72.2, v, 27), P(72.2, v + 4, 50.8), 0.5);
    }
    for (let i = 0; i < 4; i++) bar(b, P(16.6, 44 + i * 8, 42), P(20, 44 + i * 8, 49), 0.4);
    // lamps in the soffit
    b.ink(0xfff0d8, H.lamp);
    for (let i = 0; i < 10; i++) b.at(...g(18.8, 43.6 + i * 2.7), g.a, 47.2).box(0, 0, 0, 0.3, 0.1, 1.4);
  });
  for (let i = 0; i < 8; i++) k.lamp(...g(72, 34 + i * 6), 50.4, { color: 0xffe2b8, size: 0.3, power: 2 });
  k.beacon(...g(23, 42), 61.4).beacon(...g(36, 69), 61);
}
// roof of the northern block: a sunk yard with chillers, louvred steps and a stair house
function yard(k, g, r) {
  const d = 32.4;
  k.solid((b) => {
    // the western wall stands higher and leans
    b.at(0, 0, 0, 0).ink(0xe6e2d8, H.white);
    plate(b, [g.at(25.4, 74, 36.2), g.at(27.2, 74, 36.2), g.at(27.4, 113.8, 34.8), g.at(25.4, 113.8, 34.8)], 1.6);
    for (let i = 0; i < 5; i++) b.at(...g(34.6, 86.5 + i * 1.9), g.a, d + i * 0.45).ink(i % 2 ? 0x3a3f41 : 0x2a2e30, H.grille).box(0, 0, 0, 13.4, 1, 1.8); // prettier-ignore
  });
  for (let i = 0; i < 4; i++)
    for (let j = 0; j < 3; j++) k.coolingCell(...g(31 + i * 2.7, 100 + j * 2.8), d, 2.3, { a: g.a, h: 2.4, color: 0xd9dad4 });
  for (let i = 0; i < 6; i++) for (let j = 0; j < 2; j++) k.part('vrf', ...g(30 + i * 1.7, 79 + j * 2), d, { a: g.a });
  k.stairHut(...g(33, 75.8), d, { a: g.a, L: 8, W: 3, H: 3 });
  k.duct([g(29, 97.4), g(41, 97.4)], d, { w: 1.4, h: 1.1 }).duct([g(30, 109.6), g(41, 109.6)], d, { w: 1 });
  k.tank(...g(39.4, 82), d, 1.1, 2.2);
  if (r.is(1)) k.part('cell', ...g(28.6, 111), d, {});
}
const esc = (k) =>
  k.prop(
    'sq-escalator',
    (b) => {
      // runs along x from the origin: 9.6 m long, 5.4 m up; steps between two glass sides with a line of light
      const a = Math.atan2(5.4, 9.6),
        L = hypot(5.4, 9.6);
      b.push().tilt(0, a);
      b.ink(0x2e3335, H.steel).box(L / 2, -0.95, 0, L, 0.85, 1.7);
      b.ink(0x6e7476, H.grille).box(L / 2, -0.1, 0, L, 0.08, 1);
      for (const s of [-1, 1]) {
        b.ink(0xffffff, H.neon).box(L / 2, -0.12, s * 0.87, L, 0.07, 0.03);
        b.ink(0x9fb4b4, H.pane).box(L / 2, -0.1, s * 0.66, L, 0.95, 0.03);
        b.ink(0x15181a, H.steel).box(L / 2, 0.84, s * 0.66, L, 0.09, 0.12);
      }
      b.pop();
      for (const [x, y] of [
        [-0.8, 0],
        [10.4, 5.4],
      ]) {
        // prettier-ignore
        b.ink(0x2e3335, H.steel).box(x, y - 0.5, 0, 1.8, 0.5, 1.7);
        for (const s of [-1, 1]) b.ink(0x15181a, H.steel).box(x, y + 0.84, s * 0.66, 1.8, 0.09, 0.12).ink(0x9fb4b4, H.pane).box(x, y, s * 0.66, 1.7, 0.85, 0.03); // prettier-ignore
      }
    },
    { range: 620, shade: 'box' },
  );
// ---- the canyon between bar and theatre: galleries on every floor, bridges, crossing escalators, hanging lamps, green ----
function canyon(k, g, r) {
  const E = esc(k),
    [u0, u1] = [17.2, 29];
  k.solid((b) => {
    for (let i = 1; i <= 5; i++) {
      const h = F[i];
      for (const [u, w, v0, v1] of [
        [u0 + 1.4, 2.8, 26, 94],
        [u1 - 1.2, 2.4, 38, 74],
      ]) {
        // prettier-ignore
        b.at(...g(u, (v0 + v1) / 2), g.a, h - 0.5).ink(0xb7b1a5, H.concrete).box(0, 0, 0, w, 0.5, v1 - v0);
        b.ink(0xffe6c2, H.lamp).box(u < 22 ? w / 2 - 0.1 : -w / 2 + 0.1, -0.03, 0, 0.1, 0.12, v1 - v0);
      }
      // bridges shift from floor to floor
      for (const v of [40 + ((i * 11) % 28), 78 + ((i * 5) % 12)]) b.at(...g((u0 + 26) / 2, v), g.a, h - 0.45).ink(0x474c4e, H.steel).box(0, 0, 0, 9.4, 0.45, 3); // prettier-ignore
    }
  });
  for (let i = 1; i <= 5; i++) {
    const h = F[i];
    k.fence([g(u0 + 2.8, 94), g(u0 + 2.8, 26)], h, { glass: true });
    k.fence([g(u1 - 2.4, 38), g(u1 - 2.4, 74)], h, { glass: true });
    for (let v = 28; v < 92; v += r.in(3, 7)) k.shrub(...g(u0 + 2.5, v), h - 0.1, r.in(0.8, 1.5));
    for (let v = 29; v < 90; v += 9.5) k.lamp(...g(u0 + 1.4, v), h + 4.4, { color: 0xffdca8, size: 0.16, power: 1.6 });
  }
  // two flights up the middle on every storey, zigzag
  for (let i = 0; i < 5; i++) {
    const s = i % 2 ? -1 : 1,
      v = i % 2 ? 60 : 48;
    for (const d of [0, 2.1])
      E(...g(21.9 + d, v), F[i] + (i ? 0 : 0.1), { a: g.a + (s * PI) / 2, size: [1.04, i ? 1 : 1.11, 1] });
  }
  for (const [u, v, a, i] of [[24.5, 29, PI / 2, 0], [22, 33, PI / 2, 1], [45.4, 108, -PI / 2, 0], [48, 108, -PI / 2, 0]]) E(...g(u, v), F[i] + 0.1, { a: g.a + a, size: [1, i ? 1 : 1.11, 1] }); // prettier-ignore
  for (let i = 0; i < 16; i++)
    k.lamp(...g(r.in(20.5, 26), r.in(40, 72)), r.in(14, 40), { color: r.pick([0xffc37a, 0xffe6c0]), size: 0.34, power: 2.4 });
  k.glow(...g(22.5, 32), 13, 0xffd8a4, 2.2)
    .glow(...g(22.5, 55), 14, 0xffd8a4, 2.2)
    .glow(...g(22, 84), 11, 0xffd8a4, 2);
  // shop signs along the galleries
  const wall = [g(u0, 26), g(u0, 94)];
  for (let i = 0; i < 26; i++) brand(k, r.pick(i % 3 ? STYLE : FOOD), 'long', { wall, t: 0.03 + (i % 13) * 0.077, h: F[floor(i / 13) + 1] + 4, w: 4.2, high: 0.62, out: 0.14, bright: 0.9 }); // prettier-ignore
  for (let i = 0; i < 9; i++)
    brand(k, r.pick(KEYS), 'blade', { wall, t: 0.02 + i * 0.12, h: F[1 + (i % 4)] + 0.8, high: 3.2, out: 0.1 });
}
// ---- terraces to the east, each floor shorter than the one below, under the lattice ----
function east(k, g, r) {
  const E = esc(k),
    W = 71.5,
    edge = [0, 97, 93.5, 89, 84.5, 80],
    v0 = 14,
    v1 = 99;
  k.tower(g.rect(W, v0, 95, 100), 0, 5.4, 'one-shops', { up: true, seed: 0.93, skip: [3], roof: false });
  k.tower(g.rect(W, 74, 73, 100), 5.4, 30, 'one-shops', { up: true, seed: 0.97, skip: [3], roof: false });
  k.solid((b) => {
    for (let i = 1; i <= 5; i++) {
      const w = edge[i] - W;
      b.at(...g(W + w / 2, (v0 + v1) / 2), g.a, F[i] - 0.6)
        .ink(0xb4aea2, H.concrete)
        .box(0, 0, 0, w, 0.6, v1 - v0);
      b.ink(0xffe6c2, H.lamp).box(w / 2 - 0.3, -0.04, 0, 0.12, 0.06, v1 - v0 - 1);
      b.ink(0x5a4a3a, H.steel).box(w / 2 - 0.5, 0.6, 0, 0.9, 0.55, v1 - v0 - 0.4); // trough for the hedge
      if (i < 5) for (let v = v0 + 6; v < v1; v += 11.8) b.at(...g(edge[i + 1] - 0.7, v), g.a, F[i]).ink(0x9d978b, H.concrete).loft([[0.36, 0], [0.36, F[i + 1] - F[i] - 0.6]], 10); // prettier-ignore
    }
    lattice(b, g);
  });
  for (let i = 1; i <= 5; i++) {
    const u = edge[i],
      h = F[i];
    for (let v = v0 + 0.8; v < v1; v += 1.5) r.is(0.86) && k.shrub(...g(u - 0.5, v), h + 0.4, r.in(0.8, 1.7));
    for (let v = v0 + 4; v < v1; v += r.in(9, 15)) k.tree(...g(u - 1.9, v), h, r.in(3.4, 5));
    k.fence([g(u - 0.1, v0), g(u - 0.1, v1)], h, { glass: true });
    for (let v = v0 + 3; v < v1 - 2; v += 6.2) k.lamp(...g(u - 2.6, v), h + 0.9, { color: 0xffd29a, size: 0.14, power: 1.3 });
    if (i < 5) for (let v = v0 + 5; v < v1 - 3; v += r.in(4.5, 9)) k.part('parasol', ...g(u - 3.4, v), h, { color: r.pick([0xf1e8d4, 0x3b6a5a, 0xf1e8d4, 0xd08a3a]), s: 0.85, a: r() * 3 }); // prettier-ignore
    k.glow(...g(u - 4, 30), 10, 0xffc488, 1.4, h + 0.08).glow(...g(u - 4, 62), 12, 0xffc488, 1.4, h + 0.08);
  }
  for (let i = 1; i < 5; i++) for (const d of [0, 2.1]) E(...g(W + 3.2 + d, i % 2 ? 40 : 68), F[i], { a: g.a + (i % 2 ? PI / 2 : -PI / 2), size: [1.04, 1, 1] }); // prettier-ignore
  const wall = [g(95, v0), g(95, 100)];
  for (let i = 0; i < 14; i++)
    brand(k, r.pick(i % 2 ? FOOD : STYLE), 'long', { wall, t: 0.04 + i * 0.071, h: 4.25, w: 5.2, out: 0.2, bright: 1 });
  const up = [g(W, 38), g(W, 99)];
  for (let i = 0; i < 12; i++) brand(k, r.pick(KEYS), i % 3 ? 'wide' : 'blade', { wall: up, t: 0.05 + i * 0.08, h: F[1 + (i % 4)] + (i % 3 ? 3.2 : 1), w: 4.6, high: i % 3 ? 1.15 : 3.2, out: i % 3 ? 0.2 : 0.1, bright: 0.9 }); // prettier-ignore
}
// steel bars like branches: a fan in the north, slanting rows in the south, all in one sloping plane carried by posts at the kerb
function lattice(b, g) {
  const H0 = (u, v) => 33 + ((u - 79) / 18) * 2.4 + (v > 88 ? (v - 88) * -0.05 : 0),
    P = (u, v) => g.at(u, v, H0(u, v)),
    line = (u0, v0, u1, v1, w = 0.42) => bar(b, P(u0, v0), P(u1, v1), w, w * 1.5);
  b.ink(0xc2beb2, H.flood); // lit from the terraces below
  for (const u of [94.6, 92.5, 90, 87.4, 84.6, 82]) line(80.4, 98, u, 56);
  for (const [u0, v0, u1, v1] of [[80, 90, 94.4, 77], [79.6, 78, 94, 89], [79.5, 70, 94.4, 62], [94.6, 94, 86, 98.6], [80, 84, 92, 98], [79.6, 62, 94.2, 73]]) line(u0, v0, u1, v1, 0.26); // prettier-ignore
  for (let i = 0; i < 17; i++) {
    const v = 58 - i * 2.6,
      t = min(1, (v - 13) / 23);
    if (t > 0.05) line(95.6, v, 95.6 - 16.6 * t, v - 23 * t);
    if (i > 5) line(79, v + 4.6, 79 + min(13, (i - 4) * 2.6), v + 4.6 - min(13, (i - 4) * 2.6) * 0.42, 0.24);
  }
  b.ink(0xcfcbc0, H.flood);
  line(79, 13, 80, 98.6, 0.7);
  line(80, 98.6, 95.8, 98.6, 0.6);
  line(80, 56, 95.8, 56, 0.6);
  bar(b, P(96.4, 7), P(96.4, 99), 0.8, 1);
  // white sail that closes the northern corner
  b.ink(0xf0eee7, H.white);
  plate(b, [g.at(79.8, 98.2, 33.6), g.at(95.6, 87.6, 35.4), g.at(95.6, 98.4, 34.8)], 0.4);
  b.ink(0x4a5052, H.steel);
  for (let v = 16; v < 100; v += 11.8) {
    bar(b, g.at(97.2, v, 0), g.at(96.6, v, 34.6), 0.55);
    bar(b, g.at(97.2, v, 22), P(90.5, v + 3), 0.3);
    bar(b, g.at(97.2, v, 22), P(90.5, v - 3), 0.3);
  }
  b.ink(0xfff0d8, H.lamp);
  for (let v = 12; v < 98; v += 2.9) b.at(...g(95.6, v), g.a, H0(95.6, v) - 0.7).box(0, 0, 0, 0.12, 0.1, 1.6);
}
// ---- the prow: black glass leaning back inside a heavy pale frame ----
function prow(k, g) {
  const lo = [g.at(79.2, 7.2, 21), g.at(99, 0.8, 21)],
    hi = [g.at(79, 14.4, 33.4), g.at(97, 7.4, 34.4)],
    base = g.poly([[80.6, 6.6], [98.4, 1], [98, 14], [80.6, 14]]); // prettier-ignore
  k.tower(base, 0, 21, 'one-black', { seed: 0.15, roof: false });
  k.surface((t, q) => { const m = (a, c, s) => a + (c - a) * s, p = lo[0].map((x, i) => m(x, lo[1][i], t)), s = hi[0].map((x, i) => m(x, hi[1][i], t)); return p.map((x, i) => m(x, s[i], q)); }, 4, 2, 'one-lean', { L: 20, y0: 21, H: 13, up: true, seed: 0.66 }); // prettier-ignore
  slopeWall(k, [lo[1][0], lo[1][1]], [hi[1][0], hi[1][1]], 21, 21.1, 34.4, 'one-black', { seed: 0.7 });
  slopeWall(k, [hi[0][0], hi[0][1]], [lo[0][0], lo[0][1]], 21, 33.4, 21.1, 'one-black', { seed: 0.71 });
  k.solid((b) => {
    b.ink(0xdedbd1, H.steel);
    for (const [p, q] of [[lo[0], lo[1]], [lo[1], hi[1]], [hi[1], hi[0]], [hi[0], lo[0]]]) bar(b, p, q, 1.3, 1.3); // prettier-ignore
    b.at(0, 0, 0, 0).ink(0x9b978c, H.steel);
    face3(b, [hi[0], hi[1], g.at(97, 15, 34.2), g.at(79, 22, 33.2)]);
    // comb of fins behind the top edge
    for (let i = 0; i < 22; i++) {
      const p = hi[0].map((x, j) => x + ((hi[1][j] - x) * (i + 0.5)) / 22);
      bar(b, [p[0], p[1], p[2] + 0.3], [...between([p[0], p[1]], g(88, 40), 0.1), p[2] + 0.3], 0.22, 0.7);
    }
    b.at(...g(89.5, 3.4), g.a - 0.3, 5.4)
      .ink(0xdedbd1, H.steel)
      .box(0, 0, 0.6, 19, 0.5, 4)
      .ink(0xffe6c2, H.lamp)
      .box(0, -0.05, 0.6, 17.6, 0.06, 0.3);
  });
  k.screen({ wall: [g(80.6, 6.4), g(98.4, 0.8)], h: 7.4, w: 16, high: 12, out: 0.6, power: 1.15, seed: 0.92 });
  k.sign({ text: 'SQUARE ONE', wall: [g(98.6, 1), g(98.2, 14)], h: 12, w: 10, high: 1.5, style: 'letters', out: 0.3 });
  poster(k, 'sole', { wall: [g(98.6, 1), g(98.2, 14)], h: 14.4, w: 12, out: 0.25 });
}
