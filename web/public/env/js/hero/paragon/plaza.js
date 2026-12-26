// The square between the two malls: rays of dark stone running out from the drum, fountain, market, palms along the street front,
// and the raised walk that comes over from the station. Positions were read from both slanted photographs.
import { band, each, face, lerp, mix, pot, slab } from './common.js';
import { DRUM, jewel } from './gem.js';
import { palm, people, stall, wand } from './life.js';
import { SHOPS } from '../sign.js';
const { cos, sin, PI, abs } = Math;
const G = 0.18; // the paving lies a little above the pavements of the street
const STREET = [[317.2, 165.4], [372, 156.8]], // prettier-ignore
  SQUARE = [[317.4, 165.4], [353, 159.6], [372, 156.8], [397, 152.6], [395.9, 163.2], [387.8, 174.2], [377, 169.4], [364, 174], [358.6, 186], [361.8, 206.2], [364, 217.4], [333, 221.4], [326.4, 222.4], [324, 207]]; // prettier-ignore

// white with a third of a colour in it
const pale = (c) => [16, 8, 0].reduce((o, n) => o | (Math.round(170 + ((c >> n) & 255) / 3) << n), 0);

export function* plaza(k) {
  ground(k);
  yield;
  walkway(k);
  yield;
  water(k);
  market(k);
  yield;
  streetFront(k);
  yield;
  north(k);
  court(k);
}
const ray = (t, r) => [DRUM.x + cos(t) * r, DRUM.y + sin(t) * r];
// inside the square, clear of the drum
const open = (k, x, y, m = 1) =>
  k.U.insideP(SQUARE, x, y) && k.U.edgeDist(SQUARE, x, y) > m && Math.hypot(x - DRUM.x, y - DRUM.y) > 25;

// flat band of paving bent round a centre
function hoop(k, { x, y }, r0, r1, a0, a1, h, style) {
  const n = Math.ceil(((a1 - a0) * r1) / 2.6),
    at = (t, r) => [x + cos(t) * r, y + sin(t) * r];
  for (let i = 0; i < n; i++) {
    const p = mix(a0, a1, i / n),
      q = mix(a0, a1, (i + 1) / n);
    k.flat([at(p, r0), at(p, r1), at(q, r1), at(q, r0)], h, style, { a: (p + q) / 2, seed: 0.35 });
  }
}

