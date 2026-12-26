// Arnoma Grand: a cream slab of 20 floors, small deep-set windows along the sides, deep balconies stacked either side of a blind strip on
// the street end; it stands straight on the dark flat roof of a low podium with a long white canopy in front.
import { frame, rim, whips } from './shape.js';
const { PI } = Math;
export default function (k) {
  k.take(57);
  const H = k.H,
    a = -0.163,
    Y = 78,
    f = frame(1129.3, 225.4, a),
    T = [f(-26.8, -8.2), f(-2.4, -8.2), f(-2.4, -11.2), f(26.8, -11.2), f(26.8, 10.2), f(-26.8, 10.2)]; // the eastern half is deeper
  k.style({
    name: 'ag-rooms',
    from: 'hotel-grid',
    bay: 2.15,
    floor: 3.35,
    corner: 0.5,
    crown: 1.4,
    side: 0.3,
    sill: 0.72,
    head: 0.42,
    recess: 0.42,
    round: 0.16,
    panes: [2, 1],
    mat: 'plaster',
    wall: 0xf4f0e4,
    trim: 0xe4decd,
    glass: 0x26343a,
    slab: [0.24, 0.12],
    joint: [0, 0],
    street: 'none',
    lit: 0.95,
    warm: 0.95,
    dirt: 0.4,
  });
  k.style({ name: 'ag-blind', from: 'blank-plaster', wall: 0xfaf7ee, joint: [0, 3.35], gap: 0.035, dirt: 0.4 });
  // deep shade behind white edges: from the street the end wall reads as two white combs
  k.style({ name: 'ag-end', from: 'condo-balcony', bay: 3.4, floor: 3.35, corner: 0, crown: 1.4, wall: 0xf4f1e6, trim: 0x4a4d4c, glass: 0x141d21, side: 0.12, slab: [0.3, 1.7], balcony: 1.7, rail: 'solid', railH: 0.95, relief: { ac: 0, laundry: 0, plants: 0.12 }, street: 'none', night: 'hotel', room: 'hotel', lit: 1.35, warm: 0.95, dirt: 0.3 }); // prettier-ignore
  k.style({ name: 'ag-foot', from: 'hotel-grid', bay: 3.6, floor: 4.6, ground: 6, wall: 0xe8dfcb, trim: 0x6a5a44, side: 0.5, sill: 0.5, head: 0.7, room: 'hotel', curtain: 0.5, lit: 1.3, warm: 0.92, street: 'lobby', streetBay: 3.6, crown: 1.4, dirt: 0.4 }); // prettier-ignore
  const u = (s, w) => f(s, w),
    L = 26.8,
    W = 10.2,
    y0 = 11,
    E = 11.2; // half depth of the eastern part on its south side
  // south and north sides, each with a blind core that stands half a metre proud
  const side = (x0, x1, w, seed) => k.wall([u(x0, w), u(x1, w)], y0, Y, 'ag-rooms', { up: true, seed });
  side(-L, -2.4, -8.2, 0.2);
  side(6.6, L, -E, 0.2);
  side(L, 5, W, 0.6);
  side(-3, -L, W, 0.6);
  for (const P of [
    [u(-2.4, -7.7), u(-2.4, -E - 0.7), u(6.6, -E - 0.7), u(6.6, -E + 0.5)],
    [u(5, W - 0.5), u(5, W + 0.6), u(-3, W + 0.6), u(-3, W - 0.5)],
  ])
    // prettier-ignore
    k.tower(P, y0, Y + 1.6, 'ag-blind', { up: true, blank: true, skip: [3], roof: { program: 'none', parapet: 0, surface: 'roof-white', beacons: false } });
  // street end: balcony, blind strip, balcony
  k.wall([u(-L, W), u(-L, 3)], y0, Y, 'ag-end', { up: true, seed: 0.4 });
  k.wall([u(-L, -3), u(-L, -8.2)], y0, Y, 'ag-end', { up: true, seed: 0.4 });
  k.tower([u(-L + 0.4, 3), u(-L - 1.8, 3), u(-L - 1.8, -3), u(-L + 0.4, -3)], y0, Y + 2.6, 'ag-blind', { up: true, blank: true, skip: [3], roof: { program: 'none', parapet: 0, surface: 'roof-white', beacons: false } }); // prettier-ignore
  k.wall([u(L, -E), u(L, W)], y0, Y, 'ag-end', { up: true, seed: 0.8 });
  // a thin warm line up either edge of the blind strip
  k.solid((b) => {
    const p = u(-L - 1.83, 0);
    b.at(p[0], p[1], a, y0 + 2).ink(0xffcf90, H.neon);
    for (const z of [-2.9, 2.9]) b.box(0, 0, z, 0.08, Y - y0 - 6, 0.12);
  });
  // ---- roof: one long well in a white frame near the street end, grey decks with plant behind ----
  k.roof(T, Y, { program: 'none', parapet: 1.2, surface: 'gy-roof-pale', beacons: false });
  const D = Y - 1.2;
  k.tower([u(-22.6, -4.4), u(-1.6, -4.4), u(-1.6, 7.6), u(-22.6, 7.6)], D, D + 2.6, 'ag-blind', { up: true, blank: true, relief: false, roof: { program: 'none', parapet: 2.2, surface: 'roof-dark', beacons: false } }); // prettier-ignore
  k.solid((b) => {
    // cross beams of the well, and the walkway between its two halves
    const p = u(-12.1, 1.6);
    b.at(p[0], p[1], a, D + 2)
      .ink(0xf2efe6, H.white)
      .box(0, 0, 0, 21, 0.4, 0.9);
    for (const x of [-7, 0, 7]) b.box(x, 0, 0, 0.4, 0.4, 12);
  });
  for (let i = 0; i < 12; i++) k.part('vrf', ...u(-20.4 + (i % 6) * 3, i < 6 ? -1.8 : 4.8), D + 0.5, { a });
  k.tower([u(9, -6.6), u(24.4, -6.6), u(24.4, 6.8), u(9, 6.8)], D, Y + 2.2, 'ag-blind', { up: true, blank: true, roof: { program: 'none', parapet: 0.9, surface: 'gy-roof', beacons: false } }); // prettier-ignore
  for (let i = 0; i < 4; i++) k.coolingCell(...u(11.4 + i * 3.4, -3.6), Y + 1.4, 2.8, { a, h: 3 });
  k.tank(...u(11, 2), Y + 1.4, 1.7, 2.8)
    .tank(...u(15, 2), Y + 1.4, 1.7, 2.8)
    .dish(...u(21, 1), Y + 1.4, 1.2);
  whips(k, ...u(21.6, 4.6), Y + 1.4, 8);
  k.pipes([u(0.6, -9.4), u(22, -9.4)], D, { w: 0.8 })
    .duct([u(1, -5), u(1, 7)], D, { w: 0.9 })
    .stairHut(...u(5, 5), D, { a });
  for (const p of T) k.beacon(p[0], p[1], Y + 0.1, { size: 0.7, period: 2.4, phase: 0.6 });
  // name on a frame along the southern roof edge, and at the top of the blind strip
  k.letters({ text: 'ARNOMA GRAND', wall: [u(-L, -7.3), u(-2.4, -7.3)], t: 0.5, h: Y, w: 21, high: 3, color: 0xffd48a });
  k.sign({
    text: 'ARNOMA',
    wall: [u(-L - 1.8, 3), u(-L - 1.8, -3)],
    t: 0.5,
    h: Y - 0.4,
    w: 5.6,
    high: 1.2,
    style: 'letters',
    color: 0xffdc9a,
    out: 0.1,
  });
  // ---- podium: one flat dark roof round the foot of the tower, wider on the north ----
  const g = frame(1127.7, 219.6, a),
    Z = 12.4,
    d = Z - 1,
    front = [g(-40.8, -9.4), g(39.4, -12.6), g(39.4, 17), g(-8.4, 17), g(-8.4, 25.2), g(-40.8, 25.2)],
    street = [front[5], front[0]];
  k.tower(front, 0, Z, 'ag-foot', { roof: { program: 'none', parapet: 1, surface: 'roof-dark', beacons: false } });
  rim(k, front, Z, 0.35, 0.3, 0xf4f1e8);
  k.poolDeck(...g(33, 5), d, { L: 18, W: 8, a: a + PI / 2, seed: 0.6 });
  // roof garden behind the street parapet, plant and stairs along the south, a kitchen exhaust on the north wing
  for (let i = 0; i < 20; i++) if (i % 5 !== 3) k.shrub(...g(-39.2 + (i % 2) * 1.1, -7.6 + i * 1.62), d, 1.2 + ((i * 7) % 4) * 0.2); // prettier-ignore
  for (let i = 0; i < 5; i++) (k.palm(...g(-36.6, -6 + i * 7), d, 4.6 + (i % 3) * 0.6), k.part('parasol', ...g(-33.4, -3 + i * 6.4), d, { color: 0xefe4cc })); // prettier-ignore
  k.plantRoom(...g(5, -9.6), d, { L: 6, W: 3.4, H: 3, a }).stairHut(...g(-4, -7.4), d, { a });
  for (let i = 0; i < 8; i++) k.part('vrf', ...g(-26 + i * 1.3, 22.6), d, { a });
  for (let i = 0; i < 2; i++) k.chiller(...g(-20 + i * 7.4, 19.4), d, { a, L: 6 });
  k.duct([g(-30, 16), g(-10, 16)], d, { w: 0.9 }).pipes([g(-38, 23.6), g(-11, 23.6)], d, { w: 0.8 });
  for (let i = 0; i < 5; i++) k.part(i % 2 ? 'mushroom' : 'hatch', ...g(-31 + i * 4.6, 13 + (i % 2) * 1.6), d, { s: 1.3 });
  k.solid((b) => {
    // canopy over the drive, a lit frame round the entrance
    b.at(...g(-41.9, 7.9), a, 0)
      .ink(0xf6f1e4, H.white)
      .box(-2.6, 5.6, 0, 4.6, 0.7, 30);
    b.ink(0xffd08a, H.neon).box(-4.95, 5.8, 0, 0.08, 0.2, 29.6);
    b.ink(0x43362a, H.metal).box(-4.36, 6.3, 0, 0.12, 1.45, 17); // dark board behind the name
    b.ink(0x67635c, H.steel);
    for (const z of [-13.6, -8.2, -2.8, 2.8, 8.2, 13.6]) b.rod([-4.2, 0, z], [-4.2, 5.6, z], 0.3, 0.3, 10);
    b.ink(0xffe2b0, H.lamp);
    for (const z of [-12, -8, -4, 0, 4, 8, 12]) b.box(-2.2, 5.52, z, 0.8, 0.08, 0.8);
  });
  for (const z of [-2, 8, 18]) k.glow(...g(-45, z), 9, 0xffc078, 1.9);
  k.sign({ text: 'ARNOMA GRAND BANGKOK', wall: street, t: 0.5, h: 6.36, w: 15, high: 1.25, style: 'letters', color: 0xffe0a4, out: 5.6 }); // prettier-ignore
  k.screen({ wall: street, t: 0.88, h: 7.2, w: 4.4, high: 4.4, power: 0.7 });
}
