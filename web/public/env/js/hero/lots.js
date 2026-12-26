// The lots behind the pavements: garden walls, fences and sheet gates, from the wall lines in data/hero-ground.json.
// The cars, guard booths, tanks and crates inside them are props, placed by furniture.js.
import * as THREE from 'three';
import { mat, scene, shadowScene } from '../engine.js';
import { later } from '../hooks.js';
import { COMMON } from '../shade/common.js';
import { WALL_VS, WALL_FS, WALL_SHADE_FS } from '../shade/ground.js';
import { ready, walkLine, groundY, lampUniforms, Sheet } from './ground.js';

const HIGH = [2.15, 2.0, 1.95],
  THICK = [0.14, 0.12, 0.06];
let mesh = null,
  shade = null;
// both faces and the top of one run; piers stand out from the wall at every joint and every 5 m
function wall(S, style, line) {
  const L = walkLine(line),
    top = HIGH[style],
    w = THICK[style] / 2,
    o = S.at;
  for (const q of L) {
    const h = groundY(q.x, -q.y);
    for (const s of [1, -1]) {
      const x = q.x + q.nx * w * s,
        y = q.y + q.ny * w * s;
      S.put(x, y, h - 0.1, q.nx * s, 0, -q.ny * s, q.s, 0, style);
      S.put(x, y, h + top, q.nx * s, 0, -q.ny * s, q.s, top, style);
      S.put(x, y, h + top, 0, 1, 0, q.s, top, style);
    }
  }
  for (let i = 0; i + 1 < L.length; i++) {
    const a = o + i * 6,
      b = a + 6;
    for (const k of [0, 3]) S.i.push(a + k, b + k, b + k + 1, a + k, b + k + 1, a + k + 1);
    S.i.push(a + 2, b + 2, b + 5, a + 2, b + 5, a + 5);
  }
  if (style === 2) return;
  const len = L.at(-1).s,
    n = Math.max(1, Math.round(len / 5)),
    r = 0.15,
    up = style ? top + 0.05 : top + 0.09;
  for (let i = 0, k = 1; i <= n; i++) {
    const s = (len * i) / n;
    while (k < L.length - 1 && L[k].s < s) k++;
    const p = L[k - 1],
      q = L[k],
      t = (s - p.s) / (q.s - p.s || 1),
      x = p.x + (q.x - p.x) * t,
      y = p.y + (q.y - p.y) * t,
      l = Math.hypot(q.x - p.x, q.y - p.y) || 1,
      ux = ((q.x - p.x) / l) * r,
      uy = ((q.y - p.y) / l) * r,
      h = groundY(x, -y),
      C = [
        [x + ux - uy, y + uy + ux],
        [x - ux - uy, y - uy + ux],
        [x - ux + uy, y - uy - ux],
        [x + ux + uy, y + uy - ux],
      ];
    for (let j = 0; j < 4; j++) {
      const [a, b] = [C[j], C[(j + 1) % 4]],
        nx = (a[0] + b[0]) / 2 - x,
        ny = (a[1] + b[1]) / 2 - y,
        m = Math.hypot(nx, ny),
        e = S.at;
      for (const [c, z] of [
        [a, 0],
        [b, 0],
        [b, up],
        [a, up],
      ])
        S.put(c[0], c[1], h + z, nx / m, 0, -ny / m, s, z, 0);
      S.i.push(e, e + 1, e + 2, e, e + 2, e + 3);
    }
    const e = S.at;
    for (const c of C) S.put(c[0], c[1], h + up, 0, 1, 0, s, up, 0);
    S.i.push(e, e + 1, e + 2, e, e + 2, e + 3);
  }
}
// takes away every wall inside a piece of ground; inside(x, y) in plan metres
const wanted = [];
export function clear(inside) {
  if (!mesh) return wanted.push(inside);
  const p = mesh.geometry.attributes.position.array,
    I = mesh.geometry.index;
  let any = false;
  for (let i = 0; i < I.count; i += 3) {
    const [a, b, c] = [I.array[i] * 3, I.array[i + 1] * 3, I.array[i + 2] * 3];
    if (a === b || !inside((p[a] + p[b] + p[c]) / 3, -(p[a + 2] + p[b + 2] + p[c + 2]) / 3)) continue;
    I.array[i + 1] = I.array[i + 2] = I.array[i];
    any = true;
  }
  if (any) I.needsUpdate = true;
}
export async function init() {
  const D = await ready;
  if (!D?.wall) return;
  const S = new Sheet();
  for (let i = 0; i < D.wall.length; i += 120)
    later(() => {
      for (const [k, l] of D.wall.slice(i, i + 120)) wall(S, k, l);
    });
  later(() => {
    mesh = S.mesh(WALL_VS, WALL_FS, { ...lampUniforms }, { side: 2 }, -1, true);
    shade = new THREE.Mesh(mesh.geometry, mat(WALL_VS, WALL_SHADE_FS, {}, { side: 2 }));
    shade.matrixAutoUpdate = false;
    shadowScene.add(shade);
    wanted.splice(0).forEach(clear);
  });
}
export function update(dt, eye) {
  if (!mesh) return;
  const d = Math.max(Math.abs(eye.x - 814) - 1076, Math.abs(eye.z + 30) - 540, 0);
  mesh.visible = Math.hypot(d, eye.y) < 1600;
  shade.visible = Math.hypot(d, eye.y) < 700;
}
