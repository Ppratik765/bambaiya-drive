// The forest: grows the tree models in a worker, takes their pictures, and decides which trees stand as full models.
//
// Every cell brings its own trees (see worker.js). Other parts can add more:
//   import { plant, uproot, slotOf } from './trees.js';
//   plant('my avenue', [[x, z, height, 'angsana', yaw?], ...]);   world metres, z = -north; kinds are listed in species.js; height 0.5 to 36 m
//   uproot('my avenue');
//   plant(key, rows, { ground: (x, z) => height, far: metres })   trees on a hill; seen from further away than others
import * as THREE from 'three';
import { SPECIES, slotOf, byBins } from './species.js';
import { NEAR_VS, NEAR_FS, NEAR_SH, SHOT_VS, SHOT_FS, SHRINK_FS, TREE_VS, TREE_FS, TREE_SH } from './shade/tree.js';
import { COMMON } from './shade/common.js';
import { later } from './hooks.js';
export { slotOf, SPECIES };
const { Vector2: V2, Vector3: V3, Vector4: V4 } = THREE;
const v = (x) => ({ value: x }),
  N = SPECIES.length,
  cols = (k) => v(SPECIES.map((s) => new V3(...(s[k] || [0, 0, 0]))));
export const U = {
  uLa: cols('a'),
  uLb: cols('b'),
  uFa: cols('f'),
  uFb: cols('g'),
  uBk: cols('w'),
  uBloom: v(SPECIES.map((s) => s.bloom)),
  uSize: v(SPECIES.map((s) => new V3(s.wide * s.H, s.H, 0))),
  uNear: v(new V4(0.01, 0.02, 0, 0)),
  uTreePx: v(new V2(1080, 192)),
  uFoot: v(0.001),
  tLeaf: v(null),
  tShotA: v(null),
  tShotB: v(null),
};
let E,
  todo = N, // models still to be grown and photographed
  shots;
export const growing = () => todo > 0;
const slots = [], // per kind: { near, mid } instanced meshes
  stands = new Map(); // per cell or planted group: { x, z, S, t, bins }

export function initTrees(engine, small) {
  E = engine;
  const tw = small ? 128 : 256,
    th = small ? 96 : 192;
  U.uTreePx.value.y = th;
  const o = {
    generateMipmaps: false,
    minFilter: THREE.LinearMipmapLinearFilter,
    magFilter: THREE.LinearFilter,
    depthBuffer: false,
  };
  shots = {
    tw,
    th,
    a: new THREE.WebGLRenderTarget(tw * 16, th * 16, o),
    b: new THREE.WebGLRenderTarget(tw * 8, th * 8, o),
    done: 0,
  };
  U.tShotA.value = shots.a.texture;
  U.tShotB.value = shots.b.texture;
  const w = new Worker(new URL('./grow.js', import.meta.url), { type: 'module', name: 'grow' }),
    ready = Promise.all([
      E.loadTex(new URL('../data/trees2.webp', import.meta.url).href).then((t) => (U.tLeaf.value = t)),
      studio(),
    ]);
  w.onmessage = async (e) => {
    const g = e.data;
    if (g.err) {
      console.error('tree', SPECIES[g.slot].id, g.err);
      todo--;
      return;
    }
    await ready;
    later(() => {
      settle(g);
      shoot(g.slot);
      if (--todo) return;
      finish();
      w.terminate();
    });
  };
  w.onerror = (e) => {
    console.error('grow', e.message);
    todo = 0;
  };
  w.postMessage(0);
}

