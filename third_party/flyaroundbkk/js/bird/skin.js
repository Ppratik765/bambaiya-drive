// What the tuk-tuk looks like: lacquer, chrome, buttoned vinyl, glass tubing, lettering; and the sheet the lettering is on.
import * as THREE from 'three';
import { COMMON } from '../glsl.js';
const MARK = 'M5.478515625 132.451171875V49.951171875H26.85546875V60.478515625H27.392578125Q28.57421875 57.4169921875 30.830078125 54.8388671875Q33.0859375 52.2607421875 36.44287109375 50.72998046875Q39.7998046875 49.19921875 44.2578125 49.19921875Q50.2197265625 49.19921875 55.56396484375 52.3681640625Q60.908203125 55.537109375 64.2919921875 62.33154296875Q67.67578125 69.1259765625 67.67578125 80.029296875Q67.67578125 90.3955078125 64.453125 97.216796875Q61.23046875 104.0380859375 55.859375 107.39501953125Q50.48828125 110.751953125 44.04296875 110.751953125Q39.853515625 110.751953125 36.55029296875 109.35546875Q33.2470703125 107.958984375 30.9375 105.56884765625Q28.6279296875 103.1787109375 27.392578125 100.1171875H27.0703125V132.451171875ZM36.09375 94.208984375Q39.1015625 94.208984375 41.16943359375 92.51708984375Q43.2373046875 90.8251953125 44.33837890625 87.62939453125Q45.439453125 84.43359375 45.439453125 80.029296875Q45.439453125 75.5712890625 44.33837890625 72.37548828125Q43.2373046875 69.1796875 41.16943359375 67.4609375Q39.1015625 65.7421875 36.09375 65.7421875Q33.1396484375 65.7421875 30.9912109375 67.4609375Q28.8427734375 69.1796875 27.68798828125 72.37548828125Q26.533203125 75.5712890625 26.533203125 80.029296875Q26.533203125 84.3798828125 27.68798828125 87.548828125Q28.8427734375 90.7177734375 30.9912109375 92.46337890625Q33.1396484375 94.208984375 36.09375 94.208984375Z M88.8203125 95.8203125V70.146484375H91.828125L106.330078125 49.951171875H130.607421875L106.22265625 81.42578125H100.099609375ZM69.484375 110.0V29.970703125H91.076171875V110.0ZM106.544921875 110.0 92.794921875 86.259765625 106.8671875 70.8984375 131.14453125 110.0Z';
// ---- lettering: red channel the ink, green the same out of focus, for the light around it ----
// the mark top left, the plate top right, ornament under the plate, the sign along the middle; v counts upwards
const N = 1024;
function paint(g) {
  g.setTransform(1, 0, 0, 1, 0, 0);
  g.fillStyle = '#000';
  g.fillRect(0, 0, N, N);
  g.fillStyle = '#fff';
  g.save();
  g.scale(512 / 149.7, 512 / 126.5);
  g.translate(6.5, -18);
  g.fill(new Path2D(MARK));
  g.restore();
  g.textAlign = 'center';
  g.textBaseline = 'alphabetic';
  const say = (t, x, y, w, h, font, k = 1) => {
    g.save();
    g.translate(x, y);
    g.scale(1, k);
    g.font = font;
    const m = g.measureText(t).width;
    if (m > w) g.scale(w / m, 1);
    g.fillText(t, 0, 0);
    g.restore();
  };
  const F = '"Noto Sans Devanagari", "Nirmala UI", "Mangal", sans-serif';
  say('MH 01 9999', 768, 142, 440, 0, `600 150px ${F}`);
  say('मुंबई', 768, 226, 360, 0, `500 62px ${F}`);
  say('बंबइया ड्राइव्ह', 512, 704, 960, 0, `600 150px ${F}`, 1.12);
  // a frieze of flames and lozenges, two to the tile
  g.save();
  g.translate(512, 256);
  for (let k = 0; k < 2; k++) {
    g.save();
    g.translate(128 + k * 256, 128);
    for (const s of [1, -1]) {
      g.save();
      g.scale(1, s);
      for (const [w, h, l] of [
        [34, 104, 9],
        [18, 66, 0],
      ]) {
        g.beginPath();
        g.moveTo(0, -h);
        g.bezierCurveTo(w * 0.2, -h * 0.62, w * 1.7, -h * 0.5, w, 0);
        g.lineTo(-w, 0);
        g.bezierCurveTo(-w * 1.7, -h * 0.5, -w * 0.2, -h * 0.62, 0, -h);
        if (l) {
          g.lineWidth = l;
          g.strokeStyle = '#fff';
          g.stroke();
        } else g.fill();
      }
      for (const d of [1, -1]) {
        g.save();
        g.scale(d, 1);
        g.beginPath();
        g.moveTo(40, -4);
        g.bezierCurveTo(62, -30, 88, -26, 92, -78);
        g.bezierCurveTo(112, -44, 118, -22, 128, -4);
        g.closePath();
        g.fill();
        g.beginPath();
        g.arc(128, -96, 9, 0, 7);
        g.fill();
        g.restore();
      }
      g.restore();
    }
    g.restore();
  }
  g.fillRect(0, 2, 512, 7);
  g.fillRect(0, 247, 512, 7);
  g.restore();
}
let tex = null;
export function sheet() {
  if (tex) return tex;
  const c = Object.assign(document.createElement('canvas'), { width: N, height: N }),
    g = c.getContext('2d', { willReadFrequently: true }),
    out = new Uint8Array(N * N * 4);
  const read = () => {
    paint(g);
    const d = g.getImageData(0, 0, N, N).data,
      M = N / 4;
    // soft copy: a quarter of the size, blurred three times over
    let a = new Float32Array(M * M),
      b = new Float32Array(M * M);
    for (let y = 0; y < M; y++) for (let x = 0; x < M; x++) a[y * M + x] = d[(y * 4 + 2) * N * 4 + (x * 4 + 2) * 4] / 255;
    for (let k = 0; k < 6; k++) {
      const s = k & 1 ? M : 1,
        q = k & 1 ? 1 : M,
        R = 5;
      for (let i = 0; i < M; i++) {
        let sum = 0;
        for (let j = -R; j < M; j++) {
          if (j + R < M) sum += a[i * q + (j + R) * s];
          if (j - R - 1 >= 0) sum -= a[i * q + (j - R - 1) * s];
          if (j >= 0) b[i * q + j * s] = sum / (2 * R + 1);
        }
      }
      [a, b] = [b, a];
    }
    for (let y = 0; y < N; y++)
      for (let x = 0; x < N; x++) {
        const o = ((N - 1 - y) * N + x) * 4,
          X = Math.min(x / 4, M - 1.01),
          Y = Math.min(y / 4, M - 1.01),
          i = X | 0,
          j = Y | 0,
          u = X - i,
          v = Y - j,
          p = j * M + i;
        out[o] = d[(y * N + x) * 4];
        out[o + 1] = 255 * ((a[p] * (1 - u) + a[p + 1] * u) * (1 - v) + (a[p + M] * (1 - u) + a[p + M + 1] * u) * v);
        out[o + 3] = 255;
      }
  };
  tex = new THREE.DataTexture(out, N, N);
  tex.generateMipmaps = true;
  tex.minFilter = THREE.LinearMipmapLinearFilter;
  tex.magFilter = THREE.LinearFilter;
  tex.anisotropy = 8;
  const ready = () => {
    read();
    tex.needsUpdate = true;
  };
  ready();
  if (document.fonts?.load)
    Promise.all([500, 600].map((w) => document.fonts.load(`${w} 48px "Noto Sans Devanagari"`, 'मुंबई MH')))
      .then(ready)
      .catch(() => {});
  return tex;
}

