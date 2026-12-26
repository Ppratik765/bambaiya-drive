// Surfaces of the bridges and halls: stone, painted steel, gilding, patina, glazed tiles, water, hedges and lamps, all worked out in the shader.
import * as THREE from 'three';
import { mat, add } from '../../engine.js';
import { COMMON } from '../../shade/common.js';
import { S } from './mason.js';
export const SITES = 16;
export const lamps = { value: 0 }; // floodlights: with the night, and earlier under a storm
export const fades = { value: new Float32Array(SITES) }; // per site: 0 the plain model, 1 the detailed one
const VS = `
attribute vec4 aC, aF;
attribute vec2 aW;
#ifdef FAR
attribute float aS;
uniform float uFades[${SITES}];
#else
uniform float uFade;
#endif
varying vec3 vP, vN, vC, vF;
varying vec3 vW;
flat varying vec2 vM;
void main() {
  vP = position;
  vN = normal;
  vC = aC.rgb * aC.rgb;
  vF = aF.rgb * aF.rgb * 4.;  // up to 4, finer where it is dark
  vW = vec3(aW, aF.a);
  vM = vec2(floor(aC.a * 255. + .5), 0.);
#ifdef FAR
  vM.y = uFades[int(aS + .5)];
#else
  vM.y = uFade;
#endif
  gl_Position = projectionMatrix * viewMatrix * vec4(vP, 1.);
#ifdef FAR
  if (vM.y >= 1.) gl_Position = vec4(2., 2., 2., 1.);
#endif
#ifdef SHADOW
#ifdef FAR
  if (vM.y > .5) gl_Position = vec4(2., 2., 2., 1.);
#endif
  if (vM.x == ${S.baluster}. || vM.x == ${S.rail}. || vM.x == ${S.lattice}. || vM.x == ${S.grass}. || vM.x == ${S.water}.) gl_Position = vec4(2., 2., 2., 1.);
#endif
}
`;
const is = (n) => `m == ${S[n]}`;
export const FS = `
varying vec3 vP, vN, vC, vF;
varying vec3 vW;
flat varying vec2 vM;
uniform float uLamps;
// curling tendrils in square cells, every second one mirrored
float scroll(vec2 p) {
  vec2 i = floor(p), f = fract(p) - .5;
  f.x *= mod(i.x + i.y, 2.) * 2. - 1.;
  float r = length(f), a = atan(f.y, f.x) / 6.2832, t = abs(fract(a - r * 2.1 + .2) - .5);
  float leaf = abs(fract(a * 7. + r * 1.4) - .5);
  return max(smoothstep(.30, .20, t) * smoothstep(.50, .45, r), smoothstep(.20, .30, leaf) * smoothstep(.40, .46, r)) + smoothstep(.10, .06, r);
}
void main() {
  int m = int(vM.x);
#ifdef FAR
  if (vM.y > 0. && ign() < vM.y) discard;
#else
  if (vM.y < 1. && ign() >= vM.y) discard;
#endif
  vec3 N = normalize(vN), E = uCam - vP;
  float d = length(E);
  vec3 V = E / d;
  if (dot(N, V) < 0.) N = -N;
  vec2 w = vW.xy, fw = vec2(length(vec2(dFdx(w.x), dFdy(w.x))), length(vec2(dFdx(w.y), dFdy(w.y)))) + 1e-4;
  vec3 X = dFdx(vP) * dFdy(w.y) - dFdy(vP) * dFdx(w.y);  // the way u runs over the surface
  X = X / (length(X) + 1e-9) * sign(dFdx(w.x) * dFdy(w.y) - dFdy(w.x) * dFdx(w.y) + 1e-12);
  vec3 Y = cross(N, X);
  vec3 a = vC, e = vec3(0.);
  float ro = .8, me = 0., f0 = .04, ao = vW.z;
  float h = dot(vP.xz, normalize(vec2(-N.z, N.x) + 1e-4)), flat_ = step(.8, abs(N.y));
  vec4 n = ns((vP.xz + vP.y * .7) * .031), g = flat_ > .5 ? ns(vP.xz * .21) : ns(vec2(h, vP.y) * .21), q = flat_ > .5 ? ns(vP.xz * 1.3) : ns(vec2(h, vP.y) * 1.3);
  float run = ns(vec2(h * .23, vP.y * .016)).g * (1. - flat_);  // where rain has run down
  float near = 1. - smoothstep(60., 260., d), fine = 1. - smoothstep(12., 60., d);
  vec3 L = vF * uLamps * .42;  // lamps and windows below take it back to its full strength
  if (${is('concrete')}) {
    a *= (.80 + .30 * n.r) * (.88 + .24 * g.g);
    a *= 1. - .16 * max(pulse(w.y / 2.4, 0., .012, fw.y / 2.4), pulse(w.x / 3.6, 0., .008, fw.x / 3.6)) * near;
    a *= 1. - .26 * smoothstep(.50, .72, run);
    a *= mix(1., .82 + .36 * q.a, fine);
    ro = .84;
  } else if (${is('gold')} || ${is('petal')}) {
    if (${is('petal')}) {
      vec2 c = w / vec2(.62, .52);
      float row = floor(c.y);
      c.x += .5 * mod(row, 2.);
      vec2 f = fract(c);
      float lod = 1. - smoothstep(.25, .7, max(fw.x / .62, fw.y / .52)), k = f.y - .55 * abs(f.x - .5) * 2.;
      a *= 1. - lod * .55 * smoothstep(.10, -.05, abs(k - .18) - .04);
      N = normalize(N + lod * ((h22(floor(c)) - .5).x * X * .22 + Y * (f.y - .5) * -.35 + X * (f.x - .5) * .5));
    }
    me = .94;
    ro = .27 + .16 * g.r;
    a *= .80 + .36 * g.g;
    N = normalize(N + (vec3(g.r, g.g, g.b) - .5) * .20 * near + (q.rgb - .5) * .14 * fine);
    L *= 1.35;
  } else if (${is('steel')}) {
    a *= .86 + .22 * n.r;
    a *= 1. - .16 * smoothstep(.52, .74, run);
    float seam = pulse(w.y / 3., 0., .008, fw.y / 3.);
    a *= 1. - .3 * seam * near;
    ro = .46;
    f0 = .05;
  } else if (${is('marble')} || ${is('chalk')}) {
    vec2 c = w / vec2(1.18, .56);
    c.x += .5 * mod(floor(c.y), 2.);
    float id = h21(floor(c));
    a *= (.92 + .13 * n.r);
    if (${is('marble')}) {
      float lod = 1. - smoothstep(.12, .5, max(fw.x / 1.18, fw.y / .56));
      a *= 1. + (id - .5) * .10 * lod;
      a *= 1. - .30 * near * max(pulse(c.x, 0., .012, fw.x / 1.18), pulse(c.y, 0., .024, fw.y / .56));
    }
    vec4 v = ns(vec2(h, vP.y + h * .4) * .37 + vP.xz * .05 * flat_);
    a = mix(a, a * vec3(.80, .82, .86), near * smoothstep(.028, .0, abs(v.r - .5 - .10 * (q.g - .5))) * .55);
    float soot = smoothstep(.52, .78, run) * (1. - flat_) + .5 * smoothstep(.55, .85, g.b);
    a *= mix(vec3(1.), vec3(.72, .71, .68), soot * .55);
    a *= mix(1., .92 + .16 * q.a, fine);
    ro = ${is('chalk')} ? .58 : .46;
    f0 = .045;
  } else if (${is('copper')}) {
    float s = w.x / .62, lod = 1. - smoothstep(.2, .7, fw.x / .62), r = fract(s);
    float dirt = ns(vec2(s * .37, w.y * .02)).r;
    a = mix(a, vec3(.115, .095, .070), smoothstep(.50, .76, dirt) * .62);  // bare brown metal where rain runs
    a = mix(a, vec3(.235, .335, .270), smoothstep(.42, .74, g.g + .25 * (n.r - .5)) * .60);  // verdigris in patches
    a *= (.80 + .36 * n.g) * (1. + .10 * (h11(floor(s)) - .5) * lod);
    a *= 1. - .34 * pulse(s, .02, .11, fw.x / .62) * near;
    a *= 1. - .16 * pulse(w.y / 1.9 + h11(floor(s)) * lod, 0., .02, fw.y / 1.9) * near;
    N = normalize(N + X * near * lod * .55 * (smoothstep(.0, .05, r) - smoothstep(.06, .12, r) - .0) * (r < .12 ? 1. : 0.));
    ro = .62;
    f0 = .06;
  } else if (${is('tile')}) {
    vec2 c = w / vec2(.32, .36);
    float lod = 1. - smoothstep(.22, .75, fw.x / .32), lv = 1. - smoothstep(.22, .75, fw.y / .36), r = fract(c.x), id = h21(floor(c));
    float cover = pulse(c.x, .0, .56, fw.x / .32), arcs = r < .56 ? cos(r / .56 * PI) : -cos((r - .56) / .44 * PI) * .7;
    a *= mix(.74, 1.08, cover);
    // no two firings alike: amber, orange and rust side by side, and broad patches where a slope was laid anew
    vec3 fired = id < .5 ? mix(vec3(.70, .52, .48), vec3(1.), id * 2.) : mix(vec3(1.), vec3(1.16, 1.42, 1.30), id * 2. - 1.);
    a *= mix(vec3(.97), fired, min(lod, lv) * .72) * mix(vec3(.86, .74, .66), vec3(1.06, 1.16, 1.12), smoothstep(.30, .70, .5 * n.r + .5 * g.r));
    a *= .86 + .26 * n.r;
    a *= 1. - .42 * pulse(c.y, 0., .11, fw.y / .36) * lv;
    a = mix(a, a * vec3(.55, .60, .50), smoothstep(.58, .84, g.g) * .5);  // algae where water stays
    N = normalize(N - X * arcs * .75 * lod + Y * (fract(c.y) - .5) * .12 * lv);
    ro = .24 + .10 * g.r;
    f0 = .06;
  } else if (${is('paving')} || ${is('granite')}) {
    float sz = ${is('paving')} ? .6 : .9;
    vec2 c = w / sz;
    float lod = 1. - smoothstep(.15, .6, max(fw.x, fw.y) / sz);
    a *= (.80 + .30 * n.g) * (1. + (h21(floor(c)) - .5) * .22 * lod) * (.84 + .3 * g.r);
    a *= 1. - .30 * near * max(pulse(c.x, 0., .025, fw.x / sz), pulse(c.y, 0., .025, fw.y / sz));
    a *= mix(1., .82 + .36 * q.a, fine);
    ro = ${is('granite')} ? .40 : .78;
  } else if (${is('glass')}) {
    vec2 c = floor(w / vec2(2.4, 3.6));
    float F = .05 + .95 * pow(1. - max(dot(N, V), 0.), 5.);
    vec3 j = N + (vec3(h22(c), h11(c.x + c.y * 7.)) - .5) * .03;
    e = envMap(reflect(-V, normalize(j)), .06) * F + L * 2.4 * (.55 + .7 * h21(c + 3.));
    L = vec3(0.);
    a *= .5;
    ro = .3;
  } else if (${is('lamp')} || ${is('led')}) {
    e = L * (${is('led')} ? 1.9 : 2.4);
    L = vec3(0.);
    ro = .35;
  } else if (${is('beacon')}) {
    e = vec3(9., .35, .12) * (.12 + smoothstep(.35, .75, sin(uTime * 2.1))) * mix(.25, 1., uNight);
    L = vec3(0.);
  } else if (${is('hedge')} || ${is('grass')}) {
    if (${is('hedge')}) {
      N = normalize(N + (q.rgb - .5) * 2.2 * (.35 + .65 * near) + (g.rgb - .5) * .8);
      a = mix(vec3(dot(a, vec3(.35, .55, .1))), a, .74);
      a *= .36 + .95 * q.g * (.7 + .6 * n.r);
      ao *= mix(1., .55 + .8 * q.r, near);
    } else {
      a = mix(vec3(dot(a, vec3(.35, .55, .1))), a, .72);
      a *= (.62 + .70 * n.g) * (.80 + .40 * g.r) * mix(1., .70 + .60 * q.a, near);
      a *= 1. + .10 * (pulse(w.x / 3.2, 0., .5, fw.x / 3.2) - .5) * near;  // mown in bands
      vec4 z = ns(vP.xz * .0105 + 3.7);
      a = mix(a, a * vec3(1.55, 1.22, .72), clamp(smoothstep(.50, .80, g.b) * .4 + smoothstep(.46, .72, z.r) * .5, 0., .75));  // dry patches
      a *= .80 + .36 * z.g;
    }
    ro = .92;
  } else if (${is('bronze')}) {
    // weathered and dull: a mirror would run the horizon over the figures in stripes
    me = .08;
    f0 = .03;
    ro = .80;
    a *= 1.5;
    a = mix(a, vec3(.13, .20, .16), smoothstep(.40, .95, g.g + .35 * max(N.y, 0.)) * .45) * (.78 + .4 * n.r);
    N = normalize(N + (q.rgb - .5) * .16 * near);
  } else if (${is('rail')}) {
    float c = max(pulse(w.x / .16, 0., .17, fw.x / .16), pulse(w.y / 1., .0, .07, fw.y / 1.));
    if (c < fract(ign() * 1.618 + .3)) discard;
    ro = .45;
    f0 = .08;
  } else if (${is('lattice')}) {
    vec2 c = vec2(w.x + w.y, w.x - w.y) / .9;
    vec2 cw = vec2(fw.x + fw.y) / .9;
    float k = max(pulse(c.x, 0., .15, cw.x), pulse(c.y, 0., .15, cw.y));
    if (k < fract(ign() * 1.618 + .3)) discard;
    ro = .5;
  } else if (${is('baluster')}) {
    float p = .44, x = fract(w.x / p) - .5, v = w.y, k = fw.x / p;
    float r = .20 + .15 * exp(-pow((v - .34) / .16, 2.)) - .09 * smoothstep(.45, .72, v) + .16 * smoothstep(.12, .04, v) + .16 * smoothstep(.88, .96, v);
    float c = mix(clamp((r - abs(x)) / k + .5, 0., 1.), 2. * r, smoothstep(.3, .9, k));
    if (c < fract(ign() * 1.618 + .3)) discard;
    float s = clamp(x / r, -1., 1.) * (1. - smoothstep(.2, .6, k));
    N = normalize(N * sqrt(1.02 - s * s) + X * s);
    a *= .86;
    ro = .45;
  } else if (${is('carve')}) {
    vec2 c = w / .62;
    float lod = 1. - smoothstep(.12, .45, max(fw.x, fw.y) / .62), s = mix(.52, clamp(scroll(c), 0., 1.), lod);
    vec2 o = vec2(.03, 0.);
    if (lod > .01) N = normalize(N + lod * 1.1 * (X * (scroll(c - o) - scroll(c + o)) + Y * (scroll(c - o.yx) - scroll(c + o.yx))));
    a = mix(a * .8, vec3(1., .62, .17) * (.75 + .4 * g.g), s);
    me = .9 * s;
    ro = mix(.6, .34, s);
    ao *= mix(.62, 1., s);
    L *= 1. + .3 * s;
  } else if (${is('water')}) {
    vec2 s = (ns(vP.xz * .11 + uTime * .012).rg + ns(vP.xz * .31 - uTime * .017).gb - 1.) * .10;
    N = normalize(vec3(s.x, 1., s.y));
    ro = .06;
    f0 = .03;
  } else if (${is('lead')}) {
    float s = w.x / .75;
    a *= (.80 + .34 * n.r) * (1. - .30 * pulse(s, 0., .07, fw.x / .75) * near) * (1. - .24 * smoothstep(.52, .76, g.g));
    ro = .55;
    f0 = .07;
  } else {
    a *= (.88 + .20 * n.r) * (1. - .16 * smoothstep(.52, .76, run));
    ro = .7;
  }
  vec3 c = lit(a, N, vP, ro, me, f0, ao) + e;
  // floodlights: worked out for each corner when the model was made; on metal they glint towards the eye
  c += L * (a * (1. - me) + a * me * (.30 + .9 * pow(max(dot(N, V), 0.), 2.)));
  gl_FragColor = vec4(c, 1.);
}
`;
const DEPTH = 'void main() { gl_FragColor = vec4(1.); }';
export function geometry(o) {
  const g = new THREE.BufferGeometry(),
    A = (k, a, n, norm) => g.setAttribute(k, new THREE.BufferAttribute(a, n, norm));
  A('position', o.p, 3);
  A('normal', o.n, 4, true);
  A('aC', o.c, 4, true);
  A('aF', o.f, 4, true);
  A('aW', o.w, 2);
  if (o.s) A('aS', o.s, 1);
  g.setIndex(new THREE.BufferAttribute(o.p.length / 3 > 65535 ? o.i : Uint16Array.from(o.i), 1));
  g.computeBoundingSphere();
  return g;
}
// the detailed model of one site: { a: mesh, b: its shadow caster, u: fade }
export function near(o, caster = true) {
  const u = { uFade: { value: 0 }, uLamps: lamps },
    r = add(
      geometry(o),
      mat(VS, COMMON + FS, u, { side: 2 }),
      caster ? mat(VS, DEPTH, u, { side: 2, defines: { SHADOW: 1 } }) : null,
    );
  return { ...r, fade: u.uFade };
}
// the plain models of all sites in one draw
export const far = (o) =>
  add(
    geometry(o),
    mat(VS, COMMON + FS, { uFades: fades, uLamps: lamps }, { side: 2, defines: { FAR: 1 } }),
    mat(VS, DEPTH, { uFades: fades }, { side: 2, defines: { FAR: 1, SHADOW: 1 } }),
  );
