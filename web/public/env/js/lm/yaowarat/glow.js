// The light of the road on everything round it. After dark every sign, shop, stall and lane lamp is added up on a map of the quarter
// (two metres to a dot, see js/lightmap.js). lit() and shade() read it for walls, roofs, asphalt, cars and people alike, so the generated
// houses in the second row glow as well.
import * as THREE from 'three';
import { mat, scene } from '../../engine.js';
import { at, LENGTH } from './road.js';
import { LightMap } from '../../lightmap.js';
const X0 = -2790,
  Y1 = -30,
  CELL = 2,
  W = 480,
  H = 440; // 960 x 880 m
// towards the rim the light of the ordinary avenues takes over
const rim = (x, y) => {
  const e = Math.min(x - X0, X0 + W * CELL - x, Y1 - y, y - Y1 + H * CELL);
  return e > 130 ? 0 : 1 - e / 130;
};
export const map = new LightMap({ slot: 0, x: X0, y: Y1, cell: CELL, w: W, h: H, at: [512, 0], streets: rim });

// Seen from outside, the air over the road glows: soft discs along it in the colours of the map, gone before the eye is among them.
const MIST_VS = `
attribute vec4 iP;
attribute vec3 iC;
uniform float uNight, uRain;
varying vec2 vQ;
varying vec3 vC;
void main() {
  vec4 c = viewMatrix * vec4(iP.xyz, 1.);
  float d = length(c.xyz);
  vC = iC * uNight * (.4 + .6 * uRain) * smoothstep(70., 230., d);
  vQ = position.xy;
  c.xy += position.xy * vec2(1., .62) * iP.w;
  gl_Position = vC.r + vC.g + vC.b < .001 ? vec4(2., 2., 2., 1.) : projectionMatrix * c;
}
`;
const MIST_FS = `
varying vec2 vQ;
varying vec3 vC;
void main() {
  float r = dot(vQ, vQ);
  if (r > 1.) discard;
  gl_FragColor = vec4(vC * (1. - r) * (1. - r), 0.);
}
`;
export function mist() {
  const P = [],
    C = [];
  for (let s = 20; s < LENGTH; s += 12) {
    const [x, y] = at(s),
      k = (Math.round((Y1 - y) / CELL) * W + Math.round((x - X0) / CELL)) * 3,
      c = [0, 1, 2].map((j) => map.wide[k + j]),
      l = (c[0] + c[1] + c[2]) / 3;
    // a small bright disc in the street, and over every fourth one a wide faint one above the roofs
    const tone = c.map((v) => Math.max(0, l + (v - l) * 1.6) / (1 + l * 0.5));
    P.push(x, 15, -y, 32);
    C.push(...tone.map((v) => v * 0.045));
    if (Math.round((s - 20) / 12) % 4) continue;
    P.push(x, 34, -y, 105);
    C.push(...tone.map((v) => v * 0.03));
  }
  const g = new THREE.InstancedBufferGeometry();
  g.setAttribute('position', new THREE.BufferAttribute(new Float32Array([-1, -1, 0, 1, -1, 0, 1, 1, 0, -1, 1, 0]), 3));
  g.setIndex([0, 1, 2, 0, 2, 3]);
  g.setAttribute('iP', new THREE.InstancedBufferAttribute(new Float32Array(P), 4));
  g.setAttribute('iC', new THREE.InstancedBufferAttribute(new Float32Array(C), 3));
  g.boundingSphere = new THREE.Sphere(new THREE.Vector3(-2300, 0, 450), 640);
  const m = new THREE.Mesh(g, mat(MIST_VS, MIST_FS, {}, { transparent: true, depthWrite: false, blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneFactor, blendSrcAlpha: THREE.ZeroFactor, blendDstAlpha: THREE.OneFactor })); // prettier-ignore
  m.renderOrder = 6;
  m.matrixAutoUpdate = false;
  scene.add(m);
  return m;
}
