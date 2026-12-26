// Modelling kit for the vehicles: indexed surfaces in typed arrays, quick enough to build every model in a few milliseconds.
// A vertex is twelve floats: position, normal, colour (aC), surface kind + 32 x part (aM), two free numbers for the shader (aW).
import * as THREE from 'three';
const N = 12,
  same = (a, b) => Math.abs(a[0] - b[0]) + Math.abs(a[1] - b[1]) + Math.abs(a[2] - b[2]) < 1e-5;
export class Mesh {
  constructor(room = 6000) {
    this.v = new Float32Array(room * N);
    this.i = new Uint32Array(room * 6);
    this.nv = this.ni = 0;
    this.col = [1, 1, 1];
    this.mat = 0;
    this.part = 0;
    this.T = null; // placement: rows of a 3 x 4 matrix
    this.st = [];
  }
  ink(col, mat = this.mat) {
    this.col = col;
    this.mat = mat;
    return this;
  }
  // whatever f makes shows only on vehicles whose variant matches n (see the vertex shader); 0 = always
  only(n, f) {
    const was = this.part;
    this.part = n;
    f(this);
    this.part = was;
    return this;
  }
  // f works in a frame of its own: moved by p, turned by angles about y, then z, then x, scaled by s
  put(p, turn, s, f) {
    const [ay = 0, az = 0, ax = 0] = turn || [],
      [sx, sy, sz] = typeof s === 'number' ? [s, s, s] : s || [1, 1, 1],
      cy = Math.cos(ay),
      sy_ = Math.sin(ay),
      cz = Math.cos(az),
      sz_ = Math.sin(az),
      cx = Math.cos(ax),
      sx_ = Math.sin(ax), // prettier-ignore
      // Ry * Rz * Rx
      R = [
        [cy * cz, -cy * sz_ * cx + sy_ * sx_, cy * sz_ * sx_ + sy_ * cx],
        [sz_, cz * cx, -cz * sx_],
        [-sy_ * cz, sy_ * sz_ * cx + cy * sx_, -sy_ * sz_ * sx_ + cy * cx],
      ],
      M = R.map((r, k) => [r[0] * sx, r[1] * sy, r[2] * sz, p[k]]),
      A = this.T;
    this.st.push(A);
    this.T = A
      ? A.map((r) => [0, 1, 2, 3].map((c) => r[0] * M[0][c] + r[1] * M[1][c] + r[2] * M[2][c] + (c === 3 ? r[3] : 0)))
      : M;
    f(this);
    this.T = this.st.pop();
    return this;
  }
  vert(x, y, z, nx, ny, nz, u = 0, w = 0) {
    if ((this.nv + 1) * N > this.v.length) {
      const b = new Float32Array(this.v.length * 2);
      b.set(this.v);
      this.v = b;
    }
    const T = this.T,
      o = this.nv * N,
      v = this.v;
    if (T) {
      const [a, b, c] = T,
        X = a[0] * x + a[1] * y + a[2] * z + a[3],
        Y = b[0] * x + b[1] * y + b[2] * z + b[3],
        Z = c[0] * x + c[1] * y + c[2] * z + c[3];
      // normals go by the cofactors, right under uneven scaling as well
      const p = (b[1] * c[2] - b[2] * c[1]) * nx + (b[2] * c[0] - b[0] * c[2]) * ny + (b[0] * c[1] - b[1] * c[0]) * nz,
        q = (c[1] * a[2] - c[2] * a[1]) * nx + (c[2] * a[0] - c[0] * a[2]) * ny + (c[0] * a[1] - c[1] * a[0]) * nz,
        r = (a[1] * b[2] - a[2] * b[1]) * nx + (a[2] * b[0] - a[0] * b[2]) * ny + (a[0] * b[1] - a[1] * b[0]) * nz;
      x = X;
      y = Y;
      z = Z;
      nx = p;
      ny = q;
      nz = r;
    }
    const l = 1 / (Math.sqrt(nx * nx + ny * ny + nz * nz) || 1);
    v[o] = x;
    v[o + 1] = y;
    v[o + 2] = z;
    v[o + 3] = nx * l;
    v[o + 4] = ny * l;
    v[o + 5] = nz * l;
    v[o + 6] = this.col[0];
    v[o + 7] = this.col[1];
    v[o + 8] = this.col[2];
    v[o + 9] = this.mat + this.part * 32;
    v[o + 10] = u;
    v[o + 11] = w;
    return this.nv++;
  }
  face(a, b, c) {
    if (this.ni + 3 > this.i.length) {
      const q = new Uint32Array(this.i.length * 2);
      q.set(this.i);
      this.i = q;
    }
    this.i[this.ni++] = a;
    this.i[this.ni++] = b;
    this.i[this.ni++] = c;
  }
  // A surface through rows of points, P[i][j] = [x, y, z], smooth but for the creases.
  //   mat(i, j)   what the quad is made of, -1 leaves it out (or one number for all);  ink(i, j) its colour
  //   uv(i, j, qi, qj)   the two numbers of a corner, for the quad (qi, qj)
  //   hardI, hardJ       lines the light breaks on;  loop: the last column joins the first
  //   mirror             the other side of the vehicle as well;  out: +1 or -1 when the way outwards is known, or a point inside
  sheet(P, { mat = this.mat, ink, uv, hardI, hardJ, loop = false, mirror = false, out = null } = {}) {
    const I = P.length,
      J = P[0].length,
      F = new Float32Array((I - 1) * (J - 1) * 3);
    // the way outwards: away from the middle, or from the point given
    let cx = 0, cy = 0, cz = 0, sign = typeof out === 'number' ? out : 0, sum = 0; // prettier-ignore
    if (Array.isArray(out)) [cx, cy, cz] = out;
    else if (!sign) {
      for (const r of P) for (const q of r) ((cx += q[0]), (cy += q[1]), (cz += q[2]));
      cx /= I * J;
      cy /= I * J;
      cz = mirror ? 0 : cz / (I * J);
    }
    for (let i = 0; i < I - 1; i++)
      for (let j = 0; j < J - 1; j++) {
        const a = P[i][j],
          b = P[i][j + 1],
          c = P[i + 1][j + 1],
          d = P[i + 1][j], // prettier-ignore
          ux = c[0] - a[0],
          uy = c[1] - a[1],
          uz = c[2] - a[2],
          vx = b[0] - d[0],
          vy = b[1] - d[1],
          vz = b[2] - d[2], // prettier-ignore
          nx = uy * vz - uz * vy,
          ny = uz * vx - ux * vz,
          nz = ux * vy - uy * vx, // prettier-ignore
          k = (i * (J - 1) + j) * 3;
        F[k] = nx;
        F[k + 1] = ny;
        F[k + 2] = nz;
        if (!sign || Array.isArray(out))
          sum += nx * ((a[0] + c[0]) / 2 - cx) + ny * ((a[1] + c[1]) / 2 - cy) + nz * ((a[2] + c[2]) / 2 - cz);
      }
    if (typeof out !== 'number') sign = sum < 0 ? -1 : 1;
    const hI = hardI && new Set(hardI),
      hJ = hardJ && new Set(hardJ),
      cut = !!(hI || hJ),
      cache = new Map(),
      n = [0, 0, 0],
      normal = (i, j, qi, qj) => {
        n[0] = n[1] = n[2] = 0;
        for (let a = i - 1; a <= i; a++) {
          if (a < 0 || a >= I - 1 || (hI?.has(i) && a !== qi)) continue;
          for (let e = j - 1; e <= j; e++) {
            let f = e;
            if (loop) f = (e + J - 1) % (J - 1);
            else if (e < 0 || e >= J - 1) continue;
            if (hJ?.has(j) && f !== qj) continue;
            const k = (a * (J - 1) + f) * 3,
              l = Math.sqrt(F[k] * F[k] + F[k + 1] * F[k + 1] + F[k + 2] * F[k + 2]);
            if (l < 1e-9) continue;
            const w = sign / Math.sqrt(l); // between even and by area
            n[0] += F[k] * w;
            n[1] += F[k + 1] * w;
            n[2] += F[k + 2] * w;
          }
        }
        if (mirror && Math.abs(P[i][j][2]) < 1e-5 && Math.abs(n[0]) + Math.abs(n[1]) > 1e-6) n[2] = 0; // no crease down the middle
      };
    const col0 = this.col,
      mat0 = this.mat,
      ids = [];
    const v0 = this.nv,
      f0 = this.ni,
      copy = mirror && !this.T; // the other side is this one over again, unless a frame of its own turns it
    for (const side of mirror && !copy ? [1, -1] : [1]) {
      cache.clear();
      for (let i = 0; i < I - 1; i++)
        for (let j = 0; j < J - 1; j++) {
          const m = typeof mat === 'function' ? mat(i, j) : mat;
          if (m < 0) continue;
          const c = (ink && ink(i, j)) || col0;
          let tab = cache.get(c)?.[m];
          if (!tab) {
            if (!cache.has(c)) cache.set(c, []);
            tab = cache.get(c)[m] = new Int32Array(I * J).fill(-1);
          }
          this.col = c;
          this.mat = m;
          for (let k = 0; k < 4; k++) {
            const a = i + (k > 1 ? 1 : 0), // (i,j) (i,j+1) (i+1,j+1) (i+1,j)
              b = j + (k === 1 || k === 2 ? 1 : 0),
              key = a * J + b,
              own = cut && (hI?.has(a) || hJ?.has(b)),
              pane = uv && uv.length > 2;
            if (!own && !pane && tab[key] >= 0) {
              ids[k] = tab[key];
              continue;
            }
            normal(a, b, i, j);
            const p = P[a][b],
              u = uv ? uv(a, b, i, j) : null;
            ids[k] = this.vert(p[0], p[1], p[2] * side, n[0], n[1], n[2] * side, u ? u[0] : 0, u ? u[1] : 0);
            if (!own && !pane) tab[key] = ids[k];
          }
          const p = P[i][j],
            q = P[i][j + 1],
            r = P[i + 1][j + 1],
            t = P[i + 1][j],
            turn = sign * side > 0;
          // counter-clockwise from outside
          if (!same(p, r)) {
            if (!same(p, q) && !same(q, r)) turn ? this.face(ids[0], ids[2], ids[1]) : this.face(ids[0], ids[1], ids[2]);
            if (!same(r, t) && !same(t, p)) turn ? this.face(ids[0], ids[3], ids[2]) : this.face(ids[0], ids[2], ids[3]);
          }
        }
    }
    if (copy) this.reflect(v0, f0);
    this.col = col0;
    this.mat = mat0;
    return this;
  }
  // everything since vertex v0 and index f0 once more on the other side of the vehicle
  reflect(v0, f0) {
    const n = this.nv - v0,
      m = this.ni - f0;
    while ((this.nv + n) * N > this.v.length) {
      const b = new Float32Array(this.v.length * 2);
      b.set(this.v);
      this.v = b;
    }
    while (this.ni + m > this.i.length) {
      const q = new Uint32Array(this.i.length * 2);
      q.set(this.i);
      this.i = q;
    }
    this.v.copyWithin(this.nv * N, v0 * N, this.nv * N);
    for (let k = 0, o = this.nv * N; k < n; k++, o += N) {
      this.v[o + 2] = -this.v[o + 2];
      this.v[o + 5] = -this.v[o + 5];
    }
    for (let k = f0; k < f0 + m; k += 3) this.face(this.i[k] + n, this.i[k + 2] + n, this.i[k + 1] + n);
    this.nv += n;
  }
  // flat face with its corners in order; UV one pair each
  quad(a, b, c, d, UV, nrm) {
    const u = [c[0] - a[0], c[1] - a[1], c[2] - a[2]],
      w = [d[0] - b[0], d[1] - b[1], d[2] - b[2]],
      n = nrm || [u[1] * w[2] - u[2] * w[1], u[2] * w[0] - u[0] * w[2], u[0] * w[1] - u[1] * w[0]],
      k = [a, b, c, d].map((p, i) => this.vert(p[0], p[1], p[2], n[0], n[1], n[2], UV ? UV[i][0] : 0, UV ? UV[i][1] : 0));
    this.face(k[0], k[1], k[2]);
    this.face(k[0], k[2], k[3]);
    return this;
  }
  // box standing on y: length, height, width; the top may be narrower (one factor, or along and across)
  box(x, y, z, l, h, w, top = 1) {
    const a = l / 2,
      b = w / 2,
      [ta, tb] = Array.isArray(top) ? top : [top, top],
      p = (i, j, k) => [x + i * a * (j ? ta : 1), y + j * h, z + k * b * (j ? tb : 1)];
    this.quad(p(-1, 0, 1), p(1, 0, 1), p(1, 1, 1), p(-1, 1, 1));
    this.quad(p(1, 0, -1), p(-1, 0, -1), p(-1, 1, -1), p(1, 1, -1));
    this.quad(p(1, 0, 1), p(1, 0, -1), p(1, 1, -1), p(1, 1, 1));
    this.quad(p(-1, 0, -1), p(-1, 0, 1), p(-1, 1, 1), p(-1, 1, -1));
    this.quad(p(-1, 1, 1), p(1, 1, 1), p(1, 1, -1), p(-1, 1, -1));
    this.quad(p(-1, 0, -1), p(1, 0, -1), p(1, 0, 1), p(-1, 0, 1));
    return this;
  }
  // box about its centre with rounded edges: 44 triangles
  soft(x, y, z, l, h, w, r = 0.02) {
    const H = [l / 2, h / 2, w / 2],
      R = Math.min(r, H[0], H[1], H[2]),
      id = {},
      C = [x, y, z];
    for (const sx of [-1, 1])
      for (const sy of [-1, 1])
        for (const sz of [-1, 1]) {
          const s = [sx, sy, sz];
          for (let a = 0; a < 3; a++) {
            const p = s.map((q, k) => C[k] + q * (H[k] - (k === a ? 0 : R))),
              n = [0, 0, 0];
            n[a] = s[a];
            id[s + ',' + a] = this.vert(p[0], p[1], p[2], n[0], n[1], n[2], s[0], s[1]);
          }
        }
    const g = (s, a) => id[s + ',' + a],
      f = (a, b, c, d, flip) => {
        flip ? (this.face(a, c, b), this.face(a, d, c)) : (this.face(a, b, c), this.face(a, c, d));
      };
    for (let a = 0; a < 3; a++) {
      const b = (a + 1) % 3,
        c = (a + 2) % 3,
        S = (va, vb, vc) => {
          const s = [0, 0, 0];
          s[a] = va;
          s[b] = vb;
          s[c] = vc;
          return s;
        };
      for (const s of [-1, 1]) f(g(S(s, -1, -1), a), g(S(s, 1, -1), a), g(S(s, 1, 1), a), g(S(s, -1, 1), a), s < 0);
      // the edges that run along a, between faces b and c
      for (const u of [-1, 1])
        for (const v of [-1, 1]) f(g(S(-1, u, v), b), g(S(1, u, v), b), g(S(1, u, v), c), g(S(-1, u, v), c), u * v > 0);
    }
    for (const sx of [-1, 1])
      for (const sy of [-1, 1])
        for (const sz of [-1, 1]) {
          const s = [sx, sy, sz];
          sx * sy * sz > 0 ? this.face(g(s, 0), g(s, 1), g(s, 2)) : this.face(g(s, 0), g(s, 2), g(s, 1));
        }
    return this;
  }
  // turned part: profile [radius, along] about an axis through p; axis 0 x, 1 y, 2 z. arc: part of the turn, [from, to]
  lathe(p, axis, prof, seg = 12, o = {}) {
    const [t0, t1] = o.arc || [0, 2 * Math.PI],
      sq = o.sq || [1, 1], // flattened: factors on the two directions across the axis
      rows = prof.map(([r, h]) =>
        Array.from({ length: seg + 1 }, (_, k) => {
          const a = t0 + ((t1 - t0) * k) / seg,
            c = Math.cos(a) * r * sq[0],
            s = Math.sin(a) * r * sq[1];
          return axis === 0
            ? [p[0] + h, p[1] + s, p[2] + c]
            : axis === 1
              ? [p[0] + c, p[1] + h, p[2] + s]
              : [p[0] + c, p[1] + s, p[2] + h];
        }),
      );
    return this.sheet(rows, { loop: !o.arc, ...o });
  }
  // pipe along points, with a radius each or one for all; flat ends when cap
  tube(pts, r, seg = 6, { cap = false, sq = 1, ...o } = {}) {
    const n = pts.length,
      rad = (i) => (Array.isArray(r) ? r[i] : r),
      sub = (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]],
      cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]],
      unit = (a) => {
        const l = Math.hypot(...a) || 1;
        return [a[0] / l, a[1] / l, a[2] / l];
      };
    let e = null;
    const rows = pts.map((p, i) => {
      const d = unit(sub(pts[Math.min(i + 1, n - 1)], pts[Math.max(i - 1, 0)]));
      if (!e) e = unit(cross(d, Math.abs(d[1]) > 0.9 ? [1, 0, 0] : [0, 1, 0]));
      else {
        const k = e[0] * d[0] + e[1] * d[1] + e[2] * d[2];
        e = unit([e[0] - d[0] * k, e[1] - d[1] * k, e[2] - d[2] * k]);
      }
      const f = cross(d, e),
        R = rad(i);
      return Array.from({ length: seg + 1 }, (_, k) => {
        const a = (k / seg) * 2 * Math.PI,
          c = Math.cos(a) * R,
          s = Math.sin(a) * R * sq;
        return [p[0] + e[0] * c + f[0] * s, p[1] + e[1] * c + f[1] * s, p[2] + e[2] * c + f[2] * s];
      });
    });
    if (cap) {
      const end = (i) => Array(seg + 1).fill(pts[i]);
      rows.unshift(end(0));
      rows.push(end(n - 1));
      return this.sheet(rows, { loop: true, hardI: [1, n], out: -1, ...o });
    }
    return this.sheet(rows, { loop: true, out: -1, ...o });
  }
  // ball or egg: radii along x, y, z; part of it by latitude, -1 (foot) to 1 (crown)
  ball(x, y, z, rx, ry = rx, rz = rx, seg = 10, rows = 6, lo = -1, hi = 1) {
    const a0 = Math.asin(lo),
      a1 = Math.asin(hi),
      P = Array.from({ length: rows + 1 }, (_, i) => {
        const a = a0 + ((a1 - a0) * i) / rows,
          c = Math.cos(a),
          s = Math.sin(a);
        return Array.from({ length: seg + 1 }, (_, k) => {
          const t = (k / seg) * 2 * Math.PI;
          return [x + Math.cos(t) * c * rx, y + s * ry, z + Math.sin(t) * c * rz];
        });
      });
    return this.sheet(P, { loop: true, out: [x, y, z] });
  }
  get tris() {
    return this.ni / 3;
  }
  geo() {
    const g = new THREE.BufferGeometry(),
      b = new THREE.InterleavedBuffer(this.v.slice(0, this.nv * N), N);
    [
      ['position', 3, 0],
      ['normal', 3, 3],
      ['aC', 3, 6],
      ['aM', 1, 9],
      ['aW', 2, 10],
    ].forEach(([k, n, o]) => g.setAttribute(k, new THREE.InterleavedBufferAttribute(b, n, o)));
    g.setIndex(
      new THREE.BufferAttribute(this.nv < 65536 ? new Uint16Array(this.i.subarray(0, this.ni)) : this.i.slice(0, this.ni), 1),
    );
    return g;
  }
}
// numbers in between, and smooth steps
export const mix = (a, b, t) => a + (b - a) * t;
export const ss = (a, b, x) => {
  x = Math.max(0, Math.min(1, (x - a) / (b - a)));
  return x * x * (3 - 2 * x);
};
// a curve through points [t, value], eased between them the way a spline would run
export const curve = (K) => {
  const n = K.length,
    d = (a, b) => (K[b][1] - K[a][1]) / (K[b][0] - K[a][0] || 1),
    // slopes at the inner points, held back so that the curve never overshoots
    M = K.map((_, j) => {
      if (j === 0 || j === n - 1) return null;
      const a = d(j - 1, j),
        b = d(j, j + 1);
      return a * b <= 0 ? 0 : (2 * a * b) / (a + b);
    });
  return (t) => {
    if (t <= K[0][0]) return K[0][1];
    if (t >= K[n - 1][0]) return K[n - 1][1];
    let i = 0;
    while (K[i + 1][0] < t) i++;
    const h = K[i + 1][0] - K[i][0],
      m = d(i, i + 1),
      x = (t - K[i][0]) / h,
      s0 = (M[i] ?? m) * h,
      s1 = (M[i + 1] ?? m) * h,
      x2 = x * x,
      x3 = x2 * x;
    return (2 * x3 - 3 * x2 + 1) * K[i][1] + (x3 - 2 * x2 + x) * s0 + (-2 * x3 + 3 * x2) * K[i + 1][1] + (x3 - x2) * s1;
  };
};
