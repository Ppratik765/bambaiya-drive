// What moves on the field: two sides, the referees and a ball in the evening, runners on the track early and late, a mower in the forenoon.
// Every player throws four faint shadows, one from each mast. Also the glare of the floodlights and the bright air over the bowl.
import * as THREE from 'three';
import { mat, moving, add } from '../../engine.js';
import { COMMON } from '../../glsl.js';
import { Mk } from '../oldtown/mk.js';
import { U, LIGHT, FACE, HEADS } from './light.js';
import { BEND, HALF, LANE, TURN, C, world } from './plan.js';
const v = (x) => ({ value: x });
let cut; // where in the index the mower begins
// a figure facing +x, 1.8 m tall. White is the shirt, grey the shorts; panel: limb (1 2 legs, 3 4 arms), height of its joint
function figure() {
  const m = new Mk(),
    S = 0xffffff,
    H = 0x808080,
    skin = 0xa86f4c;
  // broader than deep: the trunk is turned round and pressed flat
  m.panel(0, 0).push().size(0.72, 1, 1.12);
  m.ink(H).loft([[0.15, 0.8], [0.165, 0.9], [0.15, 1.02]], 10); // prettier-ignore
  m.ink(S).loft([[0.165, 0.93], [0.15, 1.05], [0.165, 1.25], [0.175, 1.36], [0.15, 1.44], [0.075, 1.495], [0.055, 1.5]], 12).pop(); // prettier-ignore
  m.ink(skin).loft([[0.052, 1.46], [0.05, 1.58]], 7); // prettier-ignore
  m.ball(0.02, 1.665, 0, 0.092, 9, 1.24).box(0.112, 1.65, 0, 0.028, 0.035, 0.024);
  m.ink(0x15110f).ball(-0.012, 1.695, 0, 0.095, 9, 1.14);
  for (const s of [-1, 1]) {
    m.panel(s < 0 ? 1 : 2, 0.95);
    m.ink(H).rod([0, 0.93, s * 0.085], [0.015, 0.6, s * 0.1], 0.088, 0.1, 8);
    m.ink(skin).rod([0.01, 0.66, s * 0.098], [0.005, 0.42, s * 0.1], 0.066, 0.05, 7);
    m.ink(S).rod([0.005, 0.44, s * 0.1], [-0.02, 0.3, s * 0.1], 0.052, 0.058, 7).rod([-0.02, 0.3, s * 0.1], [-0.01, 0.07, s * 0.1], 0.058, 0.036, 7); // prettier-ignore
    m.ink(0x20242a)
      .box(0.05, 0, s * 0.1, 0.26, 0.055, 0.09)
      .box(-0.01, 0.05, s * 0.1, 0.12, 0.05, 0.08, 0.8);
    m.panel(s < 0 ? 4 : 3, 1.4);
    m.ink(S)
      .ball(0, 1.395, s * 0.178, 0.062, 7)
      .rod([0, 1.4, s * 0.18], [-0.02, 1.2, s * 0.225], 0.058, 0.062, 7);
    m.ink(skin).rod([-0.015, 1.24, s * 0.22], [-0.02, 1.13, s * 0.235], 0.042, 0.038, 6).rod([-0.02, 1.13, s * 0.235], [0.13, 0.95, s * 0.2], 0.037, 0.027, 6).ball(0.145, 0.93, s * 0.197, 0.036, 5); // prettier-ignore
  }
  m.panel(5, 0).ink(0xe8e8e4).ball(0, 0, 0, 0.11, 8); // the ball: shown instead of the rest when the lean is below 0
  cut = m.i;
  // a ride-on mower and the man on it, both in one piece, shown when the lean is -2
  m.panel(6, 0).ink(0x2c6a34).box(0.45, 0.35, 0, 0.85, 0.42, 0.6, 0.86).box(-0.35, 0.35, 0, 0.8, 0.16, 0.8);
  m.ink(0xd8a020)
    .box(0.05, 0.14, 0, 1.0, 0.16, 1.5)
    .ink(0x18191b)
    .box(-0.42, 0.51, 0, 0.42, 0.12, 0.44)
    .box(-0.64, 0.6, 0, 0.1, 0.4, 0.44);
  for (const [x, r] of [
    [0.62, 0.21],
    [-0.45, 0.3],
  ])
    // prettier-ignore
    for (const s of [-1, 1]) {
      m.push().move(x, r, s * 0.46 - 0.09).tilt(Math.PI / 2).loft([[0, 0], [r, 0], [r, 0.18], [0, 0.18]], 12).pop(); // prettier-ignore
      m.rod([-0.3, 0.72, s * 0.1], [0.1, 0.7, s * 0.14], 0.08, 0.065, 6).rod([0.1, 0.7, s * 0.14], [0.2, 0.4, s * 0.14], 0.06, 0.05, 6);
    }
  m.rod([0.2, 0.72, 0], [0.12, 0.98, 0], 0.02, 0.02, 4).box(0.11, 0.97, 0, 0.05, 0.03, 0.36);
  m.ink(0x3d6fa8).loft([[0.15, 0.62], [0.17, 0.9], [0.18, 1.1], [0.06, 1.2]], 9, -0.36, 0, 0); // prettier-ignore
  for (const s of [-1, 1]) m.rod([-0.36, 1.12, s * 0.2], [-0.16, 0.92, s * 0.24], 0.05, 0.045, 6).ink(skin).rod([-0.16, 0.92, s * 0.24], [0.1, 0.99, s * 0.14], 0.036, 0.03, 6).ink(0x3d6fa8); // prettier-ignore
  m.ink(skin).ball(-0.33, 1.34, 0, 0.1, 8, 1.2).ink(0xcdb98a).loft([[0.24, 1.38], [0.12, 1.41], [0.1, 1.5], [0.0005, 1.53]], 12, -0.34, 0, 0); // prettier-ignore
  return m.geo();
}
const VS = `
attribute vec4 aN, aC, aW, iA, iB, iC;  // iA: place and turn; iB: phase of the stride, its width, height, lean; iC: shirt, tone of the shorts
varying vec3 vP, vN, vC, vH;
void main() {
  vec3 p = position, n = normalize(aN.xyz);
  float l = aW.z;
  if (l > 4.5 ? abs(l - 4. + iB.w) > .1 : iB.w < -.5) {
    gl_Position = vec4(2., 2., 2., 1.);
    return;
  }
  if (l > .5 && l < 4.5) {
    float s = (l == 1. || l == 3. ? 1. : -1.) * sin(iB.x) * iB.y * (l > 2.5 ? .8 : 1.), k = l < 2.5 ? max(0., -s) * smoothstep(.62, .2, p.y) * .9 : 0.;
    p.x -= k * .32;
    p.y += k * .16;
    float c = cos(s), t = sin(s);
    vec2 q = vec2(p.x, p.y - aW.w);
    p.xy = vec2(q.x * c - q.y * t, q.x * t + q.y * c) + vec2(0., aW.w);
    n.xy = vec2(n.x * c - n.y * t, n.x * t + n.y * c);
  }
  if (l < 4.5) p.x += p.y * iB.w * .12;
  p.y += abs(cos(iB.x)) * iB.y * .05;
  p *= iB.z;
  float c = cos(iA.w), s = sin(iA.w);
  vP = vec3(p.x * c + p.z * s, p.y, -p.x * s + p.z * c) + iA.xyz;
  vN = vec3(n.x * c + n.z * s, n.y, -n.x * s + n.z * c);
  vC = aC.rgb * aC.rgb;
  vH = l < .5 && position.y > 1.55 && vC.r > .2 && vC.r < .9 ? vec3(position.z, position.y - 1.665, position.x - .02) : vec3(0., 0., -1.);
  if (min(aC.r, aC.g) > .99) vC = iC.rgb;
  else if (abs(aC.r - aC.g) < .002 && abs(aC.r - aC.b) < .002) vC = mix(vec3(iC.w), iC.rgb, step(iC.w, 0.));
  gl_Position = projectionMatrix * viewMatrix * vec4(vP, 1.);
}
`;
const FS = `
varying vec3 vP, vN, vC, vH;
${LIGHT}
${FACE}
void main() {
  vec3 N = normalize(vN);
  vec3 a = face(vC, vH);
  vec3 c = lit(a, N, vP, .8, 0., .04, .55 + .45 * smoothstep(.0, 1.2, vP.y)) + a * flood(vP, N);
  gl_FragColor = vec4(c, 1.);
}
`;
const SHADE_VS = `
attribute vec4 iA, iB;  // foot of the figure, mast; iB: strength
varying vec3 vQ;
uniform vec3 uFl[4];
void main() {
  vec3 L = uFl[int(iB.x)] - iA.xyz;
  vec2 d = -normalize(L.xz), s = vec2(-d.y, d.x);
  float len = 1.85 * length(L.xz) / L.y;
  vec2 p = iA.xz + d * position.x * len + s * position.y * mix(.5, .8, position.x);
  vQ = vec3(position.xy, iB.y);
  gl_Position = projectionMatrix * viewMatrix * vec4(p.x, .055, p.y, 1.);
}
`;
const SHADE_FS = `
precision highp float;
varying vec3 vQ;
uniform float uFlood;
void main() {
  float w = mix(.30, .16, smoothstep(.0, .75, vQ.x)), a = smoothstep(.5, .18, abs(vQ.y) / w * .32) * smoothstep(0., .05, vQ.x) * smoothstep(1., .75, vQ.x);
  gl_FragColor = vec4(vec3(1. - .26 * a * vQ.z * uFlood), 1.);
}
`;
const GLOW_VS = `
attribute vec4 iA, iB;  // middle, radius; the way it shines, kind
uniform vec3 uEye;
varying vec2 vQ;
varying vec2 vK;
void main() {
  vec3 z = uEye - iA.xyz;
  float d = length(z);
  z /= d;
  vec3 x = normalize(vec3(z.z, 0., -z.x)), y = cross(z, x);
  if (iB.w > 1.5) {  // a beam: widens from the lamps to the grass
    vec3 s = normalize(cross(iB.xyz, uEye - iA.xyz));
    float t = position.y * .5 + .5;
    vQ = vec2(position.x, t);
    vK = vec2(iB.w, 1.);
    gl_Position = projectionMatrix * viewMatrix * vec4(iA.xyz + iB.xyz * t * 128. + s * position.x * mix(4., 46., t), 1.);
    return;
  }
  float face = iB.w > .5 ? mix(1., 3., smoothstep(800., 3500., d)) : mix(.18, 1., smoothstep(-.1, .75, dot(z, iB.xyz)));
  vQ = position.xy;
  vK = vec2(iB.w, face);
  float r = iA.w * (iB.w > .5 ? 1. : mix(1., 3.2, smoothstep(300., 3500., d)));
  vec3 p = iA.xyz + (x * position.x + y * position.y * (iB.w > .5 ? .42 : 1.)) * r + (iB.w > .5 ? vec3(0.) : z * 4.);
  gl_Position = projectionMatrix * viewMatrix * vec4(p, 1.);
}
`;
const GLOW_FS = `
precision highp float;
varying vec2 vQ;
varying vec2 vK;
uniform float uFlood, uRain;
void main() {
  if (vK.x > 1.5) {
    float b = (1. - vQ.x * vQ.x) * (1. - vQ.x * vQ.x) * exp(-vQ.y * 2.6) * smoothstep(1., .7, vQ.y) * (.030 + .10 * uRain);
    gl_FragColor = vec4(vec3(.93, .97, 1.) * b * uFlood, 0.);
    return;
  }
  float r = length(vQ);
  if (r > 1.) discard;
  float a = vK.x > .5 ? (1. - r) * (1. - r) * (.020 + .05 * uRain) * vK.y : (exp(-r * r * 60.) * 2.2 + (1. - r) * (1. - r) * .13 / (1. + r * r * 14.)) * vK.y;
  gl_FragColor = vec4(vec3(.93, .97, 1.) * a * uFlood, 0.);
}
`;
const quad = (x0, x1, y0, y1) => {
  const g = new THREE.InstancedBufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute([x0, y0, 0, x1, y0, 0, x1, y1, 0, x0, y1, 0], 3));
  g.setIndex([0, 1, 2, 0, 2, 3]);
  g.boundingSphere = new THREE.Sphere(new THREE.Vector3(), 1e6);
  return g;
};
const N = 25; // two sides and three referees
let men, dark, glow, A, B, K, S, SB;
const free = () => new THREE.InstancedBufferAttribute(new Float32Array(N * 4), 4).setUsage(THREE.DynamicDrawUsage);
export function init() {
  const g = new THREE.InstancedBufferGeometry(),
    f = figure();
  g.setIndex(f.index);
  for (const k in f.attributes) g.setAttribute(k, f.attributes[k]);
  g.setAttribute('iA', (A = free()));
  g.setAttribute('iB', (B = free()));
  g.setAttribute('iC', (K = free()));
  g.instanceCount = N;
  g.boundingSphere = new THREE.Sphere(new THREE.Vector3(), 1e6);
  men = add(
    g,
    moving(mat(VS, COMMON + FS, U, { side: 2 })),
    mat(VS, 'void main(){gl_FragColor=vec4(1.);}', {}, {}),
    0,
    'players',
  );
  const q = quad(0, 1, -0.5, 0.5);
  S = new THREE.InstancedBufferAttribute(new Float32Array(N * 16), 4).setUsage(THREE.DynamicDrawUsage);
  SB = new THREE.InstancedBufferAttribute(new Float32Array(N * 16), 4);
  for (let i = 0; i < N * 4; i++) SB.setXYZW(i, i % 4, 1, 0, 0);
  q.setAttribute('iA', S);
  q.setAttribute('iB', SB);
  q.instanceCount = N * 4;
  dark = add(q, mat(SHADE_VS, SHADE_FS, U, { side: 2, transparent: true, depthWrite: false, blending: THREE.MultiplyBlending }), null, 1, 'player shadows'); // prettier-ignore
  const h = quad(-1, 1, -1, 1),
    a = [],
    b = [],
    [e, n] = world(...C);
  for (const p of HEADS) {
    const d = new THREE.Vector3(e - p.x, -p.y, -n - p.z).normalize();
    a.push(p.x, p.y, p.z, 38);
    b.push(d.x, d.y, d.z, 0);
  }
  a.push(e, 30, -n, 230);
  b.push(0, 1, 0, 1);
  for (let i = 0; i < 4; i++) {
    a.push(...a.slice(i * 4, i * 4 + 4));
    b.push(...b.slice(i * 4, i * 4 + 3), 2);
  }
  h.setAttribute('iA', new THREE.InstancedBufferAttribute(new Float32Array(a), 4));
  h.setAttribute('iB', new THREE.InstancedBufferAttribute(new Float32Array(b), 4));
  h.instanceCount = 9;
  const one = { blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneFactor, blendSrcAlpha: THREE.ZeroFactor, blendDstAlpha: THREE.OneFactor }; // prettier-ignore
  glow = add(h, mat(GLOW_VS, GLOW_FS, U, { side: 2, transparent: true, depthWrite: false, ...one }), null, 3, 'floodlight glare');
  men.a.visible = men.b.visible = dark.a.visible = glow.a.visible = false;
}
// ---- the game ----
const sm = (x) => x * x * (3 - 2 * x),
  rnd = (n) => {
    const x = Math.sin(n * 127.1 + 311.7) * 43758.5453;
    return x - Math.floor(x);
  };
