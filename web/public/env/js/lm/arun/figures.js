// The population of the temple: supporters under the ledges, bird-women in their niches, Indra on his three-headed elephant,
// riders, stone Chinamen, seated Buddhas and the two giants. All face +z, stand on y = 0, and are drawn as instances.
import { K } from './skin.js';
const TINT = 0xffffff, // takes the copy's own colour
  GOLD = 0xd9a02f,
  WHITE = 0xe9e5da,
  { PI, sin, cos } = Math;
const pair = (f) => (f(1), f(-1));
// arms, legs and trunk of a squatting supporter, 1.5 m to the palms of his hands
function squat(b, cloth) {
  const g = 6;
  b.half = true; // their backs are to the wall
  b.ink(TINT, K.paint);
  pair((s) => {
    b.tube([[s * 0.1, 0.62, 0, 0.1], [s * 0.34, 0.45, 0.19, 0.1], [s * 0.355, 0.36, 0.2, 0.08], [s * 0.3, 0.06, 0.1, 0.055]], g); // prettier-ignore
    b.tube([[s * 0.19, 1.05, 0, 0.07], [s * 0.42, 1.07, 0.07, 0.068], [s * 0.45, 1.13, 0.08, 0.058], [s * 0.36, 1.4, 0.06, 0.045]], g); // prettier-ignore
    b.box(s * 0.36, 1.38, 0.08, 0.16, 0.07, 0.2);
  });
  b.ink(cloth, K.figure, 0.2);
  pair((s) => {
    b.box(s * 0.31, 0, 0.17, 0.13, 0.09, 0.3, 0.8);
    b.limb([s * 0.32, 0.14, 0.12], [s * 0.35, 0.36, 0.19], 0.085, 0.1, g);
    b.limb([s * 0.17, 1.04, 0], [s * 0.36, 1.13, 0.03], 0.12, 0.05, g); // pauldrons
  });
  b.rev([[0.2, 0.42], [0.25, 0.55], [0.17, 0.72], [0.19, 0.92], [0.21, 1.02], [0.09, 1.12]], 8, 0, 0, 0, 1, 0.78); // prettier-ignore
  b.ink(GOLD, K.gold).rev([[0.185, 0.68], [0.2, 0.72], [0.185, 0.76]], 8, 0, 0, 0, 1.05, 0.85); // prettier-ignore
  b.rev([[0.23, 0.98], [0.245, 1.02], [0.11, 1.12]], 8, 0, 0, 0, 1, 0.85); // prettier-ignore
  b.ink(cloth, K.figure, 0.6).plate([[-0.1, 0.62], [-0.13, 0.12], [0, 0.04], [0.13, 0.12], [0.1, 0.62]], 0.22, 0.03); // prettier-ignore
}
// the same company from some way off, some 80 triangles each
function squatLow(b, cloth) {
  b.half = true;
  b.ink(TINT, K.paint);
  pair((s) => {
    b.limb([s * 0.12, 0.6, 0], [s * 0.36, 0.42, 0.2], 0.12, 0.1, 3);
    b.limb([s * 0.21, 1.05, 0], [s * 0.45, 1.08, 0.08], 0.11, 0.07, 3);
    b.limb([s * 0.45, 1.08, 0.08], [s * 0.36, 1.45, 0.07], 0.07, 0.07, 3);
  });
  b.ball(0, 1.22, 0.03, 0.12, 0.13, 0.13, 5, 3);
  b.ink(cloth, K.figure, 0.2).rev([[0.23, 0.42], [0.17, 0.74], [0.22, 1.02], [0.09, 1.12]], 5, 0, 0, 0, 1, 0.78); // prettier-ignore
  pair((s) => b.limb([s * 0.35, 0.44, 0.2], [s * 0.31, 0.02, 0.14], 0.1, 0.09, 3));
  b.quad([-0.12, 0.08, 0.23], [0.12, 0.08, 0.23], [0.1, 0.62, 0.23], [-0.1, 0.62, 0.23]);
  b.ink(GOLD, K.gold).rev([[0.14, 1.29], [0.1, 1.38], [0.01, 1.62]], 4); // prettier-ignore
}
export const demonLow = (b) => squatLow(b, 0x3c5a86);
export const monkeyLow = (b) => squatLow(b, 0x9c5a2c);
export function demon(b) {
  squat(b, 0x3c5a86);
  b.ink(TINT, K.paint).ball(0, 1.22, 0.03, 0.115, 0.13, 0.12, 8, 5);
  b.box(0, 1.17, 0.12, 0.12, 0.05, 0.07);
  b.ink(WHITE, K.paint);
  pair(
    (s) => (
      b.limb([s * 0.045, 1.17, 0.16], [s * 0.055, 1.23, 0.18], 0.012, 0.003, 3),
      b.ball(s * 0.045, 1.26, 0.135, 0.022, 0.022, 0.02, 5, 3)
    ),
  );
  b.ink(GOLD, K.gold).rev([[0.135, 1.29], [0.14, 1.32], [0.1, 1.35], [0.105, 1.38], [0.06, 1.42], [0.065, 1.44], [0.02, 1.52], [0.008, 1.62]], 7, 0, 0, 0.01); // prettier-ignore
  pair((s) => b.plate([[s * 0.11, 1.2], [s * 0.19, 1.24], [s * 0.16, 1.38], [s * 0.12, 1.32]], 0.02, 0.02)); // prettier-ignore
}
export function monkey(b) {
  squat(b, 0x9c5a2c);
  b.ink(TINT, K.paint).ball(0, 1.21, 0.02, 0.12, 0.115, 0.115, 8, 5);
  b.ball(0, 1.165, 0.12, 0.065, 0.05, 0.07, 6, 4);
  b.ink(WHITE, K.paint);
  pair((s) => (b.ball(s * 0.045, 1.25, 0.115, 0.022, 0.022, 0.02, 5, 3), b.ball(s * 0.125, 1.22, 0, 0.03, 0.04, 0.02, 5, 3)));
  b.ink(GOLD, K.gold).rev([[0.125, 1.28], [0.13, 1.31], [0.08, 1.36], [0.03, 1.41], [0.01, 1.5]], 7); // prettier-ignore
}
// bird-woman with her niche: pilasters and a pointed arch 1.1 m wide, 1.3 m high
export function kinnari(b) {
  b.half = true;
  b.ink(WHITE, K.mosaic, 0.3);
  pair((s) => b.box(s * 0.45, 0.02, 0.05, 0.1, 0.68, 0.14));
  b.ink(WHITE, K.jewel, 0.3).box(0, 0, 0.06, 1.0, 0.1, 0.18);
  // arch as a band of facets
  const A = [];
  for (let i = 0; i <= 8; i++) {
    const t = i / 8,
      a = PI * t,
      r = 0.4,
      up = 1 + 0.35 * (1 - Math.abs(2 * t - 1)) ** 2;
    A.push([cos(a) * r, 0.68 + sin(a) * r * up]);
  }
  b.ink(WHITE, K.leaf, 0.4);
  for (let i = 0; i < 8; i++) {
    const [x, y] = A[i],
      [u, v] = A[i + 1],
      e = (p, q) => [p * 1.28, 0.68 + (q - 0.68) * 1.3];
    b.quad([x, y, 0.14], [...e(x, y), 0.12], [...e(u, v), 0.12], [u, v, 0.14]);
    b.quad([u, v, 0], [x, y, 0], [x, y, 0.14], [u, v, 0.14], 0.6);
  }
  // she stands on bird's legs, hands before her breast, tail feathers curling up behind
  b.ink(TINT, K.figure, 0.4);
  b.rev([[0.05, 0.3], [0.13, 0.42], [0.1, 0.56], [0.075, 0.6]], 7, 0, 0, 0.12, 1, 0.8); // prettier-ignore
  pair(
    (s) => (
      b.limb([s * 0.06, 0.36, 0.12], [s * 0.07, 0.1, 0.13], 0.035, 0.018, 5),
      b.box(s * 0.07, 0.09, 0.16, 0.08, 0.025, 0.12)
    ),
  );
  b.plate([[0.05, 0.36], [0.26, 0.3], [0.34, 0.52], [0.28, 0.74], [0.22, 0.56], [0.1, 0.5]], 0.07, 0.02); // prettier-ignore
  b.plate([[-0.05, 0.36], [-0.26, 0.3], [-0.34, 0.52], [-0.28, 0.74], [-0.22, 0.56], [-0.1, 0.5]], 0.07, 0.02); // prettier-ignore
  b.ink(0xd8c39c, K.paint).rev([[0.07, 0.58], [0.075, 0.68], [0.09, 0.74], [0.03, 0.8]], 7, 0, 0, 0.12, 1, 0.75); // prettier-ignore
  pair(
    (s) => (
      b.limb([s * 0.09, 0.74, 0.12], [s * 0.13, 0.62, 0.17], 0.024, 0.02, 5),
      b.limb([s * 0.13, 0.62, 0.17], [s * 0.02, 0.69, 0.22], 0.02, 0.015, 5)
    ),
  );
  b.ball(0, 0.855, 0.12, 0.052, 0.062, 0.055, 7, 5);
  b.ink(GOLD, K.gold).rev([[0.062, 0.885], [0.06, 0.91], [0.035, 0.94], [0.02, 1.0], [0.005, 1.08]], 6, 0, 0, 0.115); // prettier-ignore
  b.rev([[0.1, 0.73], [0.1, 0.75], [0.04, 0.79]], 7, 0, 0, 0.12, 1, 0.8); // prettier-ignore
}
export function kinnariLow(b) {
  b.half = true;
  b.ink(WHITE, K.leaf, 0.4);
  const A = [[0.42, 0.02], [0.42, 0.68], [0.29, 1.03], [0, 1.22], [-0.29, 1.03], [-0.42, 0.68], [-0.42, 0.02]]; // prettier-ignore
  for (let i = 0; i < 6; i++) {
    const [x, y] = A[i],
      [u, v] = A[i + 1];
    b.quad([x, y, 0.14], [x * 1.26, y > 0.7 ? y * 1.08 : y, 0.12], [u * 1.26, v > 0.7 ? v * 1.08 : v, 0.12], [u, v, 0.14]);
    b.quad([u, v, 0], [x, y, 0], [x, y, 0.14], [u, v, 0.14], 0.6);
  }
  b.ink(TINT, K.figure, 0.4).rev([[0.05, 0.08], [0.13, 0.42], [0.075, 0.6]], 5, 0, 0, 0.12, 1, 0.8); // prettier-ignore
  pair((s) => b.tri([s * 0.05, 0.36, 0.07], [s * 0.3, 0.32, 0.07], [s * 0.27, 0.74, 0.07]));
  b.ink(0xd8c39c, K.paint).rev([[0.07, 0.58], [0.1, 0.74], [0.05, 0.84], [0.05, 0.9]], 5, 0, 0, 0.12, 1, 0.8); // prettier-ignore
  b.ink(GOLD, K.gold).rev([[0.065, 0.89], [0.03, 0.96], [0.005, 1.08]], 4, 0, 0, 0.12); // prettier-ignore
}
// Indra on Erawan: 3.4 m wide, 3.9 m high
export function indra(b) {
  const E = 0xdedbd0;
  b.ink(E, K.paint);
  b.ball(0, 1.25, 0.1, 0.72, 0.62, 0.95, 12, 8);
  pair((s) => {
    b.tube([[s * 0.42, 1.25, 0.66, 0.3], [s * 0.45, 0.8, 0.74, 0.23], [s * 0.46, 0.3, 0.78, 0.18], [s * 0.47, 0.12, 0.79, 0.22], [s * 0.47, 0.02, 0.79, 0.22]], 9); // prettier-ignore
    b.tube([[s * 0.4, 1.25, -0.45, 0.32], [s * 0.44, 0.75, -0.42, 0.22], [s * 0.45, 0.3, -0.5, 0.18], [s * 0.45, 0.12, -0.5, 0.22], [s * 0.45, 0.02, -0.5, 0.22]], 9); // prettier-ignore
  });
  for (const k of [-1, 0, 1]) {
    b.push()
      .move(k * 0.6, 1.5 - Math.abs(k) * 0.08, 0.78 - Math.abs(k) * 0.24)
      .turn(k * 0.8);
    // skull with its two domes, cheeks, and a trunk that curls at the tip
    b.ink(E, K.paint).ball(0, 0.08, 0.14, 0.33, 0.36, 0.38, 9, 6);
    pair((s) => b.ball(s * 0.14, 0.33, 0.14, 0.18, 0.17, 0.22, 7, 4));
    b.tube([[0, 0.12, 0.34, 0.25], [0, -0.1, 0.52, 0.2], [0, -0.4, 0.62, 0.155], [0, -0.78, 0.6, 0.12], [0, -1.02, 0.64, 0.095], [0, -1.14, 0.76, 0.08], [0, -1.08, 0.9, 0.065], [0, -0.96, 0.93, 0.05]], 8); // prettier-ignore
    // ears spread wide, rosy inside
    b.ink(0xe4d3c8, K.paint);
    pair((s) => b.plate([[s * 0.24, 0.38], [s * 0.42, 0.47], [s * 0.58, 0.38], [s * 0.64, 0.16], [s * 0.58, -0.14], [s * 0.44, -0.36], [s * 0.34, -0.3], [s * 0.26, -0.1]], 0.1, 0.05)); // prettier-ignore
    b.ink(0xf6f1e2, K.paint);
    pair(
      (s) =>
      b.tube([[s * 0.16, -0.1, 0.4, 0.055], [s * 0.23, -0.34, 0.66, 0.042], [s * 0.25, -0.38, 0.82, 0.032], [s * 0.2, -0.26, 1.02, 0.008]], 5), // prettier-ignore
    );
    b.ink(0x120d0c, K.paint);
    pair((s) => b.ball(s * 0.25, 0.12, 0.38, 0.035, 0.045, 0.035, 5, 3));
    // gilded net over the brow and a small crown
    b.ink(GOLD, K.gold).plate([[-0.2, 0.42], [-0.13, 0.22], [0, 0.04], [0.13, 0.22], [0.2, 0.42]], 0.52, 0.03); // prettier-ignore
    b.rev([[0.17, 0.42], [0.19, 0.49], [0.12, 0.55], [0.13, 0.6], [0.05, 0.68], [0.01, 0.88]], 7, 0, 0, 0.14); // prettier-ignore
    b.pop();
  }
  // caparison
  b.ink(0x8e2a24, K.figure, 0.3).rev([[0.78, 1.05], [0.76, 1.35], [0.62, 1.7], [0.3, 1.88]], 12, 0, 0, -0.05, 1, 1.1); // prettier-ignore
  b.ink(GOLD, K.gold).rev([[0.8, 1.0], [0.81, 1.08], [0.78, 1.1]], 12, 0, 0, -0.05, 1, 1.1); // prettier-ignore
  // the god, one hand raised with his sceptre
  b.push().move(0, 1.8, 0).size(1.08);
  b.ink(0x3f7d5c, K.paint);
  b.tube(
    [
      [-0.2, 0.95, 0, 0.085],
      [-0.45, 1.05, 0.09, 0.065],
      [-0.51, 1.14, 0.1, 0.058],
      [-0.46, 1.45, 0.12, 0.045],
    ],
    8,
  );
  b.tube(
    [
      [0.2, 0.95, 0, 0.085],
      [0.4, 0.72, 0.1, 0.066],
      [0.4, 0.64, 0.14, 0.06],
      [0.2, 0.55, 0.32, 0.045],
    ],
    8,
  );
  b.ball(0, 1.2, 0.02, 0.12, 0.145, 0.125, 9, 6);
  b.ink(0x2f4f86, K.figure, 0.7).rev([[0.2, 0.3], [0.19, 0.55], [0.22, 0.88], [0.25, 0.96], [0.08, 1.08]], 10, 0, 0, 0, 1, 0.75); // prettier-ignore
  pair(
    (s) =>
    b.tube([[s * 0.12, 0.34, 0, 0.15], [s * 0.4, 0.24, 0.38, 0.12], [s * 0.47, 0.12, 0.42, 0.1], [s * 0.5, -0.28, 0.3, 0.065], [s * 0.51, -0.34, 0.48, 0.03]], 8), // prettier-ignore
  );
  b.ink(GOLD, K.gold).rev([[0.27, 0.9], [0.28, 0.95], [0.1, 1.08]], 10, 0, 0, 0, 1, 0.8); // prettier-ignore
  b.rev([[0.145, 1.28], [0.15, 1.32], [0.11, 1.38], [0.115, 1.42], [0.07, 1.5], [0.075, 1.53], [0.03, 1.66], [0.005, 1.95]], 9); // prettier-ignore
  pair((s) =>
    b.plate(
      [
        [s * 0.24, 0.98],
        [s * 0.42, 1.1],
        [s * 0.28, 1.06],
      ],
      0,
      0.05,
    ),
  );
  b.limb([-0.46, 1.3, 0.12], [-0.46, 1.9, 0.12], 0.02, 0.02, 5).rev([[0.02, 0], [0.09, 0.08], [0.02, 0.26]], 6, -0.46, 1.9, 0.12); // prettier-ignore
  b.pop();
}
// god of the wind on his white horse, in the niches of the satellites; 1.7 m wide, 1.9 m high
export function rider(b) {
  b.push().turn(PI / 2 - 0.5);
  b.ink(0xe8e4d8, K.figure, 0.2).ball(0, 0.78, 0, 0.22, 0.24, 0.46, 9, 6);
  for (const [x, z, k] of [
    [0.12, 0.34, 0.16],
    [-0.12, 0.34, 0.02],
    [0.12, -0.32, -0.12],
    [-0.12, -0.32, 0.06],
  ]) {
    // prettier-ignore
    b.limb([x, 0.7, z], [x, 0.36, z + k], 0.075, 0.045, 6).limb([x, 0.36, z + k], [x, 0.02, z + k * 0.6], 0.045, 0.04, 6);
  }
  b.limb([0, 0.86, 0.38], [0, 1.22, 0.62], 0.15, 0.09, 7).limb([0, 1.24, 0.56], [0, 1.08, 0.88], 0.095, 0.055, 7);
  b.limb([0, 0.85, -0.42], [0, 0.4, -0.62], 0.06, 0.02, 5);
  b.ink(GOLD, K.gold).rev([[0.06, 0], [0.07, 0.05], [0.01, 0.24]], 6, 0, 1.3, 0.56); // prettier-ignore
  b.ink(0x9b3328, K.figure, 0.4).rev([[0.25, 0.82], [0.24, 0.98], [0.1, 1.04]], 8, 0, 0, -0.02, 1, 1.1); // prettier-ignore
  b.ink(0x35704f, K.figure, 0.8).rev([[0.13, 0.98], [0.12, 1.16], [0.15, 1.36], [0.05, 1.46]], 8, 0, 0, -0.02, 1, 0.75); // prettier-ignore
  b.ink(0xd8c39c, K.paint).ball(0, 1.54, 0, 0.075, 0.09, 0.08, 7, 5);
  pair(
    (s) => (
      b.limb([s * 0.14, 1.36, 0], [s * 0.26, 1.18, 0.14], 0.05, 0.04, 5),
      b.limb([s * 0.26, 1.18, 0.14], [s * 0.08, 1.16, 0.34], 0.04, 0.03, 5),
      b.limb([s * 0.12, 1.0, 0], [s * 0.27, 0.62, 0.12], 0.08, 0.05, 6)
    ),
  );
  b.ink(GOLD, K.gold).rev([[0.09, 1.58], [0.092, 1.61], [0.05, 1.67], [0.02, 1.76], [0.004, 1.92]], 7); // prettier-ignore
  b.pop();
}
// ballast stone from China: a warrior and a scholar, 1.9 m with their plinths
export function warrior(b) {
  b.ink(TINT, K.stone).box(0, 0, 0, 0.62, 0.26, 0.5, 0.92);
  b.rev([[0.24, 0.26], [0.26, 0.4], [0.2, 0.85], [0.23, 1.0], [0.17, 1.12], [0.22, 1.34], [0.25, 1.42], [0.09, 1.52]], 8, 0, 0, 0, 1, 0.78); // prettier-ignore
  pair((s) => {
    b.limb([s * 0.23, 1.4, 0], [s * 0.33, 1.16, 0.08], 0.1, 0.08, 4).limb(
      [s * 0.33, 1.16, 0.08],
      [s * 0.1, 1.12, 0.22],
      0.08,
      0.055,
      4,
    );
    b.limb([s * 0.11, 0.5, 0.1], [s * 0.12, 0.27, 0.16], 0.1, 0.09, 4);
  });
  b.plate(
    [
      [-0.14, 0.95],
      [-0.17, 0.42],
      [0, 0.36],
      [0.17, 0.42],
      [0.14, 0.95],
    ],
    0.2,
    0.04,
  );
  b.ball(0, 1.62, 0.01, 0.095, 0.115, 0.1, 7, 4);
  b.limb([0, 1.52, 0.09], [0, 1.36, 0.17], 0.05, 0.012, 5); // beard
  b.rev([[0.125, 1.66], [0.12, 1.72], [0.07, 1.78], [0.03, 1.82], [0.035, 1.88], [0.004, 1.95]], 6); // prettier-ignore
  b.limb([0.12, 0.3, 0.27], [0.1, 1.5, 0.24], 0.022, 0.022, 5).plate([[0.06, 1.42], [0.2, 1.52], [0.22, 1.74], [0.1, 1.86], [0.08, 1.6]], 0.24, 0.025); // prettier-ignore
}
export function scholar(b) {
  b.ink(TINT, K.stone).box(0, 0, 0, 0.6, 0.26, 0.5, 0.92);
  b.rev([[0.27, 0.26], [0.25, 0.42], [0.2, 0.95], [0.2, 1.2], [0.22, 1.36], [0.08, 1.5]], 8, 0, 0, 0, 1, 0.8); // prettier-ignore
  pair((s) =>
    b
      .limb([s * 0.2, 1.36, 0], [s * 0.27, 1.12, 0.1], 0.09, 0.1, 4)
      .limb([s * 0.27, 1.12, 0.1], [s * 0.02, 1.12, 0.22], 0.12, 0.08, 4),
  );
  b.plate(
    [
      [-0.05, 1.05],
      [-0.04, 1.5],
      [0.04, 1.5],
      [0.05, 1.05],
    ],
    0.28,
    0.02,
  );
  b.ball(0, 1.6, 0.01, 0.09, 0.11, 0.095, 7, 4);
  b.box(0, 1.66, -0.01, 0.2, 0.1, 0.2, 0.9).box(0, 1.74, -0.05, 0.16, 0.12, 0.1, 0.8).box(0, 1.7, -0.07, 0.56, 0.035, 0.05);
}
// little stone pagoda, 2.6 m
export function pagoda(b) {
  b.ink(TINT, K.stone).rev([[0.42, 0], [0.42, 0.22], [0.34, 0.26], [0.3, 0.5]], 6); // prettier-ignore
  let y = 0.5;
  for (let i = 0; i < 5; i++) {
    const s = 1 - i * 0.15;
    b.rev([[0.24 * s, y], [0.24 * s, y + 0.24], [0.4 * s, y + 0.25], [0.37 * s, y + 0.3], [0.2 * s, y + 0.37]], 6); // prettier-ignore
    y += 0.36;
  }
  b.rev(
    [
      [0.08, y],
      [0.11, y + 0.08],
      [0.02, y + 0.35],
    ],
    6,
  );
}
// seated Buddha on a lotus, 1.35 m
export function buddha(b) {
  b.ink(0x7a1d18, K.jewel, 0.3).box(0, 0, 0, 0.95, 0.3, 0.7, 0.9);
  b.ink(TINT, K.gold);
  b.rev([[0.44, 0.3], [0.48, 0.36], [0.4, 0.42]], 10, 0, 0, 0.02, 1, 0.72); // prettier-ignore
  b.ball(0, 0.5, 0.06, 0.44, 0.1, 0.27, 10, 4);
  b.rev([[0.2, 0.46], [0.17, 0.62], [0.23, 0.86], [0.2, 0.93], [0.07, 0.99]], 9, 0, 0, -0.03, 1, 0.68); // prettier-ignore
  pair(
    (s) => (
      b.limb([s * 0.22, 0.88, -0.02], [s * 0.31, 0.66, 0.02], 0.065, 0.05, 6),
      b.limb([s * 0.31, 0.66, 0.02], [s * (s > 0 ? 0.06 : 0.28), 0.54, s > 0 ? 0.24 : 0.26], 0.05, 0.035, 6)
    ),
  );
  b.ball(0, 1.1, 0, 0.095, 0.12, 0.1, 8, 6);
  b.rev([[0.08, 1.18], [0.055, 1.24], [0.03, 1.28], [0.04, 1.31], [0.003, 1.46]], 7); // prettier-ignore
}
// guardian giant, 5.9 m to the tip of his crown: hue 0 green (Thotsakan), 1 white (Sahatsadecha)
export function giantLow(b, hue) {
  b.ink(hue ? 0x3b62a0 : 0xa8482a, K.figure, 0.6);
  pair((s) => b.limb([s * 0.4, 2.2, 0], [s * 0.54, 0, 0.1], 0.36, 0.2, 5));
  b.ink(hue ? 0xe4dece : 0x2c7350, K.figure, 0.2).rev([[0.74, 1.45], [0.5, 2.45], [0.7, 3.5], [0.25, 3.95]], 7, 0, 0, 0, 1, 0.72); // prettier-ignore
  pair((s) =>
    b
      .limb([s * 0.7, 3.5, 0], [s * 0.95, 2.85, 0.16], 0.25, 0.18, 4)
      .limb([s * 0.95, 2.85, 0.16], [s * 0.1, 2.62, 0.84], 0.18, 0.12, 4),
  );
  b.ink(hue ? 0xe8e3d6 : 0x2f7a48, K.paint).ball(0, 4.22, 0.03, 0.36, 0.4, 0.37, 7, 4);
  b.ink(GOLD, K.gold).rev([[0.4, 4.45], [0.28, 4.8], [0.08, 5.4], [0.01, 5.92]], 6).limb([0, 0, 0.9], [0, 2.9, 0.9], 0.16, 0.08, 4); // prettier-ignore
}
export function giant(b, hue, near = true) {
  const skin = hue ? 0xe8e3d6 : 0x2f7a48,
    coat = hue ? 0xe4dece : 0x2c7350,
    trim = hue ? 0x3b62a0 : 0xa8482a,
    g = near ? 12 : 6;
  const lg = (s) => {
    b.ink(coat, K.figure, 0.3).tube(
      [
        [s * 0.3, 2.25, -0.02, 0.38],
        [s * 0.44, 1.7, 0.06, 0.37],
        [s * 0.53, 1.2, 0.12, 0.25],
      ],
      g,
    );
    b.ink(trim, K.figure, 0.6).tube(
      [
        [s * 0.53, 1.22, 0.12, 0.24],
        [s * 0.54, 0.85, 0.02, 0.25],
        [s * 0.52, 0.28, 0.02, 0.155],
      ],
      g,
    );
    b.ink(GOLD, K.gold).rev([[0.27, 0], [0.29, 0.06], [0.25, 0.14]], g, s * 0.52, 1.08, 0.1).rev([[0.2, 0], [0.23, 0.05], [0.19, 0.12]], g, s * 0.52, 0.32, 0.02); // prettier-ignore
    // shoes with curled toes
    b.ink(trim, K.figure, 0.1)
      .limb([s * 0.52, 0.14, -0.1], [s * 0.62, 0.12, 0.5], 0.17, 0.12, g)
      .limb([s * 0.62, 0.12, 0.5], [s * 0.64, 0.42, 0.68], 0.12, 0.02, near ? 8 : 4);
  };
  pair(lg);
  // coat in overlapping skirts
  b.ink(coat, K.figure, 0.2);
  b.rev([[0.72, 1.42], [0.74, 1.5], [0.6, 2.05], [0.5, 2.45], [0.55, 2.9], [0.68, 3.35], [0.66, 3.62], [0.25, 3.92]], g + 4, 0, 0, 0, 1, 0.72); // prettier-ignore
  b.ink(GOLD, K.gold);
  b.rev([[0.53, 2.32], [0.59, 2.4], [0.59, 2.52], [0.53, 2.6]], g + 4, 0, 0, 0, 1, 0.76); // prettier-ignore
  b.rev([[0.75, 1.36], [0.78, 1.42], [0.74, 1.52]], g + 4, 0, 0, 0, 1, 0.74); // prettier-ignore
  b.rev([[0.7, 3.45], [0.74, 3.56], [0.6, 3.76], [0.27, 3.93]], g + 4, 0, 0, 0, 1, 0.78); // prettier-ignore
  b.ink(trim, K.figure, 0.8);
  b.plate([[-0.22, 2.35], [-0.3, 1.0], [0, 0.72], [0.3, 1.0], [0.22, 2.35]], 0.56, 0.08); // prettier-ignore
  pair((s) => b.plate([[s * 0.26, 2.32], [s * 0.34, 1.2], [s * 0.62, 1.1], [s * 0.52, 2.3]], 0.5, 0.06)); // prettier-ignore
  b.ink(GOLD, K.gold).rev([[0.02, 0], [0.16, 0.08], [0.16, 0.14], [0.02, 0.2]], 8, 0, 2.36, 0.5); // prettier-ignore
  // arms down to the club
  pair((s) => {
    b.ink(coat, K.figure, 0.5)
      .tube([[s * 0.6, 3.56, 0, 0.27], [s * 0.86, 3.2, 0.03, 0.225], [s * 0.96, 2.88, 0.14, 0.175], [s * 0.9, 2.74, 0.3, 0.17], [s * 0.2, 2.62, 0.84, 0.11]], g); // prettier-ignore
    b.ink(GOLD, K.gold)
      .limb([s * 0.5, 3.66, 0], [s * 1.06, 3.92, -0.04], 0.24, 0.02, near ? 8 : 4)
      .limb([s * 0.42, 2.68, 0.64], [s * 0.3, 2.65, 0.75], 0.14, 0.14, g);
    b.ink(skin, K.paint).ball(s * 0.1, 2.62 + s * 0.07, 0.88, 0.16, 0.13, 0.15, near ? 9 : 5, near ? 6 : 3);
  });
  b.ink(trim, K.figure, 0.4).rev([[0.14, 0], [0.19, 0.1], [0.16, 0.5], [0.12, 1.2], [0.09, 2.4], [0.12, 2.5], [0.1, 2.62], [0.13, 2.8], [0.02, 3.0]], g, 0, 0, 0.88); // prettier-ignore
  b.ink(GOLD, K.gold);
  for (const h of [0.3, 0.8, 1.35, 1.9, 2.3]) b.rev([[0.14, 0], [0.19 - h * 0.025, 0.04], [0.13, 0.1]], near ? 10 : 5, 0, h, 0.88); // prettier-ignore
  // head: brow, eyes, nose, grin with tusks
  b.ink(skin, K.paint).ball(0, 4.22, 0.03, 0.36, 0.4, 0.37, g + 2, near ? 9 : 5);
  if (near) {
    b.ball(0, 4.16, 0.36, 0.1, 0.09, 0.12, 8, 6);
    b.ball(0, 4.0, 0.22, 0.24, 0.14, 0.2, 10, 6);
    pair((s) => {
      b.ink(skin, K.paint)
        .limb([s * 0.04, 4.36, 0.36], [s * 0.28, 4.42, 0.24], 0.05, 0.03, 7)
        .ball(s * 0.2, 4.14, 0.26, 0.1, 0.1, 0.1, 8, 5);
      b.ink(0xf4f0e4, K.paint).ball(s * 0.14, 4.29, 0.31, 0.085, 0.07, 0.07, 9, 6);
      b.ink(0x140c0a, K.paint).ball(s * 0.14, 4.285, 0.365, 0.035, 0.035, 0.025, 8, 5);
      b.ink(0xf4f0e4, K.paint).limb([s * 0.13, 3.98, 0.4], [s * 0.18, 4.15, 0.43], 0.03, 0.005, 6);
      b.ink(skin, K.paint).plate([[s * 0.32, 4.05], [s * 0.46, 4.2], [s * 0.45, 4.38], [s * 0.33, 4.32]], -0.02, 0.07); // prettier-ignore
      b.ink(GOLD, K.gold).plate([[s * 0.34, 4.1], [s * 0.56, 4.3], [s * 0.5, 4.75], [s * 0.36, 4.5]], -0.1, 0.05); // prettier-ignore
    });
    b.ink(0x9c1f1c, K.paint).box(0, 3.97, 0.36, 0.26, 0.07, 0.1);
    b.ink(0xf4f0e4, K.paint).box(0, 3.99, 0.38, 0.2, 0.03, 0.09);
  }
  // crown: tiers of small faces on the white one, a tall spired helmet on the green
  b.ink(GOLD, K.gold);
  b.rev([[0.38, 4.44], [0.42, 4.5], [0.38, 4.6], [0.33, 4.64], [0.35, 4.7], [0.28, 4.82], [0.3, 4.87], [0.22, 5.0], [0.24, 5.04], [0.15, 5.18], [0.16, 5.22], [0.08, 5.4], [0.05, 5.6], [0.008, 5.92]], g + 2, 0, 0, 0); // prettier-ignore
  if (near) {
    b.ink(skin, K.paint);
    for (const [n, r, y, q] of hue
      ? [
          [7, 0.3, 4.72, 0.095],
          [6, 0.23, 4.92, 0.08],
          [5, 0.16, 5.1, 0.065],
        ]
      : [
          [5, 0.26, 4.76, 0.08],
          [4, 0.17, 5.06, 0.06],
        ])
      // prettier-ignore
      for (let i = 0; i < n; i++) {
        const a = (i / n) * 2 * PI;
        b.ball(sin(a) * r, y, cos(a) * r, q, q * 1.15, q, 7, 5);
      }
  }
}
// ---- visitors, 1.7 m. TINT is the copy's own colour, TWO a second one, SKIN its skin (see skin.js) ----
const TWO = 0xff00ff,
  SKIN = 0xff0000,
  HAIR = 0x17110e;
