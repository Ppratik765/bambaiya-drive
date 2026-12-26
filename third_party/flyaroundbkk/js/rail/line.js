// The course of the four tracks: points, directions, chainage, and the test that takes the generated viaduct away where this one stands.
// Everything in metres on the plan: x east, y north. Also loaded by the workers, so nothing here may need three.js.
import { RAW } from './data.js';
import { lines } from '../lm/aphiwat/clear.js';
export { PIERS } from './data.js';
export const STEP = 2; // metres between points after smoothing
const decode = (a) => {
  const P = [];
  let p = [0, 0, 0];
  for (let i = 0; i < a.length; i += 3) P.push((p = [p[0] + a[i], p[1] + a[i + 1], p[2] + a[i + 2]]));
  return P.map((q) => q.map((v) => v / 100));
};
// metres taken off the first and the last end, so that every track stops over a pier
const TRIM = { A: [13.6, 0], B: [13.6, 0], C: [16.4, 10.8], D: [16.4, 10.8] };
function trim(P, l) {
  while (P.length > 2) {
    const [a, b] = P,
      d = Math.hypot(b[0] - a[0], b[1] - a[1]);
    if (d > l) return [a.map((v, i) => v + ((b[i] - v) * l) / d), ...P.slice(1)];
    l -= d;
    P = P.slice(1);
  }
  return P;
}
const knots = Object.fromEntries(
  Object.entries(RAW).map(([k, a]) => [k, trim(trim(decode(a), TRIM[k][0]).reverse(), TRIM[k][1]).reverse()]),
);
// a smooth curve through the knots, resampled evenly
function smooth(P) {
  const Q = [];
  for (let i = 0; i + 1 < P.length; i++) {
    const [a, b, c, d] = [P[Math.max(i - 1, 0)], P[i], P[i + 1], P[Math.min(i + 2, P.length - 1)]],
      n = Math.max(1, Math.round(Math.hypot(c[0] - b[0], c[1] - b[1]) / STEP));
    for (let k = 0; k < n; k++) {
      const t = k / n;
      Q.push(
        b.map(
          (_, j) =>
            b[j] + 0.5 * t * (c[j] - a[j] + t * (2 * a[j] - 5 * b[j] + 4 * c[j] - d[j] + t * (3 * (b[j] - c[j]) + d[j] - a[j]))),
        ),
      );
    }
  }
  Q.push(P.at(-1));
  return Q;
}
export class Track {
  constructor(P) {
    const n = (this.n = P.length);
    for (const k of ['x', 'y', 'h', 's', 'tx', 'ty']) this[k] = new Float64Array(n);
    P.forEach((p, i) => ([this.x[i], this.y[i], this.h[i]] = p));
    for (let i = 1; i < n; i++) this.s[i] = this.s[i - 1] + Math.hypot(this.x[i] - this.x[i - 1], this.y[i] - this.y[i - 1]);
    for (let i = 0; i < n; i++) {
      const a = Math.max(i - 1, 0),
        b = Math.min(i + 1, n - 1),
        l = Math.hypot(this.x[b] - this.x[a], this.y[b] - this.y[a]) || 1;
      this.tx[i] = (this.x[b] - this.x[a]) / l;
      this.ty[i] = (this.y[b] - this.y[a]) / l;
    }
    this.len = this.s[n - 1];
  }
  // place and direction at a distance along the track: [x, y, height, tx, ty]
  at(s) {
    const S = this.s;
    let a = 0,
      b = this.n - 1;
    while (b - a > 1) {
      const m = (a + b) >> 1;
      S[m] <= s ? (a = m) : (b = m);
    }
    const t = (s - S[a]) / Math.max(S[b] - S[a], 1e-6),
      f = (k) => this[k][a] + (this[k][b] - this[k][a]) * t;
    return [f('x'), f('y'), f('h'), f('tx'), f('ty')];
  }
  // distance along the track of the point nearest to x, y, and how far to its left that lies
  near(x, y) {
    let k = 0,
      m = 1e18;
    for (let i = 0; i < this.n; i++) {
      const d = (this.x[i] - x) ** 2 + (this.y[i] - y) ** 2;
      if (d < m) {
        m = d;
        k = i;
      }
    }
    const dx = x - this.x[k],
      dy = y - this.y[k];
    return { i: k, s: this.s[k] + dx * this.tx[k] + dy * this.ty[k], off: dy * this.tx[k] - dx * this.ty[k], d: Math.sqrt(m) };
  }
}
let made;
export const tracks = () => (made ??= Object.fromEntries(Object.entries(knots).map(([k, P]) => [k, new Track(smooth(P))])));