// ---- one kind of tree has been grown ----
const CAP = 250; // more than the most models shown at once (n1 in updateTrees), all of one kind if need be
function settle(g) {
  const size = U.uSize.value[g.slot].set(g.r, g.y, 0);
  slots[g.slot] = {};
  for (const [name, lod] of [
    ['near', 0],
    ['mid', 1],
  ]) {
    const m = g[name],
      G = new THREE.InstancedBufferGeometry();
    G.setIndex(new THREE.BufferAttribute(m.i, 1));
    G.setAttribute('position', new THREE.BufferAttribute(m.p, 3));
    G.setAttribute('aN', new THREE.BufferAttribute(m.n, 4, true));
    G.setAttribute('aU', new THREE.BufferAttribute(m.u, 2, true));
    G.setAttribute('aL', new THREE.BufferAttribute(m.l, 4, true));
    G.setAttribute('aK', new THREE.BufferAttribute(m.k, 4, true));
    const b = new THREE.InstancedInterleavedBuffer(new Float32Array((lod ? CAP : 48) * 8), 8).setUsage(THREE.DynamicDrawUsage);
    G.setAttribute('iA', new THREE.InterleavedBufferAttribute(b, 4, 0));
    G.setAttribute('iB', new THREE.InterleavedBufferAttribute(b, 4, 4));
    G.instanceCount = 0;
    G.boundingSphere = new THREE.Sphere(new V3(), 1e5);
    const u = { ...U, uSlot: v(g.slot), uLod: v(lod) },
      mesh = new THREE.Mesh(G, E.mat(NEAR_VS, COMMON + NEAR_FS, u, { side: 2 }));
    mesh.matrixAutoUpdate = false;
    mesh.visible = false;
    E.scene.add(mesh);
    let shade = null;
    if (!lod) {
      shade = new THREE.Mesh(G, E.mat(NEAR_VS, NEAR_SH, u, { side: 2 }));
      shade.matrixAutoUpdate = false;
      shade.visible = false;
      shade.grain = 8;
      E.shadowScene.add(shade);
    }
    slots[g.slot][name] = { G, b, mesh, shade, n: 0, cap: lod ? CAP : 48 };
  }
  return size;
}

