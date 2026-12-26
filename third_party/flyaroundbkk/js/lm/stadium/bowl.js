// The stands. slope(): one smooth surface for the view from afar, its rows and seats drawn by the shader. steps(), seats(), folk(): the real thing,
// row by row, for the view from inside. All three use the same blocks and rows (plan.js), so one can melt into the other.
import { Mk } from '../oldtown/mk.js';
import { T } from './skin.js';
import { O, TURN, C, R, FRONT, ROW, WALK, rows, walks, bays, wide, spot, out, depth, rake, rimAt } from './plan.js';
// a builder that works in the local plan: x = p, y = up, z = -q
export const site = () => new Mk().at(O[0], O[1], TURN);
export const CONC = 0xa8a196,
  PALE = 0xc4beb2;
const RED = 0xb02b27,
  BLUE = 0x21509c,
  GOLD = 0xe8b01e,
  WHITE = 0xd8d5cb;
// colours of the blocks, from the south end of the east side round to the south again
const EAST = [RED, WHITE, BLUE, BLUE, WHITE, RED],
  BEND = [GOLD, GOLD, GOLD, BLUE, BLUE, WHITE, RED, RED, RED, GOLD, GOLD],
  WEST = [RED, RED, BLUE, BLUE, RED, RED];
const round = [...EAST, ...BEND, ...[...BEND].reverse(), ...WEST, ...BEND, ...[...BEND].reverse()];
const tint = (id, tier) =>
  tier || (id > 5 && id < 28) || id > 33 ? round[id] : id > 27 ? [GOLD, BLUE, BLUE, BLUE, BLUE, GOLD][id - 28] : round[id];
const AWAY = new Set([9, 10, 11]); // the visitors' supporters keep to the north-east corner
const F = [0, ...walks.map((w) => w.d + WALK)], // where the three flights begin
  first = [0, ...walks.map((w) => w.i + 1)];
