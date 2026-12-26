// The mesh builder of the old town, taught to work in the campus grid.
import { Mk } from '../oldtown/mk.js';
import { O, A, W } from './plan.js';
import { T } from './skin.js';
export const WHITE = 0xfaf8f3,
  TRIM = 0xe9e6e0;
export class Site extends Mk {
  constructor() {
    super();
    this.rails = []; // [points, height]: drawn as tubes from close by
    this.base();
  }
  // local x = u, y = up, z = -v
  base(y = 0) {
    return this.at(O[0], O[1], -A, y);
  }
  world(p) {
    return W(p);
  }
  // local x along the line from p to q, z out of the wall to its right; gives the length
  edge(p, q, y = 0) {
    const a = W(p),
      b = W(q);
    this.at(a[0], a[1], Math.atan2(b[1] - a[1], b[0] - a[0]), y);
    return Math.hypot(b[0] - a[0], b[1] - a[1]);
  }
  // the same, to go on with
  on(p, q, y) {
    this.edge(p, q, y);
    return this;
  }
  // flat outline at height y
  top(P, y, holes = [], ang = -A) {
    return this.flat(P.map(W), y, holes.map((h) => h.map(W)), ang); // prettier-ignore
  }
  // upright walls round an outline, counter-clockwise to face outwards
  walls(P, y0, y1, open) {
    return this.prism(P.map(W), y0, y1, { open });
  }
  // sloping face through [u, v, z]; the first two points are its eave
  face(...P) {
    this.base();
    return this.poly(P.map(([u, v, z]) => [u, z, -v]));
  }
  quad(x0, x1, y0, y1, z, U) {
    return this.poly([[x0, y0, z], [x1, y0, z], [x1, y1, z], [x0, y1, z]], U); // prettier-ignore
  }
  // a stretch of wall with openings [from, to, sill, head, bays, material], their panes set back by `deep`
  row(x0, x1, y0, y1, ops = [], deep = 0.3, col = WHITE) {
    const wall = () => this.ink(col, T.white).panel(0, 0);
    let x = x0;
    for (const [a, b, lo, hi, n = Math.max(1, Math.round((b - a) / 1.25)), kind = T.win, tint = 0xb9b9b2] of ops) {
      wall();
      if (a > x + 0.01) this.quad(x, a, y0, y1, 0);
      if (lo > y0 + 0.01) this.quad(a, b, y0, lo, 0);
      if (hi < y1 - 0.01) this.quad(a, b, hi, y1, 0);
      this.poly([[a, lo, 0], [b, lo, 0], [b, lo, -deep], [a, lo, -deep]]); // prettier-ignore
      this.poly([[a, hi, -deep], [b, hi, -deep], [b, hi, 0], [a, hi, 0]]); // prettier-ignore
      this.poly([[a, lo, 0], [a, lo, -deep], [a, hi, -deep], [a, hi, 0]]); // prettier-ignore
      this.poly([[b, lo, -deep], [b, lo, 0], [b, hi, 0], [b, hi, -deep]]); // prettier-ignore
      this.ink(tint, kind).panel((b - a) / n, hi - lo);
      this.quad(a, b, lo, hi, -deep, [[0, 0], [b - a, 0], [b - a, hi - lo], [0, hi - lo]]); // prettier-ignore
      x = b;
    }
    wall();
    if (x < x1 - 0.01) this.quad(x, x1, y0, y1, 0);
    return this;
  }
  // slab with a rim: outline, bottom, top
  slab(P, y0, y1) {
    this.walls(P, y0, y1);
    return this.top(P, y1).top(P, y0);
  }
  // railing of upright bars along points [u, v], h high on y
  rail(P, y, h = 1.05, closed = false) {
    const Q = closed ? [...P, P[0]] : P;
    for (let i = 1; i < Q.length; i++) {
      const l = this.edge(Q[i - 1], Q[i], y);
      this.ink(0xf0eeea, T.bars).panel(0.13, h);
      this.quad(0, l, 0, h, 0, [[0, 0], [l, 0], [l, h], [0, h]]); // prettier-ignore
    }
    return this;
  }
  // the hooded mouth of a duct at local x, z: a round neck of radius r, h high, that bends over towards +x turned by `ang`
  cowl(x, y, z, r, h, ang) {
    this.push().move(x, y, z).turn(ang);
    this.loft([[r, 0], [r, h]], 22); // prettier-ignore
    const at = (a, g) => {
      const q = r * (1 + 0.13 * a),
        c = r * 1.15,
        X = Math.cos(g) * q;
      return [c - (c - X) * Math.cos(a), h + (c - X) * Math.sin(a), -Math.sin(g) * q];
    };
    this.sheet((s, t) => at(t * 0.62, s * 6.2831853), 22, 4);
    this.push()
      .ink(0x2a2c2c, T.dark)
      .poly(Array.from({ length: 22 }, (_, j) => at(0.6, (j / 22) * 6.2831853).map((c, i) => (i === 1 ? c - 0.25 : c))))
      .pop();
    return this.pop();
  }
  // railing of level tubes
  tubes(P, y, h = 1.05, n = 6, r = 0.022) {
    this.base(y).ink(0xf6f4f0, T.plain).panel(0, 0);
    for (let k = 1; k <= n; k++) this.wire(P.map(([u, v]) => [u, (h * k) / n, -v]), k === n ? r * 1.4 : r, 4); // prettier-ignore
    for (const [u, v] of P) this.rod([u, 0, -v], [u, h, -v], r * 1.2, r * 1.2, 4);
    return this;
  }
}
// points along a line, about `step` metres apart, ends included
export const along = (p, q, step) => {
  const n = Math.max(1, Math.round(Math.hypot(q[0] - p[0], q[1] - p[1]) / step));
  return Array.from({ length: n + 1 }, (_, i) => [p[0] + ((q[0] - p[0]) * i) / n, p[1] + ((q[1] - p[1]) * i) / n]);
};
export const mix = (p, q, t) => [p[0] + (q[0] - p[0]) * t, p[1] + (q[1] - p[1]) * t];
// arc through angles a0 to a1 (radians, from u towards v)
export const arc = (c, r, a0, a1, n) =>
  Array.from({ length: n + 1 }, (_, i) => {
    const a = a0 + ((a1 - a0) * i) / n;
    return [c[0] + Math.cos(a) * r, c[1] + Math.sin(a) * r];
  });
