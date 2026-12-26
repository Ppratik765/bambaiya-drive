// Things that point upwards: bell-shaped chedis, corn-cob prangs, and the many-tiered spires over halls and gates.
import { P, CUT, redent, ring, square, lerp } from './make.js';
const W = 0xffffff;
// little gabled dormer on one side of a tier: face at distance d, its roof runs back into the tier
function dormer(m, y, d, a, h, back, glass) {
  m.ink(glass, P.carve).face([-a, y, d], [a, y, d], [0, y + h, d], [[0, 0], [2 * a, 0], [a, h]], 2 * a, h, a / h); // prettier-ignore
  if (!m.fine) return;
  m.ink(W, P.gilt);
  m.quad([a * 1.1, y - 0.06 * h, d + 0.05], [a * 0.9, y, d - back], [0, y + h, d - back], [0, y + h * 1.08, d + 0.05]);
  m.quad([-a * 0.9, y, d - back], [-a * 1.1, y - 0.06 * h, d + 0.05], [0, y + h * 1.08, d + 0.05], [0, y + h, d - back]);
  for (const s of [1, -1]) m.rod([s * a * 1.2, y - 0.02 * h, d + 0.04], [0, y + h * 1.08, d + 0.04], 0.06 * h, 0.045 * h, 3);
  m.rod([0, y + h, d + 0.04], [0, y + h * 1.75, d + 0.07], 0.05 * h, 0.004, 3);
}
// Spire of a palace hall (yot prasat): tiers of little tiled roofs, each with a dormer on every side between upright leaves and a horn
// on every corner; then a square bell, lotus rings and a needle.
// r: half width of the lowest tier, y: its foot, h: height to the tip, n: tiers
export function prasat(
  m,
  { r, y, h, n = 7, pal = 1, body = 0x3a2a12, glass = 0x1d5a3a, sec, share = 0.52, thin = 1, bend = 1.3, step = 0.085 },
) {
  const f = m.fine;
  if (!f) n = Math.min(n, 5);
  const S = !f ? square : sec || redent(r > 2.4 ? 2 : 1, r > 2.4 ? 0.12 : 0.2),
    H = h * share;
  let z = y;
  const w = (i) => r * Math.pow(1 - i / (n + 1.25), bend),
    sum = Array.from({ length: n }, (_, i) => 1 - step * i).reduce((a, b) => a + b);
  for (let i = 0; i < n; i++) {
    const t = (H * (1 - step * i)) / sum,
      a = w(i),
      b = w(i + 1);
    if (!f) {
      m.ink(W, P.tile, pal).loft([[a, z], [lerp(a, b, 0.7), z + t * 0.46]], S); // prettier-ignore
      m.ink(0xe0c890, P.gilt).loft([[lerp(a, b, 0.74), z + t * 0.42], [b, z + t]], S); // prettier-ignore
      for (let k = 0; k < 4 && i < 4; k++) {
        m.push().turn((k * Math.PI) / 2);
        dormer(m, z + t * 0.04, a * 0.97, a * 0.44, t * 0.9, 0, glass);
        m.pop();
      }
      z += t;
      continue;
    }
    // gilded lip, slope of tiles, dark glass wall set back under the next eave
    m.ink(W, P.gilt).loft([[a * 0.86, z - t * 0.13], [a * 1.0, z - t * 0.02], [a * 0.99, z + t * 0.07]], S); // prettier-ignore
    m.ink(W, P.tile, pal).loft([[a * 0.99, z + t * 0.07], [lerp(a, b, 0.7), z + t * 0.52]], S); // prettier-ignore
    m.ink(body, P.lattice).loft([[lerp(a, b, 0.75), z + t * 0.48], [b * 0.92, z + t * 0.93]], S); // prettier-ignore
    m.ink(W, P.fringe, CUT.leaf).strip(S.map(([x, q]) => [x * a * 1.01, z + t * 0.02, q * a * 1.01]), t * 0.3, { closed: true }); // prettier-ignore
    for (let k = 0; k < 4; k++) {
      m.push().turn((k * Math.PI) / 2);
      dormer(m, z + t * 0.1, a * 0.99, a * 0.34, t * 0.78, a * 0.3, glass);
      m.ink(W, P.fringe, CUT.ban);
      for (const s of [1, -1])
        for (const [u, q] of r > 1.5
          ? [
              [0.52, 0.56],
              [0.8, 0.46],
            ]
          : [[0.62, 0.5]]) {
          // prettier-ignore
          const c = q * t * 0.45,
            d = a * (u > 0.7 ? 0.9 : 1.0),
            X = s * u * a,
            Y = z + t * 0.08;
          m.quad([X - c, Y, d], [X + c, Y, d], [X + c, Y + q * t, d - 0.1 * t], [X - c, Y + q * t, d - 0.1 * t], [[0, 0], [2 * c, 0], [2 * c, q * t], [0, q * t]], 2 * c, q * t); // prettier-ignore
        }
      // horn that curls up from the corner
      m.turn(Math.PI / 4);
      const e = a * (sec || r > 2.4 ? 1.24 : 1.2);
      m.ink(W, P.gilt).face([0.05 * t, z, e - 0.12 * t], [-0.05 * t, z, e - 0.12 * t], [0, z + 0.62 * t, e + 0.16 * t]);
      m.face([0, z - 0.04 * t, e - 0.2 * t], [0, z - 0.04 * t, e + 0.14 * t], [0, z + 0.62 * t, e + 0.16 * t]);
      m.pop();
    }
    z += t;
  }
  needle(m, w(n), z, y + h, S, thin);
}
// upper end of every spire: w half width at its foot
export function needle(m, w, y0, y1, S = redent(1, 0.2), thin = 1) {
  const h = y1 - y0,
    f = m.fine,
    k = f ? (w > 0.7 ? 12 : w > 0.26 ? 8 : 5) : 4;
  if (!f) {
    m.ink(W, P.gilt).loft([[w, y0], [w * 0.66, y0 + h * 0.2], [w * 0.5, y0 + h * 0.29]], S); // prettier-ignore
    m.loft([[w * 0.45, y0 + h * 0.29], [w * 0.12, y0 + h * 0.62], [w * 0.05, y0 + h * 0.82], [0.02, y1]], k); // prettier-ignore
    return;
  }
  if (w < 0.26) {
    // the small ones on gates, shrines and pavilions
    m.ink(W, P.gilt).loft([[w * 1.05, y0], [w * 0.6, y0 + h * 0.2], [w * 0.6, y0 + h * 0.27], [w * 0.4, y0 + h * 0.28]], square); // prettier-ignore
    m.loft([[w * 0.5, y0 + h * 0.29], [w * 0.34, y0 + h * 0.36], [w * 0.4, y0 + h * 0.365], [w * 0.2, y0 + h * 0.5], [w * 0.13, y0 + h * 0.62], [0.01, y1]], k); // prettier-ignore
    return;
  }
  m.ink(W, P.gilt).loft(
    [
      [w * 1.05, y0],
      [w * 1.05, y0 + h * 0.02],
      [w * 0.86, y0 + h * 0.03],
      [w * 0.95, y0 + h * 0.05],
      [w * 0.8, y0 + h * 0.1],
      [w * 0.62, y0 + h * 0.2],
      [w * 0.54, y0 + h * 0.235],
      [w * 0.6, y0 + h * 0.24],
      [w * 0.6, y0 + h * 0.27],
      [w * 0.4, y0 + h * 0.28],
    ],
    S,
  );
  const R = [[w * 0.4, y0 + h * 0.28]],
    c = w > 0.7 ? 8 : 5;
  for (let i = 0; i < c; i++) {
    const t = i / c,
      q = w * 0.5 * thin * Math.pow(1 - t * 0.86, 1.1);
    R.push([q, y0 + h * (0.29 + 0.26 * t)]);
    R.push([q * 0.74, y0 + h * (0.29 + 0.26 * (t + 0.7 / c))]);
  }
  R.push([w * 0.085, y0 + h * 0.56], [w * 0.14, y0 + h * 0.6], [w * 0.12, y0 + h * 0.66], [w * 0.05, y0 + h * 0.8]);
  R.push([w * 0.02, y0 + h * 0.87], [w * 0.075, y0 + h * 0.885], [w * 0.02, y0 + h * 0.905], [0.012, y1]);
  m.loft(R, k);
  // a crown of thin discs near the tip
  if (w > 0.7) for (const t of [0.82, 0.845, 0.87]) m.loft([[w * 0.13 * (1.7 - t), y0 + h * t], [w * 0.02, y0 + h * (t + 0.012)]], 8); // prettier-ignore
}
// The great gilded bell: r radius of the lowest ring, h height above its terrace
export function chedi(m, r, h) {
  const n = m.fine ? 40 : 12,
    f = m.fine,
    Q = (a) => a.map(([x, y]) => [x * r, y * h]);
  m.ink(W, P.gilt);
  // plinth, then the drum with three swelling rings
  if (!f)
    m.loft(Q([[1.12, 0], [1.05, 0.03], [0.97, 0.07], [0.94, 0.15], [0.86, 0.151]]), n); // prettier-ignore
  else
    m.loft(
      Q([
        [1.12, 0],
        [1.12, 0.018],
        [1.07, 0.022],
        [1.07, 0.034],
        [1.0, 0.04],
        [1.03, 0.055],
        [1.0, 0.07],
        [0.93, 0.074],
        [0.93, 0.135],
        [0.96, 0.139],
        [0.96, 0.15],
        [0.86, 0.151],
      ]),
      n,
    );
  const R = [];
  for (let k = 0; k < 3; k++) {
    const y = 0.15 + k * 0.027,
      q = 0.93 - k * 0.075;
    for (let i = 0; i < (f ? 6 : 2); i++) {
      const a = (i / (f ? 5 : 1.4)) * Math.PI;
      R.push([q - 0.05 + 0.05 * Math.sin(a), y + 0.0125 - 0.0125 * Math.cos(a)]);
    }
  }
  m.loft(Q(R), n, { smooth: true });
  m.loft(Q([[0.74, 0.23], [0.76, 0.234], [0.76, 0.24], [0.73, 0.244], [0.745, 0.252]]), n); // prettier-ignore
  // the bell: flares at its lip, stands nearly upright, closes in a round shoulder
  const B = [],
    bn = f ? 12 : 5;
  for (let i = 0; i <= bn; i++) {
    const t = i / bn,
      e = 0.745 - 0.165 * (1 - Math.pow(1 - t, 2.6)) - 0.05 * t - 0.165 * Math.pow(t, 5.5) - 0.045 * Math.pow(t, 14);
    B.push([e, 0.252 + 0.2 * t]);
  }
  m.ink(W, P.scale).loft(Q(B), n, { smooth: true });
  m.ink(W, P.gilt);
  // throne, a ring of little pillars, and the tapering parasols
  m.loft(Q([[0.335, 0.445], [0.335, 0.455], [0.3, 0.46], [0.3, 0.483], [0.345, 0.488], [0.345, 0.5]]), square); // prettier-ignore
  m.loft(Q([[0.17, 0.5], [0.17, 0.535]]), f ? 14 : 5); // prettier-ignore
  if (f)
    for (let i = 0; i < 12; i++) {
      const a = (i / 12) * Math.PI * 2;
      m.rod([Math.cos(a) * r * 0.225, h * 0.5, Math.sin(a) * r * 0.225], [Math.cos(a) * r * 0.215, h * 0.535, Math.sin(a) * r * 0.215], 0.13, 0.12, 5); // prettier-ignore
    }
  const C = [[0.25, 0.535], [0.265, 0.54], [0.265, 0.546]], // prettier-ignore
    k = 20;
  for (let i = 0; i < k && f; i++) {
    const t = i / k,
      q = 0.26 * Math.pow(1 - t, 0.92) + 0.055;
    C.push([q * 0.86, 0.55 + 0.255 * t], [q, 0.55 + 0.255 * (t + 0.35 / k)], [q, 0.55 + 0.255 * (t + 0.6 / k)]);
  }
  C.push(
    [0.05, 0.806],
    [0.062, 0.815],
    [0.058, 0.85],
    [0.03, 0.93],
    [0.018, 0.965],
    [0.04, 0.972],
    [0.04, 0.978],
    [0.012, 0.984],
    [0.002, 1],
  );
  if (f) m.loft(Q(C), 20);
  else {
    // from afar the parasols are only bands drawn on a cone
    m.loft(Q(C.slice(3).filter((_, i) => i % 2)), 6);
    m.ink(W, P.gilt, 3).loft(Q([[0.25, 0.535], [0.3, 0.553], [0.055, 0.815]]), 8); // prettier-ignore
  }
  // four porches, each with a small bell on its roof
  for (let i = 0; i < 4; i++) {
    m.push().turn((i * Math.PI) / 2).move(r * 0.93, 0, 0); // prettier-ignore
    const w = r * 0.21,
      a = h * 0.135;
    m.ink(W, P.gilt);
    m.box(0.2 * r, 0, 0, 0.42 * r, h * 0.04, w * 2.6);
    for (const [d, s, q] of [
      [0.17, 1, a],
      [0.27, 0.78, a * 0.82],
    ]) {
      // prettier-ignore
      m.box(d * r * 0.62, h * 0.04, 0, d * r * 1.1, q * 0.72 - h * 0.02, w * 1.7 * s, { open: true });
      const zz = w * 1.02 * s,
        y = q * 0.74,
        X = d * r * 1.2;
      for (const g of [1, -1]) {
        const A = [-0.1 * r, y, g * zz],
          B1 = [X, y, g * zz],
          C1 = [X, y + a * 0.55 * s, 0],
          D = [-0.1 * r, y + a * 0.55 * s, 0];
        g > 0 ? m.quad(A, B1, C1, D) : m.quad(B1, A, D, C1);
      }
      m.ink(0x7a1a14, P.carve).face([X - 0.05, y, zz], [X - 0.05, y, -zz], [X - 0.05, y + a * 0.55 * s, 0], [[0, 0], [2 * zz, 0], [zz, a * 0.55 * s]], 2 * zz, a * 0.55 * s, zz / (a * 0.55 * s)); // prettier-ignore
      m.ink(W, P.gilt);
      if (f) chofa2(m, X, y + a * 0.55 * s, 0.9 * s);
    }
    m.ink(0x24120a, P.door).quad([0.3 * r, h * 0.045, w * 0.34], [0.3 * r, h * 0.045, -w * 0.34], [0.3 * r, a * 0.62, -w * 0.34], [0.3 * r, a * 0.62, w * 0.34]); // prettier-ignore
    m.move(0.03 * r, a * 1.02, 0);
    small(m, w * 0.62, h * 0.16);
    m.pop();
  }
}
const chofa2 = (m, x, y, h) => m.tube([[x, y, 0, 0.1 * h], [x + 0.25 * h, y + 0.4 * h, 0, 0.08 * h], [x + 0.2 * h, y + h, 0, 0.01]], 4); // prettier-ignore
// small bell chedi, round
export function small(m, r, h, mat = P.gilt, c = W) {
  if (!m.fine) return m.ink(c, mat).loft([[r * 1.1, 0], [r * 0.7, h * 0.3], [r * 0.3, h * 0.45], [r * 0.1, h * 0.7], [0.01, h]], 4); // prettier-ignore
  m.ink(c, mat).loft(
    [
      [r * 1.1, 0],
      [r * 1.1, h * 0.06],
      [r, h * 0.08],
      [r * 0.95, h * 0.16],
      [r * 0.8, h * 0.18],
      [r * 0.68, h * 0.3],
      [r * 0.58, h * 0.4],
      [r * 0.3, h * 0.45],
      [r * 0.32, h * 0.5],
      [r * 0.2, h * 0.52],
      [r * 0.2, h * 0.6],
      [r * 0.09, h * 0.76],
      [r * 0.07, h * 0.82],
      [0.01, h],
    ],
    8,
  );
}
// Square chedi with folded corners (yo mum), tall and slender. r half width of the lowest step
export function folded(m, r, h, { c = W, mat = P.gilt, cap = P.gilt, k = 3, d = 0.1, base = true } = {}) {
  const S = m.fine ? redent(k, d) : square,
    Q = (a) => a.map(([x, y]) => [x * r, y * h]),
    f = m.fine;
  m.ink(c, mat);
  if (base && !f)
    m.loft(Q([[1, 0], [0.86, 0.06], [0.8, 0.12], [0.72, 0.18], [0.66, 0.24]]), S); // prettier-ignore
  else if (base)
    m.loft(
      Q([
        [1, 0],
        [1, 0.03],
        [0.93, 0.035],
        [0.93, 0.05],
        [0.88, 0.055],
        [0.84, 0.09],
        [0.88, 0.105],
        [0.88, 0.115],
        [0.8, 0.12],
        [0.76, 0.15],
        [0.8, 0.165],
        [0.8, 0.175],
        [0.72, 0.18],
        [0.68, 0.21],
        [0.72, 0.225],
        [0.72, 0.235],
        [0.6, 0.241],
      ]),
      S,
    );
  const B = [];
  for (let i = 0; i <= (f ? 6 : 3); i++) {
    const t = i / (f ? 6 : 3);
    B.push([0.62 - 0.12 * (1 - Math.pow(1 - t, 2)) - 0.1 * t - 0.12 * Math.pow(t, 6), 0.24 + 0.2 * t]);
  }
  m.loft(Q(B), S);
  m.ink(W, cap).loft(Q([[0.33, 0.44], [0.33, 0.455], [0.26, 0.46], [0.26, 0.485], [0.31, 0.49], [0.31, 0.5], [0.2, 0.511]]), S); // prettier-ignore
  const C = [],
    n = f ? 8 : 2;
  for (let i = 0; i < n; i++) {
    const t = i / n,
      q = 0.27 * (1 - t * 0.8);
    C.push([q, 0.51 + 0.22 * t], [q * 0.76, 0.51 + 0.22 * (t + 0.7 / n)]);
  }
  C.push([0.05, 0.74], [0.075, 0.77], [0.03, 0.9], [0.045, 0.915], [0.005, 1]);
  m.loft(Q(C), f ? 10 : 4);
}
// Corn-cob tower (prang) of the eight along the east side: steps on an eight-sided plinth, a storey with four niches, then the ribbed
// cob in rings of upright leaves. r radius of the plinth, h height with the trident; from: share of h at which it starts
export function prang(m, r, h, c, { oct = true, trim } = {}) {
  // leaves a shade paler than the tower, unless told otherwise
  trim ??= [16, 8, 0].reduce((o, s) => o | (Math.round(((c >> s) & 255) * 0.68 + ((0xc8b890 >> s) & 255) * 0.32) << s), 0);
  const f = m.fine,
    S = f ? redent(2, 0.12) : square,
    O = ring(8, Math.PI / 8),
    Q = (a) => a.map(([x, y]) => [x * r, y * h]),
    y0 = oct ? 0.09 : 0,
    up = (y) => (oct ? y : ((y - 0.09) * 1) / 0.91);
  if (oct) {
    m.ink(0xb9b2a2, P.stone).loft(Q(f ? [[1.04, 0], [1.04, 0.034], [0.97, 0.04], [0.97, 0.07], [0.99, 0.075], [0.99, 0.09]] : [[1.04, 0], [0.98, 0.09]]), O); // prettier-ignore
    m.loft(Q([[0.99, 0.09], [0.3, 0.091]]), O); // prettier-ignore
  }
  m.ink(c, P.china, 2);
  // base: three swelling steps, each with a waist
  if (!f)
    m.loft(Q([[0.8, y0], [0.72, up(0.17)], [0.57, up(0.2)], [0.5, up(0.29)], [0.35, up(0.3)], [0.34, up(0.4)], [0.44, up(0.43)]]), S); // prettier-ignore
  else {
    const B = [];
    for (const [a, y, t] of [
      [0.82, 0.09, 0.075],
      [0.68, 0.165, 0.07],
      [0.55, 0.235, 0.062],
    ])
      B.push([a, up(y)], [a, up(y + t * 0.2)], [a * 0.87, up(y + t * 0.36)], [a * 0.95, up(y + t * 0.84)], [a * 0.95, up(y + t * 0.99)]); // prettier-ignore
    B.push([0.38, up(0.299)], [0.36, up(0.395)], [0.43, up(0.41)], [0.46, up(0.42)], [0.46, up(0.432)]);
    m.loft(Q(B), S);
    // gilded niches under little gables, on slim pilasters
    for (let k = 0; k < 4; k++) {
      m.push().turn((k * Math.PI) / 2).move(0, 0, r * 0.37); // prettier-ignore
      const w = r * 0.15,
        y = h * up(0.3),
        q = h * 0.07;
      m.ink(trim, P.china, 2).box(0, y, 0, w * 2.2, q, r * 0.14, { sides: 'sew', open: true });
      m.ink(0x4a200c, P.gilt).quad([-w * 0.55, y, r * 0.075], [w * 0.55, y, r * 0.075], [w * 0.55, y + q * 0.86, r * 0.075], [-w * 0.55, y + q * 0.86, r * 0.075]); // prettier-ignore
      m.ink(W, P.gilt).face([-w * 1.3, y + q, r * 0.08], [w * 1.3, y + q, r * 0.08], [0, y + q * 2.1, r * 0.03]);
      m.face([-w * 0.8, y + q * 1.5, r * 0.06], [w * 0.8, y + q * 1.5, r * 0.06], [0, y + q * 2.7, r * 0.01]);
      m.pop();
    }
  }
  const T = f ? 8 : 4,
    B = [],
    lo = up(0.432),
    hi = up(0.875),
    wide = (t) => 0.43 * (1 - 0.3 * t) * Math.pow(Math.max(0, 1 - Math.pow(t, 5)), 0.6) + 0.035;
  let y = lo;
  for (let i = 0; i <= T; i++) {
    const t = (y - lo) / (hi - lo),
      e = ((hi - lo) / T) * (1.24 - (0.48 * i) / (T - 1)), // rings get lower towards the top
      a = wide(Math.min(1, t));
    if (i === T || !f) {
      B.push([a, y]);
      y += e;
      if (i === T) break;
      continue;
    }
    B.push([a, y], [a, y + e * 0.14], [a * 0.85, y + e * 0.26]);
    m.ink(trim, P.fringe, CUT.leaf);
    m.strip(S.map(([p, q]) => [p * a * r * 0.985, y * h + e * h * 0.12, q * a * r * 0.985]), e * h * 0.62, { closed: true }); // prettier-ignore
    y += e;
  }
  m.ink(c, P.china, 2).loft(Q(B), S);
  const z = (v) => up(0.875 + v);
  m.ink(W, P.gilt).loft(Q(f ? [[0.075, z(0)], [0.06, z(0.012)], [0.075, z(0.02)], [0.022, z(0.03)], [0.016, z(0.08)], [0.003, z(0.125)]] : [[0.075, z(0)], [0.025, z(0.03)], [0.003, z(0.125)]]), f ? 8 : 4); // prettier-ignore
  if (f)
    for (const [v, l] of [
      [0.04, 0.095],
      [0.065, 0.07],
    ])
      // prettier-ignore
      for (let k = 0; k < 4; k++) {
        const a = (k * Math.PI) / 2 + 0.785,
          C = Math.cos(a) * r,
          D = Math.sin(a) * r;
        m.tube([[0, z(v) * h - 0.1, 0, 0.05], [C * l, z(v) * h, D * l, 0.045], [C * l * 0.85, z(v) * h + 0.55, D * l * 0.85, 0.008]], 3); // prettier-ignore
      }
}
