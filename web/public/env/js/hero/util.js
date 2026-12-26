// Small helpers shared by the kit.
export const v = (x) => ({ value: x });
// seeded random numbers: r() -> 0..1, with a few conveniences
export function rnd(seed) {
  let s = (Math.floor(Math.abs(seed) * 7919.31) ^ 0x9e3779b9) >>> 0;
  const r = () => {
    s = (s + 0x6d2b79f5) >>> 0;
    let t = s;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
  r.in = (a, b) => a + (b - a) * r();
  r.int = (a, b) => a + Math.floor(r() * (b - a + 1));
  r.pick = (l) => l[Math.floor(r() * l.length)];
  r.is = (p) => r() < p;
  return r;
}
export const clamp = (x, a, b) => Math.max(a, Math.min(b, x));
export const mix = (a, b, t) => a + (b - a) * t;
export const area2 = (P) => {
  let A = 0;
  for (let i = 0; i < P.length; i++) {
    const a = P[i],
      b = P[(i + 1) % P.length];
    A += a[0] * b[1] - b[0] * a[1];
  }
  return A;
};
export const ccw = (P) => (area2(P) < 0 ? [...P].reverse() : P);
// drop repeated and collinear points
export function tidy(P, tol = 0.05) {
  const Q = P.filter((p, i) => Math.hypot(p[0] - P[(i + 1) % P.length][0], p[1] - P[(i + 1) % P.length][1]) > tol);
  return Q.length > 3
    ? Q.filter((p, i) => {
        const a = Q[(i + Q.length - 1) % Q.length],
          b = Q[(i + 1) % Q.length],
          l = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1;
        return Math.abs((b[0] - a[0]) * (p[1] - a[1]) - (b[1] - a[1]) * (p[0] - a[0])) / l > tol * 0.6;
      })
    : Q;
}
// move an outline inwards by d metres (outwards when negative); corners are mitred
export function inset(P, d) {
  const n = P.length;
  return P.map((p, i) => {
    const a = P[(i + n - 1) % n],
      b = P[(i + 1) % n];
    let ax = p[0] - a[0],
      ay = p[1] - a[1],
      bx = b[0] - p[0],
      by = b[1] - p[1];
    const la = Math.hypot(ax, ay) || 1,
      lb = Math.hypot(bx, by) || 1;
    ax /= la;
    ay /= la;
    bx /= lb;
    by /= lb;
    let nx = -ay - by,
      ny = ax + bx;
    const l = nx * nx + ny * ny;
    if (l < 0.05) return [p[0] - ay * d, p[1] + ax * d];
    const k = Math.min(2 / l, 3);
    return [p[0] + nx * d * k, p[1] + ny * d * k];
  });
}
export function insideP(P, x, y) {
  let c = false;
  for (let i = 0, j = P.length - 1; i < P.length; j = i++) {
    const [a, b] = P[i],
      [p, q] = P[j];
    if (b > y !== q > y && x < ((p - a) * (y - b)) / (q - b) + a) c = !c;
  }
  return c;
}
export function edgeDist(P, x, y) {
  let m = 1e9;
  for (let i = 0; i < P.length; i++) {
    const a = P[i],
      b = P[(i + 1) % P.length],
      dx = b[0] - a[0],
      dy = b[1] - a[1],
      t = clamp(((x - a[0]) * dx + (y - a[1]) * dy) / (dx * dx + dy * dy || 1), 0, 1);
    m = Math.min(m, Math.hypot(x - a[0] - dx * t, y - a[1] - dy * t));
  }
  return m;
}
// rectangle that fits an outline along its longest side: { x, y, L, W, a } with a the angle of the length from east
export function box(P) {
  let best = 0,
    a = 0;
  const A = new Map();
  for (let i = 0; i < P.length; i++) {
    const p = P[i],
      q = P[(i + 1) % P.length],
      l = Math.hypot(q[0] - p[0], q[1] - p[1]);
    let t = Math.atan2(q[1] - p[1], q[0] - p[0]) % (Math.PI / 2);
    if (t < 0) t += Math.PI / 2;
    const k = Math.round(t * 30),
      s = (A.get(k) || 0) + l;
    A.set(k, s);
    if (s > best) {
      best = s;
      a = t;
    }
  }
  const c = Math.cos(a),
    s = Math.sin(a);
  let x0 = 1e9,
    x1 = -1e9,
    y0 = 1e9,
    y1 = -1e9;
  for (const [x, y] of P) {
    const X = x * c + y * s,
      Y = -x * s + y * c;
    x0 = Math.min(x0, X);
    x1 = Math.max(x1, X);
    y0 = Math.min(y0, Y);
    y1 = Math.max(y1, Y);
  }
  const X = (x0 + x1) / 2,
    Y = (y0 + y1) / 2,
    o = { x: X * c - Y * s, y: X * s + Y * c, L: x1 - x0, W: y1 - y0, a };
  if (o.W > o.L) {
    [o.L, o.W] = [o.W, o.L];
    o.a += Math.PI / 2;
  }
  return o;
}
// corners of a rectangle, counter-clockwise
export const rect = (x, y, L, W, a = 0) => {
  const c = Math.cos(a),
    s = Math.sin(a);
  return [
    [-L / 2, -W / 2],
    [L / 2, -W / 2],
    [L / 2, W / 2],
    [-L / 2, W / 2],
  ].map(([p, q]) => [x + p * c - q * s, y + p * s + q * c]);
};
// part of an outline with a*x + b*y >= c
export function cut(P, a, b, c) {
  const o = [];
  for (let i = 0; i < P.length; i++) {
    const p = P[i],
      q = P[(i + 1) % P.length],
      d = a * p[0] + b * p[1] - c,
      e = a * q[0] + b * q[1] - c;
    if (d >= 0) o.push(p);
    if (d >= 0 !== e >= 0) o.push([p[0] + ((q[0] - p[0]) * d) / (d - e), p[1] + ((q[1] - p[1]) * d) / (d - e)]);
  }
  return o;
}
export const arc = (x, y, r, a0, a1, n = 16) =>
  Array.from({ length: n + 1 }, (_, i) => {
    const a = a0 + ((a1 - a0) * i) / n;
    return [x + Math.cos(a) * r, y + Math.sin(a) * r];
  });
export const circle = (x, y, r, n = 32) => arc(x, y, r, 0, 2 * Math.PI, n).slice(0, n);
