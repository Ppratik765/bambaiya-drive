// Moving things: road traffic, trains on the elevated lines, boats on the river.
//   sim.js decides who is where on the streets around the eye; net.js is the street graph; models.js, shade.js and fleet.js draw the vehicles;
//   lights.js throws their light on the road; flow.js carries the streams in the distance; river.js is everything afloat.
import { cleared } from './extras/ground.js';
import * as THREE from 'three';
import { G, mat, cells, Q, scene, S, GX, GY, renderer, hour, camera } from './engine.js';
import { COMMON } from './glsl.js';
import { LM_FS } from './lmshade.js';
import { Build, M } from './build.js';
import { hooks, later } from './hooks.js';
import { MODELS, modelOf } from './traffic/models.js';
import * as fleet from './traffic/fleet.js';
import * as net from './traffic/net.js';
import * as sim from './traffic/sim.js';
import * as lights from './traffic/lights.js';
import * as flow from './traffic/flow.js';
import * as river from './traffic/river.js';
import { settled, hero, heroReady } from './traffic/hero.js';
import { now as weather } from './mod/weather.js';
export { net, sim, parked, river };
export let count = 0;

const { inst, emit, flush } = fleet;

// ---- parked cars along the small streets ----
const parked = new Map();
// Where the real kerb is known, keep to it: gives the sideways offset for a vehicle standing `gap` metres from the kerb,
// or null when there is no kerb within reach and it would stand in the road
function kerb(x, y, nx, ny, side, o, gap) {
  if (!hero?.isRaised || !hero.inArea(x + nx * o, y + ny * o)) return o;
  const up = (d) => hero.isRaised(x + nx * d, -(y + ny * d));
  if (up(0)) return null;
  for (let d = 1; d < 9; d += 0.5) if (up(side * d)) return d > gap + 1.2 ? side * (d - gap) : null;
  return null;
}
function park(cell, small) {
  const [ox, oy] = net.centre(cell),
    out = [];
  let s = cell.cx * 7919 + cell.cy * 104729;
  const r = () => (s = (s * 1664525 + 1013904223) >>> 0) / 4294967296;
  for (const L of small) {
    if (L.f & 4) continue;
    const n = L.x.length,
      p = L.c < 5.5 ? 0.5 : 0.3;
    for (const side of [1, -1]) {
      if (r() > (L.c < 5.5 ? 0.75 : 0.5)) continue;
      let next = 9 + r() * 12;
      for (let i = 1, d = 0; i < n; i++) {
        const dx = L.x[i] - L.x[i - 1],
          dy = L.y[i] - L.y[i - 1],
          l = Math.hypot(dx, dy);
        while (next < d + l) {
          const t = next - d;
          next += 5.6 + r() * 1.2 + (r() < 0.25 ? 14 * r() : 0);
          if (r() > p || t < 4 || l - t < 4) continue;
          const moto = r() < 0.22,
            f = sim.outfit(5, moto, true),
            x = ox + L.x[i - 1] + (dx / l) * t,
            y = oy + L.y[i - 1] + (dy / l) * t,
            o = kerb(x, y, -dy / l, dx / l, side, side * (L.w / 2 - (moto ? 0.2 : 0.55)), moto ? 0.7 : 1.15);
          if (o === null || cleared(x - (dy / l) * o, y + (dx / l) * o)) continue;
          // now and then a street kitchen on its side-car, drawn up along the kerb
          const stall = moto && r() < 0.12;
          out.push({
            ...f,
            ...(stall && { m: 'cart' }),
            tone: f.k === 'moto' ? 0 : f.tone,
            x: x - (dy / l) * o,
            z: -(y + (dx / l) * o),
            a: Math.atan2(dy, dx) + (side < 0 ? Math.PI : 0) + (moto && !stall ? side * 1.1 : (r() - 0.5) * 0.04),
          });
        }
        d += l;
      }
    }
  }
  parked.set(cell.key, out);
}

