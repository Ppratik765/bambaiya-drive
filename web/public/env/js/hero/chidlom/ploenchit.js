// South of Ploenchit Road: the mall and tower beside the station, the white slab next to it, the towers of the first lanes off Langsuan.
import * as U from '../util.js';
import { H } from '../solid.js';
import { SHOPS } from '../sign.js';
import { frame, pt, plain, onWall, len, band, bar, rounded, pergola, hedge, glowLine, row, mix } from './tools.js';
const { cos, sin, PI } = Math;
const none = (o) => ({ program: 'none', beacons: false, ...o });

export default function* (k) {
  mercury(k);
  yield;
  whiteSlab(k);
  yield;
  piya(k);
  yield;
  dots(k);
  yield;
  lanes(k);
}

// ---- mall with a planted wall and a folded ribbon over its glass roof; stone tower with a trellis hood behind ----
function mercury(k) {
  const b = k.take(50),
    f = frame(1420.5, -138, -0.176);
  k.style({ name: 'ch-ville', from: 'mall-glass', bay: 2.2, floor: 4.8, ground: 5.4, streetBay: 4.4, street: 'shop', wall: 0x2a3236, glass: 0x24333a, trim: 0xdfe2df, fins: [2, 0.12, 0.35], slab: [0.5, 0.25], crown: 1.6, lit: 1.5, warm: 0.55, dirt: 0.15 }); // prettier-ignore
  const P = b.foot;
  k.tower(P, 0, 20, 'ch-ville', {
    seed: 0.27,
    smooth: 60,
    roof: none({ surface: 'roof-dark', parapet: 1.2, edgeTint: [0.7, 0.7, 0.7] }),
  });
  // planted wall on the Langsuan side: ferns and creepers in drifts of one kind, over trays, washed by lamps in the ledge below
  const w0 = [1428.9, -86.6],
    w1 = [1419.6, -137.4],
    GREENS = [0x33602a, 0x4f7d30, 0x24471f, 0x7c9a44, 0x5b4a35, 0x3f6f3a];
  k.solid((q) => {
    onWall(q, w0, w1).ink(0x1a2416, H.bed);
    bar(q, 6, 5.6, 45, 13.6, 0, 0.35);
    q.ink(0xe8eae6, H.white);
    bar(q, 5.6, 5, 45.8, 0.5, 0, 1.5);
    bar(q, 5.6, 19.2, 45.8, 0.5, 0, 0.9);
    for (const u of [5.6, 50.8]) bar(q, u, 5.5, 0.6, 13.7, 0, 0.9);
    q.ink(0xfff0d0, H.lamp);
    for (let i = 0; i < 15; i++) q.box(7.4 + i * 3, 5.5, 1.2, 0.5, 0.14, 0.22);
  });
  {
    const L = len(w0, w1),
      ux = (w1[0] - w0[0]) / L,
      uy = (w1[1] - w0[1]) / L;
    for (let j = 0; j < 12; j++)
      for (let i = 0; i < 38; i++) {
        const r = (i * 0.618 + j * 0.383) % 1,
          u = 6.8 + (i + (j % 2) * 0.5) * 1.17,
          h = 5.7 + j * 1.1,
          drift = sin(u * 0.21 + h * 0.3) + sin(u * 0.09 - h * 0.42 + 2) + (r - 0.5) * 0.7,
          o = 0.45 + 0.25 * r;
        k.shrub(
          w0[0] + ux * u - uy * -o,
          w0[1] + uy * u - ux * o,
          h,
          1.35 + r * 0.7,
          GREENS[Math.floor((drift + 2.4) * 1.25) % 6],
        );
      }
    for (const u of [16, 40]) k.sys.signs.light({ x: w0[0] + ux * u - 5, y: w0[1] + uy * u, h: 6.5, r: 6, power: 0.7, seed: -1, color: [1, 0.86, 0.6] }); // prettier-ignore
  }
  k.garden(f.box(1.2, 2, 6, 52), 18.9, { grass: 'ch-lawn', trees: 0.03, shrubs: 0.22 });
  // glass roof between the planting and the tower
  k.style({ name: 'ch-ville-roof', from: 'roof-dark', wall: 0x10161a });
  k.skylight(f.box(7.4, 19, 22, 52), 18.9, { H: 1.8 });
  // the ribbon: a white band that climbs from the bridge at the front, folds across the roof and runs into the block at the back
  k.solid((q) => {
    plain(q, 0xf3f4f1, H.white);
    const R = [[17, 62, 13.5, 11], [16.5, 55, 19, 9], [19, 46, 24.5, 9.5], [25, 37, 24, 6], [16, 21, 22.6, 5.5], [13, 15, 20.6, 12]]; // prettier-ignore
    for (let i = 0; i + 1 < R.length; i++) {
      const [u, w, h, d] = R[i],
        [s, t, g, e] = R[i + 1],
        A = [f(u - d / 2, w), f(u + d / 2, w)],
        B = [f(s - e / 2, t), f(s + e / 2, t)],
        th = 0.55;
      q.quad(pt(q, B[0], g), pt(q, B[1], g), pt(q, A[1], h), pt(q, A[0], h));
      q.quad(pt(q, A[0], h - th), pt(q, A[1], h - th), pt(q, B[1], g - th), pt(q, B[0], g - th));
      q.quad(pt(q, B[0], g - th), pt(q, B[0], g), pt(q, A[0], h), pt(q, A[0], h - th));
      q.quad(pt(q, A[1], h - th), pt(q, A[1], h), pt(q, B[1], g), pt(q, B[1], g - th));
    }
    q.ink(0xc5f0ff, H.neon);
    for (let i = 0; i + 1 < R.length; i++)
      for (const s of [-1, 1]) {
        const p = f(R[i][0] + (s * R[i][3]) / 2, R[i][1]),
          t = f(R[i + 1][0] + (s * R[i + 1][3]) / 2, R[i + 1][1]);
        q.rod([p[0], R[i][2] - 0.65, -p[1]], [t[0], R[i + 1][2] - 0.65, -t[1]], 0.07, 0.07, 4);
      }
    q.ink(0xd8dbd8, H.steel);
    for (const [u, w, h] of [
      [13, 60, 14],
      [21, 60, 14],
      [14, 47, 23],
      [24, 47, 23],
      [22.5, 37, 23],
      [27, 37, 23],
    ]) {
      // prettier-ignore
      const p = f(u, w);
      q.rod([p[0], w > 54 ? 0 : 19, -p[1]], [p[0], h, -p[1]], 0.18, 0.18, 6);
    }
  });
  k.tower(rounded(f, 8, 1.4, 29, 17.5, [0.05, 0.05, 3, 3]), 18.8, 24, 'ch-gable-white', {
    roof: { program: 'none', surface: 'ch-roof', parapet: 0.7, beacons: false },
  });
  for (let i = 0; i < 5; i++) k.coolingCell(...f(12 + i * 3.6, 6), 23.3, 3, { a: f.a });
  // screens to the station and round the corner
  const skinned = U.inset(P, -0.75), // the outline a little further out; the screen wraps the corner between road and lane
    near = (x, y) => skinned.reduce((m, p) => (Math.hypot(p[0] - x, p[1] - y) < Math.hypot(m[0] - x, m[1] - y) ? p : m)),
    c0 = near(1447.9, -84.7),
    c1 = near(1428.8, -86.8),
    lane = near(1419.5, -137.8),
    wrap = [c0, near(1443.7, -84), near(1434.4, -82.7), near(1431.1, -83.5), c1, [mix(c1[0], lane[0], 0.09), mix(c1[1], lane[1], 0.09)]]; // prettier-ignore
  k.screen({ path: wrap, h: 6.8, high: 11.4, power: 1.25 });
  const ne = [[1482.6, -103.4], [1475.8, -95], [1465.9, -93.4], [1457.9, -99.3]]; // prettier-ignore
  k.sign({
    text: 'MERCURY VILLE',
    wall: [ne[1], ne[2]],
    h: 15.2,
    w: 9.6,
    high: 1.5,
    style: 'letters',
    color: 0xffffff,
    out: 0.5,
    bright: 1.4,
  });
  k.sign({
    text: 'MERCURY VILLE',
    wall: [w0, w1],
    t: 0.86,
    h: 12,
    w: 10,
    high: 1.6,
    style: 'letters',
    color: 0xffffff,
    out: 1.8,
    bright: 1.3,
  });
  k.sign({ shop: SHOPS[33], wall: [ne[0], ne[1]], t: 0.5, h: 6.4, w: 6, high: 1.7, out: 0.4 });
  k.sign({ shop: SHOPS[3], wall: [ne[2], ne[3]], t: 0.5, h: 6.4, w: 6, high: 1.7, out: 0.4 });

  // the tower: chamfered body, then a plain box, then the hood
  k.style({ name: 'ch-merc', from: 'office-stone', bay: 3, floor: 3.55, corner: 0.8, crown: 1.6, side: 0.75, sill: 0.95, head: 0.6, wall: 0x84827e, trim: 0x4b4f51, joint: [1.5, 1.18], glass: 0x18242b, recess: 0.3, panes: [1, 1], street: 'none', lit: 0.9, warm: 0.3, dirt: 0.55 }); // prettier-ignore
  k.style({
    name: 'ch-merc-bay',
    from: 'office-dark',
    bay: 2.5,
    floor: 3.55,
    corner: 0.05,
    crown: 0,
    sill: 1.05,
    head: 0.05,
    wall: 0x2a2f32,
    trim: 0x6d7173,
    glass: 0x0f181e,
    slab: [0.45, 0.3],
    fins: [0, 0, 0],
    street: 'none',
    lit: 1.05,
    warm: 0.3,
  });
  const g = frame(1450.6, -143.6, -0.166),
    low = g.poly([5, 0], [27, 0], [27.6, 45], [20.5, 53.5], [10.5, 53.5], [3.5, 47], [0, 40], [0, 7]),
    mid = g.poly([5, 1.2], [26, 1.2], [26.6, 44], [20.5, 51.5], [11, 51.5], [4.2, 45.5], [1.2, 40], [1.2, 7]),
    main = g.box(3.6, 3.4, 26, 47.2);
  const cap = (o) => none({ surface: 'ch-roof-grey', parapet: 1.1, edgeTint: [1.35, 1.34, 1.3], ...o });
  k.tower(low, 19, 57, 'ch-merc', { seed: 0.35, smooth: 5, roof: cap() });
  k.tower(mid, 56, 77.6, 'ch-merc', { seed: 0.35, smooth: 5, roof: cap() });
  k.style({ name: 'ch-merc-top', from: 'ch-merc', crown: 4, glow: [0xffc88a, 1.2] });
  k.tower(main, 76.6, 94, 'ch-merc-top', { seed: 0.35, roof: cap({ surface: 'roof-dark' }) });
  // dark ribbon bays up the middle of each side, standing a little proud, between pale piers
  const bay = (P, i, a0, a1, y0, y1) => {
    const p = P[i],
      r = P[(i + 1) % P.length],
      at = (t, o) => {
        const L = len(p, r),
          n = [(r[1] - p[1]) / L, -(r[0] - p[0]) / L];
        return [mix(p[0], r[0], t) + n[0] * o, mix(p[1], r[1], t) + n[1] * o];
      };
    k.wall([at(a0, 0.02), at(a0, 0.8), at(a1, 0.8), at(a1, 0.02)], y0, y1, 'ch-merc-bay', { up: true, seed: 0.35, smooth: 1 });
    k.solid((q) => {
      onWall(q, p, r).ink(0xc9c8c3, H.stone);
      const L = len(p, r);
      for (const t of [a0, a1]) bar(q, L * t - 0.35, y0, 0.7, y1 - y0 + 0.4, 0, 1.15);
      bar(q, L * a0, y1, L * (a1 - a0), 0.7, 0, 1.05);
    });
  };
  const lowN = low.length - 1;
  bay(low, lowN - 1, 0.14, 0.86, 21, 55);
  bay(mid, lowN - 1, 0.18, 0.82, 57.5, 75.5);
  bay(main, 3, 0.24, 0.72, 78, 92);
  bay(low, 0, 0.2, 0.8, 21, 55);
  bay(mid, 0, 0.25, 0.75, 57.5, 75.5);
  bay(low, 1, 0.2, 0.44, 21, 55);
  bay(low, 1, 0.56, 0.8, 21, 55);
  bay(mid, 1, 0.3, 0.7, 57.5, 75.5);
  bay(low, 3, 0.1, 0.9, 21, 55);
  bay(mid, 3, 0.1, 0.9, 57.5, 75.5);
  bay(main, 2, 0.25, 0.75, 78, 92);
  // hood of open trellis: four hips on a frame, lit from below
  const eave = g.box(3, 2.8, 26.6, 47.8),
    ry = 101.5,
    A = g(14.8, 15.5),
    B = g(14.8, 35);
  k.solid((q) => {
    plain(q, 0xd9d8d2, H.white);
    band(q, eave, 94.6, 1, 0.5, 0.9);
    for (let i = 0; i < 4; i++) {
      const p = eave[i];
      q.rod([p[0], 95.4, -p[1]], [...(i === 0 || i === 1 ? [A[0], ry, -A[1]] : [B[0], ry, -B[1]])], 0.3, 0.3, 4);
    }
    q.rod([A[0], ry, -A[1]], [B[0], ry, -B[1]], 0.3, 0.3, 4);
    // slats: long sides
    const n = 30;
    for (let i = 1; i < n; i++) {
      const w = mix(2.8, 47.8, i / n),
        c = g(14.8, U.clamp(w, 15.5, 35)),
        y = w < 15.5 ? mix(95.4, ry, (w - 2.8) / 12.7) : w > 35 ? mix(ry, 95.4, (w - 35) / 12.8) : ry;
      for (const u of [3, 26.6]) {
        const e = g(u, w),
          s = w < 15.5 ? (w - 2.8) / 12.7 : w > 35 ? 1 - (w - 35) / 12.8 : 1,
          t = g(mix(u, 14.8, s), w);
        q.rod([e[0], 95.4, -e[1]], [t[0], y, -t[1]], 0.13, 0.13, 4);
      }
    }
    for (let j = 1; j < 5; j++) {
      const s = j / 5,
        L = g.box(mix(3, 14.8, s), mix(2.8, 15.5, s), mix(26.6, 14.8, s), mix(47.8, 35, s)),
        y = mix(95.4, ry, s);
      for (let i = 0; i < 4; i++) q.rod([L[i][0], y, -L[i][1]], [L[(i + 1) % 4][0], y, -L[(i + 1) % 4][1]], 0.12, 0.12, 4);
    }
  });
  glowLine(k, eave, 94.2, 0xffc98a, { t: 0.35, out: 0.55 });
  k.glow(...g(14.8, 25), 15, 0xffc070, 1.8, 93.2);
  k.tower(g.box(11.5, 14, 18, 36), 92.9, 97.4, 'ch-lit', { roof: none({ surface: 'roof-dark', parapet: 0.4 }) });
  k.solid((q) => {
    plain(q, 0xffe6cc, H.neon);
    const e = eave.map((p) => [p[0], 95.7, -p[1]]),
      a = [A[0], ry + 0.3, -A[1]],
      c = [B[0], ry + 0.3, -B[1]];
    q.rod(e[0], a, 0.16, 0.16, 4)
      .rod(e[1], a, 0.16, 0.16, 4)
      .rod(e[2], c, 0.16, 0.16, 4)
      .rod(e[3], c, 0.16, 0.16, 4)
      .rod(a, c, 0.16, 0.16, 4);
  });
  for (let i = 0; i < 3; i++) k.coolingTower(...g(8, 14 + i * 9), 92.9, 1.7, { h: 3 });
  for (const p of eave) k.beacon(...p, 96, { phase: 0.45 });
  k.sign({
    text: 'MERCURY TOWER',
    wall: [main[3], main[0]],
    h: 89.5,
    w: 17,
    high: 1.9,
    style: 'letters',
    color: 0xffffff,
    out: 1.0,
    bright: 1.2,
  });
  k.sign({
    text: 'MERCURY TOWER',
    wall: [low[3], low[4]],
    t: 0.5,
    h: 45,
    w: 9,
    high: 1.1,
    style: 'letters',
    color: 0xffffff,
    out: 0.95,
    bright: 1.2,
  });
}

