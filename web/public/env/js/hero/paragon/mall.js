// The big mall: glass drum on the forecourt, cream stone front with its screen, tall window bays towards the park, terraces stepping up
// round the north-west corner, and five white hall roofs. Every height below comes from the lean of the two slanted photographs.
import { band, curve, each, face, hallRoof, lerp, mix, pot, shift, skirt, slab, table, dist } from './common.js';
import { drum } from './gem.js';
import { southFront } from './front.js';
import { plaza } from './plaza.js';
import { people } from './life.js';
import { styles } from './mall-styles.js';
const { cos, sin, PI } = Math;
const TOP = 55; // the main cornice
const WHITE = 0xe6e3da;

// ---- outline of the ground, split at its corners ----
const WN = [382.7, 321.32],
  WS = [364.43, 217.79],
  WD = [362.35, 206.42],
  SW = [395.86, 163.72],
  SM = [471.9, 140.26],
  SE = [519.57, 125.55],
  E1 = [535.99, 184.94],
  E2 = [539.74, 207.45],
  E3 = [549.21, 264.36],
  E4 = [558.24, 318.68],
  NE = [[562.82, 346.23], [562.6, 352], [559.9, 357.6], [556, 361.6], [550.3, 365.25]], // prettier-ignore
  NM = [482, 375.8],
  NW = [428.47, 384.13],
  BEND = curve([WN, [385.43, 332.56], [389.65, 341.87], [398.19, 349.79], [408.33, 358.1], [420.9, 367.65], [425.87, 375.54], NW], 4); // prettier-ignore
// the bend moved inwards; its ends slide along the two straight walls. Runs from the west wall to the north wall.
const bend = (d) => {
  const n = BEND.length - 1;
  return BEND.map((p, i) => {
    const a = BEND[Math.max(0, i - 1)],
      b = BEND[Math.min(n, i + 1)],
      l = dist(a, b),
      m = [(b[1] - a[1]) / l, -(b[0] - a[0]) / l],
      e = i / n,
      w = Math.max(0, 1 - e * 5),
      z = Math.max(0, e * 5 - 4),
      x = mix(mix(m[0], 0.985, w), 0.988, z),
      y = mix(mix(m[1], -0.17, w), -0.153, z),
      q = Math.hypot(x, y);
    return [p[0] + (x / q) * d, p[1] + (y / q) * d];
  });
};

export function* mall(k) {
  k.take(1);
  styles(k);
  yield;
  yield* body(k);
  yield;
  roofs(k);
  yield;
  roofGarden(k);
  yield;
  plantDecks(k);
  yield;
  roofLights(k);
  terraces(k);
  yield;
  drum(k);
  yield;
  yield* southFront(k, { SW, SM, SE, R: [510.36, 128.39], TOP });
  yield;
  yield* plaza(k);
}

