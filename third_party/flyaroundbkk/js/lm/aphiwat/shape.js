// Building blocks of the station, in its own measure (s along the hall, y up, t to the right; see plan.js) for a kit placed with here().
import { M } from './mat.js';
import { O, ANG } from './plan.js';
export const here = (b) => b.at(O[0], O[1], ANG);
// level rectangle; along: true if the first texture coordinate runs across the hall
export function floor(b, s0, s1, t0, t1, y, across = false) {
  const P = [
    [s0, y, t1],
    [s1, y, t1],
    [s1, y, t0],
    [s0, y, t0],
  ];
  return b.poly(P, P.map(([s, , t]) => (across ? [t - t0, s] : [s - s0, t - t0]))); // prettier-ignore
}
export function ceiling(b, s0, s1, t0, t1, y) {
  return b.poly([[s0, y, t0], [s1, y, t0], [s1, y, t1], [s0, y, t1]]); // prettier-ignore
}
// upright wall from [s, t] to [s, t], seen from the side that has its start on the left; y1 may be a function of the share of the way, n its steps
export function wall(b, [s0, t0], [s1, t1], y0, y1, n = 1) {
  const f = typeof y0 === 'function' ? y0 : () => y0,
    g = typeof y1 === 'function' ? y1 : () => y1,
    L = Math.hypot(s1 - s0, t1 - t0);
  for (let i = 0; i < n; i++) {
    const p = i / n,
      q = (i + 1) / n,
      at = (k, y) => [s0 + (s1 - s0) * k, y, t0 + (t1 - t0) * k];
    b.poly([at(p, f(p)), at(q, f(q)), at(q, g(q)), at(p, g(p))], [[p * L, f(p)], [q * L, f(q)], [q * L, g(q)], [p * L, g(p)]]); // prettier-ignore
  }
  return b;
}
// four walls and a lid
export const block = (b, s0, s1, t0, t1, y0, y1, o) => b.box((s0 + s1) / 2, y0, (t0 + t1) / 2, s1 - s0, y1 - y0, t1 - t0, 1, o);
// low gabled roof along the hall (turn = false) or across it; hip: metres the ridge stops short of either end [start, end]
export function gable(b, s0, s1, t0, t1, eave, ridge, { across = false, hip = [0, 0], edge = 0.7, white = 0xe9eaea } = {}) {
  const [a0, a1, c0, c1] = across ? [t0, t1, s0, s1] : [s0, s1, t0, t1],
    m = (c0 + c1) / 2,
    P = (a, c, y) => (across ? [c, y, a] : [a, y, c]),
    L = Math.hypot(m - c0, ridge - eave),
    face = (V, U) => {
      // keep the outer side up
      const [p, q, r] = V,
        up = (q[2] - p[2]) * (r[0] - p[0]) - (q[0] - p[0]) * (r[2] - p[2]);
      up < 0 ? b.poly([...V].reverse(), [...U].reverse()) : b.poly(V, U);
    };
  b.ink(white, M.roof).panel(0.6, 9);
  for (const c of [c0, c1])
    face([P(a0, c, eave), P(a1, c, eave), P(a1 - hip[1], m, ridge), P(a0 + hip[0], m, ridge)], [[a0, 0], [a1, 0], [a1 - hip[1], L], [a0 + hip[0], L]]); // prettier-ignore
  [a0, a1].forEach((a, i) => {
    const r = a + (i ? -hip[1] : hip[0]);
    if (hip[i]) face([P(a, c0, eave), P(a, c1, eave), P(r, m, ridge)], [[c0, 0], [c1, 0], [m, L]]);
    else b.push().ink(0xf4f4f2, M.paint).panel(0, 0).poly([P(a, c0, eave), P(a, c1, eave), P(r, m, ridge)], [[0, 0], [1, 0], [0.5, 1]]).pop(); // prettier-ignore
  });
  // boxed edge all round and the ceiling under it
  b.ink(0xf4f4f2, M.paint).panel(0, 0);
  const R = [[s0, t1], [s1, t1], [s1, t0], [s0, t0]]; // prettier-ignore
  R.forEach((p, i) => wall(b, p, R[(i + 1) % 4], eave - edge, eave + 0.02));
  b.ink(0xe8e8e6, M.paint).panel(3, 3);
  return ceiling(b, s0, s1, t0, t1, eave - edge);
}
// strip that follows points [s, t] at height y(i): slab `half` metres to either side and `deep` thick, with upstands of `rim`
export function deck(b, half, P, y, { deep = 1.6, rim = 0.7, ink, under = true } = {}) {
  const N = P.map((p, i) => {
      const a = P[Math.max(0, i - 1)],
        c = P[Math.min(P.length - 1, i + 1)],
        l = Math.hypot(c[0] - a[0], c[1] - a[1]) || 1;
      return [-(c[1] - a[1]) / l, (c[0] - a[0]) / l];
    }),
    at = (i, d, h) => [P[i][0] + N[i][0] * d, y + h, P[i][1] + N[i][1] * d];
  let run = 0;
  for (let i = 0; i + 1 < P.length; i++) {
    const l = Math.hypot(P[i + 1][0] - P[i][0], P[i + 1][1] - P[i][1]),
      U = [run, run + l],
      strip = (d0, h0, d1, h1, w) =>
        b.poly([at(i, d0, h0), at(i + 1, d0, h0), at(i + 1, d1, h1), at(i, d1, h1)], [[U[0], 0], [U[1], 0], [U[1], w], [U[0], w]]); // prettier-ignore
    ink?.(0);
    b.poly([at(i, half, 0), at(i + 1, half, 0), at(i + 1, -half, 0), at(i, -half, 0)], [[-half, U[0]], [-half, U[1]], [half, U[1]], [half, U[0]]].map(([p, q]) => [q, p])); // prettier-ignore
    ink?.(1);
    strip(half, -deep * 0.55, half, rim, deep);
    strip(-half, rim, -half, -deep * 0.55, deep);
    if (rim > 0.2) {
      strip(half - 0.25, rim, half - 0.25, 0, rim);
      strip(-half + 0.25, 0, -half + 0.25, rim, rim);
      strip(half, rim, half - 0.25, rim, 0.25);
      strip(-half + 0.25, rim, -half, rim, 0.25);
    }
    if (under) {
      const k = half * 0.55;
      strip(k, -deep, half, -deep * 0.55, half - k);
      strip(-half, -deep * 0.55, -k, -deep, half - k);
      strip(-k, -deep, k, -deep, k * 2);
    }
    run += l;
  }
  // blunt ends
  for (const [i, s] of [
    [0, 1],
    [P.length - 1, -1],
  ]) {
    // prettier-ignore
    const V = [at(i, half, -deep * 0.55), at(i, half, 0), at(i, -half, 0), at(i, -half, -deep * 0.55), at(i, -half * 0.55, -deep), at(i, half * 0.55, -deep)]; // prettier-ignore
    b.poly(s > 0 ? V.reverse() : V);
  }
  return b;
}
