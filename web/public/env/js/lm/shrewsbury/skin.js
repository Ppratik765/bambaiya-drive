// Surfaces of the campus, all in one shader: what stands and what lies on the ground (the ground is drawn first, over the plain city ground).
import * as THREE from 'three';
import { mat } from '../../engine.js';
import { COMMON } from '../../glsl.js';
import { PITCH, W, A } from './plan.js';
export const T = {
  white: 0, // render; panel: size of the joints, 0 = none
  plain: 1, // painted metal
  roof: 2, // ribbed metal; uv.x across the ribs, panel.x their distance, panel.y length of a sheet
  win: 3, // windows with blinds; panel: width and height of a bay
  curtain: 4, // green glass wall; uv.y from the floor of a storey, panel: distance of the mullions, storey height
  solar: 5, // panel: size of a module
  bars: 6, // railing of upright bars; panel: their distance, height
  mesh: 7, // tall wire fence; panel.x: size of the mesh
  lamp: 8,
  hedge: 9,
  cloth: 10, // awning, lit through
  deck: 11, // painted flat roof: puddles and dust
  court: 12, // the three tennis courts; uv: metres from the middle, along and across
  grid: 13, // window behind a white lattice; panel: width and height of a square
  dark: 14, // rooms seen through an open front
  shop: 15, // tall clear glass of a ground floor; panel: as win
  water: 16, // pool; uv: metres along and across the lanes; panel: half length, half width
  // on the ground
  turf: 20, // Canterbury Field: mowing stripes and the lines of the pitch
  lawn: 21,
  track: 22, // uv: metres from the middle, metres along; panel.x: width of a lane
  buff: 23, // orange-buff paving with paler bands
  drive: 24, // uv as track; panel.x: half width
  pave: 25, // brick; panel: size of a course
  earth: 26,
  kerb: 27,
  play: 28, // small pitch on the lawn; uv: metres from its middle; panel: half length, half width
}; // prettier-ignore
const f = (x) => x.toFixed(4);
const [px, py] = W(PITCH.c),
  pa = PITCH.a - A;
