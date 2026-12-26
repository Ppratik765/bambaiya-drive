// The monsoon in screen space: wet-road reflections, streaks under street lamps, falling rain, splashes, curtains and lightning.
// The engine may itself import the weather by way of another part (the river reads it), so nothing here touches the engine until a
// function is called.
import * as THREE from 'three';
import * as E from '../engine.js';
import { G, mat, rt, pass, dbg } from '../engine.js';
import { COMMON, COVER } from './common.js';
const v = (x) => ({ value: x }),
  { Vector2: V2, Vector3: V3, Vector4: V4, Matrix4: M4 } = THREE;

// ---- shaders ----
const FVS = 'varying vec2 vUv;void main(){vUv=position.xy*.5+.5;gl_Position=vec4(position.xy,0.,1.);}';
// Depth back to a world position. uR, uU, uF: the camera's right, up and forward, right and up scaled to the edge of the screen.
const VIEW = `
uniform sampler2D tD;
uniform vec3 uR, uU, uF;
uniform vec2 uPx, uNF;
float lin(float z) { return uNF.x * uNF.y / (uNF.y - z * (uNF.y - uNF.x)); }
float Z(vec2 u) { return lin(textureLod(tD, u, 0.).r); }
vec3 ray(vec2 u) { return uF + uR * (u.x * 2. - 1.) + uU * (u.y * 2. - 1.); }
// a direction as a place on the screen
vec2 aim(vec3 d) {
  float z = max(dot(d, uF), .02);
  return vec2(dot(d, uR) / dot(uR, uR), dot(d, uU) / dot(uU, uU)) / z * .5 + .5;
}
// surface normal from the two flattest neighbours
vec3 facing(vec2 u, vec3 p, float z) {
  vec2 x = vec2(uPx.x, 0.), y = vec2(0., uPx.y);
  float r = Z(u + x), l = Z(u - x), t = Z(u + y), b = Z(u - y);
  vec3 a = abs(r - z) < abs(z - l) ? ray(u + x) * r - p : p - ray(u - x) * l;
  vec3 c = abs(t - z) < abs(z - b) ? ray(u + y) * t - p : p - ray(u - y) * b;
  return normalize(cross(a, c));
}
`;
// Half resolution: for every level, upward pixel, follow its mirror ray through the depth buffer.
// Out: rgb = light found x a, a = how far away it was compared with the eye, 0..1 (0: not a wet surface)
const TRACE_FS = `
varying vec2 vUv;
uniform sampler2D tC;
uniform float uAir;
${VIEW}
void main() {
  gl_FragColor = vec4(0.);
  vec2 o = (floor(vUv / uPx + .25) + .5) * uPx;
  float zb = textureLod(tD, o, 0.).r;
  if (zb >= .9999999) return;
  float z = lin(zb);
  vec3 p = ray(o) * z, P = uCam + p;
  float d = length(p);
  vec3 I = p / d;
  if (P.y < -1. || I.y > -.0015 || d > 9000.) return;
  if (facing(o, p, z).y < .8) return;
  vec3 R = vec3(I.x, -I.y, I.z);
  vec3 sky = envMap(R, .12);
  vec3 a = vec3(dot(p, uR) / dot(uR, uR), dot(p, uU) / dot(uU, uU), z), b = vec3(dot(R, uR) / dot(uR, uR), dot(R, uU) / dot(uU, uU), dot(R, uF));
  float far = 5000.;
  if (b.z < 0.) far = min(far, -z * .92 / b.z);
  vec3 e = a + b * far;
  vec2 s0 = a.xy / a.z, ds = e.xy / e.z - s0;
  vec2 lim = (sign(ds) * .999 - s0) / (ds + step(abs(ds), vec2(1e-6)) * 1e-6);
  float on = min(1., min(lim.x, lim.y)), k0 = 1. / a.z, k1 = 1. / e.z;
  float j = ign(), pz = a.z, ps = 0., s = 0., hit = 0.;
  for (int i = 0; i < STEPS; i++) {
    float q = (float(i) + .15 + .85 * j) / float(STEPS);
    s = on * q * mix(q, 1., .35);
    float zr = 1. / mix(k0, k1, s), dz = zr - Z((s0 + ds * s) * .5 + .5);
    if (dz > .01 + zr * .0006 && dz < abs(zr - pz) * 1.4 + .5 + zr * .004) {
      hit = 1.;
      break;
    }
    pz = zr;
    ps = s;
  }
  vec3 c = sky;
  float t = 5000.;
  if (hit > .5) {
    for (int i = 0; i < 5; i++) {
      float m = (ps + s) * .5;
      if (1. / mix(k0, k1, m) > Z((s0 + ds * m) * .5 + .5)) s = m;
      else ps = m;
    }
    t = far * s * k1 / ((1. - s) * k0 + s * k1);
  } else
    s = on;
  vec2 u = (s0 + ds * s) * .5 + .5, h = uPx * .75;
  vec3 q = min((textureLod(tC, u + h, 0.).rgb + textureLod(tC, u - h, 0.).rgb + textureLod(tC, u + vec2(h.x, -h.y), 0.).rgb +
                textureLod(tC, u + vec2(-h.x, h.y), 0.).rgb) * .25, vec3(16.));
  float edge = smoothstep(0., .008, min(u.x, 1. - u.x)) * smoothstep(0., .07, 1. - u.y);
  if (hit > .5) {
    q = mix(q, envMap(vec3(R.x, .04, R.z), .6), 1. - exp(-t * uAir));
    c = mix(sky, q, edge);
  } else if (on >= 1.)
    // nothing in the way: open sky plus any lamps drawn over it, or the best guess at what hides behind
    c = textureLod(tD, u, 0.).r >= .9999999 ? sky + q : mix(sky, q, .6);
  float w = clamp(t / (d + t), .02, 1.);
  gl_FragColor = vec4(c * w, w);
}
`;
// Halves the height only, so light smears down the road but not across it. Empty pixels take no part.
const SMEAR_FS = `
precision highp float;
uniform sampler2D tC;
uniform float uWide;
void main() {
  ivec2 p = ivec2(gl_FragCoord.xy), m = textureSize(tC, 0) - 1;
  vec4 s = vec4(0.);
  float w = 0.;
  for (int y = -1; y <= 2; y++)
    for (int x = -1; x <= 1; x++) {
      float k = (y == 0 || y == 1 ? 3. : 1.) * (x == 0 ? 1. : uWide);
      if (k == 0.) continue;
      vec4 c = texelFetch(tC, clamp(ivec2(p.x + x, p.y * 2 + y), ivec2(0), m), 0);
      if (c.a <= 0.) continue;
      s += c * k;
      w += k;
    }
  gl_FragColor = w > 0. ? s / w : vec4(0.);
}
`;
// Seen from above, a mirror ray leaves the picture before it meets a car's lamps, yet it is those lamps that make a wet avenue
// shine. So: pick out the bright points low over the ground (first pass, uStep.z = 0) and draw each one down the picture towards
// the viewer, as far as a rough wet road would carry it. Half resolution, three passes with growing steps.
const TRAIL_FS = `
varying vec2 vUv;
uniform sampler2D tC;
uniform vec3 uStep;  // texels from tap to tap at the longest, share kept from tap to tap, 0 for the first pass
${VIEW}
void main() {
  gl_FragColor = vec4(0., 0., 0., 1.);
  float z = Z(vUv), h = 1. / float(textureSize(tC, 0).y);
  if (z > 7000.) return;
  vec3 s = vec3(0.), r = ray(vUv);
  if (uStep.z < .5) {
    if (uCam.y + r.y * z > 7.) return;
    for (int i = 0; i < 4; i++) {
      vec3 c = textureLod(tC, vUv + (vec2(i & 1, i >> 1) - .5) * uPx, 0.).rgb;
      float l = max(c.r, max(c.g, c.b));
      s += c * min(max(l - mix(2.4, .9, uNight), 0.), 14.) / max(l, 1e-4);
    }
    gl_FragColor.rgb = s * .25;
    return;
  }
  // some 14 m of road, foreshortened
  float px = 14. * -r.y / length(r) / (z * 2. * length(uU) * h), k = 1., w = 0.;
  float d = clamp(px / 80., .12, 1.) * uStep.x * h;
  for (int i = 0; i < 5; i++) {
    s += textureLod(tC, vUv + vec2(0., d * float(i)), 0.).rgb * k;
    w += k;
    k *= uStep.y;
  }
  gl_FragColor.rgb = s / w;
}
`;
// The wet sheen itself, at full resolution. lit() has already laid a reflection of the bare sky on these surfaces:
// take exactly that away again and put the real one in its place.
const WETPIX = `
uniform mat4 uVP;
uniform sampler2D tC;  // the picture as the city's own shaders left it
// How green the ground is, judged from its lit colour. By day the sheen of the sky is taken off first, at night the orange of the
// lamps; grey ground comes out blue or orange in every light, never green.
float grass(vec3 c) {
  vec3 day = max(c - uSkyCol * (.8 * c.b / max(uSkyCol.b, 1e-4)), 0.);
  return max(leafy(c), max(leafy(day) * (1. - uNight), leafy(c * vec3(.68, 1., 1.6)) * uNight)) * (1. - smoothstep(1., 3., max(c.r, c.g)));
}
// grass does not mirror, nor do the bare patches in it: ask what grows within a stride or two as well
float lawn(vec2 u, vec3 c, vec3 p, vec3 V) {
  float g = grass(c);
  vec2 r = clamp(1.7 * vec2(1., max(V.y, .15)) / (dot(p, uF) * 2. * vec2(length(uR), length(uU))), 4. * uPx, vec2(.12));
  for (int i = 0; i < 4; i++) g = max(g, .9 * grass(textureLod(tC, u + (i < 2 ? vec2(i * 2 - 1, .3) : vec2(.3, i * 2 - 5)) * r, 0.).rgb));
  return g;
}
// everything about the water at this pixel; false when there is none
bool water(vec2 u, out vec3 p, out vec3 n, out vec3 V, out float ro, out float pud, out float w, out float d) {
  float zb = textureLod(tD, u, 0.).r;
  if (zb >= .9999999) return false;
  float z = lin(zb);
  p = ray(u) * z;
  d = length(p);
  V = -p / d;
  vec3 P = uCam + p;
  if (P.y < -1. || V.y < .0015) return false;
  w = smoothstep(.93, .985, facing(u, p, z).y);  // level things only: a sloping windscreen mirrors somewhere else
  if (w <= 0.) return false;
  w *= wetGround(P, V, d, pud, n, ro);
  return w > .004;
}
// Fresnel as lit() has it, and the version used for lamps and lit windows after dark, a little stronger so that wet streets sing
vec3 fres(float nv, float ro) { return vec3(.03 + (1. - ro - .03) * pow(1. - nv, 5.)) * (1. - ro * .5); }
uniform float uHigh;  // 0 in the street .. 1 above the roofs, where a wet city is seen too steeply to shine as film-makers want it
float gleam(float nv, float ro) { return mix(.035, .080 + .20 * uHigh, uNight) + (1. - ro) * mix(.93, 1.25, uNight) * pow(1. - nv, 4.6); }
`;
const SHEEN_FS = `
varying vec2 vUv;
uniform vec3 uAmb;
uniform float uTrail;
uniform sampler2D tTrail, tR0, tR1, tR2, tR3, tR4, tR5, tR6;
${VIEW}
${WETPIX}
vec4 level(int i, vec2 u) {
  return i == 0 ? textureLod(tR0, u, 0.) : i == 1 ? textureLod(tR1, u, 0.) : i == 2 ? textureLod(tR2, u, 0.) :
         i == 3 ? textureLod(tR3, u, 0.) : i == 4 ? textureLod(tR4, u, 0.) : i == 5 ? textureLod(tR5, u, 0.) : textureLod(tR6, u, 0.);
}
vec4 smear(vec2 u, float l) {
  l = clamp(l, 0., 6.);
  int i = int(min(l, 5.));
  float f = l - float(i);
  // two taps half a texel apart hide the steps of the short, stretched levels
  vec2 h = vec2(0., .5 * uPx.y * exp2(l));
  return mix(level(i, u + h) + level(i, u - h), level(i + 1, u + h) + level(i + 1, u - h), f) * .5;
}
void main() {
  vec4 c = textureLod(tC, vUv, 0.);
  gl_FragColor = c;
  vec3 p, n, V;
  float ro, pud, w, d;
  if (!water(vUv, p, n, V, ro, pud, w, d)) return;
  w *= 1. - .92 * lawn(vUv, c.rgb, p, V);
  float nv = max(dot(n, V), 1e-3);
  vec3 F = fres(nv, ro);
  vec3 R = reflect(-V, n), old = envMap(R, ro);
  R.y = max(R.y, .012);
  vec2 bend = aim(normalize(R)) - aim(vec3(-V.x, V.y, -V.z));
  float a = level(1, vUv).a;
  a = max(a, textureLod(tR0, vUv, 0.).a);
  vec2 u = vUv + clamp(bend * vec2(.5, 1.) * a, vec2(-.06, -.14), vec2(.06, .14));
  u = clamp(u, uPx, 1. - uPx);
  // streak length from the roughness: the spread of slopes, twice, as a share of the screen's height
  float spread = ro * ro * (2.6 + 2. * uHigh) * a / length(uU);
  float l = log2(max(spread / uPx.y * .5, 1.));
  vec4 q = smear(u, l - 1.1) * .42 + smear(u, l + .2) * .36 + smear(u, l + 1.6) * .22;
  if (q.a < .001) q = smear(vUv, 4.);  // a sliver of road the half-size trace has missed: borrow from around it
  vec3 seen = q.a < .001 ? old : q.rgb / q.a;
  // signs and lamps that stand outside the picture shine on the water as well: climb the mirrored ray to their height and look there
  if (uNight > .02) {
    vec3 P = uCam + p;
#ifdef CHEAP  // phones: one height for all lamps saves a read
    float up = 14.;
#else
    float up = clamp((max(lampMap(P.xz).a * 32., P.y + 3.) - P.y) / R.y, 3., 70.);
#endif
    vec4 m = lampMap(P.xz + R.xz * up);
    seen += m.rgb * uNight * exp(-max(P.y - m.a * 32., 0.) / 12.) * .8;
  }
  // lamplight sinks into a wet street instead of scattering back: the ground goes dark, but not the lights drawn on it
  float lum = max(c.r, max(c.g, c.b));
  vec3 base = c.rgb * mix(1. - .10 * w, mix(1. - (.76 - .34 * uHigh) * w, 1., smoothstep(1.2, 4., lum)), uNight);
  if (uTrail > .01) base += textureLod(tTrail, vUv, 0.).rgb * (n.x * 5. + 1.) * (1.6 - ro * 2.) * w * uTrail;
  // each ring catches the open sky on the side that leans away from us
  if (uRain > .001 && d < 26.) base += uAmb * max(dot(ripple(uCam.xz + p.xz), -V.xz), 0.) * w * (1. - smoothstep(9., 26., d)) * mix(.03, .30, pud);
  // never take away more sky than the surface can have shown, or what is left of it changes colour
  vec3 off = old * F * w * .92, room = base / max(off, 1e-5);
  off *= min(1., .5 * min(room.r, min(room.g, room.b)));
  gl_FragColor.rgb = base - off + seen * gleam(nv, ro) * w * .92;
}
`;
// Street lamps mirrored in the wet: for each lamp a tapering strip on the ground, shaded with its true highlight
const GLINT_VS = `
attribute vec4 iL, iC;
uniform mat4 uVP;
uniform vec3 uCam;
uniform float uFar;
flat varying vec3 vL, vC;
flat varying float vH;
varying float vS;
float h(float n) { return fract(sin(n) * 43758.5453); }
// a lamp given by its strength alone takes the colour that lamp.js draws it in: whole streets alike, and a few odd ones out
vec3 tint(vec3 p) {
  float n = dot(floor(p.xz * 2.), vec2(12.9898, 78.233)) * .01, s = h(dot(floor(p.xz / 420.), vec2(3.17, 7.93))), b = h(n + 1.7);
  vec3 c = s < .42 ? vec3(1., .56, .21) : s < .72 ? vec3(1., .80, .56) : s < .9 ? vec3(.92, .96, 1.) : vec3(.80, 1., .86);
  return mix(c, b < .5 ? vec3(1., .60, .26) : vec3(.96, .95, .92), step(.86, h(n))) * mix(.45, 1.7, b * b) * step(h(n + 5.1), .965);
}
void main() {
  float H = iC.w;
  vec3 b = vec3(iL.x, iL.y - H, iL.z);
  vec2 e = uCam.xz - b.xz;
  float D = length(e), h = uCam.y - b.y;
  vL = iL.xyz - uCam;
  vC = (iC.g + iC.b > 0. ? iC.rgb : tint(iL.xyz) * sqrt(iC.r)) * iL.w * smoothstep(uFar, uFar * .6, D);
  vH = b.y;
  vS = position.x;
  if (h < .4 || D > uFar || D < 1.) {
    gl_Position = vec4(2., 2., 2., 1.);
    return;
  }
  e /= D;
  float m = H * D / (H + h), x = mix(m * .10, min(D * .97, m * 5. + H), position.y);
  float w = H * .62 * (1. - x / D);
  vec2 g = b.xz + e * x + vec2(-e.y, e.x) * w * position.x;
  gl_Position = uVP * vec4(g.x, b.y + .1, g.y, 1.);
}
`;
const GLINT_FS = `
flat varying vec3 vL, vC;
flat varying float vH;
varying float vS;
${VIEW}
${WETPIX}
void main() {
  vec3 p, n, V;
  float ro, pud, w, d;
  if (!water(gl_FragCoord.xy * uPx, p, n, V, ro, pud, w, d)) discard;
  float up = abs(uCam.y + p.y - vH);
  vec3 L = vL - p;
  float r2 = dot(L, L), nl = 0., al = max(ro * ro * (1.25 + .9 * uHigh), .012);
  L /= sqrt(r2);
  nl = max(dot(n, L), 0.);
  vec3 H = normalize(L + V);
  float nh = max(dot(n, H), 0.), nv = max(dot(n, V), .01), q = nh * nh * (al * al - 1.) + 1.;
  float D = al * al / (PI * q * q), k = al * .5, S = .25 / ((nv * (1. - k) + k) * (nl * (1. - k) + k));
  float F = gleam(max(dot(V, H), 0.), ro * .5);
  float edge = smoothstep(1., .55, abs(vS)) * smoothstep(4., 1.5, up);
  w *= 1. - .92 * lawn(gl_FragCoord.xy * uPx, textureLod(tC, gl_FragCoord.xy * uPx, 0.).rgb, p, V);
  gl_FragColor = vec4(vC * min((190. + 260. * uHigh) * D * S * nl / r2, 8.) * F * w * edge, 0.);
}
`;
// Distance: spray over the ground, hanging curtains of rain, the pale air they leave, and clouds lit from inside by lightning
const VEIL_FS = `
varying vec2 vUv;
uniform sampler2D tC, tG;
uniform float uAlt, uGlowSky;
uniform vec2 uWind;
uniform vec3 uAmb;
${VIEW}
float curtain(vec3 D, float r, float s, float seed) {
  vec2 h = normalize(D.xz);
  vec2 q = uCam.xz + h * r;
  float y = uCam.y + r * D.y / max(length(D.xz), .05);
  if (y > 1500.) return 0.;
  float body = smoothstep(.42, .66, textureLod(tNoise, q * .00016 + uWind * uTime * .00002 + seed, 0.).g);
  float az = atan(D.x, D.z) * r;
  float lean = uWind.x * .05;
  vec2 c = vec2((az + y * lean) / s, (y + uTime * 26.) / (s * 9.));
  float hair = textureLod(tNoise, c + seed, 0.).r * .6 + textureLod(tNoise, c * vec2(2.7, 1.3) + seed, 0.).b * .4;
  return (.25 + .9 * body) * mix(.45, 1.25, smoothstep(.36, .64, hair)) * smoothstep(1500., 900., y);
}
void main() {
  gl_FragColor = textureLod(tC, vUv, 0.);
  vec3 c = gl_FragColor.rgb, D = ray(vUv);
  float zb = textureLod(tD, vUv, 0.).r, len = length(D), z = zb >= .9999999 ? 1e6 : lin(zb) * len;
  D /= len;
  bool sky = z > 9e5;
  vec3 air = textureLod(tSky, skyUv(normalize(vec3(D.x, .05 + max(D.y, 0.) * .5, D.z))), 5.).rgb;
  float bolt = pow(max(dot(normalize(D.xz), normalize(uStrike.xz + 1e-5)), 0.), 3.);
  air += FLASH * uFlash * (.05 + .16 * bolt);
  if (uRain > .001 && uAlt > 0.) {
    float k = uRain * uAlt;
    float y = uCam.y + D.y * z;
    if (!sky && y > -3. && uCam.y < 400.) {
      // hard rain breaks up on the road and hangs over it knee-deep: the farther along the ground, the paler. Lamps light it.
      const float H = .55;
      float a0 = exp(-max(y, 0.) / H), a1 = exp(-uCam.y / H), dy = uCam.y - max(y, 0.);
      float dep = z * H * (abs(dy) < .05 ? a0 / H : abs(a0 - a1) / abs(dy));
      vec2 g = uCam.xz + D.xz * z;
      float puff = textureLod(tNoise, g * .021 + uWind * uTime * .012, 1.).g;
      float a = (1. - exp(-dep * .050 * smoothstep(.25, 1., uRain) * mix(.4, 1.7, smoothstep(.35, .65, puff)))) * uAlt;
      c = mix(c, uAmb * .9 + min(textureLod(tG, vUv, 0.).rgb * .55, vec3(2.)) + FLASH * uFlash * .5, min(a, .7));
    }
    float a = curtain(D, 220., 42., .0) * .07 * smoothstep(180., 420., z);
    a += (1. - a) * curtain(D, 620., 90., .31) * .17 * smoothstep(420., 1100., z);
    a += (1. - a) * curtain(D, 1700., 210., .57) * .30 * smoothstep(1000., 2600., z);
    a += (1. - a) * curtain(D, 4600., 520., .83) * .55 * smoothstep(2600., 6500., z);
    c = mix(c, air, clamp(a * k, 0., .92));
  }
  if (uFlash * uGlowSky > .001 && sky && D.y > -.02) {
    // the deck glows from within, brightest near the stroke
    vec3 s = normalize(vec3(uStrike.x, .10, uStrike.z));
    float g = max(dot(D, s), 0.), lum = dot(c, vec3(.3, .5, .2));
    float puff = textureLod(tNoise, D.xz / (D.y + .12) * .09, 0.).g;
    c += FLASH * uFlash * (.10 + 1.5 * pow(g, 14.) + .35 * pow(g, 3.)) * smoothstep(.30, .72, puff) * smoothstep(-.02, .05, D.y) + c * uFlash * .8 * pow(g, 2.);
  }
  // the last strip of ground and the first of sky are one grey wall
  float rim = uRain * uAlt * (sky ? exp(-D.y * D.y * 900.) : smoothstep(3500., 9000., z));
  gl_FragColor.rgb = mix(c, air, .8 * rim);
}
`;
// The picture copied, so that bolts and drops can be drawn on it, with a few beads of water on the glass if they are wanted
const GLASS_FS = `
varying vec2 vUv;
uniform sampler2D tC;
uniform float uAsp, uDrops;
uniform vec2 uPx;
void main() {
  gl_FragColor = textureLod(tC, vUv, 0.);
  if (uDrops < .001) return;
  vec2 bead = vec2(0.);
  for (int i = 0; i < 2; i++) {
    vec2 g = vUv * vec2(uAsp, 1.) * (i == 0 ? 5. : 11.) + float(i) * 7.3;
    vec2 id = floor(g);
    float life = uTime * (.05 + .05 * h21(id + 3.)) + h21(id) * 5., k = floor(life);
    vec2 o = h22(id + k * 3.1) * .6 + .2, e = fract(g) - o;
    float r = mix(.05, .16, h21(id + k)) * smoothstep(0., .03, fract(life)) * (1. - fract(life) * .5);
    float m = dot(e, e) / (r * r);
    if (h21(id * 1.7 + k) < .30 * uDrops && m < 1.) bead = e * (.9 + 1.5 * m * m) * (i == 0 ? .5 : .28);
  }
  if (dot(bead, bead) <= 0.) return;
  vec2 u = clamp(vUv - bead, .002, .998), h = uPx * 2.5;
  gl_FragColor.rgb = (textureLod(tC, u, 0.).rgb + textureLod(tC, u + h, 0.).rgb + textureLod(tC, u - h, 0.).rgb +
                      textureLod(tC, u + vec2(h.x, -h.y), 0.).rgb + textureLod(tC, u + vec2(-h.x, h.y), 0.).rgb) * .2;
}
`;
// The light hanging in the air, a tiny blurred copy of everything bright: what drops and splashes gather and glow with
const GLOW_FS = `
precision highp float;
varying vec2 vUv;
uniform sampler2D tC;
uniform vec2 uStep;
uniform float uCut;
void main() {
  vec3 s = vec3(0.);
  for (int y = -2; y <= 2; y++)
    for (int x = -2; x <= 2; x++) {
      vec3 c = textureLod(tC, vUv + vec2(x, y) * uStep, 0.).rgb;
      float l = max(c.r, max(c.g, c.b));
      s += min(c * max(l - uCut, 0.) / max(l, 1e-4), vec3(12.)) * exp(-float(x * x + y * y) * .35);
    }
  gl_FragColor = vec4(s / 7.9, 1.);
}
`;
// Drops in flight. Each one lives in a box that wraps around the eye, so they hang in the world and stream past as it moves.
const DROP_VS = `
#define COVERED(q) texture(tCover, q)
${COVER}attribute vec4 iR;
uniform mat4 uVP;
uniform vec3 uCam, uGone, uRel;
uniform vec2 uRes;
uniform float uRain, uZoom;
varying vec2 vQ;
varying float vA, vZ;
void main() {
  float k = fract(iR.w * 7.13);
  vec3 B = k < .16 ? vec3(14.) : k < .50 ? vec3(46., 40., 46.) : vec3(150., 110., 150.);
  float len = k < .16 ? .032 : k < .50 ? .058 : .10, thick = k < .16 ? .0055 : k < .50 ? .013 : .036;
  len *= .7 + .6 * fract(iR.w * 53.9);
  float sp = .82 + .36 * iR.w;
  vec3 q = mod(iR.xyz * B + uGone * sp - uCam, B) - .5 * B;
  vec3 r = q - (uRel * sp + (fract(iR.wxz * 37.1) - .5) * vec3(1.6, 0., 1.6)) * len;  // no two fall quite alike in the gusts
  float d = length(q);
  vec4 a = uVP * vec4(uCam + q, 1.), b = uVP * vec4(uCam + r, 1.);
  gl_Position = vec4(2., 2., 2., 1.);
  vA = 0.;
  if (a.w < .3 || b.w < .3 || fract(iR.w * 91.7) > pow(uRain, .6)) return;
  if (openSky(uCam + q, .3, 0.) < .5) return;
  vec2 s = (b.xy / b.w - a.xy / a.w) * uRes;
  float l = length(s);
  vec2 n = l > 1e-3 ? vec2(-s.y, s.x) / l : vec2(1., 0.);
  float px = thick * uZoom * uRes.y * .5 / a.w, w = max(px, max(.9, uRes.y * .0021));
  vec4 c = mix(a, b, position.y);
  c.xy += n * w * position.x / uRes * c.w * 1.4;
  gl_Position = c;
  vQ = position.xy;
  vZ = c.w;
  vec3 e = abs(q) / B;
  vA = min(px / w, 1.) * smoothstep(.5, .40, max(e.x, max(e.y, e.z))) * smoothstep(1.2, 4.5, d) * (.35 + .65 * fract(iR.w * 31.3));
}
`;
const DROP_FS = `
varying vec2 vQ;
varying float vA, vZ;
uniform sampler2D tG;
uniform vec3 uAmb;
uniform float uAlt;
${VIEW}
void main() {
  vec2 u = gl_FragCoord.xy * uPx;
  float a = vA * uAlt * exp(-vQ.x * vQ.x * 3.) * smoothstep(0., .25, vQ.y) * smoothstep(1., .55, vQ.y);
  a *= smoothstep(0., .6, Z(u) - vZ);
  if (a < .002) discard;
  // a drop is a tiny fisheye lens: it gathers the light of everything around it
  vec3 glow = textureLod(tG, u, 0.).rgb;
  vec3 c = uAmb + min(glow * mix(.7, 1.3, uNight), vec3(3.)) + FLASH * uFlash * .9;
  gl_FragColor = vec4(c * a * 1.8, a * .75);
}
`;
// Crowns thrown up where drops land. A splash looks up the depth buffer to find the surface under it.
const SPLASH_VS = `
#define COVERED(q) texture(tCover, q)
${COVER}attribute vec4 iR;
uniform mat4 uVP;
varying vec2 vQ;
varying float vT, vA, vZ;
flat varying float vI;
${VIEW}
void main() {
  gl_Position = vec4(2., 2., 2., 1.);
  float B = iR.w < .4 ? 11. : 34., t = uTime * (3.6 + 1.6 * iR.z) + iR.y * 7., k = floor(t);
  vT = t - k;
  vec2 h = h22(vec2(iR.x * 511., iR.y * 377.) + mod(k, 97.) * 1.37);
  vec2 g = uCam.xz + mod(h * B - uCam.xz, B) - .5 * B;
  vec3 P = vec3(g.x, 0., g.y);
  if (fract(iR.w * 17.7) > uRain || uCam.y > 260.) return;
  vec2 u;
  float up = 0.;
  for (int i = 0; i < 3; i++) {
    vec4 c = uVP * vec4(P, 1.);
    if (c.w < .4) return;
    u = c.xy / c.w * .5 + .5;
    if (u.x < 0. || u.x > 1. || u.y < 0. || u.y > 1.) return;
    float y = uCam.y + (ray(u) * Z(u)).y;
    up = abs(y - P.y);
    P.y = y;
  }
  if (up > .06 || P.y < -1.4 || facing(u, ray(u) * Z(u), Z(u)).y < .85 || openSky(P, 3.4, 0.) < .5) return;
  vec4 c = uVP * vec4(P, 1.);
  float d = length(P - uCam), s = mix(.035, .10, iR.z * iR.z) * (.6 + .4 * uRain);
  vec3 right = normalize(uR);
  vQ = vec2(position.x, position.y * 1.8 - .3);
  vI = iR.x * 40.;
  vZ = c.w;
  vA = smoothstep(.5, .36, max(abs(P.x - uCam.x), abs(P.z - uCam.z)) / B) * smoothstep(1., 2.5, d);
  gl_Position = uVP * vec4(P + right * position.x * s * 1.6 + vec3(0., (vQ.y - .1) * s, 0.), 1.);
}
`;
const SPLASH_FS = `
varying vec2 vQ;
varying float vT, vA, vZ;
flat varying float vI;
uniform sampler2D tG;
uniform vec3 uAmb;
uniform float uAlt;
${VIEW}
void main() {
  // a burst of droplets on short arcs, each drawn as the streak it leaves in a frame, over the ring it knocks out of the water
  float a = 0.;
  for (int i = 0; i < 6; i++) {
    float f = float(i), h = h11(vI + f * 3.1), x = ((f - 2.5) / 2.5 + (h - .5) * .7) * (.35 + .6 * h);
    float t0 = max(vT - .14, 0.), v0 = 3.4 * (.35 + .75 * h11(vI + f * 7.7)) * (1. - .45 * abs(x));
    vec2 q0 = vec2(x * t0, v0 * t0 * (1. - t0)), q1 = vec2(x * vT, v0 * vT * (1. - vT)), e = q1 - q0, w = vQ - q0;
    w -= e * clamp(dot(w, e) / max(dot(e, e), 1e-5), 0., 1.);
    a += exp(-dot(w, w) * 210.) * (.5 + .7 * h);
  }
  vec2 g = vec2(vQ.x, (vQ.y - .1) * 3.2);
  float rim = (length(g) - vT * .85) * 7.;
  a = min(a * (1. - vT * .6) + exp(-rim * rim) * .30, 1.) * (1. - vT) * vA * uAlt;
  if (a < .01) discard;
  vec2 u = gl_FragCoord.xy * uPx;
  a *= step(vZ - .25, Z(u));
  vec3 c = uAmb * 1.15 + min(textureLod(tG, u, 0.).rgb * .6, vec3(2.)) + FLASH * uFlash * .9;
  gl_FragColor = vec4(c * a * .8, a * .5);
}
`;
// A stroke of lightning: glowing ribbons that always face the eye
const BOLT_VS = `
attribute vec4 iA, iB;
uniform mat4 uVP;
uniform vec2 uRes;
varying vec2 vQ;
varying float vA, vZ;
void main() {
  vec4 a = uVP * vec4(iA.xyz, 1.), b = uVP * vec4(iB.xyz, 1.);
  gl_Position = vec4(2., 2., 2., 1.);
  if (a.w < 1. || b.w < 1.) return;
  vec2 s = normalize((b.xy / b.w - a.xy / a.w) * uRes + 1e-4);
  vec4 c = mix(a, b, position.y);
  float g = mix(iA.w, iB.w, position.y);  // 1 on the main channel, less on branches
  float w = 4. + 19. * g;
  c.xy += (vec2(-s.y, s.x) * position.x + s * (position.y - .5) * .12) * w * uRes.y / 900. / uRes * 2. * c.w;
  gl_Position = c;
  vQ = vec2(position.x, g);
  vZ = c.w;
}
`;
const BOLT_FS = `
varying vec2 vQ;
varying float vA, vZ;
uniform float uGlow, uAir;
${VIEW}
void main() {
  float z = Z(gl_FragCoord.xy * uPx), x = abs(vQ.x);
  if (z < vZ) discard;
  float core = exp(-x * x * mix(26., 90., vQ.y)), halo = exp(-x * 4.5) * (1. - x);  // side branches are far fainter than the channel
  gl_FragColor = vec4((vec3(.80, .86, 1.25) * core * 46. * vQ.y * sqrt(vQ.y) + vec3(.34, .42, 1.) * halo * 2.4 * vQ.y * vQ.y) * uGlow * exp(-vZ * uAir * .35), 0.);
}
`;