const CUT = 5; // rows that a way out cuts through
const way = (b, tier) => tier > 0 && b.id % 2 === tier - 1 && Math.min(depth(b, -0.4), depth(b, 0.4)) > F[tier] + 7;
const at = (b, t, d, y) => {
  const [p, q] = spot(b, t, d);
  return [p, y, -q];
};
const info = (b, tier, row = 0) => [b.id, row, AWAY.has(b.id) ? 255 : 0, way(b, tier) ? 255 : 0];
export function slope(m) {
  const cells = [
    [0, 0, F[1] - WALK, 1],
    [-1, F[1] - WALK, F[1], 1],
    [1, F[1], F[2] - WALK, 2],
    [-1, F[2] - WALK, F[2], 1],
    [2, F[2], rows[rows.length - 1].d + ROW, 3],
  ];
  for (const b of bays)
    for (const [t0, t1] of [
      [-1, 0],
      [0, 1],
    ])
      // prettier-ignore
      for (const [tier, a, z, n] of cells)
        for (let i = 0; i < n; i++) {
          const D0 = depth(b, t0),
            D1 = depth(b, t1),
            d0 = a + ((z - a) * i) / n,
            d1 = a + ((z - a) * (i + 1)) / n;
          if (d0 >= D0 && d0 >= D1) continue;
          const y = (d) => rake(tier > 0 && d === a ? d + 1e-3 : d) - 0.04;
          const c = [[t0, d0, D0], [t1, d0, D1], [t1, d1, D1], [t0, d1, D0]].map(([t, d, D]) => [t, Math.min(d, D)]); // prettier-ignore
          const k = tier < 0 ? [0, 0, 0] : info(b, tier);
          m.ink(tier < 0 ? CONC : tint(b.id, tier), T.slope, [k[0], k[3], k[2]]).panel(b.A || 0, tier < 0 ? -1 : F[tier]);
          m.poly(c.map(([t, d]) => at(b, t, d, y(d))), c); // prettier-ignore
          if (i === 0 && tier > 0) {
            // the wall behind the gangway
            const w = walks[tier - 1].y;
            m.ink(CONC, T.concrete).panel(0, 0);
            m.poly([at(b, t0, c[0][1], w), at(b, t1, c[1][1], w), at(b, t1, c[1][1], y(d0)), at(b, t0, c[0][1], y(d0))]);
          }
        }
}
// the pieces of a row that lie inside the circle, [t0, t1], with the ways out left open
function* pieces(b, r, tier, n) {
  const D = [-1, 0, 1].map((t) => depth(b, t)),
    need = r.d + r.w,
    gap = way(b, tier) && n < CUT ? 1.7 / wide(b, r.d) : 0;
  const cut = [];
  for (const [t0, D0, D1] of [
    [-1, D[0], D[1]],
    [0, D[1], D[2]],
  ]) {
    // prettier-ignore
    if (D0 < need && D1 < need) continue;
    const k = (need - D0) / (D1 - D0);
    cut.push([D0 < need ? t0 + k : t0, D1 < need ? t0 + k : t0 + 1]);
  }
  if (!b.A && cut.length === 2 && cut[0][1] === 0 && cut[1][0] === 0) cut.splice(0, 2, [cut[0][0], cut[1][1]]);
  for (const [s, e] of cut)
    if (gap) {
      if (s < -gap) yield [s, Math.min(e, -gap)];
      if (e > gap) yield [Math.max(s, gap), e];
    } else yield [s, e];
}
function* each() {
  for (const b of bays)
    for (let i = 0; i < rows.length; i++) {
      const tier = i >= first[2] ? 2 : i >= first[1] ? 1 : 0;
      yield [b, rows[i], tier, i - first[tier], i];
    }
}
export function* steps(m) {
  let last = 0;
  for (const [b, r, tier, n, i] of each()) {
    if (b.id !== last) {
      last = b.id;
      if (last % 14 === 0) yield;
    }
    const w = wide(b, r.d),
      y0 = i ? rows[i - 1].y : r.y;
    m.ink(CONC, T.step).panel(w, r.d);
    for (const [s, e] of pieces(b, r, tier, r.walk ? 99 : n)) {
      m.poly([at(b, s, r.d, r.y), at(b, e, r.d, r.y), at(b, e, r.d + r.w, r.y), at(b, s, r.d + r.w, r.y)], [[s, 0], [e, 0], [e, r.w], [s, r.w]]); // prettier-ignore
      if (i) m.poly([at(b, s, r.d, y0), at(b, e, r.d, y0), at(b, e, r.d, r.y), at(b, s, r.d, r.y)], [[s, 0], [e, 0], [e, r.y - y0], [s, r.y - y0]]); // prettier-ignore
      // an extra step in the aisle at each side of the block
      if (!i || r.walk || r.y - y0 > 0.9) continue;
      for (const g of [-1, 1]) {
        if (g < 0 ? s > -0.999 : e < 0.999) continue;
        const a = g < 0 ? -1 : 1 - 0.62 / w,
          c = g < 0 ? -1 + 0.62 / w : 1,
          h = (r.y + y0) / 2,
          f = r.d - 0.36;
        m.poly([at(b, a, f, h), at(b, c, f, h), at(b, c, r.d, h), at(b, a, r.d, h)], [[a, 0], [c, 0], [c, 0.36], [a, 0.36]]); // prettier-ignore
        m.poly([at(b, a, f, y0), at(b, c, f, y0), at(b, c, f, h), at(b, a, f, h)], [[a, 0], [c, 0], [c, h - y0], [a, h - y0]]); // prettier-ignore
      }
    }
  }
  yield;
  for (const b of bays) for (const tier of [1, 2]) if (way(b, tier)) exit(m, b, tier);
}
// a way out: a well cut into the first rows above a gangway, with a dark door at its back
function exit(m, b, tier) {
  const f = first[tier],
    r0 = rows[f],
    r1 = rows[f + CUT - 1],
    y = walks[tier - 1].y,
    k = 1.7 / wide(b, r0.d),
    dz = r1.d + ROW,
    top = rows[f + CUT].y;
  m.ink(CONC, T.concrete).panel(0, 0);
  m.poly([at(b, -k, r0.d, y), at(b, k, r0.d, y), at(b, k, dz, y), at(b, -k, dz, y)]);
  for (const g of [-1, 1]) {
    const o = k + 0.16 / wide(b, r0.d);
    m.ink(PALE, T.concrete);
    for (const t of [g * k, g * o]) m.poly([at(b, t, r0.d, y), at(b, t, dz, y), at(b, t, dz, top + 0.85), at(b, t, r0.d, r0.y + 0.85)]); // prettier-ignore
    m.poly([at(b, g * k, r0.d, r0.y + 0.85), at(b, g * o, r0.d, r0.y + 0.85), at(b, g * o, dz, top + 0.85), at(b, g * k, dz, top + 0.85)]); // prettier-ignore
    m.poly([at(b, g * k, r0.d, y), at(b, g * o, r0.d, y), at(b, g * o, r0.d, r0.y + 0.85), at(b, g * k, r0.d, r0.y + 0.85)]);
  }
  m.ink(PALE, T.concrete);
  m.poly([at(b, -k, dz, y + 2.3), at(b, k, dz, y + 2.3), at(b, k, dz, top + 0.85), at(b, -k, dz, top + 0.85)]);
  m.ink(0x4c4a45, T.concrete).flood(0.5, y, 1e3);
  m.poly([at(b, -k, dz, y), at(b, k, dz, y), at(b, k, dz, y + 2.3), at(b, -k, dz, y + 2.3)]);
  m.flood(0);
}
export function* seats(m) {
  let last = 0;
  for (const [b, r, tier, n, i] of each()) {
    if (b.id !== last) {
      last = b.id;
      if (last % 14 === 0) yield;
    }
    if (r.walk) continue;
    const w = wide(b, r.d),
      c = tint(b.id, tier);
    for (const [s, e] of pieces(b, r, tier, n)) {
      const y = r.y + 0.43,
        d = r.d + 0.4;
      m.ink(c, T.seat, [b.id, i, 0]).panel(w, r.d);
      m.poly([at(b, s, d, y + 0.03), at(b, e, d, y + 0.03), at(b, e, d + 0.42, y), at(b, s, d + 0.42, y)], [[s, 0], [e, 0], [e, 1], [s, 1]]); // prettier-ignore
      m.ink(c, T.seat, [b.id, i, 255]);
      m.poly([at(b, s, d + 0.4, y - 0.01), at(b, e, d + 0.4, y - 0.01), at(b, e, d + 0.48, y + 0.35), at(b, s, d + 0.48, y + 0.35)], [[s, 0], [e, 0], [e, 1], [s, 1]]); // prettier-ignore
    }
  }
}
export function* folk(m) {
  let last = 0;
  for (const [b, r, tier, n, i] of each()) {
    if (b.id !== last) {
      last = b.id;
      if (last % 14 === 0) yield;
    }
    if (r.walk) continue;
    const k = info(b, tier, i);
    m.ink(0xffffff, T.folk, k).panel(wide(b, r.d), r.d);
    for (const [s, e] of pieces(b, r, tier, n)) {
      const d = r.d + 0.5;
      // turned towards the pitch, so that the shader knows faces from backs of heads
      m.poly([at(b, e, d, r.y + 0.12), at(b, s, d, r.y + 0.12), at(b, s, d + 0.3, r.y + 1.6), at(b, e, d + 0.3, r.y + 1.6)], [[e, 0], [s, 0], [s, 1], [e, 1]]); // prettier-ignore
      // the same people from above, at the height of their shoulders
      m.poly([at(b, s, r.d + 0.1, r.y + 0.94), at(b, e, r.d + 0.1, r.y + 0.94), at(b, e, r.d + 0.95, r.y + 0.94), at(b, s, r.d + 0.95, r.y + 0.94)], [[s, 2], [e, 2], [e, 3], [s, 3]]); // prettier-ignore
    }
  }
}
// What the supporters bring: the national flag, passed over the heads of three blocks behind the north goal, and cloths over the walls of the gangways
export function banners(m) {
  const H = 1.72, // above the treads, just over the heads
    D = 16.2,
    N = 30,
    P = [16, 17, 18].map((i) => bays[i]);
  const p = (u, v) => {
    const k = Math.min(P.length - 1, Math.floor(u * P.length)),
      d = 0.5 + v * D,
      [x, y, z] = at(P[k], (u * P.length - k) * 2 - 1, d, rake(d) + H);
    return [x, y + 0.16 * Math.sin(u * 17 + v * 5) + 0.1 * Math.sin(v * 13 - u * 9), z];
  };
  let f = 0;
  for (const [c, n] of [
    [0x9e1b30, 1],
    [0xf0eee6, 1],
    [0x2a2f55, 2],
    [0xf0eee6, 1],
    [0x9e1b30, 1],
  ]) {
    // prettier-ignore
    m.ink(c, T.banner).panel(2, 0);
    for (let j = 0; j < n; j++, f++)
      for (let i = 0; i < N; i++) {
        const [a, b, v, w] = [i / N, (i + 1) / N, f / 6, (f + 1) / 6];
        m.poly([p(a, v), p(b, v), p(b, w), p(a, w)], [[a * 27, v * D], [b * 27, v * D], [b * 27, w * D], [a * 27, w * D]]); // prettier-ignore
      }
  }
  const DYE = [[0x21509c, 0xf0eee6], [0x9e1b30, 0xf0eee6], [0xf0eee6, 0x21509c], [0x1d1f24, 0xe8b01e], [0x9e1b30, 0x21509c]]; // prettier-ignore
  bays.forEach((b, i) => {
    const s = (i * 0.618) % 1,
      w = walks[i % 2],
      d = w.d + WALK - 0.06;
    if (s > 0.62 || Math.min(depth(b, -1), depth(b, 1)) < d + 4 || way(b, (i % 2) + 1)) return;
    const [c, e] = DYE[i % 5],
      l = 0.45 + s * 0.6,
      q = (a, z, h0, h1) => m.poly([at(b, a, d - 0.02 * h0, w.y + 0.1 + h0), at(b, z, d - 0.02 * h0, w.y + 0.1 + h0), at(b, z, d - 0.02 * h1, w.y + 0.1 + h1), at(b, a, d - 0.02 * h1, w.y + 0.1 + h1)], [[a * 7, h0], [z * 7, h0], [z * 7, h1], [a * 7, h1]]); // prettier-ignore
    m.ink(c, T.banner).panel(0.4, 0);
    q(-l, l, 0, 0.28);
    q(-l, l, 0.6, 0.88);
    m.ink(e, T.banner);
    q(-l, l, 0.28, 0.6);
  });
}
// every seat within reach of a point: calls put(p, q, y, way it looks, block, row, seat, metres behind the front wall, colour)
export const PITCH = 0.52,
  AISLE = 0.62;
