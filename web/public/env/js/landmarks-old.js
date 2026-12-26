// Temples, palaces and monuments, modelled by hand in metres at their surveyed positions (east, north, bearing from the footprint).
import { Build, M, square, redent, thaiRoof, temple, chedi, prang, spire } from './build.js';
const PI = Math.PI,
  hash = (a, b = 0, c = 0) => {
    const s = Math.sin(a * 127.1 + b * 311.7 + c * 74.7) * 43758.5453;
    return s - Math.floor(s);
  };
const L = [];
const mark = (name, x, y, f) => L.push({ name, x, y, f });

mark('Wat Arun', -4519, -122, (b) => {
  b.at(-4519.2, -122.1, 0.311);
  const C = 0xd3ccba,
    mo = M.mosaic;
  b.ink(0xcfc8b6, M.stone).box(0, 0, 0, 62, 1.6, 62).box(0, 1.6, 0, 44, 2.2, 44);
  b.ink(C, mo).loft(
    [
      [17, 3.8],
      [17, 8],
      [16.4, 8.2],
      [16.4, 9.4],
      [14.4, 9.6],
      [14.4, 14.5],
      [13.8, 14.7],
      [13.8, 16],
      [12, 16.2],
      [12, 21.5],
      [11.4, 21.8],
      [11.4, 23.2],
      [9.8, 23.4],
      [9.8, 28],
      [10.3, 28.6],
      [9.2, 29.6],
    ],
    redent(3, 0.09),
  );
  b.push().move(0, 29, 0);
  b.ink(C, mo).loft(
    [
      [8.6, 0],
      [8.2, 2.4],
      [7.2, 2.7],
      [7.4, 5.4],
      [6.3, 5.8],
      [6.3, 14],
      [7, 14.6],
      [6.4, 16.4],
    ],
    redent(3, 0.1),
  );
  const Q = [];
  for (let i = 0; i <= 9; i++) {
    const t = i / 9,
      w = 5.6 * Math.pow(Math.max(0, 1 - Math.pow(t, 2.4)), 0.6) + 0.5;
    Q.push([w, 16.4 + 27 * t]);
    if (i < 9) Q.push([w * 0.91, 16.4 + 27 * (t + 0.6 / 9)]);
  }
  b.loft(Q, redent(3, 0.1));
  b.ink(0xd9a02f, M.gold).loft(
    [
      [0.7, 43.4],
      [0.35, 45],
      [0.5, 45.6],
      [0.05, 53],
    ],
    8,
  );
  for (let k = 0; k < 4; k++) {
    const x = Math.cos((k * PI) / 2),
      z = Math.sin((k * PI) / 2);
    b.rod([0, 45, 0], [x * 1.3, 47, z * 1.3], 0.16, 0.12, 4).rod([x * 1.3, 47, z * 1.3], [x * 0.9, 49.6, z * 0.9], 0.12, 0.02, 4);
  }
  b.pop();
  for (let k = 0; k < 4; k++) {
    b.push().turn((k * PI) / 2);
    b.ink(0xbdb5a2, M.stone);
    for (let i = 0; i < 26; i++) b.box(17 + (26 - i) * 0.3 - 1, 3.8 + i * 0.72, 0, 0.36, 0.74, 3.4);
    b.ink(C, mo).box(13.2, 3.8, 2.2, 13, 0.5, 0.5);
    b.push().move(7.4, 38, 0);
    prang(b, 2.1, 13, { c: C, tiers: 4 });
    b.pop();
    b.push().move(21.5, 3.8, 21.5);
    prang(b, 4.6, 27, { c: C });
    b.pop();
    b.push().move(22, 3.8, 0).size(1);
    b.ink(C, mo).loft(
      [
        [4, 0],
        [4, 2.4],
        [3.4, 2.6],
        [3.2, 7],
        [3.9, 7.4],
      ],
      redent(2),
    );
    spire(b, 3.4, 7.4, 10, 5, C, mo);
    b.pop();
    b.pop();
  }
});

