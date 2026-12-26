// The models of the street furniture. Each stands at the origin with +x along the street (the way its traffic goes) and +z towards the
// carriageway; parts inked pure white take the colour of the copy. Names ending in Kit are small fittings, drawn only close by.
import * as THREE from 'three';
import { rnd } from './util.js';

// materials of the models
export const F = {
  paint: 0,
  metal: 1,
  lamp: 2, // lit after dark
  cloth: 3, // umbrellas, tarpaulins
  concrete: 4,
  plastic: 5,
  glass: 6,
  leaf: 7,
  lens: 8, // traffic light: aW.x = 0 red, 1 amber, 2 green
  digits: 9, // countdown
  bulb: 10, // burns day and night
  gold: 11,
  food: 12,
  ember: 13, // glows by day too
  guide: 20, // from here on a block of the sign sheet, picked by the copy's kind
  plate: 21,
  poster: 22,
  board: 23,
  stall: 24,
  name: 25,
  route: 26,
};
const W = [1, 1, 1],
  STEEL = 0xa9adb0,
  DARK = 0x1c1f21;
// quad with sheet coordinates: centre, width, height, facing (0: +x, 1: -x, 2: +z, 3: -z)
function face(b, x, y, z, w, h, f, m, c = W) {
  const P = b.P,
    a = w / 2,
    d = f < 2 ? [0, f ? 1 : -1] : [f === 2 ? 1 : -1, 0];
  // d is the direction of the picture's right-hand side in x, z
  b.ink(c, m).quad(
    P(x - d[0] * a, y - h / 2, z - d[1] * a),
    P(x + d[0] * a, y - h / 2, z + d[1] * a),
    P(x + d[0] * a, y + h / 2, z + d[1] * a),
    P(x - d[0] * a, y + h / 2, z - d[1] * a),
    null,
    [
      [0, 0],
      [1, 0],
      [1, 1],
      [0, 1],
    ],
  );
}
const V = (x, y, z) => new THREE.Vector3(x, y, z),
  TAU = Math.PI * 2;
function umbrella(b, x, z, h, r, n = 8, m = F.cloth, c = W) {
  b.ink(0xd8d8d4, F.metal).rod([x, 0, z], [x, h + 0.16, z], 0.025, 0.02, 5);
  b.ink(c, m);
  const P = (a, q, y) => V(x + Math.cos(a) * q, y, z + Math.sin(a) * q),
    R = [
      [1, 0.3],
      [0.72, 0.15],
      [0.36, 0.035],
      [0, -0.02],
    ];
  for (let i = 0; i < n; i++) {
    const a0 = (i / n) * TAU,
      a1 = ((i + 1) / n) * TAU,
      U = (u) => [i / 2 + u * 0.5, 0];
    for (let k = 0; k < 3; k++) {
      const [q, d] = R[k],
        [q2, d2] = R[k + 1];
      if (q2)
        b.quad(P(a1, q * r, h - d * r), P(a0, q * r, h - d * r), P(a0, q2 * r, h - d2 * r), P(a1, q2 * r, h - d2 * r), null, [
          U(1),
          U(0),
          U(0),
          U(1),
        ]);
      else b.tri(P(a1, q * r, h - d * r), P(a0, q * r, h - d * r), P(0, 0, h + 0.03), null, [U(1), U(0), U(0.5)]);
    }
    // the hanging hem, cut in scallops
    const E = (u, y) => P(a0, r, h - r * 0.3 - y).lerp(P(a1, r, h - r * 0.3 - y), u);
    b.quad(E(0, 0), E(1, 0), E(1, 0.09), E(0, 0.09), null, [U(0), U(1), U(1), U(0)]);
    for (let k = 0; k < 3; k++)
      b.tri(E(k / 3, 0.09), E((k + 0.5) / 3, 0.14), E((k + 1) / 3, 0.09), null, [U(k / 3), U((k + 0.5) / 3), U((k + 1) / 3)]);
  }
}
// a smooth hull along x: stations of [x, centre height, half width, half height], n corners round each section
function hull(b, rows, n = 6, caps = true) {
  const S = rows.map(([x, y, w, h]) =>
    Array.from({ length: n + 1 }, (_, i) => {
      const a = ((i + 0.5) / n) * TAU,
        c = Math.cos(a),
        s = Math.sin(a);
      return [V(x, y + s * h, c * w), V(0, s * w, c * h).normalize()];
    }),
  );
  for (let k = 0; k + 1 < S.length; k++)
    for (let i = 0; i < n; i++) {
      const [A, B, C, D] = [S[k][i], S[k][i + 1], S[k + 1][i + 1], S[k + 1][i]];
      b.quad(A[0], B[0], C[0], D[0], [A[1], B[1], C[1], D[1]]);
    }
  if (caps) for (const e of [S[0], S[S.length - 1]]) for (let i = 1; i < n - 1; i++) b.tri(e[0][0], e[i][0], e[i + 1][0]);
}
// flat ring or disc standing across the axle: centre x, y; at side z
function ring(b, x, y, z, r0, r1, n) {
  for (let i = 0; i < n; i++) {
    const [c, s, C, D] = [
        Math.cos((i / n) * TAU),
        Math.sin((i / n) * TAU),
        Math.cos(((i + 1) / n) * TAU),
        Math.sin(((i + 1) / n) * TAU),
      ],
      p = (r, u, v) => V(x + u * r, y + v * r, z);
    if (r0) b.quad(p(r0, c, s), p(r1, c, s), p(r1, C, D), p(r0, C, D));
    else b.tri(V(x, y, z), p(r1, c, s), p(r1, C, D));
  }
}
// tyre with dark sides; the rim and its spokes come with the kit
function tyre(b, x, z, r, w, n = 10) {
  b.ink(0x0d0e0f, F.plastic).rod([x, r, z - w / 2], [x, r, z + w / 2], r, r, n);
  b.ink(0x1a1b1c, F.plastic);
  for (const s of [-1, 1]) ring(b, x, r, z + (s * w) / 2, 0, r, n);
}
function rim(b, x, z, r, w, spokes = 5, thin = 0.022) {
  for (const s of [-1, 1]) {
    const q = z + s * (w / 2 + 0.004);
    b.ink(0xc4c9cb, F.metal);
    ring(b, x, r, q, r * 0.66, r * 0.76, 14);
    ring(b, x, r, q + s * 0.01, 0, r * 0.2, 8);
    for (let i = 0; i < spokes; i++) {
      const a = (i / spokes) * TAU + 0.3,
        c = Math.cos(a),
        d = Math.sin(a),
        p = (u, v) => V(x + c * u * r - d * v, r + d * u * r + c * v, q + s * 0.006);
      b.quad(p(0.15, -thin), p(0.15, thin), p(0.7, thin * 0.7), p(0.7, -thin * 0.7));
    }
  }
}
function stool(b, x, z, c, h = 0.42) {
  b.ink(c, F.plastic);
  b.box(x, h - 0.02, z, 0.29, 0.02, 0.29, 0.94).box(x, h - 0.08, z, 0.28, 0.06, 0.28, 1.04);
  for (const u of [-1, 1])
    for (const v of [-1, 1]) b.rod([x + u * 0.155, 0, z + v * 0.155], [x + u * 0.115, h - 0.05, z + v * 0.115], 0.018, 0.026, 4);
}
function table(b, x, z, w = 0.95, c = 0xb9bec0) {
  b.ink(c, F.metal).box(x, 0.7, z, w, 0.025, 0.62);
  for (const s of [-1, 1])
    b.rod([x + s * w * 0.42, 0, z - 0.24], [x - s * w * 0.42, 0.7, z + 0.24], 0.014, 0.014, 4).rod(
      [x + s * w * 0.42, 0, z + 0.24],
      [x - s * w * 0.42, 0.7, z - 0.24],
      0.014,
      0.014,
      4,
    );
  // sauce rack and tissue box
  b.ink(0xc72a1a, F.plastic)
    .box(x + 0.1, 0.725, z - 0.12, 0.07, 0.17, 0.07, 0.5)
    .ink(0xe9d9a0, F.plastic)
    .box(x - 0.02, 0.725, z - 0.14, 0.07, 0.17, 0.07, 0.5);
  b.ink(0xd86aa0, F.plastic).box(x - 0.25, 0.725, z + 0.05, 0.13, 0.14, 0.13);
}
const bowl = (b, x, y, z, r = 0.085, c = 0xf0eee6) =>
  b.ink(c, F.plastic).loft(
    [
      [r * 0.45, y],
      [r, y + r * 0.75],
      [r * 0.85, y + r * 0.6],
      [0, y + r * 0.5],
    ],
    8,
    x,
    0,
    z,
  );
