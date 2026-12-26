// The park's ground. One flat sheet covers everything inside the fence. What lies where (asphalt, paths, sand, flower beds, the shade of the
// crowns, the light under the lamps) is painted once from the plan into three small maps, and the shader turns that into grass, fallen
// leaves, kerbs and worn tar. The same surface is used for the palm mound, the grassy banks of the lakes, the bridge decks and the cycle lane.
import * as THREE from 'three';
import * as E from '../../engine.js';
import earcut from '../../../lib/earcut.js';
import { COMMON } from '../../shade/common.js';
import { lamps } from '../bridges/shade.js';
import * as PLAN from './plan.js';
import {
  PLAZA,
  PANELS,
  PITS,
  SHADE_TREES,
  CIRCLE,
  disc,
  read,
  rows,
  LOOP,
  MOUND,
  BRIDGES,
  deck,
  mound,
  onBridge,
  inside,
  edge,
  shoreline,
} from './lay.js';
export const BOX = [664, 1110, 980]; // west edge, north edge (as z), size of the maps in metres
export const maps = { tLay: { value: null }, tBed: { value: null }, tShade: { value: null } };
const VS = `
#ifdef SOLID
attribute vec2 aE;  // SOLID: lane metres along and across, or how far down a bank
attribute float aK;  // 0 mound, 1 bank, 2 deck of a bridge, 3 cycle lane
varying vec2 vE;
flat varying float vK;
varying vec3 vN;
#endif
varying vec3 vP;
void main() {
  vP = position;
#ifdef SOLID
  vN = normal;
  vE = aE;
  vK = aK;
#endif
  gl_Position = projectionMatrix * viewMatrix * vec4(position, 1.);
}
`;
const FS = `
uniform sampler2D tLay, tBed, tShade;
uniform float uLamps;
varying vec3 vP;
#ifdef SOLID
varying vec2 vE;
flat varying float vK;
varying vec3 vN;
#endif
float px;  // metres of ground under one pixel
// how much of the pixel lies inside an outline: v as painted, T metres to a dot of the map, out: metres moved outwards
float cover(float v, float T, float out_) { return clamp(((v - .5) * T + out_) / clamp(px, .015, T) + .5, 0., 1.); }
void main() {
  vec3 P = vP, N = vec3(0., 1., 0.);
#ifdef SOLID
  N = normalize(vN);
#endif
  vec3 V = uCam - P;
  float d = length(V);
  px = max(length(dFdx(P.xz)), length(dFdy(P.xz))) * .7 + 1e-3;
  vec2 p = P.xz, u = (p - vec2(${BOX[0]}., ${BOX[1]}.)) / ${BOX[2]}.;
  vec3 bed = texture2D(tBed, u).rgb, sh = texture2D(tShade, u).rgb, lay;
  // the map read with a smooth curve through its dots, so that slanting edges run straight
  vec2 dots = vec2(textureSize(tLay, 0)), h = u * dots - .5, o = fract(h), gx = dFdx(u), gy = dFdy(u);
  h -= o;
  vec2 w1 = 2. / 3. - o * o * (1. - .5 * o), w3 = o * o * o / 6., g0 = (1. - o) * (1. - o) * (1. - o) / 6. + w1, h0 = (h - .5 + w1 / g0) / dots, h1 = (h + 1.5 + w3 / (1. - g0)) / dots;
  lay = mix(mix(textureGrad(tLay, h1, gx, gy).rgb, textureGrad(tLay, vec2(h0.x, h1.y), gx, gy).rgb, g0.x), mix(textureGrad(tLay, vec2(h1.x, h0.y), gx, gy).rgb, textureGrad(tLay, h0, gx, gy).rgb, g0.x), g0.y);
  float T = (dots.x < 1500. ? 2.1 : 1.7) * ${BOX[2]}. / dots.x, T2 = ${BOX[2]}. / float(textureSize(tBed, 0).x);
  // the fine patterns repeat every few steps: bent a little, they never line up
  vec4 n = ns(p * .013), m = ns(p * .071);
  vec2 bent = p + (ns(p * .083).rg - .5) * 3.4, turned = mat2(.81, .59, -.59, .81) * bent;
  vec4 q = ns(bent * .47), f = ns(turned * 2.3), g = ns(bent * 5.3 + turned * .7 + .3);
  float near = 1. - smoothstep(.02, .10, px), mid = 1. - smoothstep(.08, .7, px);
  float shade = clamp(sh.r + (m.g - .5) * .5, 0., 1.);  // how thick the crowns are overhead
  // grass: two greens, dry patches, and blades where one can see them
  float lush = clamp(.5 + 1.5 * (n.g - .5) + 1.1 * (m.r - .5), 0., 1.);
  vec3 a = mix(vec3(.099, .118, .019), vec3(.062, .098, .012), lush);
  a = mix(a, vec3(.185, .152, .055), smoothstep(.47, .76, n.b * .5 + m.b * .5) * .70 * (1. - .7 * shade));
  a = mix(a, vec3(.046, .080, .015), smoothstep(.52, .68, ns(p * .029 + .7).a * .6 + q.a * .4) * .55);  // clover
  a = mix(a, vec3(dot(a, vec3(.3, .6, .1))), .05);
  // under crowns light has come through leaves
  a *= mix(vec3(1.), vec3(1.16, 1.03, .62), shade);
  a *= .82 + .36 * q.g;
  float blade = f.a * .5 + g.a * .5;
  a *= mix(1., .40 + 1.2 * blade * (.55 + .9 * f.g), near);
  a = mix(a, a * vec3(1.35, 1.22, .8), near * smoothstep(.60, .80, g.r) * .7);
  // bare earth where shade is deep and where feet pass
  float foot = smoothstep(.0, .5, max(lay.r, lay.g)) , worn = clamp(smoothstep(.55, 1.05, shade + (q.r - .5) * .7) * .85 + foot * .5 * smoothstep(.45, .7, m.b), 0., 1.);
  vec3 soil = mix(vec3(.135, .098, .060), vec3(.085, .062, .040), m.r) * (.75 + .5 * f.g);
  // and thin tracks across the lawns where everybody takes the same short way
  float trail = smoothstep(.026, .002, abs(ns(p * .0062 + .3).g - .5) + (q.b - .5) * .012) * smoothstep(.25, .5, n.a) * (1. - .6 * shade);
  a = mix(a, soil * 1.25, max(worn * .8, trail * .40));
  // flower beds: hedge-high green dotted with ixora red, white and purple in drifts
  float inBed = cover(bed.g, T2, 0.);
  if (inBed > 0.) {
    float k = h21(floor(p / 9. + (m.rg - .5) * .9)), dot_ = smoothstep(.52, .60, mix(.56, f.r * .5 + g.b * .5, mid));
    vec3 petal = k < .4 ? vec3(.42, .035, .02) : k < .62 ? vec3(.50, .16, .30) : k < .8 ? vec3(.55, .36, .05) : vec3(.48, .46, .42);
    a = mix(a, mix(vec3(.035, .07, .016) * (.5 + 1.1 * f.g), petal * (.7 + .5 * g.g), dot_ * .75), inBed);
  }
  float sand = cover(bed.r + (q.g - .5) * .3, T2, 0.);
  a = mix(a, vec3(.35, .275, .175) * (.72 + .42 * q.r) * (.86 + .28 * g.a), sand);
  // paving: courses of small blocks, each its own shade
  float pv = cover(lay.b, T, 0.), way = cover(lay.g, T, 0.), tar = cover(lay.r, T, 0.), rough = .93;
  if (pv > 0.) {
    vec2 c = mat2(.93, .37, -.37, .93) * p / vec2(.42, .21);
    c.x += .5 * mod(floor(c.y), 2.);
    float lod = 1. - smoothstep(.05, .22, px), id = mix(.5, h21(floor(c)), lod);
    vec3 b = mix(vec3(.24, .20, .165), vec3(.33, .255, .20), id) * (.70 + .45 * m.r + .2 * (q.g - .5));
    b *= 1. - .40 * lod * max(pulse(c.x, 0., .05, px / .42), pulse(c.y, 0., .09, px / .21));
    // the forecourt: rings of dark granite round its planted circle, courses across the rest, a pale line on either side
    vec2 e = vec2(p.x - 714., -p.y + 1625.), w = vec2(.923 * e.x + .385 * e.y, -.385 * e.x + .923 * e.y);
    if (p.x < 826. && abs(w.y) < 62.) {
      float r = length(w - vec2(42., 0.)), rad = 1. - smoothstep(29.6, 30., r), wide = px / 3.4;
      float ring = pulse((r - 12.6) / 3.4, 0., .17, wide), line = max(pulse(w.x / 6.8, 0., .085, px / 6.8), pulse(w.y / 6.8, 0., .085, px / 6.8));
      float spoke = pulse(atan(w.y, w.x - 42.) / 6.2832 * 24., 0., .06, px / (r * .262));
      b = mix(b, vec3(.36, .33, .29) * (.8 + .4 * q.g), .55);
      b = mix(b, vec3(.115, .088, .078) * (.8 + .4 * g.a), mix(line, max(ring, spoke * step(r, 28.)), rad) * .8);
      b *= .82 + .36 * h21(floor(mix(w / 6.8, vec2((r - 12.6) / 3.4, 3.), step(.5, rad))));
    }
    b = mix(b, vec3(.13, .28, .16), .75 * cover(bed.b, T2, 0.));
    a = mix(a, b, pv);
    rough = mix(rough, .8, pv);
  }
  float court = cover(bed.b, T2, 0.);
  a = mix(a, mix(vec3(.05, .16, .10), vec3(.045, .125, .19), step(.5, h21(floor(p / 60.)))) * (.85 + .3 * q.g), court);
  if (way > 0.) {
    vec3 b = vec3(.30, .275, .235) * (.70 + .40 * m.g + .22 * (q.r - .5)) * mix(1., .82 + .36 * g.a, near);
    a = mix(a, b, way);
  }
  // asphalt, bleached in the middle, with a pale kerb and dust along the edge
  float kerb = max(cover(lay.r, T, .15) - tar, 0.) * (1. - max(way, pv) * .8);
  a = mix(a, vec3(.40, .385, .35) * (.7 + .5 * q.g), kerb * .9);
  if (tar > 0.) {
    vec3 b = mix(vec3(.062, .062, .066), vec3(.108, .105, .101), clamp(.3 + 1.1 * (n.r - .4) + .7 * (m.r - .5), 0., 1.));
    b *= mix(1., .70 + .60 * g.a, near) * (.88 + .24 * q.b);
    b = mix(b, vec3(.15, .125, .09), .5 * smoothstep(.95, .60, lay.r) + .30 * smoothstep(.60, .85, m.b * .7 + q.g * .3) * shade);
    a = mix(a, b, tar);
    rough = mix(rough, .84, tar);
  }
#ifdef SOLID
  // a bank runs down to the water: grass, then a course of rough stones that stays wet
  if (vK == 1.) {
    float k = vE.y, st = smoothstep(.62, .66, k + (q.r - .5) * .06);
    vec2 c = vec2(vE.x / .62, k * 4.);
    c.x += (h11(floor(c.y)) + (f.r - .5) * .3);
    float id = h21(floor(c)), jt = max(pulse(c.x, 0., .10, px / .62), pulse(c.y, 0., .12, px * 1.6));
    vec3 b = mix(vec3(.16, .15, .13), vec3(.27, .25, .215), id) * (.7 + .5 * f.g) * (1. - .5 * jt * mid);
    b = mix(b, vec3(.045, .055, .028), smoothstep(.80, .97, k) * .85);
    a = mix(mix(a, a * vec3(.75, .85, .8), k), b, st);
    N = normalize(N + (f.rgb - .5) * .8 * mid * (.4 + .6 * st));
    tar = kerb = way = pv = 0.;
  }
  if (vK == 2.) a = mix(a, vec3(.105, .102, .098) * (.80 + .4 * q.g) * mix(1., .75 + .5 * g.a, near), 1. - max(tar, way) * .7);
  // the cycle lane: worn green paint between two white lines, a bicycle now and then
  if (vK == 3.) {
    float w = abs(vE.y), wear = smoothstep(.30, .62, q.g * .5 + m.r * .3 + f.g * .2), e = clamp((1.02 - w) / px + .5, 0., 1.);
    a = mix(a, vec3(.050, .150, .115) * (.75 + .5 * m.g), e * mix(.28, .72, wear));
    float line = clamp((.05 - abs(w - 1.08)) / px + .5, 0., 1.) * min(1., .1 / px + .15);
    vec2 s = vec2(mod(vE.x, 74.) - 37., vE.y);
    float t = max(px, .012), sign_ = 0.;
    // two wheels, frame and bar
    #define SEG(A, B) (length(s - A - (B - A) * clamp(dot(s - A, B - A) / dot(B - A, B - A), 0., 1.)) - .045)
    float r = min(abs(length(s - vec2(-.62, 0.)) - .36), abs(length(s - vec2(.62, 0.)) - .36)) - .045;
    r = min(r, min(min(SEG(vec2(-.62, 0.), vec2(-.05, .02)), SEG(vec2(-.05, .02), vec2(-.24, .52))), min(SEG(vec2(-.62, 0.), vec2(-.24, .46)), SEG(vec2(-.24, .46), vec2(.44, .46)))));
    r = min(r, min(min(SEG(vec2(.62, 0.), vec2(.38, .64)), SEG(vec2(-.05, .02), vec2(.44, .46))), min(SEG(vec2(.38, .64), vec2(.62, .68)), SEG(vec2(-.36, .54), vec2(-.12, .54)))));
    sign_ = clamp(-r / t + .5, 0., 1.);
    // an arrow ahead of it
    vec2 o = s - vec2(2.6, .2);
    float ar = max(abs(o.y) - .07, abs(o.x) - .7), hd = max(abs(o.y) * 1.1 + (o.x - 1.25), .62 - o.x);
    sign_ = max(sign_, clamp(-min(ar, hd) / t + .5, 0., 1.));
    a = mix(a, vec3(.62, .61, .57) * (.8 + .3 * f.g), max(line, sign_) * mix(.45, .9, wear));
  }
#endif
  // fallen leaves: single ones close by, a brown tint further off
  float litter = smoothstep(.12, .8, shade) * mix(.62, .26, max(tar, max(way, pv))) * (1. - .8 * inBed) * (1. - court);
#ifdef SOLID
  if (vK < 3.)
#endif
    litter = max(litter, .08);
  {
    vec3 leafC = mix(vec3(.21, .135, .055), vec3(.30, .235, .075), m.g);
    a = mix(a, leafC * .8, litter * .24 * (1. - near));
    if (near > 0.)
      for (int i = 0; i < 2; i++) {
        float S = i == 0 ? .19 : .115;
        vec2 c = p / S + float(i) * 13.7, id = floor(c), r = h22(id + float(i) * 7.);
        float ang = r.x * 6.283, on = step(r.y, litter * (.55 + .9 * q.r));
        vec2 o = mat2(cos(ang), sin(ang), -sin(ang), cos(ang)) * (fract(c) - .5 - (r.yx - .5) * .35);
        float l = clamp((1. - length(o * vec2(2.6, 4.6 + 2. * r.x))) / (px / S * 3.5) + .5, 0., 1.);
        vec3 tint = r.x < .3 ? vec3(.34, .25, .07) : r.x < .65 ? vec3(.20, .115, .05) : r.x < .85 ? vec3(.12, .085, .05) : vec3(.10, .15, .035);
        a = mix(a, tint * (.7 + .6 * r.y) * (.8 + .4 * step(0., o.y)), l * on * near);
      }
  }
  // wet grass is deep green and dull: the rain pass (js/shade/rain.js) tells it from paving by its colour
  float hard = max(max(tar, way), max(max(pv, kerb), max(court, sand)));
#ifdef SOLID
  hard = max(hard, vK > 1.5 ? 1. : vK * smoothstep(.60, .66, vE.y));
#endif
  float lawn = (1. - hard) * min(uWet * 3., 1.);
  a = mix(a, min(a, a.g * vec3(.68, 1., .40)), lawn);
  rough = mix(rough, 1., lawn);
  float open = 1. - .42 * smoothstep(.05, 1., sh.r);  // less sky under the crowns
  if (N.y > .9) N = normalize(N + vec3(f.r - .5, 0., f.b - .5) * .35 * near * (1. - max(tar, max(way, pv))));
  gGlow = .22;
  vec3 c = lit(a, N, P, rough, 0., .025 * (1. - lawn), open);
  // under the crowns the light is warm and green, and a low sun lays long flecks across lawn and road
  c *= mix(vec3(1.), vec3(1.10, 1.03, .80), min(sh.r * 1.6, 1.) * (1. - uNight));
  if (sh.r > .08 && uSun.y > .02 && uNight < .5) {
    vec2 az = normalize(uSun.xz), k = vec2(dot(p, az) * clamp(uSun.y * 1.2, .14, 1.), dot(p, vec2(-az.y, az.x)));
    float fleck = smoothstep(.55, .70, ns(k * .15).g * .58 + ns(k * .57 + .4).r * .42) * smoothstep(.08, .4, sh.r);
    c += a * uSunCol * max(uSun.y, .13) * fleck * .62 * cloudSh(p) * (1. - shadow(P, N)) * (1. - uRain);
  }
  // light of the park's own lamps, painted into the map; and a little of the city's glow under the open sky
  float L = sh.g * sh.g * 2.9;
  c += mix(a, vec3(dot(a, vec3(.4))), .22) * uLamps * (vec3(1., .82, .58) * L + vec3(.030, .028, .030) * open);
  gl_FragColor = vec4(c, 1.);
}
`;
const NOT_WATER = { stencilWrite: true, stencilRef: 1, stencilFunc: THREE.NotEqualStencilFunc, depthFunc: THREE.AlwaysDepth };
const material = (defines, o = {}) =>
  E.mat(VS, COMMON + FS, { ...maps, uLamps: lamps }, { defines: { ...defines }, side: 2, ...o });
