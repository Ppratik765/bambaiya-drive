// The Skytrain depot across Phahonyothin Road: a concrete deck over the train sheds, and the long car park beside it where commuters leave
// their cars, filled row by row as in the photograph.
import { hooks } from '../../hooks.js';
import { Q } from '../../engine.js';
import { frame } from './plan.js';
import { S } from './skin.js';
import { dice } from './sheds.js';
const FOOT = [
  [2454, 6260.3], [2594.8, 6178.2], [2621.6, 6226.3], [2640.7, 6335.9], [2653.9, 6407.6], [2645.3, 6423.7], [2665.7, 6485.2], [2674.1, 6511.9],
  [2681.3, 6580.8], [2649.4, 6598.6],
]; // prettier-ignore
// along the edge of the deck; v away from it, over the car park
const D = frame(2454, 6260.3, 60),
  TOP = 9.2;
const LOT = [[4, 8], [330, 6.5], [385, 22], [452, 42], [500, 56], [470, 66], [330, 62], [6, 62]]; // prettier-ignore
export function depot(F, N) {
  F.at(0, 0).ink(0x8a857c, S.paint).panel(0.1, 0).prism(FOOT, 6.6, TOP + 0.7, { lid: false }); // prettier-ignore
  F.ink(0x1a1b1c, S.paint).panel(1, 0).prism(FOOT, 0, 6.6, { lid: false }); // prettier-ignore
  F.ink(0x4a4642, S.deck).panel(0, 0).flat(FOOT, TOP, [], D.a);
  // canteens and stores on the far edge, and the joints across the deck
  F.ink(0xe2ddd2, S.sheet, 0xc9c4b8).panel(6, 0.3);
  for (const [x, y, l, w] of [
    [2643, 6436, 28, 9],
    [2640, 6368, 46, 9],
    [2622, 6280, 88, 9],
    [2616, 6213, 22, 10],
  ]) {
    // prettier-ignore
    F.at(x, y, D.a, TOP);
    F.box(0, 0, 0, l, 3.6, w);
  }
  F.ink(0xb9b4aa, S.paint).panel(0.3, 0);
  for (const [u, l] of [[118, 118], [215, 92]]) F.at(...D(u, -l / 2), D.a, TOP).box(0, 0, 0, 0.7, 0.35, l); // prettier-ignore
  // open side: columns, and the ends of the trains between them
  const L = 390;
  for (let u = 4; u < L; u += 8.4) {
    N.at(...D(u, 0.05), D.a);
    N.ink(0x9b958b, S.paint).panel(0.2, 0).box(0, 0, 0.3, 0.9, 6.7, 0.9);
    if ((u / 8.4) % 5 > 4) continue;
    N.ink(0xdfe2e4, S.steel).panel(0, 0).box(4.2, 0.9, 1.6, 7.6, 2.7, 0.4); // prettier-ignore
    N.ink(0x1a2a3a, S.glass).panel(1, 1).poly([[0.6, 2, -0.1], [7.8, 2, -0.1], [7.8, 3.1, -0.1], [0.6, 3.1, -0.1]]); // prettier-ignore
    N.ink(0xb02a2a, S.paint).panel(0.8, 0).poly([[0.6, 1.3, -0.1], [7.8, 1.3, -0.1], [7.8, 1.6, -0.1], [0.6, 1.6, -0.1]]); // prettier-ignore
  }
  // the car park: asphalt, and the lines between its rows
  F.ink(0x5d5954, S.ground).panel(0, 0).flat(LOT.map(([u, v]) => D(u, v)), 0.055, [], D.a); // prettier-ignore
  N.ink(0xc9c7c0, S.paint).panel(0.3, 0);
  for (const v of ROWS) N.at(...D(172, v + 2.5), D.a, 0.062).poly([[-160, 0, 0.06], [160, 0, 0.06], [160, 0, -0.06], [-160, 0, -0.06]]); // prettier-ignore
}
const ROWS = [10.2, 15.2, 22, 27, 33.8, 38.8, 45.6, 50.6, 57.4];
export function cars() {
  if (!hooks.park) return;
  const r = dice(2024),
    COAT = [[0.74, 0.74, 0.73], [0.74, 0.74, 0.73], [0.72, 0.72, 0.7], [0.42, 0.43, 0.44], [0.4, 0.41, 0.42], [0.03, 0.03, 0.035], [0.03, 0.03, 0.035], [0.12, 0.12, 0.13], [0.33, 0.012, 0.015], [0.02, 0.05, 0.17], [0.3, 0.27, 0.2]], // prettier-ignore
    full = Q.near < 2000 ? 0.4 : 0.84;
  for (const v of ROWS)
    for (let u = 9; u < 470; u += 2.75) {
      // the car park narrows where the tracks leave the deck
      if ((u > 330 && v < 6 + (u - 330) * 0.34) || v > 62 + Math.max(0, u - 330) * 0.02 || Math.abs((u % 84) - 42) < 2.8)
        continue;
      if (r() < full) hooks.park(...D(u + r() * 0.2, v), 0.06, D.a + (r() < 0.5 ? 1 : -1) * (Math.PI / 2) + (r() - 0.5) * 0.04, COAT[Math.floor(r() * COAT.length)]); // prettier-ignore
    }
}
