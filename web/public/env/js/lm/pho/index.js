// Wat Pho: the four great chedis in their court, the ordination hall in its double cloister, the hall of the Reclining Buddha, and the
// riverside at Tha Tien. One light model of everything is always there (one draw call); each part changes to its fine model as the eye comes near.
import * as THREE from 'three';
import { add, Q as QUALITY, shadowsDirty } from '../../engine.js';
import { later } from '../../hooks.js';
import { plant } from '../../trees.js';
import { addLamps } from '../../lights.js';
import { walkway, crowd } from '../../mod/people.js';
import { Geo } from './mesh.js';
import { material, uShow } from './shade.js';
import * as C from './chedi.js';
import * as H from './halls.js';
import * as K from './court.js';
import * as P from './plan.js';
import { quarter } from './kuti.js';
import { market } from './market.js';
export { default } from './tatien.js';
export const at = [-4150, 160];
export const range = 1900;
export const replaces = ['Wat Pho'];
export const landmarks = [];
// glazes of the great chedis: body, every other tier, cornices, thin courses, colour of the edging (see china in shade.js)
const GLAZE = {
  white: { glaze: 0xf6f2ea, second: 0xece6d8, light: 0xfbf8f0, line: 0xe9dfc8, edge: 0.1 },
  green: { glaze: 0x176b43, second: 0x2a8258, light: 0xefe6cc, line: 0xd08a24, edge: 0.3 },
  yellow: { glaze: 0xdb8d14, second: 0xe3a232, light: 0xf6ecd2, line: 0x2f7a52, edge: 0.1 },
  blue: { glaze: 0x17357a, second: 0x274d94, light: 0xe9e4d4, line: 0xd9a636, edge: 0.1 },
};

