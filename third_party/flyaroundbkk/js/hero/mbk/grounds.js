// What stands about between the buildings: parked cars in the rows the photo shows, motorbikes, booths, walls and gates, food carts.
import { angle, dist, lerp } from './plan.js';
const { PI, floor } = Math;
const PAINT = [0xe8e8e4, 0xe8e8e4, 0xd0d3d4, 0x9ba0a3, 0x2a2d30, 0x2a2d30, 0x5a6066, 0x7d1f1c, 0x24364f, 0x8d8370];
export function grounds(k) {
  const r = k.U.rnd(6.1),
    car = k.prop('mb-car', (b) => {
      // body, cabin with dark glass, wheels, lamps; 4.4 m long along x
      b.ink(0xffffff, k.H.metal).box(0, 0.32, 0, 4.4, 0.5, 1.74, 0.97).box(-0.1, 0.8, 0, 2.7, 0.1, 1.6);
      b.ink(0x1a2023, k.H.mirror).box(-0.15, 0.82, 0, 2.6, 0.55, 1.6, 0.8);
      b.ink(0xffffff, k.H.metal).box(-0.15, 1.36, 0, 1.75, 0.06, 1.3);
      b.ink(0x15171a, k.H.plain).box(0, 0.2, 0, 4.1, 0.16, 1.6);
      for (const x of [-1.35, 1.35]) for (const z of [-0.8, 0.8]) b.push().move(x, 0.31, z - 0.09).tilt(PI / 2).loft([[0.31, 0], [0.31, 0.18]], 10).pop(); // prettier-ignore
      b.ink(0xf4f2e4, k.H.plain).box(2.19, 0.55, 0.6, 0.05, 0.14, 0.36).box(2.19, 0.55, -0.6, 0.05, 0.14, 0.36);
      b.ink(0xa01a14, k.H.plain).box(-2.19, 0.58, 0.62, 0.05, 0.14, 0.34).box(-2.19, 0.58, -0.62, 0.05, 0.14, 0.34);
    }, { range: 520 }), // prettier-ignore
    bike = k.prop('mb-bike', (b) => {
      b.ink(0x17191b, k.H.plain);
      for (const x of [-0.6, 0.6]) b.push().move(x, 0.29, -0.05).tilt(PI / 2).loft([[0.29, 0], [0.29, 0.1]], 9).pop(); // prettier-ignore
      b.ink(0xffffff, k.H.metal).box(0.05, 0.36, 0, 1, 0.28, 0.24).box(0.5, 0.5, 0, 0.16, 0.45, 0.34);
      b.ink(0x1c1c1e, k.H.plain).box(-0.25, 0.7, 0, 0.75, 0.1, 0.26).box(0.5, 0.98, 0, 0.05, 0.05, 0.66);
    }, { range: 200 }), // prettier-ignore
    // a row of cars side by side from p to q, noses turned by t; some bays are empty
    row = (p, q, t = PI / 2, full = 0.86, step = 2.55) => {
      const n = floor(dist(p, q) / step),
        a = angle(p, q);
      for (let i = 0; i < n; i++) if (r() < full) car(...lerp(p, q, (i + 0.5) / n), 0.17, { a: a + t + (r() < 0.4 ? PI : 0) + r.in(-0.03, 0.03), color: r.pick(PAINT), size: [r.in(0.92, 1.06), r.in(0.94, 1.22), 1] }); // prettier-ignore
    },
    bikes = (p, q) => {
      const n = floor(dist(p, q) / 0.75),
        a = angle(p, q);
      for (let i = 0; i < n; i++) if (r() < 0.9) bike(...lerp(p, q, (i + 0.5) / n), 0.17, { a: a + PI / 2 + r.in(-0.15, 0.15), color: r.pick([0x22252a, 0xa82218, 0x1f4b8a, 0xd8d8d4, 0xd9762c]) }); // prettier-ignore
    };
  // east of the gymnasium, beside the pools, west lane
  row([-139.6, 96], [-131.6, 152]);
  row([-150, -26], [-143.4, 18], PI / 2, 0.7);
  row([-155.6, -22], [-151, 8], PI / 2, 0.55);
  row([-242.6, 84], [-236.4, 122], PI / 2, 0.7);
  row([-258, -20], [-247, 40], 0, 0.4, 5.6);
  row([-146.6, -82], [-138, -26], PI / 2, 0.8);
  // delivery vans nose in along the back of the mall
  row([-134.4, -4], [-130.4, 26], 0.9, 0.8, 3.4);
  row([-232, 172.4], [-226.6, 204], PI / 2, 0.6);
  // yards of the Kasemsan lanes
  row([-42.4, 448.6], [-37.4, 466], 0, 0.8);
  row([-63, 471.4], [-60.6, 484]);
  row([-58, 470], [-55.4, 484], PI / 2, 0.7);
  row([-222, 442], [-218.6, 458]);
  row([-27, 449], [-13, 446.8], PI / 2, 0.8);
  row([-66, 288.6], [-28, 283], PI / 2, 0.8);
  row([-118, 422], [-104, 419.6], PI / 2, 0.8);
  bikes([-128, 218], [-122, 217]);
  bikes([-150.6, 262], [-147.8, 280]);
  bikes([-214, 352], [-204, 350.4]);
  bikes([-160, 416], [-148, 414]);
  bikes([-64, 296], [-46, 293.4]);
  bikes([-5.6, 429.8], [16, 426.4]);
  // guard booths and lifting bars at the gates
  k.solid((b) => {
    for (const [x, y, a] of [
      [-137, 158, 1.4],
      [-246, 70, 1.4],
      [-20, 291, -0.14],
      [22, 456, 1.4],
      [-60, 452, -0.14],
      [-190, -98, -0.15],
    ]) {
      // prettier-ignore
      b.at(x, y, a, 0).ink(0xe6e3d8, k.H.plain).box(0, 0, 0, 1.7, 1, 1.7).ink(0x25313a, k.H.mirror).box(0, 1, 0, 1.6, 1.1, 1.6).ink(0x8a4a38, k.H.sheet).box(0, 2.1, 0, 2.3, 0.18, 2.3); // prettier-ignore
      b.ink(0xf0efe8, k.H.plain).box(1.6, 0, 0, 0.25, 1, 0.25).box(4.2, 0.92, 0, 5.4, 0.09, 0.09).ink(0xb8281e, k.H.plain).box(3, 0.915, 0, 0.8, 0.1, 0.1).box(5, 0.915, 0, 0.8, 0.1, 0.1); // prettier-ignore
    }
    // walls round the stadium garden and the old office yard
    b.ink(0xcfc8b8, k.H.plain);
    for (const [p, q] of [
      [
        [-268, -96],
        [-262, -58],
      ],
      [
        [-201, -64],
        [-203, -100],
      ],
      [
        [-150, 96],
        [-158, 52],
      ],
      [
        [-90, 424],
        [-66, 420],
      ],
      [
        [-104, 470],
        [-101, 488],
      ],
    ])
      // prettier-ignore
      b.at((p[0] + q[0]) / 2, (p[1] + q[1]) / 2, angle(p, q), 0).box(0, 0, 0, dist(p, q), 1.7, 0.22).box(0, 1.7, 0, dist(p, q), 0.12, 0.4);
    // food carts under umbrellas on the lane to the station and by the stadium gate
    for (const [x, y, a, c] of [[-133, 214, -0.16, 0xc8382a], [-128.6, 213.4, -0.16, 0x2f7d5a], [-136, 164, 1.4, 0xd9a22c], [-135.6, 169, 1.4, 0x2a5fa0], [-101, 352, 1.4, 0xc8382a], [-100, 357, 1.4, 0xe0b23a], [-126, 384, 1.4, 0x2f7d5a]]) // prettier-ignore
      b.at(x, y, a, 0).ink(0xb9bfc0, k.H.steel).box(0, 0.3, 0, 1.9, 0.6, 0.8).ink(0xd7e4e4, k.H.pane).box(0, 0.9, 0, 1.8, 0.45, 0.7).ink(c, k.H.cloth).loft([[1.5, 2.1], [0.02, 2.75]], 8).ink(0x8d9294, k.H.steel).box(0.7, 0, 0, 0.05, 2.7, 0.05); // prettier-ignore
  });
  for (const [x, y] of [[-133, 214], [-128.6, 213.4], [-136, 164], [-135.6, 169], [-101, 352], [-100, 357], [-126, 384]]) k.lamp(x, y, 1.95, { color: 0xfff0cc, size: 0.16, power: 1.8 }).glow(x, y, 3.4, 0xffdca0, 1.3, 0.27); // prettier-ignore
}
