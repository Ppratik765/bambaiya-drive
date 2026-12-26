// The plainer buildings of the sports complex and what stands on its pavements, in the hero kit: halls, offices, hostel, shops, booths, stalls.
import { FEET } from './feet.js';
import { PARKS, mid } from './places.js';
import { CAR } from './ground.js';
import { LAMPS } from './site.js';
import { R, C, TURN, face, rimAt, world } from './plan.js';
import { DEG, GATES } from './frame.js';
const hash = (n, m = 0) => {
  const x = Math.sin(n * 127.1 + m * 311.7) * 43758.5453;
  return x - Math.floor(x);
};
function styles(k) {
  const S = (name, from, o) => k.style({ name, from, ...o });
  S('hm-lab', 'block-ribbon', { bay: 3.6, floor: 3.5, wall: 0xdcd8cc, trim: 0x3d6a92, glass: 0x33454c, dirt: 0.4, slab: [0.3, 0.6], street: 'lobby', lit: 0.5 }); // prettier-ignore
  S('hm-hall', 'shed', { bay: 6, floor: 6, wall: 0xcfcabb, trim: 0x6a7d86, side: 0.8, sill: 3.4, head: 0.6, dirt: 0.5, street: 'shutter', ground: 4.4, lit: 0.6, relief: { eave: 0, drain: 0.5 } }); // prettier-ignore
  S('hm-hostel', 'block-balcony', { bay: 3.4, floor: 3.1, wall: 0xe0d6c0, trim: 0x9c5a42, dirt: 0.4, lit: 0.7 });
  S('hm-office', 'block-grid', { bay: 3.6, floor: 3.4, wall: 0xd6d0c2, trim: 0x7b8790, dirt: 0.45, lit: 0.45 });
  S('hm-shops', 'sh-paint', { bay: 4, floor: 3.4, wall: 0xd9cfb8, trim: 0x5b6a70, street: 'shop', ground: 3.4, dirt: 0.4 });
  S('hm-range', 'blank-plaster', { wall: 0xcac4b4, dirt: 0.6, joint: [4, 0] });
}
// pitched roof over a foot of four corners, ridge along the longer side
function gable(k, P, y, rise, style, over = 0.9) {
  const l = (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1]);
  let Q = l(P[0], P[1]) >= l(P[1], P[2]) ? P : [P[1], P[2], P[3], P[0]];
  const c = [0, 1].map((i) => Q.reduce((s, p) => s + p[i], 0) / 4);
  Q = Q.map((p) => {
    const d = l(p, c);
    return [c[0] + ((p[0] - c[0]) * (d + over * 1.4)) / d, c[1] + ((p[1] - c[1]) * (d + over * 1.4)) / d];
  });
  const m = (a, b) => [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2],
    r0 = m(Q[3], Q[0]),
    r1 = m(Q[1], Q[2]);
  k.slope([[...Q[0], y], [...Q[1], y], [...r1, y + rise], [...r0, y + rise]], style); // prettier-ignore
  k.slope([[...Q[2], y], [...Q[3], y], [...r0, y + rise], [...r1, y + rise]], style); // prettier-ignore
  k.solid((g) => {
    g.at(0, 0, 0, 0).ink(0xcfcabb, k.H.plain);
    const p = (a, h) => g.P(a[0], h, -a[1]);
    for (const [a, b, r] of [[Q[3], Q[0], r0], [Q[1], Q[2], r1]]) g.tri(p(a, y), p(b, y), p(r, y + rise)); // prettier-ignore
  });
}
const four = (P) => (P.length === 4 ? P : null);
let ready;
// told when everything here stands, so that the plain blocks of the far view can go
export const whenBuilt = (f) => (ready = f);
export default function* (k) {
  const { H } = k;
  styles(k);
  const F = (id) => FEET[id];
  const block = (id, style, roof, h = F(id).h) => k.tower(F(id).P, 0, h, style, { roof });
  block(12, 'hm-lab', { program: 'office' });
  block(20, 'hm-hostel', { program: 'plain' });
  block(105, 'hm-hostel', { program: 'condo' });
  block(111, 'hm-office', { program: 'plain' });
  block(95, 'hm-office', { program: 'plain' });
  block(30, 'hm-office', { program: 'office' });
  yield;
  for (const [id, roof, rise] of [
    [13, 'roof-sheet', 2.6],
    [22, 'roof-sheet-green', 3],
    [31, 'roof-sheet-blue', 3],
    [54, 'roof-sheet-red', 2.4],
  ]) {
    // prettier-ignore
    const { P, h } = F(id),
      y = h - rise;
    k.tower(P, 0, y, 'hm-hall', { roof: { program: 'none', parapet: 0.3 } });
    if (four(P)) gable(k, P, y + 0.1, rise, roof);
    else k.flat(P, y + 0.4, roof);
  }
  yield;
  k.tower(F(7).P, 0, 6.8, 'hm-range', { roof: { program: 'plain' } });
  for (const id of [70, 72, 74, 25, 143]) k.tower(F(id).P, 0, Math.max(3.6, F(id).h), id === 25 ? 'hm-shops' : 'hm-office', { roof: { program: 'plain' } }); // prettier-ignore
  yield;
  // ---- names: letters over the hall in the west, a wall with the name at the gate on Ramkhamhaeng Road ----
  const f = (p, q) => world(p, q),
    w = f(-7.35 - (R + 9.2), -3.57);
  k.letters({ text: 'ราชมังคลากีฬาสถาน', at: [...w, 7.7], face: 258.75, w: 26, high: 2.7, color: 0xf6f1e4 });
  const g = [9915.5, 1106.5],
    ga = 0.32;
  k.solid((b) => {
    b.at(...g, ga).ink(0xb9b1a2, H.concrete).box(0, 0, 0, 13, 3.3, 0.7).ink(0x3a4a5c, H.stone).box(0, 0.6, 0.38, 12.2, 2.3, 0.1); // prettier-ignore
    b.ink(0xb9b1a2, H.concrete).box(0, 0, 0.9, 14.5, 0.45, 2.4);
  });
  k.sign({ style: 'letters', depth: 0.12, text: 'RAJAMANGALA NATIONAL STADIUM', at: [g[0] + Math.sin(ga) * 0.5, g[1] - Math.cos(ga) * 0.5, 0.85], face: 180 - (ga * 180) / Math.PI, w: 11.4, high: 0.75, color: 0xf6f1e4 }); // prettier-ignore
  k.sign({ style: 'letters', depth: 0.12, text: 'ราชมังคลากีฬาสถาน', at: [g[0] + Math.sin(ga) * 0.5, g[1] - Math.cos(ga) * 0.5, 1.7], face: 180 - (ga * 180) / Math.PI, w: 10, high: 1.1, color: 0xf6f1e4 }); // prettier-ignore
  k.letters({ text: 'INDOOR STADIUM HUAMARK', at: [10037.5, 1422.2, 8.4], face: 180, w: 13, high: 1.2, color: 0xe9eef2 });
  // number of the gate over each of the seven stairs, and which way to it
  GATES.forEach((g, i) => {
    const deg = Math.round(g / 2.5) * 2.5,
      a = deg * DEG,
      high = rimAt(a) > 16, // on the parapet above the stair, or on the rim where the stand is too low for one
      r = high ? face(a, 11.2) + 0.12 : R + 0.4,
      at = [...f(C[0] + Math.cos(a) * r, C[1] + Math.sin(a) * r), high ? 10.55 : rimAt(a) - 1],
      out = 90 - deg - TURN / DEG;
    k.sign({ style: 'lightbox', depth: 0.1, text: `GATE ${i + 1}`, th: `ประตู ${i + 1}`, at, face: out, w: 4.6, high: 1.7, bg: 0x17407f, color: 0xffffff, bright: 0.8 }); // prettier-ignore
  });
  // ---- pools of light under the lamps ----
  for (const [x, y] of LAMPS) k.glow(x, y, 13, 0xffca8c, 0.85);
  yield;
  // ---- stalls, booths, planters, bollards round the plaza ----
  const stall = k.prop('stadium stall', (b) => {
    b.ink(0x5b5f62, H.steel);
    for (const s of [-1, 1]) for (const t of [-1, 1]) b.rod([s * 1.2, 0, t * 0.9], [s * 1.2, 2.15, t * 0.9], 0.03, 0.03, 4);
    b.ink(0xffffff, H.cloth);
    for (const t of [-1, 1]) b.quad(b.P(-1.5 * t, 2.1, 1.25 * t), b.P(1.5 * t, 2.1, 1.25 * t), b.P(1.5 * t, 2.7, 0), b.P(-1.5 * t, 2.7, 0), null, [[0, 0], [3, 0], [3, 1.3], [0, 1.3]]); // prettier-ignore
    b.ink(0x8a8d8f, H.steel).box(0, 0, 0.25, 2.3, 0.82, 0.8).ink(0xd8d4c8, H.plain).box(0, 0.82, 0.25, 2.4, 0.04, 0.9);
    const goods = [0x2f5b9e, 0xb23a33, 0xe8e4d8, 0x2f5b9e, 0xe0ab2c, 0xb23a33];
    for (let i = 0; i < 7; i++) b.ink(goods[i % 6], H.cloth).box(-0.95 + i * 0.32, 1.2, -0.85, 0.22, 0.75, 0.03);
    for (let i = 0; i < 8; i++) b.ink(goods[(i * 5) % 6], H.plain).box(-0.9 + (i % 4) * 0.58, 0.87, 0.05 + ((i / 4) | 0) * 0.4, 0.42, 0.1 + 0.16 * hash(i), 0.3); // prettier-ignore
    b.ink(0xffe2b0, H.neon).box(0, 2.0, 0.3, 1.2, 0.05, 0.05);
  }, { range: 420 }); // prettier-ignore
  const CLOTH = [0x2f5b9e, 0xb23a33, 0xe8e4d8, 0x2f7f6a, 0xe0ab2c];
  const ring = (deg, r) => [mid[0] + Math.cos((deg * Math.PI) / 180) * r, mid[1] + Math.sin((deg * Math.PI) / 180) * r];
  // two rows by the southern gates, one in the east where the crowd comes from the car parks; degrees on the map
  for (const [a0, a1, r, s] of [
    [262, 276, 140.6, 1],
    [286, 303, 140.6, 1],
    [20, 38, 140.6, 1],
    [58, 70, 140.6, 1],
  ])
    // prettier-ignore
    for (let a = a0; a <= a1; a += 1.65) {
      const [x, y] = ring(a, r);
      stall(x, y, 0.05, { a: (a * Math.PI) / 180 + (s * Math.PI) / 2, color: CLOTH[(hash(a) * 5) | 0] });
      if (Math.round(a * 10) % 3 === 0) k.glow(x, y, 6, 0xffdcae, 0.8);
    }
  const booth = k.prop('stadium booth', (b) => {
    b.ink(0xd9d3c4, H.plain).box(0, 0, 0, 3.2, 2.5, 2.2).ink(0x2f5b9e, H.plain).box(0, 2.5, 0.2, 3.8, 0.25, 3);
    b.ink(0xffe9c4, H.neon).box(0, 1.15, 1.11, 2.4, 0.95, 0.04).ink(0x9aa0a3, H.steel).box(0, 1.02, 1.25, 2.6, 0.06, 0.35);
  }, { range: 700 }); // prettier-ignore
  for (const a of [255, 280, 283, 307, 42, 45, 74, 77, 125, 340]) booth(...ring(a, 137), 0.05, { a: (a * Math.PI) / 180 + Math.PI / 2 }); // prettier-ignore
  const bench = k.prop('stadium bench', (b) => {
    b.ink(0xb9b1a2, H.concrete).box(-0.8, 0, 0, 0.18, 0.42, 0.42).box(0.8, 0, 0, 0.18, 0.42, 0.42).box(0, 0.42, 0, 2.1, 0.09, 0.5);
  }, { range: 260 }); // prettier-ignore
  for (let a = 0; a < 360; a += 7.5) {
    if (hash(a) < 0.35) continue;
    k.part('planter', ...ring(a + 2, 142.2), 0.05, { a: (a * Math.PI) / 180 + Math.PI / 2 });
    if (hash(a, 2) < 0.6) bench(...ring(a + 3.1, 141.8), 0.05, { a: (a * Math.PI) / 180 + Math.PI / 2 });
  }
  yield;
  // ---- parked cars ----
  const car = k.prop('stadium-car', () => {}),
    paint = [0xd9dadb, 0x9a9da0, 0x1d1f22, 0xe9e7e1, 0x6b1a1a, 0x243a5c, 0x4b4f52, 0xb9b2a2];
  let n = 0;
  for (const [x, y, a, L, rows, share] of PARKS) {
    const D = CAR.deep * 2 + CAR.lane,
      c = Math.cos(a),
      s = Math.sin(a);
    for (let i = 0; i < rows; i++)
      for (const side of [-1, 1])
        for (let u = -L / 2 + CAR.bay / 2; u < L / 2; u += CAR.bay) {
          if (hash(++n, 3) > share) continue;
          const v = (i - (rows - 1) / 2) * D + side * 2.65;
          car(x + c * u - s * v, y + s * u + c * v, 0.05, { a: a + (Math.PI / 2) * (hash(n) < 0.5 ? 1 : -1), color: paint[(hash(n, 7) * 8) | 0] }); // prettier-ignore
        }
  }
  k.step(() => ready?.());
}
