// Bare ground, photographed or generated.
import { WIN } from './common.js';
export const FLAT_VS = `uniform vec3 uCell;varying vec3 vP;void main(){vP=vec3(position.x+uCell.x,position.y,position.z+uCell.y);gl_Position=projectionMatrix*viewMatrix*vec4(vP,1.);}`;
export const HERO_CUT = `
uniform float uHeroOn;  // 1 once the hero district has laid its own ground
uniform vec4 uHeroBox;  // its bounds: x, z, x, z
uniform vec2 uHeroP[32];
bool heroGround(vec2 p) {
  if (uHeroOn < .5 || any(lessThan(p, uHeroBox.xy)) || any(greaterThan(p, uHeroBox.zw))) return false;
  bool c = false;
  vec2 b = uHeroP[31];
  for (int i = 0; i < 32; i++) {
    vec2 a = uHeroP[i];
    if (a.y > p.y != b.y > p.y && p.x < (b.x - a.x) * (p.y - a.y) / (b.y - a.y) + a.x) c = !c;
    b = a;
  }
  return c;
}
`;
export const GROUND_FS =
  HERO_CUT +
  `
uniform sampler2D tGround, tPhoto;
uniform vec4 uGr, uPh;
varying vec3 vP;
void main() {
  if (heroGround(vP.xz)) discard;
  float d = length(uCam - vP);
  vec2 u = (vP.xz - uGr.xy) * uGr.zw;
  vec3 a;
  vec4 n = ns(vP.xz * .021), m = ns(vP.xz * .17), q = ns(vP.xz * .9);
  float nr = 1. - smoothstep(900., 4000., d);
  if (uPh.w > .5)
    a = pow(texture2D(tPhoto, (vP.xz - uPh.xy) * uPh.z).rgb, vec3(2.2)) * 1.12;
  else {
    vec2 j = (m.rg - .5) * 9. * uGr.zw * nr;
    a = pow(texture2D(tGround, clamp(u + j, .0002, .9998)).rgb, vec3(2.2)) * 1.25;
    float g = smoothstep(.0, .05, a.g - max(a.r, a.b) * .98);
    a *= mix(1., .62 + .45 * n.r + .32 * m.g, nr);
    a = mix(a, a * vec3(.8, 1.05, .62), g * .5);
  }
  // the photos carry their own shadows: lift dark blue patches to plain concrete, keep the greens
  float lu = dot(a, vec3(.3, .55, .15)), gn = smoothstep(.0, .25, (a.g - max(a.r, a.b)) / (lu + .01));
  a = mix(a, lu * vec3(1.06, 1., .90), smoothstep(-.05, .30, (a.b - a.r) / (lu + .01)) * .85);
  a = mix(a, vec3(.17, .162, .148) * (.72 + .5 * m.g),
          smoothstep(.115, .035, lu) * (1. - gn) * (uPh.w > .5 ? .62 : .85));
  if (d < 320.) {
    // near the eye the photograph is only a stain on real paving: each patch of town has its own
    float px = max(length(dFdx(vP.xz)), length(dFdy(vP.xz))) * .8 + 1e-3, near = 1. - smoothstep(90., 300., d);
    vec2 r = mat2(.966, -.259, .259, .966) * vP.xz, plot = floor((r + (m.rg - .5) * 5.) / 21.);
    float h = h21(plot), sz = h < .35 ? .4 : h < .6 ? .6 : h < .8 ? 3. : 1.2;
    vec2 t = r / sz;
    t.x += .5 * mod(floor(t.y), 2.) * step(.35, h) * step(h, .6);
    float ln = max(pulse(t.x, 0., .022 / sz, px / sz), pulse(t.y, 0., .022 / sz, px / sz));
    float id = mix(h21(floor(t)), .5, smoothstep(.25, .7, px / sz));
    vec3 pave = vec3(dot(a, vec3(.3, .55, .15))) * mix(vec3(1.05, 1., .92), vec3(1.16, .96, .84), step(.85, h));
    a = mix(a, mix(a, pave, .6) * (.74 + .42 * id) * (1. - .45 * ln), (1. - gn) * near);
    a *= mix(1., .80 + .40 * mix(q.a, .5, smoothstep(.01, .05, px)), near);  // grain
    a *= 1. - .30 * near * smoothstep(.45, .85, m.b * .6 + q.g * .4) * (1. - gn);
    a = mix(a, a * (.45 + 1.1 * q.a * (.6 + .8 * q.g)), gn * near);  // grass
  }
  a *= mix(1., .80 + .40 * q.g, (1. - smoothstep(60., 260., d)) * .5);
  if (max(abs(vP.x - 10000.), abs(vP.z - 3000.)) > 36000.) { a = vec3(.10, .115, .06); }
  vec3 c = lit(a, vec3(0., 1., 0.), vP, .95, 0., .02, .92);
  c += a * uNight * vec3(1., .62, .32) * .10 * smoothstep(.45, .75, n.g);
  gl_FragColor = vec4(c, 1.);
}
`;
// ---- the hero district's own ground (js/hero/ground.js) ----
// Light from street lamps and shop windows on level ground, baked into one map: rgb = light / 8, a = how much sky a spot sees.
// The warm patches that lit() scatters over the ordinary city (gGlow) make way for it here.
export const LAMPLIGHT = `
uniform sampler2D tLamp;
uniform vec4 uLampAt;  // x, z of the corner, 1 / size
vec4 lamplight(vec2 p) {
  vec2 u = (p - uLampAt.xy) * uLampAt.zw;
  vec4 l = texture2D(tLamp, u);
  vec2 e = smoothstep(vec2(0.), vec2(.01), u) * smoothstep(vec2(0.), vec2(.01), 1. - u);
  vec3 c = mix(vec3(1.1, .74, .42), l.rgb * 5.8, e.x * e.y);
  float m = max(c.r, max(c.g, c.b));
  c *= 1.02 * m / (m + .9) / (1. + .45 * m);  // darker between the lamps, and rolled off under them so that colour and joints survive
  return vec4(c, mix(1., l.a, e.x * e.y));
}
// Level ground after dark: what falls on it, the grey glow of the city's own sky, and the lamps mirrored in the worn surface.
// The mirror is the light map itself, looked up where each ray bounced off a tilted grain of the surface climbs to lamp height:
// long soft streaks towards the lamps when one looks along the street, nothing when one looks down on it.
vec3 nightGround(vec3 a, vec3 P, vec3 N, float ro, vec4 L) {
  if (uNight < .01) return vec3(0.);
  vec3 c = a * (L.rgb * (N.y > .5 ? 1. : .55) + vec3(.050, .047, .056) * L.a);
  vec3 V = uCam - P;
  float hd = length(V.xz) + 1e-3, d = length(V), k = smoothstep(420., 160., d) * smoothstep(.55, .25, V.y / d) * step(.7, N.y);
  if (k > 0.) {
    vec2 h = V.xz / hd;
    float el = atan(V.y, hd), al = mix(.05, .21, ro), j = .35 + .3 * ign(), w = 0., open = 1.;
    vec3 s = vec3(0.);
    for (int i = 7; i >= 0; i--) {  // from the nearest lamps outwards, until a building stands in the way
      float t = (float(i) + j) * .3, g = exp(-t * t), e = min(el + 2. * t * al, 1.4), r = min(8.5 / tan(e), 110.);
      vec2 u = (P.xz - h * r - uLampAt.xy) * uLampAt.zw;
      vec4 l = textureLod(tLamp, clamp(u, 0., 1.), log2(1. + min(r * r * al * .02, 9.)));  // as blurred as the taps are far apart
      open *= smoothstep(.29, .36, l.a);
      float q = max(l.r, max(l.g, l.b)), f = 1. - sin(.5 * (el + e));
      s += l.rgb * open * (6. * q * q + .12) * g * (.04 + .96 * f * f * f * f * f);  // the square narrows each pool to its lamp
      w += g;
    }
    c += s / w * k * mix(4., .55, ro) * (1. - .75 * uWet);
  }
  return c * uNight;
}
`;
export const HERO_VS = `
attribute vec3 aG;
varying vec3 vP, vN;
varying vec2 vS;
flat varying float vKd;
void main() {
  vP = position;
  vN = normal;
  vKd = aG.x;
  vS = aG.yz;
  gl_Position = projectionMatrix * viewMatrix * vec4(position, 1.);
}
`;
const HERO_FULL = `
uniform vec2 uGrid;  // cosine and sine of the street grid
varying vec3 vP, vN;
varying vec2 vS;
flat varying float vKd;
float px;  // metres of ground under one pixel
// Blocks of size s in courses, odd courses shifted by k: coverage of the joints, and the block's own number
float joint(vec2 p, vec2 s, float k, float w, out vec2 id) {
  vec2 q = p / s, f = vec2(px) / s;
  float row = floor(q.y);
  q.x += k * mod(row, 2.);
  id = vec2(floor(q.x), row);
  return max(pulse(q.x, 0., w / s.x, f.x), pulse(q.y, 0., w / s.y, f.y));
}
// a random number per block that settles to its mean once blocks are smaller than a pixel
float each(vec2 id, float size) { return mix(h21(id + 7.), .5, mix(.38, 1., smoothstep(.12, .6, px / size))); }
float edge(float x, float w) { return smoothstep(w + px * .7, max(w - px * .7, 0.), abs(x)); }
void main() {
  vec3 P = vP, N = normalize(vN);
  float d = length(uCam - P);
  px = max(length(dFdx(P.xz)), length(dFdy(P.xz))) * .8 + 1e-3;
  vec2 g = vec2(P.x * uGrid.x - P.z * uGrid.y, -P.x * uGrid.y - P.z * uGrid.x), id, id2;  // along Rama I, and across it
  vec4 n = ns(P.xz * .019), m = ns(P.xz * .11), q = ns(P.xz * .71);
  float close = 1. - smoothstep(.01, .06, px);
  vec4 o = ns(P.xz * .043 + .31);
  float dirt = smoothstep(.38, .86, m.g * .45 + o.r * .35 + q.g * .20) * .8, stain = smoothstep(.58, .92, n.b * .6 + m.b * .4) * .8;
  vec3 a = vec3(.2);
  float ro = .9, f0 = .04, wear = 1.;
  int k = int(vKd + .5);
  if (k == 0) {  // main road: dense asphalt, bleached where the wheels do not reach
    a = mix(vec3(.050, .051, .054), vec3(.098, .096, .092), clamp(.15 + 1.1 * (n.r - .3) + .35 * (m.g - .5), 0., 1.));
    float ps = smoothstep(.0, .5, px);
    a *= .72 + .56 * mix(q.a, .5, ps) + .22 * (q.g - .5);
    ro = .86;
  } else if (k == 1 || k == 2) {  // side streets and driveways: concrete bays, some of them overlaid
    float bay = joint(g, vec2(5., 3.1), 0., .025, id), slab = each(id, 5.);
    vec3 c = mix(vec3(.22, .213, .198), vec3(.33, .32, .30), .25 + .7 * slab) * (.70 + .5 * n.r + .2 * (m.r - .5));
    vec3 t = vec3(.085, .084, .084) * (.75 + .5 * m.r + .3 * (q.a - .5));
    float laid = smoothstep(.47, .50, n.g + .03 * (m.g - .5)) * (k == 1 ? 1. : .55);
    a = mix(c * (1. - .55 * bay), t, laid);
    a *= 1. - .38 * dirt - .30 * stain;
    a *= .86 + .28 * mix(q.a, .5, smoothstep(0., .4, px));
    ro = .88;
  } else if (k == 3) {  // car park
    a = mix(vec3(.085, .085, .087), vec3(.15, .147, .14), n.r) * (.7 + .6 * mix(q.a, .5, smoothstep(0., .4, px))) * (1. - .4 * dirt);
  } else if (k == 4) {  // pale granite setts with a dark course every few metres
    float j = joint(g, vec2(.6, .3), .5, .010, id), r = each(id, .4);
    float band = pulse(g.x / 4.8, 0., .125, px / 4.8);
    a = mix(vec3(.30, .295, .285), vec3(.42, .41, .39), r) * (.80 + .4 * mix(q.a, .5, 1. - close) + .22 * (n.r - .4));
    a = mix(a, a * .42, band);
    a *= 1. - .50 * j - .30 * dirt - .18 * stain;
    a *= 1. - .35 * smoothstep(.70, .74, q.b) * close;
    ro = .62;
  } else if (k == 5) {  // the old red and cream pavement tiles, studded, laid in stripes
    float j = joint(g, vec2(.4), 0., .012, id), r = each(id, .4);
    float cream = mix(step(mod(id.y, 8.), 1.5), .25, smoothstep(.2, .6, px / .8)), odd = step(.965, h21(id * 1.7)) * close;
    a = mix(vec3(.30, .125, .085), vec3(.40, .355, .28), cream) * (.70 + .38 * r + .35 * (n.r - .4));
    a = mix(a, vec3(.25, .24, .225), odd);
    vec2 s = fract(g / .1) - .5;
    float st = smoothstep(.30, .22, length(s)) * close * smoothstep(.02, .008, px);
    a *= 1. + .20 * st - .52 * j;
    a *= 1. - .42 * dirt - .22 * stain;
    ro = .8;
  } else if (k == 6) {  // plain cement flags, sunken and patched
    float j = joint(g, vec2(.4), .5, .014, id), r = each(id, .4);
    a = vec3(.285, .275, .255) * (.68 + .42 * r + .4 * (n.r - .4));
    a = mix(a * (1. - .55 * j), vec3(.24, .235, .22) * (.8 + .4 * m.r), smoothstep(.60, .63, m.b));
    a *= 1. - .45 * dirt - .25 * stain;
  } else if (k == 7) {  // the square before the big mall: long light slabs crossed by charcoal lines
    float j = joint(g, vec2(1.2, .6), .5, .008, id), r = each(id, .8);
    float x = pulse(g.x / 7.2, 0., .083, px / 7.2), y = pulse(g.y / 7.2, 0., .083, px / 7.2);
    float gray = step(.5, h21(floor(g / 7.2)));
    a = mix(vec3(.46, .45, .43), vec3(.34, .335, .325), mix(gray, .5, smoothstep(2., 6., px))) * (.90 + .16 * r);
    a = mix(a, vec3(.085, .085, .088), max(x, y));
    a *= (1. - .45 * j) * (.90 + .3 * (n.r - .4)) * (1. - .22 * dirt);
    ro = .42;
  } else if (k == 8) {  // warm stone forecourt with fine dark inlay
    float j = joint(g, vec2(.9), 0., .007, id), r = each(id, .9);
    float x = max(pulse(g.x / 5.4, 0., .03, px / 5.4), pulse(g.y / 5.4, 0., .03, px / 5.4));
    a = mix(vec3(.47, .43, .37), vec3(.57, .53, .47), r) * (.92 + .28 * (n.r - .4));
    a = mix(a, vec3(.14, .12, .105), x) * (1. - .4 * j) * (1. - .2 * dirt);
    ro = .36;
  } else if (k == 9) {  // the walking street: zigzags of grey, white and yellow blocks
    float j = joint(g, vec2(.2, .1), .5, .006, id), r = each(id, .15);
    vec2 t = g / 3.2, c = floor(t), f = fract(t);
    float up = step(f.y, mod(c.x + c.y, 2.) < .5 ? f.x : 1. - f.x), h = h21(c + up * .37 + 3.);
    vec3 z = h < .30 ? vec3(.50, .49, .47) : h < .55 ? vec3(.21, .21, .215) : h < .80 ? vec3(.33, .325, .315) : h < .91 ? vec3(.60, .40, .06) : vec3(.42, .11, .075);
    a = mix(z, vec3(.34, .32, .29), smoothstep(1., 4., px)) * (.82 + .32 * r) * (1. - .42 * j) * (.9 + .3 * (n.r - .4)) * (1. - .3 * dirt);
    ro = .66;
  } else if (k == 10) {  // yards: concrete bays, oil, cracks
    float j = joint(g, vec2(4., 4.), 0., .02, id), r = each(id, 4.);
    a = mix(vec3(.20, .194, .18), vec3(.31, .30, .28), .2 + .7 * r) * (.66 + .55 * n.r + .2 * (m.r - .5));
    a *= (1. - .5 * j) * (1. - .45 * dirt - .32 * stain) * (.88 + .24 * mix(q.a, .5, smoothstep(0., .4, px)));
  } else if (k == 11) {  // plots: worn paving round the buildings
    float j = joint(g, vec2(.6), 0., .012, id), r = each(id, .6);
    a = mix(vec3(.31, .295, .265), vec3(.40, .38, .345), r) * (.70 + .5 * n.r) * (1. - .4 * j) * (1. - .4 * dirt - .25 * stain);
  } else if (k == 12) {  // lawn
    float bare = smoothstep(.62, .80, m.r + .25 * (n.g - .5)), mow = mix(.5, step(.5, fract(g.x / 3.4)), smoothstep(1.7, .4, px));
    a = mix(vec3(.052, .080, .026), vec3(.118, .142, .056), n.r * .7 + .35 * m.g) * (.9 + .16 * mow);
    a *= .55 + .9 * mix(q.a, .5, smoothstep(0., .5, px)) * (.6 + .8 * q.g);
    a = mix(a, vec3(.17, .125, .075) * (.7 + .6 * q.r), bare * .65);
    N = normalize(N + vec3(q.r - .5, 0., q.b - .5) * .7 * close);
    f0 = .02;
  } else if (k == 13) {  // planting beds, dense and dark
    vec4 l = ns(P.xz * .37);
    float s = h21(floor(g / 2.6));
    a = mix(vec3(.018, .045, .010), vec3(.085, .150, .030), smoothstep(.30, .72, l.g * .5 + q.g * .5));
    a = mix(a, a * vec3(1.9, 1.35, .7), step(.72, s) * .7);
    a = mix(a, s < .2 ? vec3(.45, .06, .14) : vec3(.50, .33, .05), smoothstep(.66, .74, q.b) * step(s, .4) * close);
    N = normalize(N + vec3(q.r - .5, 0., l.b - .5) * 1.5 * (1. - smoothstep(.05, .4, px)));
    f0 = .02;
  } else if (k == 14) {  // building plot: laterite, puddles, wheel ruts
    a = mix(vec3(.155, .092, .052), vec3(.27, .185, .115), n.r) * (.6 + .5 * m.r + .4 * (q.a - .3));
    a *= 1. - .35 * smoothstep(.62, .72, ns(vec2(g.x * .02, g.y * .31)).g) - .3 * dirt;
  } else if (k == 15 || k == 16) {
    a = (k == 15 ? vec3(.045, .16, .075) : vec3(.05, .12, .24)) * (.8 + .35 * n.r) * (1. - .2 * dirt);
    ro = .7;
  } else if (k == 17) {  // temple yard
    float j = joint(g, vec2(.5), 0., .012, id), r = each(id, .5);
    a = mix(vec3(.45, .42, .37), vec3(.54, .51, .46), r) * (.78 + .4 * n.r) * (1. - .38 * j) * (1. - .32 * dirt);
  } else if (k == 18) {  // garden path: interlocking blocks
    float j = joint(g, vec2(.2, .1), .5, .007, id), r = each(id, .15);
    a = mix(vec3(.25, .155, .115), vec3(.33, .23, .17), r) * (.75 + .45 * n.r) * (1. - .45 * j) * (1. - .35 * dirt);
  } else if (k == 19) {  // pool
    float j = joint(g, vec2(.15), 0., .012, id);
    vec2 w = P.xz * .22 + uTime * vec2(.011, .017);
    float c = abs(ns(w).g - ns(w * 1.3 - uTime * .013).r);
    a = vec3(.035, .30, .36) * (1. - .2 * j) + vec3(.10, .22, .22) * smoothstep(.10, .0, c);
    N = normalize(vec3(ns(w * 1.9).r - .5, 9., ns(w * 1.9).b - .5));
    ro = .05;
  } else if (k == 20 || k == 21) {  // kerbs, painted or bare; vS = metres along, paint
    float len = k == 21 ? 2. : 1., j = pulse(vS.x / len, 0., .015, px / len);
    a = vec3(.37, .36, .335) * (.72 + .5 * m.r);
    if (vS.y > .5 && vS.y < 2.5) {
      vec3 c = vS.y < 1.5 ? vec3(.50, .022, .020) : vec3(.66, .40, .02);
      c = mix(c, vec3(.66, .655, .63), pulse(vS.x / 2., 0., .5, px / 2.));
      a = mix(a * .8, c, smoothstep(.70, .56, q.g * .7 + .3 * m.b) * .92);
    } else if (vS.y > 3.5 && vS.y < 4.5) a *= .8;
    a *= 1. - .45 * j;
    a *= 1. - .35 * smoothstep(.55, .85, q.r);
    a *= mix(.62, 1., smoothstep(.0, .10, P.y + step(.5, N.y)));  // road dirt splashed on the face
    ro = .75;
  } else {  // concrete walls of bridges and banks
    vec4 w = ns(vec2(dot(P.xz, uGrid), P.y * .4) * .22);
    a = vec3(.40, .39, .365) * (.66 + .5 * w.r) * (1. - .40 * smoothstep(.50, .75, ns(vec2(dot(P.xz, uGrid) * .9, P.y * .06)).g));
  }
  vec4 L = lamplight(P.xz);
  L.rgb *= 1. + smoothstep(450., 1400., d) * (k == 0 ? 4.5 : k < 4 ? 2. : .5);  // from the air the avenues are lines of light
  gGlow = .22;
  gLoc = .3;
  gl_FragColor = vec4(lit(a, N, P, ro, 0., f0, L.a) + nightGround(a, P, N, ro, L), 1.);
}
`;
// The same ground for Windows (see WIN in common.js): each kind only names its colours, its blocks and how worn it is; one grid draws them all.
const HERO_SLIM = `
uniform vec2 uGrid;  // cosine and sine of the street grid
varying vec3 vP, vN;
varying vec2 vS;
flat varying float vKd;
void main() {
  vec3 P = vP, N = normalize(vN);
  float d = length(uCam - P), px = max(length(dFdx(P.xz)), length(dFdy(P.xz))) * .8 + 1e-3, close = 1. - smoothstep(.01, .06, px);
  vec2 g = vec2(P.x * uGrid.x - P.z * uGrid.y, -P.x * uGrid.y - P.z * uGrid.x);  // along Rama I, and across it
  vec4 n = ns(P.xz * .019), m = ns(P.xz * .11), q = ns(P.xz * .71), o = ns(P.xz * .043 + .31);
  float dirt = smoothstep(.38, .86, m.g * .45 + o.r * .35 + q.g * .20) * .8, stain = smoothstep(.58, .92, n.b * .6 + m.b * .4) * .8;
  int k = int(vKd + .5);
  // colours a to b, block size, shift of odd courses, width and darkness of joints
  vec3 a = vec3(.285, .275, .255), b = a;
  vec2 size = vec2(.4), wear = vec2(.45, .25), tone = vec2(.84, .4);  // wear: dirt, stains ; tone: brightness, share of large noise in it
  float shift = 0., w = .012, dark = 0., ro = .9, f0 = .04, grain = .28, soft = .4, own = -1., bump = 0.;
  if (k == 0) {  // main road: dense asphalt, bleached where the wheels do not reach
    a = vec3(.050, .051, .054); b = vec3(.098, .096, .092);
    own = clamp(.15 + 1.1 * (n.r - .3) + .35 * (m.g - .5), 0., 1.);
    wear = vec2(0.); tone = vec2(1., 0.); grain = .56; soft = .5; ro = .86;
  } else if (k <= 2) {  // side streets and driveways: concrete bays, some of them overlaid
    float laid = smoothstep(.47, .50, n.g + .03 * (m.g - .5)) * (k == 1 ? 1. : .55);
    a = mix(vec3(.248, .240, .224), vec3(.085, .084, .084), laid); b = mix(vec3(.325, .314, .294), vec3(.085, .084, .084), laid);
    size = vec2(5., 3.1); w = .025; dark = .55 * (1. - laid); tone = vec2(.90, .5); wear = vec2(.38, .30); ro = .88;
  } else if (k == 3) {  // car park
    a = vec3(.085, .085, .087); b = vec3(.15, .147, .14);
    own = n.r; tone = vec2(1., 0.); grain = .6; wear = vec2(.4, 0.);
  } else if (k == 4) {  // pale granite setts with a dark course every few metres
    a = vec3(.30, .295, .285); b = vec3(.42, .41, .39);
    size = vec2(.6, .3); shift = .5; w = .010; dark = .5; tone = vec2(1., .22); grain = .4; soft = .06; wear = vec2(.30, .18); ro = .62;
  } else if (k == 5) {  // the old red and cream pavement tiles, laid in stripes
    a = mix(vec3(.26, .11, .073), vec3(.345, .306, .242), mix(step(mod(floor(g.y / .4), 8.), 1.5), .25, smoothstep(.2, .6, px / .8))); b = a * 1.3;
    dark = .52; tone = vec2(.90, .35); grain = 0.; wear = vec2(.42, .22); ro = .8;
  } else if (k == 6) {  // plain cement flags, sunken and patched
    a *= .82; b *= 1.18;
    shift = .5; w = .014; dark = .55; tone = vec2(.89, .4); grain = 0.;
  } else if (k == 7) {  // the square before the big mall: long light slabs crossed by charcoal lines
    a = mix(vec3(.46, .45, .43), vec3(.34, .335, .325), mix(step(.5, h21(floor(g / 7.2))), .5, smoothstep(2., 6., px))); b = a * 1.12;
    size = vec2(1.2, .6); shift = .5; w = .008; dark = .45; tone = vec2(.90, .3); grain = 0.; wear = vec2(.22, 0.); ro = .42;
  } else if (k == 8) {  // warm stone forecourt with fine dark inlay
    a = vec3(.47, .43, .37); b = vec3(.57, .53, .47);
    size = vec2(.9); w = .007; dark = .4; tone = vec2(.92, .28); grain = 0.; wear = vec2(.2, 0.); ro = .36;
  } else if (k == 9) {  // the walking street: zigzags of grey, white and yellow blocks
    vec2 t = g / 3.2, c = floor(t), f = t - c;
    float h = h21(c + step(f.y, mod(c.x + c.y, 2.) < .5 ? f.x : 1. - f.x) * .37 + 3.);
    a = h < .30 ? vec3(.50, .49, .47) : h < .55 ? vec3(.21, .21, .215) : h < .80 ? vec3(.33, .325, .315) : h < .91 ? vec3(.60, .40, .06) : vec3(.42, .11, .075);
    a = mix(a, vec3(.34, .32, .29), smoothstep(1., 4., px)) * .82; b = a * 1.4;
    size = vec2(.2, .1); shift = .5; w = .006; dark = .42; tone = vec2(.90, .3); grain = 0.; wear = vec2(.3, 0.); ro = .66;
  } else if (k == 10) {  // yards: concrete bays, oil, cracks
    a = vec3(.222, .215, .20); b = vec3(.30, .29, .27);
    size = vec2(4.); w = .02; dark = .5; tone = vec2(.88, .55); wear = vec2(.45, .32);
  } else if (k == 11) {  // plots: worn paving round the buildings
    a = vec3(.31, .295, .265); b = vec3(.40, .38, .345);
    size = vec2(.6); dark = .4; tone = vec2(.90, .5); grain = 0.; wear = vec2(.4, .25);
  } else if (k == 12) {  // lawn
    a = vec3(.052, .080, .026); b = vec3(.118, .142, .056);
    own = n.r * .7 + .35 * m.g; tone = vec2(1., 0.); grain = .9; soft = .5; wear = vec2(0.); bump = .7 * close; f0 = .02;
    float bare = smoothstep(.62, .80, m.r + .25 * (n.g - .5)) * .65;
    a = mix(a, vec3(.17, .125, .075), bare); b = mix(b, vec3(.17, .125, .075), bare);
  } else if (k == 13) {  // planting beds, dense and dark
    float s = h21(floor(g / 2.6));
    vec3 c = s < .2 ? vec3(.45, .06, .14) : vec3(.50, .33, .05);
    a = vec3(.018, .045, .010); b = vec3(.085, .150, .030) * mix(vec3(1.), vec3(1.9, 1.35, .7), step(.72, s) * .7);
    own = smoothstep(.30, .72, m.g * .3 + q.g * .7);
    b = mix(b, c, smoothstep(.66, .74, q.b) * step(s, .4) * close);
    tone = vec2(1., 0.); grain = 0.; wear = vec2(0.); bump = 1.5 * (1. - smoothstep(.05, .4, px)); f0 = .02;
  } else if (k == 14) {  // building plot: laterite
    a = vec3(.155, .092, .052); b = vec3(.27, .185, .115);
    own = n.r; tone = vec2(.92, 0.); grain = .4; wear = vec2(.3, .2);
  } else if (k <= 16) {
    a = b = k == 15 ? vec3(.045, .16, .075) : vec3(.05, .12, .24);
    tone = vec2(.95, .35); grain = 0.; wear = vec2(.2, 0.); ro = .7;
  } else if (k == 17) {  // temple yard
    a = vec3(.45, .42, .37); b = vec3(.54, .51, .46);
    size = vec2(.5); dark = .38; tone = vec2(.94, .4); grain = 0.; wear = vec2(.32, 0.);
  } else if (k == 18) {  // garden path: interlocking blocks
    a = vec3(.25, .155, .115); b = vec3(.33, .23, .17);
    size = vec2(.2, .1); shift = .5; w = .007; dark = .45; tone = vec2(.93, .45); grain = 0.; wear = vec2(.35, 0.);
  } else if (k == 19) {  // pool
    a = vec3(.035, .30, .36); b = a + vec3(.10, .22, .22);
    own = smoothstep(.10, .0, abs(m.g - q.r)); size = vec2(.15); dark = .2; tone = vec2(1., 0.); grain = 0.; wear = vec2(0.); bump = .11; ro = .05;
  } else if (k <= 21) {  // kerbs, painted or bare; vS = metres along, paint
    a = vec3(.37, .36, .335);
    if (vS.y > .5 && vS.y < 2.5) a = mix(a * .8, mix(vS.y < 1.5 ? vec3(.50, .022, .020) : vec3(.66, .40, .02), vec3(.66, .655, .63), pulse(vS.x / 2., 0., .5, px / 2.)), smoothstep(.70, .56, q.g * .7 + .3 * m.b) * .92);
    a *= mix(.62, 1., smoothstep(.0, .10, P.y + step(.5, N.y)));  // road dirt splashed on the face
    b = a; tone = vec2(.90, .4); grain = 0.; wear = vec2(.2); ro = .75;
  } else {  // concrete walls of bridges and banks
    a = vec3(.40, .39, .365); b = a;
    tone = vec2(.90, .5); grain = 0.; wear = vec2(.2, .3);
  }
  vec2 t = g / size, f = vec2(px) / size;
  t.x += shift * mod(floor(t.y), 2.);
  float r = own >= 0. ? own : mix(h21(floor(t) + 7.), .5, mix(.38, 1., smoothstep(.12, .6, px / size.x))),
        j = max(pulse(t.x, 0., w / size.x, f.x), pulse(t.y, 0., w / size.y, f.y));
  a = mix(a, b, r) * (tone.x + tone.y * (n.r - .4)) * (1. - dark * j) * (1. - wear.x * dirt - wear.y * stain) * (1. + grain * (mix(q.a, .5, smoothstep(0., soft, px)) - .5));
  // courses and inlays in a second stone
  vec3 z = k == 4 ? vec3(4.8, .125, .42) : k == 7 ? vec3(7.2, .083, .22) : k == 8 ? vec3(5.4, .03, .3) : vec3(1., 0., 1.);
  a *= mix(1., z.z, max(pulse(g.x / z.x, 0., z.y, px / z.x), k == 4 ? 0. : pulse(g.y / z.x, 0., z.y, px / z.x)));
  N = normalize(N + vec3(q.r - .5, 0., q.b - .5) * bump);
  vec4 L = lamplight(P.xz);
  L.rgb *= 1. + smoothstep(450., 1400., d) * (k == 0 ? 4.5 : k < 4 ? 2. : .5);  // from the air the avenues are lines of light
  gGlow = .22;
  gLoc = .3;
  gl_FragColor = vec4(lit(a, N, P, ro, 0., f0, L.a) + nightGround(a, P, N, ro, L), 1.);
}
`;
export const HERO_FS = LAMPLIGHT + (WIN ? HERO_SLIM : HERO_FULL);
// Paint, tar and dirt laid over the ground: ribbons that never get thinner than a pixel, and flat stamps.
// aN = sideways direction and half width (0 for stamps); aR = side or u, metres along or v, kind, detail
export const MARK_VS = `
attribute vec3 aN;
attribute vec4 aR;
uniform vec3 uCam;
uniform float uPxl;  // size of a pixel at one metre
varying vec3 vP;
varying vec4 vR;
flat varying vec3 vM;
void main() {
  vec3 p = position;
  float d = length(p - uCam), hw = aN.z, px = d * uPxl;
  float w = hw > 0. ? max(hw + px * .75, px) : 0.;
  p.xz += aN.xy * w * aR.x * step(1e-4, hw);
  vR = vec4(hw > 0. ? aR.x * w : aR.x, aR.y, hw, px);
  vM = vec3(aR.zw, hw);
  p.y += .006 + d * .00012;
  vP = p;
  gl_Position = projectionMatrix * viewMatrix * vec4(p, 1.);
}
`;
export const MARK_FS =
  LAMPLIGHT +
  `
uniform sampler2D tMark;
varying vec3 vP;
varying vec4 vR;
flat varying vec3 vM;
void main() {
  float px = max(length(dFdx(vP.xz)), length(dFdy(vP.xz))) * .8 + 1e-3, d = length(uCam - vP);
  float hw = vM.z, al = 1., ro = .7, u = vR.x, s = vR.y;
  int k = int(vM.x + .5);
  vec4 n = ns(vP.xz * .13), q = ns(vP.xz * .83);
  vec3 a = vec3(.66, .655, .63);
  float wear = mix(1., smoothstep(.76, .52, n.g * .55 + q.g * .45), .85);  // paint rubbed away by tyres
  if (hw > 0.) al = clamp((hw - abs(u)) / px + .5, 0., 1.) * min(1., 2. * hw / px);
  if (k == 0 || k == 5) al *= wear;
  else if (k == 1) al *= wear * pulse(s / 6., 0., .34, px / 6.);
  else if (k == 2 || k == 3) {
    a = vec3(.62, .40, .03);
    al *= wear;
  } else if (k == 4) al *= pulse(s / 1., .0, .5, px) * mix(wear, 1., .35);
  else if (k == 6 || k == 7) al = texture2D(tMark, vR.xy).r * wear;
  else if (k == 8) {
    a = vec3(.64, .42, .03);
    vec2 h = vec2(vP.x + vP.z, vP.x - vP.z) * .70711 / 2.1;
    al = max(pulse(h.x, 0., .085, px / 2.1), pulse(h.y, 0., .085, px / 2.1)) * wear;
  } else if (k == 9) {  // yellow guide tiles for the blind
    float j = pulse(s / .3, 0., .05, px / .3), b = pulse(u / .075, .25, .75, px / .075);
    a = vec3(.60, .40, .05) * (.72 + .4 * n.r) * (1. - .4 * j) * mix(1., .8 + .35 * b, smoothstep(.03, .01, px));
    a *= 1. - .4 * smoothstep(.55, .8, n.g);
    al *= .95;
  } else if (k == 10) {  // parking bays, 2.5 m each
    float l = pulse(s / 2.5, 0., .044, px / 2.5), b = smoothstep(.055 + px, .055, abs(u - hw + .06)) * min(1., .11 / px);
    al = max(l, b) * step(abs(u), hw) * wear;
  } else if (k == 11) {  // two dark, polished tracks per lane, and oil between them
    float lw = (hw * 2. - .8) / vM.y, x = (u + hw - .4) / lw, f = fract(x);
    float t = exp(-pow((abs(f - .5) * lw - .78) / .24, 2.)), o = exp(-pow((f - .5) * lw / .22, 2.));
    al = (t * .30 + o * .16) * (.4 + 1.1 * n.r) * step(0., x) * step(x, vM.y) * (1. - smoothstep(.6, 2., px / lw * 3.) * .5);
    a = vec3(0.);
    ro = .25;
  } else if (k == 12) {  // a trench cut and filled again; vM.y = tone
    vec2 e = min(vR.xy, vec2(1.) - vR.xy) / max(vec2(length(vec2(dFdx(vR.x), dFdy(vR.x))), length(vec2(dFdx(vR.y), dFdy(vR.y)))), vec2(1e-5));
    float in_ = clamp(min(e.x, e.y), 0., 1.);
    float tar = 1. - smoothstep(0., .07, min(min(vR.x, 1. - vR.x) * fract(vM.y) * 100., min(vR.y, 1. - vR.y) * 2.5));
    a = mix(vec3(.040, .040, .043), vec3(.115, .112, .106), floor(vM.y) / 8.) * (.7 + .6 * q.a);
    a = mix(a, vec3(.022), tar * .8);
    al = in_ * .92;
  } else if (k == 13) {  // iron covers and drain grates
    vec4 t = texture2D(tMark, vR.xy);
    al = t.r;
    a = mix(vec3(.030, .029, .028), vec3(.19, .18, .165), t.g) * (.7 + .5 * n.r);
    ro = .5;
  } else if (k == 14) {  // seams run with tar
    a = vec3(.018);
    al *= .75 * smoothstep(.30, .45, n.r + .25 * q.g);
  } else if (k == 15) {  // dust and wet leaves along the kerb
    a = vec3(.055, .046, .034) * (.6 + .8 * q.r);
    al = smoothstep(-hw, hw, u) * (.25 + .6 * n.g) * .85;
    al *= al;
  } else if (k == 16) {  // drips and spills
    float r = length(vR.xy * 2. - 1.) + (n.r - .5) * .7 + (q.g - .5) * .3;
    a = vec3(.012);
    al = smoothstep(.95, .25, r) * vM.y;
  } else if (k == 17) a = vec3(.72, .71, .68);
  else if (k == 18) {  // rubber speed hump: yellow and black blocks across a driveway
    a = mix(vec3(.028), vec3(.60, .38, .03), pulse(s / .9, 0., .5, px / .9)) * (.7 + .5 * n.r) * (1. - .45 * smoothstep(.5, .75, q.g));
    a *= .75 + .45 * smoothstep(-.28, .1, u);  // its slope catches the light on one side
    ro = .85;
  }
  al = clamp(al, 0., 1.);
  if (al < .004) discard;
  vec3 c = vec3(0.);
  if (k == 11) {  // the tracks are polished: they are what catches the lamps
    vec3 g = nightGround(a, vP, vec3(0., 1., 0.), ro, vec4(0.));
    c = g * 1.6;
  } else if (max(a.r, a.g) > 0.) {
    vec4 L = lamplight(vP.xz);
    gGlow = .22;
  gLoc = .3;
    c = lit(a, vec3(0., 1., 0.), vP, ro, 0., .04, L.a) + nightGround(a, vP, vec3(0., 1., 0.), ro, L);
  }
  gl_FragColor = vec4(c * al, al);
}
`;

