// The garden hotel: cream wings with slate roofs and thick white parapets round a lagoon, square lobby pavilions on the west,
// and the four round-shouldered residence towers that close the garden on the south.
import { band, curve, dist, each, face, lerp, mix, ngon, pot, shift, slab, table } from './common.js';
import { people } from './life.js';
const { cos, sin, PI, atan2 } = Math;
const CREAM = 0xe4dac4,
  WHITE = 0xeeebe2,
  SLATE = 0x3b4046;

export function* hotel(k) {
  k.take(9);
  k.take(352);
  k.take(353);
  k.style({
    name: 'kp-rooms',
    from: 'hotel-grid',
    relief: { ac: 0, cage: 0, drain: 0, awning: 0, laundry: 0, plants: 0.35 },
    bay: 4.05,
    floor: 3.45,
    corner: 0.6,
    crown: 0.6,
    side: 0.62,
    sill: 0.25,
    head: 0.55,
    recess: 0.55,
    panes: [2, 1],
    mat: 'plaster',
    wall: CREAM,
    trim: 0xf2eee4,
    glass: 0x27333a,
    balcony: 0.9,
    rail: 'bars',
    street: 'lobby',
    ground: 4.6,
    streetBay: 4.05,
    warm: 0.94,
    lit: 0.95,
    dirt: 0.25,
  });
  k.style({ name: 'kp-white', from: 'kp-rooms', bay: 3.4, floor: 3.9, balcony: 0, rail: 'none', wall: WHITE, side: 0.9, sill: 0.8, round: 0.6, slab: [0.25, 0.2] }); // prettier-ignore
  k.style({ name: 'kp-hall', from: 'mall-glass', bay: 3.6, floor: 7, corner: 0.5, crown: 1, side: 0.45, sill: 0.4, head: 0.5, round: 1, panes: [3, 3], wall: WHITE, trim: WHITE, mat: 'plaster', glass: 0x2b3a3f, room: 'lobby', night: 'all', lit: 1.2, warm: 0.95, street: 'lobby', ground: 7, streetBay: 3.6, relief: { canopy: 0 } }); // prettier-ignore
  k.style({
    name: 'kp-slate',
    from: 'roof-dark',
    mat: 'metal',
    wall: SLATE,
    joint: [0.9, 0.45],
    gap: 0.03,
    dirt: 0.35,
    vary: 0.35,
  });
  k.style({ name: 'kp-flat', from: 'roof-screed', wall: 0x8c9086, dirt: 0.55 });
  k.style({ name: 'kp-deck', from: 'paving', wall: 0xb08766, joint: [0.5, 0.5], dirt: 0.4 });
  wings(k);
  yield;
  terraces(k);
  yield;
  lobby(k);
  yield;
  residences(k);
  yield;
  garden(k);
}

// pitched slate along the edges of a flat top, white upstand round it
function mansard(k, P, y, d = 2.6, rise = 1.7, o = {}) {
  const n = P.length,
    I = shift([P[n - 1], ...P, P[0]], -d).slice(1, -1);
  for (let i = 0; i < n; i++) {
    const j = (i + 1) % n;
    k.slope([[...P[i], y], [...P[j], y], [...I[j], y + rise], [...I[i], y + rise]], 'kp-slate', { a: atan2(P[j][1] - P[i][1], P[j][0] - P[i][0]), seed: 0.2, tint: o.tint }); // prettier-ignore
  }
  k.flat(I, y + rise, 'kp-slate', { seed: 0.3, tint: o.tint });
  k.solid((b) => {
    band(b.ink(WHITE, k.H.white), P, y - 0.5, y + 0.75, 0.45, 0.5, true);
    band(b.ink(0x8d9195, k.H.metal), I, y + rise - 0.03, y + rise + 0.12, 0.05, 0.25, true);
  });
}
const W = { deck: [[456.4, 469.6], [469, 452.4], [487.3, 459.2], [503.1, 471.6], [491.9, 489.1]], // prettier-ignore
  south: [[464, 446.9], [464.6, 440.6], [472.2, 434.9], [497, 447.8], [490.1, 458.6], [477.1, 451], [469, 452.4]], // prettier-ignore
  mid: [[492, 461.6], [498.7, 451.6], [506.2, 457.2], [505.2, 460.3], [513, 466], [514.6, 463.6], [524.2, 470.7], [518.7, 478.7]], // prettier-ignore
  low: [[498.7, 451.6], [501.4, 447.8], [527.4, 465.6], [524.2, 470.7], [514.6, 463.6], [513, 466], [505.2, 460.3], [506.2, 457.2]], // prettier-ignore
  north: [[519.7, 481.2], [527.5, 473.3], [541.8, 482.9], [543.4, 489.4], [538.8, 496.2], [532.5, 496.4]], // prettier-ignore
  east: [[561.4, 480], [565.4, 471.6], [567.3, 468], [564.9, 447.4], [569, 440.4], [579.4, 440.4], [579.6, 454], [580.4, 467.4], [577.4, 476], [565.6, 491.4], [561, 494]] }; // prettier-ignore

