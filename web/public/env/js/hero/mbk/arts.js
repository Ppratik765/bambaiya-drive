// North side of Rama I Road: the art centre with its white drum, the stepped tower of Siam Pathumwan House, a dark hotel tower and its neighbours.
import { frame, angle, band, dist, lerp, plain, tree } from './plan.js';
const { cos, sin, PI } = Math;
const RAD = PI / 180;
export function* north1(k) {
  artCentre(k);
  yield;
  pathumwanHouse(k);
  yield;
  stationHotel(k);
  yield;
  small(k);
}
// ---- Bangkok Art and Culture Centre ----
function artCentre(k) {
  k.take(63);
  const T = 50,
    white = 0xe9e7df,
    D = [-44.5, 247, 14.2]; // the drum: centre and radius
  // white walls: upright slits in groups half way up, long level ones above them
  k.style({
    name: 'ba-wall', from: 'block-grid', bay: 5.2, floor: 2.55, corner: 0.2, crown: 0.2, side: 0.5, sill: 0.95, head: 0.9, recess: 0.4, panes: [3, 1],
    wall: white, trim: 0xb9b8b0, glass: 0x1d2529, mat: 'plaster', pattern: 'random', p: 0.4, slab: [0, 0], night: 'all', room: 'lobby', warm: 0.72, lit: 1.3,
    street: 'blank', ground: 0, dirt: 0.2, relief: { ac: 0, cage: 0, drain: 0, awning: 0, plants: 0 },
  }); // prettier-ignore
  k.style({
    name: 'ba-tall',
    from: 'ba-wall',
    bay: 1.45,
    floor: 3.4,
    side: 0.52,
    sill: 0.45,
    head: 0.45,
    panes: [1, 1],
    p: 0.34,
  });
  k.style({ name: 'ba-plain', from: 'blank-plaster', wall: white, joint: [5.2, 5.1], gap: 0.02, dirt: 0.22 });
  // the curved front to the junction: white courses with slits of glass strewn over them, no two storeys alike
  k.style({
    name: 'ba-front', from: 'block-grid', bay: 3.9, floor: 2.56, corner: 0.6, crown: 3.4, ground: 6.4, side: 0.16, sill: 1.06, head: 0.98, recess: 0.45, wall: white,
    trim: 0xc9c8c0, mat: 'plaster', joint: [0, 2.56], gap: 0.05, glass: 0x1c262b, shine: 0.16, pattern: 'random', p: 0.52, panes: [3, 1], slab: [0, 0], night: 'all',
    room: 'lobby', depth: 9, roomBays: 3, warm: 0.76, lit: 1.35, street: 'lobby', streetBay: 4.2, dirt: 0.18, relief: { ac: 0, cage: 0, drain: 0, awning: 0, plants: 0 },
  }); // prettier-ignore
  k.style({ name: 'ba-glass', from: 'office-bands', bay: 2.1, floor: 5.1, corner: 0.6, crown: 1.4, sill: 0.3, head: 0.5, wall: white, trim: 0xdcdbd4, mat: 'plaster', joint: [0, 0], glass: 0x26343b, shine: 0.22, night: 'all', room: 'lobby', warm: 0.8, lit: 1.2, street: 'none' }); // prettier-ignore
  // west block; its walls lean inwards
  const lo = [[-84.88, 219.32], [-57.69, 214.94], [-49.6, 266], [-76.32, 271.64]], // prettier-ignore
    hi = [[-79.3, 220.4], [-53.6, 216.3], [-46.7, 268.1], [-72.6, 272.1]]; // prettier-ignore
  // a field of one of the leaning walls, t0..t1 along it and h0..h1 up it; neighbours share their edges
  const wall = (i, style, t0 = 0, t1 = 1, h0 = 0, h1 = T, seed = 0.3) => {
    const j = (i + 1) % 4;
    k.surface(
      (t, r) => {
        const e = t0 + (t1 - t0) * t,
          h = h0 + (h1 - h0) * r,
          a = lerp(lo[i], lo[j], e),
          b = lerp(hi[i], hi[j], e);
        return [...lerp(a, b, h / T), h];
      },
      1,
      1,
      style,
      { L: dist(lo[i], lo[j]) * (t1 - t0), y0: h0, H: h1 - h0, seed, up: true },
    );
  };
  for (const i of [0, 1, 2]) wall(i, 'ba-plain');
  // west: read off the photo, three groups of upright slits and a broad field of level ones over them
  const G = [0.09, 0.27, 0.36, 0.52, 0.62, 0.9];
  wall(3, 'ba-plain', 0, 1, 0, 11);
  for (let g = 0; g <= G.length; g++)
    wall(3, g % 2 ? 'ba-tall' : 'ba-plain', g ? G[g - 1] : 0, G[g] ?? 1, 11, 21.4, 0.21 + g * 0.17);
  wall(3, 'ba-plain', 0, 1, 21.4, 25.6);
  wall(3, 'ba-plain', 0, 0.12, 25.6, 43.6);
  wall(3, 'ba-wall', 0.12, 0.9, 25.6, 43.6, 0.52);
  wall(3, 'ba-plain', 0.9, 1, 25.6, 43.6);
  wall(3, 'ba-plain', 0, 1, 43.6, T);
  k.flat(hi, T - 1.6, 'roof-membrane', { tint: [0.86, 0.86, 0.86] });
  k.wall([...hi].reverse(), T - 1.6, T, 'ba-plain', { closed: true, up: true, blank: true, relief: false });
  // the open grid of white beams over the roof
  const R = (s, t) => {
    const a = lerp(hi[0], hi[1], s),
      b = lerp(hi[3], hi[2], s);
    return lerp(a, b, t);
  };
  k.solid((b) => {
    b.ink(0xf4f3ec, k.H.white);
    const beam = (p, q, w = 0.5) => band(b, p, q, T - 0.6, 0.7, w);
    for (let i = 0; i <= 7; i++) beam(R(i / 7, i > 0 && i < 6 ? 0.18 : 0), R(i / 7, 1), i % 7 ? 0.4 : 0.9);
    for (const t of [0, 0.02, 0.18, 0.36, 0.53, 0.7, 0.87, 0.94, 1]) beam(R(0, t), R(1, t), t === 0 || t === 1 ? 0.9 : 0.45);
    // rows of shutters and a parapet cap towards the road
    b.ink(0x7f8688, k.H.grille);
    band(b, R(0.1, 0.36), R(0.45, 0.36), T - 1.5, 0.8, 1.4);
  });
  const q = [R(0.13, 0.03), R(0.78, 0.03), R(0.78, 0.17), R(0.13, 0.17)];
  k.flat(q, T - 0.2, 'roof-dark');
  k.solar(q, T - 0.1, { a: angle(hi[0], hi[1]), pitch: 2.2 });
  for (let i = 0; i < 7; i++) k.part(i % 2 ? 'chiller' : 'vrf', ...R(0.18 + (i % 3) * 0.28, 0.42 + i * 0.075), T - 1.6, { a: angle(hi[0], hi[3]), size: i % 2 ? [5, 2, 2] : [1, 1, 1] }); // prettier-ignore
  // east wing with the curved front
  const E = [[-57, 219.5], [-56.09, 224.39], [-51.29, 225.08], [-46, 226.3], [-41.09, 228.02], [-36.7, 230], [-32.66, 232.33], [-26.4, 236.7], [-20.74, 241.9], [-16.8, 246.7], [-13.78, 251.75], [-11.6, 256.4], [-10.37, 261], [-45.05, 266.6], [-52, 262]]; // prettier-ignore
  k.tower(E, 0, 46.5, 'ba-front', { styles: { 12: 'ba-plain', 13: 'ba-plain', 14: 'ba-plain', 0: 'ba-plain' }, smooth: 30, seed: 0.66, roof: { ...plain, parapet: 0.5, surface: 'roof-screed' } }); // prettier-ignore
  k.tower([[-31, 244.5], [-9.5, 260.4], [-39, 264.8], [-46, 262], [-44, 246]], 45.8, T, 'ba-plain', { up: true, blank: true, roof: { ...plain, parapet: 0.5, surface: 'roof-membrane' } }); // prettier-ignore
  // two bands of roof glazing along the edge of the upper roof
  k.solid((b) => {
    for (const [p, q2, w, h0, h1] of [
      [[-31.5, 241.6], [-9.8, 257.8], 2.2, 46.6, 49.6],
      [[-37, 236.4], [-14.6, 252.4], 1, 46.4, 47.4],
    ]) {
      // prettier-ignore
      const l = dist(p, q2);
      b.at((p[0] + q2[0]) / 2, (p[1] + q2[1]) / 2, angle(p, q2), 0).ink(0x3c4b52, k.H.mirror);
      b.quad(b.P(-l / 2, h0, w / 2), b.P(l / 2, h0, w / 2), b.P(l / 2, h1, -w / 2), b.P(-l / 2, h1, -w / 2));
      b.ink(0xf0efe8, k.H.white)
        .box(0, h0 - 0.3, w / 2 + 0.2, l, 0.5, 0.4)
        .box(0, h1 - 0.2, -w / 2 - 0.2, l, 0.5, 0.5);
    }
  });
  for (let i = 0; i < 5; i++) k.part('vrf', -30 + i * 3.4, 257.6 - i * 0.5, T - 0.5, { a: -0.16 });
  k.chiller(-27, 253.4, T - 0.5, { a: 0.6, L: 5 }).stairHut(-37.4, 261.4, T - 0.5, { a: -0.16 });
  // the drum: a white ring round a terrace; its south half rises to a slanting disc of roof
  const plane = (x, y) => 60.8 - 0.121 * (x - D[0]) + 0.381 * (y - D[1]),
    on = (a, r = D[2]) => [D[0] + cos(a * RAD) * r, D[1] + sin(a * RAD) * r],
    [w0, e0] = [163, 351.5];
  k.style({ name: 'ba-drum', from: 'blank-plaster', wall: 0xf0eee6, dirt: 0.35 });
  k.surface((t, r) => {
    const p = on(w0 + (e0 - w0) * t);
    return [...p, 40 + (plane(...p) - 40) * r];
  }, 40, 1, 'ba-drum', { L: 47, y0: 40, H: 24, up: true }); // prettier-ignore
  k.surface((t, r) => [...on(e0 - 360 + (w0 + 360 - e0) * t), 40 + 12.4 * r], 32, 1, 'ba-drum', {
    L: 42,
    y0: 40,
    H: 12,
    up: true,
  });
  k.surface((t, r) => [...on(w0 - (w0 + 360 - e0) * t, D[2] - 0.7), 47.6 + 4.8 * r], 32, 1, 'ba-drum', {
    L: 42,
    y0: 47.6,
    H: 5,
    up: true,
  });
  k.flat(k.U.circle(D[0], D[1], D[2] - 0.6, 40), 47.6, 'paving');
  const W0 = on(w0),
    E0 = on(e0);
  k.surface((t, r) => {
    const p = lerp(E0, W0, t);
    return [...p, 47.6 + (plane(...p) - 47.6) * r];
  }, 1, 1, 'ba-glass', { L: dist(W0, E0), y0: 47.6, H: 12, up: true }); // prettier-ignore
  k.solid((b) => {
    b.at(0, 0, 0, 0);
    const v = (p, h) => b.P(p[0], h, -p[1]),
      n = 28,
      A = (i, r) => on(w0 + ((e0 - w0) * i) / n, r);
    // slanting roof as a fan from the middle of the chord, with a thin raised rim
    const c = lerp(W0, E0, 0.5);
    for (let i = 0; i < n; i++) {
      const p = A(i),
        s = A(i + 1);
      b.ink(0xa9aaa4, k.H.concrete).tri(v(c, plane(...c) - 0.35), v(p, plane(...p) - 0.35), v(s, plane(...s) - 0.35));
      const P2 = A(i, D[2] - 0.6),
        S2 = A(i + 1, D[2] - 0.6);
      b.ink(0xf4f3ec, k.H.white).quad(v(p, plane(...p)), v(s, plane(...s)), v(S2, plane(...S2)), v(P2, plane(...P2)));
      b.quad(v(S2, plane(...S2) - 0.4), v(P2, plane(...P2) - 0.4), v(P2, plane(...P2)), v(S2, plane(...S2)));
    }
    // rim of the ring
    for (let i = 0; i < 28; i++) {
      const g = (j, r) => on(w0 - ((w0 + 360 - e0) * j) / 28, r);
      b.quad(v(g(i + 1, D[2]), 52.4), v(g(i, D[2]), 52.4), v(g(i, D[2] - 0.7), 52.4), v(g(i + 1, D[2] - 0.7), 52.4));
    }
    // glass scales over the atrium
    for (let i = 0; i < 5; i++) {
      b.at(-47.6 + i * 2.5, 254 - i * 0.75, -0.3, 47.6).ink(0xf2f1ea, k.H.white).box(0, 0, 0, 2.3, 1.5, 4.4).ink(0x4c6068, k.H.mirror).box(0, 1.5, 0.3, 1.8, 0.9, 3, 0.55); // prettier-ignore
    }
  });
  for (let i = 0; i < 9; i++) k.part('planter', ...on(8 + i * 17, 12.4), 47.6, { a: (98 + i * 17) * RAD });
  k.glow(D[0], 252, 11, 0xffd9a8, 1.2, 47.7);
  // light washes up the white walls
  for (const [x, y] of [[-70, 215], [-62, 214], [-40, 224], [-26, 233], [-15, 246]]) k.glow(x, y, 9, 0xfff0d8, 1.3, 0.27); // prettier-ignore
  const S = [lo[0], lo[1]];
  k.sign({ text: 'BACC', wall: S, t: 0.5, h: 34, w: 13, high: 5, style: 'letters', color: 0x3c4246, out: 0.9, bright: 0.4 });
  k.sign({ text: 'BANGKOK ART AND CULTURE CENTRE', th: 'หอศิลปวัฒนธรรมแห่งกรุงเทพมหานคร', wall: S, t: 0.5, h: 7.4, w: 20, high: 2.6, style: 'letters', color: 0xfff4e0, out: 0.5 }); // prettier-ignore
  for (const [t, w, bg, text, th] of [
    [0.2, 5, 0xd9402a, 'RIVER OF THREADS', 'สายน้ำแห่งเส้นด้าย'],
    [0.8, 5, 0x2a5d8f, 'CITY AT 5 A.M.', 'เมืองตอนตีห้า'],
  ])
    // prettier-ignore
    k.sign({ text, th, wall: S, t, h: 12, w, high: 16, style: 'painted', bg, color: 0xffffff, out: 0.6 });
  // the forecourt: paving in rings, steps, planters, a white sculpture
  k.flat([[-57, 214.6], [-56, 223.6], [-41, 227.4], [-32.4, 231.6], [-20.4, 241.2], [-13.4, 251], [-9.4, 251], [-13, 232], [-24, 219], [-38, 211.6]], 0.2, 'paving'); // prettier-ignore
  k.solid((b) => {
    b.ink(0xf4f3ee, k.H.white).at(-30, 224, 0.4, 0.1).loft([[2.2, 0], [2.4, 0.4], [1.1, 1.6], [1.6, 3.2], [0.6, 4.6], [1.2, 6], [0.01, 7.2]], 18); // prettier-ignore
    b.ink(0xc7c2b6, k.H.stone);
    for (let i = 0; i < 3; i++) b.at(-44 + i * 0.4, 222.4 - i * 0.7, 0.35, 0).box(0, 0, 0, 22, 0.45 - i * 0.14, 1.2);
  });
  for (const [x, y] of [[-48, 216.4], [-40, 217.4], [-33, 219.6], [-18, 238], [-15, 243]]) tree(k, x, y, 6.4); // prettier-ignore
}
// ---- Siam Pathumwan House: dark glass that climbs in steps from both ends to a white roof at 148 m ----
function pathumwanHouse(k) {
  k.take(30);
  const F = frame(-110.18, 298.53, -0.1431),
    { P, box } = F;
  k.style({
    name: 'sp-glass', from: 'office-dark', bay: 1.6, floor: 3.9, corner: 0.3, crown: 1.2, glass: 0x1b2226, wall: 0x262c30, trim: 0x4b5256, shine: 0.3, sill: 0.8,
    fins: [4, 0.5, 0.35], slab: [0.12, 0.08], lit: 0.85, warm: 0.35, roomBays: 5, street: 'lobby', ground: 7, relief: { canopy: 4 },
  }); // prettier-ignore
  // the west face: pale spandrels in four wide bays, dark glass either side
  k.style({
    name: 'sp-west', from: 'sp-glass', bay: 6.4, floor: 4.35, side: 0.45, sill: 1.9, head: 0.12, wall: 0xdadad2, mat: 'metal', spandrel: 'wall', joint: [1.6, 0],
    fins: [0, 0, 0], slab: [0, 0], corner: 0.4, panes: [4, 1], roomBays: 1,
  }); // prettier-ignore
  k.style({ name: 'sp-louvre', from: 'plant-louvre', bay: 2, floor: 4.4, wall: 0xbfc2bd, trim: 0x9ba09f });
  const up = (v0, u0, v1, u1, y0, y1, o = {}) =>
    k.tower(box(v0, u0, v1, u1), y0, y1, 'sp-glass', {
      up: y0 > 2,
      seed: 0.35,
      roof: { ...plain, parapet: 1.1, surface: 'roof-dark' },
      ...o,
    });
  // the low west wing with a dark glazed hall in its roof
  // dark glass with a row of short pale panels at every floor, as the slanted photo has it
  k.style({
    name: 'sp-wing', from: 'office-dark', bay: 1.9, floor: 4.2, wall: 0xb4b9b6, glass: 0x1a2226, side: 0.02, sill: 1.05, head: 0.1, ground: 6, street: 'mixed',
    shine: 0.3, spandrel: 'wall', fins: [1, 0.55, 0.22], slab: [0, 0], trim: 0x272e32, lit: 0.95, warm: 0.45, roomBays: 4,
  }); // prettier-ignore
  k.tower(box(0, 0, 35.4, 53.4), 0, 34, 'sp-wing', { seed: 0.35, roof: { ...plain, parapet: 1.1, surface: 'roof-dark' } });
  k.flat(box(27.8, 1.2, 34.6, 52.4), 33.04, 'roof-membrane');
  k.tower(box(9, 19, 27, 47), 32, 36.4, 'sp-glass', { up: true, roof: { ...plain, parapet: 0.6, surface: 'roof-dark' } });
  k.tower(box(16.6, 30, 22, 42), 35.6, 37.4, 'ba-plain', {
    up: true,
    blank: true,
    roof: { ...plain, parapet: 0.2, surface: 'roof-white' },
  });
  k.solid((b) => {
    // white fins up the south front, a frame of beams over the south end of the roof, a pale kerb all round
    b.ink(0xdfe2df, k.H.clean);
    for (let v = 3; v < 34; v += 5.2) F.pen(b, v, -0.35, 5).box(0, 0, 0, 0.34, 29.6, 0.9);
    for (const v of [9, 16, 23, 30]) F.pen(b, v, 9.4, 33.2, PI / 2).box(0, 0, 0, 12.6, 0.5, 0.4);
    for (const u of [3.4, 9.6, 15.6]) F.pen(b, 19.4, u, 33.4).box(0, 0, 0, 21.6, 0.5, 0.4);
    for (const [v, u, l, t] of [[17.6, 0.3, 35.4, 0], [0.3, 26.7, 53.4, 1], [31.4, 30, 46, 1]]) F.pen(b, v, u, 33.9, t * (PI / 2)).box(0, 0, 0, l, 0.35, 0.7); // prettier-ignore
  });
  // the low hall along the south foot: glass under a broad white roof that sails out over the forecourt
  k.tower(box(43.4, 5.4, 88, 12.7), 0, 7.2, 'sp-glass', { skip: [2], roof: false, seed: 0.5 });
  k.solid((b) => {
    F.pen(b, 65.6, 8, 7.1).ink(0xeeeee9, k.H.clean).box(0, 0, 0, 47, 0.9, 9.8).ink(0xffeccd, k.H.lamp);
    for (let i = 0; i < 9; i++) b.box(-20 + i * 5, -0.04, 3.6, 3, 0.05, 0.5);
    b.ink(0xc9cdcb, k.H.clean);
    for (let i = 0; i < 6; i++) b.box(-22.5 + i * 9, -7.1, 4.4, 0.5, 7.1, 0.5);
  });
  for (let i = 0; i < 5; i++) k.glow(...P(47 + i * 9.4, 2.6), 8, 0xffdfb0, 1.2, 0.22);
  for (let i = 0; i < 6; i++) k.coolingCell(...P(4.6, 22 + i * 4.4), 33.2, 3.2, { a: F.a, h: 3.2 });
  k.duct([P(30.6, 4), P(30.6, 50)], 33, { w: 1.4, h: 1.1 }).pipes([P(9, 45), P(28, 45)], 33, { w: 1.4 });
  // shoulders and tower; the south face stands back over the entrance court
  up(35.2, 12.6, 43.4, 53.4, 0, 94, { styles: { 3: 'sp-glass' } });
  k.tower(box(35.02, 20, 35.6, 46), 42, 90, 'sp-west', { up: true, skip: [0, 1, 2], roof: false, seed: 0.4 });
  up(43.2, 12.6, 50.4, 53.4, 0, 113);
  up(50.2, 12.6, 55.2, 53.4, 0, 135);
  up(55, 13, 78.4, 53, 0, 148, { roof: { ...plain, parapet: 1.6, surface: 'roof-white', beacons: true } });
  up(78.2, 12.6, 87, 53.4, 0, 126);
  up(86.8, 11.6, 95, 53.4, 0, 108);
  up(94.8, 10.6, 103, 53.6, 0, 90);
  // plant on the two lower steps in the west, behind louvred ends
  for (const [v, h] of [
    [39.6, 94],
    [47, 113],
  ]) {
    // prettier-ignore
    for (const u of [15, 50.6]) k.tower(box(v - 3, u - 1.6, v + 3, u + 1.6), h - 1, h + 3.2, 'sp-louvre', { up: true, roof: { ...plain, parapet: 0.2 } });
    for (let i = 0; i < 7; i++) k.part(i % 3 ? 'coolSquare' : 'chiller', ...P(v - 1, 19.4 + i * 4.3), h - 1, { a: F.a + PI / 2, size: i % 3 ? [2.8, 3, 2.8] : [4, 2.2, 2] }); // prettier-ignore
    k.flat(box(v + 1, 18, v + 3.2, 48), h - 0.2, 'roof-white');
  }
  k.flat(box(50.8, 13.6, 54.6, 52.6), 134.1, 'roof-white');
  // pale edges of the terraces at the south-east corner
  k.solid((b) => {
    b.ink(0xeceae3, k.H.white);
    for (const [v, h] of [
      [87, 126],
      [95, 108],
      [103, 90],
    ]) {
      // prettier-ignore
      F.pen(b, v - 3.4, v > 100 ? 10.4 : v > 90 ? 11.4 : 12.4, h - 1.4).box(0, 0, 0, 7, 1.9, 0.5);
      F.pen(b, v + 0.1, 32.5, h - 1.4, PI / 2).box(0, 0, 0, 42, 1.9, 0.5);
    }
    // light frame round the main roof
    for (const [u, l] of [[13, 23.8], [53, 23.8]]) F.pen(b, 66.7, u, 147.8).box(0, 0, 0, l, 0.7, 0.8); // prettier-ignore
    for (const v of [55, 78.4]) F.pen(b, v, 33, 147.8, PI / 2).box(0, 0, 0, 40.4, 0.7, 0.8);
  });
  const d = 146.4;
  k.flat(box(57, 14.4, 66.4, 23), d + 0.05, 'roof-dark').flat(box(57, 46.4, 74.4, 51.6), d + 0.05, 'roof-dark');
  k.solar(box(57.2, 14.6, 66.2, 22.8), d + 0.1, { a: F.a, pitch: 2 });
  for (let i = 0; i < 5; i++) k.coolingCell(...P(58.6 + i * 3.6, 49), d, 3.2, { a: F.a, h: 3.6 });
  for (let i = 0; i < 9; i++) k.part('mushroom', ...P(60 + ((i * 5) % 13), 26 + i * 2), d, { s: 1.4, color: 0x5a5f62 });
  k.pipes([P(76.6, 16), P(76.6, 51)], d, { w: 1.2 }).gondola(...P(71, 24), d, { color: 0x8f9698, a: F.a }).mast(...P(70, 17), d, 13).dish(...P(73.4, 18), d, 1.4); // prettier-ignore
  k.sign({
    text: 'SIAM PATHUMWAN HOUSE',
    wall: [P(55, 13), P(78.4, 13)],
    h: 139.6,
    w: 21,
    high: 2.8,
    style: 'letters',
    color: 0xf4f6ff,
    out: 0.4,
  });
  k.sign({
    text: 'SIAM PATHUMWAN HOUSE',
    wall: [P(103, 10.6), P(103, 53.6)],
    h: 8.4,
    w: 19,
    high: 1.7,
    style: 'letters',
    color: 0xffffff,
    out: 0.35,
  });
  // glass porch towards Phaya Thai Road
  k.tower(box(103, 22, 106, 42), 0, 7, 'sp-glass', { skip: [3], roof: { ...plain, parapet: 0.4, surface: 'roof-dark' } });
}
// ---- the dark hotel tower beside the station: concrete with small windows, a terrace on its podium ----
function stationHotel(k) {
  k.take(146);
  const F = frame(-210.05, 249.74, -0.15),
    { P, box } = F;
  k.style({
    name: 'sh-tower', from: 'hotel-grid', bay: 3.7, floor: 3.35, corner: 0.8, crown: 2.6, side: 0.85, sill: 0.75, head: 0.55, recess: 0.42, mat: 'concrete',
    wall: 0x5d6263, trim: 0x2c2f31, glass: 0x1e272b, joint: [3.7, 3.35], shift: 0, warm: 0.95, lit: 1, slab: [0, 0], panes: [1, 1], dirt: 0.5, street: 'none',
    relief: { canopy: 0 },
  }); // prettier-ignore
  k.style({ name: 'sh-raw', from: 'blank-concrete', wall: 0x74787a, joint: [2.4, 1.2], dirt: 0.75 });
  k.style({
    name: 'sh-base', from: 'hotel-grid', bay: 3.7, floor: 4, ground: 6.4, mat: 'concrete', wall: 0x6b6f6f, glass: 0x232c30, side: 0.25, sill: 0.5, recess: 0.8,
    louvres: [7, 0.1, 0.35], trim: 0x45433f, street: 'lobby', streetBay: 4.2, warm: 0.95, lit: 0.9, slab: [0.3, 0.3],
  }); // prettier-ignore
  k.tower(k.b(146).foot, 0, 41, 'sh-base', { seed: 0.7, roof: { ...plain, parapet: 1.1, surface: 'roof-screed' } });
  k.tower(box(8.4, 0.8, 28.4, 45.4), 39, 114, 'sh-tower', {
    up: true,
    seed: 0.72,
    roof: { ...plain, parapet: 1.8, surface: 'roof-screed', beacons: true },
  });
  // raw concrete fins at the corners and the shaft on the west face with its stack of condensers at 74 m
  for (const [v0, u0, v1, u1] of [
    [7.6, 0, 10.4, 5],
    [7.6, 41.4, 10.4, 46.2],
    [26.8, 0, 29.2, 5.6],
    [26.8, 41, 29.2, 46.2],
    [7.6, 21, 9, 27],
  ])
    // prettier-ignore
    k.tower(box(v0, u0, v1, u1), 0, 116, 'sh-raw', { blank: true, roof: { ...plain, parapet: 0 } });
  k.solid((b) => {
    F.pen(b, 8.4, 34, 71, -PI / 2)
      .ink(0xe3e4df, k.H.white)
      .box(0, 0, 0.3, 14.4, 4.6, 1);
    for (let i = 0; i < 4; i++) b.push().move(-5.2 + i * 3.45, 2.3, 0.86).tilt(PI / 2).ink(0x2c3032, k.H.plain).loft([[1.4, 0], [0.01, 0]], 14).pop(); // prettier-ignore
    // upright sign frame
    F.pen(b, 7.4, 23.9, 50, -PI / 2)
      .ink(0x2c2f31, k.H.steel)
      .box(0, 0, 0.3, 4.6, 46, 0.3);
  });
  k.sign({
    text: 'HOTEL',
    wall: [P(7.2, 26.5), P(7.2, 21.5)],
    h: 80,
    w: 4,
    high: 14,
    style: 'neon',
    upright: true,
    color: 0xffb27a,
    bright: 0.6,
    out: 0.2,
  });
  k.solid((b) => {
    // dim amber lines up the corners; from across the city they must not melt into one red streak
    b.ink(0xb8602a, k.H.lamp);
    for (const [v, u] of [[7.55, 0], [7.55, 46.2], [29.25, 0], [29.25, 46.2]]) F.pen(b, v, u, 41).box(0, 0, 0, 0.12, 75, 0.12); // prettier-ignore
  });
  const d = 112.2;
  k.plantRoom(...P(14.4, 14), d, { L: 8, W: 18, H: 4.4, a: F.a, style: 'plant-concrete' });
  k.tower(box(19.6, 4, 24.6, 22.6), d, d + 4.6, 'plant-louvre', {
    up: true,
    roof: { ...plain, parapet: 0.6, surface: 'roof-dark' },
  });
  for (let i = 0; i < 4; i++) k.coolingTower(...P(13 + (i % 2) * 3.8, 28 + Math.floor(i / 2) * 3.8), d + 0.6, 1.7, { h: 3.6 });
  k.poolDeck(...P(20.4, 34.6), d, { L: 17, W: 9, a: F.a + PI / 2, seed: 0.3 });
  k.pipes([P(26.6, 4), P(26.6, 24)], d, { w: 1 })
    .mast(...P(14, 10), d + 4.2, 10)
    .tank(...P(16, 20), d + 4.2, 1.4, 2.8);
  // podium terrace towards the lane, with the pale box of the function rooms
  k.tower(box(1.6, 26, 7.4, 42), 40, 43.4, 'sh-raw', {
    up: true,
    blank: true,
    roof: { ...plain, parapet: 0.4, surface: 'roof-membrane' },
  });
  k.flat(box(1, 2, 7.6, 25), 40.05, 'roof-deck');
  for (let i = 0; i < 7; i++)
    k.part(i % 2 ? 'parasol' : 'planter', ...P(3.6, 4 + i * 3.2), 40.1, { a: F.a + PI / 2, color: i % 2 ? 0xd9762c : 0xffffff });
  k.bulbs([...P(2, 2), 43], [...P(2, 44), 43], { n: 24 });
  k.glow(...P(4.2, 23), 13, 0xffa050, 1, 40);
  k.sign({
    text: 'SKY BAR 25',
    th: 'ดาดฟ้า ชั้น 25',
    wall: [P(28.7, 0), P(28.7, 46)],
    h: 6.8,
    w: 6,
    high: 1.7,
    style: 'neon',
    color: 0xffb070,
    out: 0.3,
  });
}
// ---- blocks between the lanes and the station ----
function small(k) {
  // 348: white slab with a rounded south end, a lower glass flank to the west
  k.take(348);
  const F = frame(-152.31, 225.07, -0.158),
    { P, box } = F;
  k.style({ name: 'ra-white', from: 'office-bands', bay: 1.7, floor: 3.5, wall: 0xdedcd3, glass: 0x26343a, trim: 0x9da2a1, sill: 1, ground: 5, street: 'shop', streetBay: 5, lit: 0.9 }); // prettier-ignore
  k.style({
    name: 'ra-glass',
    from: 'office-blue',
    bay: 1.5,
    floor: 3.5,
    glass: 0x24383f,
    ground: 5,
    street: 'shop',
    shine: 0.36,
  });
  k.tower([P(6, 3), P(9, 0), P(15.4, 0), P(18.6, 3.4), P(18.6, 31.4), P(6, 31.4)], 0, 35, 'ra-white', { smooth: 60, seed: 0.15, roof: { ...plain, parapet: 1.2, surface: 'roof-white' } }); // prettier-ignore
  k.tower([P(0.2, 5), P(3, 1), P(6.2, 0.4), P(6.2, 31), P(0.4, 31)], 0, 28.4, 'ra-glass', { smooth: 60, seed: 0.15, roof: { ...plain, parapet: 1, surface: 'roof-membrane' } }); // prettier-ignore
  k.solid((q) => {
    F.pen(q, 18, 12, 34.2, PI / 2).ink(0x24292c, k.H.grille);
    for (let i = 0; i < 6; i++) q.box(-6 + i * 2.6, 0, 0, 1.9, 0.9, 0.5);
  });
  for (let i = 0; i < 5; i++) k.part('vrf', ...P(9 + (i % 2) * 1.6, 20 + i * 1.6), 33.8, { a: F.a });
  k.stairHut(...P(13, 27.4), 33.8, { a: F.a, L: 4 }).tank(...P(9.4, 27.6), 33.8, 1.3).pipes([P(16.6, 4), P(16.6, 24)], 33.8, { w: 0.8 }).dish(...P(11, 6), 33.8, 1.2); // prettier-ignore
  k.sign({
    text: 'KLONG BOOKS',
    th: 'ร้านหนังสือ ริมคลอง',
    wall: [P(6, 0), P(18, 0)],
    h: 5.2,
    w: 8,
    high: 1.6,
    style: 'lightbox',
    bg: 0xf3ead6,
    color: 0x23303c,
  });
  // 396: narrow glass block next to the hotel
  const c = k.take(396);
  k.style({
    name: 'rb-glass',
    from: 'office-green',
    bay: 1.6,
    floor: 3.6,
    ground: 5,
    street: 'shop',
    streetBay: 4.6,
    lit: 0.8,
    trim: 0xb8bcb8,
  });
  k.tower(c.foot, 0, 31.6, 'rb-glass', { seed: 0.4, roof: { program: 'condo', parapet: 1, surface: 'roof-white', seed: 0.2 } });
  // west edge: three slim residences sharing party walls
  const slim = [[428, 30, 0xe2dccd, 'condo-white'], [606, 33.4, 0xd7b9a2, 'condo-balcony'], [579, 36, 0xc8ccca, 'office-bands']]; // prettier-ignore
  slim.forEach(([id, h, wall, from], i) => {
    const s = k.take(id);
    k.style({ name: 'wk-' + id, from, wall, ground: 4.2, street: 'mixed', bay: 3.1, floor: 3.1 });
    k.tower(s.foot, 0, h, 'wk-' + id, { seed: 0.2 + i * 0.27, roof: { program: 'condo', parapet: 1, seed: 0.3 + i * 0.2 } });
  });
  // 103: the big flat-roofed showroom shed east of the station stairs, glass to the road
  const s = k.take(103);
  k.style({ name: 'show-glass', from: 'mall-glass', bay: 2.6, floor: 5.4, ground: 6.4, street: 'lobby', streetBay: 5.2, glass: 0x33464e, wall: 0xd8dadb, crown: 2.4, fins: [0, 0, 0], lit: 1.3 }); // prettier-ignore
  k.style({ name: 'show-side', from: 'shed', wall: 0xc4c8c8, crown: 1.6, ground: 0, street: 'none' });
  const edge = {};
  s.foot.forEach((p, i) => {
    const q = s.foot[(i + 1) % s.foot.length];
    if (p[1] < 240 && q[1] < 240) edge[i] = 'show-glass';
  });
  k.tower(s.foot, 0, 12.4, 'show-side', { styles: edge, roof: { ...plain, parapet: 1, surface: 'roof-sheet' } });
  for (let i = 0; i < 5; i++) k.part(i % 2 ? 'turbine' : 'mushroom', -108 + i * 3, 236 + i * 8, 11.5, { s: 1.8 });
  for (let i = 0; i < 6; i++) k.part('vrf', -118.6 + i * 1.3, 247 - i * 0.2, 11.5, { a: -0.17 });
  for (let i = 0; i < 4; i++) k.chiller(-106 + i * 0.9, 262 + i * 4.6, 11.5, { a: -0.17, L: 5 });
  k.duct(
    [
      [-112, 240],
      [-108.6, 262],
    ],
    11.5,
    { w: 1.1 },
  );
  k.sign({ text: 'CITY MOTOR HALL', th: 'ศูนย์แสดงรถยนต์', wall: [[-132.46, 221.3], [-105.34, 216.6]], h: 9.6, w: 13, high: 1.9, style: 'letters', color: 0xffffff, out: 0.4 }); // prettier-ignore
}
