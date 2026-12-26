// Draws the vehicles: three models of each, by distance. Close ones are the full thing, those across the street a lighter copy of the same
// body with the same painted detail, far ones a few faces. How far each reaches follows the crowd, so that a jam costs no more than a budget.
import * as THREE from 'three';
import { mat, scene, Q } from '../engine.js';
import { later } from '../hooks.js';
import { MODELS } from './models.js';
import { vehVS, vehFS } from './shade.js';
import { sheet } from './ink.js';
import { moving, ashore } from './moving.js';
import * as lights from './lights.js';
export const inst = (geo, max, mats, order = 1) => {
  const g = new THREE.InstancedBufferGeometry(),
    b = new THREE.InstancedInterleavedBuffer(new Float32Array(max * 12), 12).setUsage(THREE.DynamicDrawUsage);
  for (const a in geo.attributes) g.setAttribute(a, geo.attributes[a]);
  if (geo.index) g.setIndex(geo.index);
  ['iA', 'iB', 'iC'].forEach((k, i) => g.setAttribute(k, new THREE.InterleavedBufferAttribute(b, 4, i * 4)));
  g.instanceCount = 0;
  const m = new THREE.Mesh(g, moving(mats));
  m.frustumCulled = false;
  m.matrixAutoUpdate = false;
  m.renderOrder = order;
  scene.add(m);
  return { g, b, m, max, n: 0, tris: (geo.index ? geo.index.count : geo.attributes.position.count) / 3 };
};
export const flush = (o) => {
  o.g.instanceCount = o.n;
  o.m.visible = o.n > 0;
  o.b.clearUpdateRanges();
  o.b.addUpdateRange(0, o.n * 12);
  o.b.needsUpdate = true;
};
export const emit = (o, x, y, z, a, col, variant, pitch, roll, spin, flags) => {
  if (o.n >= o.max) return false;
  const i = o.n++ * 12,
    A = o.b.array;
  A[i] = x;
  A[i + 1] = y;
  A[i + 2] = z;
  A[i + 3] = a;
  A[i + 4] = col[0];
  A[i + 5] = col[1];
  A[i + 6] = col[2];
  A[i + 7] = variant;
  A[i + 8] = pitch;
  A[i + 9] = roll;
  A[i + 10] = spin;
  A[i + 11] = flags;
  return true;
};
export const kinds = {};
const LOD = ['far', 'mid', 'near'],
  few = () => Q.near < 2000;
let ms = 0; // spent on building the models
export const cost = () => ms;
function kind(k) {
  const T = MODELS[k],
    o = {},
    u = { uT: { value: Array.from({ length: 16 }, (_, i) => new THREE.Vector4(...(T.trim[i] || [0, 0, 0, 0]))) }, uLights: lights.uni.uLights, tInk: { value: sheet() } }, // prettier-ignore
    half = few() ? 0.5 : 1;
  if (T.styles) u.uB = { value: T.styles.map((q) => new THREE.Vector4(...q)) };
  LOD.forEach((l, i) =>
    later(() => {
      const t = performance.now();
      // models of the same outline may share the lighter copies
      const own = T.share?.[l];
      if (own) o[l] = kinds[own]?.[l] || o[l];
      else {
        const m = mat(vehVS(T.shader), vehFS(T.shader), { ...u, uLod: { value: i } }, { side: 2 });
        o[l] = inst(T.make(i).geo(), Math.ceil(T.max[2 - i] * half), m);
        ashore(o[l].m).name = `${k} ${l}`;
      }
      if (i === 2) {
        o.id = lights.KIND[k];
        o.big = T.big;
        kinds[k] = o;
      }
      ms += performance.now() - t;
    }),
  );
}
export function init() {
  for (const k in MODELS) kind(k);
}
// ---- one frame ----
const REACH = 100,
  held = [], // vehicles near enough for one of the better models
  bin = new Float32Array(REACH),
  bin1 = new Float32Array(REACH),
  bin2 = new Float32Array(REACH);
let nh = 0,
  base = 0,
  rNear = 25,
  rMid = 90;
export const reach = { near: 25, mid: 90 };
export function begin() {
  for (const k in kinds) for (const l of LOD) kinds[k][l].n = 0;
  nh = base = 0;
  bin.fill(0);
  bin1.fill(0);
  bin2.fill(0);
}
// k: model, d2: distance squared; the rest as emit()
export function put(k, d2, x, y, z, a, col, variant, pitch, roll, spin, flags) {
  const K = kinds[k];
  if (!K) return false;
  if (d2 >= REACH * REACH) {
    base += K.far.tris;
    return emit(K.far, x, y, z, a, col, variant, pitch, roll, spin, flags);
  }
  const h = (held[nh] ??= {}),
    d = Math.sqrt(d2) / (K.big || 1),
    i = Math.min(REACH - 1, Math.floor(d));
  nh++;
  h.K = K;
  h.d = d;
  h.a = [x, y, z, a, col, variant, pitch, roll, spin, flags];
  bin[i] += K.far.tris;
  bin1[i] += K.mid.tris;
  bin2[i] += K.near.tris;
  return true;
}
export function end() {
  // the widest reach that keeps within the budget: first the middle models give way, then the near ones
  const small = few(),
    budget = small ? 160e3 : 480e3,
    n0 = small ? 14 : 25,
    m0 = small ? 50 : 90,
    total = (rn, rm) => {
      let t = base;
      for (let i = 0; i < REACH; i++) t += i < rn ? bin2[i] : i < rm ? bin1[i] : bin[i];
      return t;
    };
  let n = n0,
    m = m0;
  while (m > m0 * 0.55 && total(n, m) > budget) m -= 3;
  while (n > 4 && total(n, m) > budget) n -= 1;
  while (m > 12 && total(n, m) > budget) m -= 3;
  // in and out by small steps, a cut excepted
  const ease = (a, b) => (Math.abs(a - b) > 20 ? b : a + (b - a) * 0.12);
  rNear = ease(rNear, n);
  rMid = ease(rMid, m);
  reach.near = rNear;
  reach.mid = rMid;
  for (let i = 0; i < nh; i++) {
    const h = held[i],
      K = h.K;
    (h.d < rNear && emit(K.near, ...h.a)) || (h.d < rMid && emit(K.mid, ...h.a)) || emit(K.far, ...h.a);
  }
  const done = new Set();
  for (const k in kinds)
    for (const l of LOD)
      if (!done.has(kinds[k][l])) {
        done.add(kinds[k][l]);
        flush(kinds[k][l]);
      }
}
