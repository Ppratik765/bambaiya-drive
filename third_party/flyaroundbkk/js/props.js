// Instanced props: thousands of copies of one small model, refilled from the cells around the camera.
//
//   const tank = new Props({ geo: model((b) => b.ink(0x99aabb, M.metal).loft([[1, 0], [1, 2]])), range: 900, max: 6000 });
//   hooks.cell.push((cell, D) => later(() => tank.set(cell.key, rows)));   hooks.drop.push((c) => tank.drop(c.key));
//
// rows: Float32Array, 12 numbers per copy: x, y, z, yaw,  sx, sy, sz, kind,  r, g, b, seed   (world metres; z = -north)
// Parts of the model inked pure white (1,1,1) take the row's r,g,b. kind and seed reach the shader as vK.x and vK.y.
// The default shading is the landmark material set (M in build.js). Pass fs for your own; it may use every varying below and lit().
import * as THREE from 'three';
import { G, mat, scene, shadowScene, S, GX, GY } from './engine.js';
import { COMMON } from './glsl.js';
import { LM_FS } from './lmshade.js';
import { Build } from './build.js';
import { ahead, stale, version } from './sector.js';
export const PROP_VS = `
attribute vec3 aC;
attribute float aM;
attribute vec2 aW;
attribute vec4 iA, iB, iC;
uniform float uRange;
uniform vec3 uEye;
varying vec3 vP, vN, vC;
varying vec2 vW;
flat varying float vM;
flat varying vec2 vK;
void main() {
  float q = cos(iA.w), r = sin(iA.w);
  float g = 1. - smoothstep(uRange * .85, uRange, length(iA.xyz - uEye));  // shrink away at the edge instead of popping
  vec3 p = position * iB.xyz * g, n = normal / max(abs(iB.xyz), vec3(1e-4));
  vP = vec3(p.x * q + p.z * r, p.y, -p.x * r + p.z * q) + iA.xyz;
  vN = normalize(vec3(n.x * q + n.z * r, n.y, -n.x * r + n.z * q));
  vC = min(aC.r, min(aC.g, aC.b)) > .999 ? iC.rgb : aC;
  vM = aM;
  vW = aW;
  vK = vec2(iB.w, iC.w);
  gl_Position = projectionMatrix * viewMatrix * vec4(vP, 1.);
}
`;
export const model = (f) => {
  const b = new Build();
  b.at(0, 0, 0);
  f(b);
  return b.geo();
};
const all = new Set();
export class Props {
  constructor({
    geo,
    range = 600,
    max = 4000,
    shadow = true, // or a simpler model that throws the same shadow
    fs = LM_FS,
    vs = PROP_VS,
    uniforms = {},
    side = 2,
    order = 0,
    material = {},
  }) {
    this.range = range;
    this.max = max;
    this.cells = new Map();
    this.at = null;
    const g = (this.g = new THREE.InstancedBufferGeometry());
    if (geo.index) g.index = geo.index;
    for (const k in geo.attributes) g.setAttribute(k, geo.attributes[k]);
    this.buf = new THREE.InstancedInterleavedBuffer(new Float32Array(max * 12), 12).setUsage(THREE.DynamicDrawUsage);
    ['iA', 'iB', 'iC'].forEach((k, i) => g.setAttribute(k, new THREE.InterleavedBufferAttribute(this.buf, 4, i * 4)));
    g.instanceCount = 0;
    g.boundingSphere = new THREE.Sphere(new THREE.Vector3(), range + 60);
    const u = { uRange: { value: range }, ...uniforms };
    this.u = u;
    this.mesh = new THREE.Mesh(g, mat(vs, COMMON + fs, u, { side, ...material }));
    this.mesh.matrixAutoUpdate = false;
    this.mesh.renderOrder = order;
    scene.add(this.mesh);
    if (shadow) {
      let sg = g;
      if (shadow.attributes) {
        sg = this.sg = new THREE.InstancedBufferGeometry();
        if (shadow.index) sg.index = shadow.index;
        for (const k in shadow.attributes) sg.setAttribute(k, shadow.attributes[k]);
      } else {
        sg = this.sg = new THREE.InstancedBufferGeometry();
        if (g.index) sg.index = g.index;
        for (const k in geo.attributes) sg.setAttribute(k, geo.attributes[k]);
      }
      // shadows need what stands behind the eye too
      this.all = new THREE.InstancedInterleavedBuffer(new Float32Array(max * 12), 12).setUsage(THREE.DynamicDrawUsage);
      ['iA', 'iB', 'iC'].forEach((k, i) => sg.setAttribute(k, new THREE.InterleavedBufferAttribute(this.all, 4, i * 4)));
      sg.instanceCount = 0;
      sg.boundingSphere = g.boundingSphere;
      this.shade = new THREE.Mesh(sg, mat(vs, 'void main(){gl_FragColor=vec4(1.);}', u, { side }));
      this.shade.matrixAutoUpdate = false;
      this.shade.grain = 0; // see shadows.js
      shadowScene.add(this.shade);
      sg.computeBoundingBox();
      this.size = sg.boundingBox.getSize(new THREE.Vector3());
    }
    this.number = all.size;
    all.add(this);
  }
  set(key, rows) {
    this.cells.set(key, rows);
    if (this.shade)
      for (let i = 0; i < rows.length; i += 120)
        this.shade.grain = Math.max(
          this.shade.grain,
          Math.min(Math.max(this.size.x * rows[i + 4], this.size.z * rows[i + 6]), 2 * this.size.y * rows[i + 5]),
        );
    this.at = null;
  }
  drop(key) {
    if (this.cells.delete(key)) this.at = null;
  }
  // called every frame by mods.js; refills only after the eye has moved a tenth of the range or has turned
  update(eye) {
    const still = this.at && this.at.distanceTo(eye) < this.range * 0.1;
    if (still && !stale(this.ver, this.number)) return;
    this.ver = version();
    if (!still) this.at = (this.at || new THREE.Vector3()).copy(eye);
    const R = this.range * 1.1,
      o = this.buf.array,
      q = still ? null : this.all?.array;
    let n = 0,
      m = 0;
    const near = [];
    for (const [k, a] of this.cells) {
      const [cx, cy] = k.split('_').map(Number),
        d = Math.max(Math.abs(GX + (cx + 0.5) * S - eye.x), Math.abs(GY + (cy + 0.5) * S + eye.z));
      if (d < R + S / 2 + 40 && eye.y < R + 400) near.push([d, a]);
    }
    near.sort((a, b) => a[0] - b[0]); // if there is not room for all, the far ones go without
    for (const [, a] of near) {
      for (let i = 0; i < a.length && n < this.max && m < this.max; i += 12) {
        const x = a[i] - eye.x,
          y = a[i + 1] - eye.y,
          z = a[i + 2] - eye.z;
        if (x * x + y * y + z * z > R * R) continue;
        if (q) {
          for (let j = 0; j < 12; j++) q[m * 12 + j] = a[i + j];
          m++;
        }
        if (!ahead(x, z)) continue;
        for (let j = 0; j < 12; j++) o[n * 12 + j] = a[i + j];
        n++;
      }
    }
    this.g.instanceCount = n;
    this.g.boundingSphere.center.copy(eye);
    this.mesh.visible = n > 0;
    this.send(this.buf, n);
    if (!q) return;
    this.sg.instanceCount = m;
    this.shade.visible = m > 0;
    this.send(this.all, m);
  }
  send(b, n) {
    b.clearUpdateRanges();
    b.addUpdateRange(0, n * 12);
    b.needsUpdate = true;
  }
}
export const updateProps = (eye) => {
  for (const p of all) p.update(eye);
};
// The ordinary buildings of a cell, decoded from D: centre x,z, length L (along ang), width W, height H, base, kind, seed (as in shade/box.js), detail rank.
// World direction of the length axis is (cos ang, -sin ang) in (x, z); of the width axis (sin ang, cos ang).
// kind: 0 shophouse, 1 house, 2 small block, 3 condominium, 4 glass office, 5 warehouse, 6 mall or big block, 7 temple hall, 8 canopy, 9 bridge building, 10 rooftop plant
export function* boxes(cell, D) {
  if (!D.a) return;
  const x0 = GX + cell.cx * S,
    z0 = -(GY + cell.cy * S);
  for (let i = 0; i < D.a.length; i += 4) {
    const aB = D.b[i],
      kind = D.b[i + 3] % 16;
    yield {
      i: i / 4,
      x: x0 + (D.a[i] / 65535) * S,
      z: z0 - (D.a[i + 1] / 65535) * S,
      L: D.a[i + 2] / 50,
      W: D.a[i + 3] / 50,
      ang: (aB / 65535) * 3.14159265,
      H: D.b[i + 1] / 20,
      color: D.b[i + 2],
      kind,
      style: (D.b[i + 3] >> 4) & 7, // condominiums and offices, see massing.js
      base: Math.floor(D.b[i + 3] / 256) * 0.25,
      seed:
        kind === 3 || kind === 4 || kind === 10
          ? ((D.b[i + 2] * 37 + aB * 101) % 1021) / 1021
          : (D.a[i] * 0.01371 + D.a[i + 1] * 0.02713 + aB * 0.0077) % 1,
    };
  }
}
// The streets, elevated decks and rail of a cell: { x[], y[], h[]|null, w, c, f }, x and y in metres from the cell's centre, y pointing north.
// roadPoint gives world x,z of point i. c is the class (see shade/road.js), f & 4 means elevated.
export const roads = (D) => D.cars || [];
export const roadPoint = (cell, r, i) => [GX + (cell.cx + 0.5) * S + r.x[i], -(GY + (cell.cy + 0.5) * S + r.y[i])];
