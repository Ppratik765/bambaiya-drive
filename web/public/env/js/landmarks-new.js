// Towers, bridges, stadium and station, modelled by hand in metres at their surveyed positions (east, north, bearing from the footprint).
import { Build, M, square, redent, thaiRoof, temple, chedi, prang, spire } from './build.js';
const PI = Math.PI,
  hash = (a, b = 0, c = 0) => {
    const s = Math.sin(a * 127.1 + b * 311.7 + c * 74.7) * 43758.5453;
    return s - Math.floor(s);
  };
const L = [];
const mark = (name, x, y, f) => L.push({ name, x, y, f });

mark('MahaNakhon', -255, -2330, (b) => {
  b.at(-256, -2331, 0.349);
  const n = 9,
    s = 39 / n,
    fl = 39,
    h = 314 / fl;
  const at = (i, j, f) => {
    if (i < 0 || j < 0 || i >= n || j >= n || f < 0 || f >= fl) return 0;
    const e = Math.min(i, j, n - 1 - i, n - 1 - j);
    if (e > 2) return 1;
    const x = i - 4,
      z = j - 4,
      a = (Math.atan2(z, x) / (2 * PI) + 1) % 1;
    let d = 0;
    for (const o of [0, 0.5]) {
      const c = (o + (f / fl) * 0.92 + 0.04) % 1;
      let q = Math.abs(a - c);
      q = Math.min(q, 1 - q);
      const w = 0.085 + 0.05 * Math.sin(f * 0.35);
      if (q < w) d = Math.max(d, (1 - q / w) * 3.3 * (0.55 + 0.75 * hash(i, j, f >> 0)));
    }
    if (f > fl - 4) d += (f - (fl - 4)) * 0.55 * hash(i, j, 3);
    return e < Math.floor(d) ? 0 : 1;
  };
  const m = (n * s) / 2;
  for (let f = 0; f < fl; f++)
    for (let i = 0; i < n; i++)
      for (let j = 0; j < n; j++) {
        if (!at(i, j, f)) continue;
        const x = -m + i * s + s / 2,
          z = -m + j * s + s / 2,
          y = f * h;
        const fc = (d, A) => {
          b.ink(0x50606a, M.glass);
          const c = (p, q) =>
              d === 0
                ? [x + s / 2, y + q * h, z - (p * s) / 2]
                : d === 1
                  ? [x - s / 2, y + q * h, z + (p * s) / 2]
                  : d === 2
                    ? [x + (p * s) / 2, y + q * h, z + s / 2]
                    : [x - (p * s) / 2, y + q * h, z - s / 2],
            w = (p) => (d < 2 ? z * (d ? 1 : -1) + (p * s) / 2 : x * (d === 2 ? 1 : -1) + (p * s) / 2);
          b.quad(b.P(...c(-1, 0)), b.P(...c(1, 0)), b.P(...c(1, 1)), b.P(...c(-1, 1)), null, [
            [w(-1), y],
            [w(1), y],
            [w(1), y + h],
            [w(-1), y + h],
          ]);
        };
        if (!at(i + 1, j, f)) fc(0);
        if (!at(i - 1, j, f)) fc(1);
        if (!at(i, j + 1, f)) fc(2);
        if (!at(i, j - 1, f)) fc(3);
        if (!at(i, j, f + 1)) {
          b.ink(0xb9bcbc, M.stone).quad(
            b.P(x - s / 2, y + h, z + s / 2),
            b.P(x + s / 2, y + h, z + s / 2),
            b.P(x + s / 2, y + h, z - s / 2),
            b.P(x - s / 2, y + h, z - s / 2),
          );
        }
        if (f && !at(i, j, f - 1)) {
          b.ink(0x9a9d9d, M.stone).quad(
            b.P(x - s / 2, y, z - s / 2),
            b.P(x + s / 2, y, z - s / 2),
            b.P(x + s / 2, y, z + s / 2),
            b.P(x - s / 2, y, z + s / 2),
          );
        }
      }
  b.ink(0x8d9698, M.glass).box(8, 0, -30, 62, 22, 24);
  b.ink(0xaab0b0, M.stone).box(8, 22, -30, 63, 1, 25);
});
mark('Baiyoke Tower II', 1041, 1112, (b) => {
  b.at(1041, 1112.4, 1.344);
  const c = 0xc9a77a,
    d = 0xb98f5e;
  b.ink(0xcdb794, M.rooms).box(0, 0, 0, 84, 30, 48);
  b.ink(c, M.rooms).box(-4, 30, 0, 64, 112, 38).box(-4, 142, 0, 52, 16, 34);
  b.ink(d, M.rooms).box(-2, 158, 0, 34, 72, 32).box(-2, 158, 0, 28, 74, 37).box(-2, 230, 0, 29, 22, 29);
  b.ink(0xd9b16a, M.glass).loft(
    [
      [15.5, 252],
      [15.5, 268],
      [17.5, 270],
      [17.5, 276],
      [15, 277],
      [15, 286],
      [12, 287],
      [12, 296],
      [8, 297],
      [8, 304],
    ],
    32,
    -2,
    0,
    0,
  );
  b.ink(0xc9cbcb, M.metal).loft(
    [
      [1.3, 304],
      [0.9, 316],
      [0.4, 316],
      [0.15, 330],
    ],
    8,
    -2,
    0,
    0,
  );
  b.ink(0xe0c489, M.gold).loft(
    [
      [17.7, 271.4],
      [17.7, 273],
    ],
    32,
    -2,
    0,
    0,
  );
});
mark('State Tower', -1465, -2569, (b) => {
  b.at(-1460.4, -2552.6, 1.25);
  const c = 0xe0d3b8;
  b.ink(0xd9cbb0, M.rooms).box(0, 0, 0, 122, 34, 82);
  b.ink(c, M.rooms).box(-26, 34, 14, 26, 176, 54).box(4, 34, -22, 62, 176, 26);
  b.ink(c, M.rooms).loft(
    [
      [17, 34],
      [17, 216],
      [15, 218],
      [15, 224],
    ],
    24,
    -22,
    0,
    -18,
  );
  b.ink(0xe8dfcb, M.white).loft(
    [
      [17.6, 210],
      [17.6, 211.4],
    ],
    24,
    -22,
    0,
    -18,
  );
  for (let i = 0; i < 10; i++) {
    const a = (i / 10) * 2 * PI;
    b.loft(
      [
        [0.7, 224],
        [0.6, 232],
      ],
      8,
      -22 + Math.cos(a) * 11,
      0,
      -18 + Math.sin(a) * 11,
    );
  }
  b.loft(
    [
      [12.6, 232],
      [12.6, 233.6],
    ],
    28,
    -22,
    0,
    -18,
  );
  const P = [];
  for (let i = 0; i <= 9; i++) {
    const t = ((i / 9) * PI) / 2;
    P.push([11.6 * Math.cos(t) + 0.02, 233.6 + 10 * Math.sin(t)]);
  }
  b.ink(0xe0a52c, M.gold)
    .loft(P, 30, -22, 0, -18)
    .loft(
      [
        [0.8, 243.4],
        [0.6, 245],
        [0.02, 248],
      ],
      8,
      -22,
      0,
      -18,
    );
  for (const [x, z] of [
    [-26, 30],
    [24, -22],
  ]) {
    b.ink(c, M.white).box(x, 210, z, 18, 9, 18, 0.7);
  }
});
mark('Robot Building', -357, -2668, (b) => {
  b.at(-359, -2666.6, 0.29);
  const g = 0xb9bcc0;
  b.ink(g, M.rooms).box(0, 0, 0, 42, 26, 30).box(0, 26, 0, 36, 22, 27).box(0, 48, 0, 30, 18, 24).box(0, 66, 0, 22, 13, 19);
  b.ink(0x8f949a, M.metal);
  for (const [y, l, w] of [
    [14, 42, 30],
    [36, 36, 27],
    [57, 30, 24],
  ])
    for (const s of [1, -1])
      for (const q of [1, -1]) b.rod([q * l * 0.36, y, (s * w) / 2 - s * 0.2], [q * l * 0.36, y, s * (w / 2 + 0.7)], 2, 2, 14);
  for (const s of [1, -1]) {
    b.ink(0x20262b, M.glass);
    b.rod([11, 73, s * 4.6 - 0], [11.5, 73, s * 4.6], 3, 3, 20);
    b.ink(0xdfe3e6, M.metal)
      .rod([10.9, 73, s * 4.6], [11.2, 73, s * 4.6], 3.5, 3.5, 20)
      .rod([4, 79, s * 5], [4, 90, s * 5], 0.35, 0.12, 6);
  }
});
mark('Elephant Building', 4011, 8970, (b) => {
  b.at(4010.9, 8970, 0.038);
  const w = 0xe2dccb,
    e = 0x6b6f73;
  b.ink(w, M.rooms).box(-66, 0, 0, 34, 74, 26).box(-12, 0, 0, 34, 74, 26).box(62, 0, 0, 32, 74, 26);
  b.ink(0xd8d2c0, M.rooms).box(-2, 74, 0, 162, 28, 26);
  b.ink(0xcfc7b2, M.white).box(-2, 102, 0, 164, 1.4, 28);
  b.ink(0xe0b84a, M.plain).box(-88, 30, 0, 8, 72, 14).box(-66, 20, 14, 5, 40, 3);
  for (const s of [1, -1]) {
    b.ink(e, M.glass).rod([-62, 88, s * 13], [-62, 88, s * 13.8], 6, 6, 24);
    b.ink(0xb0483a, M.rooms).box(-36, 62, s * 14, 20, 38, 2.6);
  }
  b.ink(0xe2dccb, M.white).box(84, 60, 0, 5, 40, 8);
});