function ground(k) {
  const { U } = k;
  k.flat(SQUARE, G, 'pg-plaza', { seed: 0.1, a: -0.16 });
  k.solid((b) => band(b.ink(0xa39c8e, k.H.stone), [[326.4, 222.4], [324, 207], [317.4, 165.4], [353, 159.6], [372, 156.8], [397, 152.6]], 0, G + 0.015, 0.02, 0.3)); // prettier-ignore
  // dark rays, narrow at the drum and broad at the edge, with a thin line of light down the middle of some
  const n = 27,
    A = PI * 0.8,
    B = PI * 1.74,
    lit = [];
  for (let i = 0; i < n; i++) {
    const t = A + ((B - A) * (i + 0.5)) / n,
      w0 = 0.011,
      w1 = i % 3 ? 0.013 : 0.02;
    let w = [ray(t - w0, 24.6), ray(t - w1, 80), ray(t + w1, 80), ray(t + w0, 24.6)];
    w = U.cut(w, 0.1553, 0.98786, 212.9); // street edge
    w = U.cut(w, 0.98724, -0.15925, 287.4); // foot of the older mall
    w = U.cut(w, -0.128, -0.9918, -262.2); // north edge
    if (w.length > 2) k.flat(w, G + 0.012, 'pg-plaza-dark', { a: t, seed: 0.2 });
    if (i % 3 === 0) lit.push(t);
  }
  // rings of granite where the rays start
  hoop(k, DRUM, 21.4, 24.2, PI * 0.94, PI * 1.64, G + 0.02, 'pg-plaza-dark');
  hoop(k, DRUM, 24.2, 25, PI * 0.94, PI * 1.64, G + 0.024, 'coping');
  hoop(k, DRUM, 41.4, 42, PI * 0.94, PI * 1.35, G + 0.026, 'coping');
  k.solid((b) => {
    b.at(0, 0, 0, 0);
    lit.forEach((t) => {
      const c = cos(t),
        s = sin(t),
        v = (r, e) => b.P(DRUM.x + c * r - s * e, G + 0.03, -(DRUM.y + s * r + c * e));
      let end = 26;
      while (end < 62 && open(k, ...ray(t, end + 1), 0.4)) end++;
      b.ink(jewel((t - A) / (B - A), 0.3), k.H.neon).quad(v(26, 0.045), v(26, -0.045), v(end, -0.045), v(end, 0.045));
    });
    // broad steps down from the doors
    b.ink(0xcfc8ba, k.H.stone);
    for (let s = 0; s < 3; s++) {
      const P = Array.from({ length: 19 }, (_, i) => ray(PI * 0.98 + (i / 18) * PI * 0.62, 17));
      band(b, P, 0, G + 0.5 - s * 0.16, 3 + s * 0.7, 0);
    }
    // bollards towards the street
    b.ink(0x3c4144, k.H.steel);
    each([STREET[0], STREET[1]], 1.8, (x, y) => b.at(x, y + 0.6, 0, G).loft([[0.11, 0], [0.11, 0.85], [0, 0.9]], 7)); // prettier-ignore
    for (const [x, y] of [
      [329.6, 161.6],
      [357.6, 180.6],
    ]) {
      b.at(x, y, -0.6, G).ink(0xe9e6de, k.H.white).box(0, 0, 0, 2.6, 0.5, 1.2).box(0, 0.5, 0, 1.9, 8.4, 0.5);
      b.ink(0xa070ff, k.H.neon).box(-1, 0.5, 0, 0.08, 8.4, 0.3).box(1, 0.5, 0, 0.08, 8.4, 0.3);
    }
  });
  for (const [x, y] of [
    [329.6, 161.6],
    [357.6, 180.6],
  ])
    k.sign({ text: 'PARAGON', at: [x - 0.18, y - 0.26, 6.6], face: 214, w: 1.8, high: 0.62, style: 'letters', color: 0x5a3fa8 });
  const P = people(k, 11);
  P.crowd(70, (r) => {
    const p = [r.in(318, 396), r.in(156, 221)];
    return open(k, ...p, 1.2) && !U.insideP(POOL, ...p) && p[1] > 160.5 ? p : null;
  }, G); // prettier-ignore
}

// long pool with a planted back and a double row of jets
const POOL = [[320.6, 167], [347.4, 162.7], [348.2, 167.4], [321.4, 171.8]]; // prettier-ignore
function water(k) {
  const { U } = k,
    f = face(POOL[0], POOL[1]),
    a = f.a,
    F = [f.at(0), f.at(f.L), f.at(f.L, -3.2), f.at(0, -3.2)];
  k.tower(F, 0, G + 0.5, 'coping', { blank: true, relief: false, roof: false });
  k.ring(F, U.inset(F, 0.45), G + 0.5, 'coping');
  k.flat(U.inset(F, 0.45), G + 0.36, 'pool', { tint: [0.6, 0.8, 0.88] });
  // a low planted wall behind it, sheets of water running down its face
  k.solid((b) => {
    b.ink(0xbab4a6, k.H.stone);
    slab(b, { ...f, at: (u, o) => f.at(u, o - 3.2) }, 0, f.L, 0, 1.15, 0, 1.1);
    b.ink(0x9fc6d2, k.H.water);
    for (let i = 0; i < 9; i++) slab(b, { ...f, at: (u, o) => f.at(u, o - 3.2) }, 0.7 + i * 3, 2.7 + i * 3, 0.4, 1.1, 0.05, 0);
  });
  each([f.at(0.4, -3.8), f.at(f.L - 0.4, -3.8)], 0.8, (x, y, q, i) => k.shrub(x, y, 1.05, 0.7 + (i % 3) * 0.15));
  // a jet is a bundle of thin arcs that break up into drops on their way down; lamps in the pool light it after dark
  const jet = k.prop('pg-jet', (b) => {
    b.ink(0xffffff, k.H.lamp);
    for (let i = 0; i < 9; i++) {
      const c = cos(i * 0.7 + (i % 2)),
        s = sin(i * 0.7 + (i % 2)),
        q = 0.1 + 0.1 * (i % 3),
        top = 1 - 0.06 * (i % 4),
        at = (t) => [c * q * t * 1.6, top * (1 - (1.05 * t - 0.62) ** 2 / 0.3844), s * q * t * 1.6];
      for (let j = 0; j < 10; j++) {
        const t = (j + 0.09 * (i % 4)) / 8.7,
          whole = j < 3 ? 1 : 0.82 - j * 0.06;
        b.rod(at(t), at(t + whole / 8.7), 0.02 - j * 0.0008, 0.018 - j * 0.0008, 3);
      }
    }
  }, { range: 300 }); // prettier-ignore
  for (let i = 0; i < 17; i++) {
    const p = f.at(0.9 + (i * (f.L - 1.8)) / 16, i % 2 ? -0.95 : -2.1),
      tall = 1.5 + 1.7 * sin((i / 16) * PI) * (i % 2 ? 0.75 : 1);
    jet(p[0], p[1], G + 0.34, { size: [1.1, tall, 1.1], color: pale(jewel(i / 16, 0.25 + (i / 16) * 0.6)) });
    k.lamp(p[0], p[1], G + 0.62, { color: jewel(i / 16, 0.25 + (i / 16) * 0.6), size: 0.42, power: 2.4 });
    if (i % 3 === 1) k.glow(p[0], p[1], 4.6, 0xa8b8ff, 1.7, G + 0.4);
  }
  // people on the rim
  const P = people(k, 23);
  for (let i = 0; i < 7; i++) P.one(...f.at(2 + i * 3.6, 0.8), G, 'stand', a + PI / 2 + (i % 3) * 0.6 - 0.5);
}

