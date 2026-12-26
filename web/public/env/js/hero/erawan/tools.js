// Shapes this block needs on top of the kit: swept bands that follow a curve, classical columns, tiled Thai roofs.
// Plan points are [east, north]; space points are [east, north, height].
import { SHOPS } from '../sign.js';
export const { cos, sin, PI, min, max, hypot, abs } = Math;
export const RAD = PI / 180;
export const mix = (a, b, t) => a + (b - a) * t;
export const clamp = (x, a = 0, b = 1) => max(a, min(b, x));
export const smooth = (a, b, x) => {
  const t = clamp((x - a) / (b - a));
  return t * t * (3 - 2 * t);
};
// a local grid: at(u, v) with u along angle a and v to its left
export function frame(x, y, a) {
  const c = cos(a),
    s = sin(a),
    at = (u, v) => [x + u * c - v * s, y + u * s + v * c];
  at.a = a;
  at.rect = (u0, v0, u1, v1) => [at(u0, v0), at(u1, v0), at(u1, v1), at(u0, v1)];
  at.poly = (P) => P.map(([u, v]) => at(u, v));
  return at;
}
// Chaikin's corner cutting: n rounds turn a polygon into a smooth ring
export function chaikin(P, n = 2) {
  for (; n > 0; n--)
    P = P.flatMap((p, i) => {
      const q = P[(i + 1) % P.length];
      return [
        [p[0] * 0.75 + q[0] * 0.25, p[1] * 0.75 + q[1] * 0.25],
        [p[0] * 0.25 + q[0] * 0.75, p[1] * 0.25 + q[1] * 0.75],
      ];
    });
  return P;
}
// n points at equal distances round a closed outline
export function resample(P, n) {
  const L = [0];
  for (let i = 0; i < P.length; i++) {
    const a = P[i],
      b = P[(i + 1) % P.length];
    L.push(L[i] + hypot(b[0] - a[0], b[1] - a[1]));
  }
  const o = [];
  for (let k = 0, i = 0; k < n; k++) {
    const d = (k / n) * L[P.length];
    while (L[i + 1] < d) i++;
    const t = (d - L[i]) / (L[i + 1] - L[i] || 1),
      a = P[i],
      b = P[(i + 1) % P.length];
    o.push([mix(a[0], b[0], t), mix(a[1], b[1], t)]);
  }
  return o;
}
// outward normals at the points of a counter-clockwise ring
export const normals = (P, closed = true) =>
  P.map((p, i) => {
    const n = P.length,
      a = P[closed ? (i + n - 1) % n : max(0, i - 1)],
      b = P[closed ? (i + 1) % n : min(n - 1, i + 1)],
      x = b[1] - a[1],
      y = a[0] - b[0],
      l = hypot(x, y) || 1;
    return [x / l, y / l];
  });
