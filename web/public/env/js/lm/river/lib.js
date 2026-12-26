// Geometry helpers of the riverside: plan curves, prisms, ribbons. Plan points are [east, north]; an outline runs counter-clockwise, outside on the right.
import earcut from '../../../lib/earcut.js';
import * as U from '../../hero/util.js';
import { M } from '../../build.js';
export { U, M };
export const { cos, sin, PI, hypot, max, min, abs, round, floor } = Math;
// local axes: at(u, v) is u metres along the bearing a (radians from east), v to its left
export const frame = (x, y, a) => (u, v) => [x + u * cos(a) - v * sin(a), y + u * sin(a) + v * cos(a)];
export const lengths = (P) => {
  const c = [0];
  for (let i = 1; i < P.length; i++) c.push(c[i - 1] + hypot(P[i][0] - P[i - 1][0], P[i][1] - P[i - 1][1]));
  return c;
};
// a smooth curve through plan points, cut into even steps
export function spline(P, step, closed = false) {
  const n = P.length,
    g = (i) => (closed ? P[(i + n) % n] : P[max(0, min(n - 1, i))]),
    F = [];
  for (let i = 0; i < (closed ? n : n - 1); i++) {
    const [a, b, c, d] = [g(i - 1), g(i), g(i + 1), g(i + 2)];
    for (let k = 0; k < 14; k++) {
      const t = k / 14,
        f = (j) =>
          0.5 *
          (2 * b[j] +
            (c[j] - a[j]) * t +
            (2 * a[j] - 5 * b[j] + 4 * c[j] - d[j]) * t * t +
            (3 * b[j] - a[j] - 3 * c[j] + d[j]) * t * t * t);
      F.push([f(0), f(1)]);
    }
  }
  F.push(closed ? F[0] : P[n - 1]);
  const c = lengths(F),
    L = c[c.length - 1],
    m = max(2, round(L / step)),
    o = [];
  let j = 0;
  for (let i = 0; i <= m; i++) {
    const s = (L * i) / m;
    while (j < c.length - 2 && c[j + 1] < s) j++;
    const t = (s - c[j]) / (c[j + 1] - c[j] || 1);
    o.push([F[j][0] + (F[j + 1][0] - F[j][0]) * t, F[j][1] + (F[j + 1][1] - F[j][1]) * t]);
  }
  if (closed) o.pop();
  return o;
}
// unit normals to the right of an open (or closed) line
export const normals = (P, closed = false) =>
  P.map((_, i) => {
    const n = P.length,
      a = closed ? P[(i + n - 1) % n] : P[max(0, i - 1)],
      b = closed ? P[(i + 1) % n] : P[min(n - 1, i + 1)],
      l = hypot(b[0] - a[0], b[1] - a[1]) || 1;
    return [(b[1] - a[1]) / l, -(b[0] - a[0]) / l];
  });
