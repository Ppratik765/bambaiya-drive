// The shrine at the crossing: a small gilded pavilion on a marble plinth, open on four sides, with garlands, incense, candles and wooden
// elephants round it, the dancers' hall behind, and room for the crowd. The image inside is no more than a golden silhouette.
import { spire, thaiRoof } from '../../build.js';
import { cos, sin, PI, RAD, frame } from './tools.js';
const A = -8 * RAD;
export default function (k) {
  const H = k.H,
    F = frame(1053.4, -20.6, A), // u east, v north
    R = k.U.rnd(11.7);
  // court: pale stone with a darker frame round the plinth
  const court = F.poly([[-9.4, -6.6], [-9.6, 4.4], [-7.6, 6.6], [10.2, 6.4], [10.2, -2.6], [4.6, -7.2]]).reverse(); // prettier-ignore
  k.flat(court, 0.17, 'paving', { a: A, tint: [1.18, 1.12, 1.04] });
  k.flat(F.rect(-5.2, -5.2, 5.2, 5.2), 0.19, 'paving', { a: A, tint: [0.82, 0.7, 0.62] });
  k.solid((b) => {
    // plinth in three steps with a railing broken in the middle of each side
    const c = F(0, 0);
    b.at(...c, A, 0.17).ink(0xeae3d4, H.washed).box(0, 0, 0, 6.6, 0.28, 6.6).box(0, 0.28, 0, 5.7, 0.28, 5.7).box(0, 0.56, 0, 4.9, 0.34, 4.9); // prettier-ignore
    b.ink(0xd9a234, H.gold);
    for (const x of [-1, 1])
      for (const z of [-1, 1]) {
        // clustered corner pillars
        for (const [p, q] of [[1.62, 1.62], [1.62, 1.18], [1.18, 1.62]]) b.loft([[0.2, 0.9], [0.2, 1.15], [0.13, 1.25], [0.115, 3.5], [0.19, 3.7], [0.23, 3.95]], 8, x * p, 0, z * q); // prettier-ignore
        b.loft(
          [
            [0.16, 0.85],
            [0.18, 1.1],
            [0.04, 1.75],
          ],
          6,
          x * 2.62,
          0,
          z * 2.62,
        );
      }
    b.ink(0xc98f2a, H.gold).box(0, 3.95, 0, 4.1, 0.26, 4.1).box(0, 4.21, 0, 4.4, 0.16, 4.4).ink(0x1f6b4a, H.mosaic).box(0, 4.05, 0, 4.16, 0.09, 4.16); // prettier-ignore
    // two crossing roofs with gables to the four sides
    for (const t of [0, PI / 2]) {
      b.push().turn(t);
      thaiRoof(b, 4.5, 2.7, 4.36, 1.7, { segs: 2, field: 0xb8641c, rim: 0x1f6b3c, step: 0.24, drop: 0.16 });
      b.pop();
    }
    spire(b, 1.05, 5.35, 3.6, 6);
    // golden silhouette seated on a tiered base, seen the same from every side
    b.ink(0xffe0a0, H.neon).box(0, 3.88, 0, 1.9, 0.05, 1.9); // light under the ceiling
    b.ink(0xe0a83a, H.washed).loft([[0.72, 0.9], [0.72, 1.05], [0.56, 1.1], [0.56, 1.3], [0.7, 1.42], [0.62, 1.52], [0.6, 1.6], [0.34, 1.78], [0.27, 2.02], [0.33, 2.24], [0.12, 2.36], [0.1, 2.42], [0.17, 2.52], [0.18, 2.66], [0.13, 2.78], [0.15, 2.82], [0.07, 2.96], [0.01, 3.3]], 12); // prettier-ignore
    for (const s of [-1, 1])
      b.rod([0, 2.2, s * 0.26], [0.12, 1.86, s * 0.42], 0.07, 0.06, 5).rod(
        [0, 2.2, s * 0.26],
        [-0.1, 2.46, s * 0.5],
        0.06,
        0.05,
        5,
      );
    // low fence of the court with gilded buds
    b.at(0, 0, 0, 0);
    const n = court.length;
    for (let i = 0; i < n; i++) {
      const p = court[i],
        q = court[(i + 1) % n],
        l = Math.hypot(q[0] - p[0], q[1] - p[1]),
        a = Math.atan2(q[1] - p[1], q[0] - p[0]),
        m = Math.max(1, Math.round(l / 1.5));
      for (let j = 0; j < m; j++) {
        const t = (j + 0.5) / m;
        if (m > 5 && (j === m >> 1 || j === (m >> 1) - 1)) continue; // gate
        b.at(p[0] + (q[0] - p[0]) * t, p[1] + (q[1] - p[1]) * t, a, 0.17);
        b.ink(0xece6d8, H.white).box(0, 0, 0, l / m, 0.22, 0.24).box(0, 0.78, 0, l / m, 0.1, 0.16).box(-l / m / 2, 0, 0, 0.16, 1, 0.2).ink(0xd9a234, H.bars).box(0, 0.22, 0, l / m, 0.56, 0.03); // prettier-ignore
        b.ink(0xd9a234, H.gold).loft(
          [
            [0.07, 1],
            [0.1, 1.08],
            [0.01, 1.3],
          ],
          6,
          -l / m / 2,
          0,
          0,
        );
      }
    }
  });
  // everything that stands round the pavilion is one model, drawn in one go and only from near by: thing(f)(x, y, h, { a, s, color })
  const SET = [],
    c0 = F(0, 0),
    thing =
      (f) =>
      (x, y, h, { a = A, s = 1, color = 0xffffff } = {}) => {
        const dx = x - c0[0], dy = y - c0[1]; // prettier-ignore
        SET.push((b) => {
          b.push().move(dx * cos(A) + dy * sin(A), h, dx * sin(A) - dy * cos(A)).turn(a - A).size(s); // prettier-ignore
          f(b, color);
          b.pop();
        });
      };
  // altars on the four sides: urn with joss sticks, candle rack, flower table
  const urn = thing((b) => {
    b.ink(0xb08433, H.gold).loft([[0.24, 0], [0.16, 0.14], [0.18, 0.3], [0.42, 0.52], [0.46, 0.8], [0.4, 0.84]], 12).ink(0x6a5a48, H.plain).loft([[0.4, 0.78], [0.02, 0.8]], 12); // prettier-ignore
    b.ink(0xc4622a, H.plain);
    for (let i = 0; i < 14; i++) {
      const a = i * 2.4, r = 0.06 + 0.026 * i, x = cos(a) * r * 0.8, z = sin(a) * r * 0.8; // prettier-ignore
      b.rod([x, 0.78, z], [x * 1.35, 1.16 + (i % 3) * 0.05, z * 1.35], 0.009, 0.009, 3);
    }
  }); // prettier-ignore
  const table = thing((b) => {
    b.ink(0x7a1e1a, H.plain).box(0, 0, 0, 1.7, 0.74, 0.62).ink(0xd9a234, H.gold).box(0, 0.74, 0, 1.8, 0.05, 0.7).box(0, 0.5, 0.32, 1.6, 0.06, 0.02);
    for (let i = 0; i < 11; i++) b.ink([0xf0a818, 0xf5c81e, 0xe8dcc8, 0xd8641c][i % 4], H.bed).loft([[0.09, 0], [0.13, 0.05], [0.08, 0.11]], 7, -0.75 + i * 0.15, 0.79, (i % 3) * 0.17 - 0.17); // prettier-ignore
  }); // prettier-ignore
  const candles = thing((b) => {
    b.ink(0x8a8f92, H.steel).box(0, 0.86, 0, 1.3, 0.05, 0.4).box(-0.6, 0, 0, 0.05, 0.86, 0.3).box(0.6, 0, 0, 0.05, 0.86, 0.3);
    for (let i = 0; i < 12; i++) b.ink(0xe8c33a, H.plain).box(-0.55 + i * 0.1, 0.91, (i % 2) * 0.2 - 0.1, 0.025, 0.2, 0.025).ink(0xffa030, H.lamp).box(-0.55 + i * 0.1, 1.11, (i % 2) * 0.2 - 0.1, 0.03, 0.07, 0.03); // prettier-ignore
  }); // prettier-ignore
  // marigold garlands: thick ropes heaped over a rail
  const garland = thing((b) => {
    b.ink(0x9a9da0, H.steel).box(0, 0.95, 0, 2, 0.04, 0.04).box(-0.98, 0, 0, 0.05, 0.97, 0.05).box(0.98, 0, 0, 0.05, 0.97, 0.05);
    for (let i = 0; i < 13; i++) {
      const x = -0.9 + i * 0.15, l = 0.42 + ((i * 37) % 11) * 0.035; // prettier-ignore
      b.ink([0xf2a413, 0xf6c51c, 0xf09010, 0xf4e6c8][(i * 5) % 4], H.bed).box(x, 0.97 - l, 0.07, 0.12, l + 0.05, 0.09).box(x, 0.97 - l * 0.8, -0.07, 0.12, l * 0.8 + 0.05, 0.09).ink(0xc22a3a, H.bed).box(x, 0.9 - l, 0.07, 0.07, 0.1, 0.07); // prettier-ignore
    }
  }); // prettier-ignore
  for (let q = 0; q < 4; q++) {
    const a = A + (q * PI) / 2,
      at = (u, v) => F(u * cos((q * PI) / 2) - v * sin((q * PI) / 2), u * sin((q * PI) / 2) + v * cos((q * PI) / 2));
    table(...at(0, -3.95), 0.19, { a });
    urn(...at(0, -5), 0.19, { a });
    urn(...at(-3.6, -3.6), 0.19, { a });
    candles(...at(-2, -4.7), 0.19, { a });
    candles(...at(2, -4.7), 0.19, { a });
    garland(...at(-1.5, -3.42), 0.17, { a });
    garland(...at(1.5, -3.42), 0.17, { a });
    garland(...at(-1.4, -2.5), 0.9, { a, s: 0.8 });
    garland(...at(1.4, -2.5), 0.9, { a, s: 0.8 });
    k.lamp(...at(-2, -4.7), 1.35, { color: 0xffa648, size: 0.15, power: 1.5 }).lamp(...at(2, -4.7), 1.35, {
      color: 0xffa648,
      size: 0.15,
      power: 2.2,
    });
    k.lamp(...at(0, -1.9), 3.7, { color: 0xffdca0, size: 0.2, power: 2.4 });
  }
  k.glow(...F(0, 0), 11, 0xffc878, 5, 0.32).glow(...F(0, 0), 3.2, 0xffd48a, 3, 0.95);
  // teak elephants, large and small
  const elephant = thing((b) => {
    const c = 0x5a3a22;
    b.ink(0x3a2a1e, H.plain).box(0, 0, 0, 1.9, 0.12, 0.9).ink(c, H.plain);
    for (const [x, z] of [[-0.5, 0.24], [-0.5, -0.24], [0.42, 0.24], [0.42, -0.24]]) b.loft([[0.17, 0.12], [0.14, 0.3], [0.17, 0.8]], 7, x, 0, z);
    const ball = (x, y, z, rx, ry, rz) => {
      b.push().move(x, y, z).size(rx, ry, rz).loft([[0.02, -1], [0.6, -0.8], [0.95, -0.3], [0.97, 0.25], [0.62, 0.78], [0.02, 1]], 10).pop();
    };
    ball(-0.04, 0.98, 0, 0.78, 0.44, 0.42);
    ball(0.86, 1.28, 0, 0.32, 0.36, 0.28);
    for (const s of [-1, 1]) ball(0.72, 1.28, s * 0.32, 0.2, 0.3, 0.06);
    b.rod([1.1, 1.2, 0], [1.24, 0.75, 0], 0.13, 0.09, 6).rod([1.24, 0.75, 0], [1.34, 0.36, 0], 0.09, 0.05, 6);
    b.ink(0xe8dcc0, H.white);
    for (const s of [-1, 1]) b.rod([1.08, 1.1, s * 0.13], [1.42, 1.02, s * 0.17], 0.035, 0.012, 4);
    b.ink(0xb8282c, H.cloth).box(-0.08, 1.4, 0, 0.8, 0.05, 0.72).ink(0xd9a234, H.gold).box(-0.08, 1.38, 0, 0.86, 0.04, 0.78);
  }); // prettier-ignore
  [[-7.4, 1.2, 1.25, 0.2], [-7.2, -2, 1.15, -0.1], [7, 3.6, 1.2, 2.9], [7.4, 0.6, 1, 3.2], [-4.8, 5.4, 0.8, 0.4], [4.6, 5.3, 0.8, 2.6], [5.6, -4.6, 0.6, 2], [6.6, -3.6, 0.5, 2.4], [-5.8, -4.9, 0.55, 0.6]].forEach(([u, v, s, a]) => elephant(...F(u, v), 0.17, { s, a: A + a })); // prettier-ignore
  // the dancers' hall: open, red and gold, three-stepped roof
  const D = frame(1049.4, -32.2, A);
  k.solid((b) => {
    b.at(...D(0, 0), A, 0.1)
      .ink(0xe4dccb, H.white)
      .box(0, 0, 0, 10.4, 0.5, 4.6)
      .ink(0x7a1e1a, H.deck)
      .box(0, 0.5, 0, 9.8, 0.06, 4.1);
    for (let i = 0; i < 5; i++)
      for (const z of [-1.8, 1.8]) b.ink(0x8a201c, H.plain).box(-4.6 + i * 2.3, 0.56, z, 0.24, 2.9, 0.24).ink(0xd9a234, H.gold).box(-4.6 + i * 2.3, 3.2, z, 0.34, 0.26, 0.34).box(-4.6 + i * 2.3, 0.56, z, 0.34, 0.2, 0.34); // prettier-ignore
    b.ink(0xc98f2a, H.gold).box(0, 3.46, 0, 9.9, 0.2, 4.3);
    thaiRoof(b, 11.4, 5.4, 3.7, 2.3, { segs: 3, field: 0xa8481c, rim: 0x1f5c36, step: 0.16, drop: 0.14 });
  });
  k.glow(...D(0, 0), 6, 0xffcf90, 2.6, 0.7);
  for (let i = 0; i < 4; i++) k.lamp(...D(-3.4 + i * 2.3, 0), 3.4, { color: 0xffdca8, size: 0.2, power: 2.2 });
  // worshippers and dancers, very simple figures
  const person = thing((b, cloth) => {
    b.ink(0x2c2f38, H.cloth).loft([[0.13, 0], [0.15, 0.42], [0.17, 0.86]], 7).ink(cloth, H.cloth).loft([[0.18, 0.84], [0.21, 1.15], [0.2, 1.38], [0.07, 1.46]], 7);
    b.rod([0, 1.32, 0.2], [0.22, 1.12, 0.05], 0.045, 0.04, 5).rod([0, 1.32, -0.2], [0.22, 1.12, -0.05], 0.045, 0.04, 5).rod([0.22, 1.1, 0], [0.25, 1.36, 0], 0.045, 0.02, 5);
    b.ink(0xb98a66, H.plain).loft([[0.05, 1.44], [0.1, 1.52], [0.105, 1.62], [0.06, 1.7]], 8).ink(0x191513, H.plain).loft([[0.11, 1.56], [0.115, 1.66], [0.05, 1.75]], 7, -0.02);
  }); // prettier-ignore
  const dancer = thing((b, cloth) => {
    b.ink(cloth, H.cloth).loft([[0.3, 0], [0.24, 0.4], [0.15, 0.86], [0.17, 1.1], [0.18, 1.34], [0.06, 1.42]], 9).ink(0xd9a234, H.gold).loft([[0.16, 0.84], [0.17, 0.94]], 9).loft([[0.19, 1.28], [0.12, 1.4]], 9); // prettier-ignore
    b.ink(0xc79a74, H.plain).loft([[0.05, 1.4], [0.1, 1.5], [0.09, 1.64]], 8).rod([0, 1.3, 0.18], [0.2, 1.2, 0.5], 0.04, 0.03, 5).rod([0.2, 1.2, 0.5], [0.28, 1.5, 0.6], 0.03, 0.03, 5).rod([0, 1.3, -0.18], [0.16, 1.05, -0.42], 0.04, 0.03, 5).rod([0.16, 1.05, -0.42], [0.36, 1.2, -0.4], 0.03, 0.03, 5); // prettier-ignore
    b.ink(0xe0aa3c, H.gold).loft([[0.12, 1.6], [0.09, 1.72], [0.05, 1.86], [0.005, 2.1]], 8);
  }); // prettier-ignore
  for (let i = 0; i < 7; i++)
    dancer(...D(-3.6 + i * 1.2, i % 2 ? 0.7 : -0.5), 0.66, {
      a: A + PI / 2 + (i % 3) * 0.1,
      color: [0xb3261f, 0x1f6b4a, 0xc98a1c, 0x7a2a6a][i % 4],
    });
  const CLOTHES = [0xd8d4cc, 0x3a4a66, 0xa83a34, 0xe0c060, 0x2f2f33, 0x6a8a7a, 0xc8a8b0, 0x88a0b8, 0xf0f0ea, 0x7a5a48];
  for (let i = 0; i < 54; i++) {
    const a = R() * 6.283,
      r = R.in(5.6, 7.4),
      u = cos(a) * r * 1.15,
      v = sin(a) * r * 0.8;
    if (u < -8.8 || v < -5.4 || v > 5.8) continue;
    person(...F(u, v), 0.17, { a: A + a + PI + R.in(-0.4, 0.4), s: R.in(0.9, 1.04), color: R.pick(CLOTHES) });
  }
  // planting along the hotel side, a rain tree at the south end, spirit-shop stalls with garlands by the gate
  for (let i = 0; i < 9; i++) k.shrub(...F(9.4, -1.8 + i * 0.9), 0.17, R.in(0.8, 1.4));
  k.tree(...F(9.2, 5.2), 0.1, 7)
    .tree(1057.6, -31.6, 0.1, 6.5)
    .tree(1042.4, -37.6, 0.1, 8);
  for (let i = 0; i < 4; i++) {
    const p = [1043.4 - i * 0.35, -40.6 - i * 2.6];
    table(...p, 0.12, { a: A + PI / 2 });
    k.part('parasol', p[0] + 0.7, p[1], 0.1, { color: [0xc83a2c, 0xe8b020, 0x2f7a4a, 0xe0e0d8][i] });
    k.lamp(p[0] + 0.6, p[1], 2.1, { color: 0xffe0b0, size: 0.16, power: 2 });
  }
  k.prop('er-shrine-court', (b) => SET.forEach((f) => f(b)), { range: 330, shade: null })(...c0, 0, { a: A });
}
