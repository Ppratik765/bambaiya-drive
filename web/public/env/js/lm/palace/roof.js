// Thai roofs: telescoped lengths, stacked sagging slopes, gilded gable boards with flame leaves, and the horns at their ends.
import { P, CUT } from './make.js';
const GOLD = 0xffffff;
// One slope between two heights. T = [zo, yo, zi, yi] in metres from the ridge line; sag: how far it hangs below the straight line
export const slope = (T, sag, n) =>
  Array.from({ length: n + 1 }, (_, i) => {
    const t = i / n,
      s = sag * 4 * t * (1 - t);
    const [zo, yo, zi, yi] = T,
      dz = zo - zi,
      dy = yi - yo,
      l = Math.hypot(dz, dy);
    return [zo - dz * t - (dy / l) * s * l, yo + dy * t - (dz / l) * s * l]; // [z, y] from the eave upwards
  });
const run = (Q) => {
  const v = [0];
  for (let i = 1; i < Q.length; i++) v.push(v[i - 1] + Math.hypot(Q[i][0] - Q[i - 1][0], Q[i][1] - Q[i - 1][1]));
  return v;
};
// normals of a sagging slope, [z, y] at every point, so that light runs smoothly over its bends
const round = (Q) => {
  const e = Q.slice(1).map(([z, y], i) => {
    const l = Math.hypot(z - Q[i][0], y - Q[i][1]) || 1;
    return [(y - Q[i][1]) / l, (Q[i][0] - z) / l];
  });
  return Q.map((_, i) => {
    const a = e[Math.max(0, i - 1)],
      b = e[Math.min(e.length - 1, i)],
      l = Math.hypot(a[0] + b[0], a[1] + b[1]);
    return [(a[0] + b[0]) / l, (a[1] + b[1]) / l];
  });
};
// panel of one slope between x0 and x1 on side s (+1 south, -1 north); edge: 0 borders at both ends, +1 or -1 only at the outer one
function panel(m, Q, x0, x1, s, edge) {
  const v = run(Q),
    H = v[v.length - 1],
    L = edge ? 1e3 : x1 - x0,
    n = round(Q),
    U = (x) => (edge ? (edge > 0 ? x1 - x : x - x0) : x - x0);
  for (let i = 1; i < Q.length; i++) {
    const [z0, y0] = Q[i - 1],
      [z1, y1] = Q[i],
      a = [x0, y0, s * z0],
      b = [x1, y0, s * z0],
      c = [x1, y1, s * z1],
      d = [x0, y1, s * z1],
      A = [U(x0), v[i - 1]],
      B = [U(x1), v[i - 1]],
      C = [U(x1), v[i]],
      D = [U(x0), v[i]],
      p = [0, n[i - 1][1], s * n[i - 1][0]],
      q = [0, n[i][1], s * n[i][0]];
    s > 0 ? m.quad(a, b, c, d, [A, B, C, D], L, H, 0, [p, p, q, q]) : m.quad(b, a, d, c, [B, A, D, C], L, H, 0, [p, p, q, q]);
  }
}
// the horn at the apex (chofa): local x points out of the gable
export function chofa(m, x, y, z, h, dir, lite = false) {
  const Q = [
    [-0.12, -0.1, 0.075],
    [0.1, 0.1, 0.085],
    [0.24, 0.3, 0.075],
    [0.27, 0.45, 0.055],
    [0.2, 0.62, 0.04],
    [0.22, 0.8, 0.026],
    [0.33, 1, 0.004],
  ];
  m.ink(GOLD, P.gilt);
  if (!m.fine) {
    const r = 0.09 * h;
    m.face([x - r, y, z], [x + r, y, z], [x + dir * 0.3 * h, y + h, z]);
    m.face([x, y, z + r], [x, y, z - r], [x + dir * 0.3 * h, y + h, z]);
    return;
  }
  m.tube(
    (lite ? [0, 2, 4, 6].map((i) => Q[i]) : Q).map(([a, b, r]) => [x + dir * a * h, y + b * h, z, r * h]),
    lite ? 3 : 4,
  );
  // beak
  if (!lite) m.rod([x + dir * 0.25 * h, y + 0.33 * h, z], [x + dir * 0.43 * h, y + 0.36 * h, z], 0.05 * h, 0.004, 3);
}
// the smaller horn at the foot of a gable board (hang hong): s = side it curls to
export function horn(m, x, y, z, h, s, lite = false) {
  if (!m.fine) return;
  m.ink(GOLD, P.gilt);
  if (lite) {
    // a curled leaf without thickness
    const c = (a, b, r) => [
        [x, y + b * h, z + s * (a - r) * h],
        [x, y + b * h, z + s * (a + r) * h],
      ],
      Q = [c(0.14, -0.02, 0.2), c(0.46, 0.42, 0.1), c(0.56, 1.05, 0.012)];
    for (let i = 1; i < 3; i++) m.quad(Q[i - 1][0], Q[i - 1][1], Q[i][1], Q[i][0]);
    return;
  }
  m.tube(
    [
      [x, y, z - s * 0.1 * h, 0.1 * h],
      [x, y + 0.38 * h, z + s * 0.5 * h, 0.075 * h],
      [x, y + 0.72 * h, z + s * 0.42 * h, 0.045 * h],
      [x, y + 1.05 * h, z + s * 0.58 * h, 0.005],
    ],
    3,
  );
}
// gilded board and its flame leaves along the gable end of one slope
function verge(m, Q, x, s, dir, w, first, last, lite) {
  const f = m.fine;
  m.ink(GOLD, P.gilt);
  for (let i = 1; i < Q.length; i++) {
    const [z0, y0] = Q[i - 1],
      [z1, y1] = Q[i],
      l = Math.hypot(z1 - z0, y1 - y0),
      nz = (y1 - y0) / l,
      ny = -(z1 - z0) / l, // up and away from the slope
      P0 = (x, k) => [x, y0 + ny * k, s * (z0 + nz * k)],
      P1 = (x, k) => [x, y1 + ny * k, s * (z1 + nz * k)],
      a = -w * 0.75,
      b = w * 0.45,
      X = x + dir * 0.09,
      face = (X, d) =>
        d * s > 0 ? m.quad(P1(X, a), P0(X, a), P0(X, b), P1(X, b)) : m.quad(P0(X, a), P1(X, a), P1(X, b), P0(X, b));
    if (f || (last && first)) face(X, dir);
    if (!f) continue;
    if (last) face(x - dir * 0.09, -dir);
    const T = [P0(x - 0.09, b), P0(x + 0.09, b), P1(x + 0.09, b), P1(x - 0.09, b)];
    s > 0 ? m.quad(...T) : m.quad(T[1], T[0], T[3], T[2]);
    // flame leaves stand on the board
    const h = w * 1.15,
      u0 = i > 1 ? Math.hypot(Q[0][0] - z0, Q[0][1] - y0) : 0;
    m.ink(GOLD, P.fringe, CUT.flame);
    m.quad(P0(x, b), P1(x, b), P1(x, b + h), P0(x, b + h), [[u0, 0], [u0 + l, 0], [u0 + l, h], [u0, h]], 1e3, h); // prettier-ignore
    m.ink(GOLD, P.gilt);
  }
  horn(m, x, Q[0][1] - 0.02, s * (Q[0][0] - 0.05), w * (first ? 3 : 2.3), s, lite);
}
// closing wall under a gable. T: tiers from the top; the first is the pediment
function gable(m, tiers, x, dir, glass, drop) {
  let top = null;
  tiers.forEach(([zo, yo, zi, yi], t) => {
    const Y = yo - drop(t),
      Z = zo * 0.985,
      A = (z, y) => [x, y, dir > 0 ? -z : z]; // seen from outside z runs from right to left
    m.ink(glass, P.carve);
    if (!t) {
      const h = yi - drop(0) - Y;
      m.face(A(-Z, Y), A(Z, Y), A(0, Y + h), [[0, 0], [2 * Z, 0], [Z, h]], 2 * Z, h, Z / h); // prettier-ignore
      top = [Z, Y];
    } else {
      const h = top[1] - Y + 0.15;
      m.quad(A(-Z, Y), A(Z, Y), A(zi, Y + h), A(-zi, Y + h), [[0, 0], [2 * Z, 0], [Z + zi, h], [Z - zi, h]], 2 * Z, h, (Z - zi) / h); // prettier-ignore
      top = [Z, Y];
    }
  });
}
// A gabled roof along x, centred on the origin.
//   secs    half lengths of the telescoped parts, the middle and highest first
//   tiers   [zo, yo, zi, yi] of each slope from the top down: eave and head, metres from the ridge line and up
//   drop    metres that each further part lies lower
//   pal     colour scheme; glass: ground colour of the gables; board: width of the gable boards; inset: depth of the gable wall
//   lite    fewer facets, for small and repeated roofs
//   side    +1 or -1: only that half (arms of a cross); start: where the arm begins
export function thai(
  m,
  {
    secs,
    tiers,
    drop = 0.8,
    pal = 0,
    glass = 0x1d3f7a,
    board = 0.38,
    inset = 0.7,
    sag = 0.045,
    side = 0,
    start = 0,
    horns = 1,
    lite = false,
  },
) {
  lite ||= secs[secs.length - 1] < 9.7;
  const n = m.fine && !lite ? 2 : 1,
    Qs = tiers.map((T) => slope(T, n > 1 ? sag : 0, n)),
    low = (i) => (t) => drop * i * (1 - (0.45 * t) / Math.max(1, tiers.length - 1)),
    ridge = tiers[0][3];
  secs.forEach((a, i) => {
    const d = low(i);
    tiers.forEach((T, t) => {
      const Q = Qs[t].map(([z, y]) => [z, y - d(t)]);
      m.ink(0xffffff, P.tile, pal);
      for (const s of [1, -1]) {
        if (!i && !side) panel(m, Q, -a, a, s, 0);
        else
          for (const e of side ? [side] : [1, -1]) {
            const b = i ? secs[i - 1] - 0.8 : start;
            e > 0 ? panel(m, Q, b, a, s, 1) : panel(m, Q, -a, -b, s, -1);
          }
      }
      if (m.fine) {
        // eaves: a board under the edge, seen from below
        m.ink(0x8a1e14, P.soffit);
        const f = i ? secs[i - 1] - 0.8 : side ? Math.max(start, T[0] * 0.97) : -a; // from the valley, where two wings meet
        for (const s of [1, -1])
          for (const e of side ? [side] : i ? [1, -1] : [1]) {
            const [z, y] = Q[0],
              [z1, y1] = [z - 1.1, y - 0.02],
              x0 = e > 0 ? f : -a,
              x1 = e > 0 ? a : -f;
            m.quad([x0, y - 0.1, s * z], [x1, y - 0.1, s * z], [x1, y1 - 0.02, s * z1], [x0, y1 - 0.02, s * z1]);
            if (lite) continue;
            m.ink(0xffffff, P.fringe, CUT.tooth);
            const E = [
              [x0, y - 0.3, s * (z + 0.02)],
              [x1, y - 0.3, s * (z + 0.02)],
            ];
            m.strip(s > 0 ? E : E.reverse(), 0.34);
            m.ink(0x8a1e14, P.soffit);
          }
      }
      if (m.fine && t) {
        // riser that shuts the gap up to the slope above
        const [z, y] = Q[Q.length - 1],
          [zo, yo, zi, yi] = tiers[t - 1],
          h = yo + (0.5 * (zo - z) * (yi - yo)) / (zo - zi) - d(t - 1) - y,
          x0 = side > 0 ? start : -a + 0.3,
          x1 = side < 0 ? -start : a - 0.3;
        m.ink(0x7a1a12, P.soffit);
        m.quad([x0, y - 0.05, z], [x1, y - 0.05, z], [x1, y + h, z], [x0, y + h, z]);
        m.quad([x1, y - 0.05, -z], [x0, y - 0.05, -z], [x0, y + h, -z], [x1, y + h, -z]);
      }
      for (const e of side ? [side] : [1, -1])
        for (const s of [1, -1]) verge(m, Q, e * a, s, e, board * (t ? 0.85 : 1), !t, i === secs.length - 1, lite);
    });
    // plaster ridge
    m.ink(0xece4d2, P.plaster);
    const y = ridge - d(0),
      r = m.fine ? 0.17 : 0.2,
      x0 = side > 0 ? start : -a,
      x1 = side < 0 ? -start : a;
    m.box((x0 + x1) / 2, y - 0.12, 0, x1 - x0, 0.36, r * 2, { sides: m.fine ? 'snew' : '' });
    for (const e of side ? [side] : [1, -1]) {
      gable(m, m.fine || i === secs.length - 1 ? tiers : tiers.slice(0, 1), e * (a - inset), e, glass, d);
      if (horns && (m.fine || i === secs.length - 1 || !i)) chofa(m, e * (a + 0.05), y + 0.15, 0, board * 5.4 * horns, e, lite);
    }
  });
}
// how much lower the lowest eave hangs at x than in the middle
export const dip = (secs, drop) => (x) => {
  const i = secs.findIndex((s) => Math.abs(x) <= s - 0.4);
  return drop * 0.55 * (i < 0 ? secs.length - 1 : i);
};
// red boards that close the hall under the eaves, stepping down with the roof; w: full width; arm: only from there along +x
export function ceiling(m, secs, drop, y, w, arm) {
  if (!m.fine) return;
  m.ink(0x8a1e14, P.soffit);
  secs.forEach((a, i) => {
    const b = i ? secs[i - 1] - 0.4 : 0,
      Y = y - drop * 0.55 * i;
    for (const e of arm === undefined ? [1, -1] : [1]) {
      const x0 = e > 0 ? Math.max(b, arm || 0) : -(a - 0.4),
        x1 = e > 0 ? a - 0.4 : -b;
      if (x1 - x0 > 0.05) m.quad([x0, Y, -w / 2], [x1, Y, -w / 2], [x1, Y, w / 2], [x0, Y, w / 2]);
    }
  });
}
// roof skirt round a rectangle: outer half sizes and eave height, inner half sizes and head height
export function skirt(m, xo, zo, yo, xi, zi, yi, pal, { sides = 'snew', mat = P.tile, color = 0xffffff, sag = 0.035 } = {}) {
  const n = m.fine && sag ? 2 : 1;
  m.ink(color, mat, pal);
  const go = (c, A, B, yA, yB, dA, dB) => {
    // a side whose eave runs from -A to A at distance dA, its head from -B to B at distance dB
    const H = Math.hypot(yB - yA, dA - dB),
      k = (A - B) / H,
      Q = slope([dA, yA, dB, yB], n > 1 ? sag : 0, n),
      V = run(Q),
      g = round(Q).map(([d, y]) => c(0, y, d));
    for (let i = 1; i < Q.length; i++) {
      const t0 = V[i - 1] / V[n],
        t1 = V[i] / V[n],
        a = A + (B - A) * t0,
        b = A + (B - A) * t1;
      m.quad(c(-a, Q[i - 1][1], Q[i - 1][0]), c(a, Q[i - 1][1], Q[i - 1][0]), c(b, Q[i][1], Q[i][0]), c(-b, Q[i][1], Q[i][0]),
        [[A - a, V[i - 1]], [A + a, V[i - 1]], [A + b, V[i]], [A - b, V[i]]], 2 * A, V[n], k, [g[i - 1], g[i - 1], g[i], g[i]]); // prettier-ignore
    }
  };
  if (sides.includes('s')) go((u, y, d) => [u, y, d], xo, xi, yo, yi, zo, zi);
  if (sides.includes('n')) go((u, y, d) => [-u, y, -d], xo, xi, yo, yi, zo, zi);
  if (sides.includes('e')) go((u, y, d) => [d, y, -u], zo, zi, yo, yi, xo, xi);
  if (sides.includes('w')) go((u, y, d) => [-d, y, u], zo, zi, yo, yi, xo, xi);
  if (m.fine && mat === P.tile) {
    m.ink(0x8a1e14, P.soffit);
    m.quad([-xo, yo - 0.1, -zo], [xo, yo - 0.1, -zo], [xo, yo - 0.1, zo], [-xo, yo - 0.1, zo]);
    m.ink(0xffffff, P.fringe, CUT.tooth);
    m.strip([[-xo, yo - 0.3, zo], [xo, yo - 0.3, zo], [xo, yo - 0.3, -zo], [-xo, yo - 0.3, -zo]], 0.34, { closed: true }); // prettier-ignore
    if (sides.length === 4)
      for (const [a, b] of [
        [1, 1],
        [1, -1],
        [-1, 1],
        [-1, -1],
      ]) {
        m.ink(0xece4d2, P.plaster).rod([a * xo, yo + 0.06, b * zo], [a * xi, yi + 0.06, b * zi], 0.14, 0.14, 4); // prettier-ignore
        m.ink(GOLD, P.gilt).tube([[a * xo, yo, b * zo, 0.12], [a * (xo + 0.5), yo + 0.25, b * (zo + 0.5), 0.1], [a * (xo + 0.45), yo + 0.95, b * (zo + 0.45), 0.02]], 4); // prettier-ignore
      }
  }
}
// ready slopes for a half span w: eave of the lowest at y0, ridge at y1. n = 2, 3 or 4 stacked slopes, steep above and flatter below
export function pitch(w, y0, y1, n = 3) {
  const F = {
      1: [[1, 0, 0, 1]],
      2: [
        [0.56, 0.36, 0, 1],
        [1, 0, 0.52, 0.31],
      ],
      3: [
        [0.42, 0.46, 0, 1],
        [0.7, 0.2, 0.39, 0.42],
        [1, 0, 0.67, 0.165],
      ],
      4: [
        [0.32, 0.55, 0, 1],
        [0.53, 0.31, 0.295, 0.515],
        [0.75, 0.13, 0.505, 0.275],
        [1, 0, 0.725, 0.105],
      ],
    }[n],
    h = y1 - y0;
  return F.map(([a, b, c, d]) => [a * w, y0 + b * h, c * w, y0 + d * h]);
}
// plain hipped roof on a rectangle (houses, offices): half sizes with overhang, eave and ridge heights
export function hipped(m, a, b, y0, y1, color, { gable = 0, mat = P.slate } = {}) {
  const long = a >= b,
    r = Math.max(0, Math.abs(a - b)) + gable * Math.min(a, b);
  m.ink(color, mat, 8);
  const G = gable > 0.85; // ends stand upright: a plastered gable instead of tiles
  skirt(m, a, b, y0, long ? r : 0.01, long ? 0.01 : r, y1, 8, { mat, color, sag: 0, sides: G ? (long ? 'sn' : 'ew') : 'snew' });
  if (!G) return;
  m.ink(0xe9e4d8, P.plaster);
  for (const e of [1, -1])
    long
      ? m.face([e * a, y0, e * b], [e * a, y0, -e * b], [e * r, y1, 0])
      : m.face([-e * a, y0, e * b], [e * a, y0, e * b], [0, y1, e * r]);
}
