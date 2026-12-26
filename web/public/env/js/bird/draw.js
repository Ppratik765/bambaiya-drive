// Draws the tuk-tuk after the picture has been antialiased, in a small multisampled target of its own that covers just the part of the
// screen it needs. It moves with the camera, so the temporal antialiasing and the shutter blur, which only know about a world that
// stands still, would smear it. Its light goes on in layers: what it throws on the city, its shadow, the glow under the wheels, the
// thing itself, the jets, and the trails it leaves.
import * as THREE from 'three';
import * as E from '../engine.js';
import { hooks, later } from '../hooks.js';
import { COMMON } from '../glsl.js';
import { STEPS, start, WHEEL, BARS, JET, LAMP, TAIL } from './tuk.js';
import { VS, FS, BEHIND, sheet } from './skin.js';
const v = (x) => ({ value: x }),
  { Vector2: V2, Vector3: V3, Vector4: V4, Matrix4: M4 } = THREE;

const U = {
  uB: v(new M4()), // its space to world, but measured from the eye: twenty kilometres out, millimetres would be lost otherwise
  uW: { value: Array.from({ length: 5 }, () => new M4()) }, // the wheels and the bars
  uEye: v(new V3()), // the eye and the sun, seen from the tuk-tuk
  uSunL: v(new V3()),
  uWind: v(0.5),
  uThrust: v(0.3), // of the jets, 0..1
  uLift: v(1), // of the wheels
  uSpin: v(0),
  uBrake: v(0),
  uLamp: v(1), // how far its lamps are up, day to night
  tMark: v(null),
  tD: v(null),
  uFull: v(new V2(1, 1)),
  uOff: v(new V2()),
  uEv: v(1), // exposure of the picture
  uFine: v(1), // pixels of its own target to one of the picture
  uNF: v(new V2(1, 1000)),
  uGlow: v(new V3()), // light of the city from below
  uFill: v(new V3()), // and of the sky from above, once the sun is down
};

