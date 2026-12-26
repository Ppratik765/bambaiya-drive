// The ground of the hero district: carriageways, kerbs, pavements, squares, lawns and paint, built from data/hero-ground.json
// (made from the street map and the satellite photographs). Everything is laid in metres, plan x east and y north.
//
//   ready                     promise of the decoded data (null when it could not be had: the photographed ground then stays)
//   inArea(x, y)              is this plan point on the built ground
//   groundY(x, z)             height of the ground in world coordinates: 0 on the road, 0.15 on pavements, more on the canal bridges
//   isRaised(x, z)            pavement, square or lawn rather than road
//   lanes                     the main carriageways: { name, w, lanes, bus, pts, stop }, digitised in the direction of travel
//   sides                     the side streets: { w, pts }
//   signalPhase(i, t)         { state: 0 red 1 amber 2 green, left: seconds } for approach group i (junction * 2 + axis)
//   lampUniforms              { tLamp, uLampAt } for the LAMPLIGHT snippet of shade/ground.js
import * as THREE from 'three';
import earcut from '../../lib/earcut.js';
import { CITY } from '../city.js';
import { G, mat, scene, Q, S as SPAN, GX, GY, frugal, thin } from '../engine.js';
import { ashore } from '../traffic/moving.js';
import { hooks, later, spent } from '../hooks.js';
import { COMMON } from '../shade/common.js';
import { HERO_VS, HERO_FS, MARK_VS, MARK_FS } from '../shade/ground.js';

const v = (x) => ({ value: x });
// Uniforms every ground and road shader reads to make room for the district; engine.js spreads G into each material it makes.
Object.assign(G, {
  uHeroOn: v(0),
  uHeroBox: v(new THREE.Vector4()),
  uHeroP: v(Array.from({ length: 32 }, () => new THREE.Vector2())),
});
// phones and tablets get half the range; the quick test renders (?lite, which loads less) keep it all
export const small = () => Q.near < 2000 && Q.load > 2000;
export const DECK_Y = 6.6; // top of the elevated walkway
export const RAISED = 0.15;
export const lanes = [],
  sides = [];
export let data = null;
let area = [],
  humps = [];

// ---- decoding ----
const open = (a, k = 1 / 20) => {
  const o = new Array(a.length / 2);
  let x = 0,
    y = 0;
  for (let i = 0; i < a.length; i += 2) o[i / 2] = [(x += a[i]) * k, (y += a[i + 1]) * k];
  return o;
};
export const ready = (
  CITY.siam
    ? fetch(new URL('data/hero-ground.json', document.baseURI)).then((r) => (r.ok ? r.json() : null))
    : Promise.resolve(null)
)
  .then((D) => {
    if (!D) return null;
    area = open(D.area);
    humps = D.hump.map(([x, y, t, l, w, h]) => ({ x, y, c: Math.cos(t), s: Math.sin(t), l, w, h }));
    for (const [name, w, n, bus, pts, stop] of D.lane)
      lanes.push({ name, w: w / 10, lanes: n, bus: !!bus, pts: open(pts), stop });
    for (const [w, pts] of D.side) sides.push({ w: w / 10, pts: open(pts) });
    D.walk = D.walk.map((p) => p.map((r) => open(r)));
    D.roof = D.roof.map(([w, l]) => ({ w: w / 10, pts: open(l) }));
    D.stair = D.stair.map((l) => open(l));
    D.wire = D.wire.map((l) => open(l));
    D.track = (D.track || []).map((l) => open(l));
    D.rail = D.rail.map(([k, l]) => [k, open(l)]);
    D.wall = (D.wall || []).map(([k, l]) => [k, open(l)]);
    D.post = D.post.map(([x, y]) => [x / 20, y / 20]);
    D.disc = D.disc.map(([x, y, r]) => [x / 20, y / 20, r / 20]);
    D.props = {};
    for (const k in D.prop) {
      const a = D.prop[k],
        o = (D.props[k] = []);
      for (let i = 0; i < a.length; i += 4)
        o.push({ x: a[i] / 20, y: a[i + 1] / 20, a: (a[i + 2] * Math.PI) / 180, v: a[i + 3] });
    }
    // parked cars: x, y, heading; one in five is a pickup
    for (let i = 0; i < (D.bays || []).length; i += 3) {
      const k = (Math.imul(D.bays[i] ^ (D.bays[i + 1] << 9), 2654435761) >>> 16) % 64;
      (D.props[k % 5 ? 'car' : 'pickup'] ||= []).push({
        x: D.bays[i] / 20,
        y: D.bays[i + 1] / 20,
        a: (D.bays[i + 2] * Math.PI) / 180,
        v: k,
      });
    }
    return (data = D);
  })
  .catch((e) => (console.warn('hero ground', e.message), null));

