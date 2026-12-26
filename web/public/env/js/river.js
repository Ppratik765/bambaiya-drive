// What makes the river more than a flat sheet: moving waves, a map of where the water is wide, flood walls, piers and rafts of water hyacinth.
import * as THREE from 'three';
import * as E from './engine.js';
import { WAVE_FS, BANK_VS, BANK_FS, RAFT_VS, RAFT_FS } from './shade/water.js';
import { COMMON } from './shade/common.js';
import { Props, model } from './props.js';
import { M } from './build.js';
import { CITY } from './city.js';
import { cleared } from './extras/ground.js';
import { later } from './hooks.js';
import { addLamps } from './lights.js';
import { U as LEAVES } from './trees.js';
// read late: the weather itself leans on the engine
let air = { wet: 0, rain: 0, cover: 0, haze: 0 };
import('./mod/weather.js').then((m) => (air = m.now));
const { Vector3: V3, Vector4: V4 } = THREE;
const v = (x) => ({ value: x }),
  PHONE = matchMedia('(pointer:coarse)').matches;
export const RIVER = { tWave: v(null), tMask: v(null), uMask: v(new V4(0, 0, 1 / 5120, 0)) };

// ---- waves: two sheets of 34 waves each, redrawn every frame; every wave runs at the speed its length gives it ----
let sheet, waveM;
function waves() {
  let s = 4177;
  const r = () => (s = (s * 1664525 + 1013904223) >>> 0) / 4294967296;
  const make = (size, n0, n1, wind, spread) => {
    const L = [];
    for (let i = 0; i < 34; i++) {
      const n = n0 * Math.pow(n1 / n0, (i + r()) / 34),
        a = wind + (r() + r() + r() - 1.5) * spread,
        x = Math.round(Math.cos(a) * n) || 1,
        y = Math.round(Math.sin(a) * n),
        k = Math.hypot(x, y);
      L.push(new V4(x, y, Math.sqrt(2 / 34) * (0.7 + 0.6 * r()) * (i < 5 ? 0.6 : 1), Math.sqrt((9.81 * 6.2832 * k) / size)));
    }
    return L;
  };
  waveM = E.post(WAVE_FS, { uA: v(make(48, 3, 40, 0.6, 1.9)), uB: v(make(7.3, 4, 58, 0.6, 2.6)), uTime: E.G.uTime });
  sheet = E.rt(256, 256, {
    generateMipmaps: true,
    minFilter: THREE.LinearMipmapLinearFilter,
    wrapS: THREE.RepeatWrapping,
    wrapT: THREE.RepeatWrapping,
    anisotropy: 8,
  });
  RIVER.tWave.value = sheet.texture;
}

// ---- map of the water around the eye, 5 m to a pixel; its blurred levels tell a canal from the river ----
const flood = []; // the walls, shown within 4 km
let map, mapS, mapC, mapAt;
function chart(e) {
  if (mapAt && Math.hypot(mapAt.x - e.x, mapAt.z - e.z) < 700) return;
  mapAt = e.clone();
  const x = Math.round(e.x / 80) * 80,
    z = Math.round(e.z / 80) * 80,
    c = mapC,
    r = E.renderer;
  // u runs east, v runs south
  c.position.set(x, 500, z);
  c.up.set(0, 0, 1);
  c.lookAt(x, 0, z);
  c.scale.set(-1, 1, 1);
  c.updateMatrixWorld();
  r.setRenderTarget(map);
  r.setClearColor(0, 1);
  r.clear();
  r.render(mapS, c);
  RIVER.uMask.value.set(x - 2560, z - 2560, 1 / 5120, 1);
}