// ---- set-up and streaming ----
const small = new Map(); // decoded minor streets, by cell, folded into one array each: the city has some fifty thousand of them
const fold = (list) => {
  const a = new Float32Array(list.reduce((n, L) => n + 5 + L.x.length * 2, 0));
  let o = 0;
  for (const L of list) {
    a.set([L.x.length, L.w, L.c, L.f, L.cf], o);
    a.set(L.x, o + 5);
    a.set(L.y, o + 5 + L.x.length);
    o += 5 + L.x.length * 2;
  }
  return a;
};
const unfold = (a) => {
  const out = [];
  for (let o = 0; o < a.length;) {
    const [n, w, c, f, cf] = a.subarray(o, o + 5);
    o += 5;
    out.push({ x: Array.from(a.subarray(o, o + n)), y: Array.from(a.subarray(o + n, o + 2 * n)), w, c, f, cf });
    o += 2 * n;
  }
  return out;
};
let seen = null;
const density = () => sim.busy(hour) * (Q.near < 2000 ? 0.5 : 1);
export function init() {
  lights.init();
  flow.init(Q.near < 2000);
  fleet.init();
  river.init(inst, emit, flush);
  trainInit();
  hooks.cell.push((cell, D) => {
    if (cell.cars.length || D.g)
      later(() => {
        if (cells.get(cell.key) !== cell) return;
        small.set(cell.key, fold(net.minor(D)));
        flow.put(cell.key, flow.slots(cell));
      });
  });
  hooks.drop.push((c) => {
    small.delete(c.key);
    parked.delete(c.key);
    flow.drop(c.key);
    sim.exit(c.key);
  });
  hooks.hour.push(() => (seen = null));
  // the lamps of the district's signals keep time with the cars
  heroReady.then(() => hero && import('./hero/furniture.js').then((m) => m.setClock?.(() => sim.clock))).catch(() => {});
}
// the simulated circle: wide enough that a car leaving it is only a few pixels long
export let reach = 0;
let at = null;
function stream(eye, dens) {
  reach = eye.y > 1100 ? 0 : Math.min(650, 430 + eye.y * 0.5) * (Q.near < 2000 ? 0.7 : 1);
  if (!settled) return 0;
  let change = false;
  for (const [k, c] of cells) {
    if (!small.has(k)) continue;
    const dx = Math.max(0, Math.abs(c.mid.x - eye.x) - S / 2),
      dz = Math.max(0, Math.abs(c.mid.z - eye.z) - S / 2),
      d = Math.hypot(dx, dz),
      inn = net.edges.has(k);
    if (!inn && reach && d < reach + 100) {
      sim.enter(c, unfold(small.get(k)));
      change = true;
    } else if (inn && (!reach || d > reach + 420)) {
      sim.exit(k);
      change = true;
    }
  }
  // cars are parked along the kerbs, so those have to be there first
  if (!hero || hero.built !== false)
    for (const k of net.edges.keys()) if (!parked.has(k)) park(cells.get(k), unfold(small.get(k)));
  if (!change && at && Math.hypot(at.x - eye.x, at.z - eye.z, (at.y - eye.y) * 0.8) < 45) return 0;
  at = eye.clone();
  return sim.focus(eye.x, -eye.z, reach, dens);
}
// how far above the plan's level the asphalt lies: a few centimetres in the city, none in the measured district but for its humps
const tarmac = (x, y, h) => (h < 0.6 && hero?.built && hero.inArea(x, y) ? hero.swell(x, y) + 0.004 : 0.042);
const frustum = new THREE.Frustum(),
  pm = new THREE.Matrix4(),
  ball = new THREE.Sphere(new THREE.Vector3(), 8);
