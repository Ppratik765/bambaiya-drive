// North of the substation: the Platinum block, the towers of upper Soi Chidlom and those along Phetchaburi Road.
import * as U from '../util.js';
import { H } from '../solid.js';
import { SHOPS } from '../sign.js';
import { frame, pt, plain, onWall, len, band, bar, skin, drum, rounded, pergola, hedge, glowLine, row, mix } from './tools.js'; // prettier-ignore
const { cos, sin, PI, hypot } = Math;
const none = (o) => ({ program: 'none', beacons: false, ...o });

// printed hangings: one tall word up the side, a plain picture beside it. u: metres along the front
const POSTERS = [
  { u: 14, word: 'SNEAKER WEEK', th: '', bg: '#16337a', ink: '#f3f0e6', hot: '#ff5a36', art: 'shoe' },
  { u: 75, word: 'NEW SEASON', th: '', bg: '#c9372a', ink: '#ffeedd', hot: '#f7b7a0', art: 'dress' },
  { u: 105, word: 'FOOD FLOOR', th: '', bg: '#efae2e', ink: '#43200f', hot: '#c8371e', art: 'bowl' },
];
function poster(c, x, y, a, b, { word, th, bg, ink, hot, art }) {
  c.fillStyle = bg;
  c.fillRect(x, y, a, b);
  const X = (u) => x + u * a,
    Y = (v) => y + v * a, // both in widths
    H_ = b / a,
    shape = (col, go) => {
      c.fillStyle = col;
      c.beginPath();
      go();
      c.fill();
    },
    arc = (u, v, r, p = 0, q = 7) => c.arc(X(u), Y(v), r * a, p, q);
  shape(hot, () => arc(0.64, H_ * 0.4, 0.44));
  if (art === 'shoe') {
    c.save();
    c.translate(X(0.62), Y(H_ * 0.4));
    c.rotate(-0.35);
    c.scale(a, a);
    shape(ink, () => {
      c.moveTo(-0.36, -0.16);
      c.quadraticCurveTo(-0.2, -0.06, -0.12, -0.2);
      c.quadraticCurveTo(0.02, -0.02, 0.2, 0);
      c.quadraticCurveTo(0.36, 0.02, 0.36, 0.13);
      c.lineTo(-0.36, 0.13);
      c.fill();
    });
    shape(bg, () => c.rect(-0.37, 0.09, 0.74, 0.035));
    for (let i = 0; i < 3; i++) shape(bg, () => c.rect(-0.05 + i * 0.07, -0.11 + i * 0.03, 0.03, 0.13));
    c.restore();
  } else if (art === 'dress') {
    shape(ink, () => {
      c.moveTo(X(0.56), Y(H_ * 0.4 - 0.4));
      c.lineTo(X(0.72), Y(H_ * 0.4 - 0.4));
      c.quadraticCurveTo(X(0.68), Y(H_ * 0.4 - 0.1), X(0.96), Y(H_ * 0.4 + 0.5));
      c.quadraticCurveTo(X(0.64), Y(H_ * 0.4 + 0.6), X(0.34), Y(H_ * 0.4 + 0.5));
      c.quadraticCurveTo(X(0.6), Y(H_ * 0.4 - 0.1), X(0.56), Y(H_ * 0.4 - 0.4));
    });
    shape(bg, () => c.rect(X(0.56), Y(H_ * 0.4 - 0.09), 0.17 * a, 0.03 * a));
  } else {
    shape(ink, () => arc(0.62, H_ * 0.4, 0.3, 0, PI));
    shape('#fff4df', () => c.ellipse(X(0.62), Y(H_ * 0.4), 0.3 * a, 0.07 * a, 0, 0, 7));
    c.strokeStyle = ink;
    c.lineWidth = 0.022 * a;
    for (const d of [0, 0.07]) {
      c.beginPath();
      c.moveTo(X(0.55 + d), Y(H_ * 0.4));
      c.lineTo(X(0.86 + d), Y(H_ * 0.4 - 0.46));
      c.stroke();
    }
  }
  const type = (t, u, v, long, high) => {
    c.save();
    c.translate(X(u), Y(v));
    c.rotate(-PI / 2);
    c.fillStyle = ink;
    c.textAlign = 'left';
    c.textBaseline = 'alphabetic';
    c.font = `600 ${high * a}px Noto Sans Devanagari, Noto Sans Devanagari, sans-serif`;
    const l = c.measureText(t).width;
    c.scale(Math.min(1.25, (long * a) / l), 1);
    c.fillText(t, 0, 0);
    c.restore();
  };
  type(word, 0.27, H_ - 0.08, H_ - 0.16, 0.24);
  c.fillStyle = ink;
  c.textAlign = 'center';
  c.textBaseline = 'alphabetic';
  c.font = `500 ${0.1 * a}px Noto Sans Devanagari, Noto Sans Devanagari, sans-serif`;
  c.fillText(th, X(0.64), Y(H_ - 0.14), 0.6 * a);
}

export default function* (k) {
  market(k);
  yield;
  sails(k);
  yield;
  jewel(k);
  yield;
  oval(k);
  yield;
  phetchaburi(k);
}

