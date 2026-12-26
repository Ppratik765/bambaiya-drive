// Siamscape: a podium of tall pointed arches in front of parking floors, a black glass box over it with a garden and a running track on its
// roof at 58 m, and a black office tower of 137 m on its eastern half. The five cooling towers and the white dome are on the photographs.
import { grid, rnd, H, face3, court, brand } from './lib.js';
import { FOOD, SCHOOL, STYLE } from './brands.js';
const { cos, sin, PI } = Math;
export function* scape(k) {
  k.take(34);
  const g = grid(0.1, -14.6, -0.157),
    W0 = 4.8, // the ground floor steps back from the kerb on Phaya Thai Road
    E0 = 104.1,
    N0 = 41.9,
    T0 = 58, // west side of the tower
    ARCH = 38.6,
    BOX = 40,
    DECK = 58,
    TOP = 136.8;
  k.style({ name: 'scape-park', from: 'carpark', bay: 4.1, floor: 3.35, sill: 0.95, head: 0.3, side: 0.08, wall: 0x2b2e30, trim: 0x55595a, louvres: [4, 0.12, 0.25], slab: [0.3, 0.2], crown: 0.5, lit: 1.1, warm: 0.7, dirt: 0.3, street: 'none' }); // prettier-ignore
  k.style({ name: 'scape-shop', from: 'mall-glass', bay: 2.05, floor: 7.4, ground: 7.6, street: 'shop', streetBay: 6.2, crown: 0.4, wall: 0x1b2023, trim: 0x34383a, glass: 0x24343a, lit: 1.2, warm: 0.75 }); // prettier-ignore
  k.style({
    name: 'scape-foot',
    from: 'scape-shop',
    floor: 3.8,
    sill: 0.1,
    head: 0.35,
    slab: [0.7, 0.15],
    roomBays: 3,
    lit: 1.35,
  }); // two floors of shops, no street storey
  k.style({ name: 'scape-box', from: 'office-dark', bay: 1.5, floor: 4.3, sill: 0.3, head: 0.1, corner: 0, crown: 0.8, wall: 0x0e1418, glass: 0x0d151a, trim: 0x2a3034, shine: 0.36, slab: [0.12, 0.05], fins: [2, 0.05, 0.16], street: 'none', room: 'lobby', night: 'office', lit: 1.25, warm: 0.62, depth: 10, roomBays: 6, top: 'plain' }); // prettier-ignore
  k.style({ name: 'scape-tower', from: 'office-dark', bay: 1.5, floor: 4.05, sill: 0.75, head: 0.08, corner: 0, crown: 0, wall: 0x0c1114, glass: 0x0b1216, trim: 0x343b3f, shine: 0.36, slab: [0.2, 0.12], fins: [0, 0, 0], street: 'none', lit: 0.95, warm: 0.3, roomBays: 5, curtain: 0.3 }); // prettier-ignore
  k.style({ name: 'scape-crown', from: 'plant-louvre', bay: 3, floor: 6, wall: 0x171c1f, trim: 0x2b3134, louvres: [15, 0.06, 0.14], fins: [1, 0.12, 0.3], dirt: 0.1, led: [0xd8ecff, 'slabs', 1, 0.9], slab: [0.2, 0.14] }); // prettier-ignore
  const seed = 0.417;
  // ---- podium: glass behind, arches in front ----
  const back = g.rect(W0 + 1.7, 1.7, E0 - 0.6, N0 - 1.7);
  k.tower(back, 0, 8, 'scape-foot', { up: true, seed, roof: false });
  const names = rnd(34.7);
  for (const [i, j] of [[0, 1], [2, 3]]) for (let n = 0; n < 16; n++) brand(k, names.pick([FOOD, STYLE, SCHOOL][n % 3]), 'long', { wall: [back[i], back[j]], t: (n + 0.5) / 16, h: 3.95, w: 4.8, high: 0.8, out: 0.2 }); // prettier-ignore
  k.tower(back, 8, BOX, 'scape-park', { seed, up: true, roof: false });
  const sides = [
    [g(W0, N0), g(W0, 0), 3, 3.7],
    [g(W0, 0), g(E0, 0), 8, 2.5],
    [g(E0, N0), g(W0, N0), 8, 2.5],
    [g(E0, 0), g(E0, N0), 3, 2.6],
  ];
  k.solid((b) => sides.forEach(([p, q, n, pier]) => arches(b, k, p, q, n, pier, ARCH)));
  // band that closes the arches, soffit of the box, lights under it
  k.tower(g.rect(W0 - 0.15, -0.15, E0 + 0.15, N0 + 0.15), ARCH, BOX + 0.6, 'blank-concrete', { up: true, blank: true, relief: false, tint: [1.05, 1.02, 0.96], roof: false }); // prettier-ignore
  k.tower(g.rect(W0, 0, E0, N0), BOX + 0.6, DECK, 'scape-box', { up: true, seed, roof: false });
  yield;
  // wide stairs and a canopy towards Phaya Thai Road
  k.solid((b) => {
    for (let i = 0; i < 5; i++) {
      b.at(...g(1.1 + i * 0.75, N0 / 2), g.a, 0)
        .ink(0xb9b2a4, H.stone)
        .box(0, 0, 0, 0.8, 0.16 * (i + 1), N0 - 3);
    }
    b.at(...g(1.9, N0 / 2), g.a, 5.6)
      .ink(0x1d2123, H.steel)
      .box(0, 0, 0, 6.6, 0.4, 24)
      .ink(0xffe8c4, H.lamp);
    for (let i = 0; i < 9; i++) b.box(0, -0.04, -10 + i * 2.5, 5.2, 0.05, 0.12);
    b.ink(0x1d2123, H.steel);
    for (const v of [-9.5, 0, 9.5]) b.box(-2.7, -5.6, v, 0.3, 5.7, 0.3);
  });
  for (let i = 0; i < 5; i++) k.glow(...g(1.5, 5 + i * 8), 6, 0xffe0b0, 1.5);
  // light out of the arches on both long sides
  for (let i = 0; i < 8; i++) for (const v of [-2, N0 + 2]) k.glow(...g(W0 + (i + 0.5) * 12.4, v), 6.5, 0xffb27a, 1.5);
  // ---- the giant screen round the corner to the junction, and the name ----
  k.screen({ path: [g(35, N0 + 0.8), g(W0 - 0.8, N0 + 0.8), g(W0 - 0.8, 17)], h: 41.6, high: 15, power: 1.25, seed: 0.613 });
  k.sign({ text: 'SIAMSCAPE', wall: [g(W0, 15.5), g(W0, 1)], h: 48, w: 13, high: 1.9, style: 'letters', out: 0.3, depth: 0.3 });
  k.sign({
    text: 'SIAMSCAPE',
    wall: [g(T0 - 2, N0), g(37, N0)],
    h: 47.5,
    w: 17,
    high: 2.5,
    style: 'letters',
    out: 0.3,
    depth: 0.3,
  });
  k.board({ wall: [g(W0, 0), g(E0, 0)], t: 0.2, h: 43, w: 26, high: 12.5, out: 0.5, seed: 0.27, bright: 1.1 });
  // ---- garden and running track ----
  const notch = [g.rect(32, 0.7, 38, 6), g.rect(32, 36, 38, N0 - 0.7)],
    lawn = [[8, 7], [30, 6.5], [30, 14], [24, 19], [27, 27], [30, 30], [29, 35.5], [11, 35.5], [8, 31]]; // prettier-ignore
  const { deck } = k.roof(g.rect(W0, 0, E0, N0), DECK, { parapet: 1.3, thick: 0.4, program: 'none', surface: 'roof-screed', tint: [1.42, 1.12, 0.92], holes: notch, edge: 'coping', beacons: false }); // prettier-ignore
  for (const n of notch) {
    court(k, n, deck - 7, deck, 'scape-shop', { seed: 0.2 });
    k.flat(n, deck - 7, 'roof-dark');
    k.fence([...n, n[0]], deck, { glass: true });
    k.glow(...g(35, n === notch[0] ? 3.4 : 38.5), 5, 0xffd9a0, 1.6, deck - 6.8);
  }
  k.garden(g.poly(lawn), deck + 0.12, { trees: 0.035, shrubs: 0.22, seed: 0.3, tall: [3.5, 7] });
  track(k, g, deck);
  k.fence([g(T0 - 0.5, 0.9), g(W0 + 0.9, 0.9), g(W0 + 0.9, N0 - 0.9), g(T0 - 0.5, N0 - 0.9)], DECK, { glass: true, H: 1.2 });
  yield;
  // ---- the tower ----
  const P = g.rect(T0, 0, E0, N0);
  k.tower(P, DECK - 1.3, 129.5, 'scape-tower', { up: true, seed: 0.77, roof: false });
  k.tower(P, 129.5, TOP, 'scape-crown', { up: true, seed: 0.77, roof: false });
  const I = g.rect(T0 + 2.4, 2.4, E0 - 2.4, N0 - 2.4),
    floor = 131.4;
  court(k, I, floor, TOP, 'blank-metal', { blank: true, tint: [0.16, 0.18, 0.2] });
  k.ring(P, I, TOP, 'roof-dark', { tint: [0.5, 0.55, 0.6] });
  k.flat(I, floor, 'roof-dark', { tint: [0.45, 0.48, 0.52] });
  k.tower(g.rect(66, 14.5, 94, 29), floor, 138.6, 'scape-crown', { up: true, roof: { program: 'none', parapet: 0.4, surface: 'roof-dark', tint: [0.4, 0.42, 0.46], beacons: false } }); // prettier-ignore
  k.tower(g.rect(62.6, 17, 66, 27), floor, 135, 'plant-louvre', { up: true, tint: [0.3, 0.32, 0.34], roof: { program: 'none', parapet: 0.2, beacons: false, surface: 'roof-dark' } }); // prettier-ignore
  k.solid((b) => {
    const [x, y] = g(78.9, 21.7);
    b.at(x, y, 0, 138.1).ink(0xf0f1ee, H.white);
    b.loft([[3.1, 0], [3.7, 0.9], [3.95, 2.1], [3.8, 3.3], [3.2, 4.5], [2.2, 5.4], [1, 5.9], [0.01, 6]], 28); // prettier-ignore
    // white tray for the cooling towers, catwalk along the plant
    b.at(...g(98, 21.9), g.a, floor)
      .ink(0xdfe1dd, H.white)
      .box(0, 3.9, 0, 6.6, 0.6, 27)
      .box(-3.2, 0, 0, 0.3, 6, 27)
      .box(3.2, 0, 0, 0.3, 6, 27);
    b.ink(0xc9ccca, H.steel).box(-19, 5.2, 9.4, 24, 0.14, 1.1).ink(0xc9ccca, H.bars).box(-19, 5.34, 9.9, 24, 1, 0.05);
    for (const s of [-1, 1]) b.ink(0x4a5054, H.steel).box(-20, 0, s * 17.5, 32, 0.9, 0.5);
  });
  for (let i = 0; i < 5; i++) k.coolingTower(...g(98, 11.6 + i * 5.12), floor + 4.5, 2.35, { h: 4.9, color: 0xe4e4de });
  const r = rnd(41);
  for (let i = 0; i < 5; i++) k.chiller(...g(66 + i * 6.4, 7.5), floor, { a: g.a, L: 5.6 });
  for (let i = 0; i < 12; i++) k.part('vrf', ...g(63 + i * 1.6, 36.4), floor, { a: g.a });
  k.duct([g(64, 33), g(92, 33)], floor, { w: 1.3, h: 1.1 }).pipes([g(64, 10.6), g(94, 10.6)], floor, { w: 1.3 });
  // cradle for the window cleaners, its arm over the edge
  k.solid((b) => {
    b.at(...g(88, 36.3), g.a, floor + 0.2)
      .ink(0xc98a22, H.metal)
      .box(0, 0, 0, 3.4, 1.6, 2)
      .box(0, 1.6, 0, 1, 5, 1);
    b.rod([0, 6.4, 0], [0, 7.6, -8], 0.3, 0.2, 4).rod([0, 6.6, 0], [0, 4.4, 3], 0.4, 0.4, 4);
  });
  k.mast(...g(70, 26), 138.4, 13)
    .dish(...g(90, 18), 138.4, 1.4)
    .dish(...g(88, 26), 138.4, 1);
  P.forEach((p, i) => k.beacon(p[0], p[1], TOP, { period: 1.9, size: 0.85, phase: (i % 2) * 0.5 }));
  for (const [p, q] of [[P[3], P[0]], [P[1], P[2]]])
    k.sign({ text: 'SIAMSCAPE', wall: [p, q], h: 131.2, w: 24, high: 3.6, style: 'letters', out: 0.35, depth: 0.4 }); // prettier-ignore
  k.lamp(...g(r.in(78, 80), 21.7), 144.5, { color: 0xffffff, size: 0.3 });
}
// a row of n pointed arches from p to q, standing 1.6 m in front of the wall; a line of light follows every edge
function arches(b, k, p, q, n, pier, top) {
  const L = Math.hypot(q[0] - p[0], q[1] - p[1]),
    a = Math.atan2(q[1] - p[1], q[0] - p[0]),
    B = L / n,
    spring = 21,
    apex = 36.8,
    D = 1.6,
    S = 11;
  b.at(p[0], p[1], a, 0);
  for (let i = 0; i < n; i++) {
    const x0 = i * B,
      m = x0 + B / 2,
      hw = B / 2 - pier / 2,
      E = [[hw, 0], [hw, 9], [hw, spring]]; // prettier-ignore
    for (let j = 1; j <= S; j++) E.push([j === S ? 0 : hw * cos((j / S) * PI * 0.5) ** 0.82, spring + ((apex - spring) * j) / S]);
    for (const s of [-1, 1]) {
      for (let j = 0; j + 1 < E.length; j++) {
        const [w0, h0] = E[j],
          [w1, h1] = E[j + 1],
          e = s < 0 ? x0 : x0 + B,
          V = (x, h, z) => b.P(x, h, z);
        b.ink(0xcfc7b8, H.stone).quad(V(e, h0, 0), V(m + s * w0, h0, 0), V(m + s * w1, h1, 0), V(e, h1, 0), null, [[0, h0], [2, h0], [2, h1], [0, h1]]); // prettier-ignore
        b.ink(0xb45f40, H.flood).quad(V(m + s * w0, h0, 0), V(m + s * w0, h0, -D), V(m + s * w1, h1, -D), V(m + s * w1, h1, 0), null, [[0, h0], [D, h0], [D, h1], [0, h1]]); // prettier-ignore
        if (h0 >= 6)
          b.ink(0xffb878, H.neon).quad(V(m + s * w0, h0, -0.2), V(m + s * w0 - s * 0.14, h0, -0.12), V(m + s * w1 - s * 0.14, h1 - 0.05, -0.12), V(m + s * w1, h1, -0.2)); // prettier-ignore
      }
    }
    b.ink(0xcfc7b8, H.stone).quad(b.P(x0, apex, 0), b.P(x0 + B, apex, 0), b.P(x0 + B, top, 0), b.P(x0, top, 0), null, [[x0, apex], [x0 + B, apex], [x0 + B, top], [x0, top]]); // prettier-ignore
  }
}
// oval track with three lanes, a court, benches, shade sails and lamps
function track(k, g, deck) {
  const oval = (r, n = 40) =>
    Array.from({ length: n }, (_, i) => {
      const t = (i / n) * 2 * PI,
        c = cos(t),
        s = sin(t);
      return g(31.5 + (Math.abs(c) ** 0.55 * Math.sign(c)) * (22.5 + r), 21 + (Math.abs(s) ** 0.55 * Math.sign(s)) * (15.6 + r)); // prettier-ignore
    });
  k.ring(oval(1.6), oval(-1.5), deck + 0.05, 'roof-screed', { tint: [1.75, 0.62, 0.42], a: 0 });
  k.solid((b) => {
    b.at(0, 0, 0, 0).ink(0xf2eee2, H.plain);
    for (const r of [1.55, 0.5, -0.5, -1.5]) {
      const A = oval(r + 0.05),
        Z = oval(r - 0.05);
      A.forEach((p, i) => {
        const j = (i + 1) % A.length;
        face3(b, [[...p, deck + 0.08], [...A[j], deck + 0.08], [...Z[j], deck + 0.08], [...Z[i], deck + 0.08]]); // prettier-ignore
      });
    }
    // court lines
    const line = (u0, v0, u1, v1, h) => face3(b, [g.at(u0, v0, h), g.at(u1, v0, h), g.at(u1, v1, h), g.at(u0, v1, h)]);
    b.ink(0x2f6f8a, H.plain);
    line(40, 12, 51.5, 30, deck + 0.07);
    b.ink(0xf2eee2, H.plain);
    for (const [u0, v0, u1, v1] of [
      [40, 12, 40.12, 30],
      [51.4, 12, 51.5, 30],
      [40, 12, 51.5, 12.12],
      [40, 29.9, 51.5, 30],
      [40, 20.9, 51.5, 21.02],
      [43.5, 12, 43.6, 17],
      [48, 12, 48.1, 17],
      [43.5, 17, 48.1, 17.1],
      [43.5, 25, 43.6, 30],
      [48, 25, 48.1, 30],
      [43.5, 25, 48.1, 25.1],
    ])
      line(u0, v0, u1, v1, deck + 0.08);
    // sails over the seats
    for (const [u, v, w] of [
      [33, 14, 5],
      [35.5, 27.5, 5.5],
      [54.8, 8.5, 4],
    ]) {
      b.at(0, 0, 0, 0).ink(0xf0ead8, H.white);
      const q = [g.at(u - w / 2, v - w / 2, deck + 4.6), g.at(u + w / 2, v - w / 2, deck + 3.2), g.at(u + w / 2, v + w / 2, deck + 4.9), g.at(u - w / 2, v + w / 2, deck + 3.1)]; // prettier-ignore
      face3(b, q);
      b.ink(0x5a5f62, H.steel);
      for (const c of q) b.at(0, 0, 0, 0).rod([c[0], deck, -c[1]], [c[0], c[2] + 0.15, -c[1]], 0.07, 0.05, 5);
    }
  });
  const r = rnd(9);
  for (let i = 0; i < 16; i++) {
    const p = oval(2.6, 16)[i];
    if (i % 2) k.part('planter', p[0], p[1], deck, { a: r() * 3 });
    k.lamp(p[0], p[1], deck + 1.1, { color: 0xffd9a0, size: 0.16, power: 1.6 });
    k.part('pole', p[0], p[1], deck, { size: [0.05, 1.05, 0.05], color: 0x3a3e40 });
  }
  for (let i = 0; i < 9; i++)
    k.part(i % 3 ? 'parasol' : 'planter', ...g(53.6 + (i % 2) * 1.8, 4 + i * 4.1), deck, { color: 0xe9e2d0, s: 0.9 });
  for (const [u, v] of [[18, 21], [36, 21], [46, 21]]) k.glow(...g(u, v), 13, 0xffd2a0, 1.3, deck + 0.14); // prettier-ignore
}