export function inArea(x, y) {
  let c = false;
  for (let i = 0, j = area.length - 1; i < area.length; j = i++) {
    const [a, b] = area[i],
      [p, q] = area[j];
    if (b > y !== q > y && x < ((p - a) * (y - b)) / (q - b) + a) c = !c;
  }
  return c;
}
// The bridges over the canal are smooth swells of the ground, level across the street, with a bank on either side
// (sorted into squares of 64 m, since nearly every point asked about is nowhere near one)
let squares = null;
const NONE = [];
function around(x, y) {
  if (!squares && humps.length) {
    squares = new Map();
    for (const b of humps) {
      const r = b.l + b.w * 0.5 + 6;
      for (let i = Math.floor((b.x - r) / 64); i <= (b.x + r) / 64; i++)
        for (let j = Math.floor((b.y - r) / 64); j <= (b.y + r) / 64; j++) {
          const k = i * 1000 + j;
          squares.has(k) ? squares.get(k).push(b) : squares.set(k, [b]);
        }
    }
  }
  return squares?.get(Math.floor(x / 64) * 1000 + Math.floor(y / 64)) || NONE;
}
export function swell(x, y) {
  let h = 0;
  for (const b of around(x, y)) {
    const dx = x - b.x,
      dy = y - b.y,
      u = Math.abs(dx * b.c + dy * b.s);
    if (u >= b.l) continue;
    const w = Math.abs(dy * b.c - dx * b.s) - b.w;
    if (w >= 3) continue;
    const k = w > 0 ? 1 - w / 3 : 1;
    h = Math.max(h, b.h * Math.cos((Math.PI * u) / (2 * b.l)) ** 2 * k * k * (3 - 2 * k));
  }
  return h;
}
const nearSwell = (x, y) => around(x, y).some((b) => Math.hypot(x - b.x, y - b.y) < b.l + b.w * 0.5 + 6);

// ---- raised or not, one metre to the square ----
const MX = -264,
  MY = -496,
  MW = 2160,
  MH = 1088;
let raised = null;
export function isRaised(x, z) {
  if (!raised) return false;
  const i = Math.floor(x - MX),
    j = Math.floor(-z - MY);
  return i >= 0 && j >= 0 && i < MW && j < MH && raised[j * MW + i] > 127;
}
export const groundY = (x, z) => (raised ? swell(x, -z) + (isRaised(x, z) ? RAISED : 0) : 0);
const canvas = (w, h) => Object.assign(document.createElement('canvas'), { width: w, height: h });
export { canvas };
function trace(c, rings, k) {
  c.beginPath();
  for (const r of rings) {
    r.forEach(([x, y], i) => c[i ? 'lineTo' : 'moveTo']((x - MX) * k, (y - MY) * k));
    c.closePath();
  }
}

// ---- geometry ----
const SPHERE = new THREE.Sphere(new THREE.Vector3(816, 0, -48), 1300); // the whole district
class Sheet {
  constructor() {
    this.p = [];
    this.n = [];
    this.g = [];
    this.i = [];
  }
  get at() {
    return this.p.length / 3;
  }
  put(x, y, h, nx, ny, nz, a, b, c) {
    this.p.push(x, h, -y);
    this.n.push(nx, ny, nz);
    this.g.push(a, b, c);
  }
  // changes: it will be cut about later, so its corners stay in memory and in this order
  mesh(vs, fs, u, o, order, changes = false) {
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(this.p), 3));
    g.setAttribute('normal', new THREE.BufferAttribute(new Float32Array(this.n), 3));
    g.setAttribute('aG', new THREE.BufferAttribute(new Float32Array(this.g), 3));
    g.setIndex(new THREE.BufferAttribute(new Uint32Array(this.i), 1));
    g.boundingSphere = SPHERE;
    const m = new THREE.Mesh(g, mat(vs, COMMON + fs, u, o));
    m.matrixAutoUpdate = false;
    m.renderOrder = order;
    scene.add(ashore(m)); // flat ground: the river shows the city from below
    if (!changes) m.userData.thin = thin({ a: m, b: null, g: frugal(g) }, [1.2, 3.6]); // b: a mesh for its shadow, if someone adds one
    this.p = this.n = this.g = this.i = null;
    return m;
  }
}
export { Sheet };
// height and slope of the swell at a point; the data cuts the ground there into strips fine enough to follow it
const lift = (x, y) => [swell(x, y), swell(x + 0.4, y) - swell(x - 0.4, y), swell(x, y + 0.4) - swell(x, y - 0.4)];
export function fill(S, rings, kind, base, up = 1, flat = false) {
  const xy = [],
    holes = [];
  rings.forEach((r, i) => {
    if (i) holes.push(xy.length / 2);
    for (const q of r) xy.push(q[0], q[1]);
  });
  const t = earcut(xy, holes),
    hot = !flat && rings[0].some((q) => nearSwell(q[0], q[1])),
    o = S.at,
    put = (x, y) => {
      if (flat) return S.put(x, y, base, 0, up, 0, kind, 0, 0);
      const [h, gx, gy] = hot ? lift(x, y) : [0, 0, 0],
        l = Math.hypot(gx, 0.8, gy);
      S.put(x, y, base + h, -gx / l, 0.8 / l, gy / l, kind, 0, 0);
    };
  for (let i = 0; i < xy.length; i += 2) put(xy[i], xy[i + 1]);
  for (let i = 0; i < t.length; i += 3) {
    const [a, b, c] = [t[i] * 2, t[i + 1] * 2, t[i + 2] * 2],
      ccw = (xy[b] - xy[a]) * (xy[c + 1] - xy[a + 1]) - (xy[b + 1] - xy[a + 1]) * (xy[c] - xy[a]) > 0 === up > 0;
    S.i.push(o + t[i], o + t[i + (ccw ? 1 : 2)], o + t[i + (ccw ? 2 : 1)]);
  }
}
// a line with extra points where the ground swells, plus the mitred left-hand normal and running length at each point
export function walkLine(l, closed = false, step = 2) {
  const p = [];
  for (let i = 0; i < l.length; i++) {
    p.push(l[i]);
    const b = l[i + 1];
    if (!b) break;
    const d = Math.hypot(b[0] - l[i][0], b[1] - l[i][1]),
      n = d > step && nearSwell((b[0] + l[i][0]) / 2, (b[1] + l[i][1]) / 2) ? Math.ceil(d / step) : 1;
    for (let k = 1; k < n; k++) p.push([l[i][0] + ((b[0] - l[i][0]) * k) / n, l[i][1] + ((b[1] - l[i][1]) * k) / n]);
  }
  const o = [];
  let s = 0;
  const N = p.length;
  for (let i = 0; i < N; i++) {
    const a = p[i ? i - 1 : closed ? N - 2 : 0],
      b = p[i],
      c = p[i < N - 1 ? i + 1 : closed ? 1 : N - 1];
    let ax = b[0] - a[0],
      ay = b[1] - a[1],
      bx = c[0] - b[0],
      by = c[1] - b[1];
    const la = Math.hypot(ax, ay) || 1,
      lb = Math.hypot(bx, by) || 1;
    ax /= la;
    ay /= la;
    bx /= lb;
    by /= lb;
    if (i === 0 && !closed) [ax, ay] = [bx, by];
    if (i === N - 1 && !closed) [bx, by] = [ax, ay];
    let mx = -(ay + by),
      my = ax + bx;
    const ml = Math.hypot(mx, my) || 1,
      k = 1 / Math.max(0.5, (mx * -ay + my * ax) / ml);
    if (i) s += la;
    o.push({ x: b[0], y: b[1], nx: (mx / ml) * k, ny: (my / ml) * k, s });
  }
  return o;
}
const same = (l) => l.length > 3 && l[0][0] === l[l.length - 1][0] && l[0][1] === l[l.length - 1][1];

