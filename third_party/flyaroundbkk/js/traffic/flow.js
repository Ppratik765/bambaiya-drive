// Traffic beyond the simulated streets, moved entirely in the vertex shader. Each lane is cut into even slots; vehicle number
// (slot - floor(time)) glides from its slot to the next, so the stream flows for ever without any work here.
import * as THREE from 'three';
import { G, mat, scene, S, GX, GY, cells } from '../engine.js';
import { COMMON } from '../glsl.js';
import { Build } from '../build.js';
import { laneCount } from './net.js';
import { ashore } from './moving.js';
import { ahead, stale, version } from '../sector.js';
import { GRAIN_FS, OVER, RES, uni } from './lights.js';
const GAP = (c) => (c < 0.5 ? 34 : c < 1.5 ? 26 : 17);
// slots of one cell: start x y z and slot number, end x y z and class + lane seed
export function slots(cell) {
  const o = [],
    ox = GX + (cell.cx + 0.5) * S,
    oz = -(GY + (cell.cy + 0.5) * S);
  let lane = cell.cx * 131 + cell.cy * 17;
  for (const L of cell.cars) {
    if (L.c > 4.5) continue;
    const n = L.x.length,
      D = new Float32Array(n);
    for (let i = 1; i < n; i++) D[i] = D[i - 1] + Math.hypot(L.x[i] - L.x[i - 1], L.y[i] - L.y[i - 1]);
    const len = D[n - 1];
    if (len < 9) continue;
    const k = laneCount(L.w, L.c),
      lw = (L.w - 0.8) / k,
      one = (L.f & 2) > 0,
      m = Math.max(1, Math.round(len / GAP(L.c)));
    for (let l = 0; l < k; l++) {
      const d = one || k === 1 ? 1 : l < k * 0.5 ? -1 : 1,
        off = -L.w / 2 + 0.4 + (l + 0.5) * lw,
        seed = Math.abs(Math.sin(++lane * 12.9898) * 43758.5) % 1,
        P = [];
      let a = 0;
      for (let j = 0; j <= m; j++) {
        const s = Math.min(len, (j / m) * len);
        while (a < n - 2 && D[a + 1] < s) a++;
        const q = D[a + 1] - D[a] || 1,
          t = (s - D[a]) / q,
          tx = (L.x[a + 1] - L.x[a]) / q,
          ty = (L.y[a + 1] - L.y[a]) / q;
        P.push([
          ox + L.x[a] + tx * t * q - ty * off,
          (L.h ? L.h[a] + (L.h[a + 1] - L.h[a]) * t : 0) + 0.05,
          oz - (L.y[a] + ty * t * q + tx * off),
        ]);
      }
      if (d < 0) P.reverse();
      for (let j = 0; j < m; j++) o.push(...P[j], j, ...P[j + 1], Math.round(L.c) + seed * 0.998);
    }
  }
  return new Float32Array(o);
}
const MOVE = `
attribute vec4 iA, iB;
uniform vec3 uEye;
uniform float uClock, uDens, uSim, uLights;
float h1(float p) { p = fract(p * .1031); p *= p + 33.33; p *= p + p; return fract(p); }
// position and heading of the vehicle in this slot; false when the slot is empty
bool ride(out vec3 P, out vec3 F, out float id) {
  float c = floor(iB.w), sd = fract(iB.w), gap = max(length(iB.xyz - iA.xyz), 1.);
  float sp = c < .5 ? 21. : c < 1.5 ? 15. : c < 2.5 ? 9. : 7.5;
  sp *= mix(1., c < .5 ? .75 : .55, uDens);
  float T = uClock * sp / gap + sd * 71., f = fract(T);
  id = h1(mod(iA.w - floor(T), 2048.) + sd * 517.);
  F = (iB.xyz - iA.xyz) / gap;
  P = mix(iA.xyz, iB.xyz, f) + F * (fract(id * 91.7) - .5) * gap * .55;
  float load = c < .5 ? .85 : c < 1.5 ? .85 : c < 2.5 ? .92 : c < 3.5 ? .85 : .65;
  return fract(id * 37.3) < load * uDens;
}
`;
const PT_VS = `
uniform vec2 uRes;
varying vec3 vC2;
varying float vS2, vO2;
void main() {
  vec3 P, F;
  float id;
  bool there = ride(P, F, id);
  vec3 to = uEye - P;
  float d = length(to), r = length(to.xz), face = dot(F, to / d);
  // seen from above, headlamps are mostly the bright road in front of them, so they show from the side as well
  float high = smoothstep(.10, .45, to.y / d);
  bool front = face > -.14 * high;
  P += F * (front ? 2.6 : -2.2) + vec3(0., .75, 0.);
  float af = abs(face), k = smoothstep(uSim * .93, uSim * 1.02 + 1., r) * smoothstep(9500., 6500., d);
  float I = front ? (2.8 + 5. * pow(af, 5.)) * mix(smoothstep(-.05, .25, face), 1., high) : 3.4 * smoothstep(.0, .3, af) * (fract(id * 13.) < .25 ? 1.8 : 1.);
  // smaller than a pixel, a lamp fades with its share of it: strings of light from the air, not painted lines
  I *= 1.5 * clamp(pow(900. / d, 1.25), .05, 1.) * k * uLights;
  vC2 = (front ? (fract(id * 7.) < .62 ? vec3(.86, .94, 1.) : vec3(1., .80, .50)) : vec3(1., .045, .016)) * I;
  float px = clamp(1. * uRes.y * 1.3 / d, clamp(uRes.y * mix(.0044, .0034, smoothstep(1200., 3000., d)), 1.8, 5.), 5.);
  vS2 = px;
  vO2 = min(I * .8, 1.);
  gl_PointSize = px;
  gl_Position = !there || I < .004 ? vec4(2., 2., 2., 1.) : projectionMatrix * viewMatrix * vec4(P, 1.);
}`;
const CAR_VS = `
attribute vec3 aC;
varying vec3 vP, vN, vC;
void main() {
  vec3 P, F;
  float id;
  bool there = ride(P, F, id);
  float r = length((uEye - P).xz), k = smoothstep(uSim * .96, uSim * 1.0, r) * smoothstep(2500., 2200., r);
  vec3 R = normalize(vec3(-F.z, 0., F.x)), U = cross(R, F), p = position * k;
  float big = fract(id * 5.7);
  p *= big < .05 ? vec3(2.5, 2.2, 1.4) : big < .28 ? vec3(1.1, 1.24, 1.04) : vec3(1.);
  vP = P + F * p.x + U * p.y + R * p.z;
  vN = F * normal.x + U * normal.y + R * normal.z;
  float q = fract(id * 23.1);
  vec3 c = q < .30 ? vec3(.72) : q < .45 ? vec3(.42) : q < .62 ? vec3(.025) : q < .72 ? vec3(.18) : q < .80 ? vec3(.72, .045, .24)
         : q < .88 ? vec3(.62, .38, .02) : q < .92 ? vec3(.02, .1, .45) : q < .96 ? vec3(.7, .16, .01) : vec3(.33, .015, .015);
  vC = aC.r > .9 ? c : aC;
  gl_Position = !there || k < .02 ? vec4(2., 2., 2., 1.) : projectionMatrix * viewMatrix * vec4(vP, 1.);
}`;
const CAR_FS = `
varying vec3 vP, vN, vC;
void main() { gl_FragColor = vec4(lit(vC, normalize(vN), vP, .35, 0., .05, .9), 1.); }`;
const car = () => {
  const b = new Build();
  b.at(0, 0, 0);
  b.ink([1, 1, 1]).box(0, 0.25, 0, 4.4, 0.68, 1.76, 0.95);
  b.ink([0.02, 0.024, 0.028]).box(-0.25, 0.93, 0, 2.9, 0.46, 1.6, 0.76);
  b.ink([1, 1, 1]).quad(b.P(-1.36, 1.4, 0.6), b.P(0.86, 1.4, 0.6), b.P(0.86, 1.4, -0.6), b.P(-1.36, 1.4, -0.6));
  return b.geo();
};
export const flow = { uClock: { value: 0 }, uDens: { value: 0.8 }, uSim: { value: 600 }, uEye: G.uEye };
const store = new Map();
let pts,
  cars,
  ptAt = null,
  carAt = null,
  carKey = '',
  carVer = -1;
