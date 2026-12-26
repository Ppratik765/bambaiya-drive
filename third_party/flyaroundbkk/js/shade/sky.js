// The air: atmosphere, clouds, moon and stars, the haze laid over the city and the shafts of light in it.
// The sky is painted once into a wide panorama (x: azimuth, y: square root of the sine of the elevation, so the
// horizon gets most of the rows) and only repainted when the hour, the weather or the wind has changed it.
import { CITY } from '../city.js';
import { SKYUV, COMMON, LAMPMAP, WIN } from './common.js';
const CLOUDSH = COMMON.match(/float cloudSh[\s\S]*?\n}/)[0]; // cloud shade, exactly as the ground sees it
// the middle of town in the sky's kilometres, east and south
const MIDDLE = (CITY.middle || [0, 0]).map((v, i) => ((i ? -v : v) / 1000).toFixed(3)).join(', ');
export const ATMO = `
const vec3 BR = vec3(5.802, 13.558, 33.1) * 1e-3;
const float RG = 6360., RT = 6460.;
uniform float uHaze;
float sph(vec3 o, vec3 d, float r) {
  float b = dot(o, d), c = dot(o, o) - r * r, h = b * b - c;
  return h < 0. ? -1. : -b + sqrt(h);
}
vec3 ext(float h) {
  float m = 4.44e-3 * uHaze * exp(-h / 1.2);
  return BR * exp(-h / 8.) + m + vec3(.65, 1.881, .085) * 1e-3 * max(0., 1. - abs(h - 25.) / 15.);
}
// sunlight left after its way through the air
vec3 sunT(vec3 p, vec3 s) {
  float t = sph(p, s, RT);
  float b = dot(p, s);
  if (b < 0. && dot(p, p) - b * b < RG * RG) return vec3(0.);
  vec3 o = vec3(0.);
  float dt = t / 10.;
  for (int i = 0; i < 10; i++) {
    float x = (float(i) + .5) / 10.;
    o += ext(length(p + s * x * x * t) - RG) * 2. * x * dt;
  }
  return exp(-o);
}
vec3 sky(vec3 d, vec3 s, out vec3 Tr) {
  vec3 o = vec3(0., RG + .05, 0.);
  float t = sph(o, d, RT);
  vec3 L = vec3(0.), T = vec3(1.);
  float mu = dot(d, s), pr = .0596831 * (1. + mu * mu), g = .78, g2 = g * g,
        pm = .1193662 * ((1. - g2) * (1. + mu * mu)) / ((2. + g2) * pow(1. + g2 - 2. * g * mu, 1.5));
  float last = 0.;
  for (int i = 0; i < 22; i++) {
    float x = (float(i) + 1.) / 22.;
    float q = x * x * t, dt = q - last;
    vec3 p = o + d * (last + dt * .5);
    last = q;
    float h = length(p) - RG;
    vec3 R = BR * exp(-h / 8.);
    float M = 3.996e-3 * uHaze * exp(-h / 1.2);
    vec3 e = ext(h), st = sunT(p, s), St = exp(-e * dt);
    vec3 S = st * (R * pr + M * pm) + (R + M) * (st * .035 + vec3(.010, .016, .028) * smoothstep(-.12, .10, s.y));
    L += T * (S - S * St) / max(e, 1e-6);
    T *= St;
  }
  Tr = T;
  return L * 20.;
}
`;
// One slice of a small tiling volume of noise, made on the graphics card at start-up.
//   r: billows (soft noise pushed into round lumps), g: round cells in three sizes, b: finer cells, a: soft noise
// Nothing in r is smaller than an eighth of the volume: it is magnified most, and finer lumps would show the lattice.
export const VOL_FS = `
precision highp float;
varying vec2 vUv;
uniform float uZ;
uvec3 pcg(uvec3 v) {
  v = v * 1664525u + 1013904223u;
  v.x += v.y * v.z;
  v.y += v.z * v.x;
  v.z += v.x * v.y;
  v ^= v >> 16u;
  v.x += v.y * v.z;
  v.y += v.z * v.x;
  v.z += v.x * v.y;
  return v;
}
vec3 h33(vec3 p, float n) { return vec3(pcg(uvec3(mod(p + n * 4., n)) + uint(n) * 57u) >> 8u) / 16777215.; }
float cells(vec3 p, float n) {
  p *= n;
  vec3 i = floor(p), f = p - i;
  float m = 9.;
  for (int z = -1; z < 2; z++)
    for (int y = -1; y < 2; y++)
      for (int x = -1; x < 2; x++) {
        vec3 o = vec3(x, y, z), r = o + h33(i + o, n) - f;
        m = min(m, dot(r, r));
      }
  return clamp(1. - sqrt(m) * 1.05, 0., 1.);
}
float soft(vec3 p, float n) {
  p *= n;
  vec3 i = floor(p), f = p - i, u = f * f * f * (f * (f * 6. - 15.) + 10.);
  float s = 0.;
  for (int k = 0; k < 8; k++) {
    vec3 o = vec3(k & 1, (k >> 1) & 1, k >> 2), w = mix(1. - u, u, o);
    s += dot(h33(i + o, n) * 2. - 1., f - o) * w.x * w.y * w.z;
  }
  return s;
}
void main() {
  vec3 p = vec3(vUv, uZ);
  float a = .5 + .62 * (soft(p, 4.) + .5 * soft(p, 8.) + .25 * soft(p, 16.)), a2 = .5 + .70 * (soft(p, 4.) + .45 * soft(p, 8.));
  float c4 = cells(p, 4.), c8 = cells(p, 8.), w2 = c4 * .68 + c8 * .32;
  float w = c4 * .58 + c8 * .28 + cells(p, 16.) * .14;
  float fine = cells(p, 9.) * .6 + cells(p, 18.) * .4;
  gl_FragColor = vec4(clamp((a2 - (1. - w2) * .62) / .62 + .12, 0., 1.), w, fine, a);
}
`;