// kerbs: a face to the road and a top; along water a wider coping with a back to it
function kerb(S, paint, line) {
  const L = walkLine(line, same(line)),
    cope = paint === 5,
    edge = paint === 4,
    base = edge ? RAISED - 0.02 : cope ? -1 : -0.03,
    top = cope ? 0.42 : edge ? 0.24 : 0.17,
    wide = cope ? 0.32 : edge ? 0.12 : 0.2,
    kind = cope ? 21 : 20,
    o = S.at,
    K = cope ? 6 : 4;
  for (const q of L) {
    const h = swell(q.x, q.y),
      X = q.x + q.nx * wide,
      Y = q.y + q.ny * wide;
    S.put(q.x, q.y, base + h, -q.nx, 0, q.ny, kind, q.s, paint);
    S.put(q.x, q.y, top + h, -q.nx, 0, q.ny, kind, q.s, paint);
    S.put(q.x, q.y, top + h, 0, 1, 0, kind, q.s, paint);
    S.put(X, Y, top + h, 0, 1, 0, kind, q.s, paint);
    if (cope) {
      S.put(X, Y, top + h, q.nx, 0, -q.ny, kind, q.s, paint);
      S.put(X, Y, h, q.nx, 0, -q.ny, kind, q.s, paint);
    }
  }
  for (let i = 0; i + 1 < L.length; i++)
    for (let k = 0; k < K; k += 2) {
      const a = o + i * K + k,
        b = a + K;
      S.i.push(a, b, b + 1, a, b + 1, a + 1);
    }
}
// parapets, side walls and undersides of the bridges
function bridge(S, b) {
  const n = Math.ceil(b.l / 1.6),
    P = (u, w) => [b.x + b.c * u - b.s * w, b.y + b.s * u + b.c * w],
    wall = b.h > 0.5 ? 1.05 : 0.5;
  for (const sg of [1, -1]) {
    const w0 = sg * b.w,
      w1 = sg * (b.w + 0.28),
      nx = -b.s * sg,
      ny = b.c * sg,
      o = S.at;
    for (let i = -n; i <= n; i++) {
      const u = (i / n) * b.l * 0.94,
        [x, y] = P(u, w0),
        [X, Y] = P(u, w1),
        h = swell(x, y),
        t = h + 0.15 + wall;
      S.put(x, y, h, -nx, 0, ny, 22, u, 0);
      S.put(x, y, t, -nx, 0, ny, 22, u, 0);
      S.put(x, y, t, 0, 1, 0, 22, u, 0);
      S.put(X, Y, t, 0, 1, 0, 22, u, 0);
      S.put(X, Y, t, nx, 0, -ny, 22, u, 0);
      S.put(X, Y, Math.max(-0.2, h - 1.3), nx, 0, -ny, 22, u, 0);
      S.put(X, Y, Math.max(-0.2, h - 1.3), 0, -1, 0, 22, u, 0);
      const [cx, cy] = P(u, 0);
      S.put(cx, cy, Math.max(-0.2, h - 1.3), 0, -1, 0, 22, u, 0);
    }
    for (let i = 0; i < 2 * n; i++)
      for (let k = 0; k < 8; k += 2) {
        const a = o + i * 8 + k,
          c = a + 8;
        S.i.push(a, c, c + 1, a, c + 1, a + 1);
      }
  }
}

