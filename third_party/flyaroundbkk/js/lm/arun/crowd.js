// Many copies of one figure in one draw. Copies come and go with distance: near the end of their reach they shrink
// back into the wall or the ground, and where a finer and a coarser version meet the two are dithered into each other.
import * as THREE from 'three';
import { add, mat, shadowsDirty } from '../../engine.js';
import { Clay } from './clay.js';
import { SKIN_VS, SKIN_FS } from './skin.js';
import { world, TURN } from './site.js';
const DEPTH = 'void main(){gl_FragColor=vec4(1.);}';
const v = (value) => ({ value });
export class Crowd {
  // rows: [{ x, y, z, a, s: size (or sx, sy, sz), c: sRGB colour, foot: height above the floodlights, nx, nz: only seen from this side }]
  // o: reach, from: shrink from this share of the reach, max: copies drawn at once, sink: into the wall, band: see skin.js, still: always all, cast shadows,
  // sway: how far they shift their weight, per metre of height, when(eye): false hides them
  constructor(f, rows, o, fig) {
    const b = new Clay(600);
    f(b);
    this.tris = b.tris();
    this.o = o;
    this.n = rows.length;
    this.max = o.still ? rows.length : Math.min(rows.length, o.max);
    const g = b.geo(),
      G = new THREE.InstancedBufferGeometry();
    for (const k in g.attributes) G.setAttribute(k, g.attributes[k]);
    G.setIndex(g.index);
    const D = (this.data = new Float32Array(rows.length * 12)),
      box = new THREE.Box3(),
      p = new THREE.Vector3();
    this.side = new Float32Array(rows.length * 2);
    this.lip = rows.map((r) => r.lip);
    rows.forEach((r, i) => {
      const [X, Z] = world(r.x, r.z),
        s = r.s ?? 1,
        c = r.c ?? 0xffffff,
        co = Math.cos(TURN),
        si = Math.sin(TURN);
      D.set([X, r.y, Z, r.a + TURN, r.sx ?? s, r.sy ?? s, r.sz ?? s, (i * 0.618) % 1, ((c >> 16) & 255) / 255, ((c >> 8) & 255) / 255, (c & 255) / 255, r.foot ?? -1000], i * 12); // prettier-ignore
      this.side.set(r.nx === undefined ? [0, 0] : [r.nx * co + r.nz * si, -r.nx * si + r.nz * co], i * 2);
      box.expandByPoint(p.set(X, r.y + 1.5, Z));
    });
    this.at = ['iA', 'iB', 'iC'].map((n) => {
      const a = new THREE.InstancedBufferAttribute(new Float32Array(this.max * 4), 4);
      a.setUsage(THREE.DynamicDrawUsage);
      G.setAttribute(n, a);
      return a;
    });
    G.instanceCount = 0;
    G.boundingSphere = box.getBoundingSphere(new THREE.Sphere());
    G.boundingSphere.radius += 5;
    this.box = box;
    const U = { uBand: v(o.band ?? new THREE.Vector4(0, 0, 0, 0)), uFig: fig, uReach: v(new THREE.Vector4(o.reach, o.from ?? 0.8, o.sink ? 1 : 0, o.sway ?? 0)) }, // prettier-ignore
      d = { INST: 1 };
    this.m = add(G, mat(SKIN_VS, SKIN_FS, U, { side: 2, defines: d }), mat(SKIN_VS, DEPTH, U, { side: 2, defines: d }));
    this.g = G;
    this.show(false);
    this.last = new THREE.Vector3(1e9, 0, 0);
  }
  show(on) {
    if (this.on === on) return;
    this.on = on;
    this.m.a.visible = on;
    const s = on && !!this.o.still;
    if (this.m.b.visible !== s) ((this.m.b.visible = s), shadowsDirty());
  }
  write(i, k) {
    const D = this.data;
    for (let j = 0; j < 3; j++) this.at[j].array.set(D.subarray(i * 12 + j * 4, i * 12 + j * 4 + 4), k * 4);
  }
  update(eye) {
    const o = this.o,
      far = this.box.distanceToPoint(eye);
    if (far > o.reach || o.when?.(eye) === false) return this.show(false);
    if (o.still) {
      if (!this.g.instanceCount) {
        for (let i = 0; i < this.n; i++) this.write(i, i);
        this.done(this.n);
      }
      return this.show(true);
    }
    if (this.last.distanceTo(eye) > 1.2) {
      this.last.copy(eye);
      const D = this.data,
        L = [];
      for (let i = 0; i < this.n; i++) {
        const x = eye.x - D[i * 12],
          y = eye.y - D[i * 12 + 1],
          z = eye.z - D[i * 12 + 2],
          d = Math.hypot(x, y, z);
        if (d > o.reach || (o.band && d < o.band.x - 3)) continue;
        // figures on the far side are behind the masonry
        const out = x * this.side[i * 2] + z * this.side[i * 2 + 1],
          lip = this.lip[i];
        if (out < -0.08 * Math.hypot(x, z) - 0.3) continue;
        // and so are those above, behind the edge of their terrace
        if (lip) {
          const top = D[i * 12 + 1] + 1.6;
          if (out < lip[0] ? eye.y < lip[1] - 1.2 : top + ((eye.y - top) * lip[0]) / out < lip[1]) continue;
        }
        L.push([d, i]);
      }
      if (L.length > this.max) L.sort((a, b) => a[0] - b[0]);
      const n = Math.min(L.length, this.max);
      for (let k = 0; k < n; k++) this.write(L[k][1], k);
      this.done(n);
    }
    this.show(this.g.instanceCount > 0);
  }
  done(n) {
    this.g.instanceCount = n;
    for (const a of this.at) {
      a.clearUpdateRanges();
      a.addUpdateRange(0, n * 4);
      a.needsUpdate = true;
    }
  }
}