// Stations: name, middle, direction of the line there, half length; `two` = platforms on two levels
export const STATIONS = [
  { id: 'national', at: [-175.9, 216.4], half: 75, th: 'สนามกีฬาแห่งชาติ', en: 'National Stadium', code: 'W1', pair: ['C', 'D'] },
  { id: 'siam', at: [380.4, 121.6], half: 98, th: 'สยาม', en: 'Siam', code: 'CEN', pair: ['A', 'D'], two: true },
  { id: 'chitlom', at: [1337.6, -41], half: 75, th: 'ชิดลม', en: 'Chit Lom', code: 'E1', pair: ['B', 'A'] },
  { id: 'phloenchit', at: [1967.5, -149], half: 75, th: 'เพลินจิต', en: 'Phloen Chit', code: 'E2', pair: ['B', 'A'] },
  { id: 'ratchadamri', at: [949.6, -556], half: 75, th: 'ราชดำริ', en: 'Ratchadamri', code: 'S1', pair: ['C', 'D'] },
];

// ---- clearing the generated city out of the way ----
const G = 40,
  hash = new Map(),
  key = (x, y) => Math.floor(x / G) + ',' + Math.floor(y / G);
for (const k in knots)
  knots[k].forEach((p, i, P) => {
    if (!i) return;
    const h = key(p[0], p[1]);
    hash.has(h) || hash.set(h, []);
    hash.get(h).push([P[i - 1], p]);
  });
export function covered(x, y, r = 9) {
  for (let a = -1; a < 2; a++)
    for (let b = -1; b < 2; b++)
      for (const [p, q] of hash.get(key(x + a * G, y + b * G)) || []) {
        const dx = q[0] - p[0],
          dy = q[1] - p[1],
          t = ((x - p[0]) * dx + (y - p[1]) * dy) / (dx * dx + dy * dy);
        if (t < -0.02 || t > 1.02) continue;
        if (Math.abs((x - p[0]) * dy - (y - p[1]) * dx) < r * Math.hypot(dx, dy)) return true;
      }
  return false;
}
// where the generated viaduct takes over from this one: its deck comes down a little there, so that kerb meets kerb
const JOINTS = ['A', 'C'].flatMap((k) => (k === 'A' ? [knots.A[0], knots.A.at(-1)] : [knots.C.at(-1)])),
  STEP_DOWN = 0.35,
  EASE = 70;
