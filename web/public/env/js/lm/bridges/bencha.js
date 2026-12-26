// Wat Benchamabophit: a cross-shaped hall of white marble under orange glazed roofs in many tiers, a square cloister behind it, terraces,
// lions, the front garden with its lanterns and round pavilions, and the canal with red bridges.
// Frame: x towards the front (east-south-east), z to the right of it (towards the canal).
import { S, box2, stamp } from './mason.js';
import { gable, tiers } from './roof.js';
import { lions } from './figures.js';
import { cloudTree, cushion } from './green.js';
const MARBLE = 0xf4f0e8,
  TILE = 0xc76d26,
  GOLD = 0xe2ab45,
  RED = 0xa31c14,
  WARM = [1, 0.74, 0.42];
const at = [-1822, 2425],
  ang = (-23.5 * Math.PI) / 180,
  Z0 = -5.4,
  XT = 16; // where the side arms cross
const H = Math.PI / 2,
  F = 1.35; // floor of the hall
// a window in a marble wall: opening, gilded frame that ends in a flame-like crown. Wall frame: x to the right, y up, z out
function pane(b, x, w, y0, y1, k = 1, back = -0.3) {
  if (!b.fine)
    return b
      .ink(0x5b3c12, S.glass)
      .shine(WARM.map((v) => v * 0.9))
      .quad([x - w / 2, y0, 0.04], [x + w / 2, y0, 0.04], [x + w / 2, y1, 0.04], [x - w / 2, y1, 0.04])
      .shine(null);
  b.ink(0x3a2408, S.glass).shine([1.5, 0.95, 0.35].map((v) => v * k));
  b.quad([x - w / 2, y0, back], [x + w / 2, y0, back], [x + w / 2, y1, back], [x - w / 2, y1, back]).shine(null);
  b.ink(GOLD, S.gold);
  const o = w / 2 + 0.24;
  b.plate(
    [
      [x - o, y0 - 0.1],
      [x + o, y0 - 0.1],
      [x + o, y1 + 0.1],
      [x + o * 0.72, y1 + 0.5],
      [x + o * 0.42, y1 + 0.75],
      [x + 0.16, y1 + 1.25],
      [x, y1 + 2.0],
      [x - 0.16, y1 + 1.25],
      [x - o * 0.42, y1 + 0.75],
      [x - o * 0.72, y1 + 0.5],
      [x - o, y1 + 0.1],
    ],
    [box2(x - w / 2, y0 + 0.02, x + w / 2, y1)],
    0.16,
    -0.02,
    { rim: true },
  );
  b.box(x, y0 - 0.34, 0.14, w + 0.8, 0.24, 0.3, 1, 'n');
  b.ink(0x5c1a10, S.steel)
    .box(x, y0, back + 0.06, 0.07, y1 - y0, 0.05, 1, 'nbt')
    .box(x, (y0 + y1) / 2, back + 0.06, w, 0.07, 0.05, 1, 'newb');
}
// two leaves of red lacquer and gold, shut, in the same frame; the wall behind is solid
function door(b, w, y0, y1) {
  pane(b, 0, w, y0, y1, 0.3, 0.012);
  const h = y1 - y0;
  for (const s of [-1, 1]) {
    const c = (s * w) / 4,
      l = w / 2 - 0.05;
    b.ink(0x6a1a10, S.smooth).quad([c - l / 2, y0, 0.03], [c + l / 2, y0, 0.03], [c + l / 2, y1, 0.03], [c - l / 2, y1, 0.03]);
    b.ink(0x7c1f12, S.carve);
    for (const [f0, f1] of [
      [0.03, 0.2],
      [0.24, 0.62],
      [0.66, 0.97],
    ])
      b.quad(
        [c - l * 0.38, y0 + f0 * h, 0.045],
        [c + l * 0.38, y0 + f0 * h, 0.045],
        [c + l * 0.38, y0 + f1 * h, 0.045],
        [c - l * 0.38, y0 + f1 * h, 0.045],
      );
    b.ink(GOLD, S.gold);
    for (const f of [0.012, 0.22, 0.64, 0.988]) b.box(c, y0 + f * h - 0.035, 0.045, l, 0.07, 0.05, 1, 'n');
    for (const x of [-1, 1]) b.box(c + x * (l / 2 - 0.03), y0, 0.045, 0.06, h, 0.05, 1, 'nbt');
  }
}
// marble wall from a to c (outside on the right as you walk), with windows at the given shares of its length
function wall(b, a, c, y0, y1, win = [], o = {}) {
  const L = Math.hypot(c[0] - a[0], c[1] - a[1]),
    d = [(c[0] - a[0]) / L, (c[1] - a[1]) / L],
    { w = 1.25, s0 = y0 + 1.5, s1 = y1 - 3.2, k } = o;
  b.push().frame([a[0], 0, a[1]], [d[0], 0, d[1]], [0, 1, 0], [-d[1], 0, d[0]]);
  b.ink(MARBLE, S.marble);
  b.fine && win.length
    ? b.plate(
        box2(0, y0, L, y1),
        win.map((t) => box2(t * L - w / 2, s0, t * L + w / 2, s1)),
        0,
        -0.34,
      )
    : b.quad([0, y0, 0], [L, y0, 0], [L, y1, 0], [0, y1, 0]);
  for (const t of win) pane(b, t * L, w, s0, s1, k);
  b.pop();
}
function walls(b, P, y0, y1, f, o) {
  P.forEach((a, i) => wall(b, a, P[(i + 1) % P.length], y0, y1, f(i), o));
  if (!b.fine) return;
  b.ink(MARBLE, S.chalk).mould(
    P,
    [
      [0.32, 0],
      [0.32, 0.35],
      [0.2, 0.45],
      [0.26, 0.6],
      [0.1, 0.85],
      [0, 0.9],
    ],
    { closed: true, y: y0 },
  );
  b.mould(
    P,
    [
      [0, 0],
      [0.14, 0.08],
      [0.14, 0.24],
      [0.26, 0.4],
      [0.26, 0.55],
    ],
    { closed: true, y: y1 - 0.62 },
  );
  b.ink(GOLD, S.gold).mould(
    P,
    [
      [0.05, 0],
      [0.1, 0.05],
      [0.1, 0.12],
      [0.02, 0.18],
    ],
    { closed: true, y: y1 - 0.85 },
  );
}
let col, lantern, box;
// square-cut marble column with a gilded lotus head
const column = () =>
  (col ??= stamp((b) => {
    const sq = (k) =>
      [
        [-1, -0.72],
        [-0.72, -1],
        [0.72, -1],
        [1, -0.72],
        [1, 0.72],
        [0.72, 1],
        [-0.72, 1],
        [-1, 0.72],
      ].map(([x, z]) => [x * k, z * k]);
    b.ink(MARBLE, S.chalk).loft(
      [
        [1.35, 0],
        [1.35, 0.03],
        [1.15, 0.05],
        [1, 0.07],
        [0.9, 0.88],
      ],
      sq(1),
    );
    b.ink(GOLD, S.gold).loft(
      [
        [0.92, 0.87],
        [1.02, 0.89],
        [0.94, 0.91],
        [1.25, 0.96],
        [1.42, 1],
      ],
      sq(1),
      { soft: 60 },
    );
  }));