// ---- shared state ----
const U = {
  tC: v(null),
  tD: v(null),
  tG: v(null),
  uR: v(new V3()),
  uU: v(new V3()),
  uF: v(new V3()),
  uPx: v(new V2()),
  uNF: v(new V2()),
  uRes: v(new V2()),
  uVP: v(new M4()),
  uAir: v(1e-4),
  uAlt: v(1),
  uHigh: v(0),
  uAsp: v(1.7),
  uZoom: v(2.6),
  uDrops: v(0),
  uWind: v(new V2(3, 1)),
  uFall: v(new V3(1.4, -8.6, 0.5)),
  uGone: v(new V3()), // how far the rain has fallen so far
  uRel: v(new V3()),
  uAmb: v(new V3()),
  uGlow: v(0),
  uFar: v(2400),
  uGlowSky: v(1),
};
const LEVELS = 6;
let W = 2,
  H = 2,
  own = {},
  M = null,
  small = false;
const target = (k, w, h, o) => (own[k] ??= rt(Math.max(2, Math.ceil(w)), Math.max(2, Math.ceil(h)), o));
function resize(w, h) {
  for (const k in own) own[k].dispose();
  own = {};
  W = w;
  H = h;
}
const full = (fs, u = {}, defines) =>
  mat(FVS, COMMON + fs, { ...U, ...u }, { depthTest: false, depthWrite: false, ...(defines && { defines }) });