// a weekend market in two arcs, light poles between them, strings of bulbs over the lane
function market(k) {
  const CLOTH = [0xd9583b, 0x2f7f86, 0xe0a63a, 0x8a4a7a, 0x4a7a4e, 0xc9c1ae],
    put = [],
    P = people(k, 31),
    T = [];
  for (const [r, a0, a1, n, out] of [
    [47.5, 0.885, 1.075, 8, 0],
    [36.5, 0.92, 1.06, 5, 1],
  ])
    for (let i = 0; i < n; i++) {
      const t = PI * mix(a0, a1, n < 2 ? 0 : i / (n - 1)),
        p = ray(t, r);
      if (!open(k, ...p, 2.2)) continue;
      put.push([p, t, out]);
      stall(k, p[0], p[1], G, t + (out ? PI / 2 : -PI / 2), CLOTH[(i * 5 + out) % 6]);
      for (let j = 0; j < 3; j++) {
        const q = ray(t + (j - 1) * 0.022, r + (out ? 2.3 : -2.3) + (j % 2) * 0.4);
        P.one(q[0], q[1], G, 'stand', t + (out ? PI : 0) + (j - 1) * 0.4);
      }
      if (i % 2 === 0) k.sign({ shop: SHOPS[(i * 7 + out * 3 + 14) % SHOPS.length], at: [...ray(t, r + (out ? 1.62 : -1.62)), G + 2.95], face: 90 - ((t + (out ? 0 : PI)) * 180) / PI, w: 2.3, high: 0.5, depth: 0.08 }); // prettier-ignore
    }
  for (let i = 0; i < 9; i++) {
    const t = PI * mix(0.875, 1.085, i / 8);
    T.push(ray(t, 42));
    if (i) k.bulbs([...T[i - 1], G + 4.7], [...T[i], G + 4.7], { n: 9, sag: 0.7, size: 0.1 });
    if (put[i]) k.bulbs([...T[i], G + 4.7], [...put[i][0], G + 3.1], { n: 6, sag: 0.4, size: 0.09 });
  }
  k.solid((b) => T.forEach(([x, y]) => b.at(x, y, 0, G).ink(0x3a3d40, k.H.steel).loft([[0.3, 0], [0.3, 0.1], [0.06, 0.14], [0.05, 4.8], [0, 4.82]], 7))); // prettier-ignore
  // a few light poles, taller towards the middle, in the colours of the drum
  for (let i = 0; i < 46; i++) {
    const t = PI * (1.115 + 0.225 * ((i * 0.618) % 1)),
      r = 30 + 27 * ((i * 0.7549 + 0.2) % 1),
      p = ray(t, r);
    if (!open(k, ...p, 1.6) || k.U.insideP(k.U.inset(POOL, -1.4), ...p)) continue;
    const u = (i * 0.618) % 1;
    wand(k, p[0], p[1], G, 2.4 + 2.2 * (1 - abs(r - 43) / 14), jewel(u, (r - 28) / 30));
    if (i % 3 === 0) k.glow(p[0], p[1], 5, jewel(u, (r - 28) / 30), 1.3, G + 0.04);
  }
  // benches along the inner ring
  k.solid((b) => {
    for (let i = 0; i < 9; i++) {
      const t = PI * mix(1.1, 1.36, i / 8),
        p = ray(t, 28.4);
      if (!open(k, ...p)) continue;
      b.at(...p, t + PI / 2, G)
        .ink(0x8a6a48, k.H.deck)
        .box(0, 0.38, 0, 2.6, 0.08, 0.62)
        .ink(0xd2cdc2, k.H.stone);
      for (const e of [-0.9, 0.9]) b.box(e, 0, 0, 0.3, 0.38, 0.5);
    }
  });
}

