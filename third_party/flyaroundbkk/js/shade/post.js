// Full-screen passes, in the order they run: ambient occlusion, temporal antialiasing, then the film camera
// (meter, motion blur, depth of field, bloom, streak, print). js/mod/lens.js drives everything after the antialiasing.
const Q = 'precision highp float;varying vec2 vUv;';
// One bad pixel (not a number, or infinite) would spread through every blur and stay in the history for good.
const OK = `
vec3 ok(vec3 c) { return c.r + c.g + c.b < 2e5 ? max(c, 0.) : vec3(0.); }`;
const DEPTH = `
uniform sampler2D tD;
uniform vec2 uNF;
float Z(vec2 u) { return uNF.x * uNF.y / (uNF.y - textureLod(tD, u, 0.).r * (uNF.y - uNF.x)); }`;
const IGN = `
float ign(vec2 p) { return fract(52.9829189 * fract(dot(p, vec2(.06711056, .00583715)))); }`;

// Ambient occlusion at half size, by the horizon method: in each of a few directions find how high the surroundings
// rise on both sides, and integrate the open arc between them. Steps bunch up near the pixel, so one pass gives both the
// tight contact shadow at the foot of a wall and the broad shade of a street canyon. Output: r = openness, g = distance.
export const AO_FS =
  Q +
  DEPTH +
  IGN +
  `
uniform sampler2D tC;
uniform vec2 uPx, uN;  // uN: directions, steps
uniform vec4 uPr;
uniform float uFrame, uEx;
#define HPI 1.5707963
vec3 V(vec2 u, float z) { return vec3((u * 2. - 1.) * uPr.xy * z, -z); }
vec3 at(vec2 u) {
  u = (floor(u / uPx) + .5) * uPx;
  return V(u, Z(u));
}
float arc(float h, float n, float cn) { return .25 * (cn + 2. * h * sin(n) - cos(2. * h - n)); }
void main() {
  vec2 uv = (floor(vUv / uPx + .25) + .5) * uPx;
  float z = Z(uv);
  float far = smoothstep(9000., 5000., z);
  if (far <= 0.) {
    gl_FragColor = vec4(1., min(z, 60000.), 0., 1.);
    return;
  }
  vec3 p = V(uv, z);
  vec2 ex = vec2(uPx.x, 0.), ey = vec2(0., uPx.y);
  vec3 r = at(uv + ex) - p, l = p - at(uv - ex), u = at(uv + ey) - p, b = p - at(uv - ey);
  vec3 N = normalize(cross(abs(r.z) < abs(l.z) ? r : l, abs(u.z) < abs(b.z) ? u : b));
  vec3 v = normalize(-p);
  float R = clamp(2.5 + z * .055, 3., 60.);                   // metres
  float sr = clamp(R / (z * uPr.y) * .5, uPx.y * 6., .22);  // the same, as a share of the picture height
  float fr = mod(uFrame, 16.);
  float n1 = ign(gl_FragCoord.xy + 5.588238 * fr), n2 = fract(ign(gl_FragCoord.yx + 17.3) + fr * .61803399);
  float open = 0.;
  for (int s = 0; s < 3; s++) {
    if (float(s) >= uN.x) break;
    float a = (float(s) + n1) * 3.14159265 / uN.x;
    vec3 d = vec3(cos(a), sin(a), 0.);
    vec3 o = d - dot(d, v) * v, ax = normalize(cross(d, v));
    vec3 pn = N - ax * dot(N, ax);
    float ln = max(length(pn), 1e-4), cn = clamp(dot(pn, v) / ln, 0., 1.);
    float n = (dot(o, pn) < 0. ? -1. : 1.) * acos(cn);
    vec2 low = vec2(cos(n + HPI), cos(n - HPI)), h = low;
    for (int k = 0; k < 5; k++) {
      if (float(k) >= uN.y) break;
      float t = (float(k) + n2) / uN.y;
      vec2 q = d.xy * vec2(uPr.y / uPr.x, 1.) * max(sr * t * t, uPx.y * (1.6 + 1.5 * float(k)));
      vec3 A = at(uv + q) - p, B = at(uv - q) - p;
      float la = length(A), lb = length(B);
      h.x = max(h.x, mix(low.x, dot(A / max(la, 1e-4), v), smoothstep(R, R * .35, la)));
      h.y = max(h.y, mix(low.y, dot(B / max(lb, 1e-4), v), smoothstep(R, R * .35, lb)));
    }
    open += ln * (arc(acos(clamp(h.x, -1., 1.)), n, cn) + arc(-acos(clamp(h.y, -1., 1.)), n, cn));
  }
  open = clamp(open / uN.x, 0., 1.);
  // lamps, signs and lit windows are light sources, they do not darken in a corner
  vec3 c = textureLod(tC, uv, 0.).rgb * uEx;
  float glow = smoothstep(1.2, 3., max(c.r, max(c.g, c.b)));
  gl_FragColor = vec4(mix(1., mix(open * open, 1., glow), far), min(z, 60000.), 0., 1.);
}
`;
// Smooths the occlusion along each surface and never across an edge.
export const AOB_FS =
  Q +
  `
uniform sampler2D tA;
uniform vec2 uPx;
void main() {
  vec4 c = textureLod(tA, vUv, 0.);
  float z = c.g, lim = z * .03;
  vec2 g = vec2(dFdx(z), dFdy(z));
  g = abs(g.x) + abs(g.y) < lim ? g : vec2(0.);
  float s = c.r * 1.5, w = 1.5;
  for (int y = -1; y <= 1; y++)
    for (int x = -1; x <= 1; x++) {
      if (x == 0 && y == 0) continue;
      vec2 o = vec2(x, y) * 2.;
      vec2 a = textureLod(tA, vUv + o * uPx, 0.).rg;
      float k = exp(-abs(a.g - z - dot(g, o)) / (z * .006 + .06));
      s += a.r * k;
      w += k;
    }
  gl_FragColor = vec4(s / w, z, 0., 1.);
}
`;