mark('Rajamangala Stadium', 9845, 1264, (b) => {
  b.at(9840, 1264, 1.38);
  const N = 72,
    R = (a, u, v) => [Math.cos(a) * u, Math.sin(a) * v],
    H = (a) => 15 + 27 * Math.pow(Math.abs(Math.sin(a)), 1.7);
  for (let i = 0; i < N; i++) {
    const a = (i / N) * 2 * PI,
      c = ((i + 1) / N) * 2 * PI;
    const S = [
        [62 + 30, 44 + 10, 1.5],
        [62 + 44, 44 + 26, 8],
      ],
      o = (q) => [62 + 66, 44 + 58, H(q)];
    const p = (q, k) => {
      const s = k < 2 ? S[k] : o(q),
        r = R(q, s[0], s[1]);
      return b.P(r[0], k === 2 ? s[2] : s[2], r[1]);
    };
    b.ink(i % 6 < 3 ? 0xb5543a : 0xc9a23e, M.plain);
    b.quad(p(a, 1), p(c, 1), p(c, 0), p(a, 0));
    b.ink(i % 4 < 2 ? 0x8c4a3c : 0xb9b3a6);
    b.quad(p(a, 2), p(c, 2), p(c, 1), p(a, 1));
    b.ink(0xc9c4b8, M.stone);
    const g = (q, y) => {
      const s = o(q),
        r = R(q, s[0] + 3, s[1] + 3);
      return b.P(r[0], y, r[1]);
    };
    b.quad(g(c, 0), g(a, 0), g(a, H(a)), g(c, H(c)));
    b.quad(g(a, H(a)), p(a, 2), p(c, 2), g(c, H(c)));
  }
  b.ink(0xa8442f);
  b.push().size(1, 1, 0.62);
  b.loft(
    [
      [92, 1.2],
      [60, 1.25],
    ],
    64,
  );
  b.pop();
  b.ink(0x4b7a2c).box(0, 0.6, 0, 106, 0.8, 68);
});
mark('Krung Thep Aphiwat Station', 1160, 6570, (b) => {
  b.at(1160.3, 6569.9, 1.2);
  b.ink(0xd8d6d0, M.rooms).box(0, 0, 0, 540, 16, 170);
  b.ink(0xc9c7c1, M.stone).box(0, 16, 0, 560, 1.6, 190);
  const n = 22;
  for (let k = 0; k < n; k++) {
    const a = (k / n - 0.5) * 2,
      c = ((k + 1) / n - 0.5) * 2,
      y = (q) => 19 + 18 * Math.cos(q * 1.35);
    b.ink(k === 5 || k === 16 ? 0xa3262a : 0xdfe0dd, M.metal);
    b.quad(b.P(-265, y(c), c * 88), b.P(-265, y(a), a * 88), b.P(265, y(a), a * 88), b.P(265, y(c), c * 88));
  }
  b.ink(0x9fb0b8, M.glass);
  for (const s of [1, -1]) {
    const q = [];
    for (let k = 0; k < n; k++) {
      const a = (k / n - 0.5) * 2,
        c = ((k + 1) / n - 0.5) * 2,
        y = (t) => 19 + 18 * Math.cos(t * 1.35),
        A = b.P(s * 262, 17, a * 88),
        B = b.P(s * 262, 17, c * 88),
        C = b.P(s * 262, y(c), c * 88),
        D = b.P(s * 262, y(a), a * 88),
        U = [
          [a * 88, 17],
          [c * 88, 17],
          [c * 88, y(c)],
          [a * 88, y(a)],
        ];
      s < 0 ? b.quad(A, B, C, D, null, U) : b.quad(B, A, D, C, null, [U[1], U[0], U[3], U[2]]);
    }
  }
});