// ---- what glows in the air: jets and the cushion under the wheels, marched through in the tuk-tuk's own space ----
const AIR_VS = `
uniform mat4 uB;
uniform vec3 uEye;
varying vec3 vR;
varying float vZ;
void main() {
  vR = position - uEye;
  gl_Position = projectionMatrix * vec4(mat3(viewMatrix) * (uB * vec4(position, 1.)).xyz, 1.);
  vZ = gl_Position.w;
}
`;
const AIR_FS = `
uniform vec3 uEye;
uniform float uTime, uFrame, uThrust, uLift, uLamp, uPart, uWind;
uniform vec3 uLo, uHi, uWh[3];
uniform sampler2D tNoise;
${BEHIND}
varying vec3 vR;
varying float vZ;
void main() {
  vec3 R = normalize(vR), I = 1. / (R + vec3(1e-6)), a = (uLo - uEye) * I, b = (uHi - uEye) * I, n = min(a, b), f = max(a, b);
  float t0 = max(max(n.x, max(n.y, n.z)), .05), t1 = min(f.x, min(f.y, f.z));
  // stop at whatever of the city is in front
  t1 = min(t1, deep() * length(vR) / max(vZ, .01));
  if (t1 <= t0) discard;
  float N = uPart < .5 ? 14. : 22., dt = (t1 - t0) / N;
  float j = fract(52.9829189 * fract(dot(gl_FragCoord.xy + 5.588238 * mod(uFrame, 16.), vec2(.06711056, .00583715))));
  vec3 c = vec3(0.);
  for (float i = 0.; i < N; i++) {
    vec3 p = uEye + R * (t0 + (i + j) * dt);
    if (uPart > .5) {      // two flames: a white needle with knots of light in it, blue round that, orange where it dies
      float s = (${JET[0].toFixed(3)} - p.x), L = .8 + 2.2 * uThrust;
      if (s < 0.) continue;
      vec2 q = vec2(p.y - ${(JET[1] - 0.03).toFixed(3)}, abs(p.z) - ${JET[2].toFixed(3)});
      float k = s / L, tb = texture2D(tNoise, vec2(s * .55 - uTime * 2.3, p.z * .5 + p.y)).g - .5;
      q += tb * .11 * k;
      float r = length(q), wd = .108 * (1. - .62 * k);
      float fade = pow(max(1. - k, 0.), 1.35) * smoothstep(-.02, .06, s);
      float core = exp(-r * r / (wd * wd * .13)) * smoothstep(.75, 0., k), skin = exp(-r * r / (wd * wd * .75));
      float knot = .62 + .55 * pow(abs(cos(s * 13. / (.6 + .5 * uThrust))), 5.);
      c += (vec3(.85, .94, 1.) * core * 26. * knot + mix(vec3(.10, .40, 1.), vec3(.95, .22, .55), smoothstep(.25, .85, k + tb * .5)) * skin * 7.) * fade * (.25 + uThrust);
    } else {               // a cushion of blue light under each wheel
      for (int w_ = 0; w_ < 3; w_++) {
        vec3 q = p - uWh[w_];
        float r = length(q.xz) / .30, dn = -q.y;
        if (dn < 0.) continue;
        float tb = texture2D(tNoise, q.xz * .7 + vec2(uTime * .4, dn - uTime * 1.6)).g;
        c += vec3(.03, .50, 1.) * exp(-r * r * (1.6 - .5 * min(dn, 1.))) * exp(-dn * 3.4) * (.55 + .9 * tb) * 5.5 * uLift;
      }
    }
  }
  gl_FragColor = vec4(c * dt * mix(.45, 1., uLamp), 0.);
}
`;
// round glows: lamps, sign, tubes. Each a square that faces the eye
const HALO_VS = `
attribute vec4 iP, iC;
uniform mat4 uB;
uniform vec3 uEye;
varying vec2 vQ;
varying vec3 vK;
varying float vZ;
void main() {
  vec4 m = vec4(mat3(viewMatrix) * (uB * vec4(iP.xyz, 1.)).xyz, 1.);
  vZ = -m.z;
  m.xy += position.xy * iP.w;
  vQ = position.xy;
  // each looks forward or back; from the other side the bodywork is in the way
  float to = normalize(uEye - iP.xyz).x * sign(iP.x);
  vK = iC.rgb * iC.a * smoothstep(-.05, .45, to);
  gl_Position = projectionMatrix * m;
}
`;
const HALO_FS = `
uniform float uLamp;
${BEHIND}
varying vec2 vQ;
varying vec3 vK;
varying float vZ;
void main() {
  float r = dot(vQ, vQ), z = deep() - vZ;
  if (r > 1.) discard;
  float g = .06 / (r + .05) - .06 / 1.05 + .5 * exp(-r * 26.);
  gl_FragColor = vec4(vK * max(g, 0.) * uLamp * smoothstep(-.3, .3, z), 0.);
}
`;
// ribbons of light behind the lamps and the wheels: places it has been, joined up and turned to the eye
const TRAIL_VS = `
attribute vec3 aP, aD;
attribute vec4 aK;   // age 0..1, side, width, kind
uniform vec3 uCam;
varying vec4 vK;
varying float vZ;
void main() {
  vec3 q = aP - uCam, s = normalize(cross(aD, q) + vec3(0., 1e-5, 0.));
  q += s * aK.y * aK.z;
  vK = aK;
  vec4 m = vec4(mat3(viewMatrix) * q, 1.);
  vZ = -m.z;
  gl_Position = projectionMatrix * m;
}
`;
const TRAIL_FS = `
uniform float uLamp, uPower;
${BEHIND}
varying vec4 vK;
varying float vZ;
void main() {
  float x = abs(vK.y), z = deep() - vZ, f = pow(max(1. - vK.x, 0.), 1.6) * smoothstep(0., .04, vK.x);
  vec3 c = vK.w < .5 ? vec3(1., .035, .05) : vK.w < 1.5 ? vec3(.03, .55, 1.) : vec3(1., .05, .42);
  float core = exp(-x * x * 34.), g = exp(-x * x * 5.) * .20;
  gl_FragColor = vec4((c * (g + core * .42) + vec3(1., .8, .8) * core * core * .08) * f * uPower * uLamp * smoothstep(0., .5, z) * smoothstep(1.5, 8., vZ), 0.);
}
`;
// which way a surface faces, from three neighbours in the depth of the scene (its pixels may be coarser than those of the picture)
const FACING = `
vec3 stood(vec2 u) {
  float z = textureLod(tD, u, 0.).r;
  z = uNF.x * uNF.y / (uNF.y - z * (uNF.y - uNF.x));
  return (uF + (u.x * 2. - 1.) * uR + (u.y * 2. - 1.) * uU) * z;
}
vec3 facing(vec2 u) {
  vec2 h = 1. / vec2(textureSize(tD, 0));
  u = (floor(u / h) + .5) * h;
  vec3 a = stood(u);
  return cross(stood(u + vec2(h.x, 0.)) - a, stood(u + vec2(0., h.y)) - a);
}
`;
// Its light on the city: the headlamp far ahead, blue from the wheels and pink from the eaves on whatever is close. Worked out from the
// depth of the finished picture, whose own brightness stands in for how light the surface is.
const THROW_FS = `
uniform sampler2D tD, tC;
uniform vec3 uCam, uR, uU, uF, uAt, uEye;
uniform mat3 uInv;
uniform vec2 uNF;
uniform float uLamp, uLift, uThrust, uEv, uWet;
varying vec2 vUv;
${FACING}
void main() {
  float z = textureLod(tD, vUv, 0.).r;
  if (z >= 1.) discard;
  z = uNF.x * uNF.y / (uNF.y - z * (uNF.y - uNF.x));
  vec3 q = (uF + (vUv.x * 2. - 1.) * uR + (vUv.y * 2. - 1.) * uU) * z - uAt;   // from the tuk-tuk, world axes
  if (dot(q, q) > 14400.) discard;
  vec3 N = facing(vUv);
  N /= max(length(N), 1e-7);
  if (dot(N, uAt + q) > 0.) N = -N;
  vec3 L = uInv * q, M = uInv * N, c = vec3(0.);
  // the lamp: a warm cone, hot in the middle, dipped a little
  vec3 b = L - vec3(${LAMP.join(', ')});
  float d = length(b);
  vec3 u = b / max(d, .01);
  float a = acos(clamp(dot(u, normalize(vec3(1., -.13, 0.))), -1., 1.));
  c += vec3(1., .90, .74) * (1.15 * exp(-a * a * 60.) + .28 * exp(-a * a * 9.)) * max(dot(M, -u), 0.) * 42. / (d * d * .16 + 9.) * smoothstep(120., 60., d);
  // under it
  vec3 g = L - vec3(-.1, .1, 0.);
  float r2 = dot(g, g);
  c += (vec3(.03, .46, 1.) * 5.5 * uLift * smoothstep(.2, -.6, normalize(g).y) + vec3(1., .05, .40) * 1.3) * (max(dot(M, -normalize(g)), 0.) * .85 + .15) / (r2 * .55 + 1.2) * smoothstep(900., 200., r2);
  g = L - vec3(-2.6, .3, 0.);
  r2 = dot(g, g);
  c += vec3(.9, .5, .3) * 2.4 * uThrust * (max(dot(M, -normalize(g)), 0.) * .8 + .2) / (r2 * .8 + 1.) * smoothstep(400., 60., r2);
  vec3 s = textureLod(tC, vUv, 0.).rgb;
  float al = .10 + .16 * smoothstep(.0, .6, dot(s, vec3(.3, .6, .1)) * uEv);
  c *= al * uLamp;
  if (c.r + c.g + c.b < 2e-4) discard;
  gl_FragColor = vec4(c, 0.);
}
`;
// Its shadow on whatever the sun finds beneath it: roof and tub as a few fat bars, looked at from the sun, going soft with the distance.
const CAST_FS = `
uniform sampler2D tD;
uniform vec3 uR, uU, uF, uAt, uSX, uSY;
uniform vec2 uNF;
uniform vec4 uBar[8];  // both ends, metres across the rays
uniform vec2 uFat[8];  // half the width at each end
varying vec2 vUv;
${FACING}
void main() {
  float z = textureLod(tD, vUv, 0.).r;
  if (z >= 1.) discard;
  z = uNF.x * uNF.y / (uNF.y - z * (uNF.y - uNF.x));
  vec3 P = uCam + (uF + (vUv.x * 2. - 1.) * uR + (vUv.y * 2. - 1.) * uU) * z, d = P - uAt;
  vec3 N = normalize(facing(vUv) + 1e-9);
  float s = -dot(d, uSun);
  vec2 q = vec2(dot(d, uSX), dot(d, uSY));
  if (s < .15 || s > 80. || dot(q, q) > 12.) discard;
  if (dot(N, uCam - P) < 0.) N = -N;
  float nl = dot(N, uSun);
  if (nl < .06) discard;
  float m = 9., soft = .012 + .0055 * s;
  for (int i = 0; i < 8; i++) {
    vec2 a = uBar[i].xy, b = uBar[i].zw - a;
    float t = clamp(dot(q - a, b) / max(dot(b, b), 1e-5), 0., 1.);
    m = min(m, length(q - a - b * t) - mix(uFat[i].x, uFat[i].y, t));
  }
  float k = smoothstep(soft, -soft, m) * min(1., .5 / soft) * smoothstep(80., 55., s);
  if (k < .004) discard;
  vec3 w = vec3(.3, .6, .1);
  float sun = dot(uSunCol, w) * nl * shadow(P, N) * cloudSh(P.xz), sky = dot(mix(uGndCol, uSkyCol, N.y * .5 + .5), w);
  gl_FragColor = vec4(0., 0., 0., k * sun / (sun + sky));
}
`;
// standing on a roof it keeps the light of the sky off the ground between its wheels
const SPOT_VS = `
uniform vec4 uFoot;  // place, height of the body above it
uniform vec3 uCam;
uniform vec2 uWay;
varying vec2 vQ;
varying float vZ;
void main() {
  vQ = position.xy;
  vec2 q = position.xy * vec2(2.3, 1.5);
  vec4 m = vec4(mat3(viewMatrix) * (uFoot.xyz + vec3(q.x * uWay.x - q.y * uWay.y, .03, q.x * uWay.y + q.y * uWay.x) - uCam), 1.);
  vZ = -m.z;
  gl_Position = projectionMatrix * m;
}
`;
const SPOT_FS = `
uniform vec4 uFoot;
${BEHIND}
varying vec2 vQ;
varying float vZ;
void main() {
  if (deep() < vZ - .12) discard;
  float d = dot(vQ, vQ);
  gl_FragColor = vec4(0., 0., 0., .72 * exp(-3.2 * d * d) * smoothstep(1., .8, d) * (1. - smoothstep(.9, 3.4, uFoot.w)));
}
`;
const BAR = Array.from({ length: 8 }, () => new V4()),
  FAT = Array.from({ length: 8 }, () => new V2()),
  SX = new V3(),
  SY = new V3(),
  A = new V3(),
  B = new V3();