// ---- pictures: eight sides at two heights, drawn at twice the size and shrunk ----
let big, shotM, shrinkM, cam, scn;
// The two programs are asked for first of all, and the pictures wait until the driver has them: behind the queue of the city's big
// programs that takes ten seconds on Windows, and a graphics card kept waiting that long is reset
async function studio() {
  const r = E.renderer,
    { tw, th } = shots;
  big = new THREE.WebGLRenderTarget(tw * 16, th * 4, {
    count: 2,
    minFilter: THREE.NearestFilter,
    magFilter: THREE.NearestFilter,
    generateMipmaps: false,
  });
  shotM = new THREE.RawShaderMaterial({
    glslVersion: THREE.GLSL3,
    vertexShader: SHOT_VS,
    fragmentShader: SHOT_FS,
    side: 2,
    uniforms: { tLeaf: U.tLeaf, uX: v(new V3()), uY: v(new V3()), uZ: v(new V3()), uBox: v(new V4()) },
  });
  shrinkM = new THREE.RawShaderMaterial({
    glslVersion: THREE.GLSL3,
    vertexShader: 'in vec3 position;void main(){gl_Position=vec4(position.xy,0.,1.);}',
    fragmentShader: SHRINK_FS,
    depthTest: false,
    depthWrite: false,
    uniforms: { tA: v(null), tB: v(null), uAt: v(new V4()), uK: v(2), uWhich: v(0) },
  });
  cam = new THREE.Camera();
  scn = new THREE.Scene();
  const any = new THREE.BufferGeometry().setAttribute('position', new THREE.BufferAttribute(new Float32Array(9), 3));
  r.setRenderTarget(big);
  for (const m of [shotM, shrinkM]) r.compile(new THREE.Mesh(any, m), cam);
  r.setRenderTarget(null);
  while ([shotM, shrinkM].some((m) => r.properties.get(m).currentProgram?.isReady() === false))
    await new Promise((r) => setTimeout(r, 60));
}
function shoot(slot) {
  const r = E.renderer,
    { tw, th } = shots;
  const g = new THREE.BufferGeometry(),
    src = slots[slot].near.G;
  g.setIndex(src.index);
  for (const k of ['position', 'aN', 'aU', 'aL', 'aK']) g.setAttribute(k, src.attributes[k]);
  const m = new THREE.Mesh(g, shotM),
    { x: R, y: Y } = U.uSize.value[slot],
    u = shotM.uniforms,
    auto = r.autoClear;
  m.frustumCulled = false;
  scn.clear();
  scn.add(m);
  r.autoClear = false;
  big.scissorTest = false;
  big.viewport.set(0, 0, big.width, big.height);
  r.setRenderTarget(big);
  r.setClearColor(0, 0);
  r.clear();
  for (let row = 0; row < 2; row++)
    for (let c = 0; c < 8; c++) {
      const el = row ? 0.733 : 0.105,
        a = (c / 8) * Math.PI * 2,
        z = u.uZ.value.set(Math.sin(a) * Math.cos(el), Math.sin(el), Math.cos(a) * Math.cos(el));
      u.uX.value.set(z.z, 0, -z.x).normalize();
      u.uY.value.crossVectors(z, u.uX.value);
      u.uBox.value.set(R * 1.04, (Y * 0.5 * Math.cos(el) + R * Math.sin(el)) * 1.04, Y * 0.5, (R + Y) * 1.5);
      shotM.uniformsNeedUpdate = true;
      big.viewport.set(c * tw * 2, row * th * 2, tw * 2, th * 2);
      r.setRenderTarget(big);
      r.render(scn, cam);
    }
  // shrink into this kind's place on the two sheets
  const q = shrinkM.uniforms;
  scn.clear();
  const tri = new THREE.Mesh(
    new THREE.BufferGeometry().setAttribute(
      'position',
      new THREE.BufferAttribute(new Float32Array([-1, -1, 0, 3, -1, 0, -1, 3, 0]), 3),
    ),
    shrinkM,
  );
  tri.frustumCulled = false;
  scn.add(tri);
  q.tA.value = big.textures[0];
  q.tB.value = big.textures[1];
  const last = ++shots.done >= N || todo === 1;
  for (const [t, k, which] of [
    [shots.a, 1, 0],
    [shots.b, 2, 1],
  ]) {
    const x = ((slot % 2) * 8 * tw) / k,
      y = ((slot >> 1) * 2 * th) / k;
    q.uAt.value.set(x, y, 0, 0);
    q.uK.value = 2 * k;
    q.uWhich.value = which;
    shrinkM.uniformsNeedUpdate = true;
    t.viewport.set(x, y, (8 * tw) / k, (2 * th) / k);
    t.scissor.copy(t.viewport);
    t.scissorTest = true;
    t.texture.generateMipmaps = last;
    r.setRenderTarget(t);
    r.clear();
    r.render(scn, cam);
  }
  tri.geometry.dispose();
  r.setRenderTarget(null);
  r.autoClear = auto;
}
function finish() {
  big.dispose();
  big = null;
  scn.clear();
  E.shadowsDirty();
  at = null;
}