// ---- the white slab: blank fluted flank, dark ribbons to the west, a garden along the roof edge ----
function whiteSlab(k) {
  const b = k.take(46),
    f = frame(1511, -148, -0.17);
  k.style({
    name: 'ch-slab22',
    from: 'office-bands',
    bay: 2.4,
    floor: 3.3,
    corner: 0.02,
    crown: 0.4,
    sill: 0.7,
    head: 0.1,
    wall: 0xe8e6df,
    trim: 0x2f3437,
    glass: 0x0b1114,
    shine: 0.16,
    slab: [0.5, 0.22],
    street: 'none',
    dirt: 0.5,
    lit: 1,
    warm: 0.35,
  });
  k.style({
    name: 'ch-flute',
    from: 'blank-plaster',
    wall: 0xe9e7e0,
    joint: [2.1, 0],
    gap: 0.06,
    dirt: 0.85,
    crown: 56,
    glow: [0xffcf9a, 0.6],
  });
  k.style({
    name: 'ch-plaza',
    from: 'mall-glass',
    bay: 2.8,
    floor: 5,
    ground: 5.5,
    street: 'shop',
    wall: 0xd6d2c8,
    mat: 'tile',
    spandrel: 'wall',
    glass: 0x2e3d42,
    trim: 0xb8bcb9,
    slab: [1, 0.4],
    lit: 1.2,
    warm: 0.7,
  });
  k.tower(b.foot, 0, 13, 'ch-plaza', { seed: 0.81, smooth: 60, roof: { program: 'mall', surface: 'ch-roof-grey', parapet: 1.1, beacons: false, seed: 0.35, keep: [[...f(17, 21), 26], [...f(-9, 8), 10]] } }); // prettier-ignore
  const top = 72.5,
    R = f.box(0, 0, 33, 42);
  k.tower(f.box(0, 0.3, 33, 41.7), 12, top, 'ch-slab22', {
    styles: { 0: 'ch-flute' },
    seed: 0.2,
    roof: none({ surface: 'ch-roof', parapet: 1.2, edgeTint: [1.4, 1.4, 1.35] }),
  });
  k.solid((q) => {
    // white piers divide the ribbons in two broad bays; the flank wall stands proud of them
    q.ink(0xf0eee7, H.white);
    for (const [p, r, S] of [
      [
        R[3],
        R[0],
        [
          [0, 3.2],
          [17.5, 6.5],
          [38.6, 3.4],
        ],
      ],
      [
        R[1],
        R[2],
        [
          [0, 3.4],
          [18, 6],
          [38.8, 3.2],
        ],
      ],
    ]) {
      // prettier-ignore
      onWall(q, p, r);
      for (const [u, w] of S) bar(q, u, 12, w, top - 11.6, 0, 1);
      bar(q, 0, top - 0.6, 42, 1, 0, 1.05);
    }
    onWall(q, R[0], R[1]);
    bar(q, 0, 0, 33, 0.05, 0, 0.1);
    q.ink(0xf0eee7, H.white);
    for (const u of [0, 10.6, 21.4, 32]) bar(q, u, 12, 1, top - 11, -0.3, 0.5);
    // the ramp turns in a quarter circle at the back
    const [x, y] = f(-10.5, 8.5);
    q.at(x, y, f.a, 0).ink(0xc9c5bb, H.concrete);
    const n = 18;
    for (let i = 0; i < n; i++) {
      const p = -PI * 1.05 + (i / n) * PI * 1.25,
        t = -PI * 1.05 + ((i + 1) / n) * PI * 1.25,
        h = 13.2 - (i / n) * 5,
        g = 13.2 - ((i + 1) / n) * 5,
        at = (a, r, y1) => q.P(cos(a) * r, y1, -sin(a) * r);
      q.quad(at(p, 9.5, h), at(t, 9.5, g), at(t, 5, g), at(p, 5, h));
      q.quad(at(p, 9.6, h - 4), at(t, 9.6, g - 4), at(t, 9.6, g + 1), at(p, 9.6, h + 1));
      q.quad(at(t, 9.4, g), at(p, 9.4, h), at(p, 9.4, h + 1), at(t, 9.4, g + 1));
      q.quad(at(p, 5, h), at(t, 5, g), at(t, 5, g + 1), at(p, 5, h + 1));
    }
  });
  // garden strip and plant
  k.flat(f.box(0.8, 1.5, 7.4, 40.5), top - 1.1, 'ch-planks');
  row(f, 6, 3.8, 4, 3.8, 27, (x, y) => k.shrub(x, y, top - 1, 2.4).tree(x, y, top - 1, 4.4));
  hedge(k, f(1.1, 2), f(1.1, 28), top - 1.1, { step: 1.3, s: 1.1 });
  pergola(k, f, 1.4, 29, 6.8, 39, top - 1.1, { high: 3, step: 0.9 });
  k.tower(f.box(9, 12, 31.5, 40.5), top - 1.3, top + 4, 'ch-lit', { roof: none({ surface: 'ch-roof', parapet: 0.7 }) });
  for (let i = 0; i < 3; i++) k.coolingTower(...f(13 + i * 5.4, 6.4), top - 1.2, 2.3, { h: 4 });
  k.tank(...f(29, 5), top - 1.2, 1.6, 3.6).stairHut(...f(14, 34), top + 3.3, { a: f.a });
  k.duct([f(12, 16), f(28, 16), f(28, 30)], top + 3.3, { w: 1.1 });
  for (const p of R) k.beacon(...p, top + 0.6, { phase: 0.2 });
  // the pattern of light on the blank flank: slim uprights washed from the podium
  k.solid((q) => {
    onWall(q, R[0], R[1]).ink(0xffdfb9, H.neon);
    for (const u of [5.8, 16.5, 27.2]) q.box(u, 13.5, 0.45, 0.2, 58, 0.1);
  });
  k.sign({ shop: SHOPS[34], wall: [b.foot[3], b.foot[4]], t: 0.55, h: 7.4, w: 9, high: 2.4, out: 0.4 });
  k.sign({ shop: SHOPS[21], wall: [b.foot[3], b.foot[4]], t: 0.12, h: 7.4, w: 5, high: 1.7, out: 0.4 });
}

