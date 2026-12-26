// The river: long-tail boats, express boats, cross-river ferries, tugs with their strings of rice barges, dinner cruise boats under lights.
import * as THREE from 'three';
import { CITY } from '../city.js';
import { G, mat, scene, camera } from '../engine.js';
import { blunt, within } from '../temples.js';
import { COMMON } from '../glsl.js';
import { Build, M } from '../build.js';
import { skin } from './models.js';
import { PT_FS, RES } from './lights.js';
export let count = 0;
// surfaces of the boats, beside the plain ones of the modelling kit
const GLOW = 11, // light strips and table lamps, in their own colour
  PLANK = 12, // varnished planks
  STEEL = 13, // a painted hull with a band in the boat's own colour
  ROOM = 14, // saloon windows: dark glass by day, a lit room after dark
  CANVAS = 15; // awnings, sewn from strips
export const PLAIN_VS = `
attribute vec3 aC;
attribute float aM;
attribute vec2 aW;
attribute vec4 iA, iB, iC;
varying vec3 vP, vN, vC;
varying vec2 vW;
flat varying float vM;
void main() {
  vec3 p = position, n = normal;
  float q = cos(iC.x), r = sin(iC.x);
  p.xy = vec2(p.x * q - p.y * r, p.x * r + p.y * q);
  q = cos(iC.y);
  r = sin(iC.y);
  p.yz = vec2(p.y * q - p.z * r, p.y * r + p.z * q);
  q = cos(iA.w);
  r = sin(iA.w);
  p = vec3(p.x * q + p.z * r, p.y, -p.x * r + p.z * q) + iA.xyz;
  vN = vec3(n.x * q + n.z * r, n.y, -n.x * r + n.z * q);
  vP = p;
  vC = min(aC.r, min(aC.g, aC.b)) > .999 ? iB.rgb : aC;
  vM = aM;
  vW = aW;
  gl_Position = projectionMatrix * viewMatrix * vec4(p, 1.);
}`;
const VS = PLAIN_VS.replace('varying vec2 vW;', 'varying vec2 vW;\nvarying vec3 vL;\nflat varying vec3 vK;').replace(
  'vW = aW;',
  'vW = aW;\n  vL = position;\n  vK = iB.rgb;',
);
const FS = `
varying vec3 vP, vN, vC, vL;
varying vec2 vW;
flat varying float vM;
flat varying vec3 vK;
float seam(float x, float h, float w) { return clamp(h * 2. / max(w, h), 0., 1.) * clamp(1.2 - abs(x) / max(h, w), 0., 1.); }
void main() {
  vec3 N = normalize(vN), V = uCam - vP, L = vL;
  float d = length(V);
  if (dot(N, V) < 0.) N = -N;
  int m = int(vM + .5);
  vec3 a = vC, e = vec3(0.);
  float ro = .75, f0 = .04, ao = mix(.6, 1., smoothstep(-.8, .3, N.y)), fw = max(length(dFdx(L)), length(dFdy(L))) + 1e-4;
  vec4 n = ns(vec2(L.x + L.z, L.y * 2.) * .11), g = ns(vec2(L.x * .23, L.y * 3.1) + L.z * .05);
  float side = smoothstep(.35, .7, abs(N.z));
  if (m == 12 || m == 13 || m == 9) {
    if (m == 12) {
      // planks run the length of the hull, darker at the joints, worn pale by hands and ropes along the top
      a *= .62 + .75 * g.r;
      a *= 1. - .55 * seam(abs(fract(L.y / .17) - .5) * .17 - .085, .007, fw) * side;
      ro = .34;
    } else if (m == 13) {
      a *= .86 + .2 * n.r;
      a = mix(a, vK * .85, side * (smoothstep(fw, 0., abs(L.y - .92) - .13) + smoothstep(fw, 0., abs(L.y - .68) - .03)));
      a *= 1. - .30 * side * smoothstep(.52, .74, ns(vec2(L.x * .9, L.y * .07)).g);  // rust and rain
      ro = .38;
    } else a *= (.70 + .45 * n.r) * (1. - .25 * smoothstep(.55, .8, g.r));
    // weed and wet along the water line
    float w = smoothstep(.42 + .2 * n.g, .05, L.y);
    a = mix(a, vec3(.030, .036, .022), w * .85);
    ro = mix(ro, .2, w);
  } else if (m == 7) {
    ro = .36;
    f0 = .07;
    a *= .82 + .28 * n.r;
  } else if (m == 4) a *= (.75 + .4 * n.r) * (1. - .35 * pulse(L.x / .4, 0., .3, fw / .4));
  else if (m == 15) {
    a *= .80 + .3 * n.r;
    a *= 1. - .30 * seam(abs(fract(L.x / 1.3) - .5) * 1.3 - .65, .02, fw);
    ro = .55;
    a += a * uSunCol * max(uSun.y, 0.) * .10 * step(N.y, 0.);  // sunlight through the cloth, seen from below
  } else if (m == 2) {
    ro = .06;
    f0 = .08;
  } else if (m == 14) {
    // bays of a dining room, each lit a little differently, brighter under the ceiling
    float x = L.x / 1.7, b = floor(x), r = h11(b * 3.1 + step(0., L.z) * 17.), y = (L.y - 2.65) / 1.75;
    vec3 room = mix(vec3(1., .60, .28), vec3(1., .74, .46), r) * (.35 + .65 * r) * mix(.35, 1.2, smoothstep(.25, .85, y));
    room += vec3(1., .82, .55) * 2.2 * smoothstep(.10, .03, length(vec2(fract(x * 1.) - .5, (y - .78) * 1.7)));
    room *= 1. - .8 * step(ns(vec2(L.x * .21, .37 + r)).b, .47) * smoothstep(.52, .44, y);  // people and furniture against the light
    a = vec3(.012, .015, .017);
    e = room * uNight * 1.25;
    ro = .06;
    f0 = .08;
  } else if (m == 11) {
    e = a * (.05 + uNight * 2.4);
    a *= .4;
  } else a *= .85 + .25 * n.r;
  vec3 c = lit(a, N, vP, ro, 0., f0, ao);
  c += a * vec3(1., .70, .40) * uNight * .14;
  gl_FragColor = vec4(c + e, 1.);
}
`;
// lamps strung on the boats, bobbing with them
const LP_VS = `
attribute vec4 aB;
attribute vec4 iA, iB, iC;
uniform vec3 uEye;
uniform vec2 uRes;
uniform float uNight;
varying vec3 vC2;
varying float vS2;
void main() {
  vec3 p = position;
  float q = cos(iA.w), r = sin(iA.w);
  p.y += p.x * iC.x + p.z * iC.y;
  p = vec3(p.x * q + p.z * r, p.y, -p.x * r + p.z * q) + iA.xyz;
  float d = length(uEye - p), px = clamp(uRes.y * 1.3 * .42 / d, 1.5, 14.);
  vec3 c = min(aB.r, min(aB.g, aB.b)) > .999 ? iB.rgb : aB.rgb;
  vC2 = c * aB.w * uNight * mix(2.6, 1.1, smoothstep(1.5, 10., px)) * mix(1., .45, smoothstep(500., 4000., d));
  vS2 = px * .6;
  gl_PointSize = px;
  gl_Position = uNight < .03 ? vec4(2., 2., 2., 1.) : projectionMatrix * viewMatrix * vec4(p, 1.);
}`;
const rand = (() => {
  let s = 4711;
  return () => (s = (s * 1664525 + 1013904223) >>> 0) / 4294967296;
})();
const SHIRT = [0xd8d6cf, 0x2b4a7a, 0x8a2f2a, 0xc9b04a, 0x3a5f45, 0x20242c, 0xb8577a, 0xe0dcd2, 0x6b7f94];
const SKIN = [0x9a6a48, 0x7a5038, 0xb08058];
// a guest at a table, seen only from afar
const diner = (b, x, y, z) => {
  b.ink(SHIRT[(rand() * SHIRT.length) | 0]).box(x, y, z, 0.24, 0.5, 0.4, 0.75);
  b.ink(rand() < 0.75 ? 0x1c1512 : 0x7a5038).box(x + 0.01, y + 0.52, z, 0.18, 0.24, 0.17, 0.75);
};
// a passenger from the hips up; y is the seat. Standing ones get legs as well
const sitter = (b, x, y, z, legs = 0) => {
  const shirt = SHIRT[(rand() * SHIRT.length) | 0],
    n = legs ? 6 : 5;
  b.push()
    .move(x, y, z)
    .turn((rand() - 0.5) * (legs ? 6 : 0.7));
  if (legs) {
    b.ink(rand() < 0.6 ? 0x1c2230 : 0x5a5040);
    for (const s of [1, -1]) b.box(0, -legs, s * 0.085, 0.13, legs + 0.04, 0.12);
  } else b.ink(rand() < 0.6 ? 0x1c2230 : 0x5a5040).box(0.17, -0.02, 0, 0.42, 0.14, 0.3);
  b.push().size(0.66, 1, 1);
  b.ink(shirt).loft([[0.15, 0], [0.2, 0.42], [0.06, 0.54]], n); // prettier-ignore
  b.pop();
  b.ink(SKIN[(rand() * 3) | 0]).loft([[0.045, 0.52], [0.082, 0.62], [0.08, 0.72]], n); // prettier-ignore
  b.ink(0x14100e).loft([[0.095, 0.66], [0.088, 0.76], [0, 0.82]], n, -0.012); // prettier-ignore
  b.pop();
};
// hull through stations [x, half width, keel depth, gunwale height]
const hull = (b, st, col, stripe, m = M.metal) => {
  const rows = st.map(([x, w, k, g]) => {
    const h = [
      [x, g, w],
      [x, g - 0.28, w * 1.0],
      [x, g * 0.35, w * 0.93],
      [x, -0.1, w * 0.78],
      [x, -k, 0],
    ];
    return [
      ...h,
      ...h
        .slice(0, -1)
        .reverse()
        .map(([a, c, z]) => [a, c, -z]),
    ];
  });
  b.ink(col, m);
  skin(b, rows, { mat: () => m, ink: (i, j) => (j === 0 || j === 7 ? stripe : null) });
};
const deck = (b, st, y, col, m = M.plain) => {
  b.ink(col, m);
  for (let i = 0; i < st.length - 1; i++) {
    const [x0, w0] = st[i],
      [x1, w1] = st[i + 1];
    b.quad(
      b.P(x0, y, w0 * 0.95),
      b.P(x1, y, w1 * 0.95),
      b.P(x1, y, -w1 * 0.95),
      b.P(x0, y, -w0 * 0.95),
      Array(4).fill(b.P(0, 1, 0)),
    );
  }
};
const rgb = (c) => [((c >> 16) / 255) ** 2.2, (((c >> 8) & 255) / 255) ** 2.2, ((c & 255) / 255) ** 2.2];
const L = (list, x, y, z, c, s = 1) => list.push([x, y, z, ...c, s]);
const RED = [1, 0.05, 0.03],
  GREEN = [0.05, 1, 0.25],
  WARM = [1, 0.66, 0.3],
  COOL = [0.8, 0.92, 1],
  OWN = [1, 1, 1];
