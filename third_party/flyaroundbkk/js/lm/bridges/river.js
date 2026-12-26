// The older bridges of the Chao Phraya, from Rama VII down to Rama III: haunched girders on piers in the stream, two bridges of riveted trusses,
// the elevated railway beside the Taksin Bridge, a garden between the two roads of Phra Pok Klao.
import {
  S,
  mix,
  clamp,
  lines,
  sweep,
  along,
  spot,
  slab,
  skin,
  carriageway,
  pair,
  girder,
  bed,
  kerbs,
  piers,
  lights,
  shift,
} from './stayed.js';
import { footing, railing, stations, lamps } from './span.js';
import { truss } from './truss.js';
import { landings } from './landing.js';
import { bush, youngLeaves, youngTree } from './green.js';
const STONE = 0xc9c1b0,
  WARM = [1, 0.7, 0.36],
  COOL = [0.78, 0.9, 1];
const line = (b, M, s0, s1, u, h, rgb, k = 1) => {
  // thin line of light along the edge of a deck
  const w = typeof u === 'function' ? u : () => u;
  b.ink(0xe8e4da, S.led).shine(rgb.map((v) => v * k));
  sweep(
    b,
    M,
    s0,
    s1,
    (s) => [
      [w(s), h + 0.07],
      [w(s), h - 0.07],
    ],
    { step: b.fine ? 14 : 0 },
  );
  b.shine(null);
};
// depth of a girder that deepens towards its piers
const haunch =
  (P, reach, thin, deep, pow = 1.9) =>
  (s) => {
    const d = Math.min(...P.map((p) => Math.abs(p - s)));
    return thin + (deep - thin) * Math.pow(Math.max(0, 1 - d / reach), pow);
  };