// ---- walls of the main block ----
function* body(k) {
  // west: arcade, tall bays, a plain band, the dark band and the cornice
  const W = face(WN, WS),
    bays = 11,
    w = W.L / bays;
  k.wall([WN, WS], 0, 7, 'pg-arcade', { seed: 0.4, street: true });
  k.wall([WN, WS], 7, 29.6, 'pg-bays', { seed: 0.4, up: true });
  k.wall([WN, WS], 29.6, 38.4, 'pg-stone', { blank: true });
  k.wall([WN, WS], 38.4, 52.8, 'pg-upper', { seed: 0.4 });
  k.wall([WN, WS], 52.8, TOP, 'pg-stone', { blank: true });
  k.solid((b) => {
    b.ink(WHITE, k.H.white);
    for (let i = 0; i <= bays; i++) slab(b, W, Math.max(0, i * w - 0.8), Math.min(W.L, i * w + 0.8), 0, 30.4, 1.05);
    band(b, [WN, WS], 7, 7.9, 1.3);
    band(b, [WN, WS], 29.8, 30.6, 1.35);
    band(b, [WN, WS], 38.1, 38.9, 0.6);
    band(b, [WN, WS], 52.6, 53.3, 0.9);
    band(b, [WN, WS], 54.5, 55.2, 1.2);
    // a slim lamp in every pier
    b.ink(0xffd9a0, k.H.neon);
    for (let i = 1; i < bays; i++) slab(b, W, i * w - 0.09, i * w + 0.09, 9.5, 28.5, 1.09, -1.03);
  });
  k.wash(WN, WS, 30.6, 8, { step: w, out: 0.2, power: 2.2 });
  k.wash(WN, WS, 8, 21, { step: w, out: 1.12, power: 1.7 });
  for (let i = 0; i < bays; i++) {
    const [x, y] = W.at((i + 0.5) * w, 1.2);
    k.glow(x, y, 6.5, 0xffd8a0, 0.9);
  }
  yield;
  // white shoulder between the bays and the drum, with a few windows high up
  const sh = curve([WS, WD, [363.6, 204.2], [367.4, 201.4]], 3);
  k.style({ name: 'pg-shoulder', from: 'pg-stone', wall: 0xe2ddd0, joint: [3, 1.5] });
  k.wall(sh, 0, TOP, 'pg-shoulder', { blank: true, seed: 0.2 });
  k.solid((b) => {
    const f = face(WS, WD);
    band(b.ink(WHITE, k.H.white), sh, 54.5, 55.2, 0.7);
    for (let i = 0; i < 3; i++) {
      const u = 1.4 + i * 3.4;
      b.ink(0x2a3a42, k.H.mirror);
      slab(b, f, u, u + 2.3, 18, 40, 0.12);
      b.ink(WHITE, k.H.white);
      for (let q = 0; q <= 5; q++) slab(b, f, u - 0.1, u + 2.4, 18 + q * 4.4 - 0.12, 18 + q * 4.4 + 0.12, 0.3);
    }
  });
  k.wash(WS, WD, 0.4, 46, { step: 4, out: 0.4, power: 2, color: 0xe6d8ff });
  // porte-cochere on the park side
  const C = [[349.5, 226.5], [351, 220.6], [355.2, 217.6], [366, 219.4], [368.2, 230.6], [357.6, 232]]; // prettier-ignore
  k.tower(C, 9.6, 10.8, 'coping', { blank: true, up: true, relief: false, roof: { program: 'none', parapet: 0.3, surface: 'roof-dark', beacons: false } }); // prettier-ignore
  k.solid((b) => {
    b.ink(0xe9e6dc, k.H.white);
    for (const [x, y] of [[352, 225.2], [353, 220.6], [358.8, 230]]) b.at(x, y, 0, 0).loft([[0.42, 0], [0.42, 9.6]], 12); // prettier-ignore
  });
  for (const [x, y] of [[354, 223], [359, 222], [359, 228], [364, 225]]) k.lamp(x, y, 9.4, { color: 0xffe0b0, size: 0.35, power: 3 }); // prettier-ignore
  k.glow(357, 225, 12, 0xffd9a4, 1.7);
  yield;
  // east: car park ramps below, stone above, towards the temple
  const E = [SE, E1, E2, E3, E4, NE[0]];
  k.wall(E, 0, 25.2, 'pg-ramps', { seed: 0.7 });
  k.wall(E, 25.2, TOP, 'pg-stone', { blank: true, seed: 0.7 });
  k.solid((b) => {
    band(b.ink(WHITE, k.H.white), E, 25, 25.8, 0.5);
    band(b, E, 54.4, 55.2, 0.6);
    band(b, E, 43.6, 44.2, 0.4);
    // louvred openings of the plant floor between the pilasters
    each(E, 17.2, (x, y, a) => {
      b.at(x + sin(a) * 0.2 + cos(a) * 8.6, y - cos(a) * 0.2 + sin(a) * 8.6, a, 46).ink(0x7f817c, k.H.grille).box(0, 0, 0, 11, 5.4, 0.3);
    }, { to: 0.9 }); // prettier-ignore
    b.ink(0xc7bca6, k.H.stone);
    each(E, 17.2, (x, y, a) => b.at(x + sin(a) * 0.3, y - cos(a) * 0.3, a, 0).box(0, 0, 0, 1.4, 54.4, 0.9));
  });
  // north: the corner of the tall block is one curved sheet of louvres
  k.wall([...NE, [548, 365.6]], 0, 25.2, 'pg-ramps', { seed: 0.7 });
  k.wall([...NE, [548, 365.6]], 25.2, 69, 'crown-screen', { seed: 0.71 });
  k.wall([[548, 365.6], NM], 0, 71.4, 'pg-north', { seed: 0.3, tint: [0.86, 0.87, 0.88], up: true });
  k.wall([NM, [NM[0] - 1.4, NM[1] - 4.6]], 0, 71.4, 'pg-north', { blank: true });
  k.wall(
    [
      [NM[0] - 1.4, NM[1] - 4.6],
      [472, 372.8],
    ],
    0,
    56,
    'blank-metal',
    { tint: [0.35, 0.36, 0.38] },
  ); // the slot between the two halves
  k.wall(
    [
      [472, 372.8],
      [472.9, 377.3],
    ],
    0,
    60,
    'pg-north',
    { blank: true },
  );
  k.wall([[472.9, 377.3], bend(17)[BEND.length - 1]], 0, 51, 'pg-north', { seed: 0.36, up: true });
  k.solid((b) => {
    // line of small vents and a long slot high on the tall half
    const f = face([548, 365.6], NM);
    b.ink(0x15181a, k.H.mirror);
    for (let i = 0; i < 16; i++) slab(b, f, 7 + i * 2.4, 8.3 + i * 2.4, 57, 58.2, 0.06);
    slab(b, f, 14, 46, 36, 38, 0.06);
    band(b.ink(0xd2d0c8, k.H.white), [...NE, [548, 365.6], NM], 70.6, 71.6, 0.35);
  });
}

