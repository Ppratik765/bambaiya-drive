// Turns finished sites (Site in halls.js) into meshes and decides what is drawn from where the eye is.
//   far: one mesh for all the sites, always drawn. lod: stand-ins for the fine parts, drawn beyond FADE.
//   near, one per site, and the many copies of small models, one mesh a kind: drawn close by. Everything cross-fades grain by grain (mat.js).
import * as THREE from 'three';
import { add, shadowsDirty, Q } from '../../engine.js';
import { paint } from './mat.js';
import { MODELS, make } from './models.js';
const FADE = [330, 460],
  SOFT = 0.76; // copies start to dissolve at this share of their reach
const shown = [], // { o: meshes, c: centre, r: radius, from, reach }
  pools = [], // { o, rows: all copies, buf: those within reach, reach }
  bands = [], // [uniform, its value for the usual lens]
  last = new THREE.Vector3(1e9, 0, 0),
  ahead = new THREE.Vector3(),
  turn = new THREE.Vector3();
let lastK = 0;
const band = (inst, b) => {
  const p = paint({ inst, band: b });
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
export function showFar(far, lod) {
  add(far.geo(), ...paint());
  hold(add(lod.geo(), ...band(false, [0, 0, ...FADE])), 1e9, FADE[0]);
  shadowsDirty();
}
export function showNear(S) {
  if (S.near.i) hold(add(S.near.geo(), ...band(false, [...FADE, 0, 0]), -1), FADE[1]);
}
// rows: twelve numbers a copy, see Site.put. A kind with a plainer twin (low) is drawn finely up to `near` metres and plainly from there on
export function* showCopies(all) {
  for (const kind in all) {
    const [draw, { reach, shade, near, low }] = MODELS[kind],
      rows = new Float32Array(all[kind]);
    for (const [d, from, to] of low
      ? [
          [draw, 0, near],
          [low, near, reach],
        ]
      : [[draw, 0, reach]]) {
      const src = make(d),
        g = new THREE.InstancedBufferGeometry(),
        buf = new THREE.InstancedInterleavedBuffer(new Float32Array(rows.length), 12).setUsage(THREE.DynamicDrawUsage);
      g.setIndex(src.index);
      for (const k in src.attributes) g.setAttribute(k, src.attributes[k]);
      ['iA', 'iB', 'iC'].forEach((k, i) => g.setAttribute(k, new THREE.InterleavedBufferAttribute(buf, 4, i * 4)));
      g.boundingSphere = new THREE.Sphere(new THREE.Vector3(), 1e6);
      const [m, s] = band(true, [to * SOFT, to, from * SOFT, from]),
        o = add(g, m, shade ? s : null, -1);
      show(o, false);
      pools.push({ o, rows, buf, from: from * SOFT, reach: to, shade });
    }
    yield;
  }
}
// keeps only the copies within reach of the eye, and of those without a shadow only the ones in front of it
const CONE = 0.47; // cosine: well outside the corners of the picture
function pick({ rows, buf, o, shade, from }, eye, r, K) {
  let n = 0;
  const r0 = Math.max(0, from * K - 6) ** 2;
  for (let i = 0; i < rows.length; i += 12) {
    const x = rows[i] - eye.x,
      y = rows[i + 1] - eye.y,
      z = rows[i + 2] - eye.z;
    const d = x * x + y * y + z * z;
    if (d > r * r || d < r0) continue;
    if (!shade && d > 900 && x * ahead.x + y * ahead.y + z * ahead.z < CONE * Math.sqrt(d)) continue;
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
  const K = Math.max(1, Math.min(6, 0.4142 / Math.tan((camera.fov * Math.PI) / 360))) * (Q.near < 2000 ? 0.55 : 1);
  camera.getWorldDirection(turn);
  const still = last.distanceToSquared(eye) < 9 && lastK === K;
  if (still && turn.dot(ahead) > 0.994) return;
  if (!still) last.copy(eye);
  ahead.copy(turn);
  if (lastK !== K) for (const [v, b] of bands) v.set(b[0] * K, b[1] * K, b[2] * K, b[3] * K);
  lastK = K;
  let turned = false;
  for (const { o, c, r, reach, from } of shown) {
    const d = c.distanceTo(eye);
    if (show(o, d - r < reach * K && d + r > from * K)) turned = true;
  }
  for (const p of pools) if (show(p.o, pick(p, eye, p.reach * K + 6, K))) turned = true;
  if (turned) shadowsDirty();
}
