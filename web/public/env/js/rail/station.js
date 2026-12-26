// Stations: a concourse over the road, platforms above it, and a curved roof. Siam has two island platforms, one over the other;
// the others have a platform on either side of the tracks.
// Local frame: u along the line from the middle, v to the left, h above the street.
import { Vector4 } from 'three';
import { Shape, show, uniforms, slot, time } from './shape.js';
import { K } from './shade.js';
import { UV } from './sheet.js';
import { stops, footings, shaft, DEEP, CONCRETE, PALE, STEEL } from './viaduct.js';
import { tracks } from './line.js';
import { platform, doors, HEAD } from './train.js';
import { route, add, span } from './folk.js';

export const FLOOR = 6.62, // concourse; the elevated walkway of the street arrives 2 cm lower
  STEP_UP = 1.05, // platform above the rail
  GAP = 1.62, // middle of the track to the platform's edge
  DOOR = 5.4; // between two doors of a train
const WHITE = 0xe4e6e3,
  CREAM = 0xd9d5c8,
  DARK = 0x3a4145,
  TILE = 0xa9a59b,
  STONE = 0x9c9a94,
  ROOF = 0xc9cfcf,
  RED = 0xb23a2e;
// ground side of each station: v of the column in the central reserve, kerbs right and left, where stairs reach the pavement [u, side, way]
const SITE = {
  national: {
    mid: 0.5,
    kerb: [-10.6, 12.8],
    lifts: [
      [-24, 1],
      [-12, -1],
    ],
    stairs: [
      [-44, 1, 1],
      [-47, -1, -1],
      [40, -1, 1],
    ],
    accent: 0x1f8f7a,
  },
  siam: {
    mid: -0.4,
    kerb: [-12.4, 11.4],
    lifts: [
      [-28, 1],
      [18, -1],
    ],
    stairs: [
      [-86, 1, 1],
      [-86, -1, 1],
      [80, 1, -1],
      [84, -1, -1],
    ],
    street: true,
    accent: 0x1f6fae,
  },
  chitlom: {
    mid: -1.2,
    kerb: [-13.6, 12.6],
    lifts: [
      [28, 1],
      [-30, -1],
    ],
    stairs: [
      [-44, 1, 1],
      [-44, -1, 1],
      [44, 1, -1],
      [44, -1, -1],
    ],
    street: true,
    accent: 0x4f7d38,
  },
  phloenchit: {
    mid: 0,
    kerb: [-13.2, 13.2],
    lifts: [
      [18, 1],
      [-18, -1],
    ],
    stairs: [
      [-44, 1, 1],
      [-44, -1, 1],
      [44, 1, -1],
      [44, -1, -1],
    ],
    accent: 0x4f7d38,
  },
  ratchadamri: {
    mid: 1,
    kerb: [-12.6, 13.2],
    lifts: [
      [18, 1],
      [-18, -1],
    ],
    stairs: [
      [-44, 1, 1],
      [-44, -1, 1],
      [44, 1, -1],
      [44, -1, -1],
    ],
    accent: 0x1f8f7a,
  },
};
export const parts = []; // { S, fine: what show() returns }
export const tris = { big: 0, fine: 0 };
uniforms.uHall.value = stops.map((S) => new Vector4(S.x, -S.y, Math.cos(S.ang), -Math.sin(S.ang)));
uniforms.uHalf.value = stops.map((S) => (S.two ? 76 : S.half));

// a flat plate: top and underside may differ from the rim
function plate(B, F, u0, u1, v0, v1, h0, h1, top, under, rim) {
  if (u1 - u0 < 0.05 || v1 - v0 < 0.05) return;
  const face = ([kind, color, li, t], h, up) => {
    const f = t || ((v) => v);
    B.ink(kind, color, li).face(
      F,
      [
        [u0, v0, h],
        [u1, v0, h],
        [u1, v1, h],
        [u0, v1, h],
      ],
      [
        [u0, f(v0)],
        [u1, f(v0)],
        [u1, f(v1)],
        [u0, f(v1)],
      ],
    );
  };
  if (top) face(top, h1, true);
  if (under) face(under, h0, false);
  if (rim) B.ink(...rim).box(F, u0, u1, v0, v1, h0, h1, 'hH');
}
const ribbon = (B, F, u0, v0, u1, v1, h0, h1, st = h1 - h0) =>
  B.face(
    F,
    [
      [u0, v0, h0],
      [u1, v1, h0],
      [u1, v1, h1],
      [u0, v0, h1],
    ],
    [
      [u0 + v0, 0],
      [u0 + v0 + Math.hypot(u1 - u0, v1 - v0), 0],
      [u0 + v0 + Math.hypot(u1 - u0, v1 - v0), st],
      [u0 + v0, st],
    ],
  );
const railing = (B, F, u0, v0, u1, v1, h, li = 0.6, glass = false) =>
  ribbon(B.ink(K.bars, 0xb9bcba, li, glass ? 2 : 0), F, u0, v0, u1, v1, h, h + 1.12);

// stairs beside a moving stairway, going down along dir from u0; v0 < v1 is the width of the opening
function flight(B, F, u0, dir, v0, v1, top, low, li, moving = true, up = true) {
  const drop = top - low,
    n = Math.round(drop / 0.165),
    run = n * 0.29,
    U = (d) => u0 + dir * d,
    split = moving ? v1 - 1.25 : v1;
  // steps: tread and riser
  for (let i = 0; i < n; i++) {
    const a = U((i * run) / n),
      b = U(((i + 1) * run) / n),
      h = top - (i * drop) / n,
      g = h - drop / n;
    B.ink(K.step, STONE, li)
      .face(
        F,
        [
          [b, v0, g],
          [b, split, g],
          [a, split, g],
          [a, v0, g],
        ],
        [
          [v0, 0.3],
          [split, 0.3],
          [split, 0],
          [v0, 0],
        ],
      )
      .face(
        F,
        [
          [a, v0, g],
          [a, split, g],
          [a, split, h],
          [a, v0, h],
        ],
        [
          [v0, 0.3],
          [split, 0.3],
          [split, 0],
          [v0, 0],
        ],
      );
  }
  const slope = (v, h0, h1, kind, color, l, seed = 0) =>
    B.ink(kind, color, l, seed).face(
      F,
      [
        [U(0), v, top + h0],
        [U(run), v, low + h0],
        [U(run), v, low + h1],
        [U(0), v, top + h1],
      ],
      [
        [0, 0],
        [run, 0],
        [run, h1 - h0],
        [0, h1 - h0],
      ],
    );
  // underside and cheeks
  B.ink(K.panel, PALE, li * 0.6).face(F, [
    [U(0), v0, top - 0.5],
    [U(run), v0, low - 0.35],
    [U(run), v1, low - 0.35],
    [U(0), v1, top - 0.5],
  ]);
  slope(v0, -0.5, 0.12, K.panel, WHITE, li);
  slope(v1, -0.5, 0.12, K.panel, WHITE, li);
  slope(v0, 0.1, 1.15, K.bars, 0xb9bcba, li, 0);
  if (moving) {
    // the moving stairway: a comb of dark steps between glass sides with black handrails. The steps shift by one and start again.
    const rise = drop / n,
      tread = run / n,
      way = up ? -1 : 1;
    B.part = slot(F, () => {
      const q = ((time() * 0.5 * way) / tread) % 1,
        f = q < 0 ? q + 1 : q;
      return [dir * f * tread, 0, -f * rise];
    });
    for (let i = -1; i < n; i++) {
      const a = U(i * tread),
        b = U((i + 1) * tread),
        h = top - i * rise,
        g = h - rise,
        t0 = [
          [0, 0.3],
          [1, 0.3],
          [1, 0],
          [0, 0],
        ],
        [p, q] = [split + 0.2, v1 - 0.15];
      B.ink(K.comb, 0x6a7074, li).face(F, [[b, p, g], [b, q, g], [a, q, g], [a, p, g]], t0.map(([x, y]) => [x * (q - p), y])); // prettier-ignore
      if (i >= 0) B.ink(K.comb, 0x4a5054, li).face(F, [[a, p, g], [a, q, g], [a, q, h], [a, p, h]], t0.map(([x, y]) => [x * (q - p), y])); // prettier-ignore
    }
    B.part = 0;
    // comb plates at both ends
    for (const [d, h] of [
      [-0.32, top],
      [run - 0.06, low],
    ])
      B.ink(K.steel, 0xb9bec0, li).box(
        F,
        Math.min(U(d), U(d + 0.38)),
        Math.max(U(d), U(d + 0.38)),
        split + 0.14,
        v1 - 0.1,
        h - 0.03,
        h + 0.012,
        'h',
      );
    for (const v of [split + 0.1, v1 - 0.06]) {
      slope(v, -0.1, 0.3, K.steel, 0xa9aeb0, li);
      slope(v, 0.3, 0.95, K.glass, 0x9fb4b4, li);
      B.ink(K.rubber, 0x15181a, li)
        .tube(F, [U(-0.7), v, top + 1], [U(0.1), v, top + 1], 0.05, 4)
        .tube(F, [U(0.1), v, top + 1], [U(run), v, low + 1], 0.05, 4);
    }
  } else slope(v1, 0.1, 1.15, K.bars, 0xb9bcba, li, 0);
  return run;
}
const flightRun = (top, low) => Math.round((top - low) / 0.165) * 0.29;

