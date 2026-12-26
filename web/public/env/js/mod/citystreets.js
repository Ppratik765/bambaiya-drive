// Streets outside the hero district: pavements beside the asphalt, street lamps, power poles with their cables, and a sprinkling of
// stalls, scooters and pots, all worked out from the road ribbons of each cell as the eye comes near.
import * as THREE from 'three';
import { cells, mat, scene, S, GX, GY } from '../engine.js';
import { hooks, later } from '../hooks.js';
import { boxes } from '../props.js';
import { COMMON } from '../shade/common.js';
import { ROAD_VS, WALK_FS } from '../shade/road.js';
import { inArea, built, small, rng, canvas, along, lengthOf } from '../hero/ground.js';
import { kinds, COLOURS, cartOf } from '../hero/furniture.js';
import { cleared, paved } from '../extras/ground.js';
import * as cables from './cables.js';

const PAVE = [0, 3.4, 3.2, 2.8, 1.9, 1.1]; // pavement width by class of road
// centre lines of the flat roads of a cell, back out of its ribbons: { w, c, f, pts (plan metres), s0 (where its running length starts) }
function lines(cell, D) {
  const { p, a } = D.g,
    ox = GX + (cell.cx + 0.5) * S,
    oy = GY + (cell.cy + 0.5) * S,
    out = [];
  let cur = null,
    last = 0;
  for (let v = 0; v + 1 < a.length / 4; v += 2) {
    const s = a[v * 4 + 1],
      w = a[v * 4 + 2],
      k = a[v * 4 + 3];
    if (!cur || s <= last || k !== cur.k || w !== cur.w) {
      cur = { w, k, c: k % 16, f: Math.floor(k / 16), pts: [], s0: s };
      if (cur.c > 0.5 && cur.c < 6.5) out.push(cur);
    }
    cur.pts.push([ox + (p[v * 3] + p[v * 3 + 3]) / 2, oy - (p[v * 3 + 2] + p[v * 3 + 5]) / 2]);
    last = s;
  }
  return out.filter((l) => l.pts.length > 1);
}
const walks = new Map(),
  waiting = new Map();
const ROADO = {
  blending: THREE.CustomBlending,
  blendSrc: THREE.OneFactor,
  blendDst: THREE.OneMinusSrcAlphaFactor,
  blendEquation: THREE.AddEquation,
  depthTest: false,
  depthWrite: false,
  side: 2,
};
function pavement(cell, D) {
  const { p, a, i } = D.g,
    n = a.length / 4,
    P = new Float32Array(p),
    A = new Float32Array(a),
    ok = new Uint8Array(n);
  for (let v = 0; v + 1 < n; v += 2) {
    const e = PAVE[a[v * 4 + 3] % 16] || 0;
    if (!e || p[v * 3 + 1] > 0.4) continue;
    ok[v] = ok[v + 1] = 1;
    const k = e / a[v * 4 + 2],
      dx = (p[v * 3 + 3] - p[v * 3]) * k,
      dz = (p[v * 3 + 5] - p[v * 3 + 2]) * k;
    P[v * 3] -= dx;
    P[v * 3 + 2] -= dz;
    P[v * 3 + 3] += dx;
    P[v * 3 + 5] += dz;
    A[v * 4] -= e;
    A[v * 4 + 4] += e;
    A[v * 4 + 2] = A[v * 4 + 6] = a[v * 4 + 2] + 2 * e;
  }
  const I = i.filter((q, k) => ok[q] && ok[i[k - (k % 3)]] && ok[i[k - (k % 3) + 1]] && ok[i[k - (k % 3) + 2]]);
  if (!I.length) return;
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.BufferAttribute(P, 3));
  g.setAttribute('aR', new THREE.BufferAttribute(A, 4));
  g.setIndex(new THREE.BufferAttribute(I, 1));
  g.boundingSphere = cell.ball;
  const m = new THREE.Mesh(g, mat(ROAD_VS, COMMON + WALK_FS, { uCell: cell.u.uCell }, ROADO));
  m.matrixAutoUpdate = false;
  m.renderOrder = -5.5;
  scene.add(m);
  walks.set(cell.key, m);
}

