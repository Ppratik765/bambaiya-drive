// Big C: a very large shop under one curved metal roof that rolls down to the south, dark glass bows over a white ribbon on Ratchadamri,
// a drum for the ramp on the canal corner, cooling towers in a row on the back terrace.
import { frame, lerp, len } from './shape.js';
const { cos, sin, PI } = Math;
export default function (k) {
  k.take(6);
  const H = k.H,
    a = -0.1716,
    TOP = 46,
    LOW = 28, // where the curve of the roof ends and the metal runs straight down
    ROLL = 18, // metres over which the roof comes down
    SW = [1094.6, 263.6],
    SE = [1233, 239.6],
    NE = [1241.4, 307.8],
    N1 = [1123.4, 326.8],
    NW = [1103.4, 316.8],
    n = [-sin(a), cos(a)],
    back = (p, d) => [p[0] + n[0] * d, p[1] + n[1] * d],
    J0 = back(SW, ROLL),
    J1 = back(SE, ROLL),
    // height of the roof d metres in from the south edge
    over = (d) => (d >= ROLL ? TOP : LOW + (TOP - LOW) * Math.sqrt(Math.max(0, 1 - (1 - d / ROLL) ** 2)));
  k.style({ name: 'bc-roof', from: 'roof-sheet', wall: 0x8e9496, dirt: 0.12 });
  k.style({ name: 'bc-panel', from: 'blank-metal', wall: 0xdedcd2, joint: [6.2, 3.1], gap: 0.05, dirt: 0.25, vary: 0.1 });
  k.style({ name: 'bc-white', from: 'blank-metal', wall: 0xf0efe9, joint: [4, 1.6], dirt: 0.35 });
  k.style({
    name: 'bc-glass',
    from: 'office-dark',
    bay: 2.4,
    floor: 5.6,
    corner: 0,
    crown: 1.4,
    sill: 0.15,
    head: 0.2,
    glass: 0x1a272d,
    wall: 0x2a3134,
    trim: 0x9aa09f,
    slab: [0.35, 0.22],
    fins: [1, 0.08, 0.24],
    shine: 0.24,
    night: 'all',
    room: 'lobby',
    roomBays: 4,
    depth: 9,
    lit: 0.95,
    warm: 0.45,
    street: 'none',
  });
  k.style({ name: 'bc-foot', from: 'mall-panels', bay: 6, floor: 6, ground: 6, street: 'shop', streetBay: 6, wall: 0xe3e0d6, trim: 0x55585a, crown: 1, warm: 0.55, lit: 1.1 }); // prettier-ignore
  k.style({ name: 'bc-back', from: 'carpark', bay: 7.5, floor: 4.4, wall: 0xcfcdc4, dirt: 0.5 });
  // ---- street front: two bows of dark glass with a pinch between them, under a straight white eaves line that rolls down with the roof ----
  const front = curve([[1103.4, 316.8], [1100.5, 306], [1098.6, 297], [1098.8, 290.5], [1101.6, 284.5], [1098.6, 280], [1095.4, 273.5], [1093.9, 267.5], [1095.4, 263.7]], 4), // prettier-ignore
    P = 16, // the pinch
    south = front.slice(P);
  k.wall(front.slice(0, P + 1), 11, TOP, 'bc-glass', { up: true, seed: 0.3 });
  k.surface(
    (t, r) => {
      const i = Math.min(south.length - 2, Math.floor(t * (south.length - 1))),
        p = lerp(south[i], south[i + 1], t * (south.length - 1) - i),
        d = (p[0] - SW[0]) * n[0] + (p[1] - SW[1]) * n[1];
      return [...p, 11 + (over(d) - 11) * r];
    },
    32,
    1,
    'bc-glass',
    { up: true, seed: 0.3, y0: 11, H: TOP - 11 },
  );
  k.solid((b) => {
    const v = (p, h) => b.P(p[0], h, -p[1]),
      out = (p, d) => [p[0] - cos(a) * d, p[1] - sin(a) * d],
      E = [NW, J0];
    for (let i = 1; i <= 10; i++) E.push(back(SW, ROLL * (1 - i / 10) ** 2));
    const y = (p) => over((p[0] - SW[0]) * n[0] + (p[1] - SW[1]) * n[1]);
    b.at(0, 0, 0, 0).ink(0xf2f1ec, H.white);
    for (let i = 0; i < E.length - 1; i++) {
      const [p, q] = [E[i], E[i + 1]],
        [g, h] = [y(p), y(q)];
      b.quad(v(out(p, 0.7), g - 0.9), v(out(q, 0.7), h - 0.9), v(out(q, 0.7), h + 0.5), v(out(p, 0.7), g + 0.5));
      b.quad(v(out(p, 0.7), g + 0.5), v(out(q, 0.7), h + 0.5), v(out(q, -0.6), h + 0.5), v(out(p, -0.6), g + 0.5));
      b.quad(v(out(p, -4), g - 0.9), v(out(q, -4), h - 0.9), v(out(q, 0.7), h - 0.9), v(out(p, 0.7), g - 0.9));
    }
    // white arm from the pinch of the ribbon up to a box on the roof
    b.rod([1099.8, 12.6, -283.6], [1105.4, TOP + 1.2, -283.2], 0.75, 0.6, 10).rod(
      [1105.4, TOP + 1.2, -283.2],
      [1113, TOP + 1.8, -284.4],
      0.6,
      0.6,
      8,
    );
    b.at(1115, 284.6, a, TOP).box(0, 0, 0, 7, 2, 2.6);
  });
  // ---- roof: flat metal, then a quarter barrel down to the south wall ----
  k.flat([NW, J0, J1, NE, N1], TOP, 'bc-roof', { a: a + PI / 2 });
  k.surface(
    (t, r) => {
      const d = ROLL * (1 - cos((r * PI) / 2));
      return [...back(lerp(SW, SE, t), d), over(d)];
    },
    1,
    14,
    'bc-roof',
    { blank: true, up: true, seed: 0.2 },
  );
  k.wall([SW, SE], 12, LOW, 'bc-roof', { up: true, blank: true, relief: false });
  // plain gable at the far end
  k.solid((b) => {
    const v = (p, h) => b.P(p[0], h, -p[1]);
    b.at(0, 0, 0, 0).ink(0xdad8d0, H.white);
    for (let i = 0; i < 12; i++) {
      const [d, e] = [i, i + 1].map((q) => ROLL * (1 - cos(((q / 12) * PI) / 2))),
        [A, B] = [back(SE, d), back(SE, e)];
      b.quad(v(A, LOW - 0.1), v(B, LOW - 0.1), v(B, over(e)), v(A, over(d)));
    }
  });
  // roof seams, ridge vents, smoke hatches, a walkway
  const r = frame(...lerp(J0, J1, 0.5), a);
  for (let i = 0; i < 9; i++) k.part('hatch', ...r(-54 + i * 13.2, 34), TOP, { s: 2, a });
  for (let i = 0; i < 16; i++) k.part('turbine', ...r(-58 + i * 7.6, 24 + (i % 2) * 0.8), TOP, { s: 1.6 });
  k.solid((b) => {
    b.at(...r(0, 24), a, TOP).ink(0xc6cacb, H.metal);
    for (const z of [-20, 0, 20]) b.box(0, 0, z, 122, 0.35, 0.5);
  });
  // ---- walls below the roof ----
  k.wall([J1, NE], LOW, TOP, 'bc-panel', { up: true, seed: 0.6 });
  k.wall([SE, NE], 8, LOW, 'bc-back', { up: true, seed: 0.6 });
  k.wall([NE, N1, NW], 34, TOP, 'bc-panel', { up: true, seed: 0.7 });
  // body on the footprint: shops at the street, plain behind
  k.tower(
    [
      [1099.3, 307.9],
      [1091.6, 264.6],
      [1177.2, 249.3],
      [1233.4, 239.6],
      [1242, 309.8],
      [1104, 333.9],
    ],
    0,
    12,
    'bc-foot',
    { roof: { program: 'none', parapet: 0.6, surface: 'roof-white', beacons: false } },
  );
  // two tall pale screens stand in front of the south side, with a long dark slot, posts and white canopies at their feet
  const screens = [[1120.6, 256.6, 1185, 245.4], [1189.6, 244.6, 1236, 236.6]]; // prettier-ignore
  for (const [x0, y0, x1, y1] of screens) {
    const p = [x0, y0],
      q = [x1, y1];
    k.tower([p, q, back(q, 0.8), back(p, 0.8)], 3.4, 40, 'bc-panel', { up: true, blank: true, roof: { program: 'none', parapet: 0, surface: 'roof-white', beacons: false } }); // prettier-ignore
    const l = len(p, q),
      m = lerp(p, q, 0.5);
    k.solid((b) => {
      b.at(m[0], m[1], a, 0).ink(0x4b5052, H.steel);
      for (const s of [-0.34, -0.17, 0.2]) b.box(l * s, 3.4, 0.04, 0.35, 36.6, 0.2);
      for (let i = 0; i <= 6; i++) b.box(-l / 2 + 0.6 + ((l - 1.2) * i) / 6, 0, -0.4, 0.6, 3.6, 0.6);
      b.ink(0xe4e3dc, H.white);
      for (let i = 0; i < 5; i++) for (const h of [16, 34]) b.box(-l / 2 + 4 + ((l - 8) * i) / 4, h, -2.2, 0.35, 0.35, 3); // stays back to the wall
      b.ink(0xf4f3ee, H.white)
        .box(-l * 0.36, 3.6, 1.8, 11, 0.7, 3.4)
        .box(-l * 0.14, 3.6, 1.8, 10, 0.7, 3.4);
      b.ink(0xffe2b4, H.neon)
        .box(-l * 0.36, 3.54, 1.8, 10, 0.06, 0.2)
        .box(-l * 0.14, 3.54, 1.8, 9, 0.06, 0.2);
      if (l > 50) (b.ink(0x141b1e, H.mirror).box(-l * 0.03, 23, 0.06, 32, 2, 0.2), b.ink(0xbfe4ff, H.neon).box(-l * 0.03, 22.8, 0.12, 32, 0.12, 0.12)); // prettier-ignore
    });
  }
  // the white ribbon over the pavement follows two loops of the kerb
  const ledge = [[1108, 334], [1102.6, 330.6], [1100.2, 322], [1095.6, 297], [1096, 289.6], [1100, 284], [1096.6, 279.2], [1092.6, 273], [1090.8, 266.6], [1094.2, 262], [1113, 258.6], [1113.6, 262], [1106, 268], [1110, 322], [1114, 332.6]]; // prettier-ignore
  k.tower(smooth(ledge), 11.2, 13, 'bc-white', { up: true, blank: true, smooth: 40, relief: false, roof: { program: 'none', parapet: 0.35, surface: 'roof-white', beacons: false } }); // prettier-ignore
  k.flat(smooth(ledge), 11.18, 'bc-white');
  k.solid((b) => {
    const P = smooth(ledge),
      v = (p, h) => b.P(p[0], h, -p[1]),
      o = k.U.inset(P, -0.06);
    b.at(0, 0, 0, 0).ink(0xd8f0ff, H.neon);
    for (let i = 0; i < P.length; i++) {
      const j = (i + 1) % P.length;
      if (P[i][0] < 1112 && P[j][0] < 1112) b.quad(v(o[i], 11.25), v(o[j], 11.25), v(o[j], 11.5), v(o[i], 11.5));
    }
  });
  k.sign({
    text: 'BIG C',
    wall: [front[6], front[15]],
    t: 0.5,
    h: 32.6,
    w: 25,
    high: 9.6,
    style: 'letters',
    color: 0xffffff,
    out: 3.6,
  });
  k.sign({
    text: 'BIG C',
    th: 'บิ๊กซี',
    wall: [front[19], front[29]],
    t: 0.45,
    h: 24,
    w: 11,
    high: 5.4,
    style: 'letters',
    color: 0xffffff,
    out: 3,
  });
  const [A, B] = [screens[0], screens[1]].map(([x0, y0, x1, y1]) => [[x0, y0], [x1, y1]]); // prettier-ignore
  k.sign({ text: 'BIG C SUPERCENTER', wall: A, t: 0.47, h: 31, w: 34, high: 3.8, style: 'letters', color: 0xffffff, out: 0.3 });
  // cloth banners lower down
  [['FRESH DAILY', 'ของสดทุกวัน', 0x2f7d3a, A, 0.3], ['THAI FRUIT WEEK', 'เทศกาลผลไม้ไทย', 0xd98218, A, 0.56], ['HOME & KITCHEN', 'ครัวและบ้าน', 0x1d5b9a, B, 0.42]].forEach(([text, th, bg, wall, t]) => k.sign({ text, th, bg, wall, t, h: 11, w: 13, high: 6, style: 'lightbox', color: 0xffffff, out: 0.3 })); // prettier-ignore
  k.screen({
    path: front.slice(2, 14).map((p, i, Q) => off(p, Q[Math.min(i + 1, Q.length - 1)], Q[Math.max(0, i - 1)], 1.1)),
    h: 18,
    seed: 0.37,
    high: 11,
    power: 0.9,
  });
  // ---- canal corner: ramp drum with a ribbed cage above ----
  const c = [1113, 323.5];
  k.tower(k.U.circle(...c, 8.5, 32), 0, 35, 'bc-white', {
    roof: { program: 'none', parapet: 0.8, surface: 'gy-roof', beacons: false },
  });
  k.solid((b) => {
    b.at(c[0], c[1], 0, 0).ink(0x2a3336, H.mirror);
    for (let i = 0; i < 6; i++) b.loft([[8.56, 13.2 + i * 3.6], [8.56, 14.7 + i * 3.6]], 32); // prettier-ignore
    b.ink(0xe6e6e0, H.steel);
    for (let i = 0; i < 18; i++) {
      const g = (i / 18) * 2 * PI;
      b.rod([cos(g) * 5.4, 34.4, sin(g) * 5.4], [cos(g) * 4.2, 46, sin(g) * 4.2], 0.13, 0.13, 5);
    }
    for (const [q, h] of [[5.2, 37], [4.9, 40], [4.6, 43], [4.25, 46]]) b.loft([[q - 0.12, h - 0.12], [q + 0.14, h - 0.12], [q + 0.14, h + 0.14], [q - 0.12, h + 0.14]], 24); // prettier-ignore
    b.ink(0x4f86b8, H.neon).loft(
      [
        [3, 34.6],
        [3, 45],
      ],
      14,
    );
  });
  k.beacon(c[0], c[1], 46.4, { size: 0.6 });
  // ---- strip along the canal and the back terrace ----
  const line = (t, d) => {
    const p = lerp(NE, N1, t);
    return [p[0] + n[0] * d, p[1] + n[1] * d];
  };
  k.tower([line(1, -0.3), line(0, -0.3), line(0, 3.6), line(0.97, 3.4)].reverse(), 12, 40, 'bc-back', { up: true, roof: { program: 'none', parapet: 0.8, surface: 'gy-roof-pale', beacons: false } }); // prettier-ignore
  for (let i = 0; i < 34; i++) i % 7 === 3 ? k.part('vrf', ...line(0.02 + i * 0.028, 1.6), 39.2, { a }) : k.shrub(...line(0.02 + i * 0.028, 1.4 + (i % 2) * 0.8), 39.2, 1.5 + (i % 3) * 0.3); // prettier-ignore
  // low strip on the east: cooling towers in one row, chillers, the goods ramp
  const E = [[1233, 239.8], [1256.8, 235.7], [1266.9, 291.1], [1269, 304.9], [1241.6, 309.8]]; // prettier-ignore
  k.tower(E, 0, 9.4, 'bc-back', { skip: [4], roof: { program: 'none', parapet: 1, surface: 'gy-roof', beacons: false } });
  for (let i = 0; i < 9; i++) k.coolingCell(...lerp([1258.4, 252], [1264, 290], i / 8), 8.8, 4.2, { a, h: 4.6 });
  k.pipes([[1254.4, 250], [1260, 290]], 8.4, { w: 1.4 }).pipes([[1252.4, 250], [1258, 290]], 8.4, { w: 0.9 }); // prettier-ignore
  for (let i = 0; i < 4; i++) k.chiller(1250 + i * 4.4, 299.6 - i * 0.7, 8.4, { a: a + PI / 2, L: 7 });
  k.plantRoom(1245.4, 262, 8.4, { L: 6, W: 14, H: 4, a });
  for (let i = 0; i < 12; i++) k.part('vrf', 1244 + i * 0.4, 274 + i * 2, 8.4, { a: a + PI / 2 });
  // delivery yard and service ramp at the back, trees along the canal
  for (let i = 0; i < 9; i++) k.tree(1130 + i * 15.4, 333.4 - i * 2.7, 0.1, 6 + (i % 3) * 1.2);
}
// point p of a line pushed d metres out; q is the next point and o the one before
const off = (p, q, o, d) => [p[0] + ((q[1] - o[1]) / len(o, q)) * d, p[1] - ((q[0] - o[0]) / len(o, q)) * d];
// closed curve through the corners of an outline
const smooth = (P) => curve([...P, P[0]], 3, true).slice(0, -1);
// curve through points, m steps between each two
function curve(P, m, closed) {
  const out = [],
    n = P.length - 1,
    at = (i) => (closed ? P[(i + n) % n] : P[Math.max(0, Math.min(n, i))]);
  for (let i = 0; i < n; i++) {
    const [a, b, c, d] = [at(i - 1), at(i), at(i + 1), at(i + 2)];
    for (let s = 0; s < m; s++) {
      const t = s / m;
      out.push([0, 1].map((j) => 0.5 * (2 * b[j] + (c[j] - a[j]) * t + (2 * a[j] - 5 * b[j] + 4 * c[j] - d[j]) * t * t + (3 * b[j] - a[j] - 3 * c[j] + d[j]) * t ** 3))); // prettier-ignore
    }
  }
  out.push(P[n]);
  return out;
}
