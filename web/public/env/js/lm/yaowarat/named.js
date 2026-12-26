// The buildings one steers by: the riverward hotel tower with its revolving crown, the hotel slab over the middle of the road,
// the louvred block by the crossing, and the station house on Charoen Krung. Each has a plain far(b) and a full near(k).
import { M } from '../../build.js';
import { H } from '../../hero/solid.js';
import { lid, sides } from './houses.js';
import { sign, lights } from './signs.js';

const PI = Math.PI;
const frame = (x, y, a) => (u, v) => [x + Math.cos(a) * u - Math.sin(a) * v, y + Math.sin(a) * u + Math.cos(a) * v];
const rect = (F, u0, v0, u1, v1) => [F(u0, v0), F(u1, v0), F(u1, v1), F(u0, v1)];
// outline with a half round at its low end, counter-clockwise
const nose = (F, u0, u1, w, n = 9) => {
  const P = [F(u1, -w), F(u1, w)];
  for (let i = 0; i <= n; i++) {
    const t = PI / 2 + (PI * i) / n;
    P.push(F(u0 + w * 0.8 + Math.cos(t) * w * 0.8, Math.sin(t) * w));
  }
  return P;
};
const disc = (x, y, r, n = 28) =>
  Array.from({ length: n }, (_, i) => [x + Math.cos((i / n) * 2 * PI) * r, y + Math.sin((i / n) * 2 * PI) * r]);

// ---- hotel tower at the Ratchawong crossing: 80 m to the rim of its round top, measured from the slanted views ----
const T = [-2566, -191],
  tower = frame(...T, PI / 4);
const POD = [[-2571, -185.4], [-2590.1, -208.5], [-2580.1, -221.8], [-2577.3, -224.8], [-2573.2, -225.1], [-2566, -225.6], [-2553.9, -221.7], [-2514, -173], [-2527.8, -166.2], [-2541.5, -186], [-2545.4, -184.1], [-2551.4, -183.1], [-2557.5, -183.4]]; // prettier-ignore
// it steps down towards the crossing: how far each part reaches, its half breadth, foot and head
const STEPS = [[-31, 13, 11.5, 14, 36], [-27, 13, 11, 36, 49], [-20, 13, 10.5, 49, 59], [-12, 12, 10, 59, 68]]; // prettier-ignore
const LOUVRE = [[-2519.5, -318.8], [-2541.6, -300.6], [-2547.9, -295.3], [-2561.9, -312.1], [-2581.5, -335.5], [-2571.4, -343.8], [-2545.9, -364.9], [-2526.3, -341.4], [-2512.3, -324.7]]; // prettier-ignore
const slab = frame(-2249, -441, Math.atan2(41.7, 21.9)),
  SLAB = rect(slab, -17, -13, 19, 14);
const mrt = frame(-2268, -213, -0.66),
  MRT = rect(mrt, -12, -8.5, 12, 8.5);