// ---- the shopping block on Ratchadamri Road's back lane: a panelled podium, an ink-black office tower with raked glass, a ribbed hotel slab ----
function market(k) {
  const b = k.take(4),
    f = frame(1137.3, 345.8, -0.168);
  k.style({ name: 'ch-pop-foot', from: 'mall-panels', wall: 0x2b2d2e, trim: 0x8d8f8e, ground: 5.8, floor: 2.6, bay: 3.5, side: 0.2, sill: 0.3, head: 0.3, p: 0, streetBay: 7, crown: 0, street: 'shop', dirt: 0.2 }); // prettier-ignore
  // cladding in tall sheets; lamps on the canopy wash it from below
  k.style({ name: 'ch-pop-panel', from: 'blank-metal', wall: 0xa3a29c, joint: [2.7, 10.2], gap: 0.05, vary: 0.1, dirt: 0.28, floor: 2, crown: 28.6, glow: [0xffe3c4, 0.4] }); // prettier-ignore
  k.style({
    name: 'ch-pop-front',
    from: 'mall-glass',
    bay: 2.7,
    floor: 6.6,
    ground: 8,
    glass: 0x2a363c,
    trim: 0xc4c2ba,
    fins: [2, 0.2, 0.5],
    slab: [0.5, 0.4],
    lit: 1.25,
    warm: 0.62,
  });
  const T = [1256.5, 420, 1304, 410, 1310.5, 454, 1262, 465],
    O = [[T[0], T[1]], [T[2], T[3]], [T[4], T[5]], [T[6], T[7]]]; // prettier-ignore
  const F = b.foot,
    m = F.length,
    front = (i) => F[i][0] < 1151 && F[(i + 1) % m][0] < 1151,
    styles = {};
  F.forEach((p, i) => front(i) && (styles[i] = 'ch-pop-front'));
  k.tower(F, 0, 40, 'ch-pop-front', {
    styles,
    skip: F.map((_, i) => i).filter((i) => !front(i)),
    seed: 0.42,
    roof: none({ surface: 'ch-roof-grey', parapet: 1.5 }),
  });
  k.tower(F, 0, 8.4, 'ch-pop-foot', { skip: F.map((_, i) => i).filter(front), seed: 0.42, roof: false });
  // cladding: big blocks in three greys, never the same one above another, parted by dark clefts with a line of light in them
  const TONE = [1.75, 1.02, 0.5];
  const block = (p, r, u0, u1, n) => {
    const L = len(p, r),
      o = 0.4,
      nx = ((r[1] - p[1]) / L) * o,
      ny = (-(r[0] - p[0]) / L) * o,
      at = (u) => [mix(p[0], r[0], u / L) + nx, mix(p[1], r[1], u / L) + ny],
      cut = 18.2 + ((n * 7) % 3) * 5.1;
    for (const [h0, h1, t] of [
      [8, cut, TONE[n % 3]],
      [cut, 40.2, TONE[(n + 1 + (n % 2)) % 3]],
    ])
      k.surface((t, z) => [...at(mix(u0, u1, t)), mix(h0, h1, z)], 1, 1, 'ch-pop-panel', { L: u1 - u0, y0: 8, H: 32.2, up: true, blank: true, seed: 0.3, tint: [t, t, t * 0.985] }); // prettier-ignore
    k.solid((q) => {
      onWall(q, p, r).ink(0x8f8f8b, H.steel);
      const c = Math.round((u1 - u0) / 2.7);
      for (let i = 0; i <= c; i++) bar(q, mix(u0, u1, i / c) - 0.06, 8, 0.12, 32.2, 0, i % c ? 0.52 : 0.6);
      bar(q, u0, cut - 0.1, u1 - u0, 0.2, 0.3, 0.55);
    });
  };
  let run = 0;
  F.forEach((p, i) => {
    if (front(i)) return;
    const r = F[(i + 1) % m],
      L = len(p, r),
      c = Math.max(1, Math.round(L / 27)),
      w = (L - (c - 1) * 3.2) / c;
    for (let j = 0; j < c; j++) block(p, r, j * (w + 3.2), j * (w + 3.2) + w, run++);
    k.solid((q) => {
      for (let j = 1; j < c; j++) {
        const u = j * (w + 3.2) - 3.2;
        onWall(q, p, r).ink(0x14181a, H.mirror);
        bar(q, u, 7, 3.2, 33.2, -0.2, 0.04);
        q.ink(0xb9c8e2, H.neon).box(u + 0.35, 8.4, 0.12, 0.3, 30, 0.08);
      }
      // canopy over the shop fronts
      onWall(q, p, r)
        .ink(0xd8d6cf, H.white)
        .box(L / 2, 6.9, 1.2, L, 0.4, 2.6);
      q.ink(0xffe4bf, H.lamp);
      for (let u = 2; u < L - 1; u += 4) q.box(u, 6.8, 1.5, 1.6, 0.1, 0.25);
    });
  });
  const S = [f(0, 0), f(150, 0)];
  // the west end looks towards Ratchadamri Road: screen, name, lit canopy
  const E = [f(4.4, 48.4), f(0, 0)];
  k.screen({ wall: E, t: 0.42, h: 13, w: 24, high: 14, power: 1.15 });
  k.sign({
    text: 'PLATINUM POP',
    wall: E,
    t: 0.42,
    h: 29.5,
    w: 26,
    high: 3.2,
    style: 'letters',
    color: 0xffffff,
    depth: 0.4,
    out: 0.4,
    bright: 1.2,
  });
  k.sign({
    text: 'PLATINUM POP',
    wall: S,
    t: 0.9,
    h: 32.5,
    w: 24,
    high: 3,
    style: 'letters',
    color: 0xffe9c4,
    depth: 0.4,
    out: 0.3,
  });
  k.screen({ wall: S, t: 44.3 / 150, h: 21, w: 18, high: 11, power: 1 });
  // hangings over the pale blocks
  POSTERS.forEach(
    (o, i) =>
    k.sign({ draw: (c, x, y, a, b) => poster(c, x, y, a, b, o), seed: 21 + i, px: 24, wall: S, t: o.u / 150, h: 17.5, w: 8.6, high: 18, out: 0.75, depth: 0.1, bright: 0.75 }), // prettier-ignore
  );
  // the name again down a dark panel at the foot of the black tower
  k.solid((q) => {
    onWall(q, F[12], F[13]).ink(0x1c1f21, H.steel);
    bar(q, 21, 11, 6, 27, 0, 0.8);
  });
  k.sign({ text: 'PLATINUM POP', upright: true, wall: [F[12], F[13]], t: 24 / len(F[12], F[13]), h: 12, w: 4, high: 25, style: 'letters', color: 0xffffff, depth: 0.3, out: 0.95, bright: 1.2 }); // prettier-ignore
  for (let i = 0; i < 5; i++)
    k.sign({ shop: SHOPS[[23, 19, 33, 15, 3][i]], wall: S, t: (20 + i * 25) / 150, h: 7.5, w: 7, high: 1.9, out: 2.4, depth: 0.25, bright: 1.1 }); // prettier-ignore
  // roof deck: planted strip and a row of coolers in front of the black tower, sheds and tanks to the south
  for (let i = 0; i < 5; i++)
    for (let j = 0; j < 2; j++) k.coolingTower(...f(120 + i * 5, 70.4 - j * 4.4), 38.5, 1.9, { h: 3.8 });
  hedge(k, f(112, 54), f(146, 54), 38.6, { step: 1.1, s: 1.5 });
  k.plantRoom(...f(130, 58.6), 38.5, { L: 27, W: 5.6, H: 4.2, a: f.a, style: 'ch-grille' });
  for (let i = 0; i < 4; i++) k.tank(...f(147, 20 + i * 4.2), 38.5, 1.6, 3.4);
  k.plantRoom(...f(146, 62), 38.5, { L: 5, W: 8, H: 3.4, a: f.a });
  // sunken square with planting, frames and tubs at the south-east corner, stairs and vents along the edges
  k.flat(f.box(128, 32, 138, 42), 38.55, 'roof-dark');
  k.solid((q) => band(plain(q, 0xdcdad2, H.white), f.box(128, 32, 138, 42), 38.5, 0.9, 0.3, 0.3));
  for (let i = 0; i < 9; i++) k.shrub(...f(130 + (i % 3) * 3, 34 + Math.floor(i / 3) * 3), 38.6, 2);
  for (let i = 0; i < 4; i++) pergola(k, f, 119 + i * 7.2, 3, 124 + i * 7.2, 11, 38.5, { high: 2.8, step: 1 });
  hedge(k, f(118, 13), f(146, 13), 38.6, { step: 1.5, s: 1.4, tall: 3.6 });
  k.stairHut(...f(96, 30), 38.5, { a: f.a }).stairHut(...f(112, 86), 38.5, { a: f.a });
  k.duct([f(90, 40), f(112, 40), f(112, 50)], 38.5, { w: 1.4 }).pipes([f(20, 44), f(100, 33)], 38.5, { w: 1.1 });
  for (let i = 0; i < 9; i++) k.part('mushroom', ...f(32 + i * 8, 30), 38.5, { s: 1.5 });
  for (let i = 0; i < 6; i++) k.part('vrf', ...f(8, 26 + i * 3), 38.5, { a: f.a + PI / 2 });
  k.skylight(f.box(40, 33, 78, 40), 38.5);

  // ---- the black tower. Its glass runs on past the roof, rising from the south-west corner to the north-east one
  k.style({ name: 'ch-pop-in', from: 'crown-screen', crown: 28, glow: [0x9cc4ff, 0.9] });
  k.style({
    name: 'ch-pop-rib',
    from: 'ch-ink',
    bay: 1.55,
    fins: [3, 0.55, 0.95],
    trim: 0xc9cdcb,
    slab: [0.35, 0.18],
    sill: 0.5,
    shine: 0.3,
  });
  const top = [147.5, 152, 176, 160];
  skin(k, O, 38, top, 'ch-ink', { styles: { 0: 'ch-pop-rib' }, deck: 143.6, inside: 'ch-pop-in', seed: 0.23 });
  k.flat(O, 143.8, 'roof-white');
  k.solid((q) => {
    // pale arrises and the two lines that divide the west face in three
    plain(q, 0xe9ebe8, H.white);
    band(q, O, top.map((y) => y - 0.2), 0.55, 0.28, 0.4); // prettier-ignore
    const p = O[3],
      r = O[0],
      L = len(p, r);
    onWall(q, p, r);
    for (const t of [0.004, 0.335, 0.667, 0.985]) bar(q, t * L, 40, 0.42, mix(top[3], top[0], t) - 40, 0, 0.62);
    q.ink(0xd9ecff, H.neon);
    for (const t of [0.335, 0.667]) q.box(t * L + 0.21, 40, 0.68, 0.26, mix(top[3], top[0], t) - 40.6, 0.08);
    onWall(q, O[2], O[3]).ink(0xd6dad8, H.white);
    for (let i = 1; i < 8; i++) bar(q, (i / 8) * 49.5, 40, 0.3, mix(top[2], top[3], i / 8) - 40, 0, 0.5);
    // saw-tooth stays behind the raised glass
    q.ink(0xb9bfbd, H.steel);
    for (const [i, n] of [
      [1, 15],
      [2, 16],
    ]) {
      // prettier-ignore
      const s = O[i],
        e = O[(i + 1) % 4],
        l = len(s, e);
      onWall(q, s, e, 143.8);
      for (let j = 1; j < n; j++) {
        const u = (j / n) * l,
          h = mix(top[i], top[(i + 1) % 4], j / n) - 144.6;
        if (h > 3) q.rod([u, 0, -3.4], [u, h, -0.35], 0.14, 0.14, 4).rod([u, h * 0.5, -1.9], [u, h * 0.5, -0.35], 0.1, 0.1, 4);
      }
    }
  });
  const g = frame(...O[0], -0.207);
  k.plantRoom(...g(25, 27), 143.8, { L: 26, W: 15, H: 5, a: g.a, style: 'ch-grille' });
  k.plantRoom(...g(22, 11), 143.8, { L: 34, W: 5, H: 2.6, a: g.a, style: 'plant-metal' });
  for (let i = 0; i < 4; i++) k.coolingTower(...g(12 + i * 5, 38.5), 143.8, 2, { h: 3.6 });
  k.gondola(...g(41, 14), 143.8, { a: g.a })
    .mast(...g(26, 28), 148.6, 14)
    .dish(...g(17, 26), 148.6, 1.5);
  k.pipes([g(5, 18), g(43, 18)], 143.8, { w: 1.2 }).duct([g(8, 33), g(36, 33)], 143.8, { w: 1.3 });
  O.forEach((p, i) => k.beacon(...U.inset(O, 0.5)[i], top[i] + 0.4, { period: 1.9, size: 0.8, phase: 0.35 }));

  // ---- the hotel slab: warm grey ribbons, a pale stair end with two files of windows
  k.style({ name: 'ch-slab', from: 'hotel-grid', bay: 3.7, floor: 3.15, side: 0.12, sill: 0.95, head: 0.3, recess: 0.18, corner: 0.2, crown: 2.4, mat: 'metal', wall: 0x857c71, trim: 0x4b4640, joint: [3.7, 0], slab: [0.28, 0.42], fins: [4, 0.4, 0.5], glass: 0x2b3236, street: 'none', lit: 1, warm: 0.88, dirt: 0.3 }); // prettier-ignore
  k.style({ name: 'ch-slab-end', from: 'hotel-grid', bay: 6.4, floor: 3.15, side: 2.1, sill: 0.8, head: 0.55, mat: 'plaster', wall: 0xd3cab9, joint: [0, 3.15], corner: 0.4, crown: 2.4, panes: [1, 1], street: 'none', slab: [0, 0], lit: 0.7 }); // prettier-ignore
  const R = f.box(25, 6.6, 84, 20.6);
  k.tower(R, 38, 122, 'ch-slab', {
    styles: { 1: 'ch-slab-end', 3: 'ch-slab-end' },
    seed: 0.77,
    roof: { program: 'hotel', surface: 'ch-roof-grey', parapet: 1.4, seed: 0.31, beacons: true },
  });
  k.solid((q) => {
    band(plain(q, 0xdad2c2, H.white), R, 121.6, 0.9, 0.5, 0.5);
    onWall(q, R[3], R[0]).ink(0xe8e0cf, H.white);
    bar(q, 6.3, 38, 1.2, 84, 0, 0.7);
  });
  k.sign({
    text: 'POP HOTEL',
    wall: [R[3], R[0]],
    h: 112,
    w: 10,
    high: 2.4,
    style: 'letters',
    color: 0xff5a86,
    out: 0.85,
    depth: 0.3,
    bright: 1.3,
  });
  k.sign({
    text: 'POP HOTEL',
    wall: [R[0], R[1]],
    t: 0.8,
    h: 118.5,
    w: 14,
    high: 2.4,
    style: 'letters',
    color: 0xff5a86,
    out: 0.65,
    depth: 0.3,
    bright: 1.3,
  });
  k.tower(f.box(11, 5, 25, 27), 38, 49, 'ch-lobby', {
    roof: { program: 'garden', surface: 'roof-white', parapet: 1.2, beacons: false, seed: 0.2 },
  });
}

