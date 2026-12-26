// Models that stand many times along the road and on the roofs. Local frame: x along the wall, y up, z out towards the street.
import { Vector3 } from 'three';
import { model } from '../../props.js';
import { H } from '../../hero/solid.js';
const PI = Math.PI;
const RED = 0xb00a06;
// a shade on a pole, eight ribs
const shade = (b, x, y, z, r, c) => b.ink(0x8a8d90, H.steel).rod([x, 0, z], [x, y + 0.45, z], 0.025, 0.025, 4).ink(c, H.cloth).loft([[r, y], [r * 0.55, y + 0.3], [0.03, y + 0.52]], 8, x, 0, z).loft([[r, y - 0.16], [r, y]], 8, x, 0, z); // prettier-ignore
// canvas from x0 to x1 and z0 (back) to z1, hung from y0 to y1, bellying between its ropes; stripes run with the slope
const canvas = (b, x0, x1, z0, z1, y0, y1, n, belly, hem = 0) => {
  const p = (i, t) => {
    const u = (i / n) * 4;
    return new Vector3(x0 + ((x1 - x0) * i) / n, y0 + (y1 - y0) * t - belly * (Math.sin((u % 1) * PI) * 0.7 + Math.sin(t * PI)), z0 + (z1 - z0) * t); // prettier-ignore
  };
  b.ink(0xffffff, H.cloth);
  for (let i = 0; i < n; i++) {
    const u0 = x0 + ((x1 - x0) * i) / n,
      u1 = x0 + ((x1 - x0) * (i + 1)) / n;
    for (const [t0, t1] of [[0, 0.5], [0.5, 1]]) b.quad(p(i, t1), p(i + 1, t1), p(i + 1, t0), p(i, t0), null, [[u0, 0], [u1, 0], [u1, 1], [u0, 1]]); // prettier-ignore
    if (!hem) continue;
    // scalloped edge in front
    const a = p(i, 1),
      c = p(i + 1, 1),
      d = c.clone().lerp(a, 0.2),
      e = c.clone().lerp(a, 0.8);
    ((d.y -= hem), (e.y -= hem));
    b.quad(e, d, c, a, null, [[u0, 0], [u1, 0], [u1, 1], [u0, 1]]); // prettier-ignore
  }
};
const bowl = (b, x, y, z, r = 0.09, c = 0xe8ecec) => b.ink(c, H.white).loft([[r * 0.5, y], [r, y + r * 0.7]], 7, x, 0, z); // prettier-ignore
const stool = (b, x, z, c = RED) => {
  b.ink(c, H.clean).loft([[0.15, 0.42], [0.155, 0.46], [0, 0.465]], 8, x, 0, z).loft([[0.152, 0.2], [0.148, 0.23]], 8, x, 0, z); // prettier-ignore
  for (const [u, v] of [[1, 1], [1, -1], [-1, 1], [-1, -1]]) b.rod([x + u * 0.13, 0, z + v * 0.13], [x + u * 0.095, 0.43, z + v * 0.095], 0.024, 0.03, 3); // prettier-ignore
};
// pasted bills: [x, y, colours], flat sheets with a head, a picture and two lines
const BILLS = [[0xd8c020, 0xb01810], [0xe8e0d0, 0x1f4a8a], [0xc82818, 0xf0e8d0], [0x2a7a4a, 0xf0e0a0], [0xe8e4dc, 0x9a1a4a], [0xd88a20, 0x201a18], [0x6aa8c8, 0xf4f0e4]]; // prettier-ignore
const bills = (b, L) =>
  L.forEach(([x, y, n], i) => {
    const [p, q] = BILLS[n],
      t = 0.014 + ((i * 7) % 5) * 0.004,
      sheet = (x, y, w, h, z) =>
        b.quad(V([x - w / 2, y, z]), V([x + w / 2, y, z]), V([x + w / 2, y + h, z]), V([x - w / 2, y + h, z]));
    b.ink(p, H.white);
    sheet(x, y, 0.44, 0.62, t);
    b.ink(q, H.white);
    for (const [u, v, w, h] of [[0, 0.42, 0.36, 0.12], [-0.08, 0.08, 0.18, 0.26], [0.12, 0.1, 0.1, 0.03], [0.12, 0.18, 0.1, 0.03]]) sheet(x + u, y + v, w, h, t + 0.006); // prettier-ignore
  });
