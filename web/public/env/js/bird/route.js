// The way the bird goes when nobody steers it (CITY.start.flight in js/city.js; without one, a loop round the opening view).
import * as solid from './solid.js';
import { CITY } from '../city.js';
import { START } from '../place.js';
// east, north, height above the street, all metres. The first LEAD points are flown once, the rest go round for ever.
const { flight, lead = 0 } = CITY.start;
const LEAD = flight ? lead : 3,
  POINTS = flight || loop(CITY.start);
// Comes in from where the still view would stand (`yaw`), passes the place on its left and goes round it, rising and sinking a little
function loop({ yaw = 0.35, radius = 450, height = 70 }) {
  const [x, y] = START,
    u = [Math.sin(yaw), -Math.cos(yaw)], // from the place towards where one comes from
    r = [-u[1], u[0]],
    p = (a, b, h) => [x + u[0] * a + r[0] * b, y + u[1] * a + r[1] * b, h],
    P = [3, 2, 1].map((k) => p(k * radius * 0.6, radius, height * (1 + k * 0.12)));
  for (let k = 0; k < 16; k++) {
    const a = (k / 16) * Math.PI * 2;
    P.push(p(-Math.sin(a) * radius, Math.cos(a) * radius, height * (1 + 0.18 * Math.sin(a * 2))));
  }
  return P;
}
const STEP = 4;
const ROOM = [[0, 0, true]];
for (let i = 0; i < 8; i++)
  for (const d of [2.4, 8]) ROOM.push([Math.cos((i * Math.PI) / 4) * d, Math.sin((i * Math.PI) / 4) * d, d < 3]);
