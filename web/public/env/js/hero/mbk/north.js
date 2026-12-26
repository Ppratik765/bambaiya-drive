// The Kasemsan lanes between the stadium station and the canal: hotels, flats, offices, and the teak houses of Jim Thompson in their garden.
import { frame, angle, band, dist, lerp, plain, pitched, tree } from './plan.js';
import { hall } from './stadium.js';
const { cos, sin, PI } = Math;
export function* north2(k) {
  kasemsan(k);
  yield;
  place121(k);
  office90(k);
  yield;
  huaChang(k);
  yield;
  lit(k);
  house147(k);
  yield;
  rest(k);
  yield;
  teak(k);
}
// ---- Baan Kasemsan 1: 82 m of dark grid, light only behind its small windows ----
function kasemsan(k) {
  k.take(119);
  const F = frame(-176.7, 450.2, -0.136),
    { P, box } = F;
  k.style({
    name: 'bk-grid', from: 'condo-slim', bay: 2.35, floor: 3.05, corner: 0.5, crown: 2.4, wall: 0x4a4f50, trim: 0x33373a, glass: 0x1c2427, side: 0.4, sill: 0.95,
    head: 0.35, recess: 0.4, balcony: 0, rail: 'none', slab: [0.3, 0.45], fins: [2, 0.28, 0.5], panes: [2, 1], lit: 0.95, warm: 0.78, street: 'none', dirt: 0.55,
    relief: { ac: 0.75, laundry: 0.1, plants: 0.15, canopy: 0 },
  }); // prettier-ignore
  k.style({
    name: 'bk-side', from: 'condo-slim', bay: 3.6, floor: 3.05, wall: 0x8d918e, trim: 0x3f4447, glass: 0x232c30, balcony: 1.2, slab: [0.24, 1.2], rail: 'bars',
    pattern: 'alternate', lit: 0.9, warm: 0.74, street: 'none', crown: 2.4,
  }); // prettier-ignore
  k.style({
    name: 'bk-base',
    from: 'carpark',
    bay: 6,
    wall: 0xb9b6ab,
    ground: 4.4,
    street: 'mixed',
    streetBay: 5,
    louvres: [5, 0.08, 0.3],
  });
  k.tower(box(0, 0, 66, 24.7), 0, 12, 'bk-base', { seed: 0.4, roof: { program: 'garden', parapet: 1, surface: 'roof-screed', keep: [[...P(20, 13), 21]], beacons: false } }); // prettier-ignore
  k.tower(box(3, 2.4, 38, 22.4), 11, 82, 'bk-side', { up: true, seed: 0.55, styles: { 1: 'bk-grid', 3: 'bk-grid' }, roof: { ...plain, parapet: 1.2, surface: 'roof-membrane', beacons: true } }); // prettier-ignore
  k.tower(box(12, 7.4, 25, 18), 80.8, 87.4, 'plant-concrete', {
    up: true,
    roof: { ...plain, parapet: 0.5, surface: 'roof-membrane' },
  });
  k.solid((b) =>
    F.pen(b, 12, 12.7, 81, -PI / 2)
      .ink(0x2a2e30, k.H.grille)
      .box(0, 0.6, 0.02, 9.6, 4.8, 0.1),
  );
  const d = 80.8;
  k.tank(...P(15, 15), 87, 1.5, 3)
    .tank(...P(18.4, 15), 87, 1.5, 3)
    .dish(...P(22, 9.6), 87, 1.3);
  k.pipes([P(27, 5), P(35.6, 5)], d, { w: 0.8 }).duct([P(28.6, 9), P(28.6, 19)], d, { w: 0.9 }).stairHut(...P(33, 17.6), d, { a: F.a }).gondola(...P(7.6, 6), d, { color: 0x8f9698, a: F.a }); // prettier-ignore
  for (let i = 0; i < 6; i++) k.part('vrf', ...P(6 + (i % 3) * 1.4, 18 + Math.floor(i / 3) * 1.6), d, { a: F.a });
  k.sign({ text: 'BAAN KASEMSAN 1', th: 'บ้านเกษมสันต์ 1', wall: [P(0, 0), P(66, 0)], t: 0.72, h: 8.6, w: 12, high: 2.2, style: 'letters', color: 0xffe9c4, out: 0.3 }); // prettier-ignore
}
// ---- Patumwan Place: a pale square block round a light well, 44 m, speckled with condensers ----
function place121(k) {
  k.take(121);
  const F = frame(-43, 468, -0.156),
    { P, box } = F,
    T = 44;
  k.style({
    name: 'pl-wall', from: 'block-grid', bay: 3.1, floor: 3.05, corner: 5, crown: 1.8, ground: 5.4, wall: 0xe2ddd0, trim: 0xa5a39b, side: 0.62, sill: 0.95,
    recess: 0.24, slab: [0.1, 0.1], dirt: 0.65, lit: 0.9, warm: 0.62, street: 'mixed', night: 'flat', relief: { ac: 0.95, cage: 0.25, laundry: 0.2, drain: 0.8 },
  }); // prettier-ignore
  k.style({ name: 'pl-back', from: 'pl-wall', wall: 0xd6d1c4, trim: 0xd9d5c9, corner: 1.2, bay: 2.6, slab: [0.12, 0.5] });
  const well = box(13, 13, 25.4, 26.6);
  k.tower(box(0, 0, 33.6, 39), 0, T, 'pl-wall', { styles: { 0: 'pl-back', 2: 'pl-back' }, seed: 0.18, roof: { ...plain, parapet: 1.5, surface: 'roof-gravel', holes: [well] } }); // prettier-ignore
  k.wall([...well].reverse(), 6, T - 1.5, 'pl-back', { closed: true, up: true, relief: false });
  k.flat(well, 6, 'roof-screed');
  const d = T - 1.5;
  k.solid((b) => {
    // white slab edges at the corners, white kerbs on the roof
    b.ink(0xe6e3da, k.H.white);
    for (let i = 0; i < 12; i++)
      for (const u of [1.7, 37.3]) F.pen(b, -0.1, u, 8 + i * 3.05, -PI / 2).box(0, 0, 0.1, 3.5, 0.5, 0.5);
    for (const [v, u, l, t] of [[17, 5.2, 31, 0], [17, 34, 31, 0], [4.4, 19.6, 28, 1], [28.6, 19.6, 28, 1]]) F.pen(b, v, u, d, t * (PI / 2)).box(0, 0, 0, l, 1, 0.4); // prettier-ignore
    b.box(0, 0, 0, 0.1, 0.1, 0.1);
  });
  k.tower(box(22, 11.4, 27.4, 28), d, d + 3.6, 'blank-plaster', {
    up: true,
    roof: { ...plain, parapet: 0.3, surface: 'roof-white' },
  });
  k.flat(box(5, 5.8, 28, 12), d + 0.05, 'roof-sheet');
  for (const [v, u] of [[7.4, 15], [7.4, 21]]) k.coolingTower(...P(v, u), d + 0.6, 1.5, { h: 3.2 }); // prettier-ignore
  k.tank(...P(8, 27), d, 1.3)
    .tank(...P(11, 30), d, 1.3)
    .stairHut(...P(9, 36), d, { a: F.a })
    .dish(...P(30.4, 8), d, 1.1)
    .dish(...P(30.4, 31), d, 0.9);
  for (let i = 0; i < 12; i++)
    k.part(i % 4 ? 'vrf' : 'turbine', ...P(14 + (i % 6) * 1.5, 30.4 + Math.floor(i / 6) * 1.7), d, { a: F.a });
  k.pipes([P(2.2, 4), P(2.2, 35)], d, { w: 0.8 }).part('washing', ...P(24, 36.4), d, { a: F.a });
  k.sign({
    text: 'PATUMWAN PLACE',
    th: 'ปทุมวันเพลส',
    wall: [P(0, 0), P(33.6, 0)],
    t: 0.62,
    h: 34,
    w: 13,
    high: 2.4,
    style: 'letters',
    color: 0x5a2c22,
    out: 0.3,
  });
}
// ---- the office on Phaya Thai Road with a white blind flank, 53 m, and its long six-storey hall behind ----
function office90(k) {
  k.take(90);
  const F = frame(-58.21, 395.43, -0.169),
    { P, box } = F;
  k.style({
    name: 'am-hall', from: 'office-bands', bay: 2.6, floor: 3.6, ground: 4.6, wall: 0xdfddd4, glass: 0x27333a, trim: 0xb7bab6, sill: 1.5, head: 0.4, street: 'park',
    slab: [0.3, 0.55], lit: 0.7,
  }); // prettier-ignore
  k.style({
    name: 'am-front', from: 'office-dark', bay: 1.5, floor: 3.7, ground: 6, glass: 0x20292d, wall: 0x2b3438, trim: 0xb9bcb8, fins: [2, 0.16, 0.45], slab: [0.4, 0.25],
    lit: 0.6, warm: 0.3, crown: 1.8, street: 'lobby',
  }); // prettier-ignore
  k.style({ name: 'am-flank', from: 'blank-plaster', wall: 0xecebe5, joint: [3.6, 3.7], gap: 0.03, dirt: 0.45 });
  k.tower(box(0, 0, 32.4, 36.6), 0, 24, 'am-hall', { seed: 0.25, roof: { ...plain, parapet: 1, surface: 'roof-membrane' } });
  k.tower(box(32, 0, 43.6, 34.8), 0, 20.4, 'am-hall', { seed: 0.25, roof: { ...plain, parapet: 0.9, surface: 'roof-screed' } });
  k.tower(box(43.2, 24.6, 53, 33), 0, 12, 'am-hall', { seed: 0.3, roof: { program: 'small', parapet: 0.8 } });
  k.tower(box(43.2, 0.6, 63.6, 25), 0, 53, 'am-front', { seed: 0.6, styles: { 3: 'am-flank' }, roof: { ...plain, parapet: 1.4, surface: 'roof-screed', beacons: true } }); // prettier-ignore
  k.solid((b) => {
    // two tall slits in the flank and a comb of white teeth under the southern eave
    F.pen(b, 43.2, 12.6, 0, -PI / 2)
      .ink(0x20282c, k.H.mirror)
      .box(-3, 24, 0.02, 1.1, 26, 0.12)
      .box(5.6, 24, 0.02, 1.1, 26, 0.12);
    b.ink(0xefeee8, k.H.white);
    for (let i = 0; i < 14; i++) F.pen(b, 44.4 + i * 1.42, 0.4, 50.2).box(0, 0, 0.3, 0.7, 2.6, 0.8);
    // ribs on the hall roof
    for (const v of [11, 20, 28]) F.pen(b, v, 18.3, 23.4, PI / 2).box(0, 0, 0, 35, 0.35, 0.5);
  });
  const d = 51.6;
  k.tower(box(43.6, 9, 50.4, 18.6), d, 56.6, 'am-flank', {
    up: true,
    blank: true,
    roof: { ...plain, parapet: 0.5, surface: 'roof-dark' },
  });
  for (let i = 0; i < 4; i++) k.pipes([P(51.6, 3.4 + i * 5), P(62.6, 3.4 + i * 5)], d, { w: 1.1 }).duct([P(51.6, 5.6 + i * 5), P(62.4, 5.6 + i * 5)], d, { w: 0.9 }); // prettier-ignore
  for (let i = 0; i < 6; i++) k.part('vrf', ...P(52 + i * 1.6, 23), d, { a: F.a });
  k.mast(...P(47, 14), 56.2, 12).dish(...P(47, 11), 56.2, 1.4);
  for (let i = 0; i < 5; i++) k.coolingCell(...P(37.6, 4 + i * 3.8), 19.8, 3.2, { a: F.a, h: 3.4 });
  for (let i = 0; i < 9; i++) k.part('vrf', ...P(35 + (i % 3) * 1.7, 25 + Math.floor(i / 3) * 2), 19.5, { a: F.a });
  k.plantRoom(...P(38, 31.8), 19.5, { L: 8, W: 3.6, H: 3, a: F.a });
}
// ---- Hua Chang Heritage Hotel: white, corniced, bent round a forecourt with an old tree ----
function huaChang(k) {
  const b = k.take(154);
  k.style({
    name: 'hc-white', from: 'hotel-grid', bay: 3.3, floor: 3.6, corner: 1, crown: 2.2, ground: 4.6, wall: 0xf0ede2, trim: 0xd9d4c4, mat: 'plaster', joint: [0, 0],
    side: 0.95, sill: 0.35, head: 0.6, recess: 0.3, panes: [2, 3], frame: 0.09, glass: 0x2f3b3c, slab: [0.24, 0.42], fins: [1, 0.5, 0.16], round: 0.3, warm: 0.96,
    lit: 1.15, street: 'arcade', streetBay: 3.3, dirt: 0.3, relief: { shade: 0, plants: 0.6, lamps: 0.5, canopy: 3 },
  }); // prettier-ignore
  const T = 20.4;
  k.tower(b.foot, 0, T, 'hc-white', { seed: 0.4, smooth: 34, roof: { ...plain, parapet: 1.1, surface: 'roof-white' } });
  const f = k.U.ccw(b.foot),
    F = frame(-12.91, 442.84, -0.152),
    { P, box } = F;
  k.solid((q) => {
    // cornice, string course and urns along the parapet
    f.forEach((p, i) => {
      const r = f[(i + 1) % f.length];
      q.ink(0xf6f3e9, k.H.white);
      band(q, p, r, T - 1.7, 0.35, 0.9, 0.2);
      band(q, p, r, T - 1.35, 0.25, 1.3, 0.3);
      band(q, p, r, 4.5, 0.4, 0.7, 0.2);
      const n = Math.max(1, Math.round(dist(p, r) / 3.3));
      for (let j = 0; j <= n; j++) {
        const [x, y] = lerp(p, r, j / n);
        q.at(x, y, angle(p, r), T).box(0, 0, -0.2, 0.5, 0.5, 0.5).loft([[0.12, 0.5], [0.3, 0.8], [0.24, 1.1], [0.01, 1.3]], 6, 0, 0, -0.2); // prettier-ignore
      }
    });
  });
  // corner pavilion towards the bridge with a low domed lantern, white boxes over the stairs
  k.tower(box(1, 48, 14, 58), T - 1.2, T + 3.4, 'hc-white', {
    up: true,
    roof: { ...plain, parapet: 0.8, surface: 'roof-white' },
  });
  k.tower(box(3, 3, 12, 11), T - 1.2, T + 3, 'hc-white', { up: true, roof: { ...plain, parapet: 0.8, surface: 'roof-white' } });
  k.solid((q) => {
    F.pen(q, 7.5, 53, T + 2.8).ink(0xf2efe4, k.H.white).loft([[3, 0], [3, 2.4], [3.3, 2.5], [3.3, 2.8]], 16); // prettier-ignore
    q.ink(0x6d7f78, k.H.metal).loft([[3.1, 2.8], [2.8, 3.9], [1.9, 4.9], [0.6, 5.5], [0.12, 5.6], [0.1, 7.4]], 16); // prettier-ignore
  });
  k.poolDeck(...P(23, 7), T - 1.1, { L: 15, W: 8, a: F.a, seed: 0.7 });
  for (let i = 0; i < 6; i++) k.part('vrf', ...P(4 + (i % 2) * 1.5, 18 + i * 1.6), T - 1.1, { a: F.a });
  for (let i = 0; i < 5; i++) k.shrub(...P(12.6, 16 + i * 5), T - 1.1, 1.5);
  // forecourt: paving, a big tree, a fountain, white walls and lanterns
  k.flat([[4.6, 457.4], [21, 455], [23, 483], [8.6, 485]], 0.2, 'paving'); // prettier-ignore
  tree(k, 15.4, 474, 12);
  tree(k, 16.4, 463, 10);
  k.palm(20.4, 480, 0, 8).palm(20, 458.6, 0, 8);
  k.solid((q) => {
    q.at(11.4, 468.6, 0, 0.1).ink(0xe9e5d8, k.H.stone).loft([[2.4, 0], [2.5, 0.6], [2.2, 0.6], [2.2, 0.35], [0.4, 0.35], [0.3, 1.4], [1, 1.6], [0.01, 1.7]], 18); // prettier-ignore
    q.ink(0xf2efe4, k.H.white);
    for (const [x, y, l] of [[21.2, 459, 6.6], [22.8, 480, 7]]) q.at(x, y, 1.42, 0).box(0, 0, 0, l, 1.5, 0.35); // prettier-ignore
  });
  for (const [x, y] of [[9.6, 461], [9.8, 470], [10.6, 479], [21.6, 462.6], [22.6, 476]]) k.lamp(x, y, 3, { color: 0xffc27a, size: 0.3, power: 2 }); // prettier-ignore
  k.glow(14, 470, 14, 0xffc88a, 1.6, 0.27);
  k.sign({ text: 'HUA CHANG HERITAGE', th: 'หัวช้าง เฮอริเทจ', wall: [[17.98, 438.1], [20.57, 454.76]], h: 15.2, w: 12, high: 2.4, style: 'letters', color: 0x6b4a2a, out: 0.6 }); // prettier-ignore
  k.sign({
    text: 'HUA CHANG HERITAGE HOTEL',
    wall: [
      [19.75, 491.45],
      [16.1, 501.16],
    ],
    h: 15.4,
    w: 8.4,
    high: 1.6,
    style: 'letters',
    color: 0xffe2b0,
    out: 0.6,
  });
}
// ---- Lit Bangkok: grey volumes behind a free-standing screen of folded white frames ----
function lit(k) {
  const b = k.take(158),
    F = frame(-175.51, 377.53, -0.178),
    { P, box } = F,
    T = 22.6;
  k.style({
    name: 'lt-wall', from: 'hotel-glass', bay: 3.9, floor: 3.4, ground: 4.8, wall: 0x54595a, glass: 0x222b2f, trim: 0xc9cac5, side: 0.3, sill: 0.4, fins: [1, 0.14, 0.4],
    warm: 0.92, lit: 1, street: 'lobby', streetBay: 4.4, slab: [0.3, 0.3],
  }); // prettier-ignore
  k.tower(b.foot, 0, T, 'lt-wall', { seed: 0.24, roof: { ...plain, parapet: 1, surface: 'roof-screed' } });
  const d = T - 1;
  // the screen: white bars that lean against each other, a pace in front of the west and south walls, lit from behind
  k.solid((q) => {
    q.ink(0xecebe4, k.H.white);
    for (const [p, r] of [
      [P(-1.4, 30), P(-1.4, 1)],
      [P(1, -1.6), P(20, -1.6)],
    ]) {
      // prettier-ignore
      const l = dist(p, r),
        n = Math.round(l / 2.4),
        a = angle(p, r);
      for (let i = 0; i < n; i++)
        for (let j = 0; j < 5; j++) {
          const [x, y] = lerp(p, r, (i + 0.5) / n),
            s = (i + j) % 2 ? 1 : -1;
          q.at(x, y, a, 5 + j * 3.5);
          q.rod([-0.9 * s, 0, 0], [0.9 * s, 3.5, 0.5], 0.13, 0.13, 4);
        }
      const m = lerp(p, r, 0.5);
      for (let j = 0; j < 6; j++) q.at(m[0], m[1], a, 4.9 + j * 3.5).box(0, 0, 0, l, 0.18, 0.5);
    }
  });
  for (let i = 0; i < 5; i++) k.glow(...P(-2.6, 3 + i * 6), 5, 0xffc890, 1.4, 0.26);
  // white kerbs, dark skylights and a slanting glass roof over the stairs
  k.solid((q) => {
    q.ink(0xefeee7, k.H.white);
    for (const [v, u, l, t] of [[7, 14, 30, 1], [23, 13, 22, 1], [28, 24.6, 24, 0], [40, 16.4, 28, 0]]) F.pen(q, v, u, d, t * (PI / 2)).box(0, 0, 0, l, 1.5, 0.45); // prettier-ignore
    for (const [v, u, l, w] of [[14.4, 16, 6.6, 8], [31, 20.4, 5.4, 4.6], [41, 21, 6, 6], [48.6, 20.4, 4.8, 6]]) F.pen(q, v, u, d).ink(0xe2e1da, k.H.white).box(0, 0, 0, l + 0.8, 0.9, w + 0.8).ink(0x1d2629, k.H.mirror).box(0, 0.9, 0, l, 0.25, w, 0.96); // prettier-ignore
  });
  for (let i = 0; i < 14; i++) k.part('vrf', ...P(26 + (i % 7) * 1.6, 10.6 + Math.floor(i / 7) * 1.8), d, { a: F.a });
  k.poolDeck(...P(15, 6), d, { L: 13, W: 7.4, a: F.a, seed: 0.2 }).stairHut(...P(12.6, 25.6), d, { a: F.a }).tank(...P(45, 14), d, 1.2).pipes([P(25, 7.4), P(38, 7.4)], d, { w: 0.8 }); // prettier-ignore
  k.sign({ text: 'LIT', wall: [P(-2.2, 24), P(-2.2, 8)], h: 14, w: 5.4, high: 3, style: 'letters', color: 0xfff2dc, out: 0.4 });
  k.sign({
    text: 'HOTEL LIT BANGKOK',
    wall: [b.foot[0], b.foot[1]],
    h: 5,
    w: 11,
    high: 1.2,
    style: 'letters',
    color: 0xffe4b8,
    out: 0.4,
  });
}
// ---- Patumwan House: long white building with piers to the lane, a car deck behind ----
function house147(k) {
  k.take(147);
  const F = frame(-169.02, 483.42, -0.146),
    { P, box } = F;
  k.style({
    name: 'ph-piers', from: 'block-sun', bay: 3.5, floor: 3.15, corner: 0.6, crown: 1.5, ground: 4, wall: 0xe9e6db, trim: 0xf0ede3, fins: [1, 0.7, 1], slab: [0.16, 0.7],
    side: 0.55, lit: 0.95, warm: 0.68, night: 'flat', dirt: 0.55, street: 'mixed', relief: { ac: 0.7, plants: 0.3, cage: 0 },
  }); // prettier-ignore
  k.style({ name: 'ph-side', from: 'block-balcony', wall: 0xdedacd, bay: 3.4, floor: 3.15, lit: 0.8 });
  k.tower(box(0, 0, 17.4, 35.4), 0, 26.4, 'ph-side', {
    styles: { 3: 'ph-piers' },
    seed: 0.42,
    roof: { ...plain, parapet: 0.9, surface: 'roof-white' },
  });
  k.tower(box(17.2, 0, 26.6, 33), 0, 25, 'ph-side', { seed: 0.42, roof: { ...plain, parapet: 0.8, surface: 'roof-screed' } });
  k.tower(box(26.2, 0, 37, 35.4), 0, 19.6, 'carpark', { seed: 0.42, roof: { ...plain, parapet: 1, surface: 'roof-dark' } });
  k.flat(box(7, 1, 17, 6), 25.6, 'roof-dark');
  k.tower(box(18, -0.2, 23.4, 5), 24, 28, 'ph-side', { up: true, roof: { ...plain, parapet: 0.4, surface: 'roof-white' } });
  k.tower(box(27, 28, 34, 35), 18.4, 23, 'ph-side', { up: true, roof: { ...plain, parapet: 0.4, surface: 'roof-screed' } });
  k.duct([P(20.6, 8), P(20.6, 30)], 24.2, { w: 1 }).pipes([P(23.6, 7), P(23.6, 31)], 24.2, { w: 0.8 });
  for (let i = 0; i < 8; i++) k.part('mushroom', ...P(4 + (i % 2) * 7, 9 + i * 3.2), 25.6, { s: 1.4 });
  k.tank(...P(30, 24), 18.6, 1.3)
    .tank(...P(33, 24), 18.6, 1.3)
    .dish(...P(31, 31), 22.6, 1.2);
  k.sign({
    text: 'PATUMWAN HOUSE',
    th: 'ปทุมวัน เฮาส์',
    wall: [P(0, 0), P(17.4, 0)],
    h: 21,
    w: 11,
    high: 2,
    style: 'letters',
    color: 0x2d4f45,
    out: 0.4,
  });
}
// ---- the other large blocks of the lanes ----
function rest(k) {
  // 229: four-storey institute with a white gable to the lane, brown roofs and a field of panels
  const b = k.take(229),
    F = frame(-223.65, 466.12, -0.198),
    { P, box } = F;
  k.style({
    name: 'wt-wall',
    from: 'block-sun',
    bay: 3.8,
    floor: 3.7,
    ground: 4.4,
    wall: 0xe4dfd2,
    trim: 0xded8ca,
    lit: 0.55,
    night: 'office',
    slab: [0.18, 1.3],
  });
  k.style({ name: 'wt-gable', from: 'blank-plaster', wall: 0xf0eee6, joint: [4, 3.7], gap: 0.03, dirt: 0.5 });
  k.tower(b.foot, 0, 18.4, 'wt-wall', {
    styles: { 3: 'wt-gable' },
    seed: 0.3,
    roof: { ...plain, parapet: 0.8, surface: 'roof-screed' },
  });
  for (const [v0, v1] of [
    [2, 13],
    [13.4, 25],
    [27.6, 39],
  ]) {
    // prettier-ignore
    const l = v1 - v0;
    k.solid((q) => {
      F.pen(q, (v0 + v1) / 2, 11.4, 18.6, PI / 2).ink(0x54463f, k.H.sheet);
      pitched(q, 19, l, 2.4, { over: 0.5, gable: [0xe9e6dc, k.H.white] });
      q.ink(0xd9d6cb, k.H.steel).box(0, 2.34, 0, 19.6, 0.16, 0.6);
    });
  }
  k.solar(box(17, 3, 25.4, 20), 20, { a: F.a, pitch: 2.2 });
  k.solid((q) => F.pen(q, 0.4, 11.3, 18, -PI / 2).ink(0xf2f0e8, k.H.white).loft([[11.6, 0], [0.01, 5.4]], [[1, 0.02], [1, -0.02], [-1, -0.02], [-1, 0.02]])); // prettier-ignore
  // 320: slim grey hotel slab with a white stair box
  const h = k.take(320);
  k.style({ name: 'kx-hotel', from: 'hotel-grid', bay: 3.4, floor: 3.15, wall: 0xc9c4b8, ground: 4, side: 0.6, mat: 'plaster', joint: [0, 0], trim: 0x5d4a3a, slab: [0.14, 0.3], street: 'lobby' }); // prettier-ignore
  k.tower(h.foot, 0, 21, 'kx-hotel', {
    seed: 0.7,
    roof: { program: 'condo', parapet: 1, surface: 'roof-screed', seed: 0.6, keep: [[-185.6, 392, 7]] },
  });
  k.tower(k.U.rect(-185.4, 394, 4.6, 14, -0.16), 20, 24, 'blank-plaster', {
    up: true,
    roof: { ...plain, parapet: 0.3, surface: 'roof-white' },
  });
  k.sign({ text: 'KASEMSAN INN', th: 'เกษมสันต์ อินน์', wall: [[-201.61, 374.27], [-187.34, 371.97]], h: 16.4, w: 8, high: 1.7, style: 'neon', color: 0xffc06a, out: 0.3 }); // prettier-ignore
  // a white-roofed block of serviced flats that stands in the photo but not in the outlines, its west wall behind slanting louvres
  const G = frame(-229, 384.4, -0.17),
    Q = G.box(0, 0, 32, 28.6);
  k.style({
    name: 'kx-flats',
    from: 'condo-white',
    bay: 3.4,
    floor: 3.05,
    wall: 0xdddacf,
    ground: 4,
    lit: 0.95,
    street: 'mixed',
  });
  k.style({
    name: 'kx-louvre',
    from: 'block-screen',
    bay: 4,
    floor: 3.05,
    wall: 0xb9b8b0,
    trim: 0x9a9d98,
    louvres: [5, 0.12, 0.7],
    ground: 4,
  });
  k.tower(Q, 0, 20.4, 'kx-flats', {
    styles: { 3: 'kx-louvre' },
    seed: 0.2,
    roof: { ...plain, parapet: 0.9, surface: 'roof-white' },
  });
  for (let i = 0; i < 26; i++) k.part(['mushroom', 'vrf', 'turbine', 'mushroom', 'hatch'][i % 5], ...G.P(3 + ((i * 11) % 27), 2.4 + ((i * 7) % 24)), 19.5, { s: 1.2, a: G.a }); // prettier-ignore
  k.tower(G.box(25, 2, 31, 8), 19.4, 22.6, 'blank-plaster', {
    up: true,
    roof: { ...plain, parapet: 0.3, surface: 'roof-white' },
  });
  k.tower(G.box(24, 20, 31, 27), 19.4, 22.8, 'blank-plaster', {
    up: true,
    roof: { ...plain, parapet: 0.3, surface: 'roof-white' },
  });
  k.tank(...G.P(20, 24), 19.5, 1.2)
    .tank(...G.P(17, 24), 19.5, 1.2)
    .pipes([G.P(4, 13), G.P(24, 13)], 19.5, { w: 0.7 });
  // 281: the art centre of Jim Thompson: brick and pale concrete, terraces, a white skylight
  const j = k.take(281);
  k.style({
    name: 'jt-art', from: 'office-stone', bay: 4.2, floor: 4.4, ground: 5, wall: 0xcdbfa9, mat: 'brick', glass: 0x2c3638, side: 0.5, sill: 0.4, recess: 0.9, trim: 0x4d4238,
    louvres: [6, 0.08, 0.25], night: 'all', room: 'lobby', warm: 0.85, lit: 0.7, slab: [0.4, 0.3], street: 'lobby', dirt: 0.35, relief: { plants: 0.5 },
  }); // prettier-ignore
  k.tower(j.foot, 0, 17.4, 'jt-art', { seed: 0.3, roof: { ...plain, parapet: 1.1, surface: 'roof-screed' } });
  const J = frame(-267.69, 453.89, -0.167);
  k.tower(J.box(5, 5, 17, 14.6), 16, 20.4, 'jt-art', { up: true, roof: { ...plain, parapet: 0.3, surface: 'roof-white' } });
  // the gallery's white roof: two flat sheets with a seam between them, a gutter towards the west
  k.solid((b) => J.pen(b, 11, 9.8, 20.1).ink(0xb9b8b0, k.H.steel).box(0, 0, 0, 0.16, 0.16, 9).box(0, 0, 0, 11.4, 0.14, 0.12)); // prettier-ignore
  k.stairHut(...J.P(22, 11), 16.3, { a: J.a, L: 5 }).duct([J.P(20, 6), J.P(29, 6)], 16.3, { w: 0.9 });
  for (let i = 0; i < 7; i++) k.shrub(...J.P(20 + i * 1.5, 18 + (i % 2)), 16.3, 1.5);
  for (let i = 0; i < 4; i++) k.part('parasol', ...J.P(22 + i * 2.6, 20.4), 16.3, { color: 0xe6dcc6 });
  k.sign({
    text: 'JIM THOMPSON ART CENTER',
    wall: [J.P(0, 0), J.P(31, 0)],
    h: 5.2,
    w: 13,
    high: 1,
    style: 'letters',
    color: 0xfff0d8,
    out: 0.3,
  });
  hall(k, 462, { h: 6, rise: 2.2, color: 0x4b423e, style: 'sh-paint', hip: 0.5, over: 1.1 });
  hall(k, 540, { h: 6.4, rise: 2.4, color: 0x54463f, style: 'house', hip: 0.3 });
}
// ---- Jim Thompson House: six old teak houses, raised on posts, dark red, under steep tiled roofs in a jungle of a garden ----
const RED = 0x42241d,
  TILE = 0x41332d;
