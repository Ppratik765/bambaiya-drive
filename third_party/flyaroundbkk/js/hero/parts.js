// The small models of the kit. x runs along the wall (or the length of the thing), y up, z out of the wall.
// Everything inked white takes the colour of the copy.
import { model } from '../props.js';
import { H } from './solid.js';
const W = 0xffffff,
  DARK = 0x2b2d2f,
  GREY = 0x9a9d9f,
  ZINC = 0xb8bcbe,
  WHITE = 0xe2e2dc,
  TOP = [-9e3, 0]; // marks a face without pattern
const P = (b, p) => b.P(p[0], p[1], p[2]);
// flat panel from four corners with its own pattern coordinates in metres (-1..1 for discs and leaves)
const face = (b, q, u) => b.quad(P(b, q[0]), P(b, q[1]), P(b, q[2]), P(b, q[3]), null, u);
const unit = (w = 1, h = 1) => [[0, 0], [w, 0], [w, h], [0, h]]; // prettier-ignore
// horizontal disc whose pattern runs from -1 to 1; rx, rz: radii
const disc = (b, x, y, z, rx, rz = rx, n = 18) => {
  for (let i = 0; i < n; i++) {
    const a = (i / n) * 6.28319,
      c = ((i + 1) / n) * 6.28319,
      A = [Math.cos(a), Math.sin(a)],
      C = [Math.cos(c), Math.sin(c)];
    b.tri(P(b, [x, y, z]), P(b, [x + C[0] * rx, y, z + C[1] * rz]), P(b, [x + A[0] * rx, y, z + A[1] * rz]), null, [
      [0, 0],
      C,
      A,
    ]);
  }
};
// box standing out of the wall, without its back
const block = (b, x, y, z0, l, h, d) => {
  const a = l / 2,
    z = z0 + d,
    t = [TOP, TOP, TOP, TOP];
  face(b, [[x - a, y, z], [x + a, y, z], [x + a, y + h, z], [x - a, y + h, z]], [[-a, y], [a, y], [a, y + h], [-a, y + h]]);
  face(b, [[x + a, y, z], [x + a, y, z0], [x + a, y + h, z0], [x + a, y + h, z]], [[0, y], [d, y], [d, y + h], [0, y + h]]);
  face(b, [[x - a, y, z0], [x - a, y, z], [x - a, y + h, z], [x - a, y + h, z0]], [[0, y], [d, y], [d, y + h], [0, y + h]]);
  face(b, [[x - a, y + h, z], [x + a, y + h, z], [x + a, y + h, z0], [x - a, y + h, z0]], t);
  face(b, [[x - a, y, z0], [x + a, y, z0], [x + a, y, z], [x - a, y, z]], t);
}; // prettier-ignore
// a clump of foliage: n leaning cards with torn edges
const leaves = (b, x, y, z, r, n, seed = 1) => {
  for (let i = 0; i < n; i++) {
    const a = i * 2.4 + seed,
      t = 0.55 + 0.5 * Math.sin(i * 5.1 + seed),
      c = Math.cos(a) * r,
      s = Math.sin(a) * r,
      ox = x + Math.cos(a * 1.7) * r * 0.35,
      oz = z + Math.sin(a * 1.7) * r * 0.35,
      oy = y + Math.sin(i * 3.3 + seed) * r * 0.3,
      k = r * t * 0.18;
    face(
      b,
      [
        [ox - c, oy - r * 0.8 + k, oz - s],
        [ox + c, oy - r * 0.8 - k, oz + s],
        [ox + c - s * t, oy + r * 0.8, oz + s + c * t],
        [ox - c - s * t, oy + r * 0.8, oz - s + c * t],
      ],
      [
        [-1, -1],
        [1, -1],
        [1, 1],
        [-1, 1],
      ],
    );
  }
};
const DISC = [[-1, -1], [1, -1], [1, 1], [-1, 1]]; // prettier-ignore

