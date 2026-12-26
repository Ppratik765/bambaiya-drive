// The Novotel: two slabs of white window boxes, one behind the other, on a podium with a kidney-shaped pool. And Siam Kit: parking floors under
// a wide roof deck dotted with skylights, with a white gridded slab at its western end.
import { grid, rnd, H, face3, bar, brand, court, poster } from './lib.js';
const { cos, sin, PI } = Math;
export function* novotel(k) {
  const b0 = k.take(53);
  k.take(105);
  const g = grid(415.4, -24.7, -0.173),
    POD = 16,
    r = rnd(5.3);
  k.style({ name: 'novo-box', from: 'hotel-grid', bay: 3.18, floor: 3.27, wall: 0xf4f2ea, trim: 0xfbfaf5, side: 0.3, sill: 0.85, head: 0.35, recess: 0.12, slab: [0.3, 0.75], fins: [1, 0.34, 0.75], ground: 0, crown: 1.2, corner: 0.4, dirt: 0.28, warm: 0.9, lit: 1.05, street: 'none', panes: [2, 1], frame: 0.07, spandrel: 'wall' }); // prettier-ignore
  k.style({ name: 'novo-end', from: 'blank-plaster', wall: 0xf1eee5, joint: [3.18, 3.27], dirt: 0.4 });
  k.style({ name: 'novo-pod', from: 'hotel-grid', bay: 4.2, floor: 4, ground: 5.4, streetBay: 5, street: 'lobby', wall: 0xdfdbd0, trim: 0xcac3b2, side: 0.6, sill: 1.1, head: 0.7, recess: 0.35, fins: [1, 0.4, 0.45], slab: [0.35, 0.25], crown: 1.4, dirt: 0.4, warm: 1, lit: 1.2, room: 'lobby' }); // prettier-ignore
  // podium; its western half carries the pool deck a little lower than the roof behind
  k.tower(b0.foot, 0, POD, 'novo-pod', { seed: 0.4, roof: { parapet: 1.2, surface: 'roof-screed', tint: [1.1, 1.02, 0.9], program: 'none', beacons: false } }); // prettier-ignore
  const deck = POD - 1.2;
  pool(k, g, deck, r);
  // the slabs: long sides are egg crates, ends are blank with one stair window
  const north = g.rect(0.3, 42.4, 18.4, 75.4),
    south = g.rect(18.6, 22.6, 37.6, 59.7),
    roof = { parapet: 1.1, surface: 'roof-screed', tint: [1.08, 1.05, 1], program: 'none', beacons: false };
  k.tower(north, deck, 68.5, 'novo-box', { up: true, seed: 0.31, styles: { 0: 'novo-end', 2: 'novo-end' }, blind: [0, 2], roof });
  k.tower(south, deck, 71.4, 'novo-box', { up: true, seed: 0.57, styles: { 0: 'novo-end', 2: 'novo-end' }, blind: [0, 2], roof });
  // the southern slab steps down towards the lane, every step a terrace
  [
    [60.2, 19.8],
    [49.4, 16.6],
    [38.6, 13.2],
    [27.8, 9.8],
  ].forEach(([h, v], i, S) => {
    const v1 = i ? S[i - 1][1] : 22.6;
    k.tower(g.rect(18.6, v, 37.6, v1), deck, h, 'novo-box', { up: true, seed: 0.57, skip: [2], styles: { 0: 'novo-box' }, roof: { parapet: 1, surface: 'roof-screed', tint: [1.08, 1.05, 1], program: 'none', beacons: false } }); // prettier-ignore
    for (let u = 20; u < 37; u += 2.2) if (r.is(0.7)) k.shrub(...g(u, v + 0.7), h - 0.8, r.in(0.6, 1.1));
    k.lamp(...g(28, v + 1.6), h + 0.4, { color: 0xffc27a, size: 0.14, power: 1.4 });
  });
  // upper part of the podium between the slabs
  k.tower(g.rect(1.2, 33, 18.6, 42.4), deck, 21, 'novo-pod', {
    up: true,
    seed: 0.7,
    roof: { parapet: 0.8, program: 'small', beacons: false },
  });
  yield;
  // penthouse over the joint, plant screens, cooling towers in pairs
  k.tower(g.rect(8, 50, 29, 59.6), 67.4, 76.5, 'novo-end', { up: true, blank: true, roof: { parapet: 0.6, program: 'none', surface: 'roof-screed', beacons: false } }); // prettier-ignore
  k.tower(g.rect(14, 51.5, 23, 58), 76, 80, 'plant-louvre', { up: true, tint: [1.2, 1.2, 1.16], roof: { parapet: 0.3, program: 'none', beacons: true } }); // prettier-ignore
  for (const [u, v] of [[6.5, 64], [11.6, 64], [6.5, 69.6], [11.6, 69.6]]) k.coolingTower(...g(u, v), 67.4, 2.2, { h: 4.2, color: 0xd8d6ca }); // prettier-ignore
  k.solid((b) =>
    b
      .at(...g(9, 66.8), g.a, 67.4)
      .ink(0x9b9f9e, H.steel)
      .box(0, 0, 0, 11.5, 0.5, 11.6),
  );
  k.duct([g(15.4, 61), g(15.4, 73)], 67.4, { w: 1.1 }).pipes([g(3, 61), g(3, 74)], 67.4, { w: 0.9 });
  for (let i = 0; i < 7; i++) k.part('vrf', ...g(21 + (i % 2) * 1.5, 26 + i * 1.6), 70.3, { a: g.a + PI / 2 });
  k.stairHut(...g(28, 28), 70.3, { a: g.a, L: 6, W: 4, H: 3.2 })
    .tank(...g(33.5, 34), 70.3, 1.5, 3)
    .tank(...g(33.5, 38), 70.3, 1.5, 3);
  k.chiller(...g(26, 44), 70.3, { a: g.a + PI / 2 })
    .chiller(...g(30, 44), 70.3, { a: g.a + PI / 2 })
    .duct([g(22, 36), g(35, 36)], 70.3, { w: 1.2 });
  k.dish(...g(22, 49), 70.3, 1.6)
    .dish(...g(25, 48.4), 70.3, 1.1)
    .mast(...g(12, 56), 76, 9);
  // name high on the southern end and on the northern one; a line of light along each parapet
  const S = [g(18.6, 22.6), g(37.6, 22.6)],
    N = [g(18.4, 75.4), g(0.3, 75.4)],
    W = [g(0.3, 75.4), g(0.3, 42.4)];
  k.sign({ text: 'NOVOTEL', wall: S, h: 65.6, w: 14.6, high: 2.8, style: 'letters', color: 0xf4f7ff, out: 0.4, depth: 0.35 });
  k.sign({ text: 'NOVOTEL', wall: N, h: 62.8, w: 14, high: 2.7, style: 'letters', color: 0xf4f7ff, out: 0.4, depth: 0.35 });
  k.sign({ text: 'NOVOTEL', upright: true, wall: [g(0.3, 42.4), g(18.4, 42.4)], t: 0.42, h: 29, w: 4.4, high: 33, style: 'letters', color: 0xf4f7ff, out: 0.35, depth: 0.35 }); // prettier-ignore
  k.solid((b) => {
    b.ink(0xffd9a0, H.neon);
    for (const P of [north, south]) {
      const h = P === north ? 68.2 : 71.1;
      P.forEach((p, i) => {
        const q = P[(i + 1) % 4],
          a = Math.atan2(q[1] - p[1], q[0] - p[0]);
        b.at((p[0] + q[0]) / 2, (p[1] + q[1]) / 2, a, h).box(0, 0, 0.84, Math.hypot(q[0] - p[0], q[1] - p[1]) + 1.5, 0.12, 0.08);
      });
    }
  });
  for (const p of [north[0], north[3], south[1], south[2]]) k.beacon(p[0], p[1], 72);
  // porte cochere on the eastern side, banners, lobby glow
  k.solid((b) => {
    b.at(...g(41, 30), g.a, 5.2)
      .ink(0xd9d2c2, H.white)
      .box(0, 0, 0, 7, 0.7, 20)
      .ink(0xffe2b0, H.lamp)
      .box(0.4, -0.06, 0, 4.6, 0.07, 18);
    for (const v of [-9, -3, 3, 9]) b.ink(0xb7a88c, H.stone).box(2.8, -5.2, v, 0.7, 5.2, 0.7);
  });
  k.glow(...g(41, 30), 11, 0xffd9a0, 2.4);
  const w = [g(0, 75), g(0, 0)];
  for (const [i, s] of ['toki', 'matcha', 'bright', 'under', 'hair'].entries()) brand(k, s, 'wide', { wall: w, t: 0.12 + i * 0.18, h: 4.3, w: 6, out: 0.5, bright: 0.9 }); // prettier-ignore
  k.sign({
    text: 'ROOFTOP POOL BAR',
    wall: W,
    t: 0.5,
    h: 17.2,
    w: 8,
    high: 0.9,
    style: 'neon',
    color: 0xff5fa2,
    out: 0.7,
    depth: 0.08,
  });
}
// kidney-shaped pool, loungers, thatched bar, palms, hedge
function pool(k, g, h, r) {
  const cx = 11,
    cy = 17.5,
    K = (s, d = 0) =>
      Array.from({ length: 36 }, (_, i) => {
        const t = (i / 36) * 2 * PI,
          R = 1 - 0.22 * cos(t) - 0.1 * cos(2 * t + 0.4);
        return g(cx + (6.3 * s * R + d) * cos(t) + 1.2, cy + (11 * s * R + d) * sin(t));
      });
  const hole = K(1);
  k.flat(g.rect(0.8, 0.8, 38, 32.6), h + 0.3, 'paving', { a: g.a, holes: [hole], tint: [0.92, 0.86, 0.78] });
  k.flat(hole, h + 0.2, 'pool');
  court(k, hole, h + 0.18, h + 0.34, 'coping', { blank: true });
  k.ring(K(1, 0.55), hole, h + 0.34, 'coping');
  k.solid((b) => {
    // island bar with a pyramid roof
    b.at(...g(25, 12), g.a, h + 0.3)
      .ink(0x6b4a2c, H.plain)
      .box(0, 0, 0, 5, 1.1, 4)
      .ink(0x7a6644, H.cloth);
    for (let i = 0; i < 4; i++) {
      const a = (i * PI) / 2 + PI / 4,
        c = ((i + 1) * PI) / 2 + PI / 4,
        R = 5;
      b.tri(b.P(cos(a) * R, 2.8, sin(a) * R), b.P(0, 5.6, 0), b.P(cos(c) * R, 2.8, sin(c) * R));
      b.box(cos(a) * 3.2, 0, sin(a) * 3.2, 0.2, 3.2, 0.2);
    }
    b.ink(0xffc27a, H.lamp).box(0, 2.6, 0, 2, 0.2, 2);
  });
  k.solid((b) => {
    for (let i = 0; i < 15; i++) {
      b.at(...(i < 9 ? g(2.2, 6 + i * 2.6) : g(17.6, 12 + (i - 9) * 2.6)), g.a + (i < 9 ? 0 : PI), h + 0.3);
      b.ink(0xf4f1e8, H.white).box(0.3, 0.3, 0, 1.3, 0.1, 0.62).push().move(-0.32, 0.36, 0).tilt(0, -0.6).box(-0.3, 0, 0, 0.7, 0.08, 0.62).pop(); // prettier-ignore
    }
  });
  for (let i = 0; i < 8; i++) k.part('parasol', ...g(i % 2 ? 2.4 : 17.4, 7.4 + i * 2.8), h + 0.3, { color: 0xf0e4cc, s: 0.95 });
  for (const [u, v] of [[2, 2], [7, 2], [14, 2.4], [20, 2.4], [32, 3], [36, 8], [2, 31], [9, 31.6], [15, 31], [22, 4], [30, 7]]) k.palm(...g(u, v), h + 0.3, r.in(4, 7)); // prettier-ignore
  for (let v = 1.4; v < 40; v += 1.2) k.shrub(...g(1.2, v), h + 0.2, r.in(0.8, 1.4));
  for (let u = 2; u < 36; u += 1.3) k.shrub(...g(u, 1.3), h + 0.2, r.in(0.8, 1.4));
  k.glow(...g(cx + 1, cy), 13, 0x32c8dc, 2, h + 0.36);
  for (let i = 0; i < 12; i++) k.lamp(...K(1, 1.6)[i * 3], h + 0.8, { color: 0xffc27a, size: 0.13, power: 1.4 });
  k.bulbs(g.at(22, 6, h + 5), g.at(36, 24, h + 5), { n: 18, sag: 1.2 }).bulbs(g.at(36, 6, h + 5), g.at(22, 24, h + 5), {
    n: 18,
    sag: 1.2,
  });
}
export function* kitti(k) {
  const { foot } = k.take(28),
    g = grid(391.9, -84.1, -0.155), // u east along the southern side, v north
    [, , , , , SE, NE] = foot,
    D = 42.5;
  k.style({ name: 'kit-park', from: 'carpark', bay: 8, floor: 3.3, sill: 1, head: 0.35, side: 0.06, wall: 0x8f8c84, trim: 0x6a6c6a, louvres: [0, 0.12, 0.2], slab: [0.35, 0.3], crown: 1.1, lit: 0.8, dirt: 0.7, street: 'none' }); // prettier-ignore
  k.style({ name: 'kit-shops', from: 'mall-glass', bay: 2.7, floor: 5, ground: 5.4, streetBay: 5.4, wall: 0x3a3d3f, trim: 0x8c8f8e, crown: 0.6, lit: 1.35, warm: 0.55, slab: [0.5, 0.3] }); // prettier-ignore
  k.style({ name: 'kit-plain', from: 'mall-panels', wall: 0x8b8d8b, trim: 0x2e3133, bay: 4, floor: 3.5, joint: [4, 1.75], p: 0.62, side: 0.4, sill: 1, head: 0.5, recess: 0.25, crown: 1, street: 'none', night: 'office', room: 'office', lit: 1.3, warm: 0.25, dirt: 0.6 }); // prettier-ignore
  k.style({ name: 'kit-grid', from: 'block-grid', wall: 0xeceae3, trim: 0xf5f3ec, bay: 5.2, floor: 7.4, sill: 0.35, head: 0.3, side: 0.3, recess: 0.3, panes: [4, 3], ground: 0, street: 'none', crown: 1.4, corner: 0.3, lit: 1.2, warm: 0.35, dirt: 0.35, spandrel: 'wall', glass: 0xb9c2c0, shine: 0.05, curtain: 0.8 }); // prettier-ignore
  k.style({ name: 'kit-strip', from: 'block-ribbon', wall: 0xd9d6cc, trim: 0xeeece4, bay: 3.4, floor: 3.5, ground: 0, street: 'none', night: 'office', room: 'office', lit: 1.4, warm: 0.25, crown: 1, dirt: 0.5 }); // prettier-ignore
  const roof = { program: 'none', parapet: 1.1, surface: 'roof-screed', tint: [0.74, 0.68, 0.63], beacons: false };
  // shops at the foot on the whole plot, the body above a little narrower in the west and the east
  k.tower(foot, 0, 11, 'kit-shops', { seed: 0.23, roof: { ...roof, program: 'small' } });
  const [n0, n1, s1, s0] = [g(4.3, 48.6), [NE[0] - 2.6, NE[1] + 0.4], [SE[0] - 2.6, SE[1] + 1.4], g(4.3, 1)];
  k.tower([s0, s1, n1, n0], 9.9, D, 'kit-plain', { up: true, seed: 0.37, styles: { 0: 'kit-park', 1: 'kit-park' }, roof });
  const d = D - 1.1;
  // small domes on a 4 m grid, every fourth a larger skylight with a lamp: the white dots of the photographs
  k.solid((b) => {
    b.ink(0xf4f4f0, H.white);
    for (let i = 0; i < 21; i++)
      for (let j = 0; j < 11; j++) {
        const [u, v] = [13 + i * 3.95, 5 + j * 3.8];
        if (((i + 1) % 2 === 0 && j % 2 === 0) || (v < 23.5 && u < 62.5) || (v > 36.5 && u > 57.5) || (v < 18 && u > 63))
          continue;
        b.at(...g(u, v), g.a, d).box(0, 0, 0, 0.95, 0.32, 0.95, 0.7);
      }
  });
  for (let i = 0; i < 11; i++)
    for (let j = 0; j < 6; j++) {
      const [u, v] = [16 + i * 7.9, 5 + j * 7.6];
      if ((v < 23 && u < 62) || (v > 37 && u > 58)) continue;
      const p = g(u, v);
      k.part('hatch', ...p, d, { a: g.a, s: 1.25, color: 0xf2f2ee });
      k.lamp(p[0], p[1], d + 1.3, { color: 0xdfeaff, size: 0.22, power: 1.3 });
    }
  yield;
  // white slab along the western side, a finned strip at each end of it
  k.tower(g.rect(0.3, 2.6, 9.4, 30.8), 9.9, 55.6, 'kit-grid', {
    up: true,
    seed: 0.61,
    roof: { program: 'office', parapet: 1.4, beacons: true },
  });
  k.solid((b) => {
    for (const [v0, v1] of [
      [26.4, 31],
      [2.4, 4.4],
    ])
      // prettier-ignore
      for (let v = v0; v <= v1; v += 0.75) b.at(...g(-0.1, v), g.a, 11).ink(0xc9cac4, H.metal).box(0, 0, 0, 0.9, 45.4, 0.16);
    // the open stair behind it: a screen of white bars in all directions before a dark shaft
    b.at(...g(4.1, 39.8), g.a, 11)
      .ink(0x1d2123, H.plain)
      .box(0, 0, 0, 0.3, 31, 17);
    b.ink(0xe9e8e2, H.steel);
    const T = [[31.4, 11, 35, 24], [35, 24, 31.4, 33], [31.4, 33, 36, 42], [35, 24, 41, 15], [41, 15, 38, 11], [41, 15, 48.2, 22], [48.2, 22, 42, 30], [42, 30, 35, 24], [42, 30, 36, 42], [42, 30, 48.2, 38], [48.2, 38, 44, 42], [41, 15, 44, 11], [36, 33.5, 48, 33], [33, 17, 41, 15], [45, 26, 46, 34]]; // prettier-ignore
    for (const [v0, h0, v1, h1] of T) bar(b, g.at(3.7, v0, h0), g.at(3.7, v1, h1), 0.5);
    for (const v of [31.4, 48.3]) bar(b, g.at(3.6, v, 11), g.at(3.6, v, D), 0.8);
  });
  for (let i = 0; i < 8; i++) k.lamp(...g(3.2, 33 + ((i * 5) % 14)), 13 + i * 3.6, { color: 0xcfe2ff, size: 0.24, power: 1.6 });
  // upper storeys along the south, pale sheds and a white screen wall in the north-east
  k.tower(g.rect(9.4, 1.6, 61, 22), d, 48.6, 'kit-strip', { up: true, seed: 0.82, roof: { program: 'none', parapet: 1, surface: 'roof-screed', tint: [0.95, 0.93, 0.9], beacons: false } }); // prettier-ignore
  const e = 47.6,
    r = rnd(8.2);
  k.solid((b) =>
    b
      .at(...g(17.6, 8), g.a, e)
      .ink(0xe9e9e4, H.white)
      .box(0, 0, 0, 9.6, 2.6, 4.6),
  );
  for (let i = 0; i < 4; i++) k.part('coolRound', ...g(14.2 + i * 2.3, 8), e + 2.2, { s: 1, size: [1, 0.6, 1], color: 0x3a3f41 });
  k.duct([g(24, 8), g(46, 8)], e, { w: 1.4 }).duct([g(34, 8), g(34, 19)], e, { w: 1 }).stairHut(...g(54, 16), e, { a: g.a, L: 6, W: 4 }).chiller(...g(42, 14), e, { a: g.a }); // prettier-ignore
  for (let i = 0; i < 9; i++) k.part('vrf', ...g(14 + i * 1.3, 18), e, { a: g.a });
  for (let i = 0; i < 16; i++) k.part(r.pick(['hatch', 'mushroom', 'block', 'turbine']), ...g(r.in(11, 60), r.in(3, 21)), e, { a: g.a, s: r.in(0.7, 1.3), color: 0xaeb2b0 }); // prettier-ignore
  const shed = (u0, v0, u1, v1, h, w) =>
    k.solid((b) => {
      const m = (v0 + v1) / 2;
      b.at(0, 0, 0, 0).ink(0xe4e4de, H.sheet);
      face3(b, [g.at(u0, v0, w), g.at(u1, v0, w), g.at(u1, m, h), g.at(u0, m, h)]);
      face3(b, [g.at(u0, m, h), g.at(u1, m, h), g.at(u1, v1, w), g.at(u0, v1, w)]);
      b.ink(0x8e9290, H.steel);
      for (const u of [u0 + 0.2, (u0 + u1) / 2, u1 - 0.2]) for (const v of [v0 + 0.3, v1 - 0.3]) b.at(...g(u, v), g.a, d).box(0, 0, 0, 0.25, w - d, 0.25); // prettier-ignore
    });
  shed(62, 38.6, 74, 46.6, 47.2, 45.2);
  shed(75, 38, 97, 46.4, 46.6, 44.8);
  shed(74, 27, 80, 37, 45, 44.4);
  shed(92, 27, 98, 33, 45, 44.4);
  k.solid((b) =>
    b
      .at(...g(70, 47.9), g.a, d)
      .ink(0xe9e8e2, H.white)
      .box(0, 0, 0, 56, 2.6, 0.3),
  );
  k.coolingTower(...g(88, 14), d, 2, {}).coolingTower(...g(93, 14), d, 2, {}).duct([g(66, 14), g(85, 14)], d, { w: 1.2 }).stairHut(...g(68, 6), d, { a: g.a, L: 5, W: 3 }); // prettier-ignore
  // the schools hang their boards on the bare wall to the lane; a screen on the corner to Henri Dunant Road
  const N = [n1, n0],
    E = [s1, n1],
    S = [foot[3], foot[5]];
  for (const [i, q] of ['nine', 'aey', 'octet', 'pim'].entries())
    brand(k, q, 'square', { wall: N, t: 0.2 + i * 0.2, h: 26, w: 13, out: 0.4, bright: 0.85 });
  for (const [i, q] of ['phys', 'ton', 'nine', 'under', 'aey', 'bright'].entries()) {
    brand(k, q, 'long', { wall: [foot[5], foot[6]], t: 0.1 + i * 0.16, h: 6, w: 9, out: 0.5 });
    brand(k, q, 'long', { wall: S, t: 0.1 + i * 0.16, h: 6, w: 8, out: 0.5 });
  }
  k.board({ wall: N, t: 0.38, h: 13.6, w: 30, high: 10.4, out: 0.6, seed: 0.81 });
  poster(k, 'exam', { wall: N, t: 0.74, h: 13.6, w: 21.8, out: 0.6, bright: 1.1 });
  k.screen({ wall: E, t: 0.7, h: 14, w: 21, high: 13, out: 0.7, power: 1, seed: 0.57 });
  k.sign({
    text: 'SIAM KIT',
    wall: [g(0.3, 30.8), g(0.3, 2.6)],
    h: 49.6,
    w: 14,
    high: 3,
    style: 'letters',
    color: 0x2f7ae0,
    out: 0.5,
    depth: 0.35,
  });
  for (const [i, q] of ['octet', 'nine', 'pim'].entries()) brand(k, q, 'blade', { wall: [g(0, 48), g(0, 0)], t: 0.14 + i * 0.32, h: 5.6, high: 11, out: 0.2 }); // prettier-ignore
  for (const p of [g(1, 3), g(9, 3), g(1, 30), g(9, 30)]) k.beacon(p[0], p[1], 56);
  k.glow(...g(50, 52), 16, 0xe6f0ff, 1.2);
}