// ---- pictures out in the city ----
const quad = {
  p: new THREE.BufferAttribute(new Float32Array([-1, -1, 0, 1, -1, 0, 1, 1, 0, -1, 1, 0]), 3),
  i: new THREE.BufferAttribute(new Uint16Array([0, 1, 2, 0, 2, 3]), 1),
};
// t: four numbers a tree: place in the square (0 to 65535, x east and y north), height * 7 + 256 * kind + 4096 * lamplight, seed * 8 + width
const TREE_F = COMMON + TREE_FS;
// show: the same trees, the most visible first, so that a far square can be drawn from the first part of its list
export function stand(key, x, z, S, t, bins, show, uFar, ground) {
  const g = new THREE.InstancedBufferGeometry();
  g.index = quad.i;
  g.setAttribute('position', quad.p);
  const n = t.length / 4;
  const sorted = new THREE.InstancedBufferAttribute(show, 4, false);
  sorted.onUploadCallback = () => (sorted.array = null); // read by nothing but the card
  g.setAttribute('aT', sorted);
  g.instanceCount = n;
  // heights of the ground under the trees of a list
  const rise = (a) => new Float32Array(n).map((_, i) => ground(x + (a[i * 4] / 65535) * S, z - (a[i * 4 + 1] / 65535) * S)),
    Y = ground && rise(t);
  if (Y) g.setAttribute('aY', new THREE.InstancedBufferAttribute(rise(show), 1));
  g.boundingSphere = new THREE.Sphere(new V3(x + S / 2, 10, z - S / 2), S * 0.72 + 40);
  const u = { ...U, uCell: v(new V3(x, z, S)), uFar, uCount: v(n) };
  stands.set(key, { x, z, S, t, bins, g, n, Y, top: Y ? Math.max(...Y) : 0 });
  at = null;
  const o = E.add(g, E.mat(TREE_VS, TREE_F, u, { side: 2 }), E.mat(TREE_VS, TREE_SH, u, { side: 2 }));
  o.b.grain = 8;
  return o;
}
// how many of a square's trees to draw when its nearest corner is d metres away; the shader fades them out one by one
export function thin(key, d) {
  const s = stands.get(key),
    F = E.TFAR.value;
  if (s) s.g.instanceCount = Math.ceil(s.n * Math.min(1, Math.pow(F / Math.max(d, 1), 2.2)));
  return d < F * 2.6;
}
export function fell(key) {
  if (stands.delete(key)) at = null;
}
const planted = new Map();
export function plant(key, rows, { ground, far } = {}) {
  uproot(key);
  if (!rows.length) return;
  let x0 = 1e9,
    x1 = -1e9,
    z0 = 1e9,
    z1 = -1e9;
  for (const [x, z] of rows) {
    x0 = Math.min(x0, x);
    x1 = Math.max(x1, x);
    z0 = Math.min(z0, z);
    z1 = Math.max(z1, z);
  }
  const S = Math.max(64, x1 - x0, z1 - z0) + 1,
    a = new Uint16Array(rows.length * 4);
  // lamp: how brightly street lamps light the tree, 0 to 15; wide: 0 to 7 for a crown of .6 to 1.3 times its usual width
  rows.forEach(([x, z, h, kind, yaw, lamp = 11, wide = 4], i) => {
    // the seed doubles as the turn of the tree: ten full turns over its range
    const s = yaw === undefined ? Math.random() : ((((yaw / 6.2831853) % 1) + 1 + Math.floor(Math.random() * 10)) % 10) / 10,
      top = Math.max(1, Math.min(255, Math.round(h * 7)));
    a[i * 4] = ((x - x0) / S) * 65535;
    a[i * 4 + 1] = ((z1 - z) / S) * 65535;
    a[i * 4 + 2] = top + 256 * (typeof kind === 'number' ? kind : (slotOf[kind] ?? 5)) + 4096 * lamp;
    a[i * 4 + 3] = Math.min(8191, Math.floor(s * 8192)) * 8 + wide;
  });
  const { t, bins, show } = byBins(a),
    o = stand(key, x0, z1, S, t, bins, show, far ? v(far) : E.TFAR, ground);
  planted.set(key, o);
  E.shadowsDirty();
}
export function uproot(key) {
  const o = planted.get(key);
  if (!o) return;
  E.kill(o);
  planted.delete(key);
  fell(key);
}

// ---- which trees stand as models: the nearest, as many as the machine can take ----
let at = null,
  models = true, // Q.treeModels = false shows pictures only
  look = new V3(),
  r1 = 0;
const D = new V3(),
  cand = [];