// a floor with openings: strips beside them, pieces between; wells = [[u0, u1]]
function pierced(B, F, u0, u1, v0, v1, w0, w1, wells, h0, h1, top, under, rim) {
  const P = (a, b, c, d) => plate(B, F, a, b, c, d, h0, h1, top, under, rim);
  P(u0, u1, v0, w0);
  P(u0, u1, w1, v1);
  let u = u0;
  for (const [a, b] of [...wells].sort((p, q) => p[0] - q[0])) {
    P(u, a, w0, w1);
    u = b;
  }
  P(u, u1, w0, w1);
}
// sliding doors at the platform's edge: v = edge, away = +1 if the platform lies towards +v
const T = tracks();
export const edges = []; // platform edges: { S, v, h, away, since() = seconds since a train stopped there }
function edge(S, B, u0, u1, v, away, h) {
  const { F } = S,
    w = v + away * 0.12,
    // the leaves slide apart along the platform side of the fixed panes
    y = w + away * 0.085,
    [x0, y0] = F(0, v - away * GAP, 0);
  let key = 'A',
    near = 1e9,
    clock = null;
  for (const k in T) {
    const n = T[k].near(x0, y0),
      d = n.d + 9 * Math.abs(T[k].h[n.i] + STEP_UP - h);
    if (d < near) [near, key] = [d, k];
  }
  const since = (m = 1) => (clock ??= platform(key, S.x, S.y))?.(m) ?? 75,
    leaves = [-1, 1].map((o) => slot(F, () => [o * 0.86 * doors(since()), 0, 0], 130));
  const info = { S, v, h, away, since };
  edges.push(info);
  B.ink(K.steel, 0xd4d8d8, 0.8);
  for (let c = Math.floor(u0 / DOOR); c <= Math.ceil(u1 / DOOR); c++) {
    const m = (c + 0.5) * DOOR;
    if (m < u0 || m > u1) continue;
    // pillars either side of the door, a fixed pane between two doors
    B.ink(K.steel, 0xd4d8d8, 0.8);
    for (const o of [-1.12, 1.12]) B.box(F, m + o - 0.2, m + o + 0.2, w - 0.11, w + 0.11, h, h + 1.42, 'h');
    B.box(F, m + 1.32, m + DOOR - 1.32, w - 0.05, w + 0.05, h, h + 0.3, 'huU');
    B.box(F, m + 1.32, m + DOOR - 1.32, w - 0.06, w + 0.06, h + 1.28, h + 1.38, 'uU');
    ribbon(B.ink(K.glass, 0xaebfc0, 0.8), F, m + 1.32, w, m + DOOR - 1.32, w, h + 0.3, h + 1.28);
    for (const [j, o] of [-1, 1].entries()) {
      const [a, b] = o < 0 ? [m - 0.93, m - 0.012] : [m + 0.012, m + 0.93];
      B.part = leaves[j];
      B.ink(K.steel, 0xbfc5c6, 0.8);
      for (const c of [a + 0.035, b - 0.035]) B.box(F, c - 0.035, c + 0.035, y - 0.022, y + 0.022, h, h + 1.32, 'h');
      B.box(F, a + 0.07, b - 0.07, y - 0.022, y + 0.022, h + 1.26, h + 1.32, 'uU');
      B.box(F, a + 0.07, b - 0.07, y - 0.022, y + 0.022, h + 0.02, h + 0.22, 'uU');
      ribbon(B.ink(K.glass, 0xaebfc0, 0.8), F, a + 0.07, y, b - 0.07, y, h + 0.22, h + 1.26);
      B.ink(K.steel, 0xe0a21a, 0.8).box(
        F,
        o < 0 ? b - 0.07 : a,
        o < 0 ? b : a + 0.07,
        y - 0.026,
        y + 0.026,
        h + 0.5,
        h + 1.1,
        'hH',
      );
      B.part = 0;
    }
    B.ink(K.lamp, 0x8dffb0, 0.35).box(F, m + 1.02, m + 1.1, w + away * 0.11, w + away * 0.13, h + 1.2, h + 1.28);
    // warning strip on the fixed pane, facing the platform
    const l = [
      [m + 1.4, w + away * 0.07, h + 0.98],
      [2.6 * -away, 0, 0],
    ];
    if (away > 0) l[0][0] += 2.6;
    const q = (((c % 4) + 4) % 4) / 4;
    B.picture(F, l[0], l[1], [0, 0, 0.16], [q * 0.5, UV.strip[1], (q + 0.25) * 0.5, UV.strip[3]], 0.35);
  }
  return info;
}
// picture hung across or along: both faces, with a frame. dir 'u' = it runs along the line
function board(B, F, u, v, h, w, t, dir, uvA, uvB = uvA, li = 0.6, thick = 0.09) {
  const a = dir === 'u' ? [w, 0] : [0, w],
    n = dir === 'u' ? [0, 1] : [1, 0],
    q = thick + 0.004;
  B.ink(K.steel, 0x2b3134, 0.5);
  dir === 'u'
    ? B.box(F, u - w / 2, u + w / 2, v - thick, v + thick, h, h + t)
    : B.box(F, u - thick, u + thick, v - w / 2, v + w / 2, h, h + t);
  // seen from +n the eye's right hand is -a along u, +a along v
  const s = dir === 'u' ? -1 : 1;
  if (uvA)
    B.picture(F, [u + n[0] * q - (s * a[0]) / 2, v + n[1] * q - (s * a[1]) / 2, h], [s * a[0], s * a[1], 0], [0, 0, t], uvA, li);
  if (uvB)
    B.picture(
      F,
      [u - n[0] * q + (s * a[0]) / 2, v - n[1] * q + (s * a[1]) / 2, h],
      [-s * a[0], -s * a[1], 0],
      [0, 0, t],
      uvB,
      li,
    );
}
const hanger = (B, F, u, v, h0, h1) => B.ink(K.steel, 0x9aa0a2, 0.5).box(F, u - 0.02, u + 0.02, v - 0.02, v + 0.02, h0, h1, 'hH');
function bench(B, F, u, v, h) {
  B.ink(K.steel, 0xa7adaf, 0.7).box(F, u - 1.1, u + 1.1, v - 0.22, v + 0.22, h + 0.42, h + 0.48);
  B.box(F, u - 0.9, u - 0.84, v - 0.18, v + 0.18, h, h + 0.42, 'hH').box(
    F,
    u + 0.84,
    u + 0.9,
    v - 0.18,
    v + 0.18,
    h,
    h + 0.42,
    'hH',
  );
}
function machine(B, F, u, v, h, w, d, t, face, uv, color, li = 0.6) {
  B.ink(K.steel, color, 0.7).box(F, u - w / 2, u + w / 2, v - d / 2, v + d / 2, h, h + t, 'h');
  B.picture(
    F,
    [u + (face * -w) / 2 + 0.02 * face, v + face * (d / 2 + 0.004), h + 0.03],
    [face * (w - 0.04), 0, 0].map((x) => x),
    [0, 0, t - 0.06],
    face > 0 ? [uv[2], uv[1], uv[0], uv[3]] : uv,
    li,
  );
}

