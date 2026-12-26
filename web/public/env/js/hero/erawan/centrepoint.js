// The two Grande Centre Point hotels. Ratchadamri (197 m): white slabs of staggered balconies stepping up towards a round corner tower with
// ribs on every floor and a faceted cap. Prestige (160 m): a thin slab on the road, five dark bays between pale piers, stepped at the top.
import { sin, cos, PI, RAD, mix, frame, moulding, panel, tri } from './tools.js';
const WHITE = 0xf0efea,
  NORTH_TOP = 147;
export function ratchadamri(k) {
  const H = k.H,
    b = k.take(56);
  k.style({ name: 'gc-balcony', from: 'condo-white', bay: 3.35, floor: 3.42, corner: 0.5, crown: 1, wall: 0xe9e7e0, trim: 0xb9bab6, glass: 0x232c31, balcony: 1.15, rail: 'solid', railH: 0.95, pattern: 'stagger', side: 0.3, sill: 0.1, head: 0.35, night: 'hotel', room: 'hotel', lit: 0.62, warm: 0.9, dirt: 0.35, street: 'none' }); // prettier-ignore
  k.style({ name: 'gc-dots', from: 'hotel-grid', bay: 2.6, floor: 3.42, corner: 0.8, crown: 1, wall: 0xdddad2, trim: 0x77797a, side: 0.62, sill: 0.95, head: 0.55, mat: 'plaster', joint: [0, 0], slab: [0.25, 0.2], fins: [3, 0.3, 0.3], lit: 0.58, warm: 0.9, dirt: 0.5, street: 'none', pattern: 'widths', relief: { canopy: 0 } }); // prettier-ignore
  k.style({ name: 'gc-ribs', from: 'hotel-glass', bay: 2.2, floor: 3.42, corner: 0, crown: 0.4, side: 0.08, sill: 0.7, head: 0.3, wall: 0x9a9c9b, trim: 0xd7d8d5, glass: 0x1b2429, slab: [0, 0], lit: 0.85, warm: 0.9, curtain: 0.7, street: 'none', relief: { canopy: 0 } }); // prettier-ignore
  k.style({
    name: 'gc-drum',
    from: 'gc-ribs',
    wall: 0xd2d0c8,
    side: 0.5,
    sill: 1.1,
    head: 0.9,
    bay: 2.8,
    mat: 'metal',
    joint: [1.4, 1.7],
  });
  k.style({ name: 'gc-podium', from: 'mall-glass', bay: 3.4, floor: 4.4, ground: 6, crown: 1.4, wall: 0xdcd6c9, glass: 0x26343a, trim: 0xcfc9ba, fins: [1, 0.3, 0.4], slab: [0.7, 0.3], street: 'shop', streetBay: 5.4, lit: 1.1, warm: 0.85 }); // prettier-ignore
  k.style({
    name: 'gc-park',
    from: 'carpark',
    wall: 0xcfcbc1,
    floor: 3.1,
    louvres: [8, 0.07, 0.25],
    trim: 0xa8a7a2,
    lit: 0.3,
    street: 'shutter',
  });
  const f = b.foot,
    A = -8.4 * RAD,
    W = [[1092.34, -261.4], [1091.08, -269.71], [1089.15, -282.56], [1086.69, -298.97]]; // prettier-ignore
  // podium
  const garden = [[1111.4, -288], [1112, -297.6], [1133.4, -300.8], [1136.6, -269.4], [1113.6, -266]]; // prettier-ignore
  k.tower(f, 0, 30, 'gc-park', { styles: { 1: 'gc-podium', 2: 'gc-podium', 3: 'gc-podium', 4: 'gc-podium', 5: 'gc-podium', 6: 'gc-podium', 7: 'gc-podium', 8: 'gc-podium', 9: 'gc-podium' }, seed: 0.2, roof: { deck: 28.8, program: 'none', surface: 'er-deck', beacons: false } }); // prettier-ignore
  // the lower north wing, the main slab, the wing behind it
  const n2 = [W[1], W[2], [1108.76, -285.47], [1110.69, -272.61]],
    main = [W[2], W[3], [1085.54, -306.56], [1091.27, -314.05], [1098.74, -315.15], [1115.94, -317.71], [1118.7, -299.37], [1106.92, -297.62], [1108.76, -285.47]], // prettier-ignore
    back = [
      [1118.7, -299.37],
      [1115.94, -317.71],
      [1130.04, -319.81],
      [1130.64, -315.82],
      [1132.8, -301.47],
    ];
  // plant hall with a dark ribbed roof along the north edge of the podium
  const shed = [[1093.4, -262], [1092.2, -269.2], [1110.8, -272], [1135.8, -275.8], [1136.6, -268.6]]; // prettier-ignore
  k.tower(shed, 28.8, 32.4, 'plant-louvre', { tint: [0.8, 0.8, 0.78], roof: { program: 'none', parapet: 0.25, surface: 'roof-sheet', tint: [0.42, 0.43, 0.45], beacons: false } }); // prettier-ignore
  k.tower(n2, 28, NORTH_TOP, 'gc-dots', {
    styles: { 0: 'gc-balcony' },
    skip: [1],
    seed: 0.34,
    roof: { program: 'none', surface: 'roof-dark', parapet: 1.3, beacons: false },
  });
  k.tower(main, 28, 172, 'gc-dots', { styles: { 0: 'gc-balcony', 1: 'gc-ribs', 2: 'gc-ribs', 3: 'gc-ribs', 4: 'gc-balcony' }, seed: 0.34, roof: { program: 'none', surface: 'roof-screed', parapet: 1.3, beacons: false } }); // prettier-ignore
  k.tower(back, 28, 145, 'gc-balcony', {
    styles: { 2: 'gc-dots', 3: 'gc-dots', 4: 'gc-dots' },
    skip: [0],
    seed: 0.34,
    roof: { program: 'none', surface: 'roof-screed', parapet: 1.3 },
  });
  // white piers that run the whole height and tie the balconies together
  k.solid((m) => {
    m.ink(WHITE, H.white);
    const pier = (p, q, t, y, w = 1.1) => {
      const a = Math.atan2(q[1] - p[1], q[0] - p[0]);
      m.at(mix(p[0], q[0], t) + sin(a) * 0.55, mix(p[1], q[1], t) - cos(a) * 0.55, a, 28).box(0, 0, 0, w, y - 28 + 1.6, 1.9);
    };
    pier(W[1], W[2], 0.03, NORTH_TOP, 1.6);
    pier(W[2], W[3], 0.02, 172, 1.6);
    pier(W[2], W[3], 0.5, 172, 1.3);
    pier(W[2], W[3], 0.98, 172, 1.3);
    for (const t of [0.03, 0.34, 0.66, 0.97]) pier([1098.74, -315.15], [1115.94, -317.71], t, 172);
    for (const t of [0.04, 0.5, 0.96]) pier([1115.94, -317.71], [1130.04, -319.81], t, 145);
  });
  // the round corner: ribs from the podium to the crown
  const C = [1096.4, -304.2],
    R = 10.7,
    from = 178 * RAD,
    to = 290 * RAD,
    arc = (r, a0 = from, a1 = to, n = 18) =>
      Array.from({ length: n + 1 }, (_, i) => mix(a0, a1, i / n)).map((a) => [C[0] + cos(a) * r, C[1] + sin(a) * r]);
  k.wall(arc(R), 6, 172, 'gc-ribs', { seed: 0.52 });
  // the shaft ends in a low lid; the drum of the cap stands further in, on the roof of the slab
  k.tower(k.U.circle(...C, R - 0.3, 32), 171, 174.6, 'gc-drum', { roof: { program: 'none', parapet: 0.3, surface: 'roof-white', beacons: false }, seed: 0.52 }); // prettier-ignore
  const D = [1097, -300.8],
    S = [D[0] + 0.9, D[1] - 0.9],
    EAVE = 176.6,
    NECK = 187.2;
  k.tower(k.U.circle(...D, 9.4, 8), 170.7, EAVE, 'gc-drum', { roof: false, seed: 0.52, smooth: 5, up: true });
  k.solid((m) => {
    m.at(0, 0, 0, 0).ink(WHITE, H.white);
    const P = arc(R - 0.2, from, to, 14);
    for (let i = 0; i < 40; i++) moulding(m, P, 28.6 + i * 3.42, [[0, 0], [1, 0], [1.05, 0.62], [0, 0.9]]); // prettier-ignore
    // cap: eight steep pale facets with raised seams, and a small lantern
    m.ink(0xe3e0d4, H.washed);
    const E = k.U.circle(...D, 9.6, 8),
      Q = k.U.circle(...S, 3, 8);
    for (let i = 0; i < 8; i++) {
      const j = (i + 1) % 8;
      panel(m, [...E[i], EAVE + 1], [...E[j], EAVE + 1], [...Q[j], NECK], [...Q[i], NECK]);
    }
    m.ink(0xcfccc0, H.clean);
    for (let i = 0; i < 8; i++) m.rod([E[i][0], EAVE + 1, -E[i][1]], [Q[i][0], NECK, -Q[i][1]], 0.2, 0.16, 4);
    moulding(m, E, EAVE - 0.2, [[0, 0], [0.9, 0.1], [0.9, 1], [0, 1.25]], { closed: true }); // prettier-ignore
    m.ink(0xe3e0d4, H.washed);
    moulding(m, Q, NECK, [[-0.2, 0], [-0.2, 2], [0.4, 2.1], [0.4, 2.7]], { closed: true }); // prettier-ignore
    for (let i = 0; i < 8; i++) tri(m, [...Q[i], NECK + 2.6], [...Q[(i + 1) % 8], NECK + 2.6], [...S, NECK + 4.6]);
    m.ink(0x4a3a24, H.neon);
    moulding(m, E, EAVE - 0.35, [[0.2, 0], [0.85, 0]], { closed: true }); // prettier-ignore
  });
  k.mast(...S, NECK + 4, 7, { color: 0xd8dadc }).beacon(...S, NECK + 11.4, { size: 0.9, period: 1.6 });
  for (let i = 0; i < 8; i++)
    k.lamp(D[0] + cos((i + 0.5) * 0.785) * 10, D[1] + sin((i + 0.5) * 0.785) * 10, EAVE + 1.2, {
      color: 0xffdca6,
      size: 0.35,
      power: 2,
    });
  // roofs
  const T = frame(1098, -286.6, A);
  k.coolingTower(...T(-2.4, -1.2), 170.7, 2, { h: 3.6 }).coolingTower(...T(3.2, -0.8), 170.7, 2, { h: 3.6 });
  k.plantRoom(...T(11.6, -1.6), 170.7, { L: 8, W: 5, H: 3.4, a: A, style: 'plant-concrete' }).liftOverrun(...T(16, -12.4), 170.7, { L: 5, W: 8, H: 5, a: A }); // prettier-ignore
  k.coolingCell(...T(15.6, -19.4), 170.7, 2.8, { a: A }).coolingCell(...T(15.6, -23), 170.7, 2.8, { a: A });
  for (let i = 0; i < 10; i++) k.part('vrf', ...T(4 + (i % 5) * 1.6, -27 + Math.floor(i / 5) * 1.6), 170.7, { a: A });
  k.pipes([T(5.6, 1.4), T(15, 1.4)], 170.7, { w: 0.9 }).tank(...T(-5.6, -4.4), 170.7, 1.2, 2.4);
  k.plantRoom(1121, -309, 143.7, { L: 7, W: 9, H: 3.8, a: A }).coolingCell(1127.6, -305.4, 143.7, 3, { a: A }).coolingCell(1127, -309.4, 143.7, 3, { a: A }).stairHut(1125, -316, 143.7, { a: A }); // prettier-ignore
  k.liftOverrun(1105, -277.4, NORTH_TOP - 1.3, { L: 5, W: 5, H: 3.4, a: A }).dish(1096, -275, NORTH_TOP - 1.3, 1.4);
  // podium garden with the pool, along the east side
  k.flat(garden, 28.85, 'paving', { a: A, tint: [0.92, 0.84, 0.74] });
  const pool = frame(1118, -294.5, A);
  k.flat(pool.rect(-1, -1, 13, 21), 28.92, 'coping')
    .flat(pool.rect(0, 0, 12, 20), 29.02, 'er-pool')
    .glow(...pool(6, 10), 11, 0x52c8dc, 0.27, 29.2);
  for (let i = 0; i < 8; i++)
    k.part(i % 3 === 1 ? 'parasol' : 'lounger', ...pool(-3, 1 + i * 2.4), 28.9, { a: A, color: 0xf0ead9 });
  for (let i = 0; i < 9; i++) k.palm(...pool(15.6 + (i % 2), i * 2.3), 28.9, 4.5 + (i % 3));
  k.fence(
    [
      [1141.4, -268],
      [1134.6, -315.6],
    ],
    28.9,
    { glass: true },
  );
  k.sign({
    text: 'GRANDE CENTRE POINT',
    wall: [W[2], W[3]],
    t: 0.52,
    out: 1.7,
    h: 164,
    w: 14,
    high: 2,
    style: 'letters',
    color: 0xfff4da,
  });
  k.sign({
    text: 'GRANDE CENTRE POINT',
    wall: [
      [1098.74, -315.15],
      [1115.94, -317.71],
    ],
    t: 0.5,
    out: 1.7,
    h: 164,
    w: 14,
    high: 1.8,
    style: 'letters',
    color: 0xfff4da,
  });
  k.sign({
    text: 'GRANDE CENTRE POINT RATCHADAMRI',
    wall: [f[4], f[6]],
    t: 0.5,
    out: 0.6,
    h: 6.4,
    w: 15,
    high: 0.9,
    style: 'letters',
    color: 0xfff0d0,
  });
  k.glow(1084, -290, 10, 0xffdca8, 1.8);
}
export function prestige(k) {
  const H = k.H,
    b = k.take(67);
  for (const i of [711, 750, 857]) k.take(i); // the old shophouses made way for it
  const F = frame(1023, -306.1, -7.8 * RAD), // u east, v north; the road is to the west
    L = 53;
  k.style({ name: 'gp-glass', from: 'office-dark', bay: 1.55, floor: 3.55, corner: 0, crown: 0.6, side: 0.04, sill: 0.62, head: 0.06, glass: 0x13191c, wall: 0x1d2325, trim: 0x8c7a56, fins: [0, 0, 0], slab: [0.12, 0.1], shine: 0.34, night: 'hotel', room: 'hotel', roomBays: 2, curtain: 0.8, lit: 0.68, warm: 0.95, street: 'none', top: 'plain' }); // prettier-ignore
  k.style({ name: 'gp-stone', from: 'hotel-grid', bay: 3.35, floor: 3.55, corner: 0.5, crown: 1.2, side: 0.6, sill: 0.7, head: 0.45, recess: 0.35, mat: 'stone', wall: 0xe4dfd4, trim: 0x8c7a56, joint: [1.7, 0.89], glass: 0x1c2326, slab: [0.5, 0.22], panes: [2, 1], lit: 0.62, warm: 0.95, curtain: 0.7, dirt: 0.2, street: 'none', relief: { canopy: 0 } }); // prettier-ignore
  k.style({ name: 'gp-podium', from: 'hotel-grid', bay: 3.6, floor: 5, ground: 9, crown: 1.6, side: 0.4, sill: 0.4, head: 0.5, recess: 0.4, mat: 'stone', wall: 0xcfc5b2, trim: 0x9a7c44, joint: [1.2, 1.25], glass: 0x1f2a2e, fins: [1, 0.24, 0.5], slab: [0.6, 0.3], street: 'lobby', streetBay: 6, room: 'lobby', lit: 1.2, warm: 1, dirt: 0.2, relief: { canopy: 0 } }); // prettier-ignore
  k.style({ name: 'gp-back', from: 'gp-stone', bay: 4.2, side: 1.2, slab: [0.2, 0.12], wall: 0xdbd7cd });
  const TOP = 160;
  k.tower(F.rect(0.4, 0.2, 47.8, L - 0.2), 0, 31, 'gp-podium', { styles: { 0: 'gc-park', 1: 'gc-park' }, seed: 0.77, roof: { program: 'none', deck: 29.8, surface: 'er-deck', beacons: false } }); // prettier-ignore
  // the slab: stone ends, dark middle that stands forward, and three steps at the top
  k.tower(F.rect(4, 1.2, 23.5, L - 1.2), 29, 145, 'gp-stone', {
    styles: { 1: 'gp-back' },
    seed: 0.5,
    roof: { program: 'none', surface: 'er-deck', parapet: 1.3 },
  });
  k.tower(F.rect(4.6, 8.6, 22.9, L - 8.6), 145, 153, 'gp-stone', {
    up: true,
    seed: 0.5,
    roof: { program: 'none', surface: 'er-deck', parapet: 1.2, beacons: false },
  });
  k.tower(F.rect(3, 15.8, 6, 37.2), 31, TOP, 'gp-glass', { seed: 0.28, roof: false, up: true });
  k.tower(F.rect(5.4, 15.8, 21.4, 37.2), 153, TOP, 'gp-stone', {
    up: true,
    seed: 0.5,
    roof: { program: 'none', surface: 'roof-screed', parapet: 1.2 },
  });
  k.solid((m) => {
    m.ink(0xece7dc, H.stone);
    // six piers of the middle rise past the roof like organ pipes
    for (let i = 0; i < 6; i++) {
      const v = 15.8 + i * 4.28,
        h = TOP + [0.6, 3.4, 6, 6, 3.4, 0.6][i];
      m.at(...F(2.7, v), F.a + PI / 2, 9).box(0, 0, 0, 0.95, h - 9, 1.5);
      m.ink(0xb08a45, H.metal)
        .box(0, h - 9, 0, 1.1, 0.5, 1.7)
        .ink(0xece7dc, H.washed)
        .box(0, 137, 0, 1.05, h - 146.6, 1.62)
        .ink(0xece7dc, H.stone);
    }
    // flat piers at the ends, a band at each step, a diamond in every bay of the top storey
    for (const v of [1.2, 8.6, L - 8.6, L - 1.2])
      m.at(...F(3.8, v), F.a + PI / 2, 29).box(0, 0, 0, 1.4, 118.4 + (v > 5 && v < 48 ? 8 : 0), 1);
    for (const u of [4, 10.4, 17, 23.5]) for (const v of [1, L - 1]) m.at(...F(u, v), F.a, 29).box(0, 0, 0, 1.2, 117.6, 1); // prettier-ignore
    m.at(0, 0, 0, 0).ink(0xece7dc, H.washed);
    moulding(m, F.rect(4, 1.2, 23.5, L - 1.2), 144.6, [[0, 0], [0.8, 0.3], [0.8, 1.5], [0, 1.7]], { closed: true }); // prettier-ignore
    moulding(m, F.rect(4.6, 8.6, 22.9, L - 8.6), 152.6, [[0, 0], [0.8, 0.3], [0.8, 1.4], [0, 1.6]], { closed: true }); // prettier-ignore
    m.ink(0x6a4a20, H.neon);
    moulding(m, F.rect(4, 1.2, 23.5, L - 1.2), 144.5, [[0.1, 0], [0.7, 0.2]], { closed: true }); // prettier-ignore
    moulding(m, F.rect(4.6, 8.6, 22.9, L - 8.6), 152.5, [[0.1, 0], [0.7, 0.2]], { closed: true }); // prettier-ignore
    m.ink(0xb08a45, H.metal);
    for (let i = 0; i < 5; i++)
      for (let j = 0; j < 5; j++) {
        const c = F(2.86, 17.94 + i * 4.28),
          y = 34 + j * 2.6 + (j > 2 ? 108 : 0),
          e = (s, t) => [c[0] - sin(F.a) * s, c[1] + cos(F.a) * s, y + t];
        for (const [s0, t0, s1, t1] of [
          [-1.5, 0, 0, 1.2],
          [0, 1.2, 1.5, 0],
          [1.5, 0, 0, -1.2],
          [0, -1.2, -1.5, 0],
        ]) {
          const p = e(s0, t0), q = e(s1, t1); // prettier-ignore
          m.at(0, 0, 0, 0).rod([p[0], p[2], -p[1]], [q[0], q[2], -q[1]], 0.1, 0.1, 4);
        }
      }
    // porch over the drive
    m.at(...F(-4, 26.5), F.a, 0).ink(0xece7dc, H.stone).box(-3.4, 0, -8, 0.9, 7, 0.9).box(-3.4, 0, 8, 0.9, 7, 0.9).box(0.4, 7, 0, 9.2, 1, 20).ink(0x6a4a20, H.neon).box(0.4, 6.92, 0, 8.6, 0.06, 0.2).box(0.4, 6.92, 6, 8.6, 0.06, 0.2).box(0.4, 6.92, -6, 8.6, 0.06, 0.2); // prettier-ignore
  });
  k.glow(...F(-4, 26.5), 13, 0xffd9a0, 2.4);
  // light washing up the piers
  for (let i = 0; i < 6; i++)
    k.lamp(...F(1.7, 15.8 + i * 4.28), 32, { color: 0xffd596, size: 0.4, power: 2.4 }).lamp(...F(1.7, 15.8 + i * 4.28), 146, {
      color: 0xffd596,
      size: 0.35,
      power: 2,
    });
  // roofs
  const D = 29.8;
  k.liftOverrun(...F(13, 26.5), TOP - 1, { L: 7, W: 12, H: 4.4, a: F.a }).coolingCell(...F(9, 18.4), TOP - 1, 2.8, { a: F.a }).coolingCell(...F(9, 34.6), TOP - 1, 2.8, { a: F.a }).mast(...F(13, 26.5), TOP + 3.4, 9); // prettier-ignore
  for (const s of [3, L - 5.6]) {
    for (let i = 0; i < 6; i++) k.shrub(...F(6 + i * 3, s + 1), 143.7, 1.2);
    k.part('parasol', ...F(9, s + 1), 143.7, { color: 0xe8e0cc }).part('parasol', ...F(16, s + 1), 143.7, { color: 0xe8e0cc });
  }
  for (const s of [10.6, L - 12]) for (let i = 0; i < 5; i++) k.part('vrf', ...F(8 + i * 2.6, s), 151.8, { a: F.a });
  k.flat(F.rect(27, 6, 45, 47), D + 0.05, 'paving', { a: F.a, tint: [0.86, 0.74, 0.62] }).flat(F.rect(33.4, 11, 41, 37), D + 0.12, 'coping').flat(F.rect(34, 11.6, 40.4, 36.4), D + 0.2, 'er-pool'); // prettier-ignore
  k.glow(...F(37, 24), 13, 0x52c8dc, 0.29, D + 0.4);
  for (let i = 0; i < 10; i++)
    k.part(i % 4 === 1 ? 'parasol' : 'lounger', ...F(30.8, 12 + i * 2.4), D, { a: F.a, color: 0xe8e0cc });
  for (let i = 0; i < 14; i++) i % 3 ? k.shrub(...F(45.8, 3 + i * 3.4), D, 1.4) : k.palm(...F(45.4, 3 + i * 3.4), D, 5);
  k.plantRoom(...F(37, 43), D, { L: 10, W: 5, H: 3.6, a: F.a }).fence([F(47, 1), F(47, L - 1)], D, { glass: true });
  k.sign({
    text: 'GRANDE CENTRE POINT PRESTIGE',
    wall: [F(-4, 36), F(-4, 17)],
    t: 0.5,
    out: 0.4,
    h: 7.5,
    w: 15,
    high: 0.75,
    style: 'letters',
    color: 0xffe9c0,
  });
  k.sign({
    text: 'GRANDE CENTRE POINT',
    wall: [F(4, L - 9), F(4, 1)],
    t: 0.91,
    out: 0.9,
    h: 137,
    w: 6,
    high: 0.8,
    style: 'letters',
    color: 0xffe9c0,
  });
  // forecourt towards the road
  const V = [F(-1, 1), F(-1, 52), [1021, -254], [1013.6, -262], [1009, -290], [1007, -304]]; // prettier-ignore
  k.flat(k.U.ccw(V), 0.18, 'paving', { a: F.a, tint: [0.9, 0.85, 0.78] });
  k.flat(k.U.circle(...F(-9, 26.5), 3, 22), 0.6, 'er-pool').tower(k.U.circle(...F(-9, 26.5), 3.5, 22), 0, 0.55, 'coping', {
    roof: false,
    blank: true,
    up: true,
    relief: false,
  });
  k.glow(...F(-9, 26.5), 4, 0x9fd8e8, 0.26, 0.7);
  for (const v of [4, 9, 14, 39, 44, 49]) k.tree(...F(-8.4, v), 0.1, 6 + (v % 3)).shrub(...F(-10.4, v + 1.6), 0.18, 1.3).shrub(...F(-10, v - 1.6), 0.18, 1.1); // prettier-ignore
}
