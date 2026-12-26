// What vehicles do to the road and the air around them: contact and sun shadows, headlight pools, beams, streaks on wet asphalt,
// and the lamps themselves as points of light that hold their brightness into the distance.
// Everything here reads one shared list of the vehicles in view, two vec4 each: position and heading; kind, flags + seed, slope, and
// strength: 1 + whole metres of open road ahead, the fraction is the speed (in thirtieths of a metre per second).
import * as THREE from 'three';
import { G, mat, scene } from '../engine.js';
import { COMMON } from '../glsl.js';
import { MODELS, LAMPS } from './models.js';
import { ashore } from './moving.js';
export const KIND = Object.fromEntries(Object.keys(MODELS).map((k, i) => [k, i]));
const f = (x) => (Number.isInteger(x) ? x + '.' : String(x)),
  names = Object.keys(MODELS),
  tab = (n, g) =>
    `const vec3 ${n}[${names.length}] = vec3[${names.length}](${names.map((k) => `vec3(${g(k).map(f).join(',')})`).join(',')});\n`;
const four = (n, g) => tab(n, g).replaceAll('vec3', 'vec4');
// for the shadows: axles and half track with the darkness under the belly; the body and what stands on it as two boxes
const AX = (k) => {
    const M = MODELS[k],
      a = M.axles || [M.trim[0][0], M.trim[0][1], M.size[1] / 2 - 0.12];
    return [...a, M.shader.bikes && k !== 'tuk' ? 0.55 : 1];
  },
  LOWER = (k) => {
    const [l, w, h] = MODELS[k].size;
    return MODELS[k].low || [l * 0.49, -l * 0.49, w * 0.46, h * 0.62];
  },
  UPPER = (k) => {
    const M = MODELS[k],
      [l, w, h] = M.size;
    return M.high || [(M.trim[13][0] + M.trim[13][1]) / 2, (M.trim[13][2] + M.trim[13][3]) / 2, w * 0.36, h - 0.02];
  };
const SMALL = names.map((k) => (MODELS[k].shader.bikes ? 1 : 0));
const TABLES =
  `const float SM[${names.length}] = float[${names.length}](${SMALL.map(f).join(',')});\n` +
  four('AX', AX) +
  four('B0', LOWER) +
  four('B1', UPPER) +
  tab('SZ', (k) => MODELS[k].size) +
  tab('LF', (k) => LAMPS[k].slice(0, 3)) +
  tab('LR', (k) => LAMPS[k].slice(3));
const HEAD = `
attribute vec4 iA, iD;
uniform vec3 uCam;
uniform float uLights;
${TABLES}
vec3 fwd() { return vec3(cos(iA.w), 0., -sin(iA.w)); }
vec3 rgt() { return vec3(sin(iA.w), 0., cos(iA.w)); }
// place a point given in the vehicle's own axes, following the slope of the road
vec3 put(vec3 p) { return iA.xyz + fwd() * p.x + rgt() * p.z + vec3(0., p.y + p.x * iD.z, 0.); }
bool on(float bit) { return mod(floor(floor(iD.y) / bit), 2.) > .5; }
vec3 beamCol(float sd) { return sd < .62 ? vec3(.86, .94, 1.) : vec3(1., .80, .50); }
`;
const MAX = 3000;
export const uni = { uLights: { value: 0 }, uMist: { value: 0 } };
const buf = new THREE.InstancedInterleavedBuffer(new Float32Array(MAX * 8), 8).setUsage(THREE.DynamicDrawUsage);
export const list = buf.array;
const quad = new THREE.BufferAttribute(new Float32Array([-1, -1, 0, 1, -1, 0, 1, 1, 0, -1, 1, 0]), 3),
  quadI = new THREE.BufferAttribute(new Uint16Array([0, 1, 2, 0, 2, 3]), 1);
