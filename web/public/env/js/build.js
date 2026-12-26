// Small solid-modelling kit used by the landmarks: everything goes into one vertex-coloured buffer.
import * as THREE from 'three';
export const M = { plain: 0, gold: 1, glass: 2, white: 3, tile: 4, mosaic: 5, leaf: 6, metal: 7, rooms: 8, stone: 9, lamp: 10 };
const V = (x, y, z) => new THREE.Vector3(x, y, z);
export class Build {
  constructor() {
    this.p = [];
    this.n = [];
    this.c = [];
    this.m = [];
    this.u = [];
    this.t = new THREE.Matrix4();
    this.st = [];
    this.col = [1, 1, 1];
    this.mat = 0;
  }
  at(x, yN, ang = 0, y = 0) {
    this.t.makeRotationY(ang).setPosition(x, y, -yN);
    return this;
  }
  push() {
    this.st.push(this.t.clone());
    return this;
  }
  pop() {
    this.t = this.st.pop();
    return this;
  }
  move(x, y, z) {
    this.t.multiply(new THREE.Matrix4().makeTranslation(x, y, z));
    return this;
  }
  turn(a) {
    this.t.multiply(new THREE.Matrix4().makeRotationY(a));
    return this;
  }
  tilt(a, b = 0) {
    this.t.multiply(new THREE.Matrix4().makeRotationX(a)).multiply(new THREE.Matrix4().makeRotationZ(b));
    return this;
  }
  size(x, y = x, z = x) {
    this.t.multiply(new THREE.Matrix4().makeScale(x, y, z));
    return this;
  }
  ink(c, m = 0) {
    this.col = typeof c === 'number' ? [((c >> 16) / 255) ** 2.2, (((c >> 8) & 255) / 255) ** 2.2, ((c & 255) / 255) ** 2.2] : c;
    this.mat = m;
    return this;
  }
  tri(a, b, c, N, U) {
    const A = a.clone().applyMatrix4(this.t),
      B = b.clone().applyMatrix4(this.t),
      C = c.clone().applyMatrix4(this.t),
      f = N ? null : B.clone().sub(A).cross(C.clone().sub(A)).normalize();
    const nm = N && new THREE.Matrix3().getNormalMatrix(this.t);
    [A, B, C].forEach((q, i) => {
      this.p.push(q.x, q.y, q.z);
      const g = N ? N[i].clone().applyMatrix3(nm).normalize() : f;
      this.n.push(g.x, g.y, g.z);
      this.c.push(...this.col);
      this.m.push(this.mat);
      const w = U ? U[i] : [0, 0];
      this.u.push(w[0], w[1]);
    });
  }
  quad(a, b, c, d, N, U) {
    this.tri(a, b, c, N && [N[0], N[1], N[2]], U && [U[0], U[1], U[2]]);
    this.tri(a, c, d, N && [N[0], N[2], N[3]], U && [U[0], U[2], U[3]]);
  }
  box(x, y, z, l, h, w, top = 1) {
    const a = l / 2,
      b = w / 2,
      s = top,
      P = (i, j, k) => V(x + i * a * (j ? s : 1), y + j * h, z + k * b * (j ? s : 1)),
      f = (q, U) => this.quad(...q, null, U);
    f(
      [P(-1, 0, 1), P(1, 0, 1), P(1, 1, 1), P(-1, 1, 1)],
      [
        [-a, y],
        [a, y],
        [a, y + h],
        [-a, y + h],
      ],
    );
    f(
      [P(1, 0, -1), P(-1, 0, -1), P(-1, 1, -1), P(1, 1, -1)],
      [
        [-a, y],
        [a, y],
        [a, y + h],
        [-a, y + h],
      ],
    );
    f(
      [P(1, 0, 1), P(1, 0, -1), P(1, 1, -1), P(1, 1, 1)],
      [
        [-b, y],
        [b, y],
        [b, y + h],
        [-b, y + h],
      ],
    );
    f(
      [P(-1, 0, -1), P(-1, 0, 1), P(-1, 1, 1), P(-1, 1, -1)],
      [
        [-b, y],
        [b, y],
        [b, y + h],
        [-b, y + h],
      ],
    );
    f(
      [P(-1, 1, 1), P(1, 1, 1), P(1, 1, -1), P(-1, 1, -1)],
      [
        [-9e3, 0],
        [-9e3, 0],
        [-9e3, 0],
        [-9e3, 0],
      ],
    );
    return this;
  }
  // surface of revolution (round) or stacked polygon sections (sec = unit outline, counter-clockwise from above)
  loft(prof, sec = 28, x = 0, y = 0, z = 0) {
    const round = typeof sec === 'number',
      S = round
        ? Array.from({ length: sec }, (_, i) => [Math.cos((i / sec) * 2 * Math.PI), -Math.sin((i / sec) * 2 * Math.PI)])
        : sec,
      n = S.length;
    let per = 0;
    const L = S.map((a, i) => {
      const b = S[(i + 1) % n],
        q = per;
      per += Math.hypot(a[0] - b[0], a[1] - b[1]);
      return q;
    });
    L.push(per);
    for (let k = 0; k < prof.length - 1; k++) {
      const [r0, h0] = prof[k],
        [r1, h1] = prof[k + 1];
      for (let i = 0; i < n; i++) {
        const a = S[i],
          b = S[(i + 1) % n],
          A = V(x + a[0] * r0, y + h0, z + a[1] * r0),
          B = V(x + b[0] * r0, y + h0, z + b[1] * r0),
          C = V(x + b[0] * r1, y + h1, z + b[1] * r1),
          D = V(x + a[0] * r1, y + h1, z + a[1] * r1);
        let N = null;
        if (round) {
          const e = h1 - h0,
            f = r0 - r1,
            l = Math.hypot(e, f) || 1,
            g = (q) => V((q[0] * e) / l, f / l, (q[1] * e) / l);
          N = [g(a), g(b), g(b), g(a)];
        }
        const R = (r0 + r1) / 2,
          U = [
            [L[i] * R, y + h0],
            [L[i + 1] * R, y + h0],
            [L[i + 1] * R, y + h1],
            [L[i] * R, y + h1],
          ];
        if (r1 < 1e-3) this.tri(A, B, C, N && N.slice(0, 3), U);
        else if (r0 < 1e-3) this.tri(A, C, D, N && [N[0], N[2], N[3]], [U[0], U[2], U[3]]);
        else this.quad(A, B, C, D, N, U);
      }
    }
    return this;
  }
  rod(a, b, r, r2 = r, seg = 6) {
    const A = V(...a),
      B = V(...b),
      d = B.clone().sub(A).normalize(),
      s = Math.abs(d.y) > 0.95 ? V(1, 0, 0) : V(0, 1, 0),
      e = d.clone().cross(s).normalize(),
      f = e.clone().cross(d);
    const P = (q, rr, i) => {
        const t = (i / seg) * 2 * Math.PI;
        return q
          .clone()
          .addScaledVector(e, Math.cos(t) * rr)
          .addScaledVector(f, -Math.sin(t) * rr);
      },
      g = (i) => {
        const t = (i / seg) * 2 * Math.PI;
        return e.clone().multiplyScalar(Math.cos(t)).addScaledVector(f, -Math.sin(t));
      };
    for (let i = 0; i < seg; i++)
      this.quad(P(A, r, i + 1), P(A, r, i), P(B, r2, i), P(B, r2, i + 1), [g(i + 1), g(i), g(i), g(i + 1)]);
    return this;
  }
  geo() {
    const g = new THREE.BufferGeometry(),
      f = (a, k) => new THREE.BufferAttribute(new Float32Array(a), k);
    g.setAttribute('position', f(this.p, 3));
    g.setAttribute('normal', f(this.n, 3));
    g.setAttribute('aC', f(this.c, 3));
    g.setAttribute('aM', f(this.m, 1));
    g.setAttribute('aW', f(this.u, 2));
    g.computeBoundingSphere();
    return g;
  }
}
export const square = [
  [1, 1],
  [1, -1],
  [-1, -1],
  [-1, 1],
];
// Thai redented square: corners folded inward in steps
export const redent = (k = 2, d = 0.13) => {
  const q = [];
  for (let i = 0; i <= k; i++) {
    q.push([1 - d * i, 1 - d * (k - i)]);
    if (i < k) q.push([1 - d * (i + 1), 1 - d * (k - i)]);
  }
  const o = [];
  for (let r = 0; r < 4; r++)
    for (const [x, z] of q) {
      const a = [
        [x, z],
        [-z, x],
        [-x, -z],
        [z, -x],
      ][r];
      o.push(a);
    }
  const A = o.reduce((s, a, i) => {
    const b = o[(i + 1) % o.length];
    return s + a[0] * b[1] - b[0] * a[1];
  }, 0);
  return A > 0 ? o.reverse() : o;
};

