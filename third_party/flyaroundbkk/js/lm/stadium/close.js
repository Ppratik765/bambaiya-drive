// The seats and the people within some eleven metres of the eye, modelled one by one. Who sits where, and in which shirt, comes from the same
// sums as on the ribbons of the stand (skin.js), so that nobody changes when the eye comes nearer.
import * as THREE from 'three';
import { add, mat, moving } from '../../engine.js';
import { COMMON } from '../../glsl.js';
import { Mk } from '../oldtown/mk.js';
import { U, LIGHT, FACE, CLOSE, MELT } from './light.js';
import { FOLK } from './skin.js';
import { around } from './bowl.js';
import { TURN, local, world } from './plan.js';
const MAX = 1500,
  REACH = CLOSE + 0.5;
// a bucket seat on its bracket, looking along +x; the tread is y = 0
function seat() {
  const m = new Mk(),
    X = (s) => 0.42 * (s - 0.5);
  m.panel(0, 0).ink(0xffffff);
  const c = (z) => 0.05 * (2 * z - 1) ** 4; // edges turned up
  m.sheet(
    (s, t) => [0.22 - 0.4 * t, 0.43 - 0.03 * Math.sin(t * 2.6) + c(s) - 0.05 * Math.max(0, 0.2 - t) * 4, -X(s) * 1.06],
    5,
    3,
  );
  m.sheet(
    (s, t) => [-0.17 - 0.05 * t - 0.03 * Math.sin(t * 3.1) + c(s) * 1.2, 0.43 + 0.36 * t, -X(s) * (1.06 - 0.1 * t * t)],
    5,
    3,
  );
  m.ink(0x5c6063).box(0, 0.22, 0, 0.24, 0.2, 0.06).box(-0.14, 0.3, 0, 0.1, 0.08, 0.3);
  return m.geo();
}
// someone sitting; the arms (panel 1 and 2) go up when there is something to cheer
function sitter() {
  const m = new Mk(),
    S = 0xffffff,
    K = 0xff00ff, // skin
    H = 0x00ff00, // hair
    L = 0x0000ff; // trousers
  m.panel(0, 0).push().move(-0.02, 0.43, 0).tilt(0, 0.1);
  m.ink(S).loft([[0.16, 0], [0.17, 0.2], [0.19, 0.42], [0.15, 0.52], [0.06, 0.57]], 8); // prettier-ignore
  m.ink(K).loft([[0.052, 0.55], [0.05, 0.64]], 5).pop(); // prettier-ignore
  m.ink(K).ball(-0.03, 1.17, 0, 0.098, 8, 1.22).ink(H).ball(-0.055, 1.195, 0, 0.102, 8, 1.18);
  m.ink(K).box(0.065, 1.15, 0, 0.03, 0.035, 0.024);
  for (const s of [-1, 1]) {
    m.panel(0, 0).ink(L).rod([0, 0.5, s * 0.09], [0.42, 0.5, s * 0.12], 0.085, 0.065, 6).rod([0.42, 0.5, s * 0.12], [0.4, 0.09, s * 0.12], 0.062, 0.045, 5); // prettier-ignore
    m.ink(0x26282c).box(0.45, 0.0, s * 0.12, 0.25, 0.09, 0.09);
    m.panel(s < 0 ? 1 : 2, 0.9);
    m.ink(S).rod([-0.05, 0.9, s * 0.2], [0.02, 0.68, s * 0.25], 0.056, 0.05, 5).ink(K).rod([0.02, 0.68, s * 0.25], [0.26, 0.62, s * 0.13], 0.038, 0.03, 5); // prettier-ignore
  }
  return m.geo();
}
const HASH = `
float h11(float p) { p = fract(p * .1031); p *= p + 33.33; p *= p + p; return fract(p); }
float h21(vec2 p) { vec3 q = fract(vec3(p.xyx) * .1031); q += dot(q, q.yzx + 33.33); return fract((q.x + q.y) * q.z); }
uniform float uFull, uPhone, uCheer, uTime;
${FOLK}
`;
const VS = `
attribute vec4 aN, aC, aW, iA, iB, iC;  // iA: place and turn; iB: block, row, seat, metres behind the front wall; iC: colour of the seat, 1 = visitor
varying vec3 vP, vN, vC, vH;
${HASH}
void main() {
  vec3 p = position, n = normalize(aN.xyz), c = aC.rgb * aC.rgb;
  float white = step(.99, min(aC.r, min(aC.g, aC.b)));
  vH = vec3(0., 0., -1.);
#ifdef SEATS
  bool gone = h21(vec2(iB.z, iB.y) + iB.x / 255. * 97.) < .008;
  float j = h21(vec2(iB.z, iB.y) + iB.x / 255. * 97.), z = h21(vec2(iB.y, iB.z) + 3.);
  vec3 s = mix(iC.rgb, vec3(dot(iC.rgb, vec3(.4, .5, .1))) * 1.25 + .05, .08 + .28 * j * j) * (.86 + .28 * z);
  c = mix(c, s, white);
#else
  float h = h21(vec2(iB.z, iB.y) + iB.x * 31.), z = h21(vec2(iB.y, iB.z) + iB.x * 3.1);
  bool gone = taken(iB.x, iB.w, iB.z, iB.y) < .5;
  float up = step(.93, fract(z * 7.3 + floor(uTime * .13 + h * 5.) * .37)) * uCheer, l = aW.z;
  vec3 skin = mix(vec3(.42, .25, .16), vec3(.24, .13, .08), z);
  if (white > .5) c = shirt(h, iC.w) * (.75 + .5 * z);
  else if (aC.r > .99 && aC.g < .01) {
    c = skin;
    if (position.y > 1.) vH = vec3(position.z, position.y - 1.17, position.x + .03);
  }
  else if (aC.g > .99 && aC.r < .01) c = fract(z * 13.) < .16 ? shirt(fract(h * 3.), 0.) : vec3(.018, .015, .013);
  else if (aC.b > .99 && aC.r < .01) c = mix(vec3(.05, .055, .08), vec3(.12, .10, .08), step(.6, fract(h * 17.)));
  if (l > .5) {
    float a = up * (2.3 + .25 * sin(uTime * 7. + h * 30.)) + (l > 1.5 ? .5 * step(1. - uPhone, h21(vec2(iB.z, iB.y) + 91.7)) : 0.), k = cos(a), t = sin(a);
    vec2 q = p.xy - vec2(-.05, aW.w);
    p.xy = vec2(q.x * k - q.y * t, q.x * t + q.y * k) + vec2(-.05, aW.w);
    n.xy = vec2(n.x * k - n.y * t, n.x * t + n.y * k);
  }
  float lean = (z - .5) * .25 + .02 * sin(uTime * (.6 + z) + h * 20.);
  p.x += max(0., p.y - .5) * lean;
  p.z += max(0., p.y - .5) * (h - .5) * .16;
  p *= .92 + .14 * h;
  p.y += up * .12 * abs(sin(uTime * 4. + h * 30.));
#endif
  if (gone) {
    gl_Position = vec4(2., 2., 2., 1.);
    return;
  }
  float k = cos(iA.w), t = sin(iA.w);
  vP = vec3(p.x * k + p.z * t, p.y, -p.x * t + p.z * k) + iA.xyz;
  vN = vec3(n.x * k + n.z * t, n.y, -n.x * t + n.z * k);
  vC = c;
  gl_Position = projectionMatrix * viewMatrix * vec4(vP, 1.);
}
`;
const FS = `
varying vec3 vP, vN, vC, vH;
${LIGHT}
${FACE}
void main() {
  if (ign() < ${MELT}length(uCam - vP))) discard;
  vec3 N = normalize(vN);
  if (dot(N, uCam - vP) < 0.) N = -N;
#ifdef SEATS
  vec3 a = mix(vC, vec3(.25, .22, .17), .16 * ns(vP.xz * .7 + vP.y).r);
  float ro = .38;
#else
  vec3 a = face(vC, vH);
  float ro = .85;
#endif
  vec3 c = lit(a, N, vP, ro, 0., .04, .8) + a * .85 * flood(vP, N);
  gl_FragColor = vec4(c, 1.);
}
`;
const lin = (h) => [16, 8, 0].map((s) => (((h >> s) & 255) / 255) ** 2.2);
let S, P, A, B, C;
const last = new THREE.Vector3(1e9, 0, 0),
  ahead = new THREE.Vector3(),
  turn = new THREE.Vector3();
