// Who comes to the market: shoppers in the lane and the alleys, food carts with their steam, buses, taxis and tuk-tuks at the gates, trees, lamps.
import { hooks, later } from '../../hooks.js';
import { addLamps } from '../../lights.js';
import { plant } from '../../trees.js';
import { walkway, crowd, remove } from '../../mod/people.js';
import { kinds, COLOURS, cartOf } from '../../hero/furniture.js';
import { parked } from '../../traffic.js';
import { Q } from '../../engine.js';
import { BLOCKS, W, C, B, frame } from './plan.js';
import { LANE, TOWER, dice, rail } from './sheds.js';
const KEY = 'chatuchak',
  Y = 0.12;
// ---- people: many on a market day, a few guards and cleaners after closing ----
let hours = -1,
  going = null; // the list being written, a few walks at a time
const keys = [];
export function people(h) {
  const n = h < 5.5 ? 0 : h < 8 ? 1 : h < 9.5 ? 2 : h < 18.3 ? 3 : h < 21.5 ? 2 : h < 23 ? 1 : 0;
  if (n === hours) return;
  hours = n;
  for (const k of keys.splice(0)) remove(k);
  const it = (going = n ? shoppers(n) : null),
    step = () => going === it && !it.next().done && later(step);
  if (it) later(step);
}
// each part of the market has a key of its own: adding to a long list copies all of it
function key(k) {
  k = KEY + k;
  if (!keys.includes(k)) keys.push(k);
  return k;
}
function* shoppers(n) {
  const k = [0, 0.18, 0.55, 1][n] * (Q.near < 2000 ? 0.5 : 1),
    way = (f, u0, v0, u1, v1, d, w = 1.5, s = 'out') => walkway(key(s), [[...f(u0, v0), Y], [...f(u1, v1), Y]], { width: w, perMetre: d * k }); // prettier-ignore
  // the lane, both sides of the tents and under the canopies
  const R = rail(LANE.mid);
  for (const [o, d, w] of [
    [4.3, 0.85, 3.4],
    [-4.3, 0.85, 3.4],
    [7.6, 0.75, 2.6],
    [-7.6, 0.75, 2.6],
  ]) {
    walkway(key('lane' + o), R.map(({ p, n: q }) => [p[0] + q[0] * o, p[1] + q[1] * o, Y]), { width: w, perMetre: d * k }); // prettier-ignore
    yield;
  }
  crowd(key('tower'), TOWER[0] - 6, TOWER[1] - 7, Y, Math.round(26 * k), 6);
  crowd(key('tower'), TOWER[0] + 7, TOWER[1] + 6, Y, Math.round(20 * k), 5);
  for (const [i, b] of BLOCKS.entries()) {
    const top = b.rows[0][0] + 3,
      low = b.rows[b.rows.length - 1][0] - 3;
    for (const [j, [v, u0, u1]] of b.rows.entries()) {
      way(b.f, u0, v, u1, v, n === 3 ? 0.4 : 0.08, 1.5, `${i}-${j >> 2}`);
      if (j % 4 === 3) yield;
    }
    for (const [u, w, rows] of b.caps) if (rows.length > 1) way(b.f, u, top, u, low, 0.75, Math.max(1.2, w - 1.8), i + 'c');
    yield;
  }
  // outside, along the pavements and at the gates
  way(W, -46, 40, 262, 40, 0.32, 4);
  way(W, -110, -98, 150, -98, 0.32, 4);
  way(C, -60, -66, 92, -66, 0.3, 4);
  way(C, -74, 60, -74, -48, 0.4, 3);
  way(B, -84, -13, 82, -13, 0.25, 4);
  yield;
  walkway(key('road'), [[1884, 6172, Y], [1880, 6300, Y]], { width: 2.6, perMetre: 0.35 * k }); // prettier-ignore
  walkway(key('road'), [[1921, 5932, Y], [1937, 5950, Y], [1938, 6070, Y]], { width: 2.6, perMetre: 0.4 * k }); // prettier-ignore
  const P = frame(1968, 6224, 3);
  way(P, -62, 12, 80, 12, 0.35, 5, 'plaza');
  way(P, 18, 72, 18, -50, 0.35, 5, 'plaza');
  crowd(key('plaza'), ...P(21.5, 11.5), Y, Math.round(24 * k), 9);
}
// ---- street furniture that the rest of the city already has models for ----
export function carts() {
  if (!kinds.steam) return later(carts); // made last, once the streets are being furnished
  const r = dice(515),
    rows = {};
  const put = (k, e, n, a, v, s = 1) => {
    const c = COLOURS[k]?.[v % COLOURS[k].length] ?? [1, 1, 1];
    (rows[k] ??= []).push(e, 0.1, -n, a, s, s, s, v, c[0], c[1], c[2], r());
    if (kinds[k + 'Kit']) (rows[k + 'Kit'] ??= []).push(...rows[k].slice(-12));
  };
  const cart = (e, n, a) => {
    const v = Math.floor(r() * 8);
    put(cartOf(v), e, n, a, v);
    if ([0, 3, 4].includes(v)) (rows.steam ??= []).push(e, 0.1, -n, a, 1, 1, 1, 0, 1, 1, 1, r());
    if (r() < 0.6) put('stools', e - Math.sin(a) * -2.1, n + Math.cos(a) * -2.1, a, Math.floor(r() * 5));
  };
  const M = rail(LANE.mid);
  for (let i = 1; i < M.length; i++) {
    const [p, q] = [M[i - 1].p, M[i].p],
      l = M[i].s - M[i - 1].s,
      a = Math.atan2(q[1] - p[1], q[0] - p[0]);
    for (let s = 9; s < l - 6; s += 11 + r() * 9) {
      const o = r() < 0.5 ? 2.6 : -2.6,
        x = p[0] + ((q[0] - p[0]) * s) / l - Math.sin(a) * o,
        y = p[1] + ((q[1] - p[1]) * s) / l + Math.cos(a) * o;
      if (Math.hypot(x - TOWER[0], y - TOWER[1]) > 9) cart(x, y, a + (o > 0 ? 0 : Math.PI));
    }
  }
  const side = (f, u0, u1, v, a) => {
    for (let u = u0; u < u1; u += 13 + r() * 16) cart(...f(u, v), f.a + a);
  };
  side(W, -40, 258, 42.6, Math.PI);
  side(W, -108, 148, -99.6, 0);
  side(C, -56, 90, -67.4, 0);
  side(B, -80, 80, -15.4, 0);
  for (let i = 0; i < 9; i++) put('scooters', ...W(-30 + i * 31, 44.8), W.a + Math.PI / 2, i);
  for (const k in rows) kinds[k]?.set('22_28_' + KEY, new Float32Array(rows[k]));
}
// ---- waiting at the gates ----
export function wheels() {
  const r = dice(77),
    L = [],
    add = (k, e, n, a, col, tone = 0, vr = 0) => L.push({ k, x: e, z: -n, a, col, tone, vr, sd: r() * 0.99, fl: 0 });
  // tour coaches along the ring road, as in the photograph
  const COACH = [[[0.16, 0.03, 0.32], 0], [[0.7, 0.68, 0.66], 0], [[0.2, 0.03, 0.34], 0], [[0.02, 0.14, 0.52], 2], [[0.6, 0.05, 0.2], 2]]; // prettier-ignore
  const O = frame(2243, 6151, 60.6);
  for (let i = 0; i < 6; i++) add('bus', ...O(-16 + i * 3.4, -18), O.a + Math.PI / 2 + (r() - 0.5) * 0.03, ...COACH[i % 5]);
  const TAXI = [[[0.72, 0.045, 0.24], 0], [[0.015, 0.2, 0.05], 1], [[0.02, 0.1, 0.45], 0], [[0.7, 0.16, 0.01], 0], [[0.6, 0.38, 0.01], 0]]; // prettier-ignore
  for (let i = 0; i < 9; i++) add('sedan', ...C(-20 + i * 6.4 + r(), -75.4), C.a + Math.PI, ...TAXI[Math.floor(r() * 5)], 1);
  for (let i = 0; i < 7; i++) add('sedan', ...W(-96 + i * 7 + r(), -104.8), W.a, ...TAXI[Math.floor(r() * 5)], 1);
  const TUK = [[[0.02, 0.09, 0.42], 1], [[0.02, 0.2, 0.09], 1], [[0.45, 0.02, 0.02], 4], [[0.55, 0.3, 0.01], 4]]; // prettier-ignore
  for (let i = 0; i < 8; i++) add('tuk', ...C(42 + i * 3.9, -75.4), C.a + Math.PI, ...TUK[i % 4], i % 2);
  for (let i = 0; i < 5; i++) add('tuk', ...B(-74 + i * 4.2, -21), B.a, ...TUK[(i + 1) % 4], i % 2);
  // vans and pickups of the stallholders on the west side of the ring road
  const PAINT = [[0.74, 0.74, 0.73], [0.46, 0.47, 0.48], [0.03, 0.03, 0.035], [0.33, 0.012, 0.015], [0.02, 0.05, 0.17], [0.68, 0.68, 0.66]]; // prettier-ignore
  for (let u = -38; u < 250; u += 5.9) if (r() < 0.72) add(r() < 0.4 ? 'pickup' : r() < 0.5 ? 'van' : 'sedan', ...W(u, 49.4), W.a + (r() < 0.5 ? Math.PI : 0), PAINT[Math.floor(r() * 6)]); // prettier-ignore
  parked.set(KEY, L);
}
// ---- trees where the photograph has them, and light ----
export function green() {
  const M = frame(1990, 6115, 3),
    r = dice(33),
    T = [];
  const at = (f, u, v, h, k) => {
    const [e, n] = f(u, v);
    T.push([e, -n, h, k]);
  };
  for (const [u, v, h] of [[24, 24, 11], [31, 19, 13], [25, 14, 12], [34, 12, 11], [38, 25, 10], [33, -16, 10], [22, -19, 9], [15, -20, 10], [4, -23, 9], [-8, -23, 10], [-3, -28, 9], [-20, -23, 8], [38, -20, 9], [-58, 12, 9], [-72, 11, 8], [-88, 12, 10], [-14, 4, 6], [45, 50, 9], [55, 46, 10], [64, 44, 8]]) at(M, u, v, h, r() < 0.6 ? 'angsana' : 'fig'); // prettier-ignore
  // outside the ring road they stand in clumps, thick behind the sheds at the bend and few further up
  const clump = (f, u, v, n, h) => {
    for (let i = 0; i < n; i++) at(f, u + (r() - 0.5) * 3.4 * n, v + (r() - 0.5) * 3, h * (0.55 + r() * 0.6), r() < 0.5 ? 'angsana' : r() < 0.6 ? 'tamarind' : 'fig'); // prettier-ignore
  };
  for (const [u, n, h] of [[-96, 3, 11], [-66, 2, 9], [-34, 4, 12], [38, 1, 7], [66, 3, 10], [104, 1, 6], [140, 2, 9]]) clump(W, u, -107.2, n, h); // prettier-ignore
  for (let u = -92; u < 28; u += 9 + r() * 7) clump(W, u, -128.5, 1 + Math.floor(r() * 3), 10 + r() * 4);
  for (let y = 5950; y < 6300; y += 17 + r() * 13) if (y < 6072 || y > 6176) T.push([1882.5 - (y > 6100 ? (y - 6140) * 0.045 : -8), -y, 5 + r() * 4, r() < 0.5 ? 'mango' : 'angsana']); // prettier-ignore
  plant(KEY, T);
}
export function lamps() {
  const L = [],
    M = rail(LANE.mid),
    on = (e, n, y, s) => L.push([e, y, -n, s]);
  for (let i = 1; i < M.length; i++) {
    const [p, q] = [M[i - 1].p, M[i].p],
      l = M[i].s - M[i - 1].s,
      d = [(q[0] - p[0]) / l, (q[1] - p[1]) / l];
    for (let s = 4; s < l; s += 9.2) for (const o of [6.4, -6.4]) on(p[0] + d[0] * s - d[1] * o, p[1] + d[1] * s + d[0] * o, 4.4, 0.22); // prettier-ignore
  }
  for (let u = -40; u < 260; u += 26) on(...W(u, 46), 7.5, 0.5);
  for (let u = -108; u < 150; u += 26) on(...W(u, -102), 7.5, 0.5);
  for (let u = -58; u < 95; u += 26) on(...C(u, -70), 7.5, 0.5);
  addLamps(KEY, L);
}
export const start = () => hooks.hour.push(people);