// parts that sit on a wall: placed by relief.js from the style
export function relief(F) {
  const out = (name, f, o = {}) => F.add(name, model(f), { grow: 'out', ...o, far: o.far && model(o.far) });
  out('bar', (b) => block(b.ink(W, H.white), 0, 0, 0, 1, 1, 1), { range: 380, max: 24000 });
  out('barM', (b) => block(b.ink(W, H.steel), 0, 0, 0, 1, 1, 1), { range: 380, max: 24000 });
  out('sill', (b) => block(b.ink(W, H.white), 0, 0, 0, 1, 1, 1), { range: 120, max: 9000 }); // small mouldings
  // balcony fronts, one metre wide and one high, front at z = 1
  const front = (m, solid) => (b) => {
    b.ink(m === H.pane ? 0x9fb4b4 : W, m);
    const q = (x0, z0, x1, z1) =>
      face(
        b,
        [
          [x0, 0, z0],
          [x1, 0, z1],
          [x1, 1, z1],
          [x0, 1, z0],
        ],
        unit(),
      );
    q(-0.5, 1, 0.5, 1);
    q(0.5, 1, 0.5, 0.02);
    q(-0.5, 0.02, -0.5, 1);
    b.ink(W, H.steel);
    if (!solid) block(b, 0, 0.96, 0.97, 1, 0.045, 0.05);
  };
  out('railBars', front(H.bars), { range: 260, max: 9000 });
  out('railGlass', front(H.pane), { range: 260, max: 9000 });
  out('railSolid', front(H.white, true), { range: 300, max: 9000 });
  // window cage: bars on the front and sides, solid lip above and below
  out(
    'cage',
    (b) => {
      b.ink(W, H.bars);
      face(
        b,
        [
          [-0.5, 0, 1],
          [0.5, 0, 1],
          [0.5, 1, 1],
          [-0.5, 1, 1],
        ],
        unit(),
      );
      face(
        b,
        [
          [0.5, 0, 1],
          [0.5, 0, 0],
          [0.5, 1, 0],
          [0.5, 1, 1],
        ],
        unit(),
      );
      face(
        b,
        [
          [-0.5, 0, 0],
          [-0.5, 0, 1],
          [-0.5, 1, 1],
          [-0.5, 1, 0],
        ],
        unit(),
      );
      b.ink(W, H.steel);
      block(b, 0, 0, 0, 1, 0.025, 1);
      block(b, 0, 0.98, 0, 1, 0.025, 1.04);
    },
    { range: 170, max: 4000 },
  );
  // condenser on its brackets, with the pipe that runs back into the wall
  out(
    'acu',
    (b) => {
      b.ink(WHITE, H.steel);
      block(b, 0, 0, 0.08, 0.84, 0.6, 0.3);
      b.ink(WHITE, H.acu);
      face(
        b,
        [
          [-0.41, 0.02, 0.385],
          [0.41, 0.02, 0.385],
          [0.41, 0.58, 0.385],
          [-0.41, 0.58, 0.385],
        ],
        DISC,
      );
      b.ink(GREY, H.steel);
      for (const s of [-1, 1]) {
        block(b, s * 0.3, -0.05, 0, 0.04, 0.04, 0.42);
        b.rod([s * 0.3, -0.35, 0.01], [s * 0.3, -0.04, 0.36], 0.014, 0.014, 3);
      }
      b.ink(WHITE, H.plain)
        .rod([0.46, 0.16, 0.2], [0.52, 0.02, 0.05], 0.028, 0.028, 4)
        .rod([0.52, 0.02, 0.05], [0.52, 1.5, 0.04], 0.028, 0.028, 4);
    },
    {
      range: 230,
      max: 5000,
      near: 60,
      far: (b) => {
        b.ink(WHITE, H.steel);
        block(b, 0, 0, 0.08, 0.84, 0.6, 0.3);
        face(
          b.ink(WHITE, H.acu),
          [
            [-0.41, 0.02, 0.385],
            [0.41, 0.02, 0.385],
            [0.41, 0.58, 0.385],
            [-0.41, 0.58, 0.385],
          ],
          DISC,
        );
      },
    },
  );
  // canvas awning: 1 m wide, 1 m out, falling 0.45 m
  out(
    'awning',
    (b) => {
      b.ink(W, H.cloth);
      face(
        b,
        [
          [-0.5, -0.45, 1],
          [0.5, -0.45, 1],
          [0.5, 0, 0],
          [-0.5, 0, 0],
        ],
        unit(),
      );
      face(
        b,
        [
          [-0.5, -0.72, 1],
          [0.5, -0.72, 1],
          [0.5, -0.45, 1],
          [-0.5, -0.45, 1],
        ],
        unit(1, 0.2),
      );
      b.tri(P(b, [0.5, 0, 0]), P(b, [0.5, -0.45, 1]), P(b, [0.5, -0.45, 0]), null, [
        [0, 1],
        [0, 0],
        [0, 0],
      ]);
      b.tri(P(b, [-0.5, 0, 0]), P(b, [-0.5, -0.45, 0]), P(b, [-0.5, -0.45, 1]), null, [
        [0, 1],
        [0, 0],
        [0, 0],
      ]);
    },
    { range: 380, max: 4000, shade: 'box' },
  );
  // corrugated lean-to over a shopfront
  out(
    'eave',
    (b) => {
      b.ink(W, H.sheet);
      face(
        b,
        [
          [-0.5, -0.3, 1],
          [0.5, -0.3, 1],
          [0.5, 0, 0],
          [-0.5, 0, 0],
        ],
        unit(),
      );
      b.ink(DARK, H.steel);
      for (const x of [-0.42, 0, 0.42]) b.rod([x, -0.32, 0.98], [x, -0.75, 0.02], 0.02, 0.02, 3);
    },
    { range: 380, max: 4000, shade: 'box' },
  );
  // flat canopy hung on rods, lamps underneath
  out(
    'canopy',
    (b) => {
      block(b.ink(W, H.steel), 0, 0, 0, 1, 1, 1);
      b.ink(0xffe2b0, H.lamp);
      face(
        b,
        [
          [-0.42, -0.02, 0.2],
          [0.42, -0.02, 0.2],
          [0.42, -0.02, 0.8],
          [-0.42, -0.02, 0.8],
        ],
        unit(),
      );
      b.ink(GREY, H.steel);
      for (const x of [-0.45, 0.45]) b.rod([x, 0.9, 0.92], [x, 9, 0], 0.006, 0.006, 3);
    },
    { range: 380, max: 800, shade: 'box' },
  );
  out('drain', (b) => b.ink(W, H.plain).rod([0, 0, 0.09], [0, 1, 0.09], 0.055, 0.055, 5), { range: 170, max: 3000 });
  out(
    'planter',
    (b) => {
      block(b.ink(W, H.white), 0, 0, 0.02, 1, 0.26, 0.3);
      b.ink(0x3f6b2a, H.leaves);
      for (let i = 0; i < 4; i++) leaves(b, -0.38 + i * 0.25, 0.4, 0.2, 0.24, 2, i);
    },
    { range: 170, max: 3000 },
  );
  out(
    'pot',
    (b) => {
      b.ink(0x8a4a2a, H.plain).loft(
        [
          [0.1, 0],
          [0.15, 0.24],
          [0.13, 0.24],
        ],
        8,
        0,
        0,
        0.25,
      );
      leaves(b.ink(0x47762c, H.leaves), 0, 0.55, 0.25, 0.34, 4);
    },
    { range: 120, max: 3000 },
  );
  out(
    'laundry',
    (b) => {
      b.ink(GREY, H.steel).rod([-0.8, 0, 0.5], [0.8, 0, 0.5], 0.012, 0.012, 3);
      const C = [0xd8d4c8, 0x3a5a8a, 0xb8473a, 0xe0b83a, 0x5a8a6a, 0x26282e, 0xc88aa0];
      for (let i = 0; i < 6; i++) {
        const x = -0.68 + i * 0.27,
          l = 0.45 + 0.3 * Math.abs(Math.sin(i * 2.7));
        b.ink(C[(i * 3) % 7], H.plain);
        face(
          b,
          [
            [x - 0.11, -l, 0.52],
            [x + 0.11, -l, 0.48],
            [x + 0.11, 0, 0.5],
            [x - 0.11, 0, 0.5],
          ],
          unit(),
        );
      }
    },
    { range: 140, max: 1500 },
  );
  out(
    'dish',
    (b) => {
      b.push().move(0, 0, 0.45).tilt(0.7);
      b.ink(0x9c9c98, H.steel).loft(
        [
          [0.02, 0],
          [0.24, 0.03],
          [0.36, 0.1],
        ],
        12,
      );
      b.ink(DARK, H.steel).rod([0, 0, 0], [0, 0.34, 0], 0.012, 0.03, 4);
      b.pop();
      b.ink(GREY, H.steel).rod([0, -0.15, 0], [0, 0, 0.42], 0.02, 0.02, 4);
    },
    { range: 200, max: 1500 },
  );
  out('louvre', (b) => block(b.ink(W, H.grille), 0, 0, 0, 1, 1, 1), { range: 300, max: 3000 });
  out(
    'lampArm',
    (b) => {
      b.ink(DARK, H.steel).rod([0, 0, 0], [0, 0.14, 0.7], 0.014, 0.014, 3);
      b.ink(0xffe0a8, H.lamp).box(0, 0.08, 0.7, 0.2, 0.06, 0.12);
    },
    { range: 160, max: 1500 },
  );
  // outside stair flight: 1 long along x, 1 high, 0.9 out
  out(
    'stair',
    (b) => {
      b.ink(W, H.steel);
      for (let i = 0; i < 12; i++) block(b, -0.5 + (i + 0.5) / 12, (i + 0.5) / 12, 0, 1 / 12, 0.02, 0.9);
      b.ink(W, H.bars);
      face(
        b,
        [
          [-0.5, 0, 0.92],
          [0.5, 1, 0.92],
          [0.5, 1.33, 0.92],
          [-0.5, 0.33, 0.92],
        ],
        unit(1, 0.33),
      );
    },
    { range: 260, max: 800 },
  );
}

