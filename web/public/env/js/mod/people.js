// People: walkers on the pavements, crowds at crossings and bus stops, stallholders and their customers, umbrellas when it rains.
// Everyone is placed once when a cell arrives; the vertex shader then walks them to and fro, so a crowd of thousands costs nothing here.
//
// What they look like is in ../traffic: figure.js (shapes), wardrobe.js (who wears what), gait.js (how they move and are lit).
//
//   walkway(key, [[x, y, h], ...], { width, perMetre })   adds a stream of walkers along any line, plan metres and height
//   crowd(key, x, y, h, n, radius, facing)                adds a standing group;   remove(key) takes either away again
//   seat(key, [[x, y, h, facing], ...])                   people on stools
//   lead(...)                                             someone who is moved by another module, told anew every frame (stations)
import * as THREE from 'three';
import * as engine from '../engine.js';
import { mat, scene, camera, cells, hour, Q, S, GX, GY } from '../engine.js';
import { COMMON } from '../glsl.js';
import { hooks, later } from '../hooks.js';
import { CITY } from '../city.js';
import { cleared, inHero } from '../extras/ground.js';
import { hero, heroReady, plots, plotsReady, zebras, banks } from '../traffic/hero.js';
import { minor, junctions } from '../traffic/net.js';
import { figures } from '../traffic/figure.js';
import { VS, FS, SHADE_VS, SHADE_FS } from '../traffic/gait.js';
import { dress, ACT } from '../traffic/wardrobe.js';
import { moving, ashore } from '../traffic/moving.js';
import * as sim from '../traffic/sim.js';

// ---- the crowd ----
// 24 numbers each, as gait.js reads them: a start x y z and place in the round; b end x y z and speed or facing; c seed, light, mode, extra;
// then twelve from the wardrobe
const W = 24,
  store = new Map(), // key -> { a: numbers, room: the array they live in, x0, x1, z0, z1 }
  few = () => Q.near < 2000,
  PI = Math.PI;
let RANGE = 330;
const uni = {
    uClock: { value: 0 }, // the traffic's own clock, so that walkers and signals agree
    uCrowd: { value: 1 },
    uSunny: { value: 0 }, // time for a parasol
    tFolk: { value: null },
  },
  v = (x) => ({ value: x });
// Levels of detail: how far each reaches, and how many of them there may be. In a dense crowd the radii shrink until the numbers fit.
let LEVELS = [
  [9, 5],
  [22, 22],
  [46, 80],
  [115, 270],
  [330, 700],
];
const CLOSE = 3; // the first three are chosen anew every frame, the others now and then
let sets = null, // the five layers
  shade = null,
  ready3 = false;
const layer = (geo, max, u, vs, fs, order, o) => {
  const g = new THREE.InstancedBufferGeometry(),
    b = new THREE.InstancedInterleavedBuffer(new Float32Array(max * W), W).setUsage(THREE.DynamicDrawUsage);
  if (geo.index) g.index = geo.index;
  for (const a in geo.attributes) g.setAttribute(a, geo.attributes[a]);
  ['iA', 'iB', 'iC', 'iD', 'iE', 'iF'].forEach((k, i) => g.setAttribute(k, new THREE.InterleavedBufferAttribute(b, 4, i * 4)));
  g.instanceCount = 0;
  const k = mat(vs, COMMON + fs, { ...uni, ...u }, { side: 2, ...o }),
    m = new THREE.Mesh(g, o ? k : moving(k));
  m.frustumCulled = false;
  m.matrixAutoUpdate = false;
  m.renderOrder = order;
  scene.add(ashore(m));
  return { g, b, m, max, u: k.uniforms, tris: (geo.index || geo.attributes.position).count / 3, still: 0 };
};
// a fast repeatable generator per cell
const dice = (s) => () => (s = (s * 1664525 + 1013904223) >>> 0) / 4294967296;
let seedAt = 0;
// the shaders' own random numbers, for the few things that have to be known on both sides
const F = Math.fround,
  fr = (x) => F(x - Math.floor(x));
const h1 = (p) => {
  p = fr(F(p * 0.1031));
  p = F(p * F(p + 33.33));
  p = F(p * F(p + p));
  return fr(p);
};
const rank = (seed) => h1(F(F(seed) * 1931)); // who is out at quiet hours
// a seed for someone who comes and goes together with another
const mate = (r, seed) => {
  const k = rank(seed);
  let best = r(),
    d = 1;
  for (let i = 0; i < 40 && d > 0.012; i++) {
    const s = r(),
      e = Math.abs(rank(s) - k);
    if (e < d) [d, best] = [e, s];
  }
  return best;
};
// Outfits are drawn as they are needed, a thousand to a kind; nobody meets their double
const racks = {};
const POOL = 1024;
const outfit = (r, kind) => {
  const k = (racks[kind] ??= []),
    i = (r() * POOL) | 0;
  return (k[i] ??= dress(dice(i * 6151 + kind.length * 97 + kind.charCodeAt(0) * 7), kind));
};
// room: how far to the side of their line there is ground
const walker = (o, r, x0, y0, h0, x1, y1, h1, room = 0.6) => {
  const L = Math.hypot(x1 - x0, y1 - y0),
    q = r(),
    seed = r(),
    at = r(),
    v = q < 0.2 ? 0.7 + r() * 0.25 : q > 0.8 ? 1.4 + r() * 0.3 : 0.98 + r() * 0.42, // strollers, people in a hurry, the rest
    row = (v, s, side, d) => o.push(x0, h0, -y0, at, x1, h1, -y1, v, s, 0, 0, side, ...d),
    kind = room > 0.55 && L > 6 ? r() : 1;
  if (kind < 0.035) {
    // a grown-up with a child by the hand, on the left
    const s = 0.75 + r() * 0.15;
    row(s, seed, 0.33, dress(r, 'parent', ACT.lead));
    row(s, mate(r, seed), -0.33, dress(r, 'child', ACT.led));
  } else if (kind < 0.17) {
    const s = Math.min(v, 1.2);
    row(s, seed, 0.31, outfit(r, 'walk'));
    row(s, mate(r, seed), -0.31, outfit(r, 'walk'));
  } else row(v, seed, 0, outfit(r, 'walk'));
};
const stander = (o, r, x, y, h, facing, kind = 'stand', sit = false) =>
  o.push(x, h, -y, 0, x, h, -y, facing, r(), 0, sit ? 3 : 2, 0, ...outfit(r, sit ? 'sit' : kind));