function wings(k) {
  // north-west block: a long street of rooms, a flat roof with solar panels, a sunken court of machines
  const M = [[446.94, 470.54], [456.6, 456.4], [469, 452.4], [487.3, 459.2], [503.2, 471.9], [520.3, 483.3], [532.4, 496], [532.44, 507.78], [507.79, 512.72], [503.3, 510.24]], // prettier-ignore
    h = 20.6;
  k.tower(M, 0, h, 'kp-rooms', {
    seed: 0.31,
    roof: { program: 'none', parapet: 1, surface: 'roof-screed', beacons: false, edge: 'coping' },
  });
  k.solid((b) => {
    const nw = [M[9], M[0]];
    b.ink(WHITE, k.H.white);
    band(b, nw, h - 0.2, h + 0.3, 0.8);
    band(b, nw, 4.4, 4.9, 1.2);
    band(b, [M[8], M[9]], h - 0.2, h + 0.3, 0.8);
  });
  k.tower(W.deck, h - 1, 23.4, 'coping', { blank: true, up: true, relief: false, roof: { program: 'none', parapet: 0.9, surface: 'kp-flat', edgeTint: [1.5, 1.48, 1.42], beacons: false } }); // prettier-ignore
  const f = face(W.deck[4], W.deck[0]); // runs south-west along the street side
  for (let i = 0; i < 12; i++) {
    const [u, w] = i < 8 ? [5.4 + i * 4.5, -5.9] : [22.6 + (i - 8) * 4.5, -13];
    k.part('solar', ...f.at(u, w), 22.55, { a: f.a + PI / 2, size: [i < 8 ? 3.7 : 2.3, 0.7, 2] });
  }
  k.part('hatch', ...f.at(8, -16), 22.5, { a: f.a, s: 1.4 }).part('vrf', ...f.at(12, -18), 22.5, { a: f.a, s: 1.2 });
  // machines behind white screens
  for (let i = 0; i < 5; i++) {
    const [x, y] = [mix(505.6, 524.6, i / 4), mix(487.6, 500.8, i / 4)];
    k.solid((b) => b.at(x, y, 2.18, h - 0.9).ink(0xe9e8e2, k.H.white).box(0, 0, 0, 14.5 - (i % 2) * 2, 2.6, 2.7)); // prettier-ignore
    for (let q = 0; q < 5; q++)
      k.part('mushroom', x + cos(2.18) * (q - 2) * 2.5, y + sin(2.18) * (q - 2) * 2.5, h + 1.7, { s: 1.5 });
  }
  for (let i = 0; i < 6; i++) k.part('vrf', 497.6 + i * 1.7, 487.2 + i * 2.7, h - 0.95, { a: 0.6, s: 1.3 });
  k.pipes([[501, 480], [516, 490.4]], h - 0.95, { w: 1.1 }); // prettier-ignore
  k.stairHut(528.8, 503.6, h - 0.95, { a: -0.18, L: 5, W: 4, H: 3 });
  // slate wings on the garden
  k.tower(W.south, 0, 21, 'kp-rooms', { seed: 0.37, skip: [4, 5], roof: false });
  mansard(k, W.south, 21);
  k.tower(W.north, 0, 21, 'kp-rooms', { seed: 0.39, skip: [0, 5], roof: false });
  mansard(k, W.north, 21);
  k.tower(W.low, 0, 21, 'kp-rooms', { seed: 0.41, skip: [3, 4, 5, 6, 7], roof: false });
  k.flat(W.low, 21, 'kp-slate', { seed: 0.5 });
  k.solid((b) => band(b.ink(WHITE, k.H.white), W.low.slice(0, 4), 20.5, 21.7, 0.45, 0.4));
  // raised middle with a clerestory of tall windows on the street side
  k.tower(W.mid, h - 1, 26.6, 'kp-white', { up: true, blind: [0, 1, 2, 3, 4, 5], roof: { program: 'none', parapet: 0.9, surface: 'roof-dark', beacons: false } }); // prettier-ignore
  k.solid((b) => {
    const e = face(W.mid[7], W.mid[0]);
    band(b.ink(WHITE, k.H.white), W.mid, 26, 27, 0.4, 0.5, true);
    for (const [a, n] of [
      [3, 5],
      [19.4, 5],
    ])
      for (let i = 0; i < n; i++) {
        b.ink(0x20292e, k.H.mirror);
        slab(b, e, a + i * 2.1, a + i * 2.1 + 1.1, 22.4, 25.6, 0.1);
      }
  });
  // north-east pavilion with its broad white collar
  const NN = [[543.6, 481], [559.6, 478.6], [562.2, 496.2], [546.2, 498.8]]; // prettier-ignore
  collar(k, NN, 22.6, 24.4, 3, 'kp-rooms', 0.43);
  for (let i = 0; i < 4; i++) k.wash(NN[i], NN[(i + 1) % 4], 4.8, 17, { step: 5, out: 0.5, power: 1 });
  k.wash(M[9], M[0], 4.9, 15, { step: 8.1, out: 1, power: 0.9 });
  // links on both sides of it
  k.tower([[541.6, 483.6], [543.8, 482.6], [546, 498.2], [532.4, 500.4], [532.4, 496.2], [538.8, 496.2], [543.4, 489.4]], 0, 18, 'kp-rooms', { seed: 0.44, roof: { program: 'none', parapet: 0.8, surface: 'roof-white', beacons: false } }); // prettier-ignore
  // east wing, bent round the garden
  k.tower(W.east, 0, 21, 'kp-rooms', { seed: 0.47, roof: false });
  mansard(k, W.east, 21, 2.2, 1.5);
  for (const [x, y] of [[573.4, 443.4], [580, 446]]) // prettier-ignore
    k.tower(k.U.rect(x, y, 5, 10, -0.12), x > 577 ? 0 : 20.6, 24, 'kp-white', { up: x < 577, roof: { program: 'none', parapet: 1, surface: 'roof-dark', beacons: false } }); // prettier-ignore
  // low southern end with a tiled terrace
  k.tower([[565.4, 423.8], [569.1, 417.1], [573.6, 416.9], [578.1, 420.8], [581.6, 440.4], [568.6, 440.4]], 0, 8.4, 'kp-white', { seed: 0.48, roof: { program: 'none', parapet: 0.9, surface: 'kp-deck', beacons: false } }); // prettier-ignore
  for (let i = 0; i < 4; i++) pot(k, 570.6 + i * 0.5, 421 + i * 5, 7.5, 1, 2.6);
  for (let i = 0; i < 4; i++) k.part('parasol', 575 + i * 0.6, 422.4 + i * 4.6, 7.5, { color: 0xf2ede0 });
  for (let i = 0; i < 6; i++) k.glow(...lerp(M[9], M[0], (i + 0.5) / 6).map((v, j) => v + [-3, 4][j]), 7, 0xffcf90, 1);
}