const PR = [
  [-4075.8, 810.6, 0xd9d4c8],
  [-4072.9, 791.1, 0xc9c2d6],
  [-4071.9, 773.1, 0xc89aa0],
  [-4068.6, 754, 0x86a77c],
  [-4064.6, 737.1, 0x8a94ad],
  [-4061.8, 719.1, 0xb9594a],
  [-4058.4, 705.1, 0xc9a34c],
  [-4055.5, 686.7, 0x8f8f8f],
];
mark('Wat Phra Kaew', -4125, 735, (b) => {
  const F = 0xd2701f,
    G = 0x1f6b3c,
    Bl = 0x24408a;
  b.at(-4124.1, 707.8, 0.058);
  temple(b, 56, 25, 33, { segs: 4, field: Bl, rim: F, step: 0.1 });
  b.ink(0xd8a637, M.gold).box(0, 1, 0, 45.2, 10.8, 15.9);
  b.at(-4158.9, 756.4, -0.04);
  chedi(b, 8.4, 41, { base: 0xd9a02f });
  b.at(-4137.7, 756.3, 0.055);
  b.ink(0xe6dfd0, M.white).loft(
    [
      [7.6, 0],
      [7.6, 2],
      [6.8, 2.2],
      [6.8, 4],
    ],
    redent(2),
  );
  b.ink(0xc9932b, M.gold).box(0, 4, 0, 9, 9, 9);
  for (let i = 0; i < 5; i++)
    for (let k = 0; k < 4; k++) {
      b.push().turn((k * PI) / 2);
      b.box(-5.6 + i * 2.8, 4, 5.7, 0.55, 8.6, 0.55);
      b.pop();
    }
  b.ink(G, M.tile);
  spire(b, 7, 13, 25, 7, 0x3f7d46, M.tile);
  spire(b, 2.1, 28, 14, 4);
  b.at(-4111.2, 759.3, 0.052);
  b.ink(0xe6dfd0, M.white).box(0, 0, 0, 32, 2.4, 32);
  b.ink(0x4a6e8e, M.mosaic).box(0, 2.4, 0, 24, 9.6, 12).box(0, 2.4, 0, 12, 9.6, 24);
  for (let k = 0; k < 2; k++) {
    b.push().turn((k * PI) / 2);
    thaiRoof(b, 31, 13.5, 12, 8.5, { segs: 4, field: F, rim: G, step: 0.12 });
    b.pop();
  }
  b.push().move(0, 18, 0);
  prang(b, 3.6, 21, { c: 0x4f7f5c, tiers: 6 });
  b.pop();
  for (const s of [1, -1]) {
    b.push().move(-15.4 + 0, 2.4, s * 13);
    chedi(b, 2.4, 14);
    b.pop();
  }
  b.at(-4137.1, 795.5, 0.08);
  temple(b, 19, 12, 20, { segs: 3, field: 0x5d7fae, rim: F });
  b.push().move(0, 14, 0);
  spire(b, 2.2, 0, 14, 5, 0xcab98f, M.mosaic);
  b.pop();
  b.at(-4106.3, 801, 0.1);
  temple(b, 32, 17, 19, { segs: 3, field: F, rim: G });
  for (const [x, y, c] of PR) {
    b.at(x, y, 0.12);
    prang(b, 4.2, 26, { c, sec: redent(2, 0.14), tiers: 6 });
  }
});

