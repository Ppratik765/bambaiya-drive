// Beams of low sun that fall through the crowns over the roads, in the morning haze and before sunset. Each is a soft strip that turns to the
// eye about its own axis, brightest for someone who looks towards the sun.
import * as THREE from 'three';
import * as E from '../../engine.js';
import { COMMON } from '../../shade/common.js';
import { dice } from './lay.js';
const VS = `
uniform vec3 uCam, uSun;
attribute vec4 iJ;  // east, south, how high the gap in the crown lies, seed
varying vec2 vQ;
varying vec3 vP;
flat varying float vS;
void main() {
  float l = min((iJ.z + 2.) / max(uSun.y, .16), 42.);
  vec3 foot = vec3(iJ.x, 0., iJ.y) - uSun * 1.5, mid = foot + uSun * l * position.y;
  vec3 side = normalize(cross(uSun, uCam - mid) + vec3(1e-5, 0., 0.));
  float wide = (.25 + .75 * iJ.w * iJ.w) * (1. + .6 * position.y);
  vP = mid + side * position.x * wide;
  vQ = position.xy;
  vS = iJ.w;
  gl_Position = projectionMatrix * viewMatrix * vec4(vP, 1.);
}
`;
const FS = `
uniform float uHaze;
varying vec2 vQ;
varying vec3 vP;
flat varying float vS;
void main() {
  vec3 V = vP - uCam;
  float d = length(V), to = max(dot(V / d, uSun), 0.), edge = 1. - vQ.x * vQ.x;
  float dust = ns(vP.xz * .11 + vec2(uTime * .012, vP.y * .13 + vS * 7.)).g * .7 + ns(vP.zx * .41 + vec2(vP.y * .3, uTime * .02)).r * .3;
  float al = edge * edge * smoothstep(0., .10, vQ.y) * smoothstep(1., .45, vQ.y) * smoothstep(2., 9., d) * smoothstep(150., 60., d);
  al *= (.45 + 1.8 * pow(to, 5.)) * smoothstep(.25, .75, dust) * (.4 + .6 * vS) * uHaze * cloudSh(vP.xz);
  gl_FragColor = vec4(uSunCol * al * .052, 1.);
}
`;
const haze = { value: 0 };
let o;
export function beams(trees, small) {
  const r = dice(97),
    J = [];
  // the tall trees along the roads: their crowns reach over the way
  trees.forEach(([x, y, h, , wide], i) => {
    if (wide === undefined || h < 15 || i % (small ? 6 : 3)) return;
    const a = r() * 6.28,
      d = 2 + r() * h * 0.5;
    J.push(x + Math.cos(a) * d, -(y + Math.sin(a) * d), h * (0.5 + 0.2 * r()), r());
  });
  const g = new THREE.InstancedBufferGeometry();
  g.setAttribute('position', new THREE.BufferAttribute(new Float32Array([-1, 0, 0, 1, 0, 0, 1, 1, 0, -1, 1, 0]), 3));
  g.setIndex([0, 1, 2, 0, 2, 3]);
  g.setAttribute('iJ', new THREE.InstancedBufferAttribute(new Float32Array(J), 4));
  g.instanceCount = J.length / 4;
  g.boundingSphere = new THREE.Sphere(new THREE.Vector3(1180, 0, 1560), 700);
  const add = { transparent: true, depthWrite: false, blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneFactor, blendSrcAlpha: THREE.ZeroFactor, blendDstAlpha: THREE.OneFactor }; // prettier-ignore
  o = E.add(g, E.mat(VS, COMMON + FS, { uHaze: haze }, { side: 2, ...add }), null, 6, 'lumphini sunbeams').a;
  o.frustumCulled = false;
  o.visible = false;
}
const ramp = (a, b, x) => Math.max(0, Math.min(1, (x - a) / (b - a)));
export function beamsUpdate(eye, here) {
  if (!o) return;
  const up = E.G.uSun.value.y,
    h = E.hour;
  haze.value =
    ramp(0.03, 0.12, up) *
    ramp(0.72, 0.42, up) *
    (h < 12 ? 1.5 : 1) *
    ramp(5.6, 6.3, h) *
    ramp(18.6, 17.9, h) *
    (1 - (E.G.uRain?.value ?? 0));
  o.visible = here && eye.y < 40 && haze.value > 0.01;
}
