// Building blocks for the park's houses and pavilions, drawn with the modelling kit of the bridges (js/lm/bridges/mason.js):
//   x runs along the current frame, y up, z to the right of x. The same function draws the detailed model (b.fine) and the plain one.
import { S } from '../bridges/mason.js';
export const { PI, cos, sin, abs, min, max, hypot, round, sqrt, floor } = Math;
export const CREAM = 0xeae2cf,
  WHITE = 0xf0ede4,
  STONE = 0xb9b2a2,
  RED = 0xa8432c,
  WOOD = 0x6b4429,
  STEEL = 0x8f969a;
export const WARM = [2.6, 1.75, 0.85]; // light behind a window
const inside = (P, x, y) => {
  let c = false;
  for (let i = 0, j = P.length - 1; i < P.length; j = i++) {
    const [a, b] = P[i],
      [p, q] = P[j];
    if (b > y !== q > y && x < ((p - a) * (y - b)) / (q - b) + a) c = !c;
  }
  return c;
};
// runs f(length, i) in a frame that stands at the start of each edge of outline P [[x, z], ...], x along the wall and z out of it
export function edges(b, P, f) {
  P.forEach((p, i) => {
    let q = P[(i + 1) % P.length],
      a = p,
      l = hypot(q[0] - p[0], q[1] - p[1]);
    if (l < 0.05) return;
    let d = [(q[0] - a[0]) / l, (q[1] - a[1]) / l];
    if (inside(P, (p[0] + q[0]) / 2 - d[1] * 0.05, (p[1] + q[1]) / 2 + d[0] * 0.05)) {
      a = q;
      d = [-d[0], -d[1]];
    }
    b.push().frame([a[0], 0, a[1]], [d[0], 0, d[1]], [0, 1, 0], [-d[1], 0, d[0]]);
    f(l, i);
    b.pop();
  });
}
let seen = 0; // windows so far: each has its own room, see skin.js
// walls round an outline with rows of windows. o: win [width, height, sill], every (bay), rows (heights of the storeys), door: { edge: [place 0..1, w, h] },
//   colour, trim, lit (share of light behind the glass), blind: [edges without windows]
export function walls(b, P, y0, y1, o = {}) {
  const { win = [1.4, 1.5, 1], every = 3.2, rows = [0], colour = CREAM, trim, glow = 0.55, blind = [], mat = S.smooth } = o;
  edges(b, P, (l, e) => {
    const holes = [],
      door = o.door?.[e];
    if (door) {
      const x = l * door[0];
      holes.push([x - door[1] / 2, y0 + 0.01, x + door[1] / 2, y0 + door[2], 1]);
    }
    if (!blind.includes(e)) {
      const n = floor((l - 0.8) / every);
      for (const r of rows)
        for (let i = 0; i < n; i++) {
          const x = l / 2 + (i - (n - 1) / 2) * every,
            h = [x - win[0] / 2, y0 + r + win[2], x + win[0] / 2, y0 + r + win[2] + win[1], 0];
          if (h[3] > y1 - 0.15 || holes.some((q) => q[4] && h[0] < q[2] + 0.3 && h[2] > q[0] - 0.3 && h[1] < q[3] + 0.2))
            continue;
          holes.push(h);
        }
    }
    b.ink(colour, mat);
    const quad = (x0, h0, x1, h1, z) => b.quad([x0, h0, z], [x1, h0, z], [x1, h1, z], [x0, h1, z]);
    if (!b.fine) {
      quad(0, y0, l, y1, 0);
      // the plain model shows each storey's windows as one dark band
      if (holes.length > 1)
        for (const r of rows) {
          const q = holes.filter((h) => !h[4] && abs(h[1] - y0 - r - win[2]) < 0.1);
          if (!q.length) continue;
          b.ink(0x4a5052, S.glass).shine(WARM.map((c) => c * glow * 0.35));
          quad(q[0][0], q[0][1] + win[1] * 0.2, q[q.length - 1][2], q[0][3] - win[1] * 0.2, 0.05);
          b.shine(null);
        }
      return;
    }
    const D = 0.16;
    b.plate(
      [
        [0, y0],
        [l, y0],
        [l, y1],
        [0, y1],
      ],
      holes.map(([a, c, d, f]) => [
        [a, c],
        [d, c],
        [d, f],
        [a, f],
      ]),
      0,
      -D,
    );
    holes.forEach(([a, c, d, f, isDoor], i) => {
      const lit = (i * 0.618 + l * 0.37) % 1 < 0.75 ? glow * (0.6 + 0.6 * ((i * 0.37) % 1)) : 0.04;
      b.ink(isDoor ? 0x3a4a4c : 0x55605f, S.glass).shine(WARM.map((q) => q * lit));
      if (isDoor) quad(a, c, d, f, -D + 0.01);
      else {
        const u = 1000 + 2 * (seen = (seen + 1) % 700),
          z = -D + 0.01;
        b.quad([a, c, z], [d, c, z], [d, f, z], [a, f, z], [[u, 0], [u + 1, 0], [u + 1, 1], [u, 1]]); // prettier-ignore
      }
      b.shine(null).ink(trim ?? 0xf4f1ea, S.steel);
      const m = 0.05;
      quad((a + d) / 2 - m / 2, c, (a + d) / 2 + m / 2, f, -D + 0.04);
      if (!isDoor) {
        quad(a, c + (f - c) * 0.68, d, c + (f - c) * 0.68 + m, -D + 0.04);
        b.ink(colour, mat).box((a + d) / 2, c - 0.09, 0.05, d - a + 0.24, 0.09, 0.16);
      }
    });
  });
  return b;
}
// roof over a rectangle l by w (inside the eaves), from eaves height y, rise up; hip: 0 gable .. 1 pyramid ends. over: overhang
export function roof(
  b,
  l,
  w,
  y,
  rise,
  { hip = 1, over = 0.9, colour = RED, mat = S.tile, x = 0, z = 0, fascia = WHITE, gable = CREAM, cap = true } = {},
) {
  const L = l / 2 + over,
    W = w / 2 + over,
    k = rise / (w / 2),
    y0 = y - over * k,
    top = y + rise,
    r = max(0, L - (hip ? W * hip : 0)), // half length of the ridge
    s = hypot(W, top - y0);
  const P = (a, h, c) => [x + a, h, z + c];
  b.ink(colour, mat);
  for (const q of [1, -1])
    b.quad(P(-L * q, y0, W * q), P(L * q, y0, W * q), P(r * q, top, 0), P(-r * q, top, 0), [
      [-L, 0],
      [L, 0],
      [r, s],
      [-r, s],
    ]);
  if (hip) {
    const e = hypot(L - r, top - y0);
    for (const q of [1, -1])
      b.tri(P(L * q, y0, W * q), P(L * q, y0, -W * q), P(r * q, top, 0), [
        [-W, 0],
        [W, 0],
        [0, e],
      ]);
  } else {
    b.ink(gable, S.smooth);
    for (const q of [1, -1])
      b.tri(P(q * (l / 2), y, (w / 2) * q), P(q * (l / 2), y, (-w / 2) * q), P(q * (l / 2), top, 0), [
        [-w / 2, 0],
        [w / 2, 0],
        [0, rise],
      ]);
  }
  if (!b.fine) return b;
  // soffit, fascia and ridge
  b.ink(fascia, S.smooth);
  const t = 0.2,
    R = [
      [-L, -W],
      [L, -W],
      [L, W],
      [-L, W],
    ];
  b.push().move(x, 0, z);
  if (hip)
    b.mould(
      R,
      [
        [0, y0 - t],
        [0.02, y0 + 0.03],
      ],
      { closed: true },
    );
  else
    for (const q of [1, -1])
      b.quad([-L * q, y0 - t, W * q], [L * q, y0 - t, W * q], [L * q, y0 + 0.03, W * q], [-L * q, y0 + 0.03, W * q]);
  b.shade(0.55);
  if (hip) b.floor(R, y0 - t + 0.02, [], true);
  else
    for (const q of [1, -1]) {
      b.quad([L * q, y0 - 0.12, W * q], [-L * q, y0 - 0.12, W * q], [-L * q, top - 0.12, 0], [L * q, top - 0.12, 0]);
      b.shade(1);
      for (const e of [1, -1]) b.beam([L * e, y0 - 0.06, W * q], [L * e, top - 0.06, 0], 0.07, 0.24);
      b.shade(0.55);
    }
  b.shade(1);
  if (cap) {
    b.ink(colour, S.smooth).rod([-r, top + 0.03, 0], [r, top + 0.03, 0], 0.13, 0.13, 5);
    if (hip)
      for (const q of [1, -1]) for (const e of [1, -1]) b.rod([L * q, y0 + 0.03, W * e], [r * q, top + 0.03, 0], 0.11, 0.11, 5);
  }
  b.pop();
  return b;
}
// a roof of old China over a rectangle: the slopes sag, the corners sweep up. hx, hz: half sizes at the eaves; tx, tz at the top
export function curl(b, hx, hz, y, rise, tx, tz, { lift = 0.7, colour = 0x2f7a54, ridge = 0xcfae5a, under = 0x8c2a1e } = {}) {
  const n = b.fine ? 10 : 4,
    m = b.fine ? 5 : 2;
  const at = (hw, tw, hd, td, s, t) => {
    const q = s * 2 - 1,
      w = hw + (tw - hw) * t,
      out = hd + (td - hd) * t,
      up = y + rise * (0.42 * t + 0.58 * t * t) + lift * (1 - t) ** 2.4 * abs(q) ** 3.2,
      k = 1 + 0.06 * abs(q) ** 4 * (1 - t);
    return [q * w * k, up, out * k];
  };
  for (const [a, hw, tw, hd, td] of [
    [0, hx, tx, hz, tz],
    [PI, hx, tx, hz, tz],
    [PI / 2, hz, tz, hx, tx],
    [-PI / 2, hz, tz, hx, tx],
  ]) {
    b.push().turn(a);
    const len = hypot(rise, hd - td);
    b.ink(colour, S.tile).sheet(
      (s, t) => at(hw, tw, hd, td, s, t),
      n,
      m,
      (s, t) => [(s * 2 - 1) * (hw + (tw - hw) * t), t * len],
    );
    if (b.fine) {
      b.shade(0.6).ink(under, S.smooth);
      b.sheet(
        (s, t) => {
          const p = at(hw, tw, hd, td, 1 - s, t);
          return [p[0], p[1] - 0.16, p[2]];
        },
        n,
        2,
      );
      b.shade(1);
      // the rim of round tile ends, and a rib up each corner
      b.ink(ridge, S.smooth);
      const rim = Array.from({ length: n + 1 }, (_, i) => at(hw, tw, hd, td, i / n, 0));
      for (let i = 0; i < n; i++)
        b.beam([rim[i][0], rim[i][1] - 0.07, rim[i][2]], [rim[i + 1][0], rim[i + 1][1] - 0.07, rim[i + 1][2]], 0.09, 0.2);
      const rib = Array.from({ length: 6 }, (_, i) => at(hw, tw, hd, td, 1, i / 5)).map((p) => [p[0], p[1] + 0.06, p[2]]),
        [p, q] = rib;
      b.tube(rib, 0.11, 5);
      b.rod(p, [p[0] + (p[0] - q[0]) * 0.35, p[1] + 0.42, p[2] + (p[2] - q[2]) * 0.35], 0.09, 0.03, 4);
    }
    b.pop();
  }
  return b;
}
// a round or many-sided tent roof: n sides, radius r at the eaves, y to y + rise, sagging a little
export function tent(
  b,
  n,
  r,
  y,
  rise,
  { colour = RED, mat = S.tile, top = 0.02, turn = 0, sag = 0.06, rib = true, over = 0 } = {},
) {
  const R = r + over,
    y0 = y - (over * rise) / r,
    H = y + rise,
    m = b.fine ? 3 : 1;
  const P = (i, t) => {
    const a = turn + (i / n) * 2 * PI,
      q = R + (top - R) * t;
    return [cos(a) * q, y0 + (H - y0) * (t - sag * 4 * t * (1 - t)), sin(a) * q];
  };
  const len = hypot(R, H - y0);
  for (let i = 0; i < n; i++) {
    const w = 2 * R * sin(PI / n);
    b.ink(colour, mat);
    for (let k = 0; k < m; k++) {
      const s = k / m,
        t = (k + 1) / m,
        W = (q) => (w * (1 - q)) / 2;
      b.quad(P(i + 1, s), P(i, s), P(i, t), P(i + 1, t), [
        [-W(s), s * len],
        [W(s), s * len],
        [W(t), t * len],
        [-W(t), t * len],
      ]);
    }
    if (b.fine && rib) {
      b.ink(colour, S.smooth);
      for (let k = 0; k < m; k++) b.rod(P(i, k / m), P(i, (k + 1) / m), 0.1, 0.1, 4);
    }
  }
  if (b.fine) {
    const F = Array.from({ length: n }, (_, i) => {
      const p = P(i, 0);
      return [p[0], p[2]];
    });
    b.ink(WHITE, S.smooth).mould(
      F,
      [
        [0, y0 - 0.2],
        [0.03, y0 + 0.03],
      ],
      { closed: true },
    );
    b.shade(0.5)
      .floor(F, y0 - 0.16, [], true)
      .shade(1);
  }
  return b;
}
// upright posts at places [[x, z], ...]
export function posts(b, L, h, t = 0.24, { round: rnd = false, base = 0, colour } = {}) {
  if (colour !== undefined) b.ink(colour, S.smooth);
  for (const [x, z] of L) {
    if (rnd) b.rod([x, base, z], [x, h, z], t / 2, t / 2, b.fine ? 10 : 4);
    else b.box(x, base, z, t, h - base, t);
    if (b.fine) b.box(x, base, z, t * 1.6, 0.18, t * 1.6);
  }
  return b;
}
export const box2 = (l, w, x = 0, z = 0) => [
  [x - l / 2, z - w / 2],
  [x + l / 2, z - w / 2],
  [x + l / 2, z + w / 2],
  [x - l / 2, z + w / 2],
];
export const ringOf = (n, r, turn = 0) =>
  Array.from({ length: n }, (_, i) => [cos(turn + (i / n) * 2 * PI) * r, sin(turn + (i / n) * 2 * PI) * r]);
