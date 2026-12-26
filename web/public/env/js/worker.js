// Turns one 5 km data tile into render-ready buffers for its sixteen 1250 m cells.
import { CITY } from './city.js';
import { surveyed, arch, pieces, cleared, outside, clearStations, paved, replaced } from './extras/ground.js';
import { table } from './data.js';
import earcut from '../lib/earcut.js';
import { wood } from './species.js';
import { squeeze, fitted } from './texels.js';
import { coarse, tight, pack } from './coarse.js';
const S = 1250,
  { x: GX, y: GY } = CITY.grid,
  BARE = CITY.bare || []; // circles without trees

// The points of a line that are worth drawing: the rest lie within `off` metres of it in plan and `up` in height.
function worth({ x, y, h }, off, up) {
  const n = x.length,
    keep = new Uint8Array(n);
  keep[0] = keep[n - 1] = 1;
  if (h) for (let i = 1; i < n; i++) for (const q of [0.3, 0.9]) if (h[i] > q !== h[i - 1] > q) keep[i] = keep[i - 1] = 1; // where a ramp leaves the ground
  const todo = [];
  for (let a = 0, i = 1; i < n; i++)
    if (keep[i]) {
      todo.push([a, i]);
      a = i;
    }
  while (todo.length) {
    const [a, b] = todo.pop(),
      dx = x[b] - x[a],
      dy = y[b] - y[a],
      l = dx * dx + dy * dy || 1e-9;
    let m = 1,
      at = 0;
    for (let i = a + 1; i < b; i++) {
      const s = Math.max(0, Math.min(1, ((x[i] - x[a]) * dx + (y[i] - y[a]) * dy) / l)),
        e = Math.max(
          Math.hypot(x[a] + dx * s - x[i], y[a] + dy * s - y[i]) / off,
          h ? Math.abs(h[a] + (h[b] - h[a]) * s - h[i]) / up : 0,
        );
      if (e > m) {
        m = e;
        at = i;
      }
    }
    if (!at) continue;
    keep[at] = 1;
    todo.push([a, at], [at, b]);
  }
  const k = [];
  for (let i = 0; i < n; i++) if (keep[i]) k.push(i);
  const f = (a) => a && Float32Array.from(k, (i) => a[i]);
  return { x: f(x), y: f(y), h: f(h) };
}
// from centre lines: flat road ribbons in o.g, elevated decks in o.d, and plainer decks for the distance in o.e
// ox, oy: where 0, 0 lies in the city
export function ribbons(L, o, ox = 0, oy = 0) {
  if (L.h && !L.cut) {
    const P = pieces(L, ox, oy); // where a modelled bridge brings its own deck, this one stops
    if (!P[0].whole) return P.forEach((p) => p.name || ribbons({ ...L, ...p, cut: true }, o));
  }
  if (!tidy(L)) return;
  ribbon({ ...L, ...worth(L, 0.08, 0.07) }, o, false);
  if (L.h && o.e) ribbon({ ...L, ...worth(L, 0.4, 0.5) }, { d: o.e }, true);
}
// drops doubled points, in place
function tidy(L) {
  const k = [0];
  for (let i = 1; i < L.x.length; i++)
    if (Math.hypot(L.x[i] - L.x[k[k.length - 1]], L.y[i] - L.y[k[k.length - 1]]) > 0.15) k.push(i);
  if (k.length < 2) return false;
  if (k.length < L.x.length) {
    const f = (a) => a && Float32Array.from(k, (i) => a[i]);
    L.x = f(L.x);
    L.y = f(L.y);
    L.h = f(L.h);
  }
  return true;
}
function ribbon(L, o, plain) {
  // L: {x,y,h|null,w,c,f} metres, y north → z = -y
  const n = L.x.length,
    hw = L.w / 2,
    D = new Float32Array(n);
  for (let i = 1; i < n; i++) D[i] = D[i - 1] + Math.hypot(L.x[i] - L.x[i - 1], L.y[i] - L.y[i - 1]);
  if (D[n - 1] < 0.6) return;
  const nx = new Float32Array(n),
    ny = new Float32Array(n);
  for (let i = 0; i < n; i++) {
    const a = Math.max(0, i - 1),
      b = Math.min(n - 1, i + 1);
    let ax = L.x[i] - L.x[a],
      ay = L.y[i] - L.y[a],
      bx = L.x[b] - L.x[i],
      by = L.y[b] - L.y[i];
    const la = Math.hypot(ax, ay),
      lb = Math.hypot(bx, by);
    if (la > 1e-4) {
      ax /= la;
      ay /= la;
    } else {
      ax = bx / lb;
      ay = by / lb;
    }
    if (lb > 1e-4) {
      bx /= lb;
      by /= lb;
    } else {
      bx = ax;
      by = ay;
    }
    let tx = ax + bx,
      ty = ay + by,
      t = Math.hypot(tx, ty);
    if (t < 0.2) {
      tx = bx;
      ty = by;
      t = 1;
    }
    tx /= t;
    ty /= t;
    const m = 1 / Math.max(0.5, tx * bx + ty * by);
    nx[i] = -ty * m;
    ny[i] = tx * m;
  }
  const up = (i) => (L.h ? L.h[i] : 0);
  // on the ground: one strip, slightly overlapping at both ends so junctions close
  if (!plain) {
    const G = o.g;
    let open = false;
    for (let i = 0; i < n; i++) {
      const y = up(i);
      if (y > 0.9) {
        open = false;
        continue;
      }
      const e = (i === 0 ? -1 : i === n - 1 ? 1 : 0) * Math.min(hw * 0.7, 3),
        j = i === n - 1 ? i - 1 : i,
        dx = L.x[j + 1] - L.x[j],
        dy = L.y[j + 1] - L.y[j],
        l = Math.hypot(dx, dy) || 1,
        x = L.x[i] + (dx / l) * e,
        yy = L.y[i] + (dy / l) * e;
      for (const s of [-1, 1]) {
        G.p.push(x + nx[i] * hw * s, Math.max(0, y), -(yy + ny[i] * hw * s));
        G.a.push(s * hw, D[i] + e, L.w, L.c + L.f * 16);
      }
      const k = G.p.length / 3;
      if (open) G.i.push(k - 4, k - 3, k - 2, k - 3, k - 1, k - 2);
      open = true;
    }
  }
  if (!L.h || !o.d) return;
  const Q = o.d,
    rail = L.c >= 8,
    th = rail ? 1.7 : 1.5,
    pa = rail ? 1.1 : 0.95,
    w2 = rail ? Math.max(hw, 2.35) : hw; // deck depth, parapet height
  const ring = plain
      ? [
          [-w2, pa],
          [-w2, -th * 0.55],
          [-w2 * 0.45, -th],
          [w2 * 0.45, -th],
          [w2, -th * 0.55],
          [w2, pa],
          [w2, 0],
          [-w2, 0],
        ]
      : [
          [-w2, pa],
          [-w2, -th * 0.55],
          [-w2 * 0.45, -th],
          [w2 * 0.45, -th],
          [w2, -th * 0.55],
          [w2, pa],
          [w2 - 0.25, pa],
          [w2 - 0.25, 0],
          [-w2 + 0.25, 0],
          [-w2 + 0.25, pa],
        ],
    R = ring.length,
    faces = plain ? [0, 1, 2, 3, 4, 6] : ring.map((_, k) => k),
    top = plain ? 6 : 7; // the roadway
  let prev = -1;
  for (let i = 0; i < n; i++) {
    const y = up(i);
    if (y <= 0.3) {
      prev = -1;
      continue;
    }
    const b = Q.p.length / 3;
    for (const k of faces) {
      const A = ring[k],
        B = ring[(k + 1) % R],
        ex = B[0] - A[0],
        ey = B[1] - A[1],
        el = Math.hypot(ex, ey) || 1;
      for (const V of [A, B]) {
        Q.p.push(L.x[i] + nx[i] * V[0], y + V[1], -(L.y[i] + ny[i] * V[0]));
        Q.n.push((nx[i] * ey) / el, -ex / el, (-ny[i] * ey) / el);
        Q.a.push(V[0], D[i], L.w, (k === top ? 0 : 32) + L.c + L.f * 64);
      }
    }
    if (prev >= 0)
      for (let k = 0; k < faces.length; k++) {
        const a = prev + k * 2,
          c = b + k * 2;
        Q.i.push(a, a + 1, c, a + 1, c + 1, c);
      }
    prev = b;
  }
  // piers
  const every = rail ? 28 : 34;
  for (let s = every * 0.5; s < D[n - 1]; s += every) {
    let i = 1;
    while (i < n - 1 && D[i] < s) i++;
    const t = (s - D[i - 1]) / Math.max(D[i] - D[i - 1], 0.01),
      y = up(i - 1) * (1 - t) + up(i) * t;
    if (y < 4.2) continue;
    const x = L.x[i - 1] * (1 - t) + L.x[i] * t,
      z = -(L.y[i - 1] * (1 - t) + L.y[i] * t),
      a = Math.atan2(-ny[i], nx[i]),
      r = rail ? 0.95 : Math.min(1.5, 0.7 + L.w * 0.05);
    const box = (hx, hz, y0, y1) => {
      const c = Math.cos(a),
        q = Math.sin(a),
        v = (X, Y, Z, N, M) => {
          Q.p.push(x + X * c - Z * q, Y, z + X * q + Z * c);
          Q.n.push(N * c - M * q, 0, N * q + M * c);
          Q.a.push(9, s, L.w, 32 + L.c);
        };
      for (const [N, M] of [
        [1, 0],
        [-1, 0],
        [0, 1],
        [0, -1],
      ]) {
        const b = Q.p.length / 3;
        for (const u of [-1, 1])
          for (const Y of [y0, y1]) v(N ? N * hx : u * hx * (M > 0 ? -1 : 1), Y, M ? M * hz : u * hz * (N > 0 ? 1 : -1), N, M);
        Q.i.push(b, b + 1, b + 2, b + 1, b + 3, b + 2);
      }
    };
    box(r, r * 0.8, 0, y - th);
    if (L.w > 8 && !plain) box(Math.min(w2 * 0.85, 5), r * 0.7, y - th - 1.3, y - th * 0.5);
  }
}
const soup = () => ({ p: [], n: [], a: [], i: [] });
const fin = (q, X) => ({
  p: new Float32Array(q.p),
  n: q.n.length ? new Float32Array(q.n) : null,
  a: new Float32Array(q.a),
  i: q.p.length / 3 > 65535 ? new Uint32Array(q.i) : new Uint16Array(q.i),
});

