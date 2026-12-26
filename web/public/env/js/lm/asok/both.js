// Buildings of this site are written once and built twice, as in js/lm/silom: prisms from afar, the full kit near the eye.
// Here: the far half with this site's colours, the outlines, and the small solids that several buildings share.
import { Vector3 } from 'three';
import { Far as Prisms, Near, dec, frame, grow, mid } from '../silom/both.js';
import { M } from '../../build.js';
import * as U from '../../hero/util.js';
import { PLAN } from './plan.js';
import { LOOK } from './styles.js';
export { Near, frame, grow, mid, U };
export class Far extends Prisms {
  look(style, tint) {
    const l = LOOK[style?.name ?? style];
    if (!l) throw new Error('no far look for ' + style);
    this.b.at(0, 0).ink(l[0], l[1]);
    if (tint) this.b.col = this.b.col.map((c, i) => c * tint[i]);
  }
}
export const foot = (name) => dec(PLAN[name]);
export const V = (e, n, h) => new Vector3(e, h, -n);
// a bar of rectangular section between two points [east, north, height]: w across, h upright, p and q on its top edge
export function beam(b, p, q, w, h) {
  const l = Math.hypot(q[0] - p[0], q[1] - p[1]) || 1,
    x = ((q[1] - p[1]) / l) * (w / 2),
    y = (-(q[0] - p[0]) / l) * (w / 2),
    c = (e, s, d) => V(e[0] + x * s, e[1] + y * s, e[2] - d),
    [a, d, e, f] = [c(p, 1, h), c(q, 1, h), c(q, 1, 0), c(p, 1, 0)],
    [g, i, j, k] = [c(p, -1, h), c(q, -1, h), c(q, -1, 0), c(p, -1, 0)];
  b.at(0, 0);
  b.quad(a, d, e, f);
  b.quad(i, g, k, j);
  b.quad(f, e, j, k);
  b.quad(g, i, d, a);
  b.quad(g, a, f, k);
  b.quad(d, i, j, e);
}
// a flat panel standing along p -> q (heights of its foot in the points), high metres tall
export function pane(b, p, q, high, back = high) {
  b.at(0, 0).quad(V(...p), V(...q), V(q[0], q[1], q[2] + back), V(p[0], p[1], p[2] + high), null, [
    [0, 0],
    [Math.hypot(q[0] - p[0], q[1] - p[1]), 0],
    [Math.hypot(q[0] - p[0], q[1] - p[1]), back],
    [0, high],
  ]);
}
// a prism whose roof is cut at a slant: tops[i] over P[i] (counter-clockwise)
export function wedge(t, P, y0, tops, style, { roof = 'roof-dark', styles = {}, seed = 0.4 } = {}) {
  t.fine((k) => {
    P.forEach((p, i) => {
      const j = (i + 1) % P.length;
      k.wallTo([p, P[j]], y0, [tops[i], tops[j]], styles[i] || style, { seed });
    });
    k.slope(P.map((p, i) => [...p, tops[i] - 0.05]), roof); // prettier-ignore
  });
  t.far((b) => {
    P.forEach((p, i) => {
      const j = (i + 1) % P.length,
        q = P[j],
        l = Math.hypot(q[0] - p[0], q[1] - p[1]);
      t.look(styles[i] || style);
      b.quad(V(...p, y0), V(...q, y0), V(...q, tops[j]), V(...p, tops[i]), null, [[0, 0], [l, 0], [l, tops[j] - y0], [0, tops[i] - y0]]); // prettier-ignore
    });
    b.at(0, 0).ink(0x8c8a82, M.plain);
    for (let i = 1; i + 1 < P.length; i++) b.tri(V(...P[0], tops[0]), V(...P[i], tops[i]), V(...P[i + 1], tops[i + 1]));
  });
}
// part of a polyline between two chainages, and a point on it
export const lengths = (P) => {
  const s = [0];
  for (let i = 1; i < P.length; i++) s.push(s[i - 1] + Math.hypot(P[i][0] - P[i - 1][0], P[i][1] - P[i - 1][1]));
  return s;
};
export const on = (P, d, s = lengths(P)) => {
  let i = 1;
  while (i < P.length - 1 && s[i] < d) i++;
  const w = (d - s[i - 1]) / (s[i] - s[i - 1] || 1),
    [p, q] = [P[i - 1], P[i]];
  return [p[0] + (q[0] - p[0]) * w, p[1] + (q[1] - p[1]) * w, Math.atan2(q[1] - p[1], q[0] - p[0])];
};
export const cut = (P, a, b) => {
  const s = lengths(P);
  return [on(P, a, s).slice(0, 2), ...P.filter((_, i) => s[i] > a + 0.05 && s[i] < b - 0.05), on(P, b, s).slice(0, 2)];
};
// a circle sector or a whole circle as an outline
export const arc = (x, y, r, a0, a1, n) =>
  Array.from({ length: n + 1 }, (_, i) => {
    const a = a0 + ((a1 - a0) * i) / n;
    return [x + Math.cos(a) * r, y + Math.sin(a) * r];
  });
export const round = (x, y, r, n = 20) => arc(x, y, r, 0, Math.PI * 2 * (1 - 1 / n), n - 1);