// Temporal antialiasing. History alpha counts how many frames a pixel has been gathering, so a fresh pixel settles in a
// few frames as a true average and an old one stays calm. Anything that moves by itself writes alpha .98 into the scene
// (moving() in engine.js) and is given a short memory, so cars leave no trail.
export const TAA_FS =
  Q +
  OK +
  `
uniform sampler2D tC, tH, tD, tM;
uniform mat4 uRe;
uniform vec2 uPx, uJ, uHx;  // a pixel of the scene, where in it this frame looks, a pixel of the result
uniform float uN, uStill, uUp;
vec3 Y(vec3 c) {
  c = c / (1. + max(c.r, max(c.g, c.b)));
  return vec3(dot(c, vec3(.25, .5, .25)), dot(c, vec3(.5, 0., -.5)), dot(c, vec3(-.25, .5, -.25)));
}
vec3 iY(vec3 y) {
  float t = y.x - y.z;
  vec3 c = vec3(t + y.y, y.x + y.z, t - y.y);
  return max(c / (1. - min(max(c.r, max(c.g, c.b)), .9985)), 0.);
}
// Catmull-Rom in five taps: keeps the history sharp while the view drifts
vec4 past(vec2 u) {
  if (uStill > .5) return textureLod(tH, u, 0.);
  vec2 p = u / uHx, c = floor(p - .5) + .5, f = p - c;
  vec2 w0 = f * (-.5 + f * (1. - .5 * f)), w1 = 1. + f * f * (-2.5 + 1.5 * f), w2 = f * (.5 + f * (2. - 1.5 * f)),
       w3 = f * f * (-.5 + .5 * f), w = w1 + w2;
  vec2 a = (c - 1.) * uHx, b = (c + w2 / w) * uHx, d = (c + 2.) * uHx;
  vec4 m = textureLod(tH, b, 0.);
  vec3 s = m.rgb * w.x * w.y + textureLod(tH, vec2(a.x, b.y), 0.).rgb * w0.x * w.y +
           textureLod(tH, vec2(d.x, b.y), 0.).rgb * w3.x * w.y + textureLod(tH, vec2(b.x, a.y), 0.).rgb * w.x * w0.y +
           textureLod(tH, vec2(b.x, d.y), 0.).rgb * w.x * w3.y;
  return vec4(max(s / (w.x * w.y + (w0.x + w3.x) * w.y + w.x * (w0.y + w3.y)), 0.), m.a);
}
void main() {
  vec3 m = vec3(0.), s = m, c = m;
  float ws = 0., zn = 2., wm = 0.;
  vec2 zo = vec2(0.), ip = vUv / uPx, df = uUp > 1. ? floor(ip) + .5 - ip : vec2(0.);  // to the middle of the nearest pixel of the scene
  float sharp = uUp > 1. ? 1.8 * uUp * uUp : 2.4;
  for (int y = -1; y <= 1; y++)
    for (int x = -1; x <= 1; x++) {
      vec2 o = vec2(x, y);
      if (x == 0 || y == 0) {
        float z = textureLod(tD, vUv + (o + df) * uPx, 0.).r;
        if (z < zn) {
          zn = z;
          zo = (o + df) * uPx;
        }
      }
      vec3 q = Y(ok(textureLod(tC, vUv + (o + df) * uPx, 0.).rgb));
      vec2 r = o + df + uJ;
      float w = exp(-sharp * dot(r, r));  // where this jittered sample really sits
      wm = max(wm, w);
      c += q * w;
      ws += w;
      m += q;
      s += q * q;
    }
  c /= ws;
  m /= 9.;
  s = sqrt(max(s / 9. - m * m, 0.));
  vec4 p = uRe * vec4(vec3(vUv + zo, zn) * 2. - 1., 1.);
  vec2 u = uStill > .5 ? vUv : p.xy / p.w * .5 + .5 - zo;
  vec4 h = past(u);
  float n = h.a;
  if (any(lessThan(u, vec2(0.))) || any(greaterThan(u, vec2(1.))) || p.w < 0. || uN < 1.) n = 0.;
  bool mv = textureLod(tM, vUv + zo, 0.).a < .99;
  vec3 H = Y(h.rgb), d = H - m, e = abs(d) / max(s * mix(uUp > 1. ? 1.35 : 1.15, 1.6, uStill), vec3(.0015));
  float k = max(e.x, max(e.y, e.z));
  vec3 K = k > 1. ? m + d / k : H;
  H = mix(K, H, mv ? 0. : uStill * .5);
  n = min(n, mv ? 2.5 : uN);
  // Where more pixels are shown than drawn, only a sample that fell close by has much to say about this one
  float k1 = uUp > 1. ? clamp(wm, .04, 1.) : 1.;
  gl_FragColor = vec4(iY(mix(H, c, k1 / (n + k1))), n + k1);
}
`;

