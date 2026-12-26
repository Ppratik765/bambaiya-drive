// What bridges are made of: paths along the road centre lines, sections swept along them, tapering towers, railings, lamps and carriageways.
// Across a deck, u runs to the right of the way the path goes and h up from the road surface.
import { LINES } from './lines.js';
import { arched } from './clear.js';
import { S, sub, unit, cross, dist, stamp } from './mason.js';
export class Path {
  constructor(P) {
    this.P = P;
    this.s = [0];
    for (let i = 1; i < P.length; i++) this.s.push(this.s[i - 1] + Math.hypot(P[i][0] - P[i - 1][0], P[i][1] - P[i - 1][1]));
    this.len = this.s[P.length - 1];
  }
  // place at s metres: east, north, height, unit direction, and k: where between the two points it lies
  at(s) {
    const { P, s: D } = this;
    let i = 1;
    while (i < P.length - 1 && D[i] < s) i++;
    const a = P[i - 1],
      b = P[i],
      l = D[i] - D[i - 1] || 1,
      k = (s - D[i - 1]) / l,
      e = (q) => {
        // direction at a corner: halfway between its two sides
        const c = P[Math.max(0, q - 1)],
          d = P[Math.min(P.length - 1, q + 1)],
          m = P[q],
          u = Math.hypot(m[0] - c[0], m[1] - c[1]) || 1e9,
          v = Math.hypot(d[0] - m[0], d[1] - m[1]) || 1e9,
          x = (m[0] - c[0]) / u + (d[0] - m[0]) / v,
          y = (m[1] - c[1]) / u + (d[1] - m[1]) / v,
          n = Math.hypot(x, y) || 1;
        return [x / n, y / n];
      },
      p = e(i - 1),
      q = e(i),
      t = Math.max(0, Math.min(1, k)),
      x = p[0] + (q[0] - p[0]) * t,
      y = p[1] + (q[1] - p[1]) * t,
      n = Math.hypot(x, y);
    return {
      x: a[0] + (b[0] - a[0]) * k,
      y: a[1] + (b[1] - a[1]) * k,
      h: a[2] + (b[2] - a[2]) * k,
      t: [x / n, y / n],
      ang: Math.atan2(y, x),
    };
  }
  // distance along the path of the point nearest to (x, y), and how far to the right of the path it lies
  near(x, y) {
    let best = [1e9, 0, 0];
    for (let i = 1; i < this.P.length; i++) {
      const [ax, ay] = this.P[i - 1],
        [bx, by] = this.P[i],
        l = this.s[i] - this.s[i - 1] || 1,
        dx = (bx - ax) / l,
        dy = (by - ay) / l,
        t = Math.max(0, Math.min(l, (x - ax) * dx + (y - ay) * dy)),
        d = Math.hypot(ax + dx * t - x, ay + dy * t - y);
      if (d < best[0]) best = [d, this.s[i - 1] + t, (x - ax) * dy - (y - ay) * dx];
    }
    return { d: best[0], s: best[1], u: best[2] };
  }
  back() {
    return new Path([...this.P].reverse());
  }
}
export const lines = (name, test = () => true) =>
  LINES[name].filter(test).map((L) => {
    const P = [];
    let a = [0, 0, 0];
    for (let i = 0; i < L.p.length; i += 3) P.push((a = a.map((v, k) => v + L.p[i + k])).map((v) => v / 10));
    return Object.assign(new Path(P.map(([x, y, h]) => [x, y, arched(x, y, h, L.c)])), { w: L.w, c: L.c, f: L.f });
  });
