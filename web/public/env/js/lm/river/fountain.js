// The dancing water in front of ICONSIAM: a long row of jets and a ring of tall ones, coloured from below after dark.
import * as THREE from 'three';
import { add, mat } from '../../engine.js';
import { COMMON } from '../../glsl.js';
import { cos, sin, PI } from './lib.js';
// the basin lies between the paving and the walk along the river
export const BASIN = [[-2045.6, -1960], [-2043.9, -2060], [-2054, -2058], [-2061.5, -2044], [-2065.5, -2020], [-2065.8, -1996], [-2062, -1974], [-2055, -1962]]; // prettier-ignore
const MID = [-2054, -2009];
const VS = `
attribute vec4 iJ;  // east, north, place along the row 0..1, kind: 0 the row, 1 the ring
varying vec4 vJ;    // across -1..1, metres up, height of this jet, colour phase
varying vec3 vP;
uniform float uTime;
void main() {
  // three slow movements follow each other: a running wave, all together, pairs from the middle outwards
  float T = uTime * .5, s = iJ.z, act = mod(T * .08 + .35, 3.);
  float a = .5 + .5 * sin(s * 18.85 - T * 3.1), b = .5 + .5 * sin(T * 2.3), c = .5 + .5 * sin(abs(s - .5) * 25. - T * 3.7);
  float w = act < 1. ? a : act < 2. ? b : c, f = smoothstep(0., .12, fract(act)) * smoothstep(1., .88, fract(act));
  float H = iJ.w > .5 ? mix(4., 15., f * pow(.5 + .5 * sin(T * 1.7 + s * 6.28 * 2.), 2.)) : mix(1.6, 8.5, f * w * w);
  vec3 o = vec3(iJ.x, -.05, -iJ.y);
  vec2 to = normalize(cameraPosition.xz - o.xz), r = vec2(to.y, -to.x);
  float u = position.x, v = position.y;
  vJ = vec4(u, v * H * 1.06, H, s + iJ.w * .37);
  vP = o + vec3(0., v * H * 1.06, 0.);
  vP.xz += r * u * (.16 + .085 * H * v);
  gl_Position = projectionMatrix * viewMatrix * vec4(vP, 1.);
}
`;
const FS = `
varying vec4 vJ;
varying vec3 vP;
void main() {
  float u = vJ.x, y = vJ.y, H = vJ.z, k = y / H, px = length(uCam - vP) * .0011, W = .16 + .085 * y;
  float fine = 1. - smoothstep(.05, .22, px);
  // the water is thrown up in a tight rope, tears into threads and drops, and falls back round it as a curtain
  float rise = y * .20 - uTime * 1.3, fall = y * .34 + uTime * .9;
  vec4 a = ns(vec2(u * W * .42 + vJ.w * 3.1, rise * .32)), c = ns(vec2(u * W * 1.7 + vJ.w * 7.7, rise)), e = ns(vec2(u * W * 1.3 + vJ.w * 5.3, fall));
  float bend = (a.r - .5) * .9 * k, rope = exp(-pow((u - bend) / mix(.42, .30, k), 2.));
  float thread = mix(.5, smoothstep(.38, .72, c.g * .65 + c.b * .35), fine), drops = mix(.35, smoothstep(.55, .70, e.r * .5 + e.a * .5), fine);
  float core = rope * mix(1., thread * 1.25, smoothstep(.05, .75, k)) * smoothstep(1., .80 + .12 * a.g, k);
  float veil = exp(-u * u * 2.6) * drops * smoothstep(1.02, .55, k) * (.35 + .5 * k);
  float mist = exp(-u * u * 2.) * .16 * exp(-y * .8);
  float al = clamp(core * .82 + veil * .75 + mist, 0., 1.) * smoothstep(-.02, .06, y) * (1. - smoothstep(.72, 1., abs(u)));
  // one colour runs into the next along the row; the light comes from the nozzle, so the rope is bright below and the drops sparkle above
  float t = vJ.w * .22 + uTime * .035;
  vec3 hue = .5 + .5 * cos(6.2832 * (vec3(.02, .30, .55) + t));
  hue = mix(vec3(1., .86, .66), hue * vec3(1.25, .95, 1.35), .78);
  vec3 day = uSkyCol * .80 + uSunCol * (.20 + .25 * pow(max(dot(normalize(vP - uCam), uSun), 0.), 6.));
  float glint = pow(c.g, 6.) * 9. * fine * core;
  vec3 col = day * vec3(.94, .98, 1.) + uNight * (hue * (.16 + 2.0 * exp(-y * .42) + .55 * core * exp(-y * .10)) + vec3(1., .95, .9) * glint * .8);
  gl_FragColor = vec4(col, al);
}
`;
let jets;
export function fountainInit({ small }) {
  const n = small ? 22 : 40,
    J = [];
  for (let i = 0; i < n; i++) {
    const s = i / (n - 1),
      y = -1966 - s * 86;
    J.push(-2050 - 3.4 * sin(s * PI), y, s, 0);
  }
  for (let i = 0; i < 9; i++) J.push(MID[0] - 3 + 4 * cos((i / 9) * 2 * PI), MID[1] + 4 * sin((i / 9) * 2 * PI), i / 9, 1);
  const g = new THREE.InstancedBufferGeometry(),
    p = [],
    I = [];
  for (let j = 0; j <= 6; j++) p.push(-1, j / 6, 0, 1, j / 6, 0);
  for (let j = 0; j < 6; j++) I.push(j * 2, j * 2 + 1, j * 2 + 3, j * 2, j * 2 + 3, j * 2 + 2);
  g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(p), 3));
  g.setIndex(I);
  g.setAttribute('iJ', new THREE.InstancedBufferAttribute(new Float32Array(J), 4));
  g.instanceCount = J.length / 4;
  g.boundingSphere = new THREE.Sphere(new THREE.Vector3(MID[0], 5, -MID[1]), 60);
  const m = mat(VS, COMMON + FS, {}, { side: 2, transparent: true, depthWrite: false, blending: THREE.CustomBlending, blendSrc: THREE.SrcAlphaFactor, blendDst: THREE.OneMinusSrcAlphaFactor, blendSrcAlpha: THREE.ZeroFactor, blendDstAlpha: THREE.OneFactor }); // prettier-ignore
  jets = add(g, m, null, 3);
  jets.a.visible = false;
}
export function fountainUpdate(eye) {
  if (jets) jets.a.visible = Math.hypot(MID[0] - eye.x, MID[1] + eye.z, eye.y) < 1100;
}