// places of one side that plays towards +q, metres from the centre spot
const FORM = [[0, -49], [-24, -30], [-8, -34], [8, -34], [24, -30], [-22, -10], [-7, -15], [7, -13], [22, -9], [-7, 6], [6, 10]]; // prettier-ignore
const at = Array.from({ length: N }, () => ({ p: 0, q: 0, a: 0, s: 0, v: 0 }));
const LEG = 1.9; // seconds between two touches of the ball
// where the ball is touched: near a player, wandering up and down the field
const touch = (i) => {
  const drift = Math.sin(i * 0.23) * 30 + Math.sin(i * 0.071 + 2) * 14;
  return [(rnd(i) - 0.5) * 52, Math.max(-46, Math.min(46, drift + (rnd(i + 0.5) - 0.5) * 22))];
};
function ball(t) {
  const i = Math.floor(t / LEG),
    f = t / LEG - i,
    a = touch(i),
    b = touch(i + 1),
    k = 1 - (1 - f) * (1 - f),
    l = Math.hypot(b[0] - a[0], b[1] - a[1]);
  return [a[0] + (b[0] - a[0]) * k, a[1] + (b[1] - a[1]) * k, 0.11 + (l > 24 ? Math.sin(f * Math.PI) * l * 0.09 : 0), b];
}
let clock = 100,
  mode = '';
