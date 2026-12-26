// The great prang, its four satellites and the four mondops on their platform. Heights in metres above the courtyard.
// Measured on the two slanted photographs: terraces at 8, 16.5 and 24 m, corn-cob closed at 60, tip of the trident at 71.
import { K } from './skin.js';
import { redented, stack } from './clay.js';
import { arch, shoulders } from './arch.js';
const LIME = 0xe6e2d6,
  WARM = 0xe2ddcd,
  SHADE = 0xd3cebf,
  GOLD = 0xd9a02f;
export const FLOOR = 1.6; // top of the platform
export const SAT = 21.6; // satellites stand at (+-SAT, +-SAT)
export const MON = 24.4; // mondops in the middle of each side
const { PI, cos, sin, max, min, abs } = Math;

// ---- writing profiles ----
// a pen that runs up the outline: band(height, kind), lean(out, height, kind), ledge(out)
const pen = (y, d = 0) => {
  const R = [],
    p = {
      R,
      y,
      d,
      put(k, c, q) {
        R.push({ y: p.y, d: p.d, k, c, q, foot: p.foot });
      },
      band(h, k = K.lime, c = LIME, q = 0) {
        p.put(k, c, q);
        p.y += h;
        return p;
      },
      lean(out, h, k = K.lime, c = LIME, q = 0) {
        p.put(k, c, q);
        p.y += h;
        p.d += out;
        return p;
      },
      ledge(out) {
        p.put(K.lime, SHADE, 0);
        p.d += out;
        return p;
      },
      end() {
        p.put(K.lime, LIME, 0);
        return R;
      },
    };
  return p;
};
// mouldings of a Thai base: plinth, petals leaning in, bead, jewelled fillet
const foot = (p, k = 1) =>
  p
    .band(0.42 * k)
    .ledge(-0.12)
    .lean(-0.24, 0.42 * k, K.petal, LIME, 0.1)
    .ledge(0.07)
    .band(0.16 * k, K.saucer)
    .ledge(-0.09)
    .band(0.34 * k, K.jewel, LIME, 0.2);
// and of a terrace edge: petals leaning out, jewelled fillet, coping
const brim = (p, k = 1) =>
  p
    .ledge(0.05)
    .band(0.14 * k, K.saucer, LIME, 0.6)
    .lean(0.34, 0.42 * k, K.petal, LIME, 0.6)
    .ledge(0.08)
    .band(0.3 * k, K.jewel, LIME, 0.55)
    .ledge(0.08)
    .band(0.16 * k);
export const TIERS = [
  { r: 16.8, f: 6.4, n: 9 },
  { r: 14.1, f: 5.7, n: 9 },
  { r: 11.2, f: 4.5, n: 8 },
  { r: 8.8, f: 3.3, n: 6 },
  { r: 6.5, f: 2.5, n: 5 },
];
// where the figures stand: tier, foot, height, how far the wall behind them is set back
export const ROWS = [];
function profile(i) {
  const y0 = i ? PROFILE[i - 1].top : FLOOR,
    p = pen(y0);
  p.foot = y0 - 0.2;
  const row = (kind, h, out, q) => {
    p.ledge(-out);
    ROWS[i * 2 + (kind === 'niche' ? 0 : 1)] = { tier: i, kind, y: p.y, h, d: p.d };
    p.band(h, kind === 'niche' ? K.niche : K.giants, LIME, q);
    p.ledge(out * 0.8);
  };
  if (i === 0) {
    foot(p);
    row('niche', 1.32, 0.16, 0.1);
    p.band(0.22, K.saucer, LIME, 0.3).ledge(-0.2).band(0.18, K.lime);
    row('giants', 1.4, 0.42, 0.2);
    brim(p);
  } else if (i === 1) {
    foot(p, 1.1);
    p.ledge(-0.12).lean(-0.1, 1.5, K.mosaic, LIME, 0.2).ledge(0.06).band(0.22, K.saucer, LIME, 0.1);
    p.ledge(-0.16);
    row('niche', 1.4, 0.14, 0.4);
    p.band(0.2, K.saucer, LIME, 0.8).lean(-0.12, 0.34, K.petal, LIME, 0.2).ledge(-0.16).band(0.62, K.mosaic, LIME, 0.7);
    row('giants', 1.55, 0.4, 0.6);
    brim(p, 1.1);
  } else if (i === 2) {
    foot(p, 1.05);
    p.ledge(-0.12).lean(-0.1, 1.1, K.mosaic, LIME, 0.6).ledge(0.06).band(0.2, K.saucer, LIME, 0.4).ledge(-0.14);
    row('niche', 1.2, 0.12, 0.7);
    p.band(0.18, K.saucer, LIME, 0.2).ledge(-0.14).band(0.5, K.mosaic, LIME, 0.3);
    row('giants', 1.45, 0.36, 0.9);
    brim(p);
  } else if (i === 3) {
    foot(p, 0.8);
    p.ledge(-0.08).band(0.4, K.mosaic, LIME, 0.1);
    row('giants', 1.25, 0.2, 0.4);
    brim(p, 0.8);
  } else {
    // the body with its four porches, and the stepped neck above it
    foot(p, 1.0);
    p.ledge(-0.1).lean(-0.12, 5.8, K.mosaic, LIME, 0.8);
    p.band(0.24, K.saucer, LIME, 0.5)
      .lean(0.3, 0.5, K.petal, LIME, 0.7)
      .ledge(0.1)
      .band(0.4, K.jewel, LIME, 0.3)
      .ledge(0.08)
      .band(0.2);
    p.ledge(-0.75).lean(-0.1, 0.36, K.petal, LIME, 0.1).band(0.3, K.jewel, LIME, 0.7);
    row('giants', 1.25, 0.12, 0.3);
    p.lean(0.26, 0.34, K.petal, LIME, 0.9).ledge(0.06).band(0.3, K.jewel, LIME, 0.9).ledge(0.05).band(0.16);
    p.ledge(-0.7).band(0.34, K.saucer, LIME, 0.3).ledge(-0.1).band(0.5, K.mosaic, LIME, 0.3).ledge(0.12).band(0.2);
  }
  return { p, y0, R: p.end(), top: p.y, d: p.d };
}
export const PROFILE = [];
TIERS.forEach((_, i) => PROFILE.push(profile(i)));