// one house: L long (ridge), W deep, on posts, walls that lean inwards, a steep roof with a lower skirt and pointed barge boards
function teakHouse(k, x, y, a, { L = 14, W = 7, post = 2.5, wall = 3.2, rise = 4.4, skirt = 1.5, veranda = 0 }) {
  k.solid((b) => {
    b.at(x, y, a, 0);
    b.ink(0xd8d0bf, k.H.plain);
    for (let i = 0; i <= Math.round(L / 3); i++) for (const z of [-1, 0, 1]) b.box(-L / 2 + 0.3 + (i * (L - 0.6)) / Math.round(L / 3), 0, z * (W / 2 - 0.3), 0.36, post, 0.36); // prettier-ignore
    b.ink(0x3c1a14, k.H.deck).box(0, post - 0.28, veranda / 2, L + 0.6, 0.3, W + veranda + 0.6);
    // walls taper towards the top; panels and shuttered windows with light behind
    b.ink(RED, k.H.limelit).box(0, post, 0, L, wall, W, 0.965); // lamps in the garden climb the walls after dark
    const n = Math.max(2, Math.round(L / 2.4));
    for (const s of [-1, 1]) {
      for (let i = 0; i < n; i++) {
        const q = -L / 2 + ((i + 0.5) * L) / n,
          z = s * (W / 2 - 0.02);
        b.ink(0x59291f, k.H.limelit).box(q, post + 0.55, z, 1.24, 1.95, 0.12);
        b.ink(i % 3 === 1 ? 0x2a1814 : 0xffb868, i % 3 === 1 ? k.H.plain : k.H.lamp).box(
          q,
          post + 0.72,
          z + s * 0.03,
          0.86,
          1.5,
          0.12,
        );
        b.ink(0x3a140e, k.H.plain).box(q, post + 0.72, z + s * 0.05, 0.07, 1.5, 0.12);
      }
      b.ink(0x40160f, k.H.plain)
        .box(0, post + 2.72, s * (W / 2 - 0.06), L, 0.14, 0.16)
        .box(0, post + 0.1, s * (W / 2 + 0.02), L + 0.1, 0.3, 0.14);
    }
    // roof: steep upper part, then the flatter skirt that keeps the rain off the walls
    const e = post + wall,
      w1 = W / 2 + 0.15,
      w2 = w1 + skirt,
      l1 = L / 2 + 0.9,
      sag = 0.42;
    for (const s of [1, -1]) {
      const v = (q, h, z) => b.P(q * s, h, z * s),
        S = [[w2, e - 0.75], [w1, e + 0.1], [w1 * 0.48, e + rise * sag], [0, e + rise]]; // prettier-ignore
      for (let i = 0; i < 3; i++) {
        const [z0, h0] = S[i],
          [z1, h1] = S[i + 1],
          d = Math.hypot(z1 - z0, h1 - h0),
          l = i ? l1 : l1 + 0.5;
        b.ink(TILE, k.H.tile).quad(v(-l, h0, z0), v(l, h0, z0), v(l1, h1, z1), v(-l1, h1, z1), null, [[0, 0], [2 * l, 0], [2 * l, d], [0, d]]); // prettier-ignore
        // barge boards, red, following the curve
        for (const q of [-1, 1])
          if (i) b.ink(0x47271f, k.H.plain).rod([q * l1, h0 + 0.05, z0 * s], [q * l1, h1 + 0.05, z1 * s], 0.13, 0.11, 4);
      }
      b.ink(0x47271f, k.H.plain).rod([s * l1, e + rise - 0.1, 0], [s * (l1 + 0.18), e + rise + 0.95, 0], 0.12, 0.03, 4);
      for (const q of [-1, 1]) b.rod([q * l1, e + 0.1, w1 * s], [q * (l1 + 0.12), e + 0.5, (w1 + 0.62) * s], 0.13, 0.03, 4);
      // panelled gable
      b.ink(0x3a211b, k.H.limelit).tri(b.P(s * (l1 - 0.55), e, w1 * 0.95 * s), b.P(s * (l1 - 0.55), e, -w1 * 0.95 * s), b.P(s * (l1 - 0.55), e + rise, 0)); // prettier-ignore
    }
    b.ink(0x33221c, k.H.tile).box(0, e + rise - 0.06, 0, 2 * l1, 0.18, 0.34);
    if (veranda) {
      b.ink(RED, k.H.plain);
      for (let i = 0; i <= 6; i++) b.box(-L / 2 + (i * L) / 6, post, W / 2 + veranda, 0.14, 1, 0.14);
      b.box(0, post + 0.95, W / 2 + veranda, L, 0.1, 0.12).box(0, post + 0.5, W / 2 + veranda, L, 0.06, 0.08);
      for (let i = 0; i < 7; i++) b.box(L / 2 + 0.4 + i * 0.32, post - 0.36 * (i + 1), W / 2 + veranda * 0.4, 0.34, 0.12, 1.8);
    }
  });
  k.glow(x, y, Math.max(L, W) * 0.85, 0xffb060, 1.5, 0.3);
  // lamps under the eaves
  const n = Math.round(L / 3.4),
    c = cos(a),
    s = sin(a);
  for (let i = 0; i < n; i++)
    for (const z of [-1, 1]) {
      const p = -L / 2 + ((i + 0.5) * L) / n,
        q = z * (W / 2 + 0.5);
      k.lamp(x + p * c - q * s, y + p * s + q * c, post + wall - 0.7, { color: 0xffb060, size: 0.2, power: 1.7 });
    }
}
function teak(k) {
  for (const id of [422, 379, 967, 699, 856, 1388, 1101, 958, 1182]) k.take(id);
  const a = -0.19;
  // main house by the canal: two parallel roofs and a cross wing, white service range at its west end
  teakHouse(k, -238.6, 528.4, a, { L: 17, W: 6.6, rise: 4.6 });
  teakHouse(k, -239.8, 521.2, a, { L: 17.4, W: 6.4, rise: 4.4, veranda: 2.4 });
  teakHouse(k, -226.6, 522.6, a + PI / 2, { L: 11, W: 5.2, rise: 3.8 });
  // the long house to the south, the gallery and the smaller ones among the trees
  teakHouse(k, -243.6, 502.4, a, { L: 25, W: 8.4, rise: 5, veranda: 2 });
  teakHouse(k, -198.6, 520.6, a, { L: 12, W: 7.4, rise: 4.2 });
  teakHouse(k, -212, 520.4, a + PI / 2, { L: 8, W: 5, rise: 3.4, post: 1.4 });
  teakHouse(k, -212.8, 509, a, { L: 9.4, W: 6, rise: 3.8 });
  teakHouse(k, -208.6, 499.4, a, { L: 17, W: 5.6, rise: 3.6, post: 1.2 });
  teakHouse(k, -180.2, 508.6, a + PI / 2, { L: 8.6, W: 6.6, rise: 3.8 });
  k.style({ name: 'jt-white', from: 'house', wall: 0xeeebe0, trim: 0x5e2018, dirt: 0.5 });
  k.tower([[-256, 534.6], [-258.4, 522.4], [-251, 521], [-248.6, 533.2]], 0, 6.6, 'jt-white', { roof: { program: 'small', parapet: 0.6, surface: 'roof-white', seed: 0.3 } }); // prettier-ignore
  k.tower([[-197.4, 496.6], [-198.4, 491.4], [-187.8, 489.4], [-186.8, 494.6]], 0, 7, 'jt-white', { roof: { program: 'small', parapet: 0.6, surface: 'roof-sheet', seed: 0.6 } }); // prettier-ignore
  // garden: brick paths, a pond, water jars, spirit house, a landing on the canal
  k.flat([[-262, 536], [-264, 491], [-200, 480.4], [-186, 486], [-181, 520], [-190, 531]], 0.2, 'lawn', { tint: [0.42, 0.42, 0.4] }); // prettier-ignore
  k.style({ name: 'jt-path', from: 'paving', wall: 0x8c5a42, mat: 'screed', joint: [0.5, 0.25], dirt: 0.6 });
  for (const L of [
    [
      [-221, 488],
      [-221, 516],
      [-228, 514],
    ],
    [
      [-256, 513.4],
      [-236, 510],
      [-221, 506],
    ],
    [
      [-221, 512],
      [-206, 512],
      [-190, 506],
      [-188, 498],
    ],
  ])
    // prettier-ignore
    for (let i = 1; i < L.length; i++) {
      const [p, q] = [L[i - 1], L[i]],
        t = angle(p, q);
      k.flat(k.U.rect((p[0] + q[0]) / 2, (p[1] + q[1]) / 2, dist(p, q) + 1.6, 1.9, t), 0.24 + i * 0.005, 'jt-path', { a: t });
    }
  const pond = k.U.circle(-229.4, 511.4, 3.2, 14).map(([x, y], i) => [x + sin(i * 2.1) * 0.6, y * 1 + cos(i * 1.7) * 0.5]);
  k.flat(pond, 0.27, 'pool', { tint: [0.35, 0.42, 0.3] });
  k.solid((b) => {
    for (let i = 0; i < 14; i++) b.at(-229.4 + cos(i * 0.45) * 3.6, 511.4 + sin(i * 0.45) * 3.5, i, 0).ink(0x8b8578, k.H.stone).box(0, 0, 0, 1.1, 0.4 + (i % 3) * 0.15, 0.7); // prettier-ignore
    for (const [x, y] of [[-222.8, 503], [-219, 503.4], [-233, 515.6], [-246, 515], [-204.6, 512.6], [-194, 509.4]]) b.at(x, y, 0, 0.1).ink(0x5a2f1c, k.H.mirror).loft([[0.3, 0], [0.62, 0.45], [0.6, 0.8], [0.36, 1.05], [0.44, 1.12]], 10); // prettier-ignore
    b.at(-217.6, 494, 0.2, 0).ink(0xf0ede2, k.H.white).loft([[0.6, 0], [0.3, 0.3], [0.24, 1.3], [0.6, 1.5]], 10).ink(0x7a2c20, k.H.plain).box(0, 1.5, 0, 0.8, 0.7, 0.8).ink(0xc8952e, k.H.gold).loft([[0.75, 2.2], [0.3, 2.7], [0.05, 3.5]], 4); // prettier-ignore
    b.at(-232, 536.8, a, 0).ink(0x5a3a28, k.H.deck).box(0, 0, 0, 7, 0.5, 2.6);
    for (const x of [-3.2, 0, 3.2]) b.box(x, 0, -1.1, 0.16, 1.4, 0.16);
  });
  const r = k.U.rnd(4.4);
  for (const [x, y, s] of [[-260, 514, 11], [-252, 512, 8], [-233, 513, 9], [-224, 531, 9], [-229, 534.6, 8], [-242, 536, 7], [-219, 526, 8], [-222, 508, 10], [-225, 497, 11], [-256, 494, 9], [-230, 491, 9], [-244, 491.6, 8], [-203, 509, 10], [-196, 504, 9], [-189, 513, 11], [-184, 522, 10], [-191, 498, 8], [-216, 531, 7], [-205, 530, 7], [-263, 528, 12], [-262, 502, 10], [-181, 499, 8]]) tree(k, x, y, s * r.in(0.9, 1.15)); // prettier-ignore
  for (const [x, y] of [[-248, 515], [-227, 516], [-219, 501], [-206, 505], [-193, 526], [-258, 519], [-233, 494], [-201, 493]]) k.palm(x, y, 0, r.in(6, 11)); // prettier-ignore
  for (let i = 0; i < 90; i++) {
    const x = -262 + r() * 80,
      y = 490 + r() * 44;
    if ([[-239, 525, 11], [-243.6, 502, 11], [-198.6, 520, 7], [-208, 500, 7], [-212, 512, 5]].every(([p, q, d]) => Math.hypot(x - p, y - q) > d)) k.shrub(x, y, 0.1, r.in(0.8, 2)); // prettier-ignore
  }
  for (const [x, y] of [[-221, 490], [-221, 499], [-221, 508], [-229, 514.6], [-240, 511.6], [-250, 512.6], [-208, 512.4], [-196, 508]]) k.lamp(x, y, 1.1, { color: 0xffb060, size: 0.24, power: 1.8 }).glow(x, y, 5, 0xffa850, 1.3, 0.24); // prettier-ignore
  k.sign({ text: 'JIM THOMPSON HOUSE', th: 'พิพิธภัณฑ์บ้านจิม ทอมป์สัน', wall: [[-223.4, 488.6], [-216.6, 487.4]], h: 1.4, w: 6, high: 1.5, style: 'painted', bg: 0x4a1a12, color: 0xf0dcb0, out: 0.1 }); // prettier-ignore
  k.solid((b) => b.at(-228, 489.2, -0.19, 0).ink(0xe3dccb, k.H.white).box(-3, 0, 0, 14, 2.2, 0.3).box(18, 0, 0, 14, 2.2, 0.3).ink(RED, k.H.tile).box(-3, 2.2, 0, 14.4, 0.25, 0.7).box(18, 2.2, 0, 14.4, 0.25, 0.7)); // prettier-ignore
}
