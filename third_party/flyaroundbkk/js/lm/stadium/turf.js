// The ground of the whole site, one mesh drawn in painter's order over the photograph: grass with its mowing stripes and lines, the running track,
// asphalt, slabs, pavers, lawns, bays of the car parks, the boards of the cycling track.
import * as THREE from 'three';
import { mat } from '../../engine.js';
import { COMMON } from '../../glsl.js';
import { U, LIGHT } from './light.js';
import { O, TURN, BEND, HALF, LANE } from './plan.js';
export const G = {
  field: 0, // everything inside the front wall
  asphalt: 1,
  slabs: 2, // panel: size of a slab
  pavers: 3, // bands round the stadium
  lawn: 4,
  earth: 5,
  road: 6, // uv: metres from the middle, metres along; panel: half width, 1 = dashed line in the middle, 2 = none
  bays: 7, // uv: along the row, across it; panel: width of a bay
  court: 9, // uv: metres from the middle; panel: half length, half width
  water: 10,
  kerb: 11,
}; // prettier-ignore
const f = (x) => x.toFixed(4);
const VS = `
attribute vec4 aN, aC, aD, aW;
varying vec3 vP, vC;
varying vec2 vW;

flat varying vec3 vE;
void main() {
  vP = position;
  vC = aC.rgb * aC.rgb;
  vW = aW.xy;
  vE = vec3(aW.zw, aN.w);
  gl_Position = projectionMatrix * viewMatrix * vec4(position, 1.);
}
`;
const FS = `
varying vec3 vP, vC;
varying vec2 vW;
flat varying vec3 vE;
${LIGHT}
float wd(float x) { return length(vec2(dFdx(x), dFdy(x))) + 1e-5; }
// a painted line, h wide to each side of 0
float line(float x, float h, float w) { return clamp((h - abs(x)) / w + .5, 0., 1.) * min(1., 2. * h / w + .25); }
// fine grain without a pattern: three turned scales, each pushed about by slower noise so that its tile never shows
vec4 grain(vec2 p) {
  vec2 q = mat2(.77, .64, -.64, .77) * p, o = ns(p * .057).rg * 3.;
  return clamp((ns(p * 1.31 + o) + ns(q * 3.7 - o.yx * 1.7) + ns(q.yx * .53 + o)) * .60 - .40, 0., 1.);
}
float inside(float x, float w) { return clamp(x / w + .5, 0., 1.); }
vec3 field(vec2 l, float d, out float ro, out vec3 N, out float shy) {
  float w = max(d * .0007, 1e-3) + .5 * max(wd(l.x), wd(l.y));
  vec2 k = abs(l);
  float s = length(vec2(l.x, l.y - clamp(l.y, -${f(HALF)}, ${f(HALF)}))) - ${f(BEND)}, near = 1. - smoothstep(10., 70., d);
  vec4 n = ns(l * .031), g = ns(l * .47), h = grain(l);
  // grass: cut in bands, each leaning the other way, worn in front of the goals
  float cut = pulse(l.y / 10.5 + .5, 0., .5, w / 10.5), lean = mix(-1., 1., cut);
  vec3 grass = mix(vec3(.058, .104, .024), vec3(.090, .143, .036), cut) * (.80 + .34 * n.r) * mix(1., .72 + .56 * h.r, near) * (.94 + .12 * g.g);
  float worn = smoothstep(.55, .95, exp(-dot((k - vec2(0., 50.5)) / vec2(7., 3.4), (k - vec2(0., 50.5)) / vec2(7., 3.4))) + .32 * g.r + .18 * n.b);
  grass = mix(grass, vec3(.17, .145, .065) * (.7 + .5 * h.g), .60 * worn);
  // white lines of a pitch of 105 by 68 metres
  float in_ = inside(34.06 - k.x, w) * inside(52.56 - k.y, w), h_ = .06;
  float y = 52.5 - k.y, L = max(line(k.x - 34., h_, w) * step(k.y, 52.56), line(y, h_, w) * step(k.x, 34.06));
  L = max(L, line(l.y, h_, w));
  L = max(L, max(line(length(l) - 9.15, h_, w), inside(.16 - length(l), w)));
  L = max(L, max(line(k.x - 20.16, h_, w) * step(y, 16.56), line(y - 16.5, h_, w) * step(k.x, 20.2)));
  L = max(L, max(line(k.x - 9.16, h_, w) * step(y, 5.56), line(y - 5.5, h_, w) * step(k.x, 9.2)));
  float sp = length(vec2(k.x, y - 11.));
  L = max(L, max(inside(.13 - sp, w), line(sp - 9.15, h_, w) * step(16.5, y)));
  L = max(L, line(length(vec2(k.x - 34., y)) - 1., h_, w));
  grass = mix(grass, vec3(.66, .68, .62), L * in_ * .92);
  // the half moons behind the goals and the track are the same rubber
  vec3 red = vec3(.36, .110, .062) * (.80 + .30 * n.g) * (.92 + .16 * g.b) * mix(1., .84 + .32 * h.b, near);
  float moon = inside(k.y - 58.5, w) * inside(-1. - s, w);
  vec3 c = mix(grass, red * (.82 + .2 * n.b), moon);
  c = mix(c, vec3(.5, .49, .45), line(k.y - 58.5, .07, w) * inside(-1. - s, w));
  float tr = inside(s, w) * inside(${f(8 * LANE)} - s, w), lane = s / ${f(LANE)};
  // the home straight runs on to the south for the hurdles
  float ex = inside(-l.x - ${f(BEND)}, w) * inside(${f(BEND + 8 * LANE)} + l.x, w) * inside(-l.y - ${f(HALF)}, w) * inside(l.y + 60., w);
  float gutter = line(s + .12, .12, w);
  c = mix(c, vec3(.42, .41, .38), gutter);
  vec3 apron = vec3(.215, .205, .190) * (.78 + .36 * n.r) * (.9 + .2 * g.r);
  // long jump on the east side: a runway and a pit of sand
  float jx = l.x - ${f(BEND + 8 * LANE + 2.3)};
  apron = mix(apron, red, inside(.61 - abs(jx), w) * inside(24. - abs(l.y + 4.), w));
  apron = mix(apron, vec3(.55, .46, .30) * (.8 + .3 * h.r), inside(1.38 - abs(jx), w) * inside(4.5 - abs(l.y - 25.), w));
  c = mix(c, apron, inside(s - ${f(8 * LANE)}, w));
  c = mix(c, red, max(tr, ex));
  float white = 0.;
  for (int i = 0; i < 1; i++) {
    float q = lane - floor(lane + .5);
    white = line(q * ${f(LANE)}, .025, w) * tr;
    white = max(white, line(fract((-l.x - ${f(BEND)}) / ${f(LANE)} + .5) - .5, .02, w / ${f(LANE)}) * ex);
  }
  white = max(white, line(l.y + ${f(HALF)}, .03, w) * tr * step(l.x, 0.));  // the finish
  white = max(white, line(l.y + 57.8, .03, w) * ex);
  c = mix(c, vec3(.60, .58, .54), white * .85);
  float turf = 1. - max(max(moon, tr), max(ex, inside(s, w)));
  N = normalize(vec3(0., 1., 0.) + ((h.rgb - .5) * .24 * near + vec3(${f(-Math.sin(TURN))}, 0., ${f(-Math.cos(TURN))}) * lean * .12) * turf);
  ro = mix(.85, 1., turf);
  // The rain pass (js/shade/rain.js) darkens wet ground by night but spares all that lies within a stride of grass, which would leave a bright
  // border along the track: take that strip down by as much beforehand, and give the rest back a little of its floodlight.
  float stride = max(1.7, 4. * max(wd(l.x), wd(l.y))), off = mix(s, min(k.y - 58.5, -1. - s), moon);
  shy = mix(mix(.42, 1.6, smoothstep(.7 * stride, 1.15 * stride, off)), 1., turf);
  return c;
}
void main() {
  float d = length(uCam - vP);
  int m = int(vE.z + .5);
  vec2 S = vE.xy, p = vP.xz, fw = vec2(wd(vW.x), wd(vW.y));
  vec4 n = ns(p * .021), g = ns(p * .19), h = grain(p);
  float near = 1. - smoothstep(12., 90., d), w = max(fw.x, fw.y), ro = .9, shy = 1.;
  vec3 a = vC, N = vec3(0., 1., 0.), c0 = vec3(0.);
  if (m == 0) {
    vec2 r = vec2(vP.x - ${f(O[0])}, -vP.z - ${f(O[1])});
    a = field(vec2(r.x * ${f(Math.cos(TURN))} + r.y * ${f(Math.sin(TURN))}, -r.x * ${f(Math.sin(TURN))} + r.y * ${f(Math.cos(TURN))}), d, ro, N, shy);
  } else if (m == 1 || m == 6 || m == 7) {  // asphalt: patched, darker where the oil drips
    a *= (.80 + .32 * n.r) * (.90 + .20 * g.g) * mix(1., .72 + .56 * h.r, near);
    a = mix(a, a * .62, .7 * smoothstep(.60, .64, ns(p * .0095 + .3).g) * step(.5, fract(n.b * 7.)));
    float crack = smoothstep(.012, .0, abs(g.b - .5)) * near * .5;
    a *= 1. - crack;
    float mk = 0.;
    if (m == 6) {
      float u = abs(vW.x);
      a *= 1. - .16 * smoothstep(1.1, .3, abs(u - S.x * .5));
      if (S.y < .5) mk = line(vW.x, .06, fw.x) * pulse(vW.y / 9., 0., .34, fw.y / 9.);
      mk = max(mk, line(u - S.x + .25, .05, fw.x) * .8 * step(S.y, 1.5));
      a = mix(a, vec3(.13, .115, .09), .6 * smoothstep(S.x - .9, S.x, u) * g.r);
    } else if (m == 7) {
      mk = line(fract(vW.x / S.x + .5) - .5, .05 / S.x, fw.x / S.x) * step(abs(vW.y), 5.);
      mk = max(mk, line(vW.y, .05, fw.y));
      a = mix(a, a * .55, .6 * smoothstep(.75, .25, length(vec2(fract(vW.x / S.x) - .5, (abs(vW.y) - 2.) / 2.2))) * g.r);
    }
    a = mix(a, vec3(.50, .49, .45), mk * (.45 + .5 * g.r) * .85);
    ro = .88;
  } else if (m == 2) {
    vec2 q = vW / S, f = fw / S;
    float k = 1. - smoothstep(.25, .8, max(f.x, f.y));
    a *= (.72 + .42 * n.r) * (.86 + .26 * g.r) * mix(1., .90 + .2 * h.g, near) * mix(1., .88 + .24 * h21(floor(q)), k);
    // whole fields of it were tarred over at one time or another
    a = mix(a, vec3(.135, .13, .122) * (.8 + .4 * g.g), .82 * step(.52, ns(floor(vW / 27.) * .137 + .11).g + (n.b - .5) * .05));
    a *= 1. - .38 * max(pulse(q.x, 0., .022 / S.x, f.x), pulse(q.y, 0., .022 / S.y, f.y));
    a = mix(a, vec3(.085, .08, .068), .34 * smoothstep(.55, .80, n.g * .6 + g.b * .4));
    ro = .82;
  } else if (m == 3) {  // concrete pavers in rings and spokes round the stadium
    vec2 r = p - MID.xz;
    float R = length(r), an = atan(r.y, r.x) / 6.2831853 * 72., wR = wd(R), wa = wR * 72. / (6.2831853 * R);
    float ring = pulse(R / 5.2, 0., .13, wR / 5.2), spoke = pulse(an, 0., .11, wa);
    vec2 q = p / .3;
    float fq = w / .3, k = 1. - smoothstep(.3, .9, fq);
    a *= (.78 + .34 * n.r) * (.88 + .22 * g.r) * mix(1., .80 + .40 * h21(floor(q)), k);
    a = mix(a, vec3(.27, .115, .080) * (.8 + .35 * g.g), .8 * max(ring, spoke));
    a *= 1. - .30 * k * max(pulse(q.x, 0., .05, fq), pulse(q.y, 0., .05, fq));
    a = mix(a, vec3(.08, .075, .06), .32 * smoothstep(.55, .80, n.g * .6 + g.b * .4));
    ro = .75;
    // the lit concourses and the stairs shine out over it on the evening of a match
    c0 = a * vec3(1., .80, .52) * uNight * smoothstep(0., .4, uFull) * (1.1 * exp(-max(R - 128., 0.) / 7.) * (.55 + .45 * pulse(an * 2. + .3, .1, .9, .4)) + .10);
  } else if (m == 4) {
    vec3 c = mix(vec3(.052, .098, .018), vec3(.115, .140, .040), n.g * .7 + g.r * .3);
    c = mix(c, vec3(.20, .155, .085), .7 * smoothstep(.60, .80, n.b * .55 + g.g * .45));
    a = c * a * (.78 + .4 * g.b) * mix(1., .55 + .9 * h.r, near);
    N = normalize(N + (h.rgb - .5) * .3 * near);
    ro = .92;
  } else if (m == 5) {
    a *= (.75 + .4 * n.r) * (.80 + .4 * g.g) * mix(1., .75 + .5 * h.r, near);
    ro = .95;
  } else if (m == 9) {
    vec2 k = abs(vW);
    float L = max(line(k.x - S.x + 1.2, .05, w) * step(k.y, S.y - 1.2), line(k.y - S.y + 1.2, .05, w) * step(k.x, S.x - 1.2));
    L = max(L, max(line(vW.x, .05, w) * step(k.y, S.y - 1.2), line(length(vW) - 2.4, .05, w)));
    L = max(L, line(length(vec2(k.x - S.x + 1.2, vW.y)) - 5., .05, w) * step(k.x, S.x - 1.2));
    float in_ = step(k.x, S.x - 1.2) * step(k.y, S.y - 1.2);
    a = mix(a * vec3(1.5, .62, .55), a, in_) * (.82 + .28 * n.r) * (.92 + .16 * g.r);
    a = mix(a, vec3(.62), L * .85);
    ro = .7;
  } else if (m == 10) {
    N = normalize(vec3((ns(p * .21 + uTime * .02).r - .5) * .06, 1., (ns(p * .21 - uTime * .017).g - .5) * .06));
    a *= .6;
    ro = .04;
  } else if (m == 11) {
    a *= (.80 + .3 * n.r) * (.9 + .2 * g.r);
    ro = .8;
  }
  vec3 c = lit(a, N, vP, ro, 0., m == 10 ? .03 : m == 0 || m == 4 ? .015 : .035, 1.);
  c += a * flood(vP, N) * (m == 0 ? .95 : 1.) + c0;
  c *= mix(1., shy, uNight * min(1., uWet * 1.25));
  gl_FragColor = vec4(c, 1.);
}
`;
export const ground = () => {
  const m = mat(VS, COMMON + FS, U, { side: 2, depthFunc: THREE.AlwaysDepth });
  return m;
};