// the corn-cob: tiers of leaves, each a little narrower. at: [half-width, height] of every joint
export function cob(b, plan, joints, y0, footY, near, leaves = near) {
  const R = [],
    s = (r) => r / plan.r;
  joints.forEach(([r, h], i) => {
    const e = joints[i + 1];
    if (!e) return R.push({ y: y0 + h, s: s(r) });
    const H = e[1] - h,
      last = i > joints.length - 4;
    if (last) return R.push({ y: y0 + h, s: s(r), k: K.leaf, c: LIME, q: 0.37 * i });
    const m = r * 0.93;
    if (near) R.push({ y: y0 + h, s: s(r * 0.95), k: K.saucer, c: LIME, q: 0.2 * i });
    R.push({ y: y0 + h + 0.13 * H * (near ? 1 : 0), s: s(near ? m : r * 0.94), k: K.leaf, c: LIME, q: 0.37 * i });
    R.push({ y: y0 + h + 0.8 * H, s: s(r + (e[0] - r) * 0.55 + 0.02 * r), k: K.jewel, c: LIME, q: 0.13 * i });
    if (near) R.push({ y: y0 + h + 0.97 * H, s: s(r + (e[0] - r) * 0.9 + 0.03 * r), k: K.lime, c: SHADE });
  });
  b.foot(footY);
  R[0].foot = footY;
  stack(b, plan, R, { inner: 0.6 });
  if (leaves)
    joints.forEach(([r, h], i) => {
      const e = joints[i + 1];
      if (!e || i > joints.length - 3) return;
      shoulders(b, plan, s(r * 0.955), y0 + h + 0.13 * (e[1] - h), (e[1] - h) * 0.5, i);
    });
}
// trident: a gilded lotus, a mast and rings of four curved blades, a crown on top; H from foot to tip
export function trident(b, y, H, near) {
  const g = near ? 8 : 5,
    u = H / 10;
  b.foot(y - 12).ink(GOLD, K.gold);
  if (near === 0) {
    // from afar: the mast, the crown and the outline of the blades
    b.rev([[0.75 * u, 0.2 * u], [0.2 * u, 1.2 * u], [0.13 * u, 7.1 * u], [0.44 * u, 7.4 * u], [0.1 * u, 8.5 * u], [0.02, 10 * u]], 4, 0, y, 0); // prettier-ignore
    for (const [h, R, T] of [
      [2, 1.1, 2.4],
      [4.4, 0.85, 2.3],
    ])
      // prettier-ignore
      for (let k = 0; k < 4; k++) {
        b.push()
          .move(0, y + h * u, 0)
          .turn((k * PI) / 2);
        b.limb([0.1 * u, 0, 0], [R * u, 0.4 * T * u, 0], 0.17 * u, 0.15 * u, 3).limb([R * u, 0.4 * T * u, 0], [0.75 * R * u, T * u, 0], 0.15 * u, 0.02, 3);
        b.pop();
      }
    return;
  }
  b.rev(
    [
      [0.62 * u, 0],
      [0.8 * u, 0.25 * u],
      [0.55 * u, 0.7 * u],
      [0.24 * u, 0.95 * u],
      [0.34 * u, 1.15 * u],
      [0.15 * u, 1.4 * u],
      [0.13 * u, 4 * u],
      [0.24 * u, 4.15 * u],
      [0.11 * u, 4.35 * u],
      [0.1 * u, 7.1 * u],
    ],
    g + 2,
    0,
    y,
    0,
  );
  for (const [h, R, T] of [
    [1.9, 1.15, 2.4],
    [3.7, 0.95, 2.1],
    [5.4, 0.72, 1.8],
  ])
    for (let k = 0; k < 4; k++) {
      b.push()
        .move(0, y + h * u, 0)
        .turn((k * PI) / 2);
      const P = [
        [0, 0],
        [0.55 * R, 0.1 * T],
        [0.98 * R, 0.36 * T],
        [1.0 * R, 0.66 * T],
        [0.78 * R, T],
      ];
      for (let i = 0; i < 4; i++) {
        if (!near && i === 0) continue;
        b.limb(
          [P[i][0] * u, P[i][1] * u, 0],
          [P[i + 1][0] * u, P[i + 1][1] * u, 0],
          u * (0.21 - 0.035 * i),
          i === 3 ? 0.02 : u * (0.175 - 0.035 * i),
          near ? 6 : 3,
          0.6,
        );
      }
      b.pop();
    }
  // the crown
  b.rev(
    [
      [0.2 * u, 7.1 * u],
      [0.46 * u, 7.25 * u],
      [0.42 * u, 7.5 * u],
      [0.3 * u, 7.55 * u],
      [0.32 * u, 7.85 * u],
      [0.19 * u, 7.95 * u],
      [0.2 * u, 8.25 * u],
      [0.08 * u, 8.6 * u],
      [0.02, 10 * u],
    ],
    g,
    0,
    y,
    0,
  );
}
// parapet round a terrace, open in the middle of each side where the stairs arrive. gap: half-width of the opening
export function parapet(b, plan, grow, y, h, gap, near, th = 0.26) {
  const P = redented(plan.r, plan.f, plan.n, grow),
    I = redented(plan.r, plan.f, plan.n, grow - th),
    n = P.length,
    wall = (a, c, i, j) => {
      b.ink(LIME, K.pierced).quad([a[0], y, a[1]], [c[0], y, c[1]], [c[0], y + h, c[1]], [a[0], y + h, a[1]], [0.75, 0.75, 1, 1]);
      if (near) b.quad([j[0], y, j[1]], [i[0], y, i[1]], [i[0], y + h, i[1]], [j[0], y + h, j[1]], 0.85);
      b.ink(WARM, K.lime).quad([a[0], y + h, a[1]], [c[0], y + h, c[1]], [j[0], y + h, j[1]], [i[0], y + h, i[1]]);
    };
  for (let i = 0; i < n; i++) {
    const a = P[i],
      c = P[(i + 1) % n],
      p = I[i],
      q = I[(i + 1) % n],
      L = Math.hypot(c[0] - a[0], c[1] - a[1]);
    if (L > 1.9 * plan.f && gap) {
      const t = 0.5 - gap / L,
        m = (u, v, k) => [u[0] + (v[0] - u[0]) * k, u[1] + (v[1] - u[1]) * k],
        L2 = Math.hypot(q[0] - p[0], q[1] - p[1]),
        t2 = 0.5 - gap / L2;
      wall(a, m(a, c, t), p, m(p, q, t2));
      wall(m(a, c, 1 - t), c, m(p, q, 1 - t2), q);
    } else wall(a, c, p, q);
  }
}
// one flight on the +z side: from (z0, y0) at the foot up to (z1, y1); half-width w
export function flight(b, z0, y0, z1, y1, w, near) {
  const n = Math.round((y1 - y0) / 0.29),
    th = 0.42,
    up = 0.85;
  b.foot(y0 - 0.2);
  if (near) {
    b.ink(0xcfc9ba, K.lime);
    for (let i = 0; i < n; i++) {
      const a = z0 + ((z1 - z0) * i) / n,
        c = z0 + ((z1 - z0) * (i + 1)) / n,
        h = y0 + ((y1 - y0) * i) / n,
        k = y0 + ((y1 - y0) * (i + 1)) / n;
      b.quad([-w, h, a], [w, h, a], [w, k, a], [-w, k, a], [0.65, 0.65, 0.95, 0.95]);
      b.quad([-w, k, a], [w, k, a], [w, k, c], [-w, k, c], [0.95, 0.95, 0.65, 0.65]);
    }
    if (y1 - y0 > 2) {
      // steel handrails, as polished by palms as the real ones
      b.ink(0xa9acad, K.metal);
      const k = Math.round((y1 - y0) / 1.1);
      for (const x of [w - 0.14, 0.14 - w]) {
        b.limb([x, y0 + 0.92, z0 + 0.1], [x, y1 + 0.92, z1], 0.028, 0.028, 4);
        for (let i = 0; i <= k; i++) b.limb([x, y0 + ((y1 - y0) * i) / k, z0 + ((z1 - z0) * i) / k], [x, y0 + 0.92 + ((y1 - y0) * i) / k, z0 + ((z1 - z0) * i) / k], 0.02, 0.02, 3); // prettier-ignore
      }
    }
  } else b.ink(0xcfc9ba, K.steps).quad([-w, y0, z0], [w, y0, z0], [w, y1, z1], [-w, y1, z1], 0.85);
  for (const s of [1, -1]) {
    const xi = s * w,
      xo = s * (w + th),
      z2 = z0 + 0.35;
    b.ink(LIME, K.mosaic, 0.7);
    // outer cheek, then inner face, slope and front
    const A = [xo, y0, z2],
      B = [xo, y0, z1],
      C = [xo, y1 + up, z1],
      D = [xo, y0 + up, z2];
    s > 0 ? b.quad(A, B, C, D, [0.7, 0.6, 0.8, 1]) : b.quad(B, A, D, C, [0.6, 0.7, 1, 0.8]);
    b.ink(LIME, K.lime);
    if (near) {
      const a = [xi, y0, z2],
        c = [xi, y1, z1],
        d = [xi, y1 + up, z1],
        e = [xi, y0 + up, z2];
      s > 0 ? b.quad(c, a, e, d) : b.quad(a, c, d, e);
    }
    const q = [
      [min(xi, xo), y0 + up, z2],
      [max(xi, xo), y0 + up, z2],
      [max(xi, xo), y1 + up, z1],
      [min(xi, xo), y1 + up, z1],
    ];
    b.quad(...q);
    b.quad([min(xi, xo), y0, z2], [max(xi, xo), y0, z2], [max(xi, xo), y0 + up, z2], [min(xi, xo), y0 + up, z2]);
    if (near) {
      // stone posts at the foot, with a lotus bud
      const x = (xi + xo) / 2,
        z = z2 + 0.05;
      b.ink(LIME, K.lime)
        .box(x, y0, z, 0.66, 0.2, 0.66)
        .box(x, y0 + 0.98, z, 0.66, 0.13, 0.66);
      b.ink(LIME, K.mosaic, 0.7).box(x, y0 + 0.2, z, 0.54, 0.78, 0.54, 1, 'Y');
      b.ink(LIME, K.lime).rev([[0.2, 1.11], [0.29, 1.26], [0.22, 1.46], [0.09, 1.66], [0.012, 2.02]], 7, x, y0, z); // prettier-ignore
    }
  }
}
// ---- the great prang ----
export function greatPrang(b, near) {
  const thin = (R) => (near ? R : R.filter((w, i) => !(w.y === R[i + 1]?.y && w.k === K.lime) || i === 0));
  TIERS.forEach((t, i) => {
    const { y0, R, top, d } = PROFILE[i],
      plan = near ? t : { ...t, n: [4, 4, 4, 3, 3][i] };
    if (i < 4) {
      let rows = thin(R);
      if (!near) rows = squeeze(rows);
      stack(b, plan, rows, { inner: near ? 0.6 : 0.7 });
      // terrace floor
      b.foot(y0 + 90).ink(0xb9b2a3, K.slabs, 0.3);
      b.foot(-1e3);
      const o = redented(plan.r, plan.f, plan.n, d).map((q) => [q[0], q[1]]);
      b.floor(o, top - (i ? 0.004 : 0), 0.85);
      if (i < 3) (b.foot(top - 0.2), parapet(b, plan, d - 0.12, top, 0.95, 1.72, near));
    } else stack(b, plan, near ? thin(R) : squeeze(thin(R)), { inner: 0.66 });
  });
  const T = PROFILE.map((q) => q.top);
  // stairs on the four axes
  for (let k = 0; k < 4; k++) {
    b.push().turn((k * PI) / 2);
    flight(b, 20.4, FLOOR, 16.2, T[0], 1.45, near);
    flight(b, 15.9, T[0], 12.7, T[1], 1.4, near);
    flight(b, 12.3, T[1], 9.7, T[2], 1.3, near);
    porch(b, T[3], near);
    b.pop();
  }
  // the cob and its trident
  const y = PROFILE[4].top;
  cob(b, { r: 4.1, f: 1.5, n: near ? 4 : 3 }, [[4.1, 0], [3.95, 3.1], [3.72, 6.1], [3.45, 8.95], [3.18, 11.65], [2.85, 14.2], [2.42, 16.5], [1.78, 18.4], [0.95, 19.7], [0.34, 20.3]], y, T[3] - 3, near); // prettier-ignore
  b.push();
  trident(b, y + 20.1, 71 - y - 20.1, near);
  b.pop();
}
// merges thin bands for the version seen from afar
const squeeze = (R) => {
  const o = [R[0]];
  for (let i = 1; i < R.length - 1; i++) {
    const a = o[o.length - 1];
    if (R[i].y - a.y < 0.5 && R[i + 1].y - R[i].y < 0.7 && i > 1) continue;
    o.push(R[i]);
  }
  o.push(R[R.length - 1]);
  return o;
};
// niche porch with a pointed pediment and a small prang on its roof, on the +z side of the body
function porch(b, y0, near) {
  const z = 6.2,
    out = 2.2,
    w = 2.45;
  b.foot(y0 - 0.2);
  // stepped base: plinth, petals, saucers, a jewelled band
  const base = (g, h, H, k, q, top = 1) => {
    b.ink(LIME, k, q).box(0, y0 + h, z + (out + g) / 2 - 0.4, 2 * (w + g), H, out + g + 0.8, top, near ? 'z' : 'zxX');
  };
  if (near) {
    base(0.42, 0, 0.26, K.lime, 0);
    base(0.36, 0.26, 0.4, K.petal, 0.1, 0.95);
    base(0.24, 0.66, 0.14, K.saucer, 0.2);
    base(0.1, 0.8, 0.42, K.jewel, 0.3);
    base(0.2, 1.22, 0.33, K.petal, 0.7);
  } else base(0.25, 0, 1.55, K.jewel, 0.3);
  const y = y0 + 1.55,
    H = 4.5,
    zf = z + out;
  // jambs, dark recess, arch
  b.ink(LIME, K.mosaic, 0.4);
  for (const s of [1, -1]) {
    b.box(s * (w - 0.3), y, z + out / 2 - 0.3, 0.6, H - 0.5, out + 0.6, 1, 'z');
    b.ink(LIME, K.column).box(s * (w - 0.76), y, zf - 0.22, 0.3, H - 0.7, 0.3);
    b.ink(LIME, K.mosaic, 0.4);
  }
  b.ink(LIME, K.shrine).quad(
    [-w + 0.6, y, z + 0.1],
    [w - 0.6, y, z + 0.1],
    [w - 0.6, y + H - 0.4, z + 0.1],
    [-w + 0.6, y + H - 0.4, z + 0.1],
    [0.7, 0.7, 0.45, 0.45],
  );
  // two cusped arches, one behind the other, over an open one that frames the god
  arch(b, { w: w + 0.5, y: y + H - 0.55, rise: 3.35, z: zf - 0.02, band: 0.52, t: 0.5, flames: 0.5, seed: 0.1, flower: 0 }, near);
  if (near) {
    arch(b, { w: w - 0.1, y: y + H - 0.35, rise: 2.15, z: zf + 0.24, band: 0.4, t: 0.42, flames: 0.36, seed: 0.6, flower: 0.42 }, near); // prettier-ignore
    arch(b, { w: w - 0.66, y: y + H - 1.5, rise: 0.92, z: zf + 0.06, band: 0.26, t: 0.3, flames: 0, seed: 0.3, fill: 'none', fine: false }, near); // prettier-ignore
  }
  b.ink(LIME, K.mosaic, 0.2).box(0, y + H - 0.6, z + out / 2 - 0.5, 2 * w, 0.8, out);
  b.ink(LIME, K.petal, 0.7).box(0, y + H + 0.2, z + out / 2 - 0.5, 2 * w - 0.3, 0.4, out + 0.1);
  // small prang riding on the porch roof
  b.push().move(0, 0, z + out * 0.2);
  const q = y + H + 0.6,
    pl = { r: 1.45, f: 0.65, n: near ? 2 : 1 }; // its foot stays behind the gable
  stack(
    b,
    pl,
    [
      { y: q, d: 0, k: K.lime, c: LIME, foot: y0 },
      { y: q + 0.35, d: 0, k: K.petal, c: LIME, q: 0.1 },
      { y: q + 0.75, d: -0.2, k: K.jewel, c: LIME, q: 0.4 },
      { y: q + 1.1, d: -0.2, k: K.niche, c: LIME, q: 0.2 },
      { y: q + 2.2, d: -0.25, k: K.petal, c: LIME, q: 0.8 },
      { y: q + 2.55, d: -0.05, k: K.jewel, c: LIME },
      { y: q + 2.8, d: -0.05, k: K.lime, c: SHADE },
      { y: q + 2.8, d: -0.4 },
    ],
    { inner: 0.7 },
  );
  cob(b, { r: 1.2, f: 0.46, n: near ? 2 : 1 }, [[1.2, 0], [1.16, 1.0], [1.08, 1.95], [0.97, 2.85], [0.78, 3.65], [0.52, 4.3], [0.2, 4.7]], q + 2.8, y0, false); // prettier-ignore
  if (near) trident(b, q + 7.4, 1.9, false);
  else b.ink(GOLD, K.gold).rev([[0.12, 0], [0.2, 0.3], [0.02, 1.9]], 4, 0, q + 7.4, 0); // prettier-ignore
  b.pop();
}
// ---- the satellites: slender prangs on four steps, 28.5 m to the tip ----
export const SATROW = { r: 4.05, f: 1.5, n: 3, y: 5.15, h: 1.15 };
export function satellite(b, near) {
  const n = near ? 3 : 1,
    S = (r, f, rows, k = n) => stack(b, { r, f, n: k }, near ? rows : squeeze(rows), { inner: 0.64 });
  let p = pen(FLOOR);
  p.foot = FLOOR - 0.2;
  foot(p.band(0.3).ledge(-0.3), 0.8);
  p.ledge(0.1).band(0.2);
  S(6.3, 2.5, p.end());
  b.foot(-1e3).ink(0xb9b2a3, K.slabs, 0.3).floor(redented(6.3, 2.5, n, p.d).map((q) => [q[0], q[1]]), p.y, 0.8); // prettier-ignore
  const y1 = p.y;
  p = pen(y1);
  p.foot = FLOOR + 1;
  foot(p, 0.62);
  p.band(0.35, K.mosaic, LIME, 0.3).ledge(-0.15);
  SATROW.y = p.y;
  SATROW.d = p.d;
  p.band(SATROW.h, K.giants, LIME, 0.5).ledge(0.12);
  brim(p, 0.62);
  p.ledge(-0.5).band(0.25);
  S(4.05, 1.5, p.end());
  const y2 = p.y;
  p = pen(y2);
  p.foot = y2 - 1;
  foot(p.band(0.2), 0.6);
  p.ledge(-0.06).band(2.9, K.mosaic, LIME, 0.6).lean(0.22, 0.34, K.petal, LIME, 0.8).ledge(0.06).band(0.24, K.jewel, LIME, 0.1);
  p.ledge(-0.45)
    .lean(-0.08, 0.26, K.petal, LIME, 0.2)
    .band(0.55, K.niche, LIME, 0.1)
    .lean(0.16, 0.24, K.petal, LIME, 0.9)
    .ledge(-0.35)
    .band(0.2);
  S(2.75, 1.05, p.end());
  // four niches with riders
  SATROW.niche = y2 + 1.15;
  for (let k = 0; k < 4; k++) {
    b.push().turn((k * PI) / 2);
    const z = 2.55,
      w = 1.05,
      y = y2 + 1.15,
      H = 2.1;
    if (near) b.ink(LIME, K.jewel, 0.3).box(0, y - 0.35, z + 0.3, 2 * w + 0.3, 0.35, 0.95, 1, 'z');
    b.ink(LIME, K.mosaic, 0.2);
    for (const s of [1, -1]) b.box(s * (w - 0.17), y, z + 0.25, 0.34, H, 0.75, 1, near ? 'z' : s > 0 ? 'zYx' : 'zYX');
    b.ink(LIME, K.shrine).quad([-w, y, z + 0.02], [w, y, z + 0.02], [w, y + H, z + 0.02], [-w, y + H, z + 0.02], 0.55);
    arch(b, { w: w + 0.12, y: y + H - 0.2, rise: 1.45, z: z + 0.66, band: 0.24, t: 0.26, flames: 0.27, seed: 0.1 * k, flower: 0.2, fine: false }, near); // prettier-ignore
    b.pop();
  }
  cob(b, { r: 1.9, f: 0.75, n: near ? 3 : 1 }, [[1.9, 0], [1.84, 1.55], [1.75, 3.05], [1.64, 4.5], [1.51, 5.9], [1.36, 7.2], [1.18, 8.4], [0.94, 9.45], [0.6, 10.2], [0.24, 10.6]], p.y, y2 - 1, near); // prettier-ignore
  trident(b, p.y + 10.45, 28.5 - p.y - 10.45, near ? false : 0);
}
// ---- mondops: open pavilions under a stepped spire, 16.5 m ----
export function mondop(b, near) {
  const p = pen(FLOOR);
  p.foot = FLOOR - 0.2;
  foot(p.band(0.25), 0.75);
  p.ledge(0.12).band(0.16);
  stack(b, { r: 3.6, f: 2.0, n: near ? 2 : 1 }, near ? p.end() : squeeze(p.end()));
  b.foot(-1e3).ink(0xb9b2a3, K.slabs, 0.3).floor(redented(3.6, 2.0, near ? 2 : 1, p.d).map((q) => [q[0], q[1]]), p.y, 0.8); // prettier-ignore
  b.foot(p.y - 0.3);
  const y = p.y,
    H = 3.5;
  for (let k = 0; k < 4; k++) {
    b.push().turn((k * PI) / 2);
    // clustered corner piers and columns either side of the arch
    b.ink(LIME, K.mosaic, 0.5).box(2.45, y, 2.45, 0.8, H, 0.8, 1, near ? '' : 'Y');
    b.ink(LIME, K.column);
    for (const s of near ? [1, -1] : []) b.box(s * 1.72, y, 2.72, 0.4, H, 0.4);
    // pointed arch over the opening
    b.ink(LIME, K.jewel, 0.2 + 0.1 * k).box(0, y + H - 0.25, 2.55, 5.5, 0.55, 0.5, 1, near ? 'b' : 'xXY');
    arch(b, { w: 1.78, y: y + H - 0.2, rise: 1.9, z: 3.52, band: 0.34, t: 0.8, flames: 0.34, seed: 0.12 * k, flower: 0.3 }, near); // prettier-ignore
    if (near) arch(b, { w: 1.56, y: y + H - 1.12, rise: 0.72, z: 2.95, band: 0.2, t: 0.3, flames: 0, seed: 0.5, fill: 'none', fine: false }, near); // prettier-ignore
    b.pop();
  }
  const q = pen(y + H + 0.3);
  q.foot = y;
  q.ledge(0).lean(0.3, 0.4, K.petal, LIME, 0.7).ledge(0.1).band(0.25, K.jewel, LIME, 0.3);
  // shrinking roofs edged with leaves, curving in towards the spire
  for (let i = 0; i < 5; i++) {
    const s = [1, 0.86, 0.68, 0.52, 0.4][i];
    q.ledge(-0.14 * s)
      .lean(-0.5 * s, 0.26 * s, K.china, 0x93a894)
      .lean(-0.04, 0.72 * s, K.leaf, LIME, 0.2 * i)
      .ledge(0.1 * s)
      .band(0.17 * s, K.jewel, LIME, 0.2 * i);
  }
  const R = q.end().filter((_, i) => near || i < 4 || (i % 5 !== 4 && i % 5 !== 2));
  stack(b, { r: 2.9, f: 1.7, n: near ? 2 : 1 }, R.map((w) => ({ ...w, d: undefined, s: max(0.16, (2.9 + w.d * 1.02) / 2.9) })), { inner: 0.7 }); // prettier-ignore
  const e = q.y,
    r = max(0.16, (2.9 + q.d * 1.02) / 2.9) * 2.9;
  b.ink(LIME, K.leaf, 0.3).rev([[r * 1.0, 0], [r * 0.85, 0.5], [r * 0.62, 0.6], [r * 0.58, 1.3], [r * 0.36, 1.4], [r * 0.3, 2.3], [r * 0.12, 2.7]], near ? 12 : 5, 0, e, 0); // prettier-ignore
  b.ink(GOLD, K.gold).rev([[0.1, 0], [0.17, 0.2], [0.05, 0.5], [0.01, 16.8 - e - 2.7]], near ? 8 : 3, 0, e + 2.7, 0); // prettier-ignore
}
// ---- the platform with its bays, parapet, eight flights of steps ----
// one eighth of the outline: along the side, distance from the middle
const BAY = [[0, 28.3], [6.2, 28.3], [6.2, 27.2], [7.2, 27.2], [7.2, 26], [8.2, 26], [8.2, 24.2], [16.2, 24.2], [16.2, 26], [17.3, 26], [17.3, 27.2], [18.3, 27.2], [18.3, 28.3], [26.2, 28.3], [26.2, 27.25], [27.25, 27.25]]; // prettier-ignore
export function platform(b, near) {
  const O = [];
  for (let k = 0; k < 4; k++) {
    const half = BAY.slice(1),
      all = [...half.map(([x, r]) => [-x, r]).reverse(), ...half.slice(0, -1)];
    // side k faces +z turned by k quarter turns; walk it so that the outside stays on the right
    for (const [x, r] of all)
      O.push([x * cos((k * PI) / 2) + r * sin((k * PI) / 2), -x * sin((k * PI) / 2) + r * cos((k * PI) / 2)]);
  }
  // O runs along -x..x on the +z side: seen from above (z down) that is counter-clockwise, outside on the right
  const n = O.length,
    wall = (g0, y0, g1, y1, k, c, q) => {
      b.ink(c, k, q);
      for (let i = 0; i < n; i++) {
        const a = off(O, i, g0),
          e = off(O, (i + 1) % n, g0),
          f = off(O, (i + 1) % n, g1),
          h = off(O, i, g1);
        b.quad([a[0], y0, a[1]], [e[0], y0, e[1]], [f[0], y1, f[1]], [h[0], y1, h[1]], [0.72, 0.72, 0.95, 0.95]);
      }
    };
  b.foot(-0.3);
  wall(0.15, 0, 0.15, 0.35, K.lime, WARM);
  if (near) {
    wall(0.15, 0.35, 0.04, 0.35, K.lime, SHADE);
    wall(0.04, 0.35, -0.1, 0.62, K.petal, LIME, 0.2);
  }
  wall(-0.1, near ? 0.62 : 0.35, -0.1, near ? 1.24 : 1.42, K.jewel, LIME, 0.4);
  if (near) wall(-0.1, 1.24, 0.06, 1.42, K.petal, LIME, 0.8);
  wall(0.06, 1.42, 0.06, FLOOR, K.lime, WARM);
  if (near) wall(0.06, FLOOR, -0.02, FLOOR + 0.01, K.lime, SHADE);
  b.foot(-1e3).ink(0x999285, K.slabs, 0.3);
  b.floor(O, FLOOR);
  b.foot(-0.3);
  // parapet with a gap at the eight flights
  const gate = 12.2,
    gw = 1.25;
  for (let i = 0; i < n; i++) {
    const a = off(O, i, 0),
      e = off(O, (i + 1) % n, 0),
      c = off(O, i, -0.28),
      d = off(O, (i + 1) % n, -0.28),
      L = Math.hypot(e[0] - a[0], e[1] - a[1]),
      seg = (t0, t1) => {
        const m = (p, q, t) => [p[0] + (q[0] - p[0]) * t, p[1] + (q[1] - p[1]) * t],
          A = m(a, e, t0),
          B = m(a, e, t1),
          C = m(c, d, t0),
          D = m(c, d, t1),
          y = FLOOR,
          h = 0.95;
        b.ink(LIME, K.pierced, 0.3).quad([A[0], y, A[1]], [B[0], y, B[1]], [B[0], y + h, B[1]], [A[0], y + h, A[1]]);
        if (near) b.quad([D[0], y, D[1]], [C[0], y, C[1]], [C[0], y + h, C[1]], [D[0], y + h, D[1]], 0.85);
        b.ink(WARM, K.lime).quad([A[0], y + h, A[1]], [B[0], y + h, B[1]], [D[0], y + h, D[1]], [C[0], y + h, C[1]]);
      };
    if (L > 7.5 && L < 8.5 && abs(max(abs(a[0]), abs(a[1])) - 24.2) < 0.1) {
      const t = 0.5 - gw / L;
      seg(0, t);
      seg(1 - t, 1);
    } else seg(0, 1);
  }
  for (let k = 0; k < 4; k++)
    for (const s of [1, -1]) {
      b.push()
        .turn((k * PI) / 2)
        .move(s * gate, 0, 0);
      flight(b, 26.6, 0, 24.1, FLOOR, 1.0, near);
      b.pop();
    }
}
// corner i of an outline pushed outward by g along both of its walls
export const off = (O, i, g) => {
  const n = O.length,
    p = O[(i + n - 1) % n],
    q = O[i],
    r = O[(i + 1) % n],
    a = [q[0] - p[0], q[1] - p[1]],
    c = [r[0] - q[0], r[1] - q[1]],
    la = Math.hypot(...a) || 1,
    lc = Math.hypot(...c) || 1,
    n1 = [-a[1] / la, a[0] / la],
    n2 = [-c[1] / lc, c[0] / lc],
    k = 1 + n1[0] * n2[0] + n1[1] * n2[1];
  return k < 0.1 ? [q[0] + n1[0] * g, q[1] + n1[1] * g] : [q[0] + ((n1[0] + n2[0]) * g) / k, q[1] + ((n1[1] + n2[1]) * g) / k];
};
