// The Grand Palace and the temple in its north-east corner. Two versions of everything come out of the same functions: a light one
// that always stands, and a detailed one, made part by part when the eye comes near. They cross over point by point, so nothing pops.
import * as THREE from 'three';
import { add, mat, kill, shadowsDirty, Q } from '../../engine.js';
import { later } from '../../hooks.js';
import { plant } from '../../trees.js';
import { walkway, crowd } from '../../mod/people.js';
import { Make } from './make.js';
import { VS, FS, DFS } from './shade.js';
import * as T from './temple.js';
import * as H from './halls.js';
import * as O from './outer.js';
import { slab, gardenW, gardenE, paint, spread, uMap, LAMPS } from './ground.js';
import { addLamps } from '../../lights.js';
import { TREES, WALKS, GROUPS } from './plan.js';
export const at = [-4200, 620]; // centre of the site, plan metres
export const range = 0; // no hero kit here
export const replaces = ['Wat Phra Kaew', 'Grand Palace'];
export const landmarks = [];
// part, centre east and north, radius, distance from its edge at which the detailed version takes over, share of floodlight if not full
const PARTS = [
  [T.ordination, -4124, 708, 36, 180],
  [T.terrace, -4122, 759, 46, 150],
  [T.terraceThings, -4122, 762, 46, 75],
  [T.bell, -4159, 756, 20, 180],
  [T.mondop, -4138, 756, 16, 165],
  [T.pantheon, -4113, 760, 24, 165],
  [T.twins, -4091, 762, 24, 120],
  [T.porters, -4090, 762, 22, 50],
  [T.vihans, -4136, 798, 46, 100],
  [T.southside, -4122, 700, 56, 78],
  [T.towers, -4066, 745, 66, 130],
  [T.cloister, -4123, 745, 100, 72, 0.8],
  ...T.giants.map((f, i) => [f, ...T.GIANTS_AT[i], 5, 58, 0.9]),
  [H.chakri, -4267, 578, 50, 140],
  [H.dusit, -4350, 594, 26, 170],
  [H.pavilions, -4338, 560, 52, 85],
  [H.audience, -4186, 585, 58, 85],
  [H.court, -4264, 517, 42, 80, 0.7],
  [H.villa, -4060, 560, 90, 50, 0.5],
  [O.wallNE, -4170, 810, 140, 60],
  [O.wallE, -3998, 540, 170, 28, 0.9],
  [O.wallS, -4150, 260, 170, 45],
  [O.wallSW, -4400, 435, 125, 30],
  [O.wallNW, -4430, 670, 160, 30],
  [O.offices, -4355, 742, 85, 45, 0.2],
  [O.roadside, -4250, 685, 72, 45, 0.24],
  [O.rows, -4190, 470, 220, 25, 0.4],
  [gardenW, -4310, 690, 130, 25, 0.6],
  [gardenE, -4090, 660, 130, 25, 0.6],
  [slab, -4200, 600, 1e4, 1e5],
];
const V = PARTS.map((p) => new THREE.Vector2(0, p[5] ?? 1));
const st = PARTS.map(() => ({ near: null, busy: false, k: 0 }));
let U,
  small,
  still,
  ready = false;
