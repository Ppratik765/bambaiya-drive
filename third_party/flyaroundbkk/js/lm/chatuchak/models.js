// Small things of the market that are repeated: [shape, how far they are seen, casts a shadow]. Local axes: x along, y up, front to +z.
// White in the shape takes the tint of the copy, black a second tint made from its seed (skin.js).
import { S } from './skin.js';
const TINT = 0xffffff,
  ODD = 0x000000,
  POLE = 0x8d8d8a;
const quad = (m, w, h, x = 0, y = 0, z = 0) =>
  m.poly([[x - w / 2, y, z], [x + w / 2, y, z], [x + w / 2, y + h, z], [x - w / 2, y + h, z]], [[0, 0], [w, 0], [w, h], [0, h]]); // prettier-ignore
export const MODELS = {
  // cooling unit on its bracket, from afar and from near
  ac: [(m) => m.ink(TINT, S.box).panel(0, 0).box(0, 0.12, 0, 0.88, 0.62, 0.34), 820],
  acNear: [
    (m) => {
      m.ink(TINT, S.box).panel(0, 0);
      m.box(0, 0.12, 0, 0.88, 0.62, 0.34);
      m.ink(0x777777, S.steel).box(-0.3, 0, 0, 0.05, 0.12, 0.5).box(0.3, 0, 0, 0.05, 0.12, 0.5);
      m.ink(0xb8b4aa, S.paint).rod([0.47, 0.2, -0.1], [0.62, -0.3, -0.1], 0.03, 0.03, 4);
      m.ink(TINT, S.box).panel(1, 0);
      quad(m, 0.88, 0.62, 0, 0.12, 0.175);
    },
    46,
  ],
  // things left on roofs
  junk: [
    (m) => {
      m.ink(TINT, S.paint).panel(0.4, 0).box(0, 0, 0, 0.7, 0.34, 0.5);
      m.ink(ODD, S.paint).box(0.5, 0, 0.1, 0.4, 0.2, 0.8);
    },
    330,
  ],
  // square tent on four legs, 3 m
  tent: [
    (m) => {
      m.ink(TINT, S.canvas, ODD).panel(0, 0);
      m.loft([[1, 2.35], [0.62, 2.78], [0.02, 3.35]], [[1.5, 1.5], [1.5, -1.5], [-1.5, -1.5], [-1.5, 1.5]]); // prettier-ignore
      for (let i = 0; i < 4; i++) {
        quad(m.turn(Math.PI / 2), 3, 0.24, 0, 2.12, 1.5);
      }
      m.ink(POLE, S.steel);
      for (const x of [-1.46, 1.46]) for (const z of [-1.46, 1.46]) m.rod([x, 0, z], [x, 2.36, z], 0.025, 0.025, 4);
    },
    1000,
    true,
  ],
  // the big umbrella of a street stall
  umbrella: [
    (m) => {
      const n = 8,
        P = (i, r, y) => [Math.cos((i / n) * 6.2832) * r, y, -Math.sin((i / n) * 6.2832) * r];
      for (let i = 0; i < n; i++) {
        m.ink(i % 2 ? TINT : ODD, S.canvas).panel(0, 0);
        m.poly([P(i, 1.3, 2.1), P(i + 1, 1.3, 2.1), P(i + 1, 0.7, 2.42), P(i, 0.7, 2.42)]);
        m.poly([P(i, 0.7, 2.42), P(i + 1, 0.7, 2.42), [0, 2.6, 0]]);
        m.poly([P(i, 1.31, 1.93), P(i + 1, 1.31, 1.93), P(i + 1, 1.3, 2.1), P(i, 1.3, 2.1)]);
      }
      m.ink(POLE, S.steel).rod([0, 0, 0], [0, 2.6, 0], 0.028, 0.028, 5).ink(0x6a6660, S.paint).box(0, 0, 0, 0.45, 0.12, 0.45); // prettier-ignore
    },
    900,
    true,
  ],
  // rail of clothes
  rack: [
    (m) => {
      m.ink(0xb8b8b4, S.steel);
      for (const x of [-0.72, 0.72]) m.rod([x, 0, -0.22], [x, 1.62, 0], 0.014, 0.014, 4).rod([x, 0, 0.22], [x, 1.62, 0], 0.014, 0.014, 4); // prettier-ignore
      m.rod([-0.78, 1.62, 0], [0.78, 1.62, 0], 0.014, 0.014, 4);
      for (let i = 0; i < 11; i++) {
        const x = -0.66 + i * 0.132,
          h = 0.72 + ((i * 7) % 5) * 0.06,
          l = 1.56;
        m.ink([TINT, ODD, 0xe8e4da, 0x2c3550, 0xa83a3a, 0x3d4a3a, 0xd9b04a, TINT, 0x1d1d20, 0xc98aa0, ODD][i], S.cloth).panel(0, 0); // prettier-ignore
        // each garment: a front and a back leaning on the hanger
        for (const s of [1, -1]) {
          const P = [[x + s * 0.035, l - h, -0.2], [x + s * 0.035, l - h, 0.2], [x + s * 0.03, l - 0.12, 0.24], [x, l, 0.05], [x, l, -0.05], [x + s * 0.03, l - 0.12, -0.24]]; // prettier-ignore
          const U = [[0, 0], [0.4, 0], [0.4, h - 0.1], [0.25, h], [0.15, h], [0, h - 0.1]]; // prettier-ignore
          s < 0 ? m.poly(P, U) : m.poly([...P].reverse(), [...U].reverse());
        }
      }
    },
    64,
  ],
  // clothes hung high at the edge of a stall
  hung: [
    (m) => {
      for (let i = 0; i < 5; i++) {
        const x = -0.96 + i * 0.48,
          h = 0.62 + ((i * 3) % 4) * 0.12,
          y = 2.35;
        m.ink([TINT, ODD, 0xf0ece2, TINT, 0x33383f][i], S.cloth).panel(0, 0);
        const P = [[x - 0.16, y - h, 0], [x + 0.16, y - h, 0], [x + 0.17, y - 0.22, 0], [x + 0.27, y - 0.3, 0], [x + 0.29, y - 0.18, 0], [x + 0.1, y, 0], [x - 0.1, y, 0], [x - 0.29, y - 0.18, 0], [x - 0.27, y - 0.3, 0], [x - 0.17, y - 0.22, 0]]; // prettier-ignore
        const c = m.n;
        for (const [a, b] of P) m.v(a, b, 0.03 * Math.sin(a * 9), 0, 0.1, 1, a - x + 0.3 + i, b - y + h);
        for (const [a, b, d] of [[0, 1, 2], [0, 2, 9], [9, 2, 5], [2, 3, 4], [2, 4, 5], [9, 5, 6], [9, 6, 7], [9, 7, 8]]) m.t3(c + a, c + b, c + d); // prettier-ignore
      }
      m.ink(0xa8a8a4, S.steel).rod([-1.2, 2.38, 0], [1.2, 2.38, 0], 0.012, 0.012, 4);
    },
    64,
  ],
  // table with goods laid out in rows
  table: [
    (m) => {
      m.ink(ODD, S.cloth).panel(0, 0);
      quad(m, 1.8, 0.62, 0, 0.1, 0.4);
      m.poly([[0.9, 0.1, 0.4], [0.9, 0.1, -0.4], [0.9, 0.72, -0.4], [0.9, 0.72, 0.4]]);
      m.poly([[-0.9, 0.1, -0.4], [-0.9, 0.1, 0.4], [-0.9, 0.72, 0.4], [-0.9, 0.72, -0.4]]);
      m.ink(TINT, S.goods, 0xb9a88a).panel(0.11, 0.2);
      m.poly([[-0.9, 0.73, 0.4], [0.9, 0.73, 0.4], [0.9, 0.8, -0.4], [-0.9, 0.8, -0.4]]);
      m.ink(ODD, S.goods, 0x000000).panel(0.09, 0.7);
      m.box(-0.45, 0.76, -0.18, 0.7, 0.24, 0.36).box(0.42, 0.76, -0.2, 0.6, 0.34, 0.3);
    },
    110,
  ],
  // baskets of fruit and dry goods
  basket: [
    (m) => {
      for (const [x, z, r, c] of [[-0.32, 0, 0.27, TINT], [0.3, 0.08, 0.24, ODD], [0.02, -0.32, 0.22, 0xd98a2a]]) { // prettier-ignore
        m.ink(0xa9793f, S.goods, 0x6b4722).panel(0.05, 0.1).loft([[r * 0.72, 0], [r, 0.3]], 7, x, 0, z);
        m.ink(c, S.goods, c).panel(0.075, 0.5).loft([[r * 0.95, 0.28], [r * 0.6, 0.42], [0.01, 0.48]], 7, x, 0, z); // prettier-ignore
      }
    },
    64,
  ],
  // bags hung on a pole
  bags: [
    (m) => {
      m.ink(0x77736c, S.steel).rod([0, 0, 0], [0, 1.95, 0], 0.02, 0.02, 4).box(0, 0, 0, 0.4, 0.05, 0.4);
      for (let i = 0; i < 9; i++) {
        const a = i * 2.2,
          y = 0.42 + i * 0.15;
        m.push().move(Math.cos(a) * 0.17, y, Math.sin(a) * 0.17).turn(-a + 1.57); // prettier-ignore
        m.ink([TINT, ODD, 0xc7a26a, 0x8a4a2a, 0xe9e2d0][i % 5], S.cloth).panel(0, 0).box(0, 0, 0, 0.36, 0.28, 0.12, 0.8); // prettier-ignore
        m.pop();
      }
    },
    64,
  ],
  // potted plants and trees in nursery bags
  pots: [
    (m) => {
      for (const [x, z, h, r] of [[-0.42, 0.1, 0.75, 0.3], [0.1, -0.12, 1.15, 0.34], [0.5, 0.2, 0.5, 0.26]]) { // prettier-ignore
        m.ink(x < 0 ? 0x9a5030 : 0x1d1d1f, S.paint).panel(0.5, 0).loft([[0.11, 0], [0.16, 0.26]], 7, x, 0, z); // prettier-ignore
        m.ink(TINT, S.leaf);
        for (let i = 0; i < 6; i++) {
          const a = i * 1.05 + x * 9,
            [c, s] = [Math.cos(a), Math.sin(a)];
          m.poly([[x - s * 0.05, 0.24, z + c * 0.05], [x + s * 0.05, 0.24, z - c * 0.05], [x + c * r + s * 0.16, 0.24 + h * 0.62, z + s * r - c * 0.16], [x + c * r * 0.75, 0.24 + h, z + s * r * 0.75], [x + c * r - s * 0.16, 0.24 + h * 0.62, z + s * r + c * 0.16]]); // prettier-ignore
        }
      }
    },
    105,
  ],
  // tray of flowering plants
  blooms: [
    (m) => {
      m.ink(0x2a2a2a, S.paint).panel(0.5, 0).box(0, 0, 0, 1.2, 0.16, 0.7);
      m.ink(0x4a7a2c, S.leaf).box(0, 0.14, 0, 1.16, 0.2, 0.66, 0.94);
      m.ink(TINT, S.goods, 0x3f6a2a).panel(0.07, 0.3);
      m.poly([[-0.56, 0.35, 0.32], [0.56, 0.35, 0.32], [0.56, 0.4, -0.32], [-0.56, 0.4, -0.32]]);
    },
    125,
  ],
  // bare bulb on its lead
  bulb: [
    (m) => {
      m.ink(0x2a2a2a, S.steel).rod([0, 0, 0], [0, 0.3, 0], 0.008, 0.008, 3);
      m.ink(0xffc27a, S.lamp).loft([[0.002, -0.12], [0.045, -0.1], [0.05, -0.05], [0.02, 0.02]], 6); // prettier-ignore
    },
    180,
  ],
  // the same on a string, without its lead
  spark: [(m) => m.ink(0xffc88a, S.lamp).loft([[0.002, -0.05], [0.03, -0.035], [0.032, 0], [0.014, 0.05]], 4), 160], // prettier-ignore
  // a shopper seen from far off, where the full figures are no longer drawn: legs, shirt, head
  soul: [
    (m) => {
      const sq = [[1, 0.6], [0, -1.1], [-1, 0.6]];
      m.ink(ODD, S.paint).panel(1, 0).loft([[0.15, 0], [0.19, 0.85]], sq); // prettier-ignore
      m.ink(TINT, S.paint).loft([[0.22, 0.85], [0.26, 1.42], [0.01, 1.5]], sq); // prettier-ignore
      m.ink(0x1c1614, S.paint).loft([[0.14, 1.48], [0.01, 1.74]], sq);
    },
    800,
  ],
}; // prettier-ignore
// the copies, collected while the market is laid out
export class Copies {
  constructor() {
    this.k = {};
  }
  put(kind, e, n, y, a, c, { s = 1, sy = s, sz = s, lean = 0, seed = 0 } = {}) {
    (this.k[kind] ??= []).push(e, y, -n, a, s, sy, sz, lean, c[0], c[1], c[2], seed);
    return this;
  }
}
// linear colour of a hex tint
export const lin = (h) => [16, 8, 0].map((b) => Math.pow(((h >> b) & 255) / 255, 2.2));