// ---- everything seen from above ----
function roofs(k) {
  const garden = bend(17),
    drumCut = [[392.7, 186], [391, 178.5], [387.6, 174.6]]; // prettier-ignore
  // the general deck behind the cornice; halls and terraces stand on it
  const deck = [WS, WD, [367.4, 201.4], [377, 203.8], [388, 199], ...drumCut, SW, SM, [510.36, 128.39], SE, E1, E2, E3, E4, ...NE, NM, garden[BEND.length - 1], ...[...garden].reverse().slice(1), WN]; // prettier-ignore
  k.flat(deck, 54.1, 'pg-deck', { seed: 0.12, tint: [0.92, 0.92, 0.9] });
  k.solid((b) => {
    // inside of the parapets
    b.ink(0xb9b5aa, k.H.concrete);
    for (const L of [[WN, WS, WD], [SW, SM], [SE, E1, E2, E3, E4, NE[0]]]) {
      const I = shift(L, -0.55),
        t = [[-9e3, 0], [-9e3, 0], [-9e3, 0], [-9e3, 0]];
      b.at(0, 0, 0, 0);
      for (let i = 1; i < I.length; i++) {
        const v = (p, y) => b.P(p[0], y, -p[1]);
        b.quad(v(I[i], 54.1), v(I[i - 1], 54.1), v(I[i - 1], TOP), v(I[i], TOP));
        b.quad(v(L[i - 1], TOP), v(L[i], TOP), v(I[i], TOP), v(I[i - 1], TOP), null, t);
      }
    }
  }); // prettier-ignore

  // glass roof over the gallery along the west front, falling towards the parapet
  const g0 = [381.2, 312],
    g1 = [364.9, 219.6],
    n = 6,
    out = 0.171;
  k.solid((b) => {
    b.at(0, 0, 0, 0);
    const P = (t, d, h) => {
      const p = lerp(g0, g1, t);
      return b.P(p[0] + 0.985 * d, h, -(p[1] - out * d));
    };
    for (let i = 0; i < n; i++) {
      const t0 = i / n + 0.002,
        t1 = (i + 1) / n - 0.002;
      b.ink(0x6f8f99, k.H.glass).quad(P(t0, 1, 54.9), P(t1, 1, 54.9), P(t1, 9.4, 58.6), P(t0, 9.4, 58.6));
      b.ink(0xe8e8e2, k.H.white);
      for (let j = 0; j <= 8; j++) {
        const t = mix(t0, t1, j / 8),
          a = P(t, 1, 55),
          c = P(t, 9.4, 58.7);
        b.rod([a.x, a.y, a.z], [c.x, c.y, c.z], j % 8 ? 0.06 : 0.16, j % 8 ? 0.06 : 0.16, 4);
      }
      for (let j = 0; j <= 5; j++) {
        const d = 1 + (8.4 * j) / 5,
          a = P(t0, d, 54.95 + (3.7 * j) / 5),
          c = P(t1, d, 54.95 + (3.7 * j) / 5);
        b.rod([a.x, a.y, a.z], [c.x, c.y, c.z], j % 5 ? 0.045 : 0.14, j % 5 ? 0.045 : 0.14, 4);
      }
    }
    b.ink(0xe4e1d7, k.H.white);
    b.quad(P(1, 9.4, 54), P(0, 9.4, 54), P(0, 9.4, 58.9), P(1, 9.4, 58.9));
    b.quad(P(0, 9.4, 58.9), P(1, 9.4, 58.9), P(1, 11, 58.9), P(0, 11, 58.9));
    b.quad(P(0, 11, 54), P(1, 11, 54), P(1, 11, 58.9), P(0, 11, 58.9));
  });
  for (let i = 0; i < 10; i++) {
    const p = lerp(g0, g1, (i + 0.5) / 10);
    k.glow(p[0] + 4.6, p[1] - 0.8, 7, 0xffdca8, 0.75, 57.4);
  }

  // two halls side by side, each a single slope, one step between them
  const H1 = [[413.4, 230.6], [476.4, 220.9], [491.6, 309.6], [429.3, 320.9]], // prettier-ignore
    H2 = [[476.9, 208.5], [531.8, 200.6], [545.8, 291], [492.2, 300.3]]; // prettier-ignore
  skirt(k, H1, 54, [57, 63, 63, 57], 0xc8c5ba);
  hallRoof(k, H1, [57, 63, 63, 57], { style: 'pg-sheet', a: 1.4 });
  skirt(k, H2, 54, [68, 63, 63, 68], 0xbdbbb2);
  hallRoof(k, H2, [68, 63, 63, 68], { style: 'pg-sheet', a: 1.4 });
  // hall over the department store, with a ridge and a gutter
  const F = [[413.3, 163], [474.6, 144.6], [488.2, 189.3], [423.5, 206.8]], // prettier-ignore
    G = [[474.6, 144.6], [516.2, 131.8], [525.2, 179.4], [488.2, 189.3]]; // prettier-ignore
  skirt(k, F, 54, [62, 68, 68, 62], 0xb9b7ae);
  skirt(k, G, 54, [68, 61, 61, 68], 0xb9b7ae);
  hallRoof(k, F, [62, 68, 68, 62], { style: 'pg-sheet', a: 1.29, open: [1] });
  hallRoof(k, G, [68, 61, 61, 68], { style: 'pg-sheet', a: 1.29, open: [3] });
  k.solid((b) => {
    b.at(0, 0, 0, 0).ink(0x9b9a92, k.H.metal);
    const v = (p, h) => b.P(p[0], h, -p[1]);
    b.quad(v([434, 156.8], 64.12), v([437.6, 155.7], 64.47), v([449.7, 199.7], 64.47), v([446, 200.7], 64.1)); // gutter between two sheets
  });
  // tall block in the north-east: two sheets that meet in a low ridge
  const A = [[484, 372.6], [477.4, 330.2], [506, 326.8], [512.5, 367.8]], // prettier-ignore
    B = [[512.5, 367.8], [506, 326.8], [538.4, 322], [544.4, 360.4]]; // prettier-ignore
  skirt(k, A, 54, [72, 73.4, 76, 75], 0xcfcdc4);
  skirt(k, B, 54, [75, 76, 72.6, 72.4], 0xcfcdc4);
  hallRoof(k, A, [72, 73.4, 76, 75], { style: 'pg-sheet', a: 1.42, open: [2] });
  hallRoof(k, B, [75, 76, 72.6, 72.4], { style: 'pg-sheet', a: 1.42, open: [0] });
  k.flat([[538.4, 322], [558.6, 320], ...NE, [548, 365.6], NM, [484, 372.6], [512.5, 367.8], [544.4, 360.4]], 68.6, 'pg-deck', { tint: [0.8, 0.8, 0.8] }); // prettier-ignore
  skirt(k, [[538.4, 322], [558.6, 320], [562.8, 346], [544.4, 352]], 54, [68.6, 68.6, 68.6, 68.6], 0xaaa9a2); // prettier-ignore
  for (let i = 0; i < 6; i++) k.coolingCell(548 + i * 2.1, 336 - i * 0.3, 68.6, 1.9, { a: -0.15, h: 2.6 });
  for (let i = 0; i < 3; i++) k.chiller(551 + (i % 2) * 5, 325 + i * 3.4, 68.6, { a: -0.15, L: 6 });
  k.duct([[545, 344], [560, 342]], 68.6, { w: 1.3 }); // prettier-ignore
  // white curved roof over the cinemas
  const up = 59.6,
    C = [[472.8, 377.2], [447.4, 381.1], [446.2, 373.1], [442, 363.8], [435.8, 355], [425.6, 344.2], [431.6, 335], [431, 321.4], [461.6, 315.3], [464, 331], [472, 332.5], [474.6, 356.8], [469.4, 358.2]]; // prettier-ignore
  k.tower(C, 49, up, 'pg-shoulder', { blank: true, up: true, roof: { program: 'none', parapet: 0.7, surface: 'roof-white', edge: 'coping', beacons: false } }); // prettier-ignore
  k.solid((b) => {
    // seams that follow the curve
    b.ink(0xb9b8b0, k.H.metal);
    band(b, curve([[455, 379.6], [453.4, 370.5], [448.5, 360], [441, 350.6], [434.6, 344.6]], 4), up - 0.65, up - 0.45, 0.35, 0.35); // prettier-ignore
    band(b, [[440.5, 350.4], [445.6, 340.6], [463, 337.6]], up - 0.65, up - 0.45, 0.35, 0.35); // prettier-ignore
  });
}