// two or three in a talk
const chat = (o, r, x, y, h, n) => {
  const a0 = r() * 6.28,
    seed = r(),
    R = n > 2 ? 0.52 : 0.42;
  for (let i = 0; i < n; i++) {
    const a = a0 + (i * 2 * PI) / n + (r() - 0.5) * 0.4,
      px = x + Math.cos(a) * R,
      py = y + Math.sin(a) * R;
    o.push(
      px,
      h,
      -py,
      0,
      px,
      h,
      -py,
      a + PI + (r() - 0.5) * 0.5,
      i ? mate(r, seed) : seed,
      0,
      2,
      0,
      ...outfit(r, r() < 0.62 ? 'chat' : 'stand'),
    );
  }
};
const crosser = (o, r, x0, y0, h0, x1, y1, h1, when, cycle) =>
  o.push(x0, h0, -y0, when, x1, h1, -y1, 1.15 + r() * 0.35, r(), 0, 1, cycle, ...outfit(r, 'cross'));
// adds the rows of o to a key's people; the numbers live in a longer array, so that many small groups on one key cost no copying
function put(key, o) {
  if (!store.has(key)) store.set(key, { a: null, room: new Float32Array(0), x0: 1e9, x1: -1e9, z0: 1e9, z1: -1e9 });
  const s = store.get(key),
    n = s.a?.length || 0;
  if (n + o.length > s.room.length) {
    const wide = new Float32Array(n ? Math.max(n * 2, n + o.length) : o.length);
    if (n) wide.set(s.a);
    s.room = wide;
  }
  s.room.set(o, n);
  s.a = s.room.subarray(0, n + o.length);
  for (let i = n; i < s.a.length; i += W)
    for (const k of [0, 4]) {
      s.x0 = Math.min(s.x0, s.a[i + k]);
      s.x1 = Math.max(s.x1, s.a[i + k]);
      s.z0 = Math.min(s.z0, s.a[i + k + 2]);
      s.z1 = Math.max(s.z1, s.a[i + k + 2]);
    }
  dirty();
}

export function walkway(key, pts, { width = 3, perMetre = 0.3 } = {}) {
  const r = dice(++seedAt * 7919),
    o = [];
  for (let i = 1; i < pts.length; i++) {
    const [ax, ay, ah = 0] = pts[i - 1],
      [bx, by, bh = 0] = pts[i],
      l = Math.hypot(bx - ax, by - ay),
      n = Math.round(l * perMetre * (0.7 + r() * 0.6));
    if (l < 2) continue;
    for (let k = 0; k < n; k++) {
      const s = Math.min(l, 18 + r() * 50),
        t0 = r() * (l - s),
        d = (r() - 0.5) * width,
        at = (t, e) => [
          ax + ((bx - ax) * t) / l - ((by - ay) / l) * e,
          ay + ((by - ay) * t) / l + ((bx - ax) / l) * e,
          ah + ((bh - ah) * t) / l,
        ];
      if (r() < 0.12) {
        const p = at(t0, Math.sign(d) * width * 0.48);
        r() < 0.3 && width > 2.2 ? chat(o, r, ...p, 2) : stander(o, r, ...p, r() * 6.28);
      } else {
        const p = at(t0, d),
          q = at(t0 + s, d + (r() - 0.5) * 0.8);
        const room = width / 2 + 0.25 - Math.abs(d);
        r() < 0.5 ? walker(o, r, ...p, ...q, room) : walker(o, r, ...q, ...p, room);
      }
    }
  }
  put(key, o);
}
export function crowd(key, x, y, h, n, radius, facing) {
  const r = dice(++seedAt * 104729),
    o = [];
  for (let i = 0; i < n; i++) {
    const a = r() * 6.28,
      d = Math.sqrt(r()) * radius,
      m = r() < 0.4 ? 3 : 2;
    if (facing === undefined && i + m <= n && r() < 0.6) {
      const e = Math.min(d, Math.max(0, radius - 0.4));
      chat(o, r, x + Math.cos(a) * e, y + Math.sin(a) * e, h, m);
      i += m - 1;
      continue;
    }
    stander(o, r, x + Math.cos(a) * d, y + Math.sin(a) * d, h, facing === undefined ? r() * 6.28 : facing + (r() - 0.5));
  }
  put(key, o);
}
// people on stools: rows of [x, y, height of the ground, facing]
export function seat(key, rows) {
  const r = dice(++seedAt * 7331),
    o = [];
  for (const [x, y, h, facing] of rows) stander(o, r, x, y, h, facing, 'stand', true);
  put(key, o);
}
export const remove = (k) => {
  if (store.delete(k)) dirty();
};