const tones = {
  on: (i) => (i < 22 ? (i % 11 === 0 ? (i ? [0.5, 0.42, 0.03, 0.02] : [0.05, 0.35, 0.1, 0.02]) : i < 11 ? [0.022, 0.06, 0.34, 0] : [0.55, 0.04, 0.03, 0.6]) : [0.015, 0.015, 0.018, 0]),
  mow: () => [0, 0, 0, 0],
  run: (i) => [rnd(i) * 0.6, rnd(i + 9) * 0.5, rnd(i + 17) * 0.5, 0.03],
}; // prettier-ignore
function play(dt, jump) {
  clock += dt;
  const [bp, bq, by, next] = ball(clock);
  for (let i = 0; i < 24; i++) {
    const o = at[i];
    let p, q;
    if (i < 22) {
      const side = i < 11 ? 1 : -1,
        [x, y] = FORM[i % 11],
        keeper = i % 11 === 0;
      p = side * x + (keeper ? bp * 0.08 : bp * 0.34 + Math.sin(clock * 0.31 + i * 2.1) * 3);
      q = side * y + (keeper ? 0 : bq * 0.52 + Math.sin(clock * 0.27 + i * 1.3) * 3.4);
      // the two or three nearest go for the ball
      const d = Math.hypot(p - next[0], q - next[1]);
      if (!keeper && d < 17) {
        const k = 1 - d / 17;
        p += (next[0] + side * 0.7 - p) * k * 0.9;
        q += (next[1] - side * 0.8 - q) * k * 0.9;
      }
    } else if (i === 22) [p, q] = [bp * 0.6 + 7, bq * 0.8 - 8];
    else [p, q] = [35, Math.max(-50, Math.min(0, bq - 12))];
    const dx = p - o.p,
      dy = q - o.q,
      l = Math.hypot(dx, dy),
      v = jump ? 0 : Math.min(7.4, l * 1.1);
    if (jump) [o.p, o.q] = [p, q];
    else if (l > 1e-3) {
      o.p += (dx / l) * v * dt;
      o.q += (dy / l) * v * dt;
    }
    o.v += (v - o.v) * Math.min(1, dt * 4);
    const want = o.v > 0.8 && l > 0.3 ? Math.atan2(dy, dx) : Math.atan2(bq - o.q, bp - o.p),
      turn = Math.atan2(Math.sin(want - o.a), Math.cos(want - o.a));
    o.a += jump ? turn : turn * Math.min(1, dt * 7);
    o.s += dt * (3 + o.v * 1.5);
    if (jump) o.v = 2 + rnd(i) * 4;
  }
  Object.assign(at[24], { p: bp, q: bq, y: by });
}
// round the track: d metres along lane k
function lap(d, k) {
  const r = BEND + (k + 0.5) * LANE,
    b = Math.PI * r,
    L = HALF * 2,
    T = 2 * (L + b);
  d = ((d % T) + T) % T;
  if (d < L) return [r, -HALF + d, Math.PI / 2];
  d -= L;
  if (d < b) return [Math.cos(d / r) * r, HALF + Math.sin(d / r) * r, d / r + Math.PI / 2];
  d -= b;
  if (d < L) return [-r, HALF - d, -Math.PI / 2];
  d -= L;
  return [-Math.cos(d / r) * r, -HALF - Math.sin(d / r) * r, d / r - Math.PI / 2];
}
function jog(dt) {
  clock += dt;
  for (let i = 0; i < N; i++) {
    const o = at[i],
      pace = 2.3 + rnd(i) * 1.9;
    [o.p, o.q, o.a] = lap(rnd(i + 40) * 400 + clock * pace, [0, 1, 3, 4, 5, 7][i % 6]);
    o.v = pace;
    o.s += dt * (3 + pace * 1.5);
  }
}
// up and down across the field, one cut beside the other
function mow(dt) {
  clock += dt;
  const o = at[0],
    s = clock * 1.9,
    i = Math.floor(s / 78),
    d = s - i * 78 - 39,
    e = i % 2 ? -1 : 1;
  o.p = d * e;
  o.q = -51.5 + ((i * 1.45) % 103) + sm(Math.max(0, (d - 34.5) / 4.5)) * 1.45;
  o.a = (e > 0 ? 0 : Math.PI) + (d > 34.5 ? e * sm((d - 34.5) / 4.5) * Math.PI : 0);
  o.v = 0;
}
function place(on, count) {
  for (let i = 0; i < N; i++) {
    const o = at[i],
      [e, n] = world(o.p, o.q);
    A.setXYZW(i, e, 0.05, -n, o.a + TURN);
    B.setXYZW(i, o.s, Math.min(0.95, 0.08 + o.v * 0.13), 0.96 + rnd(i + 3) * 0.1, o.v * 0.12);
    if (on && i === 24) A.setXYZW(i, e, o.y, -n, 0);
    for (let k = 0; k < 4; k++) S.setXYZW(i * 4 + k, e, 0, -n, 0);
  }
  if (on) B.setXYZW(24, 0, 0, 1, -1);
  if (count === 1) B.setXYZW(0, 0, 0, 1, -2);
  men.g.setDrawRange(count === 1 ? cut : 0, count === 1 ? Infinity : cut);
  men.g.instanceCount = count;
  A.needsUpdate = B.needsUpdate = S.needsUpdate = true;
}
export function update(dt, hour, near, dist) {
  const lit = U.uFlood.value > 0.003;
  glow.a.visible = lit && dist < 14000;
  const m = !near
    ? ''
    : hour > 18.25 && hour < 21.1
      ? 'on'
      : (hour > 5.7 && hour < 8.6) || (hour > 15.6 && hour < 17.5)
        ? 'run'
        : hour > 9 && hour < 11.6
          ? 'mow'
          : '';
  men.a.visible = men.b.visible = !!m;
  dark.a.visible = m === 'on' && lit;
  if (!m) return void (mode = '');
  const fresh = m !== mode;
  if (fresh) {
    mode = m;
    for (let i = 0; i < N; i++) K.setXYZW(i, ...tones[m](i));
    if (m === 'on') K.setXYZW(24, 0.8, 0.8, 0.78, 0.8);
    K.needsUpdate = true;
  }
  const t = Math.min(dt, 0.1);
  if (m === 'on') play(t, fresh);
  else if (m === 'run') jog(t);
  else mow(t);
  place(m === 'on', m === 'on' ? N : m === 'run' ? 14 : 1);
}
