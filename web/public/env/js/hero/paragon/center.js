// The oldest of the three malls: four low floors behind a skin of folded metal scales, sprinkled with colour and small screens.
import { band, dist, each, face, lerp, pot, slab, table } from './common.js';
import { SHOPS } from '../sign.js';
import { people } from './life.js';
const { cos, sin, PI, floor, max, min, round } = Math;
const TOP = 17,
  A = -0.166, // the long axis runs a little south of east
  P = [[144, 177.9], [307.16, 150.58], [316.62, 206.4], [153.6, 233.7]]; // prettier-ignore

export function* center(k) {
  k.take(12);
  k.style({
    name: 'sc-skin',
    from: 'mall-panels',
    mat: 'metal',
    wall: 0xd6d7d4,
    trim: 0x9c9fa0,
    joint: [2, 1.18],
    corner: 0,
    crown: 0,
    street: 'none',
    dirt: 0.2,
    vary: 0.12,
    relief: { canopy: 0 },
  });
  k.style({
    name: 'sc-shops',
    from: 'mall-glass',
    street: 'shop',
    ground: 5.2,
    streetBay: 6.8,
    wall: 0x8d9092,
    trim: 0xe9e9e4,
    crown: 0,
    relief: { canopy: 0 },
  });
  k.style({
    name: 'sc-glass',
    from: 'mall-glass',
    bay: 1.7,
    floor: 3.95,
    corner: 0,
    crown: 0,
    sill: 0.2,
    wall: 0x23272b,
    trim: 0xd9dad6,
    slab: [0.3, 0.25],
    fins: [2, 0.08, 0.3],
    room: 'shop',
    night: 'shop',
    lit: 1.35,
    warm: 0.5,
    roomBays: 4,
    street: 'none',
  });
  k.style({ name: 'sc-sheet', from: 'roof-sheet', wall: 0xdedcd4, dirt: 0.12, gloss: 0.6 });
  k.style({ name: 'sc-roof', from: 'roof-screed', gloss: 0.36 });
  k.style({ name: 'sc-back', from: 'mall-panels', wall: 0xb9b6ae, joint: [3.4, 1.7], corner: 0, crown: 0, dirt: 0.8, street: 'blank', relief: { canopy: 0 } }); // prettier-ignore
  const E = [0, 1, 2, 3].map((i) => [P[i], P[(i + 1) % 4]]);
  k.wall(E[2], 0, TOP, 'sc-back', { seed: 0.3 });
  for (const i of [0, 1, 3]) {
    k.wall(E[i], 0, 5.2, 'sc-shops', { seed: 0.21 + i * 0.1, street: true });
    k.wall(E[i], 5.2, TOP, 'sc-skin', { blank: true, seed: 0.2 });
  }
  for (const i of [0, 1, 3]) k.wash(...E[i], 5.35, 11.4, { step: 4.04, out: 1.3, power: 1.5, color: 0xfff0e4 });
  yield;
  skin(k, E);
  yield;
  roof(k);
  yield;
  foot(k, E);
}

// A sheet of folded metal: the nodes of a loose net stand out by different amounts, every facet has its own tone, and ribbons of
// colour run through it on the slant. At night the folds of the ribbons glow.
const ROWS = 5,
  RISE = (TOP - 5.2) / ROWS,
  HOT = [0x8a2be0, 0xd4267d, 0xef3a34, 0xf57a1f, 0xf8c32a],
  COOL = [0x2c49c8, 0x1f8fe0, 0x12b0b8, 0x4cc98a, 0xe8e34a],
  // where each front is open, in net columns, and where its ribbons start: [metres along, half width, palette]
  GAPS = { 0: [[1, 5], [22, 28], [37, 46], [54, 63]], 1: [[0, 8], [13, 18]], 3: [[8, 14]] }, // prettier-ignore
  RIBBONS = { 0: [[26, 11, HOT], [82, 13, COOL], [133, 9, HOT]], 1: [[27, 7, COOL], [53, 6, HOT]], 3: [[13, 9, COOL], [46, 9, HOT]] }; // prettier-ignore
