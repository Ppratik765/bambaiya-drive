// The cusped arches over niches and doorways, the pointed leaves on the shoulders of the corn-cob tops, and the raised flowers:
// what stands out of the porcelain skin far enough to be seen against the sky.
import { K } from './skin.js';
import { redented } from './clay.js';
const LIME = 0xe6e2d6,
  { PI, cos, sin, hypot, max, abs, round } = Math;
export const GLAZES = [0x4f7a58, 0x3f5f8c, 0xa67c38, 0x96503f, 0x3f746c]; // celadon, cobalt, ochre, coral, turquoise
// half of the outline, from the foot to the tip, as shares of half-width and rise: two shoulders, then the flame
const CUSPS = [[1, 0], [1.06, 0.1], [1.0, 0.23], [0.85, 0.3], [0.86, 0.4], [0.76, 0.53], [0.58, 0.6], [0.57, 0.68], [0.43, 0.8], [0.22, 0.89], [0.08, 1.0], [0, 1.22]]; // prettier-ignore
// from the left foot over the tip to the right one
const outline = (w, y, rise, fine) => {
  const H = fine ? CUSPS : CUSPS.filter((_, i) => i !== 1 && i !== 4 && i !== 7 && i !== 10);
  return [...H.map(([a, b]) => [-a * w, y + b * rise]), ...H.slice(0, -1).reverse().map(([a, b]) => [a * w, y + b * rise])]; // prettier-ignore
};
const inset = (P, d) =>
  P.map((p, i) => {
    const a = P[max(0, i - 1)],
      b = P[i + 1] ?? p,
      l = hypot(b[0] - a[0], b[1] - a[1]) || 1;
    return [p[0] + ((b[1] - a[1]) / l) * d, p[1] - ((b[0] - a[0]) / l) * d];
  });
