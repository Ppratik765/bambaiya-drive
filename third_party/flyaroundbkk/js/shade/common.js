// Shared by every surface: sky lookup, sun shadows, the light model, antialiased patterns.
// Nothing in the functions here may use texture2D() or a derivative inside a branch or a loop: it makes the compiler of Windows
// (Direct3D) lay out all branches at once, which can take it minutes. textureLod() says the same without that.
// Windows: there the browser hands every shader to Microsoft's compiler, which needs seconds to minutes for programs the others take in
// their stride, and a graphics process that hangs that long is shut down. Shaders have a slim version for it, under #ifdef WIN.
// Phones and tablets get it too, for their compilers are slow and their memory is short, and so does a machine where the full city has
// failed before (LIGHT). ?win=1 and ?win=0 choose by hand.
export const LIGHT = (() => {
  try {
    return +sessionStorage.getItem('city-light') || 0; // how often it has failed since this tab was opened
  } catch {
    return 0;
  }
})();
export const WIN = (() => {
  if (globalThis.FORCE_WIN !== undefined) return globalThis.FORCE_WIN;
  if (typeof document === 'undefined') return false;
  const q = new URLSearchParams(location.search).get('win');
  if (q) return q !== '0';
  if (LIGHT || matchMedia('(pointer:coarse)').matches) return true;
  try {
    const g = document.createElement('canvas').getContext('webgl2'),
      x = g.getExtension('WEBGL_debug_renderer_info'),
      name = String(g.getParameter(x ? x.UNMASKED_RENDERER_WEBGL : g.RENDERER));
    g.getExtension('WEBGL_lose_context')?.loseContext();
    return /direct3d|d3d11|d3d9/i.test(name) || (/windows/i.test(navigator.userAgent) && !/opengl|vulkan/i.test(name));
  } catch {
    return /windows/i.test(navigator.userAgent);
  }
})();
export const SKYUV = `
#define PI 3.14159265
vec2 skyUv(vec3 d){return vec2(atan(d.x,-d.z)/6.2831853+.5,sqrt(clamp(d.y,0.,1.)));}`;

