// The open ground of the block: the garden court with its white frames, the building site in the north-west, the plaza with stalls in the
// south-east, and what fills the lanes: stalls, umbrellas, cubes of light and strings of bulbs.
import { grid, rnd, H, off, cube, wash, bar, plate, face3, poster } from './lib.js';
import { stalls } from './stall.js';
import { strip, totem } from './street.js';
import { insideP, edgeDist } from '../util.js';
const { cos, sin, PI, hypot } = Math;
export function* places(k) {
  court(k);
  yield;
  site(k);
  yield;
  plaza(k);
  lanes(k);
  yield;
  strip(k);
}
// ---- garden court: white frame walls, a round pavilion, trees in rows, booths ----
function court(k) {
  const g = grid(316, -53.6, -0.171),
    r = rnd(61),
    stall = stalls(k);
  k.flat(g.rect(0.5, 0.5, 49.5, 39.5), 0.06, 'paving', { a: g.a, tint: [1.08, 1.04, 0.96] });
  // northern half: two rows of trees in beds inside a white frame
  k.tower(g.rect(3, 30.6, 43, 36.8), 0, 0.42, 'coping', { blank: true, relief: false, roof: false });
  k.garden(g.rect(3.3, 30.9, 42.7, 36.5), 0.4, { trees: 0, shrubs: 0.35, seed: 0.41, tall: [5, 8] });
  for (let i = 0; i < 7; i++) for (const v of [32, 35.6]) k.tree(...g(6 + i * 5.6 + (v > 33 ? 1.6 : 0), v), 0.4, r.in(4.6, 7));
  k.tower(g.rect(2, 2, 46, 4.6), 0, 0.42, 'coping', { blank: true, relief: false, roof: false });
  k.garden(g.rect(2.2, 2.2, 45.8, 4.4), 0.4, { trees: 0.05, shrubs: 0.5, seed: 0.77, tall: [4, 6] });
  // white canopies round the southern half: [west, south, east, north, height]
  const roofs = [[39, 9.6, 44.6, 28.6, 4.8], [1, 10, 6.4, 20.4, 4.4], [6.4, 10.4, 36, 15.6, 4.2], [18.6, 15.6, 21.4, 24.6, 4.2]]; // prettier-ignore
  k.solid((b) => {
    b.at(0, 0, 0, 0);
    // portal frames of white steel along the northern and western sides
    b.ink(0xf0efe9, H.steel);
    const frame = (u, v, du, dv, n, h) => {
      for (let i = 0; i <= n; i++) bar(b, g.at(u + du * i, v + dv * i, 0), g.at(u + du * i, v + dv * i, h), 0.24);
      for (const z of [h, h * 0.62]) bar(b, g.at(u, v, z), g.at(u + du * n, v + dv * n, z), 0.22);
    };
    frame(2, 38.6, 4.2, 0, 10, 5.2);
    frame(2, 28.4, 4.2, 0, 10, 5.2);
    frame(2, 28.4, 0, 5.1, 2, 5.2);
    frame(44, 28.4, 0, 5.1, 2, 5.2);
    for (const [u0, v0, u1, v1, h] of roofs) {
      b.at(0, 0, 0, 0).ink(0xf4f3ee, H.white);
      plate(b, [g.at(u0, v0, h), g.at(u1, v0, h), g.at(u1, v1, h + 0.2), g.at(u0, v1, h + 0.2)], 0.28);
      const long = u1 - u0 > v1 - v0,
        L = long ? u1 - u0 : v1 - v0,
        n = Math.max(1, Math.round(L / 5)),
        at = (t, s) => g(u0 + (u1 - u0) * (long ? t : s), v0 + (v1 - v0) * (long ? s : t));
      b.ink(0xe6e4dc, H.steel);
      for (let i = 0; i <= n; i++)
        for (const s of [0.06, 0.94]) b.at(...at(0.02 + (i / n) * 0.96, s), g.a, 0).box(0, 0, 0, 0.16, h, 0.16);
      b.at(...at(0.5, 0.5), g.a + (long ? 0 : PI / 2), h - 0.36).ink(0xffe6be, H.lamp);
      for (const z of [-1.2, 1.2]) b.box(0, 0, z, L - 1.4, 0.07, 0.16);
    }
    // ring pavilion
    const [cx, cy] = g(27, 27.4);
    const N = 32,
      ring = (R, h) => Array.from({ length: N }, (_, i) => [cx + cos((i / N) * 2 * PI) * R, cy + sin((i / N) * 2 * PI) * R, h]);
    const A = ring(4.2, 4.7),
      B = ring(1.9, 4.3);
    b.at(0, 0, 0, 0).ink(0xf4f3ee, H.white);
    for (let i = 0; i < N; i++) {
      const j = (i + 1) % N;
      face3(b, [A[i], A[j], B[j], B[i]]);
      face3(b, [B[i], B[j], A[j], A[i]].map((p) => [p[0], p[1], p[2] - 0.3])); // prettier-ignore
      face3(b, [[A[i][0], A[i][1], 4.4], [A[j][0], A[j][1], 4.4], A[j], A[i]]); // prettier-ignore
      face3(b, [[B[j][0], B[j][1], 3.9], [B[i][0], B[i][1], 3.9], B[i], B[j]]); // prettier-ignore
    }
    b.ink(0xffe2b4, H.neon);
    for (let i = 0; i < N; i++) bar(b, [A[i][0], A[i][1], 4.38], [A[(i + 1) % N][0], A[(i + 1) % N][1], 4.38], 0.08);
    b.ink(0xe0ddd3, H.steel);
    for (let i = 0; i < 10; i++) {
      const t = (i / 10) * 2 * PI;
      bar(b, [cx + cos(t) * 3, cy + sin(t) * 3, 0], [cx + cos(t) * 3, cy + sin(t) * 3, 4.4], 0.14);
    }
    b.at(cx, cy, 0, 0).ink(0x9a8f7e, H.stone).loft([[1.7, 0], [1.7, 0.45], [0.01, 0.45]], 24); // prettier-ignore
  });
  k.glow(...g(27, 27.4), 7, 0xffdca4, 2.4);
  for (let i = 0; i < 8; i++) stall(...g(8.6 + i * 3.5, 12.2), i, g.a + PI);
  for (let i = 0; i < 5; i++) stall(...g(42.6, 12 + i * 3.6), i + 2, g.a - PI / 2);
  for (let i = 0; i < 3; i++) stall(...g(2.8, 12 + i * 3.3), i + 4, g.a + PI / 2);
  const seats = [0xf1e8d4, 0xf4f1e6, 0x2f8f7a, 0xf2c12e];
  for (let i = 0; i < 11; i++)
    k.part('parasol', ...g(9 + (i % 6) * 5.2 + r.in(-0.8, 0.8), i < 6 ? 20 : 25), 0.06, { color: r.pick(seats), a: r() * 3 });
  for (let i = 0; i < 7; i++) k.bulbs(g.at(3 + i * 6, 15.6, 5), g.at(5 + i * 6, 28.4, 5.2), { n: 13, sag: 1 });
  for (let i = 0; i < 4; i++) k.glow(...g(8 + i * 11, 14), 8, 0xffd6a0, 1.8);
  cube(k, ...g(33, 23.6), 3.2, 2.6, { a: 0.5, seed: 0.55, power: 1.1 });
}
// ---- building site: a pit with the caps of the piles, struts, an idle crawler crane, hoardings ----
function site(k) {
  for (const id of [148, 233, 284, 329, 375]) k.take(id);
  const g = grid(11, 47, -0.163),
    r = rnd(77),
    // outline of the plot: straight in the south and east, a curve along the junction
    E = [[8, 43.5], [82, 33.4], [99.6, 148.4]], // prettier-ignore
    A = [[88, 152], [75, 153.4], [62, 151.4], [50, 146.8], [37, 137.6], [25, 124], [17, 106], [12.6, 84], [10, 62]], // prettier-ignore
    out = [...E, ...A],
    clear = (u, v, d) => {
      const p = g(u, v);
      return insideP(out, p[0], p[1]) && edgeDist(out, p[0], p[1]) > d;
    };
  k.style({ name: 'site-wall', from: 'blank-concrete', wall: 0x7d7468, joint: [0.9, 40], gap: 0.05, dirt: 1 });
  k.flat(out, 0.03, 'roof-screed', { tint: [0.6, 0.52, 0.43], dirt: 1 });
  // hoarding, painted boards all the way round
  const n = out.length;
  let s = 0;
  out.forEach((p, i) => {
    const q = out[(i + 1) % n],
      L = hypot(q[0] - p[0], q[1] - p[1]);
    k.wall([p, q], 0, 6, 'blank-metal', { blank: true, relief: false, tint: [1.7, 1.7, 1.66], seed: 0.3 });
    k.wall([q, p], 0, 6, 'blank-metal', { blank: true, relief: false, tint: [0.7, 0.7, 0.7], seed: 0.3 });
    const m = Math.max(1, Math.floor(L / 12));
    for (let j = 0; j < m; j++, s++) {
      const w = Math.min(L / m - 0.8, 12.4);
      if (s % 3 === 1 && w > 9)
        poster(k, ['exam', 'sea', 'sole', 'cat', 'orchid', 'mango', 'fizz', 'drop'][s % 8], { wall: [p, q], t: (j + 0.5) / m, h: 0.5, w: Math.min(w, 11), out: 0.12, bright: 0.8 }); // prettier-ignore
      else
        k.board({
          wall: [p, q],
          t: (j + 0.5) / m,
          h: 0.6,
          w,
          high: 5,
          out: 0.25,
          seed: (s * 0.137 + 0.05) % 1,
          frame: false,
          bright: 0.8,
        });
    }
  });
  // caps of the piles: dark squares with starter bars and a pale rim of blinding concrete
  k.solid((b) => {
    for (let i = 0; i < 10; i++)
      for (let j = 0; j < 18; j++) {
        const [u, v] = [4.4 + i * 6.1 + r.in(-0.6, 0.6), 5 + j * 6.2 + r.in(-0.5, 0.5)],
          p = g(u, v);
        if (!clear(u, v, 4) || r.is(0.1)) continue;
        const w = r.in(2.9, 4.4),
          l = r.in(2.9, 4.4);
        b.at(p[0], p[1], g.a + 0.02, 0.05)
          .ink(r.pick([0x9a8f7e, 0xb8ac98, 0x857a6a]), H.concrete)
          .box(0, 0, 0, l + 0.8, 0.3, w + 0.8)
          .ink(...(r.is(0.2) ? [0x1f2a2c, H.glass] : [0x1d1a16, H.plain]))
          .box(0, 0.28, 0, l, 0.04, w);
        if (r.is(0.45)) continue;
        b.ink(0x8a5a3a, H.steel);
        for (const x of [-1, 1]) for (const z of [-1, 1]) b.rod([x * l * 0.38, 0.2, z * w * 0.38], [x * l * 0.38, 1.4, z * w * 0.38], 0.06, 0.06, 3); // prettier-ignore
      }
    // capping beam with walers, haul road, spoil heaps
    b.at(...g(36, 1.6), g.a, 0.05)
      .ink(0xa79c8a, H.concrete)
      .box(0, 0, 0, 68, 0.9, 1);
    b.at(...g(70, 56), g.a + PI / 2, 0.05).box(0, 0, 0, 108, 0.9, 1);
    b.at(...g(65.6, 56), g.a + PI / 2, 0.06)
      .ink(0xc4b8a2, H.concrete)
      .box(0, 0, 0, 108, 0.12, 6.4);
    for (const [u, v, R] of [[27, 93, 4], [35, 99, 5], [6, 44, 3], [55, 104, 3.4]]) b.at(...g(u, v), 0, 0.05).ink(0x7a5a3c, H.concrete).loft([[R, 0], [R * 0.7, R * 0.3], [R * 0.2, R * 0.55], [0.01, R * 0.58]], 9); // prettier-ignore
  });
  crawler(k, ...g(40, 30), g.a + 0.9);
  for (const [u, v, a] of [[17, 52, 0.4], [53, 78, 2.4], [38, 88, -1]]) digger(k, ...g(u, v), a); // prettier-ignore
  const C = [0x2f6fb0, 0xd8d6ce, 0xc0482c, 0x3a7a5a, 0xd8d6ce];
  for (let i = 0; i < 10; i++)
    k.part('block', ...g(60.6, 8 + (i % 5) * 7.2), i < 5 ? 0.1 : 2.75, {
      a: g.a + PI / 2,
      size: [6.1, 2.6, 2.44],
      color: C[(i * 3) % 5],
    });
  for (let i = 0; i < 4; i++) k.lamp(...g(59.2, 11 + i * 7.2), 4.6, { color: 0xdfeaff, size: 0.2 });
  // floodlight masts, stacks of steel and formwork
  for (const [u, v] of [
    [3, 3],
    [68, 4],
    [68, 106],
    [14, 68],
    [36, 58],
  ]) {
    // prettier-ignore
    k.pole(...g(u, v), 0.05, 11, 0.12);
    k.solid((b) =>
      b
        .at(...g(u, v), g.a, 10.8)
        .ink(0xf4f8ff, H.lamp)
        .box(0, 0, 0, 1.8, 0.7, 0.3),
    );
    k.lamp(...g(u, v), 11.2, { color: 0xeaf2ff, size: 0.6, power: 3 }).glow(...g(u, v), 17, 0xdfeaff, 1.6, 0.1);
  }
  for (let i = 0; i < 40; i++) k.part('block', ...g(r.in(12, 58), r.in(4, 76)), 0.1, { a: g.a + r.pick([0, PI / 2]), size: [r.in(2, 7), r.in(0.3, 0.9), r.in(0.8, 1.6)], color: r.pick([0x9a5a38, 0xc9b48a, 0x7d8486, 0xb5a78e]) }); // prettier-ignore
}
const digger = (k, x, y, a) =>
  k.solid((b) => {
    b.at(x, y, a, 0.06).ink(0x2a2a2a, H.steel);
    for (const z of [-1.2, 1.2]) b.box(0, 0, z, 4, 0.9, 0.6);
    b.ink(0xe8b018, H.metal).box(-0.2, 1, 0, 3.6, 1.3, 2.5).box(-1.6, 1.2, 0, 1.2, 1.4, 2.4);
    b.ink(0x222a2e, H.glass).box(0.7, 2.2, -0.7, 1.5, 1.2, 1).ink(0xe8b018, H.metal);
    b.rod([1, 2, 0.3], [4.4, 5, 0.3], 0.3, 0.22, 4).rod([4.4, 5, 0.3], [6.4, 2.2, 0.3], 0.22, 0.18, 4);
    b.ink(0x3a3a3a, H.steel).box(6.3, 1.2, 0.3, 1.1, 1.1, 1.2);
  });