export const VS = `
attribute vec3 aC;
attribute float aM;
attribute vec2 aW;
uniform mat4 uB;       // model to world, measured from the eye
uniform mat4 uW[5];    // the parts that move
uniform vec3 uCam;
uniform float uTime, uWind;
varying vec3 vP, vN, vL, vO;
varying vec2 vW;
varying float vZ;
flat varying vec3 vC;
flat varying float vM;
void main() {
  int part = int(aM / 32. + .001), m = int(mod(aM, 32.) + .5);
  vec3 p = position, n = normal;
  if (m == 7) {        // the fringe streams back
    float k = aW.y, s = uTime * (7. + 13. * uWind);
    p.x -= k * (.012 + .055 * uWind) + k * .014 * sin(s + aW.x * 1.9);
    p.z += k * .016 * sin(s * .83 + aW.x * 2.7 + 1.) * (.4 + uWind);
    p.y += k * uWind * .022;
  } else if (m == 24) {  // and so does the scarf, or it hangs down the pilot's back
    float t = aW.x, w = smoothstep(.0, .25, uWind), s = uTime * (6. + 9. * uWind), h = step(3., aW.y) * 2.3;
    p.y += t * w * (.10 * sin(s - t * 8. + h) + .05 * sin(s * 1.7 - t * 13. + h)) - (1. - w) * t * .42;
    p.z += t * w * .11 * sin(s * .77 - t * 6. + h * 1.7);
    p.x += (1. - w) * t * .42;
    n = vec3(.25 * cos(s - t * 8. + h), 1., .3 * cos(s * .77 - t * 6.));
  }
  p = (uW[part] * vec4(p, 1.)).xyz;
  n = mat3(uW[part]) * n;
  vL = p;
  vO = n;
  vN = mat3(uB) * n;
  vec3 q = (uB * vec4(p, 1.)).xyz;
  vP = q + uCam;
  vW = aW;
  vC = aC;
  vM = float(m);
  gl_Position = projectionMatrix * vec4(mat3(viewMatrix) * q, 1.);
  vZ = gl_Position.w;
}
`;
// shared with everything that is laid over the finished picture
export const BEHIND = `
uniform sampler2D tD;
uniform vec2 uFull, uOff, uNF;
uniform float uFine;
float deep() {
  float z = textureLod(tD, clamp(gl_FragCoord.xy / uFine + uOff, vec2(.5), uFull - .5) / uFull, 0.).r;
  return uNF.x * uNF.y / (uNF.y - z * (uNF.y - uNF.x));
}
`;
export const FS =
  COMMON +
  BEHIND +
  `
uniform mat4 uB;
uniform float uEv, uThrust, uLift, uSpin, uBrake, uWind, uLamp;
uniform vec3 uGlow, uFill, uEye, uSunL;  // the eye and the sun as the tuk-tuk sees them
uniform sampler2D tMark;
varying vec3 vP, vN, vL, vO;
varying vec2 vW;
varying float vZ;
flat varying vec3 vC;
flat varying float vM;
const vec3 PINK = vec3(1., .05, .40), CYAN = vec3(.04, .66, 1.);
vec4 seen(vec3 c) { return vec4(c / (1. + max(c.r, max(c.g, c.b)) * uEv), 1.); }
vec3 out_(vec3 d) { return mat3(uB) * d; }
float cv(float d, float w) { return clamp(.5 - d / max(w, 1e-5), 0., 1.); }
float ggx(vec3 N, vec3 V, vec3 H, float nl, float a) {
  float nh = max(dot(N, H), 0.), nv = max(dot(N, V), 1e-3), d = nh * nh * (a * a - 1.) + 1., k = (sqrt(a) + 1.) * (sqrt(a) + 1.) / 8.;
  return min(a * a / (PI * d * d) / ((nv * (1. - k) + k) * (nl * (1. - k) + k) * 4.), 90.);
}
// The city as lacquer and chrome mirror it: sky above, a ragged skyline with lit windows, and below the streets, whose light comes from
// the same map the streets themselves use, so what slides over the belly is what is really down there.
vec3 town(vec3 R, float r) {
  vec3 c = envMap(vec3(R.x, max(R.y, .015), R.z), r);
  float soft = .012 + r * .5, az = atan(R.z, R.x) * 3.1831, el = R.y;
  vec3 grey = uSkyCol * .16 + uGndCol * .20 + uSunCol * max(uSun.y, 0.) * .03;
  float drop = clamp(1.2 - vP.y / 260., 0., 1.);
  for (int k = 0; k < 2; k++) {
    float n = k == 0 ? 2.3 : 1.1, i = floor(az * n), f = fract(az * n), a = h11(i * 1.37 + float(k) * 17.), top = (k == 0 ? .05 + .16 * a * a : .02 + .42 * a * a * a) * drop;
    float in_ = smoothstep(.04, .04 + soft, f) * smoothstep(1., 1. - soft, f) * smoothstep(top + soft, top - soft * .5, el);
    vec2 w = vec2(az * n * (k == 0 ? 9. : 15.), el * (k == 0 ? 90. : 70.)), g = fract(w);
    float win = smoothstep(.2, .35, g.x) * smoothstep(.95, .8, g.x) * smoothstep(.25, .4, g.y) * smoothstep(.95, .8, g.y);
    float on_ = step(.52, h21(floor(w) + i)), fine = clamp(1.3 - r * 9., 0., 1.);
    vec3 lampc = mix(vec3(1., .70, .38), vec3(.72, .86, 1.), step(.7, h11(i * 3.3)));
    vec3 wall = grey * mix(.45, 1.2, h11(i * 5.7)) + uNight * lampc * mix(.10, win * on_ * .85, fine);
    c = mix(c, wall, in_ * .92);
  }
  if (el < .06 + r * .3) {
    float t = clamp(max(vP.y, 3.) / max(-el, .02), 0., 420.);
    vec2 q = vP.xz + R.xz * t;
    vec3 g = grey * (.45 + .8 * ns(q * .006).g);
    float st = smoothstep(.60, .74, ns(q * .0031).r) + .6 * smoothstep(.66, .78, ns(q * .009 + .4).g);
    g += uNight * vec3(1., .64, .32) * st * .32;
    if (uNight > .02) g += localLight(vec3(q.x, 1.5, q.y), vec3(0., 1., 0.)) * .30;
    // its own light from the road, when that is close
    g += CYAN * uLift * .5 * exp(-vP.y * .35) * uLamp;
    c = mix(c, g, smoothstep(.02 + r * .25, -.05 - r * .4, el));
  }
  return c;
}
float roofed(vec3 L) {  // sun kept off by its own canopy
  if (uSunL.y < .02) return 0.;
  float t = (1.80 - L.y) / uSunL.y;
  vec2 q = L.xz + uSunL.xz * t;
  float s = .02 + .05 * max(t, 0.);
  return t < .06 ? 1. : 1. - smoothstep(-s, s, min(min(q.x + 1.6, 1.2 - q.x), .78 - abs(q.y)));
}
void main() {
  if (deep() < vZ - .15) discard;
  int m = int(vM + .5);
  vec3 L = vL, V = normalize(uCam - vP), N = normalize(vN), O = normalize(vO), vl = normalize(uEye - L);
  if (dot(N, V) < 0. && (m == 6 || m == 7 || m == 24 || m == 25 || m == 9)) { N = -N; O = -O; }
  float d = length(uCam - vP), px = length(fwidth(L)) + 1e-5;
  vec2 dw = fwidth(vW) + 1e-6;
  vec3 a = vC, e = vec3(0.), G = N;
  float ro = .5, me = 0., f0 = .04, coat = 0., ao = 1.;
  bool inside = abs(L.z) < .63 && L.x < .92 && L.x > -1.44 && L.y < 1.78;
  // under the canopy, and down among the seats, there is less sky
  float shade_ = inside ? mix(.30, .75, smoothstep(.5, 1.5, L.y)) : mix(.62, 1., smoothstep(.2, .55, L.y));
  if (L.y < .5 && O.y < 0.) shade_ *= .8;
  float lamps = uLamp;
  if (m == 0) {          // candy lacquer: colour over silver flake, under clear
    vec2 f = floor(vP.xz * 0. + vec2(L.x + L.z, L.y) * 900.);
    float near = clamp(1.6 - px * 900., 0., 1.);
    vec3 red = vec3(.42, .003, .012);
    a = red * (.80 + .35 * smoothstep(.3, .9, L.y));
    // darker below the gold line; a frieze of flames between two more of them along the flank
    float foot = cv(vW.y - .400, dw.y);
    a = mix(a, vec3(.055, .002, .012), foot);
    vec2 u = vec2((vW.x - .62) / .34, (vW.y - .505) / .165);
    float band = vW.x < 2.4 && vW.x > .70 && abs(O.z) > .5 ? smoothstep(0., .03, min(u.y, 1. - u.y)) * step(0., u.y) * step(u.y, 1.) : 0.;
    float gold = band * textureGrad(tMark, vec2(.5 + fract(u.x) * .5, .5 + u.y * .25), vec2(dFdx(u.x) * .5, dFdx(u.y) * .25), vec2(dFdy(u.x) * .5, dFdy(u.y) * .25)).r;
    gold = max(gold, vW.x > 2.8 ? cv(abs(vW.y - .52) - .004, dw.y) : 0.);
    me = .62;
    ro = .34;
    a = mix(a, vec3(.80, .50, .13), gold);
    me = mix(me, .95, gold);
    a *= 1. + (h21(f) - .5) * .8 * near * (1. - gold);
    N = normalize(N + (vec3(h21(f + 1.), h21(f + 2.), h21(f + 3.)) - .5) * .10 * near);
    coat = 1.;
  } else if (m == 1) {
    a = vec3(.86, .56, .17);
    me = 1.;
    ro = .20;
  } else if (m == 8) {
    a = vC.r > .5 ? vec3(.80, .81, .83) : vC * 1.5;
    me = 1.;
    ro = .10;
  } else if (m == 11) {  // steel pressed into little pyramids
    a = vC.r > .5 ? vec3(.74, .75, .77) : vC;
    me = 1.;
    ro = .17;
    vec2 q = vec2(vW.x + vW.y, vW.x - vW.y) / .046, f = fract(q) - .5;
    float k = clamp(1.4 - max(dw.x, dw.y) / .02, 0., 1.);
    vec2 s = abs(f.x) > abs(f.y) ? vec2(sign(f.x), 0.) : vec2(0., sign(f.y));
    vec2 t = vec2(s.x + s.y, s.x - s.y) * .30 * smoothstep(0., .08, abs(abs(f.x) - abs(f.y)) + .04);
    bool under = O.y < -.5;
    N = normalize(N + (under ? out_(vec3(t.x, 0., t.y)) : out_(vec3(0., t.y, t.x))) * k);
    ao *= mix(1., .55 + .45 * smoothstep(.5, .36, max(abs(f.x), abs(f.y))), k);
    if (!under) {  // the sign's light on it
      vec2 g = vec2((vW.x + .2) / .4, (vW.y - .725) / .338 + .5);
      float h = texture2D(tMark, vec2(clamp(g.x, 0., 1.) * .5, .5 + clamp(g.y, 0., 1.) * .5)).g;
      vec2 o = max(abs(g - .5) - .5, 0.);
      e += PINK * (h * 1.1 + .14 * exp(-dot(o, o) * 9.)) * (.35 + .65 * lamps) * (.6 + .6 * max(0., t.y * 2. + .5));
    }
  } else if (m == 5) {   // buttoned vinyl
    vec2 q = vec2(vW.x + vW.y, vW.x - vW.y) / .125, f = fract(q) - .5, h = 1. - 4. * f * f;
    float k = clamp(1.5 - max(dw.x, dw.y) / .05, 0., 1.), puff = h.x * h.y;
    vec2 gr = f * h.yx, t = vec2(gr.x + gr.y, gr.x - gr.y) * 1.25;
    vec3 ty = normalize(cross(O, vec3(0., 0., 1.)));
    N = normalize(N + out_(vec3(0., 0., 1.) * t.x + ty * -t.y * (abs(O.y) > .6 ? sign(O.y) : 1.)) * k);
    ao *= mix(1., .38 + .62 * smoothstep(.0, .35, sqrt(max(puff, 0.))), k);
    vec2 c = fract(q + .5) - .5;
    float bt = cv(length(vec2(c.x + c.y, c.x - c.y)) * .0884 - .0115, max(dw.x, dw.y)) * k;
    a = mix(vC, vec3(.80, .52, .16), bt);
    me = bt;
    ro = mix(.36, .22, bt);
    coat = .45 * (1. - bt);
  } else if (m == 6) {   // canopy: navy vinyl, gold and cream stripes, stitched over the hoops, the mark on its crown
    float u = abs(vW.y), w = dw.y;
    a = vec3(.010, .020, .090);
    float st = cv(abs(u - .70) - .035, w), th = max(cv(abs(u - .625) - .006, w), cv(abs(u - .775) - .006, w));
    a = mix(a, vec3(.70, .42, .07), st);
    a = mix(a, vec3(.62, .58, .48), th);
    float seam = 9.;
    for (int i = 0; i < 6; i++) seam = min(seam, abs(vW.x - (float(i) * .54 - 1.52 - (i == 4 ? .02 : i == 5 ? .10 : 0.))));
    float dash = cv(abs(seam - .012) - .0016, dw.x) * step(.35, fract(vW.y * 70.)) * clamp(1.5 - dw.y * 60., 0., 1.);
    a = mix(a, vec3(.60, .55, .42), dash * .8);
    ao *= .75 + .25 * smoothstep(.0, .02, seam);
    if (O.y > 0.) {
      vec2 g = vec2(vW.y / .46 + .5, (vW.x + .22) / .62 + .5);
      if (min(g.x, g.y) > 0. && max(g.x, g.y) < 1.) a = mix(a, vec3(.72, .44, .09), textureGrad(tMark, vec2(g.x * .5, .5 + g.y * .5), vec2(dFdx(vW.y) / .92, dFdx(vW.x) / 1.24), vec2(dFdy(vW.y) / .92, dFdy(vW.x) / 1.24)).r);
      ao = max(ao, .9);
    } else a *= .8;
    a *= .86 + .28 * ns(L.xz * 1.3).g;
    N = normalize(N + (ns(L.xz * 2.1).rgb - .5) * .10);
    ro = .42;
    coat = .5;
    shade_ = O.y > -.2 ? 1. : .4;
  } else if (m == 7) {
    float k = abs(fract(vW.x) - .5) * 2.;
    a = mix(vec3(.60, .36, .05), vec3(.45, .03, .03), smoothstep(.84, .90, vW.y)) * (.75 + .35 * abs(sin(vW.x * 60.)) * clamp(1.5 - dw.x * 40., 0., 1.));
    a *= mix(1., .7, k * vW.y);
    ro = .8;
    shade_ = .9;
    e += a * vec3(1., .55, .5) * .22 * lamps * (1. - vW.y);
  } else if (m == 15) {  // glass tubing: white where it is thickest
    float t = max(dot(N, V), 0.), run = .82 + .18 * sin(uTime * 2.6 - vW.x * 5.);
    e = (vC * mix(1.6, 6.5, lamps) + vec3(1.) * pow(t, 2.5) * mix(.8, 3.6, lamps)) * run;
    a = vC * .4;
    ro = .1;
  } else if (m == 12) {  // the screen: rubber round it, a dark strip on top
    float k = min(1. - abs(vW.x), min(vW.y, 1. - vW.y) * 2.);
    if (k > .035 && vW.y < .87) discard;
    a = vec3(.012);
    ro = .1;
    coat = 1.;
  } else if (m == 13) {
    float r = length(vW), w = fwidth(vW.x) * 20.;
    a = vec3(.7);
    N = normalize(N + out_(vec3(0., 0., 1.)) * (pulse(vW.x * 7., 0., .5, w * .35) - .5) * .5);
    e = vec3(1., .93, .80) * (.25 + lamps * (9. * exp(-r * r * 3.) + 2.));
    ro = .06;
    coat = 1.;
  } else if (m == 14) {
    float r = length(vW), w = fwidth(r) * 7., ring = pulse(r * 7. + .2, 0., .55, w), seg = pulse(atan(vW.y, vW.x) * 3.8197, .08, .92, fwidth(vW.x) * 4.);
    bool red = vC.g < .1;
    a = vC * vec3(.5, .5, .4) + .01;
    float on_ = red ? .55 + 1.6 * uBrake : .35;
    e = vC * (red ? 1. : .75) * (.12 + lamps * on_ * (1.4 + 4.5 * exp(-r * r * 2.6))) * mix(.45, 1.25, ring) * mix(.7, 1., seg);
    e += vec3(1., .5, .4) * exp(-r * r * 14.) * lamps * on_ * 2.2;
    ro = .08;
    coat = 1.;
  } else if (m == 17) {  // steel that has been hot: straw, plum, blue towards the lip
    float t = clamp(vW.x + (ns(L.xy * 1.5).g - .5) * .3, 0., 1.);
    a = vec3(.62, .61, .60);
    a = mix(a, vec3(.70, .50, .24), smoothstep(.10, .35, t));
    a = mix(a, vec3(.42, .20, .40), smoothstep(.35, .58, t));
    a = mix(a, vec3(.13, .22, .52), smoothstep(.58, .85, t));
    me = 1.;
    ro = .22;
    e += vec3(1., .28, .05) * smoothstep(.72, 1., vW.x) * uThrust * .7;
  } else if (m == 18) {
    float t = vW.x;
    a = vec3(.02);
    e = mix(vec3(.75, .90, 1.) * 9., vec3(.10, .42, 1.) * 2.2, smoothstep(0., .75, t)) * (.25 + .9 * uThrust);
    e += vec3(1., .35, .08) * smoothstep(.7, 1., t) * uThrust * 1.2;
  } else if (m == 19) {  // blades of the lifting fan over a well of light
    float r = length(vW), an = atan(vW.y, vW.x) + uSpin * vC.r, n_ = 9., b_ = fract(an / 6.28318 * n_ + r * .9);
    float blade = smoothstep(.10, .20, b_) * smoothstep(.72, .62, b_) * step(.30, r) * step(r, .84), hub_ = step(r, .30);
    float blur_ = clamp(uLift * 1.2 - .2, 0., 1.);
    blade = mix(blade, .55 * step(.30, r) * step(r, .84), blur_);
    float rim_ = smoothstep(.84, .87, r);
    a = mix(vec3(.02), vec3(.55, .56, .58), max(max(blade, hub_), rim_));
    me = max(max(blade, hub_), rim_);
    ro = .2;
    float well = (1. - max(hub_, rim_)) * (1. - blade * .75);
    e = CYAN * (well * 4.5 + smoothstep(.80, .86, r) * smoothstep(.92, .88, r) * 5. + .25 * blade) * uLift * mix(.5, 1., lamps);
    e += vec3(1.) * well * uLift * 1.6 * smoothstep(.75, .3, r) * mix(.4, 1., lamps);
  } else if (m == 21) {
    vec2 g = vec2(vW.x * .5, .5 + vW.y * .5);
    vec4 t = texture2D(tMark, g);
    float w = fwidth(t.r) + .02;
    if (t.r < .45) discard;
    float core = smoothstep(.55, .95, t.g);
    e = mix(PINK * 4.2, vec3(1., .72, .86) * 7.5, core) * (.35 + .65 * lamps) * (.96 + .04 * sin(uTime * 47.));
    a = vec3(.3);
  } else if (m == 22) {
    float t = texture2D(tMark, vec2(vW.x, .25 + vW.y * .25)).r, edge = min(min(vW.x, 1. - vW.x) * 5.4, min(vW.y, 1. - vW.y));
    a = mix(vec3(.80, .60, .20), vec3(.35, .01, .02), t);
    a = mix(vec3(.35, .01, .02), a, smoothstep(.045, .06, edge));
    e = a * mix(.5, 3.4, lamps) * (.75 + .35 * exp(-pow((vW.y - .5) * 2.4, 2.)));
    ro = .2;
    coat = .8;
  } else if (m == 23) {
    float t = texture2D(tMark, vec2(.5 + vW.x * .5, .75 + vW.y * .25)).r, edge = min(min(vW.x, 1. - vW.x) * 2.74, min(vW.y, 1. - vW.y));
    a = mix(vec3(.74), vec3(.02), max(t, cv(abs(edge - .05) - .012, fwidth(edge))));
    e = a * vec3(1., .92, .8) * lamps * 1.1 * smoothstep(-.4, 1.2, vW.y);
    ro = .35;
  } else if (m == 3 || m == 4 || m == 25) {
    a = m == 4 ? vec3(.016) : vC;
    ro = m == 25 ? .9 : .5;
    if (m == 4) {
      if (vW.x > .97) ao *= .55 + .45 * pulse(vW.y * 46., 0., .7, dw.y * 46.);
      ro = .72;
    }
  } else if (m == 20) {
    a = vec3(.75);
    me = 1.;
    ro = .03;
  } else if (m == 16) {  // helmet: cream with a red and a gold band over the crown
    vec3 q = L - vec3(.385, 1.54, 0.);
    a = vec3(.72, .68, .58);
    a = mix(a, vec3(.50, .01, .02), cv(abs(q.z) - .034, px));
    a = mix(a, vec3(.75, .46, .08), cv(abs(abs(q.z) - .046) - .005, px));
    coat = 1.;
    ro = .3;
  } else if (m == 2) {
    a = vec3(.015);
    coat = 1.;
    ro = .05;
  } else if (m == 24) {
    a = mix(vC, vec3(.62, .03, .03), step(.5, fract(vW.x * 7.)) * step(.05, vW.x) * .85);
    ro = .85;
    shade_ = max(shade_, .6);
  } else if (m == 9) {
    a = vC * (.85 + .3 * ns(L.xy * 2.3 + L.z).g);
    ro = .85;
  } else if (m == 10) {
    a = vC;
    ro = .5;
  } else if (m == 26) {
    ro = .6;
    a = vC;
  }
  ao *= shade_;
  // rain: drops standing on lacquer, a film on the rest
  if (uWet > .01 && !inside && ro < .6 && m != 18 && m != 15 && m != 21 && m != 22 && d < 16.) {
    vec2 q = (abs(O.y) > .6 ? L.xz : abs(O.z) > .6 ? L.xy : L.zy) * 52.;
    vec3 s = vec3(0.);
    for (int i = 0; i < 2; i++) {
      vec2 c = floor(q), o = h22(c + float(i) * 7.), r = fract(q) - mix(vec2(.3), vec2(.7), o);
      float k = .14 + .28 * h21(c + 3.1), l = length(r);
      s += vec3(r / k, 1.) * step(h21(c + 9.7), .5) * smoothstep(k, k * .7, l);
      q = q * 1.9 + 3.3;
    }
    vec3 t1 = normalize(cross(N, vec3(.01, 1., .02))), t2 = cross(t1, N);
    N = normalize(N + (t1 * s.x + t2 * s.y) * (m == 8 || m == 17 ? .10 : .30) * uWet * clamp(1.3 - px * 90., 0., 1.));
  }
  if (dot(N, V) < .02) N = normalize(N + V * (.03 - dot(N, V)));
  O = normalize(N * mat3(uB));
  float nl = max(dot(N, uSun), 0.), sh = nl > 0. && uSunCol.r + uSunCol.b > 1e-4 ? shadow(vP, G) * cloudSh(vP.xz) * (m == 6 && O.y > 0. ? 1. : roofed(L)) : 0.;
  vec3 F0 = mix(vec3(f0), a, me), dif = a * (1. - me), sun = uSunCol * nl * sh;
  vec3 sky = mix(uGndCol, uSkyCol, N.y * .5 + .5) * ao;
  // light of the town from below, of the evening sky from above, and its own: tubes under the eaves and along the foot, a lamp in the cabin
  vec3 own = uGlow * (.5 - .5 * N.y) * ao + uFill * (.55 + .45 * N.y) * ao;
  own += localLight(vP, N) * .42 * ao;
  float ez = .77 - abs(L.z), ey = 1.76 - L.y;
  vec3 tube = vec3(0., ey, sign(L.z) * ez);
  float t2 = dot(tube, tube) + .02;
  own += PINK * lamps * .20 * max(dot(O, tube) / sqrt(t2) * .7 + .3, 0.) / (t2 * 2.2 + .12) * (L.y < 1.74 ? 1. : .15);
  float fy = .30 - L.y;
  own += CYAN * lamps * .09 * max(-O.y * .6 + .4 + .3 * abs(O.z), 0.) / (fy * fy * 5. + .12) * (inside ? .15 : 1.);
  if (inside || m == 6 && O.y < 0.) {
    vec3 q = vec3(-.35, 1.72, 0.) - L;
    own += vec3(1., .62, .30) * lamps * .62 * max(dot(O, normalize(q)) * .7 + .3, 0.) / (dot(q, q) + .35);
  }
  if (L.x < -1.3) {  // jets and tail lamps on the tail itself
    vec2 q = vec2(L.y - .30, abs(L.z) - .30);
    own += (vec3(.30, .55, 1.) * .12 + vec3(1., .3, .1) * .05) * uThrust / (dot(q, q) * 9. + .3) * max(-O.x * .6 + .4 - O.y * .4, 0.);
    q = vec2(L.y - .815, abs(L.z) - .515);
    own += vec3(1., .03, .02) * lamps * (.05 + .16 * uBrake) / (dot(q, q) * 14. + .2);
  }
  vec3 c = dif * (sun + sky + own);
  vec3 H = normalize(V + uSun);
  float nv = max(dot(N, V), 1e-3), vh = pow(1. - max(dot(V, H), 0.), 5.);
  c += sun * ggx(N, V, H, nl, max(ro * ro, .003)) * (F0 + (1. - F0) * vh);
  vec3 R = reflect(-V, N);
  float bend = min(length(fwidth(R)) * .55, .5); // thin bright tubes would glitter with windows
  vec3 rf = town(R, max(coat > .3 ? .02 : ro, bend));
  // tubes and lamps show in anything that shines
  vec3 Rl = R * mat3(uB);
  float tz = (sign(Rl.z) * .79 - L.z) / (abs(Rl.z) > .02 ? Rl.z : .02), ty = L.y + Rl.y * tz - 1.76, tx = L.x + Rl.x * tz;
  if (tz > .0 && inside && L.y < 1.7) rf += PINK * lamps * 2.2 * exp(-ty * ty * mix(220., 14., ro)) * step(-1.6, tx) * step(tx, 1.2);
  if (L.y < .75 && Rl.y < 0.) rf += CYAN * lamps * uLift * .5 * smoothstep(.0, -.7, Rl.y);
  float occ = mix(1., inside ? .5 : .9, step(.01, 1. - shade_));
  vec3 Fe = F0 + (max(vec3(1. - ro), F0) - F0) * pow(1. - nv, 5.);
  if (coat > .01) {
    c += (mix(uGndCol * .5, uSkyCol, smoothstep(-.4, .7, R.y)) + own) * F0 * me * ao * .9;
    float F = (.05 + .95 * pow(1. - nv, 4.6)) * coat;
    c = c * (1. - F) + rf * F * occ * 1.25 + sun * min(ggx(N, V, H, nl, .0045) * 1.6, 140.) * (.045 + .955 * vh) * coat;
  } else c += (rf * occ + own * .35 * me) * Fe * mix(ao, 1., .5) * (1. - ro * .45);
  if (uFlash > .001) c += FLASH * uFlash * (dif * ao * (.20 + .14 * N.y + .60 * max(dot(N, uStrike), 0.)) + Fe * .30 * (1. - ro * .5));
  gl_FragColor = seen(max(c + e, 0.));
}
`;
