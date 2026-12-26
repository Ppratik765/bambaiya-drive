// Head of the reclining figure: an oval face with lowered eyes and a smile, tight curls, the flame above. About five metres high.
import { Q } from './mesh.js';
// height above the chin, half width, depth to the front, depth to the back
const FORM = [
  [-0.12, 0.3, 0.62, 0.3], [0.06, 0.72, 1.06, 0.6], [0.4, 1.04, 1.27, 0.95], [0.95, 1.36, 1.38, 1.3], [1.6, 1.53, 1.42, 1.5], [2.35, 1.6, 1.44, 1.62],
  [2.95, 1.56, 1.38, 1.6], [3.45, 1.34, 1.18, 1.4], [3.82, 0.98, 0.9, 1.04], [4.02, 0.8, 0.76, 0.84], [4.4, 0.74, 0.72, 0.74], [4.7, 0.5, 0.5, 0.5], [4.86, 0.26, 0.26, 0.26],
]; // prettier-ignore
const bell = (x, s) => Math.exp(-((x / s) ** 2)),
  step = (a, b, x) => {
    const t = Math.min(1, Math.max(0, (x - a) / (b - a)));
    return t * t * (3 - 2 * t);
  };
function form(t) {
  let i = 0;
  while (i < FORM.length - 2 && t > FORM[i + 1][0]) i++;
  const [a, b, c, d] = [FORM[Math.max(i - 1, 0)], FORM[i], FORM[i + 1], FORM[Math.min(i + 2, FORM.length - 1)]],
    h = c[0] - b[0],
    s = Math.min(1, Math.max(0, (t - b[0]) / h));
  // smooth curve through all sections
  return [1, 2, 3].map((k) => {
    const m0 = ((c[k] - a[k]) / (c[0] - a[0] || 1)) * h,
      m1 = ((d[k] - b[k]) / (d[0] - b[0] || 1)) * h;
    return b[k] * (1 + 2 * s) * (1 - s) ** 2 + m0 * s * (1 - s) ** 2 + c[k] * s * s * (3 - 2 * s) + m1 * s * s * (s - 1);
  });
}
// what stands out from the plain oval at x (to the side) and t (up)
function relief(x, t) {
  const a = Math.abs(x),
    w = 0.13 + 0.13 * step(2.2, 1.5, t);
  let h = (0.1 + 0.36 * step(2.45, 1.5, t)) * bell(x, w) * step(1.3, 1.46, t) * step(2.75, 2.3, t); // nose
  h += 0.12 * bell(a - 0.24, 0.12) * bell(t - 1.52, 0.12); // its wings
  h -= 0.13 * bell(a - 0.6, 0.36) * bell(t - 2.36, 0.17); // hollow under the brow
  h += 0.12 * bell(a - 0.63, 0.34) * bell(t - 2.1, 0.17); // lid
  h += 0.1 * bell(a - 0.72, 0.4) * bell(t - 1.35, 0.4); // cheek
  h += 0.13 * bell(x, 0.5) * bell(t - 1.0, 0.24); // mouth
  h -= 0.05 * bell(x, 0.4) * bell(t - 0.7, 0.1);
  return h + 0.11 * bell(x, 0.34) * bell(t - 0.42, 0.24); // chin
}
// point of the head at angle f round its axis (0 = forward) and height t, lifted by o
function skin(f, t, o = 0) {
  const [w, z0, z1] = form(t),
    x = Math.sin(f) * w,
    c = Math.cos(f);
  return [x + Math.sin(f) * o, t, c * (c > 0 ? z0 : z1) + c * o + (c > 0 ? relief(x, t) * Math.min(1, c * 2.5) : 0)];
}
// the same for a point given by its distance x from the middle of the face
const at = (x, t, o = 0) => skin(Math.asin(Math.max(-1, Math.min(1, x / form(t)[0]))), t, o);
const hairline = (f) => 3.02 - 0.95 * step(0.75, 1.5, Math.abs(f)) - 1.1 * step(1.6, 2.6, Math.abs(f)) - 0.1 * bell(f, 0.2);
// drawn in a frame of its own: x to the side, y from chin to crown, z forward
export function head(g, M) {
  const gold = () => g.ink(0xffffff, ...M),
    N = 40,
    // finer steps over the face than behind it
    F = Array.from({ length: N + 1 }, (_, i) => {
      const s = (i / N) * 2 - 1;
      return Math.PI * (0.52 * s + 0.48 * s * s * s);
    });
  const normal = (f, t) => {
    const e = 0.02,
      a = skin(f + e, t),
      b = skin(f - e, t),
      c = skin(f, t + e),
      d = skin(f, t - e),
      u = [a[0] - b[0], a[1] - b[1], a[2] - b[2]],
      v = [c[0] - d[0], c[1] - d[1], c[2] - d[2]];
    return [u[1] * v[2] - u[2] * v[1], u[2] * v[0] - u[0] * v[2], u[0] * v[1] - u[1] * v[0]];
  };
  const patch = (rows, lo, hi, o) => {
    const T = (f, k) => lo(f) + (hi(f) - lo(f)) * (k / rows),
      P = F.map((f) => Array.from({ length: rows + 1 }, (_, k) => [skin(f, T(f, k), o), normal(f, T(f, k)), [f * 1.5, T(f, k)]]));
    for (let i = 0; i < N; i++)
      for (let k = 0; k < rows; k++) {
        const q = [P[i][k], P[i + 1][k], P[i + 1][k + 1], P[i][k + 1]];
        g.quad(...q.map((p) => p[0]), { N: q.map((p) => p[1]), U: q.map((p) => p[2]), E: false });
      }
  };
  gold();
  patch(26, () => -0.12, hairline, 0);
  // curls: the shader draws them where p is set
  g.ink(0xffffff, M[0], M[1], 1, M[3]);
  patch(9, hairline, () => 4.86, 0.05);
  gold();
  g.loft([[0.3, 4.8], [0.36, 4.95], [0.3, 5.12], [0.2, 5.3], [0.24, 5.5], [0.13, 5.85], [0, 6.5]], 12); // prettier-ignore
  const line = (P, seg = 5) => g.tube(P, seg);
  line(
    F.filter((_, i) => i % 2 === 0).map((f) => [...skin(f, hairline(f), 0.04), 0.06]),
    5,
  );
  for (const s of [1, -1]) {
    // brows spring from the bridge of the nose in one line
    line([[0.13, 2.28, 0.02], [0.2, 2.5, 0.045], [0.42, 2.68, 0.055], [0.7, 2.71, 0.055], [0.98, 2.58, 0.045], [1.22, 2.36, 0]].map(([x, t, r]) => [...at(s * x, t, 0.01), r])); // prettier-ignore
    // lid, and under it a sliver of pearl with the dark of the eye
    const E = Array.from({ length: 15 }, (_, i) => i / 14),
      lid = (e) => 2.02 - 0.1 * Math.sin(Math.PI * e) + 0.02 * e,
      open = (e) => lid(e) - 0.105 * Math.sin(Math.PI * Math.min(1, e * 1.05)) ** 0.8,
      X = (e) => s * (0.27 + 0.8 * e);
    line(E.map((e) => [...at(X(e), lid(e) + 0.02, 0.03), 0.055 * Math.sin(Math.PI * (0.08 + 0.84 * e))])); // prettier-ignore
    for (let i = 0; i < 14; i++) {
      const [a, b] = s > 0 ? [E[i], E[i + 1]] : [E[i + 1], E[i]];
      g.ink(i > 4 && i < 9 ? 0x2c1a10 : 0xd9cdb2, Q.plain, 0.4);
      g.quad(at(X(a), open(a), 0.012), at(X(b), open(b), 0.012), at(X(b), lid(b), 0.03), at(X(a), lid(a), 0.03), { E: false });
    }
    gold();
    line(E.map((e) => [...at(X(e), open(e) - 0.01, 0.01), 0.022 * Math.sin(Math.PI * (0.08 + 0.84 * e))]), 4); // prettier-ignore
    // long ears whose lobes reach the jaw
    const ear = (y, o, z, r) => [s * (form(Math.max(y, 0.9))[0] + o), y, z, r];
    line([ear(1.75, 0.0, 0.25, 0.06), ear(2.2, 0.06, 0.3, 0.1), ear(2.62, 0.12, 0.05, 0.11), ear(2.5, 0.2, -0.3, 0.11), ear(1.9, 0.2, -0.36, 0.11), ear(1.2, 0.16, -0.16, 0.12), ear(0.45, 0.2, 0.0, 0.15), ear(-0.1, 0.2, 0.06, 0.12), ear(-0.2, 0.2, 0.06, 0)], 6); // prettier-ignore
    line([ear(2.35, 0.02, 0, 0.16), ear(1.8, 0.04, -0.06, 0.2), ear(1.1, 0.06, 0, 0.1), ear(0.7, 0.1, 0.02, 0.02)], 5);
  }
  // lips, turned up at the ends
  const S = Array.from({ length: 11 }, (_, i) => i / 5 - 1);
  line(S.map((x) => [...at(x * 0.52, 1.125 + 0.1 * x * x + 0.035 * bell(Math.abs(x) - 0.22, 0.14), 0.075), 0.08 * (1 - Math.abs(x) ** 3) + 0.012]), 6); // prettier-ignore
  line(S.map((x) => [...at(x * 0.42, 0.93 + 0.13 * x * x, 0.03), 0.085 * (1 - Math.abs(x) ** 2.5) + 0.01]), 6); // prettier-ignore
  g.ink(0x3a1d10, Q.plain, 0.2);
  line(S.map((x) => [...at(x * 0.56, 1.025 + 0.13 * x * x, 0.075 * (1 - x * x) + 0.02), 0.014]), 3); // prettier-ignore
  return g;
}