// ---- where the ground is free: one pixel to the metre, red for buildings, green for roads ----
const N = 1250;
let cv = null;
function plan(cell, D, roads) {
  cv ??= new OffscreenCanvas(N, N);
  const c = cv.getContext('2d', { willReadFrequently: true });
  c.setTransform(1, 0, 0, 1, 0, 0);
  c.globalCompositeOperation = 'source-over';
  c.fillStyle = '#000';
  c.fillRect(0, 0, N, N);
  c.globalCompositeOperation = 'lighter';
  c.fillStyle = '#f00';
  if (D.a)
    for (let i = 0; i < D.a.length; i += 4) {
      const k = D.b[i + 3] % 256;
      if (k === 8 || k === 10 || k === 9 || D.b[i + 3] > 2300) continue;
      const a = (D.b[i] / 65535) * PI,
        q = Math.cos(a),
        s = Math.sin(a);
      c.setTransform(q, s, -s, q, (D.a[i] / 65535) * N, (D.a[i + 1] / 65535) * N);
      c.fillRect(-D.a[i + 2] / 100, -D.a[i + 3] / 100, D.a[i + 2] / 50, D.a[i + 3] / 50);
    }
  if (D.poly) {
    // roof triangles, x z about the cell centre
    c.setTransform(1, 0, 0, -1, N / 2, N / 2);
    const { p, n, i: I } = D.poly;
    c.beginPath();
    for (let t = 0; t < I.length; t += 3) {
      if (n[I[t] * 3 + 1] < 0.5) continue;
      for (let j = 0; j < 3; j++) c[j ? 'lineTo' : 'moveTo'](p[I[t + j] * 3], p[I[t + j] * 3 + 2]);
      c.closePath();
    }
    c.fill();
  }
  const ox = GX + cell.cx * S,
    oy = GY + cell.cy * S;
  if (plots.length) {
    c.setTransform(1, 0, 0, 1, -ox, -oy);
    for (const P of plots) {
      if (P[0][0] < ox - 200 || P[0][0] > ox + S + 200 || P[0][1] < oy - 200 || P[0][1] > oy + S + 200) continue;
      c.beginPath();
      P.forEach((q, i) => c[i ? 'lineTo' : 'moveTo'](q[0], q[1]));
      c.fill();
    }
  }
  c.setTransform(1, 0, 0, 1, N / 2, N / 2);
  c.strokeStyle = '#0f0';
  c.lineCap = 'round';
  for (const L of roads) {
    if (L.f & 4 || L.c > 4.5) continue;
    c.lineWidth = L.w;
    c.beginPath();
    for (let i = 0; i < L.x.length; i++) c[i ? 'lineTo' : 'moveTo'](L.x[i], L.y[i]);
    c.stroke();
  }
  const px = c.getImageData(0, 0, N, N).data;
  return (x, y) => {
    if (cleared(x, y)) return 1;
    const i = Math.floor(x - ox),
      j = Math.floor(y - oy);
    if (i < 0 || j < 0 || i >= N || j >= N) return 0;
    const q = (j * N + i) * 4;
    return (px[q] > 90 ? 1 : 0) + (px[q + 1] > 90 ? 2 : 0);
  };
}
// The street that is busiest after dark (Yaowarat Road in Bangkok): 2 on the street itself, 1 in the lanes around it
const BUSY = CITY.crowds || CITY.neon || [];
const lively = (x, y) => {
  let near = 1e9;
  for (let i = 1; i < BUSY.length; i++) {
    const [ax, ay] = BUSY[i - 1],
      dx = BUSY[i][0] - ax,
      dy = BUSY[i][1] - ay,
      t = Math.max(0, Math.min(1, ((x - ax) * dx + (y - ay) * dy) / (dx * dx + dy * dy)));
    near = Math.min(near, Math.hypot(ax + dx * t - x, ay + dy * t - y));
  }
  return near < 16 ? 2 : near < 260 ? 1 : 0;
};
function* along(L, ox, oy, off, step) {
  let next = step * 0.5,
    d = 0;
  for (let i = 1; i < L.x.length; i++) {
    const dx = L.x[i] - L.x[i - 1],
      dy = L.y[i] - L.y[i - 1],
      l = Math.hypot(dx, dy);
    if (l < 1e-3) continue;
    while (next < d + l) {
      const t = next - d;
      yield [
        ox + L.x[i - 1] + (dx / l) * t - (dy / l) * off,
        oy + L.y[i - 1] + (dy / l) * t + (dx / l) * off,
        Math.atan2(dy, dx),
      ];
      next += step;
    }
    d += l;
  }
}
function* settle(cell, roads, used) {
  const r = dice(cell.cx * 7919 + cell.cy * 104729 + 13),
    o = [],
    ox = GX + (cell.cx + 0.5) * S,
    oy = GY + (cell.cy + 0.5) * S,
    built = hero?.inArea,
    height = (x, y) => (built && hero.inArea(x, y) ? hero.groundY(x, -y) : 0.04);
  // one side of a street: runs of clear pavement, then people along them
  const line = (L, lx, ly, off, dens, open) => {
    let run = [];
    const flushRun = () => {
      const m = run.length;
      if (m > 3) {
        const n = Math.floor(m * 3 * dens * (0.6 + r() * 0.8) + r());
        for (let k = 0; k < n; k++) {
          const a = (r() * (m - 3)) | 0,
            b = Math.min(m - 1, a + 3 + ((r() * 14) | 0)),
            A = run[a],
            B = run[b],
            M = run[(a + b) >> 1],
            j = (r() - 0.5) * (L.c > 3.5 ? 0.8 : 1.4);
          // keep to straight stretches
          if (Math.hypot((A[0] + B[0]) / 2 - M[0], (A[1] + B[1]) / 2 - M[1]) > 1.1) continue;
          const nx = -Math.sin(A[2]) * j,
            ny = Math.cos(A[2]) * j;
          if (r() < 0.16)
            stander(o, r, A[0] + nx, A[1] + ny, height(A[0], A[1]), A[2] + (r() < 0.5 ? 0 : PI) + (r() - 0.5) * 2.4);
          else walker(o, r, A[0] + nx, A[1] + ny, height(A[0], A[1]), B[0] + nx, B[1] + ny, height(B[0], B[1]));
        }
      }
      run = [];
    };
    for (const p of along(L, lx, ly, off, 3)) {
      if (open(p[0], p[1])) run.push(p);
      else flushRun();
    }
    flushRun();
  };
  for (const L of roads) {
    const main = L.c < 4.5,
      m = L.x.length >> 1,
      mx = ox + L.x[m],
      my = oy + L.y[m],
      hot = lively(mx, my),
      inn = inHero(mx, my);
    if (built && main && hero.inArea(mx, my)) continue; // laid out from the measured kerbs below
    yield;
    // walkers per metre of pavement, and how far from the kerb they spread
    let dens = main ? (L.c < 3.5 ? 0.055 : 0.04) : L.c < 5.5 ? 0.014 : 0.005,
      lanes = L.c < 3.5 ? [1.0, 2.2] : [0.9];
    if (inn) dens = main ? 0.2 : 0.07;
    if (hot) dens = main ? 0.25 : 0.1;
    if (hot > 1) {
      dens = 2;
      lanes = [0.6, 1.4, 2.3, 3.4, 4.7];
    }
    for (const s of [1, -1]) {
      if (main) for (const d of lanes) line(L, ox, oy, s * (L.w / 2 + d), dens / lanes.length, (x, y) => !used(x, y));
      else line(L, ox, oy, s * (L.w / 2 + 0.35), dens / 2, (x, y) => !(used(x, y) & 1) && !(used(x, y) & 2));
      // a bus stop half-way along the longer main streets, on the kerb side
      if (main && s > 0 && L.c < 3.5 && L.c > 1.5 && !hot) {
        const P = [...along(L, ox, oy, L.w / 2 + 1.5, 3)];
        if (P.length > 45) {
          const c = P[P.length >> 1];
          for (let k = 0, n = 4 + r() * 8; k < n; k++) {
            const t = (r() - 0.5) * 9,
              e = r() * 1.6,
              x = c[0] + Math.cos(c[2]) * t - Math.sin(c[2]) * e,
              y = c[1] + Math.sin(c[2]) * t + Math.cos(c[2]) * e;
            if (!used(x, y)) stander(o, r, x, y, height(x, y), c[2] - PI / 2 + (r() - 0.5) * 1.6);
          }
        }
      }
    }
  }
  if (built) district(o, r, line, used, cell);
  store.delete('@' + cell.key);
  put('@' + cell.key, o);
}
// the hero district, from its measured kerbs, crossings and street furniture
function district(o, r, line, used, cell) {
  const x0 = GX + cell.cx * S,
    y0 = GY + cell.cy * S,
    mine = (x, y) => x >= x0 && x < x0 + S && y >= y0 && y < y0 + S;
  const up = (x, y) => mine(x, y) && hero.isRaised(x, -y) && !(used(x, y) & 1);
  for (const L of hero.lanes) {
    const X = { x: L.pts.map((p) => p[0]), y: L.pts.map((p) => p[1]) };
    for (const d of [1.0, 2.3, 3.8, 5.4]) line(X, 0, 0, L.w / 2 + d, 0.11, up);
  }
  const D = hero.data,
    h = (x, y) => hero.groundY(x, -y);
  for (const s of D.props?.shelter || [])
    if (mine(s.x, s.y))
      for (let k = 0, n = 7 + r() * 9; k < n; k++) {
        const t = (r() - 0.5) * 9,
          e = (r() - 0.5) * 2.4,
          x = s.x + Math.cos(s.a) * t - Math.sin(s.a) * e,
          y = s.y + Math.sin(s.a) * t + Math.cos(s.a) * e;
        if (up(x, y)) stander(o, r, x, y, h(x, y), s.a + (r() < 0.8 ? PI / 2 : -PI / 2) + (r() - 0.5) * 1.4);
      }
  for (const s of D.props?.cart || [])
    if (mine(s.x, s.y)) {
      const a0 = s.a + PI / 2;
      stander(o, r, s.x - Math.cos(a0) * 0.85, s.y - Math.sin(a0) * 0.85, h(s.x, s.y), a0, 'cart');
      for (let k = 0, n = Math.floor(r() * 3.2); k < n; k++) {
        const t = (r() - 0.5) * 1.8,
          x = s.x + Math.cos(a0) * (0.95 + r() * 0.5) - Math.sin(a0) * t,
          y = s.y + Math.sin(a0) * (0.95 + r() * 0.5) + Math.cos(a0) * t;
        stander(o, r, x, y, h(x, y), a0 + PI + (r() - 0.5) * 0.8);
      }
    }
  for (const s of D.props?.stools || [])
    if (mine(s.x, s.y))
      for (let k = 0, n = 1 + r() * 3; k < n; k++) {
        const a = s.a + (k * PI) / 2 + 0.4;
        stander(o, r, s.x + Math.cos(a) * 0.75, s.y + Math.sin(a) * 0.75, h(s.x, s.y), a + PI, 'sit', true);
      }
  for (const s of D.props?.rank || [])
    if (mine(s.x, s.y))
      for (let k = 0; k < 4; k++) {
        const x = s.x + (r() - 0.5) * 5,
          y = s.y + (r() - 0.5) * 5;
        if (up(x, y)) stander(o, r, x, y, h(x, y), r() * 6.28, 'win', r() < 0.4);
      }
  // walkers up on the skywalk, under its roofs
  for (const w of D.roof || [])
    for (let i = 1; i < w.pts.length; i++) {
      const [ax, ay] = w.pts[i - 1],
        [bx, by] = w.pts[i],
        l = Math.hypot(bx - ax, by - ay),
        W = w.w * 0.36;
      for (let k = 0, n = l * W * 0.09 + r(); k < n - 1; k++) {
        const q = Math.min(l, 12 + r() * 45),
          t = r() * (l - q),
          e = (r() - 0.5) * 2 * W,
          px = ax + ((bx - ax) * t) / l - ((by - ay) / l) * e,
          py = ay + ((by - ay) * t) / l + ((bx - ax) / l) * e;
        if (!mine(px, py)) continue;
        const qx = px + ((bx - ax) * q) / l,
          qy = py + ((by - ay) * q) / l,
          y = hero.DECK_Y + 0.02;
        r() < 0.5 ? walker(o, r, px, py, y, qx, qy, y) : walker(o, r, qx, qy, y, px, py, y);
      }
    }
  // zebra crossings: everyone sets off when the cars on that street are held
  for (const z of zebras()) {
    if (!mine(z.x, z.y)) continue;
    const ends = banks(z);
    for (let i = 0, n = (z.j < 0 ? 6 : 15) + r() * 10; i < n; i++) {
      const t = (r() - 0.5) * (z.half * 2 + 1),
        s = r() < 0.5 ? 1 : -1,
        at = (s) => {
          const q = s * (ends[s > 0 ? 0 : 1] + r() * 1.7);
          return [z.x + Math.cos(z.a) * t - Math.sin(z.a) * q, z.y + Math.sin(z.a) * t + Math.cos(z.a) * q];
        },
        [px, py] = at(s),
        [qx, qy] = at(-s);
      crosser(o, r, px, py, h(px, py), qx, qy, h(qx, qy), z.when, z.cycle);
    }
  }
}
// crossings at the other signalled junctions near the eye
let crossSig = '';
function crossings() {
  const sig = junctions.length + '_' + (junctions[0]?.x | 0) + '_' + (junctions[junctions.length - 1]?.x | 0);
  if (sig === crossSig) return;
  crossSig = sig;
  const o = [],
    r = dice(77);
  for (const J of junctions) {
    if (J.hero >= 0) continue;
    for (const w of J.app) {
      const z = w.zebra[w.zebra.length - 1];
      if (!z) continue;
      const p = sim.point(w, z.s, 0),
        a = p[3],
        hw = w.e.w / 2 + 1.2,
        n = (inHero(p[0], p[1]) || lively(p[0], p[1]) ? 10 : 3) + r() * 4;
      for (let i = 0; i < n; i++) {
        const t = (r() - 0.5) * 3,
          d = r() < 0.5 ? 1 : -1,
          at = (q) => [p[0] + Math.cos(a) * t - Math.sin(a) * q, p[1] + Math.sin(a) * t + Math.cos(a) * q];
        crosser(o, r, ...at(d * (hw + r() * 1.4)), 0.04, ...at(-d * (hw + r() * 1.4)), 0.04, z.when, z.cycle);
      }
    }
  }
  store.delete('crossings');
  put('crossings', o);
}