// ---- the camera ----

// One pixel that remembers: r = exposure trim in stops, g = focus distance as a power of two.
export const METER_FS =
  Q +
  DEPTH +
  `
uniform sampler2D tB, tP;
uniform vec4 uK;  // x, y: how fast exposure and focus follow; z: metres the operator expects; w: 1 = lock focus there
uniform vec4 uE;  // exposure, key, strength, limit in stops
// lo: the least step, just above what a half float can tell apart at that size, or the last bit of the way is never walked
float follow(float a, float b, float k, float lo) {
  float d = b - a, s = max(abs(d) * k, k > 0. ? lo : 0.);
  return a + sign(d) * min(s, abs(d));
}
void main() {
  vec2 p = texelFetch(tP, ivec2(0), 0).rg;
  float l = 0., w = 0., f = 0., fw = 0., want = log2(uK.z);
  for (int y = 0; y < 6; y++)
    for (int x = 0; x < 8; x++) {
      vec2 u = (vec2(x, y) + .5) / vec2(8., 6.), e = u * 2. - 1.;
      vec3 c = textureLod(tB, u, 0.).rgb;
      float k = exp(-dot(e, e) * 1.1);
      l += log2(dot(c, vec3(.2126, .7152, .0722)) * uE.x + .002) * k;
      w += k;
      // the subject is near the middle and near where the operator points; anything else hardly pulls
      float z = log2(clamp(Z(.5 + e * vec2(.13, .17)), 1., 30000.));
      k = exp(-dot(e, e) * 1.6 - abs(z - want) * 2.2) + 1e-4;
      f += z * k;
      fw += k;
    }
  float ev = clamp((log2(uE.y) - l / w) * uE.z, -uE.w, uE.w * .8);
  gl_FragColor = vec4(follow(p.x, ev, min(uK.x * (ev < p.x ? 2. : 1.), 1.), .0005), follow(p.y, mix(f / fw, want, uK.w), uK.y, .008), 0., 1.);
}
`;