// a woman in a hired court costume: wrapped skirt, pleated sash over one shoulder, gilded belt, hair up
export function lady(b, near = true) {
  const g = near ? 9 : 6,
    a = near ? 6 : 4;
  b.ink(TWO, K.cloth, 0.2).rev([[0.17, 0.05], [0.185, 0.12], [0.15, 0.45], [0.17, 0.8], [0.175, 0.92], [0.125, 1.05]], g, 0, 0, 0, 1, 0.78); // prettier-ignore
  b.ink(GOLD, K.gold);
  if (near) b.plate([[-0.05, 1.04], [-0.045, 0.1], [0.045, 0.1], [0.05, 1.04]], 0.135, 0.02).rev([[0.186, 0.1], [0.19, 0.15], [0.176, 0.19]], g, 0, 0, 0, 1, 0.79); // prettier-ignore
  b.rev(
    [
      [0.13, 1.01],
      [0.14, 1.035],
      [0.128, 1.065],
    ],
    g,
    0,
    0,
    0,
    1,
    0.8,
  );
  b.ink(TINT, K.cloth, 0.2).rev([[0.125, 1.05], [0.135, 1.18], [0.15, 1.28], [0.12, 1.34]], g, 0, 0, 0, 1, 0.74); // prettier-ignore
  // the sash hangs down her back
  b.quad([0.16, 0.5, -0.17], [0.03, 0.5, -0.19], [0.05, 1.41, -0.07], [0.15, 1.4, -0.05]);
  if (near) b.quad([-0.1, 1.2, 0.115], [0.02, 1.14, 0.125], [0.16, 1.41, 0.04], [0.08, 1.43, 0.03]);
  b.ink(SKIN, K.paint).rev([[0.135, 1.33], [0.15, 1.38], [0.05, 1.45], [0.045, 1.52]], g, 0, 0, 0, 1, 0.62); // prettier-ignore
  b.tube(
    [
      [-0.14, 1.39, 0, 0.044],
      [-0.215, 1.16, 0.02, 0.036],
      [-0.2, 1.1, 0.06, 0.033],
      [-0.05, 1.05, 0.2, 0.024],
      [0.02, 1.06, 0.22, 0.025],
      [0.04, 1.06, 0.224, 0.004],
    ],
    a,
  );
  b.tube(
    [
      [0.14, 1.39, 0, 0.044],
      [0.208, 1.14, 0.0, 0.036],
      [0.22, 1.05, 0.02, 0.032],
      [0.22, 0.86, 0.07, 0.024],
      [0.22, 0.79, 0.085, 0.027],
      [0.22, 0.75, 0.09, 0.004],
    ],
    a,
  );
  b.ball(0, 1.585, 0.012, 0.074, 0.098, 0.084, near ? 8 : 6, near ? 6 : 4);
  b.ink(HAIR, K.paint).ball(0, 1.615, -0.018, 0.084, 0.088, 0.084, near ? 8 : 6, near ? 5 : 3).ball(0, 1.71, -0.045, 0.045, 0.042, 0.045, 6, 4); // prettier-ignore
  b.ink(GOLD, K.gold).rev([[0.05, 0], [0.058, 0.012], [0.05, 0.03]], 6, 0, 1.675, -0.04); // prettier-ignore
  if (near) {
    b.rev([[0.1, 0], [0.085, 0.022], [0.06, 0.036]], g, 0, 1.4, 0.0, 1, 0.75).rev([[0.034, 0], [0.036, 0.02]], 6, -0.2, 1.1, 0.05).ball(0.085, 1.6, 0.0, 0.012, 0.022, 0.012, 4, 3); // prettier-ignore
    b.ink(0x5a1a14, K.paint).box(0, 1.545, 0.092, 0.03, 0.009, 0.01);
    pair((s) => b.ink(HAIR, K.paint).box(s * 0.03, 1.6, 0.088, 0.022, 0.012, 0.012));
  }
}
// the same with a paper parasol
export function parasol(b, near = true) {
  lady(b, near);
  b.ink(0x6d4a2a, K.wood).limb([-0.08, 0.98, 0.21], [-0.2, 2.0, 0.02], 0.012, 0.012, 4);
  b.ink(TINT, K.paint);
  const n = near ? 14 : 8;
  b.push().move(-0.2, 2.0, 0.02).tilt(-0.16).roll(0.12);
  b.rev(
    [
      [0.56, -0.16],
      [0.4, -0.06],
      [0.03, 0.05],
    ],
    n,
  );
  b.pop();
}
// a traveller: loose trousers or shorts, shirt, hat, bag, telephone held up for a picture
export function traveller(b, near = true) {
  const a = near ? 7 : 5;
  b.ink(SKIN, K.paint);
  pair((s) => b.limb([s * 0.085, 0.5, 0], [s * 0.1, 0.08, -0.01], 0.055, 0.038, a));
  b.ink(0xe8e6e0, K.paint);
  pair((s) => b.box(s * 0.1, 0, 0.035, 0.085, 0.085, 0.25, 0.86));
  b.ink(TWO, K.cloth, 0.3);
  pair((s) => b.limb([s * 0.075, 0.94, 0], [s * 0.095, 0.46, 0.0], 0.1, 0.085, a));
  b.ink(TINT, K.cloth, 0.3).rev([[0.155, 0.84], [0.15, 1.0], [0.17, 1.2], [0.19, 1.36], [0.07, 1.46]], near ? 10 : 7, 0, 0, 0, 1, 0.64); // prettier-ignore
  pair((s) => b.limb([s * 0.18, 1.38, 0], [s * 0.24, 1.18, 0.02], 0.062, 0.056, a));
  b.ink(SKIN, K.paint);
  b.tube(
    [
      [-0.235, 1.24, 0.01, 0.038],
      [-0.23, 1.11, 0.1, 0.037],
      [-0.18, 1.14, 0.19, 0.034],
      [-0.04, 1.38, 0.33, 0.026],
    ],
    a,
  );
  b.tube(
    [
      [0.235, 1.24, 0.01, 0.038],
      [0.24, 1.08, 0.08, 0.037],
      [0.2, 1.11, 0.17, 0.034],
      [0.05, 1.36, 0.33, 0.026],
    ],
    a,
  );
  b.limb([0, 1.42, 0], [0, 1.52, 0.01], 0.05, 0.045, a);
  b.ball(0, 1.6, 0.012, 0.08, 0.108, 0.09, near ? 8 : 6, near ? 6 : 4);
  b.ink(HAIR, K.paint).ball(0, 1.63, -0.02, 0.09, 0.095, 0.09, near ? 8 : 6, near ? 5 : 3);
  b.ink(0x1b1c20, K.paint).box(0.0, 1.36, 0.36, 0.09, 0.16, 0.012);
  b.ink(0xd8c9a4, K.cloth, 0.2).rev([[0.2, 1.655], [0.1, 1.68], [0.095, 1.75], [0.02, 1.775]], near ? 11 : 7, 0, 0, -0.01); // prettier-ignore
  b.ink(0x3a4650, K.cloth, 0.1).box(0, 0.98, -0.18, 0.27, 0.38, 0.15, 0.85);
}
// the three of them from some way off, 100 to 140 triangles each. how: 0 costume, 1 with a parasol, 2 traveller
export function passer(b, how) {
  const tall = how < 2,
    arm = (s, P, r) => b.limb([s * P[0], P[1], P[2]], [s * P[3], P[4], P[5]], r, r * 0.7, 3);
  if (tall)
    b.ink(TWO, K.cloth, 0.2).rev([[0.185, 0.06], [0.15, 0.45], [0.175, 0.92], [0.125, 1.05]], 6, 0, 0, 0, 1, 0.78); // prettier-ignore
  else {
    b.ink(SKIN, K.paint);
    pair((s) => b.limb([s * 0.1, 0, 0], [s * 0.085, 0.5, 0], 0.05, 0.055, 3));
    b.ink(TWO, K.cloth, 0.3);
    pair((s) => b.limb([s * 0.095, 0.46, 0], [s * 0.075, 0.94, 0], 0.09, 0.1, 4));
    b.ink(0x3a4650, K.cloth, 0.1).box(0, 0.98, -0.18, 0.27, 0.38, 0.15, 0.85, 'Zy');
  }
  b.ink(TINT, K.cloth, 0.2).rev(tall ? [[0.13, 1.03], [0.15, 1.28], [0.06, 1.42]] : [[0.155, 0.84], [0.19, 1.36], [0.06, 1.46]], 6, 0, 0, 0, 1, 0.7); // prettier-ignore
  b.ink(SKIN, K.paint);
  if (tall) {
    (arm(-1, [0.155, 1.38, 0, 0.22, 1.12, 0.03], 0.045), arm(-1, [0.22, 1.12, 0.03, 0.06, 1.05, 0.2], 0.036));
    arm(1, [0.155, 1.38, 0, 0.22, 0.87, 0.06], 0.045);
  } else pair((s) => (arm(s, [0.19, 1.37, 0, 0.235, 1.12, 0.1], 0.06), arm(s, [0.235, 1.12, 0.1, 0.05, 1.37, 0.33], 0.038)));
  b.ball(0, 1.59, 0.012, 0.076, 0.1, 0.086, 5, 3);
  b.ink(how === 2 ? 0xd8c9a4 : HAIR, K.paint);
  if (how === 2)
    b.rev(
      [
        [0.2, 1.655],
        [0.09, 1.69],
        [0.02, 1.775],
      ],
      6,
    );
  else b.ball(0, 1.63, -0.025, 0.082, 0.11, 0.084, 5, 3);
  if (how === 1) {
    b.ink(TINT, K.paint).push().move(-0.2, 2.0, 0.02).tilt(-0.16).roll(0.12);
    b.rev(
      [
        [0.56, -0.16],
        [0.03, 0.05],
      ],
      8,
    ).pop();
  }
}
// monk in his saffron robe, one shoulder bare, an alms bag at his side
export function monk(b) {
  b.ink(0xb8561a, K.cloth, 0.2).rev([[0.19, 0.16], [0.2, 0.24], [0.165, 0.6], [0.175, 0.95], [0.16, 1.1], [0.19, 1.34], [0.07, 1.45]], 10, 0, 0, 0, 1, 0.74); // prettier-ignore
  b.quad([0.05, 0.62, 0.15], [0.17, 0.66, 0.1], [0.2, 1.36, 0.04], [0.06, 1.42, 0.08]).limb([0.18, 1.36, 0], [0.24, 0.95, 0.05], 0.085, 0.09, 6); // prettier-ignore
  b.ink(0x8a3d14, K.cloth, 0.2).box(-0.24, 0.72, 0.04, 0.1, 0.3, 0.26, 0.7);
  b.ink(SKIN, K.paint).limb([-0.17, 1.36, 0], [-0.23, 1.1, 0.02], 0.055, 0.042, 6).limb([-0.23, 1.1, 0.02], [-0.1, 0.98, 0.18], 0.04, 0.03, 6); // prettier-ignore
  b.limb([0, 1.42, 0], [0, 1.52, 0.01], 0.05, 0.045, 6).ball(0, 1.6, 0.012, 0.08, 0.108, 0.092, 8, 6);
  pair((s) => b.limb([s * 0.08, 0, 0.02], [s * 0.08, 0.2, 0], 0.045, 0.04, 5).box(s * 0.08, 0, 0.06, 0.08, 0.05, 0.22));
}
// clipped tree in a blue and white jar on a stone stand, 2 m
export function jar(b) {
  b.ink(0x8f8a7c, K.stone).box(0, 0, 0, 0.78, 0.22, 0.78, 0.92);
  b.ink(WHITE, K.jewel, 0.28).rev([[0.22, 0.22], [0.36, 0.36], [0.4, 0.55], [0.33, 0.74], [0.37, 0.8]], 8); // prettier-ignore
  b.ink(0x5a4733, K.wood)
    .limb([0, 0.72, 0], [0.1, 1.12, 0.03], 0.05, 0.04, 4)
    .limb([0.1, 1.12, 0.03], [-0.04, 1.6, 0], 0.04, 0.025, 4);
  b.limb([0.08, 1.1, 0], [-0.24, 1.3, 0.08], 0.025, 0.02, 3).limb([0.05, 1.3, 0], [0.28, 1.45, -0.06], 0.025, 0.02, 3);
  b.ink(0x4c6e2c, K.hedge, 0.1);
  b.ball(-0.04, 1.78, 0, 0.27, 0.22, 0.27, 7, 4).ball(-0.28, 1.4, 0.1, 0.2, 0.15, 0.2, 6, 3).ball(0.3, 1.52, -0.08, 0.19, 0.15, 0.19, 6, 3); // prettier-ignore
}
// slatted bench on iron legs, 1.7 m
export function bench(b) {
  b.ink(0x2a2c2b, K.metal);
  pair((s) => b.box(s * 0.7, 0, 0, 0.06, 0.42, 0.42).box(s * 0.7, 0.42, -0.2, 0.05, 0.42, 0.05));
  b.ink(0x8a5f39, K.wood);
  for (let i = 0; i < 4; i++) b.box(0, 0.42, -0.16 + i * 0.12, 1.7, 0.035, 0.095);
  for (let i = 0; i < 2; i++) b.box(0, 0.58 + i * 0.15, -0.22, 1.7, 0.1, 0.03);
}
