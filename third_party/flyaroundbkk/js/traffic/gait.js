// How the people of figure.js stand, walk and are lit. All of it happens on the graphics card, from the numbers a person carries:
//   iA  start x y z, where in the round they are        iB  end x y z, speed (or heading, when standing)
//   iC  seed, light of a hall (0 outdoors), what they do, period of the crossing (or, for walkers in company, how far right of the path)
//   iD  shapes worn (three packs), colour of the trimmings    iE  colours of top, trousers or skirt, bag, hat    iF  skin, hair, shoes, build
// What they do: 0 walks a round between a and b, 1 crosses when the lights say so, 2 stands, 3 sits, 4 is led by someone else (stations).
import { WIN } from '../shade/common.js';
import { SLIM_BODY, SLIM_FS, SLIM_STROLL, SLIM_VS_MAIN } from './gait-win.js';
export const MOVE = `
attribute vec4 iA, iB, iC, iD, iE, iF;
uniform vec3 uEye;
uniform float uClock, uCrowd, uRain, uSunny;
#define TAU 6.2831853
float h1(float p) { p = fract(p * .1031); p *= p + 33.33; p *= p + p; return fract(p); }
float bits(float v, float lo, float n) { return mod(floor(v / lo + .001), n); }
const float TURN = .28;  // walkers go round in a narrow loop, half a pace wide
float gH, gS, gGo, gPh, gYaw, gAct;  // size, stride (for a body of 1.70 m), share of the walk, step, heading, what the arms do
bool gUmb, gSit;
float gPose;  // for people led by another module: 0 walks, 1 runs, 2 cycles, 3 sits on the ground, 4 aerobics, 5 tai chi, 6 pedals a boat, 7 sits on a bench
${WIN ? SLIM_STROLL : `vec3 stroll() {
  float m = iC.z;
  vec3 P = iA.xyz, d = iB.xyz - iA.xyz;
  float L = max(length(d.xz), .01), v = iB.w;
  gH = .55 + .65 * bits(iF.w, 1., 256.) / 255.;
  gYaw = iB.w;
  gPose = m > 3.5 ? iC.w : 0.;
  gSit = m > 2.5 && m < 3.5 || gPose > 5.5;
  gGo = 0.;
  gPh = 0.;
  gS = 1.3;
  if (m < 1.5 || m > 3.5) {
    if (m > 3.5) v = iB.y;
    float S = (.60 + .58 * v / sqrt(gH)) * gH * (.95 + .1 * h1(iC.x * 7.));
    float narrow = bits(iD.y, 16384., 16.);
    if (m < 1.5) S *= narrow == 1. || narrow == 5. ? .84 : narrow == 4. || narrow == 6. ? .93 : 1.;  // a narrow skirt makes for short steps
    gS = S / gH;
    if (m < .5) {
      float T = 2. * L + TAU * TURN, s = mod(uClock * v + iA.w * T, T), turn = 3.14159 * TURN;
      vec2 e = d.xz / L, f = vec2(-e.y, e.x) * TURN, h = e;
      if (s < L) P = mix(iA.xyz, iB.xyz, s / L), P.xz += f;
      else if (s < L + turn) {
        float a = (s - L) / TURN;
        P = iB.xyz;
        P.xz += f * cos(a) + e * TURN * sin(a);
        h = e * cos(a) - f / TURN * sin(a);
      } else if (s < 2. * L + turn) P = mix(iB.xyz, iA.xyz, (s - L - turn) / L), P.xz -= f, h = -e;
      else {
        float a = (s - 2. * L - turn) / TURN;
        P.xz -= f * cos(a) + e * TURN * sin(a);
        h = -e * cos(a) + f / TURN * sin(a);
      }
      P.xz += vec2(-h.y, h.x) * iC.w;
      gYaw = atan(-h.y, h.x);
      gGo = 1.;
      gPh = s / S;
    } else if (m < 1.5) {
      float T = iC.w, u = uClock + 4000. * T - iA.w, n = floor(u / T), t = u - n * T;
      float s = clamp((t - h1(iC.x * 77.) * 3.) * v, 0., L), f = s / L;
      bool back = mod(n, 2.) > .5;
      P = back ? mix(iB.xyz, iA.xyz, f) : mix(iA.xyz, iB.xyz, f);
      // down off the kerb and up again at the far side
      P.y -= clamp(min(iA.y, iB.y) - .04, 0., .14) * smoothstep(0., .8, min(f, 1. - f) * L - .7);
      gYaw = atan(-d.z, d.x) + (back ? 3.14159 : 0.) + (h1(iC.x * 31.) - .5) * 2.4 * smoothstep(L - .5, L, s);
      gGo = smoothstep(0., .45, s) * smoothstep(0., .45, L - s);
      gPh = s / S;
    } else {
      gGo = min(iB.x, 1.);
      gPh = iA.w;
    }
  }
  float z = iD.z;
  gUmb = uRain > .12 && bits(z, 262144., 2.) > .5 && m < 2.5 || uSunny > .5 && bits(z, 1048576., 2.) > .5 && m < 2.5;
  gAct = gUmb ? 5. : bits(z, 64., 16.);
  return P;
}
`}bool here() { return iC.z > 3.5 || h1(iC.x * 1931.) < uCrowd * (1. - .45 * uRain * step(iC.z, .5)); }

// ---- the pose, for a body of 1.70 m facing +x ----
vec3 pel;              // where the hips have moved to
vec3 gTilt, gChest;    // hips and chest: lean forward, drop sideways, turn
vec4 gLegR, gLegL;     // thigh, knee, foot, sideways
vec2 gHead;            // turn and nod
${WIN ? SLIM_BODY : `vec2 rot(vec2 v, float a) { float c = cos(a), s = sin(a); return vec2(v.x * c - v.y * s, v.x * s + v.y * c); }
float slow(float t) { return sin(t) * .6 + sin(t * 2.3 + 1.7) * .4; }
// where the ankle is at phase f of a step, seen from under the hip, and the pitch of the foot; the ground does not slip under it
vec3 stance(float f) {
  float k = min(gS / 1.25, 1.12), x = (.255 - f) * gS;
  float a = f < .07 ? .36 * k * (1. - f / .07) : f > .33 ? -.98 * k * pow((f - .33) / .27, 1.5) : 0.;
  vec2 v = a > 0. ? vec2(.055, .08) : vec2(-mix(.115, .165, smoothstep(.15, .8, -a)), .08);
  vec2 q = rot(v, a);
  return vec3(x - v.x + q.x, q.y, a);
}
vec3 tread(float f) {
  f = fract(f);
  if (f < .6) return stance(f);
  float u = (f - .6) / .4, e = u * u * (3. - 2. * u);
  vec3 a = stance(.6), b = stance(0.);
  return vec3(mix(a.x, b.x, e), mix(a.y, b.y, u) + .012 * sin(u * 3.14159), mix(a.z, 0., smoothstep(0., .5, u)) + b.z * smoothstep(.45, 1., u));
}
// thigh, knee and foot angles that bring the ankle there; the bones are .43 and .39 long
vec4 limb(vec2 hip, vec3 foot, float side) {
  vec2 d = foot.xy - hip;
  float L = clamp(length(d), .3, .8195), a = atan(d.x, -d.y);
  float t = a + acos(clamp((.1849 + L * L - .1521) / (.86 * L), -1., 1.)), k = 3.14159 - acos(clamp((.337 - L * L) / .3354, -1., 1.));
  return vec4(t, k, foot.z - (t - k), side);
}
// the same for a runner: a short stand, then the heel swings up behind
vec3 dash(float f) {
  f = fract(f);
  float g = min(f, .3), a = -1.05 * pow(clamp((g - .15) / .15, 0., 1.), 1.5);
  vec2 v = vec2(-mix(.115, .165, smoothstep(.15, .8, -a)), .08), q = rot(v, a);
  vec3 r = vec3(.13 * gS - g * gS - v.x + q.x, q.y, a);
  if (f < .3) return r;
  float u = (f - .3) / .7, e = u * u * (3. - 2. * u);
  return vec3(mix(r.x, .13 * gS, e), mix(r.y, .08, u) + .34 * sin(3.14159 * pow(u, .72)), mix(-1.35, .12, smoothstep(.15, .95, u)));
}
void pose() {
  float sd = iC.x, m = iC.z, t = uClock, fem = bits(iF.w, 65536., 16.) / 15., old = max(0., bits(iF.w, 1048576., 16.) - 8.) / 7.;
  bool sit = gSit;
  float g = gGo, k = min(gS / 1.25, 1.15) * g, w = gPh * TAU, still = 1. - g;
  float q = smoothstep(-.35, .35, slow(t * .22 + sd * 90.)) * 2. - 1.;  // the leg that carries the weight
  float hip = .9;
  // hips: up and down twice a step, over the standing leg, dropping on the other side
  pel = vec3(0., (-.022 - .02 * cos(2. * w)) * g - .002 * still, .018 * cos(w - 1.9) * g * (1. + .5 * fem) + .030 * q * still);
  gTilt = vec3(0., .055 * cos(w - 1.3) * k * (.7 + .7 * fem) + .055 * q * still, .10 * cos(w) * k);
  gChest = vec3(.045 * k + .24 * old + .02, -.02 * cos(w - 1.3) * k - .035 * q * still, -.11 * cos(w) * k + .05 * slow(t * .31 + sd * 50.) * still);
  gHead = vec2(.04 * sin(w) * k + still * .55 * slow(t * .37 + sd * 33.) + g * .22 * slow(t * .29 + sd * 21.), -.12 * old + .04 + .05 * slow(t * .4 + sd * 12.));
  vec3 fr = tread(gPh), fl = tread(gPh + .5);
  float wide = .018 + .03 * h1(sd * 19.), ahead = (h1(sd * 23.) - .5) * .16;
  fr = mix(vec3(ahead, .08, 0.), fr, g);
  fl = mix(vec3(-ahead, .08, 0.), fl, g);
  if (sit) {
    hip = .47 / gH + .085;
    pel = vec3(-.04, hip - .9, 0.);
    gTilt = vec3(0.);
    float to = step(.45, h1(sd * 29.));
    gChest = vec3((gAct > 9.5 && gAct < 10.5 ? .20 : .06) + .05 * slow(t * .3 + sd * 9.) + .2 * old, 0., .08 * slow(t * .27 + sd * 7.));
    fr = vec3(.36 + .10 * h1(sd * 3.), max(.08, hip - .45), 0.);
    fl = vec3(.36 + .16 * (h1(sd * 5.) - .5), max(.08, hip - .45), 0.);
    wide = .035 + .05 * h1(sd * 19.);
  }
  if (gPose > .5) {
    float b = t * 6.8 + h1(sd * 7.) * .35, act = mod(floor(b / 25.13), 3.), x = sin(b), hop = abs(cos(b)), one = h1(sd * 71.);
    if (gPose < 1.5) {
      fr = dash(gPh); fl = dash(gPh + .5);
      pel.xy = vec2(.02, -.062 + .032 * cos(2. * w - 5.03));
      gChest = vec3(.13 + .2 * old, 0., -.17 * cos(w));
      gHead = vec2(gHead.x * .4, -.02);
    } else if (gPose < 2.5) {
      float c = -w;
      pel = vec3(-.17 / gH, .955 / gH - .9, .012 * sin(c));
      fr = vec3(vec2(-.05 + .16 * cos(c), .38 + .16 * sin(c)) / gH, -.12);
      fl = vec3(vec2(-.05 - .16 * cos(c), .38 - .16 * sin(c)) / gH, -.12);
      gTilt = vec3(0.);
      gChest = vec3(.42, 0., 0.);
      gHead = vec2(gHead.x * .4, -.12);
      wide = .0;
    } else if (gPose < 3.5) {
      pel = vec3(-.12, .10 - .9, 0.);
      gTilt = vec3(0.);
      bool up = one < .5;
      fr = up ? vec3(.36, .08, 0.) : vec3(.74, .09, 1.1);
      fl = up ? vec3(.43, .08, 0.) : one < .8 ? vec3(.72, .09, 1.15) : vec3(.42, .08, 0.);
      gChest = vec3((up ? .30 : -.20) + .04 * slow(t * .3 + sd * 9.), 0., .10 * slow(t * .27 + sd * 7.));
      wide = up ? .05 : .09;
    } else if (gPose < 4.5) {
      vec2 lift = vec2(max(0., x), max(0., -x)) * (act < .5 ? 1. : .3);
      fr = vec3(.10 * lift.x, .08 + .26 * lift.x, -.3 * lift.x);
      fl = vec3(.10 * lift.y, .08 + .26 * lift.y, -.3 * lift.y);
      pel = vec3(0., -.045 + .03 * hop, (act > .5 && act < 1.5 ? .16 : .05) * sin(b * .5));
      wide = act > 1.5 ? .04 + .20 * hop : .05;
      gTilt = vec3(0.); gChest = vec3(.03, 0., .08 * x);
      gHead = vec2(0.);
    } else if (gPose < 5.5) {
      float c = t * .55 + h1(sd * 7.) * .25, v = sin(c * .5);
      pel = vec3(.06 * v, -.10 - .03 * sin(c), .05 * v);
      fr = vec3(.12, .08, 0.); fl = vec3(-.12, .08, 0.);
      wide = .13;
      gTilt = vec3(0.); gChest = vec3(.03, 0., .22 * v);
      gHead = vec2(.2 * v, .05);
    } else if (gPose < 6.5) {
      float c = -(t * 4. * step(.3, h1(sd * 3.)) + sd * 9.);
      fr = vec3(.50 + .08 * cos(c), .24 + .07 * sin(c), -.15);
      fl = vec3(.50 - .08 * cos(c), .24 - .07 * sin(c), -.15);
    }
  }
  if (m < .5 && iC.w != 0.) gHead.x += -sign(iC.w) * (.15 + .45 * smoothstep(-.1, .5, slow(t * .45 + sd * 70.)));  // a glance at the one beside
  if (gAct > .5 && gAct < 1.5) gHead = vec2(gHead.x * .25, .46 + .05 * slow(t * .5 + sd));    // looks at the phone
  if (gAct > 8.5 && gAct < 9.5) gHead = vec2(gHead.x * .5, .04 + .07 * sin(t * 2.1 + sd * 40.) * step(0., slow(t * .4 + sd * 60.)));  // nods in talk
  if (gAct > 9.5 && gAct < 10.5) gHead.y = .30 + .1 * slow(t * .6 + sd * 5.);
  if (gAct > 11.5 && gAct < 12.5) gHead = vec2(0., .22);
  vec2 hR = vec2(pel.x + .088 * gTilt.z, hip + (sit ? 0. : pel.y) + .088 * gTilt.y), hL = vec2(pel.x - .088 * gTilt.z, hip + (sit ? 0. : pel.y) - .088 * gTilt.y);
  // feet a little apart; walking they fall close to one line
  float apart = mix(wide, -.012, gPose > 1.5 ? 0. : g);
  gLegR = limb(hR, fr, atan(apart - pel.z, .8));
  gLegL = limb(hL, fl, atan(apart + pel.z, .8));
}
void turnXY(inout vec3 p, inout vec3 n, vec2 c, float a) { p.xy = c + rot(p.xy - c, a); n.xy = rot(n.xy, a); }
void turnYZ(inout vec3 p, inout vec3 n, vec2 c, float a) { p.yz = c + rot(p.yz - c, a); n.yz = rot(n.yz, a); }
void turnXZ(inout vec3 p, inout vec3 n, vec2 c, float a) { p.xz = c + rot(p.xz - c, -a); n.xz = rot(n.xz, -a); }
// w: how far this point follows ankle, knee and hip
void legs(inout vec3 p, inout vec3 n, vec3 w, float side) {
  vec4 a = side > 0. ? gLegR : gLegL;
  turnXZ(p, n, vec2(0., .068), -(.05 + .07 * (1. - gGo)) * w.x);  // toes out
  turnXY(p, n, vec2(0., .08), a.z * w.x);
  turnXY(p, n, vec2(0., .47), -a.y * w.y);
  turnXY(p, n, vec2(0., .90), a.x * w.z);
  turnYZ(p, n, vec2(.90, .088), a.w * w.z);
  p += vec3(pel.x + p.z * side * gTilt.z, pel.y + p.z * side * gTilt.y, pel.z * side);
}
// a skirt hangs from the leg in front and is pushed back by the other one
void drape(inout vec3 p, inout vec3 n, vec3 w) {
  float s = smoothstep(-.09, .09, p.z), mid = 1. - abs(2. * s - 1.), f = smoothstep(-.03, .03, p.x);
  float a = mix(mix(gLegL.x, gLegR.x, s), mix(min(gLegL.x, gLegR.x), max(gLegL.x, gLegR.x), f), .35 + .5 * mid);
  float k = mix(max(gLegL.y, gLegR.y), min(gLegL.y, gLegR.y), f), wide = smoothstep(.13, .2, length(p.xz));
  float loose = 1. - .25 * wide * gGo;
  if (gSit) {
    // the lap: cloth lies on the thighs
    float d = smoothstep(.93, .74, p.y);
    p.x = mix(p.x, clamp(p.x, -.075, .088), d);
    p.z = mix(p.z, clamp(p.z, -.16, .16), d);
  }
  turnXY(p, n, vec2(0., .47), -mix(k, mix(gLegL.y, gLegR.y, s), .4) * w.y * loose);
  turnXY(p, n, vec2(0., .90), a * w.z * loose);
  p.x += .02 * wide * sin(gPh * 2. * TAU - 1.2) * gGo * w.y;
}
const vec3 SH = vec3(-.012, 1.372, .163);
const float CA = .970296, SA = .241922;
// angles of an arm: forward, out, turned in, elbow; and of the forearm turned palm up, wrist
void reach(float side, out vec4 q, out vec2 r) {
  float sd = iC.x, t = uClock, still = 1. - gGo, k = min(gS / 1.25, 1.2) * gGo, own = h1(sd * 43. + side), s = side;
  float a = cos((gPh + (side > 0. ? .5 : 0.)) * TAU), old = max(0., bits(iF.w, 1048576., 16.) - 8.) / 7.;
  if (bits(iD.z, 524288., 2.) > .5) s = -s;  // left-handed
  q = vec4(.0 + (.29 + .10 * own) * a * k, .11 + .05 * own, .24, .16 + .14 * own + .17 * max(0., a) * k + .20 * k);
  r = vec2(0.);
  q.x += still * (-.05 + .10 * (own - .5) + .03 * slow(t * .5 + own * 40.));
  q.w += old * .3;
  if (gPose > .5 && gPose < 5.5) {
    float b = t * 6.8 + h1(sd * 7.) * .35, act = mod(floor(b / 25.13), 3.), x = sin(b), hop = abs(cos(b));
    if (gPose < 1.5) q = vec4(-.12 + .62 * a, .15, .36, 1.55 + .22 * a);
    else if (gPose < 2.5) q = vec4(1.18, .13, .10, .42), r = vec2(-.5, -.3);
    else if (gPose < 3.5) { if (gAct < .5) q = h1(sd * 71.) < .5 ? vec4(.95, .16, .50, .75 + .2 * own) : vec4(-.52, .30, -.1, .06); }
    else if (gPose < 4.5) q = act < .5 ? vec4(.45 + .7 * x * side, .16, .3, 1.5) : act < 1.5 ? vec4(0., 1.2 + 1.2 * x, 0., .2) : vec4(0., .2 + 2.2 * hop, 0., .2);
    else {
      float c = t * .55 + h1(sd * 7.) * .25, y = sin(c);
      q = vec4(.80 + .60 * y * (h1(floor(c / TAU) * 3.) < .5 ? 1. : side), .32, .30, .55 + .25 * y);
      r = vec2(.3, -.2);
    }
    if (gPose < 2.5 || gPose > 3.5 || gAct < .5) return;
  }
  if (gAct < .5) return;
  float sway = .10 * a * k;
  if (gAct < 1.5) { if (s > 0.) q = vec4(.31, .07, .43, 1.65), r = vec2(1.43, .45); else if (h1(sd * 61.) < .4) q = vec4(.31, .32, .58, 1.73), r = vec2(1.38, .2); }
  else if (gAct < 2.5) { if (s > 0.) q = vec4(1.5, .13, .30, 2.51), r = vec2(-.13, -.34); }
  else if (gAct < 3.5) { if (s > 0.) q = vec4(.05, .49, .34, 2.47), r = vec2(.78, .70); }
  else if (gAct < 4.5) { if (s > 0.) q = vec4(-.01 + sway, .22, .14, .08), r = vec2(.13, .16); }
  else if (gAct < 5.5) { if (s > 0.) q = vec4(-.16 + .3 * sway, .14, .12, 2.1), r = vec2(.07, -.12); }
  else if (gAct < 6.5) { q = vec4(.03, .19, .76, 1.08); r = vec2(-.12, .53); }
  else if (gAct < 7.5) { q = vec4(.37 + .06 * s, .16, 1.22, 1.73); r = vec2(.45, .29); }
  else if (gAct < 8.5) { if (s > 0.) q = vec4(-.61, .80, .77, 1.92), r = vec2(.42, -.70); }
  else if (gAct < 9.5) {
    float e = smoothstep(-.2, .5, slow(t * .55 + sd * 77. + side * 2.)) * (s > 0. ? 1. : .5);
    q = mix(q, vec4(-.02 + .10 * sin(t * 2.3 + sd * 9.), .16 + .08 * sin(t * 1.7), .10 + .12 * sin(t * 1.9 + sd), 1.70 + .22 * sin(t * 2.9 + sd * 5.)), e);
    r = vec2(1.1 * e, .1 * e);
  } else if (gAct < 10.5) {
    float e = s > 0. ? smoothstep(.1, .7, slow(t * .9 + sd * 31.)) : 0.;  // to the mouth and back
    q = mix(s > 0. ? vec4(.08, .16, .23, 1.53) : vec4(.27, .50, .76, 1.53), vec4(1.09, .21, .69, 2.36), e);
    r = mix(s > 0. ? vec2(-.13, .03) : vec2(-.99, -.12), vec2(.64, -.32), e);
  } else if (gAct < 11.5) { if (s > 0.) q = vec4(.11 + .3 * sway, .30, .50, 2.0), r = vec2(.31, -.40); }
  else if (gAct < 12.5) { q = vec4(-.15, .32, .47, 1.78); r = vec2(.97, .02); }
  else if (gAct < 13.5) { if (side < 0.) q = vec4(.04, .24, .1, .20); }  // a grown-up with a child on the left
  else if (gAct < 14.5) { if (side > 0.) q = vec4(-.45, 1.05, .0, 1.); }  // the child
  else if (own < .7 || s > 0.) { q = vec4(-.47, .51, .69, 1.43); r = vec2(.73, -.39); }  // a hand in the pocket
}
void arms(inout vec3 p, inout vec3 n, vec3 w, float side, float broad) {
  vec4 q;
  vec2 r;
  reach(side, q, r);
  vec3 sh = SH + vec3(0., 0., broad), v = p - sh;
  v.yz = vec2(v.y * CA - v.z * SA, v.y * SA + v.z * CA);
  n.yz = vec2(n.y * CA - n.z * SA, n.y * SA + n.z * CA);
  float s = -v.y;
  turnYZ(v, n, vec2(-.572, 0.), r.y * w.x);
  turnXZ(v, n, vec2(0.), -r.x * smoothstep(.33, .57, s));
  turnXY(v, n, vec2(0., -.316), q.w * w.y);
  turnXZ(v, n, vec2(0.), q.z * smoothstep(0., .27, s));
  v.yz = vec2(v.y * CA + v.z * SA, -v.y * SA + v.z * CA);
  n.yz = vec2(n.y * CA + n.z * SA, -n.y * SA + n.z * CA);
  turnYZ(v, n, vec2(0.), (.2443 - q.y) * w.z);
  turnXY(v, n, vec2(0.), q.x * w.z);
  p = v + sh;
}
void nod(inout vec3 p, inout vec3 n, float w) {
  turnXY(p, n, vec2(-.012, 1.475), -(gHead.y - gChest.x * .6) * w);
  turnXZ(p, n, vec2(-.012, 0.), (gHead.x - gChest.z) * w);
}
// w: 0 at the hips, 1 from the chest up
void trunk(inout vec3 p, inout vec3 n, float w) {
  turnXY(p, n, vec2(0., .96), -gChest.x * w);
  turnYZ(p, n, vec2(.96, 0.), -mix(gTilt.y, gChest.y, w));
  turnXZ(p, n, vec2(0.), mix(gTilt.z, gChest.z, w));
  p += pel;
}
`}`;
// The build of a body: broad or narrow at shoulders, waist and hips, thin or stout, a child's big head.
const BUILD = `
float gFem, gFat, gChild;
void whose() {
  float b = bits(iF.w, 65536., 256.), age = floor(b / 16.);
  gFem = mod(b, 16.) / 15.;
  gChild = age < 7.5 ? age / 7. : 0.;
  gFat = bits(iF.w, 256., 256.) / 127.5 - 1.;
}
float across(float y) {
  float s = smoothstep(1.12, 1.32, y), h = smoothstep(1.04, .92, y) * smoothstep(.15, .8, y);
  float mid = 1. - s - h;
  return s * mix(1.055, .90, gFem) + h * mix(.97, 1.06, gFem) + mid * mix(1.04, .90, gFem) - .07 * gChild * s + .05 * gFat * s;
}
float gBust = 0.;  // the picture gets its shading from this, point by point
void shape(inout vec3 p, inout vec3 n, float limb, vec3 w, bool cloth, out float broad) {
  broad = (across(1.36) - 1.) * .165;
  float y = limb > 1.5 ? 1.36 : limb < .5 && p.y > 1.15 ? mix(p.y, 1.36, w.z) : p.y, fat = max(gFat, 0.);
  if (p.y < 1.47) {
    p.z += (across(y) - 1.) * clamp(p.z, -.165, .165);
    float f = limb > 1.5 ? .011 + .012 * fat : limb > .5 ? mix(.007, .022, smoothstep(.4, .75, p.y)) * (1. + .4 * fat) : mix(.018, .034, fat);
    if (limb > 1.5) f *= smoothstep(.60, .52, length(p - SH));
    // away from the bone and not along the surface, so that hems, straps and hair stay in one piece
    vec3 ax = limb > 1.5 ? p - SH : vec3(p.x + .008, 0., limb > .5 ? p.z - .088 : p.z);
    if (limb > 1.5) ax -= vec3(0., -CA, SA) * dot(ax, vec3(0., -CA, SA));
    vec3 go = ax / max(length(ax), limb > 1.5 ? .02 : .05) * f;
    float torso = mix(.018, .034, fat) * smoothstep(1.49, 1.40, p.y);
    if (limb < .5) go *= smoothstep(1.49, 1.40, p.y);
    else if (limb > 1.5) go = mix(normalize(vec3(p.x + .008, 0., p.z)) * torso, go, smoothstep(.02, .16, length(p - SH)));  // the top of the sleeve stays with the shoulder
    p += go * gFat;
    if (limb < .5) {
      float g = exp(-pow((p.y - 1.05) / .13, 2.)), fr = smoothstep(-.02, .10, p.x);
      p.x += fat * g * (.095 * fr - .012);
      n.y -= fat * g * fr * (p.y - 1.05) * -4.5 * .5;
      // bust
      float a = gFem * (.55 + .6 * h1(iC.x * 47.)) * (1. - gChild) * smoothstep(-.01, .10, p.x);
      vec2 q = vec2(p.y - 1.248, sqrt(p.z * p.z + .0012) - .072) / vec2(.060, .058);
      float bu = exp(-dot(q, q)) * .036 * a, up = exp(-pow((p.y - 1.262) / .06, 2.) - pow(p.z / .11, 2.)) * .012 * a;
      p.x += bu + up;
      gBust = gFem * (.55 + .6 * h1(iC.x * 47.)) * (1. - gChild);
    }
  }
  if (limb < .5) p = mix(p, vec3(-.012, 1.475, 0.) + (p - vec3(-.012, 1.475, 0.)) * (.98 + .27 * gChild - .025 * gFem), w.x);
  n = normalize(n);
}
`;
// t: near and far limit of this level; uLevel 0 finest .. 4
export const VS =
  MOVE +
  BUILD +
  (WIN ? SLIM_VS_MAIN : `
attribute vec4 aV;  // first point of the rack, points to a shape, slot, side
uniform highp sampler2D tFolk;
uniform float uNear, uFar, uLevel, uThin;
uniform vec3 uSunAt;
varying vec3 vP, vN, vL;
varying vec4 vU;   // pattern coordinates, cover, occlusion
varying vec3 vO;   // share of the sun, crease, height above the ground
flat varying vec3 vC, vD, vS;
flat varying vec4 vK;  // key, seed, pattern, flags
flat varying vec3 vT;  // fade in, fade out, light of a hall
vec3 hue(float v) { vec3 c = vec3(mod(v, 256.), mod(floor(v / 256.), 256.), floor(v / 65536.)) / 255.; return c * c; }
float shapeOf(int s) {
  vec4 d = iD;
  switch (s) {
    case 0: return bits(d.x, 1., 16.);
    case 1: return bits(d.x, 16., 16.);
    case 2: return bits(d.x, 256., 16.);
    case 3: return 0.;
    case 4: return bits(d.y, 1., 8.);
    case 5: return bits(d.y, 8., 8.);
    case 6: return gAct > 4.5 && gAct < 5.5 ? 1. : bits(d.y, 64., 4.);
    case 7: return bits(d.y, 256., 4.);
    case 8: case 9: return bits(d.y, 1024., 16.);
    case 10: return bits(d.y, 16384., 16.);
    case 11: case 12: return bits(d.y, 262144., 8.);
    case 13: return uRain > .2 && iC.y < .01 && bits(d.z, 8388608., 2.) > .5 && !gUmb ? 5. : bits(d.z, 1., 8.);
    case 14: return gUmb ? 2. : bits(d.z, 8., 8.);
    case 15: return bits(d.x, 32768., 8.);
    case 16: return bits(d.x, 4096., 8.);
  }
  return 15.;
}
float ball(vec3 p, vec3 s, vec3 c, float r) {  // soft shade of a ball at c
  vec3 o = c - p;
  float b = dot(o, s);
  return 1. - smoothstep(r * 1.3, r * .55, sqrt(max(dot(o, o) - b * b, 0.))) * smoothstep(0., r * .5, b);
}
const float HEM[9] = float[9](.8, .5, .5, .47, .13, .12, .24, .63, .3);  // where each kind of skirt ends
void main() {
  gl_Position = vec4(2., 2., 2., 1.);
  vec3 P = stroll();
  float d = length(P + vec3(0., 1., 0.) - uEye), slot = aV.z;
  int si = int(slot + .5);
  vT = vec3(uNear > 0. ? smoothstep(uNear * .86, uNear, d) : 1., 1. - smoothstep(uFar * .86, uFar, d), iC.y);
  // farther off a crowd is thinned out evenly, so that it covers the same share of the picture
  if (uThin > 0.) { float k = uThin * uThin / (d * d); vT.y *= smoothstep(k, k * .8, h1(iC.x * 517.)); }
  if (vT.x <= 0. || vT.y <= 0. || !here()) return;
  float side = aV.w, kind = shapeOf(si);
  if (kind > (slot > 9.5 && slot < 10.5 ? 14.5 : slot > 11.5 ? 6.5 : 99.)) return;
  bool lefty = bits(iD.z, 524288., 2.) > .5;
  int at = int(aV.x + kind * aV.y + .5);
  ivec2 e = ivec2((at % 1024) * 2, at / 1024);
  vec4 A = texelFetch(tFolk, e, 0), B = texelFetch(tFolk, e + ivec2(1, 0), 0);
  // unpack
  vec3 p = A.xyz, n;
  float limb = mod(A.w, 8.), key = bits(A.w, 8., 16.), ao = floor(A.w / 128. + .001) / 127.;
  n.xz = vec2(mod(B.x, 4096.), floor(B.x / 4096.)) / 2047.5 - 1.;
  n.y = 1. - abs(n.x) - abs(n.z);
  if (n.y < 0.) n.xz = (1. - abs(n.zx)) * vec2(n.x < 0. ? -1. : 1., n.z < 0. ? -1. : 1.);
  n = normalize(n);
  vec2 uv = vec2(mod(B.y, 4096.), floor(B.y / 4096.)) / 1023.75 - 2.;
  vec3 w = vec3(mod(B.z, 256.), bits(B.z, 256., 256.), floor(B.z / 65536.)) / 255.;
  whose();
  pose();
  bool hat = bits(iD.x, 32768., 8.) < 6.5;
  // hair is pressed flat under a hat
  if (si == 1 && hat && p.y > 1.60) { float t = smoothstep(1.60, 1.66, p.y); p.xz = mix(p.xz, vec2(-.008, 0.) + (p.xz + vec2(.008, 0.)) * .90, t); p.y = min(p.y, 1.695); }
  if (si == 0 && bits(iD.x, 16., 16.) > 12.5) p.z = clamp(p.z, -.074, .074);  // ears under a scarf
  vL = p;
  float broad, crease = 0., ws = smoothstep(.97, 1.30, p.y);
  if (si == 14 && lefty) side = -1.;
  vec3 hang = p;
  if (si == 13 && limb < .5) {
    // straps lie on top of a loose shirt too
    float t = bits(iD.x, 256., 16.);
    if (t == 1. || t == 2. || t == 7. || t == 8.) p.xz += normalize(p.xz + 1e-4) * .013;
  }
  if (limb > 2.5) { p = SH + vec3(.004, -.645 * CA + .02 * SA, .645 * SA + .02 * CA); w = vec3(w.x, 1., 1.); }
  shape(p, n, min(limb, 2.), w, slot > 1.5, broad);
  if (uLevel > 2.5) {
    // far away: the open top of the sleeve goes into the shoulder, and the leg ends in something like a shoe
    if (limb > 1.5 && limb < 2.5) p = mix(p, SH + vec3(0., -.05, -.025), .55 * smoothstep(.14, .02, length(p - SH)));
    if (uLevel > 3.5 && limb > .5 && limb < 1.5 && p.y < .12) p = vec3(p.x * 1.5 + .035, max(p.y - .06, 0.), p.z);
  }
  if (limb > 1.5) {
    crease = w.y * (1. - w.y) * 4.;
    arms(p, n, limb > 2.5 ? vec3(1.) : w, side, broad);
    p.z *= side;
    n.z *= side;
    trunk(p, n, mix(ws, 1., w.z));
    if (limb > 2.5) {
      n = normalize(n);
      hang.z *= side;
      float sw = w.x < .5 ? 0. : 1.;
      vec4 q = vec4(0.);
      vec3 hn;
      hn.xz = vec2(mod(B.x, 4096.), floor(B.x / 4096.)) / 2047.5 - 1.;
      hn.y = 1. - abs(hn.x) - abs(hn.z);
      if (hn.y < 0.) hn.xz = (1. - abs(hn.zx)) * vec2(hn.x < 0. ? -1. : 1., hn.z < 0. ? -1. : 1.);
      hn.z *= side;
      n = normalize(hn);
      if (gUmb) hang *= 1.06;
      turnXY(hang, n, vec2(0.), .16 * sin(gPh * TAU + 2.) * gGo * (gUmb ? .15 : 1.));
      p += hang;
    }
  } else if (limb > .5) {
    crease = w.y * (1. - w.y) * 4. * min(side > 0. ? gLegR.y : gLegL.y, 1.5) + w.z * (1. - w.z) * 3.;
    // under a skirt the legs are drawn thinner, so that they stay under it
    int sk = int(bits(iD.y, 16384., 16.));
    if (sk > 0 && sk < 9) { float t = smoothstep(HEM[sk] - .02, HEM[sk] + .12, p.y); p.xz = mix(p.xz, vec2(-.004, .078) + (p.xz - vec2(-.004, .088)) * .58, t); }
    legs(p, n, w, side);
    p.z *= side;
    n.z *= side;
  } else {
    if (p.y > 1.15) {
      if (w.z > .001 && si == 2) {
        // the shoulder of a shirt goes with the arm
        float s = p.z < 0. ? -1. : 1.;
        p.z *= s; n.z *= s;
        arms(p, n, vec3(0., 0., w.z), s, broad);
        p.z *= s; n.z *= s;
      }
      nod(p, n, w.x);
    } else {
      // cut coarsely, the edge of a shirt needs more room over what is under it
      if (si == 2 && (kind == 3. || kind == 6. || kind == 9.)) p.xz *= 1. - .10 * smoothstep(1.046, 1.024, p.y);  // tucked in
      if (uLevel > .5 && w.x < .001) p.xz *= 1. + .035 * min(uLevel, 3.) * smoothstep(1.10, .98, p.y) * (si == 2 && (kind < 2.5 || kind > 4.5 && kind < 5.5 || kind > 7.5 && kind < 8.5) ? 1. : si == 10 && kind > .5 ? .8 : 0.);
      if (w.z > .001) drape(p, n, w);
    }
    trunk(p, n, ws);
  }
  p *= gH;
  // ---- light that the body takes from itself ----
  float q = cos(gYaw), r = sin(gYaw), sun = 1.;
  if (uLevel < 2.5) {
    vec3 S = vec3(uSunAt.x * q - uSunAt.z * r, uSunAt.y, uSunAt.x * r + uSunAt.z * q), u = p / gH;
    float cx = .55 * sin(gChest.x);
    vec3 H = pel + vec3(cx + .03 + .10 * gHead.y, 1.60, 0.), C = pel + vec3(cx * .45, 1.26, 0.), F = pel + vec3(0., 1.02, 0.);
    if (w.x < .6 || limb > .5) sun *= ball(u, S, H, .10);
    if (limb > .5 || p.y / gH < 1.12) sun *= mix(1., ball(u, S, C, .145), limb > 1.5 ? w.z * smoothstep(.55, .95, w.y + .7) : 1.);
    if (limb > .5) sun *= mix(1., ball(u, S, F, .135), limb > 1.5 ? 1. : 1. - w.z);
    if (S.y > .05 && si != 15 && (hat || gUmb)) {
      vec3 b = gUmb ? pel + vec3(.02, 1.95, .02) : H + vec3(.0, .055, 0.);
      vec3 t = u + S * ((b.y - u.y) / S.y);
      float R = gUmb ? .5 : bits(iD.x, 32768., 8.) < .5 ? .10 : .175;
      if (!gUmb && bits(iD.x, 32768., 8.) < .5) t.x -= .07;
      if (u.y < b.y && si != 14) sun *= smoothstep(R * .85, R * 1.12, length(t.xz - b.xz));
    }
  }
  vO = vec3(sun, crease, gBust);
  p = vec3(p.x * q + p.z * r, p.y, -p.x * r + p.z * q) + P;
  vN = vec3(n.x * q + n.z * r, n.y, -n.x * r + n.z * q);
  vP = p;
  // ---- colours ----
  vS = hue(iF.x);
  vD = hue(iD.w);
  float pat = 0., flags = 0.;
  if (key < 1.5) vC = vS, pat = bits(iD.x, 1., 16.), flags = bits(iD.z, 2097152., 4.);
  else if (key < 2.5) vC = hue(iE.x), pat = bits(iD.z, 1024., 16.), flags = bits(iD.x, 256., 16.);
  else if (key < 3.5) vC = hue(iE.y), pat = bits(iD.z, 16384., 16.), flags = si == 10 && kind < .5 ? 1. : 0.;
  else if (key < 4.5) vC = hue(iF.y), pat = kind;
  else if (key < 5.5) vC = hue(iF.z), pat = kind;
  else if (key < 6.5) vC = uRain > .2 && kind > 4.5 && si == 13 ? mix(vec3(.75, .62, .05), vec3(.55, .62, .70), step(.5, h1(iC.x * 5.))) : hue(iE.z), pat = si == 14 ? 20. : kind;
  else if (key < 7.5) vC = vec3(.016, .016, .018);
  else if (key < 8.5) vC = vec3(.45, .62, .95);
  else if (key < 9.5) vC = vD;
  else if (key < 10.5) vC = hue(iE.w), pat = kind;
  else if (key < 11.5) vC = hue(iE.w), pat = floor(h1(iC.x * 211.) * 4.);
  else if (key < 12.5) vC = vec3(.62, .62, .60);
  else vC = vec3(.50, .48, .44);
  vK = vec4(key, iC.x, pat, flags);
  vU = vec4(uv, si == 1 && hat ? min(B.w, (1.668 - vL.y) * 60.) : B.w, ao);  // no hair where the hat sits
  gl_Position = projectionMatrix * viewMatrix * vec4(p, 1.);
}`);
export const FS = WIN ? SLIM_FS : `
varying vec3 vP, vN, vL;
varying vec4 vU;
varying vec3 vO;
flat varying vec3 vC, vD, vS;
flat varying vec4 vK;
flat varying vec3 vT;
uniform float uFine;
vec3 bump(vec3 N, float h) {
  vec3 x = dFdx(vP), y = dFdy(vP), a = cross(y, N), b = cross(N, x);
  float k = dot(x, a);
  return normalize(abs(k) * N - sign(k) * (dFdx(h) * a + dFdy(h) * b));
}
float line(vec2 p, vec2 a, vec2 b) { vec2 q = p - a, d = b - a; return length(q - d * clamp(dot(q, d) / dot(d, d), 0., 1.)); }
float ink(float d, float w) { return smoothstep(w, -w, d); }  // inside where d < 0
// woven and printed cloth: u in metres, w = size of a pixel there
vec3 weave(float k, vec2 u, vec3 a, vec3 b, float w, float sd) {
  if (k < .5) return a;
  if (k < 1.5) { float s = mix(.035, .07, fract(sd * 7.7)); return mix(a, b, pulse(u.y / s, 0., .45, w / s)); }
  if (k < 2.5) {
    float s = mix(.045, .09, fract(sd * 5.3)), x = pulse(u.x / s, 0., .42, w / s), y = pulse(u.y / s, 0., .42, w / s);
    float t = pulse(u.x / s, .68, .74, w / s) + pulse(u.y / s, .68, .74, w / s);
    return mix(mix(a, b, (x + y) * .42), b * .4, min(t, 1.) * .5);
  }
  if (k < 3.5) {
    // blossoms
    float s = .075, f = smoothstep(.030, .010, w);
    vec2 q = u / s;
    q.x += .5 * mod(floor(q.y), 2.);
    vec2 c = floor(q), e = fract(q) - .5 - (h22(c + sd) - .5) * .35;
    float r = length(e), t = atan(e.y, e.x), petal = ink(r - .26 - .10 * cos(5. * t + 6. * h21(c)), w / s + .02);
    vec3 o = mix(a, mix(b, b.gbr * .8 + .1, step(.6, h21(c + 3.))), petal);
    o = mix(o, vec3(.6, .42, .06), ink(r - .09, w / s + .02));
    o = mix(o, a * .45 + vec3(.0, .04, .01), ink(abs(r - .47) - .03, w / s + .02) * .5);
    return mix(mix(a, b, .33), o, f);
  }
  if (k < 4.5) {
    // denim: a slanted twill, washed pale where it rubs
    float t = pulse((u.x * .8 + u.y) / .0035, 0., .5, w / .0035);
    vec3 c = a * mix(.82, 1.12, t);
    float wash = ns(u * 2.1 + sd).g * .7 + ns(u * vec2(9., .8) + sd).r * .3;
    return mix(c, c * 1.5 + .025, smoothstep(.42, .68, wash) * .55);
  }
  if (k < 5.5) return mix(a, b, pulse(u.x / .018, 0., .12, w / .018));
  if (k < 6.5) {
    // bands of zigzag and diamonds
    float s = .11, y = u.y / s, r = floor(y), f = fract(y), x = u.x / .05;
    float z = abs(fract(x + r * .5) - .5) * 2.;
    float o = mod(r, 3.) < .5 ? ink(abs(f - .3 - z * .4) - .09, w / s + .02) : mod(r, 3.) < 1.5 ? ink(z * .5 + abs(f - .5) - .34, w / .05 + .02) - ink(z * .5 + abs(f - .5) - .17, w / .05 + .02) : ink(abs(f - .5) - .06, w / s + .02) + ink(length(vec2(z * .45, f - .5)) - .16, w / .05 + .02);
    return mix(a, b, clamp(o, 0., 1.) * .85 * smoothstep(.04, .015, w) + .25 * smoothstep(.015, .04, w));
  }
  if (k < 7.5) {
    // something printed on the chest
    vec2 q = vec2(vL.z, vL.y - 1.20);
    float on = step(.02, vL.x) * step(abs(q.y), .09), g = fract(sd * 13.7);
    float o = g < .3 ? ink(length(q) - .062, w) - ink(length(q - vec2(.0, .012)) - .040, w) + ink(abs(q.y + .012) - .006, w) * step(abs(q.x), .06)
            : g < .6 ? step(abs(q.x), .085) * (pulse(q.y / .028, .15, .75, w / .028) * step(.3, h11(floor(q.y / .028) * 7. + floor(q.x / .015) + sd * 9.)) * step(abs(q.y), .042))
                     : ink(abs(q.x) * .8 + abs(q.y) - .06, w) - ink(abs(q.x) * .8 + abs(q.y) - .035, w);
    return mix(a, b, clamp(o, 0., 1.) * on);
  }
  if (k < 8.5) {
    // reflecting bands
    float t = pulse((vL.y - .98) / .15, 0., .28, w / .15) * step(vL.y, 1.27) + step(abs(abs(vL.z) - .095), .02) * step(1.0, vL.y);
    return mix(a, vec3(.62, .64, .62), min(t, 1.));
  }
  if (k < 9.5) return mix(a, b, smoothstep(-w, w, max(abs(vL.z) - .148, vL.y - 1.345)));
  if (k < 10.5) { vec2 q = u / .034; q.x += .5 * mod(floor(q.y), 2.); return mix(a, b, mix(ink(length(fract(q) - .5) - .22, w / .034 + .02), .16, smoothstep(.02, .05, w))); }
  // plain with a woven border at the hem, as the skirts of older ladies have
  float y = u.y - .13, o = step(y, .15) * pulse(y / .03, 0., .5, w / .03) + step(y, .15) * step(.03, y) * ink(abs(fract(u.x / .04) - .5) + abs(y - .09) / .06 - .5, .06);
  return mix(a, b, clamp(o, 0., 1.) * .8 + .12 * pulse(u.y / .012, 0., .3, w / .012));
}
void main() {
  if (vT.x < 1. || vT.y < 1.) { float q = ign(); if (q >= vT.y || q < 1. - vT.x) discard; }
  vec3 N = normalize(vN) * (gl_FrontFacing ? 1. : -1.), V = uCam - vP;
  float d = length(V), key = vK.x, sd = vK.y, ao = vU.w, share = vO.x;
  V /= d;
  float nv = dot(N, V);
  if (nv < .02) N = normalize(N + V * (.02 - nv));
  if (!gl_FrontFacing) ao *= .5, share *= .4;
  if (vO.z > .01 && uFine > .5) {
    vec2 q = vec2(vL.y - 1.248, sqrt(vL.z * vL.z + .0012) - .072) / vec2(.060, .058);
    N = bump(N, vO.z * smoothstep(-.01, .10, vL.x) * (exp(-dot(q, q)) * .036 + exp(-pow((vL.y - 1.262) / .06, 2.) - pow(vL.z / .11, 2.)) * .012));
  }
  float px = max(length(fwidth(vL)), 1e-5), fine = smoothstep(.012, .0025, px) * uFine;
  float cw = max(fwidth(vU.z), 1e-4), on = key < 1.5 ? 0. : smoothstep(-cw, cw, vU.z);
  vec3 skin = vS, c = vC;
  float ro = .85, f0 = .03, sheen = 0., soft = 0.;
  bool face = key < .5;
  if (key > 3.5 && key < 4.5) {
    // the hairline: strands, not an edge
    float e = vU.z + (textureLod(tNoise, vec2(vU.x * 14. + sd, vU.y * .55), 1.).a - .5) * .8;
    if (e < .15 + .5 * ign()) discard;
    on = 1.;
  }
  // ---- cloth, hair, leather ----
  if (on > 0. && fine >= 0.) {
    if (key < 3.5 || key > 5.5 && key < 6.5 || key > 9.5 && key < 11.5) {
      bool gear = key > 5.5;
      vec2 u = vU.xy;
      if (key < 3.5) c = weave(vK.z, u, vC, vD, px, sd);
      if (key > 5.5 && key < 6.5 && vK.z > 2.5 && vK.z < 3.5) c = weave(2. * step(.6, fract(sd * 9.1)), u, vC, vD, px, sd);  // some aprons are checked
      if (key > 10.5) { float s = atan(vL.z + .16 * vL.y, vL.x + .24 * vL.y) * 1.27324 + 8.; c = vK.z < .5 ? mix(c, vD, step(.5, fract(s * .5))) : vK.z < 1.5 ? mix(c, vD, smoothstep(.40, .42, u.y)) : c; c *= .85 + .3 * smoothstep(.0, .06, abs(fract(s) - .5)); ro = .5; }
      if (fine > .01) {
        // folds: broad ones that hang, sharp ones across a joint that bends
        vec2 q = vec2(vL.z + vL.x * .6, vL.y);
        if (key > 1.5 && key < 2.5 && vK.w > 6.5 && vK.w < 7.5) q.x = q.x * .9 - q.y * .55;  // a robe is drawn up to the left shoulder
        float much = textureLod(tNoise, q * .45 + sd * vec2(7.1, 3.3), 4.5).g, A = 36. * q.x + 2.2 * sin(q.y * 7. + sd * 40.) + 1.4 * sin(q.y * 13. - q.x * 9. + sd * 17.);
        float h = (.5 + .5 * sin(A)) * smoothstep(.30, .65, much), h2 = (.5 + .5 * sin(A * 1.7 + 3. * sin(q.y * 9. + 2. * much * 6.) + 2.)) * smoothstep(.62, .35, much);
        float s = pow(.5 + .5 * sin(vL.y * 105. + 2.4 * sin(q.x * 27. + sd * 30.) + sd * 9.), 2.) * min(vO.y, 1.);
        N = bump(N, (h * .0065 + h2 * .0035 + s * .0036) * fine * (gear ? .35 : 1.));
        ao *= 1. - fine * (gear ? .1 : .3) * (.6 * (1. - h) * smoothstep(.3, .6, much) + .6 * min(vO.y, 1.) * (1. - s));
        c *= .94 + .12 * ns(u * 23.).a;
        if (key < 2.5) {
          float k = vK.w, z = vL.z, y = vL.y;
          bool fr = vL.x > .02;
          if (fr && (k > 1.5 && k < 3.5) && y < 1.42) {
            // placket and buttons, a breast pocket
            c *= 1. - .28 * ink(abs(z - .013) - .0011, px) - .12 * ink(abs(z + .013) - .0011, px);
            float b = length(vec2(z, (fract(y / .085) - .5) * .085));
            c = mix(c, c * .55 + .10, ink(b - .0052, px));
            if (fract(sd * 3.7) < .6) c *= 1. - .20 * ink(abs(max(abs(z + .078) - .045, abs(y - 1.20) - .052)) - .0011, px) * step(-.125, z) * step(z, -.03);
          }
          if (fr && k > 7.5 && k < 8.5) c = mix(c, vD * .8, ink(abs(z) - .004, px)), c *= 1. - .25 * ink(abs(abs(z) - .011) - .001, px);  // a zip
          // ribbed neck and stitched hems
          if (vU.z > 0. && vU.z < .5 && y > 1.3 && abs(z) < .125 && (k < 1.5 || k > 8.5)) c *= mix(1., .80, ink(abs(vU.z - .46) - .03, .03));
        }
        if (key > 2.5 && key < 3.5 && vK.w > .5) {
          c *= 1. - .3 * ink(abs(vL.z) - .0012, px) * step(.0, vL.x) * step(vL.y, 1.02);  // the fly
          if (vL.y > 1.004 && vL.y < 1.04) c = mix(vec3(.018, .014, .012), vec3(.35, .32, .26), step(.05, vL.x) * ink(max(abs(vL.z) - .02, abs(vL.y - 1.022) - .013), px));
        }
      }
      if (key > 9.5 && key < 10.5 && vK.z > 1.5 && vK.z < 2.5) c *= .75 + .35 * pulse(vU.x * 60., 0., .6, px * 60.);  // plaited palm leaf
      soft = 1.;
      if (key > 5.5 && key < 6.5) ro = .62;
      if (uRain > .2 && key > 5.5 && key < 6.5 && vK.z > 4.5 && vK.z < 5.5) ro = .22, f0 = .045, soft = 0.;
    } else if (key < 4.5) {
      float s = ns(vec2(vU.x * 14. + sd, vU.y * .55)).a * .5 + ns(vec2(vU.x * 5. + sd, vU.y * .4)).r * .5;
      c *= .55 + .95 * mix(.5, s, smoothstep(1.718, 1.69, vU.y));
      if (vK.z > 11.5 && vK.z < 12.5) c = mix(c, skin * vec3(.8, .84, .9), .55);  // shaved
      N = bump(N, s * .0012 * fine * smoothstep(1.718, 1.69, vU.y));  // not where the strands meet on the crown
      sheen = 1.;
      ro = .55;
    } else if (key < 5.5) {
      float k = vK.z, y = vL.y, x = vL.x;
      if (k < .5) c = y < .028 ? vec3(.55, .54, .51) : mix(c, vD * .5 + .3, step(.02, x) * step(x, .105) * step(abs(vU.x), .017) * (.4 + .6 * pulse(x / .016, 0., .5, px / .016)));
      else if (k < 1.5) c = y < .012 ? vec3(.012) : c, ro = .32, f0 = .045;
      else if (k < 2.5 || k > 3.5) c = y < sd * .0 + .016 ? c : c * 1.1;
      else ro = .5;
    } else if (key < 7.5) ro = .35, f0 = .04;
    else if (key > 12.5) ro = .25, f0 = .04, c = mix(c, vD, .25 * step(vL.y, 1.09));
  }
  // ---- skin ----
  if (on < 1.) {
    float t = ns(vL.xy * 1.3 + sd * 3.).g;
    skin *= .93 + .14 * t;
    if (key > 4.5 && key < 5.5 && vL.y > .02) {
      // straps over a bare foot
      vec2 q = vec2(vU.x, vL.x);
      float s = vK.z < 2.5 ? min(line(q, vec2(.012, .125), vec2(.036, .03)), line(q, vec2(.012, .125), vec2(-.036, .03))) - .0055 : min(abs(q.y - .095) - .016, abs(q.y - .012) - .012);
      skin = mix(skin, vC, ink(s, px));
      skin *= 1. - .35 * ink(abs(fract(vU.x / .0165) - .5) * -.0165 + .0075, px) * step(.145, vL.x);  // toes
    }
    if (face) {
      vec2 q = vec2(abs(vL.z), vL.y);
      float fr = smoothstep(.03, .06, vL.x), man = step(vK.z, 1.5), grown = vK.z > 3.5 && vK.z < 4.5 ? 0. : 1.;
      vec3 warm = vec3(1.06, .90, .86);
      skin *= mix(vec3(1.), warm, .75 * exp(-dot((q - vec2(.045, 1.556)) * vec2(38., 45.), (q - vec2(.045, 1.556)) * vec2(38., 45.))) * fr + .5 * exp(-pow(length(q - vec2(0., 1.556)) / .014, 2.)) * step(.09, vL.x));
      if (man > .5) skin *= mix(vec3(1.), vec3(.84, .87, .92), .6 * grown * fr * smoothstep(1.548, 1.53, q.y));
      // lips
      float x = q.x / .0225, up = .0062 * (1. - x * x) * (1. - .28 * exp(-x * x * 40.)), dn = .0082 * (1. - x * x);
      float lip = fr * ink(max(q.y - 1.5188 - up, 1.5188 - dn - q.y), px + .0008);
      skin = mix(skin, skin * (man > .5 ? vec3(.86, .60, .58) : vec3(1.0, .46, .46)), lip * .85);
      skin *= 1. - .6 * fr * ink(abs(q.y - 1.5188 - .0012 * x * x) - .0007, px) * step(q.x, .0235);
      skin *= 1. - .75 * ink(length((q - vec2(.0068, 1.5492)) * vec2(1., 1.6)) - .0032, px + .0006) * step(.088, vL.x);
      // eyes
      vec2 g = q - vec2(.0318, 1.5895);
      g.y -= g.x * .10;
      float X = g.x / .0142, lid = 1. - X * X, hi = .0058 * lid, lo = -.0042 * lid;
      float open = fr * ink(max(g.y - hi, lo - g.y), px * .7 + .0003) * step(abs(X), 1.);
      float shut = step(.985, fract(uTime * .23 + sd * 17.));  // a blink
      open *= 1. - shut;
      vec3 eye = vec3(.52, .49, .46) * (.75 + .25 * smoothstep(.0142, .004, abs(g.x)));
      eye = mix(eye, vec3(.030, .015, .010), ink(length(g - vec2(0., .0006)) - .0058, px + .0003));
      eye = mix(eye, vec3(.9), ink(length(vec2(vL.z - sign(vL.z) * .0318, g.y) - vec2(.0016, .0024)) - .0010, px * .6 + .0002));
      eye *= mix(.45, 1., smoothstep(hi, hi - .003, g.y));
      skin = mix(skin, eye, open);
      float lash = fr * step(abs(X), 1.06) * ink(abs(g.y - (shut > .5 ? lo : hi)) - (man > .5 ? .0007 : .0012), px * .6);
      skin = mix(skin, vec3(.02, .014, .012), lash * .85);
      skin *= 1. - .30 * fr * step(abs(X), 1.05) * ink(abs(g.y - .0098 * (1. - X * X * .7)) - .0006, px + .0004);  // fold of the lid
      // brows
      float b = (q.x - .031) / .0185, by = 1.6085 + .0030 * (1. - b * b) - .0022 * b;
      float brow = fr * ink(abs(q.y - by) - (man > .5 ? .0030 : .0018) * (1. - .55 * b), px * .7 + .0008) * step(abs(b), 1.);
      skin = mix(skin, vec3(.022, .015, .012), brow * (.55 + .35 * ns(vL.zy * 40.).a));
      // a mask, or dark glasses
      if (mod(vK.w, 2.) > .5) {
        float e = max(q.y - 1.560 + .22 * max(q.x - .012, 0.) * step(.012, q.x), 1.478 - q.y), m = ink(max(e, .012 - vL.x), px);
        float cord = ink(line(vec2(vL.x, q.y), vec2(.014, 1.545), vec2(-.012, 1.590)) - .0012, px) + ink(line(vec2(vL.x, q.y), vec2(.014, 1.500), vec2(-.012, 1.560)) - .0012, px);
        vec3 col = fract(sd * 23.) < .45 ? vec3(.60, .61, .62) : fract(sd * 23.) < .8 ? vec3(.30, .47, .60) : vec3(.02);
        col *= 1. - .22 * pulse((q.y - 1.48) / .018, 0., .15, px / .018);
        skin = mix(skin, col, max(m, cord * step(.05, q.x) * .8));
        soft = max(soft, m);
      } else if (vK.w > 1.5) {
        float e = min(length((q - vec2(.0325, 1.587)) * vec2(1., 1.18)) - .0215, max(abs(q.y - 1.594) - .002, q.x - .02));
        e = min(e, max(abs(q.y - 1.594) - .002, max(q.x - .09, .012 - q.x) + step(vL.x, -.01)));
        float m = ink(e, px) * step(-.01, vL.x);
        skin = mix(skin, vec3(.012, .011, .012), m);
        ro = mix(ro, .12, m);
        f0 = mix(f0, .05, m);
      }
    }
    c = mix(skin, c, on);
    ro = mix(face && vK.w > 1.5 && ro < .8 ? ro : .52, ro, on);
    f0 = mix(max(f0, .028), f0, on);
    soft *= on;
  }
  float bare = 1. - on;
  gVis = share;
  gWet = 0.;  // rain does not varnish skin and cloth, it only darkens them
  if (key > 1.5 && vT.z < .01 && !(key > 10.5 && key < 11.5)) c *= 1. - .22 * uWet * uRain * on;
  float li = vT.z;
  bool dull = ro > .4;  // skin and cloth mirror nothing: their own soft gloss below
  vec3 col = lit(c, N, vP, dull ? 1. : ro, 0., dull ? 0. : f0, ao * mix(1., .35, li));
  float nl = dot(N, uSun);
  if (dull) {
    float e = pow(1. - max(dot(N, V), 0.), 4.), up1 = dot(reflect(-V, N), vec3(0., 1., 0.));
    col += mix(uGndCol * .7, uSkyCol, smoothstep(-.7, .7, up1)) * (f0 + (1. - ro) * .35 * e) * ao * (1. - .5 * li);
    if (nl > 0. && uSunCol.g > .02) {
      float h = max(dot(N, normalize(V + uSun)), 0.), a = ro * ro, q = h * h * (a * a - 1.) + 1.;
      col += uSunCol * nl * share * shadow(vP, N) * cloudSh(vP.xz) * a * a / (3.14159 * q * q) * .25 * f0 / max(ro, .3);
    }
  }
  // skin is never grey: light from the sky comes back out of it warmer than it went in
  col += bare * c * (uSkyCol + uGndCol) * vec3(.16, .055, .02) * ao;
  if (fine > .01 && uSunCol.g > .02) {
    float s = share * (bare > .3 || sheen > 0. ? shadow(vP, N) * cloudSh(vP.xz) : 1.);
    // blood under the skin carries light round the edge of the shade
    col += bare * c * uSunCol * vec3(1., .34, .18) * .16 * s * smoothstep(-.42, .12, nl) * smoothstep(.62, .05, nl) * fine;
    // hair shines in a band across its strands
    if (sheen > 0.) {
      vec3 T = cross(N, cross(vec3(0., 1., 0.) + V * .15, N)), H = normalize(V + uSun);
      float x = dot(T, H) / max(length(T), .35);  // on the crown they lie every way
      col += on * uSunCol * s * max(nl + .2, 0.) * (c * 1.6 + .012) * pow(max(1. - x * x, 0.), 40.) * 1.1;
    }
  }
  if (sheen > 0.) col += on * (c + .006) * uSkyCol * .55 * smoothstep(.2, .9, N.y) * ao;
  // nap of the cloth: a little light at the edges
  col += soft * c * (uSkyCol + uGndCol * .5) * .55 * pow(1. - max(dot(N, V), 0.), 3.) * ao;
  // shop fronts after dark, or the lamps of a hall
  float up = .5 + .5 * N.y;
  col += c * uNight * vec3(1., .78, .52) * .16 * ao * (1. - li);
  if (li > 0.) col += c * li * ao * ((uNight * .62 + .16) * vec3(1., .95, .84) * mix(.42, 1.15, up) + (1. - uNight) * dot(uSkyCol + uGndCol, vec3(.33)) * mix(.55, 1., up));
  if (key > 7.5 && key < 8.5) {
    vec2 q = vL.zy * 40.;
    col = vC * (.10 + .9 * uNight) * (.35 + .9 * h21(floor(q * vec2(1., .6)))) * step(0., dot(N, V)) + col * .15;
  }
  gl_FragColor = vec4(col, 1.);
}`;

