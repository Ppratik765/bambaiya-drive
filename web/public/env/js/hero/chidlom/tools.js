// What the Chidlom buildings share: plan frames, bands and frames in relief, walls with a sloping top, pitched roofs, pergolas, planting.
import * as U from '../util.js';
import { H } from '../solid.js';
const { cos, sin, atan2, hypot, PI } = Math;
export const mix = U.mix;
// a building's own plan: u along its front, w away from it. f(u, w) -> [east, north]
export function frame(x, y, a = -0.166) {
  const c = cos(a),
    s = sin(a),
    f = (u, w) => [x + u * c - w * s, y + u * s + w * c];
  f.a = a;
  f.box = (u0, w0, u1, w1) => [f(u0, w0), f(u1, w0), f(u1, w1), f(u0, w1)];
  f.poly = (...L) => L.map(([u, w]) => f(u, w));
  return f;
}
// points of a solid given in plan metres; call b.at(0, 0, 0, 0) first
export const pt = (b, p, h) => b.P(p[0], h, -p[1]);
export const plain = (b, color, mat) => b.at(0, 0, 0, 0).ink(color, mat);
// stand on the wall from p to q: x runs along it from p, z comes out of it
export const onWall = (b, p, q, h = 0) => b.at(p[0], p[1], atan2(q[1] - p[1], q[0] - p[0]), h);
export const len = (p, q) => hypot(q[0] - p[0], q[1] - p[1]);
// moulding round an outline: face, top and underside. h may be a list with one height for every point
export function band(b, P, h, high, out = 0.5, inn = 0.1) {
  const O = U.inset(P, -out),
    I = U.inset(P, inn),
    n = P.length,
    y = (i) => (Array.isArray(h) ? h[i] : h);
  for (let i = 0; i < n; i++) {
    const j = (i + 1) % n,
      a = y(i),
      c = y(j);
    b.quad(pt(b, O[i], a), pt(b, O[j], c), pt(b, O[j], c + high), pt(b, O[i], a + high));
    b.quad(pt(b, O[i], a + high), pt(b, O[j], c + high), pt(b, I[j], c + high), pt(b, I[i], a + high));
    b.quad(pt(b, I[i], a), pt(b, I[j], c), pt(b, O[j], c), pt(b, O[i], a));
    if (inn > 0.15) b.quad(pt(b, I[j], c), pt(b, I[i], a), pt(b, I[i], a + high), pt(b, I[j], c + high));
  }
}
// flat bar on a wall without its back: x along, y up, z out; five faces
export function bar(b, x, y, l, high, z0, z1) {
  const p = (i, j, k) => b.P(x + i * l, y + j * high, k ? z1 : z0);
  b.quad(p(0, 0, 1), p(1, 0, 1), p(1, 1, 1), p(0, 1, 1), null, [[0, 0], [l, 0], [l, high], [0, high]]); // prettier-ignore
  b.quad(p(0, 1, 1), p(1, 1, 1), p(1, 1, 0), p(0, 1, 0));
  b.quad(p(0, 0, 0), p(1, 0, 0), p(1, 0, 1), p(0, 0, 1));
  b.quad(p(1, 0, 1), p(1, 0, 0), p(1, 1, 0), p(1, 1, 1));
  b.quad(p(0, 0, 0), p(0, 0, 1), p(0, 1, 1), p(0, 1, 0));
}
// a border of thickness w round the wall from p to q
export function portal(b, p, q, y0, y1, w = 1.3, out = 0.9, foot = false) {
  const L = len(p, q);
  onWall(b, p, q);
  bar(b, 0, y0, w, y1 - y0, 0, out);
  bar(b, L - w, y0, w, y1 - y0, 0, out);
  bar(b, w, y1 - w, L - 2 * w, w, 0, out);
  if (foot) bar(b, w, y0, L - 2 * w, w, 0, out);
}
// walls whose top is not level. tops: one height per point; the floors stay level because the style is laid out over the full height.
// o: { styles: { edge: style }, deck: height from which the inside shows, inside: style }
export function skin(k, P, y0, tops, style, o = {}) {
  const n = P.length,
    top = Math.max(...tops);
  for (let i = 0; i < n; i++) {
    const p = P[i],
      q = P[(i + 1) % n],
      a = tops[i],
      c = tops[(i + 1) % n],
      wall = (from, back, st) =>
        k.surface(
          (t, r) => {
            const y = Math.max(from + 0.01, a + (c - a) * t);
            return [p[0] + (q[0] - p[0]) * t, p[1] + (q[1] - p[1]) * t, from + (y - from) * r];
          },
          8,
          1,
          st,
          { L: len(p, q), y0: from, H: top - from, up: from > 2.5, back, seed: (o.seed ?? 0.4) + i * 0.07 },
        );
    if (o.skip?.includes(i)) continue;
    wall(y0, false, o.styles?.[i] || style);
    if (o.deck) wall(o.deck, true, o.inside || 'coping');
  }
}
// one curved wall with a top that varies: top(x, y, i) in plan metres; closed unless o.open
export function drum(k, P, y0, top, style, { open, ...o } = {}) {
  const m = P.length,
    n = open ? m - 1 : m,
    cum = [0];
  for (let i = 0; i < n; i++) cum.push(cum[i] + len(P[i], P[(i + 1) % m]));
  const L = cum[n],
    T = P.map((p, i) => top(p[0], p[1], i)),
    M = Math.max(...T);
  k.surface(
    (t, r) => {
      const d = t * L;
      let i = 0;
      while (i < n - 1 && cum[i + 1] < d) i++;
      const z = (d - cum[i]) / (cum[i + 1] - cum[i]),
        p = P[i],
        q = P[(i + 1) % m];
      return [mix(p[0], q[0], z), mix(p[1], q[1], z), y0 + (mix(T[i], T[(i + 1) % m], z) - y0) * r];
    },
    n,
    o.nv || 1,
    style,
    { L, y0, H: M - y0, up: y0 > 2.5, ...o },
  );
}
// rounded rectangle, counter-clockwise from the south-east corner; r: one radius or one for each corner SE NE NW SW
export function rounded(f, u0, w0, u1, w1, r, n = 7) {
  const R = Array.isArray(r) ? r : [r, r, r, r],
    P = [];
  [[u1, w0, -PI / 2, -1, 1], [u1, w1, 0, -1, -1], [u0, w1, PI / 2, 1, -1], [u0, w0, PI, 1, 1]].forEach(([u, w, a, i, j], c) => {
    const q = R[c];
    if (q < 0.1) return P.push(f(u, w));
    for (let m = 0; m <= n; m++) {
      const t = a + (m / n) * (PI / 2);
      P.push(f(u + i * q + cos(t) * q, w + j * q + sin(t) * q));
    }
  }); // prettier-ignore
  return P;
}
// pitched roof over a rectangle of a frame, ridge along the longer side; hip: how far the ridge is drawn in at each end (0 = gable)
export function pitched(
  k,
  f,
  u0,
  w0,
  u1,
  w1,
  h,
  { rise = 4, over = 0.8, color = 0x9a4a2c, hip = 0, mat = H.tile, soffit = 0xdcd6c8, along } = {},
) {
  const L = u1 - u0,
    W = w1 - w0,
    turn = along ? along === 'w' : W > L,
    l = (turn ? W : L) / 2 + over,
    w = (turn ? L : W) / 2 + over,
    e = Math.max(0.05, l - hip),
    s = hypot(w, rise),
    [x, y] = f((u0 + u1) / 2, (w0 + w1) / 2),
    a = f.a + (turn ? PI / 2 : 0);
  k.solid((q) => {
    q.at(x, y, a, h).ink(color, mat);
    const T = (x0, x1, p, r) => [[x0, 0], [x1, 0], [r, s], [p, s]]; // prettier-ignore
    q.quad(q.P(-l, 0, w), q.P(l, 0, w), q.P(e, rise, 0), q.P(-e, rise, 0), null, T(-l, l, -e, e));
    q.quad(q.P(l, 0, -w), q.P(-l, 0, -w), q.P(-e, rise, 0), q.P(e, rise, 0), null, T(-l, l, -e, e));
    if (hip)
      for (const t of [-1, 1]) q.tri(q.P(t * l, 0, t * w), q.P(t * l, 0, -t * w), q.P(t * e, rise, 0), null, [[-w, 0], [w, 0], [0, s]]); // prettier-ignore
    else {
      q.ink(soffit, H.plain);
      for (const t of [-1, 1]) q.tri(q.P(t * (l - over), 0, t * (w - over)), q.P(t * (l - over), 0, -t * (w - over)), q.P(t * (l - over), rise * 0.95, 0));
    }
    q.ink(soffit, H.plain).quad(q.P(-l, -0.02, -w), q.P(l, -0.02, -w), q.P(l, -0.02, w), q.P(-l, -0.02, w));
    q.ink(0x8a8478, H.steel).box(0, rise - 0.05, 0, 2 * e, 0.22, 0.3).box(0, -0.16, w, 2 * l, 0.16, 0.12).box(0, -0.16, -w, 2 * l, 0.16, 0.12);
  }); // prettier-ignore
}
// open frame of posts and beams over a terrace
export function pergola(k, f, u0, w0, u1, w1, h, { high = 3, step = 1.2, bay = 4, color = 0xe2dfd6, t = 0.16 } = {}) {
  k.solid((b) => {
    const [x, y] = f(u0, w0),
      L = u1 - u0,
      W = w1 - w0;
    b.at(x, y, f.a, h).ink(color, H.white);
    for (const z of [0, -W]) {
      b.box(L / 2, high - 0.35, z, L, 0.35, 0.22);
      const n = Math.max(1, Math.round(L / bay));
      for (let i = 0; i <= n; i++) b.box((i / n) * L, 0, z, 0.24, high - 0.3, 0.24);
    }
    const m = Math.round(L / step);
    for (let i = 0; i <= m; i++) b.box((i / m) * L, high, -W / 2, t, 0.22, W + 1.2);
  });
}
// planting along a line
export function hedge(k, p, q, h, { step = 1.5, s = 1.3, color = 0x4a7a30, tall = 0 } = {}) {
  const n = Math.max(1, Math.round(len(p, q) / step));
  for (let i = 0; i < n; i++) {
    const t = (i + 0.5) / n,
      x = mix(p[0], q[0], t),
      y = mix(p[1], q[1], t);
    if (tall && i % 5 === 2) k.tree(x, y, h, tall * (0.8 + 0.4 * ((i * 0.37) % 1)));
    else k.shrub(x, y, h, s * (0.75 + 0.5 * ((i * 0.618) % 1)), i % 3 ? color : 0x6a8a3a);
  }
}
// thin line of light, seen after dark only; paler and dimmer than its colour, or it burns out to white
export const tube = (c) => [16, 8, 0].reduce((s, n) => s | (Math.round(((c >> n) & 255) * 0.4 + 255 * 0.18) << n), 0);
export const glowLine = (k, P, h, color, { t = 0.32, out = 0.12 } = {}) =>
  k.solid((b) => band(plain(b, tube(color), H.neon), P, h, t, out, 0.02));
// a row of equal things: copies of f(u, w, i) from (u0, w0) to (u1, w1)
export const row = (f, n, u0, w0, u1, w1, go) => {
  for (let i = 0; i < n; i++) {
    const t = n > 1 ? i / (n - 1) : 0.5;
    go(...f(mix(u0, u1, t), mix(w0, w1, t)), i);
  }
};
