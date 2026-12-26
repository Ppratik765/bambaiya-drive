// The two ferry landings at the Memorial Bridge: white flat-roofed halls on piles, a covered way, gangways down to pontoons.
// Frame: x along the quay, z out over the river.
import { S } from './mason.js';
const WHITE = 0xe9e6dc,
  WL = -1.6, // the river
  DECK = 0.75,
  WARM = [1, 0.8, 0.52];
export function landings(b) {
  below(b);
  above(b);
}
function below(b) {
  const f = b.fine;
  b.at(-3503, -537, -0.322, 0);
  for (const x of [-10, -3.5, 3.5, 10]) b.flood(x, 4, 0, 1.3, 4.5, WARM);
  for (const [x, z] of [
    [-17, -4],
    [-17, 4],
    [-9, 18],
    [6.8, 18.8],
  ])
    b.flood(x, 3.6, z, 1.1, 4, WARM);
  hall(b, 0, 0, 28, 10, 4.5, 7, 2);
  hall(b, 1.5, -7.2, 8, 4.6, 4.1, 2, 1);
  hall(b, -17.2, -1.5, 5, 19, 3.7, 1, 5);
  hall(b, -19.6, -1, 4.6, 5.4, 3.4, 1, 1);
  if (f) {
    // gable with a round vent over the street door
    b.ink(WHITE, S.chalk);
    b.push()
      .move(1.5, 4.5, -9.4)
      .turn(Math.PI)
      .plate(
        [
          [-4, 0],
          [4, 0],
          [4, 0.5],
          [0, 2.1],
          [-4, 0.5],
        ],
        [],
        0.14,
        -0.14,
        { rim: true, back: true },
      );
    b.ink(0x6f7f78, S.steel)
      .plate(
        Array.from({ length: 14 }, (_, i) => [0.45 * Math.cos(i * 0.4488), 0.95 + 0.45 * Math.sin(i * 0.4488)]),
        [],
        0.17,
        0.1,
        { rim: true },
      )
      .pop();
    // ticket box, benches
    b.ink(0x3f6f8a, S.steel).box(-9.6, DECK, -1.6, 2.6, 1.05, 2, 1);
    b.ink(0x26323a, S.glass)
      .shine([0.9, 0.85, 0.7])
      .box(-9.6, DECK + 1.05, -1.6, 2.5, 1.1, 1.9, 1)
      .shine(null);
    b.ink(WHITE, S.chalk).box(-9.6, DECK + 2.15, -1.6, 2.9, 0.18, 2.3, 1, '');
    b.small((t) => {
      t.ink(0x8a5f3a, S.smooth);
      for (const x of [-4.5, -1.5, 1.5, 4.5, 7.5, 10.5])
        for (const z of [-0.6, 0.6]) t.box(x, DECK + 0.38, z, 2, 0.08, 0.45, 1, '').box(x, DECK, z, 1.6, 0.38, 0.12, 1);
    });
    // railing to the river, open at the gangways
    b.ink(0x5f7d8c, S.rail);
    for (const [x0, x1] of [
      [-13.4, -7.6],
      [-5.2, 4.1],
      [6.5, 13.4],
    ])
      b.quad([x0, DECK, 4.7], [x1, DECK, 4.7], [x1, DECK + 1.05, 4.7], [x0, DECK + 1.05, 4.7]);
    b.ink(0x5f7d8c, S.steel);
    for (const [x0, x1] of [
      [-13.4, -7.6],
      [-5.2, 4.1],
      [6.5, 13.4],
    ])
      b.box((x0 + x1) / 2, DECK + 1.02, 4.7, x1 - x0, 0.06, 0.07, 1, '');
  }
  gangway(b, -6.4, 4.9, -9, 18, 13);
  gangway(b, 5.3, 4.9, 6.8, 18.8, 11);
  for (const x of [-9, 0, 9]) b.halo(x, 4.1, 0, 0.5);
  b.halo(-17.2, 3.4, 3, 0.4);
}
function above(b) {
  b.at(-3582, -513.5, -0.322, 0);
  for (const z of [-5, 2]) b.flood(0, 3.6, z, 1.2, 4.5, WARM);
  b.flood(-13, 3.4, 15, 1, 4, WARM);
  hall(b, 0, -1.5, 9.5, 15, 4.3, 2, 3);
  hall(b, -1.5, 0.5, 15.5, 6, 3.8, 3, 1);
  hall(b, 7.6, -3.5, 5.4, 12, 3.5, 1, 3);
  gangway(b, -8, 3.4, -12.5, 15, 12.5);
  b.halo(0, 4, 3, 0.5);
}
// floor and roof on posts: middle, size, height of the eaves, where the posts stand
function hall(b, x, z, l, w, h, nx, nz) {
  const f = b.fine;
  b.ink(0xa9a294, S.concrete).box(x, DECK - 0.5, z, l, 0.5, w, 1, '');
  if (f) {
    b.ink(0x7d776b, S.concrete);
    for (let i = 0; i <= nx; i++)
        for (let j = 0; j <= nz; j++)
          b.rod([x + (i / nx - 0.5) * (l - 1.4), -4, z + (j / nz - 0.5) * (w - 1.4)], [x + (i / nx - 0.5) * (l - 1.4), DECK - 0.4, z + (j / nz - 0.5) * (w - 1.4)], 0.24, 0.24, 8); // prettier-ignore
    b.ink(WHITE, S.chalk);
    for (let i = 0; i <= nx; i++)
      for (let j = 0; j <= nz; j += nz) {
        const [px, pz] = [x + (i / nx - 0.5) * (l - 1.8), z + (j / nz - 0.5) * (w - 1.8)];
        b.box(px, DECK, pz, 0.5, 0.35, 0.5, 1).box(px, DECK + 0.35, pz, 0.34, h - DECK - 0.35, 0.34, 1, 'tb');
        b.box(px, h - 0.45, pz, 0.6, 0.2, 0.6, 1, '');
      }
  }
  // flat roof: fascia in two steps, a parapet, grey sheet inside it
  b.ink(WHITE, S.chalk).box(x, h - 0.25, z, l - 0.5, 0.3, w - 0.5, 1, '');
  b.box(x, h + 0.05, z, l, 0.35, w, 1, '');
  b.ink(0xc9c6bb, S.lead).box(x, h + 0.4, z, l - 0.9, 0.22, w - 0.9, 0.98);
  if (f) {
    b.ink(WHITE, S.chalk);
    for (const k of [-1, 1]) {
      b.box(x, h + 0.4, z + k * (w / 2 - 0.22), l, 0.42, 0.24, 1);
      b.box(x + k * (l / 2 - 0.22), h + 0.4, z, 0.24, 0.42, w, 1);
    }
    b.ink(0xffffff, S.led).shine(WARM);
    for (let i = 0; i < nx; i++) b.box(x + ((i + 0.5) / nx - 0.5) * (l - 1.8), h - 0.31, z, 1.3, 0.06, 0.16, 1, 't');
    b.shine(null);
  }
}
// from the hall at x, z0 down to a pontoon of length l round x1, z1
function gangway(b, x, z0, x1, z1, l) {
  b.halo(x1, WL + 3.4, z1, 0.5);
  const f = b.fine,
    e = z1 - 2.6,
    y1 = WL + 0.95;
  b.ink(0x8d9aa0, S.steel).quad([x - 1.1, DECK, z0], [x - 1.1, y1, e], [x + 1.1, y1, e], [x + 1.1, DECK, z0]);
  b.quad([x - 1.1, DECK - 0.35, z0], [x + 1.1, DECK - 0.35, z0], [x + 1.1, y1 - 0.35, e], [x - 1.1, y1 - 0.35, e]);
  if (f)
    for (const k of [-1.1, 1.1]) {
      b.ink(0xdfe3e2, S.lattice).quad([x + k, DECK, z0], [x + k, y1, e], [x + k, y1 + 1.15, e], [x + k, DECK + 1.15, z0]);
      b.ink(0xdfe3e2, S.steel);
      b.beam([x + k, DECK + 1.15, z0], [x + k, y1 + 1.15, e], 0.09, 0.09);
      b.beam([x + k, DECK - 0.1, z0], [x + k, y1 - 0.1, e], 0.14, 0.3);
    }
  // pontoon: steel hull, planks, tyres along the side, a low roof on four posts, mooring piles
  b.ink(0x4d6470, S.steel).box(x1, WL - 0.6, z1, l, 1.4, 5.8, 1);
  b.ink(0x9a8768, S.paving).box(x1, WL + 0.8, z1, l - 0.3, 0.1, 5.5, 1);
  b.ink(0xd8d9d2, S.lead).box(x1, WL + 3.6, z1, l - 2.6, 0.55, 4.4, 0.72, '');
  if (!f) return;
  b.ink(0xe2e2da, S.steel);
  for (const k of [-1, 1]) for (const q of [-1, 0, 1]) b.rod([x1 + q * (l / 2 - 1.8), WL + 0.9, z1 + k * 1.8], [x1 + q * (l / 2 - 1.8), WL + 3.62, z1 + k * 1.8], 0.07, 0.07, 6); // prettier-ignore
  b.ink(0x57493a, S.concrete);
  for (const k of [-1, 1])
    b.rod([x1 + k * (l / 2 + 0.35), -5, z1 - 2], [x1 + k * (l / 2 + 0.35), WL + 2.9, z1 - 2], 0.26, 0.24, 9);
  b.small((t) => {
    t.ink(0x1d1d1c, S.steel);
    for (let q = 0; q < 6; q++)
      t.push()
        .move(x1 + (q / 5 - 0.5) * (l - 1.4), WL + 0.35, z1 + 2.98)
        .size(1, 1, 0.5)
        .loft(
          [
            [0.2, -0.3],
            [0.42, -0.3],
            [0.46, 0],
            [0.42, 0.3],
            [0.2, 0.3],
          ],
          9,
        )
        .pop();
    t.ink(0xd7742a, S.smooth);
    for (const q of [-0.3, 0.3])
      t.push()
        .move(x1 + q * l, WL + 1.9, z1 - 1.86)
        .loft(
          [
            [0.24, -0.07],
            [0.36, -0.07],
            [0.36, 0.07],
            [0.24, 0.07],
          ],
          10,
        )
        .pop();
  });
}