export function around(p, q, y, reach, put) {
  for (const b of bays) {
    const [x, z] = spot(b, 0, 0),
      n = out(b, 0),
      e = (p - x) * n[0] + (q - z) * n[1], // how far up this block the point is
      s = Math.abs((p - x) * -n[1] + (q - z) * n[0]);
    if (e < -reach || s > wide(b, Math.max(0, e)) + reach) continue;
    rows.forEach((r, i) => {
      if (r.walk || Math.abs(r.d - e) > reach || Math.abs(r.y - y) > reach) return;
      const tier = i >= first[2] ? 2 : i >= first[1] ? 1 : 0,
        w = wide(b, r.d),
        c = tint(b.id, tier);
      for (const [t0, t1] of pieces(b, r, tier, i - first[tier]))
        for (let k = Math.max(0, Math.ceil(((t0 + 1) * w - AISLE) / PITCH)); ; k++) {
          const u = (k + 0.5) * PITCH + AISLE;
          if (u + PITCH / 2 > (t1 + 1) * w || u > 2 * w - AISLE - PITCH / 2) break;
          const t = u / w - 1,
            [a, o] = spot(b, t, r.d + 0.6);
          if (Math.hypot(a - p, o - q, r.y - y) > reach) continue;
          const f = out(b, t);
          put(a, o, r.y, Math.atan2(-f[1], -f[0]), b.id, i, k, r.d, c, AWAY.has(b.id));
        }
    });
  }
}
// ---- walls: round the track and along the rim ----
// curb: only the narrow kerb on the front wall
export function walls(m, curb = false) {
  const y = rows[0].y;
  for (const b of bays)
    for (const [t0, t1] of b.A
      ? [
          [-1, 0],
          [0, 1],
        ]
      : [[-1, 1]]) {
      // prettier-ignore
      const u = (t) => t * wide(b, 0);
      m.ink(0x21509c, T.plain);
      if (!curb) m.poly([at(b, t0, 0, 0), at(b, t1, 0, 0), at(b, t1, 0, 1.15), at(b, t0, 0, 1.15)], [[u(t0), 0], [u(t1), 0], [u(t1), 1.15], [u(t0), 1.15]]); // prettier-ignore
      m.ink(PALE, T.concrete).panel(0, 0);
      if (!curb) {
        m.poly([at(b, t0, 0, 1.15), at(b, t1, 0, 1.15), at(b, t1, 0, y + 0.35), at(b, t0, 0, y + 0.35)]);
        continue;
      }
      m.poly([at(b, t0, 0, y + 0.35), at(b, t1, 0, y + 0.35), at(b, t1, 0.18, y + 0.35), at(b, t0, 0.18, y + 0.35)]);
      m.poly([at(b, t0, 0.18, y), at(b, t1, 0.18, y), at(b, t1, 0.18, y + 0.35), at(b, t0, 0.18, y + 0.35)]);
    }
  if (curb) return;
  // the rim: a parapet that climbs and falls with the stand
  const N = 108,
    p = (a, r, h) => [C[0] + Math.cos(a) * r, h, -(C[1] + Math.sin(a) * r)];
  m.ink(PALE, T.concrete).panel(0, 0);
  for (let i = 0; i < N; i++) {
    const a = (i / N) * 2 * Math.PI,
      b = ((i + 1) / N) * 2 * Math.PI,
      ya = rimAt(a) + 1.15,
      yb = rimAt(b) + 1.15,
      ri = R - 0.85;
    m.poly([p(a, ri, ya - 3.2), p(b, ri, yb - 3.2), p(b, ri, yb), p(a, ri, ya)]);
    m.poly([p(a, ri, ya), p(b, ri, yb), p(b, R + 0.35, yb), p(a, R + 0.35, ya)]);
    m.flood(0.13, 0, 1e3).panel(0, -2.5);
    m.poly([p(a, R + 0.35, ya), p(b, R + 0.35, yb), p(b, R + 0.35, yb - 2.5), p(a, R + 0.35, ya - 2.5)], [[a * R, 2.5], [b * R, 2.5], [b * R, 0], [a * R, 0]]); // prettier-ignore
    m.flood(0).panel(0, 0);
    m.poly([p(a, R + 0.35, ya - 2.5), p(b, R + 0.35, yb - 2.5), p(b, R - 1.4, yb - 2.5), p(a, R - 1.4, ya - 2.5)]);
  }
}
// rails along the front row and the gangways
export function rails(m) {
  for (const b of bays)
    for (const [t0, t1] of b.A
      ? [
          [-1, 0],
          [0, 1],
        ]
      : [[-1, 1]])
      // prettier-ignore
      for (const [d, y] of [[0.1, rows[0].y + 0.35], ...walks.map((w) => [w.d + 0.06, w.y])]) { // prettier-ignore
        if (Math.min(depth(b, t0), depth(b, t1)) < d + 0.5) continue;
        const w = wide(b, d),
          h = d > 1 ? 1.05 : 0.7;
        m.ink(0xb9bdbf, T.net).panel(0.35, 0.09);
        m.poly([at(b, t0, d, y), at(b, t1, d, y), at(b, t1, d, y + h), at(b, t0, d, y + h)], [[t0 * w, 0], [t1 * w, 0], [t1 * w, h], [t0 * w, h]]); // prettier-ignore
      }
}
export { FRONT };
