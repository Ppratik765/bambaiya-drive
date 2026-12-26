// The small fry of the Kasemsan lanes: houses, workshops and guesthouses. Roof colours were read off the photo, one by one.
import { frame, pitched, plain, tree } from './plan.js';
const { cos, sin, max, min, round } = Math;
// building id: colour of its roof
const ROOF = {
 325: 0x665b58, 344: 0x4f494a, 438: 0x74625c, 464: 0x6b5c56, 476: 0xaa9f96, 483: 0x887874, 488: 0x7e675e, 489: 0x595959, 518: 0x726560, 524: 0x958174, 527: 0x86645c, 535: 0x715c51, 550: 0x5f4a46, 572: 0x9d867c, 574: 0x524c4d, 575: 0x72635b, 583: 0x5a4f4b, 653: 0x665953, 667: 0x7f6964, 685: 0x4d4342, 697: 0x39383d, 729: 0x645955, 732: 0x8e7a73, 773: 0x5c4e4b, 775: 0x7a716d, 793: 0x3e3e40, 819: 0x664f4a, 820: 0x594f4e, 826: 0x62524f, 844: 0x8b776f, 847: 0x3f393a, 851: 0x8b746a, 852: 0x776f6b, 900: 0x7e6a61, 963: 0xa19690, 969: 0x655957, 973: 0x3c3c40, 996: 0x7f635a, 1025: 0x5c4944, 1026: 0x56433e, 1060: 0x5c5352, 1081: 0x796966, 1082: 0x9b8076, 1102: 0xb6a59f, 1103: 0x484141, 1106: 0x716360, 1173: 0x7c6a64, 1183: 0x625a50, 1209: 0xbda59c, 1213: 0x7b6c65, 1216: 0xad9f95, 1237: 0x766762, 1247: 0x887263, 1265: 0x90645c, 1316: 0xa09b93, 1321: 0x756a64, 1323: 0x5a5c54, 1327: 0x9f8b82, 1346: 0x96685d,
}; // prettier-ignore
const WALLS = ['house', 'house-wood', 'house', 'sh-paint', 'house', 'block-balcony'],
  PAINT = [[1, 0.98, 0.92], [0.94, 0.9, 0.8], [1.04, 1.02, 0.98], [0.86, 0.9, 0.86], [1, 0.88, 0.76], [0.88, 0.9, 0.94]]; // prettier-ignore