export const shift = (P, d, closed = false) => {
  const N = normals(P, closed);
  return P.map((p, i) => {
    const k = typeof d === 'function' ? d(i / (P.length - 1), i) : d;
    return [p[0] + N[i][0] * k, p[1] + N[i][1] * k];
  });
};
// rounded box between an ellipse (e = 2) and a rectangle (e large): half axes A along a, B across
export const oval = (x, y, a, A, B, e = 2.6, n = 40) => {
  const f = frame(x, y, a);
  return Array.from({ length: n }, (_, i) => {
    const t = (i / n) * 2 * PI,
      c = cos(t),
      s = sin(t);
    return f(A * Math.sign(c) * abs(c) ** (2 / e), B * Math.sign(s) * abs(s) ** (2 / e));
  });
};
// ---- for the Build kit, in plan metres after b.at(0, 0) ----
const P3 = (b, p, y) => b.P(p[0], y, -p[1]);
export const flatU = [[-9e3, 0], [-9e3, 0], [-9e3, 0], [-9e3, 0]]; // prettier-ignore
export function cap(b, P, y) {
  const I = earcut(P.flat());
  for (let i = 0; i < I.length; i += 3)
    b.tri(P3(b, P[I[i]], y), P3(b, P[I[i + 1]], y), P3(b, P[I[i + 2]], y), [b.P(0, 1, 0), b.P(0, 1, 0), b.P(0, 1, 0)], flatU);
  return b;
}
// upright walls along a line; o: closed, y0 and y1 numbers or functions of the point's number
export function sheet(b, P, y0, y1, closed = false) {
  const n = closed ? P.length : P.length - 1,
    f = (y, i) => (typeof y === 'function' ? y(i) : y);
  let s = 0;
  for (let i = 0; i < n; i++) {
    const p = P[i],
      j = (i + 1) % P.length,
      q = P[j],
      l = hypot(q[0] - p[0], q[1] - p[1]);
    b.quad(P3(b, p, f(y0, i)), P3(b, q, f(y0, j)), P3(b, q, f(y1, j)), P3(b, p, f(y1, i)), null, [
      [s, f(y0, i)],
      [s + l, f(y0, j)],
      [s + l, f(y1, j)],
      [s, f(y1, i)],
    ]);
    s += l;
  }
  return b;
}
export function prism(b, P, y0, y1, top = true) {
  P = U.ccw(P);
  sheet(b, P, y0, y1, true);
  if (top) cap(b, P, y1);
  return b;
}
// a slab that follows a line: from `inn` metres inside it to `out` metres outside, h thick, its underside at y (number or function of 0..1 and the point's number)
export function ribbon(b, P, y, { out = 1, inn = 0.2, h = 0.6, closed = false, lip = 0 } = {}) {
  const N = normals(P, closed),
    n = P.length,
    m = closed ? n : n - 1,
    v = (f, i) => (typeof f === 'function' ? f(i / (n - 1), i) : f),
    at = (i, d, z) => b.P(P[i][0] + N[i][0] * d, z, -(P[i][1] + N[i][1] * d));
  for (let i = 0; i < m; i++) {
    const j = (i + 1) % n,
      [a, c] = [v(y, i), v(y, j)],
      [o1, o2, h1, h2] = [v(out, i), v(out, j), v(h, i), v(h, j)],
      [k1, k2] = [v(inn, i), v(inn, j)];
    b.quad(at(i, o1, a), at(j, o2, c), at(j, o2, c + h2), at(i, o1, a + h1)); // edge
    b.quad(at(i, o1, a + h1), at(j, o2, c + h2), at(j, -k2, c + h2 + lip), at(i, -k1, a + h1 + lip)); // top
    b.quad(at(i, -k1, a), at(j, -k2, c), at(j, o2, c), at(i, o1, a)); // underside
    if (lip) b.quad(at(j, -k2, c), at(i, -k1, a), at(i, -k1, a + h1 + lip), at(j, -k2, c + h2 + lip));
  }
  return b;
}
// points every d metres along a line: [x, y, bearing of the line, metres so far]
export function every(P, d, first = d / 2) {
  const c = lengths(P),
    L = c[c.length - 1],
    o = [];
  let j = 0;
  for (let s = first; s < L; s += d) {
    while (j < c.length - 2 && c[j + 1] < s) j++;
    const t = (s - c[j]) / (c[j + 1] - c[j] || 1),
      [p, q] = [P[j], P[j + 1]];
    o.push([p[0] + (q[0] - p[0]) * t, p[1] + (q[1] - p[1]) * t, Math.atan2(q[1] - p[1], q[0] - p[0]), s]);
  }
  return o;
}
export const hash = (a, b = 0) => {
  const s = sin(a * 127.1 + b * 311.7) * 43758.5453;
  return s - floor(s);
};
// ---- plain volumes for the far view: [outline, y0, y1, colour, material]; drawn a little inside the fine walls so that these hide them ----
export function masses(b, list, slim = 0.45) {
  b.at(0, 0);
  for (const [P, y0, y1, ink, mat = M.rooms, top = true] of list) {
    b.ink(ink, mat);
    const I = U.inset(U.ccw(P), slim);
    prism(b, I, y0, y1 - slim, false);
    // roofs in the one far material that no floodlight reaches after dark
    if (top) cap(b.ink(0x8f897e, M.leaf), I, y1 - slim);
  }
  return b;
}
// a curved surface for the Build kit from f(t, r) -> [east, north, height], the same f that k.surface takes; `slim` pulls it in
export function skin(b, f, nu, nv, slim = 0.5) {
  const row = (r) => {
    const Q = Array.from({ length: nu + 1 }, (_, i) => f(i / nu, r));
    return Q.map((q, i) => {
      const a = Q[max(0, i - 1)],
        c = Q[min(nu, i + 1)],
        l = hypot(c[0] - a[0], c[1] - a[1]) || 1;
      return [q[0] - ((c[1] - a[1]) / l) * slim, q[1] + ((c[0] - a[0]) / l) * slim, q[2] - slim * r];
    });
  };
  let lo = row(0);
  const S = lengths(lo);
  for (let j = 1; j <= nv; j++) {
    const hi = row(j / nv);
    for (let i = 0; i < nu; i++) {
      const Q = [lo[i], lo[i + 1], hi[i + 1], hi[i]];
      b.quad(...Q.map((q) => b.P(q[0], q[2], -q[1])), null, [[S[i], lo[i][2]], [S[i + 1], lo[i + 1][2]], [S[i + 1], hi[i + 1][2]], [S[i], hi[i][2]]]); // prettier-ignore
    }
    lo = hi;
  }
  return b;
}
// a rod through 3D points [east, north, height]
export function tube(b, P, r, seg = 5) {
  for (let i = 1; i < P.length; i++) b.rod([P[i - 1][0], P[i - 1][2], -P[i - 1][1]], [P[i][0], P[i][2], -P[i][1]], r, r, seg);
  return b;
}
// a flat strip through 3D points, w wide along the direction d(i) -> [east, north], facing outwards
export function strip(b, P, w, d) {
  for (let i = 1; i < P.length; i++) {
    const [p, q] = [P[i - 1], P[i]],
      [a, c] = [d(i - 1), d(i)],
      h = w / 2;
    b.quad(
      b.P(p[0] - a[0] * h, p[2], -(p[1] - a[1] * h)),
      b.P(p[0] + a[0] * h, p[2], -(p[1] + a[1] * h)),
      b.P(q[0] + c[0] * h, q[2], -(q[1] + c[1] * h)),
      b.P(q[0] - c[0] * h, q[2], -(q[1] - c[1] * h)),
    );
  }
  return b;
}
// a plain gabled hall on four corners: eave and rise in metres, `n` roofs side by side, ridges along the longer side
export function shed(
  k,
  P,
  eave,
  rise,
  { style = 'rv-brick', roof = 0x8d4a34, n = 1, over = 0.7, mat = k.H.pipe, vent = false, seed } = {},
) {
  P = U.ccw(P);
  const [a, b, c, d] =
      hypot(P[1][0] - P[0][0], P[1][1] - P[0][1]) > hypot(P[2][0] - P[1][0], P[2][1] - P[1][1]) ? P : [P[1], P[2], P[3], P[0]],
    mix = (p, q, t) => [p[0] + (q[0] - p[0]) * t, p[1] + (q[1] - p[1]) * t];
  if (style) k.tower([a, b, c, d], 0, eave, style, { roof: false, seed });
  const wall = style ? k.style(style).wall : 0xb0a890,
    L = hypot(b[0] - a[0], b[1] - a[1]),
    ux = ((b[0] - a[0]) / L) * over,
    uy = ((b[1] - a[1]) / L) * over;
  k.solid((q) => {
    q.at(0, 0);
    const V = (p, h, s = 0) => q.P(p[0] + ux * s, h, -(p[1] + uy * s));
    for (let i = 0; i < n; i++) {
      const [t0, t1] = [i / n, (i + 1) / n],
        A0 = mix(a, d, t0), A1 = mix(a, d, t1), Am = mix(A0, A1, 0.5), // prettier-ignore
        B0 = mix(b, c, t0), B1 = mix(b, c, t1), Bm = mix(B0, B1, 0.5); // prettier-ignore
      q.ink(wall, k.H.white);
      q.tri(V(A1, eave), V(A0, eave), V(Am, eave + rise));
      q.tri(V(B0, eave), V(B1, eave), V(Bm, eave + rise));
      const w = hypot(A1[0] - A0[0], A1[1] - A0[1]) / 2,
        e = 0.45 / w, // eaves hang over a little
        E = (p, m, s) => [m[0] + (p[0] - m[0]) * (1 + s * e), m[1] + (p[1] - m[1]) * (1 + s * e)],
        lo = eave - rise * e + 0.14;
      q.ink(roof, mat);
      for (const [p, m, r, m2, f] of [[A0, Am, B0, Bm, 1], [B1, Bm, A1, Am, -1]]) // prettier-ignore
        q.quad(V(E(p, m, 1), lo, -f), V(E(r, m2, 1), lo, f), V(m2, eave + rise + 0.14, f), V(m, eave + rise + 0.14, -f), null, [[0, 0], [L, 0], [L, w], [0, w]]); // prettier-ignore
      if (vent) {
        const [p, r] = [mix(Am, Bm, 0.12), mix(Am, Bm, 0.88)],
          mm = mix(p, r, 0.5),
          an = Math.atan2(r[1] - p[1], r[0] - p[0]),
          l = hypot(r[0] - p[0], r[1] - p[1]);
        q.push()
          .at(mm[0], mm[1], an, eave + rise - 0.3)
          .ink(0x4a4a46, k.H.grille)
          .box(0, 0, 0, l, 1.1, w * 0.36);
        for (const s of [-1, 1]) q.quad(q.P((-l / 2 - 0.5) * s, 0.95, w * 0.3 * s), q.P((l / 2 + 0.5) * s, 0.95, w * 0.3 * s), q.P((l / 2 + 0.5) * s, 1.7, 0), q.P((-l / 2 - 0.5) * s, 1.7, 0)); // prettier-ignore
        q.pop();
      }
    }
  });
}

