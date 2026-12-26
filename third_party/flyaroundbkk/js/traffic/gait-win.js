// The slim fragment stage of walking people for Windows (see WIN in shade/common.js): same clothes, colours, faces and light as FS in
// gait.js, with simpler prints, one fold instead of three, no seams, and every derivative and lookup taken once.
import { SHADE1 } from './shade-win.js';
export const SLIM_FS = `
varying vec3 vP, vN, vL;
varying vec4 vU;
varying vec3 vO;
flat varying vec3 vC, vD, vS;
flat varying vec4 vK;
flat varying vec3 vT;
uniform float uFine;
${SHADE1}
float ink(float d, float w) { return smoothstep(w, -w, d); }  // inside where d < 0
void main() {
  vec3 N = normalize(vN) * (gl_FrontFacing ? 1. : -1.), V = uCam - vP, G;
  float d = length(V), key = floor(vK.x + .5), sd = vK.y, k = vK.z, back = gl_FrontFacing ? 1. : 0., ao = vU.w * mix(.5, 1., back), share = vO.x * mix(.4, 1., back);
  float px = max(length(fwidth(vL)), 1e-5), cw = max(fwidth(vU.z), 1e-4), fine = smoothstep(.012, .0025, px) * uFine;
  vec4 n1 = ns(vL.xy * 1.3 + sd * 3.), n2 = ns(vec2(vU.x * 14. + sd, vU.y * .55));
  V /= d;
  N = normalize(N + V * max(.02 - dot(N, V), 0.));
  G = N;
  bool hair = key == 4., cloth = key < 3.5 || key == 6. || key == 10. || key == 11., gear = key > 5.5;
  float on = key < 1.5 ? 0. : hair ? 1. : smoothstep(-cw, cw, vU.z);
  // folds and strands, as height: the slope of it bends the normal
  vec2 q = vec2(vL.z + vL.x * .6, vL.y);
  float much = textureLod(tNoise, q * .45 + sd * vec2(7.1, 3.3), 4.5).g, A = 36. * q.x + 2.2 * sin(q.y * 7. + sd * 40.) + 1.4 * sin(q.y * 13. - q.x * 9. + sd * 17.);
  float h = (.5 + .5 * sin(A)) * smoothstep(.30, .65, much), s = (.5 + .5 * sin(vL.y * 105. + 2.4 * sin(q.x * 27. + sd * 30.) + sd * 9.)) * min(vO.y, 1.);
  float high = fine * on * (hair ? n2.a * .0012 : cloth ? (h * .008 + s * .0036) * (gear ? .35 : 1.) : 0.);
  vec3 tx = dFdx(vP), ty = dFdy(vP), ba = cross(ty, N), bb = cross(N, tx);
  float kk = dot(tx, ba);
  N = normalize(abs(kk) * N - sign(kk) * (dFdx(high) * ba + dFdy(high) * bb) + N * 1e-9);
  float dice = ign();
  if (dice >= vT.y || dice < 1. - vT.x || hair && vU.z + (n2.a - .5) * .8 < .15 + .5 * dice) discard;
  vec3 skin = vS, c = vC;
  float ro = .85, f0 = .03, soft = 0.;
  if (cloth) {
    // ---- cloth: stripes, checks, blossoms, dots, bands ----
    float p = key < 3.5 ? k : key == 6. && k == 3. ? 2. * step(.6, fract(sd * 9.1)) : 0., y = vL.y, z = vL.z;
    float cell = p < 1.5 ? mix(.035, .07, fract(sd * 7.7)) : p < 2.5 ? mix(.045, .09, fract(sd * 5.3)) : p < 3.5 ? .075 : p < 5.5 ? .018 : p < 6.5 ? .11 : p < 8.5 ? .15 : .034;
    float wide = p < 2.5 ? .44 : p < 5.5 ? .12 : p < 6.5 ? .3 : .28;
    vec2 g = p == 8. ? vec2(vU.x, y - .98) / cell : vU.xy / cell;
    float w = px / cell, sx = pulse(g.x, 0., wide, w), sy = pulse(g.y, 0., wide, w);
    g.x += .5 * mod(floor(g.y), 2.);
    float dot_ = ink(length(fract(g) - .5) - (p < 3.5 ? .27 : .22), w + .02);
    float t = p < .5 ? 0. : p < 1.5 ? sy : p < 2.5 ? (sx + sy) * .42 : p < 3.5 ? dot_ : p < 4.5 ? 0. : p < 5.5 ? sx : p < 6.5 ? sy * .85 : p < 7.5 ? ink(length(vec2(z, y - 1.2)) - .055, px) * step(.02, vL.x)
            : p < 8.5 ? max(sy * step(y, 1.27), step(abs(abs(z) - .095), .02) * step(1., y)) : p < 9.5 ? ink(-max(abs(z) - .148, y - 1.345), px) : p < 10.5 ? dot_ : step(vU.y, .28) * sy;
    c = mix(c, p == 8. ? vec3(.62, .64, .62) : vD, clamp(t, 0., 1.));
    c *= p == 4. ? .85 + .7 * smoothstep(.42, .68, n1.g) : 1.;
    if (key == 11.) {   // umbrella: eight panels
      float a8 = atan(vL.z + .16 * y, vL.x + .24 * y) * 1.27324 + 8.;
      c = k < .5 ? mix(c, vD, step(.5, fract(a8 * .5))) : k < 1.5 ? mix(c, vD, smoothstep(.40, .42, vU.y)) : c;
      ro = .5;
    }
    ao *= 1. - fine * (gear ? .1 : .3) * (.6 * (1. - h) * smoothstep(.3, .6, much) + .6 * (min(vO.y, 1.) - s));
    if (key == 2. && vK.w > 1.5 && vK.w < 3.5 && vL.x > .02 && y < 1.42) c *= 1. - .28 * fine * ink(abs(z - .013) - .0011, px);
    if (key == 3. && vK.w > .5 && y > 1.004 && y < 1.04) c = mix(c, vec3(.018, .014, .012), fine);   // belt
    soft = 1.;
    if (key == 6.) ro = .62;
  } else if (hair) {
    c *= mix(1., .55 + .95 * mix(.5, n2.a, smoothstep(1.718, 1.69, vU.y)), fine);
    c = mix(c, skin * vec3(.8, .84, .9), k == 12. ? .55 : 0.);
    ro = .55;
  } else if (key == 5.) {
    c = vL.y < .028 && k < .5 ? vec3(.55, .54, .51) : c;
    ro = k == 1. ? .32 : .6;
  } else {
    ro = .35;
    f0 = .04;
  }
  if (key < .5) {
    // ---- the face ----
    vec2 f = vec2(abs(vL.z), vL.y), e = f - vec2(.0318, 1.5895);
    float fr = smoothstep(.03, .06, vL.x), man = step(k, 1.5), X = e.x / .0142, lid = max(1. - X * X, 0.), x = f.x / .0225, b = (f.x - .031) / .0185;
    skin *= mix(vec3(1.), vec3(1.06, .90, .86), fr * .6 * exp(-dot(f - vec2(.045, 1.556), f - vec2(.045, 1.556)) * 1700.));
    skin = mix(skin, skin * vec3(.95, .50, .49), .85 * fr * ink(abs(f.y - 1.5178) - .0072 * (1. - x * x), px + .0008));
    e.y -= e.x * .10;
    float open = fr * step(fract(uTime * .23 + sd * 17.), .985);  // a blink now and then
    skin = mix(skin, mix(vec3(.45, .42, .39), vec3(.030, .015, .010), ink(length(e) - .0058, px + .0003)), open * ink(abs(e.y - .0008) - .005 * lid, px * .7 + .0003));
    skin = mix(skin, vec3(.02, .014, .012), .85 * fr * step(abs(X), 1.06) * ink(abs(e.y - .0058 * lid) - mix(.0012, .0007, man), px * .6));
    skin = mix(skin, vec3(.022, .015, .012), .75 * fr * step(abs(b), 1.) * ink(abs(f.y - 1.6115 + .003 * b * b + .0022 * b) - mix(.0018, .0030, man) * (1. - .55 * b), px * .7 + .0008));
    // a mask, or dark glasses
    float mask = mod(vK.w, 2.) > .5 ? ink(max(max(f.y - 1.560, 1.478 - f.y), .012 - vL.x), px) : 0., dark = vK.w > 1.5 && vK.w < 2.5 ? step(-.01, vL.x) * ink(min(length((e + vec2(-.0007, .0025)) * vec2(1., 1.18)) - .0215, max(abs(f.y - 1.594) - .002, f.x - .09)), px) : 0.;
    skin = mix(skin, fract(sd * 23.) < .45 ? vec3(.60) : fract(sd * 23.) < .8 ? vec3(.30, .47, .60) : vec3(.02), mask);
    skin = mix(skin, vec3(.012), dark);
    soft = mask;
  }
  skin *= .93 + .14 * n1.g;
  if (key == 5. && vL.y > .02) skin = mix(skin, vC, ink(min(abs(vL.x - .095) - .014, abs(vL.x - .012) - .010), px));   // straps over a bare foot
  c = mix(skin, c, on);
  ro = mix(.52, ro, on);
  f0 = mix(.028, f0, on);
  soft *= key < .5 ? 1. : on;
  // ---- light ----
  float bare = 1. - on, li = vT.z, nl = dot(N, uSun), nv = max(dot(N, V), 0.), Ao = ao * mix(1., .35, li), up = .5 + .5 * N.y, sheen = hair ? on : 0.;
  if (key > 1.5 && li < .01 && key != 11.) c *= 1. - .22 * uWet * uRain * on;
  float sh = uSunCol.r + uSunCol.b > 1e-4 ? share * shade1(vP, G) * cloudSh(vP.xz) : 0.;
  vec3 sun = uSunCol * sh, H = normalize(V + uSun), T = cross(N, cross(vec3(0., 1., 0.) + V * .15, N));
  vec3 col = c * (sun * max(nl, 0.) + mix(uGndCol, uSkyCol, up) * Ao + localLight(vP, N));
  col += c * uNight * vec3(1., .68, .40) * (.115 * exp(-max(vP.y, 0.) / 6.) + .018) * (.35 + 1.5 * smoothstep(.42, .72, textureLod(tNoise, vP.xz * .0061, 0.).g)) * (.6 + .4 * N.y + .3 * (1. - abs(N.y)));
  float gl = 1. - nv, g2 = gl * gl, hh = max(dot(N, H), 0.), a2 = ro * ro, qq = hh * hh * (a2 * a2 - 1.) + 1., xx = dot(T, H) / max(length(T), .35);
  col += mix(uGndCol * .7, uSkyCol, smoothstep(-.7, .7, reflect(-V, N).y)) * (f0 + (1. - ro) * .35 * g2 * g2) * ao * (1. - .5 * li);
  col += sun * max(nl, 0.) * a2 * a2 / (PI * qq * qq) * .25 * f0 / max(ro, .3);
  // light in the skin, a band of shine on hair, the nap of cloth
  col += bare * c * ((uSkyCol + uGndCol) * vec3(.16, .055, .02) * ao + sun * vec3(1., .34, .18) * .16 * smoothstep(-.42, .12, nl) * smoothstep(.62, .05, nl) * fine);
  col += sheen * (sun * fine * max(nl + .2, 0.) * (c * 1.6 + .012) * pow(max(1. - xx * xx, 0.), 40.) * 1.1 + (c + .006) * uSkyCol * .55 * smoothstep(.2, .9, N.y) * ao);
  col += soft * c * (uSkyCol + uGndCol * .5) * .55 * g2 * gl * ao;
  // shop fronts after dark, or the lamps of a hall; lightning
  col += c * uNight * vec3(1., .78, .52) * .16 * ao * (1. - li);
  col += c * li * ao * ((uNight * .62 + .16) * vec3(1., .95, .84) * mix(.42, 1.15, up) + (1. - uNight) * dot(uSkyCol + uGndCol, vec3(.33)) * mix(.55, 1., up));
  col += FLASH * uFlash * c * Ao * (.20 + .14 * N.y + .60 * max(dot(N, uStrike), 0.));
  if (key == 8.) col = vC * (.10 + .9 * uNight) * (.35 + .9 * h21(floor(vL.zy * vec2(40., 24.)))) + col * .15;
  gl_FragColor = vec4(col, 1.);
}`;