// a shop c wide open to +v: picture of shelves at the back, counter with a glass case, lit sign, awning lamps
function kiosk(B, F, c, f, h, no) {
  const w = 1.98,
    d = 2.15;
  B.ink(K.panel, [0xe7dfcf, 0xd9e4df, 0xe8d9d2, 0xdad9e6][no & 3], 0.8);
  for (const o of [-1, 1]) B.box(F, c + o * w - 0.06, c + o * w + 0.06, f - d, f, h, h + 2.75, 'hH');
  B.box(F, c - w, c + w, f - d, f, h + 2.6, h + 2.75);
  B.picture(F, [c + w - 0.06, f - d + 0.1, h + 0.85], [-(w - 0.06) * 2, 0, 0], [0, 0, 1.75], UV.shop(no), 0.95);
  // its back is seen from the street through the glass front: a lit picture there too
  B.ink(K.panel, 0x8f8a80, 0.5).box(F, c - w, c + w, f - d, f - d + 0.09, h, h + 2.6, 'hH');
  B.picture(F, [c - 1.85, f - d - 0.006, h + 0.95], [3.7, 0, 0], [0, 0, 1.5], UV.wide(no * 3 + 2), 0.5);
  for (const o of [-1, 1])
    B.picture(
      F,
      [c + o * (w + 0.066), f - (o > 0 ? 1.6 : 0.2), h + 0.25],
      [0, o * 1.4, 0],
      [0, 0, 2.05],
      UV.poster(no * 3 + o + 1),
      0.6,
    );
  // counter: printed front, stone top, case of goods on it
  B.ink(K.steel, 0xd8d3c6, 0.8).box(F, c - w + 0.06, c + w - 0.75, f - 0.55, f, h, h + 0.98, 'h');
  B.picture(F, [c + w - 0.78, f + 0.006, h + 0.06], [-(w * 2 - 0.87), 0, 0], [0, 0, 0.86], UV.counter(no), 0.5);
  B.ink(K.rubber, 0x2c2a28, 0.8).box(F, c - w + 0.02, c + w - 0.7, f - 0.6, f + 0.05, h + 0.98, h + 1.03);
  B.ink(K.lamp, 0xffe2b0, 0.12).box(F, c - w + 0.2, c + 0.5, f - 0.44, f - 0.08, h + 1.03, h + 1.06, 'h');
  for (let k = 0; k < 6; k++)
    B.ink(K.steel, [0xc98a3c, 0xe9c04b, 0x8c4a2a, 0xd9643c, 0xefe2c4, 0x6b9a45][(k * 5 + no) % 6], 0.95).box(F, c - w + 0.28 + k * 0.36, c - w + 0.54 + k * 0.36, f - 0.4, f - 0.14, h + 1.06, h + 1.13 + (k % 3) * 0.05, 'h'); // prettier-ignore
  B.ink(K.glass, 0xaebfc0, 0.8);
  ribbon(B, F, c - w + 0.16, f - 0.05, c + 0.55, f - 0.05, h + 1.03, h + 1.42);
  ribbon(B, F, c + 0.55, f - 0.05, c + 0.55, f - 0.47, h + 1.03, h + 1.42);
  B.ink(K.steel, 0xb9bcba, 0.8).box(F, c - w + 0.16, c + 0.55, f - 0.47, f - 0.05, h + 1.42, h + 1.45);
  B.ink(K.steel, 0x2a2e31, 0.8).box(F, c + 0.72, c + 1.0, f - 0.4, f - 0.2, h + 1.03, h + 1.36, 'h'); // till
  // sign across the top, lamps under it
  B.ink(K.steel, 0x24282b, 0.5).box(F, c - w - 0.06, c + w + 0.06, f - 0.12, f + 0.14, h + 2.2, h + 2.82);
  B.picture(F, [c + w + 0.02, f + 0.146, h + 2.23], [-(w + 0.02) * 2, 0, 0], [0, 0, 0.56], UV.sign(no), 0.95);
  B.ink(K.lamp, 0xfff0d2, 0.7);
  for (const o of [-1.1, 0, 1.1]) B.box(F, c + o - 0.09, c + o + 0.09, f - 1, f - 0.82, h + 2.57, h + 2.6, 'H');
}
// the staff's booth beside the gates
function booth(B, F, u, v, h, o) {
  B.ink(K.panel, WHITE, 0.6).box(F, u - 1.7, u + 1.7, v - 1.1, v + 1.1, h, h + 1.02, 'h');
  B.ink(K.steel, 0x1f6fae, 0.6).box(F, u - 1.72, u + 1.72, v - 1.12, v + 1.12, h + 1.02, h + 1.1);
  B.ink(K.glass, 0x9fb7ba, 0.8);
  for (const q of [-1, 1]) {
    ribbon(B, F, u - 1.7, v + q * 1.1, u + 1.7, v + q * 1.1, h + 1.1, h + 2.35);
    ribbon(B, F, u + q * 1.7, v - 1.1, u + q * 1.7, v + 1.1, h + 1.1, h + 2.35);
    for (const p of [-1, 1])
      B.ink(K.steel, 0x5d6568, 0.6).box(
        F,
        u + q * 1.7 - 0.05,
        u + q * 1.7 + 0.05,
        v + p * 1.1 - 0.05,
        v + p * 1.1 + 0.05,
        h + 1.1,
        h + 2.35,
        'hH',
      );
    B.ink(K.glass, 0x9fb7ba, 0.8);
  }
  B.ink(K.panel, 0xd9dcda, 0.7).box(F, u - 1.85, u + 1.85, v - 1.25, v + 1.25, h + 2.35, h + 2.6);
  B.ink(K.lamp, 0xfff2d8, 0.5).box(F, u - 1.2, u + 1.2, v - 0.1, v + 0.1, h + 2.31, h + 2.35, 'H');
  B.ink(K.steel, 0x23272a, 0.7)
    .box(F, u - 0.9, u - 0.3, v - 0.2, v - 0.1, h + 1.1, h + 1.5)
    .box(F, u + 0.3, u + 0.9, v - 0.2, v - 0.1, h + 1.1, h + 1.5);
}

// roof carried over a curve: z(v) between v0 and v1, light = strips [a, b] of milky sheet
function vault(B, F, u0, u1, v0, v1, z, strips, li, edgeAt, n = 14) {
  const V = [...new Set([...Array(n + 1).keys()].map((i) => v0 + ((v1 - v0) * i) / n).concat(strips.flat()))]
      .filter((v) => v >= Math.min(v0, v1) && v <= Math.max(v0, v1))
      .sort((a, b) => a - b),
    path = [u0, u1].map((u) => ({ s: u, F: (a, b, c) => F(u + a, b, c) })),
    E = [],
    U = [];
  let len = 0;
  for (let i = 0; i + 1 < V.length; i++) {
    const m = (V[i] + V[i + 1]) / 2,
      sky = strips.some(([a, b]) => m > a && m < b),
      l = Math.hypot(V[i + 1] - V[i], z(V[i + 1]) - z(V[i]));
    E.push([i, i + 1, sky ? K.skylight : K.roof, sky ? 0xdfe9e8 : ROOF, 0, len]);
    U.push([i + 1, i, sky ? K.skylight : K.ceiling, sky ? 0xdfe9e8 : WHITE, sky ? 0.4 : li, edgeAt(V[i + 1]), 0, edgeAt(V[i])]);
    len += l;
  }
  B.big.sweep(path, () => V.map((v) => [v, z(v) + 0.09]), E);
  B.big.sweep(path, () => V.map((v) => [v, z(v)]), U);
  // eaves: gutters; and a bright line of trim at the open ends
  B.big.ink(K.steel, 0x7f8788, 0.2);
  for (const v of [V[0], V.at(-1)]) B.big.box(F, u0, u1, v - 0.12, v + 0.12, z(v) - 0.1, z(v) + 0.2);
  for (const u of [u0, u1])
    for (let i = 0; i + 1 < V.length; i++)
      B.big.face(F, [
        [u, V[i], z(V[i]) - 0.14],
        [u, V[i + 1], z(V[i + 1]) - 0.14],
        [u, V[i + 1], z(V[i + 1]) + 0.13],
        [u, V[i], z(V[i]) + 0.13],
      ]);
  return V;
}
// a curved rib under the roof, as short straight bars
function rib(B, F, u, V, z, d = 0.22, w = 0.07) {
  B.ink(K.steel, WHITE, 0.6);
  for (let i = 0; i + 1 < V.length; i++) {
    const a = [u, V[i]],
      b = [u, V[i + 1]];
    for (const o of [-w, w])
      B.face(F, [
        [a[0] + o, a[1], z(a[1]) - d],
        [b[0] + o, b[1], z(b[1]) - d],
        [b[0] + o, b[1], z(b[1])],
        [a[0] + o, a[1], z(a[1])],
      ]);
    B.face(F, [
      [u - w, a[1], z(a[1]) - d],
      [u + w, a[1], z(a[1]) - d],
      [u + w, b[1], z(b[1]) - d],
      [u - w, b[1], z(b[1]) - d],
    ]);
  }
}
// ---- passengers ----
const dice = (seed) => () => (seed = (seed * 16807) % 2147483647) / 2147483647;
const WAIT = 300, // everyone takes every second train
  RIDE = 0.5;
// Passengers of one platform edge. at(door, row) = place in the queue as v; ways(r) = { up: rows of a route from the street to the platform's
// lane, down: the same back, lane: v of the lane, top: u where it arrives }
function passengers(S, { v, h, away, since }, n, doorsAt, rows, ways, seed) {
  const r = dice(seed),
    late = () => since(2),
    early = () => (since(2) + HEAD) % WAIT,
    taken = new Set();
  for (let i = 0; i < n; i++) {
    const clock = i & 1 ? late : early,
      door = doorsAt[Math.floor(r() * doorsAt.length)],
      s = r() < 0.5 ? -1 : 1,
      opt = { T: WAIT, clock, seed: r(), li: 0.85, phone: r() < 0.45 ? 1 : 0 },
      way = ways(r, door);
    if (i % 3 < 2) {
      // to the train
      let row = 0;
      while (taken.has([door, s, row, i & 1] + '')) row++;
      if (row >= rows) continue;
      taken.add([door, s, row, i & 1] + '');
      const q = v + away * (1.12 + row * 0.66 + r() * 0.12),
        u = door + s * (0.92 + r() * 0.3),
        go = route(S.F, S.ang, 0, [...way.up, [u + (way.up.at(-1)[0] > u ? 0.6 : -0.6), way.lane, h], [u, q, h]]),
        walk = span(go),
        t0 = 13 + r() * (WAIT - 22 - walk),
        T0 = WAIT + 5.2 + row * 0.9 + r() * 0.5;
      if (t0 < 12) continue;
      const K = route(S.F, S.ang, t0, [
        ...way.up,
        [u + (way.up.at(-1)[0] > u ? 0.6 : -0.6), way.lane, h],
        [u, q, h, T0 - t0 - walk, (-away * Math.PI) / 2 + r() * 0.5 - 0.25],
        [door + s * 0.35, v + away * 0.5, h, 0, 0, 1.1],
        [door + s * 0.3, v - away * 1.1, h, 0, 0, 1.1],
        [door + s * 1.2, v - away * 1.7, h, 0, 0, 1.1],
      ]);
      add(S, K, opt);
    } else {
      // off the train and home
      const u = door + s * 0.3,
        end = way.down[0][0];
      add(
        S,
        route(S.F, S.ang, 2.4 + r() * 2.6, [
          [u, v - away * 1.2, h],
          [u, v + away * 0.6, h, 0, 0, 1.1],
          [u + Math.sign(end - u) * 1.4, way.lane + away * (r() * 0.7 - 0.1), h],
          ...way.down,
        ]),
        opt,
      );
    }
  }
}
// a route walked the other way; speed and ride belong to the way *to* a row, which is then the next one
const back = (rows) =>
  [...rows].reverse().map((q, i, Q) => {
    const p = Q[i - 1];
    return p ? [q[0], q[1], q[2], 0, 0, p[5] ?? 1.3, p[6] ?? 0] : q.slice(0, 3);
  });
