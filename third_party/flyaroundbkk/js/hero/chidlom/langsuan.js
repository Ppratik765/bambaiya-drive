// Langsuan Road: the red-roofed school, the bank with the ring on its roof, condominiums and serviced flats either side.
import * as U from '../util.js';
import { H } from '../solid.js';
import { SHOPS } from '../sign.js';
import { frame, plain, onWall, band, bar, rounded, pitched, pergola, hedge, glowLine } from './tools.js';
const { cos, sin, PI } = Math;
const none = (o) => ({ program: 'none', beacons: false, ...o });
const pale = (o) => none({ surface: 'ch-roof-grey', parapet: 1.1, edgeTint: [1.35, 1.35, 1.3], ...o });

export default function* (k) {
  school(k);
  yield;
  courts(k);
  yield;
  bank(k);
  yield;
  west(k);
  yield;
  east(k);
  yield;
  corner(k);
}

// ---- the school: long wings under tiled hips round a playing field ----
const TILE = 0x7c4638;
function school(k) {
  k.style({ name: 'ch-school', from: 'block-sun', wall: 0xe2d6bf, trim: 0xa86a4a, floor: 3.7, bay: 3.8, slab: [0.3, 1.2], glass: 0x35423f, street: 'arcade', ground: 4, night: 'dark', room: 'office', lit: 0.35, warm: 0.2, dirt: 0.55 }); // prettier-ignore
  {
    const b = k.take(69),
      f = frame(1274.9, -146.9, -0.254),
      g = frame(1387.4, -188.8, -0.18);
    // one outline, two roofs that meet over the corner
    k.tower(b.foot, 0, 14, 'ch-school', { seed: 0.4, roof: false });
    pitched(k, f, 0.4, -14, 116, -0.2, 14, { rise: 4.6, hip: 7, color: TILE, over: 1.3 });
    pitched(k, g, -12.7, 0.4, -0.2, 72.8, 14.02, { rise: 4.4, hip: 6.4, color: TILE, over: 1.2, along: 'w' });
    for (const u of [34, 72]) pitched(k, f, u - 4, -17, u + 4, -9, 14.4, { rise: 3.4, color: TILE, along: 'w', over: 0.6 });
    // bell turret where the wings join
    const c = g(-6.4, 9);
    k.tower(U.rect(...c, 4.4, 4.4, g.a), 16, 23, 'ch-school', { up: true, roof: false, seed: 0.1 });
    k.solid((q) => q.at(c[0], c[1], g.a + PI / 4, 23).ink(TILE, H.tile).loft([[3.6, 0], [1.4, 2.6], [0.06, 5.4]], 4).ink(0xe8e0cc, H.white).rod([0, 5, 0], [0, 8, 0], 0.07, 0.07, 5)); // prettier-ignore
  }
  {
    const b = k.take(152),
      f = frame(1270.5, -179.1, -0.297);
    k.tower(b.foot, 0, 11, 'ch-school', { seed: 0.7, roof: false });
    pitched(k, f, 0, -12.4, 105, 0, 11, { rise: 4, hip: 6, color: 0x744035, over: 1.2 });
    for (const u of [28, 62]) pitched(k, f, u - 3.6, -15, u + 3.6, -8, 11.4, { rise: 3, color: 0x744035, along: 'w', over: 0.6 });
  }
  {
    const b = k.take(185),
      f = frame(1277, -132.1, -0.155);
    k.tower(b.foot, 0, 15, 'ch-school', { seed: 0.2, roof: false });
    pitched(k, f, 0, 0, 21.1, 51.3, 15, { rise: 5, hip: 9, color: TILE, over: 1.4, along: 'w' });
  }
  // playing field with trees along the wings, and a covered court
  k.flat([[1306, -141], [1372, -157], [1380, -122], [1310, -104]], 0.09, 'ch-lawn', { tint: [0.95, 0.85, 0.85] }); // prettier-ignore
  k.flat([[1318, -128], [1348, -135], [1351, -119], [1321, -112]], 0.13, 'roof-green', { a: -0.22 }); // prettier-ignore
  k.solid((q) => {
    q.at(1334.5, -123.5, -0.22, 0.17).ink(0xeeeeea, H.plain);
    for (const [x, z, l, w] of [[0, -7, 26, 0.1], [0, 7, 26, 0.1], [-13, 0, 0.1, 14], [13, 0, 0.1, 14], [0, 0, 0.1, 14]]) q.box(x, 0, z, l, 0.02, w); // prettier-ignore
    for (const s of [-1, 1]) q.ink(0xc8ccc8, H.steel).rod([s * 13.6, 0, 0], [s * 13.6, 3.4, 0], 0.09, 0.09, 6).ink(0xf4f4f0, H.white).box(s * 13.2, 2.7, 0, 0.06, 1.1, 1.7); // prettier-ignore
  });
  {
    // the ball court beside the drive: grey asphalt, white keys, two hoops, a net fence on posts
    k.take(441);
    const f = frame(1366.8, -120.1, 0.01);
    k.flat(f.box(0, 0, 13.7, 23), 0.12, 'ch-roof-grey', { a: f.a, tint: [0.62, 0.66, 0.68] });
    k.solid((q) => {
      q.at(...f(6.85, 11.5), f.a, 0.15).ink(0xe9e9e4, H.plain);
      for (const s of [-1, 1]) {
        q.loft([[2.9, 0], [2.9, 0.02], [0.01, 0.021]], 20, 0, 0, s * 7.6); // prettier-ignore
        q.box(s * 6.2, 0, 0, 0.1, 0.02, 21.4).box(0, 0, s * 10.7, 12.4, 0.02, 0.1);
      }
      q.box(0, 0, 0, 12.4, 0.02, 0.1);
      for (const s of [-1, 1]) q.ink(0x8a9094, H.steel).rod([0, 0, s * 11.3], [0, 3.3, s * 10.6], 0.09, 0.09, 6).ink(0xf4f4f0, H.white).box(0, 2.8, s * 10.3, 1.7, 1.1, 0.06); // prettier-ignore
      for (let i = 0; i <= 5; i++)
        for (const s of [-1, 1]) q.ink(0x5c6a62, H.steel).rod([s * 6.9, 0, -11.6 + i * 4.64], [s * 6.9, 3.4, -11.6 + i * 4.64], 0.04, 0.04, 4); // prettier-ignore
      q.ink(0x6f7d74, H.wire);
      for (const s of [-1, 1]) q.quad(q.P(s * 6.9, 0, -11.6), q.P(s * 6.9, 0, 11.6), q.P(s * 6.9, 3.4, 11.6), q.P(s * 6.9, 3.4, -11.6), null, [[0, 0], [23.2, 0], [23.2, 3.4], [0, 3.4]]); // prettier-ignore
    });
  }
  hedge(k, [1303, -138], [1384, -157], 0.1, { step: 5, s: 1.2, tall: 9 });
  hedge(k, [1374, -152], [1381, -124], 0.1, { step: 4, s: 1.2, tall: 8 });
  for (const [x, y, h] of [
    [1312, -110, 11],
    [1322, -106, 9],
    [1336, -108, 12],
    [1352, -112, 10],
    [1368, -116, 12],
    [1380, -120, 9],
    [1300, -165, 8],
    [1316, -170, 9],
    [1330, -173, 10],
    [1346, -178, 9],
    [1362, -184, 10],
    [1376, -194, 11],
    [1384, -206, 10],
    [1292, -211, 10],
    [1306, -214, 12],
    [1318, -217, 9],
    [1334, -222, 12],
    [1346, -225, 10],
    [1358, -228, 11],
  ])
    // prettier-ignore
    k.tree(x, y, 0.1, h);
}

