// Instanced parts for the whole district. A Pool is one small model drawn thousands of times; a Site is a wall, a roof or a corner that owns
// copies of several models. Sites make their rows the first time the eye comes near, and only those in reach and facing the eye are drawn.
import * as THREE from 'three';
import { mat, scene, shadowScene, shadowsDirty } from '../engine.js';
import { COMMON } from '../glsl.js';
import { SOLID_VS, SOLID_FS } from './solid.js';
import { v } from './util.js';
import { ahead, stale, version } from '../sector.js';
export const lights = { uLP: v([]), uLC: v([]) };
const DEPTH = 'void main(){gl_FragColor=vec4(1.);}';
export class Pool {
  // grow: 'out' for parts that sit on a wall (their z is away from it), 'up' for things that stand on something
  // far: a simpler model for copies more than `near` metres away; shade: the plain shape that casts its shadow, 'box' or 'drum',
  // from `lift` of its height up and `slim` of its width
  constructor(
    name,
    geo,
    { range = 300, max = 8000, shade = null, lift = 0, slim = 0.94, grow = 'up', far = null, near = 130 } = {},
  ) {
    Object.assign(this, { name, range, max, near, shape: shade, lift, slim, n: 0 });
    const g = (this.g = new THREE.InstancedBufferGeometry());
    if (geo.index) g.setIndex(geo.index);
    for (const k in geo.attributes) g.setAttribute(k, geo.attributes[k]);
    this.tris = (geo.index ? geo.index.count : geo.attributes.position.count) / 3;
    geo.computeBoundingBox();
    this.box = geo.boundingBox;
    this.alloc(256);
    g.boundingSphere = new THREE.Sphere(new THREE.Vector3(), range + 40);
    this.uR = v(new THREE.Vector2(range, grow === 'out' ? 1 : 0));
    const u = { uRange: this.uR, ...lights };
    if (name[0] !== '*') {
      this.mesh = new THREE.Mesh(g, mat(SOLID_VS, COMMON + SOLID_FS, u, { side: 2, defines: { INST: 1 } }));
      this.mesh.renderOrder = -1; // not worth drawing again for the river's mirror
      scene.add(this.mesh);
    } else {
      this.mesh = new THREE.Mesh(g, mat(SOLID_VS, DEPTH, u, { side: 2, defines: { INST: 1 } }));
      this.mesh.grain = 4; // small things: only for the finer shadow maps
      shadowScene.add(this.mesh);
    }
    this.mesh.name = name;
    this.mesh.matrixAutoUpdate = false;
    this.mesh.visible = false;
    if (far) this.far = new Pool(name + ' (far)', far, { range, max, grow });
  }
  alloc(n) {
    this.cap = n;
    const old = this.arr;
    this.arr = new Float32Array(n * 12);
    if (old) this.arr.set(old);
    this.buf = new THREE.InstancedInterleavedBuffer(this.arr, 12).setUsage(THREE.DynamicDrawUsage);
    ['iA', 'iB', 'iC'].forEach((k, i) => this.g.setAttribute(k, new THREE.InterleavedBufferAttribute(this.buf, 4, i * 4)));
    delete this.g._maxInstanceCount; // three.js remembers the first length and would draw no more than that
  }
  room(n) {
    if (this.n + n > this.cap && this.cap < this.max) this.alloc(Math.min(this.max, Math.max(this.cap * 2, this.n + n)));
    return this.n + n <= this.cap;
  }
  flush(eye) {
    this.g.instanceCount = this.n;
    this.g.boundingSphere.center.copy(eye);
    this.buf.clearUpdateRanges();
    this.buf.addUpdateRange(0, this.n * 12);
    this.buf.needsUpdate = true;
    this.mesh.visible = this.n > 0;
  }
}
const proxy = {
  box: new THREE.BoxGeometry(1, 1, 1).translate(0, 0.5, 0),
  drum: new THREE.CylinderGeometry(0.5, 0.5, 1, 9, 1).translate(0, 0.5, 0),
};
const SHADE = 420; // reach of the small shadows
export class Field {
  constructor(scale = 1) {
    this.scale = scale; // phones: half the reach
    this.pools = new Map();
    this.sites = [];
    this.at = null;
    this.reach = 0;
    for (const k in proxy) {
      const g = proxy[k],
        n = g.attributes.position.count;
      g.setAttribute('aC', new THREE.BufferAttribute(new Float32Array(n * 3), 3));
      g.setAttribute('aM', new THREE.BufferAttribute(new Float32Array(n), 1));
      g.setAttribute('aW', new THREE.BufferAttribute(new Float32Array(n * 2), 2));
      this.add('*' + k, g, { range: SHADE * 1.2, max: 5000 });
    }
  }
  add(name, geo, o = {}) {
    const p = new Pool(name, geo, { ...o, range: (o.range || 300) * this.scale, near: (o.near || 130) * this.scale });
    this.pools.set(name, p);
    this.reach = Math.max(this.reach, p.range);
    return p;
  }
  get drawn() {
    return [...this.pools.values()].flatMap((p) => (p.far ? [p, p.far] : [p]));
  }
  // make(put): put(name, x, y, height, yaw, sx, sy, sz, color, seed, kind) in plan metres. yaw is the direction of the model's x axis, in radians
  // counter-clockwise from east; its z axis then points to the right of that, which is out of a wall drawn counter-clockwise.
  // n: [east, north] of a wall's face, so walls that look away are skipped; slack: how far the eye may be behind that face
  site({ x, y, h, r, n = null, slack = 1, make, range = 0 }) {
    this.sites.push({ x, y: h, z: -y, r, n, slack, make, rows: null, range });
    this.at = null;
  }
  fill(s) {
    const L = new Map(),
      put = (name, x, y, h, yaw, sx = 1, sy = 1, sz = 1, c = [0.6, 0.6, 0.6], seed = 0.5, kind = 0) => {
        let a = L.get(name);
        if (!a) L.set(name, (a = []));
        a.push(x, h, -y, yaw, sx, sy, sz, kind, c[0], c[1], c[2], seed);
      };
    s.make(put);
    s.make = null;
    // shadows of the bigger parts are cast by plain boxes and drums of the same size
    for (const [k, a] of [...L]) {
      const p = this.pools.get(k);
      if (!p) throw new Error('no part called ' + k);
      if (!p.shape) continue;
      const { min, max } = p.box;
      let o = L.get('*' + p.shape);
      if (!o) L.set('*' + p.shape, (o = []));
      for (let i = 0; i < a.length; i += 12) {
        const c = Math.cos(a[i + 3]),
          q = Math.sin(a[i + 3]),
          x = ((min.x + max.x) / 2) * a[i + 4],
          z = ((min.z + max.z) / 2) * a[i + 6];
        o.push(
          a[i] + x * c + z * q,
          a[i + 1] + (min.y + p.lift * (max.y - min.y)) * a[i + 5],
          a[i + 2] - x * q + z * c,
          a[i + 3],
        );
        o.push(
          (max.x - min.x) * a[i + 4] * p.slim,
          (max.y - min.y) * a[i + 5] * (0.97 - p.lift),
          (max.z - min.z) * a[i + 6] * p.slim,
          0,
          0,
          0,
          0,
          0,
        );
      }
    }
    s.rows = [...L].map(([k, a]) => [this.pools.get(k), new Float32Array(a)]);
  }
  // refill after the eye has moved; ms limits how long new sites may take to make
  update(eye, ms = 2) {
    if (this.at && !this.todo && !stale(this.ver, 2) && this.at.distanceTo(eye) < Math.max(6, eye.y * 0.04)) return;
    this.ver = version();
    this.at = (this.at || new THREE.Vector3()).copy(eye);
    this.todo = 0;
    const t0 = performance.now(),
      R = this.reach * 1.06;
    const all = this.drawn;
    for (const p of all) p.n = 0;
    for (const s of this.sites) {
      const dx = s.x - eye.x,
        dy = s.y - eye.y,
        dz = s.z - eye.z,
        d = Math.sqrt(dx * dx + dy * dy + dz * dz) - s.r;
      if (d > R || (s.range && d > s.range * this.scale * 1.06)) continue;
      if (s.n && -dx * s.n[0] + dz * s.n[1] < -s.slack) continue;
      if (!s.rows) {
        if (performance.now() - t0 > ms) {
          this.todo++;
          continue;
        }
        this.fill(s);
      }
      const seen = ahead(dx, dz, s.r);
      for (const [p, a] of s.rows) {
        const cast = p.name[0] === '*', // these throw the shadows, so they are needed behind the eye too
          q = cast ? SHADE * this.scale : p.range * 1.06;
        if (d > q || !(seen || cast)) continue;
        const n = a.length / 12,
          to = p.far && d > p.near ? p.far : p;
        if (d + 2 * s.r < q && (to !== p || !p.far || d + 2 * s.r < p.near)) {
          if (!to.room(n)) continue;
          to.arr.set(a, to.n * 12);
          to.n += n;
          continue;
        }
        for (let i = 0; i < a.length; i += 12) {
          const x = a[i] - eye.x,
            y = a[i + 1] - eye.y,
            z = a[i + 2] - eye.z,
            e = x * x + y * y + z * z;
          if (e > q * q) continue;
          const t = p.far && e > p.near * p.near ? p.far : p;
          if (!t.room(1)) continue;
          const o = t.arr,
            k = t.n++ * 12;
          for (let j = 0; j < 12; j++) o[k + j] = a[i + j];
        }
      }
    }
    for (const p of all) p.flush(eye);
    if (!this.todo && this.owed) shadowsDirty();
    this.owed = this.todo > 0;
  }
  get stat() {
    let n = 0,
      t = 0,
      c = 0;
    for (const p of this.drawn) {
      n += p.n;
      t += p.n * p.tris;
      c += p.n ? 1 : 0;
    }
    return { copies: n, tris: Math.round(t), pools: c, sites: this.sites.length };
  }
}