const columnAt = (b, x, y, z, r, h) => {
  if (b.fine) b.put(column(), x, y, z, { sx: r, sy: h, sz: r });
  else if (r > 0.3) b.ink(MARBLE, S.chalk).box(x, y, z, r * 1.7, h, r * 1.7, 1, 'bt');
};
const ball = (r, n) =>
  Array.from({ length: n + 1 }, (_, i) => [Math.max(1e-5, Math.sin((i / n) * Math.PI) * r), -Math.cos((i / n) * Math.PI) * r]);
const lanterns = () =>
  (lantern ??= stamp((b) => {
    b.ink(MARBLE, S.chalk).loft(
      [
        [0.4, 0],
        [0.4, 0.2],
        [0.24, 0.35],
        [0.2, 1.5],
        [0.36, 1.75],
        [0.36, 1.85],
        [0.1, 1.86],
      ],
      8,
    );
    b.ink(0xffecc8, S.lamp)
      .shine([3.4, 2.2, 1.1])
      .loft(
        [
          [0.24, 1.85],
          [0.27, 2.35],
        ],
        8,
      )
      .shine(null);
    b.ink(MARBLE, S.chalk).loft(
      [
        [0.44, 2.35],
        [0.4, 2.45],
        [0.16, 2.75],
        [0.05, 3.2],
        [0, 3.4],
      ],
      8,
    );
  }));
