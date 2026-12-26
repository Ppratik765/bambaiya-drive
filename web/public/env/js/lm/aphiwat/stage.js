// Turns the kits of this site into meshes and decides what is drawn from where the eye is.
//   far: one mesh, always drawn. lod: stand-ins for fine parts, drawn beyond FADE. near: fine parts, drawn up to it.
//   pools: many copies of a small model, those in reach kept in one buffer. Everything cross-fades grain by grain (mat.js).
import * as THREE from 'three';
import { add, shadowsDirty, Q } from '../../engine.js';
import { paint, model, uRakes } from './mat.js';
export const FADE = [380, 520];
export const WAGONS = 1500; // metres to which single wagons are drawn
const SOFT = 0.78; // copies start to dissolve at this share of their reach
const shown = [],
  pools = [],
  bands = [],
  last = new THREE.Vector3(1e9, 0, 0),
  ahead = new THREE.Vector3(),
  turn = new THREE.Vector3();
let lastK = 0;
const band = (inst, b, runs) => {
  const p = paint({ inst, band: b, runs });
  bands.push([p[0].uniforms.uBand.value, b]);
  lastK = 0;
  return p;
};
const show = (o, on) => {
  if (o.a.visible === on) return false;
  o.a.visible = on;
  if (o.b) o.b.visible = on;
  return !!o.b;
};
function hold(o, reach, from = 0) {
  const s = o.g.boundingSphere;
  shown.push({ o, c: s.center, r: s.radius, reach, from });
  show(o, false);
}
export function showFar(b) {
  add(b.geo(), ...paint(), 0, 'aphiwat far');
  shadowsDirty();
}
export const showLod = (b) => hold(add(b.geo(), ...band(false, [0, 0, ...FADE]), 0, 'aphiwat lod'), 1e9, FADE[0]);
// Long things are cut into pieces of `size` metres, which share their corners, so that only those in reach are drawn
function pieces(g, size) {
  const I = g.index.array,
    P = g.attributes.position.array,
    by = new Map();
  for (let i = 0; i < I.length; i += 3) {
    const k = I[i] * 3,
      key = Math.round(P[k] / size) + '_' + Math.round(P[k + 2] / size);
    by.has(key) || by.set(key, []);
    by.get(key).push(I[i], I[i + 1], I[i + 2]);
  }
  return [...by.values()].map((J) => {
    const q = new THREE.BufferGeometry(),
      box = new THREE.Box3(),
      p = new THREE.Vector3();
    for (const k in g.attributes) q.setAttribute(k, g.attributes[k]);
    q.setIndex(new THREE.BufferAttribute(Uint32Array.from(J), 1));
    for (const i of J) box.expandByPoint(p.fromArray(P, i * 3));
    q.boundingSphere = box.getBoundingSphere(new THREE.Sphere());
    return q;
  });
}
export const showNear = (b, { reach = FADE, shade = true, size = 0, name = 'near' } = {}) => {
  if (!b.i) return;
  const [m, s] = band(false, [...reach, 0, 0]),
    g = b.geo();
  for (const q of size ? pieces(g, size) : [g]) hold(add(q, m, shade ? s : null, -1, 'aphiwat ' + name), reach[1]);
};
function instanced(draw, max, usage) {
  const src = model(draw),
    g = new THREE.InstancedBufferGeometry(),
    buf = new THREE.InstancedInterleavedBuffer(new Float32Array(max * 12), 12).setUsage(usage);
  g.setIndex(src.index);
  for (const k in src.attributes) g.setAttribute(k, src.attributes[k]);
  ['iA', 'iB', 'iC'].forEach((k, i) => g.setAttribute(k, new THREE.InterleavedBufferAttribute(buf, 4, i * 4)));
  g.boundingSphere = new THREE.Sphere(new THREE.Vector3(), 1e6);
  return [g, buf];
}
// rows: twelve numbers a copy: x, y, z, turn, size x y z, kind, colour, seed. steps: [[model, from, to], ...] in metres from the eye
export function copies(rows, steps, { shade = true, name = '' } = {}) {
  rows = Float32Array.from(rows);
  if (!rows.length) return;
  steps.forEach(([draw, from, to, casts = shade]) => {
    const [g, buf] = instanced(draw, rows.length / 12, THREE.DynamicDrawUsage),
      [m, s] = band(true, [to * SOFT, to, from * SOFT, from]),
      o = add(g, m, casts ? s : null, -1, name);
    show(o, false);
    pools.push({ o, rows, buf, from: from * SOFT, reach: to, shade: casts });
  });
}
// Copies that move by themselves. Returns { set(i, x, y, z, yaw, ...), flush(n) }: i counts the copies drawn this frame
export function runners(draw, max, name) {
  const [g, buf] = instanced(draw, max, THREE.DynamicDrawUsage),
    [m, s] = paint({ inst: true, runs: true }),
    o = add(g, m, s, -1, name),
    A = buf.array;
  show(o, false);
  let n = 0;
  return {
    put(...row) {
      if (n < max) A.set(row, n++ * 12);
    },
    flush() {
      g.instanceCount = n;
      show(o, n > 0);
      buf.clearUpdateRanges();
      buf.addUpdateRange(0, n * 12);
      buf.needsUpdate = true;
      n = 0;
    },
  };
}
const CONE = 0.47; // cosine: well outside the corners of the picture
function pick({ rows, buf, o, shade, from }, eye, r, K) {
  let n = 0;
  const r0 = Math.max(0, from * K - 6) ** 2;
  for (let i = 0; i < rows.length; i += 12) {
    const x = rows[i] - eye.x,
      y = rows[i + 1] - eye.y,
      z = rows[i + 2] - eye.z,
      d = x * x + y * y + z * z;
    if (d > r * r || d < r0) continue;
    if (!shade && d > 1600 && x * ahead.x + y * ahead.y + z * ahead.z < CONE * Math.sqrt(d)) continue;
    for (let k = 0; k < 12; k++) buf.array[n + k] = rows[i + k];
    n += 12;
  }
  o.g.instanceCount = n / 12;
  buf.clearUpdateRanges();
  buf.addUpdateRange(0, n);
  buf.needsUpdate = true;
  return n > 0;
}
export function watch(eye, camera) {
  // a longer lens brings the fine parts in from further away; small machines let go of them sooner
  const K = Math.max(1, Math.min(6, 0.4142 / Math.tan((camera.fov * Math.PI) / 360))) * (Q.near < 2000 ? 0.5 : 1);
  camera.getWorldDirection(turn);
  const still = last.distanceToSquared(eye) < 16 && lastK === K;
  if (still && turn.dot(ahead) > 0.99) return K;
  if (!still) last.copy(eye);
  ahead.copy(turn);
  if (lastK !== K) {
    for (const [v, b] of bands) v.set(b[0] * K, b[1] * K, b[2] * K, b[3] * K);
    uRakes.value.set(WAGONS * SOFT * K, WAGONS * K);
  }
  lastK = K;
  let turned = false;
  for (const { o, c, r, reach, from } of shown) {
    const d = c.distanceTo(eye);
    if (show(o, d - r < reach * K && d + r > from * K)) turned = true;
  }
  for (const p of pools) if (show(p.o, pick(p, eye, p.reach * K + 6, K))) turned = true;
  if (turned) shadowsDirty();
  return K;
}