// Lamps of one street, in step with the pools of light in shade/road.js and with the posts and poles of mod/citystreets.js:
// tall lamps on both sides of a class 3 road every 32 m, tubes on the power poles, which stand on one side only, every other 26 m elsewhere.
function street(L, x0, y0, out) {
  const tall = L.c < 3.5,
    sp = tall ? 32 : 26,
    hw = L.w / 2,
    l0 = Math.hypot(L.x[1] - L.x[0], L.y[1] - L.y[0]) || 1,
    first = x0 + L.x[0] - ((L.x[1] - L.x[0]) / l0) * Math.min(hw * 0.7, 3),
    side = Math.sin(first * 0.71 + L.w) > 0 ? 1 : -1,
    y = tall ? 9.8 : 7.4,
    k = tall ? 0.75 : L.c < 5 ? 0.45 : 0.3;
  let d = 0;
  for (let i = 1; i < L.x.length; i++) {
    const dx = L.x[i] - L.x[i - 1],
      dy = L.y[i] - L.y[i - 1],
      l = Math.hypot(dx, dy);
    if (l < 0.01) continue;
    for (let n = Math.max(0, Math.ceil(d / sp - 0.5)); (n + 0.5) * sp < d + l; n++) {
      const t = ((n + 0.5) * sp - d) / l,
        lit = n & 1 ? 1 : -1,
        u = lit * Math.max(hw - (tall ? 2.2 : 1.2), 0.5);
      const lx = x0 + L.x[i - 1] + dx * t - (dy / l) * u,
        ly = y0 + L.y[i - 1] + dy * t + (dx / l) * u;
      if ((!tall && (lit !== side || cleared(lx, ly))) || paved(lx, ly)) continue;
      out.push(lx, y, -ly, k);
    }
    d += l;
  }
}
// distance from any spot of a cell to its buildings and to its lit streets, from two coarse grids
function reach(T, b, n, cell) {
  const G = 2.5,
    N = S / G,
    grid = () => new Float32Array(N * N).fill(1e3),
    B = grid(),
    R = grid(),
    put = (g, x, y, d) => {
      const i = Math.floor(x / G),
        j = Math.floor(y / G);
      if (i >= 0 && j >= 0 && i < N && j < N) g[j * N + i] = Math.min(g[j * N + i], d);
    };
  for (let i = b; i < b + n; i++) {
    const l = T.bl[i] / 50,
      w = T.bw[i] / 50,
      an = (T.ba[i] / 65535) * Math.PI,
      c = Math.cos(an),
      s = Math.sin(an),
      x = (T.bx[i] / 65535) * S,
      y = (T.by[i] / 65535) * S,
      nu = Math.ceil(l / 2.2),
      nv = Math.ceil(w / 2.2);
    for (let u = 0; u <= nu; u++)
      for (let v = 0; v <= nv; v++) {
        const p = (u / nu - 0.5) * l,
          q = (v / nv - 0.5) * w;
        put(B, x + p * c - q * s, y + p * s + q * c, 0);
      }
  }
  const line = (g, x0, y0, x1, y1, d) => {
    const m = Math.ceil(Math.hypot(x1 - x0, y1 - y0) / 2.2);
    for (let i = 0; i <= m; i++) put(g, x0 + ((x1 - x0) * i) / m, y0 + ((y1 - y0) * i) / m, d);
  };
  if (cell.poly) {
    const p = cell.poly.p; // walls come as four points each: foot, top, foot, top
    for (let i = 0; i + 11 < p.length; i += 12)
      if (p[i + 1] === 0 && p[i + 7] === 0) line(B, p[i], -p[i + 2], p[i + 6], -p[i + 8], 0);
  }
  for (const r of cell.cars || [])
    if (r.c < 6 && !(r.f & 4))
      for (let i = 1; i < r.x.length; i++)
        line(R, r.x[i - 1] + S / 2, r.y[i - 1] + S / 2, r.x[i] + S / 2, r.y[i] + S / 2, -r.w / 2 + (r.c > 3 ? 4 : 0));
  for (const g of [B, R]) {
    const D = G * 1.4142;
    for (let j = 0, k = 0; j < N; j++)
      for (let i = 0; i < N; i++, k++) {
        let v = g[k];
        if (i) v = Math.min(v, g[k - 1] + G);
        if (j) {
          v = Math.min(v, g[k - N] + G);
          if (i) v = Math.min(v, g[k - N - 1] + D);
          if (i < N - 1) v = Math.min(v, g[k - N + 1] + D);
        }
        g[k] = v;
      }
    for (let j = N - 1, k = N * N - 1; j >= 0; j--)
      for (let i = N - 1; i >= 0; i--, k--) {
        let v = g[k];
        if (i < N - 1) v = Math.min(v, g[k + 1] + G);
        if (j < N - 1) {
          v = Math.min(v, g[k + N] + G);
          if (i < N - 1) v = Math.min(v, g[k + N + 1] + D);
          if (i) v = Math.min(v, g[k + N - 1] + D);
        }
        g[k] = v;
      }
  }
  return (x, y) => {
    const k = Math.min(N - 1, Math.floor(y / G)) * N + Math.min(N - 1, Math.floor(x / G));
    return [B[k], R[k]];
  };
}

