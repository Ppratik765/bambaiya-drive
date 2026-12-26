// Pieces of classical and modern dress shared by the towers.
import { Vector3 } from 'three';
import { model } from '../../props.js';
import earcut from '../../../lib/earcut.js';
import { inset } from '../../hero/util.js';
const V = (p, h) => new Vector3(p[0], h, -p[1]);
// a moulding round an outline: profile points [metres out from the wall, height]; closed or along an open line
export function band(b, P, prof, closed = true) {
  b.at(0, 0);
  const R = prof.map(([o]) => (closed ? inset(P, -o) : shift(P, o))),
    n = closed ? P.length : P.length - 1;
  for (let k = 1; k < prof.length; k++)
    for (let i = 0; i < n; i++) {
      const j = (i + 1) % P.length,
        [y0, y1] = [prof[k - 1][1], prof[k][1]];
      b.quad(V(R[k - 1][i], y0), V(R[k - 1][j], y0), V(R[k][j], y1), V(R[k][i], y1));
    }
}
// an open line moved to its right by d
export const shift = (P, d) =>
  P.map((p, i) => {
    const a = P[Math.max(0, i - 1)],
      c = P[Math.min(P.length - 1, i + 1)],
      l = Math.hypot(c[0] - a[0], c[1] - a[1]) || 1;
    return [p[0] + ((c[1] - a[1]) / l) * d, p[1] - ((c[0] - a[0]) / l) * d];
  });
// a level face of any outline, looking up or down
export function plate(b, P, h, down = false) {
  b.at(0, 0);
  const I = earcut(P.flat());
  for (let i = 0; i < I.length; i += 3) {
    const [p, q, r] = [P[I[i]], P[I[i + 1]], P[I[i + 2]]],
      up = (q[0] - p[0]) * (r[1] - p[1]) - (r[0] - p[0]) * (q[1] - p[1]) > 0;
    up !== down ? b.tri(V(p, h), V(q, h), V(r, h)) : b.tri(V(p, h), V(r, h), V(q, h));
  }
}
// a path of even width along points, as an outline
export const ribbon = (P, w) => [...shift(P, w / 2), ...shift(P, -w / 2).reverse()];
// points every `step` metres along a line: f(x, y, angle, i)
export function along(P, step, f, closed = false) {
  const Q = closed ? [...P, P[0]] : P;
  let n = 0;
  for (let i = 1; i < Q.length; i++) {
    const [p, q] = [Q[i - 1], Q[i]],
      l = Math.hypot(q[0] - p[0], q[1] - p[1]),
      m = Math.max(1, Math.round(l / step)),
      a = Math.atan2(q[1] - p[1], q[0] - p[0]);
    for (let j = 0; j < m; j++) {
      const t = (j + 0.5) / m;
      f(p[0] + (q[0] - p[0]) * t, p[1] + (q[1] - p[1]) * t, a, n++, l / m);
    }
  }
}
// stone balustrade: rail and plinth are solid, the turned balusters only stand there near the eye
export function balustrade(k, P, h, color = 0xefe4cc, closed = false) {
  const post = k.prop(
    'si-baluster',
    (b) => {
      b.ink(0xffffff, k.H.clean);
      for (const x of [-0.375, -0.125, 0.125, 0.375]) b.loft([[0.05, 0], [0.095, 0.22], [0.045, 0.55], [0.06, 0.72]], 5, x, 0, 0); // prettier-ignore
    },
    {
      range: 130,
      max: 1200,
      near: 45,
      far: model((b) => {
        for (const x of [-0.375, -0.125, 0.125, 0.375]) b.ink(0xffffff, k.H.clean).loft([[0.08, 0], [0.05, 0.72]], 4, x, 0, 0); // prettier-ignore
      }),
    },
  );
  along(P, 1, (x, y, a, i, l) => post(x, y, h + 0.14, { a, size: [l, 1, 1], color }), closed);
  k.solid((b) => {
    b.ink(color, k.H.washed);
    along(P, 9, (x, y, a, i, l) => {
      b.at(x, y, a, h).box(0, 0, 0, l, 0.14, 0.34).box(0, 0.86, 0, l, 0.16, 0.36);
      b.box(-l / 2, 0, 0, 0.42, 1.2, 0.42);
    }, closed); // prettier-ignore
  });
}
export const len = (p, q) => Math.hypot(q[0] - p[0], q[1] - p[1]);