// Shutter blur from the camera's own movement, found by projecting each pixel back through the last frame's view.
export const MOTION_FS =
  Q +
  OK +
  IGN +
  `
uniform sampler2D tC, tD;
uniform mat4 uRe;
uniform float uS, uFrame, uAsp;
const float N = 8.;
vec2 vel(vec2 u, float z) {
  vec4 p = uRe * vec4(vec3(u, z) * 2. - 1., 1.);
  vec2 v = (u - (p.xy / p.w * .5 + .5)) * uS * vec2(uAsp, 1.);
  return v * min(1., .045 / max(length(v), 1e-6)) / vec2(uAsp, 1.);
}
void main() {
  vec3 c = ok(textureLod(tC, vUv, 0.).rgb);
  float z = textureLod(tD, vUv, 0.).r;
  vec2 v = vel(vUv, z);
  vec2 q = v * vec2(textureSize(tC, 0));
  if (dot(q, q) > .5) {
    float j = ign(gl_FragCoord.xy + 5.588 * mod(uFrame, 16.)) - .5, w = 1.;
    for (float i = 0.; i < N; i++) {
      float t = (i + .5 + j * .8) / N - .5;
      vec2 u = vUv + v * t;
      // something nearer only smears over this pixel if it is itself moving that far
      vec2 b = vel(u, textureLod(tD, u, 0.).r);
      float k = clamp(length(b) / max(length(v) * abs(t) * 2., 1e-6), 0., 1.);
      c += ok(textureLod(tC, u, 0.).rgb) * k;
      w += k;
    }
    c /= w;
  }
  gl_FragColor = vec4(c, 1.);
}
`;

