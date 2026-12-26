// Around the crossing of Soi Chidlom and Ploenchit Road: the department store, the electricity authority, the stepped office.
import * as U from '../util.js';
import { H } from '../solid.js';
import store from './store.js';
import { frame, pt, plain, onWall, len, band, bar, pitched, hedge, glowLine, row } from './tools.js';
const { cos, sin, PI } = Math;
const none = (o) => ({ program: 'none', beacons: false, ...o });

export default function* (k) {
  store(k);
  yield;
  authority(k);
  yield;
  ziggurat(k);
  storeOffice(k);
  yield;
  odds(k);
}

// ---- the electricity authority: a white slab with sunshades between blades, its older offices next door, the substation ----
function authority(k) {
  {
    const b = k.take(100),
      f = frame(1358.7, 26.3, -0.17);
    k.style({ name: 'ch-mea', from: 'office-sun', bay: 4.2, floor: 3.9, corner: 0, crown: 1.6, side: 0.12, sill: 0.9, head: 0.4, wall: 0xe4e4df, trim: 0xd9dbd7, glass: 0x24343c, louvres: [3, 0.14, 0.95], fins: [2, 0.55, 1.15], slab: [0.3, 1], street: 'none', night: 'office', lit: 1, warm: 0.12, dirt: 0.5 }); // prettier-ignore
    k.style({ name: 'ch-mea-fine', from: 'ch-mea', bay: 2.8, louvres: [5, 0.08, 0.55], fins: [6, 0.4, 0.7], slab: [0.25, 0.6] });
    k.style({
      name: 'ch-mea-foot',
      from: 'office-dark',
      bay: 2.1,
      floor: 3.9,
      glass: 0x142028,
      wall: 0x2c3438,
      trim: 0x6a7276,
      street: 'lobby',
      ground: 5.6,
      lit: 1.1,
      warm: 0.2,
    });
    const P = b.foot,
      I = U.inset(P, 1.8);
    k.tower(P, 0, 11, 'ch-mea-foot', { seed: 0.2, roof: none({ surface: 'ch-roof-grey', parapet: 1 }) });
    k.tower(I, 10, 32, 'ch-mea-foot', { seed: 0.21, roof: false });
    const styles = {};
    P.forEach(
      (p, i) =>
        (styles[i] =
          Math.abs(sin(Math.atan2(P[(i + 1) % P.length][1] - p[1], P[(i + 1) % P.length][0] - p[0]))) > 0.7
            ? 'ch-mea'
            : 'ch-mea-fine'),
    );
    k.tower(P, 31, 80, 'ch-mea', {
      seed: 0.2,
      styles,
      roof: none({ surface: 'ch-roof-grey', parapet: 1.5, edgeTint: [1.6, 1.6, 1.55] }),
    });
    k.solid((q) => {
      band(plain(q, 0xf0f0ec, H.white), P, 30.6, 1.2, 0.35, 1.9);
      band(q, P, 79.4, 1, 0.45, 0.5);
      // underside of the slab above the open storeys
      q.ink(0xd8d8d2, H.plain);
      const F4 = f.box(0.1, 0.1, 45, 42.2);
      q.quad(pt(q, F4[3], 30.62), pt(q, F4[2], 30.62), pt(q, F4[1], 30.62), pt(q, F4[0], 30.62));
      // slot beside the south-west corner, plain blade next to it
      onWall(q, f(0, 42.3), f(0, 0)).ink(0x161c20, H.mirror);
      bar(q, 34.6, 32, 2.2, 47, 0.1, 1.25);
      q.ink(0xeeeeea, H.white);
      bar(q, 36.8, 11, 1.4, 69, 0, 1.5);
      bar(q, 33.2, 32, 1.4, 48, 0, 1.5);
      q.ink(0xc5e3ff, H.neon).box(35.7, 32, 1.32, 0.18, 47, 0.1);
      // columns through the open storeys
      q.ink(0xe2e2dd, H.white);
      for (const p of U.inset(P, 0.7)) q.at(p[0], p[1], f.a, 11).box(0, 0, 0, 1.1, 20, 1.1);
    });
    k.helipad(...f(18, 26), 78.5, 8.5, { H: 3 });
    k.plantRoom(...f(36, 27), 78.5, { L: 11, W: 16, H: 4, a: f.a, style: 'plant-metal' });
    k.liftOverrun(...f(37, 9), 78.5, { a: f.a })
      .mast(...f(39, 10), 82, 16)
      .dish(...f(6, 6), 78.5, 1.7)
      .dish(...f(10, 5), 78.5, 1.2);
    for (let i = 0; i < 4; i++) k.coolingCell(...f(22 + i * 3.6, 6), 78.5, 3, { a: f.a });
    k.duct([f(5, 12), f(5, 36), f(30, 38)], 78.5, { w: 1 });
    P.forEach((p, i) => i % 2 || k.beacon(...p, 80.4));
    k.sign({
      text: 'การไฟฟ้านครหลวง',
      wall: [f(0, 0), f(45, 0)],
      t: 0.5,
      h: 74,
      w: 26,
      high: 3.2,
      style: 'letters',
      color: 0xff9a3c,
      out: 0.75,
      depth: 0.3,
      bright: 1.2,
    });
  }
  {
    const b = k.take(49),
      f = frame(1354.5, 78, -0.186);
    k.style({
      name: 'ch-old',
      from: 'office-fins',
      bay: 1.9,
      floor: 3.9,
      wall: 0xdad8cf,
      trim: 0xe9e7df,
      fins: [1, 0.3, 0.8],
      slab: [0.3, 0.1],
      glass: 0x2a3b40,
      street: 'lobby',
      ground: 4.6,
      lit: 0.7,
      warm: 0.2,
      dirt: 0.8,
    });
    k.tower(b.foot, 0, 25, 'ch-old', {
      seed: 0.44,
      roof: none({ surface: 'ch-roof', parapet: 1.3, edgeTint: [1.4, 1.4, 1.35] }),
    });
    for (let i = 0; i < 4; i++) {
      // three fans to a casing
      const u = 20 + i * 11.5;
      k.plantRoom(...f(u, 34), 23.7, { L: 8, W: 7, H: 1.6, a: f.a, style: 'ch-grille' });
      for (const [p, q] of [[-2, -1.6], [2, -1.6], [0, 1.7]]) k.coolingTower(...f(u + p, 34 + q), 25.2, 1.55, { h: 2 }); // prettier-ignore
    }
    pitched(k, f, 22, 9, 56, 25, 24.4, { rise: 3, color: 0xa9aeab, hip: 8, mat: H.steel, over: 0.4 });
    k.tower(f.box(22.5, 9.5, 55.5, 24.5), 23.6, 24.4, 'coping', { roof: false, blank: true });
    k.stairHut(...f(8, 30), 23.7, { a: f.a })
      .tank(...f(8, 22), 23.7, 1.4, 3)
      .tank(...f(8, 18), 23.7, 1.4, 3);
    k.mast(...f(64, 8), 23.7, 20);
    k.pipes([f(12, 29), f(62, 29)], 23.7, { w: 1.4 });
  }
  {
    const b = k.take(160),
      f = frame(1380.3, -34.2, -0.165);
    // a rendered box with hardly a window: tall doors for the transformers, banks of louvres, three panes high on the west end
    k.style({ name: 'ch-sub', from: 'ch-gable-white', wall: 0xcbc8be, joint: [5.95, 5.3], gap: 0.05, dirt: 0.75 });
    k.tower(b.foot, 0, 16, 'ch-sub', {
      seed: 0.7,
      roof: none({ surface: 'ch-roof-grey', parapet: 1.1, edgeTint: [1.3, 1.3, 1.26] }),
    });
    k.plantRoom(...f(27, 21), 14.8, { L: 7, W: 5, H: 2.9, a: f.a });
    for (let i = 0; i < 4; i++) k.part('mushroom', ...f(6 + i * 4, 22), 14.8, { s: 1.5 });
    k.solid((q) => {
      const wall = (p, r, n, doors) => {
        const L = len(p, r),
          w = L / n;
        onWall(q, p, r);
        for (let i = 0; i <= n; i++) {
          q.ink(0xb3b0a6, H.concrete);
          bar(q, i * w - (i ? (i < n ? 0.35 : 0.7) : 0), 0, 0.7, 16.2, 0, 0.45);
          if (i === n) break;
          q.ink(0x565d5f, H.grille);
          bar(q, i * w + 1.1, 9.6, w - 1.9, 3.4, 0, 0.12);
          if (doors) bar(q, i * w + 1.1, 0, w - 1.9, 5.8, 0, 0.12);
        }
        q.ink(0xb3b0a6, H.concrete);
        bar(q, 0, 7.2, L, 0.5, 0, 0.6);
      };
      wall(b.foot[2], b.foot[3], 6, true);
      wall(b.foot[3], b.foot[4], 5, false);
      onWall(q, b.foot[1], b.foot[2]).ink(0x12181b, H.mirror);
      for (const u of [5, 9.4, 13.8]) bar(q, u, 11.4, 2.6, 2.2, 0, 0.08);
      q.ink(0xb3b0a6, H.concrete);
      bar(q, 0, 7.2, 28, 0.5, 0, 0.6);
    });
    k.screen({ wall: [f(0, 0), f(35.7, 0)], t: 0.5, h: 6.4, w: 17, high: 8.6, power: 0.8 });
  }
}