mark('Grand Palace', -4267, 580, (b) => {
  const F = 0xd2701f,
    G = 0x1f6b3c;
  b.at(-4266.8, 581, 0.067);
  const w = 0xeae3d2;
  b.ink(w, M.rooms).box(0, 0, 0, 87, 17, 15).box(0, 0, 3, 16, 18.5, 24).box(-36, 0, 3, 14, 18, 24).box(36, 0, 3, 14, 18, 24);
  b.ink(0xd8cfb9, M.white).box(0, 17, 0, 88, 0.9, 16).box(0, 5.4, 0, 87.6, 0.6, 15.8);
  for (const x of [-36, 0, 36]) {
    const h = x ? 1 : 1.25;
    for (let k = 0; k < 2; k++) {
      b.push()
        .move(x, 0, 2)
        .turn((k * PI) / 2);
      thaiRoof(b, x ? 22 : 26, x ? 10 : 12, 19.4, 7 * h, { segs: 3, field: F, rim: G });
      b.pop();
    }
    b.push().move(x, 24, 2);
    spire(b, 3.2 * h, 0, 21 * h, 7);
    b.pop();
  }
  b.ink(w, M.white);
  for (let i = 0; i < 11; i++) b.box(-40 + i * 8, 0, 8.6, 1, 17, 1.6);
  b.at(-4350, 593.6, 0.068);
  b.ink(0xf0ebde, M.white)
    .box(0, 0, 0, 34, 2.6, 20)
    .box(0, 0, 0, 20, 2.6, 34)
    .box(0, 2.6, 0, 30, 9.4, 10)
    .box(0, 2.6, 0, 10, 9.4, 30);
  for (let k = 0; k < 2; k++) {
    b.push().turn((k * PI) / 2);
    thaiRoof(b, 36, 12.5, 12.4, 8.6, { segs: 4, field: 0x9c3b1b, rim: G, step: 0.12 });
    b.pop();
  }
  b.push().move(0, 18, 0);
  spire(b, 4.4, 0, 24, 8);
  b.pop();
  b.at(-4292.4, 558, 0.066);
  temple(b, 33, 14, 17, { field: F, rim: G });
  b.at(-4239.4, 561.6, 0.066);
  temple(b, 33, 14, 17, { field: F, rim: G });
  b.at(-4266, 563, 0.067);
  temple(b, 22, 16, 16, { field: F, rim: G });
});

mark('Wat Pho', -4048, 195, (b) => {
  const F = 0xc96a22,
    G = 0x1f6b3c;
  b.at(-4047.5, 195.7, 0.292);
  temple(b, 46, 28, 27, { segs: 4, field: F, rim: G, step: 0.1 });
  b.at(-4219.8, 190.1, 0.385);
  temple(b, 64, 25, 24, { segs: 3, field: F, rim: G, step: 0.08 });
  for (const [x, y, c] of [
    [-4134.7, 141.5, 0xc9b27a],
    [-4141.9, 161.1, 0x4d7f59],
    [-4148.6, 180.5, 0xcfc9b8],
    [-4162.3, 154.8, 0x3f5f95],
  ]) {
    b.at(x, y, 0.343);
    b.ink(0xe7e1d2, M.white).loft(
      [
        [7.8, 0],
        [7.8, 2.4],
      ],
      square,
    );
    chedi(b, 7, 42, { c, m: M.mosaic, sec: redent(3, 0.1) });
  }
  b.at(-3994.9, 211.8, 0.286);
  temple(b, 35, 12, 17, { field: F, rim: G });
  b.at(-4034.6, 153.8, 1.86);
  temple(b, 35, 12, 16, { field: F, rim: G });
  b.at(-4101, 179, 1.86);
  temple(b, 35, 12, 16, { field: F, rim: G });
  b.at(-4061, 237, 1.86);
  temple(b, 35, 12, 16, { field: F, rim: G });
  const q = [
    [47, 34],
    [-47, 34],
    [47, -34],
    [-47, -34],
  ];
  b.at(-4048, 195.7, 0.292);
  for (const [x, z] of q) {
    b.push().move(x, 0, z);
    prang(b, 3, 14, { c: 0xd8d3c6, tiers: 5 });
    b.pop();
  }
  for (let i = 0; i < 22; i++)
    for (const s of [1, -1]) {
      b.push().move(-46 + i * 4.4, 0, s * 41);
      chedi(b, 1.35, 7.5, { c: 0xdcd6c6, m: M.mosaic });
      b.pop();
    }
});

