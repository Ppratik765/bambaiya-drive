// A small modelling kit for the temple. Every corner carries its distance in metres from the four edges of its face, so the shader can lay
// borders, mouldings and flowers by itself and a bordered roof slope is still only two triangles.
import * as THREE from 'three';
// what a surface is made of; drawn in shade.js
export const Q = {
  white: 0, // lime wash, rain-streaked
  clean: 1, // the same, kept new
  tile: 2, // glazed roof tiles; p: width of the border in units of 1.2 m; q: border colours, see bord() below
  gold: 3, // gilded, smooth; q = 1: a row of lotus petals
  carved: 4, // gilded scrollwork on glass of the given colour, mirrored about u = 0; p: how much larger; q: height of the gable in units of 40 m
  china: 5, // porcelain mosaic: given colour with rows of flowers; p: size of a flower in metres; q: colour of the edging
  stone: 6, // granite in courses; p = 1: carved from one block
  door: 7, // lacquered leaves, gold on the given colour
  inside: 8, // dim interior, warm after dark
  wood: 9, // painted
  lamp: 10, // light after dark
  paving: 11,
  lawn: 12,
  pond: 13,
  buddha: 14, // soft old gold; q: how much daylight is kept out
  leaf: 15, // clipped trees
  rock: 16, // heaped stone, streaked and mossy
  relief: 17, // carved marble frieze
  cloth: 18, // awnings
  rooms: 19, // plain town house walls with windows, for the distance
  bell: 20, // bronze
  plain: 21,
  mural: 22, // walls painted all over, indoors
};
const sub = (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]],
  dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2],
  cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]],
  unit = (a) => {
    const l = Math.hypot(...a) || 1;
    return [a[0] / l, a[1] / l, a[2] / l];
  };
