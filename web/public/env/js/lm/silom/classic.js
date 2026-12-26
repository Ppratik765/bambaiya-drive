// The classical orders of State Tower and of its unfinished twin: colossal columns, arcades, pediments, round corner bays with ring balconies.
// All of it is drawn with the Build kit in the frame of one wall: x along it, y up, z out of it.
import { Vector3 } from 'three';
import { len } from './masonry.js';
import { circle } from '../../hero/util.js';
const V = (x, y, z) => new Vector3(x, y, z);
export const wallFrame = (b, p, q, h = 0) => b.at(p[0], p[1], Math.atan2(q[1] - p[1], q[0] - p[0]), h);
const FLUTED = Array.from({ length: 20 }, (_, i) => {
  const a = (i / 20) * 2 * Math.PI,
    r = i % 2 ? 0.9 : 1;
  return [Math.cos(a) * r, -Math.sin(a) * r];
});
// one column at (x, z) of the current frame from y0 to y1, r at its foot
export function column(b, x, z, y0, y1, r, { shaft, stone, leaf, fine = true, plain = false }) {
  const cap = r * 2.1,
    top = y1 - cap - r * 0.35;
  if (!fine) return b.ink(...shaft).loft([[r, y0], [r * 0.88, y1]], 6, x, 0, z); // prettier-ignore
  if (plain) {
    // the small ones far above the street: a round shaft, a base and a bell
    b.ink(...stone).box(x, y0, z, r * 2.6, r * 0.7, r * 2.6);
    b.loft([[r, y0 + r * 0.7], [r * 0.86, top], [r * 1.36, top + cap]], 8, x, 0, z); // prettier-ignore
    b.box(x, top + cap, z, r * 2.9, r * 0.35, r * 2.9);
    return b;
  }
  b.ink(...stone).box(x, y0, z, r * 2.7, r * 0.4, r * 2.7);
  b.loft([[r * 1.28, y0 + r * 0.4], [r * 1.3, y0 + r * 0.7], [r * 1.06, y0 + r]], 9, x, 0, z); // prettier-ignore
  b.ink(...shaft).loft([[r, y0 + r], [r * 0.86, top]], FLUTED, x, 0, z); // prettier-ignore
  b.ink(...stone).loft([[r * 0.86, top], [r * 0.92, top + cap * 0.55], [r * 1.36, top + cap]], 9, x, 0, z); // prettier-ignore
  b.box(x, top + cap, z, r * 2.9, r * 0.35, r * 2.9);
  // two rows of acanthus leaves that bend outwards
  b.ink(...leaf);
  for (const [n, h, o, shift] of [
    [8, 0.5, 1.28, 0],
    [8, 0.92, 1.52, 0.5],
  ])
    // prettier-ignore
    for (let i = 0; i < n; i++) {
      const a = ((i + shift) / n) * 2 * Math.PI,
        [c, s] = [Math.cos(a), Math.sin(a)],
        w = r * 0.3,
        P = (d, y, k) => V(x + c * d * r - s * k * w, top + y * cap, z + s * d * r + c * k * w);
      b.quad(P(0.9, h - 0.5, 1), P(0.9, h - 0.5, -1), P(1.02, h - 0.08, -1), P(1.02, h - 0.08, 1));
      b.tri(P(1.02, h - 0.08, 1), P(1.02, h - 0.08, -1), P(o, h, 0));
    }
}
// an order of columns in front of the wall p -> q with a ledge under it and an entablature over it. bays: how many
export function order(b, p, q, y0, y1, bays, { r = 1.05, out = 1.5, ends = true, mats, fine = true }) {
  const L = len(p, q),
    w = L / bays,
    [stone] = [mats.stone];
  wallFrame(b, p, q);
  for (let i = ends ? 0 : 1; i <= (ends ? bays : bays - 1); i++)
    column(b, Math.min(L - r, Math.max(r, i * w)), out, y0, y1, r, { ...mats, fine });
  b.ink(...stone);
  const d = out + r * 1.7,
    c = (d + 0.3) / 2;
  if (!fine) return b.box(L / 2, y1, c, L + d, 3.2, d);
  b.box(L / 2, y0 - 0.9, c, L + 2 * d * 0.4, 0.9, d + 0.3); // ledge
  b.box(L / 2, y1, c - 0.25, L + 1, 1.5, d - 0.4) // architrave and frieze
    .box(L / 2, y1 + 1.5, c, L + 1.6, 0.35, d)
    .box(L / 2, y1 + 2.5, c + 0.35, L + 2.6, 0.45, d + 0.9)
    .box(L / 2, y1 + 2.95, c + 0.5, L + 3, 0.3, d + 1.3);
  dentils(b, 0, L, y1 + 1.85, d - 0.1, 0.62);
}
// a row of small blocks under a cornice, from x0 to x1
export function dentils(b, x0, x1, y, z, h, step = 1.9) {
  const n = Math.max(1, Math.round((x1 - x0) / step)),
    w = (x1 - x0) / n;
  for (let i = 0; i < n; i++) b.box(x0 + (i + 0.5) * w, y, z, w * 0.55, h, h);
}
// triangular gable over the middle of an order: c along the wall, half width, foot, height
export function pediment(b, p, q, c, half, y, H, out, { stone, dark, gilt }) {
  wallFrame(b, p, q);
  const T = (x0, x1, y0, y1, z) => b.tri(V(x0, y0, z), V(x1, y0, z), V((x0 + x1) / 2, y1, z));
  b.ink(...dark);
  T(c - half * 0.9, c + half * 0.9, y + 0.3, y + H * 0.9, out - 0.6);
  b.ink(...stone);
  // raking cornices, each a slanted beam
  for (const s of [-1, 1]) {
    const a = V(c + s * (half + 0.8), y, 0),
      e = V(c, y + H + 0.5, 0),
      t = 0.95,
      P = (v, dy, z) => V(v.x, v.y + dy, z),
      f = (A, B, C, D) => (s > 0 ? b.quad(B, A, D, C) : b.quad(A, B, C, D));
    f(P(a, 0, out), P(e, -t, out), P(e, 0, out), P(a, t * 0.55, out));
    f(P(a, t * 0.55, out), P(e, 0, out), P(e, 0, 0), P(a, t * 0.55, 0));
    f(P(a, 0, 0), P(e, -t, 0), P(e, -t, out), P(a, 0, out));
  }
  // wreath and rays in the field
  b.ink(...gilt).push().move(c, y + H * 0.36, out - 0.62).tilt(Math.PI / 2); // prettier-ignore
  b.loft([[H * 0.2, 0], [H * 0.24, 0.3], [H * 0.2, 0.42], [H * 0.15, 0.3], [H * 0.15, 0.1], [0.02, 0.22]], 20).pop(); // prettier-ignore
}
// a wall of round-headed openings from p to q: piers, arches, reveals `deep` metres into the building. The glass behind is left to the caller.
export function arcade(b, p, q, y0, y1, n, { pier = 1.7, sill = 1, deep = 1.3, seg = 8, over = 1.4, face, inner }) {
  const L = len(p, q),
    w = L / n,
    a = (w - pier) / 2,
    ys = y1 - over - a,
    lo = y0 + sill,
    U = (P) => P.map((v) => [v.x, v.y - y0]);
  wallFrame(b, p, q);
  const Q = (A, B, C, D) => b.quad(A, B, C, D, null, U([A, B, C, D]));
  for (let i = 0; i < n; i++) {
    const c = (i + 0.5) * w;
    b.ink(...face);
    for (const [x0, x1] of [[i * w, c - a], [c + a, (i + 1) * w]]) Q(V(x0, y0, 0), V(x1, y0, 0), V(x1, y1, 0), V(x0, y1, 0)); // prettier-ignore
    Q(V(c - a, y0, 0), V(c + a, y0, 0), V(c + a, lo, 0), V(c - a, lo, 0));
    const A = Array.from({ length: seg + 1 }, (_, k) => {
      const t = Math.PI - (k / seg) * Math.PI;
      return [c + Math.cos(t) * a, ys + Math.sin(t) * a];
    });
    for (let k = 0; k < seg; k++) Q(V(...A[k], 0), V(...A[k + 1], 0), V(A[k + 1][0], y1, 0), V(A[k][0], y1, 0));
    b.ink(...inner);
    for (let k = 0; k < seg; k++) Q(V(...A[k], -deep), V(...A[k + 1], -deep), V(...A[k + 1], 0), V(...A[k], 0));
    Q(V(c - a, lo, -deep), V(c - a, lo, 0), V(c - a, ys, 0), V(c - a, ys, -deep));
    Q(V(c + a, lo, 0), V(c + a, lo, -deep), V(c + a, ys, -deep), V(c + a, ys, 0));
    Q(V(c - a, lo, 0), V(c + a, lo, 0), V(c + a, lo, -deep), V(c - a, lo, -deep));
    // keystone and archivolt
    b.ink(...face).box(c, ys + a - 0.35, 0.14, 0.7, 1.15, 0.34);
    for (let k = 0; k < seg; k++) {
      const [e, f] = [A[k], A[k + 1]],
        g = ([x, y], m) => V(c + (x - c) * m, ys + (y - ys) * m, 0.16);
      Q(g(e, 1.01), g(f, 1.01), g(f, 1.16), g(e, 1.16));
    }
  }
}
// the round bays on the corners of a tower, bulging out of it on three quarters of a circle; dir: the way a corner points
export const cornerDir = (P, i) => {
  const n = P.length,
    p = P[i],
    u = (q) => [(q[0] - p[0]) / len(p, q), (q[1] - p[1]) / len(p, q)],
    [a, c] = [u(P[(i + n - 1) % n]), u(P[(i + 1) % n])];
  return Math.atan2(-a[1] - c[1], -a[0] - c[0]);
};
export const bay = (x, y, r, n) => circle(x, y, r, n);
// ring balcony round such a bay, looking along +x of its own frame; r: radius of the bay
const sector = (n, half) =>
  Array.from({ length: n }, (_, i) => {
    const a = -half + (2 * half * i) / (n - 1);
    return [Math.cos(a), -Math.sin(a)];
  });
