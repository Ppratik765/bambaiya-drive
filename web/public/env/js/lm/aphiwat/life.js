// What moves and grows here: trains that come and go on the viaducts, taxis and buses at the kerb, travellers, trees, street lamps.
import { Q } from '../../engine.js';
import { parked } from '../../traffic.js';
import { walkway, crowd } from '../../mod/people.js';
import { plant } from '../../trees.js';
import { addLamps } from '../../lights.js';
import { world, local, ANG, LOW, PLAT, PLATFORMS, END, MASTS, MAST_H, PLOTS, SLABS } from './plan.js';
import { RUNS } from './tracks.js';
import { decode, dice, row } from './yard.js';
import { COURTS, KIOSKS } from './fine.js';
import { runners } from './stage.js';
import { STOCK, plain } from './trains.js';
const KEY = 'aphiwat';
const RED = [0.5, 0.012, 0.03],
  PLUM = 0x5a2a72,
  UP = 0.16; // rail above the bed
// ---- trains standing in the hall ----
// [track, middle, sets: letters of vehicles from south to north, colour]. r red commuter train of four, L diesel, e express coach, o old coach
const STANDING = [
  [-61, -20, 'Leeeeeeeee', PLUM],
  [-78, 90, 'ooooooL', 0x2f5f9a],
  [1, -30, 'rrrr', 0],
  [22, 70, 'eeeeeeeeL', PLUM],
  [26, -120, 'oooooooL', 0x9a3030],
  [42, 150, 'rrrr', 0],
  [-37, 160, 'rrrr', 0],
];
export function standing(stock) {
  const put = (kind, s, t, turn, code, colour, seed) => {
    const [x, y] = world(s, t);
    (stock[kind] ??= []).push(...row(x, LOW + UP, -y, ANG + (turn ? Math.PI : 0), code + 16, colour, seed));
  };
  for (const [t, m, word, colour] of STANDING) {
    const L = [...word].map((c) => STOCK[{ r: 'mid', L: 'loco', e: 'coach', o: 'coach' }[c]].L);
    let s = m - L.reduce((a, l) => a + l, 0) / 2;
    [...word].forEach((c, i) => {
      const mid = s + L[i] / 2;
      if (c === 'r') put(i && i < word.length - 1 ? 'mid' : 'cab', mid, t, !i, 0, RED, 0.3);
      else if (c === 'L') put('loco', mid, t, !i, 3, colour === PLUM ? 0x5a2a72 : 0xc05a1a, 0.4);
      else put('coach', mid, t, false, c === 'e' ? 1 : 2, colour, 0.2 + i * 0.07);
      s += L[i];
    });
  }
}
// ---- trains that run ----
class Way {
  constructor(P) {
    this.P = P;
    this.len = [0];
    for (let i = 1; i < P.length; i++) this.len.push(this.len[i - 1] + Math.hypot(P[i][0] - P[i - 1][0], P[i][1] - P[i - 1][1]));
    this.all = this.len.at(-1);
    this.k = 1;
  }
  at(d) {
    const L = this.len;
    let k = this.k;
    while (k > 1 && L[k - 1] > d) k--;
    while (k < L.length - 1 && L[k] < d) k++;
    this.k = k;
    const f = (d - L[k - 1]) / (L[k] - L[k - 1] || 1),
      a = this.P[k - 1],
      b = this.P[k];
    return [a[0] + (b[0] - a[0]) * f, a[1] + (b[1] - a[1]) * f, a[2] + (b[2] - a[2]) * f];
  }
}
const inside = (t, s0) => [...world(s0, t), LOW]; // start of a run, at the buffers under the roof
const north = [inside(-19, -120), inside(-19, END), ...decode(RUNS.north, 3)],
  west = [inside(42, -60), inside(42, END), ...decode(RUNS.west, 3)],
  main = decode(RUNS.main, 3);
// lines with wires over them: [points, side of the masts, from, to in metres]
export const WIRED = [
  [north, -1, 0, 2000],
  [west, 1, 0, 1700],
  [main, -1, 700, 3700],
];
let runs = null,
  red = null;
