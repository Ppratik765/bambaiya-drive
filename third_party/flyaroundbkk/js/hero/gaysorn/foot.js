// What a visitor on the pavement meets: portals, canopies, flags, poster boxes, blade signs, clipped trees in tubs, a fountain.
import { SHOPS } from '../sign.js';
import { few, frame, lerp, dir, len } from './shape.js';
const { cos, sin, PI } = Math;
export default function (k) {
  const H = k.H,
    flag = k.prop(
      'gy-flag',
      (b) => {
        b.ink(0xd8dad8, H.steel).rod([0, 0, 0], [0, 6.4, 0], 0.05, 0.03, 6);
        b.ink(0xffffff, H.plain);
        // still air: the cloth hangs, its free end lowest, in soft folds
        for (let i = 0; i < 4; i++) {
          const z = (q) => 0.13 * sin(q * 2.1),
            x = (q) => 0.05 + q * 0.23,
            y = (q) => -0.2 * q * (0.6 + 0.1 * q);
          for (const s of [1, -1]) {
            const q = [b.P(x(i), 5 + y(i), z(i)), b.P(x(i + 1), 5 + y(i + 1), z(i + 1)), b.P(x(i + 1), 6.2 + y(i + 1) * 0.8, z(i + 1)), b.P(x(i), 6.2 + y(i) * 0.8, z(i))]; // prettier-ignore
            b.quad(...(s > 0 ? q : q.reverse()));
          }
        }
      },
      { range: 420 },
    ),
    pot = few(k, (b) => {
      b.ink(0x5b5348, H.metal).loft([[0.36, 0], [0.48, 0.62], [0.42, 0.62], [0.4, 0.5]], 12); // prettier-ignore
      b.ink(0x5a4636, H.plain).rod([0, 0.5, 0], [0, 1.35, 0], 0.05, 0.05, 5);
    }),
    // clipped tree in a tub
    tub = (x, y, h) => {
      pot(x, y, h, {});
      k.shrub(x, y, h + 1.0, 1.35, 0x3f6a2c).shrub(x, y, h + 1.5, 0.95, 0x4c7a34);
    },
    door = few(k, (b) => {
      // drum of a revolving door between two glass leaves
      b.ink(0x2c2f31, H.steel).loft([[1.35, 2.7], [1.42, 2.7], [1.42, 3.05], [0.01, 3.05]], 18); // prettier-ignore
      b.ink(0x9fb4b6, H.glass).box(0, 0, 0, 2.5, 2.7, 0.05).box(0, 0, 0, 0.05, 2.7, 2.5);
      b.ink(0x2c2f31, H.steel);
      for (const x of [-1.36, 1.36, -2.7, 2.7]) b.box(x, 0, 0, 0.1, 3.05, 0.14);
      b.box(0, 3.05, 0, 5.6, 0.14, 0.3)
        .rod([-1.8, 0.8, 0.12], [-1.8, 1.7, 0.12], 0.03, 0.03, 4)
        .rod([1.8, 0.8, 0.12], [1.8, 1.7, 0.12], 0.03, 0.03, 4);
      b.ink(0xffe2b4, H.neon).box(0, 3.0, 0.3, 5, 0.05, 0.08);
    });
  // point t along p to q, d metres in front of it
  const at = (p, q, t, d) => {
      const a = dir(p, q),
        m = lerp(p, q, t);
      return [m[0] + sin(a) * d, m[1] - cos(a) * d];
    },
    // a portal: deep frame with a lit soffit and a revolving door in it
    portal = (p, q, t, { w = 7, h = 5.4, out = 1.6, color = 0xe8dcc0, h0 = 0 } = {}) => {
      const a = dir(p, q),
        m = at(p, q, t, 0);
      k.solid((b) => {
        b.at(m[0], m[1], a, h0).ink(color, H.metal);
        for (const s of [-1, 1]) b.box((s * w) / 2, 0, out / 2, 0.55, h, out);
        b.box(0, h, out / 2, w + 0.55, 0.7, out + 0.5);
        b.ink(0x15191b, H.mirror).box(0, 0, 0.08, w - 0.6, h, 0.1);
        b.ink(0xffdca4, H.neon).box(0, h - 0.05, out * 0.6, w - 1, 0.06, 0.35);
      });
      door(...at(p, q, t, 0.75), h0, { a });
      k.glow(...at(p, q, t, 3), 7, 0xffcf90, 1.5);
      for (const s of [-1, 1]) tub(...at(p, q, t + (s * (w / 2 + 1.1)) / len(p, q), 0.9), h0);
    },
    blades = (p, q, n, first, h, o = {}) => {
      for (let i = 0; i < n; i++) k.sign({ shop: SHOPS[(first + i * 5) % SHOPS.length], side: true, wall: [p, q], t: (i + 0.5 + (i % 2) * 0.2) / n, h: h + (i % 3) * 0.5, w: 1.5, high: 1.1, ...o }); // prettier-ignore
    };
  // ---- office tower: entrance to the shops on Ratchadamri, a glass canopy the whole length, tubs ----
  const T0 = [1071.9, 189],
    T1 = [1066.6, 154];
  portal(T0, T1, 0.5, { w: 8, h: 6 });
  k.solid((b) => {
    const m = at(T0, T1, 0.5, 0);
    b.at(m[0], m[1], dir(T0, T1), 6.6).ink(0xb9c6c4, H.glass).box(0, 0, 1.2, len(T0, T1), 0.08, 2.4);
    b.ink(0xcdbb94, H.steel).box(0, -0.06, 2.42, len(T0, T1), 0.24, 0.1);
    for (let i = 0; i <= 8; i++) b.box(-len(T0, T1) / 2 + (len(T0, T1) * i) / 8, -0.12, 1.2, 0.08, 0.12, 2.4);
  });
  for (let i = 0; i < 6; i++) if (i !== 2 && i !== 3) tub(...at(T0, T1, (i + 0.5) / 6, 1.1), 0.05);
  // lobby door under the ledge on the arrival court
  portal([1096.5, 147], [1135.5, 140.2], 0.32, { w: 9, h: 6.4, out: 2.6 });
  // ---- the corner village: tubs between the windows, doors in the drums ----
  const V = [[[1076, 134.2], [1059.6, 38.6]], [[1061.2, 32.5], [1093.6, 27]]]; // prettier-ignore
  for (const [p, q] of V) {
    const n = Math.round(len(p, q) / 5.4);
    for (let i = 1; i < n; i++) if (i % 2 === 0) tub(...at(p, q, i / n, 0.8), 0.05);
  }
  for (const [x, y, r, g] of [
    [1060.4, 33.2, 4.7, 3.9],
    [1094.4, 27.4, 4.7, 5.2],
    [1077.2, 129.4, 5, 3.0],
  ]) {
    // prettier-ignore
    const p = [x + cos(g) * (r + 0.1), y + sin(g) * (r + 0.1)],
      f = g + PI / 2;
    door(p[0], p[1], 0.02, { a: f });
    k.solid((b) => {
      b.at(p[0], p[1], f, 4.9)
        .ink(0xe9dcc0, H.metal)
        .box(0, 0, 0.9, 6, 0.4, 3)
        .ink(0xffd9a0, H.neon)
        .box(0, 0.1, 2.42, 5.8, 0.16, 0.05);
    });
  }
  // ---- Big C: portal below the pinch of the ribbon, poster boxes, blade signs down the side ----
  const B0 = [1099.3, 307.9],
    B1 = [1091.6, 264.6],
    B2 = [1177.2, 249.3];
  portal(B0, B1, 0.52, { w: 10, h: 5.6, out: 2.2, color: 0xf2f0ea });
  const posters = [['MANGO & STICKY RICE', 'ข้าวเหนียวมะม่วง', 0xe7a21c, 0x5b2a08], ['RAINY DAY SALE', 'ลดรับหน้าฝน', 0x1f5fa8, 0xffffff], ['FAMILY WEEKEND', 'สุดสัปดาห์ครอบครัว', 0xc93434, 0xffffff], ['LATE UNTIL MIDNIGHT', 'เปิดถึงเที่ยงคืน', 0x1b2a3a, 0xffe08a]]; // prettier-ignore
  posters.forEach(([text, th, bg, color], i) => k.sign({ text, th, bg, color, wall: [B0, B1], t: [0.1, 0.27, 0.74, 0.91][i], h: 7.2, w: 6, high: 3, style: 'lightbox' })); // prettier-ignore
  blades(B1, B2, 7, 3, 6.6);
  for (let i = 0; i < 5; i++) flag(...at(B0, B1, 0.3 + i * 0.11, 3.4), 0.05, { color: [0xd9483b, 0xf3f1ea, 0xe9b23a, 0xf3f1ea, 0x2f8f5b][i], a: -1.4 - (i % 2) * 0.15 }); // prettier-ignore
  // ---- Arnoma: flags on the canopy, upright name at the corner, tubs by the door ----
  const g = frame(1127.7, 219.6, -0.163),
    A0 = g(-40.8, 25.2),
    A1 = g(-40.8, -9.4);
  [0.05, 0.09].forEach((t, i) => flag(...at(A0, A1, t, 4.2), 6.3, { color: [0x8a2432, 0xf0e4c4][i % 2], a: -1.5, s: 0.7 }));
  portal(A0, A1, 0.5, { w: 8.4, h: 4.6, out: 1.2, color: 0xd9c59a });
  for (const t of [0.1, 0.24, 0.76, 0.9]) tub(...at(A0, A1, t, 1.2), 0.05);
  k.sign({
    text: 'ARNOMA',
    upright: true,
    side: true,
    wall: [A0, A1],
    t: 0.04,
    h: 5.6,
    w: 1.5,
    high: 6.2,
    bg: 0x5a1622,
    color: 0xffe0a4,
  });
  // ---- InterContinental: fountain in the forecourt, flags, name on a low wall ----
  k.solid((b) => {
    b.at(1153, 14, 0, 0.2).ink(0xd9d4c8, H.stone).loft([[4.4, 0], [4.4, 0.55], [4, 0.55], [4, 0.2]], 28); // prettier-ignore
    b.ink(0x4d8794, H.water).loft([[4, 0.4], [0.01, 0.42]], 28); // prettier-ignore
    b.ink(0xd9d4c8, H.stone).loft([[0.5, 0], [0.35, 1.1], [1.5, 1.35], [1.55, 1.5], [0.01, 1.45]], 18); // prettier-ignore
    b.at(1146.6, 6.6, -0.1, 0.1).ink(0x22282c, H.stone).box(0, 0, 0, 11, 1.5, 0.6);
    b.ink(0xffe2b4, H.neon).box(0, -0.02, 0.34, 10.6, 0.05, 0.05);
  });
  k.glow(1153, 14, 7, 0x9fd8ff, 1.2, 0.8);
  k.sign({
    text: 'INTERCONTINENTAL',
    at: [1146.6 - 0.04, 6.6 - 0.36, 0.55],
    face: 185.7,
    w: 9.4,
    high: 0.75,
    style: 'letters',
    color: 0xfff6e6,
  });
  for (let i = 0; i < 5; i++)
    flag(1159 + i * 2.1, 5.5 - i * 0.31, 0.1, {
      color: [0x2c4468, 0xf3f1ea, 0x8f2f2a, 0xf3f1ea, 0x2c4468][i],
      a: -0.3 + (i % 3) * 0.12,
      s: 1.2,
    });
}