// raised walk from the station: a landing with a flat slatted roof, an arm along the street with stairs, a link into the first floor
function walkway(k) {
  const { U, H } = k,
    top = 6.6,
    A = -0.17, // runs with the street
    c = cos(A),
    s = sin(A),
    at = (o, u, w) => [o[0] + c * u - s * w, o[1] + s * u + c * w],
    O = [364.6, 152.3], // the arm, 25 by 7
    Q = [382.4, 145.6], // the landing, 24 by 5
    deck = (b, o, L, W, a, h = top) => b.at(...o, a, h - 0.7).box(0, 0, 0, L, 0.7, W);
  const link = face([385.6, 147.2], [391.9, 168.9]), // up to the glass wall beside the stone front
    mid = link.at(link.L / 2);
  k.solid((b) => {
    b.ink(0xdedbd2, H.white);
    deck(b, O, 25, 7, A);
    deck(b, Q, 24, 5.4, A, top - 0.02);
    deck(b, mid, link.L, 5, link.a, top - 0.04);
    // columns, two under each part
    b.ink(0xc9c5ba, H.concrete);
    for (const p of [at(O, -9, 0), at(O, 1, 0), at(Q, -3, 0.4), at(Q, 8.4, 0.4), link.at(9), link.at(17)])
      b.at(...p, 0, 0).loft([[0.55, 0], [0.55, 5.1], [1.3, 5.9]], 14); // prettier-ignore
    // roofs: thin plates on raking struts
    b.ink(0xe9e7df, H.white);
    const plate = (o, L, W, a, h) => b.at(...o, a, h).box(0, 0, 0, L, 0.32, W);
    plate(O, 26, 8.4, A, 11.4);
    plate(Q, 25, 8.6, A, 9.6);
    plate(mid, link.L + 1, 6, link.a, 10.4);
    b.ink(0x8f9493, H.steel);
    for (const [o, L, W, h] of [
      [O, 25, 6.6, 11.4],
      [Q, 24, 5, 9.6],
    ])
      for (let i = 0; i <= 5; i++)
        for (const e of [-1, 1]) {
          const p = at(o, (i / 5 - 0.5) * (L - 1), (e * W) / 2),
            q = at(o, (i / 5 - 0.5) * (L - 1), (e * W) / 2 - e * 1.3);
          b.at(0, 0, 0, 0).rod([p[0], top, -p[1]], [q[0], h, -q[1]], 0.09, 0.07, 5);
        }
    for (let i = 0; i <= 4; i++) for (const e of [-1, 1]) b.at(...link.at((i / 4) * link.L, e * 2.3), 0, top).box(0, 0, 0, 0.14, 3.9, 0.14); // prettier-ignore
    // light under roofs and decks
    b.ink(0xfff0dc, H.neon);
    for (const [o, L, W, h] of [
      [O, 23, 5.4, 11.36],
      [Q, 22, 4.6, 9.56],
      [O, 23, 5.6, 5.86],
    ])
      for (const e of [-1, 1]) b.at(...at(o, 0, (e * W) / 2), A, h).box(0, 0, 0, L, 0.05, 0.12);
    b.at(...mid, link.a, 10.36).box(0, 0, 0, link.L - 1, 0.05, 0.16);
    // a thin line of light along the edges of the roofs
    b.ink(0xd8ccff, H.neon);
    for (const [o, L, W, h] of [
      [O, 26, 8.4, 11.6],
      [Q, 25, 8.6, 9.8],
    ])
      for (const e of [-1, 1]) b.at(...at(o, 0, (e * W) / 2 + e * 0.02), A, h).box(0, 0, 0, L, 0.06, 0.06);
    // stairs down to the square
    b.ink(0xcfcabd, H.concrete);
    const n = 20;
    for (let i = 0; i < n; i++) b.at(...at(O, -12.6 - i * 0.55, 0.6), A, G + ((top - G) * (n - 1 - i)) / n).box(0, 0, 0, 0.58, (top - G) / n, 4.2); // prettier-ignore
    b.ink(0x9fb4b4, H.pane);
    for (const e of [-1.6, 2.8]) {
      const v = (u, h) => {
        const p = at(O, u, e);
        return b.P(p[0], h, -p[1]);
      };
      b.at(0, 0, 0, 0).quad(v(-12.4, top), v(-23.4, G), v(-23.4, G + 1.1), v(-12.4, top + 1.1));
    }
    b.ink(0xc9cdcb, H.steel);
    for (const e of [-1.6, 2.8]) {
      const p = at(O, -12.4, e),
        q = at(O, -23.4, e);
      b.rod([p[0], top + 1.12, -p[1]], [q[0], G + 1.12, -q[1]], 0.05, 0.05, 6);
      b.rod([p[0], top - 0.35, -p[1]], [q[0], G - 0.1, -q[1]], 0.2, 0.2, 5);
    }
  });
  for (const [o, L, W, a, h] of [[O, 26, 8.4, A, 11.72], [Q, 25, 8.6, A, 9.92], [mid, link.L + 1, 6, link.a, 10.72]]) k.flat(U.rect(...o, L, W, a), h + 0.02, 'pg-slats', { a }); // prettier-ignore
  for (const [o, L, W, a] of [[O, 25, 7, A], [mid, link.L, 5, link.a]]) k.flat(U.rect(...o, L, W, a), top + 0.02, 'pg-terra', { a }); // prettier-ignore
  const edge = [[O, -12.4, -3.4, 12.4, -3.4], [O, -12.4, 3.4, 12.4, 3.4], [Q, -11.8, 2.6, -6, 2.6]]; // prettier-ignore
  for (const [o, u0, w0, u1, w1] of edge) k.fence([at(o, u0, w0), at(o, u1, w1)], top, { glass: true });
  k.fence([link.at(3, 2.4), link.at(link.L - 1.5, 2.4)], top, { glass: true }).fence([link.at(6, -2.4), link.at(link.L - 1.5, -2.4)], top, { glass: true }); // prettier-ignore
  // cafe under the arm
  k.style({ name: 'pg-kiosk', from: 'mall-glass', bay: 2.3, floor: 3.4, street: 'shop', ground: 3.8, streetBay: 4.6, crown: 0.5, wall: 0x2c2e30 }); // prettier-ignore
  k.tower(U.rect(...at(O, 1.6, 0.4), 20, 5.2, A), 0, 4.4, 'pg-kiosk', { street: true, roof: { program: 'none', parapet: 0.25, surface: 'roof-dark', beacons: false } }); // prettier-ignore
  const P = people(k, 41),
    r = U.rnd(6);
  for (let i = 0; i < 13; i++) P.one(...at(O, r.in(-11, 11), r.in(-2.6, 2.6)), top + 0.02, 'walk', A + (i % 2) * PI);
  for (let i = 0; i < 9; i++) P.one(...link.at(r.in(2, link.L - 2), r.in(-1.8, 1.8)), top, 'walk', link.a + (i % 2) * PI);
  for (let i = 0; i < 4; i++) P.one(...at(O, -14 - i * 2.4, r.in(-1, 2)), top - (1.4 + i * 2.4) * 0.58, 'walk', A + (i % 2) * PI); // prettier-ignore
  for (let i = 0; i < 4; i++) k.glow(...at(O, -9 + i * 6, 0), 5.5, 0xffe6c4, 1.1, top + 0.06);
  for (let i = 0; i < 3; i++) k.glow(...at(O, -8 + i * 8, -4.6), 6, 0xffe2b8, 1.4, G + 0.03);
  k.sign({ text: 'SIAM PARAGON', at: [...at(O, 0, -4.24), 10.5], a: A, w: 9, high: 0.95, style: 'letters', color: 0xffffff, bright: 1.4 }); // prettier-ignore
}