function skin(k, E) {
  const r = k.U.rnd(77),
    y0 = 5.2 + RISE,
    y1 = 5.2 + 4 * RISE;
  for (const i of [0, 1, 3]) {
    const f = face(...E[i]),
      n = round(f.L / 2.6),
      w = f.L / n,
      open = (c, j) => j > 0 && j < 4 && GAPS[i].some(([a, b]) => c >= a && c < b),
      // a node on the rim of an opening, or at an edge of the sheet, keeps its place
      rim = (c, j) => open(c, j) || open(c - 1, j) || open(c, j - 1) || open(c - 1, j - 1),
      net = Array.from({ length: n + 1 }, (_, c) =>
        Array.from({ length: ROWS + 1 }, (_, j) => {
          const edge = c === 0 || c === n || j === 0 || j === ROWS,
            still = edge || rim(c, j);
          return [c * w + (still ? 0 : r.in(-0.75, 0.75)), 5.2 + j * RISE + (still ? 0 : r.in(-0.6, 0.6)), still ? 0.55 : (c + j) % 2 ? r.in(0.75, 1.25) : r.in(0.12, 0.4)]; // prettier-ignore
        }),
      ),
      tint = (u, y) => {
        for (const [c, half, pal] of RIBBONS[i]) {
          const d = (u - (y - 5.2) * 1.1 - c) / half;
          if (Math.abs(d) < 1.15 && r() < 1.35 - d * d * 1.1)
            return pal[Math.min(4, Math.max(0, floor((d + 1) * 2.5 + r.in(-0.45, 0.45))))];
        }
        return 0;
      };
    k.solid((b) => {
      const { H } = k,
        v = ([u, y, o]) => {
          const p = f.at(u, o);
          return b.P(p[0], y, -p[1]);
        },
        up = ([u, y, o]) => {
          const p = f.at(u, o + 0.05);
          return [p[0], y, -p[1]];
        },
        lit = [];
      b.at(0, 0, 0, 0);
      const facet = (p, q, s) => {
        const c = tint((p[0] + q[0] + s[0]) / 3, (p[1] + q[1] + s[1]) / 3),
          g = floor(r.in(196, 240)),
          dark = !c && r() < 0.07;
        b.ink(c || (dark ? 0x30363a : (g << 16) | (g << 8) | (g - 4)), dark ? H.mirror : H.metal).tri(v(p), v(q), v(s));
        if (c && r() < 0.55) lit.push([p, s, c]);
      };
      for (let c = 0; c < n; c++)
        for (let j = 0; j < ROWS; j++) {
          if (open(c, j)) continue;
          const [p, q, s, t] = [net[c][j], net[c + 1][j], net[c + 1][j + 1], net[c][j + 1]];
          if ((c + j) % 2) (facet(p, q, s), facet(p, s, t));
          else (facet(p, q, t), facet(q, s, t));
        }
      for (const [p, q, c] of lit) b.ink(c, H.neon).rod(up(p), up(q), 0.05, 0.05, 4);
      b.ink(0xefefec, H.white);
      band(b, E[i], TOP - 0.3, TOP + 0.5, 1.05);
      band(b, E[i], 4.8, 5.3, 1.2);
      b.ink(0xfff3e0, H.neon);
      band(b, E[i], 4.74, 4.8, 1.12, -0.95);
      // deep white frames round the openings
      b.ink(0xf4f4f1, H.white);
      for (const [a, c] of GAPS[i].map((g) => g.map((q) => q * w))) {
        const corner = a < 1 && i === 1; // the screen turns the corner here
        if (!corner) slab(b, f, a - 0.15, a + 0.25, y0, y1, 1.35);
        if (!(i === 0 && c > f.L - 1)) slab(b, f, c - 0.25, c + 0.15, y0, y1, 1.35);
        slab(b, f, max(0, a - 0.15), min(f.L, c + 0.15), y1 - 0.2, y1 + 0.15, 1.35);
        slab(b, f, max(0, a - 0.15), min(f.L, c + 0.15), y0 - 0.15, y0 + 0.2, 1.35);
      }
    });
  }
  // what the frames hold: shop windows, two screens, posters
  const S = face(...E[0]),
    F = face(...E[1]),
    W = face(...E[3]),
    s = S.L / round(S.L / 2.6),
    e = F.L / round(F.L / 2.6),
    g = W.L / round(W.L / 2.6),
    glass = (f, a, b) => k.wall([f.at(a, 0.15), f.at(b, 0.15)], y0, y1, 'sc-glass', { up: true });
  glass(S, s, 5 * s);
  glass(S, 37 * s, 46 * s);
  glass(F, 13 * e, 18 * e);
  glass(W, 8 * g, 14 * g);
  k.screen({ path: [S.at(22 * s + 0.4, 0.8), S.at(28 * s - 0.4, 0.8)], h: y0 + 0.25, high: 6.6, power: 1.05, seed: 0.21 });
  // the corner screen looks at the crossing of the three malls
  k.screen({ path: [S.at(54 * s + 0.4, 0.85), S.at(S.L + 0.45, 0.85), F.at(8 * e - 0.4, 0.85)], h: y0 + 0.25, high: 6.6, power: 1.25, seed: 0.63 }); // prettier-ignore
}

