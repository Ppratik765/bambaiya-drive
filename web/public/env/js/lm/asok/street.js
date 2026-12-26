// The junction of Sukhumvit, Asok Montri and Ratchadaphisek roads: crossings, signals, the police box, islands, planting, the rows with
// tailors and massage shops beside the station, billboards on the roofs around.
import { along, shift } from '../silom/masonry.js';
import { person, stream, tree, umbrella } from './life.js';
import { beam, frame, V, U } from './both.js';
const quiet = { program: 'none', beacons: false };
// ---- the corner between Terminal 21 and the underground: low rows with shops at the street and signs up to the roof ----
/* prettier-ignore */
const ROWS = [
  [[[3269,-794],[3267,-806.6],[3281.8,-818.6],[3284.3,-810.4],[3300,-811.2],[3301.6,-796]], 15.2],
  [[[3256.4,-779.2],[3255.2,-791.8],[3303.6,-794.6],[3305.6,-782]], 14],
  [[[3257.4,-777.6],[3302.8,-780.6],[3303.8,-773.8],[3282.4,-770.4],[3268.6,-767.4],[3259.6,-766.6]], 11],
];
const SHOP = [['SIAM STITCH TAILOR', 'ตัดสูท', 0x14202e, 0xd9c08a], ['THAI MASSAGE', 'นวดไทย บัวหลวง', 0x5a2a6e, 0xffe9b0], ['SUITS 24 HOURS', 'ห้องเสื้อ ลินดา', 0x7a1a1e, 0xffffff], ['FOOT MASSAGE', 'นวดเท้า สบายใจ', 0x1d6a42, 0xffffff], ['SILK HOUSE', 'ผ้าไหม แม่พิมพ์', 0x3a1030, 0xf1c971], ['PHARMACY', 'ร้านยา สุขใจ', 0x0f7a4a, 0xffffff], ['MONEY EXCHANGE', 'แลกเงิน', 0x0b6b3a, 0xffe04a], ['LEMONGRASS SPA', 'ตะไคร้ สปา', 0xe6ecd6, 0x4b6a2a], ['OAK STREET TAILOR', 'ช่างตัดเสื้อ', 0x20262a, 0xffffff], ['MINI MART 24', 'มินิมาร์ท ทุกวัน', 0xff8a00, 0xffffff]]; // prettier-ignore
export function rows(t) {
  ROWS.forEach(([P, h], i) => {
    t.mass(P, 0, h, 'aq-row', { seed: 0.2 + i * 0.3, tint: [[1, 1, 1], [1.05, 0.98, 0.9], [0.92, 0.96, 1]][i], roof: { program: 'small', parapet: 0.9, beacons: false } }); // prettier-ignore
  });
  t.fine((k) => {
    let n = 0;
    ROWS.forEach(([P, h]) =>
      U.ccw(P).forEach((p, i, A) => {
        const q = A[(i + 1) % A.length],
          l = Math.hypot(q[0] - p[0], q[1] - p[1]),
          m = Math.floor(l / 4.6),
          f = frame(...p, Math.atan2(q[1] - p[1], q[0] - p[0]));
        for (let j = 0; j < m; j++, n++) {
          const [text, th, bg, color] = SHOP[(n * 3 + i) % SHOP.length],
            u = ((j + 0.5) / m) * l;
          k.sign({ text, th, wall: [p, q], t: (j + 0.5) / m, h: 3.3, w: 4.2, high: 0.95, bg, color, bright: 1.15 });
          if (n % 2) k.sign({ text, th, wall: [p, q], t: (j + 0.1) / m, h: 4.8 + (n % 3) * 1.6, w: 1.5, high: 1.5, bg, color, side: true, bright: 1.1 }); // prettier-ignore
          if (n % 5 === 2) k.sign({ text: text.split(' ').slice(0, 2).join(' '), wall: [p, q], t: (j + 0.5) / m, h: h - 3.4, w: 3.8, high: 0.9, style: 'neon', color: [0xff4a80, 0x40c8ff, 0xffb040][n % 3] }); // prettier-ignore
          // mannequins in the tailors' windows, wooden loungers outside the massage shops
          if (/TAILOR|SUITS/.test(text)) k.solid((b) => { for (const d of [-0.9, 0, 0.9]) b.at(...f(u + d, -0.45), f.a, 0.2).ink([0x1c2436, 0x3a3a3e, 0x5a4a3a][(n + (d > 0 ? 1 : 0)) % 3], k.H.clean).loft([[0.03, 0], [0.03, 0.8], [0.16, 0.85], [0.23, 1.35], [0.07, 1.5]], 7); }); // prettier-ignore
          if (/MASSAGE|SPA/.test(text)) k.solid((b) => { for (const d of [-1, 0.6]) b.at(...f(u + d, -0.9), f.a, 0.2).ink(0x7a4e2c, k.H.clean).box(0, 0.3, 0, 0.7, 0.1, 1).box(0, 0.4, -0.45, 0.7, 0.7, 0.1).ink(0x7a2a5a, k.H.clean).box(0, 0.4, 0, 0.62, 0.1, 0.8); }); // prettier-ignore
        }
      }),
    );
    // the yard between the rows, the link hall and the slip road
    const Y = [[3267, -807.4], [3281.9, -819.2], [3284.5, -811], [3300, -811.8], [3302.4, -797], [3307.4, -797], [3305, -822], [3297.6, -834], [3281, -833.4], [3261, -824], [3254, -817.6], [3260, -806]]; // prettier-ignore
    k.flat(U.ccw(Y), 0.15, 'aq-pave');
    for (const [x, y] of [[3290, -817], [3297.4, -817.6], [3303, -803], [3264, -812.6]]) tree(x, y, 7, 'trumpet'); // prettier-ignore
    // billboards on frames over the roofs, towards the junction
    billboard(k, 3296.5, -797.6, 15.2, 78, 16, 10, 0.21);
    billboard(k, 3279.5, -812.4, 15.2, 200, 13, 9, 0.52);
    billboard(k, 3297, -783, 14, 80, 15, 9, 0.77);
  });
}
// a printed board on a lattice of steel
export function billboard(k, x, y, h, face, w, high, seed) {
  const a = k.facing(face),
    f = frame(x, y, a);
  k.board({ at: [x, y, h + 2.2], a, w, high, seed, bright: 1 });
  k.solid((b) => {
    b.ink(0x6a6e70, k.H.steel);
    for (let u = -w / 2 + 0.6; u <= w / 2 - 0.5; u += (w - 1.2) / 4) {
      b.at(...f(u, 0.5), a, h).box(0, 0, 0, 0.18, high + 2.2, 0.18);
      beam(b, [...f(u, 3.6), h], [...f(u, 0.6), h + high * 0.8], 0.14, 0.14);
    }
    for (const z of [2, 2 + high / 2, 2 + high]) beam(b, [...f(-w / 2, 0.6), h + z], [...f(w / 2, 0.6), h + z], 0.12, 0.14);
  });
}
// ---- the junction itself ----
// carriageway crossings: from kerb to kerb, and how deep they are
/* prettier-ignore */
const ZEBRAS = [
  [[3298.6,-847.4],[3334.5,-864],5], [[3286.6,-876.6],[3296.6,-849.6],5], [[3287.4,-884],[3286,-899.4],4.4], [[3298.4,-886.4],[3331.6,-917.6],5.2], [[3330.6,-908.4],[3347,-887],5],
];
export default function junction(k) {
  const { clean, steel, led, stone, neon } = k.H,
    r = U.rnd(61);
  // painted bars, a centimetre or two above the road
  k.solid((b) => {
    for (const [p, q, w] of ZEBRAS) {
      const l = Math.hypot(q[0] - p[0], q[1] - p[1]),
        f = frame(...p, Math.atan2(q[1] - p[1], q[0] - p[0]));
      b.ink(0xd9d7cf, clean).at(0, 0);
      for (let u = 0.4; u < l - 0.4; u += 1.15) {
        const c = f.rect(u, -w / 2, u + 0.6, w / 2);
        b.quad(...c.map((v) => V(...v, 0.17)));
      }
    }
    // a yellow box keeps the middle free
    const B = [[3300.6, -866], [3316.4, -868.6], [3320, -893], [3304.8, -885.4]], // prettier-ignore
      lerp = (p, q, t) => [p[0] + (q[0] - p[0]) * t, p[1] + (q[1] - p[1]) * t];
    b.ink(0xd8a81c, clean);
    for (let i = 0; i <= 7; i++) {
      const t = i / 7;
      for (const [p, q] of [
        [lerp(B[0], B[1], t), lerp(B[3], B[0], 1 - t)],
        [lerp(B[3], B[2], t), lerp(B[1], B[2], t)],
        [lerp(B[0], B[1], t), lerp(B[1], B[2], 1 - t)],
        [lerp(B[0], B[3], t), lerp(B[3], B[2], t)],
      ])
        // prettier-ignore
        if (Math.hypot(p[0] - q[0], p[1] - q[1]) > 1) beam(b, [...p, 0.165], [...q, 0.165], 0.16, 0.01);
    }
    for (let i = 0; i < 4; i++) beam(b, [...B[i], 0.166], [...B[(i + 1) % 4], 0.166], 0.24, 0.01);
  });
  // signals: a mast with an arm over the lanes; three lamps and the seconds that are left
  const signal = (x, y, face, reach, go) => {
    const a = k.facing(face),
      f = frame(x, y, a);
    k.solid((b) => {
      b.at(x, y, a, 0).ink(0x9aa0a2, steel).loft([[0.16, 0], [0.12, 6.2]], 8); // prettier-ignore
      beam(b, [x, y, 6.2], [...f(reach, 0), 6.5], 0.14, 0.16);
      for (const [u, h] of [
        [reach, 5.5],
        [reach * 0.5, 5.4],
        [0, 3],
      ]) {
        // prettier-ignore
        b.at(...f(u, -0.24), a, h).ink(0x16181a, clean).box(0, 0, 0, 0.42, 1.25, 0.3).box(0, -0.1, 0.05, 0.66, 1.45, 0.04);
        const on = go ? 2 : 0;
        [0xff2416, 0xffa818, 0x18ff70].forEach((c, i) => b.ink(i === on ? c : 0x24262a, i === on ? led : clean).box(0, 0.88 - i * 0.38, 0.17, 0.26, 0.26, 0.06)); // prettier-ignore
      }
      b.at(...f(reach - 1.1, -0.24), a, 5.6)
        .ink(0x16181a, clean)
        .box(0, 0, 0, 0.9, 0.8, 0.2);
      b.ink(go ? 0x18ff70 : 0xff2416, led);
      for (const [u, h, w, z] of [[-0.2, 0.12, 0.24, 0.05], [-0.2, 0.4, 0.24, 0.05], [-0.2, 0.66, 0.24, 0.05], [-0.09, 0.4, 0.05, 0.28], [-0.31, 0.12, 0.05, 0.3], [0.2, 0.66, 0.24, 0.05], [0.31, 0.12, 0.05, 0.56]]) b.box(u, h, 0.11, w, z, 0.03); // prettier-ignore
    });
    k.glow(x + Math.sin(a) * 3, y - Math.cos(a) * 3, 5, go ? 0x30ff80 : 0xff4030, 0.9);
  };
  signal(3336.4, -866.4, 12, 9.5, false); // Asok Montri, southbound traffic stops here
  signal(3296, -849, 190, -4, false);
  signal(3284.6, -884.4, 305, 8, true); // Sukhumvit from the west
  signal(3345.6, -886.4, 125, 8.5, true);
  signal(3297.6, -903, 188, 7.6, false); // Ratchadaphisek
  signal(3331.6, -920.6, 188, 8, false);
  signal(3286.4, -851.4, 305, 8, true);
  // the police box on its island, blue lamps and all
  const [px, py, pa] = [3292.8, -884.7, -0.64];
  k.solid((b) => {
    b.at(px, py, pa, 0.1).ink(0xb8b2a4, stone).box(0, 0, 0, 5, 0.35, 4).ink(0x7a2432, clean).box(0, 0.35, 0, 3.4, 0.95, 2.6);
    b.ink(0x9fb6ba, k.H.pane).box(0, 1.3, 0, 3.3, 1.3, 2.5).ink(0xeceae2, clean).box(0, 2.6, 0, 4.4, 0.28, 3.6).ink(0x2a62ff, led).box(-0.6, 2.9, 0, 0.5, 0.2, 0.2).ink(0xff2a20, led).box(0.6, 2.9, 0, 0.5, 0.2, 0.2); // prettier-ignore
    b.ink(0xf4f8ff, neon).box(0, 2.5, 0, 2.6, 0.06, 0.2);
  });
  k.sign({ text: 'ASOK MONTRI JUNCTION', th: 'แยกอโศกมนตรี', at: [px + 1.46, py - 1.1, 1.75], a: pa + Math.PI / 2, w: 3, high: 0.55, bg: 0x7a2432, color: 0xffffff }); // prettier-ignore
  person(k, px + 3.4, py - 1, 0.2, -0.3, r);
  // street names on blue plates
  for (const [x, y, face, text, th] of [
    [3338, -870, 200, 'ASOK MONTRI RD', 'ถนนอโศกมนตรี'],
    [3283, -888, 120, 'SUKHUMVIT RD', 'ถนนสุขุมวิท'],
    [3327.4, -924, 10, 'RATCHADAPHISEK RD', 'ถนนรัชดาภิเษก'],
  ]) {
    // prettier-ignore
    k.solid((b) => b.at(x, y, 0, 0).ink(0x8b9092, steel).box(0, 0, 0, 0.1, 3.5, 0.1));
    k.sign({ text, th, at: [x, y, 2.7], face, w: 2.4, high: 0.66, bg: 0x14407a, color: 0xffffff });
  }
  // light on the wet road from the lamps on the walkway
  for (const [x, y, c] of [[3310, -876, 0xffd9a8], [3300, -858, 0xffd9a8], [3322, -888, 0xffd9a8], [3324, -872, 0xe0ecff], [3292, -892, 0xffd9a8]]) k.glow(x, y, 13, c, 1.3); // prettier-ignore
  // those who wait to cross and those who do
  for (const [p, q] of ZEBRAS) {
    for (const [e, o] of [
      [p, q],
      [q, p],
    ])
      // prettier-ignore
      for (let i = 0; i < 9; i++) {
        const a = Math.atan2(o[1] - e[1], o[0] - e[0]),
          d = r.in(1, 4.5),
          s = r.in(-2.6, 2.6),
          f = r.is(0.42) ? umbrella : person;
        f(k, e[0] - Math.cos(a) * d - Math.sin(a) * s, e[1] - Math.sin(a) * d + Math.cos(a) * s, 0.16, a + r.in(-0.4, 0.4), r);
      }
  }
  stream(k, ZEBRAS[2], 0.12, 1.5, 1.8, 14, 0.4);
  pavements(k);
}
// the pavements round the junction: tree pits, bollards, vendors, a queue for the motorcycle taxis
function pavements(k) {
  const { steel, clean, stone, cloth } = k.H,
    r = U.rnd(19),
    // along the foot of Interchange 21, of Exchange Tower, and in front of Terminal 21
    LINES = [
      [[3339.6, -842], [3337, -856], [3338.4, -870], [3344.4, -880.6], [3354, -887.6], [3364.4, -893.6]],
      [[3340.6, -924.6], [3331.6, -929], [3325.6, -940], [3322.4, -960], [3317.6, -985]],
      [[3176.6, -757.6], [3192, -766], [3206, -774.6], [3219, -790]],
      [[3339, -790], [3343.6, -766], [3348, -742]],
    ]; // prettier-ignore
  LINES.forEach((L, i) => {
    stream(k, L, 0.16, i === 2 ? 1.7 : 2.4, 1.7, 40 + i, 0.4);
    along(shift(L, i === 1 || i === 3 ? 2.4 : -2.4), 9.5, (x, y) => {
      if (r.is(0.25)) return;
      k.solid((b) => b.at(x, y, 0, 0.1).ink(0xb0aa9c, stone).box(0, 0, 0, 1.5, 0.35, 1.5).ink(0x3a3226, clean).box(0, 0.36, 0, 1.2, 0.03, 1.2)); // prettier-ignore
      tree(x, y, r.in(6, 9), r.pick(['angsana', 'angsana', 'mast', 'trumpet', 'tamarind']));
    });
    const post = k.prop('aq-post', (b) => b.ink(0x34383a, steel).loft([[0.07, 0], [0.07, 0.85], [0.1, 0.88], [0.02, 0.98]], 8).ink(0xe8c02a, clean).loft([[0.074, 0.6], [0.074, 0.72]], 8), { range: 170 }); // prettier-ignore
    along(shift(L, i === 1 || i === 3 ? -2.6 : 2.6), 2.4, (x, y) => post(x, y, 0.12));
  });
  // stalls under umbrellas with a bare bulb each
  const stall = k.prop(
    'aq-stall',
    (b) => {
      b.ink(0xb9bfc1, steel).box(0, 0, 0, 1.9, 0.86, 0.8).ink(0xd8b080, 0).box(-0.4, 0.86, 0, 0.7, 0.16, 0.5).ink(0xb84a2a, 0).box(0.45, 0.86, 0, 0.6, 0.12, 0.5); // prettier-ignore
      b.ink(0x4a4e50, steel).rod([0, 0.8, 0], [0, 2.5, 0], 0.03, 0.03, 5).ink(0xffffff, cloth).loft([[1.5, 2.05], [0.9, 2.42], [0.03, 2.62]], 8); // prettier-ignore
      b.ink(0xffe0a0, k.H.neon).box(0.4, 1.86, 0, 0.1, 0.12, 0.1);
    },
    { range: 230 },
  );
  for (const [x, y, a, c] of [
    [3340.5, -853, 1.7, 0xc83a3a],
    [3341.5, -862, 1.75, 0x3a7ac8],
    [3349, -886.4, 2.5, 0xe0b030],
    [3328.8, -943, 1.4, 0x3aa05a],
    [3326, -953, 1.4, 0xc83a3a],
    [3196, -771.6, -0.55, 0xe0b030],
    [3204, -777.4, -0.6, 0x3a7ac8],
    [3345.6, -782, 1.4, 0xc83a3a],
  ]) {
    // prettier-ignore
    stall(x, y, 0.14, { a, color: c });
    k.glow(x, y, 3.6, 0xffdca0, 1.9);
    person(k, x + Math.cos(a + 1.57) * 1.1, y + Math.sin(a + 1.57) * 1.1, 0.14, a - 1.57, r);
    for (let i = 0; i < 2; i++)
      person(k, x - Math.cos(a + 1.57) * 1.3 + r.in(-0.8, 0.8), y - Math.sin(a + 1.57) * 1.3, 0.14, a + 1.57, r);
  }
  // motorcycle taxis at the corner of the lane
  const bike = k.prop(
    'aq-bike',
    (b) => {
      b.ink(0x141618, 0).loft(
        [
          [0.02, 0],
          [0.3, 0.02],
          [0.3, 0.1],
          [0.02, 0.12],
        ],
        10,
      ); // hub cap lies flat under the stand
      for (const x of [-0.62, 0.62]) b.ink(0x17191b, 0).box(x, 0, 0, 0.12, 0.6, 0.1).box(x, 0.24, 0, 0.6, 0.12, 0.1).box(x, 0.08, 0, 0.44, 0.44, 0.09); // prettier-ignore
      b.ink(0xffffff, clean).box(0, 0.38, 0, 0.9, 0.3, 0.26).box(0.52, 0.5, 0, 0.16, 0.5, 0.34).ink(0x1a1a1c, clean).box(-0.3, 0.68, 0, 0.95, 0.12, 0.26); // prettier-ignore
      b.ink(0x8a8e90, steel)
        .rod([0.5, 1.02, -0.32], [0.5, 1.02, 0.32], 0.02, 0.02, 5)
        .rod([0.62, 0.3, 0], [0.48, 1, 0], 0.035, 0.03, 5);
    },
    { range: 150 },
  );
  for (let i = 0; i < 9; i++) {
    const [x, y] = [3339.4 - i * 0.12, -812.6 - i * 0.85];
    bike(x, y, 0.14, { a: 3.0 + r.in(-0.12, 0.12), color: r.pick([0xb02a24, 0x24489a, 0x2a2c30, 0xd8d8d4, 0x2a7a52]) });
    if (i % 3 === 0) person(k, x + 1.5, y, 0.14, 3.1, r);
  }
}
// ---- what stands around: boards on roofs that look into the junction, the pavilion on the corner of Sukhumvit 14 ----
export function around(k) {
  billboard(k, 3246, -874, 14, 60, 16, 10, 0.36);
  billboard(k, 3352, -818, 15, 260, 13, 8, 0.64);
}
