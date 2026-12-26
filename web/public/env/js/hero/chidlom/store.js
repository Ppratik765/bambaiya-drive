// The department store at the head of Soi Chidlom: a skin of tall white folds like a drawn curtain, hung over a glass street front.
import * as U from '../util.js';
import { H } from '../solid.js';
import { frame, pt, plain, onWall, len, band, bar, row, mix } from './tools.js';
const { sin } = Math;
const none = (o) => ({ program: 'none', beacons: false, ...o });
const FOOT = 8.2, // underside of the folds
  TOP = 42;

// folds from p to q between two heights. Each is two flat faces; how far it comes forward and where its edge lies drift slowly
// along the wall and up it, so the light never falls on two of them alike. `at`: metres already run, to carry the drift round corners
function folds(k, p, q, h0, h1, at, { pitch = 1.9, rows = 6 } = {}) {
  const L = len(p, q),
    n = Math.max(1, Math.round(L / pitch)),
    w = L / n,
    ex = (q[0] - p[0]) / L,
    ey = (q[1] - p[1]) / L,
    out = (s, h) => 0.62 + 0.36 * sin(s * 0.115 + h * 0.1) + 0.2 * sin(s * 0.31 - h * 0.07 + 1.3),
    place = (d, o, h) => [p[0] + ex * d + ey * o, p[1] + ey * d - ex * o, h];
  for (let i = 0; i < n; i++) {
    const s = at + (i + 0.5) * w,
      edge = (h) => (i + 0.5 + 0.24 * sin(s * 0.19 - h * 0.13)) * w,
      tint = 0.95 + 0.1 * ((i * 0.618) % 1);
    for (const side of [0, 1])
      k.surface(
        (t, r) => {
          const h = mix(h0, h1, r),
            x = side ? 1 - t : t,
            e = edge(h);
          return place(side ? mix((i + 1) * w, e, x) : mix(i * w, e, x), out(s, h) * x, h);
        },
        1,
        Math.max(1, Math.round((rows * (h1 - h0)) / 32)),
        side ? 'ch-fold-b' : 'ch-fold-a',
        { L: w / 2, y0: FOOT - 3.6, H: TOP - FOOT + 2, up: true, blank: true, seed: 0.4, tint: [tint, tint, tint] },
      );
  }
  return at + L;
}

