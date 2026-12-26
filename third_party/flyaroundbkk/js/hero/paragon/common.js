// Shapes that several buildings of this block share. Plan points are [east, north] in metres.
const { cos, sin, atan2, hypot, max, round, PI } = Math;
export const mix = (a, b, t) => a + (b - a) * t;
export const lerp = (p, q, t) => p.map((v, i) => mix(v, q[i], t));
export const dist = (p, q) => hypot(q[0] - p[0], q[1] - p[1]);
export const angle = (p, q) => atan2(q[1] - p[1], q[0] - p[0]);
// a frame that hangs on the wall p -> q: at(u, out) is u metres along it and out metres in front
export function face(p, q) {
  const L = dist(p, q),
    a = angle(p, q),
    c = cos(a),
    s = sin(a);
  return { L, a, at: (u, out = 0) => [p[0] + c * u + s * out, p[1] + s * u - c * out] };
}
// points at equal steps along a polyline
export function walk(P, n) {
  const cum = [0];
  for (let i = 1; i < P.length; i++) cum.push(cum[i - 1] + dist(P[i - 1], P[i]));
  const L = cum[cum.length - 1];
  return Array.from({ length: n + 1 }, (_, j) => {
    const u = (L * j) / n;
    let i = 1;
    while (i < P.length - 1 && cum[i] < u) i++;
    return lerp(P[i - 1], P[i], (u - cum[i - 1]) / (cum[i] - cum[i - 1] || 1));
  });
}
// Catmull-Rom curve through plan points
export function curve(P, per = 4) {
  const o = [];
  for (let i = 0; i < P.length - 1; i++) {
    const a = P[max(0, i - 1)],
      b = P[i],
      c = P[i + 1],
      d = P[Math.min(P.length - 1, i + 2)];
    for (let j = 0; j < per; j++) {
      const t = j / per;
      o.push(
        [0, 1].map(
          (k) =>
            0.5 *
            (2 * b[k] +
              (c[k] - a[k]) * t +
              (2 * a[k] - 5 * b[k] + 4 * c[k] - d[k]) * t * t +
              (3 * b[k] - a[k] - 3 * c[k] + d[k]) * t ** 3),
        ),
      );
    }
  }
  o.push(P[P.length - 1]);
  return o;
}
// an open line moved to its right by d metres (outwards for a counter-clockwise wall), corners mitred
export function shift(P, d) {
  const n = P.length;
  return P.map((p, i) => {
    const a = P[max(0, i - 1)],
      b = P[i],
      c = P[Math.min(n - 1, i + 1)],
      u = i ? angle(a, b) : angle(b, c),
      v = i < n - 1 ? angle(b, c) : angle(a, b),
      m = atan2(sin(u) + sin(v), cos(u) + cos(v)),
      k = d / max(0.4, cos((u - v) / 2));
    return [p[0] + sin(m) * k, p[1] - cos(m) * k];
  });
}
// a band that stands out from a wall line: cornices, sills, string courses. Ink the brush first.
export function band(b, P, y0, y1, out, back = 0.05, closed = false) {
  const L = closed ? [...P, P[0]] : P,
    O = closed ? shift([P[P.length - 1], ...L, P[1]], out).slice(1, -1) : shift(L, out),
    I = closed ? shift([P[P.length - 1], ...L, P[1]], -back).slice(1, -1) : shift(L, -back),
    v = (p, y) => b.P(p[0], y, -p[1]);
  b.at(0, 0, 0, 0);
  let u = 0;
  for (let i = 1; i < L.length; i++) {
    const l = dist(L[i - 1], L[i]),
      t = [[-9e3, 0], [-9e3, 0], [-9e3, 0], [-9e3, 0]]; // prettier-ignore
    b.quad(v(O[i - 1], y0), v(O[i], y0), v(O[i], y1), v(O[i - 1], y1), null, [[u, y0], [u + l, y0], [u + l, y1], [u, y1]]); // prettier-ignore
    b.quad(v(O[i - 1], y1), v(O[i], y1), v(I[i], y1), v(I[i - 1], y1), null, t);
    b.quad(v(I[i - 1], y0), v(I[i], y0), v(O[i], y0), v(O[i - 1], y0), null, t);
    u += l;
  }
  if (!closed) {
    const e = L.length - 1;
    b.quad(v(I[0], y0), v(O[0], y0), v(O[0], y1), v(I[0], y1));
    b.quad(v(O[e], y0), v(I[e], y0), v(I[e], y1), v(O[e], y1));
  }
  return b;
}
// a box standing on the wall p -> q, given by where it starts and ends along it
export function slab(b, f, u0, u1, y0, y1, out, back = 0.1) {
  const [x, y] = f.at((u0 + u1) / 2, (out - back) / 2);
  return b.at(x, y, f.a, y0).box(0, 0, 0, u1 - u0, y1 - y0, out + back);
}
// the four walls below a sloping roof: top gives the height at every corner
export function skirt(k, P, y0, top, color = 0xc9c7bf, mat = 'white') {
  k.solid((b) => {
    b.at(0, 0, 0, 0).ink(color, k.H[mat]);
    P.forEach((p, i) => {
      const j = (i + 1) % P.length,
        q = P[j],
        l = dist(p, q);
      b.quad(b.P(p[0], y0, -p[1]), b.P(q[0], y0, -q[1]), b.P(q[0], top[j], -q[1]), b.P(p[0], top[i], -p[1]), null, [[0, 0], [l, 0], [l, top[j] - y0], [0, top[i] - y0]]); // prettier-ignore
    });
  });
}
// a big sloping hall roof: white sheet, a raised edge all round, seams and vents
export function hallRoof(k, P, top, o = {}) {
  const Q = P.map((p, i) => [p[0], p[1], top[i]]);
  k.slope(Q, o.style || 'roof-white', { a: o.a, tint: o.tint, seed: o.seed });
  k.solid((b) => {
    b.at(0, 0, 0, 0).ink(o.rim || 0xdcdcd6, k.H.white);
    const n = P.length;
    for (let i = 0; i < n; i++) {
      if (o.open?.includes(i)) continue;
      const p = Q[i],
        q = Q[(i + 1) % n],
        a = angle(p, q),
        l = dist(p, q),
        s = sin(a) * 0.35,
        c = -cos(a) * 0.35,
        h = o.lip ?? 0.7,
        v = (r, e, y) => b.P(r[0] + s * e, r[2] + y, -r[1] - c * e);
      b.quad(v(p, 0.1, -0.6), v(q, 0.1, -0.6), v(q, 0.1, h), v(p, 0.1, h), null, [[0, 0], [l, 0], [l, h], [0, h]]); // prettier-ignore
      b.quad(v(q, -0.9, 0), v(p, -0.9, 0), v(p, -0.9, h), v(q, -0.9, h));
      b.quad(v(p, 0.1, h), v(q, 0.1, h), v(q, -0.9, h), v(p, -0.9, h));
    }
    // raised seams down the slope and a walkway along the upper edge
    const [s0, s1, e0, e1] = o.seams ? o.seams.map((i) => Q[i]) : [Q[0], Q[1], Q[3], Q[2]],
      m = Math.max(2, round(dist(s0, e0) / 9.4)),
      strip = (p, q, w, c) => {
        const l = dist(p, q),
          x = (-(q[1] - p[1]) / l) * w,
          y = ((q[0] - p[0]) / l) * w,
          g = (r, k) => b.P(r[0] + x * k, r[2] + 0.07, -(r[1] + y * k));
        b.ink(c, k.H.metal).quad(g(p, -1), g(q, -1), g(q, 1), g(p, 1));
      };
    for (let i = 1; i < m; i++) strip(lerp(s0, e0, i / m), lerp(s1, e1, i / m), 0.09, 0xb4b3ac);
    if (o.walk !== false) strip(lerp(s1, s0, 0.04), lerp(e1, e0, 0.04), 0.45, 0x9b9c98);
  });
}
// a regular polygon with its first corner at angle a
export const ngon = (x, y, r, n, a = 0) =>
  Array.from({ length: n }, (_, i) => [x + cos(a + (i * 2 * PI) / n) * r, y + sin(a + (i * 2 * PI) / n) * r]);
