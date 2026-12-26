// Surfaces of rooftop machinery and of the balconies, ledges and fins that stand proud of tower walls.
import { HIGH_FN } from './high.js';
const HEAD = `
varying vec3 vP, vN, vC;
varying vec2 vW;
flat varying float vM;
flat varying vec2 vK;
`;
const BEAT = HIGH_FN.slice(HIGH_FN.indexOf('float beat('), HIGH_FN.indexOf('// One tower in five'));
export const ROOFTOP_FS =
  HEAD +
  BEAT +
  `
void main() {
  vec3 N = normalize(vN), V = uCam - vP;
  float d = length(V);
  if (dot(N, V) < 0.) N = -N;
  int m = int(vM + .5), k = int(vK.x + .5);
  vec3 a = vC, e = vec3(0.);
  float ro = .75, me = 0., f0 = .04, ao = 1.;
  vec2 fw = vec2(length(vec2(dFdx(vW.x), dFdy(vW.x))), length(vec2(dFdx(vW.y), dFdy(vW.y)))) + 1e-4;
  vec4 g = ns(vP.xz * .11 + vP.y * .07), h = ns(vec2(vP.x + vP.z, vP.y) * .31);
  float dirt = .72 + .5 * g.r, run = smoothstep(.50, .75, ns(vec2((vP.x + vP.z) * .9, vP.y * .06)).g);
  if (m == 20) {  // square things
    vec3 T = abs(N.y) > .5 ? vec3(1., 0., 0.) : normalize(vec3(N.z, 0., -N.x));
    float u = dot(vP, T);
    if (k == 0) {  // duct: sheet steel with a flange every 1.2 m
      float w = length(vec2(dFdx(vW.x), dFdy(vW.x)));
      a *= dirt * (1. - .35 * pulse(u / 1.2, 0., .07, fwidth(u) / 1.2));
      me = .35;
      ro = .5;
    } else if (k == 1 || k == 9) {
      a *= dirt * (1. - .25 * run);
      if (k == 9) ro = .6;
    } else if (k == 2) {
      if (abs(N.y) < .5) a *= .35 + .65 * pulse(vP.y / .22, 0., .55, fwidth(vP.y) / .22);
      a *= dirt;
    } else if (k == 3) {
      float q = max(pulse(vP.x / 1.1, 0., .05, .02), pulse(vP.z / 1.1, 0., .05, .02));
      a = mix(a, vec3(.35), q);
      ro = .12;
      f0 = .08;
    } else if (k == 4) {
      if (N.y > .5) {
        vec4 w = ns(vP.xz * .21 + uTime * .03);
        N = normalize(vec3((w.r - .5) * .12, 1., (w.g - .5) * .12));
        a = vec3(.04, .26, .32) * (.8 + .5 * w.b);
        ro = .05;
        e = vec3(.03, .42, .50) * uNight * (.35 + .4 * w.b);  // lamps under water
      }
    } else if (k == 7) {
      a *= .75 + .35 * pulse(vP.x / .16, 0., .85, fwidth(vP.x) / .16);
    } else if (k == 8) {
      e = a * max(uNight, uRain * .4) * 2.4;
      a = vec3(.5);
    }
  } else if (m == 1) {
    if (abs(N.y) < .5) a *= .30 + .70 * pulse(vW.y / .17, 0., .5, fw.y / .17);
    a *= dirt * (1. - .35 * run);
  } else if (m == 2) {  // bracing: crossed bars with sky between them
    vec2 q = vW * vec2(1., 9.);
    float x = min(abs(fract(q.x + q.y) - .5), abs(fract(q.x - q.y) - .5));
    if (x > .07 + fwidth(q.x + q.y) * .5 && ign() > .10) discard;
    a = mix(vec3(.55, .05, .03), vec3(.72), step(.5, fract(vW.y * 3.5 + .5)));
  } else if (m == 3) {
    float r = length(vW), t = atan(vW.y, vW.x) + uTime * (4. + vK.y * 3.);
    a = mix(vec3(.05), vec3(.22), step(.5, fract(t * .7958)) * step(.18, r));
    a = mix(a, vec3(.42), pulse(r * 7., 0., .16, fwidth(r) * 7.) * .8);
  } else if (m == 4) {
    a *= .55 + 1.2 * h.a * h.r * 2.;
    N = normalize(N + (vec3(h.r, h.g, h.b) - .5) * 1.4);
    e = a * vec3(1., .75, .45) * uNight * .16;
    ro = .85;
  } else if (m == 6) {
    a *= dirt * (1. - .2 * run);
  } else if (m == 7) {
    a *= dirt;
    me = .5;
    ro = .42;
  } else if (m == 8) {
    a = mix(vec3(.55, .05, .03), vec3(.75), step(.5, fract(vW.y * 3.5 + .5)));
  } else if (m == 9) {
    vec2 q = vW, b = abs(q);
    float r = length(q), w = fwidth(r);
    float l = max(smoothstep(w, -w, abs(r - .84) - .03), max(step(abs(b.x - .26), .045) * step(b.y, .42), step(b.x, .26) * step(b.y, .045)));
    a = mix(mix(vec3(.10, .12, .115), vec3(.05, .15, .09), step(r, .84)) * (.8 + .4 * g.r), vec3(.80), l);
    float n = abs(fract(atan(q.y, q.x) * 1.9099) - .5);  // green lamps around the rim
    e = vec3(.1, 1., .45) * uNight * step(.93, r) * step(.44, n) * 1.6;
  } else {
    a *= dirt * (1. - .4 * run);
    ro = .55;
  }
  ro = mix(ro, ro * .55, uWet);
  a *= 1. - .25 * uWet;
  e += a * vec3(1., .04, .02) * beat(vK.y) * max(uNight, uRain * .3) * .028 * step(45., vP.y);
  if (vP.y > 30.) e += a * roofLamps(vP, vK.y) * 1.4;
  gl_FragColor = vec4(lit(a, N, vP, ro, me, f0, ao) + e, 1.);
}
`;
// Balconies and fins shrink sideways into the wall at the edge of their range, never downwards.
export const FRAME_VS = `
attribute vec3 aC;
attribute float aM;
attribute vec2 aW;
attribute vec4 iA, iB, iC;
uniform float uRange;
uniform vec3 uEye;
varying vec3 vP, vN, vC;
varying vec2 vW;
flat varying float vM;
flat varying vec2 vK;
void main() {
  float far = uRange * (iB.w > 2.5 ? .5 : 1.);  // slender fins go first, before they are thinner than a pixel
  float q = cos(iA.w), r = sin(iA.w), g = 1. - smoothstep(far * .8, far, length(iA.xz - uEye.xz));
  bool rail = iB.w > .5 && iB.w < 2.5;
  vec3 p = position, n = normal;
  p.y *= rail && abs(aM) < .5 ? .19 : iB.y;
  if (abs(aM) > .5) {  // rails: a thin sheet just inside the slab's edge, or nothing
    p.z -= sign(aM) * .06 / iB.z;
    if (!rail) p = vec3(0.);
  }
  p.xz *= iB.xz - (1. - g) * min(vec2(3.2), iB.xz * .5);
  vP = vec3(p.x * q + p.z * r, p.y, -p.x * r + p.z * q) + iA.xyz;
  if (g <= 0.) vP = iA.xyz;
  vN = vec3(n.x * q + n.z * r, n.y, -n.x * r + n.z * q);
  vC = iC.rgb;
  vM = aM;
  vW = vec2(position.x * iB.x, p.y);
  vK = vec2(iB.w, iC.w);
  gl_Position = projectionMatrix * viewMatrix * vec4(vP, 1.);
}
`;
export const FRAME_FS =
  HEAD +
  `
void main() {
  vec3 N = normalize(vN), a = vC;
  int k = int(vK.x + .5);
  bool rail = abs(vM) > .5;
  float ro = .85, me = 0., f0 = .04;
  vec4 g = ns(vec2(vP.x + vP.z, vP.y) * vec2(.23, .19));
  a *= .86 + .22 * g.r;
  if (rail && k == 2) {  // glass rail: half the dots are let through, the antialiasing makes it transparent
    if (vW.y < .98 && ign() < .62) discard;
    a = vW.y > .98 ? vec3(.45) : vec3(.20, .26, .26);
    ro = .06;
    f0 = .09;
  } else if (k == 3) {
    me = .25;
    ro = .45;
    f0 = .08;
  } else
    a *= 1. - .30 * smoothstep(.55, .80, ns(vec2((vP.x + vP.z) * .5, vP.y * .03)).g);
  vec3 c = lit(a, N, vP, mix(ro, ro * .6, uWet), me, f0, N.y < -.5 ? .5 : 1.);
  if (N.y < -.5 && k > 0 && k < 3) c += a * vec3(1., .74, .46) * uNight * .035;  // the flats below light the underside
  gl_FragColor = vec4(c, 1.);
}
`;
