// Streets and elevated decks.
import { HERO_CUT } from './ground.js';
// Lamps every 32 m, on alternate sides, warm on back streets and whiter on main roads: the light they throw on street and pavement
const LAMP_POOL = `
vec3 lampPool(vec3 p, float u, float s, float hw, float c, float fs) {
  vec3 lc = mix(vec3(1., .56, .22), vec3(1., .80, .55),
                step(.5, h11(floor(p.x / 900.) + floor(p.z / 900.) * 7.) + (c < 3.5 ? .15 : -.1)));
  float sp = c < 3.5 ? 32. : 26.;
  float q = (fract(s / sp) - .5) * sp;
  float v = u - (mod(floor(s / sp), 2.) * 2. - 1.) * hw * .7;
  float pool = exp(-(q * q + v * v) / 60.) * 1.6 + .10;
  pool = mix(pool, .62, smoothstep(3., 12., fs));
  // close by, asphalt stays asphalt; from far off each street has to glow as a line
  float far = smoothstep(.3, 3., fs);
  return lc * pool * uNight * (c < 3.5 ? mix(1.5, 5.2, far) : c < 5.5 ? mix(1.05, 2.1, far) : mix(.8, 1.3, far));
}
`;
export const ROAD_VS = `
attribute vec4 aR;
uniform vec3 uCell;
varying vec3 vP;
varying vec3 vR;
flat varying vec2 vK;
void main() {
  vP = vec3(position.x + uCell.x + uCell.z * .5, position.y, position.z + uCell.y - uCell.z * .5);
  vR = aR.xyz;
  vK = vec2(mod(aR.w, 16.), floor(aR.w / 16.));
  vec4 p = vec4(vP + vec3(0., .04, 0.), 1.);
  gl_Position = projectionMatrix * viewMatrix * p;
}
`;
export const DECK_VS = `
attribute vec4 aR;
uniform vec3 uCell;
varying vec3 vP;
varying vec3 vR;
varying vec3 vN;
flat varying vec2 vK;
void main() {
  vP = vec3(position.x + uCell.x + uCell.z * .5, position.y, position.z + uCell.y - uCell.z * .5);
  vN = normal;
  vR = aR.xyz;
  float side = mod(floor(aR.w / 32.), 2.);
  vK = vec2(mod(aR.w, 16.), floor(aR.w / 64.) + side * 100.);
  gl_Position = projectionMatrix * viewMatrix * vec4(vP, 1.);
}
`;
// The same lamps mirrored in worn asphalt: long streaks towards the eye, from the lamps beyond the spot one looks at.
const LAMP_GLINT = `
vec3 lampGlint(vec3 p, float u, float s, float hw, float c) {
  vec3 V = uCam - p;
  float d = length(V), k = smoothstep(260., 90., d) * uNight * (1. - uWet * .6);
  if (k < .01 || c > 5.5) return vec3(0.);
  // the street's own axes on the ground, from how its coordinates run across the screen
  vec2 X = dFdx(p.xz), Y = dFdy(p.xz), S = vec2(dFdx(s), dFdy(s)), U = vec2(dFdx(u), dFdy(u));
  float det = X.x * Y.y - X.y * Y.x;
  if (abs(det) < 1e-9) return vec3(0.);
  vec2 along = vec2(Y.y * S.x - X.y * S.y, X.x * S.y - Y.x * S.x) / det, across = vec2(Y.y * U.x - X.y * U.y, X.x * U.y - Y.x * U.x) / det;
  vec3 W = normalize(vec3(dot(V.xz, across), V.y, dot(V.xz, along)));
  float sp = c < 3.5 ? 32. : 26., dir = W.z > 0. ? -1. : 1., n0 = floor(s / sp), sum = 0.;
  for (int i = 0; i < 4; i++) {
    float n = n0 + dir * float(i);
    vec3 T = vec3((mod(n, 2.) * 2. - 1.) * hw * .7 - u, c < 3.5 ? 9. : 6.5, (n + .5) * sp - s);
    float r2 = dot(T, T);
    vec3 H = normalize(T / sqrt(r2) + W);
    float q = H.y * H.y * -.93 + 1., f = 1. - max(dot(H, W), 0.);
    sum += (.04 + .96 * f * f * f * f * f) * .07 / (3.14 * q * q) / r2;
  }
  vec3 lc = mix(vec3(1., .56, .22), vec3(1., .80, .55), step(.5, h11(floor(p.x / 900.) + floor(p.z / 900.) * 7.) + (c < 3.5 ? .15 : -.1)));
  return lc * k * sum * (c < 3.5 ? 300. : 130.) / (4. * W.y + .25);
}
`;
const ROADFN =
  HERO_CUT +
  LAMP_POOL +
  LAMP_GLINT +
  `
varying vec3 vP;
varying vec3 vR;
flat varying vec2 vK;
// asphalt with lane paint; returns emission from lamps and moving traffic after dark
vec3 street(float c, float fl, out vec3 em) {
  float u = vR.x, s = vR.y, w = vR.z, hw = w * .5;
  vec4 n = ns(vP.xz * .05), m = ns(vP.xz * .6);
  float fu = length(vec2(dFdx(u), dFdy(u))) + 1e-4, fs = length(vec2(dFdx(s), dFdy(s))) + 1e-4;
  bool one = mod(floor(fl * .5), 2.) > .5;
  float lane = c < 1.5 ? 3.6 : c < 4.5 ? 3.25 : 2.7;
  float ln = max(1., floor((w - .8) / lane));
  float lw = (w - .8) / ln;
  float x = (u + hw - .4) / lw;
  vec3 a = mix(vec3(.075, .074, .073), vec3(.145, .14, .13),
               c < .5    ? .75
               : c < 3.5 ? .25
                         : .55) *
           (.72 + .42 * n.r + .22 * m.g);
  a *= 1. - .13 * pulse(x * 2., .35, .65, fu / lw * 2.);
  a = mix(a, a * .5, smoothstep(.60, .72, n.b) * .5);
  // close up: grain, trenches cut and filled, tarred seams, iron covers
  float near = 1. - smoothstep(.02, .16, max(fu, fs * .5)), worn = 1.;
  if (near > .01) {
    vec4 q = ns(vP.xz * .83);
    a *= mix(1., .72 + .56 * q.a + .2 * (q.g - .5), near);
    float ix = floor(clamp(x, 0., ln - .01)), sy = s / 11. + h11(ix + w) * 5., r = h21(vec2(ix + w * 3., floor(sy)));
    vec2 f = vec2(fract(x) * lw, fract(sy) * 11.), z = vec2(lw * (.45 + .5 * h11(r * 91.)), 1. + 8. * h11(r * 57.)), o = vec2((lw - z.x) * h11(r * 33.), 1.);
    vec2 e = min(f - o, o + z - f) / vec2(fu, fs);
    float in_ = clamp(min(e.x, e.y) + .5, 0., 1.) * step(.60, r) * step(0., x) * step(x, ln);
    a = mix(a, a * (r > .84 ? 1.45 : .58), in_ * near * .9);
    a *= 1. - .65 * near * in_ * smoothstep(.07, .02, min(min(f.x - o.x, o.x + z.x - f.x), min(f.y - o.y, o.y + z.y - f.y)));
    float sm = abs(fract(x + .5) - .5) * lw - .17, h = h21(vec2(ix, floor(s / 19.) + w));
    a *= 1. - .6 * near * smoothstep(.02 + fu, .01, abs(sm)) * smoothstep(.45, .6, m.g);
    vec2 c0 = vec2((fract(x) - .5) * lw - (h - .5) * 1.2, (fract(s / 19.) - .5) * 19.);
    float rd = length(c0), px = max(fu, fs);
    a = mix(a, vec3(.055, .053, .05) * (.8 + .5 * pulse(rd / .1, 0., .4, px / .1)), near * step(h, .55) * smoothstep(.38 + px, .38, rd));
    worn = mix(1., smoothstep(.80, .55, m.g * .5 + q.g * .5), near * .8);
    // dust along the kerb, and the kerb stones themselves, painted on main roads
    a *= 1. - .35 * near * smoothstep(hw - 1.1, hw - .2, abs(u)) * m.r;
    float k = smoothstep(hw - .20 - fu, hw - .20, abs(u));
    vec3 kc = vec3(.40, .39, .36);
    if (c < 3.5 && c > 1.5) kc = mix(h11(floor(s / 130.) + w) < .55 ? vec3(.46, .03, .025) : vec3(.60, .38, .02), vec3(.60, .59, .56), pulse(s / 2., 0., .5, fs / 2.));
    a = mix(a, kc * (.7 + .5 * q.r), k * near * step(1.5, c) * step(c, 5.5));
  }
  float edge = smoothstep(.10 + fu, .06, abs(abs(u) - (hw - .35))) * min(1., .16 / fu);
  float dash = pulse(s / 9., 0., .36, fs / 9.);
  float inner = x > .5 && x < ln - .5 ? 1. : 0.;
  float li = smoothstep(.09 + fu, .05, abs(fract(x + .5) - .5) * lw) * min(1., .14 / fu) * inner;
  if (c < 4.5) {
    a = mix(a, vec3(.62), edge * .8 * worn * step(c, 3.5));
    bool mid = !one && abs(x - ln * .5) < .4 && ln > 1.5;
    a = mix(a, mid ? vec3(.62, .44, .06) : vec3(.62), li * worn * (mid ? 1. : dash) * .85);
  }
  float curb = smoothstep(hw - .02, hw + .0, abs(u));
  em = a * lampPool(vP, u, s, hw, c, fs) + lampGlint(vP, u, s, hw, c) * (.6 + .8 * m.r) * (1. - curb);
  if (c < 4.5) {
    float dr = length(uCam - vP);
    float g = dFdx(dr) * dFdx(s) + dFdy(dr) * dFdy(s);
    float li2 = floor(x);
    float dir = one ? 1. : (li2 < ln * .5 ? -1. : 1.);
    float sp2 = (c < .5 ? 22. : c < 2.5 ? 12. : 8.) * (.8 + .4 * h11(li2 + c));
    float per = c < 1.5 ? 26. : 20.;
    float t = s / per - dir * uTime * sp2 / per + h11(li2 * 7.) * 9.;
    float id = floor(t), f = (fract(t) - .5) * per;
    float on = step(h21(vec2(id, li2 + floor(w))), .62);
    float ty = (fract(x) - .5) * lw;
    float away = g * dir;
    float hd = smoothstep(.6, -.6, away / (abs(g) + 1e-5));
    vec3 cl = mix(vec3(1., .07, .03) * .8, vec3(1., .93, .80) * 1.5, hd);
    float sz = max(.9, fs * .75), sy = max(.55, fu * .6);
    float bl = exp(-(f * f / (sz * sz) + ty * ty / (sy * sy))) * min(1., 2.4 / (fs + 1.2));
    em += cl * bl * on * uNight * 7. * smoothstep(6500., 9500., dr);  // nearer than this, traffic.js draws every lamp
  }
  return a;
}
`;
export const ROAD_FS =
  ROADFN +
  `
uniform vec4 uPh;
void main() {
  if (heroGround(vP.xz)) discard;
  float d = length(uCam - vP);
  vec3 em;
  vec3 a = street(vK.x, vK.y, em);
  float hw = vR.z * .5;
  float al = 1. - smoothstep(hw - .25, hw, abs(vR.x));
  if (uPh.w > .5)
    al *= 1. - smoothstep(130., 420., d);
  else
    al *= mix(.94, .55, smoothstep(1500., 6000., d));
  vec3 c = vK.x > 7.5 ? lit(vec3(.13, .115, .10) + .25 * pulse(vR.y / .7, 0., .35, fwidth(vR.y) / .7) *
                                                       step(abs(vR.x), 1.3) * (1. - smoothstep(60., 160., d)),
                            vec3(0., 1., 0.), vP, .9, 0., .03, .9)
                      : lit(a, vec3(0., 1., 0.), vP, .82, 0., .04, .9);
  gl_FragColor = vec4(c * al + (vK.x > 7.5 ? vec3(0.) : em), al);
}
`;
export const DECK_FS =
  ROADFN +
  `
varying vec3 vN;
void main() {
  vec3 em = vec3(0.), a, N = normalize(vN);
  bool side = vK.y > 99.;
  float fl = mod(vK.y, 100.);
  vec4 n = ns(vec2(vP.x + vP.z, vP.y * 3.) * .04), m = ns(vP.xz * .2);
  float ao = 1.;
  if (!side && vK.x < 7.5)
    a = street(vK.x, fl, em);
  else if (!side) {
    a = vec3(.34, .33, .31) * (.8 + .3 * m.r);
    float r = smoothstep(.10, .05, abs(abs(vR.x) - .72));
    a = mix(a, vec3(.42, .36, .32), r);
    a = mix(a, vec3(.22), step(abs(vR.x), 1.25) * .45);
  } else {
    a = vec3(.50, .49, .46) * (.68 + .42 * n.r);
    a *= 1. - .35 * smoothstep(.5, .8, ns(vec2(vR.y * .09, vP.y * .05)).g);
    a *= 1. - .12 * pulse(vR.y / 12., 0., .03, fwidth(vR.y) / 12.);
    ao = N.y < -.3 ? .45 : .85;
    em = a * vec3(1., .62, .3) * uNight * .22;
  }
  if (dot(N, uCam - vP) < 0.) N = -N;
  gl_FragColor = vec4(lit(a, N, vP, .88, 0., .04, ao) + em, 1.);
}
`;