// For Windows (see WIN in common.js) the same clouds are written so that each density function stands in the program once: the look at a place and
// the looks from there toward the sun are turns of one loop, and the sunlight at the heights of the five kinds is worked out in another.
export const SKY_FS = `${WIN ? '\n#define WIN 1' : ''}
precision highp float;
precision highp sampler3D;
varying vec2 vUv;
uniform vec3 uSun, uMoon;
uniform float uNight, uTime;
uniform vec4 uCl;    // how much of each: fair-weather cumulus, broken high deck, far towers, cirrus
uniform vec4 uDk;    // low rain deck, storm in it, haze per km at the ground, smog
uniform vec3 uAmb;   // mean light of the sky dome
uniform vec3 uOver;  // underside of the deck by day
uniform vec3 uCity;  // town light thrown up into the air after dark
uniform vec3 uAirR;  // air beneath the deck
uniform float uWarm, uNoon, uEx;  // golden hour, high sun, exposure
uniform vec3 uSlit;  // low sun let in under the edge of the deck
uniform vec4 uTwA[7], uTwB[7];  // far towers: x, z, radius, top (km) ; anvil, seed, strength, lean
uniform sampler2D tNoise;
uniform sampler3D tVol;
uniform vec2 uAt;  // where the painter stands, km east and south: the low clouds belong to places, so flying passes under them
uniform vec2 uTexel;  // size of one texel of the panorama, radians: across, up (at 6 degrees)
${ATMO}
const float CB = .95, CT = 2.5;  // cumulus base and depth, km
float hg(float m, float g) { return (1. - g * g) / pow(1. + g * g - 2. * g * m, 1.5); }
float sat(float x) { return clamp(x, 0., 1.); }
float remap(float x, float a, float b) { return sat((x - a) / (b - a)); }
// the last light runs through orange, not straight to red: light bounced on its way fills some green back in
vec3 sunAt(float h) {
  vec3 t = sunT(vec3(0., RG + h, 0.), uSun);
  return max(t, t.r * vec3(1., .36, .10)) * 20.;
}
#ifdef WIN
vec3 gSt[5];  // sunlight at 1.2, 2.2, 4.3, 9 and 10 km
#endif
// flat noise with the right blur for how much of it one texel covers
vec4 fl(vec2 p, float foot) { return textureLod(tNoise, p, max(0., log2(foot * 512.))); }
// light that comes out of a cloud after a depth o: once, a few times and many times scattered
vec3 glow(float o, float mu, vec3 st) {
  return st * (exp(-o) * min(hg(mu, .74), 9.) * .085 + exp(-o * .40) * hg(mu, .32) * .21 + exp(-o * .11) * .078);
}
// what the air between here and a cloud leaves of it
float seen(float t, float y) { return exp(-uDk.z * min(t, 1.5 / max(y, .012)) - .0065 * t); }

// ---- fair-weather cumulus: flat floors, tops that tower where the cover is thickest ----
vec2 cuAt(vec2 p) { return p + uAt + uTime * vec2(.0065, .0025); }
float cuMap(vec2 q) {
  float m = textureLod(tNoise, q * .0165, 0.).g * .58 + textureLod(tNoise, q * .049 + .37, 0.).r * .42;
  float lo = mix(.70, .40, uCl.x);
  return smoothstep(lo, lo + .20, m);
}
#ifndef WIN
// above nought there is cloud, and the larger the number the further inside it
float cuLow(vec3 p) {
  float h = (p.y - CB) / CT;
  if (h < 0. || h > 1.) return 0.;
  vec3 q = p;
  q.xz = cuAt(p.xz);
  float c = cuMap(q.xz);
  if (c < .06) return 0.;
  float top = .15 + .85 * c * c, f = c * smoothstep(-.01, .05, h) * (1. - smoothstep(top * .30, top, h));
  return textureLod(tVol, q.xzy * vec3(.21, .21, .27), 0.).r - 1. + f * 1.08;
}
float cu(vec3 p) {
  float b = cuLow(p);
  if (b <= 0.) return 0.;
  vec3 q = vec3(cuAt(p.xz), p.y - uTime * .002).xzy;
  float big = textureLod(tVol, q.xzy * .62, 0.).g - .45, small = textureLod(tVol, q.xzy * 2.05 + .3, 0.).b - .45;
  return sat((b - .23 + big * 1.05 + small * .42) * 6.);
}
#endif
float shell(float t, float r) { return exp(ceil(log(t) / log(1. + r)) * log(1. + r)); }
#ifdef WIN
float cuLow(vec3 p) {
  float h = (p.y - CB) / CT, r = 0.;
  vec3 q = p;
  q.xz = cuAt(p.xz);
  float c = cuMap(q.xz);
  if (c >= .06 && h >= 0. && h <= 1.) {
    float top = .15 + .85 * c * c, f = c * smoothstep(-.01, .05, h) * (1. - smoothstep(top * .30, top, h));
    r = textureLod(tVol, q.xzy * vec3(.21, .21, .27), 0.).r - 1. + f * 1.08;
  }
  return r;
}
void cumulus(vec3 d, float mu, inout vec3 S, inout float A, vec3 L) {
  // every ray steps on the same shells around the eye, so neighbours agree about small clouds
  float t0 = CB / d.y, t1 = min((CB + CT) / d.y, t0 + 24.), t = shell(t0, .018), dc = t * .018, df = dc / 5., lo = t, at = 0., B = 1.;
  vec3 st = gSt[1], C = vec3(0.), sd = normalize(uSun + vec3(0., .03, 0.));
  bool in_ = false;
  int gap = 0;
  for (int i = 0; i < 170; i++) {
    if (t > t1 || B < .015) break;
    vec3 p = d * t;
    float D = 0., o = 0.;
    for (int k = 0; k < 6; k++) {  // here, then on the way to the sun
      vec2 w = k == 0 ? vec2(0.) : k == 1 ? vec2(.04, .08) : k == 2 ? vec2(.13, .15) : k == 3 ? vec2(.34, .32) : k == 4 ? vec2(.85, .75) : vec2(1.8, 1.1);
      vec3 u = p + sd * w.x;
      float b = cuLow(u);
      if (k > 2) b = sat(b * 4. - .5);
      else if (in_ && b > 0.) {
        vec3 q = vec3(cuAt(u.xz), u.y - uTime * .002);
        b = sat((b - .23 + (textureLod(tVol, q * .62, 0.).g - .45) * 1.05 + (textureLod(tVol, q * 2.05 + .3, 0.).b - .45) * .42) * 6.);
      }
      o += b * w.y;
      if (k == 0) D = b;
      if (!in_ || D <= .004) break;
    }
    if (!in_) {
      if (D > 0.) {
        in_ = true;
        gap = 0;
        dc = t * .018;
        df = dc / 5.;
        t = max(t - dc, lo);
      } else t *= 1.018;
    } else {
      if (D > .004) {
        gap = 0;
        float h = (p.y - CB) / CT;
        // the sky lights the tops, the sunlit town the floors
        vec3 am = uAmb * (.34 + .80 * sat(h * 1.8)) * (1. - .30 * D) + st * vec3(1., .93, .82) * max(uSun.y, 0.) * .022 * exp(-h * 4.) +
                  uCity * (1.35 * exp(-h * 9.) * (1. - .5 * D) + .16);
        vec3 li = glow(o * 13., mu, st) * (1. - .22 * exp(-D * 6.)) + am;
        float a = 1. - exp(-D * df * 30.);
        C += B * a * li;
        at += B * a * t;
        B *= 1. - a;
      } else if (++gap > 7) {
        in_ = false;
        t = shell(t, .018);
      }
      t += df;
      lo = t;
    }
  }
  if (B <= .995) {
    S += A * mix(L * (1. - B), C, seen(at / (1. - B), d.y));
    A *= B;
  }
}
// ---- far towers: cumulus congestus and thunderheads with anvils, tens of kilometres off ----
float tower(vec3 p, vec4 a, vec4 b, bool fine) {
  float H = a.w - .8, h = (p.y - .8) / H, den = 0.;
  if (h >= 0. && h <= 1.06) {
    vec2 q = p.xz - a.xy - vec2(b.w, b.w * .4) * h * h;
    vec3 s = p + b.y * vec3(3.1, 0., 5.7);
    float n = textureLod(tVol, s.xzy * vec3(.050, .050, .042), 0.).g, lump = textureLod(tVol, s.xzy * vec3(.125, .125, .105) + .4, 0.).g, m = -1.;
    // a family of turrets: one tall, the others stepping down along the flank that feeds it
    for (int k = 0; k < 5; k++) {
      float g = float(k), z = h / (k == 0 ? 1. : .80 - .15 * g), z3 = z * z * z;
      vec2 o = k == 0 ? vec2(0.) : vec2(cos(b.y + g * .35), sin(b.y + g * .35)) * (.42 + .40 * g) * (k == 2 ? -.8 : 1.);
      float r = (k == 0 ? .98 : .82 - .05 * g) * (1.20 - .44 * z) * sqrt(max(1. - z3 * z3, 0.));
      m = max(m, z > 1.1 ? -1. : r - length(q / a.z - o));
    }
    den = m + (n - .52) * 1.05 + (lump - .52) * .80;
    // the anvil: ice spread under the ceiling of the weather, its floor sloping up and away downwind
    if (b.x > .01) {
      vec2 w = q - vec2(.92, .37) * a.z * b.x * .75;
      float r = length(vec2(dot(w, vec2(.92, .37)) * .62, dot(w, vec2(-.37, .92)))) / (a.z * (.85 + .75 * b.x));
      float fib = textureLod(tVol, vec3(dot(s.xz, vec2(.92, .37)) * .016, dot(s.xz, vec2(-.37, .92)) * .06, s.y * .04), 0.).a;
      float fl0 = .70 + .22 * sat(r), band = smoothstep(fl0 - .05, fl0 + .06, h + (lump - .5) * .10) * (1. - smoothstep(.96, 1.02, h));
      den = max(den, (1. - r + (fib - .5) * 1.5 + (n - .5) * .5) * .5 * band - (1. - band) * .5);
    }
    den *= smoothstep(0., .03, h);
    if (fine && den > 0.) {
      float e = textureLod(tVol, s.xzy * .30, 0.).g * .6 + textureLod(tVol, s.xzy * .83 + .2, 0.).b * .4;
      den -= (1. - e) * .34 * (1. - .65 * smoothstep(.80, .92, h) * b.x);
    }
  }
  return sat(den * 3.6);
}
void towers(vec3 d, float mu, inout vec3 S, inout float A, vec3 L) {
  vec3 sd = normalize(uSun + vec3(0., .03, 0.));
  for (int i = 0; i < 7; i++) {
    vec4 a = uTwA[i], b = uTwB[i];
    float R = a.z * (2.4 + 1.1 * b.x), q2 = dot(d.xz, d.xz), q1 = dot(d.xz, a.xy), D2 = q1 * q1 - q2 * (dot(a.xy, a.xy) - R * R), D1 = sqrt(max(D2, 0.));
    float t0 = max((q1 - D1) / q2, .8 / max(d.y, .004)), t1 = min((q1 + D1) / q2, a.w * 1.05 / max(d.y, .004));
    if (D2 > 0. && b.z >= .01 && A >= .02 && t1 > t0) {
      float t = shell(t0, .0065), dc = t * .0065, df = dc / 4., lo = t, B = 1.;
      vec3 C = vec3(0.);
      bool in_ = false;
      int gap = 0;
      for (int k = 0; k < 140; k++) {
        if (t > t1 || B < .02) break;
        vec3 p = d * t;
        float D = 0., o = 0.;
        for (int j = 0; j < 5; j++) {  // here, then on the way to the sun
          vec2 w = j == 0 ? vec2(0.) : j == 1 ? vec2(.22, .42) : j == 2 ? vec2(.75, .85) : j == 3 ? vec2(1.8, 1.5) : vec2(4., 2.6);
          float x = tower(p + sd * w.x, a, b, in_ && j < 2);
          o += x * w.y;
          if (j == 0) D = x;
          if (!in_ || D <= .004) break;
        }
        if (!in_) {
          if (D > 0.) {
            in_ = true;
            gap = 0;
            t = max(t - dc, lo);
          } else t += dc;
        } else {
          if (D > .004) {
            gap = 0;
            float h = sat(p.y / 11.);
            vec3 li = glow(o * 1.5, mu, mix(gSt[0], gSt[3], sqrt(h))) * (1. - .4 * exp(-D * 7.)) + uAmb * (.40 + .55 * h) * (1. - .25 * D) +
                      uCity * .35 * exp(-p.y * .4);
            float ac = 1. - exp(-D * df * 3.6);
            C += B * ac * li;
            B *= 1. - ac;
          } else if (++gap > 6) in_ = false;
          t += df;
          lo = t;
        }
      }
      if (B <= .995) {
        B = mix(1., B, b.z * uCl.z);
        C *= b.z * uCl.z;
        float f = exp(-uDk.z * .42 * min(length(a.xy), 1.5 / max(d.y, .012)) - .0022 * length(a.xy));
        S += A * mix(L * (1. - B), C, f);
        A *= B;
      }
    }
  }
}
#else
void cumulus(vec3 d, float mu, inout vec3 S, inout float A, vec3 L) {
  if (uCl.x < .02 || d.y < .024) return;
  // every ray steps on the same shells around the eye, so neighbours agree about small clouds
  float t0 = CB / d.y, t1 = min((CB + CT) / d.y, t0 + 24.), t = shell(t0, .018), dc = t * .018, df = dc / 5., lo = t, at = 0.;
  vec3 st = sunAt(2.2), C = vec3(0.), sd = normalize(uSun + vec3(0., .03, 0.));
  float B = 1.;
  bool in_ = false;
  int gap = 0;
  for (int i = 0; i < 170; i++) {
    if (t > t1 || B < .015) break;
    vec3 p = d * t;
    if (!in_) {
      if (cuLow(p) > 0.) {
        in_ = true;
        gap = 0;
        dc = t * .018;
        df = dc / 5.;
        t = max(t - dc, lo);
      } else t *= 1.018;
      continue;
    }
    float D = cu(p);
    if (D > .004) {
      gap = 0;
      float o = (cu(p + sd * .04) * .08 + cu(p + sd * .13) * .15 + sat(cuLow(p + sd * .34) * 4. - .5) * .32 +
                 sat(cuLow(p + sd * .85) * 4. - .5) * .75 + sat(cuLow(p + sd * 1.8) * 4. - .5) * 1.1) * 13.;
      float h = (p.y - CB) / CT;
      // the sky lights the tops, the sunlit town the floors
      vec3 am = uAmb * (.34 + .80 * sat(h * 1.8)) * (1. - .30 * D) + st * vec3(1., .93, .82) * max(uSun.y, 0.) * .022 * exp(-h * 4.) +
                uCity * (1.35 * exp(-h * 9.) * (1. - .5 * D) + .16);
      vec3 li = glow(o, mu, st) * (1. - .22 * exp(-D * 6.)) + am;
      float a = 1. - exp(-D * df * 30.);
      C += B * a * li;
      at += B * a * t;
      B *= 1. - a;
    } else if (++gap > 7) {
      in_ = false;
      t = shell(t, .018);
    }
    t += df;
    lo = t;
  }
  if (B > .995) return;
  float f = seen(at / (1. - B), d.y);
  C = mix(L * (1. - B), C, f);
  S += A * C;
  A *= B;
}

// ---- far towers: cumulus congestus and thunderheads with anvils, tens of kilometres off ----
float tower(vec3 p, int i, bool fine) {
  vec4 a = uTwA[i], b = uTwB[i];
  float y = p.y - .8, H = a.w - .8, h = y / H;
  if (h < 0. || h > 1.06) return 0.;
  vec2 q = p.xz - a.xy - vec2(b.w, b.w * .4) * h * h;
  vec3 s = p + b.y * vec3(3.1, 0., 5.7);
  float n = textureLod(tVol, s.xzy * vec3(.050, .050, .042), 0.).g;
  float lump = textureLod(tVol, s.xzy * vec3(.125, .125, .105) + .4, 0.).g;
  // a family of turrets: one tall, the others stepping down along the flank that feeds it
  float m = -1.;
  for (int k = 0; k < 5; k++) {
    float g = float(k), top = k == 0 ? 1. : .80 - .15 * g, z = h / top;
    if (z > 1.1) continue;
    vec2 o = k == 0 ? vec2(0.) : vec2(cos(b.y + g * .35), sin(b.y + g * .35)) * (.42 + .40 * g) * (k == 2 ? -.8 : 1.);
    float r = (k == 0 ? .98 : .82 - .05 * g) * (1.20 - .44 * z) * sqrt(max(1. - pow(z, 6.), 0.));
    m = max(m, r - length(q / a.z - o));
  }
  float den = m + (n - .52) * 1.05 + (lump - .52) * .80;
  // the anvil: ice spread under the ceiling of the weather, its floor sloping up and away downwind
  if (b.x > .01) {
    vec2 w = q - vec2(.92, .37) * a.z * b.x * .75;
    float r = length(vec2(dot(w, vec2(.92, .37)) * .62, dot(w, vec2(-.37, .92)))) / (a.z * (.85 + .75 * b.x));
    float fib = textureLod(tVol, vec3(dot(s.xz, vec2(.92, .37)) * .016, dot(s.xz, vec2(-.37, .92)) * .06, s.y * .04), 0.).a;
    float fl0 = .70 + .22 * sat(r), band = smoothstep(fl0 - .05, fl0 + .06, h + (lump - .5) * .10) * (1. - smoothstep(.96, 1.02, h));
    den = max(den, (1. - r + (fib - .5) * 1.5 + (n - .5) * .5) * .5 * band - (1. - band) * .5);
  }
  den *= smoothstep(0., .03, h);
  if (den <= 0.) return 0.;
  if (fine) {
    float e = textureLod(tVol, s.xzy * .30, 0.).g * .6 + textureLod(tVol, s.xzy * .83 + .2, 0.).b * .4;
    den -= (1. - e) * .34 * (1. - .65 * smoothstep(.80, .92, h) * b.x);
  }
  return sat(den * 3.6);
}
void towers(vec3 d, float mu, inout vec3 S, inout float A, vec3 L) {
  if (uCl.z < .01 || d.y > .52) return;
  vec3 sLo = sunAt(1.2), sHi = sunAt(9.),
       sd = normalize(uSun + vec3(0., .03, 0.));
  for (int i = 0; i < 7; i++) {
    vec4 a = uTwA[i], b = uTwB[i];
    float R = a.z * (2.4 + 1.1 * b.x), q2 = dot(d.xz, d.xz), q1 = dot(d.xz, a.xy), D2 = q1 * q1 - q2 * (dot(a.xy, a.xy) - R * R);
    if (D2 <= 0. || b.z < .01 || A < .02) continue;
    D2 = sqrt(D2);
    float t0 = max((q1 - D2) / q2, .8 / max(d.y, .004)), t1 = min((q1 + D2) / q2, a.w * 1.05 / max(d.y, .004));
    if (t1 <= t0) continue;
    float t = shell(t0, .0065), dc = t * .0065, df = dc / 4., lo = t, B = 1.;
    vec3 C = vec3(0.);
    bool in_ = false;
    int gap = 0;
    for (int k = 0; k < 140; k++) {
      if (t > t1 || B < .02) break;
      vec3 p = d * t;
      if (!in_) {
        if (tower(p, i, false) > 0.) {
          in_ = true;
          gap = 0;
          t = max(t - dc, lo);
        } else t += dc;
        continue;
      }
      float D = tower(p, i, true);
      if (D > .004) {
        gap = 0;
        float o = tower(p + sd * .22, i, true) * .42 + tower(p + sd * .75, i, false) * .85 + tower(p + sd * 1.8, i, false) * 1.5 +
                  tower(p + sd * 4., i, false) * 2.6;
        float h = sat(p.y / 11.);
        vec3 li = glow(o * 1.5, mu, mix(sLo, sHi, sqrt(h))) * (1. - .4 * exp(-D * 7.)) + uAmb * (.40 + .55 * h) * (1. - .25 * D) +
                  uCity * .35 * exp(-p.y * .4);
        float ac = 1. - exp(-D * df * 3.6);
        C += B * ac * li;
        B *= 1. - ac;
      } else if (++gap > 6) in_ = false;
      t += df;
      lo = t;
    }
    if (B > .995) continue;
    B = mix(1., B, b.z * uCl.z);
    C *= b.z * uCl.z;
    float f = exp(-uDk.z * .42 * min(length(a.xy), 1.5 / max(d.y, .012)) - .0022 * length(a.xy));
    C = mix(L * (1. - B), C, f);
    S += A * C;
    A *= B;
  }
}
#endif

// ---- thin decks seen from below ----
// a broken deck of cloudlets near 4 km: catches the last light on its underside
float acAt(vec2 q, float foot) {
  vec2 w = fl(q * .021 + .7, foot * .021).ga - .5;
  float m = fl(q * .0085 + w * .03 + .11, foot * .0085).r * .62 + fl(q * .027 + .3, foot * .027).b * .38;
  float lo = mix(.74, .44, uCl.y), cover = smoothstep(lo - .05, lo + .26, m);
#ifndef WIN
  if (cover < .01) return 0.;
#endif
  // cloudlets in ranks across the wind; too far off to tell apart, they run together
  vec2 r = vec2(q.x * .93 + q.y * .37, q.y * .93 - q.x * .37);
  float c = mix(.44, textureLod(tVol, vec3(r * vec2(.17, .25) + w * .22, .3), 0.).g, 1. - smoothstep(.10, .45, foot)),
        f = mix(.42, textureLod(tVol, vec3(r * vec2(.55, .75) + w * .5, .7), 0.).b, 1. - smoothstep(.03, .14, foot));
#ifdef WIN
  if (cover < .01) cover = -9.;
#endif
  return sat((cover * 1.02 - (1. - c) * .72 - (1. - f) * .26 + .12) * 1.7);
}
void altocumulus(vec3 d, float mu, inout vec3 S, inout float A, vec3 L) {
#ifndef WIN
  if (uCl.y < .02) return;
#endif
  const float H = 4.3;
  float by = d.y * 6360., t = -by + sqrt(by * by + 2. * 6360. * H);
  vec2 q = d.xz * t + uAt + uTime * vec2(.010, .004);
  float foot = t * uTexel.y / max(d.y, .03) * .6;
#ifdef WIN
  vec2 sx = normalize(uSun.xz) * min(1. / max(abs(uSun.y), .12), 7.);
  float D = 0., o = 0.;
  for (int k = 0; k < 4; k++) {
    vec2 w = k == 0 ? vec2(0.) : k == 1 ? vec2(.07, .5) : k == 2 ? vec2(.20, .8) : vec2(.5, 1.);
    float x = acAt(q + sx * w.x, foot);
    o += x * w.y;
    if (k == 0) D = x;
    if (D < .004) break;
  }
  vec3 st = gSt[2];
#else
  float D = acAt(q, foot);
  if (D < .004) return;
  vec2 sx = normalize(uSun.xz) * min(1. / max(abs(uSun.y), .12), 7.);
  float o = acAt(q + sx * .07, foot) * .5 + acAt(q + sx * .20, foot) * .8 + acAt(q + sx * .5, foot);
  vec3 st = sunAt(H);
#endif
  // when the sun is low its light comes in under the deck, so thick parts burn instead of going dark
  float under = (1. - smoothstep(.02, .20, uSun.y));
  vec3 li = glow(o * mix(1.7, .75, under) + D * .5, mu, st) * mix(1., 1.35, under) + uAmb * mix(.8, .62, D) + uCity * .55;
  float al = (1. - exp(-D * (1.2 + 3.4 * D))) * .95, f = seen(t, d.y);
  S += A * mix(L * al, li * al, f);
  A *= 1. - al;
}
// ice cloud near 10 km, combed out by the wind
void cirrus(vec3 d, float mu, inout vec3 S, inout float A, vec3 L) {
#ifndef WIN
  if (uCl.w < .02) return;
#endif
  const float H = 10.;
  float by = d.y * 6360., t = -by + sqrt(by * by + 2. * 6360. * H);
  vec2 q = d.xz * t + uAt + uTime * vec2(.02, .006);
  q = vec2(q.x * .94 + q.y * .34, -q.x * .34 + q.y * .94);
  float foot = t * uTexel.y / max(d.y, .05) * .5;
  vec2 w = fl(q * .0061, foot * .006).rb - .5;
  float m = fl(q * .0043 + .21 + w * .05, foot * .0043).g;
  float s = fl(q * vec2(.0055, .046) + w * vec2(.08, .32), foot * .03).r * .52 + fl(q * vec2(.019, .15) + w * vec2(.22, .80), foot * .09).b * .33 +
            fl(q * vec2(.07, .52) + w * vec2(.4, 1.6), foot * .3).g * .15;
  float D = smoothstep(.40, .74, m) * smoothstep(.30, .80, s) * uCl.w;
#ifdef WIN
  vec3 st = gSt[4];
#else
  if (D < .004) return;
  vec3 st = sunAt(H);
#endif
  vec3 li = st * (hg(mu, .62) * .06 + .13) + uAmb * .5 + uCity * .06;
  float al = (1. - exp(-D * 1.7)) * .85, f = exp(-uDk.z * min(t, 1.5 / max(d.y, .012)) - .0016 * t);
  S += A * mix(L * al, li * al, f);
  A *= 1. - al;
}

// ---- the low deck of a wet day: a heavy, smoky ceiling with darker scud torn off beneath it ----
vec3 ceiling(vec3 d, float mu, out float al) {
  float k = 1. / (d.y + .030), H = .62;
  vec2 q = d.xz * k * H + uAt + uTime * vec2(.011, .004), wd = vec2(.83, .55);
  float foot = H * k * k * uTexel.y * .35;
  vec2 w1 = fl(q * .043, foot * .043).rg - .5;
  vec2 w2 = fl(q * .11 + w1 * .16, foot * .11).gb - .5;
  float big = fl(q * .031 + w1 * .05 + .5, foot * .031).b, mid = fl(q * .096 + w1 * .20, foot * .096).r,
        sm = fl(q * .29 + w2 * .26, foot * .29).g, fine = fl(q * .85 + w2 * .7, foot * .85).b;
  float th = big * .46 + mid * .34 + sm * .14 + fine * .06;  // how low and heavy it hangs here
  vec2 e = wd * .55;
  float th2 = fl((q + e) * .031 + w1 * .05 + .5, foot * .031).b * .46 + fl((q + e) * .096 + w1 * .20, foot * .096).r * .34 +
              fl((q + e * .5) * .29 + w2 * .26, foot * .29).g * .14 + fine * .06;
  float thin = (1. - smoothstep(.37, .64, th)), rel = clamp((th2 - th) * 4., -.5, .5);
  // scud: long torn rags drawn out by the wind
  vec2 p = vec2(dot(q, wd), dot(q, vec2(-wd.y, wd.x))) * 1.5;
  vec2 w3 = fl(p * vec2(.05, .09) + .2, foot * .1).rb - .5;
  float rag = fl(p * vec2(.040, .115) + w3 * vec2(.10, .22), foot * .09).r * .60 +
              fl(p * vec2(.13, .33) + w3 * vec2(.3, .55), foot * .27).g * .28 + fl(p * vec2(.40, .95) + w2 * .5, foot * .8).b * .12;
  float sc = smoothstep(.465, .64, rag) * (.80 + .15 * uDk.y);
  float day = .50 + .85 * thin * thin + rel * .35, town = .52 + .74 * thin + rel * .42;
  float az = fl(vec2(atan(d.x, -d.z) / 6.2831853, .37) * vec2(1., .5), .02).g;
  // strongest over the middle of town
  vec2 mid0 = d.xz * min(k, 16.) * H + uAt - vec2(${MIDDLE});
  vec3 up = uCity * vec3(1., .96, 1.03) * (.62 + .8 * az) * (.72 + .55 * exp(-dot(mid0, mid0) * .035));
  vec3 c = uOver * day * (1. + .55 * pow(max(mu, 0.), 4.) * thin) + up * town;
  c = mix(c, uOver * .46 + up * vec3(.26, .31, .38), sc);
  c = mix(c, c * (.62 + .5 * thin), uDk.y);
  al = smoothstep(.12, .75, uDk.x + (th - .5) * .9 + sc * .2);
  return c;
}

void main() {
  float az = (vUv.x - .5) * 6.2831853, y = vUv.y * vUv.y, c = sqrt(max(0., 1. - y * y));
  vec3 d = vec3(sin(az) * c, y, -cos(az) * c), T;
  vec3 L = sky(normalize(vec3(d.x, max(d.y, .004), d.z)), uSun, T);
  float town = .72 + .56 * fl(vec2(vUv.x * 2., .61), .03).r;  // the city is not equally bright all the way round
  L += uNight * vec3(.0028, .0060, .0175) * (.45 + .55 * d.y);
  // town light: a warm band along the horizon, thinning out fast into the dark
  L += uCity * town * (vec3(1.75, 1.45, 1.02) * exp(-d.y * 19.) + .50 * exp(-d.y * 5.) + .10 * exp(-d.y * 1.5));
  // under a high sun light bounces about in the damp low air until the horizon is nearly white
  L *= 1. + uNoon * (.02 + .85 * exp(-d.y * 5.5));
  L = mix(L, dot(L, vec3(.3, .55, .15)) * vec3(.955, 1., 1.05), .55 * exp(-d.y * 9.) * smoothstep(0., .3, uSun.y));
  // smog takes the blue out of the sky and leaves it milky
  float grey = dot(L, vec3(.3, .55, .15));
  L = mix(L, grey * vec3(1.05, 1., .92), uDk.w * .72 * exp(-d.y * 1.1));
  float mu = dot(d, uSun), mm = max(dot(d, uMoon), 0.), nm = uNight * (1. - smoothstep(.0, .12, uSun.y));
  L += nm * T * vec3(.75, .85, 1.) * (pow(mm, 900.) * .10 + pow(mm, 60.) * .012);
  vec3 S = vec3(0.), low = vec3(0.);
  float A = 1., al = 0.;
  if (uDk.x > .01) {
    low = ceiling(d, mu, al);
    S = low * al;
    A = 1. - al;
  }
  if (A > .01) {
#ifdef WIN
    for (int i = 0; i < 5; i++) gSt[i] = sunAt(i == 0 ? 1.2 : i == 1 ? 2.2 : i == 2 ? 4.3 : i == 3 ? 9. : 10.);
    if (uCl.x >= .02 && d.y >= .024) cumulus(d, mu, S, A, L);
    if (uCl.y >= .02) altocumulus(d, mu, S, A, L);
    if (uCl.z >= .01 && d.y <= .52) towers(d, mu, S, A, L);
    if (uCl.w >= .02) cirrus(d, mu, S, A, L);
#else
    cumulus(d, mu, S, A, L);
    altocumulus(d, mu, S, A, L);
    towers(d, mu, S, A, L);
    cirrus(d, mu, S, A, L);
#endif
  }
  L = L * A + S;
  L *= mix(vec3(1.), vec3(1.07, .93, .70), uWarm * (.22 + .78 * pow(max(mu, 0.), 5.)));
  // under the deck the air itself is grey: the ceiling sinks into it toward the horizon
  float f = uDk.x * (1. - exp(-(.013 + .010 * uDk.y) / (d.y * d.y * 2.4 + d.y * .06 + 1e-4)));
  vec3 air = uAirR * (.85 + .3 * town) * (1. + .7 * pow(max(mu, 0.), 3.) * smoothstep(-.05, .15, uSun.y));
  // the break in the deck is ragged: streaks of it stand between streaks of cloud
  float torn = fl(vec2(az * .55, y * 7. + az * .12), .02).g * .65 + fl(vec2(az * 1.7 + .3, y * 19.), .03).r * .35;
  torn = mix(1., .25 + 1.6 * smoothstep(.36, .62, torn), uNight);
  air += uSlit * (pow(max(mu, 0.), 7.) + .10 * (1. - uNight)) * exp(-d.y * d.y * mix(60., 110., uNight)) * torn;
  L = mix(L, air, f);
  A *= 1. - f;
  // hold the glare round the sun to what a film could, so that the clouds in front of it keep their shape
  float x = max(L.r, max(L.g, L.b)) * uEx;
  if (x > 1.2) L = mix(L, vec3(x / uEx), .22 * smoothstep(1.5, 9., x)) * (1.2 + 1.5 * log(1. + (x - 1.2) / 1.5)) / x;
  gl_FragColor = vec4(L, A);
}
`;