export function initRiver(tops, quay) {
  waves();
  map = new THREE.WebGLRenderTarget(1024, 1024, {
    depthBuffer: false,
    generateMipmaps: true,
    minFilter: THREE.LinearMipmapLinearFilter,
    magFilter: THREE.LinearFilter,
  });
  RIVER.tMask.value = map.texture;
  mapS = new THREE.Scene();
  const m = new THREE.MeshBasicMaterial({ color: 0xffffff, side: 2, depthTest: false, depthWrite: false, toneMapped: false });
  for (const g of tops) mapS.add(new THREE.Mesh(g, m));
  mapC = new THREE.OrthographicCamera(-2560, 2560, 2560, -2560, 1, 1000);
  later(() => walls(quay));
  later(() => piers(quay));
  later(() => rafts(quay));
}
export function updateRiver(eye, near) {
  E.LHAZE.value = air.haze || 0;
  for (const o of flood) {
    const s = o.a.geometry.boundingSphere;
    o.a.visible = o.b.visible = Math.hypot(s.center.x - eye.x, eye.y, s.center.z - eye.z) < s.radius + 2600;
  }
  if (!sheet) return;
  const auto = E.renderer.autoClear;
  E.renderer.autoClear = false;
  if (near) E.pass(waveM, sheet);
  chart(eye);
  E.renderer.autoClear = auto;
}

// ---- flood wall along the river, a metre above the street, in 2.5 km pieces ----
function walls(Q) {
  const by = new Map(),
    H = 1.05,
    B = 0.34;
  let along = 0;
  for (let i = 0; i < Q.length; i += 6) {
    const [ax, ay, bx, by_, nx, ny] = Q.subarray(i, i + 6),
      l = Math.hypot(bx - ax, by_ - ay),
      k = Math.floor((ax + bx) / 5000) + ',' + Math.floor((ay + by_) / 5000);
    along += l;
    if (cleared((ax + bx) / 2, (ay + by_) / 2)) continue; // hand-made landmarks bring their own quay
    // gaps where stairs and lanes come down to the water
    if (Math.sin(ax * 0.013 + ay * 0.021) > 0.93 || cleared((ax + bx) / 2 - nx * 1.5, (ay + by_) / 2 - ny * 1.5)) continue;
    const g = by.get(k) || by.set(k, { p: [], u: [], i: [] }).get(k),
      P = [
        [ax, ay, 0, 0],
        [bx, by_, 0, 0],
        [ax, ay, H, 0],
        [bx, by_, H, 0],
        [ax, ay, H, 0],
        [bx, by_, H, 0],
        [ax, ay, H, B],
        [bx, by_, H, B],
        [ax, ay, H, B],
        [bx, by_, H, B],
        [ax, ay, 0, B],
        [bx, by_, 0, B],
      ];
    for (let f = 0; f < 3; f++) {
      const o = g.p.length / 3;
      for (let j = 0; j < 4; j++) {
        const q = P[f * 4 + j];
        g.p.push(q[0] - nx * q[3], q[2], -(q[1] - ny * q[3]));
        g.u.push(along - (j % 2 ? 0 : l));
      }
      g.i.push(o, o + 1, o + 2, o + 1, o + 3, o + 2);
    }
  }
  const m = E.mat(BANK_VS, COMMON + BANK_FS, {}, { side: 2 }),
    d = E.mat(BANK_VS, 'void main(){gl_FragColor=vec4(1.);}', {}, { side: 2 });
  for (const g of by.values()) {
    const G = E.plain(
      { p: new Float32Array(g.p), i: g.p.length / 3 > 65535 ? new Uint32Array(g.i) : new Uint16Array(g.i) },
      null,
    );
    G.setAttribute('aU', new THREE.BufferAttribute(new Float32Array(g.u), 1));
    G.computeBoundingSphere();
    flood.push(E.add(G, m, d));
  }
  E.shadowsDirty();
}

