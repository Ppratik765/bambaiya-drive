// Lays the ground of the site: slabs over the whole of it, then lawns, car parks, roads with their kerbs, the plaza and the field, in that order.
import { Mk, inset } from '../oldtown/mk.js';
import { G } from './turf.js';
import { EDGE, ROADS, RING, CIRCLES, LAWNS, PARKS, COURTS, ring, mid } from './places.js';
import { FRONT, HALF, world } from './plan.js';
const Y = 0.045;
export const CAR = { bay: 2.6, deep: 5.2, lane: 6 };
const ccw = (P) => {
  let a = 0;
  P.forEach((p, i) => {
    const q = P[(i + 1) % P.length];
    a += p[0] * q[1] - q[0] * p[1];
  });
  return a > 0 ? P : [...P].reverse();
};
// corners cut round
export const soft = (P) => {
  for (let k = 0; k < 1; k++)
    P = P.flatMap((p, i) => {
      const q = P[(i + 1) % P.length],
        l = Math.hypot(q[0] - p[0], q[1] - p[1]),
        t = Math.min(0.25, 5 / l);
      return [[p[0] + (q[0] - p[0]) * t, p[1] + (q[1] - p[1]) * t], [q[0] - (q[0] - p[0]) * t, q[1] - (q[1] - p[1]) * t]]; // prettier-ignore
    });
  return P;
};
// strip along a line, from u0 to u1 metres to its right
function strip(m, P, u0, u1, closed) {
  const n = P.length,
    B = [];
  let s = 0;
  for (let i = 0; i < n + (closed ? 1 : 0); i++) {
    const p = P[i % n],
      a = closed ? P[(i + n - 1) % n] : P[Math.max(0, i - 1)],
      c = closed ? P[(i + 1) % n] : P[Math.min(n - 1, i + 1)],
      l0 = Math.hypot(p[0] - a[0], p[1] - a[1]) || 1,
      l1 = Math.hypot(c[0] - p[0], c[1] - p[1]) || 1;
    let x = (p[0] - a[0]) / l0 + (c[0] - p[0]) / l1,
      y = (p[1] - a[1]) / l0 + (c[1] - p[1]) / l1;
    const l = Math.hypot(x, y) || 1;
    x /= l;
    y /= l;
    if (i) s += Math.hypot(p[0] - P[(i - 1) % n][0], p[1] - P[(i - 1) % n][1]);
    B.push([[p[0] + y * u0, p[1] - x * u0], [p[0] + y * u1, p[1] - x * u1], s]); // prettier-ignore
  }
  for (let i = 1; i < B.length; i++) {
    const [a, b, s0] = B[i - 1],
      [c, d, s1] = B[i];
    m.poly([[a[0], Y, -a[1]], [b[0], Y, -b[1]], [d[0], Y, -d[1]], [c[0], Y, -c[1]]], [[u0, s0], [u1, s0], [u1, s1], [u0, s1]]); // prettier-ignore
  }
}
export function ground() {
  const m = new Mk();
  m.at(0, 0, 0);
  m.ink(0x99928a, G.slabs).panel(3, 3).flat(EDGE, Y, [], 0.12);
  for (const P0 of LAWNS) {
    const P = soft(ccw(P0));
    m.ink(0xb8b2a6, G.kerb).flat(inset(P, -0.22), Y);
    m.ink(0xffffff, G.lawn).flat(P, Y);
  }
  for (const [x, y, a, L, n] of PARKS) {
    const D = CAR.deep * 2 + CAR.lane,
      c = Math.cos(a),
      s = Math.sin(a),
      P = (u, v) => [x + c * u - s * v, y + s * u + c * v],
      hw = (n * D) / 2 + 3;
    m.at(0, 0, 0);
    m.ink(0x6e6c69, G.asphalt).flat([P(-L / 2 - 6, -hw), P(L / 2 + 6, -hw), P(L / 2 + 6, hw), P(-L / 2 - 6, hw)], Y); // prettier-ignore
    m.at(x, y, a).ink(0x6a6865, G.bays).panel(CAR.bay, 0);
    for (let i = 0; i < n; i++) {
      const v = (i - (n - 1) / 2) * D,
        h = CAR.deep + 0.3;
      m.poly([[-L / 2, Y, -v + h], [L / 2, Y, -v + h], [L / 2, Y, -v - h], [-L / 2, Y, -v - h]], [[-L / 2, -h], [L / 2, -h], [L / 2, h], [-L / 2, h]]); // prettier-ignore
    }
  }
  for (const [x, y, a, l, w, c] of COURTS) {
    const p = (u, v) => [u, Y, -v];
    m.at(x, y, a).ink(c, G.court).panel(l, w);
    m.poly([p(-l, -w), p(l, -w), p(l, w), p(-l, w)], [[-l, -w], [l, -w], [l, w], [-l, w]]); // prettier-ignore
  }
  m.at(0, 0, 0);
  // kerbs of every road first, then the roads, so that they run into each other without a step
  const loops = [[3.6, 0, ring(RING, 96)], ...CIRCLES.map(([x, y, r, h]) => [h, 2, Array.from({ length: 28 }, (_, i) => [x + Math.cos((i / 28) * 6.2832) * r, y + Math.sin((i / 28) * 6.2832) * r])])]; // prettier-ignore
  const all = [...ROADS.map((r) => [...r, false]), ...loops.map((r) => [...r, true])];
  for (const [h, , P, c] of all) {
    m.ink(0xb8b2a6, G.kerb);
    strip(m, P, -h - 0.3, h + 0.3, c);
  }
  for (const [h, k, P, c] of all) {
    m.ink(0x67655f, G.road).panel(h, k);
    strip(m, P, -h, h, c);
  }
  for (const [x, y, r, h] of CIRCLES) {
    const P = Array.from({ length: 24 }, (_, i) => [x + Math.cos((i / 24) * 6.2832) * (r - h), y + Math.sin((i / 24) * 6.2832) * (r - h)]); // prettier-ignore
    m.ink(0xc9c3b6, G.kerb).flat(P, Y);
    m.ink(0xffffff, G.lawn).flat(inset(P, 0.35), Y);
  }
  // the plaza up to the ring road, with the way in from the south
  m.ink(0xc9c3b6, G.kerb).flat(ring(RING - 3.6, 96), Y);
  m.ink(0xa8a093, G.pavers).flat(ring(RING - 3.9, 96), Y);
  const oval = [];
  for (const [cy, a0] of [
    [HALF, 0],
    [-HALF, Math.PI],
  ])
    // prettier-ignore
    for (let i = 0; i <= 28; i++) {
      const a = a0 + (i / 28) * Math.PI;
      oval.push(world(Math.cos(a) * (FRONT + 0.1), cy + Math.sin(a) * (FRONT + 0.1)));
    }
  m.ink(0xffffff, G.field).flat(oval, Y);
  return m;
}
export { mid };
