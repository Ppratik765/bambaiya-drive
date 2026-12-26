// The hero facade: one shader for every wall and roof. A wall is a plain quad; bays, reveals, frames, fins, balconies and rooms are traced in it.
import { ROOMS } from './rooms.js';
import { SURFACE } from './surface.js';
import { WIN } from '../shade/common.js';
export const WALL_VS = `
attribute vec3 aU;
attribute vec4 aG, aS, aT;
varying vec3 vP, vN;
varying vec2 vU;
flat varying vec4 vG, vS, vT;
flat varying float vK;
void main() {
  vP = position;
  vN = normal;
  vU = aU.xy;
  vK = aU.z;
  vG = aG;
  vS = aS;
  vT = aT;
  gl_Position = projectionMatrix * viewMatrix * vec4(position, 1.);
}
`;
const HEAD = `
uniform highp sampler2D tStyle;
uniform sampler2D tSign;
uniform vec4 uFascia;    // the block of ready-made shop signs in the sign atlas: origin and size of one sign
varying vec3 vP, vN;
varying vec2 vU;         // metres along the wall, metres up from its foot
flat varying vec4 vG;    // solid corner, bay (negative: no openings), street storey, floor height
flat varying vec4 vS;    // style, seed, length, height
flat varying vec4 vT;    // tint (half grey is neutral), extra dirt
flat varying float vK;   // crown height
#define ST(i) texelFetch(tStyle, ivec2(i, sid), 0)
`;
const PARTS = `
// a ray crossing a row of slats that stand out from the wall by e. x: where it meets the wall, s: its slope, slats fill [0, w] of every period
// -> coverage, distance in front of the wall, share that is slat edge rather than slat side
vec3 slats(float x, float s, float e, float per, float w, float aa) {
  float xe = x - s * e, a = xe - floor(xe / per) * per, run = abs(s) * e;
  float edge = pulse(xe / per, 0., w / per, aa / per);
  float gap = s > 0. ? per - a : a - w;
  float side = a < w ? 0. : cov(run - gap, aa);
  float m = max(edge, side);
  return vec3(m, edge > side ? e : clamp(e - gap / max(abs(s), 1e-3), 0., e), edge / max(edge + side, 1e-3));
}
// cladding: colour and small relief of the solid parts. p in metres, w one pixel
vec3 clad(int m, vec3 c, vec2 p, vec2 w, vec2 joint, float shift, float gap, float vary, float fine, inout vec2 tilt, inout float rough, inout float f0, inout float metal) {
  vec4 n = ns(p * .09), g = ns(p * .73);
  if (joint.x > 0. || joint.y > 0.) {
    vec2 j = max(joint, vec2(1e-3));
    float row = joint.y > 0. ? floor(p.y / j.y) : 0.;
    vec2 q = vec2(joint.x > 0. ? p.x / j.x + row * shift : .5, joint.y > 0. ? p.y / j.y : .5), i = floor(q);
    float ln = 0.;
    if (joint.x > 0.) ln = max(ln, pulse(q.x + gap / j.x * .5, 0., gap / j.x, w.x / j.x));
    if (joint.y > 0.) ln = max(ln, pulse(q.y + gap / j.y * .5, 0., gap / j.y, w.y / j.y));
    float r = h21(i + 3.), keep = 1. - smoothstep(.3, 1.2, max(joint.x > 0. ? w.x / j.x : 0., joint.y > 0. ? w.y / j.y : 0.));
    c *= 1. + vary * (r - .5) * keep;
    c = mix(c, c * (m == 5 ? 1.7 : .42), ln * (m == 2 || m == 5 ? .55 : .75));
    tilt += (h22(i + 11.) - .5) * keep * (m == 3 ? .035 : m == 2 ? .09 : .012);
    vec2 f = fract(q);
    if (m == 1 && fine > 0.) {  // tie holes in the shuttering
      vec2 t = min(f, 1. - f) * j;
      c *= 1. - .5 * fine * smoothstep(.035, .02, length(t - vec2(.28)));
    }
  }
  if (m == 0) c *= .93 + .14 * n.r - .08 * smoothstep(.62, .75, g.g) * fine;
  else if (m == 1 || m == 8) c *= .80 + .30 * n.r + .14 * (g.r - .5) * fine;
  else if (m == 4) {
    float v = ns(p * vec2(.31, .11) + n.xy * .5).b;
    c *= .86 + .28 * v;
    rough = .45;
    f0 = .05;
  } else if (m == 6) {
    float b = p.x / .14, r = h11(floor(b));
    c *= mix(1., (.75 + .5 * r) * (.85 + .3 * ns(vec2(p.x * 2., p.y * .11 + r)).r), 1. - smoothstep(.3, 1., w.x / .14));
    c *= 1. - .5 * pulse(b, 0., .06, w.x / .14);
    rough = .6;
  } else if (m == 3) {
    metal = .35;
    rough = .38;
    f0 = .25;
  } else if (m == 2) {
    rough = .28;
    f0 = .06;
  } else if (m == 7) {
    rough = .08;
    f0 = .10;
  }
  if (m == 8) c = mix(c, vec3(.20, .10, .06), .5 * smoothstep(.55, .75, g.b));
  return c;
}
// glazed parapets, bars, plain walls and pierced blocks of a balcony; p from the slab, h high
vec4 railing(int kind, vec2 p, float h, vec2 w, vec3 wall, vec3 trim) {
  float in_ = step(0., p.y) * cov(h - p.y, w.y), cap = in_ * cov(p.y - h + .06, w.y);
  if (kind == 1) {
    float post = pulse(p.x / 1.25, 0., .035, w.x / 1.25);
    return vec4(mix(vec3(.30, .38, .38), trim, max(cap, post)), in_ * mix(.34, 1., max(cap, post)));
  }
  if (kind == 2) {
    float b = max(pulse(p.x / .115, 0., .16, w.x / .115), max(cap, in_ * cov(.05 - abs(p.y - .10), w.y)));
    return vec4(trim, in_ * b);
  }
  if (kind == 3) return vec4(mix(wall, wall * 1.12, cap), in_);
  vec2 g = p / vec2(.22, .22), f = abs(fract(g) - .5);
  float hole = cov(.34 - max(f.x, f.y) + .0, w.x / .22) * cov(max(f.x, f.y) - min(f.x, f.y) + .1 - .0, .1) * (1. - cap);
  return vec4(wall, in_ * (1. - hole * .85));
}
`;
const NIGHT = `
// light in the window at (bay, floor): colour * strength. Decided floor by floor, then by zone, then by window, so it can be averaged at any distance.
// px: bays and floors per pixel
vec3 windowLight(int kind, vec2 ij, float sd, float amount, float warm, vec2 px, float zone, out float shutdown) {
  shutdown = 0.;
  float s1 = smoothstep(.55, 1.5, px.x), s2 = smoothstep(.55, 1.5, px.x / zone), s3 = smoothstep(.6, 1.7, px.y);
  float lp = clamp(uLitP * amount, 0., 1.);
  // from far away single windows melt together; keep brighter and darker patches, and the punch that small bright windows have for the eye
  float patches = mix(1., clamp(ns(ij * vec2(.021, .034) + sd * 7.).g * 4.6 - 1.1, .25, 2.9), max(s3, s1 * .5)) * (1. + .75 * s3);
  if (kind == 0) return vec3(0.);
  if (kind == 1) {  // offices: tenants hold one to three floors and share lamps and hours
    float k = 1. + floor(h11(sd * 31.) * 3.), tj = floor((ij.y + floor(sd * 7.)) / k), ten = h21(vec2(tj * 1.3, sd * 97.));
    float st = h21(vec2(ij.y * 1.7 + 5., sd * 53.)), clean = step(.955, h21(vec2(ij.y * 2.3, sd * 19.)));
    float pz = max(st < lp * mix(.24, .42, uNight) ? .94 : st < lp * mix(.66, .82, uNight) ? mix(.36, .44, uNight) : .035, clean * .97);  // whole floors, half floors, nobody
    float z = floor(ij.x / zone), on = step(h21(vec2(z * 1.9, ij.y) + sd * 13.), pz), r = h21(ij + sd * 29.);
    float lone = on > .5 ? (r < .92 ? .85 + .3 * h11(r * 57.) : .12) : (r < .018 ? .8 : .045);  // corridors behind the dark ones
    float e1 = on * .92 + (1. - on) * .058, e2 = pz * .92 + .058 * (1. - pz), all = lp * mix(.37, .56, uNight) + .06;
    float l = mix(mix(mix(lone, e1, s1), e2, s2), all, s3);
    vec3 c = kelvin(clamp(ten * .78 + .13 * uNight + (warm - .5) * .7, 0., 1.));
    c = mix(c, kelvin(clamp(.35 + .15 * uNight + (warm - .5) * .6, 0., 1.)), max(s3 * .8, .0));
    shutdown = h11(ten * 91. + floor(ij.x / zone) * 3.) < .45 ? h21(ij * 1.7 + sd) * .55 : 0.;
    return c * l * (.55 + .5 * ten) * patches;
  }
  float r = h21(ij + sd * 71.), q = h21(ij * 1.31 + sd * 17.);
  if (kind == 5) return kelvin(clamp(warm + (q - .5) * .15, 0., 1.)) * mix(.75 + .3 * q, .9, s1) * smoothstep(.1, .5, uLitP) * amount;
  if (kind == 4) return kelvin(clamp(warm + (h11(floor(ij.x / zone) + sd * 5.) - .5) * .9, 0., 1.)) * mix(step(r, .15 + lp) * (.35 + .75 * h21(vec2(floor(ij.x / zone) * 3.1, ij.y) + sd * 23.)), min(.15 + lp, 1.) * .72, max(s2, s3));
  float p = lp * (kind == 2 ? .46 + .08 * uNight : .50 + .10 * uNight), on = step(r, p);
  float l = mix(on * (.30 + .95 * q * q), p * .62, max(s1, s3) * .9);
  l += mix((1. - on) * .012, .012, s1);
  vec3 c = kind == 2 ? kelvin(clamp(.72 + .28 * h11(q * 33.) + (warm - .7), 0., 1.))
                     : (q < .30 ? kelvin(.02 + q * .5) : q < .965 ? kelvin(clamp(.5 + q * .55 + (warm - .7), 0., 1.)) : q < .98 ? vec3(1., .30, .55) : vec3(.35, .45, 1.));
  if (uNight > .3 && q > .86 && q < .93) {  // only the television is on, and its scenes change
    c = vec3(.42, .60, 1.);
    l *= mix(.35 + .8 * h21(vec2(floor(uTime * 2.6 + q * 90.), q * 57.)), .75, max(s1, s3));
  }
  return mix(c, kind == 2 ? vec3(1., .72, .42) : vec3(1., .80, .56), max(s1, s3) * .85) * l * patches;
}
`;
const ROOF = `
vec3 roofLook(int m, vec3 c, vec3 V, float dist, vec4 s9, vec4 s10) {
  vec2 p = vU;
  float w = length(fwidth(p)) * .7, rough = .92, f0 = .03, metal = 0., near = 1. - smoothstep(40., 160., dist);
  vec4 a = ns(p * .017 + vS.y), b = ns(p * .13), g = ns(p * 1.7);
  vec2 tilt = vec2(0.);
  float e = 0.;
  if (m == 9) {  // gravel
    c *= mix(1., .62 + .76 * h21(floor(p / .045)), near) * (.78 + .44 * b.r);
    c = mix(c, vec3(.10, .115, .07), .5 * smoothstep(.55, .72, a.g));
    tilt = (h22(floor(p / .045)) - .5) * 1.1 * near;
  } else if (m == 10) {  // welded membrane in sheets
    float ln = pulse(p.x / 1.9, 0., .03, w / 1.9), cr = pulse(p.y / 12., 0., .006, w / 12.);
    c *= (.84 + .30 * a.r) * (1. - .28 * max(ln, cr)) * (1. + .10 * (h11(floor(p.x / 1.9)) - .5));
    rough = .62;
  } else if (m == 11) {  // timber or stone deck
    float bd = p.y / .145;
    c *= mix(1., .72 + .56 * h21(vec2(floor(bd), floor(p.x / 2.4 + h11(floor(bd)) * 3.))), 1. - smoothstep(.4, 1.2, w / .145)) * (1. - .6 * pulse(bd, 0., .08, w / .145));
    rough = .7;
  } else if (m == 12) {  // grass and beds
    vec4 q = ns(p * .47 + b.rg * .9);  // bent by the larger noise, or a wet lawn shines in a lattice
    c *= (.55 + .9 * b.g) * (.8 + .4 * q.r);
    tilt = (q.rg - .5) * .9 * near;
  } else if (m == 13) {  // corrugated or standing-seam sheet
    float k = p.x / .25, f = fract(k);
    tilt.x = cos(f * 6.2831) * .55 * (1. - smoothstep(.2, .7, w / .25));
    c *= (.86 + .25 * a.r) * (1. - .22 * pulse(p.y / 6., 0., .01, w / 6.));
    c = mix(c, vec3(.22, .10, .05), .75 * smoothstep(.60, .78, b.r * .55 + a.b * .5) * s10.x);
    rough = .42;
    f0 = .16;
  } else if (m == 14) {  // water
    float t = uTime * .35;
    tilt = (ns(p * .11 + t * vec2(.03, .02)).rg - .5) * .16 + (ns(p * .37 - t * vec2(.05, .03)).ba - .5) * .10;
    vec2 k = p / .3;
    c *= mix(1., .86 + .14 * h21(floor(k)), near) * (.9 + .5 * smoothstep(.55, .75, ns(p * .21 + tilt * .8 + t * .02).g));
    rough = .06;
    f0 = .03;
    e = .55 * smoothstep(.08, .25, c.g); // a pool is lit from inside, a dark pond is not
  } else {  // screed and old concrete
    c *= .70 + .46 * a.r + .18 * (b.g - .5);
    c *= 1. - .30 * smoothstep(.50, .70, ns(p * .05 + vS.y * 3.).b);
    float ln = max(pulse(p.x / 3., 0., .008, w / 3.), pulse(p.y / 3., 0., .008, w / 3.));
    c *= 1. - .35 * ln;
  }
  if (s9.x > 0. && m != 13) c *= 1. - .4 * max(pulse(p.x / s9.x, 0., s9.w / s9.x, w / s9.x), pulse(p.y / s9.y, 0., s9.w / s9.y, w / s9.y));
  c = mix(c, c * vec3(.52, .50, .46), s10.x * smoothstep(.50, .74, a.b * .7 + b.b * .35));
  // puddles: flat surfaces only, none on grass or ribbed sheet; two sizes of noise at an angle, so that a big roof shows no repeat
  float lie = .6 * ns(p * .043 + vS.y).r + .4 * ns(vec2(p.x * .83 - p.y * .56, p.x * .56 + p.y * .83) * .0157 + vS.y).g;
  float pud = m >= 12 && m <= 14 ? 0. : smoothstep(.97, .995, normalize(vN).y) * uWet * smoothstep(.47, .58, lie) * smoothstep(.55, 0., s10.w);
  rough = mix(rough, .05, pud);
  f0 = mix(f0, .05, pud);
  vec3 N = normalize(normalize(vN) + vec3(tilt.x, 0., tilt.y) * (1. - pud * .9));
  vec3 r = shade(c * (1. - .5 * pud), N, V, vP, rough, metal, f0, 1., sunAtPoint(vP, N));
  return r + c * e * uNight * vec3(.75, 1., 1.05) * 1.6;
}
`;
const SHINGLE = `
// small folded metal shingles in brick bond, each with a face that looks up and one that looks down; vU in metres on the sheet.
// style: joint = size of one shingle, glow = light washing over it at night
vec3 shingle(vec3 c, vec3 V, float dist, vec4 s9, vec4 s10, vec4 s14) {
  vec2 p = vU, dx = dFdx(p), dy = dFdy(p), j = max(s9.xy, vec2(.2)), q = p / j;
  vec3 N = normalize(vN), px = dFdx(vP), py = dFdy(vP), T = px * dy.y - py * dx.y;
  T *= sign(dx.x * dy.y - dy.x * dx.y);
  T = normalize(T - N * dot(T, N) + vec3(1e-5, 0., 0.));
  vec3 B = cross(N, T);
  float w = length(vec2(length(dx), length(dy))) * .7;
  q.x += .5 * mod(floor(q.y), 2.);
  vec2 i = floor(q), f = q - i;
  float k = 1. - smoothstep(.22, .75, w / j.y), r = h21(i * 1.3), up = smoothstep(.44, .56, f.y) * 2. - 1.;
  vec4 a = ns(p * .013 + vS.y), b = ns(p * vec2(.045, .09));
  c *= .86 + .20 * a.r;
  c *= 1. + (r - .5) * .34 * k;
  c *= 1. - .55 * k * max(pulse(q.y, 0., .09, w / j.y), .7 * pulse(q.x, 0., .035, w / j.x));
  vec2 tilt = vec2((h11(r * 91.) - .5) * .14, -up * .26 + (h11(r * 37.) - .5) * .08) * k;
  // from afar the shingles beat against each other: slow silky bands that slide as the eye moves
  float mo = sin(dot(p, vec2(.17, .52)) + 5. * b.r + 14. * dot(V, T)) * sin(dot(p, vec2(-.11, .37)) + 9. * dot(V, B));
  c *= 1. + .11 * mo;
  tilt.y += .03 * mo;
  c = mix(c, c * vec3(.62, .60, .56), s10.x * smoothstep(.52, .76, ns(vec2(p.x * .3, p.y * .02)).r));
  float sun_ = sunAtPoint(vP, N);
  vec3 r_ = vec3(0.);
  if (k > .03) r_ = k * shade(c, normalize(N + T * tilt.x + B * tilt.y), V, vP, .30, .55, .30, 1., sun_);
  // too small to see one by one: half of each shingle leans up and half down, so mix what the two halves mirror
  if (k < .97) r_ += (1. - k) * .5 * (shade(c, normalize(N + B * .26), V, vP, .66, .5, .30, 1., sun_) + shade(c, normalize(N - B * .20), V, vP, .66, .5, .30, 1., sun_));
  float ln = pulse(q.y / 7., 0., .12, w / j.y / 7.);
  // after dark: lamps in the pavement throw scallops up the skirt, the street side gets more than the park side, the loop on top is washed evenly
  float up_ = max(vP.y - 8., 0.), x = (fract(p.x / 5.4) - .5) * 5.4 / (.55 + .17 * up_), lo = exp(-up_ / 13.);
  float form = .62 + .38 * dot(N, vec3(.42, -.30, .86)), hi = smoothstep(48., 110., vP.y);
  float wash = (.05 + 2.1 * lo * mix(.40 + .95 * exp(-x * x), 1., smoothstep(12., 40., up_)) + .52 * hi) * form * (1. - .62 * max(N.y, 0.));
  vec3 lamp = mix(s14.rgb, vec3(1., .93, .86), hi * .6) * s14.w * wash;
  float grain = .90 + .10 * mo + (.45 * up + (.35 + .6 * h11(r * 57.)) * step(.88, r)) * k;
  return r_ + c * lamp * uNight * grain / (.86 + .20 * a.r) * (1. - .35 * ln * k);
}
`;
const MAIN = `
vec3 facade() {
  int sid = int(vS.x + .5);
  vec4 s1 = ST(1), s9 = ST(9), s10 = ST(10);
  int mat_ = int(s1.w + .5);
  vec3 N = normalize(vN), Vd = uCam - vP, tint = vT.rgb * 2.;
  float dist = length(Vd), L = vS.z, H = vS.w, sd = vS.y;
  vec3 V = Vd / dist;
  if (mat_ == 16) return shingle(s1.rgb * tint, V, dist, s9, s10, ST(14));
  if (N.y > .6 || mat_ > 8) return roofLook(mat_, s1.rgb * tint, V, dist, s9, s10);
  vec4 s0 = ST(0), s2 = ST(2), s3 = ST(3), s4 = ST(4), s5 = ST(5), s6 = ST(6), s7 = ST(7), s8 = ST(8), s11 = ST(11), s12 = ST(12), s13 = ST(13),
       s14 = ST(14), s15 = ST(15), s16 = ST(16), s17 = ST(17);
  float u = vU.x, v = vU.y;
  vec2 fw = vec2(length(vec2(dFdx(u), dFdy(u))), length(vec2(dFdx(v), dFdy(v)))) + 1e-4;
  float aa = max(fw.x, fw.y);
  vec3 T = normalize(vec3(N.z, 0., -N.x)), B = cross(N, T);
  vec3 d = vec3(dot(-V, T), dot(-V, B), max(dot(V, N), .05));
  vec2 sl = d.xy / d.z;
  vec3 sT = vec3(dot(uSun, T), dot(uSun, B), dot(uSun, N));
  vec2 so = sT.xy / max(sT.z, .06);
  float sunIn = sunAtPoint(vP, N), fine = 1. - smoothstep(60., 220., dist);
  float cor = vG.x, gnd = vG.z, fh = vG.w, bay = abs(vG.y), crown = vK;
  bool blank = vG.y < 0.;
  int part = v < gnd ? 1 : v > H - crown ? 2 : 0, room = int(s11.w + .5), night = int(s11.x + .5), street = 0;
  float bx = bay, fy = fh, y = v - gnd, side = s0.x, sill = s0.y, head = s0.z, rec = s0.w, fr = s2.w, mul = s4.z, depth = s13.x, zone = s13.z,
        curtain = s13.y, slabH = s5.x, slabE = s5.y, finE = s6.z, louE = s7.z, balE = s5.z, lit_ = s11.y, warm = s11.z, shut = 0.;
  vec2 panes = s4.xy;
  if (room == R_SHOP || room == R_LOBBY) curtain = 0.;
  vec3 ins = s16.xyz;
  bool open_ = room == R_PARK;
  int span = int(s5.w + .5), rail = int(s8.x + .5);
  if (part == 1) {  // the street storey has its own bays
    street = int(s12.x + .5);
    float n = max(1., floor((L - 2. * cor) / s12.y + .5));
    bx = (L - 2. * cor) / n;
    fy = gnd;
    y = v;
    float r = h21(vec2(floor((u - cor) / bx), sd * 211.));
    if (street == 2) street = r < .58 ? 1 : r < .86 ? 3 : 7;
    slabH = slabE = finE = louE = balE = 0.;
    rail = 0;
    span = 0;
    zone = 1.;
    ins = vec3(0.);
    fr = .055;
    mul = .05;
    open_ = false;
    if (street == 1) { side = .14; sill = .18; head = min(1.15, gnd * .3); rec = .28; panes = vec2(max(2., floor(bx / 1.4)), 1.); room = R_SHOP; night = 4; depth = 6.; curtain = 0.; lit_ = 1.1; warm = .3 + .6 * r; }
    else if (street == 3) { side = .12; sill = .05; head = min(.95, gnd * .28); rec = .16; panes = vec2(1.); shut = 1.; room = R_SHOP; night = 0; }
    else if (street == 4) { side = .28; sill = .04; head = .45; rec = .85; panes = vec2(max(2., floor(bx / 1.6)), 2.); room = R_LOBBY; night = 5; depth = 9.; curtain = 0.; lit_ = 1.; warm = .75; }
    else if (street == 5) { side = .32; sill = 0.; head = .55; rec = 2.6; panes = vec2(max(2., floor(bx / 1.4)), 1.); ins = vec3(0., .2, .7); room = R_SHOP; night = 4; depth = 6.; curtain = 0.; lit_ = 1.1; warm = .3 + .6 * r; }
    else if (street == 6) { side = .22; sill = .95; head = .45; rec = .3; room = R_PARK; night = 5; open_ = true; panes = vec2(1.); depth = 15.; lit_ = .32; warm = .25; }
    else { side = 99.; }
  } else if (part == 2) side = 99.;
  if (blank) { side = 99.; finE = louE = balE = 0.; rail = 0; slabE = 0.; }
  // ---- cell of the grid ----
  vec2 c = vec2((u - cor) / bx, y / fy);
  int pat = int(s13.w + .5);
  float nx = floor((L - 2. * cor) / bx + .5);
  if (part == 0 && pat == 3 && mod(floor(c.y), 2.) > .5) { c.x += .5; if (c.x < 1. || c.x > nx) side = 99.; }
  vec2 ci = floor(c), f = (c - ci) * vec2(bx, fy);
  if (c.x < 0. || c.x >= nx + .5 * step(.5, float(pat == 3))) side = 99.;
  vec2 cid = ci + vec2(floor(sd * 40.), 0.);
  if (part == 0) {
    float r = pat == 4 ? h21(vec2(ci.x, sd * 77.)) : h21(ci + sd * 77.);
    if (pat == 1 && mod(ci.x, 2.) > .5) side = 99.;
    if ((pat == 2 || pat == 4) && r < s16.w) side = 99.;
    if (pat == 5) side = clamp(side * mix(.3, 2.6, r), .04, bx * .42);
  }
  vec4 o = vec4(side, bx - side, sill, fy - head);  // the opening: left, right, bottom, top
  bool solid = o.y - o.x < .12 || o.w - o.z < .12;
  float px = max(fw.x / bx, fw.y / fy), march = 1. - smoothstep(.10, .34, px);
  // ---- cladding ----
  float rough = s10.z, f0 = s10.w, metal = 0., ao = 1.;
  vec2 tilt = vec2(0.);
  vec3 wallc = s1.rgb * tint, trim = s2.rgb;
  vec3 alb = clad(mat_, wallc, vec2(u - cor, v), fw, s9.xy, s9.z, s9.w, s10.y, fine, tilt, rough, f0, metal);
  // rain runs down from every sill, slab and parapet and leaves its dirt
  float dirt = clamp(s10.x + vT.a, 0., 1.4);
  vec4 st = ns(vec2(u * .41 + sd * 9., v * .021 + sd)), sg = ns(vec2(u * .057 + sd, v * .043)), sf = ns(vec2(u * 1.9, v * .06));
  float below = part == 0 && !solid ? smoothstep(sill + .02, 0., f.y) * smoothstep(o.x - .25, o.x + .1, f.x) * smoothstep(o.y + .25, o.y - .1, f.x) : 0.;
  float reach = ns(vec2(u * .23 + sd * 5., .37)).b;  // some runs are long, most short
  float run = smoothstep(.44, .74, st.r * .55 + sf.g * .45 * fine + .22 * (1. - fine)) * (.14 + .75 * below + .95 * exp(-(H - v) / (.8 + 11. * reach * reach)) + .5 * exp(-v / 1.2));
  float moss = smoothstep(.50, .74, sg.r * .62 + sg.b * .42);
  alb = mix(alb, alb * vec3(.40, .37, .33), clamp(dirt * (run * .72 + moss * .42), 0., .85));
  alb *= 1. - .35 * dirt * exp(-v / .5);
  vec3 wallDirty = alb, n2 = N;
  vec3 nW = normalize(N + T * tilt.x + B * tilt.y);
  float sun = 1., gl = 0., gm = 1.;   // sun reaching this point past the wall's own relief; share of glass
  vec3 nrm = nW, glassC = vec3(0.), emis = vec3(0.);
  float seeR = rough;
  // ---- street storey: fascia, shutters, blind walls ----
  if (part == 1 && street > 0 && !solid) {
    float fa = rect(f, vec2(.07, fy - head + .10), vec2(bx - .07, fy - .12), aa) * step(.5, float(street == 1 || street == 3 || street == 5));
    if (fa > 0.) {
      float r = floor(h21(vec2(ci.x * 3.1, sd * 401.)) * 128.);
      vec2 q = (f - vec2(.07, fy - head + .10)) / vec2(bx - .14, head - .22);
      vec2 uv = uFascia.xy + (vec2(mod(r, 8.), floor(r / 8.)) + vec2(q.x, 1. - q.y) * vec2(.98, .94) + vec2(.01, .03)) * uFascia.zw;
      vec3 sc = pow(textureGrad(tSign, uv, dFdx(u) / (bx - .14) * .98 * uFascia.zw * vec2(1., 0.) + dFdx(v) / (head - .22) * uFascia.zw * vec2(0., -.94),
                                dFdy(u) / (bx - .14) * .98 * uFascia.zw * vec2(1., 0.) + dFdy(v) / (head - .22) * uFascia.zw * vec2(0., -.94)).rgb, vec3(2.2));
      alb = mix(alb, sc * .75, fa);
      rough = mix(rough, .35, fa);
      nrm = normalize(mix(nW, N, fa));
      emis += sc * fa * uNight * step(h11(r + sd * 9.), .82) * step(.4, uLitP) * 1.25;
    }
  } else if (part == 1 && street == 7) {
    float dr = rect(f, vec2(bx * .5 - .5, .05), vec2(bx * .5 + .5, 2.1), aa) * step(.6, h21(ci + sd * 5.)),
          lv = rect(f, vec2(.4, fy - 1.3), vec2(bx - .4, fy - .5), aa);
    alb = mix(alb, vec3(.20, .22, .23), dr);
    alb = mix(alb, vec3(.30) * (.35 + .65 * pulse(f.y / .11, .3, 1., fw.y / .11)), lv);
  }
  // ---- crown ----
  if (part == 2) {
    float yc = v - (H - crown);
    int top_ = int(s12.z + .5);
    if (top_ == 1) {
      float k = pulse(yc / .24, 0., .42, fw.y / .24);
      alb = trim * mix(.34, 1., k) * (.9 + .2 * sg.r);
      nrm = normalize(N + B * .5 * k);
    } else if (top_ == 3) {
      float k = max(pulse((u - cor) / bay, 0., .03, fw.x / bay), pulse(yc / 1.6, 0., .025, fw.y / 1.6));
      alb = mix(trim, trim * .4, k);
      rough = .35;
      f0 = .2;
    } else if (top_ == 2) {
      float k = max(pulse((u - cor) / bay * max(panes.x, 1.), 0., .05, fw.x / bay * max(panes.x, 1.)), pulse(yc / max(crown / max(floor(crown / fh + .5), 1.), .5), 0., .04, fw.y / fh));
      gl = 1. - k;
      gm = 0.;
      alb = mix(alb, trim, 1.);
      glassC = s3.rgb * (uSkyCol * .5 + uSunCol * max(sT.z, 0.) * sunIn * .12) + s14.rgb * s14.w * uNight * (.30 + .7 * exp(-yc / (crown * .5)));
    }
    float cop = cov(yc - crown + .16, fw.y);
    if (top_ != 2) alb = mix(alb, mix(wallc, vec3(.62), .25) * (.8 + .3 * st.g), cop * .8);
    ao = 1.;
  }
  // ---- the opening ----
  vec2 pp = vec2(0.), pf = vec2(0.);  // pane and place in it
  float op = 0.;
  if (!solid) {
    vec2 slab_ = vec2(f.x, f.y);
    float rd = s4.w * step(.5, float(part == 0));
    vec2 hf = vec2(o.y - o.x, o.w - o.z) * .5, qc = abs(f - vec2(o.x + o.y, o.z + o.w) * .5) - hf + rd;
    float sdR = rd - length(max(qc, 0.)) - min(max(qc.x, qc.y), 0.);
    op = march > 0. ? cov(sdR, aa) : 1.;
    float flat_ = pulse(c.x, o.x / bx, o.y / bx, fw.x / bx) * pulse(c.y, o.z / fy, o.w / fy, fw.y / fy);
    op = mix(flat_, op, march);
    // where the ray ends up: a side of the opening, or the plane at its back
    float zx = sl.x > 0. ? (o.y - f.x) / sl.x : sl.x < 0. ? (o.x - f.x) / sl.x : 1e3, zy = sl.y > 0. ? (o.w - f.y) / sl.y : sl.y < 0. ? (o.z - f.y) / sl.y : 1e3;
    zx = max(zx, 0.);
    zy = max(zy, 0.);
    float zh = min(rec, min(zx, zy));
    float jamb = march * cov((rec - min(zx, zy)) * (zx < zy ? abs(sl.x) : abs(sl.y)), aa);
    vec2 q = f + sl * rec;
    vec4 g = vec4(o.x + ins.x, o.y - ins.x, o.z + ins.y, o.w - ins.z);
    vec2 gq = clamp(q, g.xz, g.yw), cells = max(panes, vec2(1.)), pc = (gq - g.xz) / (g.yw - g.xz) * cells;
    pp = min(floor(pc), cells - 1.);
    pf = pc - pp;
    vec2 pw = fw / (g.yw - g.xz) * cells;
    float inG = cov(min(min(q.x - g.x, g.y - q.x), min(q.y - g.z, g.w - q.y)) + aa * .5, aa);
    vec2 bar = vec2(mul) / (g.yw - g.xz) * cells;
    float mu = max(pulse(pc.x + bar.x * .5, 0., bar.x, pw.x), pulse(pc.y + bar.y * .5, 0., bar.y, pw.y));
    float ed = min(min(q.x - g.x, g.y - q.x), min(q.y - g.z, g.w - q.y));
    float frm = open_ ? 0. : max(mu, 1. - cov(ed - fr, aa));
    frm = mix((1. - (1. - 2. * fr / (g.y - g.x)) * (1. - 2. * fr / (g.w - g.z))) + mul * (cells.x - 1.) / (g.y - g.x), frm, march);
    // sun past the edges of the opening
    vec2 h = f + sl * zh, ex = h + so * zh;
    float through = mix(.72, cov(min(min(ex.x - o.x, o.y - ex.x), min(ex.y - o.z, o.w - ex.y)), .03 + zh * .03), march);
    float deep = 1. - .55 * smoothstep(0., 1., zh / max(min(o.y - o.x, o.w - o.z), .3)) * march;
    vec3 jn = zx < zy ? -sign(sl.x) * T : -sign(sl.y) * B;
    vec3 back = mix(wallDirty, trim, frm * inG);  // solid wall round the glass, then its frame
    if (balE > 0. || rec > .8) {  // what people leave on a balcony
      float r = h21(cid + 9.);
      vec2 ac = q - vec2(r < .5 ? o.x + .55 : o.y - .55, o.z + .42);
      float bx_ = rect(ac, vec2(-.42, -.3), vec2(.42, .3), aa) * step(r, .7) * (part == 0 ? 1. : 0.);
      back = mix(back, vec3(.62, .62, .59) * (1. - .75 * smoothstep(.27, .24, length(ac - vec2(-.1, 0.)))) , bx_);
      inG *= 1. - bx_;
      float cl = rect(q, vec2(o.x + .5, o.w - 1.25), vec2(o.y - .5, o.w - .35), aa) * step(.80, r) * (night == 3 ? 1. : 0.);
      vec2 cq = vec2(floor(q.x / .42), 0.);
      cl *= step(.25, h21(cq + r)) * step(o.w - .35 - .5 - .4 * h21(cq + r * 3.), q.y);
      back = mix(back, .12 + .75 * h22(cq + r * 7.).xyx, cl);
      inG *= 1. - cl;
    }
    vec3 oa = mix(back, wallDirty * (zy < zx && sl.y > 0. ? .8 : 1.), jamb);
    vec3 on = normalize(mix(N, jn, jamb));
    float oao = mix(1., deep * (zy < zx && sl.y > 0. && zy < rec ? .62 : 1.), march) * (open_ ? .8 : 1.);
    float og = (1. - frm) * inG * (1. - jamb);
    if (shut > 0.) {  // roller shutter: rolled up, half way or down
      float k = h21(ci * 3.3 + sd * 171.), lo = k < .72 ? o.z : k < .82 ? mix(o.z, o.w, .45) : o.w;
      float dn = cov(q.y - lo, aa) * (1. - jamb);
      vec3 pc_ = h11(k * 71.) < .55 ? vec3(.44, .46, .47) : h11(k * 71.) < .8 ? vec3(.20, .30, .42) : vec3(.42, .38, .30);
      float ribs = fract(q.y / .085);
      oa = mix(oa, pc_ * (.8 + .3 * sg.r) * mix(1., .62 + .55 * ribs, fine), dn);
      on = normalize(on + B * (ribs - .5) * .5 * dn * fine);
      og *= 1. - dn;
      night = 0;
    }
    // compose wall plane and opening
    alb = mix(alb, oa, op);
    nrm = normalize(mix(nrm, on, op));
    ao *= mix(1., oao, op);
    sun *= mix(1., through, op);
    seeR = mix(rough, .6, op);
    rough = seeR;
    f0 = mix(f0, .04, op);
    metal *= 1. - op;
    gl = og * op;
    // ---- behind the glass ----
    if (gl > .004) {
      vec2 id = cid * 7. + pp;
      vec2 tl = h22(id + sd * 61.) - .5;
      n2 = open_ ? N : normalize(N + (T * tl.x + B * tl.y) * .020 + (T * (pf.x - .5) + B * (pf.y - .5)) * .016 * march);
      vec3 tr = mix(vec3(1.), s3.rgb / max(max(s3.r, max(s3.g, s3.b)), .02), .30);  // glass tints what lies behind it only a little
      if (part == 1) tr = mix(tr, vec3(.95), .7);
      tr *= part == 1 ? .85 : .72 * (1. - s6.w * (1. - uNight));  // mirror glass hides the room by day
      vec3 day = (uSkyCol * .55 + uGndCol * .35 + uSunCol * max(sT.z, 0.) * sunIn * through * .30) * .75;
      vec2 pxc = vec2(fw.x / bx, fw.y / fy);
      float blind;
      vec3 lamp = windowLight(night, cid, sd, lit_, warm, pxc, max(zone, 1.) * max(1., floor(9. / (bx * max(zone, 1.)))), blind) * mix(1.12, 2.2, uNight);
      lamp *= mix(uNight, 1., part == 1 || open_ ? .35 : .12);
      float rb = max(zone, 1.), rx = mod(cid.x, rb) * bx + q.x;
      float sdm = h21(vec2(floor(cid.x / rb), ci.y) + sd * 37. + float(part) * 5.);
      vec3 R = vec3(rb * bx, fy - .02, depth);
      vec3 ins_ = roomSeen(vec2(rx, max(q.y, .02)), normalize(vec3(sl, 1.)), R, room, sdm, day, lamp, mix(1., aa, march));
      if (open_) { tr = vec3(1.); }
      else if (curtain > 0. && part == 0) {
        float cv = 0.;
        vec3 cc = vec3(0.);
        vec3 onC = uSkyCol * .30 + uGndCol * .18 + uSunCol * max(sT.z, 0.) * sunIn * through * .34;
        if (room == R_OFFICE) {  // blinds, let down by different amounts
          float r = h21(vec2(floor(cid.x * max(panes.x, 1.) + pp.x), ci.y) + sd * 3.), k = r < curtain ? .15 + .85 * h11(r * 57.) : 0.;
          float lo = mix(g.w, g.z, k);
          cv = cov(q.y - lo, aa) * step(.01, k) * .93;
          float sla = mix(.75, .55 + .45 * fract(q.y / .05), fine);
          cc = vec3(.60, .59, .55) * sla * onC + lamp * .42 * sla;
        } else {
          float r = h21(vec2(floor(cid.x / rb), ci.y) + sd * 3.), w_ = rb * bx, x = rx / w_;
          float half_ = r < curtain * .75 ? .52 : mix(.06, .34, h11(r * 91.)), e = min(x, 1. - x);
          float fold = .5 + .5 * sin(rx * 34. + 3. * sin(rx * 5.));
          cv = cov((half_ - e) * w_, aa);
          float k = h11(r * 33. + sd);
          vec3 ca = k < .45 ? vec3(.66, .60, .49) : k < .62 ? vec3(.44, .46, .50) : k < .74 ? vec3(.42, .22, .18) : k < .84 ? vec3(.40, .45, .44) : vec3(.74, .72, .68);
          cc = ca * mix(.8, .55 + .5 * fold, march) * onC + ca * lamp * (.75 + .25 * fold);
          float sheer = step(.6, h11(r * 17.)) * (1. - cv) * .55;
          ins_ = mix(ins_, vec3(.66) * onC * .8 + lamp * .55, sheer);
        }
        cc = mix(cc, vec3(.5) * onC + lamp * .35, 1. - march);
        ins_ = mix(ins_, cc, cv);
      }
      glassC = ins_ * tr + s3.rgb * (uSkyCol * .22 + uSunCol * max(sT.z, 0.) * sunIn * through * .06);
      gm = open_ ? 0. : 1.;
    }
  }
  // ---- glass or panel between the windows ----
  if (part == 0 && span > 0 && !blank) {
    float m = solid && pat > 0 ? 1. : pulse(c.x, side / bx, 1. - side / bx, fw.x / bx) * step(side, bx);
    m *= 1. - op * step(.5, float(!solid));
    if (span == 1) {
      float k = pulse(c.x * max(panes.x, 1.) + .02, 0., .045, fw.x / bx * max(panes.x, 1.));
      vec2 id = vec2(floor(c.x * max(panes.x, 1.)), ci.y + .5);
      vec3 ns_ = normalize(N + (T * (h21(id + sd) - .5) + B * (h21(id * 1.7 + sd) - .5)) * .022);
      float a = m * (1. - k), t = a / max(a + gl, 1e-3);
      n2 = normalize(mix(n2, ns_, t));
      glassC = mix(glassC, s3.rgb * (uSkyCol * .55 + uGndCol * .25 + uSunCol * max(sT.z, 0.) * sunIn * .25), t);
      alb = mix(alb, trim, m);
      gl = max(gl, a);
      gm = mix(gm, 1., t);
    } else {
      float k = span == 3 ? pulse(f.y / .13, 0., .45, fw.y / .13) : 1.;
      alb = mix(alb, trim * (.9 + .2 * sg.r) * mix(.32, 1., k), m);
      rough = mix(rough, .4, m);
      f0 = mix(f0, .12, m);
      nrm = normalize(mix(nrm, N, m));
    }
  }
  // ---- what stands out from the wall: slab edges and balcony floors, louvres, fins ----
  float shadowed = 1.;
  if (part == 0) {
    float W_ = c.x * bx;
    if (slabH > 0.) {
      vec3 h = slats(y, sl.y, max(slabE, .001), fy, slabH, fw.y);
      float inr = step(0., c.x) * step(c.x, nx), a = h.x * (slabE > .3 ? inr : 1.);
      vec3 cA = slabE > 0. && balE > 0. ? wallDirty * 1.05 : mix(wallDirty * 1.06, trim, step(.5, float(span == 2 || mat_ == 7)));
      float wgt = a / max(a + (1. - gl) * (1. - a), 1e-3);
      vec3 nn = normalize(N * h.z + (1. - h.z) * -sign(sl.y) * B + 1e-3);
      alb = mix(alb, cA * mix(sl.y > 0. ? .8 : 1., 1., h.z), wgt);
      nrm = normalize(mix(nrm, nn, a));
      ao = mix(ao, mix(.55, 1., h.z), a);
      sun = mix(sun, 1., a);
      gl *= 1. - a;
      if (slabE > .02) {
        vec3 k = slats(y, -so.y, slabE, fy, slabH, .05 + slabE * .05);
        shadowed *= 1. - (so.y > 0. ? k.x : 0.) * (1. - a) * .97;
        ao *= 1. - .35 * smoothstep(slabE * 1.6, 0., fy - f.y) * (1. - a) * min(slabE, 1.);
      }
    }
    if (louE > 0.) {
      float per = fy / s7.x;
      vec3 h = slats(y - per * .5, sl.y, louE, per, s7.y, fw.y);
      float a = h.x, wgt = a / max(a + (1. - gl) * (1. - a), 1e-3);
      alb = mix(alb, trim * mix(.75, 1., h.z), wgt);
      nrm = normalize(mix(nrm, normalize(N * h.z + (1. - h.z) * -sign(sl.y) * B + 1e-3), a));
      sun = mix(sun, 1., a);
      ao = mix(ao, .8, a);
      gl *= 1. - a;
      shadowed *= 1. - slats(y - per * .5, -so.y, louE, per, s7.y, .06).x * (1. - a) * .95;
    }
    if (finE > 0.) {
      float per = bx * s6.x, x = W_ + s6.y * .5;
      vec3 h = slats(x, sl.x, finE, per, s6.y, fw.x);
      float a = h.x * step(-.2, W_) * step(W_, nx * bx + .2), wgt = a / max(a + (1. - gl) * (1. - a), 1e-3);
      vec3 nn = normalize(N * h.z + (1. - h.z) * -sign(sl.x) * T + 1e-3);
      alb = mix(alb, trim * mix(.8, 1., h.z), wgt);
      nrm = normalize(mix(nrm, nn, a));
      sun = mix(sun, 1., a);
      ao = mix(ao, .7 + .3 * h.z, a);
      rough = mix(rough, .4, a);
      f0 = mix(f0, .12, a);
      gl *= 1. - a;
      shadowed *= 1. - slats(x, -so.x, finE, per, s6.y, .04 + finE * .05).x * (1. - a) * .97;
    }
  }
  sun *= shadowed * sunIn;
  vec3 col = shade(alb, nrm, V, vP, rough, metal, f0, ao, sun);
  if (gl > .004) {
    float nv = max(dot(n2, V), .02), F = gm * (s3.w + (1. - s3.w) * pow(1. - nv, 5.));
    if (part == 1) F = gm * (.05 + .95 * pow(1. - nv, 5.));
    vec3 R = reflect(-V, n2);
    vec3 G = glassC * (1. - F) + cityEnv(R, vP, mix(.14, .02, march)) * F;
    G += uSunCol * pow(max(dot(n2, normalize(V + uSun)), 0.), 900.) * 14. * F * sunIn * step(0., sT.z);
    G += screenLight(N, vP) * F * .3;
    col = mix(col, G, gl);
  }
  // ---- balcony parapet, nearest of all ----
  if (part == 0 && rail > 0) {
    vec2 q = vec2(c.x * bx, f.y) - sl * balE;
    float fl = floor(q.y / fy);
    q.y -= fl * fy;
    float inr = step(0., q.x) * step(q.x, nx * bx);
    if (balE == 0.) inr *= op;
    vec4 r = railing(rail, q - vec2(0., slabH), s8.y, fw, wallDirty * 1.03, trim);
    if (r.a * inr > .003) {
      vec3 rc = shade(r.rgb, N, V, vP, rail == 1 ? .15 : .6, 0., rail == 1 ? .08 : .04, 1., sunIn);
      col = mix(col, rc, r.a * inr);
    }
  }
  // ---- lights fixed to the building ----
  int led = int(s15.w + .5);
  if (uNight > .01) {
    if (part == 2 && int(s12.z + .5) != 2) col += alb * s14.rgb * s14.w * uNight * (.2 + 1.5 * exp(-(v - H + crown) / (crown * .45 + .3)));
    float e = 0., t = uTime;
    if (led == 1 && part != 1) e = pulse(c.y / s17.x, 0., .10 / (fy * s17.x), fw.y / (fy * s17.x)) * step(0., y);
    else if (led == 2 && part != 1) e = pulse((c.x + .03) / s17.x, 0., .10 / (bx * s17.x), fw.x / (bx * s17.x));
    else if (led == 3) e = cov(.22 - min(u, L - u), fw.x);
    else if (led == 4 && part == 0) {
      vec2 g = vec2(ci.x * .11, ci.y * .13);
      float a = sin(g.x * 2.1 + t * .5 + sin(g.y * 1.7 - t * .3) * 2.) + sin(g.y * 2.6 - t * .7) * .7;
      vec3 pal = .5 + .5 * cos(6.283 * (a * .22 + t * .02 + vec3(0., .16, .36)));
      col += pal * s15.rgb * s17.y * uNight * smoothstep(-.6, 1.2, a) * mix(.10, rect(f, vec2(.1, .02), vec2(bx - .1, .30), aa) * 1.8, march);
    }
    else if (led == 5 && part != 1) {  // threads of light that start at the top and pour down, each at its own pace
      float x = (c.x + .03) / s17.x, r = h11(floor(x + .5) * 1.7 + 3.1), tip = 1. - (.25 + .7 * r) * (.72 + .28 * sin(t * (.11 + .13 * r) + r * 40.));
      e = pulse(x, 0., .32 / (bx * s17.x), fw.x / (bx * s17.x)) * smoothstep(tip - .02, tip + .55, v / H);
    }
    if (led > 0 && led != 4) col += s15.rgb * s17.y * e * uNight * 2.2;
  }
  return col + emis;
}
void main() {
  vec3 c = facade();
  gl_FragColor = vec4(c.r + c.g + c.b >= 0. ? min(c, vec3(60.)) : vec3(0.), 1.);  // one bad pixel would spread through bloom and antialiasing
}
`;
// The same wall for Windows, whose compiler gives up on the full one: every branch only chooses colour, normal, gloss and glass, and the light
// falls once, at the end. Rooms are a ceiling, a floor and a back wall without furniture.
const SLIM = `
#define R_OFFICE 1
#define R_SHOP 4
#define R_PARK 5
#define R_LOBBY 6
float rect(vec2 p, vec2 a, vec2 b, float w) {
  vec2 e = min(p - a, b - p);
  return cov(min(e.x, e.y), w);
}
// coverage of [0, s] in a repeating unit cell, for two directions at once
vec2 pulse2(vec2 x, vec2 s, vec2 w) {
  w = max(w, 1e-4);
  vec2 p = x + w * .5, q = x - w * .5;
  return clamp((floor(p) * s + min(fract(p), s) - floor(q) * s - min(fract(q), s)) / w, 0., 1.);
}
// light in the window at (bay, floor), decided by floor, zone and window as in the full version, averaged where windows get small
vec3 windowLight(int kind, vec2 ij, float sd, float amount, float warm, vec2 px, float zone, float patches) {
  vec2 s = smoothstep(vec2(.55, .6), vec2(1.5, 1.7), px);  // windows, floors too small to tell apart
  float far = max(s.x, s.y), lp = clamp(uLitP * amount, 0., 1.), r = h21(ij + sd * 71.), q = fract(r * 57.3), rz = h21(vec2(floor(ij.x / zone) * 1.9, ij.y) + sd * 13.), w = warm, l = 0.;
  patches = mix(1., clamp(patches * 4.6 - 1.1, .25, 2.9), max(s.y, s.x * .5)) * (1. + .75 * s.y);
  if (kind == 1) {  // offices: whole floors, half floors, nobody
    float ten = h21(vec2(floor(ij.y * .5 + sd * 7.) * 1.3, sd * 97.)), f = h21(vec2(ij.y * 1.7 + 5., sd * 53.));
    float pz = f < lp * mix(.24, .42, uNight) ? .94 : f < lp * mix(.66, .82, uNight) ? mix(.36, .44, uNight) : .06, on = step(rz, pz);
    l = mix(mix(on * (r < .92 ? .92 : .12) + .05, pz * .862 + .058, s.x), lp * mix(.37, .56, uNight) + .06, s.y) * (.55 + .5 * ten) * patches;
    w = mix(ten * .78 + .13 * uNight, .35 + .15 * uNight, s.y * .8) + (warm - .5) * .7;
  } else if (kind == 5) l = .9 * smoothstep(.1, .5, uLitP) * amount;
  else if (kind == 4) {
    w = warm + (rz - .5) * .9;
    l = mix(step(r, .15 + lp) * (.35 + .75 * rz), min(.15 + lp, 1.) * .72, far);
  } else if (kind > 0) {  // homes and hotel rooms; now and then only the television is on
    float p = lp * (.48 + .09 * uNight), on = step(r, p), tv = step(.3, uNight) * step(abs(q - .895), .035);
    l = mix(on * (.30 + .95 * q * q) + .012, p * .62 + .012, far * .9) * patches;
    w = mix(kind == 2 ? .72 + .28 * q + warm - .7 : q < .30 ? q * .5 : .5 + q * .55 + warm - .7, .82, far * .85) - tv * (1. - far);
  }
  return kelvin(clamp(w, 0., 1.)) * l;
}
void main() {
  int sid = int(vS.x + .5);
  vec4 s1 = ST(1), s3 = ST(3), s9 = ST(9), s10 = ST(10), s14 = ST(14);
  int mat_ = int(s1.w + .5);
  vec3 N = normalize(vN), Vd = uCam - vP;
  float dist = length(Vd), L = vS.z, H = vS.w, sd = vS.y, u = vU.x, v = vU.y;
  vec3 V = Vd / dist, T = normalize(vec3(N.z, 0., -N.x) + vec3(1e-5, 0., 0.)), B = cross(N, T);
  vec2 dux = dFdx(vU), duy = dFdy(vU), fw = vec2(length(vec2(dux.x, duy.x)), length(vec2(dux.y, duy.y))) + 1e-4;
  float aa = max(fw.x, fw.y), fine = 1. - smoothstep(60., 220., dist);
  bool scaly = mat_ == 16, roof = !scaly && (N.y > .6 || mat_ > 8);
  vec4 nA = ns(scaly ? vU * .013 + sd : roof ? vU * .017 + sd : vec2(u * .41 + sd * 9., v * .021 + sd)),
       nB = ns(scaly ? vU * vec2(.045, .09) : roof ? vU * .13 : vec2(u * .057 + sd, v * .043)), nC = ns(vU * (roof ? .47 : .09));
  float sunIn = sunAtPoint(vP, N), rough = s10.z, f0 = s10.w, metal = 0., ao = 1., sun = 1., gl = 0., gm = 0., gf = s3.w;
  // lines of a grid: shingles, sheets and boards of a roof, joints of the cladding
  vec2 J = scaly ? max(s9.xy, vec2(.2)) : !roof ? (mat_ == 6 ? vec2(.14, 0.) : s9.xy) :
           mat_ == 10 ? vec2(1.9, 12.) : mat_ == 11 ? vec2(2.4, .145) : mat_ == 13 ? vec2(.25, 6.) : s9.x > 0. ? s9.xy : vec2(3.), jo = step(1e-3, J);
  J = max(J, vec2(1e-3));
  vec2 jw = fw / J, jl = scaly ? vec2(.035, .09) : roof ? vec2(.010, mat_ == 11 ? .08 : .008) : (mat_ == 6 ? .01 : s9.w) / J,
       q9 = (scaly || roof ? vU : vec2(u - vG.x, v) + .5 * jl * J) / J;
  q9.x += scaly ? .5 * mod(floor(q9.y), 2.) : roof ? 0. : floor(q9.y) * s9.z * jo.y;
  vec2 i9 = floor(q9) * jo, l9 = pulse2(q9, jl, jw) * jo;
  float r9 = h21(i9 + 3.);
  vec3 wallc = s1.rgb * vT.rgb * 2., alb = wallc, nrm = N, n2 = N, glassC = vec3(0.), emis = vec3(0.);
  vec2 tilt = vec2(0.);
  if (scaly) {
    float k = 1. - smoothstep(.22, .75, jw.y), r = r9, up = smoothstep(.44, .56, fract(q9.y)) * 2. - 1.;
    float mo = sin(dot(vU, vec2(.17, .52)) + 5. * nB.r + 14. * dot(V, T)) * sin(dot(vU, vec2(-.11, .37)) + 9. * dot(V, B));
    alb *= (.86 + .20 * nA.r) * (1. + (r - .5) * .34 * k) * (1. - .55 * k * max(l9.y, .7 * l9.x)) * (1. + .11 * mo);
    tilt = vec2((r - .5) * .14, -up * .26) * k + vec2(0., .03 * mo);
    rough = mix(.66, .30, k);
    metal = .53;
    f0 = .30;
    float up_ = max(vP.y - 8., 0.), x = (fract(u / 5.4) - .5) * 5.4 / (.55 + .17 * up_), form = .62 + .38 * dot(N, vec3(.42, -.30, .86)), hi = smoothstep(48., 110., vP.y);
    float wash = (.05 + 2.1 * exp(-up_ / 13.) * mix(.40 + .95 * exp(-x * x), 1., smoothstep(12., 40., up_)) + .52 * hi) * form * (1. - .62 * max(N.y, 0.));
    emis = alb * mix(s14.rgb, vec3(1., .93, .86), hi * .6) * (s14.w * wash * uNight * (.90 + .10 * mo + (.45 * up + .3 * r) * k));
  } else if (roof) {
    float near = 1. - smoothstep(40., 160., dist), t = uTime * .35;
    float lx = l9.x, ly = l9.y;
    rough = .92;
    f0 = .03;
    if (mat_ == 9) alb = mix(alb * (.78 + .44 * nB.r), vec3(.10, .115, .07), .5 * smoothstep(.55, .72, nA.g));
    else if (mat_ == 10) { alb *= (.84 + .30 * nA.r) * (1. - .28 * max(lx, ly)); rough = .62; }
    else if (mat_ == 11) { alb *= mix(1., .72 + .56 * r9, 1. - smoothstep(.4, 1.2, jw.y)) * (1. - .6 * ly); rough = .7; }
    else if (mat_ == 12) { alb *= (.55 + .9 * nB.g) * (.8 + .4 * nC.r); tilt = (nC.rg - .5) * .9 * near; }
    else if (mat_ == 13) {
      tilt.x = cos(fract(q9.x) * 6.2831) * .55 * (1. - smoothstep(.2, .7, jw.x));
      alb = mix(alb * (.86 + .25 * nA.r) * (1. - .22 * ly), vec3(.22, .10, .05), .75 * smoothstep(.60, .78, nB.r * .55 + nA.b * .5) * s10.x);
      rough = .42;
      f0 = .16;
    } else if (mat_ == 14) {
      vec4 w1 = textureLod(tNoise, vU * .11 + t * vec2(.03, .02), WLOD(aa, .11));
      tilt = (w1.rg - .5) * .2;
      emis = alb * uNight * vec3(.75, 1., 1.05) * .9 * smoothstep(.08, .25, alb.g);
      alb *= .95 + .4 * smoothstep(.55, .75, w1.b);
      rough = .06;
    } else alb *= (.70 + .46 * nA.r + .18 * (nB.g - .5)) * (1. - .30 * smoothstep(.50, .70, nA.b)) * (1. - .35 * max(lx, ly));
    alb = mix(alb, alb * vec3(.52, .50, .46), s10.x * smoothstep(.50, .74, nA.b * .7 + nB.b * .35));
    float pud = mat_ >= 12 && mat_ <= 14 ? 0. : smoothstep(.97, .995, N.y) * uWet * smoothstep(.47, .58, .6 * nB.a + .4 * nA.g) * smoothstep(.55, 0., s10.w);
    rough = mix(rough, .05, pud);
    f0 = mix(f0, .05, pud);
    alb *= 1. - .5 * pud;
    tilt *= 1. - .9 * pud;
    T = vec3(1., 0., 0.);
    B = vec3(0., 0., 1.);
  } else {
    vec4 s0 = ST(0), s2 = ST(2), s4 = ST(4), s5 = ST(5), s6 = ST(6), s7 = ST(7), s8 = ST(8), s11 = ST(11), s12 = ST(12), s13 = ST(13), s15 = ST(15), s16 = ST(16), s17 = ST(17);
    vec3 trim = s2.rgb, d = vec3(dot(-V, T), dot(-V, B), max(dot(V, N), .05)), sT = vec3(dot(uSun, T), dot(uSun, B), dot(uSun, N));
    vec2 sl = d.xy / d.z, so = sT.xy / max(sT.z, .06);
    float cor = vG.x, gnd = vG.z, fh = vG.w, bay = abs(vG.y), crown = vK, bx = bay, fy = fh, y = v - gnd;
    float side = s0.x, sill = s0.y, head = s0.z, rec = s0.w, fr = s2.w, mul = s4.z, zone = max(s13.z, 1.), curtain = s13.y, slabE = s5.y, finE = s6.z, louE = s7.z, lit_ = s11.y, warm = s11.z, shut = 0.;
    bool blank = vG.y < 0.;
    int part = v < gnd ? 1 : v > H - crown ? 2 : 0, room = int(s11.w + .5), night = int(s11.x + .5), street = 0, span = int(s5.w + .5), rail = int(s8.x + .5), pat = int(s13.w + .5);
    vec2 panes = max(s4.xy, vec2(1.));
    vec3 ins = s16.xyz;
    if (part == 1) {  // the street storey has its own bays
      street = int(s12.x + .5);
      bx = (L - 2. * cor) / max(1., floor((L - 2. * cor) / s12.y + .5));
      fy = gnd;
      y = v;
      float r = h21(vec2(floor((u - cor) / bx), sd * 211.));
      if (street == 2) street = r < .58 ? 1 : r < .86 ? 3 : 7;
      slabE = finE = louE = curtain = 0.;
      rail = span = pat = 0;
      zone = lit_ = 1.;
      ins = vec3(0.);
      fr = .055;
      mul = .05;
      warm = .3 + .6 * r;
      room = R_SHOP;
      night = 4;
      panes = vec2(max(2., floor(bx / 1.5)), 1.);
      if (street == 1) { side = .14; sill = .18; head = min(1.15, gnd * .3); rec = .28; }
      else if (street == 3) { side = .12; sill = .05; head = min(.95, gnd * .28); rec = .16; shut = 1.; night = 0; panes = vec2(1.); }
      else if (street == 4) { side = .28; sill = .04; head = .45; rec = .85; room = R_LOBBY; night = 5; warm = .75; panes.y = 2.; }
      else if (street == 5) { side = .32; sill = 0.; head = .55; rec = 2.6; ins = vec3(0., .2, .7); }
      else if (street == 6) { side = .22; sill = .95; head = .45; rec = .3; room = R_PARK; night = 5; lit_ = .32; warm = .25; panes = vec2(1.); }
      else side = 99.;
    }
    if (blank) { slabE = finE = louE = 0.; rail = 0; }
    // ---- cell of the grid, and the opening in it ----
    vec2 c = vec2((u - cor) / bx, y / fy);
    float nx = floor((L - 2. * cor) / bx + .5);
    if (pat == 3) c.x += .5 * step(.5, mod(floor(c.y), 2.));
    vec2 ci = floor(c), f = (c - ci) * vec2(bx, fy), cid = ci + vec2(floor(sd * 40.), 0.);
    float rp = h21((pat == 4 ? vec2(ci.x, 0.) : ci) + sd * 77.);
    if (pat == 5) side = clamp(side * mix(.3, 2.6, rp), .04, bx * .42);
    if (part == 2 || blank || c.x < 0. || c.x >= nx + .5 * step(2.5, float(pat)) * step(float(pat), 3.5) || (pat == 1 && mod(ci.x, 2.) > .5) || ((pat == 2 || pat == 4) && rp < s16.w)) side = 99.;
    vec4 o = vec4(side, bx - side, sill, fy - head);
    bool solid = o.y - o.x < .12 || o.w - o.z < .12;
    vec2 cw = fw / vec2(bx, fy);
    float march = 1. - smoothstep(.10, .34, max(cw.x, cw.y));
    // ---- cladding ----
    float ln = max(l9.x, l9.y), any_ = max(jo.x, jo.y), keep = (1. - smoothstep(.3, 1.2, max(jw.x * jo.x, jw.y * jo.y))) * any_;
    alb *= 1. + (mat_ == 6 ? .5 : s10.y) * (r9 - .5) * keep;
    alb = mix(alb, alb * (mat_ == 5 ? 1.7 : .42), ln * (mat_ == 2 || mat_ == 5 ? .55 : .75));
    tilt = vec2(r9 - .5, fract(r9 * 37.) - .5) * keep * (mat_ == 3 ? .035 : mat_ == 2 ? .09 : .012);
    alb *= mat_ == 1 || mat_ == 8 ? .80 + .30 * nC.r : mat_ == 3 || mat_ == 2 || mat_ == 7 ? 1. : .91 + .16 * nC.r;
    if (mat_ == 4) { rough = .45; f0 = .05; }
    else if (mat_ == 6) rough = .6;
    else if (mat_ == 3) { metal = .35; rough = .38; f0 = .25; }
    else if (mat_ == 2) { rough = .28; f0 = .06; }
    else if (mat_ == 7) { rough = .08; f0 = .10; }
    // ---- rain leaves its dirt ----
    float dirt = clamp(s10.x + vT.a, 0., 1.4), below = part == 0 && !solid ? smoothstep(sill + .02, 0., f.y) * step(o.x, f.x) * step(f.x, o.y) : 0.;
    float run = smoothstep(.44, .74, nA.r * .75 + .15) * (.14 + .75 * below + .95 * exp(-(H - v) / (.8 + 6. * nB.a)) + .5 * exp(-v / 1.2)), moss = smoothstep(.50, .74, nB.r * .62 + nB.b * .42);
    alb = mix(alb, alb * vec3(.40, .37, .33), clamp(dirt * (run * .72 + moss * .42), 0., .85)) * (1. - .35 * dirt * exp(-v / .5));
    vec3 wallDirty = alb;
    if (part == 1 && !solid && (street == 1 || street == 3 || street == 5)) {  // ready-made shop signs
      float fa = rect(f, vec2(.07, fy - head + .10), vec2(bx - .07, fy - .12), aa), r = floor(h21(vec2(ci.x * 3.1, sd * 401.)) * 128.);
      vec2 qs = vec2(f.x - .07, f.y - fy + head - .10) / vec2(bx - .14, head - .22), k = vec2(.98, -.94) * uFascia.zw / vec2(bx - .14, head - .22);
      vec2 uv = uFascia.xy + (vec2(mod(r, 8.), floor(r / 8.)) + vec2(qs.x, 1. - qs.y) * vec2(.98, .94) + vec2(.01, .03)) * uFascia.zw;
      vec3 sc = textureGrad(tSign, uv, dux * k, duy * k).rgb;
      sc *= sc;
      alb = mix(alb, sc * .75, fa);
      rough = mix(rough, .35, fa);
      emis += sc * (fa * uNight * step(h11(r + sd * 9.), .82) * step(.4, uLitP) * 1.25);
    }
    if (part == 2) {  // ---- crown ----
      float yc = v - (H - crown), pn = max(panes.x, 1.);
      int top_ = int(s12.z + .5);
      vec2 per = top_ == 1 ? vec2(1e4, .24) : top_ == 3 ? vec2(bay, 1.6) : vec2(bay / pn, max(crown / max(floor(crown / fh + .5), 1.), .5)), wd = top_ == 1 ? vec2(0., .58) : top_ == 3 ? vec2(.03, .025) : vec2(.05, .04);
      vec2 k2 = pulse2(vec2(u - cor, yc) / per, wd, fw / per);
      float k = max(k2.x, k2.y);
      if (top_ > 0) alb = trim * mix(1., top_ == 1 ? .34 : top_ == 3 ? .4 : 1., k);
      if (top_ == 3) { rough = .35; f0 = .2; }
      if (top_ == 2) {
        gl = 1. - k;
        glassC = s3.rgb * (uSkyCol * .5 + uSunCol * max(sT.z, 0.) * sunIn * .12) + s14.rgb * s14.w * uNight * (.30 + .7 * exp(-yc / (crown * .5)));
      } else {
        alb = mix(alb, mix(wallc, vec3(.62), .25) * (.8 + .3 * nA.g), cov(yc - crown + .16, fw.y) * .8);
        emis += alb * s14.rgb * s14.w * uNight * (.2 + 1.5 * exp(-yc / (crown * .45 + .3)));
      }
    }
    float op = 0.;
    if (!solid) {
      float rd = s4.w * step(float(part), .5);
      vec2 hf = vec2(o.y - o.x, o.w - o.z) * .5, qc = abs(f - (o.xz + o.yw) * .5) - hf + rd;
      op = mix(clamp(2. * hf.x / bx, 0., 1.) * clamp(2. * hf.y / fy, 0., 1.), cov(rd - length(max(qc, 0.)) - min(max(qc.x, qc.y), 0.), aa), march);
      // where the ray ends up: a side of the opening, or the plane at its back
      vec2 zz = max((mix(o.xz, o.yw, step(0., sl)) - f) / (sl + step(abs(sl), vec2(1e-4)) * 3e-4), 0.);
      float zn = min(zz.x, zz.y), zh = min(rec, zn), jamb = march * cov((rec - zn) * (zz.x < zz.y ? abs(sl.x) : abs(sl.y)), aa);
      vec2 q = f + sl * rec;
      vec4 g = vec4(o.x + ins.x, o.y - ins.x, o.z + ins.y, o.w - ins.z);
      vec2 gs = g.yw - g.xz, pc = (clamp(q, g.xz, g.yw) - g.xz) / gs * panes, pp = min(floor(pc), panes - 1.), pw = fw / gs * panes, bar = vec2(mul) / gs * panes, mu = pulse2(pc + bar * .5, bar, pw);
      float ed = min(min(q.x - g.x, g.y - q.x), min(q.y - g.z, g.w - q.y)), inG = cov(ed + aa * .5, aa);
      float frm = max(max(mu.x, mu.y), 1. - cov(ed - fr, aa));
      frm = mix(1. - (1. - 2. * fr / gs.x) * (1. - 2. * fr / gs.y) + mul * (panes.x - 1.) / gs.x, frm, march) * step(float(room), 4.5 + step(5.5, float(room)) * 9.);
      vec2 ex = f + sl * zh + so * zh;  // sun past the edges of the opening
      float through = mix(.72, cov(min(min(ex.x - o.x, o.y - ex.x), min(ex.y - o.z, o.w - ex.y)), .03 + zh * .03), march);
      float deep = 1. - .55 * smoothstep(0., 1., zh / max(min(gs.x, gs.y), .3)) * march, soffit = step(zz.y, zz.x) * step(0., sl.y);
      vec3 jn = zz.x < zz.y ? -sign(sl.x) * T : -sign(sl.y) * B;
      alb = mix(alb, mix(mix(wallDirty, trim, frm * inG), wallDirty * (1. - .2 * soffit), jamb), op);
      nrm = normalize(mix(N, jn, jamb * op) + 1e-4);
      ao *= mix(1., deep * (1. - .38 * soffit * step(zz.y, rec)), op * march);
      sun = mix(1., through, op);
      gl = (1. - frm) * inG * (1. - jamb) * op;
      if (shut > 0.) {  // roller shutter: rolled up, half way or down
        float k = h21(ci * 3.3 + sd * 171.), dn = cov(q.y - (k < .72 ? o.z : k < .82 ? mix(o.z, o.w, .45) : o.w), aa) * (1. - jamb) * op, r = fract(k * 13.);
        alb = mix(alb, (r < .55 ? vec3(.44, .46, .47) : r < .8 ? vec3(.20, .30, .42) : vec3(.42, .38, .30)) * mix(.9, .55 + .5 * fract(q.y / .085), fine), dn);
        gl *= 1. - dn;
      }
      rough = mix(rough, .6, op);
      f0 = mix(f0, .04, op);
      metal *= 1. - op;
      // ---- behind the glass ----
      vec2 id = cid * 7. + pp, tl = vec2(h21(id + sd * 61.), h21(id * 1.3 + sd * 23.)) - .5;
      bool open_ = room == R_PARK, bright = room == R_SHOP || room == R_LOBBY;
      if (!open_) n2 = normalize(N + (T * tl.x + B * tl.y) * .020);
      vec3 tr = mix(vec3(1.), s3.rgb / max(max(s3.r, max(s3.g, s3.b)), .02), part == 1 ? .1 : .30) * (part == 1 ? .85 : .72 * (1. - s6.w * (1. - uNight)));
      vec3 sunny = uSunCol * max(sT.z, 0.) * sunIn * through, day = (uSkyCol * .55 + uGndCol * .35 + sunny * .30) * .75;
      vec3 lamp = windowLight(night, cid, sd, lit_, warm, cw, zone * max(1., floor(9. / (bx * zone))), textureLod(tNoise, cid * vec2(.021, .034) + sd * 7., 3.).g);
      lamp *= mix(1.12, 2.2, uNight) * mix(uNight, 1., part == 1 || open_ ? .35 : .12);
      // a bare box: ceiling with rows of lamps when the eye looks up, floor when it looks down, back wall
      float up = step(0., sl.y), ty = max(mix(-q.y, fy - q.y, up) / (abs(sl.y) > 1e-3 ? sl.y : 1e-3), 0.), dp = part == 1 ? 6. : s13.x, tz = min(ty, dp), hit = step(ty, dp);
      vec2 rm = vec2(q.x + mod(cid.x, 8.) * bx + sl.x * tz, tz);
      float rs = h21(vec2(floor(cid.x / zone), ci.y) + sd * 37.), row = rect(fract(rm / vec2(2.4, 1.8) + rs), vec2(.2, .34), vec2(.8, .64), .08) * up * hit;
      vec2 gd = floor(vec2(rm.x / .45, (q.y + sl.y * tz) / .42));
      vec3 goods = .25 + .55 * vec3(h21(gd + rs), h21(gd * 1.3 + 7.), h21(vec2(floor(gd.x * .2), gd.y) + 3.));
      float a_ = mix(mix(.50, .28, hit), .72, up * hit), fall = exp(-tz * .42), near = smoothstep(.34, .08, aa) * march;
      vec3 seen = (bright ? mix(goods, vec3(a_), hit) : vec3(a_)) * (day * fall * .8 + lamp * (bright ? 1.15 : .72)) + lamp * row * (bright ? 1.6 : 1.9);
      vec3 mean = (open_ ? .10 : .19) * day + lamp * (bright ? .85 : open_ ? .20 : .58), inside = mix(mean, seen, near);
      if (curtain > 0. && !bright && !open_) {
        vec3 onC = uSkyCol * .30 + uGndCol * .18 + sunny * .34;
        bool office = room == R_OFFICE;
        float r = h21((office ? vec2(cid.x * panes.x + pp.x, ci.y) : vec2(floor(cid.x / zone), ci.y)) + sd * 3.), r2 = fract(r * 57.);
        float rx = mod(cid.x, zone) * bx + q.x, wr = zone * bx, half_ = r < curtain * .75 ? .52 : .06 + .28 * r2;
        float cv = office ? cov(q.y - mix(g.w, g.z, .15 + .85 * r2), aa) * step(r, curtain) * .93 : cov(half_ * wr - min(rx, wr - rx), aa);
        vec3 ca = office ? vec3(.46, .45, .42) : (r2 < .45 ? vec3(.66, .60, .49) : r2 < .62 ? vec3(.44, .46, .50) : r2 < .74 ? vec3(.42, .22, .18) : vec3(.70, .70, .66)) * mix(.8, .8 + .25 * sin(rx * 34.), near);
        inside = mix(inside, mix(vec3(.5) * onC + lamp * .35, ca * (onC + lamp * .88), march), cv);
      }
      glassC = mix(glassC, inside * (open_ ? vec3(1.) : tr) + s3.rgb * (uSkyCol * .22 + sunny * .06), op);
      gm = open_ ? 0. : 1.;
      if (part == 1) gf = .05;
    }
    // ---- glass or panel between the windows ----
    if (part == 0 && span > 0 && !blank) {
      float m = (solid && pat > 0 ? 1. : step(side, bx) * pulse(c.x, side / bx, 1. - side / bx, cw.x)) * (1. - op);
      if (span == 1) {
        float a = m * (1. - pulse(c.x * panes.x + .02, 0., .045, cw.x * panes.x)), t = a / max(a + gl, 1e-3);
        glassC = mix(glassC, s3.rgb * (uSkyCol * .55 + uGndCol * .25 + uSunCol * max(sT.z, 0.) * sunIn * .25), t);
        alb = mix(alb, trim, m);
        gl = max(gl, a);
        gm = mix(gm, 1., t);
      } else {
        alb = mix(alb, trim * (span == 3 ? mix(.32, 1., pulse(f.y / .13, 0., .45, fw.y / .13)) : 1.), m);
        rough = mix(rough, .4, m);
        f0 = mix(f0, .12, m);
      }
    }
    // ---- what stands out from the wall: slab edges or louvres, then fins, then a balcony's parapet ----
    if (part == 0) {
      bool lv = louE > 0.;
      float inr = step(0., c.x) * step(c.x, nx);
      if (finE + louE + slabE + s5.x > 0.) {  // x: fins, y: louvres or slabs
        vec2 per = vec2(bx * max(s6.x, .01), lv ? fy / s7.x : fy), e = vec2(finE, lv ? louE : max(slabE, .001)), th = vec2(s6.y, lv ? s7.y : s5.x),
             x = vec2(c.x * bx + s6.y * .5, lv ? y - per.y * .5 : y), xe = x - sl * e, a = xe - floor(xe / per) * per, there = step(vec2(1e-4), th * e);
        vec2 edge = pulse2(xe / per, th / per, fw / per), sd2 = step(th, a) * clamp((abs(sl) * e - mix(a - th, per - a, step(0., sl))) / fw + .5, 0., 1.);
        vec2 h = edge / max(edge + sd2, 1e-3), m = max(edge, sd2) * there * vec2(inr, !lv && slabE > .3 ? inr : 1.), w = m / max(m + (1. - gl) * (1. - m), 1e-3), dim = mix(vec2(.8), vec2(1.), h);
        alb = mix(mix(alb, (lv || span == 2 || mat_ == 7 ? trim : wallDirty * 1.06) * dim.y, w.y), trim * dim.x, w.x);
        nrm = normalize(mix(mix(nrm, N * h.y - (1. - h.y) * sign(sl.y) * B, m.y), N * h.x - (1. - h.x) * sign(sl.x) * T, m.x) + 1e-4);
        // their shadows on what lies behind
        vec2 fr2 = x - floor(x / per) * per, drop = clamp((e * abs(so) - mix(fr2 - th, per - fr2, step(0., so))) / (.05 + e * .05) + .5, 0., 1.) * .95 * there * step(.02, e) * (1. - m);
        sun = mix(mix(sun, 1., m.y) * (1. - drop.y), 1., m.x) * (1. - drop.x);
        ao = mix(mix(ao * (1. - .35 * smoothstep(e.y * 1.6, 0., per.y - fr2.y) * min(slabE, 1.)), mix(.62, 1., h.y), m.y), .7 + .3 * h.x, m.x);
        rough = mix(rough, .4, m.x);
        f0 = mix(f0, .12, m.x);
        gl *= (1. - m.x) * (1. - m.y);
      }
      if (rail > 0) {
        float balE = s5.z, h = s8.y;
        vec2 q = vec2(c.x * bx, f.y) - sl * balE;
        q.y -= floor(q.y / fy) * fy + s5.x;
        float in_ = step(0., q.y) * cov(h - q.y, fw.y), cap = in_ * cov(q.y - h + .06, fw.y), glassy = float(rail == 1);
        float pr = rail == 1 ? 1.25 : rail == 2 ? .115 : .22, bars = pulse(q.x / pr, 0., rail == 1 ? .03 : rail == 2 ? .16 : .35, fw.x / pr);
        float al = in_ * (rail == 3 ? 1. : mix(rail == 1 ? .34 : rail == 2 ? 0. : .4, 1., max(cap, bars))) * step(0., q.x) * step(q.x, nx * bx) * (balE == 0. ? op : 1.);
        vec3 rc = rail == 1 ? mix(vec3(.30, .38, .38), trim, max(cap, bars)) : rail == 2 ? trim : wallDirty * 1.05;
        float wgt = al / max(al + (1. - gl) * (1. - al), 1e-3);
        alb = mix(alb, rc, wgt);
        nrm = normalize(mix(nrm, N, al) + 1e-4);
        ao = mix(ao, 1., al);
        sun = mix(sun, 1., al);
        rough = mix(rough, rail == 1 ? .3 : .6, al);
        gl *= 1. - al;
      }
    }
    // ---- lights fixed to the building ----
    int led = int(s15.w + .5);
    if (led > 0 && uNight > .01) {
      float e = 0., t = uTime, x5 = (c.x + .03) / s17.x, r = h11(floor(x5 + .5) * 1.7 + 3.1), wx = .10 / (bx * s17.x), tip = 1. - (.25 + .7 * r) * (.72 + .28 * sin(t * (.11 + .13 * r) + r * 40.));
      vec3 pal = vec3(1.);
      if (led == 1) e = pulse(c.y / s17.x, 0., .10 / (fy * s17.x), cw.y / s17.x) * step(0., y) * step(.5, abs(float(part) - 1.));
      else if (led == 3) e = cov(.22 - min(u, L - u), fw.x);
      else if (led == 4) {
        vec2 g = ci * vec2(.11, .13);
        float a = sin(g.x * 2.1 + t * .5 + sin(g.y * 1.7 - t * .3) * 2.) + sin(g.y * 2.6 - t * .7) * .7;
        pal = .5 + .5 * cos(6.283 * (a * .22 + t * .02 + vec3(0., .16, .36)));
        e = step(float(part), .5) * smoothstep(-.6, 1.2, a) * mix(.10, rect(f, vec2(.1, .02), vec2(bx - .1, .30), aa) * 1.8, march) / 2.2;
      } else if (part != 1) e = pulse(x5, 0., led == 5 ? wx * 3.2 : wx, cw.x / s17.x) * (led == 5 ? smoothstep(tip - .02, tip + .55, v / H) : 1.);
      emis += s15.rgb * pal * (s17.y * e * uNight * 2.2);
    }
  }
  nrm = normalize(nrm + (T * tilt.x + B * tilt.y) * (1. - gl));
  // ---- light, once: shade() with a pane of glass in it ----
  float wet = uWet * (.45 + .55 * max(nrm.y, 0.)) * (1. - metal), g = clamp(gl, 0., 1.);
  alb *= 1. - .38 * wet;
  rough = mix(rough, .28, wet * .75);
  f0 = max(f0, .035 * wet);
  float nl = max(dot(nrm, uSun), 0.) * sun * sunIn;
  vec3 scr = screenLight(nrm, vP), dif = alb * (1. - metal), F0 = mix(vec3(f0), alb, metal);
  vec3 col = dif * (uSunCol * nl + mix(uGndCol, uSkyCol, nrm.y * .5 + .5) * ao + (streetGlow(nrm, vP) + scr + localLight(vP, nrm)) * (.3 + .7 * ao));
  vec3 M = normalize(mix(nrm, n2, g)), Hv = normalize(V + uSun);
  float ro = mix(rough, .05, g), nv = max(dot(M, V), .02), nh = max(dot(M, Hv), 0.), ra = max(ro * ro, .003), dd = nh * nh * (ra * ra - 1.) + 1., k = (ro + 1.) * (ro + 1.) / 8.;
  float fz = pow(1. - nv, 5.), Fg = gm * (gf + (1. - gf) * fz), D = min(ra * ra / (PI * dd * dd) / ((nv * (1. - k) + k) * (nl * (1. - k) + k) * 4.), 60.);
  vec3 env = envMap(reflect(-V, M), ro), Fw = F0 + (max(vec3(1. - rough), F0) - F0) * fz;
  if (ro < .26) env = skyline(env, reflect(-V, M), vP, ro);
  col += uSunCol * (nl * D) * (F0 + (1. - F0) * pow(1. - max(dot(V, Hv), 0.), 5.)) + env * Fw * (ao * (1. - rough * .5));
  col = mix(col, glassC * (1. - Fg) + (env + scr * .3 + uSunCol * (pow(nh, 900.) * 14. * sunIn)) * Fg, g) + emis;
  gl_FragColor = vec4(col.r + col.g + col.b >= 0. ? min(col, vec3(60.)) : vec3(0.), 1.);
}
`;
export const WALL_FS = WIN ? SURFACE + HEAD + SLIM : SURFACE + ROOMS + HEAD + PARTS + NIGHT + ROOF + SHINGLE + MAIN;
