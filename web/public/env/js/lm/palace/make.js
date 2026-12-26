// Modelling kit of the palace: indexed quads with panel coordinates, so that the shader can border every roof panel, cut leaf and
// battlement shapes out of plain strips and light a wall from its foot. No drawing code in here: it also runs outside the browser.
//
// Local axes as in ../../build.js: x along the building, y up, z to the right of x seen from above (south when the turn is 0).
// Every vertex carries  aU: metres along and up the panel, panel length and height;  aE: slant of the side edges, height of the
// floodlit foot, tile scheme or cut-out shape, share of the sky that reaches it (deep under eaves less).
export const P = {
  plaster: 0, //  limewash, streaked by rain
  gilt: 1, //     gold leaf
  tile: 2, //     glazed roof panel with coloured borders; variant = scheme (ROOFS in shade.js)
  lattice: 3, //  gilded lattice over mirror glass of the ink colour
  china: 4, //    broken porcelain and glazed flowers over the ink colour
  carve: 5, //    gable: gilded scrollwork over glass of the ink colour
  stone: 6, //    marble and granite blocks
  door: 7, //     lacquer and gold leaves in a frame
  ashlar: 8, //   stucco with joints
  glass: 9, //    glazing with bars, warm after dark
  slate: 10, //   plain tiles and slates
  leaf: 11, //    clipped foliage
  fringe: 12, //  cut-out strip; variant = CUT
  mural: 13, //   painted gallery wall
  soffit: 14, //  red boards with gilded stars
  lamp: 15,
  ground: 16, //  the court, painted from a map
  bronze: 17,
  scale: 18, //   gilded or glazed scales: bells, prangs
  water: 20,
  bays: 19, //    storey with painted-on windows; variant = how many, slant 1 = round heads
};
export const CUT = { flame: 0, leaf: 1, merlon: 2, rail: 3, tooth: 4, lace: 5, ban: 6 };
const lerp = (a, b, t) => a + (b - a) * t;
export class Make {
  // fine: false builds the light version seen from afar
  constructor(fine = true) {
    this.fine = fine;
    this.nv = 0;
    this.ni = 0;
    this.grow(8192);
    this.ix = new Uint32Array(16384);
    this.m = [1, 0, 0, 0, 0, 1, 1]; // cosine, sine, x, y, z, scale along x and y
    this.sz = 1;
    this.stack = [];
    this.c = [255, 255, 255, 0];
    this.pal = 0;
    this.foot = 0;
    this.sky = 1;
    this.at(0, 0, 0, 0);
  }
  grow(n) {
    const g = (T, k, o) => {
      const a = new T(n * k);
      if (o) a.set(o);
      return a;
    };
    this.cap = n;
    this.p = g(Float32Array, 3, this.p);
    this.n = g(Int8Array, 4, this.n);
    this.col = g(Uint8Array, 4, this.col);
    this.u = g(Float32Array, 4, this.u);
    this.e = g(Float32Array, 4, this.e);
  }
  // stand at plan point (east, north), turned by ang (radians counter-clockwise from east), at height h
  at(x, north, ang = 0, h = 0) {
    this.m = [Math.cos(ang), Math.sin(ang), x, h, -north, 1, 1];
    this.sz = 1;
    this.foot = h;
    return this;
  }
  push() {
    this.stack.push([...this.m, this.sz, this.foot]);
    return this;
  }
  pop() {
    const q = this.stack.pop();
    this.m = q.slice(0, 7);
    this.sz = q[7];
    this.foot = q[8];
    return this;
  }
  move(x, y, z) {
    const [c, s, X, Y, Z, sx, sy] = this.m;
    x *= sx;
    z *= this.sz;
    this.m[2] = X + x * c + z * s;
    this.m[3] = Y + y * sy;
    this.m[4] = Z - x * s + z * c;
    return this;
  }
  // only with equal x and z scale
  turn(a) {
    const [c, s] = this.m,
      C = Math.cos(a),
      S = Math.sin(a);
    this.m[0] = c * C - s * S;
    this.m[1] = s * C + c * S;
    return this;
  }
  size(x, y = x, z = x) {
    this.m[5] *= x;
    this.m[6] *= y;
    this.sz *= z;
    return this;
  }
  // colour as 0xrrggbb, material, scheme or shape
  ink(c, mat = 0, pal = 0) {
    this.c = [(c >> 16) & 255, (c >> 8) & 255, c & 255, mat];
    this.pal = pal;
    return this;
  }
  // how much of the sky the next surfaces see: 1 in the open, about .4 at the back of a gallery
  shade(v = 1) {
    this.sky = v;
    return this;
  }
  // the floodlights stand at this height (local); lights fade upwards from here
  ground(y = 0) {
    this.foot = this.m[3] + y * this.m[6];
    return this;
  }
  // one vertex in local coordinates; returns its number
  v(x, y, z, nx, ny, nz, u, w, L = 1e3, H = 1e3, k = 0) {
    if (this.nv >= this.cap) this.grow(this.cap * 2);
    const i = this.nv++,
      [c, s, X, Y, Z, sx, sy] = this.m,
      sz = this.sz;
    x *= sx;
    y *= sy;
    z *= sz;
    if (sx !== 1 || sy !== 1 || sz !== 1) {
      nx /= sx;
      ny /= sy;
      nz /= sz;
      const l = Math.hypot(nx, ny, nz) || 1;
      nx /= l;
      ny /= l;
      nz /= l;
    }
    this.p[i * 3] = X + x * c + z * s;
    this.p[i * 3 + 1] = Y + y;
    this.p[i * 3 + 2] = Z - x * s + z * c;
    this.n[i * 4] = Math.round((nx * c + nz * s) * 127);
    this.n[i * 4 + 1] = Math.round(ny * 127);
    this.n[i * 4 + 2] = Math.round((-nx * s + nz * c) * 127);
    this.col.set(this.c, i * 4);
    const a = i * 4;
    this.u[a] = u;
    this.u[a + 1] = w;
    this.u[a + 2] = L;
    this.u[a + 3] = H;
    this.e[a] = k;
    this.e[a + 1] = this.foot;
    this.e[a + 2] = this.pal;
    this.e[a + 3] = this.sky;
    return i;
  }
  tri(a, b, c) {
    if (this.ni + 6 > this.ix.length) {
      const o = this.ix;
      this.ix = new Uint32Array(o.length * 2);
      this.ix.set(o);
    }
    this.ix[this.ni++] = a;
    this.ix[this.ni++] = b;
    this.ix[this.ni++] = c;
  }
  // four corners counter-clockwise seen from outside: [x, y, z] each; U: [u, w] each; panel L, H; k: slant of the sides; N: normals
  quad(a, b, c, d, U, L, H, k, N) {
    let ux = b[0] - a[0],
      uy = b[1] - a[1],
      uz = b[2] - a[2];
    if (Math.abs(ux) + Math.abs(uy) + Math.abs(uz) < 1e-5) {
      ux = c[0] - d[0];
      uy = c[1] - d[1];
      uz = c[2] - d[2];
    }
    let vx = d[0] - a[0],
      vy = d[1] - a[1],
      vz = d[2] - a[2];
    if (Math.abs(vx) + Math.abs(vy) + Math.abs(vz) < 1e-5) {
      vx = c[0] - b[0];
      vy = c[1] - b[1];
      vz = c[2] - b[2];
    }
    let nx = uy * vz - uz * vy,
      ny = uz * vx - ux * vz,
      nz = ux * vy - uy * vx;
    const l = Math.hypot(nx, ny, nz) || 1;
    nx /= l;
    ny /= l;
    nz /= l;
    if (!U) {
      const w = Math.hypot(ux, uy, uz),
        h = Math.hypot(vx, vy, vz);
      U = [
        [0, 0],
        [w, 0],
        [w, h],
        [0, h],
      ];
      L ??= w;
      H ??= h;
    }
    const q = [a, b, c, d].map((p, i) => {
      const g = N ? N[i] : [nx, ny, nz];
      return this.v(p[0], p[1], p[2], g[0], g[1], g[2], U[i][0], U[i][1], L, H, k);
    });
    this.tri(q[0], q[1], q[2]);
    this.tri(q[0], q[2], q[3]);
    return this;
  }
  face(a, b, c, U, L, H, k) {
    const n = this.ni;
    this.quad(a, b, c, c, U && [...U, U[2]], L, H, k);
    this.ni = n + 3; // the second half has no area
    return this;
  }
  // box standing on y, centred on x, z. top: size of the upper face; o.open: no top; o.under: bottom too; o.sides: letters of the
  // sides wanted: s (+z) n (-z) e (+x) w (-x)
  box(x, y, z, l, h, w, { top = 1, open = false, under = false, sides = 'snew', cap } = {}) {
    const a = l / 2,
      b = w / 2,
      A = a * top,
      B = b * top,
      Y = y + h,
      side = (p, q, r, s, n) =>
        this.quad(p, q, r, s, [[0, 0], [n, 0], [n, h], [0, h]], n, h); // prettier-ignore
    if (sides.includes('s')) side([x - a, y, z + b], [x + a, y, z + b], [x + A, Y, z + B], [x - A, Y, z + B], l);
    if (sides.includes('n')) side([x + a, y, z - b], [x - a, y, z - b], [x - A, Y, z - B], [x + A, Y, z - B], l);
    if (sides.includes('e')) side([x + a, y, z + b], [x + a, y, z - b], [x + A, Y, z - B], [x + A, Y, z + B], w);
    if (sides.includes('w')) side([x - a, y, z - b], [x - a, y, z + b], [x - A, Y, z + B], [x - A, Y, z - B], w);
    if (cap) this.ink(...cap);
    if (!open)
      this.quad([x - A, Y, z + B], [x + A, Y, z + B], [x + A, Y, z - B], [x - A, Y, z - B], [[0, 0], [2 * A, 0], [2 * A, 2 * B], [0, 2 * B]], 2 * A, 2 * B); // prettier-ignore
    if (under) this.quad([x - a, y, z - b], [x + a, y, z - b], [x + a, y, z + b], [x - a, y, z + b]);
    return this;
  }
  // stacked outlines: prof = [[radius, height], ...], sec = unit outline (see square, redent, ring) or a number for a round one.
  // smooth: rounded along the profile too (bells); round ones are always smooth around
  loft(prof, sec, { x = 0, y = 0, z = 0, smooth = false, sx = 1, sz = 1 } = {}) {
    const round = typeof sec === 'number',
      S = round ? ring(sec) : sec,
      n = S.length,
      L = [0];
    for (let i = 0; i < n; i++) {
      const a = S[i],
        b = S[(i + 1) % n];
      L.push(L[i] + Math.hypot(a[0] - b[0], a[1] - b[1]));
    }
    const len = [0];
    for (let k = 1; k < prof.length; k++)
      len.push(len[k - 1] + Math.hypot(prof[k][0] - prof[k - 1][0], prof[k][1] - prof[k - 1][1]));
    const slope = prof.map((_, k) => {
      const a = prof[Math.max(0, k - 1)],
        b = prof[Math.min(prof.length - 1, k + 1)];
      const e = b[1] - a[1],
        f = a[0] - b[0],
        l = Math.hypot(e, f) || 1;
      return [e / l, f / l];
    });
    for (let k = 0; k < prof.length - 1; k++) {
      const [r0, h0] = prof[k],
        [r1, h1] = prof[k + 1],
        e = h1 - h0,
        f = r0 - r1,
        l = Math.hypot(e, f) || 1,
        R = Math.max(r0, r1);
      if (l < 1e-4) continue;
      if (round) {
        const row = (r, h, s, w) => {
          const at = this.nv;
          for (let i = 0; i <= n; i++) {
            const q = S[i % n];
            this.v(
              x + q[0] * r * sx,
              y + h,
              z + q[1] * r * sz,
              q[0] * s[0],
              s[1],
              q[1] * s[0],
              L[i] * R,
              w,
              L[n] * R,
              len[prof.length - 1],
            );
          }
          return at;
        };
        const g = [e / l, f / l],
          A = row(r0, h0, smooth ? slope[k] : g, len[k]),
          B = row(r1, h1, smooth ? slope[k + 1] : g, len[k + 1]);
        for (let i = 0; i < n; i++) {
          if (r0 > 1e-3) this.tri(A + i, A + i + 1, B + i + 1);
          if (r1 > 1e-3) this.tri(A + i, B + i + 1, B + i);
        }
      } else
        for (let i = 0; i < n; i++) {
          const a = S[i],
            b = S[(i + 1) % n],
            w = L[i + 1] - L[i];
          this.quad(
            [x + a[0] * r0 * sx, y + h0, z + a[1] * r0 * sz],
            [x + b[0] * r0 * sx, y + h0, z + b[1] * r0 * sz],
            [x + b[0] * r1 * sx, y + h1, z + b[1] * r1 * sz],
            [x + a[0] * r1 * sx, y + h1, z + a[1] * r1 * sz],
            this.c[3] === P.tile
              ? [[0, 0], [w * r0, 0], [w * (r0 + r1) * 0.5, l], [w * (r0 - r1) * 0.5, l]] // prettier-ignore
              : [[0, h0], [w * r0, h0], [w * (r0 + r1) * 0.5, h1], [w * (r0 - r1) * 0.5, h1]], // prettier-ignore
            w * R,
            l,
            (w * (r0 - r1) * 0.5) / l,
          );
        }
    }
    return this;
  }
  // rod between two points
  rod(a, b, r, r2 = r, n = 6) {
    const d = [b[0] - a[0], b[1] - a[1], b[2] - a[2]],
      l = Math.hypot(...d) || 1,
      D = d.map((q) => q / l),
      s = Math.abs(D[1]) > 0.95 ? [1, 0, 0] : [0, 1, 0];
    let e = [D[1] * s[2] - D[2] * s[1], D[2] * s[0] - D[0] * s[2], D[0] * s[1] - D[1] * s[0]];
    const m = Math.hypot(...e);
    e = e.map((q) => q / m);
    const f = [e[1] * D[2] - e[2] * D[1], e[2] * D[0] - e[0] * D[2], e[0] * D[1] - e[1] * D[0]],
      A = this.nv;
    for (const [q, R, w] of [
      [a, r, 0],
      [b, r2, l],
    ])
      for (let i = 0; i <= n; i++) {
        const t = (i / n) * 2 * Math.PI,
          c = Math.cos(t),
          g = -Math.sin(t),
          N = [e[0] * c + f[0] * g, e[1] * c + f[1] * g, e[2] * c + f[2] * g];
        this.v(q[0] + N[0] * R, q[1] + N[1] * R, q[2] + N[2] * R, N[0], N[1], N[2], (i / n) * 6.28 * r, w);
      }
    for (let i = 0; i < n; i++) {
      this.tri(A + i, A + n + 2 + i, A + n + 1 + i);
      this.tri(A + i, A + i + 1, A + n + 2 + i);
    }
    return this;
  }
  // a bent rod through points [x, y, z, radius], its rings turned half way at every bend so that no joint opens
  tube(Q, n = 5) {
    const D = Q.slice(1).map((b, i) => {
        const a = Q[i],
          d = [b[0] - a[0], b[1] - a[1], b[2] - a[2]],
          l = Math.hypot(...d) || 1;
        return d.map((q) => q / l);
      }),
      cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]],
      unit = (a) => {
        const l = Math.hypot(...a) || 1;
        return a.map((q) => q / l);
      };
    let e = unit(cross(D[0], Math.abs(D[0][1]) > 0.95 ? [1, 0, 0] : [0, 1, 0])),
      w = 0,
      A = 0;
    Q.forEach((q, i) => {
      const t = unit(D[Math.max(0, i - 1)].map((v, k) => v + D[Math.min(D.length - 1, i)][k])),
        o = e[0] * t[0] + e[1] * t[1] + e[2] * t[2];
      e = unit(e.map((v, k) => v - t[k] * o));
      const f = cross(e, t),
        at = this.nv;
      if (i) w += Math.hypot(q[0] - Q[i - 1][0], q[1] - Q[i - 1][1], q[2] - Q[i - 1][2]);
      for (let k = 0; k <= n; k++) {
        const c = Math.cos((k / n) * 2 * Math.PI),
          g = -Math.sin((k / n) * 2 * Math.PI),
          N = [e[0] * c + f[0] * g, e[1] * c + f[1] * g, e[2] * c + f[2] * g];
        this.v(q[0] + N[0] * q[3], q[1] + N[1] * q[3], q[2] + N[2] * q[3], N[0], N[1], N[2], (k / n) * 6.28 * Q[0][3], w);
      }
      for (let k = 0; k < n && i; k++) {
        this.tri(A + k, at + k + 1, at + k);
        this.tri(A + k, A + k + 1, at + k + 1);
      }
      A = at;
    });
    return this;
  }
  // flat outline in the x-y plane, z half thickness t: horns, brackets, crowns. Pts convex or star-shaped about their middle
  plate(Pts, t, both = true) {
    if (Pts.reduce((s, p, i) => ((i = Pts[(i + 1) % Pts.length]), s + p[0] * i[1] - p[1] * i[0]), 0) < 0)
      Pts = [...Pts].reverse();
    const n = Pts.length,
      cx = Pts.reduce((a, p) => a + p[0], 0) / n,
      cy = Pts.reduce((a, p) => a + p[1], 0) / n,
      fan = (z, s) => {
        const m = this.v(cx, cy, z, 0, 0, s, cx, cy),
          q = Pts.map((p) => this.v(p[0], p[1], z, 0, 0, s, p[0], p[1]));
        for (let i = 0; i < n; i++) s > 0 ? this.tri(m, q[i], q[(i + 1) % n]) : this.tri(m, q[(i + 1) % n], q[i]);
      };
    fan(t, 1);
    if (both) fan(-t, -1);
    if (t > 0.01)
      for (let i = 0; i < n; i++) {
        const a = Pts[i],
          b = Pts[(i + 1) % n];
        this.quad([a[0], a[1], t], [a[0], a[1], -t], [b[0], b[1], -t], [b[0], b[1], t]);
      }
    return this;
  }
  // the same outline as a single leaf without thickness, seen from both sides
  card(Pts, z = 0) {
    const q = Pts.map((p) => this.v(p[0], p[1], z, 0, 0, 1, p[0], p[1]));
    for (let i = 1; i < Pts.length - 1; i++) this.tri(q[0], q[i], q[i + 1]);
    return this;
  }
  // upright strip along points [x, y, z], h high, facing right of the way (+z when walking along +x); for cut-outs the shader closes the gaps
  strip(Q, h, { up = [0, 1, 0], closed = false } = {}) {
    const R = closed ? [...Q, Q[0]] : Q;
    let u = 0;
    const all = R.reduce((s, p, i) => (i ? s + Math.hypot(p[0] - R[i - 1][0], p[1] - R[i - 1][1], p[2] - R[i - 1][2]) : 0), 0);
    for (let i = 1; i < R.length; i++) {
      const a = R[i - 1],
        b = R[i],
        l = Math.hypot(a[0] - b[0], a[1] - b[1], a[2] - b[2]),
        U = up.map((q) => q * h);
      this.quad(
        a,
        b,
        [b[0] + U[0], b[1] + U[1], b[2] + U[2]],
        [a[0] + U[0], a[1] + U[1], a[2] + U[2]],
        [
          [u, 0],
          [u + l, 0],
          [u + l, h],
          [u, h],
        ],
        all,
        h,
      );
      u += l;
    }
    return this;
  }
  get tris() {
    return this.ni / 3;
  }
}
// ---- outlines, unit size, counter-clockwise seen from above with z to the south ----
export const ring = (n, turn = 0) =>
  Array.from({ length: n }, (_, i) => [Math.cos((i / n) * 2 * Math.PI + turn), -Math.sin((i / n) * 2 * Math.PI + turn)]);
export const square = [
  [1, 1],
  [1, -1],
  [-1, -1],
  [-1, 1],
];
// square with its corners folded in k steps of d (the twelve-sided and twenty-sided plans of Thai pillars, chedis and spires)
export function redent(k = 2, d = 0.13) {
  const q = [],
    o = [];
  for (let i = 0; i <= k; i++) {
    q.push([1 - d * i, 1 - d * (k - i)]);
    if (i < k) q.push([1 - d * (i + 1), 1 - d * (k - i)]);
  }
  // q runs from the east side to the south side; turn it four times
  for (const [c, s] of [
    [1, 0],
    [0, -1],
    [-1, 0],
    [0, 1],
  ])
    for (let i = 0; i < q.length; i++) {
      const [x, z] = q[i];
      o.push([x * c + z * s, -x * s + z * c]);
    }
  let A = 0;
  o.forEach((a, i) => {
    const b = o[(i + 1) % o.length];
    A += a[0] * b[1] - b[0] * a[1];
  });
  return A > 0 ? o.reverse() : o;
}
export const scaleRing = (S, kx, kz = kx) => S.map(([x, z]) => [x * kx, z * kz]);
export { lerp };