export function* lanes(k) {
  let n = 0;
  for (const id in ROOF) {
    home(k, +id, ROOF[id]);
    if (++n % 8 === 0) yield;
  }
  yield;
  blocks(k);
  signs(k);
  trees(k);
  // own names on the inns, none on the shops
  const quiet = { sign: false };
  k.auto(394, { type: 'hotel', h: 14.6, ...quiet });
  k.sign({
    text: 'LANE 1 HOSTEL',
    th: 'โฮสเทล ซอย 1',
    wall: side(k.b(394), 0, -1),
    h: 11,
    w: 8,
    high: 1.6,
    style: 'neon',
    color: 0x9be8d8,
    out: 0.4,
  });
}
// longest wall that looks towards (dx, dy)
export function side(b, dx, dy) {
  const f = b.foot;
  let best = [f[0], f[1]],
    m = -1e9;
  const area = f.reduce((s, p, i) => s + p[0] * f[(i + 1) % f.length][1] - p[1] * f[(i + 1) % f.length][0], 0);
  f.forEach((p, i) => {
    let a = p,
      c = f[(i + 1) % f.length];
    if (area < 0) [a, c] = [c, a];
    const s = (c[1] - a[1]) * dx - (c[0] - a[0]) * dy; // length seen from there
    if (s > m) ((m = s), (best = [a, c]));
  });
  return best;
}
// The photo is black and white: it gives how light a roof is, not its hue. Half of them turn to weathered grey, a few to the blue and green
// of painted steel.
const CAST = [[1, 1.02, 1.03], [0.97, 1.02, 1.05], [1.02, 1.01, 0.97], null, null, null, [0.8, 1.02, 1.14], [0.82, 1.1, 0.98]]; // prettier-ignore
function hue(color, n) {
  const cast = CAST[n % CAST.length],
    l = (color >> 16) * 0.3 + ((color >> 8) & 255) * 0.59 + (color & 255) * 0.11;
  return cast ? cast.reduce((s, c) => (s << 8) | min(255, round(l * c)), 0) : color;
}
// id: a building of the list, or a record made up for one that is missing there
export function home(k, id, color) {
  const b = typeof id === 'object' ? id : k.b(id),
    f = k.U.box(b.foot),
    r = k.U.rnd(b.id * 0.73),
    big = b.area > 260,
    fits = b.area > f.L * f.W * 0.72 && f.W > 3;
  if (!fits) return k.auto(b, { sign: false, type: 'block', h: max(5.4, b.h) });
  k.take(b.id);
  const flat = f.W > 15 || r.is(0.16),
    rise = flat ? 1.1 : f.W * r.in(0.2, 0.32),
    eave = max(3, min(b.h, 10.6) - rise * 0.7),
    hip = r.is(0.55) ? 1 : 0,
    over = r.in(0.5, 1),
    c = cos(f.a),
    s = sin(f.a),
    at = (x, y) => [f.x + x * c - y * s, f.y + x * s + y * c],
    dark = ((color >> 16) + ((color >> 8) & 255) + (color & 255)) / 3 < 110;
  k.tower(k.U.rect(f.x, f.y, f.L * 0.97, f.W * 0.95, f.a), 0, eave, big ? 'block-ribbon' : r.pick(WALLS), {
    seed: r(),
    tint: r.pick(PAINT),
    roof: false,
  });
  k.solid((q) => {
    q.at(f.x, f.y, f.a, eave - 0.05);
    q.ink(0xcfc9bb, k.H.plain).quad(q.P(-f.L / 2, 0, -f.W / 2), q.P(f.L / 2, 0, -f.W / 2), q.P(f.L / 2, 0, f.W / 2), q.P(-f.L / 2, 0, f.W / 2)); // prettier-ignore
    q.ink(hue(color, b.id * 7), dark && !big && hip ? k.H.tile : k.H.sheet);
    pitched(q, f.L, f.W, rise, { over, hip, gable: [0xd9d1c0, k.H.plain] });
    if (!hip) q.ink(0xaaa69c, k.H.steel).box(0, rise - 0.04, 0, f.L + over * 2, 0.12, 0.5);
    // lean-to of newer, paler sheet at one end, awning over the front
    if (r.is(0.6))
      q.ink(r.pick([0xb8b4aa, 0x8f9a9c, 0xa6968a]), k.H.sheet).box(f.L / 2 + 0.7, -eave * 0.42, 0, 1.6, 0.1, f.W * 0.7);
    if (r.is(0.5))
      q.ink(r.pick([0x9a9488, 0x6e7a78, 0x7d6a5c]), k.H.sheet).box(0, -eave + 2.7, f.W / 2 + 0.8, f.L * 0.6, 0.1, 1.7);
  });
  if (big) for (let i = 0; i < round(f.L / 6); i++) k.part('turbine', ...at(-f.L / 2 + 3 + i * 6, 0), eave + rise, { s: 1.4 });
  if (r.is(0.55)) k.tank(...at(-f.L / 2 - 0.9, f.W * 0.2), 0, 0.6, 1.8, { steel: r.is(0.6) });
  if (r.is(0.4)) k.part('acu', ...at(f.L * 0.2, f.W / 2 + 0.1), eave - 1.6, { a: f.a });
  if (r.is(0.4)) k.dish(...at(f.L * 0.3, 0), eave + rise * 0.9, 0.5);
  if (r.is(0.6)) k.lamp(...at(0, f.W / 2 + 0.7), 2.7, { color: r.pick([0xffc27a, 0xfff0d0, 0xffb060]), size: 0.18, power: 1.2 });
}
// boards and tubes that hang over the lanes: beds, noodles, laundry, massage
function signs(k) {
  const B = [
    [340, 1, 0, 0.2, 6, 'ROOMS', 'ห้องพัก รายวัน', 'neon', 0xff8a4a], [340, 1, 0, 0.75, 4.4, 'KRUA PA NOI', 'ครัวป้าน้อย', 'lightbox', 0xb3261e],
    [408, 1, 0, 0.5, 5, 'WASH & DRY 24', 'ซักอบ 24 ชม.', 'lightbox', 0x1f6fb0], [438, 1, 0, 0.3, 5.2, 'WHITE LODGE', 'ไวท์ลอดจ์', 'neon', 0xfff0d0],
    [438, 1, 0, 0.8, 3.6, 'JOK MUU', 'โจ๊กหมู', 'lightbox', 0xd9a22c], [657, 1, 0, 0.5, 8, 'BAAN SUK MASSAGE', 'นวดแผนไทย', 'neon', 0x7fe0a0],
    [844, 1, 0, 0.5, 4, 'TAILOR LEK', 'ตัดสูท ด่วน', 'lightbox', 0x2a2f45], [483, 1, 0, 0.4, 4.2, 'KHAO GAENG', 'ข้าวแกงใต้', 'lightbox', 0xe07a1f],
    [663, -1, 0, 0.4, 6.4, 'SOI ONE HOSTEL', 'โฮสเทล ซอยหนึ่ง', 'neon', 0x8ad4ff], [775, -1, 0, 0.5, 4.4, 'MINI MART', 'มินิมาร์ท', 'lightbox', 0x1c7a4c],
    [655, -1, 0, 0.3, 6.6, 'A-ONE INN', 'เอวัน อินน์', 'neon', 0xffd070], [855, -1, 0, 0.6, 4, 'CAFE LIN', 'กาแฟโบราณ', 'lightbox', 0x5a3320],
    [450, -1, 0, 0.5, 7, 'PRINT & COPY', 'ถ่ายเอกสาร', 'lightbox', 0x2458a8], [468, 0, -1, 0.5, 6, 'STADIUM NOODLES', 'ก๋วยเตี๋ยวเรือ', 'lightbox', 0xa81f2a],
    [348, 0, -1, 0.3, 8.4, 'DENTAL HOUSE', 'ทันตแพทย์', 'lightbox', 0x1e8f9c], [263, 0, -1, 0.4, 6.2, 'MOTO PARTS', 'อะไหล่ยนต์', 'lightbox', 0xc4551c],
  ]; // prettier-ignore
  for (const [id, dx, dy, t, h, text, th, style, c] of B) {
    const wall = side(k.b(id), dx, dy),
      neon = style === 'neon';
    k.sign({ text, th, wall, t, h, w: 2.6, high: 1.5, side: true, style, color: neon ? c : 0xffffff, bg: neon ? undefined : c });
    k.lamp(...[0, 1].map((i) => wall[0][i] + (wall[1][i] - wall[0][i]) * t + (i ? dy : dx) * 1.2), h - 0.5, { color: 0xffd9a0, size: 0.16, power: 1.2 }); // prettier-ignore
  }
}
// the larger blocks along the lane to the station, roof by roof
function blocks(k) {
  k.style({
    name: 'ln-white',
    from: 'block-ribbon',
    wall: 0xe4e1d6,
    ground: 4,
    street: 'mixed',
    floor: 3.4,
    lit: 0.8,
    dirt: 0.6,
  });
  k.style({ name: 'ln-flats', from: 'block-balcony', wall: 0xd6d0c2, ground: 3.8, street: 'mixed', floor: 3.2 });
  k.style({ name: 'ln-raw', from: 'block-grid', wall: 0xb3ada0, ground: 4, street: 'mixed', bay: 3.4, dirt: 0.85 });
  const slab = (Q, h, style, surface, seed, program = 'none', y0 = 0) =>
    k.tower(Q, y0, h, style, { seed, up: y0 > 2, roof: { ...plain, program, seed, parapet: 0.9, surface } });
  // 180: a long white slab across the lane with two dark strips of panels, a grey wing to the south
  k.take(180);
  const A = frame(-183, 315, -0.183);
  slab(A.box(0, 0, 43.4, 14.8), 17.4, 'ln-white', 'roof-white', 0.31);
  slab([[-164.8, 279.5], [-154.9, 277.4], [-152.8, 291.1], [-144.4, 289.7], [-141.6, 307.6], [-159.8, 311.4]], 13.8, 'ln-raw', 'roof-screed', 0.62, 'small'); // prettier-ignore
  for (const u of [3.4, 9]) {
    const Q = A.box(7, u, 37, u + 3);
    k.flat(Q, 16.9, 'roof-dark').solar(Q, 16.9, { a: A.a, pitch: 2 });
  }
  for (let i = 0; i < 6; i++) k.part('vrf', ...A.P(3, 2 + i * 1.8), 16.5, { a: A.a + 1.57 });
  k.tower(A.box(38.6, 4, 42.6, 11), 16.4, 20, 'ln-white', {
    up: true,
    blank: true,
    roof: { ...plain, parapet: 0.3, surface: 'roof-white' },
  });
  k.solid((b) => {
    A.pen(b, 21, -0.1, 15).ink(0xd9d8d0, k.H.steel);
    for (let i = 0; i < 26; i++) b.box(-19.5 + i * 1.55, 0, 0.7, 0.18, 0.16, 1.6);
  });
  // 306: pale workshop with a grid of dark roof lights
  k.take(306);
  const B = frame(-207.9, 307.1, -0.171);
  slab(B.box(0, 0, 21.6, 27), 12, 'ln-white', 'roof-membrane', 0.44);
  k.flat(B.box(0.5, 0.5, 7.4, 26.5), 11.12, 'roof-white');
  k.solid((b) => {
    // skylights of three sizes along a white upstand
    b.ink(0xefeee8, k.H.white);
    B.pen(b, 8, 13.5, 11, Math.PI / 2).box(0, 0, 0, 26, 1, 1.2);
    for (const [v, u, w, d] of [
      [1.5, 24.6, 1.8, 3],
      [4.9, 24.6, 3.3, 3],
      [1.5, 20, 1.8, 4.6],
      [4.9, 20, 3.3, 4.6],
      [10.6, 24.2, 3.2, 3],
      [10.6, 19.2, 3.2, 4.4],
      [10.6, 15.3, 3.2, 1.9],
    ])
      // prettier-ignore
      B.pen(b, v, u, 11).ink(0xefeee8, k.H.white).box(0, 0, 0, w + 0.6, 0.7, d + 0.6).ink(0x1c2528, k.H.mirror).box(0, 0.7, 0, w, 0.15, d);
  });
  k.duct([B.P(18, 3), B.P(18, 22)], 11.1, { w: 0.9 });
  // 216: car deck of three levels, half of it roofed in white
  k.take(216);
  const C = frame(-251.3, 278.6, -0.153);
  k.tower(k.b(216).foot, 0, 12.4, 'carpark', { seed: 0.52, roof: { ...plain, parapet: 1, surface: 'roof-screed' } });
  slab(C.box(11.4, 12.6, 22, 24.6), 15.4, 'ln-white', 'roof-white', 0.2, 'none', 11.6);
  k.flat(C.box(22.4, 12.4, 30, 24.4), 11.5, 'roof-membrane');
  k.solid((b) => C.pen(b, 23, 4.6, 11.4).ink(0xeeede6, k.H.white).box(0, 0, 3, 8.6, 1.3, 0.3).box(4.2, 0, 1.4, 0.3, 1.3, 3.2)); // prettier-ignore
  for (let i = 0; i < 4; i++) k.part('acu', ...C.P(18 + i * 1.5, 4), 11.5, { a: C.a });
  // 263: four storeys, white strip along the lane and a dark sheet roof behind it
  k.take(263);
  const D = frame(-246.9, 307.7, -0.149);
  slab(D.box(0, 0, 8.6, 21), 17.6, 'ln-white', 'roof-white', 0.73);
  slab(D.box(8.4, 0, 35, 21), 14.2, 'ln-flats', 'roof-screed', 0.27);
  k.solid((b) => {
    D.pen(b, 26, 10.5, 14, Math.PI / 2).ink(0x5f5a56, k.H.sheet);
    pitched(b, 20.6, 16, 2.2, { over: 0.4, gable: [0xd9d1c0, k.H.plain] });
  });
  k.tank(...D.P(12, 5), 13.4, 1.1)
    .tank(...D.P(12, 8), 13.4, 1.1)
    .dish(...D.P(12, 16), 13.4, 0.8);
  for (let i = 0; i < 6; i++) k.part(i % 2 ? 'vrf' : 'mushroom', ...D.P(4, 3 + i * 3), 16.7, { a: D.a });
  // 340 and 408: one long pale row by the road with a dark slot down the middle of its roof
  for (const [id, h, seed] of [
    [340, 14.4, 0.36],
    [408, 13, 0.58],
  ]) {
    // prettier-ignore
    const f = k.take(id).foot;
    slab(f, h, 'ln-flats', 'roof-membrane', seed);
  }
  k.solid((b) => b.at(-134.6, 300, 1.4, 13.6).ink(0x23292b, k.H.grille).box(0, 0, 0, 24, 0.8, 3).ink(0xe9e7df, k.H.white).box(0, 0, 2.2, 25, 1.1, 0.4).box(0, 0, -2.2, 25, 1.1, 0.4)); // prettier-ignore
  for (let i = 0; i < 9; i++)
    k.part(['vrf', 'tank', 'mushroom'][i % 3], -147 + (i % 3) * 5, 276 + Math.floor(i / 3) * 4.2, 12.1, { a: -0.16 });
  // 246: a print works under two wide sheets of grey steel, the north-east quarter newer and paler
  k.take(246);
  const W = frame(-273, 399, -0.165);
  k.tower(W.box(0, 0, 29.2, 26.9), 0, 12.5, 'ln-white', { seed: 0.38, tint: [0.82, 0.83, 0.82], roof: false });
  k.solid((b) => {
    W.pen(b, 14.6, 13.45, 12.4).ink(0x565b5d, k.H.sheet);
    pitched(b, 29.2, 26.9, 1.8, { over: 0.5, gable: [0xb9b6ac, k.H.plain] });
    b.ink(0xc4c3bb, k.H.steel)
      .box(0, 1.76, 0, 30, 0.14, 0.55)
      .box(0, -0.1, 13.9, 30, 0.35, 0.5)
      .box(0, -0.1, -13.9, 30, 0.35, 0.5);
    b.ink(0x9a9d9a, k.H.sheet);
    b.quad(b.P(4.8, 0.05, -13.4), b.P(4.8, 1.72, -0.9), b.P(14.8, 1.72, -0.9), b.P(14.8, 0.05, -13.4), null, [[0, 0], [0, 12.6], [10, 12.6], [10, 0]]); // prettier-ignore
    // iron stairs down the west end
    b.ink(0xcfcdc4, k.H.steel);
    for (let i = 0; i < 4; i++) b.box(-15.6 - (i % 2) * 0.9, -11.6 + i * 3.4, -1 - i * 0.2, 1.1, 0.14, 11).box(-16.6, -10.6 + i * 3.4, -1, 0.06, 0.9, 11); // prettier-ignore
    for (const z of [-6.6, 4.6]) b.box(-16.6, -12.2, z, 0.2, 13, 0.2);
  });
  for (let i = 0; i < 5; i++) k.part('turbine', ...W.P(3 + i * 5.6, 13.4), 14.1, { s: 1.4 });
  // 611: white terraces stepping back from the garden like a flight of stairs
  k.take(611);
  const G = frame(-186.9, 335.8, -0.143);
  k.style({ name: 'ln-step', from: 'condo-white', wall: 0xefeee8, floor: 3.1, ground: 3.4, bay: 3.3, rail: 'solid' });
  for (let i = 0; i < 5; i++) {
    const h = 17 - i * 2.9;
    slab(G.box(0, i * 3.1, 10, Math.min(16.2, i * 3.1 + 3.4)), h, 'ln-step', 'roof-white', 0.8);
    k.solid((b) => {
      b.ink(0xf4f3ed, k.H.white);
      for (const v of [0.2, 5, 9.8]) G.pen(b, v, i * 3.1 + 1.7, h - 0.2, Math.PI / 2).box(0, 0, 0, 3.6, 1.9, 0.35);
      G.pen(b, 5, i * 3.1 + 0.2, h + 1.5).box(0, 0, 0, 10, 0.35, 0.4);
    });
    for (const v of [2, 7.6]) k.shrub(...G.P(v, i * 3.1 + 2.2), h - 0.8, 1.1);
  }
}
function trees(k) {
  const r = k.U.rnd(9.3);
  // yards and gardens under trees, as seen from the air: centre, reach, how many, height
  for (const [x, y, d, n, h] of [
    [-225, 430, 8, 4, 8],
    [-270, 331, 11, 6, 9],
    [-84, 478, 14, 11, 9.5],
    [-78, 462, 7, 3, 7],
    [-94, 447, 8, 4, 8],
    [-40, 446, 14, 7, 6.4],
    [-82, 432, 7, 3, 7],
    [10, 510, 7, 4, 8],
    [26, 492, 4, 3, 7],
    [24, 470, 4, 3, 8],
    [-108, 471, 7, 3, 7],
    [-176, 527, 6, 3, 8],
    [-28, 372, 6, 3, 8],
    [2, 384, 6, 3, 7],
    [-14, 392, 4, 2, 6],
    [14, 352, 5, 3, 8],
    [18, 330, 4, 3, 8],
    [-116, 338, 5, 2, 6],
    [-240, 454, 5, 2, 6],
  ])
    // prettier-ignore
    for (let i = 0; i < n; i++) {
      const a = i * 2.4 + r(),
        q = d * Math.sqrt((i + 0.3) / n),
        p = [x + cos(a) * q, y + sin(a) * q];
      if (k.list.every((b) => b.h < 3 || !k.U.insideP(b.foot, ...p))) tree(k, ...p, h * r.in(0.8, 1.15));
    }
}