function make(src, seats) {
  const g = new THREE.InstancedBufferGeometry();
  g.setIndex(src.index);
  for (const k in src.attributes) g.setAttribute(k, src.attributes[k]);
  g.setAttribute('iA', A);
  g.setAttribute('iB', B);
  g.setAttribute('iC', C);
  g.instanceCount = 0;
  g.boundingSphere = new THREE.Sphere(new THREE.Vector3(), 1e6);
  const m = mat(VS, COMMON + FS, U, { side: 2, defines: seats ? { SEATS: 1 } : {} }),
    o = add(g, seats ? m : moving(m), null, 0, seats ? 'near seats' : 'near crowd');
  o.a.visible = false;
  return o;
}
export function init() {
  [A, B, C] = [0, 0, 0].map(() =>
    new THREE.InstancedBufferAttribute(new Float32Array(MAX * 4), 4).setUsage(THREE.DynamicDrawUsage),
  );
  S = make(seat(), true);
  P = make(sitter(), false);
}
export function update(eye, camera, inside) {
  if (!S) return;
  camera.getWorldDirection(turn);
  if (!inside || eye.y > 60) {
    S.a.visible = P.a.visible = false;
    U.uClose.value = 0;
    last.set(1e9, 0, 0);
    return;
  }
  if (last.distanceToSquared(eye) > 1.5 || turn.dot(ahead) < 0.97) {
    last.copy(eye);
    ahead.copy(turn);
    const [p, q] = local(eye.x, -eye.z);
    let n = 0;
    around(p, q, eye.y, REACH, (a, o, y, f, bay, row, k, d, c, away) => {
      const [e, no] = world(a, o),
        x = e - eye.x,
        h = y + 0.6 - eye.y,
        z = -no - eye.z,
        l = Math.hypot(x, h, z);
      if (n >= MAX || (l > 2.5 && x * turn.x + h * turn.y + z * turn.z < 0.45 * l)) return;
      A.setXYZW(n, e, y, -no, f + TURN);
      B.setXYZW(n, bay, row, k, d);
      C.setXYZW(n, ...lin(c), away ? 1 : 0);
      n++;
    });
    A.needsUpdate = B.needsUpdate = C.needsUpdate = true;
    S.g.instanceCount = P.g.instanceCount = n;
  }
  const on = S.g.instanceCount > 0;
  S.a.visible = on;
  P.a.visible = on && U.uFull.value > 0.001;
  U.uClose.value = on ? 1 : 0;
}
