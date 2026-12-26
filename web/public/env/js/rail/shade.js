// Surfaces of the railway: concrete, steel, roofs, floors, glass, lamps and printed things, told apart by a kind number.
import { WIN } from '../shade/common.js';
export const K = {
  girder: 0, // outside of the box girder; surface coordinate t = metres below the lip
  soffit: 1, // its underside, with the road lamps' light
  bed: 2, // track slab; t = metres from the middle of the track
  pier: 3, // t = height above the street
  steel: 4,
  roof: 5, // standing seams across the track
  ceiling: 6, // slatted, with lines of light along the track; t = across
  tile: 7, // platform; t = metres from the edge
  floor: 8, // concourse
  panel: 9, // cladding in sheets
  glass: 10,
  lamp: 11, // colour x light
  sheet: 12, // printed: the surface coordinate looks into the sheet
  rail: 13,
  bars: 14, // upright ribbon that is mostly holes: seed 0 balustrade, 1 handrail on the parapet, 2 glass balustrade, 3 mesh
  louvre: 15,
  step: 16,
  barrier: 17, // noise barrier: posts and clear sheets
  skylight: 18,
  rubber: 19,
  comb: 20, // ribbed steps of a moving stairway, yellow at the edges
};
export const RAIL_VS = `
attribute vec4 aC, aK;
attribute vec2 aS;
uniform vec3 uSlot[SLOTS];  // how far the moving parts have moved
varying vec3 vP, vN;
varying vec2 vS;
varying vec4 vC;
flat varying vec2 vKd;
void main() {
  vP = position + uSlot[int(aK.z)];
  vN = normal;
  vS = aS;
  vC = vec4(pow(aC.rgb, vec3(2.2)), aC.a);
  vKd = aK.xy;
  gl_Position = projectionMatrix * viewMatrix * vec4(vP, 1.);
}
`;
export const SHADOW_FS = `
flat varying vec2 vKd;
void main() {
  if (vKd.x > 9.5 && vKd.x < 10.5 || vKd.x > 13.5 && vKd.x < 14.5) discard;
  gl_FragColor = vec4(1.);
}
`;
// functions shared with the trains
export const RAIL_LIB = `
uniform sampler2D tSheet;
const vec3 LAMP = vec3(1., .74, .46), TUBE = vec3(1., .95, .84);
// rain marks: dark runs that start at an edge and fade downwards; s along it, t metres below
float runs(float s, float t, float sd) {
  float a = ns(vec2(s * .33 + sd * .37, t * .012 + sd * .11)).g, b = ns(vec2(s * 1.13 + sd * .71, t * .02)).r;
  return smoothstep(.50, .74, a) * exp(-t * .55) + .7 * smoothstep(.56, .74, b) * exp(-t * .9);
}
float bar(float x, float w, float px) { return clamp((w * .5 - abs(x)) / px + .5, 0., 1.) * min(1., w / px + .25); }
// A sheet of glass over what is already drawn: its mirror image and its dirt are added, the rest shines through. in = light on this side
vec4 sheet(vec3 P, vec3 N, float d, float dirt, float in_, vec3 tint) {
  vec3 V = (uCam - P) / d;
  float nv = abs(dot(N, V)), F = .045 + .955 * pow(1. - nv, 5.), wet = uWet * (1. - in_);
  vec3 r = reflect(-V, N);
  r.y = abs(r.y);
  vec3 c = envMap(r, .06) * F * (1. - .75 * in_);
  vec3 H = normalize(V + uSun);
  c += uSunCol * min(pow(max(dot(N, H), 0.), 900.) * 14., 20.) * step(.0, uSun.y) * (1. - in_) * shadow(P, N);
  float a = .05 + .10 * dirt + .14 * wet * smoothstep(.46, .66, ns(vec2((P.x + P.z) * .9, P.y * .05 + uTime * .03 * step(.001, uRain))).g);
  c += a * (.55 * (uSkyCol + uGndCol) * mix(1., .4, in_) + uSunCol * .22 * max(uSun.y, 0.) * (1. - in_) + TUBE * in_ * (.10 + .55 * uNight) + LAMP * uNight * .03);
  return vec4(c, 1. - (1. - F) * (1. - a) * dot(tint, vec3(.3333)));
}
`;
const RAIL_PARTS = `
varying vec3 vP, vN;
varying vec2 vS;
varying vec4 vC;
flat varying vec2 vKd;
uniform vec4 uHall[5];  // stations: middle x and z, direction along the line x and z
uniform float uHalf[5];
// how much light of a station's platforms falls on a point, 0..1: it comes from the middle outwards, so the street side of a girder gets little
float hall(vec3 P, vec3 N) {
  float r = 0.;
  for (int i = 0; i < 5; i++) {
    vec2 q = P.xz - uHall[i].xy;
    float u = abs(dot(q, uHall[i].zw)), v = abs(q.x * uHall[i].w - q.y * uHall[i].z);
    if (v > 13. || u > uHalf[i] + 2.) continue;
    float s = sign(q.x * uHall[i].w - q.y * uHall[i].z), out_ = (N.x * uHall[i].w - N.z * uHall[i].z) * s * smoothstep(1., 5., v);
    r = max(r, smoothstep(uHalf[i] + 2., uHalf[i] - 12., u) * smoothstep(13., 9., v) * (1. - .86 * max(out_, 0.)));
  }
  return r * smoothstep(12., 15., P.y);
}
uniform vec4 uCar[8];  // the nearest cars: middle x, y, z; 1 = its lamps shine forward
uniform vec2 uWay[8];  // and which way they point
// light that falls out of passing trains, and from their headlamps
vec3 trains(vec3 P, vec3 N) {
  vec3 c = vec3(0.);
  for (int i = 0; i < 8; i++) {
    vec3 q = P - uCar[i].xyz;
    float u = dot(q.xz, uWay[i]), v = uWay[i].x * q.z - uWay[i].y * q.x, r = v * v + q.y * q.y;
    if (r > 150. || abs(u) > 60.) continue;
    vec3 to = -vec3(-uWay[i].y * v, q.y, uWay[i].x * v) / sqrt(r + .1);
    // windows: bright beside the car, nothing straight above and below it
    c += TUBE * smoothstep(12.5, 9., abs(u)) * max(dot(N, to), 0.) * (.25 + .75 * v * v / (r + .1)) * 2.1 / (1.6 + r);
    float f = u - 10.6;
    if (uCar[i].w > .5 && f > 0.) c += vec3(1., .93, .80) * exp(-f * .055) * exp(-(v * v) / (2. + f * .35)) * smoothstep(2., -1.2, q.y) * (.35 + .65 * max(N.y, 0.)) * .8;
  }
  return c;
}
// The shadow maps stand still between two moves of the sun, so a passing train is worked out here: x = sunlight left, y = skylight left
vec2 carShade(vec3 P) {
  vec2 r = vec2(1.);
  for (int i = 0; i < 8; i++) {
    vec3 q = P - uCar[i].xyz, b = vec3(10.7, 1.6, 1.52);
    if (dot(q, q) > 620.) continue;
    vec3 O = vec3(dot(q.xz, uWay[i]), q.y, uWay[i].x * q.z - uWay[i].y * q.x),
         D = vec3(dot(uSun.xz, uWay[i]), uSun.y, uWay[i].x * uSun.z - uWay[i].y * uSun.x);
    D += vec3(1e-4) * (step(0., D) * 2. - 1.);
    vec3 t0 = (-b * sign(D) - O) / D, t1 = (b * sign(D) - O) / D;
    float near = max(t0.x, max(t0.y, t0.z)), far = min(t1.x, min(t1.y, t1.z));
    r.x = min(r.x, 1. - smoothstep(0., .25, far - max(near, 0.)) * step(0., far));
    vec2 o = max(abs(O.xz) - b.xz, 0.);
    if (O.y < 0.) r.y = min(r.y, 1. - .8 * exp(-dot(o, o) * 1.3) * smoothstep(-4.4, -2., O.y));
  }
  return r;
}
#ifdef STREET
uniform sampler2D tLamp;
uniform vec4 uLampAt;
// the light map of the streets: what the road throws back up at the undersides, and lamps on the feet of the piers
vec3 road(vec3 P, vec3 N) {
  vec2 u = (P.xz - uLampAt.xy) * uLampAt.zw;
  vec3 l = textureLod(tLamp, u, 1.).rgb * 5.8 * step(abs(u.x - .5), .5) * step(abs(u.y - .5), .5);
  return l * (max(-N.y, 0.) * .10 * exp(-P.y / 26.) + (1. - abs(N.y)) * .17 * exp(-P.y / 5.));
}
#endif
`;
const RAIL_FULL = `void main() {
  vec3 P = vP, N = normalize(vN), a = vC.rgb, e = vec3(0.);
  if (dot(N, uCam - P) < 0.) N = -N;
  float d = length(uCam - P), li = vC.a, sd = vKd.y, s = vS.x, t = vS.y;
  vec2 fw = vec2(length(vec2(dFdx(s), dFdy(s))), length(vec2(dFdx(t), dFdy(t)))) + 1e-4;
  int k = int(vKd.x + .5);
  // a roof and the ceiling under it lie closer together than far depths can tell apart: each shows only its own face there
  if (d > 200. && (k == 5 && N.y < -.05 || k == 6 && N.y > .05)) discard;
  float ro = .82, me = 0., f0 = .04, ao = 1.;
  vec4 n = ns(vec2(P.x + P.z * .8, P.y * 1.3) * .043), m = ns(P.xz * .13), g = ns(vec2(s, t) * .31 + sd * .17);
  float fine = 1. - smoothstep(60., 200., d);
  if (k <= 1) {  // cast segments, 2.9 m each, no two alike
    float seg = s / 2.9, id = floor(seg);
    a *= (.80 + .30 * n.r) * (.90 + .20 * mix(h21(vec2(id, sd)), .5, smoothstep(.3, .8, fw.x / 2.9)));
    a *= 1. - .16 * smoothstep(.55, .85, g.g) * fine;
    a *= 1. - .55 * pulse(seg, 0., .010, fw.x / 2.9);
    a *= 1. - .8 * smoothstep(.09, .03, s);  // the gap over a pier
    if (k == 0) {
      float r = runs(s, t, sd);
      r += .9 * exp(-s * 1.6) * smoothstep(.2, .7, g.r + .2) * exp(-max(t - .8, 0.) * .25);  // leaks from the gap
      a = mix(a, a * vec3(.36, .35, .31), clamp(r, 0., 1.) * .85);
      a *= mix(1., .62, smoothstep(.10, .0, t));  // blackened lip
      a *= 1. - .45 * smoothstep(.05 + fw.y, .02, abs(t - 1.62));  // shadow line under the edge panel
      // panel joints of the parapet
      if (t < 1.63) a *= 1. - .4 * pulse(s / 2.9 + .5, 0., .012, fw.x / 2.9);
      ao = .92;
    } else {
      a = mix(a, a * vec3(.55, .52, .44), smoothstep(.52, .78, ns(vec2(s * .06 + sd, t * .21)).g) * .7);
      vec2 q = vec2(fract(s / 2.9) - .5, abs(t) - 1.1);
      a *= 1. - .7 * fine * smoothstep(.07, .05, length(q * vec2(2.9, 1.)));  // drain holes
      ao = .55;
      float ds = (fract(s / 14.) - .5) * 14.;
      e = a * LAMP * uNight * (1.15 * exp(-(ds * ds / 5. + t * t / 3.)) + .17);
    }
  } else if (k == 2) {  // slab with a drain along the middle, plinths under the rails, base plates every 68 cm, dust of wheels and brakes
    float x = abs(t), px = fw.x;
    vec2 q = vec2((fract(s / .68) - .5) * .68, x - .7175);
    float pl = smoothstep(.31, .29, abs(q.y));
    a *= (.86 + .20 * m.r) * (1. - .16 * smoothstep(.5, .8, g.g));
    a *= 1. - .5 * pulse(s / 5.8, 0., .005, px / 5.8);
    a = mix(a, a * vec3(.60, .47, .36), .62 * exp(-q.y * q.y * 9.) * (.7 + .6 * n.g));
    a = mix(a, a * 1.16, pl * (1. - step(.5, abs(N.y - 1.) * 4.)));
    float plate = smoothstep(.115 + px, .115 - px, abs(q.x)) * smoothstep(.175, .165, abs(q.y)) * min(1., .16 / px);
    a = mix(a, vec3(.060, .048, .040), plate * .9);
    float bolt = smoothstep(.026, .018, length(vec2(abs(q.x) - .07, abs(q.y) - .125))) * smoothstep(30., 12., d);
    a = mix(a, vec3(.20, .17, .14), bolt);
    float drain = smoothstep(.10, .085, x);
    a = mix(a, a * .32, drain);
    a = mix(a, vec3(.10, .10, .098) * (.4 + .9 * pulse(s / .05, 0., .45, px / .05)), smoothstep(.13, .12, x) * step(fract(s / 11.6), .07));  // grating
    ao = .85;
    ro = .92;
  } else if (k == 3) {
    // cast in forms: sheets of slightly different tone, joints, the holes of the ties, rain marks that run down in threads
    float y = P.y;
    vec2 q = vec2(s + sd * .37, y) / vec2(1.22, 2.44), c = fract(q), id = floor(q);
    a *= (.84 + .22 * n.r) * (1. + .10 * (mix(h21(id + sd), .5, smoothstep(.2, .7, max(fw.x / 1.22, fw.y / 2.44))) - .5));
    a *= 1. - .10 * smoothstep(.5, .8, g.g) - .07 * (ns(vec2(s, y) * 1.9).b - .5) * fine * 2.;
    a *= 1. - .30 * max(pulse(q.y, 0., .006, fw.y / 2.44), .45 * pulse(q.x, 0., .008, fw.x / 1.22));
    vec2 h = (abs(c - .5) - vec2(.27, .30)) * vec2(1.22, 2.44);
    a *= 1. - .6 * smoothstep(.022, .014, length(h)) * smoothstep(45., 20., d);
    float w1 = smoothstep(.50, .74, ns(vec2(s * .83 + sd * .3, y * .021)).g), w2 = smoothstep(.52, .72, ns(vec2(s * 2.9 + sd, y * .034)).r);
    float run = w1 * (.35 + .65 * w2) * smoothstep(.2, .6, ns(vec2(s * .11 + sd, y * .09)).b + .1);
    a = mix(a, a * vec3(.42, .41, .37), run * .75 * (1. - .6 * abs(N.y)));
    a = mix(a, a * vec3(.50, .46, .38), smoothstep(1.3, .1, y) * (.4 + .6 * g.r));  // splashed foot
    a = mix(a, a * vec3(.55, .62, .40), smoothstep(.6, .8, ns(vec2(s * .2, y * .1)).b) * smoothstep(5., .5, y) * .5);
    a *= 1. - .35 * max(N.y, 0.);  // dust and soot on what faces up
    ao = mix(.6, .9, smoothstep(0., 2., t));
    e = a * mix(LAMP, TUBE, smoothstep(.2, .6, li)) * uNight * li;
  } else if (k == 4) {
    a *= .85 + .22 * n.r;
    a = mix(a, a * vec3(.5, .33, .22), smoothstep(.70, .86, g.g) * .5 * fine * step(li, .3));
    ro = .45;
    me = .15;
  } else if (k == 5) {
    float rib = pulse(s / .46, 0., .12, fw.x / .46);
    a *= (.80 + .30 * n.r) * (1. - .20 * rib);
    a *= 1. - .30 * smoothstep(.45, .85, m.g * .55 + g.r * .45);
    a = mix(a, a * vec3(.62, .55, .47), smoothstep(.55, .8, ns(vec2(s * .4, t * .03)).g) * .55);
    ro = .38;
    f0 = .06;
  } else if (k == 6) {
    a *= 1. - .30 * pulse(t / .16, 0., .3, fw.y / .16);
    a *= .9 + .15 * n.r;
    ao = .62;
    ro = .55;
    // two lines of tubes along the platform
    float on = pulse(s / 1.55, .03, .97, fw.x / 1.55);
    float l = bar(t - 1.9, .16, fw.y) + bar(t - 5.4, .16, fw.y);
    e = TUBE * ((uNight * 2.8 + .8) * l * on + a * uNight * .34 * (exp(-(t - 1.9) * (t - 1.9) * 1.6) + exp(-(t - 5.4) * (t - 5.4) * 1.6))) * step(.01, li);
    li *= .72;
  } else if (k == 7) {
    vec2 c = vec2(s, t) / .6;
    float j = max(pulse(c.x, 0., .012, fw.x / .6), pulse(c.y, 0., .012, fw.y / .6));
    a *= (.92 + .13 * m.r) * (.88 + .2 * mix(h21(floor(c)), .5, smoothstep(.3, .7, fw.x / .6))) * (1. - .45 * j);
    a *= 1. - .16 * smoothstep(.45, .8, ns(vec2(s * .045, t * .5)).g);  // where the queues shuffle
    a *= 1. + (ns(vec2(s, t) * 2.3).b - .5) * .45 * smoothstep(16., 5., d);  // speckled stone
    float ln = smoothstep(.17, .15, abs(t - .85));  // tactile strip
    vec2 dt = fract(vec2(s, t - .7) / .05) - .5;
    a = mix(a, vec3(.70, .46, .04) * (.8 + .3 * smoothstep(.3, .2, length(dt)) * fine), ln);
    a = mix(a, vec3(.55), smoothstep(.04, .02, abs(t - .30)));
    // where to stand: a chevron before every door
    float q = abs((fract(s / 5.4) - .5) * 5.4), y = t - 1.35;
    a = mix(a, vec3(.03, .22, .42), smoothstep(.05, .02, abs(y - q * .5) - .06) * step(q, .7) * step(0., t) * .8);
    ro = .32;
    f0 = .05;
  } else if (k == 8) {
    vec2 c = vec2(s, t) / .8;
    float j = max(pulse(c.x, 0., .010, fw.x / .8), pulse(c.y, 0., .010, fw.y / .8));
    a *= (.93 + .12 * m.r) * (.86 + .28 * mix(h21(floor(c)), .5, smoothstep(.3, .7, fw.x / .8))) * (1. - .6 * j);
    a *= 1. + (ns(vec2(s, t) * 2.1).b - .5) * .45 * smoothstep(16., 5., d);
    a *= 1. - .34 * max(pulse(s / 9.6, 0., .0833, fw.x / 9.6), pulse(t / 9.6, .4167, .5, fw.y / 9.6));  // darker courses
    a = mix(a, vec3(.66, .44, .05), smoothstep(.16, .14, abs(t - 1.4)) * .9);
    ro = .25;
    f0 = .05;
  } else if (k == 9) {
    float j = max(pulse(s / 1.5, 0., .010, fw.x / 1.5), pulse(t / 1.2, 0., .010, fw.y / 1.2));
    a *= (.90 + .16 * n.r) * (1. - .5 * j);
    a = mix(a, a * vec3(.45, .43, .38), clamp(runs(s, 0., sd + 3.), 0., 1.) * .45);
    ro = .42;
    f0 = .05;
  } else if (k == 10) {
    discard;  // drawn by PANE_FS
  } else if (k == 11) {
    e = a * li * 7. * mix(.22, 1., uNight);
    a *= .5;
  } else if (k == 12) {
    vec4 c = dot(vN, uCam - P) > 0. ? texture2D(tSheet, vS) : textureLod(tSheet, vS, 7.) * .7;  // from behind only its colour shows
    a = pow(c.rgb, vec3(2.2)) * .85;
    e = a * li * mix(.35, 2.3, uNight);
    li = 0.;
    ro = .3;
  } else if (k == 13) {
    a = mix(vec3(.23, .15, .10), vec3(.55, .54, .52), step(.5, N.y));
    ro = N.y > .5 ? .22 : .8;
    me = N.y > .5 ? .9 : .1;
  } else if (k == 14) {
    float al, y = t;
    if (sd < .5) {  // stainless balustrade over wires
      float p = abs(fract(s / 1.5) - .5) * 1.5;
      al = max(bar(p, .05, fw.x) * step(y, 1.08), bar(y - 1.06, .06, fw.y));
      for (int i = 0; i < 5; i++) al = max(al, bar(y - .16 - .17 * float(i), .018, fw.y));
    } else if (sd < 1.5) {  // pipe on posts along the parapet
      al = max(bar(abs(fract(s / 2.9) - .5) * 2.9, .055, fw.x), max(bar(y - .42, .055, fw.y), bar(y - .2, .03, fw.y)));
    } else if (sd < 2.5) {  // glass in a steel shoe
      al = max(bar(y - 1.08, .05, fw.y), bar(y - .06, .12, fw.y));
    } else al = max(bar(abs(fract(s / .12) - .5) * .12, .02, fw.x), bar(abs(fract(y / .12) - .5) * .12, .02, fw.y));
    al *= smoothstep(700., 350., d);
    if (al < fract(ign() + .13)) discard;
    me = .5;
    ro = .35;
  } else if (k == 15) {
    float q = fract(t / .18);
    a *= mix(.45, 1.1, mix(smoothstep(0., .8, q), .5, smoothstep(.3, .9, fw.y / .18))) * (.85 + .2 * n.r);
    ro = .5;
  } else if (k == 16) {
    a *= .8 + .3 * m.r;
    a = mix(a, vec3(.70, .47, .04), smoothstep(.07, .05, t));
    ro = .5;
  } else if (k == 17) {
    float p = abs(fract(s / 2.9) - .5) * 2.9, fr = max(bar(p - 1.45, .16, fw.x), max(bar(t - .03, .10, fw.y), bar(t - 1.9, .10, fw.y)));
    if (fr < .5) discard;
    ro = .5;
  } else if (k == 18) {  // milky roof lights: bright by day from below, glowing by night from above
    float up = N.y;
    a *= .8 + .2 * n.r;
    a *= 1. - .5 * pulse(s / 1.38, 0., .04, fw.x / 1.38);
    if (up < 0.) e = a * uSkyCol * .7 + a * uSunCol * max(uSun.y, 0.) * .12;
    else e = a * TUBE * vec3(1., .93, .80) * uNight * 3.6 * (.75 + .5 * m.g);
    ro = .3;
  } else if (k == 20) {
    a *= 1. - .45 * pulse(s / .036, 0., .5, fw.x / .036);
    float wide = 0.9;
    a = mix(a, vec3(.70, .47, .04), max(smoothstep(.035, .03, t), max(smoothstep(.04, .035, s), smoothstep(wide - .04, wide - .035, s))) * fine);
    ro = .42;
    me = .3;
  } else {
    a *= .8 + .3 * n.r;
    ro = .95;
  }
  if (k < 4 || k == 13) {  // the line itself, where it passes through the light of a station
    float q = hall(P, N) * (1. - li);
    ao *= 1. - .45 * q;
    e += a * TUBE * q * (uNight * (.34 + .30 * max(N.y, 0.)) + .10);
  }
  if ((k == 7 || k == 8) && li > .3 && d < 90.) {
    // polished floor: the tubes overhead come back as long soft streaks
    vec3 dx = dFdx(P), dy = dFdy(P), r1 = cross(dy, N), r2 = cross(N, dx), V = (uCam - P) / d, R = reflect(-V, N);
    float det = dot(dx, r1), across = t + dot((r1 * dFdx(t) + r2 * dFdy(t)) / (abs(det) < 1e-9 ? 1e-9 : det), R) * 4.8 / max(R.y, .06);
    float w = .16 + 1.3 * ro, a0 = (across - 1.9) / w, a1 = (across - 5.4) / w;
    e += TUBE * (exp(-a0 * a0) + exp(-a1 * a1)) * (.035 + .55 * pow(1. - max(V.y, 0.), 5.)) * (.12 + uNight) * (.7 + .5 * m.g) * smoothstep(90., 50., d);
  }
  if (uNight > .01 && d < 420. && k < 18 && k != 11 && k != 12) {
    e += a * uNight * trains(P, N);
#ifdef STREET
    e += a * uNight * road(P, N);
#endif
  }
  // rain: darker and shiner wherever the sky reaches
  float wet = uWet * (k < 4 ? .12 + .88 * max(N.y, 0.) : .3 + .7 * max(N.y, 0.)) * (1. - smoothstep(.2, .5, li)) * float(k != 1 && k != 6 && k != 11 && k != 12);
#ifndef WLOD  // where the light model wets things by itself this is not needed
  a *= 1. - .38 * wet * step(.3, ro);
  ro = mix(ro, .16, wet * .75);
#endif
  if (k > 3) {
    ao *= mix(1., .34, li);  // under a roof the sky counts for less, and what comes in is no longer blue
    e += a * li * (1. - uNight) * dot(uSkyCol + uGndCol, vec3(.30));
    // on the floors the light lies in long pools under the lines of tubes
    float pool = k == 7 || k == 8 ? .62 + .42 * (exp(-(t - 1.9) * (t - 1.9) * .35) + exp(-(t - 5.4) * (t - 5.4) * .35)) : k == 1 ? 1. : .72 + .28 * abs(N.y);
    e += a * TUBE * li * pool * (uNight * .62 + (1. - uNight) * .30);
  }
  vec2 cs = d < 420. && P.y > 8. ? carShade(P) : vec2(1.);
  vec3 c = lit(a, N, P, ro, me, f0, ao * cs.y) + e;
  float nl = dot(N, uSun);
  if (cs.x < 1. && nl > 0.) c = max(c - a * (1. - me) * uSunCol * nl * (1. - cs.x) * shadow(P, N) * cloudSh(P.xz), c * .08);
  gl_FragColor = vec4(c, 1.);
}
`;
// For Windows (see WIN in shade/common.js): the same kinds, told apart by numbers alone, so that one grid and one call of lit() serve all
const RAIL_SLIM = `void main() {
  vec3 P = vP, N = normalize(vN), a = vC.rgb, e = vec3(0.), V = uCam - P;
  float d = length(V), li = vC.a, sd = vKd.y, s = vS.x, t = vS.y;
  V /= d;
  float side = dot(vN, V);
  if (dot(N, V) < 0.) N = -N;
  vec2 fw = vec2(length(vec2(dFdx(s), dFdy(s))), length(vec2(dFdx(t), dFdy(t)))) + 1e-4;
  int k = int(vKd.x + .5);
  vec4 n = ns(vec2(P.x + P.z * .8, P.y * 1.3) * .043), m = ns(P.xz * .13), g = ns(vec2(s, t) * .31 + sd * .17),
       w1 = ns(k == 3 ? vec2(s * .83 + sd * .3, P.y * .021) : vec2(s * .33 + sd * .37, (k == 9 ? 0. : t) * .012 + sd * .11)), sh = texture2D(tSheet, vS);
  float fine = 1. - smoothstep(60., 200., d), ro = .82, me = 0., f0 = .04, ao = 1., al = 1.;
  bool gone = d > 200. && (k == 5 && N.y < -.05 || k == 6 && N.y > .05) || k == 10;
  // each kind names its joints and stains first: a grid of cells, how wide and dark its joints are, how much one cell differs from the next
  vec2 cell = vec2(1.), gap = vec2(0.), tone = vec2(.80, .30), dark = vec2(.5);
  float vary = 0., stain = 0., run = smoothstep(.50, .74, w1.g);
  vec3 soil = vec3(.42, .41, .37);
  if (k == 0) {
    cell = vec2(2.9, 1e3); gap.x = .010; vary = .2; stain = .16;
    run *= .85 * exp(-t * .4);
    soil = vec3(.36, .35, .31);
    a *= (1. - .8 * smoothstep(.09, .03, s)) * mix(1., .62, smoothstep(.10, .0, t)) * (1. - .45 * smoothstep(.05 + fw.y, .02, abs(t - 1.62)));  // gap over a pier, blackened lip, line under the edge panel
    ao = .92;
  } else if (k == 1) {
    cell = vec2(2.9, 1e3); gap.x = .010; vary = .2; stain = .16;
    run *= .7;
    soil = vec3(.55, .52, .44);
    ao = .55;
    float ds = (fract(s / 14.) - .5) * 14.;
    e = a * LAMP * uNight * (1.15 * exp(-(ds * ds / 5. + t * t / 3.)) + .17);
  } else if (k == 2) {  // slab with a drain along the middle, plinths under the rails, base plates every 68 cm, dust of wheels and brakes
    float x = abs(t), y = x - .7175;
    run = 0.; stain = .16; tone = vec2(.86, .20);
    a *= mix(vec3(1.), vec3(.60, .47, .36), .62 * exp(-y * y * 9.) * (.7 + .6 * n.g)) * (1. + .16 * smoothstep(.31, .29, abs(y)));
    a = mix(a, vec3(.060, .048, .040), pulse(s / .68, .33, .67, fw.x / .68) * smoothstep(.175, .165, abs(y)) * .9);
    a *= 1. - .68 * smoothstep(.10, .085, x);
    ao = .85;
    ro = .92;
  } else if (k == 3) {  // cast in forms: sheets of slightly different tone, joints, rain marks that run down in threads
    cell = vec2(1.22, 2.44); gap = vec2(.008, .006); dark = vec2(.14, .30); vary = .10; stain = .10; tone = vec2(.84, .22);
    run *= .65 * (1. - .6 * abs(N.y));
    a *= mix(vec3(1.), vec3(.50, .46, .38), smoothstep(1.3, .1, P.y) * (.4 + .6 * g.r)) * (1. - .35 * max(N.y, 0.));
    ao = mix(.6, .9, smoothstep(0., 2., t));
    e = a * mix(LAMP, TUBE, smoothstep(.2, .6, li)) * uNight * li;
  } else if (k == 4) {
    run = smoothstep(.70, .86, g.g) * .5 * fine * step(li, .3);
    soil = vec3(.5, .33, .22);
    tone = vec2(.85, .22); ro = .45;
    me = .15;
  } else if (k == 5) {
    cell.x = .46; gap.x = .12; dark.x = .2; stain = .3;
    run *= .5; soil = vec3(.62, .55, .47);
    ro = .38;
    f0 = .06;
  } else if (k == 6) {  // two lines of tubes along the platform
    cell.y = .16; gap.y = .3; dark.y = .3; run = 0.; tone = vec2(.9, .15);
    ao = .62;
    ro = .55;
    float l = bar(t - 1.9, .16, fw.y) + bar(t - 5.4, .16, fw.y);
    e = TUBE * ((uNight * 2.8 + .8) * l * .95 + a * uNight * .34 * (exp(-(t - 1.9) * (t - 1.9) * 1.6) + exp(-(t - 5.4) * (t - 5.4) * 1.6))) * step(.01, li);
    li *= .72;
  } else if (k == 7 || k == 8) {
    cell = vec2(k == 7 ? .6 : .8); gap = vec2(.012); vary = .24; run *= k == 7 ? .25 : 0.; tone = vec2(.92, .13);
    ro = k == 7 ? .32 : .25;
    f0 = .05;
  } else if (k == 9) {
    cell = vec2(1.5, 1.2); gap = vec2(.01); run *= .45; tone = vec2(.90, .16);
    ro = .42;
    f0 = .05;
  } else if (k == 11) {
    run = 0.; tone = vec2(1., 0.);
    e = a * li * 7. * mix(.22, 1., uNight);
    a *= .5;
  } else if (k == 12) {
    run = 0.; tone = vec2(1., 0.);
    a = pow(side > 0. ? sh.rgb : textureLod(tSheet, vS, 7.).rgb * .7, vec3(2.2)) * .85;  // from behind only its colour shows
    e = a * li * mix(.35, 2.3, uNight);
    li = 0.;
    ro = .3;
  } else if (k == 13) {
    run = 0.; tone = vec2(1., 0.);
    a = N.y > .5 ? vec3(.55, .54, .52) : vec3(.23, .15, .10);
    ro = N.y > .5 ? .22 : .8;
    me = N.y > .5 ? .9 : .1;
  } else if (k == 14) {
    // posts or mesh, and what lies along them: at .97, 1.06 or .42 above the floor, wires below
    float each_ = sd < .5 ? 1.5 : sd < 1.5 ? 2.9 : .12, y = t;
    al = sd > 1.5 && sd < 2.5 ? 0. : bar(abs(fract(s / each_) - .5) * each_, sd < 2.5 ? .052 : .02, fw.x) * step(y, 1.08);
    al = max(al, sd < .5 ? max(bar(y - 1.06, .06, fw.y), bar((fract((y - .075) / .17) - .5) * .17, .018, fw.y) * step(y, .93))
                 : sd < 1.5 ? max(bar(y - .42, .055, fw.y), bar(y - .2, .03, fw.y))
                 : sd < 2.5 ? max(bar(y - 1.08, .05, fw.y), bar(y - .06, .12, fw.y)) : bar(abs(fract(y / .12) - .5) * .12, .02, fw.y));
    al *= smoothstep(700., 350., d);
    run = 0.; tone = vec2(1., 0.);
    me = .5;
    ro = .35;
  } else if (k == 15) {
    a *= mix(.45, 1.1, mix(smoothstep(0., .8, fract(t / .18)), .5, smoothstep(.3, .9, fw.y / .18)));
    run = 0.; tone = vec2(.85, .2);
    ro = .5;
  } else if (k == 16) {
    run = 0.;
    ro = .5;
  } else if (k == 17) {
    float p = abs(fract(s / 2.9) - .5) * 2.9;
    al = max(bar(p - 1.45, .16, fw.x), max(bar(t - .03, .10, fw.y), bar(t - 1.9, .10, fw.y)));
    run = 0.; tone = vec2(1., 0.);
    ro = .5;
  } else if (k == 18) {  // milky roof lights: bright by day from below, glowing by night from above
    cell.x = 1.38; gap.x = .04; run = 0.; tone = vec2(.8, .2);
    e = N.y < 0. ? a * .85 * (uSkyCol * .7 + uSunCol * max(uSun.y, 0.) * .12) : a * .85 * TUBE * vec3(1., .93, .80) * uNight * 3.6 * (.75 + .5 * m.g);
    ro = .3;
  } else if (k == 20) {
    cell.x = .036; gap.x = .5; dark.x = .45; run = 0.; tone = vec2(1., 0.);
    ro = .42;
    me = .3;
  } else {
    run = 0.;
    ro = .95;
  }
  gone = gone || k == 14 && al < fract(ign() + .13) || k == 17 && al < .5;
  if (gone) discard;
  vec2 q = vec2(s, t) / cell, w = fw / cell;
  a *= (tone.x + tone.y * mix(n.r, m.r, step(6.5, vKd.x) * step(vKd.x, 8.5))) * (1. + vary * (mix(h21(floor(q) + sd), .5, smoothstep(.3, .8, w.x)) - .5)) *
       (1. - dark.x * pulse(q.x, 0., gap.x, w.x)) * (1. - dark.y * pulse(q.y, 0., gap.y, w.y)) * (1. - stain * smoothstep(.55, .85, g.g)) * mix(vec3(1.), soil, clamp(run, 0., 1.));
  // yellow and white lines on floors and steps
  float line = k == 7 ? smoothstep(.17, .15, abs(t - .85)) : k == 8 ? smoothstep(.16, .14, abs(t - 1.4)) * .9 : k == 16 ? smoothstep(.07, .05, t)
               : k == 20 ? max(smoothstep(.035, .03, t), max(smoothstep(.04, .035, s), smoothstep(.86, .865, s))) * fine : 0.;
  a = mix(a, vec3(.68, .45, .045), line);
  if (k == 7) a = mix(a, vec3(.55), smoothstep(.04, .02, abs(t - .30)));
  if (k < 4 || k == 13) {  // the line itself, where it passes through the light of a station
    float h = hall(P, N) * (1. - li);
    ao *= 1. - .45 * h;
    e += a * TUBE * h * (uNight * (.34 + .30 * max(N.y, 0.)) + .10);
  }
  float pool = k == 7 || k == 8 ? exp(-(t - 1.9) * (t - 1.9) * .35) + exp(-(t - 5.4) * (t - 5.4) * .35) : 0.;
  if (k < 18 && k != 11 && k != 12) {
    e += a * uNight * trains(P, N) * smoothstep(420., 380., d);
#ifdef STREET
    e += a * uNight * road(P, N);
#endif
  }
  if (k > 3) {
    ao *= mix(1., .34, li);  // under a roof the sky counts for less, and what comes in is no longer blue
    e += a * li * (1. - uNight) * dot(uSkyCol + uGndCol, vec3(.30));
    // on the floors the light lies in long pools under the lines of tubes, and comes back from the polish
    e += a * TUBE * li * (k == 7 || k == 8 ? .62 + .42 * pool : .72 + .28 * abs(N.y)) * (uNight * .62 + (1. - uNight) * .30);
    e += TUBE * pool * step(.3, li) * (.02 + .25 * pow(1. - max(V.y, 0.), 5.)) * (.12 + uNight) * smoothstep(90., 50., d);
  }
  vec2 cs = d < 420. && P.y > 8. ? carShade(P) : vec2(1.);
  gVis = mix(1., cs.x, .92);
  gl_FragColor = vec4(lit(a, N, P, ro, me, f0, ao * cs.y) + e, 1.);
}
`;
export const RAIL_FS = RAIL_LIB + RAIL_PARTS + (WIN ? RAIL_SLIM : RAIL_FULL);