export function ring(b, r, ink, { seg = 13, posts = 20, half = 2.2 } = {}) {
  const S = sector(seg, half),
    e = r + 1.15;
  b.ink(...ink).loft([[r + 0.45, -0.55], [e - 0.06, -0.12], [e, 0.05], [r - 0.2, 0.06]], S); // prettier-ignore
  b.loft([[e, 0.92], [e, 1.06], [e - 0.24, 1.06]], S); // prettier-ignore
  for (let i = 0; i < posts; i++) {
    const a = -half + ((i + 0.5) / posts) * 2 * half;
    b.loft([[0.055, 0.05], [0.1, 0.2], [0.095, 0.36], [0.05, 0.66], [0.08, 0.92]], 5, Math.cos(a) * (e - 0.12), 0, -Math.sin(a) * (e - 0.12)); // prettier-ignore
  }
}
export function ringFar(b, r, ink, bars, half = 2.2) {
  const S = sector(8, half),
    e = r + 1.15;
  b.ink(...ink).loft([[r + 0.45, -0.5], [e, 0.05], [r - 0.2, 0.06]], S); // prettier-ignore
  b.loft([[e, 0.92], [e, 1.06]], S); // prettier-ignore
  b.ink(...bars).loft([[e - 0.1, 0.05], [e - 0.1, 0.92]], S); // prettier-ignore
}