// A photograph of the ground, fetched and packed. Four of them may share a file, so the last one is kept open for a moment.
let open = null;
const shut = () => {
  open?.img.close();
  open = null;
};
async function photo({ id, url, crop, size, format }) {
  try {
    let bytes = 0;
    clearTimeout(open?.timer);
    if (open?.url !== url) {
      shut();
      const b = await (await fetch(url)).blob();
      open = { url, img: await createImageBitmap(b, { premultiplyAlpha: 'none', colorSpaceConversion: 'none' }) };
      bytes = b.size;
    }
    const { width: w, height: h } = open.img,
      mips = squeeze(open.img, crop || [0, 0, w, h], ...(size ? fitted(size, w, h) : crop ? crop.slice(2) : [w, h]), format);
    if (crop) open.timer = setTimeout(shut, 1500);
    else shut();
    self.postMessage({ id, photo: mips, bytes }, mips.map((m) => m.data.buffer)); // prettier-ignore
  } catch (err) {
    self.postMessage({ id, err: String(err) });
  }
}

// the attribute that begins with the kind of material, and the kinds that glow (js/hero/solid.js, js/rail/shade.js)
const KIND = { aM: [10, 13, 28], aK: [14, 18], aG: [] };
function lighter({ coarse: steps, parts, index, names, kept }) {
  const what = names.findIndex((k) => KIND[k]),
    glow = KIND[names[what]];
  const levels = [!kept && tight(parts, index), ...steps.map((s) => coarse(parts, index, s, what, glow))].map(
      (l) => l && { index: l.index, parts: l.parts.map(([a, k], i) => pack([a, k, parts[i][2]], names[i])) },
    ),
    tr = levels.flatMap((l) => (l ? [l.index.buffer, ...l.parts.map((q) => q[0].buffer)] : []));
  self.postMessage({ levels }, tr);
}

