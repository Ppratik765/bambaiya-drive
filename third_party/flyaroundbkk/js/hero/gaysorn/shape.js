// Outlines this block needs more than once. All plan metres (east, north), counter-clockwise.
import { rect, inset } from '../util.js';
const { cos, sin, PI, hypot, atan2 } = Math;
// a local frame: at(u, w) with u along the angle a and w to its left
export const frame = (x, y, a) => {
  const c = cos(a),
    s = sin(a);
  return (u, w = 0) => [x + u * c - w * s, y + u * s + w * c];
};
// rectangle with two round ends, L long and W wide
export function stadium(x, y, L, W, a, n = 14) {
  const at = frame(x, y, a),
    r = W / 2,
    P = [];
  for (let i = 0; i <= n; i++) P.push(at(L / 2 - r + r * cos(-PI / 2 + (PI * i) / n), r * sin(-PI / 2 + (PI * i) / n)));
  for (let i = 0; i <= n; i++) P.push(at(-L / 2 + r + r * cos(PI / 2 + (PI * i) / n), r * sin(PI / 2 + (PI * i) / n)));
  return P;
}
export function ellipse(x, y, L, W, a, n = 40) {
  const at = frame(x, y, a);
  return Array.from({ length: n }, (_, i) => at((L / 2) * cos((i / n) * 2 * PI), (W / 2) * sin((i / n) * 2 * PI)));
}
// point at a share t of the way from p to q
export const lerp = (p, q, t) => [p[0] + (q[0] - p[0]) * t, p[1] + (q[1] - p[1]) * t];
// point inside a four-cornered outline: s along its first edge, t along its second
export const inQuad = (Q, s, t) => lerp(lerp(Q[0], Q[1], s), lerp(Q[3], Q[2], s), t);
export const quadPart = (Q, s0, t0, s1, t1) => [inQuad(Q, s0, t0), inQuad(Q, s1, t0), inQuad(Q, s1, t1), inQuad(Q, s0, t1)];
export const len = (p, q) => hypot(q[0] - p[0], q[1] - p[1]);
export const dir = (p, q) => atan2(q[1] - p[1], q[0] - p[0]);
// four-cornered outline with its corners cut round
export function soft(Q, r, n = 4) {
  const P = [];
  Q.forEach((p, i) => {
    const a = Q[(i + Q.length - 1) % Q.length],
      b = Q[(i + 1) % Q.length],
      s = lerp(p, a, Math.min(0.45, r / len(p, a))),
      e = lerp(p, b, Math.min(0.45, r / len(p, b)));
    for (let j = 0; j <= n; j++) {
      const t = j / n;
      P.push(lerp(lerp(s, p, t), lerp(p, e, t), t));
    }
  });
  return P;
}
// folds a line from p to q into bays: n teeth, each `out` metres proud at the share `at` of its width
export function folded(p, q, n, out, at = 0.5) {
  const a = dir(p, q),
    P = [p];
  for (let i = 0; i < n; i++) {
    const m = lerp(p, q, (i + at) / n);
    P.push([m[0] + sin(a) * out, m[1] - cos(a) * out], lerp(p, q, (i + 1) / n));
  }
  return P;
}
export { rect, inset };
// a model used only a handful of times: merged into the block's own mesh instead of costing a draw call. f(b, colour) draws one at the origin
export const few =
  (k, f) =>
  (x, y, h, { a = 0, color = 0xffffff } = {}) =>
    k.solid((b) => {
      b.at(x, y, a, h);
      f(b, color);
    });
// white edge that follows an outline
export function rim(k, P, y, high, out, color = 0xdfe2e0) {
  k.solid((b) => {
    b.at(0, 0, 0, 0).ink(color, k.H.white);
    const o = k.U.inset(P, -out),
      n = P.length,
      v = (p, h) => b.P(p[0], h, -p[1]);
    for (let i = 0; i < n; i++) {
      const j = (i + 1) % n;
      b.quad(v(o[i], y - 0.1), v(o[j], y - 0.1), v(o[j], y + high), v(o[i], y + high));
      b.quad(v(o[i], y + high), v(o[j], y + high), v(P[j], y + high), v(P[i], y + high));
      b.quad(v(P[j], y - 0.1), v(P[i], y - 0.1), v(P[i], y + high), v(P[j], y + high));
      b.quad(v(P[i], y - 0.1), v(P[j], y - 0.1), v(o[j], y - 0.1), v(o[i], y - 0.1));
    }
  });
}
// a thin lit line round an outline, `out` metres proud of it
export function line(k, P, y, out, color, high = 0.14) {
  k.solid((b) => {
    b.at(0, 0, 0, 0).ink(color, k.H.neon);
    const o = k.U.inset(P, -out),
      v = (p, h) => b.P(p[0], h, -p[1]);
    for (let i = 0; i < o.length; i++) {
      const p = o[i],
        q = o[(i + 1) % o.length];
      b.quad(v(p, y), v(q, y), v(q, y + high), v(p, y + high));
    }
  });
}
// a group of whip aerials, the tallest H metres
export function whips(k, x, y, h, H) {
  [[0, 0, 1], [0.8, 0.3, 0.7], [-0.5, 0.7, 0.55]].forEach(([u, v, t]) => k.part('pole', x + u, y + v, h, { size: [0.09, H * t, 0.09], color: 0xd9dbd8 })); // prettier-ignore
}