export function schedule() {
  runs = [
    { way: new Way(north), cars: 'rmmr', v: 17, wait: 45, off: 0.12 },
    { way: new Way(west), cars: 'rmmr', v: 17, wait: 60, off: 0.47 },
    { way: new Way(main), cars: 'Leeeeeeee', v: 15, wait: 30, off: 0.35, through: true, colour: PLUM },
  ];
  for (const r of runs) {
    r.L = [...r.cars].map((c) => STOCK[{ r: 'cab', m: 'mid', L: 'loco', e: 'coach' }[c]].L);
    r.long = r.L.reduce((a, l) => a + l, 0);
    r.go = r.way.all - r.long; // way the rear of the train can cover
    r.time = r.go / r.v + 60;
    r.cycle = r.through ? r.time + r.wait : 2 * (r.time + r.wait);
  }
  red = {
    r: runners(STOCK.cab.near, 6, 'aphiwat run cab'),
    m: runners(STOCK.mid.near, 6, 'aphiwat run car'),
    e: runners(STOCK.coach.near, 10, 'aphiwat run coach'),
    L: runners(STOCK.loco.near, 2, 'aphiwat run diesel'),
    far: runners(plain(false), 20, 'aphiwat run far'),
  };
}
const hex = (h) => [16, 8, 0].map((s) => (((h >> s) & 255) / 255) ** 2.2);
let clock = 0;
export function run(dt, eye) {
  if (!runs) return;
  clock += Math.min(dt, 0.1);
  for (const r of runs) {
    let q = (clock + r.off * r.cycle) % r.cycle,
      back = false;
    if (!r.through && q > r.cycle / 2) {
      q -= r.cycle / 2;
      back = true;
    }
    // speeds up over the first minute and slows down over the last
    const T = Math.max(0, Math.min(1, (q - r.wait) / r.time)),
      e = 0.12,
      f = T < e ? (T * T) / (2 * e) : T > 1 - e ? 1 - e - (1 - T) ** 2 / (2 * e) : T - e / 2,
      d0 = (back ? 1 - f / (1 - e) : f / (1 - e)) * r.go;
    let d = d0;
    const hue = r.colour ? hex(r.colour) : RED;
    [...r.cars].forEach((c, i) => {
      const l = r.L[i],
        a = r.way.at(d + l * 0.17),
        b = r.way.at(d + l * 0.83),
        x = (a[0] + b[0]) / 2,
        y = -(a[1] + b[1]) / 2,
        far = Math.hypot(x - eye.x, y - eye.z) > 420,
        turn = c === 'r' && i === 0 ? Math.PI : 0,
        yaw = Math.atan2(b[1] - a[1], b[0] - a[0]) + turn;
      if (Math.hypot(x - eye.x, y - eye.z) < 3500)
        red[far ? 'far' : c].put(x, (a[2] + b[2]) / 2 + UP + 0.04, y, yaw, far ? l / 19.8 : 1, 1, 1, { r: 0, m: 0, e: 1, L: 3 }[c] + (Math.abs(local(x, -y)[0]) < END - 8 ? 16 : 0), ...hue, 0.3 + i * 0.07); // prettier-ignore
      d += l;
    });
  }
  for (const k in red) red[k].flush();
}
// ---- vehicles at the kerb: handed to the traffic, which draws them with its own ----
export function vehicles() {
  const r = dice(7),
    TAXI = [0xe0a800, 0xd83a78, 0x1f8a4a, 0xe06a10, 0x2a4fa0],
    L = [],
    stand = (k, x, y, a, c, vr = 0, tone = 0) =>
      L.push({ k, x, z: -y, a, col: hex(c), vr, tone, sd: (L.length * 0.618) % 1, fl: 0 }),
    put = (k, s, t, dir, ...look) => stand(k, ...world(s, t), ANG + (dir < 0 ? Math.PI : 0) + (r() - 0.5) * 0.03, ...look);
  // the taxi rank along the front, set down on the other side, buses further on
  for (let i = 0; i < 19; i++) put('sedan', -6 + i * 6.1, 148.6, 1, TAXI[Math.floor(r() * 5)], 1);
  for (let i = 0; i < 9; i++)
    if (r() < 0.75) put('sedan', -118 + i * 7.4, 148.6, 1, TAXI[Math.floor(r() * 5)], r() < 0.7 ? 1 : 0);
  for (let i = 0; i < 14; i++) if (r() < 0.7) put('sedan', 66 + i * 7, -153.4, -1, i % 3 ? TAXI[i % 5] : 0xd0d2d4, i % 3 ? 1 : 0);
  const CITY = [[0xdacfb4, 1, 5], [0x2a62a8, 2, 4], [0xd9d6cc, 2, 6], [0xdacfb4, 1, 5], [0xe0922a, 2, 2]]; // prettier-ignore
  CITY.forEach((look, i) => put('bus', 142 + i * 14, 149.2, 1, ...look));
  // coaches parked under the expressway
  const lot = [-424, -437, -440, -445, -448, -453, -457, -461, -466, -475, -489, -500, -514]; // prettier-ignore
  lot.forEach(
    (s, i) =>
    stand('bus', ...world(s, 37 - i * 0.6), ANG - 1.57 + 0.28, [0xe8dcc0, 0xe6c878, 0xe8dcc0, 0xe6c878, 0xc22c30, 0xc22c30, 0xe8e2d4, 0xc22c30, 0xe6dcc4, 0xe9e6de, 0xe6dcc4, 0xc22c30][i % 12], 4), // prettier-ignore
  );
  parked.set(KEY, L);
}
// ---- people ----
// a few lists instead of one: each new group copies the list it joins
let asked = 0;
const key = () => KEY + ' ' + (asked++ >> 3);
export function people() {
  const few = Q.near < 2000 ? 0.5 : 1,
    way = (pts, h, width, perMetre) => walkway(key(), pts.map(([s, t]) => [...world(s, t), h]), { width, perMetre: perMetre * few }), // prettier-ignore
    group = (s, t, h, n, r, a) => crowd(key(), ...world(s, t), h, Math.round(n * few), r, a);
  way([[-30, 145], [-30, 101]], 0.33, 11, 1.2); // prettier-ignore
  way([[-120, 142.5], [250, 142.5]], 0.14, 5, 0.22); // prettier-ignore
  way([[-110, 130.5], [-42, 130.5]], 0.32, 8, 0.5); // prettier-ignore
  way([[-18, 130.5], [246, 130.5]], 0.32, 8, 0.45); // prettier-ignore
  way([[-120, -136], [250, -136]], 0.32, 8, 0.3); // prettier-ignore
  for (const s of [73.5, 133.5, 193.5]) way([[s, 138], [s, 100]], 0.34, 7, 0.45); // prettier-ignore
  for (const s of [-46.5, 59, 138, 188]) way([[s, -145], [s, -99]], 0.34, 6, 0.35); // prettier-ignore
  way([[-128, 60], [-128, 95]], 0.3, 6, 0.3); // prettier-ignore
  way([[190, 214], [20, 214]], 0.05, 40, 0.1); // prettier-ignore
  group(-26, 120, 0.33, 16, 6);
  group(-36, 120, 0.33, 12, 5);
  for (let i = 0; i < 6; i++) group(5 + i * 18, 145.2, 0.14, 5, 2.2, -0.4);
  for (let i = 0; i < 4; i++) group(150 + i * 14, 145, 0.14, 9, 3, -0.4);
  // customers on either side, and whoever serves them
  for (const [s, t] of KIOSKS) for (const d of [-1, 1]) crowd(key(), ...world(s + d * 0.7, t + d * 0.66), 0.4, 1, 0.05, d > 0 ? ANG - Math.PI / 2 : ANG + Math.PI / 2); // prettier-ignore
  for (const [s, t] of KIOSKS)
    for (const d of [-3, 3]) group(s, t + d, 0.32, 3, 1.4, d > 0 ? ANG + Math.PI / 2 : ANG - Math.PI / 2);
  PLATFORMS.forEach(([p, q], i) => {
    const h = LOW + PLAT;
    way([[-200, p + 2.6], [200, p + 2.6]], h, 1.6, [0.14, 0.1, 0.24, 0.24, 0.2, 0.14][i]); // prettier-ignore
    way([[200, q - 2.6], [-200, q - 2.6]], h, 1.6, [0.14, 0.1, 0.24, 0.24, 0.2, 0.14][i]); // prettier-ignore
    for (let k = -3; k <= 3; k++) group(k * 38 + i * 5, (p + q) / 2 + (k % 2 ? 3 : -3), h, 5, 3);
  });
  for (const [s, t] of [[-100, 384], [-220, 397], [-60, 397]]) group(s, t, 0.1, 3, 4); // prettier-ignore
}
// ---- trees and lamps ----
// how far a point lies inside an outline, in metres; below 0 outside
const depth = (P, x, y) => {
  let c = false,
    m = 1e9;
  for (let i = 0, j = P.length - 1; i < P.length; j = i++) {
    const a = P[j][0],
      b = P[j][1],
      p = P[i][0] - a,
      q = P[i][1] - b,
      f = Math.max(0, Math.min(1, ((x - a) * p + (y - b) * q) / (p * p + q * q))),
      u = a + p * f - x,
      v = b + q * f - y;
    if (b > y !== b + q > y && x < (p * (y - b)) / q + a) c = !c;
    m = Math.min(m, u * u + v * v);
  }
  return c ? Math.sqrt(m) : -1;
};
function plots(r, T, few) {
  for (const { P, trees, dense } of PLOTS) {
    const X = P.map((p) => p[0]),
      Y = P.map((p) => p[1]),
      [x0, x1, y0, y1] = [Math.min(...X), Math.max(...X), Math.min(...Y), Math.max(...Y)],
      step = trees ? 7.5 : dense ? 3.4 : 3.8;
    for (let x = x0; x < x1; x += step)
      for (let y = y0; y < y1; y += step) {
        const a = x + r() * step * 0.8,
          b = y + r() * step * 0.8,
          luck = r();
        if (r() < few || luck > (trees ? 0.85 : dense ? 0.7 : 0.62)) continue;
        const d = depth(P, a, b),
          // patches of weeds in the middle, bushes along the edges
          weeds = Math.sin(a * 0.19 + 1) + Math.sin(b * 0.23) + Math.sin((a + b) * 0.11) > 1.1;
        if (d < 1.2) continue;
        if (trees) T.push([a, -b, 3.5 + r() * 3.5, r() < 0.3 ? 'angsana' : r() < 0.5 ? 'rain2' : 'mango']);
        else if (dense || d < 5 || luck < (weeds ? 0.4 : 0.03)) T.push([a, -b, (weeds && d > 5 ? 0.7 : 1.3) + r() * r() * 2.4, r() < 0.62 ? 'mango' : 'shrub']); // prettier-ignore
      }
  }
  // seedlings in the joints of the white pavement
  const [L, R] = SLABS;
  for (let i = 1; i < L.length; i++)
    for (let k = 0; k < 16; k++) {
      const u = r(),
        v = r(),
        at = (P, c) => P[i - 1][c] + (P[i][c] - P[i - 1][c]) * u,
        [s, t] = local(at(L, 0) + (at(R, 0) - at(L, 0)) * v, at(L, 1) + (at(R, 1) - at(L, 1)) * v),
        [x, y] = world(Math.round(s / 4.6) * 4.6, Math.round(t / 4.6) * 4.6);
      if (r() > few) T.push([x, -y, 0.7 + r() * 1.5, r() < 0.7 ? 'mango' : 'shrub']);
    }
}
export function green() {
  const r = dice(31),
    T = [],
    put = (s, t, h, kind) => {
      const [x, y] = world(s, t);
      T.push([x, -y, h, kind]);
    };
  // the square north-east of the station: young trees in rows, as the photograph shows them
  for (let s = 8; s < 140; s += 9.4)
    for (let t = 190; t < 250; t += 9.4)
      if (t < 206 + s * 0.42 && r() < 0.93) put(s + r(), t + r(), 3.4 + r() * 1.8, r() < 0.12 ? 'trumpet' : 'mango');
  for (let s = 6; s < 92; s += 7) put(s, 184 + r() * 2, 5 + r() * 2.5, 'mast');
  for (const [p, q, t] of COURTS) for (let s = p + 7; s < q; s += 15) for (const d of [-4.6, 4.6]) if (r() < 0.8) put(s, t + d, 5 + r() * 2.5, r() < 0.5 ? 'frangipani' : 'trumpet'); // prettier-ignore
  for (const t of [56, 68, 80, 92]) put(-133, t, 4.6 + r(), 'frangipani');
  // along both roads
  for (let s = -120; s < 250; s += 17)
    if (Math.abs(s - 24) > 9 && Math.abs(s + 30) > 12 && !(s > 36 && s < 214) && s > -58) put(s, 144.6, 6 + r() * 1.5, 'angsana');
  for (let s = -126; s < 252; s += 13) if (Math.abs(s - 24) > 9 && !(s > 62 && s < 146)) put(s, -146, 7 + r() * 2, 'angsana');
  // green belt south-west of the plant block, weeds along the depot
  for (let s = -400; s < -268; s += 11) put(s, -138 - r() * 7, 7 + r() * 3, r() < 0.5 ? 'rain2' : 'angsana');
  for (let i = 0; i < 46; i++) put(-300 + r() * 420, r() < 0.5 ? 305 + r() * 5 : 358 + r() * 12, 0.8 + r() * 1.6, 'shrub');
  for (let i = 0; i < 40; i++) put(-300 + r() * 300, 186 + r() * 8 + 0, 0.7 + r() * 1.3, 'shrub');
  plots(r, T, Q.near < 2000 ? 0.25 : 0);
  plant(KEY, T);
}
export const LAMPS = []; // [s, t, turn] of the street lamps
for (let s = -122; s < 260; s += 32) LAMPS.push([s, 164, 0]);
for (let s = -110; s < 260; s += 32) LAMPS.push([s, -149.6, 0]);
for (let s = 20; s < 140; s += 38) LAMPS.push([s, 200, 0], [s + 14, 232, 0]);
export function light() {
  const L = [],
    put = (s, h, t, p) => {
      const [x, y] = world(s, t);
      L.push([x, h, -y, p]);
    };
  for (const [s, t] of LAMPS) for (const d of [-1.6, 1.6]) put(s, 8.7, t + d, 0.6);
  for (const [s, t] of MASTS) put(s, MAST_H, t, 1.4);
  for (let s = -110; s < 250; s += 24) for (const t of [130.5, -136]) if (t < 0 || Math.abs(s + 30) > 10) put(s, 13.8, t, 0.5);
  for (const s of [-48, -36, -24, -12]) put(s, 14.8, 107, 0.6);
  addLamps(KEY, L);
}