// ---- piers: the ferry stops where they really are, and small private jetties between them ----
const STOPS = CITY.piers || [];
const rowsByCell = (L) => {
  const by = {};
  for (const r of L) (by[Math.floor((r[0] - E.GX) / E.S) + '_' + Math.floor((-r[2] - E.GY) / E.S)] ??= []).push(...r);
  return by;
};
const fill = (P, L) => {
  const by = rowsByCell(L);
  for (const k in by) P.set(k, Float32Array.from(by[k]));
};
function piers(Q) {
  // local frame: x along the bank, z out over the water, y = 0 at the street
  const stop = model((b) => {
    const d = E.WL + 0.75;
    b.ink(0x3b4a50, M.metal).box(0, E.WL - 0.5, 15, 26, 1.1, 8);
    b.ink(0x8a8479, M.stone).box(0, d - 0.12, 15, 26.6, 0.18, 8.6);
    b.ink(0x141414);
    for (let i = -12; i <= 12; i += 2) b.box(i, E.WL - 0.1, 19.4, 0.9, 0.8, 0.3);
    b.ink(0xd8d4c8, M.metal);
    for (let i = -10; i <= 10; i += 5) for (const z of [12.2, 17.8]) b.box(i, d, z, 0.16, 3, 0.16);
    b.ink([1, 1, 1], M.metal)
      .box(0, d + 3, 15, 25, 0.16, 8.4)
      .box(0, d + 3.16, 15, 24, 0.7, 5.5, 0.35);
    b.ink(0xffe9c4, M.lamp);
    for (let i = -9; i <= 9; i += 6) b.box(i, d + 2.86, 15, 2.4, 0.06, 0.14);
    b.ink(0x9a5a2c, M.stone);
    for (let i = -8; i <= 8; i += 4) b.box(i, d, 13, 2.6, 0.45, 0.5);
    b.ink(0xe8e4da, M.metal)
      .box(-9.4, d + 1.1, 18.6, 3.2, 1.1, 0.08)
      .box(9.4, d + 1.1, 18.6, 3.2, 1.1, 0.08);
    // the gangway falls with the tide
    b.ink(0x6d7478, M.metal);
    const n = 6;
    for (let i = 0; i < n; i++) {
      const q = (i + 0.5) / n;
      b.box(0, 0.12 * (1 - q) + (d - 0.1) * q, -0.4 + q * 11.6, 2.4, 0.14, 12 / n + 0.05);
    }
    for (const s of [-1.15, 1.15])
      for (let i = 0; i <= n; i++) {
        const q = i / n;
        b.box(s, 0.12 * (1 - q) + d * q, -0.4 + q * 11.6, 0.06, 1.05, 0.06);
        if (i < n) b.box(s, 0.12 * (1 - q) + d * q + 0.94, -0.4 + (q + 0.5 / n) * 11.6, 0.05, 0.05, 12 / n);
      }
    b.ink(0x4a3a2a);
    for (const x of [-13.6, 13.6]) for (const z of [11.6, 18.6]) b.rod([x, E.WL - 1, z], [x, d + 2.4, z], 0.2, 0.18, 8);
  });
  const jetty = model((b) => {
    b.ink(0x43382b);
    for (let z = 0; z <= 8; z += 4) for (const x of [-1.3, 1.3]) b.rod([x, E.WL - 1.2, z], [x, 0.7, z], 0.1, 0.09, 6);
    b.ink(0x574a3a);
    for (let i = 0; i < 14; i++) b.box(0, -0.35, 0.1 + i * 0.62, 3, 0.07, 0.52);
    b.ink([1, 1, 1], M.metal).box(0, 2, 6.4, 3.8, 0.08, 4).ink(0x43382b);
    for (const x of [-1.7, 1.7]) for (const z of [4.8, 8]) b.box(x, -0.4, z, 0.1, 2.4, 0.1);
    b.ink(0x43382b).box(-1.45, -1.5, 8.7, 0.08, 1.2, 0.08).box(-0.85, -1.5, 8.7, 0.08, 1.2, 0.08);
    for (let i = 0; i < 4; i++) b.box(-1.15, -1.4 + i * 0.3, 8.7, 0.6, 0.05, 0.1);
  });
  const edge = (x, y) => {
    let bi = -1,
      bd = 1e9;
    for (let i = 0; i < Q.length; i += 6) {
      const d = Math.hypot((Q[i] + Q[i + 2]) / 2 - x, (Q[i + 1] + Q[i + 3]) / 2 - y);
      if (d < bd) {
        bd = d;
        bi = i;
      }
    }
    return bi;
  };
  // yaw that turns local z toward the water: world (nx, -ny) in x and z
  const row = (i, t, ...rest) => [
    Q[i] + (Q[i + 2] - Q[i]) * t,
    0,
    -(Q[i + 1] + (Q[i + 3] - Q[i + 1]) * t),
    Math.atan2(Q[i + 4], -Q[i + 5]),
    ...rest,
  ];
  const roofs = [
    [0.03, 0.09, 0.2],
    [0.05, 0.16, 0.1],
    [0.3, 0.06, 0.04],
    [0.42, 0.4, 0.36],
  ];
  const A = STOPS.filter((p) => !cleared(...p)).map(([x, y], i) => row(edge(x, y), 0.5, 1, 1, 1, 0, ...roofs[i % 3], i / 15)),
    B = [];
  let next = 60,
    s = 91;
  const r = () => (s = (s * 1664525 + 1013904223) >>> 0) / 4294967296;
  for (let i = 0; i < Q.length; i += 6) {
    const l = Math.hypot(Q[i + 2] - Q[i], Q[i + 3] - Q[i + 1]);
    next -= l;
    if (next > 0 || l < 5) continue;
    next = 70 + r() * 260;
    if (cleared((Q[i] + Q[i + 2]) / 2, (Q[i + 1] + Q[i + 3]) / 2)) continue;
    if (A.some((a) => Math.hypot(a[0] - Q[i], a[2] + Q[i + 1]) < 45)) continue;
    B.push(row(i, 0.5, 0.9 + r() * 0.5, 1, 0.8 + r() * 0.7, 0, ...roofs[Math.floor(r() * 4)], r()));
  }
  // lamps on the flood wall: what draws the long streaks across the water at night
  const post = model((b) =>
      b
        .ink(0x2b3433, M.metal)
        .rod([0, 0, 0], [0, 4.3, 0], 0.07, 0.045, 6)
        .box(0, 0, 0, 0.3, 0.35, 0.3)
        .ink(0xffe2b4, M.lamp)
        .box(0, 4.3, 0, 0.3, 0.34, 0.3),
    ),
    C = [],
    glow = [];
  let gap = 10;
  for (let i = 0; i < Q.length; i += 6) {
    const l = Math.hypot(Q[i + 2] - Q[i], Q[i + 3] - Q[i + 1]);
    for (; gap < l; gap += 27) {
      if (r() < 0.22 || cleared(Q[i] + ((Q[i + 2] - Q[i]) * gap) / l, Q[i + 1] + ((Q[i + 3] - Q[i + 1]) * gap) / l)) continue;
      const w = row(i, gap / l, 1, 0.9 + r() * 0.25, 1, 0, 1, 1, 1, r());
      w[0] -= Q[i + 4] * 0.9;
      w[2] += Q[i + 5] * 0.9;
      C.push(w);
      glow.push([w[0], 4.5, w[2], 0.42]);
    }
    gap -= l;
  }
  addLamps('river', glow);
  fill(new Props({ geo: post, range: PHONE ? 300 : 700, max: 400 }), C);
  // hand-made riversides bring their own piers
  const free = (w) => !cleared(w[0] - Math.sin(w[3]) * 6, -w[2] + Math.cos(w[3]) * 6);
  fill(new Props({ geo: stop, range: 1500, max: 24 }), A.filter(free));
  fill(new Props({ geo: jetty, range: 900, max: 160 }), B.filter(free));
}