// a hipped tile roof over a rectangle: centre, bearing, length, width; eaves at y, ridge `rise` higher
export function hip(b, x, yN, a, L, W, y, rise, color, mat, over = 0.7) {
  const [l, w] = [L / 2 + over, W / 2 + over],
    r = max(0, l - w),
    q = (...p) => b.P(...p);
  b.push().at(x, yN, a, 0).ink(color, mat);
  const u = [[0, 0], [L, 0], [L - w, w], [w, w]]; // prettier-ignore
  for (const s of [1, -1]) {
    b.quad(q(-l * s, y, w * s), q(l * s, y, w * s), q(r * s, y + rise, 0), q(-r * s, y + rise, 0), null, u);
    b.tri(q(l * s, y, w * s), q(l * s, y, -w * s), q(r * s, y + rise, 0), null, [[0, 0], [2 * w, 0], [w, w]]); // prettier-ignore
  }
  return b.pop();
}

// floodlights along the foot of every wall of an outline that is at least `least` metres long
export function flood(k, P, y, high, o = {}, least = 7) {
  P = U.ccw(P);
  P.forEach((p, i) => {
    const q = P[(i + 1) % P.length];
    if (hypot(q[0] - p[0], q[1] - p[1]) >= least) k.wash(p, q, y, high, o);
  });
}