// planted ovals, pergolas and deck chairs between the skylight and the halls
function roofGarden(k) {
  const H = 58.2,
    P = [[384.6, 219.4], [407, 216], [413.6, 257], [424, 318], [401.8, 321.4], [394, 281]]; // prettier-ignore
  k.tower(P, 54, H, 'coping', { blank: true, up: true, relief: false, roof: false });
  k.flat(P, H, 'pg-terra', { tint: [1.08, 1.06, 1.02] });
  const oval = (x, y, a, b, t, n) => {
    const R = Array.from({ length: 26 }, (_, i) => {
      const q = (i / 26) * 2 * PI,
        r = 1 + 0.08 * sin(q * 2 + 1);
      return [x + cos(q) * a * r * cos(t) - sin(q) * b * r * sin(t), y + cos(q) * a * r * sin(t) + sin(q) * b * r * cos(t)];
    });
    k.tower(R, H, H + 0.6, 'coping', { blank: true, up: true, relief: false, roof: false });
    k.flat(R, H + 0.56, 'lawn', { tint: [0.8, 0.95, 0.7] });
    const r = k.U.rnd(x);
    for (let i = 0; i < n; i++) {
      const q = r() * 6.28,
        s = Math.sqrt(r()) * 0.82,
        c = [x + cos(q) * a * s * cos(t) - sin(q) * b * s * sin(t), y + cos(q) * a * s * sin(t) + sin(q) * b * s * cos(t)];
      i % 4 ? k.shrub(...c, H + 0.5, r.in(0.9, 1.9)) : k.tree(...c, H + 0.4, r.in(3, 5.2));
    }
  };
  oval(401.1, 285, 5.4, 8.2, 0.3, 46);
  oval(391.2, 270, 3, 3.2, 0, 12);
  oval(402.5, 257.8, 3, 3, 0, 12);
  oval(411.5, 298.6, 3.4, 3.9, 0, 14);
  oval(393.4, 249.6, 2.4, 2.6, 0.4, 10);
  oval(389.6, 233.4, 1.9, 2.1, 0.4, 7);
  for (let i = 0; i < 15; i++) {
    const a = i * 2.4,
      r = 1.1 + Math.sqrt(i) * 1.5;
    pot(k, 409.4 + cos(a) * r * 0.5, 262 + sin(a) * r * 2.1, H, 0.85, i % 3 ? 1.9 : 3, i % 3 ? 'shrub' : 'tree');
  }
  // timber pergolas at both ends
  const perg = (x, y, L, W, a) => {
    k.solid((b) => {
      b.at(x, y, a, H).ink(0xdad6ca, k.H.white);
      for (const s of [-1, 1]) {
        b.box(0, 3, (s * W) / 2, L, 0.22, 0.2);
        for (let i = 0; i <= 4; i++) b.box(-L / 2 + (i * L) / 4, 0, (s * W) / 2, 0.18, 3, 0.18);
      }
      const n = Math.round(L / 0.7);
      for (let i = 0; i <= n; i++) b.box(-L / 2 + (i * L) / n, 3.2, 0, 0.09, 0.2, W + 0.8);
    });
    k.flat(k.U.rect(x, y, L, W, a), H + 0.05, 'roof-deck', { a, tint: [0.82, 0.86, 0.92] });
    for (let i = 0; i < 3; i++) k.lamp(x + cos(a) * (i - 1) * L * 0.3, y + sin(a) * (i - 1) * L * 0.3, H + 2.8, { color: 0xffc070, size: 0.16, power: 1.6 }); // prettier-ignore
  };
  // slatted roofs over the restaurants: three bays at the southern end, three at the northern
  for (const [x, y, L, W] of [[395.4, 226, 15, 6.4], [398.6, 243.4, 10, 5.4], [399.8, 250.4, 10, 5.4], [397, 235.4, 15, 6], [403.4, 306.6, 14, 6], [402, 314.4, 12, 6], [416.4, 312.6, 8, 9]]) perg(x, y, L, W, -0.17); // prettier-ignore
  const T = table(k),
    crowd = people(k, 83);
  const beds = [[401.1, 285, 8.6], [391.2, 270, 3.8], [402.5, 257.8, 3.7], [411.5, 298.6, 4.4], [393.4, 249.6, 3.2], [389.6, 233.4, 2.7]]; // prettier-ignore
  crowd.crowd(30, (r) => {
    const p = [r.in(388, 400) + 9 * r(), r.in(222, 314)];
    return beds.some(([x, y, d]) => Math.hypot(x - p[0], y - p[1]) < d) ? null : p;
  }, H + 0.05); // prettier-ignore
  for (let i = 0; i < 22; i++) {
    const t = i / 21,
      x = mix(392.6, 414.5, t) + ((i * 7) % 5) - 2,
      y = mix(248, 303, t) + ((i * 3) % 4);
    if (Math.hypot(x - 401, y - 285) > 10 && Math.hypot(x - 411.5, y - 298.6) > 6) {
      T(x, y, H, { a: i, color: 0xb8a58a });
      if (i % 4) crowd.dine(x, y, H, i);
    }
    if (i % 3 === 0) k.part('parasol', mix(403, 411, t) + 2.5, mix(246, 296, t), H, { color: i % 2 ? 0xe7e2d6 : 0xc06a3a });
  }
  k.flat([[407.4, 217], [412.8, 216.2], [430, 317.4], [424.6, 318.2]], H + 0.04, 'roof-screed', { a: 1.4, tint: [0.82, 0.8, 0.78] }); // prettier-ignore
  for (let i = 0; i < 9; i++)
    k.part(i % 3 ? 'vrf' : 'hatch', ...lerp([411.2, 224], [426, 312], (i + 0.5) / 9), H, { a: 1.4, s: 1.2 });
  k.solid((b) => band(b.ink(WHITE, k.H.white), [[424.4, 318.2], [407.2, 217]], H, H + 1.5, 0.12, 0.12)); // prettier-ignore
  k.fence([P[0], P[5], P[4]], H, { glass: true });
  k.glow(401, 285, 13, 0xffc27a, 0.9, H + 0.7);
  k.glow(398, 250, 12, 0xffc27a, 0.8, H + 0.1);
  k.glow(396.5, 227, 10, 0xffb060, 1.2, H + 0.1);
  for (let i = 0; i < 6; i++)
    k.bulbs([389 + i * 3.2, 246 + i * 0.5, H + 3.4], [392 + i * 3.4, 262 + i * 0.4, H + 3.4], { n: 9, sag: 0.5, size: 0.09 });
}

