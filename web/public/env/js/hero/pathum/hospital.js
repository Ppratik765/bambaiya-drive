// Police General Hospital: the ward tower with an oval helipad, the cluster of 78 m wards with a square one, and the older blocks along
// the hospital lane. Heights and outlines measured on both slanted photos.
import {
  frame,
  frameOf,
  pitched,
  lodge,
  solarField,
  canopy,
  ledge,
  along,
  parked,
  strip,
  galleries,
  PI,
  cos,
  sin,
} from './shared.js';
const NAME = { th: 'โรงพยาบาลตำรวจ', text: 'POLICE GENERAL HOSPITAL' };
export function* hospital(k) {
  oval(k);
  yield;
  cluster(k);
  yield;
  lens(k);
  yield;
  atrium(k);
  blocks(k);
}
// paint of the single buildings, as multipliers of the white in their styles
const SAND = [0.97, 0.89, 0.78],
  ROSE = [1.02, 0.91, 0.82],
  MIST = [0.88, 0.95, 0.99];
// points on a quarter turn from angle p to q (compass-free: counter-clockwise from east), centre c
const bend = (c, r, p, q, n = 8) => Array.from({ length: n + 1 }, (_, i) => {
  const g = p + ((q - p) * i) / n;
  return [c[0] + cos(g) * r, c[1] + sin(g) * r];
}); // prettier-ignore
// ---- service building: a 31 m podium and an 87 m ward tower whose rounded west corners carry curved balconies; the oval deck hangs over them ----
function oval(k) {
  const F = frameOf(k, k.take(25).foot),
    a = F.a,
    foot = k.take(75).foot;
  // podium: grey terrace on the west, five white bands above it, a low dark-roofed part on the north-east
  const deck = (surface, o) => ({ program: 'none', parapet: 1, surface, beacons: false, ...o });
  k.tower(F.sub(0, 0, 9, F.W), 0, 11, 'ph-foot', { seed: 0.2, roof: deck('roof-dark') });
  k.tower(F.sub(8.5, 0, 31, F.W), 0, 31, 'ph-foot', { seed: 0.21, styles: { 3: 'ph-slats' }, roof: deck('roof-pale') });
  k.tower(F.sub(39, 13.5, F.L - 39, F.W - 13.5), 0, 31, 'ph-foot', { seed: 0.22, roof: deck('roof-screed') });
  k.tower(F.sub(39, 0, F.L - 39, 14), 0, 10.4, 'ph-foot', { seed: 0.23, roof: deck('roof-dark', { parapet: 2.2, thick: 0.9, edge: 'wall-white' }) }); // prettier-ignore
  for (let i = 0; i < 7; i++) k.plantRoom(...F.at(46 + i * 8, 7), 8.2, { L: 4.4, W: 3, H: 1.7, a, seed: i / 7 });
  k.duct([F.at(42, 4), F.at(98, 4)], 8.2, { w: 1.2 }).pipes([F.at(42, 10.5), F.at(98, 10.5)], 8.2, { w: 1.4 });
  for (let i = 0; i < 9; i++) k.part('vrf', ...F.at(4.4, 5 + i * 5), 10, { a: a + PI / 2 });
  // the white fin on the west front with the name of the house
  const fin = F.sub(6.4, 24, 5, 8.6);
  k.tower(fin, 0, 35.5, 'wall-white', { blank: true, relief: false, roof: { program: 'none', parapet: 0, surface: 'roof-white', beacons: false } }); // prettier-ignore
  k.sign({ th: 'โรงพยาบาลตำรวจ', text: 'POLICE HOSPITAL', wall: [fin[3], fin[0]], h: 26.4, w: 7.6, high: 3.6, style: 'letters', color: 0x2f6aa8, bright: 1.6, depth: 0.2 }); // prettier-ignore
  // pergola garden on the north-west roof
  k.solid((b) => {
    b.ink(0xf0eee6, k.H.white);
    for (let i = 0; i < 12; i++) b.at(...F.at(12 + i * 2.2, 6), a, 33.4).box(0, 0, 0, 0.22, 0.4, 9.6);
    for (const w of [1.6, 10.4]) {
      b.at(...F.at(24, w), a, 33).box(0, 0, 0, 25.4, 0.45, 0.3);
      for (let i = 0; i < 6; i++) b.at(...F.at(12.2 + i * 4.7, w), a, 30).box(0, 0, 0, 0.32, 3.1, 0.32);
    }
  });
  k.garden(F.sub(11, 1, 26, 10), 30.05, { trees: 0.02, shrubs: 0.22, seed: 0.3, tall: [2.4, 3.6], grass: 'grass' });
  for (let i = 0; i < 4; i++) k.lamp(...F.at(14 + i * 7, 6), 33.2, { color: 0xffd9a0, size: 0.16 });
  // white canopies on the south terrace and the porch under them
  canopy(k, F.in(43, 45.8, 17, 5), 34.4, { thick: 0.5, posts: 5.5 });
  canopy(k, F.in(63, 46.4, 24, 4.2), 33.6, { thick: 0.4, posts: 6 });
  canopy(k, F.in(36, F.W, 30, 9), 5.8, { thick: 0.9, posts: 10 });
  k.sign({
    ...NAME,
    wall: [F.at(36, F.W + 9), F.at(66, F.W + 9)],
    h: 5.8,
    w: 20,
    high: 2.6,
    style: 'letters',
    color: 0xffffff,
    bright: 1.3,
  });
  // ---- tower ----
  const y0 = 30.2,
    h = 87,
    seed = 0.33,
    o = { up: true, seed },
    [nw, sw, se, ne] = [[812.7, -193.7], [808.2, -228.7], [885.9, -236.7], [887.5, -218.1]], // prettier-ignore
    curve = [ne, [879.4, -212.4], [868.2, -207.4], [856, -203.4], [843.6, -200]],
    W = Math.atan2(sw[1] - nw[1], sw[0] - nw[0]), // the west wall runs this way
    R = 8.6,
    E = [cos(W + PI / 2), sin(W + PI / 2)], // inwards from it
    D = [cos(W), sin(W)],
    p = (t, i) => [nw[0] + D[0] * t + E[0] * i, nw[1] + D[1] * t + E[1] * i],
    ca = p(3.6 + R, R),
    cb = p(27.6, R),
    out = W - PI / 2, // compass of the west front
    north = bend(ca, R, out - PI / 2 - 0.12, out - 0.32),
    south = bend(cb, R, out + 0.32, out + PI / 2);
  k.style({ name: 'ph-arc', from: 'ph-ward', bay: 5, floor: 3.75, slab: [1.35, 1.5], balcony: 1.5, rail: 'block', sill: 0.1, glass: 0x1a2226, wall: 0x8c8f8c, side: 0.1, trim: 0xf6f4ee, relief: { ac: 0, plants: 0, laundry: 0 } }); // prettier-ignore
  k.style({ name: 'ph-north', from: 'ph-bands', bay: 1.9, slab: [0.9, 0.55], glass: 0x21414f, wall: 0xdedace, night: 'hotel', lit: 1.35 }); // prettier-ignore
  k.style({ name: 'ph-south', from: 'ph-ward', pattern: 'alternate', slab: [0.5, 1.6], balcony: 1.6 });
  const nEnd = south[south.length - 1];
  k.wall(north, y0, h, 'ph-arc', o);
  k.wall([north[8], south[0]], y0, h + 1.6, 'ph-plain', { ...o, blank: true, tint: [1.06, 1.06, 1.06] });
  k.wall(south, y0, h, 'ph-arc', o);
  // the curved balconies are lit all night
  galleries(k, bend(ca, R + 0.1, out - PI / 2 - 0.12, out - 0.32), y0 + 2.05, 15, 3.75);
  galleries(k, bend(cb, R + 0.1, out + 0.32, out + PI / 2), y0 + 2.05, 15, 3.75);
  k.wall([nEnd, along(nEnd, se, 0.12)], y0, h, 'ph-plain', o);
  const S1 = along(nEnd, se, 0.12),
    S2 = along(nEnd, se, 0.5),
    S3 = along(nEnd, se, 0.6);
  k.wall([S1, S2], y0, h, 'ph-south', o);
  k.wall([S2, S3], y0, h, 'ph-dark', o);
  k.wall([S3, se], y0, h, 'ph-south', { ...o, seed: 0.36 });
  k.wall([se, ne], y0, h, 'ph-plain', o);
  k.wall([curve[0], curve[1], curve[2]], y0, h, 'ph-north', o);
  k.wall([curve[2], curve[3]], y0, h, 'ph-dark', { ...o, seed: 0.5 });
  k.wall([curve[3], curve[4], north[0]], y0, h, 'ph-north', { ...o, seed: 0.37 });
  // white fins beside the balconies and beside the dark slots
  k.solid((b) => {
    b.ink(0xf4f2ec, k.H.white);
    for (const [q, g, w] of [
      [north[0], W, 1.4],
      [north[8], W, 1.2],
      [south[0], W, 1.2],
      [nEnd, W, 1.6],
      [S2, a, 1.5],
      [S3, a, 1.5],
      [curve[2], a, 1.2],
      [curve[3], a, 1.2],
    ])
      // prettier-ignore
      b.at(q[0], q[1], g, y0).box(0, 0, 0, w, h - y0 + 1.2, 1.7);
  });
  const body = [...south.slice(0, 9), se, ...curve, ...north],
    top = k.roof(body, h + 1, { program: 'none', parapet: 1.1, thick: 0.4, surface: 'roof-screed', beacons: false, seed, edge: 'wall-white' }).deck; // prettier-ignore
  // crown: a white oval deck on a drum, lit from below, with a ring walkway and safety net
  const oc = [824, -212],
    oa = -0.11,
    ell = (m, n = 56) => Array.from({ length: n }, (_, i) => {
      const g = (i / n) * 2 * PI,
        x = cos(g) * 18.2 * m,
        y = sin(g) * 14.8 * m;
      return [oc[0] + x * cos(oa) - y * sin(oa), oc[1] + x * sin(oa) + y * cos(oa)];
    }); // prettier-ignore
  k.tower(ell(0.62), top, 90, 'plant-louvre', { up: true, roof: false });
  k.solid((b) => {
    // the underside slopes in to the drum
    const m = 40;
    b.at(oc[0], oc[1], oa, 0);
    for (let i = 0; i < m; i++) {
      const g = (i / m) * 2 * PI,
        g1 = ((i + 1) / m) * 2 * PI,
        q = (t, s, y) => b.P(cos(t) * 18.2 * s, y, sin(t) * 14.8 * s);
      b.ink(0xdedcd4, k.H.white).quad(q(g1, 0.62, 88.2), q(g, 0.62, 88.2), q(g, 1, 90.4), q(g1, 1, 90.4));
      b.ink(0xf4f2ec, k.H.white).quad(q(g1, 1, 90.4), q(g, 1, 90.4), q(g, 1, 91.6), q(g1, 1, 91.6));
      b.ink(0xffdca8, k.H.neon).quad(q(g1, 1.003, 90.5), q(g, 1.003, 90.5), q(g, 1.003, 90.82), q(g1, 1.003, 90.82));
      b.quad(q(g1, 0.66, 88.4), q(g, 0.66, 88.4), q(g, 0.72, 88.75), q(g1, 0.72, 88.75));
      b.ink(0x9ba2a4, k.H.wire).quad(q(g1, 1, 91.2), q(g, 1, 91.2), q(g, 1.075, 91.7), q(g1, 1.075, 91.7));
    }
  });
  k.style({ name: 'ph-pad', from: 'roof-white', wall: 0xe9e8e2, dirt: 0.2 });
  k.flat(ell(1), 91.6, 'ph-pad');
  k.solid((b) => {
    b.at(oc[0], oc[1], oa, 91.64);
    const ring = (r0, r1, c) => {
      b.ink(c, k.H.plain);
      for (let i = 0; i < 56; i++) {
        const g = (i / 56) * 2 * PI,
          j = ((i + 1) / 56) * 2 * PI,
          q = (t, s) => b.P(cos(t) * 18.2 * s, 0, sin(t) * 14.8 * s);
        b.quad(q(g, r1), q(g, r0), q(j, r0), q(j, r1));
      }
    };
    ring(0.955, 0.985, 0x6f7678);
    ring(0.72, 0.8, 0xfdfdf8);
    ring(0.7, 0.72, 0xb0b4b2);
    // landing mark: a white triangle with the letter in it
    b.ink(0xfefefa, k.H.plain).tri(b.P(-5.4, 0.02, 4.4), b.P(5.4, 0.02, 4.4), b.P(0, 0.02, -5.6));
    b.ink(0xb23a2a, k.H.plain);
    for (const x of [-1.35, 1.35]) b.box(x, 0.03, 1.2, 0.7, 0.02, 4.4);
    b.box(0, 0.03, 1.2, 2.1, 0.02, 0.7);
  });
  for (let i = 0; i < 18; i++) {
    const q = ell(0.98, 18)[i];
    k.lamp(q[0], q[1], 91.95, { color: 0x8dffa8, size: 0.16, power: 1.6 });
  }
  for (const i of [3, 17, 31, 45]) k.beacon(...ell(1.01)[i], 91.6);
  // roof east of the pad: a field of small condensers, tanks, then the solar deck
  const T = frame(843.4, -200.8, 45, 31, -0.104);
  k.flat(T.sub(0.8, 1.6, 18.4, 28), top + 0.05, 'roof-dark', { a });
  for (let i = 0; i < 6; i++)
    for (let j = 0; j < 5; j++) k.coolingCell(...T.at(2.6 + i * 2.9, 4 + j * 2.7), top, 2.1, { a, h: 1.9 });
  k.plantRoom(...T.at(9, 21), top, { L: 12, W: 4, H: 3.4, a, style: 'plant-concrete', tint: [1.2, 1.2, 1.18] });
  k.tank(...T.at(4, 26), top, 1.3, 2.6)
    .tank(...T.at(8, 26), top, 1.3, 2.6)
    .tank(...T.at(12, 26), top, 1.3, 2.6);
  k.pipes([T.at(2, 18), T.at(18, 18)], top, { w: 1.4 }).duct([T.at(17, 20), T.at(17, 29)], top, { w: 1.2 });
  const sd = frame(864.4, -209.6, 20.4, 23.6, -0.104);
  k.tower(sd.all, top, h + 3.4, 'wall-white', { blank: true, up: true, roof: { program: 'none', parapet: 0.5, thick: 0.4, surface: 'roof-pale', beacons: false } }); // prettier-ignore
  for (const w of [2.2, 12.6]) solarField(k, sd.in(3, w, 14.6, 8.4), h + 3, { rows: 4, cols: 1, tilt: 0.25 });
  k.gondola(...T.at(19.6, 14), top, { a: a + PI / 2, color: 0xb4b8b4 });
  k.sign({
    ...NAME,
    wall: [S1, S2],
    t: 0.55,
    h: h - 5.8,
    w: 24,
    high: 4.6,
    out: 1.9,
    style: 'letters',
    color: 0xffffff,
    bright: 1.2,
  });
  k.sign({
    ...NAME,
    wall: [curve[1], curve[2]],
    h: h - 5,
    w: 10.5,
    high: 2.6,
    out: 0.9,
    style: 'letters',
    color: 0xffffff,
    bright: 1.2,
  });
  // bright tube bridge across the lane to the outpatient block
  k.solid((b) => {
    b.at(823.6, -181.2, PI / 2 - 0.13, 5.4).ink(0xc9cccb, k.H.steel);
    const r = 3.3,
      n = 16;
    for (let j = 0; j < 9; j++)
      for (let i = 0; i < n; i++) {
        const g = (i / n) * 2 * PI,
          g1 = ((i + 1) / n) * 2 * PI,
          q = (t, x) => b.P(x, 3.6 + sin(t) * r, cos(t) * r),
          N = (t) => b.P(0, sin(t), cos(t)),
          win = i === 0 || i === 7 || i === 8 || i === 15;
        b.ink(win ? 0x24333a : 0xc9cccb, win ? k.H.mirror : k.H.steel);
        b.quad(q(g, j * 2.2), q(g, j * 2.2 + 2.06), q(g1, j * 2.2 + 2.06), q(g1, j * 2.2), [N(g), N(g), N(g1), N(g1)]);
      }
    b.ink(0xe2e2dc, k.H.white);
    for (let j = 0; j <= 9; j++) b.box(j * 2.2 - 0.05, 0.1, 0, 0.18, 0.5, 5.2);
    for (const x of [4, 15]) for (const z of [-1.6, 1.6]) b.box(x, -5.4, z, 0.5, 5.8, 0.5);
    b.ink(0xffe9c8, k.H.neon).box(9.6, 3.9, 3.32, 18, 0.12, 0.08).box(9.6, 3.9, -3.32, 18, 0.12, 0.08);
  });
}
// ---- treatment and rehabilitation building: four 78 m slabs round a lower heart, square helipad on the north-east one ----
function cluster(k) {
  const b = k.take(33),
    a = -0.13,
    base = (surface, o) => ({ program: 'none', parapet: 1.2, surface, beacons: false, ...o });
  k.tower(b.foot, 0, 22, 'ph-foot', { seed: 0.4, tint: SAND, roof: base('roof-screed', { thick: 2.2, cap: 'roof-pale' }) });
  // terrace things on the podium, west and south
  const w = frame(909.4, -190, 15, 26, a);
  k.garden(w.sub(1, 2, 10, 20), 20.85, { trees: 0.03, shrubs: 0.2, seed: 0.7, tall: [2.5, 4], grass: 'grass' });
  for (let i = 0; i < 6; i++) k.part('vrf', ...w.at(12.4, 3 + i * 2), 20.8, { a: a + PI / 2 });
  k.plantRoom(...frame(921, -221, 40, 12, a).at(20, 8), 20.8, {
    L: 30,
    W: 6,
    H: 2.6,
    a,
    style: 'plant-metal',
    tint: [1.3, 1.3, 1.3],
  });
  // north slab: dark curved glass corner, plain strip, then a west face that changes twice on its way up
  const A = frame(914, -158, 20, 28, a),
    h = 78,
    y0 = 20.6,
    s = 0.44,
    o = { up: true, seed: s, tint: SAND };
  const nw = bend(A.at(5, 5), 5, PI / 2 + a, PI + a, 6);
  k.wall([A.at(20, 0), nw[0]], 0, h, 'ph-dark', { seed: s, up: true });
  k.wall(nw, 0, h, 'ph-dark', o);
  k.wall([A.at(0, 5), A.at(0, 13.4)], 0, h, 'ph-plain', o);
  k.wall([A.at(0, 13.4), A.at(0, 28)], y0, 40, 'ph-lattice', o);
  k.wall([A.at(0, 13.4), A.at(0, 28)], 40, 60, 'ph-frames', o);
  k.wall([A.at(0, 13.4), A.at(0, 28)], 60, h, 'ph-slats', o);
  k.wall([A.at(0, 28), A.at(20, 28)], y0, h, 'ph-bands', o);
  k.solid((q) => {
    q.ink(0xefece4, k.H.white);
    for (const t of [13.4, 28]) q.at(...A.at(0, t), a, 20).box(0, 0, 0, 1.7, h - 19, 1);
    for (const H of [40, 60]) q.at(...A.at(0, 20.7), a, H - 0.5).box(-0.5, 0, 0, 2, 1, 14.6);
  });
  const outA = [A.at(0, 28), A.at(20, 28), A.at(20, 0), ...nw],
    d = k.roof(outA, h, base('roof-pale', { parapet: 1.4, thick: 2.4, cap: 'roof-pale', edgeTint: [1.15, 1.15, 1.12] })).deck,
    pit = (f) => {
      k.tower(f.all, d - 0.2, d + 0.5, 'wall-dark', { blank: true, up: true, roof: false, relief: false });
      k.flat(f.all, d + 0.12, 'roof-dark');
    };
  pit(A.in(5.4, 7, 9.6, 12));
  for (let i = 0; i < 3; i++) k.coolingCell(...A.at(7.6 + (i % 2) * 5, 9 + i * 3.6), d + 0.2, 3, { a });
  k.pipes([A.at(9, 8), A.at(9, 18)], d + 0.2, { w: 1.3 }).duct([A.at(16.4, 6), A.at(16.4, 22)], d, { w: 1.1 });
  k.chiller(...A.at(10, 22.6), d, { a, L: 7 });
  // helipad slab: dark glass to the north with two pale bands running up it
  const B = frame(934, -160.5, 34, 29, a);
  k.wall([B.at(34, 0), B.at(22, 0)], 0, h, 'ph-dark', o);
  k.wall([B.at(22, 0), B.at(18.4, 0)], 0, h, 'ph-plain', { ...o, blank: true });
  k.wall([B.at(18.4, 0), B.at(12, 0)], 0, h, 'ph-dark', o);
  k.wall([B.at(12, 0), B.at(9.4, 0)], 0, h, 'ph-plain', { ...o, blank: true });
  k.wall([B.at(9.4, 0), B.at(0, 0)], 0, h, 'ph-dark', o);
  k.wall([B.at(0, 0), B.at(0, 29)], y0, h, 'ph-bands', o);
  k.wall([B.at(0, 29), B.at(34, 29)], 40, h, 'ph-check', o);
  k.wall([B.at(34, 29), B.at(34, 0)], 0, h, 'ph-ward', { ...o, up: false });
  k.tower(B.sub(-0.8, -0.8, 35.6, 30.6), h, h + 1.4, 'wall-white', { blank: true, up: true, relief: false, roof: false });
  k.flat(B.sub(-0.8, -0.8, 35.6, 30.6), h + 1.4, 'ph-pad');
  strip(k, B.sub(-0.95, -0.95, 35.9, 30.9), h + 0.2, 0xbfe0ff, { closed: true });
  k.solid((q) => {
    q.at(...B.at(16.5, 14), a - 0.55, h + 1.45).ink(0x7f888b, k.H.plain);
    for (const x of [-2.1, 2.1]) q.box(x, 0, 0, 1.15, 0.02, 7.4);
    q.box(0, 0, 0, 3.4, 0.02, 1.15);
    q.at(...B.at(16.5, 14), a, h + 1.44).ink(0xd2a83a, k.H.plain);
    for (let i = 0; i < 44; i++) {
      const g = (i / 44) * 2 * PI,
        j = g + 0.13,
        p = (t, r) => q.P(cos(t) * r, 0, sin(t) * r);
      q.quad(p(g, 11.5), p(g, 11), p(j, 11), p(j, 11.5));
    }
    q.ink(0x9ba2a4, k.H.wire);
    const e = B.sub(-0.8, -0.8, 35.6, 30.6);
    for (let i = 0; i < 4; i++) {
      const [m, n] = [e[i], e[(i + 1) % 4]];
      q.at((m[0] + n[0]) / 2, (m[1] + n[1]) / 2, Math.atan2(n[1] - m[1], n[0] - m[0]), h + 1.1).box(0, 0, 0.7, Math.hypot(n[0] - m[0], n[1] - m[1]), 0.06, 1.4); // prettier-ignore
    }
  });
  for (let i = 0; i < 16; i++) k.lamp(...B.at(16.5 + cos(i * 0.3927) * 13, 14 + sin(i * 0.3927) * 13), h + 1.7, { color: 0x8dffa8, size: 0.16, power: 1.6 }); // prettier-ignore
  for (const q of [[-0.6, -0.6], [34.6, -0.6], [34.6, 29.6], [-0.6, 29.6]]) k.beacon(...B.at(...q), h + 1.4); // prettier-ignore
  for (const q of [
    [1, 27.4],
    [1, 23],
    [4.4, 28],
  ])
    k.tank(...B.at(...q), h + 1.4, 1.5, 2.5, { color: 0x8e9698 });
  // the lower heart with a wide pale rim round a green sunken roof
  const C = frame(917, -184, 27, 33, a);
  k.tower(C.all, y0, 58, 'ph-slats', { ...o, seed: 0.47, styles: { 0: 'ph-check' }, roof: base('roof-green', { parapet: 1.8, thick: 4, cap: 'roof-pale' }) }); // prettier-ignore
  k.tower(C.sub(-7, 6, 7.2, 17), y0, 50, 'ph-ward', { ...o, seed: 0.48, roof: base('roof-pale') });
  for (let i = 0; i < 4; i++) k.plantRoom(...C.at(-3.4, 9 + i * 3.6), 48.8, { L: 4, W: 2.4, H: 2.2, a });
  k.solid((q) => {
    // ribbed white screen on the east half of the green roof
    q.ink(0xeae6da, k.H.white);
    for (let i = 0; i < 9; i++) q.at(...C.at(17.4 + i * 0.95, 15), a, 56.4).box(0, 0, 0, 0.24, 1, 21);
  });
  for (let i = 0; i < 5; i++) k.part('mushroom', ...C.at(7 + (i % 3) * 3.4, 9 + i * 4), 56.2, { s: 1.6 });
  // east wing and the stair strip along the lane
  const E = frame(945, -189, 22, 26, a);
  k.tower(E.all, y0, h, 'ph-slats', { ...o, seed: 0.49, styles: { 0: 'ph-ward', 1: 'ph-ward' }, roof: base('roof-pale', { thick: 2.2, parapet: 1.3, beacons: true }) }); // prettier-ignore
  const e = h - 1.3;
  k.tower(E.sub(4, 5, 7.4, 15), e, e + 0.7, 'wall-dark', { blank: true, up: true, roof: false, relief: false });
  k.flat(E.sub(4, 5, 7.4, 15), e + 0.12, 'roof-dark');
  for (let i = 0; i < 4; i++) k.coolingTower(...E.at(7.7, 7.2 + i * 3.6), e + 0.1, 1.6);
  k.plantRoom(...E.at(16, 10), e, { L: 6, W: 9, H: 3.2, a, style: 'plant-metal', tint: [1.3, 1.3, 1.28] }).dish(
    ...E.at(15, 21),
    e,
    1.3,
  );
  const Z = frame(966, -172, 9, 30, a);
  k.tower(Z.all, 0, 76, 'ph-plain', {
    seed: 0.52,
    tint: SAND,
    styles: { 1: 'ph-slats' },
    roof: base('roof-screed', { parapet: 0.9 }),
  });
  for (const u of [2, 6.6]) k.tower(Z.sub(u - 0.7, 1.5, 1.6, 27), 75, 78.2, 'plant-louvre', { up: true, roof: { program: 'none', parapet: 0, surface: 'roof-white', beacons: false } }); // prettier-ignore
  k.duct([Z.at(4.4, 2), Z.at(4.4, 28)], 75.1, { w: 1 });
  k.solid((q) => {
    // steel frame standing over the north end of the strip
    q.at(...Z.at(4.6, -3), a, 74).ink(0xe9e9e4, k.H.white);
    for (const x of [-3, 3]) q.box(x, 0, 0, 0.35, 5, 0.35).box(x, 4.7, 1.8, 0.35, 0.35, 4);
    q.box(0, 4.7, 0, 6.4, 0.35, 0.35);
  });
  // casualty entrance on the lane, lit green cross and the name on the north glass
  const p = [b.foot[4], b.foot[0]];
  canopy(k, frame(903.6, -170, 7, 24, a), 5.2, { thick: 0.8, posts: 7 });
  k.sign({ th: 'ฉุกเฉิน', text: 'EMERGENCY', wall: p, t: 0.36, h: 6.6, w: 9, high: 1.9, style: 'lightbox', bg: 0xb3151c, color: 0xffffff, bright: 1.3, glow: 0.8 }); // prettier-ignore
  k.sign({ ...NAME, wall: [B.at(34, 0), B.at(0, 0)], t: 0.5, h: 70.5, w: 27, high: 5, out: 0.4, style: 'letters', color: 0xffffff, bright: 1.2 }); // prettier-ignore
  k.sign({ th: 'อาคารรักษาพยาบาล', text: 'TREATMENT BUILDING', wall: [b.foot[3], b.foot[4]], h: 16.4, w: 15, high: 2.4, out: 1, style: 'letters', color: 0xffffff }); // prettier-ignore
  k.solid((q) => {
    const m = along(...p, 0.36);
    q.at(m[0], m[1], Math.atan2(p[1][1] - p[0][1], p[1][0] - p[0][0]), 13).ink(0xf2f2ee, k.H.white).box(0, 0, 0.9, 4.6, 4.6, 0.3); // prettier-ignore
    q.ink(0x22c06a, k.H.led).box(0, 1.65, 1.1, 3.4, 1.3, 0.12).box(0, 0.6, 1.1, 1.3, 3.4, 0.12);
  });
}
// ---- lens-shaped ward block: six floors of white bands below, eight curved ones above ----
function lens(k) {
  const b = k.take(93);
  k.style({ name: 'ph-lens', from: 'ph-bands', bay: 2.2, floor: 3.5, slab: [0.95, 0.95], wall: 0xe6dfd2, glass: 0x264650, lit: 1.3, street: 'none' }); // prettier-ignore
  const foot = [...b.foot.slice(0, 2), ...bend([903.2, -65.6], 8.6, PI - 0.13, 1.5 * PI - 0.13, 6), ...b.foot.slice(4)];
  k.tower(foot, 0, 22, 'ph-lens', {
    seed: 0.6,
    up: true,
    roof: { program: 'none', parapet: 1, surface: 'roof-pale', beacons: false },
  });
  // two arcs meet a plain wall on the west and a point on the east
  const arcOf = (p, q, m, n = 12) => Array.from({ length: n + 1 }, (_, i) => {
      const t = i / n,
        c = [2 * m[0] - (p[0] + q[0]) / 2, 2 * m[1] - (p[1] + q[1]) / 2];
      return [0, 1].map((j) => (1 - t) ** 2 * p[j] + 2 * t * (1 - t) * c[j] + t * t * q[j]);
    }), // prettier-ignore
    N = arcOf([939.6, -46.5], [906.4, -39.2], [922.6, -36.6]),
    So = arcOf([904, -59.6], [938, -69.4], [921.4, -67.8]),
    o = { up: true, seed: 0.62 };
  k.wall(N, 21, 50, 'ph-lens', o);
  k.wall([[906.4, -39.2], [904, -59.6]], 21, 52.5, 'ph-dots', o); // prettier-ignore
  k.wall(So, 21, 50, 'ph-lens', o);
  k.wall([[938, -69.4], [939.6, -46.5]], 21, 50, 'ph-plain', o); // prettier-ignore
  const d = k.roof([...So, ...N], 50, { program: 'none', parapet: 1, surface: 'roof-dark', beacons: true }).deck,
    F = frame(907.4, -41, 33, 26, -0.16);
  k.tower([...N, [907, -45.4], [937.4, -51.2]].reverse(), d, 52.6, 'wall-white', { blank: true, up: true, roof: { program: 'none', parapet: 0.3, surface: 'roof-white', beacons: false } }); // prettier-ignore
  for (let i = 0; i < 6; i++) k.coolingTower(...F.at(6 + (i >> 1) * 7.6 + (i % 2) * 3, 12.6), d, 1.4, { h: 2 });
  k.plantRoom(...F.at(14, 18.6), d, { L: 13, W: 5, H: 3, a: F.a }).tank(...F.at(24.6, 18.6), d, 1.2, 2.4).tank(...F.at(28, 19), d, 1.2, 2.4); // prettier-ignore
  k.fence(
    So.map(([x, y]) => [x, y + 1]),
    50,
    { glass: true },
  );
  strip(k, So, 48.7, 0xffd9a0);
  strip(k, N, 52.7, 0xffd9a0);
  k.sign({ th: 'หอผู้ป่วยใน', text: 'IN-PATIENT WARDS', wall: [[906.4, -39.2], [904, -59.6]], h: 45.6, w: 12, high: 2.6, out: 0.3, style: 'letters', color: 0x3f7fc0, bright: 1.6 }); // prettier-ignore
}
// ---- square block round an open court: plaster walls with small scattered windows, the roof a pale rim round a dark sloping ring ----
function atrium(k) {
  const b = k.take(62),
    F = frame(819.4, -67, 53, 53.6, -0.166),
    h = 50,
    hole = frame(...F.at(18, 15), 17.6, 22.6, F.a);
  k.style({
    name: 'ph-scatter',
    from: 'ph-dots',
    bay: 2.6,
    floor: 3.6,
    wall: 0xd6c6a8,
    pattern: 'random',
    p: 0.45,
    side: 0.8,
    dirt: 0.55,
  });
  k.style({ name: 'ph-court', from: 'pc-bands', bay: 2.4, floor: 3.6, slab: [0.8, 1], wall: 0xe4dfd2, night: 'hotel', lit: 1.2 });
  k.tower(F.all, 0, h, 'ph-scatter', { seed: 0.28, styles: { 0: 'pc-lattice', 1: 'pc-bands', 2: 'pc-lattice' }, roof: false });
  const inner = F.sub(5.4, 4.6, 42.4, 44);
  k.flat(F.all, h, 'roof-pale', { holes: [inner] });
  k.wall([...inner].reverse(), h - 1, h, 'wall-cream', { closed: true, blank: true, up: true, relief: false });
  // dark metal slopes fall from the rim to the court
  const slope = k.style({ name: 'sheet-slate', from: 'roof-sheet', wall: 0x55585a, dirt: 0.12 });
  for (let i = 0; i < 4; i++) {
    const [A, B] = [inner[i], inner[(i + 1) % 4]],
      [D, C] = [hole.all[i], hole.all[(i + 1) % 4]],
      L = Math.hypot(B[0] - A[0], B[1] - A[1]);
    k.surface((t, r) => [...along(along(A, B, t), along(D, C, t), r), h - 0.9 - 2.5 * r], 1, 1, slope, { L, y0: h - 3.4, H: 2.5, blank: true, up: true }); // prettier-ignore
  }
  k.wall([...hole.all].reverse(), 6, h - 3.3, 'ph-court', { closed: true, up: true, seed: 0.3 });
  k.flat(hole.all, 6, 'roof-pale');
  k.garden(hole.sub(3, 3, 11.6, 16.6), 6.05, { trees: 0.03, shrubs: 0.3, seed: 0.5, tall: [4, 7], grass: 'grass' });
  k.glow(...hole.mid, 12, 0xffe6c0, 1.2, 6.2);
  k.tower(hole.sub(6, 22.6, 6, 7), h - 4, h + 3.4, 'wall-dark', { blank: true, up: true, roof: { program: 'plain', parapet: 0.4, surface: 'roof-dark', beacons: false } }); // prettier-ignore
  for (const [u, w] of [[2.4, 8], [2.4, 26], [2.4, 44], [50.6, 14], [50.6, 34]]) k.part('vrf', ...F.at(u, w), h, { a: F.a + PI / 2 }); // prettier-ignore
  for (const q of [
    [1, 1],
    [52, 1],
    [52, 52.4],
    [1, 52.4],
  ])
    k.beacon(...F.at(...q), h);
  k.fence([...F.sub(0.3, 0.3, 52.4, 53), F.at(0.3, 53.3)], h, {});
  // brick-red annex along the east and south
  k.flat([b.foot[1], b.foot[2], b.foot[3], b.foot[4], F.at(53, 3), F.at(53, 53.6), F.at(1, 53.6), b.foot[0]], 0.1, 'ground-red');
  k.tower(F.sub(53, 6, 8, 42), 0, 8.6, 'pc-old', { seed: 0.3, roof: false });
  pitched(k, F.in(53, 6, 8, 42), 8.6, 2, { ns: true, hip: 0, color: 0x8a5646, mat: 'sheet', caps: null, over: 0.5 });
  k.sign({ th: 'อาคารบริการผู้ป่วยนอก', text: 'OUT-PATIENT SERVICES', wall: [F.at(0, 0), F.at(0, 53.6)], h: 43, w: 18, high: 2.8, style: 'letters', color: 0xffffff }); // prettier-ignore
}
// ---- the other blocks of the hospital, each from its own measurements ----
function blocks(k) {
  const cars = parked(k);
  // twelve-floor ward: white west wall of even dots, bands to the north, curved bays on the cut corner
  let b = k.take(116),
    q = b.foot,
    F = frame(921.9, 0.6, 77, 23, -0.133);
  const rows = { program: 'none', parapet: 1.3, surface: 'roof-screed', beacons: true };
  k.tower([q[1], q[2], q[3], q[4], along(q[4], q[5], 0.7), along(q[5], q[0], 0.35), q[0]], 0, 60, 'ph-ward', { seed: 0.13, tint: ROSE, styles: { 0: 'ph-dots', 1: 'pc-lattice', 2: 'pc-lattice', 6: 'ph-bands' }, roof: rows }); // prettier-ignore
  k.tower(bend(F.at(68, 5.6), 5.2, 0, 1.9 * PI, 18), 0, 57, 'ph-arc', { seed: 0.14, up: true, tint: ROSE, roof: { program: 'none', parapet: 0.7, surface: 'roof-white', beacons: false } }); // prettier-ignore
  k.garden(F.sub(4, 3, 24, 16), 58.75, { trees: 0.02, shrubs: 0.16, seed: 0.2, tall: [2.5, 4], grass: 'grass' });
  k.plantRoom(...F.at(38, 11), 58.7, { L: 14, W: 11, H: 4, a: F.a, style: 'plant-concrete' });
  k.tower(F.sub(48, 5, 17, 14), 58, 65, 'pc-bands', { up: true, roof: { program: 'small', parapet: 0.6, surface: 'roof-white', beacons: false } }); // prettier-ignore
  for (let i = 0; i < 3; i++)
    k.coolingTower(...F.at(31 + i * 0.4, 5 + i * 5.4), 58.7, 2).tank(...F.at(47, 6 + i * 4), 58.7, 1.1, 2.3);
  k.sign({
    ...NAME,
    wall: [q[0], q[1]],
    t: 0.5,
    h: 54.6,
    w: 26,
    high: 4.6,
    out: 1,
    style: 'letters',
    color: 0xffffff,
    bright: 1.2,
  });
  k.sign({ th: 'หอผู้ป่วยพิเศษ', text: 'PRIVATE WARDS', wall: [q[1], q[2]], h: 55, w: 13, high: 2.8, out: 0.2, style: 'letters', color: 0x3f7fc0, bright: 1.6 }); // prettier-ignore
  skylink(k);
  // long block on the avenue: nine floors, solar panels at the north end, plant in the middle
  F = frameOf(k, k.take(114).foot);
  k.tower(F.all, 0, 32, 'ph-foot', { seed: 0.71, tint: MIST, styles: { 0: 'ph-dots', 2: 'ph-dots' }, roof: { program: 'none', parapet: 1, surface: 'roof-pale' } }); // prettier-ignore
  for (const w of [4, 20]) solarField(k, F.in(2, w, 12, 13), 31.1, { rows: 5 });
  k.tower(F.sub(1.5, 73, 13, 33), 31, 34.6, 'pc-bands', { up: true, roof: { program: 'none', parapet: 0.4, surface: 'roof-white', beacons: false } }); // prettier-ignore
  solarField(k, F.in(2, 74, 12, 31), 34.3, { rows: 11 });
  for (let i = 0; i < 6; i++) k.coolingCell(...F.at(4 + (i % 2) * 7.4, 38 + (i >> 1) * 5), 31, 3.2, { a: F.a });
  k.plantRoom(...F.at(8, 56.5), 31, { L: 11, W: 9, H: 3.4, a: F.a }).pipes([F.at(2, 35), F.at(2, 70)], 31, { w: 1.3 }).duct([F.at(13.6, 36), F.at(13.6, 70)], 31, { w: 1 }); // prettier-ignore
  for (let i = 0; i < 9; i++) k.part('vrf', ...F.at(3.4 + (i % 3) * 3, 63.4 + ((i / 3) | 0) * 3), 31, { a: F.a });
  k.sign({ ...NAME, wall: [F.at(F.L, F.W), F.at(F.L, 0)], t: 0.72, h: 25.4, w: 24, high: 4, out: 1.1, style: 'letters', color: 0xffffff, bright: 1.2, glow: 0.4 }); // prettier-ignore
  // water works and parking deck under one big white sheet roof
  F = frameOf(k, k.take(89).foot);
  k.tower(F.all, 0, 36.4, 'pc-carpark', { seed: 0.34, roof: false });
  k.tower(F.sub(-0.4, 0, 4, 9), 0, 38, 'wall-cream', {
    blank: true,
    relief: false,
    roof: { program: 'none', parapet: 0.3, beacons: false },
  });
  for (const w of [0, F.W / 2]) pitched(k, F.in(0, w, F.L, F.W / 2), 36.4, 1.6, { hip: 0, mat: 'sheet', color: 0xecebe4, caps: null, over: 0.4 }); // prettier-ignore
  for (let i = 0; i < 8; i++) k.part('turbine', ...F.at(5 + (i % 4) * 10, i < 4 ? F.W * 0.25 : F.W * 0.75), 37.9, { s: 1.5 });
  // registry: low northern annex and a pale slab with a column of windows on its west wall
  b = k.take(112);
  F = frameOf(k, b.foot);
  k.tower(F.sub(0, 0, F.L, 13.4), 0, 11, 'pc-foot', {
    seed: 0.4,
    roof: { program: 'plain', parapet: 0.8, surface: 'roof-screed' },
  });
  const M = frame(752.4, -127, 40, 25, -0.13);
  k.tower(M.all, 0, 44, 'pc-bands', { seed: 0.41, tint: MIST, styles: { 3: 'ph-dots', 1: 'ph-dots' }, roof: { program: 'none', parapet: 1.1, surface: 'roof-screed' } }); // prettier-ignore
  k.tower(M.sub(17, 6, 10, 10), 42, 47.4, 'wall-dark', { blank: true, up: true, roof: { program: 'none', parapet: 0.6, surface: 'roof-dark', beacons: false } }); // prettier-ignore
  k.plantRoom(...M.at(33.4, 8), 42.9, { L: 8, W: 7, H: 3.6, a: M.a, style: 'plant-metal', tint: [1.35, 1.35, 1.33] });
  for (let i = 0; i < 10; i++) k.part('vrf', ...M.at(3 + (i % 5) * 2.6, 6 + (i > 4 ? 9 : 0)), 42.9, { a: M.a });
  k.tank(...M.at(31, 19), 42.9, 1.2, 2.4)
    .tank(...M.at(34.6, 19), 42.9, 1.2, 2.4)
    .dish(...M.at(12, 21), 42.9, 1.4);
  k.sign({ th: 'กองทะเบียน', text: 'REGISTRY', wall: [M.at(0, 0), M.at(0, 25)], h: 39, w: 9, high: 2.4, out: 0.2, style: 'letters', color: 0x34628c, bright: 1.2 }); // prettier-ignore
  // outpatient block: grey annex, white block with two drums on its roof and a rounded foot where the tube bridge lands
  k.take(237);
  k.take(763);
  F = frame(791, -140, 27, 14, -0.12);
  k.tower(F.all, 0, 13, 'pc-foot', { seed: 0.8, roof: { program: 'plain', parapet: 0.8, surface: 'roof-screed' } });
  F = frame(809.6, -142, 21, 17, -0.12);
  k.tower([F.at(0, 0), F.at(0, 11), ...bend(F.at(10.5, 9.6), 10.6, PI + 0.06 + F.a, 2 * PI - 0.06 + F.a, 10), F.at(21, 11), F.at(21, 0)], 0, 28, 'ph-bands', { seed: 0.81, up: true, roof: { program: 'none', parapet: 1, surface: 'roof-white' } }); // prettier-ignore
  for (const u of [6, 14.6]) k.tower(k.U.circle(...F.at(u, 7), 3.1, 24), 27, 31.6, 'wall-white', { blank: true, up: true, roof: { program: 'none', parapet: 0.3, surface: 'roof-white', beacons: false } }); // prettier-ignore
  F = frame(806.6, -122.6, 25, 14.6, -0.12);
  k.tower(F.all, 0, 23, 'ph-cream', { seed: 0.82, roof: { program: 'condo', parapet: 0.9, surface: 'roof-pale' } });
  // white-roofed block and grey store south of the solar deck
  F = frame(874.4, -154.4, 25, 23, -0.13);
  k.tower(F.all, 0, 17, 'ph-cream', {
    seed: 0.83,
    roof: { program: 'none', parapet: 0.8, surface: 'roof-white', beacons: false },
  });
  k.plantRoom(...F.at(17, 6), 16.2, { L: 9, W: 5, H: 2.6, a: F.a, style: 'plant-metal', tint: [1.35, 1.35, 1.33] });
  for (let i = 0; i < 12; i++) k.part('vrf', ...F.at(3 + (i % 6) * 2.3, 14 + (i > 5 ? 5 : 0)), 16.2, { a: F.a });
  for (const id of [831, 1329]) k.take(id);
  F = frame(856.6, -154, 16, 20, -0.13);
  k.tower(F.all, 0, 8, 'ph-cream', { seed: 0.84, roof: { program: 'small', parapet: 0.6, surface: 'roof-screed' } });
  F = frame(887, -80, 21, 24, -0.13);
  lodge(k, F, 9.6, 2.4, 'pc-old', { ns: true, hip: 0.6, color: 0x7a5546, caps: 0xa58a76, seed: 0.3 });
  // covered walk down the hospital lane
  canopy(k, frame(908.6, -134, 3.2, 27, -0.13), 3.9, { thick: 0.22, posts: 4.5, color: 0xdfe3e2 });
  // staff parking deck: two open levels of cars, a painted green deck on top
  F = frameOf(k, k.take(191).foot);
  k.tower(F.all, 0, 12.6, 'pc-carpark', {
    seed: 0.36,
    roof: { program: 'none', parapet: 1, surface: 'roof-green', beacons: false },
  });
  cars(F.in(1, 1, F.L - 14, 15), 11.6, { rows: [[0, 1], [9.4, -1]], full: 0.62 }); // prettier-ignore
  k.tower(F.sub(F.L - 12, 2, 10, 13), 11.6, 15.6, 'pc-old', { up: true, roof: { program: 'small', parapet: 0.4 } });
}
// short covered bridge from the end of the Skywalk to the second floor of the private wards
function skylink(k) {
  const deck = 6.6,
    A = [964, 2.6],
    B = [962.7, -4.2],
    l = 7,
    a = Math.atan2(B[1] - A[1], B[0] - A[0]);
  k.solid((b) => {
    const H = k.H;
    b.at((A[0] + B[0]) / 2, (A[1] + B[1]) / 2, a, deck).ink(0xcfccc2, H.concrete).box(0, -0.55, 0, l, 0.5, 3.7).ink(0x8f8a80, H.stone).box(0, -0.05, 0, l, 0.05, 3.5); // prettier-ignore
    for (const z of [-1.75, 1.75]) {
      b.ink(0x9fb4b8, H.pane).quad(b.P(-l / 2, 0.1, z), b.P(l / 2, 0.1, z), b.P(l / 2, 1.15, z), b.P(-l / 2, 1.15, z));
      b.ink(0xc9cdcc, H.steel).box(0, 1.15, z, l, 0.06, 0.08);
      for (let i = 0; i < 4; i++) b.box((i / 3 - 0.5) * (l - 0.5), 0, z, 0.12, 3.1, 0.12);
      b.box(0, 3, z, l, 0.16, 0.14);
    }
    b.ink(0xe9e8e2, H.white).box(0.2, 3.1, 0, l + 0.6, 0.18, 4.4);
    b.ink(0xfff0d4, H.led).box(0, 3.02, 0, l - 1, 0.06, 0.16);
    // pier under the middle
    b.ink(0xcfccc2, H.concrete)
      .box(-1, -deck, 0, 0.8, deck - 0.5, 0.8)
      .box(-1, -1.1, 0, 0.9, 0.6, 3);
    // sliding glass doors in a white frame on the wall of the wards
    b.ink(0xf0efea, H.white).box(l / 2 - 0.15, 0, 0, 0.5, 3.1, 4.2);
    b.ink(0xffe8c4, H.led).box(l / 2 - 0.34, 0.08, 0, 0.14, 2.5, 3);
    b.ink(0x3a4448, H.steel);
    for (const z of [-1.5, -0.75, 0, 0.75, 1.5]) b.box(l / 2 - 0.42, 0.05, z, 0.08, 2.55, 0.07);
    b.box(l / 2 - 0.42, 2.55, 0, 0.1, 0.12, 3.1);
  });
  k.glow((A[0] + B[0]) / 2, (A[1] + B[1]) / 2, 3.6, 0xffe8c4, 0.8, deck + 0.02);
}