export const GOODS = {
  // soup cart: glass case, two pots, gas bottle, a tube light under its little roof
  cart: [
    (b) => {
      b.ink(0xb8bcbe, H.steel).box(0, 0.42, 0, 1.9, 0.5, 0.72).box(0, 0.9, 0.42, 1.9, 0.04, 0.3).box(0, 2.02, 0, 2.1, 0.06, 1);
      b.ink(0xffffff, H.steel).box(0, 0.5, 0.37, 1.8, 0.34, 0.02).box(0, 2.08, 0.47, 2.1, 0.3, 0.05);
      for (const x of [-0.95, 0.95]) for (const z of [-0.36, 0.36]) b.ink(0x9a9ea0, H.steel).box(x, 0.9, z, 0.04, 1.14, 0.04);
      b.ink(0xbfe0d8, H.pane).box(-0.42, 0.94, 0.05, 0.96, 0.62, 0.5);
      b.ink(0xd8a04a, H.white).box(-0.6, 0.97, 0.05, 0.4, 0.14, 0.36).ink(0xb8402a, H.white).box(-0.2, 1.2, 0.05, 0.36, 0.2, 0.1);
      b.ink(0xc6cacc, H.steel).loft([[0.21, 0.92], [0.22, 1.3], [0.2, 1.32], [0, 1.36]], 12, 0.34).loft([[0.16, 0.92], [0.17, 1.2], [0, 1.23]], 10, 0.76); // prettier-ignore
      b.ink([1, 0.93, 0.76], H.neon).box(0, 1.95, 0.2, 1.5, 0.045, 0.05);
      b.ink(0x2a6a3a, H.steel).loft([[0.15, 0], [0.16, 0.55], [0.08, 0.68], [0, 0.7]], 8, 1.2, 0, -0.1); // prettier-ignore
      for (const x of [-0.6, 0.6]) b.push().move(x, 0.24, 0.3).tilt(PI / 2).ink(0x1c1c1e).loft([[0.24, -0.03], [0.24, 0.03]], 10).pop(); // prettier-ignore
      bowl(b, 0.05, 0.94, 0.45);
      bowl(b, 0.3, 0.94, 0.47);
      b.ink(0xd03020, H.white)
        .box(-0.6, 0.94, 0.46, 0.08, 0.2, 0.08)
        .ink(0xe0a020, H.white)
        .box(-0.48, 0.94, 0.46, 0.08, 0.2, 0.08);
    },
    {
      range: 230,
      max: 160,
      far: (b) =>
        b.ink(0xb8bcbe, H.steel).box(0, 0.42, 0, 1.9, 0.52, 0.72).box(0, 2.02, 0, 2.1, 0.06, 1).box(0.34, 0.94, 0, 0.4, 0.4, 0.4)
          .ink(0xffffff, H.steel).box(0, 0.5, 0.37, 1.8, 0.34, 0.02).ink([1, 0.93, 0.76], H.neon).box(0, 1.93, 0.3, 1.5, 0.09, 0.05), // prettier-ignore
    },
  ],
  // seafood on crushed ice under red and green tubes
  ice: [
    (b) => {
      b.ink(0xc4c8ca, H.steel).box(0, 0, 0, 3.2, 0.72, 1.1);
      b.ink(0xffffff, H.steel).box(0, 0.18, 0.56, 3.1, 0.46, 0.02);
      b.push().move(0, 0.74, 0).tilt(0.24).ink(0xe6f2f6, H.clean).box(0, 0, 0, 3.1, 0.14, 1.1);
      let n = 0;
      for (let x = -1.4; x < 1.45; x += 0.28)
        for (const z of [-0.34, 0, 0.34]) {
          const c = [0xd8432a, 0xe8824a, 0x9aa4a8, 0xc23018, 0x6f7a80, 0xe8c8a8][(n * 5 + Math.floor(n / 7)) % 6];
          b.ink(c, H.clean)
            .push()
            .move(x, 0.14, z)
            .turn(n * 1.7)
            .box(0, 0, 0, 0.27, 0.075, 0.1, 0.5)
            .pop();
          n++;
        }
      b.pop();
      for (const x of [-1.6, 1.6]) b.ink(0x9a9ea0, H.steel).box(x, 0, -0.5, 0.05, 2.5, 0.05).box(x, 0, 0.5, 0.05, 2.5, 0.05);
      b.ink([1, 0.16, 0.08], H.neon)
        .box(0, 2.12, 0.5, 3.1, 0.04, 0.04)
        .ink([0.25, 1, 0.45], H.neon)
        .box(0, 2.24, 0.5, 3.1, 0.04, 0.04);
      b.ink([1, 0.95, 0.85], H.neon).box(0, 2.3, 0, 2.6, 0.05, 0.06);
      b.ink(0xffffff, H.cloth).push().move(0, 2.5, 0.15).tilt(0.14).box(0, 0, 0, 3.6, 0.04, 2).pop();
    },
    {
      range: 300,
      max: 60,
      far: (b) =>
        b.ink(0xc4c8ca, H.steel).box(0, 0, 0, 3.2, 0.72, 1.1).ink(0xd8a890, H.clean).box(0, 0.74, 0, 3.1, 0.14, 1)
          .ink([1, 0.3, 0.12], H.neon).box(0, 2.14, 0.5, 3.1, 0.09, 0.05).ink([1, 0.95, 0.85], H.neon).box(0, 2.28, 0, 2.6, 0.08, 0.06)
          .ink(0xffffff, H.cloth).box(0, 2.48, 0.1, 3.6, 0.05, 1.95), // prettier-ignore
    },
  ],
  // folding table laid for supper, red stools round it
  table: [
    (b) => {
      b.ink(0xa8adb0, H.steel).box(0, 0.7, 0, 1.05, 0.03, 1.05);
      for (const s of [1, -1])
        b.rod([-0.42 * s, 0, 0.4], [0.42 * s, 0.7, 0.4], 0.014, 0.014, 3).rod(
          [-0.42 * s, 0, -0.4],
          [0.42 * s, 0.7, -0.4],
          0.014,
          0.014,
          3,
        );
      stool(b, 0.78, 0.1);
      stool(b, -0.8, -0.05);
      stool(b, 0.08, 0.82);
      stool(b, -0.1, -0.8);
      bowl(b, 0.28, 0.73, 0.05, 0.11);
      bowl(b, -0.3, 0.73, -0.1, 0.11);
      bowl(b, 0.02, 0.73, 0.3, 0.13, 0xd86a3a);
      bowl(b, 0, 0.73, -0.12, 0.17, 0xc8452a);
      b.ink(0x2f6a3c, H.glass)
        .box(0.2, 0.73, -0.32, 0.06, 0.26, 0.06)
        .ink(0xe86aa0, H.white)
        .box(-0.3, 0.73, 0.3, 0.12, 0.13, 0.12);
    },
    {
      range: 200,
      max: 300,
      near: 30,
      far: (b) => {
        b.ink(0xa8adb0, H.steel).box(0, 0.68, 0, 1.05, 0.05, 1.05).ink(0xd8c8b8, H.white).box(0, 0.73, 0, 0.6, 0.1, 0.6);
        for (const [x, z] of [[0.78, 0.1], [-0.8, -0.05], [0.08, 0.82], [-0.1, -0.8]]) b.ink(RED, H.steel).box(x, 0, z, 0.3, 0.46, 0.3, 0.8); // prettier-ignore
      },
    },
  ],
  // a canvas roof on four poles with a string of bulbs along its edge
  tent: [
    (b) => {
      for (const x of [-1.6, 1.6])
        for (const z of [-1.2, 1.2]) b.ink(0x9a9ea0, H.steel).box(x, 0, z, 0.05, z > 0 ? 2.35 : 2.75, 0.05);
      for (const x of [-1.6, 0, 1.6]) b.ink(0x9a9ea0, H.steel).rod([x, 2.76, -1.3], [x, 2.32, 1.3], 0.02, 0.02, 3);
      for (const [y, z] of [
        [2.74, -1.2],
        [2.35, 1.2],
      ])
        b.box(0, y - 0.05, z, 3.3, 0.04, 0.04);
      canvas(b, -1.78, 1.78, -1.42, 1.42, 2.84, 2.36, 12, 0.045, 0.19);
      for (let x = -1.5; x < 1.6; x += 0.5) b.ink([1, 0.78, 0.42], H.neon).loft([[0.045, 2.02], [0.05, 2.08], [0, 2.13]], 5, x, 0, 1.3); // prettier-ignore
    },
    {
      range: 260,
      max: 200,
      near: 42,
      far: (b) => {
        for (const x of [-1.6, 1.6])
          for (const z of [-1.2, 1.2]) b.ink(0x9a9ea0, H.steel).box(x, 0, z, 0.06, z > 0 ? 2.35 : 2.75, 0.06);
        canvas(b, -1.78, 1.78, -1.42, 1.42, 2.84, 2.3, 4, 0.03);
        b.ink([1, 0.78, 0.42], H.neon).box(0, 2.06, 1.3, 3.1, 0.035, 0.03);
      },
    },
  ],
  parasol: [(b) => shade(b, 0, 2.1, 0, 1.25, 0xffffff), { range: 220, max: 120 }],
  // fruit, sweets and dried goods heaped on a trestle
  heap: [
    (b) => {
      b.ink(0x8a6a46, H.white).box(0, 0.55, 0, 2, 0.06, 1);
      for (const x of [-0.9, 0.9]) b.box(x, 0, 0, 0.06, 0.55, 0.9);
      const C = [0xe8902a, 0xc8281a, 0xe8c83a, 0x5a9a34, 0xb8501c, 0xf0e2c0, 0x8a2a4a, 0xd8741c];
      for (let i = 0; i < 8; i++) {
        const x = -0.75 + (i % 4) * 0.5,
          z = i < 4 ? 0.24 : -0.24;
        b.ink(0x3a62a8, H.steel).box(x, 0.61, z, 0.44, 0.12, 0.42);
        b.ink(C[i], H.clean).loft([[0.24, 0.72], [0.2, 0.82], [0.1, 0.92], [0, 0.95]], 6, x, 0, z); // prettier-ignore
      }
      b.ink([1, 0.9, 0.7], H.neon)
        .box(0, 1.9, 0, 1.2, 0.04, 0.04)
        .ink(0x9a9ea0, H.steel)
        .box(-0.9, 0.6, -0.4, 0.04, 1.34, 0.04)
        .box(0.9, 0.6, -0.4, 0.04, 1.34, 0.04)
        .box(0, 1.92, -0.2, 1.84, 0.03, 0.44);
    },
    {
      range: 200,
      max: 140,
      near: 32,
      far: (b) => {
        b.ink(0x8a6a46, H.white).box(0, 0.5, 0, 2, 0.2, 1).ink([1, 0.9, 0.7], H.neon).box(0, 1.9, 0, 1.2, 0.08, 0.04);
        [0xe8902a, 0xc8281a, 0x5a9a34, 0xe8c83a].forEach((c, i) =>
          b.ink(c, H.clean).box(-0.75 + i * 0.5, 0.7, 0, 0.44, 0.24, 0.9, 0.7),
        );
      },
    },
  ],
  // paper lantern with gilt caps and a tassel; hangs from y = 0
  lantern: [
    (b) => {
      // the bulb glows through the paper: orange at the waist, dark red at the rims and along every other rib
      const R = [[0.12, -0.72, 0.3], [0.25, -0.65, 0.5], [0.34, -0.52, 0.95], [0.37, -0.4, 1.2], [0.34, -0.28, 0.9], [0.25, -0.15, 0.45], [0.12, -0.08, 0.25]]; // prettier-ignore
      const N = 18;
      for (let j = 0; j < R.length - 1; j++)
        for (let i = 0; i < N; i++) {
          const q = ((R[j][2] + R[j + 1][2]) / 2) * (i % 2 ? 0.72 : 1.05),
            c = (k, t) => [R[k][0] * Math.cos((t / N) * 2 * PI), R[k][1], -R[k][0] * Math.sin((t / N) * 2 * PI)];
          b.ink([q, q * q * 0.1, q * q * 0.02], H.lamp).quad(V(c(j, i)), V(c(j, i + 1)), V(c(j + 1, i + 1)), V(c(j + 1, i)));
        }
      b.ink(0xe8b040, H.gold).loft([[0.13, -0.09], [0.13, -0.02], [0, -0.02]], 8).loft([[0, -0.8], [0.13, -0.79], [0.13, -0.71]], 8); // prettier-ignore
      b.ink(0xd8a020, H.white).box(0, -1.15, 0, 0.05, 0.36, 0.05, 1.6);
    },
    {
      range: 520,
      max: 1100,
      near: 28,
      shade: false,
      far: (b) => b.ink([0.85, 0.075, 0.015], H.lamp).loft([[0.12, -0.72], [0.35, -0.42]], 6).ink([0.6, 0.03, 0.008], H.lamp).loft([[0.35, -0.42], [0.12, -0.08]], 6), // prettier-ignore
    },
  ],
  // front of a gold shop: red posts and lintel, gilt beading, trays of chains under strong light
  gold: [
    (b) => {
      b.ink(0x9a0a08, H.clean)
        .box(-2.02, 0, 0.12, 0.26, 3.6, 0.24)
        .box(2.02, 0, 0.12, 0.26, 3.6, 0.24)
        .box(0, 2.95, 0.12, 4.2, 0.65, 0.24);
      b.ink(0xe8b040, H.gold)
        .box(0, 2.9, 0.26, 4.2, 0.07, 0.06)
        .box(0, 3.56, 0.26, 4.2, 0.07, 0.06)
        .box(-1.87, 0, 0.26, 0.05, 2.9, 0.05)
        .box(1.87, 0, 0.26, 0.05, 2.9, 0.05);
      b.ink([0.42, 0.03, 0.015], H.led).quad(...[[-1.84, 0.95, 0.02], [1.84, 0.95, 0.02], [1.84, 2.9, 0.02], [-1.84, 2.9, 0.02]].map((p) => V(p))); // prettier-ignore
      // chains on red velvet: each a loop with a charm at the bottom, thicker towards the lower shelves
      for (let r = 0; r < 4; r++)
        for (let i = 0; i < 13; i++) {
          const x = -1.68 + i * 0.28,
            y = 2.76 - r * 0.45,
            t = 0.011 + r * 0.004,
            e = 0.8 + 0.35 * ((i * 7 + r * 3) % 3);
          b.ink([e, 0.6 * e, 0.13 * e], H.led);
          b.rod([x - 0.1, y, 0.07], [x - 0.065, y - 0.22, 0.07], t, t, 3).rod(
            [x + 0.1, y, 0.07],
            [x + 0.065, y - 0.22, 0.07],
            t,
            t,
            3,
          );
          b.rod([x - 0.065, y - 0.22, 0.07], [x, y - 0.3, 0.07], t, t * 1.3, 3).rod(
            [x + 0.065, y - 0.22, 0.07],
            [x, y - 0.3, 0.07],
            t,
            t * 1.3,
            3,
          );
          if ((i + r) % 2) b.box(x, y - 0.38, 0.07, 0.07, 0.08, 0.03);
        }
      for (let r = 1; r < 4; r++) b.ink(0xe8b040, H.gold).box(0, 2.79 - r * 0.45, 0.05, 3.68, 0.025, 0.1);
      b.ink(0x7a0806, H.clean)
        .box(0, 0, 0.3, 3.7, 0.5, 0.5)
        .ink(0xe8b040, H.gold)
        .box(0, 0.5, 0.3, 3.7, 0.04, 0.54)
        .ink([0.5, 0.05, 0.02], H.led)
        .box(0, 0.54, 0.28, 3.56, 0.02, 0.42)
        .ink(0xe8b040, H.gold)
        .box(0, 0.8, 0.52, 3.7, 0.03, 0.03)
        .box(0, 0.8, 0.08, 3.7, 0.03, 0.03);
      for (let i = 0; i < 22; i++)
        for (const z of [0.18, 0.36]) b.ink([1.1, 0.68, 0.18], H.led).box(-1.68 + i * 0.16, 0.56, z, 0.09, 0.05, 0.09, 0.6);
      b.ink(0xd8f0ea, H.pane).box(0, 0.54, 0.525, 3.68, 0.26, 0.01);
      b.ink([1, 0.85, 0.6], H.neon).box(0, 2.82, 0.3, 3.6, 0.05, 0.06);
    },
    {
      range: 330,
      max: 140,
      near: 32,
      far: (b) => {
        b.ink(0x9a0a08, H.clean)
          .box(-2.02, 0, 0.12, 0.26, 3.6, 0.24)
          .box(2.02, 0, 0.12, 0.26, 3.6, 0.24)
          .box(0, 2.95, 0.12, 4.2, 0.65, 0.24);
        b.ink([0.62, 0.2, 0.05], H.led)
          .box(0, 0.95, 0.02, 3.7, 1.95, 0.05)
          .ink([0.6, 0.3, 0.09], H.led)
          .box(0, 0.5, 0.3, 3.6, 0.1, 0.45);
        b.ink(0x7a0806, H.clean).box(0, 0, 0.3, 3.7, 0.5, 0.5);
      },
    },
  ],
  // ---- roofs ----
  // shed of old iron with a lamp in its window
  shed: [
    (b) => {
      b.ink(0xffffff, H.sheet).box(0, 0, 0, 3.6, 2.3, 2.6);
      b.ink(0x9a958a, H.sheet).push().move(0, 2.3, 0).tilt(0.1).box(0, 0, 0.1, 4.1, 0.05, 3.2).pop();
      b.ink([1, 0.72, 0.38], H.lamp)
        .box(-0.7, 0.95, 1.3, 1.1, 0.75, 0.03)
        .ink([0.9, 0.62, 0.34], H.lamp)
        .box(1.8, 0.9, 0.2, 0.03, 0.8, 1);
      b.ink(0x5a4a3a, H.white)
        .box(0.9, 0, 1.3, 0.75, 1.95, 0.04)
        .ink([0.86, 1, 0.94], H.neon)
        .box(0.1, 2.12, 1.42, 1, 0.05, 0.05);
    },
    { range: 700, max: 320 },
  ],
  tank: [
    (b) => {
      for (const x of [-0.5, 0.5]) for (const z of [-0.5, 0.5]) b.ink(0x6a6d70, H.steel).box(x, 0, z, 0.07, 1.4, 0.07);
      b.ink(0xffffff, H.metal).box(0, 1.4, 0, 1.3, 0.06, 1.3).loft([[0.62, 1.46], [0.64, 1.5], [0.64, 3], [0.5, 3.2], [0.12, 3.3], [0, 3.3]], 10); // prettier-ignore
    },
    {
      range: 520,
      max: 320,
      near: 110,
      far: (b) => b.ink(0x6a6d70, H.steel).box(0, 0, 0, 1, 1.4, 1).ink(0xffffff, H.metal).loft([[0.64, 1.46], [0.64, 3], [0, 3.3]], 6), // prettier-ignore
    },
  ],
  // a tube on a post: every roof with somebody still at work has one
  tube: [
    (b) => b.ink(0x7a7d80, H.steel).box(0, 0, 0, 0.05, 2.5, 0.05).ink(0xffffff, H.neon).box(0, 2.42, 0.14, 1.2, 0.07, 0.07), // prettier-ignore
    { range: 260, max: 500, shade: false },
  ],
  // eight metres of bulbs between two sticks
  bulbs: [
    (b) => {
      for (const x of [-4, 4]) b.ink(0x5a4a3a, H.white).box(x, 0, 0, 0.06, 2.9, 0.06);
      for (let i = 0; i <= 14; i++) {
        const t = i / 14,
          y = 2.8 - 1.9 * t * (1 - t);
        b.ink([1, 0.7, 0.34], H.neon).loft([[0.05, y - 0.12], [0.075, y - 0.04], [0, y + 0.04]], 4, -4 + 8 * t); // prettier-ignore
        if (i < 14) {
          const u = (i + 1) / 14;
          b.ink(0x1a1a1a).rod([-4 + 8 * t, y + 0.03, 0], [-4 + 8 * u, 2.83 - 1.9 * u * (1 - u), 0], 0.012, 0.012, 3);
        }
      }
    },
    {
      range: 260,
      max: 160,
      shade: false,
      near: 70,
      far: (b) => {
        b.ink([1, 0.7, 0.34], H.neon);
        for (let i = 0; i <= 14; i++) {
          const x = -4 + (8 * i) / 14,
            y = 2.76 - 1.9 * (i / 14) * (1 - i / 14);
          b.quad(...[[x - 0.07, y - 0.08, 0], [x + 0.07, y - 0.08, 0], [x + 0.07, y + 0.06, 0], [x - 0.07, y + 0.06, 0]].map(V)); // prettier-ignore
        }
      },
    },
  ],
  wash: [
    (b) => {
      for (const x of [-1.7, 1.7]) b.ink(0x8a8d90, H.steel).box(x, 0, 0, 0.05, 1.8, 0.05);
      b.box(0, 1.76, 0, 3.4, 0.025, 0.025);
      [0xe8e4d8, 0x4a78b8, 0xd84a4a, 0xf0d060, 0xffffff, 0x3a4a6a, 0xe8a0b8].forEach((c, i) => b.ink(c, H.white).box(-1.45 + i * 0.48, 1.76 - 0.7 - (i % 3) * 0.12, 0, 0.4, 0.7 + (i % 3) * 0.12, 0.02)); // prettier-ignore
    },
    { range: 260, max: 200 },
  ],
  // strip of patched canvas over a market lane, 3 m of it, 1 wide: stretched to the lane
  canopy: [
    (b) => {
      canvas(b, -1.6, 1.6, -0.5, 0.5, 2.98, 2.86, 8, 0.06);
      for (const x of [-1.5, 0.1]) b.ink(0x6a5a48, H.white).box(x, 2.8, 0, 0.05, 0.05, 1.02);
      b.ink([1, 0.82, 0.55], H.neon)
        .box(0.4, 2.62, 0, 0.7, 0.035, 0.012)
        .ink(0x2a2a2a, H.steel)
        .box(0.4, 2.66, 0, 0.74, 0.03, 0.02);
    },
    {
      range: 420,
      max: 420,
      near: 75,
      far: (b) => {
        canvas(b, -1.6, 1.6, -0.5, 0.5, 2.98, 2.86, 2, 0.05);
        b.ink([1, 0.82, 0.55], H.neon).box(0.4, 2.62, 0, 0.7, 0.04, 0.012);
      },
    },
  ],
  // sacks, boxes and bolts of cloth outside a shop in the lanes
  stock: [
    (b) => {
      const C = [0xb88a58, 0xc8a070, 0xa8743c, 0xd8c8a8, 0xffffff, 0x9a6a3a];
      let i = 0;
      for (const [x, y, z, l, h, w] of [[-0.6, 0, 0, 0.6, 0.45, 0.5], [0.05, 0, 0, 0.6, 0.45, 0.5], [0.7, 0, 0.04, 0.55, 0.6, 0.5], [-0.35, 0.45, 0, 0.6, 0.4, 0.46], [0.3, 0.45, -0.03, 0.5, 0.4, 0.46], [-0.1, 0.85, 0, 0.55, 0.4, 0.42]]) b.ink(C[i++], H.white).box(x, y, z, l, h, w); // prettier-ignore
    },
    { range: 110, max: 260 },
  ],
  // two-wheeled porter's cart, loaded
  barrow: [
    (b) => {
      b.ink(0xffffff, H.steel).box(0, 0.36, 0, 1.6, 0.06, 0.8);
      for (const z of [-0.36, 0.36]) b.rod([-0.8, 0.4, z], [-1.5, 0.95, z], 0.02, 0.02, 4);
      for (const z of [-0.44, 0.44]) b.push().move(0.1, 0.28, z).tilt(PI / 2).ink(0x1c1c1e).loft([[0.28, -0.03], [0.28, 0.03]], 10).pop(); // prettier-ignore
      b.ink(0xb88a58, H.white).box(-0.3, 0.42, 0, 0.7, 0.5, 0.7).box(0.4, 0.42, 0, 0.6, 0.6, 0.7).box(0, 0.98, 0, 0.8, 0.4, 0.6);
    },
    { range: 130, max: 90 },
  ],
  // on bare walls: down pipes and meters,
  pipes: [
    (b) => {
      bills(b, [
        [-0.42, 1.2, 0],
        [-0.38, 1.9, 5],
        [0.3, 2.2, 3],
        [1.75, 1.15, 4],
        [1.8, 1.85, 2],
      ]);
      b.ink(0x7a8288, H.pipe)
        .rod([-0.9, 0, 0.09], [-0.9, 6.5, 0.09], 0.055, 0.055, 6)
        .rod([-0.72, 0, 0.08], [-0.72, 5.2, 0.08], 0.035, 0.035, 5);
      for (let i = 0; i < 4; i++)
        b.ink(0xb8bcbe, H.steel)
          .box(0.1 + i * 0.34, 1.55, 0.08, 0.26, 0.36, 0.16)
          .ink(0x20282a, H.glass)
          .box(0.1 + i * 0.34, 1.68, 0.165, 0.16, 0.14, 0.01);
      b.ink(0x4a4f52, H.steel)
        .box(0.6, 1.98, 0.05, 1.5, 0.06, 0.06)
        .rod([1.4, 2, 0.05], [1.4, 6.2, 0.05], 0.02, 0.02, 4)
        .rod([0.2, 0, 0.05], [0.2, 1.55, 0.05], 0.025, 0.025, 4);
      b.ink(0x3a6a9a, H.steel).box(-0.2, 0, 0.2, 0.42, 0.62, 0.36).ink([1, 0.8, 0.5], H.neon).box(0.6, 3.1, 0.1, 0.6, 0.06, 0.08);
    },
    { range: 90, max: 80 },
  ],
  // bills over plants in tins and old jars
  pots: [
    (b) => {
      bills(b, [
        [-1.1, 1.1, 0],
        [-0.6, 1.25, 1],
        [-0.08, 1.02, 2],
        [0.42, 1.2, 3],
        [0.95, 1.06, 4],
        [-0.85, 1.92, 5],
        [0.2, 1.9, 6],
      ]);
      [
        [-0.9, 0.24, 0x8a4a2c],
        [-0.4, 0.18, 0xffffff],
        [0.05, 0.26, 0x4a5a6a],
        [0.55, 0.2, 0x9a5a34],
        [1, 0.22, 0xffffff],
      ].forEach(([x, r, c], i) => {
        b.ink(c, H.clean).loft([[r * 0.75, 0], [r, r * 1.5], [r * 0.85, r * 1.5]], 8, x, 0, 0.32); // prettier-ignore
        for (let j = 0; j < 7; j++) {
          const t = j * 2.4 + i,
            l = 0.3 + ((j * 5) % 3) * 0.14;
          b.ink(j % 2 ? 0x2f6a2c : 0x4a8a3a, H.white).rod(
            [x, r * 1.4, 0.32],
            [x + Math.cos(t) * l * 0.7, r * 1.5 + l * 1.3, 0.32 + Math.sin(t) * l * 0.55],
            0.05,
            0.012,
            3,
          );
        }
      });
    },
    {
      range: 75,
      max: 70,
      near: 30,
      far: (b) => {
        for (const [x, r, c] of [[-0.9, 0.24, 0x8a4a2c], [-0.4, 0.18, 0xffffff], [0.05, 0.26, 0x4a5a6a], [0.55, 0.2, 0x9a5a34], [1, 0.22, 0xffffff]])
          b.ink(c, H.clean).loft([[r * 0.75, 0], [r, r * 1.5]], 5, x, 0, 0.32).ink(0x3a7a33, H.white).loft([[0.05, r * 1.4], [r * 1.2, r * 1.5 + 0.35], [0, r * 1.5 + 0.7]], 5, x, 0, 0.32); // prettier-ignore
        for (const [x, y, n] of [[-1.1, 1.1, 0], [-0.6, 1.25, 1], [-0.08, 1.02, 2], [0.42, 1.2, 3], [0.95, 1.06, 4]]) b.ink(BILLS[n][0], H.white).quad(V([x - 0.22, y, 0.02]), V([x + 0.22, y, 0.02]), V([x + 0.22, y + 0.62, 0.02]), V([x - 0.22, y + 0.62, 0.02])); // prettier-ignore
      },
    },
  ],
  // urn full of incense, with its smoulder
  urn: [
    (b) => {
      b.ink(0xc08a30, H.gold).loft([[0.3, 0], [0.22, 0.3], [0.5, 0.7], [0.55, 0.95], [0.5, 1], [0, 0.98]], 12); // prettier-ignore
      for (let i = 0; i < 14; i++) b.ink([1, 0.22, 0.05], H.neon).box(Math.cos(i * 2.4) * 0.09 * Math.sqrt(i), 1.38, Math.sin(i * 2.4) * 0.09 * Math.sqrt(i), 0.018, 0.03, 0.018).ink(0xa87848).box(Math.cos(i * 2.4) * 0.09 * Math.sqrt(i), 0.98, Math.sin(i * 2.4) * 0.09 * Math.sqrt(i), 0.012, 0.4, 0.012); // prettier-ignore
    },
    { range: 160, max: 20 },
  ],
};
const V = ([x, y, z]) => new Vector3(x, y, z);
// put('cart', east, north, height, { a, color, s }) once the kit knows the models
export function shelf(k) {
  const P = {};
  for (const n in GOODS) {
    const [f, o] = GOODS[n];
    P[n] = k.prop('yw-' + n, f, { near: 60, ...o, far: o.far && model(o.far) });
  }
  return (n, x, y, h, o) => P[n](x, y, h, o);
}
