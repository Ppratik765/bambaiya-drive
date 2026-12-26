// Shading of the palace: glazed tile with coloured borders, gold leaf, mirror glass, porcelain, lacquer, plaster; floodlight after dark.
import { COMMON } from '../../shade/common.js';
const lin = (h) =>
  'vec3(' + [16, 8, 0].map((s) => Math.pow(((h >> s) & 255) / 255, 2.2).toFixed(4)).join(',') + ')'; // prettier-ignore
// roof schemes: field, rim, line between them
const ROOFS = [
  [0x1b2944, 0xc2531a, 0xdca638], // ordination hall and pavilions
  [0x17492a, 0xc4581c, 0xdcaa3c], // pantheon, scripture tower, cross-shaped hall
  [0xb84d17, 0x18502f, 0xdea93a], // library
  [0x1e3040, 0xbe5520, 0xd6a648], // audience halls
  [0xa84a26, 0x214a31, 0xcc9a3c], // large hall, European palace
  [0x6e2a1c, 0xd98c2c, 0xe6c060], // north-west hall
  [0xb4521f, 0x1b5231, 0xd8a83e], // gallery
  [0xb4bbb2, 0x6f8e96, 0xd2c8a8], // porcelain
];
const cut = `
// share of the strip that is solid at u (metres along) and v (0..1 up), pixel size w
float cutout(int s, vec2 u, float H, vec2 w) {
  float v = u.y / H, c = s == 0 ? H * .82 : s == 1 ? H * .72 : s == 2 ? 1.18 : s == 3 ? .30 : s == 4 ? H * .7 : H,
        x, f, h;
  if (s == 6) c = H * .9;
  x = fract(u.x / c) - .5;
  f = w.x / c;
  if (s == 0) { x -= -.10 + .42 * v * v; h = .44 * pow(max(1. - v, 0.), .75) * (.75 + .5 * v); }         // flame leaning up the slope
  else if (s == 1) h = .46 * sqrt(max(1. - v * v, 0.)) * (1. - .45 * v);                               // lotus leaf
  else if (s == 2) h = v < .62 ? .38 : .38 * (1. - smoothstep(.62, 1.02, v) * .98);                    // battlement with a pointed head
  else if (s == 3) h = v < .13 || v > .84 ? .6 : .14 + .15 * sin(clamp((v - .13) / .5, 0., 1.) * 3.14) + .06 * smoothstep(.6, .84, v); // baluster
  else if (s == 4) h = v > .62 ? .6 : .46 * sqrt(v / .62);                                             // drops under an eave
  else if (s == 6) h = .47 * pow(max(1. - v, 0.), .7) * (.72 + .5 * sin(3.14 * min(1., v * 1.5)));      // one tall flame leaf
  else h = .3;
  float a = clamp((h - abs(x)) / max(f, .002) + .5, 0., 1.);
  a = mix(a, clamp(2. * h, 0., 1.), smoothstep(.35, 1.1, f));
  return a * smoothstep(1. + w.y / H, 1. - w.y / H, v);
}`;
export const VS = `
attribute vec4 aN, aC, aU, aE;  // aN.w: number of the part this belongs to
uniform vec2 uPart[PARTS];     // per part: share of the detailed version, share of floodlight
uniform float uNear;           // 1: the detailed mesh of one part, 0: the light mesh of everything
varying vec3 vP, vN, vC;
varying vec4 vU;
varying vec3 vK;
flat varying ivec2 vM;
flat varying float vF;
flat varying float vL;
void main() {
  vP = position;
  vN = aN.xyz;
  vF = uPart[int(aN.w * 127. + .5)].x;
  vL = uPart[int(aN.w * 127. + .5)].y;
  vC = pow(aC.rgb, vec3(2.2));
  vU = aU;
  vK = vec3(aE.x, aE.y, aE.w);
  vM = ivec2(int(aC.w * 255. + .5), int(aE.z + .5));
  gl_Position = projectionMatrix * viewMatrix * vec4(position, 1.);
#ifdef DEPTH
  if (uNear < .5 && vF > .5) gl_Position = vec4(2., 2., 2., 1.);
#else
  if (uNear < .5 && vF >= 1.) gl_Position = vec4(2., 2., 2., 1.);
#endif
}`;
// shadows: the cut-outs have holes here too
export const DFS = `
precision highp float;
varying vec4 vU;
flat varying ivec2 vM;
${cut}
void main() {
  if (vM.x == 12 && cutout(vM.y, vU.xy, vU.w, vec2(.01)) < .5) discard;
  gl_FragColor = vec4(1.);
}`;
export const FS = `
${COMMON}
uniform float uNear;
uniform sampler2D tMap;  // ground: lawn, paving, lamplight
uniform sampler2D tNear; // ground: shade and spill of light round everything that stands on it
uniform vec4 uMap;       // its west and north edge, 1 / width, 1 / depth
varying vec3 vP, vN, vC;
varying vec4 vU;
varying vec3 vK;
flat varying ivec2 vM;
flat varying float vF;
flat varying float vL;
${cut}
#define NIGHT vec3(1., .66, .31)
vec3 bump(vec3 N, float h) {
  vec3 a = dFdx(vP), b = dFdy(vP), r = cross(b, N), s = cross(N, a);
  float d = dot(a, r);
  return normalize(abs(d) * N - sign(d) * (dFdx(h) * r + dFdy(h) * s));
}
float line(float x, float a, float w) { return clamp((a - abs(x)) / max(w, 1e-4) + .5, 0., 1.); }
void roofs(int k, out vec3 f, out vec3 r, out vec3 l) {
  ${ROOFS.map(([f, r, l], i) => `${i ? 'else ' : ''}${i < ROOFS.length - 1 ? `if (k == ${i}) ` : ''}{ f = ${lin(f)}; r = ${lin(r)}; l = ${lin(l)}; }`).join('\n  ')}
}
// Floodlights stand on the ground on four sides, one side stronger than the rest, and shine upwards in separate beams; a few masts
// light the roofs from one side; lamps hang under the eaves. On gold the beams show as bright streaks.
vec3 lamps(vec3 a, vec3 N, vec3 V, float me, float ro, float h, vec2 u, vec2 q, float g, float d) {
  float on = smoothstep(0., .55, uNight), sky = vK.z, E = 0., S = 0.;
  vec3 R = reflect(-V, N);
  for (int k = 0; k < 4; k++) {
    vec4 l = k == 0 ? vec4(.66, -.36, .66, 1.45) : k == 1 ? vec4(-.86, -.38, .34, .34) : k == 2 ? vec4(.34, -.40, -.85, .62) : vec4(-.60, -.34, -.72, .14);
    float beam = .45 + 1.15 * smoothstep(.36, .66, ns(vec2(dot(vP.xz, vec2(-l.z, l.x)) * .031, float(k) * .23 + .1)).g);
    E += l.w * beam * max(dot(N, l.xyz) * .92 + .08, 0.);
    S += l.w * beam * pow(max(dot(R, l.xyz), 0.), mix(26., 7., smoothstep(.3, .55, ro)));
  }
  float up = .20 + .72 * exp(-h / 13.) + .55 * exp(-h / 2.2);
  if (vM.x == 0 && vM.y == 1) {  // outer wall: a lamp every nine metres
    float x = (fract(u.x / 9.) - .5) * 9., y = h + .4;
    up *= .16 + 1.9 * exp(-x * x / (1.4 + 1.5 * y)) * exp(-y * .20);
  }
  if (vM.x == 0 && vM.y == 2 && vK.x > .1) {  // built fronts: a small lamp at the foot of every pilaster, on every storey
    float x = (fract(u.x / vK.x + .5) - .5) * vK.x;
    up *= .26 + 1.7 * exp(-x * x / (.10 + .20 * max(u.y, 0.))) * exp(-u.y * .42);
  }
  if (vM.x == 0 || vM.x == 8 || vM.x == 19) up *= .62;
  E = E * up + .20 * max(dot(N, vec3(-.36, .60, .71)), 0.) + .03;
  S = S * (.35 + .65 * up) * 1.9;
  E *= mix(.25, 1., smoothstep(.45, .95, sky));
  // seen from the river and beyond, the eye has the dark town to compare it with
  float over = 1. + (me > .3 ? 2.2 : 1.1) * smoothstep(300., 1500., d);
  vec3 c = a * mix(vec3(1., .74, .44) * E * .82, vec3(1., .80, .50) * (E * .26 + S * 1.25), me) * over * vL * (.72 + .6 * g);
  // under the eaves
  float x = (fract(q.x / 4.6) - .5) * 4.6, w = smoothstep(.92, .5, sky);
  c += a * vec3(1., .60, .27) * w * (vM.x == 3 ? .5 : 1.) * (.30 + .85 * exp(-x * x / 2.2)) * (.35 + .65 * smoothstep(9., 2., abs(h - 6.))) * mix(.85, .55, me) * mix(.6, 1., vL);
  return c * on;
}
// glazed mosaic: small pieces, each a little out of true
float shard(vec2 u, out float r) {
  vec2 i = floor(u);
  r = h21(i);
  return r;
}
void main() {
  float dith = ign();
  if (uNear > .5 ? dith >= vF : dith < vF) discard;
  int m = vM.x;
  vec3 N = normalize(vN) * (gl_FrontFacing ? 1. : -1.), V = uCam - vP;
  float d = length(V);
  V /= d;
  vec2 u = vU.xy, fw = vec2(length(vec2(dFdx(u.x), dFdy(u.x))), length(vec2(dFdx(u.y), dFdy(u.y)))) + 1e-4;
  float w = max(fw.x, fw.y), L = vU.z, H = vU.w, h = max(vP.y - vK.y, 0.);
  vec3 a = vC, e = vec3(0.);
  float ro = .8, me = 0., f0 = .04, ao = mix(.72, 1., smoothstep(0., 2.2, h)) * vK.z, hh = 0., flood = 1., soft = 0.;
  vec2 q = abs(N.y) > .7 ? vP.xz : vec2(abs(N.x) > abs(N.z) ? vP.z : vP.x, vP.y);
  vec4 n = ns(q * .043), g = ns(q * .39);
  float near = 1. - smoothstep(60., 220., d), close = 1. - smoothstep(16., 60., d);
  if (m == 12) {
    if (cutout(vM.y, u, H, fw) < mix(.5, dith * .98 + .01, .8)) discard;
    if ((vM.y == 0 || vM.y == 1 || vM.y == 4 || vM.y == 6) && vC.r + vC.g + vC.b > 2.97) m = 1;
    else a *= .93 + .1 * n.r;
  }
  if (m == 1 || m == 18) {  // gold leaf
    vec3 t = vC;
    a = vec3(1., .60, .17) * t * (.80 + .30 * g.r);
    me = .94;
    ro = .40 + .07 * g.g;
    float r, tone = shard(q * 7., r);
    a *= 1. + (tone - .5) * .14 * close;
    N = normalize(N + (vec3(g.r, g.g, g.b) - .5) * .05 * near);
    hh = (g.b - .5) * .004 * near;
    // rain and soot in runs, brighter where the leaf is new
    a *= mix(vec3(1.), vec3(.80, .55, .36), smoothstep(.45, .85, n.g) * (m == 18 ? .10 : .30));
    a *= 1. - (m == 18 ? .10 : .22) * smoothstep(.50, .72, ns(vec2(u.x * .19, q.y * .021) + n.b).g);
    // from across the town the mirror turns to plain yellow, so that the spires still read as gold in haze
    float across = smoothstep(260., 1100., d);
    me = mix(me, .35, across);
    a = mix(a, vec3(1.05, .70, .17) * t * (1. + .6 * smoothstep(900., 2600., d)), across);
    if (vM.y == 3) a *= 1.12 - .5 * pulse(u.y / H * 20., 0., .4, fw.y / H * 20.);  // parasols of a far spire
    if (m == 18) {  // courses of small gilded glass tiles, each a little out of true
      vec2 c = u / vec2(.13, .12);
      c.x += .5 * mod(floor(c.y), 2.);
      vec2 i = floor(c), p = abs(fract(c) - .5);
      float k = 1. - smoothstep(.22, .75, w / .12), t = h21(i);
      a *= mix(1., (.86 + .30 * t) * (1. - .45 * smoothstep(.40, .49, max(p.x, p.y))), k);
      N = normalize(N + (vec3(h21(i + 3.), h21(i + 11.), h21(i + 23.)) - .5) * .13 * k);
      ro = .34 + .10 * (1. - k);
    }
  } else if (m == 2) {  // glazed roof
    vec3 F, R, Y;
    roofs(vM.y, F, R, Y);
    float s = 1. / sqrt(1. + vK.x * vK.x), D = min(min(u.x - vK.x * u.y, L - u.x - vK.x * u.y) * s, min(u.y, H - u.y)), z = clamp(H / 3.9, .32, .92);
    float W = max(w, .004);
    float in1 = clamp((D - .40 * z) / W + .5, 0., 1.), in2 = clamp((D - .53 * z) / W + .5, 0., 1.), in3 = clamp((D - .84 * z) / W + .5, 0., 1.),
          in4 = clamp((D - .97 * z) / W + .5, 0., 1.);
    a = mix(R, Y, in1);
    a = mix(a, R * vec3(.92, .86, .9), in2);
    a = mix(a, Y, in3);
    a = mix(a, F, in4);
    // rows of pointed tiles
    vec2 c = u / vec2(.15, .13);
    c.x += .5 * mod(floor(c.y), 2.);
    vec2 i = floor(c), p = fract(c);
    float t = h21(i), fade = 1. - smoothstep(.2, .6, w / .13);
    float gap = line(p.x - .5, .43, w / .15), low = p.y, lot = h21(floor(vec2(u.x / 1.14, u.y / .66) + .5 * mod(floor(u.y / .66), 2.)) + 3.);
    a *= mix(1., (.72 + .56 * t) * mix(.58, 1., gap) * mix(.62, 1.08, smoothstep(0., .35, low)), fade * .9);
    // tiles are relaid by the armful; these squares stay visible after the single tile is lost
    a *= mix(1., .84 + .32 * lot, 1. - smoothstep(.25, .8, w / .66));
    a *= 1. - .30 * pulse(u.y / .66, 0., .12, fw.y / .66) * (1. - smoothstep(.3, .7, fw.y / .66));
    // batches of glaze differ from course to course and patch to patch; soot hangs under every ridge and runs down
    a *= .72 + .34 * n.r + .26 * ns(vec2(u.x * .021, u.y * .37) + n.b * .1).g;
    a *= 1. - .34 * smoothstep(.52, .74, ns(vec2(u.x * .29, u.y * .025) + n.b).g);
    a *= mix(.70, 1., smoothstep(0., .9, H - u.y));
    a = mix(a, vec3(.085, .085, .07), .30 * smoothstep(.55, .8, n.g) + .06);
    hh = fade * .010 * (1. - pow(abs(p.x - .5) * 2., 4.)) * smoothstep(0., .22, low) * (1. - .6 * low);
    N = normalize(N + (vec3(h21(i + 7.), .5, h21(i + 19.)) - .5) * .10 * fade);
    ro = mix(.52, .33, fade) + .16 * n.g;  // unresolved tiles scatter the sun
    f0 = .045;
    flood = .52;
  } else if (m == 3 || m == 13) {  // gilded lattice over glass; the gallery's painted wall
    if (m == 3) {
      vec2 c = u / .46;
      vec2 r = vec2(c.x + c.y, c.x - c.y), i = floor(r), p = fract(r) - .5;
      float W = w / .46 * 1.4, far = smoothstep(.35, 1.1, W);
      float net = max(line(.5 - abs(p.x), .055, W), line(.5 - abs(p.y), .055, W));
      float th = atan(p.y, p.x), fl = line(length(p) - .0, .17 + .07 * cos(4. * th), W), gold = mix(max(net, fl), .50, far);
      float t = h21(floor(u * 14.));
      vec3 gl = vC * (.45 + .9 * t * close + .35 * (1. - close));
      a = mix(gl, vec3(1., .61, .18) * (.75 + .4 * g.r), gold);
      me = mix(.55, .92, gold);
      ro = mix(.16 + .2 * t, .33, gold);
      hh = .02 * gold * near;
      N = normalize(N + (vec3(h21(floor(u * 14.) + 3.), h21(floor(u * 14.) + 9.), h21(floor(u * 14.) + 5.)) - .5) * .30 * (1. - gold) * close);
    } else {
      // figures cannot be made out from here: hills, trees, palaces, gold skies in layers
      float y = u.y / H, s = ns(vec2(u.x * .045, .3)).r, t = ns(u * vec2(.11, .16)).g, k = ns(u * vec2(.6, .8)).r;
      a = mix(vec3(.055, .085, .05), vec3(.20, .17, .09), smoothstep(.40, .62, t));
      a = mix(a, vec3(.26, .33, .34), smoothstep(.45, .85, y + (s - .5) * .9) * .7);
      a *= .72 + .56 * k;
      // pavilions with stepped roofs among the trees
      for (int j = 0; j < 2; j++) {
        float z = j == 0 ? 3.1 : 1.9, c = u.x / z + float(j) * .37, r = h11(floor(c) + float(j) * 31.), x = abs(fract(c) - .5) * z, W = w * 1.2,
              b = (.12 + .34 * r) * H + (j == 0 ? .5 : 0.), v = u.y - b, R = z * .36;
        if (r < .25) continue;
        float roof = clamp((R * (1. - v / (R * 1.5)) * (.8 + .2 * step(.5, fract(v / R * 2.4))) - x) / W + .5, 0., 1.) * step(0., v);
        float wall = clamp((R * .72 - x) / W + .5, 0., 1.) * step(v, 0.) * step(-R * .8, v);
        a = mix(a, mix(vec3(.50, .15, .05), vec3(.72, .50, .16), step(.45, fract(v / R * 2.4))), roof * .9);
        a = mix(a, mix(vec3(.60, .54, .40), vec3(.10, .05, .03), step(.5, fract(x / R * 2.6))), wall * .85);
      }
      // a crowd of small figures along the foot
      vec2 fc = u / vec2(.21, .36);
      fc.x += .5 * floor(fc.y);
      float fr = h21(floor(fc)), fo = line(length((fract(fc) - .5) * vec2(1., .8)), .27, w / .21) * step(fr, .7) * smoothstep(.42, .3, y) * step(.06, y);
      a = mix(a, fr < .2 ? vec3(.62, .46, .18) : fr < .4 ? vec3(.46, .12, .07) : fr < .55 ? vec3(.12, .26, .22) : vec3(.55, .47, .36), fo * .8 * (1. - smoothstep(.5, 1., w / .21)));
      a *= mix(.5, 1., smoothstep(.0, .06, y)) ;
      a = mix(a, vec3(.24, .05, .03), line(y - .04, .04, fw.y / H) + line(y - .97, .03, fw.y / H));
      ro = .6;
    }
  } else if (m == 4) {  // porcelain: flowers of cut plates in rows over the ground colour
    // 0: walls and pillars in small flowers, 1: the pieces that dress figures, 2: towers in weathered courses
    float big = vM.y == 1 ? .11 : vM.y == 2 ? .34 : .26;
    vec2 c = u / big;
    if (vM.y == 1) c = vec2(c.x + c.y, c.x - c.y) * .7;
    else c.x += .5 * mod(floor(c.y), 2.);
    vec2 i = floor(c), p = fract(c) - .5;
    float W = w / big, far = smoothstep(.3, .9, W), t = h21(i), th = atan(p.y, p.x), r = length(p), lu = dot(vC, vec3(.3, .5, .2));
    float x = h21(floor(u * 11.));
    vec3 B = vC * (.70 + .5 * mix(.5, x, close));
    if (vM.y == 1) {  // diamond scales with gilded edges
      float edge = max(abs(p.x), abs(p.y));
      a = B * mix(1.25, .7, smoothstep(.0, .45, r));
      a = mix(a, vec3(.80, .52, .16), smoothstep(.40, .46, edge) * .75 * (1. - far) + .16 * far);
      a = mix(a, mix(vC, vec3(.75, .70, .55), .6), line(r, .10, W) * (1. - far));
    } else {
      float petal = line(r, .27 + .09 * cos(th * 6. + t * 6.), W), eye = line(r, .09, W);
      vec3 P1 = mix(vec3(.52, .50, .42), vC * 1.5 + .06, .35 + t * .5), P2 = t < .15 ? vec3(.46, .10, .05) : t < .75 ? vec3(.60, .40, .10) : vec3(.10, .24, .17);
      float k = vM.y == 2 ? .34 : .50;
      a = mix(mix(B, P1, petal * k), P2, eye * .7);
      a = mix(a, mix(vC, P1, .16 * k * 2.), far);
      float row = pulse(u.y / 1.3, 0., .08, fw.y / 1.3);
      a = mix(a, vec3(.56, .52, .40), row * .4);
    }
    if (vM.y == 2) {  // moss and soot on every ledge, pale salts below
      a *= .58 + .58 * n.r;
      a *= mix(vec3(1.), vec3(.40, .41, .36), smoothstep(.46, .72, ns(vec2(u.x * .33, vP.y * .045)).g) * .8);
      if (N.y > .5) a *= vec3(.52, .52, .46);
    } else a *= .78 + .32 * n.r;
    hh = .012 * smoothstep(.45, .1, r) * near;
    ro = (vM.y == 2 ? .40 : .28) + .2 * x * close;
    f0 = .05;
    flood = .85;
  } else if (m == 5) {  // gable: scrolls round a lotus over glass
    float x = u.x - L * .5, y = u.y, z = clamp(H / 5., .34, 1.);
    vec2 c = vec2(abs(x), y) / (.95 * z);
    c.y += .5 * mod(floor(c.x), 2.);
    vec2 i = floor(c), p = fract(c) - .5;
    p.x *= mod(i.x + i.y, 2.) * 2. - 1.;
    float W = w / (.95 * z), far = smoothstep(.12, .45, W), r = length(p), th = atan(p.y, p.x);
    float sp = abs(fract(r * 3.1 - th / 6.2832) - .5) / 3.1;  // one spiral in every cell
    float gold = max(line(sp, .062 * (1. - .5 * r), W) * step(r, .52), line(length(p - vec2(.02, 0.)), .09, W));
    gold = max(gold, line(length(p - vec2(.36, .34) * sign(p)) , .13, W));
    // the bloom in the middle
    float R = length(vec2(x, y - H * .36)) / (H * .19), lo = line(R - .55, .5 * abs(cos(atan(x, y - H * .36) * 4.)) , w / (H * .19));
    gold = mix(gold, lo, step(R, 1.1));
    float s = 1. / sqrt(1. + vK.x * vK.x), D = min(min(u.x - vK.x * u.y, L - u.x - vK.x * u.y) * s, min(u.y, L < 0. ? 9. : u.y));
    float rim = 1. - clamp((D - .16 * z) / w + .5, 0., 1.), rim2 = line(D - .34 * z, .05 * z, w);
    gold = max(mix(gold, .55, far), max(rim, rim2));
    float t = h21(floor(u * 12.));
    a = mix(vC * (.6 + .9 * mix(.5, t, close)), vec3(1., .61, .18) * (.7 + .45 * g.r), gold);
    me = mix(.45, .92, gold);
    ro = mix(.2 + .2 * t, .32, gold);
    hh = .05 * gold * z * near;
    flood = 1.1;
  } else if (m == 6) {  // stone
    bool top = N.y > .7;
    vec2 s = top ? vec2(.6) : vec2(1.1, .42), c = q / s;
    if (!top) c.x += .5 * mod(floor(c.y), 2.);
    vec2 f = vec2(w) / s, p = fract(c);
    float j = max(pulse(c.x, 0., .022, f.x), pulse(c.y, 0., top ? .022 : .045, f.y)), t = h21(floor(c));
    a *= (top ? .74 : 1.) * (.74 + .30 * n.r + .16 * (g.r - .5)) * (1. + .30 * (t - .5) * near) * (1. - .46 * j);
    a = mix(a, a * vec3(.62, .60, .56), .7 * smoothstep(.52, .72, n.g));
    if (top) {  // trodden paths are pale and smooth, the corners between them dark with age
      float worn = ns(vP.xz * .045 + .4).b, spot = ns(vP.xz * .31).g;
      a *= mix(vec3(.74, .71, .66), vec3(1.10, 1.08, 1.03), smoothstep(.35, .65, worn)) * (1. - .22 * smoothstep(.58, .72, spot));
    } else a *= mix(vec3(.70, .68, .62), vec3(1.), smoothstep(0., .8, u.y + g.r * .4));
    ro = top ? .42 + .25 * n.g : .55;
    hh = -.002 * j * close;
    flood = top ? 1.7 : .8;
  } else if (m == 7) {  // lacquer leaves with gold
    float x = abs(u.x - L * .5) / max(L * .5, .01), y = u.y / H;
    vec2 c = vec2(u.x, u.y) / .23;
    vec2 r = vec2(c.x + c.y, c.x - c.y), p = fract(r) - .5;
    float W = w / .23 * 1.4, far = smoothstep(.35, 1., W);
    float net = max(line(.5 - abs(p.x), .06, W), line(.5 - abs(p.y), .06, W)), fl = line(length(p), .22 + .08 * cos(atan(p.y, p.x) * 4.), W);
    float gold = mix(max(net, fl), .5, far) * .8;
    float fr = max(line(x - 1., .10, w / L * 2.), line(x, .035, w / L * 2.));
    fr = max(fr, max(line(y - .0, .03, w / H), line(y - .98, .03, w / H)));
    fr = max(fr, max(line(y - .34, .012, w / H), line(y - .68, .012, w / H)));
    gold = max(gold, fr);
    a = mix(vC, vec3(1., .60, .17) * .8, gold);
    me = .9 * gold;
    ro = mix(.3, .35, gold);
    hh = .012 * gold * near;
  } else if (m == 9) {  // windows with glazing bars
    vec2 c = u / vec2(.5, .62), f = fw / vec2(.5, .62);
    float bar = max(pulse(c.x + .06, 0., .12, f.x), pulse(c.y + .05, 0., .10, f.y));
    float id = h21(floor(vP.xz * .37) + floor(vP.y * .3) * 13.);
    vec3 R = reflect(-V, N), G = vC * .5 * uSkyCol * .2 + envMap(R, .06) * mix(.10, 1., pow(1. - max(dot(N, V), 0.), 4.));
    G += vec3(1., .67, .32) * uNight * step(id, .34) * (.45 + 1.2 * id) * (.6 + .4 * smoothstep(0., 1.4, u.y));
    a = vec3(.62, .58, .48);
    vec3 b = lit(a, N, vP, .6, 0., .04, ao) + a * NIGHT * uNight * .22;
    gl_FragColor = vec4(mix(G, b, bar), 1.);
    return;
  } else if (m == 19) {  // storey with windows, for walls seen from further off
    float n1 = float(vM.y), c = u.x / L * n1, f = fw.x / L * n1, x = fract(c) - .5, y = u.y / H, s = L / n1;
    float hw = .5 * clamp(1.45 / s, .2, .5), top = vK.x > .5 ? .60 : .78, wy = fw.y / H;
    if (vK.x > .5) top += clamp(sqrt(max(hw * hw - x * x, 0.)) * s / H, 0., .3);
    float g1 = mix(clamp((hw - abs(x)) / max(f, .002) + .5, 0., 1.), 2. * hw, smoothstep(.4, 1.2, f)) * clamp((y - .17) / wy + .5, 0., 1.) * clamp((top - y) / wy + .5, 0., 1.);
    float fr = mix(clamp((hw * 1.3 - abs(x)) / max(f, .002) + .5, 0., 1.), 2.6 * hw, smoothstep(.4, 1.2, f)) * clamp((y - .13) / wy + .5, 0., 1.) * clamp((top + .06 - y) / wy + .5, 0., 1.);
    float id = h21(vec2(floor(c), floor(vP.y * .3)) + floor(vP.xz * .02) * 7.);
    a *= (.84 + .14 * n.r) * (1. + .22 * (fr - g1));
    a *= mix(.66, 1., smoothstep(.0, .16 + wy, .95 - y)) * mix(.86, 1., smoothstep(0., .12, y));  // shade under each string course
    a *= 1. + .30 * line(y - .975, .025, wy);
    a *= mix(vec3(1.), vec3(.74, .72, .66), smoothstep(.5, .72, ns(vec2(q.x * .17, q.y * .017)).g) * .5);
    a = mix(a, vec3(.035, .045, .055), g1);
    ro = mix(.82, .25, g1);
    e = vec3(1., .67, .32) * uNight * step(id, .55) * step(.38, id) * g1 * .42;
    flood = 1. - g1;
  } else if (m == 10) {  // plain tiles
    vec2 c = u / vec2(.24, .30);
    c.x += .5 * mod(floor(c.y), 2.);
    float t = h21(floor(c)), fade = 1. - smoothstep(.3, .9, w / .3), lo = fract(c.y);
    a *= mix(1., (.84 + .32 * t) * mix(.68, 1.04, smoothstep(0., .3, lo)), fade * .7);
    // courses laid at different times, dark runs of rain, pale caps along ridge and hips
    a *= .76 + .30 * n.r + .16 * ns(vec2(u.x * .013, u.y * .11) + n.b * .1).g;
    a = mix(a, a * vec3(.42, .43, .42), smoothstep(.50, .74, ns(vec2(u.x * .23, u.y * .022) + n.b).g) * .75);
    a = mix(a, a * vec3(.50, .52, .46), smoothstep(.56, .74, ns(vP.xz * .013 + .3).g) * .55);
    float sl = 1. / sqrt(1. + vK.x * vK.x), hip = min(min(u.x - vK.x * u.y, L - u.x - vK.x * u.y) * sl, H - u.y);
    if (H < 90.) {
      a = mix(a, mix(vec3(.42, .40, .36), a, .45), clamp((.26 - hip) / w + .5, 0., 1.));
      a *= 1. - .45 * clamp((.22 - u.y) / w + .5, 0., 1.);
    }
    hh = fade * .02 * (1. - lo);
    ro = .62;
    flood = .10;
  } else if (m == 11) {  // clipped leaves
    vec4 b = ns(q * 1.9), z = ns(vP.xz * 1.3 + vP.y * .7);
    a *= (.45 + 1.0 * b.r * z.g * 2.) * (.8 + .4 * n.g);
    N = normalize(N + (vec3(b.r, b.g, z.b) - .5) * 1.3 * mix(.35, 1., near));
    ao *= .6 + .6 * b.g;
    ro = .85;
    flood = .22;
  } else if (m == 14) {  // red boards with stars
    vec2 c = vP.xz / .8, p = fract(c) - .5;
    float s = line(length(p), .17 + .06 * cos(atan(p.y, p.x) * 8.), w / .8);
    a = mix(a * (.8 + .3 * n.r), vec3(1., .62, .19), mix(s, .1, smoothstep(.3, 1., w)));
    me = s * .8;
    ro = .62;
    ao *= .55;
    flood = .8;
  } else if (m == 15) {
    e = vC * uNight * 5.;
    a = vec3(.8);
  } else if (m == 16) {  // the court
    vec2 k = (vP.xz - uMap.xy) * uMap.zw;
    vec4 t = texture2D(tMap, k);
    float lawn = smoothstep(.42, .58, t.r), kerb = 1. - smoothstep(.0, .42, abs(t.r - .5));
    vec4 near4 = texture2D(tNear, k);  // red: what stands above, green: how much of it is floodlit
    vec2 c = vP.xz / .8;
    float f = w / .8, j = max(pulse(c.x, 0., .02, f), pulse(c.y, 0., .02, f)), s = h21(floor(c)), W4 = w / 4.8;
    float big = max(pulse(vP.x / 4.8, 0., .008, W4), pulse(vP.z / 4.8, 0., .008, W4)), slabs = h21(floor(vP.xz / 4.8));
    vec4 lo = ns(vP.xz * .0113), st = ns(vP.xz * .071 + lo.rg * .3);
    vec3 pave = mix(vec3(.205, .192, .172), vec3(.300, .276, .243), t.g) * (.74 + .46 * n.r) * (1. + .16 * (s - .5) * near) * (1. - .42 * j) * (1. - .30 * big);
    pave *= 1. - .30 * smoothstep(.52, .74, st.g) - .16 * smoothstep(.5, .7, lo.b);
    vec3 tar = vec3(.125, .121, .115) * (.62 + .62 * n.r) * (.9 + .2 * g.g) * (1. - .35 * big) * (.90 + .20 * slabs);
    tar *= 1. - .38 * smoothstep(.50, .72, st.r) + .22 * smoothstep(.55, .75, lo.g);
    a = mix(tar, pave, smoothstep(.12, .3, t.g));
    float mow = pulse(dot(vP.xz, vec2(.997, .07)) / 3.2, 0., .5, w / 3.2);
    vec3 grass = vec3(.074, .108, .030) * (.60 + .70 * n.r) * (.62 + .75 * ns(vP.xz * 1.7).r) * (.95 + .10 * mow);
    grass = mix(grass, vec3(.155, .130, .062), .55 * smoothstep(.50, .74, st.b) * smoothstep(.4, .65, lo.g));
    a = mix(a, grass, lawn);
    a = mix(a, vec3(.36, .34, .30) * (.8 + .4 * n.r), kerb * .75);
    ro = mix(.62, .9, lawn);
    ao = 1. - .62 * smoothstep(.10, .95, near4.r);
    float spill = near4.g * (1.1 - near4.r);  // floodlight that falls back on the ground at the foot of a building
    e = a * vec3(1., .72, .40) * smoothstep(0., .55, uNight) * (t.b * t.b * 1.25 + 2.1 * spill * spill * (.45 + 1.1 * smoothstep(.35, .7, st.g)) + .010);
    flood = 0.;
  } else if (m == 20) {
    vec2 s = ns(vP.xz * .11 + uTime * .006).rg + ns(vP.zx * .31 - uTime * .011).rg - 1.;
    N = normalize(vec3(s.x * .09, 1., s.y * .09));
    ro = .05;
    flood = 0.;
  } else if (m == 17) {
    me = .6;
    ro = .46;
    a *= .8 + .4 * g.r;
  } else if (m == 8 || m == 0) {  // limewash and stucco
    a *= .80 + .14 * n.r;
    if (m == 8) {
      vec2 c = u / vec2(1.2, .5);
      c.x += .5 * mod(floor(c.y), 2.);
      float j = max(pulse(c.x, 0., .02, fw.x / 1.2), pulse(c.y, 0., .05, fw.y / .5));
      a *= 1. - .2 * j;
      hh = -.012 * j * near;
    }
    // rain streaks from the top, grey feet
    if (abs(N.y) < .5) {
      float s = ns(vec2(q.x * .21, q.y * .013)).g;
      a *= mix(vec3(1.), vec3(.70, .69, .65), smoothstep(.54, .72, s) * .55 * smoothstep(.2, 1.2, L > 900. ? 1.2 : H * .3));
      a *= mix(vec3(.72, .71, .66), vec3(1.), smoothstep(.0, 1.1, h + g.r * .7));
    } else a *= mix(1., .82, smoothstep(.5, .7, n.g));
    ro = .82;
    if (vM.y == 3) {  // painted and glazed faces of the giants
      a = vC * (.86 + .2 * g.r);
      ro = .32;
      f0 = .05;
    }
    if (vM.y == 2) {  // storey of a built front: dirt and shade under the cornice, along the pilasters, over the plinth
      float s = vK.x > .1 ? abs(fract(u.x / vK.x + .5) - .5) * vK.x : 9.;
      ao *= mix(.50, 1., smoothstep(.1, 1.0, H - u.y)) * mix(.72, 1., smoothstep(.25, .75, s)) * mix(.8, 1., smoothstep(0., .5, u.y));
      a *= mix(.80, 1., smoothstep(.1, .8, H - u.y));
    }
  }
  // walls behind pillars: the deeper under the roof, the darker
  if (vK.z < .95 && abs(N.y) < .5 && H < 50.) ao *= (1. - .7 * (1. - vK.z)) * (1. - 1.5 * (1. - vK.z) * smoothstep(.15, 1., u.y / H));
  if (near > 0.) N = bump(N, hh);
  gGlow = .55;
  vec3 c = lit(a, N, vP, ro, me, f0, ao);
  // the sunlit court throws warm light back up the walls
  c += a * (1. - me) * uSunCol * max(uSun.y, 0.) * .085 * exp(-h / 10.) * clamp(.6 - .6 * N.y, 0., 1.) * mix(.5, 1., vK.z);
  if (uNight > .01 && flood > 0.) c += lamps(a, N, V, me, ro, h, u, q, n.g, d) * flood;
  gl_FragColor = vec4(c + e, 1.);
}`;