export function init() {
  if (few()) [RANGE, LEVELS] = [180, [[5, 1], [13, 8], [30, 24], [75, 90], [180, 240]]]; // prettier-ignore
  const fig = figures();
  uni.tFolk.value = fig.table;
  sets = fig.levels.map((geo, i) => {
    const s = layer(geo, i < CLOSE ? LEVELS[i][1] * 2 + 24 : Math.round(LEVELS[i][1] * 1.7) + 240, { uNear: v(0), uFar: v(LEVELS[i][0]), uLevel: v(i), uThin: v(0), uFine: v(i < CLOSE ? 1 : 0), uSunAt: engine.G?.uSun ?? v(new THREE.Vector3(0, 1, 0)) }, VS, FS, 1); // prettier-ignore
    s.m.name = 'people ' + i;
    s.R = LEVELS[i][0];
    return s;
  });
  const q = new THREE.BufferGeometry();
  q.setAttribute('position', new THREE.BufferAttribute(new Float32Array([-1, -1, 0, 1, -1, 0, 1, 1, 0, -1, 1, 0]), 3));
  q.setIndex([0, 1, 2, 0, 2, 3]);
  shade = layer(q, sets[0].max + sets[1].max + sets[2].max + sets[3].max, { uNear: v(0), uFar: v(RANGE * 0.38), uSunAt: sets[0].u.uSunAt }, SHADE_VS, SHADE_FS, 0.45, {
    blending: THREE.CustomBlending,
    blendSrc: THREE.ZeroFactor,
    blendDst: THREE.OneMinusSrcAlphaFactor,
    depthWrite: false,
  }); // prettier-ignore
  shade.m.name = 'people shade';
  for (const s of [...sets, shade]) s.m.visible = false;
  // the shapes are cut in small steps while the city loads
  for (const j of fig.jobs) later(j);
  later(() => (ready3 = true));
  hooks.cell.push((cell, D) => {
    pending.set(cell.key, [cell, D]);
    kick();
  });
  hooks.drop.push((c) => {
    pending.delete(c.key);
    remove('@' + c.key);
  });
  heroReady
    .then(() => plotsReady)
    .then(() => {
      ready = true;
      let n = 0;
      const t = setInterval(() => (kick(), (!hero || hero.built !== false || ++n > 200) && clearInterval(t)), 60);
    });
}
let pending = new Map(),
  ready = false;
