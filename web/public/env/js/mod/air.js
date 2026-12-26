// What flies: pigeons wheeling over open ground, egrets going home in lines, bats at dusk, and airliners on the approach to the
// northern airport, which passes over the city from the south-west. Birds are moved entirely by the vertex shader.
import * as THREE from 'three';
import { G, mat, scene, hour, Q } from '../engine.js';
import { COMMON } from '../glsl.js';
import { LM_FS } from '../lmshade.js';
import { Build, M } from '../build.js';
import { hooks, later } from '../hooks.js';
import { PLAIN_VS } from '../traffic/river.js';
import { PT_FS, RES } from '../traffic/lights.js';
import { moving, ashore } from '../traffic/moving.js';
import { CITY } from '../city.js';
import { inHero } from '../extras/ground.js';
const v = (x) => ({ value: x });
const ss = (a, b, x) => ((x = Math.max(0, Math.min(1, (x - a) / (b - a)))), x * x * (3 - 2 * x));

// ---- birds ----
// One body for all: half a metre of wing either side, the shader sets the size. aW = (how far out along the wing, 1 = trailing legs)
function bird() {
  const P = [],
    W = [],
    t = (a, b, c) => [a, b, c].forEach((q) => (P.push(q[0], q[1], q[2]), W.push(q[3] || 0, q[4] || 0)));
  const ring = (x, r, y = 0) => [0, 1, 2, 3].map((i) => [x, y + [r, 0, -r, 0][i], [0, r, 0, -r][i]]);
  const sec = [ring(0.3, 0.004), ring(0.22, 0.034, 0.012), ring(0.12, 0.05), ring(-0.06, 0.055), ring(-0.2, 0.022)];
  for (let i = 1; i < sec.length; i++)
    for (let j = 0; j < 4; j++) {
      const a = sec[i - 1][j],
        b = sec[i - 1][(j + 1) % 4],
        c = sec[i][(j + 1) % 4],
        d = sec[i][j];
      t(a, b, c);
      t(a, c, d);
    }
  t([-0.17, 0, 0.012], [-0.34, 0.004, 0.06], [-0.34, 0.004, -0.06]);
  t([-0.17, 0, 0.012], [-0.34, 0.004, -0.06], [-0.17, 0, -0.012]);
  // legs held out behind, long only on the egret
  t([-0.2, -0.012, 0.012, 0, 1], [-0.2, -0.012, -0.012, 0, 1], [-0.5, -0.02, 0, 0, 1]);
  for (const s of [1, -1]) {
    const w = [
      [0.11, 0.02, 0.03 * s, 0],
      [-0.11, 0.02, 0.03 * s, 0],
      [0.13, 0.02, 0.22 * s, 0.44],
      [-0.1, 0.02, 0.24 * s, 0.48],
      [0.06, 0.02, 0.42 * s, 0.84],
      [-0.08, 0.02, 0.38 * s, 0.76],
      [-0.03, 0.02, 0.5 * s, 1],
    ];
    t(w[0], w[2], w[1]);
    t(w[1], w[2], w[3]);
    t(w[2], w[4], w[3]);
    t(w[3], w[4], w[5]);
    t(w[5], w[4], w[6]);
  }
  const g = new THREE.InstancedBufferGeometry();
  g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(P), 3));
  g.setAttribute('aW', new THREE.BufferAttribute(new Float32Array(W), 2));
  return g;
}
// iA: home x y z and radius of the circle; iB: seed of the bird, seed of the flock, kind (0 pigeon, 1 egret, 2 bat), place in the flock
const BIRD_VS = `
attribute vec2 aW;
attribute vec4 iA, iB;
uniform vec3 uEye;
uniform float uClock, uPx;
uniform vec3 uKinds;
varying vec3 vP, vC;
varying float vW;
float h1(float p) { p = fract(p * .1031); p *= p + 33.33; p *= p + p; return fract(p); }
vec3 h3(float p) { return vec3(h1(p), h1(p + 19.7), h1(p + 47.3)) * 2. - 1.; }
vec3 flight(float t) {
  float s = iB.x * 913., f = iB.y * 517., R = iA.w;
  vec3 o = h3(s), j = vec3(sin(t * .9 + s), sin(t * 1.3 + s * 2.), sin(t * 1.1 + s * 3.));
  if (iB.z < .5) {
    // the flock banks round its home, tightening and stretching as it turns
    float a = t * 11.5 / R * (h1(f) < .5 ? 1. : -1.) + f + o.x * .16, r = R * (.72 + .28 * sin(t * .21 + f)) + o.y * R * .10;
    vec3 p = vec3(cos(a) * r, sin(t * .31 + f + o.x * .3) * R * .16 + o.z * R * .07, sin(a) * r * .74);
    return iA.xyz + p + j * .5;
  }
  if (iB.z < 1.5) {
    // ragged lines and vees, wrapped round the eye so that the sky is never left empty
    float a = 1.9 + h1(f) * .5, n = iB.w, side = mod(n, 2.) < .5 ? 1. : -1., k = floor((n + 1.) * .5);
    vec2 d = vec2(cos(a), -sin(a)), q = vec2(-d.y, d.x), B = vec2(1400.);
    vec2 c = vec2(h1(f + 3.), h1(f + 7.)) * 2. * B + d * t * 10.5;
    c = mod(c - uEye.xz + B, 2. * B) - B + uEye.xz;
    float lag = k * (1.5 + .3 * h1(f + 9.)), out_ = k * 1.15 * (h1(f + 11.) < .6 ? side : 1.);
    c += d * (-lag + sin(t * .3 + k) * .4) + q * (out_ + sin(t * .23 + k * .5 + f) * .8);
    return vec3(c.x, iA.y + sin(t * .11 + f + k * .15) * 5. + o.y * .5, c.y);
  }
  // bats: quick, crooked, never twice the same way
  vec3 B = vec3(90., 0., 90.), c = o * vec3(90., 14., 90.) + vec3(0., iA.y, 0.);
  c += vec3(sin(t * .37 + s) * 30. + sin(t * 1.7 + s * 3.) * 5. + sin(t * 4.1 + s) * .9, sin(t * 1.1 + s * 5.) * 4. + sin(t * 3.3 + s) * 1.1,
            cos(t * .31 + s * 2.) * 30. + cos(t * 1.9 + s) * 5. + cos(t * 3.7 + s * 4.) * .9);
  c.xz = mod(c.xz - uEye.xz + B.xz, 2. * B.xz) - B.xz + uEye.xz;
  return c;
}
void main() {
  float k = iB.z, sd = iB.x, on = k < .5 ? uKinds.x : k < 1.5 ? uKinds.y : uKinds.z;
  vec3 A = flight(uClock), F = flight(uClock + .06) - A, F2 = flight(uClock + .5) - flight(uClock + .44);
  F = length(F) > 5. ? vec3(1., 0., 0.) : normalize(F);
  F2 = length(F2) > 5. ? F : normalize(F2);
  float bank = clamp((F.x * F2.z - F.z * F2.x) * 1.6, -.9, .9);
  vec3 R = normalize(cross(F, vec3(0., 1., 0.))), U = cross(R, F);
  float cb = cos(bank), sb = sin(bank);
  vec3 r = R * cb - U * sb, u = U * cb + R * sb;
  // wings: beats in bursts for pigeons with short glides, slow and even for egrets
  float hz = k < .5 ? 7.5 : k < 1.5 ? 2.5 : 10., ph = uClock * hz * 6.283 * (.92 + .16 * h1(sd * 77.)) + sd * 90.;
  float go = k < .5 ? smoothstep(-.35, .15, sin(uClock * .8 + sd * 50.)) : 1.;
  float w = aW.x, up = (sin(ph - w * .9) * go * (k > .5 && k < 1.5 ? .42 : .62) + (1. - go) * .22 + .08) * w;
  vec3 p = position;
  float side = sign(p.z), wide = abs(p.z);
  if (w > 0.) p = vec3(p.x, p.y + sin(up * 1.35) * .42 * w, side * mix(wide, wide * cos(up * 1.35), w));
  float span = k < .5 ? .66 : k < 1.5 ? 1.0 : .34, d = length(A - uEye);
  if (aW.y > .5 && (k < .5 || k > 1.5)) p.x = max(p.x, -.2);
  if (k > 1.5 && w < .01) p *= vec3(.7, 1.1, 1.1);
  // never less than a few pixels across, or a far flock would flicker and vanish
  span *= max(1., min(d, 420.) * uPx * (k < 1.5 ? 5.5 : 3.));
  float gone = k < .5 ? smoothstep(800., 550., d) : k < 1.5 ? smoothstep(1400., 1100., d) : smoothstep(90., 70., length(A.xz - uEye.xz));
  bool show = h1(sd * 331. + (k > .5 && k < 1.5 ? iB.y * 91. - sd * 331. : 0.)) < on && gone > .01 && d > 2.;
  p = A + (F * p.x + u * p.y + r * p.z) * span * gone;
  vP = p;
  vW = w;
  float t = h1(sd * 57.);
  vC = k < .5 ? mix(vec3(.10, .105, .12), vec3(.42, .43, .45), t * t) * (1. - .55 * step(.8, w)) : k < 1.5 ? vec3(.86, .85, .81) : vec3(.022, .018, .016);
  if (k > .5 && k < 1.5) {
    if (position.x > .25) vC = vec3(.55, .33, .04);
    if (aW.y > .5) vC = vec3(.03, .03, .028);
  }
  gl_Position = show ? projectionMatrix * viewMatrix * vec4(p, 1.) : vec4(2., 2., 2., 1.);
}`;
const BIRD_FS = `
varying vec3 vP, vC;
varying float vW;
void main() {
  vec3 N = normalize(cross(dFdx(vP), dFdy(vP))), V = normalize(uCam - vP);
  if (dot(N, V) < 0.) N = -N;
  vec3 c = lit(vC, N, vP, .8, 0., .03, 1.);
  // light comes through the feathers of a wing seen against the sun
  c += vC * uSunCol * smoothstep(0., .4, vW) * max(0., dot(-N, uSun)) * .22;
  gl_FragColor = vec4(c, 1.);
}`;
// open ground where pigeons gather: x, north, height, radius
const HOMES = CITY.pigeons || [];
let birds, home;
const MAXF = 12;
function flocks() {
  const few = Q.near < 2000 ? 0.5 : 1,
    a = [],
    b = [];
  for (let f = 0; f < MAXF * few; f++)
    for (let i = 0, n = 48 + ((f * 7) % 23); i < n; i++) {
      a.push(0, -500, 0, 40);
      b.push(Math.random(), f / 13 + 0.03, 0, f);
    }
  const pig = a.length / 4;
  for (let f = 0; f < 16 * few; f++)
    for (let i = 0, n = 7 + ((f * 5) % 13); i < n; i++) {
      a.push(0, 70 + ((f * 37) % 80), 0, 0);
      b.push(Math.random(), f / 17 + 0.011, 1, i);
    }
  for (let i = 0; i < 150 * few; i++) {
    a.push(0, 22, 0, 0);
    b.push(Math.random(), 0, 2, 0);
  }
  const g = bird();
  home = new THREE.InstancedBufferAttribute(new Float32Array(a), 4);
  g.setAttribute('iA', home);
  g.setAttribute('iB', new THREE.InstancedBufferAttribute(new Float32Array(b), 4));
  g.instanceCount = b.length / 4;
  home.pig = pig;
  birds = new THREE.Mesh(g, moving(mat(BIRD_VS, COMMON + BIRD_FS, { uClock: clock, uPx, uKinds: kinds }, { side: 2 })));
  birds.frustumCulled = false;
  birds.matrixAutoUpdate = false;
  birds.renderOrder = 1;
  scene.add(ashore(birds));
}
const clock = v(0),
  uPx = v(0.001),
  kinds = v(new THREE.Vector3());
