// MBK Center with its office tower and the Pathumwan Princess Hotel on the south end: 330 m of building along Phaya Thai Road.
// v runs across the building from the lane in the west to the road in the east, u along it from the hotel to the junction. All
// measures were read off the two slanted photos.
import { frame, angle, band, dist, lerp, plain } from './plan.js';
import { front, frontStyles } from './front.js';
const { cos, sin, PI } = Math;
const F = frame(-129.2, 18.39, -0.1414),
  { P, box, poly } = F,
  DECK = 27, // roof of the car park and of the shops towards the junction
  SOUTH = 39,
  HALL = 47.5; // the big hall with the solar roof
export const mbkFrame = F;
export function* mbk(k) {
  k.take(2);
  styles(k);
  base(k);
  yield;
  upper(k);
  yield;
  plantDeck(k);
  yield;
  junction(k);
  front(k);
  yield;
  tower(k);
  yield;
  hotel(k);
}
function styles(k) {
  // the car park: shallow openings between white bands, a taller plain foot
  k.style({
    name: 'mbk-park', from: 'carpark', bay: 7.6, floor: 3.25, ground: 9.4, crown: 2.2, corner: 0.8, side: 0.55, sill: 1.35, head: 0.3,
    recess: 0.7, wall: 0xd6d4cb, trim: 0xb4b2aa, slab: [0.3, 0.35], street: 'park', streetBay: 7.6, dirt: 0.75, lit: 0.65,
  }); // prettier-ignore
  k.style({
    name: 'mbk-white',
    from: 'blank-metal',
    wall: 0xe8e9e4,
    joint: [7.2, 2.6],
    gap: 0.03,
    dirt: 0.4,
    rough: 0.6,
    vary: 0.05,
  });
  k.style({ name: 'mbk-lane', from: 'mbk-white', wall: 0x72777a, joint: [3.6, 1.8], vary: 0.07, dirt: 0.5 });
  k.style({ name: 'mbk-bay', from: 'blank-plaster', wall: 0xe4e3dc, dirt: 0.6 });
  frontStyles(k);
  k.style({
    name: 'mbk-glass', from: 'mall-glass', bay: 1.8, floor: 5.4, ground: 5.6, crown: 0.6, glass: 0x2b4450, wall: 0x34474f, trim: 0xc9ced0,
    fins: [2, 0.1, 0.35], slab: [0.4, 0.3], night: 'all', lit: 1.5, warm: 0.6, street: 'shop', streetBay: 5.4, relief: { canopy: 0 },
  }); // prettier-ignore
  k.style({ name: 'mbk-terra', from: 'paving', wall: 0x9c6a4e, joint: [1.2, 1.2], dirt: 0.45 });
  k.style({ name: 'mbk-moss', from: 'roof-screed', wall: 0x8a8b7c, dirt: 1 });
}
// ---- everything up to the deck: shops towards the streets, five car park levels towards the lane ----
function base(k) {
  const W = 4.6,
    out = poly([[W, -123], [86.4, -123], [86.4, 111.6], [58.8, 139], [50, 148.4], [W, 148.4], [W - 0.05, 71.4]]), // prettier-ignore
    S = { 1: 'mbk-east', 2: 'mbk-glass', 3: 'mbk-glass', 4: 'mbk-east', 5: 'mbk-lane' };
  k.tower(out, 0, DECK, 'mbk-park', {
    styles: S,
    seed: 0.27,
    roof: { program: 'none', parapet: 1, surface: 'roof-screed', beacons: false },
  });
  // white stair and vent bays in front of the car park, with slits like the rungs of a ladder
  for (const u of [84, 38, -25, -88]) {
    k.tower(box(1.2, u - 4.8, W + 0.3, u + 4.8), 0, DECK - 0.6, 'mbk-bay', { roof: { ...plain, parapet: 0.3 }, blank: true });
    k.solid((b) => {
      F.pen(b, 1.2, u, 0, -PI / 2);
      for (let i = 0; i < 9; i++)
        for (const x of [-2.4, 2.4]) b.ink(0x2c3032, k.H.grille).box(x, 2.6 + i * 2.6, 0.02, 3.4, 1.1, 0.1);
      b.ink(0x51565a, k.H.steel).box(0, 0, 0.05, 1.5, 2.3, 0.16);
    });
  }
  // sloping canopies of corrugated sheet where the service lane loads
  for (const [u, l] of [
    [60, 26],
    [6, 30],
    [-56, 34],
  ])
    // prettier-ignore
    k.solid((b) => {
      F.pen(b, W, u, 4.6, -PI / 2);
      b.ink(0x8f979a, k.H.sheet).quad(b.P(-l / 2, 0, 3.4), b.P(l / 2, 0, 3.4), b.P(l / 2, 1.1, 0), b.P(-l / 2, 1.1, 0), null, [[0, 0], [l, 0], [l, 3.6], [0, 3.6]]); // prettier-ignore
      b.ink(0x6d7376, k.H.steel);
      for (let x = -l / 2 + 1; x < l / 2; x += 5) b.box(x, -4.6, 3.2, 0.14, 4.6, 0.14);
    });
  // north of the car park the lane side is one bare dark wall: roller doors with a lamp over each, a few vents, a low white wall in front
  k.solid((b) => {
    for (const u of [77, 95.6, 112, 124]) {
      F.pen(b, W - 0.1, u, 0, -PI / 2)
        .ink(0x8c9396, k.H.louvre ?? k.H.sheet)
        .box(0, 0, 0.05, 4.4, 3.7, 0.14);
      b.ink(0x474c4f, k.H.steel)
        .box(0, 3.7, 0.3, 5, 0.25, 0.9)
        .box(-2.35, 0, 0.1, 0.25, 3.7, 0.3)
        .box(2.35, 0, 0.1, 0.25, 3.7, 0.3);
    }
    b.ink(0xd8d9d4, k.H.white);
    for (const [u, h] of [[75.4, 21], [79, 9.4], [92, 18.6], [97.4, 12], [103, 21], [109.6, 7.6], [115, 15.8], [121.6, 21.4], [128, 11], [133, 18]]) F.pen(b, W - 0.1, u, h, -PI / 2).box(0, 0, 0.2, 1.7, 0.7, 0.4); // prettier-ignore
    band(b, P(1.6, 103), P(1.6, 136), 0, 1.5, 0.25);
    band(b, P(W, 71.4), P(W, 137.4), DECK - 1.5, 0.35, 0.3, 0.1);
  });
  for (const u of [77, 95.6, 112, 124]) k.lamp(...P(W - 1, u), 4.1, { color: 0xffe0a8, size: 0.24, power: 2 }).glow(...P(W - 3.4, u), 5, 0xffd9a0, 1.2, 0.27); // prettier-ignore
  // rain pipes and the thick white riser
  k.solid((b) => {
    b.ink(0xe8e8e2, k.H.pipe);
    for (const u of [126, 104, 62, 12, 9, -48, -64, -108]) b.rod([...yz(4.3, u, 0)], [...yz(4.3, u, DECK)], 0.16, 0.16, 7);
  });
  // the round corner drum at the north-west, ribbed
  k.style({ name: 'mbk-drum', from: 'crown-screen', bay: 0.9, floor: 6, wall: 0xd9d9d2, trim: 0xecebe4, glass: 0x6b7072, louvres: [0, 0, 0], fins: [1, 0.3, 0.4], spandrel: 'wall' }); // prettier-ignore
  k.tower(k.U.circle(...P(4.2, 143), 5.6, 28), 0, DECK + 0.8, 'mbk-drum', {
    roof: { ...plain, parapet: 0.8, surface: 'roof-white' },
  });
  ramp(k);
}
const yz = (v, u, h) => {
  const [x, y] = P(v, u);
  return [x, h, -y];
};
// the helical ramp to the car park at the corner of the hotel: stacked rings of white parapet
function ramp(k) {
  const v0 = 5,
    u0 = -130,
    r = 11.6,
    n = 22;
  k.solid((b) => {
    b.at(0, 0, 0, 0);
    const at = (t, q, h) => {
      const a = PI * 0.5 + PI * t,
        [x, y] = P(v0 + cos(a) * q, u0 + sin(a) * q);
      return b.P(x, h, -y);
    };
    for (let l = 0; l < 8; l++)
      for (let i = 0; i < n; i++) {
        const t = i / n,
          s = (i + 1) / n,
          h = 1.8 + l * 3.1 + t * 1.5,
          g = 1.8 + l * 3.1 + s * 1.5;
        b.ink(0xdedcd4, k.H.white);
        b.quad(at(s, r, g), at(t, r, h), at(t, r, h + 1.35), at(s, r, g + 1.35));
        b.quad(at(t, r - 0.25, h), at(s, r - 0.25, g), at(s, r - 0.25, g + 1.35), at(t, r - 0.25, h + 1.35));
        b.quad(at(t, r, h + 1.35), at(t, r - 0.25, h + 1.35), at(s, r - 0.25, g + 1.35), at(s, r, g + 1.35));
        b.ink(0xa39f95, k.H.concrete);
        b.quad(at(t, r, h), at(s, r, g), at(s, 4.6, g), at(t, 4.6, h));
        b.quad(at(s, r, g + 0.3), at(t, r, h + 0.3), at(t, 4.6, h + 0.3), at(s, 4.6, g + 0.3));
      }
    b.ink(0xc9c5ba, k.H.concrete);
    b.at(...P(v0, u0), F.a, 0).loft([[4.7, 0], [4.7, 27.5], [0.01, 27.6]], 20); // prettier-ignore
  });
  for (let l = 1; l < 8; l++) k.lamp(...P(v0 - 9.5, u0), 1.8 + l * 3.1 + 2.7, { color: 0xffe2b0, size: 0.3, power: 1.4 });
}
// ---- the masses above the deck ----
function upper(k) {
  const up = (Q, y1, style, roof, o = {}) =>
    k.tower(Q, DECK - 1, y1, style, { up: true, seed: 0.27, roof: { ...plain, ...roof }, ...o });
  // hall with the solar roof, white rim, a walkway across the middle
  const hall = poly([[43, -63], [80, -63], [82.6, -60], [82.6, 10.4], [43, 10.4]]); // prettier-ignore
  up(hall, HALL, 'mbk-white', { parapet: 0.35, surface: 'roof-white' }, { styles: { 1: 'mbk-white' } });
  for (const [a, b] of [
    [-58.4, -26.4],
    [-23.6, 9],
  ]) {
    // prettier-ignore
    const Q = box(45.2, a, 75.2, b);
    k.flat(Q, HALL - 0.28, 'roof-dark');
    for (let u = a + 1.2; u < b - 0.4; u += 2.62)
      for (let v = 49.4; v < 74; v += 7.1) k.part('solar', ...P(v, u), HALL - 0.2, { a: F.a, size: [3.5, 0.55, 2.2] });
  }
  k.solid((b) => {
    b.ink(0xf0f0ea, k.H.white);
    for (let u = -53.2; u < 9; u += 5.24)
      if (Math.abs(u + 25) > 3) F.pen(b, 60.2, u + 0.1, HALL - 0.25).box(0, 0, 0, 30, 0.35, 0.34);
    F.pen(b, 60, -25, HALL - 0.3).box(0, 0, 0, 32, 0.5, 1.5);
    for (const u of [-63, 10.4]) F.pen(b, 62.8, u, HALL).box(0, 0, 0, 39.6, 0.5, 0.7);
    F.pen(b, 43, -26.3, HALL, PI / 2).box(0, 0, 0, 73.4, 0.5, 0.7);
    F.pen(b, 77.4, -26.3, HALL - 0.2, PI / 2).box(0, 0, 0, 72, 0.6, 0.5);
    // cable trays and brackets on the strip towards the road
    b.ink(0x9aa0a2, k.H.steel);
    F.pen(b, 80.6, -26, HALL - 0.2, PI / 2).box(0, 0, 0, 68, 0.3, 0.9);
    for (let u = -58; u < 9; u += 5.4) F.pen(b, 81.4, u, HALL - 0.2).box(0, 0, 0, 1.4, 1.1, 0.7);
  });
  // plant block in the west: white panels towards the lane
  up(box(8.4, -90, 43.2, 10), HALL, 'mbk-white', { parapet: 1.5, surface: 'mbk-moss' });
  up(box(8.4, 10, 25.5, 34.5), 50, 'mbk-white', { parapet: 1.6, surface: 'mbk-moss' });
  // between the hall and the office tower: pale roofs at several levels, an open court in white frames
  const court = box(13.5, 44, 27, 66);
  up(box(8.4, 34.5, 30, 70), 38.5, 'mbk-white', { parapet: 0.9, surface: 'roof-membrane', holes: [court] });
  k.flat(court, 31, 'roof-dark');
  k.wall([...court].reverse(), 31, 37.7, 'mbk-bay', { closed: true, up: true, blank: true });
  k.solid((b) => {
    b.ink(0xeeeee8, k.H.white);
    for (const u of [44, 66]) F.pen(b, 20.2, u, 37.7).box(0, 0, 0, 14.6, 0.9, 0.7);
    for (const v of [13.5, 27]) F.pen(b, v, 55, 37.7, PI / 2).box(0, 0, 0, 22, 0.9, 0.7);
    for (let u = 49; u < 64; u += 5) F.pen(b, 20.2, u, 37.3).box(0, 0, 0, 13.5, 0.7, 0.35);
  });
  up(box(25.4, 10.3, 86, 70.6), 40, 'mbk-white', { parapet: 1, surface: 'roof-membrane' }, { styles: { 1: 'mbk-east' } });
  k.flat(box(26.5, 13, 40.5, 36), 39.06, 'roof-dark');
  k.tower(box(41, 26, 60.5, 50), 39, 43.4, 'mbk-bay', {
    up: true,
    blank: true,
    roof: { ...plain, parapet: 0.3, surface: 'roof-white' },
  });
  k.tower(box(38.5, 12.6, 50.5, 18.8), 39, 41.6, 'mbk-bay', {
    up: true,
    blank: true,
    roof: { ...plain, parapet: 0.3, surface: 'roof-white' },
  });
  k.tower(box(62, 15, 70.4, 40.5), 39, 43, 'plant-louvre', { up: true, roof: { ...plain, parapet: 0.5, surface: 'roof-dark' } });
  k.duct([P(71.4, 14), P(71.4, 58)], 39, { w: 1.2, h: 1 });
  k.duct([P(56, 53), P(56, 68)], 39, { w: 1.6, h: 1.2 }).duct([P(33, 40), P(33, 66)], 39, { w: 1.1 });
  k.pipes([P(74.2, 13), P(74.2, 68)], 39, { w: 1.4 });
  for (let i = 0; i < 9; i++) k.part('vrf', ...P(77.4 + (i % 2) * 1.6, 16 + Math.floor(i / 2) * 3.1), 39, { a: F.a + PI / 2 });
  for (let i = 0; i < 6; i++) k.part(i % 2 ? 'mushroom' : 'turbine', ...P(44 + i * 5.3, 58 + (i % 3) * 3), 39, { s: 1.7 });
  k.chiller(...P(80, 52), 39, { a: F.a + PI / 2, L: 8 }).chiller(...P(80, 62), 39, { a: F.a + PI / 2, L: 8 });
  // the south deck between the hall and the hotel
  up(box(8.4, -124, 86, -62.6), SOUTH, 'mbk-white', { parapet: 1.1, surface: 'mbk-moss' }, { styles: { 1: 'mbk-east' } });
  const D = SOUTH - 1.1;
  k.flat(poly([[27, -87], [52, -112], [56, -123], [9, -123], [9, -90]]), D + 0.04, 'roof-screed'); // prettier-ignore
  k.flat(poly([[24, -88.5], [29.5, -88.5], [51, -110], [51, -114.5], [46.5, -114.5], [27, -96]]), D + 0.07, 'roof-white'); // prettier-ignore
  k.solid((b) => band(b.ink(0xe4e3dc, k.H.white), P(27.1, -87.1), P(51.9, -111.7), D, 3.2, 0.3));
  k.tower(box(56, -96, 74, -70), D, 42.4, 'plant-louvre', { up: true, roof: { ...plain, parapet: 0.9, surface: 'roof-dark' } });
  for (const v of [28.6, 37.4]) k.stairHut(...P(v, v < 30 ? -78 : -92), D, { a: F.a, L: 3.4, W: 3 });
  k.duct([P(33, -68), P(52, -68)], D, { w: 1.4, h: 1.2 }).duct([P(38, -68), P(38, -84)], D, { w: 0.9 }).pipes([P(54, -72), P(54, -98)], D, { w: 1.5 }); // prettier-ignore
  for (let i = 0; i < 10; i++) k.part('vrf', ...P(35 + i * 1.5, -66), D, { a: F.a });
  for (let i = 0; i < 5; i++) k.part('mushroom', ...P(34 + ((i * 7) % 18), -76 - i * 4.6), D, { s: 1.5 });
  // strip along the road, one step down
  k.pipes([P(80, -120), P(80, -66)], D, { w: 1.6 });
  for (let i = 0; i < 8; i++) k.part('vrf', ...P(82.6, -70 - i * 6), D, { a: F.a + PI / 2 });
}
// ---- cooling towers, solar rows and pipework over the west side ----
function plantDeck(k) {
  const d = HALL - 1.5,
    row = (v0, v1, u, h) => {
      const n = Math.max(1, Math.round((v1 - v0) / 7)),
        l = (v1 - v0) / n;
      for (let i = 0; i < n; i++) k.part('solar', ...P(v0 + l * (i + 0.5), u), h, { a: F.a, size: [l / 2 - 0.1, 0.8, 2.2] });
    };
  for (let i = 0; i < 4; i++) row(8.8, 24.4, 12.4 + i * 2.7, 48.6);
  row(8.8, 42, 8.3, d);
  for (let i = 0; i < 2; i++) row(10, 42.4, -55.8 - i * 2.7, d);
  for (let i = 0; i < 3; i++) row(10, 23, -61.6 - i * 2.7, d);
  for (let i = 0; i < 6; i++) k.part('solar', ...P(38.6, 3.4 - i * 3.1), d, { a: F.a, size: [2.9, 0.8, 2.2] });
  // two rows of round towers on steel legs
  const legs = k.prop('mbk-legs', (b) => {
    b.ink(0x7f8688, k.H.steel);
    for (const x of [-1.6, 1.6]) for (const z of [-1.6, 1.6]) b.box(x, 0, z, 0.16, 1, 0.16);
    b.box(0, 0.94, 0, 4.4, 0.1, 4.4);
  }, { range: 700 }); // prettier-ignore
  const cool = (v, u) => {
    legs(...P(v, u), d, { a: F.a, size: [1, 1.7, 1] });
    k.coolingTower(...P(v, u), d + 1.7, 2.15, { h: 4.6, color: 0xd6d3c4 });
  };
  for (let i = 0; i < 8; i++) if (i !== 2) cool(12.4, -0.6 - i * 4.85 + (i > 2 ? 2.2 : 0));
  for (let i = 0; i < 8; i++) cool(24.6, -0.6 - i * 4.85);
  for (const [v, w] of [[15.8, 1.5], [17.4, 1.1], [20.4, 1.4]]) k.pipes([P(v, 1), P(v, -38)], d + 0.1, { w }); // prettier-ignore
  for (let i = 0; i < 8; i++) k.duct([P(20.6, -0.6 - i * 4.85), P(22.4, -0.6 - i * 4.85)], d + 0.4, { w: 0.6, h: 0.6 });
  // chillers, pumps and a lift motor room beside the hall
  k.plantRoom(...P(38.2, -25.6), d, { L: 9, W: 9, H: 5.4, a: F.a, style: 'plant-louvre' });
  k.liftOverrun(...P(39, -17), d, { L: 6.6, W: 5, H: 4, a: F.a });
  for (let i = 0; i < 4; i++) k.chiller(...P(31.5, -6 - i * 8), d, { a: F.a + PI / 2, L: 6.4 });
  k.duct([P(28.2, 2), P(28.2, -44)], d, { w: 1.1, h: 0.9 }).pipes([P(34.6, -33), P(34.6, -51)], d, { w: 1.6 });
  k.duct([P(12, -43), P(40, -43)], d, { w: 1.4, h: 1.1 }).pipes([P(12, -48.6), P(41, -48.6)], d, { w: 1.2 });
  for (let i = 0; i < 9; i++) k.part('mushroom', ...P(12 + i * 3.2, -46), d, { s: 1.3 });
  k.stairHut(...P(38.5, -50.6), d, { a: F.a });
  k.tank(...P(36, -36.5), d, 1.7, 3.6).tank(...P(40, -36.5), d, 1.7, 3.6);
  for (const [v, u] of [[14, 24], [19.5, 27.5], [12.5, 30]]) k.part('mushroom', ...P(v, u), 48.4, { s: 1.6 }); // prettier-ignore
  k.stairHut(...P(21.6, 30.6), 48.4, { a: F.a });
  // the five big white fans at the south-west corner, each on a drum of its own
  const s = SOUTH - 1.1;
  for (const [v, u] of [
    [13.2, -98.8],
    [22.6, -101.6],
    [32.2, -105.6],
    [13.2, -109.4],
    [23, -113],
  ]) {
    // prettier-ignore
    k.solid((b) => {
      F.pen(b, v, u, s);
      b.ink(0xe9e9e2, k.H.white).loft([[3.4, 5.4], [4.15, 6.4], [4.15, 11.6], [3.7, 12.3], [2, 13.2], [1.85, 13.3], [1.85, 12.4]], 26); // prettier-ignore
      b.ink(0x24282a, k.H.plain).loft([[1.85, 12.5], [0.01, 12.5]], 18); // prettier-ignore
      b.ink(0x70777a, k.H.grille).loft([[3.5, 2.6], [3.5, 5.4]], 20); // prettier-ignore
      b.ink(0x8b9192, k.H.steel);
      for (let i = 0; i < 6; i++) b.box(cos(i * 1.047) * 3.2, 0, sin(i * 1.047) * 3.2, 0.24, 6, 0.24);
      for (let i = 0; i < 4; i++) b.turn(PI / 4).box(0, 12.62, 0, 3.6, 0.1, 0.16);
    });
  }
  k.pipes([P(18, -94), P(18, -121)], s, { w: 2 }).pipes([P(27.6, -98), P(27.6, -121)], s, { w: 2 }).duct([P(38, -120), P(54, -120)], s, { w: 1.6, h: 1.3 }); // prettier-ignore
  k.plantRoom(...P(43, -118), s, { L: 11, W: 6, H: 4, a: F.a, style: 'plant-metal' });
  // small dark lamps along the white parapets, lit after dark
  for (let u = 104; u < 136; u += 6) k.lamp(...P(11.4, u), 37.4, { color: 0xffe6b8, size: 0.22, power: 1.2 });
}
// ---- the block towards Pathumwan junction: barrel roof, brown terrace, the glass front with its curved screen ----
function junction(k) {
  const T = 37,
    n0 = poly([[11, 93], [80, 93], [80, 108.6], [55, 133.6], [49.4, 139], [11, 139]]); // prettier-ignore
  k.tower(n0, DECK - 1, T, 'mbk-white', { up: true, styles: { 1: 'mbk-east', 2: 'mbk-glass', 3: 'mbk-glass' }, seed: 0.27, roof: { ...plain, parapet: 1.1, surface: 'mbk-terra' } }); // prettier-ignore
  k.flat(box(33, 94, 47, 138), T - 1.05, 'roof-screed');
  k.flat(box(47, 94, 53.6, 134), T - 1.02, 'roof-dark');
  // barrel roof: low eave in the west, a sheer wall in the east
  const bar = (t, r) => {
    const a = (r * PI) / 2;
    return [...P(13 + (1 - cos(a)) * 18, 137.4 - t * 36.2), T - 1 + sin(a) * 13.6];
  };
  k.style({ name: 'mbk-barrel', from: 'roof-white', wall: 0xe6e3d6, dirt: 0.35 });
  k.surface(bar, 1, 14, 'mbk-barrel', { L: 36, y0: T - 1, H: 14, blank: true });
  k.wall(poly([[31, 101.2], [31, 137.4]]), T - 1, T + 12.6, 'mbk-attic', { up: true, seed: 0.7 }); // prettier-ignore
  k.solid((b) => {
    // gable ends, ribs and a gutter along the crest
    b.at(0, 0, 0, 0);
    for (const [u, s] of [
      [137.4, 1],
      [101.2, -1],
    ]) {
      // prettier-ignore
      b.ink(0xb9b8ae, k.H.white);
      const p = (r) => {
        const a = (r * PI) / 2;
        return yz(13 + (1 - cos(a)) * 18, u, T - 1 + sin(a) * 13.6);
      };
      const c = b.P(...yz(31, u, T - 1));
      for (let i = 0; i < 14; i++) s > 0 ? b.tri(c, b.P(...p((i + 1) / 14)), b.P(...p(i / 14))) : b.tri(c, b.P(...p(i / 14)), b.P(...p((i + 1) / 14))); // prettier-ignore
    }
    b.ink(0xf2f0e8, k.H.white);
    for (let u = 101.4; u < 138; u += 6)
      for (let i = 0; i < 10; i++) {
        const a = (i / 10) * (PI / 2),
          c = ((i + 1) / 10) * (PI / 2);
        b.rod(yz(13 + (1 - cos(a)) * 18, u, T - 1 + sin(a) * 13.6), yz(13 + (1 - cos(c)) * 18, u, T - 1 + sin(c) * 13.6), 0.14, 0.14, 4); // prettier-ignore
      }
  });
  k.plantRoom(...P(40, 113), T - 1, { L: 6, W: 16, H: 3.6, a: F.a, style: 'plant-metal' });
  for (let i = 0; i < 6; i++) k.chiller(...P(50.3, 97 + i * 5.8), T - 1, { a: F.a, L: 5.4, W: 2.2 });
  k.pipes([P(46.2, 95), P(46.2, 133)], T - 1, { w: 1.2 }).duct([P(36, 124), P(44, 124)], T - 1, { w: 1.4 });
  k.stairHut(...P(43.5, 129), T - 1, { a: F.a, L: 4, W: 3 });
  // the brown terrace: planters, parasols, strings of light
  for (let i = 0; i < 7; i++) {
    const [v, u] = [56 + i * 3.4, 129.4 - i * 3.4];
    k.part('planter', ...P(v, u - 1.8), T - 1, { a: F.a - PI / 4 });
    if (i % 2) k.palm(...P(v - 2, u - 5), T - 1, 4.6);
    k.part('parasol', ...P(v - 4.6, u - 6.6), T - 1, { color: 0xe9e2d2 });
  }
  for (let i = 0; i < 3; i++) k.bulbs([...P(56, 126 - i * 9), T + 2.4], [...P(77 - i * 3, 105 - i * 4), T + 2.4], { n: 14 });
  k.glow(...P(66, 110), 14, 0xffb870, 1, T - 0.9);
  // roof of the low northern strip: white corrugated sheets and a raised sign box
  k.flat(box(5.4, 139.6, 30, 147.6), DECK - 0.2, 'roof-sheet', { tint: [1.35, 1.35, 1.3] });
  k.flat(box(5.4, 74, 10.6, 139), DECK - 0.4, 'roof-white');
  k.tower(box(30.5, 140, 44.5, 150.4), DECK - 1.4, DECK + 6, 'mbk-bay', { up: true, blank: true, roof: { ...plain, parapet: 0.4, surface: 'roof-white' } }); // prettier-ignore
  k.tower(box(36.4, 142.6, 43.6, 149.6), DECK + 5, DECK + 8, 'mbk-bay', { up: true, blank: true, roof: { ...plain, parapet: 0.4, surface: 'roof-white' } }); // prettier-ignore
  for (let i = 0; i < 7; i++) k.part('vrf', ...P(47 + (i % 3) * 1.5, 141 + Math.floor(i / 3) * 1.8), DECK - 1, { a: F.a });
  // free-standing glass front, eight metres before the wall and rising towards the road
  const p = P(52.6, 148.7),
    q = P(88.6, 112.2),
    a = angle(q, p);
  // it stands clear of the building, so it has a back too
  for (const [from, to] of [
    [q, p],
    [p, q],
  ])
    k.surface(
      (t, r) => {
        const [x, y] = lerp(from, to, t),
          fall = 8 * (from === q ? t : 1 - t);
        return [x, y, 12.4 + (31.5 - fall - 12.4) * r];
      },
      12,
      1,
      'mbk-glass',
      { L: dist(p, q), y0: 12.4, H: 15, up: true },
    );
  k.solid((b) => {
    b.ink(0xdfe2e2, k.H.white);
    for (let i = 0; i <= 8; i++) {
      const [x, y] = lerp(q, p, i / 8),
        h = 31.5 - i;
      b.at(x, y, a, 0).box(0, 0, -0.5, 0.45, h + 0.4, 0.7);
      b.box(0, h, -3.2, 0.3, 0.35, 5.8).box(0, 12, -3.2, 0.4, 0.5, 5.8);
    }
    const m = lerp(q, p, 0.5);
    b.at(m[0], m[1], a, 11.9)
      .ink(0xcfd4d5, k.H.steel)
      .box(0, 0, 0.6, dist(p, q) + 1.2, 0.5, 1.6);
  });
  // the wrap-round screen at the corner
  const s = (t, o) => {
    const [x, y] = lerp(q, p, t);
    return [x + sin(a) * o, y - cos(a) * o];
  };
  k.screen({
    path: Array.from({ length: 13 }, (_, i) => s(0.06 + i * 0.06, 0.9 + sin((i / 12) * PI) * 2.2)),
    h: 13.4,
    high: 13,
    power: 1.15,
  });
}
// ---- the office tower on the north half ----
function tower(k) {
  k.take(110);
  k.style({
    name: 'mbk-office', from: 'office-bands', bay: 1.75, floor: 3.55, corner: 0.5, crown: 0, sill: 1.35, head: 0.1, recess: 0.22, wall: 0xb3b6b2,
    trim: 0x7b8285, glass: 0x1d2a31, joint: [1.75, 0.68], slab: [0.12, 0.14], fins: [0, 0, 0], street: 'none', lit: 0.85, warm: 0.4, roomBays: 4, dirt: 0.55,
    mat: 'metal', rough: 0.5,
  }); // prettier-ignore
  k.style({ name: 'mbk-gable', from: 'blank-concrete', wall: 0x8f9390, joint: [3.4, 3.55], dirt: 0.7 });
  const y0 = DECK - 0.3, // its east half stands on the low roof of the shops
    top = 100.6,
    B = F.cham(10, 71.6, 79.4, 94.8, 3);
  // edges: 0 south, 1 corner, 2 east, 3 corner, 4 north, 5 corner, 6 west, 7 corner
  k.tower(B, y0, top, 'mbk-office', { up: true, seed: 0.62, styles: { 6: 'mbk-gable' }, roof: false });
  // lift and stair core at the west end with a dark louvred slot
  k.tower(box(4.6, 74.6, 10.4, 92), 0, 104.4, 'mbk-gable', { blank: true, roof: { ...plain, parapet: 1.2 } });
  k.solid((b) => {
    F.pen(b, 7.6, 74.6, DECK).ink(0x2d3335, k.H.grille).box(0, 0, 0.02, 3.4, 74, 0.12);
    F.pen(b, 4.6, 83.3, DECK, -PI / 2)
      .ink(0x4c5355, k.H.grille)
      .box(-5.4, 0, 0.02, 1.8, 76, 0.1)
      .box(5.4, 0, 0.02, 1.8, 76, 0.1);
  });
  // the crown: a coved band of pale fins that leans out, open towards the sunken deck
  const grow = (d) => F.cham(10 - d, 71.6 - d, 79.4 + d, 94.8 + d, 3 + d * 0.6);
  k.style({ name: 'mbk-cove', from: 'coping', wall: 0xc9cbc6, mat: 'metal', joint: [0.9, 0], gap: 0.05, dirt: 0.5 });
  k.shell([[top, 0.05], [102.2, 0.5], [103.4, 1.2], [104.2, 2.1]].map(([y, d]) => ({ y, pts: grow(d) })), 'mbk-cove', { roof: false, nu: 8, nv: 3 }); // prettier-ignore
  k.ring(grow(2.1), grow(-1), 104.2, 'coping');
  k.wall([...grow(-1)].reverse(), 100, 104.2, 'mbk-cove', { closed: true, up: true, blank: true, relief: false });
  k.flat(grow(-1), 100, 'roof-screed');
  const O = grow(2.35),
    I = grow(-0.2);
  k.solid((b) => {
    b.ink(0xe0e1dc, k.H.white);
    for (let e = 0; e < 8; e++) {
      const l = dist(O[e], O[(e + 1) % 8]),
        n = Math.max(1, Math.round(l / 1.75)),
        a = angle(O[e], O[(e + 1) % 8]);
      for (let i = 0; i < n; i++) {
        const [x, y] = lerp(O[e], O[(e + 1) % 8], (i + 0.5) / n);
        b.at(x, y, a, 104.1).box(0, 0, -1.4, 0.3, 0.45, 2.7);
      }
      band(b, O[e], O[(e + 1) % 8], 104.05, 0.55, 0.3);
      band(b, I[e], I[(e + 1) % 8], 104.05, 0.6, 0.3);
    }
  });
  const d = 100;
  k.tower(box(38, 76, 51.6, 89.4), d, 105.8, 'mbk-bay', {
    up: true,
    blank: true,
    roof: { ...plain, parapet: 0.4, surface: 'roof-white' },
  });
  k.liftOverrun(...P(34.6, 86), d, { L: 5, W: 7, H: 4.6, a: F.a });
  for (let i = 0; i < 4; i++)
    k.coolingCell(...P(28.4 + (i % 2) * 3.6, 79 + Math.floor(i / 2) * 3.8), d + 0.4, 3.3, { a: F.a, h: 3.4 });
  for (let i = 0; i < 3; i++) k.chiller(...P(57 + i * 7.2, 78), d, { a: F.a, L: 6.2 });
  k.duct([P(53, 84), P(74, 84)], d, { w: 1.2, h: 1 }).pipes([P(14, 88.6), P(27, 88.6)], d, { w: 1.1 }).pipes([P(53, 89.6), P(75, 89.6)], d, { w: 1 }); // prettier-ignore
  k.tank(...P(16, 78), d, 1.6, 3.4).tank(...P(20, 78), d, 1.6, 3.4).gondola(...P(70.6, 88), d, { color: 0x8f9698, a: F.a }).gondola(...P(20, 85), d, { color: 0x8f9698, a: F.a + 1 }); // prettier-ignore
  k.dish(...P(43, 80), 105.4, 1.6)
    .dish(...P(47, 80), 105.4, 1.1)
    .mast(...P(44.6, 86), 105.4, 13);
  for (const i of [0, 3, 4, 7]) k.beacon(...I[i], 104.6, { period: 1.7, phase: 0.3 });
  k.sign({ text: 'MBK TOWER', wall: [B[4], B[5]], h: 95.6, w: 22, high: 3.4, style: 'letters', color: 0xffffff, out: 0.35 });
  k.sign({ text: 'MBK TOWER', wall: [B[0], B[1]], h: 95.6, w: 22, high: 3.4, style: 'letters', color: 0xffffff, out: 0.35 });
}
// ---- Pathumwan Princess Hotel: a slab of dark glass, white ends and lift shaft, its pool on the roof of the podium ----
function hotel(k) {
  k.take(133);
  k.style({
    name: 'pp-glass', from: 'hotel-glass', bay: 3.9, floor: 3.4, corner: 0.6, crown: 1.6, side: 0.16, sill: 0.62, head: 0.12, glass: 0x1b272e, wall: 0x27333a,
    trim: 0x5f696f, shine: 0.42, fins: [1, 0.22, 0.32], slab: [0.16, 0.14], lit: 0.95, warm: 0.94, street: 'none', curtain: 0.75, panes: [2, 1],
  }); // prettier-ignore
  k.style({
    name: 'pp-slot',
    from: 'pp-glass',
    bay: 1.7,
    corner: 0,
    crown: 0,
    side: 0.06,
    fins: [0, 0, 0],
    panes: [1, 1],
    lit: 1.15,
    slab: [0.3, 0.3],
    trim: 0xdfe0da,
  });
  k.style({ name: 'pp-white', from: 'blank-plaster', vary: 0.06, wall: 0xf0efe9, joint: [4.2, 3.4], gap: 0.03, dirt: 0.32 });
  k.style({
    name: 'pp-podium', from: 'hotel-grid', bay: 4.2, floor: 4.6, ground: 6.6, wall: 0xd9d3c4, glass: 0x26333a, side: 0.5, sill: 0.8, warm: 0.85, lit: 0.8,
    street: 'lobby', streetBay: 5.4, slab: [0.3, 0.3],
  }); // prettier-ignore
  const T = 39.6,
    R = 121.6;
  k.tower(box(0.4, -181.6, 87.6, -122.6), 0, 34.6, 'pp-podium', { styles: { 3: 'mbk-park' }, seed: 0.44, roof: { ...plain, parapet: 1.1, surface: 'roof-screed' } }); // prettier-ignore
  k.tower(box(12.6, -178.4, 84.4, -123), 33, T + 1, 'pp-podium', {
    up: true,
    seed: 0.44,
    roof: { ...plain, parapet: 1, surface: 'paving' },
  });
  const slab = box(14, -144.4, 75, -125.4);
  k.tower(slab, T - 1, R, 'pp-glass', { up: true, seed: 0.81, styles: { 1: 'pp-white', 3: 'pp-white' }, roof: { ...plain, parapet: 1.4, surface: 'roof-white', beacons: true } }); // prettier-ignore
  // white flanks wrap round the corners; the one to the road frames a bay of glass
  for (const [v0, v1] of [
    [13.4, 19.4],
    [70, 75.6],
  ])
    k.tower(box(v0, -145, v1, -124.8), 0, R + 0.6, 'pp-white', {
      blank: true,
      roof: { ...plain, parapet: 1.4, surface: 'roof-white' },
    });
  k.wall([P(75.66, -141.6), P(75.66, -128.2)], T + 2, 114, 'pp-slot', { up: true, seed: 0.23 });
  k.solid((b) => {
    F.pen(b, 75.6, -134.9, T, PI / 2).ink(0xecebe5, k.H.clean);
    for (const x of [-6.9, 0, 6.9]) b.box(x, 1, 0.35, x ? 0.5 : 0.9, 74.4, 0.9);
    for (let i = 0; i <= 6; i++) b.box(0, 1.6 + i * 12.2, 0.25, 13.8, 0.6, 0.7);
  });
  // stepped stair towers at the west end
  k.tower(box(8.6, -144.6, 13.6, -125.4), 0, 104, 'pp-white', {
    blank: true,
    roof: { ...plain, parapet: 1.6, surface: 'roof-white' },
  });
  // stair windows in upright slots, broken by white bars; read off the slanted photo
  for (const [u, w, y0, y1] of [[-130.2, 3.2, 44, 102], [-135.6, 4.4, 38, 74], [-135.6, 4.4, 79.4, 102], [-141, 2, 44, 98]]) k.wall([P(8.55, u + w / 2), P(8.55, u - w / 2)], y0, y1, 'pp-slot', { up: true, seed: 0.37 }); // prettier-ignore
  k.solid((b) => {
    F.pen(b, 8.6, -135, 40, -PI / 2).ink(0xecebe5, k.H.clean);
    for (const x of [-8.6, -7.2, -4.8, 4.2, 9.2]) b.box(x, 0, 0.3, 0.45, 63.4, 0.8);
    b.box(0, 34, 0.2, 18.8, 5.4, 0.6).box(0, 62.4, 0.2, 18.8, 1.4, 0.6);
  });
  for (const u of [-141.6, -128.4]) k.tower(box(8.8, u - 2.6, 13.4, u + 2.6), 103, 107.4, 'pp-white', { blank: true, up: true, roof: { ...plain, parapet: 0.8, surface: 'roof-dark' } }); // prettier-ignore
  k.surface((t, r) => { // white wing that sweeps from the stair towers up to the roof
    const [x, y] = P(9.4 + t * 8, -135 + 0.02 * r);
    return [x, y - 0.2, 104 + t * t * 18.6 * r];
  }, 8, 1, 'pp-white', { L: 8, y0: 104, H: 18 }); // prettier-ignore
  // the lift shaft through the middle
  k.tower(box(40.4, -146, 50.8, -116.4), 0, 131.4, 'pp-white', {
    blank: true,
    roof: { ...plain, parapet: 0.8, surface: 'roof-white', beacons: true },
  });
  k.solid((b) => {
    for (let i = 0; i < 4; i++) F.pen(b, 45.6, -119.6 - i * 5, 130.7).ink(0x2a2f31, k.H.plain).loft([[0.9, 0], [0.9, 0.5], [0.8, 0.5], [0.01, 0.35]], 14); // prettier-ignore
    for (const [u, t] of [
      [-146, 0],
      [-116.4, PI],
    ]) {
      // prettier-ignore
      F.pen(b, 45.6, u, T, t).ink(0x20282c, k.H.mirror).box(0, 3, 0.02, 2.2, 82, 0.14);
    }
  });
  // plant wells sunk behind the parapets
  for (const [v0, v1] of [
    [21, 33],
    [59, 69],
  ])
    // prettier-ignore
    for (const [u0, u1] of [[-143, -137.6], [-132.4, -126.8]]) { // prettier-ignore
      k.flat(box(v0, u0, v1, u1), R - 1.3, 'roof-dark');
      for (let i = 0; i < 3; i++) k.chiller(...P(v0 + 2.6 + i * 3.6, (u0 + u1) / 2), R - 1.3, { a: F.a + PI / 2, L: 4.2, W: 2 });
      k.solid((b) => {
        b.ink(0xe6e6e0, k.H.white);
        for (const u of [u0, u1]) F.pen(b, (v0 + v1) / 2, u, R - 1.4).box(0, 0, 0, v1 - v0, 1.6, 0.25);
        for (const v of [v0, v1]) F.pen(b, v, (u0 + u1) / 2, R - 1.4, PI / 2).box(0, 0, 0, u1 - u0, 1.6, 0.25);
      });
    }
  k.plantRoom(...P(64, -135), R - 1.4, { L: 9, W: 3.4, H: 3, a: F.a, style: 'plant-metal' });
  k.stairHut(...P(36, -135), R - 1.4, { a: F.a })
    .dish(...P(37, -130), R - 1.4, 1.3)
    .gondola(...P(55, -129), R - 1.4, { color: 0x8f9698, a: F.a });
  k.pipes([P(34, -141), P(40, -141)], R - 1.4, { w: 1 }).mast(...P(48, -120), 130.6, 9);
  const N = [P(40, -125.4), P(20, -125.4)];
  k.sign({ text: 'PATHUMWAN PRINCESS', wall: [P(14, -144.4), P(75, -144.4)], t: 0.8, h: 113, w: 17, high: 3.2, style: 'letters', color: 0xffe9c0, out: 0.5 }); // prettier-ignore
  k.sign({ text: 'PATHUMWAN PRINCESS', wall: N, t: 0.45, h: 113, w: 17, high: 3.2, style: 'letters', color: 0xffe9c0, out: 0.5 });
  // warm light up the white shaft and flanks
  for (const v of [45.6, 16, 73]) k.glow(...P(v, -146), 7, 0xffc88a, 1.6, T + 0.1);
  terrace(k, T);
  // the drive-in at the foot
  k.solid((b) => {
    F.pen(b, 70, -181.6, 0);
    b.ink(0xe9e4d6, k.H.white).box(0, 5.4, 4.2, 22, 0.7, 8.6).ink(0xffd9a0, k.H.lamp).box(0, 5.34, 4.2, 20, 0.08, 7).ink(0xb9ab92, k.H.stone); // prettier-ignore
    for (const x of [-9.4, -3.2, 3.2, 9.4]) b.box(x, 0, 7.6, 0.8, 5.4, 0.8);
  });
  k.glow(...P(70, -186), 13, 0xffc27a, 2, 0.26);
  k.sign({
    text: 'PRINCESS',
    wall: [P(60, -181.6), P(80, -181.6)],
    h: 6.3,
    w: 9,
    high: 1.3,
    style: 'letters',
    color: 0xffe2b0,
    out: 8.4,
  });
}
// lap pool, whirlpool, cabanas and garden on the hotel's podium
function terrace(k, h) {
  const pool = box(24, -168.4, 50, -150.6);
  k.flat(box(21, -172, 61, -146), h + 0.02, 'roof-deck');
  k.flat(pool, h + 0.1, 'pool', { a: F.a });
  k.ring(box(23, -169.4, 51, -149.6), pool, h + 0.16, 'coping');
  k.solid((b) => {
    b.ink(0x12507c, k.H.plain);
    for (let i = 0; i < 6; i++) F.pen(b, 37, -152.8 - i * 2.7, h + 0.1).box(0, 0, 0, 24.6, 0.03, 0.26);
    // cabana roof and the long white canopy behind the pool
    b.ink(0xeceae2, k.H.white);
    F.pen(b, 33.6, -145.6, h).box(0, 3.1, 0, 19.4, 0.35, 5);
    for (const x of [-9, -4.5, 0, 4.5, 9]) for (const z of [-2, 2]) b.box(x, 0, z, 0.22, 3.1, 0.22);
    b.ink(0x33383a, k.H.mirror).box(12.2, 0, 0, 4, 2.8, 4);
    F.pen(b, 66, -154.4, h).ink(0xe7e4da, k.H.white).box(0, 3, 0, 8.4, 0.35, 9).box(0, 0, -3.8, 7, 3, 0.4).ink(0x2e2a26, k.H.plain).box(0, 0, -2, 6, 1.1, 0.8); // prettier-ignore
    F.pen(b, 18, -176, h).ink(0xf0efe8, k.H.white).loft([[2.7, 0], [2.7, 0.7], [2.2, 0.7], [2.2, 0.3]], 24).ink(0x3cb4c4, k.H.water).loft([[2.2, 0.45], [0.01, 0.46]], 24); // prettier-ignore
  });
  const r = k.U.rnd(3.3);
  for (let i = 0; i < 12; i++) k.part('lounger', ...P(25 + i * 2.1, -170.4), h + 0.03, { a: F.a, color: 0xf2efe6 });
  for (let i = 0; i < 11; i++) {
    const v = 52.6 + (i % 3) * 3,
      u = -148.6 - Math.floor(i / 3) * 5.4;
    k.part('parasol', ...P(v, u), h + 0.03, { color: i % 4 ? 0xeee8da : 0xc8b48c });
    k.part('lounger', ...P(v + 0.9, u - 0.4), h + 0.03, { a: F.a + PI / 2 });
  }
  for (const [v, u, s] of [[62, -142, 7], [66.5, -140.6, 7.6], [70, -143, 6.4], [60, -165, 7], [64, -169, 8], [69, -166, 8.4], [74, -170, 7.4], [71, -174, 7], [77, -165, 6.6], [57, -173.4, 6]]) k.tree(...P(v, u), h, s); // prettier-ignore
  for (let i = 0; i < 9; i++) k.palm(...P(20 - r() * 4, -146 - i * 3.4), h, r.in(4, 6.6));
  for (let i = 0; i < 7; i++) k.palm(...P(27 + i * 4.4, -173.6), h, r.in(4, 5.6));
  const hedge = (v0, u0, v1, u1) => {
    const n = Math.round(Math.hypot(v1 - v0, u1 - u0) / 1.5);
    for (let i = 0; i <= n; i++) k.shrub(...P(v0 + ((v1 - v0) * i) / n, u0 + ((u1 - u0) * i) / n), h, r.in(1, 1.7));
  };
  hedge(14, -176.8, 83, -176.8);
  hedge(83, -175, 83, -128);
  hedge(14, -170, 14, -148);
  k.fence([P(12.8, -178.2), P(84.2, -178.2)], h + 1, { glass: true });
  k.flat(box(72, -162, 82, -146), h + 0.03, 'lawn');
  k.glow(...P(37, -159.5), 15, 0x2fc4e0, 2, h + 0.3);
  for (let i = 0; i < 8; i++) k.lamp(...P(24 + i * 3.7, -149.4), h + 0.5, { color: 0xffc27a, size: 0.16, power: 1.3 });
  for (let i = 0; i < 4; i++) k.lamp(...P(26 + i * 5, -145.6), h + 2.8, { color: 0xffc890, size: 0.3, power: 1.8 });
  // the ledge one storey lower: air-conditioners and vents in rows
  for (let i = 0; i < 12; i++)
    k.part(i % 3 ? 'vrf' : 'mushroom', ...P(6 + (i % 2) * 2, -146 - i * 2.6), 33.5, { a: F.a + PI / 2 });
  k.pipes([P(4, -140), P(4, -178)], 33.5, { w: 1.2 });
}
