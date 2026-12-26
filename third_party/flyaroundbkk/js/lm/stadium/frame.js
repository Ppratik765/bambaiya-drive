// Outside the bowl: 144 leaning concrete ribs, the concourses behind them, stairs and ramps up to the first floor, the entrance hall in the west.
// Everything here is drawn from any distance, so it is kept to large plain faces; fine() adds rails, lamps and steps for the near view.
import { T } from './skin.js';
import { C, R, RIBS, STOREY, LEAN, face, rimAt, rake, behind, ringAt } from './plan.js';
import { CONC, PALE } from './bowl.js';
const TAU = Math.PI * 2;
export const cyl = (a, r, y) => [C[0] + Math.cos(a) * r, y, -(C[1] + Math.sin(a) * r)];
const quad = (m, a, b, c, d, uv) => m.poly([a, b, c, d], uv);
export const DEG = Math.PI / 180;
// gates with a broad stair, degrees round the circle; ramps: from, to
export const GATES = [0, 38, 66, 114, 246, 294, 322],
  RAMPS = [
    [8, 31],
    [352, 329],
  ],
  HALL = [166, 194];
const inHall = (g) => g > HALL[0] - 1 && g < HALL[1] + 1;
// bar with four long faces along a line of [a, r, y] in cylinder coordinates: w wide round the circle, h deep outwards
function fin(m, a, P, w) {
  const e = (w / 2 / R) * 1.0;
  let v = 0;
  for (let i = 1; i < P.length; i++) {
    const [r0, i0, y0] = P[i - 1],
      [r1, i1, y1] = P[i],
      l = Math.hypot(r1 - r0, y1 - y0);
    quad(m, cyl(a - e, r0, y0), cyl(a + e, r0, y0), cyl(a + e, r1, y1), cyl(a - e, r1, y1), [[0, v], [w, v], [w, v + l], [0, v + l]]); // prettier-ignore
    for (const s of [-1, 1]) quad(m, cyl(a + s * e, i0, y0), cyl(a + s * e, r0, y0), cyl(a + s * e, r1, y1), cyl(a + s * e, i1, y1), [[0, v], [r0 - i0, v], [r0 - i0, v + l], [0, v + l]]); // prettier-ignore
    v += l;
  }
}
const step = TAU / RIBS;
// the ribs, stairs and ramps; index.js leaves these out beyond two and a half kilometres, where a rib is thinner than a pixel
export function ribs(m) {
  for (let i = 0; i < RIBS; i++) {
    const a = (i + 0.5) * step,
      top = rimAt(a) - 0.4,
      f0 = face(a, 0),
      hall = inHall(a / DEG);
    // the rib: deeper at the foot than at the rim
    m.ink([0xaca59a, 0xa8a195, 0xb0a99d, 0xa39c90][((i * 5) % 7) % 4], T.concrete, [(i * 53) % 256, 0, 0])
      .panel(0, 2.4)
      .flood(0.34, 0, 26);
    fin(
      m,
      a,
      hall
        ? [[f0 + LEAN * 6 + 0.9, f0 - 0.5, 6.2], [R + 0.75, R - 0.7, top]]
        : [[f0 + 1.7, f0 - 1.4, 0], [f0 + LEAN * 4 + 0.85, f0 + LEAN * 4 - 1.2, 4], [R + 0.75, R - 0.7, top]],
      0.62,
    ); // prettier-ignore
    m.flood(0);
  }
  m.flood(0.2, 0, 14);
  for (const g of GATES) stair(m, g * DEG);
  for (const [g0, g1] of RAMPS) ramp(m, g0 * DEG, g1 * DEG);
  m.flood(0);
}
// what lies between one rib and the next: the dark of the concourses and their parapets
// tops: only the tops of the parapets, which nobody can make out from afar
export function shell(m, tops = false) {
  for (let i = 0; i < RIBS; i++) {
    const a = (i + 0.5) * step,
      hall = inHall(a / DEG),
      b = a + step,
      mid = a + step / 2,
      low = Math.min(rimAt(a), rimAt(b)) - 1.3,
      L = step * R,
      lo = hall ? 6 : 0;
    m.ink(CONC, T.under).panel(L, 0);
    const u0 = i * L,
      ta = rimAt(a) - 1.2,
      tb = rimAt(b) - 1.2;
    if (!tops) quad(m, cyl(a, face(a, lo) - 1, lo), cyl(b, face(b, lo) - 1, lo), cyl(b, face(b, tb) - 1, tb), cyl(a, face(a, ta) - 1, ta), [[u0, lo], [u0 + L, lo], [u0 + L, tb], [u0, ta]]); // prettier-ignore
    for (let k = 1; k * STOREY + 2.4 < low; k++) {
      const y = k * STOREY,
        r = (h, z = 0) => face(mid, h) + z,
        hi = y + 1.15,
        lw = y - 0.75;
      if (GATES.some((g) => k === 1 && Math.abs(((mid / DEG - g + 540) % 360) - 180) < 1.9)) continue;
      m.ink(k % 2 ? PALE : 0xb9b3a7, T.concrete)
        .panel(0, -1.9)
        .flood(0.26, 4, 30);
      if (!tops) quad(m, cyl(a, r(lw), lw), cyl(b, r(lw), lw), cyl(b, r(hi), hi), cyl(a, r(hi), hi), [[u0, 0], [u0 + L, 0], [u0 + L, 1.9], [u0, 1.9]]); // prettier-ignore
      m.flood(0).panel(0, 0);
      if (tops) quad(m, cyl(a, r(hi), hi), cyl(b, r(hi), hi), cyl(b, r(hi, -1.05), hi), cyl(a, r(hi, -1.05), hi));
    }
  }
  if (!tops) hall(m);
}
// a straight stair from the plaza to the first floor
const RUN = 11.2,
  SW = 7.4;
