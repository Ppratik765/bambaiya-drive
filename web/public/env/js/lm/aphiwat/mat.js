// Surfaces of the station and its yard. One shader for everything; M names the surfaces. Patterns are filtered and fade with distance.
import * as THREE from 'three';
import { mat, moving } from '../../engine.js';
import { COMMON } from '../../glsl.js';
import { Mk as Kit, rgb } from '../oldtown/mk.js';
import { MASTS, MAST_H, O, ANG, END, PLATFORMS, world } from './plan.js';
export { rgb };
export const M = {
  concrete: 0, // panel.x: metres between joints, 0 none
  roof: 1, // standing seams: panel.x their pitch (u runs across them), panel.y length of a sheet
  glass: 2, // curtain wall; panel: width of a pane, height of a storey; second colour: light inside
  strip: 3, // glazing between the shells: panel.x width of a pane
  paving: 4, // panel: size of the slabs
  track: 5, // u: metres from the middle of the track, v along it; panel.x: 1 where the ballast has ragged edges
  platform: 6, // u across, panel.x: its width
  paint: 7, // white steel and aluminium; panel: size of the sheets, 0 none
  lamp: 8, // panel.x: strength by day, panel.y: strength by night
  sheet: 9, // corrugated iron; panel.x: metres between frames; second colour: rust
  room: 10, // opening with a lit hall behind; panel: width of a bay, height
  green: 11,
  dial: 12, // clock, u and v from -1 to 1
  board: 13, // departures
  body: 14, // side of a train: u along it from its middle, v above the rail; panel.x: half its length, panel.y: 1 for an end wall
  text: 15, // lettering from the sheet below
  rail: 16,
  dark: 17,
  ribbed: 18, // containers and wagon sides: panel.x pitch of the ribs
  gravel: 19,
  slab: 20, // bare viaduct: u along, v from its middle; panel.x: half its width. Rows of low blocks wait for rails
  top: 21, // roof of a vehicle, u along it: clean on trains, sooty and rusty on old coaches and goods wagons
  rake: 22, // a row of wagons far off: u along it, v 0 at the side's foot and 1 at its top; panel.x: length of one; second colour: seeds
  grid: 23, // large slabs with grass between them; panel: their pitch
}; // prettier-ignore
// The kit of the old town with one thing more: `dim`, how much of the sky a surface sees. What lies below 1 is lit by lamps, day and night.
export class Mk extends Kit {
  dim = 1;
  shade(d) {
    this.dim = d;
    return this;
  }
  v(...a) {
    const i = super.v(...a);
    this.d[i * 4 + 3] = this.dim * 255;
    return i;
  }
}
export const model = (f) => {
  const b = new Mk();
  f(b);
  return b.geo();
};
const v = (x) => ({ value: x });
export const tText = v(null),
  uHour = v(9);
const VS = `
attribute vec4 aN, aC, aD, aW;
#ifdef INST
attribute vec4 iA, iB, iC;  // place and turn; size and kind; tint and seed
#endif
varying vec3 vP, vN;
varying vec4 vC, vD;
varying vec2 vW;
flat varying vec4 vE;  // panel size, surface, seed
flat varying float vK;
void main() {
  vec3 p = position, n = normalize(aN.xyz);
  vC = vec4(aC.rgb * aC.rgb, aC.a * 1.5);
  vD = vec4(aD.rgb * aD.rgb, aD.a);
  vW = aW.xy;
  vE = vec4(aW.zw, aN.w, .37);
  vK = 0.;
#ifdef INST
  float q = cos(iA.w), r = sin(iA.w);
  p *= iB.xyz;
  n = normalize(n / max(abs(iB.xyz), vec3(1e-4)));
  p = vec3(p.x * q + p.z * r, p.y, -p.x * r + p.z * q) + iA.xyz;
  n = vec3(n.x * q + n.z * r, n.y, -n.x * r + n.z * q);
  if (min(aC.r, min(aC.g, aC.b)) > .998) vC.rgb = iC.rgb;
  if (min(aD.r, min(aD.g, aD.b)) > .998) vD.rgb = iC.rgb;
  vE.w = iC.w;
  vK = mod(iB.w, 16.);
  if (iB.w > 15.5) vD.a = .45;  // copies that stand under the roof
#endif
  vP = p;
  vN = n;
  gl_Position = projectionMatrix * viewMatrix * vec4(p, 1.);
}
`;
const TIMES = [
  ['เวลา  Time', 'ปลายทาง', 'Destination', 'ชาน.', 'หมายเหตุ'],
  ['08:45', 'พิษณุโลก', 'Phitsanulok', '5', 'ตรงเวลา'],
  ['09:05', 'เชียงใหม่', 'Chiang Mai', '2', 'ตรงเวลา'],
  ['10:35', 'อุบลราชธานี', 'Ubon Ratchathani', '7', 'ตรงเวลา'],
  ['13:10', 'หาดใหญ่', 'Hat Yai', '11', 'ช้า 10 น.'],
  ['15:20', 'หนองคาย', 'Nong Khai', '8', 'ตรงเวลา'],
  ['17:05', 'สุราษฎร์ธานี', 'Surat Thani', '12', 'ตรงเวลา'],
  ['18:10', 'เด่นชัย', 'Den Chai', '4', 'ตรงเวลา'],
  ['19:30', 'ขอนแก่น', 'Khon Kaen', '9', 'ตรงเวลา'],
]; // prettier-ignore
const PAGE = 984,
  SHEET_H = PAGE + TIMES.length * 48;
