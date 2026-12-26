// Street furniture of the hero district: every lamp, signal, sign, shelter, stall, scooter and flower pot is a copy of a small model.
// Models stand at the origin with +x along the street (the way its traffic goes) and +z towards the carriageway.
import * as THREE from 'three';
import { S, GX, GY, lamps } from '../engine.js';
import { later } from '../hooks.js';
import { Props, model } from '../props.js';
import { LAMPLIGHT } from '../shade/ground.js';
import { F, MODELS } from './streetmodels.js';
export { F };
import { ready, groundY, lampUniforms, addPool, rng, signalPhase, along, lengthOf, DECK_Y, small } from './ground.js';
import { signSheet, SHEET_GLSL } from '../mod/signsheet.js';
import { run, service } from '../mod/cables.js';

const SIG = { value: Array.from({ length: 12 }, () => new THREE.Vector2(0, 0)) };
export const FS =
  LAMPLIGHT +
  SHEET_GLSL +
  `
uniform sampler2D tSigns;
uniform vec2 uSig[12];
varying vec3 vP, vN, vC;
varying vec2 vW;
flat varying float vM;
flat varying vec2 vK;
#ifdef WIN  // no derivative inside a branch
#define NSA(p, s) textureLod(tNoise, p, WLOD(d * .0009, s))
#else
#define NSA(p, s) ns(p)
#endif
float seg(vec2 p, float n) {  // a seven segment digit in 0..1
  int d = int(n + .5);
  int m = d == 0 ? 119 : d == 1 ? 36 : d == 2 ? 93 : d == 3 ? 109 : d == 4 ? 46 : d == 5 ? 107 : d == 6 ? 123 : d == 7 ? 37 : d == 8 ? 127 : 111;
  vec2 q = p - .5;
  float w = .085, s = 0.;
#define HB(b_, v_) if ((m & b_) != 0) s = max(s, step(abs(q.y - (v_)), w) * step(abs(q.x), .27));
#define VB(b_, u_, v_) if ((m & b_) != 0) s = max(s, step(abs(q.x - (u_)), w) * step(abs(q.y - (v_)), .19));
  HB(1, .40) VB(2, -.30, .21) VB(4, .30, .21) HB(8, .0) VB(16, -.30, -.21) VB(32, .30, -.21) HB(64, -.40)
  return s;
}
void main() {
  vec3 P = vP, N = normalize(vN), a = vC, e = vec3(0.);
  float back = dot(N, uCam - P);
  if (back < 0.) N = -N;
  float d = length(uCam - P), ro = .6, me = 0., f0 = .04, ao = mix(.6, 1., smoothstep(0., 1.2, P.y));
  int m = int(vM + .5);
  vec4 n = ns(vec2(P.x + P.z, P.y) * .23), g = ns(vec2(P.x - P.z, P.y) * 1.3);
  float near = 1. - smoothstep(20., 80., d);
#ifdef WIN
  vec2 fW = fwidth(vW);
  float fP = length(fwidth(P));
#endif
  if (m == 0) {
    a *= (.80 + .34 * n.r) * (1. - .30 * smoothstep(.6, .8, g.g) * near);
    ro = .55;
  } else if (m == 1) {
    me = .75;
    ro = .36;
    a *= .78 + .36 * n.r;
    a = mix(a, vec3(.16, .075, .035), smoothstep(.66, .80, g.g) * .5 * near);
  } else if (m == 2) {
    e = a * uNight * 9.;
    a = vec3(.7);
  } else if (m == 3) {
#ifdef WIN
    float w = fW.x + 1e-4;
#else
    float w = fwidth(vW.x) + 1e-4;
#endif
    float st = pulse(vW.x, 0., .5, w);
    a = mix(vec3(.62, .60, .56), a, vK.y > .35 ? st : 1.);
    a *= .82 + .3 * n.r;
    e = a * uSunCol * max(dot(-N, uSun), 0.) * .10 + a * vec3(1., .78, .48) * uNight * .55 * step(back, 0.);  // sun, or the stall's bulbs, through the cloth
    ro = .85;
  } else if (m == 4) {
    a *= (.66 + .5 * n.r) * (1. - .3 * smoothstep(.55, .8, NSA(vec2(P.x + P.z, P.y * .06) * .9, .9).g));
    ro = .9;
  } else if (m == 5) {
    a *= .88 + .2 * n.r;
    ro = .32;
    f0 = .05;
  } else if (m == 6) {
    a = vec3(.03, .04, .045);
    ro = .06;
    f0 = .09;
    e = vC * vec3(1., .85, .62) * uNight * 1.2;
  } else if (m == 7) {
    vec4 l = NSA(vec2(P.x + P.y * .3, P.z - P.y * .4) * .9, .9);
    a *= (.30 + 1.1 * l.g * (.6 + g.r)) * mix(.35, 1.1, smoothstep(.45, 1.3, P.y - floor(P.y / 6.6) * 6.6));
    N = normalize(N + vec3(0., .6, 0.) + (vec3(l.r, l.g, l.b) - .5) * .9);
    ro = .75;
    e = a * uSunCol * max(dot(-N, uSun), 0.) * .09;  // light through the leaves
  } else if (m == 8 || m == 9) {
    vec2 s = uSig[int(mod(vK.x, 12.))];
    if (m == 8) {
      float on = step(abs(vW.x - (s.x > 1.5 ? 2. : s.x > .5 ? 1. : 0.)), .1);
      vec3 c = vW.x < .5 ? vec3(1., .035, .02) : vW.x < 1.5 ? vec3(1., .42, .02) : vec3(.03, .95, .35);
      a = c * .10;
      e = c * on * mix(5., 3.4, uNight);
      ro = .25;
    } else {
      float t = min(ceil(s.y), 99.), l = floor(t / 10.), k = vW.x < 1. ? l : t - l * 10.;
      vec2 q = vec2(fract(vW.x), vW.y);
      float on = (vW.x < 1. && l < .5) ? 0. : seg(vec2((q.x - .5) * 1.25 + .5, (q.y - .5) * 1.2 + .5), k);
      vec3 c = s.x < .5 ? vec3(1., .05, .02) : s.x < 1.5 ? vec3(1., .42, .02) : vec3(.05, 1., .35);
      a = vec3(.012);
      e = c * on * mix(4., 2.8, uNight);
    }
  } else if (m == 10) {
    e = a * mix(1.2, 6., uNight);
  } else if (m == 11) {
    a = vec3(1., .60, .16) * (.7 + .4 * n.r);
    me = .9;
    ro = .3;
  } else if (m == 12) {
    // cooked food: what the model inks black is small round pieces heaped by the tray
    vec2 q = (abs(N.y) > .5 ? P.xz : vec2(P.x + P.z, P.y)) * 26., c = floor(q), j = (h22(c) - .5) * .4;
    float t = h21(floor(q / 6.)), r = length(fract(q) - .5 - j), v = h21(c + 3.);
#ifdef WIN
    float px = fP * 26.;
#else
    float px = length(fwidth(P)) * 26.;
#endif

    vec3 k = t < .2 ? vec3(.52, .16, .04) : t < .38 ? vec3(.18, .27, .06) : t < .6 ? vec3(.62, .38, .11) : t < .8 ? vec3(.44, .07, .04) : vec3(.58, .50, .36);
    k *= mix((.6 + .8 * v) * mix(.35, 1.15, smoothstep(.62, .25, r)), .85, smoothstep(.3, 1., px));
    a = max(a.r, max(a.g, a.b)) < .001 ? k : a * (.8 + .3 * n.r);
    e = a * vec3(1., .85, .6) * uNight * .8;
    ro = .35;
  } else if (m == 13) {
    float f = NSA(P.xz * 1.7 + uTime * .02, 1.7).g;
    e = a * mix(.8, 3.6, uNight) * smoothstep(.35, .7, f);
    a = vec3(.06, .055, .05);
  } else if (m >= 20) {
    int b = m - 20;
    float k = b == 1 && vK.x > 15.5 ? 0. : vK.x;
    vec4 r = sheet(b, k);
    vec2 u = clamp(vW, .0, 1.);
#ifdef WIN
    vec2 tx = fW * r.zw * vec2(textureSize(tSigns, 0));
    a = pow(textureLod(tSigns, r.xy + u * r.zw, max(log2(max(max(tx.x, tx.y), 1e-3)), 0.)).rgb, vec3(2.2));
#else
    a = pow(texture2D(tSigns, r.xy + u * r.zw).rgb, vec3(2.2));
#endif
    if (back < 0.) a = vec3(.30, .31, .32);
    else if (b == 2 || b == 6) e = a * uNight * 2.4;
    else if (b == 4) e = a * uNight * 1.0;
    else e = a * uNight * .30;
    ro = .42;
  }
  vec4 L = lamplight(P.xz);
  gGlow = .4;
  // light from above reaches the sides of things too, and fades with height
  vec3 c = lit(a, N, P, ro, me, f0, ao * L.a) + a * (1. - me * .5) * L.rgb * uNight * (.42 + .30 * abs(N.y)) * smoothstep(9., 1., P.y);
  gl_FragColor = vec4(c + e, 1.);
}
`;