// Radius of the disc a lamp spreads to at a distance, as a share of picture height; negative in front of the focus.
// Nothing within half to one and a half times the focus distance is touched, and the rest comes in slowly: a blur that
// starts right behind the subject is what makes a city look like a model on a table.
const COC = `
uniform sampler2D tM;
uniform vec3 uDof;  // far limit, near limit, how much of the disc surfaces get (lamps get all of it)
float coc(float z) {
  float x = log2(z) - texelFetch(tM, ivec2(0), 0).g;
  return x > 0. ? uDof.x * smoothstep(.55, 3.4, x) : -uDof.y * smoothstep(.9, 2.8, -x);
}`;
// Half-size picture with the blur radius (in half-size pixels) in alpha.
export const COC_FS =
  Q +
  OK +
  DEPTH +
  COC +
  `
uniform sampler2D tC;
uniform vec2 uPx;  // of the full picture
void main() {
  vec4 s = vec4(0.);
  float lo = 1e3, hi = -1e3, k = .5 / uPx.y;
  for (int i = 0; i < 4; i++) {
    vec2 u = vUv + (vec2(i & 1, i >> 1) - .5) * uPx;
    float c = coc(Z(u)) * k;
    s += vec4(ok(textureLod(tC, u, 0.).rgb), 1.) * (abs(c) + .05);
    lo = min(lo, c);
    hi = max(hi, c);
  }
  gl_FragColor = vec4(s.rgb / s.a, -lo > hi ? lo : hi);
}
`;
// For each 16-pixel tile, the widest foreground blur that could reach it.
export const REACH_FS =
  Q +
  `
uniform sampler2D tC;
uniform vec2 uPx;
void main() {
  float m = 0.;
  for (int y = 0; y < 8; y++)
    for (int x = 0; x < 8; x++) m = max(m, -textureLod(tC, vUv + (vec2(x, y) - 3.5) * 3.5 * uPx, 0.).a);
  gl_FragColor = vec4(m);
}
`;
// The lens itself: gathers a disc of light on a golden-angle spiral. Lamps and surfaces behind the subject are gathered
// apart. A lamp opens into a full disc that holds its light and colour, clipped to a cat's eye toward the edge of frame
// where the barrel cuts into the pupil; walls and roofs get a fraction of that blur, so buildings stay buildings. What
// stands in front of the subject is a third sum, laid over both. Alpha: how much of this replaces the sharp picture.
export const GATHER_FS =
  Q +
  `
uniform sampler2D tC, tN;
uniform vec2 uPx;
uniform vec3 uLamp;  // above which light counts as a lamp, where it does so fully, gain
uniform float uTaps, uAsp, uCat, uShare;
const mat2 GA = mat2(-.7373688, .6754903, -.6754903, -.7373688);
// foreground blur fades in with its size, or a wall that runs toward the eye would show a line where it starts
float soft(float r) { return smoothstep(.15, 1.5, r); }
float top(vec3 c) { return max(c.r, max(c.g, c.b)); }
void main() {
  vec4 c = textureLod(tC, vUv, 0.);
  float R = max(abs(c.a), textureLod(tN, vUv, 0.).r);
  if (R < .15) {
    gl_FragColor = vec4(c.rgb, 0.);
    return;
  }
  R += .5;
  vec2 cat = (vUv - .5) * vec2(uAsp, 1.) * uCat, a = vec2(1., 0.);
  vec3 lamp = vec3(0.);
  float lk = smoothstep(uLamp.x, uLamp.y, top(c.rgb));
  vec4 bg = vec4(c.rgb * (1. - lk), 1.) * .5 * step(0., c.a) + vec4(0., 0., 0., 1e-4), fg = vec4(c.rgb, 1.) * .4 * soft(-c.a);
  for (int i = 0; i < 48; i++) {
    if (float(i) >= uTaps) break;
    a = GA * a;
    vec2 o = a * sqrt((float(i) + .5) / uTaps) * R;
    vec4 t = textureLod(tC, vUv + o * uPx, 0.);
    float d = length(o), rb = max(min(c.a, t.a), 0.), rf = max(-t.a, 0.);
    vec2 q = o / max(R - .5, 1.);
    float eye = smoothstep(1.12, .9, length(q - cat));
    float k = smoothstep(uLamp.x, uLamp.y, top(t.rgb)) * smoothstep(0., .5, rb);
    lamp += t.rgb * k * clamp(rb - d + .7, 0., 1.) * eye * (.8 + .4 * dot(q, q)) / max(rb * rb, .7);
    bg += vec4(t.rgb * (1. - k), 1.) * clamp(rb * uShare - d + 1., 0., 1.);
    fg += vec4(t.rgb, 1.) * clamp(rf - d + 1., 0., 1.) * soft(rf) * eye;
  }
  lamp *= R * R / uTaps * uLamp.z;
  float af = clamp(fg.a / uTaps * 2.6, 0., 1.);
  vec3 back = bg.rgb / bg.a;
  float ab = max(smoothstep(.2, .9, c.a * uShare), smoothstep(.1, .7, top(lamp) / (top(back) + uLamp.x * .1)));
  gl_FragColor = vec4(mix(back + lamp, fg.a > 0. ? fg.rgb / fg.a : c.rgb, af), max(af, ab));
}
`;
// Closes the gaps between spiral samples and grows the blur one pixel under sharp edges.
export const FILL_FS =
  Q +
  `
uniform sampler2D tC;
uniform vec2 uPx;
uniform float uR;
void main() {
  vec4 s = vec4(0.);
  float a = 0.;
  for (int y = -1; y <= 1; y++)
    for (int x = -1; x <= 1; x++) {
      vec4 t = textureLod(tC, vUv + vec2(x, y) * uPx * uR, 0.);
      float k = (x == 0 ? 2. : 1.) * (y == 0 ? 2. : 1.);
      s += vec4(t.rgb, 1.) * k * (t.a + .01);
      a += t.a * k;
    }
  gl_FragColor = vec4(s.rgb / s.a, a / 16.);
}
`;

