// Surfaces of the stadium and its neighbours. One shader for everything that stands; the ground has its own (turf.js). T names the surfaces.
import * as THREE from 'three';
import { mat } from '../../engine.js';
import { COMMON } from '../../glsl.js';
import { U, LIGHT, MELT } from './light.js';
import { R, TURN } from './plan.js';
const f = (x) => x.toFixed(3);
const v = (x) => ({ value: x });
export const T = {
  concrete: 0, // panel: size of the shutter boards' panels; 0, y: poured in lifts of y metres (uv.y along it); 0, -y: a parapet y high, stained from its coping
  plain: 1, // painted metal and render
  slope: 2, // the stand from afar: rows, aisles and seats drawn on one smooth slope. uv: t across the block, metres behind the front wall
  step: 3, // real treads and risers. uv: t across the block, metres from the nosing; panel: half the block's width
  seat: 4, // pans and backs, cut out of ribbons. uv: t, 0 .. 1 across the ribbon; second colour: block, row, 0 pan or 1 back
  roof: 5, // the crescent over the west stand from above and below; uv: metres round it, metres from its back edge; panel: distance of the seams, distance of the arms
  folk: 6, // people on the seats, one ribbon a row
  under: 7, // concourses behind the ribs: floors, ceilings and columns found by the line of sight. uv: metres along, height
  sheet: 8, // metal roof; uv: metres across the seams, along them; panel.x: distance of the seams
  glass: 9, // window wall; panel: width of a bay, height of a storey
  lamp: 10, // second colour r: strength, g: 0 with the floodlights, 1 with the street lamps
  board: 11, // the video board; uv 0 .. 1
  net: 12, // wire mesh and nets; panel.x: size of the mesh, panel.y: share of it that is wire
  bank: 13, // cycling track; uv: metres along, metres up the bank
  flag: 14, // uv: metres from the mast, height; waves in the wind
  louvre: 15, // panel.x: pitch of the blades
  banner: 16, // a cloth held up by many hands; uv in metres
}; // prettier-ignore
const VS = `
attribute vec4 aN, aC, aD, aW;
uniform float uTime;
#ifdef INST
attribute vec4 iA, iB, iC;  // place and turn; size and lean; tint
#endif
varying vec3 vP, vN;
varying vec4 vC;
varying vec2 vW;
flat varying vec4 vE, vD;
void main() {
  vec3 p = position, n = normalize(aN.xyz);
  vC = vec4(aC.rgb * aC.rgb, aC.a * 1.5);
  vD = vec4(aD.rgb, 0.);
  vW = aW.xy;
  vE = vec4(aW.zw, aN.w, 0.);
#ifdef INST
  float q = cos(iA.w), r = sin(iA.w);
  p *= iB.xyz;
  p = vec3(p.x * q + p.z * r, p.y, -p.x * r + p.z * q) + iA.xyz;
  n = vec3(n.x * q + n.z * r, n.y, -n.x * r + n.z * q);
  if (min(aC.r, min(aC.g, aC.b)) > .998) vC.rgb = iC.rgb;
  vE.w = fract(dot(iA.xyz, vec3(.137, .311, .173)));
#endif
  if (abs(aN.w - 14.) < .5) {
    float k = uTime * 4.2 + p.x * .7 + p.z * .9, a = aW.x;
    p += n * (sin(a * 2.6 - k) * .16 + sin(a * 5.1 - k * 1.7 + aW.y) * .05) * min(a, 1.6);
    p.y -= a * a * .035;
    n = normalize(n + .35 * cos(a * 2.6 - k) * cross(n, vec3(0., 1., 0.)));
  }
  vP = p;
  vN = n;
  gl_Position = projectionMatrix * viewMatrix * vec4(p, 1.);
}
`;
// The people on one seat, from a hash: the national side's blue and red, white shirts, and what people wear to work.
export const FOLK = `
vec3 shirt(float h, float away) {
  if (away > .5) return h < .7 ? vec3(.55, .055, .04) : h < .85 ? vec3(.62, .60, .56) : vec3(.05, .05, .06);
  float k = fract(h * 37.);
  return h < .36 ? mix(vec3(.022, .040, .150), vec3(.050, .105, .330), k) : h < .52 ? mix(vec3(.30, .030, .028), vec3(.42, .060, .045), k) :
         h < .72 ? mix(vec3(.58, .56, .53), vec3(.66, .66, .68), k) : h < .84 ? vec3(.020, .021, .025) * (1. + 2.4 * k * k) :
         h < .90 ? mix(vec3(.16, .17, .18), vec3(.28, .27, .26), k) : h < .94 ? vec3(.12, .24, .36) :
         h < .97 ? vec3(.40, .26, .07) : k < .5 ? vec3(.10, .17, .09) : vec3(.44, .17, .19);
}
// blocks fill unevenly: full beside the pitch, thinner high up and behind the goals
float taken(float bay, float d, float seat, float row) {
  float busy = .78 + .30 * h11(bay * 7.7) - .0035 * d;
  return step(h21(vec2(seat + bay * 131., row * 3. + 7.)), uFull * clamp(busy, .35, 1.02));
}
`;
const FS = `
uniform vec4 uBand;  // near parts are solid up to x and gone at y; the plain slope appears between z and w
uniform sampler2D tBoard;
varying vec3 vP, vN;
varying vec4 vC;
varying vec2 vW;
flat varying vec4 vE, vD;
${LIGHT}
${FOLK}
vec3 bump(vec3 N, float h) {
  vec3 x = dFdx(vP), y = dFdy(vP), a = cross(y, N), b = cross(N, x);
  float d = dot(x, a);
  vec3 g = sign(d) * (dFdx(h) * a + dFdy(h) * b);
  return normalize(abs(d) * N - g);
}
float seg(vec2 p, vec2 a, vec2 b) {
  vec2 d = b - a;
  return length(p - a - d * clamp(dot(p - a, d) / dot(d, d), 0., 1.));
}
float wd(float x) { return length(vec2(dFdx(x), dFdy(x))) + 1e-5; }
void main() {
  float d = length(uCam - vP);
  int m = int(vE.z + .5);
  if (uBand.y > 0. && ign() < smoothstep(uBand.x, uBand.y, d)) discard;
  if (uBand.w > 0. && m == 2 && ign() >= smoothstep(uBand.z, uBand.w, d)) discard;
  if (uClose > .5 && (m == 4 || m == 6) && ign() >= ${MELT}d)) discard;  // here stand the modelled ones of close.js
  vec3 N = normalize(vN), V = (uCam - vP) / d;
  bool back = dot(N, V) < 0.;
  if (back) N = -N;
  vec3 a = vC.rgb, e = vec3(0.);
  vec2 S = vE.xy, fw = vec2(wd(vW.x), wd(vW.y));
  float ro = .8, me = 0., f0 = .04, ao = 1., open = 1.;
  vec2 side = abs(N.y) > .7 ? vP.xz : vec2(vP.x * -N.z + vP.z * N.x, vP.y);
  vec4 n = ns(side * .047 + vP.zx * .013), g = ns(side * .41);
  float nr = 1. - smoothstep(60., 260., d);
  if (m == 0) {  // raw concrete: panels of the shuttering, water marks below every edge, a paler skin where the rain does not reach
    a *= (.82 + .26 * n.r) * (.93 + .13 * g.r);
    float w = 1. - abs(N.y);
    if (S.x > 0.) {
      vec2 q = vW / S, f = fw / S;
      a *= mix(1., .90 + .18 * h21(floor(q)), 1. - smoothstep(.2, .7, max(f.x, f.y)));
      a *= 1. - .32 * max(pulse(q.x, 0., .03 / S.x, f.x), pulse(q.y, 0., .03 / S.y, f.y));
    } else if (S.y > 0.) {  // lifts of the climbing form: a joint, a slightly different mix, grain of the boards, holes of the ties
      float q = vW.y / S.y, f = fw.y / S.y, bd = side.x / .15, fb = wd(bd);
      a *= mix(1., .87 + .24 * h11(floor(q) + vD.r * 97.), 1. - smoothstep(.2, .6, f));
      a *= 1. - .42 * pulse(q, 0., .035 / S.y, f);
      a *= 1. - .16 * (1. - smoothstep(.2, .6, fb)) * pulse(bd, 0., .10, fb) - .10 * (1. - smoothstep(.2, .6, fb)) * h11(floor(bd));
      vec2 t = vec2(abs(fract(vW.x / .62) - .5) * .62 - .17, (abs(fract(q) - .5) - .26) * S.y);
      a *= 1. - .6 * smoothstep(.035 + fw.y, .02, length(t)) * (1. - smoothstep(.02, .06, fw.y));
    } else if (S.y < 0.) {  // rain runs over the coping and leaves black tongues below it
      float t = clamp(vW.y / -S.y, 0., 1.), u = side.x, z = ns(vec2(u * .31, .37)).g * .55 + ns(vec2(u * 1.7, .71)).r * .45;
      a *= 1. - (.16 + .50 * smoothstep(.35, .75, ns(vec2(u * .057, .53)).r)) * smoothstep(.98 - t * .62, 1.34 - t * .62, z + .34) * smoothstep(0., .25, t);
      a = mix(a, a * vec3(1.02, .93, .80), .5 * smoothstep(.5, .7, ns(vec2(u * .13, .1)).b));
    }
    a = mix(a, a * vec3(.46, .44, .40), .62 * w * smoothstep(2.6, .0, vP.y - 1.6 * (n.g - .5) - .8 * (g.g - .5)));  // splashed at the foot
    float run = smoothstep(.48, .80, ns(vec2(side.x * .23, side.y * .012)).r * .6 + ns(vec2(side.x * .9, side.y * .03)).g * .4) * w;
    a = mix(a, a * vec3(.42, .41, .38), .62 * run);
    a = mix(a, vec3(.07, .075, .06), .30 * smoothstep(.62, .84, n.g * .5 + g.b * .5) * (.4 + .6 * abs(N.y)));
    N = bump(N, (g.g - .5) * .004 * nr);
    ro = .86;
  } else if (m == 1) {
    a *= (.90 + .14 * n.r) * (1. - .14 * smoothstep(.5, .8, ns(vec2(side.x * .4, side.y * .03)).r) * (1. - abs(N.y)));
    ro = .5;
  } else if (m == 2) {
    float A = S.x, w = A > 0. ? (FRONT + vW.y) * A * .5 : STRAIGHT, u = vW.x * w, fu = wd(u);
    vec3 con = vec3(.36, .345, .315) * (.78 + .34 * n.r) * (.9 + .2 * g.g);
    if (S.y < 0.) a = con * .8;
    else {
      float r = (vW.y - S.y) / ROW, fr = wd(r), row = floor(r), away = vD.b;
      float in_ = clamp((w - .62 - abs(u)) / fu + .5, 0., 1.);
      float x = (u + w) / SEAT, fx = fu / SEAT;
      vec2 id = vec2(floor(x), row + S.y * 9.);
      float ks = 1. - smoothstep(.25, .7, max(fx, fr));
      // sun and rain bleach some seats more than others
      float j = mix(.5, h21(id + vD.r * 97.), ks);
      vec3 sc = mix(a, vec3(dot(a, vec3(.4, .5, .1))) * 1.25 + .05, .04 + .28 * j * j + .12 * n.g) * (.86 + .28 * mix(.5, h21(id.yx + 3.), ks));
      float cover = pulse(r, .26, 1., fr) * in_ * mix(1., pulse(x, .06, .94, fx), .8);
      vec3 st = con * mix(.72, 1.08, 1. - in_);
      st *= 1. - .35 * pulse(r, .06, .26, fr) * in_;  // the shadow under the seats
      st = mix(st, vec3(.62, .55, .30), .5 * (1. - in_) * pulse(r, 0., .09, fr));
      a = mix(st, sc, cover);
      // the way out through the slope
      if (vD.g > .5) {
        float z = vW.y - S.y, k = clamp((1.7 - abs(u)) / fu + .5, 0., 1.) * clamp((4.6 - z) / wd(z) + .5, 0., 1.);
        a = mix(a, con * mix(.5, .16, smoothstep(1., 4.5, z)), k);
        in_ *= 1. - k;
      }
      if (uFull > .001) {
        // people: one by one where a seat is wide enough to see, else in bunches whose colours are averaged by as much
        float lv = max(0., floor(log2(max(max(fx, fr) / .8, 1.)) + .5)), k = exp2(lv);
        vec2 c = floor(vec2(x, id.y) / k);
        float h = h21(c + vD.r * 31. + lv * 7.), z = h21(c * 1.7 + 5.);
        vec3 avg = mix(vec3(.13, .10, .15), vec3(.32, .09, .08), away), p = mix(avg, shirt(h, away), 1. / (1. + .9 * lv));
        p = mix(p, vec3(.20, .115, .075), .22 + .2 * z * (1. - .3 * lv / (1. + lv)));
        float t = lv > .5 ? uFull * clamp(.80 + .30 * h11(vD.r * 255. * 7.7) - .0035 * vW.y, .35, 1.) : taken(vD.r * 255., vW.y, id.x, id.y);
        a = mix(a, p * mix(1.05, .75 + .6 * z, 1. / (1. + .7 * lv)), t * in_ * mix(.93, .74, lv / (1. + lv)));
        float ph = h21(c + 91.7), tw = .55 + .45 * sin(uTime * (1. + 3. * z) + h * 40.);
        e += vec3(.86, .93, 1.) * step(1. - min(.85, uPhone * k * k), ph) * in_ * tw * 2.6 / (k * k) * smoothstep(.0, .5, uNight) * smoothstep(.03, .5, z);
      }
    }
    N = normalize(N + vec3(0., .35, 0.));
    ao = .85;
    open = .72;
    ro = .7;
  } else if (m == 3) {
    float u = abs(vW.x) * S.x, k = clamp((u - S.x + .62) / wd(u) + .5, 0., 1.);
    a *= (.76 + .34 * n.r) * (.88 + .22 * g.g) * mix(.82, 1.06, k);
    if (N.y > .5) {
      a = mix(a, vec3(.60, .50, .20) * (.7 + .5 * g.r), .75 * k * clamp((.07 - vW.y) / fw.y + .5, 0., 1.));
      ao = mix(.62, .95, max(k, 1. - smoothstep(.2, .5, vW.y)));
    } else a *= .86;
    a = mix(a, a * .5, .5 * smoothstep(.6, .8, g.b * .6 + n.g * .4));
    ro = .82;
  } else if (m == 4) {
    float u = vW.x * S.x + S.x - .62, x = u / SEAT, fx = wd(x), wide = (S.x - .62) * 2.;
    if (u < 0. || u > wide || h21(vec2(floor(x), floor(vD.g * 255. + .5)) + vD.r * 97.) < .008) discard;
    vec2 q = vec2((fract(x) - .5) * SEAT, vW.y), id = vec2(floor(x), floor(vD.g * 255. + .5));
    float solid = smoothstep(.30, .8, fx), c = .10;
    vec2 b = vec2(q.x, vD.b > .5 ? (vW.y - .5) * .36 : (vW.y - .5) * .42), hf = vD.b > .5 ? vec2(.222, .18) : vec2(.228, .21);
    vec2 o = abs(b) - hf + c;
    float sd = length(max(o, 0.)) - c;
    if (sd > 0. && solid < ign()) discard;
    float j = h21(id + vD.r * 97.), z = h21(id.yx + 3.);
    a = mix(a, vec3(dot(a, vec3(.4, .5, .1))) * 1.25 + .05, .04 + .28 * j * j + .12 * n.g) * (.86 + .28 * z);
    if (vD.b > .5) a *= mix(1., .55, nr * smoothstep(.02, .0, abs(b.y - .10) - .012) * step(abs(b.x), .07));  // the hand hole
    else a *= .82 + .3 * smoothstep(.0, .2, abs(b.y));
    a *= mix(.62, 1., clamp(-sd / .02, 0., 1.)) + .38 * solid;
    a = mix(a, vec3(.25, .22, .17), .06 + .16 * g.r + .10 * step(.93, z));  // dust
    if (vD.b > .5) N = normalize(N + vec3(0., (vW.y - .5) * .5, 0.));
    ro = .42;
    ao = vD.b > .5 ? .8 : .9;
  } else if (m == 6) {
    float u = vW.x * S.x + S.x - .62, x = u / SEAT, fx = wd(x);
    if (u < 0. || u > (S.x - .62) * 2. || uFull < .001) discard;
    float bay = floor(vD.r * 255. + .5), row = floor(vD.g * 255. + .5), s = floor(x), h = h21(vec2(s, row) + bay * 31.), z = h21(vec2(row, s) + bay * 3.1);
    if (taken(bay, S.y, s, row) < .5) discard;
    float up = step(.93, fract(z * 7.3 + floor(uTime * .13 + h * 5.) * .37)) * uCheer, hop = up * .16 + uCheer * .03 * sin(uTime * (2. + 2. * z) + h * 30.);
    vec3 skin_ = mix(vec3(.42, .25, .16), vec3(.24, .13, .08), z);
    if (vW.y > 1.5) {  // seen from above: head, shoulders, thighs
      if (ign() >= smoothstep(.22, .48, V.y)) discard;
      vec2 q = vec2((fract(x) - .5) * SEAT + (h - .5) * .07, (vW.y - 2.) * .85 - .52 + .1 * (z - .5));
      float head = length(q) - .112, tor = length(q * vec2(1., 1.75) - vec2(0., .05)) - .235, leg = max(abs(abs(q.x) - .095) - .07, max(q.y, -.36 - q.y)) + step(V.y, .72);
      vec2 hand = abs(q - vec2(.09, -.20)) - vec2(.032, .055);
      if (min(head, min(tor, leg)) > 0.) discard;
      a = head <= 0. ? fract(z * 13.) < .16 ? shirt(fract(h * 3.), 0.) : vec3(.018, .015, .013) : tor <= 0. ? shirt(h, vD.b) * (.75 + .5 * z) : mix(vec3(.05, .055, .08), vec3(.12, .10, .08), step(.6, fract(h * 17.)));
      if (max(hand.x, hand.y) < 0. && h21(vec2(s, row) + 91.7) > 1. - uPhone) e = vec3(.86, .93, 1.) * uNight * 2.4;
      ao = head <= 0. || tor <= 0. ? .95 : .6;
      ro = .85;
    } else {
      // someone sitting: head on a neck, sloping shoulders, upper arms beside the trunk, forearms on the thighs, knees towards the row in front
      float big = .92 + .15 * fract(h * 23.), lean = (z - .5) * .22;
      vec2 q = vec2((fract(x) - .5) * SEAT + (h - .5) * .07, (vW.y * 1.5 - hop) / big);
      q.x -= lean * max(0., q.y - .4);
      float ax = abs(q.x), sx = sign(q.x), girl = step(.62, fract(z * 5.7)), px = max(fw.y * 1.5, 1e-4);
      vec2 hq = q - vec2((h - .5) * .05, .985);
      float head = length(hq * vec2(1.18, .90)) - .104, hair = girl * (length(max(abs(hq + vec2(0., .045)) - vec2(.058, .085), 0.)) - .052) + (1. - girl);
      float t = clamp((q.y - .70) / .145, 0., 1.), w = q.y > .70 ? .205 * sqrt(1. - t * t) : mix(.150, .205, smoothstep(.36, .70, q.y));
      float tor = max(ax - w, max(q.y - .845, .33 - q.y)), neck = max(ax - .045, abs(q.y - .87) - .06);
      float hot = up * step(.5, fract(h * 9.));  // arms in the air
      float sleeve = seg(vec2(ax, q.y), vec2(.200, .735), hot > .5 ? vec2(.245, .95) : vec2(.232, .55)) - .046;
      float fore = seg(vec2(ax, q.y), hot > .5 ? vec2(.245, .95) : vec2(.232, .54), hot > .5 ? vec2(.17, 1.24) : vec2(.085 + .06 * fract(h * 41.), .40)) - .030;
      float thigh = length(max(abs(vec2(ax - .105, q.y - .325)) - vec2(.035, .035), 0.)) - .045, shin = max(abs(ax - .115 + .02 * q.y) - .043, max(q.y - .33, .03 - q.y));
      float ph = step(1. - uPhone, h21(vec2(s, row) + 91.7)), pd = ph > .5 ? max(abs(q.x - .09) - .032, abs(q.y - .80) - .055) : 1.;
      float body = min(min(tor, sleeve), min(thigh, shin)), sd = min(min(min(head, hair), min(body, neck)), min(fore, pd));
      if (sd > .3 * px) discard;
      vec3 cloth = shirt(h, vD.b) * (.75 + .5 * z), hairc = mix(vec3(.016, .013, .012), vec3(.060, .034, .020), step(.9, fract(h * 53.))), legs = mix(vec3(.05, .055, .08), vec3(.12, .10, .08), step(.6, fract(h * 17.)));
      a = neck <= 0. ? skin_ * .7 : vec3(.03);
      if (shin <= 0.) a = mix(legs, skin_, step(.55, fract(h * 29.))) * .5;
      if (thigh <= 0.) a = legs * (.7 + 6. * max(0., q.y - .29));
      if (tor <= 0.) {
        a = cloth * (.62 + .42 * smoothstep(.36, .74, q.y)) * (1. - .38 * smoothstep(.018 + px, .004, abs(ax - w + .022)) * step(q.y, .70));
        if (!back) {
          a = mix(a, cloth * .5 + .12, .7 * step(abs(q.y - .63), .022) * step(ax, .085) * step(.5, fract(h * 19.)) * smoothstep(.05, .015, px));  // something printed across the chest
          a = mix(a, mix(vec3(.5, .49, .46), cloth * .4, step(.5, z)), step(.80 - ax * .4, q.y));  // collar
        }
        a = mix(a, vec3(.50, .045, .04), step(.90, fract(h * 61.)) * step(.765 - .6 * ax, q.y) * .9);  // scarves of the national side
      }
      if (sleeve <= 0.) a = cloth * (.70 + .35 * smoothstep(.53, .74, q.y));
      if (fore <= 0.) a = skin_ * .92;
      if (hair <= 0.) a = hairc;
      if (head <= 0.) {
        float cap = step(fract(z * 13.), .16);
        a = back || hq.y > .030 - .5 * hq.x * hq.x / .02 * .1 + .03 * z || abs(hq.x) > .082 ? hairc : skin_ * (1.04 - .5 * smoothstep(.0, -.10, hq.y));
        if (!back && px < .02) a *= 1. - .7 * smoothstep(.016 + px, .006, length((vec2(abs(hq.x) - .034, hq.y - .004)) * vec2(1., 1.7)));  // eyes
        a = mix(a, shirt(fract(h * 3.), 0.), cap * step(.012, hq.y));
      }
      if (pd <= 0.) { a = vec3(.02); e = vec3(.86, .93, 1.) * uNight * (back ? .8 : 2.4); }
      float bulge = head <= 0. ? hq.x / .1 : fore <= 0. ? 0. : clamp(q.x / .22, -1., 1.);
      N = normalize(N + vec3(0., .5, 0.) + bulge * .75 * normalize(cross(vec3(0., 1., 0.), N)));
      ao = .42 + .58 * smoothstep(.1, .85, q.y);
      ro = .85;
    }
  } else if (m == 7) {
    vec3 t = normalize(vec3(-N.z, 0., N.x) + vec3(1e-5, 0., 0.));
    vec3 r = vec3(dot(-V, t), -V.y, max(dot(V, N), .03));
    if (dot(dFdx(vP), t) * dFdx(vW.x) + dot(dFdy(vP), t) * dFdy(vW.x) < 0.) r.x = -r.x;
    float H = ${(5.6).toFixed(1)}, fl = floor(vW.y / H), y = vW.y - fl * H, top = H - .7, deep = 7.5, P = S.x;
    r.y = abs(r.y) < 1e-3 ? 1e-3 : r.y;
    float ty = ((r.y > 0. ? top : 0.) - y) / r.y, tz = deep / r.z, tc = 3.6 / r.z, tt = min(max(ty, 0.), tz);
    bool col = tc < tt && abs(fract((vW.x + r.x * tc) / P) - .5) * P < .34;
    if (col) tt = tc;
    vec3 h = vec3(vW.x, y, 0.) + r * tt;
    vec3 wall = vec3(.30, .285, .26) * (.75 + .5 * ns(h.xy * .11 + h.z * .07).r);
    float soft = smoothstep(200., 500., d);
    if (!col && tt == tz) {  // the wall at the back: shutters, doors, ways up to the seats
      float c = h.x / P, k = h11(floor(c) + fl * 57.), x = fract(c) * P;
      float hole = step(abs(x - P * .5), k < .45 ? 1.9 : 1.1) * step(h.y, k < .45 ? 3.1 : 2.4);
      vec3 door = k < .45 ? mix(vec3(.16, .20, .24), vec3(.30, .29, .27), step(.2, k)) * (.75 + .5 * step(.5, fract(h.y * 7.))) : k < .72 ? vec3(.05, .11, .20) : mix(vec3(.10, .095, .085), vec3(.20, .19, .17), pulse(h.y / .34, .0, .4, .05));  // a stair going up
      wall = mix(wall, door, hole * (1. - .5 * soft));
      wall = mix(wall, vec3(.05, .10, .24), .8 * step(h.y, 1.1) * (1. - hole) * step(fl, .5));
    } else if (!col) wall *= r.y > 0. ? .9 - .35 * pulse(h.x / P, .0, .12, .02) : .85;
    // before and after a match people lean on the parapets and pass behind them
    float who = 0.;
    if (uFull > .01 && fl > .5 && ign() > max(smoothstep(.05, .13, fw.x), smoothstep(.42, .24, r.z))) {  // seen along the front they would be slivers
      for (int i = 0; i < 2; i++) {
        float tq = (i == 0 ? .75 : 2.1) / r.z;
        if (who > .5 || tq > tt) continue;
        vec2 p = vec2(vW.x, y) + r.xy * tq;
        float sl = (p.x + (i == 0 ? 0. : uTime * (.5 + .3 * fl))) / .82 + fl * 31. + float(i) * 77., id = floor(sl), hh = h11(id * 1.37), sz = 1.60 + .18 * h11(id + 9.);
        if (hh > .55 * sqrt(uFull)) continue;
        vec2 b = vec2((fract(sl) - .5) * .82, p.y - sz);
        // head, sloping shoulders, arms, legs; some look out, some have their backs to the parapet
        float ax = abs(b.x), z = h11(id * 3.1 + 5.), st = clamp((b.y + .34) / .12, 0., 1.), w = b.y > -.34 ? .21 * sqrt(1. - st * st) : mix(.150, .21, smoothstep(-.85, -.34, b.y));
        float hd = length(vec2(b.x + (z - .5) * .05, b.y + .105) * vec2(1.22, .92)) - .102, tor = min(max(ax - w, max(b.y + .22, -.88 - b.y)), max(ax - .045, abs(b.y + .22) - .06));
        float arm = seg(vec2(ax, b.y), vec2(.200, -.36), vec2(.245 + .04 * z, -.66)) - .044, leg = max(abs(ax - .088) - .068, max(b.y + .84, -sz - b.y));
        if (min(min(hd, tor), min(arm, leg)) > 0.) continue;
        who = 1.;
        tt = tq;
        h = vec3(vW.x, y, 0.) + r * tq;
        vec3 sk = mix(vec3(.42, .25, .16), vec3(.24, .13, .08), h11(id + 2.));
        wall = leg <= 0. ? mix(vec3(.05, .06, .10), vec3(.16, .13, .10), step(.6, z)) : tor <= 0. && b.y < -.24 ? shirt(fract(hh * 17.), 0.) : arm <= 0. && b.y > -.56 ? shirt(fract(hh * 17.), 0.) * .8 : sk;
        if (hd <= 0.) wall = b.y > -.055 || z < .4 ? vec3(.018, .015, .013) : sk;
        wall *= 1.05 - .5 * ax / .25;
      }
    }
    float far_ = exp(-h.z * .22), lampX = abs(fract(h.x / P + .5) - .5) * P;
    float ld = length(vec3(lampX, h.y - top, h.z - 2.6));
    e = wall * (uSkyCol * 1.0 + uSunCol * (.03 + max(uSun.y, .0) * .13)) * (.12 + .88 * far_) * (col ? .8 : 1.);
    float on = step(h11(floor(h.x / P + .5) * 3.7 + fl * 11.), .82) * mix(.35, 1., smoothstep(.0, .4, uFull + uFlood));
    float on2 = mix(on, .6, soft);
    float open_ = 1. + 1.6 * smoothstep(.0, .5, uFull);  // on the evening of a match every lamp is lit, and the kiosks with them
    on2 = max(on2, .9 * step(.02, uFull));
    e += wall * vec3(1., .84, .58) * uNight * on2 * open_ * (.14 + 1.6 / (1. + ld * ld * .45));
    if (r.y > 0. && !col && tt < tz) e += vec3(1., .90, .70) * uNight * on2 * open_ * 2.6 * step(lampX, .75) * step(abs(h.z - 2.6), .09) * (1. - soft);
    a = vec3(.003);
    ao = .15;
    ro = .95;
    open = 0.;
  } else if (m == 5) {
    // sheets run from the back to the front edge, lapped every nine metres, each lap a little darker below; some have been replaced
    float q = vW.x / S.x, f = fw.x / S.x, l = vW.y / 9.2 + .13, fl = fw.y / 9.2, arm = abs(fract(vW.x / S.y + .5) - .5) * S.y, fine = 1. - smoothstep(.25, .8, f);
    vec2 id = floor(vec2(vW.x / 3.6, l));
    if (!back) {
      a *= (.70 + .40 * n.r) * (.92 + .13 * g.r) * mix(1., .93 + .13 * h11(floor(q)), fine);
      a *= mix(.86, 1.10, h21(id)) * mix(1., 1.13, step(.93, h21(id + 7.)));
      a *= 1. - .34 * fine * pulse(q, 0., .13, f) - .20 * (1. - fine) * pulse(vW.x / 3.6, 0., .05, fw.x / 3.6);
      a *= 1. - .40 * pulse(l, 0., .016, fl) - .20 * (1. - smoothstep(.0, .5, fract(l))) * smoothstep(.40, .70, ns(vec2(vW.x * .19, floor(l) * .37)).g);
      a = mix(a, vec3(.23, .15, .10), .55 * smoothstep(.60, .84, ns(vec2(vW.x * .16, vW.y * .010)).g * .7 + g.b * .3));
      a = mix(a, vec3(.12, .125, .11), .55 * smoothstep(11., .0, vW.y + 6. * (n.b - .5)));  // soot and moss gather by the gutter at the back
      // a capped ridge over every arm, and the walkway along the front
      a *= 1. - .30 * smoothstep(.75 + fw.x, .45, arm) + .22 * smoothstep(.45 + fw.x, .30, arm);
      open = .22;  // the masts look past the roof
      ro = .5;
      f0 = .05;
    } else {
      float pu = vW.y / 2.55, fp = fw.y / 2.55;  // purlins below the sheets, and the soot between them
      a *= (.62 + .30 * n.r) * mix(1., .90 + .16 * h11(floor(q)), fine) * (1. - .20 * fine * pulse(q, 0., .2, f));
      float pr = pulse(pu, .0, .085, fp), sh = pulse(pu, .085, .20, fp);
      a = mix(a * (1. - .42 * sh), vec3(.30, .31, .31), pr * .9);
      a = mix(a, vec3(.10, .09, .075), .40 * smoothstep(.55, .8, ns(vec2(vW.x * .12, vW.y * .02)).g));
      ao = .8;
      ro = .7;
    }
  } else if (m == 8) {
    float q = vW.x / S.x, f = fw.x / S.x;
    a *= (.80 + .26 * n.r) * (.94 + .10 * g.r) * mix(1., .92 + .14 * h11(floor(q)), 1. - smoothstep(.3, .9, f));
    a *= 1. - .30 * pulse(q, 0., .10, f);
    a = mix(a, a * vec3(.62, .56, .48), .45 * smoothstep(.52, .82, ns(vec2(vW.x * .11, vW.y * .013)).g));
    ro = .52;
    f0 = .05;
    if (back) a *= .8;
    else if (N.y > .5) open = .22;  // the masts look past the roof
  } else if (m == 9) {
    vec2 q = vW / S, f = fract(q), w = fw / S;
    float far = smoothstep(.35, .9, max(w.x, w.y)), h = h21(floor(q) + 3.), z = h21(floor(q) + 11.);
    float win = mix(pulse(q.x, .05, .95, w.x) * pulse(q.y, .26, .92, w.y), .6, far), on = step(h, uLitP * .45);
    a = mix(a * (.85 + .2 * n.r), vec3(.03, .042, .05) * (.7 + z), win * .94);
// three lights to a pane under a transom; behind them a room: brighter below its ceiling, lamps in a row, a blind half down here and there
    float bar = pulse(f.x * 3., .035, .965, w.x * 3.) * (1. - pulse(f.y, .72, .745, w.y)), blind = step(.55, h21(floor(q) + 23.)) * step(.62 - .3 * z, f.y);
    float tube = pulse(f.y, .80, .835, w.y) * pulse(f.x * 2., .22, .78, w.x * 2.) * (1. - blind);
    float room = mix(mix(.30, 1.1, f.y * f.y) * (.55 + .9 * ns(vec2(vW.x * .19 + z, vW.y * .23)).r), .8, blind) + 1.6 * tube;
    win *= mix(bar, .92, far);
    // by day: a dim room, its lamps, pale blinds; every pane hangs a hair out of line, so the sky breaks from one to the next
    vec3 dayroom = mix(vec3(.05, .055, .06) * (.5 + 1.1 * f.y * f.y), vec3(.42, .40, .35), blind) + vec3(.5, .52, .5) * tube * step(.45, z);
    a = mix(a, dayroom * mix(bar, .92, far), win * .8 * (1. - .6 * far));
    vec2 tl = (h22(floor(vec2(q.x * 3., q.y)) + 5.) - .5) * .05 * (1. - far);
    N = normalize(N + win * (tl.x * normalize(cross(vec3(0., 1., 0.), N) + 1e-4) + vec3(0., tl.y, 0.)));
    e = win * uNight * mix(on, .2, far) * mix(vec3(1., .74, .42), vec3(.80, .92, 1.), step(.45, z)) * (.10 + .30 * z) * room;
    ro = mix(.8, .12, win);
    f0 = mix(.04, .10, win);
  } else if (m == 10) {
    float s = mix(uFlood, uNight, step(.5, vD.g));
    e = a * s * vD.r * 24. * mix(.12, 1., smoothstep(40., 300., d));  // close by the lens would draw streaks across the whole picture
    a = vec3(.42, .43, .44);
    ro = .25;
  } else if (m == 11) {
    vec3 t = texture2D(tBoard, vW).rgb;
    float k = 1. - smoothstep(.2, .7, max(fw.x * 256., fw.y * 160.));
    t *= mix(1., 1.5 * pulse(vW.x * 256., .1, .9, fw.x * 256.) * pulse(vW.y * 160., .1, .9, fw.y * 160.), k);
    e = back ? vec3(0.) : t * mix(2.6, 1.15, uNight);
    a = back ? vec3(.12) : vec3(.012);
    ro = .3;
  } else if (m == 12) {
    vec2 q = vW / S.x, w = fw / S.x;
    float k = max(pulse(q.x, 0., S.y, w.x), pulse(q.y, 0., S.y, w.y));
    if (k < mix(.5, ign(), smoothstep(.1, .5, max(w.x, w.y)))) discard;
    ro = .5;
  } else if (m == 13) {  // the blue band, the measuring line, the sprinters' line, the stayers' line
    float y = vW.y;
    a *= (.80 + .28 * n.r) * (.92 + .14 * g.g) * (1. - .22 * pulse(vW.x / 5., 0., .012, fw.x / 5.));
    a = mix(a, vec3(.08, .20, .42), clamp((.6 - y) / fw.y + .5, 0., 1.));
    vec3 l = clamp((.05 - abs(vec3(y) - vec3(.8, 1.5, 3.4))) / fw.y + .5, 0., 1.) * min(1., .1 / fw.y + .2);
    a = mix(mix(mix(a, vec3(.02), l.x), vec3(.45, .05, .04), l.y), vec3(.05, .12, .42), l.z);
    a = mix(a, a * .6, .5 * smoothstep(.55, .8, ns(vec2(vW.x * .13, y * .02)).r));
    ro = .6;
  } else if (m == 14) {
    a *= .9 + .15 * g.r;
    e += a * uSunCol * .10 * max(-dot(N, uSun), 0.);
    ro = .8;
  } else if (m == 16) {  // folds run through it
    float t = uTime * 1.7, w1 = sin(vW.x * 1.9 + vW.y * .6 - t), w2 = sin(vW.y * 2.3 - vW.x * .7 + t * 1.3 + 2. * n.r), k = smoothstep(.0, 1.2, S.x);
    a *= .84 + (.12 * w1 + .09 * w2) * k;
    N = normalize(N + vec3(w1 * .16, 0., w2 * .16) * k);
    ro = .8;
  } else if (m == 15) {
    float q = vW.y / S.x, w = fw.y / S.x;
    a *= (.85 + .2 * n.r) * mix(.5, 1.05, pulse(q, .35, 1., w));
    ro = .55;
  }
  // below the roof of the west stand no sky is seen: the shade there is lit by the pitch and the sunlit seats opposite, not blue
  vec2 rel = vec2(vP.x - MID.x, MID.z - vP.z);
  float turn = (atan(-rel.y, -rel.x) + ${f(TURN * -1)}) / 1.484, lid = smoothstep(-2., 9., length(rel) - 76.8 - 31. * turn * turn) * smoothstep(1., .9, abs(turn)) * smoothstep(${f(R + 1)}, ${f(R - 1)}, length(rel)) * step(8., vP.y);
  if (m == 7 || m == 10 || (m == 5 && !back)) lid = 0.;
  ao *= 1. - .52 * lid;
  e += a * lid * (uSunCol * max(uSun.y, 0.) * vec3(.052, .048, .040) + dot(uSkyCol, vec3(.33)) * vec3(.17, .16, .145));
  vec3 c = lit(a, N, vP, ro, me, f0, ao) + e;
  c += a * open * ao * flood(vP, N);
  c += a * vec3(1., .84, .58) * vC.a * uNight * mix(.5, 1.5, smoothstep(0., .5, uFull) * .5 + .5 * uFlood);
  gl_FragColor = vec4(c, 1.);
}
`;
const DEPTH = `
uniform vec4 uBand;
flat varying vec4 vE;
void main() {
  if (abs(vE.z - 12.) < .5) discard;  // nets throw no shadow worth drawing
  gl_FragColor = vec4(1.);
}
`;
// band: [solid to, gone at, first seen at, solid from] in metres from the eye
export function paint({ inst = false, band = [0, 0, 0, 0] } = {}) {
  const o = { side: 2, defines: inst ? { INST: 1 } : {} },
    u = { ...U, uBand: v(new THREE.Vector4(...band)) };
  return [mat(VS, COMMON + FS, u, o), mat(VS, 'precision highp float;' + DEPTH, u, o)];
}
