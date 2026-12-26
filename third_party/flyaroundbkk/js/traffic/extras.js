// What cars carry on top: the taxi's sign, canopies, benches and goods on pickups.
import { K } from './kinds.js';
const UP = [1, 1, 1],
  LOW = [1, 1, 0.5],
  STEEL = [0.35, 0.355, 0.36],
  BLACK = [0.013, 0.013, 0.014];
export function taxiSign(b, lod) {
  b.only(1, () => {
    const y = 1.475,
      x = -0.12;
    if (lod) b.ink(BLACK, K.dark).box(x, y - 0.02, 0, 0.13, 0.045, 0.44);
    // a lit box, lettered front and back
    const w = 0.3,
      w1 = 0.27,
      d = 0.085,
      d1 = 0.05,
      y0 = y + 0.025,
      y1 = y + 0.165,
      f = [[0, 0], [1, 0], [1, 1], [0, 1]], // prettier-ignore
      n = Array(4).fill([-1, -1]);
    b.ink([1, 1, 1], K.sign);
    b.quad([x + d, y0, w], [x + d, y0, -w], [x + d1, y1, -w1], [x + d1, y1, w1], f);
    b.quad([x - d, y0, -w], [x - d, y0, w], [x - d1, y1, w1], [x - d1, y1, -w1], f);
    b.quad([x - d1, y1, w1], [x + d1, y1, w1], [x + d1, y1, -w1], [x - d1, y1, -w1], n);
    for (const s of [1, -1]) b.quad([x - s * d, y0, s * w], [x + s * d, y0, s * w], [x + s * d1, y1, s * w1], [x - s * d1, y1, s * w1], n); // prettier-ignore
  });
}
export function load(b, lod, C) {
  const [x0, x1, y] = C.bed,
    xm = (x0 + x1) / 2,
    len = x0 - x1,
    near = lod > 1;
  b.only(1, () => {
    // canopy with side windows
    const row = (x, h, k) => [[x, 1.12, 0.84 * k], [x, 1.45, 0.8 * k], [x, h - 0.06, 0.7 * k], [x, h, 0.58 * k], [x, h + 0.02, 0]]; // prettier-ignore
    b.ink(UP, K.flat).sheet([row(x0 + 0.02, 1.74, 1), row(xm, 1.76, 1), row(x1 + 0.12, 1.74, 1), row(x1 - 0.04, 1.66, 0.98)], {
      mirror: true,
      out: [xm, 1.2, 0],
      hardJ: lod ? undefined : [1],
    });
    if (lod) {
      b.ink([1, 1, 1], K.pane);
      for (const s of [1, -1])
        b.quad([x0 - 0.12, 1.2, s * 0.845], [x1 + 0.2, 1.2, s * 0.845], [x1 + 0.28, 1.56, s * 0.775], [x0 - 0.16, 1.56, s * 0.775], [[-1, 0], [1, 0], [1, 1], [-1, 1]], [0, 0.18, s]); // prettier-ignore
      b.quad([x1 - 0.045, 1.2, 0.74], [x1 - 0.045, 1.2, -0.74], [x1 - 0.05, 1.56, -0.64], [x1 - 0.05, 1.56, 0.64], [[-1, 0], [1, 0], [1, 1], [-1, 1]], [-1, 0.1, 0]); // prettier-ignore
      b.ink([1, 1, 1], K.tail).box(x1 - 0.06, 1.63, 0, 0.02, 0.025, 0.3);
    }
  });
  b.only(2, () => {
    // songthaew: two benches under a long roof, a step behind
    const z = 0.86,
      top = 2.12,
      xe = x1 - 0.35;
    const roof = (x, dy) => [[x, top - 0.1 + dy, z + 0.02], [x, top + dy, z], [x, top + 0.07 + dy, z * 0.6], [x, top + 0.09 + dy, 0]]; // prettier-ignore
    b.ink(UP, K.flat).sheet(lod ? [roof(x0 + 0.55, -0.06), roof(x0 + 0.4, 0), roof(xe + 0.1, 0), roof(xe, -0.05)] : [roof(x0 + 0.5, 0), roof(xe, 0)], { mirror: true, out: [xm, 1.5, 0] }); // prettier-ignore
    b.ink([0.42, 0.43, 0.42], K.dark).box(xm, top - 0.04, 0, len + 0.5, 0.02, 1.66);
    b.ink(UP, K.flat);
    for (const s of [1, -1]) b.box(xm + 0.05, 1.08, s * (z - 0.02), len + 0.02, 0.36, 0.03);
    b.ink(STEEL, K.chrome);
    for (const s of [1, -1])
      for (const x of near ? [x0 - 0.02, x0 - 0.55, x0 - 1.1, x1 + 0.02] : [x0 - 0.02, x1 + 0.02])
        lod ? b.tube([[x, 1.1, s * z], [x, top, s * z]], 0.02, near ? 6 : 4) : b.box(x, 1.1, s * z, 0.05, top - 1.1, 0.05); // prettier-ignore
    if (lod) {
      for (const s of [1, -1]) {
        b.tube([[x0, 1.98, s * 0.4], [xe + 0.05, 1.98, s * 0.4]], 0.014, 5); // prettier-ignore
        b.tube([[xe - 0.02, 0.62, s * 0.62], [xe + 0.02, 1.4, s * 0.72], [xe + 0.06, top - 0.06, s * 0.76]], 0.02, near ? 6 : 4); // prettier-ignore
      }
      b.ink([0.06, 0.06, 0.065], K.dark).box(xe + 0.12, 0.5, 0, 0.34, 0.05, 1.3);
      b.ink([0.12, 0.02, 0.02], K.vinyl);
      for (const s of [1, -1]) b.soft(xm, 1.0, s * 0.62, len - 0.1, 0.09, 0.36, 0.03);
      b.ink([0.5, 0.42, 0.1], K.ink).quad([x0 + 0.57, top - 0.04, 0.55], [x0 + 0.57, top - 0.04, -0.55], [x0 + 0.5, top + 0.1, -0.55], [x0 + 0.5, top + 0.1, 0.55], [[0.5, 0.25], [1, 0.25], [1, 0.3125], [0.5, 0.3125]], [1, 0.2, 0]); // prettier-ignore
    }
  });
  b.only(3, () => {
    // market goods between high racks
    b.ink([0.12, 0.13, 0.13], K.dark);
    const h = 1.95;
    if (lod)
      for (const s of [1, -1]) {
        for (let i = 0; i < 4; i++) b.box(x0 - 0.04 - (i * (len - 0.08)) / 3, 1.1, s * 0.85, 0.04, h - 1.1, 0.03);
        for (const q of [1.35, 1.62, h]) b.box(xm, q, s * 0.85, len, 0.035, 0.03);
      }
    const cols = [[0.10, 0.22, 0.05], [0.42, 0.30, 0.10], [0.30, 0.07, 0.03], [0.05, 0.12, 0.30], [0.36, 0.35, 0.30], [0.16, 0.25, 0.07]]; // prettier-ignore
    if (!lod) b.ink(cols[0], K.rough).box(xm, y, 0, len - 0.1, 1.05, 1.5, 0.9);
    else
      for (let i = 0; i < 4; i++)
        for (let j = 0; j < 3; j++)
          for (let k = 0; k < 2; k++) {
            const r = Math.abs(Math.sin(i * 12.9 + j * 78.2 + k * 37.7) * 43758.5) % 1;
            b.ink(cols[Math.floor(r * 6)], K.rough).put(
              [x0 - 0.24 - i * 0.38, 0.8 + k * 0.5 + r * 0.06, (j - 1) * 0.5],
              [r - 0.5, 0, 0],
              null,
              (m) =>
                // prettier-ignore
                near ? (r < 0.5 ? m.ball(0, 0.22, 0, 0.23, 0.26, 0.25, 9, 5) : m.soft(0, 0.22, 0, 0.36, 0.44, 0.46, 0.05)) : m.box(0, 0, 0, 0.36, 0.44, 0.46, 0.9),
            );
          }
  });
}