if (self.name !== 'static')
  self.onmessage = async (e) => {
    if (e.data.photo) return photo(e.data);
    if (e.data.coarse) return lighter(e.data);
    const { id, url, only } = e.data;
    try {
      await surveyed;
      const T = await table(url, only && { cache: 'force-cache' }),
        hero = await replaced(), // buildings modelled one by one take the place of the generated ones
        [tx, ty] = id.split('_').map(Number),
        cells = [],
        tr = [];
      clearStations(T, id);
      let b = 0,
        pi = 0,
        rg = 0,
        pv = 0,
        ri = 0,
        rv = 0,
        rh = 0,
        ti = 0;
      for (let k = 0; k < 16; k++) {
        const [a0, a1, a2, np, npv, nr, nrv, nt] = T.c[k],
          ox = GX + (tx * 4 + (k % 4)) * S,
          oy = GY + (ty * 4 + (k >> 2)) * S,
          keep = [[], [], []];
        for (let i = 0; i < a0 + a1 + a2; i++)
          if (!hero.at(ox + (T.bx[b + i] * S) / 65535, oy + (T.by[b + i] * S) / 65535))
            keep[i < a0 ? 0 : i < a0 + a1 ? 1 : 2].push(b + i);
        const [n0, n1, n2] = keep.map((q) => q.length),
          J = keep.flat(),
          n = J.length,
          cell = { n: [n0, n0 + n1, n] };
        b += a0 + a1 + a2;
        if (n) {
          const X = [];
          for (let i = 0; i < n0; i++) {
            const j = J[i],
              k = T.bk[j],
              H = T.bh[j] / 20,
              L = T.bl[j] / 50,
              W = T.bw[j] / 50;
            if (H < 16 || W < 9 || k === 1 || k === 5 || k > 6) continue;
            const r = (q) => {
                const v = Math.sin(T.bx[j] * 0.37 + T.by[j] * 0.91 + q * 17.3) * 43758.5;
                return v - Math.floor(v);
              },
              an = (T.ba[j] / 65535) * Math.PI,
              cs = Math.cos(an),
              sn = Math.sin(an);
            const put = (u, w, l, d, h) => {
              X.push([
                T.bx[j] + ((u * cs - w * sn) / S) * 65535,
                T.by[j] + ((u * sn + w * cs) / S) * 65535,
                l * 50,
                d * 50,
                T.ba[j],
                (H + h) * 20,
                T.bc[j],
                Math.min(255, Math.round(h * 4)) * 256 + 10,
              ]);
            };
            if (H > 75 && r(1) < 0.62) {
              const h = 5 + r(2) * 9;
              put(0, 0, L * (0.62 + 0.2 * r(3)), W * (0.62 + 0.2 * r(4)), h);
              put((r(5) - 0.5) * L * 0.2, 0, L * 0.3, W * 0.36, h + 3 + r(6) * 4);
              if (r(7) < 0.3) put(0, 0, 0.7, 0.7, h + 18 + r(8) * 18);
            } else {
              put((r(2) - 0.5) * L * 0.4, (r(3) - 0.5) * W * 0.3, Math.min(L * 0.35, 9), Math.min(W * 0.42, 7), 2.8 + r(4) * 2.2);
              if (L > 22 && r(5) < 0.6)
                put((r(6) - 0.5) * L * 0.75, (r(7) - 0.5) * W * 0.5, 3 + r(8) * 4, 2.5 + r(9) * 2, 1.6 + r(10) * 1.6);
            }
          }
          const e = X.length,
            N = n + e;
          cell.n = [n0 + e, n0 + n1 + e, N];
          const a = new Uint16Array(N * 4),
            c = new Uint16Array(N * 4);
          for (let i = 0; i < e; i++) {
            a.set(
              X[i].slice(0, 4).map((v) => Math.max(0, Math.min(65535, v))),
              i * 4,
            );
            c.set(X[i].slice(4), i * 4);
          }
          for (let i = 0; i < n; i++) {
            const j = J[i],
              o = (i + e) * 4;
            a[o] = T.bx[j];
            a[o + 1] = T.by[j];
            a[o + 2] = T.bl[j];
            a[o + 3] = T.bw[j];
            c[o] = T.ba[j];
            c[o + 1] = T.bh[j];
            c[o + 2] = T.bc[j];
            c[o + 3] = T.bb[j] * 256 + T.bk[j];
          }
          cell.a = a;
          cell.b = c;
          tr.push(a.buffer, c.buffer);
        }
        if (np) {
          const q = soup(),
            U = [];
          for (let i = 0; i < np; i++, pi++) {
            const R = T.pr[pi],
              H = T.ph[pi] / 20,
              K = T.pk[pi],
              C = T.pc[pi],
              flat = [],
              holes = [];
            const seed = ((pi * 7919) % 997) / 997,
              made = q.p.length / 3,
              used = q.i.length;
            let modelled = false;
            for (let r = 0; r < R; r++, rg++) {
              const m = T.pn[rg];
              if (r) holes.push(flat.length / 2);
              const P = [];
              for (let j = 0; j < m; j++, pv++) {
                const x = T.px[pv] / 20,
                  y = T.py[pv] / 20;
                P.push([x, y]);
                flat.push(x, y);
              }
              if (!r) modelled = hero.ring(P.map(([x, y]) => [ox + S / 2 + x, oy + S / 2 + y]));
              let u = 0;
              for (let j = 0; j < m; j++) {
                const a = P[j],
                  c = P[(j + 1) % m],
                  dx = c[0] - a[0],
                  dy = c[1] - a[1],
                  l = Math.hypot(dx, dy);
                if (l < 0.05) continue;
                const s = q.p.length / 3,
                  N = [dy / l, 0, dx / l];
                for (const [V, uu] of [
                  [a, 0],
                  [c, l],
                ])
                  for (const Y of [0, H]) {
                    q.p.push(V[0], Y, -V[1]);
                    q.n.push(...N);
                    q.a.push(uu - l / 2, l, C, K + seed * 0.99, H);
                  }
                q.i.push(s, s + 2, s + 1, s + 1, s + 2, s + 3);
                u += l;
              }
            }
            if (modelled) {
              q.p.length = q.n.length = made * 3;
              q.a.length = made * 5;
              q.i.length = used;
              continue;
            }
            const I = earcut(flat, holes),
              s = q.p.length / 3;
            for (let j = 0; j < flat.length; j += 2) {
              q.p.push(flat[j], H, -flat[j + 1]);
              q.n.push(0, 1, 0);
              q.a.push(0, 0, C, K + seed * 0.99, H);
            }
            for (let j = 0; j < I.length; j += 3) q.i.push(s + I[j], s + I[j + 1], s + I[j + 2]);
          }
          const f = fin(q);
          cell.poly = f;
          tr.push(f.p.buffer, f.n.buffer, f.a.buffer, f.i.buffer);
        }
        if (nr) {
          const o = { g: soup(), d: soup(), e: soup() };
          cell.cars = [];
          const lit = [],
            [fx, fy] = id.split('_').map(Number),
            midX = GX + (fx * 4 + (k % 4) + 0.5) * S,
            midY = GY + (fy * 4 + (k >> 2) + 0.5) * S;
          for (let i = 0; i < nr; i++, ri++) {
            const m = T.rn[ri],
              c = T.rc[ri],
              f = T.rf[ri],
              el = f & 4,
              x = new Float32Array(m),
              y = new Float32Array(m),
              h = el ? new Float32Array(m) : null;
            for (let j = 0; j < m; j++, rv++) {
              x[j] = T.rx[rv] / 10;
              y[j] = T.ry[rv] / 10;
              if (el) h[j] = T.rh[rh++] / 4;
            }
            const line = { x, y, h, w: T.rw[ri] / 10, c, f };
            const ox = GX + (tx * 4 + (k % 4) + 0.5) * S,
              oy = GY + (ty * 4 + (k >> 2) + 0.5) * S;
            if (el) arch(line, ox, oy); // on to modelled bridges that climb higher than the data says
            if (c > 2 && c < 7 && !el) street(line, midX, midY, lit);
            for (const L of outside(line, ox, oy)) {
              ribbons(L, o, ox, oy);
              if ((c < 5 && m > 1) || c === 9 || c === 10 || (c === 8 && el)) cell.cars.push(L);
              else if (c < 8 && !el && m > 1) (cell.lanes ??= []).push(L); // back streets and alleys: no traffic, but shops and gates look on to them
            }
          }
          cell.lamps = new Float32Array(lit);
          tr.push(cell.lamps.buffer);
          for (const k of ['g', 'd', 'e'])
            if (o[k].i.length) {
              const f = fin(o[k]);
              cell[k] = f;
              tr.push(f.p.buffer, f.a.buffer, f.i.buffer);
              if (f.n) tr.push(f.n.buffer);
            }
        }
        if (nt) {
          const [fx, fy] = id.split('_').map(Number),
            X0 = GX + (fx * 4 + (k % 4)) * 1250,
            Y0 = GY + (fy * 4 + (k >> 2)) * 1250,
            spots = [];
          for (let i = 0; i < nt; i++, ti++) {
            const x = (T.tx[ti] * S) / 65535,
              y = (T.ty[ti] * S) / 65535,
              wx = X0 + x,
              wy = Y0 + y;
            if (!BARE.some((b) => Math.hypot(wx - b[0], wy - b[1]) < b[2]) && !hero.at(wx, wy, 0))
              spots.push([x, y, T.th[ti] / 7]);
          }
          const q = wood(spots, reach(T, b - a0 - a1 - a2, a0 + a1 + a2, cell), X0, Y0, S);
          cell.t = q.t;
          cell.tb = q.bins;
          cell.ts = q.show;
          cell.paths = Float32Array.from(q.lamps.flat());
          tr.push(q.t.buffer, q.bins.buffer, q.show.buffer);
        }
        // how much room it takes: west, east, top, north, south, in metres from its middle
        const E = [-S / 2, S / 2, 20, -S / 2, S / 2],
          stretch = (x, y, z) => {
            E[0] = Math.min(E[0], x);
            E[1] = Math.max(E[1], x);
            E[2] = Math.max(E[2], y);
            E[3] = Math.min(E[3], z);
            E[4] = Math.max(E[4], z);
          };
        for (const q of [cell.poly, cell.g, cell.d])
          if (q) for (let i = 0; i < q.p.length; i += 3) stretch(q.p[i], q.p[i + 1], q.p[i + 2]);
        if (cell.a)
          for (let i = 0; i < cell.a.length; i += 4) {
            const r = Math.hypot(cell.a[i + 2], cell.a[i + 3]) / 100 + 2,
              x = (cell.a[i] / 65535 - 0.5) * S,
              z = (0.5 - cell.a[i + 1] / 65535) * S;
            stretch(x - r, cell.b[i + 1] / 20 + 24, z - r); // with a roof or a machine room on top
            stretch(x + r, 0, z + r);
          }
        cell.space = E;
        cells.push(cell);
      }
      if (only) {
        // the outlines of some cells once more (see plans() in js/engine.js)
        const plans = only.map((i) => ({ g: cells[i].g, poly: cells[i].poly })),
          all = plans.flatMap(({ g, poly }) => [g, poly].flatMap((q) => (q ? Object.values(q) : [])));
        self.postMessage({ id, plans }, [...new Set(all.filter(Boolean).map((a) => a.buffer))]);
        return;
      }
      self.postMessage({ id, cells, bytes: T.bytes }, tr);
    } catch (err) {
      self.postMessage({ id, err: String(err) });
    }
  };