// an underbone motorcycle, 1.9 m long, front towards +x, leaning on its side stand; box: colour of a delivery box, or of a basket when negative
function scooter(b, x, z, turn, c, box = 0) {
  b.push().move(x, 0, z).turn(turn).tilt(0.15);
  tyre(b, 0.62, 0, 0.28, 0.075);
  tyre(b, -0.6, 0, 0.28, 0.09);
  b.ink(c, F.plastic);
  hull(
    b,
    [
      [-0.92, 0.75, 0.035, 0.03],
      [-0.68, 0.7, 0.1, 0.09],
      [-0.32, 0.62, 0.13, 0.14],
      [0.24, 0.42, 0.08, 0.08],
    ],
    6,
    false,
  );
  b.push().move(0.33, 0.68, 0).tilt(0, 1.88);
  hull(
    b,
    [
      [-0.34, 0, 0.09, 0.04],
      [-0.1, 0.03, 0.2, 0.055],
      [0.2, 0.01, 0.18, 0.05],
      [0.35, 0, 0.1, 0.05],
    ],
    6,
    false,
  );
  b.pop();
  hull(
    b,
    [
      [0.33, 1.02, 0.06, 0.05],
      [0.47, 0.99, 0.11, 0.09],
      [0.57, 0.94, 0.07, 0.05],
    ],
    6,
  );
  for (let i = 0; i < 4; i++) {
    // mudguard
    const p = (k, w) => V(0.62 + Math.cos(0.35 + k * 0.62) * 0.315, 0.28 + Math.sin(0.35 + k * 0.62) * 0.315, w * 0.06);
    b.quad(p(i, -1), p(i, 1), p(i + 1, 1), p(i + 1, -1));
  }
  b.ink(0x141517, F.plastic);
  hull(
    b,
    [
      [-0.84, 0.83, 0.07, 0.025],
      [-0.5, 0.845, 0.125, 0.05],
      [0.04, 0.75, 0.06, 0.035],
    ],
    6,
    false,
  );
  b.ink(0x34383a, F.metal).box(0.02, 0.22, 0, 0.34, 0.2, 0.17, 0.8);
  for (const s of [-1, 1]) b.rod([0.62, 0.28, s * 0.06], [0.44, 0.88, s * 0.05], 0.022, 0.026, 4);
  b.rod([0.38, 1.04, -0.32], [0.38, 1.04, 0.32], 0.016, 0.016, 4)
    .ink(0x8f9496, F.metal)
    .rod([0.05, 0.25, 0.12], [-0.78, 0.36, 0.15], 0.028, 0.05, 5);
  // lamp, tail light, number plate, mirrors
  const pane = (c, m, px, y, z0, h, w) =>
    b.ink(c, m).quad(V(px, y, z0 - w / 2), V(px, y, z0 + w / 2), V(px, y + h, z0 + w / 2), V(px, y + h, z0 - w / 2));
  pane(0xf4f1e2, F.plastic, 0.59, 0.9, 0, 0.09, 0.11);
  pane(0xa31410, F.plastic, -0.935, 0.7, 0, 0.07, 0.13);
  pane(0xe8e6da, F.paint, -0.9, 0.46, 0, 0.13, 0.17);
  for (const s of [-1, 1]) pane(0x202224, F.metal, 0.36, 1.17, s * 0.27, 0.08, 0.11);
  if (box > 0) b.ink(box, F.plastic).box(-0.72, 0.89, 0, 0.42, 0.4, 0.42, 0.97);
  if (box < 0) b.ink(0x3a3d3f, F.metal).box(0.68, 0.78, 0, 0.26, 0.22, 0.34, 1.15);
  b.pop();
}
// what one sees from a few steps away: rims and spokes, mirror stalks, levers, grips, stand, foot rests, a helmet left on the seat
function scooterKit(b, x, z, turn, helmet = 0) {
  b.push().move(x, 0, z).turn(turn).tilt(0.15);
  rim(b, 0.62, 0, 0.28, 0.075);
  rim(b, -0.6, 0, 0.28, 0.09);
  b.ink(0xaab0b2, F.metal);
  ring(b, 0.62, 0.28, 0.062, 0.05, 0.12, 12);
  for (const s of [-1, 1]) {
    b.ink(0x15171a, F.plastic).rod([0.38, 1.04, s * 0.22], [0.38, 1.04, s * 0.34], 0.024, 0.024, 6);
    b.ink(0xb9bec0, F.metal)
      .rod([0.4, 1.05, s * 0.2], [0.37, 1.2, s * 0.26], 0.007, 0.007, 3)
      .rod([0.42, 1.03, s * 0.2], [0.44, 1.02, s * 0.34], 0.007, 0.007, 3);
    b.rod([-0.05, 0.3, s * 0.1], [-0.05, 0.29, s * 0.27], 0.012, 0.016, 4).rod(
      [-0.6, 0.29, s * 0.09],
      [-0.42, 0.66, s * 0.11],
      0.02,
      0.026,
      5,
    );
    b.ink(0xe0861a, F.plastic)
      .box(0.5, 0.93, s * 0.12, 0.05, 0.04, 0.03)
      .box(-0.86, 0.66, s * 0.11, 0.05, 0.04, 0.05);
  }
  b.ink(0x2a2c2e, F.metal)
    .rod([-0.05, 0.24, 0.1], [-0.18, -0.02, 0.25], 0.012, 0.01, 4)
    .rod([0.1, 0.28, -0.1], [-0.6, 0.28, -0.1], 0.035, 0.035, 4);
  if (helmet) {
    b.ink(helmet, F.plastic).loft(
      [
        [0.115, 0.88],
        [0.15, 0.95],
        [0.14, 1.04],
        [0.08, 1.11],
        [0, 1.13],
      ],
      10,
      -0.34,
      0,
      0,
    );
    b.ink(0x101214, F.glass).box(-0.2, 0.94, 0, 0.03, 0.08, 0.2, 0.9);
  }
  b.pop();
}
// Cars at rest, nose towards +x. Rows of [x, belly height, belt height, half width at the belly, half width at the belt];
// roof: [x at the foot of the windscreen, top of it, back edge of the roof, foot of the rear window, roof height, half width of the roof]
const SEDAN = {
    axle: [1.38, -1.32],
    r: 0.32,
    w: 0.88,
    body: [
      [-2.26, 0.42, 0.72, 0.7, 0.66],
      [-2.12, 0.26, 0.95, 0.83, 0.74],
      [-1.32, 0.2, 0.99, 0.88, 0.8],
      [0, 0.2, 0.95, 0.89, 0.83],
      [1.05, 0.2, 0.92, 0.88, 0.8],
      [1.9, 0.24, 0.79, 0.84, 0.72],
      [2.24, 0.36, 0.58, 0.68, 0.62],
    ],
    roof: [1.02, 0.18, -0.92, -1.62, 1.44, 0.58],
  },
  PICKUP = {
    axle: [1.62, -1.5],
    r: 0.38,
    w: 0.92,
    body: [
      [-0.62, 0.36, 1.1, 0.9, 0.88],
      [0.2, 0.36, 1.08, 0.91, 0.87],
      [1.2, 0.36, 1.08, 0.91, 0.85],
      [2.25, 0.4, 0.98, 0.88, 0.8],
      [2.55, 0.5, 0.78, 0.76, 0.74],
    ],
    roof: [1.24, 0.5, -0.45, -0.62, 1.76, 0.66],
    bed: [-2.62, -0.68],
  };
