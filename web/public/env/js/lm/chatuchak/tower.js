// The clock tower in the middle of the market: a slim cream shaft of four piers on an open base, a clock on each side, a stepped cap.
import { S } from './skin.js';
import { TOWER } from './sheds.js';
import { W } from './plan.js';
const CREAM = 0xe9e0c8,
  PALE = 0xf3ecda,
  RUST = 0x9c5a3c;
// F is always drawn, N from close by
export function tower(F, N) {
  let m = F;
  for (const k of [F, N]) k.flood(1, 2, 13); // lamps at its foot, and more below the clock
  const four = (f) => {
    for (let i = 0; i < 4; i++) {
      m.at(...TOWER, W.a + (i * Math.PI) / 2);
      f(i);
    }
  };
  m.at(...TOWER, W.a);
  m.ink(0xb9b1a0, S.paint).panel(0.3, 0).box(0, 0, 0, 9, 0.45, 9).box(0, 0.45, 0, 7.8, 0.35, 7.8); // prettier-ignore
  // shaft: a core behind, piers at the corners, belts every storey
  m.ink(0xcfc4a8, S.paint).panel(0.35, 0).box(0, 0.8, 0, 3.1, 19, 3.1, 0.93, { lid: false }); // prettier-ignore
  for (const x of [-1, 1])
    for (const z of [-1, 1]) {
      m.at(...TOWER, W.a);
      m.ink(CREAM, S.paint).panel(0.45, 0);
      // legs lean in towards the shaft
      const P = (y, r, w) => [[r - w, r - w], [r, r - w], [r, r], [r - w, r]].map(([a, b]) => [x * a, y, z * b]); // prettier-ignore
      const rings = [P(0.8, 3.4, 1.15), P(6.4, 2.35, 1.05), P(19.6, 2.05, 0.95)];
      for (let k = 1; k < rings.length; k++)
        for (let i = 0; i < 4; i++) {
          const j = (i + 1) % 4,
            Q = [rings[k - 1][i], rings[k - 1][j], rings[k][j], rings[k][i]];
          m.poly(x * z > 0 ? Q.reverse() : Q);
        }
    }
  m.at(...TOWER, W.a);
  m.ink(PALE, S.paint).panel(0.5, 0);
  for (const [y, w] of [[6.2, 4.95], [10.6, 4.75], [15, 4.6]]) m.box(0, y, 0, w, 0.45, w); // prettier-ignore
  m.box(0, 19.3, 0, 4.9, 0.4, 4.9).box(0, 19.7, 0, 5.5, 0.35, 5.5);
  m = N;
  m.ink(0x6b5a48, S.steel).panel(0, 0);
  four(() => {
    // pierced panels between the piers, a door at the foot
    for (const [y, h] of [
      [7.1, 3.1],
      [11.5, 3.1],
      [15.9, 3],
    ]) {
      m.ink(0x4a4038, S.paint).poly([[-0.95, y, 1.58], [0.95, y, 1.58], [0.95, y + h, 1.56], [-0.95, y + h, 1.56]]); // prettier-ignore
      m.ink(PALE, S.paint).panel(0.5, 0);
      for (let i = 0; i < 4; i++) m.box(-0.72 + i * 0.48, y, 1.62, 0.16, h, 0.14, 1, { lid: false });
      for (let i = 0; i < 5; i++) m.box(0, y + 0.1 + (i * h) / 5, 1.62, 1.9, 0.14, 0.12);
    }
    m.ink(0x5a4030, S.shutter).poly([[-0.6, 0.8, 1.6], [0.6, 0.8, 1.6], [0.6, 3, 1.59], [-0.6, 3, 1.59]]); // prettier-ignore
  });
  m = F;
  // the clock
  m.flood(1, 24, 5);
  m.at(...TOWER, W.a);
  m.ink(CREAM, S.paint).panel(0.5, 0).box(0, 20.05, 0, 4.7, 4.3, 4.7); // prettier-ignore
  four(() => {
    m.ink(PALE, S.paint).panel(0.6, 0);
    for (const x of [-2.2, 2.2]) m.box(x, 20.05, 2.32, 0.5, 4.3, 0.34, 1, { lid: false });
    m.ink(RUST, S.paint).panel(0.6, 0);
    const n = 24,
      ring = (r, z) => Array.from({ length: n }, (_, i) => [Math.cos((i / n) * 6.2832) * r, 22.2 + Math.sin((i / n) * 6.2832) * r, z]); // prettier-ignore
    m.poly(
      ring(1.86, 2.42),
      Array.from({ length: n }, () => [0.5, 0.5]),
    );
    m.ink(0x8a6a3a, S.clock).panel(0, 0);
    m.poly(ring(1.68, 2.47), Array.from({ length: n }, (_, i) => [Math.cos((i / n) * 6.2832), Math.sin((i / n) * 6.2832)])); // prettier-ignore
  });
  // cornice, small gables on the sides, steps up to a finial
  m.at(...TOWER, W.a);
  m.ink(PALE, S.paint).panel(0.5, 0);
  m.box(0, 24.35, 0, 5.3, 0.3, 5.3).box(0, 24.65, 0, 5.9, 0.35, 5.9);
  four(() => {
    m.ink(CREAM, S.paint).panel(0.5, 0);
    m.poly([
      [-1.5, 25, 2.75],
      [1.5, 25, 2.75],
      [0, 26.7, 2.35],
    ]);
    m.ink(RUST, S.paint).poly([[1.5, 25, 2.75], [1.5, 25, 0], [0, 26.7, 0], [0, 26.7, 2.35]]).poly([[-1.5, 25, 0], [-1.5, 25, 2.75], [0, 26.7, 2.35], [0, 26.7, 0]]); // prettier-ignore
  });
  m.at(...TOWER, W.a);
  const sq = [[1, 1], [1, -1], [-1, -1], [-1, 1]]; // prettier-ignore
  m.ink(RUST, S.paint).loft([[2.6, 25], [1.75, 26.3]], sq); // prettier-ignore
  m.ink(PALE, S.paint).loft([[1.85, 26.3], [1.85, 26.65], [1.5, 26.65]], sq); // prettier-ignore
  m.ink(RUST, S.paint).loft(
    [
      [1.5, 26.65],
      [0.95, 27.9],
    ],
    sq,
  );
  m.ink(PALE, S.paint).loft([[1.05, 27.9], [1.05, 28.2], [0.75, 28.2], [0.5, 29.3], [0.28, 30.2], [0.09, 31.4], [0.01, 32.4]], 8); // prettier-ignore
  for (const k of [F, N]) k.flood(0);
}