export const PANE_FS =
  RAIL_LIB +
  `
varying vec3 vP, vN;
varying vec2 vS;
varying vec4 vC;
flat varying vec2 vKd;
void main() {
  vec3 N = normalize(vN);
  float d = length(uCam - vP), s = vS.x, t = vS.y, px = length(vec2(dFdx(t), dFdy(t))) + 1e-4;
  int k = int(vKd.x + .5);
  if (dot(N, uCam - vP) < 0.) N = -N;
  float cut = 1.;
  if (k == 14) {
    cut = smoothstep(.10, .10 + px, t) * smoothstep(1.06, 1.06 - px, t);
    // butt joints between the sheets
    cut *= 1. - .6 * bar(abs(fract(s / 1.5) - .5) * 1.5 - .75, .02, length(vec2(dFdx(s), dFdy(s))) + 1e-4);
  }
  float dirt = ns(vec2(s * .21 + vKd.y, t * .4)).g * smoothstep(1.4, .0, t) * 1.2 + smoothstep(.55, .8, ns(vec2(s, t) * .13 + vKd.y).r) * .6;
  vec4 c = sheet(vP, N, d, dirt, vC.a, k == 17 ? vec3(.62, .72, .70) : vec3(.86, .92, .90)) * cut;
  gl_FragColor = c;
}
`;