// ---- two towers with sails: a dark skin sweeps up the street side of each from the pavement to a rounded crown ----
function sails(k) {
  const b = k.take(79);
  for (const i of [492, 508, 520, 569]) k.take(i); // slivers of the same block, under the big tower's shadow in the survey
  k.style({ name: 'ch-sail', from: 'condo-glass', bay: 1.7, floor: 5.02, corner: 0, crown: 0, wall: 0x151c20, glass: 0x070b0e, trim: 0x9ba09d, shine: 0.13, fins: [0, 0, 0], slab: [0.3, 0.14], street: 'none', lit: 0.6, dirt: 0.1 }); // prettier-ignore
  k.style({ name: 'ch-sail-pale', from: 'office-sun', bay: 3.4, floor: 3.35, corner: 0.2, crown: 0, wall: 0xb9b8b1, trim: 0xc6c6c0, mat: 'metal', night: 'flat', room: 'flat', louvres: [2, 0.42, 0.5], fins: [0, 0, 0], slab: [0.42, 0.5], balcony: 0, glass: 0x222d32, street: 'none', lit: 1, warm: 0.75, dirt: 0.25 }); // prettier-ignore
  k.style({
    name: 'ch-sail-in',
    from: 'blank-metal',
    wall: 0x8f9391,
    joint: [2, 3.35],
    gap: 0.12,
    crown: 40,
    glow: [0xffc98a, 0.9],
  });
  k.style({ name: 'ch-sail-core', from: 'condo-balcony', bay: 3.2, floor: 3.35, corner: 0.3, crown: 1, wall: 0x23292c, trim: 0x596064, rail: 'glass', slab: [0.3, 0.9], balcony: 0.9, glass: 0x10171b, shine: 0.12, street: 'none', lit: 0.9, dirt: 0.15 }); // prettier-ignore
  const f = frame(1473, 127.8, -0.176);
  k.tower(b.foot, 0, 12, 'ch-lobby', { seed: 0.3, roof: { program: 'garden', parapet: 1, beacons: false, keep: [[...f(7, 16), 18], [1519, 128, 24]], surface: 'ch-roof-grey' } }); // prettier-ignore
  sail(k, f, {
    u: 0.6,
    w: 0.6,
    L: 14.6,
    W: 29.6,
    H: 81,
    crown: [79, 80, 82, 81],
    edge: [
      [0, 0.06],
      [0.4, 0.26],
      [0.72, 0.42],
      [0.86, 0.6],
      [0.905, 0.81],
      [0.94, 1],
      [1, 1],
    ],
    r: [3, 5, 1.6],
    lattice: false,
    seed: 0.14,
  });
  const g = frame(1499.9, 110, -0.176);
  sail(k, g, {
    u: 0.8,
    w: 0.8,
    L: 29,
    W: 42,
    H: 150,
    crown: [131, 131, 166, 152],
    edge: [
      [0, 0.04],
      [0.23, 0.33],
      [0.4, 0.51],
      [0.65, 0.68],
      [0.75, 0.86],
      [0.84, 0.98],
      [0.9, 1],
      [1, 1],
    ],
    r: [8, 9, 5],
    lattice: true,
    seed: 0.61,
  });
}
// corner u, w; size L (east-west) x W (north-south); H: height where the sail meets the crown; crown: height at the corners SW SE NE NW;
// edge: the sail's upper edge over the street side, [way from south to north, share of H]; r: radii of the corners SE NE NW
function sail(k, f, { u, w, L, W, H: top, crown, edge, r, lattice, seed }) {
  const x1 = u + L,
    w1 = w + W,
    base = 11,
    deck = Math.min(...crown) - 4,
    high = Math.max(...crown);
  // a smooth line through the points measured on the photo
  const rise = (s) => {
      let i = 0;
      while (i < edge.length - 2 && edge[i + 1][0] < s) i++;
      const at = (j) => edge[U.clamp(j, 0, edge.length - 1)],
        [p, q, n, z] = [at(i - 1), at(i), at(i + 1), at(i + 2)],
        g = n[0] - q[0],
        t = U.clamp((s - q[0]) / g, 0, 1),
        m0 = ((n[1] - p[1]) / (n[0] - p[0])) * g,
        m1 = ((z[1] - q[1]) / (z[0] - q[0])) * g,
        y = q[1] * (1 + 2 * t) * (1 - t) ** 2 + m0 * t * (1 - t) ** 2 + n[1] * t * t * (3 - 2 * t) + m1 * t * t * (t - 1);
      return U.clamp(top * y, base + 0.4, top);
    },
    ease = (t) => t * t * (3 - 2 * t),
    ring = (a, c) => {
      const s = ease(U.clamp((c - w) / W, 0, 1)),
        e = U.clamp((a - u) / L, 0, 1);
      return mix(mix(crown[0], crown[1], e), mix(crown[3], crown[2], e), s);
    };
  // the plan as a list of [u, w]: south face, then round by east and north to the start of the sail
  const S = [[u, w], [x1 - r[0], w]], // prettier-ignore
    B = [];
  const turn = (cu, cw, rad, a) => {
    for (let i = 0; i <= 8; i++) B.push([cu + cos(a + (i / 8) * PI * 0.5) * rad, cw + sin(a + (i / 8) * PI * 0.5) * rad]);
  };
  turn(x1 - r[0], w + r[0], r[0], -PI / 2);
  for (let i = 1; i < 6; i++) B.push([x1, mix(w + r[0], w1 - r[1], i / 6)]);
  turn(x1 - r[1], w1 - r[1], r[1], 0);
  turn(u + r[2], w1 - r[2], r[2], PI / 2);
  const wn = w1 - r[2],
    N = 26,
    V = [];
  for (let i = 0; i <= N; i++) V.push([u, mix(wn, w, i / N)]);
  const topW = (c) => {
    const s = (c - w) / W,
      full = edge[edge.length - 2][0];
    return s > full ? mix(top, ring(u, wn), ease(U.clamp((s - full) / ((wn - w) / W - full), 0, 1))) : rise(s);
  };
  const wall = (P, style, tops, sd) => drum(k, P.map((p) => f(...p)), base, (x, y, i) => tops(...P[i]), style, { open: true, up: true, seed: sd, H: high - base }); // prettier-ignore
  wall(B, 'ch-sail', ring, seed);
  wall(V, 'ch-sail', (a, c) => topW(c), seed);
  wall(S, 'ch-sail-pale', ring, seed + 0.3);
  // the flats behind, seen over the sail's edge
  const back = [f(u + 2.6, wn), f(u + 2.6, w + 1.4)];
  k.wall(back, base, deck, 'ch-sail-core', { up: true, seed: seed + 0.4 });
  // roof and the inside of the crown
  const I = U.inset([[u, w], ...B].map((p) => f(...p)), 0.7); // prettier-ignore
  k.flat(I, deck, 'roof-white');
  drum(k, [...I].reverse(), deck, (x, y, i) => (i === I.length - 1 ? crown[0] : ring(...B[I.length - 2 - i])) - 0.1, 'ch-sail-in', { relief: false, blank: true, up: true }); // prettier-ignore
  // the pale edge that follows the whole curve: up the sail, round the crown, back along the south face
  const P = [];
  for (let i = N; i >= 0; i--) P.push([V[i], topW(V[i][1])]);
  for (let i = B.length - 1; i >= 0; i--) P.push([B[i], ring(...B[i])]);
  P.push([S[0], crown[0]]);
  k.solid((b) => {
    plain(b, 0xc2c4be, H.white);
    const c = [u + L / 2, w + W / 2],
      side = ([p, q], d) => {
        const x = p - c[0],
          y = q - c[1],
          l = hypot(x, y);
        return f(p + (x / l) * d, q + (y / l) * d);
      },
      t = 1.25;
    for (const lit of [0, 1]) {
      if (lit) b.ink(0xffe8c6, H.neon); // a thin line tucked under the edge
      for (let i = 0; i + 1 < P.length; i++) {
        const [p, a] = P[i],
          [q, e] = P[i + 1],
          po = side(p, lit ? 0.95 : 0.9),
          qo = side(q, lit ? 0.95 : 0.9),
          pi = side(p, -0.7),
          qi = side(q, -0.7);
        if (lit) {
          b.quad(pt(b, qo, e - 1.85), pt(b, po, a - 1.85), pt(b, po, a - 1.4), pt(b, qo, e - 1.4));
          continue;
        }
        // clockwise from above, so the outside lies on the left
        b.quad(pt(b, qo, e - t), pt(b, po, a - t), pt(b, po, a), pt(b, qo, e));
        b.quad(pt(b, qo, e), pt(b, po, a), pt(b, pi, a), pt(b, qi, e));
        b.quad(pt(b, pi, a - t), pt(b, qi, e - t), pt(b, qi, e), pt(b, pi, a));
        b.quad(pt(b, po, a - t), pt(b, qo, e - t), pt(b, qi, e - t), pt(b, pi, a - t));
      }
    }
    if (lattice) {
      // crossing bars over the flats behind
      const l = len(...back),
        n = 5,
        step = 11;
      onWall(b, ...back).ink(0xb9bdb9, H.white);
      for (let y = 28; y < deck - 2; y += step)
        for (let i = 0; i < n; i++) {
          const x0 = (i * l) / n,
            x2 = ((i + 1) * l) / n,
            hi = Math.min(deck - 1, y + step);
          b.rod([x0, y, 1.1], [x2, hi, 1.1], 0.14, 0.14, 4).rod([x2, y, 1.1], [x0, hi, 1.1], 0.14, 0.14, 4);
        }
    }
  });
  k.plantRoom(...f(u + L * 0.62, w + W * 0.5), deck, {
    L: W * 0.42,
    W: L * 0.4,
    H: 4.4,
    a: f.a + PI / 2,
    style: 'plant-concrete',
  });
  for (let i = 0; i < 4; i++) k.tank(...f(u + L * 0.88, w + W * (0.32 + i * 0.1)), deck, 1.15, 2.6);
  for (let i = 0; i < 3; i++) k.coolingCell(...f(u + L * 0.34, w + W * (0.3 + i * 0.12)), deck, 2.4, { a: f.a });
  if (lattice) k.mast(...f(u + L * 0.62, w + W * 0.6), deck + 4.2, 9);
  k.beacon(...f(x1 - 1, w1 - r[1]), ring(x1, w1)).beacon(...f(x1 - 0.5, w + r[0]), ring(x1, w), { phase: 0.6 });
}