// the bars of the shadow, in its own metres: canopy, tub, nose
const SHAPE = [
  [-1.3, 1.85, -0.45, 0.9, 1.85, -0.45, 0.33],
  [-1.3, 1.85, 0.45, 0.9, 1.85, 0.45, 0.33],
  [-1.3, 1.85, 0, 0.9, 1.85, 0, 0.33],
  [-1.2, 0.7, -0.33, -0.1, 0.55, -0.33, 0.33],
  [-1.2, 0.7, 0.33, -0.1, 0.55, 0.33, 0.33],
  [-1.2, 1, 0, 0.4, 0.8, 0, 0.36],
  [0.9, 0.7, -0.3, 0.9, 0.7, 0.3, 0.33],
  [0.9, 0.6, 0, 1.45, 0.6, 0, 0.18],
];
function shape() {
  const sun = E.G.uSun.value,
    M = bird.matrix,
    flat = (p) => {
      p.applyMatrix4(M).sub(bird.centre);
      return [p.dot(SX), p.dot(SY)];
    };
  SX.set(-sun.z, 0, sun.x).normalize();
  SY.crossVectors(sun, SX);
  SHAPE.forEach(([a, b, c, d, e, f, r], i) => {
    const p = flat(A.set(a, b, c)),
      q = flat(B.set(d, e, f));
    BAR[i].set(p[0], p[1], q[0], q[1]);
    FAT[i].set(r, r);
  });
}