// in from the city as far as just behind the gates, at the end of the hall that `end` names: over the skywalk where there is one, else from the pavement
function entry(S, site, end, gate, half, wide, r, up) {
  const lane = -4.8 + 1.2 * Math.floor(r() * 9),
    last = [
      [end * (gate + 2.6), lane, FLOOR],
      [end * (gate - 2.2), lane, FLOOR],
    ],
    ways = S.street ? [] : site.stairs.filter((q) => q[0] * end > 0);
  if (!ways.length) return [[end * (half - 0.6), (r() - 0.5) * 4.4, FLOOR], ...last];
  const [u, side, dir] = ways[Math.floor(r() * ways.length)],
    v0 = side > 0 ? site.kerb[1] + 0.5 : site.kerb[0] - 2.9,
    rolls = u > 0 === side > 0,
    on = up && rolls && r() < 0.8,
    v = on ? v0 + 1.8 : v0 + (rolls ? 0.6 : 0.7 + r()),
    run = flightRun(FLOOR, 0.15);
  return [
    [u + dir * (run + 3), v + side * (r() - 0.5) * 2, 0.15],
    [u + dir * run, v, 0.15],
    [u, v, FLOOR, 0, 0, on ? RIDE : 0.62, on ? 1 : 0],
    [u - dir * 1.5, v, FLOOR],
    [u - dir * 1.5, side * (wide - 1.2), FLOOR],
    ...last,
  ];
}
// people who stay: rows of [u, v, h, heading, sit]
const stay = (S, list, seed, li = 0.8) => {
  const r = dice(seed);
  for (const [u, v, h, a, sit = 0] of list)
    add(S, route(S.F, S.ang, 0, [[u, v, h, 60, a]]), { li, seed: r(), sit, phone: r() < 0.5 ? 1 : 0 });
};
// and people who walk to and fro between two places
function pace(S, a, b, seed, li = 0.8) {
  const r = dice(seed),
    K = route(S.F, S.ang, 0, [[...a, 3 + r() * 9, r() * 6], [...b, 3 + r() * 14, r() * 6], a]);
  add(S, K, { off: r() * span(K), li, seed: r(), phone: r() < 0.5 ? 1 : 0 });
}