const G_ = (n = 1) => {
  const g = new THREE.InstancedBufferGeometry();
  if (n === 1) {
    g.index = quadI;
    g.setAttribute('position', quad);
  } else {
    // n quads per vehicle; the third coordinate says which lamp
    const p = [],
      I = [];
    for (let i = 0; i < n; i++) {
      p.push(-1, -1, i, 1, -1, i, 1, 1, i, -1, 1, i);
      I.push(...[0, 1, 2, 0, 2, 3].map((q) => q + i * 4));
    }
    g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(p), 3));
    g.index = new THREE.BufferAttribute(new Uint16Array(I), 1);
  }
  g.setAttribute('iA', new THREE.InterleavedBufferAttribute(buf, 4, 0));
  g.setAttribute('iD', new THREE.InterleavedBufferAttribute(buf, 4, 4));
  g.instanceCount = 0;
  return g;
};
const ADD = {
  blending: THREE.CustomBlending,
  blendSrc: THREE.OneFactor,
  blendDst: THREE.OneFactor,
  blendEquation: THREE.AddEquation,
  depthWrite: false,
  side: 2,
};
const mesh = (g, vs, fs, order, o) => {
  const m = new THREE.Mesh(g, mat(HEAD + vs, COMMON + fs, uni, o));
  m.frustumCulled = false;
  m.matrixAutoUpdate = false;
  m.renderOrder = order;
  scene.add(ashore(m));
  return m;
};

// ---- shadows: how much sky and street light the body keeps from the ground round it, and the sun's shadow of its two boxes ----
const SH_VS = `
uniform vec3 uSun;
varying vec3 vP;
varying vec2 vQ;
flat varying vec4 vA, vB0, vB1;
flat varying vec3 vZ;
flat varying vec2 vD;
void main() {
  int k = int(iD.x);
  vec3 s = SZ[k];
  vec2 sd = -uSun.xz / max(uSun.y, .05) * s.y;
  sd *= min(1., 7. / max(length(sd), 1e-3));
  vec2 c = vec2(dot(vec3(sd.x, 0., sd.y), fwd()), dot(vec3(sd.x, 0., sd.y), rgt()));
  float m = SM[k] > .5 ? .7 : 1.5;
  vec2 lo = -s.xz * .5 + min(c, 0.) - m, hi = s.xz * .5 + max(c, 0.) + m;
  vQ = mix(lo, hi, position.xy * .5 + .5);
  vP = put(vec3(vQ.x, .006, vQ.y));
  vP.y += .0009 * length(uCam - vP);  // close to the tyres near by, clear of the road far away
  vZ = vec3(s.xy, m);
  vA = AX[k];
  vB0 = B0[k];
  vB1 = B1[k];
  vD = c;
  gl_Position = projectionMatrix * viewMatrix * vec4(vP, 1.);
}`;
const SH_FS = `
varying vec3 vP;
varying vec2 vQ;
flat varying vec4 vA, vB0, vB1;
flat varying vec3 vZ;  // length, width, margin
flat varying vec2 vD;
float slab(vec4 b, float y0, float H) {   // metres of the ray to the sun that run inside a box
  vec2 s = -vD / max(length(vD), 1e-3) * length(vD) / H;
  vec2 q = 1. / (abs(s) + 1e-3) * sign(s + 1e-6), a = (vec2(b.y, -b.z) - vQ) * q, c = (vec2(b.x, b.z) - vQ) * q, n = min(a, c), f = max(a, c);
  return smoothstep(-.10, .26, min(min(f.x, f.y), b.w) - max(max(n.x, n.y), y0));
}
// share of the sky that a body hides from a spot at distance d from its edge (inside: negative): a wall of height t beside it, a gap c under it
float hide(float d, float t, float c) { return d > 0. ? .5 * (1. - d / sqrt(d * d + t * t)) : .5 - .5 * d / sqrt(d * d + c * c); }
void main() {
  float H = vB1.w, far = length(uCam - vP), bike = step(vZ.z, 1.);
  vec2 mid = vec2(vB0.x + vB0.y, 0.) * .5, h = vec2((vB0.x - vB0.y) * .5, vB0.z), q = abs(vQ - mid) - h + .22;
  float d = length(max(q, 0.)) + min(max(q.x, q.y), 0.) - .22;
  float c = hide(d, mix(.62, .30, bike), mix(.17, .14, bike)) * mix(.97, .74, bike);
  // where the tyres stand
  for (int i = 0; i < 2; i++) {
    vec2 t = vec2(vQ.x - (i == 0 ? vA.x : vA.y), abs(vQ.y) - vA.z);
    float e = length(max(abs(t) - mix(vec2(.07, .08), vec2(.07, .02), bike), 0.));
    c = max(c, .97 * exp(-e * mix(9., 13., bike)));
  }
  // under the belly it never gets quite as dark when the body stands high
  c *= smoothstep(vZ.z, vZ.z * .55, max(d, 0.));
  float sun = uSunCol.g * max(uSun.y, 0.), sky = uSkyCol.g + uNight * .25, k = 0., vis = 0.;
  if (sun > .002) {
    vis = shadow(vP, vec3(0., 1., 0.)) * cloudSh(vP.xz);
    k = max(slab(vB0, mix(.20, .30, bike), H), slab(vB1, min(vB0.w * .8, vB1.w * .6), H));
  }
  // light left over light there was
  float lit_ = sky * (1. - c) + sun * vis * (1. - k), all_ = sky + sun * vis;
  float a = 1. - lit_ / max(all_, 1e-4);
  gl_FragColor = vec4(0., 0., 0., a * (1. - smoothstep(380., 520., far)));
}`;