function plantDecks(k) {
  // behind the department store
  const S = [[414.6, 229.6], [423.9, 208.2], [488.4, 190.6], [527.2, 180.4], [531, 199.8], [476.6, 207.9], [476.6, 219.6]]; // prettier-ignore
  k.tower(S, 54, 62.4, 'pg-louvre', {
    seed: 0.5,
    roof: { program: 'none', parapet: 1.1, surface: 'roof-gravel', beacons: false },
  });
  const d = 61.3;
  for (let i = 0; i < 9; i++) k.coolingCell(437.6 + i * 2.35, 217.6 - i * 0.4, d + 1, 2.2, { a: -0.17, h: 5.2 });
  k.solid((b) => b.at(447, 216, -0.17, d).ink(0x9a9d9b, k.H.steel).box(0, 0, 0, 22, 1, 3));
  for (const [x, y] of [[440.2, 208.6], [460.6, 203.4]]) // prettier-ignore
    k.tower(k.U.rect(x, y, 10.6, 9, -0.25), d, 68.4, 'blank-metal', { blank: true, roof: { program: 'none', parapet: 0.4, surface: 'roof-white', beacons: false } }); // prettier-ignore
  k.solid((b) => {
    // the bent white exhaust between the two boxes
    b.at(0, 0, 0, d + 3).ink(0xe6e6e0, k.H.white);
    const L = [[448.4, 207.6], [451, 210.2], [456, 209.8], [463, 208.4]]; // prettier-ignore
    for (let i = 1; i < L.length; i++) b.rod([L[i - 1][0], 0, -L[i - 1][1]], [L[i][0], 0, -L[i][1]], 0.9, 0.9, 9);
  });
  k.stairHut(427, 217, d, { a: -0.17, L: 6, W: 4, H: 4 });
  for (let i = 0; i < 4; i++) k.chiller(478 + i * 7.6, 200.4 - i * 1.6, d, { a: -0.18, L: 6.4 });
  for (let i = 0; i < 3; i++) k.chiller(484 + i * 7.6, 195.6 - i * 1.7, d, { a: -0.18, L: 5 });
  k.duct([[420, 224], [434, 221.4]], d, { w: 1.6, h: 1.3 }).duct([[430, 212], [432.6, 224]], d, { w: 1.2 }); // prettier-ignore
  k.duct([[470, 203], [470, 212], [474, 211]], d, { w: 1.4, h: 1.2 }).pipes([[508, 196], [526, 191]], d, { w: 1.4 }); // prettier-ignore
  k.pipes([[506, 189], [525, 184]], d, { w: 1.2 }).duct([[512, 193], [512, 186.6]], d, { w: 1.1 }); // prettier-ignore
  k.tank(520, 195.6, d, 1.5, 3.4).tank(523.8, 194.6, d, 1.5, 3.4);
  k.dish(431, 226, d, 1.4).mast(470.5, 197.6, d, 9);
  // between the halls and the tall block: gantries of pipes and two rows of cooling towers
  const N = [[461.8, 314.6], [474.2, 312.6], [548.4, 299.6], [549.9, 291.6], [557.4, 318.8], [538.4, 321.6], [477, 329.6], [464, 331]]; // prettier-ignore
  k.tower(N, 54, 65.4, 'pg-louvre', {
    seed: 0.52,
    roof: { program: 'none', parapet: 1.1, surface: 'roof-gravel', beacons: false },
  });
  const n = 64.3,
    at = (u, w) => [476 + u * 0.985 - w * -0.16, 317.6 + u * -0.16 + w * 0.985];
  for (let i = 0; i < 6; i++) k.coolingCell(...at(1 + i * 2.6, 0), n + 1, 2.4, { a: -0.16, h: 4.6 });
  for (let i = 0; i < 6; i++) k.coolingCell(...at(18.5 + i * 2.6, 0), n + 1, 2.4, { a: -0.16, h: 4.6 });
  k.solid((b) => {
    const [x, y] = at(16, 0);
    b.at(x, y, -0.16, n).ink(0x9a9d9b, k.H.steel).box(0, 0, 0, 34, 1, 3.2);
  });
  for (let r = 0; r < 3; r++) {
    for (let i = 0; i < 6; i++) k.chiller(...at(5 + i * 12.4, 3.6 + r * 2.9), n, { a: -0.16, L: 10.4, W: 2, H: 2.2 });
    k.pipes([at(0, 5 + r * 2.9), at(74, 5 + r * 2.9)], n + 0.1, { w: 1 });
  }
  for (let i = 0; i < 5; i++)
    k.solid((b) => {
      const [x, y] = at(-1 + i * 18.6, 7);
      b.at(x, y, -0.16, n).ink(0xc9cac5, k.H.steel).box(0, 0, -5, 0.3, 4.6, 0.3).box(0, 0, 5, 0.3, 4.6, 0.3).box(0, 4.3, 0, 0.3, 0.3, 10.4); // prettier-ignore
    });
  k.tower(k.U.rect(...at(48, -6.4), 9, 9, -0.16), n, 69.5, 'pg-louvre', { roof: { program: 'plain', surface: 'roof-dark', beacons: false } }); // prettier-ignore
  for (let i = 0; i < 26; i++) {
    const [x, y] = at(36 + (i % 9) * 3.6 + (i > 8 ? 1 : 0), -1.4 - Math.floor(i / 9) * 2.6);
    if (Math.abs(i - 4) > 1) k.part(i % 5 ? 'vrf' : 'mushroom', x, y, n, { a: -0.16, s: i % 5 ? 1.2 : 1.8 });
  }
  // plant court west of the tall block
  const [cx, cy] = [469, 345];
  k.flat(k.U.rect(cx, cy, 9, 22, -0.15), 55, 'roof-gravel');
  for (let i = 0; i < 4; i++) k.part('vrf', cx - 2 + (i % 2) * 3, cy - 7 + i * 4, 55, { a: 1.4, s: 1.6 });
  k.chiller(cx, cy + 4, 55, { a: 1.42, L: 7 });
  // edges of the general deck
  for (let i = 0; i < 7; i++) k.duct([[541.6 + i * 0.4, 214 + i * 11], [543 + i * 0.4, 222 + i * 11]], 54.1, { w: 1.2 }); // prettier-ignore
  for (let i = 0; i < 18; i++) {
    const t = i / 17,
      p = lerp([538.6, 206], [553, 290], t);
    k.part(i % 4 ? 'vrf' : 'hatch', p[0], p[1], 54.1, { a: 1.41, s: 1.2 });
  }
  for (let i = 0; i < 12; i++) k.part('mushroom', 402 + i * 1.7, 196 - (i % 4) * 5.5, 54.1, { s: 1.4 });
  for (let i = 0; i < 5; i++) k.chiller(399.6 + i * 1.6, 172 + i * 6.4, 54.1, { a: 1.3, L: 5.6 });
  k.duct([[394, 190], [404, 206]], 54.1, { w: 1.4 }).duct([[391, 199], [402, 212]], 54.1, { w: 1 }); // prettier-ignore
}