// ---- the tower and the villa of Soi Chidlom: black glass in a staggered white frame, three floors to each cell ----
function jewel(k) {
  const a = k.take(202),
    v = k.take(200);
  k.take(668);
  k.style({ name: 'ch-jewel', from: 'condo-glass', bay: 1.4, floor: 3.55, corner: 0, crown: 0, sill: 0.25, head: 0.1, wall: 0x0d1216, glass: 0x0b1216, trim: 0x1d2326, shine: 0.24, slab: [0.12, 0.05], street: 'none', roomBays: 3, lit: 0.75, warm: 0.8, dirt: 0.08 }); // prettier-ignore
  const f = frame(1369.2, 245, -0.165),
    base = 11,
    top = 181.4;
  k.tower(a.foot, 0, base, 'ch-lobby', { seed: 0.8, roof: none({ surface: 'ch-planks', parapet: 1 }) });
  hedge(k, f(1, 1), f(1, 32), base - 0.8, { step: 1.3, s: 1.5, tall: 5 });
  const R = f.box(2.2, 1.6, 27.8, 27.4);
  k.tower(R, base - 1, top, 'ch-jewel', {
    seed: 0.51,
    roof: { program: 'hotel', surface: 'ch-planks', parapet: 0.6, beacons: false, seed: 0.62 },
  });
  // staggered frame in front of a wall: n columns of cells. Turned: rails run through and the uprights step instead.
  const mesh = (b, p, q, { n, cell, y0, y1, t, d, only, turned }) => {
    const L = len(p, q),
      s = L / n,
      quad = (x0, x1, h0, h1) => {
        b.quad(b.P(x0, h0, d), b.P(x1, h0, d), b.P(x1, h1, d), b.P(x0, h1, d));
        b.quad(b.P(x0, h1, d), b.P(x1, h1, d), b.P(x1, h1, 0), b.P(x0, h1, 0));
        b.quad(b.P(x0, h0, 0), b.P(x1, h0, 0), b.P(x1, h0, d), b.P(x0, h0, d));
      };
    onWall(b, p, q);
    if (turned) {
      const m = Math.round((y1 - y0) / cell);
      for (let i = 0; i <= m; i++) {
        const y = y0 + ((y1 - y0) * i) / m;
        bar(b, -d, y - t / 2, L + 2 * d, t, 0, d);
        if (i < m) for (let j = i % 2 ? 0.5 : 0; j <= n; j++) bar(b, j * s - t / 2, y + t / 2, t, (y1 - y0) / m - t, 0, d * 0.96);
      }
      return;
    }
    for (let j = 0; j <= n; j++) if (!only || only(j) || only(j - 1)) bar(b, j * s - t / 2, y0, t, y1 - y0 - (j % 2) * 2.4, 0, d);
    for (let j = 0; j < n; j++) {
      if (only && !only(j)) continue;
      for (let y = y0 + (j % 2 ? cell * 0.5 : 0.4); y < y1 - 0.5; y += cell) quad(j * s + t / 2, (j + 1) * s - t / 2, y, y + t);
    }
  };
  k.solid((b) => {
    b.ink(0xe6e3da, H.white);
    // the south side is left dark but for the cells that turn the corners
    R.forEach((p, i) =>
      mesh(b, p, R[(i + 1) % 4], {
        n: 6,
        cell: 10.65,
        y0: base,
        y1: top + 6.5,
        t: 0.42,
        d: 0.7,
        only: i ? null : (j) => j === 0 || j === 5,
      }),
    );
    b.ink(0xffdfb9, H.neon); // light in the soffits of the top cells
    for (let i = 0; i < 4; i++) {
      onWall(b, R[i], R[(i + 1) % 4]);
      const L = len(R[i], R[(i + 1) % 4]);
      for (let j = 0; j < 6; j++)
        if (i || j === 0 || j === 5) b.box((j + 0.5) * (L / 6), top + 1.1, 0.4, L / 6 - 0.8, 0.35, 0.12);
    }
  });
  R.forEach((p) => k.beacon(...p, top + 6.6, { period: 1.9, size: 0.85, phase: 0.1 }));
  k.sign({
    text: '28 CHIDLOM',
    wall: [R[3], R[0]],
    t: 0.5,
    h: 6.6,
    w: 9,
    high: 1.3,
    style: 'letters',
    color: 0xffe2b0,
    out: 2.6,
  });

  // the villa: the same glass with the pattern lying on its side
  const g = frame(1416.6, 240.3, -0.19),
    V = g.box(2.4, 2.4, 26.6, 31.6);
  k.tower(v.foot, 0, 11, 'ch-lobby', { seed: 0.5, roof: none({ surface: 'ch-planks', parapet: 1 }) });
  k.tower(V, 10, 78, 'ch-jewel', {
    seed: 0.33,
    roof: { program: 'condo', surface: 'roof-dark', parapet: 1, beacons: true, seed: 0.7 },
  });
  k.solid((b) => {
    b.ink(0xe0ddd4, H.white);
    V.forEach((p, i) =>
      mesh(b, p, V[(i + 1) % 4], { n: i % 2 ? 6 : 5, cell: 7.1, y0: 11, y1: 78.4, t: 0.34, d: 0.75, turned: true }),
    );
  });
  k.tower([f(29.6, 14), g(-0.4, 9), g(1.2, 18), f(31, 23)], 0, 9, 'ch-lobby', {
    roof: none({ surface: 'roof-green', parapet: 0.6 }),
  });
}

