// Shop signs as sculpture: a cat asleep on a roof, a bowl of noodles as big as a car, spectacles, a robot. All shapes invented here.
// giant(k, name, x, y, h, face, size): face is the compass bearing it looks to; the origin is its foot, x to its left as it looks at you.
import { rnd, H } from './lib.js';
const { cos, sin, PI } = Math;
export function giant(k, name, x, y, h, face, size = 1, stand = 0) {
  const a = k.facing(face);
  k.solid((b) => {
    b.at(x, y, a, h);
    // a steel table on the roof behind the parapet carries it; stand: how high
    if (stand) {
      const cat = name === 'cat',
        [w, d, z] = cat ? [4.4 * size, 5 * size, -3.4 * size] : [4 * size, 2.6 * size, 0];
      b.ink(0x2c2f33, H.steel).box(0, cat ? -0.5 * size : -0.12, z, w, 0.2, d);
      for (const s of [-1, 1])
        for (const t of cat ? [-1, 1] : [-1]) b.box(s * w * 0.45, -stand, z + t * d * 0.42, 0.18, stand, 0.18);
      if (!cat) for (const s of [-1, 1]) b.rod([s * w * 0.45, -1.7, 0.2], [s * w * 0.45, -0.1, d * 0.46], 0.07, 0.07, 4);
    }
    b.size(size);
    SHAPES[name](b);
  });
  return k;
}
// ellipsoid: middle, half sizes, segments round and up; from, to: part of its height that is drawn, 0 at the foot
function ball(b, x, y, z, rx, ry = rx, rz = rx, n = 12, m = 7, from = 0, to = 1) {
  const p = (i, j) => {
    const t = (from + ((to - from) * j) / m) * PI,
      a = (i / n) * 2 * PI;
    return b.P(sin(t) * cos(a), -cos(t), -sin(t) * sin(a)); // on the unit sphere a point is its own normal
  };
  b.push().move(x, y, z).size(rx, ry, rz);
  for (let j = 0; j < m; j++)
    for (let i = 0; i < n; i++) {
      const q = [p(i, j), p(i + 1, j), p(i + 1, j + 1), p(i, j + 1)];
      if (j === 0 && from === 0) b.tri(q[0], q[2], q[3], [q[0], q[2], q[3]]);
      else if (j === m - 1 && to === 1) b.tri(q[0], q[1], q[2], [q[0], q[1], q[2]]);
      else b.quad(...q, q);
    }
  b.pop();
}
// ring of round section lying in the wall's plane
function hoop(b, x, y, z, R, r, n = 24) {
  for (let i = 0; i < n; i++) {
    const p = (i / n) * 2 * PI,
      q = ((i + 1) / n) * 2 * PI;
    b.rod([x + cos(p) * R, y + sin(p) * R, z], [x + cos(q) * R, y + sin(q) * R, z], r, r, r > 0.1 ? 5 : 3);
  }
}
// flat shape cut out of a thick board: outline in the wall's plane, any that is star-shaped about its middle
function board(b, P, z, t) {
  const m = P.reduce((s, p) => [s[0] + p[0] / P.length, s[1] + p[1] / P.length], [0, 0]);
  P.forEach((p, i) => {
    const q = P[(i + 1) % P.length];
    b.tri(b.P(m[0], m[1], z + t), b.P(p[0], p[1], z + t), b.P(q[0], q[1], z + t));
    b.quad(b.P(p[0], p[1], z), b.P(q[0], q[1], z), b.P(q[0], q[1], z + t), b.P(p[0], p[1], z + t));
  });
}
const chain = (b, P, r0, r1 = r0, seg = 6) => {
  const n = P.length - 1;
  for (let i = 0; i < n; i++) b.rod(P[i], P[i + 1], r0 + ((r1 - r0) * i) / n, r0 + ((r1 - r0) * (i + 1)) / n, seg);
};
const SHAPES = {
  // lies on a roof with its chin and paws over the parapet; the foot is the top of the wall
  cat(b) {
    const F = 0xe8812c,
      D = 0xb4500f,
      C = 0xfff0dc;
    b.ink(F, H.flood);
    ball(b, 0, 1.3, -3.1, 2.1, 1.75, 3, 14, 8);
    ball(b, 0, 1.75, 0.5, 1.85, 1.55, 1.5, 16, 10);
    for (const s of [-1, 1]) {
      b.ink(F, H.flood)
        .push()
        .move(s * 1.12, 2.75, 0.25)
        .tilt(0, -s * 0.32)
        .loft(
          [
            [0.72, -0.2],
            [0.42, 0.75],
            [0.03, 1.3],
          ],
          7,
        ) // prettier-ignore
        .pop();
      b.ink(0xf2a6a0, H.flood)
        .push()
        .move(s * 1.14, 2.85, 0.6)
        .tilt(0.1, -s * 0.32)
        .loft(
          [
            [0.36, -0.1],
            [0.02, 0.9],
          ],
          5,
        ) // prettier-ignore
        .pop();
      b.ink(F, H.flood);
      ball(b, s * 1.35, -0.05, 1, 0.62, 0.55, 0.95, 10, 6);
      b.ink(C, H.flood);
      ball(b, s * 1.35, -0.12, 1.75, 0.5, 0.44, 0.42, 9, 6);
      ball(b, s * 0.38, 1.2, 1.78, 0.5, 0.4, 0.36, 9, 6);
      // one eye half shut
      b.ink(0x9be04a, H.lamp);
      ball(b, s * 0.72, 2.0, 1.7, 0.36, s > 0 ? 0.36 : 0.16, 0.2, 10, 6);
      b.ink(0x141210, H.glass);
      ball(b, s * 0.7, 2.0, 1.86, 0.13, s > 0 ? 0.3 : 0.12, 0.09, 8, 5);
      b.ink(C, H.flood);
      for (const t of [-0.12, 0.08, 0.28]) b.rod([s * 0.6, 1.2 + t * 0.4, 2.02], [s * 2.3, 1.1 + t * 1.7, 2.2], 0.03, 0.015, 3);
    }
    b.ink(0xd9606a, H.flood);
    ball(b, 0, 1.5, 2.04, 0.2, 0.14, 0.12, 8, 5);
    b.ink(D, H.flood);
    for (const [u, w] of [[-0.55, 0.13], [0, 0.17], [0.55, 0.13]]) ball(b, u, 2.95 - u * u * 0.4, 0.75, w, 0.34, 0.75, 7, 5); // prettier-ignore
    for (let i = 0; i < 5; i++) {
      // bands over the back, following its section
      const z = -1.5 - i * 0.85,
        f = Math.sqrt(1 - ((z + 3.1) / 3) ** 2);
      chain(b, Array.from({ length: 7 }, (_, j) => [sin((j - 3) * 0.36) * 2.1 * f, 1.3 + cos((j - 3) * 0.36) * 1.75 * f, z]), 0.17, 0.17, 5); // prettier-ignore
    }
    // tail down the wall
    b.ink(F, H.flood);
    const T = Array.from({ length: 10 }, (_, i) => [3 + sin(i * 0.75) * 0.55, 0.9 - i * 0.62 + (i < 2 ? i * 0.4 : 0), i < 1 ? -2 : i < 2 ? -0.2 : 0.5]); // prettier-ignore
    chain(b, [[1.2, 0.6, -4.6], ...T], 0.46, 0.4, 8);
    b.ink(D, H.flood);
    ball(b, T[9][0], T[9][1] - 0.2, 0.5, 0.42, 0.6, 0.42, 8, 5);
  },
  // bowl on a bracket, chopsticks pulling noodles out of it
  bowl(b) {
    const S = 18;
    b.ink(0xb3201c, H.flood).loft([[0.95, 0], [1.05, 0.3], [1.9, 0.75], [2.45, 1.5], [2.6, 2.15]], S); // prettier-ignore
    b.ink(0xf6ecd4, H.flood).loft([[2.6, 2.12], [2.66, 2.3], [2.48, 2.3], [2.4, 1.95]], S); // prettier-ignore
    b.ink(0xf2c23a, H.gold);
    for (let i = 0; i < 12; i++) {
      const t = (i / 12) * 2 * PI;
      b.push()
        .turn(t)
        .move(0, 1.62, 2.44)
        .tilt(-0.35, PI / 4)
        .box(0, -0.2, 0, 0.42, 0.42, 0.1)
        .pop();
    }
    b.ink(0xe0922e, H.lamp).loft([[2.42, 2], [0.01, 2]], S); // prettier-ignore
    b.ink(0xf7dc92, H.flood);
    const r = rnd(4);
    for (let i = 0; i < 11; i++) {
      const a = i * 0.571,
        R = 0.7 + (i % 3) * 0.4;
      ball(b, cos(a) * R * 0.8, 2.02, sin(a) * R * 0.8, 0.62, 0.22, 0.3, 7, 4, 0.4);
    }
    b.ink(0xffffff, H.flood);
    ball(b, 1.35, 2.15, 0.9, 0.56, 0.44, 0.62, 10, 5, 0.35);
    b.ink(0xff9a1e, H.lamp);
    ball(b, 1.38, 2.42, 1, 0.3, 0.24, 0.3, 8, 4, 0.4);
    b.ink(0x15211a, H.plain);
    for (const s of [0, 0.35]) b.push().move(-1.7 - s * 0.3, 1.8, -0.5 + s).tilt(0.12, 0.2).box(0, 0, 0, 0.95, 1.6, 0.05).pop(); // prettier-ignore
    b.ink(0xf6f2ea, H.flood).push().move(-1, 2.12, 1.2).tilt(0.25).loft([[0.52, 0], [0.52, 0.14], [0.01, 0.14]], 9).pop(); // prettier-ignore
    b.ink(0xff5f8c, H.flood).push().move(-1, 2.27, 1.23).tilt(0.25).loft([[0.24, 0], [0.24, 0.03], [0.01, 0.03]], 7).pop(); // prettier-ignore
    // chopsticks and what hangs from them
    b.ink(0x5a1d12, H.flood)
      .rod([4.6, 6.4, 0.25], [-0.6, 4.35, 0.25], 0.13, 0.07, 6)
      .rod([4.7, 6.1, -0.25], [-0.6, 4.2, -0.2], 0.13, 0.07, 6)
      .ink(0xf2c23a, H.gold)
      .rod([4.6, 6.4, 0.25], [3.9, 6.12, 0.25], 0.15, 0.14, 6)
      .rod([4.7, 6.1, -0.25], [4, 5.84, -0.25], 0.15, 0.14, 6);
    b.ink(0xf7dc92, H.flood);
    for (let i = 0; i < 9; i++) {
      const u = -0.5 + i * 0.19,
        w = r.in(-0.25, 0.25);
      chain(b, [[u * 1.2, 2.05, w - 0.1], [u + r.in(-0.1, 0.1), 3.1, w * 1.2], [u, 4.42 + u * 0.35, 0.02], [u + 0.06, 3.3, -w - 0.3], [u * 1.3, 2.05, -w - 0.4]], 0.065, 0.065, 4); // prettier-ignore
    }
  },
  // iced milk tea with a face
  boba(b) {
    b.ink(0xe9b98c, H.flood).loft([[0.95, 0], [1.02, 0.1], [1.32, 3.2]], 18); // prettier-ignore
    b.ink(0xf7efe2, H.lamp).loft([[1.32, 3.2], [1.36, 3.55]], 18); // prettier-ignore
    b.ink(0xf4f4f2, H.flood).loft([[1.46, 3.5], [1.46, 3.72], [1.3, 3.74], [1.22, 4.1], [0.95, 4.45], [0.5, 4.66], [0.01, 4.7]], 18); // prettier-ignore
    b.ink(0x2a120c, H.glass);
    const r = rnd(12);
    for (let i = 0; i < 20; i++) {
      const y = 0.25 + r() ** 1.6 * 1.3,
        a = i * 2.4,
        R = 0.95 + y * 0.1;
      ball(b, cos(a) * R, y, sin(a) * R, 0.21, 0.21, 0.21, 6, 4);
    }
    b.ink(0xff5fa2, H.flood).rod([-0.1, 0.6, 0], [0.75, 6.3, -0.1], 0.2, 0.2, 9);
    b.ink(0xffffff, H.flood);
    for (let i = 0; i < 5; i++) b.rod([0.42 + i * 0.07, 4.1 + i * 0.47, -0.06], [0.46 + i * 0.07, 4.32 + i * 0.47, -0.07], 0.212, 0.212, 9); // prettier-ignore
    b.ink(0x2a120c, H.flood);
    for (const s of [-1, 1]) ball(b, s * 0.42, 2.45, 1.16, 0.11, 0.17, 0.08, 8, 5);
    chain(b, [[-0.2, 2.18, 1.2], [-0.08, 2.08, 1.24], [0.08, 2.08, 1.24], [0.2, 2.18, 1.2]], 0.035, 0.035, 4); // prettier-ignore
    b.ink(0xff8aa0, H.flood);
    for (const s of [-1, 1]) ball(b, s * 0.72, 2.2, 1.0, 0.17, 0.1, 0.08, 7, 4);
  },
  // spectacles on a wall, seven metres wide
  glasses(b) {
    for (const s of [-1, 1]) {
      b.ink(0x12151a, H.flood);
      hoop(b, s * 1.85, 0, 0.5, 1.42, 0.2, 26);
      b.ink(0x6fd0ff, H.neon);
      hoop(b, s * 1.85, 0, 0.68, 1.42, 0.05, 26);
      b.ink(0xbfe3f2, H.pane);
      board(b, Array.from({ length: 18 }, (_, i) => [s * 1.85 + cos((i / 18) * 2 * PI) * 1.35, sin((i / 18) * 2 * PI) * 1.35]), 0.46, 0.04); // prettier-ignore
      b.ink(0x12151a, H.flood).rod([s * 3.24, 0.35, 0.5], [s * 3.3, 0.45, 0], 0.17, 0.17, 6);
      // the eyes behind them
      b.ink(0xf6f6f2, H.lamp);
      ball(b, s * 1.85, 0, 0.12, 0.92, 0.92, 0.2, 14, 6);
      b.ink(0x1a49b8, H.flood);
      ball(b, s * 1.85 + 0.2, -0.08, 0.28, 0.46, 0.46, 0.12, 12, 5);
      b.ink(0x0c0f14, H.glass);
      ball(b, s * 1.85 + 0.24, -0.08, 0.38, 0.22, 0.22, 0.08, 9, 5);
    }
    b.ink(0x12151a, H.flood);
    chain(b, [[-0.5, 0.3, 0.55], [-0.2, 0.5, 0.6], [0.2, 0.5, 0.6], [0.5, 0.3, 0.55]], 0.17, 0.17, 6); // prettier-ignore
  },
  // tin robot, six metres and a half
  robot(b) {
    const R = 0xd8332a,
      T = 0x18a7c9,
      Y = 0xf6c62f;
    for (const s of [-1, 1]) {
      b.ink(Y, H.flood).box(s * 0.72, 0, 0.18, 1.05, 0.5, 1.7, 0.9);
      b.ink(0x8d979c, H.metal).loft([[0.32, 0], [0.32, 1.2]], 10, s * 0.68, 0.5, 0); // prettier-ignore
      b.ink(T, H.flood).box(s * 0.68, 0.95, 0, 0.8, 0.3, 0.85);
      ball(b, s * 1.62, 3.75, 0, 0.46, 0.46, 0.46, 10, 6);
    }
    b.ink(R, H.flood).box(0, 1.65, 0, 2.7, 2.45, 1.7, 0.94);
    b.ink(0xeceae2, H.metal).box(0, 1.95, 0.84, 1.9, 1.55, 0.08);
    [0xff3b2e, 0xffd23a, 0x4fe07a, 0x49c8ff].forEach((c, i) => (b.ink(c, H.led), ball(b, -0.66 + i * 0.44, 3.15, 0.94, 0.15, 0.15, 0.08, 8, 4))); // prettier-ignore
    b.ink(0x15181b, H.plain).box(0, 2.1, 0.9, 1.5, 0.66, 0.05);
    b.ink(0x4fe07a, H.led);
    chain(b, [[-0.65, 2.42, 0.97], [-0.3, 2.42, 0.97], [-0.15, 2.66, 0.97], [0.02, 2.2, 0.97], [0.18, 2.5, 0.97], [0.3, 2.42, 0.97], [0.65, 2.42, 0.97]], 0.025, 0.025, 3); // prettier-ignore
    b.ink(0x8d979c, H.metal).loft([[0.4, 0], [0.4, 0.4]], 12, 0, 4.05, 0); // prettier-ignore
    b.ink(T, H.flood).box(0, 4.4, 0, 1.95, 1.3, 1.5, 0.94);
    for (const s of [-1, 1]) {
      b.ink(0x15181b, H.plain).push().move(s * 0.45, 5.15, 0.7).tilt(PI / 2).loft([[0.34, 0], [0.34, 0.1], [0.01, 0.1]], 14).pop(); // prettier-ignore
      b.ink(0xffe27a, H.led);
      ball(b, s * 0.45, 5.15, 0.82, 0.22, 0.22, 0.08, 10, 5);
      b.ink(Y, H.flood).push().move(s * 0.94, 5.05, 0).tilt(0, -s * PI / 2).loft([[0.32, 0], [0.24, 0.25], [0.01, 0.25]], 10).pop(); // prettier-ignore
    }
    b.ink(0x15181b, H.grille).box(0, 4.55, 0.72, 1.05, 0.3, 0.06);
    b.ink(0x8d979c, H.metal).rod([0, 5.7, 0], [0, 6.4, 0], 0.05, 0.05, 5);
    b.ink(0xff3b2e, H.led);
    ball(b, 0, 6.52, 0, 0.17, 0.17, 0.17, 8, 5);
    // one arm up, one down, with claws
    for (const [s, e, w] of [
      [1, [2.35, 4.9, 0.3], [2.5, 6, 0.5]],
      [-1, [-2.1, 2.9, 0.35], [-1.95, 2, 0.9]],
    ]) {
      // prettier-ignore
      b.ink(0x8d979c, H.metal).rod([s * 1.62, 3.75, 0], e, 0.24, 0.24, 8).rod(e, w, 0.24, 0.2, 8);
      b.ink(Y, H.flood);
      ball(b, w[0], w[1], w[2], 0.36, 0.36, 0.36, 9, 6);
      for (const c of [-1, 1]) b.rod([w[0], w[1], w[2]], [w[0] + c * 0.45, w[1] + (s > 0 ? 0.6 : -0.6), w[2]], 0.13, 0.08, 5);
    }
  },
  // creature of glowing cubes
  invader(b) {
    [
      '00100000100',
      '00010001000',
      '00111111100',
      '01101110110',
      '11111111111',
      '10111111101',
      '10100000101',
      '00011011000',
    ].forEach((q, j) =>
      [...q].forEach((v, i) => {
        if (v === '1') b.ink([0x7dffdc, 0x38f5c8, 0x1fd0e0][Math.min(2, j >> 1)], H.led).box((i - 5) * 0.5, (7 - j) * 0.5, 0, 0.46, 0.46, 0.55); // prettier-ignore
      }),
    );
  },
  camera(b) {
    b.ink(0xffd21c, H.flood).box(0, 0, 0, 4.4, 2.5, 1.5);
    b.ink(0x15171a, H.flood)
      .box(0, 2.5, 0, 4.4, 0.36, 1.5)
      .box(0, 2.86, 0, 1.7, 0.62, 1.2, 0.8)
      .box(-1.55, 2.86, 0, 0.6, 0.26, 0.6);
    b.ink(0xe0301e, H.led).box(1.6, 2.86, 0, 0.5, 0.2, 0.5);
    b.push()
      .move(0, 1.3, 0.7)
      .tilt(PI / 2);
    b.ink(0x15171a, H.flood).loft([[1.15, 0], [1.15, 0.5], [1.0, 0.55], [1.0, 1.1], [0.86, 1.1], [0.8, 0.8]], 22); // prettier-ignore
    b.ink(0xd9dcde, H.metal).loft([[1.17, 0.18], [1.17, 0.3]], 22); // prettier-ignore
    b.ink(0x27456e, H.mirror).loft([[0.82, 0.8], [0.5, 1], [0.01, 1.08]], 20); // prettier-ignore
    b.pop();
    b.ink(0xffffff, H.lamp).box(1.55, 1.75, 0.72, 0.85, 0.5, 0.1);
    b.ink(0x15171a, H.flood).box(-1.55, 0.2, 0.74, 0.8, 1.9, 0.08);
  },
  // three swirls on sticks
  lollies(b) {
    const swirl = (x, y, z, R, A, B, n) => {
      const m = 5;
      for (const f of [1, -1])
        for (let i = 0; i < n; i++)
          for (let j = 0; j < m; j++) {
            const p = (r, t) => b.P(x + cos(t) * r * f, y + sin(t) * r, z + f * (0.22 - 0.2 * (r / R) ** 3)),
              t0 = (i / n) * 2 * PI,
              t1 = ((i + 1) / n) * 2 * PI,
              r0 = (R * j) / m,
              r1 = (R * (j + 1)) / m;
            b.ink(Math.floor((i + j * f) / 2) % 2 ? A : B, H.lamp);
            j ? b.quad(p(r0, t0), p(r1, t0), p(r1, t1), p(r0, t1)) : b.tri(p(0, 0), p(r1, t0), p(r1, t1));
          }
      b.ink(0xf4f1ea, H.flood).rod([x, y - R - 2.6, z], [x, y - R + 0.05, z], 0.11, 0.11, 7);
    };
    swirl(0, 5, 0.1, 1.75, 0xff4f97, 0xfff0f4, 20);
    swirl(-2.6, 3.9, 0, 1.2, 0x3ec7e0, 0xffffff, 16);
    swirl(2.5, 3.7, 0.2, 1.1, 0xffc42e, 0xff7a2e, 16);
  },
  // record leaning on a frame, with a bolt across it
  record(b) {
    const N = 36,
      R = [0, 0.35, 1.15, 1.7, 2.35, 3],
      K = [0xffb01f, 0xffb01f, 0x17141c, 0x221e2a, 0x17141c];
    for (let i = 0; i < N; i++)
      for (let j = 1; j < 6; j++) {
        const p = (r, t) => b.P(cos(t) * r, 3 + sin(t) * r, 0.2),
          t0 = (i / N) * 2 * PI,
          t1 = ((i + 1) / N) * 2 * PI,
          r0 = R[j - 1];
        b.ink(K[j - 1], j < 3 ? H.lamp : H.mirror);
        r0 ? b.quad(p(r0, t0), p(R[j], t0), p(R[j], t1), p(r0, t1)) : b.tri(p(0, 0), p(R[j], t0), p(R[j], t1));
      }
    b.ink(0x1b1822, H.flood).push().move(0, 3, 0).tilt(PI / 2).loft([[0.01, -0.1], [3, -0.1], [3, 0.2]], N).pop(); // prettier-ignore
    b.ink(0xc58bff, H.neon);
    hoop(b, 0, 3, 0.2, 3.12, 0.07, 32);
    b.ink(0xffd23a, H.led);
    board(b, [[1.5, 6.4], [-0.9, 2.9], [0.3, 2.9]], 0.5, 0.25); // prettier-ignore
    board(b, [[-1.5, -0.4], [0.9, 3.1], [-0.3, 3.1]], 0.5, 0.25); // prettier-ignore
  },
  // the moon with a glass of milk
  moon(b) {
    const N = 20,
      R = 2.5,
      p = (t, o) => (o ? [cos(t) * R, 2.6 + sin(t) * R] : [0.95 + cos(PI - (t - PI) * 0.86) * 1.95, 2.95 + sin(PI - (t - PI) * 0.86) * 1.95]); // prettier-ignore
    for (let i = 0; i < N; i++) {
      const t0 = 0.75 + (i / N) * 4.78,
        t1 = 0.75 + ((i + 1) / N) * 4.78,
        inner = (t) => {
          const u = (t - 0.75) / 4.78,
            q = 1.05 + u * 4.6;
          return [1.05 + cos(q) * 1.86, 3 + sin(q) * 1.86];
        },
        [A, B, C, D] = [p(t0, 1), p(t1, 1), inner(t1), inner(t0)];
      b.ink(0xffedb0, H.lamp).quad(b.P(...A, 0.35), b.P(...B, 0.35), b.P(...C, 0.35), b.P(...D, 0.35));
      b.quad(b.P(...B, -0.35), b.P(...A, -0.35), b.P(...D, -0.35), b.P(...C, -0.35));
      b.ink(0xf7d873, H.flood).quad(b.P(...A, -0.35), b.P(...B, -0.35), b.P(...B, 0.35), b.P(...A, 0.35));
      b.quad(b.P(...C, -0.35), b.P(...D, -0.35), b.P(...D, 0.35), b.P(...C, 0.35));
    }
    b.ink(0x3b1f66, H.flood);
    chain(b, [[-1.35, 3.2, 0.4], [-1.15, 3.02, 0.42], [-0.9, 3.06, 0.4]], 0.07, 0.07, 5); // prettier-ignore
    chain(b, [[-1.2, 1.9, 0.4], [-0.9, 1.75, 0.42], [-0.62, 1.86, 0.4]], 0.06, 0.06, 5); // prettier-ignore
    b.ink(0xcdb8ec, H.neon);
    hoop(b, 0, 2.6, 0, 2.62, 0.05, 28);
    // milk bottle hung on the tip
    b.ink(0xffffff, H.lamp).loft([[0.42, 0], [0.45, 0.1], [0.45, 0.95], [0.2, 1.3], [0.2, 1.6]], 12, 1.7, 2.3, 0.1); // prettier-ignore
    b.ink(0x6d3fb0, H.flood).loft([[0.24, 0], [0.24, 0.2], [0.01, 0.2]], 10, 1.7, 3.88, 0.1); // prettier-ignore
    b.ink(0xffd86a, H.led);
    for (const [x, y, s] of [[2.6, 5.2, 0.34], [3.3, 4.2, 0.2], [2.9, 1.3, 0.24]]) board(b, Array.from({ length: 10 }, (_, i) => [x + sin(i * 0.6283) * s * (i % 2 ? 0.45 : 1), y + cos(i * 0.6283) * s * (i % 2 ? 0.45 : 1)]).reverse(), 0, 0.12); // prettier-ignore
  },
  // three mangoes and a leaf
  mangoes(b) {
    for (const [x, y, z, s, t, c] of [
      [-1.5, 1.35, 0, 1.35, 0.5, 0xffb11e],
      [1.35, 1.25, 0.3, 1.25, -0.45, 0xff9c12],
      [0.05, 3, -0.1, 1.2, 0.2, 0xffc93a],
    ]) {
      b.ink(c, H.flood).push().move(x, y, z).tilt(0, t);
      ball(b, 0, 0, 0, s * 1.22, s * 0.92, s * 0.9, 14, 9);
      b.ink(0xe2551c, H.flood);
      ball(b, -s * 0.95, 0.12, 0, s * 0.34, s * 0.5, s * 0.5, 9, 5);
      b.pop();
    }
    b.ink(0x2f8a34, H.flood);
    for (const s of [-1, 1]) board(b, [[0, 3.9], [s * 0.7, 4.7], [s * 1.9, 5], [s * 1.2, 4.2]].slice()[s > 0 ? 'reverse' : 'slice'](), -0.05, 0.1); // prettier-ignore
    b.ink(0x5a3a1c, H.flood).rod([0, 3.8, 0], [0.1, 4.9, 0], 0.1, 0.07, 6);
  },
  // running shoe, toe to the left as you look at it
  shoe(b) {
    const X = [-3, -2.7, -2.1, -1.3, -0.5, 0.4, 1.2, 2, 2.6, 2.9], // toe to heel
      top = [0.75, 1.05, 1.2, 1.45, 1.95, 2.5, 2.75, 2.7, 2.85, 2.75],
      half = [0.35, 0.75, 0.98, 1.05, 0.98, 0.86, 0.8, 0.82, 0.78, 0.5],
      n = 9,
      sec = (i, t) => {
        const a = t * PI,
          w = half[i] * Math.abs(cos(a)) ** 0.55 * Math.sign(cos(a));
        return b.P(X[i], 0.55 + (top[i] - 0.55) * sin(a) ** (i > 4 ? 0.75 : 0.6), w);
      };
    for (let i = 0; i + 1 < X.length; i++)
      for (let j = 0; j < n; j++) {
        b.ink(i < 2 || i > 7 ? 0xf4f2ec : j > 2 && j < 6 && i < 5 ? 0x2b2f38 : 0xff5a26, H.flood);
        b.quad(sec(i, j / n), sec(i + 1, j / n), sec(i + 1, (j + 1) / n), sec(i, (j + 1) / n));
      }
    // sole in two layers
    for (const [y0, y1, s, c] of [
      [0, 0.22, 1.1, 0x38f5c8],
      [0.22, 0.62, 1.14, 0xffffff],
    ])
      // prettier-ignore
      for (const z of [-1, 1])
        for (let i = 0; i + 1 < X.length; i++) {
          const q = [b.P(X[i] * 1.03, y0, z * half[i] * s), b.P(X[i + 1] * 1.03, y0, z * half[i + 1] * s), b.P(X[i + 1] * 1.03, y1, z * half[i + 1] * s), b.P(X[i] * 1.03, y1, z * half[i] * s)]; // prettier-ignore
          b.ink(c, H.flood).quad(...(z > 0 ? q : q.reverse()));
        }
    b.ink(0xffffff, H.flood);
    for (let i = 0; i < 5; i++) b.push().move(-1.15 + i * 0.36, 1.62 + i * 0.27, 0).tilt(0, 0.62).box(0, 0, 0, 0.13, 0.1, 1.1 - i * 0.05).pop(); // prettier-ignore
    b.ink(0x38f5c8, H.led);
    for (const z of [-1, 1]) chain(b, [[1.9, 1.75, z * 0.93], [0.9, 1.1, z * 1.02], [0.75, 1.5, z * 0.99], [-0.6, 0.95, z * 1.08]], 0.07, 0.07, 4); // prettier-ignore
  },
  // hugging a corner of the wall
  octopus(b) {
    b.ink(0xe2231a, H.flood);
    ball(b, 0, 1.9, 0.2, 1.85, 2.05, 1.6, 14, 9);
    ball(b, 0, 0.55, 0.5, 1.5, 1.05, 1.35, 14, 7);
    for (let i = 0; i < 8; i++) {
      const s = i < 4 ? -1 : 1,
        j = i % 4,
        u = 0.55 + j * 0.42,
        P = Array.from({ length: 7 }, (_, m) => [s * (u + m * (0.28 + j * 0.16)), 0.3 - m * (0.62 - j * 0.16) + (m > 4 ? (m - 4) * 0.55 : 0), 0.95 + sin(m * 1.1 + j) * 0.42]); // prettier-ignore
      b.ink(0xe2231a, H.flood);
      chain(b, P, 0.4, 0.12, 5);
      b.ink(0xffd8c4, H.flood);
      for (let m = 1; m < 6; m += 2) ball(b, P[m][0], P[m][1] - 0.05, P[m][2] + 0.34 - m * 0.04, 0.14, 0.14, 0.08, 5, 3);
    }
    for (const s of [-1, 1]) {
      b.ink(0xffffff, H.lamp);
      ball(b, s * 0.68, 1.75, 1.55, 0.5, 0.56, 0.3, 12, 6);
      b.ink(0x101114, H.glass);
      ball(b, s * 0.6, 1.7, 1.8, 0.24, 0.3, 0.12, 9, 5);
    }
    b.ink(0xffc42e, H.flood).rod([0, 0.85, 1.7], [0, 0.75, 2.15], 0.34, 0.42, 10);
    // rolled headband
    b.ink(0xf6f2ea, H.flood);
    const T = Array.from({ length: 15 }, (_, i) => [cos((i / 14) * 2 * PI) * 1.72, 2.85 + sin(i * 0.9) * 0.05, 0.2 + sin((i / 14) * 2 * PI) * 1.5]); // prettier-ignore
    chain(b, T, 0.2, 0.2, 6);
    b.ink(0x2454b8, H.flood);
    ball(b, 0.9, 2.95, 1.55, 0.3, 0.24, 0.2, 7, 4);
  },
};
export const GIANTS = Object.keys(SHAPES);
