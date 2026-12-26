// Shading for vehicles. The models carry smooth bodies; lamps with their reflectors, grilles, doors, wheel spokes, lettering and everything
// behind the glass are worked out here, in the vehicle's own coordinates (x forward, y up, z to the right, metres).
//   shade.js   the vertex stage, the street as paint and glass mirror it, the light model, and the parts all vehicles share
//   shade-car.js   body shell, lamps and cabin of cars;   shade-big.js   buses and lorries;   shade-bike.js   riders and motorbikes
import { COMMON, WIN } from '../glsl.js';
import { CAR, INSIDE, LAMPS } from './shade-car.js';
import { BIG, BIG_HEAD } from './shade-big.js';
import { BIKE } from './shade-bike.js';
import { SLIM } from './shade-win.js';
const VS = `
attribute vec3 aC;
attribute float aM;
attribute vec2 aW;
attribute vec4 iA;  // x, y, z, heading
attribute vec4 iB;  // paint, variant + 8 * tone
attribute vec4 iC;  // pitch, roll, wheel angle, flags + seed (flags: 1 brake, 2 left, 4 right, 8 lights on, 16 parked, nobody inside)
uniform vec3 uCam;
#ifdef BIGS
uniform vec4 uB[36], uT[16];
#endif
varying vec3 vP, vN, vL, vO;
varying vec2 vW;
flat varying vec4 vS;       // variant, tone, flags, seed
flat varying vec4 vK, vB;   // second colour and surface kind; first colour and wheel angle
flat varying vec3 vC, vE;   // colour of the part; the eye, seen from the vehicle
flat varying vec2 vF;       // heading
float h1(float p) { p = fract(p * .1031); p *= p + 33.33; p *= p + p; return fract(p); }
vec3 cloth(float r) {
  float q = fract(r * 7.31);
  return r < .20 ? vec3(.58, .58, .56) : r < .34 ? vec3(.035, .04, .055) : r < .47 ? vec3(.09, .16, .30) : r < .56 ? vec3(.34, .045, .05)
       : r < .66 ? vec3(.10, .10, .11) : r < .76 ? vec3(.42, .39, .31) : r < .87 ? vec3(.055, .17, .115) : vec3(.46 * q + .1, .11 + .18 * q, .28 - .18 * q);
}
const vec3 TONE[8] = vec3[8](vec3(1.), vec3(.78, .44, .02), vec3(.72, .72, .70), vec3(.70, .60, .40), vec3(.02, .07, .30), vec3(.50, .02, .02),
                             vec3(.02, .22, .10), vec3(.03, .03, .035));
void main() {
  float part = floor(aM / 32. + .001), var = mod(iB.w, 8.), tone = floor(iB.w / 8. + .001), sd = fract(iC.w), fl = floor(iC.w);
  vec3 p = position, n = normal;
  // parts: 1..6 by variant, 7 a rider, absent when parked, 8 and 9 one half of the vehicles each, 10 not on parked ones, 11 to 13 by thirds
#ifdef BIGS
  // four buses from one: taller above the first metre, the nose leaning back
  if (var < .5) var = 4.;
  vec4 Z = uB[(min(int(var + .5), 4) - 1) * 9 + 8];
  float up_ = max(p.y - 1., 0.);
  p.x -= Z.y * pow(up_ / 2.1, 1.4) * smoothstep(uT[1].x - 1.4, uT[1].x - .2, p.x);
  p.y += up_ * (Z.x - 1.);
#endif
  bool gone = part > .5 && (part < 6.5 ? abs(part - var) > .5 : part < 7.5 ? var > 4.5 : part < 8.5 ? sd >= .5 : part < 9.5 ? sd < .5
            : part < 10.5 ? fl > 15.5 : abs(floor(fract(sd * 7.13) * 3.) - (part - 11.)) > .5);
  if (gone) p = vec3(0., .3, 0.);
  vL = p;
  vO = n;
  float ca = cos(iC.x), sa = sin(iC.x), cb = cos(iC.y), sb = sin(iC.y), cc = cos(iA.w), sc = sin(iA.w);
  p.xy = vec2(p.x * ca - p.y * sa, p.x * sa + p.y * ca);
  n.xy = vec2(n.x * ca - n.y * sa, n.x * sa + n.y * ca);
  p.yz = vec2(p.y * cb - p.z * sb, p.y * sb + p.z * cb);
  n.yz = vec2(n.y * cb - n.z * sb, n.y * sb + n.z * cb);
  p = vec3(p.x * cc + p.z * sc, p.y, -p.x * sc + p.z * cc) + iA.xyz;
  vN = vec3(n.x * cc + n.z * sc, n.y, -n.x * sc + n.z * cc);
  vP = p;
  // the eye the other way: undo heading, roll, pitch
  vec3 e = uCam - iA.xyz;
  e = vec3(e.x * cc - e.z * sc, e.y, e.x * sc + e.z * cc);
  e.yz = vec2(e.y * cb + e.z * sb, -e.y * sb + e.z * cb);
  e.xy = vec2(e.x * ca + e.y * sa, -e.x * sa + e.y * ca);
  vE = e;
  vF = vec2(cc, sc);
  vS = vec4(var, tone, fl, sd);
  vK = vec4(tone < .5 ? iB.rgb : TONE[int(tone)], aM - part * 32.);
  vB = vec4(iB.rgb, iC.z);
  vC = aC;
#ifdef PEOPLE
  // marked colours: shirt, trousers, helmet, second shirt, second trousers. Tone names the rider's trade
  vec3 job = tone < .5 ? cloth(h1(sd * 991.)) : tone < 1.5 ? vec3(.80, .17, .01) : tone < 2.5 ? vec3(.01, .30, .09) : tone < 3.5 ? vec3(.72, .20, .01)
           : tone < 4.5 ? vec3(.62, .05, .20) : vec3(.75, .52, .02);
  vec3 u = aC;
  bvec3 one = greaterThan(u, vec3(.99)), nil = lessThan(u, vec3(.01));
  if (one.x && one.y && one.z) vC = iB.rgb;
  else if (one.x && nil.y && one.z) vC = job;
  else if (nil.x && one.y && one.z) vC = h1(sd * 53.) < .5 ? vec3(.03, .035, .06) : h1(sd * 53.) < .8 ? vec3(.07, .10, .17) : vec3(.20, .17, .12);
  else if (one.x && one.y && nil.z) vC = tone > .5 ? mix(job, vec3(.03), step(.5, h1(sd * 17.))) : cloth(h1(sd * 211. + part * 3.));
  else if (nil.x && nil.y && one.z) vC = part > 1.5 && part < 2.5 ? job * .9 : cloth(h1(sd * 377. + 2.));
  else if (nil.x && one.y && nil.z) vC = h1(sd * 71.) < .6 ? vec3(.05, .06, .10) : vec3(.33, .17, .09);
#endif
  vW = aW;
  gl_Position = projectionMatrix * viewMatrix * vec4(p, 1.);
}
`;
const HEAD = `
varying vec3 vP, vN, vL, vO;
varying vec2 vW;
flat varying vec4 vS, vK, vB;
flat varying vec3 vC, vE;
flat varying vec2 vF;
uniform vec4 uT[16];   // the measurements of the model, see trimOf() in cars.js
uniform float uLod, uLights;  // 0 far, 1 across the street, 2 close by
uniform sampler2D tInk;
float bx(vec2 p, vec2 c, vec2 h, float r) { vec2 q = abs(p - c) - h + r; return length(max(q, 0.)) + min(max(q.x, q.y), 0.) - r; }
float cov(float d, float w) { return clamp(.5 - d / max(w, 1e-4), 0., 1.); }        // filled shape, antialiased
float line(float d, float h, float w) { return clamp(h * 2. / max(w, h), 0., 1.) * clamp(1.2 - abs(d) / max(h, w), 0., 1.); }  // thin line that fades, never shimmers
bool on(float bit) { return mod(floor(vS.z / bit), 2.) > .5; }
bool winks() { return (on(2.) && vL.z < 0. || on(4.) && vL.z > 0.) && fract(uTime * 1.45 + vS.w) > .5; }
vec3 beamCol() { return vS.w < .62 ? vec3(.86, .94, 1.) : vec3(1., .80, .50); }
vec3 world(vec3 d) { return vec3(d.x * vF.x + d.z * vF.y, d.y, -d.x * vF.y + d.z * vF.x); }
vec3 local(vec3 d) { return vec3(d.x * vF.x - d.z * vF.y, d.y, d.x * vF.y + d.z * vF.x); }
// ink from the sheet: the cell at column and row (from the top), so many cells wide, at p = 0..1 across and up
float ink(vec4 c, vec2 p, vec2 dx, vec2 dy) {
  if (min(p.x, p.y) < 0. || max(p.x, p.y) > 1.) return 0.;
  vec2 k = c.zw / 16.;
  return textureGrad(tInk, vec2(c.x / 16., 1. - (c.y + c.w) / 16.) + p * k, dx * k, dy * k).r;
}
// ---- the street, as bodywork and glass mirror it ----
// Rows of fronts run along both sides of the vehicle's own heading, with shops at their foot; other traffic stands beside it; below lies
// the asphalt, darkest next to the vehicle. All of it hangs on the place in the world, so that it slides over the paint as the car rolls.
vec3 street(vec3 R, vec3 P, float h, float r) {
  vec3 q = local(R), c = envMap(vec3(R.x, max(R.y, .015), R.z), r);
  float s = dot(P.xz, vec2(vF.x, -vF.y)), side = q.z > 0. ? 1. : -1., az = max(abs(q.z), .06), el = R.y;
  float t = 13. / az, u = s + q.x * t, y = P.y + el * t, soft = .5 + r * 14. + t * .06;
  float day = 1. - uNight, sunUp = max(uSun.y, 0.);
  vec3 grey = uSkyCol * .15 + uGndCol * .17 + uSunCol * sunUp * .035;
  if (el > -.35) {
    // the front the ray meets: a house every eight metres or so, some low, a few tall
    float i = floor(u / 8.3), f = fract(u / 8.3), a = h11(i * 1.73 + side * 31.), b = h11(i * 5.1 + side * 7.);
    float top = P.y > 6. ? 9. : 8. + 7. * a + 46. * step(.86, b) * a;
    float far_ = smoothstep(34., 130., t);
    vec3 wall = grey * mix(vec3(.62, .60, .58), vec3(1.25, 1.2, 1.12), b);
    float wu = fract(u / 2.1), wy = fract(y / 3.2), win = smoothstep(.20, .32, wu) * smoothstep(1., .94, wu) * smoothstep(.36, .46, wy) * smoothstep(1., .95, wy), fine = clamp(1.4 - soft * .7, 0., 1.) * (1. - far_);
    wall *= 1. - .42 * win * fine;
    wall += uNight * vec3(1., .72, .40) * win * step(.62, h21(vec2(floor(u / 2.1), floor(y / 3.2)) + side * 3.)) * .20 * fine;
    // shops at the foot
    float shop = smoothstep(4.2 + soft, 3.2 - soft * .4, y);
    vec3 sc = .55 + .45 * cos(6.283 * (a * 2.3 + vec3(0., .33, .67)));
    wall = mix(wall, grey * mix(vec3(.35), sc, .35), shop * .75);
    wall += uNight * shop * mix(vec3(1., .74, .42), sc * vec3(1., .75, .8), .35) * (.10 + .55 * step(.45, b)) * (1. - .5 * far_);
    wall = mix(wall, grey * 1.1, far_ * .6);
    if (uNight > .02) {
      // the quarter's own signs, from the map of its light
      vec2 g = (P.xz + R.xz / max(length(R.xz), .1) * clamp(t, 9., 34.) - uLoc.xy) * uLoc.zw;
      if (min(g.x, g.y) > 0. && max(g.x, g.y) < 1.) {
        vec4 l = textureLod(tLoc, g, r * 2.);
        float up = l.a * 32., on_ = smoothstep(.40, .60, texture2D(tNoise, vec2(u * .021, y * .035) + side * .3).g);
        wall += l.rgb * uNight * (1.1 * on_ + .12) * exp(-abs(y - up - 1.) * .11);
      }
    }
    c = mix(c, wall, smoothstep(top + soft, top - soft, y) * smoothstep(420., 160., t));
    // lamps on their arms over the kerb
    if (uNight > .02 && el > .02) {
      float k = (7.6 - P.y + s * 0.) / el, lz = abs(q.z) * k - 6., lx = (fract((s + q.x * k) / 30.) - .5) * 30.;
      float w = .5 + r * 5. + k * .02;
      if (P.y < 5.) c += uNight * vec3(1., .74, .46) * 2.6 * exp(-(lz * lz * .8 + lx * lx * .5) / (w * w)) / (1. + r * 9.) * smoothstep(90., 20., k);
    }
    // whoever stands in the next lane
    float t2 = 1.9 / az, u2 = s + q.x * t2, y2 = h + el * t2, k2 = floor(u2 / 5.9), c2 = h11(k2 * 3.1 + side * 11.), x2 = (fract(u2 / 5.9) - .5) * 5.9;
    float cab_ = step(abs(x2 + .3), 1.35 - (y2 - .95) * .9), body = smoothstep(.06 + r, -.06 - r, max(abs(x2) - 2.2, max(y2 - mix(.95, 1.45, cab_), .22 - y2)));
    if (t2 < 60. && c2 < .55 && P.y < 60.) {
      vec3 v2 = grey * (c2 < .2 ? vec3(1.5) : c2 < .3 ? vec3(.22) : c2 < .42 ? vec3(.8) : .4 + 1.2 * sc);
      v2 = mix(v2, grey * .16, step(.97, y2));
      c = mix(c, v2, body * .8 * smoothstep(40., 8., t2));
    }
  }
  if (el < .05 + r * .3) {
    float dn = h / max(-el, .015);
    vec3 road = (uSkyCol * .30 + uSunCol * sunUp * .16) * vec3(.125, .122, .118) + uNight * vec3(1., .80, .55) * .075;
    vec2 at_ = P.xz + R.xz * min(dn, 14.);
    if (uNight > .02) road += localLight(vec3(at_.x, P.y - h, at_.y), vec3(0., 1., 0.)) * .11;
    road *= mix(.22, 1., smoothstep(.10, 1.3, dn));
    c = mix(c, road, smoothstep(.02 + r * .2, -.03 - r * .3, el));
  }
  return c;
}
// ---- the light model: a matt or metallic ground under clear coat ----
struct Skin {
  vec3 a;      // colour
  float ro, me, f0, ao;
  float coat;  // how much clear lacquer lies over it
  vec3 e;      // light of its own
};
float ggx(vec3 N, vec3 V, vec3 H, float nl, float a) {
  float nh = max(dot(N, H), 0.), nv = max(dot(N, V), 1e-3), d = nh * nh * (a * a - 1.) + 1., k = (sqrt(a) + 1.) * (sqrt(a) + 1.) / 8.;
  return min(a * a / (PI * d * d) / ((nv * (1. - k) + k) * (nl * (1. - k) + k) * 4.), 120.);
}
vec3 glow(Skin s, vec3 N, vec3 G, vec3 V, float h, vec3 refl) {
  float nl = dot(G, uSun), sh = nl > 0. && uSunCol.r + uSunCol.b > 1e-4 ? shadow(vP, G) * cloudSh(vP.xz) * gVis : 0.;
  nl = max(dot(N, uSun), 0.);
  vec3 F0 = mix(vec3(s.f0), s.a, s.me), dif = s.a * (1. - s.me), sun = uSunCol * nl * sh;
  vec3 c = dif * (sun + mix(uGndCol, uSkyCol, N.y * .5 + .5) * s.ao);
  c += dif * uNight * vec3(1., .68, .40) * (.115 * exp(-max(vP.y, 0.) / 6.) + .018) * s.ao *
       (.35 + 1.5 * smoothstep(.42, .72, texture2D(tNoise, vP.xz * .0061).g)) * (.6 + .4 * N.y + .3 * (1. - abs(N.y)));
  if (uNight > .02) {
    vec3 l = localLight(vP, N) * s.ao;
    c += (dif + F0 * .35) * l;
  }
  vec3 H = normalize(V + uSun);
  float nv = max(dot(N, V), 1e-3), vh = pow(1. - max(dot(V, H), 0.), 5.);
  c += sun * ggx(N, V, H, nl, max(s.ro * s.ro, .0025)) * (F0 + (1. - F0) * vh);
  vec3 Fe = F0 + (max(vec3(1. - s.ro), F0) - F0) * pow(1. - nv, 5.);
  if (s.coat > .01) {
    // the ground keeps a broad sheen of its own when it holds metal; the lacquer mirrors the street
    if (s.me > .05) c += mix(uGndCol * .5, uSkyCol, smoothstep(-.4, .7, reflect(-V, N).y)) * F0 * s.ao * .75;
    float F = (.055 + .945 * pow(1. - nv, 4.5)) * s.coat;
    c = c * (1. - F) + refl * F * mix(s.ao, 1., .35) * 1.25 + sun * min(ggx(N, V, H, nl, .006) * 1.6, 160.) * (.045 + .955 * vh) * s.coat;
  } else c += refl * Fe * s.ao * (1. - s.ro * .5);
  if (uFlash > .001) c += FLASH * uFlash * (dif * s.ao * (.20 + .14 * N.y + .60 * max(dot(N, uStrike), 0.)) + Fe * .30 * (1. - s.ro * .5));
  return c + s.e;
}
// drops standing on paint and glass: tilt of the surface under them, z = how much of the spot is water
vec3 beads(vec2 p, float d) {
  float k = uWet * smoothstep(13., 5., d);
  if (k < .01) return vec3(0.);
  vec3 s = vec3(0.);
  for (int i = 0; i < 2; i++) {
    vec2 q = p * (i == 0 ? 46. : 92.) + float(i) * 7.7, c = floor(q), o = h22(c);
    float r = .16 + .26 * h21(c + 3.1);
    vec2 e = fract(q) - mix(vec2(.35), vec2(.65), o);
    float l = length(e), on_ = step(h21(c + 9.7), .55) * smoothstep(r, r * .7, l);
    s += vec3(e / r * 1.1, 1.) * on_;
  }
  return s * k;
}
// ---- wheels: spokes with depth, and behind them the disc and its caliper ----
// p = place on the wheel (1 at the edge of the rim), v = way the eye looks there, in the wheel's plane and across it, r = rim radius in metres
void rim(inout Skin s, inout vec3 N, vec2 p, vec3 v, float r, float side) {
  float l = length(p), an = atan(p.y, p.x) - vB.w, sd = vS.w, fw = fwidth(l) + 1e-4;
#ifdef BIKES
  float n = 5., w = .20;
  vec3 al = vec3(.10);
#else
  bool cab = vS.x > .5 && vS.x < 1.5 && uT[1].x > 2.29 && uT[1].x < 2.32;
  float pick = cab ? .3 + .3 * step(.5, fract(sd * 13.7)) : fract(sd * 13.7), n = pick < .34 ? 5. : pick < .6 ? 10. : pick < .82 ? 7. : 5., w = pick < .34 ? .30 : pick < .6 ? .13 : pick < .82 ? .17 : .22;
  vec3 al = cab ? vec3(.42, .425, .43) : fract(sd * 29.) > .80 ? vec3(.06) : fract(sd * 29.) > .55 ? vec3(.24, .245, .25) : vec3(.50, .505, .51);
#endif
#ifdef BIGS
  n = 10.;
  w = .40;
  al = fract(sd * 29.) > .5 ? vec3(.33, .33, .32) : vec3(.42, .36, .26);
  pick = .3;
#endif
  float seg_ = 6.2832 / n, a = (fract(an / seg_ + .5) - .5) * seg_;
  // half width of a spoke across, a little wider at the hub and the rim; twin spokes for the last pattern
  float across = abs(a) * l, half_ = w * (.42 + .30 * abs(l - .55) + .20 * smoothstep(.30, .12, l));
#ifndef BIKES
  if (pick >= .82) { across = abs(across - .17 * l - .02); half_ *= .55; }
#endif
  float sp = max(cov(across - half_, fw), max(cov(l - .24, fw), cov(.88 - l, fw)));
  vec3 rad = vec3(p / max(l, .01), 0.), tan_ = vec3(-rad.y, rad.x, 0.), nn = vec3(0., 0., 1.);
  float edge_ = smoothstep(half_ * .55, half_, across) * step(l, .88) * step(.24, l);
  nn = normalize(nn + tan_ * sign(a) * edge_ * .8 + rad * (smoothstep(.86, .90, l) * -.7 + smoothstep(.95, 1., l) * 1.3) + rad * .22 * step(l, .24));
  vec3 cap = al * mix(1., .55, smoothstep(.09, .10, l) * smoothstep(.13, .12, l));
  // the well behind: look on past the spokes
  vec2 q = p + v.xy / max(v.z, .3) * -.42;
  float lq = length(q), d_ = cov(lq - .66, fw) * cov(.26 - lq, fw), cal = d_ * step(.62, dot(q / max(lq, .01), normalize(vec2(-1., .35)))) * step(.40, lq);
  vec3 back = mix(vec3(.010), vec3(.20, .19, .18) * (.8 + .2 * sin(lq * 160.)), d_);
  back = mix(back, vec3(.10), cal);
  s.a = mix(back, cap, sp) * mix(1., .62, smoothstep(.94, .99, l) * smoothstep(1.01, .99, l));
  s.me = mix(d_ * .8, .85, sp);
  s.ro = mix(.45, .30, sp);
  s.f0 = mix(.02, .05, sp);
  s.ao *= mix(.30 + .25 * d_, 1., sp);
  s.a = mix(s.a, vec3(.055, .048, .04), .30 * fract(sd * 5.3));  // brake dust
  s.coat = 0.;
  N = normalize(world(normalize(nn.x * vec3(1., 0., 0.) + nn.y * vec3(0., 1., 0.) + nn.z * vec3(0., 0., side))) + N * .3);
}
`;
const MAIN = `
void main() {
  vec3 N = normalize(vN), V = normalize(uCam - vP), L = vL, G;
  float d = length(uCam - vP), nv = dot(N, V);
  if (nv < .02) N = normalize(N + V * (.03 - nv));
  G = N;
  int m = int(vK.w + .5);
  vec3 vl = normalize(vE - L);  // towards the eye, in the vehicle's axes
  vec3 fd = fwidth(L) + 1e-5;
  float fw = max(max(fd.x, fd.y), fd.z), az = abs(L.z), h = max(L.y, .03);
  float under = smoothstep(.0, .75, L.y);
  Skin s = Skin(vC, .5, 0., .04, mix(.40, 1., under) * mix(.55, 1., smoothstep(-.9, .1, N.y)), 0., vec3(0.));
  vec3 paint = vC.b > .75 ? vK.rgb : vB.rgb;
  bool code = vC.r > .99 && vC.g > .99;
  bool lights = on(8.);
  vec3 glass = vec3(-1.);  // what is seen through a pane, when there is one
  float shine = 1.;
  vec4 wdx = vec4(dFdx(vW), dFdy(vW));
#ifdef CARS
  if (m == 0) shell(s, N, G, vl, d, fw, fd);
  else if (m == 1) pane(s, N, vl, d, fw, glass, shine);
  else
#endif
#ifdef BIGS
  if (m == 14) flank(s, N, vl, d, fw, glass, shine);
  else
#endif
#ifdef BIKES
  if (wear(s, N, m, d, fw)) {
  } else
#endif
  if (m == 2) {   // plain sheet of glass
#ifdef BIKES
    if (vC.r > .99) {   // screen of a tuk-tuk: clear but for its rubber and a strip of film along the top
      if (vW.y < .84 && min(1. - abs(vW.x), min(vW.y, 1. - vW.y) * 2.) > .05) discard;
    } else {   // visor: the face behind it, half of them with a mask on
      vec3 c_ = (vC - vec3(.5, .25, .5)) * 4., r_ = vec3(.096, .124, .079);
      float t_ = egg(L, -vl, c_, r_), k_ = fract(vS.w * 47.), dark_ = k_ < .4 ? .80 : k_ < .7 ? .35 : .06;
      vec3 q_ = L - vl * t_ - c_, face = vec3(.012);
      if (t_ < 1.) {
        face = vec3(.38, .20, .115) * mix(.75, 1.45, fract(vS.w * 57.)) * (.55 + .45 * smoothstep(-.02, .05, q_.x));
        float eye_ = smoothstep(.018, .008, length((vec2(abs(q_.z) - .031, q_.y - .012)) * vec2(.8, 1.4)));
        face *= 1. - .85 * eye_;
        face = mix(face, vec3(.02), smoothstep(.055, .06, q_.y));
        if (fract(vS.w * 31.) < .5) face = mix(face, fract(vS.w * 67.) < .5 ? vec3(.035) : vec3(.45, .52, .58), smoothstep(-.012, -.016, q_.y - .10 * abs(q_.z)));
      }
      s.a = mix(vec3(.010, .011, .013), face, dark_);
      s.coat = 1.;
      s.ro = .4;
    }
#endif
    if (vC.r > .99) {
      s.ro = .03;
      s.coat = 1.;
      float e_ = min(1. - abs(vW.x), min(vW.y, 1. - vW.y) * 2.);
      s.a = mix(vec3(.02, .022, .024), vec3(.012), cov(e_ - .05, fwidth(e_) + 1e-4));
    }
  } else if (m == 3) {
    s.ro = .55;
    s.f0 = .03;
    s.a = vC * (1. + .5 * ns(L.xy * 2.).b);
    s.a = mix(s.a, vec3(.07, .064, .056), .35 * smoothstep(.6, .1, L.y));
  } else if (m == 4) {   // tyre: grooves round the tread, a raised ring and letters on the wall
    float r = vW.x, k = smoothstep(6., 2.5, d);
    s.ro = .88;
    s.f0 = .02;
    s.a = vec3(.017) + .012 * ns(vec2(vW.y * 9., r * 3.)).b;
    s.a = mix(s.a, vec3(.062, .056, .048), .45 * ns(L.xy * .7 + vS.w).g + .25 * smoothstep(.985, 1., r));
    s.a *= 1. - .35 * line(r - .80, .006, fwidth(r)) - .35 * line(r - .93, .006, fwidth(r));
    if (r > .985) s.a *= 1. - .8 * pulse(az * 46., 0., .22, fw * 46.) * smoothstep(20., 8., d);
    s.ao *= mix(.55, 1., smoothstep(-.1, .1, L.y));
  } else if (m == 5) {
    rim(s, N, vW, vec3(vl.x, vl.y, vl.z * vC.z), .2, vC.z);
  } else if (m == 12) {
    float r = length(vW);
    if (r > 1.) discard;
    float q = r / vC.r;
    if (q < 1.) {
      rim(s, N, vW / vC.r, vec3(vl.x, vl.y, vl.z * vC.z), .2, vC.z);
    } else {
      s.a = vec3(.03);
      s.ro = .9;
      s.f0 = .02;
    }
  } else if (m == 6) {   // a lamp of its own: lens over a bright bowl
    vec2 q = vW - vl.zy * vec2(-sign(L.x), 1.) * .30 / max(abs(vl.x), .35);
    float r = length(vW), rq = length(q);
    s.a = mix(vec3(.58), vec3(.22), smoothstep(.88, .98, max(abs(vW.x), abs(vW.y))));
    s.me = .8;
    s.ro = .25;
    s.coat = 1.;
    N = normalize(N - world(vec3(0., q.y, q.x * -sign(L.x))) * .35);
    s.a *= .88 + .12 * cos(q.x * 38.) * smoothstep(9., 3., d);
    float core = exp(-rq * rq * 5.);
    if (lights) s.e = beamCol() * (core * 11. + .9) * mix(.30, 1., uNight);
    if (winks()) s.e += vec3(1., .40, .03) * smoothstep(.65, .9, abs(vW.x)) * 3.;
  } else if (m == 7) {
    float ring = smoothstep(.35, .8, max(abs(vW.x), abs(vW.y)));
    s.a = vec3(.30, .008, .006) * (.7 + .6 * step(.5, fract(vW.x * 5.)));
    s.ro = .2;
    s.coat = 1.;
    s.e = vec3(1., .03, .012) * ((lights ? .45 + 1. * ring : 0.) + (on(1.) ? 5. * (1. - .4 * ring) : 0.));
    if (winks()) s.e = mix(s.e, vec3(1., .40, .02) * 4., smoothstep(.1, .5, abs(vW.x)));
  } else if (m == 8) {
    s.a = vC.r > .55 ? vec3(.76, .77, .78) : vC * 1.5;
    s.me = 1.;
    s.ro = .22;
    s.ao = max(s.ao, .7);
  } else if (m == 11) {   // lit box with lettering
    float t = vW.x > 1.5 ? ink(vec4(0., 14., 4., 1.), vW - vec2(2., 0.), wdx.xy, wdx.zw) : vW.x > -.5 ? ink(vec4(8., 2., 8., 1.), vW, wdx.xy, wdx.zw) : 0.;
    s.a = mix(vec3(.80, .56, .05), vec3(.03, .02, .02), t);
    s.ro = .3;
    s.coat = 1.;
    float up_ = on(16.) ? .0 : 1.;
    s.e = vec3(1., .66, .16) * (.12 + 1.9 * uNight) * up_ * (1. - t * .95);
  } else if (m == 13) {
    s.ro = .42;
    s.a = vC.b > .99 && vC.r < .01 && vC.g < .01 ? vK.rgb : vC;
    s.a *= .8 + .35 * ns(L.xz * 1.7 + vS.w).g;
  } else if (m == 15) {
    vec3 c = vS.w < .3 ? vec3(.05, .35, 1.) : vS.w < .55 ? vec3(1., .08, .55) : vS.w < .8 ? vec3(.10, 1., .35) : vec3(.6, .15, 1.);
    s.a = vec3(.6);
    s.e = c * uLights * (3.2 + 1.2 * sin(uTime * 3. + vS.w * 40. + L.x * 4.));
  } else if (m == 18) {
    float t = texture2D(tInk, vW).r;
    s.a = mix(code ? paint : vC, dot(vC, vec3(1.)) > 1.2 ? vec3(.03, .03, .05) : vec3(.8), t);
    s.ro = .35;
    s.coat = .6;
  } else if (m == 19) {
    s.a = code ? paint : vC;
    s.coat = 1.;
    s.a = mix(s.a, vec3(.10, .088, .072), .22 * smoothstep(.75, .2, L.y));
  } else if (m == 20) {
    float rim_ = smoothstep(.86, .97, max(abs(vW.x), abs(vW.y)));
    s.a = mix(vec3(.62, .66, .70), vec3(.02), rim_);
    s.me = 1. - rim_;
    s.ro = .03;
    N = normalize(N + world(vec3(0., vW.y, vW.x)) * .06);
  } else if (m == 21) {   // plate: two letters behind a figure, four figures, the province under them
    vec2 p = vW, q = vec2(p.x * 7.6 - .3, (p.y - .30) / .62);
    float t = 0., i = floor(q.x), f = q.x - i, r_ = vS.w;
    vec2 dx = vec2(wdx.x * 7.6, wdx.y / .62), dy = vec2(wdx.z * 7.6, wdx.w / .62);
    if (i >= 0. && i < 7. && abs(i - 3.) > .1) {
      float k = h11(i * 7.3 + r_ * 977.);
      vec2 at_ = i < .5 || i > 2.5 ? vec2(floor(k * 9.99), 0.) : k < .3 ? vec2(10. + floor(k * 19.9), 0.) : vec2(floor((k - .3) * 22.8), 1.);
      t = ink(vec4(at_, 1., 1.), vec2(f, q.y), dx, dy);
    }
    t = max(t, .8 * ink(vec4(0., 2., 8., 1.), vec2((p.x - .22) / .56, (p.y - .04) / .26), wdx.xy / vec2(.56, .26), wdx.zw / vec2(.56, .26)));
    vec3 ground = vec3(.78), type = vec3(.02);
#ifdef CARS
    if (vS.x > .5 && vS.x < 1.5 && uT[15].y < .5 && uT[1].x > 2.29 && uT[1].x < 2.32) ground = vec3(.72, .46, .02);  // taxis
    else if (uT[15].y > .5) type = vec3(.01, .16, .05);
#endif
    s.a = mix(ground, type, max(t, line(min(min(p.x, 1. - p.x) * 3.8, min(p.y, 1. - p.y)) - .04, .012, fwidth(p.y))));
    s.ro = .4;
    s.a *= 1. - .25 * ns(L.zy + vS.w * 3.).g;
    if (lights && L.x < 0.) s.e = s.a * .55 * uLights;
  } else {
    s.ro = .8;
    s.a = vC * (.8 + .4 * ns(L.xy * 1.1 + L.z).g);
  }
  if (dot(N, V) < .02) N = normalize(N + V * (.03 - dot(N, V)));
  vec3 M = N;
  if (uWet > .01 && s.ro < .5 && d < 13. && m != 5) {
    vec3 b = beads(abs(vO.y) > .6 ? L.xz : vec2(abs(vO.z) > abs(vO.x) ? L.x : L.z, L.y), d);
    vec3 t1 = normalize(cross(N, vec3(vF.x, .01, -vF.y))), t2 = cross(t1, N);
    M = normalize(N + (t1 * b.x + t2 * b.y) * .35);
  }
  if (uWet > .01 && s.coat < .5 && m != 5) { s.a *= 1. - .35 * uWet; s.ro = mix(s.ro, min(s.ro, .35), uWet * .8); }
  vec3 refl = s.ro < .5 || s.coat > .1 ? street(reflect(-V, M), vP, h, s.coat > .1 ? .03 : s.ro) : envMap(reflect(-V, N), s.ro);
  vec3 c;
  if (glass.x >= 0.) {
    float nv_ = max(dot(M, V), 1e-3), F = (.045 + .955 * pow(1. - nv_, 5.)) * shine;
    vec3 H = normalize(V + uSun);
    float nl = max(dot(M, uSun), 0.), sh = nl > 0. && uSunCol.r + uSunCol.b > 1e-4 ? shadow(vP, G) * cloudSh(vP.xz) * gVis : 0.;
    c = glass * (1. - F) + refl * F + uSunCol * nl * sh * ggx(M, V, H, nl, .003) * .05 * shine;
    if (uFlash > .001) c += FLASH * uFlash * F * .3;
  } else c = glow(s, M, G, V, h, refl);
  gl_FragColor = vec4(max(c, 0.), 1.);
}
`;
// options: which family of vehicle; riders and passengers dressed by the vertex stage
const defs = (o) => (o.people ? '#define PEOPLE\n' : '') + (o.cars ? '#define CARS\n' : '') + (o.bigs ? '#define BIGS\n' : '') + (o.bikes ? '#define BIKES\n' : ''); // prettier-ignore
export const vehVS = (o) => defs(o) + VS;
const CAR_HEAD = '#define LAMP_STYLE uT[15].x\n#define LAMP_R .062\n';
const FULL = (o) =>
  defs(o) +
  COMMON +
  HEAD +
  (o.cars ? CAR_HEAD + INSIDE + LAMPS + CAR : '') +
  (o.bigs ? BIG_HEAD + INSIDE + LAMPS + BIG : '') +
  (o.bikes ? INSIDE + BIKE : '') +
  MAIN;
// Windows gets the slim one, see shade-win.js
export const vehFS = (o) => (WIN ? defs(o) + COMMON + SLIM(o) : FULL(o));