// a square block whose white top flares out round a sunken slate roof
function collar(k, P, y, top, wide, style, seed) {
  const n = P.length,
    I = shift([P[n - 1], ...P, P[0]], -wide).slice(1, -1);
  k.tower(P, 0, y, style, { seed, street: true, roof: false });
  k.solid((b) => {
    const v = (p, h) => b.P(p[0], h, -p[1]);
    b.at(0, 0, 0, 0).ink(WHITE, k.H.white);
    band(b, P, y - 0.6, top, 0.7, 0, true);
    for (let i = 0; i < n; i++) {
      const j = (i + 1) % n;
      b.quad(v(P[i], top), v(P[j], top), v(I[j], top - 0.2), v(I[i], top - 0.2));
      b.quad(v(I[i], top - 0.2), v(I[j], top - 0.2), v(I[j], top - 0.9), v(I[i], top - 0.9));
    }
  });
  k.flat(I, top - 0.75, 'kp-slate', { seed });
}

// balconies that step down into the garden, each with a white pergola
function terraces(k) {
  const L = [[567.4, 476.6], [565.2, 462], [563, 446.6], [561.2, 432], [560, 421]]; // prettier-ignore
  // runs south, so the garden is on the right-hand side
  const H = [15.4, 11, 6.6];
  for (let i = 0; i < 3; i++) {
    const inner = shift(L, i * 2.9 - 1.5),
      outer = shift(L, (i + 1) * 2.9 - 1.5),
      P = [...outer, ...[...inner].reverse()];
    k.tower(P, 0, H[i], 'kp-rooms', {
      seed: 0.5 + i * 0.02,
      roof: { program: 'none', parapet: 0.3, surface: 'kp-deck', beacons: false },
    });
    k.fence(shift(outer, -0.25), H[i] + 0.1, { glass: true });
    k.solid((b) => {
      b.ink(WHITE, k.H.white);
      each(shift(L, i * 2.9), 4.1, (x, y, a) => {
        b.at(x, y, a, H[i] - 0.2);
        b.box(0, 2.9, 0, 3.9, 0.18, 0.18).box(0, 2.9, 1.9, 3.9, 0.18, 0.18).box(-1.95, 2.9, 0.95, 0.18, 0.18, 2.1).box(-1.95, 0, 1.95, 0.22, 3, 0.22); // prettier-ignore
        for (let q = 0; q < 4; q++) b.box(-1.2 + q * 0.95, 3.08, 0.95, 0.09, 0.09, 2.2);
      });
    });
    each(shift(L, (i + 1) * 2.9 - 2), 2.2, (x, y, a, q) => k.shrub(x, y, H[i] - 0.1, 0.7 + (q % 3) * 0.25));
    each(shift(L, i * 2.9 + 0.3), 8.2, (x, y) => k.lamp(x, y, H[i] + 2.2, { color: 0xffc27a, size: 0.17, power: 1.5 }));
  }
}