// ---- college building round two garden courts, galleries stepping down into them; slim white block on the road ----
function courts(k) {
  {
    const b = k.take(39),
      f = frame(1259.7, -268, -0.214),
      S = 19;
    k.style({ name: 'ch-coll', from: 'block-grid', wall: 0xcf9b78, trim: 0x8a4a34, mat: 'brick', joint: [0.6, 0.2], floor: 3.2, bay: 3.2, slab: [0.24, 0.5], street: 'arcade', ground: 3.6, night: 'office', room: 'office', lit: 0.65, warm: 0.45, dirt: 0.5 }); // prettier-ignore
    k.style({
      name: 'ch-coll-net',
      from: 'block-screen',
      wall: 0xd8cdb8,
      trim: 0xcdbfa6,
      floor: 3.2,
      bay: 2.1,
      street: 'none',
      lit: 0.5,
    });
    const courtsAt = [f.box(12, 9.5, 36, 33), f.box(43, 9.5, 73, 33)];
    k.tower(b.foot, 0, S, 'ch-coll', { seed: 0.61, styles: { 2: 'ch-coll-net' }, roof: { program: 'none', surface: 'ch-sheet', parapet: 0.6, holes: courtsAt, beacons: false } }); // prettier-ignore
    for (const [i, C] of courtsAt.entries()) {
      k.tower([...C].reverse(), 0.2, S - 0.1, 'ch-coll', { roof: false, up: true, seed: 0.2 + i * 0.3, skip: [], smooth: 1 });
      k.garden(C, 0.3, { grass: 'ch-lawn', trees: 0.012, shrubs: 0.1, seed: 0.3 + i * 0.4, tall: [5, 9] });
      // terraces on the east side of each court
      const e = i ? 73 : 36;
      k.solid((q) => {
        for (let j = 0; j < 5; j++) {
          const [x, y] = f(e - 0.8 - j * 1.15, 21.2);
          q.at(x, y, f.a, S - 3.6 - j * 3.1)
            .ink(0xe9dfca, H.white)
            .box(0, 0, 0, 1.6 + j * 0.2, 0.9, 22.8);
          q.ink(0x4f7a38, H.bed).box(-0.2, 0.9, 0, 0.8, 0.35, 22.4);
        }
      });
    }
    // the bridge block between the courts at the south edge
    k.tower(f.box(33, -0.4, 43, 8), S - 0.5, S + 3.4, 'ch-gable-white', { roof: none({ surface: 'ch-roof', parapet: 0.6 }) });
    k.tower(f.box(-1, 9, 5, 33), 0, S + 2.4, 'ch-gable-white', { roof: none({ surface: 'ch-roof', parapet: 0.6 }) });
    for (let i = 0; i < 9; i++) k.part('mushroom', ...f(6 + i * 9, 36.5), S - 0.6, { s: 1.1 });
    for (let i = 0; i < 6; i++) k.coolingCell(...f(50 + i * 3.4, 5), S - 0.6, 2.8, { a: f.a });
  }
  // the slim white block: ribbons to the west, open frames stepping down to the road
  {
    k.take(858);
    const f = frame(1357.4, -282.2, -0.17),
      R = f.box(0, 0, 13, 40);
    k.style({
      name: 'ch-slim',
      from: 'office-bands',
      wall: 0xeceae3,
      bay: 2.2,
      floor: 3.5,
      sill: 1.3,
      head: 0.1,
      slab: [1, 0.55],
      glass: 0x1d292e,
      trim: 0xf2f0ea,
      street: 'shop',
      ground: 5,
      lit: 1.1,
      warm: 0.65,
      dirt: 0.35,
    });
    k.tower(R, 0, 36, 'ch-slim', {
      seed: 0.44,
      roof: { program: 'condo', surface: 'ch-roof', parapet: 1.1, beacons: false, seed: 0.5 },
    });
    k.solid((q) => {
      q.ink(0xf4f3ee, H.white);
      const [x, y] = f(13, 0);
      q.at(x, y, f.a, 0);
      for (let i = 0; i < 6; i++) {
        const z = -2 - i * 7.2;
        for (const [h, o] of [
          [31, 1.6],
          [24, 3],
          [17, 4.4],
        ]) {
          // prettier-ignore
          q.box(o / 2, h, z, o, 0.45, 0.45).box(o, h - 7, z, 0.4, 7.4, 0.4);
        }
      }
      for (const [h, o] of [[31, 1.6], [24, 3], [17, 4.4]]) q.box(o, h, -20, 0.45, 0.45, 37); // prettier-ignore
    });
    pergola(k, f, 1, 1, 12, 12, 35, { high: 3.2, step: 0.9, bay: 5 });
    for (let i = 0; i < 4; i++)
      k.sign({
        shop: SHOPS[[16, 26, 11, 42][i]],
        side: true,
        wall: [f(13, 0), f(13, 40)],
        t: 0.14 + i * 0.24,
        h: 6.4,
        w: 1.4,
        high: 4,
        out: 0.2,
      });
  }
}

