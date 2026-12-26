// The city's fifteen hundred ordinary temples and stupas: one model of each kind, drawn wherever one stands. Lighter copies serve the
// distance, and only what is in the picture, or in the shadow map being made, is drawn.
import * as THREE from 'three';
import { CITY } from './city.js';
import { mat, scene, shadowScene, shadowsDirty, camera } from './engine.js';
import { COMMON } from './glsl.js';
import { LM_VS, LM_FS } from './lmshade.js';
import { temple, chedi, Build } from './build.js';
import { coarse } from './coarse.js';
import { precinct } from './extras/ground.js';
const FAR = 9000,
  STEPS = [0, 0.8, 1.6, 3.6], // detail left out, in metres
  sets = [];
// the model with nothing smaller than size metres
export function blunt(geo, size) {
  const K = Object.keys(geo.attributes), // position and normal come first, see Build
    A = K.map((k) => geo.attributes[k]),
    q =
      size &&
      coarse(
        A.map((a) => [a.array, a.itemSize]),
        geo.index?.array,
        size,
        K.indexOf('aM'),
        [10], // lamps
      );
  if (!q) return geo;
  const g = new THREE.BufferGeometry();
  K.forEach((k, i) => g.setAttribute(k, new THREE.BufferAttribute(q.parts[i][0], A[i].itemSize, A[i].normalized)));
  g.setIndex(new THREE.BufferAttribute(q.index, 1));
  return g;
}
function copies(geo, m, to, max) {
  const g = new THREE.InstancedBufferGeometry(),
    b = new THREE.InstancedInterleavedBuffer(new Float32Array(max * 8), 8).setUsage(THREE.DynamicDrawUsage);
  g.index = geo.index;
  for (const k in geo.attributes) g.setAttribute(k, geo.attributes[k]);
  g.setAttribute('iA', new THREE.InterleavedBufferAttribute(b, 4, 0));
  g.setAttribute('iB', new THREE.InterleavedBufferAttribute(b, 4, 4));
  g.instanceCount = 0;
  const o = new THREE.Mesh(g, m);
  o.name = 'temples';
  o.frustumCulled = false;
  o.matrixAutoUpdate = false;
  o.visible = false;
  to.add(o);
  return { o, b, n: 0 };
}
const put = (c, L, i) => {
  c.b.array.set(L.subarray(i * 8, i * 8 + 8), c.n++ * 8);
};
function send(c) {
  c.o.geometry.instanceCount = c.n;
  c.o.visible = c.n > 0;
  c.b.clearUpdateRanges();
  c.b.addUpdateRange(0, c.n * 8);
  c.b.needsUpdate = true;
}
function kind(list, ref, f) {
  list = list.filter((t) => !precinct(t[0], t[1])); // the famous ones are modelled by hand
  const L = new Float32Array(list.length * 8),
    b = new Build();
  list.forEach((t, i) => L.set([t[0], t[1], t[2], t[3], t[4] / 100, t[5], t[6] / 100, 0], i * 8));
  f(b);
  const full = b.geo(),
    G = STEPS.map((s) => blunt(full, s)),
    u = { uRef: { value: new THREE.Vector4(...ref, 0) } },
    o = { side: 2, defines: { INST: 1 } },
    m = mat(LM_VS, COMMON + LM_FS, u, o),
    dm = mat(LM_VS, 'void main(){gl_FragColor=vec4(1.);}', u, o),
    max = list.length, // all of them at one level: seen from high above the old town, most are
    s = { L, n: list.length, seen: G.map((g) => copies(g, m, scene, max)) };
  // a set of its own for each shadow map: they are made at different times
  for (let i = 0; i < 3; i++) {
    const c = copies(full, dm, shadowScene, max),
      at = c.o.geometry;
    c.o.visible = true; // asked each time through cast()
    c.o.cast = (tx, map, M) => {
      if (map !== i) return false;
      const g = G[Math.max(0, STEPS.findLastIndex((q) => q <= tx * 0.8))]; // prettier-ignore
      at.index = g.index;
      for (const k in g.attributes) at.setAttribute(k, g.attributes[k]);
      c.n = 0;
      const e = M.cam.matrixWorldInverse.elements,
        r = M.r + 40;
      for (let j = 0; j < s.n; j++) {
        const x = L[j * 8],
          z = -L[j * 8 + 1];
        if (Math.abs(e[0] * x + e[8] * z + e[12]) < r && Math.abs(e[1] * x + e[9] * z + e[13]) < r) put(c, L, j);
      }
      send(c);
      c.o.visible = true;
      return c.n || false;
    };
  }
  sets.push(s);
}
export function temples({ t = [], c = [] }) {
  if (!CITY.temples) return;
  kind(t, [30, 18, 14], (b) => temple(b, 30, 14, 18, { segs: 3 }));
  kind(
    c.filter((t) => t[6] % 2 < 1),
    [16, 34, 16],
    (b) => chedi(b, 7, 34, { c: 0xd9a02f }),
  );
  kind(
    c.filter((t) => t[6] % 2 >= 1),
    [16, 34, 16],
    (b) => chedi(b, 7, 34, { c: 0xe6e0d2, m: 3 }),
  );
  shadowsDirty();
}
// is this spot between the left and right edges of the picture? Above and below may still show in the water's mirror
export function within(x, z, slack) {
  const M = camera.matrixWorldInverse.elements,
    deep = -(M[2] * x + M[10] * z + M[14]);
  return Math.abs(M[0] * x + M[8] * z + M[12]) < (Math.max(deep, 0) * 1.1) / camera.projectionMatrix.elements[0] + slack;
}
// once a frame, with the camera in place
export function showTemples(eye, high) {
  const px = (Math.tan((camera.fov * Math.PI) / 360) * 2 * 1.15) / Math.min(high, 1200);
  for (const s of sets) {
    for (const c of s.seen) c.n = 0;
    for (let i = 0; i < s.n; i++) {
      const x = s.L[i * 8],
        z = -s.L[i * 8 + 1],
        d = Math.hypot(x - eye.x, eye.y, z - eye.z);
      if (d > FAR || !within(x, z, 60)) continue;
      let k = STEPS.length - 1;
      while (k && STEPS[k] > d * px) k--;
      put(s.seen[k], s.L, i);
    }
    for (const c of s.seen) send(c);
  }
}
