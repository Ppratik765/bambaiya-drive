// Solid modelling for the bridges and halls: compact indexed buffers, mouldings run round a plan, plates with arched openings,
// curved surfaces, and floodlight worked out for every corner while it is built. No three.js here, so models can be checked outside the page.
//   x runs along the current frame, y up, z to the right of x (south when x points east), as in js/build.js
import earcut from '../../../lib/earcut.js';
// what a surface is made of; the shader is in shade.js
export const S = {
  concrete: 0,
  gold: 1,
  steel: 2, // painted metal
  marble: 3, // white marble in blocks, weathered
  copper: 4, // green patina, standing seams along v
  tile: 5, // glazed roof tiles, v up the slope
  paving: 6,
  glass: 7, // panes; its light after dark comes from the flood colour
  lamp: 8, // shines after dark; strength from the flood colour
  hedge: 9,
  bronze: 10,
  rail: 11, // upright bars, see-through
  carve: 12, // gilded scrollwork on the ink colour
  water: 13,
  smooth: 14, // plain paint or plaster
  grass: 15,
  beacon: 16, // red, blinking
  granite: 17,
  lattice: 18, // crossed bars, see-through
  petal: 19, // gold shingles
  lead: 20, // grey roofing sheet
  led: 21, // line of light
  chalk: 22, // marble again, but plain: for small turned things
  baluster: 23, // a row of turned stone balusters, see-through; v from 0 to 1
};
const TAU = 2 * Math.PI;
export const lin = (c) =>
  typeof c === 'number' ? [((c >> 16) / 255) ** 2.2, (((c >> 8) & 255) / 255) ** 2.2, ((c & 255) / 255) ** 2.2] : c;