// ---- headlight pools ahead, a red glow behind ----
const PO_VS = `
varying vec3 vP;
varying vec2 vQ;
flat varying vec4 vZ;  // lamp gap, seed, strength, brake
flat varying float vL2, vClear;
void main() {
  int k = int(iD.x);
  vClear = floor(iD.w) - 1.;
  vec3 s = SZ[k];
  float hl = s.x * .5, go = on(8.) ? uLights : 0.;
  vQ = vec2(position.x < 0. ? -hl - 3.4 : hl + (SM[k] > .5 ? 17. : 30.), position.y * 5.4);
  vP = put(vec3(vQ.x, .012, vQ.y));
  vP.y += .0013 * length(uCam - vP);
  vZ = vec4(LF[k].z, fract(iD.y), go * min(iD.w, 1.) * (SM[k] > .5 ? .55 : 1.), on(1.) ? 1. : .28);
  vL2 = hl;
  gl_Position = go * min(iD.w, 1.) < .01 ? vec4(2., 2., 2., 1.) : projectionMatrix * viewMatrix * vec4(vP, 1.);
}`;
const PO_FS = `
varying vec3 vP;
varying vec2 vQ;
flat varying vec4 vZ;
flat varying float vL2, vClear;
float lobe(float f, float z) { float t = z / (f + 1.1); return exp(-t * t * 11.); }
void main() {
  float f = vQ.x - vL2, r = -vL2 - vQ.x;
  vec3 e = vec3(0.);
  vec4 n = ns(vP.xz * .31);
  if (f > -.2) {
    // two cones with their bright cores, cut off some way ahead; on the kerb side (left) the beam reaches further
    float i = lobe(f, vQ.y - vZ.x) + lobe(f, vQ.y + vZ.x), k = smoothstep(.10, -.16, vQ.y / (f + 4.));
    i += 1.6 * smoothstep(3., 7., f) * exp(-pow(vQ.y / (.8 + f * .10), 2.)) * smoothstep(20., 11., f);
    i *= smoothstep(-.2, 2.2, f) * smoothstep(mix(19., 29., k), mix(9., 13., k), f) / (1. + f * f * .012);
    i *= 1. - smoothstep(vClear * .6, vClear + 1., f);  // the car in front stands in the light
    e = (vZ.y < .62 ? vec3(.86, .94, 1.) : vec3(1., .80, .50)) * i * .17;
  }
  if (r > -.3) e += vec3(1., .035, .015) * exp(-r * r * .42 - vQ.y * vQ.y * .75) * smoothstep(-.3, .3, r) * .42 * vZ.w;
  e *= vZ.z * (.88 + .24 * n.r) * (1. - .55 * uWet) * (1. - smoothstep(4.2, 5.4, abs(vQ.y)));
  gl_FragColor = vec4(e, 0.);
}`;