// Bloom pyramid. The first step mixes in the soft picture and puts the strong lights alone into alpha, which feeds the
// red halo of film stock (halation) and the streak.
export const DOWN_FS =
  Q +
  OK +
  `
uniform sampler2D tC, tF;
uniform vec2 uPx;
uniform vec3 uT;  // above which the light counts as strong, where it counts fully, whether tF holds a soft picture
vec4 T(vec2 u) {
  vec4 c = textureLod(tC, u, 0.);
  if (uT.x > 0.) {
    c.rgb = ok(c.rgb);
    if (uT.z > 0.) {
      vec4 f = textureLod(tF, u, 0.);
      c.rgb = mix(c.rgb, f.rgb, f.a);
    }
    float l = max(c.r, max(c.g, c.b));
    c.a = min(l, uT.y * 4.) * smoothstep(uT.x, uT.y, l);
  }
  return c;
}
void main() {
  vec4 s = T(vUv) * 4.;
  s += T(vUv + uPx) + T(vUv - uPx) + T(vUv + vec2(uPx.x, -uPx.y)) + T(vUv + vec2(-uPx.x, uPx.y));
  gl_FragColor = min(s / 8., vec4(400.));
}
`;
export const UP_FS =
  Q +
  `
uniform sampler2D tC, tB;
uniform vec2 uPx;  // of the smaller picture
uniform vec4 uW;   // weight of this size and of all wider ones, for the bloom and for the halo
void main() {
  vec2 h = uPx * .5;
  vec4 s = textureLod(tB, vUv + vec2(-h.x * 2., 0.), 0.) + textureLod(tB, vUv + vec2(h.x * 2., 0.), 0.) +
           textureLod(tB, vUv + vec2(0., -h.y * 2.), 0.) + textureLod(tB, vUv + vec2(0., h.y * 2.), 0.);
  s += 2. * (textureLod(tB, vUv + h, 0.) + textureLod(tB, vUv - h, 0.) + textureLod(tB, vUv + vec2(h.x, -h.y), 0.) +
             textureLod(tB, vUv + vec2(-h.x, h.y), 0.));
  vec4 c = textureLod(tC, vUv, 0.);
  gl_FragColor = vec4(c.rgb * uW.x + s.rgb / 12. * uW.y, c.a * uW.z + s.a / 12. * uW.w);
}
`;
// Anamorphic streak: a sideways smear of only the very brightest lights, run twice with growing steps.
export const STREAK_FS =
  Q +
  `
uniform sampler2D tC;
uniform vec3 uS;  // step in x, threshold (0 on the second run), softness
void main() {
  vec3 s = vec3(0.);
  float w = 0.;
  for (float i = -6.; i <= 6.; i++) {
    vec3 c = textureLod(tC, vUv + vec2(i * uS.x, 0.), 0.).rgb;
    if (uS.y > 0.) c *= smoothstep(uS.y, uS.y * 3., max(c.r, max(c.g, c.b)));
    float k = exp(-abs(i) * uS.z);
    s += c * k;
    w += k;
  }
  gl_FragColor = vec4(s / w, 1.);
}
`;

