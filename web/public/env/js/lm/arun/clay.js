// Modelling clay for this site: like the Build kit, but every facet also knows its own width and height, so that the
// porcelain patterns of skin.js can be laid out inside it, how far it stands above the floodlights, and how shaded it is.
// Local frame: x along the temple's long axis (away from the river is negative), y up, z towards the south.
import * as THREE from 'three';
const { cos, sin, hypot, PI, max, min, round, floor, abs } = Math;
export const lin = (c) => (typeof c === 'number' ? [(c >> 16) & 255, (c >> 8) & 255, c & 255] : c); // sRGB bytes; squared in the shader
export class Clay {
  constructor(cap = 4096) {
    this.n = 0;
    this.k = 0;
    this.grow(cap);
    this.m = [1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0];
    this.st = [];
    this.col = [255, 255, 255];
    this.kind = 0;
    this.seed = 0;
    this.lamp = -1e3; // height of the floodlights' feet; -1000: none
    this.dim = 1;
    this.half = false; // round bodies that stand before a wall: only their front half
  }
  grow(cap) {
    const g = (T, k, old) => {
      const a = new T(cap * k);
      if (old) a.set(old);
      return a;
    };
    this.cap = cap;
    this.p = g(Float32Array, 3, this.p);
    this.nr = g(Int8Array, 4, this.nr);
    this.c = g(Uint8Array, 4, this.c);
    this.w = g(Float32Array, 2, this.w);
    this.s = g(Float32Array, 4, this.s);
    const o = this.ix;
    this.ix = new Uint32Array(cap * 2);
    if (o) this.ix.set(o);
  }
  // ---- frame ----
  push() {
    this.st.push([...this.m]);
    return this;
  }
  pop() {
    this.m = this.st.pop();
    return this;
  }
  mul(b) {
    const a = this.m,
      o = [];
    for (let r = 0; r < 3; r++)
      for (let c = 0; c < 4; c++)
        o.push(a[r * 4] * b[c] + a[r * 4 + 1] * b[4 + c] + a[r * 4 + 2] * b[8 + c] + (c === 3 ? a[r * 4 + 3] : 0));
    this.m = o;
    return this;
  }
  move(x, y, z) {
    return this.mul([1, 0, 0, x, 0, 1, 0, y, 0, 0, 1, z]);
  }
  turn(a) {
    const c = cos(a),
      s = sin(a);
    return this.mul([c, 0, s, 0, 0, 1, 0, 0, -s, 0, c, 0]);
  }
  tilt(a) {
    const c = cos(a),
      s = sin(a);
    return this.mul([1, 0, 0, 0, 0, c, -s, 0, 0, s, c, 0]);
  }
  roll(a) {
    const c = cos(a),
      s = sin(a);
    return this.mul([c, -s, 0, 0, s, c, 0, 0, 0, 0, 1, 0]);
  }
  size(x, y = x, z = x) {
    return this.mul([x, 0, 0, 0, 0, y, 0, 0, 0, 0, z, 0]);
  }
  // ---- paint ----
  ink(c, kind = 0, seed = 0) {
    this.col = lin(c);
    this.kind = kind;
    this.seed = seed;
    return this;
  }
  foot(y) {
    this.lamp = y;
    return this;
  }
  // ---- raw ----
  at(x, y, z) {
    const m = this.m;
    return [
      m[0] * x + m[1] * y + m[2] * z + m[3],
      m[4] * x + m[5] * y + m[6] * z + m[7],
      m[8] * x + m[9] * y + m[10] * z + m[11],
    ];
  }
  dir(x, y, z) {
    // inverse transpose by cofactors
    const [a, b, c, , d, e, f, , g, h, i] = this.m,
      X = (e * i - f * h) * x + (f * g - d * i) * y + (d * h - e * g) * z,
      Y = (c * h - b * i) * x + (a * i - c * g) * y + (b * g - a * h) * z,
      Z = (b * f - c * e) * x + (c * d - a * f) * y + (a * e - b * d) * z,
      l = hypot(X, Y, Z) || 1;
    return [X / l, Y / l, Z / l];
  }
  // P, N already in the site frame
  v(P, N, u, w, hw, bh, ao = 1) {
    if (this.n >= this.cap) this.grow(this.cap * 2);
    const n = this.n,
      a = n * 3,
      b = n * 4;
    this.p[a] = P[0];
    this.p[a + 1] = P[1];
    this.p[a + 2] = P[2];
    this.nr[b] = round(N[0] * 127);
    this.nr[b + 1] = round(N[1] * 127);
    this.nr[b + 2] = round(N[2] * 127);
    this.nr[b + 3] = round(max(0, min(1, ao * this.dim)) * 127);
    this.c[b] = this.col[0];
    this.c[b + 1] = this.col[1];
    this.c[b + 2] = this.col[2];
    this.c[b + 3] = round((((this.seed % 1) + 1) % 1) * 255);
    this.w[n * 2] = u;
    this.w[n * 2 + 1] = w;
    this.s[b] = hw;
    this.s[b + 1] = bh;
    this.s[b + 2] = this.kind;
    this.s[b + 3] = this.lamp < -900 ? -1e3 : P[1] - this.lamp;
    return this.n++;
  }
  f3(a, b, c) {
    if (this.k + 3 > this.ix.length) {
      const o = this.ix;
      this.ix = new Uint32Array(o.length * 2);
      this.ix.set(o);
    }
    this.ix[this.k++] = a;
    this.ix[this.k++] = b;
    this.ix[this.k++] = c;
    return this;
  }
  // flat four-sided facet, corners in order bottom left, bottom right, top right, top left as seen from outside
  // ao: one number or one per corner; uv: { hw, bh, v0 } overrides
  quad(a, b, c, d, ao = 1, o = null) {
    const A = this.at(...a),
      B = this.at(...b),
      C = this.at(...c),
      D = this.at(...d);
    let ux = C[0] - A[0],
      uy = C[1] - A[1],
      uz = C[2] - A[2],
      vx = D[0] - B[0],
      vy = D[1] - B[1],
      vz = D[2] - B[2],
      nx = uy * vz - uz * vy,
      ny = uz * vx - ux * vz,
      nz = ux * vy - uy * vx;
    const l = hypot(nx, ny, nz) || 1,
      N = [nx / l, ny / l, nz / l],
      w0 = hypot(B[0] - A[0], B[1] - A[1], B[2] - A[2]) / 2,
      w1 = hypot(C[0] - D[0], C[1] - D[1], C[2] - D[2]) / 2,
      h = hypot((D[0] + C[0] - A[0] - B[0]) / 2, (D[1] + C[1] - A[1] - B[1]) / 2, (D[2] + C[2] - A[2] - B[2]) / 2),
      hw = o?.hw ?? max(w0, w1),
      bh = o?.bh ?? h,
      v0 = o?.v0 ?? 0,
      q = typeof ao === 'number' ? [ao, ao, ao, ao] : ao,
      keep = this.seed;
    if (this.kind > 0 && this.kind < 9) {
      // porcelain: the seed keeps its half (which way petals hang) and its row, and gets one of four variants for this facet
      const f = ((keep % 1) + 1) % 1,
        half = f < 0.5 ? 0 : 0.5,
        e = abs(sin(A[0] * 12.99 + A[1] * 7.23 + A[2] * 4.41) * 437.5) % 1;
      this.seed = half + (floor((f - half) * 7.999) * 4 + floor(e * 3.999) + 0.5) / 32;
    }
    const i = this.v(A, N, o?.u ? o.u[0] : -w0, v0, hw, bh, q[0]);
    this.v(B, N, o?.u ? o.u[1] : w0, v0, hw, bh, q[1]);
    this.v(C, N, o?.u ? o.u[1] : w1, v0 + h, hw, bh, q[2]);
    this.v(D, N, o?.u ? o.u[0] : -w1, v0 + h, hw, bh, q[3]);
    this.seed = keep;
    return this.f3(i, i + 1, i + 2).f3(i, i + 2, i + 3);
  }
  tri(a, b, c, ao = 1, o = null) {
    const A = this.at(...a),
      B = this.at(...b),
      C = this.at(...c),
      u = [B[0] - A[0], B[1] - A[1], B[2] - A[2]],
      w = [C[0] - A[0], C[1] - A[1], C[2] - A[2]],
      n = [u[1] * w[2] - u[2] * w[1], u[2] * w[0] - u[0] * w[2], u[0] * w[1] - u[1] * w[0]],
      l = hypot(...n) || 1,
      N = [n[0] / l, n[1] / l, n[2] / l],
      L = hypot(...u),
      s = (u[0] * w[0] + u[1] * w[1] + u[2] * w[2]) / (L || 1),
      h = Math.sqrt(max(0, w[0] ** 2 + w[1] ** 2 + w[2] ** 2 - s * s)),
      hw = o?.hw ?? L / 2,
      bh = o?.bh ?? h,
      i = this.v(A, N, -L / 2, 0, hw, bh, ao);
    this.v(B, N, L / 2, 0, hw, bh, ao);
    this.v(C, N, s - L / 2, h, hw, bh, ao);
    return this.f3(i, i + 1, i + 2);
  }
  // ---- solids ----
  // centre x, z; foot y; length, height, depth; top: size of the upper face; no: letters of faces left out (x X z Z y Y; capital = positive side)
  box(x, y, z, l, h, w, top = 1, no = '') {
    const a = l / 2,
      b = w / 2,
      c = a * top,
      d = b * top,
      Y = y + h;
    if (!no.includes('Z')) this.quad([x - a, y, z + b], [x + a, y, z + b], [x + c, Y, z + d], [x - c, Y, z + d]);
    if (!no.includes('z')) this.quad([x + a, y, z - b], [x - a, y, z - b], [x - c, Y, z - d], [x + c, Y, z - d]);
    if (!no.includes('X')) this.quad([x + a, y, z + b], [x + a, y, z - b], [x + c, Y, z - d], [x + c, Y, z + d]);
    if (!no.includes('x')) this.quad([x - a, y, z - b], [x - a, y, z + b], [x - c, Y, z + d], [x - c, Y, z - d]);
    if (!no.includes('Y')) this.quad([x - c, Y, z + d], [x + c, Y, z + d], [x + c, Y, z - d], [x - c, Y, z - d]);
    if (no.includes('b')) this.quad([x - a, y, z - b], [x + a, y, z - b], [x + a, y, z + b], [x - a, y, z + b], 0.5);
    return this;
  }
  // the same with patterned sides and a paved top
  plinth(x, y, z, l, h, w, top = 0xb9b2a3) {
    this.box(x, y, z, l, h, w, 1, 'Y');
    const keep = [this.col, this.kind, this.seed, this.lamp];
    this.foot(-1e3).ink(top, 14, 0.3);
    this.quad(
      [x - l / 2, y + h, z + w / 2],
      [x + l / 2, y + h, z + w / 2],
      [x + l / 2, y + h, z - w / 2],
      [x - l / 2, y + h, z - w / 2],
      0.85,
    );
    [this.col, this.kind, this.seed, this.lamp] = keep;
    return this;
  }
  // round body: prof = [[radius, height], ...], smooth
  rev(prof, seg = 12, x = 0, y = 0, z = 0, sx = 1, sz = 1) {
    let len = 0;
    const L = prof.map((q, i) => (len += i ? hypot(q[0] - prof[i - 1][0], q[1] - prof[i - 1][1]) : 0)),
      base = this.n,
      t0 = this.half ? PI : 0,
      sweep = this.half ? PI : 2 * PI;
    if (this.half) seg = max(2, Math.ceil(seg * 0.55));
    prof.forEach(([r, h], i) => {
      const a = prof[max(0, i - 1)],
        b = prof[min(prof.length - 1, i + 1)],
        dr = b[0] - a[0],
        dh = b[1] - a[1],
        l = hypot(dr, dh) || 1;
      for (let j = 0; j <= seg; j++) {
        const t = t0 + (j / seg) * sweep,
          c = cos(t),
          s = -sin(t);
        this.v(
          this.at(x + c * r * sx, y + h, z + s * r * sz),
          this.dir(((c * dh) / l) * sz, (-dr / l) * sx * sz, ((s * dh) / l) * sx),
          (t - PI) * max(r, 0.05),
          L[i],
          PI * max(r, 0.05),
          len,
        );
      }
    });
    for (let i = 0; i < prof.length - 1; i++)
      for (let j = 0; j < seg; j++) {
        const a = base + i * (seg + 1) + j,
          d = a + seg + 1;
        if (prof[i][0] > 1e-4) this.f3(a, a + 1, d + 1);
        if (prof[i + 1][0] > 1e-4) this.f3(a, d + 1, d);
      }
    return this;
  }
  ball(x, y, z, rx, ry = rx, rz = rx, seg = 8, rows = 5) {
    const P = [];
    for (let i = 0; i <= rows; i++) {
      const t = (i / rows) * PI;
      P.push([max(sin(t), 1e-5), -cos(t)]);
    }
    this.push().move(x, y, z).size(rx, ry, rz);
    this.rev(P, seg);
    return this.pop();
  }
  // tapering rod between two points; flat: squash across, for blades
  limb(a, b, r, r2 = r, seg = 6, flat = 1) {
    const d = [b[0] - a[0], b[1] - a[1], b[2] - a[2]],
      L = hypot(...d) || 1e-6,
      D = d.map((q) => q / L),
      s = abs(D[1]) > 0.93 ? [1, 0, 0] : [0, 1, 0];
    let e = [D[1] * s[2] - D[2] * s[1], D[2] * s[0] - D[0] * s[2], D[0] * s[1] - D[1] * s[0]];
    const l = hypot(...e);
    e = e.map((q) => q / l);
    const f = [D[1] * e[2] - D[2] * e[1], D[2] * e[0] - D[0] * e[2], D[0] * e[1] - D[1] * e[0]],
      base = this.n;
    for (let j = 0; j <= seg; j++) {
      const t = (j / seg) * 2 * PI,
        c = cos(t),
        q = sin(t) * flat,
        n = [0, 1, 2].map((i) => e[i] * c + (f[i] * sin(t)) / max(flat, 0.2)),
        N = this.dir(...n);
      for (const [P, rr, w] of [
        [a, r, 0],
        [b, r2, L],
      ])
        this.v(
          this.at(P[0] + (e[0] * c + f[0] * q) * rr, P[1] + (e[1] * c + f[1] * q) * rr, P[2] + (e[2] * c + f[2] * q) * rr),
          N,
          (t - PI) * max(rr, 0.02),
          w,
          PI * r,
          L,
        );
    }
    for (let j = 0; j < seg; j++) {
      const i = base + j * 2;
      this.f3(i, i + 1, i + 3).f3(i, i + 3, i + 2);
    }
    return this;
  }
  // bent limb: one skin over a line of joints. P: [[x, y, z, radius], ...]; flat: squash across; closed ends
  tube(P, seg = 7, flat = 1) {
    const m = P.length,
      base = this.n,
      unit = (a) => {
        const l = hypot(...a) || 1;
        return a.map((q) => q / l);
      },
      sub = (a, c) => [a[0] - c[0], a[1] - c[1], a[2] - c[2]],
      cross = (a, c) => [a[1] * c[2] - a[2] * c[1], a[2] * c[0] - a[0] * c[2], a[0] * c[1] - a[1] * c[0]],
      span = unit(sub(P[m - 1], P[0]));
    let e = cross(span, abs(span[1]) > 0.93 ? [1, 0, 0] : [0, 1, 0]),
      len = 0;
    const L = P.map((p, i) => (len += i ? hypot(...sub(p, P[i - 1]).slice(0, 3)) : 0)),
      r0 = max(...P.map((p) => p[3]));
    P.forEach((p, i) => {
      const D = unit(sub(P[min(m - 1, i + 1)], P[max(0, i - 1)])),
        f = unit(cross(D, e)),
        slope = (P[max(0, i - 1)][3] - P[min(m - 1, i + 1)][3]) / (hypot(...sub(P[min(m - 1, i + 1)], P[max(0, i - 1)])) || 1);
      e = unit(cross(f, D));
      for (let j = 0; j <= seg; j++) {
        const t = (j / seg) * 2 * PI,
          c = cos(t),
          q = sin(t),
          k = [0, 1, 2].map((a) => e[a] * c + (f[a] * q) / flat + D[a] * slope);
        this.v(
          this.at(...[0, 1, 2].map((a) => p[a] + (e[a] * c + f[a] * q * flat) * p[3])),
          this.dir(...k),
          (t - PI) * max(p[3], 0.02),
          L[i],
          PI * r0,
          len,
        );
      }
    });
    for (let i = 0; i < m - 1; i++)
      for (let j = 0; j < seg; j++) {
        const a = base + i * (seg + 1) + j,
          d = a + seg + 1;
        this.f3(a, d, d + 1).f3(a, d + 1, a + 1);
      }
    return this;
  }
  // flat plate cut from an outline [[x, y], ...] (convex or star-shaped seen from its middle), standing at z, thickness t
  plate(P, z = 0, t = 0.06, edge = true) {
    const n = P.length,
      cx = P.reduce((a, q) => a + q[0], 0) / n,
      cy = P.reduce((a, q) => a + q[1], 0) / n,
      y0 = min(...P.map((q) => q[1])),
      bh = max(...P.map((q) => q[1])) - y0,
      hw = max(...P.map((q) => abs(q[0] - cx)));
    for (const s of t ? [1, -1] : [1]) {
      const N = this.dir(0, 0, s),
        i = this.v(this.at(cx, cy, z + (s * t) / 2), N, 0, cy - y0, hw, bh);
      P.forEach((q) => this.v(this.at(q[0], q[1], z + (s * t) / 2), N, q[0] - cx, q[1] - y0, hw, bh));
      for (let j = 0; j < n; j++) this.f3(i, i + 1 + j, i + 1 + ((j + 1) % n));
    }
    if (edge && t)
      for (let j = 0; j < n; j++) {
        const a = P[j],
          b = P[(j + 1) % n];
        this.quad([a[0], a[1], z + t / 2], [b[0], b[1], z + t / 2], [b[0], b[1], z - t / 2], [a[0], a[1], z - t / 2]);
      }
    return this;
  }
  // rows of points swept into a skin (each row the same length); smooth normals from neighbours
  sheet(R, o = {}) {
    const m = R.length,
      n = R[0].length,
      base = this.n,
      sub = (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]];
    let vv = 0;
    for (let i = 0; i < m; i++) {
      let uu = 0;
      if (i) vv += hypot(...sub(R[i][n >> 1], R[i - 1][n >> 1]));
      for (let j = 0; j < n; j++) {
        if (j) uu += hypot(...sub(R[i][j], R[i][j - 1]));
        const a = sub(R[i][min(n - 1, j + 1)], R[i][max(0, j - 1)]),
          b = sub(R[min(m - 1, i + 1)][j], R[max(0, i - 1)][j]);
        this.v(
          this.at(...R[i][j]),
          this.dir(a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]),
          o.u ? o.u(j / (n - 1), i / (m - 1)) : uu,
          o.v ? o.v(j / (n - 1), i / (m - 1)) : vv,
          o.hw ?? 1,
          o.bh ?? 1,
          o.ao ? o.ao(j / (n - 1), i / (m - 1)) : 1,
        );
      }
    }
    for (let i = 0; i < m - 1; i++)
      for (let j = 0; j < n - 1; j++) {
        const a = base + i * n + j;
        this.f3(a, a + 1, a + n + 1).f3(a, a + n + 1, a + n);
      }
    return this;
  }
  // level polygon, plan points in the local frame [x, z]
  floor(P, y, ao = 1) {
    const I = THREE.ShapeUtils.triangulateShape(
        P.map((q) => new THREE.Vector2(q[0], q[1])),
        [],
      ),
      N = this.dir(0, 1, 0),
      b = this.n;
    for (const q of P) this.v(this.at(q[0], y, q[1]), N, q[0], q[1], 1e3, 1e3, ao);
    for (const t of I) this.f3(b + t[0], b + t[1], b + t[2]);
    return this;
  }
  tris() {
    return this.k / 3;
  }
  geo() {
    const g = new THREE.BufferGeometry(),
      n = this.n,
      f = (a, k, norm = false) => new THREE.BufferAttribute(a.slice(0, n * k), k, norm);
    g.setAttribute('position', f(this.p, 3));
    g.setAttribute('aN', f(this.nr, 4, true));
    g.setAttribute('aC', f(this.c, 4, true));
    g.setAttribute('aW', f(this.w, 2));
    g.setAttribute('aS', f(this.s, 4));
    g.setIndex(new THREE.BufferAttribute(this.ix.slice(0, this.k), 1));
    g.computeBoundingSphere();
    return g;
  }
}
// ---- Thai plan shapes ----
// Square of half-width r with its corners folded in n steps; the middle of each side stays flat over -f..f. Counter-clockwise seen
// from above (x east, z south), every second point a convex corner. grow moves all faces outward.
export const redented = (r, f, n, grow = 0, scale = 1) => {
  const d = n ? (r - f) / n : 0,
    q = [[r, f]];
  for (let i = 1; i <= n; i++) q.push([r - d * i, f + d * (i - 1)], [r - d * i, f + d * i]);
  const o = [];
  for (let k = 0; k < 4; k++)
    q.forEach(([x, y], i) => {
      // convex corners move out both ways, re-entrant ones too: the outline is offset as a whole
      const X = (x + grow) * scale,
        Y = (y + grow) * scale,
        P = [
          [X, Y],
          [-Y, X],
          [-X, -Y],
          [Y, -X],
        ][k];
      o.push([P[0], -P[1], i % 2 ? 0 : 1]); // third: 1 on a convex corner
    });
  return o;
};
// Stack of bands round such a plan. rows: [{ d: grow, s: scale, y, c, k: kind, q: seed, foot }]; a row paints the band above it.
export function stack(b, plan, rows, { inner = 0.62, skipLedge = false } = {}) {
  const S = rows.map((w) => redented(plan.r, plan.f, plan.n, w.d || 0, w.s || 1)),
    n = S[0].length,
    size = (w) => (plan.r + (w.d || 0)) * (w.s || 1),
    // what hangs over a band shades it
    shade = rows.map((w, i) => {
      let o = 0;
      for (let j = i + 1; j < rows.length && rows[j].y - w.y < 1.6; j++)
        o = max(o, (size(rows[j]) - size(w)) / (rows[j].y - w.y + 0.35));
      for (let j = i - 1; j >= 0 && w.y - rows[j].y < 0.8; j--)
        o = max(o, (0.5 * (size(rows[j]) - size(w))) / (w.y - rows[j].y + 0.5));
      return 1 / (1 + 0.9 * max(0, o));
    });
  for (let i = 0; i < rows.length - 1; i++) {
    const w = rows[i],
      e = rows[i + 1];
    if (skipLedge && abs(e.y - w.y) < 1e-3) continue;
    if (w.c !== undefined) b.ink(w.c, w.k || 0, w.q || 0);
    if (w.foot !== undefined) b.foot(w.foot);
    if (w.off) continue;
    for (let j = 0; j < n; j++) {
      const a = S[i][j],
        c = S[i][(j + 1) % n],
        d = S[i + 1][(j + 1) % n],
        f = S[i + 1][j];
      if (abs(a[0] - c[0]) + abs(a[1] - c[1]) < 1e-3) continue;
      const g = (q) => (q[2] ? 1 : inner);
      b.quad(
        [a[0], w.y, a[1]],
        [c[0], w.y, c[1]],
        [d[0], e.y, d[1]],
        [f[0], e.y, f[1]],
        [shade[i] * g(a), shade[i] * g(c), shade[i + 1] * g(d), shade[i + 1] * g(f)],
      );
    }
  }
  return b;
}
// the faces of a redented plan, for standing things on: [{ x, z, a: turn that points +z outwards, w: width, flat }]
export const faces = (r, f, n, grow = 0) => {
  const P = redented(r, f, n, grow),
    o = [];
  P.forEach((a, i) => {
    const b = P[(i + 1) % P.length],
      w = hypot(b[0] - a[0], b[1] - a[1]);
    if (w < 0.05) return;
    // outside lies to the right of a -> b seen from above with z down the page
    const nx = -(b[1] - a[1]) / w,
      nz = (b[0] - a[0]) / w;
    o.push({ x: (a[0] + b[0]) / 2, z: (a[1] + b[1]) / 2, a: Math.atan2(nx, nz), nx, nz, w, flat: w > 1.9 * f });
  });
  return o;
};
