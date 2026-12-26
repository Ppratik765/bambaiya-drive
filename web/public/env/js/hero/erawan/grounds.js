// Between the houses: the parking lot east of the Maneeya Center, planted corners along the lanes, trees behind the hotels.
import { frame, RAD } from './tools.js';
export default function (k) {
  const H = k.H,
    r = k.U.rnd(17.9);
  // ---- parking lot ----
  const P = [[1241.4, -53.6], [1223.6, -155.4], [1257, -160.4], [1270.2, -57.6]], // prettier-ignore
    F = frame(1223.8, -155.4, 81 * RAD); // u north, v west
  k.flat(P, 0.16, 'roof-dark', { tint: [0.72, 0.72, 0.74] });
  const car = k.prop('er-car', (b) => {
    b.ink(0xffffff, H.metal).box(0, 0.3, 0, 4.3, 0.55, 1.72);
    // cabin with sloping ends
    const q = (x0, x1, y0, y1, z0, z1, m, c) => {
      b.ink(c, m);
      const A = [[-x0, y0, z0], [x0, y0, z0], [x0, y0, -z0], [-x0, y0, -z0]], B = [[-x1, y1, z1], [x1, y1, z1], [x1, y1, -z1], [-x1, y1, -z1]]; // prettier-ignore
      for (let i = 0; i < 4; i++) {
        const j = (i + 1) % 4;
        b.quad(b.P(...A[i]), b.P(...A[j]), b.P(...B[j]), b.P(...B[i]));
      }
    };
    b.push().move(-0.15, 0, 0);
    q(1.45, 0.95, 0.85, 1.36, 0.82, 0.66, H.glass, 0x1a2226);
    b.ink(0xffffff, H.metal).box(0, 1.34, 0, 1.95, 0.07, 1.34).pop();
    b.ink(0x15171a, H.plain);
    for (const x of [-1.35, 1.35]) for (const z of [-0.78, 0.78]) b.rod([x, 0.32, z - 0.1], [x, 0.32, z + 0.1], 0.32, 0.32, 8);
    b.ink(0xc8302a, H.plain).box(-2.16, 0.6, 0.6, 0.03, 0.14, 0.34).box(-2.16, 0.6, -0.6, 0.03, 0.14, 0.34).ink(0xe8ecee, H.plain).box(2.16, 0.56, 0.6, 0.03, 0.14, 0.36).box(2.16, 0.56, -0.6, 0.03, 0.14, 0.36);
  }, { range: 420 }); // prettier-ignore
  const PAINT = [0xe8e9ea, 0xe8e9ea, 0xb8bcc0, 0x24272b, 0x24272b, 0x6d7277, 0x8a1f1f, 0x2b4468, 0xd8d2c4, 0x5a4a3c];
  const rows = [-3.4, -14.2, -19.2, -30];
  k.solid((b) => {
    b.ink(0xd8d8d2, H.plain);
    for (const v of rows) for (let i = 0; i <= 36; i++) b.at(...F(4 + i * 2.6, v), F.a, 0.18).box(0, 0, 0, 0.1, 0.012, 4.6);
    // hut at the entrance with a barrier
    b.at(...F(98.6, -9.6), F.a, 0.16)
      .ink(0xe2dfd6, H.white)
      .box(0, 0, 0, 2.2, 2.5, 1.8)
      .box(0, 2.5, 0, 2.8, 0.14, 2.4)
      .ink(0x24343a, H.glass)
      .box(0, 1, 0, 2.24, 1, 1.4)
      .ink(0xd8483a, H.plain)
      .box(1.6, 0.9, -3.6, 0.09, 0.09, 5.4);
  });
  for (const [j, v] of rows.entries()) for (let i = 0; i < 36; i++) if (r() < 0.78) car(...F(5.3 + i * 2.6, v + r.in(-0.2, 0.2)), 0.17, { a: F.a + (j % 2 ? 1 : -1) * (Math.PI / 2) + r.in(-0.03, 0.03), color: r.pick(PAINT) }); // prettier-ignore
  for (let i = 0; i < 8; i++) k.tree(...F(6 + i * 13, -16.7), 0.16, r.in(5, 7.5));
  for (let i = 0; i < 4; i++) k.solid((b) => b.at(...F(14 + i * 26, -16.7), F.a, 0.16).ink(0x8e9396, H.steel).rod([0, 0, 0], [0, 8, 0], 0.09, 0.07, 6).box(0, 8, 0, 0.2, 0.08, 3.4)).lamp(...F(14 + i * 26, -15.2), 8, { color: 0xfff0d8, size: 0.4, power: 2.4 }).lamp(...F(14 + i * 26, -18.2), 8, { color: 0xfff0d8, size: 0.4, power: 2.4 }).glow(...F(14 + i * 26, -16.7), 13, 0xffe6c4, 1.1); // prettier-ignore
  // ---- planting: [east, north, half length, half width, trees, shrubs] ----
  for (const [x, y, l, w, n, m] of [
    [1116, -388, 4, 22, 12, 14],
    [1186.4, -384, 4, 26, 13, 12],
    [1244, -436, 22, 14, 20, 18],
    [1196, -470, 26, 10, 16, 14],
    [1148, -276, 7, 14, 9, 14],
    [1080, -206, 14, 1, 7, 12],
    [1262, -386, 3, 24, 9, 10],
    [1205, -286, 3, 1, 1, 4],
    [1099, -203, 1, 1, 1, 2],
    [1152, -424, 3, 8, 3, 8],
    [1236, -350, 16, 4, 6, 14], // prettier-ignore
  ]) {
    for (let i = 0; i < n; i++) k.tree(x + r.in(-l, l), y + r.in(-w, w), 0.12, r.in(6, 11));
    for (let i = 0; i < m; i++) k.shrub(x + r.in(-l, l), y + r.in(-w, w), 0.12, r.in(1, 2.2));
  }
}