// ---- the stepped office: four white terraces, ribbons of dark glass between ----
function ziggurat(k) {
  const b = k.take(97);
  k.take(736);
  k.style({ name: 'ch-zig', from: 'office-bands', bay: 2.2, floor: 4.1, corner: 0, crown: 0, side: 0.04, sill: 0.85, head: 0.1, wall: 0x8d8c86, trim: 0x2b3033, glass: 0x0b1115, shine: 0.16, slab: [0.24, 0.12], street: 'none', dirt: 0.6, lit: 1.05, warm: 0.3 }); // prettier-ignore
  k.style({ name: 'ch-zig-foot', from: 'ch-zig', street: 'lobby', ground: 5.5, floor: 4 });
  const T = [[0, 0, 13], [3.1, 13, 34], [6.3, 34, 49], [9, 49, 63], [11.2, 63, 74]]; // prettier-ignore
  T.forEach(([d, y0, y1], i) => {
    const P = d ? U.inset(b.foot, d) : b.foot,
      last = i === T.length - 1;
    k.tower(P, y0 ? y0 - 1 : 0, y1, i ? 'ch-zig' : 'ch-zig-foot', {
      seed: 0.17,
      roof: last
        ? { program: 'office', surface: 'ch-roof-grey', parapet: 1.2, seed: 0.71 }
        : none({ surface: 'ch-roof-grey', parapet: 1 }),
    });
    k.solid((q) => band(plain(q, 0xe9e7de, H.white), P, y1 - 0.3, 1.1, 0.7, 1.1));
    if (!last) {
      const I = U.inset(P, 1.8);
      I.forEach((p, j) => hedge(k, p, I[(j + 1) % I.length], y1 - 0.4, { step: 2.4, s: 1.2 }));
    }
    glowLine(k, P, y1 - 0.5, 0x8f7046, { t: 0.2, out: 0.72 });
  });
}

