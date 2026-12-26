// A small modelling kit for things that follow a line. Shapes are given in a frame F(u, v, h) -> [east, north, height]:
// u along the track, v to its left, h up. Every corner carries a colour, a share of artificial light, a kind (see shade.js) and a surface
// coordinate in metres.
import * as THREE from 'three';
import earcut from '../../lib/earcut.js';
import { mat, scene, shadowScene, frugal, thin } from '../engine.js';
import { COMMON } from '../shade/common.js';
import { K, RAIL_VS, RAIL_FS, SHADOW_FS, PANE_FS } from './shade.js';
export const rgb = (c) => (typeof c === 'number' ? [16, 8, 0].map((s) => ((c >> s) & 255) / 255) : c);
// straight frame standing at x, y, h; ang = direction of u in radians from east
export const frame = (x, y, h0, ang) => {
  const c = Math.cos(ang),
    s = Math.sin(ang);
  return (u, v, h) => [x + u * c - v * s, y + u * s + v * c, h0 + h];
};
const sub = (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]],
  cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]],
  unit = (a) => {
    const l = Math.hypot(...a) || 1;
    return [a[0] / l, a[1] / l, a[2] / l];
  };
export class Shape {
  constructor() {
    this.p = [];
    this.n = [];
    this.c = [];
    this.k = [];
    this.s = [];
    this.i = [];
    this.at = 0;
    this.ink(0, 0xffffff);
  }
  // kind, colour (sRGB as written), artificial light 0..1, seed 0..255
  ink(kind, color, light = 0, seed = 0) {
    this.kind = kind;
    this.col = rgb(color).map((v) => Math.round(v * 255));
    this.light = light;
    this.seed = seed & 255;
    return this;
  }
  put(q, n, s, t, light = this.light) {
    this.p.push(q[0], q[2], -q[1]);
    this.n.push(Math.round(n[0] * 127), Math.round(n[2] * 127), Math.round(-n[1] * 127), 0);
    this.c.push(...this.col, Math.max(0, Math.min(255, Math.round(light * 255))));
    this.k.push(this.kind, this.seed, this.part || 0, 0);
    this.s.push(s, t);
    return this.at++;
  }
  // four corners, counter-clockwise from outside; st = surface coordinates, li = light at each corner
  quad(a, b, c, d, st, li) {
    const n = unit(cross(sub(c, a), sub(d, b))),
      T = st || [
        [0, 0],
        [Math.hypot(...sub(b, a)), 0],
        [Math.hypot(...sub(b, a)), Math.hypot(...sub(d, a))],
        [0, Math.hypot(...sub(d, a))],
      ],
      o = this.at;
    [a, b, c, d].forEach((q, i) => this.put(q, n, T[i][0], T[i][1], li ? li[i] : this.light));
    this.i.push(o, o + 1, o + 2, o, o + 2, o + 3);
    return this;
  }
  face(F, P, st, li) {
    return this.quad(...P.map((p) => F(...p)), st, li);
  }
  // skip: any of 'u' 'U' 'v' 'V' 'h' 'H' (low and high end of each axis) are left out
  box(F, u0, u1, v0, v1, h0, h1, skip = '') {
    const f = (P, st) => this.face(F, P, st);
    const side = (u0, v0, u1, v1, a, b) =>
      f(
        [
          [u0, v0, h0],
          [u1, v1, h0],
          [u1, v1, h1],
          [u0, v0, h1],
        ],
        [
          [a, h0],
          [b, h0],
          [b, h1],
          [a, h1],
        ],
      );
    if (!skip.includes('v')) side(u0, v0, u1, v0, u0, u1);
    if (!skip.includes('U')) side(u1, v0, u1, v1, v0, v1);
    if (!skip.includes('V')) side(u1, v1, u0, v1, u1, u0);
    if (!skip.includes('u')) side(u0, v1, u0, v0, v1, v0);
    const flat = (h, up) => {
      const P = [
        [u0, v0, h],
        [u1, v0, h],
        [u1, v1, h],
        [u0, v1, h],
      ];
      if (!up) P.reverse();
      f(
        P,
        P.map((p) => [p[0], p[1]]),
      );
    };
    if (!skip.includes('H')) flat(h1, true);
    if (!skip.includes('h')) flat(h0, false);
    return this;
  }
  // round bar between two points of the frame
  tube(F, a, b, r, seg = 6, r2 = r) {
    const A = F(...a),
      B = F(...b),
      d = unit(sub(B, A)),
      e = unit(cross(d, Math.abs(d[2]) > 0.9 ? [1, 0, 0] : [0, 0, 1])),
      f = cross(d, e),
      L = Math.hypot(...sub(B, A)),
      o = this.at;
    for (let i = 0; i <= seg; i++) {
      const t = (i / seg) * 2 * Math.PI,
        n = [0, 1, 2].map((k) => e[k] * Math.cos(t) + f[k] * Math.sin(t));
      this.put(
        A.map((v, k) => v + n[k] * r),
        n,
        t * r,
        0,
      );
      this.put(
        B.map((v, k) => v + n[k] * r2),
        n,
        t * r,
        L,
      );
    }
    for (let i = 0; i < seg; i++) {
      const a = o + i * 2;
      this.i.push(a, a + 2, a + 3, a, a + 3, a + 1);
    }
    return this;
  }
  // an outline in the v-h plane drawn out along u; ends closed. Outline counter-clockwise looking along -u
  prism(F, poly, u0, u1, { caps = true, bevel = 0 } = {}) {
    const n = poly.length;
    let q = 0;
    for (let i = 0; i < n; i++) {
      const a = poly[i],
        b = poly[(i + 1) % n],
        l = Math.hypot(b[0] - a[0], b[1] - a[1]);
      this.face(
        F,
        [
          [u0, a[0], a[1]],
          [u1, a[0], a[1]],
          [u1, b[0], b[1]],
          [u0, b[0], b[1]],
        ].reverse(),
        [
          [u0, q],
          [u1, q],
          [u1, q + l],
          [u0, q + l],
        ].reverse(),
      );
      q += l;
    }
    if (caps)
      for (const [u, s] of [
        [u0, -1],
        [u1, 1],
      ]) {
        const o = this.at,
          A = F(0, 0, 0),
          B = F(1, 0, 0),
          N = unit(sub(B, A)).map((v) => v * s);
        for (const [v, h] of poly) this.put(F(u, v, h), N, v, h);
        for (const t of earcut(poly.flat())) this.i.push(o + t);
      }
    return this;
  }
  // upright shape of rounded rectangles: rows of [height, half length along u, half width along v, centre v]
  column(F, rows, corner = 0.3) {
    const S = [];
    for (let q = 0; q < 4; q++)
      for (let k = 0; k <= 2; k++) {
        const a = ((q + k / 2) * Math.PI) / 2;
        S.push([q === 0 || q === 3 ? 1 : -1, q < 2 ? 1 : -1, Math.cos(a), Math.sin(a)]);
      }
    const n = S.length,
      o = this.at;
    let girth = 0; // of the foot: higher up the surface is stretched, so that marks follow the flare
    rows.forEach(([h, a, b, c = 0], r) => {
      const row = [];
      let per = 0,
        last = null;
      const nxt = rows[Math.min(r + 1, rows.length - 1)],
        prv = rows[Math.max(r - 1, 0)],
        slope = (nxt[2] - prv[2]) / Math.max(nxt[0] - prv[0], 0.01);
      for (let i = 0; i <= n; i++) {
        const [x, y, cx, cy] = S[i % n],
          k = Math.min(corner, a * 0.9, b * 0.9),
          u = x * (a - k) + cx * k,
          v = c + y * (b - k) + cy * k;
        if (last) per += Math.hypot(u - last[0], v - last[1]);
        last = [u, v];
        const P = F(u, v, h),
          O = F(0, 0, 0),
          N = sub(F(cx, cy, -Math.abs(cy) * slope), O);
        row.push([P, unit(N), per]);
      }
      girth ||= per;
      for (const [P, N, q] of row) this.put(P, N, (q / per) * girth, h);
    });
    for (let r = 0; r + 1 < rows.length; r++)
      for (let i = 0; i < n; i++) {
        const a = o + r * (n + 1) + i,
          b = a + n + 1;
        this.i.push(a, a + 1, b + 1, a, b + 1, b);
      }
    return this;
  }
  // A cross-section carried along a path. path: [{ F, s }] with F the frame there (u = 0); edges: [[i, j, kind, colour, light, t0, seed]] join points i and j
  // of section(path point) -> [[v, h]]; the surface coordinate runs along the path and across the edge from t0
  sweep(path, section, edges) {
    const rows = path.map((p) => section(p));
    for (const [i, j, kind, color, light = 0, t0 = 0, seed = this.seed, t1] of edges) {
      this.ink(kind, color, light, seed);
      const o = this.at;
      path.forEach((p, r) => {
        const a = rows[r][i],
          b = rows[r][j],
          l = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1,
          O = p.F(0, 0, 0),
          N = sub(p.F(0, -(b[1] - a[1]) / l, (b[0] - a[0]) / l), O);
        this.put(p.F(0, a[0], a[1]), N, p.s, t0);
        this.put(p.F(0, b[0], b[1]), N, p.s, t1 ?? t0 + l);
      });
      for (let r = 0; r + 1 < path.length; r++) {
        const a = o + r * 2;
        this.i.push(a, a + 2, a + 3, a, a + 3, a + 1);
      }
    }
    return this;
  }
  // a picture from the sheet: corner, then the two edges it spans; uv = [u0, v0, u1, v1]
  picture(F, o, along, up, uv, light = 0.6) {
    this.ink(12, 0xffffff, light);
    const P = (a, b) => [0, 1, 2].map((k) => o[k] + along[k] * a + up[k] * b);
    return this.face(
      F,
      [P(0, 0), P(1, 0), P(1, 1), P(0, 1)],
      [
        [uv[0], uv[1]],
        [uv[2], uv[1]],
        [uv[2], uv[3]],
        [uv[0], uv[3]],
      ],
    );
  }
  geometry() {
    const g = new THREE.BufferGeometry(),
      f = (n, A, k, norm) => g.setAttribute(n, new THREE.BufferAttribute(A, k, norm));
    f('position', new Float32Array(this.p), 3, false);
    f('normal', new Int8Array(this.n), 4, true);
    f('aC', new Uint8Array(this.c), 4, true);
    f('aK', new Uint8Array(this.k), 4, false);
    f('aS', new Float32Array(this.s), 2, false);
    g.setIndex(new THREE.BufferAttribute(this.at > 65535 ? new Uint32Array(this.i) : new Uint16Array(this.i), 1));
    g.computeBoundingSphere();
    this.p = this.n = this.c = this.k = this.s = this.i = null;
    return g;
  }
}
// Things that move along: every corner may name a slot (`part`), and the slot's offset is added to it. Slot 0 stands still.
const SLOTS = 100,
  slots = [];