function roof(k) {
  const { U } = k,
    y = TOP - 0.9;
  k.flat(U.inset(P, 0.4), y, 'sc-roof', { a: A, tint: [0.86, 0.85, 0.82], dirt: 0.5 });
  k.wall([...P].reverse(), y, TOP + 0.4, 'coping', { closed: true, blank: true, up: true, relief: false });
  // second parapet a few metres in, with a planted gutter between the two
  const f = face(P[0], P[1]),
    at = (u, w) => f.at(u, -w),
    r = U.rnd(12);
  k.solid((b) => {
    b.ink(0xd3d1c8, k.H.concrete);
    const I = [at(12, 4.6), at(160.6, 4.6), at(160.6, 52)];
    band(b, I, y, y + 1.3, 0.15, 0.15);
    band(b, [at(3.4, 54), at(3.4, 2)].reverse(), y, y + 0.9, 0.15, 0.15);
  });
  for (let u = 8; u < 160; u += 2.6) {
    const [px, py] = at(u + r() * 1.6, 1.4 + r() * 1.8);
    r() < 0.24 ? k.tree(px, py, y, r.in(2.6, 4.4)) : k.shrub(px, py, y, r.in(1, 2));
  }
  for (let u = 14; u < 156; u += 7.4) k.shrub(...at(u + r() * 4, 51 + r() * 2), y, r.in(1, 2.1));
  // white barrel of the central skylight with its tubular trusses at both ends
  const C = [[233.3, 182.2], [270.2, 174.8], [272.2, 200.6], [238.4, 206.4]], // prettier-ignore
    n = 8,
    rise = (t) => 20.2 + 1.9 * sin(t * PI);
  k.wall(C, y, 19.9, 'plant-louvre', { closed: true, seed: 0.4 });
  for (let i = 0; i < n; i++) {
    const t0 = i / n,
      t1 = (i + 1) / n,
      a = lerp(C[0], C[3], t0),
      b = lerp(C[1], C[2], t0),
      c = lerp(C[1], C[2], t1),
      d = lerp(C[0], C[3], t1);
    k.slope([[...a, rise(t0)], [...b, rise(t0)], [...c, rise(t1)], [...d, rise(t1)]], 'sc-sheet', { a: A, seed: 0.4 }); // prettier-ignore
  }
  k.solid((b) => {
    b.at(0, 0, 0, 0).ink(0xe9e9e4, k.H.white);
    for (const [p, q] of [
      [C[0], C[3]],
      [C[1], C[2]],
    ])
      for (let i = 0; i < n; i++) {
        const a = lerp(p, q, i / n),
          c = lerp(p, q, (i + 1) / n),
          v = (z, h) => b.P(z[0], h, -z[1]);
        b.quad(v(a, 19.4), v(c, 19.4), v(c, rise((i + 1) / n)), v(a, rise(i / n)));
        b.quad(v(c, 19.4), v(a, 19.4), v(a, rise(i / n)), v(c, rise((i + 1) / n)));
      }
    // light from the hall below shines through narrow slots in the sheet
    b.ink(0xffe9c8, k.H.neon);
    for (let i = 0; i < n; i++)
      for (let j = 0; j < 7; j++) {
        const t = (i + 0.5) / n,
          u0 = 0.05 + j * 0.13,
          p = lerp(lerp(C[0], C[3], t), lerp(C[1], C[2], t), u0),
          q = lerp(lerp(C[0], C[3], t), lerp(C[1], C[2], t), u0 + 0.1);
        b.at((p[0] + q[0]) / 2, (p[1] + q[1]) / 2, A, rise(t) - 0.02).box(0, 0, 0, dist(p, q), 0.1, 0.5);
      }
    // A-frames
    for (const [p, q, s] of [
      [C[0], C[3], -1],
      [C[1], C[2], 1],
    ]) {
      const o = [cos(A) * 5.6 * s, sin(A) * 5.6 * s],
        m = lerp(p, q, 0.5),
        tip = [m[0] + o[0], 20.4, -(m[1] + o[1])];
      for (const t of [0.2, 0.36, 0.64, 0.8]) {
        const z = lerp(p, q, t);
        b.rod([z[0], 21.2, -z[1]], tip, 0.32, 0.32, 8);
      }
      b.rod(tip, [tip[0], y, tip[2]], 0.36, 0.42, 8);
      const e = lerp(p, q, 0.2),
        g = lerp(p, q, 0.8);
      b.rod([e[0], 21.3, -e[1]], [g[0], 21.3, -g[1]], 0.24, 0.24, 8);
    }
  });
  // the sunken plant court
  const J = [[172.4, 202.4], [204.4, 197], [208.2, 221.6], [176.4, 227.2]]; // prettier-ignore
  k.solid((b) => band(b.ink(0xc6bdac, k.H.concrete), J, y, 21, 0.2, 0.25, true));
  k.flat(J, y + 0.04, 'roof-dark', { tint: [1.3, 1.15, 1] });
  for (let i = 0; i < 4; i++) {
    k.coolingTower(181.4 + i * 0.78, 205.4 + i * 4.6, y + 0.5, 1.85, { h: 3.2 });
    k.chiller(190.4 + i * 3.4, 207.6 - i * 0.6 + (i % 2) * 5.4, y, { a: PI / 2 + A, L: 5.2, W: 2.1, H: 2.4 });
  }
  k.pipes([[184, 203], [187.6, 222.4]], y, { w: 1.6 }).pipes([[188, 215.4], [204.6, 212.6]], y, { w: 1.2 }); // prettier-ignore
  k.tank(202.6, 201.4, y, 1.3, 2.8).tank(205.2, 217.6, y, 1.3, 2.8);
  // sheet-metal halls of the cinema and the store rooms
  const shed = (Q, h0, h1, t) => {
    const H = [h0, h0, h1, h1];
    k.solid((b) => {
      b.at(0, 0, 0, 0).ink(0xcbc4b4, k.H.metal);
      Q.forEach((p, i) => {
        const j = (i + 1) % 4,
          q = Q[j],
          l = dist(p, q);
        b.quad(b.P(p[0], y, -p[1]), b.P(q[0], y, -q[1]), b.P(q[0], H[j], -q[1]), b.P(p[0], H[i], -p[1]), null, [[0, 0], [l, 0], [l, 3], [0, 3]]); // prettier-ignore
      });
    });
    k.slope(Q.map((p, i) => [...p, H[i]]), 'sc-sheet', { a: A + PI / 2, tint: t }); // prettier-ignore
  };
  shed([[206.6, 185.2], [221.4, 182.8], [225.2, 208.8], [208.6, 211.4]], 19.4, 20.4, [0.98, 0.93, 0.83]); // prettier-ignore
  shed([[194.4, 178.4], [208.8, 175.6], [212, 197.6], [196.6, 200.4]], 18.4, 19.2, [0.9, 0.84, 0.76]); // prettier-ignore
  shed([[241, 170.2], [255.2, 167.8], [256.6, 177], [242.6, 179.6]], 18.6, 19.2, [1, 0.95, 0.86]); // prettier-ignore
  shed([[257.6, 206.6], [265.2, 205.4], [266.2, 212.4], [258.8, 213.6]], 18.4, 18.8, [0.95, 0.92, 0.88]); // prettier-ignore
  shed([[229, 197], [235.4, 196], [237, 207.6], [230.8, 208.8]], 18.2, 18.6, [0.72, 0.7, 0.67]); // prettier-ignore
  shed([[248, 208.4], [255.6, 207.2], [256.6, 213.6], [249, 215]], 18, 18.4, [0.6, 0.58, 0.56]); // prettier-ignore
  // western terrace roof and assorted plant
  k.flat([[158.6, 196.6], [169.8, 194.8], [174, 220.6], [163, 222.6]], y + 0.5, 'sc-roof', { tint: [1.02, 0.96, 0.86], a: A }); // prettier-ignore
  k.flat([[172, 180.6], [193, 177], [195.2, 192], [174.4, 196]], y + 0.45, 'sc-roof', { tint: [0.98, 0.92, 0.84], a: A }); // prettier-ignore
  for (let i = 0; i < 34; i++) {
    const [px, py] = at(20 + ((i * 41) % 138), 7 + ((i * 17) % 42));
    const [e, n2] = [px, py];
    if (e > 170 && e < 274 && n2 > 173 && n2 < 228) continue;
    k.part(['vrf', 'vrf', 'mushroom', 'hatch', 'pipes'][i % 5], e, n2, y, { a: A, s: 1.2 });
  }
  for (let i = 0; i < 4; i++) k.chiller(...at(133 + i * 6.2, 40), y, { a: PI / 2 + A, L: 6 });
  k.duct([at(120, 33), at(131, 33), at(131, 46)], y, { w: 1.3 });
  k.duct([at(126, 9), at(150, 9)], y, { w: 1 });
  k.pipes([at(134, 26), at(158, 26)], y, { w: 1.4 });
  k.stairHut(...at(154, 44), y, { a: A, L: 6, W: 4, H: 3.4 }).stairHut(...at(20, 46), y, { a: A, L: 5, W: 3.6, H: 3 });
  k.solar([at(136, 13), at(156, 13), at(156, 21), at(136, 21)], y, { a: A }); // prettier-ignore
  k.dish(...at(118, 45), y, 1.3)
    .dish(...at(121.6, 44), y, 1)
    .mast(...at(116, 47), y, 7);
  // the way from hut to hut is lit after dark: low warm bulkheads along the parapet, cold work lamps on posts between the machines
  k.duct([at(30, 24), at(66, 24)], y, { w: 0.9 }).pipes([at(24, 38), at(64, 38)], y, { w: 1 });
  for (let u = 14; u < 158; u += 9) {
    const [px, py] = at(u, 5.2);
    k.lamp(px, py, y + 0.9, { color: 0xffc27a, size: 0.14, power: 1.6 }).glow(px, py, 4.2, 0xffb868, 1.1, y + 0.1);
  }
  for (const [u, w] of [
    [24, 42],
    [44, 31],
    [70, 12],
    [96, 46],
    [112, 24],
    [132, 36],
    [150, 40],
    [146, 6],
  ]) {
    const [px, py] = at(u, w);
    if (px > 232 && px < 273 && py > 174 && py < 207) continue; // the barrel stands there
    k.pole(px, py, y, 3.2, 0.05).lamp(px, py, y + 3.2, { color: 0xe4eeff, size: 0.26, power: 2.4 }).glow(px, py, 7.5, 0xdfeaff, 1.2, y + 0.12); // prettier-ignore
  }
}