// ---- the bank: a dark shaft of three heights with an oval ring floating over its roof ----
function bank(k) {
  const b = k.take(92),
    f = frame(1271.9, -439.8, -0.144);
  k.take(360);
  k.style({ name: 'ch-bank', from: 'office-dark', bay: 1.6, floor: 3.7, corner: 0, crown: 0.6, sill: 0.8, head: 0.05, wall: 0x141a1e, glass: 0x0e171d, trim: 0x8f979a, fins: [2, 0.14, 0.45], slab: [0.3, 0.06], shine: 0.34, street: 'none', lit: 1.05, warm: 0.22, dirt: 0.12 }); // prettier-ignore
  k.style({
    name: 'ch-bank-foot',
    from: 'office-stone',
    bay: 5.4,
    floor: 5.4,
    side: 0.5,
    sill: 0.5,
    head: 0.4,
    wall: 0xb8b2a6,
    glass: 0x2a383e,
    trim: 0xd9d6cd,
    slab: [0.4, 0.3],
    street: 'lobby',
    ground: 5.6,
    lit: 0.95,
    warm: 0.4,
  });
  k.tower(b.foot, 0, 22, 'ch-bank-foot', { seed: 0.33, roof: none({ surface: 'ch-roof-grey', parapet: 1.1, keep: [] }) });
  k.tower(f.box(2, 1.2, 40, 28), 21, 79, 'ch-bank', { seed: 0.6, roof: none({ surface: 'ch-roof-grey', parapet: 1.1 }) });
  k.tower(f.box(12, 1.25, 40.05, 27.95), 78, 98, 'ch-bank', { seed: 0.6, roof: none({ surface: 'ch-roof-grey', parapet: 1.1 }) });
  k.tower(f.box(39.5, 2, 70, 26), 21, 47, 'ch-bank', {
    seed: 0.25,
    roof: { program: 'office', surface: 'ch-roof-grey', parapet: 1.1, beacons: false, seed: 0.7 },
  });
  k.solid((q) => {
    // pale edges of the shaft and a stone rib down the west face
    onWall(q, f(2, 28), f(2, 1.2)).ink(0xc9c5bb, H.stone);
    for (const u of [0, 8.3, 17.4, 26]) bar(q, u, 21, 0.8, 58.4, 0, 0.85);
    onWall(q, f(2, 1.2), f(40, 1.2));
    for (const u of [0, 9.7, 37.2]) bar(q, u, 21, 0.8, u ? 77.4 : 58.4, 0, 0.7);
    band(plain(q, 0xc9c5bb, H.stone), f.box(2, 1.2, 40, 28), 78.6, 0.9, 0.4, 0.4);
  });
  // ring: a flat hoop on raking struts, wider than the tower
  const c = f(26, 14.6),
    ell = (r, n = 48) => {
      const P = [];
      for (let i = 0; i < n; i++) {
        const t = (i / n) * 2 * PI,
          x = cos(t) * 20.6 * r,
          y = sin(t) * 13.7 * r;
        P.push([c[0] + x * cos(f.a) - y * sin(f.a), c[1] + x * sin(f.a) + y * cos(f.a)]);
      }
      return P;
    };
  k.style({ name: 'ch-ring', from: 'crown-screen', wall: 0xdcdcd6 });
  k.solid((q) => {
    plain(q, 0xe3e2dc, H.white);
    band(q, ell(1), 100.6, 3.1, 0.05, 2.1);
    band(q, ell(0.8), 103, 0.5, 0.2, 0.3);
    const O = ell(0.99, 16),
      I = ell(0.74, 16),
      J = ell(0.8, 16);
    q.ink(0xb9bbb7, H.steel);
    for (let i = 0; i < 16; i++) {
      const top = [O[i][0], 101.2, -O[i][1]];
      q.rod([I[i][0], 96.6, -I[i][1]], top, 0.24, 0.24, 5).rod(
        [J[i][0], 103.2, -J[i][1]],
        [O[i][0], 103.2, -O[i][1]],
        0.14,
        0.14,
        4,
      );
    }
    q.ink(0xffe2c0, H.neon);
    band(q, ell(1.0), 100.1, 0.5, 0.12, -0.05);
    band(q, ell(1.0), 103.75, 0.3, 0.1, 0.2);
  });
  k.glow(...c, 17, 0xffa850, 1.8, 97.4);
  k.tower(f.box(20, 8, 33, 21), 97, 101.5, 'ch-lit', { roof: none({ surface: 'ch-roof-grey', parapet: 0.5 }) });
  for (let i = 0; i < 3; i++) k.coolingTower(...f(16, 7 + i * 6), 96.9, 1.9, { h: 3.4 });
  k.dish(...f(36, 7), 96.9, 1.6).mast(...f(26.5, 14.5), 101, 14);
  for (const p of [ell(1)[0], ell(1)[12], ell(1)[24], ell(1)[36]]) k.beacon(...p, 104.2, { period: 1.9, size: 0.8, phase: 0.9 });
  k.sign({
    text: 'CIMB THAI',
    wall: [f(2, 28), f(2, 1.2)],
    t: 0.49,
    h: 72,
    w: 13,
    high: 2.2,
    style: 'letters',
    color: 0xffffff,
    out: 0.95,
    bright: 1.2,
  });
  k.tower(k.b(360).foot, 0, 14, 'ch-bank-foot', {
    seed: 0.8,
    roof: { program: 'small', surface: 'ch-roof-grey', parapet: 0.9, seed: 0.4 },
  });
}

