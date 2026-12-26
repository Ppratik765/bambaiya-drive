import { H } from './lib.js';
// stall: a counter with a striped roof; the copy's colour is that of the stripes
const STRIPES = [0xe04a3a, 0xf2c12e, 0x2f8f7a, 0x2a2d30, 0x3a6fb0, 0xe77fa8];
export function stalls(k) {
  const stall = k.prop(
    'sq-stall',
    (b) => {
      b.ink(0xd9d2c4, H.plain).box(0, 0, 0.6, 2.6, 1, 0.6).ink(0x5a4632, H.plain).box(0, 1, 0.6, 2.8, 0.06, 0.8);
      b.ink(0x3a3d40, H.steel);
      for (const x of [-1.35, 1.35]) for (const z of [-0.9, 1]) b.box(x, 0, z, 0.07, 2.35, 0.07);
      for (let j = 0; j < 6; j++) {
        const x = -1.6 + (j + 0.5) * 0.533;
        b.ink(j % 2 ? 0xf4f0e6 : 0xffffff, H.cloth);
        b.quad(b.P(x - 0.267, 2.3, 1.4), b.P(x + 0.267, 2.3, 1.4), b.P(x + 0.267, 2.75, -1.1), b.P(x - 0.267, 2.75, -1.1));
        b.quad(b.P(x - 0.267, 2.02, 1.42), b.P(x + 0.267, 2.02, 1.42), b.P(x + 0.267, 2.3, 1.42), b.P(x - 0.267, 2.3, 1.42));
      }
      b.ink(0xffe2b0, H.lamp).box(0, 2.2, 0.4, 2, 0.05, 0.12);
      // steamer, jars and trays, a hanging menu
      const g = [0xd8462e, 0xf0b030, 0x5a9a3a, 0xf0e8d0, 0x8a4a9a];
      for (let j = 0; j < 7; j++) b.ink(g[(j * 3) % 5], H.plain).box(-1.05 + j * 0.35, 1.06, 0.6 + ((j * 7) % 3) * 0.1, 0.26, 0.12 + (j % 3) * 0.07, 0.36); // prettier-ignore
      b.ink(0xc4c8c8, H.metal).loft([[0.2, 0], [0.2, 0.34], [0.02, 0.42]], 9, -0.8, 1.06, 0.3); // prettier-ignore
      b.ink(0xfff0cc, H.lamp).box(0.75, 1.62, 0.95, 0.9, 0.4, 0.04);
    },
    { range: 420, shade: 'box' },
  );
  return (x, y, i, a) => stall(x, y, 0.05, { a, color: STRIPES[i % 6] });
}