// ---- paint, tar and dirt ----
class Marks {
  constructor() {
    this.p = [];
    this.n = [];
    this.r = [];
    this.i = [];
  }
  ribbon(line, hw, kind, v = 0, side = 0, high = 0, s0 = 0) {
    const L = walkLine(line, same(line), 2.5),
      o = this.p.length / 3;
    for (const q of L) {
      const x = q.x + q.nx * side,
        y = q.y + q.ny * side,
        h = swell(x, y) + high;
      for (const u of [1, -1]) {
        this.p.push(x, h, -y);
        this.n.push(q.nx, -q.ny, hw);
        this.r.push(u, q.s + s0, kind, v);
      }
    }
    for (let i = 0; i + 1 < L.length; i++) {
      const a = o + i * 2;
      this.i.push(a, a + 1, a + 3, a, a + 3, a + 2);
    }
  }
  // a flat stamp l long (along angle t) and w wide; uv = [u at left, u at right, v at back, v at front]
  stamp(x, y, t, l, w, kind, v = 0, uv = null, high = 0) {
    const c = Math.cos(t),
      s = Math.sin(t),
      o = this.p.length / 3,
      n = Math.abs(l) > 5 && nearSwell(x, y) ? 6 : 1;
    for (let i = 0; i <= n; i++)
      for (const b of [0.5, -0.5]) {
        const a = i / n - 0.5,
          X = x + c * a * l - s * b * w,
          Y = y + s * a * l + c * b * w;
        this.p.push(X, swell(X, Y) + high, -Y);
        this.n.push(0, 0, 0);
        if (uv) this.r.push(b > 0 ? uv[0] : uv[1], uv[2] + (uv[3] - uv[2]) * (i / n), kind, v);
        else this.r.push(a * l, b * w, kind, v);
      }
    for (let i = 0; i < n; i++) {
      const a = o + i * 2;
      this.i.push(a, a + 1, a + 3, a, a + 3, a + 2);
    }
  }
  field(ring, kind) {
    const f = ring.flat(),
      o = this.p.length / 3;
    for (const [x, y] of ring) {
      this.p.push(x, 0, -y);
      this.n.push(0, 0, 0);
      this.r.push(0, 0, kind, 0);
    }
    for (const i of earcut(f)) this.i.push(o + i);
  }
  mesh(u) {
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(this.p), 3));
    g.setAttribute('aN', new THREE.BufferAttribute(new Float32Array(this.n), 3));
    g.setAttribute('aR', new THREE.BufferAttribute(new Float32Array(this.r), 4));
    g.setIndex(new THREE.BufferAttribute(new Uint32Array(this.i), 1));
    g.boundingSphere = SPHERE;
    const m = new THREE.Mesh(
      g,
      mat(MARK_VS, COMMON + MARK_FS, u, {
        side: 2,
        blending: THREE.CustomBlending,
        blendSrc: THREE.OneFactor,
        blendDst: THREE.OneMinusSrcAlphaFactor,
        blendEquation: THREE.AddEquation,
        depthWrite: false,
        polygonOffset: true,
        polygonOffsetFactor: -1,
        polygonOffsetUnits: -4,
      }),
    );
    m.matrixAutoUpdate = false;
    m.renderOrder = -4.4;
    scene.add(ashore(m));
    frugal(g, true);
    this.p = this.n = this.r = this.i = null;
    return m;
  }
}
// Arrows, lettering, covers and grates on one sheet of 8 x 2 cells, each 128 x 256: red is how solid, green how bright
const CELL = (i) => {
  const c = i % 8,
    r = Math.floor(i / 8);
  return [c / 8 + 0.004, (c + 1) / 8 - 0.004, 1 - (r + 1) / 2 + 0.004, 1 - r / 2 - 0.004];
};
function atlas() {
  const W = 1024,
    H = 512,
    cv = canvas(W, H),
    c = cv.getContext('2d');
  c.fillStyle = '#000';
  c.fillRect(0, 0, W, H);
  c.textAlign = 'center';
  c.textBaseline = 'middle';
  const at = (i, f) => {
      c.save();
      c.beginPath();
      c.rect((i % 8) * 128, Math.floor(i / 8) * 256, 128, 256);
      c.clip();
      c.translate((i % 8) * 128 + 64, Math.floor(i / 8) * 256 + 128);
      f();
      c.restore();
    },
    head = (x, y, a, s = 1) => {
      c.save();
      c.translate(x, y);
      c.rotate(a);
      c.beginPath();
      c.moveTo(0, -46 * s);
      c.lineTo(26 * s, 14 * s);
      c.lineTo(-26 * s, 14 * s);
      c.fill();
      c.restore();
    },
    // letters stretched along the street, as drivers see them foreshortened
    text = (t, y, w, h, bold = 700) => {
      c.save();
      c.font = `${bold} 60px Kanit, "Noto Sans Thai", sans-serif`;
      const m = c.measureText(t).width;
      c.translate(0, y);
      c.scale(w / m, h / 60);
      c.fillText(t, 0, 4);
      c.restore();
    };
  c.fillStyle = c.strokeStyle = '#f00';
  at(0, () => {
    c.fillRect(-9, -60, 18, 175);
    head(0, -64, 0);
  });
  at(1, () => {
    c.fillRect(-9, -10, 18, 125);
    c.fillRect(-9, -18, 40, 22);
    head(38, -7, Math.PI / 2, 0.75);
  });
  at(2, () => {
    c.fillRect(-1, -60, 18, 175);
    head(8, -64, 0, 0.9);
    c.fillRect(-30, 8, 34, 20);
    head(-30, 18, -Math.PI / 2, 0.62);
  });
  at(3, () => {
    text('รถ', -86, 60, 70);
    text('ประจำทาง', -18, 118, 62);
    text('BUS', 48, 92, 66);
    text('LANE', 102, 100, 52);
  });
  at(4, () => {
    text('ลด', -58, 74, 110);
    text('ความเร็ว', 58, 116, 110);
  });
  at(5, () => {
    text('เขต', -58, 84, 110);
    text('โรงเรียน', 58, 116, 110);
  });
  at(6, () => text('หยุด', 0, 108, 190));
  at(7, () => {
    text('40', -40, 100, 150);
    c.lineWidth = 9;
  });
  const iron = (g) => (c.fillStyle = c.strokeStyle = `rgb(255,${g},0)`);
  at(8, () => {
    // round cover: rim, chequer, keyholes. Two to a cell.
    for (const y of [-64, 64]) {
      iron(30);
      c.beginPath();
      c.arc(0, y, 58, 0, 7);
      c.fill();
      iron(150);
      c.beginPath();
      c.arc(0, y, 52, 0, 7);
      c.fill();
      iron(70);
      c.lineWidth = 3;
      for (let r = 12; r < 52; r += 10) {
        c.beginPath();
        c.arc(0, y, r, 0, 7);
        c.stroke();
      }
      for (let a = 0; a < 16; a++) {
        c.beginPath();
        c.moveTo(Math.cos(a * 0.3927) * 12, y + Math.sin(a * 0.3927) * 12);
        c.lineTo(Math.cos(a * 0.3927) * 50, y + Math.sin(a * 0.3927) * 50);
        c.stroke();
      }
    }
  });
  at(9, () => {
    // drain grate
    iron(120);
    c.fillRect(-60, -124, 120, 248);
    iron(0);
    for (let y = -112; y < 116; y += 19) (c.fillRect(-50, y, 46, 10), c.fillRect(6, y, 46, 10));
  });
  at(10, () => {
    // square covers of the telephone company, two leaves
    iron(20);
    c.fillRect(-62, -126, 124, 252);
    iron(170);
    c.fillRect(-56, -120, 112, 116);
    c.fillRect(-56, 4, 112, 116);
    iron(110);
    for (let y = -114; y < 118; y += 12) for (let x = -50; x < 54; x += 12) c.fillRect(x + ((y / 12) & 1 ? 3 : 0), y, 6, 4);
  });
  const t = new THREE.CanvasTexture(cv);
  t.anisotropy = 8;
  t.generateMipmaps = true;
  t.minFilter = THREE.LinearMipmapLinearFilter;
  return spent(t);
}
export const rng = (s) => () => {
  s = (s + 0x6d2b79f5) | 0;
  let t = Math.imul(s ^ (s >>> 15), 1 | s);
  t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
  return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
};
// point s metres along a line and d to its left, with the heading
export function along(pts, s, d = 0) {
  for (let i = 0; i + 1 < pts.length; i++) {
    const [ax, ay] = pts[i],
      [bx, by] = pts[i + 1],
      l = Math.hypot(bx - ax, by - ay);
    if (s <= l || i + 2 === pts.length) {
      const t = Math.atan2(by - ay, bx - ax),
        k = l ? Math.min(s, l) / l : 0;
      return [ax + (bx - ax) * k - Math.sin(t) * d, ay + (by - ay) * k + Math.cos(t) * d, t];
    }
    s -= l;
  }
  return [0, 0, 0];
}
export const lengthOf = (pts) => pts.reduce((a, p, i) => (i ? a + Math.hypot(p[0] - pts[i - 1][0], p[1] - pts[i - 1][1]) : 0), 0);
const part = (pts, a, b) => {
  const o = [along(pts, a).slice(0, 2)];
  let s = 0;
  for (let i = 1; i < pts.length; i++) {
    s += Math.hypot(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1]);
    if (s > a && s < b) o.push(pts[i]);
  }
  o.push(along(pts, b).slice(0, 2));
  return o;
};
// wear that no map records: trenches cut and filled, seams, covers, drains, drips
function weather(M, D) {
  const r = rng(71),
    streets = [
      ...lanes.map((l) => [l.pts, l.w, l.lanes]),
      ...sides.filter((s) => s.w > 4.8).map((s) => [s.pts, s.w, s.w > 6 ? 2 : 1]),
    ];
  for (const [pts, w, n] of streets) {
    const len = lengthOf(pts),
      lw = (w - 0.8) / n;
    for (let s = 6 + r() * 20; s < len - 8; s += 16 + r() * 46) {
      const l = r() < 0.3 ? 0.9 + r() * 1.2 : 3 + r() * 13,
        wd = l < 2.2 ? w * (0.4 + r() * 0.55) : 0.8 + r() * (lw - 0.6),
        [x, y, t] = along(
          pts,
          s,
          l < 2.2 ? (r() - 0.5) * (w - wd) * 0.9 : (Math.floor(r() * n) + 0.5 - n / 2) * lw + (r() - 0.5),
        );
      M.stamp(x, y, t, l, wd, 12, Math.floor(r() * 7.99) + Math.min(0.99, l / 100), [0, 1, 0, 1]);
    }
    for (let k = 1; k < n; k++) if (r() < 0.8) M.ribbon(pts, 0.03, 14, 0, -w / 2 + 0.4 + k * lw + 0.2 + r() * 0.1);
    for (let s = r() * 30; s < len; s += 14 + r() * 50) {
      const a = along(pts, s, w / 2 - 0.3),
        b = along(pts, s, -w / 2 + 0.3);
      M.ribbon([a, b], 0.028, 14);
    }
    for (let s = r() * 9; s < len; s += 5 + r() * 14) {
      const [x, y, t] = along(pts, s, (Math.floor(r() * n) + 0.5 - n / 2) * lw + (r() - 0.5) * 0.5),
        q = 0.3 + r() * 1.2;
      M.stamp(x, y, t + r() * 6, q * (1 + r()), q, 16, 0.25 + r() * 0.4, [0, 1, 0, 1]);
    }
    for (let s = 8 + r() * 20; s < len - 4; s += 17 + r() * 24) {
      const [x, y, t] = along(pts, s, (Math.floor(r() * n) + 0.5 - n / 2) * lw + (r() - 0.5) * 1.4),
        sq = r() < 0.3,
        [u0, u1, v0, v1] = CELL(sq ? 10 : 8);
      if (sq) M.stamp(x, y, t, 1.5, 0.75, 13, 0, [u0, u1, v0, v1]);
      else M.stamp(x, y, t, 0.76, 0.76, 13, 0, [u0, u1, v0, (v0 + v1) / 2]);
    }
  }
  const [u0, u1, v0, v1] = CELL(9);
  for (const [paint, l] of D.kerb) {
    if (paint !== 1 && paint !== 2 && paint !== 0) continue;
    const pts = l.open,
      len = lengthOf(pts);
    if (len > 4) M.ribbon(pts, 0.5, 15, 0, -0.5);
    if (paint)
      for (let s = 4 + r() * 8; s < len - 2; s += 11 + r() * 5) {
        const [x, y, t] = along(pts, s, -0.24);
        M.stamp(x, y, t, 0.82, 0.4, 13, 0, [u0, u1, v0, v1]);
      }
  }
}
function paint(M, D) {
  const wide = (k) => k === 11 || k === 10;
  for (const wear of [true, false])
    for (const [k, w, l, n = 0] of D.line) {
      if ((k === 11) !== wear) continue;
      const pts = open(l);
      if (k === 8) {
        M.field(pts, 8);
        M.ribbon([...pts, pts[0]], 0.1, 2);
      } else M.ribbon(pts, w / 200 || 0.06, k, n, 0, k === 9 ? RAISED : 0);
      if (wide(k)) continue;
    }
  for (const [k, X, Y, deg, l, w, i] of D.stamp) {
    const x = X / 20,
      y = Y / 20,
      t = (deg * Math.PI) / 180;
    if (k === 5) {
      const c = Math.cos(t),
        s = Math.sin(t),
        h = w / 20;
      M.ribbon(
        [
          [x - s * h, y + c * h],
          [x + s * h, y - c * h],
        ],
        l / 20,
        5,
      );
    } else if (k === 6) M.stamp(x, y, t, l / 10, w / 10, 6, 0, CELL(i));
    else if (k === 7) M.stamp(x, y, t, l / 10, w / 10, 7, 0, CELL(i + 3));
    else M.stamp(x, y, t, l / 10, w / 10, k);
  }
}