// ---- the store's offices on Soi Somkid: white ribs with one dark cleft, a half-round annexe ----
function storeOffice(k) {
  const b = k.take(26);
  k.take(96);
  const R = [[1560.3, 21.1], [1585, 16.5], [1593.9, 65], [1568.1, 69.1]], // prettier-ignore
    f = frame(...R[0], -0.184);
  k.style({
    name: 'ch-rib',
    from: 'office-bands',
    bay: 1.6,
    floor: 3.7,
    corner: 0.5,
    crown: 2.4,
    side: 0.02,
    sill: 1.35,
    head: 0.15,
    wall: 0xdedcd4,
    trim: 0xf0eee7,
    glass: 0x1b272d,
    slab: [1.1, 0.4],
    street: 'none',
    dirt: 0.45,
    lit: 1,
    warm: 0.25,
    glow: [0xdcebff, 0.9],
  });
  k.style({
    name: 'ch-rib-foot',
    from: 'mall-panels',
    wall: 0xc3c0b7,
    bay: 3.2,
    floor: 4,
    sill: 1.6,
    head: 0.6,
    p: 0.3,
    street: 'lobby',
    ground: 5,
    night: 'office',
    room: 'office',
    lit: 0.8,
  });
  k.tower(k.b(26).foot, 0, 12, 'ch-rib-foot', { seed: 0.52, roof: { program: 'mall', surface: 'ch-roof-grey', parapet: 1.1, beacons: false, keep: [[...f(12, 12), 20], [...f(12, 36), 20], [...f(14, 52), 20]], seed: 0.4 } }); // prettier-ignore
  k.tower(R, 11, 74, 'ch-rib', {
    seed: 0.4,
    roof: { program: 'office', surface: 'roof-dark', parapet: 1.8, edgeTint: [1.5, 1.5, 1.45], seed: 0.12 },
  });
  k.solid((q) => {
    for (const [p, r, at] of [
      [R[3], R[0], 0.42],
      [R[1], R[2], 0.58],
    ]) {
      // prettier-ignore
      onWall(q, p, r).ink(0x10171b, H.mirror);
      const L = len(p, r);
      bar(q, L * at - 1.6, 12, 3.2, 60.5, 0, 0.55);
      q.ink(0xf0eee7, H.white);
      bar(q, L * at - 2.1, 12, 0.5, 61.5, 0, 0.8);
      bar(q, L * at + 1.6, 12, 0.5, 61.5, 0, 0.8);
      q.ink(0xe2efff, H.neon).box(L * at, 13, 0.6, 0.14, 59, 0.1);
    }
    band(plain(q, 0xf0eee7, H.white), R, 73.2, 1.1, 0.5, 0.6);
  });
  const c = [1579, 71.5],
    half = [];
  for (let i = 0; i <= 18; i++) {
    const t = f.a - 0.1 + (i / 18) * (PI + 0.2);
    half.push([c[0] + cos(t) * 17, c[1] + sin(t) * 17]);
  }
  k.style({ name: 'ch-rib-drum', from: 'ch-rib', bay: 2.2, street: 'none', slab: [1.2, 0.7], lit: 0.8 });
  k.tower(half, 11, 21, 'ch-rib-drum', { seed: 0.2, roof: none({ surface: 'ch-roof', parapet: 1 }) });
  k.plantRoom(c[0] - 3, c[1] + 6, 20, { L: 12, W: 5, H: 2.6, a: f.a });
  k.sign({
    text: 'CENTRAL CHIDLOM TOWER',
    wall: [R[0], R[1]],
    h: 69,
    w: 19,
    high: 1.5,
    style: 'letters',
    color: 0xffffff,
    out: 0.6,
  });
}

