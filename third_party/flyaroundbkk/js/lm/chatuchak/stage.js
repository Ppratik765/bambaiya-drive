// What is drawn from where the eye is. show(): fixed meshes with the distance up to which they are seen; Copies: many copies of small models,
// of which only those within reach and in front of the eye go to the graphics card. Both dissolve grain by grain (skin.js) before they go.
import * as THREE from 'three';
import { add, shadowsDirty, Q } from '../../engine.js';
import { paint } from './skin.js';
const SOFT = 0.76, // copies start to dissolve at this share of their reach
  CONE = 0.47; // cosine: well outside the corners of the picture
const fixed = [], // { o: meshes, c: centre, r: radius, reach }
  pools = [], // { o, rows: all copies, buf: those within reach, reach, shade }
  bands = [], // [uniform, its value for the usual lens]
  last = new THREE.Vector3(1e9, 0, 0),
  ahead = new THREE.Vector3(),
  turn = new THREE.Vector3();
let lens = 0;
const band = (o, b) => {
  const p = paint({ ...o, band: b });
  bands.push([p[0].uniforms.uBand.value, b]);
  lens = 0;
  return p;
};
const flip = (o, on) => {
  if (o.a.visible === on) return false;
  o.a.visible = on;
  if (o.b) o.b.visible = on;
  return !!o.b;
};
// a mesh that is there for good; near it may make way for something finer: from, to
export function always(m, from = 0, to = 0) {
  return add(m.geo(), ...(to ? band({}, [0, 0, from, to]) : paint()));
}
export function show(m, from, reach, shade = true) {
  if (!m.i) return;
  const [a, b] = band({}, [from, reach, 0, 0]),
    o = add(m.geo(), a, shade ? b : null, -1),
    s = o.g.boundingSphere;
  fixed.push({ o, c: s.center, r: s.radius, reach });
  flip(o, false);
}
// rows: twelve numbers a copy: x y z turn, width height depth lean, r g b seed
export function copies(m, list, reach, { shade = false, from = 0, walk = false } = {}) {
  if (!list.length) return;
  const src = m.geo(),
    rows = new Float32Array(list),
    g = new THREE.InstancedBufferGeometry(),
    buf = new THREE.InstancedInterleavedBuffer(new Float32Array(rows.length), 12).setUsage(THREE.DynamicDrawUsage);
  g.setIndex(src.index);
  for (const k in src.attributes) g.setAttribute(k, src.attributes[k]);
  ['iA', 'iB', 'iC'].forEach((k, i) => g.setAttribute(k, new THREE.InterleavedBufferAttribute(buf, 4, i * 4)));
  g.boundingSphere = new THREE.Sphere(new THREE.Vector3(), 1e6);
  const [a, b] = band({ inst: true, walk }, [reach * SOFT, reach, from * SOFT, from]),
    o = add(g, a, shade ? b : null, -1);
  flip(o, false);
  pools.push({ o, rows, buf, from: from * SOFT, reach, shade, tris: src.index.count / 3 });
}
function pick({ rows, buf, o, shade, from }, eye, r, K) {
  let n = 0;
  const r0 = Math.max(0, from * K - 6) ** 2;
  for (let i = 0; i < rows.length; i += 12) {
    const x = rows[i] - eye.x,
      y = rows[i + 1] - eye.y,
      z = rows[i + 2] - eye.z,
      d = x * x + y * y + z * z;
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
  const K = Math.max(1, Math.min(4, 0.4142 / Math.tan((camera.fov * Math.PI) / 360))) * (Q.near < 2000 ? 0.5 : 1);
  camera.getWorldDirection(turn);
  const still = last.distanceToSquared(eye) < 9 && lens === K;
  if (still && turn.dot(ahead) > 0.994) return;
  if (!still) last.copy(eye);
  ahead.copy(turn);
  if (lens !== K) for (const [v, b] of bands) v.set(b[0] * K, b[1] * K, b[2] * K, b[3] * K);
  lens = K;
  let turned = false;
  for (const { o, c, r, reach } of fixed) if (flip(o, c.distanceTo(eye) - r < reach * K)) turned = true;
  for (const p of pools) if (flip(p.o, pick(p, eye, p.reach * K + 6, K))) turned = true;
  if (turned) shadowsDirty();
}
// for measuring: triangles and draw calls on show
export const load = () => {
  let t = 0,
    n = 0;
  for (const f of fixed) if (f.o.a.visible) ((t += f.o.g.index.count / 3), n++);
  for (const p of pools) if (p.o.a.visible) ((t += p.tris * p.o.g.instanceCount), n++);
  return { tris: t, calls: n, pools: pools.map((p) => [p.reach, p.o.a.visible ? p.o.g.instanceCount : 0, p.rows.length / 12]) };
};
