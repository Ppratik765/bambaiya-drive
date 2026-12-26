// Small plan helpers shared by the buildings of the Ploenchit block.
// a local frame: u along angle a from (east, north), v to its left. at(u, v) -> [east, north]
export const frame = (E, N, a) => {
  const c = Math.cos(a),
    s = Math.sin(a),
    at = (u, v) => [E + u * c - v * s, N + u * s + v * c];
  at.a = a;
  at.poly = (P) => P.map(([u, v]) => at(u, v));
  return at;
};
// closed or open curve through points of any dimension; t in 0..1 runs over the points evenly
export function spline(K, closed = false) {
  const n = K.length,
    m = closed ? n : n - 1,
    g = (i) => (closed ? K[(i + n) % n] : K[Math.max(0, Math.min(n - 1, i))]);
  return (t) => {
    let x = closed ? (((t % 1) + 1) % 1) * m : Math.max(0, Math.min(1, t)) * m;
    const i = Math.min(m - 1, Math.floor(x)),
      f = x - i,
      [a, b, c, d] = [g(i - 1), g(i), g(i + 1), g(i + 2)];
    return b.map((_, j) => {
      const p = a[j], q = b[j], r = c[j], s = d[j]; // prettier-ignore
      return q + 0.5 * f * (r - p + f * (2 * p - 5 * q + 4 * r - s + f * (3 * (q - r) + s - p)));
    });
  };
}
// points along a curve f(t) -> [x, y, ...], spaced by equal length
export function evenly(f, t0, t1, step) {
  const N = 240,
    A = [];
  for (let i = 0; i <= N; i++) A.push(f(t0 + ((t1 - t0) * i) / N));
  const cum = [0];
  for (let i = 1; i <= N; i++) cum.push(cum[i - 1] + Math.hypot(A[i][0] - A[i - 1][0], A[i][1] - A[i - 1][1]));
  const L = cum[N],
    n = Math.max(1, Math.round(L / step)),
    out = [];
  let k = 1;
  for (let i = 0; i <= n; i++) {
    const s = (L * i) / n;
    while (k < N && cum[k] < s) k++;
    const w = (s - cum[k - 1]) / (cum[k] - cum[k - 1] || 1);
    out.push(A[k - 1].map((p, j) => p + (A[k][j] - p) * Math.max(0, Math.min(1, w))));
  }
  return out;
}
// rounded outline: every corner [u, v, r] replaced by an arc of radius r
export function rounded(P, n = 6) {
  const out = [];
  P.forEach((p, i) => {
    const r = p[2] || 0;
    if (!r) return out.push([p[0], p[1]]);
    const a = P[(i + P.length - 1) % P.length],
      b = P[(i + 1) % P.length],
      ua = [a[0] - p[0], a[1] - p[1]],
      ub = [b[0] - p[0], b[1] - p[1]],
      la = Math.hypot(...ua),
      lb = Math.hypot(...ub),
      cosA = (ua[0] * ub[0] + ua[1] * ub[1]) / (la * lb),
      h = Math.acos(cosA) / 2,
      d = Math.min(r / Math.tan(h), la * 0.49, lb * 0.49),
      R = d * Math.tan(h),
      s = [p[0] + (ua[0] / la) * d, p[1] + (ua[1] / la) * d],
      e = [p[0] + (ub[0] / lb) * d, p[1] + (ub[1] / lb) * d],
      bi = [ua[0] / la + ub[0] / lb, ua[1] / la + ub[1] / lb],
      lbi = Math.hypot(...bi),
      c = [p[0] + (bi[0] / lbi) * (R / Math.sin(h)), p[1] + (bi[1] / lbi) * (R / Math.sin(h))],
      a0 = Math.atan2(s[1] - c[1], s[0] - c[0]);
    let da = Math.atan2(e[1] - c[1], e[0] - c[0]) - a0;
    if (da > Math.PI) da -= 2 * Math.PI;
    if (da < -Math.PI) da += 2 * Math.PI;
    for (let j = 0; j <= n; j++) out.push([c[0] + Math.cos(a0 + (da * j) / n) * R, c[1] + Math.sin(a0 + (da * j) / n) * R]);
  });
  return out;
}