// ---- the oval tower: a rounded shaft whose top is cut on the slant, with a garden in the bowl ----
function oval(k) {
  const b = k.take(219),
    f = frame(1393.6, 496.9, -0.198),
    P = rounded(f, 1.2, 1.2, 26.9, 32.2, [8.5, 9.5, 9.5, 8.5], 9);
  k.style({ name: 'ch-oval', from: 'condo-balcony', bay: 3.2, floor: 3.5, corner: 0, crown: 0, side: 0.08, sill: 0.1, wall: 0x4a4f50, trim: 0xb6bab6, spandrel: 'glass', mat: 'metal', slab: [0.5, 0.95], balcony: 0.95, rail: 'glass', glass: 0x1b262c, shine: 0.24, street: 'none', lit: 0.95, warm: 0.7, dirt: 0.15 }); // prettier-ignore
  k.style({ name: 'ch-oval-in', from: 'blank-metal', wall: 0xaeb2ae, joint: [2.2, 3.5], crown: 46, glow: [0xffc07a, 1] });
  k.tower(b.foot, 0, 13, 'ch-park', { seed: 0.2, styles: { 1: 'ch-lobby' }, roof: none({ surface: 'ch-planks', parapet: 1 }) });
  const local = (x, y) => {
      const dx = x - 1393.6,
        dy = y - 496.9;
      return -dx * sin(f.a) + dy * cos(f.a);
    },
    top = (x, y) => {
      const t = U.clamp((local(x, y) - 1.2) / 31, 0, 1);
      return 152 - 42 * (t * t * (3 - 2 * t) * 0.55 + t * 0.45);
    };
  drum(k, P, 12, top, 'ch-oval', { seed: 0.37 });
  const I = U.inset(P, 1.7);
  // inside of the bowl: garden to the north, plant deck to the south, a glazed step between them
  const cutAt = (w, keepNorth) => {
    const c = -sin(f.a),
      s = cos(f.a),
      d = c * f(0, w)[0] + s * f(0, w)[1];
    return keepNorth ? U.cut(I, c, s, d) : U.cut(I, -c, -s, -d);
  };
  const nor = cutAt(17.5, true),
    mid = U.cut(cutAt(17.5, false), -sin(f.a), cos(f.a), -sin(f.a) * f(0, 10.5)[0] + cos(f.a) * f(0, 10.5)[1]),
    sou = cutAt(10.5, false);
  k.flat(nor, 106.4, 'ch-lawn').flat(mid, 113.4, 'ch-planks').flat(sou, 128, 'roof-white');
  k.wall([f(25, 17.5), f(3, 17.5)], 106.4, 114.2, 'ch-lobby', { up: true });
  k.wall([f(25, 10.5), f(3, 10.5)], 113.4, 129, 'ch-lobby', { up: true });
  drum(k, [...I].reverse(), 105, (x, y) => top(x, y) - 0.1, 'ch-oval-in', { seed: 0.1, relief: false });
  for (let i = 0; i < 16; i++) {
    const a = i * 2.4,
      r = 4 + (i % 4) * 2.1,
      p = f(14 + cos(a) * r, 24 + sin(a) * r * 0.55);
    i % 3 ? k.tree(...p, 106.4, 5 + (i % 5)) : k.palm(...p, 106.4, 7);
  }
  hedge(k, f(6, 15), f(22, 15), 113.6, { step: 1.2, s: 1.4 });
  k.plantRoom(...f(14, 6), 128, { L: 12, W: 6, H: 5, a: f.a })
    .tank(...f(22, 7.5), 128, 1.3, 3)
    .tank(...f(6, 7.5), 128, 1.3, 3);
  k.solid((q) => {
    plain(q, 0xb8bcb8, H.white);
    band(q, P, P.map((p) => top(...p) - 0.9), 1.3, 0.8, 1.9); // prettier-ignore
    q.ink(0xffecd0, H.neon);
    band(q, P, P.map((p) => top(...p) - 1.5), 0.45, 0.86, -0.4); // prettier-ignore
  });
  k.glow(...f(14, 24), 13, 0xffc070, 1.6, 106.6);
  for (const i of [3, 13, 23, 33]) k.beacon(...P[i], top(...P[i]) + 0.4, { period: 1.9, size: 0.8, phase: 0.7 });
}