const HOURS = [
  0.3, 0.2, 0.12, 0.06, 0.05, 0.12, 0.4, 0.75, 0.85, 0.75, 0.75, 0.9, 1, 0.95, 0.85, 0.85, 0.95, 1, 1, 1, 0.95, 0.8, 0.6, 0.45,
];
// cells are peopled only once the eye comes near, a few milliseconds each
function kick() {
  const eye = camera?.position;
  if (!ready || !eye || eye.y > 700 || (hero && hero.built === false)) return;
  for (const [k, [cell, D]] of pending) {
    if (!cell.full) continue;
    const dx = Math.max(0, Math.abs(cell.mid.x - eye.x) - S / 2),
      dz = Math.max(0, Math.abs(cell.mid.z - eye.z) - S / 2);
    if (Math.hypot(dx, dz) > RANGE + 150) continue;
    pending.delete(k);
    later(() => {
      if (cells.get(k) !== cell) return;
      const roads = [...cell.cars.filter((L) => L.c > 0.5 && L.c < 4.5 && !(L.f & 4)), ...minor(D)],
        used = plan(cell, D, roads);
      const it = settle(cell, roads, used),
        step = () => {
          const t = performance.now();
          while (cells.get(k) === cell) {
            if (it.next().done) return;
            if (performance.now() - t > 2.5) return later(step);
          }
        };
      later(step);
    });
  }
}