// ---- cable-stayed bridges: a frame whose x axis runs along the deck ----
const along = (b, x0, y0, x1, y1) => b.at((x0 + x1) / 2, (y0 + y1) / 2, Math.atan2(y1 - y0, x1 - x0));
mark('Rama VIII Bridge', -3764, 2741, (b) => {
  along(b, -3764, 2743, -3518, 2615);
  const len = 277,
    p = -len / 2 - 4,
    D = 14,
    H = 160;
  b.ink(0xded6c2, M.stone);
  for (const s of [1, -1]) {
    b.rod([p, 0, s * 17], [p, 16, s * 17], 4.2, 3.6, 10).rod([p, 16, s * 17], [p, 96, s * 3.2], 3.4, 2.6, 10);
  }
  b.rod([p, 92, 0], [p, H - 10, 0], 4.4, 3, 14);
  b.ink(0xd9a02f, M.gold).loft(
    [
      [3.4, H - 14],
      [4.2, H - 11],
      [3, H - 4],
      [1.2, H],
      [0.05, H + 7],
    ],
    12,
    p,
    0,
    0,
  );
  b.ink(0xe2b63c, M.lamp);
  for (let i = 0; i < 28; i++) {
    const t = i / 27,
      x = p + 34 + t * (len + 6 - 34) * 0.98,
      y = 100 + t * 46;
    for (const s of [1, -1]) b.rod([p, y, s * 0.8], [x, D + 1, s * 12.5], 0.2, 0.2, 4);
  }
  for (let i = 0; i < 21; i++) {
    const t = i / 20;
    b.rod([p, 100 + t * 46, 0], [p - 46 - t * 82, 4, 0], 0.2, 0.2, 4);
  }
  b.ink(0xcfc8b8, M.stone).box(0, D - 2.6, 0, len + 10, 2.2, 26);
});
const hbridge = (b, x0, y0, x1, y1, H, D, wd, main) => {
  along(b, x0, y0, x1, y1);
  const len = Math.hypot(x1 - x0, y1 - y0),
    sd = len * 0.42;
  for (const g of [1, -1]) {
    const p = (g * len) / 2;
    b.ink(0xd9d2c0, M.stone);
    for (const s of [1, -1]) {
      b.rod([p, 0, s * wd * 0.42], [p, D, s * wd * 0.78], 3.6, 3.2, 10).rod(
        [p, D, s * wd * 0.78],
        [p, H * 0.66, s * 3.4],
        3.0,
        2.4,
        10,
      );
    }
    b.box(p, D - 6, 0, 5, 4, wd * 1.5);
    b.box(p, H * 0.64, 0, 5.4, H * 0.3, 8.4, 0.8);
    b.ink(0xd9a02f, M.gold).loft(
      [
        [4.4, 0],
        [4.8, 2],
        [3, 5],
        [1.4, 10],
        [0.05, H * 0.12],
      ],
      10,
      p,
      H * 0.94,
      0,
    );
    b.ink(main, M.lamp);
    for (let i = 0; i < 17; i++) {
      const t = (i + 1) / 17,
        y = H * (0.68 + 0.24 * t);
      for (const s of [1, -1]) {
        b.rod([p, y, s * 2.4], [p - g * t * len * 0.485, D + 1, s * wd * 0.5], 0.19, 0.19, 4).rod(
          [p, y, s * 2.4],
          [p + g * t * sd, D * (1 - t * 0.35) + 1, s * wd * 0.5],
          0.19,
          0.19,
          4,
        );
      }
    }
  }
};
mark('Bhumibol Bridge', 895, -8345, (b) => {
  hbridge(b, 894, -8188, 884, -8496, 164, 31.5, 34, 0xe9c65a);
  hbridge(b, 954, -9106, 1048, -9452, 173, 52, 34, 0xe9c65a);
});
mark('Rama IX Bridge', -1370, -6885, (b) => {
  const old = (x0, y0, x1, y1, H, c, cc, two) => {
    along(b, x0, y0, x1, y1);
    const len = Math.hypot(x1 - x0, y1 - y0);
    for (const g of [1, -1]) {
      const p = (g * len) / 2;
      b.ink(c, M.stone);
      if (two)
        for (const s of [1, -1]) {
          b.box(p, 0, s * 19, 4.6, H, 4, 0.8);
          b.ink(0xd9a02f, M.gold).box(p, H, s * 19, 4, 7, 3.4, 0.1);
          b.ink(c, M.stone);
        }
      else {
        b.box(p, 0, 0, 5, H, 4.2, 0.75);
      }
      b.ink(cc, M.lamp);
      for (let i = 0; i < 17; i++) {
        const t = (i + 1) / 17,
          y = H * (0.52 + 0.46 * t);
        for (const s of two ? [-17, 17] : [0]) {
          b.rod([p, y, s * 1.08], [p - g * t * len * 0.485, 42.6, s], 0.17, 0.17, 4).rod(
            [p, y, s * 1.08],
            [p + g * t * len * 0.42, 41 - t * 9, s],
            0.17,
            0.17,
            4,
          );
        }
      }
    }
  };
  old(-1226, -6697, -1512, -7074, 124, 0xd4cbb8, 0xd8c9a4, false);
  old(-1177, -6707, -1470, -7097, 128, 0xe2dccd, 0xe9c65a, true);
});
mark('Kanchanaphisek Bridge', 922, -12294, (b) => hbridge(b, 1106, -12204, 736, -12377, 187, 20, 38, 0xd8d4c8));
export const modern = L;