const fwd = new THREE.Vector3();
let lag = 0;
export function update(dt, eye) {
  const night = G.uNight.value,
    ss = (a, b, x) => ((x = Math.max(0, Math.min(1, (x - a) / (b - a)))), x * x * (3 - 2 * x));
  const L = (lights.uni.uLights.value = Math.max(ss(0.12, 0.6, night), 0.75 * weather.rain));
  lights.uni.uMist.value = 0.012 * night + 0.1 * weather.rain + 0.05 * weather.haze;
  renderer.getDrawingBufferSize(lights.RES.value);
  const dens = density(),
    fresh = stream(eye, dens) > sim.alive() * 0.15;
  if (fresh) {
    // settle the newcomers: a short run lets queues form and gaps even out
    for (let i = 0; i < 14; i++) sim.step(0.35);
  }
  if (seen === null || Math.abs(dens - seen) > 0.08) {
    if (!fresh) sim.regulate(dens, null, true);
    seen = dens;
  }
  // thirty steps a second will do; in between everyone rolls straight on
  lag += Math.min(dt, 1.2);
  while (lag >= 0.03) {
    const t = Math.min(lag, 0.12);
    sim.step(t);
    lag -= t;
  }
  const far2 = (reach * 0.8) ** 2,
    hidden = (w) => {
      const x = w.e.X[0] - eye.x,
        y = -w.e.Y[0] - eye.z,
        d = x * x + y * y;
      return d > far2 || (d > 8100 && x * fwd.x + y * fwd.z < 0);
    };
  if (reach) sim.regulate(dens, hidden, false, Math.min(dt, 1.2));

  camera.updateMatrixWorld();
  camera.getWorldDirection(fwd);
  frustum.setFromProjectionMatrix(pm.multiplyMatrices(camera.projectionMatrix, camera.matrixWorldInverse));
  fleet.begin();
  // two passes, so that the vehicles close enough for shadows and pools come first in the shared list
  const R2 = reach * reach,
    list = lights.list;
  let n = 0,
    close = 0;
  const bands = [
    [0, 200 ** 2],
    [200 ** 2, 480 ** 2],
    [480 ** 2, R2],
  ];
  const marks = [];
  for (const [b0, b1] of bands) {
    for (const v of sim.cars) {
      const go = v.v * lag,
        cx = (v.x + v.rx) / 2 + Math.cos(v.an) * go,
        cy = (v.y + v.ry) / 2 + Math.sin(v.an) * go,
        ex = cx - eye.x,
        ez = -cy - eye.z,
        d2 = ex * ex + ez * ez;
      if (d2 < b0 || d2 >= b1 || d2 > R2) continue;
      const k = (v.m ??= modelOf(v.k, v.vr, v.tone, v.sd)),
        id = lights.KIND[k];
      const h = (v.h + v.rh) / 2,
        y = h + tarmac(cx, cy, h);
      ball.center.set(cx, y, -cy);
      ball.radius = d2 < 3600 ? 30 : 9;
      if (!frustum.intersectsSphere(ball)) continue;
      const slope = (v.h - v.rh) / v.wb,
        dy = y - eye.y,
        moto = v.k === 'moto',
        fl = (v.br > 0.5 ? 1 : 0) + (v.ind === 1 ? 2 : v.ind === 2 ? 4 : 0) + (L > 0.02 + v.sd * 0.55 || moto ? 8 : 0) + v.sd;
      fleet.put(
        k,
        d2 + dy * dy,
        cx,
        y,
        -cy,
        v.an,
        v.col,
        v.vr + 8 * v.tone,
        Math.atan(slope),
        -v.roll,
        -(v.run / MODELS[k].trim[0][2]) % 6.2832,
        fl,
      );
      if (n < lights.MAX) {
        const i = n++ * 8;
        list[i] = cx;
        list[i + 1] = y;
        list[i + 2] = -cy;
        list[i + 3] = v.an;
        list[i + 4] = id;
        list[i + 5] = fl;
        list[i + 6] = slope;
        list[i + 7] = 1 + Math.floor(Math.max(0, Math.min(40, v.clear))) + Math.min(0.99, v.v / 30);
      }
    }
    if (b0 < 480 ** 2)
      for (const [, P] of parked)
        for (const v of P) {
          const ex = v.x - eye.x,
            ez = v.z - eye.z,
            d2 = ex * ex + ez * ez;
          if (d2 < b0 || d2 >= b1) continue;
          ball.center.set(v.x, 1, v.z);
          ball.radius = 9;
          if (!frustum.intersectsSphere(ball)) continue;
          const k = (v.m ??= modelOf(v.k, v.vr, v.tone, v.sd)),
            id = lights.KIND[k],
            fl = 16 + v.sd + (v.fl || 0); // sixteen: nobody inside
          const y = (v.y ??= tarmac(v.x, -v.z, 0));
          fleet.put(
            k,
            d2 + eye.y * eye.y,
            v.x,
            y,
            v.z,
            v.a,
            v.col,
            (v.k === 'moto' && !v.rider ? 5 : v.vr) + 8 * v.tone,
            0,
            v.k === 'moto' && !v.rider && v.m !== 'cart' ? 0.12 : 0,
            v.sd * 6,
            v.k === 'moto' && v.rider ? fl - 16 : fl,
          );
          if (n < lights.MAX) {
            const i = n++ * 8;
            list[i] = v.x;
            list[i + 1] = y;
            list[i + 2] = v.z;
            list[i + 3] = v.a;
            list[i + 4] = id;
            list[i + 5] = fl;
            list[i + 6] = 0;
            list[i + 7] = 41;
          }
        }
    marks.push(n);
  }
  close = marks[0];
  lights.draw(marks[1], close, n);
  fleet.end();
  flow.update(sim.clock, Math.min(1, dens), reach, eye);
  trains(dt, eye);
  river.update(dt, eye, L);
  count = n + river.count;
}

// ---- trains. The hero district may run its own: skipTrains((x, z) => true) leaves out the cars there ----
let skip = null;
export const skipTrains = (f) => (skip = f);
const rails = [],
  runs = [];