const drop = (x, y) => {
  let r = 0;
  for (const [a, b] of JOINTS) {
    const t = 1 - (Math.hypot(x - a, y - b) - 8) / EASE;
    if (t > 0) r = Math.max(r, Math.min(t, 1) ** 2 * (3 - 2 * Math.min(t, 1)));
  }
  return r * STEP_DOWN;
};
// The pieces of a generated line { x[], y[], h[]|null, c } that lie outside; ox, oy is the origin of its coordinates
export function outside(L, ox = 0, oy = 0) {
  // the planned extension beyond the buffer stops, which nobody has built
  if (L.h && L.c < 9 && L.h[0] > 15 && Math.hypot(L.x[0] + ox + 565, L.y[0] + oy - 284) < 12) return [];
  // nor the lines that are only planned: the map draws them as bridges without a kind, and one would stand in Wireless Road
  if (L.h && L.c === 6 && Math.abs(L.w - 4.4) < 0.05) return [];
  // and the monorail along Ratchadaphisek Road to Ratchayothin, planned but never begun
  if (L.h && L.c < 9 && [0, L.x.length - 1].some((i) => Math.hypot(L.x[i] + ox - 4004.8, L.y[i] + oy - 9112.7) < 3)) return [];
  if (L.c < 9) return lines(L, ox, oy) || [L]; // tracks and viaducts at the central terminal
  const at = (i, t) => [L.x, L.y, L.h].map((a) => (a ? a[i - 1] + (a[i] - a[i - 1]) * t : 0)),
    // the last few metres behind the buffer stops go as well
    inside = ([x, y]) => covered(x + ox, y + oy) || Math.hypot(x + ox + 557, y + oy - 283) < 15,
    X = [[]];
  let cut = false,
    was = inside([L.x[0], L.y[0]]);
  if (was) cut = true;
  else X[0].push(at(1, 0));
  for (let i = 1; i < L.x.length; i++) {
    const n = Math.max(1, Math.ceil(Math.hypot(L.x[i] - L.x[i - 1], L.y[i] - L.y[i - 1]) / 4));
    for (let k = 1; k <= n; k++) {
      const p = at(i, k / n),
        now = inside(p);
      if (now !== was) {
        // the very place of the cut
        let a = (k - 1) / n,
          b = k / n;
        for (let j = 0; j < 7; j++) {
          const m = (a + b) / 2;
          inside(at(i, m)) === was ? (a = m) : (b = m);
        }
        if (was) X.push([at(i, b)]);
        else X.at(-1).push(at(i, a));
        cut = true;
      }
      if (!now && k === n) X.at(-1).push(p);
      was = now;
    }
  }
  const eased = L.h && X.some((P) => P.some((p) => drop(p[0] + ox, p[1] + oy) > 0));
  if (!cut && !eased) return [L];
  return X.filter((P) => P.length > 1).map((P) => {
    const a = (k) => Float32Array.from(P, (p) => p[k]);
    return { ...L, x: a(0), y: a(1), h: L.h && Float32Array.from(P, (p) => p[2] - drop(p[0] + ox, p[1] + oy)) };
  });
}
export const inStation = (x, y) =>
  STATIONS.some((S) => Math.abs(x - S.at[0]) < 120 && Math.abs(y - S.at[1]) < 120 && Math.hypot(x - S.at[0], y - S.at[1]) < 26);
// the mapped outlines of the stations among the buildings of a data tile: folded to nothing. T as in worker.js, tile = '5_6'
export function clearStations(T, tile) {
  const [fx, fy] = tile.split('_').map(Number);
  let b = 0,
    p = 0,
    r = 0,
    v = 0;
  for (let k = 0; k < 16; k++) {
    const [n0, n1, n2, np] = T.c[k],
      ox = -25500 + (fx * 4 + (k % 4)) * 1250,
      oy = -30000 + (fy * 4 + (k >> 2)) * 1250;
    for (const e = b + n0 + n1 + n2; b < e; b++)
      if (inStation(ox + (T.bx[b] / 65535) * 1250, oy + (T.by[b] / 65535) * 1250)) T.bl[b] = T.bw[b] = T.bh[b] = 0;
    for (const e = p + np; p < e; p++)
      for (let q = 0; q < T.pr[p]; q++) {
        const n = T.pn[r++];
        let x = 0,
          y = 0;
        for (let j = 0; j < n; j++) {
          x += T.px[v + j] / 20 / n;
          y += T.py[v + j] / 20 / n;
        }
        if (!q && inStation(ox + 625 + x, oy + 625 + y)) {
          for (let j = 1; j < n; j++) {
            T.px[v + j] = T.px[v];
            T.py[v + j] = T.py[v];
          }
          T.ph[p] = 0;
        }
        v += n;
      }
  }
}