export const lerp = (a, b, t) => a.map((x, i) => x + (b[i] - x) * t);
const WIDE = [99, 99, 99, 99];
// distance of p from the line through a and b
const away = (p, a, b) => {
  const d = unit(sub(b, a)),
    q = sub(p, a),
    t = dot(q, d);
  return Math.hypot(q[0] - d[0] * t, q[1] - d[1] * t, q[2] - d[2] * t);
};
export class Geo {
  constructor(chunk = 0, cap = 6000) {
    this.chunk = chunk;
    this.n = this.i = 0;
    this.room(cap);
    this.m = [1, 0, 0, 0, 1, 0, 0, 0, 1, 0, 0, 0]; // images of the three axes, then the origin
    this.st = [];
    this.ink(0xffffff, 0);
  }
  room(cap) {
    const g = (T, k, o) => {
      const a = new T(cap * k);
      if (o) a.set(o);
      return a;
    };
    this.cap = cap;
    this.P = g(Float32Array, 3, this.P);
    this.N = g(Int8Array, 4, this.N);
    this.C = g(Uint8Array, 4, this.C);
    this.X = g(Uint8Array, 4, this.X);
    this.W = g(Float32Array, 2, this.W);
    this.E = g(Uint16Array, 4, this.E); // in 1/500 m
    this.I = g(Uint32Array, 3, this.I);
  }
  // ---- where ----
  // plan metres east and north, angle from east, height; x then runs along the angle, y up, z to the right of x
  at(x, yN, a = 0, h = 0) {
    const c = Math.cos(a),
      s = Math.sin(a);
    this.m = [c, 0, -s, 0, 1, 0, s, 0, c, x, h, -yN];
    return this;
  }
  push() {
    this.st.push([this.m, this.c, this.x]);
    return this;
  }
  pop() {
    [this.m, this.c, this.x] = this.st.pop();
    return this;
  }
  move(x, y, z) {
    const m = (this.m = [...this.m]);
    for (let i = 0; i < 3; i++) m[9 + i] += m[i] * x + m[3 + i] * y + m[6 + i] * z;
    return this;
  }
  turn(a) {
    const m = this.m,
      c = Math.cos(a),
      s = Math.sin(a),
      o = [...m];
    for (let i = 0; i < 3; i++) {
      o[i] = m[i] * c - m[6 + i] * s;
      o[6 + i] = m[i] * s + m[6 + i] * c;
    }
    this.m = o;
    return this;
  }
  size(x, y = x, z = x) {
    this.m = this.m.map((q, i) => (i < 3 ? q * x : i < 6 ? q * y : i < 9 ? q * z : q));
    return this;
  }
  // ---- what ----
  // colour, material (see shade.js), night light 0..1, two free numbers 0..1
  ink(c, mat = 0, glow = 0, p = 0, q = 0) {
    this.c = [(c >> 16) & 255, (c >> 8) & 255, c & 255, mat];
    this.x = [p * 255, q * 255, Math.min(255, glow * 255), this.chunk];
    return this;
  }
  lit(glow) {
    this.x = [this.x[0], this.x[1], Math.min(255, glow * 255), this.x[3]];
    return this;
  }
  v(p, n, u, w, e = WIDE, glow) {
    if (this.n >= this.cap) this.room(this.cap * 2);
    const m = this.m,
      k = this.n++,
      a = k * 3,
      b = k * 4,
      [x, y, z] = p,
      A = this.P,
      B = this.N,
      F = this.E;
    A[a] = m[0] * x + m[3] * y + m[6] * z + m[9];
    A[a + 1] = m[1] * x + m[4] * y + m[7] * z + m[10];
    A[a + 2] = m[2] * x + m[5] * y + m[8] * z + m[11];
    // normals: scale is undone by dividing with the squared length of each axis
    const X = n[0] / (m[0] * m[0] + m[1] * m[1] + m[2] * m[2]),
      Y = n[1] / (m[3] * m[3] + m[4] * m[4] + m[5] * m[5]),
      Z = n[2] / (m[6] * m[6] + m[7] * m[7] + m[8] * m[8]),
      r = m[0] * X + m[3] * Y + m[6] * Z,
      s = m[1] * X + m[4] * Y + m[7] * Z,
      t = m[2] * X + m[5] * Y + m[8] * Z,
      l = 127 / (Math.sqrt(r * r + s * s + t * t) || 1);
    B[b] = Math.round(r * l);
    B[b + 1] = Math.round(s * l);
    B[b + 2] = Math.round(t * l);
    for (let i = 0; i < 4; i++) {
      this.C[b + i] = this.c[i];
      this.X[b + i] = this.x[i];
      F[b + i] = Math.min(65535, Math.max(0, e[i] * 500));
    }
    if (glow !== undefined) this.X[b + 2] = Math.max(0, Math.min(255, glow * 255));
    this.W[k * 2] = u;
    this.W[k * 2 + 1] = w;
    return k;
  }
  face(a, b, c) {
    if (this.i + 3 > this.I.length) {
      const o = new Uint32Array(this.I.length * 2);
      o.set(this.I);
      this.I = o;
    }
    this.I[this.i++] = a;
    this.I[this.i++] = b;
    this.I[this.i++] = c;
  }
  // corners as seen from outside: lower left, lower right, upper right, upper left.
  // o.N: four normals, o.U: four uv pairs (metres along and up by default), o.E: edge distances, false for none, o.G: night light per corner
  quad(a, b, c, d, o = {}) {
    let n;
    const f = () => (n ??= unit(cross(sub(c, a), sub(d, b)))),
      N = o.N,
      P = [a, b, c, d];
    let U = o.U;
    if (!U) {
      const x = unit(Math.hypot(...sub(b, a)) > 1e-3 ? sub(b, a) : sub(c, d)),
        y = cross(f(), x);
      U = P.map((p) => {
        const q = sub(p, a);
        return [dot(q, x) + (o.u || 0), dot(q, y) + (o.w || 0)];
      });
    }
    const s = o.s || WIDE.map(() => 0),
      E =
        o.E === false
          ? null
          : o.E || P.map((p) => [away(p, a, d) + s[0], away(p, b, c) + s[1], away(p, a, b) + s[2], away(p, d, c) + s[3]]),
      k = P.map((p, i) => this.v(p, N ? N[i] : f(), U[i][0], U[i][1], E ? E[i] : WIDE, o.G?.[i]));
    this.face(k[0], k[1], k[2]);
    this.face(k[0], k[2], k[3]);
    return this;
  }
  tri(a, b, c, o = {}) {
    const n = unit(cross(sub(b, a), sub(c, a))),
      x = unit(sub(b, a)),
      y = cross(n, x),
      k = [a, b, c].map((p, i) => {
        const q = sub(p, a),
          u = o.U ? o.U[i] : [dot(q, x), dot(q, y)];
        return this.v(
          p,
          o.N ? o.N[i] : n,
          u[0],
          u[1],
          o.E === false ? WIDE : [away(p, a, c), away(p, b, c), away(p, a, b), 99],
          o.G?.[i],
        );
      });
    this.face(...k);
    return this;
  }
  // box standing on y, centred on x and z. t: size of the top as a share of the foot; o.sides: skip bottom always; o.top: false leaves the lid off
  box(x, y, z, l, h, w, t = 1, o = {}) {
    const a = l / 2,
      b = w / 2,
      A = a * t,
      B = b * t,
      p = (i, j, k) => (j ? [x + i * A, y + h, z + k * B] : [x + i * a, y, z + k * b]),
      s = (q, r) => this.quad(p(q[0], 0, q[1]), p(r[0], 0, r[1]), p(r[0], 1, r[1]), p(q[0], 1, q[1]), o);
    s([-1, 1], [1, 1]);
    s([1, 1], [1, -1]);
    if (o.back !== false) s([1, -1], [-1, -1]);
    s([-1, -1], [-1, 1]);
    if (o.top !== false) this.quad(p(-1, 1, 1), p(1, 1, 1), p(1, 1, -1), p(-1, 1, -1), o);
    return this;
  }
  // stack of sections: prof = [[radius, height, night light?], ...]; sec = number of sides of a round one, or an outline of unit size
  loft(prof, sec = 16, x = 0, y = 0, z = 0) {
    const round = typeof sec === 'number',
      S = round
        ? Array.from({ length: sec }, (_, i) => [Math.cos((i / sec) * 2 * Math.PI), Math.sin((i / sec) * 2 * Math.PI)])
        : sec,
      n = S.length;
    // slope of the profile above and below each point: gentle bends of round ones are shaded smooth, sharp ones stay sharp
    const slope = (k) => {
        const [a, b] = [prof[k], prof[k + 1]];
        return a && b && Math.abs(a[0] - b[0]) + Math.abs(a[1] - b[1]) > 1e-4 ? unit([b[1] - a[1], a[0] - b[0], 0]) : null;
      },
      soft = (k, o) => {
        const a = slope(k),
          b = slope(o);
        return b && dot(a, b) > 0.6 ? unit([a[0] + b[0], a[1] + b[1], 0]) : a;
      };
    for (let k = 0; k + 1 < prof.length; k++) {
      const [r0, h0, g0] = prof[k],
        [r1, h1, g1] = prof[k + 1];
      if (Math.abs(r0 - r1) + Math.abs(h0 - h1) < 1e-4) continue;
      let run = 0;
      for (let i = 0; i < n; i++) {
        const a = S[(i + 1) % n],
          b = S[i],
          P = (s, r, h) => [x + s[0] * r, y + h, z + s[1] * r],
          len = Math.hypot(a[0] - b[0], a[1] - b[1]) * Math.max(r0, r1);
        let N = null;
        if (round) {
          const g = (q, [e, f]) => [q[0] * e, f, q[1] * e],
            lo = soft(k, k - 1),
            hi = soft(k, k + 1);
          N = [g(a, lo), g(b, lo), g(b, hi), g(a, hi)];
        }
        const G = g0 === undefined ? null : [g0, g0, g1, g1];
        if (r1 < 1e-3) this.tri(P(a, r0, h0), P(b, r0, h0), P(b, 0, h1), { N, G });
        else if (r0 < 1e-3)
          this.tri(P(a, 0, h0), P(b, r1, h1), P(a, r1, h1), { N: N && [N[0], N[2], N[3]], G: G && [g0, g1, g1] });
        else if (round) {
          const L = 2 * Math.PI * Math.max(r0, r1),
            H = Math.hypot(h1 - h0, r1 - r0);
          this.quad(P(a, r0, h0), P(b, r0, h0), P(b, r1, h1), P(a, r1, h1), {
            N,
            G,
            U: [[run + len, h0], [run, h0], [run, h1], [run + len, h1]], // prettier-ignore
            // the whole way round counts as one field
            E: [[L - run - len, run + len, 0, H], [L - run, run, 0, H], [L - run, run, H, 0], [L - run - len, run + len, H, 0]], // prettier-ignore
          });
        } else this.quad(P(a, r0, h0), P(b, r0, h0), P(b, r1, h1), P(a, r1, h1), { G });
        run += len;
      }
    }
    return this;
  }
  // rod with a tapering diamond or round section along points [[x, y, z, r], ...]
  tube(pts, seg = 4) {
    const R = pts.map((p, i) => {
      const d = unit(sub(pts[Math.min(i + 1, pts.length - 1)], pts[Math.max(i - 1, 0)])),
        s = Math.abs(d[2]) < 0.8 ? [0, 0, 1] : [1, 0, 0],
        e = unit(cross(d, s)),
        f = cross(e, d);
      return Array.from({ length: seg }, (_, j) => {
        const t = (j / seg) * 2 * Math.PI,
          n = [0, 1, 2].map((q) => e[q] * Math.cos(t) + f[q] * Math.sin(t));
        return [[p[0] + n[0] * p[3], p[1] + n[1] * p[3], p[2] + n[2] * p[3]], n];
      });
    });
    let w = 0;
    for (let i = 0; i + 1 < pts.length; i++) {
      const l = Math.hypot(...sub(pts[i + 1], pts[i]));
      for (let j = 0; j < seg; j++) {
        const k = (j + 1) % seg,
          [a, b, c, d] = [R[i][j], R[i][k], R[i + 1][k], R[i + 1][j]],
          o = { U: [[j, w], [j + 1, w], [j + 1, w + l], [j, w + l]], N: [a[1], b[1], c[1], d[1]], E: false }; // prettier-ignore
        if (pts[i + 1][3] < 0.004) this.tri(a[0], b[0], c[0], { U: o.U, N: o.N, E: false });
        else this.quad(a[0], b[0], c[0], d[0], o);
      }
      w += l;
    }
    return this;
  }
  // flat polygon at height y from local [x, z] points (convex, or a fan from its first point works)
  floor(P, y, o = {}) {
    const k = P.map((p) => this.v([p[0], y, p[1]], [0, 1, 0], p[0], -p[1], WIDE, o.g));
    for (let i = 1; i + 1 < k.length; i++) this.face(k[0], k[i], k[i + 1]);
    return this;
  }
  // everything another one holds
  join(g) {
    const b = this.n;
    while (this.n + g.n > this.cap) this.room(this.cap * 2);
    for (const [k, w] of [['P', 3], ['N', 4], ['C', 4], ['X', 4], ['W', 2], ['E', 4]]) this[k].set(g[k].subarray(0, g.n * w), b * w); // prettier-ignore
    this.n += g.n;
    while (this.i + g.i > this.I.length) {
      const o = new Uint32Array(this.I.length * 2);
      o.set(this.I);
      this.I = o;
    }
    for (let i = 0; i < g.i; i++) this.I[this.i++] = g.I[i] + b;
    return this;
  }
  geo(T = THREE.BufferGeometry) {
    const g = new T(),
      n = this.n,
      f = (a, k, norm = false) => new THREE.BufferAttribute(a.slice(0, n * k), k, norm);
    g.setAttribute('position', f(this.P, 3));
    g.setAttribute('aN', f(this.N, 4, true));
    g.setAttribute('aC', f(this.C, 4));
    g.setAttribute('aX', f(this.X, 4));
    g.setAttribute('aW', f(this.W, 2));
    g.setAttribute('aE', f(this.E, 4));
    g.setIndex(new THREE.BufferAttribute(n < 65536 ? new Uint16Array(this.I.subarray(0, this.i)) : this.I.slice(0, this.i), 1));
    g.computeBoundingSphere();
    return g;
  }
}
// ---- outlines of unit size, points [x, z] ----
export const SQUARE = [
  [1, 1],
  [-1, 1],
  [-1, -1],
  [1, -1],
];
// square whose corners fold inwards in k steps of d
export const folded = (k, d) => {
  const q = [];
  for (let i = 0; i <= k; i++) {
    q.push([1 - d * i, 1 - d * (k - i)]);
    if (i < k) q.push([1 - d * (i + 1), 1 - d * (k - i)]);
  }
  const o = [];
  for (let r = 0; r < 4; r++) for (const [x, z] of q) o.push([[x, z], [-z, x], [-x, -z], [z, -x]][r]); // prettier-ignore
  return o;
};
// the same with steps of uneven depth S, equal when read from either end
export const notched = (S) => {
  const T = S.reduce((a, b) => a + b, 0),
    q = [];
  let a = 0;
  for (let i = 0; i <= S.length; i++) {
    q.push([1 - a, 1 - T + a]);
    if (i < S.length) q.push([1 - (a += S[i]), 1 - T + a - S[i]]);
  }
  const o = [];
  for (let r = 0; r < 4; r++) for (const [x, z] of q) o.push([[x, z], [-z, x], [-x, -z], [z, -x]][r]); // prettier-ignore
  return o;
};
// square with its corners cut off: f = half the length of a remaining side
export const eight = (f) => [
  [1, f],
  [f, 1],
  [-f, 1],
  [-1, f],
  [-1, -f],
  [-f, -1],
  [f, -1],
  [1, -f],
];
