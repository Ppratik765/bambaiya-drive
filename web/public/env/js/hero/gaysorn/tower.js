// Gaysorn Tower: a glass office box whose two street faces wear pleated champagne metal, a hidden court with trees on the 19th floor,
// a retail podium with planting on its roof, and a white disc of a canopy in the arrival court to the south.
import { inQuad, quadPart, soft, dir, len, lerp, whips } from './shape.js';
const { cos, sin, PI } = Math;
export default function (k) {
  k.take(43);
  const GOLD = 0xe6e4dc,
    H = k.H;
  k.style({
    name: 'gt-glass',
    from: 'office-dark',
    bay: 1.5,
    floor: 4.1,
    corner: 0.2,
    crown: 0.4,
    sill: 0.75,
    head: 0.1,
    glass: 0x1c2c33,
    wall: 0x24343b,
    trim: 0x6f7779,
    slab: [0.24, 0.1],
    fins: [2, 0.06, 0.16],
    shine: 0.24,
    mirror: 0.7,
    street: 'lobby',
    ground: 9,
    streetBay: 4.5,
    warm: 0.5,
    lit: 0.95,
    roomBays: 7,
    curtain: 0.15,
    top: 'panel',
    relief: { canopy: 0 },
  });
  // blades of champagne metal in front of the glass: from the street the wall is gold, from an office it is a view
  k.style({
    name: 'gt-pleats',
    from: 'gt-glass',
    bay: 0.95,
    side: 0.25,
    sill: 0.12,
    head: 0.08,
    mat: 'metal',
    wall: 0xecebe6,
    trim: GOLD,
    spandrel: 'trim',
    slab: [0.1, 0.02],
    fins: [1, 0.2, 0.34],
    glass: 0x9aa3a4,
    roomBays: 6,
    street: 'none',
    ground: 0,
    shine: 0.3,
    lit: 0.95,
    warm: 0.55,
    led: [0xffc684, 'threads', 2, 1.3],
  });
  // the top storeys of the two west faces are washed with light
  k.style({ name: 'gt-crown', from: 'gt-pleats', night: 'dark', room: 'none', glass: 0xb9bdb9, shine: 0.1, crown: 0.5, led: [0xffd7a0, 'fins', 1, 0.7] }); // prettier-ignore
  k.style({
    name: 'gt-shops',
    from: 'mall-glass',
    bay: 2.4,
    floor: 5,
    ground: 6.5,
    street: 'lobby',
    streetBay: 6,
    room: 'lobby',
    roomBays: 5,
    glass: 0x1f2c30,
    trim: 0xa8a090,
    slab: [0.5, 0.35],
    fins: [1, 0.14, 0.5],
    crown: 1.2,
    top: 'panel',
    warm: 0.82,
    lit: 1.1,
    led: [0xffd9a0, 'slabs', 1, 0.35],
  });
  k.style({ name: 'gt-plant', from: 'plant-louvre', wall: 0x4c4840, trim: 0x5a554b, bay: 2.8, floor: 8.6, louvres: [22, 0.09, 0.2], fins: [1, 0.2, 0.35], led: [0xffcf8a, 'fins', 1, 1] }); // prettier-ignore
  // west box (18 m deep) and tall box behind it
  const W = [[1078.4, 150.1], [1096.5, 147], [1103, 185.5], [1084.2, 188.9]], // prettier-ignore
    T = [[1096.5, 147], [1135.5, 140.2], [1141.5, 179], [1103, 185.5]], // prettier-ignore
    pod = [[1078.4, 150.1], [1084, 188.9], [1141.5, 179], [1142, 183.5], [1073.1, 195.4], [1071.9, 189], [1066.6, 154], [1070.6, 148.6]], // prettier-ignore
    COURT = 66,
    RIM = 80,
    TOP = 126;
  // ---- podium: only the parts the tower does not stand on ----
  k.tower(soft(pod.slice(5).concat([[1078.4, 150.1], [1085, 193.3], pod[4]]), 0.1, 1), 0, 24, 'gt-shops', { skip: [], roof: { program: 'none', parapet: 1.1, surface: 'gy-deck', beacons: false } }); // prettier-ignore
  const north = [[1084.2, 188.9], [1103, 185.5], [1141.5, 179], [1142, 183.5], [1085, 193.4]]; // prettier-ignore
  k.tower(north, 0, 24, 'gt-shops', {
    blind: [0, 1],
    roof: { program: 'none', parapet: 1.1, surface: 'gy-roof-pale', beacons: false },
  });
  // planted terrace on the podium: hedge along the rim, trees in boxes, a timber walk, tables
  const rim = [pod[7], pod[6], pod[5], pod[4]];
  for (let i = 0; i < 3; i++) {
    const n = Math.round(len(rim[i], rim[i + 1]) / 1.5),
      a = dir(rim[i], rim[i + 1]);
    for (let j = 0; j < n; j++) {
      const p = lerp(rim[i], rim[i + 1], (j + 0.5) / n);
      k.shrub(p[0] - sin(a) * -1.3, p[1] + cos(a) * -1.3, 22.9, 1.5 + ((j * 7) % 5) * 0.12);
      if (j % 5 === 2) k.tree(p[0] - sin(a) * -3.4, p[1] + cos(a) * -3.4, 22.9, 4.2 + (j % 3) * 0.7);
      if (j % 4 === 0) k.lamp(p[0] - sin(a) * -2.2, p[1] + cos(a) * -2.2, 23.4, { size: 0.14, power: 1.4 });
      if (j % 6 === 4) k.part('parasol', p[0] - sin(a) * -5.6, p[1] + cos(a) * -5.6, 22.9, { color: 0xe8dfca });
    }
  }
  // beds of different lengths between the timber walks
  const bed = [[1069.4, 156], [1072.6, 155.5], [1077.8, 188.8], [1074.6, 189.4]]; // prettier-ignore
  for (const [t0, t1, w] of [[0, 0.17, 1], [0.21, 0.46, 0.7], [0.5, 0.62, 1.3], [0.68, 0.83, 0.75], [0.87, 1, 1.1]]) k.flat(quadPart(bed, 0, t0, w, t1), 23.02, 'gy-bed'); // prettier-ignore
  // ---- the two boxes ----
  k.wall([W[3], W[0]], 24, RIM - 6, 'gt-pleats', { seed: 0.12, up: true });
  // the pleats stand higher in front of the southern half of the court
  k.wall([inQuad(W, 0, 0.5), W[0]], RIM - 6, RIM, 'gt-crown', { up: true });
  k.wall([W[0], W[1]], 0, RIM, 'gt-glass', { seed: 0.32 });
  k.wall([W[2], W[3]], 24, RIM - 6, 'gt-glass', { seed: 0.52, up: true });
  k.wall([T[3], T[0]], COURT - 0.5, TOP - 8, 'gt-pleats', { seed: 0.12, up: true });
  k.wall([T[3], T[0]], TOP - 8, TOP, 'gt-crown', { up: true });
  k.wall([T[0], T[1]], 0, TOP, 'gt-glass', { seed: 0.32 });
  k.wall([T[1], T[2]], 0, TOP, 'gt-glass', { seed: 0.72 });
  k.wall([T[2], T[3]], 24, TOP, 'gt-glass', { seed: 0.52, up: true });
  // lift core on the east side
  k.tower([[1137.2, 149.5], [1147, 147.8], [1148.8, 159.4], [1139, 161.1]], 0, TOP - 7, 'gt-glass', { seed: 0.9, skip: [3], roof: { program: 'none', parapet: 0.8, surface: 'gy-roof', beacons: false } }); // prettier-ignore
  k.solid((b) => {
    // a bright ledge over the arrival court, and polished corner posts
    const a = dir(T[0], T[1]),
      m = lerp(W[0], T[1], 0.5);
    b.at(m[0], m[1], a, 21).ink(0xf0eadb, H.white).box(1.2, 0, 0.8, 55, 0.7, 1.7);
    b.ink(0xffd9a0, H.neon).box(1.2, -0.06, 0.9, 54, 0.08, 0.25);
    for (const [p, y0, y1] of [[W[0], 0, RIM], [T[0], RIM, TOP], [T[1], 0, TOP], [T[2], 24, TOP], [W[3], 24, RIM - 6], [T[3], RIM - 6, TOP]]) b.at(p[0], p[1], a, y0).ink(0xeadfc6, H.steel).box(0, 0, 0, 0.55, y1 - y0 + 0.15, 0.55); // prettier-ignore
  });
  // white coping where the pale skin turns the corner: the line that draws the tower against the sky
  k.solid((b) => {
    b.ink(0xf4f2ea, H.white);
    for (const [p, q, h] of [[W[3], inQuad(W, 0, 0.5), RIM - 6], [inQuad(W, 0, 0.5), W[0], RIM], [W[0], W[1], RIM], [T[3], T[0], TOP + 1.4], [T[0], T[1], TOP + 1.4], [T[1], T[2], TOP + 1.4], [T[2], T[3], TOP + 1.4]]) {
      const m = lerp(p, q, 0.5);
      b.at(m[0], m[1], dir(p, q), h - 0.1).box(0, 0, 0, len(p, q) + 0.6, 0.45, 0.8);
    } // prettier-ignore
    const m = lerp(pod[5], pod[6], 0.45); // bronze board behind the name over the street
    b.at(m[0], m[1], dir(pod[5], pod[6]), 18.3).ink(0x2e2a24, H.metal).box(0, 0, 0.7, 18.6, 2.3, 0.2);
  });
  // ---- court on the 19th floor ----
  const c = quadPart(W, 0.03, 0.012, 1, 0.988);
  k.flat(c, COURT, 'gy-deck');
  k.flat(quadPart(W, 0.2, 0.05, 0.48, 0.5), COURT + 0.12, 'gy-bed');
  k.wall([c[0], c[3]], COURT, RIM, 'gt-glass', { up: true, blank: true, relief: false }); // inner faces, seen from above
  k.wall([c[3], c[2]], COURT, RIM - 6, 'gt-glass', { up: true, blank: true, relief: false });
  k.wall([c[1], c[0]], COURT, RIM, 'gt-glass', { up: true, blank: true, relief: false });
  k.ring(W, quadPart(W, 0.03, 0.012, 0.97, 0.988), RIM - 5.98, 'coping');
  // the glass room in it, under a dark roof with round corners
  const box = soft(quadPart(W, 0.2, 0.55, 0.92, 0.94), 2.2);
  k.style({ name: 'gt-crystal', from: 'office-dark', bay: 1.6, floor: 5.6, sill: 0.05, head: 0.35, crown: 0.3, room: 'lobby', night: 'all', glass: 0x4a5a58, trim: 0x2b2d2e, shine: 0.12, lit: 1.25, warm: 0.8, slab: [0.3, 0.3] }); // prettier-ignore
  k.tower(box, COURT, RIM - 1.4, 'gt-crystal', {
    up: true,
    roof: { program: 'none', parapet: 0.35, surface: 'roof-dark', beacons: false },
  });
  k.part('hatch', ...inQuad(W, 0.5, 0.8), RIM - 1.7, { s: 1.6 });
  for (const [s, t, h] of [[0.3, 0.1, 6], [0.42, 0.2, 7.5], [0.26, 0.28, 5.5], [0.6, 0.08, 5], [0.8, 0.45, 6]]) k.tree(...inQuad(W, s, t), COURT, h); // prettier-ignore
  for (let i = 0; i < 16; i++) k.shrub(...inQuad(W, 0.2 + ((i * 0.37) % 0.7), 0.05 + ((i * 0.61) % 0.46)), COURT, 1.1);
  for (let i = 0; i < 6; i++) {
    const p = inQuad(W, 0.72 + (i % 2) * 0.14, 0.08 + i * 0.065);
    k.part('parasol', p[0], p[1], COURT, { color: 0xefe6d2, s: 0.9 });
    k.lamp(p[0], p[1], COURT + 1.4, { size: 0.16, power: 1.8 });
  }
  k.glow(...inQuad(W, 0.55, 0.28), 11, 0xffb060, 2.4, COURT + 0.1);
  k.glow(...inQuad(W, 0.55, 0.7), 12, 0xffc880, 1.6, COURT + 0.1);
  // ---- roof: plant behind louvres, cooling towers in a well on its north side ----
  const roof = quadPart(T, 0, 0, 1, 1);
  k.roof(roof, TOP, {
    program: 'none',
    parapet: 1.4,
    surface: 'gy-roof',
    beacons: false,
    seed: 0.41,
    tint: [1.12, 1.05, 0.95],
  });
  const D = TOP - 1.4,
    P = [[1110.8, 160.6], [1137, 156], [1139.8, 177], [1113.6, 181.4]], // prettier-ignore
    Ps = soft(P, 2.4),
    well = quadPart(P, 0.1, 0.66, 0.8, 0.93),
    Y = 135;
  k.tower(Ps, D, Y, 'gt-plant', { up: true, seed: 0.2, roof: false });
  k.flat(Ps, Y, 'gy-roof', { holes: [well], tint: [1.1, 1.03, 0.94] });
  k.wall([...well].reverse(), Y - 6, Y, 'plant-metal', { closed: true, up: true, blank: true, relief: false });
  k.flat(well, Y - 6, 'roof-dark');
  const a = dir(P[0], P[1]);
  for (let i = 0; i < 6; i++) k.coolingCell(...inQuad(well, 0.1 + i * 0.16, 0.5), Y - 5.6, 3, { a, h: 5 });
  k.liftOverrun(...inQuad(P, 0.3, 0.25), Y, { L: 6, W: 4, H: 2.6, a }).liftOverrun(...inQuad(P, 0.62, 0.3), Y, {
    L: 4.4,
    W: 3.6,
    H: 2.2,
    a,
  });
  k.duct([inQuad(P, 0.08, 0.5), inQuad(P, 0.7, 0.5)], Y, { w: 1.1 }).pipes([inQuad(P, 0.75, 0.1), inQuad(P, 0.75, 0.55)], Y, {
    w: 1,
  });
  for (let i = 0; i < 9; i++) k.part('vrf', ...inQuad(P, 0.1 + (i % 5) * 0.045, 0.1 + Math.floor(i / 5) * 0.12), Y, { a });
  k.dish(...inQuad(P, 0.9, 0.2), Y, 1.5).dish(...inQuad(P, 0.9, 0.36), Y, 1);
  whips(k, ...inQuad(P, 0.45, 0.14), Y, 7);
  k.part('hatch', ...inQuad(T, 0.13, 0.2), D, { s: 3.4, a, color: 0xf2f2ec });
  k.gondola(...inQuad(T, 0.09, 0.72), D, { a: a + PI / 2, color: 0x8b8f90 });
  k.duct([inQuad(T, 0.2, 0.25), inQuad(T, 0.2, 0.8)], D, { w: 1 }).pipes([inQuad(T, 0.32, 0.14), inQuad(T, 0.8, 0.14)], D, {
    w: 0.9,
  });
  for (let i = 0; i < 10; i++)
    k.part(i % 3 ? 'mushroom' : 'turbine', ...inQuad(T, 0.06 + ((i * 0.31) % 0.9), 0.06 + (i % 2) * 0.06), D, { s: 1.2 });
  for (const p of T) k.beacon(p[0], p[1], TOP, { size: 0.8, period: 1.9, phase: 0.35 });
  // ---- name, high on the south and west sides ----
  // bronze boards make the white letters readable by day
  k.solid((b) => {
    for (const [p, q, w] of [
      [T[0], T[1], 26],
      [T[3], T[0], 21],
    ]) {
      // prettier-ignore
      const m = lerp(p, q, 0.5);
      b.at(m[0], m[1], dir(p, q), TOP - 6.3)
        .ink(0x453a2a, H.metal)
        .box(0, 0, 0.32, w, 3.9, 0.3);
    }
  });
  k.sign({
    text: 'GAYSORN TOWER',
    wall: [T[0], T[1]],
    t: 0.5,
    h: TOP - 5.4,
    w: 24,
    high: 2.5,
    style: 'letters',
    color: 0xfff1d6,
    out: 0.6,
  });
  k.sign({
    text: 'GAYSORN',
    wall: [T[3], T[0]],
    t: 0.5,
    h: TOP - 5.9,
    w: 19,
    high: 3,
    style: 'letters',
    color: 0xfff1d6,
    out: 0.6,
  });
  k.sign({
    text: 'GAYSORN TOWER',
    wall: [pod[5], pod[6]],
    t: 0.45,
    h: 19.45,
    w: 17,
    high: 1.6,
    style: 'letters',
    color: 0xfff1d6,
    out: 0.9,
  });
  k.screen({ wall: [pod[5], pod[6]], t: 0.8, h: 8.5, w: 6.5, high: 9.5, power: 0.8 });
  // ---- arrival court: paving, the round canopy ----
  k.flat(
    [
      [1070.6, 146.4],
      [1078, 143],
      [1134, 133.4],
      [1135.5, 140],
      [1078.5, 149.9],
    ],
    0.14,
    'paving',
    { a },
  );
  round(k, 1101.6, 139.4, 6.6);
}
// white disc on slim columns with a round opening, a tree growing through it
function round(k, x, y, r) {
  const H = k.H,
    h = 6.2;
  k.solid((b) => {
    b.at(x, y, 0, h).ink(0xf4f2ea, H.white);
    b.loft([[2.2, 0], [r - 0.5, 0], [r, 0.35], [r - 0.2, 0.8], [2.4, 1.05], [2.2, 0.9], [2.2, 0]], 44); // prettier-ignore
    b.ink(0xffdca8, H.neon)
      .loft(
        [
          [r + 0.02, 0.32],
          [r + 0.02, 0.46],
        ],
        44,
      )
      .loft(
        [
          [2.18, 0.2],
          [2.18, 0.34],
        ],
        24,
      );
    b.ink(0xeae4d6, H.steel);
    for (let i = 0; i < 8; i++) {
      const t = (i / 8) * 2 * PI;
      b.rod([cos(t) * 4.4, -h, sin(t) * 4.4], [cos(t) * 4.4, 0.1, sin(t) * 4.4], 0.17, 0.17, 8);
    }
    b.ink(0xffe2b0, H.lamp);
    for (let i = 0; i < 16; i++) b.box(cos((i / 16) * 2 * PI) * 5.6, -0.03, sin((i / 16) * 2 * PI) * 5.6, 0.3, 0.05, 0.3);
  });
  k.tree(x, y, 0.1, 8.4);
  k.tower(k.U.circle(x, y, 2.1, 20), 0, 0.6, 'coping', {
    blank: true,
    relief: false,
    roof: { program: 'none', parapet: 0.05, surface: 'gy-bed', beacons: false },
  });
  k.glow(x, y, r * 2, 0xffcf90, 1.6);
}
