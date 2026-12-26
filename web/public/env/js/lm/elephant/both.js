// Every building here is described once and drawn twice: plain prisms that stand for it from afar (landmark shader) and the full kit close by.
// The two classes come from the Silom site; here they learn single walls, soffits and other prisms, and this site's facades.
import { Vector3 } from 'three';
import earcut from '../../../lib/earcut.js';
import { Far as Prisms, Near as Fine, frame, mid } from '../silom/both.js';
import { ccw } from '../../hero/util.js';
import { LOOK } from './styles.js';
export { frame, mid };
export class Near extends Fine {
  // one side of a building, p to q with the outside on the right
  wall(P, y0, y1, style, o) {
    this.k.wall(P, y0, y1, style, o);
    return this;
  }
  // what only the close view has; every piece is a step of its own, so that the page never waits long
  fine(...pieces) {
    for (const f of pieces) this.k.step(() => f(this.k));
    return this;
  }
}
export class Far extends Prisms {
  look(style, tint) {
    const l = LOOK[style];
    if (!l) throw new Error('no far look for ' + style);
    this.b.at(0, 0).ink(l[0], l[1]);
    if (tint) this.b.col = this.b.col.map((c, i) => c * tint[i]);
  }
  wall(P, y0, y1, style, o = {}) {
    let s = 0;
    this.look(style, o.tint);
    for (let i = 1; i < P.length; i++) {
      const [p, q] = [P[i - 1], P[i]],
        l = Math.hypot(q[0] - p[0], q[1] - p[1]);
      this.quad([...p, y0], [...q, y0], [...q, y1], [...p, y1], [[s, 0], [s + l, 0], [s + l, y1 - y0], [s, y1 - y0]]); // prettier-ignore
      s += l;
    }
    return this;
  }
}
// A prism over the outline P (plan metres, any ink) from y0 to y1, with both ends closed: soffits, slabs, copings.
// skip: numbers of the edges without a side; holes: outlines left open, with sides of their own
export function prism(b, P, y0, y1, { holes = [], skip = [], top = true, foot = true } = {}) {
  b.at(0, 0);
  const V = (p, y) => new Vector3(p[0], y, -p[1]),
    side = (Q, out) => {
      let s = 0;
      for (let i = 0; i < Q.length; i++) {
        const p = Q[i],
          q = Q[(i + 1) % Q.length],
          l = Math.hypot(q[0] - p[0], q[1] - p[1]);
        if (out && skip.includes(i)) continue;
        const U = [[s, 0], [s + l, 0], [s + l, y1 - y0], [s, y1 - y0]]; // prettier-ignore
        b.quad(V(p, y0), V(q, y0), V(q, y1), V(p, y1), null, U);
        s += l;
      }
    },
    Q = ccw(P),
    H = holes.map((h) => [...ccw(h)].reverse());
  side(Q, true);
  H.forEach((h) => side(h));
  const F = Q.flat(),
    at = H.map((h) => {
      const n = F.length / 2;
      F.push(...h.flat());
      return n;
    }),
    I = earcut(F, at),
    p = (i) => [F[i * 2], F[i * 2 + 1]];
  for (let i = 0; i < I.length; i += 3) {
    let [x, y, z] = [I[i], I[i + 1], I[i + 2]];
    const [m, n, o] = [p(x), p(y), p(z)];
    if ((n[0] - m[0]) * (o[1] - m[1]) - (o[0] - m[0]) * (n[1] - m[1]) < 0) [y, z] = [z, y];
    const flat = [[-9e3, 0], [-9e3, 0], [-9e3, 0]]; // prettier-ignore
    if (top) b.tri(V(p(x), y1), V(p(y), y1), V(p(z), y1), null, flat);
    if (foot) b.tri(V(p(x), y0), V(p(z), y0), V(p(y), y0), null, flat);
  }
  return b;
}
// an outline with rounded corners: r metres, n steps a corner; corners listed in `keep` stay sharp
export function round(P, r, n = 6, keep = []) {
  const Q = ccw(P),
    m = Q.length,
    o = [];
  Q.forEach((p, i) => {
    if (keep.includes(i)) return o.push(p);
    const a = Q[(i + m - 1) % m],
      b = Q[(i + 1) % m],
      la = Math.hypot(a[0] - p[0], a[1] - p[1]),
      lb = Math.hypot(b[0] - p[0], b[1] - p[1]),
      d = Math.min(r, la / 2.02, lb / 2.02),
      A = [p[0] + ((a[0] - p[0]) * d) / la, p[1] + ((a[1] - p[1]) * d) / la],
      B = [p[0] + ((b[0] - p[0]) * d) / lb, p[1] + ((b[1] - p[1]) * d) / lb];
    for (let k = 0; k <= n; k++) {
      const t = k / n,
        u = 1 - t;
      o.push([u * u * A[0] + 2 * u * t * p[0] + t * t * B[0], u * u * A[1] + 2 * u * t * p[1] + t * t * B[1]]);
    }
  });
  return o;
}