let settledAt = null;
// give each pigeon flock the nearest home; elsewhere in the city a loose grid of homes stands in for the listed ones
function settle(eye) {
  if (settledAt && Math.hypot(settledAt.x - eye.x, settledAt.z - eye.z) < 160) return;
  settledAt = eye.clone();
  const H = HOMES.map(([x, y, h, r]) => [x, h, -y, r]),
    s = 620,
    cx = Math.floor(eye.x / s),
    cz = Math.floor(eye.z / s);
  for (let i = -1; i < 2; i++)
    for (let j = -1; j < 2; j++) {
      const q = Math.abs(Math.sin((cx + i) * 12.99 + (cz + j) * 78.23) * 43758.5) % 1,
        x = (cx + i + 0.2 + q * 0.6) * s,
        z = (cz + j + 0.2 + ((q * 17) % 1) * 0.6) * s;
      if (!inHero(x, -z)) H.push([x, 62 + q * 25, z, 30 + q * 26]);
    }
  H.sort((a, b) => Math.hypot(a[0] - eye.x, a[2] - eye.z) - Math.hypot(b[0] - eye.x, b[2] - eye.z));
  const A = home.array,
    F = birds.geometry.attributes.iB.array;
  for (let i = 0; i < home.pig; i++) A.set(H[F[i * 4 + 3] % H.length], i * 4);
  home.needsUpdate = true;
}