// how far each is drawn (metres), how many at once (keep this above what the densest spot holds: the nearest are not served first), whether it throws a shadow, and the colours its white parts take
const RED = [0.55, 0.03, 0.025],
  BLUE = [0.03, 0.12, 0.42],
  GREEN = [0.02, 0.24, 0.08],
  YEL = [0.7, 0.42, 0.02],
  PINK = [0.62, 0.08, 0.28];
const COAT = [
  [0.72, 0.72, 0.7],
  [0.76, 0.76, 0.75],
  [0.025, 0.026, 0.028],
  [0.4, 0.41, 0.42],
  [0.7, 0.7, 0.68],
  [0.13, 0.135, 0.14],
  [0.24, 0.02, 0.018],
  [0.025, 0.06, 0.16],
  [0.45, 0.44, 0.4],
  [0.05, 0.052, 0.055],
];
const SPEC = {
  lamp: [900, 620, true],
  lampG: [420, 420, false],
  pole: [620, 900, true],
  poleKit: [105, 60, false],
  trafo: [260, 120, true],
  tubeLight: [450, 260, false],
  signal: [700, 20, true],
  signal2: [500, 20, false],
  gantry: [800, 30, true],
  sign: [260, 200, false],
  name: [260, 20, false],
  shelter: [500, 24, true],
  totem: [420, 24, false],
  bin: [200, 220, false, [GREEN, [0.02, 0.2, 0.1], YEL, [0.35, 0.36, 0.36]]],
  cabinet: [
    260,
    80,
    false,
    [
      [0.32, 0.36, 0.33],
      [0.42, 0.43, 0.41],
      [0.2, 0.27, 0.23],
    ],
  ],
  planter: [
    170,
    340,
    true,
    [
      [0.4, 0.38, 0.35],
      [0.3, 0.13, 0.07],
      [0.1, 0.1, 0.105],
      [0.5, 0.48, 0.44],
    ],
  ],
  shrub: [
    170,
    240,
    true,
    [
      [0.4, 0.38, 0.35],
      [0.09, 0.09, 0.095],
      [0.24, 0.11, 0.06],
    ],
  ],
  bench: [220, 90, false],
  car: [150, 580, true, COAT],
  carKit: [42, 130, false, COAT],
  carFar: [900, 3900, false, COAT],
  pickup: [150, 130, true, COAT],
  pickupKit: [42, 30, false, COAT],
  pickupFar: [900, 900, false, COAT],
  booth: [
    260,
    30,
    true,
    [
      [0.62, 0.61, 0.57],
      [0.5, 0.53, 0.55],
      [0.55, 0.47, 0.33],
    ],
  ],
  tank: [
    170,
    50,
    true,
    [
      [0.05, 0.13, 0.32],
      [0.35, 0.36, 0.36],
      [0.03, 0.22, 0.12],
    ],
  ],
  aircon: [150, 70, true],
  crates: [110, 60, true, [RED, BLUE, GREEN, YEL]],
  skip: [140, 30, true],
  cart: [180, 200, true, [RED, BLUE, GREEN, YEL, PINK, [0.6, 0.2, 0.02], [0.05, 0.3, 0.32], RED]],
  cartN: [180, 200, true, [GREEN, RED, BLUE, [0.05, 0.3, 0.32], [0.6, 0.2, 0.02]]],
  cartF: [180, 200, true, [GREEN, YEL, PINK, [0.6, 0.2, 0.02], BLUE]],
  cartKit: [42, 24, false],
  cartNKit: [42, 24, false],
  cartFKit: [42, 24, false],
  stools: [130, 130, true, [RED, GREEN, BLUE, YEL, PINK]],
  stoolsKit: [36, 24, false],
  scooters: [115, 110, true, [[0.55, 0.55, 0.53], [0.5, 0.05, 0.2], YEL, [0.1, 0.32, 0.36]]],
  scootersKit: [34, 20, false],
  rank: [140, 16, true],
  rankKit: [36, 6, false],
  aboard: [160, 160, false],
  phone: [260, 20, false],
  cone: [200, 40, false],
  bollard: [140, 440, false],
  hydrant: [160, 6, false],
  postbox: [160, 6, false],
  atm: [160, 6, false],
  spirit: [220, 16, true],
};
// steam from the soup pots: three crossed sheets of rising noise
const STEAM_FS = `
varying vec3 vP, vN, vC;
varying vec2 vW;
flat varying float vM;
flat varying vec2 vK;
void main() {
  vec2 u = vW;
  float t = uTime * .35 + vK.y * 9.;
  float n = ns(vec2(u.x * .22 + vK.y + sin(t * .7) * .02, u.y * .28 - t * .16)).g * .6 + ns(vec2(u.x * .5 - vK.y, u.y * .55 - t * .30)).r * .4;
  float w = .16 + .30 * u.y, x = u.x - .5 + .10 * sin(u.y * 5. - t * 3.) * u.y;
  float a = smoothstep(.36, .66, n) * exp(-x * x / (w * w)) * smoothstep(0., .1, u.y) * (1. - u.y) * (1. - u.y) * .75;
  a *= smoothstep(120., 60., length(uCam - vP));
  vec3 c = vec3(.75) * (uSkyCol * .8 + uSunCol * .12) + vec3(1., .82, .56) * uNight * 1.3 * exp(-u.y * 1.6);
  gl_FragColor = vec4(c, a);
}
`;
export const kinds = {};
export const COLOURS = Object.fromEntries(Object.entries(SPEC).map(([k, s]) => [k, s[3]]));
// which sort of cart serves what the board says (STALLS in mod/signsheet.js)
export const cartOf = (v) => ['cart', 'cartF', 'cartN', 'cart', 'cartN', 'cartN', 'cartF', 'cartF'][v % 8];
// Ground that some other part lays and furnishes itself: no parked cars or yard clutter there. ring: plan points.
const YARD = /^(car(Kit|Far)?|pickup(Kit|Far)?|booth|tank|aircon|crates|skip)$/,
  taken = [];