// ---- the stage ----
let scene,
  under,
  over_,
  streaks,
  jets,
  tgt,
  full,
  layer,
  copy,
  put,
  lay,
  cast,
  beam,
  size = 0;
export const bird = {
  on: false,
  matrix: new M4(), // its space to world
  radius: 1, // metres round the centre that the drawing must cover
  centre: new V3(),
  shade: false, // the sun is out and there is something below for the shadow to fall on
  foot: new V4(0, 0, 0, 9), // the ground below: x, y, z and how far down it is
  way: new V2(1, 0),
};
const S_ = { uFoot: v(bird.foot), uWay: v(bird.way) };
let spot;
const col = new V3();
// trails: rings of places, one for each lamp or wheel
const LONG = 46,
  WAYS = [
    [TAIL, 1, 0, 0.075],
    [TAIL, -1, 0, 0.075],
    [[-0.95, 0.28, 0.86], 1, 1, 0.03],
    [[-0.95, 0.28, 0.86], -1, 1, 0.03],
  ];
const trail = { n: 0, gap: 0, P: null, geo: null, last: new V3() };
function trails() {
  const g = new THREE.BufferGeometry(),
    n = WAYS.length * LONG * 2,
    I = [];
  for (const [k, w] of [
    ['aP', 3],
    ['aD', 3],
    ['aK', 4],
  ])
    g.setAttribute(k, new THREE.BufferAttribute(new Float32Array(n * w), w).setUsage(THREE.DynamicDrawUsage));
  WAYS.forEach((_, w) => {
    for (let i = 0; i < LONG - 1; i++) {
      const o = (w * LONG + i) * 2;
      I.push(o, o + 1, o + 2, o + 2, o + 1, o + 3);
    }
  });
  g.setIndex(I);
  trail.geo = g;
  trail.P = WAYS.map(() => Array.from({ length: LONG }, () => new V3()));
  return g;
}
const SPAN = 1.05; // seconds a trail lasts
/** Remember where the lamps are now. dt 0: forget the past, as after a jump */
export function mark(dt) {
  if (!trail.geo) return;
  const far = trail.last.distanceTo(bird.centre) > 60;
  trail.last.copy(bird.centre);
  trail.gap += dt;
  const each = SPAN / (LONG - 2),
    fresh = !dt || far || !trail.n;
  const steps = fresh ? LONG : Math.min(LONG, Math.floor(trail.gap / each));
  if (!fresh) trail.gap -= steps * each;
  else trail.gap = 0;
  WAYS.forEach(([p, s], w) => {
    const P = trail.P[w];
    A.set(p[0], p[1], p[2] * s).applyMatrix4(bird.matrix);
    if (fresh) P.forEach((q) => q.copy(A));
    else {
      // a slow frame passes several places at once: fill them in along the line
      B.copy(P[0]);
      for (let k = 0; k < steps; k++) {
        const q = P.pop();
        q.copy(B).lerp(A, (k + 1) / steps);
        P.splice(1, 0, q);
      }
      P[0].copy(A);
    }
  });
  trail.n = 1;
  const { aP, aD, aK } = trail.geo.attributes;
  WAYS.forEach(([, , kind, wide], w) => {
    const P = trail.P[w];
    for (let i = 0; i < LONG; i++) {
      const p = P[i],
        a = P[Math.max(i - 1, 0)],
        b = P[Math.min(i + 1, LONG - 1)],
        age = i ? Math.min(1, ((i - 1) * each + trail.gap) / SPAN) : 0,
        o = (w * LONG + i) * 2;
      col.subVectors(b, a);
      for (let k = 0; k < 2; k++) {
        aP.setXYZ(o + k, p.x, p.y, p.z);
        aD.setXYZ(o + k, col.x, col.y, col.z);
        aK.setXYZW(o + k, age, k * 2 - 1, wide * (1 + 2.2 * age), kind);
      }
    }
  });
  aP.needsUpdate = aD.needsUpdate = aK.needsUpdate = true;
}
const HALOS = [
  // place, size, colour, strength
  [-1.56, 0.815, 0.515, 0.42, 1, 0.04, 0.02, 0.34],
  [-1.56, 0.815, -0.515, 0.42, 1, 0.04, 0.02, 0.34],
  [-1.6, 0.725, 0, 0.62, 1, 0.06, 0.42, 0.26],
  [-1.37, 2.1, 0, 0.7, 1, 0.55, 0.16, 0.14],
  [1.58, 0.86, 0, 1.1, 1, 0.88, 0.7, 1.1],
  [1.18, 0.84, 0.42, 0.4, 1, 0.88, 0.7, 0.3],
  [1.18, 0.84, -0.42, 0.4, 1, 0.88, 0.7, 0.3],
  [-1.84, 0.3, 0.3, 0.8, 0.4, 0.6, 1, 0.55],
  [-1.84, 0.3, -0.3, 0.8, 0.4, 0.6, 1, 0.55],
];
let halo;
export let ready = false;
export function init() {
  scene = new THREE.Scene();
  under = new THREE.Scene();
  over_ = new THREE.Scene();
  E.stages.push(scene, under, over_);
  U.tMark.value = sheet();
  const add = (S, g, vs, fs, o, u = U) => {
    const m = new THREE.Mesh(g, E.mat(vs, fs, u, o));
    m.frustumCulled = false;
    m.matrixAutoUpdate = false;
    S.add(m);
    return m;
  };
  const light = {
    side: 2,
    depthTest: false,
    depthWrite: false,
    transparent: true,
    blending: THREE.CustomBlending,
    blendSrc: THREE.OneFactor,
    blendDst: THREE.OneFactor,
    blendSrcAlpha: THREE.ZeroFactor,
    blendDstAlpha: THREE.OneFactor,
  };
  // the model, a piece at a time
  const mesh = start();
  let i = 0;
  const go = () => {
    STEPS[i++](mesh);
    if (i < STEPS.length) return later(go);
    add(scene, mesh.geo(), VS, FS, { side: 2 });
    ready = true;
  };
  go();
  spot = add(scene, new THREE.PlaneGeometry(2, 2), SPOT_VS, SPOT_FS, { side: 2, depthWrite: false }, { ...U, ...S_ });
  spot.renderOrder = -1;
  const box = (lo, hi) => {
    const g = new THREE.BoxGeometry(hi[0] - lo[0], hi[1] - lo[1], hi[2] - lo[2]);
    return g.translate((hi[0] + lo[0]) / 2, (hi[1] + lo[1]) / 2, (hi[2] + lo[2]) / 2);
  };
  const air = (S, lo, hi, part) =>
    add(S, box(lo, hi), AIR_VS, AIR_FS, { ...light, side: THREE.BackSide }, {
      ...U,
      uPart: v(part),
      uLo: v(new V3(...lo)),
      uHi: v(new V3(...hi)),
      uWh: { value: WHEEL.map((w) => new V3(w[0], 0.24, w[2] ? Math.sign(w[2]) * 0.78 : 0)) },
    }); // prettier-ignore
  air(under, [-1.6, -1.1, -1.4], [1.95, 0.3, 1.4], 0);
  jets = air(over_, [-5, -0.1, -0.7], [-1.74, 0.7, 0.7], 1);
  halo = new THREE.InstancedBufferGeometry();
  halo.setAttribute('position', new THREE.BufferAttribute(new Float32Array([-1, -1, 0, 1, -1, 0, 1, 1, 0, -1, 1, 0]), 3));
  halo.setIndex([0, 1, 2, 0, 2, 3]);
  halo.setAttribute('iP', new THREE.InstancedBufferAttribute(new Float32Array(HALOS.flatMap((h) => h.slice(0, 4))), 4));
  halo.setAttribute('iC', new THREE.InstancedBufferAttribute(new Float32Array(HALOS.flatMap((h) => h.slice(4, 8))), 4));
  halo.instanceCount = HALOS.length;
  add(over_, halo, HALO_VS, HALO_FS, light);
  streaks = add(under, trails(), TRAIL_VS, TRAIL_FS, light, { ...U, uPower: v(1) });
  copy = E.post('uniform sampler2D tC;varying vec2 vUv;void main(){gl_FragColor=vec4(textureLod(tC,vUv,0.).rgb,1.);}', {
    tC: v(0),
  });
  // Lays the tuk-tuk over the picture. How much of the picture an edge lets through is worked out for the picture as it will be seen,
  // not for its light, or a bright edge would creep over a dark street and a dark one shrink against the sky.
  put = E.post(
    `uniform sampler2D tB, tC;
    uniform vec4 uAt;
    uniform float uEv;
    varying vec2 vUv;
    float top(vec3 c) { return max(c.r, max(c.g, c.b)); }
    void main() {
      vec2 u = (vUv - uAt.xy) * uAt.zw;
      if (any(lessThan(u, vec2(0.))) || any(greaterThan(u, vec2(1.)))) discard;
      vec4 b = texture2D(tB, u);
      float a = b.a;
      if (a < .002) discard;
      vec3 c = b.rgb / a;
      c /= max(1. - top(c) * uEv, .02);
      vec3 w = vec3(.3, .6, .1);
      float f = dot(c, w) * uEv, g = dot(textureLod(tC, vUv, 0.).rgb, w) * uEv;
      float t = mix(g / (1. + g), f / (1. + f), a), d = f - g;
      a = abs(d) < .02 ? a : clamp((t / max(1. - t, .02) - g) / d, 0., 1.);
      gl_FragColor = vec4(c * a, a);
    }`,
    { tB: v(0), tC: v(0), uAt: v(new V4()), uEv: U.uEv },
  );
  lay = E.post('uniform sampler2D tB;varying vec2 vUv;void main(){gl_FragColor=textureLod(tB,vUv,0.);}', { tB: v(0) });
  const over = {
    transparent: true,
    blending: THREE.CustomBlending,
    blendSrc: THREE.OneFactor,
    blendDst: THREE.OneMinusSrcAlphaFactor,
    blendSrcAlpha: THREE.OneFactor,
    blendDstAlpha: THREE.OneMinusSrcAlphaFactor,
  };
  Object.assign(put, over);
  Object.assign(lay, over);
  cast = E.post(COMMON + CAST_FS, {
    ...E.G,
    tD: U.tD,
    uNF: U.uNF,
    uR: v(new V3()),
    uU: v(new V3()),
    uF: v(new V3()),
    uAt: v(bird.centre),
    uSX: v(SX),
    uSY: v(SY),
    uBar: v(BAR),
    uFat: v(FAT),
  });
  Object.assign(cast, over);
  beam = E.post('precision highp float;' + THROW_FS, {
    ...E.G,
    ...U,
    tC: v(0),
    uR: cast.uniforms.uR,
    uU: cast.uniforms.uU,
    uF: cast.uniforms.uF,
    uAt: v(new V3()),
    uInv: v(new THREE.Matrix3()),
  });
  Object.assign(beam, light);
  hooks.resize.push(targets);
  if (E.dbg.T.w) targets(E.dbg.T.ow, E.dbg.T.oh);
  hooks.pass.resolved.push({ on: () => bird.on, run });
}
let W = 1,
  H = 1;
