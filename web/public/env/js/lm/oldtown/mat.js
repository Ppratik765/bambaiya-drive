// Surfaces of the old town: limewash, gold leaf and gold mosaic, glazed roof tiles with coloured borders, carved gables, stone, rock, lacquer,
// doorways with a room behind them. One shader for everything; T in mk.js names the surfaces. All patterns are filtered and fade with distance.
import * as THREE from 'three';
import { mat } from '../../engine.js';
import { COMMON } from '../../glsl.js';
const v = (x) => ({ value: x });
export const tArt = v(null);
const VS = `
attribute vec4 aN, aC, aD, aW;
#ifdef INST
attribute vec4 iA, iB, iC;  // place and turn; size and lean; tint and share of the floodlight
#endif
uniform vec4 uBand;
varying vec3 vP, vN;
varying vec4 vC, vD;
varying vec2 vW;
flat varying vec4 vE;  // panel size, surface, seed
void main() {
  vec3 p = position, n = normalize(aN.xyz);
  vC = vec4(aC.rgb * aC.rgb, aC.a * 1.5);
  vD = vec4(aD.rgb * aD.rgb, aD.a);
  vW = aW.xy;
  vE = vec4(aW.zw, aN.w, 0.);
#ifdef INST
  float q = cos(iA.w), r = sin(iA.w);
  p *= iB.xyz;
  n = normalize(n / max(abs(iB.xyz), vec3(1e-4)));
  float qc = cos(iB.w), qs = sin(iB.w);
  p = vec3(p.x, p.y * qc - p.z * qs, p.y * qs + p.z * qc);
  n = vec3(n.x, n.y * qc - n.z * qs, n.y * qs + n.z * qc);
  p = vec3(p.x * q + p.z * r, p.y, -p.x * r + p.z * q) + iA.xyz;
  n = vec3(n.x * q + n.z * r, n.y, -n.x * r + n.z * q);
  if (min(aC.r, min(aC.g, aC.b)) > .998) vC.rgb = iC.rgb;
  vC.a *= iC.a;
  vE.w = fract(dot(iA.xyz, vec3(.137, .311, .173)));
#endif
  vP = p;
  vN = n;
  gl_Position = projectionMatrix * viewMatrix * vec4(p, 1.);
}
`;
const FS = `
precision highp sampler2DArray;
uniform sampler2DArray tArt;
uniform vec4 uBand;  // near models are solid up to x and gone at y; their far stand-ins appear between z and w
uniform float uFlood;
varying vec3 vP, vN;
varying vec4 vC, vD;
varying vec2 vW;
flat varying vec4 vE;
const vec3 WARM = vec3(1., .66, .30);
// tilts N by the slope of a height h (metres) that varies over the picture
vec3 bump(vec3 N, float h) {
  vec3 x = dFdx(vP), y = dFdy(vP), a = cross(y, N), b = cross(N, x);
  float d = dot(x, a);
  vec3 g = sign(d) * (dFdx(h) * a + dFdy(h) * b);
  return normalize(abs(d) * N - g);
}
void main() {
  float d = length(uCam - vP);
  if (uBand.y > 0. || uBand.w > 0.) {
    float g = ign();
    if (uBand.y > 0. && g < smoothstep(uBand.x, uBand.y, d)) discard;
    if (uBand.w > 0. && g >= smoothstep(uBand.z, uBand.w, d)) discard;
  }
  vec3 N = normalize(vN), V = (uCam - vP) / d;
  int m = int(vE.z + .5);
  if (dot(N, V) < 0.) {
    if (m == 3 && N.y > .3) m = 19;  // a roof seen from below shows its boards, not its tiles
    N = -N;
  }
  vec3 a = vC.rgb, e = vec3(0.);
  vec2 S = vE.xy, fw = vec2(length(vec2(dFdx(vW.x), dFdy(vW.x))), length(vec2(dFdx(vW.y), dFdy(vW.y)))) + 1e-5;
  float ro = .8, me = 0., f0 = .04, ao = 1., glow = 1.;
  vec2 side = abs(N.y) > .7 ? vP.xz : vec2(vP.x * -N.z + vP.z * N.x, vP.y);  // metres along a wall, or on the ground
  if (abs(N.y) <= .7) side.x /= max(length(N.xz), .3);
  vec4 n = ns(side * .047 + vP.zx * .013), g = ns(side * .41);
  float nr = 1. - smoothstep(60., 260., d), px = d * .0008;
  if (m == 0) {  // limewash: water runs down it, moss holds on below ledges and near the ground
    // S.x: 0 weathered as usual .. 1 kept clean
    float u = vW.x + N.x * 7.3 + N.z * 4.1;  // along the wall, different on every side of a building
    vec4 w0 = ns(vec2(u * .19, side.y * .021)), w1 = ns(vec2(u * .83, side.y * .034 + w0.b));
    float run = smoothstep(.50, .78, w0.r * .55 + w1.g * .45) * (1. - abs(N.y)) * (1. - S.x);
    a *= (.90 + .15 * n.r) * (1. - .07 * smoothstep(.5, .75, g.g));
    a = mix(a, a * vec3(.50, .48, .42), .72 * run * smoothstep(.28, .66, n.g));
    a *= 1. - .10 * smoothstep(.42, .72, ns(vec2(u * .021, side.y * .06)).b) * (1. - S.x);
    a = mix(a, vec3(.10, .11, .08), .30 * smoothstep(.62, .82, n.b * .6 + g.r * .4) * smoothstep(.2, .9, abs(N.y) + .25));
    N = bump(N, (g.b - .5) * .005 * nr);
    ro = .88;
  } else if (m == 1 || m == 16 || m == 2) {
    float wear = .55 * n.r + .45 * g.g;
    me = .82;  // the rest is warm paint below the leaf, so that gold facing the sky stays gold
    ro = .30 + .12 * g.r;
    a = mix(vec3(1., .55, .11), vec3(1., .64, .20), n.g) * vC.rgb * (.82 + .24 * wear);
    // under a blue sky leaf turns olive in this light model; what it mirrors is mostly the warm walls and roofs around it
    a *= clamp(mix(vec3(1.), dot(uSkyCol, vec3(.33)) / max(uSkyCol, vec3(1e-4)), .5 * (1. - uNight)), .7, 1.35);
    // a gilded curve mirrors the sun to every eye; from afar that spark is less than a pixel, so it is spread over the gold
    float far = smoothstep(900., 3000., d);
    a *= 1. + .6 * far;
    e += uSunCol * vec3(1., .64, .24) * .6 * far * (.35 + .65 * max(dot(V, uSun), 0.)) * (1. - uNight);
    N = normalize(N + (g.rgb - .5) * .06 * nr);
    if (m == 2) {  // small squares of gold glass, none quite level with its neighbour
      vec2 q = vW / .065;
      float k = 1. - smoothstep(.25, .8, max(fw.x, fw.y) / .065);
      vec2 r = h22(floor(q)) - .5;
      N = normalize(N + (vec3(r.x, r.y, r.x * r.y * 2.) * .17) * k + (g.brg - .5) * .08);
      a *= mix(1., .88 + .24 * h21(floor(q) + 7.), k) * (1. - .35 * k * max(pulse(q.x, 0., .09, fw.x / .065), pulse(q.y, 0., .09, fw.y / .065)));
      ro = mix(.40, .20, k);  // too small to see, the tilted squares spread the light
      a *= .93 + .14 * h21(floor(vW / vec2(1.32, .88)) + 5.);
    } else if (m == 16) {
      a *= mix(vec3(1.), vec3(.55, .42, .28), .45 * smoothstep(.48, .80, wear) * (.6 + .4 * n.b));
      ro += .08;
    }
  } else if (m == 3) {  // glazed tiles, pointed, each row laid over the one below
    vec2 c = vec2(.17, .15), q = vW, f = fw / c;
    float e1 = min(q.x, S.x - q.x), e2 = min(q.y, S.y - q.y), ed = min(e1, e2), R = clamp(S.y * .17, .30, .85), w = max(fw.x, fw.y);
    float rim = clamp((R - ed) / w + .5, 0., 1.), line = clamp((abs(ed - R * 1.42) - R * .10) / -w + .5, 0., 1.);
    vec3 fld = a;
    a = mix(a, vD.rgb, max(rim, line * .85));
    float row = floor(q.y / c.y), k = (1. - smoothstep(.22, .62, max(f.x, f.y))) * (S.x > 90. ? .4 : 1.);  // (fainter where it stands for the scales of a naga)
    vec2 u = vec2(fract(q.x / c.x + .5 * mod(row, 2.)) - .5, fract(q.y / c.y));
    vec2 id = vec2(floor(q.x / c.x + .5 * mod(row, 2.)), row);
    float lap = u.y - (1. - 1.5 * abs(u.x)) * .5;  // the point of the tile above lies over this one
    float r = h21(id), r2 = h11(r * 71.);
    if (lap < 0.) r = h21(id - vec2(0., 1.) + 3.);
    a *= mix(1., .74 + .46 * r, k * .75 + .10);
    a *= mix(1., mix(.42, 1., smoothstep(-.02, .16 + f.y, abs(lap))), k);
    N = normalize(N + vec3(r - .5, 0., r2 - .5) * .16 * k);
    // weather: pale lichen, soot below the ridge, moss in the laps
    float old = n.r * .55 + g.g * .45;
    a *= .80 + .42 * n.g;
    a = mix(a, a * .7 + vec3(.075, .070, .055), .55 * smoothstep(.50, .80, old) * (1. - .4 * rim));
    a *= 1. - .30 * smoothstep(S.y * .75, S.y, q.y) * n.b;
    ro = .40 + .25 * old;
    f0 = .045;
  } else if (m == 4) {  // carving
    float h = 0., cov_ = 0., look = S.y;
    vec4 t = texture(tArt, vec3(vW, S.x));
    h = t.r;
    cov_ = t.g;
    float sc = length(vec3(dFdx(vP.x), dFdx(vP.y), dFdx(vP.z))) / max(length(dFdx(vW)), 1e-6);  // metres per sheet
    float dep = min(sc * .035, .10), fade = 1. - smoothstep(.02, .10, max(fw.x, fw.y));
    if (look < .5) {  // gilded relief on glass mosaic
      vec2 q = vW * sc / .06;
      float k = 1. - smoothstep(.3, 1., max(fw.x, fw.y) * sc / .06), z = h21(floor(q));
      vec3 glass = vD.rgb * mix(1., .5 + z, k);
      a = mix(glass, vec3(1., .62, .20) * vC.rgb * (.50 + .60 * h), smoothstep(.12, .45, cov_));
      me = .90 * smoothstep(.12, .45, cov_);
      ro = mix(.16, .30, me);
      f0 = .07;
      N = bump(N, h * dep * fade);
      N = normalize(N + (h22(floor(q)).xyx - .5) * .25 * k * (1. - me));
      ao = .55 + .45 * h;
    } else if (look < 1.5) {
      a *= (.62 + .42 * h) * (.84 + .3 * n.r);
      N = bump(N, h * dep * 1.3 * fade);
      ao = .62 + .38 * h;
      ro = .75;
    } else if (look < 2.5) {
      float k = smoothstep(.20, .60, h) * .92;
      a = mix(a * (.8 + .4 * n.r), vec3(1., .62, .20) * .85, k);
      me = .85 * k;
      ro = .30;
      N = bump(N, h * dep * .3 * fade);
    } else {  // pierced
      if (cov_ < mix(.45, ign(), smoothstep(.03, .12, max(fw.x, fw.y)))) discard;
      a *= (.7 + .35 * h) * (.84 + .3 * n.r);
      N = bump(N, h * dep * fade);
      ro = .55;
    }
  } else if (m == 5) {
    // S: size of the blocks, 0 = cast in one piece
    vec4 grit = ns(side * 2.9);
    a *= (.84 + .22 * n.r) * (.93 + .12 * g.r) * mix(1., .80 + .40 * grit.g, 1. - smoothstep(12., 60., d));
    if (S.x > 0.) {
      vec2 q = vW / S;
      q.x += .5 * mod(floor(q.y), 2.);
      vec2 w = fw / S;
      a *= mix(1., .93 + .14 * h21(floor(q)), 1. - smoothstep(.2, .6, max(w.x, w.y)));
      a *= 1. - .42 * max(pulse(q.x, 0., .012 / S.x, w.x), pulse(q.y, 0., .012 / S.y, w.y));
    }
    float drip = smoothstep(.55, .85, ns(vec2((vW.x + N.x * 5.) * .31, side.y * .03)).r) * (1. - abs(N.y));
    a = mix(a, a * vec3(.55, .52, .45), .45 * drip);
    a = mix(a, vec3(.09, .10, .07), .38 * smoothstep(.62, .86, n.g * .5 + g.b * .5));
    N = bump(N, (g.g - .5) * .004 * nr);
    ro = .82;
  } else if (m == 6) {
    vec2 z = max(S, vec2(.2)), q = vW / z;
    q.x += .5 * mod(floor(q.y), 2.);
    vec2 w = fw / z;
    float k = 1. - smoothstep(.2, .6, max(w.x, w.y));
    a *= mix(1., .86 + .28 * h21(floor(q)), k) * (.80 + .34 * n.r) * (.92 + .16 * g.g);
    a *= 1. - .40 * max(pulse(q.x, 0., .022 / z.x, w.x), pulse(q.y, 0., .022 / z.y, w.y));
    a = mix(a, vec3(.10, .095, .08), .30 * smoothstep(.58, .85, n.b));
    ro = .62;
  } else if (m == 7) {  // weathered rock, layered and cracked
    vec4 r = ns(side * .13 + n.rg * .12), q = ns(vec2(side.x * .06, vP.y * .33 + n.g));
    float cr = smoothstep(.10, .0, abs(r.g - .5) * 1.4);
    a *= (.45 + .85 * r.r) * (.75 + .5 * q.b) * (1. - .55 * cr);
    a = mix(a, vec3(.055, .085, .025), .75 * smoothstep(.50, .72, n.b * .55 + g.g * .45) * smoothstep(-.2, .6, N.y + .25));
    N = bump(N, (r.b * .24 + q.r * .10 + g.g * .035 - cr * .07) * (1. - smoothstep(120., 400., d)));
    ro = .9;
    ao = .55 + .5 * r.r;
  } else if (m == 8 || m == 17) {  // leaf litter; grass
    vec4 l = ns(vP.xz * .9);
    if (m == 8) {
      a *= .55 + .8 * l.r;
      a = mix(a, vec3(.045, .075, .018), smoothstep(.42, .66, n.g * .6 + l.g * .4));
    } else a *= (.62 + .5 * n.r) * mix(1., .55 + .9 * l.g, nr);
    N = normalize(N + (l.rgb - .5) * .5 * nr);
    ro = .92;
  } else if (m == 19) {  // red boards on rafters
    float q = vW.x / .85, w = fw.x / .85, beam = pulse(q, 0., .085, w), k = 1. - smoothstep(.3, .8, fw.y / .24);
    a = vec3(.26, .040, .026) * (.80 + .35 * n.r) * mix(1., .86 + .28 * h11(floor(vW.y / .24)), k);
    a *= 1. - .5 * k * pulse(vW.y / .24, 0., .05, fw.y / .24);
    a = mix(a * (1. - .45 * pulse(q, 0., .15, w)), vec3(.34, .055, .034), beam);
    ao = .62;
    ro = .5;
  } else if (m == 9) {  // red paint and lacquer
    a *= (.82 + .30 * n.r) * (1. - .22 * smoothstep(.55, .8, ns(vec2(side.x * .5, side.y * .04)).r));
    ro = .34 + .2 * g.g;
    f0 = .05;
  } else if (m == 10) {  // the room behind an opening: walls, floor and ceiling hit by the line of sight
    vec3 U = normalize(vec3(-N.z, 0., N.x) + vec3(1e-5, 0., 0.)), r = vec3(dot(-V, U), -V.y, max(dot(V, N), .02));
    if (dot(dFdx(vP), U) * dFdx(vW.x) + dot(dFdy(vP), U) * dFdy(vW.x) < 0.) r.x = -r.x;
    float deep = 3.2 + S.x * .6, wide = S.x * .5 + 1.1;
    vec3 o = vec3(vW.x - S.x * .5, vW.y, 0.);
    float tx = (sign(r.x) * wide - o.x) / (abs(r.x) < 1e-3 ? 1e-3 : r.x), ty = ((r.y > 0. ? S.y + .5 : 0.) - o.y) / (abs(r.y) < 1e-3 ? 1e-3 : r.y), tz = deep / r.z;
    float tt = min(tx, min(ty, tz));
    vec3 h = o + r * tt;
    float in_ = exp(-h.z * .55), up = clamp(h.y / max(S.y, .1), 0., 1.);
    vec3 wall = a * (.75 + .5 * ns(h.xy * .11 + h.z * .07).r);
    if (tt == ty) wall *= r.y > 0. ? .55 : 1.1;
    float lampy = exp(-length(vec3(h.x, h.y - S.y * .55, h.z - deep * .8)) * .75);
    e = wall * (uSkyCol * .34 + uSunCol * max(uSun.y, 0.) * .050) * in_ * (.45 + .55 * up);
    e += (wall + .10) * vD.rgb * (uNight * 2.0 + .06) * (.10 + 1.6 * lampy) * step(.02, dot(vD.rgb, vec3(1.)));
    a = vec3(.004);
    ro = .9;
    glow = 0.;
    ao = .2;
  } else if (m == 11) {
    me = .75;
    ro = .38 + .2 * g.r;
    a *= .75 + .5 * n.r;
    a = mix(a, vec3(.13, .22, .17), .45 * smoothstep(.55, .75, n.g * .5 + g.b * .5));
  } else if (m == 12) {
    e = a * uNight * 3.;
    ro = .3;
  } else if (m == 13) {
    vec4 t = texture(tArt, vec3(vW / .9, 5.));
    vec2 id = floor(vW / .45);
    float z = h21(id), k = 1. - smoothstep(.05, .3, max(fw.x, fw.y));
    vec3 c = z < .3 ? vec3(.30, .06, .05) : z < .55 ? vec3(.05, .17, .10) : z < .75 ? vec3(.42, .26, .05) : vec3(.10, .12, .30);
    a = mix(a, mix(a, c, .8), smoothstep(.3, .7, t.r) * mix(.45, 1., k));
    ro = .28;
    f0 = .06;
  } else if (m == 14) {
    vec4 l = ns(side * 1.3 + vP.y * .4);
    if (abs(dot(N, V)) < .42 * ns(side * 2.6 + vP.yx * 1.7).b * nr) discard;  // twigs break the outline
    a *= (.40 + 1.2 * l.r * l.g * 2.) * (.8 + .4 * n.r);
    N = normalize(N + (l.rgb - .5) * 1.4 * nr);
    ro = .85;
  } else if (m == 15) {
    float b = vW.x / .16;
    a *= mix(1., .78 + .44 * h11(floor(b)), nr) * (1. - .5 * pulse(b, 0., .07, fw.x / .16)) * (.8 + .4 * ns(vec2(vW.x * .8, vW.y * .06)).r);
    ro = .6;
  }
  else if (m == 18) {  // a block of offices or flats seen from afar. S: width of a bay, top of the windows
    vec2 q = vec2(vW.x / S.x, (vW.y - 4.1) / 3.35), f = fract(q), w = fw / vec2(S.x, 3.35);
    float up = clamp((S.y - vW.y) / fw.y + .5, 0., 1.), low = step(q.y, 0.);
    vec2 lo = mix(vec2(.19, .28), vec2(.08, .16), low), hi = mix(vec2(.81, .84), vec2(.92, .99), low);
    if (low > .5) { f.y = vW.y / 4.1; w.y = fw.y / 4.1; }
    vec2 k2 = clamp((f - lo) / w + .5, 0., 1.) * clamp((hi - f) / w + .5, 0., 1.);
    float far = smoothstep(.35, .8, max(w.x, w.y)), win = mix(k2.x * k2.y, (hi.x - lo.x) * (hi.y - lo.y), far) * up;
    float on = step(h21(floor(q) + 3.), uLitP * .35), z = h21(floor(q) + 11.);
    a *= (.86 + .2 * n.r) * (1. - .25 * pulse(q.y, 0., .05, w.y) * up);
    a = mix(a, mix(vec3(.035, .045, .055), vec3(.10, .05, .035) * (1. + z), low), win * .92);
    e += win * uNight * mix(on, .12, far) * mix(vec3(1., .62, .30), vec3(.8, .9, 1.), step(.75, z)) * (.5 + z);
    ro = mix(.8, .25, win);
  }
  vec3 c = lit(a, N, vP, ro, me, f0, ao) + e;
  // floodlights: warm, from below and outside, broken up a little by whatever stands in their way; stronger from the south-east, which shapes the walls
  float fl = vC.a * uNight * uFlood * glow;
  if (fl > .001) {
    vec3 k = mix(a, vec3(.5), .04) * WARM * fl * (.62 - .30 * N.y) * (.86 + .42 * dot(N.xz, vec2(.80, .60))) * (.62 + .75 * ns(vP.xz * .021 + vP.y * .013).g) * (.6 + .4 * ao);
    if (me > .3) k *= 1.25 * (.55 + 1.1 * pow(max(dot(normalize(vec3(V.x, -.35, V.z)), N), 0.), 2.));
    c += k * 1.15;
  }
  gl_FragColor = vec4(c, 1.);
}
`;
const DEPTH = 'void main(){gl_FragColor=vec4(1.);}';
export const uFlood = v(1);
// band: [solid to, gone at, first seen at, solid from] in metres from the eye; zeros switch an end off
export function paint({ inst = false, band = [0, 0, 0, 0] } = {}) {
  const o = { side: 2, defines: inst ? { INST: 1 } : {} },
    u = { tArt, uFlood, uBand: v(new THREE.Vector4(...band)) };
  return [mat(VS, COMMON + FS, u, o), mat(VS, DEPTH, u, o)];
}