// ---- west side of the road, south of the school ----
function west(k) {
  // tall slab: long balcony lines, a dark cleft of stair windows, plain south wall
  {
    const b = k.take(95),
      f = frame(1286.8, -349, -0.186);
    k.style({ name: 'ch-lines', from: 'condo-balcony', bay: 3.8, floor: 3.4, corner: 0.2, crown: 1, side: 0.12, sill: 0.1, wall: 0x6e6b65, trim: 0xc4c0b6, spandrel: 'glass', rail: 'glass', slab: [0.62, 1.25], balcony: 1.25, glass: 0x12181a, shine: 0.14, street: 'none', lit: 0.9, warm: 0.72, dirt: 0.6 }); // prettier-ignore
    k.tower(b.foot, 0, 12, 'ch-park', {
      seed: 0.66,
      styles: { 0: 'ch-lobby' },
      roof: { program: 'garden', surface: 'ch-roof-grey', beacons: false, keep: [[...f(18, 27), 30]] },
    });
    const top = 110,
      R = f.box(2, 2, 32, 53);
    k.tower(R, 11, top, 'ch-lines', {
      styles: { 0: 'ch-gable', 2: 'ch-gable-bath' },
      seed: 0.29,
      roof: none({ surface: 'ch-roof-grey', parapet: 1.2 }),
    });
    k.solid((q) => {
      onWall(q, f(2, 53), f(2, 2)).ink(0x3b3a37, H.concrete);
      bar(q, 25, 11, 8.6, top - 10.4, 0, 1.45);
      q.ink(0xfff4df, H.neon);
      for (let i = 0; i < 28; i++)
        for (const u of [27.2, 31]) if ((i * 7 + u) % 5 > 0.8) q.box(u, 13.4 + i * 3.4, 1.47, 1, 0.9, 0.06);
      q.ink(0xd2cec4, H.white);
      for (const u of [24.4, 33.6]) bar(q, u, 11, 0.6, top - 10, 0, 1.7);
      onWall(q, f(2, 2), f(32, 2)).ink(0x55534e, H.concrete);
      bar(q, 13.5, 14, 0.9, top - 15, 0, 0.14);
      q.ink(0xc4bfb3, H.white);
      band(plain(q, 0xd6d2c7, H.white), R, top - 0.6, 1.1, 0.6, 0.6);
    });
    pergola(k, f, 4, 37, 30, 51, top - 1.2, { high: 4.4, step: 1.3, bay: 6 });
    k.tower(f.box(9, 21, 26, 34), top - 1.3, top + 6, 'ch-lit', { roof: none({ surface: 'ch-roof-grey', parapet: 0.8 }) });
    for (let i = 0; i < 4; i++) k.coolingCell(...f(8 + i * 5.6, 9), top - 1.2, 3.4, { a: f.a });
    k.tank(...f(7, 15), top - 1.2, 1.5, 3.4).tank(...f(27, 15), top - 1.2, 1.5, 3.4);
    for (const p of R) k.beacon(...p, top + 0.6, { phase: 0.65 });
  }
  // serviced flats with a hatched pergola on the road side
  {
    const b = k.take(189),
      f = frame(1336, -330, -0.147);
    k.style({
      name: 'ch-viv',
      from: 'hotel-grid',
      bay: 3.6,
      floor: 3.3,
      wall: 0xd9cfbd,
      trim: 0x5f564b,
      side: 0.6,
      sill: 0.5,
      recess: 0.4,
      slab: [0.3, 0.4],
      street: 'lobby',
      ground: 4.6,
      warm: 0.9,
      lit: 1,
    });
    k.tower(b.foot, 0, 30, 'ch-viv', {
      seed: 0.36,
      roof: { program: 'garden', surface: 'ch-roof-grey', parapet: 1.1, beacons: false, keep: [[...f(26, 18), 13]], seed: 0.62 },
    });
    k.tower(f.box(9, 8, 19, 26), 28.8, 33.6, 'ch-gable-white', { roof: none({ surface: 'ch-roof-grey', parapet: 0.6 }) });
    pergola(k, f, 21, 1.4, 29, 34, 28.9, { high: 3.6, step: 0.7, bay: 4 });
    k.poolDeck(...f(25, 18), 28.9, { L: 16, W: 6.6, a: f.a + PI / 2, seed: 0.9 });
    k.sign({
      text: 'VIVRE LANGSUAN',
      wall: [f(30, 0), f(30, 35.5)],
      t: 0.5,
      h: 25.8,
      w: 14,
      high: 1.4,
      style: 'letters',
      color: 0xffe3b4,
      out: 0.3,
    });
  }
  // offices and flats behind
  {
    const b = k.take(291),
      f = frame(1288.7, -400, -0.07);
    k.tower(b.foot, 0, 24, 'ch-deck', {
      seed: 0.77,
      styles: { 0: 'ch-gable-white', 2: 'ch-gable-white' },
      roof: { program: 'condo', surface: 'ch-roof', parapet: 1, seed: 0.55, beacons: false },
    });
    k.take(253);
    k.take(323);
    k.style({
      name: 'ch-show',
      from: 'mall-glass',
      wall: 0xdedbd2,
      mat: 'plaster',
      spandrel: 'wall',
      crown: 1.1,
      glass: 0x33434a,
      trim: 0xe9e7e0,
      floor: 4.6,
      bay: 2.8,
      street: 'shop',
      ground: 5,
      lit: 1.2,
      warm: 0.6,
    });
    k.tower(k.b(253).foot, 0, 12, 'ch-show', {
      seed: 0.12,
      roof: { program: 'small', surface: 'roof-white', parapet: 0.7, seed: 0.1 },
    });
    k.tower(k.b(323).foot, 0, 12.6, 'ch-show', {
      seed: 0.42,
      roof: { program: 'small', surface: 'roof-white', parapet: 0.7, seed: 0.72 },
    });
    k.sign({
      text: 'DIORA LANG SUAN',
      wall: [
        [1360.1, -380.7],
        [1363.1, -364.4],
      ],
      h: 9.4,
      w: 11,
      high: 1.2,
      style: 'letters',
      color: 0xffe6c0,
      out: 0.35,
    });
    k.sign({
      shop: SHOPS[43],
      wall: [
        [1356.1, -401],
        [1360.1, -380.7],
      ],
      t: 0.4,
      h: 7.2,
      w: 9,
      high: 2,
      out: 0.35,
    });
  }
}

