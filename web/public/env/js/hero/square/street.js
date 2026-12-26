// The walking street through the middle of the block, and the small lit things that stand in it.
import { grid, rnd, H, brand, cube, bar } from './lib.js';
import { FOOD, STYLE } from './brands.js';
import { stalls } from './stall.js';
import { cord } from './features.js';
const { cos, sin, PI } = Math;
// the walking street: strings of bulbs from front to front, trees in round seats, carts and small cubes along the middle, a gate of screens
// near the mall and a neon arch at the western end
export function strip(k) {
  const g = grid(117, 19, -0.1687),
    r = rnd(83),
    stall = stalls(k);
  for (let u = 40; u < 178; u += 7) {
    if (u > 80 && u < 121) continue; // side street
    k.bulbs(g.at(u, -7.4, 9.4), g.at(u + 3, 7.4, 9.8), { n: 18, sag: 1.5, color: r.pick([0xffc070, 0xffd89a, 0xffe6c0]) });
    k.bulbs(g.at(u + 3, 7.4, 9.8), g.at(u + 7, -7.4, 9.4), { n: 18, sag: 1.7, color: 0xffcf8c });
  }
  const seat = (x, y) =>
    k.solid((b) => {
      b.at(x, y, 0, 0.05).ink(0xd6d0c2, H.concrete).loft([[1.5, 0], [1.5, 0.42], [1.2, 0.42], [1.05, 0.75], [0.9, 0.75], [0.9, 0.6], [0.01, 0.6]], 11); // prettier-ignore
      b.ink(0xa77a4a, H.plain).loft([[1.95, 0.36], [1.98, 0.46], [1.45, 0.47]], 11); // prettier-ignore
      b.ink(0xffd9a0, H.lamp).loft([[1.55, 0.26], [1.55, 0.32]], 11); // prettier-ignore
    });
  for (const u of [46, 126, 137, 159, 170, 197, 209]) {
    const [x, y] = g(u, r.in(-0.8, 0.8));
    seat(x, y);
    k.tree(x, y, 0.6, r.in(4.2, 5.6)).glow(x, y, 4, 0xffc890, 1.4);
    k.lamp(x, y, 1.1, { color: 0xffe0a8, size: 0.2, power: 1.6 });
  }
  // carts back to back
  for (const [u, n] of [[50.4, 3], [131, 1], [164, 1]]) // prettier-ignore
    for (let i = 0; i < n; i++) for (const s of [-1, 1]) stall(...g(u + i * 3.2, s * 1.2), i * 2 + (s > 0 ? 3 : 0), g.a + (s > 0 ? PI : 0)); // prettier-ignore
  entrance(k, g, r);
  // columns of light down both sides, lanterns between the fronts
  for (const [u, v, i] of [[57, 5.4, 0], [70, -5.4, 1], [89, 5.6, 2], [106, -5.4, 3], [120, 5.4, 4], [155, 5.4, 5], [186, -5.2, 6], [203, 5.2, 7]]) column(k, ...g(u, v), 5.6, g.a, 0.07 + i * 0.119); // prettier-ignore
  for (const [u, n] of [[62, 6], [86, 6], [128, 4], [180, 6]]) // prettier-ignore
    for (let i = 0; i < n; i++) cord(k, g.at(u + i * 3, -7.2, 8.6), g.at(u + 1.5 + i * 3, 7.2, 8.6), 9, i % 2 ? [0xff4a2a, 0xffd9a0] : [0xffb43a, 0xff5f8c, 0xffe2b0], r); // prettier-ignore
  cube(k, ...g(77.5, 0), 1.9, 2.4, { a: 0.3, seed: 0.21 });
  cube(k, ...g(176, 1), 1.9, 2.4, { a: 0.9, seed: 0.83 });
  // gate of screens
  const U = 148,
    foot = [g(U, -6.2), g(U, 6.2)];
  k.solid((b) => {
    for (const s of [-1, 1]) {
      b.at(...g(U, s * 6.1), g.a, 0)
        .ink(0x1a1c20, H.steel)
        .box(0, 0, 0, 1.5, 9.4, 1.3)
        .ink(0x8a8d90, H.stone)
        .box(0, 0, 0, 2.3, 0.45, 2.1);
      b.ink(s > 0 ? 0xff4fa0 : 0x4fc8ff, H.neon);
      for (const t of [-1, 1]) b.at(...g(U + t * 0.78, s * 6.1), g.a, 0.5).box(0, 0, 0, 0.05, 8.7, 0.12);
    }
    b.at(...g(U, 0), g.a, 5.7)
      .ink(0x1a1c20, H.steel)
      .box(0, 0, 0, 1.1, 0.35, 11)
      .box(0, 3.4, 0, 1.1, 0.3, 11);
  });
  k.screen({ wall: [foot[1], foot[0]], h: 6.05, w: 10.8, high: 3.05, out: 0.55, seed: 0.58, frame: false, power: 1.1 });
  k.screen({ wall: foot, h: 6.05, w: 10.8, high: 3.05, out: 0.55, seed: 0.58, frame: false, power: 1.1 });
  // neon arch
  const W = 33;
  k.solid((b) => {
    b.ink(0x2a2d31, H.steel);
    const P = [];
    for (let i = 0; i <= 14; i++) {
      const t = (i / 14) * PI;
      P.push(g.at(W, -7 * cos(t), 5.2 + 3.4 * sin(t)));
    }
    for (const s of [-1, 1]) bar(b, g.at(W, s * 7, 0), g.at(W, s * 7, 5.2), 0.4);
    for (let i = 0; i < 14; i++) bar(b, P[i], P[i + 1], 0.4);
    b.ink(0xff5a3c, H.neon);
    for (let i = 0; i < 14; i++) for (const s of [-1, 1]) bar(b, [P[i][0] + s * 0.24, P[i][1], P[i][2]], [P[i + 1][0] + s * 0.24, P[i + 1][1], P[i + 1][2]], 0.09); // prettier-ignore
  });
  k.solid((b) =>
    b
      .at(...g(W, 0), g.a, 5.95)
      .ink(0x14161a, H.steel)
      .box(0, 0, 0, 0.16, 1.35, 9.2),
  );
  for (const s of [-1, 1]) k.sign({ text: 'WALKING STREET', wall: [g(W, 5 * s), g(W, -5 * s)], h: 6.1, w: 8.6, high: 1.05, style: 'neon', color: 0xffd25a, out: 0.2, depth: 0.1 }); // prettier-ignore
}
// column of light: four narrow screens on a dark foot
function column(k, x, y, high, a, seed) {
  const q = grid(x, y, a),
    P = q.rect(-0.55, -0.55, 0.55, 0.55);
  k.screen({ path: [...P, P[0]], h: 0.9, high, seed, power: 0.9, frame: false });
  k.solid((b) => {
    b.at(x, y, a, 0)
      .ink(0x17191d, H.steel)
      .box(0, 0, 0, 1.5, 0.35, 1.5)
      .box(0, 0.35, 0, 1.06, high + 0.9, 1.06)
      .box(0, high + 0.9, 0, 1.2, 0.3, 1.2);
    b.ink([0xff4fa0, 0x4fc8ff, 0xffc04a][Math.floor(seed * 9) % 3], H.neon).box(0, 0.35, 0, 1.36, 0.09, 1.36);
  });
}
// where the street opens to the west: the name in big letters on a bed of plants, trees in beds with seats, bollards, bicycles
function entrance(k, g, r) {
  const u = 9;
  k.tower(g.rect(u - 1.1, -5.2, u + 1.3, 5.2), 0, 0.55, 'coping', { blank: true, relief: false, roof: false });
  k.garden(g.rect(u - 0.9, -5, u + 1.1, 5), 0.5, { trees: 0, shrubs: 1.6, seed: 0.62, tall: [1, 2] });
  for (const s of [-1, 1]) k.sign({ text: 'SIAM SQUARE', wall: [g(u, 5 * s), g(u, -5 * s)], h: 0.9, w: 10, high: 2, style: 'letters', color: s > 0 ? 0xff5a86 : 0x35c8ff, out: 0.2, depth: 0.42 }); // prettier-ignore
  k.solid((b) => {
    b.at(...g(u, 0), g.a, 0.55)
      .ink(0x24272b, H.steel)
      .box(0, 0, 0, 0.3, 0.35, 10.2);
    for (const s of [-1, 1]) b.ink(s > 0 ? 0x4fc8ff : 0xff4fa0, H.neon).box(s * 1.32, -0.12, 0, 0.05, 0.07, 10);
    // bollards with a ring of light
    for (let v = -6.4; v < 6.5; v += 1.6) b.at(...g(3.4, v), 0, 0).ink(0x3a3d40, H.steel).loft([[0.11, 0], [0.11, 0.8], [0.01, 0.82]], 8).ink(0xffd9a0, H.lamp).loft([[0.118, 0.62], [0.118, 0.7]], 8); // prettier-ignore
  });
  k.glow(...g(u - 3, 0), 8, 0xff86b0, 0.9).glow(...g(u + 3, 0), 8, 0x7fd0ff, 0.8);
  for (const [a, v] of [
    [17, -4.6],
    [17, 4.6],
    [25, -4.6],
    [25, 4.6],
  ]) {
    const P = g.rect(a - 2.4, v - 1.1, a + 2.4, v + 1.1);
    k.tower(P, 0, 0.5, 'coping', { blank: true, relief: false, roof: false, tint: [1.05, 1, 0.92] });
    k.garden(g.rect(a - 2.1, v - 0.8, a + 2.1, v + 0.8), 0.48, { trees: 0, shrubs: 1.2, seed: r(), tall: [1, 2] });
    k.tree(...g(a - 1, v), 0.5, r.in(4.6, 6)).tree(...g(a + 1.3, v), 0.5, r.in(3.8, 5));
    k.glow(...g(a, v), 4, 0xffd9a0, 1.3);
  }
  column(k, ...g(14, -3), 5.2, g.a, 0.31);
  column(k, ...g(21, 3), 5.2, g.a, 0.77);
}
// a lit board with two faces on a steel foot
export function totem(k, x, y, a, r) {
  const g = grid(x, y, a);
  k.solid((b) => b.at(x, y, a, 0).ink(0x26292c, H.steel).box(0, 0, 0, 2.7, 0.5, 0.7).box(0, 0.5, 0, 2.6, 2.1, 0.3));
  for (const s of [-1, 1])
    brand(k, r.pick([...FOOD, ...STYLE]), 'square', { wall: [g(-1.2 * -s, 0.15 * s), g(1.2 * -s, 0.15 * s)], h: 0.7, w: 2.4 });
}