const quad = (rows, names, n) => {
  const g = new THREE.InstancedBufferGeometry();
  g.setIndex([0, 1, 2, 0, 2, 3]);
  g.setAttribute('position', new THREE.BufferAttribute(new Float32Array([-1, 0, 0, 1, 0, 0, 1, 1, 0, -1, 1, 0]), 3));
  names.forEach((k, i) => g.setAttribute(k, new THREE.InstancedBufferAttribute(rows[i], 4)));
  g.instanceCount = n;
  return g;
};
const over = (vs, fs, dst) => ({
  mat: mat(vs, COMMON + fs, U, {
    depthTest: false,
    depthWrite: false,
    transparent: true,
    side: 2,
    blending: THREE.CustomBlending,
    blendEquation: THREE.AddEquation,
    blendSrc: THREE.OneFactor,
    blendDst: dst,
  }),
});
const stage = (g, m) => {
  const s = new THREE.Scene(),
    o = new THREE.Mesh(g, m);
  o.frustumCulled = false;
  o.matrixAutoUpdate = false;
  s.add(o);
  return { s, o, g };
};
const cam = new THREE.Camera();
cam.name = 'screen';
function make() {
  const rnd = (n) => new Float32Array(n * 4).map(() => Math.random());
  const levels = Object.fromEntries(Array.from({ length: LEVELS + 1 }, (_, i) => ['tR' + i, v(null)]));
  const drops = small ? 6000 : 18000,
    crowns = small ? 700 : 3000;
  M = {
    trace: full(TRACE_FS, {}, { STEPS: small ? 14 : 30 }),
    smear: mat(FVS, SMEAR_FS, { tC: v(null), uWide: v(0) }, { depthTest: false, depthWrite: false }),
    glow: mat(FVS, GLOW_FS, { tC: v(null), uStep: v(new V2()), uCut: v(0) }, { depthTest: false, depthWrite: false }),
    sheen: full(SHEEN_FS, { ...levels, tTrail: v(null), uTrail: v(0) }, small && { CHEAP: 1 }),
    trail: full(TRAIL_FS, { tC: v(null), uStep: v(new V3()) }),
    veil: full(VEIL_FS),
    glass: full(GLASS_FS),
    drops: stage(quad([rnd(drops)], ['iR'], drops), over(DROP_VS, DROP_FS, THREE.OneMinusSrcAlphaFactor).mat),
    crowns: stage(
      quad([rnd(crowns)], ['iR'], crowns),
      over('precision highp float;' + SPLASH_HEAD + SPLASH_VS, SPLASH_FS, THREE.OneMinusSrcAlphaFactor).mat,
    ),
    glints: stage(
      quad([new Float32Array(GLINTS * 4), new Float32Array(GLINTS * 4)], ['iL', 'iC'], 0),
      over(GLINT_VS, GLINT_FS, THREE.OneFactor).mat,
    ),
    bolt: stage(
      quad([new Float32Array(BOLTS * 4), new Float32Array(BOLTS * 4)], ['iA', 'iB'], 0),
      over(BOLT_VS, BOLT_FS, THREE.OneFactor).mat,
    ),
  };
  for (const k in M) (M[k].o?.material || M[k]).name = k;
}
const GLINTS = 3000,
  BOLTS = 700;