const VS = `
attribute vec4 aN, aC, aD, aW;
varying vec3 vP, vN, vC;
varying vec2 vW;
flat varying vec4 vE;
flat varying vec3 vD;
void main() {
  vP = position;
  vN = normalize(aN.xyz);
  vC = aC.rgb * aC.rgb;
  vD = aD.rgb;
  vW = aW.xy;
  vE = vec4(aW.zw, aN.w, 0.);
  gl_Position = projectionMatrix * viewMatrix * vec4(position, 1.);
}
`;
const FS = `
varying vec3 vP, vN, vC;
varying vec2 vW;
flat varying vec4 vE;
flat varying vec3 vD;
float wd(float x) { return length(vec2(dFdx(x), dFdy(x))) + 1e-5; }
float line(float x, float h, float w) { return clamp((h - abs(x)) / w + .5, 0., 1.) * min(1., 2. * h / w + .25); }
float inside(float x, float w) { return clamp(x / w + .5, 0., 1.); }
vec4 grain(vec2 p) {
  vec2 q = mat2(.77, .64, -.64, .77) * p, o = ns(p * .057).rg * 3.;
  return clamp((ns(p * 1.31 + o) + ns(q * 3.7 - o.yx * 1.7) + ns(q.yx * .53 + o)) * .60 - .40, 0., 1.);
}
// lines of a football pitch, half length L and half width M; l: metres from its middle
float marks(vec2 l, float L, float M, float w) {
  const float h = .055;
  vec2 k = abs(l);
  float y = L - k.x, in_ = step(k.x, L + .06) * step(k.y, M + .06);
  float a = max(line(y, h, w), line(k.y - M, h, w));
  a = max(a, max(line(l.x, h, w), max(line(length(l) - 8.2, h, w), inside(.15 - length(l), w))));
  a = max(a, max(line(k.y - 18., h, w) * step(y, 14.), line(y - 14., h, w) * step(k.y, 18.05)));
  a = max(a, max(line(k.y - 8.2, h, w) * step(y, 5.), line(y - 5., h, w) * step(k.y, 8.25)));
  float s = length(vec2(y - 9.8, k.y));
  return max(a, max(inside(.12 - s, w), line(s - 8.2, h, w) * step(14., y))) * in_;
}
// what is seen in a room behind a pane: q the bay, f the place in it
void room(vec2 id, vec2 f, vec2 S, float blind, vec3 cloth, out vec3 a, out vec3 e) {
  float h = h21(id + 3.), z = h21(id + 11.), drop = 1. - blind * (.35 + .65 * z);
  float shade = step(drop, f.y);
  a = mix(vec3(.030, .036, .038) * (.6 + 1.2 * f.y * f.y + .8 * z), cloth * (.90 + .14 * h21(id + 5.)), shade);
  // round lamps in the ceiling, seen from below through the clear part
  vec2 c = vec2(fract(f.x * 1.5 + z) - .5, (f.y - .80 - .10 * h) * 9.), kc = vec2(wd(f.x) * 1.5, wd(f.y) * 9.);
  a += vec3(.34, .36, .35) * step(3.9, S.y) * step(.45, h21(id + 17.)) * inside(.20 - length(c * vec2(1., .9)), max(kc.x, kc.y)) * (1. - shade) * (1. - smoothstep(.3, .9, max(kc.x, kc.y)));
  float on = step(h, uLitP * .30);
  e = uNight * on * mix(vec3(.95, .98, 1.), vec3(1., .80, .52), step(.6, z)) * mix(.34 * (.4 + .8 * f.y), .20, shade);
}
void main() {
  float d = length(uCam - vP);
  int m = int(vE.z + .5);
  vec3 N = normalize(vN), V = (uCam - vP) / d;
  if (dot(N, V) < 0. && m < 20) N = -N;
  vec3 a = vC, e = vec3(0.);
  vec2 S = vE.xy, fw = vec2(wd(vW.x), wd(vW.y));
  float ro = .8, f0 = .04, ao = 1., w = max(fw.x, fw.y);
  vec2 side = abs(N.y) > .7 ? vP.xz : vec2(vP.x * -N.z + vP.z * N.x, vP.y);
  vec4 n = ns(side * .037 + vP.zx * .011), g = ns(side * .41);
  float near = 1. - smoothstep(12., 90., d);
  if (m == 0) {
    a *= (.985 + .05 * n.r) * (.985 + .03 * g.r);
    float up = 1. - abs(N.y);
    // a breath of grey below the eaves and where the rain splashes
    a *= 1. - up * .03 * smoothstep(.52, .8, ns(vec2(side.x * .31, side.y * .018)).r);
    a = mix(a, a * vec3(.86, .84, .80), .4 * up * smoothstep(1.1, .0, vP.y - .5 * g.g));
    if (S.x > 0.) a *= 1. - .16 * max(line(fract(vW.x / S.x + .5) - .5, .012 / S.x, fw.x / S.x), line(fract(vW.y / S.y + .5) - .5, .012 / S.y, fw.y / S.y));
    ro = .75;
  } else if (m == 1) {
    a *= .94 + .10 * n.r;
    ro = .45;
  } else if (m == 2) {
    float q = vW.x / S.x, k = fw.x / S.x, l = 1. - smoothstep(.3, .9, k);
    a *= (.90 + .13 * n.r) * (.97 + .06 * g.g) * mix(1., .97 + .06 * h11(floor(q)), l);
    a *= 1. - .20 * pulse(q, .0, .16, k) + .06 * l * pulse(q, .16, .30, k);
    if (S.y > 0.) a *= 1. - .16 * line(fract(vW.y / S.y) - .5, .02 / S.y, fw.y / S.y);
    a = mix(a, a * vec3(.74, .76, .70), .45 * smoothstep(.55, .85, ns(vec2(vW.x * .13, vW.y * .017)).g));
    ro = .5;
  } else if (m == 3 || m == 15) {
    vec2 q = vW / S, r = fract(q), k = fw / S, id = floor(vec2(q.x, vP.y * .31)) + floor(vP.xz * .02);
    float fr = .045, pane = pulse(r.x, fr / S.x, 1. - fr / S.x, k.x) * inside(vW.y - .06, fw.y) * inside(S.y - .06 - vW.y, fw.y), far = smoothstep(.4, 1., k.x);
    if (S.y > 1.4) pane *= 1. - line(vW.y - S.y * .80, .03, fw.y) * float(m == 3);
    if (m == 15 && S.y > 3.) pane *= 1. - line(fract(vW.y / 1.62) - .5, .017, fw.y / 1.62);
    vec3 b, l;
    room(id, vec2(r.x, vW.y / S.y), S, m == 15 ? 0. : step(.20, h21(id + 31.)), vec3(.40, .385, .35), b, l);
    if (m == 15) b += vec3(.016, .021, .018);
    pane = mix(pane, .86, far);
    a = mix(m == 15 ? vec3(.44, .46, .45) : vec3(.62, .62, .60), b, pane);
    e = l * pane;
    ro = mix(.6, .10, pane);
    f0 = mix(.04, .06, pane);
    ao = .9;
  } else if (m == 4) {
    // from the floor up: a metre of spandrel, two metres of pane with its blind, a metre of top light; the tall storey on the roof has no spandrel
    float x = vW.x / S.x, kx = fw.x / S.x, y = vW.y, ky = fw.y, H = S.y, tall = step(5., H);
    vec2 id = vec2(floor(x), floor(vP.y / 3.97 + .24)) + floor(vP.xz * .013) * 3.;
    float bar = pulse(fract(x), .018, .982, kx), sp = inside(1.03 - y, ky) * (1. - tall);
    float t = max(max(line(y - mix(1.03, .92, tall), .04, ky), line(y - mix(3.02, 3.15, tall), .04, ky)), max(line(y - 5.35, .04, ky) * tall, max(line(y, .06, ky), line(y - H, .06, ky))));
    vec3 b, l;
    // blinds are drawn in runs of five panes, most of them, to about the same height
    vec2 run = vec2(floor(id.x / 5.), id.y);
    float z = h21(run + 31.), f = (y - 1.03) / (H - 1.03), drop = z < .24 ? 2. : .42 - .36 * h21(run + 7.) + .03 * h21(id), k = inside((f - drop) * (H - 1.03), ky);
    room(id, vec2(fract(x), clamp(f, 0., 1.)), S, 0., vec3(0.), b, l);
    b = mix(b + vec3(.022, .034, .033), vec3(.125, .180, .183) * (.93 + .10 * h21(id + 5.)), k);
    l *= 1. - .5 * k;
    b = mix(b, vec3(.036, .060, .060) * (.93 + .14 * h21(id + 2.)), sp);
    l *= 1. - sp;
    float pane = bar * (1. - t);
    pane = mix(pane, .88, smoothstep(.35, .9, kx));
    a = mix(vec3(.40, .45, .44), b, pane);
    e = l * pane * vec3(.8, 1., .93);
    // every pane hangs a hair out of line, so the sky breaks from one to the next
    vec2 tl = (h22(id + 5.) - .5) * .03 * (1. - smoothstep(.3, .9, kx));
    N = normalize(N + pane * (tl.x * normalize(cross(vec3(0., 1., 0.), N) + 1e-4) + vec3(0., tl.y, 0.)));
    ro = mix(.5, .07, pane);
    f0 = mix(.04, .045, pane);
  } else if (m == 5) {
    vec2 q = vW / S, r = fract(q), k = fw / S;
    float pane = pulse(r.x, .03, .97, k.x) * pulse(r.y, .02, .98, k.y), far = smoothstep(.25, .7, max(k.x, k.y));
    vec2 c = fract(q * vec2(6., 12.)), kc = k * vec2(6., 12.);
    float cell = 1. - (1. - smoothstep(.2, .6, max(kc.x, kc.y))) * (1. - pulse(c.x, .05, .95, kc.x) * pulse(c.y, .05, .95, kc.y));
    vec3 si = vec3(.026, .030, .042) * (.85 + .3 * h21(floor(q))) + vec3(.034, .036, .040) * (1. - cell);
    a = mix(vec3(.42, .43, .44), si, mix(pane, .90, far));
    ro = .16;
    f0 = .05;
  } else if (m == 6) {
    float q = vW.x / S.x, k = fw.x / S.x, top = inside(vW.y - S.y + .06, fw.y), foot = line(vW.y - .10, .025, fw.y);
    float on = max(max(top, foot), max(pulse(q, 0., .34, k) * inside(vW.y - .08, fw.y), pulse(vW.x / 1.7, 0., .045, fw.x / 1.7)));
    if (on < mix(.5, ign(), smoothstep(.08, .5, k))) discard;
    ro = .5;
  } else if (m == 7) {
    vec2 q = vW / S.x, k = fw / S.x;
    float on = max(pulse(q.x, 0., .16, k.x), pulse(q.y, 0., .16, k.y));
    on = mix(on, .22, smoothstep(.25, .8, max(k.x, k.y)));
    if (on < ign()) discard;
    ro = .5;
  } else if (m == 8) {
    e = vec3(1., .86, .66) * uNight * vD.r * 14. * mix(.2, 1., smoothstep(30., 200., d));
    ro = .3;
  } else if (m == 9) {
    vec4 h = grain(side * 2.1 + vP.y);
    a *= (.45 + 1.0 * h.r) * (.75 + .5 * h.g);
    N = normalize(N + (h.rgb - .5) * 1.1 * mix(.4, 1., near));
    ao = .75;
    ro = .7;
  } else if (m == 10) {
    a *= .92 + .12 * n.r;
    e = a * uSunCol * .16 * max(-dot(N, uSun), 0.);
    ro = .55;
  } else if (m == 11) {
    float wet = smoothstep(.54, .60, n.g * .7 + g.b * .3);
    a *= (.84 + .24 * n.r) * (.95 + .10 * g.r) * mix(1., .72, wet * S.x);
    ro = mix(.7, .18, wet * S.x);
  } else if (m == 12) {
    vec2 p = vW;
    p.x = abs(p.x) < 8.1 ? p.x : p.x - sign(p.x) * 16.6;
    vec2 k = abs(p);
    float L = max(line(k.y - 11.89, .05, w) * step(k.x, 5.53), max(line(k.x - 5.49, .05, w), line(k.x - 4.12, .04, w)) * step(k.y, 11.94));
    L = max(L, max(line(k.y - 6.4, .04, w) * step(k.x, 4.12), line(p.x, .04, w) * step(k.y, 6.4)));
    float in_ = inside(5.5 - k.x, w) * inside(11.9 - k.y, w), wet = smoothstep(.52, .60, n.g * .6 + g.b * .4);
    a = mix(a, a * vec3(.80, .98, 1.04), in_) * (.86 + .22 * n.r) * (.95 + .10 * g.r) * mix(1., .86, wet);
    a = mix(a, vec3(.58, .60, .58), L * .8);
    ro = mix(.7, .4, wet);
  } else if (m == 13) {
    vec2 q = vW / S, k = fw / S;
    float hole = pulse(q.x, .13, .87, k.x) * pulse(q.y, .13, .87, k.y);
    hole = mix(hole, .55, smoothstep(.4, 1., max(k.x, k.y)));
    a = mix(a, vec3(.022, .028, .032) * (.6 + h21(floor(q))), hole);
    e = vec3(1., .93, .78) * uNight * .10 * hole * step(.5, uLitP);
    ro = mix(.7, .12, hole);
  } else if (m == 14) {
    a *= .55 + .35 * n.r;
    e = a * uNight * vec3(1., .80, .55) * .22;
    ao = .30;
  } else if (m == 16) {
    vec2 k = abs(vW);
    float lane = vW.y / 2.5 + (S.y > 7. ? 0. : .5), on = line((fract(lane) - .5) * 2.5, .13, fw.y) * step(k.x, S.x - 2.) * step(k.y, S.y - .7);
    on = max(on, line(k.x - S.x + 2., .13, fw.x) * step(abs(fract(lane) - .5) * 2.5, .5) * step(k.y, S.y - .7));
    vec2 p = vP.xz * .5, t = vec2(uTime * .05, uTime * .037);
    float ca = 1. - abs(ns(p * .33 + t).r + ns(p * .41 - t.yx).g - 1.) * 4.;
    a = mix(a * (.86 + .22 * n.g), vec3(.012, .05, .11), on * .85) * (1. + .30 * max(ca, 0.) * near);
    N = normalize(vec3((ns(p * .5 + t).r - .5) * .10, 1., (ns(p * .5 - t).g - .5) * .10));
    e = a * uNight * .28;
    ro = .05;
    f0 = .025;
  } else {  // ---- the ground ----
    vec2 p = vec2(vP.x, -vP.z);
    vec4 h = grain(vP.xz);
    n = ns(vP.xz * .021);
    g = ns(vP.xz * .19);
    N = vec3(0., 1., 0.);
    if (m == 20 || m == 21 || m == 28) {
      vec3 c = mix(vec3(.066, .118, .024), vec3(.094, .152, .036), n.g * .6 + g.r * .4);
      if (m == 20) {
        // cut in passes 1.68 m wide along the field, each leaning the other way
        float v = dot(p - vec2(${f(-2330)}, ${f(-3870)}), vec2(${f(Math.sin(A))}, ${f(Math.cos(A))})) + (n.b - .5) * .5, k = wd(v) / 3.36;
        float cut = pulse(v / 3.36, 0., .5, k);
        c = mix(vec3(.066, .128, .024), vec3(.098, .166, .036), mix(cut, .5, smoothstep(.4, 1., k))) * (.88 + .24 * n.r) * (.95 + .10 * g.g);
        vec2 r = p - vec2(${f(px)}, ${f(py)}), l = vec2(r.x * ${f(Math.cos(pa))} + r.y * ${f(Math.sin(pa))}, -r.x * ${f(Math.sin(pa))} + r.y * ${f(Math.cos(pa))});
        c = mix(c, vec3(.62, .65, .58), .85 * marks(l, ${f(PITCH.l)}, ${f(PITCH.w)}, .5 * (wd(l.x) + wd(l.y))));
        N = normalize(N + vec3(${f(Math.sin(A))}, 0., ${f(-Math.cos(A))}) * (cut - .5) * .14);
      } else if (m == 28) {
        vec2 k = abs(vW);
        c = mix(vec3(.060, .125, .030), vec3(.082, .152, .040), pulse(vW.x / 6., 0., .5, fw.x / 6.)) * (.92 + .14 * n.r);
        float L = max(line(k.x - S.x, .05, w) * step(k.y, S.y), line(k.y - S.y, .05, w) * step(k.x, S.x));
        L = max(L, max(line(vW.x, .05, w) * step(k.y, S.y), line(length(vW) - 4., .05, w)));
        c = mix(c, vec3(.62, .65, .58), L * .85);
      } else c = mix(c, vec3(.17, .14, .075), .35 * smoothstep(.62, .82, n.b * .55 + g.g * .45));
      a = c * a * mix(1., .66 + .68 * h.r, near);
      N = normalize(N + (h.rgb - .5) * .26 * near);
      ro = .95;
    } else if (m == 22) {
      a *= (.88 + .18 * n.g) * (.96 + .08 * g.b) * mix(1., .86 + .28 * h.b, near);
      a = mix(a, vec3(.66, .65, .60), .9 * max(line(vW.x, .028, fw.x), line(abs(vW.x) - S.x, .028, fw.x)));
      ro = .85;
    } else if (m == 23) {
      // slabs in warm sand, laid in wide crossing bands of a paler grey
      vec2 q = vec2(dot(p, vec2(.81, .59)), dot(p, vec2(-.59, .81))) / 11.;
      float band = max(line(fract(q.x) - .5, .035, wd(q.x)), line(fract(q.y + .3 * floor(q.x)) - .5, .035, wd(q.y)));
      a = mix(a, vec3(.30, .27, .22), .55 * band) * (.84 + .28 * n.r) * (.93 + .14 * g.r) * mix(1., .88 + .24 * h.g, near);
      vec2 t = p / .6, k = vec2(wd(t.x), wd(t.y));
      a *= 1. - .16 * max(pulse(t.x, 0., .03, k.x), pulse(t.y, 0., .03, k.y));
      a = mix(a, a * .6, .4 * smoothstep(.6, .82, n.g * .6 + g.b * .4));
      ro = .8;
    } else if (m == 24) {
      a *= (.80 + .32 * n.r) * (.92 + .16 * g.g) * mix(1., .76 + .48 * h.r, near);
      a = mix(a, vec3(.50, .49, .45), .7 * line(abs(vW.x) - S.x + .22, .05, fw.x));
      ro = .88;
    } else if (m == 25) {
      vec2 t = vW / S, k = fw / S;
      t.x += .5 * mod(floor(t.y), 2.);
      a *= (.80 + .30 * n.r) * (.90 + .18 * g.r) * mix(1., .82 + .36 * h21(floor(t)), 1. - smoothstep(.3, .9, max(k.x, k.y)));
      a *= 1. - .25 * max(pulse(t.x, 0., .06, k.x), pulse(t.y, 0., .09, k.y));
      ro = .85;
    } else if (m == 26) {
      a *= (.75 + .4 * n.r) * (.80 + .4 * g.g) * mix(1., .75 + .5 * h.r, near);
      ro = .95;
    } else {
      a *= (.84 + .26 * n.r) * (.93 + .14 * g.r) * mix(1., .9 + .2 * h.g, near);
      ro = .85;
    }
  }
  gl_FragColor = vec4(lit(a, N, vP, ro, 0., f0, ao) + e, 1.);
}
`;
const DEPTH = `
flat varying vec4 vE;
void main() {
  if (vE.z > 5.5 && vE.z < 7.5) discard;  // railings and wire throw no shadow worth drawing
  gl_FragColor = vec4(1.);
}
`;
export const paint = () => [mat(VS, COMMON + FS, {}, { side: 2 }), mat(VS, 'precision highp float;' + DEPTH, {}, { side: 2 })];
export const flatPaint = () => mat(VS, COMMON + FS, {}, { side: 2, depthFunc: THREE.AlwaysDepth });