function within({ ring, box }, x, y) {
  if (x < box[0] || y < box[1] || x > box[2] || y > box[3]) return false;
  let c = false;
  for (let i = 0, j = ring.length - 1; i < ring.length; j = i++) {
    const [a, b] = ring[i],
      [p, q] = ring[j];
    if (b > y !== q > y && x < ((p - a) * (y - b)) / (q - b) + a) c = !c;
  }
  return c;
}
export function clear(ring) {
  const X = ring.map((p) => p[0]),
    Y = ring.map((p) => p[1]),
    T = { ring, box: [Math.min(...X) - 1, Math.min(...Y) - 1, Math.max(...X) + 1, Math.max(...Y) + 1] };
  taken.push(T);
  for (const name in kinds)
    if (YARD.test(name))
      for (const [key, a] of kinds[name].cells) {
        if (key.endsWith(GUEST) || !reaches(T.box, key)) continue;
        const [x0, y0, x1, y1] = T.box,
          out = new Set();
        for (let i = 0; i < a.length; i += 12)
          if (a[i] >= x0 && a[i] <= x1 && -a[i + 2] >= y0 && -a[i + 2] <= y1 && within(T, a[i], -a[i + 2])) out.add(i);
        if (!out.size) continue;
        const keep = new Float32Array(a.length - out.size * 12);
        for (let i = 0, o = 0; i < a.length; i += 12) if (!out.has(i)) (keep.set(a.subarray(i, i + 12), o), (o += 12));
        kinds[name].set(key, keep);
      }
  return (x, y) => within(T, x, y);
}
// Cars that another part parks: it says where, and they are drawn here with the others, finer close by and plain far off.
// A car of ours in the same place gives way. c: linear colour, size: [x, y, z].
const GUEST = '_g', // after the cell's x_y, like every tag
  guests = [];
