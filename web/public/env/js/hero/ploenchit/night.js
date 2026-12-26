// Floodlights after dark: crowns, setbacks and the blades of Park Ventures. Every tower has its own colour of white.
import { frame } from './plan.js';
export function* night(k) {
  if (!k.wash) return;
  const COOL = 0xdfeaff,
    PALE = 0xfff0dc,
    WARM = 0xffcf96;
  // four sides of a rectangle [u0, v0, u1, v1], or only those named: s, e, n, w
  const ring = (at, [u0, v0, u1, v1], h, high, o, sides = 'senw') => {
    const S = { s: [[u0, v0], [u1, v0]], e: [[u1, v0], [u1, v1]], n: [[u1, v1], [u0, v1]], w: [[u0, v1], [u0, v0]] }; // prettier-ignore
    for (const c of sides) k.wash(at(...S[c][0]), at(...S[c][1]), h, high, o);
  };
  // One City Centre: the straight flanks of the crown, and the wall over the sky terrace
  const O = frame(1656.7, -300.5, -0.171);
  k.wash(O(53, 7), O(53, 33.6), 261.8, 13.8, { step: 3.2, out: 0.5, power: 1.5, color: COOL });
  k.wash(O(23.7, 33.6), O(23.7, 7), 261.8, 13.8, { step: 3.2, out: 0.5, power: 1.7, color: PALE });
  // Krungsri: each planted step has light at the foot of its glass wall, the summit a brighter one
  const K = frame(1733.9, -193.9, -0.1585);
  for (let i = 0; i < 6; i++) {
    const w = 18.2 * (1 - (i + 1) / 6);
    k.wash(K(18.2, w), K(0.2, w), 157 + i * 4.17, 4.1, { step: 3, out: 0.4, power: 1.5, color: WARM });
  }
  k.wash(K(33.4, 1), K(18.6, 1), 174, 7.8, { step: 3, out: 0.4, power: 1.6, color: PALE });
  // Park Ventures: long beams up the two hands, a crown lit from its own tray
  const V = frame(1832.9, -204.8, -0.153);
  k.wash(V(-2.2, 6), V(-2.2, -3.4), 19, 62, { step: 4.7, out: 0.4, power: 1.7, color: PALE });
  k.wash(V(-2.2, 30.8), V(-2.2, 22.2), 19, 62, { step: 4.3, out: 0.4, power: 1.7, color: PALE });
  ring(V, [7, 6, 61, 23.8], 120.4, 13.6, { step: 4.6, out: 0.2, power: 1.2, color: WARM });
  // The Athenee's office tower: two setbacks; the hotel's cornice from above
  const T = frame(1899.2, -386.6, -0.1886),
    A = frame(1834, -352, -0.1796);
  ring(T, [14, 1.2, 74.8, 30.3], 111, 11, { step: 5.4, out: 0.4, power: 1.3, color: PALE }, 'sen');
  ring(T, [24, 2.6, 73.4, 28.9], 123, 10.4, { step: 5.4, out: 0.4, power: 1.5, color: PALE }, 'sen');
  k.wash(A(46, 23), A(12, 23), 88, 11, { step: 5, out: 0.5, power: 1.1, color: WARM, down: true });
  // serviced towers, Wave Place
  ring(frame(1724.4, -262.2, -0.168), [2.4, 4.4, 27.6, 43.6], 96.6, 6.2, { step: 3.5, out: 0.4, power: 1.5, color: WARM });
  ring(frame(1715.4, -315.8, -0.168), [2.1, 2.1, 21.7, 34.9], 84.4, 15, { step: 4, out: 0.5, power: 1.1, color: WARM });
  const W = frame(1845, -88, -0.17);
  ring(W, [9.5, 1.5, 26.6, 68.5], 52.4, 17, { step: 4.4, out: 0.5, power: 1.4, color: WARM }, 'nws');
  ring(W, [11, 3, 26.2, 67], 71.4, 4.4, { step: 4.4, out: 0.5, power: 1.2, color: WARM }, 'nws');
  // the stepped block opposite Central Embassy
  const B = frame(1599.3, -173.4, -0.1885);
  k.wash(B(8.2, 54), B(8.2, 18), 39.2, 7.6, { step: 3.6, out: 0.4, power: 1.2, color: PALE });
  k.wash(B(16.2, 60), B(16.2, 15), 47.4, 26, { step: 4.8, out: 0.4, power: 1.1, color: COOL });
  yield;
}