// centripetal Catmull-Rom, resampled every STEP metres: x, z, h
function trace(P, closed) {
  const n = P.length,
    o = [],
    at = (i) => (closed ? P[(i + n) % n] : P[Math.max(0, Math.min(n - 1, i))]);
  for (let i = 0; i < (closed ? n : n - 1); i++) {
    const p = [at(i - 1), at(i), at(i + 1), at(i + 2)],
      k = [0];
    for (let j = 1; j < 4; j++)
      k.push(k[j - 1] + Math.max(Math.hypot(p[j][0] - p[j - 1][0], p[j][1] - p[j - 1][1], p[j][2] - p[j - 1][2]) ** 0.5, 1e-3));
    const m = Math.ceil((k[2] - k[1]) ** 2);
    for (let q = 0; q < m; q++) {
      const t = k[1] + ((k[2] - k[1]) * q) / m,
        L = (a, b, ta, tb) => a.map((v, c) => v + ((b[c] - v) * (t - ta)) / (tb - ta));
      const A = L(p[0], p[1], k[0], k[1]),
        B = L(p[1], p[2], k[1], k[2]),
        C = L(p[2], p[3], k[2], k[3]),
        D = L(A, B, k[0], k[2]),
        E = L(B, C, k[1], k[3]);
      o.push(L(D, E, k[1], k[2]));
    }
  }
  const r = [];
  let d = 0;
  for (let i = 0; i < o.length; i++) {
    const a = o[i],
      b = o[(i + 1) % o.length];
    if (i === o.length - 1 && !closed) break;
    const l = Math.hypot(b[0] - a[0], b[1] - a[1], b[2] - a[2]);
    while (d < l) {
      r.push(a.map((v, c) => v + ((b[c] - v) * d) / l));
      d += STEP;
    }
    d -= l;
  }
  return r.map(([x, y, h]) => ({ x, z: -y, h, side: 0, up: 0, ox: 0, oz: 0 }));
}
export class Route {
  constructor(P = POINTS, lead = LEAD) {
    const loop = trace(P.slice(lead), true),
      // the lead-in borrows the first points of the loop so that it runs into it without a kink
      into = trace(P.slice(0, lead + 2), false),
      j = P[lead];
    let k = 0,
      best = 1e9;
    into.forEach((q, i) => {
      const d = Math.hypot(q.x - j[0], q.z + j[1]);
      if (d < best) [best, k] = [d, i];
    });
    this.lead = k;
    this.L = into.slice(0, k).concat(loop);
    this.n = this.L.length;
    this.loop = this.n - k;
    this.L.forEach((q, i) => {
      const a = this.L[this.wrap(i + 1)],
        b = this.L[Math.max(i - 1, 0)],
        l = Math.hypot(a.x - b.x, a.z - b.z) || 1;
      q.ox = -(a.z - b.z) / l; // to the left of the way
      q.oz = (a.x - b.x) / l;
      q.bx = q.x;
      q.bz = q.z;
      q.bh = q.h;
    });
    this.s = 0;
  }
  wrap(i) {
    return i < this.n ? i : this.lead + ((i - this.lead) % this.loop);
  }
  at(i) {
    return this.L[this.wrap(Math.max(0, Math.round(i)))];
  }
  /** Start from the point nearest to here */
  join(p) {
    let best = 1e9;
    this.L.forEach((q, i) => {
      if (i < this.lead && i > 2) return;
      const d = Math.hypot(q.x - p.x, (q.h - p.y) * 1.5, q.z - p.z);
      if (d < best) [best, this.s] = [d, i];
    });
    return best;
  }
  // The city is measured, not guessed, only once it is there: bend the way round whatever stands in it. Offsets to the side
  // are chosen for the stretch ahead all at once, so that the bird swings wide early instead of dodging late.
  clear(ahead = 130) {
    if (!solid.ready) return;
    const W = 15, // offsets each side
      D = 5,
      n = ahead,
      m = 2 * W + 1,
      cost = new Float32Array(n * m),
      lift = new Float32Array(n * m),
      from = new Int8Array(n * m),
      C = [];
    for (let i = 0; i < n; i++) {
      const q = this.at(this.s + i);
      C.push(q);
      for (let k = 0; k < m; k++) {
        const o = (k - W) * D,
          x = q.bx + q.ox * o,
          z = q.bz + q.oz * o;
        let need = 0;
        // wide room from walls, a narrow squeeze past the columns under a deck
        for (const [a, b, thin] of ROOM)
          if (solid.hit(x + a, q.bh, z + b, 3.2, thin)) need = Math.max(need, solid.top(x + a, z + b) + 7 - q.bh);
        lift[i * m + k] = need;
        const c = Math.abs(o) * 0.045 + (need > 0 ? 0.6 + need * 0.16 : 0);
        let b = 1e9,
          w = 0;
        if (!i) b = Math.abs(o - q.side) * 0.5;
        else
          for (let j = -1; j <= 1; j++)
            if (k + j >= 0 && k + j < m) {
              const v = cost[(i - 1) * m + k + j] + Math.abs(j) * 0.35;
              if (v < b) [b, w] = [v, j];
            }
        cost[i * m + k] = b + c;
        from[i * m + k] = w;
      }
    }
    let k = 0;
    for (let j = 1; j < m; j++) if (cost[(n - 1) * m + j] < cost[(n - 1) * m + k]) k = j;
    const side = new Float32Array(n),
      up = new Float32Array(n);
    for (let i = n - 1; i >= 0; i--) {
      side[i] = (k - W) * D;
      up[i] = lift[i * m + k];
      k += from[i * m + k];
    }
    // climbing takes room: spread each rise along the way, a third of a metre for every metre flown
    for (let i = 1; i < n; i++) up[i] = Math.max(up[i], up[i - 1] - STEP * 0.33);
    for (let i = n - 2; i >= 0; i--) up[i] = Math.max(up[i], up[i + 1] - STEP * 0.33);
    for (let i = 0; i < n; i++) {
      let s = 0,
        u = 0,
        c = 0;
      for (let j = Math.max(0, i - 6); j <= Math.min(n - 1, i + 6); j++) {
        s += side[j];
        u += up[j];
        c++;
      }
      const q = C[i],
        fresh = Math.min(1, i / 8); // leave what is under the bird's beak alone
      q.side += (s / c - q.side) * fresh;
      q.up += (u / c - q.up) * fresh;
      q.x = q.bx + q.ox * q.side;
      q.z = q.bz + q.oz * q.side;
      q.h = q.bh + q.up;
    }
  }
  /** Move along with the bird, and say where to aim: a point `look` metres ahead */
  aim(p, look) {
    let best = 1e9,
      k = this.s;
    for (let i = this.s; i < this.s + 24; i++) {
      const q = this.at(i),
        d = Math.hypot(q.x - p.x, q.h - p.y, q.z - p.z);
      if (d < best) [best, k] = [d, i];
    }
    this.s = this.wrap(k);
    this.off = best;
    return this.at(this.s + look / STEP);
  }
}
export { STEP };