let settled = true;
export function park(x, y, h, a, c, size = [1, 1, 1]) {
  guests.push([x, y, h, a, c, size]);
  settled = false;
}
function settle() {
  settled = true;
  const by = new Map(),
    near = new Map(),
    spot = (x, y) => Math.floor(x / 3) + '_' + Math.floor(y / 3);
  guests.forEach(([x, y, h, a, c, z], i) => {
    const q = cellKey(x, y);
    by.has(q) || by.set(q, []);
    by.get(q).push(x, h, -y, a, ...z, i % 7, ...c, (i * 0.618) % 1);
    near.has(spot(x, y)) || near.set(spot(x, y), []);
    near.get(spot(x, y)).push([x, y]);
  });
  const blocked = (x, y) => {
    for (let i = -3; i < 4; i += 3)
      for (let j = -3; j < 4; j += 3)
        for (const [p, q] of near.get(spot(x + i, y + j)) || []) if (Math.hypot(p - x, q - y) < 2.4) return true;
    return false;
  };
  for (const name of ['car', 'carKit', 'carFar', 'pickup', 'pickupKit', 'pickupFar']) {
    if (!kinds[name]) continue;
    for (const [key, a] of kinds[name].cells) {
      if (key.endsWith(GUEST)) continue;
      const keep = [];
      for (let i = 0; i < a.length; i += 12) if (!blocked(a[i], -a[i + 2])) keep.push(...a.subarray(i, i + 12));
      if (keep.length < a.length) kinds[name].set(key, new Float32Array(keep));
    }
    if (name.startsWith('car')) for (const [k, r] of by) kinds[name].set(k + GUEST, new Float32Array(r));
  }
}
// does a cell, by its key x_y and any tag, touch the box?
const reaches = (box, key) => {
  const [i, j] = key.split('_').map(Number),
    x = GX + i * S,
    y = GY + j * S;
  return box[2] >= x && box[0] <= x + S && box[3] >= y && box[1] <= y + S;
};
const cellKey = (x, y) => Math.floor((x - GX) / S) + '_' + Math.floor((y - GY) / S);
// rows: [x, y, angle, kind, colour, seed, scale or [scale x, y, z]]
function place(name, list, base = null, tag = '') {
  const by = new Map();
  for (const [x, y, a, k, c, s, z = 1] of list) {
    if (taken.length && YARD.test(name) && taken.some((t) => within(t, x, y))) continue;
    const q = cellKey(x, y);
    by.has(q) || by.set(q, []);
    by.get(q).push(x, base ?? groundY(x, -y), -y, a, z[0] || z, z[1] || z, z[2] || z, k, ...(c || [0.5, 0.5, 0.5]), s);
  }
  for (const [k, r] of by) kinds[name].set(k + tag, new Float32Array(r));
}
let signalTime = 0;
export async function init() {
  const D = await ready;
  if (!D) return;
  const less = small(),
    r = rng(5),
    P = D.props,
    pick = (a) => a[Math.floor(r() * a.length)];
  // nothing on a pavement stands quite straight; a cart, its fittings and its steam must agree on the angle, so it is set once here
  for (const k of ['aboard', 'planter', 'stools', 'cart']) for (const p of P[k] || []) p.a += (r() - 0.5) * 0.35;
  const carts = P.cart || [];
  for (const k of ['cart', 'cartN', 'cartF']) P[k] = carts.filter((p) => cartOf(p.v) === k);
  for (const k of ['pole', 'cart', 'cartN', 'cartF', 'stools', 'scooters', 'rank', 'car', 'pickup']) P[k + 'Kit'] = P[k];
  P.carFar = P.car;
  P.pickupFar = P.pickup;
  P.shrub = (P.planter || []).filter((p, i) => i % 5 < 2);
  P.planter = (P.planter || []).filter((p, i) => i % 5 >= 2);
  // some of the poles carry transformers, about half a tube light
  P.trafo = (P.pole || []).filter((p) => p.v === 2);
  P.tubeLight = (P.pole || []).filter((p, i) => i % 2 === 0);
  // light on the ground from everything that shines
  const at = [],
    col = [],
    shine = (x, y, h, c) => (at.push(x, h, -y), col.push(...c));
  const ahead = (p, u, w) => [p.x + Math.cos(p.a) * u + Math.sin(p.a) * w, p.y + Math.sin(p.a) * u - Math.cos(p.a) * w];
  for (const p of P.lamp || []) {
    const [x, y] = ahead(p, 0, 3.2),
      [a, b] = ahead(p, 0, -1.2);
    addPool(x, y, 21, [3.5, 2.75, 1.85]);
    addPool(a, b, 8, [1.5, 1.15, 0.75]);
    shine(x, y, 9.8, [1, 0.8, 0.55]);
    shine(a, b, 5.4, [0.35, 0.28, 0.19]);
  }
  for (const p of P.lampG || []) {
    addPool(p.x, p.y, 8.5, [1.9, 1.4, 0.85]);
    shine(p.x, p.y, 3.5, [0.3, 0.23, 0.14]);
  }
  for (const p of P.tubeLight) {
    const [x, y] = ahead(p, 0, 1.8);
    addPool(x, y, 13, p.v ? [1.8, 2.0, 1.65] : [2.4, 1.6, 0.75]);
    shine(x, y, 7.4, p.v ? [0.4, 0.45, 0.38] : [0.5, 0.33, 0.16]);
  }
  for (const p of carts) addPool(p.x, p.y, 4.6, [3.2, 2.2, 1.1]);
  for (const p of P.shelter || []) addPool(p.x, p.y, 6.5, [2.9, 3.0, 3.1]);
  for (const p of P.totem || []) addPool(p.x, p.y, 4.5, [1.8, 1.9, 2.2]);
  for (const p of P.booth || []) addPool(p.x, p.y, 5, [2.0, 1.9, 1.6]);
  for (const p of P.phone || []) addPool(p.x, p.y, 2.6, [1.2, 1.3, 1.4]);
  const uniforms = { ...lampUniforms, tSigns: { value: signSheet() }, uSig: SIG };
  for (const [name, [range, max, shadow, colours]] of Object.entries(SPEC)) {
    if (!P[name]?.length) continue;
    later(() => {
      kinds[name] = new Props({
        geo: model(MODELS[name]),
        range: less ? range * 0.5 : range,
        max: less ? max >> 1 : max,
        shadow,
        fs: FS,
        uniforms,
      });
    });
    later(() => {
      place(
        name,
        P[name].map((p) => {
          const { a, v } = p;
          const z =
            name.startsWith('car') && !name.startsWith('cart')
              ? [1, 1 + (v % 3) * 0.06, 1]
              : name === 'planter' || name === 'shrub'
                ? 0.62 + r() * 0.42
                : name === 'pole'
                  ? 0.97 + r() * 0.06
                  : 1;
          return [
            p.x,
            p.y,
            a,
            v,
            colours ? colours[(v + (colours === COAT ? 0 : Math.floor(r() * 2))) % colours.length] : null,
            r(),
            z,
          ];
        }),
      );
    });
  }
  later(() => {
    kinds.steam = new Props({
      geo: model((b) => {
        const q = b.P;
        for (let i = 0; i < 3; i++) {
          const c = Math.cos(i * 1.047) * 0.7,
            s = Math.sin(i * 1.047) * 0.7;
          b.quad(
            q(0.55 - c, 1.05, 0.05 - s),
            q(0.55 + c, 1.05, 0.05 + s),
            q(0.55 + c, 3.3, 0.05 + s),
            q(0.55 - c, 3.3, 0.05 - s),
            null,
            [
              [0, 0],
              [1, 0],
              [1, 1],
              [0, 1],
            ],
          );
        }
      }),
      range: less ? 60 : 130,
      max: 60,
      shadow: false,
      fs: STEAM_FS,
      order: 6,
      material: { transparent: true, depthWrite: false },
    });
    place(
      'steam',
      carts.filter((p) => [0, 3, 4].includes(p.v % 8)).map((p) => [p.x, p.y, p.a, 0, null, r()]),
    );
  });
  later(() => (lamps(new Float32Array(at), new Float32Array(col)).userData.own = true));
  later(() => string(D, r));
  // the walkway has its own pots, benches and bins, along both sides of the covered stretches and among the canopies
  later(() => {
    const O = { planter: [], bench: [], bin: [], aboard: [], totem: [] },
      add = (k, x, y, a) =>
        O[k].push([
          x,
          y,
          a,
          Math.floor(r() * 8),
          COLOURS[k]?.[Math.floor(r() * COLOURS[k].length)],
          r(),
          k === 'planter' ? 0.68 + r() * 0.35 : 1,
        ]);
    for (const { w, pts } of D.roof) {
      const len = lengthOf(pts);
      for (let s = 4 + r() * 6; s < len - 3; s += 6 + r() * 9) {
        const sg = r() < 0.5 ? 1 : -1,
          [x, y, t] = along(pts, s, sg * (w / 2 - 0.85)),
          k = r();
        add(
          k < 0.55 ? 'planter' : k < 0.75 ? 'bench' : k < 0.85 ? 'bin' : k < 0.95 ? 'aboard' : 'totem',
          x,
          y,
          sg > 0 ? t : t + Math.PI,
        );
      }
    }
    for (const [x, y, q] of D.disc) {
      const a = r() * 6.28;
      add('bench', x + Math.cos(a) * 1.2, y + Math.sin(a) * 1.2, a);
      if (q > 2) add('planter', x - Math.cos(a) * 1.1, y - Math.sin(a) * 1.1, a);
    }
    for (const k in O) if (kinds[k]) place(k, O[k], DECK_Y, '_d');
  });
}
// cables along every run of poles, links across the junctions between runs, and wires to the house fronts
function string(D, r) {
  const ends = [],
    high = ([x, y]) => [x, y, groundY(x, -y)];
  for (const w of D.wire) {
    run('hero', w.map(high), 0, 1);
    ends.push([w[0], w], [w.at(-1), w]);
  }
  ends.forEach(([p, w], i) => {
    for (let j = 0; j < i; j++) {
      const [q, u] = ends[j],
        d = Math.hypot(p[0] - q[0], p[1] - q[1]);
      if (w !== u && d > 4 && d < 38) run('hero', [high(p), high(q)], 0, 0.45);
    }
  });
  // from every pole to three of the fronts beside it
  const f = D.front;
  for (const w of D.wire)
    for (const [x, y] of w) {
      let left = 3;
      for (let i = 0; i < f.length && left; i += 5) {
        const ax = f[i],
          ay = f[i + 1];
        if (Math.abs(ax - x) > 90 || Math.abs(ay - y) > 90) continue;
        const ex = f[i + 2] - ax,
          ey = f[i + 3] - ay,
          t = ((x - ax) * ex + (y - ay) * ey) / (ex * ex + ey * ey);
        if (t < -0.4 || t > 1.4) continue;
        const u = Math.min(0.95, Math.max(0.05, t + (r() - 0.5) * 0.7)),
          X = ax + ex * u,
          Y = ay + ey * u,
          d = Math.hypot(X - x, Y - y);
        if (d > 15 || d < 1) continue;
        left--;
        service('hero', [x, y, 7.9 + r() * 0.5], [X, Y, 5 + r() * 2.5]);
      }
    }
}
// The lights run on the clock of whoever drives the traffic, when it hands one over, so that cars and lamps agree
let clock = null;
export function setClock(f) {
  clock = f;
}
export function update(dt) {
  if (!settled && kinds.steam) settle(); // the steam is the last kind to be made
  signalTime += dt;
  const t = clock ? clock() : signalTime;
  for (let i = 0; i < 12; i++) {
    const s = signalPhase(i, t);
    SIG.value[i].set(s.state, s.left);
  }
}
