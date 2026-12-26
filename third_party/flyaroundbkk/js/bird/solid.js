// What the bird can bump into: a height map of everything that casts a shadow (buildings of every kind, decks, stations),
// drawn from straight above around the bird and read back a few frames later. Elevated roads and rail are open underneath.
import * as THREE from 'three';
import * as E from '../engine.js';
import { hooks } from '../hooks.js';
import { roads, roadPoint } from '../props.js';
const N = 512,
  TOP = 460,
  LOW = -10;
let SPAN = 720; // metres across
let depth, tgt, packed, pack, cam;
const map = { x: 0, z: 0, half: 0, h: null, under: null }; // the one in use
let busy = false,
  files = -1,
  when = 0;
export let ready = false;
export const info = { draws: 0, read: 0 };
const lines = new Map(), // elevated ways by cell: [x0, z0, y0, x1, z1, y1, half width, depth, how far above it more of it may lie] ...
  posts = new Map(); // and the columns they stand on: [x, z, radius] ...

export function init() {
  if (E.Q.near < 2000) SPAN = 560;
  cam = new THREE.OrthographicCamera(-SPAN / 2, SPAN / 2, SPAN / 2, -SPAN / 2, 0, TOP - LOW);
  cam.up.set(0, 0, -1);
  hooks.cell.push((cell, D) => {
    const L = [],
      P = [];
    for (const r of roads(D)) {
      if (!r.h) continue;
      const rail = r.c >= 8,
        every = rail ? 28 : 34; // columns, spaced as js/worker.js sets them
      let next = every / 2;
      for (let i = 1; i < r.x.length; i++) {
        const [ax, az] = roadPoint(cell, r, i - 1),
          [bx, bz] = roadPoint(cell, r, i),
          l = Math.hypot(bx - ax, bz - az);
        for (; next < l; next += every) {
          const t = next / l;
          if (r.h[i - 1] + (r.h[i] - r.h[i - 1]) * t > 4.2)
            P.push(ax + (bx - ax) * t, az + (bz - az) * t, rail ? 0.95 : Math.min(1.5, 0.7 + r.w * 0.05));
        }
        next -= l;
        if (r.h[i] > 5 && r.h[i - 1] > 5)
          L.push(ax, az, r.h[i - 1], bx, bz, r.h[i], Math.max(r.w / 2, 2.4) + 1.6, rail ? 3.2 : 3, 5);
      }
    }
    const k = cell.key ?? cell.cx + '_' + cell.cy;
    if (L.length) lines.set(k, new Float32Array(L));
    if (P.length) posts.set(k, new Float32Array(P));
  });
  hooks.drop.push((c) => {
    lines.delete(c.key ?? c.cx + '_' + c.cy);
    posts.delete(c.key ?? c.cx + '_' + c.cy);
  });
}
// The Skytrain of the hero district is modelled apart from the roads (js/rail/line.js, passed in here). Along Rama I and Phloen Chit
// a walkway hangs under it, and it stays closed there; it is open down Ratchadamri and up Phaya Thai, away from the stations.
export function rail({ tracks, STATIONS, PIERS }) {
  const L = [],
    P = [],
    open = (x, y) => (y < -80 || y > 260) && STATIONS.every((s) => Math.hypot(x - s.at[0], y - s.at[1]) > s.half + 14);
  for (const t of Object.values(tracks()))
    for (let i = 6; i < t.n; i += 6)
      if (open(t.x[i], t.y[i]) && open(t.x[i - 6], t.y[i - 6]))
        L.push(t.x[i - 6], -t.y[i - 6], t.h[i - 6], t.x[i], -t.y[i], t.h[i], 4.2, 2.6, 12);
  for (const [x, y, deg, cols = [0]] of PIERS)
    for (const c of cols) P.push(x + Math.cos((deg * Math.PI) / 180) * c, -y - Math.sin((deg * Math.PI) / 180) * c, 1.1);
  lines.set('rail', L);
  posts.set('rail', P);
}
function make() {
  depth = new THREE.DepthTexture(N, N, THREE.UnsignedIntType);
  depth.minFilter = depth.magFilter = THREE.NearestFilter;
  const near = { minFilter: THREE.NearestFilter, magFilter: THREE.NearestFilter, generateMipmaps: false };
  tgt = new THREE.WebGLRenderTarget(N, N, { ...near, depthTexture: depth });
  packed = new THREE.WebGLRenderTarget(N, N, { ...near, depthBuffer: false });
  pack = E.post(
    'precision highp float;uniform sampler2D tD;varying vec2 vUv;void main(){float d=textureLod(tD,vUv,0.).r*65535.;gl_FragColor=vec4(floor(d/256.)/255.,mod(floor(d),256.)/255.,0.,1.);}',
    { tD: { value: depth } },
  );
}
// Trees are left out: a bird goes through leaves.
const leaves = () => {
  const L = [];
  for (const c of E.cells.values()) if (c.tree?.b) L.push(c.tree.b);
  // the modelled trees close by (js/trees.js) have a slot in the leaf sheet and a level of detail; anything else may say it is soft
  for (const o of E.shadowScene.children) {
    const u = o.material?.uniforms;
    if (o.userData.soft || (u?.uSlot && u.uLod)) L.push(o); // uSlot alone is also the moving stairs and lifts of the stations
  }
  return L;
};
// Opens the space beneath decks, wherever the map really shows a deck and not a roof above it, but not where a column stands
export function open(h, under, x0, z0, step) {
  const box = (ax, az, bx, bz, w) => [
    Math.max(0, Math.floor((Math.min(ax, bx) - w - x0) / step)),
    Math.min(N - 1, Math.ceil((Math.max(ax, bx) + w - x0) / step)),
    Math.max(0, Math.floor((Math.min(az, bz) - w - z0) / step)),
    Math.min(N - 1, Math.ceil((Math.max(az, bz) + w - z0) / step)),
  ];
  for (const L of lines.values())
    for (let k = 0; k < L.length; k += 9) {
      const [ax, az, ay, bx, bz, by, w, th, above] = L.slice(k, k + 9),
        [i0, i1, j0, j1] = box(ax, az, bx, bz, w),
        dx = bx - ax,
        dz = bz - az,
        l = dx * dx + dz * dz || 1;
      for (let j = j0; j <= j1; j++)
        for (let i = i0; i <= i1; i++) {
          const px = x0 + (i + 0.5) * step,
            pz = z0 + (j + 0.5) * step,
            t = Math.max(0, Math.min(1, ((px - ax) * dx + (pz - az) * dz) / l));
          if (Math.hypot(px - ax - dx * t, pz - az - dz * t) > w) continue;
          const y = ay + (by - ay) * t,
            o = j * N + i;
          if (h[o] > y - 3 && h[o] < y + above) under[o] = under[o] ? Math.min(under[o], y - th) : y - th;
        }
    }
  for (const P of posts.values())
    for (let k = 0; k < P.length; k += 3) {
      const [x, z, r] = P.slice(k, k + 3),
        [i0, i1, j0, j1] = box(x, z, x, z, r);
      for (let j = j0; j <= j1; j++)
        for (let i = i0; i <= i1; i++)
          if (Math.hypot(x0 + (i + 0.5) * step - x, z0 + (j + 0.5) * step - z) < r + step * 0.4) under[j * N + i] = -1;
    }
}
async function draw(x, z) {
  if (!tgt) make();
  busy = true;
  files = E.stat.files;
  when = performance.now();
  const step = SPAN / N,
    X = Math.round(x / step) * step,
    Z = Math.round(z / step) * step,
    r = E.renderer,
    hid = leaves().filter((o) => o.visible);
  cam.position.set(X, TOP, Z);
  cam.lookAt(X, 0, Z);
  cam.updateMatrixWorld();
  for (const o of hid) o.visible = false;
  const face = E.G.uFace.value.clone();
  E.G.uFace.value.set(0, 1, 0);
  r.setRenderTarget(tgt);
  r.clear();
  r.render(E.shadowScene, cam);
  E.G.uFace.value.copy(face);
  for (const o of hid) o.visible = true;
  E.pass(pack, packed);
  info.draws++;
  const px = new Uint8Array(N * N * 4),
    t0 = performance.now();
  try {
    await r.readRenderTargetPixelsAsync(packed, 0, 0, N, N, px);
  } catch {
    busy = false;
    return;
  }
  info.read = performance.now() - t0;
  const h = map.back?.length === N * N ? map.back : new Float32Array(N * N);
  // rows come bottom up, and the bottom of the picture is south (+z)
  for (let j = 0; j < N; j++)
    for (let i = 0; i < N; i++) {
      const o = ((N - 1 - j) * N + i) * 4;
      h[j * N + i] = TOP - ((px[o] * 256 + px[o + 1]) / 65535) * (TOP - LOW);
    }
  const under = map.spare || new Float32Array(N * N);
  under.fill(0);
  open(h, under, X - SPAN / 2, Z - SPAN / 2, step);
  map.back = map.h;
  map.spare = map.under;
  Object.assign(map, { x: X, z: Z, half: SPAN / 2, h, under });
  busy = false;
  ready = true;
}
// Call every frame: keeps the map ahead of where the bird is going.
export function update(p, vel) {
  if (busy || !E.renderer) return;
  const x = p.x + vel.x * 4,
    z = p.z + vel.z * 4,
    off = Math.max(Math.abs(x - map.x), Math.abs(z - map.z));
  if (!map.h || off > SPAN * 0.17 || performance.now() - when > (files === E.stat.files ? 9000 : 1500)) return draw(x, z);
}
export const refresh = (x, z) => draw(x, z);
const at = (x, z) => {
  const s = SPAN / N,
    i = Math.floor((x - map.x + SPAN / 2) / s),
    j = Math.floor((z - map.z + SPAN / 2) / s);
  return i < 0 || j < 0 || i >= N || j >= N ? -1 : j * N + i;
};
/** Height of whatever stands at a point; 0 outside the map */
export const top = (x, z) => {
  if (!map.h) return 0;
  const k = at(x, z);
  return k < 0 ? 0 : map.h[k];
};
/** Is this point (with some room above and below) inside something? thin: the columns under a deck count too */
export function hit(x, y, z, r = 1, thin = true) {
  if (y < r) return true;
  if (!map.h) return false;
  const k = at(x, z);
  if (k < 0) return false;
  const h = map.h[k];
  if (y - r > h || h < 2.6) return false;
  const u = map.under[k];
  return u < 0 ? thin : !(u && y + r < u);
}
/** Metres of free air from a point along a direction, up to `far` */
export function free(x, y, z, dx, dy, dz, far, r = 1.2) {
  const s = 1.6;
  for (let d = s; d < far; d += s) if (hit(x + dx * d, y + dy * d, z + dz * d, r)) return d - s;
  return far;
}
/** A push out of the walls near a point: direction in out, size 0..1 by how close they are */
const RING = Array.from({ length: 16 }, (_, i) => [Math.cos((i * Math.PI) / 8), Math.sin((i * Math.PI) / 8)]);
export function away(p, reach, out) {
  let x = 0,
    z = 0,
    near = 0;
  for (const [c, s] of RING)
    for (let k = 1; k <= 4; k++) {
      const d = (reach * k) / 4;
      if (!hit(p.x + c * d, p.y, p.z + s * d, 0.6)) continue;
      const w = 1 - (k - 1) / 4;
      x -= c * w;
      z -= s * w;
      near = Math.max(near, w);
      break;
    }
  const l = Math.hypot(x, z);
  out.set(l ? x / l : 0, 0, l ? z / l : 0);
  return l > 0.05 ? near : 0;
}
/** Share of the ground within r metres covered by roofs: what makes the air rise on a hot day */
export function roofs(x, z, r = 32) {
  let n = 0,
    c = 0;
  for (let i = -4; i <= 4; i++)
    for (let j = -4; j <= 4; j++) {
      n++;
      if (top(x + (i * r) / 4, z + (j * r) / 4) > 7) c++;
    }
  return c / n;
}
/** A flat place big enough to stand on */
export function flat(x, z, r = 1.7) {
  const h = top(x, z);
  if (h < 3) return false;
  const k = at(x, z);
  if (k >= 0 && map.under?.[k]) return false;
  for (const [c, s] of RING) if (Math.abs(top(x + c * r, z + s * r) - h) > 0.5) return false;
  return true;
}
export const debug = () => map;