// crawler crane with its boom lowered on trestles
function crawler(k, x, y, a) {
  k.solid((b) => {
    b.at(x, y, a, 0.06).ink(0x26282a, H.steel).box(0, 0, -2.4, 7.4, 1.3, 1.1).box(0, 0, 2.4, 7.4, 1.3, 1.1);
    b.ink(0xd23a22, H.metal)
      .box(-1.2, 1.3, 0, 7, 2.2, 3.4)
      .ink(0x2a2d30, H.steel)
      .box(-5, 1.4, 0, 1.6, 2.4, 4)
      .ink(0x223036, H.glass)
      .box(2.6, 1.6, -1.6, 1.6, 2, 1.1);
    b.ink(0xe8b018, H.steel);
    const L = 44,
      n = 22,
      y0 = 2.6,
      y1 = 5.4,
      P = (i, s, t) => [
        2.6 + (i / n) * L,
        y0 + ((y1 - y0) * i) / n + t * 1.5 * (i === 0 || i === n ? 0.2 : 1),
        s * 0.8 * (i === 0 || i === n ? 0.3 : 1),
      ];
    for (let i = 0; i < n; i++)
      for (const s of [-1, 1]) {
        for (const t of [0, 1]) b.rod(P(i, s, t), P(i + 1, s, t), 0.07, 0.07, 4);
        b.rod(P(i, s, i % 2), P(i + 1, s, (i + 1) % 2), 0.04, 0.04, 3);
        if (i % 2) b.rod(P(i, -1, 1), P(i + 1, 1, 1), 0.04, 0.04, 3);
      }
    b.ink(0x33373a, H.steel)
      .rod([-3, 3.4, 0], [-5, 9, 0], 0.14, 0.14, 4)
      .rod([-5, 9, 0], [45, 6.8, 0], 0.04, 0.04, 3)
      .rod([-5, 9, 0], [-5.4, 3.6, 0], 0.08, 0.08, 3);
    b.box(38, 0, 0, 0.3, 5, 2.4);
  });
  const e = [x + cos(a) * 46.6, y + sin(a) * 46.6];
  k.beacon(e[0], e[1], 7.4, { size: 0.4 });
}
// ---- south-eastern plaza: paving, trees in tubs, food stalls, and the bank pavilion ----
function plaza(k) {
  k.take(328);
  const { foot } = k.take(443),
    g = grid(490.6, -38.7, -0.17),
    r = rnd(13),
    stall = stalls(k);
  // one tall storey of glass (`up`: a wall with nothing but a street storey would come out blank)
  k.style({ name: 'sq-bank', from: 'mall-glass', bay: 1.6, floor: 6.4, room: 'lobby', night: 'shop', wall: 0xf0eee6, trim: 0x2b3a55, side: 0.05, sill: 0.25, head: 0.6, panes: [1, 2], slab: [0.6, 0.5], fins: [0, 0, 0], crown: 0, lit: 1.5, warm: 0.75, shine: 0.12 }); // prettier-ignore
  k.tower(foot, 0, 6.4, 'sq-bank', { up: true, seed: 0.5, roof: { parapet: 1, surface: 'roof-white', program: 'small', beacons: false } }); // prettier-ignore
  // a blue band of light round the eaves, the name over the longest walls
  k.solid((b) => {
    b.at(0, 0, 0, 0);
    foot.forEach((p, i) => {
      const q = foot[(i + 1) % foot.length],
        [A, B] = [off(p, q, 0, 0.35), off(p, q, 1, 0.35)];
      b.ink(0x1b3f9e, H.lamp);
      bar(b, [...A, 6.9], [...B, 6.9], 0.5, 1.1);
      b.ink(0xffffff, H.neon);
      bar(b, [...A, 6.36], [...B, 6.36], 0.56, 0.1);
    });
  });
  const ns = foot.map((p, i) => [p, foot[(i + 1) % foot.length]]).sort((a, b) => hypot(b[1][0] - b[0][0], b[1][1] - b[0][1]) - hypot(a[1][0] - a[0][0], a[1][1] - a[0][1])); // prettier-ignore
  for (const w of ns.slice(0, 2)) k.sign({ text: 'PAILIN BANK', wall: w, h: 6.5, w: 7.4, high: 0.9, style: 'letters', color: 0xffffff, out: 0.66 }); // prettier-ignore
  for (const w of ns.slice(0, 2)) k.glow(...off(...w, 0.5, 3), 7, 0xffe6c0, 1.6);
  k.flat(g.rect(0.2, 0.2, 20.4, 23.6), 0.06, 'paving', { a: g.a });
  for (let i = 0; i < 10; i++) stall(...g(2.6 + (i % 5) * 3.7, i < 5 ? 4 : 13), i, g.a + (i < 5 ? 0 : PI));
  for (let i = 0; i < 9; i++)
    k.part('parasol', ...g(3 + (i % 5) * 3.8, 8.4 + (i > 4 ? 8.6 : 0)), 0.06, {
      color: r.pick([0xe0513c, 0xf1e8d4, 0x3a6fb0]),
      a: r() * 3,
    });
  for (const [u, v] of [[1.6, 20], [8, 20.6], [15, 20.4], [19, 11], [1.4, 9]]) k.tree(...g(u, v), 0, r.in(6, 9)); // prettier-ignore
  for (let i = 0; i < 4; i++) k.bulbs(g.at(1 + i * 5, 1, 5.5), g.at(4 + i * 5, 19, 5.5), { n: 14, sag: 1 });
  k.glow(...g(10, 9), 13, 0xffc080, 2);
  cube(k, ...g(18, 21.4), 3.2, 3, { a: 0.3, seed: 0.05 });
}
// ---- lanes: stalls under a long canopy, strings of bulbs and flags from roof to roof, boxes of ice cream and flowers ----
function lanes(k) {
  const stall = stalls(k),
    r = rnd(29),
    g = grid(178, 5.6, -0.171);
  k.solid((b) => {
    b.at(0, 0, 0, 0);
    for (let i = 0; i < 9; i++) {
      const u = i * 3.3;
      b.ink([0xf0ede4, 0xe5604c, 0xf2c23a, 0x3f9f8a, 0xf0ede4, 0xe77fa8, 0x4a86c0][i % 7], H.cloth);
      plate(b, [g.at(u, -2.4, 3.1), g.at(u + 3.1, -2.4, 3.1), g.at(u + 3.1, 0.2, 3.9), g.at(u, 0.2, 3.9)], 0.06);
      plate(b, [g.at(u, 0.2, 3.9), g.at(u + 3.1, 0.2, 3.9), g.at(u + 3.1, 2.8, 3.1), g.at(u, 2.8, 3.1)], 0.06);
    }
  });
  for (let i = 0; i < 9; i++)
    for (const s of [-1, 1]) stall(...g(1.6 + i * 3.3, 0.2 + s * 1.3), i + (s > 0 ? 2 : 0), g.a + (s > 0 ? PI : 0));
  k.glow(...g(6, 0), 9, 0xffc890, 2).glow(...g(20, 0), 9, 0xffc890, 2);
  // bulbs over the narrow lanes
  const strings = [
    [[125.6, 110], [134, 109], 11, 6], [[142.6, 100], [160, 97], 11.4, 9], [[228.6, 76], [243.6, 73.6], 12.4, 9],
    [[404, -1], [414, -2.6], 12, 6], [[486, 40], [500, 37], 12, 1], [[300, -30], [300.4, -34], 12, 1],
  ]; // prettier-ignore
  for (const [p, q, h, n] of strings)
    for (let i = -n; i <= n; i += 2) k.bulbs([p[0] + i * 0.98, p[1] + i * 5.8, h], [q[0] + i * 0.98, q[1] + i * 5.8, h], { n: 12, sag: 1.6, color: r.pick([0xffc070, 0xffd89a]) }); // prettier-ignore
  // the glow of shops on the lanes
  const L = [
    [[140, 16.4], [400, -28]], [[240.5, 110], [224, 8]], [[154, 140], [140, 22]], [[108, 148], [92, 38]], [[396, 92], [377, -12]], [[412, 45], [401, -28]],
    [[479, 80], [463, -30]], [[501, 80], [489, 4]], [[536, 80], [520, 0]], [[404, 79], [470, 68]], [[112, 156], [300, 127]], [[130, -50], [390, -90]],
    [[213, -6], [206, -54]], [[298, -24], [290, -68]], [[370, -45], [365, -82]],
  ]; // prettier-ignore
  L.forEach(([p, q], i) => wash(k, p, q, r, i ? {} : { every: 8, power: 0.9 }));
  // free-standing cubes and lit boards where the lanes meet
  cube(k, 236, -1.6, 3, 3, { a: 0.6, seed: 0.67 });
  for (const [x, y, a] of [[146, 12, 1.4], [225.6, 6, 1.4], [392, 4, 1.4], [384.6, -20, 0]]) totem(k, x, y, a, r); // prettier-ignore
}