// parts at equal steps along a polyline: f(x, y, angle, i, step)
export function each(P, step, f, { from = 0, to = 1, max: m = 999 } = {}) {
  let L = 0;
  for (let i = 1; i < P.length; i++) L += dist(P[i - 1], P[i]);
  const n = Math.min(m, max(1, round((L * (to - from)) / step))),
    W = walk(P, n * 8);
  for (let i = 0; i < n; i++) {
    const t = from + ((i + 0.5) / n) * (to - from),
      j = Math.min(W.length - 2, Math.floor(t * n * 8)),
      [x, y] = lerp(W[j], W[j + 1], t * n * 8 - j);
    f(x, y, angle(W[j], W[j + 1]), i, (L * (to - from)) / n);
  }
}
// a round planter with a small tree, as the terraces of the district have them
export function pot(k, x, y, h, r = 0.9, tall = 3.4, kind = 'tree') {
  const p = k.prop('sq-planter', (b) => {
    b.ink(0xffffff, k.H.stone).loft([[0.86, 0], [1, 0.42], [1, 0.5], [0.88, 0.5], [0.88, 0.44]], 20); // prettier-ignore
    b.ink(0x3c5a26, k.H.bed).loft([[0.88, 0.44], [0.6, 0.56], [0, 0.6]], 14); // prettier-ignore
  }, { range: 700, shade: 'drum' }); // prettier-ignore
  p(x, y, h, { size: [r, 1, r], color: 0xcfcac0 });
  kind === 'palm' ? k.palm(x, y, h + 0.4, tall) : kind === 'shrub' ? k.shrub(x, y, h + 0.4, tall) : k.tree(x, y, h + 0.3, tall);
}
// cafe table with four chairs
export function table(k) {
  return k.prop('sq-table', (b) => {
    b.ink(0xe6e0d2, k.H.stone).loft([[0.44, 0.7], [0.44, 0.75], [0, 0.75]], 10).ink(0x33373a, k.H.steel).loft([[0.24, 0], [0.04, 0.05], [0.04, 0.7]], 6); // prettier-ignore
    for (const q of [0, 1, 2, 3]) {
      const c = cos(q * PI * 0.5 + 0.5),
        n = sin(q * PI * 0.5 + 0.5);
      b.ink(0xffffff, k.H.cloth).box(c * 0.82, 0.4, n * 0.82, 0.42, 0.06, 0.42).box(c * 1.02, 0.46, n * 1.02, 0.08 + Math.abs(n) * 0.34, 0.4, 0.08 + Math.abs(c) * 0.34); // prettier-ignore
    }
  }, { range: 320 }); // prettier-ignore
}