// things that stand on a roof, a terrace or the ground
export function roofs(F) {
  const up = (name, f, o = {}) => F.add(name, model(f), { grow: 'up', range: 1100, max: 4000, ...o, far: o.far && model(o.far) });
  // fans seen from above as patterns on one quad
  const fans = (b, x0, x1, z0, z1, y) =>
    face(
      b,
      [
        [x0, y, z1],
        [x1, y, z1],
        [x1, y, z0],
        [x0, y, z0],
      ],
      DISC,
    );
  // round cooling tower: radius 1, height 1, fan inside its stack
  up(
    'coolRound',
    (b) => {
      b.ink(W, H.white).loft(
        [
          [1, 0.12],
          [1.02, 0.3],
          [0.98, 0.5],
          [0.74, 0.78],
          [0.72, 0.98],
          [0.76, 1],
          [0.7, 1],
          [0.68, 0.9],
        ],
        24,
      );
      b.ink(DARK, H.grille).loft(
        [
          [0.98, 0.02],
          [0.98, 0.13],
        ],
        24,
      );
      b.ink(0x8d9192, H.fan);
      disc(b, 0, 0.93, 0, 0.7);
      b.ink(GREY, H.steel);
      for (let i = 0; i < 6; i++) {
        const x = Math.cos(i * 1.047) * 0.95,
          z = Math.sin(i * 1.047) * 0.95;
        b.rod([x, 0, z], [x, 0.14, z], 0.03, 0.03, 4);
      }
      b.box(0, 0.9, 0, 0.14, 0.1, 0.14).rod([-0.72, 0.99, 0], [0.72, 0.99, 0], 0.016, 0.016, 4);
      b.rod([1.06, 0, 0], [0.86, 1.02, 0], 0.014, 0.014, 3).rod([1.06, 0, 0.12], [0.86, 1.02, 0.12], 0.014, 0.014, 3);
    },
    {
      far: (b) => {
        b.ink(W, H.white).loft(
          [
            [1, 0],
            [1.02, 0.35],
            [0.74, 0.78],
            [0.74, 1],
          ],
          10,
        );
        b.ink(0x8d9192, H.fan);
        fans(b, -0.62, 0.62, -0.62, 0.62, 0.97);
      },
      shade: 'drum',
    },
  );
  // square cell, 1 x 1 x 1, fan on top
  up(
    'coolSquare',
    (b) => {
      b.ink(W, H.white).box(0, 0.08, 0, 0.98, 0.74, 0.98);
      b.ink(DARK, H.grille);
      face(
        b,
        [
          [-0.47, 0.1, 0.495],
          [0.47, 0.1, 0.495],
          [0.47, 0.74, 0.495],
          [-0.47, 0.74, 0.495],
        ],
        unit(0.94, 0.64),
      );
      face(
        b,
        [
          [0.47, 0.1, -0.495],
          [-0.47, 0.1, -0.495],
          [-0.47, 0.74, -0.495],
          [0.47, 0.74, -0.495],
        ],
        unit(0.94, 0.64),
      );
      b.ink(W, H.white).loft(
        [
          [0.44, 0.82],
          [0.42, 1],
          [0.4, 1],
          [0.41, 0.9],
        ],
        20,
      );
      b.ink(0x8d9192, H.fan);
      disc(b, 0, 0.95, 0, 0.41);
      b.ink(GREY, H.steel).rod([-0.42, 0.985, 0], [0.42, 0.985, 0], 0.012, 0.012, 4);
      for (const x of [-0.4, 0.4]) for (const z of [-0.4, 0.4]) b.box(x, 0, z, 0.05, 0.08, 0.05);
      b.box(0.53, 0, 0.2, 0.02, 1, 0.02).box(0.53, 0, 0.34, 0.02, 1, 0.02);
    },
    {
      far: (b) => {
        b.ink(W, H.white)
          .box(0, 0, 0, 0.98, 0.84, 0.98)
          .loft(
            [
              [0.44, 0.82],
              [0.41, 1],
            ],
            8,
          );
        b.ink(DARK, H.grille);
        face(
          b,
          [
            [-0.47, 0.1, 0.495],
            [0.47, 0.1, 0.495],
            [0.47, 0.74, 0.495],
            [-0.47, 0.74, 0.495],
          ],
          unit(0.94, 0.64),
        );
        face(
          b,
          [
            [0.47, 0.1, -0.495],
            [-0.47, 0.1, -0.495],
            [-0.47, 0.74, -0.495],
            [0.47, 0.74, -0.495],
          ],
          unit(0.94, 0.64),
        );
        b.ink(0x8d9192, H.fan);
        fans(b, -0.36, 0.36, -0.36, 0.36, 0.98);
      },
      shade: 'box',
    },
  );
  // air-cooled chiller: length (x), height and width 1, two rows of fans in the top deck
  up(
    'chiller',
    (b) => {
      b.ink(DARK, H.grille).box(0, 0.12, 0, 0.98, 0.72, 0.92, 0.94);
      b.ink(W, H.steel).box(0, 0.84, 0, 1, 0.1, 1).box(0, 0.02, 0, 1, 0.1, 0.96);
      b.box(-0.47, 0.1, 0, 0.05, 0.76, 0.96).box(0.47, 0.1, 0, 0.05, 0.76, 0.96);
      b.ink(0x6d7274, H.fan);
      for (let i = 0; i < 6; i++) for (const z of [-0.24, 0.24]) disc(b, -0.415 + i * 0.166, 0.955, z, 0.074, 0.2, 12);
    },
    {
      far: (b) => {
        b.ink(DARK, H.grille).box(0, 0.05, 0, 0.98, 0.8, 0.94);
        b.ink(W, H.steel).box(0, 0.84, 0, 1, 0.1, 1);
        b.ink(0x6d7274, H.fan);
        for (let i = 0; i < 4; i++) fans(b, -0.48 + i * 0.24, -0.25 + i * 0.24, -0.46, 0.46, 0.955);
      },
      shade: 'box',
    },
  );
  // top-blowing condensing unit, common on small roofs
  up(
    'vrf',
    (b) => {
      b.ink(WHITE, H.steel).box(0, 0.06, 0, 0.98, 1.56, 0.76);
      b.ink(0x55595b, H.grille);
      face(
        b,
        [
          [-0.44, 0.7, 0.385],
          [0.44, 0.7, 0.385],
          [0.44, 1.5, 0.385],
          [-0.44, 1.5, 0.385],
        ],
        unit(0.9, 0.8),
      );
      face(
        b,
        [
          [0.44, 0.7, -0.385],
          [-0.44, 0.7, -0.385],
          [-0.44, 1.5, -0.385],
          [0.44, 1.5, -0.385],
        ],
        unit(0.9, 0.8),
      );
      b.ink(0x8d9192, H.fan);
      disc(b, 0, 1.63, 0, 0.34, 0.34, 14);
    },
    { range: 520, max: 3000, shade: 'box' },
  );
  up(
    'duct',
    (b) => {
      b.ink(W, H.metal).box(0, 0.35, 0, 1, 0.65, 1);
      b.ink(GREY, H.steel)
        .box(-0.497, 0.32, 0, 0.012, 0.71, 1.08)
        .box(0.497, 0.32, 0, 0.012, 0.71, 1.08)
        .box(0, 0, 0, 0.03, 0.35, 0.9);
    },
    { far: (b) => b.ink(W, H.metal).box(0, 0.35, 0, 1, 0.65, 1), shade: 'box' },
  );
  // rack of lagged pipes: 1 long, width 1 holds four
  up(
    'pipes',
    (b) => {
      const C = [0xb9bdbd, 0x3e6f9c, 0xb9bdbd, 0x8f4a34];
      for (let i = 0; i < 4; i++) {
        const r = 0.09 - (i % 2) * 0.03,
          z = -0.36 + i * 0.24;
        b.ink(C[i], H.pipe).rod([-0.5, 0.42, z], [0.5, 0.42, z], r, r, 7);
      }
      b.ink(GREY, H.steel).box(0, 0.26, 0, 0.05, 0.06, 1).box(0, 0, -0.44, 0.05, 0.28, 0.05).box(0, 0, 0.44, 0.05, 0.28, 0.05);
    },
    { range: 420, shade: 'box' },
  );
  // ribbed stainless water tank on its stand, radius and height 1
  up(
    'tank',
    (b) => {
      const p = [
        [0.2, 0.22],
        [0.92, 0.24],
      ];
      for (let i = 0; i < 5; i++) p.push([1, 0.28 + i * 0.125], [0.94, 0.34 + i * 0.125]);
      p.push([0.98, 0.9], [0.6, 0.97], [0.16, 0.99], [0.16, 1.02], [0.01, 1.02]);
      b.ink(W, H.metal).loft(p, 14);
      b.ink(GREY, H.steel).loft(
        [
          [0.95, 0.19],
          [0.95, 0.22],
          [0.1, 0.22],
        ],
        12,
      );
      for (let i = 0; i < 4; i++) {
        const x = Math.cos(i * 1.5708 + 0.785) * 0.85,
          z = Math.sin(i * 1.5708 + 0.785) * 0.85;
        b.rod([x, 0, z], [x, 0.2, z], 0.04, 0.04, 4);
      }
    },
    {
      range: 700,
      far: (b) =>
        b.ink(W, H.metal).loft(
          [
            [0.9, 0.05],
            [1, 0.27],
            [1, 0.88],
            [0.55, 0.98],
            [0.01, 1],
          ],
          9,
        ),
      shade: 'drum',
    },
  );
  up(
    'tankPlastic',
    (b) =>
      b.ink(W, H.plain).loft(
        [
          [0.9, 0],
          [1, 0.06],
          [1, 0.3],
          [0.95, 0.33],
          [1, 0.36],
          [1, 0.62],
          [0.95, 0.65],
          [0.98, 0.7],
          [0.72, 0.86],
          [0.3, 0.95],
          [0.3, 1],
          [0.01, 1],
        ],
        14,
      ),
    {
      range: 600,
      far: (b) =>
        b.ink(W, H.plain).loft(
          [
            [1, 0],
            [1, 0.7],
            [0.3, 0.96],
            [0.01, 1],
          ],
          8,
        ),
      shade: 'drum',
    },
  );
  // solar module on a tilted frame, 2 x 1 m; the slope faces z
  up(
    'solar',
    (b) => {
      b.ink(0x9aa0a4, H.solar);
      face(
        b,
        [
          [-1, 0.22, 0.5],
          [1, 0.22, 0.5],
          [1, 0.48, -0.5],
          [-1, 0.48, -0.5],
        ],
        unit(2.1, 1.02),
      );
      b.ink(GREY, H.steel);
      for (const x of [-0.7, 0.7])
        b.rod([x, 0, -0.45], [x, 0.46, -0.45], 0.02, 0.02, 3).rod([x, 0, 0.45], [x, 0.22, 0.45], 0.02, 0.02, 3);
    },
    { range: 900, max: 6000, shade: 'box' },
  );
  up(
    'bigDish',
    (b) => {
      b.ink(GREY, H.steel).rod([0, 0, 0], [0, 0.7, 0], 0.07, 0.05, 6);
      b.push().move(0, 0.95, 0).tilt(0.75);
      b.ink(W, H.white).loft(
        [
          [0.05, 0],
          [0.5, 0.07],
          [0.8, 0.2],
          [1, 0.34],
        ],
        20,
      );
      b.ink(GREY, H.steel);
      for (let i = 0; i < 3; i++) b.rod([Math.cos(i * 2.09) * 0.8, 0.2, Math.sin(i * 2.09) * 0.8], [0, 0.85, 0], 0.015, 0.015, 3);
      b.box(0, 0.82, 0, 0.1, 0.12, 0.1).pop();
    },
    {
      range: 700,
      far: (b) => {
        b.ink(GREY, H.steel).rod([0, 0, 0], [0, 0.9, 0], 0.07, 0.05, 4);
        b.push()
          .move(0, 0.95, 0)
          .tilt(0.75)
          .ink(W, H.white)
          .loft(
            [
              [0.05, 0],
              [0.55, 0.09],
              [1, 0.34],
            ],
            10,
          )
          .pop();
      },
      shade: 'drum',
    },
  );
  // lattice mast, 1 high; scale its width to between 0.6 and 1.6 m
  up(
    'mast',
    (b) => {
      for (let i = 0; i < 3; i++) {
        const a = i * 2.094,
          c = a + 2.094,
          A = [Math.cos(a) * 0.5, Math.sin(a) * 0.5],
          C = [Math.cos(c) * 0.5, Math.sin(c) * 0.5];
        b.ink(W, H.steel).rod([A[0], 0, A[1]], [A[0] * 0.25, 1, A[1] * 0.25], 0.07, 0.04, 4);
        b.ink(W, H.ladder);
        face(
          b,
          [
            [A[0], 0, A[1]],
            [C[0], 0, C[1]],
            [C[0] * 0.25, 1, C[1] * 0.25],
            [A[0] * 0.25, 1, A[1] * 0.25],
          ],
          unit(),
        );
      }
    },
    { range: 2600 },
  );
  // phone antennas round a pole
  up(
    'cell',
    (b) => {
      b.ink(GREY, H.steel).rod([0, 0, 0], [0, 4.6, 0], 0.06, 0.05, 6);
      for (let i = 0; i < 6; i++) {
        const a = i * 1.047,
          c = Math.cos(a),
          s = Math.sin(a);
        b.ink(GREY, H.steel).rod([0, 3.2, 0], [c * 0.75, 3.2, s * 0.75], 0.02, 0.02, 3);
        b.push()
          .move(c * 0.8, 2.6, s * 0.8)
          .turn(Math.PI / 2 - a)
          .ink(i % 3 ? 0xd7d9d6 : 0xc9ccc9, H.steel)
          .box(0, 0, 0, 0.26, i % 2 ? 1.9 : 1.4, 0.12)
          .pop();
      }
      b.ink(0x8a8d8f, H.steel).box(0.3, 0, 0, 0.6, 1.1, 0.5);
    },
    { range: 800 },
  );
  up('pole', (b) => b.ink(W, H.steel).rod([0, 0, 0], [0, 1, 0], 1, 0.45, 6), { range: 2600 });
  up(
    'turbine',
    (b) =>
      b.ink(ZINC, H.metal).loft(
        [
          [0.22, 0],
          [0.22, 0.3],
          [0.36, 0.42],
          [0.4, 0.56],
          [0.33, 0.7],
          [0.12, 0.78],
          [0.01, 0.79],
        ],
        12,
      ),
    {
      range: 420,
      far: (b) =>
        b.ink(ZINC, H.metal).loft(
          [
            [0.22, 0],
            [0.4, 0.56],
            [0.01, 0.79],
          ],
          7,
        ),
      shade: 'drum',
    },
  );
  up(
    'mushroom',
    (b) =>
      b.ink(W, H.steel).loft(
        [
          [0.3, 0],
          [0.3, 0.5],
          [0.52, 0.5],
          [0.5, 0.66],
          [0.24, 0.8],
          [0.01, 0.82],
        ],
        12,
      ),
    {
      range: 420,
      far: (b) =>
        b.ink(W, H.steel).loft(
          [
            [0.3, 0],
            [0.3, 0.5],
            [0.5, 0.6],
            [0.01, 0.82],
          ],
          7,
        ),
      shade: 'drum',
    },
  );
  up('hatch', (b) => b.ink(W, H.metal).box(0, 0, 0, 1, 0.45, 1).ink(0x223038, H.mirror).box(0, 0.45, 0, 0.9, 0.12, 0.9, 0.4), {
    range: 500,
    shade: 'box',
  });
  // roof crane for the window-cleaning cradle; the jib points along x and reaches 9 m
  up(
    'crane',
    (b) => {
      b.ink(W, H.steel).box(0, 0.25, 0, 3, 1.2, 2.2).box(0.2, 1.45, 0, 1.6, 2.2, 1.4);
      b.ink(DARK, H.steel).box(-1.1, 0, 0, 0.5, 0.3, 2.6).box(1.1, 0, 0, 0.5, 0.3, 2.6);
      b.push().move(0.4, 3.9, 0).tilt(0, 0.12);
      b.ink(W, H.ladder);
      for (const z of [-0.35, 0.35])
        face(
          b,
          [
            [-2, -0.4, z],
            [9, -0.4, z],
            [9, 0.4, z],
            [-2, 0.4, z],
          ],
          unit(11, 0.9),
        );
      b.ink(W, H.steel).box(3.5, 0.38, 0, 11, 0.08, 0.8).box(3.5, -0.46, 0, 11, 0.08, 0.8).box(-2.2, -0.7, 0, 1.2, 1.4, 1.2);
      b.pop();
    },
    { range: 1500 },
  );
  up(
    'parasol',
    (b) => {
      b.ink(W, H.cloth).loft(
        [
          [1.5, 2.15],
          [0.02, 2.75],
        ],
        8,
      );
      b.ink(0xc9c4b8, H.steel).rod([0, 0, 0], [0, 2.9, 0], 0.03, 0.03, 4);
      b.ink(0x6b4a2e, H.plain).loft(
        [
          [0.45, 0.72],
          [0.45, 0.76],
          [0.02, 0.76],
        ],
        10,
      );
      for (let i = 0; i < 3; i++) {
        const c = Math.cos(i * 2.1),
          s = Math.sin(i * 2.1);
        b.box(c * 0.85, 0, s * 0.85, 0.42, 0.45, 0.42).box(c * 1.03, 0.45, s * 1.03, 0.4, 0.4, 0.05);
      }
    },
    { range: 420, shade: 'drum', lift: 0.72 },
  );
  up(
    'lounger',
    (b) => {
      b.ink(0xe8e4da, H.plain).box(0, 0.28, 0.25, 0.62, 0.1, 1.3);
      b.push().move(0, 0.36, -0.4).tilt(0.6).box(0, 0, -0.35, 0.62, 0.08, 0.75).pop();
      b.ink(0x7a5534, H.plain).box(0, 0, 0, 0.5, 0.28, 1.5);
    },
    { range: 300, shade: 'box' },
  );
  // height 1: scale by the wanted height
  up(
    'palm',
    (b) => {
      b.ink(0x7a6a52, H.plain)
        .rod([0, 0, 0], [0.04, 0.55, 0.02], 0.022, 0.017, 6)
        .rod([0.04, 0.55, 0.02], [0, 0.84, 0], 0.017, 0.013, 6);
      b.ink(0x42702a, H.leaves);
      for (let i = 0; i < 11; i++) {
        const a = i * 0.571,
          c = Math.cos(a),
          s = Math.sin(a),
          t = i % 2 ? 0.06 : -0.03;
        const q = (r, y, w) => [
          [c * r - s * w, y, s * r + c * w],
          [c * r + s * w, y, s * r - c * w],
        ];
        const A = q(0.02, 0.84, 0.03),
          B = q(0.2, 0.97 + t, 0.05),
          C = q(0.38, 0.86 + t * 1.6, 0.03);
        face(
          b,
          [A[0], A[1], B[1], B[0]],
          [
            [-0.45, -0.4],
            [0.45, -0.4],
            [0.45, 0.2],
            [-0.45, 0.2],
          ],
        );
        face(
          b,
          [B[0], B[1], C[1], C[0]],
          [
            [-0.45, 0.2],
            [0.45, 0.2],
            [0.3, 0.75],
            [-0.3, 0.75],
          ],
        );
      }
    },
    { range: 700, shade: 'drum', lift: 0.8, slim: 0.6 },
  );
  up(
    'tree',
    (b) => {
      b.ink(0x5d4b3a, H.plain).rod([0, 0, 0], [0.01, 0.42, 0], 0.03, 0.02, 6);
      b.ink(W, H.leaves);
      for (const [x, y, z, r] of [
        [0, 0.72, 0, 0.3],
        [0.2, 0.58, 0.08, 0.22],
        [-0.17, 0.6, -0.12, 0.23],
        [0.02, 0.6, 0.2, 0.2],
        [-0.04, 0.86, -0.02, 0.2],
      ])
        leaves(b, x, y, z, r, 5, x * 9 + y);
    },
    { range: 900, shade: 'drum', lift: 0.42, slim: 0.85 },
  );
  up('shrub', (b) => leaves(b.ink(W, H.leaves), 0, 0.42, 0, 0.5, 6), { range: 420, max: 6000, shade: 'drum', slim: 0.7 });
  // balustrades for roof edges and terraces: 1 m long, 1 m high
  up(
    'fence',
    (b) => {
      b.ink(W, H.bars);
      face(
        b,
        [
          [-0.5, 0, 0],
          [0.5, 0, 0],
          [0.5, 1, 0],
          [-0.5, 1, 0],
        ],
        unit(),
      );
      b.ink(W, H.steel).box(0, 0.97, 0, 1, 0.05, 0.05);
    },
    { range: 260 },
  );
  up(
    'fenceGlass',
    (b) => {
      b.ink(0x9fb4b4, H.pane);
      face(
        b,
        [
          [-0.5, 0, 0],
          [0.5, 0, 0],
          [0.5, 1, 0],
          [-0.5, 1, 0],
        ],
        unit(),
      );
      b.ink(W, H.steel).box(0, 0.98, 0, 1, 0.04, 0.06).box(-0.5, 0, 0, 0.05, 0.98, 0.05);
    },
    { range: 320 },
  );
  // open truss that carries letters or a screen: 1 x 1, facing z, with raking struts behind
  up(
    'frame',
    (b) => {
      b.ink(W, H.ladder);
      face(
        b,
        [
          [-0.5, 0, 0],
          [0.5, 0, 0],
          [0.5, 1, 0],
          [-0.5, 1, 0],
        ],
        unit(),
      );
      face(
        b,
        [
          [-0.5, 0, -0.9],
          [0.5, 0, -0.9],
          [0.5, 1, 0],
          [-0.5, 1, 0],
        ],
        unit(),
      );
    },
    { range: 1300 },
  );
  up(
    'washing',
    (b) => {
      b.ink(GREY, H.steel)
        .rod([-1.5, 0, 0], [-1.5, 1.7, 0], 0.025, 0.025, 4)
        .rod([1.5, 0, 0], [1.5, 1.7, 0], 0.025, 0.025, 4)
        .rod([-1.5, 1.65, 0], [1.5, 1.65, 0], 0.008, 0.008, 3);
      const C = [0xe6e2d6, 0x7fa3c7, 0xd06a5a, 0xf0d080, 0x8fb79a, 0x33363e, 0xe8e4e0];
      for (let i = 0; i < 6; i++) {
        const x = -1.25 + i * 0.5,
          w = 0.2 + 0.04 * (i % 2),
          l = 0.6 + 0.35 * Math.abs(Math.sin(i * 1.9));
        b.ink(C[(i * 5) % 7], H.plain);
        face(
          b,
          [
            [x - w, 1.65 - l, 0.05],
            [x + w, 1.65 - l, -0.04],
            [x + w, 1.65, 0],
            [x - w, 1.65, 0],
          ],
          unit(),
        );
      }
    },
    { range: 300 },
  );
  up('block', (b) => b.ink(W, H.white).box(0, 0, 0, 1, 1, 1), { range: 1300, max: 4000, shade: 'box' });
  up('grilleBox', (b) => b.ink(W, H.grille).box(0, 0, 0, 1, 1, 1), { range: 1300, max: 2000, shade: 'box' });
  up('lampBox', (b) => b.ink(W, H.lamp).box(0, 0, 0, 1, 1, 1), { range: 900, max: 2000 });
}