// ---- east side of the road ----
function east(k) {
  // white condominium: lower shaft in front, higher one with a rounded end behind
  {
    const b = k.take(215),
      f = frame(1389, -357.4, -0.142);
    k.style({
      name: 'ch-white-deck',
      from: 'condo-balcony',
      bay: 3.7,
      floor: 3.15,
      corner: 0.4,
      crown: 1.1,
      side: 0.35,
      wall: 0xe9e6dd,
      trim: 0x7c8284,
      rail: 'solid',
      slab: [0.3, 1.4],
      balcony: 1.4,
      street: 'none',
      lit: 0.95,
      warm: 0.8,
      dirt: 0.4,
    });
    k.tower(b.foot, 0, 15, 'ch-park', {
      seed: 0.22,
      styles: { 3: 'ch-lobby' },
      roof: { program: 'garden', surface: 'ch-roof-grey', beacons: false, keep: [[...f(17, 15), 19]] },
    });
    const end = { 0: 'ch-gable-white' };
    k.tower(f.box(6, 2.5, 17, 28), 14, 53, 'ch-white-deck', { styles: end, seed: 0.5, roof: pale() });
    const P = [f(16.5, 2.5), ...rounded(f, 16.5, 2.5, 38, 28, [9, 9, 0.05, 0.05]).slice(0, -2), f(16.5, 28)];
    k.tower(P, 14, 72, 'ch-white-deck', {
      seed: 0.5,
      smooth: 30,
      roof: pale({ program: 'condo', surface: 'ch-roof', beacons: true, seed: 0.33 }),
    });
    k.solid((q) => band(plain(q, 0xf2f0e9, H.white), P, 71.4, 1, 0.9, 0.5));
    glowLine(k, P, 71.1, 0xffdcae, { out: 0.92 });
    k.poolDeck(...f(11.5, 14), 51.9, { L: 17, W: 7, a: f.a + PI / 2, seed: 0.2 });
    k.sign({
      text: 'BAAN NA VARANG',
      wall: [f(0, 29), f(0, 0)],
      t: 0.5,
      h: 11.4,
      w: 12,
      high: 1.2,
      style: 'letters',
      color: 0xffe6c0,
      out: 0.35,
    });
  }
  // serviced apartments
  {
    const b = k.take(266),
      f = frame(1383, -388.3, -0.128);
    k.style({
      name: 'ch-cape',
      from: 'hotel-grid',
      bay: 3.5,
      floor: 3.2,
      wall: 0xc9b99c,
      trim: 0x5a4c3c,
      side: 0.55,
      sill: 0.4,
      recess: 0.6,
      slab: [0.24, 0.35],
      street: 'none',
      warm: 0.95,
      lit: 1.05,
    });
    k.tower(b.foot, 0, 15, 'ch-lobby', {
      seed: 0.56,
      roof: { program: 'garden', surface: 'ch-planks', beacons: false, keep: [[...f(18, 11), 18]] },
    });
    k.tower(f.box(5, 1, 17, 20.6), 14, 45, 'ch-cape', {
      styles: { 0: 'ch-gable' },
      seed: 0.15,
      roof: pale({ surface: 'ch-planks' }),
    });
    k.tower(f.box(16.5, 0.95, 33.4, 20.65), 14, 74, 'ch-cape', {
      styles: { 0: 'ch-gable' },
      seed: 0.15,
      roof: pale({ program: 'hotel', beacons: true, seed: 0.8 }),
    });
    k.garden(f.box(6, 2, 15.5, 19.6), 44, { trees: 0.04, shrubs: 0.16, grass: 'ch-planks', tall: [3, 5] });
    k.solid((q) => band(plain(q, 0xe6dcc6, H.white), f.box(16.5, 0.95, 33.4, 20.65), 73.2, 1.1, 0.6, 0.5));
    k.sign({
      text: 'CAPE HOUSE',
      wall: [f(16.5, 20.6), f(16.5, 1)],
      h: 70,
      w: 9,
      high: 1.4,
      style: 'letters',
      color: 0xffd9a0,
      out: 0.4,
      bright: 1.2,
    });
  }
  // white block under two long barrel roofs
  {
    const b = k.take(221),
      f = frame(1430.3, -393.2, -0.133);
    k.style({
      name: 'ch-vault',
      from: 'condo-white',
      wall: 0xf0efea,
      bay: 3.4,
      floor: 3.3,
      trim: 0x8b9294,
      street: 'none',
      side: 0.6,
      slab: [0.2, 0.3],
      lit: 0.9,
      dirt: 0.3,
    });
    k.tower(b.foot, 0, 14, 'ch-vault', {
      seed: 0.31,
      roof: { program: 'garden', surface: 'ch-roof', beacons: false, keep: [[...f(20, 15), 17]] },
    });
    const R = f.box(6, 2, 30, 28.6);
    k.tower(R, 13, 38, 'ch-vault', { styles: { 0: 'ch-gable-white' }, seed: 0.31, roof: pale({ surface: 'ch-roof' }) });
    k.solid((q) => {
      const [x, y] = f(20.5, 15.3);
      q.at(x, y, f.a, 38.2);
      for (const o of [-3.6, 5]) {
        const n = 10,
          r = 4.3;
        for (let i = 0; i < n; i++) {
          const a = (i / n) * PI,
            t = ((i + 1) / n) * PI,
            p = (g, z) => q.P(o + cos(g) * r, sin(g) * 2.7, z);
          q.ink(0xf3f3ef, H.white).quad(p(a, 13), p(a, -13), p(t, -13), p(t, 13));
          q.ink(0x6c7a80, H.mirror).tri(q.P(o, 0, 12.9), p(a, 12.9), p(t, 12.9));
          q.tri(q.P(o, 0, -12.9), p(t, -12.9), p(a, -12.9));
        }
        q.ink(0xd9dad6, H.white);
        for (let i = 0; i < 6; i++) {
          const z = -12 + i * 4.8;
          for (let j = 0; j < 6; j++) {
            const a = (j / 6) * PI,
              t = ((j + 1) / 6) * PI;
            q.rod([o + cos(a) * r, sin(a) * 2.75, z], [o + cos(t) * r, sin(t) * 2.75, z], 0.12, 0.12, 4);
          }
        }
      }
      onWall(q, R[0], R[1]).ink(0x40484b, H.mirror);
      bar(q, 9.5, 14, 4.5, 22, 0, 0.08);
    });
    k.tower(f.box(7, 4, 12, 26), 36.8, 40.4, 'ch-gable-white', { roof: none({ surface: 'ch-roof', parapet: 0.6 }) });
  }
  {
    const b = k.take(326);
    k.tower(b.foot, 0, 20, 'ch-vault', {
      seed: 0.9,
      roof: { program: 'condo', surface: 'ch-roof', parapet: 1, beacons: false, seed: 0.14 },
    });
    const c = k.take(167),
      f = frame(1496.4, -412.7, -0.09);
    k.style({
      name: 'ch-rib2',
      from: 'condo-balcony',
      bay: 3.2,
      floor: 3.2,
      wall: 0xb8ab97,
      trim: 0x4d473f,
      fins: [1, 0.35, 1.1],
      slab: [0.24, 1],
      balcony: 1,
      rail: 'bars',
      street: 'lobby',
      ground: 4,
      lit: 0.85,
    });
    k.tower(c.foot, 0, 26, 'ch-rib2', {
      seed: 0.4,
      roof: { program: 'condo', surface: 'ch-roof-grey', parapet: 1, beacons: false, keep: [[...f(20, 16), 9]], seed: 0.93 },
    });
    k.garden(f.box(14, 10, 27, 22), 25.1, { grass: 'ch-lawn', trees: 0.03, shrubs: 0.2, tall: [3, 5] });
    k.take(391);
    k.tower(k.b(391).foot, 0, 20, 'ch-white-deck', {
      seed: 0.23,
      roof: { program: 'condo', surface: 'ch-roof-grey', parapet: 1, beacons: false, seed: 0.37 },
    });
  }
}