// ---- water hyacinth ----
function rafts(Q) {
  let s = 5;
  const r = () => (s = (s * 1664525 + 1013904223) >>> 0) / 4294967296;
  const p = [],
    n = [],
    u = [],
    I = [];
  const leaf = (x, y, z, size, tilt, tile) => {
    const a = r() * 6.2832,
      b = r() * 6.2832,
      X = new V3(Math.cos(a), 0, Math.sin(a)),
      N = new V3(Math.cos(b) * tilt, 1, Math.sin(b) * tilt).normalize(),
      Y = new V3().crossVectors(X, N).normalize();
    X.crossVectors(N, Y);
    const o = p.length / 3;
    for (const [i, j] of [
      [-1, -1],
      [1, -1],
      [1, 1],
      [-1, 1],
    ]) {
      p.push(x + (X.x * i + Y.x * j) * size, Math.max(0.01, y + (X.y * i + Y.y * j) * size), z + (X.z * i + Y.z * j) * size);
      n.push(N.x * 0.6, 1, N.z * 0.6);
      u.push(((tile % 4) + 0.5 + i * 0.49) / 4, ((tile >> 2) + 0.5 - j * 0.49) / 4);
    }
    I.push(o, o + 1, o + 2, o, o + 2, o + 3);
  };
  for (let i = 0; i < 9; i++) {
    const a = i * 2.4,
      q = Math.sqrt(i / 9);
    leaf(Math.cos(a) * q * 0.9, 0.05 + i * 0.012, Math.sin(a) * q * 0.75, 0.42 + 0.2 * r(), 0.05, i % 2 ? 3 : 7);
  }
  for (let i = 0; i < 46; i++) {
    const a = r() * 6.2832,
      q = Math.sqrt(r()) * 1.1;
    leaf(Math.cos(a) * q, 0.12 + 0.12 * r(), Math.sin(a) * q * 0.85, 0.13 + 0.12 * r(), 1.1, i % 11 === 0 ? 10 : 7);
  }
  const g = new THREE.BufferGeometry();
  g.setIndex(I);
  g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3));
  g.setAttribute('normal', new THREE.Float32BufferAttribute(n, 3));
  g.setAttribute('aU', new THREE.Float32BufferAttribute(u, 2));
  const L = [];
  for (let i = 0; i < Q.length; i += 6) {
    const l = Math.hypot(Q[i + 2] - Q[i], Q[i + 3] - Q[i + 1]);
    for (let d = r() * 70; d < l; d += 12 + r() * 80) {
      const out = r() < 0.55 ? 2 + r() * 7 : 10 + r() * 70,
        t = d / l,
        x = Q[i] + (Q[i + 2] - Q[i]) * t + Q[i + 4] * out,
        y = Q[i + 1] + (Q[i + 3] - Q[i + 1]) * t + Q[i + 5] * out,
        // downstream is south
        dx = Q[i + 2] - Q[i],
        dy = Q[i + 3] - Q[i + 1],
        f = dy > 0 ? -1 : 1,
        yaw = Math.atan2(dy * f, dx * f),
        big = r() * r(), // now and then a whole island comes down the river
        m = 1 + Math.floor(r() * 3 + big * 14),
        run = out < 9 ? 6 : 60,
        ph = r();
      for (let j = 0; j < m; j++) {
        const k = (0.9 + r() * 1.8 + big * 2.2) * (out < 9 ? 0.8 : 1),
          a = r() * 6.2832,
          q = Math.sqrt(r()) * (1.5 + m * 0.75);
        L.push([
          x + (r() - 0.5) * 5,
          E.WL,
          -(y + (r() - 0.5) * 5),
          yaw,
          k * (1 + r() * 0.8),
          0.8 + 0.35 * k,
          k,
          0,
          0.35 / run,
          r() * 6.28,
          run,
          (ph + r() * 0.02) % 1,
        ]);
      }
    }
  }
  fill(
    new Props({
      geo: g,
      vs: RAFT_VS,
      fs: RAFT_FS,
      range: PHONE ? 450 : 900,
      max: PHONE ? 400 : 1500,
      shadow: false,
      uniforms: { tLeaf: LEAVES.tLeaf },
    }),
    L,
  );
}
