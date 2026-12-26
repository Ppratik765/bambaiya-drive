// South of Ploenchit Road: the Athenee hotel and its office tower, the serviced towers of Soi Ruamrudee's back lanes and the older office blocks.
import { frame, rounded } from './plan.js';
import { canopy, trough } from './threshold.js';
const { PI } = Math;
// a landing pad with painted white lines: rings (radii) or a lattice inside a ring
export function pad(k, x, y, h, r, a, style, rings, lattice) {
  const C = k.U.circle(x, y, r, 44);
  k.tower(C, h, h + 0.7, 'coping', { blank: true, up: true, relief: false, roof: false });
  k.flat(C, h + 0.7, style, { a });
  for (const [q, w] of rings)
    k.ring(k.U.circle(x, y, q, 44), k.U.circle(x, y, q - w, 44), h + 0.76, 'coping', { tint: [1.4, 1.4, 1.36] });
  if (lattice)
    k.solid((b) => {
      b.at(x, y, a, h + 0.72).ink(0xefeee8, k.H.plain);
      const R = rings[0][0];
      for (let i = -lattice; i <= lattice; i++) {
        const d = (i * R) / (lattice + 1),
          l = 2 * Math.sqrt(R * R - d * d);
        b.box(0, 0, d, l, 0.05, 0.55).box(d, 0, 0, 0.55, 0.06, l);
      }
    });
  for (let i = 0; i < 12; i++) k.lamp(x + Math.cos(i * 0.5236) * r, y + Math.sin(i * 0.5236) * r, h + 0.95, { color: 0x7dff9a, size: 0.12, power: 1.4 }); // prettier-ignore
}
// ---- The Athenee: a pale hotel slab with round ends on a planted podium, and the office tower with the bowed western front ----
export function* athenee(k) {
  k.take(14);
  const at = frame(1834, -352, -0.1796),
        podH = 18,
    foot = rounded([[1801, -331, 9], [1833.7, -324.3, 16], [1935.7, -344.1], [1990.9, -354.8], [1981.3, -403.8], [1832, -375], [1798.4, -368.4, 9]].reverse(), 6); // prettier-ignore

  k.style({ name: 'at-podium', from: 'hotel-grid', bay: 4.2, floor: 4.6, corner: 0.8, crown: 1.6, side: 0.7, sill: 1, head: 0.5, recess: 0.35, mat: 'stone', wall: 0xd9cdb6, trim: 0xefe6d4, joint: [1.2, 0.6], ground: 7, street: 'lobby', streetBay: 6, lit: 0.9, warm: 0.95, dirt: 0.25 }); // prettier-ignore
  k.style({ name: 'at-stone', from: 'hotel-grid', bay: 3.9, floor: 3.2, corner: 0.6, crown: 0, side: 0.85, sill: 0.95, head: 0.45, recess: 0.2, mat: 'stone', wall: 0xddd5c6, trim: 0xefe9dc, joint: [1.3, 0.8], slab: [0.14, 0.12], fins: [0, 0, 0], balcony: 0, glass: 0x27333a, street: 'none', lit: 1.05, warm: 0.96, curtain: 0.7, dirt: 0.25 }); // prettier-ignore
  k.style({ name: 'at-dark', from: 'hotel-glass', bay: 2, floor: 3.2, corner: 0, crown: 0, side: 0.05, sill: 0.4, head: 0.1, glass: 0x141c22, wall: 0x222b30, trim: 0xcfcabd, slab: [0.22, 0.25], fins: [2, 0.08, 0.2], shine: 0.32, street: 'none', lit: 1.05, warm: 0.97 }); // prettier-ignore
  k.style({ name: 'at-balcony', from: 'at-dark', wall: 0xe8e2d4, spandrel: 'wall', slab: [0.5, 1.1], balcony: 1.1, rail: 'solid', railH: 0.9, sill: 0.1, trim: 0xf0ebdf }); // prettier-ignore
  k.tower(foot, 0, podH, 'at-podium', { roof: false, seed: 0.3 });
  k.flat(foot, podH - 0.8, 'roof-screed', { a: at.a });
  k.wall([...foot].reverse(), podH - 0.8, podH, 'coping', { closed: true, blank: true, up: true, relief: false });
  // slab: u along, v north; the dark western end is a half round, the eastern one smaller
  const W = 23,
    L = 57.5,
    plan = rounded([[0, 0, 5], [L, 0, 7], [L, W, 11], [0, W, 11.3]], 7), // prettier-ignore
    P = at.poly(plan),
    H1 = 77,
    H2 = 102,
    side = (y0, y1, s, o = {}) =>
      P.forEach((p, i) => {
        const [u, v] = plan[i],
          [u2] = plan[(i + 1) % P.length];

        // group the edges by the way they face
        o[i] =
          u < 1.6 || u2 < 1.6 ? s[1] : v > W - 0.1 && u > 20 && u2 > 8 ? s[0] : u > L - 6 && v > 7 ? s[1] : u < 12 ? s[1] : s[0];
      }) || o;
  k.tower(P, podH - 0.8, H1, 'at-stone', { roof: false, up: true, seed: 0.62, smooth: 30, styles: side(0, 0, ['at-stone', 'at-balcony']) }); // prettier-ignore
  k.tower(at.poly(rounded([[0.5, 0.7, 5], [L - 0.5, 0.7, 7], [L - 0.5, W - 0.7, 10.4], [0.5, W - 0.7, 10.7]], 7)), H1, H2 - 3, 'at-dark', { roof: false, up: true, seed: 0.62, smooth: 30 }); // prettier-ignore
  k.ring(
    P,
    at.poly(
      rounded(
        [
          [0.6, 0.6, 5],
          [L - 0.6, 0.6, 7],
          [L - 0.6, W - 0.6, 10.4],
          [0.6, W - 0.6, 10.7],
        ],
        7,
      ),
    ),
    H1,
    'coping',
  );
  // white cornice and roof
  k.wall(P, H2 - 3, H2, 'coping', { closed: true, blank: true, up: true, relief: false, tint: [1.4, 1.4, 1.36] });
  k.wall([...P].reverse(), H2 - 1.6, H2, 'coping', {
    closed: true,
    blank: true,
    up: true,
    relief: false,
    tint: [1.4, 1.4, 1.36],
  });
  k.flat(P, H2 - 1.6, 'roof-membrane', { a: at.a, tint: [0.92, 0.86, 0.8] });
  k.flat(P, H2 - 3, 'coping', { a: at.a, tint: [0.7, 0.7, 0.7] });
  pad(k, ...at(12.4, 11.6), H2 - 0.7, 9.6, at.a, 'pl-pad', [[8.6, 0.6]], 1);
  k.solid((q) => {
    q.at(...at(26.6, 11.5), at.a, H2 - 1.6)
      .ink(0xe9e8e2, k.H.white)
      .box(0, 0, 0, 0.7, 2.2, 21);
    q.at(...at(39, 6), at.a, H2 - 1.6)
      .ink(0xe4e3dc, k.H.white)
      .box(0, 0, 0, 24, 1.8, 0.6);
  });
  for (let i = 0; i < 4; i++)
    for (let j = 0; j < 2; j++) k.coolingTower(...at(31 + i * 4.4, 11.4 + j * 5.2), H2 - 1.6, 1.8, { h: 2.6 });
  k.plantRoom(...at(39, 3), H2 - 1.6, { L: 20, W: 3.6, H: 3, a: at.a, style: 'plant-metal' });
  k.mast(...at(52, 12), H2 - 1.6, 11);
  for (const [u, v] of [[1, 11], [L - 2, 3], [L - 3, W - 3]]) k.beacon(...at(u, v), H2 + 0.4, { size: 0.8, period: 1.9, phase: 0.4 }); // prettier-ignore
  k.sign({ text: 'THE ATHENEE HOTEL', wall: [at(12, 0), at(46, 0)], h: H2 - 1.5, w: 24, high: 2.1, style: 'letters', color: 0xffe6b8, out: 0.3 }); // prettier-ignore
  k.sign({ text: 'THE ATHENEE HOTEL', wall: [at(47, W), at(12, W)], h: H2 - 1.5, w: 24, high: 2.1, style: 'letters', color: 0xffe6b8, out: 0.3 }); // prettier-ignore
  yield;
  // ---- pool garden on the podium ----
  const g = podH - 0.8,
    pd = frame(1834, -352, -0.1796),
    blob = [[2, -19], [1, -11.5], [4, -9], [8, -10.8], [12, -13], [20, -13.6], [28, -13], [33, -11], [38.5, -12], [40, -16], [37, -19.4], [33, -22.8], [28, -26], [22.5, -26.6], [18, -22.6], [10, -20.6], [5, -21.4]].map(([u, v]) => [u, (v + 9) * 0.76 - 4.6]); // prettier-ignore
  k.flat(at.poly([[-2, -0.8], [L + 5, -0.8], [L + 4, -19.6], [-2, -19.4]]), g + 0.08, 'pl-deck', { a: at.a }); // prettier-ignore
  k.flat(pd.poly(blob).reverse(), g + 0.16, 'pool', { a: at.a, tint: [0.2, 0.26, 0.3] });
  k.ring(k.U.ccw(k.U.inset(k.U.ccw(pd.poly(blob)), -0.7)), k.U.ccw(pd.poly(blob)), g + 0.2, 'coping', {
    tint: [1.1, 1.05, 0.95],
  });
  for (const [u, v] of [
    [-1, -1.6],
    [9, -1.4],
    [20, -1.4],
    [31, -1.4],
    [43, -2],
    [51, -6],
    [49, -17],
    [0, -18],
    [-14, 0],
    [-14, -17],
  ]) {
    // prettier-ignore
    k.lamp(...at(u, v), g + 1.1, { color: 0xffc98a, size: 0.16, power: 1.5 });
    k.glow(...at(u, v), 5.5, 0xffc27c, 1.3, g + 0.25);
  }
  k.glow(...at(20, -11), 13, 0x3cc3d2, 2, g + 0.3).glow(...at(34, -11), 9, 0x3cc3d2, 1.8, g + 0.3);
  for (const [u, v, h] of [[46, -15, 6], [44, -5, 5.5], [-1, -17, 6.5], [9, -16.4, 6], [16, -19, 6.5], [50, -10, 7], [24, -5.4, 5], [0, -4, 6], [39, -18, 5]]) h ? k.palm(...at(u, v), g, h) : 0; // prettier-ignore
  for (let i = 0; i < 14; i++) {
    k.part('lounger', ...at(5 + i * 2.5, -2.4 + (i % 2) * 0.3), g + 0.1, { a: at.a + PI / 2, seed: (i * 0.37) % 1 });
    if (i % 3 === 0) k.part('parasol', ...at(6.2 + i * 2.5, -1.7), g + 0.1, { color: 0xf0e8d6 });
  }
  k.plantRoom(...at(-20, 4), g, { L: 9, W: 5, H: 3.4, a: at.a, style: 'plant-louvre' });
  k.duct([at(-24, 9), at(-12, 9), at(-12, 16)], g, { w: 1.1, h: 0.9 });
  k.solar(
    at.poly([
      [-26, -14],
      [-9, -14],
      [-9, -4],
      [-26, -4],
    ]),
    g,
    { a: at.a },
  );
  for (let i = 0; i < 5; i++) k.part('planter', ...at(-28 + i * 5, 8 - (i % 2) * 9), g, { a: at.a + i });
  k.garden(at.poly([[-30, -21.6], [58, -22.6], [58, -19.8], [-30, -18.6]]), g + 0.12, { grass: 'pl-lawn', trees: 0.03, shrubs: 0.4, seed: 0.7 }); // prettier-ignore
  k.garden(
    at.poly([
      [-6, -18],
      [-2.4, -18],
      [-2.4, 21],
      [-6, 21],
    ]),
    g + 0.1,
    { grass: 'pl-lawn', trees: 0.05, shrubs: 0.3, seed: 0.2 },
  );
  for (let i = 0; i < 7; i++) k.tree(1794.5 + (i % 2) * 2 - i * 0.9, -330 - i * 6, 0, 8 + (i % 3) * 2);
  yield;
  // ---- office tower ----
  const T = frame(1899.2, -386.6, -0.1886),
    len = 76,
    dep = 31.5;
  k.style({ name: 'at-tower', from: 'office-stone', bay: 2.7, floor: 3.95, corner: 0, crown: 0, side: 0.42, sill: 0.9, head: 0.3, recess: 0.35, mat: 'stone', wall: 0xdedad0, trim: 0xf0ede4, joint: [1.35, 0], slab: [0.1, 0.05], fins: [1, 0.55, 0.45], glass: 0x1f2b32, street: 'none', dirt: 0.22, lit: 1.05, warm: 0.4 }); // prettier-ignore
  k.style({ name: 'at-tower-foot', from: 'at-podium', ground: 9, floor: 9, crown: 2, bay: 5.4, side: 0.6, street: 'lobby' });
  k.style({ name: 'at-screen', from: 'blank-metal', wall: 0xeeede8, joint: [0.6, 0], dirt: 0.2 });
  // three shells, each shorter and further back from the bow
  const bow = (x, s = 0) => rounded([[x - 1.5, s, 6], [len - s, s], [len - s, dep - s], [x + 4, dep - s, 9], [x - 2.4, dep * 0.52, 14]], 8); // prettier-ignore
  k.tower(T.poly(bow(0, 0)), g, 111, 'at-tower', { up: true, seed: 0.81, smooth: 32, roof: { program: 'none', parapet: 1, surface: 'roof-white', beacons: false } }); // prettier-ignore
  k.tower(T.poly(bow(8, 1.2)), 110, 123, 'at-tower', { up: true, seed: 0.81, smooth: 32, roof: { program: 'none', parapet: 1, surface: 'roof-white', beacons: false } }); // prettier-ignore
  const top = T.poly(bow(16, 2.6));
  k.tower(top, 122, 134, 'at-tower', { up: true, seed: 0.81, smooth: 32, roof: { program: 'office', parapet: 1.2, surface: 'roof-membrane', keep: [[...T(45, 25.5), 26], [...T(45, 12), 27]], beacons: true } }); // prettier-ignore

  for (let i = 0; i < 6; i++) k.coolingTower(...T(30 + i * 6.3, 25), 132.8, 2.4, { h: 3 });
  // plant yard behind a white screen with a round western end, as the photo shows it
  const yard = rounded([[21, 5, 9], [68, 5, 2], [68, 21.5, 2], [21, 21.5, 7]], 6); // prettier-ignore
  k.wall(T.poly(yard), 132.8, 137.4, 'at-screen', { closed: true, blank: true, up: true, relief: false });
  k.wall([...T.poly(yard)].reverse(), 132.8, 137.4, 'at-screen', { closed: true, blank: true, up: true, relief: false });
  for (let i = 0; i < 3; i++) k.coolingCell(...T(34 + i * 7.4, 10), 132.8, 6.2, { a: T.a, h: 4.6 });
  k.plantRoom(...T(60, 13), 132.8, { L: 11, W: 9, H: 5.6, a: T.a, style: 'plant-concrete' });
  k.duct([T(28, 17), T(52, 17), T(52, 9)], 132.8, { w: 1.3, h: 1.1 }).pipes([T(26, 19.4), T(66, 19.4)], 132.8, { w: 1.1 });
  k.stairHut(...T(26, 9), 132.8, { a: T.a }).mast(...T(60, 13), 138.4, 9);
  for (let i = 0; i < 6; i++) {
    k.shrub(...T(1.8 + (i % 2) * 2, 7 + i * 3), 110, 1.4);
    k.lamp(...T(9 + (i % 2), 6 + i * 3.4), 112.6, { color: 0xffc98c, size: 0.18, power: 1.4 });
  }
  k.sign({ text: 'ATHENEE TOWER', wall: [T(26, 2.6), T(60, 2.6)], h: 131.4, w: 19, high: 2, style: 'letters', color: 0xffffff, out: 0.5 }); // prettier-ignore
  // porte cochere towards Wireless Road
  k.solid((q) => {
    const [x, y] = [1812, -323];
    q.at(x, y, 0.06, 5.6).ink(0xe8e0cd, k.H.white).box(0, 0, 0, 24, 0.6, 9).ink(0xffd9a0, k.H.lamp);
    for (let i = -4; i <= 4; i++) q.box(i * 2.6, -0.06, 0, 0.5, 0.06, 0.5);
    q.ink(0xcfc3aa, k.H.stone);
    for (const s of [-10, -3.4, 3.4, 10]) q.box(s, -5.6, 3.6, 0.8, 5.6, 0.8);
  });
  k.glow(1812, -322, 10, 0xffcf92, 1.9);
}
// ---- Grande Centre Point: white piers tied together by a white band every third floor ----
export function* point(k) {
  const b = k.take(91),
    at = frame(1724.4, -262.2, -0.168);
  k.style({ name: 'gp-grid', from: 'hotel-grid', bay: 3.5, floor: 3.2, corner: 0.4, crown: 0, side: 0.5, sill: 0.7, head: 0.3, recess: 0.3, mat: 'plaster', wall: 0xf0eee7, trim: 0xf8f6f0, slab: [0.12, 0.1], fins: [1, 0.45, 0.5], spandrel: 'trim', glass: 0x232f35, street: 'none', lit: 1.1, warm: 0.95, dirt: 0.3 }); // prettier-ignore
  k.style({ name: 'gp-foot', from: 'mall-panels', wall: 0xcfc4ae, mat: 'stone', joint: [1.4, 0.7], bay: 5.6, floor: 4.6, ground: 6, crown: 1, street: 'mixed', warm: 0.85, dirt: 0.3 }); // prettier-ignore
  const T = at.poly([
    [1, 3],
    [29, 3],
    [29, 45],
    [1, 45],
  ]);
  k.tower(b.foot, 0, 18, 'gp-foot', { roof: { program: 'garden', parapet: 1.1, surface: 'pl-deck', keep: [[...at(15, 24), 27]], beacons: false }, seed: 0.2 }); // prettier-ignore
  k.poolDeck(...at(33.2, 30), 17.2, { L: 20, W: 5.4, a: at.a + PI / 2 });
  k.tower(T, 17, 97, 'gp-grid', { up: true, seed: 0.15, roof: false });
  const bandAt = [];
  for (let y = 26.6; y < 97; y += 9.6) bandAt.push(y);
  k.solid((q) => {
    q.at(...at(15, 24), at.a, 0).ink(0xf0ede4, k.H.plain);
    for (const y of bandAt) for (const [x, z, l, w] of [[0, -21.35, 29.4, 0.7], [0, 21.35, 29.4, 0.7], [-14.35, 0, 0.7, 42], [14.35, 0, 0.7, 42]]) q.box(x, y, z, l, 0.75, w); // prettier-ignore
  });
  const C = at.poly([
    [2.4, 4.4],
    [27.6, 4.4],
    [27.6, 43.6],
    [2.4, 43.6],
  ]);
  k.flat(T, 96.4, 'roof-white', { a: at.a });
  k.tower(C, 96.4, 103, 'gp-grid', { up: true, seed: 0.15, roof: { program: 'hotel', parapet: 1.2, surface: 'roof-white', beacons: true, keep: [[...at(15, 24), 7]] } }); // prettier-ignore
  k.plantRoom(...at(15, 24), 101.8, { L: 11, W: 9, H: 5.4, a: at.a, style: 'plant-concrete', tint: [1.3, 1.28, 1.2] });
  k.fence(T, 96.4, { glass: true });
  k.sign({ text: 'GRANDE CENTRE POINT', wall: [at(2.4, 36), at(2.4, 12)], h: 101.4, w: 20, high: 1.9, style: 'letters', color: 0xffe2ae, out: 0.3 }); // prettier-ignore
  yield;
}
// ---- white serviced residence: stone foot, fine balcony lines, stepped crown with an open frame ----
export function* residence(k) {
  k.take(118);
  const at = frame(1715.4, -315.8, -0.168);
  k.style({ name: 'or-foot', from: 'hotel-grid', bay: 4, floor: 4.4, ground: 6.4, corner: 1, crown: 1.4, side: 1, sill: 0.8, head: 0.7, recess: 0.45, mat: 'stone', wall: 0xe5e0d4, trim: 0xf6f2e8, joint: [1.3, 0.55], slab: [0.3, 0.3], street: 'lobby', streetBay: 4, lit: 0.95, warm: 0.97 }); // prettier-ignore
  k.style({ name: 'or-white', from: 'condo-white', bay: 4, floor: 3.4, corner: 0.9, crown: 0, side: 0.9, sill: 0.3, head: 0.4, recess: 0.3, wall: 0xeeebe3, trim: 0xfaf8f2, slab: [0.3, 0.75], balcony: 0.75, rail: 'bars', glass: 0x2a343a, street: 'none', lit: 0.85, warm: 0.93, dirt: 0.28, relief: { ac: 0, cage: 0, awning: 0, laundry: 0, dish: 0, hood: 0, plants: 0.12 } }); // prettier-ignore
  k.style({ name: 'or-side', from: 'or-white', bay: 2.4, side: 0.55, sill: 0.9, slab: [0.16, 0.18], balcony: 0, rail: 'none' });
  const sq = (d, u1 = 23.8, v1 = 37) =>
      at.poly([
        [d, d],
        [u1 - d, d],
        [u1 - d, v1 - d],
        [d, v1 - d],
      ]),
    st = { 0: 'or-white', 1: 'or-side', 2: 'or-white', 3: 'or-side' };
  k.tower(sq(0), 0, 15, 'or-foot', { roof: { program: 'none', parapet: 0.6, beacons: false }, seed: 0.7 });
  k.tower(sq(0.5), 14.4, 84, 'or-white', { up: true, seed: 0.7, styles: st, roof: { program: 'none', parapet: 1, surface: 'roof-white', beacons: false } }); // prettier-ignore
  k.tower(sq(2.1), 83, 101, 'or-white', { up: true, seed: 0.7, styles: st, roof: { program: 'office', parapet: 1.1, surface: 'roof-white', beacons: true, keep: [[...at(12, 22), 9]] } }); // prettier-ignore
  k.tower(at.poly([[5, 13], [19, 13], [19, 31], [5, 31]]), 99.8, 107, 'or-side', { up: true, seed: 0.7, roof: { program: 'plain', parapet: 0.8, surface: 'roof-white', beacons: false } }); // prettier-ignore
  k.solid((q) => {
    // open white frame over the south-eastern corner, cornices at every step
    q.at(...at(18, 6), at.a, 0).ink(0xf3f1ea, k.H.plain);
    for (const [x, z] of [
      [-3.4, -3.4],
      [3.4, -3.4],
      [3.4, 3.4],
      [-3.4, 3.4],
    ])
      q.box(x, 99.8, z, 0.7, 6.6, 0.7);
    for (const z of [-3.4, 3.4]) q.box(0, 106.2, z, 7.5, 0.8, 0.9).box(z, 106.2, 0, 0.9, 0.8, 7.5);
    q.at(...at(11.9, 18.5), at.a, 0);
    for (const [y, l, w] of [
      [14.8, 24.8, 38],
      [83.6, 24, 37.2],
      [100.6, 20.8, 34],
    ]) {
      for (const s of [-1, 1]) q.box(0, y, (s * w) / 2, l + 0.7, 0.55, 0.8).box((s * l) / 2, y, 0, 0.8, 0.55, w - 0.7);
    }
  });
  k.lamp(...at(12, 12.6), 104, { color: 0xffcf96, size: 0.3, power: 2 });
  // eastern wing and the gate pavilion with its grey hipped roof
  k.style({ name: 'or-wing', from: 'or-foot', ground: 5, floor: 4 });
  k.tower(at.poly([[29, 1.8], [35.4, 1.8], [35.4, 38], [29, 38]]), 0, 13, 'or-wing', { roof: { program: 'plain', parapet: 0.9, surface: 'pl-deck', beacons: false } }); // prettier-ignore
  const [gx, gy] = [1756, -329];
  hip(k, frame(gx, gy, -0.168), 17, 10, 5, 3.4, 'or-wing', [0x8b9196, 0]);
  k.glow(1744, -322, 9, 0xffd2a0, 1.6);
  yield;
}
// a small house with a hipped roof, centred on its frame. roof: [colour]
export function hip(k, at, L, W, h, rise, style, [tile], over = 0.9) {
  k.tower(
    at.poly([
      [-L / 2, -W / 2],
      [L / 2, -W / 2],
      [L / 2, W / 2],
      [-L / 2, W / 2],
    ]),
    0,
    h,
    style,
    { roof: false },
  );
  const l = L / 2 + over,
    w = W / 2 + over,
    r = Math.max(l - w, 0.3);
  k.solid((q) => {
    const [x, y] = at(0, 0);
    q.at(x, y, at.a, h - 0.15).ink(tile, k.H.tile);
    const A = [
        [-l, 0, w],
        [l, 0, w],
        [l, 0, -w],
        [-l, 0, -w],
      ].map((p) => q.P(...p)),
      R = [q.P(-r, rise, 0), q.P(r, rise, 0)];
    q.quad(A[0], A[1], R[1], R[0]);
    q.quad(A[2], A[3], R[0], R[1]);
    q.tri(A[1], A[2], R[1]);
    q.tri(A[3], A[0], R[0]);
    q.ink(0xcfc8ba, k.H.plain).quad(A[3], A[2], A[1], A[0]);
  });
}
// ---- the stepped office block on Ploenchit Road: white sun shelves to the west, dark glass above, helipad on top ----
export function* stepped(k) {
  k.take(44);
  const at = frame(1599.3, -173.4, -0.1885);
  k.style({ name: 'st-shelf', from: 'office-bands', bay: 3.6, floor: 3.7, corner: 0.5, crown: 0.8, side: 0.18, sill: 1.1, head: 0.2, recess: 0.5, mat: 'concrete', wall: 0xe3e1da, trim: 0xefede7, slab: [0.55, 1.1], fins: [1, 0.25, 0.8], street: 'shop', ground: 5, lit: 0.95, warm: 0.4, dirt: 0.5 }); // prettier-ignore
  k.style({ name: 'st-punch', from: 'office-stone', bay: 2.6, floor: 3.7, corner: 0.4, crown: 0.8, side: 0.7, sill: 0.8, head: 0.4, recess: 0.35, wall: 0x9c9b96, trim: 0x85847f, glass: 0x141a1e, ground: 5, street: 'mixed', lit: 0.95, warm: 0.4, dirt: 0.5 }); // prettier-ignore
  k.style({ name: 'st-dark', from: 'office-dark', bay: 2.4, floor: 3.7, corner: 0.2, crown: 1.6, glass: 0x11181c, wall: 0x20272b, trim: 0x565f63, fins: [1, 0.35, 0.5], street: 'none', lit: 1, warm: 0.5 }); // prettier-ignore
  k.style({ name: 'st-blank', from: 'blank-concrete', wall: 0xd6d1c4, joint: [3.6, 1.8] });
  const base = rounded(
      [
        [0, 0],
        [50.7, 0],
        [50.7, 67.9],
        [0, 67.9, 13],
      ],
      7,
    ),
    B = at.poly(base),
    o = { up: true, seed: 0.37 };
  // west front: shelves on the southern two thirds, punched windows round the corner
  const [sw, se, ne, ...nw] = B;
  k.wall([at(0, 39), sw], 0, 30, 'st-shelf', { seed: 0.37 });
  k.wall([...nw, at(0, 39)], 0, 30, 'st-punch', { seed: 0.37 });
  k.wall([ne, nw[0]], 0, 30, 'st-punch', { seed: 0.37 });
  k.wall([sw, se], 0, 30, 'st-blank', { blank: true });
  k.wall([se, ne], 0, 30, 'st-punch', { seed: 0.37, up: true });
  k.roof(B, 30, { program: 'office', parapet: 1.1, surface: 'roof-screed', beacons: false, keep: [[...at(24, 40), 30]] });
  k.tower(at.poly([[0.1, 18], [8.2, 18], [8.2, 54], [0.1, 54]]), 28.9, 39, 'st-punch', { ...o, roof: { program: 'small', parapet: 0.9, surface: 'roof-screed', beacons: false } }); // prettier-ignore
  k.tower(at.poly([[8.2, 15], [16.2, 15], [16.2, 61], [8.2, 61]]), 28.9, 47, 'st-punch', { ...o, roof: { program: 'plain', parapet: 0.9, surface: 'roof-screed', beacons: false } }); // prettier-ignore
  const top = at.poly([
    [16.2, 14],
    [48.4, 14],
    [49, 62],
    [44, 64],
    [38, 65.2],
    [32, 65.3],
    [26, 64.4],
    [20.6, 62.6],
    [16.2, 60.4],
  ]);
  k.tower(top, 28.9, 76, 'st-dark', { ...o, styles: { 0: 'st-dark' }, roof: { program: 'none', parapet: 1.4, surface: 'roof-screed', beacons: true } }); // prettier-ignore
  k.solid((q) => {
    // pale rim round the crown
    q.at(0, 0, 0, 0).ink(0xe2dfd6, k.H.plain);
    top.forEach((p, i) => {
      const r = top[(i + 1) % top.length],
        l = Math.hypot(r[0] - p[0], r[1] - p[1]),
        a = Math.atan2(r[1] - p[1], r[0] - p[0]);
      q.at((p[0] + r[0]) / 2, (p[1] + r[1]) / 2, a, 74.4).box(0, 0, 0, l + 0.4, 1.7, 0.9);
    });
  });
  pad(k, ...at(36.8, 51), 74.7, 11, at.a, 'pl-pad-red', [
    [10.6, 0.5],
    [4.2, 0.9],
  ]);
  for (let i = 0; i < 3; i++)
    for (let j = 0; j < 2; j++) k.coolingTower(...at(34 + i * 5, 23 + j * 6.4), 74.7, 2.3, { h: 3.2, color: 0xe6e4dc });
  k.fence(
    at.poly([
      [30.6, 18.6],
      [47.4, 18.6],
      [47.4, 34],
      [30.6, 34],
      [30.6, 18.6],
    ]),
    74.6,
    { H: 2.6, color: 0xc9c7c0 },
  );
  k.plantRoom(...at(22, 24), 74.6, { L: 8, W: 12, H: 4.6, a: at.a, style: 'plant-concrete' });
  k.stairHut(...at(20.5, 42), 74.6, { a: at.a }).tank(...at(21, 34), 74.6, 1.5, 3);
  // glass roof over the doors on Ploenchit Road
  canopy(k, ne, nw[0], { h: 4.5, deep: 3.2, from: 0.3, to: 0.72, posts: false });
  yield;
}
// ---- dark glass slab that steps up to the east ----
export function* steps(k) {
  k.take(184);
  const at = frame(1595.2, -248, -0.188);
  k.style({ name: 'sp-glass', from: 'office-dark', bay: 1.8, floor: 3.5, corner: 0, crown: 0.6, glass: 0x0f171b, wall: 0x161d20, trim: 0x3d474b, slab: [0.2, 0.15], fins: [2, 0.07, 0.15], street: 'none', night: 'flat', room: 'flat', curtain: 0.5, lit: 0.95, warm: 0.8 }); // prettier-ignore
  k.style({ name: 'sp-pale', from: 'condo-white', bay: 2.4, floor: 3.5, corner: 0.1, crown: 0.6, wall: 0xdcdad3, slab: [0.25, 0.9], balcony: 0.9, rail: 'glass', street: 'none', lit: 0.8 }); // prettier-ignore
  k.style({ name: 'sp-foot', from: 'office-stone', bay: 3.4, floor: 3.6, ground: 5, wall: 0x6e716f, street: 'lobby', lit: 0.8 });
  k.tower(k.b(184).foot, 0, 14, 'sp-foot', { roof: { program: 'garden', parapet: 1, surface: 'pl-deck', keep: [[...at(20, 17), 20]], beacons: false }, seed: 0.5 }); // prettier-ignore
  const o = { up: true, seed: 0.5 };
  // a string of little white balconies climbs the south-western corner
  k.tower(at.poly([[0.2, 5], [3, 5], [3, 8], [0.2, 8]]), 13, 69.6, 'sp-pale', { ...o, roof: { program: 'none', parapet: 0.4, beacons: false } }); // prettier-ignore
  for (const [u0, u1, v0, v1, z, st, pr] of [
    [1.2, 10.4, 6, 25.6, 69, {}, 'small'],
    [10.4, 21.6, 5, 26, 80, { 0: 'sp-glass' }, 'condo'],
    [21.6, 38.4, 5.6, 25.8, 92, { 0: 'sp-glass' }, 'condo'],
  ]) k.tower(at.poly([[u0, v0], [u1, v0], [u1, v1], [u0, v1]]), 13, z, 'sp-glass', { ...o, styles: st, roof: { program: pr, parapet: 1.1, surface: z > 90 ? 'roof-white' : 'roof-screed', beacons: z > 90 } }); // prettier-ignore
  k.tower(at.poly([[24.2, 4.3], [27, 4.3], [27, 5.7], [24.2, 5.7]]), 13, 93.4, 'blank-plaster', { up: true, blank: true, tint: [1.3, 1.3, 1.28], roof: { program: 'none', parapet: 0, beacons: false } }); // prettier-ignore
  yield;
}