mark('Golden Mount', -2602, 1013, (b) => {
  b.at(-2602.8, 1013.8, 0.067);
  const P = [];
  for (let i = 0; i <= 10; i++) {
    const t = i / 10;
    P.push([27 * (1 - t * 0.46) + 1.4 * Math.sin(t * 19), 44 * Math.pow(t, 0.92)]);
  }
  b.ink(0x394a1e, M.leaf);
  b.push().size(1.08, 1, 0.88).loft(P, 30).pop();
  b.ink(0xe8e2d2, M.white);
  for (let i = 0; i < 150; i++) {
    const t = i / 150,
      a = -t * PI * 4.4 + 1,
      r = 27 * (1 - t * 0.46) + 1.0,
      u = r * 1.08,
      v = r * 0.9;
    b.push()
      .turn(a)
      .move(0, 44 * Math.pow(t, 0.92) - 1.2, 0);
    b.box((u + v) / 2, 0, 0, 1.7, 2.5, 2.4);
    b.pop();
  }
  b.push().move(0, 43, 0);
  b.ink(0xefeade, M.white)
    .box(0, 0, 0, 25, 1.4, 25)
    .box(0, 1.4, 0, 20, 7, 20)
    .box(0, 8.4, 0, 21.4, 0.9, 21.4)
    .box(0, 9.3, 0, 14, 1.4, 14);
  b.ink(0x4e3a22).box(0, 2, 10.05, 2, 4, 0.1);
  for (let k = 0; k < 4; k++) {
    b.push().turn((k * PI) / 2);
    b.ink(0x5a4a34);
    for (let i = 0; i < 5; i++) b.box(-7.6 + i * 3.8, 3, 10.04, 1.6, 3.6, 0.1);
    b.ink(0xd9a02f, M.gold);
    b.push().move(8.4, 9.3, 8.4);
    chedi(b, 1.1, 6);
    b.pop();
    b.pop();
  }
  b.push().move(0, 10.7, 0);
  chedi(b, 5.6, 24, { base: 0xd9a02f });
  b.pop();
  b.pop();
});

mark('Loha Prasat', -2872, 1121, (b) => {
  b.at(-2872.1, 1120.6, 1.313 - PI / 2);
  const w = 0xe9e4d6;
  for (const [s, h, y, n] of [
    [38, 8, 0, 24],
    [27, 8, 8, 12],
    [15, 8, 16, 1],
  ]) {
    b.ink(w, M.rooms).box(0, y, 0, s, h - 0.8, s);
    b.ink(0xd6cfbd, M.white).box(0, y + h - 0.8, 0, s + 1.6, 0.8, s + 1.6);
  }
  const sp = (x, y, z, r, h) => {
    b.push().move(x, y, z);
    b.ink(w, M.white).box(0, 0, 0, r * 1.9, 1.8, r * 1.9);
    b.ink(0xb98a3a, M.gold);
    spire(b, r * 1.15, 1.8, h, 6, 0xc79a45, M.gold);
    b.pop();
  };
  for (let i = 0; i < 7; i++)
    for (let j = 0; j < 7; j++) if (i === 0 || j === 0 || i === 6 || j === 6) sp(-16.8 + i * 5.6, 8, -16.8 + j * 5.6, 1.55, 7.4);
  for (let i = 0; i < 4; i++)
    for (let j = 0; j < 4; j++)
      if (i === 0 || j === 0 || i === 3 || j === 3) sp(-11.2 + i * 7.47, 16, -11.2 + j * 7.47, 1.7, 8.4);
  sp(0, 24, 0, 3.6, 13);
});