// ---- airliners ----
const LEN = 38;
const NAVI = []; // lamps: x y z, r g b, mode (0 steady, 1 strobe, 2 beacon, 3 landing), size
function liner() {
  const b = new Build(),
    TAU = Math.PI * 2;
  b.at(0, 0, 0);
  // fuselage: rings along x
  const P = [
      [19, 0.05, -0.6],
      [18.8, 0.42, -0.56],
      [18.3, 0.82, -0.46],
      [17.5, 1.2, -0.31],
      [16.5, 1.53, -0.15],
      [15.2, 1.79, -0.05],
      [13.5, 1.95, 0],
      [-7, 1.95, 0],
      [-11, 1.7, 0.2],
      [-15, 1.1, 0.68],
      [-18.2, 0.42, 1.15],
      [-19, 0.12, 1.25],
    ],
    n = 24,
    at = (i, j) => {
      const [x, r, y] = P[i],
        a = (j / n) * TAU;
      return new THREE.Vector3(x, y + Math.cos(a) * r, Math.sin(a) * r);
    },
    nm = (i, j) => {
      const a = (j / n) * TAU,
        p = P[Math.max(0, i - 1)],
        q = P[Math.min(P.length - 1, i + 1)],
        s = (p[1] - q[1]) / Math.max(0.1, p[0] - q[0]);
      return new THREE.Vector3(-s, Math.cos(a), Math.sin(a)).normalize();
    };
  for (let i = 1; i < P.length; i++)
    for (let j = 0; j < n; j++) {
      const low = Math.cos(((j + 0.5) / n) * TAU) < -0.45,
        tail = i > 8,
        // the flight deck: panes round the front, a frame every third facet
        up = Math.min(j, n - 1 - j),
        pane = i === 4 && up < 6 && j % 3 !== 0;
      b.ink(pane ? [0.015, 0.018, 0.024] : low ? [0.42, 0.43, 0.45] : tail ? [0.02, 0.17, 0.2] : [0.78, 0.78, 0.77], M.metal);
      b.quad(at(i - 1, j), at(i, j), at(i, j + 1), at(i - 1, j + 1), [nm(i - 1, j), nm(i, j), nm(i, j + 1), nm(i - 1, j + 1)]);
    }
  // cabin windows and doors
  b.ink([0.03, 0.035, 0.045], M.metal);
  for (const s of [1, -1]) {
    for (let i = 0; i < 44; i++) b.box(13 - i * 0.53, 0.4, s * 1.9, 0.25, 0.36, 0.06);
    b.ink([0.55, 0.56, 0.57], M.metal);
    for (const x of [14.2, -11])
      b.box(x, -0.45, s * (x > 0 ? 1.86 : 1.62), 0.06, 1.8, 0.08).box(
        x - 0.85,
        -0.45,
        s * (x > 0 ? 1.88 : 1.58),
        0.06,
        1.8,
        0.08,
      );
    b.ink([0.03, 0.035, 0.045], M.metal);
  }
  // a wing panel: root and tip as [leading x, y, z, chord, thickness]
  const panel = (R, T) => {
    const pt = ([x, y, z, c, t]) => [
      new THREE.Vector3(x, y, z),
      new THREE.Vector3(x - c * 0.35, y + t, z),
      new THREE.Vector3(x - c, y, z),
      new THREE.Vector3(x - c * 0.35, y - t * 0.7, z),
    ];
    const a = pt(R),
      c = pt(T);
    for (let i = 0; i < 4; i++) b.quad(a[i], a[(i + 1) % 4], c[(i + 1) % 4], c[i]);
    b.quad(c[0], c[1], c[2], c[3]);
  };
  for (const s of [1, -1]) {
    b.ink([0.5, 0.51, 0.53], M.metal);
    panel([5.2, -1.1, s * 1.5, 7.2, 0.42], [1.2, -0.65, s * 6, 4.3, 0.26]);
    panel([1.2, -0.65, s * 6, 4.3, 0.26], [-4.6, 0.35, s * 17, 1.6, 0.1]);
    // flaps down for landing
    panel([-1.9, -1.35, s * 1.9, 1.7, 0.09], [-3.0, -0.95, s * 6, 1.4, 0.08]);
    panel([-3.0, -0.95, s * 6.3, 1.4, 0.08], [-4.9, -0.35, s * 12, 1.0, 0.06]);
    b.ink([0.02, 0.17, 0.2], M.metal);
    panel([-4.6, 0.35, s * 17, 1.6, 0.1], [-5.9, 2.5, s * 17.7, 0.7, 0.05]);
    b.ink([0.6, 0.61, 0.62], M.metal);
    panel([-14.4, 1.0, s * 0.8, 3.6, 0.16], [-17.4, 1.5, s * 6.2, 1.5, 0.08]);
    // engine
    b.push()
      .move(4.6, -2.15, s * 5.8)
      .tilt(0, Math.PI / 2);
    b.ink([0.7, 0.7, 0.69], M.metal).loft(
      [
        [0.42, -1.2],
        [0.78, 0.2],
        [1.05, 1.6],
        [1.08, 2.7],
        [0.98, 3.0],
      ].map(([r, y]) => [r, -y + 1.6]),
      20,
    );
    b.ink([0.02, 0.02, 0.022]).loft(
      [
        [0.9, -1.38],
        [0, -1.3],
      ],
      20,
    );
    b.pop();
    b.ink([0.5, 0.51, 0.53], M.metal).box(2.4, -1.5, s * 5.8, 3, 0.75, 0.22);
    // wheels
    b.ink([0.03, 0.03, 0.032])
      .box(-1.2, -3.6, s * 3.0, 1.15, 1.1, 0.9)
      .ink([0.5, 0.5, 0.5])
      .rod([-1.2, -2.7, s * 3], [-1.1, -1.1, s * 2.8], 0.13, 0.13, 5);
    NAVI.push([-4.9, 0.5, s * 17.4, s > 0 ? 0.06 : 1.6, s > 0 ? 1.5 : 0.05, s > 0 ? 0.35 : 0.04, 0, 0.26]);
    NAVI.push([-5.4, 0.6, s * 17.6, 6, 6.2, 6.8, 1, 0.4], [4.2, -0.9, s * 2.3, 7, 6.6, 5.6, 3, 0.7]);
  }
  b.ink([0.03, 0.03, 0.032])
    .box(12.6, -3.4, 0, 0.8, 0.8, 0.5)
    .ink([0.5, 0.5, 0.5])
    .rod([12.6, -2.8, 0], [12.4, -1.7, 0], 0.1, 0.1, 5);
  b.ink([0.02, 0.17, 0.2], M.metal);
  // fin
  const fin = (x, y, c, t) => [
    new THREE.Vector3(x, y, 0),
    new THREE.Vector3(x - c * 0.4, y, t),
    new THREE.Vector3(x - c, y, 0),
    new THREE.Vector3(x - c * 0.4, y, -t),
  ];
  const f0 = fin(-11.6, 1.7, 6, 0.22),
    f1 = fin(-16.9, 8.2, 2.3, 0.08);
  for (let i = 0; i < 4; i++) b.quad(f0[i], f0[(i + 1) % 4], f1[(i + 1) % 4], f1[i]);
  NAVI.push(
    [-19.1, 1.3, 0, 1.6, 1.6, 1.5, 0, 0.26],
    [0, 2.05, 0, 3.4, 0.12, 0.05, 2, 0.4],
    [0, -2.05, 0, 3.4, 0.12, 0.05, 2, 0.4],
    [12.4, -2.0, 0, 7, 6.6, 5.6, 3, 0.65],
  );
  return b.geo();
}
const LAMP_VS = `
attribute vec4 aL, aK, iA, iC;
uniform vec3 uEye;
uniform vec2 uRes;
uniform float uClock, uNight;
varying vec3 vC2;
varying float vS2;
void main() {
  float q = cos(iC.x), r = sin(iC.x);
  vec3 p = vec3(aL.x * q - aL.y * r, aL.x * r + aL.y * q, aL.z);
  q = cos(iA.w);
  r = sin(iA.w);
  p = vec3(p.x * q + p.z * r, p.y, -p.x * r + p.z * q) + iA.xyz;
  vec3 ahead = vec3(q, 0., -r), V = uEye - p;
  float d = length(V), t = fract(uClock / 1.15 + iC.w), m = aL.w, k = 1.;
  if (m > .5 && m < 1.5) k = t < .045 || (t > .11 && t < .155) ? 1. : 0.;
  else if (m > 1.5 && m < 2.5) k = pow(max(0., sin(fract(uClock / 1.05 + iC.w) * 3.1416 * 2.)), 10.);
  else if (m > 2.5) k = .04 + 3. * pow(max(0., dot(ahead, V / d)), 9.);
  k *= mix(.25, 1., uNight) * exp(-d / 9000.);
  float px = aK.w * uRes.y * projectionMatrix[1][1] / d * (1. + 1.5 * step(2.5, m)), s = max(px, 2.4);
  vC2 = aK.rgb * k * min(1., .22 + px / s) * 1.6;
  vS2 = s;
  gl_PointSize = min(s * 2., 60.);
  gl_Position = projectionMatrix * viewMatrix * vec4(p, 1.);
}`;
// final approach: threshold of the runway in city metres and the course, three degrees down
const [runX, runY] = CITY.runway?.at || [],
  RUN = { x: runX, y: runY, a: ((CITY.runway?.heading || 0) * Math.PI) / 180 },
  FAST = 74,
  GAP = 9800;
