// Trees. Three weights of the same models (js/grow.js): full geometry near the eye, lighter geometry around it, and pictures of the full models
// taken from sixteen sides for everything further out. All three share one light model, so they cross-fade without a visible step.
// The blue code of a leaf texel: 0 to .2 wood, .25 to .6 leaf, .65 to 1 petal, dark to light.
const WIND = `
uniform float uRain, uTime;
uniform sampler2D tNoise;
// how far the air pushes a tree of height h at height y; stronger in rain and storm
vec3 sway(vec3 o, float y, float h, float s) {
  float A = mix(.22, 1.5, uRain), t = uTime;
  float g = textureLod(tNoise, o.xz * .0045 - vec2(t * .021, t * .012), 0.).r * 2. - .62;
  float k = pow(clamp(y / h, 0., 1.2), 1.6) * h * .013 * A;
  float a = g * 1.6 + .55 * sin(t * 1.25 + s * 40. + o.x * .05) + .28 * sin(t * 2.7 + s * 90.);
  return vec3(.83, 0., -.56) * a * k + vec3(.56, 0., .83) * .4 * sin(t * 1.7 + s * 70.) * k;
}`;
const FADE = `
uniform vec4 uNear;  // full geometry out to x, lighter geometry out to y; pictures beyond
uniform vec3 uEye;
float inner(float d) { return smoothstep(uNear.x * .84, uNear.x + .01, d); }
float outer(float d) { return smoothstep(uNear.y * .86, uNear.y + .01, d); }`;

