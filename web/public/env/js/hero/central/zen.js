// The southern tower on the corner of Rama I Road: a dark slab with a rounded glass prow to the east, a planted roof terrace at 78 m and
// a crescent drum of restaurants on top of it. The round glass pavilion on the corner of the square stands in front of the prow.
import { line, run, band, slab, scatter, TILT, cos, sin, PI, lerp } from './lib.js';
const TOP = 78,
  BASE = 25,
  DRUM = 90;
const FOOT = [[896.2, 92.88], [893.04, 87.81], [890.92, 78.39], [890.84, 68.16], [893.33, 63.99], [897.7, 61], [922.68, 56.26], [940.25, 53.34], [963.39, 52.34], [968.31, 54.24], [972.42, 58.05], [974.98, 65.52], [975.5, 75.07], [972.26, 82.41], [968.03, 85.55], [941.46, 91], [930.43, 93.1], [902.7, 95.51]]; // prettier-ignore
export function zenStyles(k) {
  k.style({
    name: 'zen-shaft',
    from: 'office-dark',
    bay: 1.5,
    floor: 3.95,
    corner: 0,
    crown: 0.4,
    sill: 1.1,
    head: 0.1,
    glass: 0x1c272c,
    wall: 0x2b3438,
    trim: 0x9ea4a4,
    slab: [0.16, 0.3],
    fins: [0, 0, 0],
    street: 'none',
    shine: 0.3,
    lit: 1.1,
    warm: 0.7,
    roomBays: 4,
    night: 'hotel',
    room: 'lobby',
  });
  // the prow: clear glass from floor to floor between broad white rings
  k.style({ name: 'zen-prow', from: 'zen-shaft', bay: 1.35, sill: 0.35, glass: 0x35505a, wall: 0x2f4048, trim: 0xe9ebe8, slab: [0.55, 0.7], lit: 1.5, warm: 0.85, night: 'all', shine: 0.26, led: [0xffc98c, 'slabs', 1, 0.5] }); // prettier-ignore
  k.style({ name: 'zen-shops', from: 'zen-prow', room: 'shop', roomBays: 5, warm: 0.5, lit: 1.15 });
  k.style({ name: 'zen-studio', from: 'zen-prow', night: 'hotel', roomBays: 4, warm: 0.8, lit: 1.2, curtain: 0.35 });
  k.style({
    name: 'zen-base',
    bay: 6.2,
    floor: 5.8,
    corner: 0.4,
    crown: 1.2,
    side: 0.35,
    sill: 1.2,
    head: 0.6,
    recess: 0.35,
    panes: [3, 1],
    mat: 'stone',
    wall: 0xbdb6a6,
    trim: 0x4d5356,
    joint: [1.55, 0.95],
    glass: 0x27343a,
    night: 'shop',
    room: 'shop',
    street: 'shop',
    ground: 6.6,
    streetBay: 6.2,
    dirt: 0.4,
  });
  k.style({ name: 'cb-lift', from: 'zen-prow', bay: 1.3, floor: 4.9, sill: 0.1, head: 0.1, slab: [0.3, 0.1], led: null, room: 'office', warm: 0.3, lit: 1 }); // prettier-ignore
  k.style({ name: 'zen-shaftwall', from: 'blank-concrete', bay: 5.2, floor: 4.6, corner: 0.2, side: 2.1, sill: 0.8, head: 1.2, recess: 0.4, panes: [1, 1], wall: 0x9b9d9b, joint: [2.6, 2.3], glass: 0x27302f, night: 'all', room: 'office', lit: 0.5, warm: 0.4, dirt: 0.5 }); // prettier-ignore
  k.style({ name: 'zen-drum', from: 'zen-prow', bay: 1.7, floor: 4, sill: 0.1, glass: 0x2b3a40, slab: [0.4, 0.5], led: null, lit: 1.35, warm: 0.92 }); // prettier-ignore
}
export function zen(k) {
  k.take(54);
  k.take(280);
  k.take(1338);
  k.step(() => tower(k));
  k.step(() => crown(k));
  k.step(() => pavilion(k));
}
const E0 = 8; // the prow runs from this point of the outline
function tower(k) {
  const P = FOOT,
    prow = P.slice(E0 - 1, 16),
    rest = [...P.slice(15), ...P.slice(0, E0)];
  k.wall(rest, 0, BASE, 'zen-base', { seed: 0.3 });
  k.wall(prow, 0, BASE, 'zen-prow', { seed: 0.3 });
  k.wall(rest, BASE, TOP - 1.4, 'zen-shaft', { up: true, seed: 0.35 });
  // the house of restaurants and studios: every few floors another tenant, with other rooms and other lamps
  let y = BASE;
  for (const [n, style, seed] of [[2, 'zen-shops', 0.35], [3, 'zen-prow', 0.12], [2, 'zen-studio', 0.81], [3, 'zen-shops', 0.57], [2, 'zen-prow', 0.44], [1, 'zen-studio', 0.23]]) {
    const top = Math.min(TOP - 1.4, y + n * 3.97);
    k.wall(prow, y, top, style, { up: true, seed });
    y = top;
  } // prettier-ignore
  k.solid((b) => {
    b.at(0, 0, 0, 0).ink(0xeceae4, k.H.white);
    band(b, P, TOP - 1.6, 1.5, 1.9, { closed: true });
    band(b, P, BASE - 0.5, 1.3, 1.1, { closed: true });
    b.ink(0xffe2b8, k.H.neon);
    band(b, k.U.inset(P, -0.98), TOP - 1.5, 0.1, 0.24, { closed: true, inner: false });
    band(b, k.U.inset(P, -0.68), BASE - 0.4, 0.1, 0.2, { closed: true, inner: false });
    // canopy along the southern front and round the prow, lit from its underside
    b.ink(0xe3e1da, k.H.white);
    band(b, [P[4], P[5], P[6], P[7], P[8], P[9], P[10], P[11], P[12]].map(([x, y]) => [x + (x - 933) * 0.045, y - 2.6]), 10.2, 5.2, 0.5); // prettier-ignore
    b.ink(0xffdfb4, k.H.neon);
    band(b, [P[5], P[6], P[7], P[8], P[9], P[10], P[11]].map(([x, y]) => [x + (x - 933) * 0.05, y - 3.4]), 10.06, 0.35, 0.14, { inner: false }); // prettier-ignore
    // upright pale blades where the dark slab meets the prow
    b.ink(0xdddbd4, k.H.white);
    for (const [i, j, t] of [
      [6, 7, 0.96],
      [14, 15, 0.92],
      [14, 15, 0.98],
    ]) {
      // prettier-ignore
      const f = line(P[i], P[j]);
      slab(b, f, f.L * t - 0.5, f.L * t + 0.5, BASE, TOP - 1.4, 0, 1.3);
    }
    // stair and lift slab on the north side, taller than everything else
    b.ink(0xc3c1b9, k.H.metal);
    const n = line([942, 91.4], [932.6, 93]);
    slab(b, n, 0, n.L, 40, 100, -7, 1.9);
    b.ink(0x5d6263, k.H.plain);
    for (let i = 0; i < 12; i++) slab(b, n, 0, n.L, 44 + i * 4.8, 44.12 + i * 4.8, 1.8, 1.93);
    b.ink(0xeceae4, k.H.white);
    slab(b, n, -0.2, n.L + 0.2, 99.6, 100.8, -7.2, 2.2);
    slab(b, n, 5.6, 6, 40, 99.6, 1.8, 2.7);
    slab(b, n, 8.6, 9, 40, 99.6, 1.8, 2.7);
    b.ink(0xffe0b4, k.H.neon);
    slab(b, n, 5.45, 5.6, 40.5, 99.4, 2.3, 2.5);
    slab(b, n, 0, n.L, 99.44, 99.6, 1.95, 2.1);
  });
  // glass between the two white blades of the lift slab: cars and landings
  const N = line([942, 91.4], [932.6, 93]);
  k.wall([N(6, 2), N(8.6, 2)], 40.5, 99.4, 'cb-lift', { up: true, seed: 0.6 });
  // the grey concrete shaft at the western end, with slots for the stair
  const S = k.U.rect(893.6, 79, 8, 10.6, TILT);
  k.tower(S, 0, TOP + 3.4, 'zen-shaftwall', { seed: 0.2, blind: [0, 2], roof: { program: 'none', parapet: 0.4, surface: 'roof-screed', beacons: false } }); // prettier-ignore
  rama(k);
  // the great curved screen that wraps the prow, a second one along the southern side
  const wrap = [[955.6, 51.6], [963.6, 51.2], [969, 53.4], [973.5, 57.6], [976.1, 65.3], [976.6, 75.3], [973.2, 83.1]]; // prettier-ignore
  k.screen({ path: wrap, h: 29, high: 21, power: 1.3, seed: 0.534 });
  k.sign({ style: 'letters',  text: 'CENTRALWORLD', at: [...line(P[6], P[7])(9, 0.6), 65.4], a: line(P[6], P[7]).a, w: 15.6, high: 2.5, color: 0xffffff }); // prettier-ignore
  k.sign({ style: 'letters',  text: 'CentralWorld', at: [...line(P[15], P[16])(-6, 2.2), 70], a: line(P[14], P[15]).a, w: 19, high: 3.4, color: 0xffffff }); // prettier-ignore
  for (let i = 0; i < 9; i++) k.glow(lerp(897, 968, i / 8), lerp(56, 47.6, i / 8), 5.4, 0xffd9a6, 1.3);
}
// ---- the tall frame of white louvres in front of the lower floors on Rama I Road, with a screen and two boards in it ----
function rama(k) {
  const f = line([893, 57.4], [975.2, 47.8]),
    lo = 12.4,
    hi = 27.4;
  k.solid((b) => {
    b.ink(0xe9e7e0, k.H.white);
    for (let i = 0; i <= 14; i++) if (i % 14 === 0) slab(b, f, 0, f.L, lo + i * 1.07, lo + i * 1.07 + 0.4, -0.5, 0.5);
      else for (const [u0, u1] of [[0, 20.6], [48.6, 57], [71.4, f.L]]) slab(b, f, u0, u1, lo + i * 1.07, lo + i * 1.07 + 0.1, -0.34, 0.34);
    b.ink(0xb9bebd, k.H.steel);
    for (let i = 0; i <= 12; i++) {
      const u = (f.L * i) / 12, [x, y] = f(u, 0), [p, q] = f(u + (i % 2 ? 3 : -3) * (i % 12 ? 1 : 0), -3.6);
      b.at(x, y, f.a, 0).loft([[0.24, 0], [0.24, hi]], 8);
      b.at(0, 0, 0, 0).rod([x, hi, -y], [p, hi - 1.6, -q], 0.09, 0.09, 5);
      if (i % 2) b.rod([x, lo + 5, -y], [f(u, -3.4)[0], lo + 5, -f(u, -3.4)[1]], 0.08, 0.08, 5);
    }
    // lattice towers at both ends
    for (const u of [-1.2, f.L + 1.2]) {
      const c = [[-0.8, -0.8], [0.8, -0.8], [0.8, 0.8], [-0.8, 0.8]].map(([a, o]) => f(u + a, o));
      b.ink(0xd4d7d5, k.H.white);
      for (const [x, y] of c) b.rod([x, 0, -y], [x, hi + 1.4, -y], 0.08, 0.08, 5);
      b.ink(0xc3c7c6, k.H.ladder);
      for (let i = 0; i < 4; i++) {
        const [p, q] = [c[i], c[(i + 1) % 4]];
        b.quad(b.P(p[0], 0.2, -p[1]), b.P(q[0], 0.2, -q[1]), b.P(q[0], hi + 1.4, -q[1]), b.P(p[0], hi + 1.4, -p[1]), null, [[0, 0], [1.8, 0], [1.8, hi + 1.2], [0, hi + 1.2]]);
      }
    }
    b.ink(0xffe2b8, k.H.neon);
    slab(b, f, 0, f.L, lo - 0.14, lo, 0.1, 0.3);
    slab(b, f, 0, f.L, hi, hi + 0.12, 0.1, 0.3);
  }); // prettier-ignore
  k.screen({ path: [f(21.4, 0.7), f(47.8, 0.7)], h: 13.2, high: 13.6, power: 1.05, seed: 0.889 });
  k.screen({ path: [f(57.8, 0.7), f(70.6, 0.7)], h: 13.2, high: 13.6, power: 0.8, seed: 0.767 });
  for (let i = 0; i < 6; i++) k.lamp(...f(3 + i * 3.4, -1), lo + 1 + (i % 3) * 4, { color: 0xffd9a0, size: 0.3, power: 1.2 });
}
// ---- the top: a broad white rim, light wells behind it, the plant court, a timber terrace to the south, two discs of restaurants ----
// cuts the corners of a line of points three times over, which makes a curve of it
const round = (P, n = 3) => {
  for (; n; n--)
    P = [
      P[0],
      ...P.slice(1).flatMap((q, i) => [0.25, 0.75].map((t) => [lerp(P[i][0], q[0], t), lerp(P[i][1], q[1], t)])),
      P.at(-1),
    ];
  return P;
};
function crown(k) {
  const P = FOOT,
    d = TOP - 0.6,
    pit = d - 5,
    U = k.U,
    C = [938, 75.5],
    R = 17.5,
    crescent = run(14, (t) => [C[0] + cos(PI * (0.5 + t)) * R, C[1] + sin(PI * (0.5 + t)) * R]),
    body = [...crescent.slice(1), [963, 57.6], [967.4, 59.8], [970.4, 66], [970.6, 74], [967.4, 79], [960.6, 82], [942, 85.6], [938, 90]], // prettier-ignore
    step = [...run(12, (t) => [951 + cos(PI * (0.5 + t)) * 12.6, 69.6 + sin(PI * (0.5 + t)) * 11]), [962.6, 58.6], [966.4, 60.8], [969, 66.4], [969.2, 73.6], [966, 78], [960, 80.6]], // prettier-ignore
    // light wells that follow the rim on the northern side
    west = [[901, 90.4], [904, 91.8], [928.4, 89.4], [928, 85], [909.6, 86.6], [908, 84.8], [901, 85.4]], // prettier-ignore
    east = [[944.4, 87.6], [966.2, 83.2], [970.6, 79.2], [971.8, 75.4], [971.4, 75], [968, 80.2], [961, 83], [944.2, 86.2]]; // prettier-ignore
  k.roof(P, d + 1, { program: 'none', parapet: 1, thick: 0.4, surface: 'roof-screed', beacons: false, seed: 0.3, holes: [U.ccw(west), U.ccw(east)] }); // prettier-ignore
  for (const w of [west, east]) {
    k.wall([...U.ccw(w)].reverse(), pit, d, 'cg-bar', { closed: true, up: true, relief: false, seed: 0.3 });
    k.flat(w, pit, 'roof-dark');
  }
  k.tower(body, d, DRUM, 'zen-drum', {
    roof: { program: 'none', parapet: 0.8, surface: 'cw-greyroof', beacons: false },
    seed: 0.42,
  });
  k.tower(step, DRUM - 0.8, 93, 'zen-drum', {
    roof: { program: 'none', parapet: 0.5, surface: 'roof-white', beacons: false },
    seed: 0.47,
  });
  const arc = (r, a0 = 0.56, a1 = 1.44, n = 16) =>
    run(n, (t) => [C[0] + cos(PI * lerp(a0, a1, t)) * r, C[1] + sin(PI * lerp(a0, a1, t)) * r]);
  k.solid((b) => {
    b.at(0, 0, 0, 0).ink(0xeceae4, k.H.white);
    band(b, body, DRUM - 0.7, 1.7, 1.4, { closed: true });
    band(b, step, 92.4, 1.2, 0.9, { closed: true });
    // the rim swells into a roof over the walk along the northern side
    band(b, round([[893.4, 85.4], [894.8, 91.4], [902, 93.6], [929.6, 90.8]]), d + 3, 2, 0.45); // prettier-ignore
    band(b, round([[942.4, 89.2], [966.4, 84.4], [973.6, 80.6], [973.4, 73.4]]), d + 3, 2, 0.45); // prettier-ignore
    b.ink(0xffd9a4, k.H.neon);
    band(b, [[905.4, 92], [929, 89.8]], d + 2.9, 0.3, 0.1, { inner: false }); // prettier-ignore
    band(b, [[944, 87.6], [966.4, 82.8]], d + 2.9, 0.3, 0.1, { inner: false }); // prettier-ignore
    b.ink(0xb4b9b8, k.H.steel);
    for (const [x, y] of [[904.4, 92.6], [912, 92], [920, 91.2], [928, 90.4], [948, 86.8], [956, 85.2], [964, 83.4], [971, 78]]) b.rod([x, d, -y], [x, d + 3, -y], 0.11, 0.09, 6);
    // the balcony half way up the crescent, and a shade of open ribs over the terrace in front of it
    b.ink(0xeceae4, k.H.white);
    band(b, arc(R + 1.4), 83.6, 2.8, 0.45);
    b.ink(0xbfe0e4, k.H.pane);
    band(b, arc(R + 2.7), 84.05, 0.05, 1.05);
    b.ink(0xffc98a, k.H.neon);
    band(b, arc(R + 1.6), 83.48, 0.3, 0.12, { inner: false });
    band(b, body, DRUM - 0.84, 0.5, 0.14, { closed: true, inner: false });
    band(b, step, 92.28, 0.4, 0.12, { closed: true, inner: false });
    b.ink(0xe3e1da, k.H.white);
    for (let i = 0; i < 13; i++) {
      const a = PI * lerp(0.94, 1.36, i / 12), p = [C[0] + cos(a) * (R + 0.4), C[1] + sin(a) * (R + 0.4)], q = [C[0] + cos(a) * (R + 6), C[1] + sin(a) * (R + 6)];
      b.rod([p[0], 82.4, -p[1]], [q[0], 81.4, -q[1]], 0.1, 0.07, 5);
      if (i % 2 === 0) b.rod([q[0], d, -q[1]], [q[0], 81.4, -q[1]], 0.08, 0.08, 5);
    }
    band(b, arc(R + 6, 0.94, 1.36, 10), 81.3, 0.25, 0.25);
    // parapet wall between the terrace and the plant court
    b.ink(0xdedbd2, k.H.concrete);
    band(b, [[907.4, 73.6], [919.6, 72]], d, 0.4, 2.1); // prettier-ignore
  }); // prettier-ignore
  // the white service house at the western end, joined to the shaft below it
  k.tower(U.rect(902, 79, 9.4, 11, TILT), d, d + 5.6, 'cw-panel', { blank: true, roof: { program: 'none', parapet: 0.4, surface: 'roof-white', beacons: false } }); // prettier-ignore
  k.wall([[906.4, 72.9], [907.4, 80.6]], d + 0.4, d + 3.2, 'plant-louvre', { up: true }); // prettier-ignore
  // louvres in its northern and eastern walls, a door with a lamp over it, a handrail round its roof
  const h = [k.U.ccw(k.U.rect(902, 79, 9.4, 11, TILT))].flat();
  h.forEach((p, i) => {
    const f = line(p, h[(i + 1) % 4]);
    if (i % 2 === 0) k.wall([f(1, 0.1), f(f.L - 3.4, 0.1)], d + 1.2, d + 4.8, 'cw-ribs', { up: true, seed: 0.2 + i * 0.1 });
    k.solid((b) => {
      b.ink(0x4e5557, k.H.metal);
      slab(b, f, f.L - 2.4, f.L - 1.2, d + 0.1, d + 2.3, 0, 0.08);
      b.ink(0xdedbd2, k.H.white);
      slab(b, f, f.L - 2.8, f.L - 0.8, d + 2.5, d + 2.62, 0, 1.1);
      b.ink(0x9ea5a6, k.H.bars);
      slab(b, f, 0.2, f.L - 0.2, d + 5.8, d + 6.7, -0.12, -0.08);
    });
    k.lamp(...f(f.L - 1.8, 0.5), d + 2.4, { color: 0xffdcb0, size: 0.2, power: 1.8 }).glow(
      ...f(f.L - 1.8, 1.4),
      3.4,
      0xffd09a,
      1,
      d + 0.3,
    );
  });
  k.chiller(901, 81, d + 5.2, { a: TILT, L: 5, W: 2, H: 1.8 }).part('hatch', 904, 76, d + 5.2, { s: 1.4 });
  // terrace: timber along the southern edge right round to the prow, tables, planting, strings of lamps
  const deck = [[893.4, 73], [894.4, 65.6], [898, 63], [922.6, 58.4], [940, 55.4], [962.6, 54.4], [966.4, 56], [960, 57.2], [944, 58.4], [934, 58.8], [925.6, 63.4], [920.4, 71], [907, 72.8]]; // prettier-ignore
  k.flat(deck, d + 0.12, 'cw-plaza', { a: TILT, tint: [0.88, 0.9, 0.9] });
  k.flat([[896, 71.4], [896.6, 66], [899, 64.4], [921, 60.6], [919.8, 68.4]], d + 0.16, 'roof-deck', { a: TILT }); // prettier-ignore
  for (let i = 0; i < 15; i++) {
    const row = i > 8 ? 1 : 0,
      n = row ? i - 9 : i;
    k.part('parasol', 896.6 + n * 3.3 + row * 1.6, 66 - n * 0.62 + row * 3.7, d + 0.1, { color: [0xefe8d8, 0x2d3a3e, 0xefe8d8, 0xb8432f][i % 4], s: 0.95 }); // prettier-ignore
  }
  for (let i = 0; i < 7; i++) k.part('lounger', 938 + i * 3.4, 56.9 - i * 0.14, d + 0.12, { a: 1.5 });
  const rail = line([899, 62.2], [961, 53.2]);
  for (let i = 0; i < 30; i++)
    if (i % 6 < 4) k.shrub(...rail(1 + i * 2.05, -0.9 - (i > 12 && i < 22 ? 0.5 : 0)), d + 0.1, 0.8 + ((i * 5) % 4) * 0.22);
  for (let i = 0; i < 6; i++) k.part('planter', ...rail(3 + i * 10.2, -1), d + 0.1, { a: rail.a });
  // plant court: condensers in files, pumps, headers that rise and bend, crowded as on the photograph
  for (let i = 0; i < 6; i++) k.chiller(911.4 + i * 2.7, 82.6 - i * 0.4, d, { a: TILT + PI / 2, L: 4.6, W: 1.7, H: 2 });
  for (let i = 0; i < 5; i++) k.coolingCell(910.6 + i * 2.6, 77.6 - i * 0.36, d, 2.2, { a: TILT, h: 2.6 });
  for (let i = 0; i < 4; i++) k.pipes([[909, 74.8 + i * 0.3], [919.4, 73.4 + i * 0.3]], d + i * 0.35, { w: 0.6 }); // prettier-ignore
  k.duct([[909.6, 80.2], [924.6, 78.2]], d + 2.2, { w: 1.1 }).duct([[925, 85.4], [925.4, 78]], d + 0.2, { w: 1 }); // prettier-ignore
  k.solid((b) => {
    b.at(0, 0, 0, 0).ink(0xefede6, k.H.white);
    for (let i = 0; i < 4; i++) {
      const x = 911 + i * 3.4, y = 80 - i * 0.5;
      b.rod([x, d + 1.6, -y - 1.2], [x + 2.4, d + 3.3, -y + 0.2], 0.28, 0.28, 8).rod([x + 2.4, d + 3.3, -y + 0.2], [x + 2.6, d, -y + 0.4], 0.28, 0.28, 8);
    }
    b.ink(0x9aa0a1, k.H.steel);
    for (const o of [0, 11]) b.box(916 + o * 0.7, d + 2, -79.4 + o * 0.08, 0.2, 0.2, 9);
  }); // prettier-ignore
  for (const [x, y] of [[921.8, 84], [922.6, 82], [923.4, 74.4]]) k.tank(x, y, d, 0.9, 2.4); // prettier-ignore
  for (const [a, c] of [[[896, 67, d + 4], [909, 64.6, d + 4]], [[909, 64.6, d + 4], [922, 62.4, d + 4]], [[898, 71, d + 4], [919, 68.4, d + 4]]]) k.bulbs(a, c, { n: 16, sag: 0.7 }); // prettier-ignore
  for (const [x, y] of [[896, 67], [909, 64.6], [922, 62.4], [898, 71], [919, 68.4]]) k.pole(x, y, d, 4.1, 0.05); // prettier-ignore
  k.glow(906, 67.6, 12, 0xffb566, 2, d + 0.25)
    .glow(920, 63, 8, 0xffb566, 1.6, d + 0.25)
    .glow(950, 56.6, 8, 0xffc98a, 1.2, d + 0.25)
    .glow(916, 81, 8, 0xd8e6ff, 0.6, d + 0.25);
  k.fence(P.slice(3, 10), d + 0.4, { glass: true, H: 1.1 });
  // plant on the discs
  for (let i = 0; i < 4; i++) k.chiller(959.6 + i * 2.7, 71 - i * 0.4, 92.5, { a: TILT + PI / 2, L: 9, W: 2.1, H: 2.4 });
  for (let i = 0; i < 3; i++) k.pipes([[956.8, 63.4 + i * 0.5], [968, 62 + i * 0.5]], 92.5 + i * 0.3, { w: 0.7 }); // prettier-ignore
  k.duct([[957.4, 77.4], [966, 75.6], [966.4, 66]], 92.5, { w: 1.1 }).coolingCell(955.6, 68, 92.5, 2.6, {}).coolingCell(955.8, 72, 92.5, 2.6, {}); // prettier-ignore
  k.plantRoom(961, 78, 92.5, { L: 7, W: 3, H: 2.6, a: TILT, style: 'plant-metal' }).part('hatch', 946, 68, 92.5, { s: 1.6 }); // prettier-ignore
  k.part('hatch', 944.6, 74, 92.5, { s: 1.2 }).dish(949, 77, 92.5, 1.2);
  k.dish(937, 90, 100.8, 1.4).mast(934.4, 90.6, 100.8, 11);
  scatter(U.ccw(body), 9, [[953, 70, 15.4]], 4, (x, y, r) => {
    k.part(r.pick(['mushroom', 'hatch', 'turbine']), x, y, DRUM - 0.8, { s: r.in(0.9, 1.3) });
    return 3;
  }, 1.4); // prettier-ignore
  for (const p of [FOOT[8], FOOT[12], FOOT[4]]) k.beacon(p[0], p[1], TOP + 1, { period: 1.9 });
  k.beacon(972, 72, DRUM + 1.4, { period: 1.9 }).beacon(932, 93, 101.4, { period: 1.9, size: 0.8 });
}
// ---- the round pavilion on the corner: clear glass under a wide disc whose ceiling of timber slats flows down into one great column ----
function pavilion(k) {
  const [x, y] = [993.3, 54.75],
    R = 14.9,
    G = 12.1,
    h = 10.4,
    H = k.H;
  k.flat(k.U.circle(x, y, R + 0.4, 48), 0.32, 'cw-stone');
  // light from inside on the floor round it, and lamps let into the edge of the plinth
  for (let i = 0; i < 9; i++) k.glow(x + cos(i * 0.698) * 13.5, y + sin(i * 0.698) * 13.5, 6, 0xffcf95, 1.5, 0.36);
  for (let i = 0; i < 28; i++)
    k.lamp(x + cos(i * 0.2244) * (R + 0.2), y + sin(i * 0.2244) * (R + 0.2), 0.42, { color: 0xffe2b8, size: 0.14, power: 1.8 });
  k.solid((b) => {
    b.at(x, y, 0, 0);
    b.ink(0xc4beb0, H.stone).loft([[R + 0.5, 0], [R + 0.5, 0.32], [R, 0.33]], 48);
    // disc: thin silver edge, grey roof that rises gently to the middle
    b.ink(0xe6e6e2, H.white).loft([[G - 0.2, h - 0.05], [R - 0.3, h + 0.1], [R, h + 0.28], [R, h + 0.5], [R - 0.4, h + 0.66]], 56);
    b.ink(0x83898b, H.metal).loft([[R - 0.4, h + 0.64], [6, h + 1.1], [0, h + 1.2]], 56);
    b.ink(0x9da2a3, H.steel).loft([[8.1, h + 0.99], [8.1, h + 1.14], [7.8, h + 1.16], [7.8, h + 1.0]], 40);
    b.ink(0xffe0b0, H.neon).loft([[R + 0.03, h + 0.3], [R + 0.03, h + 0.4]], 56);
    // timber: the column flares into the ceiling, slats run from its foot to the edge of the disc
    const wood = 0x9a6a3c,
      prof = [[1.25, 0.35], [1.05, 1.6], [1.1, 3.4], [1.5, 5.2], [2.5, 7], [4.4, 8.6], [7.4, 9.6], [G - 0.3, 10.05], [R - 0.5, 10.3]];
    b.ink(0x4a2f18, H.lamp).loft(prof, 48); // timber that glows softly after dark
    b.ink(wood, H.lamp);
    const n = 48;
    for (let i = 0; i < n; i++) {
      const a = (i / n) * 2 * PI, c = cos(a), s = sin(a), t = [-s, c];
      for (let j = i % 2 ? 4 : 0; j < prof.length - 1; j++) {
        const [r0, y0] = prof[j], [r1, y1] = prof[j + 1], w0 = 0.02 + r0 * 0.026, w1 = 0.02 + r1 * 0.026, o = 0.13,
          v = (r, e, w) => b.P(c * r + t[0] * w, e, s * r + t[1] * w);
        // the outer face of the slat, then its sides
        b.quad(v(r0 + o, y0 - o, w0), v(r0 + o, y0 - o, -w0), v(r1 + o, y1 - o, -w1), v(r1 + o, y1 - o, w1));
      }
    }
    // gallery at half height with a glass rail, and a stair that winds round the column
    b.ink(0xdcd6c9, H.stone).loft([[4.8, 5.05], [G - 0.6, 5.05], [G - 0.6, 5.4]], 48);
    b.ink(0x6e5840, H.lamp).loft([[G - 0.6, 5.41], [4.8, 5.41]], 48).loft([[G - 0.1, 0.37], [0, 0.38]], 48); // oak floors
    b.ink(0xbfdadd, H.pane).loft([[G - 0.7, 5.4], [G - 0.7, 6.5]], 48).loft([[4.85, 5.4], [4.85, 6.5]], 32);
    for (let i = 0; i < 24; i++) {
      const a = i * 0.2, c = cos(a), s = sin(a);
      b.ink(0xc9c2b4, H.stone).at(x + c * 3.2, y - s * 3.2, -a, 0.35 + i * 0.205).box(0, 0, 0, 2.6, 0.16, 0.72);
      b.at(x, y, 0, 0);
    }
    // clear panes from floor to ceiling, held by thin fins
    b.ink(0xc9dcdc, H.pane).loft([[G, 0.35], [G, h]], 36);
    b.ink(0xb9bfbe, H.steel);
    for (let i = 0; i < 18; i++) { const a = (i / 18) * 2 * PI; b.rod([cos(a) * G, 0.35, sin(a) * G], [cos(a) * G, h, sin(a) * G], 0.05, 0.05, 5); }
    // long tables of oak on both floors
    b.ink(0x94683c, H.lamp);
    for (let i = 0; i < 12; i++) {
      const a = (i / 12) * 2 * PI + 0.2, r = i % 2 ? 9.2 : 7;
      b.at(x + cos(a) * r, y - sin(a) * r, -a, i % 3 ? 0.35 : 5.4).box(0, 0.78, 0, 3, 0.09, 1.1).box(-1.1, 0, 0, 0.1, 0.78, 0.9).box(1.1, 0, 0, 0.1, 0.78, 0.9);
    }
    b.ink(0xffe2b4, H.lamp);
    for (let i = 0; i < 30; i++) { const a = i * 2.399, r = 5 + (i % 6) * 1.45; b.at(x + cos(a) * r, y - sin(a) * r, 0, r > 9 ? 9.72 : 9.1 - (9 - r) * 0.18).box(0, 0, 0, 0.26, 0.1, 0.26); }
  }); // prettier-ignore
  k.glow(x, y, 13, 0xffc98c, 3, 0.4).glow(x, y, 21, 0xffc98c, 1.1, 0.12);
  // round benches and trees outside
  for (let i = 0; i < 7; i++) {
    const a = 0.7 + i * 0.52;
    k.tree(x + cos(a) * 19, y + sin(a) * 19, 0, 6 + (i % 3));
  }
}