function targets(iw, ih, rt, w = iw, h = ih) {
  W = w;
  H = h;
  full?.dispose();
  layer?.dispose();
  full = layer = null;
}
// p: { fold: 0 wheels down .. 1 laid flat, steer: radians, spin, thrust, lift, brake, wind }
const Q = new THREE.Quaternion(),
  EU = new THREE.Euler();
export function setPose(p) {
  const f = p.fold;
  WHEEL.forEach(([x, y, z], i) => {
    const s = Math.sign(z);
    // the outside turns up; the front one goes down on its right side
    EU.set(-(s || 1) * (Math.PI / 2) * f, i ? 0 : p.steer * (1 - f), -p.roll * (1 - f) , 'YXZ');
    U.uW.value[i + 1].compose(A.set(x + (i ? 0 : 0.04 * f), y + 0.01 * f, z + s * 0.19 * f), Q.setFromEuler(EU), B.set(1, 1, 1));
  });
  EU.set(0, p.steer, 0, 'YXZ');
  U.uW.value[4].compose(A.set(...BARS), Q.setFromEuler(EU), B.set(1, 1, 1));
  U.uSpin.value = p.spin;
  U.uThrust.value = p.thrust;
  U.uLift.value = p.lift;
  U.uBrake.value = p.brake;
  U.uWind.value = p.wind;
}
const cam = new THREE.PerspectiveCamera(),
  q = new V3(),
  inv = new M4();