export function* bencha(b) {
  const fine = b.fine;
  b.at(at[0], at[1], ang, 0).move(0, 0, Z0);
  for (const s of [-1, 1]) {
    for (const [x, z] of [
      [27, 23],
      [40, 17],
      [48, 9],
    ])
      b.flood(x, 1.4, s * z, 0.95, 9, WARM);
    for (const x of [2, 9, 28]) b.flood(x, 1, s * 14, 0.7, 7, WARM);
    for (const x of [-15, -4, 8]) b.flood(x, 0.6, s * 20, 0.5, 5.5, WARM);
    b.flood(23, 11, s * 11, 0.62, 7, WARM).flood(9, 11, s * 11, 0.62, 7, WARM);
    b.flood(-28, 0.6, s * 12, 0.55, 7, WARM);
  }
  b.flood(54, 1, 0, 1.0, 11, WARM).flood(-7, 1, 0, 0.8, 8, WARM);
  // ---- terraces ----
  const T = [
    [45, 7.4],
    [39, 7.4],
    [39, 13.4],
    [26, 13.4],
    [26, 20],
    [20, 20],
    [20, -20],
    [26, -20],
    [26, -13.4],
    [39, -13.4],
    [39, -7.4],
    [45, -7.4],
  ];
  b.ink(MARBLE, S.marble).mould(
    T,
    fine
      ? [
          [0.35, 0],
          [0.35, 0.3],
          [0.12, 0.45],
          [0.12, 0.95],
          [0.25, 1.05],
          [0.25, F],
        ]
      : [
          [0.2, 0],
          [0.2, F],
        ],
    { closed: true },
  );
  b.ink(0xe6e1d6, S.paving).floor(T, F);
  // open marble balustrade round the terrace, with a gap at the front steps
  const rail = (P) => {
    if (!fine) return;
    b.ink(MARBLE, S.chalk).mould(
      P,
      [
        [0.1, 0.72],
        [0.14, 0.8],
        [0.1, 0.9],
        [-0.18, 0.9],
        [-0.18, 0.72],
        [0.1, 0.72],
      ],
      { y: F, left: true },
    );
    b.ink(MARBLE, S.baluster);
    for (let i = 0; i + 1 < P.length; i++) {
      const [a, c] = [P[i], P[i + 1]],
        L = Math.hypot(c[0] - a[0], c[1] - a[1]);
      b.quad(
        [a[0], F, a[1]],
        [c[0], F, c[1]],
        [c[0], F + 0.74, c[1]],
        [a[0], F + 0.74, a[1]],
        [
          [0, 0],
          [L, 0],
          [L, 1],
          [0, 1],
        ],
      );
    }
    b.ink(MARBLE, S.chalk);
    for (const [x, z] of P)
      b.box(x, F, z, 0.42, 1.1, 0.42, 1)
        .push()
        .move(x, F + 1.1, z)
        .loft(
          [
            [0.3, 0],
            [0.24, 0.12],
            [0.26, 0.3],
            [0.05, 0.62],
            [0, 0.8],
          ],
          8,
        )
        .pop();
  };
  for (const s of [1, -1])
    rail(
      [
        [45, 2.6],
        [45, 7.4],
        [39, 7.4],
        [39, 13.4],
        [26, 13.4],
        [26, 20],
      ].map(([x, z]) => [x, z * s]),
    );
  b.ink(0xe2dccf, S.granite);
  for (let i = 0; i < 6; i++) b.box(46.2 - i * 0.3, i * 0.225, 0, 2.4, 0.225, 5.2, 1, 'bw');
  if (fine) for (const s of [1, -1]) b.box(46, 0, s * 2.9, 2.9, 1.5, 0.45, 1).put(lions(MARBLE), 47.6, 0, s * 4.6);
  yield;
  // ---- the hall: long body, side arms, porch ----
  const wy = 9.6,
    body = [
      [1.5, 6.1],
      [XT - 5.4, 6.1],
      [XT - 5.4, 14.6],
      [XT + 5.4, 14.6],
      [XT + 5.4, 6.1],
      [34, 6.1],
      [34, -6.1],
      [XT + 5.4, -6.1],
      [XT + 5.4, -14.6],
      [XT - 5.4, -14.6],
      [XT - 5.4, -6.1],
      [1.5, -6.1],
    ];
  const W = {
    0: [0.2, 0.5, 0.8],
    4: [0.2, 0.5, 0.8],
    6: [0.8, 0.2],
    10: [0.2, 0.5, 0.8],
    2: [0.25, 0.75],
    8: [0.25, 0.75],
    1: [0.55],
    3: [0.45],
    7: [0.55],
    9: [0.45],
    11: [0.25, 0.75],
  };
  walls(b, body, F, wy, (i) => W[i] || [], { s0: F + 1.7, s1: 6.4 });
  b.ink(0x35312a, S.smooth)
    .shade(0.4)
    .floor(body, wy - 0.05)
    .shade(1);
  // great doors, front and back
  if (fine)
    for (const [x, d] of [
      [34, 1],
      [1.5, -1],
    ]) {
      b.push().frame([x, 0, 0], [0, 0, -d], [0, 1, 0], [d, 0, 0]);
      door(b, 2.1, F + 0.35, 6.9);
      b.pop();
    }
  // porches: columns carry the lower tiers of the roof
  for (const z of [-5.6, -2.3, 2.3, 5.6]) for (const x of [37.6, -2]) columnAt(b, x, F, z, 0.5, wy - F - 0.3);
  for (const s of [1, -1]) for (const x of [XT - 4.3, XT - 1.6, XT + 1.6, XT + 4.3]) columnAt(b, x, F, s * 18, 0.42, 7.2 - F);
  b.ink(MARBLE, S.chalk)
    .box(37.6, wy - 0.5, 0, 1.1, 0.7, 12.4, 1, '')
    .box(-2, wy - 0.5, 0, 1.1, 0.7, 12.4, 1, '');
  for (const s of [1, -1]) b.box(XT, 6.9, s * 18, 10, 0.6, 0.9, 1, '');
  b.ink(MARBLE, S.marble).box(-1, 0, 0, 5.4, F, 14, 1);
  yield;
  // ---- roofs ----
  const roof = { tile: TILE, field: 0x7d1610 };
  // the walls rise behind the lower tiers up to the eaves of the highest
  b.ink(MARBLE, S.marble)
    .box(17.8, wy - 0.1, 0, 22.6, 2.75, 12, 1)
    .box(XT, wy - 0.1, 0, 10.6, 1.45, 20.4, 1);
  b.push().move(17.8, 0, 0);
  tiers(b, {
    ...roof,
    L: 23,
    w: 7.3,
    y: wy + 2.6,
    h: 7.9,
    tiers: [
      [3.6, 1.3],
      [3.4, 1.3],
    ],
    horn: 1.1,
  });
  b.pop();
  // side arms, three tiers each, stepping down towards the cloister
  b.push().move(XT, 0, 0).turn(H);
  tiers(b, {
    ...roof,
    L: 21,
    w: 6.1,
    y: wy + 1.3,
    h: 6.9,
    tiers: [
      [4, 1.7],
      [3.7, 1.9],
    ],
  });
  b.pop();
  if (fine) {
    // a slender gilded spirelet where the ridges cross
    b.push()
      .move(XT, wy + 10.4, 0)
      .ink(GOLD, S.gold)
      .loft(
        [
          [0.75, 0],
          [0.8, 0.2],
          [0.5, 0.45],
          [0.6, 0.7],
          [0.35, 1],
          [0.42, 1.25],
          [0.2, 1.6],
          [0.12, 2.6],
          [0, 4],
        ],
        12,
      )
      .pop();
  }
  yield;
  // ---- cloister ----
  cloister(b);
  yield;
  garden(b);
}
function cloister(b) {
  const fine = b.fine,
    X0 = -18.5,
    X1 = XT,
    Z = 22,
    w = 3.1,
    top = 4.7,
    roof = { tile: TILE, field: 0x7d1610, w: 4.1, h: 3.5, y: top, horn: 0.8 };
  // outer walls with windows, inner side open between columns
  const n = Math.round((X1 - X0) / 3.9);
  for (const s of [1, -1]) {
    const a = [X0 - w, s * (Z + w)],
      c = [X1 + w, s * (Z + w)],
      share = Array.from({ length: n }, (_, i) => (i + 0.5) / n);
    s > 0
      ? wall(b, a, c, 0.6, top, fine ? share : [], { w: 1, s0: 1.7, s1: 3.3, k: 0.6 })
      : wall(b, c, a, 0.6, top, fine ? share : [], { w: 1, s0: 1.7, s1: 3.3, k: 0.6 });
    b.push().move((X0 + X1) / 2, 0, s * Z);
    gable(b, { ...roof, x0: -(X1 - X0) / 2 - w - 0.6, x1: (X1 - X0) / 2 + w + 0.6 });
    b.pop();
    for (let i = 0; i <= n; i++) columnAt(b, X0 + w + ((X1 - X0 - 2 * w) * i) / n, 0.6, s * (Z - w + 0.3), 0.27, top - 0.7);
    b.ink(MARBLE, S.chalk).box((X0 + X1) / 2, top - 0.35, s * (Z - w + 0.3), X1 - X0, 0.4, 0.5, 1, '');
    // the pavilions at the corners: a taller cross gable that looks outwards
    for (const x of [X0, X1]) {
      b.push()
        .move(x, 0, s * (Z + 1.4))
        .turn(H);
      gable(b, { ...roof, w: 3.7, y: top + 1.1, h: 3.7, x0: -5.6, x1: 5.6 });
      b.pop();
      b.ink(MARBLE, S.marble).box(x, 0, s * (Z + w + 0.8), 5.6, top + 1.1, 2.6, 1);
      if (fine) {
        b.push()
          .move(x, 0, s * (Z + w + 2.1))
          .turn(s > 0 ? 0 : Math.PI);
        pane(b, 0, 1.2, 1.5, 3.9, 0.7, 0.02);
        b.pop();
      }
    }
  }
  // west wing with its gate, and the short links to the side arms of the hall
  wall(b, [X0 - w, -Z - w], [X0 - w, -3], 0.6, top, fine ? [0.12, 0.3, 0.5, 0.7, 0.88] : [], { w: 1, s0: 1.7, s1: 3.3, k: 0.6 });
  wall(b, [X0 - w, 3], [X0 - w, Z + w], 0.6, top, fine ? [0.12, 0.3, 0.5, 0.7, 0.88] : [], { w: 1, s0: 1.7, s1: 3.3, k: 0.6 });
  b.push().move(X0, 0, 0).turn(H);
  gable(b, { ...roof, x0: -Z, x1: Z, e0: false, e1: false });
  b.pop();
  for (let i = 1; i < 10; i++) if (i !== 5) columnAt(b, X0 + w - 0.3, 0.6, -Z + w + ((2 * Z - 2 * w) * i) / 10, 0.27, top - 0.7);
  b.push().move(X0 - 0.6, 0, 0);
  tiers(b, { ...roof, w: 3.6, L: 7, y: top + 1.7, h: 4.2, tiers: [[1.5, 0.9]], horn: 0.9 });
  b.pop();
  for (const z of [-2.5, 2.5]) for (const x of [X0 - 4.6, X0 + 3.4]) columnAt(b, x, 0.6, z, 0.34, top + 0.4);
  for (const s of [1, -1]) {
    b.push()
      .move(XT, 0, s * 19)
      .turn(H);
    gable(b, { ...roof, x0: -3.4, x1: 3.4, e0: false, e1: false });
    b.pop();
  }
  // paved court and plinth
  b.ink(0xd9d3c5, S.marble).mould(
    [
      [X0 - w - 1, -Z - w - 1],
      [X1 + w + 1, -Z - w - 1],
      [X1 + w + 1, Z + w + 1],
      [X0 - w - 1, Z + w + 1],
    ],
    [
      [0, 0],
      [0, 0.6],
    ],
    { closed: true },
  );
  b.ink(0xe4dfd4, S.paving).floor(
    [
      [X0 - w - 1, -Z - w - 1],
      [X1 + w + 1, -Z - w - 1],
      [X1 + w + 1, Z + w + 1],
      [X0 - w - 1, Z + w + 1],
    ],
    0.6,
  );
  // bronze figures stand in the shade along the walls: seen from the court as dark shapes on pale plinths
  if (fine)
    b.small((t) => {
      box ??= stamp((q) => {
        q.ink(MARBLE, S.chalk).box(0, 0, 0, 1.1, 0.9, 0.8, 0.94);
        q.ink(0x7a5a2c, S.bronze)
          .push()
          .move(0, 0.9, 0)
          .size(1, 1, 0.8)
          .loft(
            [
              [0.52, 0],
              [0.55, 0.14],
              [0.3, 0.3],
              [0.27, 0.62],
              [0.33, 0.84],
              [0.12, 0.98],
              [0.17, 1.14],
              [0.15, 1.3],
              [0.05, 1.42],
              [0, 1.6],
            ],
            10,
          )
          .pop();
      });
      for (const s of [1, -1])
        for (let i = 0; i < n; i++)
          t.put(box, X0 + ((X1 - X0) * (i + 0.5)) / n, 0.6, s * (Z + w - 0.9), { a: s > 0 ? Math.PI : 0 });
    });
}
// lawns, lanterns, round pavilions, the wall to the road and the canal with its red bridges
function garden(b) {
  const fine = b.fine;
  const lawn = (x, z, l, w, r = 2.4) => {
    const P = [];
    for (const [i, j, a] of [
      [1, 1, 0],
      [-1, 1, 1],
      [-1, -1, 2],
      [1, -1, 3],
    ])
      for (let k = 0; k <= 4; k++)
        P.push([x + i * (l / 2 - r) + Math.cos((a + k / 4) * H) * r, z + j * (w / 2 - r) + Math.sin((a + k / 4) * H) * r]);
    b.ink(0xcfc6b4, S.concrete).mould(
      P,
      [
        [0, 0],
        [0, 0.22],
        [-0.25, 0.22],
      ],
      { closed: true },
    );
    b.ink(0x46592b, S.grass).floor(P, 0.2);
  };
  // pale paving over the whole precinct
  b.ink(0x9c9080, S.paving).floor(
    [
      [-31, -33.2],
      [78, -33.2],
      [78, 33.4],
      [-31, 33.4],
    ],
    0.09,
  );
  for (const s of [1, -1]) {
    lawn(33, s * 22, 9, 9);
    lawn(53, s * 10.6, 8, 8);
    lawn(53, s * 22, 9, 9);
    lawn(67, s * 10.6, 10, 9);
    lawn(67, s * 22, 10, 9);
    if (!fine) continue;
    // a cloud tree on every lawn and cushions of box at its corners
    [
      [33, 22, 3.4],
      [53, 10.6, 3],
      [53, 22, 3.4],
      [67, 10.6, 3.6],
      [67, 22, 3.6],
    ].forEach(([x, z, d], i) =>
      b.small((t) => {
        t.put(cloudTree(), x, 0.2, s * z, { a: i * 2.1 + s, s: 1.25 });
        for (const [p, q] of [
          [1, 1],
          [-1, 1],
          [-1, -1],
          [1, -1],
        ])
          t.put(cushion(), x + p * d * 0.82, 0.18, s * z + q * d * 0.82);
      }),
    );
    // a round marble pavilion among the lawns
    b.push().move(60, 0, s * 16.3);
    b.ink(MARBLE, S.chalk).loft(
      [
        [3.4, 0],
        [3.4, 0.3],
        [3, 0.3],
        [3, 0.6],
        [0, 0.6],
      ],
      24,
    );
    b.round(8, () => columnAt(b, 2.4, 0.6, 0, 0.18, 3));
    b.ink(MARBLE, S.chalk)
      .loft(
        [
          [2.2, 3.55],
          [2.75, 3.6],
          [2.85, 3.95],
          [2.4, 4.1],
        ],
        24,
      )
      .ink(TILE, S.tile)
      .loft(
        [
          [2.9, 3.95],
          [2.2, 4.5],
          [1.3, 5.1],
          [0.5, 5.9],
        ],
        24,
        { along: true },
      );
    b.ink(GOLD, S.gold).loft(
      [
        [0.5, 5.85],
        [0.55, 6],
        [0.25, 6.3],
        [0.1, 7],
        [0, 7.9],
      ],
      10,
    );
    b.pop();
    for (const [x, z] of [
      [24, 24],
      [42.5, 15.5],
      [42.5, 28],
      [48.5, 6],
      [58, 6],
      [68, 6],
    ])
      b.put(lanterns(), x, 0, s * z);
  }
  for (const s of [1, -1])
    for (const [x, z] of [
      [24, 24],
      [42.5, 15.5],
      [48.5, 6],
      [58, 6],
    ])
      b.halo(x, 2.1, s * z, 0.3);
  // wall along the road: white piers and iron railing, gateways with crowns
  const zr = -33.4;
  b.ink(MARBLE, S.chalk).box(18, 0, zr, 118, 0.75, 0.42, 1);
  if (fine) {
    b.ink(0xc7a24a, S.rail);
    b.quad(
      [-41, 0.75, zr],
      [77, 0.75, zr],
      [77, 2.0, zr],
      [-41, 2.0, zr],
      [
        [0, 0],
        [118, 0],
        [118, 1.2],
        [0, 1.2],
      ],
    );
    b.ink(MARBLE, S.chalk);
    for (let x = -41; x <= 77; x += 3.93)
      b.box(x, 0, zr, 0.45, 2.15, 0.45, 1)
        .box(x, 2.15, zr, 0.6, 0.14, 0.6, 1, '')
        .push()
        .move(x, 2.29, zr)
        .loft(
          [
            [0.2, 0],
            [0.23, 0.14],
            [0.05, 0.42],
            [0, 0.55],
          ],
          6,
        )
        .pop();
  }
  for (const x of [-23.5, 47]) {
    b.ink(MARBLE, S.chalk)
      .sides((s) => b.box(x + s * 2.7, 0, zr, 1, 4.6, 1.2, 1))
      .box(x, 4.5, zr, 7, 0.6, 1.6, 1, '');
    b.push().move(x, 0, zr);
    gable(b, { x0: -3.8, x1: 3.8, w: 1.7, y: 5.1, h: 2, tile: TILE, horn: 0.6, field: 0x7d1610 });
    b.pop();
  }
  // canal
  const z0 = 33.6,
    z1 = 41.8,
    xa = -62,
    xb = 78;
  b.ink(0x14211d, S.water).floor(
    [
      [xa, z0],
      [xb, z0],
      [xb, z1],
      [xa, z1],
    ],
    0.07,
  );
  for (const [z, s] of [
    [z0, -1],
    [z1, 1],
  ]) {
    b.ink(0xbdb5a4, S.granite).box((xa + xb) / 2, 0, z + s * 0.3, xb - xa, 0.55, 0.6, 1);
    if (fine)
      b.ink(0xe6e0d4, S.rail).quad(
        [xa, 0.5, z + s * 0.3],
        [xb, 0.5, z + s * 0.3],
        [xb, 1.35, z + s * 0.3],
        [xa, 1.35, z + s * 0.3],
        [
          [0, 0],
          [xb - xa, 0],
          [xb - xa, 1.0],
          [0, 1.0],
        ],
      );
  }
  for (const x of [-26.5, 46]) bridge(b, x, z0 - 1.6, z1 + 1.6);
}
// a low arched footbridge with cast-iron railings painted red
function bridge(b, x, z0, z1) {
  const n = b.fine ? 12 : 5,
    L = z1 - z0,
    y = (t) => 0.25 + 1.15 * Math.sin(t * Math.PI),
    P = Array.from({ length: n + 1 }, (_, i) => [z0 + (L * i) / n, y(i / n)]);
  for (let i = 0; i < n; i++) {
    const [a, p] = P[i],
      [c, q] = P[i + 1];
    b.ink(0xc9bfa9, S.paving).quad(
      [x - 1.9, q, c].map((v, k) => (k === 0 ? x - 1.9 : k === 1 ? p : a)),
      [x - 1.9, q, c],
      [x + 1.9, q, c],
      [x + 1.9, p, a],
    );
    for (const s of [1, -1]) {
      const u = x + s * 1.95,
        A = [
          [u, p - 0.42, a],
          [u, q - 0.42, c],
          [u, q + 0.06, c],
          [u, p + 0.06, a],
        ];
      b.ink(RED, S.steel);
      s > 0 ? b.quad(...A.reverse()) : b.quad(...A);
      b.ink(0x2a0b08, S.smooth).quad(
        [x - 1.9, p - 0.42, a],
        [x + 1.9, p - 0.42, a],
        [x + 1.9, q - 0.42, c],
        [x - 1.9, q - 0.42, c],
      );
      if (!b.fine) continue;
      b.ink(RED, S.lattice).quad(
        [u, p + 0.1, a],
        [u, q + 0.1, c],
        [u, q + 0.95, c],
        [u, p + 0.95, a],
        [
          [a * 2, 0],
          [c * 2, 0],
          [c * 2, 1.7],
          [a * 2, 1.7],
        ],
      );
      b.ink(RED, S.steel).rod([u, p + 1, a], [u, q + 1, c], 0.05, 0.05, 5);
      if (i % 3 === 0)
        b.box(u, p, a, 0.16, 1.15, 0.16, 1)
          .push()
          .move(u, p + 1.15, a)
          .loft(
            [
              [0.13, 0],
              [0.1, 0.14],
              [0, 0.3],
            ],
            6,
          )
          .pop();
    }
  }
}
