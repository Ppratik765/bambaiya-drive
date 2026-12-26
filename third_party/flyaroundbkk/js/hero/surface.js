// Light and weather shared by everything in the hero district: walls, roofs, relief, props and one-off solids.
export const LN = 8; // screens and big signs that light their surroundings, nearest first
export const SURFACE = `
#define LN ${LN}
uniform vec4 uLP[LN];  // place, reach in metres
uniform vec3 uLC[LN];
vec3 screenLight(vec3 N, vec3 P) {
  vec3 s = vec3(0.);
  for (int i = 0; i < LN; i++) {
    vec3 d = uLP[i].xyz - P;
    float q = dot(d, d), r = uLP[i].w * uLP[i].w;
    s += uLC[i] * (max(dot(N, d) / sqrt(q + .01), 0.) * .85 + .15) * r / (q + r) * smoothstep(r * 60., r * 12., q);
  }
  return s;
}
// noise read inside a branch: Windows gets no derivative there. s: scale of p to metres, px: metres in one pixel
vec4 nsAt(vec2 p, float s, float px) {
#ifdef WIN
  return textureLod(tNoise, p, WLOD(px, s));
#else
  return texture2D(tNoise, p);
#endif
}
#ifdef WIN
vec3 skyline(vec3 s, vec3 d, vec3 P, float rough) {
  float el = d.y / max(length(d.xz), .05), az = atan(d.x, -d.z) + dot(P.xz, vec2(.0021, -.0017)) * .35, soft = .012 + rough * .25;
  vec3 base = mix(uGndCol, uSkyCol, .45) * vec3(1.02, 1., .96);
  // far blocks and a nearer row that hides them, worked out side by side
  vec2 n = vec2(17., 6.5), x = az * n + vec2(0., 3.7), i = floor(x), f = x - i;
  vec2 r = vec2(h11(i.x * 1.7), h11(i.y * 1.7 + 40.)), r2 = vec2(h11(i.x * 5.1 + 7.), h11(i.y * 5.1 + 7.));
  vec2 h = vec2(.06 + .20 * r.x * r.x, .03 + .52 * r.y * r.y * r.y) - .0011 * P.y * vec2(.5, 1.);
  vec2 m = smoothstep(-soft, soft, h - el) * smoothstep(vec2(0.), soft * n * .4, f) * smoothstep(vec2(0.), soft * n * .4, 1. - f);
  vec4 w = vec4(x * vec2(7., 13.), el * vec2(80., 46.)), fr = fract(w), wf = abs(fr - .5);
  vec2 band = .75 + .25 * step(.4, fr.zw), on = vec2(h21(floor(w.xz) + i.x * 13.), h21(floor(w.yw) + i.y * 13.));
  on = step(.84, on) * smoothstep(0., .35, .5 - wf.xy) * smoothstep(0., .3, .5 - wf.zw) * smoothstep(.3, .02, rough) * .30 + .028;
  vec3 c0 = mix(base * mix(.22, .62, r2.x) * band.x, uSkyCol * .55, .45) + uNight * mix(vec3(1., .68, .36), vec3(.75, .88, 1.), step(.7, r2.x)) * on.x,
       c1 = mix(base * mix(.22, .62, r2.y) * band.y, uSkyCol * .55, .12) + uNight * mix(vec3(1., .68, .36), vec3(.75, .88, 1.), step(.7, r2.y)) * on.y;
  return mix(mix(s, c0, m.x), c1, m.y);
}
vec3 cityEnv(vec3 d, vec3 P, float rough) { return skyline(envMap(d, rough), d, P, rough); }
#else
// the sky, and in front of it a made-up skyline, as polished surfaces mirror them
vec3 cityEnv(vec3 d, vec3 P, float rough) {
  vec3 s = envMap(d, rough);
  float el = d.y / max(length(d.xz), .05);
  if (el > .62) return s;
  float az = atan(d.x, -d.z) + dot(P.xz, vec2(.0021, -.0017)) * .35;
  float soft = .012 + rough * .25;
  for (int k = 0; k < 2; k++) {  // far blocks first, then a nearer row that hides them
    float n = k == 0 ? 17. : 6.5, x = az * n + float(k) * 3.7, i = floor(x), f = x - i;
    float r = h11(i * 1.7 + float(k) * 40.), h = (k == 0 ? .06 + .20 * r * r : .03 + .52 * r * r * r) + .004 * P.y * 0.;
    h -= .0011 * P.y * (k == 0 ? .5 : 1.);
    float m = smoothstep(soft, -soft, el - h) * smoothstep(0., soft * n * .4, f) * smoothstep(1., 1. - soft * n * .4, f);
    float r2 = h11(i * 5.1 + 7.);
    vec3 c = mix(uGndCol, uSkyCol, .45) * mix(.22, .62, r2) * vec3(1.02, 1., .96);
    vec2 w = vec2(x * (k == 0 ? 7. : 13.), el * (k == 0 ? 80. : 46.));
    float band = .75 + .25 * step(.4, fract(w.y));
    c = mix(c * band, uSkyCol * .55, k == 0 ? .45 : .12);
    vec2 wf = abs(fract(w) - .5), wd = fwidth(w);  // lit windows over there: soft, sparse, gone before they get too small to draw
    float on = step(.84, h21(floor(w) + i * 13.)) * smoothstep(.5, .15, wf.x) * smoothstep(.5, .2, wf.y) * smoothstep(.3, .02, rough) * (1. - smoothstep(.12, .4, max(wd.x, wd.y)));
    c += uNight * mix(vec3(1., .68, .36), vec3(.75, .88, 1.), step(.7, r2)) * (on * .30 + .028);
    s = mix(s, c, m);
  }
  return s;
}
#endif
vec3 streetGlow(vec3 N, vec3 P) {  // lamps, shops and traffic below, after dark
  float px = length(uCam - P) * .0009, n = textureLod(tNoise, P.xz * .0061, WLOD(px, .0061)).g, y = max(P.y, 0.);
  vec3 c = mix(vec3(1., .69, .42), vec3(.95, .84, .74), smoothstep(.45, .6, textureLod(tNoise, P.xz * .0027 + .4, WLOD(px, .0027)).r));
  return uNight * c * (.17 * exp(-y / 7.) + .030 * exp(-y / 45.) + .008) * (.4 + 1.4 * smoothstep(.40, .70, n)) *
         (.62 - .32 * N.y);
}
// opaque things. sun: how much of the sun arrives (cast shadows and the wall's own relief), found by the caller
vec3 shade(vec3 alb, vec3 N, vec3 V, vec3 P, float rough, float metal, float f0, float ao, float sun) {
  float wet = uWet * (.45 + .55 * max(N.y, 0.)) * (1. - metal);
  alb *= 1. - .38 * wet;
  rough = mix(rough, .28, wet * .75);
  f0 = max(f0, .035 * wet);
  float nl = max(dot(N, uSun), 0.) * sun;
  vec3 amb = mix(uGndCol, uSkyCol, N.y * .5 + .5) * ao, dif = alb * (1. - metal), F0 = mix(vec3(f0), alb, metal);
  vec3 c = dif * (uSunCol * nl + amb + (streetGlow(N, P) + screenLight(N, P) + localLight(P, N)) * (.3 + .7 * ao));
  vec3 H = normalize(V + uSun);
  float nv = max(dot(N, V), .02), nh = max(dot(N, H), 0.), a = max(rough * rough, .003), d = nh * nh * (a * a - 1.) + 1.;
  float k = (rough + 1.) * (rough + 1.) / 8., G = 1. / ((nv * (1. - k) + k) * (nl * (1. - k) + k) * 4.);
  vec3 F = F0 + (1. - F0) * pow(1. - max(dot(V, H), 0.), 5.);
  c += uSunCol * nl * min(a * a / (PI * d * d) * G, 60.) * F;
  vec3 Fe = F0 + (max(vec3(1. - rough), F0) - F0) * pow(1. - nv, 5.);
  vec3 R = reflect(-V, N);
#ifdef WIN
  vec3 s = envMap(R, rough);
  if (rough < .26) s = skyline(s, R, P, rough);
  return c + s * Fe * ao * (1. - rough * .5);
#else
  return c + (rough < .26 ? cityEnv(R, P, rough) : envMap(R, rough)) * Fe * ao * (1. - rough * .5);
#endif
}
#ifdef WIN
// shadow() of common.js without its loops: four places on the disc instead of five, turned once
float sunAtPoint(vec3 P, vec3 N) {
  float o = 2.8 - 1.9 * max(dot(N, uSun), 0.), g = ign() * 6.2832, s = 1.;
  vec3 a = (uSM0 * vec4(P + N * uTx.x * o, 1.)).xyz, b = (uSM1 * vec4(P + N * uTx.y * o, 1.)).xyz, c = (uSM2 * vec4(P + N * uTx.z * o, 1.)).xyz;
  vec3 ea = abs(a - .5), eb = abs(b - .5), ec = abs(c - .5);
  vec2 d = vec2(cos(g), sin(g)), t = vec2(-d.y, d.x);
#define TAPS(T, q, r) dot(vec4(textureLod(T, vec3(q.xy + d * .35 * r, q.z), 0.), textureLod(T, vec3(q.xy + t * .61 * r, q.z), 0.), textureLod(T, vec3(q.xy - d * .79 * r, q.z), 0.), textureLod(T, vec3(q.xy - t * .94 * r, q.z), 0.)), vec4(.25))
  if (max(ea.x, ea.y) < .485 && a.z < 1.) { a.z -= uBias.x; s = TAPS(tS0, a, uPx3.x); }
  else if (max(eb.x, eb.y) < .485 && b.z < 1.) { b.z -= uBias.y; s = TAPS(tS1, b, uPx3.y); }
  else if (max(ec.x, ec.y) < .49 && c.z < 1.) { c.z -= uBias.z; s = mix(TAPS(tS2, c, uPx3.z), 1., smoothstep(.40, .49, max(ec.x, ec.y))); }
  return dot(N, uSun) > 0. ? s * cloudSh(P.xz) : 0.;
}
#else
float sunAtPoint(vec3 P, vec3 N) { return dot(N, uSun) > 0. ? shadow(P, N) * cloudSh(P.xz) : 0.; }
#endif
vec3 kelvin(float w) {  // 0 cool tube, .45 neutral, 1 warm bulb
  return mix(vec3(.74, .90, 1.), mix(vec3(1., .92, .78), vec3(1., .62, .30), smoothstep(.45, 1., w)), smoothstep(0., .45, w));
}
float cov(float x, float w) { return clamp(x / w + .5, 0., 1.); }
`;