function stair(m, a) {
  const f = face(a, STOREY) - 0.9,
    r0 = f + 2.2,
    r1 = r0 + RUN,
    P = (r, x, y) => {
      const c = Math.cos(a),
        s = Math.sin(a);
      return [C[0] + c * r - s * x, y, -(C[1] + s * r + c * x)];
    },
    w = SW / 2;
  m.ink(CONC, T.concrete).panel(0, 0);
  quad(m, P(r1, -w, 0.02), P(r1, w, 0.02), P(r0, w, STOREY), P(r0, -w, STOREY)); // the slope; steps lie on it from near
  quad(m, P(r0, -w, STOREY), P(r0, w, STOREY), P(f, w, STOREY), P(f, -w, STOREY));
  m.ink(PALE, T.concrete);
  for (const s of [-1, 1]) {
    const x = s * w,
      o = s * (w + 0.3);
    for (const q of [x, o]) {
      m.poly([P(r1 + 0.6, q, 0), P(r1 + 0.6, q, 1), P(r0, q, STOREY + 1.05), P(f, q, STOREY + 1.05), P(f, q, 0)].slice(0, 5));
    }
    quad(m, P(r1 + 0.6, x, 1), P(r1 + 0.6, o, 1), P(r0, o, STOREY + 1.05), P(r0, x, STOREY + 1.05));
    quad(m, P(r0, x, STOREY + 1.05), P(r0, o, STOREY + 1.05), P(f, o, STOREY + 1.05), P(f, x, STOREY + 1.05));
    quad(m, P(r1 + 0.6, x, 0), P(r1 + 0.6, o, 0), P(r1 + 0.6, o, 1), P(r1 + 0.6, x, 1));
  }
}
function ramp(m, a0, a1) {
  const N = 12,
    w0 = R + 2.4,
    w1 = R + 6.2;
  for (let i = 0; i < N; i++) {
    const a = a0 + ((a1 - a0) * i) / N,
      b = a0 + ((a1 - a0) * (i + 1)) / N,
      ya = (STOREY * i) / N,
      yb = (STOREY * (i + 1)) / N,
      h = 1.05;
    m.ink(0xa09a90, T.concrete).panel(0, 0);
    quad(m, cyl(a, w0, ya), cyl(a, w1, ya), cyl(b, w1, yb), cyl(b, w0, yb));
    quad(m, cyl(a, w0, Math.max(0, ya - 0.45)), cyl(b, w0, yb - 0.45), cyl(b, w1, yb - 0.45), cyl(a, w1, Math.max(0, ya - 0.45)));
    m.ink(PALE, T.concrete);
    for (const r of [w0, w1]) {
      quad(m, cyl(a, r, Math.max(0, ya - 0.45)), cyl(b, r, Math.max(0, yb - 0.45)), cyl(b, r, yb + h), cyl(a, r, ya + h));
      const o = r === w0 ? r + 0.2 : r - 0.2;
      quad(m, cyl(a, r, ya + h), cyl(b, r, yb + h), cyl(b, o, yb + h), cyl(a, o, ya + h));
      quad(m, cyl(a, o, ya), cyl(b, o, yb), cyl(b, o, yb + h), cyl(a, o, ya + h));
    }
    if (i > 3 && i % 2) {
      m.ink(CONC, T.concrete);
      const e = 0.35 / R;
      for (const s of [-1, 1])
        quad(m, cyl(a + s * e, w0 + 1, 0), cyl(a + s * e, w1 - 1, 0), cyl(a + s * e, w1 - 1, ya), cyl(a + s * e, w0 + 1, ya));
      for (const r of [w0 + 1, w1 - 1]) quad(m, cyl(a - e, r, 0), cyl(a + e, r, 0), cyl(a + e, r, ya), cyl(a - e, r, ya));
    }
  }
  // the bridge from its head to the concourse
  const s = Math.sign(a1 - a0),
    b = a1 + s * 2.2 * DEG,
    f = R - 4;
  m.ink(0xa09a90, T.concrete);
  quad(m, cyl(a1, f, STOREY), cyl(a1, w1, STOREY), cyl(b, w1, STOREY), cyl(b, f, STOREY));
  m.ink(PALE, T.concrete);
  quad(m, cyl(a1, w1, STOREY - 0.45), cyl(b, w1, STOREY - 0.45), cyl(b, w1, STOREY + 1.05), cyl(a1, w1, STOREY + 1.05));
  quad(m, cyl(b, f, STOREY - 0.45), cyl(b, w1, STOREY - 0.45), cyl(b, w1, STOREY + 1.05), cyl(b, f, STOREY + 1.05));
}
// the entrance hall under the west stand: two glazed storeys and a deep canopy on round columns
function hall(m) {
  const N = 10,
    A = HALL.map((g) => g * DEG),
    at = (i) => A[0] + ((A[1] - A[0]) * i) / N,
    g = R - 1.5,
    c0 = R - 2,
    c1 = R + 9;
  for (let i = 0; i < N; i++) {
    const a = at(i),
      b = at(i + 1),
      L = ((A[1] - A[0]) * R) / N;
    m.ink(0x8f8a80, T.glass).panel(L / 4, 3.1);
    quad(m, cyl(a, g, 0), cyl(b, g, 0), cyl(b, g, 6.2), cyl(a, g, 6.2), [[i * L, 0], [i * L + L, 0], [i * L + L, 6.2], [i * L, 6.2]]); // prettier-ignore
    m.ink(0xcfcabd, T.concrete).panel(0, 0).flood(0.4, 6, 9);
    quad(m, cyl(a, c1, 5.7), cyl(b, c1, 5.7), cyl(b, c1, 7.6), cyl(a, c1, 7.6));
    quad(m, cyl(a, c0, 7.6), cyl(a, c1, 7.6), cyl(b, c1, 7.6), cyl(b, c0, 7.6));
    m.flood(0.55, 5.7, 9);
    quad(m, cyl(a, c0, 5.7), cyl(b, c0, 5.7), cyl(b, c1, 5.7), cyl(a, c1, 5.7));
    m.flood(0);
  }
  for (const a of A) quad(m, cyl(a, c0, 5.7), cyl(a, c1, 5.7), cyl(a, c1, 7.6), cyl(a, c0, 7.6));
  for (let i = 0; i <= N; i += 2) {
    const p = cyl(at(i), c1 - 1.4, 0);
    m.ink(PALE, T.concrete).flood(0.4, 0, 8);
    m.loft([[0.45, 0], [0.45, 5.7]], 8, p[0], 0, p[2]); // prettier-ignore
    m.flood(0);
  }
}
// ---- near ----
export function* fine(m) {
  const step = TAU / RIBS;
  for (const g of GATES) {
    const a = g * DEG,
      f = face(a, STOREY) - 0.9,
      r0 = f + 2.2,
      n = 34,
      w = SW / 2,
      c = Math.cos(a),
      s = Math.sin(a),
      P = (r, x, y) => [C[0] + c * r - s * x, y, -(C[1] + s * r + c * x)];
    for (let i = 0; i < n; i++) {
      const r = r0 + RUN * (1 - i / n),
        y = (STOREY * (i + 1)) / n,
        z = r - RUN / n;
      m.ink(i % 12 === 11 ? PALE : CONC, T.concrete).panel(0, 0);
      quad(m, P(r, -w, y - STOREY / n - 0.01), P(r, w, y - STOREY / n - 0.01), P(r, w, y), P(r, -w, y));
      quad(m, P(r, -w, y), P(r, w, y), P(z, w, y), P(z, -w, y));
    }
    m.ink(0x9aa0a3, T.plain);
    for (const x of [-w / 3, w / 3]) {
      m.rod(P(r0 + RUN, x, 0.95), P(r0, x, STOREY + 0.95), 0.03, 0.03, 5);
      for (let k = 0; k <= 5; k++) m.rod(P(r0 + (RUN * k) / 5, x, STOREY * (1 - k / 5)), P(r0 + (RUN * k) / 5, x, STOREY * (1 - k / 5) + 0.95), 0.025, 0.025, 4); // prettier-ignore
    }
  }
  yield;
  for (let i = 0; i < RIBS; i++) {
    const a = (i + 0.5) * step,
      b = a + step,
      mid = a + step / 2,
      deg = mid / DEG;
    if (!inHall(deg)) {
      // the plinth of the rib, and at every other bay a steel gate across the ground floor
      const p = cyl(a, face(a, 0) + 0.2, 0);
      m.push().move(...p).turn(a).ink(0x7f7a71, T.concrete).box(0, 0, 0, 3.7, 0.35, 0.95).pop(); // prettier-ignore
      if (i % 3 !== 1) {
        const r = face(mid, 0) - 0.8,
          L = step * R;
        m.ink(0x54606a, T.net).panel(0.16, 0.16);
        quad(m, cyl(a, r, 0.05), cyl(b, r, 0.05), cyl(b, r + 0.3, 2.5), cyl(a, r + 0.3, 2.5), [[0, 0], [L, 0], [L, 0.32], [0, 0.32]]); // prettier-ignore
      }
    }
    // long cloths in the national colours hang on some of the ribs, held off the concrete by two rods
    if (i % 5 === 2 && !inHall(a / DEG) && rimAt(a) > 12.6) {
      const y0 = 5.2,
        y1 = Math.min(rimAt(a) - 2.6, 15.5),
        e = 0.52 / R,
        out = (y) => face(a, y) + (y < 4 ? 1.1 : 0.95);
      let f = 0;
      for (const [c, k] of i % 10 === 2
        ? [
            [0x9e1b30, 1],
            [0xeceae2, 2],
            [0x2a2f55, 4],
            [0xeceae2, 5],
            [0x9e1b30, 6],
          ]
        : [
            [0x1f4b96, 5],
            [0xe0ab2c, 5.4],
            [0x1f4b96, 6],
          ]) {
        // prettier-ignore
        const p = y0 + ((y1 - y0) * f) / 6,
          q = y0 + ((y1 - y0) * k) / 6;
        m.ink(c, T.plain).panel(0, 0);
        quad(m, cyl(a - e, out(p), p), cyl(a + e, out(p), p), cyl(a + e, out(q), q), cyl(a - e, out(q), q));
        f = k;
      }
      m.ink(0x8d9295, T.plain);
      for (const y of [y0, y1]) m.rod(cyl(a - e * 1.15, out(y) - 0.02, y), cyl(a + e * 1.15, out(y) - 0.02, y), 0.035, 0.035, 4);
    }
    // a rain pipe down every fourth rib
    if (i % 4 === 0) {
      const top = rimAt(a) - 1.5,
        e = 0.42 / R;
      m.ink(0x8c8a84, T.plain).rod(cyl(a + e, face(a, 0) + 0.6, 0.2), cyl(a + e, face(a, top) + 0.1, top), 0.08, 0.08, 5);
    }
    // rails on the parapets of the concourses
    const low = Math.min(rimAt(a), rimAt(b)) - 1.3;
    for (let k = 1; k * STOREY + 2.4 < low; k++) {
      const y = k * STOREY + 1.15,
        r = face(mid, y) - 0.25;
      m.ink(0x9aa0a3, T.plain).rod(cyl(a, r, y + 0.22), cyl(b, r, y + 0.22), 0.035, 0.035, 4);
      const w = y - 1.9,
        o = face(mid, w);
      m.ink(CONC, T.concrete).panel(0, 0);
      quad(m, cyl(a, o - 1.05, w), cyl(b, o - 1.05, w), cyl(b, o, w), cyl(a, o, w)); // the underside of the parapet
    }
    if (i % 24 === 23) yield;
  }
}
// what the seats lie on above any point of the ring, for things that stand on the stand
export const deck = (a, r) => {
  const [p, q] = ringAt(a, r);
  return rake(behind(p, q));
};