function lobby(k) {
  // four square towers with the same flared white collars, joined by low galleries
  for (const [e0, n0, e1, n1, s] of [
    [438.6, 447.6, 449.2, 457.8, 1],
    [446.8, 436.2, 456.2, 447.4, 2],
    [443.2, 404.8, 453.4, 416.2, 3],
    [428.6, 395.4, 441.6, 407.4, 4],
  ])
    collar(k, k.U.rect((e0 + e1) / 2, (n0 + n1) / 2, e1 - e0, n1 - n0, -0.09), 15.6, 17.4, 2.2, 'kp-white', 0.5 + s * 0.03);
  const flat = (P, h, s = 'kp-hall', r = 'roof-screed') =>
    k.tower(P, 0, h, s, { roof: { program: 'none', parapet: 0.8, surface: r, beacons: false } });
  flat([[447.4, 415.6], [452.6, 414.8], [456.4, 436.6], [451, 437.6]], 11.4); // prettier-ignore
  flat([[456, 440], [464.4, 440.4], [464, 447], [469, 452.4], [456.6, 456.4], [449.6, 457], [449.4, 447.4], [456.2, 447.2]], 12.6, 'kp-white'); // prettier-ignore
  flat([[453.4, 405.6], [462, 404], [464, 414], [454.6, 416]], 9.6, 'kp-white'); // prettier-ignore
  flat([[430.2, 401.2], [447, 398.4], [448.4, 405], [441.6, 404]], 8.4, 'kp-white'); // prettier-ignore
  // long entrance hall with a slate ridge, white coped gables
  const G = [[453.4, 419.2], [475.8, 415.8], [477.4, 426.6], [455, 430.2]], // prettier-ignore
    m0 = lerp(G[0], G[3], 0.5),
    m1 = lerp(G[1], G[2], 0.5);
  k.tower(G, 0, 10.8, 'kp-hall', { roof: false, seed: 0.6 });
  k.slope([[...G[0], 10.9], [...G[1], 10.9], [...m1, 13.4], [...m0, 13.4]], 'kp-slate', { a: -0.15 }); // prettier-ignore
  k.slope([[...G[2], 10.9], [...G[3], 10.9], [...m0, 13.4], [...m1, 13.4]], 'kp-slate', { a: -0.15 }); // prettier-ignore
  k.solid((b) => {
    const v = (p, h) => b.P(p[0], h, -p[1]);
    b.at(0, 0, 0, 0).ink(WHITE, k.H.white);
    for (const [p, m, q] of [
      [G[3], m0, G[0]],
      [G[1], m1, G[2]],
    ])
      b.tri(v(p, 10.8), v(q, 10.8), v(m, 13.5));
    band(b, G, 10.3, 11.3, 0.5, 0.4, true);
    b.rod([m0[0], 13.45, -m0[1]], [m1[0], 13.45, -m1[1]], 0.2, 0.2, 6);
  });
  // round bay on the garden end of the hall
  const c = [477.6, 421];
  k.tower(ngon(...c, 6.4, 20), 0, 8.6, 'kp-hall', {
    street: true, smooth: true, seed: 0.62, roof: { program: 'none', parapet: 0.6, surface: 'kp-deck', beacons: false } }); // prettier-ignore
  // drop-off: canopy, round fountain, gatehouses
  const C = k.U.rect(436.2, 427.6, 16.4, 11.6, -0.09);
  k.tower(C, 6.8, 8.2, 'coping', { blank: true, up: true, relief: false, roof: { program: 'none', parapet: 0.3, surface: 'roof-screed', beacons: false } }); // prettier-ignore
  k.solid((b) => {
    b.ink(WHITE, k.H.white);
    const I = k.U.inset(C, 1.2);
    for (const p of I) b.at(p[0], p[1], 0, 0).box(0, 0, 0, 1.3, 6.8, 1.3);
    b.ink(0x4d545a, k.H.glass).at(436.2, 427.6, -0.09, 8.1).box(0, 0, 0, 5, 0.8, 3.2);
    b.ink(0xffe2b4, k.H.neon).at(436.2, 427.6, -0.09, 6.7).box(0, 0, 3.6, 13, 0.1, 0.3).box(0, 0, -3.6, 13, 0.1, 0.3);
  });
  k.glow(436.2, 427.6, 13, 0xffd49a, 2.2);
  k.style({ name: 'kp-court', from: 'paving', wall: 0x77736c, joint: [0.6, 0.6], dirt: 0.3 });
  k.flat([[414, 416.4], [444, 412], [450.6, 437], [447, 446.6], [438.6, 450.6], [418.4, 453.6]], 0.1, 'kp-court', { a: -0.09 }); // prettier-ignore
  const R = k.U.circle(424.4, 430.4, 4.4, 28);
  k.tower(R, 0, 0.7, 'coping', { smooth: true, blank: true, relief: false, roof: false });
  k.ring(R, k.U.circle(424.4, 430.4, 3.8, 28), 0.7, 'coping');
  k.flat(k.U.circle(424.4, 430.4, 3.8, 28), 0.55, 'pool');
  k.solid((b) => b.at(424.4, 430.4, 0, 0.4).ink(0xe2d9c6, k.H.stone).loft([[0.5, 0], [0.35, 1.2], [1.6, 1.7], [1.7, 1.85], [0.3, 1.8], [0.25, 2.8], [0.7, 3.1], [0, 3.15]], 20)); // prettier-ignore
  k.lamp(424.4, 430.4, 1.2, { color: 0xbfe6ff, size: 0.8, power: 2.4 });
  k.glow(424.4, 430.4, 7, 0xffd8a8, 1.4);
  for (const [x, y] of [
    [408, 445.1],
    [404.3, 423],
  ]) {
    collar(k, k.U.rect(x, y, 7, 7, -0.09), 8, 9.4, 1.5, 'kp-hall', 0.7);
    k.glow(x + 5, y, 7, 0xffd49a, 1.3);
  }
  // hedges, lantern posts and frangipani in two rows along the drive
  for (let i = 0; i < 11; i++) {
    for (const [p, q] of [
      [
        [415.6, 452.4],
        [437, 449],
      ],
      [
        [413.6, 418],
        [440.6, 413.8],
      ],
    ]) {
      const [x, y] = lerp(p, q, (i + 0.5) / 11);
      i % 2 ? k.shrub(x, y, 0, 1.5) : k.tree(x, y, 0, 4.2);
      if (i % 3 === 0) k.lamp(x, y - 1, 2.6, { color: 0xffcf90, size: 0.26, power: 2 });
    }
  }
  k.solid((b) => {
    b.ink(WHITE, k.H.white);
    for (const L of [[[412.2, 419.2], [412.8, 414.1], [430, 410.6]], [[417.6, 450.6], [418.4, 456.4], [438.4, 453.4]], [[403.6, 441.4], [401, 427]]]) band(b, L, 0, 3.4, 0.25, 0.25); // prettier-ignore
  });
}