// ---- lamplight and shade, baked into one map ----
const LK = 1 / 1.5,
  LW = Math.round(MW * LK),
  LH = Math.round(MH * LK);
export const lampUniforms = { tLamp: v(null), uLampAt: v(new THREE.Vector4(MX, -(MY + MH), 1 / MW, 1 / MH)) };
lampUniforms.tLamp.value = (() => {
  const t = new THREE.DataTexture(new Uint8Array([0, 0, 0, 255]), 1, 1);
  t.needsUpdate = true;
  return t;
})();
// the lamps of the streets, also for the map of what they shed on the walls (glow.js)
export const pools = [];
// ... and the lit shop fronts, x0, y0, x1, y1, how bright, one after the other; null until the map below is baked
let shops = null;
export const fronts = () => shops;
// more light on the ground: plan x, y, radius in metres, linear colour (about 1 to 8 under the lamp). Call before the map is baked.
export const addPool = (x, y, r, c) => pools.push([x, y, r, c]);
function sprite(col, f) {
  const cv = canvas(64, 64),
    c = cv.getContext('2d'),
    d = c.createImageData(64, 64);
  for (let j = 0; j < 64; j++)
    for (let i = 0; i < 64; i++) {
      const k = f((i - 31.5) / 32, (j - 31.5) / 32),
        o = (j * 64 + i) * 4;
      for (let q = 0; q < 3; q++) d.data[o + q] = Math.min(255, col[q] * 255);
      d.data[o + 3] = Math.max(0, Math.min(1, k)) * 255;
    }
  c.putImageData(d, 0, 0);
  return cv;
}
function bake(D, foot) {
  const cv = canvas(LW, LH),
    c = cv.getContext('2d', { willReadFrequently: true });
  c.fillStyle = '#000';
  c.fillRect(0, 0, LW, LH);
  c.globalCompositeOperation = 'lighter';
  const cache = new Map(),
    pool = (r, r2) => Math.max(0, (1 - r2) ** 2) * (0.35 + 0.65 * Math.exp(-r2 * 5));
  // the plan is drawn with north up as it lies in memory: row 0 is the south edge
  for (const [x, y, r, col] of pools) {
    const k = Math.max(...col),
      key = col.map((q) => Math.round((q / k) * 12)).join();
    if (!cache.has(key))
      cache.set(
        key,
        sprite(
          col.map((q) => q / k),
          (a, b) => pool(0, a * a + b * b),
        ),
      );
    c.globalAlpha = Math.min(1, k / 8);
    c.drawImage(cache.get(key), (x - r - MX) * LK, (y - r - MY) * LK, 2 * r * LK, 2 * r * LK);
  }
  const SHOP = [
    [1, 0.84, 0.62],
    [0.9, 0.95, 1],
    [1, 0.72, 0.42],
    [0.75, 0.95, 1],
    [1, 0.62, 0.78],
  ].map((q) =>
    sprite(
      q,
      (a, b) => Math.min(1, (1 - Math.abs(a)) * 6) * Math.max(0, 1 - Math.max(0, b + 0.6) / 1.6) ** 2 * (b < -0.6 ? 0 : 1),
    ),
  );
  const f = (shops = D.front);
  for (let i = 0; i < f.length; i += 5) {
    const [ax, ay, bx, by, k] = f.slice(i, i + 5),
      l = Math.hypot(bx - ax, by - ay),
      t = Math.atan2(by - ay, bx - ax);
    c.save();
    c.translate((ax - MX) * LK, (ay - MY) * LK);
    c.rotate(t);
    // outside is to the right of the wall
    for (let s = 0; s < l; s += 9) {
      const n = Math.min(9, l - s),
        q = (Math.imul(i + s, 2654435761) >>> 24) / 255;
      c.globalAlpha = Math.min(1, (0.06 + 0.1 * k) * (0.3 + 1.1 * q));
      c.save();
      c.scale(1, -1);
      c.drawImage(SHOP[Math.floor(q * 4.99)], s * LK, -2 * LK, n * LK, (7 + 2 * k) * LK);
      c.restore();
    }
    c.restore();
  }
  c.globalAlpha = 0.16;
  c.fillStyle = '#ffd9a8';
  for (const w of D.walk) {
    trace(c, w, LK);
    c.fill('evenodd');
  }
  const light = c.getImageData(0, 0, LW, LH).data;
  // shade: walls hide half the sky from the ground at their feet, the railway and the walkway most of it from what lies below
  c.globalCompositeOperation = 'source-over';
  c.globalAlpha = 1;
  c.fillStyle = '#000';
  c.fillRect(0, 0, LW, LH);
  c.fillStyle = c.strokeStyle = '#f00';
  for (const r of foot) {
    trace(c, [r], LK);
    c.fill();
  }
  c.globalCompositeOperation = 'lighter';
  c.fillStyle = c.strokeStyle = '#0f0';
  for (const w of D.walk) {
    trace(c, w, LK);
    c.fill('evenodd');
  }
  c.lineWidth = 9 * LK;
  for (const l of D.track) {
    c.beginPath();
    l.forEach(([x, y], i) => c[i ? 'lineTo' : 'moveTo']((x - MX) * LK, (y - MY) * LK));
    c.stroke();
  }
  const s = c.getImageData(0, 0, LW, LH).data,
    blur = (ch, r) => {
      let a = new Float32Array(LW * LH),
        b = new Float32Array(LW * LH);
      for (let i = 0; i < a.length; i++) a[i] = s[i * 4 + ch] / 255;
      for (let k = 0; k < 2; k++) {
        for (const [n, m, sn, sm] of [
          [LH, LW, LW, 1],
          [LW, LH, 1, LW],
        ]) {
          for (let j = 0; j < n; j++) {
            let q = 0;
            const o = j * sn;
            for (let i = -r; i < m; i++) {
              if (i + r < m) q += a[o + (i + r) * sm];
              if (i - r - 1 >= 0) q -= a[o + (i - r - 1) * sm];
              if (i >= 0) b[o + i * sm] = q / (2 * r + 1);
            }
          }
          [a, b] = [b, a];
        }
      }
      return a;
    };
  const wall = blur(0, 4),
    roof = blur(1, 1),
    o = new Uint8Array(LW * LH * 4);
  // written north edge first, so that v runs with z
  for (let j = 0; j < LH; j++)
    for (let i = 0; i < LW; i++) {
      const a = (j * LW + i) * 4,
        b = ((LH - 1 - j) * LW + i) * 4;
      o[b] = light[a];
      o[b + 1] = light[a + 1];
      o[b + 2] = light[a + 2];
      o[b + 3] = 255 * (1 - 0.72 * wall[a / 4]) * (1 - 0.62 * roof[a / 4]);
    }
  const t = new THREE.DataTexture(o, LW, LH);
  t.minFilter = THREE.LinearMipmapLinearFilter;
  t.magFilter = THREE.LinearFilter;
  t.generateMipmaps = true;
  t.onUpdate = () => (t.image.data = null); // the card has it
  t.needsUpdate = true;
  lampUniforms.tLamp.value = t;
}

