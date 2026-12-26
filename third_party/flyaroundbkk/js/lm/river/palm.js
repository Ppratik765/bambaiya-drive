// A coconut palm for the quays, where people walk right under it: ringed trunk with a swollen foot, arched fronds cut into leaflets,
// a bunch of nuts. One unit high; scaled by the wanted height. After dark the undersides catch the lamps below.
import { hash, cos, sin, PI, U } from './lib.js';
// how far the trunk leans at height y (0..0.84), so that lights can follow it
export const lean = (y) => 0.04 * sin((PI * Math.min(y, 0.84)) / 0.84);
export const girth = (y) => 0.0145 + 0.016 * Math.exp(-y * 16) + 0.003 * (1 - y);
const TOP = 0.84;
// n: fronds, side: leaflets on each side of one, ribs: straight pieces of its rib, rings: of the trunk, range: metres it is seen
function plant(k, name, { n, side, ribs, rings, range }) {
  const palm = k.prop(
    name,
    (b) => {
      const at = (y) => [lean(y), y, lean(y) / 2];
      for (let i = 0; i < rings; i++) {
        const [p, q] = [(i / rings) * TOP, ((i + 1) / rings) * TOP];
        b.ink(i % 2 ? 0x867660 : 0x786954, k.H.flood).rod(at(p), at(q), girth(p) * 1.05, girth(q) * 0.97, rings > 5 ? 7 : 5);
      }
      b.ink(0x7d7a3c, k.H.flood).rod(at(TOP - 0.02), [0, TOP + 0.035, 0], 0.022, 0.012, 7);
      b.ink(0x8a7a34, k.H.flood);
      for (let i = 0; i < rings / 2; i++) b.push().move(0.03 * cos(i * 1.05), TOP - 0.03, 0.03 * sin(i * 1.05)).loft([[0.004, -0.018], [0.015, -0.004], [0.004, 0.014]], 4).pop(); // prettier-ignore
      for (let i = 0; i < n; i++) {
        const a = i * 2.39996, // the golden angle, so no frond hides another
          age = i / (n - 1), // young ones stand up in the middle, old ones hang
          [c, s] = [cos(a), sin(a)],
          long = 0.33 + 0.06 * hash(i, 3),
          P = (u, y, w) => b.P(c * u - s * w, y, s * u + c * w);
        // the rib: it leaves the crown steeply and bends down under its own weight
        const rib = [[0.008, TOP + 0.02]];
        for (let j = 0, e = 1.35 - 1.5 * age; j < ribs; j++, e -= (6 / ribs) * (0.13 + 0.16 * (j / ribs) + 0.1 * age)) {
          const [u, y] = rib[j];
          rib.push([u + (cos(e) * long) / ribs, y + (sin(e) * long) / ribs]);
        }
        const on = (t) => {
          const j = Math.min(ribs - 1, Math.floor(t * ribs)),
            f = t * ribs - j;
          return [U.mix(rib[j][0], rib[j + 1][0], f), U.mix(rib[j][1], rib[j + 1][1], f)];
        };
        b.ink(0x7c8440, k.H.clean);
        for (let j = 0; j < ribs; j++) {
          const [p, q] = [rib[j], rib[j + 1]],
            [w, v] = [0.005 * (1.1 - j / ribs), 0.005 * (1.1 - (j + 1) / ribs)];
          b.quad(P(...p, -w), P(...p, w), P(...q, v), P(...q, -v));
        }
        // lamps on the ground reach the hanging fronds, not the crown
        if (age > 0.6) b.ink([0x47582c, 0x4d5c30, 0x5c6638][i % 3], k.H.flood);
        else b.ink([0x3d6128, 0x486b2e, 0x355a26][i % 3], k.H.clean);
        for (let j = 0; j < side; j++) {
          const t = 0.14 + (0.84 * j) / (side - 1),
            [p, q, tip] = [on(t - 0.46 / side), on(Math.min(1, t + 0.5 / side)), on(Math.min(1, t + 0.16))],
            out = 0.1 * sin(PI * (0.16 + 0.72 * t)) * (0.9 + 0.2 * hash(i, j)),
            hang = out * (0.35 + 0.5 * age + 0.25 * hash(j, i));
          for (const d of [-1, 1]) b.tri(P(p[0], p[1], 0), P(q[0], q[1], 0), P(tip[0], tip[1] - hang, d * out));
        }
      }
    },
    { range, shade: 'drum', lift: 0.8, slim: 0.6 },
  );
  return (x, y, h, tall, i = 0) => palm(x, y, h, { a: i * 2.4 + x, s: tall });
}
export const palms = (k) => plant(k, 'river palm', { n: 16, side: 8, ribs: 5, rings: 7, range: 500 });
// for roofs and hotel gardens, which are seen from further off
export const gardenPalms = (k) => plant(k, 'river garden palm', { n: 11, side: 5, ribs: 3, rings: 3, range: 500 });