function residences(k) {
  k.style({
    name: 'kp-tower',
    from: 'block-grid',
    relief: { ac: 0, cage: 0, drain: 0, awning: 0, laundry: 0 },
    bay: 3.9,
    floor: 3.25,
    corner: 0.3,
    crown: 1.2,
    side: 0.86,
    sill: 0.05,
    head: 0.02,
    recess: 0.7,
    panes: [2, 1],
    mat: 'plaster',
    wall: 0xe2d8c3,
    trim: 0xefeade,
    glass: 0x161e23,
    curtain: 0.2,
    spandrel: 'glass',
    balcony: 0,
    rail: 'none',
    slab: [0, 0],
    fins: [0, 0, 0],
    room: 'flat',
    night: 'flat',
    warm: 0.9,
    lit: 0.95,
    street: 'lobby',
    ground: 6,
    streetBay: 3.9,
    dirt: 0.3,
  });
  k.style({ name: 'kp-loggia', from: 'kp-tower', bay: 4.6, side: 0.95, recess: 1.2, rail: 'glass', railH: 1, slab: [0.18, 0] }); // prettier-ignore
  const T = [[462.2, 405.1, 6.9, 47], [493.3, 399.6, 11.6, 58.6], [531.4, 393.3, 11.6, 58.6], [560.3, 388.6, 7, 48.6]], // prettier-ignore
    a = atan2(388.6 - 405.1, 560.3 - 462.2),
    link = [50, 57, 46.4];
  for (let i = 0; i < 3; i++) {
    const p = T[i],
      q = T[i + 1],
      L = dist(p, q),
      c = lerp(p, q, 0.5),
      h = link[i],
      f = face(p, q),
      P = [f.at(p[2] * 0.7, 7.9), f.at(L - q[2] * 0.7, 7.9), f.at(L - q[2] * 0.7, -7.9), f.at(p[2] * 0.7, -7.9)];
    k.tower(P, 0, h, 'kp-loggia', { styles: { 0: 'kp-tower' }, skip: [1, 3], seed: 0.61 + i * 0.05, roof: { program: 'none', parapet: 1.1, surface: 'roof-dark', beacons: false } }); // prettier-ignore
    k.solid((b) => {
      b.ink(WHITE, k.H.white);
      band(b, [P[0], P[1]], h - 0.6, h + 0.2, 0.5);
      band(b, [P[2], P[3]], h - 0.6, h + 0.2, 0.5);
      band(b, [P[0], P[1]], 6.2, 6.8, 0.7);
      // bright ribs between the bays, full height
      const g = face(P[0], P[1]),
        n = Math.round(g.L / 3.9);
      for (let j = 0; j <= n; j++) slab(b, g, (j * g.L) / n - 0.35, (j * g.L) / n + 0.35, 6.8, h - 0.6, 0.45);
    });
    k.wash(P[0], P[1], 7, 24, { step: 3.9, out: 0.6, power: 0.8 });
    k.wash(P[0], P[1], h - 13, 12, { step: 3.9, out: 0.6, power: 0.9, down: true });
    // roof plant in two rows
    const along = L - p[2] - q[2];
    for (let j = 0; j < Math.floor(along / 2.6); j++) {
      const u = p[2] + 1.6 + j * 2.6;
      k.part(j % 3 === 1 ? 'mushroom' : 'vrf', ...f.at(u, 3), h - 1.05, { a, s: 1.3 });
      k.part('vrf', ...f.at(u, -2.6), h - 1.05, { a, s: 1.3 });
    }
    k.plantRoom(...c, h - 1.05, { L: Math.min(8, along * 0.4), W: 4, H: 2.8, a });
  }
  T.forEach(([x, y, r, h], i) => {
    const big = r > 9,
      P = ngon(x, y, r, 8, a + PI / 8);
    k.tower(P, 0, h, 'kp-tower', {
      seed: 0.7 + i * 0.03,
      roof: { program: 'none', parapet: 1, surface: 'roof-screed', beacons: false },
    });
    k.solid((b) => {
      b.ink(WHITE, k.H.white);
      band(b, P, h - 0.9, h + 0.5, 0.75, 0.3, true);
      band(b, P, h - 5, h - 4.5, 0.35, 0.05, true);
      band(b, P, 6.1, 6.9, 0.6, 0.05, true);
      // piers on the eight corners
      for (const p of P) b.at(p[0], p[1], atan2(p[1] - y, p[0] - x), 0).box(0.1, 0, 0, 0.7, h, 1.3);
    });
    // set-back crown: an octagon with a deep rim and a lit slot below it
    const q = big ? r - 2.6 : r - 1.8,
      t = h + (big ? 3.4 : 2.6);
    k.tower(ngon(x, y, q, 8, a + PI / 8), h - 1, t, 'kp-white', { up: true, blind: big ? [] : [0, 2, 4, 6], roof: { program: 'none', parapet: 0.9, surface: big ? 'roof-screed' : 'roof-white', beacons: false } }); // prettier-ignore
    k.solid((b) => {
      const Q = ngon(x, y, q, 8, a + PI / 8);
      b.ink(WHITE, k.H.white);
      band(b, Q, t - 0.4, t + 0.35, 0.8, 0.6, true);
      b.ink(0xffc987, k.H.neon);
      band(b, Q, t - 0.55, t - 0.45, 0.55, 0.02, true);
    });
    for (let j = 0; j < 8; j++) k.wash(P[j], P[(j + 1) % 8], h - 17, 16, { step: 9, out: 1.1, power: 1, down: true });
    for (let j = 0; j < 8; j++) k.wash(P[j], P[(j + 1) % 8], 7, 20, { step: 9, out: 1.1, power: 0.9 });
    if (big) {
      k.part('hatch', x + 3, y + 1, t - 0.9, { a, s: 1.4 });
      k.mast(x - 4, y + 2, t - 0.9, 6);
      k.beacon(x - 4, y + 2, t + 5.4, { period: 2 });
    } else {
      k.tank(x - 1.3, y, t - 0.9, 1.5, 2.6).tank(x + 2, y + 0.6, t - 0.9, 1.3, 2.4);
    }
    for (let q2 = 0; q2 < 8; q2++) {
      const g = a + (q2 * PI) / 4;
      k.lamp(x + cos(g) * (r + 0.3), y + sin(g) * (r + 0.3), h + 0.7, { color: 0xffc987, size: 0.3, power: 1.8 });
    }
  });
}