// light on leaves: L = how much light gets through to here (average in w, direction in xyz), worked out when the tree was grown
const LEAF = `
uniform vec3 uLa[16], uLb[16], uFa[16], uFb[16], uBk[16];
uniform float uBloom[16], uFoot;  // uFoot: metres to a pixel, one metre away
// Bunches of leaves shading one another, about two pixels wide: what keeps a crown crisp at any distance. About -2 to 2.
// It is fixed to the world; as the eye comes closer one size hands over to the next finer one.
float grain(vec2 p, float far) {
  float l = log2(max(far * uFoot * 1.35, .045) / .045), i = floor(l), f = l - i, T = 64. * .045 * exp2(i);
  float x = textureLod(tNoise, p / T + i * .37, 1.8).a - .5, y = textureLod(tNoise, p / (T * 2.) + i * .37 + .37, 1.8).a - .5;
  return mix(x, y, f) / (.125 * sqrt(1. - 1.6 * f * (1. - f)));
}
vec2 flank(vec3 P, vec3 N) {
  vec3 a = abs(N);
  return a.y > max(a.x, a.z) ? P.xz : a.x > a.z ? P.zy : P.xy;
}
#ifdef WIN
// for Windows (see WIN in common.js): one look into the finest shadow map that covers the place, for the light that comes through leaves
float shade1(vec3 P) {
  P += gShift;
  vec3 a = (uSM0 * vec4(P + uSun * uTx.x * .9, 1.)).xyz, b = (uSM1 * vec4(P + uSun * uTx.y * .9, 1.)).xyz, c = (uSM2 * vec4(P + uSun * uTx.z * .9, 1.)).xyz;
  float x = textureLod(tS0, a - vec3(0., 0., uBias.x), 0.), y = textureLod(tS1, b - vec3(0., 0., uBias.y), 0.), z = textureLod(tS2, c - vec3(0., 0., uBias.z), 0.);
  return max(abs(a.x - .5), abs(a.y - .5)) < .485 && a.z < 1. ? x : max(abs(b.x - .5), abs(b.y - .5)) < .485 && b.z < 1. ? y : max(abs(c.x - .5), abs(c.y - .5)) < .49 && c.z < 1. ? z : 1.;
}
#else
#define shade1(P) shadow(P, uSun)
#endif
vec3 foliage(vec3 P, vec3 N, vec4 L, float code, float tone, float dry, int sl, float s, float lamp, float bark, float fine, float gn) {
  vec3 V = normalize(uCam - P);
  float q = fract(s * 7.7), t = clamp((code - .25) / .35, 0., 1.), petal = smoothstep(.61, .67, code), wood = max(bark, smoothstep(.235, .19, code));
  if (fract(s * 41.3) > uBloom[sl]) {
    t = mix(t, clamp((code - .65) / .35, 0., 1.) * .8, petal);
    petal = 0.;
  }
  vec4 n = ns(P.xz * .037 + P.y * .021), m = .5 * (ns(P.xy * .47 + P.z * vec2(.19, .08)) + ns(P.zy * .43 - P.x * vec2(.23, .11)));
  float far = length(uCam - P);
  float gr = (m.r - .5) * 1.1 * mix(.25, 1., smoothstep(5., 26., far)) * (1. - smoothstep(90., 420., far)) * (1. - wood);
  gn *= mix(.25, 1., smoothstep(4., 24., far)) * mix(1., .45, smoothstep(300., 2600., far)) * (1. - wood);
  t = clamp((t - .5) * 1.35 + .5 + gr * .9 + gn * .13, 0., 1.);
  vec3 a = mix(uLa[sl], uLb[sl], clamp(t * .72 + (tone - .5) * .5 + (n.g - .5) * .5, 0., 1.1));
  a *= mix(vec3(.80, .90, .88), vec3(1.20, 1.07, 1.02), q);
  a = mix(a, vec3(.19, .125, .05) * (.6 + .7 * t), dry);
  vec3 pc = mix(uFa[sl], uFb[sl], clamp((code - .65) / .35 * .85 + (tone - .5) * .4 + .05, 0., 1.));
  pc = mix(pc, dot(pc, vec3(.3, .5, .2)) * vec3(1.15, .95, .9), .4 * uNight) * mix(1., .6, uNight);  // colours sink after dark
  a = mix(a, pc, petal);
  vec3 thr = mix(a * vec3(1.25, 1.30, .50), pc * .75, petal);  // colour of light that has come through a leaf
  a = mix(a, uBk[sl], wood);
  float wet = uWet * mix(1., .75, wood);
  a *= mix(1., .60, wet);
  float sv = clamp(L.w + dot(L.xyz, uSun), 0., 1.);
  sv = sv * sv * (3. - 2. * sv);
  float ao = clamp(L.w * .9 + .42 * L.y, .05, 1.);
  ao *= mix(.42, 1., clamp(t * 1.25 + wood + petal, 0., 1.)) * mix(.7, 1., clamp(P.y / 2.5, 0., 1.)) * clamp(1. + gn * .17, .5, 1.4);
  gVis = mix(sv, 1., fine * .35) * clamp(1. + gr * 1.3 + gn * .30, .25, 1.7);
  N = normalize(N + V * max(0., .3 - dot(N, V)) * (1. - wood));
  float rough = mix(mix(.72, .50, fine), mix(.58, .36, fine), wet);
  rough = mix(rough, .9 - .35 * wet, wood);
  vec3 c = lit(a, N, P, rough, 0., mix(.045, .03, wood), ao);
  float back = max(dot(-N, uSun), 0.), fw = max(dot(-V, uSun), 0.);
  fw *= fw;
  float k = back * .55 + fw * fw * .85;
  if (k > .02 && wood < .9) c += thr * uSunCol * gVis * shade1(P) * cloudSh(P.xz) * k * (1. - wood);
  c += thr * uSkyCol * (1. - wood) * .16 * ao;
  // inside and under a crown the light has bounced from leaf to leaf: green, and never quite dark
  c += (a + thr * .5 * (1. - wood)) * (uSunCol * max(uSun.y, 0.) + uSkyCol) * mix(vec3(.80, 1., .50) * .062, vec3(1., .94, .74) * .17, wood) * (1.15 - ao);
  // street lamps: warm light from below, strongest around the lantern height
  float y = P.y;
  float lp = uNight * lamp * exp(-abs(y - 4.5) / 4.2) * (.55 - .45 * N.y) * (.35 + .9 * n.r) * (.5 + .7 * t + .4 * wood);
  c += (a * mix(1., .5, petal) + thr * .5 * (1. - wood) * (1. - petal * .6)) * vec3(1.45, .86, .40) * lp * 1.5;
  // windows and the glow of the city reach every tree a little
  float up = .5 + .5 * N.y;
  c += (a * mix(1., .55, petal) + thr * .35 * (1. - wood) * (1. - petal)) * uNight * mix(vec3(1., .70, .52), vec3(.98, .80, .92), up) * (.052 + .066 * up) * (.55 + .45 * n.r) * (.35 + .65 * t) * mix(.35, 1., ao);
  gVis = 1.;
  return c;
}`;