// ---- smaller things on this side ----
function odds(k) {
  // white tent-like pavilion in a garden, folded like paper
  {
    const b = k.take(109),
      f = frame(1546, -45, -0.17);
    k.flat(b.foot, 0.12, 'ch-lawn', { tint: [0.8, 0.8, 0.8] });
    const G = [[4, 4], [15, 1], [30, 3], [39, 9], [37, 19], [25, 25], [11, 23], [3, 14]], // prettier-ignore
      E = [5.2, 3.6, 5.6, 3.8, 5.4, 3.7, 5.5, 3.6],
      C = [[13, 10, 7.4], [24, 13, 8.2], [31, 13.5, 6.8]]; // prettier-ignore
    k.style({
      name: 'ch-pav',
      from: 'mall-glass',
      bay: 1.6,
      floor: 5,
      glass: 0x5a6a6a,
      trim: 0xf4f1e8,
      lit: 1.7,
      warm: 0.85,
      street: 'none',
      night: 'shop',
      room: 'shop',
      dirt: 0,
    });
    k.wall(U.inset(G.map((p) => f(...p)), 1.6), 0.1, 4.2, 'ch-pav', { closed: true, seed: 0.5 }); // prettier-ignore
    k.solid((q) => {
      plain(q, 0xf6f4ee, H.white);
      const e = G.map((p, i) => pt(q, f(...p), E[i])),
        c = C.map((p) => pt(q, f(p[0], p[1]), p[2])),
        near = [0, 0, 1, 2, 2, 1, 0, 0];
      for (let i = 0; i < 8; i++) {
        const j = (i + 1) % 8;
        q.tri(e[i], e[j], c[near[i]]);
        q.tri(e[j], e[i], c[near[i]].clone().setY(c[near[i]].y - 0.4));
        if (near[i] !== near[j]) q.tri(e[j], c[near[j]], c[near[i]]);
      }
    });
    row(f, 6, 0, 2, 42, 0, (x, y, i) => (i % 2 ? k.palm(x, y, 0.1, 9 + i) : k.tree(x, y, 0.1, 7 + i * 0.6)));
    hedge(k, f(-2, 3), f(6, 27), 0.1, { step: 1.6, s: 1.6, tall: 6 });
    hedge(k, f(6, 28), f(34, 28), 0.1, { step: 1.7, s: 1.8, tall: 7 });
    hedge(k, f(42, 4), f(39, 26), 0.1, { step: 1.7, s: 1.6, tall: 6 });
    for (let i = 0; i < 8; i++) k.lamp(...f(5 + i * 4.4, 1.5 + (i % 2)), 0.8, { color: 0xffdca8, size: 0.14 });
    k.glow(...f(20, 13), 24, 0xffd9a0, 1.3);
  }
  // sheds behind the glass street front of Chit Lom station: solar roof
  {
    const b = k.take(285),
      f = frame(1282, -71.2, -0.157);
    k.style({
      name: 'ch-court',
      from: 'mall-glass',
      wall: 0x3b3f40,
      glass: 0x26343a,
      floor: 5,
      bay: 2.4,
      trim: 0x8f8a7c,
      street: 'shop',
      ground: 4.6,
      lit: 1.2,
    });
    k.tower(b.foot, 0, 12, 'ch-court', { seed: 0.33, roof: none({ surface: 'ch-roof', parapet: 0.8 }) });
    k.solar(f.box(2.5, 2, 33, 16.5), 11.3, { a: f.a });
  }
  // the low flats beside the rounded towers
  k.style({ name: 'ch-flats', from: 'block-balcony', wall: 0xcfc6b4, floor: 3.2, lit: 0.9 });
  k.take(288);
  k.take(690);
  k.tower(k.b(288).foot, 0, 19, 'ch-flats', { seed: 0.62, roof: { program: 'condo', surface: 'ch-roof-grey', seed: 0.15 } });
  k.tower(k.b(690).foot, 0, 17, 'ch-flats', { seed: 0.3, roof: { program: 'small', surface: 'ch-roof', seed: 0.6 } });
  // the station belongs to the railway, which builds it
  k.take(42);
}