// the line halfway between two roads, in the direction of the first; .half(s): half the distance between them, .step(s): half their difference in height
export function between(A, B, step = 8) {
  const P = [],
    H = [],
    J = [];
  for (let s = 0; s <= A.len + 1e-3; s = s < A.len && s + step > A.len ? A.len : s + step) {
    const p = A.at(s),
      n = B.near(p.x, p.y);
    if (n.s <= 0.01 || n.s >= B.len - 0.01) continue;
    const q = B.at(n.s);
    P.push([(p.x + q.x) / 2, (p.y + q.y) / 2, (p.h + q.h) / 2]);
    H.push(n.d / 2);
    J.push(Math.abs(p.h - q.h) / 2);
  }
  const M = new Path(P);
  const read = (V) => (s) => {
    let i = 1;
    while (i < P.length - 1 && M.s[i] < s) i++;
    const k = Math.max(0, Math.min(1, (s - M.s[i - 1]) / (M.s[i] - M.s[i - 1] || 1)));
    return V[i - 1] + (V[i] - V[i - 1]) * k;
  };
  M.half = read(H);
  M.step = read(J); // how far the lower road lies below the middle
  return M;
}
// stations between s0 and s1: every step metres, or only where the path bends
export function stations(path, s0, s1, step) {
  const out = [s0],
    inner = path.s.filter((s) => s > s0 + 0.5 && s < s1 - 0.5),
    keep = path.half ? [] : inner; // a middle line has its points close together already
  if (!step) return [...out, ...inner, s1];
  for (const s of [...keep, s1]) {
    const a = out[out.length - 1],
      n = Math.max(1, Math.round((s - a) / step));
    for (let i = 1; i <= n; i++) out.push(a + ((s - a) * i) / n);
  }
  return out;
}
// the same for a model seen from afar: bends closer together than 30 m count as one
export function coarse(path, s0, s1) {
  const out = [s0];
  for (const s of stations(path, s0, s1, path.half ? 30 : 60)) if (s - out[out.length - 1] > 30 && s1 - s > 15) out.push(s);
  return [...out, s1];
}
// Runs a section [[u, h], ...] along a path: the top from left to right, then down the right side, back along the bottom, up the left side.
// sec may be a function of s. o: step; closed (join the last point to the first); caps; ink: function (segment, s) called before each strip; v0
export function sweep(b, path, s0, s1, sec, o = {}) {
  const f = typeof sec === 'function' ? sec : () => sec,
    St = o.at || (b.fine === false ? coarse(path, s0, s1) : stations(path, s0, s1, o.step)),
    rows = St.map((s) => {
      const p = path.at(s);
      return { s, q: f(s).map(([u, h]) => [p.x + p.t[1] * u, p.h + h, -(p.y - p.t[0] * u)]), p };
    }),
    n = rows[0].q.length,
    m = o.closed ? n : n - 1;
  b.push().at(0, 0, 0);
  for (let k = 0; k < m; k++) {
    if (o.ink) o.ink(k);
    const j = (k + 1) % n;
    if (rows.every((r) => dist(r.q[k], r.q[j]) < 1e-4)) continue;
    const N = rows.map((r) => {
      const { t } = r.p,
        e = sub(r.q[j], r.q[k]),
        a = cross([t[0], 0, -t[1]], e);
      return unit(a.map((v) => -v));
    });
    let v = 0;
    const base = b.nv,
      l0 = dist(rows[0].q[k], rows[0].q[j]);
    v = o.v0 ?? 0;
    rows.forEach((r, i) => {
      b.v(...r.q[k], ...N[i], r.s, v);
      b.v(...r.q[j], ...N[i], r.s, v + l0);
    });
    for (let i = 0; i + 1 < rows.length; i++) {
      const a = base + i * 2;
      b.t(a, a + 1, a + 2);
      b.t(a + 1, a + 3, a + 2);
    }
  }
  if (o.caps)
    for (const [r, s] of [
      [rows[0], 1],
      [rows[rows.length - 1], -1],
    ]) {
      const c = r.q.reduce((a, q) => a.map((v, i) => v + q[i] / n), [0, 0, 0]);
      for (let k = 0; k < n; k++) {
        const q = r.q[(k + 1) % n];
        s > 0 ? b.tri(c, q, r.q[k]) : b.tri(c, r.q[k], q);
      }
    }
  b.pop();
  return b;
}
// calls f(s, i) with the frame standing on the path every so many metres: x along it, z to the right, y up from the road
export function along(b, path, s0, s1, every, f, o = {}) {
  const n = Math.max(1, Math.round((s1 - s0) / every));
  for (let i = 0; i <= n - (o.inner ? 1 : 0); i++) {
    const s = s0 + ((s1 - s0) * (i + (o.inner ? 0.5 : 0))) / n,
      p = path.at(s);
    b.push().at(p.x, p.y, p.ang, p.h);
    f(s, i);
    b.pop();
  }
  return b;
}
export function spot(b, path, s, f) {
  const p = path.at(s);
  b.push().at(p.x, p.y, p.ang, p.h);
  f(p);
  b.pop();
  return b;
}
// the asphalt of one road, with the same lanes that the traffic keeps to
export function carriageway(b, L, s0 = 0, s1 = L.len, up = 0.02) {
  if (b.fine) return;
  const R = b.road,
    base = R.p.length / 3,
    St = stations(L, s0, s1);
  St.forEach((s) => {
    const p = L.at(s);
    for (const u of [-L.w / 2 + 0.02, L.w / 2 - 0.02]) {
      R.p.push(p.x + p.t[1] * u, p.h + up, -(p.y - p.t[0] * u));
      R.n.push(0, 1, 0);
      R.a.push(-u, s, L.w, L.c + L.f * 64);
    }
  });
  for (let i = 0; i + 1 < St.length; i++) {
    const a = base + i * 2;
    R.i.push(a, a + 1, a + 2, a + 1, a + 3, a + 2);
  }
}
// ---- towers ----
// outline with rounded or cut corners, l along x and w along z; n points to a corner
export const slab = (l, w, r = 0.4, n = 1, x = 0, z = 0) => {
  const P = [];
  for (const [i, j, a] of [
    [1, 1, 0],
    [-1, 1, 1],
    [-1, -1, 2],
    [1, -1, 3],
  ])
    for (let k = 0; k <= n; k++) {
      const t = ((a + k / n) * Math.PI) / 2;
      P.push([x + i * (l / 2 - r) + Math.cos(t) * r, z + j * (w / 2 - r) + Math.sin(t) * r]);
    }
  return P;
};
// Skin over outlines at rising heights: levels [{ y, P: [[x, z], ...] }], every P with the same number of corners. Corners flatter than o.soft degrees are rounded.
export function skin(b, levels, o = {}) {
  const L = levels.map((l) => {
      let a = 0;
      l.P.forEach((p, i) => {
        const q = l.P[(i + 1) % l.P.length];
        a += p[0] * q[1] - q[0] * p[1];
      });
      return { y: l.y, P: a > 0 ? [...l.P].reverse() : l.P };
    }),
    n = L[0].P.length,
    at = (k, i) => {
      const p = L[k].P[(i + n) % n];
      return [p[0], L[k].y, p[1]];
    },
    F = [],
    cs = Math.cos(((o.soft ?? 40) * Math.PI) / 180),
    cv = Math.cos(((o.softUp ?? 40) * Math.PI) / 180);
  for (let k = 0; k + 1 < L.length; k++)
    F.push(
      Array.from({ length: n }, (_, i) => {
        const A = at(k, i),
          B = at(k, i + 1),
          C = at(k + 1, i + 1),
          D = at(k + 1, i),
          q = cross(sub(C, A), sub(D, B));
        return Math.hypot(...q) < 1e-9 ? [0, 0, 0] : unit(q);
      }),
    );
  const dot = (a, c) => a[0] * c[0] + a[1] * c[1] + a[2] * c[2],
    N = (k, i, dk, di) => {
      // normal of face (k, i) at its corner towards dk (up or down) and di (left or right)
      const f = F[k][i],
        s = [...f],
        put = (g, c) => g && dot(f, g) > c && s.forEach((_, j) => (s[j] += g[j]));
      put(F[k][(i + di + n) % n], cs);
      put(F[k + dk]?.[i], cv);
      put(F[k + dk]?.[(i + di + n) % n], Math.max(cs, cv));
      return s;
    };
  for (let i = 0; i < n; i++) {
    let v = o.v0 ?? L[0].y;
    for (let k = 0; k + 1 < L.length; k++) {
      const A = at(k, i),
        B = at(k, i + 1),
        C = at(k + 1, i + 1),
        D = at(k + 1, i),
        l = Math.max(dist(A, B), dist(C, D)),
        h = o.along ? dist(A, D) : D[1] - A[1];
      if (l < 1e-5 || Math.hypot(...F[k][i]) < 0.5) {
        v += h;
        continue;
      }
      b.quad(
        A,
        B,
        C,
        D,
        [
          [0, v],
          [l, v],
          [l, v + h],
          [0, v + h],
        ],
        [N(k, i, -1, -1), N(k, i, -1, 1), N(k, i, 1, 1), N(k, i, 1, -1)],
      );
      v += h;
    }
  }
  const lid = (l, up) => {
    const c = l.P.reduce((s, p) => [s[0] + p[0] / n, s[1] + p[1] / n], [0, 0]);
    for (let i = 0; i < n; i++) {
      const p = l.P[i],
        q = l.P[(i + 1) % n],
        t = [
          [c[0], l.y, c[1]],
          [p[0], l.y, p[1]],
          [q[0], l.y, q[1]],
        ];
      up
        ? b.tri(...t, [
            [0, 0],
            [p[0] - c[0], c[1] - p[1]],
            [q[0] - c[0], c[1] - q[1]],
          ])
        : b.tri(t[0], t[2], t[1]);
    }
  };
  if (o.top) lid(L[L.length - 1], true);
  if (o.bottom) lid(L[0], false);
  return b;
}
// ---- railings, kerbs, lamps ----
// upright bars between rails, standing at u and height h0 to h1, seen through
export function railing(b, path, s0, s1, u, h0, h1, colour, o = {}) {
  b.ink(colour, S[o.mat || 'rail']);
  sweep(
    b,
    path,
    s0,
    s1,
    [
      [u, h1],
      [u, h0],
    ],
    { step: o.step },
  );
  b.ink(colour, S.steel);
  sweep(
    b,
    path,
    s0,
    s1,
    [
      [u - 0.05, h1 - 0.05],
      [u - 0.05, h1 + 0.03],
      [u + 0.05, h1 + 0.03],
      [u + 0.05, h1 - 0.05],
    ],
    { closed: true, step: o.step },
  );
}
export const parapet = (b, path, s0, s1, u, w, h, o = {}) =>
  sweep(
    b,
    path,
    s0,
    s1,
    [
      [u - w / 2, 0],
      [u - w * 0.3, h],
      [u + w * 0.3, h],
      [u + w / 2, 0],
    ],
    { step: o.step },
  );