// ---- geometry ----
export const NEAR_VS = `
attribute vec4 aN, aL, aK;
attribute vec2 aU;
attribute vec4 iA, iB;
uniform vec3 uSize[16];
uniform float uSlot, uLod;
${WIND}
${FADE}
varying vec3 vP, vN;
varying vec4 vL;
varying vec3 vK;
varying vec2 vU, vW;
flat varying vec4 vI;
flat varying float vOpen;
void main() {
  float q = cos(iA.w), r = sin(iA.w), k = iA.z / uSize[int(uSlot)].y, w = iB.z, s = iB.x;
  vec3 o = vec3(iA.x, iB.w, iA.y);  // iB.w: height of the ground
  float d = length(o + vec3(0., iA.z * .5, 0.) - uEye), cr = uSize[int(uSlot)].x * k * w;
  // when the eye is inside a crown, the leaves around it give way so that one can see out
  vec3 e = (uEye - o - vec3(0., iA.z * .58, 0.)) / vec3(cr, iA.z * .5, cr);
  vOpen = 1.2 + 2.1 * cr * smoothstep(1.25, .75, length(e));
  mat3 R = mat3(q, 0., -r, 0., 1., 0., r, 0., q);
  vec3 p = R * (position * vec3(k * w, k, k * w));
  vN = R * (aN.xyz * vec3(1. / w, 1., 1. / w));
  vL = vec4(R * (aL.xyz * 2. - 1.), aL.w);
  float A = mix(.25, 1.6, uRain);
  p += sway(o, p.y, iA.z, s);
  p += (sin(uTime * vec3(3.1, 2.3, 2.7) + p.yzx * 1.7 + s * 50.) + .6 * sin(uTime * vec3(6.3, 5.1, 7.1) + p.zxy * 3.1)) * .022 * A * aK.y;
  vP = p + o;
  vU = aU;
  vW = vec2(aU.y * 32. * k, iA.z);
  vK = vec3(aK.x, aK.w, floor(aK.z * 255. / 20. + .5));  // tone, dry, 0 leaf or 2 + bark type
  float a = inner(d), b = outer(d);
  vI = vec4(s, iB.y, uLod < .5 ? 0. : a, uLod < .5 ? a : b);
  gl_Position = projectionMatrix * viewMatrix * vec4(vP, 1.);
  if (uLod < .5 ? a >= .999 : a <= .001 || b >= .999) gl_Position = vec4(2., 2., 2., 1.);
}
`;
export const NEAR_FS = `
${LEAF}
uniform sampler2D tLeaf;
uniform float uSlot, uLod;
uniform vec3 uSize[16];
varying vec3 vP, vN;
varying vec4 vL;
varying vec3 vK;
varying vec2 vU, vW;
flat varying vec4 vI;
flat varying float vOpen;
#ifdef WIN
void main() {
  float g = ign(), far = length(uCam - vP), gn = 0.;
  if (uLod < .5 ? g < vI.w : (g >= vI.z || g < vI.w)) discard;
  bool leaf = vK.z < 1.;
  vec3 N = normalize(vN), px = dFdx(vP), py = dFdy(vP), a = vec3(1.);
  vec2 ux = dFdx(vU), uy = dFdy(vU);
  vec4 t = texture2D(tLeaf, vU, -.7);
  // a lookup each for tilt and tone of leaves, or for the plates of bark
  vec4 w = ns(leaf ? vP.xz * .43 + vP.y * vec2(.31, .37) : vec2(vU.x * 2., vW.x * .11));
  vec4 n = ns(vec2(vU.x * .5, vW.x * .06));
  float fw = fwidth(vW.x), code = .1, tone = .5, dry = 0., bark = leaf ? 0. : 1., ty = vK.z - 2.;
  if (leaf) {
    gn = grain(flank(vP, N), far);
    float lod = max(0., .5 * log2(max(dot(ux, ux), dot(uy, uy)) * 2048. * 2048.)), e = fract(g * 7.17), dt = ux.x * uy.y - ux.y * uy.x;
    // close up a leaf has a clean edge; once leaves are smaller than a pixel their share of it is dithered
    float cut = mix(.35 + .3 * e, .04 + .92 * e, smoothstep(1.5, 4., lod));
    vec2 m = t.rg * 2. - 1.;
    vec3 T = normalize((px * uy.y - py * ux.y) * sign(dt) + 1e-6), B = normalize((py * ux.x - px * uy.x) * sign(dt) + 1e-6), F = cross(T, B);
    float face = dot(F, uCam - vP) / far, sm = smoothstep(1., 4., lod);
    if (far < vOpen * (.75 + .25 * fract(g * 3.7)) || t.a * (1. + lod * .12) < max(cut - gn * .12 * smoothstep(.8, 2.5, lod), .04) ||
        uSlot < 12.5 && abs(face) < .08 + .20 * e) discard;
    N = normalize(N + F * (face < 0. ? -.14 : .14) + (T * m.x - B * m.y) * .80 / (1. + lod * .2) + (w.rgb - .5) * 1.7 * sm);
    code = t.b;
    tone = clamp(vK.x + (w.a - .5) * .9 * sm, 0., 1.);
    dry = vK.y;
  } else {
    if (dot(N, uCam - vP) < 0.) N = -N;
    // broad-leaved trees: long cracks between plates of bark; rings on palms and bamboo
    float fd = 1. - smoothstep(30., 90., far), ring = ty > 4.5 ? .36 : .17,
          b = ty > 1.5 ? (.78 + .3 * n.g) * (1. - (ty < 2.5 ? .34 : ty > 4.5 ? .5 : 0.) * fd * pulse(vW.x / ring, 0., ty > 4.5 ? .12 : .22, fw / ring))
                       : (.60 + .60 * n.r) * (1. - .58 * smoothstep(1.1, .15, abs(w.g - .5) / .155) * fd);
    a = b * (ty < 1.5 ? vec3(1.05, 1.1, 1.1) : ty > 2.5 && ty < 3.5 ? vec3(.62, .95, .30) : ty > 3.5 && ty < 4.5 ? vec3(1.15, .95, .28) : vec3(1.));
    a = mix(a, a * vec3(.55, .85, .45), smoothstep(.55, .75, n.b) * (1. - smoothstep(1., 5., vP.y)) * .6);
  }
  gShift = uLod < .5 ? uSun * .12 : uSun * uSize[int(uSlot)].x * vW.y / uSize[int(uSlot)].y * 1.15;
  gl_FragColor = vec4(foliage(vP, N, vL, code, tone, dry, int(uSlot), vI.x, vI.y, bark, 1. - uLod, gn) * a, 1.);
}
#else
void main() {
  float g = ign(), far = length(uCam - vP), gn = 0.;
  // geometry and pictures share the dots between them while they change places
  if (uLod < .5 ? g < vI.w : (g >= vI.z || g < vI.w)) discard;
  vec3 N = normalize(vN), px = dFdx(vP), py = dFdy(vP);
  float code = .1, bark = 0., tone = vK.x;
  if (vK.z < 1.) {
    if (far < vOpen * (.75 + .25 * fract(g * 3.7))) discard;
    gn = grain(flank(vP, N), far);
    vec2 ux = dFdx(vU), uy = dFdy(vU);
    float lod = max(0., .5 * log2(max(dot(ux, ux), dot(uy, uy)) * 2048. * 2048.));
    vec4 t = texture2D(tLeaf, vU, -.7);
    // close up a leaf has a clean edge; once leaves are smaller than a pixel their share of it is dithered
    float e = fract(g * 7.17);
    float cut = mix(.35 + .3 * e, .04 + .92 * e, smoothstep(1.5, 4., lod));
    if (t.a * (1. + lod * .12) < max(cut - gn * .12 * smoothstep(.8, 2.5, lod), .04)) discard;
    vec2 m = t.rg * 2. - 1.;
    float dt = ux.x * uy.y - ux.y * uy.x;
    vec3 T = normalize((px * uy.y - py * ux.y) * sign(dt) + 1e-6), B = normalize((py * ux.x - px * uy.x) * sign(dt) + 1e-6);
    vec3 F = cross(T, B);
    float face = dot(F, uCam - vP) / far;
    // a spray seen from its edge would be a streak
    if (uSlot < 12.5 && abs(face) < .08 + .20 * e) discard;
    if (face < 0.) F = -F;
    // the spray as a whole faces the way its part of the crown does; single leaves tilt around that
    N = normalize(N + F * .14 + (T * m.x - B * m.y) * .80 / (1. + lod * .2));
    code = t.b;
    vec4 w = ns(vP.xz * .43 + vP.y * vec2(.31, .37));
    float sm = smoothstep(1., 4., lod);
    N = normalize(N + (vec3(w.r, w.g, w.b) - .5) * 1.7 * sm);
    tone = clamp(tone + (w.a - .5) * .9 * sm, 0., 1.);
  } else {
    if (dot(N, uCam - vP) < 0.) N = -N;
    bark = 1.;
  }
  float ty = vK.z - 2.;
  gShift = uLod < .5 ? uSun * .12 : uSun * uSize[int(uSlot)].x * vW.y / uSize[int(uSlot)].y * 1.15;
  vec3 c;
  if (bark > .5) {
    // furrowed bark, rings on palms and bamboo
    float u = vU.x, v = vW.x, fd = 1. - smoothstep(30., 90., far);
    vec4 n = ns(vec2(u * .5, v * .06)), m = ns(vec2(u * 1.5, v * .22) + .37);
    // broad-leaved trees: long cracks between plates of bark, pale where lichen grows
    float crack = ty > 1.5 ? 0. : smoothstep(1.1, .15, abs(ns(vec2(u * 2., v * .11)).g - .5) / .155) * fd;
    float b = ty > 1.5 ? .78 + .3 * n.g : (.60 + .60 * n.r + .7 * (m.g - .5) * fd) * (1. - .58 * crack);
    if (ty > 1.5 && ty < 2.5) b *= 1. - .34 * fd * pulse(v / .17, 0., .22, fwidth(v / .17));
    if (ty > 4.5) b *= 1. - .5 * fd * pulse(v / .36, 0., .12, fwidth(v / .36));
    vec3 a = vec3(b);
    if (ty < 1.5) a *= mix(vec3(.92, .96, 1.), vec3(1.7, 1.85, 1.75), smoothstep(.60, .78, m.b) * smoothstep(.35, .6, n.g) * fd);
    if (ty > 2.5 && ty < 3.5) a *= vec3(.62, .95, .30);
    if (ty > 3.5 && ty < 4.5) a *= vec3(1.15, .95, .28);
    a = mix(a, a * vec3(.55, .85, .45), smoothstep(.55, .75, n.b) * (1. - smoothstep(1., 5., vP.y)) * .6);
    N = normalize(N + (dFdx(b) * px / max(dot(px, px), 1e-6) + dFdy(b) * py / max(dot(py, py), 1e-6)) * -.05 * fd);
    c = foliage(vP, N, vL, .1, .5, 0., int(uSlot), vI.x, vI.y, 1., 1. - uLod, 0.) * a;
  } else
    c = foliage(vP, N, vL, code, tone, vK.y, int(uSlot), vI.x, vI.y, 0., 1. - uLod, gn);
  gl_FragColor = vec4(c, 1.);
}
#endif
`;
export const NEAR_SH = `
uniform sampler2D tLeaf;
varying vec3 vK;
varying vec2 vU;
void main() {
  if (vK.z < 1. && texture2D(tLeaf, vU).a < .42) discard;
  gl_FragColor = vec4(1.);
}
`;