// Pavements of the ordinary city: the same ribbons, wider, laid before the asphalt (js/mod/citystreets.js). vR.z = width with both pavements.
export const WALK_FS =
  HERO_CUT +
  LAMP_POOL +
  `
varying vec3 vP;
varying vec3 vR;
flat varying vec2 vK;
void main() {
  if (heroGround(vP.xz)) discard;
  float d = length(uCam - vP), hw = vR.z * .5, u = vR.x, s = vR.y;
  float fu = length(vec2(dFdx(u), dFdy(u))) + 1e-4, fs = length(vec2(dFdx(s), dFdy(s))) + 1e-4;
  float al = clamp((hw - abs(u)) / fu + .5, 0., 1.) * (1. - smoothstep(260., 620., d));
  if (al < .01) discard;
  vec4 n = ns(vP.xz * .043), m = ns(vP.xz * .17), q = ns(vP.xz * .83);
  float h = h11(floor(s / 170.) + vR.z * 3.), sz = h < .4 ? .4 : .3;
  vec2 t = vec2(u, s) / sz;
  t.y += .5 * mod(floor(t.x), 2.) * step(.4, h);
  float ln = max(pulse(t.x, 0., .035, fu / sz), pulse(t.y, 0., .035, fs / sz)), id = mix(h21(floor(t)), .5, smoothstep(.25, .7, max(fu, fs) / sz));
  float bar = pulse(t.y / 14., 0., h < .3 ? .14 : .25, fs / sz / 14.);
  vec3 a = h < .3 ? mix(vec3(.235, .125, .095), vec3(.32, .295, .25), bar) : h < .75 ? vec3(.30, .29, .268) : mix(vec3(.36, .345, .315), vec3(.22, .215, .205), bar);
  a *= (.68 + .42 * id) * (1. - .45 * ln) * (.75 + .5 * n.r) * (1. - .42 * smoothstep(.42, .86, m.g * .6 + q.g * .4));
  a *= .84 + .32 * mix(q.a, .5, smoothstep(.01, .05, fu));
  a = mix(a, vec3(.40, .39, .36), smoothstep(.12 + fu, .12, hw - abs(u)));  // edging
  vec3 c = lit(a, vec3(0., 1., 0.), vP, .85, 0., .04, .9);
  c += a * lampPool(vP, u, s, hw - 1.6, vK.x, fs) * .7;
  gl_FragColor = vec4(c * al, al);
}
`;