// Walls and gates between the lots. aG = metres along, metres up, style: 0 rendered wall, 1 steel fence on a low wall, 2 sheet gate
export const WALL_VS = `
attribute vec3 aG;
varying vec3 vP, vN;
varying vec2 vS;
flat varying float vKd;
void main() {
  vP = position;
  vN = normal;
  vS = aG.xy;
  vKd = aG.z;
  gl_Position = projectionMatrix * viewMatrix * vec4(position, 1.);
}
`;
// what of the fence is air
const BARS = `
float gap(vec2 s, float px) {
  if (vKd < .5 || vKd > 1.5 || s.y < .62) return 0.;
  float bar = pulse(s.x / .13, 0., .17, px / .13), rail = max(step(abs(s.y - .76), .025), step(abs(s.y - 1.72), .025));
  return 1. - max(max(bar, rail), pulse(s.x / 2.6 + .02, 0., .04, px / 2.6));
}
`;
export const WALL_FS =
  LAMPLIGHT +
  `
varying vec3 vP, vN;
varying vec2 vS;
flat varying float vKd;
` +
  BARS +
  `
void main() {
  vec3 P = vP, N = normalize(vN);
  float px = max(length(dFdx(vS)), length(dFdy(vS))) + 1e-4, ro = .85, me = 0.;
  float g = gap(vS, px);
  if (g > .35 + .3 * ign()) discard;
  if (dot(N, uCam - P) < 0.) N = -N;
  vec2 lot = floor(P.xz / 38.);
  float t = h21(lot + vKd * 3.1);
  vec4 n = ns(vec2(P.x + P.z, P.y) * .13), m = ns(vec2((P.x + P.z) * .9, P.y * .07)), q = ns(vec2(P.x - P.z, P.y) * .8);
  vec3 a;
  if (vKd > 1.5) {  // gate of ribbed sheet, on rollers
    a = t < .4 ? vec3(.20, .23, .25) : t < .7 ? vec3(.05, .13, .22) : vec3(.36, .37, .36);
    a *= .72 + .4 * pulse(vS.x / .16, 0., .5, px / .16);
    a = mix(a, vec3(.15, .065, .03), smoothstep(.60, .78, q.g * .6 + m.g * .4) * .7);
    ro = .5;
    me = .3;
  } else {
    bool steel = vKd > .5 && vS.y > .62;
    if (steel) {
      a = t < .5 ? vec3(.03, .032, .034) : t < .8 ? vec3(.035, .075, .05) : vec3(.34, .34, .32);
      ro = .5;
    } else {
      a = t < .30 ? vec3(.52, .50, .45) : t < .5 ? vec3(.44, .43, .41) : t < .66 ? vec3(.50, .43, .31) : t < .8 ? vec3(.33, .325, .31) : vec3(.40, .45, .43);
      float block = max(pulse(vS.x / .4, 0., .03, px / .4), pulse(vS.y / .2, 0., .06, px / .2)) * step(.66, t) * step(t, .8);
      a *= (.74 + .42 * n.r) * (1. - .35 * block);
      a *= 1. - .55 * smoothstep(.48, .74, m.g) * smoothstep(.2, 2.1, vS.y);  // rain streaks from the coping
      a = mix(a, a * vec3(.38, .42, .33), smoothstep(.55, .1, vS.y + .5 * (q.g - .5)) * .75);  // green and grey at the foot
      a = mix(a, vec3(.27, .26, .25), smoothstep(.72, .76, n.b) * .6);
    }
  }
  vec4 L = lamplight(P.xz);
  gGlow = .3;
  gl_FragColor = vec4(lit(a, N, P, ro, me, .04, min(L.a * 1.4, 1.) * mix(.6, 1., smoothstep(0., .9, vS.y))) + nightGround(a, P, N, ro, L), 1.);
}
`;
export const WALL_SHADE_FS =
  'varying vec2 vS;flat varying float vKd;void main(){if(vKd>.5&&vKd<1.5&&vS.y>.62&&fract(vS.x/.26)>.3)discard;gl_FragColor=vec4(1.);}';