export const uniforms = {
  tSheet: { value: null },
  uHall: { value: [] },
  uHalf: { value: [] },
  uCar: { value: [] },
  uWay: { value: [] },
  uSlot: { value: Array.from({ length: SLOTS }, () => new THREE.Vector3()) },
};
for (let i = 0; i < 8; i++) {
  uniforms.uCar.value.push(new THREE.Vector4(0, -999, 0, 0));
  uniforms.uWay.value.push(new THREE.Vector2(1, 0));
}
// a slot that moves along the frame F by what step() returns, [u, v, h] in metres; at(x, y, range) lets it rest when nobody is near
export function slot(F, step, range = 160) {
  const O = F(0, 0, 0),
    E = [F(1, 0, 0), F(0, 1, 0)].map((p) => p.map((v, k) => v - O[k]));
  if (slots.length > SLOTS - 2) return 0;
  slots.push({ x: O[0], y: O[1], E, step, range });
  return slots.length;
}
let clock = 0;
export const time = () => clock; // seconds since the start, for everything that moves about the stations
export function slide(dt, eye) {
  clock += dt;
  slots.forEach((q, i) => {
    if (Math.hypot(q.x - eye.x, q.y + eye.z) > q.range + 90) return;
    const [u, v, h] = q.step(),
      [e, f] = q.E;
    uniforms.uSlot.value[i + 1].set(u * e[0] + v * f[0], h, -(u * e[1] + v * f[1]));
  });
}
let look, cast, pane;
const moves = `#define SLOTS ${SLOTS}\n`;
export const material = () =>
  (look ??= mat(moves + RAIL_VS, (uniforms.tLamp ? '#define STREET\n' : '') + COMMON + RAIL_FS, uniforms, { side: 2 }));