mark('Wat Suthat', -3214, 660, (b) => {
  b.at(-3218.9, 615.8, -0.095);
  temple(b, 72, 21, 26, { segs: 4, field: 0xc26322, rim: 0x2a6a3a, step: 0.08 });
  b.at(-3209, 700.1, -0.116);
  b.ink(0xe9e4d8, M.white).box(0, 0, 0, 48, 2, 36);
  b.push().move(0, 2, 0);
  temple(b, 27, 24, 31, { segs: 3, field: 0xc26322, rim: 0x2a6a3a, step: 0.14 });
  b.pop();
  for (let i = 0; i < 8; i++)
    for (const s of [1, -1]) {
      b.push().move(-22 + i * 6.3, 2, s * 17);
      b.ink(0x8d8a80, M.stone).loft(
        [
          [1, 0],
          [1, 1.4],
          [0.7, 1.5],
          [0.7, 3.2],
          [1.2, 3.4],
          [0.5, 4.2],
          [0.8, 4.4],
          [0.05, 6.4],
        ],
        8,
      );
      b.pop();
    }
});
mark('Giant Swing', -3187, 786, (b) => {
  b.at(-3186.6, 785.8, 1.45);
  const r = 0x8e2016;
  b.ink(0xdcd6c8, M.stone).box(0, 0, 0, 13, 1.3, 9);
  b.ink(r);
  for (const s of [1, -1]) {
    b.rod([s * 2.6, 1.3, 0], [s * 1.7, 24.4, 0], 0.52, 0.36, 10);
    for (const q of [1, -1]) b.rod([s * 3.2, 1.3, q * 2.6], [s * 2.3, 11, q * 0.4], 0.34, 0.26, 8);
  }
  b.box(0, 22.2, 0, 5.4, 0.7, 0.7).box(0, 24.2, 0, 7.4, 0.9, 0.8);
  b.push().move(0, 25.1, 0);
  thaiRoof(b, 7, 1.6, 0, 1.6, { segs: 1, field: r, rim: r, gable: 0x8e2016 });
  b.pop();
});

mark('Democracy Monument', -3130, 1323, (b) => {
  b.at(-3129.5, 1323.2, 0.578);
  const c = 0xdccfae;
  b.ink(0xcfc6b0, M.stone).loft(
    [
      [20, 0],
      [20, 0.5],
      [18.6, 0.5],
      [18.6, 1],
      [11, 1],
      [11, 1.6],
    ],
    40,
  );
  for (let k = 0; k < 4; k++) {
    b.push().turn(PI / 4 + (k * PI) / 2);
    b.ink(c, M.stone);
    const P = [
      [14.6, 1],
      [15.2, 12],
      [14.2, 19],
      [12.2, 23],
      [10.4, 24.4],
    ];
    for (let i = 0; i < 4; i++) {
      const [a, y0] = P[i],
        [d, y1] = P[i + 1],
        th = 2.5;
      for (const s of [1]) {
        const q = [
          [a - th, y0],
          [a, y0],
          [d, y1],
          [d - th * 0.8, y1],
        ].map((v) => v);
        const V = (x, y, z) => new b.V(x, y, z);
        const z0 = 1.5 - y0 * 0.028,
          z1 = 1.5 - y1 * 0.028;
        b.slab(q, z0, z1);
      }
    }
    b.pop();
  }
  b.ink(c, M.stone).loft(
    [
      [4.2, 1.6],
      [4.2, 8.4],
      [4.6, 8.6],
      [4.6, 9.2],
      [3.2, 9.2],
      [2.4, 10.2],
    ],
    6,
  );
  b.ink(0x8e1c14);
  for (let i = 0; i < 6; i++) {
    b.push().turn((i * PI) / 3 + PI / 6);
    b.box(3.68, 2.2, 0, 0.12, 5, 1.5);
    b.pop();
  }
  b.ink(0xd9a02f, M.gold).loft(
    [
      [1.1, 10.2],
      [0.5, 11],
      [2.2, 12],
      [2.3, 12.4],
      [0.9, 12.6],
      [1.2, 13.2],
      [0.1, 14.4],
    ],
    14,
  );
});
mark('Victory Monument', 806, 2260, (b) => {
  b.at(805.9, 2260.4, 0.1);
  b.ink(0xbdb7a8, M.stone).loft(
    [
      [17, 0],
      [17, 0.8],
      [14.5, 0.8],
      [14.5, 1.8],
      [10, 1.8],
      [10, 3],
    ],
    40,
  );
  b.loft(
    [
      [7, 3],
      [6.4, 8],
      [4.6, 8.2],
      [4.2, 12],
    ],
    5,
  );
  b.ink(0xc6c0b1, M.stone);
  for (let i = 0; i < 5; i++) {
    b.push().turn((i * PI * 2) / 5);
    b.slab(
      [
        [0.2, 12],
        [3.1, 12],
        [1.15, 50],
        [0.1, 50],
      ],
      0.9,
      0.22,
    );
    b.ink(0x4b443a, M.metal);
    b.push().move(7.4, 3, 0);
    for (const z of [-0.8, 0.8]) {
      b.loft(
        [
          [0.45, 0],
          [0.55, 2.2],
          [0.7, 3.2],
          [0.25, 3.9],
          [0.35, 4.3],
          [0.02, 4.7],
        ],
        8,
        0,
        0,
        z,
      );
    }
    b.rod([0, 3, -0.8], [1.6, 4.6, -1.4], 0.14, 0.05, 4);
    b.pop();
    b.ink(0xc6c0b1, M.stone);
    b.pop();
  }
});