// ---- light smeared across wet asphalt: each lamp mirrored towards the eye and drawn out along the view ----
const ST_VS = `
uniform vec3 uEye;
uniform float uWet;
varying vec3 vP;
varying vec2 vQ;
flat varying vec4 vC2;
flat varying float vT;
void main() {
  int k = int(iD.x), i = int(position.z + .5);
  bool front = i < 2;
  vec3 l = front ? LF[k] : LR[k];
  float sg = (i == 0 || i == 2) ? 1. : -1.;
  vec3 P = put(vec3(l.x, l.y, l.z * sg));
  float y = iA.y + l.x * iD.z + .06, H = max(uEye.y - y, .3), h = l.y;
  vec2 to = uEye.xz - P.xz;
  float D = length(to);
  to /= max(D, .01);
  float t0 = D * h / (H + h), a0 = t0 * .12, a1 = t0 + min((D - t0) * .62, 3.5 + t0 * 2.2);
  float w = .16 + .0045 * D + (SM[k] > .5 ? 0. : .05);
  vec2 sd = vec2(-to.y, to.x);
  float q = position.y * .5 + .5;
  float al = mix(a0, a1, q);
  w *= (1. + .3 * q) * clamp((D - al) / max(D - t0, .5), .25, 1.6);  // as wide to the eye at its near end as at its far one
  vec2 xz = P.xz + to * al + sd * position.x * w;
  vP = vec3(xz.x, y, xz.y);
  vQ = vec2(position.x, al);
  vT = t0;
  float face = dot(fwd().xz, to) * (front ? 1. : -1.);
  float fr = .03 + .97 * pow(1. - H / sqrt(D * D + H * H), 5.);
  float I = uWet * uLights * fr * min(iD.w, 1.) * smoothstep(-.05, .55, face) * (on(8.) ? 1. : 0.);
  vec3 c = front ? beamCol(fract(iD.y)) * (3.4 + 7. * pow(max(face, 0.), 6.)) : vec3(1., .035, .012) * (on(1.) ? 4.6 : 1.7);
  if (l.z < .01 && sg < 0.) I = 0.;
  vC2 = vec4(c * I, a1);
  gl_Position = I < .003 ? vec4(2., 2., 2., 1.) : projectionMatrix * viewMatrix * vec4(vP, 1.);
}`;
const ST_FS = `
varying vec3 vP;
varying vec2 vQ;
flat varying vec4 vC2;
flat varying float vT;
void main() {
  float s = vQ.y / max(vT, .05);
  float a = smoothstep(.05, .85, s) * exp(-max(s - 1., 0.) * 1.1) * smoothstep(vC2.w, vC2.w * .6, vQ.y);
  a *= exp(-vQ.x * vQ.x * 3.4) * smoothstep(1., .8, abs(vQ.x));
  vec4 n = ns(vP.xz * .23 + vec2(0., uTime * .02)), m = ns(vP.xz * .045);
  a *= mix(.35, 1.5, smoothstep(.36, .62, m.b)) * (.55 + .9 * n.g);
  gl_FragColor = vec4(vC2.rgb * a, 0.);
}`;

// ---- beams in rain and mist ----
const BE_VS = `
uniform vec3 uEye;
uniform float uMist;
varying vec2 vQ;
flat varying vec3 vC2;
void main() {
  int k = int(iD.x);
  float sg = position.z < .5 ? 1. : -1.;
  vec3 l = LF[k], P = put(vec3(l.x, l.y, l.z * sg)), F = normalize(fwd() + vec3(0., iD.z - .035, 0.));
  float q = position.y * .5 + .5, len = 15.;
  vec3 sd = normalize(cross(F, uEye - P) + 1e-4);
  float side = length(cross(F, normalize(uEye - P)));
  vec3 p = P + F * q * len + sd * position.x * (.12 + q * 1.9);
  vQ = vec2(position.x, q);
  float I = uLights * uMist * min(iD.w, 1.) * (on(8.) ? 1. : 0.) * side * (l.z < .01 ? (sg > 0. ? 1. : 0.) : .7);
  vC2 = beamCol(fract(iD.y)) * I;
  gl_Position = I < .004 ? vec4(2., 2., 2., 1.) : projectionMatrix * viewMatrix * vec4(p, 1.);
}`;
const BE_FS = `
varying vec2 vQ;
flat varying vec3 vC2;
void main() {
  float w = 1. - abs(vQ.x);
  float a = w * w * (3. - 2. * w) / (1. + vQ.y * vQ.y * 22.) * (1. - vQ.y) * smoothstep(0., .02, vQ.y);
  gl_FragColor = vec4(vC2 * a, 0.);
}`;