/** Have the shaders built ahead of the first rain, one a frame, so that the weather can turn without a hitch */
export function warm(later) {
  later(() => {
    if (!M) make();
    const plane = new THREE.PlaneGeometry(2, 2);
    for (const k of Object.values(M))
      later(() => {
        const r = E.renderer,
          s = k.s || new THREE.Scene().add(new THREE.Mesh(plane, k));
        r.setRenderTarget(target('r0', Math.ceil(W / 2), Math.ceil(H / 2))); // programs differ between a target and the screen
        r.compile(s, cam);
        r.setRenderTarget(null);
      });
  });
}
// the splash vertex shader needs the depth helpers, the clock and two hashes
const SPLASH_HEAD = `
uniform vec3 uCam;
uniform float uTime, uRain;
vec2 h22(vec2 p) {
  vec3 q = fract(vec3(p.xyx) * vec3(.1031, .1030, .0973));
  q += dot(q, q.yzx + 33.33);
  return fract((q.xx + q.yz) * q.zy);
}
`;
function view(c) {
  if (W !== c.T.w || H !== c.T.h) resize(c.T.w, c.T.h);
  const e = c.camera.matrixWorld.elements,
    a = c.camera.aspect;
  U.uR.value.set(e[0], e[1], e[2]).multiplyScalar(c.ty * a);
  U.uU.value.set(e[4], e[5], e[6]).multiplyScalar(c.ty);
  U.uF.value.set(-e[8], -e[9], -e[10]);
  U.uPx.value.copy(c.px);
  U.uNF.value.copy(c.nf);
  U.uRes.value.set(1 / c.px.x, 1 / c.px.y);
  U.uVP.value.copy(c.vp);
  const s = G.uSkyCol.value,
    n = G.uNight.value;
  U.uAmb.value.set(s.x * 0.8 + n * 0.075, s.y * 0.8 + n * 0.072, s.z * 0.8 + n * 0.08);
  // from above one sees the long streaks on the wet; after dark, when they are what lights the streets, that begins just over the roofs
  const y = c.camera.position.y,
    { smoothstep, lerp } = THREE.MathUtils;
  U.uHigh.value = lerp(smoothstep(y, 30, 260), smoothstep(y, 8, 95), n);
  U.uAsp.value = a;
  U.uZoom.value = 1 / c.ty;
  U.tD.value = c.D;
  const hz = dbg.P?.fog?.uniforms?.uHz?.value ?? 4.2e-5; // one density, or one for each layer of haze
  U.uAir.value = (hz.x === undefined ? hz : hz.x + 0.4 * hz.y + 0.3 * hz.z) * 1.4 + 0.0001 * G.uRain.value;
}
const draw = (c, s, t) => {
  const r = c.renderer;
  r.setRenderTarget(t);
  r.render(s.s, cam);
};