// plinth with a step round it
export function plinth(b, P, h, colour = STONE, step = 0.35) {
  b.ink(colour, S.granite).mould(
    P,
    [
      [step, 0],
      [step, h * 0.5],
      [0, h * 0.5],
      [0, h],
    ],
    { closed: true },
  );
  return b.ink(colour, S.paving).floor(P, h);
}
// a simple house: walls, windows, hipped or gabled roof. The frame stands in its middle, l along x
// what stands on every flat roof here: a stair head, water tanks, rows of coolers, strips of newer felt
function rooftop(b, l, w, h) {
  const y = h - 0.3,
    q = (l * 7.3 + w * 3.1) % 1,
    r = (l * 2.9 + w * 11.7) % 1,
    side = q < 0.5 ? 1 : -1;
  for (const [x, z, a, c, k] of [[-0.18, 0.12, 0.5, 0.42, 0x8b877e], [0.28, -0.16, 0.3, 0.5, 0x98948a], [0.05, 0.36 * side, 0.7, 0.12, 0xb9b5ab]]) b.ink(k, S.concrete).floor(box2(l * a, w * c, l * x, w * z), y + 0.02); // prettier-ignore
  const sx = l * (0.5 - 0.12) * side,
    sz = w * 0.26;
  b.ink(0xd9d4c8, S.smooth).box(sx - side * 1.2, y, sz, 3.4, 2.5, 2.8);
  b.ink(0x9b978d, S.concrete).box(sx - side * 1.2, y + 2.5, sz, 3.8, 0.16, 3.2);
  const n = max(2, Math.floor(l / 7)),
    z = -w * (0.18 + 0.14 * r);
  if (!b.fine) {
    b.ink(0xc4c6c4, S.steel).box(0, y + 0.2, z, n * 1.7, 0.9, 0.8);
    return;
  }
  for (let i = 0; i < n; i++) {
    const x = (i - (n - 1) / 2) * 1.7;
    b.ink(0xd3d5d2, S.steel).box(x, y + 0.2, z, 1.05, 0.95, 0.75).ink(0x2d3032, S.steel).loft([[0.36, 0], [0.3, 0.05], [0.02, 0.05]], 10, { x, y: y + 1.15, z }); // prettier-ignore
  }
  b.ink(0x8d9291, S.steel).box(0, y + 0.1, z + 0.75, n * 1.7 + 4, 0.09, 0.2);
  for (let i = 0; i < 3; i++) b.ink(0xb9c0c2, S.steel).loft([[0.72, 0.5], [0.72, 2.0], [0.45, 2.2], [0.02, 2.25]], 12, { x: -sx + side * (1.6 + i * 1.7), y, z: sz + 0.6 }); // prettier-ignore
  b.ink(0x6b6f70, S.steel).box(-sx + side * 3.3, y + 0.38, sz + 0.6, 5.2, 0.12, 1.5);
}
export function house(b, l, w, h, o = {}) {
  const P = box2(l, w);
  if (b.fine) b.ink(STONE, S.concrete).mould(P, [[0.12, 0], [0.12, 0.25], [0, 0.25]], { closed: true }); // prettier-ignore
  walls(b, P, 0, h, o);
  if (o.flat) {
    b.ink(o.top ?? 0xa9a59b, S.concrete).floor(P, h - 0.3);
    b.ink(o.colour ?? CREAM, S.smooth).mould(
      P,
      [
        [0, h - 0.35],
        [0.18, h - 0.35],
        [0.18, h + 0.15],
        [-0.12, h + 0.15],
        [-0.12, h - 0.3],
      ],
      { closed: true },
    );
    if (l * w > 90) rooftop(b, l, w, h);
  } else roof(b, l, w, h, o.rise ?? w * 0.24, { ...o.roof });
  return b;
}
export { S };
