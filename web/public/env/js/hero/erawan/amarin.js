// Gaysorn Amarin (1985): a temple front of giant Ionic columns under a dark glass block with a white lid; and the Maneeya Center next to it,
// a long office slab of the seventies with sunshades and a pale tin roof.
import { sin, cos, PI, RAD, frame, moulding, column, panel } from './tools.js';
const WHITE = 0xf2efe7;
export function amarin(k) {
  const H = k.H,
    b = k.take(13),
    F = frame(1125.9, -30.9, -9.95 * RAD), // u east along Phloen Chit Road, v north
    TOP = 28;
  k.style({ name: 'am-tower', from: 'office-dark', bay: 1.5, floor: 3.55, corner: 0, crown: 1.8, sill: 1.05, glass: 0x10181d, wall: 0x141c21, trim: 0x2b3236, fins: [0, 0, 0], slab: [0, 0], shine: 0.36, lit: 0.72, warm: 0.4, roomBays: 5, street: 'none', top: 'plain', dirt: 0.12 }); // prettier-ignore
  k.style({ name: 'am-front', from: 'mall-glass', bay: 2.8, floor: 5.4, crown: 2, ground: 7, wall: 0x2a3236, glass: 0x26343a, trim: 0xcfc4ac, fins: [3, 0.3, 0.3], slab: [0.5, 0.3], lit: 1.25, warm: 0.75, street: 'shop', streetBay: 5.2 }); // prettier-ignore
  k.style({ name: 'am-side', from: 'gh-podium', mat: 'plaster', wall: 0xe6dfcf, bay: 5, floor: 5, pattern: 'random', p: 0.45, sill: 1.3, night: 'shop', room: 'shop', street: 'mixed', streetBay: 6, lit: 0.8, dirt: 0.55 }); // prettier-ignore
  k.style({
    name: 'am-park',
    from: 'carpark',
    wall: 0x6e6b66,
    floor: 3,
    louvres: [6, 0.08, 0.2],
    trim: 0x5a5854,
    lit: 0.18,
    street: 'park',
  });
  // podium. The front stands five metres behind the street line, the car park at the back is a little narrower
  const S = 5.6,
    front = F.poly([
      [0.8, -S],
      [0.8, -122],
      [9.4, -122],
      [9.4, -136.5],
      [66, -136.5],
      [66, -S],
    ]),
    court = F.rect(26, -71.5, 61, -53.4);
  k.tower(front, 0, TOP + 1.1, 'am-side', { styles: { 5: 'am-front', 2: 'am-park', 3: 'am-park' }, seed: 0.23, roof: { deck: TOP, program: 'none', surface: 'roof-screed', holes: [court], beacons: false, thick: 0.8, tint: [0.74, 0.73, 0.71] } }); // prettier-ignore
  // the temple front: ten Ionic columns, an entablature and a straight attic
  const col = k.prop('er-amarin-column', (m) => column(m, H, 20.6, 1.42, { ink: WHITE, seg: 20 }), { range: 1100 });
  const n = 10,
    step = 63 / (n - 1);
  for (let i = 0; i < n; i++) {
    const u = 2.4 + i * step;
    col(...F(u, -1.9), 0.9, { a: F.a });
    k.lamp(...F(u, -0.1), 1.2, { color: 0xffe0b0, size: 0.3, power: 2.6 });
    if (i % 2 === 0) k.glow(...F(u, -1.4), 6, 0xffdca8, 1.6);
  }
  k.solid((m) => {
    m.at(...F(33.9, -2.9), F.a, 0)
      .ink(0xd8d2c4, H.stone)
      .box(0, 0, 0.6, 67.4, 0.45, 5.6)
      .box(0, 0.45, 0.2, 66.6, 0.45, 4.6);
    m.at(0, 0, 0, 0).ink(WHITE, H.washed);
    // entablature, returned along both sides
    moulding(m, F.poly([[67.2, -26], [67.2, -0.2], [0.2, -0.2], [0.2, -26]]), 21.5, [[-3.4, 0], [0, 0], [0, 1.5], [0.18, 1.6], [0.18, 3.6], [0.5, 3.9], [1.1, 4.5], [1.1, 5.2], [-3.4, 5.4]]); // prettier-ignore
    // dentils
    for (let i = 0; i < 74; i++) m.at(...F(1 + i * 0.9, 0.22), F.a, 25.1).box(0, 0, 0, 0.45, 0.4, 0.5);
    // straight top, as the photos show it: a low attic set back a little, with a pier over every column and a gilded ring on each
    m.at(0, 0, 0, 0).ink(WHITE, H.clean);
    moulding(m, F.poly([[66.4, -12], [66.4, -0.9], [1, -0.9], [1, -12]]), 26.6, [[0, 0], [0, 1.5], [0.25, 1.6], [0.25, 1.9], [-0.7, 1.9], [-0.7, 0.4]]); // prettier-ignore
    for (let i = 0; i < n; i++) {
      m.at(...F(2.4 + i * step, -0.95), F.a, 26.6).ink(WHITE, H.clean).box(0, 0, 0, 2.3, 2.1, 0.5).box(0, 2.1, 0, 2.6, 0.24, 0.8); // prettier-ignore
      m.at(0, 0, 0, 0).ink(0xc9a24a, H.gold);
      const c = 2.4 + i * step, q = (r, e) => [...F(c + cos(e) * r, -0.66), 27.65 + sin(e) * r]; // prettier-ignore
      for (let j = 0; j < 16; j++) {
        const e = (j / 16) * 2 * PI, h = ((j + 1) / 16) * 2 * PI; // prettier-ignore
        panel(m, q(0.62, e), q(0.62, h), q(0.44, h), q(0.44, e));
      }
    }
  });
  for (let i = 0; i < 30; i++) k.shrub(...F(3 + i * 2.15, -2.4), TOP, 0.9 + ((i * 7) % 5) * 0.12);
  // covered bridge from the Erawan shops over the lane
  const B = frame(...F(-20.4, -22), F.a);
  k.solid((m) => {
    m.at(...B(10.7, 0), F.a, 6.1).ink(0xe4e0d5, H.white).box(0, 0, 0, 21.4, 0.55, 5).box(0, 3.5, 0, 21.4, 0.4, 5.5).ink(0x2f3a3e, H.glass).box(0, 0.55, 2.3, 21.4, 2.95, 0.08).box(0, 0.55, -2.3, 21.4, 2.95, 0.08); // prettier-ignore
    m.ink(0xe4e0d5, H.white);
    for (let i = 0; i < 8; i++) for (const z of [2.36, -2.36]) m.box(-10.4 + i * 2.97, 0.55, z, 0.2, 2.95, 0.2); // prettier-ignore
    m.ink(0x8a6a40, H.neon).box(0, 3.44, 2.1, 21, 0.06, 0.16).box(0, 3.44, -2.1, 21, 0.06, 0.16).box(0, -0.05, 2.35, 21, 0.06, 0.1).box(0, -0.05, -2.35, 21, 0.06, 0.1); // prettier-ignore
  });
  k.glow(...B(10.7, 0), 9, 0xffdcaa, 1.4);
  k.sign({
    text: 'GAYSORN AMARIN',
    wall: [F(56, 0.4), F(11, 0.4)],
    t: 0.5,
    out: 0.1,
    h: 23.2,
    w: 19,
    high: 1.5,
    style: 'letters',
    color: 0x8a6a34,
    bright: 2.2,
  });
  // light on the columns from behind, screen in the hall
  k.screen({ wall: [F(66, -S), F(0.8, -S)], t: 0.24, out: 0.5, h: 9, w: 7.6, high: 10.5, power: 0.8 });
  k.screen({ wall: [F(66, -S), F(0.8, -S)], t: 0.76, out: 0.5, h: 9, w: 7.6, high: 10.5, power: 0.8 });
  // ---- the tower: 38 m square with rounded corners, a pale rim and lid ----
  const T = frame(...F(16.4, -14.6), F.a),
    W = 38.6,
    round = (d, r = 3.4) => [[d, -W + d, PI], [W - d, -W + d, 1.5 * PI], [W - d, -d, 0], [d, -d, 0.5 * PI]].flatMap(([u, v, a]) => k.U.arc(...T(u + (u < W / 2 ? r : -r), v + (v < -W / 2 ? r : -r)), r, a + F.a, a + F.a + PI / 2, 5)); // prettier-ignore
  k.tower(round(0), TOP, 78.6, 'am-tower', { roof: false, seed: 0.71, smooth: 32 });
  k.solid((m) => {
    m.at(0, 0, 0, 0).ink(0xe8e6df, H.white);
    const P = round(0);
    moulding(
      m,
      P,
      78.4,
      [
        [-0.2, 0],
        [1.3, 0.2],
        [1.5, 0.6],
        [1.5, 2.4],
        [-0.6, 2.6],
        [-0.6, 1.4],
      ],
      { closed: true },
    );
    m.ink(0x7f8f9a, H.neon); // cool line of light round the lid
    moulding(m, P, 78.4, [[1.53, 1.2], [1.53, 1.65]], { closed: true }); // prettier-ignore
    m.ink(0xe8e6df, H.clean);
    moulding(
      m,
      P,
      TOP,
      [
        [0, 0],
        [1.1, 0],
        [1.1, 1.1],
        [0, 1.3],
      ],
      { closed: true },
    );
    // the one pale joint half way along each dark face
    m.ink(0x59646a, H.steel);
    for (const [u, v, a] of [[-0.05, -W * 0.5, PI / 2], [W + 0.05, -W * 0.5, PI / 2], [W * 0.5, 0.05, 0], [W * 0.5, -W - 0.05, 0]]) m.at(...T(u, v), F.a + a, TOP + 1).box(0, 0, 0, 0.35, 49, 0.3); // prettier-ignore
  });
  const Y = 79.6;
  k.flat(round(0.5), Y, 'roof-white', { a: F.a, tint: [1.06, 1.06, 1.05] });
  k.tower(T.rect(3.6, -31, 14.4, -8), Y, Y + 3.6, 'blank-plaster', { up: true, blank: true, tint: [1.12, 1.14, 1.16], roof: { program: 'small', parapet: 0.5, surface: 'roof-white', beacons: false } }); // prettier-ignore
  k.plantRoom(...T(9, -34.4), Y, { L: 9.6, W: 3, H: 2.6, a: F.a, style: 'plant-concrete' });
  k.plantRoom(...T(24.6, -6), Y, { L: 7, W: 4, H: 2.4, a: F.a }).gondola(...T(31.4, -24), Y, {
    a: F.a + PI / 2,
    color: 0xc4c8c8,
  });
  for (let i = 0; i < 9; i++)
    k.part(i % 2 ? 'vrf' : 'mushroom', ...T(20 + (i % 3) * 1.7, -19 - Math.floor(i / 3) * 2.4), Y, { a: F.a, s: 1.3 });
  for (let i = 0; i < 6; i++) k.part('vrf', ...T(30.6 + (i % 2) * 1.4, -9.4 - Math.floor(i / 2) * 1.5), Y, { a: F.a });
  k.duct([T(18, -26), T(27, -26)], Y, { w: 1 })
    .pipes([T(17, -11), T(17, -29)], Y, { w: 1 })
    .tank(...T(34, -32), Y, 1.3, 2.6)
    .dish(...T(20, -34.6), Y, 1.5);
  k.mast(...T(9, -18), Y + 3.6, 13).mast(...T(27.6, -33), Y, 6, { color: 0xc8cccc });
  for (const [u, v] of [
    [1.4, -1.4],
    [W - 1.4, -1.4],
    [1.4, -W + 1.4],
    [W - 1.4, -W + 1.4],
  ])
    k.beacon(...T(u, v), 81, { period: 1.7, phase: 0.3 });
  k.sign({
    text: 'GAYSORN AMARIN',
    wall: [T(W, 0), T(0, 0)],
    t: 0.5,
    out: 0.3,
    h: 74.6,
    w: 21,
    high: 2.1,
    style: 'letters',
    color: 0xf4f0e4,
  });
  k.sign({
    text: 'GAYSORN AMARIN',
    wall: [T(0, 0), T(0, -W)],
    t: 0.5,
    out: 0.3,
    h: 74.6,
    w: 21,
    high: 2.1,
    style: 'letters',
    color: 0xf4f0e4,
  });
  // ---- podium roof ----
  // terrace along the west side with square roof lights
  for (let i = 0; i < 5; i++) k.solid((m) => m.at(...F(7.4, -14 - i * 9), F.a, TOP).ink(0xd8d4ca, H.white).box(0, 0, 0, 3.4, 0.8, 1.8).ink(0x6a858c, H.glass).box(0, 0.8, 0, 3, 0.35, 1.4)); // prettier-ignore
  // sunk court south of the tower: glass folded in two rows of chevrons
  k.wall([...court].reverse(), TOP - 4.5, TOP + 1, 'blank-plaster', {
    closed: true,
    up: true,
    blank: true,
    relief: false,
    tint: [1.15, 1.13, 1.1],
  });
  k.flat(court, TOP - 4.5, 'paving', { a: F.a });
  k.solid((m) => {
    for (let r = 0; r < 2; r++)
      for (let i = 0; i < 5; i++) {
        const c = F(31.6 + i * 6.4, -58.6 - r * 8.4),
          s = r ? -1 : 1;
        m.at(...c, F.a, TOP - 4.5);
        m.ink(0xe9e6dc, H.white).rod([-2.6, 0.2, s * 3.6], [0, 4.2, 0], 0.16, 0.16, 5).rod([2.6, 0.2, s * 3.6], [0, 4.2, 0], 0.16, 0.16, 5).rod([-2.6, 0.2, -s * 1.6], [0, 4.2, 0], 0.16, 0.16, 5).rod([2.6, 0.2, -s * 1.6], [0, 4.2, 0], 0.16, 0.16, 5); // prettier-ignore
        m.ink(0x9fb4b4, H.pane);
        for (const [a, e] of [[[-2.6, s * 3.6], [2.6, s * 3.6]], [[2.6, s * 3.6], [2.6, -s * 1.6]], [[2.6, -s * 1.6], [-2.6, -s * 1.6]], [[-2.6, -s * 1.6], [-2.6, s * 3.6]]]) m.tri(m.P(a[0], 0.2, a[1]), m.P(e[0], 0.2, e[1]), m.P(0, 4.2, 0)); // prettier-ignore
      }
  });
  k.glow(...F(43.5, -62.4), 15, 0xffe0b0, 1.5, TOP - 4.3);
  // the raised plant court with its four big cooling towers
  k.tower(F.rect(26.6, -110.4, 56.6, -79.4), TOP, TOP + 6.6, 'blank-plaster', { up: true, blank: true, tint: [1.12, 1.1, 1.06], roof: { program: 'none', deck: TOP + 4.4, thick: 0.6, surface: 'roof-screed', beacons: false } }); // prettier-ignore
  k.wall([F(26.5, -80), F(26.5, -110)], TOP + 0.5, TOP + 4.2, 'plant-louvre', { up: true });
  for (const [u, v] of [
    [35.2, -93.6],
    [45.6, -93.6],
    [35.2, -103],
    [45.6, -103],
  ])
    k.coolingTower(...F(u, v), TOP + 4.8, 3.7, { h: 5.4, color: 0xeeece4 });
  k.tower(F.rect(34, -90, 52.4, -80.6), TOP + 4.4, TOP + 7.2, 'blank-metal', { up: true, blank: true, roof: { program: 'none', surface: 'roof-white', parapet: 0.1, beacons: false } }); // prettier-ignore
  for (let i = 0; i < 4; i++) k.chiller(...F(52.6, -93 - i * 3.6), TOP + 4.4, { a: F.a, L: 5.6 });
  k.pipes([F(40.4, -92), F(40.4, -106)], TOP + 4.4, { w: 1.4 })
    .pipes([F(31, -98.4), F(50, -98.4)], TOP + 4.4, { w: 1.2 })
    .duct([F(29, -84), F(29, -106)], TOP + 4.4, { w: 1.3 });
  k.tower(F.rect(13, -114.4, 21.6, -98.6), TOP, TOP + 4, 'blank-metal', { up: true, blank: true, roof: { program: 'none', surface: 'roof-white', parapet: 0.1, beacons: false } }); // prettier-ignore
  k.plantRoom(...F(13.6, -92.4), TOP, { L: 6.4, W: 5.4, H: 3.4, a: F.a, style: 'plant-concrete' });
  k.plantRoom(...F(61.4, -120), TOP, { L: 5, W: 9, H: 3.6, a: F.a })
    .stairHut(...F(12.4, -128), TOP, { a: F.a })
    .stairHut(...F(62.6, -46), TOP, { a: F.a });
  const r = k.U.rnd(5.3);
  for (let i = 0; i < 26; i++) k.part(r.pick(['vrf', 'mushroom', 'turbine', 'hatch', 'vrf']), ...F(r.in(12, 60), r.in(-134, -113)), TOP, { a: F.a, s: r.in(1, 1.5), color: 0xb8bcbc }); // prettier-ignore
  for (let i = 0; i < 8; i++) k.part('vrf', ...F(63.4, -76 - i * 1.3), TOP, { a: F.a + PI / 2 });
  k.duct([F(22, -118), F(58, -118)], TOP, { w: 1.3 })
    .pipes([F(24, -126), F(24, -133)], TOP, { w: 1 })
    .duct([F(59.6, -74), F(59.6, -108)], TOP, { w: 1.1 });
  for (let i = 0; i < 12; i++) k.shrub(...F(3, -10 - i * 5.2), TOP, 1 + (i % 3) * 0.3);
  // the tower's own water tank on two white legs over the south wall
  k.solid((m) => m.at(...F(38, -137.4), F.a, 12).ink(0xe6e2d8, H.white).box(-1.4, 0, 0, 0.8, 16, 1).box(1.4, 0, 0, 0.8, 16, 1).box(0, 14.6, 0.4, 5.4, 3.6, 4).ink(0xb9b4a8, H.concrete).loft([[1.3, 18.2], [1.3, 18.7]], 14)); // prettier-ignore
}
export function maneeya(k) {
  const H = k.H,
    b = k.take(38),
    F = frame(b.foot[1][0], b.foot[1][1], -9.35 * RAD); // u east, v north; 32 m wide, 114 m deep
  k.style({ name: 'mn-slab', from: 'office-sun', bay: 3.05, floor: 3.75, crown: 1.6, corner: 0.4, side: 0.12, sill: 1.05, head: 0.35, wall: 0xc9c2b2, trim: 0xd3cdbf, slab: [0.3, 0.75], fins: [1, 0.16, 0.75], louvres: [0, 0, 0], glass: 0x2c3234, mat: 'plaster', lit: 1.05, warm: 0.35, roomBays: 3, dirt: 0.75, street: 'none', relief: { ac: 0.1 } }); // prettier-ignore
  k.style({
    name: 'mn-end',
    from: 'block-grid',
    bay: 3.6,
    floor: 3.75,
    wall: 0xcfc8b8,
    street: 'none',
    night: 'office',
    room: 'office',
    dirt: 0.8,
    crown: 1.6,
    relief: { ac: 0.35, awning: 0 },
  });
  k.style({ name: 'mn-front', from: 'office-fins', bay: 1.35, floor: 4, crown: 1.6, wall: 0x2d3638, glass: 0x23343a, trim: 0xdedace, fins: [2, 0.16, 0.6], slab: [0.4, 0.4], street: 'shop', ground: 6, streetBay: 5.2, lit: 1.1, warm: 0.5, relief: { canopy: 0 } }); // prettier-ignore
  k.style({ name: 'mn-low', from: 'block-ribbon', wall: 0xd2cabb, floor: 3.8, ground: 4.6, street: 'mixed', dirt: 0.8 });
  // the front block towards Phloen Chit Road
  k.tower(F.rect(0, -33, 32.4, 0), 0, 31.4, 'mn-low', { styles: { 2: 'mn-front' }, seed: 0.42, roof: { parapet: 1.1, program: 'none', surface: 'roof-dark', beacons: false, tint: [1.05, 1.08, 1.05] } }); // prettier-ignore
  k.solid((m) => {
    m.at(0, 0, 0, 0).ink(0xe6e2d6, H.white);
    moulding(
      m,
      F.rect(0, -33, 32.4, 0),
      30.3,
      [
        [0, 0],
        [0.3, 0.1],
        [0.3, 1.5],
        [-0.5, 1.5],
        [-0.5, 0],
      ],
      { closed: true },
    );
  });
  for (let i = 0; i < 5; i++) k.part('hatch', ...F(17.6, -4 - i * 4.6), 30.3, { a: F.a, s: 1.2, color: 0xc4c8c4 });
  k.tower(F.rect(20, -31.6, 31.4, -22.4), 30.3, 33.6, 'plant-concrete', {
    roof: { program: 'small', parapet: 0.4, beacons: false },
  });
  for (let i = 0; i < 9; i++) k.part('vrf', ...F(3 + (i % 5) * 2.2, -25 - Math.floor(i / 5) * 3), 30.3, { a: F.a });
  k.sign({
    text: 'MANEEYA CENTER',
    th: 'มณียาเซ็นเตอร์',
    wall: [F(32.4, 0), F(0, 0)],
    t: 0.5,
    out: 0.7,
    h: 25.4,
    w: 15,
    high: 2.4,
    style: 'letters',
    color: 0xf6f0e0,
  });
  k.screen({ wall: [F(32.4, 0), F(0, 0)], t: 0.27, out: 1, h: 11, w: 9, high: 13, power: 0.9 });
  // lower wing along the lane on the west side, its roof under open concrete frames at both ends
  k.tower(F.rect(0, -114.6, 7, -33), 0, 13, 'mn-low', {
    skip: [1],
    seed: 0.13,
    roof: { program: 'small', parapet: 0.8, surface: 'roof-screed', beacons: false },
  });
  k.solid((m) => {
    m.ink(0xd8d3c6, H.concrete);
    for (const [v0, n] of [
      [-113, 7],
      [-52, 5],
    ])
      for (let i = 0; i < n; i++) {
        m.at(...F(3.4, v0 + i * 2.6), F.a, 13)
          .box(0, 2.8, 0, 6.6, 0.45, 0.35)
          .box(-3.1, 0, 0, 0.35, 2.8, 0.35)
          .box(3, 0, 0, 0.35, 2.8, 0.35);
        if (i < n - 1) for (const u of [-3.1, -1, 1.1, 3]) m.box(u, 2.85, -1.3, 0.3, 0.35, 2.6);
      }
  });
  // the slab: 14 storeys, sunshades on the long sides
  const Y = 55.2,
    S = F.rect(6.4, -114.6, 32.4, -33);
  k.tower(S, 0, Y, 'mn-slab', {
    styles: { 0: 'mn-end', 2: 'mn-end' },
    up: true,
    seed: 0.55,
    roof: { parapet: 1.2, program: 'none', surface: 'roof-screed', beacons: true },
  });
  const d = Y - 1.2,
    roof = F.poly(
      [
        [8.6, -78.6],
        [8.6, -40.4],
        [30.4, -40.4],
        [30.4, -104],
        [20, -104],
        [20, -78.6],
      ].reverse(),
    );
  k.tower(k.U.ccw(roof), d, d + 2.4, 'blank-metal', { up: true, blank: true, relief: false, roof: { parapet: 0.02, program: 'none', surface: 'roof-sheet', beacons: false, tint: [1.28, 1.3, 1.28] } }); // prettier-ignore
  for (let i = 0; i < 8; i++)
    k.part('turbine', ...F(19.6 + (i > 5 ? 3 : 0), -46 - i * 6.6), d + 2.4, { s: 1.7, color: 0xe2e4e0 });
  k.garden(F.rect(8, -103.4, 19, -80), d + 0.05, { trees: 0.03, shrubs: 0.2, grass: 'er-deck', tall: [2.5, 4] });
  for (let i = 0; i < 4; i++) k.coolingCell(...F(11 + i * 3.6, -37.9), d, 3, { a: F.a });
  k.plantRoom(...F(27.6, -38), d, { L: 6.6, W: 3.6, H: 4.4, a: F.a, style: 'plant-concrete' }).tank(
    ...F(27.6, -38),
    d + 4.4,
    1.4,
    2.4,
  );
  for (let i = 0; i < 12; i++) k.part('vrf', ...F(9 + i * 1.7, -106.4 - (i % 2) * 2.6), d, { a: F.a });
  k.plantRoom(...F(26, -110), d, { L: 8, W: 4.6, H: 3.4, a: F.a, style: 'plant-concrete' })
    .mast(...F(26, -110), d + 3.4, 11)
    .dish(...F(20, -111), d, 1.6);
  k.sign({
    text: 'MANEEYA',
    wall: [F(6.4, -40), F(6.4, -62)],
    t: 0.4,
    out: 0.8,
    h: 50.6,
    w: 13,
    high: 2,
    style: 'letters',
    color: 0xf0ead8,
  });
}