// ---- who is drawn, and how finely ----
const TURN = 0.28; // as in gait.js
const at = [0, 0, 0];
// where someone is now; the same sums as in the shader
function where(a, i, clock) {
  const m = a[i + 10];
  if (m > 1.5) return ((at[0] = a[i]), (at[1] = a[i + 1]), (at[2] = a[i + 2]), at);
  const dx = a[i + 4] - a[i],
    dy = a[i + 5] - a[i + 1],
    dz = a[i + 6] - a[i + 2],
    L = Math.max(Math.hypot(dx, dz), 0.01),
    v = a[i + 7];
  let f = 0;
  if (m < 0.5) {
    const T = 2 * L + 2 * PI * TURN,
      t = PI * TURN,
      s = (clock * v + a[i + 3] * T) % T,
      e = a[i + 11] + TURN,
      out = s < L + t / 2 ? 1 : -1;
    f = s < L ? s / L : s < L + t ? 1 : s < 2 * L + t ? 1 - (s - L - t) / L : 0;
    at[0] = a[i] + dx * f - (dz / L) * e * out;
    at[2] = a[i + 2] + dz * f + (dx / L) * e * out;
  } else {
    const T = a[i + 11],
      u = clock + 4000 * T - a[i + 3],
      n = Math.floor(u / T);
    f = Math.min(1, Math.max(0, ((u - n * T - h1(a[i + 8] * 77) * 3) * v) / L));
    if (n % 2) f = 1 - f;
    at[0] = a[i] + dx * f;
    at[2] = a[i + 2] + dz * f;
  }
  at[1] = a[i + 1] + dy * f;
  return at;
}
// what the camera sees, with a margin: enough for the turns and steps until the next look
const planes = new Float32Array(20),
  PV = new THREE.Matrix4();
function look(cam) {
  cam.updateMatrixWorld();
  const e = PV.multiplyMatrices(cam.projectionMatrix, PV.copy(cam.matrixWorld).invert()).elements;
  for (let k = 0; k < 4; k++) {
    const s = k & 1 ? -1 : 1,
      r = k >> 1,
      p = [0, 1, 2, 3].map((c) => e[c * 4 + 3] + s * e[c * 4 + r]),
      l = Math.hypot(p[0], p[1], p[2]);
    for (let c = 0; c < 4; c++) planes[k * 4 + c] = p[c] / l;
  }
}
const inView = (x, y, z, r) => {
  for (let k = 0; k < 16; k += 4) if (planes[k] * x + planes[k + 1] * y + planes[k + 2] * z + planes[k + 3] < -r) return false;
  return true;
};
// people led by others, in the same numbers; told anew every frame
const GUESTS = 1000,
  led = { a: new Float32Array(GUESTS * W), n: 0 };
// x, h, z: where; walk: share of a walk, 0 stands; step: how many double steps so far; pace in m/s; li: light of the hall; who: from outfitOf();
// pose: 0 walks or stands, 1 runs, 2 cycles, 3 sits on the ground, 4 aerobics, 5 tai chi, 6 pedals a boat, 7 sits on a bench (see gait.js)
export function lead(x, h, z, yaw, walk, step, pace, li, seed, who, pose = 0) {
  if (led.n >= GUESTS) return;
  const i = led.n++ * W,
    a = led.a;
  a[i] = x;
  a[i + 1] = a[i + 5] = h;
  a[i + 2] = a[i + 6] = z;
  a[i + 3] = step;
  a[i + 4] = walk;
  a[i + 5] = pace;
  a[i + 7] = yaw;
  a[i + 8] = seed;
  a[i + 9] = li;
  a[i + 10] = 4;
  a[i + 11] = pose;
  a.set(who, i + 12);
}
// the way that person goes in one double step
export const strideOf = (pace, seed, who) => {
  const size = 0.55 + (0.65 * (who[11] % 256)) / 255;
  return (0.6 + (0.58 * pace) / Math.sqrt(size)) * size * (0.95 + 0.1 * h1(F(F(seed) * 7)));
};
export const outfitOf = (seed, kind = 'stand', act = null) => dress(dice((seed * 1e6) | 0), kind, act);