// lagoon pools, decks, palms and pavilions
function garden(k) {
  const { U } = k;
  k.flat([[486.6, 439.4], [491, 430], [492.6, 411], [566, 398.6], [566, 418], [559, 424], [556, 445], [557.4, 470], [544, 481], [528.4, 466], [501.4, 447.4]], 0.08, 'lawn', { tint: [0.62, 0.78, 0.55], seed: 0.4 }); // prettier-ignore
  k.style({ name: 'kp-sand', from: 'paving', wall: 0xcdb798, joint: [0.8, 0.8], dirt: 0.35 });
  k.style({ name: 'kp-water', from: 'pool', wall: 0x3f8f92, dirt: 0.3 });
  const loop = (P) => {
    const C = curve([P[P.length - 1], ...P, P[0], P[1]], 5);
    return C.slice(5, 5 + P.length * 5);
  };
  // two free-form pools joined by a narrow channel under a bridge
  const A = loop([[499, 435], [504, 429.4], [512, 428.6], [519, 432.4], [526.4, 431], [531, 435.6], [527.6, 442], [519, 443.4], [513.4, 447], [505.6, 444.4]]), // prettier-ignore
    B = loop([[534, 420], [541, 415.6], [549.4, 417], [553.6, 424.6], [552, 434.4], [553.4, 445], [549.6, 455], [543.4, 456.8], [540.6, 449.6], [543.6, 440], [541, 430.6], [535.4, 427]]); // prettier-ignore
  for (const P of [A, B]) {
    const n = P.length,
      O = shift([P[n - 1], ...P, P[0]], 3.4).slice(1, -1);
    k.flat(O, 0.12, 'kp-sand', { seed: 0.2 });
    k.solid((b) => band(b.ink(0xe9e0cc, k.H.stone), P, 0, 0.34, 0.45, 0, true));
    k.flat(P, 0.2, 'kp-water', { tint: [0.8, 0.95, 0.9] });
    each([...O, O[0]], 3.1, (x, y, q, i) => {
      if (i % 4 === 3) return;
      k.part('lounger', x, y, 0.13, { a: q + PI / 2, color: i % 2 ? 0xf4efe2 : 0xe7dcc4 });
      if (i % 2) k.part('parasol', x + cos(q) * 1.3, y + sin(q) * 1.3, 0.13, { color: 0xf3ecdc });
    });
    each([...P, P[0]], 7, (x, y) => k.lamp(x, y, 0.5, { color: 0x9fe8ff, size: 0.28, power: 1.6 }));
    // light under the coping, lanterns and warm pools of light round the deck
    k.solid((b) => band(b.ink(0x9fefff, k.H.neon), P, 0.21, 0.27, -0.03, 0.09, true));
    const D = shift([P[n - 1], ...P, P[0]], 5.2).slice(1, -1),
      posts = [];
    each([...D, D[0]], 6.2, (x, y, q, i) => {
      if (U.insideP(P === A ? B : A, x, y)) return posts.push(null);
      k.lamp(x, y, 1.9, { color: 0xffc27a, size: 0.26, power: 2.4 }).pole(x, y, 0.1, 1.8, 0.05, 0x4a3b2c);
      k.glow(x, y, 6.5, 0xffb868, 2, 0.24);
      if (i % 2) k.lamp(x + 1.2, y, 0.5, { color: 0xd8ffb0, size: 0.3, power: 1.6 });
      posts.push([x, y]);
    });
    // strings of bulbs from post to post
    for (let i = 1; i < posts.length; i++) {
      if (i % 4 === 0 || !posts[i] || !posts[i - 1]) continue;
      k.bulbs([...posts[i - 1], 3.5], [...posts[i], 3.5], { n: 8, sag: 0.5, size: 0.1 });
      k.pole(...posts[i], 1.8, 1.7, 0.04, 0x4a3b2c);
    }
  }
  for (const [x, y, r] of [[508, 436, 9], [522, 437, 8], [543, 422, 8], [547, 436, 8], [546, 450, 7]]) k.glow(x, y, r, 0x6fdcf0, 2.6, 0.3); // prettier-ignore
  // a timber bridge, sala pavilions with thatched hips
  k.solid((b) => {
    b.at(533, 433.4, 0.5, 0.15).ink(0x7d5a3c, k.H.deck).box(0, 0.35, 0, 9, 0.14, 2.2).ink(0xf0e7d4, k.H.white);
    for (const s of [-1, 1]) b.box(0, 1.25, s * 1.05, 9, 0.09, 0.09);
    for (let i = 0; i < 7; i++) for (const s of [-1, 1]) b.box(-4.4 + i * 1.46, 0.4, s * 1.05, 0.09, 0.95, 0.09);
  });
  for (const [x, y, w, q] of [
    [511, 420.4, 7, -0.16],
    [555.6, 411, 6.4, 0.4],
    [535.6, 453.6, 6.4, 0.6],
    [496.6, 424, 6, -0.16],
  ]) {
    k.solid((b) => {
      b.at(x, y, q, 0)
        .ink(0xcdb798, k.H.stone)
        .box(0, 0, 0, w, 0.45, w * 0.8)
        .ink(0x6d4a30, k.H.deck);
      for (const [i, j] of [[-1, -1], [-1, 1], [1, -1], [1, 1]]) b.box(i * w * 0.42, 0.45, j * w * 0.32, 0.22, 2.7, 0.22); // prettier-ignore
      const e = w * 0.62,
        n = w * 0.52,
        R = w * 0.16,
        v = (u, h, o) => b.P(u, h, o);
      b.ink(0x5a4632, k.H.plain);
      b.quad(v(-e, 3.05, n), v(e, 3.05, n), v(R, 5.3, 0), v(-R, 5.3, 0));
      b.quad(v(e, 3.05, -n), v(-e, 3.05, -n), v(-R, 5.3, 0), v(R, 5.3, 0));
      b.tri(v(e, 3.05, n), v(e, 3.05, -n), v(R, 5.3, 0));
      b.tri(v(-e, 3.05, -n), v(-e, 3.05, n), v(-R, 5.3, 0));
    });
    k.lamp(x, y, 2.7, { color: 0xffb765, size: 0.3, power: 2.4 });
    k.glow(x, y, 6, 0xffb765, 2.4, 0.5);
  }
  // planting
  const r = U.rnd(515),
    G = [[492, 436], [494, 414], [564, 402], [557, 426], [555, 462], [545, 476], [526, 461]], // prettier-ignore
    wet = [A, B].map((P) => P);
  for (let i = 0; i < 420; i++) {
    const x = r.in(490, 566),
      y = r.in(402, 478);
    if (!U.insideP(G, x, y) || wet.some((P) => U.insideP(P, x, y) || U.edgeDist(P, x, y) < 1.4)) continue;
    const near = wet.some((P) => U.edgeDist(P, x, y) < 4.6),
      q = r();
    if (near) q < 0.42 && (q < 0.2 ? k.palm(x, y, 0.1, r.in(6, 10)) : k.tree(x, y, 0.1, r.in(6, 11)));
    else if (q < 0.2) k.palm(x, y, 0.1, r.in(7, 12));
    else if (q < 0.55) k.tree(x, y, 0.1, r.in(5, 10));
    else k.shrub(x, y, 0.1, r.in(1, 2.6));
  }
  const T = table(k),
    P = people(k, 97);
  // guests round the pools and at the drop-off
  for (const L of [A, B])
    each(shift(L, 1.6), 9.5, (x, y, a, i) => P.one(x, y, 0.13, i % 3 ? 'stand' : 'walk', a + (i % 4) * 1.4));
  for (let i = 0; i < 7; i++) P.one(429 + ((i * 5) % 13), 423.4 + ((i * 7) % 9), 0.12, i % 2 ? 'walk' : 'stand');
  for (let i = 0; i < 14; i++) {
    const [x, y] = lerp([490, 433], [524.6, 457.6], (i + 0.5) / 14),
      s = (i % 2) * 1.8,
      q = [x + s * 0.6, y - s * 0.8];
    if ([A, B].some((P) => U.insideP(P, ...q) || U.edgeDist(P, ...q) < 1.7) || Object.values(W).some((P) => U.insideP(P, ...q)))
      continue;
    T(x + s * 0.6, y - s * 0.8, 0.12, { a: i, color: 0xe9dfca });
    if (i % 3) P.dine(x + s * 0.6, y - s * 0.8, 0.12, i);
    if (i % 3 === 0) k.part('parasol', x, y, 0.12, { color: 0xf0e8d6 });
  }
  for (let i = 0; i < 7; i++) k.glow(...lerp([488, 434], [526, 460], (i + 0.5) / 7), 5.5, 0xffc27c, 2, 0.2);
}
