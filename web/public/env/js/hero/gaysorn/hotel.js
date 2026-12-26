// InterContinental: a stadium of navy glass, 37 floors, with round shoulders stepping down at its southern end and a lower round-ended wing on
// the west; free-form pool and palm garden on the roof either side of the drum that carries the helipad.
import { frame, stadium, lerp, line, rim } from './shape.js';
const { cos, sin, PI } = Math;
const A = (86.5 * PI) / 180, // direction of the long axis
  C = [1159, 65.5];
// palms on the forecourt lawn, clear of the fountain
export const PALMS = [[1141.8, 14], [1146.4, 13], [1148.4, 17.6], [1158.8, 16.4], [1160.6, 11.2], [1165, 11.4]]; // prettier-ignore
export default function (k) {
  k.take(27);
  const H = k.H,
    DECK = 128;
  k.style({
    name: 'ic-glass',
    from: 'hotel-glass',
    bay: 1.5,
    floor: 3.45,
    corner: 0,
    crown: 0.5,
    side: 0.03,
    sill: 1.45,
    head: 0.12,
    recess: 0.06,
    panes: [1, 1],
    wall: 0x070e18,
    glass: 0x07121e,
    trim: 0x8f989d,
    slab: [0.13, 0.16],
    fins: [0, 0, 0],
    shine: 0.17,
    mirror: 0.88, // by day the glass shows the sky, not the curtains
    lit: 0.95,
    warm: 0.95,
    roomBays: 3,
    frame: 0,
    mullion: 0.03,
    curtain: 0.06,
    street: 'none',
    dirt: 0.12,
  });
  k.style({
    name: 'ic-dark',
    from: 'ic-glass',
    floor: 5,
    sill: 0.3,
    room: 'lobby',
    depth: 8,
    lit: 1.2,
    warm: 0.85,
    slab: [0.6, 0.5],
    trim: 0xb9b6aa,
  });
  k.style({
    name: 'ic-podium',
    from: 'hotel-grid',
    bay: 4.2,
    floor: 3.6, // long white shelves shade the glass, storey above storey
    side: 0.06,
    sill: 0.8,
    head: 0.25,
    recess: 0.3,
    panes: [3, 1],
    slab: [0.36, 0.95],
    wall: 0xbdb8ac,
    trim: 0xe9e6dd,
    glass: 0x2a343a,
    joint: [1.4, 0.9],
    room: 'hotel',
    lit: 1.35,
    warm: 0.9,
    curtain: 0.45,
    ground: 6.6,
    streetBay: 4.2,
    crown: 1.2,
    dirt: 0.35,
    relief: { canopy: 0 },
  });
  const f = frame(...C, A),
    // u along the axis (north), w towards the west
    main = stadium(...C, 60.8, 22.8, A, 18),
    south = (r, L, dx = 0) => stadium(...f(-30.4 + L / 2 - 1 + dx, 1.4), L, r * 2, A, 14);
  k.tower(main, 0, DECK, 'ic-glass', { seed: 0.21, up: true, roof: false });
  // shoulders: two shells round the southern end, each with a planted ledge on top, a third low down
  const shoulder = (P, y, inner) => {
    k.tower(P, 0, y, 'ic-glass', { seed: 0.21, up: true, roof: false });
    k.flat(P, y - 0.02, 'roof-dark');
    rim(k, P, y, 0.35, 0.35);
    line(k, P, y + 0.02, 0.37, 0xffd9a8);
  };
  shoulder(south(14, 37), 111.5);
  shoulder(south(12.9, 36, 0.8), 117.5);
  // the wing on the west and the steps at its northern end
  const w = [1143.4, 75.3],
    WA = (83 * PI) / 180,
    wf = frame(...w, WA);
  k.tower(stadium(...w, 33.5, 13.6, WA, 12), 0, 52, 'ic-glass', { seed: 0.21, up: true, roof: { program: 'none', parapet: 0.9, surface: 'gy-roof', beacons: false } }); // prettier-ignore
  rim(k, stadium(...w, 33.5, 13.6, WA, 12), 52, 0.5, 0.4);
  shoulder(stadium(...wf(5, -2.2), 32, 15.4, WA, 12), 41);
  shoulder(stadium(...wf(7.4, -3.4), 36, 18.6, WA, 12), 31);
  for (let i = 0; i < 5; i++) k.part(i % 2 ? 'mushroom' : 'hatch', ...wf(-12 + i * 5.6, (i % 3) - 1), 51.1, { s: 1.5 });
  k.pipes([wf(-10, 2.4), wf(10, 2.4)], 51.1, { w: 0.8 });
  crown(k, f, main, DECK);
  podium(k, H);
}
function crown(k, f, main, D) {
  const H = k.H;
  k.flat(main, D, 'gy-stone');
  // a planted fringe round the southern end
  const end = (d) => k.U.cut(k.U.inset(main, d), -cos(A), -sin(A), -(C[0] * cos(A) + C[1] * sin(A) - 15));
  k.flat(end(0.7), D + 0.05, 'gy-bed');
  k.flat(end(2.4), D + 0.1, 'gy-stone', { tint: [0.92, 0.9, 0.86] });
  rim(k, main, D, 1.15, 0.35, 0xe6e8e6);
  line(k, main, D + 0.7, 0.37, 0xcfe6ff);
  // drum with the helipad: glass storey, white collar, raised disc on struts
  const [x, y] = f(-1.5, 1.3),
    R = 12.8;
  k.style({
    name: 'ic-drum',
    from: 'ic-dark',
    bay: 2,
    floor: 5.4,
    glass: 0x1a2c3a,
    warm: 0.9,
    lit: 1.35,
    slab: [0.3, 0.3],
    trim: 0xd9dcda,
  });
  const ring = k.U.circle(x, y, R, 44);
  k.tower(ring, D - 9, D + 5.6, 'ic-drum', { up: true, seed: 0.4, roof: { program: 'none', parapet: 0.7, surface: 'roof-white', beacons: false } }); // prettier-ignore
  rim(k, ring, D + 5.4, 0.7, 0.55);
  rim(k, ring, D - 9.2, 0.6, 0.5);
  k.solid((b) => {
    b.at(x, y, 0, D + 5).ink(0xd5d8d6, H.steel);
    for (let i = 0; i < 16; i++) {
      const a = (i / 16) * 2 * PI;
      b.rod([cos(a) * 7.4, 0, sin(a) * 7.4], [cos(a) * 9.9, 4.2, sin(a) * 9.9], 0.13, 0.13, 5);
    }
    b.ink(0xf0f2f0, H.white).loft([[9.4, 3.9], [11.2, 4.4], [11.2, 5], [10.5, 5]], 44); // prettier-ignore
    b.ink(0xbfe0ff, H.neon)
      .loft(
        [
          [11.24, 4.5],
          [11.24, 4.8],
        ],
        44,
      )
      .loft(
        [
          [12.95, 0.1],
          [12.95, 0.4],
        ],
        44,
      );
  });
  k.helipad(x, y, D + 9.2, 10.5, { a: 0.3, surface: 'gy-roof-pale' });
  for (const s of [90, 270])
    k.sign({ text: 'INTERCONTINENTAL', at: [x + sin((s * PI) / 180) * (R + 0.45), y, D + 1.6], face: s, w: 15, high: 1.9, style: 'letters', color: 0xfff6e6, depth: 0.3 }); // prettier-ignore
  k.sign({
    text: 'INTERCONTINENTAL',
    at: [x, y - R - 0.45, D + 1.6],
    face: 180,
    w: 15,
    high: 1.9,
    style: 'letters',
    color: 0xfff6e6,
    depth: 0.3,
  });
  // north deck: free-form pool with a round end, pale stone, palms and a ring of little lights
  const pool = Array.from({ length: 34 }, (_, i) => {
    const a = (i / 34) * 2 * PI,
      r = 1 + 0.24 * cos(2 * a + 0.5) + 0.13 * cos(3 * a - 1.1);
    return f(20 + cos(a) * 6.3 * r, 0.2 + sin(a) * 4.1 * r);
  });
  k.flat(k.U.inset(pool, -1), D + 0.1, 'coping');
  k.flat(pool, D + 0.16, 'pool', { tint: [0.4, 0.62, 0.68] });
  k.glow(...f(20, 0), 9, 0x39c8d8, 1.8, D + 0.3);
  for (let i = 0; i < 26; i++) {
    const a = -1.7 + (i / 25) * 3.4,
      p = f(19 + cos(a) * 9.9, sin(a) * 9.9);
    if (i % 2) k.lamp(...p, D + 0.7, { size: 0.16, power: 1.7 });
    else k.shrub(...p, D, 1.4);
    if (i % 6 === 3) k.palm(...f(19 + cos(a) * 9, sin(a) * 9), D, 4.4);
  }
  for (const [u, v] of [[11.8, -5.6], [13.6, -6.6], [15.6, -7.1], [17.6, -7.3], [12.4, 6.6], [14.2, 7.3], [16.2, 7.6]]) k.part('lounger', ...f(u, v), D, { a: A + (v < 0 ? PI / 2 : -PI / 2) }); // prettier-ignore
  for (const [u, v] of [
    [12.6, -7.6],
    [16.4, -8.4],
    [13, 8],
    [17, 8.2],
  ])
    k.part('parasol', ...f(u, v), D, { color: 0xf2ead8 });
  // south deck: garden with round tree beds, paths, tables
  for (const [u, v, h] of [
    [-17, 3.4, 4.6],
    [-20.4, 0.4, 5.2],
    [-17.4, -2.8, 4.4],
    [-23.4, 3.8, 4.2],
    [-23.6, -3.6, 5],
    [-15.2, 7.2, 3.6],
    [-16, -7.4, 3.8],
  ]) {
    // prettier-ignore
    k.tower(k.U.circle(...f(u, v), 1.35, 12), D, D + 0.5, 'coping', { blank: true, up: true, relief: false, roof: { program: 'none', parapet: 0.05, surface: 'gy-bed', beacons: false } }); // prettier-ignore
    k.tree(...f(u, v), D + 0.4, h);
  }
  for (let i = 0; i < 30; i++) {
    const a = PI + (i / 29 - 0.5) * 3;
    k.shrub(...f(-19 + cos(a) * 9.7, sin(a) * 9.7), D, 1.2 + (i % 3) * 0.25);
    if (i % 3 === 0) k.lamp(...f(-19 + cos(a) * 8.5, sin(a) * 8.5), D + 0.6, { size: 0.14, power: 1.5 });
  }
  for (const [u, v] of [
    [-19.2, 5.6],
    [-26.2, 0.6],
    [-21, -6],
    [-14.6, 0.4],
  ])
    k.part('parasol', ...f(u, v), D, { color: 0xe9dfc8 });
  k.glow(...f(-20, 0), 10, 0xffb060, 1.8, D + 0.1);
  for (const [u, v] of [
    [30, 0],
    [-30, 0],
    [0, 11],
    [0, -11],
  ])
    k.beacon(...f(u, v), D + 1.2, { size: 0.8, period: 1.9, phase: 0.8 });
}
function podium(k, H) {
  const foot = k.b(27).foot,
    cut = k.U.cut,
    n = [sin(0.173), cos(0.173)], // north along the block
    line = n[0] * 1128.2 + n[1] * 91,
    S = cut(foot, -n[0], -n[1], -line),
    N = cut(foot, n[0], n[1], line);
  k.style({ name: 'ic-low', from: 'ic-podium', wall: 0x55564f, trim: 0xb9b8b0, glass: 0x1a2226, slab: [0.3, 0.5] });
  k.tower(S, 0, 13, 'ic-low', {
    seed: 0.33,
    roof: { program: 'none', parapet: 0.9, surface: 'roof-dark', beacons: false, tint: [0.9, 0.86, 0.84] },
  });
  k.tower(N, 0, 21, 'ic-podium', { seed: 0.37, roof: { program: 'none', parapet: 1, surface: 'gy-roof', beacons: false } });
  rim(k, S, 12.9, 0.35, 0.25, 0xf2f1ec);
  rim(k, k.U.inset(S, 2.4), 12.1, 0.3, 0.3, 0xdcdbd4);
  // south roof: a band of light roofing along the west edge, hatches, one long pipe run
  const W0 = [1116.8, 20.5],
    W1 = [1128.8, 89];
  k.pipes(
    [lerp(W0, W1, 0.1), lerp(W0, W1, 0.96)].map(([x, y]) => [x + 2.4, y]),
    12.1,
    { w: 0.7 },
  );
  for (let i = 0; i < 9; i++)
    k.part(['mushroom', 'hatch', 'turbine'][i % 3], 1123 + ((i * 5.3) % 15), 26 + i * 6.6, 12.1, { s: 1.3 });
  for (let i = 0; i < 4; i++) k.part('vrf', 1132 + i * 1.3, 38, 12.1, { a: 0.1 });
  // north roof: eight long chillers in two ranks, their pipes, white lift tower on the step
  const g = frame(1139.5, 109, -0.173);
  for (let i = 0; i < 4; i++)
    for (let j = 0; j < 2; j++) k.chiller(...g(6 + j * 15.4, i * 3.6 - 1.2), 20, { a: -0.173, L: 12.6, W: 2.3 });
  k.pipes([g(13.8, -2), g(13.8, 11)], 20, { w: 1.2 })
    .duct([g(-2, -4.4), g(33, -4.4)], 20, { w: 1.1 })
    .duct([g(32, -3), g(32, 10)], 20, { w: 1.4 });
  for (let i = 0; i < 5; i++) k.coolingCell(...g(-3.6 + i * 3.4, -10.4), 20.3, 2.9, { a: -0.173 });
  for (let i = 0; i < 12; i++) k.part('vrf', ...g(20 + (i % 6) * 1.2, -9 - Math.floor(i / 6) * 1.6), 20, { a: -0.173 });
  for (let i = 0; i < 7; i++) k.part(i % 2 ? 'mushroom' : 'hatch', ...g(18 + i * 2.7, 8 + (i % 2)), 20, { s: 1.4 });
  k.tower(k.U.rect(1133.6, 90, 8.6, 9.2, -0.173), 0, 25.5, 'ic-white', { blank: true, roof: { program: 'plain', parapet: 0.8, surface: 'roof-white', beacons: false } }); // prettier-ignore
  // entrance drum on the south: three receding glass rings
  const c = [1160.4, 32.6];
  for (const [r, y0, y1] of [
    [13, 0, 13.5],
    [11.4, 13, 18.5],
    [9.8, 18, 23.5],
  ]) {
    // prettier-ignore
    const P = k.U.circle(...c, r, 36);
    k.tower(P, y0, y1, 'ic-dark', {
      up: true,
      seed: 0.6,
      roof: { program: 'none', parapet: 0.5, surface: 'roof-dark', beacons: false },
    });
    rim(k, P, y1 - 0.2, 0.5, 0.7);
  }
  k.glow(...c, 24, 0xffbe78, 1.8);
  // porte-cochere: a long white wing on slim columns
  const L = [[1171.4, 6.2], [1176.6, 5.4], [1179.4, 14], [1180, 21], [1182.6, 33.4], [1176, 34], [1174.2, 22], [1171.6, 17]]; // prettier-ignore
  k.tower(L, 4.6, 5.5, 'ic-white', {
    blank: true,
    up: true,
    relief: false,
    roof: { program: 'none', parapet: 0.12, surface: 'roof-white', beacons: false },
  });
  k.flat(L, 4.58, 'ic-white');
  k.solid((b) => {
    for (const [x, y] of [[1172.6, 8], [1176.4, 7.4], [1174, 17], [1178.4, 16.6], [1176, 26], [1180, 26], [1177.4, 32.4], [1181, 32]]) b.at(x, y, 0, 0).ink(0xe8e8e4, H.steel).rod([0, 0, 0], [0, 4.6, 0], 0.22, 0.16, 8); // prettier-ignore
    for (let i = 0; i < 6; i++)
      b.at(1174.5 + i * 0.9, 9 + i * 4.4, 0, 4.4)
        .ink(0xffd9a0, H.lamp)
        .box(0, 0, 0, 0.9, 0.12, 0.9);
  });
  k.glow(1176, 14, 11, 0xffce90, 1.8).glow(1178, 27, 10, 0xffce90, 1.6);
  k.sign({ text: 'INTERCONTINENTAL BANGKOK', wall: [[1115.5, 18.6], [1130.5, 16.5]], t: 0.5, h: 9.2, w: 13, high: 1, style: 'letters', color: 0xfff0d8, out: 0.35 }); // prettier-ignore
  // forecourt: paving round a lawn with a line of palms
  k.flat(
    [
      [1143.8, 25],
      [1132, 15.6],
      [1134, 6],
      [1183, -1],
      [1190, 38],
      [1184, 80],
      [1171, 31],
    ],
    0.12,
    'paving',
    { a: -0.17 },
  );
  k.garden(
    [
      [1140, 14],
      [1160, 8.4],
      [1166.5, 10],
      [1166, 17],
      [1150, 18.6],
    ],
    0.2,
    { trees: 0, grass: 'gy-lawn', shrubs: 0.35 },
  );
  PALMS.forEach((p, i) => k.palm(...p, 0.2, 7 + (i % 3)));
}