// ---- what stands beside them ----
const N = 1000,
  PX = N / S;
let plan = null; // one shared sheet: red where a road runs, green where a building stands
function survey(cell, D, L) {
  plan ??= canvas(N, N).getContext('2d', { willReadFrequently: true });
  const c = plan,
    ox = GX + cell.cx * S,
    oy = GY + cell.cy * S;
  c.globalCompositeOperation = 'source-over';
  c.fillStyle = '#000';
  c.fillRect(0, 0, N, N);
  c.globalCompositeOperation = 'lighter';
  c.fillStyle = '#0f0';
  for (const b of boxes(cell, D)) {
    if (b.base > 3) continue;
    c.save();
    c.translate((b.x - ox) * PX, (-b.z - oy) * PX);
    c.rotate(b.ang);
    c.fillRect((-b.L / 2) * PX, (-b.W / 2) * PX, b.L * PX, b.W * PX);
    c.restore();
  }
  c.strokeStyle = '#f00';
  c.lineJoin = 'round';
  for (const l of L) {
    c.lineWidth = l.w * PX;
    c.beginPath();
    l.pts.forEach(([x, y], i) => c[i ? 'lineTo' : 'moveTo']((x - ox) * PX, (y - oy) * PX));
    c.stroke();
  }
  const d = c.getImageData(0, 0, N, N).data;
  return (x, y) => {
    const i = Math.floor((x - ox) * PX),
      j = Math.floor((y - oy) * PX);
    return i < 0 || j < 0 || i >= N || j >= N ? 3 : (d[(j * N + i) * 4] > 100 ? 1 : 0) + (d[(j * N + i) * 4 + 1] > 100 ? 2 : 0);
  };
}
const MIX =
    'scooters scooters scooters scooters scooters cart cart cart stools stools planter planter shrub bin bin bin aboard aboard aboard cabinet cone'.split(
      ' ',
    ),
  furnished = new Map();