// the hall over the road
function hall(S, B, half, wide, mid, site, beams) {
  const { F } = S,
    { big, fine } = B,
    H = FLOOR,
    top = 10.95,
    seen = (v) => wide - Math.abs(v);
  plate(
    big,
    F,
    -half,
    half,
    -wide,
    wide,
    H - 0.75,
    H,
    [K.floor, TILE, 0.75, seen],
    [K.ceiling, 0xc9c7bf, 0.35, (v) => (v < 0 ? v + wide : wide - v) - 1.5],
    [K.panel, CREAM, 0.05],
  );
  // two halves meet at the middle, so that the lamps under the hall run along both sides
  plate(big, F, -half, half, -wide, 0, top, top + 0.3, null, [K.ceiling, WHITE, 0.95, (v) => v + wide], null);
  plate(big, F, -half, half, 0, wide, top, top + 0.3, [K.panel, 0x8f938f, 0], [K.ceiling, WHITE, 0.95, (v) => wide - v], null);
  plate(big, F, -half, half, -wide, 0, top, top + 0.3, [K.panel, 0x8f938f, 0], null, null);
  for (const o of [-1, 1]) {
    const v = o * wide,
      // where stairs and lifts arrive the front stands open
      gaps = [
        ...(S.street
          ? []
          : site.stairs
              .filter((q) => q[1] === o)
              .map(([u, , d]) => [Math.min(u, u - d * 3) + 0.1, Math.max(u, u - d * 3) - 0.1])),
        ...site.lifts.filter((q) => q[1] === o).map(([u]) => [u - 0.9, u + 0.9]),
      ].sort((p, q) => p[0] - q[0]),
      runs = [];
    let at = -half;
    for (const [p, q] of gaps) {
      runs.push([at, p]);
      at = q;
    }
    runs.push([at, half]);
    big.ink(K.panel, WHITE, 0.12, S.id.length * 9).box(F, -half, half, v - 0.12, v + 0.12, H - 0.95, H - 0.02);
    big.ink(K.louvre, 0xcfd3d1, 0.4).box(F, -half, half, v - 0.08, v + 0.08, H + 3.1, top + 0.35);
    // front: a low wall in the colour of the line, glass above it, louvres under the ceiling
    for (const [p, q] of runs) {
      big.ink(K.panel, WHITE, 0.12, S.id.length * 9).box(F, p, q, v - 0.12, v + 0.12, H - 0.02, H + 0.62, 'h');
      big.ink(K.steel, site.accent, 0.08).box(F, p - 0.02, q + 0.02, v - 0.15, v + 0.15, H + 0.62, H + 0.86);
      ribbon(big.ink(K.glass, 0x9fb7ba, 0.5), F, p, v, q, v, H + 0.86, H + 3.1);
      big.ink(K.steel, 0x6f7779, 0.3);
      const n = Math.max(1, Math.round((q - p) / 3));
      for (let i = 0; i <= n; i++) {
        const u = p + ((q - p) * i) / n;
        big.box(F, u - 0.05, u + 0.05, v - 0.09, v + 0.09, H + 0.86, H + 3.1, 'hH');
      }
      big.box(F, p, q, v - 0.09, v + 0.09, H + 1.95, H + 2.03, 'uU');
    }
    for (const [p, q] of gaps)
      for (const u of [p, q]) big.ink(K.steel, 0xd3d7d7, 0.5).box(F, u - 0.12, u + 0.12, v - 0.2, v + 0.2, H, H + 3.1, 'h');
    // name in plain lettering, and advert panels along the front
    for (const u of S.two ? [-60, 0, 60] : [-24, 24])
      board(
        big,
        F,
        u,
        v + o * 0.2,
        H + 3.02,
        8.4,
        1.26,
        'u',
        o > 0 ? UV.fascia(S.id) : null,
        o < 0 ? UV.fascia(S.id) : null,
        0.75,
      );
    for (let i = 0, u = -half + 10; u < half - 6; u += 12, i++)
      if (Math.abs(Math.abs(u) - (S.two ? 60 : 24)) > 7 || i % 2) {
        const uv = UV.wide((i * 3 + (o > 0 ? 1 : 4) + S.id.length) % 8);
        board(big, F, u, v + o * 0.16, H - 0.86, 2.9, 1.42, 'u', o > 0 ? uv : null, o < 0 ? uv : null, 0.55);
      }
  }
  for (const o of [-1, 1]) {
    const u = o * half;
    big.ink(K.louvre, 0xcfd3d1, 0.4).box(F, u - 0.08, u + 0.08, -wide, wide, H + 3.1, top + 0.35);
    railing(fine, F, u, -wide, u, S.street ? -3.1 : wide, H, 0.6, true);
    if (S.street) railing(fine, F, u, 3.1, u, wide, H, 0.6, true);
    board(fine, F, u + o * 0.12, 0, H + 2.55, 4.6, 0.52, 'v', o > 0 ? UV.name(S.id) : null, o < 0 ? UV.name(S.id) : null, 0.7);
  }
  // beams that carry the hall
  big.ink(K.pier, CONCRETE, 0.25, 7);
  for (const u of beams) {
    big.prism(
      F,
      [
        [-wide + 0.4, H - 0.76],
        [wide - 0.4, H - 0.76],
        [wide - 0.4, H - 1.25],
        [mid + 1.6, H - 2.05],
        [mid - 1.6, H - 2.05],
        [-wide + 0.4, H - 1.25],
      ].map(([v, h]) => [v, h]),
      u - 0.8,
      u + 0.8,
    );
  }
  // ducts, condensers and a walkway on the hall's roof
  for (const o of [-1, 1]) {
    const v = o * (wide - 2.4);
    fine.ink(K.panel, 0xa9adab, 0).box(F, -half + 3, half - 3, v - 0.3, v + 0.3, top + 0.42, top + 0.95);
    fine.ink(K.steel, 0x8b9294, 0);
    for (let u = -half + 4; u < half - 3; u += 4) fine.box(F, u - 0.05, u + 0.05, v - 0.36, v + 0.36, top + 0.3, top + 0.99);
    for (let u = -half + 8, i = 0; u < half - 6; u += 9, i++) {
      const c = v - o * 1.5;
      fine.ink(K.louvre, 0xc4c7c3, 0).box(F, u - 0.55, u + 0.55, c - 0.42, c + 0.42, top + 0.42, top + 1.5, 'h');
      if (i & 1) fine.box(F, u + 0.75, u + 1.85, c - 0.42, c + 0.42, top + 0.42, top + 1.5, 'h');
      fine.ink(K.steel, 0x9a8f80, 0).box(F, u - 0.03, u + 0.03, Math.min(c, v), Math.max(c, v), top + 0.6, top + 0.66);
    }
    railing(fine, F, -half, o * (wide - 0.25), half, o * (wide - 0.25), top + 0.3, 0);
  }
  // the gate lines near both ends; between them, where one has paid, shops along one side and seats and machines along the other
  const gate = S.two ? 77 : 40;
  for (const o of [-1, 1]) {
    const u = o * gate;
    for (let v = -5.4; v <= 5.41; v += 1.2) {
      const on = Math.round(v * 5) & 2;
      fine.ink(K.steel, 0xc3c9cb, 0.8).box(F, u - 0.78, u + 0.78, v - 0.11, v + 0.11, H, H + 0.98, 'h');
      fine.ink(K.rubber, 0x1b1f22, 0.8).box(F, u - 0.8, u + 0.8, v - 0.13, v + 0.13, H + 0.98, H + 1.03, 'h');
      for (const q of [-1, 1]) {
        fine.ink(K.lamp, on === (q > 0 ? 2 : 0) ? 0x38ff8a : 0xff3a24, 0.35);
        fine.box(F, u + q * 0.79 - 0.012, u + q * 0.79 + 0.012, v - 0.045, v + 0.045, H + 0.7, H + 0.79);
        fine
          .ink(K.lamp, 0x66ccff, 0.25)
          .box(F, u + q * 0.56 - 0.08, u + q * 0.56 + 0.08, v - 0.07, v + 0.07, H + 1.03, H + 1.045, 'h');
      }
      if (v < 5) for (const [p, q] of [[0.11, 0.44], [0.76, 1.09]]) ribbon(fine.ink(K.glass, 0xd06a50, 0.7), F, u, v + p, u, v + q, H + 0.3, H + 1.25); // prettier-ignore
    }
    // glass from the last gate to the wall, the staff's window beside it
    for (const q of [-1, 1]) {
      ribbon(fine.ink(K.glass, 0x9fb7ba, 0.7), F, u, q * 5.55, u, q * (wide - 0.15), H + 0.1, H + 1.5);
      fine
        .ink(K.steel, 0xb9bcba, 0.7)
        .box(F, u - 0.03, u + 0.03, Math.min(q * 5.5, q * (wide - 0.1)), Math.max(q * 5.5, q * (wide - 0.1)), H + 1.5, H + 1.56);
    }
    board(fine, F, u, 0, H + 2.7, 11, 0.62, 'v', UV.way(o > 0 ? 0 : 5), UV.way(o > 0 ? 5 : 0), 0.6);
    for (const v of [-5.2, 5.2]) hanger(fine, F, u, v, H + 3.3, top);
    const out = u + o * 3.4;
    booth(fine, F, out, 4.4, H, o);
    for (let i = 0; i < 4; i++) machine(fine, F, out - 1.5 + i * 1.15, -5.2, H, 1.05, 0.7, 1.95, 1, UV.tickets, 0xdfe3e4);
    fine.ink(K.panel, 0x2c6e9b, 0.6).box(F, out - 2.1, out + 2.55, -5.6, -5.5, H, H + 2.5, 'h');
    board(fine, F, out + 0.2, -5.36, H + 2.02, 4.4, 0.42, 'u', UV.way(5), UV.way(5), 0.7, 0.06);
  }
  // shops, back to the front wall
  const f = -wide + 2.6,
    n = S.two ? 14 : 4;
  for (const o of [-1, 1])
    for (let i = 0; i < n; i++) {
      const c = o * ((S.two ? 5 : 3) + i * 4.3);
      if (Math.abs(c) > gate - 6 || site.lifts.some(([u, s]) => s < 0 && Math.abs(u - c) < 3.2)) continue;
      kiosk(fine, F, c, f, H, (i * 3 + (o > 0 ? 1 : 0) + S.id.length) % 8);
      stay(S, [[c - 0.6 + ((i * 7) % 5) * 0.3, f - 0.95, H, Math.PI / 2]], 311 + i * 13 + o, 0.9);
      if ((i + o) % 3) stay(S, [[c + 0.3, f + 0.75, H, -Math.PI / 2]], 511 + i * 17 + o);
    }
  for (const o of [-1, 1])
    for (let i = 0, u = 4; u < gate - 4; u += 5.2, i++) {
      const v = wide - 0.6,
        c = o * u;
      if (!S.two && u > 18) break; // moving stairways come down there
      if (site.lifts.some(([l, s]) => s > 0 && Math.abs(l - c) < 2.6)) continue;
      if (i % 3 === 0)
        machine(fine, F, c, v, H, 1.15, 0.8, 1.9, -1, UV.vending, [0xb02525, 0x1f6fae, 0x2b7a4b][(i / 3) % 3], 0.9);
      else if (i % 3 === 1) {
        bench(fine, F, c, v, H);
        if (i % 2) stay(S, [[c - 0.4, v, H, -Math.PI / 2, 1]], 711 + i * 7 + o);
      } else {
        // a palm in a pot
        fine.ink(K.pier, 0x6d6f6c, 0.8).box(F, c - 0.3, c + 0.3, v - 0.3, v + 0.3, H, H + 0.55, 'h');
        fine.ink(K.step, 0x3f6b32, 0.7);
        for (let k = 0; k < 11; k++) {
          const a = k * 2.4,
            l = 0.45 + (k % 3) * 0.16,
            t = H + 1.05 + (k % 4) * 0.22,
            [x, y] = [Math.cos(a), Math.sin(a)];
          fine.face(F, [[c, v, H + 0.5], [c + x * l * 0.6 - y * 0.09, v + y * l * 0.6 + x * 0.09, t], [c + x * l, v + y * l, t - 0.12], [c + x * l * 0.6 + y * 0.09, v + y * l * 0.6 - x * 0.09, t]], [[0, 1], [0, 1], [0, 1], [0, 1]]); // prettier-ignore
        }
      }
    }
  const r = dice(71 + S.id.length);
  for (let i = 0; i < (S.two ? 34 : 14); i++) {
    const u = (r() * 2 - 1) * (gate - 4),
      a = [u, (r() < 0.5 ? -1 : 1) * (3.9 + r() * 1.6), H];
    r() < 0.4
      ? stay(S, [[a[0], a[1], H, r() * 6.28]], 7 + i * 31)
      : pace(
          S,
          a,
          [Math.max(-gate + 3, Math.min(gate - 3, u + (r() < 0.5 ? -1 : 1) * (12 + r() * 26))), a[1] + r() - 0.5, H],
          99 + i * 17,
        );
  }
}
// a glazed lift from the pavement past the hall to the platforms, at u, between v0 and v0 + 1.9
function lift(S, B, u, v0, wall, top) {
  const { F } = S,
    { big, fine } = B,
    v1 = v0 + 1.9;
  big.ink(K.steel, 0xd3d7d7, 0.3);
  for (const a of [-1, 1]) for (const v of [v0, v1]) big.box(F, u + a - 0.09, u + a + 0.09, v - 0.09, v + 0.09, -0.1, top, 'h');
  for (let h = 2.7; h < top; h += 2.95) {
    fine.ink(K.steel, 0xd3d7d7, 0.3);
    for (const v of [v0, v1]) fine.box(F, u - 1, u + 1, v - 0.05, v + 0.05, h, h + 0.12, 'uU');
    for (const a of [-1, 1]) fine.box(F, u + a - 0.05, u + a + 0.05, v0, v1, h, h + 0.12, 'vV');
  }
  big.ink(K.glass, 0x9fb7ba, 0.05);
  for (const v of [v0, v1]) ribbon(big, F, u - 1, v, u + 1, v, 0.2, top);
  for (const a of [-1, 1]) ribbon(big, F, u + a, v0, u + a, v1, 0.2, top);
  big.ink(K.panel, WHITE, 0.2).box(F, u - 1.25, u + 1.25, v0 - 0.25, v1 + 0.25, top, top + 0.35);
  // the cabin calls at street, hall and platform in turn, 11 s a floor and 14 s with its doors open
  const calls = [0.15, ...S.levels],
    tour = [...calls, ...calls.slice(1, -1).reverse()],
    h = calls[0];
  fine.part = slot(F, () => {
    const t = time() / 25 + Math.abs(u) * 0.37,
      i = Math.floor(t),
      q = Math.min(1, ((t - i) * 25) / 11);
    return [0, 0, tour[i % tour.length] + (tour[(i + 1) % tour.length] - tour[i % tour.length]) * q * q * (3 - 2 * q) - h];
  });
  fine.ink(K.panel, 0xd9dcda, 0.9).box(F, u - 0.85, u + 0.85, v0 + 0.15, v1 - 0.15, h, h + 0.2);
  fine.box(F, u - 0.85, u + 0.85, v0 + 0.15, v1 - 0.15, h + 2.3, h + 2.5);
  fine.ink(K.lamp, 0xfff2d8, 0.6).box(F, u - 0.5, u + 0.5, v0 + 0.5, v1 - 0.5, h + 2.26, h + 2.3, 'H');
  fine.part = 0;
  fine.ink(K.rubber, 0x1c1f21).tube(F, [u, v1 - 0.1, 0.2], [u, v1 - 0.1, top], 0.03, 4);
  const m = Math.abs(v0) < Math.abs(v1) ? v0 : v1;
  for (const y of S.levels)
    plate(
      big,
      F,
      u - 1,
      u + 1,
      Math.min(m, wall),
      Math.max(m, wall),
      y - 0.3,
      y,
      [K.floor, TILE, 0.6],
      [K.panel, PALE, 0.2],
      [K.panel, WHITE, 0.2],
    );
}
// stairs from the hall down to the pavement, under a thin roof
function toStreet(S, B, wide, site) {
  const { F } = S,
    { big, fine } = B;
  for (const [u, side, dir] of site.stairs) {
    const k = site.kerb[side > 0 ? 1 : 0],
      a = Math.min(Math.abs(wide) * side, k + side * 2.9),
      b = Math.max(Math.abs(wide) * side, k + side * 2.9);
    const v0 = side > 0 ? k + 0.5 : k - 2.9,
      v1 = v0 + 2.4;
    plate(
      big,
      F,
      Math.min(u, u - dir * 3),
      Math.max(u, u - dir * 3),
      a,
      b,
      FLOOR - 0.4,
      FLOOR,
      [K.floor, TILE, 0.5],
      [K.panel, PALE, 0.15],
      [K.panel, WHITE, 0.1],
    );
    railing(fine, F, u - dir * 3, a, u - dir * 3, b, FLOOR);
    const run = flight(fine, F, u, dir, v0, v1, FLOOR, 0.15, 0.35, u > 0 === side > 0),
      z = (d) => 2.75 - (Math.max(d, 0) * (FLOOR - 0.15)) / run;
    // roof on posts: level over the landing, then sloping with the stairs
    const R = (d, v, h) => F(u + dir * d, v, FLOOR + z(d) + h);
    for (const [c, d] of [
      [-3.2, 0],
      [0, run],
    ])
      for (const [kind, color, li, h] of [
        [K.roof, ROOF, 0, 0.12],
        [K.ceiling, WHITE, 0.6, 0],
      ])
        big.ink(kind, color, li).quad(R(c, v0 - 0.3, h), R(d, v0 - 0.3, h), R(d, v1 + 0.3, h), R(c, v1 + 0.3, h), [
          [c, 3.6],
          [d, 3.6],
          [d, 0.6],
          [c, 0.6],
        ]);
    big.ink(K.steel, site.accent, 0.15);
    for (const v of [v0 - 0.3, v1 + 0.3])
      for (const [c, d] of [
        [-3.2, 0],
        [0, run],
      ])
        big.quad(R(c, v, -0.06), R(d, v, -0.06), R(d, v, 0.2), R(c, v, 0.2));
    fine.ink(K.steel, STEEL, 0.3);
    for (let d = -2.8; d < run; d += 3.4)
      for (const v of [v0 - 0.15, v1 + 0.15])
        fine.tube(
          F,
          [u + dir * d, v, Math.max(0, d < 0 ? FLOOR : FLOOR - (d * FLOOR) / run)],
          [u + dir * d, v, FLOOR + z(d)],
          0.05,
          5,
        );
    board(fine, F, u + dir * (run + 0.6), (v0 + v1) / 2, 2.5, 2.3, 0.44, 'v', UV.name(S.id), UV.name(S.id), 0.6);
    fine.ink(K.steel, STEEL, 0.3).tube(F, [u + dir * (run + 0.6), v0 - 0.1, 0], [u + dir * (run + 0.6), v0 - 0.1, 2.95], 0.06, 6);
  }
}