const AGX = `
vec3 curve(vec3 v) {
  vec3 x2 = v * v, x4 = x2 * x2;
  return 15.5 * x4 * x2 - 40.14 * x4 * v + 31.96 * x4 - 6.868 * x2 * v + .4298 * x2 + .1191 * v - .00232;
}
// scene light to picture: log encoding, contrast about middle grey, film curve
vec3 film(vec3 v, float con) {
  const mat3 M = mat3(.842479062253094, .0423282422610123, .0423756549057051, .0784335999999992, .878468636469772,
                      .0784336, .0792237451477643, .0791661274605434, .879142973793104);
  const mat3 I = mat3(1.19687900512017, -.0528968517574562, -.0529716355144438, -.0980208811401368, 1.15190312990417,
                      -.0980434501171241, -.0990297440797205, -.0989611768448433, 1.15107367264116);
  // The curve bleaches strong colours to white, as film does. Half of the way back keeps a lamp amber and a beacon red.
  float m = max(max(v.r, max(v.g, v.b)), 1e-5);
  vec3 hue = pow(max(v, 0.) / m, vec3(.4545));
  vec4 e = (log2(max(vec4(M * v, m), 1e-10)) + 12.47393) / 16.5;
  e = clamp((e - .606) * con + .606, 0., 1.);
  v = max(I * curve(e.rgb), 0.);
  return mix(v, hue * curve(e.aaa), .5 * smoothstep(.6, 5., m));
}`;
// The print: everything that happens in the glass and on the film, then the grade.
export const OUT_FS =
  Q +
  OK +
  DEPTH +
  COC +
  AGX +
  `
uniform sampler2D tC, tF, tB, tS, tG, tO;
uniform float uOver;
uniform vec2 uPx;
uniform vec4 uGlass;   // fringe, edge softness, sharpness, vignette
uniform vec4 uGlow;    // bloom share, halation, streak, grain
uniform vec4 uTone;    // exposure, contrast, saturation, saturation of warm lights
uniform vec3 uWhite;   // light balance
uniform float uPow;    // weight of the middle tones
uniform vec3 uLift;    // colour of the deepest black
uniform vec3 uShade, uHigh;  // tint of shadows and highlights
uniform vec4 uRnd;     // grain offset and size
uniform float uAsp, uSoft;
void main() {
  vec2 e = vUv - .5;
  float r2 = dot(e * vec2(uAsp, 1.), e * vec2(uAsp, 1.)) / (.25 * (1. + uAsp * uAsp));  // 1 in the corners
  vec3 a = ok(textureLod(tC, vUv, 0.).rgb), c = a;
  vec3 b = (textureLod(tC, vUv + vec2(uPx.x, 0.), 0.).rgb + textureLod(tC, vUv - vec2(uPx.x, 0.), 0.).rgb +
            textureLod(tC, vUv + vec2(0., uPx.y), 0.).rgb + textureLod(tC, vUv - vec2(0., uPx.y), 0.).rgb) *
           .25;
  b = b.r + b.g + b.b < 2e5 ? b : a;
  c = max(c + clamp((c - b) * uGlass.z, -c * .3, c * .3), 0.);
  c = mix(c, b, r2 * r2 * uGlass.y);
  if (uGlass.x > 0.) {  // the glass bends red a little less and blue a little more
    vec2 f = e * r2 * uGlass.x;
    c.r += ok(textureLod(tC, vUv - f, 0.).rgb).r - a.r;
    c.b += ok(textureLod(tC, vUv + f, 0.).rgb).b - a.b;
    c = max(c, 0.);
  }
  if (uSoft > 0.) {
    float k = smoothstep(.5, 1.8, coc(Z(vUv)) * uDof.z / uPx.y);
    vec4 f = textureLod(tF, vUv, 0.);
    c = mix(c, f.rgb, clamp(k + f.a - k * f.a, 0., 1.));
  }
  if (uOver > .5) {
    vec4 o = textureLod(tO, vUv, 0.);
    c = c * (1. - o.a) + o.rgb;
  }
  vec4 g = textureLod(tB, vUv, 0.);
  c = mix(c, g.rgb, uGlow.x);
  c += g.a * vec3(1., .30, .07) * uGlow.y;
  c += textureLod(tS, vUv, 0.).rgb * uGlow.z;
  c *= uTone.x * exp2(texelFetch(tM, ivec2(0), 0).r) * uWhite;
  float v = 1. / (1. + r2 * uGlass.w);
  c *= v * v;
  c = pow(film(c, uTone.y), vec3(uPow));
  float l = dot(c, vec3(.2126, .7152, .0722)), mx = max(c.r, max(c.g, c.b));
  // lamps, lit windows and beacons stay rich; a wall that only stands in lamplight gets half of that, or it turns to mustard
  float hue = (c.r - c.b) / max(mx, .02), warm = smoothstep(.03, .28, hue) * smoothstep(.08, .35, mx) *
                                                 mix(.5, 1., max(smoothstep(.45, .75, mx), smoothstep(.6, .8, hue)));
  c = max(l + (c - l) * mix(uTone.z, uTone.w, warm), 0.);
  c *= mix(uShade, uHigh, smoothstep(.05, .75, l));
  c = uLift + c * (1. - uLift);
  if (uGlow.w > 0.) {
    vec3 n = textureLod(tG, gl_FragCoord.xy * uRnd.zw + uRnd.xy, 0.).rgb - .5;
    c += (dot(n, vec3(.34)) + (n - dot(n, vec3(.34))) * .35) * uGlow.w * (.35 + 2.6 * l * (1. - l)) * (1. - l * .5);
  }
  c += (fract(52.9829189 * fract(dot(gl_FragCoord.xy, vec2(.06711056, .00583715)))) - .5) / 255.;
  gl_FragColor = vec4(c, 1.);
}
`;
// The same film curve and nothing else, for when no camera is fitted.
export const PLAIN_FS =
  Q +
  AGX +
  `
uniform sampler2D tC;
uniform float uEx;
void main() { gl_FragColor = vec4(pow(film(texture2D(tC, vUv).rgb * uEx, 1.), vec3(1.2)), 1.); }
`;