function foot(k, E) {
  const S = face(...E[0]),
    F = face(...E[1]),
    W = face(...E[3]);
  // one-storey glass pavilion on the west, planted roof, towards the plaza of the next mall
  const Q = [[134.74, 179.43], [144, 177.9], [153.6, 233.7], [144.2, 235.24]]; // prettier-ignore
  k.style({ name: 'sc-pavilion', from: 'mall-glass', bay: 1.9, floor: 5, ground: 5, street: 'shop', streetBay: 5.7, crown: 0.7, wall: 0x2c2f31, trim: 0xe9e9e4 }); // prettier-ignore
  k.tower(Q, 0, 5.7, 'sc-pavilion', {
    street: true,
    skip: [1],
    roof: { program: 'none', parapet: 0.45, surface: 'lawn', beacons: false },
  });
  for (let i = 0; i < 9; i++) {
    const p = lerp([140, 184], [148.4, 230], i / 8);
    i % 2 ? k.tree(p[0], p[1], 5.2, 3.2 + (i % 3) * 0.6) : k.shrub(p[0], p[1], 5.2, 2);
  }
  // blade signs over the pavement, invented shops only
  for (let i = 0; i < 9; i++) k.sign({ shop: SHOPS[(i * 5 + 3) % SHOPS.length], side: true, wall: E[0], t: (20 + i * 16) / S.L, h: 2.9, w: 1.3, high: 1.3, out: 1.2 }); // prettier-ignore
  // the name on black boards that rise above the edge of the roof
  for (const [i, f, u, w] of [
    [0, S, 108.4, 22],
    [1, F, 40.4, 15],
    [3, W, 28.6, 16],
  ]) {
    k.solid((b) => {
      b.ink(0x16181a, k.H.metal);
      slab(b, f, u - w / 2, u + w / 2, 14.9, 19.4, 1.7, -0.6);
      b.ink(0xff3f9a, k.H.neon);
      slab(b, f, u - w / 2, u + w / 2, 14.84, 14.94, 1.74, -1.6);
      slab(b, f, u - w / 2, u + w / 2, 19.36, 19.46, 1.74, -1.6);
    });
    k.sign({ text: 'SIAM CENTER', wall: E[i], t: u / f.L, h: 15.8, w: w * 0.86, high: 2.7, style: 'letters', color: 0xffffff, bright: 1.6, out: 1.74 }); // prettier-ignore
  }
  // entrance portals
  for (const [f, u, w] of [
    [S, 110, 15],
    [F, 40, 11],
    [S, 7.5, 9],
  ]) {
    const [x, y] = f.at(u, 2.2);
    k.solid((b) => {
      b.ink(0xf1f1ee, k.H.white);
      slab(b, f, u - w / 2 - 0.5, u + w / 2 + 0.5, 4.7, 5.2, 4.4);
      slab(b, f, u - w / 2 - 0.5, u - w / 2, 0, 5.2, 4.4);
      slab(b, f, u + w / 2, u + w / 2 + 0.5, 0, 5.2, 4.4);
      b.ink(0xffeed2, k.H.neon);
      slab(b, f, u - w / 2 + 0.6, u + w / 2 - 0.6, 4.62, 4.7, 4, -2.4);
    });
    k.glow(x, y, 9, 0xffe6c4, 1.8);
  }
  corner(k, S, F);
  each(E[0], 13.6, (x, y) => k.glow(x + sin(A) * 1.6, y - cos(A) * 1.6, 7, 0xfff0dc, 1.35));
  each(E[1], 14, (x, y) => k.glow(x + 1.6, y, 7, 0xffe9ff, 1.3));
  // tables on the terrace at the west end
  const T = table(k),
    P = people(k, 101);
  P.crowd(16, (r) => [r.in(122, 142), r.in(182, 232)], 0.12);
  for (let i = 0; i < 12; i++) {
    const p = lerp([130.8, 186], [139, 229], (i + 0.5) / 12);
    if (i % 4) P.dine(p[0], p[1], 0.1, i);
    T(p[0], p[1], 0.1, { a: i, color: i % 3 ? 0x2f3438 : 0xd4267d });
    if (i % 3 === 1) k.part('parasol', p[0], p[1], 0.1, { color: i % 2 ? 0xf0ede4 : 0xd8d2c4 });
  }
  for (let i = 0; i < 6; i++) pot(k, ...lerp([124.4, 194], [130.6, 226], i / 5), 0.05, 1.5, 5.4);
}

