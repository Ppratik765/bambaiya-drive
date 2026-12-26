// Asphalt of the ring road and the lane, slabs under the canopies, floors under the roofs.
import { BLOCKS, W, C } from './plan.js';
import { S } from './skin.js';
import { LANE, rail, at } from './sheds.js';
// the site: what lies outside is left as it is
export const SITE = [
  [1933, 6083], [1932, 6004], [1935, 5944], [1941, 5926], [2102, 5930.5], [2122, 5935], [2150, 5957], [2224, 6088], [2262, 6157],
  [2284, 6192], [2284, 6216], [2268, 6388], [2264, 6466], [2224, 6467], [2182, 6390], [2056, 6164], [2034, 6107], [2028, 6090],
]; // prettier-ignore
export const Y = 0.07;
export function ground(m) {
  m.ink(0x58534f, S.ground).panel(0, 0).flat(SITE, Y);
  // the lane, lighter, in slabs
  const R = rail(LANE.mid);
  m.at(0, 0).ink(0x655e56, S.ground).panel(1, 0);
  for (let i = 1; i < R.length; i++) {
    const [p, q] = [R[i - 1], R[i]],
      V = (k, o) => [k.p[0] + k.n[0] * o, Y + 0.02, -(k.p[1] + k.n[1] * o)];
    m.poly([V(p, -11), V(q, -11), V(q, 11), V(p, 11)], [[p.s, -11], [q.s, -11], [q.s, 11], [p.s, 11]]); // prettier-ignore
  }
  // under the roofs
  for (const b of BLOCKS)
    for (const [v, u0, u1] of b.rows) {
      at(m, b, (u0 + u1) / 2, v, 0, Y + 0.05);
      m.ink(0x7d766c, S.ground).panel(2, 0);
      const l = (u1 - u0) / 2;
      m.poly([
        [-l, 0, 3.5],
        [l, 0, 3.5],
        [l, 0, -3.5],
        [-l, 0, -3.5],
      ]);
    }
  // under the caps of the wide alleys
  for (const b of BLOCKS)
    for (const [u, w, rows] of b.caps)
      for (const i of rows) {
        at(m, b, u, b.rows[i][0], 0, Y + 0.045);
        m.ink(0x867d70, S.ground).panel(2, 0);
        m.poly([[-w / 2, 0, 3.5], [w / 2, 0, 3.5], [w / 2, 0, -3.5], [-w / 2, 0, -3.5]]); // prettier-ignore
      }
  // pavements round the outside
  m.ink(0x8a8276, S.ground).panel(3, 0);
  const edge = (f, u0, u1, v0, v1) => {
    m.at(...f((u0 + u1) / 2, (v0 + v1) / 2), f.a, Y + 0.07);
    const [l, w] = [(u1 - u0) / 2, (v1 - v0) / 2];
    m.poly([
      [-l, 0, w],
      [l, 0, w],
      [l, 0, -w],
      [-l, 0, -w],
    ]);
    m.poly([
      [-l, -0.1, w],
      [l, -0.1, w],
      [l, 0, w],
      [-l, 0, w],
    ]);
    m.poly([
      [l, -0.1, -w],
      [-l, -0.1, -w],
      [-l, 0, -w],
      [l, 0, -w],
    ]);
  };
  edge(W, -47, 264, 34, 37.6);
  edge(W, -112, 152, -95.6, -91.5);
  edge(C, -62, 95, -63.4, -61);
  edge(C, -71.4, -66, -50, 63);
}
// painted lines on the asphalt, seen from close by: bays along the ring road, crossings at the gates
export function lines(m) {
  m.ink(0xc4c2ba, S.paint).panel(0.2, 0);
  const bar = (f, u, v, l, w, a = 0) => {
    m.at(...f(u, v), f.a + a, Y + 0.012);
    m.poly([[-l / 2, 0, w / 2], [l / 2, 0, w / 2], [l / 2, 0, -w / 2], [-l / 2, 0, -w / 2]]); // prettier-ignore
  };
  for (let u = -40; u < 252; u += 5.9) bar(W, u - 2.95, 49.4, 2.3, 0.1, Math.PI / 2);
  bar(W, 105, 48.2, 292, 0.1);
  for (let u = -106; u < 146; u += 9) bar(W, u, -101.4, 3, 0.12);
  for (let u = -56; u < 92; u += 9) bar(C, u, -70.2, 3, 0.12);
  // zebra crossings
  for (const [f, u, v, a] of [
    [W, -44, 43, 0],
    [W, 104, 43, 0],
    [C, 13, -70, 0],
    [W, -66, -101, 0],
    [W, 78, -101, 0],
  ])
    // prettier-ignore
    for (let i = 0; i < 6; i++) bar(f, u + i * 0.95, v, 0.5, 7.4, a);
}