const put = (b, p, n, u, w, f = 1) => {
  b.p.push(p[0], p[2], -p[1]);
  b.n.push(n[0], n[2], -n[1]);
  b.c.push(b.col[0] * f, b.col[1] * f, b.col[2] * f);
  b.m.push(b.mat);
  b.u.push(u, w);
};
const cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
const unit = (a) => {
  const l = hypot(a[0], a[1], a[2]) || 1;
  return [a[0] / l, a[1] / l, a[2] / l];
};
// a surface through rows of space points, each row running along the band; smooth along it unless it turns sharply, crisp between rows.
// Rows from the inner lower edge round the outside to the inner upper edge give a solid-looking band.
// fade(i): share of the colour at point i of the band, for light that dies away along it
export function sweep(b, rows, { closed = false, fade } = {}) {
  const n = rows[0].length,
    m = closed ? n : n - 1;
  for (let j = 0; j + 1 < rows.length; j++) {
    const R = rows[j],
      S = rows[j + 1],
      N = [];
    for (let i = 0; i < m; i++) {
      const k = (i + 1) % n,
        t = [R[k][0] + S[k][0] - R[i][0] - S[i][0], R[k][1] + S[k][1] - R[i][1] - S[i][1], R[k][2] + S[k][2] - R[i][2] - S[i][2]],
        v = [S[i][0] + S[k][0] - R[i][0] - R[k][0], S[i][1] + S[k][1] - R[i][1] - R[k][1], S[i][2] + S[k][2] - R[i][2] - R[k][2]];
      N.push(unit(cross(t, v)));
    }
    let d = 0;
    for (let i = 0; i < m; i++) {
      const k = (i + 1) % n,
        me = N[i],
        side = (o) => {
          const q = closed ? N[(o + m) % m] : N[o];
          return q && q[0] * me[0] + q[1] * me[1] + q[2] * me[2] > 0.8 ? unit([q[0] + me[0], q[1] + me[1], q[2] + me[2]]) : me;
        },
        p = side(i - 1),
        q = side(i + 1),
        l = hypot(R[k][0] - R[i][0], R[k][1] - R[i][1]),
        flat = abs(me[2]) > 0.8,
        u = (z, w, q) => (flat ? [-9e3, 0] : [z, w[2] - rows[0][q][2]]), // metres along, metres above the first row
        [A, B, C, D] = [R[i], R[k], S[k], S[i]],
        g = fade ? fade(i) : 1,
        h = fade ? fade(k) : 1;
      put(b, A, p, ...u(d, A, i), g);
      put(b, B, q, ...u(d + l, B, k), h);
      put(b, C, q, ...u(d + l, C, k), h);
      put(b, A, p, ...u(d, A, i), g);
      put(b, C, q, ...u(d + l, C, k), h);
      put(b, D, p, ...u(d, D, i), g);
      d += l;
    }
  }
  return b;
}
// a moulding or slab edge along plan points: prof = [[out, height], ...] from bottom to top
export function moulding(b, P, y, prof, { closed = false } = {}) {
  const n = P.length,
    M = P.map((p, i) => {
      // mitred corner direction
      const a = closed || i > 0 ? P[(i + n - 1) % n] : null,
        c = closed || i < n - 1 ? P[(i + 1) % n] : null,
        e = (q, r) => {
          const l = hypot(r[0] - q[0], r[1] - q[1]) || 1;
          return [(r[1] - q[1]) / l, (q[0] - r[0]) / l];
        },
        f = a && e(a, p),
        g = c && e(p, c);
      if (!f) return g;
      if (!g) return f;
      const x = f[0] + g[0],
        z = f[1] + g[1],
        k = min(2 / (x * x + z * z || 1), 1.6);
      return [x * k, z * k];
    });
  return sweep(
    b,
    prof.map(([o, h]) => P.map((p, i) => [p[0] + M[i][0] * o, p[1] + M[i][1] * o, y + h])),
    { closed },
  );
}
// quad from four space points with pattern coordinates in metres
export function panel(b, A, B, C, D) {
  const w = hypot(B[0] - A[0], B[1] - A[1], B[2] - A[2]),
    h = hypot(D[0] - A[0], D[1] - A[1], D[2] - A[2]),
    n = unit(cross([B[0] - A[0], B[1] - A[1], B[2] - A[2]], [C[0] - A[0], C[1] - A[1], C[2] - A[2]]));
  put(b, A, n, 0, 0);
  put(b, B, n, w, 0);
  put(b, C, n, w, h);
  put(b, A, n, 0, 0);
  put(b, C, n, w, h);
  put(b, D, n, 0, h);
  return b;
}
export function tri(b, A, B, C) {
  const n = unit(cross([B[0] - A[0], B[1] - A[1], B[2] - A[2]], [C[0] - A[0], C[1] - A[1], C[2] - A[2]]));
  put(b, A, n, 0, 0);
  put(b, B, n, 1, 0);
  put(b, C, n, 1, 1);
  return b;
}
const line = (b, A, B, r) => b.at(0, 0, 0, 0).rod([A[0], A[2], -A[1]], [B[0], B[2], -B[1]], r, r, 4);
// Tiled roof over a straight wing. p, q: ends of the ridge in plan; W: width over the eaves; y: height of the eaves; rise.
// The slope is steep above and flatter below, as Thai roofs are. hip: [start, end] ends that slope down too. ridge: colour of the mortar lines
export function tiled(
  b,
  H,
  p,
  q,
  W,
  y,
  rise,
  { tile = 0x5c4a42, ridge = 0xd9cfbf, gable = 0xe6ddca, hip = [0, 0], over = 1.1, r = 0.24 } = {},
) {
  const l = hypot(q[0] - p[0], q[1] - p[1]),
    a = Math.atan2(q[1] - p[1], q[0] - p[0]),
    at = frame(p[0], p[1], a),
    h = W / 2,
    S = (u, v, z) => [...at(u, v), y + z],
    k = [0.56, 0.36], // the knee: share of the half width, share of the rise
    u0 = hip[0] ? hip[0] : -over,
    u1 = hip[1] ? l - hip[1] : l + over;
  for (const s of [1, -1]) {
    const e0 = hip[0] ? -over : u0,
      e1 = hip[1] ? l + over : u1,
      m0 = mix(u0, e0, k[0]),
      m1 = mix(u1, e1, k[0]),
      A = S(u0, 0, rise),
      B = S(u1, 0, rise),
      C = S(m1, s * h * k[0], rise * k[1]),
      D = S(m0, s * h * k[0], rise * k[1]),
      E = S(e1, s * h, 0),
      F = S(e0, s * h, 0);
    b.ink(tile, H.tile);
    s > 0 ? panel(b, C, D, A, B) : panel(b, D, C, B, A);
    s > 0 ? panel(b, E, F, D, C) : panel(b, F, E, C, D);
    b.ink(0x8a7a68, H.plain);
    panel(b, F, E, [E[0], E[1], E[2] - 0.35], [F[0], F[1], F[2] - 0.35]);
    b.ink(ridge, H.white);
    for (const [G, K] of [[A, D], [D, F], [B, C], [C, E]]) line(b, G, K, r); // prettier-ignore
    if (s > 0) line(b, A, B, r * 1.25);
  }
  for (const [i, u, e] of [
    [0, u0, -over],
    [1, u1, l + over],
  ]) {
    const top = S(u, 0, rise),
      m = mix(u, e, k[0]);
    if (hip[i]) {
      b.ink(tile, H.tile);
      const D = S(m, h * k[0], rise * k[1]),
        C = S(m, -h * k[0], rise * k[1]);
      tri(b, C, D, top);
      panel(b, S(e, -h, 0), S(e, h, 0), D, C);
    } else {
      const w = i ? u - over * 0.55 : u + over * 0.55;
      b.ink(gable, H.white);
      tri(b, S(w, -h * k[0], rise * k[1]), S(w, h * k[0], rise * k[1]), S(w, 0, rise));
      panel(b, S(w, -h * 0.94, 0), S(w, h * 0.94, 0), S(w, h * k[0], rise * k[1]), S(w, -h * k[0], rise * k[1]));
      b.ink(ridge, H.white); // finial
      line(b, top, [top[0], top[1], top[2] + rise * 0.3], r * 0.7);
    }
  }
  return b;
}
// giant classical column: base, tapering shaft, scrolled capital. h: whole height, r: radius at the foot
export function column(b, H, h, r, { ink = 0xefece2, ionic = true, seg = 18, mat = H.washed } = {}) {
  const s = r / 0.9,
    top = h - 1.5 * s;
  b.ink(ink, mat)
    .box(0, 0, 0, r * 2.9, 0.5 * s, r * 2.9)
    .loft([[r * 1.32, 0.5 * s], [r * 1.38, 0.75 * s], [r * 1.2, 0.98 * s], [r * 1.24, 1.15 * s], [r, 1.35 * s], [r * 0.985, top * 0.4], [r * 0.84, top], [r * 0.98, top + 0.12 * s], [r * 0.86, top + 0.25 * s]], seg); // prettier-ignore
  if (ionic) {
    b.box(0, top + 0.62 * s, 0, r * 2.5, 0.3 * s, r * 2.1).box(0, top + 0.92 * s, 0, r * 2.75, 0.58 * s, r * 2.4);
    for (const x of [-1, 1]) b.rod([x * r * 1.18, top + 0.34 * s, -r * 1.05], [x * r * 1.18, top + 0.34 * s, r * 1.05], 0.46 * s, 0.46 * s, 10);
  } else b.loft([[r * 0.9, top + 0.2 * s], [r * 1.35, top + 0.8 * s]], seg).box(0, top + 0.8 * s, 0, r * 2.8, 0.7 * s, r * 2.8); // prettier-ignore
  return b;
}
// what small shops add to the painted street storey: name boards over the first floor, boards that stand out sideways, awnings.
// h: top of the street storey
export function shopRow(k, p, q, { bay = 5, h = 5, seed = 1, off = 0.15 } = {}) {
  const l = hypot(q[0] - p[0], q[1] - p[1]),
    n = max(1, Math.round(l / bay)),
    a = Math.atan2(q[1] - p[1], q[0] - p[0]),
    w = l / n,
    r = k.U.rnd(seed * 7.3);
  for (let i = 0; i < n; i++) {
    const t = (i + 0.5) / n,
      shop = SHOPS[(r.int(0, SHOPS.length - 1) + i) % SHOPS.length];
    // the same few shapes as the automatic buildings use, so that they share their pictures
    if (r() < 0.45) k.sign({ shop, wall: [p, q], t, out: off, h: h + r.in(0.1, 0.5), w: 3.4, high: 1.6 });
    if (r() < 0.55) {
      const o = { side: true, wall: [p, q], t: t - 0.42 / n, out: off, style: 'lightbox', bright: r.in(0.6, 1.1) },
        hx = (s) => parseInt(s.slice(1), 16);
      if (r() < 0.5) k.sign({ ...o, shop, h: h + r.in(-0.4, 0.8), w: 1.5, high: 1.1 });
      else k.sign({ ...o, text: shop[1].length < 13 ? shop[1] : shop[0].split(' ')[0], upright: true, h: h - 0.5, w: 1.26, high: 4.2, bg: hx(shop[2]), color: hx(shop[3]) }); // prettier-ignore
    }
    if (r() < 0.4) k.part('awning', p[0] + (q[0] - p[0]) * t, p[1] + (q[1] - p[1]) * t, h - 0.9, { a, size: [w * 0.9, 1, r.in(1, 1.6)], color: r.pick([0x7a2320, 0x2c5a3e, 0xc9b98a, 0x2f4a6a, 0xb8b4a8, 0xa86a2a]) }); // prettier-ignore
  }
}