// a table for four under a parasol: turned foot, bentwood chairs, a candle lamp; `color` is the canvas
export function tables(k) {
  const H = k.H;
  return k.prop('river table', (b) => {
    b.ink(0xffffff, H.cloth).loft([[1.55, 2.02], [1.55, 2.2], [0.8, 2.52], [0.03, 2.78]], 8); // prettier-ignore
    b.ink(0x8a7048, H.plain).rod([0, 0, 0], [0, 2.92, 0], 0.028, 0.028, 5);
    b.ink(0x4a4640, H.steel).loft([[0.3, 0], [0.3, 0.06], [0.05, 0.1], [0.05, 0.7]], 8); // prettier-ignore
    b.ink(0x6a4e34, H.clean).loft([[0.42, 0.7], [0.44, 0.74], [0.02, 0.745]], 12); // prettier-ignore
    b.ink(0xffd9a0, H.neon).loft([[0.01, 0.75], [0.05, 0.78], [0.05, 0.86], [0.01, 0.9]], 5, 0.13, 0, 0.1); // prettier-ignore
    for (let i = 0; i < 4; i++) {
      b.push().turn(i * (PI / 2) + 0.4 + 0.25 * sin(i * 2.6)).move(0.78, 0, 0); // prettier-ignore
      b.ink(0x5a412c, H.clean).box(0, 0.43, 0, 0.4, 0.04, 0.4);
      for (const s of [-1, 1]) {
        b.rod([-0.17, 0, s * 0.17], [-0.16, 0.43, s * 0.16], 0.016, 0.016, 3);
        b.rod([0.2, 0, s * 0.18], [0.17, 0.44, s * 0.17], 0.016, 0.016, 3).rod([0.17, 0.44, s * 0.17], [0.25, 0.88, s * 0.16], 0.016, 0.014, 3);
      }
      b.push().move(0.235, 0.66, 0).tilt(0, -0.17).box(0, 0, 0, 0.025, 0.2, 0.34).pop(); // prettier-ignore
      b.pop();
    }
  }, { range: 260, shade: 'drum', lift: 0.72 }); // prettier-ignore
}
// a terrace along the water: lamp globes on posts with strings of bulbs between them, parasols over lit tables. P runs with the river on its right
// (or on its left with side -1).
export function terrace(k, P, h, { step = 7, side = 1, color = 0xffc27a, shade = 0xf1e8d6, tables: laid = true, seed = 1 } = {}) {
  const table = tables(k);
  const L = every(P, step, 1);
  k.solid((b) => {
    for (const [x, y] of L) {
      b.at(x, y, 0, h).ink(0x2f2c28, k.H.steel).rod([0, 0, 0], [0, 3.5, 0], 0.06, 0.05, 5);
      b.ink(0xffd398, k.H.neon).loft([[0.05, 3.5], [0.24, 3.62], [0.24, 3.86], [0.05, 3.98]], 7); // prettier-ignore
    }
  });
  L.forEach(([x, y, a], i) => {
    const n = L[i + 1];
    if (n) k.bulbs([x, y, h + 3.5], [n[0], n[1], h + 3.5], { n: 9, sag: 0.7 });
    k.glow(x, y, 6, color, 1.5, h + 0.1);
    if (!laid) return;
    for (const d of [2.6, 6]) {
      const r = hash(i * 3 + d, seed);
      if (r < 0.2) continue;
      const [u, v] = [x - side * sin(a) * d + cos(a) * (r * 2 + 1), y + side * cos(a) * d + sin(a) * (r * 2 + 1)];
      table(u, v, h, { a: a + r * 5, color: r < 0.7 ? shade : 0xb5723c });
      k.lamp(u, v, h + 1.9, { color, size: 0.16, power: 1.5 });
      k.glow(u, v, 3.4, color, 1.3, h + 0.1);
    }
  });
}

