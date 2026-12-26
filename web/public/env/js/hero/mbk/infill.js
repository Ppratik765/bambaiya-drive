// Houses, sheds and car shelters that the footprints lack or have wrong. They were read off the two satellite views: those lean opposite ways,
// so the shift of a roof from one to the other gives its height.
import { frame, pitched, plain, tree, band } from './plan.js';
import { home } from './lanes.js';
const { PI } = Math;
export function infill(k) {
  workshops(k);
  pressHouse(k);
  roofCourt(k);
  rows(k);
  yards(k);
  pier(k);
}
const slab = (k, Q, h, style, surface, seed, program = 'none') =>
  k.tower(Q, 0, h, style, { seed, roof: { ...plain, program, seed, parapet: 0.8, surface } });
// 135: three bays of old pale sheet side by side behind the big office, a dark shed on its east side and a rain tree between the two
function workshops(k) {
  k.take(135);
  const F = frame(-66.2, 351.2, -0.139),
    r = k.U.rnd(4.4),
    bay = 28 / 3,
    H = 9.9;
  k.tower(F.box(0, 0, 28, 38), 0, H, 'ln-raw', { seed: 0.35, tint: [1.08, 1.06, 1.02], roof: false });
  k.solid((b) => {
    for (let i = 0; i < 3; i++) {
      F.pen(b, bay * (i + 0.5), 19, H, PI / 2).ink([0xa19f97, 0x98968e, 0xa6a39a][i], k.H.sheet);
      pitched(b, 38, bay, 0.95, { over: 0.2, gable: [0xb9b5a9, k.H.plain] });
      // sheets that were changed or have rusted
      for (let j = 0; j < 7; j++) {
        const x = r.in(-18, 14),
          l = r.in(1.2, 4),
          s = r.is(0.5) ? 1 : -1,
          y = (z) => 0.95 * (1 - z / (bay / 2)) + 0.03,
          [lo, hi] = [4.5, r.in(0.4, 2.4)];
        b.ink(r.pick([0xb9b7ae, 0x8b8379, 0x7f7a70, 0xc4c2b8]), k.H.sheet);
        const Q = [b.P(x, y(lo), lo * s), b.P(x + l, y(lo), lo * s), b.P(x + l, y(hi), hi * s), b.P(x, y(hi), hi * s)];
        b.quad(...(s > 0 ? Q : Q.reverse()), null, [[0, 0], [l, 0], [l, 4], [0, 4]]); // prettier-ignore
      }
    }
    for (const v of [0, bay, 2 * bay, 28]) F.pen(b, v, 19, H - 0.1, PI / 2).ink(0xe2e0d6, k.H.steel).box(0, 0, 0, 38.4, 0.22, v % 28 ? 0.7 : 0.35); // prettier-ignore
  });
  for (let i = 0; i < 9; i++) k.part('turbine', ...F.P(bay * ((i % 3) + 0.5), 6 + Math.floor(i / 3) * 13), H + 0.9, { s: 1.3 });
  slab(k, F.box(28.6, 3, 37, 13), 4.4, 'ln-raw', 'roof-dark', 0.21);
  slab(k, F.box(28.6, 27, 38, 36.6), 4, 'ln-raw', 'roof-dark', 0.83);
  tree(k, ...F.P(32.5, 20), 14);
  tree(k, ...F.P(36.6, 17), 9);
  tree(k, ...F.P(37.6, 24), 10);
}
// 605: a white house with a sheet roof on the lane; 450: a deep block under a dark flat roof
function pressHouse(k) {
  k.take(605);
  const F = frame(-68.7, 452.3, -0.145);
  k.tower(F.box(0, 0, 13.3, 12.4), 0, 13.4, 'ln-white', { seed: 0.57, roof: false });
  k.solid((b) => {
    F.pen(b, 6.65, 6.2, 13.3).ink(0xa9aaa5, k.H.sheet);
    pitched(b, 13.3, 12.4, 1.4, { over: 0.35, gable: [0xe9e7de, k.H.plain] });
    b.ink(0xe9e7de, k.H.white);
    for (const s of [1, -1]) b.box(0, -0.15, 6.6 * s, 14.2, 0.5, 0.3).box(6.95 * s, -0.15, 0, 0.3, 0.5, 13);
  });
  // 450 has air outlets in rows on its eastern half
  slab(k, k.take(450).foot, 12.4, 'ln-flats', 'roof-dark', 0.66, 'small');
  const E = frame(-89.8, 390.6, -0.088);
  for (let i = 0; i < 12; i++)
    k.part(i % 4 ? 'mushroom' : 'vrf', ...E.P(15 + (i % 6) * 1.8, 3 + Math.floor(i / 6) * 4.6), 11.6, { a: E.a });
  k.solid((b) => E.pen(b, 13, 5.7, 11.6, PI / 2).ink(0xc9c7bd, k.H.white).box(0, 0, 0, 11, 1.1, 0.3)); // prettier-ignore
}
// 427: a flat roof with a sunk court, white walls on two of its sides
function roofCourt(k) {
  k.take(427);
  const F = frame(-20, 366.1, -0.137),
    d = 13.7;
  slab(k, F.box(0, 0, 22, 14.8), 14.5, 'ln-flats', 'roof-screed', 0.49);
  k.flat(F.box(9.8, 2.6, 20.8, 11.8), d + 0.06, 'roof-dark');
  k.solid((b) => {
    b.ink(0xefeee7, k.H.white);
    F.pen(b, 9.5, 7.2, d, PI / 2).box(0, 0, 0, 9.8, 1.7, 0.5);
    F.pen(b, 15.2, 12.1, d).box(0, 0, 0, 11.8, 1.7, 0.5);
  });
  k.stairHut(...F.P(4, 11), d, { a: F.a }).tank(...F.P(3, 4), d, 0.9);
  for (let i = 0; i < 7; i++) k.shrub(...F.P(11 + i * 1.5, 3.2), d, 1.1);
}
// two rows of shophouses that face each other across a lane east of the inn; the roofs are white, grey and rust in turn
function rows(k) {
  const unit = (id, foot, h, edges) =>
    k.auto(
      { id, name: '', kind: 'shophouse', h, floors: 0, foot, holes: [], edges, listed: 0, towers: [], block: k.name },
      { sign: false },
    );
  const N = frame(-92.3, 376.2, -0.12);
  unit(9001, N.box(0, 0, 10.8, 11.3), 10.6, '1200');
  unit(9002, N.box(11, 0, 15.4, 11.3), 9.8, '1202');
  slab(k, N.box(15.6, 0, 27, 11.3), 11.5, 'ln-white', 'roof-white', 0.14, 'small');
  unit(9003, frame(-85, 360.8, -0.12).box(0, 0, 19.8, 10.8), 8.6, '0210');
  // the inn on the corner and its neighbour have white roofs too
  slab(k, k.take(655).foot, 9.7, 'ln-flats', 'roof-white', 0.27, 'small');
  slab(k, k.take(855).foot, 9, 'ln-flats', 'roof-white', 0.93);
  // west of the hotel with the leaning screen: a white house with a dark gate, a shed, and the white houses by the old lane's bend
  slab(k, frame(-170.9, 419.6, -0.13).box(0, 0, 6.7, 9.2), 8.4, 'ln-white', 'roof-white', 0.77, 'small');
  slab(k, frame(-161.6, 424, -0.13).box(0, 0, 5.6, 5.4), 4.1, 'ln-raw', 'roof-screed', 0.12);
  slab(k, k.take(960).foot, 13.6, 'ln-white', 'roof-white', 0.61, 'small');
  slab(k, k.take(1166).foot, 7.7, 'ln-white', 'roof-white', 0.42);
  slab(k, k.take(803).foot, 3.9, 'ln-raw', 'roof-dark', 0.18);
  slab(k, k.take(829).foot, 14.6, 'ln-flats', 'roof-membrane', 0.71, 'small');
  // a hipped house in the garden behind the white terraces
  home(k, { id: 9004, h: 7.6, area: 187, foot: frame(-206.2, 345.5, -0.15).box(0, 0, 16.6, 11.6) }, 0x6b655f);
  // two low shops and a walled terrace at the foot of that hotel
  slab(k, frame(-138, 368.8, -0.11).box(0, 0, 9, 7.6), 5.4, 'ln-white', 'roof-membrane', 0.52);
  slab(k, frame(-128.8, 367.8, -0.11).box(0, 0, 8.6, 7.4), 5, 'ln-raw', 'roof-membrane', 0.9);
}
// car ports, a bicycle shelter by the gate and the covered drive beside the white slab
function yards(k) {
  k.solid((b) => {
    const port = (x, y, a, L, W, h, top, face = 0xe9e8e0) => {
      b.at(x, y, a, h).ink(top, k.H.sheet).box(0, 0, 0, L, 0.14, W);
      b.ink(face, k.H.white);
      for (const s of [1, -1]) b.box(0, -0.12, (W / 2) * s, L, 0.3, 0.14).box((L / 2) * s, -0.12, 0, 0.14, 0.3, W);
      b.ink(0xb9bab4, k.H.steel);
      const n = Math.max(1, Math.round(L / 4.5));
      for (let i = 0; i <= n; i++)
        for (const s of [1, -1]) b.box((L / 2 - 0.3) * ((2 * i) / n - 1), -h, (W / 2 - 0.3) * s, 0.12, h, 0.12);
    };
    port(-130.2, 359.6, 1.42, 11.6, 5.4, 2.7, 0xe6e5dd);
    port(-236.6, 357.6, 1.42, 9.8, 5.4, 4.7, 0xe4e3db);
    port(5, 428.1, -0.16, 25, 4.8, 2.7, 0x4b4f50);
    band(b, [-6.6, 429], [17.2, 425.2], 2.7, 0.5, 0.7);
    port(-52.6, 478.6, 1.4, 27, 4.4, 4.2, 0xe8e7df);
    // lattice of white steel over the way in to the garden houses
    b.at(-247.4, 448, -0.14, 0).ink(0xe9e8e1, k.H.white);
    for (const x of [-3.4, 3.4]) for (const z of [-4.6, 4.6]) b.box(x, 0, z, 0.25, 7.6, 0.25);
    for (const x of [-3.4, 0, 3.4]) b.box(x, 7.3, 0, 0.2, 0.35, 10);
    for (let i = 0; i < 12; i++) b.box(0, 7.65, -4.9 + i * 0.89, 7.6, 0.12, 0.32);
    // stair box on the roof of 325
    b.at(-224.7, 358.2, -0.15, 6).ink(0xe6e4da, k.H.white).box(0, 0, 0, 3.8, 6.6, 3.6);
  });
  for (let i = 0; i < 6; i++) k.lamp(-55.2 + i * 0.66, 468 + i * 4.4, 3.9, { color: 0xfff0d2, size: 0.18, power: 1.5 });
}
// the boat landing at the bridge: a long pale roof on posts over a planked deck, open to the canal
function pier(k) {
  const a = -0.045,
    [x, y] = [0.4, 519];
  k.solid((b) => {
    b.at(x, y, a, 0.1).ink(0x8f8a7e, k.H.concrete).box(0, 0, 0, 36, 0.2, 3.6);
    b.ink(0xc9c8bf, k.H.sheet).box(-4.6, 3.35, 0, 27, 0.14, 4.2).ink(0x8d8f8c, k.H.sheet).box(13.6, 3.25, 0, 9, 0.14, 4);
    b.ink(0x3f6f96, k.H.steel).box(0, 3.1, 2.05, 36, 0.3, 0.12).box(0, 3.1, -2.05, 36, 0.3, 0.12);
    b.ink(0xb4b6b0, k.H.steel);
    for (let i = 0; i < 9; i++) b.box(-17.2 + i * 4.3, 0.2, 1.6, 0.14, 3.1, 0.14);
    for (let i = 0; i < 6; i++) b.box(-14 + i * 5.6, 0.62, 1.2, 2.6, 0.08, 0.45).box(-14 + i * 5.6, 0.2, 1.2, 0.1, 0.42, 0.4);
    // old tyres along the quay
    b.ink(0x1a1b1c, k.H.plain);
    for (let i = 0; i < 12; i++) b.box(-16.5 + i * 3, -0.3, -1.95, 0.9, 0.7, 0.22);
  });
  k.sign({ text: 'HUA CHANG BRIDGE PIER', th: 'ท่าเรือสะพานหัวช้าง', wall: [[13, 520.6], [0, 521.2]], h: 3.6, w: 10, high: 1.4, style: 'lightbox', color: 0xffffff, bg: 0x1f4f86 }); // prettier-ignore
  for (let i = 0; i < 6; i++) k.lamp(x - 14.4 + i * 5.7, y + 0.6 - i * 0.26, 3, { color: 0xeaf4ff, size: 0.2, power: 1.7 }).glow(x - 14.4 + i * 5.7, y, 4.5, 0xe4efff, 1.1, 0.34); // prettier-ignore
}