// what is left on up here at night: work lights over the machines, small lamps along the hall edges and stairs between the levels
function roofLights(k) {
  const lampLine = (P, h, step, o) => each(P, step, (x, y) => k.lamp(x, y, h, { color: 0xffe2b0, size: 0.16, power: 1.7, ...o }));
  lampLine([[413.6, 230.4], [429.5, 320.7]], 58.4, 9); // prettier-ignore
  lampLine([[477, 208.8], [491.4, 299.8]], 69.2, 9); // prettier-ignore
  lampLine([[545.6, 291], [531.6, 200.8]], 64.2, 9); // prettier-ignore
  lampLine([[413.4, 163.2], [474.6, 144.8], [516, 132]], 69.4, 8, { color: 0xe6eeff }); // prettier-ignore
  lampLine([[477.6, 330.4], [484, 372.4], [544, 361]], 74.4, 9); // prettier-ignore
  const work = (x, y, h, r = 8) => {
    k.pole(x, y, h, 3.4, 0.05).lamp(x, y, h + 3.4, { color: 0xeaf2ff, size: 0.3, power: 2.6 });
    k.glow(x, y, r, 0xdfeaff, 1.1, h + 0.12);
  };
  for (const [x, y] of [[434, 211], [452, 213.6], [470, 208], [484, 204], [500, 199.4], [517, 190]]) work(x, y, 61.3); // prettier-ignore
  for (const [x, y] of [[470, 318], [484, 325], [500, 322], [516, 319.6], [532, 317], [546, 308]]) work(x, y, 64.3); // prettier-ignore
  for (const [x, y] of [[549, 340], [553, 352]]) work(x, y, 68.6, 7); // prettier-ignore
  for (const [x, y] of [[468, 338], [469, 352]]) work(x, y, 55, 6); // prettier-ignore
  for (const [x, y] of [[543, 220], [547, 246], [551, 272]]) work(x, y, 54.1, 7); // prettier-ignore
  // ventilators in pairs near the upper edge of the big sheets, ladders and a hatch at their corners
  for (let i = 0; i < 7; i++) {
    const t = (i + 0.5) / 7;
    k.part('mushroom', ...lerp([472.6, 224], [487.4, 307], t), 62.5, { s: 1.5 });
    k.part('mushroom', ...lerp([481.6, 210], [496.6, 297], t), 67.6, { s: 1.5 });
    if (i < 4) k.part('mushroom', ...lerp([471.4, 149], [483.6, 187], t + 0.1), 67.6, { s: 1.5 });
  }
}

