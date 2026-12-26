// Holiday Inn: two white slabs of the 1960s, every room behind its own pointed bay, over a low podium with a roof garden.
import { inQuad, quadPart, lerp, dir, len, whips } from './shape.js';
const { cos, sin, PI } = Math;
export default function (k) {
  k.take(32);
  const H = k.H;
  k.style({
    name: 'hi-bay',
    from: 'hotel-grid',
    bay: 2.3,
    floor: 3.35,
    corner: 0,
    crown: 0,
    side: 0.2,
    sill: 0.92,
    head: 0.36,
    recess: 0.2,
    panes: [1, 1],
    mat: 'plaster',
    wall: 0xfaf9f4,
    trim: 0xe4e4de,
    glass: 0x33454c,
    joint: [0, 0],
    slab: [0.16, 0.1],
    street: 'none',
    lit: 1.05,
    warm: 0.86,
    dirt: 0.25,
    curtain: 0.65,
  });
  k.style({ name: 'hi-end', from: 'blank-plaster', wall: 0xf0efe8, joint: [0, 3.35], gap: 0.03, dirt: 0.55 });
  k.style({ name: 'hi-foot', from: 'hotel-grid', bay: 4, floor: 4.6, wall: 0xe4dfd2, trim: 0x5a5f60, room: 'lobby', night: 'all', lit: 0.9, crown: 1, ground: 4.8, street: 'lobby', streetBay: 4, dirt: 0.5, relief: { canopy: 0 } }); // prettier-ignore
  k.style({
    name: 'hi-lobby',
    from: 'hi-foot',
    street: 'none',
    ground: 0,
    floor: 4.7,
    crown: 0.3,
    side: 0.3,
    sill: 0.12,
    head: 0.5,
    panes: [3, 2],
    lit: 1.2,
  });
  // long side of a slab: every room sits in its own pointed bay, and each floor is shifted by half a bay against the one below
  const bays = (p, q, y0, y1, seed) => {
    const L = len(p, q),
      n = Math.round(L / 4.2),
      w = L / n,
      top = 0.9,
      floors = Math.round((y1 - y0 - top) / 3.35),
      fh = (y1 - y0 - top) / floors,
      a = dir(p, q),
      at = (s, d = 0) => [p[0] + cos(a) * s + sin(a) * d, p[1] + sin(a) * s - cos(a) * d],
      caps = [];
    for (let f = 0; f < floors; f++) {
      const y = y0 + f * fh,
        off = f % 2 ? w / 2 : 0,
        blank = { up: true, blank: true, relief: false };
      for (let i = 0; i < n - (f % 2); i++) {
        const s = off + i * w,
          T = [at(s), at(s + w / 2, 0.95), at(s + w)],
          o = { up: true, relief: false, seed: (seed + f * 0.317 + i * 0.6180339) % 1 }; // both panes belong to one room
        k.wall([T[0], T[1]], y, y + fh, 'hi-bay', o);
        k.wall([T[1], T[2]], y, y + fh, 'hi-bay', o);
        caps.push([T, y, y + fh]);
      }
      if (f % 2) (k.wall([at(0), at(w / 2)], y, y + fh, 'hi-end', blank), k.wall([at(L - w / 2), at(L)], y, y + fh, 'hi-end', blank)); // prettier-ignore
    }
    k.wall([p, q], y1 - top, y1, 'hi-end', { up: true, blank: true, relief: false });
    k.solid((b) => {
      const v = (c, h) => b.P(c[0], h, -c[1]);
      b.at(0, 0, 0, 0).ink(0xf2f1ea, H.white);
      for (const [T, lo, hi] of caps) (b.tri(v(T[0], hi), v(T[1], hi), v(T[2], hi)), b.tri(v(T[0], lo), v(T[2], lo), v(T[1], lo))); // prettier-ignore
    });
  };
  const slab = (Q, y0, y1, seed) => {
    const long = len(Q[0], Q[1]) > len(Q[1], Q[2]) ? [0, 2] : [1, 3];
    for (let i = 0; i < 4; i++) {
      const p = Q[i],
        q = Q[(i + 1) % 4];
      if (long.includes(i)) bays(p, q, y0, y1, seed + i * 0.13);
      else k.wall([p, q], y0, y1, 'hi-end', { up: true, blank: true });
    }
  };
  // ---- south slab: nine floors ----
  const S = [[1192.9, -1.7], [1211.5, -4.7], [1224.1, 71.2], [1205.5, 74.2]], // prettier-ignore
    SY = 30.5,
    a = dir(S[0], S[1]);
  slab(S, 5, SY, 0.21);
  k.tower(S, 0, 5.05, 'hi-lobby', { roof: false });
  k.roof(S, SY + 0.02, { program: 'none', parapet: 0.7, surface: 'roof-white', beacons: false });
  const sd = SY - 0.7;
  // raised spine of the corridor, lift house, tanks, condensers along the east side
  k.tower(quadPart(S, 0.36, 0.02, 0.52, 0.97), sd, sd + 1.5, 'hi-end', { blank: true, up: true, roof: { program: 'none', parapet: 0, surface: 'roof-white', beacons: false } }); // prettier-ignore
  k.tower(quadPart(S, 0.62, 0.36, 0.96, 0.62), sd, sd + 3.4, 'plant-louvre', { up: true, roof: { program: 'none', parapet: 0.3, surface: 'gy-roof', beacons: false } }); // prettier-ignore
  for (let i = 0; i < 3; i++) k.coolingCell(...inQuad(S, 0.8, 0.66 + i * 0.045), sd, 2.8, { a, h: 3.2 });
  for (let i = 0; i < 18; i++) k.part('vrf', ...inQuad(S, 0.88, 0.05 + i * 0.016), sd, { a: a + PI / 2 });
  for (let i = 0; i < 12; i++) k.part('vrf', ...inQuad(S, 0.14, 0.42 + i * 0.016), sd, { a: a + PI / 2 });
  for (let i = 0; i < 9; i++)
    k.part(i % 3 ? 'mushroom' : 'hatch', ...inQuad(S, 0.2 + (i % 2) * 0.08, 0.06 + i * 0.1), sd, { s: 1.3 });
  k.tank(...inQuad(S, 0.22, 0.86), sd, 1.5, 2.8).tank(...inQuad(S, 0.22, 0.91), sd, 1.5, 2.8);
  k.pipes([inQuad(S, 0.6, 0.04), inQuad(S, 0.6, 0.34)], sd, { w: 0.8 }).dish(...inQuad(S, 0.75, 0.9), sd, 1.2);
  // ---- north slab: thirteen floors, with a terrace one floor down along its south side ----
  const N = [[1202.9, 97.1], [1244.4, 90.6], [1247.4, 108], [1200.2, 115.6]], // prettier-ignore
    M = [inQuad(N, 0, 0.26), inQuad(N, 1, 0.26), N[2], N[3]],
    NY = 47;
  slab([N[0], N[1], inQuad(N, 1, 0.26), inQuad(N, 0, 0.26)], 5, NY - 4, 0.51);
  bays(M[2], M[3], 5, NY, 0.7);
  k.wall([M[3], M[0]], 0, NY, 'hi-end', { blank: true });
  k.wall([M[1], M[2]], 0, NY, 'hi-end', { blank: true });
  k.wall([M[0], M[1]], NY - 4, NY, 'hi-end', { blank: true, up: true });
  k.tower(N, 0, 5.05, 'hi-lobby', { roof: false });
  const low = [N[0], N[1], M[1], M[0]];
  k.roof(low, NY - 4, { program: 'none', parapet: 0.9, surface: 'gy-roof', beacons: false });
  for (let i = 0; i < 9; i++) k.part('block', ...inQuad(low, 0.08 + i * 0.105, 0.5), NY - 4.9, { size: [1.9, 1.4, 1.9], a: dir(N[0], N[1]), color: i % 2 ? 0xd9d8d0 : 0x9aa09e }); // prettier-ignore
  k.roof(M, NY, { program: 'none', parapet: 1, surface: 'gy-roof', beacons: true });
  const nd = NY - 1,
    e = dir(N[0], N[1]);
  k.tower(quadPart(M, 0.07, 0.06, 0.56, 0.94), nd, NY + 2.6, 'hi-end', { blank: true, up: true, roof: { program: 'none', parapet: 0.25, surface: 'roof-white', beacons: false } }); // prettier-ignore
  k.tower(quadPart(M, 0.6, 0.45, 0.93, 0.94), nd, NY + 1, 'hi-end', { blank: true, up: true, roof: { program: 'none', parapet: 0.2, surface: 'roof-white', beacons: false } }); // prettier-ignore
  for (let i = 0; i < 4; i++) k.coolingTower(...inQuad(M, 0.64 + i * 0.075, 0.22), nd, 1.4, { h: 2.6 });
  k.liftOverrun(...inQuad(M, 0.03, 0.5), nd, { L: 2.6, W: 6, H: 4.2, a: e });
  whips(k, ...inQuad(M, 0.96, 0.6), NY, 7);
  k.pipes([inQuad(M, 0.6, 0.1), inQuad(M, 0.94, 0.1)], nd, { w: 0.8 });
  k.solid((b) => {
    // open frame at the east end
    const p = inQuad(M, 1, 0.5);
    b.at(p[0], p[1], e, NY).ink(0xf0efe8, H.white);
    for (const z of [-5.4, 0, 5.4]) b.box(1.6, -3, z, 0.6, 5, 0.6).box(0, 1.6, z, 3.6, 0.4, 0.5);
    b.box(1.6, 1.6, 0, 0.6, 0.4, 11.4);
  });
  k.sign({
    text: 'HOLIDAY INN',
    wall: [N[0], N[1]],
    t: 0.3,
    h: NY - 3.2,
    w: 15,
    high: 2.1,
    style: 'letters',
    color: 0xd8ffd0,
    out: 0.2,
  });
  k.sign({
    text: 'HOLIDAY INN',
    wall: [S[0], S[1]],
    t: 0.5,
    h: 24,
    w: 12.5,
    high: 1.7,
    style: 'letters',
    color: 0xd8ffd0,
    out: 0.25,
  });
  k.sign({
    text: 'HOLIDAY INN BANGKOK',
    wall: [S[3], S[0]],
    t: 0.93,
    h: 5.4,
    w: 9,
    high: 0.8,
    style: 'letters',
    color: 0xffffff,
    out: 0.9,
  });
  // street end of the south slab: a tall stair window, an entrance canopy with flags, planters
  k.solid((b) => {
    const m = lerp(S[0], S[1], 0.5),
      c = lerp(S[0], S[1], 0.22);
    b.at(c[0], c[1], a, 6).ink(0xfaf9f4, H.white).box(0, 0, 0.1, 2.6, 22.6, 0.3);
    b.ink(0x2a3b42, H.mirror);
    for (let i = 0; i < 7; i++) b.box(0, 0.5 + i * 3.2, 0.2, 2, 2.5, 0.2);
    b.at(m[0], m[1], a, 0).ink(0xf4f3ee, H.white).box(0, 4.9, 2.6, 17.6, 0.6, 5.2);
    b.ink(0xaef0b8, H.neon).box(0, 5.1, 5.22, 17.4, 0.18, 0.06);
    b.ink(0xffe2b4, H.lamp);
    for (let i = 0; i < 6; i++) b.box(-7 + i * 2.8, 4.84, 2.8, 1, 0.06, 1);
    b.ink(0xe2e2de, H.steel);
    for (const x of [-8, -2.7, 2.7, 8]) b.rod([x, 0, 4.7], [x, 4.9, 4.7], 0.14, 0.14, 8);
    for (let i = 0; i < 5; i++) b.rod([-5 + i * 2.5, 5.5, 4.2], [-5 + i * 2.5, 9.6, 4.2], 0.06, 0.04, 5);
  });
  k.glow(...lerp(S[0], S[1], 0.5), 12, 0xffd29a, 1.6);
  for (let i = 0; i < 5; i++) k.part('planter', ...lerp([1194.4, -9.6], [1210, -12.2], i / 4), 0.05, { a, s: 1.3 });
  // ---- podium between and beside them ----
  const P = [[1205.5, 74.2], [1224.1, 71.2], [1230.6, 70.2], [1234.4, 92.2], [1202.9, 97.1], [1199, 96], [1194.6, 72.4]]; // prettier-ignore
  k.tower(P, 0, 10.5, 'hi-foot', { roof: { program: 'none', parapet: 1, surface: 'gy-deck', beacons: false } });
  k.poolDeck(1213, 84, 9.5, { L: 19, W: 9.6, a, seed: 0.31 });
  for (let i = 0; i < 26; i++)
    k.shrub(1201 + ((i * 7.3) % 28), 76.4 + ((i * 3.1) % 3) + (i % 2) * 15.6 - ((i * 7.3) % 28) * 0.16, 9.5, 1.3);
  for (const [x, y] of [[1203, 78], [1227, 74.5], [1230, 88], [1204, 93]]) k.palm(x, y, 9.5, 5.4); // prettier-ignore
  k.glow(1213, 84, 12, 0xffc27a, 1.2, 9.7);
  // low wing on the west with four rooflights in a white kerb
  const W = [[1187.2, 15.6], [1195.6, 14.2], [1199.8, 39], [1191.2, 40.4]]; // prettier-ignore
  k.tower(W, 0, 6, 'hi-foot', {
    roof: { program: 'none', parapet: 0.8, surface: 'roof-dark', beacons: false, tint: [1.2, 1.1, 1.1] },
  });
  for (let i = 0; i < 4; i++) k.part('hatch', ...inQuad(W, 0.6, 0.2 + i * 0.2), 5.2, { s: 1.7, a });
  // back lane: sheds and a store against the east side
  k.style({ name: 'hi-shed', from: 'sh-back', wall: 0xc9c2b2, floor: 3 });
  k.tower([[1226.6, 26], [1233, 25], [1236.8, 50], [1230.4, 51]], 0, 4.2, 'hi-shed', { roof: { program: 'none', parapet: 0, surface: 'roof-sheet', beacons: false } }); // prettier-ignore
  k.tower([[1231, 52.6], [1236.8, 51.6], [1239.8, 71], [1234, 72]], 0, 5.4, 'hi-shed', { roof: { program: 'none', parapet: 0, surface: 'roof-sheet-green', beacons: false } }); // prettier-ignore
  for (let i = 0; i < 6; i++) k.part('vrf', 1229 + i * 0.5, 55 + i * 2.4, 0.1, { a: a + PI / 2 });
}
