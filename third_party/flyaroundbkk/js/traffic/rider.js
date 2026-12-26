// People who sit: riders, passengers, drivers. Joints are placed by hands and feet, elbows and knees follow.
// Colours are keys that the vertex stage of shade.js swaps for this person's clothes: SHIRT, LEGS, HELMET, and a second set.
import { K } from './kinds.js';
export const SHIRT = [1, 0, 1],
  LEGS = [0, 1, 1],
  HELMET = [1, 1, 0],
  SHIRT2 = [0, 0, 1],
  LEGS2 = [0, 1, 0],
  SKIN = [0.38, 0.2, 0.115],
  HAIR = [0.013, 0.011, 0.01],
  SHOE = [0.03, 0.03, 0.032];
const add = (a, b, k = 1) => [a[0] + b[0] * k, a[1] + b[1] * k, a[2] + b[2] * k],
  sub = (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]],
  len = (a) => Math.hypot(...a),
  mid = (a, b, t) => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t];
// the joint between two bones of length l1, l2 from a to c, bent towards dir
function joint(a, c, l1, l2, dir) {
  const v = sub(c, a),
    d = Math.min(len(v), (l1 + l2) * 0.999),
    u = v.map((q) => q / (len(v) || 1)),
    x = (l1 * l1 - l2 * l2 + d * d) / (2 * d),
    h = Math.sqrt(Math.max(l1 * l1 - x * x, 0)),
    k = dir[0] * u[0] + dir[1] * u[1] + dir[2] * u[2],
    p = [dir[0] - u[0] * k, dir[1] - u[1] * k, dir[2] - u[2] * k],
    l = len(p) || 1;
  return add(add(a, u, x), p, h / l);
}
// hip: middle of the pelvis; lean: how far the shoulders come forward; hand and foot: right-hand ones, the left mirror them
export function person(
  b,
  lod,
  {
    hip = [0, 0, 0],
    lean = 0.1,
    hand = [0.4, 0.2, 0.28],
    foot = [0.3, -0.5, 0.14],
    shirt = SHIRT,
    legs = LEGS,
    helmet = true,
    cap = false,
    look = 0,
    size = 1,
    elbow = [-0.3, -0.7, 0.75],
    knee = [0.5, 1, 0.35],
    long = 0,
    turn = 0,
  },
) {
  const near = lod > 1,
    n = near ? 10 : 6,
    H = hip;
  const up = (y, back = 0) => [H[0] + lean * Math.max(y / 0.46, 0) ** 1.3 - back, H[1] + y, H[2]];
  const ring = (c, rx, rz, tilt = lean * 1.2) =>
    Array.from({ length: n + 1 }, (_, k) => {
      const a = (k / n) * 2 * Math.PI,
        x = Math.cos(a) * rx,
        z = Math.sin(a) * rz;
      return [c[0] + x, c[1] - x * tilt, c[2] + z];
    });
  b.put([0, 0, 0], turn ? [turn, 0, 0] : null, size === 1 ? null : size, () => {
    // trunk
    const T = near
      ? [[-0.09, 0.1, 0.14], [0, 0.125, 0.17], [0.1, 0.112, 0.152], [0.22, 0.115, 0.16], [0.33, 0.118, 0.178], [0.395, 0.106, 0.196], [0.435, 0.09, 0.182], [0.468, 0.072, 0.125], [0.495, 0.056, 0.07], [0.51, 0.05, 0.054]] // prettier-ignore
      : [[-0.09, 0.1, 0.14], [0.05, 0.12, 0.165], [0.32, 0.118, 0.18], [0.42, 0.095, 0.185], [0.47, 0.07, 0.12], [0.505, 0.05, 0.056]]; // prettier-ignore
    b.ink(shirt, K.cloth).sheet(T.map(([y, rx, rz]) => ring(up(y, y > 0.1 && y < 0.4 ? 0.015 : 0), rx, rz)), { loop: true, out: up(0.2) }); // prettier-ignore
    b.ink(SKIN, K.skin).tube([up(0.47), add(up(0.58), [0.015, 0, 0])], 0.052, near ? 8 : 5);
    // head
    const C = add(up(0.64), [0.037, 0, 0]),
      N = near ? 12 : 7;
    b.put(C, [look, 0, 0], null, () => {
      b.ink(SKIN, K.skin).ball(0, 0, 0, 0.094, 0.122, 0.077, near ? 10 : 6, near ? 7 : 4);
      if (near) {
        b.sheet([[[0.088, 0.02, 0.0], [0.088, 0.02, 0.0], [0.088, 0.02, 0.0]], [[0.084, -0.028, 0.017], [0.112, -0.024, 0], [0.084, -0.028, -0.017]]], { out: [0, 0, 0] }); // prettier-ignore
        for (const s of [1, -1]) b.soft(0, -0.005, s * 0.078, 0.035, 0.05, 0.014, 0.006);
      }
      // cap of hair or helmet: high over the brow, low at the neck
      const shell = (r, brow, nape, rows, kind) => {
        const P = Array.from({ length: rows + 1 }, (_, i) =>
          Array.from({ length: N + 1 }, (_, k) => {
            const a = (k / N) * 2 * Math.PI,
              f = (Math.cos(a) * 0.5 + 0.5) ** 1.6,
              y0 = nape + (brow - nape) * f,
              t = i / rows,
              la = Math.asin(Math.max(-0.99, y0 / r[1])),
              e = la + (Math.PI / 2 - la) * t,
              c = Math.cos(e) * (kind && i === 0 ? 0.96 : 1);
            return [Math.cos(a) * r[0] * c - 0.008, Math.sin(e) * r[1], Math.sin(a) * r[2] * c];
          }),
        );
        b.sheet(P, { loop: true, out: [0, 0, 0] });
      };
      if (helmet) {
        b.ink(HELMET, K.helmet);
        shell([0.142, 0.158, 0.126], 0.035, -0.105, near ? 7 : 4, 1);
        // visor, half dark
        const S = near ? 8 : 4,
          // hugging the shell, bulging a little over the face
          v = (k, y, r) => {
            const a = (k / S - 0.5) * 2.7,
              c = Math.sqrt(1 - Math.min(0.95, (y / 0.172) ** 2)) * r;
            return [Math.cos(a) * 0.152 * c - 0.006, y - (1 - Math.cos(a)) * 0.012, Math.sin(a) * 0.131 * c];
          };
        // its colour says where the head is, for the face that shows through
        b.ink([C[0] * 0.25 + 0.5, C[1] * 0.25 + 0.25, C[2] * 0.25 + 0.5], K.pane).sheet(
          (near ? [[0.075, 0.985], [0.045, 1], [0.0, 1.01], [-0.045, 1.02], [-0.082, 1.05]] : [[0.07, 1.0], [-0.02, 1.02], [-0.08, 1.05]]).map(([y, r]) => Array.from({ length: S + 1 }, (_, k) => v(k, y, r))), // prettier-ignore
          { out: [0, 0, 0], uv: (i, k) => [0, 0.5] },
        );
        if (near) b.ink([0.02, 0.02, 0.02], K.dark).tube([[0.02, -0.08, 0.085], [0.05, -0.128, 0.03], [0.05, -0.128, -0.03], [0.02, -0.08, -0.085]], 0.007, 4); // prettier-ignore
      } else {
        b.ink(HAIR, K.cloth);
        shell([0.108, 0.134, 0.09], 0.055, -0.06, near ? 5 : 3);
        if (long) b.sheet([-0.02, -0.12, -0.22, -0.3].map((y, i) => [0.075, 0.05, 0, -0.05, -0.075].map((z) => [-0.085 + Math.abs(z) * 0.5 - i * 0.008, y, z * (1 - i * 0.12)])), { out: [0.1, -0.1, 0] }); // prettier-ignore
        if (cap) {
          b.ink(cap, K.cloth);
          shell([0.114, 0.14, 0.096], 0.05, 0.02, 3);
          b.box(0.13, 0.045, 0, 0.09, 0.012, 0.13);
        }
      }
    });
    for (const s of [1, -1]) {
      const m = (p) => [p[0], p[1], H[2] + p[2] * s],
        S = add(up(0.392), [0, 0, 0.163 * s]),
        W = add(m(hand), [H[0], H[1], 0]),
        E = joint(S, W, 0.285, 0.27, [elbow[0], elbow[1], elbow[2] * s]),
        k = near ? 8 : 5;
      // sleeve over the upper arm, forearm, hand round the grip
      b.ink(shirt, K.cloth);
      if (near) b.ball(S[0], S[1] - 0.004, S[2] - 0.004 * s, 0.069, 0.07, 0.066, 10, 6);
      const cuff = long ? 0.98 : 0.72;
      b.tube(near ? [mid(S, E, -0.05), mid(S, E, 0.4), mid(S, E, cuff)] : [S, mid(S, E, cuff)], near ? [0.066, 0.059, 0.055] : [0.066, 0.052], k); // prettier-ignore
      b.ink(SKIN, K.skin);
      b.tube(near ? [mid(S, E, cuff - 0.05), E, mid(E, W, 0.35), W] : [mid(S, E, cuff - 0.05), E, W], near ? [0.041, 0.041, 0.043, 0.027] : [0.041, 0.041, 0.028], k); // prettier-ignore
      near
        ? b.ball(W[0] + 0.012, W[1] + 0.004, W[2], 0.047, 0.034, 0.045, 7, 4)
        : b.box(W[0], W[1] - 0.03, W[2], 0.085, 0.06, 0.08);
      // thigh, shin, shoe
      const A = add(H, [0.0, -0.02, 0.088 * s]),
        F = add(m(foot), [H[0], H[1], 0]),
        Q = joint(A, add(F, [-0.05, 0.075, 0]), 0.43, 0.42, [knee[0], knee[1], knee[2] * s]),
        G = add(F, [-0.05, 0.075, 0]);
      b.ink(legs, K.cloth);
      b.tube(near ? [mid(A, Q, -0.08), mid(A, Q, 0.4), mid(A, Q, 0.93), mid(Q, G, 0.08), mid(Q, G, 0.4), G] : [A, Q, G], near ? [0.088, 0.083, 0.064, 0.063, 0.06, 0.046] : [0.088, 0.066, 0.046], k); // prettier-ignore
      b.ink(SHOE, K.cloth);
      if (near) {
        const f = (x, w, h, y = 0) => [[F[0] + x, F[1] + y, F[2] - w], [F[0] + x, F[1] + y + h * 0.7, F[2] - w], [F[0] + x, F[1] + y + h, F[2]], [F[0] + x, F[1] + y + h * 0.7, F[2] + w], [F[0] + x, F[1] + y, F[2] + w]]; // prettier-ignore
        b.sheet([f(-0.1, 0.012, 0.05), f(-0.085, 0.034, 0.085), f(0, 0.04, 0.082), f(0.09, 0.046, 0.05), f(0.15, 0.036, 0.035), f(0.17, 0.01, 0.02)], { out: add(F, [0, 0.03, 0]) }); // prettier-ignore
      } else b.box(F[0] + 0.03, F[1], F[2], 0.26, 0.075, 0.085);
    }
  });
}
// a rucksack, worn on the back of a person sitting like that
export function rucksack(b, lod, hip, lean, col) {
  const x = (y) => hip[0] + lean * (y / 0.46) ** 1.3 - 0.115,
    y = hip[1];
  const row = (h, d, w, k = 0) => [[x(h) + 0.03, y + h, hip[2] + w], [x(h) - d * 0.8, y + h + k, hip[2] + w * 0.96], [x(h) - d, y + h + k, hip[2] + w * 0.6], [x(h) - d, y + h + k, hip[2] - w * 0.6], [x(h) - d * 0.8, y + h + k, hip[2] - w * 0.96], [x(h) + 0.03, y + h, hip[2] - w]]; // prettier-ignore
  b.ink(col, K.vinyl).sheet(
    lod > 1
      ? [
          row(0.06, 0.02, 0.1),
          row(0.08, 0.12, 0.14),
          row(0.25, 0.15, 0.15),
          row(0.38, 0.12, 0.14),
          row(0.46, 0.05, 0.1),
          row(0.47, -0.02, 0.06),
        ]
      : [row(0.06, 0.1, 0.13), row(0.3, 0.14, 0.15), row(0.46, 0.04, 0.1)],
    { out: [x(0.25), y + 0.25, hip[2]] },
  );
  if (lod > 1) b.ink([0.02, 0.02, 0.022], K.vinyl).box(x(0.2) - 0.158, y + 0.13, hip[2], 0.02, 0.11, 0.2);
}