// ---- the vertex stage ----
// The same figures as in gait.js to the millimetre, written so that Microsoft's compiler gets through: both legs reckoned at once as
// pairs (x right, y left), each arm, leg and trunk turned in one place, gestures of the arms and packed numbers looked up in tables.
export const SLIM_STROLL = `
vec3 stroll() {
  float m = iC.z, z = iD.z;
  vec3 P = iA.xyz, d = iB.xyz - iA.xyz;
  bool led = m > 3.5, walk = m < .5, cross_ = m > .5 && m < 1.5;
  float L = max(length(d.xz), .01), v = led ? iB.y : iB.w, narrow = bits(iD.y, 16384., 16.);
  gH = .55 + .65 * bits(iF.w, 1., 256.) / 255.;
  gPose = led ? iC.w : 0.;
  gSit = m > 2.5 && m < 3.5 || gPose > 5.5;
  float S = (.60 + .58 * v / sqrt(gH)) * gH * (.95 + .1 * h1(iC.x * 7.));
  if (m < 1.5) S *= narrow == 1. || narrow == 5. ? .84 : narrow == 4. || narrow == 6. ? .93 : 1.;  // a narrow skirt makes for short steps
  gS = m < 1.5 || led ? S / gH : 1.3;
  // the round of a walker: there, a half turn, and the same back with all signs changed
  float lap = L + 3.14159 * TURN, s = mod(uClock * v + iA.w * (2. * L + TAU * TURN), 2. * L + TAU * TURN), way = s < lap ? 1. : -1., s1 = way > 0. ? s : s - lap, a = max(s1 - L, 0.) / TURN;
  vec2 e = d.xz / L * way, f = vec2(-e.y, e.x) * TURN, look = e * cos(a) - f / TURN * sin(a);
  float gone = min(s1 / L, 1.);
  // a crossing: over when the lights say so, and back the next time
  float T = max(iC.w, 1e-3), u = uClock + 4000. * T - iA.w, n = floor(u / T), over = clamp((u - n * T - h1(iC.x * 77.) * 3.) * v, 0., L);
  bool back = cross_ ? mod(n, 2.) > .5 : way < 0.;
  if (m < 1.5) {
    float k = walk ? gone : over / L;
    P += d * (back ? 1. - k : k);
    if (cross_) { look = d.xz; P.y -= clamp(min(iA.y, iB.y) - .04, 0., .14) * smoothstep(0., .8, min(k, 1. - k) * L - .7); }   // down off the kerb and up again
    else P.xz += f * cos(a) + e * TURN * sin(a) + vec2(-look.y, look.x) * iC.w;
  }
  gYaw = m < 1.5 ? atan(-look.y, look.x) + (cross_ ? (back ? 3.14159 : 0.) + (h1(iC.x * 31.) - .5) * 2.4 * smoothstep(L - .5, L, over) : 0.) : iB.w;
  gGo = walk ? 1. : cross_ ? smoothstep(0., .45, over) * smoothstep(0., .45, L - over) : led ? min(iB.x, 1.) : 0.;
  gPh = walk ? s / S : cross_ ? over / S : led ? iA.w : 0.;
  gUmb = (uRain > .12 && bits(z, 262144., 2.) > .5 || uSunny > .5 && bits(z, 1048576., 2.) > .5) && m < 2.5;
  gAct = gUmb ? 5. : bits(z, 64., 16.);
  return P;
}
`;
export const SLIM_BODY = `
float slow(float t) { return sin(t) * .6 + sin(t * 2.3 + 1.7) * .4; }
vec4 slow(vec4 t) { return sin(t) * .6 + sin(t * 2.3 + 1.7) * .4; }
vec4 h4(vec4 p) { p = fract(p * .1031); p *= p + 33.33; p *= p + p; return fract(p); }
void pose() {
  float sd = iC.x, m = iC.z, t = uClock, fem = bits(iF.w, 65536., 16.) / 15., old = max(0., bits(iF.w, 1048576., 16.) - 8.) / 7.;
  float g = gGo, k = min(gS / 1.25, 1.15) * g, w = gPh * TAU, still = 1. - g, hip = .9, cw = cos(w), c1 = cos(w - 1.3);
  vec4 s1 = slow(t * vec4(.22, .31, .37, .29) + sd * vec4(90., 50., 33., 21.)), s2 = slow(t * vec4(.4, .3, .27, .5) + sd * vec4(12., 9., 7., 1.)), s3 = slow(t * vec4(.4, .6, .45, 0.) + sd * vec4(60., 5., 70., 0.));
  vec4 r1 = h4(sd * vec4(19., 23., 29., 3.)), r2 = h4(sd * vec4(5., 7., 71., 1.));
  float q = smoothstep(-.35, .35, s1.x) * 2. - 1.;  // the leg that carries the weight
  // hips: up and down twice a step, over the standing leg, dropping on the other side
  pel = vec3(0., (-.022 - .02 * cos(2. * w)) * g - .002 * still, .018 * cos(w - 1.9) * g * (1. + .5 * fem) + .030 * q * still);
  gTilt = vec3(0., .055 * c1 * k * (.7 + .7 * fem) + .055 * q * still, .10 * cw * k);
  gChest = vec3(.045 * k + .24 * old + .02, -.02 * c1 * k - .035 * q * still, -.11 * cw * k + .05 * s1.y * still);
  gHead = vec2(.04 * sin(w) * k + still * .55 * s1.z + g * .22 * s1.w, -.12 * old + .04 + .05 * s2.x);
  // where the ankles are, and the pitch of the feet. On the ground they do not slip; then they swing forward from toe-off to heel strike
  bool run = gPose > .5 && gPose < 1.5;
  float kk = min(gS / 1.25, 1.12);
  vec2 f = fract(vec2(gPh, gPh + .5)), pm = vec2(1., -1.), gr = min(f, .3);
  vec2 a = run ? -1.05 * pow(clamp((gr - .15) / .15, 0., 1.), vec2(1.5)) : .36 * kk * max(1. - f / .07, 0.) - .98 * kk * pow(clamp((f - .33) / .27, 0., 1.), vec2(1.5));
  vec4 ang = vec4(a, -.98 * kk, .36 * kk), at = run ? vec4((.13 - gr) * gS, 0., 0.) : vec4((.255 - f) * gS, -.345 * gS, .255 * gS);
  vec4 heel = mix(-mix(vec4(.115), vec4(.165), smoothstep(.15, .8, -ang)), vec4(.055), vec4(greaterThan(ang, vec4(0.)))), ca = cos(ang), sa = sin(ang);
  vec4 X = at - heel + heel * ca - .08 * sa, Y = heel * sa + .08 * ca;
  vec2 u = clamp(run ? (f - .3) / .7 : (f - .6) / .4, 0., 1.), e = u * u * (3. - 2. * u), fx, fy, fa, air = step(run ? .3 : .6, f);
  fx = mix(X.xy, run ? mix(X.xy, vec2(.13 * gS), e) : mix(X.zz, X.ww, e), air);
  fy = mix(Y.xy, run ? mix(Y.xy, vec2(.08), u) + .34 * sin(3.14159 * pow(u, vec2(.72))) : mix(Y.zz, Y.ww, u) + .012 * sin(u * 3.14159), air);
  fa = mix(a, run ? mix(vec2(-1.35), vec2(.12), smoothstep(.15, .95, u)) : ang.z * (1. - smoothstep(0., .5, u)) + ang.w * smoothstep(.45, 1., u), air);
  float wide = .018 + .03 * r1.x;
  if (!run) {
    fx = mix((r1.y - .5) * .16 * pm, fx, g);
    fy = mix(vec2(.08), fy, g);
    fa *= g;
  }
  if (gSit) {
    hip = .47 / gH + .085;
    pel = vec3(-.04, hip - .9, 0.);
    gTilt = vec3(0.);
    gChest = vec3((gAct > 9.5 && gAct < 10.5 ? .20 : .06) + .05 * s2.y + .2 * old, 0., .08 * s2.z);
    fx = vec2(.36 + .10 * r1.w, .36 + .16 * (r2.x - .5));
    fy = vec2(max(.08, hip - .45));
    fa = vec2(0.);
    wide = .035 + .05 * r1.x;
  }
  if (gPose > .5) {
    float b = t * 6.8 + r2.y * .35, act = mod(floor(b / 25.13), 3.), x = sin(b), hop = abs(cos(b)), one = r2.z;
    if (run) {
      pel.xy = vec2(.02, -.062 + .032 * cos(2. * w - 5.03));
      gChest = vec3(.13 + .2 * old, 0., -.17 * cw);
      gHead = vec2(gHead.x * .4, -.02);
    } else if (gPose < 2.5) {
      pel = vec3(-.17 / gH, .955 / gH - .9, -.012 * sin(w));
      fx = (-.05 + .16 * cw * pm) / gH;
      fy = (.38 - .16 * sin(w) * pm) / gH;
      fa = vec2(-.12);
      gTilt = vec3(0.);
      gChest = vec3(.42, 0., 0.);
      gHead = vec2(gHead.x * .4, -.12);
      wide = 0.;
    } else if (gPose < 3.5) {
      bool up = one < .5;
      pel = vec3(-.12, -.8, 0.);
      gTilt = vec3(0.);
      fx = up ? vec2(.36, .43) : vec2(.74, one < .8 ? .72 : .42);
      fy = up ? vec2(.08) : vec2(.09, one < .8 ? .09 : .08);
      fa = up ? vec2(0.) : vec2(1.1, one < .8 ? 1.15 : 0.);
      gChest = vec3((up ? .30 : -.20) + .04 * s2.y, 0., .10 * s2.z);
      wide = up ? .05 : .09;
    } else if (gPose < 4.5) {
      vec2 lift = max(vec2(0.), x * pm) * (act < .5 ? 1. : .3);
      fx = .10 * lift;
      fy = .08 + .26 * lift;
      fa = -.3 * lift;
      pel = vec3(0., -.045 + .03 * hop, (act > .5 && act < 1.5 ? .16 : .05) * sin(b * .5));
      wide = act > 1.5 ? .04 + .20 * hop : .05;
      gTilt = vec3(0.);
      gChest = vec3(.03, 0., .08 * x);
      gHead = vec2(0.);
    } else if (gPose < 5.5) {
      float c = t * .55 + r2.y * .25, v = sin(c * .5);
      pel = vec3(.06 * v, -.10 - .03 * sin(c), .05 * v);
      fx = .12 * pm;
      fy = vec2(.08);
      fa = vec2(0.);
      wide = .13;
      gTilt = vec3(0.);
      gChest = vec3(.03, 0., .22 * v);
      gHead = vec2(.2 * v, .05);
    } else if (gPose < 6.5) {
      float c = -(t * 4. * step(.3, r1.w) + sd * 9.);
      fx = .50 + .08 * cos(c) * pm;
      fy = .24 + .07 * sin(c) * pm;
      fa = vec2(-.15);
    }
  }
  if (m < .5 && iC.w != 0.) gHead.x += -sign(iC.w) * (.15 + .45 * smoothstep(-.1, .5, s3.z));  // a glance at the one beside
  if (gAct > .5 && gAct < 1.5) gHead = vec2(gHead.x * .25, .46 + .05 * s2.w);    // looks at the phone
  else if (gAct > 8.5 && gAct < 9.5) gHead = vec2(gHead.x * .5, .04 + .07 * sin(t * 2.1 + sd * 40.) * step(0., s3.x));  // nods in talk
  else if (gAct > 9.5 && gAct < 10.5) gHead.y = .30 + .1 * s3.y;
  else if (gAct > 11.5 && gAct < 12.5) gHead = vec2(0., .22);
  // thigh, knee and foot angles that bring the ankles there; the bones are .43 and .39 long. Walking the feet fall close to one line
  vec2 dx = fx - pel.x - .088 * gTilt.z * pm, dy = fy - hip - (gSit ? 0. : pel.y) - .088 * gTilt.y * pm;
  vec2 L = clamp(sqrt(dx * dx + dy * dy), .3, .8195), kn = 3.14159 - acos(clamp((.337 - L * L) / .3354, -1., 1.));
  vec2 th = atan(dx, -dy) + acos(clamp((.0328 + L * L) / (.86 * L), -1., 1.)), so = atan(mix(wide, -.012, gPose > 1.5 ? 0. : g) - pel.z * pm, vec2(.8));
  gLegR = vec4(th.x, kn.x, fa.x - th.x + kn.x, so.x);
  gLegL = vec4(th.y, kn.y, fa.y - th.y + kn.y, so.y);
}
void turnXY(inout vec3 p, inout vec3 n, vec2 c, float a) { float C = cos(a), S = sin(a); vec2 d = p.xy - c; p.xy = c + vec2(d.x * C - d.y * S, d.x * S + d.y * C); n.xy = vec2(n.x * C - n.y * S, n.x * S + n.y * C); }
void turnYZ(inout vec3 p, inout vec3 n, vec2 c, float a) { float C = cos(a), S = sin(a); vec2 d = p.yz - c; p.yz = c + vec2(d.x * C - d.y * S, d.x * S + d.y * C); n.yz = vec2(n.y * C - n.z * S, n.y * S + n.z * C); }
void turnXZ(inout vec3 p, inout vec3 n, vec2 c, float a) { float C = cos(a), S = sin(a); vec2 d = p.xz - c; p.xz = c + vec2(d.x * C + d.y * S, d.y * C - d.x * S); n.xz = vec2(n.x * C + n.z * S, n.z * C - n.x * S); }
const vec3 SH = vec3(-.012, 1.372, .163);
const float CA = .970296, SA = .241922;
// what the arms do, by gAct: angles forward, out, turned in, elbow; forearm turned palm up, wrist (see reach() in gait.js)
const vec4 AQ[16] = vec4[16](vec4(0.), vec4(.31, .07, .43, 1.65), vec4(1.5, .13, .30, 2.51), vec4(.05, .49, .34, 2.47), vec4(-.01, .22, .14, .08), vec4(-.16, .14, .12, 2.1), vec4(.03, .19, .76, 1.08), vec4(.37, .16, 1.22, 1.73),
  vec4(-.61, .80, .77, 1.92), vec4(-.02, .16, .10, 1.70), vec4(1.09, .21, .69, 2.36), vec4(.11, .30, .50, 2.0), vec4(-.15, .32, .47, 1.78), vec4(.04, .24, .1, .20), vec4(-.45, 1.05, .0, 1.), vec4(-.47, .51, .69, 1.43));
// z: which arm: 1 the better hand, 2 both, 3 left, 4 right, 5 a hand in the pocket
const vec3 AR[16] = vec3[16](vec3(0.), vec3(1.43, .45, 1.), vec3(-.13, -.34, 1.), vec3(.78, .70, 1.), vec3(.13, .16, 1.), vec3(.07, -.12, 1.), vec3(-.12, .53, 2.), vec3(.45, .29, 2.),
  vec3(.42, -.70, 1.), vec3(1.1, .1, 2.), vec3(.64, -.32, 2.), vec3(.31, -.40, 1.), vec3(.97, .02, 2.), vec3(0., 0., 3.), vec3(0., 0., 4.), vec3(.73, -.39, 5.));
void reach(float side, out vec4 q, out vec2 r) {
  float sd = iC.x, t = uClock, still = 1. - gGo, k = min(gS / 1.25, 1.2) * gGo, own = h1(sd * 43. + side), a = cos((gPh + (side > 0. ? .5 : 0.)) * TAU);
  float s = bits(iD.z, 524288., 2.) > .5 ? -side : side;  // left-handed
  q = vec4((.29 + .10 * own) * a * k, .11 + .05 * own, .24, .16 + .14 * own + .17 * max(0., a) * k + .20 * k);
  r = vec2(0.);
  vec4 sl = slow(vec4(t * .5 + own * 40., t * .55 + sd * 77. + side * 2., t * .9 + sd * 31., 0.)), hh = h4(sd * vec4(7., 71., 61., 1.));
  q.x += still * (-.05 + .10 * (own - .5) + .03 * sl.x);
  q.w += old_() * .3;
  int i = int(gAct + .5);
  if (gPose > .5 && gPose < 5.5) {
    float b = t * 6.8 + hh.x * .35, act = mod(floor(b / 25.13), 3.), x = sin(b), hop = abs(cos(b)), c = t * .55 + hh.x * .25, y = sin(c);
    if (gPose < 1.5) q = vec4(-.12 + .62 * a, .15, .36, 1.55 + .22 * a);
    else if (gPose < 2.5) { q = vec4(1.18, .13, .10, .42); r = vec2(-.5, -.3); }
    else if (gPose < 3.5) { if (i == 0) q = hh.y < .5 ? vec4(.95, .16, .50, .75 + .2 * own) : vec4(-.52, .30, -.1, .06); }
    else if (gPose < 4.5) q = act < .5 ? vec4(.45 + .7 * x * side, .16, .3, 1.5) : act < 1.5 ? vec4(0., 1.2 + 1.2 * x, 0., .2) : vec4(0., .2 + 2.2 * hop, 0., .2);
    else { q = vec4(.80 + .60 * y * (h1(floor(c / TAU) * 3.) < .5 ? 1. : side), .32, .30, .55 + .25 * y); r = vec2(.3, -.2); }
    if (gPose < 2.5 || gPose > 3.5) i = 0;
  }
  i = clamp(i, 0, 15);
  vec4 Q = AQ[i];
  vec3 R = AR[i];
  float e = i == 0 ? 0. : R.z < 1.5 ? step(0., s) : R.z < 2.5 ? 1. : R.z < 3.5 ? step(side, 0.) : R.z < 4.5 ? step(0., side) : max(step(own, .7), step(0., s));
  Q.x += (i == 4 ? .10 : i == 5 || i == 11 ? .03 : 0.) * a * k + (i == 7 ? .06 * s : 0.);
  if (i == 1 && s < 0. && hh.z < .4) { Q = vec4(.31, .32, .58, 1.73); R = vec3(1.38, .2, 0.); e = 1.; }   // the phone in both hands
  if (i == 9) {   // talks with the hands
    e = smoothstep(-.2, .5, sl.y) * (s > 0. ? 1. : .5);
    Q += vec4(.10, .08, .12, .22) * sin(vec4(t * 2.3 + sd * 9., t * 1.7, t * 1.9 + sd, t * 2.9 + sd * 5.));
  }
  if (i == 10) {   // to the mouth and back
    e = s > 0. ? smoothstep(.1, .7, sl.z) : 0.;
    q = s > 0. ? vec4(.08, .16, .23, 1.53) : vec4(.27, .50, .76, 1.53);
    r = s > 0. ? vec2(-.13, .03) : vec2(-.99, -.12);
  }
  q = mix(q, Q, e);
  r = mix(r, R.xy, e);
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
`.replace('old_()', '(max(0., bits(iF.w, 1048576., 16.) - 8.) / 7.)');
export const SLIM_VS_MAIN = `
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
// where the shape worn in each slot is packed: which number, from where, how many
const vec3 PACK[17] = vec3[17](vec3(0., 1., 16.), vec3(0., 16., 16.), vec3(0., 256., 16.), vec3(0., 1., 1.), vec3(1., 1., 8.), vec3(1., 8., 8.), vec3(1., 64., 4.), vec3(1., 256., 4.), vec3(1., 1024., 16.), vec3(1., 1024., 16.),
  vec3(1., 16384., 16.), vec3(1., 262144., 8.), vec3(1., 262144., 8.), vec3(2., 1., 8.), vec3(2., 8., 8.), vec3(0., 32768., 8.), vec3(0., 4096., 8.));
const float HEM[9] = float[9](.8, .5, .5, .47, .13, .12, .24, .63, .3);  // where each kind of skirt ends
void main() {
  gl_Position = vec4(2., 2., 2., 1.);
  vec3 P = stroll();
  float d = length(P + vec3(0., 1., 0.) - uEye), slot = aV.z, seen = uThin * uThin / (d * d);
  int si = clamp(int(slot + .5), 0, 16);
  vT = vec3(uNear > 0. ? smoothstep(uNear * .86, uNear, d) : 1., 1. - smoothstep(uFar * .86, uFar, d), iC.y);
  if (uThin > 0.) vT.y *= smoothstep(seen, seen * .8, h1(iC.x * 517.));
  vec3 k3 = PACK[si];
  float side = aV.w, kind = bits(k3.x < .5 ? iD.x : k3.x < 1.5 ? iD.y : iD.z, k3.y, k3.z), umb = gUmb ? 1. : 0.;
  bool rainy = uRain > .2;
  if (si == 6 && gAct > 4.5 && gAct < 5.5) kind = 1.;
  if (si == 13 && rainy && iC.y < .01 && bits(iD.z, 8388608., 2.) > .5 && !gUmb) kind = 5.;
  if (si == 14 && gUmb) kind = 2.;
  if (vT.x > 0. && vT.y > 0. && here() && kind <= (si == 10 ? 14.5 : slot > 11.5 ? 6.5 : 99.)) {
  int at = int(aV.x + kind * aV.y + .5);
  ivec2 e = ivec2((at % 1024) * 2, at / 1024);
  vec4 A = texelFetch(tFolk, e, 0), B = texelFetch(tFolk, e + ivec2(1, 0), 0);
  // unpack
  vec3 p = A.xyz, n;
  float limb = mod(A.w, 8.), key = bits(A.w, 8., 16.), ao = floor(A.w / 128. + .001) / 127., top_ = bits(iD.x, 256., 16.), cap = bits(iD.x, 32768., 8.), skirt = bits(iD.y, 16384., 16.);
  n.xz = vec2(mod(B.x, 4096.), floor(B.x / 4096.)) / 2047.5 - 1.;
  n.y = 1. - abs(n.x) - abs(n.z);
  if (n.y < 0.) n.xz = (1. - abs(n.zx)) * vec2(n.x < 0. ? -1. : 1., n.z < 0. ? -1. : 1.);
  n = normalize(n);
  vec2 uv = vec2(mod(B.y, 4096.), floor(B.y / 4096.)) / 1023.75 - 2.;
  vec3 w = vec3(mod(B.z, 256.), bits(B.z, 256., 256.), floor(B.z / 65536.)) / 255., n0 = n;
  whose();
  pose();
  bool hat = cap < 6.5;
  // hair is pressed flat under a hat, ears under a scarf
  if (si == 1 && hat && p.y > 1.60) { p.xz = mix(p.xz, vec2(-.008, 0.) + (p.xz + vec2(.008, 0.)) * .90, smoothstep(1.60, 1.66, p.y)); p.y = min(p.y, 1.695); }
  if (si == 0 && bits(iD.x, 16., 16.) > 12.5) p.z = clamp(p.z, -.074, .074);
  vL = p;
  float broad, crease = 0., ws = smoothstep(.97, 1.30, p.y);
  if (si == 14 && bits(iD.z, 524288., 2.) > .5) side = -1.;
  vec3 hang = p;
  // straps lie on top of a loose shirt too
  if (si == 13 && limb < .5 && (top_ == 1. || top_ == 2. || top_ == 7. || top_ == 8.)) p.xz += normalize(p.xz + 1e-4) * .013;
  if (limb > 2.5) { p = SH + vec3(.004, -.645 * CA + .02 * SA, .645 * SA + .02 * CA); w = vec3(w.x, 1., 1.); }
  shape(p, n, min(limb, 2.), w, slot > 1.5, broad);
  if (uLevel > 2.5) {
    if (limb > 1.5 && limb < 2.5) p = mix(p, SH + vec3(0., -.05, -.025), .55 * smoothstep(.14, .02, length(p - SH)));
    if (uLevel > 3.5 && limb > .5 && limb < 1.5 && p.y < .12) p = vec3(p.x * 1.5 + .035, max(p.y - .06, 0.), p.z);
  }
  bool arm = limb > 1.5, leg = limb > .5 && !arm, head = limb < .5 && p.y > 1.15;
  if (arm) crease = w.y * (1. - w.y) * 4.;
  if (arm || head && w.z > .001 && si == 2) {   // the shoulder of a shirt goes with the arm
    float s = arm ? side : p.z < 0. ? -1. : 1.;
    vec3 f = vec3(1., 1., arm ? 1. : s), b = vec3(1., 1., s);
    p *= f;
    n *= f;
    arms(p, n, limb > 2.5 ? vec3(1.) : arm ? w : vec3(0., 0., w.z), s, broad);
    p *= b;
    n *= b;
  }
  if (head) {
    turnXY(p, n, vec2(-.012, 1.475), -(gHead.y - gChest.x * .6) * w.x);
    turnXZ(p, n, vec2(-.012, 0.), (gHead.x - gChest.z) * w.x);
  }
  if (!arm && !head) {
    // legs, and the skirt that hangs from the one in front: bent at the knee, then at the hip
    vec4 a = side > 0. ? gLegR : gLegL;
    float knee = 0., hip = 0., sway = 0.;
    if (leg) {
      crease = w.y * (1. - w.y) * 4. * min(a.y, 1.5) + w.z * (1. - w.z) * 3.;
      if (skirt > .5 && skirt < 8.5) { float h = HEM[int(skirt + .5)]; p.xz = mix(p.xz, vec2(-.004, .078) + (p.xz - vec2(-.004, .088)) * .58, smoothstep(h - .02, h + .12, p.y)); }
      turnXZ(p, n, vec2(0., .068), -(.05 + .07 * (1. - gGo)) * w.x);  // toes out
      turnXY(p, n, vec2(0., .08), a.z * w.x);
      knee = -a.y * w.y;
      hip = a.x * w.z;
    } else {
      if (si == 2 && (kind == 3. || kind == 6. || kind == 9.)) p.xz *= 1. - .10 * smoothstep(1.046, 1.024, p.y);  // tucked in
      if (uLevel > .5 && w.x < .001) p.xz *= 1. + .035 * min(uLevel, 3.) * smoothstep(1.10, .98, p.y) * (si == 2 && (kind < 2.5 || kind > 4.5 && kind < 5.5 || kind > 7.5 && kind < 8.5) ? 1. : si == 10 && kind > .5 ? .8 : 0.);
      if (w.z > .001) {
        float s = smoothstep(-.09, .09, p.z), mid = 1. - abs(2. * s - 1.), f = smoothstep(-.03, .03, p.x), wide = smoothstep(.13, .2, length(p.xz)), loose = 1. - .25 * wide * gGo;
        vec2 lo = min(gLegL.xy, gLegR.xy), hi = max(gLegL.xy, gLegR.xy), own = mix(gLegL.xy, gLegR.xy, s);
        if (gSit) p.xz = mix(p.xz, clamp(p.xz, vec2(-.075, -.16), vec2(.088, .16)), smoothstep(.93, .74, p.y));  // the lap: cloth lies on the thighs
        knee = -mix(mix(hi.y, lo.y, f), own.y, .4) * w.y * loose;
        hip = mix(own.x, mix(lo.x, hi.x, f), .35 + .5 * mid) * w.z * loose;
        sway = .02 * wide * sin(gPh * 2. * TAU - 1.2) * gGo * w.y;
      }
    }
    turnXY(p, n, vec2(0., .47), knee);
    turnXY(p, n, vec2(0., .90), hip);
    p.x += sway;
    if (leg) {
      turnYZ(p, n, vec2(.90, .088), a.w * w.z);
      p += vec3(pel.x + p.z * side * gTilt.z, pel.y + p.z * side * gTilt.y, pel.z * side);
      p.z *= side;
      n.z *= side;
    }
  }
  if (!leg) {   // hips to chest
    float c = arm ? mix(ws, 1., w.z) : ws;
    turnXY(p, n, vec2(0., .96), -gChest.x * c);
    turnYZ(p, n, vec2(.96, 0.), -mix(gTilt.y, gChest.y, c));
    turnXZ(p, n, vec2(0.), mix(gTilt.z, gChest.z, c));
    p += pel;
  }
  if (limb > 2.5) {   // what hangs from a hand
    n = vec3(n0.xy, n0.z * side);
    hang.z *= side;
    hang *= 1. + .06 * umb;
    turnXY(hang, n, vec2(0.), .16 * sin(gPh * TAU + 2.) * gGo * (gUmb ? .15 : 1.));
    p += hang;
  }
  p *= gH;
  // ---- light that the body takes from itself: the shade of head, chest and hips as soft balls ----
  float q = cos(gYaw), r = sin(gYaw), sun = 1.;
  if (uLevel < 2.5) {
    vec3 S = vec3(uSunAt.x * q - uSunAt.z * r, uSunAt.y, uSunAt.x * r + uSunAt.z * q), u = p / gH;
    float cx = .55 * sin(gChest.x), hx = cx + .03 + .10 * gHead.y;
    vec3 ox = pel.x - u.x + vec3(hx, cx * .45, 0.), oy = pel.y - u.y + vec3(1.60, 1.26, 1.02), oz = vec3(pel.z - u.z), Rb = vec3(.10, .145, .135), b = ox * S.x + oy * S.y + oz * S.z;
    vec3 ball = 1. - smoothstep(Rb * 1.3, Rb * .55, sqrt(max(ox * ox + oy * oy + oz * oz - b * b, 0.))) * smoothstep(vec3(0.), Rb * .5, b);
    sun = w.x < .6 || limb > .5 ? ball.x : 1.;
    if (limb > .5 || u.y < 1.12) sun *= mix(1., ball.y, arm ? w.z * smoothstep(.55, .95, w.y + .7) : 1.);
    if (limb > .5) sun *= mix(1., ball.z, arm ? 1. : 1. - w.z);
    if (S.y > .05 && si != 15 && si != 14 && (hat || gUmb)) {
      vec3 c = pel + (gUmb ? vec3(.02, 1.95, .02) : vec3(hx, 1.655, 0.));
      vec2 h = u.xz + S.xz * ((c.y - u.y) / S.y);
      float R = gUmb ? .5 : cap < .5 ? .10 : .175;
      if (!gUmb && cap < .5) h.x -= .07;
      if (u.y < c.y) sun *= smoothstep(R * .85, R * 1.12, length(h - c.xz));
    }
  }
  vO = vec3(sun, crease, gBust);
  p = vec3(p.x * q + p.z * r, p.y, -p.x * r + p.z * q) + P;
  vN = vec3(n.x * q + n.z * r, n.y, -n.x * r + n.z * q);
  vP = p;
  // ---- colours ----
  vS = hue(iF.x);
  vD = hue(iD.w);
  vC = hue(key < 1.5 ? iF.x : key < 2.5 ? iE.x : key < 3.5 ? iE.y : key < 4.5 ? iF.y : key < 5.5 ? iF.z : key < 6.5 ? iE.z : key < 9.5 ? iD.w : iE.w);
  float pat = key < 3.5 ? bits(key < 1.5 ? iD.x : iD.z, key < 1.5 ? 1. : key < 2.5 ? 1024. : 16384., 16.) : key < 5.5 || key > 9.5 && key < 10.5 ? kind : key < 6.5 ? (si == 14 ? 20. : kind) : key > 10.5 && key < 11.5 ? floor(h1(iC.x * 211.) * 4.) : 0.;
  float flags = key < 1.5 ? bits(iD.z, 2097152., 4.) : key < 2.5 ? top_ : key < 3.5 && si == 10 && kind < .5 ? 1. : 0.;
  if (key > 5.5 && key < 6.5 && rainy && kind > 4.5 && si == 13) vC = mix(vec3(.75, .62, .05), vec3(.55, .62, .70), step(.5, h1(iC.x * 5.)));
  if (key > 6.5 && key < 7.5) vC = vec3(.016, .016, .018);
  if (key > 7.5 && key < 8.5) vC = vec3(.45, .62, .95);
  if (key > 11.5) vC = key < 12.5 ? vec3(.62, .62, .60) : vec3(.50, .48, .44);
  vK = vec4(key, iC.x, pat, flags);
  vU = vec4(uv, si == 1 && hat ? min(B.w, (1.668 - vL.y) * 60.) : B.w, ao);  // no hair where the hat sits
  gl_Position = projectionMatrix * viewMatrix * vec4(p, 1.);
  }
}`;