const MODELS = {
  long(b, l) {
    const st = [
      [9.2, 0.05, -0.9, 2.0],
      [7.6, 0.32, -0.2, 1.15],
      [5.2, 0.72, 0.15, 0.78],
      [1, 0.95, 0.2, 0.66],
      [-4, 0.98, 0.2, 0.66],
      [-7.2, 0.8, 0.15, 0.76],
      [-8.4, 0.62, 0.05, 0.86],
    ];
    hull(b, st, 0x7a4326, rgb(0xb98f3a), PLANK);
    deck(b, st.slice(2), 0.3, 0x8a5a34, PLANK);
    b.rod([9.0, 1.7, 0], [10.4, 2.75, 0], 0.13, 0.05, 6);
    // garlands on the prow
    for (const [c, k] of [
      [0xe0447c, 0],
      [0xf0b414, 0.14],
      [0x2f8f4a, 0.28],
    ])
      b.ink(c).rod([9.35 + k, 1.9 + k * 0.8, 0], [9.4 + k, 1.55 + k, 0.05], 0.15, 0.2, 7);
    b.ink([1, 1, 1], CANVAS);
    skin(
      b,
      [3.2, 0, -3, -5.6].map((x) => [
        [x, 1.95, 0.92],
        [x, 2.16, 0.5],
        [x, 2.22, 0],
        [x, 2.16, -0.5],
        [x, 1.95, -0.92],
      ]),
      { mat: () => CANVAS },
    );
    b.ink(0xb9a98a, M.plain);
    for (const x of [3.1, 0.2, -2.7, -5.5]) for (const s of [1, -1]) b.rod([x, 0.62, s * 0.9], [x, 1.97, s * 0.9], 0.03, 0.03, 4);
    for (let i = 0; i < 7; i++) {
      b.ink(0x7a4a28).box(2.4 - i * 1.1, 0.55, 0, 0.32, 0.06, 1.6);
      for (const s of [1, -1]) if (rand() < 0.7) sitter(b, 2.4 - i * 1.1, 0.6, s * 0.42);
    }
    // a lorry engine on a pivot, its long shaft carrying the propeller far astern
    b.ink(0x3c4246, M.metal).box(-7.45, 0.98, 0, 0.95, 0.42, 0.42).box(-7.45, 1.4, 0, 0.8, 0.2, 0.5, 0.8);
    b.ink(0x8c2416, M.metal).box(-7.45, 1.58, 0, 0.7, 0.1, 0.2).rod([-6.95, 1.2, -0.3], [-6.95, 1.2, 0.3], 0.2, 0.2, 9);
    b.ink(0xa9adb0, M.metal).rod([-7.3, 1.66, 0], [-7.3, 1.86, 0], 0.2, 0.2, 9);
    for (const s of [1, -1]) {
      for (let i = 0; i < 3; i++) b.rod([-7.15 - i * 0.28, 1.45, s * 0.26], [-7.25 - i * 0.28, 1.3, s * 0.42], 0.035, 0.035, 5);
      b.rod([-7.1, 1.28, s * 0.43], [-8.7, 1.5, s * 0.5], 0.05, 0.06, 6);
      b.ink(0x5a3a22)
        .rod([-7.6, 0.6, s * 0.4], [-7.5, 1.0, s * 0.2], 0.05, 0.05, 4)
        .ink(0xa9adb0, M.metal);
    }
    b.rod([-7.9, 1.15, 0], [-13.4, -0.15, 0], 0.05, 0.04, 5).rod([-6.9, 1.35, 0.1], [-5.9, 1.62, 0.2], 0.025, 0.025, 4);
    b.ink(0xe8b020, M.plain).rod([-6.1, 1.6, 0.19], [-5.85, 1.64, 0.2], 0.035, 0.035, 5);
    sitter(b, -6.2, 0.78, 0.1);
    b.ink(0x6b3a28).box(-6.2, 0.7, 0.1, 0.3, 0.12, 0.42);
    L(l, 9.6, 2.5, 0, COOL, 1.2);
    L(l, 0, 1.9, 0, WARM, 0.8);
    L(l, 6, 1.0, 0.7, GREEN, 0.6);
    L(l, 6, 1.0, -0.7, RED, 0.6);
  },
  express(b, l) {
    const st = [
      [15.2, 0.1, -0.7, 2.3],
      [13.2, 1.0, 0, 1.75],
      [10, 1.85, 0.4, 1.42],
      [4, 2.3, 0.5, 1.28],
      [-10, 2.35, 0.5, 1.25],
      [-14.4, 2.0, 0.3, 1.32],
      [-15, 1.8, 0.1, 1.35],
    ];
    hull(b, st, 0xdedcd4, [1, 1, 1], STEEL);
    deck(b, st.slice(1), 0.85, 0x7a6a55);
    b.ink(0x141516, M.plain);
    for (let i = 0; i < 8; i++)
      for (const s of [1, -1])
        b.rod([9.4 - i * 3.2, 0.88, s * (i ? 2.3 : 1.95)], [9.4 - i * 3.2, 0.84, s * (i ? 2.48 : 2.12)], 0.3, 0.27, 9);
    b.ink([1, 1, 1], M.metal);
    skin(
      b,
      [10.6, 9.6, -12.6, -13.6].map((x, i) => {
        const k = i % 3 ? 1 : 0.92;
        return [
          [x, 3.05, 2.35 * k],
          [x, 3.2, 2.2 * k],
          [x, 3.32, 0],
          [x, 3.2, -2.2 * k],
          [x, 3.05, -2.35 * k],
        ];
      }),
      { mat: () => M.metal, ink: (i, j) => (j === 0 || j === 3 ? null : rgb(0xe6e4dc)) },
    );
    b.ink(0xe2e0d6).box(-1, 3.0, 0, 23, 0.05, 4.4);
    // canvas blinds rolled up under the eaves, a few let down against the sun
    for (let i = 0; i < 10; i++)
      for (const s of [1, -1]) {
        const x = 8.3 - i * 2.2;
        b.ink(i % 3 ? 0x2c5a94 : 0xd9d6cc, CANVAS);
        if (rand() < 0.2) b.box(x, 1.95, s * 2.28, 2.0, 1.1, 0.03);
        else b.rod([x - 1.0, 2.93, s * 2.3], [x + 1.0, 2.93, s * 2.3], 0.075, 0.075, 6);
      }
    // life rings, lockers and a siren on the roof
    b.ink(0xd9591c, M.plain);
    for (const x of [6, 1, -4, -9])
      b.rod([x, 3.32, 0.9], [x, 3.42, 0.9], 0.36, 0.36, 10).rod([x, 3.32, -0.9], [x, 3.42, -0.9], 0.36, 0.36, 10);
    b.ink(0xe9e8e2, M.metal)
      .box(9.2, 3.3, 0, 0.9, 0.3, 1.5)
      .ink(0x8f9498)
      .rod([10.9, 2.95, 0.5], [10.9, 4.4, 0.5], 0.03, 0.02, 4);
    // wheelhouse forward
    b.ink(0xe9e8e2, M.metal)
      .box(10.8, 1.4, 0, 1.6, 0.75, 2.3)
      .ink(0x10171c, M.glass)
      .box(10.8, 2.15, 0, 1.5, 0.7, 2.15, 0.94)
      .ink(0xe9e8e2, M.metal)
      .box(10.7, 2.85, 0, 1.9, 0.12, 2.4);
    for (const s of [1, -1]) for (const x of [10.08, 10.75, 11.5]) b.box(x, 2.12, s * 1.05, 0.09, 0.75, 0.09);
    b.box(11.52, 2.12, 0, 0.07, 0.75, 0.09).ink([1, 1, 1], M.metal).box(11.62, 1.52, 0, 0.04, 0.42, 1.9);
    b.ink(0xd8d5ca);
    for (let i = 0; i < 11; i++) for (const s of [1, -1]) b.box(-12.4 + i * 2.2, 1.25, s * 2.24, 0.07, 1.82, 0.07);
    for (const s of [1, -1]) b.box(-1.4, 1.75, s * 2.24, 22, 0.05, 0.05);
    for (let i = 0; i < 13; i++) {
      const x = 8 - i * 1.45;
      for (const s of [1, -1]) {
        b.ink(0x24518a)
          .box(x, 0.9, s * 1.25, 0.42, 0.5, 1.6)
          .box(x - 0.2, 1.3, s * 1.25, 0.08, 0.5, 1.6);
        for (const z of [0.7, 1.25, 1.8]) if (rand() < 0.5) sitter(b, x, 1.4, s * z);
      }
    }
    for (let i = 0; i < 6; i++) sitter(b, -12.2 - rand() * 1.4, 1.73, (rand() - 0.5) * 3, 0.88);
    b.ink(0xfff2dc, GLOW);
    for (let i = 0; i < 5; i++) b.box(7 - i * 4.4, 2.95, 0, 1.3, 0.04, 0.16);
    b.ink([1, 1, 1]).box(-14.6, 3.3, 0, 0.03, 0.6, 0.9).ink(0xbababa).rod([-14.6, 1.5, 0.45], [-14.6, 4.0, 0.45], 0.03, 0.03, 4);
    for (let i = 0; i < 9; i++) for (const s of [1, -1]) L(l, 9.5 - i * 2.7, 2.98, s * 1.8, COOL, 0.55);
    L(l, 10.8, 3.4, 0, COOL, 1.6);
    L(l, 11, 2.0, 1.7, GREEN, 0.8);
    L(l, 11, 2.0, -1.7, RED, 0.8);
  },
  ferry(b, l) {
    const st = [
      [7.6, 0.6, -0.4, 1.35],
      [6, 1.7, 0.2, 1.1],
      [0, 2.35, 0.3, 1.0],
      [-6, 1.7, 0.2, 1.1],
      [-7.6, 0.6, -0.4, 1.35],
    ];
    hull(b, st, 0xe6e4da, [1, 1, 1], STEEL);
    deck(b, st, 0.72, 0x8a6a45);
    b.ink([1, 1, 1], M.metal).box(0, 2.95, 0, 12, 0.14, 4.7, 0.95);
    b.ink(0xf0efe8, M.metal).box(0, 3.08, 0, 8, 0.1, 3.4, 0.9);
    b.ink(0x7a4a28);
    for (let i = 0; i < 6; i++) for (const s of [1, -1]) b.box(-5.5 + i * 2.2, 0.95, s * 2.0, 0.09, 2.02, 0.09);
    for (const s of [1, -1]) b.box(0, 1.55, s * 2.05, 11, 0.06, 0.06);
    for (let i = 0; i < 20; i++) sitter(b, -5 + rand() * 10, 1.6, (rand() - 0.5) * 3.2, 0.88);
    for (let i = 0; i < 6; i++) L(l, -5 + i * 2, 2.85, 0, COOL, 0.8);
    for (const s of [1, -1]) for (let i = 0; i < 9; i++) L(l, -5.6 + i * 1.4, 3.05, s * 2.3, OWN, 0.45);
  },
  tug(b, l) {
    const st = [
      [8.2, 0.3, -0.6, 2.4],
      [6.4, 1.7, 0.2, 1.8],
      [2.5, 2.45, 0.6, 1.35],
      [-4.5, 2.5, 0.6, 1.1],
      [-7.6, 1.9, 0.3, 1.2],
      [-8.2, 1.3, 0.1, 1.25],
    ];
    hull(b, st, 0x7a2018, [0.7, 0.7, 0.66]);
    deck(b, st, 0.95, 0x5a4636);
    b.ink([1, 1, 1], M.metal).box(1.2, 0.95, 0, 6.4, 2.2, 3.3).ink(0xf0eee6, M.metal).box(1.2, 3.15, 0, 7.2, 0.14, 3.9);
    b.ink([1, 1, 1], M.metal)
      .box(2.4, 3.3, 0, 2.6, 0.95, 2.5)
      .ink(0x10171c, M.metal)
      .box(2.4, 4.25, 0, 2.5, 0.75, 2.4, 0.95)
      .ink(0xf0eee6, M.metal)
      .box(2.3, 5.0, 0, 3.2, 0.13, 3.0);
    b.ink(0x10171c, M.metal);
    for (const s of [1, -1]) for (let i = 0; i < 4; i++) b.box(-1.2 + i * 1.5, 1.8, s * 1.66, 0.85, 0.75, 0.03);
    // the tow line, sagging to the first barge
    b.ink(0xb9a071);
    for (const [p, q] of [
      [
        [-7.4, 1.5, 0],
        [-11, 0.75, 0],
      ],
      [
        [-11, 0.75, 0],
        [-15, 0.95, 0],
      ],
      [
        [-15, 0.95, 0],
        [-20.5, 3.1, 0],
      ],
    ])
      b.rod(p, q, 0.05, 0.05, 4);
    b.ink(0x22262a, M.metal).rod([-1.4, 3.2, 0], [-1.5, 5.2, 0], 0.34, 0.3, 9);
    b.ink(0xc9c4b4).rod([2.2, 5.1, 0], [2.2, 7.6, 0], 0.06, 0.04, 5);
    b.ink(0x111213);
    for (let i = 0; i < 5; i++)
      for (const s of [1, -1])
        b.rod([5 - i * 2.4, 1.15, s * (i ? 2.5 : 2.1)], [5 - i * 2.4, 0.5, s * (i ? 2.62 : 2.25)], 0.3, 0.3, 7);
    L(l, 2.2, 7.6, 0, COOL, 1.7);
    L(l, 2.2, 6.9, 0, COOL, 1.2);
    L(l, 1.2, 3.0, 1.9, WARM, 1);
    L(l, 1.2, 3.0, -1.9, WARM, 1);
    L(l, 5.5, 2.6, 1.7, GREEN, 0.9);
    L(l, 5.5, 2.6, -1.7, RED, 0.9);
  },
  barge(b, l) {
    const st = [
      [24, 1.6, -0.9, 3.5],
      [22, 3.6, 0, 3.0],
      [18, 4.7, 0.8, 2.6],
      [-17, 4.8, 0.8, 2.5],
      [-22, 3.9, 0.2, 2.8],
      [-24.5, 2.2, -0.5, 3.3],
    ];
    hull(b, st, 0x4b3427, [0.32, 0.05, 0.03], M.stone);
    deck(b, st, 2.35, 0x6b5a48, M.stone);
    // rounded hatch covers under tarpaulin
    b.ink([1, 1, 1], M.stone);
    for (let k = 0; k < 3; k++) {
      const x0 = 15.4 - k * 10.6;
      skin(
        b,
        [x0, x0 - 0.3, x0 - 9.6, x0 - 9.9].map((x, i) => {
          const q = i % 3 ? 1 : 0.9;
          return [
            [x, 2.35, 3.95],
            [x, 3.2 * q, 3.9 * q],
            [x, 4.1 * q, 2.4 * q],
            [x, 4.45 * q, 0],
            [x, 4.1 * q, -2.4 * q],
            [x, 3.2 * q, -3.9 * q],
            [x, 2.35, -3.95],
          ];
        }),
        { mat: () => M.stone },
      );
    }
    b.ink(0x2f6f58).box(-19.6, 2.4, 0, 3.6, 2.4, 4.6).ink(0x9c4a30, M.tile).box(-19.6, 4.8, 0, 4.8, 0.5, 5.8, 0.7);
    b.ink(0x1a1d1f).box(-19.6, 3.4, 2.32, 1.2, 0.8, 0.04).box(-19.6, 3.4, -2.32, 1.2, 0.8, 0.04);
    b.ink(0xc23a5a).box(-17.3, 4.2, 1.2, 0.02, 0.6, 1.0).ink(0x3d6fb0).box(-17.3, 4.2, -0.4, 0.02, 0.7, 0.7);
    b.ink(0xb0a890)
      .rod([-17.3, 4.9, 2.4], [-17.3, 4.9, -2.4], 0.015, 0.015, 3)
      .rod([-22.5, 2.6, 0], [-22.5, 6.4, 0], 0.06, 0.05, 5);
    L(l, -22.5, 6.4, 0, WARM, 1.3);
    L(l, 23, 3.9, 0, WARM, 0.9);
    L(l, -17.6, 4.3, 0, WARM, 0.8);
  },
  dinner(b, l) {
    const st = [
      [25, 0.4, -1.4, 4.0],
      [22, 2.6, -0.2, 3.1],
      [17, 4.6, 0.8, 2.5],
      [8, 5.4, 1, 2.25],
      [-18, 5.4, 1, 2.2],
      [-22.5, 4.7, 0.5, 2.3],
    ];
    hull(b, st, 0xf2f1ec, [1, 1, 1]);
    deck(b, st, 1.9, 0xb0906a);
    // main saloon: a lit band behind mullions
    const saloon = (x0, x1, y, h, w, open) => {
      const L_ = x1 - x0,
        c = (x0 + x1) / 2;
      b.ink(0xf2f1ec, M.metal).box(c, y, 0, L_, 0.75, w);
      if (!open) {
        b.ink([0.85, 0.52, 0.24], ROOM).box(c, y + 0.75, 0, L_ - 0.1, h - 1.0, w - 0.12);
        b.ink(0xf2f1ec, M.metal);
        const n = Math.round(L_ / 1.7);
        for (let i = 0; i <= n; i++) for (const s of [1, -1]) b.box(x0 + (i / n) * L_, y + 0.7, (s * w) / 2, 0.14, h - 0.9, 0.1);
      } else {
        for (let i = 0; i < L_ / 2.1; i++)
          for (const z of [-0.33, -0.1, 0.13, 0.36]) {
            const x = x0 + 1 + i * 2.1;
            b.ink(0xe8e2d4).box(x, y + 0.5, z * w, 0.8, 0.06, 0.9);
            b.ink([1, 0.6, 0.25], GLOW).box(x, y + 0.56, z * w, 0.09, 0.14, 0.09);
            for (const s of [1, -1]) if (rand() < 0.8) diner(b, x + s * 0.62, y + 0.35, z * w + (rand() - 0.5) * 0.5);
          }
        b.ink(0xf2f1ec);
        for (let i = 0; i <= L_ / 3; i++)
          for (const s of [1, -1]) b.rod([x0 + i * 3, y + 0.7, (s * w) / 2], [x0 + i * 3, y + h, (s * w) / 2], 0.05, 0.05, 5);
      }
      // floor above, with a light strip round its edge
      b.ink(0xf2f1ec, M.metal).box(c + 0.4, y + h, 0, L_ + 2.2, 0.22, w + 0.9);
      b.ink([1, 1, 1], GLOW);
      for (const s of [1, -1]) b.box(c + 0.4, y + h + 0.06, s * (w / 2 + 0.46), L_ + 2.2, 0.07, 0.03);
      b.box(x1 + 1.52, y + h + 0.06, 0, 0.03, 0.07, w + 0.9).box(x0 - 0.72, y + h + 0.06, 0, 0.03, 0.07, w + 0.9);
      const n = Math.round(L_ / 0.9);
      for (let i = 0; i <= n; i++)
        for (const s of [1, -1]) L(l, x0 - 0.6 + (i / n) * (L_ + 2), y + h - 0.12, s * (w / 2 + 0.5), i % 2 ? WARM : OWN, 0.6);
    };
    saloon(-20.5, 16, 1.9, 2.75, 9.6, false);
    saloon(-19.5, 11, 4.87, 2.7, 9.0, true);
    b.ink(0xf2f1ec, M.metal)
      .box(12.6, 4.87, 0, 3.2, 1.1, 5)
      .ink(0x0e1519, M.metal)
      .box(12.6, 5.97, 0, 3.0, 0.9, 4.8, 0.94)
      .ink(0xf2f1ec, M.metal)
      .box(12.5, 6.87, 0, 3.9, 0.16, 5.6);
    b.ink(0xb0906a).box(-4, 7.8, 0, 32, 0.05, 9);
    // mast with strings of bulbs fore and aft
    b.ink(0xe8e6df).rod([4, 7.8, 0], [4, 14.2, 0], 0.12, 0.07, 7);
    for (let i = 0; i < 26; i++) {
      const t = i / 25;
      L(l, 4 + t * 20, 14.1 - t * 9.8 - Math.sin(t * Math.PI) * 1.1, 0, WARM, 0.7);
      L(l, 4 - t * 24.5, 14.1 - t * 6 - Math.sin(t * Math.PI) * 1.2, 0, WARM, 0.7);
      for (const s of [1, -1])
        if (i < 14)
          L(l, 4 - (i / 13) * 14, 14.1 - (i / 13) * 6.0 - Math.sin((i / 13) * Math.PI) * 0.6, (s * i * 4.6) / 13, OWN, 0.55);
    }
    for (let i = 0; i < 30; i++)
      for (const s of [1, -1])
        L(l, 23 - i * 1.5, 1.95 + (i < 5 ? (5 - i) * 0.2 : 0), s * Math.min(5.5, 1.6 + i * 0.75), OWN, 0.5);
  },
};
const TYPES = { long: 70, express: 20, ferry: 12, tug: 10, barge: 36, dinner: 16 };
const kinds = {};
let emit, flush;
let path = null;
export const boats = [];
export function init(inst, emit_, flush_) {
  emit = emit_;
  flush = flush_;
  const bm = mat(VS, COMMON + FS, {}, { side: 2 }),
    lm = mat(
      LP_VS,
      COMMON + PT_FS,
      { uRes: RES, uEye: G.uEye },
      { blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneFactor, depthWrite: false },
    );
  for (const k in TYPES) {
    const b = new Build(),
      l = [];
    b.at(0, 0, 0);
    MODELS[k](b, l);
    const near = b.geo(),
      lp = new THREE.BufferAttribute(new Float32Array(l.flatMap((q) => q.slice(0, 3))), 3),
      lb = new THREE.BufferAttribute(new Float32Array(l.flatMap((q) => q.slice(3))), 4);
    // two of each: the model, and from FAR metres on one with nothing smaller than half a metre
    kinds[k] = [near, blunt(near, 0.5)].map((geo) => {
      const o = inst(geo, TYPES[k], bm),
        g = new THREE.InstancedBufferGeometry();
      o.g.index = geo.index;
      g.setAttribute('position', lp);
      g.setAttribute('aB', lb);
      for (const a of ['iA', 'iB', 'iC']) g.setAttribute(a, o.g.attributes[a]);
      g.instanceCount = 0;
      o.l = new THREE.Points(g, lm);
      o.l.frustumCulled = false;
      o.l.matrixAutoUpdate = false;
      o.l.renderOrder = 5;
      scene.add(o.l);
      o.m.name = `boat ${k}`;
      return o;
    });
  }
  fetch('data/river.json')
    .then((r) => (r.ok ? r.json() : []))
    .then((P) => P.length > 1 && launch(P))
    .catch(() => {}); // a city without a river
}
const FAR = 550;
const rnd = Math.random,
  one = (a) => a[(rnd() * a.length) | 0];