// ---- half white ribbons, half saw-tooth balconies ----
function piya(k) {
  k.take(106);
  k.take(264);
  const f = frame(1430.4, -191.3, -0.18);
  k.style({
    name: 'ch-piya-foot',
    from: 'block-ribbon',
    wall: 0xe4e2da,
    floor: 3.6,
    street: 'arcade',
    ground: 5,
    slab: [0.6, 0.8],
    lit: 0.9,
    night: 'shop',
    warm: 0.6,
  });
  k.tower(k.b(264).foot, 0, 18, 'ch-piya-foot', {
    seed: 0.15,
    roof: { program: 'condo', surface: 'ch-roof-grey', parapet: 1.1, seed: 0.6, beacons: false },
  });
  k.tower(k.b(106).foot, 0, 15, 'ch-piya-foot', {
    seed: 0.15,
    roof: { program: 'garden', surface: 'ch-roof-grey', parapet: 1, beacons: false, keep: [[...f(26, 18), 30]] },
  });
  for (let i = 0; i < 3; i++)
    k.solid((q) => band(plain(q, 0xf1efe8, H.white), [[1410.3, -187.7], [1430.4, -191.3], [1437, -155.8], [1417.4, -152]], 6 + i * 4, 0.7, 1.5 - i * 0.4, 0.1)); // prettier-ignore
  k.style({
    name: 'ch-piya',
    from: 'office-bands',
    bay: 2,
    floor: 3.35,
    sill: 1.35,
    head: 0.1,
    wall: 0xe5e3db,
    glass: 0x1c272c,
    trim: 0xd5d3cc,
    slab: [1, 0.45],
    street: 'none',
    lit: 0.95,
    warm: 0.5,
    dirt: 0.6,
  });
  k.style({
    name: 'ch-piya-saw',
    from: 'condo-balcony',
    bay: 3.4,
    floor: 3.35,
    corner: 0.05,
    crown: 0.8,
    wall: 0xd9d6cc,
    trim: 0x6a6f70,
    rail: 'solid',
    slab: [0.3, 1.2],
    balcony: 1.2,
    street: 'none',
    lit: 0.95,
    dirt: 0.6,
  });
  const top = 82;
  k.tower(f.box(9, 19.5, 45, 33), 14, top, 'ch-piya', {
    seed: 0.37,
    roof: none({ surface: 'ch-roof', parapet: 1.2, edgeTint: [1.4, 1.4, 1.35] }),
  });
  // zig-zag plan on the south half
  const Z = [];
  for (let i = 0; i < 6; i++) Z.push([9.5 + i * 6, i % 2 ? 4 : 1.5], [12.5 + i * 6, i % 2 ? 1.5 : 4]);
  const saw = [...Z.map((p) => f(...p)), f(46, 19.6), f(7, 19.6), f(9.5, 16.5), f(6.5, 13), f(9.5, 9.5), f(6.5, 6)];
  k.tower(saw, 14, top - 3, 'ch-piya-saw', {
    seed: 0.71,
    smooth: 1,
    roof: none({ surface: 'ch-roof', parapet: 1.1, edgeTint: [1.4, 1.4, 1.35] }),
  });
  k.solid((q) => {
    onWall(q, f(9, 33), f(9, 19.5)).ink(0x12181b, H.mirror);
    bar(q, 5.2, 15, 2.4, 66, 0, 0.6);
    q.ink(0xf1efe8, H.white);
    for (const u of [4.4, 7.6]) bar(q, u, 15, 0.8, 67.6, 0, 1.1);
  });
  for (const [u, w, l, d, h] of [
    [14, 26, 8, 9, 5],
    [28, 27, 10, 8, 7],
    [40, 25, 6, 9, 4.4],
    [18, 10, 7, 8, 4],
    [33, 10, 9, 8, 5.4],
  ])
    // prettier-ignore
    k.tower(f.box(u - l / 2, w - d / 2, u + l / 2, w + d / 2), top - 4, top + h, h > 6 ? 'ch-lit-cool' : 'ch-gable-white', { roof: { program: 'plain', surface: 'ch-roof', parapet: 0.5, beacons: false } });
  for (const p of f.box(9, 19.5, 45, 33)) k.beacon(...p, top + 0.5, { phase: 0.8 });
  k.sign({
    text: 'PIYA PLACE',
    wall: [
      [1417.4, -152],
      [1410.3, -187.7],
    ],
    h: 16.8,
    w: 10,
    high: 1.5,
    style: 'letters',
    color: 0xffe0b0,
    out: 1.6,
  });
}