function side(S, B, site) {
  const { F, rail: R, gauge } = S,
    { big, fine } = B,
    P = R + STEP_UP,
    e = gauge + GAP,
    out = 11.2,
    half = S.half,
    wide = 10.4;
  // piers: the long arm under the tracks also carries the platforms
  for (const u of footings(S)) {
    const G = (a, b, c) => F(u + a, b, c),
      top = R - DEEP - 0.34;
    big.ink(K.pier, CONCRETE, 0.2, u & 255);
    big.prism(
      G,
      [
        [-out + 0.4, top],
        [out - 0.4, top],
        [out - 0.4, top - 0.8],
        [site.mid + 2, top - 1.8],
        [site.mid - 2, top - 1.8],
        [-out + 0.4, top - 0.8],
      ],
      -1.05,
      1.05,
    );
    shaft(big, G, site.mid, -0.3, top - 1.75, 0.95, 1.1, 0.6);
    big.ink(K.pier, PALE, 0.2).box(G, -1.4, 1.4, site.mid - 1.5, site.mid + 1.5, -0.2, 0.4, 'h');
    big.ink(K.pier, PALE, 0.2);
    for (const o of [-1, 1])
      for (const v of [e + 0.5, out - 1]) big.box(G, -0.4, 0.4, o * v - 0.3, o * v + 0.3, top - 0.02, P - 0.95);
    for (const o of [-1, 1])
      for (const q of [-0.62, 0.62]) fine.box(G, -0.4, 0.4, o * gauge + q - 0.36, o * gauge + q + 0.36, top, R - DEEP, 'hH');
  }
  hall(S, B, 48, wide, site.mid, site, [-50, -25, 0, 25, 50]);
  if (!(site.street && S.street)) toStreet(S, B, wide, site);
  S.levels = [FLOOR, P];
  for (const [u, s] of site.lifts)
    lift(S, B, u, s > 0 ? Math.max(site.kerb[1] + 0.35, 11.5) : Math.min(site.kerb[0] - 0.35, -11.5) - 1.9, s * 10.4, P + 3.1);
  const run = flightRun(P, FLOOR),
    w0 = 6.5,
    w1 = 9.4,
    z = (v) => P + 5.9 - 0.036 * (Math.abs(v) - 4.2) ** 2;
  for (const o of [-1, 1]) {
    const q = (a, b) => (o > 0 ? [a, b] : [-b, -a]),
      wells = [
        [-20 - run, -20],
        [20, 20 + run],
      ],
      t = (v) => Math.abs(v) - e;
    const [v0, v1] = q(e, out),
      [a0, a1] = q(w0, w1);
    pierced(
      big,
      F,
      -half,
      half,
      v0,
      v1,
      a0,
      a1,
      wells,
      P - 0.45,
      P,
      [K.tile, TILE, 0.85, t],
      [K.panel, PALE, 0.12],
      [K.panel, PALE, 0.3],
    );
    // edge beams under the platform
    big.ink(K.pier, CONCRETE, 0.15, 90);
    for (const v of [e + 0.5, out - 1]) big.box(F, -half, half, o * v - 0.22, o * v + 0.22, P - 0.98, P - 0.44, 'H');
    // back wall: low, with a coloured band outside and lit panels inside
    const b = o * out;
    big.ink(K.panel, WHITE, 0.25, 31).box(F, -half, half, b - 0.08, b + 0.08, P - 0.55, P + 1.15);
    big.ink(K.steel, site.accent, 0.08).box(F, -half - 0.02, half + 0.02, b - 0.12, b + 0.12, P - 0.5, P - 0.2);
    big.ink(K.steel, 0xa9afb0, 0.4).box(F, -half, half, b - 0.05, b + 0.05, P + 1.15, P + 1.24);
    for (let i = 0, u = -half + 13; u < half - 8; u += 24.8, i++) {
      const uv = i % 3 === 1 ? UV.fascia(S.id) : UV.wide((i * 3 + (o > 0 ? 1 : 6)) % 8),
        w = i % 3 === 1 ? 8.8 : 2.9;
      for (const q of i % 3 === 1 ? [0] : [-3.1, 0, 3.1])
        board(
          big,
          F,
          u + q,
          b + o * 0.13,
          P - 0.22,
          w,
          i % 3 === 1 ? 1.32 : 1.4,
          'u',
          o > 0 ? uv : null,
          o < 0 ? uv : null,
          0.7,
          0.05,
        );
    }
    for (const [a, d] of wells) {
      const go = a > 0 ? 1 : -1; // both flights lead away from the middle
      flight(fine, F, go > 0 ? a : d, go, a0, a1, P, FLOOR, 0.7, true, go > 0);
      railing(fine, F, a, a0, d, a0, P, 0.8, true);
      railing(fine, F, a, a1, d, a1, P, 0.8, true);
      const c = go > 0 ? d : a;
      railing(fine, F, c, a0, c, a1, P, 0.8, true);
      board(fine, F, go > 0 ? a - 0.4 : d + 0.4, (a0 + a1) / 2, P + 2.7, 2.9, 0.42, 'v', UV.way(0), UV.way(0), 0.6);
    }
    const door = edge(S, fine, -half + 27, half - 27, o * e, o, P);
    railing(fine, F, -half + 0.5, o * (e + 0.12), -half + 27.6, o * (e + 0.12), P, 0.8);
    railing(fine, F, half - 27.6, o * (e + 0.12), half - 0.5, o * (e + 0.12), P, 0.8);
    railing(fine, F, -half, v0, -half, v1, P, 0.8);
    railing(fine, F, half, v0, half, v1, P, 0.8);
    // roof
    const V = vault(B, F, -half + 2, half - 2, ...q(2.3, 12.9), z, [q(6.6, 7.5)], 0.95, t);
    for (let u = -half + 6.25; u < half; u += 12.5) {
      rib(fine, F, u, V, z, 0.26, 0.08);
      rib(fine, F, u + 6.25 < half - 2 ? u + 6.25 : u, V, z, 0.16, 0.05);
      const c = o * 9.9;
      big.ink(K.steel, 0xe2e5e4, 0.6).tube(F, [u, c, P], [u, c, P + 3], 0.17, 8);
      big
        .tube(F, [u, c, P + 3], [u, o * 6.1, z(6.1) - 0.2], 0.1, 6, 0.08)
        .tube(F, [u, c, P + 3], [u, o * 12, z(12) - 0.1], 0.09, 6, 0.07);
      fine.ink(K.steel, 0xd9dcdb, 0.6).box(F, u - 0.07, u + 0.07, -2.4, 2.4, z(2.3) - 0.3, z(2.3) - 0.12);
    }
    // name plates and lit posters on the back wall, benches, signs overhead
    for (let i = 0, u = -half + 9; u < half - 5; u += 6, i++) {
      if (i % 3 === 1)
        board(
          fine,
          F,
          u,
          b - o * 0.14,
          P + 1.4,
          2.7,
          0.52,
          'u',
          o < 0 ? UV.name(S.id) : null,
          o > 0 ? UV.name(S.id) : null,
          0.7,
          0.05,
        );
      else if (i % 3 === 0) {
        const here = UV.wide((i * 5 + 3) % 8),
          street = UV.wide((i * 3 + (o > 0 ? 0 : 2)) % 8);
        board(big, F, u, b - o * 0.16, P + 0.3, 2.5, 1.26, 'u', o < 0 ? here : street, o > 0 ? here : street, 0.65, 0.05);
      } else bench(fine, F, u, b - o * 0.55, P);
    }
    const line = S.pair[o > 0 ? 0 : 1],
      sign = { A: 1, B: 2, C: 3, D: 4 }[line],
      due = { A: 0, B: 1, C: 2, D: 3 }[line];
    for (const u of [-52, -10, 10, 52]) {
      board(fine, F, u, o * 6.4, P + 2.95, 3.6, 0.36, 'v', UV.way(sign), UV.way(sign), 0.6, 0.06);
      hanger(fine, F, u, o * 5, P + 3.3, z(5));
      hanger(fine, F, u, o * 7.8, P + 3.3, z(7.8));
    }
    for (const u of [-31, 31]) {
      board(fine, F, u, o * 5.7, P + 2.75, 2.2, 0.56, 'v', UV.board(due), UV.board(due), 0.55, 0.12);
      hanger(fine, F, u, o * 5.7, P + 3.3, z(5.7));
    }
    fine.picture(F, [-o * -6.2, o * (e + 0.35), P + 2.5], [-o * 12.4, 0, 0], [0, 0, 0.72], UV.map, 0.5);
    fine
      .ink(K.steel, 0x2b3134, 0.4)
      .box(F, -6.3, 6.3, Math.min(o * (e + 0.24), o * (e + 0.34)), Math.max(o * (e + 0.24), o * (e + 0.34)), P + 2.45, P + 3.27);
    for (const u of [-6, 6]) hanger(fine, F, u, o * (e + 0.29), P + 3.2, z(e));
    for (const u of [-3, 58]) machine(fine, F, u, o * 10.6, P, 1.1, 0.75, 1.85, -o, UV.vending, 0xb02525, 0.8);
    // up by the moving stairway on the right, down by the one on the left; the brisk take the steps beside them
    const roll = a1 - 0.6,
      steps = (a0 + a1 - 1.25) / 2,
      lane = o * 5.9,
      ways = (r, u) => {
        const j = (r() - 0.5) * 0.5,
          leg = (up) => {
            // mostly the stairway at hand, and mostly the way out nearest to it
            const g = r() < 0.7 ? (up ? 1 : -1) : Math.sign(u + (r() - 0.5) * 30) || 1,
              end = r() < 0.75 ? g : -g,
              on = up === g > 0 && r() < 0.85,
              v = on ? roll : steps + j,
              rows = [
                ...entry(S, site, end, 40, 48, wide, r, up),
                ...(end === g ? [] : [[end * 30, o * 4.6 + j, FLOOR], [g * 34, o * 4.6 + j, FLOOR]]), // prettier-ignore
                [g * (20 + run + 1.1), v, FLOOR],
                [g * (20 + run), v, FLOOR],
                [g * 20, v, P, 0, 0, on ? RIDE : 0.62, on ? 1 : 0],
                [g * 18.6, v, P],
                [g * 17.6, lane + j * 0.6, P],
              ];
            return up ? rows : back(rows);
          };
        return { lane, up: leg(true), down: leg(false) };
      };
    passengers(S, door, 108, [...Array(16).keys()].map((i) => (i - 7.5) * DOOR), 3, ways, 900 + S.id.length * 13 + o); // prettier-ignore
    for (let i = 0, u = -half + 9; u < half - 5; u += 6, i++) if (i % 3 === 2 && i % 2) stay(S, [[u - 0.5, b - o * 0.55, P, (-o * Math.PI) / 2, 1]], 611 + i * 5 + o); // prettier-ignore
    pace(S, [-half + 6, o * 8, P], [-half + 24, o * 8.4, P], 41 + o);
    pace(S, [half - 26, o * 8.2, P], [half - 7, o * 7.6, P], 47 + o);
  }
}

