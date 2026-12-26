// Thai gable roofs in steep hollow panels that overlap like scales, with gilded bargeboards, flame fins, curled ends and tall finials.
// Frame: x along the ridge, y up. Colours: tile the glazed field, gable the ground of the carved pediment.
import { S } from './mason.js';
const GOLD = 0xe2ab45,
  RED = 0x6e1712;
// half a cross-section, from the eave upwards: two panels, the upper one lapping over the lower
const panels = (w, h) => [
  [w, 0, w * 0.5, h * 0.31, 1.22],
  [w * 0.56, h * 0.36, 0, h, 1.14],
];
const line = ([z0, y0, z1, y1, k], n) =>
  Array.from({ length: n + 1 }, (_, i) => {
    const t = i / n;
    return [z0 + (z1 - z0) * t, y0 + (y1 - y0) * Math.pow(t, k)];
  });
// one roof from x0 to x1, eaves at half width w and height y, ridge h above them. e0, e1: does that end show a gable (false where it runs under a higher roof)
export function gable(b, { x0, x1, w, y, h, e0 = true, e1 = true, tile, back = 0.45, field = 0x7a1a12, horn = 1, wall = 0 }) {
  const f = b.fine,
    n = f ? 5 : 2,
    Q = panels(w, h),
    L = Q.map((q) => line(q, n));
  for (const s of [1, -1]) {
    b.ink(tile, S.tile).shade(1);
    let v0 = 0;
    for (const P of L) {
      const D = [0];
      for (let i = 1; i <= n; i++) D.push(D[i - 1] + Math.hypot(P[i][0] - P[i - 1][0], P[i][1] - P[i - 1][1]));
      const N = P.map((_, i) => {
        const a = P[Math.max(0, i - 1)],
          c = P[Math.min(n, i + 1)],
          l = Math.hypot(c[0] - a[0], c[1] - a[1]);
        return [0, (a[0] - c[0]) / l, (s * (c[1] - a[1])) / l];
      });
      for (let i = 0; i < n; i++) {
        const a = [x0, y + P[i][1], s * P[i][0]],
          c = [x1, y + P[i][1], s * P[i][0]],
          d = [x1, y + P[i + 1][1], s * P[i + 1][0]],
          e = [x0, y + P[i + 1][1], s * P[i + 1][0]],
          U = (x, j) => [s * x, v0 + D[j]];
        s > 0
          ? b.quad(a, c, d, e, [U(x0, i), U(x1, i), U(x1, i + 1), U(x0, i + 1)], [N[i], N[i], N[i + 1], N[i + 1]])
          : b.quad(c, a, e, d, [U(x1, i), U(x0, i), U(x0, i + 1), U(x1, i + 1)], [N[i], N[i], N[i + 1], N[i + 1]]);
      }
      if (f) {
        // edge of the tiles: a pale fascia with a gilt line, and the red boarding under the overhang
        const [z, q] = P[0];
        b.ink(GOLD, S.gold).box((x0 + x1) / 2, y + q - 0.2, s * (z - 0.05), x1 - x0, 0.2, 0.12, 1, 'ewt');
        b.ink(RED, S.smooth).shade(0.45);
        const a = [x0, y + q - 0.18, s * z],
          c = [x1, y + q - 0.18, s * z],
          d = [x1, y + q - 0.05, s * (z - w * 0.2)],
          e = [x0, y + q - 0.05, s * (z - w * 0.2)];
        s > 0 ? b.quad(c, a, e, d) : b.quad(a, c, d, e);
        b.shade(1).ink(tile, S.tile);
      }
      v0 += D[n] + 0.4;
    }
  }
  if (f) b.ink(0xe9dcc0, S.smooth).box((x0 + x1) / 2, y + h - 0.06, 0, x1 - x0, 0.3, 0.34, 0.6, 'ewb');
  for (const [on, x, d] of [
    [e0, x0, -1],
    [e1, x1, 1],
  ])
    if (on) end(b, { x, d, w, y, h, L, back, field, horn, wall });
}
function end(b, { x, d, w, y, h, L, back, field, horn, wall }) {
  const f = b.fine,
    k = Math.max(0.6, Math.min(1.25, h / 6)) * horn;
  // the pediment, set back under the bargeboards
  const O = [
    [-w * 0.94, -0.02 - wall],
    [w * 0.94, -0.02 - wall],
  ];
  for (const P of L) for (const [z, q] of P) O.push([z * 0.985, q - 0.06]);
  for (const P of [...L].reverse()) for (const [z, q] of [...P].reverse()) if (z > 0.01) O.push([-z * 0.985, q - 0.06]);
  b.push().frame([x - d * back, y, 0], [0, 0, -d], [0, 1, 0], [d, 0, 0]);
  b.ink(field, S.carve).plate(O, [], 0, -0.1);
  b.pop();
  // bargeboards
  const T = 0.3,
    H = 0.4 * Math.max(0.8, k);
  b.ink(GOLD, S.gold);
  for (const s of [1, -1])
    for (const P of L) {
      const up = P.map((_, i) => {
        const a = P[Math.max(0, i - 1)],
          c = P[Math.min(P.length - 1, i + 1)],
          l = Math.hypot(c[0] - a[0], c[1] - a[1]);
        return [(c[1] - a[1]) / l, (a[0] - c[0]) / l];
      });
      const at = (i, q, o) => [x + d * o, y + P[i][1] + up[i][1] * q, s * (P[i][0] + up[i][0] * q)];
      for (let i = 0; i + 1 < P.length; i++) {
        const q = (o1, a, o2, c) => {
          const A = [at(i, a, o1), at(i + 1, a, o1), at(i + 1, c, o2), at(i, c, o2)];
          s * d > 0 ? b.quad(...A) : b.quad(...A.reverse());
        };
        q(T / 2, -0.12, T / 2, H);
        if (f) q(T / 2, H, -T / 2, H);
        if (f) q(-T / 2, H, -T / 2, -0.12);
      }
      if (!f) continue;
      // the curled tail at the foot of each panel
      const [z, q] = P[0],
        c = (a, e) => [x, y + q + e * k, s * (z + a * k)];
      b.tube(
        [c(-0.1, 0), c(0.32, -0.02), c(0.66, 0.2), c(0.7, 0.62), c(0.52, 1.0), c(0.62, 1.4)],
        (t) => (0.17 - 0.15 * t) * k,
        5,
      );
      // flame fins
      b.small((t) => {
        t.ink(GOLD, S.gold);
        for (let i = 0; i + 1 < P.length; i++) {
          const l = Math.hypot(P[i + 1][0] - P[i][0], P[i + 1][1] - P[i][1]),
            m = Math.max(1, Math.round(l / 0.42));
          for (let j = 0; j < m; j++) {
            const g = (u, v) => {
              const e = (j + u) / m,
                A = at(i, H + v, 0),
                B = at(i + 1, H + v, 0);
              return A.map((r, n) => r + (B[n] - r) * e);
            };
            t.tri(g(0.05, -0.02), g(0.85, -0.02), g(0.95, 0.42 * k));
          }
        }
      });
    }
  // the tall finial at the peak: neck, breast and beak of a stylised bird
  const c = (a, e) => [x + d * a * k, y + h + e * k, 0];
  b.ink(GOLD, S.gold);
  if (f)
    b.tube(
      [c(-0.1, 0.1), c(0.16, 0.6), c(0.42, 1.05), c(0.32, 1.5), c(0.1, 1.95), c(0.16, 2.5), c(0.42, 3.1)],
      (t) => (0.24 * (1 - t) + 0.03 + 0.07 * Math.exp(-(((t - 0.33) / 0.12) ** 2))) * k,
      6,
    ).rod(c(0.38, 1.1), c(0.8, 1.3), 0.11 * k, 0.01, 5);
  else b.rod(c(0, 0), c(0.3, 2.9), 0.2 * k, 0.03, 4);
}
// Roofs in tiers: the highest in the middle, each following one lower and longer. o: L, w, y, h of the top tier; tiers: [[longer at each end, lower by], ...]
export function tiers(b, o) {
  let { L, y } = o;
  const T = [[0, 0], ...(o.tiers || [])],
    { e0 = true, e1 = true } = o;
  T.forEach(([dl, dy], i) => {
    y -= dy;
    const next = L + dl * 2,
      G = { ...o, y, w: o.w + i * 0.12 };
    if (i === 0) gable(b, { ...G, x0: -L / 2, x1: L / 2, e0, e1 });
    else {
      if (e1) gable(b, { ...G, x0: L / 2 - 0.4, x1: next / 2, e0: false, e1: true });
      if (e0) gable(b, { ...G, x0: -next / 2, x1: -L / 2 + 0.4, e0: true, e1: false });
    }
    L = next;
  });
  return y;
}