const f3 = (x) => x.toFixed(3);
const FS = `
uniform sampler2D tText;
uniform vec4 uBand;  // near models are solid up to x and gone at y; their far stand-ins appear between z and w
uniform vec2 uRakes; // rows of wagons as plain bars appear between these distances
const vec3 ALONG = vec3(${f3(Math.cos(ANG))}, 0., ${f3(-Math.sin(ANG))}), ACROSS = vec3(${f3(Math.sin(ANG))}, 0., ${f3(Math.cos(ANG))});
// place in the station's own measure: along the hall, to its right
vec2 hall(vec3 P) { P -= vec3(${O[0]}., 0., ${-O[1]}.); return vec2(dot(P, ALONG), dot(P, ACROSS)); }
// rows of tubes over the lower platforms, see inside.js: metres to the nearest, and whether one hangs at this length
const float TUBES[${PLATFORMS.length * 2}] = float[${PLATFORMS.length * 2}](${PLATFORMS.flatMap(([p, q]) => [f3(p + 2.2), f3(q - 2.2)])});
vec2 lamps_(vec2 w) {
  float r = 1e3, s = mod(w.x + ${f3(END)}, 13.55);
  for (int i = 0; i < ${PLATFORMS.length * 2}; i++) r = min(r, abs(w.y - TUBES[i]));
  return vec2(r, smoothstep(1.8, 2.6, s) * smoothstep(11.8, 11., s));
}
const vec3 MAST[${MASTS.length}] = vec3[${MASTS.length}](${MASTS.map(([a, b]) => world(a, b))
  .map(([x, y]) => `vec3(${f3(x)}, ${f3(MAST_H)}, ${f3(-y)})`)
  .join(', ')});
uniform float uHour;
varying vec3 vP, vN;
varying vec4 vC, vD;
varying vec2 vW;
flat varying vec4 vE;
flat varying float vK;
const vec3 WARM = vec3(1., .74, .44), COOL = vec3(1., .93, .82);
float cut(float x, float a, float b, float w) { return clamp((x - a) / w + .5, 0., 1.) * clamp((b - x) / w + .5, 0., 1.); }
float hand(vec2 p, float a, float l, float w, float px) {  // clock hand: angle clockwise from twelve
  vec2 d = vec2(sin(a), cos(a));
  float t = dot(p, d), s = abs(p.x * d.y - p.y * d.x);
  return cut(t, -.12, l, px) * clamp((w * (1. - .5 * t / l) - s) / px + .5, 0., 1.);
}
// What one sees of the great hall through its glass: a row of white columns not far behind it, and further in the storeys with shops, name boards,
// lamps and the lit edges of their floors, up to the dim ribs under the roof. w: place on the wall, r: way of the eye's line for one metre inwards
vec3 within(vec2 w, vec2 r, vec2 fw, vec3 lamp) {
  vec2 h = w + r * 21., k = w + r * 6.;
  float y = (h.y - 8.6) / 5.8, l = floor(y), q = y - l, wx = fw.x / 7.2, wy = fw.y / 5.8, far = smoothstep(.25, .8, wx);
  vec2 id = vec2(floor(h.x / 7.2), l);
  float z = mix(h21(id + 3.), .5, far), c = h21(id + 11.);
  vec3 hue = mix(lamp, c < .30 ? vec3(.80, .90, 1.) : c < .38 ? vec3(1., .62, .42) : c < .44 ? vec3(.62, .92, .78) : lamp, .5 * (1. - far));
  // each shop is broken up by its shelves, posts and posters
  float bits = mix(h21(floor(vec2(h.x / (.9 + 1.7 * z), q * 7.)) + id * 7.) * .6 + .4 * h11(floor(h.x / .45) + id.x), .5, smoothstep(.2, .7, max(fw.x / 1.2, wy * 7.)));
  vec3 e = lamp * .11;
  e = mix(e, hue * (.10 + .95 * z * z) * (.65 + .7 * bits), cut(q, .04, .54, wy) * pulse(h.x / 7.2, .05, .95, wx));
  e += hue * .9 * mix(step(.45, z), .5, far) * cut(q, .60, .70, wy) * pulse(h.x / 7.2, .22, .78, wx);
  e = mix(e, lamp * .42, cut(q, .87, .98, wy));
  e += COOL * 1.7 * cut(q, .77, .81, wy) * pulse(h.x / 2.4, .2, .8, fw.x / 2.4);
  vec3 roof = lamp * (.09 + .16 * pulse(h.x / 6.4, .42, .58, fw.x / 6.4)) + COOL * 1.5 * pulse(h.y / 2.9, .43, .53, fw.y / 2.9) * pulse(h.x / 6.4, .08, .36, fw.x / 6.4);
  e = mix(e, roof, smoothstep(23.5, 28., h.y));
  float col = pulse(k.x / 13.5, .472, .528, fw.x / 13.5);
  return mix(e, lamp * (.22 + .85 * exp(-max(k.y - 9., 0.) / 9.)), col * .92);
}
// The ground floor: counters, lifts and shops along a wall 15 m in, a floor that mirrors them, round columns, and people passing between
vec3 ground(vec2 w, vec2 r, vec2 fw, vec3 lamp) {
  vec2 h = w + r * 15., k = w + r * 4.5;
  float fl = clamp(-w.y / min(r.y, -1e-4), 0., 15.), wx = fw.x / 4.5, far = smoothstep(.25, .8, wx);  // metres in to the floor
  bool low = h.y < 0.;
  float hx = low ? w.x + r.x * fl : h.x, y = low ? 0. : h.y, id = floor(h.x / 4.5), z = mix(h11(id + 40.), .5, far), c = h11(id * 3.1 + 7.);
  vec3 hue = mix(lamp, c < .3 ? vec3(.78, .90, 1.) : c < .45 ? vec3(1., .60, .38) : lamp, .6 * (1. - far));
  float bits = mix(h21(floor(vec2(h.x / (.8 + 1.4 * z), y / .42)) + 3.) * .6 + .4 * h11(floor(h.x / .38)), .5, smoothstep(.2, .7, max(fw.x / .9, fw.y / .42)));
  vec3 e = lamp * .26;
  e = mix(e, hue * (.12 + .9 * z) * (.6 + .75 * bits), cut(y, .1, 2.9, fw.y) * pulse(h.x / 4.5, .06, .94, wx));
  e += hue * 1.2 * step(.3, z) * cut(y, 3.1, 3.7, fw.y) * pulse(h.x / 4.5, .15, .85, wx);
  e += COOL * 1.5 * pulse(h.x / 3., .3, .7, fw.x / 3.) * cut(h.y, 6.1, 6.35, fw.y);
  if (low) e = lamp * mix(.30, .16, fl / 15.) * (.8 + .4 * h11(floor(hx / 1.2) + floor(fl / 1.2) * 7.));
  // people, one or none to every three metres, two depths
  for (int i = 0; i < 2; i++) {
    float D = i == 0 ? 5.5 : 9.5, v = (i == 0 ? .7 : -.55);
    vec2 g = w + r * D;
    float x = g.x + uTime * v, n = floor(x / 3.1), o = h11(n * 1.7 + float(i) * 31.), b = (fract(x / 3.1) - .3 - .4 * o) * 3.1, tall = 1.52 + .25 * o;
    float half_ = g.y < .82 ? .07 + .10 * g.y : g.y < tall - .42 ? .20 : .20 - .5 * (g.y - tall + .42);
    float man = cut(b, -half_, half_, fw.x) * cut(g.y, 0., tall - .16, fw.y) + clamp((.115 - length(vec2(b, g.y - tall + .11))) / fw.x + .5, 0., 1.);
    e = mix(e, (g.y > .85 ? .03 + .30 * vec3(h11(n + 5.), h11(n + 6.), h11(n + 7.)) : vec3(.035, .035, .045)) * lamp, min(man, 1.) * step(.45, h11(n * 2.3 + 1.)) * .92);
  }
  float col = pulse(k.x / 9., .468, .532, fw.x / 9.);
  return mix(e, lamp * .55, col * .9);
}
void main() {
  float d = length(uCam - vP);
  if (int(vE.z + .5) == 22 && ign() >= smoothstep(uRakes.x, uRakes.y, d)) discard;
  if (uBand.y > 0. || uBand.w > 0.) {
    float g = ign();
    if (uBand.y > 0. && g < smoothstep(uBand.x, uBand.y, d)) discard;
    if (uBand.w > 0. && g >= smoothstep(uBand.z, uBand.w, d)) discard;
  }
  vec3 N = normalize(vN), V = (uCam - vP) / d;
  int m = int(vE.z + .5);
  bool under = false;
  if (dot(N, V) < 0.) {
    under = m == 1 && N.y > .05;
    N = -N;
  }
  vec3 a = vC.rgb, e = vec3(0.);
  vec2 S = vE.xy, fw = vec2(length(vec2(dFdx(vW.x), dFdy(vW.x))), length(vec2(dFdx(vW.y), dFdy(vW.y)))) + 1e-5;
  float ro = .8, me = 0., f0 = .04, ao = vD.a * vD.a, seed = vE.w;
  bool flatly = abs(N.y) > .7;
  vec2 side = flatly ? vP.xz : vec2((vP.x * -N.z + vP.z * N.x) / max(length(N.xz), .3), vP.y);
  vec4 n = ns(side * .047 + vP.zx * .013), g = ns(side * .41);
  vec2 place = hall(vP);
  bool inside = vD.a < .7 && vP.y > 9.2 && vP.y < 15.66 && abs(place.x) < ${f3(END)} && place.y > -97.1 && place.y < 47.1;  // on the platforms of the lower level
  float nr = 1. - smoothstep(60., 260., d);
  if (m == 0) {  // concrete, cast in lengths; rain leaves dark runs below the edges
    a *= (.80 + .28 * n.r) * (.90 + .18 * g.g);
    if (S.x > 0.) a *= 1. - .35 * pulse(vW.x / S.x, 0., .05 / S.x, fw.x / S.x);
    if (!flatly) a *= 1. - .42 * smoothstep(.50, .78, ns(vec2(side.x * .23, side.y * .025)).r);
    else a = mix(a, a * vec3(.55, .54, .50), .7 * smoothstep(.55, .80, n.g * .6 + g.r * .4));
    a *= mix(1., .86 + .28 * ns(side * 2.9).g, 1. - smoothstep(12., 60., d));
    ro = .86;
  } else if (m == 1) {
    if (under) {  // from below: white boards on purlins, with rows of tubes between them
      float q = vW.y / 3., b = pulse(q, 0., .05, fw.y / 3.);
      a = vec3(.62, .63, .63) * (1. - .45 * b) * (1. - .16 * pulse(vW.x / 1.2, 0., .04, fw.x / 1.2));
      float tube = pulse(vW.y / 12. + .5, 0., .03, fw.y / 12.) * pulse(vW.x / 5.25, .2, .8, fw.x / 5.25);
      e = COOL * tube * (1. + 1.6 * uNight);
      ao = .45;
    } else {
      float w = fw.x / S.x, k = 1. - smoothstep(.25, .7, w), l = vW.y / S.y;
      vec2 id = vec2(floor(vW.x / S.x), floor(l + .5 * h11(floor(vW.x / S.x))));
      a *= mix(1., .975 + .04 * h21(id), k) * (.94 + .09 * n.r);
      a *= 1. - .30 * k * pulse(vW.x / S.x, 0., .07, w) - .08 * pulse(l, 0., .06 / S.y, fw.y / S.y);
      // dust washed down between the seams
      a *= 1. - .08 * smoothstep(.50, .80, ns(vec2(vW.x * .11, vW.y * .013)).g);
      N = normalize(N + vec3(g.r - .5, 0., g.b - .5) * .03 * nr);
      ro = .46;
      f0 = .05;
    }
  } else if (m == 2 || m == 3) {
    vec2 q = m == 2 ? vW / S : vec2(vW.x / S.x, vW.y / 1.35), w = m == 2 ? fw / S : fw / vec2(S.x, 1.35);
    float fr = m == 2 ? max(pulse(q.x + .5, .5 - .055 / S.x, .5 + .055 / S.x, w.x), pulse(q.y + .5, .47, .53, w.y)) : max(pulse(q.x + .5, .47, .53, w.x), pulse(q.y, 0., .12, w.y) * .8);
    // a hall lies behind the glass: its storeys and lamps move against the frames as the eye goes by
    float hall_ = m == 2 ? step(4., S.y) : 0., deep = m == 2 ? 2.5 : 5., nz = max(dot(V, N), .12);
    vec3 U = normalize(vec3(-N.z, 0., N.x) + vec3(1e-5, 0., 0.));
    float rx = dot(-V, U) * (dot(dFdx(vP), U) * dFdx(vW.x) + dot(dFdy(vP), U) * dFdy(vW.x) < 0. ? -1. : 1.);
    vec2 h = vW + vec2(rx, -V.y) / nz * deep;
    float st = m == 2 ? S.y : 4., wx = fw.x / 13.5;
    float z = mix(h21(floor(vec2(h.x / 13.5, h.y / st)) + 3.), .5, smoothstep(.3, .8, wx));
    float lamps = pulse(h.y / st, .80, .90, max(fw.y / st, .02)) * (.2 + .8 * pulse(h.x / 4.5, .12, .88, fw.x / 4.5)) * (.35 + 1.1 * z);
    float post = pulse(h.x / 13.5, .47, .53, max(wx, .004));
    vec3 in_ = vD.rgb * (m == 2 ? .30 + 1.2 * lamps : .30 + 2.2 * lamps) * (.75 + .5 * z) * (1. - .55 * post);
    if (hall_ > .5) in_ = vP.y < 7.6 ? ground(vec2(vW.x, vP.y - .3), vec2(rx, -V.y) / nz, fw, vD.rgb) : within(vec2(vW.x, vP.y), vec2(rx, -V.y) / nz, fw, vD.rgb);
    e = in_ * (uNight * 1.35 + .05) * (1. - .75 * fr);
    vec3 tint = a * (.85 + .3 * mix(h21(floor(q)), .5, smoothstep(.3, .8, max(w.x, w.y))));
    a = mix(tint, vec3(.60, .62, .63), fr);
    ro = mix(.05, .4, fr);
    f0 = mix(m == 2 ? .10 : .08, .04, fr);
    N = normalize(N + (vec3(h22(floor(q)), .5).xzy - .5) * .012 * (1. - smoothstep(.3, .8, max(w.x, w.y))));
  } else if (m == 4) {
    vec2 q = vW / S, w = fw / S;
    float k = 1. - smoothstep(.2, .6, max(w.x, w.y));
    a = mix(a, vD.rgb, step(.72, h21(floor(q) + 9.)) * k * .5 + .14 * (1. - k));
    a *= mix(1., .88 + .24 * h21(floor(q)), k) * (.80 + .34 * n.r) * (.90 + .18 * g.g);
    a *= 1. - .38 * max(pulse(q.x, 0., .02 / S.x, w.x), pulse(q.y, 0., .02 / S.y, w.y));
    a = mix(a, vec3(.12, .11, .10), .25 * smoothstep(.6, .85, n.b));
    ro = .55;
  } else if (m == 5) {  // metre gauge on ballast
    float x = abs(vW.x), s = vW.y / .62, w = fw.y / .62;
    vec4 b = ns(vP.xz * 1.9);
    if (S.x > .5) {  // on the ground: ballast that thins out into trodden earth, a few weeds in it
      if (x > 4.6 - 2.1 * smoothstep(.40, .62, ns(vP.xz * .037).r * .5 + b.r * .5) - .5 * ign()) discard;
      float out_ = smoothstep(1.1, 1.6, x + b.g * .4 - .2), dirt = ns(vP.xz * .029).g;
      a = mix(a, mix(vec3(.088, .074, .064), vec3(.140, .112, .088), smoothstep(.40, .66, dirt)) * (.75 + .5 * g.r), out_);
      a = mix(a, vec3(.030, .026, .024), .55 * smoothstep(.58, .74, ns(vP.xz * .061 + .3).a * .7 + g.b * .3));  // oil and coal dust
      a = mix(a, vec3(.055, .078, .026) * (.6 + .9 * b.b), .85 * out_ * smoothstep(.60, .72, ns(vP.xz * .083).b * .6 + b.b * .4));
    }
    a *= (.55 + .9 * mix(b.g, .5, smoothstep(.05, .3, max(fw.x, fw.y)))) * (.78 + .4 * n.r);
    a = mix(a, a * vec3(.62, .46, .34), .55 * cut(x, 0., 1.1, .5));  // rust and oil between the rails
    a = mix(a, vec3(.185, .172, .152) * (.7 + .5 * h11(floor(s))), pulse(s, 0., .36, w) * cut(x, -1., 1., fw.x));
    float r = cut(x, .485, .565, fw.x);
    a = mix(a, vec3(.42, .40, .38), r);
    ro = mix(.9, .3, r);
    me = .7 * r;
  } else if (m == 6) {
    float x = min(vW.x, S.x - vW.x), y = cut(x, .75, 1.10, fw.x), stud = pulse(vW.y / .06, .2, .8, fw.y / .06) * pulse(vW.x / .06, .2, .8, fw.x / .06);
    vec2 q = vW / .6, w = fw / .6;
    a *= (.82 + .3 * n.r) * (1. - .22 * max(pulse(q.x, 0., .03, w.x), pulse(q.y, 0., .03, w.y)));
    a = mix(a, vec3(.62, .40, .03) * (.75 + .35 * stud), y);
    a = mix(a, vec3(.62), cut(x, .0, .12, fw.x));
    ro = mix(.28, .7, y);
    // polished: the lamps overhead lie in the floor as long streaks
    if (inside) {
      vec3 R = reflect(-V, normalize(N + vec3(g.r - .5, 0., g.b - .5) * .004));
      float up = (15.42 - vP.y) / max(R.y, .02), wide = .10 + .010 * up;
      vec2 q2 = place + up * vec2(dot(R, ALONG), dot(R, ACROSS)), l = lamps_(q2);
      e += COOL * (1. - y) * l.y * exp(-l.x * l.x / (wide * wide)) * .1 / wide * (.05 + .95 * pow(1. - max(dot(N, V), 0.), 5.)) * 5. * (1. - smoothstep(60., 160., up));
    }
  } else if (m == 7) {
    a *= (.93 + .10 * n.r) * (1. - .10 * smoothstep(.55, .8, ns(vec2(side.x * .4, side.y * .04)).r) * (1. - abs(N.y)));
    if (S.x > 0.) {
      vec2 q = vW / S, w = fw / S;
      a *= 1. - .34 * max(pulse(q.x, 0., .025 / S.x, w.x), pulse(q.y, 0., .025 / S.y, w.y));
    }
    ro = .38;
  } else if (m == 8) {
    e = a * mix(S.x, S.y, uNight);
    ro = .3;
  } else if (m == 9) {
    float q = vW.x / .28, w = fw.x / .28, k = 1. - smoothstep(.3, .8, w);
    a *= (.80 + .30 * n.r) * mix(1., .80 + .40 * sin(q * 6.2832) * .5 + .1, k * .5);
    N = normalize(N + (flatly ? vec3(0.) : vec3(-N.z, 0., N.x) * cos(q * 6.2832) * .35 * k));
    if (S.x > 0.) a *= 1. - .22 * pulse(vW.x / S.x, 0., .12 / S.x, fw.x / S.x);
    // sheets put up at different times, laps every few metres that bleed rust downwards
    float lap = vW.y / 3.05, sheet_ = h21(vec2(floor(vW.x / .84), floor(lap))), ws = 1. - smoothstep(.25, .8, fw.x / .84);
    a *= mix(1., (.88 + .20 * sheet_) * (sheet_ > .965 ? .72 : 1.), ws);
    a *= 1. - .30 * pulse(lap, 0., .035, fw.y / 3.05) * (1. - smoothstep(.1, .5, fw.y / 3.05));
    float bleed = ns(vec2(vW.x * .61, floor(lap) * .37)).r * .6 + ns(vec2(vW.x * 1.9, vW.y * .09)).g * .4;
    float old = smoothstep(.55, .80, bleed) * mix(.35, 1., fract(lap)) * smoothstep(.30, .62, n.b);
    a = mix(a, vD.rgb * (.65 + .7 * g.r), .62 * old);
    a = mix(a, a * vec3(.80, .77, .72), smoothstep(.35, .75, ns(vec2(vW.x * .16, vW.y * .03)).a));
    ro = .62;
  } else if (m == 10) {  // walls, floor and ceiling hit by the line of sight
    vec3 U = normalize(vec3(-N.z, 0., N.x) + vec3(1e-5, 0., 0.)), r = vec3(dot(-V, U), -V.y, max(dot(V, N), .02));
    float deep = 14., shop = step(7.2, S.y) * step(S.y, 7.5);  // the public storey, by its height; else an open hall or shed
    vec3 o = vec3(vW, 0.);
    float ty = ((r.y > 0. ? S.y + .3 : 0.) - o.y) / (abs(r.y) < 1e-3 ? 1e-3 : r.y), tz = deep / r.z, tt = min(ty, tz);
    vec3 h = o + r * tt;
    float in_ = exp(-h.z * .10);
    vec3 wall = a * (.7 + .6 * ns(h.xy * .06 + .3).r);
    if (tt == ty) wall = r.y > 0. ? vec3(.60) : a * 1.1;
    else {  // the far wall: lit shop fronts, their signs above them
      float id = floor(h.x / S.x), c = h11(id * 1.7 + 4.);
      vec3 hue = mix(vec3(c), vec3(c, h11(c * 71.), h11(c * 37.)), .5);
      wall = mix(wall, vec3(.5, .47, .42) * (.4 + .9 * ns(vec2(h.x * .3, h.y * .5)).g), .85 * cut(h.y, .1, 2.9, .1) * pulse(h.x / S.x, .06, .94, .02) * shop);
      wall += (hue * .9 + .15) * cut(h.y, 3.1, 3.9, .08) * pulse(h.x / S.x, .1, .9, .02) * shop;
    }
    float col = pulse(h.x / S.x + r.x * 2. / S.x, .46, .54, .02) * step(6., h.z);
    float tube = r.y > 0. && tt == ty ? pulse(h.x / 3., .42, .58, max(.02, fw.x)) * pulse(h.z / 4., .1, .8, .03) : 0.;
    e = wall * (uSkyCol * .20 * in_ + vD.rgb * (.30 + .75 * uNight)) * (1. - .4 * col) + COOL * tube * (1. + 1.4 * uNight);
    if (shop > .5) {
      float turn = dot(dFdx(vP), U) * dFdx(vW.x) + dot(dFdy(vP), U) * dFdy(vW.x) < 0. ? -1. : 1.;
      e = ground(vW, vec2(r.x * turn, r.y) / max(r.z, .12), fw, mix(vec3(.80, .86, .92), vD.rgb, .35 + .65 * uNight)) * (.13 + 1.25 * uNight);
    }
    float bar = max(pulse(vW.x / 1.6 + .5, .48, .52, fw.x / 1.6), pulse(vW.y / 3.3, .0, .035, fw.y / 3.3)) * shop;  // frames of the glass in front
    e *= .85 * (1. - .85 * bar);
    a = mix(vec3(.01), vec3(.42, .43, .44), bar);
    ro = mix(.06, .4, bar);
    f0 = .06;
    ao = 1.;
  } else if (m == 11) {
    vec4 l = ns(side * 1.3 + vP.y * .4);
    if (!flatly && abs(dot(N, V)) < .42 * ns(side * 2.6 + vP.yx * 1.7).b * nr) discard;  // twigs break the outline
    a *= (.40 + 2.4 * l.r * l.g) * (.8 + .4 * n.r);
    N = normalize(N + (l.rgb - .5) * 1.2 * nr);
    ro = .85;
  } else if (m == 12) {  // plain bars for the hours, no numerals
    vec2 p = vW;
    if (length(p) > 1.) discard;
    float px = fw.x, r = length(p), an = atan(p.x, p.y), H = uHour * .5235988, mn = fract(uHour) * 6.2831853;
    float q = an / .5235988, h12 = abs(fract(q + .5) - .5) * r * .5236, big = step(abs(fract(q / 3. + .5) - .5), .17);
    float ink = clamp((mix(.018, .034, big) - h12) / px + .5, 0., 1.) * cut(r, mix(.74, .66, big), .88, px);
    float mt = an / .10471976;
    ink = max(ink, clamp((.006 - abs(fract(mt + .5) - .5) * r * .1047) / px + .5, 0., 1.) * cut(r, .83, .88, px));
    ink = max(ink, max(hand(p, H, .50, .036, px), hand(p, mn, .76, .024, px)));
    ink = max(ink, clamp((.05 - r) / px + .5, 0., 1.));
    float rim = clamp((r - .93) / px + .5, 0., 1.);
    a = mix(mix(vec3(.80, .81, .80), vec3(.03, .035, .05), ink), vec3(.50, .40, .22), rim);
    e = vec3(1., .95, .84) * (1. - ink) * (1. - rim) * (uNight * 1.7 + .10);
    ro = .3;
  } else if (m == 13) {  // departures: a heading and four lines of the timetable, a new page now and then
    float l = (1.15 - vW.y) / .23, row = floor(l), k = row < .5 ? 0. : 1. + mod(row - 1. + S.x + 4. * floor(uTime * .06 + S.x * .37), ${f3(TIMES.length - 1)});
    vec2 q = vec2(vW.x / 4.8 * .5, 1. - (${PAGE}. + (k + clamp(l - row, .02, .98)) * 48.) / ${SHEET_H}.), s = vec2(.5 / 4.8, 48. / .23 / ${SHEET_H}.);
    float t = textureGrad(tText, q, dFdx(vW) * s, dFdy(vW) * s).r;
    vec3 c = row < .5 ? vec3(.62, .70, .82) : vW.x < .62 ? vec3(1., .66, .14) : vW.x > 3.72 && vW.x < 4.05 ? vec3(.35, .85, 1.) : vW.x > 4.05 ? vec3(.40, 1., .50) : vec3(.92, .95, 1.);
    a = row < .5 ? vec3(.010, .022, .060) : vec3(.008);
    e = (c * t * 1.25 + a * .8 + vec3(.010, .012, .016) * mod(row, 2.)) * (.75 + .5 * uNight);
    ro = .2;
  } else if (m == 14) {
    float x = vW.x, y = vW.y, L = S.x, win = 0., door = 0., on = .85;
    int k = int(vK + .5);
    vec3 paint = vC.rgb, steel = vec3(.62, .63, .65);
    if (S.y > .5) {  // end walls
      float ax = abs(x);
      if (k == 0) {  // red commuter train: dark mask round the windscreen, white chin, red cheeks
        a = mix(vec3(.72), vec3(.52, .012, .03), cut(y, .3, 1.35, fw.y) + cut(ax, 1.08, 2., fw.x) * cut(y, 1.3, 4., fw.y));
        win = cut(ax, -1., 1.06, fw.x) * cut(y, 1.72, 3.15, fw.y);
        float lamp = cut(ax, .78, 1.12, fw.x) * cut(y, 1.32, 1.52, fw.y);
        e += vec3(1., .96, .88) * lamp * (.6 + 3. * uNight);
        e += vec3(1., .55, .10) * cut(ax, -1., .62, fw.x) * cut(y, 3.22, 3.42, fw.y) * step(.35, h11(floor(x / .09) + 3.)) * 1.2;
      } else {
        a = k == 1 ? mix(vec3(.74), paint, cut(y, .3, 1.75, fw.y)) : paint * .9;
        win = k > 8 ? 0. : cut(ax, -1., .42, fw.x) * cut(y, 1.5, 3., fw.y);
        on = .25;
      }
    } else if (k == 0) {
      a = mix(steel * 1.12, vec3(.52, .012, .03), cut(y, .9, 1.42, fw.y) + cut(y, 3.02, 3.16, fw.y));
      float c = abs(abs(x) - 4.9) ;
      c = min(c, abs(x) > 7.2 && L > 9.6 ? 9. : c);
      door = cut(c, -1., .75, fw.x) * cut(y, 1.05, 2.98, fw.y);
      win = cut(y, 1.72, 2.72, fw.y) * (1. - cut(c, -1., .95, fw.x)) * cut(abs(x), -1., L - 1.1, fw.x) * (1. - .8 * pulse(x / 1.9 + .5, .48, .52, fw.x / 1.9));
      win = max(win, cut(c, .1, .62, fw.x) * cut(y, 1.7, 2.8, fw.y));
      a = mix(a, a * .82, door * (1. - win));
      a *= 1. - .5 * cut(c, .70, .76, fw.x) * cut(y, 1.05, 2.98, fw.y);
    } else if (k == 1) {  // new express coaches: white above a coloured skirt, one dark band of windows
      a = mix(vec3(.78, .78, .77), paint, cut(y, .3, 1.55, fw.y));
      a = mix(a, paint * 1.25 + .05, cut(y, 1.66, 1.74, fw.y) + cut(y, 3.05, 3.2, fw.y));
      float in2 = cut(abs(x), -1., L - 2.6, fw.x);
      win = cut(y, 1.95, 2.85, fw.y) * in2 * (1. - .85 * pulse(x / 1.72, .46, .54, fw.x / 1.72));
      a = mix(a, vec3(.05), cut(y, 1.85, 2.95, fw.y) * in2 * (1. - win));
      door = cut(abs(abs(x) - L + 1.45), -1., .42, fw.x) * cut(y, 1.05, 3., fw.y);
      win = max(win, door * cut(y, 1.95, 2.75, fw.y) * cut(abs(abs(x) - L + 1.45), -1., .26, fw.x));
    } else if (k == 2) {  // older coaches: cream above, colour below, small windows that slide open
      a = mix(vec3(.62, .58, .46), paint, cut(y, .3, 1.85, fw.y));
      a = mix(a, vec3(.60, .56, .44), cut(y, 1.05, 1.12, fw.y));
      win = cut(y, 2., 2.8, fw.y) * cut(abs(x), -1., L - 1.9, fw.x) * pulse(x / 1.35, .16, .84, fw.x / 1.35);
      door = cut(abs(abs(x) - L + .85), -1., .38, fw.x) * cut(y, 1.05, 2.95, fw.y);
      a *= 1. - .45 * door;
      on = .3;
    } else if (k > 8) a = paint;  // goods wagon seen from afar
    else {  // diesel locomotive: louvres, a band along the side
      a = mix(paint, vec3(.70, .56, .10), cut(y, 1.75, 2.15, fw.y));
      win = cut(abs(abs(x) - L + 1.5), -1., .5, fw.x) * cut(y, 2.25, 3., fw.y);
      a *= 1. - .55 * cut(abs(x), -1., L - 3.4, fw.x) * cut(y, 2.35, 3.3, fw.y) * pulse(y / .11, .1, .6, fw.y / .11) * (1. - .8 * pulse(x / 1.6, .44, .56, fw.x / 1.6));
      on = .15;
    }
    a *= (.86 + .2 * n.r) * (1. - .30 * smoothstep(1.6, .5, y) * g.g);
    float lit_ = step(h11(floor(seed * 97.) + 2.), on) * (.6 + .4 * g.b);
    a = mix(a, vec3(.018, .022, .026), win);
    e += win * COOL * lit_ * (.05 + .80 * uNight) * (S.y > .5 ? .25 : 1.);
    ro = mix(k == 0 ? .32 : .42, .06, win);
    f0 = mix(.045, .08, win);
    me = k == 0 && S.y < .5 ? .35 * (1. - win) : 0.;
  } else if (m == 15) {
    float t = texture2D(tText, vW).r;
    if (t < mix(.5, ign(), .7)) discard;
    e = vD.rgb * uNight * 1.8;
    ro = .4;
  } else if (m == 16) {
    a *= .8 + .4 * n.r;
    me = .75;
    ro = .3;
  } else if (m == 17) a *= .7 + .6 * n.r;
  else if (m == 18) {
    float q = vW.x / S.x, w = fw.x / S.x, k = 1. - smoothstep(.3, .8, w);
    a *= (.78 + .34 * ns(side * .11 + seed * 7.).r) * (1. - .42 * k * pulse(q, .0, .30, w));
    // paint that has gone chalky, brown runs below every seam, rust that eats in from the edges; some wagons are far older than others
    float age = h11(floor(seed * 211.) + 3.), run = ns(vec2(vW.x * .83 + seed * 9., vW.y * .055)).r, eat = ns(vec2(vW.x * .24 + seed * 17., vW.y * .31)).g * .45 + g.b * .25 + ns(side * 1.9 + seed).r * .30;
    a = mix(a, vec3(dot(a, vec3(.3, .5, .2))) * 1.15 + .012, .10 + .30 * age * n.g);
    vec3 rust = mix(vec3(.052, .028, .018), vec3(.150, .066, .030), ns(side * 1.1).g) * (.55 + 1.6 * min(dot(a, vec3(.34)), .3));
    a = mix(a, rust, (.25 + .55 * age) * smoothstep(.62 - .10 * age, .74, eat));
    a = mix(a, rust * 1.1 + a * .2, .50 * age * smoothstep(.52, .80, run));
    a = mix(a, vec3(.105, .085, .066), .35 * smoothstep(1.9, .9, vW.y) * (S.y > .5 ? 0. : 1.) * g.r);
    ro = .74;
  } else if (m == 20) {
    float x = abs(vW.y), lane = S.x > 6. ? S.x * .5 : 0., q = vW.x / 7.4, w = fw.x / 7.4;
    a *= (.80 + .28 * n.r) * (.88 + .2 * g.g) * (1. - .25 * pulse(vW.x / 30., 0., .004, fw.x / 30.));
    a = mix(a, a * vec3(.55, .54, .50), .7 * smoothstep(.50, .78, ns(vec2(vW.x * .012, vW.y * .16)).g));
    float bl = cut(abs(abs(x - lane) - .95), -1., .31, fw.y), al_ = pulse(q, .1, .9, w);
    a = mix(a, a * 1.16, bl * al_);
    a *= 1. - .45 * cut(abs(abs(x - lane) - .95), .31, .39, fw.y) * al_ - .5 * cut(abs(x - lane), -1., .22, fw.y) * pulse(q, .0, .06, w);
    ro = .86;
  } else if (m == 21) {
    int k = int(vK + .5);
    float rib = pulse(vW.x / 1.35, 0., .06, fw.x / 1.35), h = h11(floor(seed * 197.) + 5.), old = ns(vec2(vW.x * .19 + seed * 9., vW.y * .9)).g * .6 + g.r * .4;
    if (k < 2) a = vec3(.30, .31, .32) * (.82 + .3 * n.r);
    else {
      a = mix(mix(vec3(.060, .050, .044), vec3(.150, .098, .070), h11(floor(seed * 83.) + 2.)), a * .5 + .015, step(.55, h) * .7);
      if (h > .90) a = vec3(.25, .245, .235);  // painted silver not long ago
      a *= .72 + .55 * g.g;
      a = mix(a, vec3(.112, .054, .030) * (.6 + .8 * g.b), .62 * smoothstep(.50, .76, old));
    }
    a *= 1. - .30 * rib;
    ro = k < 2 ? .45 : .82;
  } else if (m == 22) {  // the same kinds and colours as the models, one after the other
    float q = vW.x / S.x, id = floor(q) + floor(vD.r * 255. + .5), w = fw.x / S.x, h = h11(id * 1.31 + vD.g * 40.);
    vec3 col = h < .34 + .4 * vD.b ? vec3(.022, .021, .023) : h < .62 ? vec3(.115, .042, .024) : h < .78 ? vec3(.25, .24, .215) : h < .84 ? vec3(.05, .12, .25) : h < .90 ? vec3(.30, .06, .035) : vec3(.055, .042, .036);
    a = mix(col, vec3(.10, .07, .055), smoothstep(.4, 1., w));
    if (N.y > .7) a = mix(a * .55 + .02, vec3(.12, .085, .065), .45 * h11(id + 7.));
    a *= .75 + .5 * n.r;
    a *= 1. - .9 * pulse(q, 0., .075, w);  // the gap between two wagons
    if (N.y < .7) a = mix(a, vec3(.015), cut(vW.y, -1., .2, fw.y));
    ro = .8;
  } else if (m == 23) {
    vec2 q = vW / S, w = fw / S, id = floor(q + .5);
    vec4 b = ns(vP.xz * .9);
    float half_ = .085 + .05 * (b.r - .4), joint = max(pulse(q.x + .5, .5 - half_, .5 + half_, w.x), pulse(q.y + .5, .5 - half_, .5 + half_, w.y));
    float age = ns(vP.xz * .031).g * .6 + ns(vP.xz * .11).r * .4;
    a *= (.66 + .30 * h21(floor(q))) * (.84 + .3 * g.g) * mix(vec3(1.), vec3(.50, .46, .40), smoothstep(.50, .74, age));
    a = mix(a, mix(vec3(.105, .082, .058), vec3(.062, .082, .026), smoothstep(.38, .62, b.g)) * (.6 + .8 * g.b), joint);
    ro = .9;
  } else if (m == 19) {
    vec4 b = ns(vP.xz * 1.7);
    a *= (.55 + .9 * mix(b.g, .5, smoothstep(40., 200., d))) * (.75 + .5 * n.r);
    ro = .95;
  }
  // no blue sky under the roof: less of it on the floors, and what comes in has been over pale walls
  ro = mix(max(ro, .7), ro, vD.a);
  a *= mix(vec3(1.14, 1.01, .86), vec3(1.), vD.a);
  vec3 c = lit(a, N, vP, ro, me, f0, ao) + e;
  // under the roof the lamps burn all day
  float even = .75 + .5 * n.g;
  if (inside) {
    // rows of tubes: a halo on the ceiling round each, a band of light on the floor below, and what the pale floor throws back
    vec2 l = lamps_(place);
    even = flatly ? vP.y > 14. ? .92 + 1.5 * exp(-l.x * 1.1) * l.y : .95 + .45 / (1. + l.x * l.x * .10) : .80 + .45 * smoothstep(9.5, 15., vP.y);
  }
  c += a * COOL * (1. - vD.a) * (.46 + .22 * uNight) * even * (.7 + .3 * abs(N.y));
  // the glass of the hall lights up the pavement and the columns before it
  if (uNight > .01) {
    vec2 w = place;
    // the two long fronts, and the end towards the south court
    bool south = w.x < -113. && abs(w.y) < 98.;
    float r = south ? -113. - w.x : abs(w.y) - 98.;
    if (r > .3 && r < 90. && abs(w.x) < 300.) {
      float up = 24., l = sqrt(r * r + up * up), end = south ? clamp((w.y - 30.) / 24., 0., 1.) : clamp((w.x + 140.) / 24., 0., 1.) * clamp((268. - w.x) / 24., 0., 1.);
      vec3 to = south ? vec3(${f3(Math.cos(ANG))}, 0., ${f3(-Math.sin(ANG))}) : vec3(${f3(-Math.sin(ANG))}, 0., ${f3(-Math.cos(ANG))}) * sign(w.y);
      c += a * vec3(1., .80, .54) * uNight * end * 1.25 * (max(N.y, 0.) * .5 * (1. - r / l) + max(dot(N, to), 0.) * .5 * up / l + .04) * clamp(1.2 - vP.y / 26., 0., 1.);
    }
  }
  // the masts of the yard
  if (uNight > .01 && dot(vP.xz - vec2(${O[0]}., ${-O[1]}.), vec2(${f3(Math.sin(ANG))}, ${f3(Math.cos(ANG))})) > 168.) {
    vec3 E = vec3(0.);
    for (int i = 0; i < ${MASTS.length}; i++) {
      vec3 L = MAST[i] - vP;
      float q = dot(L, L), k = max(1. - q / 22500., 0.);
      if (k > 0.) E += (i % 4 == 1 ? vec3(.86, .95, 1.) : vec3(1., .80, .52)) * max(dot(N, L), .15 * L.y) * k * k / (q * sqrt(q));
    }
    c += a * E * 760. * uNight;
  }
  // floodlights after dark
  if (vC.a > .004) c += a * WARM * vC.a * uNight * (.75 + .5 * g.g);
  gl_FragColor = vec4(c, 1.);
}
`;
const DEPTH = 'void main(){gl_FragColor=vec4(1.);}';
// band: [solid to, gone at, first seen at, solid from] in metres from the eye; zeros switch an end off
export const uRakes = v(new THREE.Vector2(1170, 1500));
export function paint({ inst = false, band = [0, 0, 0, 0], runs = false } = {}) {
  const o = { side: 2, defines: inst ? { INST: 1 } : {} },
    u = { tText, uHour, uRakes, uBand: v(new THREE.Vector4(...band)) },
    m = mat(VS, COMMON + FS, u, o);
  return [runs ? moving(m) : m, mat(VS, DEPTH, u, o)];
}
// The lettering: name of the house in two scripts and a few plain signs. box(name) = [u0, v0, u1, v1, width / height]
const SHEET = [
  ['th', 'สถานีกลางกรุงเทพอภิวัฒน์', 0, 0, 2048, 220, 170],
  ['en', 'KRUNG THEP APHIWAT CENTRAL TERMINAL', 0, 220, 2048, 130, 98],
  ['taxi', 'แท็กซี่   TAXI', 1400, 360, 640, 96, 66],
  ['mrt', 'MRT  บางซื่อ  BANG SUE', 0, 460, 1000, 96, 66],
  ['bus', 'รถประจำทาง   BUS', 1000, 460, 800, 96, 66],
  ['coffee', 'กาแฟสด   COFFEE', 0, 724, 512, 96, 58],
  ['info', 'ข้อมูล   INFORMATION', 512, 724, 512, 96, 58],
  ['ticket', 'ตั๋วรถไฟ   TICKETS', 1024, 724, 512, 96, 58],
  ['food', 'ข้าวกล่อง   LUNCH BOX', 1536, 724, 512, 96, 58],
  ...Array.from({ length: 8 }, (_, i) => [
    'g' + (i + 1),
    `ประตู ${i + 1}   GATE ${i + 1}`,
    (i % 4) * 512,
    824 + (i >> 2) * 80,
    512,
    80,
    56,
  ]),
  ...Array.from({ length: 12 }, (_, i) => ['p' + (i + 1), String(i + 1), i * 160, 560, 160, 160, 130]),
];
// the timetable on the platforms: time, two scripts, platform, remark; the first line is the heading
const at = {};
export const box = (k) => at[k];
export async function lettering() {
  const c = Object.assign(document.createElement('canvas'), { width: 2048, height: SHEET_H }),
    x = c.getContext('2d');
  x.fillRect(0, 0, 2048, SHEET_H);
  x.fillStyle = '#fff';
  x.textBaseline = 'middle';
  await Promise.race([document.fonts.load('500 60px Kanit', 'กA'), new Promise((r) => setTimeout(r, 4000))]).catch(() => 0);
  for (const [k, text, X, Y, w, h, px] of SHEET) {
    x.font = `500 ${px}px Kanit, Loma, 'Leelawadee UI', Thonburi, sans-serif`;
    const q = Math.min(1, (w - 16) / x.measureText(text).width),
      l = x.measureText(text).width * q;
    x.save();
    x.translate(X + 8, Y + h / 2);
    x.scale(q, q);
    x.fillText(text, 0, 0);
    x.restore();
    at[k] = [X / 2048, 1 - (Y + h) / SHEET_H, (X + l + 16) / 2048, 1 - Y / SHEET_H, (l + 16) / h];
  }
  TIMES.forEach((line, i) => {
    x.font = `500 ${i ? 32 : 24}px Kanit, Loma, 'Leelawadee UI', Thonburi, sans-serif`;
    line.forEach((word, j) => x.fillText(word, [14, 150, 458, 806, 872][j], PAGE + 26 + i * 48, [120, 296, 330, 56, 148][j]));
  });
  const t = new THREE.CanvasTexture(c);
  t.anisotropy = 8;
  tText.value = t;
}