// two rows of palms on a band of slanting stripes, hedges, cars waiting at the kerb are left to the street
function streetFront(k) {
  const S = face([395.86, 163.72], [471.9, 140.26]),
    { U } = k;
  k.flat([S.at(2.5, 0.8), S.at(78.4, 0.8), S.at(76.6, 17), S.at(3.4, 17)], G - 0.04, 'pg-plaza', { a: S.a });
  for (let i = 0; i < 31; i++) {
    const u = 4 + i * 2.36;
    if (u + 5 < 77) k.flat([S.at(u, 15.6), S.at(u + 1.1, 15.6), S.at(u + 5.4, 9.6), S.at(u + 4.3, 9.6)], G - 0.02, i % 2 ? 'pg-plaza-dark' : 'coping', { a: S.a - 0.95 }); // prettier-ignore
  }
  const r = U.rnd(8);
  for (let i = 0; i < 9; i++)
    for (const q of [0, 1]) {
      if (q && i > 7) continue;
      const u = 6 + i * 8.2 + q * 4.1,
        [x, y] = S.at(u, q ? 15.8 : 8.2),
        tall = 11.6 + ((i * 3 + q) % 4) * 0.8;
      palm(k, x, y, G + 0.3, tall);
      pot(k, x, y, G - 0.04, 1.35, 1.1, 'shrub');
      for (let j = 0; j < 4; j++) k.shrub(x + cos(j * 1.57 + 0.4) * 0.8, y + sin(j * 1.57 + 0.4) * 0.8, G + 0.4, 0.75);
      // each crown is lit from its foot
      k.glow(x, y, 4.4, 0xffc67e, 1.5, G + 0.02);
      k.lamp(x + 0.6, y - 0.6, G + 0.75, { color: 0xffd9a0, size: 0.22, power: 1.8 });
    }
  // low hedges in stone boxes between the outer palms
  for (let i = 0; i < 8; i++) {
    const u = 10.2 + i * 8.2;
    k.tower([S.at(u + 1.8, 16.6), S.at(u + 6.2, 16.6), S.at(u + 6.2, 15.4), S.at(u + 1.8, 15.4)], 0, 0.75, 'coping', { blank: true, relief: false, roof: false }); // prettier-ignore
    k.flat([S.at(u + 1.8, 16.6), S.at(u + 6.2, 16.6), S.at(u + 6.2, 15.4), S.at(u + 1.8, 15.4)], 0.7, 'lawn');
    for (let j = 0; j < 5; j++) k.shrub(...S.at(u + 2.3 + j * 0.85, 16), 0.65, 0.95 + r() * 0.3);
  }
  const P = people(k, 57);
  P.crowd(34, (q) => S.at(q.in(3, 77), q() < 0.7 ? q.in(2, 6.4) : q.in(9.8, 14.6)), G - 0.02);
}