// ---- what hangs overhead ----
const roof = { t: null, cam: null, at: new V3(1e9, 0, 0), files: -1 };
/** Once, before anything is drawn: a shadow sampler must never be left without its texture */
export function openRoofMap() {
  const n = small ? 256 : 512,
    d = new THREE.DepthTexture(n, n, THREE.UnsignedIntType);
  d.compareFunction = THREE.LessEqualCompare;
  d.minFilter = d.magFilter = THREE.LinearFilter;
  roof.t = new THREE.WebGLRenderTarget(n, n, { depthTexture: d, generateMipmaps: false });
  roof.cam = new THREE.OrthographicCamera(-100, 100, 100, -100, 0, 430);
  roof.cam.name = 'roof map';
  roof.cam.up.set(0, 0, -1);
  G.tCover.value = d;
  E.renderer.setRenderTarget(roof.t);
  E.renderer.clear();
}
/** Redraw the map of roofs and decks around the eye when it has moved on or more of the city has arrived */
export function lookUp(eye) {
  const C = G.uCover.value;
  C.w = G.uWet.value > 0.004 ? 1 - THREE.MathUtils.smoothstep(eye.y, 70, 130) : 0;
  if (!C.w) return;
  if (Math.hypot(eye.x - roof.at.x, eye.z - roof.at.z) < 12 && roof.files === E.stat.files) return;
  roof.at.copy(eye);
  roof.files = E.stat.files;
  C.set(Math.round(eye.x), Math.round(eye.z), 1 / 200, C.w);
  roof.cam.position.set(C.x, 420, C.y);
  roof.cam.lookAt(C.x, 0, C.y);
  roof.cam.updateMatrixWorld();
  const r = E.renderer;
  r.setRenderTarget(roof.t);
  r.clear();
  r.render(E.shadowScene, roof.cam);
}

