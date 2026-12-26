// Street lamps of the ordinary streets, one above each pool of light that the road shader paints. The trunk roads bring their own (static.js).
// Other parts can add lamps too:   addLamps('my plaza', [[x, y, z, strength], ...])   world metres; strength 1 is a tall trunk-road lamp.
import * as THREE from 'three';
import * as E from './engine.js';
import { hooks, later } from './hooks.js';
import { Props, model } from './props.js';
import { M } from './build.js';
const MAX = matchMedia('(pointer:coarse)').matches ? 30000 : 90000,
  sets = new Map(), // key -> { a: Float32Array of x, y, z, strength; x, z: middle, or null for a set spread over the city }
  live = new Set(); // cells that are loaded
let g,
  pos,
  str,
  stale = false,
  at = null;
export function addLamps(key, rows) {
  const a = rows.flat ? Float32Array.from(rows.flat()) : rows;
  let x0 = 1e9,
    x1 = -1e9,
    z0 = 1e9,
    z1 = -1e9;
  for (let i = 0; i < a.length; i += 4) {
    x0 = Math.min(x0, a[i]);
    x1 = Math.max(x1, a[i]);
    z0 = Math.min(z0, a[i + 2]);
    z1 = Math.max(z1, a[i + 2]);
  }
  const wide = x1 - x0 + z1 - z0 > 5000;
  sets.set(key, { a, x: wide ? null : (x0 + x1) / 2, z: (z0 + z1) / 2 });
  refresh();
}
export function updateLights(eye) {
  if (at && Math.hypot(at.x - eye.x, at.z - eye.z) < 500) return;
  at = { x: eye.x, z: eye.z };
  refresh();
}
export function dropLamps(key) {
  if (sets.delete(key)) refresh();
}
function refresh() {
  if (stale || !g) return;
  stale = true;
  later(() => {
    stale = false;
    // the loaded city has well over 100,000 lamps: nearest squares first, then every second and every fourth lamp further out
    const e = at || { x: 0, z: 0 },
      L = [...sets.values()].map((s) => [s.x === null ? 0 : Math.hypot(s.x - e.x, s.z - e.z), s.a]).sort((p, q) => p[0] - q[0]);
    let n = 0;
    for (const [d, a] of L)
      for (let i = 0, step = d < 3600 ? 4 : d < 7000 ? 8 : 16; i < a.length && n < MAX; i += step, n++) {
        pos.array[n * 3] = a[i];
        pos.array[n * 3 + 1] = a[i + 1];
        pos.array[n * 3 + 2] = a[i + 2];
        str.array[n * 3] = a[i + 3];
      }
    g.setDrawRange(0, n);
    for (const b of [pos, str]) {
      b.clearUpdateRanges();
      b.addUpdateRange(0, n * 3);
      b.needsUpdate = true;
    }
  });
}
// ---- lamps on park paths: a short post, and the light it throws on the grass ----
let post, pool;
const POOL_FS = `
varying vec3 vP;
varying vec2 vW;
flat varying vec2 vK;
void main() {
  float r = length(vW);
  if (r > 1. || uNight < .02) discard;
  vec4 n = ns(vP.xz * .13), m = ns(vP.xz * .031);
  float a = (1. / (1. + r * r * 11.) - 1. / 12.) * (.35 + .9 * n.g) * (.6 + .8 * m.r);  // leaves break it up
  vec3 c = mix(vec3(1., .74, .42), vec3(1., .95, .80), step(.62, vK.y));
  gl_FragColor = vec4(c * vec3(.95, 1., .62) * a * uNight * .62, 0.);
}`;
function paths(key, a) {
  if (!post) {
    post = new Props({
      geo: model((b) =>
        b
          .ink(0x20302a, M.metal)
          .rod([0, 0, 0], [0, 3.5, 0], 0.06, 0.04, 6)
          .box(0, 0, 0, 0.24, 0.4, 0.24)
          .ink(0xffe6bd, M.lamp)
          .rod([0, 3.5, 0], [0, 3.85, 0], 0.12, 0.17, 8)
          .ink(0x20302a, M.metal)
          .rod([0, 3.85, 0], [0, 3.97, 0], 0.24, 0.05, 8),
      ),
      range: 260,
      max: 220,
    });
    const g = new THREE.PlaneGeometry(2, 2).rotateX(-Math.PI / 2),
      p = g.attributes.position;
    g.setAttribute(
      'aW',
      new THREE.BufferAttribute(
        Float32Array.from({ length: 8 }, (_, i) => p.array[(i >> 1) * 3 + (i % 2) * 2]),
        2,
      ),
    );
    pool = new Props({
      geo: g,
      fs: POOL_FS,
      range: 1500,
      max: 700,
      shadow: false,
      order: -5,
      material: {
        transparent: true,
        depthWrite: false,
        polygonOffset: true,
        polygonOffsetFactor: -4,
        polygonOffsetUnits: -8,
        blending: THREE.CustomBlending,
        blendSrc: THREE.OneFactor,
        blendDst: THREE.OneFactor,
      },
    });
  }
  const A = [],
    B = [];
  for (let i = 0; i < a.length; i += 4) {
    const s = Math.abs(a[i] * 0.37 + a[i + 2] * 0.71) % 1;
    A.push(a[i], 0, a[i + 2], s * 6.28, 1, 1, 1, 0, 1, 1, 1, s);
    B.push(a[i], 0.07, a[i + 2], 0, 11, 1, 11, 0, 1, 1, 1, s);
  }
  post.set(key, Float32Array.from(A));
  pool.set(key, Float32Array.from(B));
  addLamps('paths ' + key, a);
}
export function initLights() {
  pos = new THREE.BufferAttribute(new Float32Array(MAX * 3), 3).setUsage(THREE.DynamicDrawUsage);
  str = new THREE.BufferAttribute(new Float32Array(MAX * 3), 3).setUsage(THREE.DynamicDrawUsage);
  g = E.lamps(pos.array, str.array, pos, str).geometry;
  g.boundingSphere = new THREE.Sphere(new THREE.Vector3(), 1e6);
  g.setDrawRange(0, 0);
  // worked out in worker.js
  hooks.cell.push((cell, D) => {
    live.add(cell.key);
    if (D.lamps) addLamps(cell.key, D.lamps);
    if (D.paths?.length) later(() => live.has(cell.key) && paths(cell.key, D.paths));
  });
  hooks.drop.push((cell) => {
    live.delete(cell.key);
    dropLamps(cell.key);
    if (!sets.has('paths ' + cell.key)) return;
    dropLamps('paths ' + cell.key);
    post.drop(cell.key);
    pool.drop(cell.key);
  });
}