// how clear glass is laid over the finished picture: its own colour added, what lies behind let through
export const CLEAR = {
  side: 2,
  transparent: true,
  depthWrite: false,
  blending: THREE.CustomBlending,
  blendSrc: THREE.OneFactor,
  blendDst: THREE.OneMinusSrcAlphaFactor,
  blendSrcAlpha: THREE.ZeroFactor,
  blendDstAlpha: THREE.OneFactor,
};
export function show(shape, { shadow = true, order = 0 } = {}) {
  if (!shape.at) return null;
  // glass is drawn a second time, see-through, from the same corners
  const clear = [];
  for (let i = 0; i < shape.i.length; i += 3) {
    const a = shape.i[i] * 4,
      k = shape.k[a];
    if (k === K.glass || k === K.barrier || (k === K.bars && shape.k[a + 1] === 2))
      clear.push(shape.i[i], shape.i[i + 1], shape.i[i + 2]);
  }
  const g = frugal(shape.geometry()),
    m = new THREE.Mesh(g, material());
  m.matrixAutoUpdate = false;
  m.renderOrder = order;
  scene.add(m);
  let s = null,
    p = null;
  if (shadow) {
    cast ??= mat(moves + RAIL_VS, SHADOW_FS, { uSlot: uniforms.uSlot }, { side: 2 });
    s = new THREE.Mesh(g, cast);
    s.matrixAutoUpdate = false;
    shadowScene.add(s);
  }
  if (clear.length) {
    pane ??= mat(moves + RAIL_VS, COMMON + PANE_FS, uniforms, CLEAR);
    const q = new THREE.BufferGeometry();
    for (const k in g.attributes) q.setAttribute(k, g.attributes[k]);
    q.setIndex(clear);
    q.boundingSphere = g.boundingSphere;
    p = new THREE.Mesh(q, pane);
    p.matrixAutoUpdate = false;
    p.renderOrder = 3;
    scene.add(p);
  }
  thin({ a: m, b: s, g }, [0.4, 1.2], true);
  return {
    mesh: m,
    shade: s,
    tris: (g.index.count + clear.length) / 3,
    set visible(on) {
      m.visible = on;
      if (p) p.visible = on;
    },
  };
}
