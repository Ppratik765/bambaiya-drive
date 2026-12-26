// Shading for landmarks and instanced temples
import { ROOM_FN } from './shade/high.js';
import { WIN } from './shade/common.js';
export const LM_VS = `
attribute vec3 aC;
attribute float aM;
attribute vec2 aW;
varying vec3 vP, vN, vC;
varying vec2 vW;
flat varying float vM;
#ifdef INST
attribute vec4 iA, iB;
uniform vec4 uRef;
#endif
void main() {
  vec3 p = position, n = normal, c = aC;
  float k = 1.;
#ifdef INST
  vec3 s = vec3(iA.z / uRef.x, iB.y / uRef.y, iA.w / uRef.z);
  p *= s;
  n = normalize(n / s);
  float a = iB.x, q = cos(a), r = sin(a);
  p = vec3(p.x * q + p.z * r, p.y, -p.x * r + p.z * q) + vec3(iA.x, 0., -iA.y);
  n = vec3(n.x * q + n.z * r, n.y, -n.x * r + n.z * q);
  if (aM > 3.5 && aM < 4.5) {
    float t = iB.z;
    bool rim = c.g > c.r;
    vec3 f = t < .55   ? vec3(.50, .13, .03)
             : t < .72 ? vec3(.42, .20, .03)
             : t < .84 ? vec3(.05, .16, .09)
                       : vec3(.09, .12, .26),
         g = t < .40   ? vec3(.02, .16, .07)
             : t < .72 ? vec3(.04, .10, .05)
                       : vec3(.50, .16, .03);
    c = rim ? g : f;
  }
#endif
  vP = p;
  vN = n;
  vC = c;
  vM = aM;
  vW = aW;
  gl_Position = projectionMatrix * viewMatrix * vec4(p, 1.);
}
`;
const FULL = `
varying vec3 vP, vN, vC;
varying vec2 vW;
flat varying float vM;
${ROOM_FN}
void main() {
  vec3 N = normalize(vN);
  float d = length(uCam - vP);
  if (dot(N, uCam - vP) < 0.) N = -N;
  int m = int(vM + .5);
  vec3 a = vC, e = vec3(0.);
  float ro = .8, me = 0., f0 = .04, ao = mix(.62, 1., smoothstep(0., 10., vP.y));
  vec4 n = ns(vec2(vP.x + vP.z, vP.y) * .05), g = ns(vec2(vP.x - vP.z, vP.y) * .45);
  vec2 fw = vec2(length(vec2(dFdx(vW.x), dFdy(vW.x))), length(vec2(dFdx(vW.y), dFdy(vW.y)))) + 1e-4;
  float nr = 1. - smoothstep(90., 320., d);
  float warm = uNight * .55;
  vec3 wc = vec3(1., .70, .34);
  if (m == 1) {
    me = .92;
    ro = .30;
    a = vec3(1., .60, .16) * (.72 + .35 * g.r);
    N = normalize(N + (vec3(g.r, g.g, g.b) - .5) * .35 * nr);
    warm = uNight * .9;
  } else if (m == 3) {
    a *= (.84 + .22 * n.r) * (1. - .22 * smoothstep(.55, .75, g.g));
  } else if (m == 4) {
    float rib = pulse(vW.x / .42, 0., .35, fw.x / .42), row = pulse(vW.y / .55, 0., .14, fw.y / .55);
    a *= (.78 + .4 * n.r) * (1. - .30 * rib) * (1. - .22 * row);
    ro = .32;
    f0 = .07;
    warm = uNight * .42;
  } else if (m == 5) {
    float c = h21(floor(vW * vec2(2.2, 1.7)));
    vec3 t = c < .22   ? vec3(.24, .42, .33)
             : c < .40 ? vec3(.50, .22, .16)
             : c < .52 ? vec3(.56, .42, .16)
                       : vec3(.62, .60, .54);
    a = mix(a, t, .38 * nr + .10);
    float b = pulse(vW.y / 1.7, 0., .16, fw.y / 1.7) + pulse(vW.x / 1.1, 0., .12, fw.x / 1.1);
    a *= 1. - .28 * min(b, 1.);
    a *= .82 + .32 * n.r;
    ro = .45;
    f0 = .06;
  } else if (m == 6) {
    a *= .45 + 1.1 * g.r * n.g * 2.;
    N = normalize(N + (vec3(g.r, g.g, g.b) - .5) * 1.7);
    ro = .9;
    warm = uNight * .12;
  } else if (m == 7) {
    ro = .42;
    f0 = .18;
    a *= .8 + .3 * n.r;
  } else if (m == 9) {
    a *= (.76 + .36 * n.r) * (1. - .2 * smoothstep(.55, .8, g.r));
  } else if (m == 10) {
    ro = .4;
    warm = uNight * 2.2;
  } else if (m == 2 || m == 8) {
    bool gl = m == 2;
    if (vW.x > -8e3) {
      float bw = gl ? 1.45 : 3.5, fh = gl ? 4.02 : 3.4;
      vec2 c = vW / vec2(bw, fh) + vec2(.5, 0.), i = floor(c), w = fw / vec2(bw, fh);
      float win = gl ? (1. - pulse(c.x, 0., .06, w.x)) * (1. - pulse(c.y, 0., .13, w.y))
                     : pulse(c.x, .22, .78, w.x) * pulse(c.y, .24, .84, w.y);
      if (!gl) {
        a *= (.82 + .26 * n.r);
        a *= 1. - .35 * pulse(c.y, 0., .07, w.y);
        ao *= 1. - .25 * win;
      }
      vec3 V = normalize(uCam - vP);
      vec2 j = h22(i + floor(vP.xz * .02)) - .5;
      vec3 T = normalize(vec3(N.z, 0., -N.x)), n2 = normalize(N + (T * j.x + vec3(0., j.y, 0.)) * .02);
      float F = mix(gl ? .24 : .06, 1., pow(1. - max(dot(n2, V), .02), 4.));
      vec3 R = reflect(-V, n2);
      vec3 G = (gl ? a * .28 : vec3(.03, .04, .05)) * uSkyCol * (1. - F) + (gl ? mirrorCity(vP, R, envMap(R, .05), d) : envMap(R, .05)) * F +
               uSunCol * pow(max(dot(n2, normalize(V + uSun)), 0.), 900.) * 14. * F * shadow(vP, N);
      float r = h21(i + floor(N.xz * 3.) * 7.);
      float on = mix(step(r, uLitP * .4) * (.12 + .8 * pow(h11(r * 91.), 2.)) * .6, uLitP * .09, smoothstep(.6, 1.6, w.y));  // the mean of the windows once they are finer than a pixel
      vec3 lamp = vec3(1., .74, .42);
      if (gl) {
        // offices: a tenant holds two floors, a floor is lit zone by zone, a stray lamp burns here and there
        float own = dot(vC, vec3(37., 91., 53.)), ten = h11(floor(i.y / 2.) * 3.7 + 1.3 + own), fl = h11(i.y * 9.1);
        on = step(ten, uLitP * .52) * step(fl, .88) * zones(c.x / 6. + fl * 5., i.y + own, w.x / 6.) * (.62 + .4 * h11(r * 43.));
        on = max(on, .55 * step(h21(vec2(floor(c.x / 3.), i.y) + 7.), uLitP * .04));
        float along = sign(dot(dFdx(vP), T) * dFdx(vW.x) + dot(dFdy(vP), T) * dFdy(vW.x));  // which way vW.x runs
        float up = fract(c.y), b2 = h11(r * 71.);
        vec3 look = vec3(mix(.45, 1.5, smoothstep(.25, .95, up)));
        if (d < 420. && on > 0.)
          look = mix(officeRoom(vec2(vW.x, (up - .13) * fh), vec3(dot(-V, T) * along, -V.y, dot(V, N)), fh * .84, ten * 7. + fl) * 1.15, look, smoothstep(180., 420., d));
        look = mix(look, vec3(.85), smoothstep(.35, 1., w.y));
        look *= 1. - .55 * step(b2, .22) * smoothstep(1. - b2 * 3.2 - .02, 1. - b2 * 3.2 + .02, up);  // a blind half down
        on = mix(on, uLitP * .30, smoothstep(.5, 1.6, w.y)) * .34;
        lamp = mix(officeLamp(h11(ten * 113.)), vec3(1., .86, .68), smoothstep(.5, 1.6, w.y)) * look;
      }
      G += lamp * on * uNight;
      vec3 q = lit(a, N, vP, .8, 0., .04, ao) + a * wc * uNight * mix(.10, .025, smoothstep(25., 60., vP.y));  // floodlights reach the lower floors only
      gl_FragColor = vec4(mix(q, G, win), 1.);
      return;
    } else
      a = mix(vec3(.42), a, .4);
  }
  vec3 c = lit(a, N, vP, ro, me, f0, ao);
  c += a * wc * warm * (.35 + .65 * smoothstep(-.6, .6, -N.y + .5)) * (.55 + .6 * n.g);
  gl_FragColor = vec4(c + e, 1.);
}
`;
// The same surfaces for Windows (see WIN in shade/common.js): every material only chooses its numbers, one grid and one call of lit() serve them all.
// A window is a flat colour; what stands across the street is not mirrored in it.
const SLIM = `
varying vec3 vP, vN, vC;
varying vec2 vW;
flat varying float vM;
void main() {
  vec3 N = normalize(vN), V = uCam - vP;
  float d = length(V);
  V /= d;
  if (dot(N, V) < 0.) N = -N;
  int m = int(vM + .5);
  vec4 n = ns(vec2(vP.x + vP.z, vP.y) * .05), g = ns(vec2(vP.x - vP.z, vP.y) * .45);
  vec2 fw = vec2(length(vec2(dFdx(vW.x), dFdy(vW.x))), length(vec2(dFdx(vW.y), dFdy(vW.y)))) + 1e-4;
  float nr = 1. - smoothstep(90., 320., d), ro = .8, me = 0., f0 = .04, bump = 0., warm = uNight * .55;
  vec2 tone = vec2(.84, .22), cell = vec2(1.), shift = vec2(0.), lo = vec2(0.), hi = vec2(.1);  // brightness and its share of noise ; the grid
  vec3 a = vC, dark = vec3(0.);  // dark: how much the bars across, along and the stains take away
  bool win = (m == 2 || m == 8) && vW.x > -8e3;
  if (m == 1) {
    me = .92; ro = .30; bump = .35 * nr; warm = uNight * .9;
    a = vec3(1., .60, .16); tone = vec2(.72, 0.);
  } else if (m == 3) dark.z = .22;
  else if (m == 4) {
    cell = vec2(.42, .55); hi = vec2(.35, .14); dark = vec3(.30, .22, 0.);
    tone = vec2(.78, .4); ro = .32; f0 = .07; warm = uNight * .42;
  } else if (m == 5) {
    cell = vec2(1.1, 1.7); hi = vec2(.12, .16); dark = vec3(.28, .28, 0.);
    tone = vec2(.82, .32); ro = .45; f0 = .06;
  } else if (m == 6) {
    tone = vec2(.72, .5); ro = .9; bump = 1.7; warm = uNight * .12;
  } else if (m == 7) {
    tone = vec2(.8, .3); ro = .42; f0 = .18;
  } else if (m == 9) {
    tone = vec2(.76, .36); dark.z = .2;
  } else if (m == 10) {
    tone = vec2(1., 0.); ro = .4; warm = uNight * 2.2;
  } else if (m == 2) {
    cell = vec2(1.45, 4.02); shift.x = .5; hi = vec2(.06, .13); tone = vec2(1., 0.);
    if (!win) a = mix(vec3(.42), a, .4);
  } else if (m == 8) {
    cell = vec2(3.5, 3.4); shift.x = .5; lo = vec2(.22, .24); hi = vec2(.78, .84); tone = vec2(.80, .26);
    if (!win) a = mix(vec3(.42), a, .4);
  }
  vec2 c = vW / cell + shift, i = floor(c), w = fw / cell;
  float bx = pulse(c.x, lo.x, hi.x, w.x), by = pulse(c.y, lo.y, hi.y, w.y);
  a *= (tone.x + tone.y * n.r) * (1. - dark.x * bx) * (1. - dark.y * by) * (1. - dark.z * smoothstep(.55, .78, g.g));
  if (m == 1) a *= 1. + .45 * g.r;
  if (m == 6) a *= .25 + 1.5 * g.r;
  float r = h21(i + floor(N.xz * 3.) * 7.);
  if (m == 5) a = mix(a, r < .22 ? vec3(.24, .42, .33) : r < .40 ? vec3(.50, .22, .16) : r < .52 ? vec3(.56, .42, .16) : vec3(.62, .60, .54), .32 * nr + .10);
  N = normalize(N + (g.rgb - .5) * bump);
  float ao = mix(.62, 1., smoothstep(0., 10., vP.y)), pane = 0.;
  vec3 e = vec3(0.);
  if (win) {
    vec2 j = h22(i + floor(vP.xz * .02)) - .5;
    float far = smoothstep(.6, 1.6, w.y);
    if (m == 2) {
      // offices: a tenant holds two floors, some rooms of a floor are dark
      pane = (1. - bx) * (1. - by);
      float own = dot(vC, vec3(37., 91., 53.)), ten = h11(floor(i.y * .5) * 3.7 + 1.3 + own), room = h21(vec2(floor(c.x / 6. + ten * 5.), i.y + own));
      float on = step(ten, uLitP * .52) * step(.3, room) * (.55 + .4 * r) * mix(.45, 1.5, smoothstep(.25, .95, c.y - i.y));
      e = mix(vec3(1., .80, .54), vec3(.92, .95, .88), step(.68, h11(ten * 113.))) * mix(on, uLitP * .27, far) * .34;
    } else {
      pane = bx * by;
      e = vec3(1., .74, .42) * mix(step(r, uLitP * .4) * (.12 + .8 * r * r / max(uLitP * uLitP * .16, .01)) * .6, uLitP * .09, far);
    }
    e *= uNight * pane;
    a = mix(a, m == 2 ? a * .28 : vec3(.03, .04, .05), pane);
    N = normalize(N + vec3(N.z * j.x, j.y, -N.x * j.x) * .02 * pane);
    ro = mix(ro, .07, pane);
    f0 = mix(f0, m == 2 ? .24 : .06, pane);
    ao = mix(ao, 1., pane);
    warm = uNight * mix(.10, .025, smoothstep(25., 60., vP.y)) * (1. - pane);
  }
  vec3 o = lit(a, N, vP, ro, me, f0, ao) + e;
  o += a * vec3(1., .70, .34) * warm * (win ? 1. : (.35 + .65 * smoothstep(-.6, .6, .5 - N.y)) * (.55 + .6 * n.g));
  gl_FragColor = vec4(o, 1.);
}
`;
export const LM_FS = WIN ? SLIM : FULL;