// ---- the maps ----
// outlines, their corners rounded by up to `bend` metres
const trace = (c, L, bend) => {
  for (const s of L) {
    const P = typeof s === 'string' ? read(s) : s;
    P.forEach((p, i) => {
      if (!bend) return c[i ? 'lineTo' : 'moveTo'](p[0], -p[1]);
      const from = (q) => {
        const l = Math.hypot(q[0] - p[0], q[1] - p[1]) || 1,
          k = Math.min(0.5, bend / l);
        return [p[0] + (q[0] - p[0]) * k, -p[1] - (q[1] - p[1]) * k];
      };
      c[i ? 'lineTo' : 'moveTo'](...from(P.at(i - 1)));
      c.quadraticCurveTo(p[0], -p[1], ...from(P[(i + 1) % P.length]));
    });
    c.closePath();
  }
};
function sheet(size, paint) {
  const v = document.createElement('canvas');
  v.width = v.height = size;
  const c = v.getContext('2d', { alpha: false, willReadFrequently: true });
  c.fillStyle = '#000';
  c.fillRect(0, 0, size, size);
  const k = size / BOX[2];
  c.setTransform(k, 0, 0, k, -BOX[0] * k, -BOX[1] * k);
  c.globalCompositeOperation = 'lighter';
  // soft: four faint fills half a dot apart, so that slanting edges run straight on a coarse map too
  const fill = (L, colour, bend = 0, soft = false) => {
    c.fillStyle = colour;
    for (const [x, y] of soft
      ? [
          [1, 1],
          [-1, 1],
          [1, -1],
          [-1, -1],
        ]
      : [[0, 0]]) {
      // prettier-ignore
      c.save();
      c.translate((x * 0.5) / k, (y * 0.5) / k);
      c.beginPath();
      trace(c, L, bend);
      c.fill('evenodd');
      c.restore();
    }
  };
  paint(c, fill);
  const t = new THREE.CanvasTexture(v);
  t.flipY = false;
  t.anisotropy = 8;
  t.generateMipmaps = true;
  t.minFilter = THREE.LinearMipmapLinearFilter;
  return t;
}
const WIDE = [0.72, 0.84, 0.62, 0.5, 0.5, 0.52, 0.4, 0.16, 0.7, 0.46, 0.44, 0.5, 0.46, 0.2, 0.18, 0.4]; // crown radius for its height
export function* paint(small, trees, lights) {
  const big = small ? 1024 : 2048,
    half = big / 2;
  maps.tLay.value = sheet(big, (c, fill) => {
    fill(PLAN.ROADS, small ? '#400000' : '#f00', 5, small);
    fill(PLAN.PATHS, small ? '#004000' : '#0f0', 3, small);
    fill(PLAN.PAVED, '#00f');
    fill([PLAZA, disc(CIRCLE[2]), ...PANELS], '#00f');
  });
  yield;
  maps.tBed.value = sheet(half, (c, fill) => {
    fill([...PLAN.SOIL, ...PITS.map((p) => disc(1.1, 12, p))], '#f00');
    fill(PLAN.BEDS, '#0f0');
    fill([disc(11.4), disc(8.8)], '#0f0');
    fill(PLAN.COURTS, '#00f');
  });
  yield;
  maps.tShade.value = sheet(half, (c, fill) => {
    for (const [x, y, h, k] of trees) {
      const r = h * WIDE[k] * 1.05,
        g = c.createRadialGradient(x, -y, 0, x, -y, r);
      g.addColorStop(0, `rgba(150,0,0,1)`);
      g.addColorStop(0.55, `rgba(105,0,0,1)`);
      g.addColorStop(1, 'rgba(0,0,0,1)');
      c.fillStyle = g;
      c.fillRect(x - r, -y - r, 2 * r, 2 * r);
    }
    for (const [x, y, r, k] of lights) {
      const g = c.createRadialGradient(x, -y, 0, x, -y, r);
      for (let i = 0; i <= 8; i++) {
        const t = i / 8;
        g.addColorStop(t, `rgba(0,${Math.round(235 * k * (1 - t * t) * Math.sqrt(1 / (1 + 7 * t * t)))},0,1)`);
      }
      c.fillStyle = g;
      c.fillRect(x - r, -y - r, 2 * r, 2 * r);
    }
    fill(PLAN.WATER, '#00f'); // for the mist
  });
}
// ---- shapes ----
const geometry = (o) => {
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.BufferAttribute(Float32Array.from(o.p), 3));
  if (o.n) g.setAttribute('normal', new THREE.BufferAttribute(Float32Array.from(o.n), 3));
  if (o.e) g.setAttribute('aE', new THREE.BufferAttribute(Float32Array.from(o.e), 2));
  if (o.k) g.setAttribute('aK', new THREE.BufferAttribute(Float32Array.from(o.k), 1));
  g.setIndex(new THREE.BufferAttribute(o.p.length > 196000 ? Uint32Array.from(o.i) : Uint16Array.from(o.i), 1));
  g.computeBoundingSphere();
  return E.frugal(g);
};
export function flat() {
  const p = [],
    I = [];
  for (const P of [read(PLAN.PARK[0]), PLAZA]) {
    const k = p.length / 3;
    p.push(...P.flatMap(([x, y]) => [x, 0, -y]));
    I.push(...earcut(P.flat()).map((i) => i + k));
  }
  const a = E.add(geometry({ p, i: I }), material({}, NOT_WATER), null, -4.9, 'lumphini ground');
  a.a.frustumCulled = false;
  return a;
}
// a ribbon along the cycle lane; on the bridges it climbs with the deck
// returns its points and the pieces on the bridges, see solid()
export function lane(list) {
  const strip = (P, lift, u0) => {
    const o = { p: [], n: [], e: [], i: [] };
    let u = u0;
    P.forEach(([x, y], i) => {
      const a = P[Math.max(0, i - 1)],
        b = P[Math.min(P.length - 1, i + 1)],
        l = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1,
        nx = -(b[1] - a[1]) / l,
        ny = (b[0] - a[0]) / l;
      if (i) u += Math.hypot(x - P[i - 1][0], y - P[i - 1][1]);
      for (const w of [1.25, -1.25]) {
        o.p.push(x + nx * w, lift ? Math.max(onBridge(x, y), 0.06) + 0.012 : 0, -(y + ny * w));
        o.n.push(0, 1, 0);
        o.e.push(u, w);
      }
      if (i) o.i.push(i * 2 - 2, i * 2 - 1, i * 2, i * 2, i * 2 - 1, i * 2 + 1);
    });
    return o;
  };
  // evenly spaced and rounded
  const Q = [];
  for (let i = 0; i + 1 < LOOP.length; i++) {
    const g = (j) => LOOP[(j + LOOP.length - 1) % (LOOP.length - 1)],
      [a, b, c, d] = [g(i - 1), g(i), g(i + 1), g(i + 2)],
      n = Math.max(1, Math.round(Math.hypot(c[0] - b[0], c[1] - b[1]) / 4));
    for (let k = 0; k < n; k++) {
      const t = k / n;
      Q.push(
        [0, 1].map(
          (z) =>
            0.5 *
            (2 * b[z] +
              (c[z] - a[z]) * t +
              (2 * a[z] - 5 * b[z] + 4 * c[z] - d[z]) * t * t +
              (3 * b[z] - a[z] - 3 * c[z] + d[z]) * t * t * t),
        ),
      );
    }
  }
  // the map's few points make the lane swerve; a rider would cut those corners
  for (let k = 0; k < 7; k++)
    Q.splice(0, Q.length, ...Q.map((q, i) => [0, 1].map((z) => q[z] * 0.4 + (Q.at(i - 1)[z] + Q[(i + 1) % Q.length][z]) * 0.3)));
  Q.push(Q[0]);
  const low = strip(Q, false, 0);
  low.k = low.n.map(() => 3).slice(0, low.p.length / 3);
  list.push(E.add(geometry(low), material({ SOLID: 1 }, NOT_WATER), null, -4.8, 'lumphini lane'));
  list[list.length - 1].a.frustumCulled = false;
  // and again over the bridges
  const all = { p: [], n: [], e: [], i: [] };
  const fine = Q.slice(1).flatMap((q, i) => [0, 1, 2, 3].map((k) => [0, 1].map((z) => Q[i][z] + ((q[z] - Q[i][z]) * k) / 4))),
    over = fine.map(([x, y]) => onBridge(x, y) > 0);
  // from one step before a bridge to one step behind it
  for (let i = 0; i < fine.length; i++) {
    if (!over[i]) continue;
    let j = i;
    while (over[j + 1]) j++;
    const s = strip(fine.slice(Math.max(0, i - 1), j + 2), true, i),
      k = all.p.length / 3;
    for (const key of ['p', 'n', 'e']) all[key].push(...s[key]);
    all.i.push(...s.i.map((v) => v + k));
    i = j;
  }
  return [Q, all];
}
// mound, banks, decks and the lane on the bridges: real shapes with the same skin, drawn as one
export function solid(parts) {
  const o = { p: [], n: [], e: [], i: [], k: [] };
  parts.forEach((s, kind) => {
    const k = o.k.length;
    for (const key of ['p', 'n', 'e']) for (const v of s[key]) o[key].push(v);
    for (const v of s.i) o.i.push(v + k);
    for (let i = 0; i < s.p.length / 3; i++) o.k.push(kind);
  });
  return E.add(geometry(o), material({ SOLID: 1 }), null, 0, 'lumphini banks');
}
export function hills() {
  const o = { p: [], n: [], e: [], i: [] },
    x0 = 1118,
    y0 = -1504,
    s = 4,
    nx = 37,
    ny = 26;
  const id = new Map();
  const v = (i, j) => {
    const k = i + j * 100;
    if (id.has(k)) return id.get(k);
    const x = x0 + i * s,
      y = y0 + j * s,
      h = mound(x, y),
      e = 0.6,
      a = mound(x + e, y) - mound(x - e, y),
      b = mound(x, y + e) - mound(x, y - e),
      l = Math.hypot(a, 2 * e, b);
    o.p.push(x, h - 0.012, -y);
    o.n.push(-a / l, (2 * e) / l, b / l);
    o.e.push(0, 0);
    id.set(k, o.p.length / 3 - 1);
    return o.p.length / 3 - 1;
  };
  for (let j = 0; j < ny; j++)
    for (let i = 0; i < nx; i++) {
      const c = [
        [i, j],
        [i + 1, j],
        [i + 1, j + 1],
        [i, j + 1],
      ];
      if (!c.some(([a, b]) => mound(x0 + a * s, y0 + b * s) > 0)) continue;
      const [p, q, r, t] = c.map(([a, b]) => v(a, b));
      o.i.push(p, q, r, p, r, t);
    }
  return o;
}
const ROLL = [0, 0.24, 0.52]; // how far the turned edge of the lawn leans: rounded, so that no crease shows against the light
// down the bank: metres from the waterline towards the water, height, share of the way down
const BANK = [
  [-0.35, 0.012, 0],
  [0, 0.02, 0.05],
  [1.0, -0.62, 0.42],
  [1.7, -1.26, 0.63],
  [1.78, -1.14, 0.66],
  [2.15, -1.18, 0.78],
  [2.3, -1.95, 1],
];
export function banks() {
  const o = { p: [], n: [], e: [], i: [] };
  for (const R of shoreline()) {
    const n = R.length;
    let u = 0;
    for (let i = 0; i <= n; i++) {
      const [x, y, ox, oy] = R[i % n],
        a = R[(i + n - 1) % n],
        b = R[(i + 1) % n],
        l = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1,
        m = [-(b[1] - a[1]) / l, (b[0] - a[0]) / l],
        q = o.p.length / 3;
      if (i) u += Math.hypot(x - a[0], y - a[1]);
      // level grass from the old outline to the new
      o.p.push(ox - m[0] * 0.25, 0.008, -(oy - m[1] * 0.25));
      o.n.push(0, 1, 0);
      o.e.push(u, 0);
      BANK.forEach(([d, h, t], k) => {
        o.p.push(x + m[0] * d, h, -(y + m[1] * d));
        const [d0, h0] = BANK[Math.max(k - 1, 0)],
          [d1, h1] = BANK[Math.min(k + 1, BANK.length - 1)],
          s = Math.hypot(d1 - d0, h1 - h0),
          e = ROLL[k] ?? Math.min(0.9, (h0 - h1) / s);
        o.n.push(m[0] * e, Math.sqrt(1 - e * e), -m[1] * e);
        o.e.push(u, t);
      });
      const w = BANK.length + 1;
      if (i) for (let k = 0; k + 1 < w; k++) o.i.push(q + k - w, q + k, q + k + 1, q + k - w, q + k + 1, q + k + 1 - w);
    }
  }
  return o;
}
export function decks() {
  const o = { p: [], n: [], e: [], i: [] };
  for (const b of BRIDGES) {
    if (b.kind === 'wood') continue;
    const n = 14;
    for (let i = 0; i <= n; i++) {
      const u = (i / n) * 2 * b.l - b.l,
        h = deck(b, u) - 0.03,
        g = (deck(b, u + 0.1) - deck(b, u - 0.1)) / 0.2,
        l = Math.hypot(1, g),
        k = o.p.length / 3;
      for (const w of [b.w / 2, -b.w / 2]) {
        o.p.push(b.x + b.c * u - b.s * w, h, -(b.y + b.s * u + b.c * w));
        o.n.push((-g / l) * b.c, 1 / l, (g / l) * b.s);
        o.e.push(u, w);
      }
      if (i) o.i.push(k - 2, k - 1, k, k, k - 1, k + 1);
    }
  }
  return o;
}
// a tree is x, y, height, kind; the circle in the forecourt gets a ring of palms round a spreading fig
export const trees = () => {
  const K = PLAN.KINDS.split(' '),
    id = Object.fromEntries(K.map((k, i) => [k, i])),
    ways = [PLAN.ROADS, PLAN.PATHS].map((L) =>
      L.map(read).map((P) => {
        const X = P.map((p) => p[0]),
          Y = P.map((p) => p[1]);
        return [P, Math.min(...X) - 5, Math.max(...X) + 5, Math.min(...Y) - 5, Math.max(...Y) + 5];
      }),
    ),
    off = (L, x, y) => L.reduce((d, [P, a, b, c, e]) => (x < a || x > b || y < c || y > e ? d : Math.min(d, edge(P, x, y))), 99);
  // the view from the lawn to the bandstand stays open
  const L = rows(PLAN.TREES)
      .filter(([x, y]) => {
        const u = (x - 1437.6) * 0.92 + (y + 1571) * 0.39,
          v = (y + 1571) * 0.92 - (x - 1437.6) * 0.39;
        return !(v > 0 && v < 36 && Math.abs(u) < 17);
      })
      // Old rain trees arch over the roads, their lowest boughs well above a head; nothing hangs into the way
      .map((t, i) => {
        const [x, y, h, k] = t,
          low = ['fig', 'tamarind', 'mango', 'shower'].includes(K[k]),
          r = (i * 0.618034) % 1,
          road = off(ways[0], x, y),
          path = road < 6 ? 99 : off(ways[1], x, y);
        if (!low && !['rain', 'rain2', 'angsana', 'flame', 'trumpet'].includes(K[k])) return t;
        if (road < 4.5) {
          const kind =
              !low && K[k] !== 'trumpet' && r < 0.7
                ? K[k]
                : r < 0.42
                  ? 'rain'
                  : r < 0.74
                    ? 'rain2'
                    : r < 0.94
                      ? 'angsana'
                      : 'flame',
            tall = { rain: 16.5, rain2: 15.5, angsana: 20, flame: 13 }[kind];
          return [x, y, Math.min(24, Math.max(h * 1.08, tall + 3.2 * ((i * 0.7549) % 1))), id[kind], i % 3 ? 2 : 4];
        }
        if (path < 3.5) {
          const kind = low ? (r < 0.4 ? 'rain' : r < 0.7 ? 'rain2' : r < 0.85 ? 'angsana' : 'flame') : K[k];
          return [
            x,
            y,
            Math.max(h, { rain: 12, rain2: 11, angsana: 14.5, flame: 9.5, trumpet: 13 }[kind] + 2 * ((i * 0.7549) % 1)),
            id[kind],
            3,
          ];
        }
        return t;
      }),
    [x, y] = CIRCLE;
  for (let i = 0; i < 8; i++)
    L.push([x + 6.8 * Math.cos(i * 0.785), y + 6.8 * Math.sin(i * 0.785), 13 + (i % 3) * 0.6, id.royal]);
  L.push([x, y, 9.5, id.fig]);
  PITS.forEach(([x, y], i) => L.push([x, y, 6 + (i % 3) * 0.7, id[i % 5 ? 'angsana' : 'flame']]));
  SHADE_TREES.forEach(([x, y], i) => L.push([x, y, 8 + (i % 3), id[i % 2 ? 'angsana' : 'trumpet']]));
  return L;
};
export { MOUND, inside };
