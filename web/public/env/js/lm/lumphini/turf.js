// Blades of grass round the eye. A carpet of small tufts travels with the camera, snapped to a grid so that every tuft stays where it is;
// each asks the painted maps whether grass, a flower bed or bare earth lies there. Only seen from a few metres up.
import * as THREE from 'three';
import * as E from '../../engine.js';
import { COMMON } from '../../shade/common.js';
import { maps, BOX } from './ground.js';
const CELL = 0.42;
const VS = `
uniform sampler2D tLay, tBed, tShade;
uniform vec3 uCam;
uniform float uTime, uReach, uSide;
attribute vec2 iC;  // place in the carpet
varying vec3 vP, vC;
varying float vUp;
float h21(vec2 p) { vec3 q = fract(vec3(p.xyx) * .1031); q += dot(q, q.yzx + 33.33); return fract((q.x + q.y) * q.z); }
void main() {
  vec2 home = floor(uCam.xz / ${CELL}), c = home + iC;
  c = c + uSide * (floor((home - c) / uSide + .5));
  float r = h21(c), q = h21(c + 17.3), w = h21(c + 41.7);
  vec2 at = (c + vec2(r, q)) * ${CELL}, u = (at - vec2(${BOX[0]}., ${BOX[1]}.)) / ${BOX[2]}.;
  vec3 lay = textureLod(tLay, u, 0.).rgb, bed = textureLod(tBed, u, 0.).rgb, sh = textureLod(tShade, u, 0.).rgb;
  float d = length(uCam - vec3(at.x, 0., at.y)), hard = max(max(lay.r, lay.g), max(lay.b, max(bed.r, bed.b)));
  bool hill = at.x > 1118. && at.x < 1264. && at.y > 1402. && at.y < 1502.;
  float flower = step(.5, bed.g), worn = smoothstep(.35, .9, sh.r) * step(.35, w);
  float H = (flower > .5 ? .34 + .16 * q : .055 + .09 * q * q) * smoothstep(uReach, uReach * .6, d) * (1. - .8 * worn);
  bool gone = hard > .18 || sh.b > .02 || hill || u.x < 0. || u.y < 0. || u.x > 1. || u.y > 1. || H < .012;
  // position: x which blade, y 0 at the root and 1 at the tip, z side of the blade
  float a = position.x * 2.4 + r * 6.28, lean = .35 + .5 * fract(r * 7. + position.x * .37);
  vec2 e = vec2(cos(a), sin(a));
  float sway = sin(uTime * 1.7 + at.x * .8 + at.y * .6) * .10;
  vec3 p = vec3(at.x, 0., at.y);
  p.xz += e * ((flower > .5 ? .03 : .075) * position.x + H * lean * position.y) + vec2(-e.y, e.x) * position.z * (flower > .5 ? max(.024, d * .0022) : max(.007, d * .0017)) + sway * H * position.y;
  p.y += H * position.y * (1. - .25 * lean);
  vP = p;
  vUp = position.y;
  vec3 g = mix(vec3(.066, .100, .012), vec3(.125, .135, .022), w) * mix(.9, 2.3, position.y);
  if (flower > .5) {
    float k = h21(floor(at / 9.) + 3.);
    vec3 petal = k < .4 ? vec3(.55, .045, .02) : k < .62 ? vec3(.62, .20, .38) : k < .8 ? vec3(.70, .45, .05) : vec3(.60, .58, .52);
    g = mix(vec3(.035, .075, .016), petal, step(.5, position.y) * step(.45, q));
  }
  vC = g * (1. - .35 * sh.r);
  gl_Position = gone ? vec4(2., 2., 2., 1.) : projectionMatrix * viewMatrix * vec4(p, 1.);
}
`;
const FS = `
varying vec3 vP, vC;
varying float vUp;
void main() {
  gGlow = .22;
  gl_FragColor = vec4(lit(vC, vec3(0., 1., 0.), vP, .8, 0., .03, .55 + .45 * vUp) + vC * uSunCol * max(uSun.y, 0.) * .12 * vUp * shadow(vP, vec3(0., 1., 0.)), 1.);
}
`;
let o;
const reach = { value: 26 };
export function turf(small) {
  const n = small ? 44 : 76,
    p = [],
    I = [],
    C = [];
  reach.value = (n * CELL) / 2 - 0.5;
  for (let k = 0; k < (small ? 3 : 5); k++) {
    I.push(p.length / 3, p.length / 3 + 1, p.length / 3 + 2);
    p.push(k, 0, -1, k, 0, 1, k, 1, 0);
  }
  for (let i = 0; i < n; i++) for (let j = 0; j < n; j++) C.push(i, j);
  const g = new THREE.InstancedBufferGeometry();
  g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(p), 3));
  g.setIndex(I);
  g.setAttribute('iC', new THREE.InstancedBufferAttribute(new Float32Array(C), 2));
  g.instanceCount = n * n;
  g.boundingSphere = new THREE.Sphere(new THREE.Vector3(1190, 0, 1550), 700);
  o = E.add(g, E.mat(VS, COMMON + FS, { ...maps, uReach: reach, uSide: { value: n } }, { side: 2 }), null, 0, 'lumphini turf').a;
  o.frustumCulled = false;
  o.visible = false;
}
export const turfUpdate = (eye, here) => {
  if (o) o.visible = here && eye.y < reach.value && Math.abs(eye.x - 1160) < 500 && Math.abs(eye.z - 1550) < 450;
};