export default function store(k) {
  k.take(15);
  const f = frame(1430.85, -43.2, -0.171),
    top = TOP;
  // the two faces of a fold; after dark a row of lamps at its foot catches one more than the other
  k.style({ name: 'ch-fold-a', from: 'blank-plaster', wall: 0xe6e4de, joint: [0, 5.2], gap: 0.03, dirt: 0.12, vary: 0.12, rough: 0.5, gloss: 0.06, crown: 32.2, floor: 3, glow: [0xffe0bc, 0.8] }); // prettier-ignore
  k.style({ name: 'ch-fold-b', from: 'ch-fold-a', glow: [0xffcf9e, 0.3] });
  k.style({ name: 'ch-store-foot', from: 'mall-glass', bay: 2.4, floor: 2.6, ground: 5.9, streetBay: 5.3, street: 'lobby', glass: 0x33424a, trim: 0xd9d3c6, wall: 0x2c2e2f, fins: [0, 0, 0], crown: 0, lit: 1.3, warm: 0.6, dirt: 0.05 }); // prettier-ignore
  k.style({ name: 'ch-store-yard', from: 'blank-concrete', wall: 0x86857f, joint: [2.65, 2.8], gap: 0.03, dirt: 0.7 });
  k.style({ name: 'ch-store-back', from: 'blank-concrete', wall: 0xb4b3ad, joint: [7.2, 5.2], gap: 0.04, dirt: 0.6, crown: 31, glow: [0xffdcb0, 0.3] }); // prettier-ignore
  const P = f.poly([7, 0], [90, 0], [90, 93.4], [1, 93.4], [0, 31], [0, 7]);
  k.tower(P, 0, top, 'ch-store-back', {
    skip: [0, 1, 3, 4, 5],
    seed: 0.31,
    roof: none({ surface: 'roof-dark', parapet: 2, edgeTint: [1.9, 1.88, 1.8] }),
  });
  // street storey, set back under the skin: glass round the two streets, loading bays towards the yard
  const G = f.poly([7.5, 1], [89, 1], [89, 34], [89, 93.4], [2, 93.4], [1.8, 76], [1, 31], [1, 7.5]);
  k.tower(G, 0, FOOT + 0.3, 'ch-store-foot', {
    styles: { 2: 'ch-store-yard', 4: 'ch-store-yard' },
    skip: [3],
    seed: 0.31,
    smooth: 3,
    roof: false,
  });
  let at = 0;
  at = folds(k, f(1, 93.4), f(0, 31), FOOT, top - 1.2, at);
  at = folds(k, f(0, 31), f(0, 7), FOOT, top - 1.2, at);
  at = folds(k, f(7, 0), f(29.2, 0), FOOT, top - 1.2, at + 10);
  at = folds(k, f(29.2, 0), f(62.8, 0), 39.6, top - 1.2, at);
  at = folds(k, f(62.8, 0), f(90, 0), FOOT, top - 1.2, at);
  folds(k, f(90, 0), f(90, 93.4), FOOT, top - 1.2, at);
  const W = f.box(57.7, 93.3, 99.4, 121);
  k.tower(W, 0, top - 2, 'ch-store-back', {
    seed: 0.31,
    roof: none({ surface: 'ch-roof', parapet: 1.3, edgeTint: [1.5, 1.5, 1.45] }),
  });
  const c = f(84.6, 81.4),
    D = U.circle(...c, 14, 40);
  k.style({ name: 'ch-store-drum', from: 'ch-fold-a', mat: 'stone', bay: 1.57, fins: [1, 0.24, 0.9], trim: 0xf1ede2, led: [0xffdcae, 'fins', 1, 0.4] }); // prettier-ignore
  k.tower(D, 0, top + 2, 'ch-store-drum', { seed: 0.6, roof: none({ surface: 'ch-roof-grey', parapet: 1.4 }) });
  // a glass box hung on the front, every floor of the shop on show, under a dark band with the name
  k.style({ name: 'ch-store-box', from: 'mall-glass', bay: 2.6, floor: 6.8, street: 'none', ground: 0, glass: 0x5c6c70, trim: 0xd8d3c8, slab: [0.5, 0.3], fins: [1, 0.1, 0.22], lit: 2.2, warm: 0.66, room: 'lobby', night: 'all', dirt: 0, crown: 0 }); // prettier-ignore
  k.tower(f.box(30, -2.6, 62, 0.4), 8.4, 35.6, 'ch-store-box', { seed: 0.7, skip: [2], roof: false });
  const S = f(7, 0),
    E = f(90, 0),
    N3 = f(1, 93.4),
    N4 = f(0, 31),
    N5 = f(0, 7),
    BRONZE = 0x2a2522;
  k.solid((b) => {
    onWall(b, S, E).ink(0xf2efe6, H.white);
    bar(b, 22.2, 7.8, 33.6, 0.6, 0, 3.4);
    bar(b, 22.2, 8.4, 0.6, 27.2, 0.6, 3.4);
    bar(b, 55.2, 8.4, 0.6, 27.2, 0.6, 3.4);
    b.ink(BRONZE, H.steel);
    bar(b, 22.2, 35.6, 33.6, 4.2, 0, 3.4);
    // canopy the length of the front: thin edge, ribs of light across its underside
    b.ink(0xe9e5da, H.white).box(41.5, 5.9, 2.4, 83, 0.34, 4.6);
    b.ink(0x39332e, H.plain).box(41.5, 5.8, 2.4, 82.4, 0.1, 4.2);
    b.ink(0xffe2b8, H.lamp);
    for (let i = 0; i < 28; i++) b.box(1.3 + i * 2.98, 5.73, 2.4, 0.16, 0.08, 3.8);
    b.ink(0xe9e5da, H.steel);
    for (let i = 0; i < 9; i++) b.rod([1.5 + i * 10, 6.2, 4.4], [1.5 + i * 10, 8.6, 0.4], 0.04, 0.04, 4);
    // piers of the street front, and the soffit that hides the lamps under the folds
    const piers = (A, B, n) => {
      onWall(b, A, B).ink(0xe4e1d8, H.white);
      const L = len(A, B);
      for (let i = 0; i <= n; i++) bar(b, 0.05 + (i / n) * (L - 0.7), 0, 0.6, FOOT, -1, 0.05);
      b.ink(0xcfcbc1, H.white).quad(b.P(0, FOOT, -1), b.P(L, FOOT, -1), b.P(L, FOOT, 1.15), b.P(0, FOOT, 1.15));
      b.ink(0xffe6c4, H.lamp).box(L / 2, FOOT - 0.1, 0.5, L - 1, 0.08, 0.14);
    };
    piers(S, E, 16);
    piers(N4, N5, 4);
    piers(E, f(90, 93.4), 17);
    piers(N3, N4, 12);
    // white frame round the corner screen
    onWall(b, N5, S).ink(0xf0ede4, H.white);
    bar(b, 0, 37.4, 9.9, 3.6, -0.6, 0.9);
    bar(b, 0, FOOT, 9.9, 1.6, -0.6, 0.9);
    band(plain(b, 0xf0ede4, H.white), P, top - 1.2, 1.5, 1.2, 0.7);
    band(b, D, top + 1.7, 0.8, 0.4, 0.6);
    // the name on the lane, on the same dark band
    onWall(b, N4, N5).ink(BRONZE, H.steel);
    bar(b, -1, 33.2, 23.4, 4, 0, 1.75);
    // way in from the lane: a deep white frame, glass doors, a canopy lit from within
    b.ink(0xf2efe6, H.white);
    bar(b, 5.4, 0, 0.9, 7.7, -0.9, 2.2);
    bar(b, 16.8, 0, 0.9, 7.7, -0.9, 2.2);
    bar(b, 5.4, 6.8, 12.3, 0.9, -0.9, 2.2);
    b.ink(0xffe2b8, H.lamp).box(11.55, 6.68, 0.8, 9.6, 0.08, 1.6);
    // loading bays at the far end
    onWall(b, N3, N4);
    for (const u of [2.2, 9]) {
      b.ink(0x5d6466, H.grille).box(u + 2.4, 0, -0.75, 4.8, 4.3, 0.1);
      b.ink(0xd8b33a, H.steel)
        .box(u - 0.35, 0, 0.35, 0.18, 1, 0.18)
        .box(u + 5.15, 0, 0.35, 0.18, 1, 0.18);
    }
    b.ink(0xb9b7ae, H.sheet).box(7, 5.1, 1, 14, 0.16, 3.8);
  });
  const name = { text: 'CENTRAL CHIDLOM', style: 'letters', color: 0xfff6e8, depth: 0.3, bright: 1.5 };
  k.sign({ ...name, wall: [S, E], t: 39 / 83, h: 36.45, w: 26, high: 2.5, out: 3.5 });
  k.sign({ ...name, wall: [N4, N5], t: 10.7 / 24, h: 34.2, w: 19, high: 2, out: 1.85 });
  k.screen({ wall: [N5, S], h: 10, w: 8.8, high: 27, power: 1.1 });
  // clipped shrubs in tubs along the pavement
  k.solid((b) =>
    row(f, 11, 11, -5.4, 86, -5.4, (x, y, i) => {
      if (i % 5 === 3) return;
      b.at(x, y, f.a, 0.1).ink(0x3a3733, H.concrete).box(0, 0, 0, 2.2, 0.75, 0.8);
      for (const o of [-0.55, 0.5]) k.shrub(x + o, y - o * 0.17, 0.75, 1.1 + o * 0.2, 0x44702e);
    }),
  );
  // ---- roof: white hips round a square well, coolers in the notch on the north side
  const y0 = top - 1.6,
    y1 = top + 3.2,
    e = { u0: 5.5, w0: 5.5, u1: 84, w1: 88 },
    t = { u0: 32, w0: 32, u1: 57, w1: 58 };
  k.solid((b) => {
    plain(b, 0xe9e8e2, H.white);
    const q = (A, B, C, E2) => b.quad(pt(b, f(...A), A[2]), pt(b, f(...B), B[2]), pt(b, f(...C), C[2]), pt(b, f(...E2), E2[2]));
    const lo = (u, w) => [u, w, y0 + 0.6],
      hi = (u, w) => [u, w, y1];
    q(lo(e.u0 + 9, e.w0), lo(e.u1, e.w0), hi(t.u1, t.w0), hi(t.u0, t.w0));
    b.tri(pt(b, f(e.u0, e.w0 + 9), y0 + 0.6), pt(b, f(e.u0 + 9, e.w0), y0 + 0.6), pt(b, f(t.u0, t.w0), y1));
    q(lo(e.u0, e.w1), lo(e.u0, e.w0 + 9), hi(t.u0, t.w0), [t.u0, e.w1, y1 - 0.4]);
    q(lo(e.u1, e.w0), lo(e.u1, e.w1), [62, e.w1, y1 - 0.4], hi(t.u1, t.w0));
    b.tri(pt(b, f(t.u1, t.w0), y1), pt(b, f(62, e.w1), y1 - 0.4), pt(b, f(t.u1, t.w1), y1));
    b.ink(0xf2f1ec, H.white);
    for (const [u0, w0, u1, w1] of [[t.u0, t.w0, t.u1, 41], [t.u0, 51, t.u1, t.w1], [t.u0, 41, 39.5, 51], [49.5, 41, t.u1, 51]]) q(hi(u0, w0), hi(u1, w0), hi(u1, w1), hi(u0, w1)); // prettier-ignore
    // kerb of the well, ridge caps, north ends of the slopes
    band(b, f.box(39.5, 41, 49.5, 51), y1, 1.1, 0.5, 0.1);
    b.ink(0xc9c8c1, H.steel);
    for (const [p, r] of [
      [
        [e.u0 + 5, e.w0 + 5],
        [t.u0, t.w0],
      ],
      [
        [e.u1, e.w0],
        [t.u1, t.w0],
      ],
    ]) {
      // prettier-ignore
      const g = f(...p),
        h = f(...r);
      b.rod([g[0], y0 + 0.7, -g[1]], [h[0], y1 + 0.05, -h[1]], 0.16, 0.16, 4);
    }
    b.ink(0xb5b3aa, H.concrete);
    q([e.u0, e.w1, y0 - 0.5], [t.u0, e.w1, y0 - 0.5], [t.u0, e.w1, y1 - 0.4], lo(e.u0, e.w1));
    q([t.u0, e.w1, y0 - 0.5], [t.u0, t.w1, y0 - 0.5], hi(t.u0, t.w1), [t.u0, e.w1, y1 - 0.4]);
    q([t.u1, t.w1, y0 - 0.5], [t.u0, t.w1, y0 - 0.5], hi(t.u0, t.w1), hi(t.u1, t.w1));
    q([62, e.w1, y0 - 0.5], [t.u1, t.w1, y0 - 0.5], hi(t.u1, t.w1), [62, e.w1, y1 - 0.4]);
    q([e.u1, e.w1, y0 - 0.5], [62, e.w1, y0 - 0.5], [62, e.w1, y1 - 0.4], lo(e.u1, e.w1));
    // light roof of the drum
    const P5 = U.circle(...c, 10.6, 6);
    b.ink(0xe6e5de, H.white);
    for (let i = 0; i < 6; i++) b.tri(pt(b, P5[i], top + 2.2), pt(b, P5[(i + 1) % 6], top + 2.2), pt(b, c, top + 4.4));
  });
  k.flat(f.box(39.5, 41, 49.5, 51), top - 2, 'roof-dark');
  k.tower(f.box(5, 5, 17, 20), top - 2, top + 0.4, 'ch-grille', { roof: none({ surface: 'roof-dark', parapet: 0.3 }) });
  for (let i = 0; i < 4; i++)
    for (let j = 0; j < 2; j++) k.coolingTower(...f(39 + j * 5.2, 66 + i * 5.2), top - 2, 2.1, { h: 4 });
  k.plantRoom(...f(54, 75), top - 2, { L: 10, W: 18, H: 4.6, a: f.a, style: 'ch-grille' });
  k.pipes([f(3.4, 12), f(3.4, 90), f(30, 90)], top - 1.8, { w: 0.9 }).pipes([f(14, 3.4), f(86.5, 3.4), f(86.5, 60)], top - 1.8, {
    w: 0.9,
  });
  for (let i = 0; i < 6; i++)
    k.part('hatch', ...f(16 + i * 11, i % 2 ? 16 : 24), top + (i % 2 ? 0.6 : 2), { a: f.a, s: 1.3, color: 0xc9cac5 });
  row(f, 9, 36, 90.6, 66, 90.6, (x, y) => k.part('vrf', x, y, top - 2, { a: f.a }));
  k.duct([f(35, 62), f(35, 86), f(60, 86)], top - 2, { w: 1.4 });
  for (let i = 0; i < 5; i++) k.part('mushroom', ...f(62.5 + i * 2, 98), top - 3.3, { s: 1.6 });
  k.plantRoom(...f(78, 107), top - 3.3, { L: 12, W: 5, H: 2.6, a: f.a }).liftOverrun(...f(94, 97), top - 3.3, { a: f.a });
  for (const p of [f(1, 1), f(89, 1), f(98.6, 120)]) k.beacon(...p, top + 0.8);
}