// ---- tall white grid with balconies scattered over it, stepping back at the top ----
function dots(k) {
  const b = k.take(99);
  k.take(162);
  k.style({ name: 'ch-dots', from: 'condo-white', bay: 2.6, floor: 3.2, corner: 0.35, crown: 1, side: 0.18, sill: 0.35, head: 0.2, wall: 0xe5e3db, trim: 0x4b5052, pattern: 'widths', rail: 'none', slab: [0.3, 0.3], balcony: 0, fins: [1, 0.24, 0.42], recess: 0.9, glass: 0x10171a, shine: 0.12, street: 'none', lit: 1, warm: 0.78, dirt: 0.45 }); // prettier-ignore
  k.style({
    name: 'ch-dots-foot',
    from: 'carpark',
    floor: 3,
    bay: 5.4,
    wall: 0xc9c6bc,
    trim: 0xb7b5ac,
    louvres: [6, 0.08, 0.2],
    street: 'lobby',
    ground: 5,
  });
  const f = frame(1421.1, -236.3, -0.139);
  k.tower(b.foot, 0, 16, 'ch-dots-foot', {
    seed: 0.4,
    roof: none({ surface: 'ch-roof-grey', parapet: 1.1, edgeTint: [1.3, 1.3, 1.25] }),
  });
  k.plantRoom(...f(11, 29), 14.9, { L: 9, W: 5, H: 2.6, a: f.a }).skylight(f.box(4, 15, 9, 24), 14.9);
  for (let i = 0; i < 6; i++) k.shrub(...f(3 + i * 3, 1.6), 15, 1.6);
  k.solid((q) => q.at(...f(10, 8), f.a, 14.9).ink(0x15191b, H.mirror).box(0, 0, 0, 4.4, 0.5, 7)); // prettier-ignore
  const g = frame(1449.4, -238.4, -0.139),
    end = { 0: 'ch-gable-white', 2: 'ch-gable-white' },
    cap = (o) => none({ surface: 'ch-roof-grey', parapet: 1.1, edgeTint: [1.35, 1.35, 1.3], ...o });
  k.tower(g.box(0, 0, 26, 31), 15, 108, 'ch-dots', { styles: end, seed: 0.33, roof: cap({ surface: 'ch-planks' }) });
  k.tower(g.box(8, 0.05, 25.95, 30.95), 107, 122, 'ch-dots', {
    styles: end,
    seed: 0.33,
    roof: cap({ program: 'condo', seed: 0.9 }),
  });
  k.solid((q) => {
    // white core that carries on above the terrace, and the strip down the plain south wall
    q.ink(0xefede6, H.white);
    onWall(q, g(8, 31), g(8, 0));
    bar(q, 10.6, 107.5, 8.6, 18, -5, 2.4);
    onWall(q, g(0, 0), g(26, 0)).ink(0x9c9d99, H.concrete);
    bar(q, 10, 15, 4.6, 107, 0, 0.18);
    q.ink(0xffecd2, H.neon).box(12.3, 16, 0.3, 0.16, 105, 0.1);
    q.ink(0xefede6, H.white);
    band(plain(q, 0xefede6, H.white), g.box(0, 0, 26, 31), 107.4, 0.9, 0.4, 0.4);
    band(q, g.box(8, 0, 26, 31), 121.4, 1, 0.5, 0.6);
  });
  pergola(k, g, 1, 2, 7, 11, 106.9, { high: 3, step: 0.8 });
  hedge(k, g(1.2, 13), g(1.2, 29.6), 106.9, { step: 1.2, s: 1.5, tall: 4 });
  for (const p of g.box(8, 0, 26, 31)) k.beacon(...p, 122.6, { period: 1.9, size: 0.8, phase: 0.55 });
  // white block with a flat roof behind it, and the low service yard along the lane
  const h = frame(1483.9, -248.7, -0.13);
  k.tower(h.box(1, 0.2, 31.6, 11.5), 0, 25, 'ch-slab22', {
    seed: 0.1,
    roof: none({ surface: 'ch-roof', parapet: 1, edgeTint: [1.5, 1.5, 1.45] }),
  });
  k.tower(h.box(20, 1, 24.4, 11), 24, 27.6, 'ch-grille', { roof: none({ surface: 'roof-dark', parapet: 0.4 }) });
  k.tower([[1496.9, -234.1], [1504.3, -168.8], [1493.1, -167.5], [1485.6, -233.4]], 0, 11, 'ch-dots-foot', { seed: 0.8, roof: { program: 'small', surface: 'ch-roof-grey', seed: 0.5 } }); // prettier-ignore
}