// ---- pictures of the models: eight sides at two heights, light and colour kept apart ----
export const SHOT_VS = `
in vec3 position;
in vec4 aN, aL, aK;
in vec2 aU;
uniform vec3 uX, uY, uZ;  // the picture's right, up and toward the eye
uniform vec4 uBox;        // half width, half height, middle height, depth
out vec2 vU;
out vec3 vN;
out vec4 vL;
out vec3 vK;
void main() {
  vec3 p = position - vec3(0., uBox.z, 0.);
  gl_Position = vec4(dot(p, uX) / uBox.x, dot(p, uY) / uBox.y, -dot(p, uZ) / uBox.w, 1.);
  vec3 l = aL.xyz * 2. - 1.;
  vN = vec3(dot(aN.xyz, uX), dot(aN.xyz, uY), dot(aN.xyz, uZ));
  vL = vec4(dot(l, uX), dot(l, uY), dot(l, uZ), aL.w);
  vU = aU;
  vK = vec3(aK.x, aK.w, aK.z * 255.);
}
`;
export const SHOT_FS = `precision highp float;
uniform sampler2D tLeaf;
in vec2 vU;
in vec3 vN;
in vec4 vL;
in vec3 vK;
layout(location = 0) out vec4 oA;
layout(location = 1) out vec4 oB;
void main() {
  vec3 N = normalize(vN);
  float code = .1;
  if (vK.z < 20.) {
    vec4 t = texture(tLeaf, vU);
    if (t.a < .36) discard;
    code = t.b;
    // the leaf's own shade of green, before a tree's own colour is known
    if (code > .24) {
      float base = code < .62 ? .25 : .65, w = code < .62 ? .33 : .34;
      code = base + clamp(code - base + (vK.x - .5) * .2 * w, 0., w);
      code = mix(code, .26, vK.y * .5);
    }
    N = normalize(N + vec3(t.rg * 2. - 1., 0.) * .55);
  }
  if (N.z < 0.) N.z = -N.z * .3;
  N = normalize(N);
  oA = vec4(N.xy * .5 + .5, code, 1.);
  oB = vec4(vL.xyz * .5 + .5, vL.w);
}
`;
// four samples into one, colours weighted by cover
export const SHRINK_FS = `precision highp float;
uniform sampler2D tA, tB;
uniform vec4 uAt;    // where this kind's pictures sit in the target: offset, 1 / size, in target pixels
uniform float uK;    // source texels per target pixel
uniform float uWhich;
out vec4 o;
void main() {
  ivec2 q = ivec2((gl_FragCoord.xy - uAt.xy) * uK);
  int k = int(uK);
  vec4 s = vec4(0.);
  float a = 0.;
  int e = uWhich > .5 ? 2 : 0;
  for (int y = -e; y < k + e; y++)
    for (int x = -e; x < k + e; x++) {
      ivec2 p = clamp(ivec2(floor(gl_FragCoord.xy - uAt.xy)) * k + ivec2(x, y), ivec2(0), textureSize(tA, 0) - 1);
      vec4 A = texelFetch(tA, p, 0);
      s += (uWhich > .5 ? texelFetch(tB, p, 0) : A) * A.a;
      a += A.a;
    }
  if (uWhich > .5)
    o = a > 0. ? s / a : vec4(.5, .5, .5, .5);
  else
    o = vec4(s.rgb, a) / float(k * k);
}
`;
export const TREE_VS = `
attribute vec4 aT;
attribute float aY;  // height of the ground, 0 where a group has none
uniform vec3 uCell;
uniform float uFar, uCount;  // all trees stand out to uFar; beyond, only the larger ones, fewer and fewer
uniform vec3 uFace;
uniform vec2 uTreePx;
uniform vec3 uSize[16];  // of each model: crown radius, height, nothing
${WIND}
${FADE}
varying vec2 vU, vC;     // place on the card: -1 to 1, and in metres
varying vec3 vP;
varying vec3 vX, vY, vZ;
flat varying vec4 vI;   // seed, lamplight, detail level of the picture, hidden share
flat varying vec4 vF;   // column a, column b, row a, row b
flat varying vec4 vG;   // share of column b, share of row b, crown radius, kind
void main() {
  float th = mod(aT.z, 256.), sl = mod(floor(aT.z / 256.), 16.), lamp = floor(aT.z / 4096.) / 15.;
  float wd = .6 + .1 * mod(aT.w, 8.), s = floor(aT.w / 8.) / 8192.;
  vec3 z3 = uSize[int(sl)];
  vec3 o = vec3(uCell.x + aT.x / 65535. * uCell.z, aY, uCell.y - aT.y / 65535. * uCell.z);
  float h = th / 7., k = h / z3.y;
  vec3 c = o + vec3(0., h * .5, 0.);
  float ds = length(c - uEye), sun = step(.5, length(uFace));
  // the buffer is sorted with the most visible trees first (stand() in trees.js), so the place in it says who goes
  float share = pow(uFar / max(ds, 1.), 2.2), rank = (float(gl_InstanceID) + .5) / uCount;
  float keep = (1. - smoothstep(share * .88, share, rank)) * smoothstep(uFar * 2.6, uFar * 2.1, ds) * mix(1.3, 1., min(share, 1.));
  vec3 f = mix(normalize(uEye - c), uFace, sun);
  float el = asin(clamp(f.y, -1., 1.)), az = (atan(f.x, f.z) - s * 62.8318) / 6.2831853 * 8. + 16.;
  float a0 = floor(az), row = step(.42, el);
  vF = vec4(mod(a0, 8.), mod(a0 + 1., 8.), row, 1. - row) + vec4(mod(sl, 2.) * 8., mod(sl, 2.) * 8., floor(sl * .5) * 2., floor(sl * .5) * 2.);
  float rw = clamp(.5 - abs(el - .42) / .07, 0., .5);  // the other height shows through near the change-over
  vG = vec4(smoothstep(.42, .58, az - a0), rw, z3.x * k * wd, sl);
  float ea = row > .5 ? .733 : .105;
  vec2 hs = vec2(z3.x * k * wd, z3.y * k * .5 * cos(ea) + z3.x * k * wd * sin(ea)) * 1.04 * keep;
  vec3 x = normalize(vec3(f.z, 0., -f.x) + vec3(1e-5, 0., 0.)), y = cross(f, x);
  // looking up from the street keeps the trunk upright
  y = normalize(mix(y, vec3(0., 1., 0.), (1. - sun) * smoothstep(.35, .0, abs(el)) * .8));
  vec3 p = c + x * position.x * hs.x + y * position.y * hs.y;
  p += sway(o, max(p.y - aY, 0.), h, s) * keep;
  vX = x;
  vY = y;
  vZ = f;
  vU = position.xy;
  vC = position.xy * hs;
  vP = p;
  float hid = sun > .5 ? 0. : 1. - outer(ds);
  gl_Position = projectionMatrix * viewMatrix * vec4(p, 1.);
  float px = uTreePx.x * projectionMatrix[1][1] * hs.y / max(gl_Position.w, .01);
  vI = vec4(s, lamp, clamp(log2(uTreePx.y / max(px, .5)) - .6, 0., 4.), hid);
  if (th < .5 || hid > .999 || keep < .01 || (sun > .5 && inner(ds) < .5)) gl_Position = vec4(2., 2., 2., 1.);
}
`;
const PICK = `
uniform sampler2D tShotA, tShotB;
varying vec2 vU;
flat varying vec4 vI, vF, vG;
vec2 shotUv(float g) {
  vec2 c = vec2(fract(g * 5.31 + .17) < vG.x ? vF.y : vF.x, fract(g * 9.73 + .61) < vG.y ? vF.w : vF.z);
  return (c + vec2(vU.x, vU.y) * .5 * .985 + .5) / 16.;
}`;
export const TREE_FS = `
${LEAF}
${PICK}
varying vec3 vP;
varying vec2 vC;
varying vec3 vX, vY, vZ;
void main() {
  float g = ign();
  if (g >= 1. - vI.w) discard;  // exactly the dots that the geometry leaves out
  vec2 u = shotUv(g);
  vec4 A = textureLod(tShotA, u, vI.z);
  float gn = grain(vC + vI.x * 97., length(uCam - vP));
  if (A.a < max(mix(.42, .24, vI.z * .25) + .22 * (fract(g * 7.17) - .5) - gn * .12, .12)) discard;
  vec4 B = textureLod(tShotB, u, max(0., vI.z - 1.));
  A.rgb /= A.a;
  vec2 n = A.xy * 2. - 1.;
  float nz = sqrt(max(0., 1. - dot(n, n)));
  vec3 N = normalize(vX * n.x + vY * n.y + vZ * nz), l = B.xyz * 2. - 1.;
  vec4 L = vec4(vX * l.x + vY * l.y + vZ * l.z, B.w);
  gShift = uSun * vG.z * 1.25;
  vec3 P = vP + vZ * vG.z * .55 * sqrt(max(0., 1. - dot(vU, vU)));
  P.y = max(P.y, .05);
  gl_FragColor = vec4(foliage(P, N, L, A.b, .5, 0., int(vG.w), vI.x, vI.y, 0., 0., gn), 1.);
}
`;
export const TREE_SH = `
${PICK}
void main() {
  if (textureLod(tShotA, shotUv(.31), 0.).a < .45) discard;
  gl_FragColor = vec4(1.);
}
`;