// ---- point lights that glint on wet ground ----
const lights = [];
/** Let more lamps streak on wet roads. pos, col: Float32Arrays of x,y,z and r,g,b; height: how far each hangs above the ground,
 *  or true when the ground is at nought and y says it. */
export function addLights(pos, col, { height = 9, power = 1 } = {}) {
  const L = { pos, col, height, power };
  lights.push(L);
  near.look = 0;
  return () => {
    lights.splice(lights.indexOf(L), 1);
    near.look = 0;
  };
}
const near = { at: new V3(1e9, 0, 0), look: 0, sum: 0 };
// The engine's street lamps are plain points with a colour called aL. They are looked up afresh, so lamps that leave with their
// cell, or are switched off, take their glint with them.
// (The small lamps of the landmark kits share one interleaved buffer: read as plain rows, it gave lamps with places for colours.)
const lampPoints = () =>
  E.scene.children.filter((o) => {
    const { aL, position } = (o.isPoints && o.geometry.attributes) || {};
    return position && aL?.itemSize === 3 && !aL.isInterleavedBufferAttribute;
  });
function gather(eye, dt) {
  const far = (U.uFar.value = Math.min(small ? 900 : 2600, 500 + eye.y * 5));
  let again = near.at.distanceTo(eye) > far * 0.04;
  if ((near.look -= dt) <= 0) {
    near.look = 2;
    let sum = lights.length;
    for (const { geometry: g } of lampPoints())
      sum += g.id + g.attributes.aL.version + Math.min(g.drawRange.count, g.attributes.position.count);
    again ||= sum !== near.sum;
    near.sum = sum;
  }
  if (!again) return;
  near.at.copy(eye);
  const g = M.glints.g,
    A = g.attributes.iL,
    B = g.attributes.iC;
  let n = 0;
  const some = (p, c, m, height, power) => {
    for (let i = 0; i < m * 3 && n < GLINTS; i += 3) {
      const x = p[i] - eye.x,
        z = p[i + 2] - eye.z,
        y = p[i + 1];
      if (c[i] <= 0 || x * x + z * z > far * far * 1.1) continue;
      A.array.set([p[i], y, p[i + 2], power], n * 4);
      B.array.set(
        [c[i], c[i + 1], c[i + 2], height === true ? Math.max(y, 2.5) : height || (y < 14 ? Math.max(y, 2.5) : 9)],
        n * 4,
      );
      n++;
    }
  };
  for (const { geometry: g } of lampPoints())
    some(g.attributes.position.array, g.attributes.aL.array, Math.min(g.drawRange.count, g.attributes.position.count), 0, 1);
  for (const L of lights) some(L.pos, L.col, L.pos.length / 3, L.height, L.power);
  g.instanceCount = n;
  for (const a of [A, B]) {
    a.clearUpdateRanges();
    a.addUpdateRange(0, n * 4);
    a.needsUpdate = true;
  }
}