// ---- the lanes behind ----
function lanes(k) {
  // apartment building whose front swells either side of a white canopy box
  {
    k.take(134);
    const P = k.b(134).foot,
      f = frame(1398.9, -278.1, -0.13);
    k.style({
      name: 'ch-port',
      from: 'condo-glass',
      bay: 1.9,
      floor: 3.5,
      wall: 0xcfc9bb,
      mat: 'plaster',
      glass: 0x26353a,
      trim: 0xe6e2d6,
      fins: [1, 0.1, 0.35],
      slab: [0.5, 0.5],
      street: 'shop',
      ground: 6.4,
      streetBay: 3.8,
      crown: 1,
      lit: 1.1,
      warm: 0.8,
    });
    k.style({ name: 'ch-port-back', from: 'condo-white', bay: 3.4, floor: 3.5, wall: 0xcfc9bb, street: 'none', lit: 0.85 });
    // the front is waved: replace its zig-zag by a curve
    const W = [];
    for (let i = 0; i <= 26; i++) {
      const w = mix(39, 0.5, i / 26),
        u = 0.6 - 2.8 * Math.abs(sin((w / 39) * PI * 2)) + (Math.abs(w - 19.7) < 3.4 ? 2 : 0);
      W.push(f(u, w));
    }
    k.tower([...W, f(37.2, 0.2), f(37.2, 39)], 0, 28, 'ch-port', { styles: { [W.length - 1]: 'ch-port-back', [W.length]: 'ch-port-back', [W.length + 1]: 'ch-port-back' }, smooth: 60, seed: 0.45, roof: { program: 'small', surface: 'ch-roof', parapet: 1.1, beacons: false, keep: [[...f(27, 22), 7]], seed: 0.18 } }); // prettier-ignore
    k.solid((q) => {
      const [x, y] = f(1.2, 19.7);
      q.at(x, y, f.a, 0).ink(0xf5f4ef, H.white).box(0, 5.4, 0, 8.4, 23.6, 6);
      q.ink(0xffe3b0, H.lamp).box(0, 5.32, 0, 7.6, 0.08, 5.2);
      q.ink(0x2a2f32, H.mirror).box(-4.21, 9, 0, 0.04, 16, 1.6);
    });
    k.sign({
      text: 'THE PORTICO',
      wall: [f(-3.02, 22.7), f(-3.02, 16.7)],
      h: 27,
      w: 5,
      high: 0.8,
      style: 'letters',
      color: 0xffe6c0,
      out: 0.05,
    });
    k.solid((q) => {
      const c = f(27, 22);
      q.at(c[0], c[1], 0, 26.9).ink(0x20282c, H.mirror).loft([[4, 0], [4, 1.1], [2.8, 2], [0.1, 2.4]], 20); // prettier-ignore
    });
  }
  // flats round two courts, solar panels along both ends
  {
    const b = k.take(226),
      f = frame(1438.4, -277.6, -0.15);
    k.style({
      name: 'ch-court2',
      from: 'condo-balcony',
      bay: 3.6,
      floor: 3.3,
      wall: 0xb9b5aa,
      trim: 0x54595a,
      rail: 'bars',
      street: 'lobby',
      ground: 4,
      lit: 0.9,
      slab: [0.24, 1],
    });
    k.tower(b.foot, 0, 28, 'ch-court2', {
      seed: 0.52,
      roof: {
        program: 'condo',
        surface: 'roof-gravel',
        parapet: 1,
        beacons: false,
        keep: [
          [...f(18, 28), 18],
          [...f(18, 2.5), 18],
        ],
        seed: 0.28,
      },
    });
    k.solar(f.box(2, 26.5, 33, 30), 27, { a: f.a });
    k.solar(f.box(3, 1.2, 33, 4.6), 27, { a: f.a });
    k.skylight(f.box(12, 11, 19, 20), 27, {});
  }
  {
    const b = k.take(196),
      f = frame(1483.2, -281, -0.13);
    k.style({ name: 'ch-wh', from: 'block-grid', wall: 0xddd9cf, floor: 3.4, street: 'lobby', ground: 4.4, lit: 0.8 });
    k.tower(b.foot, 0, 24, 'ch-wh', { seed: 0.92, roof: none({ surface: 'ch-roof', parapet: 1.1, edgeTint: [1.4, 1.4, 1.35] }) });
    k.garden(f.box(9, 13, 21, 21), 22.9, { grass: 'ch-lawn', trees: 0.03, shrubs: 0.2 });
    k.plantRoom(...f(26, 8), 22.9, { L: 10, W: 5, H: 3, a: f.a }).stairHut(...f(4, 22), 22.9, { a: f.a });
    k.skylight(f.box(12, 5, 21, 9), 22.9, {});
  }
  // grey-roofed studios with a taller white strip on their west side
  {
    const b = k.take(140),
      f = frame(1526.5, -200.7, -0.155);
    k.style({ name: 'ch-studio', from: 'block-ribbon', wall: 0xd9d6cc, floor: 3.6, street: 'mixed', lit: 0.8 });
    k.tower(b.foot, 0, 12, 'ch-studio', {
      seed: 0.66,
      roof: { program: 'small', surface: 'roof-dark', parapet: 0.8, seed: 0.42, keep: [[...f(4, 18), 9]] },
    });
    k.tower(f.box(0.1, 0.1, 8, 36), 11, 20, 'ch-studio', {
      seed: 0.66,
      roof: none({ surface: 'ch-roof', parapet: 0.8, edgeTint: [1.4, 1.4, 1.35] }),
    });
    k.solar(f.box(12, 3, 36, 15), 11.2, { a: f.a });
    k.take(363);
    k.tower(k.b(363).foot, 0, 7, 'ch-court', {
      seed: 0.4,
      roof: { program: 'small', surface: 'roof-white', parapet: 0.6, seed: 0.2 },
    });
    k.sign({
      text: 'LANE COFFEE ROASTERS',
      th: 'โรงคั่วกาแฟ',
      wall: [
        [1529.7, -205.2],
        [1528.1, -216.8],
      ],
      h: 5.4,
      w: 8,
      high: 1,
      style: 'letters',
      color: 0xffd7a0,
    });
  }
}