function furnish(cell, D, L) {
  const at = survey(cell, D, L),
    r = rng(cell.cx * 911 + cell.cy * 7),
    rows = {},
    key = cell.key + '_c',
    put = (k, x, y, a, v = 0, z = 1) => {
      if (k === 'cart') k = cartOf(v);
      const c = COLOURS[k]?.[Math.floor(r() * COLOURS[k].length)] || [0.5, 0.5, 0.5],
        row = [x, 0, -y, a, z, z, z, v, ...c, r()];
      (rows[k] ??= []).push(...row);
      if (kinds[k + 'Kit']) (rows[k + 'Kit'] ??= []).push(...row);
    },
    clear = (x, y) => at(x, y) === 0 && !inArea(x, y) && !cleared(x, y) && !paved(x, y);
  const taken = new Set(),
    alone = (x, y, q) => {
      const k = Math.floor(x / q) + ',' + Math.floor(y / q);
      return !taken.has(k) && taken.add(k);
    };
  for (const l of L) {
    const len = lengthOf(l.pts),
      side = Math.sin(l.pts[0][0] * 0.71 + l.w) > 0 ? 1 : -1,
      big = l.c < 3.5,
      step = big ? 32 : 26;
    let last = null,
      chain = [];
    const close = () => {
      if (chain.length > 1) cables.run(key, chain, 0, l.c < 4.5 ? 1 : 0.75);
      chain = [];
      last = null;
    };
    if (l.c < 5.5 || l.w > 4)
      for (let k = Math.ceil(l.s0 / step - 0.5); ; k++) {
        const s = (k + 0.5) * step - l.s0;
        if (s > len - 2) break;
        if (s < 2) continue;
        const lit = k & 1 ? 1 : -1; // the shader's pools of light alternate from side to side in the same way
        if (big) {
          const [x, y, t] = along(l.pts, s, lit * (l.w / 2 + 0.7));
          if (clear(x, y)) put('lamp', x, y, lit > 0 ? t : t + Math.PI);
          continue;
        }
        const [x, y, t] = along(l.pts, s, side * (l.w / 2 + 0.55));
        if (!clear(x, y) || !alone(x, y, 9)) {
          close();
          continue;
        }
        const a = side > 0 ? t : t + Math.PI;
        put('pole', x, y, a, 0, 0.92 + r() * 0.12);
        if (lit === side) put('tubeLight', x, y, a);
        else if (r() < 0.16) put('trafo', x, y, a);
        if (last && Math.hypot(last[0] - x, last[1] - y) > 42) close();
        chain.push((last = [x, y, 0]));
      }
    close();
    if (l.c > 5.5) continue;
    // life along the edge, thicker on the smaller streets
    for (let s = 5 + r() * 16; s < len - 4; s += (big ? 17 : 13) + r() * 22) {
      const sg = r() < 0.5 ? 1 : -1,
        off = l.w / 2 + (big ? 2.2 : l.c < 4.5 ? 1.5 : 1.0),
        [x, y, t] = along(l.pts, s, sg * off),
        k = MIX[Math.floor(r() * MIX.length)];
      if (clear(x, y) && alone(x, y, 5))
        put(k, x, y, sg > 0 ? t : t + Math.PI, Math.floor(r() * 8), k === 'planter' || k === 'shrub' ? 0.6 + r() * 0.4 : 1);
    }
  }
  for (const k in rows) kinds[k]?.set(key, new Float32Array(rows[k]));
  return Object.keys(rows);
}
export function init() {
  hooks.cell.push((cell, D) => {
    if (!D.g) return;
    waiting.set(cell.key, { cell, D });
  });
  hooks.drop.push((cell) => {
    waiting.delete(cell.key);
    const m = walks.get(cell.key);
    if (m) {
      scene.remove(m);
      m.geometry.dispose();
      m.material.dispose();
      walks.delete(cell.key);
    }
    const f = furnished.get(cell.key);
    if (f) for (const k of f) kinds[k]?.drop(cell.key + '_c');
    furnished.delete(cell.key);
    cables.drop(cell.key + '_c');
  });
}
// cells are fitted out when the eye first comes within a few hundred metres of them, one job at a time
// the generated lamps of the district give way to the ones that really stand there; a set that has been added to is gone through again
function hushLamps() {
  for (const o of scene.children) {
    const c = o.isPoints && o.geometry.attributes.aL;
    if (!c || o.userData.own || o.userData.hushed === c.version) continue;
    const p = o.geometry.attributes.position.array,
      n = Math.min(c.count, o.geometry.drawRange.count);
    let any = false;
    for (let i = 0; i < n; i++) {
      const x = p[i * 3],
        z = p[i * 3 + 2];
      if (x < -270 || x > 1900 || z < -600 || z > 500 || p[i * 3 + 1] > 30 || !inArea(x, -z)) continue;
      c.setXYZ(i, 0, 0, 0);
      any = true;
    }
    if (any) c.needsUpdate = true;
    o.userData.hushed = c.version;
  }
}
export function update(eye) {
  if (built) hushLamps();
  let best = null,
    bd = small() ? 350 : 650;
  if (eye.y < 900 && kinds.steam)
    // the last kind to be made
    for (const [k, { cell }] of waiting) {
      if (!cell.full) continue;
      const d = Math.hypot(Math.max(Math.abs(cell.mid.x - eye.x) - S / 2, 0), Math.max(Math.abs(cell.mid.z - eye.z) - S / 2, 0));
      if (d < bd) {
        bd = d;
        best = k;
      }
    }
  if (best) {
    const { cell, D } = waiting.get(best),
      L = lines(cell, D);
    waiting.delete(best);
    later(() => cells.get(best) === cell && pavement(cell, D));
    later(() => cells.get(best) === cell && furnished.set(best, furnish(cell, D, L)));
  }
  for (const [k, m] of walks) m.visible = eye.y < 620 && (cells.get(k)?.d ?? 0) < 620;
}
