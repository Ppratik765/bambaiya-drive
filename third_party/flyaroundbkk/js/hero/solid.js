// Materials for modelled geometry: one-off solids (vertex-coloured, merged per block) and instanced parts share this shader.
import { SURFACE } from './surface.js';
import { M } from '../build.js';
// everything in M from build.js still works; these are extra
export const H = {
  ...M,
  steel: 11, // painted metal
  grille: 12, // louvre slats across the height
  led: 13, // gives its own colour as light, day and night; brightness from the colour
  water: 14,
  bed: 15, // planting seen from above
  bars: 16, // upright bars, see-through
  fan: 17, // a fan behind its guard; use b.disc
  wire: 18, // square mesh, see-through
  concrete: 19,
  mirror: 20, // dark reflecting glass
  cloth: 21, // striped canvas
  sheet: 22, // corrugated iron, rusty
  solar: 23,
  deck: 24,
  pipe: 25, // lagged or galvanised pipe
  leaves: 26, // foliage cards
  pane: 27, // clear glass, see-through
  neon: 28, // light after dark only
  acu: 29, // front of an air-conditioner: grille and fan
  ladder: 30, // truss lattice, see-through
  flood: 31, // paint with floodlights at its foot after dark
  gilt: 32, // gold leaf, floodlit from its foot; the light fades with height
  clean: 33, // smooth render or painted metal, without the rain streaks of white
  washed: 34, // the same, washed by floodlights after dark
  limelit: 35, // white plaster lit from its foot, the light fades with height
}; // prettier-ignore
export const SOLID_VS = `
attribute vec3 aC;
attribute float aM;
attribute vec2 aW;
#ifdef INST
attribute vec4 iA, iB, iC;
uniform vec2 uRange;  // reach, 1: grow out of the wall, 0: grow from the ground
uniform vec3 uEye;
#endif
varying vec3 vP, vN, vC;
varying vec2 vW;
flat varying float vM;
flat varying vec3 vK;
void main() {
  vM = aM;
  vW = aW;
#ifdef INST
  float q = cos(iA.w), r = sin(iA.w), g = 1. - smoothstep(uRange.x * .78, uRange.x, length(iA.xyz - uEye));
  vec3 p = position * iB.xyz, n = normal / max(abs(iB.xyz), vec3(1e-4));
  if (uRange.y > .5) p.z *= g; else p *= g;
  vP = vec3(p.x * q + p.z * r, p.y, -p.x * r + p.z * q) + iA.xyz;
  vN = normalize(vec3(n.x * q + n.z * r, n.y, -n.x * r + n.z * q));
  vC = min(aC.r, min(aC.g, aC.b)) > .999 ? iC.rgb : aC;
  vK = vec3(iB.w, iC.w, 1.);
  if (vW.x > -8e3 && aM != 17. && aM != 29. && aM != 26.) vW *= vec2(abs(normal.x) > .7 ? iB.z : iB.x, iB.y);
#else
  vP = position;
  vN = normal;
  vC = aC;
  vK = vec3(0., .5, 0.);
#endif
  gl_Position = projectionMatrix * viewMatrix * vec4(vP, 1.);
}
`;
export const SOLID_FS =
  SURFACE +
  `
varying vec3 vP, vN, vC;
varying vec2 vW;
flat varying float vM;
flat varying vec3 vK;
void main() {
  vec3 N = normalize(vN), Vd = uCam - vP;
  float d = length(Vd);
  vec3 V = Vd / d;
  bool back = dot(N, V) < 0.;
  if (back) N = -N;
  int m = int(vM + .5);
  vec3 a = vC, e = vec3(0.);
  float ro = .8, me = 0., f0 = .04, ao = 1., al = 1.;
  vec4 n = ns(vec2(vP.x + vP.z, vP.y) * .05), g = ns(vec2(vP.x - vP.z, vP.y) * .45);
  vec2 fw = vec2(length(vec2(dFdx(vW.x), dFdy(vW.x))), length(vec2(dFdx(vW.y), dFdy(vW.y)))) + 1e-4;
  float px = d * .0009, nr = 1. - smoothstep(90., 320., d), side = step(-8e3, vW.x);
  float streak = smoothstep(.52, .76, ns(vec2((vP.x + vP.z) * .5, vP.y * .03)).r) * (1. - abs(N.y));
  float foot = max(.14, .74 + .34 * dot(N.xz, vec2(.6, .8)) - .46 * N.y);  // lamps stand at the foot: soffits and faces towards them are bright, tops dark
  if (m == 1 || m == 32) {
    me = .92; ro = .30;
    a = vec3(1., .60, .16) * (.72 + .35 * g.r);
    N = normalize(N + (g.rgb - .5) * .09 * nr + (nsAt(vec2(vP.x - vP.z, vP.y) * 3.1, 3.1, px).rgb - .5) * .07 * (1. - smoothstep(8., 40., d))); // beaten leaf, finer close by
    if (m == 32) e = a * uNight * foot * (.10 + .34 * exp(-max(vW.y, 0.) / 9.)) * (.55 + .9 * g.g) * (.4 + .6 * side);
  } else if (m == 35) {
    a *= (.86 + .20 * n.r) * (1. - .20 * streak);
    e = a * vec3(1., .74, .44) * uNight * foot * (.03 + .42 * exp(-max(vW.y, 0.) / 6.)) * (.7 + .6 * n.g) * mix(.35, 1., side);
  } else if (m == 0 || m == 3 || m == 9 || m == 19) {
    a *= (.80 + .28 * n.r) * (1. - .16 * smoothstep(.55, .75, g.g)) * (1. - .30 * streak);
    a *= mix(1., .82, smoothstep(.5, .8, N.y) * n.g);
  } else if (m == 4) {
    float rib = pulse(vW.x / .3, 0., .35, fw.x / .3), row = pulse(vW.y / .33, 0., .14, fw.y / .33);
    a *= (.78 + .4 * n.r) * (1. - .30 * rib) * (1. - .28 * row) * (.85 + .3 * h21(floor(vW / vec2(.3, .33))) * nr);
    ro = .5; f0 = .05;
  } else if (m == 5) {
    float b = pulse(vW.y / .1, 0., .12, fw.y / .1) + pulse(vW.x / .1, 0., .12, fw.x / .1);
    a *= (1. - .28 * min(b, 1.)) * (.82 + .32 * h21(floor(vW / .1)) * nr);
    ro = .3; f0 = .06;
  } else if (m == 6 || m == 15) {
    vec4 l = nsAt(vP.xz * .9 + vP.y * .37, .9, px);
    a *= (.35 + 1.3 * l.r * l.g * 2.) * (.8 + .4 * n.b);
    N = normalize(N + (l.rgb - .5) * 1.9 * nr);
    ro = .85;
  }
  if (m == 7 || m == 11 || m == 25) {
    ro = m == 11 ? .38 : .42; f0 = m == 11 ? .10 : .22; me = m == 11 ? 0. : .35;
    a *= (.82 + .28 * n.r) * (1. - .22 * streak);
    if (m == 25) a *= 1. - .35 * pulse(vW.x / 1.2, 0., .05, fw.x / 1.2);
  } else if (m == 10) {
    ro = .4;
    e = a * uNight * 1.6;
  } else if (m == 28) {
    e = a * uNight * 3.4;
    a *= .3;
  } else if (m == 31) {
    e = a * uNight * (.13 + .12 * dot(N.xz, vec2(.6, .8)) + .28 * max(-N.y, 0.));
  } else if (m == 13) {
    e = a * mix(.5, 1.6, uNight) * 1.4;
    a *= .2;
  } else if (m == 12) {
    float k = pulse(vW.y / .16, 0., .5, fw.y / .16) * side;
    a *= (1. - .62 * k) * (.85 + .25 * n.r) * (1. - .25 * streak);
    N = normalize(N + vec3(0., .6, 0.) * (1. - k) * side * nr);
    ro = .5; f0 = .10;
  }
  if (m == 14) {
    float t = uTime * .35;
    vec4 w = nsAt(vP.xz * .11 + t * vec2(.03, .02), .11, px), w2 = nsAt(vP.xz * .37 - t * vec2(.05, .03), .37, px);
    N = normalize(N + vec3(w.r - .5 + w2.b * .5 - .25, 0., w.g - .5 + w2.a * .5 - .25) * .22);
    a *= .85 + .5 * smoothstep(.55, .75, nsAt(vP.xz * .21 + w.rg * .2 + t * .02, .21, px).g);
    ro = .06; f0 = .03;
    e = a * uNight * vec3(.75, 1., 1.05) * 1.1;
  } else if (m == 16) {
    al = max(pulse(vW.x / .13, 0., .17, fw.x / .13), pulse(vW.y / .62 + .02, 0., .05, fw.y / .62));
    ro = .5;
  } else if (m == 18) {
    al = max(pulse(vW.x / .075, 0., .16, fw.x / .075), pulse(vW.y / .075, 0., .16, fw.y / .075));
  } else if (m == 30) {
    vec2 q = vW / vec2(.9), f = fract(q);
    float w = max(fw.x, fw.y) / .9;
    al = max(max(cov(.07 - min(f.x, 1. - f.x), w), cov(.06 - min(f.y, 1. - f.y), w)), cov(.045 - abs(f.x - f.y) * .7, w));
  }
  if (m == 17 || m == 29) {  // vW runs from -1 to 1 across the guard
    vec2 q = m == 29 ? vec2(vW.x * 1.25 + .28, vW.y * .95) : vW;
    float r = length(q), an = atan(q.y, q.x), w = fw.x + fw.y;
    float sp = uTime * (m == 17 ? 3.5 : 9.) * step(.25, fract(vK.y * 7.)) + vK.y * 6.;
    float bl = smoothstep(-.35, .35, sin(an * (m == 17 ? 6. : 4.) + sp + r * 2.)), in_ = smoothstep(.97, .93, r);
    vec3 hole = vec3(.035) + a * .30 * bl * smoothstep(.2, .3, r);
    float ring = max(pulse(r * 7., 0., .16, w * 7.), pulse(an * 2.546, 0., .10, w * 2.5 / max(r, .1)));
    hole = mix(hole, a * .7, ring * .55);
    hole = mix(hole, a * .55, smoothstep(.20, .17, r));
    a = mix(a * (m == 29 ? 1. - .45 * step(.62, vW.x) * pulse(vW.y * 9., 0., .5, fw.y * 9.) : 1.), hole, in_);
    ao = 1. - .3 * in_;
    ro = .55;
  } else if (m == 20 || m == 2) {
    ro = .06; f0 = m == 20 ? .14 : .08;
    a *= .5;
  } else if (m == 21) {
    float s = pulse(vW.x / .5, 0., .5, fw.x / .5);
    a = mix(a, mix(vec3(.72, .69, .62), a * .8, step(.62, vK.y)), s * side);
    a *= (.75 + .4 * n.r) * (back ? .75 : 1.);
    e = a * (uNight * .10 * (back ? 1. : .3) + localLight(vP - vec3(0., 1., 0.), vec3(0., -1., 0.)) * .7);  // lamps below shine through
  } else if (m == 22) {
    float f = fract(vW.x / .11);
    a *= (.7 + .45 * mix(.5, f, 1. - smoothstep(.3, .9, fw.x / .11)));
    a = mix(a, vec3(.20, .08, .035), .8 * smoothstep(.56, .74, n.r * .5 + g.g * .55));
    ro = .55; f0 = .10;
  } else if (m == 23) {
    vec2 q = vW / vec2(.17), k = vW / vec2(1.05, 1.02);
    float ln = max(pulse(q.x, 0., .05, fw.x / .17), pulse(q.y, 0., .05, fw.y / .17)), fr = max(pulse(k.x, 0., .035, fw.x / 1.05), pulse(k.y * .5, 0., .02, fw.y / 2.));
    a = mix(mix(vec3(.010, .016, .045), vec3(.10, .12, .16), ln * .5), vec3(.6), fr);
    ro = .10; f0 = .05;
  }
  if (m == 24) {
    a *= mix(1., .7 + .6 * h11(floor(vW.x / .14)), nr) * (1. - .55 * pulse(vW.x / .14, 0., .08, fw.x / .14));
  } else if (m == 26) {
    vec2 q = vW * 3.;
    float l = nsAt(vW * .21 + vK.y, .21, px).r, r = length(vW);
    al = smoothstep(.98, .72, r + (l - .5) * 1.1 + .25 * step(.5, fract(atan(vW.y, vW.x) * 2.2 + r * 2.)));
    a *= (.45 + 1.1 * l) * (1. - .3 * r) * (.75 + .5 * vK.y);
    N = normalize(N * .4 + vec3((l - .5) * 1.5, .9, 0.));
    ao = .75;
    ro = .8;
  } else if (m == 27) {
    al = .30 + .6 * pow(1. - max(dot(N, V), 0.), 3.);
    ro = .06; f0 = .10;
    a *= .5;
  } else if (m == 33 || m == 34) {
    a *= .90 + .16 * n.r;
    ro = .6;
    if (m == 34) {  // light from the foot of the piece: bright near the lamps, dying away upwards
      float y = max(vW.y, 0.);
      float up = .04 + side * (.62 * exp(-y / 1.4) + .26 * exp(-y / 7.));
      up *= (.8 + .4 * n.g) * (.7 - .3 * N.y);
      e = a * vec3(1., .72, .42) * (uNight * up * .65);
    }
  } else if (m == 8) {
    float win = pulse(vW.x / 3.4 + .5, .22, .78, fw.x / 3.4) * pulse(vW.y / 3.3, .28, .84, fw.y / 3.3) * side;
    a = mix(a, vec3(.04, .05, .06), win);
    ro = mix(ro, .1, win);
    e = kelvin(.75) * win * uNight * .5 * step(h21(floor(vec2(vW.x / 3.4 + .5, vW.y / 3.3)) + floor(N.xz * 3.)), uLitP * .45);
  }
  if (al < .995 && al < ign() * .98 + .01) discard;
  vec3 c = shade(a, N, V, vP, ro, me, f0, ao, sunAtPoint(vP, N));
  gl_FragColor = vec4(c + e, 1.);
}
`;