// ---- spray that the wheels throw up from a wet road ----
const FO_VS = `
uniform vec3 uEye;
uniform float uWet;
varying vec3 vP;
varying vec2 vQ;
flat varying vec4 vZ;  // speed, seed, length, strength
void main() {
  int k = int(iD.x);
  float v = fract(iD.w) * 30., sg = position.z < .5 ? 1. : -1., q = position.y * .5 + .5, sm = SM[k];
  float len = min(.5 + v * .30, 5.5), z = sm > .5 && AX[k].w < .6 ? 0. : AX[k].z;
  vec3 P = put(vec3(AX[k].y - .15, .16, z * sg)), F = -fwd(), sd = normalize(cross(F, uEye - P) + 1e-4);
  float w = (.12 + q * (.22 + v * .035)) * (sm > .5 ? .6 : 1.);
  vec3 p = P + F * q * len + sd * position.x * w + vec3(0., q * w * .8, 0.);
  p.y = max(p.y, iA.y + .02);
  vP = p;
  vQ = vec2(position.x, q);
  vZ = vec4(v, fract(iD.y), len, uWet * smoothstep(2.5, 11., v) * (sm > .5 && sg < 0. && z == 0. ? 0. : 1.) * smoothstep(120., 60., length(uEye - P)));
  gl_Position = vZ.w < .01 ? vec4(2., 2., 2., 1.) : projectionMatrix * viewMatrix * vec4(p, 1.);
}`;
const FO_FS = `
varying vec3 vP;
varying vec2 vQ;
flat varying vec4 vZ;
void main() {
  float s = vQ.y * vZ.z, a = 1. - vQ.x * vQ.x;
  vec4 n = ns(vec2(s * .42 - uTime * vZ.x * .10, vQ.x * .22 + vZ.y * 7.)), m = ns(vec2(s * 1.3 - uTime * vZ.x * .3, vQ.x * .7 + vZ.y * 3.));
  a *= a * smoothstep(.22, .72, n.g + (m.r - .5) * .5) * smoothstep(0., .08, vQ.y) * (1. - vQ.y) * (1. - vQ.y) * vZ.w;
  vec3 c = uSkyCol * .46 + uGndCol * .1 + uNight * vec3(.05, .045, .04);
  if (uNight > .02) c += localLight(vP, vec3(0., 1., 0.)) * .30;
  a = min(a, .8);
  gl_FragColor = vec4(c * a, a);
}`;