// steel pergola of the drop-off, long low pavilion, planting on the north side
function north(k) {
  const { U, H } = k,
    a = 0.13,
    o = [335.6, 219.4];
  k.solid((b) => {
    b.at(...o, a, G).ink(0x33383b, H.steel);
    for (const x of [-9.4, 0, 9.4]) for (const z of [-3.6, 3.6]) b.box(x, 0, z, 0.24, 4.7, 0.24);
    for (const z of [-3.6, 3.6]) b.box(0, 4.4, z, 20.4, 0.42, 0.26);
    for (let i = 0; i < 9; i++) b.box(-10 + i * 2.5, 4.8, 0, 0.16, 0.3, 9.4);
    b.ink(0x5d7078, H.glass).box(0, 5.1, 0, 20.4, 0.06, 9);
    b.ink(0xffe6c0, H.neon);
    for (const z of [-3.6, 3.6]) b.box(0, 4.33, z, 19.6, 0.06, 0.1);
  });
  for (let i = 0; i < 3; i++) k.glow(o[0] - 7 + i * 7, o[1], 6.5, 0xffe0b4, 1.3, G + 0.03);
  const K = U.rect(347.6, 206.2, 17, 4.6, 0.12);
  k.tower(K, 0, 4.4, 'pg-kiosk', { street: true, roof: { program: 'none', parapet: 0.25, surface: 'lawn', beacons: false } });
  for (let i = 0; i < 12; i++) k.shrub(...lerp([340, 205.4], [355.4, 207.2], (i + 0.5) / 12), 4.2, 0.9 + (i % 3) * 0.3);
  for (const [x, y] of [
    [328.6, 214.4],
    [326.8, 203],
    [325.4, 193.6],
    [323.8, 183.6],
    [322.2, 174],
    [357.6, 212.4],
    [360, 201.4],
  ]) {
    palm(k, x, y, G + 0.3, 9.6 + (x % 3));
    pot(k, x, y, G, 1.55, 1.2, 'shrub');
    for (let j = 0; j < 4; j++) k.shrub(x + cos(j * 1.57) * 0.95, y + sin(j * 1.57) * 0.95, G + 0.42, 0.8);
    k.glow(x, y, 4.6, 0xffc27a, 1.4, G + 0.03);
    k.lamp(x + 0.7, y - 0.7, G + 0.8, { color: 0xffd9a0, size: 0.22, power: 1.8 });
  }
}

