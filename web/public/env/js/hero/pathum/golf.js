// The north end of the golf course and the racecourse behind the hospital: a green with its bunkers, the fairway, the lake, the canal that
// follows the bend of the turf track, white running rails. Traced from the photographs; further south the photographed ground goes on.
import { cos, sin, PI, max, min, hypot, round } from './shared.js';
const Y = 0.24, // height of the turf
  // bend of the track: centre and radius of the outer rail
  BEND = [766, -424.6, 169];
export function golf(k) {
  const H = k.H,
    r = k.U.rnd(23),
    add = (name, from, o) => k.style({ name, from, ...o });
  add('turf-rough', 'grass', { wall: 0x59693a });
  add('turf-fairway', 'grass', { wall: 0x77894a });
  add('turf-green', 'grass', { wall: 0x86a257 });
  add('turf-track', 'grass', { wall: 0x6c8145 });
  add('sand', 'roof-screed', { wall: 0xcdbd98, dirt: 0.12 });
  add('cart-path', 'roof-screed', { wall: 0x9c968a, dirt: 0.3 });
  add('dark-water', 'pond', { wall: 0x27342c });
  const smooth = (P, n = 4) => rounded(P, n),
    green = k.U.circle(549.6, -243.9, 11.2, 40).map(([x, y], i) => [x + 0.8 * sin(i * 0.31), y + 0.9 * cos(i * 0.47)]),
    fairway = smooth([[572.8, -232.9], [579.4, -230.6], [590.4, -232.4], [599.3, -236.2], [605.9, -241.7], [614.7, -243.9], [625.7, -241.7], [639, -242.8], [652.2, -239.5], [667.6, -238.4], [680.9, -241.7], [688.6, -247.2], [689.7, -253.8], [683, -260.4], [672, -264.9], [658.8, -268.2], [645.6, -270.4], [632.4, -268.8], [619.1, -267], [605.9, -265.9], [594.8, -262.6], [586, -257.1], [579.4, -249.4], [573.9, -240.6]]), // prettier-ignore
    lake = smooth([[564, -260.4], [570.6, -259.3], [578.3, -262.2], [584.9, -265.9], [592.6, -267.5], [603.7, -268.1], [616.9, -268.1], [627.9, -269.7], [636.7, -272.1], [640, -276], [622, -279], [600, -280], [580, -278], [563, -274], [557.6, -268.2]]), // prettier-ignore
    bunkers = [
      smooth([[549.8, -226.6], [553.6, -225.4], [558.6, -227.6], [564.4, -232.4], [568.4, -238.6], [569.4, -242.4], [566.4, -243.6], [563.6, -240.4], [560.6, -235.6], [555.6, -231.4], [550.6, -229.4]]), // prettier-ignore
      smooth([[607.6, -238.6], [610.4, -233.6], [615.4, -231], [619.6, -232.6], [619, -236.6], [614.6, -240], [610, -240.8]]), // prettier-ignore
      smooth([[628.4, -236.4], [632.6, -232.2], [639.6, -231.6], [643.6, -235], [642, -239.6], [635.6, -240.8], [630, -239.8]]), // prettier-ignore
    ],
    arc = (R, a0, a1, n = 26) => Array.from({ length: n + 1 }, (_, i) => a0 + ((a1 - a0) * i) / n).map((g) => [BEND[0] + R * sin(g), BEND[1] + R * cos(g)]), // prettier-ignore
    band = (r0, r1, a0, a1) => [...arc(r0, a0, a1), ...arc(r1, a0, a1).reverse()],
    canal = band(BEND[2] + 6.4, BEND[2] + 12.4, -0.62, 0.16),
    path = band(BEND[2] + 1.4, BEND[2] + 4.2, -0.72, 0.72),
    track = band(BEND[2] - 16.4, BEND[2] + 0.4, -0.72, 0.72),
    // the rough fills what is left, down to the outer edge of the track
    rough = [[529.4, -206.4], [640, -213.4], [700, -219.6], [752, -226], [790, -228.4], [796, -236], [800, -249], [902, -253], [905, -272], ...arc(BEND[2] + 4.2, -0.6, 0.62).reverse().filter((p) => p[1] > -274), [676, -274], [640, -273], [557, -276], [531, -270]]; // prettier-ignore
  k.flat(rough, Y, 'turf-rough', { holes: [green, fairway, ...bunkers].map((q) => k.U.ccw(q)) });
  k.flat(green, Y + 0.06, 'turf-green').flat(fairway, Y + 0.03, 'turf-fairway');
  for (const q of bunkers) k.flat(q, Y - 0.05, 'sand');
  k.flat(lake, Y + 0.07, 'dark-water');
  k.flat(canal, Y + 0.07, 'dark-water');
  k.flat(path, Y + 0.05, 'cart-path');
  k.flat(track, Y, 'turf-track');
  k.solid((b) => {
    // grass lips round the bunkers, and a low stone edge on both sides of the canal
    for (const [Q, w, h, c, m] of [...bunkers.map((q) => [q, 0.5, 0.2, 0x66783c, H.bed]), [canal, 0.4, 0.4, 0x8d887c, H.stone]])
      Q.forEach((p, i) => {
        const q = Q[(i + 1) % Q.length],
          l = hypot(q[0] - p[0], q[1] - p[1]);
        if (l > 0.05) b.at((p[0] + q[0]) / 2, (p[1] + q[1]) / 2, Math.atan2(q[1] - p[1], q[0] - p[0]), Y - 0.06).ink(c, m).box(0, 0, 0, l + w * 0.4, h, w, 0.8); // prettier-ignore
      });
    // pin with a small flag
    b.at(551, -245, 0.4, Y + 0.06)
      .ink(0xf0f0ea, H.plain)
      .rod([0, 0, 0], [0, 2.3, 0], 0.025, 0.02, 5);
    b.ink(0xd03a28, H.cloth).quad(b.P(0, 1.85, 0), b.P(0.6, 1.95, 0.05), b.P(0.6, 2.2, 0.05), b.P(0, 2.28, 0));
  });
  // running rail: a white tube on leaning posts
  k.prop('running rail', (b) => {
    b.ink(0xf4f3ee, H.white).rod([-1.52, 1.12, 0], [1.52, 1.12, 0], 0.065, 0.065, 5);
    for (const x of [-0.76, 0.76]) b.rod([x, 0, -0.5], [x, 0.8, -0.42], 0.04, 0.04, 4).rod([x, 0.8, -0.42], [x, 1.1, 0], 0.035, 0.035, 4);
  }, { range: 520, max: 260, shade: null }); // prettier-ignore
  for (const [R, side] of [
    [BEND[2], 1],
    [BEND[2] - 16, -1],
  ]) {
    const n = round((1.4 * R) / 3);
    for (let i = 0; i < n; i++) {
      const g = -0.7 + (1.4 * (i + 0.5)) / n;
      k.part('running rail', BEND[0] + R * sin(g), BEND[1] + R * cos(g), Y, { a: -g + (side > 0 ? PI : 0) });
    }
  }
  // buggies by the green and on the fairway
  k.solid((b) => {
    for (const [x, y, a] of [
      [573, -249, 0.5],
      [575.6, -247.2, 0.7],
      [606, -251, 2.6],
    ]) {
      // prettier-ignore
      b.at(x, y, a, Y + 0.03);
      for (const u of [-0.8, 0.8]) for (const z of [-0.5, 0.5]) b.ink(0x1a1a1a, H.plain).rod([u, 0.24, z - 0.08], [u, 0.24, z + 0.08], 0.24, 0.24, 7); // prettier-ignore
      b.ink(0xf2efe6, H.steel)
        .box(0.75, 0.3, 0, 0.8, 0.5, 1.15, 0.8)
        .box(-0.7, 0.3, 0, 1, 0.42, 1.15)
        .box(0, 0.3, 0, 0.8, 0.08, 1.1);
      b.ink(0x6a5a48, H.cloth).box(-0.35, 0.72, 0, 0.5, 0.14, 1.05).box(-0.62, 0.8, 0, 0.12, 0.42, 1.05);
      b.ink(0x44484a, H.steel);
      for (const u of [-0.85, 0.62]) for (const z of [-0.5, 0.5]) b.box(u, 0.7, z, 0.05, 1.05, 0.05);
      b.ink(0xf2efe6, H.white).box(-0.1, 1.74, 0, 1.9, 0.07, 1.2);
    }
  });
  // planting: a belt of shrubs along the hospital wall, clumps on the banks of the canal and of the lake
  const tone = () => r.pick([0x5a7034, 0x6b8038, 0x4d6430, 0x7a8c44]);
  for (let i = 0; i < 150; i++) {
    const x = r.in(532, 900);
    k.shrub(x, -208.4 - max(0, x - 530) * 0.074 - r.in(0, 4) - (x > 795 ? 24 : 0), Y, r.in(0.9, 2.2), tone());
  }
  for (let i = 0; i < 70; i++) {
    const g = r.in(-0.6, 0.14),
      R = BEND[2] + (r.is(0.5) ? r.in(5, 6) : r.in(13, 15));
    k.shrub(BEND[0] + R * sin(g), BEND[1] + R * cos(g), Y, r.in(0.6, 1.5), tone());
  }
  for (let i = 0; i < 26; i++) k.shrub(r.in(536, 556), r.in(-272, -258), Y, r.in(1, 2.4), tone());
}
// a softer outline: points are pulled onto a closed curve through the middles of the edges
function rounded(P, n) {
  const o = [];
  for (let i = 0; i < P.length; i++) {
    const a = P[(i + P.length - 1) % P.length],
      b = P[i],
      c = P[(i + 1) % P.length],
      p = [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2],
      q = [(c[0] + b[0]) / 2, (c[1] + b[1]) / 2];
    for (let j = 0; j < n; j++) {
      const t = j / n,
        s = 1 - t;
      o.push([0, 1].map((e) => s * s * p[e] + 2 * s * t * b[e] + t * t * q[e]));
    }
  }
  return o;
}