function island(S, B, site) {
  const { F, gauge } = S,
    { big, fine } = B,
    R = [S.rail < 18 ? S.rail : S.rail - 6.6, S.rail < 18 ? S.rail + 6.6 : S.rail],
    P = R.map((r) => r + STEP_UP),
    e = gauge - GAP,
    half = 76,
    wide = 11.4,
    far = gauge + 2.13,
    zr = (v) => P[1] + 7.1 - 0.029 * v * v,
    zn = (v) => P[1] + 4.1 + 0.02 * v * v;
  for (const u of footings(S)) {
    const G = (a, b, c) => F(u + a, b, c);
    big.ink(K.pier, CONCRETE, 0.25, u & 255);
    shaft(big, G, site.mid, -0.3, FLOOR - 1.9, 1, 1.25, 0.8);
    big.ink(K.pier, PALE, 0.2).box(G, -1.5, 1.5, site.mid - 1.65, site.mid + 1.65, -0.2, 0.4, 'h');
    big.ink(K.pier, 0xc2c0b8, 0.7, 40);
    for (const v of [-3.1, 3.1]) {
      shaft(big, G, v, FLOOR - 0.1, R[0] - 0.4, 0.55, 0.55, 0);
      shaft(big, G, v, R[0] - 0.5, R[1] - 0.4, 0.5, 0.5, 0);
    }
    big.ink(K.pier, CONCRETE, 0.35, 41);
    for (const r of R) {
      big.box(G, -0.85, 0.85, -far - 0.35, far + 0.35, r - DEEP - 0.2, r - 0.47);
      for (const o of [-1, 1])
        big.box(G, -0.6, 0.6, o > 0 ? far + 0.02 : -far - 0.5, o > 0 ? far + 0.5 : -far - 0.02, r - 0.6, r + 0.9);
    }
    // outer posts tie the two levels together and carry the roof
    for (const o of [-1, 1]) shaft(big, G, o * (far + 0.5), R[0] - 0.6, P[1] + 2.75, 0.3, 0.25, 0);
  }
  hall(S, B, 92, wide, site.mid, site, footings(S));
  if (!S.street) toStreet(S, B, wide, site);
  S.levels = [FLOOR];
  for (const [u, s] of site.lifts) lift(S, B, u, s > 0 ? site.kerb[1] + 0.35 : site.kerb[0] - 2.25, s * wide, 11.6);
  const w = 1.95,
    runA = flightRun(P[1], P[0]),
    runB = flightRun(P[0], FLOOR),
    up = [
      [-46, 1],
      [-4, -1],
      [40, 1],
    ].map(([u, d]) => ({ u, d, a: Math.min(u, u + d * runA), b: Math.max(u, u + d * runA) })),
    down = [
      [-52, -1],
      [-30, 1],
      [14, 1],
      [36 + runB, -1],
      [57, 1],
    ]
      .map(([u, d]) => ({ u, d, a: Math.min(u, u + d * runB), b: Math.max(u, u + d * runB) }))
      .filter((q, i) => i !== 3),
    t = (v) => e - Math.abs(v);
  [
    [P[0], down, FLOOR],
    [P[1], up, P[0]],
  ].forEach(([p, wells, below], lvl) => {
    const gates = {};
    for (const o of [-1, 1]) {
      const q = o > 0 ? [0, e, 0, w] : [-e, 0, -w, 0];
      pierced(
        big,
        F,
        -half,
        half,
        q[0],
        q[1],
        q[2],
        q[3],
        wells.map((x) => [x.a, x.b]),
        p - 0.45,
        p,
        [K.tile, TILE, 0.9, t],
        [K.ceiling, WHITE, 0.95, (v) => e - Math.abs(v)],
        null,
      );
      big
        .ink(K.pier, PALE, 0.4, 60)
        .box(F, -half, half, Math.min(o * e, o * (e - 0.25)), Math.max(o * e, o * (e - 0.25)), p - 1, p - 0.02, 'H');
      gates[o] = edge(S, fine, -48.6, 48.6, o * e, -o, p);
      railing(fine, F, -half, o * (e - 0.12), -48.6, o * (e - 0.12), p, 0.8);
      railing(fine, F, 48.6, o * (e - 0.12), half, o * (e - 0.12), p, 0.8);
      // lit adverts across the track, facing the platform
      for (let i = 0, u = -66; u <= 66; u += 11, i++) {
        const uv = UV.wide((i * 3 + lvl * 2 + (o > 0 ? 0 : 5)) % 8);
        // the same frames carry other pictures for the street
        const street = UV.wide((i * 5 + lvl * 3 + (o > 0 ? 2 : 6)) % 8);
        board(big, F, u, o * (far - 0.35), p - 0.1, 4.8, 2.1, 'u', o < 0 ? uv : street, o > 0 ? uv : street, 0.6, 0.06);
      }
    }
    for (const [i, x] of wells.entries()) {
      flight(fine, F, x.u, x.d, -w, w, p, below, 0.75, true, i % 2 === 0);
      for (const v of [-w, w]) railing(fine, F, x.a, v, x.b, v, p, 0.8, true);
      const c = x.d > 0 ? x.b : x.a;
      railing(fine, F, c, -w, c, w, p, 0.8, true);
      board(fine, F, x.u - x.d * 0.5, 0, p + 2.6, 4, 0.4, 'v', UV.way(0), UV.way(0), 0.6);
    }
    railing(fine, F, -half, -e, -half, e, p, 0.8);
    railing(fine, F, half, -e, half, e, p, 0.8);
    const roof = lvl ? (v) => zr(v) : () => P[1] - 0.47;
    for (const o of [-1, 1]) {
      const line = lvl ? (o > 0 ? 1 : 4) : o > 0 ? 2 : 3,
        due = lvl ? (o > 0 ? 0 : 3) : o > 0 ? 1 : 2;
      for (const u of [-62, -20, 24, 66]) {
        board(fine, F, u, o * 4.1, p + 2.9, 3.4, 0.34, 'v', UV.way(line), UV.way(line), 0.6, 0.06);
        hanger(fine, F, u, o * 3, p + 3.2, roof(3));
        hanger(fine, F, u, o * 5.2, p + 3.2, roof(5));
      }
      for (const u of [-38, 6, 46]) {
        board(fine, F, u, o * 4.4, p + 2.65, 2.2, 0.56, 'v', UV.board(due), UV.board(due), 0.55, 0.12);
        hanger(fine, F, u, o * 4.4, p + 3.2, roof(4.4));
      }
      for (const u of [-70, -57, -14, 9, 30, 54, 71])
        board(fine, F, u, o * 2.35, p + 1.9, 2.7, 0.5, 'u', UV.name(S.id), UV.name(S.id), 0.7, 0.05);
      for (const u of [-66, -9, 34, 68]) bench(fine, F, u, o * 2.9, p);
      for (const u of [-24, 24]) machine(fine, F, u + 1.6, o * 3.1, p, 1.1, 0.75, 1.85, o, UV.vending, 0xb02525, 0.8);
      for (const u of [-48, 0, 48])
        board(
          fine,
          F,
          u + 1.2,
          o * 3.1,
          p + 0.5,
          1.25,
          2.2,
          'u',
          UV.poster((u + 48) / 48 + lvl * 3 + (o > 0 ? 1 : 0)),
          UV.poster((u + 48) / 48 + 2),
          0.6,
          0.1,
        );
    }
    for (const o of [-1, 1]) {
      const lane = o * 4,
        // stairs and moving stairways from the hall to this platform; one in two runs up
        // of the ways up the nearest to u, more or less
        climb = (r, W, top, low, len, up, u) => {
          const [x, i] = W.map((x, i) => [x, i])
              .filter(([, i]) => (i % 2 === 0) === up || r() < 0.3)
              .sort(([p], [q]) => Math.abs(p.u - u) - Math.abs(q.u - u))[0] || [W[up ? 0 : 1], up ? 0 : 1],
            on = (i % 2 === 0) === up && r() < 0.85,
            v = on ? w - 0.6 : -0.62 + (r() - 0.5) * 0.4;
          return [
            [x.u + x.d * (len + 1.1), v, low],
            [x.u + x.d * len, v, low],
            [x.u, v, top, 0, 0, on ? RIDE : 0.62, on ? 1 : 0],
            [x.u - x.d * 1.3, v, top],
            [x.u - x.d * 2.4, o * 3.9 + (r() - 0.5) * 0.4, top],
          ];
        },
        leg = (r, up, u) => {
          const b = lvl ? climb(r, wells, P[1], P[0], runA, up, u) : null,
            a = climb(r, down, P[0], FLOOR, runB, up, b ? b[0][0] : u),
            end = r() < 0.8 ? Math.sign(a[0][0]) : -Math.sign(a[0][0]),
            side = (r() < 0.5 ? -1 : 1) * (4.4 + r() * 1.6),
            rows = [
              ...entry(S, site, end, 77, 92, wide, r, up),
              [end * 72, side, FLOOR],
              [a[0][0] + Math.sign(end * 72 - a[0][0]) * 1.5, side, FLOOR],
              ...a,
            ];
          if (b) rows.push([b[0][0] + Math.sign(a[0][0] - b[0][0]) * 1.5, o * 3.9, P[0]], ...b);
          return up ? rows : back(rows);
        },
        ways = (r, u) => ({ lane, up: leg(r, true, u), down: leg(r, false, u) });
      passengers(S, gates[o], 126, [...Array(18).keys()].map((i) => (i - 8.5) * DOOR), 3, ways, 4000 + lvl * 7 + o); // prettier-ignore
      for (const u of [-66, -9, 34, 68]) if ((u + lvl + o) % 3) stay(S, [[u + 0.4, o * 2.9, p, (o * Math.PI) / 2, 1]], 811 + u + o + lvl * 3); // prettier-ignore
      pace(S, [-72, o * 4.4, p], [-54, o * 4.1, p], 51 + o + lvl * 5);
      pace(S, [54, o * 4.2, p], [73, o * 4.4, p], 57 + o + lvl * 5);
    }
  });
  // the great roof: a shallow vault over tracks and platforms, narrower leaves beyond it
  const edgeAt = (v) => (Math.abs(v) < e ? e - Math.abs(v) : 9);
  for (let i = 0; i < 6; i++) {
    const u = -73 + i * 24.4;
    const V = vault(
      B,
      F,
      u,
      u + 24,
      -12.2,
      12.2,
      zr,
      [
        [-6.4, -5.2],
        [5.2, 6.4],
      ],
      0.95,
      edgeAt,
      16,
    );
    for (const d of [0.3, 8, 16, 23.7]) rib(fine, F, u + d, V, zr, d > 1 && d < 23 ? 0.22 : 0.4, 0.09);
  }
  big.ink(K.roof, 0xb7bebe, 0).box(F, -70, 70, -0.9, 0.9, zr(0), zr(0) + 0.55);
  // on the ridge: louvred sides, fans, a cable on posts for whoever cleans the skylights, rods against lightning; flashings over the joints
  for (const o of [-1, 1]) {
    fine.ink(K.louvre, 0x9da5a5, 0);
    ribbon(fine, F, -70, o * 0.92, 70, o * 0.92, zr(0) + 0.06, zr(0) + 0.5);
    fine.ink(K.steel, 0xa8aeae, 0);
    for (let u = -69; u < 70; u += 6)
      fine.box(F, u - 0.025, u + 0.025, o * 1.9 - 0.025, o * 1.9 + 0.025, zr(1.9), zr(1.9) + 0.95, 'h');
    for (const h of [0.5, 0.93]) fine.box(F, -69, 69, o * 1.9 - 0.012, o * 1.9 + 0.012, zr(1.9) + h, zr(1.9) + h + 0.024, 'uU');
    for (let u = -60; u < 73; u += 24) fine.tube(F, [u, o * 11.6, zr(11.6)], [u, o * 11.6, zr(11.6) + 2.4], 0.03, 4, 0.008);
    fine.ink(K.steel, 0x8a9090, 0);
    for (const u of footings(S))
      fine.tube(F, [u + 0.55, o * (far + 0.62), zr(11.9) - 0.2], [u + 0.55, o * (far + 0.62), FLOOR + 4.5], 0.07, 5);
  }
  for (let u = -64; u < 70; u += 12.2) {
    fine
      .ink(K.steel, 0xb4baba, 0)
      .tube(F, [u, 0, zr(0) + 0.5], [u, 0, zr(0) + 0.95], 0.34, 8)
      .tube(F, [u, 0, zr(0) + 0.95], [u, 0, zr(0) + 1.12], 0.52, 8, 0.12);
  }
  for (let i = 0; i < 7; i++) {
    const u = -73.2 + i * 24.4;
    big.ink(K.steel, 0x9aa1a1, 0);
    for (let k = 0; k < 12; k++) {
      const a = -12.2 + k * 2.0333,
        b = a + 2.0333;
      big.face(F, [[u - 0.22, a, zr(a) + 0.2], [u + 0.22, a, zr(a) + 0.2], [u + 0.22, b, zr(b) + 0.2], [u - 0.22, b, zr(b) + 0.2]]); // prettier-ignore
    }
  }
  big.ink(K.steel, 0xe2e5e4, 0.7);
  for (let u = -72; u <= 72; u += 12)
    for (const o of [-1, 1]) {
      big.tube(F, [u, o * 3.1, P[1]], [u, o * 3.1, P[1] + 4.1], 0.2, 8);
      big
        .tube(F, [u, o * 3.1, P[1] + 4], [u, o * 7.4, zr(7.4) - 0.15], 0.11, 6)
        .tube(F, [u, o * 3.1, P[1] + 4], [u, o * 0.6, zr(0.6) - 0.15], 0.11, 6);
    }
  for (const o of [-1, 1]) {
    const a = o > 0 ? 74 : -98,
      V = vault(B, F, a, a + 24, -6.6, 6.6, zn, [], 0.8, (v) => 6.6 - Math.abs(v), 8);
    for (let d = 2; d < 24; d += 5) {
      rib(fine, F, a + d, V, zn, 0.2, 0.07);
      big.ink(K.steel, 0xe2e5e4, 0.5).tube(F, [a + d, 0, P[1] - 0.5], [a + d, 0, zn(0)], 0.16, 7);
    }
    plate(big, F, a, a + 24, -2.6, 2.6, P[1] - 0.5, P[1], [K.floor, TILE, 0.5], [K.panel, PALE, 0.2], [K.panel, PALE, 0.2]);
  }
}
export function build(street) {
  const jobs = [];
  for (const S of stops) {
    const site = SITE[S.id],
      B = { big: new Shape(), fine: new Shape() };
    S.street = street && !!site.street;
    jobs.push(() => (S.two ? island : side)(S, B, site));
    jobs.push(() => {
      const big = show(B.big),
        fine = show(B.fine, { shadow: false });
      tris.big += big.tris;
      tris.fine += fine.tris;
      parts.push({ S, fine });
    });
  }
  return jobs;
}
// lamps under the halls, for whoever lights the street
export const glow = () =>
  stops.flatMap((S) => {
    const L = [];
    for (let u = S.two ? -84 : -42; u <= (S.two ? 84 : 42); u += 12)
      for (const v of [-6, 6]) {
        const p = S.F(u, v, 0);
        L.push([p[0], p[1], 10, [2.1, 1.95, 1.6]]);
      }
    return L;
  });
export function update(eye, range) {
  for (const { S, fine } of parts) fine.visible = Math.hypot(S.x - eye.x, eye.y - 15, S.y + eye.z) < S.half + range;
}