// height and half width of the belt line at x
function belt(body, x) {
  for (let i = 1; i < body.length; i++) {
    const [a, , h, , q] = body[i - 1],
      [c, , k, , u] = body[i],
      t = Math.max(0, (x - a) / (c - a));
    if (x <= c) return [h + (k - h) * t, q + (u - q) * t];
  }
  return [body.at(-1)[2], body.at(-1)[4]];
}
function car(b, C) {
  const { axle, r, w, body, roof, bed } = C,
    [x0, x1, x2, x3, top, rw] = roof,
    // corners of the glass house: foot and top at the four stations
    foot = (x, s, k = 1) => V(x, belt(body, x)[0] - 0.01, s * (belt(body, x)[1] - 0.05) * k),
    head = (x, s) => V(x, top - (x === x2 ? 0.02 : 0), s * rw);
  b.ink(W, F.plastic);
  for (let i = 0; i + 1 < body.length; i++) {
    const [a, ay, ah, aw, ab] = body[i],
      [c, cy, ch, cw, cb] = body[i + 1];
    for (const s of [-1, 1]) {
      const am = ah - 0.16,
        cm = ch - 0.16,
        n = V(0, 0.05, s).normalize(),
        u = V(0, 0.75, s * 0.7).normalize();
      b.quad(V(a, ay, s * aw), V(c, cy, s * cw), V(c, cm, s * (cw + 0.015)), V(a, am, s * (aw + 0.015)), [n, n, n, n]);
      b.quad(V(a, am, s * (aw + 0.015)), V(c, cm, s * (cw + 0.015)), V(c, ch, s * cb), V(a, ah, s * ab), [n, n, u, u]);
    }
    b.quad(V(a, ah, -ab), V(a, ah, ab), V(c, ch, cb), V(c, ch, -cb));
  }
  for (const [a, y, h, q, k] of [body[0], body.at(-1)]) b.quad(V(a, y, -q), V(a, y, q), V(a, h, k), V(a, h, -k));
  // the cabin in body colour, crowned along the roof, with the glass let into it: pillars stay between the panes
  const xm = (x1 + x2) / 2,
    ridge = (s) => V(xm, top + 0.03, s * rw * 1.03),
    pane = (A, B, C, D, u0, u1, v0, v1) => {
      const n = B.clone().sub(A).cross(D.clone().sub(A)).normalize(),
        at = (u, v) => A.clone().lerp(B, u).lerp(D.clone().lerp(C, u), v),
        mid = V(0, 1.1, 0).sub(A);
      n.multiplyScalar(n.dot(mid) > 0 ? -0.012 : 0.012);
      b.quad(at(u0, v0).add(n), at(u1, v0).add(n), at(u1, v1).add(n), at(u0, v1).add(n));
    };
  const up = (x, s) => V(x, 1, s * 0.45).normalize();
  b.quad(head(x1, -1), head(x1, 1), ridge(1), ridge(-1), [up(0.35, -1), up(0.35, 1), up(0, 1), up(0, -1)]);
  b.quad(ridge(-1), ridge(1), head(x2, 1), head(x2, -1), [up(0, -1), up(0, 1), up(-0.35, 1), up(-0.35, -1)]);
  const front = [foot(x0, -1), foot(x0, 1), head(x1, 1), head(x1, -1)],
    back = [foot(x3, -1), foot(x3, 1), head(x2, 1), head(x2, -1)];
  b.quad(...front);
  b.quad(...back);
  for (const s of [-1, 1]) {
    b.quad(foot(x3, s), foot(x0, s), head(x1, s), head(x2, s));
    b.tri(head(x2, s), head(x1, s), ridge(s));
  }
  b.ink(0, F.glass);
  pane(...front, 0.06, 0.94, 0.05, 0.93);
  pane(...back, 0.08, 0.92, 0.1, 0.9);
  for (const s of [-1, 1]) {
    const side = [foot(x3, s), foot(x0, s), head(x1, s), head(x2, s)];
    if (bed) pane(...side, 0.1, 0.86, 0.1, 0.9);
    else {
      pane(...side, 0.13, 0.5, 0.1, 0.88);
      pane(...side, 0.55, 0.9, 0.1, 0.88);
    }
  }
  if (bed) {
    const [a, c] = bed,
      h = 1.02;
    for (const s of [-1, 1])
      b.ink(W, F.plastic)
        .box((a + c) / 2, 0.42, s * 0.86, c - a, h - 0.42, 0.1)
        .ink(0x17191a, F.plastic)
        .box((a + c) / 2, h, s * 0.86, c - a, 0.03, 0.1);
    b.ink(W, F.plastic).box(a + 0.03, 0.45, 0, 0.07, h - 0.45, 1.7);
    b.ink(0x1b1d1e, F.plastic).box((a + c) / 2, 0.56, 0, c - a, 0.04, 1.66);
  }
  // wheels as dark discs, and the dark of the floor under it all
  for (const x of axle)
    for (const s of [-1, 1]) {
      b.ink(0x050505, F.plastic);
      ring(b, x, r + 0.03, s * (w + 0.03), 0, r + 0.05, 9); // the dark of the arch
      b.ink(0x101112, F.plastic);
      ring(b, x, r, s * (w + 0.036), 0, r, 9);
      b.ink(0x787d80, F.metal);
      ring(b, x, r, s * (w + 0.042), 0, r * 0.62, 6);
    }
  const e = body.at(-1)[0] - 0.06,
    f = (bed ? bed[0] : body[0][0]) + 0.06;
  b.ink(0x050505, F.concrete).quad(V(f, 0.025, -w * 0.9), V(f, 0.025, w * 0.9), V(e, 0.025, w * 0.9), V(e, 0.025, -w * 0.9));
}
// the same car as two boxes, a little smaller than the real thing so that it hides inside it: for whole car parks at a distance
function carFar(b, x0, x1, [c0, c1, c2, c3], h) {
  b.ink(W, F.plastic).box((x0 + x1) / 2, 0.2, 0, x1 - x0, 0.54, 1.56);
  const P = (x, y, s, w) => V(x, y, s * w),
    lo = 0.72;
  b.quad(P(c1, h, -1, 0.52), P(c1, h, 1, 0.52), P(c2, h, 1, 0.52), P(c2, h, -1, 0.52));
  b.ink(0, F.glass);
  b.quad(P(c0, lo, -1, 0.72), P(c0, lo, 1, 0.72), P(c1, h, 1, 0.52), P(c1, h, -1, 0.52));
  b.quad(P(c3, lo, -1, 0.72), P(c3, lo, 1, 0.72), P(c2, h, 1, 0.52), P(c2, h, -1, 0.52));
  for (const s of [-1, 1]) b.quad(P(c0, lo, s, 0.72), P(c3, lo, s, 0.72), P(c2, h, s, 0.52), P(c1, h, s, 0.52));
  b.ink(0x050505, F.concrete).quad(V(x0, 0.02, -0.76), V(x0, 0.02, 0.76), V(x1, 0.02, 0.76), V(x1, 0.02, -0.76));
}
// lamps, plates, door gaps, handles, mirrors, window posts, spokes: from a few steps away
function carKit(b, C) {
  const { axle, r, w, body, roof, bed } = C,
    [x0, x1, x2, x3, top, rw] = roof,
    nose = body.at(-1),
    tail = bed ? [bed[0], 0.5, 1.0, 0.86, 0.86] : body[0],
    mid = (x0 + x3) / 2 - 0.05,
    line = (x, y0, y1, z, dx = 0) => {
      for (const s of [-1, 1])
        b.quad(V(x - 0.008, y0, s * z), V(x + 0.008, y0, s * z), V(x + 0.008 + dx, y1, s * z), V(x - 0.008 + dx, y1, s * z));
    };
  b.ink(0x08090a, F.plastic);
  for (const x of [x0 - 0.12, mid, x3 + 0.3]) line(x, 0.3, body[2][2] - 0.17, w + 0.024);
  for (const s of [-1, 1]) {
    b.ink(0x08090a, F.plastic).quad(
      V(x3 + 0.3, 0.27, s * (w + 0.026)),
      V(x0 - 0.12, 0.27, s * (w + 0.026)),
      V(x0 - 0.12, 0.33, s * (w + 0.026)),
      V(x3 + 0.3, 0.33, s * (w + 0.026)),
    );
    const q = belt(body, mid);
    b.ink(W, F.plastic);
    b.box(x0 - 0.32, q[0] + 0.03, s * (w + 0.09), 0.12, 0.15, 0.17, 0.8);
    b.ink(0xb9bdbf, F.metal);
    for (const x of [x0 - 0.98, x3 + 0.62]) b.box(x, 0.8, s * (w + 0.03), 0.17, 0.025, 0.02);
    // lamps
    b.ink(0xb9c0c2, F.plastic);
    b.quad(
      V(nose[0] - 0.24, nose[2] + 0.1, s * (nose[3] + 0.115)),
      V(nose[0] + 0.012, nose[2] - 0.02, s * nose[3]),
      V(nose[0] + 0.012, nose[2] - 0.15, s * nose[3]),
      V(nose[0] - 0.24, nose[2] - 0.05, s * (nose[3] + 0.13)),
    );
    b.quad(
      V(nose[0] + 0.014, nose[2] - 0.15, s * nose[3]),
      V(nose[0] + 0.014, nose[2] - 0.01, s * nose[3]),
      V(nose[0] + 0.02, nose[2] - 0.02, s * nose[3] * 0.62),
      V(nose[0] + 0.02, nose[2] - 0.13, s * nose[3] * 0.62),
    );
    b.ink(0x8e0d0a, F.plastic);
    b.quad(
      V(tail[0] - 0.012, tail[2] - 0.24, s * tail[3] * 0.98),
      V(tail[0] - 0.012, tail[2] - 0.03, s * tail[3] * 0.96),
      V(tail[0] - 0.012, tail[2] - 0.03, s * tail[3] * 0.62),
      V(tail[0] - 0.012, tail[2] - 0.2, s * tail[3] * 0.66),
    );
  }
  // grille, plates, bumper seam
  b.ink(0x0a0b0c, F.metal).quad(
    V(nose[0] + 0.012, nose[1] + 0.02, -0.5),
    V(nose[0] + 0.012, nose[1] + 0.02, 0.5),
    V(nose[0] + 0.012, nose[2] - 0.03, 0.42),
    V(nose[0] + 0.012, nose[2] - 0.03, -0.42),
  );
  b.ink(0xe9e8e0, F.paint)
    .box(nose[0] + 0.025, nose[1] + 0.02, 0, 0.012, 0.15, 0.34)
    .box(tail[0] - 0.02, tail[2] - 0.24, 0, 0.012, 0.15, 0.34);
  b.ink(0x141617, F.metal);
  for (const x of axle)
    for (const s of [-1, 1]) {
      b.ink(0xb9bec0, F.metal);
      ring(b, x, r, s * (w + 0.048), r * 0.56, r * 0.68, 14);
      for (let i = 0; i < 5; i++) {
        const a = (i / 5) * TAU,
          p = (u, v) => V(x + Math.cos(a) * u - Math.sin(a) * v, r + Math.sin(a) * u + Math.cos(a) * v, s * (w + 0.05));
        b.ink(0x15171a, F.plastic).tri(p(r * 0.18, 0), p(r * 0.54, r * 0.2), p(r * 0.54, -r * 0.2));
      }
    }
}
const PARKED = [0xb81c1c, 0x1d2022, 0, 0x2257a6, 0x2f8f5c],
  HELMET = [0, 0xe9e7df, 0, 0xc22a1c, 0x17191b],
  parked = (f) => {
    for (let i = 0; i < 5; i++) f(i, -1.6 + i * 0.78, 0, Math.PI / 2 + 0.12 * Math.sin(i * 9));
  },
  waiting = (f) => {
    for (let i = 0; i < 4; i++) f(i, -2.0 + i * 0.85, 0.35, Math.PI / 2 + 0.1 * Math.sin(i * 5));
  };
