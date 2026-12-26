// The roof over the west stand, a crescent that hangs from the back: 34 concrete arms of up to 51 metres, a thin deck on them, and the four
// floodlight masts, the video board and the flag poles that stand round the rim.
import { T } from './skin.js';
import { C, R, ROOF, lip, roofY, rimAt, MASTS, HALF } from './plan.js';
import { cyl, DEG, deck } from './frame.js';
import { PALE } from './bowl.js';
const quad = (m, a, b, c, d, uv) => m.poly([a, b, c, d], uv);
const N = 34, // arms
  GAP = (((ROOF[1] - ROOF[0]) * DEG) / 34) * 100; // metres from arm to arm on the sheets
export const arm = (i) => ROOF[0] + ((ROOF[1] - ROOF[0]) * i) / N;
const rAt = (g, f) => R + 0.9 - (R + 0.9 - lip(g)) * f,
  yAt = (g, f) => roofY(g, f) + 0.45;
// how deep an arm is, from its root to its tip
const thick = (g, f) => {
  const s = Math.min(1, (R - lip(g)) / 51);
  return (0.75 + 2.7 * (1 - f) ** 1.4) * (0.45 + 0.55 * s);
};
export function roof(m) {
  const F = [0, 0.28, 0.62, 1],
    ry = (g, f, d = 0) => cyl(g * DEG, rAt(g, f), yAt(g, f) + d);
  for (let i = 0; i < N; i++) {
    const g = arm(i),
      h = arm(i + 1),
      u = (q) => (q - ROOF[0]) * DEG * 100;
    for (let k = 0; k < 3; k++) {
      const a = F[k],
        b = F[k + 1],
        l = (f) => f * 51,
        uv = [[u(g), l(a)], [u(h), l(a)], [u(h), l(b)], [u(g), l(b)]]; // prettier-ignore
      m.ink(0xb4b9b9, T.roof).panel(1.2, GAP);
      quad(m, ry(g, a), ry(h, a), ry(h, b), ry(g, b), uv);
      m.ink(0xc4c2bb, T.roof).panel(1.2, GAP);
      quad(m, ry(g, a, -0.3), ry(g, b, -0.3), ry(h, b, -0.3), ry(h, a, -0.3), [uv[0], uv[3], uv[2], uv[1]]);
    }
    m.ink(0xdedad0, T.concrete).panel(0, 0);
    for (const [f, d] of [[1, -1.05], [0, -0.7]]) quad(m, ry(g, f, d), ry(h, f, d), ry(h, f, 0.22), ry(g, f, 0.22)); // prettier-ignore
    quad(m, ry(g, 1, 0.22), ry(h, 1, 0.22), ry(h, 0.985, 0.22), ry(g, 0.985, 0.22));
  }
  for (let i = 0; i <= N; i++) {
    const g = arm(i),
      e = 0.3;
    const at = (f, s, d) => {
      const r = rAt(g, f);
      return cyl(g * DEG + (s * e) / r, r, yAt(g, f) - 0.3 - d);
    };
    m.ink(0xb9b3a7, T.concrete).panel(0, 0);
    for (let k = 0; k < 3; k++) {
      const a = F[k],
        b = F[k + 1],
        da = thick(g, a),
        db = thick(g, b);
      for (const s of [-1, 1]) quad(m, at(a, s, 0), at(b, s, 0), at(b, s, db), at(a, s, da));
      quad(m, at(a, -1, da), at(b, -1, db), at(b, 1, db), at(a, 1, da));
    }
    // the root of the arm: a column that carries the rib up from the rim, and a strut from the upper rows
    const big = R - lip(g) > 24,
      y0 = rimAt(g * DEG) + 0.6;
    const post = (r0, y0, r1, y1, w, d) => {
      const a = g * DEG,
        q = (r, y, s, z) => cyl(a + (s * w) / 2 / r, r + z * d, y);
      for (const s of [-1, 1]) quad(m, q(r0, y0, s, 0), q(r0, y0, s, 1), q(r1, y1, s, 1), q(r1, y1, s, 0));
      for (const z of [0, 1]) quad(m, q(r0, y0, -1, z), q(r0, y0, 1, z), q(r1, y1, 1, z), q(r1, y1, -1, z));
    };
    post(R - 0.8, y0, R - 0.8, yAt(g, 0) - 0.3 - thick(g, 0) * 0.5, 0.6, 1.5);
    if (big) {
      const f = 0.3,
        r = R - 8;
      post(r, deck(g * DEG, r) - 0.2, rAt(g, f), yAt(g, f) - 0.3 - thick(g, f), 0.45, 0.6);
    }
  }
  // the glazed boxes along the top of the west stand
  for (let i = 0; i < 10; i++) {
    const g = 164 + i * 3.2,
      h = g + 3.2,
      r0 = R - 11,
      r1 = R - 5.2,
      y = deck(180 * DEG, r0) + 0.2,
      p = (q, r, z) => cyl(q * DEG, r, z);
    m.ink(0x77746c, T.glass).panel(1.45, 2.9);
    quad(m, p(g, r0, y), p(h, r0, y), p(h, r0, y + 2.9), p(g, r0, y + 2.9), [[i * 6.6, 0], [i * 6.6 + 6.6, 0], [i * 6.6 + 6.6, 2.9], [i * 6.6, 2.9]]); // prettier-ignore
    m.ink(PALE, T.concrete).panel(0, 0);
    quad(m, p(g, r0 - 0.7, y + 2.9), p(h, r0 - 0.7, y + 2.9), p(h, r1, y + 2.9), p(g, r1, y + 2.9));
    quad(m, p(g, r0 - 0.7, y + 2.6), p(h, r0 - 0.7, y + 2.6), p(h, r0 - 0.7, y + 3.0), p(g, r0 - 0.7, y + 3.0));
    quad(m, p(g, r0, y - 1.6), p(h, r0, y - 1.6), p(h, r0, y), p(g, r0, y));
    if (i === 0 || i === 9) {
      const q = i ? h : g;
      quad(m, p(q, r0, y - 1.6), p(q, r1, y + 1.2), p(q, r1, y + 2.9), p(q, r0, y + 2.9));
    }
  }
}
// lamps under the front edge of the roof, a walkway behind them
export function* gear(m) {
  for (let i = 0; i <= N; i++) {
    const g = arm(i);
    if (i < N)
      for (const t of [0.25, 0.5, 0.75]) {
        const q = g + (arm(1) - arm(0)) * t,
          p = cyl(q * DEG, rAt(q, 0.965), yAt(q, 0.965) - 1.15);
        m.push().move(...p).turn(q * DEG).ink(0x3a3d40, T.plain).box(0, 0.12, 0, 0.5, 0.35, 0.9); // prettier-ignore
        m.ink(0xffffff, T.lamp, [10, 0, 0]).poly([[-0.25, 0.1, 0.42], [-0.25, 0.1, -0.42], [0.25, 0.1, -0.42], [0.25, 0.1, 0.42]]).pop(); // prettier-ignore
      }
    if (i < N) {
      const h = arm(i + 1),
        p = (q, f, d) => cyl(q * DEG, rAt(q, f), yAt(q, f) + d);
      m.ink(0x8d9295, T.net).panel(0.12, 0.2);
      m.poly([p(g, 0.93, -1.6), p(h, 0.93, -1.6), p(h, 0.955, -1.6), p(g, 0.955, -1.6)], [[0, 0], [7, 0], [7, 1.2], [0, 1.2]]); // prettier-ignore
      m.ink(0x8d9295, T.plain).rod(p(g, 0.93, -0.6), p(h, 0.93, -0.6), 0.03, 0.03, 4);
    }
    if (i % 12 === 11) yield;
  }
}
// ---- masts ----
// feet: only what is too small to be seen from afar
export function masts(m, feet = false) {
  for (const { a, at, h } of MASTS) {
    m.push()
      .move(at[0], 0, -at[1])
      .turn(a + Math.PI); // +x now points at the bowl
    if (feet) m.ink(0xb4b0a6, T.concrete).panel(0, 0).loft([[1.5, 0], [1.5, 1.2]], 10); // prettier-ignore
    else m.ink(0xc3c6c6, T.plain).loft([[0.95, 1.2], [0.72, h * 0.5], [0.42, h]], 10); // prettier-ignore
    m.push().move(0.7, h, 0).tilt(0, -0.42);
    m.ink(0x6d7275, T.plain);
    if (feet) {
      for (const z of [-3.6, 0, 3.6]) m.box(-0.25, -3.4, z, 0.3, 7.4, 0.3);
      m.pop().pop();
      continue;
    }
    for (let i = 0; i < 6; i++) {
      const y = -3 + i * 1.3;
      m.ink(0x5c6164, T.plain).box(-0.02, y, 0, 0.3, 0.75, 9.2);
      m.ink(0xfff6e6, T.lamp, [255, 0, 0]).poly([[0.14, y + 0.03, 4.5], [0.14, y + 0.03, -4.5], [0.14, y + 0.72, -4.5], [0.14, y + 0.72, 4.5]]); // prettier-ignore
    }
    m.pop()
      .ink(0xff2a16, T.lamp, [90, 255, 0])
      .box(-0.6, h + 3.6, 0, 0.35, 0.45, 0.35)
      .pop(); // red light for aircraft // prettier-ignore
  }
}
// ladder, platforms and the single lamps of the racks
export function* rigging(m) {
  for (const { a, at, h } of MASTS) {
    m.push()
      .move(at[0], 0, -at[1])
      .turn(a + Math.PI);
    m.ink(0x8d9295, T.plain);
    for (const z of [-0.22, 0.22]) m.rod([-1.25, 1.2, z], [-0.75, h - 3, z], 0.03, 0.03, 4);
    for (let y = 1.6; y < h - 3; y += 0.6) m.box(-1.25 + (0.5 * (y - 1.2)) / (h - 4.2), y, 0, 0.03, 0.03, 0.44);
    for (const y of [h * 0.5, h - 4.2]) {
      m.ink(0x777c7f, T.plain).box(0, y, 0, 2.6, 0.12, y > h / 2 + 1 ? 9 : 2.6);
      m.ink(0x9ba0a3, T.net).panel(0.5, 0.08);
      const w = y > h / 2 + 1 ? 4.5 : 1.3;
      m.poly([
        [-1.3, y, w],
        [-1.3, y, -w],
        [-1.3, y + 1.1, -w],
        [-1.3, y + 1.1, w],
      ]);
      m.poly([
        [1.3, y, w],
        [1.3, y, -w],
        [1.3, y + 1.1, -w],
        [1.3, y + 1.1, w],
      ]);
    }
    m.push().move(0.7, h, 0).tilt(0, -0.42);
    for (let i = 0; i < 6; i++)
      for (let k = 0; k < 10; k++) {
        const y = -3 + i * 1.3 + 0.37,
          z = -4.1 + k * 0.91;
        m.push().move(0.13, y, z).tilt(0, -Math.PI / 2).ink(0x33373a, T.plain).loft([[0.38, 0], [0.42, 0.34]], 8).pop(); // prettier-ignore
      }
    m.pop().pop();
    yield;
  }
}
// ---- the video board over the north end, and flag poles over the south end ----
export const BOARD = { w: 21, h: 10.5 };
export function board(m) {
  const a = 88 * DEG,
    y = rimAt(a) + 3.4,
    p = cyl(a, R + 1.5, 0),
    { w, h } = BOARD;
  m.push()
    .move(p[0], 0, p[2])
    .turn(a + Math.PI);
  for (const z of [-7, 0, 7]) {
    m.ink(CONCRETE, T.concrete)
      .panel(0, 0)
      .box(-2.2, 0, z, 1, y + h * 0.8, 0.8);
    m.ink(0x6d7275, T.plain).rod([-2, y - 5, z], [2.2, y - 0.2, z], 0.16, 0.16, 5);
  }
  m.ink(0x2c2f33, T.plain).box(0.2, y, 0, 1.3, h + 1, w + 1.2);
  m.ink(0x23405f, T.plain).box(0.2, y + h + 1, 0, 1.3, 1.3, w + 1.2);
  m.ink(0xffffff, T.board).poly([[0.9, y + 0.5, w / 2], [0.9, y + 0.5, -w / 2], [0.9, y + 0.5 + h, -w / 2], [0.9, y + 0.5 + h, w / 2]], [[0, 0.2], [1, 0.2], [1, 1], [0, 1]]); // prettier-ignore
  m.pop();
}
const CONCRETE = 0xa8a196;
export const POLES = Array.from({ length: 13 }, (_, i) => 252 + i * 3);
const CLOTH = [0xb4232f, 0xe9e4da, 0x243a78, 0xe0ab2c, 0x1f7a4c, 0xd8662a];
// the national flag in the middle, plain colours to both sides
export function flag(m, i, x, y, z, s, a) {
  m.push().move(x, y, z).turn(a);
  const N = 7,
    L = 2.7 * s,
    H = 1.8 * s;
  const band = (c, h0, h1) => {
    m.ink(c, T.flag).panel(0, 0);
    for (let k = 0; k < N; k++) {
      const u0 = (L * k) / N,
        u1 = (L * (k + 1)) / N;
      m.poly([[u0, h0 * H, 0], [u1, h0 * H, 0], [u1, h1 * H, 0], [u0, h1 * H, 0]], [[u0, h0], [u1, h0], [u1, h1], [u0, h1]]); // prettier-ignore
    }
  };
  if (i < 0)
    [0xa51931, 0xf0eee8, 0x2d2a4a, 0xf0eee8, 0xa51931].forEach((c, k) => band(c, [0, 1, 2, 4, 5][k] / 6, [1, 2, 4, 5, 6][k] / 6));
  else band(CLOTH[i % CLOTH.length], 0, 1);
  m.pop();
}
export function* flags(m, wind) {
  for (const g of POLES) {
    const a = g * DEG,
      y = rimAt(a) + 1.1,
      p = cyl(a, R - 0.2, y),
      mid = g === 270,
      h = mid ? 11 : 8.5;
    m.ink(0xc9cccd, T.plain)
      .rod(p, [p[0], y + h, p[2]], 0.08, 0.05, 6)
      .ball(p[0], y + h, p[2], 0.12, 6);
    flag(m, mid ? -1 : Math.abs((g - 270) / 3) - 1, p[0], y + h - (mid ? 2.5 : 2), p[2], mid ? 1.35 : 1, wind);
  }
  yield;
}
export { C, HALF };