export function updateTrees(eye, cam, Q) {
  U.uTreePx.value.x = E.renderer.getContext().drawingBufferHeight || 1080;
  U.uFoot.value = (2 * Math.tan((cam.fov * Math.PI) / 360)) / U.uTreePx.value.x;
  if (todo) return;
  cam.getWorldDirection(D);
  if (models !== (Q.treeModels !== false)) at = null;
  models = Q.treeModels !== false;
  if (at && at.distanceTo(eye) < 2.5 && look.dot(D) > 0.992) return ease();
  at = (at || new V3()).copy(eye);
  look.copy(D);
  const phone = Q.near < 2000,
    px = U.uTreePx.value.x / (2 * Math.tan((cam.fov * Math.PI) / 360)), // pixels to a metre, one metre away
    R = Math.max(26, Math.min(400, px * (phone ? 0.05 : 0.115))), // past this the pictures are as sharp as the screen
    n1 = phone ? 60 : 240,
    n0 = phone ? 6 : 20,
    half = Math.atan(Math.tan((cam.fov * Math.PI) / 360) * Math.hypot(1, cam.aspect)) + 0.2;
  let m = 0;
  if (models)
    for (const s of stands.values()) {
      if (eye.y > R + s.top) continue;
      const b = s.S / 16,
        ex = eye.x - s.x,
        ey = s.z - eye.z;
      if (ex < -R || ey < -R || ex > s.S + R || ey > s.S + R) continue;
      const i0 = Math.max(0, Math.floor((ex - R) / b)),
        i1 = Math.min(15, Math.floor((ex + R) / b)),
        j0 = Math.max(0, Math.floor((ey - R) / b)),
        j1 = Math.min(15, Math.floor((ey + R) / b));
      for (let j = j0; j <= j1; j++)
        for (let k = s.bins[j * 16 + i0]; k < s.bins[j * 16 + i1 + 1]; k++) {
          const t = s.t,
            q = k * 4,
            h = (t[q + 2] & 255) / 7,
            x = s.x + (t[q] / 65535) * s.S,
            z = s.z - (t[q + 1] / 65535) * s.S,
            y = s.Y ? s.Y[k] : 0,
            dx = x - eye.x,
            dy = y + h * 0.5 - eye.y,
            dz = z - eye.z,
            d = Math.hypot(dx, dy, dz);
          if (d > R || !h) continue;
          // well outside the picture, only close trees matter: they still cast shadows into it
          if (d > 26 && Math.acos((dx * D.x + dy * D.y + dz * D.z) / d) > half + Math.asin(Math.min(1, h / d))) continue;
          const c = (cand[m++] ??= {});
          c.d = d;
          c.x = x;
          c.y = y;
          c.z = z;
          c.h = h;
          c.k = t[q + 2];
          c.s = t[q + 3];
        }
    }
  const L = cand.slice(0, m).sort((a, b) => a.d - b.d),
    far0 = Math.min(L.length > n0 ? L[n0].d : 1e3, R * 0.3),
    far1 = models ? Math.min(L.length > n1 ? L[n1].d : R, R) : 0.01;
  U.uNear.value.z = far0;
  U.uNear.value.w = far1;
  if (!r1 || far1 < r1) r1 = far1;
  for (const s of slots) if (s) s.near.n = s.mid.n = 0;
  for (const c of L) {
    if (c.d > far1) break;
    const sl = (c.k >> 8) & 15,
      S = slots[sl];
    if (!S) continue;
    const seed = (c.s >> 3) / 8192;
    for (const [b, on] of [
      [S.near, c.d <= far0 * 1.02],
      [S.mid, c.d >= far0 * 0.8],
    ])
      if (on && b.n < b.cap)
        b.b.array.set([c.x, c.z, c.h, seed * 62.8318, seed, (c.k >> 12) / 15, 0.6 + 0.1 * (c.s & 7), c.y], b.n++ * 8);
  }
  for (const s of slots)
    if (s)
      for (const b of [s.near, s.mid]) {
        b.G.instanceCount = b.n;
        b.mesh.visible = b.n > 0;
        if (b.shade) b.shade.visible = b.n > 0;
        b.b.clearUpdateRanges();
        b.b.addUpdateRange(0, b.n * 8);
        b.b.needsUpdate = true;
      }
  ease();
}
function ease() {
  const n = U.uNear.value;
  r1 += (n.w - r1) * 0.2;
  n.x = Math.max(0.01, n.z);
  n.y = Math.max(0.02, r1);
}
// the river's mirror makes do with pictures
let kept = null;
export function mirrorTrees(on) {
  const n = U.uNear.value;
  if (on) {
    kept = [n.x, n.y, slots.flatMap((s) => (s ? [s.near.mesh, s.mid.mesh].filter((m) => m.visible) : []))];
    n.x = 0.01;
    n.y = 0.02;
    kept[2].forEach((m) => (m.visible = false));
  } else if (kept) {
    [n.x, n.y] = kept;
    kept[2].forEach((m) => (m.visible = true));
    kept = null;
  }
}