// ---- signals ----
const CYCLE = 84;
export function signalPhase(i, t) {
  const j = i >> 1,
    u = (t + j * 17 + (i & 1 ? 0 : CYCLE / 2)) % CYCLE,
    go = CYCLE / 2 - 6;
  return u < go ? { state: 2, left: go - u } : u < go + 3 ? { state: 1, left: go + 3 - u } : { state: 0, left: CYCLE - u };
}

// ---- traffic ----
// The streets a cell hands to the traffic get the lane counts painted here (width such that its lanes of 3.25 m come out right,
// and the count itself as L.n), and follow the ground over the canal bridges.
function guideTraffic(cell) {
  const ox = GX + (cell.cx + 0.5) * SPAN,
    oy = GY + (cell.cy + 0.5) * SPAN;
  for (const L of cell.cars) {
    if (L.c > 4.5 || L.h?.some((h) => h > 2)) continue;
    const m = L.x.length >> 1,
      a = Math.max(0, m - 1),
      x = (L.x[a] + L.x[m]) / 2 + ox,
      y = (L.y[a] + L.y[m]) / 2 + oy;
    if (!inArea(x, y)) continue;
    const ux = L.x[m] - L.x[a],
      uy = L.y[m] - L.y[a],
      ul = Math.hypot(ux, uy) || 1;
    let near = 5,
      lane = null;
    for (const q of lanes)
      for (let i = 0; i + 1 < q.pts.length; i++) {
        const [ax, ay] = q.pts[i],
          dx = q.pts[i + 1][0] - ax,
          dy = q.pts[i + 1][1] - ay,
          l = Math.hypot(dx, dy) || 1,
          t = Math.max(0, Math.min(1, ((x - ax) * dx + (y - ay) * dy) / (l * l))),
          d = Math.hypot(ax + dx * t - x, ay + dy * t - y);
        if (d < near && (ux * dx + uy * dy) / (ul * l) > 0.9) {
          near = d;
          lane = q;
        }
      }
    if (lane) {
      L.n = lane.lanes;
      L.w = Math.max(lane.w, lane.lanes * 3.25 + 0.81);
    }
    const X = [],
      Y = [],
      H = [];
    for (let i = 0; i < L.x.length; i++) {
      const d = i ? Math.hypot(L.x[i] - L.x[i - 1], L.y[i] - L.y[i - 1]) : 0,
        n = i && nearSwell((L.x[i] + L.x[i - 1]) / 2 + ox, (L.y[i] + L.y[i - 1]) / 2 + oy) ? Math.ceil(d / 3) : 1;
      for (let k = i ? 1 : n; k <= n; k++) {
        const t = k / n,
          px = i ? L.x[i - 1] + (L.x[i] - L.x[i - 1]) * t : L.x[0],
          py = i ? L.y[i - 1] + (L.y[i] - L.y[i - 1]) * t : L.y[0];
        X.push(px);
        Y.push(py);
        H.push(swell(px + ox, py + oy));
      }
    }
    if (H.some((h) => h > 0.02)) [L.x, L.y, L.h] = [X, Y, H].map((q) => Float32Array.from(q));
  }
}