// ---- terraces that climb round the north-west corner ----
function terraces(k) {
  const c0 = BEND,
    c1 = bend(10.6),
    c2 = bend(17),
    n = c0.length - 1,
    h1 = 25,
    h2 = 33,
    h3 = 50,
    poly = (a, b) => [...[...a].reverse(), ...b],
    rev = (a) => [...a].reverse();
  k.wall(rev(c0), 0, h1, 'pg-terrace', { seed: 0.15 });
  k.wall(rev(c1), h1 - 0.4, h2, 'pg-terrace', { seed: 0.17, up: true });
  k.wall(rev(c2), h2 - 0.4, h3, 'pg-shoulder', { blank: true, seed: 0.18, tint: [0.9, 0.9, 0.9] });
  // ends of the steps on the north and the west
  for (const [i, s] of [
    [n, 1],
    [0, 0],
  ]) {
    k.wall(s ? [c1[i], c0[i]] : [c0[i], c1[i]], 0, h1, 'pg-north', { blank: true, up: true });
    k.wall(s ? [c2[i], c1[i]] : [c1[i], c2[i]], 0, h2, 'pg-north', { blank: true, up: true });
  }
  k.wall([c2[0], WN], h1, TOP, 'pg-stone', { blank: true });
  k.flat(poly(c0, c1), h1 - 0.5, 'pg-terra', { seed: 0.3 });
  k.flat(poly(c1, c2), h2 - 0.5, 'pg-terra', { seed: 0.4, tint: [0.9, 0.88, 0.84] });
  // the white strip and the dark deck behind it
  const c3 = bend(21);
  k.flat(poly(c2, c3), h3, 'roof-white');
  k.flat([...rev(c3), [383.4, 319], [429.4, 320.9], [431.6, 335], [425.6, 344.2], [435.8, 355], [442, 363.8], [446.2, 373.1], [447.4, 381.1]], h3 - 0.7, 'roof-dark', { tint: [1.1, 1.1, 1.1] }); // prettier-ignore
  k.solid((b) => {
    b.ink(0xeae7de, k.H.white);
    band(b, rev(c0), h1 - 0.6, h1 + 0.35, 0.55);
    band(b, rev(c1), h2 - 0.6, h2 + 0.3, 0.45);
    band(b, rev(c2), h3 - 0.7, h3 + 0.5, 0.5);
    band(b, rev(c0), 5.7, 6.5, 0.8);
    // lit soffits
    b.ink(0xffc98a, k.H.neon);
    band(b, rev(c0), h1 - 0.72, h1 - 0.62, 0.45);
    band(b, rev(c1), h2 - 0.72, h2 - 0.62, 0.35);
    band(b, rev(c2), h3 - 0.82, h3 - 0.72, 0.35);
  });
  k.fence(bend(0.3), h1 + 0.3, { glass: true });
  k.fence(bend(10.9), h2 + 0.25, { glass: true });
  // round beds with trees, tables under parasols, lanterns
  const T = table(k),
    P = people(k, 71),
    lane = bend(4.4),
    lane2 = bend(7.6),
    lane3 = bend(14.2);
  each(lane, 8.6, (x, y, a, i) => {
    pot(k, x, y, h1 - 0.5, 2.1, 4.6 + (i % 3) * 0.7);
    for (let q = 0; q < 5; q++) k.shrub(x + cos(q * 1.26) * 1.4, y + sin(q * 1.26) * 1.4, h1 + 0.05, 1.1);
  });
  each(lane2, 3.4, (x, y, a, i) => {
    T(x, y, h1 - 0.5, { a: i, color: 0x9a7a52 });
    if (i % 5) P.dine(x, y, h1 - 0.5, i);
    if (i % 2) k.part('parasol', x, y, h1 - 0.5, { color: 0x2c2f33, s: 1.1 });
    if (i % 3 === 0) k.glow(x, y, 6.5, 0xffb468, 1, h1 - 0.4);
  });
  each(lane3, 2.9, (x, y, a, i) => {
    T(x, y, h2 - 0.5, { a: i * 2, color: 0xd8d2c2 });
    if (i % 4) P.dine(x, y, h2 - 0.5, i * 2);
    if (i % 2) k.part('parasol', x, y, h2 - 0.5, { color: i % 4 === 1 ? 0xe9e3d4 : 0xd7cfbd, s: 1.05 });
    if (i % 3 === 0) k.glow(x, y, 6, 0xffbe78, 0.9, h2 - 0.4);
  });
  each(bend(6.1), 5.3, (x, y, a, i) => P.one(x, y, h1 - 0.5, i % 3 ? 'walk' : 'stand', a + (i % 2) * PI));
  each(bend(12.6), 6.1, (x, y, a) => P.one(x, y, h2 - 0.5, 'stand', a - PI / 2));
  each(bend(1.1), 1.5, (x, y, a, i) => k.shrub(x, y, h1 - 0.4, 0.75 + (i % 3) * 0.2));
  each(bend(11.7), 1.6, (x, y, a, i) => k.shrub(x, y, h2 - 0.4, 0.7 + (i % 3) * 0.2));
  each(bend(9.6), 5.4, (x, y) => k.lamp(x, y, h1 + 2.4, { color: 0xffc27a, size: 0.2, power: 1.8 }));
  // kiosks on the upper deck
  k.tower(k.U.rect(427, 330, 9, 6, 0.75), h3 - 0.7, h3 + 2.6, 'stair-hut', { up: true, roof: { program: 'none', surface: 'roof-green', beacons: false } }); // prettier-ignore
  k.tower(k.U.rect(420.5, 338, 7, 3.4, 0.75), h3 - 0.7, h3 + 2.4, 'plant-louvre', { up: true, roof: { program: 'none', beacons: false } }); // prettier-ignore
  for (let i = 0; i < 6; i++) k.part('vrf', 409 + i * 1.6, 326 + i * 1.3, h3 - 0.7, { a: 0.7, s: 1.3 });
  for (let i = 0; i < 5; i++) k.chiller(436 + i * 2.2, 361.5 + i * 3.4, h3 - 0.7, { a: 1.05, L: 5 });
  k.duct([[424, 324], [408, 323]], h3 - 0.7, { w: 1.5 }); // prettier-ignore
  // entrance canopy at the foot of the corner; the survey has it as a small house
  k.take(845);
  const M = [[415.2, 380.6], [416.4, 372.4], [421.2, 368.8], [428, 373.4], [428.4, 382.6]]; // prettier-ignore
  k.tower(M, 4.6, 5.3, 'coping', { blank: true, up: true, relief: false, roof: { program: 'none', parapet: 0.15, surface: 'roof-white', beacons: false } }); // prettier-ignore
  k.solid((b) => {
    b.ink(0xd8d8d2, k.H.steel);
    for (const [x, y] of [[417, 379], [417.6, 373.4], [421.4, 370.4]]) b.at(x, y, 0, 0).loft([[0.2, 0], [0.2, 4.6]], 10); // prettier-ignore
  });
  k.glow(420, 376, 9, 0xffd8a4, 1.4);
}