let near = [], // everyone who may be close by: numbers, index, numbers, index ...
  nearAt = null,
  midAt = null,
  farAt = null,
  midT = 0,
  farT = 0,
  thin = 0;
const dirty = () => (nearAt = midAt = farAt = null);
const add = (s, a, i) => {
  if (s.g.instanceCount >= s.max) return false;
  const o = s.g.instanceCount++ * W,
    A = s.b.array;
  for (let k = 0; k < W; k++) A[o + k] = a[i + k];
  return true;
};
const send = (s, from = 0) => {
  const n = s.g.instanceCount;
  s.m.visible = n > 0;
  if (n <= from) return;
  if (from) s.b.addUpdateRange(from * W, (n - from) * W);
  else (s.b.clearUpdateRanges(), s.b.addUpdateRange(0, n * W));
  s.b.needsUpdate = true;
};
// calls f(numbers, index) for all whose way comes within R of the eye
function around(eye, R, f) {
  for (const { a, x0, x1, z0, z1 } of store.values()) {
    if (eye.x < x0 - R || eye.x > x1 + R || eye.z < z0 - R || eye.z > z1 + R) continue;
    for (let i = 0; i < a.length; i += W) {
      const x = (a[i] + a[i + 4]) / 2 - eye.x,
        z = (a[i + 2] + a[i + 6]) / 2 - eye.z,
        h = Math.hypot(a[i] - a[i + 4], a[i + 2] - a[i + 6]) / 2 + R + 1;
      if (x * x + z * z < h * h) f(a, i);
    }
  }
}
const out = (a, i) =>
  a[i + 10] > 3.5 ||
  rank(a[i + 8]) < uni.uCrowd.value * (1 - 0.45 * (engine.G?.uRain?.value ?? 0) * (a[i + 10] < 0.5 ? 1 : 0)) + 0.002;
const BINS = 96,
  bins = new Float32Array(BINS);
// the radius up to which no more than `cap` are found, from `from` on; distances are counted in bins up to `span`
const within = (cap, span, from = 0) => {
  let n = 0;
  for (let k = Math.max(0, Math.floor((from / span) * BINS)); k < BINS; k++)
    if ((n += bins[k]) > cap) return Math.max(1, k) * (span / BINS);
  return span;
};
const LAP = 0.86; // two neighbouring levels are both drawn over the last part of a radius, one fading into the other
const dist = (p, eye) => Math.hypot(p[0] - eye.x, p[1] + 1 - eye.y, p[2] - eye.z);
const dirWas = new THREE.Vector3(),
  dirMid = new THREE.Vector3(),
  dirFar = new THREE.Vector3();

