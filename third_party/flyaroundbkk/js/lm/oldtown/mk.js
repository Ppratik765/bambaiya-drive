// Modelling kit of the old town. Used like Build (js/build.js: at, push, pop, move, turn, ink, box, loft, rod), but every vertex also carries a second
// colour, the size of the panel it lies on and baked floodlight, and everything is indexed and packed into 40 bytes.
// Local axes: x along, y up, z to the right of x (south when the angle is 0). Outlines for prism() and flat() are plan points (east, north).
import * as THREE from 'three';
import earcut from '../../../lib/earcut.js';
export const T = {
  plaster: 0, // limewashed wall
  gilt: 1, // gold leaf
  mosaic: 2, // gold glass mosaic
  tile: 3, // glazed roof tiles; second colour: borders; panel size: length along the eave, length down the slope
  carve: 4, // carved panel from the ornament sheets: panel.x = sheet (see art.js), panel.y = look (0 gold on glass, 1 one colour, 2 gold line on lacquer)
  stone: 5, // panel: size of the blocks; 0 = no joints
  paving: 6, // panel: size of the slabs
  rock: 7,
  soil: 8,
  lacquer: 9,
  opening: 10, // doorway, arch or window with a room behind; panel: its width and height; colour: walls inside; second colour: light inside
  bronze: 11,
  lamp: 12,
  china: 13, // porcelain flowers
  leaf: 14, // clipped shrubs
  wood: 15,
  spire: 16, // gilded metal with ringed joints
  grass: 17,
  block: 18, // walls of a big house with their windows; panel: width of a bay, height of the topmost window head
}; // prettier-ignore
const pow = (c) => Math.round(Math.sqrt(Math.pow(c / 255, 2.2)) * 255);
export const rgb = (h) => [pow((h >> 16) & 255), pow((h >> 8) & 255), pow(h & 255)];
const clamp = (x, a, b) => Math.max(a, Math.min(b, x));
// outline drawn in by d metres
export function inset(P, d) {
  const n = P.length;
  return P.map((p, i) => {
    const a = P[(i + n - 1) % n],
      c = P[(i + 1) % n],
      u = [p[0] - a[0], p[1] - a[1]],
      v = [c[0] - p[0], c[1] - p[1]],
      l = Math.hypot(...u) || 1,
      m = Math.hypot(...v) || 1,
      x = -u[1] / l - v[1] / m,
      y = u[0] / l + v[0] / m,
      k = d / Math.max(0.5, (x * x + y * y) / 2);
    return [p[0] + x * k, p[1] + y * k];
  });
}
export class Mk {
  constructor() {
    this.n = 0;
    this.i = 0;
    this.grow(2048);
    this.ix = new Uint32Array(8192);
    this.m = [1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0];
    this.st = [];
    this.ink(0xffffff, T.plaster);
    this.e = [0, 0];
    this.fl = null;
  }
  grow(cap) {
    const g = (A, k, old) => {
      const a = new A(cap * k);
      if (old) a.set(old);
      return a;
    };
    this.cap = cap;
    this.p = g(Float32Array, 3, this.p);
    this.nr = g(Int8Array, 4, this.nr);
    this.c = g(Uint8Array, 4, this.c);
    this.d = g(Uint8Array, 4, this.d);
    this.u = g(Float32Array, 4, this.u);
  }
  // ---- where ----
  at(x, yN, ang = 0, y = 0) {
    const c = Math.cos(ang),
      s = Math.sin(ang);
    this.m = [c, 0, s, x, 0, 1, 0, y, -s, 0, c, -yN];
    return this;
  }
  mul(a0, a1, a2, a3, b0, b1, b2, b3, c0, c1, c2, c3) {
    const m = this.m,
      o = [];
    for (let r = 0; r < 12; r += 4) {
      const [p, q, s, t] = [m[r], m[r + 1], m[r + 2], m[r + 3]];
      o.push(p * a0 + q * b0 + s * c0, p * a1 + q * b1 + s * c1, p * a2 + q * b2 + s * c2, p * a3 + q * b3 + s * c3 + t);
    }
    this.m = o;
    return this;
  }
  push() {
    this.st.push([this.m, this.col, this.col2, this.mat, this.e, this.fl]);
    return this;
  }
  pop() {
    [this.m, this.col, this.col2, this.mat, this.e, this.fl] = this.st.pop();
    return this;
  }
  move(x, y, z) {
    return this.mul(1, 0, 0, x, 0, 1, 0, y, 0, 0, 1, z);
  }
  turn(a) {
    const c = Math.cos(a),
      s = Math.sin(a);
    return this.mul(c, 0, s, 0, 0, 1, 0, 0, -s, 0, c, 0);
  }
  tilt(ax, az = 0) {
    let c = Math.cos(ax),
      s = Math.sin(ax);
    this.mul(1, 0, 0, 0, 0, c, -s, 0, 0, s, c, 0);
    c = Math.cos(az);
    s = Math.sin(az);
    return this.mul(c, -s, 0, 0, s, c, 0, 0, 0, 0, 1, 0);
  }
  size(x, y = x, z = x) {
    return this.mul(x, 0, 0, 0, 0, y, 0, 0, 0, 0, z, 0);
  }
  // ---- what ----
  ink(c, mat = T.plaster, c2 = 0x808080) {
    this.col = typeof c === 'number' ? rgb(c) : c;
    this.col2 = typeof c2 === 'number' ? rgb(c2) : c2;
    this.mat = mat;
    return this;
  }
  panel(a, b) {
    this.e = [a, b];
    return this;
  }
  // floodlights after dark: strength s at height y0 (world), falling off over H metres; flood(0) switches them off
  flood(s, y0 = 0, H = 8) {
    this.fl = s ? [s, y0, H] : null;
    return this;
  }
  // ---- vertices ----
  v(x, y, z, a, b, c, u, w) {
    if (this.n >= this.cap) this.grow(this.cap * 2);
    const m = this.m,
      i = this.n++,
      k = i * 4,
      Y = m[4] * x + m[5] * y + m[6] * z + m[7];
    this.p[i * 3] = m[0] * x + m[1] * y + m[2] * z + m[3];
    this.p[i * 3 + 1] = Y;
    this.p[i * 3 + 2] = m[8] * x + m[9] * y + m[10] * z + m[11];
    // normals go through the cofactor matrix, so that stretching is allowed
    const X = (m[5] * m[10] - m[6] * m[9]) * a + (m[6] * m[8] - m[4] * m[10]) * b + (m[4] * m[9] - m[5] * m[8]) * c,
      N = (m[2] * m[9] - m[1] * m[10]) * a + (m[0] * m[10] - m[2] * m[8]) * b + (m[1] * m[8] - m[0] * m[9]) * c,
      Z = (m[1] * m[6] - m[2] * m[5]) * a + (m[2] * m[4] - m[0] * m[6]) * b + (m[0] * m[5] - m[1] * m[4]) * c,
      l = 127 / (Math.hypot(X, N, Z) || 1);
    this.nr[k] = Math.round(X * l);
    this.nr[k + 1] = Math.round(N * l);
    this.nr[k + 2] = Math.round(Z * l);
    this.nr[k + 3] = this.mat;
    const q = this.col,
      r = this.col2,
      f = this.fl;
    this.c[k] = q[0];
    this.c[k + 1] = q[1];
    this.c[k + 2] = q[2];
    this.c[k + 3] = f ? clamp(Math.round(170 * f[0] * Math.exp(-Math.abs(Y - f[1]) / f[2])), 0, 255) : 0;
    this.d[k] = r[0];
    this.d[k + 1] = r[1];
    this.d[k + 2] = r[2];
    this.d[k + 3] = 255;
    this.u[k] = u;
    this.u[k + 1] = w;
    this.u[k + 2] = this.e[0];
    this.u[k + 3] = this.e[1];
    return i;
  }
  t3(a, b, c) {
    if (this.i + 3 > this.ix.length) {
      const o = this.ix;
      this.ix = new Uint32Array(o.length * 2);
      this.ix.set(o);
    }
    this.ix[this.i++] = a;
    this.ix[this.i++] = b;
    this.ix[this.i++] = c;
    return this;
  }
  // flat polygon, counter-clockwise seen from its front; U: its texture coordinates, metres along its first edge when left out
  poly(P, U) {
    let a = 0,
      b = 0,
      c = 0;
    const n = P.length;
    for (let i = 0; i < n; i++) {
      const p = P[i],
        q = P[(i + 1) % n];
      a += (p[1] - q[1]) * (p[2] + q[2]);
      b += (p[2] - q[2]) * (p[0] + q[0]);
      c += (p[0] - q[0]) * (p[1] + q[1]);
    }
    if (!U) {
      const l = Math.hypot(a, b, c) || 1,
        e = [P[1][0] - P[0][0], P[1][1] - P[0][1], P[1][2] - P[0][2]],
        k = Math.hypot(...e) || 1,
        t = e.map((x) => x / k),
        s = [(b * t[2] - c * t[1]) / l, (c * t[0] - a * t[2]) / l, (a * t[1] - b * t[0]) / l];
      U = P.map((p) => {
        const d = [p[0] - P[0][0], p[1] - P[0][1], p[2] - P[0][2]];
        return [d[0] * t[0] + d[1] * t[1] + d[2] * t[2], d[0] * s[0] + d[1] * s[1] + d[2] * s[2]];
      });
    }
    const f = P.map((p, i) => this.v(p[0], p[1], p[2], a, b, c, U[i][0], U[i][1]));
    for (let i = 1; i < n - 1; i++) this.t3(f[0], f[i], f[i + 1]);
    return this;
  }
  // box standing on y: centre x, z; length, height, width; top: how much of the footprint is left at the top
  box(x, y, z, l, h, w, top = 1, { bottom = false, lid = true } = {}) {
    const a = l / 2,
      b = w / 2,
      A = a * top,
      B = b * top,
      Y = y + h;
    this.poly([[x - a, y, z + b], [x + a, y, z + b], [x + A, Y, z + B], [x - A, Y, z + B]], [[-a, y], [a, y], [a, Y], [-a, Y]]);
    this.poly([[x + a, y, z - b], [x - a, y, z - b], [x - A, Y, z - B], [x + A, Y, z - B]], [[-a, y], [a, y], [a, Y], [-a, Y]]);
    this.poly([[x + a, y, z + b], [x + a, y, z - b], [x + A, Y, z - B], [x + A, Y, z + B]], [[-b, y], [b, y], [b, Y], [-b, Y]]);
    this.poly([[x - a, y, z - b], [x - a, y, z + b], [x - A, Y, z + B], [x - A, Y, z - B]], [[-b, y], [b, y], [b, Y], [-b, Y]]);
    if (lid) this.poly([[x - A, Y, z + B], [x + A, Y, z + B], [x + A, Y, z - B], [x - A, Y, z - B]]);
    if (bottom) this.poly([[x - a, y, z - b], [x + a, y, z - b], [x + a, y, z + b], [x - a, y, z + b]]);
    return this;
  } // prettier-ignore
  // surface f(s, t) -> [x, y, z] for s, t in 0..1 with smooth normals; its front is the side from which s runs right and t runs up
  // U(s, t) -> texture coordinates
  sheet(f, nu, nv, U = (s, t) => [s, t]) {
    const e = 1e-3,
      base = this.n;
    for (let j = 0; j <= nv; j++)
      for (let i = 0; i <= nu; i++) {
        const s = i / nu,
          t = j / nv,
          p = f(s, t),
          a = f(Math.max(0, s - e), t),
          b = f(Math.min(1, s + e), t),
          c = f(s, Math.max(0, t - e)),
          d = f(s, Math.min(1, t + e)),
          x = [b[0] - a[0], b[1] - a[1], b[2] - a[2]],
          y = [d[0] - c[0], d[1] - c[1], d[2] - c[2]],
          q = U(s, t);
        let n = [x[1] * y[2] - x[2] * y[1], x[2] * y[0] - x[0] * y[2], x[0] * y[1] - x[1] * y[0]];
        if (Math.hypot(...n) < 1e-14) n = [0, 1, 0];
        this.v(p[0], p[1], p[2], n[0], n[1], n[2], q[0], q[1]);
      }
    for (let j = 0; j < nv; j++)
      for (let i = 0; i < nu; i++) {
        const a = base + j * (nu + 1) + i;
        this.t3(a, a + 1, a + nu + 2).t3(a, a + nu + 2, a + nu + 1);
      }
    return this;
  }
  // stacked sections: prof = [[radius, height], ...]; sec = number of sides of a round body, or a unit outline [[x, z], ...] with flat sides.
  // Neighbouring bands of a round body that meet at a blunt angle are shaded as one curve.
  loft(prof, sec = 24, x = 0, y = 0, z = 0) {
    const round = typeof sec === 'number',
      S = round
        ? Array.from({ length: sec }, (_, i) => [Math.cos((i / sec) * 6.2831853), -Math.sin((i / sec) * 6.2831853)])
        : sec,
      n = S.length,
      m = prof.length - 1,
      L = [0],
      band = [];
    for (let i = 0; i < n; i++) L.push(L[i] + Math.hypot(S[(i + 1) % n][0] - S[i][0], S[(i + 1) % n][1] - S[i][1]));
    let up = 0;
    const V = [0];
    for (let k = 0; k < m; k++) {
      const dr = prof[k + 1][0] - prof[k][0],
        dh = prof[k + 1][1] - prof[k][1],
        l = Math.hypot(dr, dh) || 1;
      band.push([dh / l, -dr / l]);
      V.push((up += l));
    }
    const nrm = (k, j) => {
      // normal of band k at its lower (0) or upper (1) edge
      const a = band[k],
        b = band[j ? k + 1 : k - 1];
      if (!round || !b || a[0] * b[0] + a[1] * b[1] < 0.72) return a;
      const s = [a[0] + b[0], a[1] + b[1]],
        l = Math.hypot(...s);
      return [s[0] / l, s[1] / l];
    };
    for (let k = 0; k < m; k++) {
      const [r0, h0] = prof[k],
        [r1, h1] = prof[k + 1],
        R = Math.max(r0, r1);
      if (Math.abs(r0 - r1) + Math.abs(h0 - h1) < 1e-5) continue;
      if (round) {
        const a = nrm(k, 0),
          b = nrm(k, 1),
          q = this.n;
        for (let i = 0; i <= n; i++) {
          const s = S[i % n];
          this.v(x + s[0] * r0, y + h0, z + s[1] * r0, s[0] * a[0], a[1], s[1] * a[0], L[i] * R, V[k]);
          this.v(x + s[0] * r1, y + h1, z + s[1] * r1, s[0] * b[0], b[1], s[1] * b[0], L[i] * R, V[k + 1]);
        }
        for (let i = 0; i < n; i++) {
          const o = q + i * 2;
          if (r0 > 1e-3) this.t3(o, o + 2, o + 3);
          if (r1 > 1e-3) this.t3(o, o + 3, o + 1);
          else if (r0 <= 1e-3) continue;
        }
      } else
        for (let i = 0; i < n; i++) {
          const a = S[i],
            b = S[(i + 1) % n],
            P = [
              [x + a[0] * r0, y + h0, z + a[1] * r0],
              [x + b[0] * r0, y + h0, z + b[1] * r0],
              [x + b[0] * r1, y + h1, z + b[1] * r1],
              [x + a[0] * r1, y + h1, z + a[1] * r1],
            ],
            U = [
              [L[i] * R, V[k]],
              [L[i + 1] * R, V[k]],
              [L[i + 1] * R, V[k + 1]],
              [L[i] * R, V[k + 1]],
            ];
          if (r1 < 1e-3) this.poly(P.slice(0, 3), U.slice(0, 3));
          else if (r0 < 1e-3) this.poly([P[0], P[2], P[3]], [U[0], U[2], U[3]]);
          else this.poly(P, U);
        }
    }
    return this;
  }
  // one band of a carved sheet round a body: n repeats round it, the sheet's full height between the two edges
  collar(sec, r0, y0, r1, y1, n) {
    const m = sec.length,
      L = [0];
    for (let i = 0; i < m; i++) L.push(L[i] + Math.hypot(sec[(i + 1) % m][0] - sec[i][0], sec[(i + 1) % m][1] - sec[i][1]));
    for (let i = 0; i < m; i++) {
      const a = sec[i],
        c = sec[(i + 1) % m],
        u = (L[i] / L[m]) * n,
        w = (L[i + 1] / L[m]) * n;
      this.poly([[a[0] * r0, y0, a[1] * r0], [c[0] * r0, y0, c[1] * r0], [c[0] * r1, y1, c[1] * r1], [a[0] * r1, y1, a[1] * r1]], [[u, 0], [w, 0], [w, 1], [u, 1]]); // prettier-ignore
    }
    return this;
  }
  rod(a, b, r, r2 = r, seg = 6) {
    const d = [b[0] - a[0], b[1] - a[1], b[2] - a[2]],
      l = Math.hypot(...d) || 1,
      t = d.map((q) => q / l),
      s = Math.abs(t[1]) > 0.95 ? [1, 0, 0] : [0, 1, 0],
      X = (p, q) => [p[1] * q[2] - p[2] * q[1], p[2] * q[0] - p[0] * q[2], p[0] * q[1] - p[1] * q[0]];
    let e = X(t, s);
    const k = Math.hypot(...e);
    e = e.map((q) => q / k);
    const f = X(e, t),
      o = this.n;
    for (let i = 0; i <= seg; i++) {
      const g = (i / seg) * 6.2831853,
        c = Math.cos(g),
        w = Math.sin(g),
        n = [e[0] * c + f[0] * w, e[1] * c + f[1] * w, e[2] * c + f[2] * w];
      this.v(a[0] + n[0] * r, a[1] + n[1] * r, a[2] + n[2] * r, n[0], n[1], n[2], i, 0);
      this.v(b[0] + n[0] * r2, b[1] + n[1] * r2, b[2] + n[2] * r2, n[0], n[1], n[2], i, l);
    }
    for (let i = 0; i < seg; i++) {
      const q = o + i * 2;
      this.t3(q, q + 3, q + 2).t3(q, q + 1, q + 3);
    }
    return this;
  }
  // a line of rods with round joints left open
  wire(P, r, seg = 5) {
    for (let i = 1; i < P.length; i++) this.rod(P[i - 1], P[i], r, r, seg);
    return this;
  }
  ball(x, y, z, r, seg = 8, sy = 1) {
    const P = [];
    for (let i = 0; i <= seg / 2; i++) {
      const a = (i / (seg / 2) - 0.5) * Math.PI;
      P.push([Math.max(0.0005, Math.cos(a) * r), Math.sin(a) * r * sy]);
    }
    return this.loft(P, seg, x, y, z);
  }
  // slab cut out in the x-y plane, thickness from z0 to z1 (z1 is the front); P counter-clockwise seen from the front; convex or fan-shaped from P[0]
  plate(P, z0, z1, U) {
    this.poly(P.map((p) => [p[0], p[1], z1]), U); // prettier-ignore
    const Q = [...P].reverse();
    this.poly(Q.map((p) => [p[0], p[1], z0]), U && [...U].reverse()); // prettier-ignore
    for (let i = 0; i < P.length; i++) {
      const a = P[i],
        b = P[(i + 1) % P.length];
      this.poly([
        [a[0], a[1], z1],
        [a[0], a[1], z0],
        [b[0], b[1], z0],
        [b[0], b[1], z1],
      ]);
    }
    return this;
  }
  // the same for any outline, however ragged: carved boards and crests. U maps [x, y] to texture coordinates; back: draw the far side too; side: surface of the cut edge, rim: draw it
  cut(P, z0, z1, { U, back = true, side = this.mat, rim = true } = {}) {
    const I = earcut(P.flat()),
      n = P.length;
    let a = 0;
    for (let i = 0; i < n; i++) a += P[i][0] * P[(i + 1) % n][1] - P[(i + 1) % n][0] * P[i][1];
    if (a < 0) P = [...P].reverse();
    const J = a < 0 ? I.map((i) => n - 1 - i) : I;
    for (const [z, s] of back
      ? [
          [z1, 1],
          [z0, -1],
        ]
      : [[z1, 1]]) {
      const b = this.n;
      for (const p of P) {
        const [u, w] = U ? U(p) : p;
        this.v(p[0], p[1], z, 0, 0, s, u, w);
      }
      for (let i = 0; i < J.length; i += 3) {
        const [x, q, r] = [J[i], J[i + 1], J[i + 2]],
          A = (P[q][0] - P[x][0]) * (P[r][1] - P[x][1]) - (P[r][0] - P[x][0]) * (P[q][1] - P[x][1]);
        A * s > 0 ? this.t3(b + x, b + q, b + r) : this.t3(b + x, b + r, b + q);
      }
    }
    if (!rim) return this;
    const keep = this.mat;
    this.mat = side;
    for (let i = 0; i < n; i++) {
      const c = P[i],
        d = P[(i + 1) % n];
      this.poly([[c[0], c[1], z1], [c[0], c[1], z0], [d[0], d[1], z0], [d[0], d[1], z1]], [[0, 0], [0.02, 0], [0.02, 0.02], [0, 0.02]]); // prettier-ignore
    }
    this.mat = keep;
    return this;
  }
  // ---- plan outlines, world metres (east, north), whatever the transform ----
  flat(P, y, holes = [], ang = 0) {
    const keep = this.m;
    this.at(0, 0, 0, 0);
    const F = P.flat(),
      hi = [];
    for (const h of holes) {
      hi.push(F.length / 2);
      F.push(...h.flat());
    }
    const I = earcut(F, hi),
      b = this.n,
      c = Math.cos(ang),
      s = Math.sin(ang);
    for (let i = 0; i < F.length; i += 2) this.v(F[i], y, -F[i + 1], 0, 1, 0, F[i] * c + F[i + 1] * s, F[i + 1] * c - F[i] * s);
    for (let i = 0; i < I.length; i += 3) {
      const [x, q, z] = [I[i], I[i + 1], I[i + 2]],
        A = (F[q * 2] - F[x * 2]) * (F[z * 2 + 1] - F[x * 2 + 1]) - (F[z * 2] - F[x * 2]) * (F[q * 2 + 1] - F[x * 2 + 1]);
      A > 0 ? this.t3(b + x, b + q, b + z) : this.t3(b + x, b + z, b + q);
    }
    this.m = keep;
    return this;
  }
  // walls round an outline (counter-clockwise faces outwards); open: along the points only
  prism(P, y0, y1, { open = false, lid = false, ang = 0 } = {}) {
    const keep = this.m;
    this.at(0, 0, 0, 0);
    let u = 0;
    for (let i = 0; i < P.length - (open ? 1 : 0); i++) {
      const a = P[i],
        b = P[(i + 1) % P.length],
        l = Math.hypot(b[0] - a[0], b[1] - a[1]);
      this.poly([[a[0], y0, -a[1]], [b[0], y0, -b[1]], [b[0], y1, -b[1]], [a[0], y1, -a[1]]], [[u, y0], [u + l, y0], [u + l, y1], [u, y1]]); // prettier-ignore
      u += l;
    }
    this.m = keep;
    if (lid) this.flat(P, y1, [], ang);
    return this;
  }
  get tris() {
    return this.i / 3;
  }
  geo() {
    const g = new THREE.BufferGeometry(),
      n = this.n,
      f = (a, k, norm) => new THREE.BufferAttribute(a.slice(0, n * k), k, norm),
      I = new THREE.InterleavedBuffer(this.u.slice(0, n * 4), 4);
    g.setAttribute('position', f(this.p, 3));
    g.setAttribute('aN', f(this.nr, 4, false));
    g.setAttribute('aC', f(this.c, 4, true));
    g.setAttribute('aD', f(this.d, 4, true));
    g.setAttribute('aW', new THREE.InterleavedBufferAttribute(I, 4, 0));
    g.setIndex(new THREE.BufferAttribute(this.ix.slice(0, this.i), 1));
    g.computeBoundingSphere();
    return g;
  }
}
export const model = (f) => {
  const b = new Mk();
  f(b);
  return b.geo();
};