// the smaller halls along the walls, by the square of the plan they stand in
const cells = {};
const cellOf = (x, y) => (cells[Math.floor((x + 4290) / 90) + ',' + Math.floor((y - 50) / 125)] ??= []);
for (const [x, y, l, w, a, h] of P.SALAS) cellOf(x, y).push((g, fine) => H.sala(g, [x, y, l, w, a], { h }, fine));
for (const c of P.CORNERS) cellOf(...c[0]).push((g, fine) => H.corner(g, ...c, fine));
for (const b of P.BELFRIES) cellOf(b[0], b[1]).push((g, fine) => H.belfry(g, ...b, fine));
// the parts, each with the distance at which it changes, and its pieces
const PARTS = [
  [300, [...P.GREAT.map(([x, y, c]) => (g, fine) => C.great(g.push().at(x, y, P.COURT.a), GLAZE[c], fine).pop())]],
  [170, [(g, fine) => K.chediCourt(g, fine, seat)]],
  [250, [H.ubosot, H.boundary]],
  ...[0, 1, 2, 3].map((k) => [130, [(g, fine) => H.vihara(g, k, fine), (g, fine) => H.cloister(g, fine, seat, k)]]),
  [270, [H.reclining]],
  [80, [H.recliningRoom]],
  [230, [H.study, H.mondop]],
  ...Object.values(cells).map((c) => [82, c]),
  [120, [K.gardens, K.pond]],
  [135, [quarter, K.walls, K.tents]],
  [135, [market]],
]; // prettier-ignore
const images = []; // seated figures in the galleries: x, y, height, turn
function seat(g, x, y, z) {
  const m = g.m;
  images.push([
    m[0] * x + m[6] * z + m[9],
    -(m[2] * x + m[8] * z + m[11]),
    y + m[10],
    Math.atan2(-m[2], m[0]) + Math.PI,
    1,
    0xffffff,
  ]);
}
// ---- copies: a fine model near the eye, a simpler one further out ----
const KINDS = {
  // model, metres over which the simple one takes over, metres at which that ends
  small: [C.small, 21, 27, 1e4],
  gate: [C.gate, 48, 58, 1e4],
  guard: [(g, fine) => C.guard(g, 0, fine), 27, 34, 260],
  sage: [(g, fine) => C.guard(g, 1, fine), 27, 34, 260],
  pagoda: [C.pagoda, 30, 38, 260],
  image: [C.image, 6, 8.5, 48],
  topiary: [C.topiary, 34, 42, 300],
  pot: [C.pot, 48, 58, 0],
  lamp: [C.lamp, 32, 40, 320],
};
class Copies {
  constructor(name, rows) {
    const [f, ...reach] = KINDS[name];
    this.rows = rows.map(([a, b, h, turn, s, c], i) => [
      [a, h, -b, turn],
      [s, s, s, (i * 0.618) % 1],
      [((c >> 16) & 255) / 255, ((c >> 8) & 255) / 255, (c & 255) / 255, 0],
    ]);
    this.reach = reach;
    this.now = new THREE.Vector3(...reach); // shared with both materials
    this.kinds = [this.make(f, true)];
    if (reach[2]) this.kinds.push(this.make(f, false));
  }
  make(f, fine) {
    const one = new Geo(8, 2000);
    f(one, fine);
    const g = one.geo(THREE.InstancedBufferGeometry),
      n = this.rows.length;
    for (const k of ['iA', 'iB', 'iC']) g.setAttribute(k, new THREE.InstancedBufferAttribute(new Float32Array(n * 4), 4));
    g.instanceCount = 0;
    const o = add(g, ...material(fine ? 'near' : 'far', this.now));
    o.a.frustumCulled = o.b.frustumCulled = false;
    return { ...o, fine };
  }
  // hand the copies in reach to the graphics card; scale: phones see them change sooner
  fill(eye, on, scale) {
    const [x, y, z] = this.reach.map((r) => r * scale);
    this.now.set(x, y, z);
    for (const k of this.kinds) {
      const lo = k.fine ? 0 : x - 3,
        hi = (k.fine ? y : z) + 3;
      let n = 0;
      if (on)
        for (const r of this.rows) {
          const d = Math.hypot(r[0][0] - eye.x, r[0][1] - eye.y, r[0][2] - eye.z);
          if (d < lo || d > hi) continue;
          ['iA', 'iB', 'iC'].forEach((q, i) => k.g.attributes[q].array.set(r[i], n * 4));
          n++;
        }
      k.g.instanceCount = n;
      k.a.visible = k.b.visible = n > 0;
      if (n) for (const q of ['iA', 'iB', 'iC']) k.g.attributes[q].needsUpdate = true;
    }
  }
}
// ---- life ----
const parts = PARTS.map(([near, pieces]) => ({ near, pieces, state: 0, want: 0, mesh: null }));
let far,
  copies = [],
  still = false,
  started = false,
  last = null,
  filled = null;
const LAST = 24; // number of the group of copies in uShow; 25 never changes
export function init(ctx) {
  still = ctx.still;
  const g = new Geo(25, 40000);
  const L = K.lists(P.FIVES.flatMap(([x, y]) => C.places(x, y, H.UBOSOT.a, 0xf0ede2)));
  K.paving(g, P.PRECINCT, 8, 0.14, K.groundTint);
  P.FIVES.forEach(([x, y]) => C.five(g, x, y, H.UBOSOT.a));
  parts.forEach((p, i) => {
    g.chunk = i;
    const from = g.n;
    p.from = g.i;
    for (const f of p.pieces) f(g, false);
    p.to = g.i;
    p.box = bounds(g, from);
  });
  g.chunk = LAST;
  crowdOf.from = g.i;
  for (const [x, y, h, a, s, c] of L.small) C.smallest(g.push().at(x, y, a, h).size(s), c).pop();
  for (const [x, y, h, a, s] of L.gate) C.farGate(g.push().at(x, y, a, h).size(s)).pop();
  crowdOf.to = g.i;
  far = add(g.geo(), ...material('far'));
  far.all = far.g.index.array.slice();
  far.tris = g.i / 3;
  images.length = 0; // filled again by the fine galleries
  site.lists = L;
  K.PATHS.forEach(([p, width, perMetre], i) => walkway('pho' + i, p.map(([x, y]) => [x, y, 0.14]), { width, perMetre })); // prettier-ignore
  K.CROWDS.forEach(([[x, y], n, r]) => crowd('pho', x, y, 0.14, n, r));
  plant(
    'pho',
    P.TREES.map(([x, y, h, kind], i) => [x, -y, h, kind, i * 1.7]),
  );
  addLamps(
    'pho',
    K.LAMPS.map(([x, y]) => [x, 3.3, -y, 0.28]),
  );
}
const site = {};
const crowdOf = { from: 0, to: 0 }; // the distant copies in the far model
// leave out of the distant model what now stands there in full
function trim() {
  const out = [...parts.filter((p) => p.state === 1), ...(uShow.value[LAST] === 1 ? [crowdOf] : [])],
    I = far.g.index.array;
  let n = 0,
    at = 0;
  for (const p of [...out, { from: far.all.length, to: 0 }]) {
    I.set(far.all.subarray(at, p.from), n);
    n += p.from - at;
    at = p.to;
  }
  far.g.index.needsUpdate = true;
  far.g.setDrawRange(0, n);
}
function bounds(g, from) {
  const b = [1e9, 1e9, 1e9, -1e9, -1e9, -1e9];
  for (let i = from; i < g.n; i++)
    for (let k = 0; k < 3; k++) {
      b[k] = Math.min(b[k], g.P[i * 3 + k]);
      b[k + 3] = Math.max(b[k + 3], g.P[i * 3 + k]);
    }
  return b;
}
const gap = (b, e) =>
  Math.hypot(Math.max(b[0] - e.x, 0, e.x - b[3]), Math.max(b[1] - e.y, 0, e.y - b[4]), Math.max(b[2] - e.z, 0, e.z - b[5]));
