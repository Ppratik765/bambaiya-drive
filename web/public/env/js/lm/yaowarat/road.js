// Yaowarat Road as a line to measure along: s runs in metres from the Odeon circle (0) towards the canal (1025), o to the left (south) of it.
import { HOUSES, LINE } from './lots.js';
import { rnd } from '../../hero/util.js';
export { HOUSES };
const N = LINE.length,
  D = LINE.slice(1).map((q, i) => Math.hypot(q[0] - LINE[i][0], q[1] - LINE[i][1])),
  A = [0];
for (const d of D) A.push(A.at(-1) + d);
export const KEY = '18_23_yw'; // under this name people, cables and furniture keep what belongs to the road
export const LENGTH = A[N - 1];
export const KERB = 5.55; // half the carriageway
// place on the line and the way it runs there, eased through the corners
export function dir(s) {
  const p = spot(s - 4),
    q = spot(s + 4);
  return Math.atan2(q[1] - p[1], q[0] - p[0]);
}
function spot(s) {
  s = Math.max(0.01, Math.min(LENGTH - 0.01, s));
  let i = 0;
  while (A[i + 1] < s) i++;
  const t = (s - A[i]) / D[i];
  return [LINE[i][0] + (LINE[i + 1][0] - LINE[i][0]) * t, LINE[i][1] + (LINE[i + 1][1] - LINE[i][1]) * t];
}
export function at(s, o = 0) {
  const [x, y] = spot(s),
    a = dir(s);
  return [x - Math.sin(a) * o, y + Math.cos(a) * o, a];
}
// how far along and how far to the left a place lies
export function along(x, y) {
  let best = 1e9,
    s = 0,
    o = 0;
  for (let i = 0; i < N - 1; i++) {
    const [ax, ay] = LINE[i],
      ex = LINE[i + 1][0] - ax,
      ey = LINE[i + 1][1] - ay,
      t = Math.max(0, Math.min(1, ((x - ax) * ex + (y - ay) * ey) / (D[i] * D[i]))),
      dx = x - ax - ex * t,
      dy = y - ay - ey * t,
      d = Math.hypot(dx, dy);
    if (d < best) ((best = d), (s = A[i] + D[i] * t), (o = Math.sign(ex * dy - ey * dx) * d));
  }
  return [s, o];
}
export const dice = (n) => {
  const r = rnd(n * 7919 + 13);
  r();
  return r;
};
// the houses, unpacked: { side, s0, s1, h, edges, name, P, front: [[p, q, length, angle]], mid }
export const houses = HOUSES.map(([side, s0, s1, h, edges, name, d], n) => {
  const P = [];
  let x = 0,
    y = 0;
  for (let i = 0; i < d.length; i += 2) P.push([(x += d[i]) / 10, (y += d[i + 1]) / 10]);
  const wall = P.map((p, i) => {
    const q = P[(i + 1) % P.length];
    return { p, q, l: Math.hypot(q[0] - p[0], q[1] - p[1]), a: Math.atan2(q[1] - p[1], q[0] - p[0]), k: edges[i] };
  });
  return {
    n,
    side,
    s0,
    s1,
    h: h / 10,
    name,
    P,
    wall,
    front: wall.filter((w) => w.k === 'f' && w.l > 2.2).sort((a, b) => b.l - a.l),
  };
});
const walls = houses.flatMap((b) => b.front.map((f) => ({ ...f, b })));
// the wall that faces the road at s on one side: how far it stands from the middle, where, its angle and house; null where there is none
export function facade(s, side) {
  const [x, y, a] = at(s, 0),
    dx = -Math.sin(a) * side,
    dy = Math.cos(a) * side;
  let best = null;
  for (const w of walls) {
    if (w.b.side !== side || Math.abs((w.b.s0 + w.b.s1) / 2 - s) > 45) continue;
    const ex = w.q[0] - w.p[0],
      ey = w.q[1] - w.p[1],
      det = dx * ey - dy * ex;
    if (Math.abs(det) < 1e-6) continue;
    const t = ((w.p[0] - x) * ey - (w.p[1] - y) * ex) / det,
      u = ((w.p[0] - x) * dy - (w.p[1] - y) * dx) / det;
    if (u < 0.01 || u > 0.99 || t < 3 || t > 24 || (best && best.t < t)) continue;
    best = { t, x: x + dx * t, y: y + dy * t, a: w.a, b: w.b };
  }
  return best;
}