const byte = (v) => Math.max(0, Math.min(255, Math.round(v * 255)));
// a profile without the points that matter less than a hand's breadth or two: for models seen from far away
const thin = (P, e = 0.3) => {
  if (P.length < 3) return P;
  const a = P[0],
    c = P[P.length - 1],
    l = Math.hypot(c[0] - a[0], c[1] - a[1]);
  let best = 0,
    at = 0;
  for (let i = 1; i < P.length - 1; i++) {
    const x = P[i][0] - a[0],
      y = P[i][1] - a[1],
      d = l < 1e-6 ? Math.hypot(x, y) : Math.abs(x * (c[1] - a[1]) - y * (c[0] - a[0])) / l;
    if (d > best) ((best = d), (at = i));
  }
  return best < e ? [a, c] : [...thin(P.slice(0, at + 1), e), ...thin(P.slice(at), e).slice(1)];
};
export class Mason {
  constructor(cap = 4096) {
    this.nv = this.ni = 0;
    this.cap = cap;
    this.icap = cap * 2;
    this.p = new Float32Array(cap * 3);
    this.w = new Float32Array(cap * 2);
    this.n = new Int8Array(cap * 4);
    this.c = new Uint8Array(cap * 4);
    this.f = new Uint8Array(cap * 4);
    this.ix = new Uint32Array(this.icap);
    this.m = [1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0];
    this.st = [];
    this.lights = []; // { p: [x, y, z] world, i, r, c: [r, g, b], wrap }
    this.rgb = [255, 255, 255];
    this.mat = 0;
    this.dark = 1; // ambient occlusion for what follows
    this.glow = null; // fixed light instead of floodlights: [r, g, b]
    this.fine = true; // false: the plain model for far views
    this.tiny = null; // another Mason for things seen only from close by
    this.stays = []; // cables, 16 numbers each (cables.js)
    this.lamps = []; // x, y, z, strength: haloes after dark (js/lights.js)
    this.road = { p: [], n: [], a: [], i: [] }; // carriageways, drawn with the city's own asphalt
    this.cof();
  }
  room(v, i) {
    if (this.nv + v > this.cap) {
      while (this.nv + v > this.cap) this.cap *= 2;
      for (const [k, T, s] of [
        ['p', Float32Array, 3],
        ['w', Float32Array, 2],
        ['n', Int8Array, 4],
        ['c', Uint8Array, 4],
        ['f', Uint8Array, 4],
      ]) {
        const a = new T(this.cap * s);
        a.set(this[k]);
        this[k] = a;
      }
    }
    if (this.ni + i > this.icap) {
      while (this.ni + i > this.icap) this.icap *= 2;
      const a = new Uint32Array(this.icap);
      a.set(this.ix);
      this.ix = a;
    }
  }
  // ---- frame ----
  cof() {
    const m = this.m;
    this.k = [
      m[5] * m[10] - m[6] * m[9],
      m[6] * m[8] - m[4] * m[10],
      m[4] * m[9] - m[5] * m[8],
      m[2] * m[9] - m[1] * m[10],
      m[0] * m[10] - m[2] * m[8],
      m[1] * m[8] - m[0] * m[9],
      m[1] * m[6] - m[2] * m[5],
      m[2] * m[4] - m[0] * m[6],
      m[0] * m[5] - m[1] * m[4],
    ];
    this.flip = m[0] * this.k[0] + m[1] * this.k[1] + m[2] * this.k[2] < 0;
  }
  // stands the frame at plan metres (east, north), x axis turned ang counter-clockwise from east, at height y
  at(e, nth, ang = 0, y = 0) {
    const c = Math.cos(ang),
      s = Math.sin(ang);
    this.m = [c, 0, s, e, 0, 1, 0, y, -s, 0, c, -nth];
    this.cof();
    return this;
  }
  mul(b) {
    const a = this.m,
      o = new Array(12);
    for (let r = 0; r < 3; r++)
      for (let c = 0; c < 4; c++)
        o[r * 4 + c] = a[r * 4] * b[c] + a[r * 4 + 1] * b[4 + c] + a[r * 4 + 2] * b[8 + c] + (c === 3 ? a[r * 4 + 3] : 0);
    this.m = o;
    this.cof();
    return this;
  }
  push() {
    this.st.push([this.m, this.k, this.flip]);
    return this;
  }
  pop() {
    [this.m, this.k, this.flip] = this.st.pop();
    return this;
  }
  move(x, y, z) {
    return this.mul([1, 0, 0, x, 0, 1, 0, y, 0, 0, 1, z]);
  }
  turn(a) {
    const c = Math.cos(a),
      s = Math.sin(a);
    return this.mul([c, 0, s, 0, 0, 1, 0, 0, -s, 0, c, 0]);
  }
  // leans: turns the y axis towards x by a
  lean(a) {
    const c = Math.cos(a),
      s = Math.sin(a);
    return this.mul([c, s, 0, 0, -s, c, 0, 0, 0, 0, 1, 0]);
  }
  size(x, y = x, z = x) {
    return this.mul([x, 0, 0, 0, 0, y, 0, 0, 0, 0, z, 0]);
  }
  // any frame: origin and three axes
  frame(o, x, y, z) {
    return this.mul([x[0], y[0], z[0], o[0], x[1], y[1], z[1], o[1], x[2], y[2], z[2], o[2]]);
  }
  world(x, y, z) {
    const m = this.m;
    return [
      m[0] * x + m[1] * y + m[2] * z + m[3],
      m[4] * x + m[5] * y + m[6] * z + m[7],
      m[8] * x + m[9] * y + m[10] * z + m[11],
    ];
  }
  // four copies round the axis, or n
  round(n, f, a0 = 0) {
    for (let i = 0; i < n; i++) {
      this.push().turn(a0 + (i / n) * TAU);
      f(i);
      this.pop();
    }
    return this;
  }
  sides(f) {
    for (const s of [1, -1]) f(s);
    return this;
  }
  // ---- paint ----
  ink(c, mat) {
    this.rgb = lin(c).map((v) => byte(Math.sqrt(Math.max(v, 0))));
    if (mat !== undefined) this.mat = typeof mat === 'string' ? S[mat] : mat;
    return this;
  }
  shade(d = 1) {
    this.dark = d;
    return this;
  }
  shine(c) {
    this.glow = c;
    return this;
  }
  // a floodlight at a place in the current frame: strength i close by, half of it at r metres
  flood(x, y, z, i, r, c = [1, 0.74, 0.42], wrap = 0.12) {
    this.lights.push({ p: this.world(x, y, z), i, r2: r * r, c, wrap });
    return this;
  }
  lightAt(x, y, z, a, b, c) {
    let r = 0,
      g = 0,
      h = 0;
    for (const L of this.lights) {
      const dx = L.p[0] - x,
        dy = L.p[1] - y,
        dz = L.p[2] - z,
        d2 = dx * dx + dy * dy + dz * dz;
      if (d2 > L.r2 * 60) continue;
      const e =
        (L.i / (1 + d2 / L.r2)) * (L.wrap + (1 - L.wrap) * Math.max(0, (dx * a + dy * b + dz * c) / Math.sqrt(d2 + 0.01)));
      r += e * L.c[0];
      g += e * L.c[1];
      h += e * L.c[2];
    }
    return [r, g, h];
  }
  // ---- corners ----
  v(x, y, z, a, b, c, u = 0, w = 0) {
    this.room(1, 0);
    const m = this.m,
      k = this.k,
      i = this.nv++,
      q = i * 4;
    const X = m[0] * x + m[1] * y + m[2] * z + m[3],
      Y = m[4] * x + m[5] * y + m[6] * z + m[7],
      Z = m[8] * x + m[9] * y + m[10] * z + m[11];
    let A = k[0] * a + k[1] * b + k[2] * c,
      B = k[3] * a + k[4] * b + k[5] * c,
      D = k[6] * a + k[7] * b + k[8] * c;
    const l = (Math.hypot(A, B, D) || 1) * (this.flip ? -1 : 1);
    A /= l;
    B /= l;
    D /= l;
    this.p[i * 3] = X;
    this.p[i * 3 + 1] = Y;
    this.p[i * 3 + 2] = Z;
    this.n[q] = Math.round(A * 127);
    this.n[q + 1] = Math.round(B * 127);
    this.n[q + 2] = Math.round(D * 127);
    this.w[i * 2] = u;
    this.w[i * 2 + 1] = w;
    this.c[q] = this.rgb[0];
    this.c[q + 1] = this.rgb[1];
    this.c[q + 2] = this.rgb[2];
    this.c[q + 3] = this.mat;
    const L = this.glow || (this.lights.length ? this.lightAt(X, Y, Z, A, B, D) : null);
    if (L) for (let j = 0; j < 3; j++) this.f[q + j] = byte(Math.sqrt(L[j]) / 2);
    this.f[q + 3] = byte(this.dark);
    return i;
  }
  t(a, b, c) {
    this.room(0, 3);
    if (this.flip) [b, c] = [c, b];
    this.ix[this.ni++] = a;
    this.ix[this.ni++] = b;
    this.ix[this.ni++] = c;
  }
  tri(a, b, c, U, N) {
    N ||= nrm(a, b, c);
    const n = N.length === 3 && typeof N[0] === 'number' ? [N, N, N] : N,
      q = [a, b, c].map((p, i) => this.v(...p, ...n[i], ...(U ? U[i] : [0, 0])));
    this.t(...q);
    return this;
  }
  // corners counter-clockwise seen from outside; without U the pattern runs in metres along the first edge
  quad(a, b, c, d, U, N) {
    N ||= nrm(a, b, c, d);
    const n = typeof N[0] === 'number' ? [N, N, N, N] : N;
    if (!U) {
      const l = dist(a, b),
        h = dist(a, d);
      U = [
        [0, 0],
        [l, 0],
        [l, h],
        [0, h],
      ];
    }
    const q = [a, b, c, d].map((p, i) => this.v(...p, ...n[i], ...U[i]));
    this.t(q[0], q[1], q[2]);
    this.t(q[0], q[2], q[3]);
    return this;
  }
  // block standing on y, centred on x and z; top: how much narrower the top is; o.skip: letters of faces to leave out (e w s n t b)
  box(x, y, z, l, h, w, top = 1, skip = 'b') {
    const a = l / 2,
      b = w / 2,
      P = (i, j, k) => [x + i * a * (j ? top : 1), y + j * h, z + k * b * (j ? top : 1)],
      f = (s, q, U) => skip.includes(s) || this.quad(...q, U),
      y1 = y + h;
    f(
      's',
      [P(-1, 0, 1), P(1, 0, 1), P(1, 1, 1), P(-1, 1, 1)],
      [
        [x - a, y],
        [x + a, y],
        [x + a, y1],
        [x - a, y1],
      ],
    );
    f(
      'n',
      [P(1, 0, -1), P(-1, 0, -1), P(-1, 1, -1), P(1, 1, -1)],
      [
        [-x - a, y],
        [a - x, y],
        [a - x, y1],
        [-x - a, y1],
      ],
    );
    f(
      'e',
      [P(1, 0, 1), P(1, 0, -1), P(1, 1, -1), P(1, 1, 1)],
      [
        [-z - b, y],
        [b - z, y],
        [b - z, y1],
        [-z - b, y1],
      ],
    );
    f(
      'w',
      [P(-1, 0, -1), P(-1, 0, 1), P(-1, 1, 1), P(-1, 1, -1)],
      [
        [z - b, y],
        [z + b, y],
        [z + b, y1],
        [z - b, y1],
      ],
    );
    f(
      't',
      [P(-1, 1, 1), P(1, 1, 1), P(1, 1, -1), P(-1, 1, -1)],
      [
        [x - a, -z - b],
        [x + a, -z - b],
        [x + a, b - z],
        [x - a, b - z],
      ],
    );
    f(
      'b',
      [P(-1, 0, -1), P(1, 0, -1), P(1, 0, 1), P(-1, 0, 1)],
      [
        [x - a, z - b],
        [x + a, z - b],
        [x + a, z + b],
        [x - a, z + b],
      ],
    );
    return this;
  }
  // turned or stacked shape. prof: [radius, height(, radius across z)]; sec: number of sides (round) or unit outline seen from above, either way round.
  // o: x, y, z; arc [from, to] radians (0 = x axis, a quarter turn = away from you, -z); soft: angle in degrees below which the profile is rounded; ribs: pattern metres across per side
  loft(prof, sec = 20, o = {}) {
    if (this.fine === false) prof = thin(prof);
    const { x = 0, y = 0, z = 0, arc, soft = 38 } = o,
      rnd = typeof sec === 'number',
      n = rnd ? sec : sec.length,
      a0 = arc ? arc[0] : o.turn || 0,
      span = arc ? arc[1] - arc[0] : TAU,
      R = rnd
        ? Array.from({ length: n + 1 }, (_, i) => {
            const a = a0 + (i / n) * span;
            return [Math.cos(a), -Math.sin(a)];
          })
        : ring(sec),
      per = [0];
    for (let i = 0; i < n; i++) per.push(per[i] + dist(R[i], R[(i + 1) % R.length]));
    const seg = [];
    let run = 0;
    for (let k = 0; k + 1 < prof.length; k++) {
      const [r0, h0] = prof[k],
        [r1, h1] = prof[k + 1],
        l = Math.hypot(r1 - r0, h1 - h0);
      seg.push({ e: (h1 - h0) / (l || 1), f: (r0 - r1) / (l || 1), l, w: run });
      run += l;
    }
    const cs = Math.cos((soft * Math.PI) / 180),
      mix = (s, t) => (s && t && s.l > 1e-6 && t.l > 1e-6 && s.e * t.e + s.f * t.f > cs ? [s.e + t.e, s.f + t.f] : null);
    seg.forEach((s, k) => {
      if (s.l < 1e-6) return;
      const A = prof[k],
        B = prof[k + 1],
        n0 = mix(seg[k - 1], s) || [s.e, s.f],
        n1 = mix(s, seg[k + 1]) || [s.e, s.f],
        ra = A[2] ?? A[0],
        rb = B[2] ?? B[0],
        W0 = o.v0 ?? (o.along ? s.w : y + A[1]),
        W1 = o.along ? s.w + s.l : y + B[1];
      if (rnd) {
        const b = this.nv,
          ru = o.u ?? Math.max(A[0], B[0]);
        for (let i = 0; i <= n; i++) {
          const [c, d] = R[i];
          this.v(x + c * A[0], y + A[1], z + d * ra, c * n0[0], n0[1], d * n0[0], per[i] * ru, W0);
          this.v(x + c * B[0], y + B[1], z + d * rb, c * n1[0], n1[1], d * n1[0], per[i] * ru, W1);
        }
        for (let i = 0; i < n; i++) {
          const q = b + i * 2;
          if (A[0] > 1e-4) this.t(q, q + 2, q + 1);
          if (B[0] > 1e-4) this.t(q + 2, q + 3, q + 1);
        }
      } else
        for (let i = 0; i < n; i++) {
          const p = R[i],
            q = R[(i + 1) % n],
            r = (A[0] + B[0]) / 2;
          const P = [
              [x + p[0] * A[0], y + A[1], z + p[1] * ra],
              [x + q[0] * A[0], y + A[1], z + q[1] * ra],
              [x + q[0] * B[0], y + B[1], z + q[1] * rb],
              [x + p[0] * B[0], y + B[1], z + p[1] * rb],
            ],
            U = [
              [per[i] * r, W0],
              [per[i + 1] * r, W0],
              [per[i + 1] * r, W1],
              [per[i] * r, W1],
            ];
          if (B[0] < 1e-4) this.tri(P[0], P[1], P[2], U);
          else if (A[0] < 1e-4) this.tri(P[0], P[2], P[3], [U[0], U[2], U[3]]);
          else this.quad(...P, U);
        }
    });
    if (arc && o.ends)
      for (const [e, front] of [
        [R[0], true],
        [R[n], false],
      ]) {
        const Q = prof.map(([r, h]) => [x + e[0] * r, y + h, z + e[1] * r]);
        for (let k = 1; k + 1 < Q.length; k++) front ? this.tri(Q[0], Q[k], Q[k + 1]) : this.tri(Q[0], Q[k + 1], Q[k]);
      }
    return this;
  }
  rod(a, b, r, r2 = r, n = 6) {
    const d = unit(sub(b, a)),
      s = Math.abs(d[1]) > 0.95 ? [1, 0, 0] : [0, 1, 0],
      e = unit(cross(d, s)),
      f = cross(e, d),
      l = dist(a, b),
      q = this.nv;
    for (let i = 0; i <= n; i++) {
      const t = (i / n) * TAU,
        c = Math.cos(t),
        g = Math.sin(t),
        N = [0, 1, 2].map((k) => e[k] * c + f[k] * g);
      this.v(a[0] + N[0] * r, a[1] + N[1] * r, a[2] + N[2] * r, ...N, t * r, 0);
      this.v(b[0] + N[0] * r2, b[1] + N[1] * r2, b[2] + N[2] * r2, ...N, t * r, l);
    }
    for (let i = 0; i < n; i++) {
      const k = q + i * 2;
      this.t(k, k + 1, k + 2);
      this.t(k + 2, k + 1, k + 3);
    }
    return this;
  }
  // square bar between two points; up: which way its height w looks
  beam(a, b, t, w = t) {
    const d = unit(sub(b, a)),
      s = Math.abs(d[1]) > 0.98 ? [1, 0, 0] : [0, 1, 0],
      e = unit(cross(d, s)),
      f = cross(e, d),
      l = dist(a, b),
      P = (o, i, j) => [0, 1, 2].map((k) => o[k] + (e[k] * i * t + f[k] * j * w) / 2);
    for (const [i, j, g, h] of [
      [1, -1, 1, 1],
      [1, 1, -1, 1],
      [-1, 1, -1, -1],
      [-1, -1, 1, -1],
    ])
      this.quad(P(a, g, h), P(a, i, j), P(b, i, j), P(b, g, h), [
        [0, 0],
        [t, 0],
        [t, l],
        [0, l],
      ]);
    return this;
  }
  tube(P, r, n = 6) {
    for (let i = 0; i + 1 < P.length; i++)
      this.rod(
        P[i],
        P[i + 1],
        typeof r === 'function' ? r(i / (P.length - 1)) : r,
        typeof r === 'function' ? r((i + 1) / (P.length - 1)) : r,
        n,
      );
    return this;
  }
  // runs a moulding along a plan path [[x, z], ...]. prof: [out, height] from below upwards; it stands out to the right as you walk (o.left: to the left).
  // Closed paths always turn their face outwards. Corners are mitred.
  mould(path, prof, o = {}) {
    if (this.fine === false) prof = thin(prof);
    const { closed = false, y = 0, u0 = 0 } = o;
    let P = path;
    if (closed && area(P) > 0) P = [...P].reverse();
    if (o.left) P = [...P].reverse();
    const n = P.length,
      m = closed ? n : n - 1,
      D = [];
    for (let i = 0; i < m; i++) {
      const a = P[i],
        b = P[(i + 1) % n],
        l = dist(a, b) || 1;
      D.push([-(b[1] - a[1]) / l, (b[0] - a[0]) / l, l]);
    }
    const M = P.map((_, i) => {
      const a = closed ? D[(i + n - 1) % n] : D[Math.max(0, i - 1)],
        b = closed ? D[i] : D[Math.min(m - 1, i)],
        x = a[0] + b[0],
        q = a[1] + b[1],
        k = 1 + a[0] * b[0] + a[1] * b[1];
      return k < 0.15 ? [a[0], a[1]] : [x / k, q / k];
    });
    let w = o.w0 ?? 0;
    for (let k = 0; k + 1 < prof.length; k++) {
      const [o0, y0] = prof[k],
        [o1, y1] = prof[k + 1],
        l = Math.hypot(o1 - o0, y1 - y0);
      if (l < 1e-6) continue;
      let u = u0;
      for (let i = 0; i < m; i++) {
        const j = (i + 1) % n,
          d = D[i],
          Q = (q, p, h) => [P[q][0] + M[q][0] * p, y + h, P[q][1] + M[q][1] * p],
          N = [(d[0] * (y1 - y0)) / l, (o0 - o1) / l, (d[1] * (y1 - y0)) / l],
          v0 = o.up ? y + y0 : w,
          v1 = o.up ? y + y1 : w + l;
        this.quad(
          Q(i, o0, y0),
          Q(j, o0, y0),
          Q(j, o1, y1),
          Q(i, o1, y1),
          [
            [u, v0],
            [u + d[2], v0],
            [u + d[2], v1],
            [u, v1],
          ],
          N,
        );
        u += d[2];
      }
      w += l;
    }
    // o.ends: lids at both ends of an open run
    if (o.ends && !closed)
      for (const [i, front] of [
        [0, true],
        [n - 1, false],
      ]) {
        const Q = prof.map(([p, h]) => [P[i][0] + M[i][0] * p, y + h, P[i][1] + M[i][1] * p]);
        for (let k = 1; k + 1 < Q.length; k++) front ? this.tri(Q[0], Q[k], Q[k + 1]) : this.tri(Q[0], Q[k + 1], Q[k]);
      }
    return this;
  }
  // flat ground or roof, facing up. P: [[x, z], ...]
  floor(P, y, holes = [], down = false) {
    const F = P.flat(),
      H = [];
    for (const h of holes) {
      H.push(F.length / 2);
      F.push(...h.flat());
    }
    const I = earcut(F, H),
      b = this.nv;
    for (let i = 0; i < F.length; i += 2) this.v(F[i], y, F[i + 1], 0, down ? -1 : 1, 0, F[i], -F[i + 1]);
    for (let i = 0; i < I.length; i += 3) {
      const [p, q, r] = [I[i], I[i + 1], I[i + 2]],
        a = (F[q * 2] - F[p * 2]) * (F[r * 2 + 1] - F[p * 2 + 1]) - (F[r * 2] - F[p * 2]) * (F[q * 2 + 1] - F[p * 2 + 1]);
      a > 0 !== down ? this.t(b + p, b + r, b + q) : this.t(b + p, b + q, b + r);
    }
    return this;
  }
  // upright plate: outline and openings in x and y, front face at z1 looking along +z, openings cut through to z0. o: rim: also the outer edge; back: also a back face
  plate(P, holes, z1, z0, o = {}) {
    const F = P.flat(),
      H = [];
    for (const h of holes) {
      H.push(F.length / 2);
      F.push(...h.flat());
    }
    const I = earcut(F, H);
    for (const [z, s] of o.back
      ? [
          [z1, 1],
          [z0, -1],
        ]
      : [[z1, 1]]) {
      const b = this.nv;
      for (let i = 0; i < F.length; i += 2) this.v(F[i], F[i + 1], z, 0, 0, s, F[i] * s, F[i + 1]);
      for (let i = 0; i < I.length; i += 3) {
        const [p, q, r] = [I[i], I[i + 1], I[i + 2]],
          a = (F[q * 2] - F[p * 2]) * (F[r * 2 + 1] - F[p * 2 + 1]) - (F[r * 2] - F[p * 2]) * (F[q * 2 + 1] - F[p * 2 + 1]);
        a * s > 0 ? this.t(b + p, b + q, b + r) : this.t(b + p, b + r, b + q);
      }
    }
    const d = this.dark;
    const edge = (R, inward) => {
      if (area(R) > 0 === inward) R = [...R].reverse();
      for (let i = 0; i < R.length; i++) {
        const a = R[i],
          b = R[(i + 1) % R.length];
        if (o.open && Math.abs(a[1] - o.open) < 1e-3 && Math.abs(b[1] - o.open) < 1e-3) continue;
        this.quad([b[0], b[1], z1], [a[0], a[1], z1], [a[0], a[1], z0], [b[0], b[1], z0]);
      }
    };
    this.dark = d * (o.inner ?? 0.8);
    for (const h of holes) edge(h, true);
    this.dark = d;
    if (o.rim) edge(P, false);
    return this;
  }
  // curved sheet: f(s, t) -> [x, y, z], s to the right and t up as seen from outside, both 0..1; g(s, t) -> pattern metres
  sheet(f, nu, nv, g) {
    const e = 1e-3,
      b = this.nv;
    for (let j = 0; j <= nv; j++)
      for (let i = 0; i <= nu; i++) {
        const s = i / nu,
          t = j / nv,
          p = f(s, t),
          a = sub(f(Math.min(1, s + e), t), f(Math.max(0, s - e), t)),
          c = sub(f(s, Math.min(1, t + e)), f(s, Math.max(0, t - e)));
        let N = cross(a, c);
        if (Math.hypot(...N) < 1e-12)
          N = cross(sub(f(Math.min(1, s + e), Math.max(0, t - 0.02)), f(Math.max(0, s - e), Math.max(0, t - 0.02))), c);
        this.v(...p, ...N, ...(g ? g(s, t) : [s, t]));
      }
    for (let j = 0; j < nv; j++)
      for (let i = 0; i < nu; i++) {
        const q = b + j * (nu + 1) + i;
        this.t(q, q + 1, q + nu + 2);
        this.t(q, q + nu + 2, q + nu + 1);
      }
    return this;
  }
  // a copy of a small model made once with stamp(): at x, y, z of the current frame, turned by o.a, scaled by o.s, white parts (0xffffff) painted o.c
  put(T, x, y, z, o = {}) {
    const s = o.s ?? 1,
      tint = o.c === undefined ? null : lin(o.c).map((v) => byte(Math.sqrt(v))),
      keep = [this.rgb, this.mat, this.dark, this.glow],
      base = this.nv;
    this.push()
      .move(x, y, z)
      .turn(o.a || 0)
      .size(o.sx ?? s, o.sy ?? s, o.sz ?? s);
    for (let i = 0; i < T.n; i++) {
      const c = i * 4;
      this.rgb = tint && T.c[c] + T.c[c + 1] + T.c[c + 2] === 765 ? tint : [T.c[c], T.c[c + 1], T.c[c + 2]];
      this.mat = T.c[c + 3];
      this.dark = T.f[c + 3] / 255;
      const g = [T.f[c], T.f[c + 1], T.f[c + 2]];
      this.glow = g[0] + g[1] + g[2] ? g.map((v) => (v / 127.5) ** 2 * (o.glow ?? 1)) : null;
      this.v(T.p[i * 3], T.p[i * 3 + 1], T.p[i * 3 + 2], T.nr[c], T.nr[c + 1], T.nr[c + 2], T.w[i * 2], T.w[i * 2 + 1]);
    }
    for (let i = 0; i < T.i.length; i += 3) this.t(base + T.i[i], base + T.i[i + 1], base + T.i[i + 2]);
    [this.rgb, this.mat, this.dark, this.glow] = keep;
    return this.pop();
  }
  // small things in the same frame, only in the detailed model
  small(f) {
    const t = this.tiny;
    if (!this.fine || !t) return this;
    t.st = [];
    t.m = this.m;
    t.lights = this.lights;
    t.cof();
    f(t);
    return this;
  }
  // a: lower end, b: upper end, r: radius, light: [r, g, b] after dark near the ends, top: share of it in mid-air
  stay(a, b, r, colour, light = [0, 0, 0], top = 0.4, sag = 0.25) {
    if (this.fine) return this; // once is enough
    const s = Math.abs(Math.sin(a[0] * 12.9 + a[2] * 78.2 + b[1]) * 4375.5) % 1;
    this.stays.push(...this.world(...a), r, ...this.world(...b), sag, ...lin(colour), s, ...light, top);
    return this;
  }
  halo(x, y, z, k = 0.6) {
    if (!this.fine) this.lamps.push(...this.world(x, y, z), k);
    return this;
  }
  get tris() {
    return this.ni / 3;
  }
  done() {
    const n = this.nv;
    return {
      p: this.p.slice(0, n * 3),
      n: this.n.slice(0, n * 4),
      c: this.c.slice(0, n * 4),
      f: this.f.slice(0, n * 4),
      w: this.w.slice(0, n * 2),
      i: this.ix.slice(0, this.ni),
    };
  }
}
// a small model to be copied with put()
export const stamp = (f) => {
  const b = new Mason(512);
  f(b);
  const o = b.done();
  return { n: b.nv, p: o.p, nr: o.n, c: o.c, f: o.f, w: o.w, i: o.i };
};
export const sub = (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]];
export const cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
export const dist = (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1], (a[2] || 0) - (b[2] || 0));
export const unit = (a) => {
  const l = Math.hypot(...a) || 1;
  return a.map((v) => v / l);
};
export const mix = (a, b, t) => a + (b - a) * t;
export const clamp = (v, a = 0, b = 1) => Math.max(a, Math.min(b, v));
export const smooth = (a, b, v) => {
  const t = clamp((v - a) / (b - a));
  return t * t * (3 - 2 * t);
};
const nrm = (a, b, c, d) => {
  const n = cross(sub(b, a), sub(c, a));
  if (d && Math.hypot(...n) < 1e-9) return unit(cross(sub(c, a), sub(d, a)));
  return unit(n);
};
// signed area in x and y (or z), positive when counter-clockwise with the second axis up
export const area = (P) =>
  P.reduce((s, a, i) => {
    const b = P[(i + 1) % P.length];
    return s + a[0] * b[1] - b[0] * a[1];
  }, 0) / 2;
