// After dark: which walls are lit and how. The shopping centre blazes along the road and is black towards the lane, the art centre is a pale
// lantern, the hotel glows warm at top and foot, the offices keep their lights inside.
import { mbkFrame as F } from './center.js';
import { frame, band } from './plan.js';
const { P } = F,
  COOL = 0xcfe2ff,
  WARM = 0xffd2a0,
  WHITE = 0xfff1e0,
  { cos, sin } = Math;
const ring = (k, Q, h, high, o) => Q.forEach((p, i) => k.wash(p, Q[(i + 1) % Q.length], h, high, o));
export function night(k) {
  // MBK Center: beams climb the pleats and the plain metal between the halls and boards; the ribs behind the name are lit from the ledge
  for (const [u0, u1, h, high, out] of [
    [-121.6, -97.4, 7.4, 28, 1.75],
    [-78.6, -63.8, 7.4, 28, 1.75],
    [30, 74, 6.4, 20, 0.4],
    [-60, -57.6, 6.4, 19, 0.4],
    [6, 12, 6.4, 19, 0.4],
    [87, 89.6, 6.4, 19, 0.4],
  ])
    // prettier-ignore
    k.wash(P(86.4, u0), P(86.4, u1), h, high, { step: out > 1 ? 3.05 : 5.5, out, power: 2.6, color: COOL });
  k.wash(P(82.8, -62), P(82.8, 10), 29.2, 17.6, { step: 4, out: 0.6, power: 1.9, color: WHITE });
  k.solid((b) => {
    // thin lines of light along the parapets
    b.ink(0xbfdcff, k.H.neon);
    for (const [u0, u1, h] of [[-122.4, 111.4, 27.2], [11, 70, 40.1], [-123.6, -63, 39.1]]) band(b, P(86.4, u0), P(86.4, u1), h, 0.16, 0.16, 0.3); // prettier-ignore
    band(b, P(86.4, 111.6), P(58.8, 139), 27.2, 0.16, 0.16, 0.3);
    band(b, P(50, 148.4), P(5, 148.4), 27.2, 0.16, 0.16, 0.3);
  });
  // drum at the north-west corner and the stair bays towards the lane, just enough to read them
  ring(k, k.U.circle(...P(4.2, 143), 5.6, 14), 0.4, 16, { step: 2.6, out: 0.4, power: 1.5, color: WHITE });
  // MBK Tower: a crown of light under the leaning fins
  const T = F.cham(10, 71.6, 79.4, 94.8, 3);
  ring(k, T, 91, 9.6, { step: 1.75, out: 0.5, power: 1.4, color: COOL, down: true });
  k.solid((b) => {
    b.ink(0xd6e8ff, k.H.neon);
    T.forEach((p, i) => band(b, p, T[(i + 1) % 8], 100.4, 0.18, 0.14, 0.25));
  });
  // Pathumwan Princess: warm light up the white shaft and flanks, and down from the top
  for (const [a, c] of [
    [P(40.4, -146), P(50.8, -146)],
    [P(50.8, -116.4), P(40.4, -116.4)],
  ]) {
    // prettier-ignore
    k.wash(a, c, 39.8, 46, { step: 3.4, out: 0.6, power: 1.7, color: WARM });
    k.wash(a, c, 112, 19, { step: 3.4, out: 0.6, power: 1.9, color: WARM, down: true });
  }
  for (const [v0, v1] of [[13.4, 19.4], [70, 75.6]]) k.wash(P(v0, -145), P(v1, -145), 40, 34, { step: 3, out: 0.5, power: 1.2, color: WARM }); // prettier-ignore
  k.wash(P(8.6, -125.4), P(8.6, -144.6), 40, 56, { step: 4.8, out: 0.6, power: 1.6, color: WARM });
  k.wash(P(13.4, -124.8), P(13.4, -145), 104, 18, { step: 3.4, out: 0.6, power: 1.3, color: WARM, down: true });
  k.wash(P(75.6, -145), P(75.6, -124.8), 60, 62, { step: 4, out: 0.6, power: 1.1, color: WARM, down: true });
  // art centre: white walls washed from the ground, the drum from the roof around it
  const lo = [[-84.88, 219.32], [-57.69, 214.94], [-76.32, 271.64]]; // prettier-ignore
  k.wash(lo[0], lo[1], 0.5, 46, { step: 5.2, out: 1, power: 4.2, color: WHITE });
  k.wash(lo[2], lo[0], 0.5, 40, { step: 6.5, out: 1, power: 3, color: WHITE });
  // its long curved front: softer, set close, so that it reads as one pale sheet with the slits cut into it
  const bow = [[-56.09, 224.39], [-51.29, 225.08], [-46, 226.3], [-41.09, 228.02], [-36.7, 230], [-32.66, 232.33], [-26.4, 236.7], [-20.74, 241.9], [-16.8, 246.7], [-13.78, 251.75], [-11.6, 256.4], [-10.37, 261]]; // prettier-ignore
  // set off by shared corners, so that the beams of neighbouring facets meet without a gap
  const off = bow.map((p, i) => {
    const a = bow[Math.max(0, i - 1)],
      b = bow[Math.min(bow.length - 1, i + 1)],
      l = Math.hypot(b[0] - a[0], b[1] - a[1]);
    return [p[0] + ((b[1] - a[1]) / l) * 0.9, p[1] - ((b[0] - a[0]) / l) * 0.9];
  });
  for (let i = 0; i + 1 < off.length; i++) k.wash(off[i], off[i + 1], 5.4, 34, { step: 2.6, out: 0, power: 3.2, color: WHITE });
  const D = k.U.circle(-44.5, 247, 14.4, 24);
  for (let i = 0; i < 24; i++) {
    const south = i > 11 && i < 23;
    k.wash(D[i], D[(i + 1) % 24], south ? 46.8 : 50.2, south ? 15 : 4, { step: 1.9, out: 0.5, power: 2.6, color: WHITE });
  }
  // gymnasium: floods under the eaves
  const G = frame(-193.2, 120.6, -0.145),
    q = [
      G.P(-28, -34.4),
      G.P(28, -34.4),
      G.P(40.9, -21),
      G.P(40.9, 21),
      G.P(28, 34.4),
      G.P(-28, 34.4),
      G.P(-40.9, 21),
      G.P(-40.9, -21),
    ];
  for (const i of [0, 2, 4, 6]) k.wash(q[i], q[i + 1], 4, 11, { step: 8.4, out: 0.8, power: 2.4, color: 0xffe2b8, down: true });
  // lamp posts along the lanes of the stadium grounds, two heads on each
  const posts = [[-131.5, 158, 1.43], [-130.8, 134, 1.43], [-133, 88, 1.43], [-137.5, 61, 1.43], [-139.4, 22, 1.43], [-141, -14, 1.43], [-146.5, -52, 1.43], [-148.6, -92, 1.43], [-239, 172, 0], [-205, 166.5, 0], [-172, 161.5, 0], [-246, 128, 1.43], [-249.6, 96, 1.43], [-255, 42, 1.43], [-259, 8, 1.43]]; // prettier-ignore
  k.solid((b) => {
    for (const [x, y, a] of posts) {
      b.at(x, y, a, 0.15).ink(0x4a5054, k.H.steel).rod([0, 0, 0], [0, 7.2, 0], 0.11, 0.07, 6).box(0, 7.1, 0, 2.6, 0.08, 0.08);
      for (const t of [-1, 1]) b.ink(0xfff0d2, k.H.lamp).box(t * 1.3, 7, 0, 0.7, 0.08, 0.26);
    }
  });
  for (const [x, y, a] of posts) {
    for (const t of [-1.3, 1.3]) k.lamp(x + cos(a) * t, y + sin(a) * t, 7, { color: 0xffe9c4, size: 0.34, power: 1.6 });
    k.glow(x, y, 11, 0xffdfae, 1.2, 0.3);
  }
  // the white office by the pools: light up its stair wall and between the fins
  const K = k.b(168).foot;
  for (const i of [1, 2, 6, 7, 8]) k.wash(K[i], K[(i + 1) % K.length], 5, 40, { step: 3.4, out: 0.9, power: 1.5, color: WHITE });
  // Hua Chang: amber on white plaster; the office on the road keeps one cool wall
  const H = k.b(154).foot;
  ring(k, k.U.ccw(H), 4.8, 14, { step: 3.3, out: 0.5, power: 1.4, color: 0xffc37e });
  const A = frame(-58.21, 395.43, -0.169);
  k.wash(A.P(43.2, 25), A.P(43.2, 0.6), 24.4, 27, { step: 6, out: 0.6, power: 0.9, color: COOL });
  // the white terraces over Siam Pathumwan House's shoulders
  const S = frame(-110.18, 298.53, -0.1431);
  for (const [v, u, h] of [[78.4, 13, 148], [87, 12.6, 126], [95, 11.6, 108], [103, 10.6, 90]]) k.wash(S.P(v, u), S.P(v, 53), h - 9, 8.4, { step: 5, out: 0.4, power: 1, color: COOL, down: true }); // prettier-ignore
  k.wash(S.P(55, 13), S.P(78.4, 13), 139, 8.6, { step: 5, out: 0.4, power: 1, color: COOL, down: true });
  // brick of the Jim Thompson gallery, raking light along the lane
  const J = frame(-267.69, 453.89, -0.167);
  k.wash(J.P(0, 0), J.P(31, 0), 5.2, 11, { step: 4.2, out: 0.5, power: 1.3, color: 0xffb870 });
}