// main doors where the three malls meet: tall glass round the corner below the screen, a deep white canopy with a field of lamps
function corner(k, S, F) {
  const u0 = S.L - 19,
    v1 = 15,
    out = 5.4;
  k.style({ name: 'sc-entry', from: 'sc-shops', street: 'lobby', streetBay: 3.4, wall: 0xf0f0ec, trim: 0xf6f6f2 });
  k.wall([S.at(u0, 0.3), S.at(S.L + 0.3, 0.3), F.at(v1, 0.3)], 0, 4.8, 'sc-entry', { street: true, seed: 0.3 });
  const C = [S.at(u0 - 0.6, 0.1), S.at(u0 + 1.6, out), S.at(S.L + out, out), F.at(v1 - 1.6, out), F.at(v1 + 0.6, 0.1)];
  k.solid((b) => {
    const v = (p, h) => b.P(p[0], h, -p[1]),
      n = C.length;
    b.at(0, 0, 0, 0).ink(0xf3f3ef, k.H.white);
    for (let i = 1; i < n; i++) b.quad(v(C[i - 1], 4.9), v(C[i], 4.9), v(C[i], 5.7), v(C[i - 1], 5.7));
    // soffit and top, as fans from the corner of the wall
    const o = S.at(S.L, 0);
    for (let i = 1; i < n; i++)
      (b.tri(v(o, 4.9), v(C[i], 4.9), v(C[i - 1], 4.9)), b.tri(v(o, 5.7), v(C[i - 1], 5.7), v(C[i], 5.7)));
    b.ink(0xff3f9a, k.H.neon);
    band(b, C, 5.26, 5.36, 0.04, 0);
    b.ink(0xffedd2, k.H.neon);
    const spots = [
      ...[2.4, 5, 7.6, 10.2, 12.8, 15.4, 18].flatMap((u) => [1.5, 3.6].map((w) => S.at(u0 + u, w))),
      ...[1.6, 4.4, 7.2, 10, 12.6].flatMap((u) => [1.5, 3.6].map((w) => F.at(u, w))),
    ];
    for (const p of spots) b.at(...p, A, 4.84).box(0, 0, 0, 0.42, 0.07, 0.42);
    // slender columns under the outer edge
    b.ink(0xdedfdb, k.H.steel);
    for (const p of [S.at(u0 + 3, out - 0.6), S.at(S.L - 6, out - 0.6), S.at(S.L + out - 0.8, out - 0.8), F.at(6, out - 0.6), F.at(v1 - 2.6, out - 0.6)]) // prettier-ignore
      b.at(...p, 0, 0).loft([[0.32, 0], [0.32, 0.1], [0.15, 0.16], [0.15, 4.9]], 10); // prettier-ignore
  });
  for (const p of [S.at(u0 + 5, 3), S.at(S.L - 4, 3.4), S.at(S.L + 3, 3), F.at(7, 3.4)]) k.glow(...p, 8, 0xffeacb, 2);
  people(k, 113).crowd(12, (r) => (r.is(0.6) ? S.at(r.in(u0, S.L + 4), r.in(1.4, 6.6)) : F.at(r.in(0, v1), r.in(1.4, 6))), 0.16);
}