// fine models are put together piece by piece while the eye is still on its way
function begin() {
  started = true;
  const job = still ? (f) => f() : later;
  parts.forEach((p, i) => {
    const g = new Geo(i, 30000);
    for (const f of p.pieces) job(() => f(g, true));
    job(() => {
      p.mesh = add(g.geo(), ...material('near'));
      p.mesh.a.visible = p.mesh.b.visible = false;
      p.tris = g.i / 3;
    });
  });
  job(() => {
    site.lists.image = images;
    for (const k in KINDS) copies.push(new Copies(k, site.lists[k]));
    filled = null;
  });
}
export function update(dt, eye) {
  if (!far) return;
  const all = parts.map((p) => gap(p.box, eye)),
    d = Math.min(...all),
    f = QUALITY.near < 2000 ? 0.55 : 1, // phones change later
    leap = !last || last.distanceTo(eye) > 60;
  if (!started && d < 1100) begin();
  let turned = false,
    whole = false;
  parts.forEach((p, i) => {
    if (!p.mesh) return;
    p.want = all[i] < p.near * f * (p.want ? 1.06 : 1) ? 1 : 0;
    if (p.state === p.want) return;
    const before = p.state;
    p.state = leap ? p.want : Math.max(0, Math.min(1, p.state + (p.want ? 1 : -1) * dt * 1.8));
    uShow.value[i] = p.state;
    p.mesh.a.visible = p.mesh.b.visible = p.state > 0;
    turned ||= before < 0.5 !== p.state < 0.5;
    whole ||= (before === 1) !== (p.state === 1);
  });
  // copies: all of them on the way out, chosen again after every few metres
  if (copies.length) {
    const on = d < 420 * f,
      v = uShow.value[LAST],
      w = leap ? +on : Math.max(0, Math.min(1, v + (on ? 1 : -1) * dt * 1.8));
    whole ||= (v === 1) !== (w === 1);
    uShow.value[LAST] = w;
    if (!filled || filled.p.distanceTo(eye) > 2.5 || filled.on !== w > 0) {
      for (const c of copies) c.fill(eye, w > 0, f);
      if (!filled || filled.p.distanceTo(eye) > 20 || filled.on !== w > 0) turned = true;
      filled = { p: eye.clone(), on: w > 0 };
    }
  }
  if (whole) trim();
  (last ??= eye.clone()).copy(eye);
  if (turned) shadowsDirty();
}
// numbers for the console
export const stats = () => ({ far: far?.tris, near: parts.map((p) => [Math.round(p.state * 100), p.tris]), copies: copies.map((c) => c.kinds.map((k) => k.g.instanceCount + ' x ' + k.g.index.count / 3)) }); // prettier-ignore