// turning circle at the back of the mall: rings of setts round one big tree, a ribbed glass roof between it and the doors
function court(k) {
  const o = { x: 392.6, y: 389.3 },
    { U, H } = k,
    y = 0.14;
  k.flat(U.circle(o.x, o.y, 13.4, 52), y, 'pg-plaza-dark', { tint: [0.8, 0.8, 0.82] });
  for (const r of [12.7, 10.6, 8.5, 6.4]) hoop(k, o, r, r + 0.55, 0, 2 * PI, y + 0.015, 'pg-plaza');
  const bed = U.circle(o.x, o.y, 3.9, 28);
  k.tower(bed, 0, 0.62, 'coping', { smooth: true, blank: true, relief: false, roof: false });
  k.flat(bed, 0.58, 'lawn');
  k.tree(o.x, o.y, 0.5, 9.5);
  for (let i = 0; i < 16; i++) k.shrub(o.x + cos(i * 0.393) * 3.1, o.y + sin(i * 0.393) * 3.1, 0.55, 0.8 + (i % 3) * 0.2);
  for (let i = 0; i < 6; i++) k.lamp(o.x + cos(i * 1.047) * 3.5, o.y + sin(i * 1.047) * 3.5, 0.95, { color: 0xffd9a0, size: 0.22, power: 1.8 }); // prettier-ignore
  k.glow(o.x, o.y, 12, 0xffd8a4, 1.2, y + 0.05);
  const f = face([392.6, 367], [405.6, 379.4]), // outer edge; the wall of the mall is behind it
    deep = 12.4;
  k.solid((b) => {
    b.at(0, 0, 0, 0).ink(0x4f646b, H.glass);
    const v = (u, w, h) => {
      const p = f.at(u, -w);
      return b.P(p[0], h, -p[1]);
    };
    b.quad(v(0, 0, 5.4), v(0, deep, 6.2), v(f.L, deep, 6.2), v(f.L, 0, 5.4));
    b.quad(v(0, 0, 5.36), v(f.L, 0, 5.36), v(f.L, deep, 6.16), v(0, deep, 6.16));
    b.ink(0xe6e6e0, H.steel);
    const rod = (p, q, r) => b.rod([p.x, p.y, p.z], [q.x, q.y, q.z], r, r, 5);
    for (let i = 0; i <= 12; i++) rod(v((i / 12) * f.L, 0, 5.44), v((i / 12) * f.L, deep, 6.24), i % 4 ? 0.07 : 0.16);
    rod(v(0, 0, 5.4), v(f.L, 0, 5.4), 0.16);
    for (let i = 0; i <= 3; i++) rod(v((i / 3) * f.L, 0.6, 0), v((i / 3) * f.L, 0.6, 5.4), 0.13);
    b.ink(0xffe6c0, H.neon);
    rod(v(0.4, 3, 5.4), v(f.L - 0.4, 3, 5.4), 0.05);
    rod(v(0.4, 8, 5.74), v(f.L - 0.4, 8, 5.74), 0.05);
  });
  for (let i = 0; i < 3; i++) k.glow(...f.at(3 + i * 6, -5), 7, 0xffe0b4, 1.4, y);
  const P = people(k, 63);
  P.crowd(9, (r) => f.at(r.in(1, 17), r.in(-10, 1)), y);
}