let carsT;
function trainInit() {
  const b = new Build();
  b.at(0, 0, 0);
  b.ink(0xe9ebec, M.metal).box(0, 1, 0, 21.4, 1.0, 3.1);
  b.ink(0x1a2228, M.metal).box(0, 2, 0, 21.3, 0.95, 3.06);
  b.ink(0xe9ebec, M.metal).box(0, 2.95, 0, 21.4, 0.65, 3.1, 0.97);
  b.ink(0x1c3f8f, M.metal).box(0, 1.25, 0, 21.44, 0.35, 3.14);
  b.ink(0xb3202a, M.metal).box(0, 1.62, 0, 21.44, 0.12, 3.14);
  b.ink(0x9a9fa3, M.metal).box(-4, 3.6, 0, 4, 0.35, 1.8).box(5, 3.6, 0, 4, 0.35, 1.8);
  b.ink(0x2a2c2e).box(0, 0.45, 0, 18, 0.6, 2.2);
  b.ink(0xcfe6ff, M.lamp);
  for (const s of [1, -1]) for (let i = 0; i < 8; i++) if (i % 2) b.box(-9.4 + i * 2.7, 2.08, s * 1.53, 1.7, 0.78, 0.04);
  carsT = inst(b.geo(), 160, mat(river.PLAIN_VS, COMMON + LM_FS, {}, { side: 2 }));
}
const railAt = (T, s) => {
  const D = T.D;
  let a = 0,
    b = D.length - 1;
  while (b - a > 1) {
    const m = (a + b) >> 1;
    D[m] <= s ? (a = m) : (b = m);
  }
  const t = Math.min(1, (s - D[a]) / Math.max(D[b] - D[a], 0.01));
  return [
    T.x[a] + (T.x[b] - T.x[a]) * t,
    T.y[a] + (T.y[b] - T.y[a]) * t,
    T.h[a] + (T.h[b] - T.h[a]) * t,
    Math.atan2(T.y[b] - T.y[a], T.x[b] - T.x[a]),
  ];
};
export function setRails(list) {
  // join track pieces end to end into long runs
  const used = new Set(),
    key = (x, y) => Math.round(x / 6) + ',' + Math.round(y / 6),
    st = {};
  list.forEach((L, i) => {
    const k = key(L.x[0], L.y[0]);
    (st[k] ??= []).push(i);
  });
  const near = (x, y) => {
    for (let a = -1; a < 2; a++)
      for (let b = -1; b < 2; b++) {
        const q = st[Math.round(x / 6) + a + ',' + (Math.round(y / 6) + b)];
        if (q) for (const i of q) if (!used.has(i)) return i;
      }
    return -1;
  };
  const heads = list.map((_, i) => i).sort((a, b) => list[b].x.length - list[a].x.length);
  for (const i of heads) {
    if (used.has(i)) continue;
    let X = [],
      Y = [],
      H = [],
      j = i;
    while (j >= 0) {
      used.add(j);
      const L = list[j];
      for (let q = X.length ? 1 : 0; q < L.x.length; q++) {
        X.push(L.x[q]);
        Y.push(L.y[q]);
        H.push(L.h ? L.h[q] : 0);
      }
      j = near(X[X.length - 1], Y[Y.length - 1]);
    }
    const D = new Float32Array(X.length);
    for (let q = 1; q < X.length; q++) D[q] = D[q - 1] + Math.hypot(X[q] - X[q - 1], Y[q] - Y[q - 1]);
    const T = { x: X, y: Y, h: H, D, len: D[D.length - 1] };
    if (T.len > 900 && H.reduce((a, b) => a + b, 0) / H.length > 6) rails.push(T);
  }
  for (const T of rails) {
    const n = Math.max(1, Math.round(T.len / 2600));
    for (let i = 0; i < n; i++) runs.push({ T, s: ((i + Math.random() * 0.6) / n) * T.len, v: 15, w: 0 });
  }
}
function trains(dt, eye) {
  carsT.n = 0;
  for (const t of runs) {
    if (t.w > 0) t.w -= dt;
    else {
      t.s += t.v * dt;
      if (t.s % 1100 < t.v * dt) t.w = 9;
    }
    if (t.s > t.T.len - 90) t.s = 0;
    for (let c = 0; c < 4; c++) {
      const p = railAt(t.T, t.s + c * 21.9);
      if (Math.abs(p[0] - eye.x) > 5000 || Math.abs(-p[1] - eye.z) > 5000) break;
      if (skip?.(p[0], -p[1])) continue;
      emit(carsT, p[0], p[2] + 0.15, -p[1], p[3], [1, 1, 1], 0, 0, 0, 0, 0);
    }
  }
  flush(carsT);
}
