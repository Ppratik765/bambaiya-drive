// Worker: builds the always-loaded layers (river surface and banks, main roads and rail, skyline).
import { table, bytes } from './data.js';
import { ribbons } from './worker.js';
import earcut from '../lib/earcut.js';
import { CITY } from './city.js';
import { START } from './place.js';
import { surveyed, outside, inStation, replaced, arch, decked } from './extras/ground.js';
const { x: GX, y: GY } = CITY.grid;
const soup = () => ({ p: [], n: [], a: [], i: [] });
const base = new URL('../data/', import.meta.url).href;
// a file that not every city has
const optional = (f) => fetch(base + f).then((r) => (r.ok ? r : null));
// The triangles of the water, worked out beforehand because a big river with thousands of islands takes a quarter of a minute to cut up
// (without the file it is done here). Four runs of bytes, each number in as many as it needs: triangles in a shape, then for every triangle its first corner, counted
// on from the one before, and how far the other two are from the first.
function cuts(b) {
  const at = new Uint32Array(b.slice(0, 16).buffer),
    p = [16, 16 + at[0], 16 + at[0] + at[1], 16 + at[0] + at[1] + at[2]],
    next = (k) => {
      let x = 0,
        s = 1,
        c;
      do {
        c = b[p[k]++];
        x += (c & 127) * s;
        s *= 128;
      } while (c > 127);
      return x;
    };
  // one shape after another, in the order of the file
  return () => {
    const n = next(0) * 3,
      t = new Uint32Array(n);
    for (let i = 0, a = 0; i < n; i += 3) {
      a += next(1);
      t[i] = a;
      t[i + 1] = a + next(2);
      t[i + 2] = a + next(3);
    }
    return t;
  };
}
// The water is cut into squares so that only what can be seen is drawn: the surface in 12 km squares, the walls in 2.5 km squares.
// Walls carry the distance along the wall. quay lists the river's own banks: x0, y0, x1, y1, and the unit vector that points out over the water.
async function water() {
  const [T, river, cut] = await Promise.all([
      table(base + 'water.png'),
      optional('river.json').then((r) => r?.json() ?? []),
      optional('watercut.png').then((r) => r && bytes(r).then(cuts)),
    ]),
    tops = new Map(),
    walls = new Map(),
    quay = [],
    cell = (map, k) => map.get(k) || map.set(k, { p: [], u: [], i: [], at: new Map() }).get(k),
    near = new Map();
  river.forEach((r) => {
    for (let a = -1; a < 2; a++)
      for (let b = -1; b < 2; b++) {
        const k = Math.round(r[0] / 300) + a + ',' + (Math.round(r[1] / 300) + b);
        (near.get(k) || near.set(k, []).get(k)).push(r);
      }
  });
  let r = 0,
    v = 0;
  for (let i = 0; i < T.r.length; i++) {
    const flat = [],
      holes = [],
      s0 = v;
    for (let k = 0; k < T.r[i]; k++, r++) {
      const n = T.n[r];
      const s = v;
      if (k) holes.push(s - s0);
      let along = 0;
      for (let j = 0; j < n; j++, v++) flat.push(T.x[v], T.y[v]);
      for (let j = 0; j < n; j++) {
        const a = s + j,
          b = s + ((j + 1) % n),
          ax = T.x[a],
          ay = T.y[a],
          bx = T.x[b],
          by = T.y[b],
          l = Math.hypot(bx - ax, by - ay);
        if (l < 0.01) continue;
        const w = cell(walls, Math.floor((ax + bx) / 5000) + ',' + Math.floor((ay + by) / 5000)),
          q = w.p.length / 3;
        w.p.push(ax, 0, -ay, bx, 0, -by, ax, -3, -ay, bx, -3, -by);
        w.u.push(along, along + l, along, along + l);
        w.i.push(q, q + 1, q + 2, q + 1, q + 3, q + 2);
        along += l;
        const mx = (ax + bx) / 2,
          my = (ay + by) / 2;
        let best = null,
          bd = 1e9;
        for (const c of near.get(Math.round(mx / 300) + ',' + Math.round(my / 300)) || []) {
          const d = Math.hypot(c[0] - mx, c[1] - my);
          if (d < bd) {
            bd = d;
            best = c;
          }
        }
        if (best && bd < best[2] * 1.5 + 30) {
          let nx = -(by - ay) / l,
            ny = (bx - ax) / l;
          if (nx * (best[0] - mx) + ny * (best[1] - my) < 0) {
            nx = -nx;
            ny = -ny;
          }
          quay.push(ax, ay, bx, by, nx, ny);
        }
      }
    }
    const t = cut ? cut() : earcut(flat, holes);
    for (let j = 0; j < t.length; j += 3) {
      const x = (flat[t[j] * 2] + flat[t[j + 1] * 2] + flat[t[j + 2] * 2]) / 3,
        y = (flat[t[j] * 2 + 1] + flat[t[j + 1] * 2 + 1] + flat[t[j + 2] * 2 + 1]) / 3,
        c = cell(tops, Math.floor(x / 6000) + ',' + Math.floor(y / 6000));
      for (let k = 0; k < 3; k++) {
        const o = t[j + k];
        let id = c.at.get(s0 + o);
        if (id === undefined) {
          id = c.p.length / 3;
          c.at.set(s0 + o, id);
          c.p.push(flat[o * 2], 0, -flat[o * 2 + 1]);
        }
        c.i.push(id);
      }
    }
  }
  const tr = [],
    out = (m) =>
      [...m.values()].map((c) => {
        const f = { p: new Float32Array(c.p), i: c.p.length / 3 > 65535 ? new Uint32Array(c.i) : new Uint16Array(c.i) };
        if (c.u.length) f.u = new Float32Array(c.u);
        for (const k in f) tr.push(f[k].buffer);
        return f;
      }),
    W = { top: out(tops), bank: out(walls), quay: new Float32Array(quay) };
  tr.push(W.quay.buffer);
  self.postMessage({ water: W }, tr);
}
// What the avenues shed on the town at night, seen from above: colour, and how high the lamps hang (js/lightmap.js).
// 24 m to a dot; light reaches some fifty metres to either side, so it lies on the first row of houses and fades in the second.
function glowing(G) {
  const cell = 24,
    w = 512,
    h = 512,
    [x, y] = CITY.avenues || [START[0] - (cell * w) / 2, START[1] + (cell * h) / 2], // its north-west corner
    map = new Float32Array(w * h * 4),
    LAMP = [
      [1, 0.58, 0.24],
      [1, 0.7, 0.4],
      [1, 0.84, 0.62],
      [0.92, 0.95, 1],
    ],
    SHOPS = [
      [1, 0.8, 0.55],
      [0.8, 0.95, 1],
      [1, 0.45, 0.6],
      [1, 0.6, 0.25],
      [0.55, 0.8, 1],
    ],
    hash = (n) => ((n = Math.sin(n) * 43758.5453), n - Math.floor(n));
  for (const k in G)
    for (const L of G[k]) {
      if (L.c > 2) continue;
      const n = L.x.length,
        c = LAMP[Math.floor(hash(Math.round(L.x[0] / 900) * 12.9 + Math.round(L.y[0] / 900) * 78.2) * 3.99)],
        power = [0.75, 1, 0.8][L.c] * (0.55 + L.w / 24);
      let next = 6,
        d = 0;
      for (let i = 1; i < n; i++) {
        const dx = L.x[i] - L.x[i - 1],
          dy = L.y[i] - L.y[i - 1],
          l = Math.hypot(dx, dy);
        for (; next < d + l; next += 12) {
          const t = (next - d) / l,
            px = L.x[i - 1] + dx * t,
            py = L.y[i - 1] + dy * t,
            up = L.h ? Math.max(0, L.h[i - 1] + (L.h[i] - L.h[i - 1]) * t) : 0,
            u = (px - x) / cell - 0.5,
            v = (y - py) / cell - 0.5;
          if (u < 3 || v < 3 || u > w - 4 || v > h - 4) continue;
          // some stretches are all shops, others all wall
          const at = Math.round(px / 140) * 3.1 + Math.round(py / 140) * 7.7,
            busy = up > 3 ? 0 : hash(at) ** 2 * 0.9,
            s = SHOPS[Math.floor(hash(at + 5) * 4.99)];
          for (let b = Math.floor(v) - 2; b <= Math.floor(v) + 3; b++)
            for (let a = Math.floor(u) - 2; a <= Math.floor(u) + 3; a++) {
              const q = ((a - u) ** 2 + (b - v) ** 2) * cell * cell,
                f = (power * 260) / (q + 300) - 0.045;
              if (f <= 0) continue;
              const o = (b * w + a) * 4;
              for (let j = 0; j < 3; j++) map[o + j] += f * (c[j] + s[j] * busy);
              map[o + 3] += f * (up + 9) * (1 + busy);
            }
        }
        d += l;
      }
    }
  for (let i = 0; i < map.length; i += 4) {
    const m = Math.max(map[i], map[i + 1], map[i + 2]);
    if (!m) continue;
    map[i + 3] /= m * 32;
    const f = 0.27 / (1 + m * 0.45);
    for (let j = 0; j < 3; j++) map[i + j] *= f;
  }
  self.postMessage({ avenues: { x, y, cell, w, h, map } }, [map.buffer]);
}
async function major() {
  const T = await table(base + 'major.png'),
    G = {};
  let v = 0;
  for (let i = 0; i < T.n.length; i++) {
    const n = T.n[i],
      x = T.x.slice(v, v + n),
      y = T.y.slice(v, v + n),
      q = T.h.slice(v, v + n);
    v += n;
    const m = n >> 1,
      k = Math.floor((x[m] - GX) / 5000) + '_' + Math.floor((y[m] - GY) / 5000);
    const h = q.some((a) => a > 0) ? Float32Array.from(q, (a) => a / 4) : null;
    const L = { x, y, h, w: T.w[i] / 10, c: T.c[i], f: T.f[i] };
    if (h) arch(L);
    (G[k] ??= []).push(L);
  }
  const rails = [];
  for (const k in G)
    for (const L of G[k]) if (L.c === 9 || L.c === 10) rails.push({ x: [...L.x], y: [...L.y], h: L.h ? [...L.h] : null });
  self.postMessage({ rails });
  glowing(G);
  const lp = [],
    lc = [];
  for (const k in G)
    for (const L of G[k]) {
      if (L.c > 2) continue;
      const n = L.x.length,
        st = L.c ? 42 : 38;
      let d = 0,
        nx = st * 0.5,
        side = 1;
      for (let i = 1; i < n; i++) {
        const dx = L.x[i] - L.x[i - 1],
          dy = L.y[i] - L.y[i - 1],
          l = Math.hypot(dx, dy);
        while (nx < d + l) {
          const t = (nx - d) / l,
            h = L.h ? L.h[i - 1] + (L.h[i] - L.h[i - 1]) * t : 0;
          side = -side;
          nx += st;
          if (decked(L.x[i - 1] + dx * t, L.y[i - 1] + dy * t, h)) continue; // the bridges bring their own lamps
          lp.push(
            L.x[i - 1] + dx * t - (dy / l) * L.w * 0.45 * side,
            h + 9,
            -(L.y[i - 1] + dy * t + (dx / l) * L.w * 0.45 * side),
          );
          const w = (i * 7 + k.length * 3 + Math.round(L.x[0])) % 10 < 6;
          lc.push(...(w ? [1, 0.62, 0.28] : [1, 0.86, 0.66]));
        }
        d += l;
      }
    }
  const P = new Float32Array(lp),
    Q = new Float32Array(lc);
  self.postMessage({ lamps: [P, Q] }, [P.buffer, Q.buffer]);
  const out = {},
    tr = [];
  for (const k in G) {
    const o = { g: soup(), e: soup() };
    G[k].sort((a, b) => a.c - b.c).forEach((L) => outside(L).forEach((l) => ribbons(l, o)));
    out[k] = {};
    for (const s of ['g', 'e'])
      if (o[s].i.length) {
        const q = o[s],
          f = {
            p: new Float32Array(q.p),
            n: q.n.length ? new Float32Array(q.n) : null,
            a: new Float32Array(q.a),
            i: new Uint32Array(q.i),
          };
        out[k][s === 'e' ? 'd' : s] = f;
        tr.push(f.p.buffer, f.a.buffer, f.i.buffer);
      }
  }
  self.postMessage({ major: out }, tr);
}
async function sky() {
  const T = await table(base + 'sky.png'),
    hero = await replaced(),
    G = {};
  for (let i = 0; i < T.x.length; i++) {
    if (inStation(T.x[i], T.y[i])) continue;
    if (hero.at(T.x[i], T.y[i], 4)) continue;
    const fx = Math.floor((T.x[i] - GX) / 5000),
      fy = Math.floor((T.y[i] - GY) / 5000);
    (G[fx + '_' + fy] ??= []).push(i);
  }
  const out = {};
  for (const k in G) {
    const [fx, fy] = k.split('_').map(Number),
      L = G[k],
      a = new Uint16Array(L.length * 4),
      b = new Uint16Array(L.length * 4);
    L.forEach((i, j) => {
      a[j * 4] = ((T.x[i] - GX - fx * 5000) / 5000) * 65535;
      a[j * 4 + 1] = ((T.y[i] - GY - fy * 5000) / 5000) * 65535;
      a[j * 4 + 2] = T.l[i];
      a[j * 4 + 3] = T.w[i];
      b[j * 4] = T.a[i];
      b[j * 4 + 1] = T.h[i];
      b[j * 4 + 2] = T.c[i];
      b[j * 4 + 3] = T.b[i] * 256 + T.k[i];
    });
    out[k] = { a, b };
  }
  self.postMessage({ sky: out });
}
for (const [k, f] of Object.entries({ sky, water, major }))
  surveyed.then(f).catch((e) => self.postMessage({ err: `${k}: ${e.message || e}` }));