// ---- two condominiums the map leaves out, at the south end ----
function corner(k) {
  // white frame with openings several floors high
  {
    const f = frame(1374, -440, -0.139),
      R = f.box(0, 0, 25.2, 18.6);
    k.style({
      name: 'ch-hole',
      from: 'condo-white',
      bay: 3.1,
      floor: 3.2,
      wall: 0xebe8df,
      trim: 0x565c5e,
      side: 0.7,
      sill: 0.6,
      street: 'lobby',
      ground: 4.4,
      lit: 0.9,
      warm: 0.75,
      dirt: 0.5,
    });
    k.tower(R, 0, 50, 'ch-hole', {
      seed: 0.52,
      styles: { 0: 'ch-gable-white' },
      roof: { program: 'condo', surface: 'ch-roof', parapet: 1.1, beacons: true, seed: 0.19 },
    });
    k.solid((q) => {
      onWall(q, R[3], R[0]);
      for (const y of [8, 21, 34]) {
        q.ink(0x20272a, H.mirror);
        bar(q, 2.4, y, 13.8, 9.6, 0, 0.12);
        q.ink(0xf3f1ea, H.white);
        for (const h of [y - 0.5, y + 9.6]) bar(q, 1.6, h, 15.4, 0.6, 0, 1.3);
        for (const u of [1.6, 9, 16.4]) bar(q, u, y, 0.6, 9.6, 0, 1.3);
        q.ink(0xffe8c6, H.neon).box(9.3, y + 9.4, 0.7, 14, 0.1, 0.1);
      }
    });
  }
  // brown grid with a shallow bow in the middle of each long side
  {
    const f = frame(1370.5, -483, -0.15),
      front = [];
    k.style({ name: 'ch-bow', from: 'hotel-grid', bay: 3, floor: 3.3, corner: 0.5, crown: 2.2, side: 0.5, sill: 0.8, head: 0.55, recess: 0.45, wall: 0x8d7b68, trim: 0x3f3a34, mat: 'tile', joint: [0.5, 0.25], street: 'none', lit: 0.95, warm: 0.8, glass: 0x222a2c, dirt: 0.5 }); // prettier-ignore
    for (let i = 0; i <= 12; i++) front.push(f(0.2 + 3 * sin((i / 12) * PI), 17 - i));
    const P = [f(30, 0), f(30, 22), f(0, 22), f(0, 17.05), ...front.slice(1), f(0, 0)];
    k.tower(f.box(-2, -2, 32, 24), 0, 14, 'ch-park', {
      seed: 0.9,
      styles: { 3: 'ch-lobby' },
      roof: { program: 'garden', surface: 'roof-green', beacons: false, keep: [[...f(15, 11), 19]] },
    });
    k.tower(P, 13, 84, 'ch-bow', {
      seed: 0.68,
      roof: { program: 'condo', surface: 'ch-roof-grey', parapet: 1.3, beacons: true, seed: 0.42 },
    });
    k.solid((q) => {
      band(plain(q, 0xb9a78f, H.stone), P, 80.8, 0.7, 0.45, 0.1);
      band(q, P, 83.6, 0.9, 0.6, 0.6);
    });
    k.tower(f.box(9, 6, 22, 16), 82.6, 90, 'ch-bow', { roof: { program: 'plain', parapet: 0.8, beacons: true } });
    glowLine(k, P, 80.5, 0xffc98a, { out: 0.3 });
  }
}
