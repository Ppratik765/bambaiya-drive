// The lamps of the whole city as points of light: beacons on every tall building, and small lights scattered over everything else.
// One buffer, one draw call. Space is handed out in blocks of 64 lamps; a cell or a distant 5 km stand-in holds as many as it needs.
import * as THREE from 'three';
import { G, Q, dbg, farAdd } from '../engine.js';
import { hooks } from '../hooks.js';
import '../massing.js'; // finds the towers first
import { POINT_VS, POINT_FS } from '../shade/points.js';
import { now } from './weather.js';
const BLOCK = 64,
  MAX = 3000, // blocks
  buf = new THREE.InterleavedBuffer(new Float32Array(BLOCK * MAX * 8), 8).setUsage(THREE.DynamicDrawUsage),
  free = Array.from({ length: MAX }, (_, i) => MAX - 1 - i);
let top = 0; // blocks in use end here
// rows: 8 numbers per lamp: x, y, z, strength, r, g, b, rhythm (see shade/points.js). Returns a function that takes the lamps away again.
export function addLamps(rows) {
  const mine = [];
  for (let i = 0; i < rows.length && free.length; i += BLOCK * 8) {
    const b = free.pop();
    mine.push(b);
    const part = rows.subarray(i, i + BLOCK * 8),
      o = b * BLOCK * 8;
    buf.array.fill(0, o, o + BLOCK * 8);
    buf.array.set(part, o);
    buf.addUpdateRange(o, BLOCK * 8);
    top = Math.max(top, b + 1);
  }
  buf.needsUpdate = true;
  geo.setDrawRange(0, top * BLOCK);
  return () => {
    for (const b of mine) {
      const o = b * BLOCK * 8;
      buf.array.fill(0, o, o + BLOCK * 8);
      buf.addUpdateRange(o, BLOCK * 8);
      free.push(b);
    }
    mine.length = 0;
    buf.needsUpdate = true;
  };
}
const geo = new THREE.BufferGeometry();
geo.setAttribute('position', new THREE.InterleavedBufferAttribute(buf, 3, 0));
geo.setAttribute('aP', new THREE.InterleavedBufferAttribute(buf, 4, 0));
geo.setAttribute('aC', new THREE.InterleavedBufferAttribute(buf, 4, 4));
geo.setDrawRange(0, 0);
const u = {
    tD: { value: null },
    uEye: G.uEye,
    uNF: { value: new THREE.Vector4() },
    uAir: { value: new THREE.Vector4() },
  },
  pts = new THREE.Points(
    geo,
    new THREE.ShaderMaterial({
      vertexShader: POINT_VS,
      fragmentShader: POINT_FS,
      uniforms: u,
      transparent: true,
      depthTest: false,
      depthWrite: false,
      blending: THREE.CustomBlending,
      blendSrc: THREE.OneFactor,
      blendDst: THREE.OneMinusSrcAlphaFactor,
    }),
  ),
  own = new THREE.Scene();
pts.frustumCulled = false;
pts.matrixAutoUpdate = false;
own.add(pts);

const frac = (v) => v - Math.floor(v),
  hash = (a, b) => frac(Math.sin(a * 12.9898 + b * 78.233) * 43758.5453);
const RED = [1, 0.02, 0.012];
export const COLOURS = [
  [1, 0.6, 0.27], // sodium
  [1, 0.75, 0.46], // warm lamp
  [1, 0.88, 0.7], // white shop light
  [0.82, 0.94, 1], // cold tube
  [0.62, 0.95, 0.82], // green tube
  [1, 0.16, 0.1], // red sign
  [1, 0.35, 0.65], // pink sign
  [0.3, 0.55, 1], // blue sign
];
const SHARE = [0.24, 0.52, 0.72, 0.89, 0.93, 0.965, 0.98, 1];
export const colour = (r) => COLOURS[SHARE.findIndex((q) => r < q)] || COLOURS[1];