// ---- light and shade in the air between the buildings, at a quarter of the resolution ----
// Walks each line of sight through the sun's shadow maps. x: share of the haze that is in sunlight, y: how much thicker
// or thinner than average the drifting haze is there, z: distance, for a clean upscale. After dark the walk goes through the light
// of the streets instead, read from the maps of lampMap(): x is its red and w its blue; the haze pass makes up a green between them.
export const SHAFT_FS = `
precision highp float;
precision highp sampler2DShadow;
varying vec2 vUv;
uniform sampler2D tD, tNoise;
uniform sampler2DShadow tS0, tS1, tS2;
uniform mat4 uSM0, uSM1, uSM2;
uniform vec3 uR, uU, uF, uCam, uSun;
uniform vec2 uNF;
uniform vec4 uHaz, uCloud;
uniform float uFrame, uTime, uLay, uVol, uNight, uDamp;
${LAMPMAP}
${CLOUDSH}
float sun(vec3 P) {
  vec3 q = (uSM0 * vec4(P, 1.)).xyz;
  if (max(abs(q.x - .5), abs(q.y - .5)) < .49 && q.z < 1.) return texture(tS0, q - vec3(0., 0., .0006));
  q = (uSM1 * vec4(P, 1.)).xyz;
  if (max(abs(q.x - .5), abs(q.y - .5)) < .49 && q.z < 1.) return texture(tS1, q - vec3(0., 0., .0006));
  q = (uSM2 * vec4(P, 1.)).xyz;
  if (max(abs(q.x - .5), abs(q.y - .5)) < .49 && q.z < 1.) return texture(tS2, q - vec3(0., 0., .0006));
  return 1.;
}
void main() {
  float z = textureLod(tD, vUv, 0.).r, zl = uNF.x * uNF.y / (uNF.y - z * (uNF.y - uNF.x));
  vec3 v = uF + uR * (vUv.x * 2. - 1.) + uU * (vUv.y * 2. - 1.);
  float k = length(v), d = min(zl * k, 11000.);
  v /= k;
  float j = fract(52.9829189 * fract(dot(gl_FragCoord.xy + 5.588238 * mod(uFrame, 16.), vec2(.06711056, .00583715))));
  float lit = 0., thick = 0., W = 0., W2 = 0., od = 0.;
  const int N = 18;
  for (int i = 0; i < N; i++) {
    float x = (float(i) + j) / float(N), t = d * x * x, dt = 2. * x * d / float(N);
    vec3 P = uCam + v * t;
    float y = max(P.y, 0.), a = uHaz.x * exp(-y / 900.) + uHaz.y * exp(-y / uLay), w = a * dt * exp(-od);
    od += a * dt;
    if (uVol > .5) lit += w * (P.y > 900. ? 1. : sun(P)) * cloudSh(P.xz - uSun.xz / max(uSun.y, .14) * P.y);
    W += w;
    // banks of thicker air a few hundred metres across, drifting
    vec2 q = P.xz + vec2(P.y * .8, -P.y * .5) + uTime * vec2(5., 2.);
    float n = textureLod(tNoise, q * .00033, 0.).r * .6 + textureLod(tNoise, q * .00105 + .3, 1.).g * .4;
    thick += w * (n + (.5 - y / 260.) * .16);
    W2 += w;
  }
  gl_FragColor = vec4(uVol > .5 ? lit / max(W, 1e-7) : 0., thick / max(W2, 1e-7), min(zl, 60000.), 0.);
  if (uNight < .02) return;
  // street light only fills the lowest hundred metres: spend all steps there, none on the sky above
  const float TOP = 120.;
  float t0 = uCam.y > TOP ? (uCam.y - TOP) / max(-v.y, 1e-4) : 0., t1 = min(d, 3200.);
  if (v.y > 1e-4) t1 = uCam.y > TOP ? 0. : min(t1, (TOP - uCam.y) / v.y);
  t1 = min(t1, t0 + 2400.);
  if (t1 <= t0) return;
  vec3 g = vec3(0.);
  const int M = 12;
  for (int i = 0; i < M; i++) {
    float x = (float(i) + j) / float(M), t = t0 + (t1 - t0) * x * mix(x, 1., .35), dt = (t1 - t0) * (2. * x * .65 + .35) / float(M);
    vec3 P = uCam + v * t;
    vec4 l = lampMap(P.xz);
    float y = max(P.y, 0.), up = max(y - l.a * 32., 0.), a = uHaz.x + uHaz.y * exp(-y / uLay) + uDamp * exp(-y / 34.);
    g += l.rgb * (.7 * exp(-up / 13.) + .3 * exp(-up / 42.)) * a * dt * exp(-a * t);
  }
  g *= uNight;
  if (uVol < .5) gl_FragColor.x = g.r;
  gl_FragColor.w = g.b;
}
`;

