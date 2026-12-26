// The lanes behind the road: Hansar with its planted slots, the hotel round two courts, the Courtyard under its solar roof,
// and the smaller blocks between them.
import { sin, cos, PI, RAD, mix, frame, moulding, chaikin, shopRow } from './tools.js';
const WHITE = 0xeceae3;
export function hansar(k) {
  const H = k.H,
    b = k.take(72);
  k.style({ name: 'hs-tower', from: 'condo-glass', bay: 1.7, floor: 3.72, corner: 0.3, crown: 1.2, side: 0.12, sill: 0.35, head: 0.4, wall: 0x80817b, trim: 0xa6a8a2, glass: 0x1e282b, slab: [0.45, 0.35], fins: [1, 0.1, 0.55], balcony: 0, rail: 'none', night: 'flat', room: 'flat', lit: 0.62, warm: 0.8, curtain: 0.6, dirt: 0.35, street: 'none', relief: { ac: 0, laundry: 0, plants: 0.6, dish: 0 } }); // prettier-ignore
  k.style({
    name: 'hs-screen',
    from: 'carpark',
    wall: 0x6e6f6a,
    floor: 3,
    bay: 2.6,
    louvres: [5, 0.08, 0.3],
    trim: 0x84857e,
    lit: 0.4,
    street: 'lobby',
    ground: 5,
  });
  k.style({ name: 'hs-pool', from: 'hs-tower', wall: 0x8d8e88, sill: 0.9, night: 'hotel', room: 'hotel', lit: 0.8, warm: 0.95 });
  const f = b.foot,
    F = frame(f[1][0], f[1][1], -9 * RAD), // south-west corner; u east, v north
    TOP = 173,
    ARM = 82;
  // car park wrapped in climbing plants on steel, white ribs between
  k.tower(f, 0, 31, 'hs-screen', { seed: 0.44, roof: { program: 'none', surface: 'roof-screed', beacons: false } });
  const w = Math.hypot(f[0][0] - f[1][0], f[0][1] - f[1][1]),
    W = frame(f[0][0], f[0][1], Math.atan2(f[1][1] - f[0][1], f[1][0] - f[0][0])); // u south along the west front, v towards the building
  const vine = k.prop('er-vine', (m) => {
    const r = k.U.rnd(2.2);
    m.ink(0xffffff, H.leaf);
    for (let i = 0; i < 26; i++) {
      const x = r.in(-1.2, 1.2), y = r.in(0, 6), s = r.in(0.5, 0.95); // prettier-ignore
      m.quad(m.P(x - s, y - s, 0.1 + r() * 0.3), m.P(x + s, y - s * 0.7, 0.1 + r() * 0.3), m.P(x + s * 0.8, y + s, r() * 0.3), m.P(x - s, y + s * 0.8, r() * 0.3));
    }
  }, { range: 700 }); // prettier-ignore
  const R = k.U.rnd(8.8);
  k.solid((m) => {
    m.ink(WHITE, H.white);
    for (let i = 0; i <= 17; i++) m.at(...W((i / 17) * w, -0.95), W.a, 5).box(0, 0, 0, 0.42, 27.4, 0.7);
    m.ink(0x5b5e5b, H.steel);
    for (let j = 0; j < 5; j++) m.at(...W(w / 2, -0.7), W.a, 6 + j * 6.2).box(0, 0, 0, w, 0.18, 0.2);
  });
  for (let i = 0; i < 17; i++)
    for (let j = 0; j < 5; j++) if (R() < 0.86) vine(...W(((i + 0.5) / 17) * w, -0.75), 4.6 + j * 5.3, { a: W.a, s: R.in(0.95, 1.15), color: R.pick([0x2c3a22, 0x334126, 0x283422, 0x3d4a2c]) }); // prettier-ignore
  // four slim towers round a core, tied by gardens in the air on every fifth floor
  const T = frame(1130.2, -427.6, -8.6 * RAD),
    cells = [[-15.4, 0.8, 13, 12], [-15.4, -14.8, 12.4, 13], [2.6, -15.6, 12.4, 13.2], [2.6, 1.6, 12, 12.4]]; // prettier-ignore
  cells.forEach(([u, v, l, d], i) => {
    const y = TOP - [0, 3.7, 0, 7.4][i];
    k.tower(T.rect(u, v, u + l, v + d), 30, y, 'hs-tower', {
      seed: 0.3 + i * 0.17,
      roof: { program: 'none', surface: 'roof-screed', parapet: 1.8, beacons: i % 2 === 0 },
    });
    const c = T(u + l / 2, v + d / 2);
    i % 2 ? k.plantRoom(...c, y - 1.6, { L: 6, W: 5, H: 3, a: T.a }) : k.liftOverrun(...c, y - 1.6, { L: 6, W: 5, H: 4, a: T.a });
    for (let j = 0; j < 5; j++) k.part('vrf', ...T(u + 1.8 + j * 1.6, v + 2), y - 1.6, { a: T.a });
    k.tank(...T(u + l - 2, v + d - 2), y - 1.6, 1.1, 2.2);
  });
  k.tower(T.rect(-3.4, -8, 3.4, 8), 30, TOP - 2, 'hs-screen', {
    up: true,
    seed: 0.2,
    tint: [0.7, 0.7, 0.7],
    roof: { program: 'none', beacons: false },
  });
  const gap = [[-9, -2, 5.6, 2.8], [8.8, -1, 5.6, 2.6], [-0.4, 9.4, 3, 3.6], [-0.4, -9.4, 3, 3.6]]; // prettier-ignore
  k.solid((m) => {
    for (let y = 48; y < TOP - 8; y += 18.6)
      for (const [u, v, l, d] of gap) m.at(...T(u, v), T.a, y).ink(0xb9b9b2, H.concrete).box(0, -0.5, 0, l * 2, 0.9, d * 1.9).ink(WHITE, H.white).box(0, 0.4, d * 0.95, l * 2, 0.7, 0.2).box(0, 0.4, -d * 0.95, l * 2, 0.7, 0.2); // prettier-ignore
  });
  for (let y = 48.4; y < TOP - 8; y += 18.6)
    for (const [u, v, l, d] of gap) {
      for (let i = 0; i < 5; i++) k.shrub(...T(u + R.in(-l, l) * 0.9, v + R.in(-d, d) * 0.8), y, R.in(1.2, 2.2));
      k.tree(...T(u, v), y, R.in(3.6, 5)).lamp(...T(u, v - d * 0.7), y + 0.6, { color: 0xbfe08a, size: 0.4, power: 1.4 });
    }
  // planted ledges hang between the ribs of the west and north fronts
  for (let y = 38; y < TOP - 4; y += 3.72)
    for (const [u, v] of [[-15.6, 4 + ((y * 7) % 5)], [-15.6, -11 + ((y * 5) % 7)], [-12 + ((y * 3) % 6), 13], [5 + ((y * 5) % 6), 14.2]]) if (R() < 0.62) k.shrub(...T(u, v), y, R.in(0.9, 1.5), R.pick([0x4b6b30, 0x3f5d2a, 0x587838])); // prettier-ignore
  // the lower arm: hotel rooms, a pool under white frames on its roof, plant behind
  const arm = [F(4, 0.4), F(72.6, 0.4), F(72.6, 13.4), F(4, 13.4)];
  k.tower(arm, 30, ARM, 'hs-pool', { seed: 0.82, roof: { program: 'none', surface: 'paving', parapet: 1.1, beacons: true } });
  const Y = ARM - 1.1;
  k.flat(F.rect(6, 5.4, 32, 11.6), Y + 0.5, 'er-pool').wall([F(6, 5.4), F(32, 5.4)], Y, Y + 0.7, 'coping', {
    up: true,
    blank: true,
    relief: false,
  });
  k.glow(...F(19, 8.4), 13, 0x4fc6de, 0.32, Y + 0.7);
  k.solid((m) => {
    m.ink(WHITE, H.white);
    for (let i = 0; i < 5; i++)
      m.at(...F(6 + i * 6.5, 8.4), F.a, Y)
        .box(0, 0, 4.4, 0.4, 5, 0.4)
        .box(0, 0, -4.4, 0.4, 5, 0.4)
        .box(0, 4.6, 0, 0.5, 0.45, 9.2);
    m.at(...F(19, 12.8), F.a, Y).box(0, 4.6, 0, 26.6, 0.45, 0.45);
    m.at(...F(27, 2.6), F.a, Y)
      .box(0, 2.8, 0, 11, 0.4, 4)
      .box(-5, 0, 0, 0.4, 2.8, 3.6)
      .box(5, 0, 0, 0.4, 2.8, 3.6);
  });
  for (let i = 0; i < 9; i++)
    k.part(i % 3 === 1 ? 'parasol' : 'lounger', ...F(7 + i * 1.7, 2.6), Y, { a: F.a + PI / 2, color: 0xe9e4d6 });
  for (let i = 0; i < 3; i++) k.coolingTower(...F(46 + i * 7.4, 4.6), Y, 1.9, { h: 3.6 });
  for (let i = 0; i < 24; i++)
    k.part(i % 5 ? 'vrf' : 'mushroom', ...F(37 + (i % 12) * 1.7, 9 + Math.floor(i / 12) * 1.7), Y, { a: F.a });
  k.plantRoom(...F(67, 7), Y, { L: 8, W: 8, H: 3.4, a: F.a, style: 'plant-concrete' }).pipes([F(42, 7.2), F(62, 7.2)], Y, { w: 1 }).tower(F.rect(35.4, 1, 36, 12.6), Y, Y + 4.4, 'blank-plaster', { up: true, blank: true, roof: { program: 'none', parapet: 0.1 } }); // prettier-ignore
  k.sign({ text: 'HANSAR', wall: [f[0], f[1]], t: 0.82, out: 1.4, h: 26, w: 9, high: 2, style: 'letters', color: 0xf4f0e2 });
  k.sign({
    text: 'HANSAR',
    wall: [F(4, 0.4), F(72, 0.4)],
    t: 0.12,
    out: 0.5,
    h: ARM - 4.6,
    w: 9,
    high: 1.9,
    style: 'letters',
    color: 0xf4f0e2,
  });
  k.glow(...W(12, -3), 7, 0xffd9a8, 1.8).glow(...W(40, -3), 7, 0xd8f0c0, 1.2);
}
export function courts(k) {
  const H = k.H,
    b = k.take(85);
  k.style({ name: 'ct-pale', from: 'hotel-grid', bay: 2.55, floor: 2.95, corner: 1.4, crown: 1.4, side: 0.72, sill: 0.75, head: 0.4, recess: 0.35, mat: 'plaster', joint: [0, 0], wall: 0xe7e2d6, trim: 0x8d8b84, slab: [0.2, 0.12], fins: [4, 0.9, 0.55], panes: [1, 1], lit: 0.6, warm: 0.85, dirt: 0.55, street: 'lobby', ground: 5, relief: { canopy: 0, ac: 0 } }); // prettier-ignore
  k.style({
    name: 'ct-court',
    from: 'ct-pale',
    bay: 2.4,
    fins: [0, 0, 0],
    slab: [0.35, 0.5],
    wall: 0xdad4c6,
    night: 'hotel',
    street: 'none',
    ground: 0,
  });
  const f = b.foot,
    F = frame(f[2][0], f[2][1], -8.4 * RAD), // u east, v north: 44 by 56.6
    Y = 90,
    d = Y - 1.2,
    wells = [F.rect(14.4, 9, 33, 22), F.rect(14.4, 34.6, 33, 47.4)];
  // two bars and a link: the link stands back from the road front, so the hotel reads as two houses from the west
  const plan = [F(0, 0), F(44, 0), F(44, 56.6), F(0, 56.6), F(0, 31.4), F(5.4, 31.4), F(5.4, 25.2), F(0, 25.2)];
  k.tower(plan, 0, Y, 'ct-pale', {
    seed: 0.61,
    roof: { program: 'none', surface: 'roof-screed', holes: wells, tint: [1.18, 1.16, 1.12] },
  });
  for (const q of wells) {
    k.wall([...q].reverse(), 5, Y, 'ct-court', { closed: true, up: true, seed: 0.3 });
    k.garden(q, 5, { trees: 0.05, shrubs: 0.25, grass: 'paving', tall: [4, 7] });
    k.glow(...F(23.7, q === wells[0] ? 15.5 : 41), 9, 0xffd9a8, 1, 5.3);
  }
  k.solid((m) => {
    m.ink(WHITE, H.white);
    // flat white bands: a wide coping, pavilions with raised edges at the corners of the eastern half
    m.at(0, 0, 0, 0);
    moulding(m, plan, Y - 0.4, [[0, 0], [0.7, 0.2], [0.7, 0.9], [-1, 1], [-1, 0]], { closed: true }); // prettier-ignore
    for (const q of wells)
      moulding(
        m,
        [...q].reverse(),
        Y - 0.8,
        [
          [0, 0],
          [0.4, 0],
          [0.4, 1.2],
          [-0.4, 1.2],
          [-0.4, 0],
        ],
        { closed: true },
      );
    for (const v of [4, 52.4]) m.at(...F(35.4, v), F.a, d).box(0, 0, 0, 15, 3.2, 6.6).box(0, 3.2, 0, 15.8, 0.5, 7.4).ink(0x5a5f60, H.grille).box(0, 1, 3.42, 12, 1.6, 0.1).ink(WHITE, H.white); // prettier-ignore
    // the white star sculpture over the entrance side
    const c = F(9.6, 28.4);
    m.at(...c, F.a, d);
    for (let i = 0; i < 9; i++) {
      const a = (i / 9) * 2 * PI,
        r = 3.4 + (i % 3) * 1.3;
      m.rod([0, 1, 0], [cos(a) * r, 2.2 + (i % 2) * 3.6, sin(a) * r], 0.62, 0.05, 5);
    }
    m.loft(
      [
        [1.6, 0],
        [1.3, 1.2],
        [0.2, 2.4],
      ],
      10,
    );
  });
  k.garden(F.rect(15.4, 24, 32, 32.6), d, { trees: 0.05, shrubs: 0.3, grass: 'er-lawn', tall: [3, 5] });
  k.sign({
    text: 'RATCHADAMRI COURT',
    wall: [F(0, 25), F(0, 0)],
    t: 0.5,
    out: 0.8,
    h: 84.6,
    w: 15,
    high: 1.6,
    style: 'letters',
    color: 0xfff0d6,
  });
  k.plantRoom(...F(39.4, 28.4), d, { L: 14, W: 6, H: 3.6, a: F.a + PI / 2, style: 'plant-concrete' });
  for (let i = 0; i < 4; i++) k.coolingCell(...F(39.4, 14 + i * 3.1), d, 2.8, { a: F.a });
  for (let i = 0; i < 14; i++) k.part(i % 4 ? 'vrf' : 'mushroom', ...F(4 + (i % 2) * 1.8, 4 + (i >> 1) * 2.6), d, { a: F.a });
  for (let i = 0; i < 12; i++) k.part('vrf', ...F(18 + (i % 6) * 1.7, 3 + Math.floor(i / 6) * 1.8), d, { a: F.a });
  k.duct([F(10, 36), F(10, 52)], d, { w: 1.2 }).pipes([F(4, 34), F(4, 52)], d, { w: 1 }).stairHut(...F(8, 20), d, { a: F.a }).tank(...F(18, 52.6), d, 1.4, 2.6).tank(...F(22, 52.6), d, 1.4, 2.6).dish(...F(26, 52.6), d, 1.5); // prettier-ignore
  k.mast(...F(39.4, 28.4), d + 3.6, 9)
    .beacon(...F(43, 1), Y + 1)
    .beacon(...F(43, 55.6), Y + 1, { phase: 0.5 });
  k.solid((m) => {
    m.at(...F(-2.6, 28.3), F.a, 0)
      .ink(WHITE, H.white)
      .box(0, 4.6, 0, 6.4, 0.7, 12)
      .box(-2.4, 0, -5, 0.5, 4.6, 0.5)
      .box(-2.4, 0, 5, 0.5, 4.6, 0.5);
  });
  k.glow(...F(-3, 28.3), 9, 0xffd9a8, 2.2);
}
export function courtyard(k) {
  const H = k.H,
    b = k.take(52),
    f = b.foot,
    F = frame(1205.7, -395.6, -8.2 * RAD), // south-west corner of the tower; u east, v north
    N = 38;
  k.style({ name: 'cy-white', from: 'condo-white', bay: 3.3, floor: 3.3, corner: 0.5, crown: 1.2, side: 0.55, sill: 0.4, head: 0.4, wall: 0xe9e7e0, trim: 0xa8432f, balcony: 0, rail: 'none', night: 'hotel', room: 'hotel', slab: [0.2, 0.15], fins: [2, 0.35, 0.3], lit: 0.75, warm: 0.85, street: 'none', relief: { ac: 0, laundry: 0, plants: 0, dish: 0 } }); // prettier-ignore
  k.style({ name: 'cy-low', from: 'block-ribbon', wall: 0xdcd7cb, floor: 4, ground: 5, street: 'mixed', dirt: 0.7 });
  // low buildings that fill the plot: a hall with the lobby, sheds, a white pavilion to the south
  k.tower([f[1], f[2], [1206.4, -421.6], [1212, -384], [1210.4, -362]], 0, 9, 'cy-low', { seed: 0.2, roof: { program: 'small', surface: 'roof-white', parapet: 0.8, beacons: false } }); // prettier-ignore
  k.tower([[1206.8, -404], [1206, -421.4], [1233.6, -425], [1236.4, -404.6]], 0, 12, 'cy-low', { seed: 0.7, roof: { program: 'none', surface: 'roof-white', beacons: false } }); // prettier-ignore
  k.garden(
    [
      [1210, -407],
      [1209.4, -418],
      [1219, -419.4],
      [1220, -408.4],
    ],
    10.9,
    { trees: 0.03, shrubs: 0.2, tall: [2.5, 4] },
  );
  for (let i = 0; i < 10; i++) k.part('vrf', 1223.6 + (i % 5) * 1.9, -409 - Math.floor(i / 5) * 2.2, 10.9, { a: F.a });
  k.plantRoom(1228, -418.6, 10.9, { L: 9, W: 5, H: 3, a: F.a }).coolingCell(1221.6, -413.6, 10.9, 2.6, { a: F.a });
  // the tower: a bar with a short wing each side
  const seed = 0.36,
    Y = 52;
  k.tower(
    F.poly([
      [0, 0],
      [20, 0],
      [20, 9],
      [33.4, 9],
      [33.4, 25],
      [20, 25],
      [20, N],
      [0, N],
    ]),
    0,
    Y,
    'cy-white',
    { seed, roof: { program: 'none', surface: 'roof-white', parapet: 1, beacons: true } },
  );
  k.tower(F.rect(-14, 11, 0.2, 29), 0, 45, 'cy-white', {
    skip: [1],
    seed,
    roof: { program: 'none', surface: 'paving', parapet: 1.1, beacons: false },
  });
  k.flat(F.rect(-11.4, 13, -2.4, 26.6), 44.2, 'er-pool').glow(...F(-7, 20), 8, 0x4fc6de, 0.32, 44.5);
  for (let i = 0; i < 5; i++) k.part('lounger', ...F(-1.4, 14 + i * 2.6), 43.9, { a: F.a });
  // solar panels in ten fields with white walks between them, stepped at the ends
  const h = Y - 0.7;
  for (let i = 0; i < 2; i++)
    for (let j = 0; j < 5; j++)
      k.solar(F.rect(1 + i * 9.4, 7 + j * 4.6, 9.4 + i * 9.4, 11 + j * 4.6), h, { a: F.a, pitch: 0.08 });
  for (const q of [[1, 2.6, 5, 6.2], [6.6, 1.2, 13.4, 3.6], [15, 2.6, 18.8, 6.2], [1, 30.6, 4, 34], [16, 30.6, 19, 34], [21, 18, 28, 23.8], [21, 10.4, 27, 16.4]]) k.solar(F.rect(...q), h, { a: F.a, pitch: 0.08 }); // prettier-ignore
  k.part('vrf', ...F(10, 33.4), h, { a: F.a })
    .part('vrf', ...F(30.6, 17), h, { a: F.a })
    .stairHut(...F(13.6, 35.4), h, { a: F.a });
  k.sign({
    text: 'COURTYARD',
    wall: [F(0, N), F(0, 0)],
    t: 0.12,
    out: 0.4,
    h: 47.6,
    w: 8,
    high: 1.7,
    style: 'letters',
    color: 0xffe2c0,
  });
  k.sign({
    text: 'COURTYARD',
    wall: [F(0, 0), F(20, 0)],
    t: 0.5,
    out: 0.4,
    h: 47.6,
    w: 12,
    high: 2,
    style: 'letters',
    color: 0xffe2c0,
  });
  shopRow(k, f[1], f[2], { seed: 7, h: 5, bay: 5.6 });
  k.sign({
    text: 'COURTYARD BANGKOK',
    wall: [f[1], f[2]],
    t: 0.3,
    out: 0.4,
    h: 7.6,
    w: 11,
    high: 1,
    style: 'letters',
    color: 0xffe2c0,
  });
}
// 51: a ten-storey block with a raised hall on the eastern half of its roof and a louvred southern end
export function annex(k) {
  const b = k.take(51),
    f = b.foot,
    F = frame(f[1][0], f[1][1], -8.1 * RAD); // u east 61, v north 49
  k.style({
    name: 'ax-body',
    from: 'block-ribbon',
    bay: 3,
    floor: 3.3,
    ground: 5,
    wall: 0xbfb8a8,
    trim: 0x7c7f7e,
    slab: [0.35, 0.35],
    street: 'mixed',
    night: 'office',
    room: 'office',
    lit: 0.9,
    dirt: 0.8,
  });
  k.style({
    name: 'ax-louvre',
    from: 'carpark',
    wall: 0x8e9290,
    floor: 3.3,
    louvres: [7, 0.1, 0.3],
    trim: 0x9ca09c,
    lit: 0.35,
    street: 'park',
  });
  k.tower(F.rect(0, 16, 61, 48.9), 0, 34, 'ax-body', { seed: 0.3, roof: { program: 'none', surface: 'roof-gravel' } });
  k.tower(F.rect(0, 0, 61, 16), 0, 30, 'ax-louvre', {
    skip: [2],
    seed: 0.5,
    roof: { program: 'none', surface: 'roof-screed', beacons: false },
  });
  k.tower(F.rect(30, 20, 58, 46), 33, 38.6, 'blank-plaster', {
    up: true,
    blank: true,
    roof: { program: 'none', surface: 'roof-screed', parapet: 0.6, beacons: true, tint: [1.12, 1.1, 1.06] },
  });
  for (let i = 0; i < 4; i++) k.coolingTower(...F(6 + (i % 2) * 6.4, 24 + (i >> 1) * 6.6), 33, 2.5, { h: 4.4 });
  k.plantRoom(...F(22, 24), 33, { L: 11, W: 6, H: 4, a: F.a, style: 'plant-concrete' })
    .chiller(...F(21, 33), 33, { a: F.a })
    .chiller(...F(21, 37), 33, { a: F.a });
  k.duct([F(14, 41), F(28, 41)], 33, { w: 1.3 })
    .pipes([F(16, 21), F(16, 44)], 33, { w: 1 })
    .stairHut(...F(4, 45), 33, { a: F.a })
    .tank(...F(10, 45), 33, 1.5, 3)
    .tank(...F(14, 45.4), 33, 1.5, 3);
  for (let i = 0; i < 8; i++) k.part('hatch', ...F(34 + (i % 4) * 6, 26 + (i >> 2) * 12), 38, { a: F.a, s: 1.5 });
  for (let i = 0; i < 16; i++) k.part(i % 3 ? 'vrf' : 'turbine', ...F(4 + i * 3.4, 6 + (i % 2) * 4), 29, { a: F.a });
  k.mast(...F(44, 33), 38, 10);
  shopRow(k, f[1], f[2], { seed: 3, bay: 5.2 });
  shopRow(k, f[0], f[1], { seed: 5, bay: 5.2 });
}
// 126: the plan data give it twenty-one storeys; kept as a plain modern hotel with a planted deck
export function residence(k) {
  const H = k.H,
    b = k.take(126),
    f = b.foot,
    F = frame(f[2][0], f[2][1], -8.6 * RAD), // u east 37.6, v north 40.6
    Y = 74;
  k.style({ name: 'rs-body', from: 'hotel-grid', bay: 3.5, floor: 3.35, corner: 0.6, crown: 1.4, side: 0.35, sill: 0.3, head: 0.5, recess: 0.45, mat: 'plaster', joint: [0, 0], wall: 0x55504a, trim: 0x6f604a, glass: 0x202a2e, slab: [0.35, 0.6], fins: [1, 0.12, 0.55], pattern: 'alternate', lit: 0.68, warm: 0.95, street: 'none', relief: { canopy: 0 } }); // prettier-ignore
  k.style({
    name: 'rs-low',
    from: 'gh-podium',
    wall: 0x8c867b,
    bay: 3.6,
    floor: 4.4,
    side: 0.4,
    fins: [1, 0.2, 0.4],
    trim: 0x75664e,
  });
  k.tower(f, 0, 14, 'rs-low', { seed: 0.31, roof: { program: 'none', deck: 13, surface: 'er-deck', beacons: false } });
  k.tower(F.rect(3, 16, 34.6, 34), 13, Y, 'rs-body', {
    seed: 0.92,
    roof: { program: 'none', surface: 'roof-screed', parapet: 1.5 },
  });
  k.tower(F.rect(10, 20, 27, 30), Y - 1.5, Y + 4.6, 'plant-louvre', {
    up: true,
    tint: [0.75, 0.68, 0.6],
    roof: { program: 'small', parapet: 0.6, beacons: false },
  });
  k.solid((m) => {
    m.at(0, 0, 0, 0).ink(0x7c6b50, H.metal);
    moulding(m, F.rect(3, 16, 34.6, 34), Y - 0.5, [[0, 0], [0.7, 0.2], [0.7, 0.7], [0, 0.9]], { closed: true }); // prettier-ignore
  });
  for (let i = 0; i < 6; i++) k.part('vrf', ...F(5 + (i % 2) * 1.6, 19 + (i >> 1) * 2), Y - 1.5, { a: F.a });
  k.coolingCell(...F(30.6, 21), Y - 1.5, 2.8, { a: F.a })
    .coolingCell(...F(30.6, 24.4), Y - 1.5, 2.8, { a: F.a })
    .stairHut(...F(30.4, 30.6), Y - 1.5, { a: F.a });
  shopRow(k, f[2], f[3], { seed: 6, h: 6, bay: 5.4 });
  k.flat(F.rect(6, 3, 26, 9), 13.12, 'er-pool').glow(...F(16, 6), 10, 0x4fc6de, 0.29, 13.4);
  for (let i = 0; i < 8; i++)
    k.part(i % 3 === 1 ? 'parasol' : 'lounger', ...F(6 + i * 2.6, 11.6), 13, { a: F.a + PI / 2, color: 0xe8dfcb });
  for (let i = 0; i < 9; i++)
    i % 3 ? k.shrub(...F(31 + (i % 2) * 2, 1.6 + i * 1.4), 13, 1.5) : k.palm(...F(32, 1.6 + i * 1.4), 13, 5);
}
// not in the list of plans: a broad five-storey house with a drum front towards the tower garden, east of Magnolias; the tennis deck on the
// podium's garden side; and the plant house between them (370)
export function drum(k) {
  const H = k.H;
  k.style({
    name: 'dr-wall',
    from: 'block-ribbon',
    bay: 3.2,
    floor: 4.2,
    ground: 5,
    crown: 1.4,
    wall: 0xc9c4b7,
    trim: 0x8a8d8c,
    slab: [0.5, 0.45],
    street: 'mixed',
    night: 'office',
    room: 'office',
    lit: 0.9,
    dirt: 0.7,
  });
  k.style({
    name: 'dr-drum',
    from: 'mall-glass',
    bay: 2.2,
    floor: 4.6,
    ground: 5,
    crown: 1.2,
    wall: 0x2f373a,
    glass: 0x24343b,
    trim: 0xe2e0d8,
    fins: [2, 0.14, 0.4],
    slab: [0.6, 0.5],
    street: 'lobby',
    lit: 1.1,
    warm: 0.7,
  });
  const F = frame(1194, -262.2, -8.6 * RAD), // u east, v north
    Y = 34,
    bow = Array.from({ length: 13 }, (_, i) => F(-1.4 - sin((i / 12) * PI) * 15.4, 25.4 - (i / 12) * 25.4));
  k.tower([...bow, F(49, 0), F(49, 25.8), F(3, 25.8)], 0, Y, 'dr-wall', { styles: Object.fromEntries(bow.slice(0, -1).map((_, i) => [i, 'dr-drum'])), smooth: 30, seed: 0.41, roof: { program: 'none', surface: 'roof-dark', deck: Y - 1, beacons: false } }); // prettier-ignore
  k.solid((m) => {
    m.at(0, 0, 0, 0).ink(WHITE, H.white);
    moulding(m, bow, Y - 0.6, [
      [0, 0],
      [0.9, 0.2],
      [0.9, 1.5],
      [-0.7, 1.5],
      [-0.7, -0.2],
    ]);
    // the inner white line of the terrace
    const inner = bow.map((p, i) => { const q = F(4, 12.8); return [mix(p[0], q[0], 0.36), mix(p[1], q[1], 0.3)]; }); // prettier-ignore
    moulding(m, inner, Y - 1, [
      [0, 0],
      [0.4, 0],
      [0.4, 1.2],
      [-0.2, 1.2],
      [-0.2, 0],
    ]);
    m.at(...F(9.4, 12.9), F.a, Y - 1)
      .box(-3.4, 0, 0, 0.5, 2.2, 23.6)
      .box(3.6, 0, 0, 0.5, 2.2, 23.6)
      .box(0, 0, 11.6, 7.4, 2.2, 0.5)
      .box(0, 0, -11.6, 7.4, 2.2, 0.5);
  });
  for (let i = 0; i < 7; i++) k.coolingCell(...F(9.4, 3 + i * 3.3), Y - 1, 2.8, { a: F.a });
  k.tower(F.rect(15, 1, 45.4, 24.8), Y - 1, Y + 1, 'blank-metal', { up: true, blank: true, relief: false, roof: { program: 'none', parapet: 0.05, surface: 'roof-sheet', beacons: false, tint: [1.35, 1.36, 1.34] } }); // prettier-ignore
  k.tower(F.rect(45.8, 0.4, 48.6, 25.4), Y - 1, Y + 2.4, 'blank-plaster', {
    up: true,
    blank: true,
    tint: [1.2, 1.2, 1.2],
    roof: { program: 'none', parapet: 0.1, surface: 'roof-white', beacons: false },
  });
  for (let i = 0; i < 5; i++) k.part('turbine', ...F(19 + i * 5.6, 13), Y + 1.05, { s: 1.4 });
  for (let i = 0; i < 6; i++)
    k.part(i % 2 ? 'parasol' : 'planter', ...F(-9 + (i % 3) * 3.4, 10 + (i >> 1) * 3.4), Y - 1, { color: 0xe9e4d6 });
  // tennis deck
  const T = frame(1096.4, -203.4, -9 * RAD);
  k.tower(T.rect(0, 0, 26.6, 18.4), 0, 10, 'gc-park', {
    seed: 0.7,
    roof: { program: 'none', surface: 'roof-green', parapet: 0.4, beacons: false, tint: [0.72, 1.02, 0.86] },
  });
  k.flat(T.rect(3.6, 3.4, 23, 15), 9.66, 'roof-green', { tint: [1.35, 0.72, 0.6] });
  k.solid((m) => {
    m.at(...T(13.3, 9.2), T.a, 9.68).ink(0xf4f3ee, H.plain);
    for (const [x, z, l, w] of [[0, 5.48, 23.4, 0.1], [0, -5.48, 23.4, 0.1], [0, 4.1, 23.4, 0.08], [0, -4.1, 23.4, 0.08], [11.7, 0, 0.1, 11], [-11.7, 0, 0.1, 11], [6.4, 0, 0.08, 8.2], [-6.4, 0, 0.08, 8.2], [0, 0, 12.8, 0.08]]) m.box(x, 0, z, l * 0.82, 0.02, w); // prettier-ignore
    m.ink(0x2c3230, H.bars).box(0, 0, 0, 0.05, 1, 10.6);
    m.ink(0x4c5a52, H.wire);
    for (const s of [-1, 1]) m.box(0, 0, s * 8.8, 26, 3.4, 0.05).box(s * 13, 0, 0, 0.05, 3.4, 17.6);
  });
  for (const [u, v] of [[1, 1], [25.6, 1], [1, 17.4], [25.6, 17.4]]) k.part('mast', ...T(u, v), 9.6, { s: 0.6 }).lamp(...T(u, v), 16, { color: 0xf0f6ff, size: 0.5, power: 2.6 }); // prettier-ignore
  // plant house
  const b = k.take(370),
    f = b.foot;
  k.tower(f, 0, 11, 'plant-concrete', { seed: 0.4, roof: { program: 'none', deck: 10, surface: 'roof-screed', beacons: false } });
  k.coolingTower(1133.8, -191.4, 10, 3.1, { h: 5 })
    .coolingTower(1135.6, -198.6, 10, 3.1, { h: 5 })
    .pipes(
      [
        [1129.4, -190],
        [1131, -200],
      ],
      10,
      { w: 1.3 },
    )
    .chiller(1131.6, -205.4, 10, { a: T.a });
  // fountain court and clipped trees between the tower and this house
  const G = [[1129.6, -226.8], [1127.4, -246.6], [1167, -253.4], [1169.6, -233]]; // prettier-ignore
  k.flat(G, 0.17, 'paving', { a: T.a, tint: [0.88, 0.86, 0.82] });
  for (let i = 0; i < 14; i++) k.tree(1132 + (i % 7) * 5, -229.4 - (i % 7) * 0.8 - Math.floor(i / 7) * 16, 0.17, 5.5 + (i % 3));
  k.flat(
    k.U.ccw(
      chaikin(
        [
          [1138, -234],
          [1138, -242],
          [1156, -245],
          [1157, -237],
        ],
        2,
      ),
    ),
    0.3,
    'er-pool',
  ).glow(1147, -239.6, 6, 0x7fd0e0, 0.22, 0.5);
}
// two pale houses joined in an L behind the courts, and the bare stair tower on the plot next to the residence
export function terrace(k) {
  const b = k.take(413),
    f = b.foot,
    A = -8.8 * RAD;
  k.style({
    name: 'te-white',
    from: 'condo-white',
    bay: 3.4,
    floor: 3.2,
    wall: 0xe4e0d6,
    balcony: 1,
    rail: 'solid',
    ground: 4,
    street: 'shutter',
    dirt: 0.8,
  });
  k.tower(f, 0, 30, 'te-white', { seed: 0.44, roof: { program: 'none', surface: 'roof-white', parapet: 1.1, beacons: false } });
  k.plantRoom(1164, -440, 28.9, { L: 7, W: 4, H: 3, a: A, style: 'plant-concrete' })
    .tank(1171, -443, 28.9, 1.2, 2.4)
    .tank(1174, -443.6, 28.9, 1.2, 2.4);
  for (let i = 0; i < 6; i++) k.part('vrf', 1161.6 + (i % 2) * 1.6, -425 - (i >> 1) * 2.4, 28.9, { a: A });
  k.tower(k.take(534).foot, 0, 24, 'te-white', {
    seed: 0.2,
    tint: [0.95, 0.93, 0.9],
    roof: { program: 'small', surface: 'roof-sheet', parapet: 0.6, beacons: false },
  });
  shopRow(k, f[5], f[0], { seed: 8, h: 4, bay: 4.4 });
  shopRow(k, k.b(534).foot[0], k.b(534).foot[1], { seed: 9, h: 4, bay: 4 });
  // the car lift: ribbed metal, a strip of landing windows on every side, a roller door at the foot
  k.style({ name: 'te-lift', from: 'hotel-grid', bay: 7, floor: 3.6, corner: 0, crown: 2.2, side: 2.7, sill: 1, head: 0.7, recess: 0.15, panes: [1, 2], mat: 'metal', joint: [0.9, 3.6], wall: 0xa9adab, trim: 0x5d6466, glass: 0x27343a, slab: [0.16, 0.12], fins: [0, 0, 0], street: 'shutter', ground: 4.4, streetBay: 3.4, room: 'park', night: 'office', lit: 0.7, warm: 0.2, dirt: 0.6, relief: { canopy: 0, ac: 0, laundry: 0 } }); // prettier-ignore
  k.tower(k.take(1178).foot, 0, 36.5, 'te-lift', { seed: 0.3, roof: { program: 'small', parapet: 0.8, beacons: true } });
}