// The shadow on the ground: head, trunk and legs drawn as soft capsules along the light, and a dark spot under each foot
export const SHADE_VS =
  MOVE +
  `
uniform vec3 uSunAt;
uniform float uNear, uFar;
varying vec2 vQ;
varying vec3 vP;
flat varying vec4 vA, vB, vC, vD, vE;
vec2 fall(vec3 p, vec2 s) { return p.xz * gH + s * p.y * gH; }
void main() {
  gl_Position = vec4(2., 2., 2., 1.);
  vec3 P = stroll();
  float d = length(P + vec3(0., 1., 0.) - uEye);
  // people of the middle distance are in a list of their own, marked by a colour below 0
  if (!here() || d > uFar || (iE.w < 0. ? d < uNear : d >= uNear)) return;
  pose();
  float q = cos(gYaw), r = sin(gYaw), l = length(uSunAt.xz) / max(uSunAt.y, .02), len = min(l, 2.6);
  vec2 dir = l > .01 ? -normalize(uSunAt.xz) : vec2(1., 0.), s = vec2(dir.x * q - dir.y * r, dir.x * r + dir.y * q) * len;  // as the body sees it
  bool sit = gSit;
  float hip = sit ? .47 / gH + .085 : .9 + pel.y, skirt = bits(iD.y, 16384., 16.);
  vec3 H = vec3(pel.x, hip, pel.z), N = vec3(pel.x + .47 * sin(gChest.x), hip + .50, pel.z + .5 * gChest.y), T = N + vec3(.03 + .1 * gHead.y, .19, 0.);
  vec3 kr = H + vec3(.43 * sin(gLegR.x), -.43 * cos(gLegR.x), .085), kl = H + vec3(.43 * sin(gLegL.x), -.43 * cos(gLegL.x), -.085);
  float ar = gLegR.x - gLegR.y, al = gLegL.x - gLegL.y;
  vec3 fr = kr + vec3(.39 * sin(ar) + .05, -.39 * cos(ar) - .06, -.02), fl = kl + vec3(.39 * sin(al) + .05, -.39 * cos(al) - .06, .02);
  fr.y = max(fr.y, 0.); fl.y = max(fl.y, 0.);
  vA = vec4(fall(fr, s), fall(fl, s));
  vB = vec4(fall(kr, s), fall(kl, s));
  vC = vec4(fall(H, s), fall(N, s));
  vD = vec4(fall(T, s), fall(vec3(pel.x + .02, 1.95, pel.z + .02), s));
  vE = vec4(gUmb ? .5 * gH : 0., skirt > .5 && skirt < 9.5 ? 1. : 0., fr.y, fl.y);
  float w = gUmb ? .62 : sit ? .75 : .58, L = (gUmb ? 2.0 : 1.85) * gH * len;
  vec2 e = L > .01 ? s / max(len, 1e-3) : vec2(1., 0.);
  vQ = e * mix(-w, L + w * .5, position.x * .5 + .5) + vec2(-e.y, e.x) * position.y * w;
  vP = vec3(vQ.x * q + vQ.y * r, .016 + .00006 * d * d, -vQ.x * r + vQ.y * q) + P;
  if (iC.z > .5 && iC.z < 1.5) vP.y += .01;
  gl_Position = projectionMatrix * viewMatrix * vec4(vP, 1.);
}`;
export const SHADE_FS = `
varying vec2 vQ;
varying vec3 vP;
flat varying vec4 vA, vB, vC, vD, vE;
uniform float uFar;
float cap(vec2 a, vec2 b, float r, float s) { vec2 q = vQ - a, d = b - a; float h = clamp(dot(q, d) / max(dot(d, d), 1e-5), 0., 1.); return length(q - d * h) - mix(r, s, h); }
void main() {
  float g = uSunCol.g * max(uSun.y, 0.), k = 0., far = length(uCam - vP);
  if (g > .002) {
    float legs = min(min(cap(vA.xy, vB.xy, .045, .06), cap(vB.xy, vC.xy, .06, .085)), min(cap(vA.zw, vB.zw, .045, .06), cap(vB.zw, vC.xy, .06, .085)));
    float top = min(cap(vC.xy, vC.zw, .135, .165), length(vQ - vD.xy) - .098);
    if (vE.y > .5) top = min(top, min(cap(vC.xy, vB.xy, .15, .13), cap(vC.xy, vB.zw, .15, .13)));
    if (vE.x > 0.) top = min(top, length(vQ - vD.zw) - vE.x);
    float soft = .012 + .0012 * far;
    k = max(smoothstep(soft, -soft, legs), smoothstep(soft + .03, -soft - .03, top));
    if (k > 0.) k *= g * shadow(vP, vec3(0., 1., 0.)) * cloudSh(vP.xz) / (g + uSkyCol.g);
  }
  // under the shoes, and what the body takes from the sky
  vec2 a = vQ - vA.xy + vec2(.02, 0.), b = vQ - vA.zw + vec2(.02, 0.);
  float c = max(.62 * exp(-dot(a * vec2(.55, 1.), a * vec2(.55, 1.)) * 260. - vE.z * 14.), .62 * exp(-dot(b * vec2(.55, 1.), b * vec2(.55, 1.)) * 260. - vE.w * 14.));
  c = 1. - (1. - c) * (1. - .34 * exp(-dot(vQ, vQ) * 9.));
  gl_FragColor = vec4(0., 0., 0., (1. - (1. - c) * (1. - k)) * smoothstep(uFar, uFar * .7, far));
}`;