const material = (near) => {
  const u = { ...U, uNear: { value: near } },
    o = { side: THREE.DoubleSide, defines: { PARTS: PARTS.length } };
  return [mat(VS, FS, u, o), mat(VS, DFS, u, { side: THREE.DoubleSide, defines: { PARTS: PARTS.length, DEPTH: 1 } })];
};
// buffers of a finished Make as a mesh; starts: first vertex of each part
function mesh(m, near, starts) {
  const n = m.nv,
    g = new THREE.BufferGeometry(),
    N = m.n.slice(0, n * 4);
  for (let i = 0; i < n; i++) {
    let p = starts.length - 1;
    while (starts[p][0] > i) p--;
    N[i * 4 + 3] = starts[p][1];
  }
  g.setIndex(new THREE.BufferAttribute(n < 65536 ? new Uint16Array(m.ix.subarray(0, m.ni)) : m.ix.slice(0, m.ni), 1));
  g.setAttribute('position', new THREE.BufferAttribute(m.p.slice(0, n * 3), 3));
  g.setAttribute('aN', new THREE.BufferAttribute(N, 4, true));
  g.setAttribute('aC', new THREE.BufferAttribute(m.col.slice(0, n * 4), 4, true));
  g.setAttribute('aU', new THREE.BufferAttribute(m.u.slice(0, n * 4), 4));
  g.setAttribute('aE', new THREE.BufferAttribute(m.e.slice(0, n * 4), 4));
  g.computeBoundingSphere();
  return add(g, ...material(near));
}
export const stat = { ms: 0, far: 0, near: {}, reach: 1 }; // reach: scale of the switching distances, half on phones
const timed = (f) => () => {
  const t = performance.now();
  f();
  stat.ms += performance.now() - t;
};
export async function init(ctx) {
  still = ctx.still;
  small = Q.near < 2000;
  stat.reach = small ? 0.5 : 1;
  U = { uPart: { value: V }, tMap: { value: null }, tNear: { value: null }, uMap: { value: new THREE.Vector4(...uMap) } };
  const m = new Make(false),
    starts = [];
  later(timed(() => (U.tMap.value = paint(small ? 1024 : 2048))));
  PARTS.forEach(([f], i) =>
    later(
      timed(() => {
        starts.push([m.nv, i, m.ni]);
        f(m);
      }),
    ),
  );
  const named = (f) => PARTS.findIndex((p) => p[0] === f);
  later(timed(() => (U.tNear.value = spread(m, starts, [slab, gardenW, gardenE].map(named), V.map((v) => v.y))))); // prettier-ignore
  later(
    timed(() => {
      mesh(m, 0, starts);
      stat.far = m.tris;
      ready = true;
      shadowsDirty();
    }),
  );
  later(() =>
    addLamps(
      'palace',
      LAMPS.map(([x, y]) => [x, 4, -y, 0.3]),
    ),
  );
  // visitors
  later(() => {
    for (const [w, n, ...Q] of WALKS) walkway('palace', Q, { width: w, perMetre: n });
    for (const [x, y, h, n, r, a] of GROUPS) crowd('palace', x, y, h, n, r, a);
  });
  later(() =>
    plant(
      'palace',
      TREES.map(([x, y, h, kind]) => [x, -y, h, kind]),
    ),
  );
}
export function update(dt, eye) {
  if (!ready) return;
  PARTS.forEach(([f, x, y, r, D], i) => {
    const s = st[i],
      R = D * stat.reach,
      d = Math.hypot(Math.hypot(x - eye.x, y + eye.z), eye.y) - r;
    if (f === slab) return;
    if (!s.near && !s.busy && d < R * 1.35) {
      s.busy = true;
      (still ? (f) => f() : later)(
        timed(() => {
          const m = new Make(true);
          f(m);
          s.near = mesh(m, 1, [[0, i]]);
          stat.near[f.name || i] = m.tris;
          s.busy = false;
          s.k = 0;
        }),
      );
    }
    if (s.near && d > R * 2.6) {
      kill(s.near);
      s.near = null;
      V[i].x = 0;
      shadowsDirty();
      return;
    }
    if (!s.near) return;
    // across a band of distance, and never faster than in half a second
    const want = Math.min(1, Math.max(0, (R * 1.12 - d) / (R * 0.24)));
    s.k += Math.min(Math.abs(want - s.k), still ? 1 : dt * 2) * Math.sign(want - s.k);
    const was = V[i].x > 0.5;
    V[i].x = s.k;
    s.near.a.visible = s.k > 0;
    s.near.b.visible = s.k > 0.5;
    if (was !== s.k > 0.5) shadowsDirty();
  });
}
