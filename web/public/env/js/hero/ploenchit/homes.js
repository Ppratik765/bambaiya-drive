// Flats, serviced apartments and the smaller towers of the block, from the lanes in the south to the canal in the north.
import { frame, rounded } from './plan.js';
import { villa } from './villa.js';
import { hip } from './hotels.js';
const { PI } = Math;
const rectAt = (at, u0, v0, u1, v1) => at.poly([[u0, v0], [u1, v0], [u1, v1], [u0, v1]]); // prettier-ignore
// rows of planting along the edge of a balcony or terrace
const hedge = (k, p, q, h, step = 1.6, s = 0.8) => {
  const n = Math.max(1, Math.round(Math.hypot(q[0] - p[0], q[1] - p[1]) / step));
  for (let i = 0; i < n; i++) k.shrub(p[0] + ((q[0] - p[0]) * (i + 0.5)) / n, p[1] + ((q[1] - p[1]) * (i + 0.5)) / n, h, s * (0.7 + ((i * 0.618) % 1) * 0.6)); // prettier-ignore
};
export function* homes(k) {
  const S = (o) => k.style(o);
  // ---- stepped grey-beige flats beside One City Centre ----
  {
    const b = k.take(101),
      at = frame(1581.9, -294.8, -0.159),
      o = { up: true, seed: 0.55 };
    S({ name: 'bl-wall', from: 'condo-slim', bay: 3, floor: 3.1, corner: 0.8, crown: 0.8, side: 0.95, sill: 0.95, head: 0.55, recess: 0.22, wall: 0x9c958a, trim: 0x8b8479, slab: [0.12, 0.08], balcony: 0, rail: 'none', street: 'none', lit: 0.8, warm: 0.85, dirt: 0.6 }); // prettier-ignore
    S({
      name: 'bl-loggia',
      from: 'condo-balcony',
      bay: 3.6,
      floor: 3.1,
      wall: 0x98918a,
      trim: 0x86807a,
      street: 'none',
      lit: 0.8,
      dirt: 0.6,
    });
    S({
      name: 'bl-foot',
      from: 'office-stone',
      bay: 3.6,
      floor: 3.6,
      ground: 4.4,
      wall: 0xa39c8e,
      street: 'lobby',
      lit: 0.8,
      warm: 0.9,
    });
    k.tower(b.foot, 0, 8.4, 'bl-foot', { roof: { program: 'garden', parapet: 1, surface: 'roof-screed', beacons: false, keep: [[...at(30, 18), 26]] }, seed: 0.4 }); // prettier-ignore
    k.tower(rectAt(at, 9, 8, 18, 37), 7.4, 36, 'bl-wall', {
      ...o,
      roof: { program: 'small', surface: 'roof-screed', beacons: false },
    });
    k.tower(rectAt(at, 18, 7.4, 26.6, 37.6), 7.4, 50, 'bl-wall', {
      ...o,
      roof: { program: 'small', surface: 'roof-screed', beacons: false },
    });
    k.tower(rectAt(at, 26.6, 6.6, 56, 26), 7.4, 67, 'bl-wall', { ...o, styles: { 0: 'bl-loggia' }, roof: { program: 'condo', surface: 'roof-dark', beacons: true, keep: [[...at(34, 18), 6], [...at(46, 17), 6]] } }); // prettier-ignore
    k.plantRoom(...at(34, 18), 66, { L: 9, W: 9, H: 4.6, a: at.a, style: 'plant-concrete', tint: [0.75, 0.74, 0.72] });
    k.plantRoom(...at(46, 17), 66, { L: 10, W: 8, H: 5.6, a: at.a, style: 'plant-concrete', tint: [0.75, 0.74, 0.72] });
    k.poolDeck(...at(4.6, 24), 7.5, { L: 16, W: 6, a: at.a + PI / 2 });
  }
  yield;
  // ---- New House: white walk-round balconies, terraces stepping down to the south ----
  {
    const b = k.take(183),
      at = frame(1584.4, 100, -0.162),
      o = { up: true, seed: 0.42 };
    S({ name: 'nh-white', from: 'condo-white', bay: 4.2, floor: 3.3, wall: 0xe6e2d8, trim: 0xf2efe7, slab: [0.45, 1.3], balcony: 1.3, rail: 'solid', street: 'none', lit: 0.85, warm: 0.9, dirt: 0.55 }); // prettier-ignore
    S({
      name: 'nh-foot',
      from: 'condo-brown',
      ground: 4,
      street: 'park',
      bay: 4.2,
      floor: 3.3,
      wall: 0xd6d0c2,
      balcony: 0,
      slab: [0.3, 0.3],
      rail: 'none',
    });
    k.tower(b.foot, 0, 7, 'nh-foot', { roof: { program: 'plain', surface: 'roof-screed', beacons: false }, seed: 0.42 });
    for (const [v0, v1, z] of [
      [2, 9, 26.8],
      [9, 14, 33.4],
      [14, 33, 42],
    ]) {
      k.tower(rectAt(at, 1.4, v0, 30, v1), 6, z, 'nh-white', { ...o, roof: { program: z > 40 ? 'condo' : 'plain', parapet: 1, surface: 'roof-screed', beacons: false } }); // prettier-ignore
      if (z < 40) hedge(k, at(2.6, v0 + 0.9), at(29, v0 + 0.9), z - 1, 1.8, 1);
    }
    k.stairHut(...at(5, 30), 41, { a: at.a }).stairHut(...at(26, 30), 41, { a: at.a });
  }
  // ---- tall beige flats behind Nai Lert Park ----
  {
    const b = k.take(131),
      at = frame(1587.4, 333.8, -0.1445),
      o = { up: true, seed: 0.18 };
    S({ name: 'nl-beige', from: 'condo-balcony', bay: 4.4, floor: 3.25, wall: 0xcdbfa4, trim: 0xe2d8c4, slab: [0.35, 1.2], balcony: 1.2, rail: 'bars', street: 'none', lit: 0.85, warm: 0.9 }); // prettier-ignore
    S({
      name: 'nl-beige-side',
      from: 'condo-slim',
      bay: 3.4,
      floor: 3.25,
      wall: 0xc6b89d,
      street: 'none',
      lit: 0.75,
      warm: 0.88,
    });
    k.tower(b.foot, 0, 11, 'bl-foot', { roof: { program: 'garden', parapet: 1.1, surface: 'pl-deck', beacons: false, keep: [[...at(23, 15), 22]] }, seed: 0.6, tint: [1.2, 1.12, 1] }); // prettier-ignore
    for (const [u0, u1, v0, v1, z] of [[3, 17, 5, 25, 84], [16.8, 30, 7.6, 27.6, 90], [29.8, 44, 5, 25, 84]])
      k.tower(rectAt(at, u0, v0, u1, v1), 10, z, 'nl-beige', { ...o, styles: { 1: 'nl-beige-side', 3: 'nl-beige-side' }, roof: { program: z > 85 ? 'none' : 'condo', parapet: 1.2, surface: 'roof-screed', beacons: z > 85 } }); // prettier-ignore
    k.solid((q) => {
      q.at(...at(23.4, 17.6), at.a, 90).ink(0xd9cdb6, k.H.plain);
      // a crown of concrete beams, open between them
      for (const x of [-7, 7]) q.box(x, 4.4, 0, 0.9, 0.9, 22);
      for (let i = 0; i < 9; i++) q.box(0, 4.5, -10.6 + i * 2.65, 15, 0.7, 0.55);
      for (const x of [-6, 6]) for (const z of [-9, 9]) q.box(x, -1, z, 1, 5.5, 1);
    });
    k.plantRoom(...at(23.4, 12), 88.8, { L: 8, W: 5, H: 4.6, a: at.a, style: 'plant-concrete' });
    for (const [u, v] of [
      [20, 20],
      [23.4, 20],
      [26.8, 20],
    ])
      k.tank(...at(u, v), 88.8, 1.4, 2.8);
    for (let i = 0; i < 4; i++) k.coolingTower(...at(19 + i * 3, 24.6), 88.8, 1.3, { h: 2.2 });
  }
  yield;
  // ---- twin condominium towers on one podium, west of the lane to the canal ----
  {
    const b = k.take(37);
    S({ name: 'tw-glass', from: 'condo-glass', bay: 3.6, floor: 3.4, wall: 0xd7d5cc, trim: 0xe4e2da, glass: 0x24343c, slab: [0.3, 1], balcony: 1, rail: 'glass', street: 'none', lit: 0.9, warm: 0.86 }); // prettier-ignore
    S({ name: 'tw-side', from: 'office-stone', bay: 2.8, floor: 3.4, wall: 0xc9c4b6, trim: 0xdedacd, side: 0.6, street: 'none', night: 'flat', room: 'flat', lit: 0.75, warm: 0.85 }); // prettier-ignore
    S({
      name: 'tw-foot',
      from: 'office-stone',
      wall: 0xbfb9aa,
      bay: 4,
      floor: 3.4,
      ground: 6,
      street: 'lobby',
      warm: 0.9,
      night: 'flat',
    });
    k.tower(b.foot, 0, 14, 'tw-foot', {
      roof: { program: 'none', parapet: 1.1, surface: 'pl-deck', beacons: false },
      seed: 0.3,
    });
    const A = frame(1555, 388, -0.155),
      B = frame(1613, 398, -0.128);
    for (const [at, u0, v0, u1, v1, z] of [
      [A, 1, 4, 27, 44, 128],
      [B, 3, 2.6, 49, 27, 104],
    ]) {
      const c = rounded([[u0, v0, 3], [u1, v0, 3], [u1, v1, 3], [u0, v1, 3]], 3),
        i = [[u0 + 2, v0 + 2], [u1 - 2, v0 + 2], [u1 - 2, v1 - 2], [u0 + 2, v1 - 2]]; // prettier-ignore
      k.tower(at.poly(c), 13, z - 10, 'tw-glass', {
        up: true,
        seed: 0.35,
        roof: { program: 'none', parapet: 1, surface: 'pl-deck', beacons: false },
      });
      k.tower(at.poly(i), z - 11, z, 'tw-side', {
        up: true,
        seed: 0.35,
        roof: { program: 'office', parapet: 1.4, surface: 'roof-screed', beacons: true },
      });
      k.solar(
        at.poly([
          [u0 + 4, v1 - 11],
          [u1 - 4, v1 - 11],
          [u1 - 4, v1 - 4.6],
          [u0 + 4, v1 - 4.6],
        ]),
        z - 1.4,
        { a: at.a },
      );
      hedge(k, at(u0 + 1, v0 + 1), at(u1 - 1, v0 + 1), z - 11, 2.4, 1);
      hedge(k, at(u0 + 1, v1 - 1), at(u1 - 1, v1 - 1), z - 11, 2.4, 1);
    }
    k.poolDeck(...A(43, 10), 13, { L: 26, W: 9, a: A.a });
    k.garden(
      B.poly([
        [3, 28],
        [50, 28],
        [50, 31.5],
        [3, 31.5],
      ]),
      13.1,
      { trees: 0.02, shrubs: 0.3 },
    );
  }
  yield;
  // ---- block with staggered windows, and the wide flat neighbour, by the canal ----
  {
    const b = k.take(117),
      c = k.take(80),
      at = frame(1590.6, 488.5, 0.0575),
      o = { seed: 0.23 };
    S({ name: 'sg-wall', from: 'office-stone', bay: 2.7, floor: 3.7, corner: 0.6, crown: 1.6, side: 0.72, sill: 0.8, head: 0.5, recess: 0.35, wall: 0xc4bdae, trim: 0xaba494, pattern: 'stagger', ground: 5.4, street: 'mixed', lit: 1, warm: 0.42, dirt: 0.5 }); // prettier-ignore
    k.tower(b.foot, 0, 52, 'sg-wall', { ...o, roof: { program: 'office', parapet: 1.3, surface: 'roof-screed', beacons: true, keep: [[...at(14, 30), 7]] } }); // prettier-ignore
    k.plantRoom(...at(14, 30), 50.7, { L: 11, W: 8, H: 5, a: at.a, style: 'plant-concrete' });
    S({ name: 'wd-wall', from: 'block-ribbon', wall: 0xc2b6a2, floor: 3.9, ground: 5, street: 'mixed', lit: 0.8 });
    k.tower(c.foot, 0, 24, 'wd-wall', {
      seed: 0.71,
      roof: { program: 'mall', parapet: 1.1, surface: 'roof-screed', beacons: false },
    });
    const e = frame(1634.1, 490.6, 0.0575);
    k.solid((q) =>
      q
        .at(...e(21.5, 26), e.a + PI / 2, 22.9)
        .ink(0x5e5a52, k.H.concrete)
        .box(0, 0, 0, 46, 0.7, 1.6),
    );
  }
  // ---- Nai Lert towers: twin slabs with white bands on a shared podium, tucked behind the trees ----
  {
    for (const id of [486, 727, 861, 954, 1045, 406]) k.take(id);
    const at = frame(1684.5, 274, -0.14);
    S({ name: 'nt-grid', from: 'office-bands', bay: 3.4, floor: 3.5, corner: 0.5, crown: 1, side: 0.2, sill: 1, head: 0.25, recess: 0.35, wall: 0xa7a498, trim: 0xd9d6cc, slab: [0.3, 0.5], fins: [1, 0.3, 0.5], glass: 0x1a2226, street: 'none', lit: 0.95, warm: 0.45, dirt: 0.5 }); // prettier-ignore
    S({ name: 'nt-white', from: 'office-bands', bay: 2.4, floor: 3.5, corner: 0.4, crown: 1.2, side: 0.05, sill: 1.5, head: 0.15, recess: 0.25, mat: 'plaster', wall: 0xe2dfd6, trim: 0xefece4, slab: [0.2, 0.3], street: 'none', lit: 0.95, warm: 0.45, dirt: 0.5 }); // prettier-ignore
    S({ name: 'nt-foot', from: 'nt-grid', ground: 5, street: 'mixed', wall: 0xb8b2a4 });
    k.tower(rectAt(at, -4, -6, 66, 40), 0, 24, 'nt-foot', { seed: 0.9, roof: { program: 'mall', parapet: 1.1, surface: 'roof-screed', beacons: false, keep: [[...at(8, 16), 18], [...at(42, 14), 22]] } }); // prettier-ignore
    const o = { up: true, seed: 0.9 };
    k.tower(rectAt(at, -3.8, 4, 0, 26), 22.9, 42, 'nt-grid', {
      ...o,
      roof: { program: 'plain', surface: 'roof-white', beacons: false },
    });
    k.tower(rectAt(at, 0, 0, 19, 32), 22.9, 62, 'nt-grid', {
      ...o,
      roof: { program: 'none', parapet: 1.2, surface: 'roof-white', beacons: true },
    });
    k.wall(rectAt(at, 5, 12, 15, 24), 61, 65, 'plant-concrete', { closed: true, up: true });
    k.wall(rectAt(at, 5, 12, 15, 24).reverse(), 60.9, 65, 'plant-concrete', { closed: true, up: true });
    k.flat(rectAt(at, 5.1, 12.1, 14.9, 23.9), 61.2, 'roof-dark', { a: at.a });
    k.coolingTower(...at(5, 6), 60.8, 2)
      .coolingTower(...at(10, 6), 60.8, 2)
      .chiller(...at(12, 28), 60.8, { a: at.a });
    k.tower(rectAt(at, 25, -2.6, 60, 14), 22.9, 75, 'nt-white', { ...o, roof: { program: 'office', parapet: 1.2, surface: 'roof-screed', beacons: true } }); // prettier-ignore
    k.tower(rectAt(at, 27, 13.8, 58, 32), 22.9, 68, 'nt-grid', { ...o, roof: { program: 'office', parapet: 1.2, surface: 'roof-screed', beacons: false } }); // prettier-ignore
    k.solid((q) => {
      q.at(...at(42.5, -2.8), at.a, 0).ink(0xe9e6de, k.H.plain);
      for (const x of [-17.6, -5.6, 5.6, 17.6]) q.box(x, 23, 0, 0.9, 53, 1.2);
      q.box(0, 74.6, 0, 36, 1.1, 1.4);
    });
  }
  yield;
  // ---- by the canal and the northern end of Wireless Road: hidden by cloud in the photo, so plain and quiet, each with its own plan ----
  S({ name: 'cn-a', from: 'condo-white', bay: 4, floor: 3.2, wall: 0xd9d2c2, ground: 4.6, street: 'lobby', lit: 0.8 });
  S({ name: 'cn-b', from: 'condo-balcony', bay: 3.8, floor: 3.1, wall: 0xc2b49a, ground: 4.6, street: 'lobby', lit: 0.8 });
  S({ name: 'cn-c', from: 'condo-slim', bay: 3, floor: 3.2, wall: 0xcfcabd, ground: 4.6, street: 'lobby', lit: 0.75 });
  S({ name: 'cn-d', from: 'office-sun', bay: 3, floor: 3.7, wall: 0xaca798, ground: 5, street: 'mixed', lit: 0.95 });
  const quiet = [
    // id, podium, shaft, top, how far the top steps in, style, style of the top, roof
    [277, 10, 48, 57, 2.2, 'cn-a', 'cn-c', 'condo'],
    [339, 12, 60, 69, 1.8, 'cn-c', 'cn-a', 'condo'],
    [377, 9, 44, 50, 1.6, 'cn-b', 'cn-c', 'condo'],
    [548, 0, 28, 34, 1.2, 'cn-d', 'cn-c', 'office'],
    [566, 7, 38, 45, 1.2, 'cn-c', 'cn-a', 'condo'],
    [381, 6, 25, 29, 1.6, 'cn-b', 'cn-c', 'condo'],
    [715, 0, 30, 34, 0.9, 'cn-d', 'cn-c', 'small'],
  ];
  k.take(1192);
  for (const [id, y0, y1, y2, d, st, s2, pr] of quiet) {
    const b = k.take(id),
      seed = (id * 0.618) % 1,
      P = k.U.ccw(b.foot),
      I = k.U.inset(P, 0.7),
      J = k.U.inset(P, d + 0.7);
    if (y0) k.tower(P, 0, y0, 'tw-foot', { seed, roof: { program: 'garden', parapet: 1, surface: 'pl-deck', beacons: false, keep: [[...b.c, Math.sqrt(b.area) * 0.5]] } }); // prettier-ignore
    k.tower(y0 ? I : P, y0 ? y0 - 0.9 : 0, y1, st, {
      seed,
      up: !!y0,
      roof: { program: 'plain', parapet: 1, surface: 'pl-deck', beacons: false },
    });
    if (J && J.length > 2) k.tower(J, y1 - 0.9, y2, s2, { seed, up: true, roof: { program: pr, parapet: 1.1, surface: 'roof-screed', beacons: y2 > 50 } }); // prettier-ignore
  }
  k.take(66);
  S({ name: 'cn-hall', from: 'shed', wall: 0xc9c4b8, floor: 5, ground: 5, street: 'mixed', lit: 0.7 });
  k.tower(k.b(66).foot, 0, 12, 'cn-hall', {
    seed: 0.4,
    roof: { program: 'mall', parapet: 0.9, surface: 'roof-sheet', beacons: false },
  });
  yield;
  // a deck with an oval garden between canal and hotel
  {
    const at = frame(1688, 321, -0.09),
      oval = (r) =>
        Array.from({ length: 40 }, (_, i) => at(19 + Math.cos(i * 0.15708) * 13.4 * r, 13.5 + Math.sin(i * 0.15708) * 9 * r));
    k.tower(rectAt(at, 0, 0, 34, 28), 0, 8, 'cn-hall', {
      seed: 0.12,
      roof: { program: 'none', parapet: 0.9, surface: 'roof-dark', beacons: false },
    });
    k.flat(oval(1), 7.2, 'roof-screed', { a: at.a, tint: [1.15, 1.13, 1.08] });
    k.ring(oval(1.05), oval(1), 7.3, 'coping');
    k.flat(rectAt(at, 13.4, 10.4, 24.6, 16.8), 7.32, 'pl-mirror', { a: at.a });
    k.ring(rectAt(at, 12.8, 9.8, 25.2, 17.4), rectAt(at, 13.4, 10.4, 24.6, 16.8), 7.4, 'coping');
    for (let i = 0; i < 16; i++) k.shrub(...at(3 + ((i * 7.3) % 5), 2 + i * 1.6), 7.1, 0.8 + (i % 3) * 0.3);
  }
  yield* gardenHotel(k);
  yield* oldHouse(k);
  // walled compound: a plain house under hipped roofs beside its lawn, high trees all round, nothing written on it
  {
    k.take(267);
    S({
      name: 'em-plain',
      from: 'house',
      wall: 0xe6e0d2,
      street: 'none',
      lit: 0.5,
      relief: { ac: 0, cage: 0, awning: 0, laundry: 0, dish: 0, shade: 0 },
    });
    hip(k, frame(1613.6, -408, -0.17 - PI / 2), 31, 17, 7.4, 3.8, 'em-plain', [0x5f5148]);
    hip(k, frame(1629, -410.5, -0.17), 14, 9, 7, 3, 'em-plain', [0x5f5148]);
    k.flat(
      k.U.circle(1648, -414, 25, 36).map(([x, y]) => [x, -414 + (y + 414) * 1.12]),
      0.2,
      'pl-lawn',
    );
    for (let i = 0; i < 44; i++) {
      const a = (i / 44) * 2 * PI,
        q = (i * 0.618) % 1,
        x = 1636 + Math.cos(a) * (46 + q * 13),
        y = -412 + Math.sin(a) * (40 + q * 11);
      k.tree(x, y, 0, 9 + ((i * 0.37) % 1) * 6);
    }
  }
}
// ---- the resort hotel in Nai Lert Park: a long bent slab of planted balconies ----
function* gardenHotel(k) {
  k.take(17);
  const W = [[1782.3, 405.5], [1712.5, 416.2], [1709, 391], [1767, 383], [1797, 341], [1789.6, 290.6], [1801, 288.8], [1809.4, 348]], // prettier-ignore
    low = [[1801, 288.8], [1813, 287], [1822, 341.6], [1808.6, 361], [1809.4, 348]], // prettier-ignore
    front = [[1709, 391], [1706.9, 375.5], [1759.1, 368.3], [1785.2, 331.8], [1779.6, 292.2], [1789.6, 290.6], [1797, 341], [1767, 383]]; // prettier-ignore
  k.style({ name: 'gh-green', from: 'hotel-grid', bay: 4.3, floor: 3.3, corner: 0.6, crown: 0.9, side: 0.35, sill: 0.1, head: 0.35, recess: 0.4, wall: 0xe5dfd2, trim: 0xf3efe5, slab: [0.6, 1.5], balcony: 1.5, rail: 'solid', railH: 0.7, spandrel: 'wall', street: 'park', ground: 5, relief: { plants: 0.7 }, lit: 1, warm: 0.97, dirt: 0.4 }); // prettier-ignore
  k.style({ name: 'gh-low', from: 'mall-glass', bay: 3.4, floor: 4.6, ground: 5, street: 'lobby', wall: 0xd9d2c2, trim: 0xe9e3d6, warm: 0.95, lit: 1, crown: 0.8 }); // prettier-ignore
  k.tower(W, 0, 30, 'gh-green', { seed: 0.26, roof: { program: 'hotel', parapet: 1.1, surface: 'roof-screed', beacons: true } });
  k.tower(front, 0, 23.4, 'gh-green', {
    seed: 0.26,
    roof: { program: 'garden', parapet: 1.1, surface: 'roof-green', beacons: false },
  });
  k.tower(low, 0, 10, 'gh-low', { seed: 0.5, roof: { program: 'garden', parapet: 1, surface: 'pl-deck', beacons: false } });
  for (const [p, q, h] of [
    [front[1], front[2], 22.3],
    [front[2], front[3], 22.3],
    [front[3], front[4], 22.3],
    [low[1], low[2], 9],
    [W[0], W[1], 28.9],
  ]) {
    // prettier-ignore
    // one metre inside the wall
    const l = Math.hypot(q[0] - p[0], q[1] - p[1]),
      n = [(-(q[1] - p[1]) / l) * 1.1, ((q[0] - p[0]) / l) * 1.1];
    hedge(k, [p[0] + n[0], p[1] + n[1]], [q[0] + n[0], q[1] + n[1]], h, 1.7, 1.1);
  }
  // the long southern arm carries the solar field and the lift house
  k.solar([[1792.8, 297], [1799.8, 296], [1804.4, 328], [1797.4, 329]], 28.9, { a: 1.43 }); // prettier-ignore
  k.stairHut(1799.6, 334, 28.9, { a: 1.43 }).duct(
    [
      [1803.6, 300],
      [1807.6, 330],
    ],
    28.9,
    { w: 0.9, h: 0.7 },
  );
  // free-form pool in the elbow, terrace round it, lawn and tennis court to the south
  const blob = rounded([[1726, 348, 6], [1741, 337, 6], [1757, 334, 5], [1764, 341, 4], [1754, 349, 5], [1745, 357, 5], [1729, 360, 6]], 5); // prettier-ignore
  k.flat(k.U.inset(blob, -4.5), 0.25, 'paving', { tint: [1.12, 1.04, 0.9] });
  k.flat(blob, 0.3, 'pool', {});
  k.ring(k.U.inset(blob, -0.6), blob, 0.36, 'coping', { tint: [1.15, 1.1, 1] });
  k.glow(1743, 347, 14, 0x3cc6d6, 1.8, 0.4);
  for (let i = 0; i < 9; i++) k.part('lounger', 1722 + i * 3.6, 332.6 - i * 0.6 + (i % 2), 0.25, { a: 1.4, seed: (i * 0.37) % 1 }), i % 2 && k.part('parasol', 1723 + i * 3.6, 331 - i * 0.6, 0.25, { color: 0xf1ead9 }); // prettier-ignore
  const T = frame(1777, 254, -0.13);
  k.flat(
    T.poly(
      rounded(
        [
          [1, 1, 3],
          [31, 1, 5],
          [33, 32, 5],
          [3, 32, 5],
        ],
        4,
      ),
    ),
    0.2,
    'pl-lawn',
    {},
  );
  k.flat(
    T.poly([
      [6, 5],
      [17, 5],
      [17, 28.8],
      [6, 28.8],
    ]),
    0.27,
    'helipad',
    { a: T.a, tint: [0.75, 1.1, 0.9] },
  );
  k.solid((b) => {
    b.at(...T(11.5, 16.9), T.a, 0.28).ink(0xeeeeea, k.H.plain);
    for (const [x, z, l, w] of [[0, 11.88, 10.97, 0.08], [0, -11.88, 10.97, 0.08], [5.45, 0, 0.08, 23.8], [-5.45, 0, 0.08, 23.8], [4.1, 0, 0.08, 23.8], [-4.1, 0, 0.08, 23.8], [0, 6.4, 8.2, 0.08], [0, -6.4, 8.2, 0.08], [0, 0, 0.08, 12.8]]) b.box(x, 0, z, l, 0.02, w); // prettier-ignore
    b.ink(0x33383a, k.H.wire).box(0, 0, 0, 12.6, 1, 0.05);
  });
  k.sign({
    text: 'MÖVENPICK BDMS WELLNESS RESORT',
    wall: [W[5], W[6]],
    h: 27,
    w: 10.4,
    high: 0.8,
    style: 'letters',
    color: 0xffe4b4,
    out: 0.3,
  });
  yield;
}
// ---- the old teak house of Nai Lert and the glass pavilion on its lawn ----
function* oldHouse(k) {
  k.take(129);
  k.take(398);
  k.take(1175);
  villa(k);
  const a = -0.166,
    T = [0x4a3730];
  // low lamps along the paths and under the eaves
  for (const [x, y] of [
    [1752, 183],
    [1762, 180.6],
    [1773, 180],
    [1784, 183],
    [1795, 183],
    [1810, 179],
    [1818, 192],
    [1821, 210],
    [1791, 222],
    [1779, 219],
    [1755, 222],
    [1750, 205],
  ]) {
    // prettier-ignore
    k.lamp(x, y, 0.9, { color: 0xffc27a, size: 0.13, power: 1.5 });
    k.glow(x, y, 5, 0xffb968, 1.5, 0.12);
  }
  // its lawn, a pond by the pavilion, clipped hedges along the front
  k.flat(
    [
      [1743, 177],
      [1817, 164],
      [1826, 236],
      [1754, 249],
    ],
    0.2,
    'pl-lawn',
  );
  const pond = rounded(
    [
      [1772, 222, 3],
      [1776, 239, 4],
      [1768, 243, 3],
      [1759, 236, 5],
      [1763, 224, 4],
    ],
    5,
  );
  k.flat(pond, 0.27, 'pl-mirror', {});
  k.ring(k.U.inset(k.U.ccw(pond), -0.5), k.U.ccw(pond), 0.33, 'coping', { tint: [0.7, 0.7, 0.66] });
  hedge(k, [1750, 180.5], [1770, 177], 0, 1.1, 1);
  hedge(k, [1792, 180], [1812, 176], 0, 1.1, 1);
  for (const [x, y, h] of [
    [1748, 238, 11],
    [1756, 246, 9],
    [1815, 183, 10],
    [1819, 200, 12],
    [1822, 226, 9],
    [1781, 172, 8],
    [1746, 184, 9],
  ])
    k.tree(x, y, 0, h);
  k.glow(1784, 192, 8, 0xffc27a, 1.5).glow(1762, 182, 9, 0xffc27a, 1.4);
  // glass pavilion with a steep gable
  k.style({ name: 'th-glass', from: 'mall-glass', bay: 2, floor: 4.6, ground: 0, crown: 0.2, street: 'none', wall: 0x3b4a44, trim: 0x2f3b37, glass: 0x5b6d68, shine: 0.14, night: 'all', room: 'lobby', warm: 1, lit: 1.15 }); // prettier-ignore
  const G = frame(1790, 229, a);
  k.tower(
    G.poly([
      [-12.5, -6.4],
      [12.5, -6.4],
      [12.5, 6.4],
      [-12.5, 6.4],
    ]),
    0.3,
    5,
    'th-glass',
    { roof: false, relief: false },
  );
  k.solid((b) => {
    b.at(...G(0, 0), a, 5).ink(0x4d5c58, k.H.mirror);
    const V = (x, y, z) => b.P(x, y, z);
    b.quad(V(-13, 0, 6.8), V(13, 0, 6.8), V(13, 5.6, 0), V(-13, 5.6, 0));
    b.quad(V(13, 0, -6.8), V(-13, 0, -6.8), V(-13, 5.6, 0), V(13, 5.6, 0));
    b.ink(0x37433f, k.H.steel);
    b.tri(V(12.6, 0, 6.5), V(12.6, 0, -6.5), V(12.6, 5.4, 0));
    b.tri(V(-12.6, 0, -6.5), V(-12.6, 0, 6.5), V(-12.6, 5.4, 0));
    for (let i = 0; i <= 13; i++)
      for (const s of [-1, 1]) b.rod([-13 + i * 2, 0.05, s * 6.85], [-13 + i * 2, 5.68, 0], 0.06, 0.06, 4);
    b.rod([-13.2, 5.7, 0], [13.2, 5.7, 0], 0.12, 0.12, 5);
  });
  k.glow(...G(0, -9), 9, 0xffd49a, 1.7);
  const B = frame(1812, 214, a);
  hip(k, B, 7, 6, 3.4, 2.2, 'th-teak', T, 0.8);
  // strings of lamps over the lawn between house and pavilion
  for (const [p, q] of [[G(-11, -7), G(-20, -22)], [G(11, -7), G(4, -18)], [G(0, -7), G(-8, -20)]]) k.bulbs([...p, 4.8], [...q, 5], { n: 12, sag: 0.9 }); // prettier-ignore
  yield;
}
