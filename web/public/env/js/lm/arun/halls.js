// Ordination hall in its cloister, the crowned gate, the viharas, chedis and pavilions: halls under stepped, overlapping roofs.
import { K } from './skin.js';
import { redented, stack } from './clay.js';
import { loc } from './site.js';
import { giant, giantLow } from './figures.js';
const { PI, abs, max, min, hypot, round } = Math;
const LIME = 0xe9e5da,
  WARM = 0xe0dacb,
  GOLD = 0xd9a02f,
  RED = 0x7c221c,
  ORANGE = 0xb7481f,
  GLASS = 0x1d3a5c;
// roof section, from the ridge down: [reach from the ridge, height] at the top and the foot of every overlapping skirt, as shares
const SKIRTS = {
  1: [[0, 1, 1, 0]],
  2: [
    [0, 1, 0.6, 0.3],
    [0.55, 0.25, 1, 0],
  ],
  3: [
    [0, 1, 0.47, 0.42],
    [0.43, 0.36, 0.76, 0.14],
    [0.72, 0.105, 1, 0],
  ],
};
// Roof with its ridge along x. y: eaves, W: half-width at the eaves, H: rise, secs: [[half length, drop], ...] from the middle outwards,
// n: skirts, c: tiles, rim: colour of the border (see the tile surface), gable: ground of the pediments, ends: which ends to dress
export function roof(b, o, near) {
  const { y, W, H, secs, n = 3, c = ORANGE, rim = 0, gable = GLASS, ends = 'xX', board = GOLD, bk = K.gold, f = 1 } = o,
    S = SKIRTS[n],
    seed = (rim + 0.5) / 8;
  secs.forEach(([L, drop], i) => {
    const prev = i ? secs[i - 1][0] - 0.7 : 0,
      last = i === secs.length - 1,
      Y = y - drop;
    S.forEach(([w0, h0, w1, h1], j) => {
      for (const s of [1, -1])
        for (const [a, e] of i
          ? [
              [-L, -prev],
              [prev, L],
            ]
          : [[-L, L]]) {
          // the skirts sag a little; two strips near the eye
          const cut = near ? 2 : 1,
            len = hypot((w1 - w0) * W, (h0 - h1) * H);
          b.ink(c, K.tile, seed);
          for (let k = 0; k < cut; k++) {
            const P = (t) => [(w0 + (w1 - w0) * t) * W, Y + (h0 + (h1 - h0) * t) * H - (t > 0 && t < 1 ? 0.035 * len : 0)],
              [z1, y1] = P(1 - k / cut),
              [z2, y2] = P(1 - (k + 1) / cut),
              l = s > 0 ? [a, e] : [e, a],
              ao = [1, 0.72];
            b.quad([l[0], y1, s * z1], [l[1], y1, s * z1], [l[1], y2, s * z2], [l[0], y2, s * z2], [ao[k] ?? 1, ao[k] ?? 1, k === cut - 1 ? 0.75 : 1, k === cut - 1 ? 0.75 : 1].map((q, j) => (w0 > 0 ? q : max(q, 0.9))), { hw: (e - a) / 2, bh: len, v0: (k * len) / cut }); // prettier-ignore
          }
          if (near && j) {
            // red boards close the gap under the skirt above
            const [u0, v0, u1, v1] = S[j - 1],
              top = v1 + ((v0 - v1) * (u1 - w0) * 0.4) / (u1 - u0),
              [p, q] = s > 0 ? [a, e] : [e, a],
              z = s * (w0 * W + 0.03);
            b.ink(RED, K.paint).quad(
              [p, Y + h0 * H - 0.08, z],
              [q, Y + h0 * H - 0.08, z],
              [q, Y + top * H, z],
              [p, Y + top * H, z],
              0.55,
            );
          }
          if (near) {
            // eaves board
            b.ink(board, bk).quad([s > 0 ? a : e, Y + h1 * H - 0.16, s * w1 * W], [s > 0 ? e : a, Y + h1 * H - 0.16, s * w1 * W], [s > 0 ? e : a, Y + h1 * H + 0.02, s * w1 * W], [s > 0 ? a : e, Y + h1 * H + 0.02, s * w1 * W], 0.8); // prettier-ignore
          }
        }
    });
    // ridge
    b.ink(LIME, K.lime);
    for (const [a, e] of i
      ? [
          [-L, -prev],
          [prev, L],
        ]
      : [[-L, L]])
      near ? b.box((a + e) / 2, Y + H - 0.06, 0, e - a, 0.26, 0.24) : b.quad([a, Y + H - 0.1, 0.12], [e, Y + H - 0.1, 0.12], [e, Y + H + 0.2, 0], [a, Y + H + 0.2, 0]); // prettier-ignore
    for (const e of [1, -1]) {
      if (!ends.includes(e > 0 ? 'X' : 'x')) continue;
      b.push()
        .move(e * L, 0, 0)
        .turn((e * PI) / 2);
      gableEnd(b, S, W, H, Y, last, near, { gable, board, bk, f });
      b.pop();
    }
  });
}
// barge boards with their flame edge, finials, and the carved pediment; faces +z
function gableEnd(b, S, W, H, Y, last, near, { gable, board, bk, f }) {
  S.forEach(([w0, h0, w1, h1], j) => {
    if (last) {
      // pediment, or the wedge under a lower skirt
      b.ink(gable, K.gable, 0.3);
      if (!j) b.plate([[-w1 * W, Y + h1 * H], [w1 * W, Y + h1 * H], [0, Y + H]], -0.42, 0); // prettier-ignore
      else
        for (const s of [1, -1])
          b.plate([[s * w0 * W, Y + h1 * H], [s * w1 * W, Y + h1 * H], [s * w0 * W, Y + h0 * H]], -0.4, 0); // prettier-ignore
      const P = S[j - 1];
      // beam below, the full width of the skirt above
      b.ink(board, bk).box(0, Y + h1 * H - 0.3, -0.42, 2 * w1 * W, 0.34, 0.2, 1, near ? 'b' : 'zY');
      if (P) b.ink(RED, K.jewel, 0.4).quad([-w0 * W, Y + h1 * H, -0.44], [w0 * W, Y + h1 * H, -0.44], [w0 * W, Y + P[3] * H - 0.28, -0.44], [-w0 * W, Y + P[3] * H - 0.28, -0.44], 0.7); // prettier-ignore
    }
    for (const s of [1, -1]) {
      const A = [s * w0 * W, Y + h0 * H],
        B = [s * w1 * W, Y + h1 * H],
        dx = B[0] - A[0],
        dy = B[1] - A[1],
        l = hypot(dx, dy),
        u = [dx / l, dy / l],
        m = [-u[1] * s, u[0] * s], // up and out from the slope
        t = 0.3 * f;
      const Q = [
        [A[0] - m[0] * 0.05, A[1] - m[1] * 0.05 - 0.05],
        [B[0] - m[0] * 0.05, B[1] - m[1] * 0.05 - 0.05],
        [B[0] + m[0] * t, B[1] + m[1] * t],
        [A[0] + m[0] * t, A[1] + m[1] * t],
      ];
      b.ink(board, bk);
      if (!near) {
        b.quad(...(s > 0 ? [Q[0], Q[1], Q[2], Q[3]] : [Q[1], Q[0], Q[3], Q[2]]).map((q) => [q[0], q[1], 0.02]));
        continue;
      }
      b.plate(Q, 0, 0.14);
      const k = max(2, round(l / (0.48 * f)));
      for (let i = 0; i < k; i++) {
        const a = (i + 0.1) / k,
          c = (i + 0.95) / k,
          p = (q, h) => [A[0] + dx * q + m[0] * h, A[1] + dy * q + m[1] * h, 0];
        b.tri(p(a, t), p(c, t), p(a - 0.12 / k, t + 0.34 * f), 1);
      }
      // tail finial, a flame turned outwards
      const g = f * 0.9;
      b.limb([B[0], B[1] + 0.05, 0], [B[0] + s * 0.42 * g, B[1] + 0.12 * g, 0], 0.15 * g, 0.12 * g, 5, 0.5);
      b.limb([B[0] + s * 0.42 * g, B[1] + 0.12 * g, 0], [B[0] + s * 0.5 * g, B[1] + 0.85 * g, 0], 0.12 * g, 0.01, 5, 0.5);
    }
  });
  // finial on the ridge: breast, neck and beak of a bird, leaning out
  const r = Y + H,
    g = f;
  b.ink(board, bk);
  if (!near) return b.tri([-0.12 * g, r, 0.1], [0.12 * g, r, 0.1], [0, r + 2 * g, 0.55 * g]);
  b.limb([0, r - 0.05, 0], [0, r + 0.5 * g, 0.32 * g], 0.17 * g, 0.2 * g, 6, 0.6);
  b.limb([0, r + 0.5 * g, 0.32 * g], [0, r + 1.1 * g, 0.22 * g], 0.2 * g, 0.09 * g, 6, 0.6);
  b.limb([0, r + 1.1 * g, 0.22 * g], [0, r + 2.3 * g, 0.62 * g], 0.09 * g, 0.008, 6, 0.6);
  b.limb([0, r + 0.55 * g, 0.4 * g], [0, r + 0.72 * g, 0.85 * g], 0.08 * g, 0.008, 5, 0.6);
}
// window or door: gilded frame with a pointed crown, lacquered leaves. Stands on +z at x, y
function opening(b, x, y, z, w, h, near, o = {}) {
  if (!near) {
    b.ink(GOLD, K.lacquer, 0.2).quad([x - w * 0.7, y - 0.15, z], [x + w * 0.7, y - 0.15, z], [x + w * 0.7, y + h * 1.15, z], [x - w * 0.7, y + h * 1.15, z]); // prettier-ignore
    return;
  }
  const f = 0.24 * w + 0.06;
  b.ink(GOLD, K.gable, 0.2);
  for (const s of [1, -1]) b.box(x + s * (w / 2 + f / 2), y - 0.1, z + 0.05, f, h + 0.15, 0.22, 1, 'zY');
  b.box(x, y - 0.32, z + 0.1, w + 3 * f, 0.26, 0.36, 1, 'z');
  // crown: stepped little gable with a spire
  const W = w / 2 + f * 1.25,
    t = y + h + 0.05;
  b.plate([[x + W, t], [x + W * 0.9, t + 0.3], [x + W * 0.55, t + 0.55 * w], [x + W * 0.22, t + 0.95 * w], [x, t + 1.55 * w], [x - W * 0.22, t + 0.95 * w], [x - W * 0.55, t + 0.55 * w], [x - W * 0.9, t + 0.3], [x - W, t]], z + 0.1, 0.2); // prettier-ignore
  if (o.open) {
    if (!o.through) b.ink(0x1a100c, K.dark, o.yard ? 0.3 : 0.6).quad([x - w / 2, y, z + 0.02], [x + w / 2, y, z + 0.02], [x + w / 2, y + h, z + 0.02], [x - w / 2, y + h, z + 0.02], 0.6); // prettier-ignore
    for (const s of [1, -1]) {
      b.ink(0x17100e, K.lacquer, 0.4).quad([x + s * w * 0.5, y, z + 0.03], [x + s * w * 0.72, y, z + 0.44], [x + s * w * 0.72, y + h, z + 0.44], [x + s * w * 0.5, y + h, z + 0.03]); // prettier-ignore
    }
  } else
    b.ink(0x17100e, K.lacquer, 0.4).quad([x - w / 2, y, z + 0.02], [x + w / 2, y, z + 0.02], [x + w / 2, y + h, z + 0.02], [x - w / 2, y + h, z + 0.02], 0.75); // prettier-ignore
}
// flight of steps on +z in front of a base, with cheek walls
function steps(b, x, y0, y1, z, w, near) {
  const n = near ? round((y1 - y0) / 0.17) : 1;
  b.ink(0xc9c2b2, K.stone);
  for (let i = 0; i < n; i++) b.box(x, y0, z + (n - i) * 0.15, w, ((y1 - y0) * (i + 1)) / n, 0.32, 1, 'z');
  if (!near) return;
  b.ink(WARM, K.lime);
  for (const s of [1, -1]) b.box(x + s * (w / 2 + 0.16), y0, z + n * 0.08, 0.32, y1 - y0 + 0.12, n * 0.17 + 0.2, 1, 'z');
}
// Hall with its long axis on x. L, W: half-size of the colonnade; l, w: of the walls; yb: floor; h: height of the columns;
// nx, nz: bays; wall: [colour, kind]; doors on the short sides
export function hall(b, o, near) {
  const { L, W, l, w, yb, h, nx, nz, wall = [LIME, K.lime], col = LIME, ends = 2, dz = [1, -1] } = o,
    y1 = yb + h;
  // plinth
  b.foot(-0.2)
    .ink(0xbdb6a6, K.stone)
    .plinth(0, 0, 0, 2 * L + 1.9, yb * 0.45, 2 * W + 1.9);
  b.ink(WARM, near ? K.jewel : K.lime, 0.35).plinth(0, yb * 0.45, 0, 2 * L + 1.1, yb * 0.55, 2 * W + 1.1);
  b.foot(yb - 0.4)
    .ink(wall[0], wall[1], 0.4)
    .box(0, yb, 0, 2 * l, h + 0.3, 2 * w, 1, 'Y');
  if (near && wall[1] !== K.lime) b.ink(WARM, K.petal, 0.2).box(0, yb, 0, 2 * l + 0.24, 0.55, 2 * w + 0.24, 0.995, 'Y');
  // columns
  const c = o.cw ?? 0.62,
    post = (x, z) => {
      b.ink(col, K.column).box(x, yb, z, c, h, c, 0.93, 'Y');
      if (near) b.ink(WARM, K.lime).box(x, yb, z, c * 1.35, 0.4, c * 1.35, 0.92);
    };
  for (let i = 0; i <= nx; i++) for (const s of [1, -1]) post(-L + (2 * L * i) / nx, s * W);
  for (let i = 1; i < nz; i++) for (const s of [1, -1]) post(s * L, -W + (2 * W * i) / nz);
  // beam and red ceiling of the walk round the hall
  b.ink(RED, K.jewel, 0.6);
  for (const s of [1, -1]) {
    b.box(0, y1, s * W, 2 * L + c, 0.42, c * 0.8);
    b.box(s * L, y1, 0, c * 0.8, 0.42, 2 * W);
  }
  b.foot(-1e3).ink(0x6e1d17, K.paint).quad([-L - 0.8, y1 + 0.3, -W - 0.8], [L + 0.8, y1 + 0.3, -W - 0.8], [L + 0.8, y1 + 0.3, W + 0.8], [-L - 0.8, y1 + 0.3, W + 0.8], 0.45); // prettier-ignore
  b.foot(yb - 0.4);
  // windows down the long sides, doors at the ends
  const nw = o.win ?? nx - 2,
    wh = h * 0.42;
  for (const s of [1, -1]) {
    b.push().turn(s > 0 ? 0 : PI);
    for (let i = 0; i < nw; i++) opening(b, -l + (2 * l * (i + 0.5)) / nw, yb + h * 0.24, w + 0.01, 0.95, wh, near);
    b.pop();
    if (!dz.includes(s)) continue;
    b.push().turn((s * PI) / 2);
    const D = ends === 2 ? [-w * 0.5, w * 0.5] : ends === 3 ? [-w * 0.6, 0, w * 0.6] : [0];
    for (const x of D) {
      opening(b, x, yb + 0.02, l + 0.01, 1.35, h * 0.6, near, { open: true });
      steps(b, x, 0, yb, L + 0.5, 2, near);
    }
    b.pop();
  }
}
const spot = (b, [x, z], a, f) => {
  b.push().move(x, 0, z).turn(a);
  f(b);
  b.pop();
};
// ---- the ordination hall ----
export function ubosot(b, near) {
  spot(b, loc(-4609.4, -49.9), 0, () => {
    hall(
      b,
      { L: 16.2, W: 7.6, l: 11.8, w: 5.1, yb: 1.7, h: 5.6, nx: 9, nz: 4, win: 7, wall: [LIME, K.mosaic], cw: 0.78, ends: 2 },
      near,
    );
    // porches: the end bays rise above the walk on taller columns
    b.foot(1.3);
    roof(b, { y: 7.35, W: 9.2, H: 10.4, secs: [[9.4, 0], [13.4, 0.75], [17.4, 1.5]].map(([a, d]) => [a, d - 1.5]), rim: 0, f: 1.15 }, near); // prettier-ignore
    // the enshrined image between the front doors, under a little prang
    for (const e of near ? [1, -1] : []) {
      b.push().turn((e * PI) / 2);
      b.ink(LIME, K.jewel, 0.2).box(0, 1.7, 12.4, 1.9, 0.9, 1.2);
      b.ink(GOLD, K.column).box(0.72, 2.6, 12.7, 0.2, 1.9, 0.2).box(-0.72, 2.6, 12.7, 0.2, 1.9, 0.2);
      b.ink(GOLD, K.gable).plate([[1.05, 4.4], [0.6, 5.0], [0.25, 5.7], [0, 6.7], [-0.25, 5.7], [-0.6, 5.0], [-1.05, 4.4]], 12.7, 0.6); // prettier-ignore
      b.pop();
    }
  });
}
// ---- gallery round the ordination hall, a gate in the middle of each side ----
export const YARD = { c: loc(-4609.3, -50.55), x: 33.2, z: 23.9, d: 6.2 }; // outer half-sizes and depth
export const seats = []; // where the Buddhas sit: [x, y, z, turn]
export function cloister(b, near) {
  const { x: X, z: Z, d } = YARD,
    h = 3.5;
  spot(b, YARD.c, 0, () => {
    for (let k = 0; k < 4; k++) {
      // side k: its outside is +z after the turn; H half length, R distance of the outer wall
      const [H, R] = k % 2 ? [Z, X] : [X, Z];
      b.push().turn((k * PI) / 2);
      const m = R - d / 2,
        g = 2.7; // half-width of the gate
      b.foot(-1e3)
        .ink(LIME, K.lime)
        .plinth(0, 0, m, 2 * H, 0.55, d);
      b.foot(0.3);
      for (const s of [1, -1]) {
        const x0 = s * g,
          x1 = s * H,
          a = min(x0, x1),
          e = max(x0, x1);
        b.ink(LIME, K.lime).quad([a, 0, R], [e, 0, R], [e, h + 0.6, R], [a, h + 0.6, R]);
        b.ink(0x9a3b2c, K.paint).quad(
          [e, 0.55, R - 0.35],
          [a, 0.55, R - 0.35],
          [a, h + 0.6, R - 0.35],
          [e, h + 0.6, R - 0.35],
          [0.55, 0.55, 0.4, 0.4],
        );
        // false windows in the outer wall, columns on the inside
        const n = round((H - g) / 3.1);
        for (let i = 0; i < n; i++) {
          const x = x0 + s * ((H - g) / n) * (i + 0.5);
          if (near) opening(b, x, 1.35, R + 0.01, 0.8, 1.45, true);
          if (!near) continue; // the gallery's inner columns do not show from afar
          b.ink(LIME, K.column).box(
            s * (H - d - 0.1) - ((s * (H - g - d)) / n) * i,
            0.55,
            R - d + 0.35,
            0.42,
            h,
            0.42,
            0.95,
            'Y',
          );
          if (near && !b.quiet) seats.push([k, x, R - 0.95]);
        }
      }
      b.ink(RED, K.jewel, 0.6).box(0, h + 0.5, R - d + 0.35, 2 * H - 2 * d, 0.36, 0.34);
      b.foot(-1e3)
        .ink(0x6e1d17, K.paint)
        .quad([-H, h + 0.8, R], [H, h + 0.8, R], [H, h + 0.8, R - d], [-H, h + 0.8, R - d], 0.4);
      b.foot(0.3);
      b.push().move(0, 0, m);
      roof(b, { y: h + 0.55, W: d / 2 + 0.75, H: 2.55, secs: [[H + 0.35, 0]], n: 2, rim: 0, f: 0.7 }, near);
      b.pop();
      // the gate
      b.push()
        .move(0, 0, m + 0.35)
        .turn(PI / 2);
      b.ink(WARM, K.lime).plinth(0, 0, 0, d + 3.2, 0.7, 2 * g + 1);
      for (const s of [1, -1]) {
        b.ink(LIME, K.mosaic, 0.6).box(0, 0.7, s * (g - 0.5), d - 0.4, 4.4, 1.0, 1, 'Y');
        for (const e of [1, -1]) b.ink(LIME, K.column).box(e * (d / 2 + 1), 0.7, s * (g - 0.45), 0.46, 4.4, 0.46, 0.95, 'Y');
      }
      roof(b, { y: 5.1, W: g + 1.3, H: 4.1, secs: [[d / 2 - 0.1, -0.5], [d / 2 + 1.7, 0]], n: 3, rim: 0, f: 0.85 }, near); // prettier-ignore
      b.push().turn(-PI / 2);
      b.ink(0x1a100c, K.dark, 0.5);
      for (const s of [1, -1]) steps(b, 0, 0, 0.7, s * (d / 2 + 1.6), 2.4, near && s > 0);
      opening(b, 0, 0.72, d / 2 - 0.4, 1.7, 2.9, near, { open: true, yard: true });
      b.pop().pop();
      b.pop();
    }
    // boundary stones in their little marble shrines, eight round the hall
    for (const [x, z] of [
      [1, 0],
      [-1, 0],
      [0, 1],
      [0, -1],
      [1, 1],
      [1, -1],
      [-1, 1],
      [-1, -1],
    ]) {
      // prettier-ignore
      b.push().move(x * 20.4, 0, z * 11.8);
      if (!near) {
        b.ink(LIME, K.lime).box(0, 0, 0, 1.6, 2.2, 1.6, 1, 'Y').box(0, 2.2, 0, 1.6, 2, 1.6, 0.05, 'Y');
        b.pop();
        continue;
      }
      b.ink(WARM, K.jewel, 0.4).box(0, 0, 0, 1.7, 0.8, 1.7);
      b.ink(LIME, K.lime);
      for (const p of [1, -1]) for (const q of [1, -1]) b.box(p * 0.55, 0.8, q * 0.55, 0.2, 1.4, 0.2);
      b.ink(0x8f8a7c, K.stone).plate([[0.26, 0.8], [0.3, 1.5], [0, 1.95], [-0.3, 1.5], [-0.26, 0.8]], 0, 0.12); // prettier-ignore
      b.ink(LIME, K.leaf, 0.2).rev([[0.95, 2.2], [0.8, 2.45], [0.55, 2.6], [0.5, 2.85], [0.3, 3.0], [0.26, 3.3], [0.06, 3.8], [0.01, 4.5]], 8); // prettier-ignore
      b.pop();
    }
  });
}
// ---- gate with a crown for a roof, guarded by the two giants ----
export const GATE = loc(-4557.3, -33.5);
export function crownGate(b, near) {
  spot(b, GATE, 0, () => {
    b.push().size(1.28);
    b.foot(-0.2).ink(WARM, K.jewel, 0.3).plinth(0, 0, 0, 11.6, 0.75, 7.4).plinth(0, 0, 0, 7.4, 0.76, 11.6);
    b.foot(0.5);
    const y = 0.75,
      h = 5.6;
    for (let k = 0; k < 4; k++) {
      b.push().turn((k * PI) / 2);
      b.ink(LIME, K.mosaic, 0.2).box(2.75, y, 2.75, 1.5, h, 1.5, 1, 'Y');
      for (const s of [1, -1]) b.ink(LIME, K.column).box(s * 2.3, y, 5.1, 0.55, h * 0.86, 0.55, 0.94, 'Y');
      if (k % 2) {
        // an open passage: wall round the doorway, a red and gold room behind it
        const H = h * 0.72;
        opening(b, 0, y, 2.6, 2.3, H, near, { open: true, through: near });
        if (near) {
          b.ink(LIME, K.mosaic, 0.8);
          for (const s of [1, -1]) b.box(s * 1.58, y, 2.45, 0.86, H, 0.2, 1, 'Y');
          b.box(0, y + H, 2.45, 4, h - H, 0.2, 1, 'bY');
        }
      } else b.ink(LIME, K.mosaic, 0.8).quad([-2, y, 2.5], [2, y, 2.5], [2, y + h, 2.5], [-2, y + h, 2.5], 0.7);
      steps(b, 0, 0, y, 5.8, 3, near);
      b.pop();
    }
    b.foot(-1e3)
      .ink(0x6e1d17, K.paint)
      .quad([-4, y + h, -4], [4, y + h, -4], [4, y + h, 4], [-4, y + h, 4], 0.4);
    b.foot(0.5);
    for (let k = 0; k < 2; k++) {
      b.push().turn((k * PI) / 2);
      roof(b, { y: y + h * 0.86, W: 4.3, H: 5.2, secs: [[4.1, -0.75], [6.1, 0]], n: 3, rim: 0, f: 0.8 }, near); // prettier-ignore
      b.pop();
    }
    crown(b, y + h + 3.2, 2.9, 10.2, near, y + h);
    b.pop();
    // the two giants look out over the river: the white one on the north side, the green one on the south
    for (const s of [1, -1]) {
      b.push()
        .move(10.6, 0, s * 4.4)
        .turn(PI / 2);
      b.foot(-0.2).ink(WARM, K.jewel, 0.3).plinth(0, 0, 0.1, 2.6, 0.55, 2.4);
      b.push().move(0, 0.55, 0);
      (near ? giant : giantLow)(b, s < 0 ? 1 : 0);
      b.pop().pop();
    }
  });
}
// crown spire: shrinking storeys edged with leaves under a bell and a gilded needle. r: half-width at the foot, H: to the tip
export function crown(b, y, r, H, near, lamp) {
  const R = [];
  let q = y;
  const put = (s, dy, k, c = LIME, sd = 0) => {
    R.push({ y: q, s: s / 2.9, k, c, q: sd, foot: lamp });
    q += dy;
  };
  put(r * 0.86, H * 0.06, K.jewel, LIME, 0.2);
  [1, 0.82, 0.65, 0.5, 0.37].forEach((s, i) => {
    const t = H * 0.082 * (1 - i * 0.09);
    put(r * s, 0, K.lime, 0xc9c3b4);
    put(r * s * 1.1, t * 0.35, K.petal, LIME, 0.7);
    put(r * s * 0.98, t * 0.65, K.leaf, LIME, 0.21 * i);
    put(r * s * 0.84, 0, K.lime);
  });
  R.push({ y: q, s: (r * 0.32) / 2.9 });
  stack(b, { r: 2.9, f: 1.6, n: near ? 2 : 1 }, near ? R : R.filter((_, i) => i % 4 !== 3), { inner: 0.7 });
  const L = y + H - q;
  b.ink(LIME, K.petal, 0.4).rev([[r * 0.36, 0], [r * 0.38, L * 0.06], [r * 0.24, L * 0.2], [r * 0.16, L * 0.3], [r * 0.19, L * 0.33], [r * 0.12, L * 0.4]], near ? 12 : 6, 0, q, 0); // prettier-ignore
  b.ink(GOLD, K.gold).rev([[r * 0.12, L * 0.4], [r * 0.14, L * 0.43], [r * 0.08, L * 0.52], [r * 0.1, L * 0.55], [r * 0.05, L * 0.66], [0.01, L]], near ? 9 : 4, 0, q, 0); // prettier-ignore
}
// ---- the main vihara, dark tiles with a pale border ----
export function vihara(b, near) {
  spot(b, loc(-4591.3, -107.4), 0, () => {
    hall(b, { L: 14.6, W: 6.4, l: 11.2, w: 4.6, yb: 1.5, h: 5.2, nx: 8, nz: 4, win: 6, wall: [0xe6dfcd, K.china], cw: 0.7, ends: 3, dz: [1] }, near); // prettier-ignore
    b.foot(1.1);
    roof(b, { y: 6.9, W: 8, H: 8.2, secs: [[9.6, -1.1], [13, -0.5], [15.9, 0]], c: 0x5b5a4a, rim: 5, f: 1 }, near); // prettier-ignore
  });
}
// ---- mondop over the Buddha's footprint: two storeys of white and blue tiles ----
export function footprint(b, near) {
  spot(b, loc(-4597.4, -87.2), 0, () => {
    const L = [[5, 0, 1.6, K.mosaic], [4.2, 1.6, 2.4, K.mosaic], [3.1, 4.4, 2.6, K.mosaic]]; // prettier-ignore
    L.forEach(([r, y, h, k], i) => {
      b.foot(y - 0.3)
        .ink(LIME, k, 0.3 * i)
        .box(0, y, 0, 2 * r, h, 2 * r, 1, 'Y');
      b.ink(LIME, K.petal, 0.7).box(0, y + h, 0, 2 * r + 0.1, 0.4, 2 * r + 0.1, 1.05);
      for (let k = 0; k < 4 && i; k++) {
        b.push().turn((k * PI) / 2);
        for (const x of i === 1 ? [-2.4, 0, 2.4] : [-1.4, 1.4])
          opening(b, x, y + 0.5, r + 0.01, 0.8, h * 0.6, near, { open: !x });
        b.pop();
      }
    });
    b.foot(4);
    stack(b, { r: 3.6, f: 2.6, n: 1 }, [
      { y: 4.0, d: 1.4, k: K.china, c: 0x8c9a86 },
      { y: 5.0, d: -0.4 }, // prettier-ignore
    ]);
    crown(b, 7.4, 3.3, 6.6, near, 6);
  });
}
// ---- redented chedis, two white, two in dark glaze ----
export function chedi(b, near, dark) {
  const c = dark ? 0x6f7a63 : LIME,
    c2 = dark ? 0x8a6a3a : LIME,
    n = near ? 3 : 1,
    R = [];
  let y = 0;
  const put = (d, dy, k, col = c, q = 0) => {
    R.push({ y, d, k, c: col, q, foot: -0.3 });
    y += dy;
  };
  put(0, 0.7, K.lime);
  put(-0.2, 0.5, K.petal, c, 0.2);
  put(-0.5, 0.5, K.jewel, c2, 0.3);
  put(-0.45, 0, K.lime);
  for (let i = 0; i < 3; i++) {
    const d = -0.95 - i * 0.55;
    put(d, 0.3, K.lime);
    put(d - 0.06, 0.42, K.petal, c, 0.1);
    put(d - 0.3, 0.42, K.mosaic, c2, 0.4);
    put(d - 0.1, 0.18, K.saucer, c, 0.3);
    put(d - 0.05, 0, K.lime);
  }
  put(-2.5, 0.3, K.jewel, c, 0.4);
  put(-2.35, 2.1, K.mosaic, c, 0.7);
  put(-2.75, 0.3, K.petal, c, 0.8);
  put(-2.6, 0, K.lime);
  put(-2.95, 0.4, K.jewel, c2, 0.1);
  R.push({ y, d: -3.0 });
  const S = R.map((w) => ({ ...w, d: undefined, s: (4 + w.d) / 4 })); // the folds shrink with the body
  stack(b, { r: 4, f: 1.7, n }, near ? S : S.filter((w, i) => i % 5 !== 3 && i % 5 !== 1), { inner: 0.68 });
  // rings of the spire and its ball
  const P = [];
  for (let i = 0; i < 9; i++) {
    const r = 0.78 * (1 - i / 10.5);
    P.push([r, y + i * 0.42], [r * 1.06, y + i * 0.42 + 0.16], [r * 0.86, y + i * 0.42 + 0.3]);
  }
  P.push([0.12, y + 4.2], [0.05, y + 6.6]);
  b.ink(c, K.jewel, 0.5).rev(near ? P : P.filter((_, i) => i % 9 === 0 || i > 27), near ? 9 : 4);
  b.ink(GOLD, K.gold).rev([[0.05, y + 6.5], [0.14, y + 6.7], [0.02, y + 7.2]], near ? 6 : 3); // prettier-ignore
}
export const CHEDIS = [[-4626.8, -88.8, 0], [-4611.8, -84.2, 0], [-4587.9, -76.6, 1], [-4571.7, -71.5, 1]]; // prettier-ignore
// ---- the two oldest halls, side by side before the prang ----
export function oldHalls(b, near) {
  for (const [e, n, c] of [
    [-4478, -99.3, 0xa8542f],
    [-4472.6, -114.8, 0xa34a2a],
  ])
    spot(b, loc(e, n), 0, () => {
      hall(b, { L: 8.2, W: 4.1, l: 6.4, w: 3.05, yb: 0.9, h: 3.7, nx: 6, nz: 3, win: 4, cw: 0.46, ends: 1 }, near);
      b.foot(0.5);
      roof(b, { y: 4.65, W: 5.1, H: 5.4, secs: [[5.4, -0.8], [8.9, 0]], c, rim: 0, f: 0.8 }, near); // prettier-ignore
    });
}
// ---- long open pavilion with a cross wing, beside the gate ----
export function sala(b, near) {
  spot(b, [-9.7, -60.9], 0, () => {
    b.foot(-0.2).ink(WARM, K.jewel, 0.3).plinth(0, 0, 0, 27, 0.6, 6.4).plinth(0, 0, 0, 6.4, 0.61, 13);
    b.foot(0.3).ink(LIME, K.column);
    for (const s of [1, -1]) {
      for (let i = 0; i < 8; i++) b.box(-12.6 + i * 3.6, 0.6, s * 2.6, 0.36, 3.3, 0.36, 1, 'Y');
      for (const e of [1, -1]) b.box(e * 2.6, 0.6, s * 5.9, 0.36, 3.3, 0.36, 1, 'Y');
    }
    roof(b, { y: 3.9, W: 4, H: 4, secs: [[9.6, -0.6], [14, 0]], n: 2, rim: 0, f: 0.7 }, near); // prettier-ignore
    b.push().turn(PI / 2);
    roof(b, { y: 4.2, W: 4, H: 4.4, secs: [[4.4, -0.6], [7.2, 0]], n: 2, rim: 0, f: 0.7 }, near); // prettier-ignore
    b.pop();
  });
}
// ---- landing pavilions on the river front, granite posts under Chinese roofs ----
export const LANDINGS = [[53, 115], [53, 105], [58, 97], [53, 86], [73, 49], [89, 1], [95, -22]].map(([u, v]) => [u - 3.2, 1.6 - v]); // prettier-ignore
export function landing(b, near, a = 0) {
  const r = 2.9,
    h = 3.0;
  b.push().turn(a);
  b.foot(-0.2)
    .ink(0xa9a798, K.stone)
    .box(0, 0, 0, 2 * r + 1, 0.45, 2 * r + 1);
  b.foot(0.2).ink(0x9fa394, K.stone);
  for (const x of [1, -1])
    for (const z of [1, -1]) {
      b.box(x * r * 0.86, 0.45, z * r * 0.86, 0.32, h, 0.32, 1, 'Y');
      if (near) b.box(x * r * 0.86, 0.45, z * r * 0.86, 0.5, 0.35, 0.5);
    }
  for (const s of [1, -1])
    b.box(s * r * 0.86, h + 0.2, 0, 0.26, 0.32, 1.9 * r).box(0, h + 0.2, s * r * 0.86, 1.9 * r, 0.32, 0.26);
  // hipped skirt with swept corners, a gable above it
  const m = near ? 6 : 1,
    R = (t, k) => {
      const o = [];
      for (let i = 0; i <= m; i++) {
        const q = (i / m) * 2 - 1,
          e = q * q * (0.45 - t * 0.45);
        o.push(
          k % 2
            ? [q * (r * 0.72 * (1 - t) + 0.62 * r * t) * 1.25, h + 0.45 + t * 1.15 + e, (1.24 - t * 0.6) * r]
            : [q * (1.25 - t * 0.2) * r, h + 0.45 + t * 1.15 + e, (1.24 - t * 0.7) * r],
        );
      }
      return o;
    };
  b.ink(0xb9b7a4, K.china, 0.3);
  for (let k = 0; k < 4; k++) {
    b.push().turn((k * PI) / 2);
    b.sheet([R(0, 0), R(0.5, 0), R(1, 0)].map((o, i) => o.map((p) => [p[0] * (1 - i * 0.22), p[1] - (i === 1 ? 0.12 : 0), p[2]])), { hw: r, bh: 1.8 }); // prettier-ignore
    b.pop();
  }
  for (const s of [1, -1]) {
    const q = [[-0.86 * r, h + 1.55, 0.62 * r], [0.86 * r, h + 1.55, 0.62 * r], [0.86 * r, h + 2.75, 0], [-0.86 * r, h + 2.75, 0]]; // prettier-ignore
    b.push().turn(s > 0 ? 0 : PI);
    b.ink(0xb9b7a4, K.china, 0.3).quad(...q);
    b.pop()
      .push()
      .turn((s * PI) / 2);
    b.ink(LIME, K.lime).plate([[-0.6 * r, h + 1.5], [0.6 * r, h + 1.5], [0, h + 2.7]], 0.78 * r, 0); // prettier-ignore
    b.pop();
  }
  b.ink(0xd9d6c8, K.lime).box(0, h + 2.68, 0, 1.8 * r, 0.24, 0.24);
  if (near) for (const s of [1, -1]) b.limb([s * 0.88 * r, h + 2.8, 0], [s * 1.04 * r, h + 3.3, 0], 0.13, 0.03, 5);
  b.pop();
}
// every hall of the site; pauses between them so that a page in motion can share the work out. main and front: the meshes for the
// halls behind and for those between the prang and the river
export function* halls(main, front, near) {
  for (const f of [ubosot, cloister, crownGate, vihara, footprint, sala]) {
    f(main, near);
    yield;
  }
  oldHalls(front, near);
  for (const [e, n, dark] of CHEDIS) spot(main, loc(e, n), 0, () => chedi(main, near, dark));
  for (const p of LANDINGS) spot(front, p, 0, () => landing(front, near));
}
