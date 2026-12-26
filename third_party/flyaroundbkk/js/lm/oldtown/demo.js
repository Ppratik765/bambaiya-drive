// Democracy Monument: four wings round a turret that carries the constitution on a golden tray, in the middle of the avenue.
import { T, SHEET, GOLD, square } from './halls.js';
export const C = [-3126.6, 1324.3];
const PI = Math.PI,
  { cos, sin, pow } = Math,
  CREAM = 0xe6d6b4;
export function* demo(S) {
  const b = S.far,
    F = 0.42; // strength of the floodlights: low enough for the feathers and figures to keep their shadows
  S.at(...C, 0);
  // the round base: broad steps, a low drum with six doors
  b.ink(CREAM, T.stone).flood(F * 0.45, 0, 6);
  b.loft([[29.8, 0], [29.8, 0.22], [29.2, 0.24]], 48); // prettier-ignore
  b.ink(0xb8a57f, T.paving)
    .panel(1.1, 1.1)
    .loft(
      [
        [29.2, 0.24],
        [19.2, 0.3],
      ],
      48,
    )
    .panel(0, 0);
  b.ink(CREAM, T.stone).loft([[19.2, 0.3], [19.2, 0.62], [18, 0.64], [18, 0.96], [16.8, 0.98], [16.8, 1.3]], 48); // prettier-ignore
  b.ink(0xb8a57f, T.paving)
    .panel(0.9, 0.9)
    .loft(
      [
        [16.8, 1.3],
        [11.8, 1.3],
      ],
      48,
    )
    .panel(0, 0);
  b.ink(CREAM, T.stone).loft([[11.8, 1.3], [11.8, 1.6], [10.8, 1.62], [10.8, 1.92], [9.8, 1.94], [9.8, 2.24], [5, 2.26]], 40); // prettier-ignore
  yield;
  // turret: base mould, drum with doors, overhanging crown
  S.near
    .ink(CREAM, T.plaster)
    .panel(0.8, 0)
    .flood(F * 1.1, 2, 9);
  S.near.loft([[6.1, 2.26], [6.1, 2.8], [5.7, 2.9], [5.5, 3.05], [5.5, 5.45], [5.85, 5.58], [5.85, 5.85], [5.3, 5.93], [5.3, 6.25], [4.6, 6.3], [4.6, 6.6], [3.8, 6.64], [3.8, 6.92], [2.7, 6.95], [2.4, 7], [1.3, 7.04]], 48); // prettier-ignore
  S.near.ink(CREAM, T.carve, 0).panel(SHEET.scroll, 1).loft([[5.56, 4.8], [5.56, 5.45]], 48).panel(0, 0).flood(0); // prettier-ignore
  S.lod.ink(CREAM, T.plaster).flood(F * 1.1, 2, 9).loft([[6, 2.26], [5.5, 3], [5.5, 5.45], [5.8, 5.8], [5.3, 6.25], [4.6, 6.5], [3.8, 6.9], [1.3, 7.04]], 16).flood(0); // prettier-ignore
  b.flood(F * 1.1, 2, 9);
  for (let k = 0; k < 6; k++) {
    b.push().turn((k / 6) * 2 * PI + 0.24);
    b.ink(CREAM, T.plaster).box(0, 2.26, 5.35, 2.4, 2.75, 0.7).box(0, 5.01, 5.4, 2.8, 0.28, 1);
    b.ink(0x8a1d12, T.carve, 0).panel(SHEET.lacquer, 2).poly([[-0.78, 2.3, 5.72], [0.78, 2.3, 5.72], [0.78, 4.75, 5.72], [-0.78, 4.75, 5.72]], [[0, 0], [0.6, 0], [0.6, 0.95], [0, 0.95]]).panel(0, 0); // prettier-ignore
    b.pop();
    S.near
      .push()
      .turn((k / 6) * 2 * PI + 0.24 + PI / 6)
      .ink(CREAM, T.plaster)
      .flood(F * 1.1, 2, 9);
    for (const x of [-0.9, 0, 0.9]) S.near.box(x, 3.05, 5.45, 0.34, 1.75, 0.28); // prettier-ignore
    S.near.pop();
  }
  // the tray, two bowls one in the other, and the book on its cushion
  S.both((q, fine) => {
    q.push()
      .move(0, -3.35, 0)
      .ink(GOLD, T.gilt)
      .flood(F * 1.7, 6, 9);
    q.loft([[1.5, 10.2], [1.7, 10.35], [1.7, 10.55], [1.1, 10.8], [0.9, 11.2], [1.2, 11.5], [2.4, 11.9], [2.75, 12.3], [2.8, 12.55], [2.3, 12.5]], fine ? 32 : 12); // prettier-ignore
    const n = fine ? 28 : 10,
      round = Array.from({ length: n }, (_, i) => [cos((i / n) * 2 * PI), -sin((i / n) * 2 * PI)]);
    q.ink(GOLD, T.carve, 0x8a5a14).panel(SHEET.lotus, 0).collar(round, 1.95, 12.2, 2.75, 13.05, 6).collar(round, 1.15, 10.9, 2.3, 11.85, 5).panel(0, 0); // prettier-ignore
    q.ink(GOLD, T.gilt).loft([[1.0, 12.4], [0.8, 12.9], [1.0, 13.2], [1.75, 13.5], [1.9, 13.8], [1.6, 13.75], [0, 13.7]], fine ? 28 : 10); // prettier-ignore
    q.box(0, 13.7, 0, 1.9, 0.35, 1.2).box(0, 14.05, 0, 1.6, 0.3, 0.95).flood(0).pop();
  });
  b.flood(0);
  yield;
  // ---- the wings ----
  for (const deg of [108, 48, 228, 288]) {
    S.push()
      .turn((deg * PI) / 180)
      .move(15.6, 0, 0); // local x points outwards
    wing(S, F);
    S.pop();
  }
  S.folk(-3, 0.28, 24, 12, 4, 8).folk(-23, 0.28, 0, 5, 26, 6);
  // cannon stand all round, joined by chains
  for (let i = 0; i < 75; i++) {
    const p = (t) => [cos((t / 75) * 2 * PI) * 28.6, -sin((t / 75) * 2 * PI) * 28.6],
      [x, z] = p(i),
      [u, w] = p(i + 1);
    S.put('cannon', x, 0.24, z, 0, 1);
    S.near.ink(0x24292a, T.bronze).wire(
      [0, 0.25, 0.5, 0.75, 1].map((t) => [x + (u - x) * t, 1.18 - Math.sin(t * PI) * 0.36, z + (w - z) * t]),
      0.035,
      3,
    );
  }
  for (let i = 0; i < 12; i++)
    S.put('spot', cos((i / 12) * 2 * PI) * 20.4, 0.28, -sin((i / 12) * 2 * PI) * 20.4, (i / 12) * 2 * PI - PI / 2, 1.2);
  for (let i = 0; i < 6; i++)
    S.put('lamp', cos((i / 6) * 2 * PI + 0.7) * 24.5, 0.26, -sin((i / 6) * 2 * PI + 0.7) * 24.5, 0, 1.25);
  yield;
}
function wing(S, F) {
  const b = S.far;
  // plinth with a frieze of figures on both sides
  b.ink(CREAM, T.stone).flood(F, 1, 9);
  b.box(0, 0.6, 0, 8.6, 1.0, 3.6).box(0, 1.6, 0, 8.0, 0.35, 3.0);
  b.box(0, 1.95, 0, 7.6, 3.0, 2.3, 1, { lid: false }).box(0, 4.95, 0, 8.0, 0.4, 2.8, 0.97);
  b.ink(0xd9c69e, T.carve, 0).panel(SHEET.frieze, 1);
  for (const s of [1, -1]) {
    b.push().turn(s > 0 ? 0 : PI);
    b.poly([[-3.6, 2.1, 1.17], [3.6, 2.1, 1.17], [3.6, 4.8, 1.17], [-3.6, 4.8, 1.17]], [[0, 0], [2.6, 0], [2.6, 1], [0, 1]]); // prettier-ignore
    b.pop();
  }
  b.panel(0, 0);
  // the blade: straight towards the middle, one long curve outside, its edge folded into feathers
  const y0 = 5.35,
    y1 = 28.6,
    at = (t) => {
      const e = Math.pow(t, 1.65);
      return [-3.25 + 2.1 * t, 3.55 - 3.4 * Math.pow(t, 1.9) - 1.3 * e, y0 + (y1 - y0) * t, 0.95 * Math.pow(1 - t, 0.8) + 0.14]; // inner edge, outer edge, height, half thickness
    };
  S.both((b, fine) => blade(b, fine ? 14 : 6, F, at));
  fountain(S, F);
  // cheek blocks at the foot
  for (const s of [1, -1])
    S.near
      .ink(CREAM, T.stone)
      .flood(F, 1, 9)
      .box(s * 4.6, 0.6, 0, 0.8, 2.2, 2.2)
      .box(s * 4.6, 2.8, 0, 1.0, 0.2, 2.5)
      .flood(0);
}
// a naga at the outer foot of the wing spouts water into a round basin
function fountain(S, F) {
  const q = S.near;
  q.push().move(7.1, 0, 0);
  S.far.ink(CREAM, T.stone).flood(F * 0.5, 0, 5).loft([[2.1, 0.3], [2.1, 1.12], [1.8, 1.14], [1.8, 0.85]], 20, 7.1); // prettier-ignore
  S.far.ink(0x10262a, T.stone).poly(Array.from({ length: 16 }, (_, i) => [7.1 + cos((i / 16) * 2 * PI) * 1.82, 0.98, -sin((i / 16) * 2 * PI) * 1.82])).flood(0); // prettier-ignore
  q.ink(CREAM, T.stone).flood(F, 0, 5);
  q.loft([[2.18, 1.0], [2.24, 1.08], [2.24, 1.18], [1.76, 1.2]], 32); // prettier-ignore
  // the scaly neck widens into a hood, then narrows to head and snout; the lower jaw hangs open
  q.ink(CREAM, T.tile, CREAM).panel(99, 99);
  limb(q, [[-2.4, 0.8, 0.42, 0.44], [-2.25, 1.5, 0.4, 0.46], [-2.0, 2.1, 0.3, 0.66], [-1.7, 2.6, 0.22, 0.8], [-1.35, 2.93, 0.24, 0.52], [-1.02, 3.04, 0.26, 0.32], [-0.7, 2.98, 0.2, 0.27], [-0.36, 2.88, 0.12, 0.2], [-0.12, 2.93, 0.05, 0.1], [-0.06, 3.06, 0.01, 0.02]], 12, 26); // prettier-ignore
  q.ink(CREAM, T.stone).panel(0, 0);
  limb(
    q,
    [
      [-1.15, 2.84, 0.1, 0.22],
      [-0.75, 2.62, 0.09, 0.2],
      [-0.42, 2.5, 0.05, 0.13],
      [-0.28, 2.54, 0.01, 0.03],
    ],
    8,
    8,
  );
  // mane of flames along the back, one tall flame over the brow, a fringe on either edge of the hood
  const mane = [[-0.5, 3.0], [-0.6, 3.28], [-0.92, 3.52], [-0.86, 3.3], [-0.98, 3.26], [-1.0, 3.72], [-1.34, 4.4], [-1.28, 3.82], [-1.36, 3.45], [-1.48, 3.42], [-1.6, 3.76], [-2.02, 4.08], [-1.86, 3.66], [-1.82, 3.3], [-1.95, 3.2], [-2.12, 3.44], [-2.5, 3.58], [-2.3, 3.22], [-2.2, 2.95], [-2.3, 2.8], [-2.5, 2.94], [-2.84, 2.94], [-2.6, 2.64], [-2.46, 2.4], [-2.5, 2.25], [-2.7, 2.27], [-2.95, 2.12], [-2.66, 1.9], [-2.5, 1.75], [-2.1, 1.8], [-1.8, 2.5], [-1.3, 2.9], [-0.8, 2.98]]; // prettier-ignore
  q.cut(mane, -0.05, 0.05);
  for (const s of [1, -1]) {
    q.ball(-0.86, 3.06, s * 0.24, 0.075, 8);
    for (let i = 0; i < 5; i++) {
      const t = i / 4,
        [x, y, w] = [-2.12 + 0.62 * t, 1.95 + 0.86 * t, 0.62 + 0.16 * Math.sin(t * PI) - 0.1 * t];
      const P = [[x - 0.05, y - 0.11, s * w], [x + 0.03, y + 0.13, s * w], [x - 0.16, y + 0.26, s * (w + 0.24)]]; // prettier-ignore
      q.poly(s > 0 ? P : P.reverse());
    }
    // teeth
    for (const [x, y, h] of [[-0.3, 2.82, -0.14], [-0.46, 2.84, -0.1], [-0.6, 2.86, -0.1], [-0.44, 2.54, 0.12]]) q.poly([[x - 0.04, y, s * 0.13], [x + 0.04, y, s * 0.13], [x + 0.03, y + h, s * 0.11]]); // prettier-ignore
  }
  q.ink(0xdfeef0, T.plaster).wire([0, 0.15, 0.3, 0.45, 0.6, 0.8, 1].map((t) => [-0.6 + t * 1.5, 2.68 + t * 0.32 - t * t * 1.98, 0]), 0.04, 5); // prettier-ignore
  for (const s of [1, -1]) q.wire([0, 0.25, 0.5, 0.75, 1].map((t) => [-0.6 + t * 1.25, 2.68 + t * 0.2 - t * t * 1.86, s * t * 0.4]), 0.022, 4); // prettier-ignore
  q.ink(0xc8dde0, T.plaster).loft([[0.34, 1.0], [0.2, 1.06], [0.02, 1.03]], 9, 0.86); // prettier-ignore
  q.pop().flood(0);
}
// body along a curve in the plane z = 0; P = [[x, y, thickness, width], ...]
function limb(q, P, around, along) {
  const at = (t) => {
    const u = Math.min(t, 0.9999) * (P.length - 1),
      i = Math.floor(u),
      f = u - i,
      [a, b, c, d] = [P[Math.max(0, i - 1)], P[i], P[i + 1], P[Math.min(P.length - 1, i + 2)]]; // prettier-ignore
    return b.map(
      (v, k) => v + 0.5 * f * (c[k] - a[k] + f * (2 * a[k] - 5 * v + 4 * c[k] - d[k] + f * (3 * (v - c[k]) + d[k] - a[k]))),
    );
  };
  q.sheet(
    (s, t) => {
      const [x, y, r, w] = at(t),
        [g, h] = [at(Math.max(0, t - 0.01)), at(Math.min(1, t + 0.01))],
        l = Math.hypot(h[0] - g[0], h[1] - g[1]) || 1,
        k = cos(s * 2 * PI) * Math.max(0, r);
      return [x + ((h[1] - g[1]) / l) * k, y - ((h[0] - g[0]) / l) * k, -sin(s * 2 * PI) * Math.max(0, w)];
    },
    around,
    along,
    (s, t) => [s * 2, t * 3],
  );
}
function blade(b, n, F, at) {
  b.ink(0xefe2c4, T.plaster).panel(0.85, 0);
  // broad folds, like the primaries of a wing: the face steps back towards the outer edge
  const K = 5;
  for (let k = 0; k < K; k++) {
    const top = 1 - k * 0.022, // the outer feathers end a little sooner
      m = Math.max(4, n - k * (n > 8 ? 2 : 1));
    b.flood(F * (1.7 - 0.2 * k), 5, 15); // each feather stands a little in the shadow of the one before it
    for (let i = 0; i < m; i++) {
      const a = (i / m) * top,
        c = ((i + 1) / m) * top,
        pt = (t, q) => {
          const [l, r, y, h] = at(t);
          // the last stretch of each feather draws in to a point
          const tip = Math.max(0, (t / top - 0.72) / 0.28),
            f = (k + q * (1 - tip * tip) + tip * tip * 0.1) / K;
          return [l + (r - l) * f, y, Math.max(0.05, h - k * (0.03 + 0.14 * (1 - t)))];
        };
      const A = pt(a, 0),
        B = pt(a, 1),
        D = pt(c, 1),
        E = pt(c, 0);
      for (const s of [1, -1]) {
        const P = [[A[0], A[1], s * A[2]], [B[0], B[1], s * B[2]], [D[0], D[1], s * D[2]], [E[0], E[1], s * E[2]]]; // prettier-ignore
        b.poly(s > 0 ? P : P.reverse());
      }
      b.poly([[B[0], B[1], B[2]], [B[0], B[1], -B[2]], [D[0], D[1], -D[2]], [D[0], D[1], D[2]]]); // prettier-ignore
      if (!k) b.poly([[A[0], A[1], -A[2]], [A[0], A[1], A[2]], [E[0], E[1], E[2]], [E[0], E[1], -E[2]]]); // prettier-ignore
    }
  }
  b.panel(0, 0).flood(0);
}