// Rain on every surface. The same functions are used by lit() below and by the reflection pass (rain.js), so the two always
// agree on where the water lies. Other shaders built on COMMON can call puddle() and wetGround() to match them.
//   puddle(p, px)     0 dry .. 1 open water at world point p = P.xz; px = metres covered by one pixel there (0 for the finest)
//   ripple(p)         slope of the rings that falling drops leave on water
//   wetGround(...)    the whole water skin on level ground: returns how wet (0..1), and the puddle mask, normal and roughness
//   leafy(a)          0..1, how much a colour looks like grass or leaves, which soak rain up instead of mirroring
//   earthy(a)         the same for bare soil and sand
// What hangs overhead near the eye: a small map of the city seen straight down, kept by rain.js. It keeps rain, splashes and
// puddles out from under viaducts, bridges and roofs.
export const COVER = `
precision highp sampler2DShadow;
uniform sampler2DShadow tCover;
uniform vec4 uCover;  // centre x, z, 1 / width in metres, strength
// a vertex shader has to define this as texture(tCover, q): Direct3D knows no other way there
#ifndef COVERED
#define COVERED(q) textureLod(tCover, q, 0.)
#endif
// 1 under the open sky, 0 well under something more than \`up\` metres above P; r softens the edge, in metres
float openSky(vec3 P, float up, float r) {
  if (uCover.w < .01) return 1.;
  vec2 u = vec2(P.x - uCover.x, uCover.y - P.z) * uCover.z + .5;
  float m = max(abs(u.x - .5), abs(u.y - .5)), z = (420. - P.y - up) / 430.;
  if (m > .49) return 1.;
  r *= uCover.z;
  float s = COVERED(vec3(u, z));
  if (r > 0.)
    s = s * .2 + .2 * (COVERED(vec3(u + vec2(r, r * .4), z)) + COVERED(vec3(u + vec2(-r * .4, r), z)) +
                       COVERED(vec3(u - vec2(r, r * .4), z)) + COVERED(vec3(u - vec2(-r * .4, r), z)));
  return mix(1., s, uCover.w * smoothstep(.49, .40, m));
}
`;
export const WET = `
${COVER}
#define WLOD(px, f) max(log2(max(px, 1e-4) * (f) * 512.), 0.)
float puddle(vec2 p, float px) {
  p = mod(p, 1000.);  // whole tiles of noise: keeps the fine detail exact far from the origin
  // coarse mips only: water pulls its edges into smooth curves
  float h = textureLod(tNoise, p * .029, max(WLOD(px, .029), 2.4)).r * .57 + textureLod(tNoise, p * .113 + .37, max(WLOD(px, .113), 3.6)).g * .33 +
            textureLod(tNoise, p * .004, 0.).b * .13;
  float far = smoothstep(.25, 2.5, px), fill = uWet * uWet;
  float w = .06 + .15 * far, l = mix(.78, .565, uWet);
  return mix(smoothstep(l - w * .4, l + w, h), .19 * fill, smoothstep(2., 9., px)) * smoothstep(.02, .3, uWet);
}
vec2 ripple(vec2 p) {
  vec2 g = vec2(0.);
  for (int i = 0; i < 3; i++) {
    float f = 2.3 + 1.25 * float(i);
    vec2 q = p * f + float(i) * 17.3, c = mod(floor(q), 512.);
    float t = uTime * (1.5 + .35 * float(i)) + h21(c) * 9., k = mod(floor(t), 64.);
    t = fract(t);
    vec2 e = fract(q) - mix(vec2(.32), vec2(.68), h22(c + k * 3.7));
    float r = length(e), w = (r - t * .34) * 24.;
    g += step(h21(c + k * 1.3 + 5.), uRain * 1.2) * e / (r + .02) * sin(w) * exp(-w * w * .22) * (1. - t) * (1. - t);
  }
  return g;
}
float leafy(vec3 a) {
  float m = max(a.g, max(a.r, a.b)) + 1e-4;
  return smoothstep(.03, .16, (a.g - max(a.r * mix(1., .86, uNight), a.b * 1.08)) / m);
}
float earthy(vec3 a) {
  float m = max(a.r, 1e-4);
  return smoothstep(.34, .52, (a.r - a.b) / m) * smoothstep(.62, .45, (a.r - a.g) / m) * smoothstep(.55, .35, m);
}
float wetGround(vec3 P, vec3 V, float d, out float pud, out vec3 n, out float ro) {
  float px = d * .0009 / max(sqrt(max(V.y, 0.)), .16);
  vec2 q = mod(P.xz, 1000.);
  float patch_ = textureLod(tNoise, q * .061 + .7, WLOD(px, .061)).b;
  float film = smoothstep(.0, .30, uWet * 1.25 - (1. - uRain) * smoothstep(.35, .62, patch_) * .42);
  float open = openSky(P + vec3(patch_ - .5, 0., .5 - patch_) * 2.5, 3.4, .9);
  film *= mix(.58, 1., open);  // under cover only what tyres and feet carry in
  pud = puddle(P.xz, px) * film * open;
  vec4 g = textureLod(tNoise, q * .83, WLOD(px, .83));
  vec2 s = ((g.rg - .5) * .075 + (textureLod(tNoise, q.yx * 3.7, WLOD(px, 3.7)).rg - .5) * .09) * (1. - pud);
  float near = 1. - smoothstep(5., 24., d);
  if (uRain > .001 && near > 0.) s += ripple(P.xz) * near * open * mix(.04, .20, pud);
  n = normalize(vec3(s.x, 1., s.y));
  ro = mix(.27 + .22 * (g.b - .5) + .10 * (patch_ - .5), .03 + .12 * uRain * (1. - near), pud) + .10 * (1. - open);
  return film;
}
// water on a surface about to be lit: darker, more saturated, smoother. M becomes the normal that mirrors.
void soak(inout vec3 alb, inout vec3 M, vec3 P, vec3 V, float d, inout float rough, inout float metal, inout float f0) {
  if (M.y > .7) {
    float pud, ro;
    vec3 n;
    float w = wetGround(P, V, d, pud, n, ro) * smoothstep(.7, .9, M.y), g = max(leafy(alb), .7 * earthy(alb));
    pud *= 1. - g;
    alb = mix(alb, alb * alb * 1.6 + alb * .28, w * (1. - metal) * mix(.8, .95, pud));
    w *= 1. - .85 * g;
    M = normalize(mix(M, n, w));
    rough = mix(rough, min(rough, ro), w);
    f0 = mix(f0, .03, w);
    metal *= 1. - w * pud;
  } else if (M.y > -.3) {
    // walls: runs of water creeping down a film, only the sides that rain can reach
    vec2 u = vec2(dot(P.xz, vec2(-M.z, M.x)), P.y);
    float r = textureLod(tNoise, vec2(u.x * .31, u.y * .017 + uTime * .035 * step(.001, uRain)), WLOD(d * .0009, .31)).g;
    float w = uWet * smoothstep(-.3, .0, M.y) * (1. - .8 * leafy(alb)), run = smoothstep(.47, .66, r) * smoothstep(.0, .4, uWet);
    alb *= 1. - w * (1. - metal) * (.20 + .26 * run) * smoothstep(.25, .6, rough);
    rough = mix(rough, min(rough, mix(.46, .22, run)), w);
    f0 = max(f0, .035 * w);
  }
}
`;