// ---- passes, hooked in by weather.js ----
export const wetPass = {
  on: () => {
    const wet = G.uWet.value > 0.004;
    if (!wet && own.wet) resize(W, H); // dry again: some fifty megabytes of pictures go back to the graphics card
    return wet;
  },
  run(c, src) {
    if (!M) make();
    view(c);
    const w = Math.ceil(W / 2),
      h = Math.ceil(H / 2),
      sheen = M.sheen.uniforms;
    U.tC.value = src.texture;
    // the clouds light up where the stroke is
    const b = E.AIR?.uBolt?.value,
      k = G.uStrike.value;
    if (b && G.uFlash.value > 0) Object.assign(b, { x: k.x, y: Math.max(k.y, 0.12), z: k.z });
    let a = target('r0', w, h);
    pass(M.trace, a);
    sheen.tR0.value = a.texture;
    for (let i = 1; i <= LEVELS; i++) {
      const b = target('r' + i, w, h / 2 ** i),
        u = M.smear.uniforms;
      u.tC.value = a.texture;
      u.uWide.value = i > 2 ? 0.1 : 0;
      pass(M.smear, b);
      sheen['tR' + i].value = b.texture;
      a = b;
    }
    // lamps are lit at night, and by day in heavy rain
    const trail = (sheen.uTrail.value = 1.6 * U.uHigh.value * Math.max(G.uNight.value, 0.8 * G.uRain.value));
    if (trail > 0.01) {
      const u = M.trail.uniforms;
      let from = src;
      for (const [i, [step, keep]] of [
        [0, 0],
        [1, 0.82],
        [4.4, 0.78],
        [15, 0.5],
      ].entries()) {
        const to = target('t' + (i & 1), w, h);
        u.tC.value = from.texture;
        u.uStep.value.set(step, keep, i);
        pass(M.trail, to);
        from = to;
      }
      sheen.tTrail.value = from.texture;
    }
    const out = target('wet', W, H);
    pass(M.sheen, out);
    if (G.uNight.value > 0.05) {
      gather(c.camera.position, c.dt || 0.016);
      if (M.glints.g.instanceCount) draw(c, M.glints, out);
    }
    return out;
  },
};
// what hangs in the distance goes in before the antialiasing, so that edges seen through it stay calm
export const mistPass = {
  on: () => G.uRain.value > 0.004 || G.uFlash.value > 0.002,
  run(c, src) {
    if (!M) make();
    view(c);
    U.uGlowSky.value = E.AIR ? 0 : 1; // the sky does its own lightning when it can
    U.uAlt.value = 1 - THREE.MathUtils.smoothstep(c.camera.position.y, 900, 1500);
    const g = M.glow.uniforms;
    let a = src;
    for (const [i, k] of [8, 16, 32].entries()) {
      const b = target('glow' + i, W / k, H / k);
      g.tC.value = a.texture;
      g.uStep.value.set(1 / a.width, 1 / a.height).multiplyScalar(i ? 1 : 2);
      g.uCut.value = i ? 0 : 0.25;
      pass(M.glow, b);
      a = b;
    }
    U.tG.value = a.texture;
    U.tC.value = src.texture;
    const out = target('mist', W, H);
    pass(M.veil, out);
    return out;
  },
};
const last = new V3(),
  still = new V3(),
  rel = new V3();