const CANOPY = [0xb8482c, 0x2f6f9f, 0x3b8a5a, 0xd0a030, 0xe4e0d4, 0x7a3f8a].map(rgb),
  FLAG = [0xe07018, 0xe07018, 0x1f5fb0, 0x2f8f4a, 0xe8c020].map(rgb),
  HULLS = [0x2f7f6a, 0x2a5fa0, 0xb04a2a, 0xc89a2a].map(rgb),
  TARP = [0x5a5246, 0x3f5a4a, 0x6b4a36, 0x4a5560].map(rgb),
  LED = [
    [0.35, 0.1, 1],
    [0.05, 0.35, 1],
    [1, 0.1, 0.5],
    [1, 0.62, 0.15],
    [0.1, 0.9, 0.8],
  ];
function launch(P) {
  let d = 0;
  path = P.map((p, i) => {
    if (i) d += Math.hypot(p[0] - P[i - 1][0], p[1] - P[i - 1][1]);
    return [p[0], p[1], p[2], d];
  });
  path.len = d;
  // [from, to]: the reach they work, in metres along the river
  const add = (k, n, v, o, c, more, [lo, hi] = [0, d]) => {
    for (let i = 0; i < n; i++) {
      const dir = i % 2 ? 1 : -1;
      boats.push({
        k,
        dir,
        lo,
        hi,
        s: lo + ((i + rnd() * 0.8) / n) * (hi - lo),
        v: v * (0.85 + rnd() * 0.3),
        o: o + (rnd() - 0.5) * 0.08,
        c: one(c),
        ph: rnd() * 9,
        ...(more && more(i)),
      });
    }
  };
  const PAINT = { long: CANOPY, express: FLAG, dinner: LED, ferry: FLAG },
    // unless the city says what is afloat: tugs with their barges, where the river is wide enough for them
    wide = P.filter((p) => p[2] > 45).length > P.length / 2,
    list = CITY.boats || (wide ? [['tug', Math.min(10, Math.ceil(d / 4000))]] : []);
  for (const [k, n, v, o, from, to] of list)
    if (k !== 'tug') add(k, n, v, o, PAINT[k], k === 'ferry' && (() => ({ cross: true })), to && [from, to]);
  const tugs = list.find((b) => b[0] === 'tug')?.[1] || 0;
  for (let i = 0; i < tugs; i++) {
    const dir = i % 2 ? 1 : -1,
      s = ((i + rnd() * 0.7) / tugs) * d,
      v = 1.7 + rnd() * 0.5,
      o = 0.1;
    boats.push({ k: 'tug', dir, lo: 0, hi: d, s, v, o, c: one(HULLS), ph: rnd() * 9 });
    for (let k = 0; k < 3 + (i % 2); k++)
      boats.push({ k: 'barge', dir, lo: 0, hi: d, s: s - dir * (44 + k * 53), v, o, c: one(TARP), ph: rnd() * 9 });
  }
}
const q = [0, 0, 0, 0];
function along(s) {
  let a = 0,
    z = path.length - 1;
  while (z - a > 1) {
    const m = (a + z) >> 1;
    path[m][3] <= s ? (a = m) : (z = m);
  }
  const A = path[a],
    B = path[z],
    t = (s - A[3]) / Math.max(B[3] - A[3], 0.1);
  q[0] = A[0] + (B[0] - A[0]) * t;
  q[1] = A[1] + (B[1] - A[1]) * t;
  q[2] = A[2] + (B[2] - A[2]) * t;
  q[3] = Math.atan2(B[1] - A[1], B[0] - A[0]);
  return q;
}
export function update(dt, eye, lights) {
  if (!path) return;
  const T = G.uTime.value,
    near = [];
  count = 0;
  for (const k in kinds) for (const o of kinds[k]) o.n = 0;
  camera.updateMatrixWorld();
  for (const b of boats) {
    let x,
      y,
      a,
      v = b.v;
    if (b.cross) {
      // shuttles between the banks, resting at each pier
      b.t = (b.t ?? b.ph * 20) + dt;
      along(b.s);
      const w = q[2] * 0.86,
        T1 = (2 * w) / b.v,
        u = b.t % (2 * T1 + 50),
        f = Math.min(1, Math.max(0, u / T1)),
        g = Math.min(1, Math.max(0, (u - T1 - 25) / T1)),
        e = (t) => t * t * (3 - 2 * t),
        o = -w + 2 * w * (e(f) - e(g));
      x = q[0] - Math.sin(q[3]) * o;
      y = q[1] + Math.cos(q[3]) * o;
      a = q[3] + Math.PI / 2;
      v = f < 1 || (g > 0 && g < 1) ? b.v : 0.05;
      if (u > T1 + 25) a += Math.PI;
    } else {
      b.s += b.v * b.dir * dt;
      if (b.s < b.lo) b.s += b.hi - b.lo;
      if (b.s > b.hi) b.s -= b.hi - b.lo;
      const c = along(b.s),
        o = -c[2] * b.o * b.dir; // keep to the right bank, as river traffic does
      // turn with a chord as long as the boat, not at each kink of the path
      const h = c[3];
      x = c[0] - Math.sin(h) * o;
      y = c[1] + Math.cos(h) * o;
      const e = along((b.s + b.dir * 30 + path.len) % path.len),
        ex = e[0] + Math.sin(e[3]) * e[2] * b.o * b.dir,
        ey = e[1] - Math.cos(e[3]) * e[2] * b.o * b.dir;
      const an = Math.hypot(ex - x, ey - y) < 90 ? Math.atan2(ey - y, ex - x) : h + (b.dir < 0 ? Math.PI : 0);
      b.a = b.a === undefined ? an : b.a + Math.atan2(Math.sin(an - b.a), Math.cos(an - b.a)) * Math.min(1, dt * 1.5);
      a = b.a;
    }
    const d = Math.hypot(x - eye.x, -y - eye.z),
      big = b.k === 'barge' || b.k === 'dinner';
    b.at = [x, y, a];
    if (d < (big ? 7000 : 4200) && within(x, -y, 60)) {
      const bob = big ? 0.02 : 0.06;
      emit(
        kinds[b.k][d > FAR ? 1 : 0],
        x,
        -1.6 + Math.sin(T * 1.3 + b.ph) * bob,
        -y,
        a,
        b.c,
        0,
        (b.k === 'long' ? 0.03 : 0) + Math.sin(T * 1.1 + b.ph * 2) * bob * 0.12,
        Math.sin(T * 0.9 + b.ph * 3) * bob * 0.35,
        0,
        0,
      );
      count++;
    }
    if (d < 2500) near.push([d, x, -y, a, v]);
  }
  for (const k in kinds)
    for (const o of kinds[k]) {
      flush(o);
      o.l.geometry.instanceCount = o.n;
      o.l.visible = lights > 0.02 && o.n > 0;
    }
  // wakes for the nearest boats, read by the water shader
  near.sort((a, b) => a[0] - b[0]);
  const W = G.uWake.value;
  for (let i = 0; i < 8; i++) near[i] ? W[i].set(near[i][1], near[i][2], near[i][3], near[i][4]) : W[i].set(0, 0, 0, 0);
}