const Q = 'precision highp float;varying vec2 vUv;';
export const FOG_FS =
  Q +
  `
uniform sampler2D tC, tD, tA, tSky, tSkyP, tShaft, tNoise;
uniform vec3 uR, uU, uF, uCam, uSun, uSunCol, uMoon, uDisc;
uniform vec2 uPx, uNF, uSPx;
uniform vec4 uHaz;     // haze per metre: mixed through the lowest km, lying on the ground, hanging from the cloud ; bank contrast
uniform vec3 uHzC;    // what it does to red, green and blue
uniform vec3 uNear;   // colour of the first few hundred metres of air
uniform vec3 uTown;   // town light in the air near the streets
uniform vec4 uGlare;  // sunlight in the haze: strength, share of haze light that comes straight from the sun, stars, cloud detail
uniform vec4 uBolt;   // where lightning is, and how bright
uniform vec4 uDrift;  // km the clouds have blown, and the eye has flown, since the two pictures were painted
uniform float uNight, uMix, uLay, uTime, uStreets;
${SKYUV}
float Z(vec2 u) {
  float z = textureLod(tD, u, 0.).r;
  return uNF.x * uNF.y / (uNF.y - z * (uNF.y - uNF.x));
}
vec4 pan(vec2 u, float l) { return mix(textureLod(tSkyP, u, l), textureLod(tSky, u, l), uMix); }
float h12(vec2 p) {
  vec3 q = fract(vec3(p.xyx) * .1031);
  q += dot(q, q.yzx + 33.33);
  return fract((q.x + q.y) * q.z);
}
// lightning: in the air it is a wide pale bloom; seen through cloud it is brightest at its heart and broken up by the
// shape of the cloud in front
vec3 flashAir(vec3 D) { return uBolt.w * vec3(.58, .68, 1.) * (.035 + .30 * pow(max(dot(D, uBolt.xyz), 0.), 7.)); }
vec3 bolt(vec3 D, vec4 s, vec2 su) {
  float m = max(dot(D, uBolt.xyz), 0.), sh = dot(pan(su, 2.).rgb, vec3(.33)) / max(dot(pan(su, 5.5).rgb, vec3(.33)), 1e-4);
  float k = pow(m, 34.) * 2.2 + pow(m, 6.) * .30 + .025;
  vec3 c = uBolt.w * vec3(.66, .72, 1.) * k * clamp(.12 + pow(sh, 3.) * .85, .08, 3.);
  return mix(c * (1. - s.a), flashAir(D) * (1. - s.a), exp(-max(D.y, 0.) * 6.5));
}
// one picture of the sky, slid along with the wind and smoothly enlarged: five bilinear taps make a cubic
vec4 cubic(sampler2D t, vec3 D, vec2 blown) {
  D.y = max(D.y, 0.);
  D.xz += blown * D.y / (1.9 + 4. * exp(-D.y * 8.));  // what stands low in the sky is far off and hardly moves
  D = normalize(D);
  vec2 su = skyUv(D), sz = vec2(textureSize(t, 0));
  // fray the edges of the clouds a little below what the panorama can hold
  vec2 q = vec2(su.x * 6.2831853, su.y);
  vec2 n = textureLod(tNoise, q * vec2(5., 9.), 0.).rg * .6 + textureLod(tNoise, q * vec2(13., 23.), 0.).gb * .4 - .5;
  su += n * uGlare.w * vec2(1., 1.6) / sz * smoothstep(.02, .10, D.y);
  vec2 p = su * sz - .5, f = fract(p), w0 = f * (-.5 + f * (1. - .5 * f)), w1 = 1. + f * f * (-2.5 + 1.5 * f),
       w2 = f * (.5 + f * (2. - 1.5 * f)), w3 = f * f * (-.5 + .5 * f), w = w1 + w2, o = w2 / w;
  p = floor(p) + .5;
  vec2 a = (p - 1.) / sz, b = (p + o) / sz, c = (p + 2.) / sz;
  vec4 s = textureLod(t, vec2(b.x, a.y), 0.) * w.x * w0.y + textureLod(t, vec2(a.x, b.y), 0.) * w0.x * w.y +
           textureLod(t, b, 0.) * w.x * w.y + textureLod(t, vec2(c.x, b.y), 0.) * w3.x * w.y +
           textureLod(t, vec2(b.x, c.y), 0.) * w.x * w3.y;
  return max(s / (w.x * w0.y + w0.x * w.y + w.x * w.y + w3.x * w.y + w.x * w3.y), 0.);
}
vec3 heavens(vec3 D) {
  vec2 su = skyUv(vec3(D.x, max(D.y, 0.), D.z));
  vec4 s = cubic(tSky, D, uDrift.zw);
  if (uMix < 1.) s = mix(cubic(tSkyP, D, uDrift.xy), s, uMix);
  if (D.y < 0.) s = pan(skyUv(normalize(vec3(D.x, .004, D.z))), 2.);
  vec3 r = s.rgb;
  float up = smoothstep(-.001, .003, D.y);
  // the sun's disc
  float mu = dot(D, uSun), e = acos(clamp(mu, -1., 1.));
  r += uDisc * s.a * up * ((1. - smoothstep(.0052, .0066, e)) + .012 * exp(-e * 38.));
  // moon: a lit ball with its seas
  vec3 mx = normalize(cross(uMoon, vec3(0., 1., 0.))), my = cross(mx, uMoon);
  vec2 q2 = vec2(dot(D, mx), dot(D, my)) / .0105;
  float r2 = dot(q2, q2), clear = uGlare.z * s.a * up;
  if (clear > .003 && dot(D, uMoon) > .99) {
    vec3 mn = vec3(q2, sqrt(max(1. - r2, 0.)));
    float li = max(dot(mn, normalize(vec3(.62, .25, .66))), 0.), seas = textureLod(tNoise, q2 * .11 + .3, 0.).r;
    r = mix(r, r * .6 + vec3(1.02, .97, .84) * (.03 + 1.05 * pow(li, .6)) * (1.12 - .85 * smoothstep(.45, .68, seas)),
            (1. - smoothstep(.95, 1.03, r2)) * clear);
  }
  // the few stars a city sky lets through
  if (clear > .01 && D.y > .10) {
    vec2 g = vec2(atan(D.x, -D.z) * 26., asin(D.y) * 30.), i = floor(g);
    float h = h12(i + 3.7);
    if (h > .72) {
      vec2 c0 = vec2(h12(i + 17.3), h12(i + 41.9)) * .7 + .15, dv = (g - i - c0) / vec2(26., 30.) * vec2(sqrt(1. - D.y * D.y), 1.);
      float m = pow((h - .72) / .28, 7.), rr = uPx.y * .55;
      r += clear * smoothstep(.10, .5, D.y) * (.05 + 1.1 * m) * exp(-dot(dv, dv) / (rr * rr) * .8) *
           (.8 + .2 * sin(uTime * (2. + h * 5.) + h * 90.)) * mix(vec3(1., .82, .62), vec3(.72, .84, 1.), h12(i + 9.1));
    }
  }
  return r + bolt(D, s, su);
}
// depth of haze along the view line for a layer that thins out with height
float layer(float H, float y0, float y1, float d) {
  float a = exp(-y0 / H), b = exp(-y1 / H), k = (y1 - y0) / H;
  return abs(k) > .01 ? (a - b) / k * d : a * d;
}
// what the quarter-size pass found in the air before this pixel: x sunlit share, y thickness, z see streets()
vec3 aerial(float z) {
  vec3 s = vec3(0.);
  vec2 u = vUv / uSPx - .5, f = fract(u);
  float w = 1e-5;
  z = min(z, 60000.);
  for (int i = 0; i < 4; i++) {
    vec2 o = vec2(i & 1, i >> 1);
    vec4 q = textureLod(tShaft, (floor(u) + .5 + o) * uSPx, 0.);
    float k = (o.x > .5 ? f.x : 1. - f.x) * (o.y > .5 ? f.y : 1. - f.y);
    k = (k + .02) * exp(-abs(q.z - z) / (z * .06 + 1.));
    s += q.xyw * k;
    w += k;
  }
  return w > 2e-5 ? s / w : vec3(uGlare.y < .02 ? 0. : 1., .5, 0.);
}
// light of signs and lamps scattered on the way to the eye
vec3 streets(vec3 s) {
  float r = uGlare.y < .02 ? s.x : s.z * 1.5;
  return vec3(r, mix(min(r, s.z), max(r, s.z), .36), s.z) * uStreets;
}
void main() {
  float zb = textureLod(tD, vUv, 0.).r;
  vec3 v = (uF + uR * (vUv.x * 2. - 1.) + uU * (vUv.y * 2. - 1.)) * min(Z(vUv), uNF.y);
  vec3 P = uCam + v;
  float d = length(v);
  vec3 D = v / d, c = textureLod(tC, vUv, 0.).rgb;
  if (zb >= .9999999) {
    // lights drawn against the sky keep their glow, dimmed by the air
    c = heavens(D) + c * exp(-900. * (uHaz.x + uHaz.y * .3));
    if (uNight > .02 && D.y < .5) c += streets(aerial(60000.));
    gl_FragColor = vec4(max(c, 0.), 1.);
    return;
  }
  float z = Z(vUv), ao = 0., w = 0.;
  for (int y = -1; y <= 1; y++)
    for (int x = -1; x <= 1; x++) {
      vec4 a = textureLod(tA, vUv + vec2(x, y) * uPx * 2., 0.);
      float k = exp(-abs(a.g - z) / (z * .02 + .2));
      ao += a.r * k;
      w += k;
    }
  ao /= max(w, 1e-4);
  c *= mix(1., ao, .80);
  vec3 sh = aerial(z), street = streets(sh);
  if (uGlare.y < .02) sh.x = 1.;
  float y0 = max(uCam.y, 0.), y1 = max(P.y, 0.);
  float I = layer(900., y0, y1, d) * uHaz.x + layer(uLay, y0, y1, d) * uHaz.y;
  I *= exp((sh.y - .5) * uHaz.w);
  // the bare plain beyond the river's bends closes in, whatever the weather
  float r = max(d - 7000., 0.) / 15000.;
  I += r * r * 1.1;
  // the ragged floor of the cloud: the tallest roofs vanish into it (seen from below only)
  float b0 = min(y0, 380.), b1 = min(y1, 380.);
  I += layer(-46., b0 - 285., b1 - 285., d) * uHaz.z * (.55 + .9 * sh.y) * (1. - smoothstep(170., 380., y0));
  vec3 T = exp(-I * uHzC);
  float far = 1. - exp(-I * 1.35), mu = max(dot(D, uSun), 0.);
  vec3 H = pan(skyUv(normalize(vec3(D.x, .010 + max(D.y, 0.) * .35, D.z))), 4.).rgb;
  vec3 S = mix(uNear, H, far * far * (3. - 2. * far));
  float lit = mix(1., pow(sh.x, 1.4), uGlare.y * (.45 + .55 * mu * mu));
  S *= lit;
  c = c * T + S * (1. - T);
  // forward glare of a low sun, cut into shafts by whatever stands in the way; far off the horizon colour already holds it
  float gl = .22 * pow(mu, 3.) + .9 * pow(mu, 14.) + 2.6 * pow(mu, 90.);
  c += uSunCol * uGlare.x * gl * sh.x * sh.x * (1. - exp(-I * 2.6)) * exp(-I * .9);
  // light from streets and signs hangs in the lowest air
  float g = layer(38., y0, y1, d) * (uHaz.x + uHaz.y) * 1.6;
  c += uTown * (1. - exp(-g)) * (.45 + 1.1 * smoothstep(.40, .70, textureLod(tNoise, P.xz * .0021, 0.).g)) * exp(-I * .6);
  c += street;
  c += flashAir(D) * (1. - T);
  gl_FragColor = vec4(max(c, 0.), 1.);
}
`;