const LIFT = 0xd8cfba;
export function far(b) {
  sides(b, POD, 0, 14, () => [0xcabfa6, M.rooms]);
  lid(b, POD, 14, 0x98948a);
  for (const [u0, u1, w, y0, y1] of STEPS) {
    const P = nose(tower, u0, u1, w, 5);
    sides(b, P, y0, y1, () => [LIFT, M.rooms]);
    lid(b, P, y1, 0xa8a49a);
  }
  const [x, y] = tower(1, 0);
  b.at(x, y).ink(0xe4dcc8, M.white).loft([[7, 66], [9.6, 72], [9.6, 73]], 12).ink(0xffc060, M.lamp).loft([[9.4, 73], [9.4, 76]], 12).ink(0xe4dcc8, M.white).loft([[10, 76], [9.5, 77.4], [4, 80.4], [0, 81.5]], 12); // prettier-ignore
  sides(b, LOUVRE, 0, 16, () => [0xb8b6ae, M.white]);
  lid(b, LOUVRE, 16, 0xb0aea6);
  sides(b, SLAB, 20, 44.5, () => [0xd4cdbd, M.rooms]);
  lid(b, SLAB, 44.5, 0xa8a49a);
  sides(b, MRT, 0, 9, () => [0xd8c9a2, M.white]);
  lid(b, MRT, 9, 0xb8b0a0);
}
export function near(k) {
  k.style({
    name: 'yw-tower',
    from: 'hotel-grid',
    bay: 3.8,
    floor: 3.25,
    wall: 0xe2d8c2,
    trim: 0x5a4a3a,
    slab: [0.9, 1.15],
    recess: 0.6,
    lit: 1.8,
    warm: 0.95,
  });
  k.style({ name: 'yw-podium', from: 'hotel-grid', bay: 4.4, floor: 4.4, wall: 0xcfc0a2, street: 'lobby', lit: 1.3, warm: 0.9 });
  k.style({ name: 'yw-crown', from: 'hotel-glass', bay: 1.9, floor: 3.4, lit: 1.5, warm: 1 });
  k.style({
    name: 'yw-slab',
    from: 'hotel-grid',
    bay: 3.3,
    floor: 3.1,
    wall: 0xe6e0d2,
    trim: 0x44484a,
    lit: 1.1,
    warm: 0.85,
    slab: [0.2, 0.5],
  });
  k.style({ name: 'yw-louvre', from: 'block-ribbon', wall: 0xc4c2ba, street: 'shop', lit: 0.8, warm: 0.7, fins: [1, 0.12, 0.5] });
  k.style({
    name: 'yw-station',
    from: 'sh-paint',
    bay: 2.6,
    floor: 4.4,
    side: 0.4,
    sill: 0.4,
    head: 0.7,
    round: 0.7,
    recess: 0.35,
    wall: 0xe2d2a4,
    trim: 0xf6f0de,
    lit: 1.3,
    warm: 0.8,
    street: 'lobby',
  });
  k.tower(POD, 0, 14, 'yw-podium', { roof: { program: 'hotel', parapet: 1.1, keep: [[...T, 34]] } });
  for (const [u0, u1, w, y0, y1] of STEPS)
    k.tower(nose(tower, u0, u1, w), y0, y1, 'yw-tower', {
      up: true,
      seed: 0.31,
      roof: { program: y1 > 60 ? 'none' : 'none', parapet: 1.1 },
    });
  const [x, y] = tower(1, 0);
  k.tower(disc(x, y, 9.4), 72.8, 76.4, 'yw-crown', { up: true, roof: false });
  k.solid((b) => {
    b.at(x, y).ink(0xe8e0cc, H.washed);
    b.loft([[7.4, 67], [7.6, 69.4], [9.9, 71.6], [10.1, 72.9]], 36).ink(0xf2ead8, H.clean).loft([[10.3, 76.3], [10.3, 77.2], [9.2, 77.9], [5, 80], [2.4, 81.2], [0, 81.8]], 36); // prettier-ignore
    b.ink([1, 0.5, 0.14], H.neon).loft([[10.12, 72.5], [10.2, 72.7], [10.12, 72.9]], 36).ink([1, 0.24, 0.1], H.neon).loft([[10.32, 77.2], [10.42, 77.45], [10.2, 77.6]], 36); // prettier-ignore
    for (let i = 0; i < 24; i++) {
      const t = (i / 24) * 2 * PI; // ribs of the shell
      b.ink(0xc8bda4, H.clean).rod(
        [Math.cos(t) * 10.2, 77.3, Math.sin(t) * 10.2],
        [Math.cos(t) * 2.4, 81.4, Math.sin(t) * 2.4],
        0.14,
        0.08,
        4,
      );
      b.ink([1, 0.62, 0.22], H.neon).box(Math.cos(t) * 10.25, 72.95, Math.sin(t) * 10.25, 0.5, 0.18, 0.5);
    }
    b.ink(0x9a9ea0, H.steel).rod([0, 81.6, 0], [0, 92, 0], 0.14, 0.04, 6).ink([1, 0.1, 0.05], H.neon).loft([[0.2, 91.8], [0.25, 92], [0, 92.3]], 6); // prettier-ignore
    // planters and rails along the terraces of the stepped end
    for (const [u0, , w, , y1] of STEPS.slice(0, 3)) {
      const P = nose(tower, u0 + 0.6, u0 + 9, w - 0.5, 8).slice(2);
      for (let i = 1; i < P.length; i++) {
        const [a, c] = [P[i - 1], P[i]],
          l = Math.hypot(c[0] - a[0], c[1] - a[1]);
        b.at((a[0] + c[0]) / 2, (a[1] + c[1]) / 2, Math.atan2(c[1] - a[1], c[0] - a[0]), y1 - 0.6)
          .ink(0x3a6a34, H.leaves)
          .box(0, 0.2, 0, l, 0.8, 0.7);
      }
    }
  });
  // light at the foot of every terrace
  for (const [u0, , w, y0] of STEPS) {
    const P = nose(tower, u0, u0 + 12, w, 6);
    for (let i = 2; i + 1 < P.length; i++) k.wash(P[i], P[i + 1], y0 + 0.6, 9, { step: 3.4, color: 0xffb060, power: 0.9 });
  }
  k.wash(tower(-30, -11.4), tower(12, -11.4), 14.6, 14, { step: 4.4, color: 0xffb060, power: 0.8 });
  k.beacon(x, y, 92.2);
  // louvred block: fins as deep as a man all along its roof
  k.tower(LOUVRE, 0, 16, 'yw-louvre', { roof: { program: 'none', parapet: 0.6 } });
  const L = frame(-2546, -330, Math.atan2(-23, 28));
  k.solid((b) => {
    for (let i = 0; i < 12; i++) {
      const p = L(0, -21 + i * 3.4);
      b.at(p[0], p[1], Math.atan2(-23, 28), 16.2).ink(0xe2e0d8, H.clean).box(0, 0, 0, 31, 1.7, 0.7);
    }
  });
  k.tower(SLAB, 20, 44.5, 'yw-slab', { up: true, roof: { program: 'hotel', parapet: 1.2 } });
  k.wash(slab(-17, -13), slab(-17, 14), 21, 22, { step: 4.5, color: 0xffd9a0, power: 0.7 });
  // station house: cream stucco, arches, a glass porch
  k.tower(MRT, 0, 9, 'yw-station', { roof: { program: 'plain', parapet: 1 } });
  k.solid((b) => {
    b.at(-2268, -213, -0.66)
      .ink(0x3a4a58, H.steel)
      .box(0, 4.2, 10, 14, 0.18, 3.4)
      .ink([0.5, 0.75, 1], H.neon)
      .box(0, 4.12, 11.6, 13.6, 0.08, 0.08);
    for (const x of [-6.6, 6.6]) b.ink(0x5a6a78, H.steel).box(x, 0, 11.4, 0.18, 4.2, 0.18);
    b.ink(0xf4ecd6, H.washed).box(0, 9, 8.6, 24.6, 0.5, 0.7).box(0, 9.5, 8.5, 9, 1.4, 0.4).box(0, 10.9, 8.5, 5, 0.8, 0.4);
  });
  k.sign({
    text: 'WAT MANGKON',
    th: 'สถานีวัดมังกร',
    at: [...mrt(0, -11.9), 4.45],
    face: 180 - (-0.66 * 180) / PI,
    w: 9,
    high: 0.95,
    style: 'lightbox',
    bg: 0x14305c,
    color: 0xffffff,
  });
}
// their big letters belong to the sign meshes, so they are asked for before those are built
export function signs(word, column) {
  const RED = [0x8c0a08, 0xffe0a0, 0xff3a28, 0xffc23a],
    [x, y] = tower(-9, -12.6);
  // hotel tower: upright letters on the flank that looks down the road, and a line on the podium
  sign({
    x,
    y,
    h: 30,
    a: PI / 4,
    w: 4.4,
    H: 24,
    d: 0.3,
    style: 'open',
    bare: true,
    look: RED,
    seed: 0.42,
    art: (F, w, h) => column(F, ['華', '都', '大', '酒', '店'], 'song', 0, 0, w, h),
  });
  const p = slab(1, -13.6);
  sign({ x: p[0], y: p[1], h: 30.5, a: Math.atan2(41.7, 21.9), w: 20, H: 5.4, style: 'open', bare: true, look: [0, 0xfff0d0, 0xff8a2a, 0xffc060], seed: 0.44, art: (F, w, h) => (word(F, 'โรงแรม', 'th', -5.2, 0, 9, h * 0.8), word(F, 'HOTEL', 'th', 5.4, 0, 9, h * 0.62)) }); // prettier-ignore
  const q = slab(-17.7, 0.5);
  sign({ x: q[0], y: q[1], h: 25, a: Math.atan2(41.7, 21.9) - PI / 2, w: 4.6, H: 17, style: 'open', bare: true, look: [0, 0xffd860, 0xff2a16, 0xffc060], seed: 0.47, art: (F, w, h) => column(F, ['蘭', '花', '大', '旅', '社'], 'song', 0, 0, w, h) }); // prettier-ignore
  for (const [e, n, h] of [[...tower(1, 0), 74], [...mrt(0, -12), 3]]) lights.push([e, n, h, 4, 2.6, 1.2]); // prettier-ignore
}