// ---- building it all ----
const meshes = [];
export let built = false;
export async function init({ still }) {
  const D = await ready;
  if (!D) return false;
  hooks.groundY = groundY; // for anything that walks, drives or stands here
  hooks.cell.unshift(guideTraffic);
  const less = small();
  const S = new Sheet(),
    M = new Marks();
  for (const r of D.under) {
    const k = r.map((q) => open(q));
    later(() => fill(S, k, 10, -0.035));
  }
  const LEVEL = new Set([0, 1, 2, 3]),
    polys = D.ground.map(([k, ...r]) => [k, r.map((q) => open(q))]);
  for (let i = 0; i < polys.length; i += 30)
    later(() => {
      for (const [k, r] of polys.slice(i, i + 30)) fill(S, r, k, LEVEL.has(k) ? 0 : RAISED);
    });
  for (const k of D.kerb) k[1].open = open(k[1]);
  for (let i = 0; i < D.kerb.length; i += 90)
    later(() => {
      for (const [k, l] of D.kerb.slice(i, i + 90)) kerb(S, k, l.open);
    });
  later(() => humps.forEach((b) => bridge(S, b)));
  later(() => {
    const cv = canvas(MW, MH),
      c = cv.getContext('2d', { willReadFrequently: true });
    c.fillStyle = '#fff';
    for (const [k, r] of polys)
      if (!LEVEL.has(k)) {
        trace(c, r, 1);
        c.fill('evenodd');
      }
    const d = c.getImageData(0, 0, MW, MH).data;
    raised = new Uint8Array(MW * MH);
    for (let i = 0; i < raised.length; i++) raised[i] = d[i * 4 + 3];
    cv.width = cv.height = 0;
  });
  if (!less) later(() => weather(M, D));
  later(() => paint(M, D));
  const grid = v(new THREE.Vector2(Math.cos(D.grid), Math.sin(D.grid)));
  let letters = null;
  later(() => (letters = atlas()));
  later(() => meshes.push(S.mesh(HERO_VS, HERO_FS, { ...lampUniforms, uGrid: grid }, { side: 2 }, -4.6)));
  later(() => {
    const pxl = v(0.001);
    const m = M.mesh({ ...lampUniforms, tMark: v(letters), uPxl: pxl });
    m.onBeforeRender = (r, sc, cam) =>
      (pxl.value = (2 * Math.tan((cam.fov * Math.PI) / 360)) / (r.getRenderTarget()?.height || innerHeight));
    meshes.push(m);
    const P = G.uHeroP.value;
    let a = 1e9,
      b = 1e9,
      c = -1e9,
      d = -1e9;
    for (let i = 0; i < 32; i++) {
      const [x, y] = area[Math.min(i, area.length - 1)];
      P[i].set(x, -y);
      a = Math.min(a, x);
      b = Math.min(b, -y);
      c = Math.max(c, x);
      d = Math.max(d, -y);
    }
    G.uHeroBox.value.set(a, b, c, d);
    G.uHeroOn.value = 1;
    built = true;
  });
  return true;
}
// Call once every part has named its lights with addPool()
export async function bakeLight() {
  if (!data) return;
  const foot = [];
  await fetch(new URL('data/hero.json', document.baseURI))
    .then((r) => r.json())
    .then((B) => {
      for (const b of Object.values(B.blocks).flat()) if (Array.isArray(b[5]?.[0])) foot.push(open(b[5][0], 0.1));
    })
    .catch(() => {});
  later(() => bake(data, foot));
}
export function update(dt, eye) {
  if (!built) return;
  const d = Math.max(Math.abs(eye.x - 814) - 1076, Math.abs(eye.z + 30) - 540, 0);
  meshes[1].visible = Math.hypot(d, eye.y) < 2200;
}