// ---- towers and offices along Phetchaburi Road ----
function phetchaburi(k) {
  // cream condominium of the nineties: files of balconies, stepped and arched crown
  {
    const b = k.take(141),
      f = frame(1349.6, 499.4, -0.231);
    k.style({ name: 'ch-cream', from: 'condo-balcony', bay: 3.5, floor: 3.05, corner: 0.6, crown: 1.4, wall: 0xd3c9b6, trim: 0x5a5148, rail: 'bars', slab: [0.24, 1], balcony: 1, street: 'none', lit: 0.85, dirt: 0.5 }); // prettier-ignore
    k.style({ name: 'ch-cream-flat', from: 'ch-cream', glow: [0xffb870, 0.8], slab: [0.18, 0.16], balcony: 0, rail: 'none', side: 0.75, sill: 0.8, head: 0.5, recess: 0.2, glass: 0x33403f, relief: { ac: 0.5, canopy: 0 } }); // prettier-ignore
    k.tower(b.foot, 0, 14, 'ch-park', {
      seed: 0.12,
      roof: { program: 'garden', surface: 'roof-green', beacons: false, keep: [[...f(15, 23), 25]] },
    });
    const R = f.box(5, 4, 25, 42.5),
      flat = (o) => none({ surface: 'ch-roof-grey', parapet: 1.1, edgeTint: [1.25, 1.2, 1.1], ...o });
    k.tower(R, 13, 84, 'ch-cream-flat', { seed: 0.44, roof: flat() });
    // projecting bays with the balconies
    for (const [u0, w0, u1, w1, h] of [[3.4, 8, 26.6, 17, 82], [3.4, 29, 26.6, 38, 82], [10, 2.4, 20, 44, 88]]) k.tower(f.box(u0, w0, u1, w1), 13, h, 'ch-cream', { seed: 0.44, roof: flat() }); // prettier-ignore
    k.tower(f.box(7.5, 9, 22.5, 37), 83, 91, 'ch-cream-flat', { seed: 0.2, roof: flat() });
    k.tower(f.box(9.5, 13, 20.5, 33), 90, 97, 'ch-cream-flat', { seed: 0.7, roof: flat({ program: 'office' }) });
    k.tower(f.box(11, 18.5, 19, 27.5), 96, 104, 'ch-lit', { roof: none({ surface: 'roof-white', beacons: true }) });
    k.solid((q) => {
      // barrel arches that close the ends of the top floors
      q.ink(0xe6dfcf, H.white);
      for (const [w, dir] of [
        [9, 1],
        [37, -1],
      ]) {
        // prettier-ignore
        const [x, y] = f(15, w);
        q.at(x, y, f.a, 91);
        const r = 6.4,
          n = 10;
        for (let i = 0; i < n; i++) {
          const p = (i / n) * PI,
            t = ((i + 1) / n) * PI,
            c = [cos(p) * r, sin(p) * r * 0.75],
            d = [cos(t) * r, sin(t) * r * 0.75],
            z = -dir * 7;
          q.quad(q.P(c[0], c[1], 0), q.P(c[0], c[1], z), q.P(d[0], d[1], z), q.P(d[0], d[1], 0));
          q.quad(
            q.P(c[0], c[1], dir > 0 ? 0 : 0),
            q.P(d[0], d[1], 0),
            q.P(d[0] * 0.8, d[1] * 0.8, 0),
            q.P(c[0] * 0.8, c[1] * 0.8, 0),
          );
        }
      }
    });
    glowLine(k, f.box(11, 18.5, 19, 27.5), 103, 0xffca8a);
    for (const p of f.box(11, 18.5, 19, 27.5)) k.beacon(...p, 104);
  }
  // brown slab with long balconies
  {
    const b = k.take(169),
      f = frame(1433.4, 491.5, -0.203);
    k.style({
      name: 'ch-brown',
      from: 'condo-slim',
      bay: 3.3,
      floor: 3.05,
      wall: 0x7f7467,
      trim: 0x33302c,
      slab: [0.26, 1.15],
      balcony: 1.15,
      rail: 'bars',
      street: 'none',
      lit: 0.8,
    });
    k.tower(b.foot, 0, 12, 'ch-park', {
      seed: 0.7,
      roof: { program: 'garden', surface: 'ch-planks', beacons: false, keep: [[...f(12.6, 21), 22]] },
    });
    const R = f.box(3, 2, 22.4, 40);
    k.tower(R, 11, 76, 'ch-brown', {
      styles: { 0: 'ch-gable-bath', 2: 'ch-gable-bath' },
      tint: [0.96, 0.95, 0.93],
      seed: 0.9,
      roof: { program: 'condo', beacons: true, seed: 0.4 },
    });
    k.tower(f.box(7, 14, 18, 28), 74.8, 81, 'ch-gable', {
      tint: [0.7, 0.66, 0.6],
      roof: { program: 'plain', parapet: 0.8, beacons: true },
    });
  }
  // low office with a corner wing
  {
    const b = k.take(176),
      f = frame(1464.4, 479.9, -0.12);
    k.style({
      name: 'ch-l',
      from: 'office-sun',
      wall: 0xc2bdb0,
      floor: 3.5,
      bay: 3.2,
      slab: [0.24, 0.6],
      street: 'mixed',
      ground: 4,
      warm: 0.4,
    });
    k.tower(b.foot, 0, 15, 'ch-l', { seed: 0.3, roof: { program: 'small', surface: 'ch-roof-grey', keep: [[...f(18, 7), 20]] } });
    k.tower(f.box(2, 0.6, 35, 13), 14, 29, 'ch-l', { seed: 0.3, roof: { program: 'condo', surface: 'ch-roof', seed: 0.8 } });
  }
  // black louvred office block with a white blade down its corner
  {
    const b = k.take(179),
      P = b.foot,
      f = frame(1534, 499.4, 0.058);
    k.style({ name: 'ch-louvre', from: 'office-dark', bay: 1.6, floor: 3.9, sill: 0.4, head: 0.1, corner: 0, crown: 2.4, wall: 0x2b2f31, glass: 0x141b1f, trim: 0x5e6466, louvres: [4, 0.1, 0.45], fins: [0, 0, 0], street: 'lobby', ground: 5.5, lit: 1, warm: 0.3 }); // prettier-ignore
    k.tower(P, 0, 33, 'ch-louvre', {
      seed: 0.6,
      blind: [1],
      roof: { program: 'none', surface: 'ch-roof', parapet: 1.3, edgeTint: [1.7, 1.7, 1.65], beacons: false },
    });
    k.solid((q) => {
      band(plain(q, 0xe8e9e6, H.white), P, 32.4, 0.9, 0.35, 0.5);
      onWall(q, P[1], P[2]).ink(0xe8e9e6, H.white);
      bar(q, -0.4, 0, 0.9, 33, 0, 1.6);
    });
    k.plantRoom(...f(37, 8), 31.7, { L: 15, W: 9, H: 3.6, a: f.a, style: 'ch-grille' });
    for (let i = 0; i < 4; i++) k.coolingCell(...f(33 + i * 3.5, 17.5), 31.7, 3, { a: f.a });
    k.duct([f(6, 4), f(6, 18), f(24, 18)], 31.7, { w: 1.2 })
      .chiller(...f(20, 7), 31.7, { a: f.a })
      .chiller(...f(20, 11), 31.7, { a: f.a });
    k.take(294);
    k.tower(k.b(294).foot, 0, 10, 'ch-lobby', { seed: 0.1, roof: { program: 'garden', surface: 'roof-dark', seed: 0.3 } });
  }
}
