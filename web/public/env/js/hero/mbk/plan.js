// Helpers shared by the files of this block.
const { cos, sin, PI, hypot, atan2 } = Math;
export const angle = (p, q) => atan2(q[1] - p[1], q[0] - p[0]);
// A right-handed local frame: v runs along `a` (radians counter-clockwise from east), u to the left of it.
// P(v, u) is a plan point, box(v0, u0, v1, u1) an outline whose edges are 0 south, 1 east, 2 north, 3 west (in the frame's own sense).
export function frame(ox, oy, a) {
  const c = cos(a),
    s = sin(a),
    P = (v, u) => [ox + v * c - u * s, oy + v * s + u * c],
    f = {
      a,
      P,
      box: (v0, u0, v1, u1) => [P(v0, u0), P(v1, u0), P(v1, u1), P(v0, u1)],
      poly: (L) => L.map(([v, u]) => P(v, u)),
      // rectangle with cut corners
      cham: (v0, u0, v1, u1, q) =>
        [[v0 + q, u0], [v1 - q, u0], [v1, u0 + q], [v1, u1 - q], [v1 - q, u1], [v0 + q, u1], [v0, u1 - q], [v0, u0 + q]].map(([v, u]) => P(v, u)), // prettier-ignore
      // put the solid-modelling pen b at a point of the frame
      pen: (b, v, u, h = 0, turn = 0) => b.at(...P(v, u), a + turn, h),
    };
  return f;
}
export const lerp = (p, q, t) => [p[0] + (q[0] - p[0]) * t, p[1] + (q[1] - p[1]) * t];
export const dist = (p, q) => hypot(q[0] - p[0], q[1] - p[1]);
// rounded rectangle in a frame, n points per corner
export function rounded(f, v0, u0, v1, u1, r, n = 7) {
  const o = [];
  for (const [cv, cu, a0] of [
    [v1 - r, u0 + r, -PI / 2],
    [v1 - r, u1 - r, 0],
    [v0 + r, u1 - r, PI / 2],
    [v0 + r, u0 + r, PI],
  ])
    // prettier-ignore
    for (let i = 0; i <= n; i++) {
      const a = a0 + ((i / n) * PI) / 2;
      o.push(f.P(cv + cos(a) * r, cu + sin(a) * r));
    }
  return o;
}
// a coping bar or band that follows plan points: p, q, height of its foot, how tall and deep
export const band = (b, p, q, h, tall, deep, out = 0) =>
  b.at((p[0] + q[0]) / 2, (p[1] + q[1]) / 2, angle(p, q), h).box(0, 0, out, dist(p, q), tall, deep);
export const plain = { program: 'none', beacons: false };
// A pitched roof in the frame of the pen: length along x, eaves at height 0, ridge at `rise`; hip: 0 for gables .. 1 for a full hip
export function pitched(b, L, W, rise, { over = 0.6, hip = 0, gable = null } = {}) {
  const l = L / 2 + over,
    w = W / 2 + over,
    e = (-over * rise) / (W / 2),
    r = l - hip * w,
    s = Math.hypot(w, rise - e);
  for (const d of [1, -1])
    b.quad(b.P(-l * d, e, w * d), b.P(l * d, e, w * d), b.P(r * d, rise, 0), b.P(-r * d, rise, 0), null, [[0, 0], [2 * l, 0], [l + r, s], [l - r, s]]); // prettier-ignore
  if (hip)
    for (const d of [1, -1]) b.tri(b.P(l * d, e, w * d), b.P(l * d, e, -w * d), b.P(r * d, rise, 0), null, [[0, 0], [2 * w, 0], [w, s]]); // prettier-ignore
  else if (gable) {
    const col = b.col,
      mat = b.mat;
    b.ink(...gable);
    for (const d of [1, -1]) b.tri(b.P((L / 2) * d, 0, (W / 2) * d), b.P((L / 2) * d, 0, (-W / 2) * d), b.P((L / 2) * d, rise, 0), null, [[0, 0], [W, 0], [W / 2, rise]]); // prettier-ignore
    ((b.col = col), (b.mat = mat));
  }
  return b;
}
// trees in the dusty olive greens of the old gardens here: darker than the potted ones on terraces
const LEAF = [0x5b6335, 0x4d5a30, 0x687040, 0x465332, 0x6f6f42];
export function tree(k, x, y, H, h = 0) {
  const n = Math.abs(Math.round(x * 3.1 + y * 1.7)),
    w = H * (H > 7.5 ? 1.28 : 1.1); // the old ones are wider than they are high
  return k.part('tree', x, y, h, { a: (n * 2.4) % 6.28, size: [w, H, w], color: LEAF[n % LEAF.length] });
}
