// Life of the lakes: fountains, swan boats on their rounds, monitor lizards, and the mist that lies on the water at dawn.
import * as THREE from 'three';
import * as E from '../../engine.js';
import { COMMON } from '../../shade/common.js';
import { S, PI, cos, sin, hypot, max, min, sqrt } from './make.js';
import { limb } from '../bridges/figures.js';
import { lizard } from './pavilions.js';
import { LANDING } from './works.js';
import { Copies, K } from './skin.js';
import { model, wet, shore } from './furniture.js';
import { dice } from './lay.js';
import { maps, BOX } from './ground.js';
const LEVEL = -1.6; // the water
const clear = { transparent: true, depthWrite: false, blending: THREE.CustomBlending, blendSrc: THREE.SrcAlphaFactor, blendDst: THREE.OneMinusSrcAlphaFactor, blendSrcAlpha: THREE.ZeroFactor, blendDstAlpha: THREE.OneFactor }; // prettier-ignore
const instanced = (verts, index, data, n = 4) => {
  const g = new THREE.InstancedBufferGeometry();
  g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(verts), 3));
  g.setIndex(index);
  g.setAttribute('iJ', new THREE.InstancedBufferAttribute(new Float32Array(data), n));
  g.instanceCount = data.length / n;
  g.boundingSphere = new THREE.Sphere(new THREE.Vector3(1180, 0, 1560), 700);
  return g;
};
// ---- fountains: [x, y, height of the middle jet, radius of the ring, jets in the ring, their height] ----
const FOUNTAINS = [
  [960.4, -1221, 12, 5, 14, 4.2],
  [966.4, -1420, 12, 5, 14, 4.2],
  [1161.7, -1608.4, 5.5, 2.4, 9, 2.2],
  [1318.4, -1627.4, 3, 0, 0, 0],
  [1332, -1904, 5, 2.2, 8, 2],
  ...[-9, 0, 9].map((u) => [714 + 0.923 * u, -1625 + 0.385 * u, 2.6, 0, 0, 0]), // the pool of the forecourt
];
const JET_VS = `
attribute vec4 iJ;  // east, north, height, which way it leans (> 9: straight up)
varying vec4 vJ;    // across -1..1, metres up, height, seed
varying vec3 vP;
uniform float uTime;
void main() {
  float s = fract(iJ.x * .37 + iJ.y * .71), H = iJ.z * (.93 + .07 * sin(uTime * 1.3 + s * 40.)), u = position.x, v = position.y;
  vec3 o = vec3(iJ.x, ${LEVEL}, -iJ.y);
  bool up = iJ.w > 9.;
  // the ring's jets fly in arcs towards the middle
  float R = H * .85, t = v;
  vec3 p = o + (up ? vec3(0., v * H * 1.05, 0.) : vec3(cos(iJ.w) * R * t, 4. * H * t * (1. - t), -sin(iJ.w) * R * t));
  vec2 to = normalize(cameraPosition.xz - o.xz), r = vec2(to.y, -to.x);
  float w = up ? .10 + .075 * H * v : .07 + .16 * v;
  vJ = vec4(u, up ? v * H * 1.05 : v * H * .9, H, s);
  vP = p + vec3(r.x, 0., r.y) * u * w;
  gl_Position = projectionMatrix * viewMatrix * vec4(vP, 1.);
}
`;
const JET_FS = `
varying vec4 vJ;
varying vec3 vP;
void main() {
  float u = vJ.x, y = vJ.y, H = vJ.z, k = y / H, W = .10 + .075 * y, fine = 1. - smoothstep(.05, .25, length(uCam - vP) * .0011);
  vec4 c = ns(vec2(u * W * 1.9 + vJ.w * 7.7, y * .28 - uTime * 1.25)), e = ns(vec2(u * W * 1.4 + vJ.w * 5.3, y * .4 + uTime * .8));
  float rope = exp(-pow(u / mix(.55, .36, k), 2.)), thread = mix(.55, smoothstep(.34, .70, c.g * .65 + c.b * .35), fine), drops = mix(.4, smoothstep(.52, .70, e.r * .5 + e.a * .5), fine);
  float al = clamp(rope * mix(1., thread * 1.3, smoothstep(.1, .8, k)) * smoothstep(1.02, .8, k) * .8 + exp(-u * u * 2.4) * drops * (.25 + .5 * k) * smoothstep(1.04, .7, k), 0., 1.) *
             (1. - smoothstep(.7, 1., abs(u)));
  float sun = max(dot(normalize(vP - uCam), uSun), 0.);
  vec3 col = (uSkyCol * .85 + uSunCol * (.22 + .5 * pow(sun, 6.)) * shadow(vP, vec3(0., 1., 0.))) * vec3(.95, .98, 1.);
  col += uNight * vec3(1., .80, .52) * (.12 + 1.7 * exp(-y * .5) + .5 * rope * exp(-y * .14));
  gl_FragColor = vec4(col, al * .92);
}
`;
function fountains(small) {
  const J = [];
  for (const [x, y, h, r, n, q] of FOUNTAINS) {
    J.push(x, y, h, 99);
    if (h > 8) for (let i = 0; i < 4; i++) J.push(x + cos(i * 1.57) * 0.9, y + sin(i * 1.57) * 0.9, h * 0.62, 99);
    const m = small ? Math.round(n / 2) : n;
    for (let i = 0; i < m; i++) {
      const a = (i / m) * 2 * PI;
      J.push(x + cos(a) * (r + q * 0.85), y + sin(a) * (r + q * 0.85), q, (a + PI) % (2 * PI));
    }
  }
  const p = [],
    I = [],
    n = 8;
  for (let j = 0; j <= n; j++) p.push(-1, j / n, 0, 1, j / n, 0);
  for (let j = 0; j < n; j++) I.push(j * 2, j * 2 + 1, j * 2 + 3, j * 2, j * 2 + 3, j * 2 + 2);
  const o = E.add(instanced(p, I, J), E.mat(JET_VS, COMMON + JET_FS, {}, { side: 2, ...clear }), null, 4, 'lumphini fountains');
  o.a.frustumCulled = false;
  return o.a;
}
// ---- mist: sheets just over the water, thicker the flatter one looks through them ----
const MIST_VS = `
attribute vec4 iJ;
varying vec3 vP;
flat varying float vK;
void main() {
  vP = vec3(position.x, iJ.x, position.z);
  vK = iJ.y;
  gl_Position = projectionMatrix * viewMatrix * vec4(vP, 1.);
}
`;
const MIST_FS = `
uniform sampler2D tShade;
uniform float uMist;
varying vec3 vP;
flat varying float vK;
void main() {
  vec2 p = vP.xz, u = (p - vec2(${BOX[0]}., ${BOX[1]}.)) / ${BOX[2]}.;
  vec3 V = uCam - vP;
  float d = length(V), over = smoothstep(.45, .98, textureLod(tShade, u, 3.4).b);
  if (over < .01) discard;
  vec4 a = ns(p * .009 + vec2(uTime * .004, vK * .31)), b = ns(p * .034 - vec2(uTime * .009, vK * .17));
  float n = smoothstep(.30, .78, a.g * .6 + b.r * .4), t = n * over * uMist * mix(1., .35, vK) * smoothstep(.0, .9, abs(uCam.y - vP.y)) * smoothstep(1., 9., d);
  float al = 1. - exp(-t * .06 / max(abs(V.y) / d, .10));
  float sun = max(dot(-V / d, uSun), 0.);
  vec3 c = uSkyCol * 1.05 + uSunCol * (.08 + .34 * pow(sun, 7.)) + uNight * vec3(.05, .045, .04);
  gl_FragColor = vec4(c, min(al, .34));
}
`;
const uMist = { value: 0 };
function mist() {
  const [x, z, s] = BOX,
    g = instanced([x, 0, z, x + s, 0, z, x + s, 0, z + s, x, 0, z + s], [0, 1, 2, 0, 2, 3], [-1.25, 0, 0, 0, -0.7, 0.2, 0, 0, -0.2, 0.45, 0, 0, 0.35, 0.8, 0, 0]); // prettier-ignore
  const o = E.add(
    g,
    E.mat(MIST_VS, COMMON + MIST_FS, { tShade: maps.tShade, uMist }, { side: 2, ...clear }),
    null,
    5,
    'lumphini mist',
  );
  o.a.visible = false;
  return o.a;
}
// ---- ripples behind whatever swims: a V of light and dark ----
const RIP_VS = `
attribute vec4 iJ;  // x, z, heading, size
varying vec3 vP;
varying vec2 vQ;
void main() {
  vec2 q = vec2(position.x, position.z) * iJ.w;
  float c = cos(iJ.z), s = sin(iJ.z);
  vQ = position.xz;
  vP = vec3(iJ.x + c * q.x + s * q.y, ${LEVEL} + .035, iJ.y + c * q.y - s * q.x);
  gl_Position = projectionMatrix * viewMatrix * vec4(vP, 1.);
}
`;
const RIP_FS = `
varying vec3 vP;
varying vec2 vQ;
void main() {
  // the swimmer is at x = 0, its wake runs to x = -1: two arms of short slanting wavelets, and a smooth lane between them
  float x = max(-vQ.x, 0.), y = abs(vQ.y), wide = .03 + x * .11, arm = (y - x * .33 - .03) / wide, n = ns(vP.xz * .7).g, k = ns(vP.xz * .23 + uTime * .01).r;
  float w = exp(-arm * arm) * sin((x * .55 + y) * 58. - uTime * 2.2 + n * 3.) * smoothstep(.30, .62, k + .25 * (1. - x));
  w += .30 * exp(-y * y * 90.) * sin(x * 46. - uTime * 2.6) * (1. - x);
  float al = abs(w) * smoothstep(1., .1, x) * smoothstep(-.02, .04, x) * (.5 + n);
  gl_FragColor = vec4(w > 0. ? uSkyCol * .62 + uSunCol * .05 : vec3(.010, .015, .008), clamp(al * .34, 0., .42));
}
`;
// ---- swan boats ----
const swan = (b) => {
  // hull with a wing on each side
  b.ink(0xffffff, S.smooth);
  const at = (s, t) => {
    const u = s * 2 - 1,
      w = 0.78 * sqrt(max(0, 1 - Math.abs(u) ** 3)) * (0.55 + 0.45 * Math.min(1, t * 1.6));
    return [u * 1.5 - 0.1, -0.12 + t * (0.62 + 0.28 * u * u * (u < 0 ? 1.4 : 0.4)), w];
  };
  b.sheet((s, t) => at(s, t), 10, 2).sheet((s, t) => { const p = at(1 - s, t); return [p[0], p[1], -p[2]]; }, 10, 2); // prettier-ignore
  b.ink(0xb9c4c6, S.smooth).floor(Array.from({ length: 16 }, (_, i) => { const p = at(i < 8 ? i / 7 : 1 - (i - 8) / 7, 0.6); return [p[0], i < 8 ? p[2] : -p[2]]; }), 0.24); // prettier-ignore
  b.ink(0xffffff, S.smooth);
  for (const s of [1, -1])
    for (let i = 0; i < 4; i++) limb(b, [[0.55 - i * 0.12, 0.3 + i * 0.09, s * 0.78, 0.03, 0.09], [0, 0.42 + i * 0.12, s * 0.86, 0.06, 0.13], [-0.85 - i * 0.16, 0.5 + i * 0.16, s * 0.74, 0.02, 0.05]], 5, 4, { front: [0, 1, 0] }); // prettier-ignore
  // neck, head, beak
  limb(b, [[1.2, 0.2, 0, 0.2, 0.24], [1.5, 0.75, 0, 0.13, 0.15], [1.36, 1.25, 0, 0.1, 0.11], [1.3, 1.65, 0, 0.1, 0.11], [1.52, 1.92, 0, 0.12, 0.13], [1.72, 1.82, 0, 0.08, 0.08]], 7, 10); // prettier-ignore
  b.ink(0xe88a1c, S.smooth).rod([1.68, 1.82, 0], [1.98, 1.7, 0], 0.065, 0.02, 7);
  b.ink(0x141414, S.smooth);
  for (const s of [1, -1]) b.box(1.6, 1.88, s * 0.105, 0.07, 0.07, 0.03);
  // seat, canopy
  b.ink(0x2f6fa8, S.smooth).box(-0.45, 0.24, 0, 0.5, 0.2, 1.2).box(-0.78, 0.4, 0, 0.12, 0.5, 1.2);
  b.ink(0xdedede, S.steel);
  for (const s of [1, -1]) for (const x of [-0.8, 0.5]) b.rod([x, 0.35, s * 0.62], [x, 1.62, s * 0.62], 0.02, 0.02, 4);
  b.ink(0xffffff, S.smooth).quad([-1.05, 1.6, 0.78], [0.75, 1.6, 0.78], [0.75, 1.78, 0], [-1.05, 1.78, 0]).quad([0.75, 1.6, -0.78], [-1.05, 1.6, -0.78], [-1.05, 1.78, 0], [0.75, 1.78, 0]); // prettier-ignore
};
// the same from far off: hull, roof and neck
const swanFar = (b) => {
  b.ink(0xffffff, S.smooth).loft([[0.8, -0.1], [1, 0.55]], [[1.35, 0], [0.6, -0.72], [-1.1, -0.66], [-1.5, 0], [-1.1, 0.66], [0.6, 0.72]]).box(-0.15, 1.6, 0, 1.8, 0.16, 1.56); // prettier-ignore
  b.beam([1.3, 0.4, 0], [1.42, 1.9, 0], 0.22, 0.24).ink(0xe88a1c, S.smooth).beam([1.45, 1.85, 0], [1.95, 1.72, 0], 0.14, 0.12);
  b.ink(0x2f6fa8, S.smooth).box(-0.6, 0.5, 0, 0.6, 0.5, 1.1);
};
const TINTS = [[0.82, 0.82, 0.79], [0.80, 0.80, 0.78], [0.82, 0.60, 0.10], [0.74, 0.32, 0.40], [0.80, 0.81, 0.80], [0.25, 0.50, 0.66]]; // prettier-ignore
export let riders = []; // [x, y, h, yaw] of each boat under way, for the people in it (life.js)
let boats, lizards, ripples, jets, fog;
const R0 = [];
const rounds = (n, box, clearOf, size, seed) => {
  // closed rounds in open water
  const r = dice(seed),
    L = [];
  for (let i = 0; i < 2600 && L.length < n; i++) {
    const x = box[0] + r() * (box[1] - box[0]),
      y = box[2] + r() * (box[3] - box[2]);
    if (!wet(x, y)) continue;
    const c = shore(x, y) - clearOf;
    if (c < size[0]) continue;
    const q = min(c, size[1]) * (0.75 + 0.25 * r());
    if (
      L.some((o) => hypot(o.x - x, o.y - y) < (o.r + q) * 0.7) ||
      FOUNTAINS.some((f) => hypot(f[0] - x, f[1] - y) < q + f[3] * 2 + 9)
    )
      continue;
    L.push({ x, y, r: q, a: r() * 6.28, e: 0.6 + 0.4 * r(), t: r() * 3.1, way: r() < 0.5 ? 1 : -1, v: 0.75 + r() * 0.4 });
  }
  return L;
};
export function* lakes(small) {
  jets = fountains(small);
  yield;
  fog = mist();
  const out = rounds(small ? 7 : 15, [860, 1115, -1480, -1180], 4, [5, 26], 31),
    c = cos((LANDING.a * PI) / 180),
    s = sin((LANDING.a * PI) / 180),
    rows = [];
  out.forEach((o, i) => rows.push(0, 0, LEVEL + 0.02, 0, 1, ...TINTS[i % TINTS.length]));
  // the others wait at the landing, two between each pair of fingers
  for (let i = 0; i < 12; i++) {
    const u = -15 + Math.floor(i / 2) * 6 + (i % 2 ? 1.75 : -1.75),
      v = 4.6;
    if (i === 7) continue;
    rows.push(
      LANDING.x + c * u - s * v,
      LANDING.y + s * u + c * v,
      LEVEL + 0.02,
      (LANDING.a * PI) / 180 + PI / 2,
      1,
      ...TINTS[(i * 5) % 6],
    );
  }
  yield;
  boats = new Copies(model(swan), rows, { reach: 330, shade: false, live: true, name: 'swan boats' });
  boats.out = out;
  // small white dots on the lake, as one sees them from the towers
  new Copies(model(swanFar), rows, { reach: 1500, from: 330, shade: false, live: true, name: 'swan boats far off' }).rows =
    boats.rows;
  yield;
  const swim = rounds(small ? 5 : 11, [860, 1540, -1940, -1180], 2.6, [2.5, 9], 77);
  lizards = new Copies(model((b) => b.put(lizard(true), 0, 0, 0)), swim.flatMap(() => [0, 0, LEVEL, 0, 1, 1, 1, 1]), { reach: 130, shade: false, live: true, name: 'lizards' }); // prettier-ignore
  lizards.out = swim;
  const g = instanced(
    [-1, 0, -0.5, 0.08, 0, -0.5, 0.08, 0, 0.5, -1, 0, 0.5],
    [0, 1, 2, 0, 2, 3],
    new Float32Array((out.length + swim.length) * 4),
  );
  ripples = E.add(g, E.mat(RIP_VS, COMMON + RIP_FS, {}, { side: 2, ...clear }), null, 3, 'lumphini ripples');
  ripples.a.frustumCulled = false;
  yield;
  // a few lizards lie on the banks
  const r = dice(9);
  for (let i = 0; i < 1500 && R0.length < 9 * 8; i++) {
    const x = 860 + r() * 660,
      y = -1900 + r() * 700;
    if (!wet(x, y) && shore(x, y) > 0.8 && shore(x, y) < 2) R0.push(x, y, 0, r() * 6.28, 0.75 + r() * 0.35, 1, 1, 1);
  }
  new Copies(
    model((b) => b.put(lizard(false), 0, 0, 0)),
    R0,
    { reach: 90, name: 'lizards ashore' },
  );
}
let clock = 0;
export function lakesUpdate(dt, eye, near) {
  if (!lizards || !ripples) return; // built in steps, these last
  const h = E.hour;
  jets.visible = near && h > 6 && h < 21.5;
  // mist from before sunrise until the sun is up
  uMist.value = max(0, min(1, (h - 4.6) / 0.9)) * max(0, min(1, (8.4 - h) / 1.8));
  fog.visible = near && uMist.value > 0.01;
  clock += dt;
  const A = ripples.g.attributes.iJ.array,
    on = near && eye.y < 260;
  ripples.a.visible = on;
  if (!on) return;
  const open = h > 8 && h < 18.8;
  let n = 0;
  const place = (o, R, i, k) => {
    const w = o.a + (o.way * clock * o.v) / o.r,
      ca = cos(w),
      sa = sin(w),
      dx = -sa * o.way,
      dy = ca * o.e * o.way,
      ct = cos(o.t),
      st = sin(o.t),
      x = o.x + (ca * ct - sa * o.e * st) * o.r,
      y = o.y + (ca * st + sa * o.e * ct) * o.r,
      yaw = Math.atan2(dx * st + dy * ct, dx * ct - dy * st);
    R[i * 8] = x;
    R[i * 8 + 1] = y;
    R[i * 8 + 3] = yaw;
    if (k) A.set([x, -y, yaw, k], n++ * 4);
    return [x, y, yaw];
  };
  riders.length = 0;
  boats.out.forEach((o, i) => {
    const p = place(o, boats.rows, i, open ? 9 : 0);
    boats.rows[i * 8 + 2] = open ? LEVEL + 0.02 + 0.02 * sin(clock * 1.3 + i) : -30;
    if (open) riders.push(p);
  });
  lizards.out.forEach((o, i) => place(o, lizards.rows, i, 4));
  ripples.g.instanceCount = n;
  ripples.g.attributes.iJ.needsUpdate = true;
}
export { K };