export const stats = () => {
  const n = sets?.map((s) => (s.m.visible ? s.g.instanceCount : 0)) ?? [0, 0, 0, 0, 0],
    g = shade?.m.visible ? shade.g.instanceCount : 0;
  let all = 0;
  for (const { a } of store.values()) all += a.length / W;
  return { all, near: n[0] + n[1] + n[2], far: n[3] + n[4], levels: n, shades: g, tris: n.reduce((t, k, i) => t + k * (sets?.[i].tris ?? 0), g * 2) };
}; // prettier-ignore
export function update(dt, eye) {
  const i = Math.floor(hour) % 24,
    f = hour - Math.floor(hour),
    G = engine.G,
    clock = sim.clock;
  uni.uClock.value = clock;
  uni.uCrowd.value = HOURS[i] * (1 - f) + HOURS[(i + 1) % 24] * f;
  uni.uSunny.value = G && G.uSun.value.y > 0.55 && G.uSunCol.value.y > 2 && G.uRain.value < 0.05 ? 1 : 0;
  kick();
  const on = ready3 && eye.y < RANGE,
    guests = led.n;
  led.n = 0;
  if (!on) {
    for (const s of [...sets, shade]) s.m.visible = false;
    return;
  }
  crossings();
  const dir = camera.getWorldDirection(dirWas),
    [R0, R1, R2, R3, R4] = LEVELS.map((l) => l[0]);
  look(camera);
  // ---- near by, every frame ----
  if (!nearAt || nearAt.distanceTo(eye) > 6) {
    nearAt = eye.clone();
    near = [];
    around(eye, R2 + 7, (a, i) => near.push(a, i));
  }
  bins.fill(0);
  const seen = [];
  const count = (a, i) => {
    if (!out(a, i)) return;
    const p = where(a, i, clock),
      d = dist(p, eye);
    if (d > R2 || !inView(p[0], p[1] + 0.9, p[2], 1.3)) return;
    bins[Math.min(BINS - 1, ((d / R2) * BINS) | 0)]++;
    seen.push(a, i, d);
  };
  for (let k = 0; k < near.length; k += 2) count(near[k], near[k + 1]);
  for (let k = 0; k < guests; k++) count(led.a, k * W);
  // the radii follow the crowd gently, so that nobody changes in a blink; in still pictures at once
  let from = 0;
  for (let l = 0; l < CLOSE; l++) {
    const s = sets[l],
      want = Math.min(LEVELS[l][0], within(LEVELS[l][1], R2, from));
    s.R = dt && want > s.R * 0.75 ? s.R + (want - s.R) * Math.min(1, dt * (want < s.R ? 4 : 1.2)) : want;
    s.g.instanceCount = 0;
    from = s.R * LAP;
  }
  shade.g.instanceCount = 0;
  const [r0, r1, r2] = sets.map((s) => s.R);
  for (let k = 0; k < seen.length; k += 3) {
    const a = seen[k],
      i = seen[k + 1],
      d = seen[k + 2];
    if (d < r0) add(sets[0], a, i);
    if (d < r1 && d > r0 * LAP - 0.05) add(sets[1], a, i);
    if (d < r2 && d > r1 * LAP - 0.05) add(sets[2], a, i);
    if (d < r2) add(shade, a, i);
  }
  // ---- farther off, now and then ----
  midT += dt;
  farT += dt;
  if (!midAt || midAt.distanceTo(eye) > 4 || dirMid.dot(dir) < 0.985 || midT > 0.9 || !dt) {
    midAt = eye.clone();
    dirMid.copy(dir);
    midT = 0;
    const s = sets[3],
      list = [];
    bins.fill(0);
    around(eye, R3 + 6, (a, i) => {
      if (!out(a, i)) return;
      const p = where(a, i, clock),
        d = dist(p, eye);
      if (d > R3 + 5 || d < r2 * LAP - 5 || !inView(p[0], p[1] + 0.9, p[2], 2.5 + d * 0.17)) return;
      bins[Math.min(BINS - 1, ((d / (R3 + 5)) * BINS) | 0)]++;
      list.push(a, i, d);
    });
    for (let k = 0; k < guests; k++) {
      const p = where(led.a, k * W, clock),
        d = dist(p, eye);
      if (d < R3 + 5 && d > r2 * LAP && inView(p[0], p[1] + 0.9, p[2], 1.3))
        bins[Math.min(BINS - 1, ((d / (R3 + 5)) * BINS) | 0)]++;
    }
    const want = Math.max(Math.min(R3, within(LEVELS[3][1], R3 + 5, r2 * LAP - 4) - 5), r2 * 1.2);
    s.R = dt && want > s.R * 0.75 ? s.R + (want - s.R) * 0.5 : want;
    s.g.instanceCount = 0;
    for (let k = 0; k < list.length; k += 3) if (list[k + 2] < s.R + 4) add(s, list[k], list[k + 1]);
    s.still = s.g.instanceCount;
    s.fresh = true;
  }
  const r3 = sets[3].R;
  if (!farAt || farAt.distanceTo(eye) > RANGE * 0.04 || dirFar.dot(dir) < 0.985 || farT > 5 || !dt) {
    farAt = eye.clone();
    dirFar.copy(dir);
    farT = 0;
    const s = sets[4],
      list = [],
      pad = RANGE * 0.04 + 4;
    bins.fill(0);
    around(eye, R4 + pad, (a, i) => {
      if (!out(a, i)) return;
      const p = where(a, i, clock),
        d = dist(p, eye);
      if (d > R4 + pad || d < r3 * LAP - pad || !inView(p[0], p[1] + 0.9, p[2], 3 + d * 0.17)) return;
      bins[Math.min(BINS - 1, ((d / (R4 + pad)) * BINS) | 0)]++;
      list.push(a, i, d);
    });
    for (let k = 0; k < guests; k++) {
      const p = where(led.a, k * W, clock),
        d = dist(p, eye);
      if (d < R4 && d > r3 * LAP && inView(p[0], p[1] + 0.9, p[2], 1.3))
        bins[Math.min(BINS - 1, ((d / (R4 + pad)) * BINS) | 0)]++;
    }
    // beyond this distance every other one, then every fourth, and so on stays away
    let T = R4,
      n = 1e9;
    for (; T > r3; T *= 0.94) {
      n = 0;
      for (let k = 0; k < BINS; k++) n += bins[k] * Math.min(1, (T / (((k + 0.5) / BINS) * (R4 + pad))) ** 2);
      if (n < LEVELS[4][1]) break;
    }
    thin = T;
    s.g.instanceCount = 0;
    for (let k = 0; k < list.length; k += 3) {
      const d = Math.max(1, list[k + 2] - pad);
      if (h1(F(F(list[k][list[k + 1] + 8]) * 517)) < (T * T) / (d * d)) add(s, list[k], list[k + 1]);
    }
    s.still = s.g.instanceCount;
    s.fresh = true;
  }
  // guests of the middle and far distance join behind the others
  for (const l of [3, 4]) {
    const s = sets[l],
      from = s.still;
    s.g.instanceCount = from;
    for (let k = 0; k < guests; k++) {
      const p = where(led.a, k * W, clock),
        d = dist(p, eye);
      if (d < sets[l].R && d > sets[l - 1].R * LAP && inView(p[0], p[1] + 0.9, p[2], 1.3)) add(s, led.a, k * W);
    }
    s.m.visible = s.g.instanceCount > 0;
    send(s, s.fresh ? 0 : from);
    s.fresh = false;
  }
  // shadows: those near by, then those of the middle distance, told apart by a colour that cannot be
  const S = shade.b.array;
  for (let k = 0, n = sets[3].g.instanceCount; k < n; k++)
    if (add(shade, sets[3].b.array, k * W)) S[(shade.g.instanceCount - 1) * W + 19] = -1;
  for (const s of [sets[0], sets[1], sets[2], shade]) send(s);
  sets.forEach((s, l) => {
    s.u.uNear.value = l ? sets[l - 1].R : 0;
    s.u.uFar.value = l < 4 ? s.R : R4;
  });
  sets[4].u.uThin.value = thin < R4 * 0.99 ? thin : 0;
  shade.u.uNear.value = r2;
}