cam.matrixAutoUpdate = cam.matrixWorldAutoUpdate = false;
const sky_ = new THREE.PerspectiveCamera();
sky_.matrixAutoUpdate = sky_.matrixWorldAutoUpdate = false;
function run(c, src) {
  const k = c.camera,
    r = c.renderer;
  // the square of the screen the tuk-tuk is in
  q.copy(bird.centre).applyMatrix4(k.matrixWorldInverse);
  if (q.z > -0.15) return src;
  const P = k.projectionMatrix.elements,
    d = -q.z,
    half = Math.min((bird.radius * P[5]) / Math.max(d - bird.radius * 0.35, 0.3), 1.6),
    want = Math.ceil((half * H) / 2) + 2, // half the side, in pixels
    cx = (q.x * P[0]) / d, // the camera's own projection is still jittered here, so use only its scale
    cy = (q.y * P[5]) / d;
  let x0 = Math.floor((cx * 0.5 + 0.5) * W - want),
    x1 = Math.ceil((cx * 0.5 + 0.5) * W + want),
    y0 = Math.floor((cy * 0.5 + 0.5) * H - want),
    y1 = Math.ceil((cy * 0.5 + 0.5) * H + want);
  x0 = Math.max(0, x0);
  y0 = Math.max(0, y0);
  x1 = Math.min(W, x1);
  y1 = Math.min(H, y1);
  if (x1 - x0 < 4 || y1 - y0 < 4) return src;
  // Twice as fine as the picture, on top of the multisampling: thin chrome and scallops would crawl otherwise
  const w = Math.max(x1 - x0, y1 - y0),
    fine = Math.min(E.Q.out ? 1 : E.Q.near < 2000 ? 1.5 : 2, 1536 / w),
    side = Math.min(Math.ceil((w * fine) / 64) * 64, 1536);
  if (!tgt || side > size || side < size * 0.55) {
    tgt?.dispose();
    size = side;
    tgt = E.rt(size, size, { depthBuffer: true, samples: 4 });
  }
  // a projection for exactly that square, lined up with the pixels of the main picture
  cam.projectionMatrix.set(
    P[0], 0, 0, 0,
    0, P[5], 0, 0,
    0, 0, 1, 0,
    0, 0, -1, 0,
  ); // prettier-ignore
  const n = Math.max(0.05, d - bird.radius * 2.5),
    f = d + bird.radius * 2.5,
    m = cam.projectionMatrix.elements;
  m[10] = -(f + n) / (f - n);
  m[14] = (-2 * f * n) / (f - n);
  const sx = (W * fine) / size,
    sy = (H * fine) / size,
    ox = -1 - ((2 * x0) / W - 1) * sx,
    oy = -1 - ((2 * y0) / H - 1) * sy;
  m[0] *= sx;
  m[5] *= sy;
  m[8] = -ox;
  m[9] = -oy;
  cam.projectionMatrixInverse.copy(cam.projectionMatrix).invert();
  cam.matrixWorld.copy(k.matrixWorld);
  cam.matrixWorldInverse.copy(k.matrixWorldInverse);
  U.uEye.value.setFromMatrixPosition(k.matrixWorld).applyMatrix4(inv.copy(bird.matrix).invert());
  U.uSunL.value.copy(E.G.uSun.value).transformDirection(inv);
  U.uB.value.copy(bird.matrix);
  const t = U.uB.value.elements,
    at = k.matrixWorld.elements;
  for (let i = 12; i < 15; i++) t[i] -= at[i];
  U.tD.value = c.D;
  U.uFull.value.set(W, H);
  U.uOff.value.set(x0, y0);
  U.uFine.value = fine;
  U.uEv.value = c.exposure || 1;
  U.uNF.value.copy(c.nf);
  // lamplight and shop light from the streets, strongest low down
  const nt = E.G.uNight.value;
  U.uGlow.value.copy(col.set(0.34, 0.25, 0.17)).multiplyScalar(nt * (0.34 + 0.5 * Math.exp(-Math.max(bird.centre.y, 0) / 45)));
  // comes on as the sun goes down, well before the lamps do
  const y = Math.max(0, Math.min(1, (0.16 - E.sky.uSun.value.y) / 0.17));
  U.uFill.value.set(0.17, 0.18, 0.21).multiplyScalar(y * y * (3 - 2 * y) * (1 - 0.45 * nt));
  U.uLamp.value = 0.16 + 0.84 * Math.max(y * y * (3 - 2 * y), nt);
  spot.visible = bird.foot.w < 3.4;
  r.setRenderTarget(tgt);
  r.setClearColor(0, 0);
  r.clear();
  r.render(scene, cam);
  put.uniforms.tB.value = tgt.texture;
  put.uniforms.tC.value = src.texture;
  put.uniforms.uAt.value.set(x0 / W, y0 / H, (W * fine) / size, (H * fine) / size);
  // the film camera lays this over its finished blur; without it, it goes straight on to the picture
  const over = E.camlens?.over;
  if (over) {
    layer ??= E.rt(W, H);
    r.setRenderTarget(layer);
    r.clear();
  } else {
    full ??= E.rt(W, H);
    copy.uniforms.tC.value = src.texture;
    c.pass(copy, full);
  }
  const to = over ? layer : full;
  const e = k.matrixWorld.elements,
    u = cast.uniforms;
  u.uR.value.set(e[0], e[1], e[2]).multiplyScalar(c.ty * k.aspect);
  u.uU.value.set(e[4], e[5], e[6]).multiplyScalar(c.ty);
  u.uF.value.set(-e[8], -e[9], -e[10]);
  if (bird.shade) {
    shape();
    c.pass(cast, to);
  }
  if (U.uLamp.value > 0.2) {
    const b = beam.uniforms;
    b.tC.value = src.texture;
    b.uAt.value.setFromMatrixPosition(bird.matrix).sub(q.setFromMatrixPosition(k.matrixWorld));
    b.uInv.value.setFromMatrix4(inv);
    c.pass(beam, to);
  }
  // light in the air, straight on to the picture and as fine as that is
  U.uFine.value = 1;
  U.uOff.value.set(0, 0);
  sky_.projectionMatrix.copy(k.projectionMatrix);
  sky_.projectionMatrix.elements[8] = sky_.projectionMatrix.elements[9] = 0; // without the jitter of the antialiasing
  sky_.projectionMatrixInverse.copy(sky_.projectionMatrix).invert();
  sky_.matrixWorld.copy(k.matrixWorld);
  sky_.matrixWorldInverse.copy(k.matrixWorldInverse);
  const air = (S) => {
    r.setRenderTarget(to);
    r.render(S, sky_);
  };
  // seen from behind, the jets are in front of everything else; from ahead they are behind it
  const back = U.uEye.value.x < -0.6;
  air(under);
  if (!back) air(over_);
  c.pass(put, to);
  if (back) air(over_);
  if (!over) return full;
  if (c.over) {
    // rain in front of it stays in front
    lay.uniforms.tB.value = c.over;
    c.pass(lay, layer);
  }
  c.over = layer.texture;
  return src;
}
