// The river, canals and their banks. Waves come as slopes from two animated sheets (js/river.js): long ones in red and green, short ones in blue and alpha.
import { CITY } from '../city.js';
// GLSL: is p in one of these boxes? [middle east, middle north, half width, half height]
const f = (v) => v.toFixed(1),
  within = (L) =>
    (L || []).map(([x, y, w, h]) => `all(lessThan(abs(p - vec2(${f(x)}, ${f(-y)})), vec2(${f(w)}, ${f(h)})))`).join(' || ') ||
    'false';
// On a sea or a wide bay the gusts would be seen to repeat every 300 m: far off, broader ones take over, turned against each other
const SEA = `
  vec2 pf = mat2(.7986, .6018, -.6018, .7986) * p;
  float broad = ns(pf * .00083 + t * .0004).b * .55 + ns(p.yx * .00021).g * .45;
  gust = mix(gust, smoothstep(.36, .66, broad), smoothstep(500., 2200., d));
`;
export const WAVE_FS = `precision highp float;
varying vec2 vUv;
uniform vec4 uA[34], uB[34];  // whole waves across the sheet in x and y, height of the slope, speed
uniform float uTime;
void main() {
  vec4 s = vec4(0.);
  for (int i = 0; i < 34; i++) {
    vec4 a = uA[i], b = uB[i];
    float h = float(i) * 2.399;
    s.xy += normalize(a.xy) * a.z * cos(6.2831853 * dot(a.xy, vUv) - a.w * uTime + h);
    s.zw += normalize(b.xy) * b.z * cos(6.2831853 * dot(b.xy, vUv) - b.w * uTime + h * 1.7);
  }
  gl_FragColor = s;
}
`;
export const WATER_FS = `
uniform vec4 uWake[8];
uniform sampler2D tRefl, tWave, tMask;
uniform mat4 uRVP;
uniform float uRefl, uProj;
uniform vec3 uOpen;   // colour of wide water
uniform vec4 uMask;   // corner of the map of water around the eye, 1 / its size, 1 when ready
varying vec3 vP;
// rings from raindrops: slope at p
vec2 rings(vec2 p, float s, float k) {
  vec2 g = vec2(0.);
  for (int l = 0; l < 3; l++) {
    vec2 q = p / s + float(l) * vec2(17.31, 7.77), c = floor(q), o = h22(c + float(l) * 31.);
    float t = uTime * (1.1 + o.x * .7) + o.y * 9., n = floor(t), f = t - n;
    vec2 e = h22(c + n * 7.13 + float(l) * 13.) * .56 + .22, d = q - c - e;
    float r = length(d), w = (r - f * .42) * 26.;
    g += step(h11(n + o.x * 91.), k) * d / max(r, .01) * sin(w) * exp(-w * w * .16) * (1. - f) * (1. - f) * smoothstep(.0, .08, f);
  }
  return g;
}
void main() {
  vec3 Vd = uCam - vP;
  float d = length(Vd);
  vec3 V = Vd / d;
  vec2 p = vP.xz, vh = normalize(-V.xz + 1e-5), sd = vec2(-vh.y, vh.x);
  float t = uTime, foot = max(length(dFdx(p)), length(dFdy(p)));
  // how open the water is here: 0 a narrow canal, 1 the middle of the river; edge: right beside a wall
  vec2 mu = (p - uMask.xy) * uMask.z;
  float in_ = uMask.w * step(max(abs(mu.x - .5), abs(mu.y - .5)), .495);
  float open = in_ > .5 ? smoothstep(.16, .72, textureLod(tMask, mu, 5.).r) : .75;
  float edge = in_ > .5 ? smoothstep(.98, .55, textureLod(tMask, mu, 1.6).r) : 0.;
  // the lakes of a park lie still and green among their trees
  bool park = ${within(CITY.lakes)};
  if (park) open = min(open, .17);
  // wind chop, in patches where gusts touch down
  float gust = smoothstep(.36, .70, ns(p * .0031 + t * vec2(.0011, .0007)).b * .7 + ns(p * .011 - t * .002).r * .3);
${CITY.water ? '' : SEA}  float sA = mix(.012, .060, open) * (.62 + .75 * gust) * (1. + 1.0 * uRain) * (1. - .5 * edge),
        sB = mix(.022, .092, open) * (.40 + 1.05 * gust) * (1. + .5 * uRain);
  float still = mix(1., .58, uNight * (1. - uRain));  // the air drops after dark
  sA *= still;
  sB *= still;
  if (park) sA *= .45, sB *= .62;
  const mat2 M1 = mat2(.8192, .5736, -.5736, .8192), M2 = mat2(.2588, -.9659, .9659, .2588);
  vec2 s = texture2D(tWave, p / 48.).rg + texture2D(tWave, M1 * p / 31.3 + .37).rg * M1;
  vec2 u = texture2D(tWave, p / 7.3).ba + texture2D(tWave, M2 * p / 4.1 + .11).ba * M2;
  vec2 g = (s * sA + u * sB) * .7071;
  // waves smaller than a pixel turn into roughness
  float kA = clamp(log(16. / (2.2 * foot)) / 2.6, 0., 1.), kB = clamp(log(1.8 / (2.2 * foot)) / 2.7, 0., 1.);
  float lost = sA * sA * (1. - kA) + sB * sB * (1. - kB) + .00022;
  // boats: a V of steep little waves, slower waves across it, and churned water that heals behind the stern
  float foam = 0., calm = 0.;
  for (int i = 0; i < 8; i++) {
    vec4 b = uWake[i];
    if (b.w < .1) continue;
    vec2 q = p - b.xy, h = vec2(cos(b.z), -sin(b.z)), e = vec2(-h.y, h.x);
    float a = -dot(q, h), w = dot(q, e), aw = abs(w), L = b.w * 34.;
    if (a < -8. || a > L || aw > a * .42 + 9.) continue;
    float x = max(a, 0.), fade = exp(-x / (L * .30)) * smoothstep(L, L * .7, a), n = ns(p * .11 + b.w).g, big = min(b.w * .13, 1.);
    // older parts of the V have been pushed about by the current and have gaps
    vec4 o = ns(p * .019 + b.w);
    aw = max(0., aw + (o.r - .5) * min(x * .22, 16.));
    float arm = (aw - x * .335 - 1.) / (.9 + x * .045), ea = exp(-arm * arm) * mix(1., smoothstep(.36, .62, ns(p * .043).b), smoothstep(6., 50., x) * .8);
    float lam = clamp(b.w * b.w * .16, 1.4, 8.);
    vec2 ed = normalize(e * sign(w) + h * .62);
    g += ed * sin(6.2832 * (aw * 1.0 - x * .30) / lam * .9) * ea * fade * .24 * big;
    // the slow waves across the V belong to heavy boats; a fast one skims over the water
    g -= h * sin(6.2832 * x / clamp(b.w * b.w * .64, 3., 40.)) * smoothstep(x * .33 + 2., 0., aw) * fade * .035 * big * smoothstep(9., 5., b.w);
    float tr = exp(-w * w / (1.4 + x * .10)) * step(0., a);
    foam += (tr * exp(-x / (b.w * 4.)) * 1.5 + ea * exp(-x / (b.w * 3.2)) * .8 + exp(-a * a * .12 - w * w * .5) * .8) * smoothstep(.34, .86, n * .75 + .45 * ns(p * .43).a) * big;
    calm = max(calm, tr * fade);
  }
  g *= 1. - .55 * calm;
  // rain
  vec2 gw = g;  // the waves alone: rings show in the reflection, hardly in the silt
  float wide = max(length(dFdx(p)), 1e-4), near = 1. - smoothstep(.05, .22, sqrt(wide * foot));
  if (uRain > .01) {
    if (near > 0.) g += (rings(p, .62, uRain) + rings(p + 5.1, .37, uRain) * .8) * .42 * near;
    lost += uRain * mix(.0085, .002, near);
  }
  // a skin of dust and leaves on still canals
  float fleck = mix(.42, smoothstep(.44, .60, ns(p * .83 + t * .002).b * .5 + ns(p * 2.7).a * .5), 1. - smoothstep(.03, .16, foot));
  float scum = (1. - open) * smoothstep(.50, .80, ns(p * .055 + t * .001).g * .7 + ns(p * .31).r * .3) * (.25 + .75 * fleck) * (1. - uRain * .8) * (park ? .3 : 1.);
  vec3 N = normalize(vec3(-g.x, 1., -g.y));
  float sg = sqrt(lost), st = sqrt(sA * sA + sB * sB + lost), ny = max(V.y, .001);
  // reflectance of a rough sea seen at a low angle (the waves that show lean toward the eye)
  float nv = max(dot(N, V), .015), F = .02 + .98 * pow(1. - nv, 5. * exp(-2.69 * st)) / (1. + 22.7 * pow(st, 1.5) * mix(1., .2, smoothstep(1200., 5000., d)));  // far off, a silver ribbon
  if (${within(CITY.ponds)}) scum *= .12;  // a clear pond
  F *= 1. - .55 * scum;
  float lean = dot(N.xz, -vh), side = dot(N.xz, sd);
  vec3 Nl = normalize(vec3(N.xz - vh * sg * .8 * (1. - ny), N.y).xzy);
  vec3 R = reflect(-V, Nl);
  R.y = abs(R.y);
  vec3 r = envMap(normalize(R), clamp(sg * 2.2, .03, .5));
  // houses and trees stand close along a canal: low rays meet them, not the sky (the mirror picture only covers the river)
  float shut = (1. - open) * (1. - smoothstep(.12, .75, R.y + (ns(p * .021).r - .5) * .5));
  r = mix(r, r * vec3(.40, .42, .33), shut);
  r = mix(r, dot(r, vec3(.3, .5, .2)) * vec3(1.08, .98, .92), .55 * uNight);  // brown water drinks the violet of the night sky
  if (uRefl > .5) {
    vec4 q = uRVP * vec4(vP, 1.);
    vec2 uv = q.xy / q.w * .5 + .5;
    float k = 260. / (260. + d), j = ign(), up = uProj * k;
    vec4 a = vec4(0.);
    for (int i = 0; i < 6; i++) {
      float x = (float(i) + j) / 6. * 2. - 1.;
      x = x * (.75 + .85 * x * x);
      vec2 o = vec2(side * V.y * 1.6 + x * sg * .10, -(lean + sg * (x + .55))) * up;
      vec2 w = uv + o;
      float ok = step(.002, w.y) * step(abs(w.x - .5), .498);
      vec4 m = textureLod(tRefl, vec2(clamp(w.x, .002, .998), clamp(w.y, .002, .998)), 0.);
      m.rgb *= 5. / max(5., max(m.r, max(m.g, m.b)));  // a lamp is a streak here, not a spark
      a += vec4(m.rgb, 1.) * m.a * ok;
    }
    a /= 6.;
    r = mix(r, a.rgb / max(a.a, 1e-3), a.a * (1. - smoothstep(5000., 9000., d)));
  }
  r *= 1. + 1.3 * uNight;  // the eye opens up after dark
  // what the water itself looks like: the city's own colour where it is wide (tea brown silt in Bangkok), green in ponds, near black in canals
  vec4 lo = ns(p * .0019 + t * .0004), md = ns(p * .013 + gw * .4);
  vec3 body = mix(vec3(.030, .036, .021), uOpen, smoothstep(.05, .9, open));
  body = mix(body, vec3(.050, .062, .026), smoothstep(.0, .5, open) * smoothstep(1., .45, open) * .75);
  if (park) body = vec3(.032, .050, .021);
  body *= .60 + .32 * lo.r + .34 * md.g;
  body *= 1. - .35 * edge;
  vec2 sh2 = uSun.xz / max(length(uSun.xz), .1);
  float sh = shadow(vP, vec3(0., 1., 0.)) * cloudSh(p);
  // a wave is lit from the sun's side, and its trough is darker than its crest
  body *= clamp(1. - dot(gw, sh2) * 4.2 * (1.12 - uSun.y) - dot(gw + (g - gw) * .12, vh) * 1.1, .30, 2.);
  body = mix(body, vec3(.12, .12, .07), scum * .8);
  // in a storm the steepest crests break
  foam = clamp(foam + smoothstep(.20, .34, length(gw)) * smoothstep(.55, .9, gust) * uRain * ns(p * .31 - t * .01).a * .6, 0., .85);
  vec3 fo = vec3(.60, .56, .47) * (.75 + .5 * ns(p * 1.7).a);
  // muddy water passes light sideways, so a shadow on it is never quite dark or blue
  vec3 E = uSunCol * max(uSun.y, 0.) * mix(.30, 1., sh) + uSkyCol * mix(1., .6, edge) * mix(vec3(1.05, 1., .72), vec3(1.), sh);
  vec3 c = body * E * (1. - F) + r * F;
  c = mix(c, fo * E, foam);
  // the sun's path
  vec3 H = normalize(V + uSun);
  vec2 ds = H.xz / max(H.y, .02) - N.xz / N.y;
  float v2 = lost * .5 + .00012, D = exp(-min(dot(ds, ds) / (2. * v2), 40.)) / (6.2832 * v2);
  float hv = max(dot(H, V), 0.), Fs = .02 + .98 * pow(1. - hv, 5.);
  c += uSunCol * min(D * Fs / (4. * max(ny, st * .6) * pow(max(H.y, .2), 4.)), 26.) * sh * smoothstep(-.01, .07, uSun.y) * (1. - foam) * (1. - .7 * scum);
  // city glow in the silt, and drops thrown up by rain
  c += (body + foam * .3) * uNight * vec3(.95, .74, .58) * (.022 + .05 * edge);
  if (uRain > .01) {
    // close by, each ring has a bright flank and a dark one
    float rr = dot(g - gw, vh);
    c *= clamp(1. + 1.7 * rr, .65, 1.5);
    // a hand's breadth of splash where each drop lands, gone the next moment; further off they run together into a pale veil that drives past in sheets
    float size = exp2(floor(log2(clamp(.14 / wide, 1.5, 12.)) * 3.) / 3.) * 2.6, sheet = smoothstep(.34, .72, ns(p * .0042 + t * vec2(.016, .011)).r);
    vec2 q = gl_FragCoord.xy / size + floor(t * 16.) * vec2(3.71, 9.13);
    vec3 grey = mix(uSkyCol, vec3(dot(uSkyCol, vec3(.3, .5, .2))), .6);
    c = mix(c, grey * .30 + uNight * vec3(.016, .013, .011), uRain * (.08 + .20 * sheet) * smoothstep(8., 140., d));
    vec2 o = fract(q) - .5 - (h22(floor(q)) - .5) * .4;
    float gl = clamp(rr * 3.4, 0., 1.);
    c += gl * gl * gl * (grey * .45 + uNight * vec3(.05, .042, .035));  // and the sky glints on its rim
    c += (1. - .6 * near) * (grey * .42 + uNight * vec3(.05, .042, .036)) * step(1. - .20 * uRain, h21(floor(q) + 3.)) * smoothstep(1., .3, length(o * vec2(1., .8)) / clamp(1.25 / size, .13, .32)) *
         (.45 + .75 * sheet) * mix(1., .4, smoothstep(40., 200., d)) * (1. - smoothstep(500., 2200., d));
  }
  gl_FragColor = vec4(c, 1.);
}
`;
// walls, seen from the water: cast panels, a green tide mark, stains, now and then a drain
export const BANK_VS = `
attribute float aU;
varying vec3 vP;
varying float vU;
void main() {
  vP = position;
  vU = aU;
  gl_Position = projectionMatrix * viewMatrix * vec4(position, 1.);
}
`;
export const BANK_FS = `
varying vec3 vP;
varying float vU;
void main() {
  vec3 N = normalize(cross(dFdx(vP), dFdy(vP)));
  if (dot(N, uCam - vP) < 0.) N = -N;
  float y = vP.y, w = fwidth(vU), fd = 1. - smoothstep(60., 260., length(uCam - vP));
  float id = floor(vU / 3.);
  vec4 n = ns(vec2(vU * .035, y * .06)), m = ns(vec2(vU * .21, y * .03)), k = ns(vec2(vU, y) * .37);
  vec3 a = mix(vec3(.34, .32, .28), vec3(.25, .245, .225), h11(id)) * (.62 + .55 * n.r);
  a *= 1. - .45 * smoothstep(.50, .72, m.g) * smoothstep(-2., .2, y);               // rust and rain streaks
  a *= 1. - .30 * fd * (.5 - k.a);
  a *= 1. - .55 * fd * max(pulse(vU / 3., 0., .014, w / 3.), pulse(y / 1.6 + .06, 0., .02, fwidth(y) / 1.6));
  float tide = smoothstep(-.72 + .5 * (n.g - .5), -1.1 + .4 * (k.r - .5), y);
  a = mix(a, vec3(.045, .062, .022) * (.6 + .8 * k.g), tide * .88);
  a *= mix(1., .5, max(smoothstep(-1.36, -1.52, y), uWet * .6));
  float hole = step(.86, h11(id + 7.)) * smoothstep(.24, .20, length(vec2((fract(vU / 3.) - .5) * 3., y + .75)));
  a = mix(a, vec3(.012), hole * fd);
  gl_FragColor = vec4(lit(a, N, vP, mix(.9, .45, max(uWet, tide * .5)), 0., .04, mix(.55, .9, smoothstep(-1.6, 0., y))), 1.);
}
`;
// floating water hyacinth: mats of leaves that ride down the river
export const RAFT_VS = `
attribute vec2 aU;
attribute vec4 iA, iB, iC;
uniform float uRange, uTime, uRain;
uniform vec3 uEye;
varying vec3 vP, vN;
varying vec2 vU;
flat varying vec2 vK;
void main() {
  float q = cos(iA.w), r = sin(iA.w), T = fract(uTime * iC.x + iC.w), turn = iC.y + T * 3.;
  // each mat drifts a stretch of river, sinks away at the end and starts again upstream
  vec2 drift = vec2(q, -r) * (T - .5) * iC.z;
  float g = (1. - smoothstep(uRange * .85, uRange, length(iA.xyz - uEye))) * smoothstep(0., .04, T) * smoothstep(1., .96, T);
  float a = cos(turn), b = sin(turn);
  vec3 p = position * iB.xyz * g;
  vP = vec3(p.x * a + p.z * b, p.y, -p.x * b + p.z * a) + iA.xyz + vec3(drift.x, 0., drift.y);
  vP.y += .05 * sin(uTime * 1.1 + vP.x * .7) * (1. + uRain) * g - (1. - g) * .3;
  vN = vec3(normal.x * a + normal.z * b, normal.y, -normal.x * b + normal.z * a);
  vU = aU;
  vK = vec2(iB.w, iC.w);
  gl_Position = projectionMatrix * viewMatrix * vec4(vP, 1.);
}
`;
export const RAFT_FS = `
uniform sampler2D tLeaf;
varying vec3 vP, vN;
varying vec2 vU;
flat varying vec2 vK;
void main() {
  vec4 t = texture2D(tLeaf, vU, -.5);
  if (t.a < .34 + .3 * fract(ign() * 7.17)) discard;
  float v = clamp((t.b - .25) / .35, 0., 1.), fl = smoothstep(.61, .67, t.b);
  vec3 a = mix(vec3(.024, .042, .012), vec3(.082, .112, .032), v) * (.7 + .6 * ns(vP.xz * .4).g);
  a = mix(a, vec3(.17, .13, .05), step(.86, ns(vP.xz * .23).b * .7 + v * .5) * .7);
  a = mix(a, vec3(.42, .33, .66), fl) * mix(1., .72, uWet);
  vec3 N = normalize(vN + vec3(t.r - .5, 0., t.g - .5) * 1.3);
  gl_FragColor = vec4(lit(a, N, vP, mix(.42, .28, uWet), 0., .045, .55 + .45 * v), 1.);
}
`;
