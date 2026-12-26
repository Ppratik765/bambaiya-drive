// Every building here is described once and built twice: as plain prisms that stand for it from afar (the landmark shader)
// and with the full kit once the eye comes near. Both take their masses from the same calls, so the outline of the skyline
// does not move when one takes over from the other.
import { Vector3 } from 'three';
import earcut from '../../../lib/earcut.js';
import { M } from '../../build.js';
import { H } from '../../hero/solid.js';
import * as U from '../../hero/util.js';
import { PLAN } from './plan.js';
import { LOOK } from './styles.js';
import { gear, split } from './roofs.js';

// ---- the survey ----
// first point, then steps, in decimetres
export const dec = (a) => {
  let x = 0,
    y = 0;
  const P = [];
  for (let i = 0; i < a.length; i += 2) P.push([(x += a[i]) / 10, (y += a[i + 1]) / 10]);
  return P;
};
// a surveyed building: { foot, box, all: [parts], part(number) -> { P, y0, y1 } }
const cache = new Map();
export const plan = (name) => {
  if (!cache.has(name)) {
    const [foot, ...parts] = PLAN[name],
      by = new Map(parts.map(([id, y0, y1, P]) => [id, { P: dec(P), y0: y0 / 10, y1: y1 / 10 }])),
      P = dec(foot);
    cache.set(name, {
      foot: P,
      box: U.box(P),
      ids: [...by.keys()],
      all: [...by.values()],
      part: (id) => by.get(id),
      P: (id) => by.get(id).P,
    });
  }
  return cache.get(name);
};
// a frame of its own for a building: f(u, v) -> [east, north], u along the angle a, v to its left
export const frame = (x, y, a) => {
  const c = Math.cos(a),
    s = Math.sin(a),
    f = (u, v) => [x + u * c - v * s, y + u * s + v * c];
  f.x = x;
  f.y = y;
  f.a = a;
  f.all = (P) => P.map(([u, v]) => f(u, v));
  f.back = (q, r) => [(q - x) * c + (r - y) * s, -(q - x) * s + (r - y) * c];
  f.rect = (u0, v0, u1, v1) => f.all([[u0, v0], [u1, v0], [u1, v1], [u0, v1]]); // prettier-ignore
  return f;
};
export const mid = (P) => {
  const b = U.box(P);
  return [b.x, b.y];
};
// the outline scaled about its middle
export const grow = (P, k, l = k) => {
  const b = U.box(P),
    f = frame(b.x, b.y, b.a);
  return P.map((p) => {
    const [u, v] = f.back(p[0], p[1]);
    return f(u * k, v * l);
  });
};

// ---- near: the kit ----
export class Near {
  constructor(k) {
    this.k = k;
    this.near = true;
  }
  mass(P, y0, y1, style, o = {}) {
    const [roof, program] = split(P, o.roof);
    this.k.tower(P, y0, y1, style, { ...o, roof });
    if (program) gear(this.k, P, y1, roof, program);
    return this;
  }
  shell(S, style, o = {}) {
    const { pts, y } = S[S.length - 1],
      [roof, program] = split(pts, o.closed === false ? false : o.roof);
    this.k.shell(S, style, { ...o, roof });
    if (program) gear(this.k, pts, y, roof, program);
    return this;
  }
  flat(P, y, style, o) {
    this.k.flat(P, y, style, o);
    return this;
  }
  solid(f) {
    this.k.solid(f);
    return this;
  }
  fine(f) {
    f(this.k);
    return this;
  }
  far() {
    return this;
  }
}
// ---- far: prisms ----
// the landmark shader knows fewer materials than the kit
const FEW = { [H.steel]: M.metal, [H.grille]: M.plain, [H.mirror]: M.plain, [H.gilt]: M.gold, [H.led]: M.lamp, [H.neon]: M.plain, [H.concrete]: M.stone, [H.clean]: M.white, [H.washed]: M.white, [H.limelit]: M.white, [H.flood]: M.white, [H.sheet]: M.metal, [H.deck]: M.plain, [H.pipe]: M.metal, [H.leaves]: M.leaf, [H.bed]: M.leaf, [H.water]: M.metal }; // prettier-ignore
export class Far {
  constructor(b) {
    this.b = b;
    this.near = false;
    const ink = b.ink.bind(b);
    b.ink = (c, m = 0) => ink(c, FEW[m] ?? m);
  }
  look(style, tint) {
    const n = style?.name ?? style,
      l = LOOK[n];
    if (!l) throw new Error('no far look for ' + n);
    this.b.at(0, 0).ink(l[0], l[1]);
    if (tint) this.b.col = this.b.col.map((c, i) => c * tint[i]);
  }
  mass(P, y0, y1, style, o = {}) {
    const Q = U.ccw(P),
      n = Q.length,
      b = this.b;
    let s = 0;
    for (let i = 0; i < n; i++) {
      const p = Q[i],
        q = Q[(i + 1) % n],
        l = Math.hypot(q[0] - p[0], q[1] - p[1]);
      if (!o.skip?.includes(i)) {
        this.look(o.styles?.[i] || style, o.tint);
        this.quad([...p, y0], [...q, y0], [...q, y1], [...p, y1], [[s, 0], [s + l, 0], [s + l, y1 - y0], [s, y1 - y0]]); // prettier-ignore
      }
      s += l;
    }
    if (o.roof !== false) this.flat(Q, y1, o.roof?.surface);
    return this;
  }
  quad(a, b, c, d, U) {
    const v = ([x, y, h]) => new Vector3(x, h, -y);
    this.b.quad(v(a), v(b), v(c), v(d), null, U);
  }
  flat(P, y) {
    const F = P.flat(),
      I = earcut(F),
      v = (i) => new Vector3(F[i * 2], y, -F[i * 2 + 1]);
    this.b.at(0, 0).ink(0x9c988c, M.plain);
    for (let i = 0; i < I.length; i += 3) {
      const [p, q, r] = [I[i], I[i + 1], I[i + 2]],
        A = (F[q * 2] - F[p * 2]) * (F[r * 2 + 1] - F[p * 2 + 1]) - (F[r * 2] - F[p * 2]) * (F[q * 2 + 1] - F[p * 2 + 1]);
      A > 0 ? this.b.tri(v(p), v(q), v(r)) : this.b.tri(v(p), v(r), v(q));
    }
    return this;
  }
  shell(S, style, o = {}) {
    for (let k = 1; k < S.length; k++) {
      const [a, b] = [S[k - 1], S[k]],
        n = a.pts.length;
      let s = 0;
      this.look(style);
      for (let i = 0; i < (o.closed === false ? n - 1 : n); i++) {
        const j = (i + 1) % n,
          l = Math.hypot(a.pts[j][0] - a.pts[i][0], a.pts[j][1] - a.pts[i][1]),
          y = S[0].y;
        this.quad([...a.pts[i], a.y], [...a.pts[j], a.y], [...b.pts[j], b.y], [...b.pts[i], b.y], [[s, a.y - y], [s + l, a.y - y], [s + l, b.y - y], [s, b.y - y]]); // prettier-ignore
        s += l;
      }
    }
    if (o.roof !== false && o.closed !== false) this.flat(S[S.length - 1].pts, S[S.length - 1].y);
    return this;
  }
  solid(f) {
    f(this.b);
    return this;
  }
  fine() {
    return this;
  }
  far(f) {
    f(this.b);
    return this;
  }
}