// one leaf of glazed china standing on (x, y), pointing along (u, v)
const leaf = (b, x, y, z, u, v, w, h, c, lean = 0) => {
  b.ink(c, K.chip, 0.3);
  b.tri([x - v * w * 0.5, y + u * w * 0.5, z], [x + v * w * 0.5, y - u * w * 0.5, z], [x + u * h, y + v * h, z + lean], 1);
};
// raised flower: eight petals tilted out of the plane round a boss
export function rosette(b, x, y, z, R, c) {
  const n = 8;
  for (let i = 0; i < n; i++) {
    const a = (i / n) * 2 * PI,
      d = (0.92 * PI) / n,
      p = (r, t, h) => [x + cos(t) * r, y + sin(t) * r, z + h];
    b.ink(i % 2 ? c : LIME, K.chip, 0.6);
    b.tri(p(R * 0.62, a - d, 0.12 * R), p(R * 0.62, a + d, 0.12 * R), p(R, a, 0.02 * R));
    b.tri(p(R * 0.62, a + d, 0.12 * R), p(R * 0.62, a - d, 0.12 * R), p(R * 0.1, a, 0.2 * R));
  }
  b.push()
    .move(x, y, z)
    .tilt(PI / 2);
  b.ink(0xc98f35, K.figure, 0.3).rev([[0.27 * R, 0.1 * R], [0.24 * R, 0.24 * R], [0.12 * R, 0.33 * R], [0.01, 0.34 * R]], 7); // prettier-ignore
  b.pop();
}
// Arch facing +z. w: half-width at the foot, y: foot, rise: height of its shoulders, z: its face, band: width of the ring,
// t: how far it stands out, flames: size of the leaves along its back, fill: ground of the pediment ('none' leaves it open)
export function arch(b, o, near) {
  const { w, y, rise, z, band = 0.4, t = 0.3, flames = 0.36, seed = 0.2, fill = K.mosaic, flower = 0, fine = true } = o,
    P = outline(w, y, rise, near && fine),
    I = inset(P, band),
    n = P.length;
  if (!near) {
    b.ink(LIME, K.mosaic, seed).plate(P, z, 0);
    return;
  }
  let L = 0;
  const S = P.map((p, i) => (L += i ? hypot(p[0] - P[i - 1][0], p[1] - P[i - 1][1]) : 0));
  for (let i = 0; i < n - 1; i++) {
    const [a, c, d, f] = [I[i], I[i + 1], P[i + 1], P[i]],
      m = (p, q, k) => [p[0] + (q[0] - p[0]) * k, p[1] + (q[1] - p[1]) * k],
      uv = { u: [S[i] - L / 2, S[i + 1] - L / 2], hw: L / 2 };
    // ring: a jewelled fillet, a white roll standing proud on its outer edge
    const e = m(a, f, 0.72),
      g = m(c, d, 0.72);
    b.ink(LIME, K.jewel, seed).quad([...a, z], [...c, z], [...g, z], [...e, z], 0.92, { ...uv, bh: band * 0.72 });
    b.ink(LIME, K.lime).quad([...e, z], [...g, z], [...d, z + 0.12 * band + 0.03], [...f, z + 0.12 * band + 0.03]);
    b.quad([...f, z + 0.12 * band + 0.03], [...d, z + 0.12 * band + 0.03], [...d, z - t], [...f, z - t], 0.85);
    if (fill === 'none') b.quad([...c, z], [...a, z], [...a, z - t], [...c, z - t], 0.6);
  }
  if (fill !== 'none') b.ink(LIME, fill, seed + 0.3).plate(I, z - t * 0.55, 0);
  // flames along the back, the tallest near the tip
  if (flames) {
    const k = round(L / (flames * 0.72));
    for (let j = 0; j < k; j++) {
      const s = ((j + 0.5) / k) * L;
      let i = 0;
      while (i < n - 2 && S[i + 1] < s) i++;
      const q = (s - S[i]) / (S[i + 1] - S[i]),
        x = P[i][0] + (P[i + 1][0] - P[i][0]) * q,
        h = P[i][1] + (P[i + 1][1] - P[i][1]) * q,
        l = hypot(P[i + 1][0] - P[i][0], P[i + 1][1] - P[i][1]),
        u = -(P[i + 1][1] - P[i][1]) / l,
        v = (P[i + 1][0] - P[i][0]) / l + 0.75,
        r = hypot(u, v),
        big = flames * (0.8 + (0.5 * (h - y)) / rise);
      leaf(b, x, h - 0.03, z - t * 0.35, u / r, v / r, big * 0.78, big, GLAZES[j % 2 ? 0 : (j >> 1) % 2 ? 2 : 1]);
    }
  }
  // serpents' heads rearing at both feet
  const g = flames * 1.5;
  if (flames)
    for (const s of [1, -1]) {
      b.ink(0x5f9470, K.figure, 0.4);
      b.limb([s * w * 0.96, y + 0.1 * g, z], [s * (w + 0.42 * g), y - 0.06 * g, z + 0.06], 0.2 * g, 0.17 * g, 5, 0.7);
      b.limb([s * (w + 0.42 * g), y - 0.06 * g, z + 0.06], [s * (w + 0.66 * g), y + 0.72 * g, z + 0.08], 0.17 * g, 0.09 * g, 5, 0.7); // prettier-ignore
      b.limb([s * (w + 0.66 * g), y + 0.72 * g, z + 0.08], [s * (w + 0.5 * g), y + 1.35 * g, z + 0.06], 0.1 * g, 0.01, 4, 0.6); // prettier-ignore
    }
  if (flower) rosette(b, 0, y + rise * 0.47, z - t * 0.5, flower, 0xb9614f);
}
// pointed leaves standing on the folds of a corn-cob tier. s: scale of the plan, y: their foot, h: height
export function shoulders(b, plan, s, y, h, turn = 0) {
  const P = redented(plan.r, plan.f, plan.n, 0, s),
    n = P.length;
  for (let i = 0; i < n; i++) {
    const a = P[i],
      c = P[(i + 1) % n],
      l = hypot(c[0] - a[0], c[1] - a[1]),
      nx = -(c[1] - a[1]) / l,
      nz = (c[0] - a[0]) / l,
      k = l > 1.9 * plan.f * s ? 3 : 0;
    // on the flat of every side, three in a row
    for (let j = 0; j < k; j++) {
      const q = (j + 0.5) / k,
        x = a[0] + (c[0] - a[0]) * q,
        z = a[1] + (c[1] - a[1]) * q,
        w = (l / k) * 0.42,
        tx = (c[0] - a[0]) / l,
        tz = (c[1] - a[1]) / l,
        up = j === 1 ? h * 1.15 : h;
      b.ink(GLAZES[(turn + j) % 2 ? 0 : 3], K.chip, 0.2);
      b.tri([x - tx * w + nx * 0.05, y, z - tz * w + nz * 0.05], [x + tx * w + nx * 0.05, y, z + tz * w + nz * 0.05], [x + nx * 0.16, y + up, z + nz * 0.16]); // prettier-ignore
    }
    if (!a[2]) continue;
    // on a corner, folded round it
    const p = P[(i + n - 1) % n],
      m = hypot(a[0] - p[0], a[1] - p[1]),
      e = Math.min(0.42, 0.86 * m, 0.86 * l),
      d1 = [(p[0] - a[0]) / m, (p[1] - a[1]) / m],
      d2 = [(c[0] - a[0]) / l, (c[1] - a[1]) / l],
      ox = -(d1[0] + d2[0]) * 0.055,
      oz = -(d1[1] + d2[1]) * 0.055,
      tip = [a[0] + ox * 2.6, y + h, a[1] + oz * 2.6],
      mid = [a[0] + ox, y, a[1] + oz];
    b.ink(GLAZES[(turn + (i >> 1)) % 3], K.chip, 0.2);
    b.tri([a[0] + d1[0] * e + ox, y, a[1] + d1[1] * e + oz], mid, tip);
    b.tri(mid, [a[0] + d2[0] * e + ox, y, a[1] + d2[1] * e + oz], tip);
  }
}