function signalHead(b, x, y, z) {
  b.ink(0x0c0d0e, F.paint)
    .box(x + 0.09, y, z, 0.16, 1.06, 0.36)
    .box(x + 0.02, y - 0.09, z, 0.02, 1.24, 0.54);
  [0, 1, 2].forEach((k) => {
    const h = y + 0.88 - k * 0.35,
      P = b.P;
    b.ink(W, F.lens);
    for (let i = 0; i < 10; i++) {
      const A = (i / 10) * 6.2832,
        B = ((i + 1) / 10) * 6.2832;
      b.tri(
        P(x - 0.005, h, z),
        P(x - 0.005, h + Math.sin(B) * 0.14, z + Math.cos(B) * 0.14),
        P(x - 0.005, h + Math.sin(A) * 0.14, z + Math.cos(A) * 0.14),
        null,
        [
          [k, 0],
          [k, 0],
          [k, 0],
        ],
      );
    }
    b.ink(0x0c0d0e, F.paint).box(x - 0.09, h + 0.13, z, 0.18, 0.02, 0.3);
  });
}
const countdown = (b, x, y, z) => {
  b.ink(0x0c0d0e, F.paint).box(x + 0.08, y - 0.33, z, 0.12, 0.66, 0.92);
  const P = b.P;
  b.ink(W, F.digits).quad(
    P(x, y - 0.28, z + 0.42),
    P(x, y - 0.28, z - 0.42),
    P(x, y + 0.28, z - 0.42),
    P(x, y + 0.28, z + 0.42),
    null,
    [
      [2, 0],
      [0, 0],
      [0, 1],
      [2, 1],
    ].map(([u, w]) => [2 - u, w]),
  );
};
// steel body on two large wheels and a pair of castors, with the stall's board on both long sides
function trolley(b) {
  b.ink(0xb4babc, F.metal).box(0, 0.42, 0, 1.75, 0.5, 0.72).box(0, 0.92, 0, 1.98, 0.05, 0.9).box(0, 0.36, 0, 1.6, 0.06, 0.6);
  tyre(b, -0.52, 0.42, 0.31, 0.05, 13);
  tyre(b, -0.52, -0.42, 0.31, 0.05, 13);
  for (const z of [-0.3, 0.3]) b.ink(0x141516, F.plastic).rod([0.74, 0.08, z - 0.02], [0.74, 0.08, z + 0.02], 0.08, 0.08, 7);
  face(b, 0.16, 0.67, 0.366, 1.38, 0.44, 2, F.stall);
  face(b, 0.16, 0.67, -0.366, 1.38, 0.44, 3, F.stall);
}
function trolleyKit(b) {
  rim(b, -0.52, 0.42, 0.31, 0.05, 11, 0.007);
  rim(b, -0.52, -0.42, 0.31, 0.05, 11, 0.007);
  b.ink(0xc9ced0, F.metal)
    .rod([-0.99, 0.94, -0.4], [-1.22, 1.02, -0.4], 0.016, 0.016, 5)
    .rod([-0.99, 0.94, 0.4], [-1.22, 1.02, 0.4], 0.016, 0.016, 5)
    .rod([-1.22, 1.02, -0.42], [-1.22, 1.02, 0.42], 0.018, 0.018, 5);
  b.box(0, 0.915, 0.452, 1.98, 0.015, 0.01).box(0, 0.965, 0.452, 1.98, 0.008, 0.01);
  for (const z of [-0.3, 0.3]) b.rod([0.74, 0.1, z], [0.74, 0.42, z], 0.014, 0.014, 4);
}
// a string of bulbs under the front of the umbrella
function bulbs(b, y, z) {
  b.ink([1, 0.8, 0.42], F.bulb);
  for (const x of [-0.8, -0.27, 0.27, 0.8])
    b.loft(
      [
        [0.012, y - 0.02],
        [0.045, y - 0.07],
        [0.045, y - 0.12],
        [0.01, y - 0.16],
      ],
      7,
      x,
      0,
      z,
    );
  b.ink(0x15171a, F.plastic).rod([-1.0, y + 0.03, z], [1.0, y + 0.03, z], 0.008, 0.008, 3);
}
export const MODELS = {
  // main road lamp: tapered column, long arm over the road, short arm over the pavement
  lamp: (b) => {
    b.ink(0x6f7577, F.metal).loft(
      [
        [0.2, 0],
        [0.2, 0.05],
        [0.12, 0.1],
        [0.11, 1.1],
        [0.09, 1.15],
        [0.055, 9.2],
      ],
      8,
    );
    b.rod([0, 9.1, 0], [0, 9.75, 1.0], 0.05, 0.045, 5).rod([0, 9.75, 1.0], [0, 9.95, 2.5], 0.045, 0.04, 5);
    b.rod([0, 5.2, 0], [0, 5.55, -1.1], 0.035, 0.03, 5);
    b.ink(0x8c9294, F.metal).box(0, 9.9, 2.85, 0.32, 0.1, 0.85).box(0, 5.5, -1.3, 0.2, 0.07, 0.5);
    b.ink([1, 0.86, 0.66], F.lamp).box(0, 9.87, 2.88, 0.24, 0.03, 0.66).box(0, 5.47, -1.32, 0.15, 0.03, 0.38);
    b.ink(0x59605f, F.paint).box(0, 0.7, -0.11, 0.16, 0.36, 0.05);
  },
  lampG: (b) => {
    b.ink(0x23282a, F.metal)
      .loft(
        [
          [0.14, 0],
          [0.12, 0.25],
          [0.05, 0.4],
          [0.04, 3.3],
        ],
        7,
      )
      .loft(
        [
          [0.3, 3.62],
          [0.05, 3.76],
        ],
        10,
      );
    b.ink([1, 0.84, 0.6], F.lamp).loft(
      [
        [0.07, 3.3],
        [0.12, 3.36],
        [0.15, 3.6],
        [0.1, 3.63],
      ],
      8,
    );
  },
  // the concrete power pole, square and tapered, with two steel crossarms; its small fittings are a model of their own, for close range
  pole: (b) => {
    b.ink(0x9a968c, F.concrete).box(0, 0, 0, 0.3, 11.2, 0.3, 0.62);
    b.ink(0x5d6264, F.metal).box(0, 10.5, 0, 0.1, 0.12, 2.3).box(0, 9.5, 0.1, 0.09, 0.1, 1.5);
    b.ink(0x5a2f1c, F.plastic);
    for (const z of [-1.05, -0.4, 0.4, 1.05]) b.rod([0, 10.6, z], [0, 10.9, z], 0.07, 0.03, 4);
    b.ink(0xd9b11c, F.paint).box(0, 1.1, 0.0, 0.31, 0.5, 0.31, 0.98);
    b.ink(0x8b9092, F.metal).box(0, 5.1, 0.24, 0.42, 0.55, 0.2);
  },
  poleKit: (b) => {
    b.ink(0x5a2f1c, F.plastic);
    for (const z of [-1.05, -0.4, 0.4, 1.05])
      b.loft(
        [
          [0.05, 10.62],
          [0.11, 10.67],
          [0.05, 10.72],
          [0.1, 10.79],
          [0.03, 10.9],
        ],
        6,
        0,
        0,
        z,
      );
    for (const z of [-0.45, 0.0, 0.45, 0.8])
      b.loft(
        [
          [0.05, 9.6],
          [0.08, 9.66],
          [0.03, 9.78],
        ],
        6,
        0,
        0,
        z + 0.1,
      );
    b.ink(0x77746c, F.concrete).box(0, 0, 0, 0.36, 0.25, 0.36);
    b.ink(0x5d6264, F.metal)
      .box(0, 7.7, 0.2, 0.07, 0.95, 0.09)
      .box(0.05, 6.2, 0.22, 0.3, 0.34, 0.16)
      .box(0, 8.05, 0.3, 0.12, 0.03, 0.35);
    b.ink(0x2c2e30, F.plastic).box(-0.3, 5.9, 0.1, 0.24, 0.42, 0.16).rod([0.2, 0, 0.08], [0.14, 6.2, 0.08], 0.035, 0.035, 5);
    // splice boxes slung in the bundle, and hanks of spare cable tied to the pole
    b.ink(0x17181a, F.plastic)
      .rod([0.5, 7.75, 0.32], [1.05, 7.72, 0.33], 0.09, 0.09, 6)
      .rod([-1.2, 7.9, 0.33], [-0.75, 7.88, 0.32], 0.07, 0.07, 6);
    for (const [x, y, z, r0] of [
      [0.05, 7.0, 0.33, 0.34],
      [-0.1, 6.85, 0.36, 0.28],
      [0.42, 7.3, 0.35, 0.24],
    ])
      for (let i = 0; i < 9; i++) {
        const A = (i / 9) * 6.2832,
          B = ((i + 1) / 9) * 6.2832;
        b.rod([x + Math.cos(A) * r0, y + Math.sin(A) * r0, z], [x + Math.cos(B) * r0, y + Math.sin(B) * r0, z], 0.022, 0.022, 3);
      }
  },
  // two transformers on a platform between
  trafo: (b) => {
    b.ink(0x6a6f70, F.metal)
      .box(0, 7.0, 0.55, 2.1, 0.12, 0.7)
      .rod([-0.6, 6.1, 0.1], [-0.6, 7.0, 0.8], 0.04, 0.04, 4)
      .rod([0.6, 6.1, 0.1], [0.6, 7.0, 0.8], 0.04, 0.04, 4);
    for (const x of [-0.62, 0.5]) {
      b.ink(0x8f9698, F.paint).loft(
        [
          [0.36, 7.12],
          [0.38, 7.2],
          [0.38, 8.1],
          [0.33, 8.18],
          [0.02, 8.2],
        ],
        12,
        x,
        0,
        0.55,
      );
      for (let i = 0; i < 6; i++) b.box(x + Math.cos(i * 1.05) * 0.41, 7.25, 0.55 + Math.sin(i * 1.05) * 0.41, 0.07, 0.75, 0.07);
      b.ink(0x5a2f1c, F.plastic);
      for (const u of [-0.15, 0.15])
        b.loft(
          [
            [0.05, 8.18],
            [0.07, 8.26],
            [0.04, 8.32],
            [0.06, 8.38],
            [0.02, 8.46],
          ],
          6,
          x + u,
          0,
          0.55,
        );
    }
    b.ink(0x6a6f70, F.metal).box(0, 6.0, 0.5, 0.5, 0.8, 0.3);
  },
  // the green-white tube lights of the sois
  tubeLight: (b) => {
    b.ink(0x777c7e, F.metal).rod([0, 7.2, 0.1], [0, 7.55, 1.5], 0.025, 0.025, 5).box(0, 7.5, 1.75, 0.18, 0.07, 0.9);
    b.ink([0.92, 1, 0.86], F.lamp).box(0, 7.46, 1.75, 0.09, 0.04, 0.8);
  },
  signal: (b) => {
    for (let i = 0; i < 5; i++)
      b.ink(i % 2 ? 0xe8e8e4 : 0x141516, F.paint).loft(
        [
          [0.075, i * 0.42],
          [0.075, i * 0.42 + 0.42],
        ],
        8,
      );
    b.ink(0x7b8183, F.metal)
      .loft(
        [
          [0.07, 2.1],
          [0.06, 6.3],
        ],
        8,
      )
      .rod([0, 6.1, 0], [0, 6.35, 5.8], 0.06, 0.04, 6)
      .rod([0, 4.6, 0], [0, 6.2, 1.7], 0.025, 0.025, 4);
    signalHead(b, -0.1, 2.55, 0.32);
    signalHead(b, -0.1, 5.2, 3.0);
    signalHead(b, -0.1, 5.24, 5.5);
    countdown(b, -0.1, 5.85, 4.3);
    b.ink(0x33383a, F.paint).box(0.05, 0.9, -0.35, 0.45, 1.1, 0.4);
  },
  signal2: (b) => {
    b.ink(0x141516, F.paint).loft(
      [
        [0.07, 0],
        [0.06, 3.9],
      ],
      8,
    );
    signalHead(b, -0.1, 2.75, 0);
  },
  gantry: (b) => {
    b.ink(0x868d90, F.metal).loft(
      [
        [0.3, 0],
        [0.3, 0.06],
        [0.17, 0.1],
        [0.13, 7.6],
      ],
      10,
    );
    for (const y of [6.0, 7.3]) b.rod([0, y, 0], [0, y, 6.7], 0.07, 0.06, 6);
    for (let i = 0; i < 6; i++) b.rod([0, i % 2 ? 6.0 : 7.3, 0.6 + i], [0, i % 2 ? 7.3 : 6.0, 1.6 + i], 0.028, 0.028, 4);
    b.ink(0x9aa0a2, F.metal).box(-0.1, 5.72, 4.3, 0.04, 1.86, 4.9);
    face(b, -0.13, 6.65, 4.3, 4.85, 1.8, 1, F.guide);
  },
  sign: (b) => {
    b.ink(0xd9dbda, F.paint).loft(
      [
        [0.03, 0],
        [0.03, 2.95],
      ],
      6,
    );
    b.ink(0x9aa0a2, F.metal).box(-0.02, 2.25, 0, 0.015, 0.62, 0.62);
    face(b, -0.035, 2.56, 0, 0.62, 0.62, 1, F.plate);
  },
  name: (b) => {
    b.ink(0x2f3436, F.metal).loft(
      [
        [0.045, 0],
        [0.04, 2.7],
      ],
      6,
    );
    b.ink(0x0d3a7c, F.paint).box(0, 2.2, 0, 1.6, 0.42, 0.05);
    face(b, 0, 2.41, 0.03, 1.56, 0.39, 2, F.name);
    face(b, 0, 2.41, -0.03, 1.56, 0.39, 3, F.name);
  },
  shelter: (b) => {
    const st = 0x5e6668;
    b.ink(st, F.metal);
    for (const x of [-2.6, -0.9, 0.9, 2.6])
      b.box(x, 0, -0.7, 0.09, 2.55, 0.09).rod([x, 2.5, -0.7], [x, 2.75, 0.95], 0.045, 0.03, 4);
    b.ink(0xb9c4c6, F.metal);
    const P = b.P,
      R = [
        [-1.0, 2.52],
        [-0.4, 2.68],
        [0.4, 2.8],
        [1.1, 2.82],
      ];
    for (let i = 0; i < 3; i++)
      b.quad(P(-3, R[i][1], R[i][0]), P(-3, R[i + 1][1], R[i + 1][0]), P(3, R[i + 1][1], R[i + 1][0]), P(3, R[i][1], R[i][0]));
    b.ink(st, F.metal).box(0, 2.78, 1.1, 6, 0.1, 0.05);
    b.ink([0.9, 0.95, 1], F.lamp).box(0, 2.6, 0, 4.6, 0.04, 0.08);
    b.ink([0.12, 0.13, 0.14], F.glass).box(-0.0, 0.3, -0.74, 5.1, 1.9, 0.03);
    b.ink(0xc7cccd, F.metal).box(-0.6, 0.44, -0.35, 3.2, 0.05, 0.42);
    for (const x of [-2, -0.6, 0.8]) b.box(x, 0, -0.35, 0.06, 0.44, 0.3);
    face(b, 1.75, 1.35, -0.7, 1.2, 1.5, 2, F.route);
    b.ink(0x2b3032, F.metal).box(-2.9, 0.1, 0.1, 0.16, 2.3, 1.3);
    face(b, -2.815, 1.3, 0.1, 1.14, 2.1, 0, F.poster);
    face(b, -2.985, 1.3, 0.1, 1.14, 2.1, 1, F.poster);
  },
  totem: (b) => {
    b.ink(0x1d2123, F.metal).box(0, 0, 0, 0.2, 2.7, 1.3).box(0, 0, 0, 0.34, 0.12, 1.4);
    face(b, 0.105, 1.45, 0, 1.12, 2.2, 0, F.poster);
    face(b, -0.105, 1.45, 0, 1.12, 2.2, 1, F.poster);
  },
  bin: (b) => {
    const wheelie = (x, c) => {
      b.ink(c, F.plastic).box(x, 0.12, 0, 0.44, 0.78, 0.48, 1.12).box(x, 0.9, -0.02, 0.54, 0.09, 0.6, 0.94);
      b.ink(0x111213, F.plastic).rod([x - 0.24, 0.12, -0.24], [x + 0.24, 0.12, -0.24], 0.1, 0.1, 7);
    };
    wheelie(-0.32, W);
    wheelie(0.32, 0x2163a5);
    b.ink(0x15171a, F.plastic)
      .loft(
        [
          [0.24, 0],
          [0.33, 0.2],
          [0.26, 0.45],
          [0.05, 0.58],
        ],
        7,
        0.95,
        0,
        0.1,
      )
      .loft(
        [
          [0.2, 0],
          [0.27, 0.16],
          [0.2, 0.36],
          [0.04, 0.46],
        ],
        7,
        1.36,
        0,
        -0.1,
      );
  },
  cabinet: (b) => {
    b.ink(0x8a8f8e, F.concrete).box(0, 0, 0, 1.25, 0.16, 0.55);
    b.ink(W, F.paint).box(0, 0.16, 0, 1.15, 1.35, 0.45).box(0, 1.51, 0, 1.22, 0.06, 0.52);
    b.ink(0x3b4143, F.metal).box(0, 0.24, 0.226, 0.02, 1.2, 0.01).box(0.1, 0.8, 0.24, 0.03, 0.16, 0.03);
    face(b, -0.3, 1.0, 0.236, 0.34, 0.5, 2, F.board);
  },
  planter: (b) => {
    b.ink(W, F.concrete).loft(
      [
        [0.3, 0],
        [0.4, 0.5],
        [0.45, 0.52],
        [0.45, 0.58],
        [0.37, 0.58],
        [0.36, 0.5],
      ],
      10,
    );
    b.ink(0x2a1d12, F.concrete).loft(
      [
        [0.37, 0.5],
        [0, 0.52],
      ],
      10,
    );
    // a fountain of long leaves, the outer ones hanging over the rim
    const r = rnd(17),
      V = (...q) => new THREE.Vector3(...q);
    for (let i = 0; i < 46; i++) {
      const t = i / 46,
        a = i * 2.39996,
        out = 0.62 - 0.42 * t + r() * 0.1,
        top = 0.72 + 0.95 * t + r() * 0.16,
        w = 0.03 + r() * 0.03,
        c = Math.cos(a),
        s = Math.sin(a),
        P = (d, y, k) => V(c * d - s * k, y, s * d + c * k),
        x0 = 0.05 + r() * 0.12;
      b.ink([0x2f4a1c, 0x44682a, 0x5f8434, 0x7f9a45, 0x3a5a2c][Math.floor(r() * 5)], F.leaf);
      b.quad(P(x0, 0.5, -w * 0.5), P(x0, 0.5, w * 0.5), P(out * 0.7, top, w), P(out * 0.7, top, -w));
      b.tri(P(out * 0.7, top, -w), P(out * 0.7, top, w), P(out * 1.25, top - 0.1 - 0.35 * (1 - t), 0));
    }
  },
  // a clipped bush: small leaves all over a ball, darker towards the stem
  shrub: (b) => {
    b.ink(W, F.concrete).box(0, 0, 0, 0.62, 0.5, 0.62, 1.12).ink(0x2a1d12, F.concrete).box(0, 0.47, 0, 0.6, 0.035, 0.6);
    const r = rnd(29);
    b.ink(0x16240c, F.leaf).loft(
      [
        [0.1, 0.5],
        [0.34, 0.75],
        [0.36, 1.05],
        [0.12, 1.3],
        [0, 1.31],
      ],
      7,
    );
    for (let i = 0; i < 84; i++) {
      const y = 1 - (i / 84) * 1.72,
        a = i * 2.39996,
        q = Math.sqrt(1 - y * y),
        R = 0.35 + r() * 0.12,
        n = V(Math.cos(a) * q, y, Math.sin(a) * q),
        c = V(0, 0.98, 0).addScaledVector(n, R),
        side = V(-Math.sin(a), 0, Math.cos(a)),
        up = n.clone().cross(side),
        k = r() * TAU,
        w = side
          .clone()
          .multiplyScalar(Math.cos(k))
          .addScaledVector(up, Math.sin(k))
          .multiplyScalar(0.09)
          .addScaledVector(n, 0.05 * r()),
        u = side
          .multiplyScalar(-Math.sin(k))
          .addScaledVector(up, Math.cos(k))
          .multiplyScalar(0.05 + r() * 0.025);
      b.ink([0x2c4a18, 0x3f6424, 0x567d2e, 0x7a9a3c, i % 9 ? 0x35561f : 0x7a3a22][Math.floor(r() * 5)], F.leaf);
      const t = c.clone().sub(w),
        e = c.clone().add(w);
      b.quad(t, c.clone().add(u), e, c.clone().sub(u), [n, n, n, n]);
    }
  },
  car: (b) => car(b, SEDAN),
  carKit: (b) => carKit(b, SEDAN),
  carFar: (b) => carFar(b, -2.0, 1.55, [-1.4, -0.8, 0.1, 0.86], 1.37),
  pickup: (b) => car(b, PICKUP),
  pickupKit: (b) => carKit(b, PICKUP),
  pickupFar: (b) => carFar(b, -2.5, 1.9, [-0.55, -0.42, 0.45, 1.05], 1.68),
  // the guard's booth at a gate: windows all round, a lamp inside, a folding chair out in front
  booth: (b) => {
    b.ink(0x8d8f8c, F.concrete).box(0, 0, 0, 1.6, 0.14, 1.6);
    b.ink(W, F.paint).box(0, 0.14, 0, 1.3, 0.86, 1.3);
    b.ink([0.55, 0.5, 0.4], F.glass).box(0, 1.0, 0, 1.24, 0.95, 1.24);
    b.ink(W, F.paint).box(0, 1.95, 0, 1.3, 0.22, 1.3).box(0, 2.17, 0, 1.75, 0.09, 1.75);
    b.ink(0xd9dcdb, F.metal);
    for (const x of [-0.63, 0, 0.63])
      for (const z of [-0.63, 0.63]) b.box(x, 1.0, z, 0.05, 0.95, 0.05).box(z, 1.0, x, 0.05, 0.95, 0.05);
    b.ink([1, 0.96, 0.85], F.lamp).box(0, 1.9, 0, 0.7, 0.04, 0.1);
    b.ink(0x24458a, F.plastic).box(0.25, 0.42, 1.05, 0.42, 0.04, 0.4).box(0.25, 0.46, 0.87, 0.42, 0.42, 0.03);
    b.ink(0x9aa0a2, F.metal);
    for (const x of [0.07, 0.43])
      b.rod([x, 0, 1.22], [x, 0.44, 0.88], 0.011, 0.011, 4).rod([x, 0, 0.88], [x, 0.44, 1.22], 0.011, 0.011, 4);
    b.ink(0xd8301c, F.plastic).loft(
      [
        [0.17, 0],
        [0.05, 0.62],
        [0, 0.62],
      ],
      8,
      -0.95,
      0,
      1.0,
    );
    b.ink(0xe8641a, F.plastic).loft(
      [
        [0.09, 0.14],
        [0.09, 0.62],
        [0.03, 0.68],
      ],
      8,
      -0.85,
      0,
      -0.2,
    );
  },
  // steel water tanks on a plinth, with their pump
  tank: (b) => {
    b.ink(0x8f8c84, F.concrete).box(0, 0, 0, 2.7, 0.22, 1.35);
    for (const x of [-0.65, 0.68]) {
      b.ink(x < 0 ? 0xc3c9cc : W, x < 0 ? F.metal : F.plastic).loft(
        [
          [0.52, 0.3],
          [0.55, 0.72],
          [0.52, 0.76],
          [0.55, 1.2],
          [0.52, 1.24],
          [0.54, 1.68],
          [0.36, 1.9],
          [0.17, 1.95],
          [0.17, 2.02],
          [0, 2.02],
        ],
        11,
        x,
        0,
        -0.05,
      );
      b.ink(0x5c6164, F.metal);
      for (let i = 0; i < 4; i++)
        b.box(x + Math.cos(i * 1.57 + 0.78) * 0.42, 0.2, -0.05 + Math.sin(i * 1.57 + 0.78) * 0.42, 0.06, 0.14, 0.06);
      b.ink(0x3f6fae, F.plastic).rod([x + 0.3, 0.42, 0.42], [x + 0.3, 0.42, 0.62], 0.025, 0.025, 5);
    }
    b.ink(0x3f6fae, F.plastic)
      .rod([-0.35, 0.42, 0.62], [0.98, 0.42, 0.62], 0.025, 0.025, 5)
      .rod([0.98, 0.42, 0.62], [0.98, 2.3, 0.62], 0.025, 0.025, 5);
    b.ink(0x2356a0, F.paint).box(0.25, 0.22, 0.52, 0.42, 0.34, 0.26);
  },
  // outdoor units of the air conditioning on an angle-iron stand, two rows
  aircon: (b) => {
    b.ink(0x6f7577, F.metal);
    for (const x of [-1.45, 0, 1.45]) for (const z of [-0.2, 0.2]) b.box(x, 0, z, 0.05, 1.72, 0.05);
    for (const y of [0.22, 1.02]) {
      b.ink(0x6f7577, F.metal)
        .box(0, y - 0.05, 0.2, 2.95, 0.05, 0.05)
        .box(0, y - 0.05, -0.2, 2.95, 0.05, 0.05);
      for (const x of [-0.98, 0, 0.98]) {
        b.ink([0xd9d9d2, 0xc9c8be, 0xe2e1da][Math.round(x + y * 2 + 1) % 3], F.paint).box(x, y, 0, 0.86, 0.62, 0.34);
        b.ink(0x1b1e20, F.metal);
        const c = V(x - 0.12, y + 0.31, 0.176);
        for (let i = 0; i < 12; i++) {
          const p = (k) => V(c.x + Math.cos((k / 12) * TAU) * 0.25, c.y + Math.sin((k / 12) * TAU) * 0.25, c.z);
          b.tri(c, p(i), p(i + 1));
        }
        b.ink(0x8c9294, F.metal);
        for (let i = 0; i < 5; i++) b.box(x - 0.12, y + 0.1 + i * 0.1, 0.182, 0.48, 0.012, 0.01);
        b.ink(0x33383a, F.plastic).box(x + 0.31, y + 0.12, 0.176, 0.13, 0.34, 0.008);
        b.ink(0xe8e4d8, F.cloth).rod([x + 0.36, y + 0.1, -0.16], [x + 0.36, y + 0.8, -0.3], 0.03, 0.03, 4);
      }
    }
  },
  // what stands behind a kitchen: plastic crates, rice sacks, gas bottles, a pallet
  crates: (b) => {
    const r = rnd(5),
      C = [0xb02318, 0x1f4f9a, 0x2f7a3a, 0xd9a21a, W];
    for (const [x, z, n] of [
      [-0.95, -0.1, 4],
      [-0.5, -0.12, 3],
      [-0.05, -0.08, 5],
      [-0.72, 0.35, 2],
    ])
      for (let k = 0; k < n; k++) {
        const c = C[Math.floor(r() * 5)],
          j = (r() - 0.5) * 0.05,
          y = k * 0.27;
        b.ink(c, F.plastic).box(x + j, y, z, 0.42, 0.255, 0.32, 1.04);
        b.ink(0x0f1011, F.plastic);
        for (let i = 0; i < 3; i++) {
          const h = y + 0.05 + i * 0.066,
            q = z + 0.164;
          b.quad(V(x + j - 0.17, h, q), V(x + j + 0.17, h, q), V(x + j + 0.17, h + 0.03, q), V(x + j - 0.17, h + 0.03, q));
        }
      }
    b.ink(0x9c7b52, F.concrete);
    for (let i = 0; i < 5; i++) b.box(0.88, 0.1, -0.36 + i * 0.18, 1.0, 0.025, 0.12);
    for (const x of [0.45, 0.88, 1.31]) b.box(x, 0, 0, 0.08, 0.1, 0.84);
    b.ink(0xe2dfd2, F.cloth);
    for (const [x, y, z] of [
      [0.65, 0.13, 0],
      [1.1, 0.13, 0.05],
      [0.85, 0.32, 0],
    ])
      hull(
        b,
        [
          [x - 0.28, y + 0.08, 0.2, 0.05],
          [x - 0.15, y + 0.1, 0.33, 0.1],
          [x + 0.15, y + 0.1, 0.33, 0.1],
          [x + 0.28, y + 0.08, 0.2, 0.05],
        ],
        6,
      );
    for (const [x, z, c] of [
      [1.5, -0.25, 0x3f8a46],
      [1.52, 0.12, 0xc07a1c],
    ])
      b.ink(c, F.metal).loft(
        [
          [0.17, 0.03],
          [0.18, 0.2],
          [0.18, 0.55],
          [0.1, 0.68],
          [0.09, 0.8],
          [0, 0.8],
        ],
        9,
        x,
        0,
        z,
      );
  },
  // wheeled bins of the city and the bags beside them
  skip: (b) => {
    for (const [x, t] of [
      [-0.95, 0.05],
      [0.1, -0.06],
    ]) {
      b.push().move(x, 0, 0).turn(t);
      b.ink(0x1f5a34, F.plastic)
        .box(0, 0.16, 0, 0.92, 0.78, 0.72, 1.14)
        .ink(0x17452a, F.plastic)
        .box(0, 0.94, 0, 1.1, 0.07, 0.88);
      b.ink(0x0f1011, F.plastic);
      for (const u of [-0.36, 0.36]) for (const z of [-0.26, 0.26]) b.box(u, 0, z, 0.14, 0.16, 0.06);
      b.ink(0xd9c21a, F.paint).box(0, 0.5, 0.385, 0.5, 0.16, 0.01);
      b.pop();
    }
    const r = rnd(3);
    for (let i = 0; i < 8; i++)
      b.ink([0x0c0d0e, 0x15171a, 0x0c0d0e, 0x2a4a7a][i % 4], F.plastic).loft(
        [
          [0.16, 0],
          [0.27 + r() * 0.06, 0.14],
          [0.2, 0.34],
          [0.04, 0.46],
          [0.07, 0.54],
        ],
        6,
        0.95 + r() * 0.95,
        i > 5 ? 0.3 : 0,
        (r() - 0.5) * 0.9,
      );
    b.ink(0xb08a5c, F.concrete).box(-1.75, 0, 0.1, 0.5, 0.34, 0.4).box(-1.7, 0.34, 0.1, 0.4, 0.26, 0.32);
  },
  bench: (b) => {
    b.ink(0x4c5254, F.metal);
    for (const x of [-0.75, 0.75]) b.box(x, 0, 0, 0.07, 0.42, 0.45).box(x, 0.42, -0.2, 0.06, 0.42, 0.06);
    b.ink(0x8a5a34, F.paint);
    for (let i = 0; i < 4; i++) b.box(0, 0.42, -0.16 + i * 0.125, 1.8, 0.04, 0.1);
    for (let i = 0; i < 2; i++) b.box(0, 0.6 + i * 0.13, -0.24, 1.8, 0.1, 0.035);
  },
  // Three sorts of food cart, all on a steel body with a board front and back. First the charcoal grill: skewers over the embers.
  cart: (b) => {
    trolley(b);
    b.ink(0x24272a, F.metal).box(0.34, 0.97, 0.08, 1.0, 0.16, 0.42, 1.08);
    b.ink([1, 0.2, 0.03], F.ember).box(0.34, 1.115, 0.08, 0.98, 0.012, 0.4);
    for (let i = 0; i < 9; i++)
      b.ink([0x8a3d14, 0xb5651d, 0x6d2a12][i % 3], F.plastic)
        .box(-0.06 + i * 0.1, 1.16, 0.12, 0.05, 0.035, 0.3)
        .ink(0xd9bd84, F.paint)
        .box(-0.06 + i * 0.1, 1.17, 0.38, 0.01, 0.01, 0.24);
    b.ink(0x9aa0a2, F.metal).box(-0.52, 0.97, 0, 0.72, 0.03, 0.62);
    b.ink(0, F.food).box(-0.52, 1.0, 0.1, 0.66, 0.05, 0.34).box(-0.52, 1.0, -0.2, 0.62, 0.12, 0.14);
    b.ink(0x3f8a46, F.metal).loft(
      [
        [0.17, 0.05],
        [0.17, 0.5],
        [0.06, 0.6],
      ],
      8,
      1.18,
      0,
      -0.25,
    );
    umbrella(b, 0.12, -0.38, 2.35, 1.45, 8);
    bulbs(b, 1.88, 0.5);
    b.ink(0xd8482a, F.plastic).box(1.2, 0, 0.32, 0.4, 0.34, 0.36).ink(0xe9e6dc, F.plastic).box(1.2, 0.34, 0.32, 0.42, 0.06, 0.38);
    b.ink(0x3a6fb5, F.plastic).box(-1.24, 0, 0.1, 0.42, 0.3, 0.5, 1.12);
  },
  cartKit: (b) => {
    trolleyKit(b);
    for (let i = 0; i < 6; i++)
      b.ink([0xe8e2cf, 0xd6d2c0][i % 2], F.glass).box(-0.82 + i * 0.07, 1.55 - (i % 3) * 0.05, 0.42, 0.055, 0.2, 0.02);
    b.ink(0x9aa0a2, F.metal)
      .rod([-0.9, 1.78, 0.42], [-0.35, 1.78, 0.42], 0.008, 0.008, 3)
      .rod([0.9, 1.1, 0.2], [1.02, 1.42, 0.2], 0.01, 0.01, 3);
    for (const [x, c] of [
      [-0.78, 0xb3170f],
      [-0.68, 0xd99a1a],
      [-0.58, 0x3b1a10],
      [-0.48, 0x2d6a24],
    ])
      b.ink(c, F.plastic).loft(
        [
          [0.035, 1.12],
          [0.035, 1.26],
          [0.012, 1.3],
          [0.01, 1.34],
        ],
        7,
        x,
        0,
        -0.2,
      );
    b.ink(0x5b3416, F.concrete).box(1.2, 0.4, 0.32, 0.26, 0.09, 0.22, 0.7);
  },
  // the noodle cart: a roof on four posts, a steaming two-part kettle, a glass case, bowls
  cartN: (b) => {
    trolley(b);
    b.ink(0x8f9698, F.metal);
    for (const x of [-0.92, 0.92]) for (const z of [-0.4, 0.4]) b.box(x, 0.95, z, 0.035, 1.25, 0.035);
    b.ink(0xc9ced0, F.metal)
      .loft(
        [
          [0.27, 0.9],
          [0.28, 1.2],
          [0.3, 1.21],
          [0.3, 1.24],
        ],
        14,
        0.55,
        0,
        0.05,
      )
      .ink(0x7a4a22, F.food)
      .loft(
        [
          [0.27, 1.2],
          [0, 1.2],
        ],
        12,
        0.55,
        0,
        0.05,
      );
    b.ink(0xd4d8da, F.metal).loft(
      [
        [0.15, 1.22],
        [0.12, 1.3],
        [0.02, 1.33],
      ],
      10,
      0.63,
      0,
      0.05,
    );
    b.ink(0xb9bec0, F.metal).box(-0.36, 1.62, 0.06, 1.02, 0.025, 0.6);
    for (const x of [-0.86, 0.14]) for (const z of [-0.22, 0.34]) b.box(x, 0.97, z, 0.022, 0.65, 0.022);
    b.ink(0, F.food)
      .box(-0.36, 0.98, 0.06, 0.94, 0.13, 0.5)
      .ink(0xe9cf7a, F.plastic)
      .box(-0.55, 1.28, 0.02, 0.42, 0.08, 0.34, 0.8)
      .ink(0xf1eee2, F.plastic)
      .box(-0.08, 1.28, 0.02, 0.34, 0.07, 0.34, 0.8);
    b.ink(0xb9bec0, F.metal).box(-0.36, 1.25, 0.06, 0.98, 0.015, 0.5);
    // the roof: striped tarpaulin, sagging a little, with a board along the front
    b.ink(W, F.cloth);
    const y = (u, w) => 2.3 - 0.1 * w * w - 0.05 * Math.sin(u * 6.28) ** 2;
    for (let i = 0; i < 6; i++)
      for (const w of [-1, 0]) {
        const p = (u, v) => V(-1.2 + u * 2.4, y(u, v), v * 0.72);
        b.quad(p(i / 6, w), p((i + 1) / 6, w), p((i + 1) / 6, w + 1), p(i / 6, w + 1), null, [
          [i / 2, 0],
          [(i + 1) / 2, 0],
          [(i + 1) / 2, 0],
          [i / 2, 0],
        ]);
      }
    b.ink(0xe9e5d6, F.paint).box(0, 1.93, 0.73, 2.3, 0.3, 0.025);
    face(b, 0, 2.08, 0.75, 1.0, 0.3, 2, F.stall);
    b.ink([0.9, 1, 0.94], F.lamp).box(0.05, 1.98, 0.2, 1.2, 0.035, 0.05);
    b.ink(0x3f8a46, F.metal).loft(
      [
        [0.17, 0.05],
        [0.17, 0.5],
        [0.06, 0.6],
      ],
      8,
      1.18,
      0,
      -0.2,
    );
    b.ink(0xc8ccce, F.metal)
      .loft(
        [
          [0.22, 0],
          [0.24, 0.3],
        ],
        10,
        -1.25,
        0,
        0.1,
      )
      .ink(0x2d5f8c, F.plastic)
      .loft(
        [
          [0.235, 0.24],
          [0, 0.24],
        ],
        10,
        -1.25,
        0,
        0.1,
      );
  },
  cartNKit: (b) => {
    trolleyKit(b);
    for (let k = 0; k < 2; k++)
      for (let i = 0; i < 5; i++) bowl(b, -0.72 + k * 0.22, 1.645 + i * 0.035, 0.05, 0.09, k ? 0xdfe6ea : 0xf2eee2);
    for (let i = 0; i < 4; i++)
      b.ink([0xb8431c, 0xc7762e][i % 2], F.plastic).loft(
        [
          [0.02, 1.42],
          [0.07, 1.5],
          [0.05, 1.62],
          [0.01, 1.7],
        ],
        7,
        -0.1 + i * 0.12,
        0,
        0.3,
      ); // roast ducks on hooks
    for (const [x, c] of [
      [0.22, 0xb3170f],
      [0.3, 0xe8e2cf],
      [0.22, 0x2b1712],
    ])
      b.ink(c, F.plastic).loft(
        [
          [0.035, 0.97],
          [0.035, 1.12],
          [0.03, 1.13],
        ],
        7,
        x,
        0,
        c === 0x2b1712 ? 0.3 : 0.38,
      );
    for (let i = 0; i < 7; i++)
      b.ink([0x2f7a2c, 0x4a9a3a, 0x86b03a][i % 3], F.leaf).box(-0.7 + i * 0.1, 1.36, 0.06 + 0.06 * (i % 2), 0.1, 0.09, 0.16, 0.5);
    b.ink(0x8f9698, F.metal).rod([0.72, 1.24, 0.12], [0.95, 1.6, 0.2], 0.01, 0.01, 4);
  },
  // fresh fruit and juice: a glass box of ice with the fruit laid out in rows
  cartF: (b) => {
    trolley(b);
    b.ink(0xdfeaf0, F.plastic).box(-0.1, 0.97, 0, 1.62, 0.1, 0.68);
    const row = (x, c, w, h, d, n, m = F.plastic) => {
      for (let i = 0; i < n; i++) b.ink(c, m).box(x, 1.07, -0.24 + (i * 0.48) / (n - 1), w, h, d, 0.62);
    };
    row(-0.78, 0xc62a22, 0.19, 0.16, 0.13, 4); // watermelon
    row(-0.54, 0xe2a81c, 0.17, 0.17, 0.12, 4); // pineapple
    row(-0.3, 0xe07a1a, 0.18, 0.12, 0.13, 4); // papaya
    row(-0.06, 0xf0c83a, 0.16, 0.12, 0.12, 4); // mango
    row(0.18, 0x9cc24a, 0.16, 0.15, 0.13, 4); // guava
    row(0.42, 0xd8e2c8, 0.18, 0.12, 0.13, 4); // rose apple
    b.ink(0xa9afb1, F.metal);
    for (const x of [-0.9, 0.7]) for (const z of [-0.34, 0.34]) b.box(x, 0.97, z, 0.022, 0.52, 0.022);
    b.box(-0.1, 1.48, 0, 1.64, 0.025, 0.72);
    b.ink(0xe2851c, F.plastic);
    for (let i = 0; i < 5; i++)
      b.loft(
        [
          [0.03, 1.505],
          [0.075, 1.57],
          [0.04, 1.63],
          [0, 1.64],
        ],
        6,
        -0.75 + i * 0.16,
        0,
        0.12 * (i % 2),
      );
    b.ink(0x3f7f2a, F.plastic).loft(
      [
        [0.06, 1.505],
        [0.15, 1.6],
        [0.06, 1.74],
        [0, 1.75],
      ],
      9,
      0.36,
      0,
      0,
    );
    umbrella(b, 0.0, -0.42, 2.4, 1.4, 8);
    bulbs(b, 1.92, 0.42);
    b.ink(0xe9ebe8, F.plastic)
      .box(1.25, 0, 0.1, 0.62, 0.42, 0.42)
      .ink(0x2f6fae, F.plastic)
      .box(1.25, 0.42, 0.1, 0.65, 0.07, 0.45, 0.95);
  },
  cartFKit: (b) => {
    trolleyKit(b);
    for (let i = 0; i < 8; i++)
      b.ink([0xf1efe6, 0xdfe9d8, 0xf6e2d6][i % 3], F.glass).box(-0.8 + i * 0.075, 1.24 - (i % 2) * 0.03, 0.4, 0.06, 0.22, 0.02);
    b.ink(0xe8e8e4, F.plastic)
      .box(0.8, 0.97, 0.15, 0.2, 0.06, 0.24)
      .ink(0x9aa0a2, F.metal)
      .box(0.8, 1.03, 0.15, 0.22, 0.015, 0.26);
    for (let i = 0; i < 6; i++)
      b.ink([0xf4f4ee, 0xe07a1a][i % 2], F.plastic).loft(
        [
          [0.03, 1.505],
          [0.04, 1.62],
        ],
        7,
        0.56 + (i % 3) * 0.08,
        0,
        -0.1 + 0.1 * Math.floor(i / 3),
      );
    b.ink(0x6d3d1a, F.paint).box(0.8, 0.97, -0.18, 0.24, 0.03, 0.3).ink(0xc9ced0, F.metal).box(0.8, 1.0, -0.2, 0.02, 0.012, 0.26);
  },
  // folding tables and plastic stools under a second umbrella
  stools: (b) => {
    table(b, -0.75, 0);
    table(b, 0.85, 0.15);
    const C = [0xc8281e, 0xc8281e, 0x1f5fae, 0xc8281e, 0xd8a21a, 0x1f5fae, 0xc8281e, 0x1c8a50];
    [
      [-1.05, 0.55],
      [-0.45, 0.6],
      [-1.0, -0.6],
      [-0.4, -0.55],
      [0.55, 0.75],
      [1.15, 0.7],
      [0.6, -0.45],
      [1.2, -0.4],
    ].forEach(([x, z], i) => stool(b, x, z, C[i]));
    b.ink(0xc8281e, F.plastic);
    for (let i = 0; i < 5; i++) b.box(1.75, i * 0.1, -0.5, 0.3 - i * 0.004, 0.09, 0.3);
    umbrella(b, 0.05, 0, 2.3, 1.5, 8);
  },
  stoolsKit: (b) => {
    for (const [x, z] of [
      [-0.95, 0.12],
      [-0.55, -0.1],
      [0.65, 0.3],
      [1.1, 0.05],
    ]) {
      bowl(b, x, 0.725, z);
      b.ink(0x7a4a22, F.food).loft(
        [
          [0.07, 0.775],
          [0, 0.778],
        ],
        7,
        x,
        0,
        z,
      );
      b.ink(0xc8a878, F.paint)
        .rod([x - 0.05, 0.8, z + 0.03], [x + 0.16, 0.82, z + 0.06], 0.005, 0.004, 3)
        .rod([x - 0.05, 0.8, z + 0.05], [x + 0.16, 0.82, z + 0.08], 0.005, 0.004, 3);
    }
    for (const [x, z, c] of [
      [-0.72, 0.22, 0xd9812a],
      [0.9, 0.36, 0x7a2a16],
      [0.78, -0.02, 0xe8f0f2],
    ])
      b.ink(c, F.glass).loft(
        [
          [0.03, 0.725],
          [0.038, 0.86],
        ],
        7,
        x,
        0,
        z,
      );
    b.ink(0xb9bec0, F.metal);
    for (let i = 0; i < 8; i++)
      b.rod([0.05, 2.27, 0], [0.05 + Math.cos((i / 8) * TAU) * 1.42, 1.89, Math.sin((i / 8) * TAU) * 1.42], 0.008, 0.006, 3);
  },
  scooters: (b) => parked((i, x, z, t) => scooter(b, x, z, t, PARKED[i] || W, i === 3 ? 0x1f9a4d : i === 1 ? -1 : 0)),
  scootersKit: (b) => parked((i, x, z, t) => scooterKit(b, x, z, t, HELMET[i])),
  // motorbike taxi rank: numbered board, bench, orange vests on a rail, waiting bikes
  rank: (b) => {
    waiting((i, x, z, t) => scooter(b, x, z, t, [0x1d2022, 0xb81c1c, 0x2257a6, 0x1d2022][i], i === 2 ? -1 : 0));
    b.ink(0x5a6164, F.metal)
      .rod([1.7, 0, -0.5], [1.7, 2.3, -0.5], 0.03, 0.03, 5)
      .rod([3.1, 0, -0.5], [3.1, 2.3, -0.5], 0.03, 0.03, 5)
      .rod([1.7, 1.55, -0.5], [3.1, 1.55, -0.5], 0.015, 0.015, 4);
    for (let i = 0; i < 4; i++)
      b.ink(0xf07a10, F.plastic)
        .box(1.9 + i * 0.32, 0.98, -0.5, 0.28, 0.42, 0.09, 0.94)
        .box(1.9 + i * 0.32, 1.4, -0.5, 0.26, 0.14, 0.08, 0.55)
        .ink(0xe8e6da, F.plastic)
        .box(1.9 + i * 0.32, 1.14, -0.5, 0.285, 0.05, 0.095);
    b.ink(0xf2f3ef, F.paint).box(2.4, 1.75, -0.5, 1.4, 0.55, 0.04).ink(0xc21c16, F.paint).box(2.4, 2.14, -0.475, 1.4, 0.16, 0.02);
    b.ink(0x33383a, F.paint);
    for (let i = 0; i < 4; i++) b.box(2.0 + (i % 2) * 0.72, 1.98 - Math.floor(i / 2) * 0.12, -0.477, 0.55, 0.05, 0.008);
    b.ink(0x86623c, F.paint)
      .box(2.4, 0.4, -0.2, 1.3, 0.05, 0.36)
      .box(1.9, 0, -0.2, 0.06, 0.4, 0.3)
      .box(2.9, 0, -0.2, 0.06, 0.4, 0.3);
    umbrella(b, 2.4, 0.3, 2.5, 1.35, 8, F.cloth, [0.75, 0.2, 0.02]);
  },
  rankKit: (b) => waiting((i, x, z, t) => scooterKit(b, x, z, t, HELMET[(i * 3 + 1) % 5])),
  aboard: (b) => {
    const P = b.P;
    for (const s of [1, -1]) {
      b.ink(W, F.board).quad(
        P(-0.3, 0.04, s * 0.26),
        P(0.3, 0.04, s * 0.26),
        P(0.3, 0.98, s * 0.03),
        P(-0.3, 0.98, s * 0.03),
        null,
        s > 0
          ? [
              [0, 0],
              [1, 0],
              [1, 1],
              [0, 1],
            ]
          : [
              [1, 0],
              [0, 0],
              [0, 1],
              [1, 1],
            ],
      );
      b.ink(0x4a2f1a, F.paint)
        .rod([-0.3, 0, s * 0.27], [-0.3, 1.02, s * 0.025], 0.02, 0.02, 4)
        .rod([0.3, 0, s * 0.27], [0.3, 1.02, s * 0.025], 0.02, 0.02, 4);
    }
  },
  // a phone booth nobody has cleaned for years: steel frame, one pane left at the back, the set still hanging there
  phone: (b) => {
    b.ink(0x8f8c84, F.concrete).box(0, 0, 0, 0.98, 0.1, 0.98);
    b.ink(0x27527e, F.paint).box(0, 2.16, 0, 1.0, 0.2, 1.0, 0.94);
    for (const x of [-0.43, 0.43]) for (const z of [-0.43, 0.43]) b.box(x, 0.1, z, 0.045, 2.08, 0.045);
    for (const y of [0.42, 1.12]) for (const x of [-0.43, 0.43]) b.box(x, y, 0, 0.03, 0.035, 0.86);
    b.box(0, 0.42, -0.43, 0.86, 0.035, 0.03).box(0, 1.12, -0.43, 0.86, 0.035, 0.03);
    b.ink([0.02, 0.025, 0.03], F.glass).box(0, 1.16, -0.43, 0.84, 0.98, 0.012);
    b.ink(0xaab0b2, F.metal).box(0.02, 1.0, -0.34, 0.36, 0.56, 0.14).box(0, 0.94, -0.28, 0.6, 0.025, 0.3);
    b.ink(0x15171a, F.plastic)
      .box(-0.1, 1.12, -0.25, 0.06, 0.24, 0.06)
      .ink(0x2a6a9a, F.paint)
      .box(0.09, 1.36, -0.265, 0.17, 0.12, 0.01);
    b.ink(0x0d0e10, F.plastic).rod([-0.1, 1.12, -0.24], [0.02, 0.98, -0.2], 0.008, 0.008, 4);
    b.ink([0.85, 0.95, 1], F.lamp).box(0, 2.13, 0, 0.6, 0.03, 0.16);
  },
  cone: (b) => {
    for (const [x, z] of [
      [0, 0],
      [1.3, 0.1],
      [2.6, -0.05],
    ]) {
      b.ink(0xe2510f, F.plastic)
        .box(x, 0, z, 0.36, 0.04, 0.36)
        .loft(
          [
            [0.14, 0.04],
            [0.1, 0.28],
          ],
          8,
          x,
          0,
          z,
        )
        .loft(
          [
            [0.075, 0.43],
            [0.035, 0.7],
          ],
          8,
          x,
          0,
          z,
        );
      b.ink(0xf0f0ec, F.plastic).loft(
        [
          [0.1, 0.28],
          [0.075, 0.43],
        ],
        8,
        x,
        0,
        z,
      );
    }
    b.ink(0xf0f0ec, F.paint)
      .rod([0, 0.66, 0], [1.3, 0.66, 0.1], 0.02, 0.02, 4)
      .rod([1.3, 0.66, 0.1], [2.6, 0.66, -0.05], 0.02, 0.02, 4);
  },
  bollard: (b) =>
    b
      .ink(0x32383a, F.metal)
      .loft(
        [
          [0.09, 0],
          [0.09, 0.04],
          [0.055, 0.07],
          [0.05, 0.78],
          [0.065, 0.8],
          [0.06, 0.86],
          [0.02, 0.9],
        ],
        8,
      )
      .ink(0xd8dad6, F.paint)
      .loft(
        [
          [0.056, 0.62],
          [0.055, 0.7],
        ],
        8,
      ),
  hydrant: (b) =>
    b
      .ink(0xb3160f, F.paint)
      .loft(
        [
          [0.16, 0],
          [0.12, 0.06],
          [0.1, 0.1],
          [0.1, 0.62],
          [0.14, 0.64],
          [0.13, 0.72],
          [0.03, 0.84],
        ],
        9,
      )
      .rod([-0.22, 0.48, 0], [0.22, 0.48, 0], 0.06, 0.06, 7)
      .rod([0, 0.44, 0], [0, 0.44, 0.24], 0.075, 0.075, 7),
  postbox: (b) =>
    b
      .ink(0xb3160f, F.paint)
      .box(0, 0.25, 0, 0.5, 1.05, 0.42)
      .loft(
        [
          [0.28, 1.3],
          [0.2, 1.42],
          [0.02, 1.46],
        ],
        10,
      )
      .ink(0x15171a, F.paint)
      .box(0, 1.08, 0.212, 0.34, 0.04, 0.01)
      .ink(0xf2ede0, F.paint)
      .box(0, 0.7, 0.212, 0.3, 0.24, 0.01),
  atm: (b) => {
    b.ink(0x2a5bb0, F.paint).box(0, 0, 0, 1.0, 2.25, 0.85);
    b.ink(0x14181c, F.plastic)
      .box(0, 0.75, 0.42, 0.72, 0.95, 0.04)
      .ink([0.5, 0.75, 1], F.bulb)
      .box(-0.05, 1.3, 0.445, 0.34, 0.26, 0.01)
      .ink([0.8, 0.9, 1], F.lamp)
      .box(0, 1.95, 0.43, 0.9, 0.2, 0.02);
  },
  // spirit house: tiled plinth, white pillar, gilded little hall with red roof, garlands, incense, offerings
  spirit: (b) => {
    b.ink(0xd8d2c2, F.concrete).box(0, 0, 0, 2.4, 0.3, 2.4).box(0, 0.3, 0, 1.9, 0.12, 1.9);
    b.ink(0xf1ede2, F.paint)
      .loft(
        [
          [0.36, 0.42],
          [0.3, 0.55],
          [0.2, 0.62],
          [0.17, 1.2],
          [0.3, 1.35],
          [0.52, 1.42],
        ],
        8,
      )
      .box(0, 1.42, 0, 1.15, 0.08, 1.15);
    b.ink(W, F.gold).box(0, 1.5, 0, 0.66, 0.5, 0.56);
    for (const x of [-0.42, 0.42]) for (const z of [-0.42, 0.42]) b.box(x, 1.5, z, 0.06, 0.55, 0.06).ink(W, F.gold);
    const P = b.P;
    [
      [0.62, 0.55, 2.05, 0.42],
      [0.48, 0.42, 2.3, 0.4],
      [0.32, 0.3, 2.5, 0.42],
    ].forEach(([l, w, y, h], i) => {
      b.ink(i % 2 ? 0x1f6b3c : 0xb03018, F.paint);
      for (const s of [1, -1]) b.quad(P(-l, y, s * w), P(l, y, s * w), P(l * 0.92, y + h, 0), P(-l * 0.92, y + h, 0));
      b.ink(W, F.gold);
      for (const s of [1, -1]) {
        b.tri(P(s * l * 0.96, y, w), P(s * l * 0.96, y, -w), P(s * l * 0.96, y + h, 0));
        b.rod([s * l * 0.92, y + h, 0], [s * l * 1.12, y + h + 0.16, 0], 0.025, 0.008, 4);
      }
    });
    b.ink(W, F.gold).loft(
      [
        [0.07, 2.85],
        [0.1, 2.95],
        [0.04, 3.1],
        [0.05, 3.2],
        [0.01, 3.6],
      ],
      6,
    );
    // garlands of marigold and jasmine, coloured ribbons
    for (let i = 0; i < 3; i++)
      b.ink([0xf2a30c, 0xf6f1e2, 0xd6246a][i], F.plastic).loft(
        [
          [0.21 + i * 0.012, 0.7 + i * 0.13],
          [0.25 + i * 0.012, 0.76 + i * 0.13],
          [0.21 + i * 0.012, 0.82 + i * 0.13],
        ],
        9,
      );
    b.ink(0xc9a24a, F.metal).loft(
      [
        [0.06, 0.42],
        [0.11, 0.6],
        [0.1, 0.6],
      ],
      8,
      0,
      0,
      0.75,
    );
    b.ink(0xd23a1a, F.bulb);
    for (let i = 0; i < 5; i++) b.box((i - 2) * 0.025, 0.86, 0.75 + (i % 2) * 0.02, 0.008, 0.02, 0.008);
    b.ink(0xc8281e, F.plastic)
      .box(-0.4, 0.42, 0.7, 0.07, 0.2, 0.07)
      .box(-0.52, 0.42, 0.72, 0.07, 0.2, 0.07)
      .ink(0x86b03a, F.plastic)
      .box(0.42, 0.42, 0.7, 0.24, 0.12, 0.2);
    for (const [x, z] of [
      [-1.05, 1.05],
      [1.05, 1.05],
      [-1.05, -1.05],
      [1.05, -1.05],
    ])
      b.ink(0xb7552c, F.concrete)
        .loft(
          [
            [0.16, 0.3],
            [0.2, 0.55],
          ],
          8,
          x,
          0,
          z,
        )
        .ink(0x4c7a2a, F.leaf)
        .loft(
          [
            [0.18, 0.5],
            [0.32, 0.75],
            [0.05, 1.15],
          ],
          7,
          x,
          0,
          z,
        );
  },
};
