// Rotterdam's hand-made parts.
import { M } from '../../build.js';
export const mods = {};
const BLUE = 0xb9d3e4, CONCRETE = 0xb8b6ae; // prettier-ignore
export const landmarks = [
  {
    name: 'Erasmusbrug',
    x: 305, // metres east of the origin in js/city.js
    y: -550, // metres north of it
    f(b) {
      // x runs along the deck from the pylon to the north bank (main span 280 m), z across it; the mapped pier and deck give both
      b.at(305, -550, Math.atan2(258, -420)).move(0, 0, 0.9);
      const D = 14, // the road, as roads.py lays it
        KNEE = [-24, 76],
        TOP = [-35, 139],
        mast = (y) => KNEE[0] + ((TOP[0] - KNEE[0]) * (y - KNEE[1])) / (TOP[1] - KNEE[1]);
      b.ink(CONCRETE, M.stone);
      b.box(0, -3, 0, 19, 9, 57).box(-100, -3, 0, 44, 12, 60).box(-168, -3, 0, 26, 12, 58).box(283, -3, 0, 9, 14, 27);
      // the deck's steel edges, either side of the generated road
      b.ink(BLUE, M.plain);
      for (const s of [1, -1]) b.box(91, D - 2.4, s * 17.2, 384, 2.9, 1.4);
      b.ink(0x4a4c4f, M.plain).box(91, D - 2.6, 0, 384, 2.6, 33); // the road itself: ground.js takes the generated one away
      b.ink(0x9a4a3a, M.plain).box(91, D, 14.4, 384, 0.06, 4).box(91, D, -14.4, 384, 0.06, 4); // red cycle paths
      b.ink(0xd8d8d2, M.plain);
      for (const z of [-3.4, 3.4, -12, 12]) b.box(91, D, z, 384, 0.07, 0.25);
      // two legs that lean back and meet at the knee, and the mast above it
      for (const s of [1, -1]) b.rod([7, 4, s * 23], [KNEE[0], KNEE[1], s * 3.1], 4.4, 3.3, 8);
      b.rod([KNEE[0] + 1.6, KNEE[1] - 6, 0], [mast(128), 128, 0], 5.2, 3, 10);
      b.rod([mast(128), 128, 0], [TOP[0] - 0.8, TOP[1], 0], 3, 1.5, 10);
      // sixteen pairs of stays to the main span, four thick pairs back to the pier behind
      b.ink(0xe6eef2, M.metal);
      for (let i = 0; i < 16; i++) {
        const t = i / 15,
          y = 82 + t * 50,
          x = 44 + t * 222;
        for (const s of [1, -1]) b.rod([mast(y), y, s * 1.6], [x, D, s * 16.6], 0.26, 0.26, 4);
      }
      for (let i = 0; i < 4; i++) for (const s of [1, -1]) b.rod([mast(124 + i * 4), 124 + i * 4, s * 1.4], [-92 - i * 5, D - 1, s * 16.6], 0.5, 0.5, 5); // prettier-ignore
    },
  },
];