const RED = 0xb5441c,
  ORANGE = 0xd07a22,
  GREEN = 0x1f6b3c,
  BLUE = 0x22438c;
// telescoping temple roof: nested lengths, three overlapping slopes, bordered tiles, gilded gable ends and chofa
export function thaiRoof(
  b,
  L,
  W,
  y,
  hr,
  { segs = 3, field = RED, rim = GREEN, step = 0.13, drop = 0.12, gable = 0xc8952e, horn = 1 } = {},
) {
  const cut = [
    [0, 1],
    [0.4, 0.47],
    [0.42, 0.4],
    [0.7, 0.17],
    [0.72, 0.11],
    [1.08, -0.06],
  ];
  for (let s = 0; s < segs; s++) {
    const l = (L / 2) * (1 - step * (segs - 1 - s)) + 0.4,
      dy = -drop * hr * s;
    const P = (x, i, sd) => V(x, y + Math.max(cut[i][1], -1) * hr + dy * (1 - cut[i][0] * 0.75), (sd * cut[i][0] * W) / 2);
    for (const sd of [1, -1]) {
      for (const [i, j] of [
        [0, 1],
        [2, 3],
        [4, 5],
      ]) {
        const e = Math.min(0.7, W * 0.028),
          A = (x, t) => P(x, i, sd).lerp(P(x, j, sd), t),
          len = P(0, i, sd).distanceTo(P(0, j, sd)),
          t1 = Math.min(0.4, e / len),
          Q = (x0, x1, t0, t2, c) => {
            b.ink(c, M.tile);
            const q = [A(x0, t2), A(x1, t2), A(x1, t0), A(x0, t0)],
              U = [
                [x0, t2 * len],
                [x1, t2 * len],
                [x1, t0 * len],
                [x0, t0 * len],
              ];
            sd > 0 ? b.quad(...q, null, U) : b.quad(q[1], q[0], q[3], q[2], null, [U[1], U[0], U[3], U[2]]);
          };
        Q(-l + e, l - e, t1, 1 - t1, field);
        Q(-l, l, 0, t1, rim);
        Q(-l, l, 1 - t1, 1, rim);
        Q(-l, -l + e, t1, 1 - t1, rim);
        Q(l - e, l, t1, 1 - t1, rim);
      }
    }
    b.ink(gable, M.gold);
    for (const g of [1, -1]) {
      const x = g * (l - 0.35);
      for (const [i, j] of [
        [0, 1],
        [2, 3],
        [4, 5],
      ]) {
        const a = P(x, i, 1),
          c = P(x, j, 1),
          d = P(x, j, -1),
          e = P(x, i, -1);
        if (i === 0) g > 0 ? b.tri(c, d, a) : b.tri(d, c, a);
        else if (i === 2) g > 0 ? b.quad(c, d, e, a) : b.quad(d, c, a, e);
        const w = Math.max(0.16, W * 0.012);
        for (const q of [1, -1]) {
          const A = P(g * l, i, q),
            B = P(g * l, j, q);
          b.rod([A.x, A.y + w, A.z], [B.x, B.y + w, B.z], w, w, 4);
        }
      }
      if (horn) {
        const t = P(g * l, 0, 1),
          h = Math.max(1.1, hr * 0.2);
        b.rod([t.x, t.y, 0], [t.x + g * h * 0.32, t.y + h * 0.55, 0], h * 0.085, h * 0.06, 4);
        b.rod([t.x + g * h * 0.32, t.y + h * 0.55, 0], [t.x + g * h * 0.18, t.y + h * 1.25, 0], h * 0.06, 0.01, 4);
      }
    }
  }
  return b;
}
export function temple(b, L, W, H, o = {}) {
  const wt = H * 0.46,
    hr = Math.min((H - wt) * 1.05, W * 0.78);
  b.ink(0xe9e4d8, M.white)
    .box(0, 0, 0, L + 3, 0.9, W + 3)
    .box(0, 0.9, 0, L * 0.8, wt - 0.4, W * 0.62);
  b.ink(0xeee9dd, M.white);
  const nx = Math.max(3, Math.round(L / 4.2)),
    nz = Math.max(2, Math.round(W / 4.5));
  for (let i = 0; i <= nx; i++) for (const s of [1, -1]) b.box(-L * 0.46 + (i / nx) * L * 0.92, 0.9, s * W * 0.44, 0.7, wt, 0.7);
  for (let i = 1; i < nz; i++) for (const s of [1, -1]) b.box(s * L * 0.46, 0.9, -W * 0.44 + (i / nz) * W * 0.88, 0.7, wt, 0.7);
  b.ink(0x5a1712, M.plain);
  const m = Math.max(2, Math.round((L * 0.8) / 5));
  for (let i = 0; i < m; i++)
    for (const s of [1, -1]) {
      const x = -L * 0.4 + ((i + 0.5) / m) * L * 0.8;
      b.ink(0x6a1a12).box(x, 2.1, s * W * 0.312, 1.1, wt * 0.45, 0.1);
      b.ink(0xc8952e, M.gold).box(x, 2.1 + wt * 0.45, s * W * 0.314, 1.5, 0.7, 0.14, 0.4);
    }
  for (const s of [1, -1]) b.ink(0x6a1a12).box(s * L * 0.402, 1.2, 0, 0.1, wt * 0.62, 1.8);
  return thaiRoof(b, L, W, wt + 0.5, hr, o);
}
export function chedi(b, r, h, { c = 0xd9a02f, m = M.gold, sec = null, base = 0xeae5d8 } = {}) {
  b.ink(base, M.white).loft(
    [
      [r * 1.12, 0],
      [r * 1.12, h * 0.035],
      [r, h * 0.035],
      [r, h * 0.08],
    ],
    sec || redent(2),
  );
  b.ink(c, m).loft(
    [
      [r * 0.92, h * 0.08],
      [r * 0.9, h * 0.115],
      [r * 0.8, h * 0.12],
      [r * 0.82, h * 0.145],
      [r * 0.72, h * 0.155],
      [r * 0.74, h * 0.18],
      [r * 0.64, h * 0.19],
    ],
    28,
  );
  const bell = [];
  for (let i = 0; i <= 9; i++) {
    const t = i / 9;
    bell.push([
      r * (0.62 - 0.34 * Math.pow(t, 1.5) - 0.0 * t) + (t > 0.8 ? (-r * 0.1 * (t - 0.8)) / 0.2 : 0),
      h * (0.19 + 0.22 * t),
    ]);
  }
  b.loft(bell, 28);
  b.loft(
    [
      [r * 0.24, h * 0.41],
      [r * 0.24, h * 0.45],
    ],
    square,
  );
  const sp = [[r * 0.17, h * 0.45]];
  for (let i = 0; i < 12; i++) {
    const t = i / 12,
      q = r * 0.19 * (1 - t * 0.86);
    sp.push([q, h * (0.47 + 0.27 * t)], [q * 0.86, h * (0.47 + 0.27 * (t + 0.055))]);
  }
  sp.push([r * 0.03, h * 0.75], [r * 0.045, h * 0.8], [0.02, h]);
  return b.loft(sp, 16);
}
export function prang(b, r, h, { c = 0xd8d2c2, m = M.mosaic, sec = redent(3, 0.1), tiers = 7 } = {}) {
  const P = [
    [r, 0],
    [r, h * 0.05],
    [r * 0.9, h * 0.055],
    [r * 0.9, h * 0.11],
    [r * 0.8, h * 0.115],
    [r * 0.82, h * 0.17],
    [r * 0.7, h * 0.18],
    [r * 0.7, h * 0.3],
    [r * 0.78, h * 0.31],
    [r * 0.74, h * 0.335],
  ];
  b.ink(c, m).loft(P, sec);
  const Q = [];
  for (let i = 0; i <= tiers; i++) {
    const t = i / tiers,
      w = r * 0.6 * Math.pow(Math.max(0, 1 - Math.pow(t, 2.3)), 0.55) + r * 0.05;
    Q.push([w, h * (0.335 + 0.52 * t)]);
    if (i < tiers) Q.push([w * 0.9, h * (0.335 + 0.52 * (t + 0.55 / tiers))]);
  }
  b.loft(Q, sec);
  b.ink(0xd9a02f, M.gold).loft(
    [
      [r * 0.07, h * 0.85],
      [r * 0.03, h * 0.9],
      [r * 0.045, h * 0.915],
      [0.02, h],
    ],
    8,
  );
  for (const a of [0, 1, 2, 3]) {
    const x = Math.cos((a * Math.PI) / 2),
      z = Math.sin((a * Math.PI) / 2);
    b.rod([0, h * 0.885, 0], [x * r * 0.11, h * 0.93, z * r * 0.11], 0.1 + r * 0.006, 0.03, 4);
    b.rod([x * r * 0.11, h * 0.93, z * r * 0.11], [x * r * 0.08, h * 0.97, z * r * 0.08], 0.1, 0.02, 4);
  }
  return b;
}
// tapering tiered spire over a crossing (mondop / prasat)
export function spire(b, r, y, h, n = 6, c = 0xc9932b, m = M.gold) {
  b.ink(c, m);
  const P = [];
  for (let i = 0; i < n; i++) {
    const t = i / n,
      q = r * Math.pow(1 - t, 1.35) + r * 0.1;
    P.push([q, h * 0.6 * t], [q * 0.93, h * 0.6 * (t + 0.35 / n)], [q * 0.8, h * 0.6 * (t + 0.8 / n)]);
  }
  P.push([r * 0.11, h * 0.6], [r * 0.13, h * 0.64], [r * 0.05, h * 0.72], [r * 0.06, h * 0.75], [0.03, h]);
  return b.loft(P, redent(2, 0.12), 0, y, 0);
}

// two more solids the landmarks use
Build.prototype.V = THREE.Vector3;
Build.prototype.P = (x, y, z) => new THREE.Vector3(x, y, z);
// quad in the x-y plane given thickness (half widths) at its first and second pair of corners
Build.prototype.slab = function (q, z0, z1) {
  const [a, c, d, e] = q,
    P = (v, z) => this.P(v[0], v[1], z);
  this.quad(P(a, z0), P(c, z0), P(d, z1), P(e, z1));
  this.quad(P(c, -z0), P(a, -z0), P(e, -z1), P(d, -z1));
  this.quad(P(c, z0), P(c, -z0), P(d, -z1), P(d, z1));
  this.quad(P(a, -z0), P(a, z0), P(e, z1), P(e, -z1));
  this.quad(P(e, z1), P(d, z1), P(d, -z1), P(e, -z1));
  return this;
};