const MAXP = 130000,
  MAXC = 11000;
export function init(few) {
  const u = { ...flow, uLights: uni.uLights, uRes: RES };
  const mk = (n) => {
    const b = new THREE.InstancedInterleavedBuffer(new Float32Array(n * 8), 8).setUsage(THREE.DynamicDrawUsage),
      g = new THREE.InstancedBufferGeometry();
    g.setAttribute('iA', new THREE.InterleavedBufferAttribute(b, 4, 0));
    g.setAttribute('iB', new THREE.InterleavedBufferAttribute(b, 4, 4));
    g.instanceCount = 0;
    return { b, g, n };
  };
  pts = mk(few ? 43000 : MAXP);
  pts.g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(3), 3));
  cars = mk(few ? 5000 : MAXC);
  const T = car();
  for (const a of ['position', 'normal', 'aC']) cars.g.setAttribute(a, T.attributes[a]);
  pts.m = new THREE.Points(pts.g, mat(MOVE + PT_VS, COMMON + GRAIN_FS, u, OVER));
  pts.m.renderOrder = 5;
  cars.m = new THREE.Mesh(cars.g, mat(MOVE + CAR_VS, COMMON + CAR_FS, u, { side: 2 }));
  cars.m.renderOrder = 1;
  for (const o of [pts, cars]) {
    o.m.frustumCulled = false;
    o.m.matrixAutoUpdate = false;
    scene.add(ashore(o.m));
  }
}
export function put(k, a) {
  store.set(k, a);
  ptAt = carAt = null;
}
export function drop(k) {
  if (store.delete(k)) ptAt = carAt = null;
}
// the slots between r0 and R metres from the eye, nearest cells first
function refill(o, eye, R, r0 = 0) {
  let n = 0;
  const L = [];
  for (const [k, a] of store) {
    const [cx, cy] = k.split('_').map(Number),
      d = Math.hypot(GX + (cx + 0.5) * S - eye.x, -(GY + (cy + 0.5) * S) - eye.z);
    if (d < R + S * 0.72) L.push([d, a]);
  }
  L.sort((a, b) => a[0] - b[0]);
  for (const [d, a] of L) {
    if (o === pts && d + S * 0.72 < R) {
      const m = Math.min(a.length / 8, o.n - n);
      o.b.array.set(m * 8 === a.length ? a : a.subarray(0, m * 8), n * 8);
      n += m;
    } else
      for (let i = 0; i < a.length && n < o.n; i += 8) {
        const x = a[i] - eye.x,
          z = a[i + 2] - eye.z,
          q = x * x + z * z;
        if (q > R * R || q < r0 * r0 || !ahead(x, z)) continue;
        for (let j = 0; j < 8; j++) o.b.array[n * 8 + j] = a[i + j];
        n++;
      }
    if (n >= o.n) break;
  }
  o.g.instanceCount = n;
  o.b.clearUpdateRanges();
  o.b.addUpdateRange(0, n * 8);
  o.b.needsUpdate = true;
}
export function update(clock, dens, sim, eye) {
  flow.uClock.value = clock % 86400;
  flow.uDens.value = dens;
  flow.uSim.value = sim;
  const night = uni.uLights.value > 0.02;
  pts.m.visible = night;
  if (night && (!ptAt || ptAt.distanceTo(eye) > 900)) {
    ptAt = eye.clone();
    refill(pts, eye, 9500);
  }
  cars.m.visible = eye.y < 1900;
  // from the pavement the far end of a street is behind everything else, so look less far; and none are needed where the
  // simulation has its own vehicles (the eye may move 180 m before the next refill, and a slot is up to 34 m long)
  const R = eye.y < 40 ? 1300 : 2300,
    key = R + '_' + Math.round(sim / 50);
  if (cars.m.visible && (!carAt || key !== carKey || stale(carVer, 1) || carAt.distanceTo(eye) > 180)) {
    carVer = version();
    carAt = eye.clone();
    carKey = key;
    refill(cars, eye, R, Math.max(0, sim * 0.96 - 240));
  }
}
