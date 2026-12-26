// What the temple is made of: lime wash, glazed tiles with borders, gilding on coloured glass, porcelain mosaic, granite, lacquer.
// All of it is drawn from distances to the edges of each face (see mesh.js), so it stays sharp at 5 m and calm at 5 km.
import { mat } from '../../engine.js';
import { COMMON, WIN } from '../../glsl.js';
export const uShow = { value: new Float32Array(26) }; // how far each part has changed from its distant model (0) to its fine one (1)
const VS = `
attribute vec4 aN, aC, aX, aE;
attribute vec2 aW;
varying vec3 vP, vN, vC;
varying vec4 vE, vX;
varying vec2 vW;
flat varying int vM;
flat varying float vS;
varying float vF;
#ifdef INST
attribute vec4 iA, iB, iC;  // place and turn; size and seed; colour that replaces pure white
uniform vec3 uReach;        // metres over which the fine model gives way, and where the simple one ends
#endif
uniform vec3 uEye;
uniform float uShow[26];
void main() {
  vec3 c = aC.rgb / 255.;
  vec4 x = aX / 255.;
  vM = int(aC.a + .5);
  vS = 0.;
#ifdef INST
  float q = cos(iA.w), r = sin(iA.w);
  vec3 p = position * iB.xyz, n = aN.xyz / iB.xyz;
  vP = vec3(p.x * q + p.z * r, p.y, -p.x * r + p.z * q) + iA.xyz;
  vN = vec3(n.x * q + n.z * r, n.y, -n.x * r + n.z * q);
  if (min(c.r, min(c.g, c.b)) > .999) { c = iC.rgb; if (iC.a > .5) vM = int(iC.a + .5); }
  vS = iB.w;
  vF = 1. - smoothstep(uReach.x, uReach.y, distance(iA.xyz, uEye));
  #ifdef FAR
  vF = (1. - vF) * (1. - smoothstep(uReach.z * .9, uReach.z, distance(iA.xyz, uEye)));
  #endif
  vF *= uShow[24];
#else
  vP = position;
  vN = aN.xyz;
  vF = uShow[int(aX.w + .5)];
  #ifdef FAR
  vF = 1. - vF;
  #endif
#endif
#ifdef FAR
  // spires and finials are thinner than a pixel from across the city: keep them just wide enough to be seen
  if (vM == 3 || vM == 5) vP += normalize(vN) * vec3(1., .3, 1.) * clamp((distance(vP, uEye) - 500.) * .0003, 0., .9);
#endif
  vC = c * c * (c * .3 + .7);
  vX = x;
  vW = aW;
  vE = aE / 500.;
  gl_Position = vF <= 0. ? vec4(2., 2., 2., 1.) : projectionMatrix * viewMatrix * vec4(vP, 1.);
}
`;
const FULL =
  COMMON +
  `
varying vec3 vP, vN, vC;
varying vec4 vE, vX;
varying vec2 vW;
flat varying int vM;
flat varying float vS;
varying float vF;
const vec3 GOLD = vec3(1., .58, .15), WARM = vec3(1., .66, .32);
// where the light comes from in the hall of the reclining figure: the open doors before it, a little from its feet
const vec3 HALL = vec3(.74, .12, .66);
float cov(float x, float w) { return clamp(x / max(w, 1e-4) + .5, 0., 1.); }
// a line of width w along two opposite edges of a face, x from the nearer one; settles to its average when the face gets small on screen
float rim(float x, float w, float size) {
  float f = fwidth(x) + 1e-4;
  return mix(cov(w - x, f), min(2. * w / size, 1.), smoothstep(.12, .4, f / size));
}
vec3 srgb(float r, float g, float b) { vec3 c = vec3(r, g, b); return c * c * (c * .3 + .7); }
// colours that go with a roof: x the border, y the line inside it
void bord(int k, out vec3 a, out vec3 b) {
  if (k == 0) { a = srgb(.09, .30, .17); b = srgb(.90, .66, .20); }        // green, yellow line
  else if (k == 1) { a = srgb(.86, .42, .13); b = srgb(.93, .74, .32); }   // orange, yellow line
  else if (k == 2) { a = srgb(.62, .17, .08); b = srgb(.90, .62, .22); }   // red
  else if (k == 3) { a = srgb(.86, .80, .68); b = srgb(.72, .36, .14); }   // cream mortar
  else { a = srgb(.90, .56, .16); b = srgb(.10, .30, .18); }               // yellow, green line
}
// one scroll of gilded leafwork: height of the carving at q (metres)
float scroll(vec2 q) {
  float h = 0.;
  for (int k = 0; k < 2; k++) {
    float s = k == 0 ? .62 : .27;
    vec2 g = q / s, i = floor(g), f = g - i - .5;
    float turn = mod(i.x + i.y, 2.) < .5 ? 1. : -1., r = length(f), a = atan(f.y, f.x) * turn;
    float arm = sin(a * 2. + log(r + .02) * 5.5 + (k == 0 ? 0. : 1.7)), leaf = sin(a * 9. - r * 14.) * .22;
    h = max(h, smoothstep(-.1, .75, arm + leaf) * smoothstep(.58, .40, r) * (k == 0 ? 1. : .72));
  }
  return h;
}
void main() {
  if (vF < .999 && ign() >= vF) discard;
  vec3 N = normalize(vN), V = uCam - vP;
  float d = length(V);
  V /= d;
  if (dot(N, V) < 0.) N = -N;
  int m = vM;
  vec3 a = vC, e = vec3(0.);
  float ro = .8, me = 0., f0 = .04, ao = 1., glow = vX.z, p = vX.x, q = vX.y;
  // stains in patches of some metres, looked up in the plan for what lies flat and along the wall for what stands
  bool flat_ = m == 2 || abs(N.y) > .5;
  vec4 n = ns((flat_ ? vP.xz : vec2(vP.x + vP.z, vP.y)) * .05), g = ns((flat_ ? vP.xz : vec2(vP.x - vP.z, vP.y)) * .45);
  vec2 fw = vec2(length(vec2(dFdx(vW.x), dFdy(vW.x))), length(vec2(dFdx(vW.y), dFdy(vW.y)))) + 1e-4;
  vec4 E = max(vE, 0.);
  float ed = min(min(E.x, E.y), min(E.z, E.w)), fe = fwidth(ed) + 1e-4, px = max(fw.x, fw.y);
  vec3 T = normalize(abs(N.y) > .98 ? vec3(1., 0., 0.) : vec3(N.z, 0., -N.x)), B = cross(N, T);
  float sheen = 0.;
  // lamps come on when the evening sun is a hand above the river
  float dusk = max(smoothstep(0., .5, uNight), smoothstep(.12, .0, uSun.y) * step(.5, uLitP));
  if (m == 0 || m == 1) {
    float st = smoothstep(.50, .78, ns(vec2((vP.x + vP.z) * .55, vP.y * .035)).r) * (1. - abs(N.y));
    float dirty = m == 0 ? 1. : .35;
    a *= (.90 + .14 * n.r) * (1. - dirty * .13 * st) * (1. - dirty * .12 * smoothstep(.55, .8, g.g));
    a = mix(a, a * vec3(.62, .60, .50), dirty * .5 * smoothstep(.9, 0., vP.y + (g.r - .5) * 1.5) * (1. - abs(N.y)));
    a = mix(a, a * vec3(.60, .60, .55), dirty * .7 * smoothstep(.6, .95, N.y) * smoothstep(.35, .7, n.g));
    a *= 1. - .25 * cov(.035 - ed, fe) * step(fe, .12);
  } else if (m == 2) {
    vec3 c1, c2;
    bord(int(q * 255. + .5), c1, c2);
    float w = p * 1.2, near = 1. - smoothstep(.04, .22, px);
    float b1 = cov(w - ed, fe), b2 = cov(w * 1.32 - ed, fe) - b1, b3 = cov(w * .20 - ed, fe);
    a = mix(a, c2, b2);
    a = mix(a, c1, b1);
    a = mix(a, c2 * 1.05, b3 * .8);
    vec2 t = vW / vec2(.17, .21);
    t.x += .5 * mod(floor(t.y), 2.);
    vec2 id = floor(t), f = fract(t);
    float r = h21(id + floor(vP.xz * .01));
    a *= 1. + (r - .5) * .42 * near;
    float lip = pulse(vW.y / .21, 0., .16, fw.y / .21), gap = pulse(t.x, 0., .10, fw.x / .17);
    a *= (1. - .42 * lip) * (1. - .30 * gap);
    N = normalize(N + (T * (f.x - .5) * .55 + B * (.30 - f.y * .35) + (vec3(r, h11(r * 91.), h11(r * 37.)) - .5) * .16) * near);
    // rain draws the dirt straight down the slope
    float run = ns(vec2(vW.x * .31 + N.x * 7. + N.z * 3., vW.y * .035)).g;
    a *= (.74 + .46 * n.r) * (1. - .30 * smoothstep(.45, .78, run));
    a = mix(a, srgb(.30, .29, .24), .30 * smoothstep(.55, .85, g.b * .6 + n.g * .5));
    ro = .44; f0 = .045;
  } else if (m == 3 || m == 14) {
    me = .92; ro = m == 3 ? .28 : .36;
    a = GOLD * (m == 3 ? 1. : .86) * (.78 + .32 * g.r);
    N = normalize(N + (vec3(g.r, g.g, g.b) - .5) * (m == 3 ? .13 : .2) * (1. - smoothstep(60., 260., d)));
    if (m == 3 && q < .5) {  // pressed all over with small rosettes, as gilded lacquer is
      vec2 k = vW / .115, f = fract(k) - .5;
      float r = length(f), near = 1. - smoothstep(.012, .05, px), pet = .34 + .10 * cos(atan(f.y, f.x) * 6.), h = smoothstep(pet + .06, pet - .10, r);
      N = normalize(N + (T * f.x + B * f.y) * 1.5 * h * near);
      a *= mix(1., (.62 + .52 * h) * (1. - .35 * smoothstep(.10, .05, r)), near * .8);
    }
    if (m == 14) {  // indoors: soft light from the doors on all sides instead of the sky
      ao = 1. - q;
      me = .5;
      ao *= .6;
      a *= vec3(1., .94, .8);
      vec3 day = uGndCol * .9 + uSkyCol * .22;
      sheen = pow(max(dot(reflect(-V, N), HALL), 0.), 5.);
      e = a * day * (mix(.08, .50, pow(.5 + .5 * dot(N, HALL), 2.)) + .55 * sheen) * (1. - .8 * dusk);
      if (p > .5) {  // tight curls
        vec2 k = vW * 4.6;
        k.x += .5 * mod(floor(k.y), 2.);
        vec2 f = fract(k) - .5;
        float r = length(f), near = 1. - smoothstep(.12, .5, fw.y * 4.6), h = smoothstep(.56, .30, r);
        N = normalize(N + (T * f.x + B * f.y) * 1.9 * near);
        a *= mix(.72, .28 + .85 * h, near);
        e *= mix(.72, .28 + .85 * h, near);
      }
    }
    else if (q > .5) {  // lotus petals, a row before a row
      vec2 L = vec2(E.x + E.y, E.z + E.w), u = vec2(E.x / L.x * max(floor(L.x / .17 + .5), 2.), E.z / L.y);
      float aa = fwidth(u.x) + 1e-4, f = abs(fract(u.x) - .5) * 2., edge = 1. - .5 * f * f * f - u.y * .98, b = abs(fract(u.x + .5) - .5) * 2.;
      float near = 1. - smoothstep(.15, .5, aa), line = cov(.06 - abs(edge), fwidth(edge)), back = step(edge, 0.);
      N = normalize(N + (T * (fract(u.x) - .5) * 1.3 - B * .35 * u.y) * near * (1. - back));
      a *= mix(1., (1. - .75 * line) * mix(1., .55 - .3 * smoothstep(.8, 1., b), back) * (1. - .5 * smoothstep(.86, 1., f) * (1. - back)), near);
    }
  } else if (m == 4) {
    float big = 1. + .9 * p;
    vec2 k = vec2(abs(vW.x), vW.y) / big, c = vec2(vW.x, vW.y - q * 12.);
    float s = .035, near = 1. - smoothstep(.05, .22, px / big), h = scroll(k), fr = cov(.16 - ed, fe) * step(fe, .5);
    if (q > 0.) {  // the medallion: rays in a double ring
      float R = q * 6.4, r = length(vec2(c.x * (1. + .55 * max(c.y / R, 0.)), c.y * .82)) / R, aa = px / R * 1.5;
      float ray = .5 + .5 * cos(atan(c.x, c.y) * 16.), in_ = cov(1. - r, aa);
      float m = max(max(cov(.09 - abs(r - .93), aa), cov(.035 - abs(r - .74), aa)), cov(.60 - r, aa) * smoothstep(.15, .7, ray + .9 * cov(.22 - r, aa)));
      h = mix(h, m, in_);
      near = max(near, in_ * (1. - smoothstep(.05, .3, aa)));
    }
    vec2 dh = vec2(scroll(k + vec2(s, 0.)) - h, scroll(k + vec2(0., s)) - h) / s;
    float on = mix(.58, smoothstep(.12, .30, h), near);
    on = max(on, fr);
    vec3 gl = a * (.6 + .9 * h21(floor(vW / .07)) * near + .3);
    N = normalize(N - (T * dh.x * sign(vW.x) + B * dh.y) * .16 * near * (1. - fr));
    a = mix(gl, GOLD * (.72 + .5 * h * near + .15 * g.r), on);
    me = .9 * on; ro = mix(.12, .30, on); f0 = .08;
    ao = mix(1., .62 + .38 * smoothstep(0., .35, h), near);
  } else if (m == 5) {
    vec2 L = vec2(E.x + E.y, E.z + E.w);
    float pick = vS > 0. ? (vS < .3 ? .45 : vS < .5 ? .3 : vS < .8 ? .65 : .9) : q;  // copies choose their second colour themselves
    vec3 c2 = pick < .15 ? srgb(.93, .90, .82) : pick < .35 ? srgb(.92, .70, .22) : pick < .55 ? srgb(.16, .42, .26) : pick < .75 ? srgb(.20, .30, .56) : srgb(.74, .30, .16);
    float chip = h21(floor(vec2(vW.x, vW.y) / .075)), near = 1. - smoothstep(.018, .07, px);
    vec3 base = a * (.80 + .34 * n.r) * mix(1., .72 + .56 * chip, near);
    base = mix(base, c2, .32 * step(.945, h11(chip * 77.)) * near);
    a = base * (1. - .25 * near * max(pulse(vW.x / .075, 0., .10, fw.x / .075), pulse(vW.y / .075, 0., .10, fw.y / .075)));
    float s = clamp(L.y * 1.04, .12, max(p, .12)), wide = min(L.y, 6.); // low mouldings get smaller flowers
    // rows of flowers, whole numbers of them up and across
    vec2 cnt = max(floor(L / s + .3), 1.), u = vec2(E.x / L.x, E.z / L.y) * cnt, i = floor(u), f = (fract(u) - .5) * L / cnt / s;
    float r = length(f), an = atan(f.y, f.x), aa = px / s, z = h21(i + floor(cnt.y) * 7.3);
    // a strong glaze keeps the upper hand: smaller flowers, set wider apart
    float deep = 1. - smoothstep(.10, .45, min(a.r, min(a.g, a.b)));
    float pet = mix(.37, .31, deep) * (.70 + .30 * cos(an * 8.)), fl = cov(pet - r, aa) * step(.24, wide) * step(.5, L.x / s);
    float dia = cov(.13 - abs(abs(f.x) + abs(f.y) - .62), aa) * step(.24, wide);
    // leaves that spring from between the flowers
    vec2 lf = abs(abs(f) - vec2(.36));
    float leaves = cov(.13 - abs(lf.x - lf.y) - .55 * abs(lf.x + lf.y - .12), aa) * step(.24, wide) * step(.5, L.x / s);
    vec3 cream = srgb(.95, .92, .86), fc = z < mix(.34, .62, deep) ? cream : z < mix(.50, .9, deep) ? srgb(.94, .70, .22) : z < .84 ? srgb(.86, .36, .32) : c2;
    if (deep < .5 && z < .34) fc = srgb(.24, .50, .34);
    float far = smoothstep(.22, .6, aa);
    a = mix(a, mix(c2 * .92, a, .35), dia * (1. - far) * mix(.8, .36, deep));
    a = mix(a, mix(srgb(.24, .46, .26), c2, .25), leaves * (1. - far) * .85);
    a = mix(a, fc, mix(fl, 0., far));
    a = mix(a, srgb(.88, .60, .14), cov(.13 - r, aa) * step(.24, wide) * (1. - far) * step(.5, L.x / s));
    a = mix(a, mix(a, deep > .5 ? cream : srgb(.62, .62, .40), mix(.16, .07, deep)), far);
    // the thin courses of the small chedis are one plain colour
    if (vS > 0.) a = mix(a, c2 * (.8 + .4 * chip), .5 * step(L.y, .17));
    // mouldings are edged in a second colour
    float tw = min(mix(.075, .038, deep), L.y * mix(.22, .13, deep)), top = deep > .5 ? E.w : min(E.z, E.w), sd = min(E.x, E.y);
    a = mix(a, c2, rim(top, tw, L.y * mix(1., 2., deep)) * step(.08, L.y) * (vS > 0. ? .6 : 1.));
    a = mix(a, c2 * .9, rim(sd, mix(.05, .022, deep), L.x) * step(.4, L.x) * (vS > 0. ? .3 : 1.));
    N = normalize(N + (vec3(chip, h11(chip * 31.), h11(chip * 63.)) - .5) * .22 * near + (T * f.x + B * f.y) * .8 * fl * (1. - far));
    a *= 1. - .22 * smoothstep(.55, .8, ns(vec2((vP.x + vP.z) * .5, vP.y * .06)).g);
    ro = .26; f0 = .06;
  } else if (m == 6) {
    vec2 k = vW / vec2(.9, .42);
    k.x += .5 * mod(floor(k.y), 2.);
    float j = max(pulse(k.x, 0., .035, fw.x / .9), pulse(k.y, 0., .06, fw.y / .42)) * (1. - smoothstep(.1, .3, px)) * step(p, .5);
    a *= (.74 + .40 * n.r) * mix(.9 + .2 * h21(floor(k)), .72 + .56 * ns(vW * .9).g, step(.5, p)) * (1. - .4 * j) * (1. - .22 * smoothstep(.5, .8, g.g));
    ro = .7;
  } else if (m == 7) {
    float w = E.x + E.y, mid = abs(E.x - E.y) * .5, near = 1. - smoothstep(.03, .10, px);
    vec2 k = vec2(mid, E.z);
    float h = smoothstep(.10, .32, scroll(k * 1.7 + 3.)), fr = max(cov(.09 - ed, fe), cov(.03 - mid, fwidth(mid) + 1e-4));
    float on = max(mix(.34, h, near), fr);
    a = mix(a, GOLD * .8, on);
    me = .85 * on; ro = mix(.16, .34, on); f0 = .07;
  } else if (m == 8) {
    a *= .5 + .5 * n.r;
    // a row of columns before it, for the distance
    if (q > 0.) {
      float b = q * 8., t = pulse(vW.x / b, .42, .58, fw.x / b);
      a = mix(a, vec3(.80, .77, .69), t);
      glow *= 1. - t;
    }
    e = WARM * dusk * glow * .34 * (.4 + .9 * g.g) * smoothstep(0., 1.2, vE.w);
    glow = 0.;
    ro = .9;
  } else if (m == 9 || m == 21) {
    a *= (.80 + .32 * n.r) * (1. - .22 * smoothstep(.5, .8, g.g));
    ro = m == 9 ? .5 : .8;
    if (m == 9 && p > .5) {  // ceiling: gilded beams and stars on red lacquer
      vec2 k = vW / 1.15, f = fract(k) - .5;
      float r = length(f), aa = px / 1.15, an = atan(f.y, f.x), near = 1. - smoothstep(.10, .35, aa);
      float star = max(cov(.20 * (.62 + .38 * cos(an * 8.)) - r, aa), cov(.03 - abs(r - .27), aa)), beam = max(pulse(k.x, 0., .10, fw.x / 1.15), pulse(k.y, 0., .10, fw.y / 1.15));
      float on = mix(.22, max(star, beam * .9), near);
      a = mix(a, GOLD * .8, on);
      me = .8 * on; ro = mix(.5, .34, on);
    }
  } else if (m == 10) {
    e = a * dusk * 2.6;
    glow = 0.;
    ro = .3;
  } else if (m == 11) {
    // slabs laid in panels of 7.2 m between strips of dark granite, turned from one panel to the next, no two of a colour
    float near = 1. - smoothstep(.06, .30, px), mid = 1. - smoothstep(.5, 2., px);
    vec2 h = vW / 7.2, k = vW, fk = fw;
    if (mod(floor(h.x) + floor(h.y), 2.) > .5) { k = k.yx; fk = fk.yx; }
    k /= vec2(.9, .6); fk /= vec2(.9, .6);
    k.x += h11(floor(k.y) + 7.) * .8;
    float strip = max(pulse(h.x, 0., .062, fw.x / 7.2), pulse(h.y, 0., .062, fw.y / 7.2)) * mid;
    float r = h21(floor(k)), r2 = h11(r * 71.), j = max(pulse(k.x, 0., .022, fk.x), pulse(k.y, 0., .035, fk.y)) * near;
    vec4 b = ns(vP.xz * .013), c = ns(vP.xz * .11), f = ns(vP.xz * 1.3);
    vec3 tone = r2 < .3 ? vec3(1.07, 1.01, .92) : r2 < .5 ? vec3(1.02, .95, .91) : r2 < .92 ? vec3(.97, 1., 1.02) : vec3(.74, .75, .78);
    a *= (.76 + .36 * b.r) * (.88 + .24 * c.g) * mix(vec3(1.), tone * (.86 + .28 * r) * (.93 + .14 * f.r), near);
    a = mix(a, a * vec3(.58, .57, .57), strip * .85);
    float damp = smoothstep(.55, .75, b.g * .6 + c.r * .45);
    a = mix(a, a * vec3(.66, .70, .58), .45 * damp);
    // joints: dust in the sun, moss where it stays damp
    a = mix(a, mix(a * .58, srgb(.24, .30, .13), damp * .8), j);
    N = normalize(N + vec3(r - .5, 0., r2 - .5) * .035 * near);
    ro = mix(.78, .62, near * step(.6, r)); 
  } else if (m == 12) {
    vec4 b = ns(vP.xz * .07), c = ns(vP.xz * .9);
    a *= (.6 + .8 * b.r) * (.7 + .6 * c.g);
    N = normalize(N + (c.rgb - .5) * .7);
    ro = .95;
  } else if (m == 13) {
    vec4 w = ns(vP.xz * .15 + uTime * vec2(.008, .006)), x = ns(vP.xz * .47 - uTime * .011);
    N = normalize(N + vec3(w.r - .5 + (x.r - .5) * .4, 0., w.g - .5 + (x.g - .5) * .4) * .05);
    a *= .7 + .6 * ns(vP.xz * .06).g;
    // trees and halls stand round it: it mirrors more of them than of the sky
    ro = .08; f0 = .02; ao = .42;
  } else if (m == 15) {
    // small leaves, looked up along all three axes so that no side is smeared
    vec3 k = pow(abs(N), vec3(4.));
    k /= k.x + k.y + k.z;
    float near = 1. - smoothstep(.02, .10, d * .0012);
    vec4 l = ns(vP.zy * 1.9) * k.x + ns(vP.xz * 1.9) * k.y + ns(vP.xy * 1.9) * k.z;
    vec4 f = ns(vP.zy * 7.3) * k.x + ns(vP.xz * 7.3) * k.y + ns(vP.xy * 7.3) * k.z;
    float leaf = mix(.5, f.r, near);
    a *= (.30 + 1.1 * l.r * (.35 + 1.5 * leaf)) * (.75 + .5 * n.b);
    a = mix(a, a * vec3(1.5, 1.35, .8), smoothstep(.55, .75, leaf) * near * .6);
    // the outline frays into leaves
    if (abs(dot(N, V)) < (.10 + (f.g + l.g - .85) * 1.1) * near) discard;
    N = normalize(N + (l.rgb - .5) * 1.1 + (f.rgb - .5) * 1.5 * near);
    ro = .9; f0 = .02;
    ao = .45 + .9 * leaf * (.6 + .4 * vN.y);
  } else if (m == 16) {
    vec3 k = pow(abs(N), vec3(4.));
    k /= k.x + k.y + k.z;
    float near = 1. - smoothstep(25., 90., d);
    vec4 l = ns(vP.zy * .31) * k.x + ns(vP.xz * .31) * k.y + ns(vP.xy * .31) * k.z;
    vec4 c = ns(vP.zy * vec2(1.3, .8)) * k.x + ns(vP.xz * 1.1) * k.y + ns(vP.xy * vec2(1.3, .8)) * k.z;
    vec4 f = ns(vP.zy * 5.1) * k.x + ns(vP.xz * 5.1) * k.y + ns(vP.xy * 5.1) * k.z;
    float crack = smoothstep(.045, .0, abs(c.a - .5)) + .7 * smoothstep(.04, .0, abs(l.b - .5));
    a *= (.45 + 1.0 * l.r) * (.7 + .6 * c.g) * mix(1., .55 + .9 * f.r, near) * (1. - .55 * min(crack, 1.));
    a = mix(a, srgb(.30, .36, .20) * (.4 + .6 * c.r + .5 * f.g), smoothstep(.35, .85, N.y) * smoothstep(.42, .62, l.g * .7 + f.b * .3) * .75);
    N = normalize(N + (vec3(c.r, l.g, c.b) - .5) * 1.3 * (1. - smoothstep(60., 220., d)) + (f.rgb - .5) * 1.1 * near);
    ro = .9;
  } else if (m == 17) {
    float s = .9, near = 1. - smoothstep(.02, .10, px), k = floor(vW.x / s), u = vW.x - (k + .5) * s, pan = min(s * .5 - abs(u), min(E.z, E.w));
    vec2 c = vec2(u, vW.y) * 1.25 + k * 3.7;
    float h = scroll(c), in_ = smoothstep(.02, .10, pan) * near;
    N = normalize(N - (T * (scroll(c + vec2(.04, 0.)) - h) + B * (scroll(c + vec2(0., .04)) - h)) * 2.2 * in_);
    a *= (.80 + .28 * n.r) * mix(1., .80 + .24 * h, in_) * (1. - .4 * near * cov(.02 - abs(pan - .05), px));
    ro = .55;
  } else if (m == 18) {
    a *= (.88 + .14 * n.r) * (1. - .12 * pulse(vW.x / 3., 0., .02, fw.x / 3.));
    e = a * dusk * .05;
  } else if (m == 19) {
    vec2 c = vW / vec2(2.2, 3.4), i = floor(c), w = fw / vec2(2.2, 3.4), l = (fract(c) - vec2(.24, .26)) / vec2(.52, .54);
    float win = pulse(c.x, .24, .76, w.x) * pulse(c.y, .26, .80, w.y) * step(-8e3, vW.x) * step(abs(N.y), .5);
    a *= (.82 + .28 * n.r) * (1. - .22 * pulse(c.y, 0., .05, w.y));
    float id = h21(i + floor(vP.xz * .05)), on = step(id, uLitP * .55), near = 1. - smoothstep(.02, .09, px), shut = step(h11(id * 57.), .55);
    vec3 paint = id < .4 ? srgb(.24, .38, .30) : id < .7 ? srgb(.44, .30, .20) : srgb(.42, .48, .50), glass = vec3(.05, .07, .07);
    // two louvred leaves, closed or folded back from panes with a curtain; a wooden frame round them
    vec2 e2 = min(l, 1. - l) * vec2(1.14, 1.84);
    float frame = cov(.07 - min(e2.x, e2.y), fe * 2. + px), stile = max(cov(.035 - abs(l.x - .5) * 1.14, px), cov(.05 - abs(l.y - .55) * 1.84, px));
    float slat = pulse(vW.y / .085, 0., .35, fw.y / .085);
    vec3 leaf = paint * mix(1. - .45 * slat, 1.1, stile), pane = mix(mix(glass, srgb(.62, .58, .50), .5 * step(.35, h11(id * 91.)) * step(abs(l.x - .5), .46) * step(.45, l.y)), paint, stile);
    vec3 full = mix(mix(pane, leaf, shut), paint * 1.15, frame);
    a = mix(a, mix(glass, full, near), win * .92);
    a *= 1. - .35 * near * cov(.09 - abs(l.y + .05) * 1.84, px) * step(-.06, l.x) * step(l.x, 1.06) * step(-8e3, vW.x) * step(abs(N.y), .5);
    float open = win * mix(1., (1. - shut) * (1. - frame) * (1. - stile), near);
    e = vec3(1., .72, .42) * open * mix(on, uLitP * .4, smoothstep(.5, 1.5, w.y)) * dusk * .55;
    ro = mix(ro, .15, open);
  } else if (m == 22) {
    // murals in rows on dark green: pavilions under tiered roofs, clumps of trees, people walking below; a gold line between the rows.
    // Old and rubbed: the colours are thin, and gone altogether in patches
    float near = 1. - smoothstep(.012, .06, px), row = vW.y / .78, v = fract(row) * 1.3, x = vW.x / .60 + h11(floor(row) + 3.) * 5.;
    float id = h21(vec2(floor(x), floor(row))), aa = px * 2.;
    vec4 b = ns(vW * vec2(.21, .30)), c = ns(vW * 4.4), d2 = ns(vW * .9);
    float u = (fract(x) - .5) * 1.0 + (id - .5) * .3, grow = .8 + .5 * h11(id * 31.);
    a = mix(a, srgb(.27, .34, .24), smoothstep(.3, .7, b.r)) * (.75 + .4 * b.g);
    vec3 old = a;
    // hills behind
    a = mix(a, srgb(.20, .30, .28), cov(.62 + .6 * (ns(vec2(vW.x * .33, floor(row) * .37)).r - .3) - v, aa) * .7);
    float crown = 1. - length(vec2(u, v - .62 * grow) / vec2(.44, .32) / grow) + (c.r - .5) * 1.5;
    a = mix(a, mix(srgb(.14, .22, .10), srgb(.40, .45, .22), smoothstep(.5, .62, c.g)), smoothstep(-.04, .12, crown) * step(id, .62));
    if (id > .5) {
      float w = (.16 + .16 * fract(id * 7.)) * grow, wall = .34 * grow, t = (v - wall) / (.56 * grow), tier = abs(u) - w * 1.45 * pow(max(1. - t, 0.), 1.4) - .06 * fract(t * 3.);
      float hall = cov(w - abs(u), aa) * cov(wall - v, aa), door = pulse(u / .11, .3, .7, aa / .11) * cov(wall * .75 - v, aa);
      a = mix(a, mix(srgb(.60, .54, .42), srgb(.34, .13, .08), door), hall);
      vec3 tiles = fract(id * 13.) < .5 ? srgb(.46, .19, .10) : srgb(.24, .32, .20);
      a = mix(a, mix(tiles, srgb(.70, .54, .24), max(cov(.018 - abs(tier + .012), aa), pulse(t * 3., 0., .16, aa * 6.))), cov(-tier, aa) * step(0., t) * step(t, 1.));
    }
    float z = floor(vW.x / .085), q1 = h21(vec2(z, floor(row) + 9.)), fu = (fract(vW.x / .085) - .5) * .142, hi = .20 + .09 * h11(q1 * 17.);
    float man = max(cov(.026 + .024 * (1. - v / hi) - abs(fu + (q1 - .7) * .06), aa) * cov(hi - .05 - v, aa), cov(.024 - length(vec2(fu + (q1 - .7) * .06, v - hi + .02)), aa)) * step(.42, q1);
    a = mix(a, q1 > .86 ? srgb(.72, .56, .24) : q1 > .68 ? srgb(.56, .25, .15) : srgb(.66, .56, .42), man);
    float worn = smoothstep(.50, .72, d2.g * .7 + c.b * .35);
    a = mix(mix(old, srgb(.40, .34, .21), .30), mix(a, old, .22 + .55 * worn), near) * (.8 + .4 * c.b);
    a = mix(a, srgb(.52, .38, .17), pulse(row, 0., .04, fw.y / .78) * .7);
    ao = .5;
  } else if (m == 20) {
    me = .8; ro = .42;
    a = srgb(.40, .32, .16) * (.7 + .5 * n.r);
  }
  // haze takes the colour out of roofs and porcelain long before the eye would: give some back
  float off = smoothstep(700., 2600., d);
  if (m == 2) a *= 1. + vec3(.16, .14, 0.) * off;
  if (m == 2 || m == 5) a = max(a + (a - dot(a, vec3(.3, .5, .2))) * (m == 5 ? .5 : .15) * off, 0.) * (m == 5 ? 1. + .25 * off : 1.);
  // flood lamps stand on the ground: strongest on what looks down or sideways, broken up by what stands in the way
  float lamp = (.30 + .70 * smoothstep(.75, -.35, N.y)) * (.55 + .85 * n.g);
  // walls are washed from below by a row of small lamps
  if (m < 2 && abs(N.y) < .4) {
    float h = max(vP.y - .4, 0.), x = (fract(vW.x / 4.4) - .5) * 4.4, w = .5 + .42 * h;
    lamp *= mix(.22 + .75 * exp(-h * .22), .13 + 1.9 * exp(-x * x / (w * w)) / (1. + .55 * h), smoothstep(1.5, 4., E.x + E.y));
  }
  vec3 bulb = m == 5 || me > .5 ? vec3(1., .80, .56) : WARM;
  if (m == 14) lamp = mix(.12, .85, pow(.5 + .5 * dot(N, HALL), 2.2)) + .7 * sheen;
  vec3 c = lit(a, N, vP, ro, me, f0, ao) + e;
  c += mix(a, vec3(.95, .58, .19) * (.6 + .4 * a.r), me * .7) * bulb * glow * lamp * dusk * (m == 5 ? .74 : .92) * (1. + off * (m > 2 && m < 6 ? 2.6 : m < 2 ? .9 : .5));
  gl_FragColor = vec4(c, 1.);
}
`;
// The same materials for Windows (see WIN in shade/common.js). Each first chooses its colour and numbers; then one grid (tiles, slabs, flowers,
// windows), one closer look at the noise and one call of lit() serve them all. Leafwork is two waves folded into one another, flowers are discs.
const SLIM =
  COMMON +
  `
varying vec3 vP, vN, vC;
varying vec4 vE, vX;
varying vec2 vW;
flat varying int vM;
flat varying float vS;
varying float vF;
const vec3 GOLD = vec3(1., .58, .15), WARM = vec3(1., .66, .32), HALL = vec3(.74, .12, .66);
float cov(float x, float w) { return clamp(x / max(w, 1e-4) + .5, 0., 1.); }
void main() {
  vec3 N = normalize(vN), V = uCam - vP;
  float d = length(V);
  V /= d;
  if (dot(N, V) < 0.) N = -N;
  int m = vM;
  vec3 a = vC, e = vec3(0.);
  float ro = .8, me = 0., f0 = .04, ao = 1., glow = vX.z, p = vX.x, q = vX.y;
  bool flat_ = m == 2 || abs(N.y) > .5;
  vec4 n = ns((flat_ ? vP.xz : vec2(vP.x + vP.z, vP.y)) * .05), g = ns((flat_ ? vP.xz : vec2(vP.x - vP.z, vP.y)) * .45),
       st = ns(vec2((vP.x + vP.z) * .55, vP.y * .035));
  vec2 fw = vec2(length(vec2(dFdx(vW.x), dFdy(vW.x))), length(vec2(dFdx(vW.y), dFdy(vW.y)))) + 1e-4;
  vec4 E = max(vE, 0.);
  float ed = min(min(E.x, E.y), min(E.z, E.w)), fe = fwidth(ed) + 1e-4, px = max(fw.x, fw.y), up = abs(N.y);
  vec3 T = normalize(up > .98 ? vec3(1., 0., 0.) : vec3(N.z, 0., -N.x)), B = cross(N, T);
  float dusk = max(smoothstep(0., .5, uNight), smoothstep(.12, .0, uSun.y) * step(.5, uLitP));
  vec2 L = vec2(E.x + E.y, E.z + E.w);

  // what each material asks for
  vec2 tone = vec2(.80, .30), cell = vec2(1.), gap = vec2(0.), dark = vec2(0.), at = vW, nr = vec2(.05, .2);  // nr: pixel sizes between which detail fades
  float shift = 0., vary = 0., stain = 0., bump = 0., tilt = 0., fine = .9;
  vec3 c1 = a, c2 = a;
  if (m < 2) {
    float dirty = m == 0 ? 1. : .35;
    tone = vec2(.90, .14);
    stain = .13 * dirty;
    a *= 1. - dirty * .13 * smoothstep(.50, .78, st.r) * (1. - up);
    a *= mix(vec3(1.), vec3(.62, .60, .50), dirty * .5 * smoothstep(.9, 0., vP.y + (g.r - .5) * 1.5) * (1. - up));
    a *= mix(vec3(1.), vec3(.60, .60, .55), dirty * .7 * smoothstep(.6, .95, N.y) * smoothstep(.35, .7, n.g));
    a *= 1. - .25 * cov(.035 - ed, fe) * step(fe, .12);
  } else if (m == 2) {
    int k = int(q * 255. + .5);
    c1 = k == 0 ? vec3(.0059, .0712, .0217) : k == 1 ? vec3(.708, .146, .0125) : k == 2 ? vec3(.34, .0217, .0046) : k == 3 ? vec3(.708, .602, .418) : vec3(.786, .273, .0191);
    c2 = k == 0 ? vec3(.786, .391, .0304) : k == 1 ? vec3(.847, .505, .0815) : k == 2 ? vec3(.786, .341, .0371) : k == 3 ? vec3(.474, .1047, .0145) : vec3(.0073, .0712, .0244);
    float w = p * 1.2, b1 = cov(w - ed, fe);
    a = mix(mix(a, c2, cov(w * 1.32 - ed, fe) - b1), c1, b1);
    cell = vec2(.17, .21); gap = vec2(.10, .16); dark = vec2(.30, .42); nr = vec2(.04, .22);
    shift = .5; vary = .42; tilt = .55; stain = .2;
    tone = vec2(.72, .44);
    ro = .44; f0 = .045;
  } else if (m == 3 || m == 14) {
    me = .92; ro = m == 3 ? .28 : .36;
    a = GOLD * (m == 3 ? 1. : .86) * (.78 + .32 * g.r);
    tone = vec2(1., 0.);
    bump = (m == 3 ? .13 : .2) * (1. - smoothstep(60., 260., d));
    cell = vec2(m == 3 ? .115 : .217); nr = m == 3 ? vec2(.012, .05) : vec2(.026, .10);
    if (m == 3 && q > .5) { at = E.xz; cell = vec2(L.x / max(floor(L.x / .17 + .5), 2.), L.y); nr = vec2(.026, .085); }
    shift = m == 3 ? 0. : .5;
  } else if (m == 4) {
    me = 1.; ro = .30; f0 = .08;
    cell = vec2(.07); tone = vec2(1., 0.);
  } else if (m == 5) {
    float pick = vS > 0. ? (vS < .3 ? .45 : vS < .5 ? .3 : vS < .8 ? .65 : .9) : q;  // copies choose their second colour themselves
    c2 = pick < .15 ? vec3(.847, .786, .635) : pick < .35 ? vec3(.825, .446, .0371) : pick < .55 ? vec3(.0191, .146, .0526) : pick < .75 ? vec3(.0304, .0712, .273) : vec3(.505, .0712, .0191);
    float s = clamp(L.y * 1.04, .12, max(p, .12));
    cell = L / max(floor(L / s + .3), 1.);  // rows of flowers, whole numbers of them up and across
    at = E.xz; nr = vec2(.03, .10);
    tone = vec2(.80, .34); stain = .22;
    ro = .26; f0 = .06;
  } else if (m == 6) {
    cell = vec2(.9, .42); gap = vec2(.035, .06); dark = vec2(.4) * step(p, .5); nr = vec2(.1, .3);
    shift = .5; vary = .2; stain = .22;
    tone = vec2(.74, .40);
    ro = .7;
  } else if (m == 7 || m == 17) {
    ro = m == 7 ? .34 : .55; f0 = m == 7 ? .07 : .04;
    tone = m == 7 ? vec2(1., 0.) : vec2(.72, .28);
  } else if (m == 8) {
    a *= .5 + .5 * n.r;
    // a row of columns before it, for the distance
    float t = q > 0. ? pulse(vW.x / (q * 8.), .42, .58, fw.x / (q * 8.)) : 0.;
    a = mix(a, vec3(.80, .77, .69), t);
    e = WARM * dusk * glow * (1. - t) * .34 * (.4 + .9 * g.g) * smoothstep(0., 1.2, vE.w);
    glow = 0.; tone = vec2(1., 0.);
    ro = .9;
  } else if (m == 9) {
    cell = vec2(1.15); gap = p > .5 ? vec2(.10) : vec2(0.); nr = vec2(.11, .40);
    stain = .22;
    ro = .5;
  } else if (m == 10) {
    e = a * dusk * 2.6;
    glow = 0.; tone = vec2(1., 0.);
    ro = .3;
  } else if (m == 11) {
    cell = vec2(.9, .6); gap = vec2(.022, .035); dark = vec2(.42); nr = vec2(.06, .30);
    shift = .37; vary = .34; tilt = .02;
    a *= (.86 + .26 * n.b) * mix(vec3(1.), vec3(.66, .70, .58), .45 * smoothstep(.45, .65, n.g));
    float b = max(pulse(vW.x / 7.2, 0., .062, fw.x / 7.2), pulse(vW.y / 7.2, 0., .062, fw.y / 7.2)) * (1. - smoothstep(.5, 2., px));
    a *= 1. - .36 * b;
    tone = vec2(.78, .36);
    ro = .74;
  } else if (m == 12) {
    tone = vec2(.6, .8); bump = .7;
    ro = .95;
  } else if (m == 13) {
    // trees and halls stand round it: it mirrors more of them than of the sky
    ro = .08; f0 = .02; ao = .42;
    tone = vec2(.7, .6); bump = .05; fine = .15;
  } else if (m == 15) {
    tone = vec2(1.); tone.y = 0.; fine = 1.9; bump = 1.6;
    ro = .9; f0 = .02;
  } else if (m == 16) {
    tone = vec2(.6, .7); fine = .8; bump = 1.5 * (1. - smoothstep(60., 220., d));
    a = mix(a, vec3(.0712, .1047, .0304), smoothstep(.35, .85, N.y) * smoothstep(.42, .62, g.g) * .75);
    ro = .9;
  } else if (m == 18) {
    e = a * dusk * .05;
    tone = vec2(.86, .14);
  } else if (m == 19) {
    cell = vec2(2.2, 3.4); nr = vec2(.02, .09);
    tone = vec2(.82, .28);
  } else if (m == 20) {
    me = .8; ro = .42;
    a = vec3(.1277, .0815, .0191);
    tone = vec2(.7, .5);
  } else if (m == 21) stain = .22;
  else if (m == 22) {
    cell = vec2(.30, .78); gap = vec2(0., .04); nr = vec2(.03, .12);
    a = mix(a, vec3(.0578, .0922, .0457), smoothstep(.3, .7, n.r));
    tone = vec2(.75, .3); ao = .5;
  }

  // what they are built from
  vec2 k = at / cell, w = fw / cell;
  k.x += shift * floor(k.y);
  vec2 id = floor(k), f = k - id - .5;
  float near = 1. - smoothstep(nr.x, nr.y, px), r = length(f), rnd = h21(id + (m == 5 ? 7.3 : 0.)),
        jx = pulse(k.x, 0., gap.x, w.x), jy = pulse(k.y, 0., gap.y, w.y);
  vec3 ab = abs(N);
  vec4 l = textureLod(tNoise, (ab.y > max(ab.x, ab.z) ? vP.xz : ab.x > ab.z ? vP.zy : vP.xy) * fine + (m == 13 ? uTime * .011 : 0.), WLOD(d * .0009, fine));
  a *= (tone.x + tone.y * n.r) * (1. - stain * smoothstep(.5, .8, g.g)) * (1. - dark.x * jx * near) * (1. - dark.y * jy * near) * (1. + (rnd - .5) * vary * near);
  N = normalize(N + (l.rgb - .5) * bump + (T * f.x + B * (rnd - .5)) * tilt * near);

  // and their ornament
  float sheen = 0., here = vF < .999 ? vF - ign() : 1.;  // nothing is drawn where this is not above nought
  if (m == 3) {  // pressed all over with small rosettes, or lotus petals, a row before a row
    float edge = .52 - 4. * abs(f.x * f.x * f.x) - f.y * .98;
    a *= mix(1., q < .5 ? .66 + .46 * smoothstep(.44, .20, r) : (edge < 0. ? .45 : 1.) * (1. - .7 * cov(.06 - abs(edge), w.x)), near * .8);
  } else if (m == 14) {  // indoors: soft light from the doors on all sides instead of the sky
    ao = (1. - q) * .6;
    me = .5;
    a *= vec3(1., .94, .8) * (p > .5 ? mix(.72, .28 + .85 * smoothstep(.56, .30, r), near) : 1.);  // tight curls
    sheen = pow(max(dot(reflect(-V, N), HALL), 0.), 5.);
    float h = .5 + .5 * dot(N, HALL);
    e = a * (uGndCol * .9 + uSkyCol * .22) * (mix(.08, .50, h * h) + .55 * sheen) * (1. - .8 * dusk);
  } else if (m == 4 || m == 7 || m == 17) {
    vec2 c = vec2(abs(vW.x), vW.y) * (m == 4 ? 21. / (1. + .9 * p) : m == 7 ? 24. : 14.);
    float h = .5 + .5 * sin(c.x + 1.7 * sin(c.y * .8)) * cos(c.y + 1.4 * sin(c.x * .7));
    near = 1. - smoothstep(.05, .22, px * (m == 4 ? 1. : 1.7));
    if (m == 17) a *= mix(1., .74 + .40 * h, near);
    else {
      float on = mix(m == 4 ? .58 : .34, smoothstep(m == 4 ? .36 : .52, m == 4 ? .48 : .64, h), near);
      if (m == 4 && q > 0.) {  // the medallion: a disc in a double ring
        float R = q * 6.4, y = vW.y - q * 12., z = length(vec2(vW.x * (1. + .55 * max(y / R, 0.)), y * .82)) / R, aa = px / R * 1.5;
        on = mix(on, max(max(cov(.09 - abs(z - .93), aa), cov(.035 - abs(z - .74), aa)), cov(.60 - z, aa) * .8), cov(1. - z, aa));
      }
      on = max(on, cov((m == 4 ? .16 : .09) - ed, fe) * step(fe, .5));
      a = mix(m == 4 ? a * (.3 + .6 * mix(.5, rnd, near)) + a * .3 : a, GOLD * (m == 4 ? .72 + .5 * h * near : .8), on);
      me = .88 * on;
      ro = mix(.14, ro, on);
    }
  } else if (m == 5) {
    float deep = 1. - smoothstep(.10, .45, min(a.r, min(a.g, a.b))), aa = px / min(cell.x, cell.y), wide = step(.24, L.y);
    vec3 cream = vec3(.889, .825, .708), fc = rnd < mix(.34, .62, deep) ? (deep < .5 ? vec3(.0437, .2122, .0922) : cream) : rnd < mix(.50, .9, deep) ? vec3(.867, .446, .0371) : rnd < .84 ? vec3(.708, .1047, .0815) : c2;
    vec2 af = abs(f) * cell / min(cell.x, cell.y);
    a = mix(a, c2, cov(.10 - abs(af.x + af.y - .60), aa) * near * .45 * wide);
    a = mix(a, fc, cov(mix(.32, .26, deep) - length(af), aa) * near * wide);
    a = mix(a, vec3(.747, .3126, .0165), cov(.12 - length(af), aa) * near * wide);
    a = mix(a, deep > .5 ? cream : vec3(.34, .34, .1277), mix(.16, .07, deep) * (1. - near));
    if (vS > 0.) a = mix(a, c2, .5 * step(L.y, .17));  // the thin courses of the small chedis are one plain colour
    // mouldings are edged in a second colour
    float tw = min(mix(.075, .038, deep), L.y * mix(.22, .13, deep)), top = deep > .5 ? E.w : min(E.z, E.w), sz = L.y * mix(1., 2., deep);
    a = mix(a, c2, mix(cov(tw - top, fe), min(2. * tw / sz, 1.), smoothstep(.12, .4, fe / sz)) * step(.08, L.y) * (vS > 0. ? .6 : 1.));
  } else if (m == 9 && p > .5) {  // ceiling: gilded beams and stars on red lacquer
    float on = mix(.22, max(cov(.16 - r, px), .9 * max(jx, jy)), near);
    a = mix(a, GOLD * .8, on);
    me = .8 * on;
  } else if (m == 15) {
    float leaf = mix(.5, l.b, 1. - smoothstep(.02, .10, d * .0012));
    here = min(here, abs(dot(normalize(vN), V)) - (.10 + (l.g + l.a - .85) * 1.1) * (1. - smoothstep(20., 80., d)));  // the outline frays into leaves
    a *= (.30 + 1.1 * l.r * (.35 + 1.5 * leaf)) * (.75 + .5 * n.b);
    ao = .45 + .9 * leaf * (.6 + .4 * vN.y);
  } else if (m == 12 || m == 16) a *= .6 + .8 * l.g;
  else if (m == 19) {
    float wall = step(-8e3, vW.x) * step(up, .5), win = pulse(k.x, .24, .76, w.x) * pulse(k.y, .26, .80, w.y) * wall, shut = step(h11(rnd * 57.), .55);
    vec3 paint = rnd < .4 ? vec3(.0437, .1174, .0712) : rnd < .7 ? vec3(.1614, .0712, .0304) : vec3(.146, .1965, .2122);
    a = mix(a, mix(vec3(.05, .07, .07), paint, shut * near), win * .92);
    float open = win * mix(1., 1. - shut, near);
    e = vec3(1., .72, .42) * open * mix(step(rnd, uLitP * .55), uLitP * .4, smoothstep(.5, 1.5, w.y)) * dusk * .55;
    ro = mix(ro, .15, open);
  } else if (m == 22) {  // murals in rows on dark green, a gold line between the rows
    vec3 c = rnd < .4 ? vec3(.0304, .0578, .0165) : rnd < .6 ? vec3(.34, .273, .1614) : rnd < .8 ? vec3(.1816, .0304, .0125) : vec3(.146, .1816, .0393);
    a = mix(a, c, .55 * near * smoothstep(-.05, .10, .40 + .12 * sin(rnd * 40.) - f.y - 1.2 * abs(f.x)) * step(-.40, f.y));
    a = mix(a, vec3(.2367, .1174, .0237), jy * .7);
  }
  if (here <= 0.) discard;
  // haze takes the colour out of roofs and porcelain long before the eye would: give some back
  float off = smoothstep(700., 2600., d);
  if (m == 2) a *= 1. + vec3(.16, .14, 0.) * off;
  if (m == 2 || m == 5) a = max(a + (a - dot(a, vec3(.3, .5, .2))) * (m == 5 ? .5 : .15) * off, 0.) * (m == 5 ? 1. + .25 * off : 1.);
  // flood lamps stand on the ground: strongest on what looks down or sideways, broken up by what stands in the way
  float lamp = (.30 + .70 * smoothstep(.75, -.35, N.y)) * (.55 + .85 * n.g);
  // walls are washed from below by a row of small lamps
  if (m < 2 && up < .4) {
    float h = max(vP.y - .4, 0.), x = (fract(vW.x / 4.4) - .5) * 4.4, z = .5 + .42 * h;
    lamp *= mix(.22 + .75 * exp(-h * .22), .13 + 1.9 * exp(-x * x / (z * z)) / (1. + .55 * h), smoothstep(1.5, 4., L.x));
  }
  if (m == 14) lamp = mix(.12, .85, pow(.5 + .5 * dot(N, HALL), 2.2)) + .7 * sheen;
  vec3 bulb = m == 5 || me > .5 ? vec3(1., .80, .56) : WARM, c = lit(a, N, vP, ro, me, f0, ao) + e;
  c += mix(a, vec3(.95, .58, .19) * (.6 + .4 * a.r), me * .7) * bulb * glow * lamp * dusk * (m == 5 ? .74 : .92) * (1. + off * (m > 2 && m < 6 ? 2.6 : m < 2 ? .9 : .5));
  gl_FragColor = vec4(c, 1.);
}
`;
const FS = WIN ? SLIM : FULL;
const DEPTH = 'varying float vF;void main(){if(vF<.5)discard;gl_FragColor=vec4(1.);}';
const made = {};
// kind: near or far; reach: for copies of one model, see uReach
export function material(kind, reach) {
  const defines = {};
  if (kind === 'far') defines.FAR = 1;
  if (reach) defines.INST = 1;
  const u = reach ? { uShow, uReach: { value: reach } } : { uShow };
  if (reach) return [mat(VS, FS, u, { side: 2, defines }), mat(VS, DEPTH, u, { side: 2, defines })];
  return (made[kind] ??= [mat(VS, FS, u, { side: 2, defines }), mat(VS, DEPTH, u, { side: 2, defines })]);
}