// A leaded window of small coloured panes under a pointed or round head, in a raised frame. at(s, t, o) -> point: s to the right, t up from the
// sill, o out of the wall. The glass is dull by day and glows after dark.
const JEWELS = [0x58431e, 0x4a3619, 0x3b1713, 0x18263b, 0x5d4d2e, 0x233326, 0x624e2b, 0x483b23, 0x132033, 0x524023];
export function stained(b, H, at, w, h, { round = false, frame = 0xd2b98e, thick = 0.13, seed = 0, jewels = JEWELS } = {}) {
  const n = max(2, Math.round(w / 0.42)),
    foot = h - (round ? w / 2 : w * 0.87),
    head = (s) => foot + (round ? Math.sqrt(max(0, (w / 2) ** 2 - s * s)) : Math.sqrt(max(0, w * w - (abs(s) + w / 2) ** 2))),
    cell = (s0, s1, y0, a, c, o) => b.quad(at(s0, y0, o), at(s1, y0, o), at(s1, c, o), at(s0, a, o)),
    m = max(3, Math.round(foot / 0.62)),
    dy = foot / m,
    g = 0.035; // half a lead
  for (let i = 0; i < n; i++) {
    const [s0, s1] = [-w / 2 + (i * w) / n, -w / 2 + ((i + 1) * w) / n];
    b.ink(0x1c1814, H.clean);
    cell(s0, s1, 0, head(s0), head(s1), 0.03);
    for (let j = 0; j <= m; j++) {
      const r = hash(min(i, n - 1 - i) * 7 + j * 3, seed + w), // the same on both sides, as such windows are
        y = j * dy + g,
        [a, c] = j < m ? [y + dy - 2 * g, y + dy - 2 * g] : [max(y, head(s0 + g) - g), max(y, head(s1 - g) - g)];
      b.ink(jewels[(r * jewels.length) | 0], H.neon);
      cell(s0 + g, s1 - g, y, a, c, 0.06);
    }
  }
  b.ink(frame, H.clean);
  const pts = [[-w / 2, 0], [w / 2, 0]]; // prettier-ignore
  for (let i = 0; i <= 8; i++) pts.push([(w / 2) * (1 - i / 4), head((w / 2) * (1 - i / 4))]);
  pts.forEach((p, i) => {
    const q = pts[(i + 1) % pts.length],
      [A, B] = [at(...p, 0.1), at(...q, 0.1)];
    if (hypot(p[0] - q[0], p[1] - q[1]) > 0.01) b.rod([A.x, A.y, A.z], [B.x, B.y, B.z], thick, thick, 4);
  });
}
// points and aims of floodlights in the frame of a building [east, north, bearing of its x axis]: x along, z to the right
export const local = ([X, Y, a], x, z, h) => [X + x * cos(a) + z * sin(a), Y + x * sin(a) - z * cos(a), h];
export const spots = (O, L, o) =>
  L.map(([x, z, h, u, w, t, more]) => ({ at: local(O, x, z, h), aim: local(O, u, w, t), ...o, ...more }));