// ---- lamps as points: glare close by, a crisp grain of light from the air ----
const PT_VS = `
uniform vec3 uEye;
uniform vec2 uRes;
varying vec3 vC2;
varying float vS2, vO2;
void main() {
  int k = int(iD.x), i = int(position.x + .5);
  bool front = i < 2;
  vec3 l = front ? LF[k] : LR[k];
  float sg = (i == 0 || i == 2) ? 1. : -1.;
  vec3 P = put(vec3(l.x + (front ? .12 : -.12), l.y, l.z * sg));
  vec3 to = uEye - P;
  float d = length(to), face = dot(fwd() + vec3(0., iD.z, 0.), to / d) * (front ? 1. : -1.);
  // far away the two lamps of a pair merge into one
  float lone = l.z < .02 ? 1. : smoothstep(260., 420., d);
  if (lone > .99) { P = put(vec3(l.x, l.y, 0.)); }
  bool brake = on(1.), lit_ = on(8.);
  float s = (front ? 1.0 : .72) * uRes.y * 1.3 / d;
  float least = clamp(uRes.y * .0046, 2.2, 5.), px = clamp(s, least, front ? 46. : 30.);  // the same share of the picture at any size
  // seen from above, a headlamp is mostly the bright road just in front of it, whatever way the car points
  float high = smoothstep(.12, .5, to.y / d) * lone;
  float I = front ? .5 + 2.2 * lone + 5. * pow(max(face, 0.), 5.) : (brake ? 3.6 + 1.4 * lone : 1.2 + 1.8 * lone);
  I *= mix(smoothstep(-.12, .30, face), front ? smoothstep(-.35, .1, face) : smoothstep(.0, .3, face), high) * uLights * (lit_ ? 1. : 0.) * min(iD.w, 1.);
  I *= mix(1.0, .30, smoothstep(2., 30., px)) * (sg < 0. && lone > .99 ? 0. : 1.) * (1. + lone * .5);
  if (SM[k] > .5) I *= .7;
  vec3 c = front ? beamCol(fract(iD.y)) : vec3(1., .045, .016);
  // indicators blink by day too
  float tm = step(.5, fract(uClock * 1.45 + fract(iD.y)));
  if (tm > .5 && (on(2.) && sg < 0. || on(4.) && sg > 0.)) { c = mix(c, vec3(1., .36, .02), .85); I = max(I, .9 * smoothstep(-.12, .30, face) * min(iD.w, 1.) * (.25 + uLights)); }
  vC2 = c * I;
  vS2 = px;
  vO2 = lone * min(I * .8, 1.);
  gl_PointSize = px;
  gl_Position = I < .004 ? vec4(2., 2., 2., 1.) : projectionMatrix * viewMatrix * vec4(P, 1.);
}`;
export const PT_FS = `
varying vec3 vC2;
varying float vS2;
void main() {
  vec2 p = gl_PointCoord - .5;
  float r = length(p) * 2., soft = smoothstep(4., 20., vS2);
  float a = mix(exp(-r * r * 2.2), exp(-r * r * 44.) + .13 * exp(-r * 5.) , soft) * step(r, 1.) * (1. - r * r * .4);
  gl_FragColor = vec4(vC2 * a, 0.);
}`;
// The same, but the grain of light covers what is behind it: added to a lit road, red would turn pale pink
export const GRAIN_FS = PT_FS.replace('varying float vS2;', 'varying float vS2, vO2;').replace(
  'vC2 * a, 0.)',
  'vC2 * a, vO2 * min(a * 1.3, 1.))',
);
export const OVER = {
  blending: THREE.CustomBlending,
  blendEquation: THREE.AddEquation,
  blendSrc: THREE.OneFactor,
  blendDst: THREE.OneMinusSrcAlphaFactor,
  depthWrite: false,
};
let shadowM, poolM, streakM, beamM, sprayM, pointM;
export const RES = { value: new THREE.Vector2(1, 1) };
export function init() {
  uni.uRes = RES;
  uni.uClock = G.uTime;
  shadowM = mesh(G_(), SH_VS, SH_FS, 0.4, {
    blending: THREE.CustomBlending,
    blendSrc: THREE.ZeroFactor,
    blendDst: THREE.OneMinusSrcAlphaFactor,
    blendEquation: THREE.AddEquation,
    depthWrite: false,
    side: 2,
  });
  poolM = mesh(G_(), PO_VS, PO_FS, 0.5, ADD);
  streakM = mesh(G_(4), ST_VS, ST_FS, 0.6, ADD);
  streakM.name = 'wet streaks';
  beamM = mesh(G_(2), BE_VS, BE_FS, 4, { ...ADD });
  sprayM = mesh(G_(2), FO_VS, FO_FS, 3.5, { ...OVER, side: 2 });
  const g = new THREE.InstancedBufferGeometry();
  g.setAttribute('position', new THREE.BufferAttribute(new Float32Array([0, 0, 0, 1, 0, 0, 2, 0, 0, 3, 0, 0]), 3));
  g.setAttribute('iA', new THREE.InterleavedBufferAttribute(buf, 4, 0));
  g.setAttribute('iD', new THREE.InterleavedBufferAttribute(buf, 4, 4));
  g.instanceCount = 0;
  pointM = new THREE.Points(g, mat('uniform float uClock;\n' + HEAD + PT_VS, COMMON + GRAIN_FS, uni, OVER));
  pointM.frustumCulled = false;
  pointM.matrixAutoUpdate = false;
  pointM.renderOrder = 5;
  scene.add(ashore(pointM));
}
// near: vehicles close enough for shadows and pools, listed first; all: every vehicle in the list
export function draw(near, close, all) {
  buf.clearUpdateRanges();
  buf.addUpdateRange(0, all * 8);
  buf.needsUpdate = true;
  const night = uni.uLights.value > 0.02,
    set = (m, n) => {
      m.geometry.instanceCount = n;
      m.visible = n > 0;
    };
  set(shadowM, near);
  set(poolM, night ? near : 0);
  set(streakM, night && G.uWet.value > 0.03 ? close : 0);
  set(beamM, night && uni.uMist.value > 0.01 ? close : 0);
  set(sprayM, G.uWet.value > 0.4 ? close : 0);
  set(pointM, all);
}
export { MAX };
