// Rama VIII Bridge: one inverted-Y pylon on the west bank with a golden lotus bud on top, 28 pairs of stays over the river and 28 single ones
// behind, a slim deck with lotus lamps, and round plazas at the pylon's feet.
import { S, mix, smooth, circle } from './mason.js';
import { bed } from './stayed.js';
import { park } from './park.js';
import { lines, between, sweep, along, spot, carriageway, slab, skin, railing, parapet, lamps, pier, footing } from './span.js';
const GOLD = 0xd9a441,
  CREAM = 0xe4dcc8,
  STONE = 0xcfc7b4,
  YELLOW = 0xd89b1c;
const TOP = 151, // where the mast ends and the bud begins
  JOIN = 69; // where the legs meet
const REACH = 28, // pairs of stays
  SPAN = 298;
// the two legs lean in with a slight bow, then run on as one mast
const legZ = (y) => 1.55 + 20.2 * (1 - Math.pow(Math.min(1, Math.max(0, y) / JOIN), 1.22));
export function* rama8(b) {
  // everything below counts from the western end, so the road that runs east comes first
  const [A, B] = lines('rama8').sort((p, q) => p.P[0][0] - q.P[0][0]),
    M = between(A, B, 6),
    at = M.near(-3783.2, 2751.9).s,
    fine = b.fine,
    s0 = 1,
    s1 = M.len - 1,
    end = Math.min(s1, at + SPAN);
  for (const L of [A, B]) carriageway(b, L);
  // ---- floodlights: from the ground up the legs, from the deck up the mast, and close under the bud ----
  const p = M.at(at),
    warm = [1, 0.72, 0.36];
  b.at(p.x, p.y, p.ang, 0);
  for (const z of [-1, 1])
    for (const x of [-1, 1]) {
      b.flood(x * 13, 1.5, z * 30, 2.0, 26, warm);
      b.flood(x * 11, 20, z * 13, 1.2, 26, warm);
      b.flood(x * 12, 62, z * 6, 1.0, 24, warm);
    }
  for (let i = 0; i < 4; i++)
    b.flood(Math.cos(i * 1.571 + 0.78) * 9, 140, Math.sin(i * 1.571 + 0.78) * 9, 3.4, 13, [1, 0.72, 0.3]);
  // ---- pylon ----
  const n = fine ? 4 : 1,
    Y = [];
  for (let y = 0; y < JOIN; y += fine ? 3 : 14) Y.push(y);
  Y.push(JOIN);
  const legL = (y) => mix(5.6, 4.7, y / JOIN),
    legW = (y) => mix(4.0, 3.1, y / JOIN);
  for (const z of [-1, 1]) {
    b.ink(CREAM, S.concrete).shade(0.95);
    skin(
      b,
      Y.map((y) => ({ y, P: slab(legL(y), legW(y), 0.7, n, 0, z * legZ(y)) })),
      { soft: 50 },
    );
    if (fine) {
      // a shallow raised band up the river and the city face of each leg, with a joint every pour
      b.ink(0xd8cfb8, S.concrete);
      for (const x of [-1, 1])
        skin(
          b,
          Y.filter((y) => y >= 6).map((y) => ({
            y,
            P: slab(0.36, legW(y) * 0.46, 0.08, 1, x * (legL(y) / 2 + 0.04), z * legZ(y)),
          })),
          { soft: 30, top: true, bottom: true },
        );
      b.ink(0xcdc4ae, S.concrete);
      for (let y = 9; y < JOIN - 4; y += 6)
        (b.push().move(0, y, z * legZ(y)),
          skin(
            b,
            [
              { y: -0.07, P: slab(legL(y) + 0.06, legW(y) + 0.06, 0.72, 2) },
              { y: 0.07, P: slab(legL(y) + 0.06, legW(y) + 0.06, 0.72, 2) },
            ],
            { soft: 50 },
          ),
          b.pop());
    }
    // the foot: a bell round the leg, like the foot of an elephant, with a gilded hem
    b.ink(STONE, S.granite);
    const F = [
      [1.62, 0],
      [1.6, 0.5],
      [1.42, 0.9],
      [1.3, 1.6],
      [1.22, 3],
      [1.13, 5],
      [1.04, 7],
    ];
    skin(
      b,
      (fine ? F : [F[0], F[3], F[6]]).map(([k, y]) => ({
        y,
        P: slab(legL(y) * k + 0.6, legW(y) * k + 0.6, 1.1, fine ? 5 : 2, 0, z * legZ(y)),
      })),
      { soft: 50 },
    );
    b.ink(GOLD, S.gold);
    skin(
      b,
      [
        [1.06, 7],
        [1.12, 7.15],
        [1.12, 7.6],
        [1.0, 7.8],
      ].map(([k, y]) => ({ y, P: slab(legL(y) * k + 0.35, legW(y) * k + 0.35, 1.0, fine ? 4 : 1, 0, z * legZ(y)) })),
      { soft: 50 },
    );
  }
  yield;
  // crossbeam under the deck
  b.ink(CREAM, S.concrete).shade(0.75);
  b.box(0, p.h - 5.6, 0, 4.2, 3.4, legZ(10) * 2 - 2, 1, '');
  // the mast
  b.shade(1);
  const mastL = (y) => mix(5.0, 3.6, (y - JOIN) / (TOP - JOIN)),
    mastW = (y) => mix(6.2, 3.5, Math.pow((y - JOIN) / (TOP - JOIN), 0.7)),
    My = [];
  for (let y = JOIN - 3; y <= TOP; y += fine ? 4 : 28) My.push(Math.max(y, JOIN - 3));
  if (My[My.length - 1] < TOP) My.push(TOP);
  b.ink(CREAM, S.concrete);
  skin(
    b,
    My.map((y) => ({ y, P: slab(mastL(Math.max(y, JOIN)), mastW(Math.max(y, JOIN)), 0.7, n) })),
    { soft: 50, top: true },
  );
  if (fine) {
    b.ink(0xcdc4ae, S.concrete);
    for (let y = JOIN + 2; y < TOP; y += 6.8)
      skin(
        b,
        [y - 0.07, y + 0.07].map((q) => ({ y: q, P: slab(mastL(y) + 0.06, mastW(y) + 0.06, 0.72, 3) })),
        { soft: 50 },
      );
    // the slots where the stays go in, front and back
    b.ink(0x8f8672, S.concrete).shade(0.6);
    for (const x of [-1, 1])
      for (const z of x > 0 ? [-1, 1] : [0])
        skin(
          b,
          My.filter((y) => y >= 78).map((y) => ({
            y,
            P: slab(0.2, 0.85, 0.05, 1, x * (mastL(y) / 2 + 0.02), z * mastW(y) * 0.24),
          })),
          { soft: 30, top: true, bottom: true },
        );
    b.shade(1);
  }
  yield;
  // the golden bud: collar, two rings of petals, glazed heart, finial
  const g = fine ? 28 : 12;
  b.ink(GOLD, S.gold);
  b.loft(
    [
      [2.4, TOP - 1.6],
      [2.9, TOP - 1.2],
      [2.9, TOP - 0.6],
      [2.45, TOP - 0.2],
      [2.6, TOP + 0.6],
      [3.25, TOP + 1.5],
      [3.3, TOP + 2],
      [2.7, TOP + 2.3],
    ],
    g,
  );
  b.ink(0xf0c25a, S.petal);
  b.loft(
    [
      [2.5, TOP + 2.2],
      [3.35, TOP + 4.2],
      [3.65, TOP + 6.4],
      [3.3, TOP + 9.2],
      [2.4, TOP + 12.2],
      [1.45, TOP + 14.6],
      [0.85, TOP + 16.4],
    ],
    g,
  );
  if (fine)
    for (const [k, r, y, h, w] of [
      [12, 2.9, TOP + 1.9, 5.2, 0.95],
      [12, 3.2, TOP + 3.6, 7.4, 0.85],
    ])
      b.round(k, () => petal(b, r, y, h, w), y > TOP + 3 ? Math.PI / 12 : 0);
  b.ink(GOLD, S.gold);
  b.loft(
    [
      [0.85, TOP + 16.3],
      [1.2, TOP + 16.7],
      [0.7, TOP + 17.2],
      [0.85, TOP + 17.7],
      [0.45, TOP + 18.2],
      [0.5, TOP + 18.7],
      [0.22, TOP + 19.6],
      [0.1, TOP + 23],
      [0, TOP + 25],
    ],
    fine ? 14 : 6,
  );
  yield;
  // ---- stays ----
  const lit = [1.9, 1.25, 0.42];
  for (let i = 0; i < REACH; i++) {
    const t = i / (REACH - 1),
      y = mix(82, TOP - 5, Math.pow(t, 0.86)),
      s = at + mix(20, SPAN - 9, t),
      q = M.at(s);
    for (const z of [-1, 1]) {
      const e = [q.x + q.t[1] * z * 13.75, q.h + 1.5, -(q.y - q.t[0] * z * 13.75)],
        T = b.world(mastL(y) / 2 - 0.1, y, z * mastW(y) * 0.24);
      b.push().at(0, 0, 0).stay(e, T, 0.095, YELLOW, lit, 0.5, 0.3).pop();
      if (fine) (b.push().at(0, 0, 0), socket(b, e, T), b.pop());
    }
    const r = M.at(at - mix(58, Math.min(at - 6, 171), t)),
      c = [r.x, r.h + 1.7, -r.y],
      T = b.world(-mastL(y) / 2 + 0.1, y, 0);
    b.push().at(0, 0, 0).stay(c, T, 0.12, YELLOW, lit, 0.5, 0.2).pop();
    if (fine) (b.push().at(0, 0, 0), socket(b, c, T, 1.25), b.pop());
  }
  yield;
  // ---- deck ----
  const half = (s) => M.half(s) + 4.6, // outer edge of the carriageways
    wide = (s) => mix(Math.max(half(s) + 0.6, 10), 14.6, smooth(at - 60, at - 25, s) * (1 - smooth(end + 2, end + 14, s))),
    step = fine ? 10 : 0,
    at8 = [];
  if (!fine) for (const s of [s0, at - 60, at - 25, at, at + 75, at + 150, at + 225, end + 2, end + 14, s1]) at8.push(s);
  const O = fine ? { step } : { at: at8 };
  // slab with a rounded fascia; under the river span steel girders, on land a concrete box
  b.ink(CREAM, S.concrete).shade(0.9);
  sweep(
    b,
    M,
    s0,
    s1,
    (s) => [
      [-wide(s), -0.3],
      [wide(s), -0.3],
      [wide(s) + 0.25, -0.4],
      [wide(s), -1.15],
      [wide(s) - 1.1, -1.25],
    ],
    O,
  );
  sweep(
    b,
    M,
    s0,
    s1,
    (s) => [
      [-wide(s) + 1.1, -1.25],
      [-wide(s), -1.15],
      [-wide(s) - 0.25, -0.4],
      [-wide(s), -0.3],
    ],
    O,
  );
  for (const l of [A, B]) bed(b, l, 1, l.len - 1, 0xc9c0aa);
  b.shade(0.5).ink(0xb8ae98, S.concrete);
  sweep(
    b,
    M,
    s0,
    s1,
    (s) => [
      [wide(s) - 1.1, -1.25],
      [wide(s) - 3.4, -2.6],
      [-wide(s) + 3.4, -2.6],
      [-wide(s) + 1.1, -1.25],
    ],
    { ...O, caps: false },
  );
  if (fine) {
    b.ink(0xa89c84, S.steel).shade(0.55);
    along(b, M, at + 6, end - 4, 6, (s) => {
      const w = wide(s);
      b.beam([0, -2.75, -w + 2.6], [0, -2.75, w - 2.6], 0.45, 0.5);
    });
    for (const z of [-9.4, 9.4])
      (b.ink(0xc9b98e, S.steel).shade(0.6),
        sweep(
          b,
          M,
          at + 4,
          end - 2,
          [
            [z - 0.4, -2.5],
            [z + 0.4, -2.5],
            [z + 0.4, -3.3],
            [z - 0.4, -3.3],
          ],
          { step: 20, closed: true },
        ));
  }
  b.shade(1);
  yield;
  // piers of the back spans and the two ends
  b.ink(STONE, S.concrete);
  for (const s of [at - 50, at - 100, at - 150])
    if (s > 6) spot(b, M, s, (q) => pier(b, { l: 2.2, w: 9, head: 15, top: -2.6, foot: -q.h, flare: 4, r: 0.8 }));
  for (const s of [end, Math.min(s1 - 3, end + 27)])
    spot(b, M, s, (q) => {
      for (const z of [-7, 7])
        (b.push().move(0, 0, z), pier(b, { l: 2.6, w: 3.4, head: 6.4, top: -2.6, foot: -q.h, flare: 4, r: 0.8 }), b.pop());
    });
  yield;
  // median between the carriageways: planting box behind the pylon, a barrier with a line of light over the river
  b.ink(0xd8d2c2, S.concrete);
  sweep(
    b,
    M,
    at - 20,
    s1,
    (s) => {
      const g = Math.max(0.22, M.half(s) - 4.6);
      return [
        [-g, 0],
        [-g * 0.6, 0.85],
        [g * 0.6, 0.85],
        [g, 0],
      ];
    },
    { step: fine ? 12 : 60 },
  );
  b.ink(0xcbc3ae, S.concrete);
  sweep(
    b,
    M,
    s0,
    at - 20,
    (s) => {
      const g = Math.max(0.3, M.half(s) - 4.7);
      return [
        [-g, 0],
        [-g, 0.75],
        [g, 0.75],
        [g, 0],
      ];
    },
    { step: fine ? 12 : 60 },
  );
  if (fine)
    (b.ink(0x3d5a26, S.hedge),
      sweep(
        b,
        M,
        s0,
        at - 22,
        (s) => {
          const g = Math.max(0.2, M.half(s) - 4.95);
          return [
            [-g, 0.75],
            [-g * 0.8, 1.25],
            [g * 0.8, 1.25],
            [g, 0.75],
          ];
        },
        { step: 8 },
      ));
  yield;
  // barriers, walkways, railings
  for (const z of [-1, 1]) {
    b.ink(0xd8d2c2, S.concrete);
    parapet(b, { at: (s) => shift(M, s, z * (half(s) + 0.22)), s: M.s }, s0, s1, 0, 0.42, 0.85, { step: fine ? 10 : 80 });
    if (!fine) continue;
    const E = { at: (s) => shift(M, s, z * (wide(s) - 0.28)), s: M.s };
    b.ink(0xc7b48c, S.paving);
    sweep(
      b,
      { at: (s) => shift(M, s, z * 12), s: M.s },
      at - 24,
      end + 2,
      [
        [-1.7, 0.14],
        [1.5, 0.14],
      ],
      { step: 20 },
    );
    railing(b, E, s0, s1, 0, 0.05, 1.25, 0xc99a35, { step: 10 });
    b.small((t) => {
      t.ink(GOLD, S.gold);
      along(t, E, s0 + 1, s1 - 1, 5, () =>
        t.box(0, 0, 0, 0.14, 1.3, 0.14, 1).loft(
          [
            [0.05, 1.3],
            [0.13, 1.42],
            [0.11, 1.54],
            [0, 1.72],
          ],
          6,
        ),
      );
    });
  }
  yield;
  // lotus lamps on the river edge of the walkways
  for (const z of [-1, 1])
    along(b, M, at - 40, end - 8, 25, (s) => {
      b.small((t) => t.put(lamps().lotus, 0, 0, z * (wide(s) - 0.75), { c: GOLD, s: 1.15 }));
      b.halo(0, 7, z * (wide(s) - 0.75), 0.7);
    });
  yield;
  plaza(b, M, at);
  park(b);
}
// a point beside the path, as Path.at gives it
export const shift = (M, s, u) => {
  const p = M.at(s);
  return { ...p, x: p.x + p.t[1] * u, y: p.y - p.t[0] * u };
};
// petal of a lotus leaning on a round body: radius r at its foot, height h, half width w
function petal(b, r, y, h, w) {
  const f = (u, v) => {
    const x = (u - 0.5) * 2,
      wd = w * Math.pow(Math.sin(Math.PI * Math.min(1, 0.18 + v * 0.82)), 0.75) * (1 - 0.1 * v),
      out = r + 0.25 + 1.05 * Math.sin(v * 1.9) - 0.7 * v * v - 0.35 * x * x;
    return [out, y + h * v, -x * wd];
  };
  b.sheet(f, 4, 6, (u, v) => [u * w * 2, v * h]);
}
// collar and tube where a stay enters the deck
function socket(b, a, c, k = 1) {
  const d = [c[0] - a[0], c[1] - a[1], c[2] - a[2]],
    l = Math.hypot(...d),
    q = (t) => a.map((v, i) => v + (d[i] / l) * t);
  b.ink(0xb98a2c, S.steel).rod(q(-1.7), q(1.6 * k), 0.21 * k, 0.19 * k, 8);
  b.ink(0x2a2620, S.steel).rod(q(1.6 * k), q(2.0 * k), 0.17 * k, 0.13 * k, 8);
}
function plaza(b, M, at) {
  const p = M.at(at),
    fine = b.fine;
  b.at(p.x, p.y, p.ang, 0);
  for (const z of [-1, 1]) {
    b.push().move(0, 0, z * legZ(0));
    const n = fine ? 40 : 14;
    // two round steps and rings of paving
    b.ink(0xbcae96, S.granite).loft(
      [
        [12.4, 0],
        [12.4, 0.3],
        [12, 0.3],
        [12, 0.6],
      ],
      n,
    );
    for (const [r0, r1, c] of [
      [0, 7, 0xd2c4a6],
      [7, 7.7, 0x8e4a35],
      [7.7, 11, 0xc9bca2],
      [11, 12, 0x9c8e78],
    ])
      b.ink(c, S.paving).loft(
        [
          [r1, 0.6],
          [r0, 0.6],
        ],
        n,
      );
    if (fine) {
      b.ink(0x4a7030, S.hedge);
      for (let k = 0; k < 4; k++)
        b.loft(
          [
            [10.4, 0.6],
            [10.4, 1.15],
            [9.2, 1.15],
            [9.2, 0.6],
          ],
          8,
          { arc: [k * 1.571 + 0.3, k * 1.571 + 1.27], ends: true },
        );
      b.small((t) =>
        t.round(
          8,
          () => {
            t.put(lamps().bowl, 11.4, 0.6, 0, { c: GOLD });
          },
          0.39,
        ),
      );
    }
    for (let i = 0; i < 8; i++) b.halo(Math.cos(i * 0.785 + 0.39) * 11.4, 4.8, Math.sin(i * 0.785 + 0.39) * 11.4, 0.35);
    b.pop();
  }
}
export { circle, footing };