export const LAMPMAP = `// Light of signs, shops, screens and avenues, from maps of the town seen from above: colour, and in alpha how high it hangs.
// The finest map that covers a place answers (js/lightmap.js).
uniform sampler2D tLoc;
uniform vec4 uLocA[4], uLocB[4];  // a map's west and north edge, 1 / width, 1 / depth ; where it lies on the sheet, and its size there
vec4 lampMap(vec2 p) {
  for (int i = 0; i < 4; i++) {
    vec2 u = (p - uLocA[i].xy) * uLocA[i].zw;
    if (min(u.x, u.y) > 0. && max(u.x, u.y) < 1.) return textureLod(tLoc, uLocB[i].xy + u * uLocB[i].zw, 0.);
  }
  return vec4(0.);
}
`;

export const COMMON = `
${WIN ? '#define WIN 1' : ''}
precision highp float;
precision highp sampler2DShadow;
uniform vec3 uCam, uSun, uSunCol, uSkyCol, uGndCol;
uniform float uNight, uTime, uLitP, uFrame;
uniform float uWet, uRain, uFlash;  // weather, all 0..1: standing water, falling rain, lightning
uniform vec3 uStrike;  // direction to the last lightning stroke
uniform sampler2D tSky, tNoise;
uniform sampler2DShadow tS0, tS1, tS2;
uniform mat4 uSM0, uSM1, uSM2;
uniform vec3 uTx, uBias, uPx3;
uniform vec4 uCloud;
float gGlow = 1.;  // share of the scattered street light in lit(); less where a surface knows its real lamps
${SKYUV}
float h11(float p) {
  p = fract(p * .1031);
  p *= p + 33.33;
  p *= p + p;
  return fract(p);
}
float h21(vec2 p) {
  vec3 q = fract(vec3(p.xyx) * .1031);
  q += dot(q, q.yzx + 33.33);
  return fract((q.x + q.y) * q.z);
}
vec2 h22(vec2 p) {
  vec3 q = fract(vec3(p.xyx) * vec3(.1031, .1030, .0973));
  q += dot(q, q.yzx + 33.33);
  return fract((q.xx + q.yz) * q.zy);
}
vec4 ns(vec2 p) { return texture2D(tNoise, p); }
float ign() {
  return fract(52.9829189 * fract(dot(gl_FragCoord.xy + 5.588238 * mod(uFrame, 16.), vec2(.06711056, .00583715))));
}
// coverage of [a,b] inside a repeating unit cell, box-filtered over one pixel
float pulse(float x, float a, float b, float w) {
  w = max(w, 1e-4);
  float s = b - a;
#define PI_(q) (floor(q) * s + clamp(fract(q) - a, 0., s))
  return clamp((PI_(x + w * .5) - PI_(x - w * .5)) / w, 0., 1.);
}
// shade of the same cumulus that stand in the sky; uCloud: cover threshold, drift east and south (km), strength
float cloudSh(vec2 p) {
  if (uCloud.w <= 0.) return 1.;
  p = (p + uSun.xz / max(uSun.y, .14) * 1100.) * .001 + uCloud.yz;
  float n = textureLod(tNoise, p * .0165, 0.).g * .58 + textureLod(tNoise, p * .049 + .37, 0.).r * .42;
  return 1. - uCloud.w * smoothstep(uCloud.x + .04, uCloud.x + .15, n);
}
float sm(sampler2DShadow t, vec3 q, float r) {
  float a = ign() * 6.2832, s = 0.;
  for (int i = 0; i < 5; i++) {
    float f = float(i);
    vec2 o = vec2(cos(a + f * 2.4), sin(a + f * 2.4)) * sqrt((f + .5) / 5.) * r;
    s += textureLod(t, vec3(q.xy + o, q.z), 0.);
  }
  return s * .2;
}
vec3 gShift = vec3(0.);  // moves the point where shadow() looks, to step out of a tree's own card
float gVis = 1.;          // extra share of sunlight that reaches the point, for lit()
float gWet = 1.;          // 0: something that rain runs off or soaks into without a shine, for lit()
float shadow(vec3 P, vec3 N) {
  P += gShift;
  float b = 1. - max(dot(N, uSun), 0.);
  float o = .9 + 1.9 * b;
  vec3 q = (uSM0 * vec4(P + N * uTx.x * o, 1.)).xyz;
  if (max(abs(q.x - .5), abs(q.y - .5)) < .485 && q.z < 1.) return sm(tS0, q - vec3(0., 0., uBias.x), uPx3.x);
  q = (uSM1 * vec4(P + N * uTx.y * o, 1.)).xyz;
  if (max(abs(q.x - .5), abs(q.y - .5)) < .485 && q.z < 1.) return sm(tS1, q - vec3(0., 0., uBias.y), uPx3.y);
  q = (uSM2 * vec4(P + N * uTx.z * o, 1.)).xyz;
  float e = max(abs(q.x - .5), abs(q.y - .5));
  if (e < .49 && q.z < 1.) return mix(sm(tS2, q - vec3(0., 0., uBias.z), uPx3.z), 1., smoothstep(.40, .49, e));
  return 1.;
}
vec3 envMap(vec3 d, float r) {
  vec3 u = d;
  float g = smoothstep(.02, -.10, d.y);
  u.y = max(d.y, .012);
  vec3 s = textureLod(tSky, skyUv(normalize(u)), r * 7.).rgb;
  return mix(s, uGndCol * .75, g);
}
${WET}
const vec3 FLASH = vec3(.66, .76, 1.);
uniform vec4 uLoc;  // for a surface that reads tLoc by one corner and scale: right near the eye, where such detail shows
${LAMPMAP}float gLoc = 1.;  // share of it in lit() and shade(); less where a surface has a map of its own lamps
vec3 localLight(vec3 P, vec3 N) {
  if (uNight < .02) return vec3(0.);
  vec4 t = lampMap(P.xz + N.xz * 4.);
  if (t.a <= 0.) return vec3(0.);
  float h = t.a * 32., y = P.y - h;
  float d = length(uCam - P), px = d * .0009;
  float v = textureLod(tNoise, vec2(P.x - P.z, P.y * 1.7) * .013, WLOD(px, .013)).g;  // signs and awnings in between leave it patchy
  float f = mix(.35 + 1.3 * v, .18 + .8 * textureLod(tNoise, P.xz * .031, WLOD(px, .031)).g, max(N.y, 0.));
  // from high above the eye is used to the dark, and the quarter shines
  f *= mix(1., 1.7 + .5 * uWet, smoothstep(90., 380., d) * (1. - .7 * smoothstep(1100., 1700., d)));
  // big screens hang high and reach far up; what the wet air throws back climbs the walls of the whole canyon
  float up = .84 * exp(-max(y, 0.) / (7. + .35 * max(h - 12., 0.))) + .16 * exp(-max(y, 0.) / 34.);
  return t.rgb * uNight * gLoc * up * mix(.8, mix(.95, .3, smoothstep(-2., 3., y)), max(N.y, 0.)) * f;
}
// one light model for everything: sun, sky dome, bounce, and a street-lamp glow after dark
vec3 lit(vec3 alb, vec3 N, vec3 P, float rough, float metal, float f0, float ao) {
  vec3 V = uCam - P, M = N;
  float dist = length(V);
  V /= dist;
  if (uWet * gWet > .001) soak(alb, M, P, V, dist, rough, metal, f0);
  float nl = dot(N, uSun);
  float sh = nl > 0. && uSunCol.r + uSunCol.b > 1e-4 ? shadow(P, N) * cloudSh(P.xz) * gVis : 0.;
  nl = max(nl, 0.);
  vec3 amb = mix(uGndCol, uSkyCol, N.y * .5 + .5) * ao;
  vec3 F0 = mix(vec3(f0), alb, metal);
  vec3 dif = alb * (1. - metal);
  vec3 c = dif * (uSunCol * nl * sh + amb);
  c += gGlow * dif * uNight * vec3(1., .68, .40) * (.115 * exp(-max(P.y, 0.) / 6.) + .018 * exp(-max(P.y, 0.) / 60.)) *
       (.35 + 1.5 * smoothstep(.42, .72, textureLod(tNoise, P.xz * .0061, WLOD(dist * .0009, .0061)).g)) * (.6 + .4 * N.y + .3 * (1. - abs(N.y)));
  c += dif * localLight(P, N);
  vec3 H = normalize(V + uSun);
  float nv = max(dot(M, V), 1e-3), nh = max(dot(M, H), 0.), a = max(rough * rough, .0025),
        d = nh * nh * (a * a - 1.) + 1.;
  float D = a * a / (PI * d * d);
  float k = (rough + 1.) * (rough + 1.) / 8.;
  float G = 1. / ((nv * (1. - k) + k) * (nl * (1. - k) + k) * 4.);
  vec3 F = F0 + (1. - F0) * pow(1. - max(dot(V, H), 0.), 5.);
  c += uSunCol * nl * sh * min(D * G, 60.) * F;
  vec3 Fe = F0 + (max(vec3(1. - rough), F0) - F0) * pow(1. - nv, 5.);
  c += envMap(reflect(-V, M), rough) * Fe * ao * (1. - rough * .5);
  if (uFlash > .001)
    c += FLASH * uFlash * (dif * ao * (.20 + .14 * N.y + .60 * max(dot(N, uStrike), 0.)) + Fe * .30 * (1. - rough * .5));
  return c;
}
`;