let plane, lamps, A, C;
const COUNT = 3;
function aircraft() {
  const g0 = liner(),
    g = new THREE.InstancedBufferGeometry();
  for (const k in g0.attributes) g.setAttribute(k, g0.attributes[k]);
  A = new THREE.InstancedBufferAttribute(new Float32Array(COUNT * 4), 4).setUsage(THREE.DynamicDrawUsage);
  C = new THREE.InstancedBufferAttribute(new Float32Array(COUNT * 4), 4);
  const B = new THREE.InstancedBufferAttribute(new Float32Array(COUNT * 4).fill(0.8), 4);
  for (let i = 0; i < COUNT; i++) C.array.set([0.045, 0, 0, i * 0.37], i * 4);
  g.setAttribute('iA', A).setAttribute('iB', B).setAttribute('iC', C);
  g.instanceCount = COUNT;
  plane = new THREE.Mesh(g, moving(mat(PLAIN_VS, COMMON + LM_FS, {}, { side: 2 })));
  const l = new THREE.InstancedBufferGeometry();
  l.setAttribute('position', new THREE.BufferAttribute(new Float32Array(NAVI.length * 3), 3));
  l.setAttribute('aL', new THREE.BufferAttribute(new Float32Array(NAVI.flatMap((q) => [q[0], q[1], q[2], q[6]])), 4));
  l.setAttribute('aK', new THREE.BufferAttribute(new Float32Array(NAVI.flatMap((q) => [q[3], q[4], q[5], q[7]])), 4));
  l.setAttribute('iA', A).setAttribute('iC', C);
  l.instanceCount = COUNT;
  lamps = new THREE.Points(
    l,
    mat(
      LAMP_VS,
      COMMON + PT_FS,
      { uRes: RES, uClock: clock },
      { blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneFactor, depthWrite: false },
    ),
  );
  for (const o of [plane, lamps]) {
    o.frustumCulled = false;
    o.matrixAutoUpdate = false;
    scene.add(o);
  }
  plane.name = 'airliners';
  plane.renderOrder = 1;
  lamps.renderOrder = 5;
}
export function init() {
  later(flocks);
  if (CITY.runway) later(aircraft);
  hooks.resize.push((W, H) => (uPx.value = 0.9 / H));
  uPx.value = 0.9 / (innerHeight * (Q.scale || 1));
}
export function update(dt, eye) {
  clock.value += Math.min(dt, 1.5);
  if (birds) {
    const rain = G.uRain.value,
      h = hour,
      day = ss(5.7, 6.4, h) * (1 - ss(18.1, 18.7, h));
    kinds.value.set(
      day * (1 - 0.85 * rain),
      Math.max(ss(5.6, 6, h) * (1 - ss(7.5, 9, h)), ss(15.8, 17, h) * (1 - ss(18.3, 18.9, h)), 0.14 * day) * (1 - 0.6 * rain),
      ss(17.9, 18.3, h) * (1 - ss(19.6, 21, h)) * (1 - rain) * (eye.y < 150 ? 1 : 0),
    );
    birds.visible = eye.y < 900 && kinds.value.x + kinds.value.y + kinds.value.z > 0.01;
    if (birds.visible) settle(eye);
  }
  if (!plane) return;
  // the airport all but closes in the small hours
  const quiet = hour > 1.5 && hour < 5 ? 1 : COUNT;
  for (let i = 0; i < COUNT; i++) {
    const s = 31500 - ((clock.value * FAST + i * GAP + 700) % (GAP * COUNT)),
      x = RUN.x - Math.cos(RUN.a) * s,
      y = RUN.y - Math.sin(RUN.a) * s;
    A.array.set([x, i < quiet ? 15 + s * 0.0524 : -900, -y, RUN.a], i * 4);
  }
  A.needsUpdate = true;
}