// stations that follow the haunches closely
const steps = (b, M, s0, s1, P) => {
  if (b.fine) return stations(M, s0, s1, 7);
  const q = new Set([s0, s1]);
  for (const p of P) for (const d of [-26, 0, 26]) if (p + d > s0 && p + d < s1) q.add(p + d);
  return [...q].sort((a, c) => a - c);
};
// wall pier in the stream with a round nose at both ends, on its pile cap
function stream(b, h, D, w, o = {}) {
  const { l = 3.2, nose = 0.48, colour = STONE, cap = 5, head = w } = o,
    f = b.fine,
    foot = -h;
  b.ink(colour, S.concrete);
  if (!f) return b.box(0, foot - 3, 0, l, h + 3 - D, w, 1, 'bt').box(0, foot - 3, 0, l + cap, 4, w + cap, 1);
  const y1 = -D + 0.3,
    lev = [
      [foot - 3, 0],
      [foot + 2, 0],
      [Math.min(y1 - 1.4, foot + 3), 0.1],
      [y1 - 0.5, 1],
      [y1, 1],
    ];
  skin(
    b,
    lev.map(([y, k]) => ({ y, P: slab(l, mix(w, head, k), l * nose, 6) })),
    { soft: 50 },
  );
  b.push().move(0, foot, 0);
  footing(b, l + cap, w + cap, -3.5, 0.9, { round: 0.48 });
  b.shade(0.9);
  footing(b, l + cap * 0.55, w + cap * 0.6, 0.9, 1.5, { round: 0.48 });
  // rubber fenders where boats might touch
  b.shade(1).ink(0x23231f, S.steel);
  for (const z of [-1, 1])
    for (const x of [-0.5, 0.5])
      b.rod([x * l, -1.2, z * ((w + cap) / 2 + 0.05)], [x * l, 0.7, z * ((w + cap) / 2 + 0.05)], 0.22, 0.22, 6);
  b.pop();
}
const upward = (b, h, w, rgb, k = 1.6) => {
  for (const x of [-1, 1]) for (const z of [-0.36, 0.36]) b.flood(x * 7, -h + 1.4, z * w, k, 11, rgb);
};
// Bridge with two roads on two girders, or on one. P: places of the piers in the river along the middle line; gap: leave the middle open
function* twoRoads(b, L, M, P, o) {
  const { thin = 2.2, deep = 5, reach = 40, colour = STONE, light = WARM, every = 32, edge = 0xaeb4b4 } = o;
  for (const s of P) spot(b, M, s, (p) => upward(b, p.h, 2 * M.half(s) + 11, light));
  const D = haunch(P, reach, thin, deep);
  for (const l of [M.A, M.B]) {
    // each road keeps its own direction; the piers are measured along the middle line
    const sp = P.map((s) => {
        const p = M.at(s);
        return l.near(p.x, p.y).s;
      }),
      Dl = haunch(sp, reach, thin, deep),
      W = l.w / 2 + 0.75,
      at = steps(b, l, 0.5, l.len - 0.5, sp);
    girder(b, l, 0.5, l.len - 0.5, W, Dl, { colour, web: 0.72, at });
    kerbs(b, l, L, 0.5, l.len - 0.5, { colour: o.kerb || 0xcfc8b9, rail: edge });
    // on the side away from the other road: railing of the footway and a line of light
    const mid = M.at(M.len / 2),
      side = Math.sign(l.near(mid.x, mid.y).u) || 1,
      wet = [Math.max(0.5, Math.min(...sp) - 60), Math.min(l.len - 0.5, Math.max(...sp) + 60)];
    const out = -side;
    if (o.walk) {
      // footway on brackets beyond the barrier, with a railing of its own
      const E = shift(l, out * W),
        P = [
          [-0.1, -0.9],
          [-0.1, 0.14],
          [o.walk, 0.14],
          [o.walk, -0.3],
          [0.2, -1.1],
        ].map(([u, h]) => [u * out, h]);
      b.ink(o.kerb || 0xcfc8b9, S.concrete);
      sweep(b, E, 0.5, E.len - 0.5, out > 0 ? P : P.reverse(), { step: b.fine ? 16 : 0 });
      if (b.fine) railing(b, E, 0.5, E.len - 0.5, out * (o.walk - 0.12), 0.14, 1.2, edge, { step: 16 });
    }
    line(b, l, ...wet, out * (W + (o.walk || 0) + 0.07), o.walk ? -0.1 : -0.42, light, 1.5);
    yield;
    // piers on land
    const lo = Math.min(...sp) - (o.first || 40),
      hi = Math.max(...sp) + (o.first || 40);
    if (lo > 20) piers(b, l, [], 1, lo, every, { low: 3, w: l.w * 0.55, head: l.w * 0.72, top: -thin });
    if (hi < l.len - 20) piers(b, l, [], hi, l.len - 1, every, { low: 3, w: l.w * 0.55, head: l.w * 0.72, top: -thin });
    lights(b, l, 14, l.len - 14, o.lamp || 32, -side * (l.w / 2 + 0.28), 'single', o.post || 0xa9aeab);
  }
  yield;
  // piers in the stream, one under both roads or a pair on one pile cap
  for (const s of P)
    spot(b, M, s, (p) => {
      const h = M.half(s);
      if (o.pairs)
        for (const z of [-1, 1]) {
          b.push().move(0, 0, z * h);
          stream(b, p.h, D(s), 9, { l: o.l, colour, cap: 4 });
          b.pop();
        }
      else stream(b, p.h, D(s), 2 * h + 9, { l: o.l, colour });
    });
}
const mids = (M, x, y, ...d) => {
  const m = M.near(x, y).s;
  return d.map((v) => m + v);
};
// ---- Phra Pin Klao, 1973: three spans of prestressed concrete ----
export function* pinklao(b) {
  const L = lines('pinklao');
  for (const l of L) carriageway(b, l);
  const M = pair(L, -4310, 1905),
    P = mids(M, -4314, 1911, -55, 55);
  yield* twoRoads(b, L, M, P, { thin: 2.1, deep: 6.2, reach: 46, first: 70, l: 3.6, light: WARM, walk: 2.7 });
  yield;
  // a landing beside each pier, downstream
  for (const s of P)
    spot(b, M, s, (p) => {
      const z = p.t[1] < 0 ? 1 : -1;
      b.ink(0xd6d0c2, S.concrete).box(0, -p.h - 3, z * 14.5, 13, 4.4, 11, 1, 'b');
      if (!b.fine) return;
      b.ink(0x2a2c2e, S.smooth);
      for (const x of [-5, -1.7, 1.7, 5]) b.box(x, -p.h - 1.5, z * 20.1, 0.5, 2.6, 0.3, 1);
    });
  middle(b, M, 6, M.len - 6);
}
// low divider between two roads that lie side by side
function middle(b, M, s0, s1, colour = 0xbdb6a8) {
  if (!b.fine) return;
  b.ink(colour, S.concrete);
  sweep(
    b,
    M,
    s0,
    s1,
    (s) => {
      const w = Math.max(0.25, M.half(s) - 5.15);
      return [
        [-w, -0.3],
        [-w, 0.22],
        [w, 0.22],
        [w, -0.3],
      ];
    },
    { step: 14 },
  );
}
// ---- Rama VII ----
export function* rama7(b) {
  const L = lines('rama7');
  for (const l of L) carriageway(b, l);
  const M = pair(L, -1865, 7678),
    P = mids(M, -1865, 7678, -60, 60);
  yield* twoRoads(b, L, M, P, {
    thin: 2.2,
    deep: 5.4,
    reach: 50,
    first: 70,
    l: 3.4,
    light: COOL,
    kerb: 0xc58f7f,
    edge: 0xb98376,
  });
  yield;
  middle(b, M, 6, M.len - 6);
}
// ---- Phra Pok Klao, 1984, with the park that was laid on the unused deck between its roads ----
export function* pokklao(b) {
  const L = lines('pokklao');
  for (const l of L) carriageway(b, l);
  const M = pair(L, -3478, -638),
    P = mids(M, -3478, -638, -50, 50);
  yield* twoRoads(b, L, M, P, { thin: 2.2, deep: 5.2, reach: 44, first: 62, l: 3.4, light: [0.62, 1, 0.78] });
  yield;
  const f = b.fine,
    c = M.near(-3478, -638).s,
    s0 = Math.max(4, c - 140),
    s1 = Math.min(M.len - 4, c + 140),
    W = (s) => clamp(M.half(s) - 6.1, 1.2, 6),
    up = 0.55; // the garden lies a little above the roads
  girder(b, M, s0, s1, W, haunch(P, 44, 2, 4.4), { colour: STONE, web: 0.7, at: steps(b, M, s0, s1, P) });
  b.ink(0xb9ab93, S.paving);
  sweep(
    b,
    M,
    s0,
    s1,
    (s) => [
      [-W(s), up],
      [W(s), up],
    ],
    { step: f ? 8 : 40 },
  );
  b.ink(0xcac3b4, S.concrete);
  for (const z of [-1, 1])
    sweep(
      b,
      M,
      s0,
      s1,
      (s) =>
        z > 0
          ? [
              [W(s), up],
              [W(s), -0.6],
            ]
          : [
              [-W(s), -0.6],
              [-W(s), up],
            ],
      { step: f ? 8 : 40 },
    );
  // beds on alternating sides of a winding walk
  const bed_ = (s, side) => 0.5 + 0.5 * Math.sin((s - s0) / 17 + (side > 0 ? 0 : Math.PI));
  for (const z of [-1, 1]) {
    const inner = (s) => z * mix(W(s) * 0.62, W(s) * 0.12, bed_(s, z));
    b.ink(0x5f7f38, S.hedge);
    sweep(
      b,
      M,
      s0 + 3,
      s1 - 3,
      (s) => {
        const a = inner(s),
          e = z * (W(s) - 0.35),
          [l, r] = z > 0 ? [a, e] : [e, a],
          y = up + 0.55 + 0.3 * Math.sin(s * 0.31 + z);
        return [
          [l, up],
          [l + 0.12, y],
          [r - 0.12, y],
          [r, up],
        ];
      },
      { step: f ? 5 : 40 },
    );
    if (f) {
      b.ink(0xe0d8c6, S.smooth);
      sweep(
        b,
        M,
        s0 + 3,
        s1 - 3,
        (s) => {
          const a = inner(s) - z * 0.16;
          return [
            [a - 0.16, up],
            [a - 0.16, up + 0.42],
            [a + 0.16, up + 0.42],
            [a + 0.16, up],
          ];
        },
        { step: 5 },
      );
      railing(
        b,
        shift(M, (s) => z * (W(s) - 0.12)),
        s0,
        s1,
        0,
        up,
        up + 1.25,
        0xe6e6e0,
        { step: 14 },
      );
    }
  }
  yield;
  // young trees at an uneven beat, flowering bushes between them, low lamps
  let i = 0;
  const any = (n) => Math.abs(Math.sin(n * 57.3 + 1.7) * 9731.3) % 1;
  if (f)
    along(b, M, s0 + 5, s1 - 5, 2.3, (s) => {
      i++;
      const z = (any(i) > 0.5 ? 1 : -1) * W(s) * (0.55 + 0.3 * any(i + 40));
      b.small((t) => t.put(bush(Math.floor(any(i + 9) * 6)), 0, up + 0.42, z, { a: i, s: 0.75 + 0.8 * any(i + 3) }));
    });
  i = 0;
  along(b, M, s0 + 8, s1 - 8, 9, (s) => {
    const z = (i++ % 2 ? 1 : -1) * W(s) * (0.5 + 0.24 * any(i)),
      k = 0.72 + 0.5 * any(i + 20);
    if (f) {
      const x = (any(i + 5) - 0.5) * 5,
        o = { a: any(i + 60) * 6.28, s: k };
      b.put(youngTree(i % 5), x, up + 0.4, z, o).small((t) => t.put(youngLeaves(i % 5), x, up + 0.4, z, o));
    } else
      b.ink(0x4b6d2c, S.hedge).loft(
        [
          [0, up + 1.8],
          [1.4 * k, up + 2.9],
          [0, up + 4.6 * k],
        ],
        4,
        { x: (any(i + 5) - 0.5) * 5, z, soft: 70 },
      );
    b.flood(0, up + 0.8, z * 0.4, 0.9, 3.4, [1, 0.85, 0.5]);
    b.small((t) => t.put(lamps().bowl, 2.5, up, -z * 0.75, { c: 0x3c4240, s: 0.72 }));
    if (i % 2) b.halo(2.5, up + 3, -z * 0.75, 0.4);
  });
}
// ---- Taksin, 1982, and the elevated railway of 1999 between its roads ----
export function* taksin(b) {
  const L = lines('taksin'),
    R = L.filter((l) => l.c === 2),
    T = L.filter((l) => l.c === 9),
    f = b.fine;
  for (const l of L) carriageway(b, l);
  const M = pair(R, -2010, -2800),
    P = mids(M, -2008, -2801, -46, 46),
    ends = mids(M, -2008, -2801, -112, 112);
  yield* twoRoads(b, R, M, [ends[0], ...P, ends[1]], {
    thin: 2,
    deep: 4.4,
    reach: 34,
    first: 36,
    l: 3,
    light: COOL,
    pairs: true,
  });
  yield;
  // railway: one trough for two tracks, on columns that stand between the roads
  const K = pair(
      T.filter((l) => l.len > 200),
      -2012,
      -2797,
    ),
    solo = T.find((l) => l.len > 60 && l.len < 200),
    top = 19,
    cols = [],
    m = K.near(-2008, -2797).s;
  for (let s = m - 46; s > 4; s -= 33) cols.push(s);
  for (let s = m + 46; s < K.len - 4; s += 33) cols.push(s);
  const trough = (Q, s0, s1, w, D, at) => {
    const O = at ? { at } : { step: f ? 12 : 0 };
    b.ink(0xc5c0b4, S.concrete);
    if (!f)
      return sweep(
        b,
        Q,
        s0,
        s1,
        (s) => [
          [w(s) + 0.3, 1.05],
          [w(s) * 0.5, -D(s)],
          [-w(s) * 0.5, -D(s)],
          [-w(s) - 0.3, 1.05],
        ],
        O,
      );
    sweep(
      b,
      Q,
      s0,
      s1,
      (s) => [
        [w(s), 1.05],
        [w(s) + 0.22, 1.05],
        [w(s) + 0.3, -0.5],
        [w(s) * 0.62, -1],
        [w(s) * 0.5, -D(s)],
        [-w(s) * 0.5, -D(s)],
        [-w(s) * 0.62, -1],
        [-w(s) - 0.3, -0.5],
        [-w(s) - 0.22, 1.05],
        [-w(s), 1.05],
      ],
      O,
    );
    b.shade(0.8);
    sweep(
      b,
      Q,
      s0,
      s1,
      (s) => [
        [-w(s), 1.05],
        [-w(s), -0.05],
        [w(s), -0.05],
        [w(s), 1.05],
      ],
      O,
    );
    b.shade(1);
    railing(
      b,
      shift(Q, (s) => w(s) + 0.1),
      s0,
      s1,
      0,
      1.05,
      1.75,
      0x9aa0a0,
      { step: 14 },
    );
    railing(
      b,
      shift(Q, (s) => -w(s) - 0.1),
      s0,
      s1,
      0,
      1.05,
      1.75,
      0x9aa0a0,
      { step: 14 },
    );
    // plinths and power rail
    b.ink(0x8f8a80, S.concrete);
    for (const z of Q === K ? [-1, 1] : [0])
      for (const e of [-0.72, 0.72])
        sweep(
          b,
          shift(Q, (s) => z * K.half(s) + e),
          s0,
          s1,
          [
            [-0.26, 0],
            [-0.26, 0.2],
            [0.26, 0.2],
            [0.26, 0],
          ],
          { step: 14 },
        );
    b.ink(0x6d5a4c, S.steel);
    for (const z of Q === K ? [-1, 1] : [0])
      for (const e of [-0.72, 0.72])
        sweep(
          b,
          shift(Q, (s) => z * K.half(s) + e),
          s0,
          s1,
          [
            [-0.04, 0.2],
            [-0.04, 0.36],
            [0.04, 0.36],
            [0.04, 0.2],
          ],
          { step: 14 },
        );
  };
  const D = haunch([m - 46, m + 46], 40, 2.3, 4.6);
  trough(K, 0.5, K.len - 0.5, (s) => K.half(s) + 2.3, D, steps(b, K, 0.5, K.len - 0.5, [m - 46, m + 46]));
  if (solo)
    trough(
      solo,
      0.5,
      solo.len - 0.5,
      () => 2.45,
      () => 2.1,
    );
  yield;
  const column = (Q, s) =>
    spot(b, Q, s, () => {
      const d = D(s),
        deck = top - 7.5;
      b.flood(4, -deck, 0, 1.3, 9, COOL).flood(-4, -deck, 0, 1.3, 9, COOL);
      b.ink(0xc5c0b4, S.concrete);
      if (!f) return b.box(0, -top - 2, 0, 2.5, top + 2 - d, 3, 1, 'bt');
      const wet = Math.abs(Q.at(s).x + 2008) < 116;
      skin(
        b,
        [
          [-top - (wet ? 2 : 0), 2.6, 3],
          [-d - 4, 2.4, 2.8],
          [-d - 1.2, 2.7, 4.6],
          [-d, 2.7, 4.9],
        ].map(([y, a, c]) => ({ y, P: slab(a, c, 0.6, f ? 4 : 1) })),
        { soft: 50, top: true },
      );
      if (wet) (b.push().move(0, -top, 0), footing(b, 7.5, 10, -3, 1, { round: 0.4 }), b.pop());
    });
  for (const s of cols) column(K, s);
  if (solo) for (const s of [12, solo.len - 12]) column(solo, s);
}
// ---- Memorial Bridge, 1932: two arched trusses and between them a bascule span, closed for good; two white pylons at its western end ----
const GREEN = 0x6b8577;
export function* memorial(b) {
  const [L] = lines('memorial'),
    f = b.fine;
  carriageway(b, L);
  const at = (x, y) => L.near(x, y).s,
    s = [at(-3547, -512), at(-3572, -572), at(-3594, -640), at(-3616, -706)].sort((p, q) => p - q);
  const [a, c, d, e] = s, // from the west bank to the city
    W = 8.1; // edge of the footways
  for (const q of [c, d]) spot(b, L, q, (p) => upward(b, p.h, 20, [0.75, 1, 0.8], 1.9));
  for (const q of [(a + c) / 2, (d + e) / 2])
    spot(b, L, q, () => {
      for (const x of [-22, 0, 22]) for (const z of [-1, 1]) b.flood(x, 1.4, z * 3.2, 1.5, 7, [1, 0.8, 0.45]);
    });
  // deck: cross girders on plate girders; the middle span grows deeper towards its piers
  const deep = (q) => (q > c && q < d ? mix(1.7, 3.4, Math.pow(Math.abs((q - (c + d) / 2) / ((d - c) / 2)), 2)) : 1.6);
  b.ink(GREEN, S.steel).shade(0.8);
  const St = f ? stations(L, a, e, 5) : [a, c, (c + d) / 2, d, e];
  sweep(
    b,
    L,
    a,
    e,
    (q) => [
      [-W, -0.28],
      [W, -0.28],
      [W, -0.75],
      [W - 1.6, -1],
      [W - 1.7, -deep(q)],
      [-W + 1.7, -deep(q)],
      [-W + 1.6, -1],
      [-W, -0.75],
    ],
    { at: St, closed: true },
  );
  bed(b, L, a, e, 0xa7a294);
  if (f) {
    b.ink(0x8f8b7f, S.paving);
    for (const z of [-1, 1])
      sweep(
        b,
        L,
        a,
        e,
        z > 0
          ? [
              [5.3, 0.2],
              [W - 0.1, 0.2],
            ]
          : [
              [-W + 0.1, 0.2],
              [-5.3, 0.2],
            ],
        { step: 12 },
      );
    b.ink(GREEN, S.steel).shade(0.6);
    along(b, L, a + 2, e - 2, 4, () => b.beam([0, -1.25, -W + 0.3], [0, -1.25, W - 0.3], 0.3, 0.7));
    b.shade(1);
    for (const z of [-1, 1]) railing(b, L, a, e, z * (W - 0.12), 0.2, 1.4, 0x7d9486, { step: 12 });
  }
  line(b, L, a, e, W + 0.05, -0.5, [0.7, 1, 0.75], 1.6);
  line(b, L, a, e, -W - 0.05, -0.5, [0.7, 1, 0.75], 1.6);
  yield;
  for (const [p, q] of [
    [a, c - 5],
    [d + 5, e],
  ]) {
    truss(b, L, p, q, {
      n: 9,
      w: 5.5,
      h: (t) => 5.4 + 4 * Math.sin(Math.PI * clamp(t, 0, 1)),
      colour: GREEN,
      inset: 0,
      chord: 0.52,
    });
    yield;
  }
  // river piers: broad, of pale stone, with two watch-houses above the road
  for (const q of [c, d])
    spot(b, L, q, (p) => {
      stream(b, p.h, 2.4, 19, { l: 8.5, nose: 0.34, colour: 0xcfc7b4, cap: 4 });
      for (const z of [-1, 1]) house(b, 0, z * 10.6);
      b.ink(0xcfc7b4, S.marble);
      for (const z of [-1, 1]) b.box(0, -2.6, z * 10.6, 7.2, 2.8, 5, 1, '');
    });
  yield;
  // approaches: solid walls, then a low viaduct
  for (const [p, q] of [
    [0.5, a],
    [e, L.len - 0.5],
  ]) {
    girder(b, L, p, q, W, 1.6, { colour: 0xcfc7b4, web: 0.9 });
    kerbs(b, L, [L], p, q, { rail: 0x7d9486 });
  }
  along(b, L, 10, L.len - 10, 24, () => {
    for (const z of [-1, 1]) {
      b.small((t) => t.put(lamps().bowl, 0, 0.6, z * 6.4, { c: 0x3f5a4c, s: 1.15 }));
      b.halo(0, 5.4, z * 6.4, 0.6);
    }
  });
  yield;
  // a pair of pylons at either end
  const ang = L.at(L.near(-3612, -719).s).ang;
  for (const [x, y] of [
    [-3628, -711.6],
    [-3603.4, -721],
    [-3550.8, -484.5],
    [-3529.2, -492.5],
  ]) {
    b.push().at(x, y, ang, 0);
    pylon(b);
    b.pop();
  }
  yield;
  landings(b);
}
// small stone house of the bridge guards on a pier
function house(b, x, z) {
  const f = b.fine;
  b.push().move(x, 0.2, z);
  b.ink(0xd9d2c0, S.marble).box(0, 0, 0, 4.2, 3.4, 3.4, 1);
  b.box(0, 3.4, 0, 4.9, 0.35, 4.1, 1, '').ink(0x6b8577, S.copper).box(0, 3.75, 0, 4.4, 1.3, 3.6, 0.25);
  if (f) {
    b.ink(0x6b4a30, S.glass).shine([1, 0.72, 0.4]);
    for (const k of [-1, 1]) {
      b.box(k * 2.08, 1.1, 0, 0.12, 1.5, 1.6, 1, '');
      b.box(0, 1.1, k * 1.68, 2.2, 1.5, 0.12, 1, '');
    }
    b.shine(null);
  }
  b.pop();
}
// tapering white pylon 24 m high on a walled terrace: x along the road, z across
function pylon(b) {
  const f = b.fine,
    white = 0xe9e4d8;
  for (const x of [-1, 1]) for (const z of [-1, 1]) b.flood(x * 7.6, 0.6, z * 6.4, 1.1, 11, [1, 0.8, 0.5]);
  b.ink(0xcfc7b4, S.marble).box(0, 0, 0, 12.6, 1.2, 7.8, 0.985);
  if (f) {
    b.ink(white, S.marble);
    b.mould(
      [
        [-6.15, -3.75],
        [6.15, -3.75],
        [6.15, 3.75],
        [-6.15, 3.75],
      ],
      [
        [0, 1.2],
        [0, 1.9],
        [0.12, 1.95],
        [0.12, 2.1],
        [-0.35, 2.1],
        [-0.35, 1.2],
      ],
      { closed: true },
    );
  }
  b.box(0, 1.2, 0, 11, 0.6, 6.2, 0.98);
  const lev = [
    [1.8, 10.4, 5.7],
    [3, 10, 5.4],
    [3.2, 9.5, 5],
    [20.4, 4.4, 3.3],
    [20.8, 4.9, 3.8],
    [21.4, 4.9, 3.8],
    [21.7, 4.2, 3.1],
    [23.4, 3.8, 2.8],
    [24.4, 2.4, 1.8],
  ];
  b.ink(white, S.marble);
  skin(
    b,
    (f ? lev : [lev[0], lev[3], lev[7], lev[8]]).map(([y, l, w]) => ({ y, P: slab(l, w, 0.12, 1) })),
    { soft: 20, top: true },
  );
  if (!f) return;
  // a tall sunk panel with three ribs on both broad sides
  b.shade(0.72).ink(0xd8d1c1, S.marble);
  for (const z of [-1, 1]) {
    const at = (h, x) => [x * mix(9.1, 4.4, (h - 3.2) / 17.2) * 0.31, h, z * (mix(5, 3.3, (h - 3.2) / 17.2) / 2 + 0.03)],
      q = [at(4.6, -1), at(4.6, 1), at(18.8, 1), at(18.8, -1)];
    b.quad(...(z > 0 ? q : [q[1], q[0], q[3], q[2]]));
  }
  b.shade(1).ink(white, S.marble);
  for (const z of [-1, 1])
    for (const x of [-1, 0, 1]) {
      const e = (h) => [x * mix(9.1, 4.4, (h - 3.2) / 17.2) * 0.31, h, z * (mix(5, 3.3, (h - 3.2) / 17.2) / 2 + 0.06)];
      b.beam(e(4.6), e(18.8), 0.34, 0.26);
    }
}
// ---- Krung Thon, 1958: six arched trusses in a row ----
export function* krungthon(b) {
  const [L] = lines('krungthon'),
    f = b.fine,
    IRON = 0xc9cfc4;
  carriageway(b, L);
  const e0 = L.near(-3245, 4101).s,
    e1 = L.near(-2908, 3944).s,
    [a, z1] = [Math.min(e0, e1), Math.max(e0, e1)],
    P = Array.from({ length: 7 }, (_, i) => a + ((z1 - a) * i) / 6),
    W = 9.4;
  for (let i = 0; i < 6; i++)
    spot(b, L, (P[i] + P[i + 1]) / 2, () => {
      for (const x of [-20, 0, 20]) for (const z of [-1, 1]) b.flood(x, 1.4, z * 3.6, 1.5, 7, [1, 0.76, 0.42]);
    });
  for (const s of P.slice(1, 6)) spot(b, L, s, (p) => upward(b, p.h, 17, WARM, 1.5));
  b.ink(IRON, S.steel).shade(0.8);
  sweep(
    b,
    L,
    a,
    z1,
    [
      [-6.8, -0.28],
      [6.8, -0.28],
      [6.8, -1.7],
      [-6.8, -1.7],
    ],
    { step: f ? 10 : 64, closed: true },
  );
  bed(b, L, a, z1, 0xa7a294);
  b.shade(1).ink(0xbab4a6, S.concrete);
  for (const z of [-1, 1])
    sweep(
      b,
      L,
      a,
      z1,
      z > 0
        ? [
            [6.75, 0.2],
            [W, 0.2],
            [W, -0.25],
            [6.8, -0.35],
          ]
        : [
            [-6.8, -0.35],
            [-W, -0.25],
            [-W, 0.2],
            [-6.75, 0.2],
          ],
      { step: f ? 10 : 64 },
    );
  for (const z of [-1, 1]) line(b, L, a, z1, z * (W + 0.05), -0.05, WARM, 1.5);
  if (f) {
    b.ink(IRON, S.steel).shade(0.6);
    along(b, L, a + 2, z1 - 2, 5.6, () => {
      b.beam([0, -1.5, -6.7], [0, -1.5, 6.7], 0.3, 0.9);
      for (const z of [-1, 1]) b.beam([0, -1.5, z * 6.6], [0, -0.35, z * (W - 0.2)], 0.2, 0.26);
    });
    b.shade(1);
    for (const z of [-1, 1]) railing(b, L, a, z1, z * (W - 0.12), 0.2, 1.4, 0xc3c9be, { step: 14 });
  }
  yield;
  for (let i = 0; i < 6; i++) {
    truss(b, L, P[i] + 1, P[i + 1] - 1, {
      n: 10,
      w: 6.15,
      h: (t) => 6.6 + 2.9 * (1 - Math.pow(Math.abs(2 * t - 1), 2.2)),
      colour: IRON,
      inset: 5,
      chord: 0.46,
    });
    yield;
  }
  for (const s of P)
    spot(b, L, s, (p) => {
      if (s === P[0] || s === P[6]) {
        b.ink(STONE, S.concrete).box(0, -p.h - 2, 0, 3.4, p.h + 0.3, 2 * W, 1, 'b');
        return;
      }
      // two round shafts joined by a wall
      stream(b, p.h, 2, 13.4, { l: 3, nose: 0.49, cap: 3.6 });
    });
  for (const [p, q] of [
    [0.5, a],
    [z1, L.len - 0.5],
  ]) {
    girder(b, L, p, q, W, 1.6, { colour: STONE, web: 0.85 });
    kerbs(b, L, [L], p, q);
    piers(b, L, [], p, q, 16, { low: 3, w: 9, head: 12, top: -1.5 });
  }
  lights(b, L, 12, a - 4, 28, 6.6, 'single', 0xa9aeab);
  lights(b, L, z1 + 4, L.len - 8, 28, 6.6, 'single', 0xa9aeab);
  // lanterns under the portals
  along(b, L, a, z1, (z1 - a) / 12, () => {
    for (const z of [-1, 1]) {
      b.small((t) => t.put(lamps().bowl, 0, 0.2, z * (W - 0.5), { c: 0x5a625c }));
      b.halo(0, 4.4, z * (W - 0.5), 0.5);
    }
  });
}
// ---- Rama III, 1999, and in front of it the older Krung Thep Bridge of 1959 with its bascule span ----
export function* rama3(b) {
  const L = lines('rama3'),
    f = b.fine,
    R = L.filter((l) => l.c === 2),
    K = L.find((l) => l.c === 3);
  for (const l of [...R, K]) carriageway(b, l);
  const M = pair(R, -4115, -4813),
    P = mids(M, -4115, -4813, -113, 113);
  yield* twoRoads(b, R, M, P, { thin: 3, deep: 11.5, reach: 108, first: 95, l: 5.4, light: WARM, every: 40, walk: 2.2 });
  middle(b, M, 6, M.len - 6);
  yield;
  // Krung Thep: girders with a curved lower edge, watch-towers on the two piers of the opening span
  const at = [K.near(-4196, -4830).s, K.near(-4132, -4872).s].sort((p, q) => p - q),
    sp = at[1] - at[0],
    Q = [at[0] - sp * 0.86, at[0], at[1], at[1] + sp * 0.86],
    W = 7.4;
  for (const s of Q) spot(b, K, s, (p) => upward(b, p.h, 15, [1, 0.8, 0.5], 1.5));
  const St = f ? stations(K, 0.5, K.len - 0.5, 6) : steps(b, K, 0.5, K.len - 0.5, Q),
    D = haunch(Q, sp * 0.5, 1.9, 4.4, 2);
  b.ink(0x8e9a97, S.steel).shade(0.85);
  sweep(
    b,
    K,
    0.5,
    K.len - 0.5,
    (s) => [
      [-W, -0.28],
      [W, -0.28],
      [W, -0.8],
      [W - 1.5, -1.1],
      [W - 1.6, -D(s)],
      [-W + 1.6, -D(s)],
      [-W + 1.5, -1.1],
      [-W, -0.8],
    ],
    { at: St, closed: true },
  );
  b.shade(1);
  bed(b, K, 0.5, K.len - 0.5, 0xa7a294);
  if (f) {
    b.ink(0x9d988c, S.paving);
    for (const z of [-1, 1])
      sweep(
        b,
        K,
        1,
        K.len - 1,
        z > 0
          ? [
              [4.9, 0.2],
              [W - 0.1, 0.2],
            ]
          : [
              [-W + 0.1, 0.2],
              [-4.9, 0.2],
            ],
        { step: 12 },
      );
    // stiffeners on the girder webs
    b.ink(0x8e9a97, S.steel).shade(0.8);
    along(b, K, 12, K.len - 12, 2.8, (s) => {
      for (const z of [-1, 1]) b.beam([0, -1.1, z * (W - 1.48)], [0, -D(s) + 0.05, z * (W - 1.58)], 0.1, 0.16);
    });
    b.shade(1);
    for (const z of [-1, 1]) railing(b, K, 1, K.len - 1, z * (W - 0.12), 0.2, 1.35, 0x9fb0ad, { step: 12 });
  }
  for (const z of [-1, 1]) line(b, K, Q[0] - 20, Q[3] + 20, z * (W + 0.05), -0.45, [1, 0.8, 0.5], 1.4);
  yield;
  for (const [i, s] of Q.entries())
    spot(b, K, s, (p) => {
      const big = i === 1 || i === 2;
      stream(b, p.h, D(s), big ? 19 : 13, { l: big ? 8 : 3, nose: big ? 0.3 : 0.48, cap: 3.5 });
      if (big)
        for (const z of [-1, 1]) {
          b.ink(STONE, S.concrete).box(0, -D(s) - 0.2, z * 9.6, 5.4, D(s) + 0.4, 4.2, 1, '');
          tower(b, z * 9.6);
        }
    });
  lights(b, K, 14, K.len - 14, 30, W - 0.5, 'single', 0x8f9a96);
  piers(b, K, [], 1, Q[0] - 25, 30, { low: 3, w: 6, head: 9, top: -1.8 });
  piers(b, K, [], Q[3] + 25, K.len - 1, 30, { low: 3, w: 6, head: 9, top: -1.8 });
}
function tower(b, z) {
  const f = b.fine;
  b.push().move(0, 0.2, z);
  b.ink(0xd3ccbd, S.concrete).box(0, 0, 0, 4.4, 5.2, 3.6, 1);
  b.ink(0x35505a, S.glass).shine([1, 0.8, 0.5]).box(0, 5.2, 0, 4.2, 1.7, 3.4, 1.06, '');
  b.shine(null).ink(0xd3ccbd, S.concrete).box(0, 6.9, 0, 5.4, 0.35, 4.6, 1, '').box(0, 7.25, 0, 2, 0.8, 1.6, 0.8);
  if (f) {
    b.ink(0x4a5250, S.glass).box(0, 1.6, 0, 4.5, 1.8, 1.2, 1, '').box(0, 1.6, 0, 1.2, 1.8, 3.7, 1, '');
    b.ink(0xffffff, S.beacon).box(0, 8.05, 0, 0.3, 0.3, 0.3, 1);
  }
  b.pop();
}
