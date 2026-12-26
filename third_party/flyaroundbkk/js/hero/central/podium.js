// The tall western block: convention centre with its swept west front, the hotel's podium with its louvred car park screens,
// the hall under the solar roof, and the pool terraces round the foot of the hotel tower.
import { line, run, band, slab, sheet, scatter, TILT, cos, sin, PI, hypot, lerp } from './lib.js';
import { backs, backStyles } from './backs.js';
const CC = 85, // roof of the convention block
  STRIP = 81, // ledge along the hotel podium
  POOL = 88, // pool terraces
  HALL = 77, // hall with the solar roof
  NORTH = 72.5; // terrace along the north front
export function podiumStyles(k) {
  // white aluminium panels, still fairly clean
  k.style({
    name: 'cc-white',
    from: 'blank-metal',
    wall: 0xdedcd3,
    joint: [2.75, 1.6],
    gap: 0.03,
    dirt: 0.36,
    rough: 0.72,
    vary: 0.06,
  });
  k.style({ name: 'cc-grey', from: 'blank-metal', wall: 0x6d7274, joint: [1.6, 3.2], gap: 0.025, dirt: 0.3, rough: 0.42 });
  k.style({ name: 'cc-stone', from: 'blank-concrete', wall: 0xb9b7af, joint: [3.2, 1.6], dirt: 0.6, vary: 0.1 });
  // white blades in front of the car park floors
  k.style({
    name: 'cc-blades',
    bay: 6.4,
    floor: 2.6,
    corner: 0.3,
    crown: 0.3,
    side: 0.12,
    sill: 1.55,
    head: 0.12,
    recess: 0.6,
    panes: [1, 1],
    frame: 0,
    mullion: 0,
    mat: 'metal',
    wall: 0xe6e4dc,
    trim: 0xe6e4dc,
    joint: [3.2, 0],
    glass: 0x111416,
    shine: 0,
    slab: [0.16, 0.34],
    night: 'all',
    room: 'park',
    depth: 14,
    lit: 0.5,
    warm: 0.3,
    dirt: 0.45,
  });
  // long dark bands of glass between the white ledges
  k.style({
    name: 'cc-ribbon',
    from: 'office-dark',
    bay: 1.6,
    floor: 4.3,
    corner: 0,
    crown: 0,
    sill: 0.5,
    head: 0.15,
    wall: 0x242b2f,
    glass: 0x1c272d,
    trim: 0x5d6568,
    shine: 0.26,
    fins: [4, 0.14, 0.3],
    slab: [0.3, 0.08],
    street: 'none',
    night: 'hotel',
    room: 'lobby',
    roomBays: 5,
    lit: 1.25,
    warm: 0.82,
    curtain: 0.2,
  });
  k.style({
    name: 'cc-louvre',
    from: 'plant-louvre',
    bay: 3.2,
    floor: 4.6,
    wall: 0x8d9293,
    trim: 0xa7abaa,
    glass: 0x1c2022,
    dirt: 0.3,
  });
  k.style({ name: 'cc-moss', mat: 'grass', wall: 0x6e6644, dirt: 0 });
  // open terrace between two ledges: planting and lamps behind a low rail
  k.style({ name: 'cc-terrace', from: 'cc-ribbon', bay: 3.2, floor: 8, sill: 0.05, head: 0.9, recess: 2.4, side: 0.18, panes: [2, 2], night: 'all', lit: 0.75, warm: 0.95, rail: 'glass', fins: [0, 0, 0], relief: { plants: 0.9 } }); // prettier-ignore
  k.style({ name: 'cc-slot', from: 'cc-ribbon', bay: 3.2, floor: 4.6, recess: 1.2, side: 0.06, sill: 0.25, panes: [2, 1], lit: 1.4, fins: [0, 0, 0], warm: 0.9 }); // prettier-ignore
  // one tall window to a floor on the stair at the corner
  k.style({
    name: 'cc-stair',
    from: 'cc-white',
    bay: 4.6,
    floor: 6.9,
    corner: 0.3,
    side: 0.45,
    sill: 1.5,
    head: 1.6,
    recess: 0.35,
    panes: [2, 2],
    glass: 0x20292d,
    night: 'all',
    room: 'office',
    lit: 0.55,
    warm: 0.35,
    shine: 0.15,
  });
  // the north front: dark glass and louvres in a frame of floors
  k.style({
    name: 'cc-north',
    bay: 3.4,
    floor: 4.35,
    corner: 0.4,
    crown: 0.6,
    side: 0.1,
    sill: 1.3,
    head: 0.3,
    recess: 0.3,
    panes: [2, 1],
    mat: 'metal',
    wall: 0x4a5154,
    trim: 0x70777a,
    joint: [1.7, 0],
    spandrel: 'louvre',
    glass: 0x1b2327,
    shine: 0.16,
    slab: [0.35, 0.3],
    night: 'hotel',
    room: 'office',
    lit: 0.62,
    warm: 0.6,
    dirt: 0.4,
    street: 'park',
    ground: 6,
    streetBay: 8.5,
  });
  backStyles(k);
}
export function podium(k) {
  k.step(() => westFront(k));
  k.step(() => conventionRoof(k));
  k.step(() => hotelFoot(k));
  k.step(() => hall(k));
  k.step(() => terraces(k));
  backs(k);
}
// ---- the west front of the convention centre ----
const W = line([819, 325], [803.5, 219]);
function westFront(k) {
  const S = line([803.5, 219], [850, 212.8]),
    seed = 0.43;
  k.wall([W(0), W(101.4)], 0, CC, 'cc-white', { seed, blank: true });
  k.wall([W(101.4), W(W.L)], 0, CC, 'cc-stair', { seed, up: true });
  k.wall([S(0), S(S.L)], 0, CC, 'cc-white', { seed: 0.2, blank: true, tint: [0.93, 0.93, 0.93], dirt: 0.12 });
  // grey fields either side of the swell
  k.wall([W(4.6, 0.08), W(20, 0.08)], 24, 80.5, 'cc-grey', { blank: true, up: true });
  k.wall([W(83, 0.08), W(100.6, 0.08)], 23, 80.5, 'cc-grey', { blank: true, up: true });
  k.solid((b) => {
    b.ink(0x3b4042, k.H.steel);
    slab(b, W, 4.4, 4.75, 24, 80.6, -0.2, 0.18);
    slab(b, W, 100.4, 100.8, 23, 80.6, -0.2, 0.18);
    // shadow joints of the big panels, 11 m apart, and the long recessed panel over the vehicle entrance
    b.ink(0x4d5152, k.H.plain);
    for (const u of [9.4, 20.4, 31.4, 42.3, 64.4, 75.3, 86.3, 97.3]) slab(b, W, u - 0.14, u + 0.14, 6.5, u < 21 || u > 83 ? 23 : 37, -0.3, 0.05);
    slab(b, W, 28, 74.5, 27.6, 28, -0.3, 0.07);
    slab(b, W, 28, 74.5, 20.6, 21, -0.3, 0.07);
    b.ink(0xe9e7df, k.H.white);
    slab(b, W, 27.7, 74.8, 28, 28.5, -0.3, 0.55);
    slab(b, W, 27.7, 74.8, 20.1, 20.6, -0.3, 0.55);
  }); // prettier-ignore
  k.wall([W(47.6, 0.12), W(58.4, 0.12)], 7.2, 18, 'plant-louvre', { up: true, seed: 0.3 });
  // the swell: five floors that bow out over the road, each with its white ledge
  const bow = (u) => 7.6 * (1 - ((u - 53) / 48.5) ** 2),
    arc = (u0, u1, o, n = 26) => run(n, (t) => W(lerp(u0, u1, t), Math.max(0.1, bow(lerp(u0, u1, t)) + o))),
    level = [[48, 13, 88], [55.4, 12, 90], [63.6, 10, 91], [73, 7.6, 95.5], [82, 5, 100.6]]; // prettier-ignore
  const kind = ['cc-ribbon', 'cc-terrace', 'cc-ribbon', 'cc-ribbon'];
  for (let i = 0; i < 4; i++) {
    const [y, a, c] = level[i],
      top = level[i + 1][0];
    k.wall(arc(a, c, -0.9), y + 0.9, top, kind[i], { up: true, seed: 0.13 + i * 0.21, relief: undefined });
  }
  k.solid((b) => {
    level.forEach(([y, a, c], i) => {
      b.at(0, 0, 0, 0).ink(0xeae8e1, k.H.white);
      band(b, arc(a - 0.5, c + 0.5, -0.2), y, 1.4, i === 4 ? 1.1 : 0.8);
    });
    // white underside of the swell
    b.ink(0xb9b8b2, k.H.white);
    const P = arc(13, 88, -0.6);
    for (let i = 0; i < P.length - 1; i++) {
      const t = (q, j) => {
        const u = lerp(13, 88, j / (P.length - 1)),
          w = W(u, 0.05);
        return b.P(w[0], 44.4, -w[1]);
      };
      const o = (p) => b.P(p[0], 48.05, -p[1]);
      b.quad(t(0, i + 1), t(0, i), o(P[i]), o(P[i + 1]));
    }
    // sloping glass over the foyers, from the parapet down to the outer ledge
    const n = 32,
      G = arc(5, 100.6, -0.7, n);
    for (let i = 0; i < n; i++) {
      const w0 = W(lerp(5, 100.6, i / n), 0.02),
        w1 = W(lerp(5, 100.6, (i + 1) / n), 0.02),
        q = [b.P(G[i][0], 82.9, -G[i][1]), b.P(G[i + 1][0], 82.9, -G[i + 1][1]), b.P(w1[0], 85.2, -w1[1]), b.P(w0[0], 85.2, -w0[1])], // prettier-ignore
        d = hypot(w0[0] - G[i][0], w0[1] - G[i][1]);
      b.ink(0x46565c, k.H.glass).quad(...q);
      if (d > 0.6) b.ink(i % 2 ? 0xbfc2c0 : 0xf0eee8, k.H.white).rod([G[i][0], 83, -G[i][1]], [w0[0], 85.3, -w0[1]], i % 2 ? 0.09 : 0.2, undefined, 4); // prettier-ignore
    }
  });
  // light that washes the ledges after dark, and the glow of the foyers under their glass
  k.solid((b) => {
    b.at(0, 0, 0, 0);
    level.forEach(([y, a, c], i) => {
      b.ink(i === 4 ? 0xffd9a4 : 0xf2d4a6, k.H.neon);
      band(b, arc(a, c, -1.28), y - 0.12, 0.12, 0.1, { inner: false, under: true });
      band(b, arc(a - 0.4, c + 0.4, 0.55), y + 0.1, 0.12, 0.26, { inner: false });
    });
  });
  for (let i = 0; i < 12; i++) {
    const u = 12 + i * 7.4;
    k.glow(...W(u, bow(u) - 2), 5.5, 0xffc887, 0.9, 82.6);
  }
  // drop-off below: a white canopy on columns over the lane, dark openings of the car park behind it
  k.wall([W(0, 0.1), W(101, 0.1)], 0, 6.2, 'cc-drive', { seed: 0.9 });
  k.solid((b) => {
    b.ink(0xe8e6de, k.H.white);
    slab(b, W, 27.5, 75, 6.1, 6.9, 0, 8.6);
    b.ink(0xc3c2bb, k.H.white);
    slab(b, W, 27.8, 74.7, 5.95, 6.1, 0.2, 8.3);
    b.ink(0xffe2b8, k.H.lamp);
    for (let i = 0; i < 14; i++) for (const o of [2.4, 6]) slab(b, W, 29.5 + i * 3.35, 30.3 + i * 3.35, 5.9, 5.96, o, o + 0.8);
    b.ink(0x8d9294, k.H.steel);
    for (let i = 0; i < 8; i++) {
      const [x, y] = W(30 + i * 6.1, 7.7);
      b.at(x, y, 0, 0).loft([[0.3, 0], [0.24, 6]], 12);
    }
    slab(b, W, 2, 101, 6.2, 6.6, -0.1, 0.9);
  }); // prettier-ignore
  for (let i = 0; i < 5; i++) k.glow(...W(33 + i * 9, 4), 6.5, 0xffd9a0, 1.5);
  // floodlights at the feet of the plain walls
  k.wash(W(28, 0.6), W(74.5, 0.6), 28.6, 17, { step: 5.8, color: 0xffd9ae, power: 1.3 });
  k.wash(W(5.6, 0.3), W(19.4, 0.3), 24, 40, { step: 3.4, color: 0xcfe0ff, power: 1.2 });
  k.wash(W(84, 0.3), W(99.8, 0.3), 23.2, 40, { step: 3.9, color: 0xcfe0ff, power: 1.2 });
  k.wash(S(3, 0.2), S(S.L - 3, 0.2), 12, 60, { step: 6.8, color: 0xffd9ae, power: 1.1 });
  k.solid((b) => {
    // slim white blades over the grey fields, and the shadow joints of the southern wall
    b.ink(0xdedcd4, k.H.white);
    for (let u = 7.2; u < 19.8; u += 2.6) slab(b, W, u, u + 0.22, 24.4, 80.2, 0, 0.7);
    for (let u = 85.6; u < 100; u += 2.6) slab(b, W, u, u + 0.22, 23.4, 80.2, 0, 0.7);
    b.ink(0x4d5152, k.H.plain);
    for (let i = 1; i < 6; i++) slab(b, S, i * 7.8 - 0.1, i * 7.8 + 0.1, 12, 84, -0.2, 0.05);
    for (const y of [28, 44, 60]) slab(b, S, 0.4, S.L - 0.4, y, y + 0.2, -0.2, 0.05);
  });
  k.sign({
    style: 'letters',
    text: 'CONVENTION CENTRE',
    at: [...S(23, 0.1), 74],
    face: 187.8,
    w: 34,
    high: 3.2,
    color: 0xfff1d8,
  });
}
// ---- its roof: air handling along the south edge, a sunken plant court under solar panels, a lawn with a lit path ----
function conventionRoof(k) {
  const P = [[803.5, 219], [850, 212.8], [856.5, 262], [861.8, 300], [862, 319.2], [854, 316], [845, 315], [836, 315.8], [828, 318], [819, 325]], // prettier-ignore
    d = CC - 1.1,
    a = TILT,
    court = k.U.rect(834.5, 256, 27, 22.5, a),
    lawn = [[812.5, 273], [853, 267.5], [857, 296], [853, 303], [836, 304.5], [822, 306.5], [817, 303]]; // prettier-ignore
  k.roof(P, CC, {
    program: 'none',
    parapet: 1.1,
    surface: 'roof-gravel',
    thick: 0.7,
    holes: [court],
    beacons: false,
    seed: 0.37,
  });
  k.wall([...court].reverse(), d - 4, d, 'cc-stone', { closed: true, up: true, blank: true, relief: false });
  k.flat(court, d - 4, 'roof-dark');
  k.ring(k.U.rect(834.5, 256, 28.2, 23.7, a), court, d + 0.3, 'coping');
  const at = (u, w) => [834.5 + cos(a) * u - sin(a) * w, 256 + sin(a) * u + cos(a) * w];
  // five rows of panels on a frame across the court
  k.solid((b) => {
    b.ink(0xc9ccca, k.H.steel);
    for (let i = 0; i < 6; i++) b.at(...at(-12 + i * 4.8, 0), a, d - 0.4).box(0, 0, 0, 0.22, 0.3, 22.4);
  });
  for (let r = 0; r < 5; r++)
    for (let i = 0; i < 6; i++) k.part('solar', ...at(-11 + i * 4.15, 9 - r * 4.4), d - 0.1, { a, size: [4, 1.2, 3.2] });
  for (let i = 0; i < 4; i++) k.chiller(...at(-8 + i * 5.6, -4), d - 4, { a: a + PI / 2, L: 5.4 });
  for (const [u, w, L] of [[-9, 5, 6], [0, 7, 9]]) k.plantRoom(...at(u, w), d - 4, { L, W: 4, H: 3.2, a }); // prettier-ignore
  k.solar(k.U.rect(815.2, 257.5, 5.2, 20, a), d + 0.05, { a: a + PI / 2, pitch: 2.4 });
  // five bays of air handlers between white fins
  const f = line([806, 224.6], [850.2, 218.8]);
  k.solid((b) => {
    b.ink(0xdcdad2, k.H.white);
    for (let i = 0; i < 6; i++) slab(b, f, 0.6 + i * 8.6, 1 + i * 8.6, d, d + 3.4, -5.2, 5.2);
    slab(b, f, 0.6, 44, d + 3.1, d + 3.4, -5.2, -4.7);
    slab(b, f, 0.6, 44, d + 3.1, d + 3.4, 4.7, 5.2);
    b.ink(0x9ba1a2, k.H.steel);
    for (let i = 0; i < 5; i++) slab(b, f, 1 + i * 8.6, 9.2 + i * 8.6, d + 2.9, d + 3.05, -0.3, 0.3);
  });
  for (let i = 0; i < 5; i++) {
    const u = 5 + i * 8.6;
    k.chiller(...f(u, 2.2), d, { a: f.a, L: 6.6, W: 2.4, H: 2.2 });
    k.coolingCell(...f(u - 2, -2.5), d, 3, { a: f.a, h: 2.7 }).coolingCell(...f(u + 1.6, -2.5), d, 3, { a: f.a, h: 2.7 });
    if (i % 2) k.part('mushroom', ...f(u + 3.6, -3), d, { s: 1.6 });
  }
  k.garden(lawn, d + 0.12, { trees: 0.003, shrubs: 0.045, seed: 0.71, tall: [2.5, 4], grass: 'cc-moss' });
  k.solid((b) => {
    b.at(0, 0, 0, 0).ink(0xb9b5aa, k.H.concrete);
    band(b, lawn, d, 0.5, 0.32, { closed: true, under: false });
  });
  k.flat([[822.6, 304.5], [825.2, 304.2], [821.4, 273.2], [818.8, 273.6]].reverse(), d + 0.16, 'paving'); // prettier-ignore
  for (let i = 0; i < 8; i++)
    k.lamp(lerp(826.2, 822.6, i / 7), lerp(303, 275.4, i / 7), d + 0.8, { color: 0xffdca8, size: 0.16, power: 1.6 });
  k.duct([at(16.5, -10), at(16.5, 8), at(21, 8)], d, { w: 1.4 }).duct([[846, 236], [853, 235]], d, { w: 1.1 }); // prettier-ignore
  k.stairHut(849.5, 233, d, { a }).stairHut(810, 236.5, d, { a, L: 4.4 }).plantRoom(842, 236.4, d, { L: 7, W: 4.4, H: 3.4, a });
  k.dish(812, 241, d, 1.5).dish(816.4, 240, d, 1.1);
  scatter(P, 34, [[834.5, 256, 19], [828, 221, 26], [842, 236.4, 6], [835, 288, 22], [849.5, 233, 4], [810, 236.5, 4], [838, 310, 9], [852, 311, 9]], 31, (x, y, r) => {
    k.part(r.pick(['mushroom', 'turbine', 'hatch', 'vrf']), x, y, d, { a, s: r.in(0.9, 1.5) });
    return 2.2;
  }, 1.6); // prettier-ignore
  for (const p of [P[0], P[1], P[9]]) k.beacon(p[0], p[1], CC, { period: 1.6 });
}
// ---- the hotel's foot: louvred car park screens in white frames left and right of the tower, dark lobbies above them ----
function hotelFoot(k) {
  const f = line([829.4, 401.4], [816.3, 323.3]),
    seed = 0.62;
  // the plain volume behind, notched where the round tower comes down
  k.wall([f(0), f(31, 0)], 0, STRIP, 'cc-grey', { seed, blank: true });
  k.wall([f(48.6), f(74.6)], 0, STRIP, 'cc-grey', { seed, blank: true });
  k.wall([f(74.6), f(f.L)], 0, STRIP, 'cc-white', { seed, blank: true });
  k.wall([f(1, 0.2), f(30, 0.2)], 0, 8, 'cc-drive', { seed });
  k.wall([f(50, 0.2), f(72, 0.2)], 0, 11, 'cc-drive', { seed });
  k.wall([f(2.2, 1.1), f(21, 1.1)], 8.6, 51, 'cc-blades', { up: true, seed: 0.33 });
  k.wall([f(25.2, 0.8), f(30.4, 0.8)], 11, 62, 'cc-blades', { up: true, seed: 0.83 });
  k.wall([f(50.4, 1.1), f(69.4, 1.1)], 17, 58, 'cc-blades', { up: true, seed: 0.35 });
  k.wall([f(2.2, 0.15), f(21, 0.15)], 51.5, 57, 'cc-slot', { up: true, seed: 0.5 });
  k.wall([f(8, 0.15), f(24.6, 0.15)], 60.4, 66.4, 'cc-slot', { up: true, seed: 0.51 });
  k.wall([f(50.4, 0.15), f(71, 0.15)], 65, 79, 'cc-slot', { up: true, seed: 0.52 });
  k.wall([f(1.4, 0.15), f(30, 0.15)], 74, 80, 'cc-slot', { up: true, seed: 0.53 });
  k.solid((b) => {
    b.ink(0xeae8e1, k.H.white);
    const beam = (u0, u1, y0, y1, o = 1.7) => slab(b, f, u0, u1, y0, y1, -0.4, o);
    beam(1.2, 21.6, 7.6, 8.8);
    beam(1.2, 21.6, 57, 60.2, 2);
    beam(7.4, 25, 66.6, 74, 1.5);
    beam(1.2, 2.2, 8.8, 57, 1.5);
    beam(20.8, 21.8, 8.8, 57, 1.5);
    beam(24.6, 30.8, 62, 64.5, 1.6);
    beam(24.6, 30.8, 10, 11.2, 1.6);
    beam(49.6, 71.4, 11, 14.4, 1.9);
    beam(49.6, 71.4, 61.6, 64.8, 2);
    beam(49.6, 71.4, 79, 81.6, 2);
    beam(49.6, 50.5, 14.4, 61.6, 1.5);
    beam(69.3, 70.2, 14.4, 61.6, 1.5);
    beam(0, 30.6, 79.6, 81.4, 0.9);
    beam(-0.9, 0.7, 7.6, 81.4, 1.2); // white fin up the north-western corner
    beam(-0.9, 5, 5.2, 7.6, 2.4);
    b.ink(0xcfcdc6, k.H.white);
    beam(59.6, 60, 17, 58, 1.35);
    b.ink(0x8d9294, k.H.steel);
    beam(71.4, 71.8, 0, 81, 0.5);
    for (const u of [4, 11, 18, 52, 59, 66]) {
      const [x, y] = f(u, 1.2);
      b.at(x, y, 0, 0).loft(
        [
          [0.42, 0],
          [0.42, u < 30 ? 7.6 : 11],
        ],
        12,
      );
    }
    b.ink(0xffdfb0, k.H.neon);
    slab(b, f, 2.2, 20.8, 56.9, 57, 1.1, 1.3);
    slab(b, f, 50.4, 71, 78.9, 79, 1.1, 1.3);
    slab(b, f, 50.4, 71, 61.4, 61.6, 1.4, 1.6);
  });
  // slatted pergola over the ledge behind the front, seen as dark and light stripes from above
  const strip = [[816.3, 323.3], [821.2, 322.2], [829.4, 352], [828, 372], [833, 399], [833.5, 401.8], [829.4, 401.4], [824.2, 370.7], [821, 350.4], [819.4, 341.3]]; // prettier-ignore
  k.flat(strip, STRIP - 0.6, 'roof-screed');
  k.solid((b) => {
    b.ink(0xdedcd4, k.H.white);
    for (let i = 0; i < 5; i++) {
      slab(b, f, 1.5, 29, STRIP + 2.2, STRIP + 2.55, -1.4 - i * 1.35, -0.9 - i * 1.35);
      slab(b, f, 50, 76, STRIP + 2.2, STRIP + 2.55, -1.4 - i * 1.1, -1 - i * 1.1);
    }
    b.ink(0xa2a7a8, k.H.steel);
    for (let i = 0; i < 6; i++) {
      slab(b, f, 2 + i * 5.4, 2.2 + i * 5.4, STRIP - 0.6, STRIP + 2.2, -1.3, -1.1);
      slab(b, f, 2 + i * 5.4, 2.2 + i * 5.4, STRIP + 2, STRIP + 2.2, -7.6, -0.9);
      slab(b, f, 50.4 + i * 5, 50.6 + i * 5, STRIP + 2, STRIP + 2.2, -6, -0.9);
    }
  });
  for (let i = 0; i < 8; i++) k.shrub(...f(3 + i * 3.4, -0.7), STRIP, 1.3);
  for (let i = 0; i < 6; i++) k.shrub(...f(52 + i * 3.6, -0.7), STRIP, 1.2);
  // the ground in front: hotel arrival under the tower
  for (const u of [6, 14, 56, 66]) k.glow(...f(u, 5), 6, 0xffcf95, 1.3);
  // ---- north front, from the hall's corner to the hotel ----
  const n = line([940.6, 388.3], [829.4, 401.4]);
  k.wall([n(0), n(80)], 0, NORTH, 'cc-north', { seed: 0.12 });
  k.wall([n(80), n(n.L)], 0, STRIP, 'cc-north', { seed: 0.12 });
  k.solid((b) => {
    b.ink(0xc3c4bf, k.H.white);
    for (const [u, w] of [[17, 1.6], [34, 1.6], [53, 1.6], [80.6, 1.2], [88, 1.2], [98, 1.2], [110.8, 1.6]]) slab(b, n, u - w / 2, u + w / 2, 0, u > 79 ? STRIP : NORTH, -0.2, 0.9);
    for (const [y, h] of [[52, 1.5], [60.8, 2.2], [70.6, 2]]) slab(b, n, 0.4, 79.8, y, y + h, -0.2, 0.75);
    slab(b, n, 79.8, n.L, STRIP - 1.2, STRIP + 0.2, -0.3, 0.75);
    slab(b, n, 0, n.L, 5.6, 6.3, -0.2, 1.5);
  }); // prettier-ignore
  k.wall([n(18, 0.35), n(79, 0.35)], 53.6, 60.7, 'cc-slot', { up: true, seed: 0.2 });
  k.wall([n(18, 0.35), n(79, 0.35)], 63.2, 70.4, 'cc-slot', { up: true, seed: 0.24 });
}
// ---- the hall: white walls over the mall's roofs, twenty-two rows of solar modules on top ----
function hall(k) {
  const P = [[861.8, 303.2], [929, 294.4], [939.4, 377.4], [873.4, 386.2], [866.4, 362], [863, 346]], // prettier-ignore
    d = HALL - 1,
    a = -0.128;
  k.wall([P[2], P[3], P[4], P[5], P[0]], 70, HALL, 'cc-white', { blank: true, up: true });
  k.roof(P, HALL, { program: 'none', parapet: 1, thick: 0.9, surface: 'roof-membrane', beacons: false, seed: 0.66 });
  // module rows run north to south; the west side steps back round the hotel
  const c = cos(a),
    s = sin(a),
    O = [900.8, 340.4],
    at = (u, w) => [O[0] + c * u - s * w, O[1] + s * u + c * w];
  for (let i = 0; i < 22; i++) {
    const u = -30.6 + i * 2.92;
    for (let j = 0; j < 9; j++) {
      const w = -28.4 + j * 8.05 + (j > 3 ? 1.6 : 0),
        q = at(u, w);
      if (!k.U.insideP(P, ...q) || k.U.edgeDist(P, ...q) < 1.2 || hypot(q[0] - 851, q[1] - 356) < 24) continue;
      if (w > 24 && u < -8) continue;
      k.part('solar', ...q, d + 0.25, { a: a + PI / 2, size: [3.98, 0.7, 2.3] });
    }
  }
  k.solid((b) => {
    b.at(...at(1, 4.6), a, d)
      .ink(0xd8d8d2, k.H.white)
      .box(0, 0, 0, 62, 0.7, 1.3);
    b.at(...at(1, 4.6), a, d + 1.6)
      .ink(0x9ca2a3, k.H.steel)
      .box(0, 0, 0.5, 62, 0.05, 0.05)
      .box(0, 0, -0.5, 62, 0.05, 0.05);
    // trough along the south edge, and the frame round the roof
    const f = line([864, 311.8], [930.6, 303]);
    b.ink(0xcac9c2, k.H.white);
    slab(b, f, 0, f.L, d, d + 1.7, -0.2, 0.2);
    slab(b, f, 0, f.L, d, d + 1.7, 7.4, 7.7);
  });
  // a continuous row of condensers in the trough
  const f = line([864, 311.8], [930.6, 303]);
  for (let i = 0; i < 13; i++) {
    k.chiller(...f(4 + i * 4.9, 2.4), d, { a: f.a + PI / 2, L: 3.6, W: 2, H: 2 });
    if (i % 4 !== 2) k.coolingCell(...f(6.3 + i * 4.9, 5.4), d, 2.2, { a: f.a, h: 1.9 });
  }
  k.pipes([f(1, 6.6), f(66, 6.6)], d, { w: 0.9 });
  for (const p of [P[1], P[2]]) k.beacon(p[0], p[1], HALL);
  // terrace along the north front with two slanting white beams that carry its roof
  const T = [[873.2, 386.4], [939.5, 377.7], [940.8, 388.3], [873, 396.3]], // prettier-ignore
    t = NORTH - 1.1;
  k.roof(T, NORTH, { program: 'none', parapet: 1.1, surface: 'paving', beacons: false, seed: 0.2 });
  k.garden([[880, 387.4], [911, 383.4], [912, 389.6], [880.6, 393.5]], t + 0.15, { trees: 0.03, shrubs: 0.35, seed: 0.3, tall: [3, 5] }); // prettier-ignore
  k.solid((b) => {
    b.at(0, 0, 0, 0).ink(0xf0eee8, k.H.white);
    for (const x of [889, 903]) band(b, [[x, 385], [x - 6, 396.8]], (i) => (i ? NORTH + 0.4 : HALL + 0.4), 2.6, 0.9); // prettier-ignore
    band(b, [[911, 386.6], [932, 383.8]], t + 2.8, 3.2, 0.3); // prettier-ignore
    b.ink(0x9ca2a3, k.H.steel);
    for (let i = 0; i < 5; i++) b.rod([912 + i * 4.8, t, -386.4 + i * 0.6], [912 + i * 4.8, t + 2.8, -386.4 + i * 0.6], 0.08, 0.08, 6);
  }); // prettier-ignore
  for (let i = 0; i < 6; i++) k.part('lounger', 915 + i * 3, 381.8 - i * 0.4, t, { a: 1.4 });
  k.plantRoom(934.6, 382.6, t, { L: 5, W: 5, H: 4, a });
}
// ---- pool terraces round the tower, behind a white rim that swings out in an arc to the south and to the north ----
function terraces(k) {
  const south = [[821.2, 322.2], [825, 319.6], [829.6, 317.6], [835, 316.1], [841, 315.2], [847, 315.1], [853, 315.9], [858, 317.4], [862, 319.4]], // prettier-ignore
    north = [[873.2, 392.8], [868, 396.6], [862.5, 399.4], [856, 401.5], [849, 402.4], [842, 402], [836.5, 400.8], [833.2, 399.4]], // prettier-ignore
    P = [...south, [863, 346], [866.4, 362], [873.4, 386.2], ...north, [828.4, 372], [829.4, 351]], // prettier-ignore
    d = POOL,
    H = k.H;
  k.tower(P, 70, d + 0.05, 'cc-white', { blank: true, up: true, roof: false, seed: 0.77 });
  // swimming pool against the southern rim, dark blue, with a shelf to sit on
  const pool = [[831, 319.6], [836.5, 318.1], [842, 317.3], [848, 317.2], [853, 318.1], [856.2, 319.2], [856.6, 328.6], [851.6, 328.4], [846, 325.2], [839, 322.8], [831, 321.6]]; // prettier-ignore
  k.flat(P, d + 0.05, 'cw-terrace', { holes: [pool] });
  k.wall([...pool].reverse(), d - 1.2, d + 0.05, 'cw-pooltile', { closed: true, up: true, blank: true, relief: false });
  k.flat(pool, d - 0.12, 'cw-pool');
  k.solid((b) => {
    b.at(0, 0, 0, 0).ink(0xf1efe9, H.white);
    band(b, south, d - 1.2, 2.3, 2.3);
    band(b, north, d - 1.2, 2.1, 2.3);
    band(b, [[821.2, 322.2], [829.4, 351]], d - 1.2, 2.6, 2.3); // prettier-ignore
    band(b, [[828.4, 372], [833.2, 399.4]], d - 1.2, 2.8, 2.3); // prettier-ignore
    band(b, [[862, 319.4], [863, 341]], d - 0.6, 1.3, 1.7); // prettier-ignore
    band(b, [[873.2, 392.8], [869, 383]], d - 0.6, 1.8, 1.7); // prettier-ignore
    b.ink(0xe5e1d6, H.stone);
    band(b, pool, d, 0.6, 0.12, { closed: true, under: false });
    // the white sail over the way from the lift lobby to the pool
    b.ink(0xf5f3ee, H.white);
    const s = [[836.5, 344.6, 6.6], [853.5, 345.4, 6.6], [843.4, 332.8, 3.4]]; // prettier-ignore
    const v = s.map((p) => b.P(p[0], d + p[2], -p[1])),
      m = b.P(844.2, d + 4.6, -341.4);
    for (let i = 0; i < 3; i++) b.tri(v[i], m, v[(i + 1) % 3]);
    b.ink(0xa5aaab, H.steel).rod([843.4, d, -332.8], [843.4, d + 3.5, -332.8], 0.12, 0.09, 8);
    // two round-ended white roofs on the north side, one stepped below the other, over the restaurant
    const roof = (cx, cy, L, r, y) => {
      const a = TILT,
        c = cos(a),
        q = sin(a),
        Q = [[-L, -r], [L - r, -r], ...run(8, (t) => [L - r + sin(t * PI) * r, -cos(t * PI) * r]), [-L, r]].map(([u, w]) => [cx + c * u - q * w, cy + q * u + c * w]); // prettier-ignore
      b.at(0, 0, 0, 0).ink(0xeceae3, H.white);
      sheet(b, Q, y + 0.5);
      b.ink(0xd8d6ce, H.white);
      sheet(b, Q, y);
      band(b, Q, y, 0.5, 0.55, { closed: true });
      return Q;
    };
    const Q = [roof(850.6, 391, 12.6, 5.6, d + 4.4), roof(853, 377.6, 14, 6.6, d + 5.6)];
    b.ink(0xffd9a2, H.neon);
    for (const q of Q) band(b, q.map((p) => p), d + (q === Q[0] ? 4.2 : 5.4), 0.3, 0.12, { closed: true, inner: false }); // prettier-ignore
  });
  k.tower(k.U.rect(849.4, 391.2, 19, 7.6, TILT), d, d + 4.4, 'cg-bar', { roof: false, seed: 0.4 });
  k.tower(k.U.rect(851.6, 377.8, 21, 9.4, TILT), d, d + 5.6, 'cg-bar', { roof: false, seed: 0.6 });
  for (const [x, y] of [
    [834, 337],
    [836.2, 336],
    [845, 331.6],
    [855.2, 331.6],
    [842, 326.4],
    [837, 325.2],
    [833, 331],
    [850.6, 332.4],
  ]) {
    // prettier-ignore
    k.part('parasol', x, y, d + 0.05, { color: 0xf4f2ea, s: 1.15 });
    k.part('lounger', x - 1, y - 1.2, d + 0.05, { a: 1.5 }).part('lounger', x + 1.1, y - 1.2, d + 0.05, { a: 1.5 });
  }
  for (const [x, y, h] of [[826, 326, 6], [829, 334, 6.8], [831, 341, 5.4], [859, 325, 5.6], [860, 334, 6.6], [859, 341, 5], [840, 397.6, 4.4], [866, 391, 4.6], [836.6, 393, 4.2], [857, 398, 4]]) k.palm(x, y, d, h); // prettier-ignore
  north.slice(1).forEach(([x, y], i) => {
    for (const t of [0.2, 0.7]) {
      const q = north[Math.max(0, i)];
      k.shrub(lerp(x, q[0], t) - (x - 851) * 0.09, lerp(y, q[1], t) - 2.6, d, 1.5 + ((i * 7) % 3) * 0.3);
    }
  });
  for (let i = 0; i < 14; i++) k.shrub(824 + i * 0.42, 324.5 + i * 1.5, d, 1.1);
  k.glow(844, 322, 13, 0x2fa9d8, 2, d + 0.2);
  for (let i = 0; i < 9; i++) {
    const p = south[i];
    k.lamp(p[0] * 0.985 + 844 * 0.015, p[1] + 1.8, d + 0.5, { color: 0xffce8c, size: 0.15, power: 1.6 });
  }
  k.glow(836, 334, 8, 0xffc27a, 1.3, d + 0.2)
    .glow(856, 334, 6, 0xffc27a, 1.1, d + 0.2)
    .glow(866, 384, 7, 0xffc27a, 1.2, d + 0.2);
  // lower garden outside the southern rim, on the convention centre's roof
  const g = [[831, 314.6], [831.6, 307.2], [838, 306.2], [846, 306.2], [853, 307.8], [858.6, 311.2], [859.6, 315.4], [853, 313.6], [845, 312.9], [838, 313.3]]; // prettier-ignore
  k.garden(g, CC - 0.9, { trees: 0.01, shrubs: 0.55, seed: 0.9, tall: [2.5, 4] });
  for (const [x, y] of [[837.4, 310.6], [841.6, 310.4], [850.4, 311.4]]) k.part('parasol', x, y, CC - 0.9, { color: 0xf4f2ea, s: 1.1 }); // prettier-ignore
}