// Lampposts, made once each. White parts take the colour given to put().
let posts;
export const lamps = () =>
  (posts ??= {
    // a tall mast with one or two arms and flat lanterns
    single: stamp((b) => mast(b, [1])),
    double: stamp((b) => mast(b, [1, -1])),
    lotus: stamp(lotus),
    bowl: stamp((b) => {
      // cast post with a round lantern
      b.ink(0xffffff, S.steel);
      b.loft(
        [
          [0.24, 0],
          [0.24, 0.35],
          [0.15, 0.55],
          [0.09, 0.8],
          [0.065, 3.6],
          [0.12, 3.75],
          [0.06, 3.9],
        ],
        10,
      );
      b.ink(0xfff2dc, S.lamp).shine([1, 0.72, 0.4].map((v) => v * 3.4));
      b.loft(
        [
          [0.1, 3.9],
          [0.27, 4.1],
          [0.27, 4.3],
          [0.12, 4.5],
        ],
        10,
      );
      b.ink(0xffffff, S.steel).shine(null);
      b.loft(
        [
          [0.2, 4.45],
          [0.06, 4.62],
          [0.02, 4.85],
        ],
        8,
      );
    }),
  });
function mast(b, arms) {
  b.ink(0xffffff, S.steel);
  b.loft(
    [
      [0.2, 0],
      [0.2, 0.5],
      [0.13, 0.55],
      [0.07, 8.2],
    ],
    8,
  );
  for (const s of arms) {
    b.tube(
      [
        [0, 7.6, 0],
        [0, 8.5, s * 0.35],
        [0, 8.95, s * 1.1],
        [0, 9.05, s * 1.9],
      ],
      (t) => 0.06 - 0.02 * t,
      6,
    );
    b.ink(0xffffff, S.steel).box(0, 9.0, s * 2.15, 0.34, 0.12, 0.85, 0.8, '');
    b.ink(0xfff4e4, S.lamp).shine([1, 0.78, 0.5].map((v) => v * 6));
    b.box(0, 8.96, s * 2.15, 0.28, 0.05, 0.7, 1, '');
    b.shine(null).ink(0xffffff, S.steel);
  }
}
// a golden post that opens into a lotus bud
function lotus(b) {
  b.ink(0xffffff, S.gold);
  b.loft(
    [
      [0.34, 0],
      [0.34, 0.3],
      [0.22, 0.42],
      [0.2, 0.9],
      [0.13, 1.1],
      [0.085, 5.2],
      [0.2, 5.35],
      [0.1, 5.5],
    ],
    10,
  );
  b.ink(0xfff0d0, S.lamp).shine([1, 0.7, 0.36].map((v) => v * 4.2));
  b.loft(
    [
      [0.1, 5.5],
      [0.3, 5.8],
      [0.34, 6.1],
      [0.2, 6.6],
      [0.03, 7.05],
    ],
    10,
  );
  b.ink(0xffffff, S.gold).shine([0.9, 0.6, 0.25]);
  for (let i = 0; i < 8; i++) {
    const a = (i / 8) * Math.PI * 2,
      c = Math.cos(a),
      s = Math.sin(a),
      p = (r, y, w) => [
        [c * r - s * w, y, s * r + c * w],
        [c * r + s * w, y, s * r - c * w],
      ];
    const [q0, q1] = p(0.14, 5.45, 0.05),
      [m0, m1] = p(0.4, 5.85, 0.15),
      [t0] = p(0.52, 6.35, 0);
    b.quad(q0, m0, m1, q1).tri(m0, t0, m1);
  }
  b.shine(null);
}
// a shield pier under a deck: shaft with a head that widens to carry the girders; stands in the frame at the road surface, ground y0 below
export function pier(b, o) {
  const { l = 2, w = 5, head = w * 1.6, top = -2, foot = -16, flare = 3.2, n = b.fine ? 3 : 1, r = 0.5, cap = 0 } = o,
    S_ = (y, L, Wd) => ({ y, P: slab(L, Wd, Math.min(r, L / 2 - 0.02), n) });
  if (!b.fine) return b.box(0, foot, 0, l, top - foot, w, 1, 'bt');
  const L = [S_(foot, l, w)];
  for (let i = 0; i <= 5; i++) {
    const t = i / 5;
    L.push(S_(top - flare * (1 - t), l * (1 + 0.12 * t), w + (head - w) * t * t));
  }
  if (cap) L.push(S_(top + cap, l * 1.12, head));
  skin(b, L, { top: true, soft: 50, softUp: 50 });
  const h0 = foot + 1.2,
    h1 = top - flare - 0.8;
  if (h1 - h0 < 9) return;
  // tall ones: two sunk grooves up each broad face, a faint ring at every pour, a low plinth
  b.shade(0.5);
  for (const x of [-1, 1])
    for (const z of [-0.2, 0.2]) {
      const X = x * (l / 2 + 0.012),
        q = [
          [X, h0, z * w - 0.16],
          [X, h0, z * w + 0.16],
          [X, h1, z * w + 0.16],
          [X, h1, z * w - 0.16],
        ];
      b.quad(...(x > 0 ? q.reverse() : q));
    }
  b.shade(0.78);
  for (let y = h0 + 5; y < h1; y += 5.6)
    skin(b, [S_(y - 0.05, l + 0.03, w + 0.03), S_(y + 0.05, l + 0.03, w + 0.03)], { soft: 50 });
  b.shade(1);
  skin(b, [S_(foot, l + 1.4, w + 1.4), S_(foot + 0.7, l + 1.4, w + 1.4), S_(foot + 0.95, l + 0.6, w + 0.6)], {
    top: true,
    soft: 30,
  });
}
// pile cap standing in the water
export function footing(b, l, w, y0, y1, o = {}) {
  const n = b.fine ? 5 : 2;
  skin(
    b,
    [
      { y: y0, P: slab(l, w, Math.min(l, w) * (o.round ?? 0.45), n) },
      { y: y1, P: slab(l, w, Math.min(l, w) * (o.round ?? 0.45), n) },
    ],
    { top: true, soft: 60 },
  );
}
