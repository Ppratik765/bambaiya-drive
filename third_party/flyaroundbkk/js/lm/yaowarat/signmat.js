// How the signs look: panels with tubes and bulbs round their edge, and the letters on them.
import * as THREE from 'three';
import { mat } from '../../engine.js';
import { COMMON } from '../../shade/common.js';
import { SHEET, tGlyph } from './glyphs.js';
// STYLE: what a sign is made of; SHAPE: its outline
export const STYLE = { neon: 0, box: 1, bulbs: 2, gilt: 3, steel: 4, open: 5 },
  SHAPE = { rect: 0, round: 1, arch: 2, disc: 3, notch: 4, crown: 5 };
const UNPACK = `
vec3 colour(float p) {
  vec3 c = vec3(floor(p / 65536.), floor(mod(p, 65536.) / 256.), mod(p, 256.)) / 255.;
  return pow(c, vec3(2.2));
}
`;
// iA: place and turn, iB: width, height, depth, style + 8 * shape, iC: panel, first and second light, seed
const PANEL_VS = `
attribute vec4 iA, iB, iC;
varying vec3 vP, vN;
varying vec2 vL;
flat varying vec3 vBg, vC1, vC2;
flat varying vec4 vS;  // size, style, shape
flat varying float vSeed, vFace;
${UNPACK}
void main() {
  float q = cos(iA.w), r = sin(iA.w);
  vec3 p = position * iB.xyz, n = normal;
  vP = vec3(p.x * q + p.z * r, p.y, -p.x * r + p.z * q) + iA.xyz;
  vN = vec3(n.x * q + n.z * r, n.y, -n.x * r + n.z * q);
  vL = p.xy - vec2(0., iB.y * .5);
  vFace = abs(normal.z);
  vBg = colour(iC.x); vC1 = colour(iC.y); vC2 = colour(iC.z);
  vS = vec4(iB.xy, mod(iB.w, 8.), floor(iB.w / 8.));
  vSeed = iC.w;
  gl_Position = projectionMatrix * viewMatrix * vec4(vP, 1.);
}
`;
const OUTLINE = `
float rbox(vec2 p, vec2 b, float r) {
  vec2 q = abs(p) - b + r;
  return length(max(q, 0.)) + min(max(q.x, q.y), 0.) - r;
}
// distance to the edge of the sign, negative inside
float outline(vec2 p, vec2 s, float shape) {
  vec2 b = s * .5;
  if (shape < .5) return rbox(p, b, .02);
  if (shape < 1.5) return rbox(p, b, min(b.x, b.y) * .35);
  if (shape < 2.5) return p.y > b.y - b.x ? length(p - vec2(0., b.y - b.x)) - b.x : max(abs(p.x) - b.x, -p.y - b.y);
  if (shape < 3.5) return length(p) - min(b.x, b.y);
  if (shape < 4.5) {  // corners bitten off, as on a lacquered board
    float r = min(b.x, b.y) * .28;
    return max(rbox(p, b, .02), r - length(abs(p) - b));
  }
  float c = b.y - b.x * .55 * (abs(p.x) / b.x) * (abs(p.x) / b.x);  // crown: a pointed top
  return max(max(abs(p.x) - b.x, -p.y - b.y), p.y - c);
}
`;
const PANEL_FS =
  COMMON +
  OUTLINE +
  `
varying vec3 vP, vN;
varying vec2 vL;
flat varying vec3 vBg, vC1, vC2;
flat varying vec4 vS;
flat varying float vSeed, vFace;
// a glass tube of half width r at distance d, as wide as a pixel at least: x the glass, y its haze
vec2 tube(float d, float r, float px) {
  d = abs(d);
  float w = max(r, px * .7);
  return vec2(smoothstep(w + px * .5, w - px * .5, d) * min(1., r / w * 1.15), r / (d + r * 2.) * .22 * exp(-d * 2.4));
}
void main() {
  vec3 N = normalize(vN);
  int st = int(vS.z + .5);
  float px = length(vec2(length(dFdx(vL)), length(dFdy(vL)))) * .75 + 1e-4, d = outline(vL, vS.xy, vS.w), on = 1.;
  if (vFace > .5 && d > px * .5) discard;
  if (vFace < .5 && vS.w > 1.5 && vS.w < 3.5) discard;  // arches and discs have no square rim
  if (st == 5 && d < -.09) discard;                      // open frame
  vec4 n = ns(vP.xz * .31 + vP.y * .21), g = ns(vL * .7 + vSeed * 7.);
  float grime = 1. - .30 * smoothstep(.45, .8, ns(vec2(vL.x * .9 + vSeed * 5., vL.y * .06)).r);
  if (vSeed > .972) on = step(.35, h11(floor(uTime * 11.) + vSeed * 90.));  // one in thirty flickers
  vec3 a = vBg * (.75 + .4 * g.r) * grime, e = vec3(0.);
  float ro = .45, me = 0.;
  if (st == 4) {
    a = vBg * (.7 + .5 * n.g);
  } else if (vFace > .5) {
    float edge = d + .11;
    if (st == 0) {
      a *= mix(1.25, .55, uNight);
      vec2 t = tube(edge, .022, px), u = tube(d + .21, .018, px);
      float beat = vSeed > .5 && vSeed < .62 ? step(.5, fract(uTime * .7 + vSeed * 9.)) : 1.;
      e = vC1 * (t.x * 5.5 + t.y * 1.1) + vC2 * (u.x * 4.5 * beat + u.y * .8 * beat) + vec3(t.x + u.x * beat) * 1.2;
      e += vBg * (.16 + .5 * exp(d * 1.6)) * mix(vC1, vec3(1.), .3) * .5;  // the sheet catches its own tubes
      e += vC1 * .012;
    } else if (st == 1) {
      float lamp = .80 + .20 * pulse(vL.y / .55 + .25, 0., .55, px / .55) + .12 * (g.b - .5);  // tubes behind the sheet
      a = mix(a, vec3(.45), smoothstep(-.07 - px, -.07, d));
      e = vBg * 1.75 * lamp * smoothstep(.0, -.5, d + .02) + vBg * .7 * lamp;
      e *= 1. - smoothstep(-.07 - px, -.07, d);
      vec2 t = tube(d + .02, .016, px);
      e += vC1 * t.x * 3.;
    } else if (st == 2) {
      a *= mix(1.25, .6, uNight);
      // bulbs run round the edge in threes
      float per = .24, w = vS.x - .24, h = vS.y - .24;
      vec2 c = vL + vec2(w, h) * .5;
      bool side = min(abs(c.x), abs(c.x - w)) < min(abs(c.y), abs(c.y - h));
      float run = side ? (abs(c.x) < abs(c.x - w) ? c.y : w + h - c.y + h) : (abs(c.y - h) < abs(c.y) ? h + c.x : w - c.x - w), k = floor(run / per);
      vec2 q = vec2(fract(run / per) - .5, (vS.w < .5 ? edge : d + .13) / per);
      float lit_ = step(mod(k - floor(uTime * 7.), 3.), .5) * .85 + .15, far = smoothstep(.10, .5, px / per);
      float bulb = mix(smoothstep(.34, .12, length(q)) * 1.5, .32 * step(abs(q.y), .5), far);
      e = mix(vC1, vec3(1., .85, .6), .25) * bulb * mix(lit_, .45, far) * 7.;
      vec2 u = tube(d + .30, .018, px);
      e += vC2 * (u.x * 4.5 + u.y * .9) + vBg * (.2 + .5 * exp(d * 1.8)) * vC1 * .5 + vBg * .06;
    } else if (st == 3) {
      // lacquer in a gilt moulding, lit by small lamps along its top
      float m = smoothstep(-.10 - px, -.10, d) + .8 * smoothstep(.02 + px, .02, abs(d + .16));
      a = mix(a * .9, vec3(.95, .62, .20) * (.7 + .5 * g.g), clamp(m, 0., 1.));
      me = .7 * clamp(m, 0., 1.);
      ro = .28;
      float beam = pulse(vL.x / 1.1 + .1, .1, .9, .5), dn = (vS.y * .5 - vL.y);
      e = a * vec3(1., .74, .42) * (.45 + .9 * beam * exp(-dn * .9)) * 1.6;
    } else {
      a = vec3(.12);
      vec2 t = tube(d + .05, .02, px);
      e = vC1 * (t.x * 5. + t.y);
    }
  } else {
    a = mix(vBg * .35, vec3(.30), .4) * grime;
    e = st == 1 ? vBg * .5 : vBg * vC1 * .12;
  }
  vec3 V = normalize(uCam - vP);
  if (dot(N, V) < 0.) N = -N;
  // a sign takes little of the light it sheds itself
  gl_FragColor = vec4(lit(a * (1. - .7 * uNight), N, vP, ro, me, .05, .9) + e * uNight * on * mix(1., 1.7, smoothstep(120., 450., length(uCam - vP))), 1.);
}
`;
// iA: middle and turn, iB: width, height (with its margin of haze), style, place in the word 0..1, iU: place on the sheet,
// iC: face colour, light colour, seed, how the letters come on (0 steady, 1 one after another, 2 blink)
const TEXT_VS = `
attribute vec4 iA, iB, iU, iC;
varying vec3 vP, vN, vR;
varying vec2 vU, vQ;
flat varying vec3 vC1, vC2;
flat varying vec4 vS;
flat varying float vHigh, vMode;
${UNPACK}
void main() {
  float q = cos(iA.w), r = sin(iA.w);
  vec2 p = position.xy * iB.xy;
  vP = vec3(p.x * q, p.y, -p.x * r) + iA.xyz;
  vN = vec3(r, 0., q);
  vR = vec3(q, 0., -r);
  vQ = position.xy;
  vU = iU.xy + vec2(position.x + .5, .5 - position.y) * iU.zw;
  vC1 = colour(iC.x); vC2 = colour(iC.y);
  vS = vec4(iB.z, iB.w, iC.z, iB.y);
  vHigh = iB.y;
  vMode = iC.w;
  vec4 c = viewMatrix * vec4(vP, 1.);
  c.xyz *= 1. - min(.0016 + length(c.xyz) * 2.5e-5, .02);  // far off, keep clear of the panel behind
  gl_Position = projectionMatrix * c;
}
`;
const TEXT_FS =
  COMMON +
  `
#define SHEET ${SHEET}
uniform sampler2D tGlyph;
varying vec3 vP, vN, vR;
varying vec2 vU, vQ;
flat varying vec3 vC1, vC2;
flat varying vec4 vS;
flat varying float vHigh, vMode;
void main() {
  if (dot(vN, uCam - vP) < 0.) discard;
  vec3 t = texture2D(tGlyph, vU).rgb;
  int st = int(vS.x + .5);
  vec2 tx = vU * SHEET;
  float w = max(length(dFdx(tx)), length(dFdy(tx))), k = clamp(.62 * w, .10, .5);  // near by, letters keep a sharp edge
  float face = mix(smoothstep(.5 - k, .5 + k, t.r), t.r, smoothstep(.8, 2.2, w)), line = mix(smoothstep(.42 - k, .42 + k, t.g), t.g, smoothstep(.8, 2.2, w));
  float on = 1.;
  if (vMode > .5 && vMode < 1.5) on = .12 + .88 * step(vS.y * .6, fract(uTime * .19 + vS.z));
  else if (vMode > 1.5) on = .12 + .88 * step(.3, fract(uTime * .55 + vS.z));
  if (vS.z > .972) on *= step(.35, h11(floor(uTime * 11.) + vS.z * 90.));
  float al = max(face, line), haze = t.b * (1. - smoothstep(.36, .5, max(abs(vQ.x), abs(vQ.y))) * .9);
  vec3 a = vC1, e = vec3(0.);
  float ro = .4, me = 0., up = vQ.y + .5;
  vec3 N = vN;
  if (st == 1) {        // cut out of coloured sheet, lit from behind
    e = vC1 * 2.2 * al;
    haze *= .10;
    al = face;
  } else if (st == 3) { // gilt letters standing off the board
    vec2 dx = vec2(texture2D(tGlyph, vU + vec2(1.5, 0.) / SHEET).b - t.b, texture2D(tGlyph, vU + vec2(0., 1.5) / SHEET).b - t.b);
    N = normalize(vN + (vR * -dx.x + vec3(0., 1., 0.) * dx.y) * 5.);
    me = .8;
    ro = .3;
    a = vC1;
    e = vC1 * vec3(1., .8, .5) * (.9 + .8 * smoothstep(.0, 1., up)) * al;
    haze *= .12;
  } else if (st == 2) { // trough letters full of bulbs
    vec2 q = fract(vQ * vec2(vHigh) / .11) - .5;
    float far = smoothstep(.02, .06, w * vHigh / 120.), b = mix(smoothstep(.40, .10, length(q)) * 2.2, .85, far);
    e = mix(vC1, vec3(1., .9, .7), .2) * (face * b * 1.9 + face * .8) + vC2 * line * 3.2;
    a = vC1 * .4;
  } else {              // tubes bent along the edge of a painted letter
    float core = smoothstep(.55, 1., line);
    e = vC2 * line * 3.6 + vec3(core) * .7 + vC1 * face * (st == 5 ? 2.2 : 1.1);
    a = mix(vC1, vec3(.8), line * .3);
  }
  vec3 c = lit(a * (1. - .6 * uNight), N, vP, ro, me, .05, 1.) * al + (e * on + vC2 * haze * .30 * on * (st == 5 ? 1.2 : 1.)) * uNight;
  c *= mix(1., mix(1., 1.6, uNight), smoothstep(120., 450., length(uCam - vP)));
  gl_FragColor = vec4(c, al);
}
`;
export const panelMat = () => mat(PANEL_VS, PANEL_FS, {}, { side: 2 });
export const panelShade = () => mat(PANEL_VS, 'void main(){gl_FragColor=vec4(1.);}', {}, { side: 2 });
export const textMat = () =>
  mat(TEXT_VS, TEXT_FS, { tGlyph }, {
    transparent: true,
    depthWrite: false,
    blending: THREE.CustomBlending,
    blendSrc: THREE.OneFactor,
    blendDst: THREE.OneMinusSrcAlphaFactor,
    blendSrcAlpha: THREE.ZeroFactor,
    blendDstAlpha: THREE.OneFactor,
  }); // prettier-ignore
