// Surfaces of the temple: porcelain mosaic, limewash, glazed roof tiles, gilding, lacquer, stone, lawns; and the floodlights after dark.
// One shader for the big meshes and for the instanced figures.
import { COMMON } from '../../glsl.js';
import { at, TURN, loc } from './site.js';
// what a facet is made of (Clay.ink(colour, kind, seed))
export const K = {
  lime: 0, // limewashed plaster
  mosaic: 1, // white plaster set with flowers of broken porcelain
  petal: 2, // row of lotus petals; seed over .5: hanging
  jewel: 3, // diamonds and rosettes between beaded borders
  saucer: 4, // row of whole saucers
  leaf: 5, // pointed leaves standing in tiers, on the corn-cob tops
  niche: 6, // row of arched niches (figures stand in them near the eye)
  giants: 7, // row of supporters (figures near the eye)
  pierced: 8, // parapet with openings
  gold: 9,
  tile: 10, // glazed roof tiles, seed: which border
  gable: 11, // carved and gilded on coloured glass
  lacquer: 12, // black lacquer with gold drawing: doors and shutters
  stone: 13,
  slabs: 14, // paving, seed: size
  lawn: 15,
  steps: 16, // stairs drawn on a ramp
  china: 17, // Chinese pan tiles
  glow: 18, // lamps
  paint: 19,
  figure: 20, // painted plaster dressed in porcelain chips
  wood: 21,
  metal: 22,
  cloth: 23,
  dark: 24, // rooms seen from outside
  bars: 25, // iron railings, see-through
  hedge: 26,
  column: 27, // white shaft with a gilded lotus top
  water: 28,
  rope: 29,
  shrine: 31, // back wall of the porches: coloured glass, gilded stars and halo, a lamp on the floor
  chip: 30, // one pointed piece of glazed china with a pale rim, as wide as its facet
}; // prettier-ignore
export const SKIN_VS = `
attribute vec4 aN, aC, aS;
attribute vec2 aW;
#ifdef INST
attribute vec4 iA, iB, iC;  // place and turn; size and seed; colour and height above the lamps
uniform vec4 uReach;        // reach in metres, share of it where shrinking starts, 1: sink into the wall behind, 0: into the ground; how far it sways
uniform float uTime;
uniform vec3 uEye;
#endif
varying vec3 vP, vN, vC;
varying vec4 vS;  // half width and height of the facet, metres above the floodlights, seed
varying vec2 vW;
varying float vA;
flat varying float vK;
void main() {
  vK = aS.z;
  vW = aW;
  vA = aN.w;
  vS = vec4(aS.xy, aS.w, aC.a);
  vC = aC.rgb * aC.rgb;
#ifdef INST
  float q = cos(iA.w), r = sin(iA.w), g = 1. - smoothstep(uReach.x * uReach.y, uReach.x, length(iA.xyz - uEye));
  vec3 p = position * iB.xyz, n = aN.xyz / max(abs(iB.xyz), vec3(1e-4));
  if (uReach.z > .5) p.z *= g; else p *= g;
  vP = vec3(p.x * q + p.z * r, p.y, -p.x * r + p.z * q) + iA.xyz;
  vN = vec3(n.x * q + n.z * r, n.y, -n.x * r + n.z * q);
  if (min(aC.r, min(aC.g, aC.b)) > .998) vC = iC.rgb * iC.rgb;
  else if (aC.r > .998 && aC.g < .002) {
    // pure magenta: a second colour, different on every copy; pure red: skin
    float h = fract(iB.w * 7.13);
    vC = aC.b > .5 ? .06 + .5 * pow(.5 + .5 * cos(6.283 * (h + vec3(0., .36, .62))), vec3(1.6)) : mix(vec3(.55, .33, .22), vec3(.26, .14, .085), h);
  }
  float sw = sin(uTime * .9 + iB.w * 41.) * uReach.w * p.y;
  vP += vec3(q, 0., -r) * sw;
  vS.z = iC.w > -900. ? iC.w + p.y : -1e3;
  vS.w = fract(vS.w + iB.w);
#else
  vP = position;
  vN = aN.xyz;
#endif
  gl_Position = projectionMatrix * viewMatrix * vec4(vP, 1.);
}
`;
const FS = `
varying vec3 vP, vN, vC;
varying vec4 vS;
varying vec2 vW;
varying float vA;
flat varying float vK;
uniform vec4 uBand;  // from which distance, over how many metres to appear; from which distance, over how many to go
uniform float uFig;  // reach of the figures that stand in niches and under ledges
#ifdef GROUND
uniform vec2 uPost[POSTS];  // lamp posts
#endif
// distance to a redented square in the temple's own frame
vec2 site(vec2 p) { p -= vec2(SITE_X, SITE_Z); return vec2(p.x * SITE_C - p.y * SITE_S, p.x * SITE_S + p.y * SITE_C); }
float cov(float sd, float w) { return clamp(sd / w + .5, 0., 1.); }
// glazes: celadon, cobalt, ochre, coral, aubergine, turquoise
vec3 glaze(float h) {
  return h < .24 ? vec3(.10, .27, .16) : h < .42 ? vec3(.09, .17, .43) : h < .58 ? vec3(.70, .44, .09) : h < .74 ? vec3(.62, .22, .17)
       : h < .84 ? vec3(.24, .09, .12) : vec3(.10, .32, .33);
}
const vec3 GLAZE = vec3(.34, .285, .23), WHITE = vec3(.82, .80, .74);
// ---- flowers set piece by piece in wet plaster ----
// distance from p to the rim of a flower of n petals, inside is positive
float rim(vec2 p, float R, float n, float h) {
  float f = fract((atan(p.y, p.x) / 6.28318 + h * 3.7) * n) - .5;
  return R * (.62 + .38 * sqrt(max(1. - 3.8 * f * f, 0.))) - length(p);
}
// four pointed leaves towards the corners of a cell of half-size s, from r0 to r1; q: along and across the leaf
float leaves(vec2 p, vec2 s, float r0, float r1, out vec2 q) {
  p = abs(p);
  vec2 g = normalize(s);
  q = vec2((dot(p, g) - r0) / (r1 - r0), p.y * g.x - p.x * g.y);
  return (r1 - r0) * .27 * sqrt(max(3.4 * q.x * (1. - q.x), 0.)) * (1.15 - .5 * q.x) - abs(q.y);
}
// the flower itself: petals cut from bowls, a second whorl of another colour, a boss. m: how much of the pixel it covers;
// t: slope of the glaze
vec3 flower(vec2 p, float R, float n, float h, float w, inout float m, inout vec2 t) {
  float r = length(p), a = atan(p.y, p.x) / 6.28318 + h * 3.7, s = a * n, i = floor(s), f = fract(s) - .5;
  float edge = R * (.62 + .38 * sqrt(max(1. - 3.8 * f * f, 0.))), q = r / max(edge, 1e-4), boss = R * .24;
  float hp = h11(mod(i, n) + floor(h * 97.)), s2 = a * n + .5, f2 = fract(s2) - .5, e2 = R * (.40 + .22 * sqrt(max(1. - 3.8 * f2 * f2, 0.)));
  vec2 u = p / (r + .004), v = vec2(-u.y, u.x);
  vec3 c = glaze(h) * (.86 + .34 * hp);
  // outer petals: colour deepest near the rim, a pale lip where the bowl was broken, one crack across
  vec3 k = mix(mix(WHITE, c, .35), c, smoothstep(.45, .78, q));
  k = mix(k, WHITE * .95, cov(R * .055 - (edge - r), w) * .8);
  float grout = min(cov((.5 - abs(f)) * 6.28318 / n * r - .010, w), cov(abs(r - R * (.70 + .14 * hp) - f * R * (hp - .5) * .8) - .003, w) * .5 + .5);
  // inner whorl
  float in2 = cov(e2 - r, w);
  vec3 c2 = h < .5 ? WHITE * 1.02 : glaze(fract(h * 2.7 + .37)) * 1.05 + .03;
  c2 = mix(c2, glaze(h) * .8, cov(R * .035 - abs(e2 * .72 - r), w));
  k = mix(k, c2, in2);
  grout = mix(grout, cov((.5 - abs(f2)) * 6.28318 / n * r - .006, w), in2);
  grout *= mix(1., .55 + .45 * cov(abs(e2 - r) - .006, w), cov(R * .3 - w, w));
  k = mix(vec3(.33, .31, .27), k, grout);
  float e = cov(edge - r, w), b = cov(boss - r, w);
  // every shard is a piece of a hollow bowl: it turns about its own axis
  float g1 = in2 > .5 ? f2 : f;
  t = mix(t, v * g1 * 1.25 + u * (in2 > .5 ? .5 * (r / e2 - .5) : 1.0 * (q - .72)) + (h22(vec2(i, h * 31.)) - .5) * .22, e * grout);
  k = mix(k, mix(glaze(fract(h * 5.3 + .31)) * 1.15 + .03, WHITE, cov(boss * .30 - abs(r - boss * .62), w)), b);
  t = mix(t, p / boss * .8, b);
  m = max(e, b);
  return k;
}
// what the flowers add up to from afar: soft dabs of celadon and rose that keep their size on the screen
vec3 dabs(vec2 p, float w, float s) {
  float k = log2(max(w * 5., .02)), i = floor(k), f = k - i;
  vec4 a = ns(p * exp2(-i) / 128. + s), b = ns(p * exp2(-i - 1.) / 128. + s), n = mix(a, b, f);
  float g = smoothstep(.36, .64, n.r), l = smoothstep(.34, .66, n.g);
  return mix(vec3(.91, .97, .88), vec3(1.10, 1., .92), g) * (.88 + .26 * l);
}
// curling gilded foliage; about -1 to 1, mirrored about x = 0
float scroll(vec2 p) {
  p.x = abs(p.x);
  vec2 c = floor(p) + .5, q = p - c;
  float s = mod(c.x + c.y, 2.) < .5 ? 1. : -1., r = length(q), a = atan(q.y, q.x) * s;
  return sin(a + 9.5 * r - 1.2 * c.y) * smoothstep(.72, .3, r) + .55 * sin(3. * a - 5. * r) * smoothstep(.2, .55, r);
}
void main() {
  vec3 Vd = uCam - vP;
  float d = length(Vd), dn = ign();
  if (uBand.y > 0. && d < uBand.x + uBand.y * dn) discard;
  if (uBand.w > 0. && d > uBand.z + uBand.w * dn) discard;
  vec3 V = Vd / d, N = normalize(vN), a = vC, e = vec3(0.);
  if (dot(N, V) < 0.) N = -N;
  int m = int(vK + .5);
  vec2 fw = vec2(length(vec2(dFdx(vW.x), dFdy(vW.x))), length(vec2(dFdx(vW.y), dFdy(vW.y)))) + 1e-5;
  float w = max(fw.x, fw.y), hw = max(vS.x, .01), bh = max(vS.y, .01), sd = vS.w, foot = vS.z, x = vW.x, y = vW.y;
  // level faces are laid out in world metres
  vec4 n = ns(vec2(vP.x + vP.z, vP.y) * .05), g = ns(vec2(vP.x - vP.z, vP.y) * .45);
  float nr = 1. - smoothstep(90., 320., d), ro = .8, me = 0., f0 = .04, ao = vA, lamp = 1.;
  vec2 t = vec2(0.);  // slope of the surface along x and y of the facet
  float gz = 0.;      // share of glazed porcelain in the pixel
  float grime = smoothstep(.50, .78, ns(vec2((vP.x + vP.z) * .42, vP.y * .035)).r);

  bool china = m <= 8 || m == 30;
  // where the light comes from as seen on the facet: china standing proud of the plaster throws its shadow the other way
  vec3 T0 = normalize(vec3(N.z, 1e-4, -N.x)), B0 = cross(N, T0) * sign(cross(N, T0).y + 1e-3);
  float sunny = max(dot(N, uSun), 0.);
  vec2 sl = mix(vec2(0., .9), vec2(dot(uSun, T0), dot(uSun, B0)) / max(sunny, .35), smoothstep(0., .25, sunny));
  sl = mix(sl, vec2(0., -1.3), uNight);
  sl *= min(1., 1.6 / (length(sl) + 1e-3));

  if (china) {
    // ---- plaster and porcelain ----
    vec3 lime = vC * vec3(.98, .955, .91) * (.92 + .16 * n.r) * (1. - .08 * smoothstep(.5, .8, g.g));
    // crushed white china pressed into the plaster between the flowers
    vec2 cq = vW / .062, ci = floor(cq + .22 * vec2(sin(floor(cq.y) * 2.3), sin(floor(cq.x) * 1.7)));
    float ch = h21(ci + sd * 91.), cf = 1. - smoothstep(.014, .045, w);
    vec3 bed = lime * (1. + (.16 * (ch - .5)) * cf);
    t += (h22(ci + 3.) - .5) * .13 * cf;
    gz = .35;
    a = bed;
    if (m > 1) t *= .35;
    if (m == 0) {
      a = lime * (1. - .30 * grime * (1. - abs(N.y)));
      a *= 1. - .30 * smoothstep(.6, .95, N.y) * smoothstep(.40, .62, g.r);  // rain and soot lie on the ledges
      t *= .15;
      gz = 0.;
    } else if (m == 1) {
      // flowers with their leaves on a trellis, whole numbers of them to a facet; small saucers where the cells meet
      float kind = step(.5, sd), s0 = mix(.60, .50, kind);
      vec2 c = max(floor(vec2(2. * hw, bh) / s0 + .5), 1.), s = vec2(2. * hw, bh) / c, q = vec2(x + hw, y) / s, i = floor(q), p = (fract(q) - .5) * s;
      float o = mod(i.x + i.y, 2.), h = h21(i + floor(sd * 32.) * 7.), h2 = h21(i + 9.7), S = min(s.x, s.y);
      float R = S * (kind > .5 ? mix(.25, .40, o) : .33 + .05 * h2), n = o < .5 ? 8. : h2 < .5 ? 6. : 7., px = w / R, near = 1. - smoothstep(.55, 1.5, px);
      vec3 far = mix(bed, vec3(.55, .52, .44), .62) * dabs(vW + floor(sd * 32.) * 3.1, w, sd);
      a = far;
      gz = .4;
      if (near > 0.) {
        float r1 = length(s) * .5 - .035, k = 0.;
        vec2 lq, l0, t2 = t, e = abs(abs(p) - s * .5);
        // shadow and dark joint round everything that stands out
        vec2 ps = p + sl * .020;
        float up = max(max(rim(ps, R, n, h), leaves(ps, s, R * .80, r1, l0)), .052 - length(abs(abs(ps) - s * .5)));
        float lf = leaves(p, s, R * .80, r1, lq), sc = .052 - length(e), own = max(max(rim(p, R, n, h), lf), sc);
        bed *= mix(1., .50, cov(up, w + .010)) * mix(1., .62, smoothstep(-.030, 0., own));
        // leaves: two greens, a pale rib, halves folded against each other
        vec3 gr = mix(vec3(.08, .24, .12), vec3(.16, .33, .13), step(.55, h21(i * 2.3 + step(0., p))));
        gr = mix(gr * (.80 + .35 * step(0., lq.y)), WHITE * .85, cov(.0045 - abs(lq.y), w));
        float ml = cov(lf, w);
        a = mix(bed, gr, ml);
        t2 = mix(t2, vec2(sign(p.x) * .5, -sign(p.y) * .5) * sign(lq.y) * -.7, ml);
        // saucers at the crossings
        float ms = cov(sc, w), rs = length(e);
        vec3 su = mix(WHITE * 1.05, vec3(.08, .16, .44), cov(.009 - abs(rs - .035), w));
        su = mix(su, vec3(.62, .20, .14), cov(.015 - rs, w));
        a = mix(a, su, ms);
        t2 = mix(t2, -sign(abs(p) - s * .5) * sign(p) * e / .052 * .5, ms);
        vec3 fl = flower(p, R, n, h, w, k, t2);
        a = mix(a, fl, k);
        k = max(k, max(ml, ms));
        a = mix(far, a, near);
        t = mix(t, t2, near * k);
        gz = mix(.4, max(gz, k), near);
      }
    } else if (m == 2) {
      // lotus petals: a pointed leaf of white china with a painted heart, the tips of a second row between them
      float c = max(floor(2. * hw / clamp(bh * .72, .20, .55) + .5), 1.), s = 2. * hw / c, yy = sd > .5 ? bh - y : y, v = yy / bh;
      float q = (x + hw) / s, i = floor(q), f = (fract(q) - .5) * s, bk = (fract(q + .5) - .5) * s, h = mod(i + floor(sd * 8.), 2.), near = 1. - smoothstep(.22, .7, w / s);
      // half width of a petal: straight sides, shoulders, a tip
      #define PETAL(u) (s * .5 * min(1., sqrt(max(1.18 * (1. - (u)), 0.)) * (.80 + .34 * (u))))
      float D = min(PETAL(v) - abs(f), (1. - v) * bh * .9 + .004), Db = min(PETAL(min(v + .05, 1.)) - abs(bk), (.95 - v) * bh);
      vec3 c1 = h > .5 ? vec3(.07, .23, .12) : vec3(.06, .13, .34), c2 = h > .5 ? vec3(.58, .37, .10) : vec3(.50, .17, .12);
      float g1 = s * .10, g2 = s * .20, g3 = s * .30;
      vec3 pt = mix(WHITE * 1.04, c1, cov(D - g1, w));
      pt = mix(pt, WHITE * vec3(1., .96, .85), cov(D - g2, w));
      pt = mix(pt, c2, cov(D - g3, w) * cov(.70 * bh - yy, w));
      pt = mix(pt, vec3(.30, .28, .24), cov(.0035 - abs(D - g1), w) * .6);
      pt *= .90 + .18 * h11(i + sd * 57.);
      vec3 back = mix(vec3(.20, .24, .19), mix(c2, WHITE, .35) * .72, cov(Db, w));
      float body = cov(D, w), sh = cov(min(PETAL(v) - abs(f + sl.x * .03), (1. - v) * bh + .02), w + .02);
      back *= mix(1., .55, sh);
      a = mix(mix(bed, vec3(.48, .44, .38), .72) * mix(.70, 1.06, v) * dabs(vW, w, .3), mix(back, pt, body), near);
      // each one swells like a spoon
      t = mix(t * .3, vec2(f / s * 1.9, .5 * (v - .45) * (sd > .5 ? -1. : 1.)) + sign(f) * vec2(.5, 0.) * smoothstep(.03, 0., D), near);
      ao *= mix(1., mix(.66, 1., body), near) * mix(.86, 1., v);
      gz = .85;
    } else if (m == 3) {
      // diamonds and rosettes between beaded borders
      float b = min(.16 * bh, .09), c = max(floor(2. * hw / (bh * 1.05) + .5), 1.), s = 2. * hw / c, q = (x + hw) / s, i = floor(q), k = 0.;
      vec2 p = vec2((fract(q) - .5) * s, y - bh * .5);
      float o = mod(i, 2.), ed = min(y, bh - y), dm = .5 * min(s, bh - 2. * b) * 1.06 - (abs(p.x) + abs(p.y)), h = h21(vec2(mod(i, 2.), floor(sd * 8.)));
      vec3 in_ = mix(vec3(.085, .215, .135), WHITE, cov(dm, w));
      in_ = mix(in_, glaze(h), cov(dm - .05 * bh - .012, w));
      vec2 t2 = t;
      vec3 fl = flower(p, bh * .25, 6., fract(h * 7.), w, k, t2);
      in_ = mix(in_, fl, k);
      vec3 bd = mix(vec3(.70, .47, .13), WHITE, pulse(x / (b * 1.15), .1, .9, fw.x / b));
      float near = 1. - smoothstep(.12, .5, w / bh);
      bed = mix(bed, vec3(.34, .42, .32), .72) * dabs(vW, w, .6);
      // bevelled diamonds, and the border standing over them
      t2 += vec2(sign(p.x), sign(p.y)) * .45 * cov(.020 - abs(dm - .02), w) * (1. - k);
      in_ *= mix(1., .55, cov(b + .022 * max(sl.y, 0.) - (bh - y), w + .008)) * mix(1., .55, cov(b + .022 * max(-sl.y, 0.) - y, w + .008));
      a = mix(bed, mix(bd, in_, cov(ed - b, w)), near);
      t = mix(t, t2, near);
      gz = .9;
    } else if (m == 4) {
      // whole saucers side by side
      float c = max(floor(2. * hw / (bh * 1.02) + .5), 1.), s = 2. * hw / c, q = (x + hw) / s, i = floor(q), R = .47 * min(s, bh);
      vec2 p = vec2((fract(q) - .5) * s, y - bh * .5);
      float r = length(p), h = h21(vec2(i, floor(sd * 32.))), near = 1. - smoothstep(.15, .6, w / bh);
      vec3 k = mix(WHITE * 1.1, glaze(h), pulse(clamp(r / R, 0., .999), .56, .80, w / R));
      k = mix(k, glaze(fract(h * 3.3)), cov(R * .26 - r, w));
      a = mix(mix(bed, vec3(.46, .46, .42), .65) * dabs(vW, w, .1), mix(vec3(.10, .20, .14) * mix(1., .5, cov(R - length(p + sl * .02), w)), k, cov(R - r, w)), near);
      t += p / R * .6 * cov(R - r, w) * near;
      gz = .9;
    } else if (m == 5) {
      // pointed leaves, the bigger ones nested in outlines of colour
      float rows = max(floor(bh / 1.9 + .5), 1.), row = floor(min(y / bh, .999) * rows);
      bh /= rows;
      y -= row * bh;
      float c = max(floor(2. * hw / clamp(bh * .55, .28, .85) + .5), 1.), s = 2. * hw / c, q = (x + hw) / s + .5 * mod(row, 2.), i = floor(q), f = abs(fract(q) - .5) * s, v = y / bh;
      float H = s * .47 * sqrt(max(1. - pow(v, 2.2), 0.)) * (.86 + .14 * cos(v * 5.)), D = H - f, h = h21(vec2(i, floor(sd * 32.)));
      vec3 c1 = h < .5 ? vec3(.12, .31, .19) : h < .8 ? vec3(.66, .44, .12) : vec3(.12, .20, .42);
      vec3 k = mix(vec3(.36, .37, .32), WHITE, cov(D, w));
      k = mix(k, c1, cov(D - .05, w) * cov(.10 - D, w));
      k = mix(k, vec3(.62, .26, .19), cov(.035 - abs(f), w) * cov((.62 - v) * bh, w) * cov((v - .1) * bh, w));
      k = mix(k, vec3(.72, .50, .14), cov(.06 - length(vec2(f - s * .16, y - bh * .26)), w));
      float near = 1. - smoothstep(.14, .5, w / s);
      a = mix(mix(bed, vec3(.50, .47, .39), .62) * mix(.52, 1.12, smoothstep(.0, .75, v)) * dabs(vW, w, .8), mix(bed, k, .85), near);
      t += vec2(sign(fract(q) - .5) * .5 * smoothstep(.1, 0., D), -.1) * near;
      ao *= mix(1., mix(.66, 1., cov(D, w)), near);
      gz = .7;
    } else if (m == 6 || m == 7) {
      // a row of niches or of supporters. Within reach of the figures only the wall behind them is drawn
      bool nic = m == 6;
      float c = max(floor(2. * hw / (nic ? 1.15 : 1.12) + .5), 1.), s = 2. * hw / c, q = (x + hw) / s, i = floor(q), f = (fract(q) - .5) * s, af = abs(f), v = y / bh;
      float arch = nic ? min(s * .36, .40) : s * .5;
      float D = min(arch * sqrt(clamp(1. - pow(max(v - .50, 0.) / .42, 1.6), 0., 1.)) - af, y - .10 * bh), op = nic ? cov(D, w) : 1.;
      float fig = uFig <= 0. ? 1. : smoothstep(uFig * .74, uFig, d), h = h21(vec2(i, floor(sd * 32.))), near = 1. - smoothstep(.10, .42, w / s);
      vec3 hole = nic ? mix(vec3(.05, .14, .11), vec3(.05, .09, .20), step(.5, h)) : vec3(.52, .50, .44) * (.8 + .3 * n.r);
      if (nic) {
        // glass behind the figure, lighter round her, with gilded stars
        vec2 st = vec2(f, y) / .11;
        st.x += .5 * mod(floor(st.y), 2.);
        hole *= 1.5 - 1.1 * smoothstep(.1, .5, length(vec2(f, (y - bh * .55) * .7)));
        hole = mix(hole, vec3(.62, .42, .12), cov(.013 - length(fract(st) - .5) * .11, w) * .8);
      }
      // the stand-in: head, shoulders, raised arms, bent knees
      vec2 p = vec2(af, y - .5 * bh) / bh;
      float body = max(max(.075 - length(p - vec2(0., .22)), .105 - length((p - vec2(0., .03)) * vec2(1., .72))), nic ? .085 - length((p - vec2(.05, -.20)) * vec2(1., .8)) : .055 - abs(p.x - .16 - .10 * cos(p.y * 9.)));
      vec3 skin = nic ? mix(vec3(.62, .58, .50), vec3(.70, .47, .14), h) : mix(glaze(fract(h * 3.)) * .8 + .08, WHITE * .85, step(.55, h));
      hole = mix(hole, skin, cov(body * bh, w) * fig * .85);
      vec3 frame = mix(WHITE, vec3(.13, .30, .19), cov(.035 - abs(D + .055), w));
      vec3 k = nic ? mix(frame, hole, op) : hole;
      a = mix((nic ? vec3(.27, .29, .27) : vec3(.29, .25, .24)) * dabs(vW, w, .45), k, near);
      ao *= nic ? mix(1., .65, op * near) : mix(.95, .80, near);
      gz = .6 * (1. - op);
      if (!nic) t *= .4;
    } else if (m == 30) {
      float D = (hw * (1. - y / bh) - abs(x)) * bh / length(vec2(hw, bh));
      a = mix(WHITE, vC * (.75 + .5 * ch), cov(D - .13 * hw - .004, w));
      a = mix(a, WHITE * .92, cov(D - .32 * hw, w));
      a = mix(a, vC * vec3(1.15, .85, .8), cov(D - .42 * hw, w));
      // from afar the colours sink into the plaster
      a = mix(a, vec3(.60, .56, .46) * mix(vec3(1.), vC / max(max(vC.r, vC.g), vC.b), .35), smoothstep(.25, 1.1, w / hw) * .75);
      t = vec2(x / hw * .9, .1);
      gz = .95;
    } else {
      // openings between posts, glazed green blocks in them
      float c = max(floor(2. * hw / .62 + .5), 1.), s = 2. * hw / c, f = (fract((x + hw) / s) - .5) * s, yy = y - bh * .48;
      float D = min(s * .30 - abs(f), bh * .22 - abs(yy)), star = .075 - abs(abs(f) - abs(yy)) * .75, near = 1. - smoothstep(.12, .45, w / s);
      if (D > 0. && star < 0. && w < s * .16 && d < 260.) discard;
      vec3 k = mix(lime, vec3(.08, .27, .17), cov(D, w));
      k = mix(k, vec3(.70, .48, .14), cov(.05 - length(vec2(f, yy)), w));
      k = mix(k, vec3(.12, .20, .42), cov(.018 - abs(D + .06), w));
      a = mix(lime * vec3(.80, .86, .80), k, near);
      gz = .3;
    }
    if (foot > -900.) {
      // forty monsoons: grey runs under the ledges, damp and dust creeping up from every floor, soot in the folds
      float wall = 1. - abs(N.y), run = ns(vec2((vP.x * T0.x + vP.z * T0.z) * .55 + 3.1, vP.y * .021)).g, sp = ns(vec2(vP.x + vP.z, vP.y) * .16 + 7.).r;
      float dirt = smoothstep(.50, .80, run) * (.4 + .6 * sp) * .42 + smoothstep(.75, .0, max(foot, 0.)) * (.25 + .5 * sp) * .55 + smoothstep(.75, .35, ao) * .22;
      a *= mix(vec3(1.), vec3(.56, .54, .49), clamp(dirt * wall, 0., .8));
    }
    if (m > 0) {
      // chips catch the light one by one; from afar what is left is a soft sheen
      float cl = 1. - smoothstep(.02, .09, w);
      ro = mix(.55, .20, gz * cl);
      f0 = mix(.04, .055, gz);
      a *= (.90 + .16 * n.r) * (1. - .22 * grime * (1. - abs(N.y)));
      a *= 1. - .28 * smoothstep(.6, .95, N.y) * g.r;
      a *= 1. - .16 * smoothstep(120., 500., d);  // joints and small shadows no longer seen one by one still make it greyer
      t *= cl;
    }
  } else if (m == 9) {
    // gold leaf over carving, warmer in the hollows; long boards carry a running row of flame leaves between beads
    float s = ns(vW * 2.3).r, cut = 0.;
    if (hw > .5 && bh > .1 && bh < 1.2) {
      float L = clamp(bh * .62, .10, .34), q = x / L, f = (fract(q) - .5) * L, v = (y - bh * .16) / (bh * .68);
      float D = min(L * .46 * sqrt(max(1. - pow(clamp(v, 0., 1.), 2.), 0.)) - abs(f + .16 * L * sin(v * 3.)), min(v, 1. - v) * bh * .68), nr2 = 1. - smoothstep(.15, .5, w / L);
      float bead = min(y, bh - y) - bh * .10;
      cut = max(1. - smoothstep(0., .016 + w, abs(D - .012)), 1. - smoothstep(0., .008 + w, abs(bead))) * nr2;
      cut = max(cut, cov(-D, w) * step(0., bead) * .75 * nr2);
      t += vec2(f / L * 1.4, .2) * cov(D, w) * nr2;
    }
    a = vec3(1., .63, .21) * (.80 + .30 * g.r) * mix(vec3(1.), vec3(.62, .30, .16), cut * .8) * mix(1., .80, grime);
    me = mix(.90, .55, cut);
    ro = .30 + .14 * s + .2 * cut;
    t += (vec2(s, ns(vW * 2.3 + .31).g) - .5) * .22 * nr;
    ao *= 1. - .4 * cut;
  } else if (m == 10) {
    // glazed tiles in rows, a border of another colour round every roof plane
    int k = int(sd * 8. + .02);
    vec3 rim = k == 5 ? vec3(.40, .36, .22) : k == 0 ? vec3(.035, .16, .075) : k == 1 ? vec3(.50, .15, .025) : k == 2 ? vec3(.55, .31, .05) : k == 3 ? vec3(.03, .07, .20) : vec3(.30, .06, .03);
    vec3 rim2 = k == 5 ? vec3(.05, .05, .035) : k == 1 ? vec3(.035, .16, .075) : vec3(.52, .25, .04);
    float ed = min(min(hw - abs(x), y), bh - y), B = min(.80, bh * .17), in_ = cov(ed - B, w), ln = cov(ed - B * .62, w) * (1. - in_);
    vec3 fld = vC;
    vec2 q = vec2(x / .17, y / .21);
    float row = floor(q.y);
    q.x += .5 * mod(row, 2.);
    float h = h21(vec2(floor(q.x), row)), tl = 1. - smoothstep(.35, 1.1, max(fw.x / .17, fw.y / .21)), fx = fract(q.x) - .5, fy = fract(q.y);
    float lap = pulse(q.y, 0., .13, fw.y / .21) + .55 * pulse(q.x, .93, 1., fw.x / .17);
    a = mix(mix(rim, rim2, ln), fld, in_);
    a *= 1. + (h - .5) * .55 * tl;
        a *= (1. - .34 * min(lap, 1.)) * (.80 + .36 * n.r) * (1. - .25 * smoothstep(.55, .8, g.r));
    a = mix(a, dot(a, vec3(.35, .55, .10)) * vec3(1.18, 1., .84), .20 + .18 * smoothstep(.45, .75, g.g));  // forty years of sun and rain
    t = vec2(fx * .35, (.5 - fy) * .16) * tl;
    ro = .56;
    f0 = .035;
    lamp = .55;
  } else if (m == 11) {
    // pediment: gilded scrolls on dark glass, a framed medallion in the middle
    float s = clamp(bh * .16, .26, .62);
    vec2 p = vec2(x, y) / s;
    float W = w / s, v = scroll(p + vec2(0., .3)), c = smoothstep(-.05 - W * 3., .12 + W * 3., v), ex = 1. - smoothstep(.25, .8, W);
    vec2 o = vec2(x, y - bh * .30) / (bh * .17);
    float r = length(o * vec2(1., .82)), md = cov((1. - r) * bh * .17, w);
    c = mix(c, max(smoothstep(.55, .40, abs(o.x) + .35 * abs(o.y + .1)), pulse(clamp(r, 0., .999), .82, 1., w / (bh * .17))), md);
    c = mix(.56, c, ex);
    vec3 glass = vC * (.6 + .8 * h21(floor(vW / .07)) * nr);
    a = mix(glass, vec3(1., .62, .20) * (.7 + .4 * g.r), c);
    me = .85 * c;
    ro = mix(.16, .36, c);
    f0 = .06;
    t = vec2(dFdx(v) / fw.x, dFdy(v) / fw.y) * .05 * ex * step(w, .1);
    lamp = 1.5;
  } else if (m == 12) {
    // lacquer with gold drawing, framed panels
    float P = max(floor(bh / 1.1 + .5), 1.), ph = bh / P, yy = (fract(y / ph) - .5) * ph, side = hw > .4 ? abs(abs(x) - hw * .5) : abs(x), wd = hw > .4 ? hw * .5 : hw;
    float D = min(wd - side, ph * .5 - abs(yy)), W = w / .22;
    float c = smoothstep(.0 - W * 2., .15 + W * 2., scroll(vec2(side, yy + floor(y / ph)) / .22 + .5)), ex = 1. - smoothstep(.2, .7, W);
    c = mix(.42, c, ex) * cov(D - .09, w);
    c = max(c, cov(.012 - abs(D - .055), w));
    a = mix(vC, vec3(.86, .52, .16) * .9, c);
    me = .75 * c;
    ro = mix(.22, .40, c);
    f0 = .05;
  } else if (m == 13) {
    vec4 q = ns(vec2(vP.x + vP.z, vP.y + vP.z * .3) * 1.3);
    a *= (.66 + .30 * n.r + .40 * (q.a - .5) * nr + .30 * g.g) * (1. - .28 * grime);
    a = mix(a, a * vec3(.80, .90, .72), smoothstep(.52, .7, g.r) * .6);
    ro = .78;
  } else if (m == 14) {
    // stone paving: seed under .25 big marble slabs, under .5 granite setts, over .5 brick-red tiles, over .75 river-front tiles
    vec2 s = sd < .25 ? vec2(1.2, .6) : sd < .5 ? vec2(.6, .3) : sd < .75 ? vec2(.40) : vec2(.8), q = vW / s;
    q.x += .5 * mod(floor(q.y), 2.) * step(sd, .5);
    float h = h21(floor(q)), fd = 1. - smoothstep(.25, .8, w / s.y);
    float j = min(pulse(q.x, 0., .022 / s.x, fw.x / s.x) + pulse(q.y, 0., .022 / s.y, fw.y / s.y), 1.);
    vec4 z = ns(vP.xz * .06), z2 = ns(vP.xz * .9);
    a *= (.66 + .36 * z.r) * (1. + (h - .5) * .30 * fd) * (1. - .45 * j) * (.9 + .2 * z2.a);
    a *= 1. - .30 * smoothstep(.52, .70, z.g);
    ro = .62;
  } else if (m == 15) {
    vec4 z = ns(vP.xz * .031), z2 = ns(vP.xz * .7), z3 = ns(vP.xz * 5.3);
    float bl = nr * (1. - smoothstep(.012, .05, w));  // blades, while a pixel can hold them
    float mow = pulse(vW.x / 3.2, 0., .5, fw.x / 3.2);
    a *= vec3(.94, .84, .92) * (.54 + .50 * z.r + .30 * (z2.r - .5)) * (.93 + .14 * mow) * (1. + 1.1 * (z3.a - .5) * bl);
    a = mix(a, vec3(.21, .17, .075) * (.7 + .5 * z2.g), .55 * smoothstep(.55, .74, z.g));
    N = normalize(N + (vec3(z3.r, .5, z3.g) - .5) * 1.4 * bl);
    ro = .9;
    lamp = .5;
  } else if (m == 16) {
    float s = pulse(y / .34, 0., .42, fw.y / .34);
    a *= (.80 + .24 * n.r) * mix(1., .55, s);
    N = normalize(mix(N, s > .5 ? vec3(N.x, 0., N.z) : vec3(0., 1., 0.), .5));
  } else if (m == 17) {
    float r = x / .24, tl = 1. - smoothstep(.3, .9, fw.x / .24), c = abs(fract(r) - .5) * 2.;
    float rl = pulse(y / .28, 0., .10, fw.y / .28);
    a *= (.66 + .50 * n.r) * mix(1., mix(.55, 1.25, smoothstep(.25, .75, c)), tl) * (1. - .25 * rl) * (1. + (h21(floor(vec2(r + .5, y / .28))) - .5) * .5 * tl);
    t = vec2((fract(r) - .5) * 1.6, 0.) * tl;
    ro = .34;
    f0 = .06;
  } else if (m == 18) {
    e = a * (uNight * 2.6 + .02);
  } else if (m == 19) {
    a *= .86 + .22 * n.r;
    ro = .45;
    f0 = .05;
    if (hw > 1.5 && vC.r > 3. * vC.g) {
      // red walls and ceilings are stencilled with gold: flowers in a diamond lattice
      vec2 q = (abs(N.y) > .5 ? vP.xz : vW) / .46, p = fract(vec2(q.x + q.y, q.x - q.y) * .5) - .5, u = vec2(p.x + p.y, p.x - p.y) * .46;
      float r = length(u), k = max(cov(.075 + .030 * cos(atan(u.y, u.x) * 4.) - r, w), cov(.012 - abs(.5 - max(abs(p.x), abs(p.y))) * .46, w) * .7);
      k = mix(.12, k, 1. - smoothstep(.05, .16, w)) * (.75 + .4 * g.r);
      a = mix(a, vec3(.88, .55, .17), k);
      me = .7 * k;
    }
  } else if (m == 20) {
    // armour and costume: chips in rows, a gilded thread between them
    vec2 q = vW / vec2(.075, .062);
    q.x += .5 * mod(floor(q.y), 2.);
    float h = h21(floor(q) + floor(sd * 60.)), k = 1. - smoothstep(.014, .05, w);
    float j = min(pulse(q.x, 0., .12, fw.x / .075) + pulse(q.y, 0., .14, fw.y / .062), 1.);
    vec3 c = h < .52 ? vC : h < .74 ? WHITE * .95 : h < .87 ? vec3(.74, .47, .11) : glaze(fract(h * 17.));
    a = mix(vC * .72 + vec3(.085, .075, .055), mix(c, vec3(.34, .31, .25), j * .7), k);
    t = (fract(q) - .5) * .7 * k + (h22(floor(q)) - .5) * .4 * k;
    ro = mix(.45, .20, k);
    f0 = .055;
  } else if (m == 21) {
    float pl = x / .16;
    a *= (.70 + .45 * ns(vec2(pl * .13, y * .06)).r) * (1. - .5 * pulse(pl, 0., .07, fw.x / .16)) * (1. + .3 * (h11(floor(pl)) - .5));
    ro = .6;
  } else if (m == 22) {
    ro = .42; f0 = .10;
    a *= .82 + .28 * n.r;
  } else if (m == 23) {
    a *= .85 + .25 * n.r;
    a = mix(a, vec3(.70, .67, .60), .75 * step(.75, sd) * pulse(x / 1.1, 0., .5, fw.x / 1.1));
    e = a * uNight * .10;
  } else if (m == 24) {
    // a room behind the opening: follow the line of sight to its floor, walls or back. Seed over .5: a gilded image sits at the
    // far end among candles; under it: a passage with the next yard beyond
    vec3 T = T0, r = vec3(dot(-V, T), -V.y, max(dot(V, N), .02));
    float D = sd > .5 ? 7. : 5., wide = hw * (sd > .5 ? 2.6 : 1.7), tb = D / r.z, ts = (wide - x * sign(r.x)) / max(abs(r.x), 1e-3), th = (r.y < 0. ? y : bh * 1.25 - y) / max(abs(r.y), 1e-3), h = min(tb, min(ts, th));
    vec3 p = vec3(x, y, 0.) + r * h, wall = vec3(.22, .05, .03) * (.55 + .7 * pulse(p.z / 1.1, .12, .88, .03)) + vec3(.16, .09, .02) * pulse(p.y / .34 + .5 * floor(p.z / .34), .35, .65, .06);
    float back = step(tb, min(ts, th));
    vec3 c = th < min(tb, ts) ? (r.y < 0. ? vec3(.25, .10, .07) * (.8 + .3 * pulse(p.z / .5, 0., .9, .06)) : vec3(.14, .03, .02)) : wall;
    float day = .60 * exp(-p.z * .5) + .07;
    vec3 warm = vec3(1., .60, .24);
    e = c * ((uSkyCol * .8 + uGndCol) * day + warm * (.10 + uNight * .5) * exp(-.55 * abs(p.z - D + 1.)));
    if (sd > .5) {
      // seated on a stepped throne: lap, shoulders, head, flame
      vec2 u = vec2(abs(p.x), p.y) / (bh * .30);
      float im = max(max(.10 - length((u - vec2(.0, 1.34)) * vec2(.32, 1.)) * .55, .17 - length((u - vec2(0., 1.72)) * vec2(.62, .52)) * .55), .115 - length(u - vec2(0., 2.18)));
      im = max(im, .10 - max(u.x * 1.6, abs(u.y - 2.36)));
      float throne = min(1.26 - u.y, .95 - .28 * floor(u.y * 3.2) / 3.2 - u.x), aur = .62 - length((u - vec2(0., 1.9)) * vec2(1., .72));
      vec3 gl = warm * (uSkyCol.g * .35 + .10 + uNight * .65);
      e = mix(e, vec3(.40, .05, .03) * gl * (1.2 + .5 * u.y), back * smoothstep(0., .03, aur));
      e = mix(e, vec3(.75, .45, .12) * gl * (.6 + .6 * pulse(u.y * 6.4, 0., .7, .08)), back * smoothstep(0., .03, throne));
      e = mix(e, vec3(1., .66, .22) * gl * (.9 + 5. * max(im, 0.)) * 1.5, back * smoothstep(0., .02, im));
      e += warm * back * .9 * smoothstep(.07, .0, length(vec2(abs(u.x - .72), u.y - 1.32) * vec2(1., .6))) * (.5 + uNight);
    } else {
      float v = p.y / bh, door = back * (1. - smoothstep(.0, .06, abs(p.x) - hw * .62)) * (1. - smoothstep(.0, .06, p.y - bh * .74));
      vec3 yard = mix(mix(vec3(.30, .28, .25), vec3(.62, .60, .54), smoothstep(.22, .25, v)), vec3(.20, .07, .04), smoothstep(.46, .52, v));
      yard *= .75 + .25 * pulse(p.x / (hw * .5), .2, .8, .04) * step(.25, v);
      e = mix(e, yard * ((uSkyCol * .5 + uGndCol) * .6 + warm * uNight * (.12 + .5 * exp(-6. * abs(v - .2)))), door);
    }
    a = vec3(.01);
    ro = .8;
    ao *= .4;
    lamp = 0.;
  } else if (m == 25) {
    float al = max(pulse(x / .14 + .5, .42, .58, fw.x / .14), pulse(y / (bh * .82) + .06, 0., .05, fw.y / bh));
    al = max(al, cov(.045 - length(vec2((fract(x / .14 + .5) - .5) * .14, y - bh + .06)), w));
    if (al < dn * .98 + .01) discard;
    ro = .5;
  } else if (m == 26) {
    vec4 l = ns(vec2(vP.x + vP.y * .6, vP.z - vP.y * .4) * .9), l2 = ns(vec2(vP.x - vP.y, vP.z + vP.y) * 2.7);
    vec4 l3 = ns(vec2(vP.x * .8 + vP.z * .6, vP.z * .8 - vP.x * .6 + vP.y) * .31 + l.ba * .12);
    a *= (.40 + 1.7 * l.r * mix(l2.g, l3.g, .45)) * (.55 + .9 * l3.r);  // turned against each other, so that no tile shows
    a = mix(a, mix(vec3(.60, .10, .22), vec3(.75, .52, .10), step(.5, sd)), smoothstep(.64, .72, l2.b) * nr * step(.2, sd));
    N = normalize(N + (l2.rgb - .5) * 2. * nr);
    ro = .85;
    lamp = .5;
  } else if (m == 27) {
    // columns: white shaft with folded corners, a capital of long gilded petals over glass, pendants hanging from it
    float cap = min(.78, bh * .24), top = bh - y, c = max(floor(2. * hw / .15 + .5), 1.), s = 2. * hw / c, q = (x + hw) / s, i = floor(q), f = (fract(q) - .5) * s, v = 1. - top / cap;
    float px = 1. - smoothstep(.25, .8, w / s), fold = hw - .16 * hw - .02;
    a *= (.84 + .22 * n.r) * (1. - .16 * grime) * mix(1., .72, smoothstep(.5, .0, y) * g.r) * mix(1., .62, cov(.007 - abs(abs(x) - fold), w));
    float H = s * .5 * smoothstep(-.10, .42, v) * sqrt(max(1. - pow(max(v - .42, 0.) / .58, 2.), 0.)), D = H - abs(f);
    float in_ = mix(.72, cov(D, w), px), rib = cov(.008 - abs(f), w) * px, cp = cov(cap - top, w);
    vec3 glass = mix(vec3(.025, .07, .26), vec3(.03, .20, .10), mod(i, 2.)) + .10 * step(.93, h21(floor(vW / .02))) * nr;
    vec3 gold = vec3(1., .62, .21) * (.72 + .4 * g.r) * (1. - .45 * rib) * mix(.72, 1., smoothstep(0., .02, D));
    a = mix(a, mix(glass, gold, in_), cp);
    float z = top - cap, bead = cov(.028 - abs(z - .03), w), tooth = cov((.34 - z) * .30 - abs(f), w) * cov(z - .055, w);
    float gem = cov(.020 - abs(f) - .6 * abs(z - .14), w);
    a = mix(a, mix(gold, vec3(.42, .05, .04), gem), max(bead, tooth * px) * (1. - cp));
    me = max(cp * in_, max(bead, tooth * px) * (1. - gem)) * .8;
    ro = mix(.62, .34, max(cp, max(bead, tooth)));
    t = vec2(f / s * 1.3 * in_ * cp, 0.) * px;
  } else if (m == 31) {
    vec2 q = vec2(x, y) / .34;
    q.x += .5 * mod(floor(q.y), 2.);
    vec2 u = fract(q) - .5, c = vec2(x, y - bh * .60);
    float R = hw * .62, r = length(c), an = atan(c.x, c.y), star = cov(.050 + .022 * cos(atan(u.y, u.x) * 8.) - length(u) * .34, w);
    float ray = cov(R * (.88 + .12 * abs(cos(an * 12.))) - r, w), ring = cov(.05 - abs(r - R * .74), w);
    a = mix(vec3(.030, .13, .085), vec3(.035, .07, .21), ray) * (.8 + .5 * h21(floor(vW / .045)) * nr);
    float k = max(max(star * (1. - ray), ring), ray * (1. - cov(R * .80 - r, w)) + ray * pulse(an * 3.8197, .42, .58, w / R) * .6);
    a = mix(a, vec3(.95, .60, .19), k);
    me = .6 * k;
    ro = .45;
    // lamps at the feet of the god, and what daylight finds its way in
    e = a * (vec3(1., .66, .32) * smoothstep(.02, .60, uNight) * (2.6 * exp(-y / (bh * .38)) + .35) + (uSkyCol * .30 + uSunCol * max(uSun.y, 0.) * .05) * exp(-y / bh));
    lamp = 0.;
  } else if (m == 28) {
    t = (ns(vP.xz * .3 + uTime * .02).rg - .5) * .2;
    ro = .06;
  } else {
    a *= .8 + .4 * pulse((x + y) / .05, 0., .5, w / .05);
  }
  if (m == 14 || m == 15) gGlow = .3;
  float flood = smoothstep(.02, .60, uNight);
  vec3 T = normalize(vec3(N.z, 1e-4, -N.x)), B = cross(N, T);
  N = normalize(N + T * t.x + B * t.y * sign(B.y + 1e-3));
  ao = clamp(ao, 0., 1.);
  gVis = mix(.55, 1., smoothstep(.2, .8, ao));
  vec3 c = lit(a, N, vP, ro, me, f0, ao * (.6 + .4 * ao));
  if (m == 14 || m == 15 || m == 16) {
    // what the floodlights spill on the ground: round the platform, on it, and round the ordination hall
    vec2 s = site(vP.xz), q = abs(s), h = abs(s - vec2(HALL_X, HALL_Z)) - vec2(18.5, 9.8);
    float r = max(q.x, q.y), o = max(r - 28.2, 0.), c1 = max(max(q.x, q.y), (q.x + q.y) * .74) - 16.8, sat = max(abs(q.x - 21.6), abs(q.y - 21.6)) - 6.3;
    float gl = r > 28.2 ? .55 * exp(-o / 3.5) + .10 * exp(-o / 16.) : .75 * exp(-max(c1, 0.) / 2.4) + .55 * exp(-max(sat, 0.) / 1.8) + .16;
    gl += .30 * exp(-max(max(h.x, h.y), 0.) / 4.5);
    if (foot < -900.) e += a * vec3(1., .66, .32) * gl * 1.35 * flood * (.8 + .4 * n.g);
#ifdef GROUND
    float pl = 0.;
    for (int i = 0; i < POSTS; i++) { vec2 v = vP.xz - uPost[i]; pl += 1. / (1. + dot(v, v) * .10) / (1. + dot(v, v) * .012); }
    e += a * vec3(1., .70, .38) * pl * .62 * uNight;
#endif
  }
  // sunlit paving and ledges throw warm light back on the walls in shade
  if (china && foot > -900.) c += a * uSunCol * max(uSun.y, 0.) * .13 * (.55 + .45 * exp(-max(foot, 0.) / 5.)) * (1. - .6 * N.y) * ao;
  if (foot > -900.) {
    // floodlights at the foot of every tier: hard and pale just above the lamps, thinning and reddening upwards. A lamp every
    // three metres or so leaves its own pool; undersides catch most of it, folds and hollows stay dark. They come on at sunset
    float up = clamp(.62 - .62 * N.y, 0., 1.2), z = max(foot, 0.), pool = .5 + .5 * cos(dot(vP.xz, vec2(.9, 1.3)) * 1.7), fan = mix(.72, .28 + 1.35 * pool * pool, exp(-z * .26));
    float L = 2.7 * exp(-z / 1.6) * fan + .36 * exp(-z / 6.) * (.55 + .6 * fan) + .03;
    // big lamps out on the platform reach the cob and the trident, others in the court the four small prangs
    vec2 sq = abs(site(vP.xz));
    L += .30 * smoothstep(27., 38., vP.y) * (1. - .45 * smoothstep(40., 66., vP.y));
    L += .50 * smoothstep(13., 16., min(sq.x, sq.y)) * smoothstep(5., 11., vP.y) * (1. - .62 * smoothstep(12., 27., vP.y)) * smoothstep(33., 30., max(sq.x, sq.y));
    L *= up * lamp * flood;
    vec3 warm = mix(vec3(1., .45, .13), vec3(1., .77, .45), smoothstep(.05, 1.3, L));
    vec3 al = mix(a, a * vec3(1.08, .98, .86), me);
    e += al * warm * L * mix(.22, 1., ao * ao) * 1.2;
    // glints of the lamps on glazed china and gold
    vec3 Hl = normalize(V + normalize(N * .55 - vec3(0., 1., 0.)));
    e += warm * L * (.05 + 1.6 * pow(max(dot(N, Hl), 0.), 48.)) * max(gz, me) * step(.0, foot) * ao;
    e *= 1. + .9 * smoothstep(180., 480., d) + 3.2 * smoothstep(700., 2800., d);  // it stands out over the lights of the city
  }
  gl_FragColor = vec4(c + e, 1.);
}
`;
const [HX, HZ] = loc(-4609.4, -49.9),
  put = (n, x) => `#define ${n} (${x.toFixed(4)})\n`;
export const SKIN_FS =
  COMMON +
  put('SITE_X', at[0]) +
  put('SITE_Z', -at[1]) +
  put('SITE_C', Math.cos(TURN)) +
  put('SITE_S', Math.sin(TURN)) +
  put('HALL_X', HX) +
  put('HALL_Z', HZ) +
  FS;
