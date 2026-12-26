// Floodlights on walls: soft beams that climb from a row of lamps. One additive mesh per block, after dark only.
import * as THREE from 'three';
import { add, mat } from '../engine.js';
import { COMMON } from '../glsl.js';
import { lin } from './style.js';
const VS = `
attribute vec4 aU, aC;  // metres along and up, lamp spacing, height; colour, downwards or not
varying vec4 vU, vC;
varying vec3 vP;
uniform float uNight;
void main() {
  vU = aU; vC = aC; vP = position;
  gl_Position = uNight < .02 ? vec4(2., 2., 2., 1.) : projectionMatrix * viewMatrix * vec4(position, 1.);
}
`;
const FS = `
varying vec4 vU, vC;
varying vec3 vP;
void main() {
  float up = vC.a > .5 ? vU.w - vU.y : vU.y, t = up / vU.w, x = (fract(vU.x / vU.z) - .5) * vU.z;
  float s = min(.3 + up * .2, vU.z * .36), beam = exp(-x * x / (2. * s * s));
  float fall = 1. / (1. + 9. * t * t) * smoothstep(1., .55, t) * smoothstep(0., .02, t);
  float grain = .8 + .4 * ns(vec2(vU.x, vU.y) * .06).g;
  gl_FragColor = vec4(vC.rgb * (.22 + .78 * beam) * fall * grain * uNight * .16, 0.);
}
`;
let M = null;
// rows: { p, q, h, high, color, power, step, out, down }
export function washMesh(rows) {
  const P = [],
    U = [],
    C = [],
    I = [];
  for (const { p, q, h, high, color = 0xffd9a8, power = 1, step = 4, out = 0.3, down = false } of rows) {
    const L = Math.hypot(q[0] - p[0], q[1] - p[1]),
      nx = (q[1] - p[1]) / L,
      ny = -(q[0] - p[0]) / L,
      w = L / Math.max(1, Math.round(L / step)),
      c = lin(color).map((v) => v * power),
      k = P.length / 3;
    for (const [e, u] of [
      [p, 0],
      [q, L],
    ])
      // prettier-ignore
      for (const y of [0, high]) {
        P.push(e[0] + nx * out, h + y, -(e[1] + ny * out));
        U.push(u, y, w, high);
        C.push(...c, down ? 1 : 0);
      }
    I.push(k, k + 2, k + 3, k, k + 3, k + 1);
  }
  const g = new THREE.BufferGeometry(),
    f = (a, n) => new THREE.BufferAttribute(new Float32Array(a), n);
  g.setAttribute('position', f(P, 3));
  g.setAttribute('aU', f(U, 4));
  g.setAttribute('aC', f(C, 4));
  g.setIndex(I);
  g.computeBoundingSphere();
  M ??= mat(VS, COMMON + FS, {}, { transparent: true, depthWrite: false, blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneFactor }); // prettier-ignore
  return add(g, M, null, 2);
}