// beacons: two corners of every roof a tower has, one on its machine room, dim ones half way up when it is very tall
export function beacons(t, o) {
  if (t.H < 45) return;
  const put = (u, w, y, a, rhythm) =>
      o.push(t.x + t.cs * u + t.sn * w, y, t.z - t.sn * u + t.cs * w, a, ...RED, rhythm + Math.min(t.seed, 0.999)),
    main = t.H > 150 ? 0.6 : t.H > 90 ? 0.46 : 0.36;
  for (const [u, w, l, d, h] of t.parts) {
    if (l < 5 || d < 5) continue;
    const y = h + 1.9;
    put(u + l / 2 - 0.7, w + d / 2 - 0.7, y, main * (h > t.H - 9 ? 1 : 0.55), h > t.H - 9 && !t.plant.length ? 1 : 3);
    put(u - l / 2 + 0.7, w - d / 2 + 0.7, y - t.wedge, main * (h > t.H - 9 ? 1 : 0.55), 3);
    if (t.H > 105 && l > 14 && h > t.H - 9) {
      put(u + l / 2 + 0.3, w + d / 2 + 0.3, h * 0.52, 0.2, 2);
      put(u - l / 2 - 0.3, w - d / 2 - 0.3, h * 0.52, 0.2, 2);
    }
  }
  const p = t.plant[1] || t.plant[0];
  if (p) put(p[0], p[1], p[4] + (t.mast ? t.mast + 0.6 : 1.2), main * 1.3, 1);
}
// small lights over the ordinary buildings of a cell
function scatter(D, x0, z0, size, o, n) {
  const N = D.a.length / 4;
  for (let j = 0; j < n; j++) {
    const i = Math.floor(hash(j, x0) * N) * 4,
      kind = D.b[i + 3] % 16;
    if (kind > 6) continue;
    const r = (q) => hash(i * 0.37 + q * 3.1, z0 * 0.01 + q),
      an = (D.b[i] / 65535) * Math.PI,
      cs = Math.cos(an),
      sn = Math.sin(an),
      L = D.a[i + 2] / 50,
      W = D.a[i + 3] / 50,
      H = D.b[i + 1] / 20,
      side = r(1) < 0.5 ? -1 : 1,
      roof = r(7) < 0.5, // stair heads, roof terraces, signs: the lamps one sees across a crowded city
      long = r(2) < 0.65,
      u = long ? (r(3) - 0.5) * L : side * (L / 2 + 0.7),
      w = long ? side * (W / 2 + 0.7) : (r(3) - 0.5) * W,
      y = roof ? H + 1.2 + 2 * r(4) : kind === 3 || kind === 4 ? 4 + r(4) * (H - 5) : Math.min(H, 2.5 + r(4) * r(4) * H * 1.1),
      c = colour(r(5));
    o.push(
      x0 + (D.a[i] / 65535) * size + cs * u + sn * w,
      y,
      z0 - (D.a[i + 1] / 65535) * size - sn * u + cs * w,
      0.2 + 1.5 * r(6) ** 3,
      ...c,
      0,
    );
  }
}
const mine = new WeakMap();
hooks.cell.push((cell, D) => {
  const o = [];
  for (const t of D.towers || []) beacons(t, o);
  for (const t of polyTowers(cell, D)) o.push(...t);
  if (D.a) scatter(D, cell.mid.x - 625, cell.mid.z + 625, 1250, o, Math.min(Q.near < 2000 ? 90 : 230, D.a.length / 12));
  if (o.length) mine.set(cell, addLamps(new Float32Array(o)));
});
hooks.drop.push((cell) => mine.get(cell)?.());
// tall buildings drawn from their true outline have no box: read their roof corners from the mesh
function* polyTowers(cell, D) {
  if (!D.poly) return;
  const { p, n, a } = D.poly;
  for (let i = 0; i < p.length / 3; i++) {
    if (n[i * 3 + 1] < 0.5 || a[i * 5 + 4] < 45) continue;
    let e = i;
    while (e < p.length / 3 && n[e * 3 + 1] > 0.5 && a[e * 5 + 3] === a[i * 5 + 3]) e++;
    const m = e - i,
      H = a[i * 5 + 4];
    const main = (H > 150 ? 0.6 : H > 90 ? 0.46 : 0.36) * 1.3;
    for (const q of [0, m >> 1])
      yield [
        cell.mid.x + p[(i + q) * 3],
        H + 1.5,
        cell.mid.z + p[(i + q) * 3 + 2],
        main,
        ...RED,
        (q ? 3 : 1) + frac(a[i * 5 + 3]),
      ];
    i = e - 1;
  }
}
// distant stand-ins: their lamps come and go with them
hooks.data.push((D, x0, z0, size, file) => {
  if (!file) return;
  const o = [];
  for (const t of D.towers || []) beacons(t, o);
  if (D.a) scatter(D, x0, z0, size, o, Math.min(360, D.a.length));
  const rows = new Float32Array(o);
  let off = addLamps(rows);
  farAdd(file, {
    a: {
      set visible(on) {
        if (on && !off) off = addLamps(rows);
        else if (!on && off) {
          off();
          off = null;
        }
      },
    },
  });
});
hooks.pass.fogged.push({
  on: () => top > 0 && Math.max(G.uNight.value, now.rain * 0.5, now.haze * 0.25) > 0.03,
  run({ T, D, nf, renderer, camera }, src) {
    u.tD.value = D;
    u.uNF.value.set(nf.x, nf.y, T.w, T.h);
    u.uAir.value.set(
      dbg.P.fog.uniforms.uHz?.value ?? 4.2e-5,
      Math.max(G.uNight.value, now.rain * 0.4, now.haze * 0.2),
      Math.max(now.haze, now.rain),
      G.uTime.value,
    );
    renderer.setRenderTarget(src);
    renderer.render(own, camera);
    return src;
  },
});