export const rainPass = {
  on: mistPass.on,
  run(c, src) {
    view(c);
    // these lie on the finished picture, which may have more pixels than the scene was drawn with
    const { ow: W, oh: H } = c.T;
    U.uPx.value.copy(c.opx);
    U.uRes.value.set(W, H);
    const e = c.camera.position,
      bolt = strokes.n && U.uGlow.value > 0.004,
      rain = G.uRain.value > 0.004 && U.uAlt.value > 0,
      layer = E.camlens?.over;
    // how fast the eye itself is travelling, eased: rain slants towards a moving viewer
    if (c.dt > 1e-4) {
      still.subVectors(e, last);
      if (still.lengthSq() > 900) still.set(0, 0, 0); // a cut, not a movement
      still.divideScalar(c.dt).clampLength(0, 13); // any more and the rain would lie flat
    }
    last.copy(e);
    U.uRel.value.lerp(rel.subVectors(U.uFall.value, still), 1 - Math.exp(-(c.dt || 0) * 7));
    if (U.uRel.value.lengthSq() < 9 || c.first) U.uRel.value.copy(U.uFall.value);
    let out = src;
    if (bolt || U.uDrops.value > 0 || (rain && !layer)) {
      U.tC.value = src.texture;
      pass(M.glass, (out = target('air', W, H)));
    }
    if (bolt) draw(c, M.bolt, out);
    if (rain) {
      let to = out;
      // A camera with a focus blur goes by the depth of the city and would smear the drops hanging in front of it. If it says
      // it can (camlens.over), hand it the rain as a layer of its own, premultiplied, to lay over the finished blur.
      if (layer) {
        to = target('drops', W, H);
        c.over = to.texture;
        E.renderer.setRenderTarget(to);
        E.renderer.setClearColor(0, 0);
        E.renderer.clear();
      }
      if (e.y < 260) draw(c, M.crowns, to);
      draw(c, M.drops, to);
    }
    return out;
  },
};
/** the materials and shared uniforms, for tuning from the console */
export const parts = () => ({ M, U, own });
export const setGlow = (x) => (U.uGlow.value = x);
export const setWind = (x, z, dt) => {
  U.uWind.value.set(x, z);
  U.uFall.value.set(x, -8.6, z);
  U.uGone.value.addScaledVector(U.uFall.value, dt);
};
export const setDrops = (x) => (U.uDrops.value = x);
export const setSmall = (x) => (small = x);

// ---- the shape of a stroke ----
const strokes = { n: 0 };
/** Grow a forked stroke from the cloud at (x, z) down to the ground */
export function growBolt(x, z, top = 1250) {
  if (!M) make();
  const A = M.bolt.g.attributes.iA,
    B = M.bolt.g.attributes.iB;
  let n = 0;
  const seg = (a, b, w) => {
    if (n >= BOLTS) return;
    A.array.set([a[0], a[1], a[2], w], n * 4);
    B.array.set([b[0], b[1], b[2], w], n * 4);
    n++;
  };
  const R = () => Math.random() - 0.5;
  // walk downwards in uneven steps, changing its mind; throw off weaker branches that die in the air
  const walk = (p, dx, dz, w, floor, depth) => {
    let kx = R() * 0.7,
      kz = R() * 0.7;
    while (p[1] > floor && n < BOLTS) {
      const s = (14 + Math.random() * 34) * (depth ? 0.8 : 1);
      if (Math.random() < 0.42) {
        kx = R() * 1.5;
        kz = R() * 1.5;
      }
      const q = [
        p[0] + (dx + kx + R() * 0.9) * s,
        Math.max(p[1] - s * (0.55 + Math.random() * 0.6), 0),
        p[2] + (dz + kz + R() * 0.9) * s,
      ];
      seg(p, q, w);
      if (depth < 3 && Math.random() < (depth ? 0.1 : 0.17)) {
        const a = Math.random() * 6.283,
          f = 0.45 + Math.random() * 0.75;
        walk(
          q,
          Math.cos(a) * f,
          Math.sin(a) * f,
          w * (0.35 + Math.random() * 0.3),
          q[1] * (0.35 + Math.random() * 0.5),
          depth + 1,
        );
      }
      if (depth) w *= 0.965;
      p = q;
    }
  };
  walk([x + R() * 500, top, z + R() * 500], 0, 0, 1, 1, 0);
  strokes.n = n;
  M.bolt.g.instanceCount = n;
  for (const a of [A, B]) {
    a.clearUpdateRanges();
    a.addUpdateRange(0, n * 4);
    a.needsUpdate = true;
  }
}
