// Small drawing helpers shared by the parts of CentralWorld.
import { insideP, edgeDist, rnd } from '../util.js';
export const { cos, sin, PI, hypot, atan2, abs, max, min, round, floor } = Math;
export const TILT = -0.137; // the whole site is turned by this much from east
// a straight wall from p to q: f(u, out) is the plan point u metres along it and `out` metres in front of it
export function line(p, q) {
  const L = hypot(q[0] - p[0], q[1] - p[1]),
    c = (q[0] - p[0]) / L,
    s = (q[1] - p[1]) / L,
    f = (u, o = 0) => [p[0] + c * u + s * o, p[1] + s * u - c * o];
  f.L = L;
  f.a = atan2(s, c);
  return f;
}
export const run = (n, f) => Array.from({ length: n + 1 }, (_, i) => f(i / n));
export const lerp = (a, b, t) => a + (b - a) * t;
// a bar that follows plan points: w wide, h high, its underside at height y (a number, or a function of the point's index)
export function band(b, P, y, w, h, { closed = false, under = true, inner = true } = {}) {
  const n = P.length,
    Y = typeof y === 'function' ? y : () => y,
    V = [];
  // offset at a corner: along the sum of the two walls' normals, longer the sharper the turn
  const out = (p, q) => {
    const l = hypot(q[0] - p[0], q[1] - p[1]);
    return l ? [(q[1] - p[1]) / l, (p[0] - q[0]) / l] : null;
  };
  for (let i = 0; i < n; i++) {
    const p = P[i],
      a = closed || i ? out(P[(i + n - 1) % n], p) : null,
      c = closed || i < n - 1 ? out(p, P[(i + 1) % n]) : null,
      s = [(a || c)[0] + (c || a)[0], (a || c)[1] + (c || a)[1]],
      k = w / max(s[0] * s[0] + s[1] * s[1], 1);
    V.push([p[0] + s[0] * k, p[1] + s[1] * k, p[0] - s[0] * k, p[1] - s[1] * k, Y(i)]);
  }
  const m = closed ? n : n - 1,
    q = (x, e, z) => b.P(x, e, -z);
  let u = 0;
  for (let i = 0; i < m; i++) {
    const s = V[i],
      t = V[(i + 1) % n],
      l = hypot(t[0] - s[0], t[1] - s[1]),
      U = [[u, 0], [u + l, 0], [u + l, h], [u, h]], // prettier-ignore
      W = [[u, 0], [u + l, 0], [u + l, w], [u, w]]; // prettier-ignore
    b.quad(q(s[0], s[4], s[1]), q(t[0], t[4], t[1]), q(t[0], t[4] + h, t[1]), q(s[0], s[4] + h, s[1]), null, U);
    b.quad(q(s[0], s[4] + h, s[1]), q(t[0], t[4] + h, t[1]), q(t[2], t[4] + h, t[3]), q(s[2], s[4] + h, s[3]), null, W);
    if (inner) b.quad(q(t[2], t[4], t[3]), q(s[2], s[4], s[3]), q(s[2], s[4] + h, s[3]), q(t[2], t[4] + h, t[3]), null, U);
    if (under) b.quad(q(s[2], s[4], s[3]), q(t[2], t[4], t[3]), q(t[0], t[4], t[1]), q(s[0], s[4], s[1]), null, W);
    u += l;
  }
  if (!closed)
    for (const [e, s] of [
      [V[0], 1],
      [V[n - 1], -1],
    ]) {
      const c = [q(e[0], e[4], e[1]), q(e[2], e[4], e[3]), q(e[2], e[4] + h, e[3]), q(e[0], e[4] + h, e[1])];
      s > 0 ? b.quad(c[1], c[0], c[3], c[2]) : b.quad(...c);
    }
  return b;
}
// a box standing on a wall line: from u0 to u1 along it, y0 to y1 high, from `o0` to `o1` in front of it
export function slab(b, f, u0, u1, y0, y1, o0, o1) {
  const [x, y] = f((u0 + u1) / 2, (o0 + o1) / 2);
  return b.at(x, y, f.a, y0).box(0, 0, 0, u1 - u0, y1 - y0, o1 - o0);
}
// a flat piece of plan at a height, drawn into a solid: points counter-clockwise, convex
export function sheet(b, P, y) {
  const Y = typeof y === 'function' ? y : () => y,
    q = P.map((p) => b.P(p[0], Y(p), -p[1]));
  for (let i = 1; i < P.length - 1; i++) b.tri(q[0], q[i], q[i + 1], null, [P[0], P[i], P[i + 1]]);
  return b;
}
// scatters small things over a roof between larger ones. keep: [[x, y, radius]]; f(x, y, r) places one
export function scatter(P, n, keep, seed, f, edge = 1) {
  const r = rnd(seed),
    X = P.map((p) => p[0]),
    Y = P.map((p) => p[1]),
    x0 = min(...X),
    x1 = max(...X),
    y0 = min(...Y),
    y1 = max(...Y),
    K = [...keep];
  for (let i = 0, t = 0; i < n && t < n * 12; t++) {
    const x = r.in(x0, x1),
      y = r.in(y0, y1);
    if (!insideP(P, x, y) || edgeDist(P, x, y) < edge || K.some((k) => hypot(k[0] - x, k[1] - y) < k[2])) continue;
    const w = f(x, y, r);
    K.push([x, y, w || 1.2]);
    i++;
  }
}
// floors and dark entrances that several parts use
export function surfaces(k) {
  k.style({ name: 'cw-stone', from: 'paving', wall: 0xc9c2b4, joint: [1.2, 0.6], dirt: 0.25 });
  k.style({ name: 'cw-plaza', from: 'paving', wall: 0xdedbd2, joint: [1.5, 1.5], dirt: 0.18 });
  k.style({ name: 'cw-terrace', from: 'paving', wall: 0xc4bba9, joint: [0.6, 0.6], dirt: 0.2 });
  k.style({ name: 'cw-pool', from: 'pool', wall: 0x1c6f8c });
  k.style({ name: 'cw-pooltile', from: 'blank-plaster', wall: 0x3f8ea0, dirt: 0 });
  k.style({ name: 'cc-drive', from: 'carpark', bay: 6.4, floor: 3.6, corner: 0.3, crown: 0, side: 0.5, sill: 0.5, head: 0.4, recess: 0.7, wall: 0x9a988f, glass: 0x0d0f10, street: 'park', ground: 4.1, streetBay: 6.4, slab: [0, 0], lit: 0.8, warm: 0.45 }); // prettier-ignore
}