mark('Ananta Samakhom Throne Hall', -1923, 2990, (b) => {
  b.at(-1922.9, 2990.5, 2.863);
  const w = 0xe4dfd3,
    g = 0x5f8f7f;
  b.ink(w, M.rooms).box(0, 0, 0, 100, 17, 22).box(0, 0, 0, 42, 19, 40).box(-41, 0, 0, 16, 18, 30).box(41, 0, 0, 16, 18, 30);
  b.ink(0xd8d2c4, M.white).box(0, 17, 0, 101, 1, 23).box(0, 19, 0, 43, 1, 41);
  b.box(0, 0, 24, 20, 1.6, 12);
  for (let i = 0; i < 6; i++)
    b.loft(
      [
        [0.8, 1.6],
        [0.7, 13],
        [1, 13.6],
      ],
      12,
      -9 + i * 3.6,
      0,
      27,
    );
  b.box(0, 15.2, 24.5, 22, 2.2, 9);
  const dome = (x, z, r, y, h) => {
    b.ink(w, M.white).loft(
      [
        [r * 1.08, y],
        [r * 1.08, y + 1],
        [r * 0.96, y + 1],
        [r * 0.96, y + h * 0.4],
        [r * 1.05, y + h * 0.42],
        [r * 1.05, y + h * 0.46],
      ],
      28,
      x,
      0,
      z,
    );
    b.ink(0x4a4a48);
    for (let i = 0; i < 14; i++) {
      const a = (i / 14) * 2 * PI;
      b.push().move(x, 0, z).turn(a);
      b.box(r * 0.97, y + h * 0.12, 0, 0.12, h * 0.2, r * 0.17);
      b.pop();
    }
    const P = [];
    for (let i = 0; i <= 9; i++) {
      const t = ((i / 9) * PI) / 2;
      P.push([r * Math.cos(t) * 0.99 + 0.02, y + h * 0.46 + r * 1.06 * Math.sin(t)]);
    }
    b.ink(g, M.metal).loft(P, 32, x, 0, z);
    const t = y + h * 0.46 + r * 1.06;
    b.ink(w, M.white).loft(
      [
        [r * 0.2, t - 0.4],
        [r * 0.17, t + r * 0.34],
        [r * 0.21, t + r * 0.36],
        [0.03, t + r * 0.72],
      ],
      12,
      x,
      0,
      z,
    );
  };
  dome(0, 0, 9.6, 20, 21);
  for (const [x, z] of [
    [-15.5, 13],
    [15.5, 13],
    [-15.5, -13],
    [15.5, -13],
  ])
    dome(x, z, 5, 18, 11);
  dome(-41, 0, 6, 18, 12);
  dome(41, 0, 6, 18, 12);
});
mark('Wat Benchamabophit', -1804, 2421, (b) => {
  b.at(-1804.7, 2421.4, 0.296);
  const F = 0xc8781c;
  b.ink(0xf0ede4, M.white).box(0, 0, 0, 34, 1.6, 30);
  b.push();
  b.box(0, 1.6, 0, 30, 9, 11).box(0, 1.6, 0, 11, 9, 28);
  for (let k = 0; k < 2; k++) {
    b.push().turn((k * PI) / 2);
    thaiRoof(b, k ? 31 : 35, 14, 10, 9.5, { segs: 4, field: F, rim: 0xa85a14, step: 0.11 });
    b.pop();
  }
  b.pop();
  for (let i = 0; i < 4; i++) b.box(17, 1.6, -4.5 + i * 3, 0.9, 9, 0.9);
});

export const old = L;