// outlines seen from above run clockwise in x and z (z points at you), so that faces look outwards
const ring = (S) => (area(S) > 0 ? [...S].reverse() : S);
export const rect = (l, w, x = 0, z = 0) => [
  [x - l / 2, z - w / 2],
  [x + l / 2, z - w / 2],
  [x + l / 2, z + w / 2],
  [x - l / 2, z + w / 2],
];
export const circle = (r, n = 24, x = 0, z = 0, a0 = 0, a1 = TAU) => {
  const full = Math.abs(a1 - a0 - TAU) < 1e-6;
  return Array.from({ length: full ? n : n + 1 }, (_, i) => {
    const a = a0 + ((a1 - a0) * i) / n;
    return [x + Math.cos(a) * r, z + Math.sin(a) * r];
  });
};
// opening with a round head: width w, springing at y1, sill at y0, in x and y
export const arch = (x, w, y0, y1, n = 8, k = 1) => [
  [x - w / 2, y0],
  [x + w / 2, y0],
  ...Array.from({ length: n + 1 }, (_, i) => [
    x + (Math.cos((i / n) * Math.PI) * w) / 2,
    y1 + (Math.sin((i / n) * Math.PI) * w * k) / 2,
  ]),
];
export const box2 = (x0, y0, x1, y1) => [
  [x0, y0],
  [x1, y0],
  [x1, y1],
  [x0, y1],
];