// a turned body with soft light: the profile's [radius, height] points share their normals unless the line breaks by more than half a radian
export function lathe(b, prof, seg, x = 0, z = 0) {
  const S = [];
  for (let i = 1; i < prof.length; i++) {
    const [e, f] = [prof[i][1] - prof[i - 1][1], prof[i - 1][0] - prof[i][0]],
      l = hypot(e, f) || 1;
    S.push([e / l, f / l]);
  }
  const soft = (p, q) => {
    if (!q || p[0] * q[0] + p[1] * q[1] < 0.88) return p;
    const l = hypot(p[0] + q[0], p[1] + q[1]);
    return [(p[0] + q[0]) / l, (p[1] + q[1]) / l];
  };
  const V = b.P(0, 0, 0).constructor;
  for (let i = 1; i < prof.length; i++) {
    const [r0, y0] = prof[i - 1],
      [r1, y1] = prof[i],
      lo = soft(S[i - 1], S[i - 2]),
      hi = soft(S[i - 1], S[i]);
    for (let j = 0; j < seg; j++) {
      const [t, u] = [(j / seg) * 2 * PI, ((j + 1) / seg) * 2 * PI],
        p = (r, y, a) => b.P(x + r * cos(a), y, z + r * sin(a)),
        n = (m, a) => new V(m[0] * cos(a), m[1], m[0] * sin(a)),
        R = (r0 + r1) / 2;
      b.quad(p(r0, y0, u), p(r0, y0, t), p(r1, y1, t), p(r1, y1, u), [n(lo, u), n(lo, t), n(hi, t), n(hi, u)], [[u * R, y0], [t * R, y0], [t * R, y1], [u * R, y1]]); // prettier-ignore
    }
  }
  return b;
}
