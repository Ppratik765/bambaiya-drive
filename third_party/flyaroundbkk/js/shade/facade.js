// The surface of every ordinary building: shared set-up, one branch per building kind, then the glass.
import { LOW_FN, IN_TOWN, SHOPHOUSE, HOUSE, WAREHOUSE, HALL } from './low.js';
import { HIGH_FN, CONDO, OFFICE, MALL, PLANT } from './high.js';
import { ROOF_FN, ROOF } from './roof.js';
import { WIN } from './common.js';
const FULL = `
uniform sampler2D tPhoto;
uniform vec4 uPh;  // xy origin, 1/size, on
varying vec3 vP;
varying vec2 vU;
varying vec3 vN;
flat varying vec4 vS;
flat varying vec4 vI;
flat varying vec3 vC;
flat varying vec2 vT;  // towers: style 1 to 7 (see js/massing.js), and a number that differs from box to box
vec3 pal(float s) {
  s *= 9.;
  return s < 1.   ? vec3(.80, .78, .73)
         : s < 2. ? vec3(.72, .69, .63)
         : s < 3. ? vec3(.66, .66, .65)
         : s < 4. ? vec3(.78, .71, .56)
         : s < 5. ? vec3(.62, .60, .56)
         : s < 6. ? vec3(.74, .64, .55)
         : s < 7. ? vec3(.60, .66, .62)
         : s < 8. ? vec3(.84, .83, .81)
                  : vec3(.52, .49, .46);
}
vec3 lampCol(float r) {
  return r < .55   ? vec3(1., .74, .42)
         : r < .85 ? vec3(1., .88, .68)
         : r < .95 ? vec3(.78, .9, 1.)
                   : vec3(.9, .62, 1.);
}
// a lit or dark room seen through a window: the ray hits floor, ceiling or walls of a box behind the glass
vec3 room(vec2 f, vec3 d, vec3 sz, float s, out float depth) {
  vec3 p = vec3(f * sz.xy, 0.);
  d.z = max(d.z, .05);
  vec3 t = (step(0., d.xy).xyy * 0. +
            vec3((d.x > 0. ? sz.x - p.x : -p.x) / (abs(d.x) < 1e-3 ? 1e-3 * sign(d.x + 1e-6) : d.x),
                 (d.y > 0. ? sz.y - p.y : -p.y) / (abs(d.y) < 1e-3 ? 1e-3 * sign(d.y + 1e-6) : d.y), sz.z / d.z));
  float m = min(t.x, min(t.y, t.z));
  vec3 h = p + d * m;
  depth = h.z;
  vec3 w = mix(vec3(.55, .50, .44), vec3(.62, .62, .60), h11(s * 7.1));
  vec3 c = m == t.y   ? (d.y > 0. ? vec3(.78) : vec3(.30, .24, .19))
           : m == t.z ? w * (.8 + .2 * step(.5, fract(h.x * .7)))
                      : w * .8;
  float cur = step(.55, h11(s * 3.7));
  c = mix(c, vec3(.68, .64, .57) * (.75 + .25 * sin(f.x * 60.)),
          cur * step(h.z, 99.) * smoothstep(.0, .01, abs(f.x - .5) - mix(.05, .45, h11(s * 9.3))));
  return c;
}
${ROOF_FN}${LOW_FN}${HIGH_FN}
vec3 building() {
  float k = vI.x, s = vI.y, L = vS.x, W = vS.y, H = vS.z;
  vec3 N = normalize(vN), P = vP, Vd = uCam - P;
  float dist = length(Vd);
  vec3 V = Vd / dist;
  bool roof = vI.z > 3.5;
  float s2 = h11(s * 91.7 + k), s3 = h11(s * 57.3 + 3.);
  vec3 rc = pow(vC, vec3(2.2));
  vec4 nA = ns(P.xz * .013), nB = ns(P.xz * .11);
  vec3 emis = vec3(0.);
  float rough = .9, metal = 0., f0 = .04, ao = 1.;
  vec3 alb;
  if (roof) {
${ROOF}
  }
  // ---- walls ----
  float u = vU.x + L * 0. + (abs(vI.z - 1.5) > 1. ? 0. : 0.), v = vU.y, wl = (vI.z < 1.5) ? W : L;
  if (vI.z < 1.5 && vI.z >= 0.) {}
  vec2 fw = vec2(length(vec2(dFdx(u), dFdy(u))), length(vec2(dFdx(v), dFdy(v)))) + 1e-4;
  vec3 T = normalize(vec3(N.z, 0., -N.x));
  vec3 dT = vec3(dot(-V, T), -V.y, dot(-V, -N));
  float fine = 1. - smoothstep(180., 420., dist);
  vec3 wall = pal(s2);
  wall = mix(wall, wall * rc / max(dot(rc, vec3(.333)), .05), .22);
  vec4 st = ns(vec2(u * .045 + s * 9., v * .011)), sg = ns(vec2(u * .23 + s, v * .19));
  float grime = smoothstep(.48, .78, st.r * .6 + st.g * .5 + .12 * smoothstep(H - 5., H, v));
  wall *= 1. - .42 * grime * (k > 2.5 && k < 4.5 ? .45 : 1.);
  wall *= .9 + .2 * sg.r;
  float gl = 0., litw = 0., wr = .5;
  // glass: reflectance, tint of the mirror image, share hidden by blinds, look of a lit room behind it (1 = evenly bright)
  float refl = k > 3.5 && k < 4.5 ? .3 : .06, blind = 0.;
  vec3 reflTint = vec3(1.), roomE = vec3(1.);
  vec3 gc = vec3(.03, .045, .05), lc = vec3(1., .8, .55);
  alb = wall;
  float ta = smoothstep(0., 1., v / (H + .01));
  vec3 n2 = N;
  bool yao = H < 34. && onYaowarat(P.xz - T.xz * u, N.xz);
  if (yao || isShop(k, s, H, P.xz)) {  // shophouse rows and small blocks
${SHOPHOUSE}
  } else if (k < 1.5) {  // houses
${HOUSE}
  } else if (k < 3.5) {  // condominiums: recessed balconies, slabs, fins
${CONDO}
  } else if (k < 4.5) {  // glass offices
${OFFICE}
  } else if (k < 5.5) {
${WAREHOUSE}
  } else if (k < 6.5) {  // malls, podiums, big blocks
${MALL}
  } else if (k < 7.5) {
${HALL}
  } else if (k > 9.5 && k < 10.5) {
${PLANT}
  } else {
    alb = vec3(.5);
  }
  if (k < 2.5 || k > 4.5) {  // windows smaller than a pixel: their average, uneven from place to place
    float av = smoothstep(.35, 1.1, max(fw.x / 3.4, fw.y / 3.2));
    if (k < 5.5 || k > 6.5) litw = mix(litw, uLitP * .34 * smoothstep(.30, .75, ns(vec2(u, v) * .021 + s * 70.).r), av);
    lc = mix(lc, vec3(1., .78, .50), av * .6);
  } else {  // towers: far away the windows run together, yet here and there a floor or a flat still stands out
    float px = max(fw.x / 3.4, fw.y / 3.5), far = smoothstep(.45, 1.2, px);
    if (far > 0.) litw *= mix(1., glitter(vec2(u / 3.4, v / 3.5), px, s * 91. + floor(N.x * 3.)), far) * (1. + .9 * smoothstep(1200., 5000., dist));
  }
  if (gl > .002) {  // glass: sky and city reflected, a dim room behind, lamps at night
    float nv = max(dot(n2, V), .02), sn = max(dot(N, uSun), 0.), sh = sn > 0. ? shadow(P, N) * cloudSh(P.xz) : 0.;
    float F = mix(refl, 1., pow(1. - nv, 5.));
    vec3 R = reflect(-V, n2);
    vec3 rf = mirrorCity(P, R, envMap(R, .04), dist) * reflTint;
    vec3 inside = gc * (uSkyCol * .5 + .1 * uSunCol * sn);
    if (k < 3.5 || (k > 5.5 && k < 9.5)) {
      float cu = h11(wr * 173.), hb = h11(wr * 61.);  // curtains, blinds and pale rooms behind some panes
      vec3 cc = mix(vec3(.62, .58, .50), vec3(.40, .44, .48), step(.7, h11(wr * 29.))) * mix(.35, 1., hb);
      float on = smoothstep(.30, .42, cu) * mix(.35, .8, hb);
      inside = mix(inside * 1.6, cc * (uSkyCol * .42 + uSunCol * sn * .30 * sh), on * mix(1., .55, step(2.5, k)));
    }
    inside = mix(inside, vec3(.50, .49, .46) * (uSkyCol * .40 + uSunCol * sn * .28 * sh), blind);
    vec3 G = inside * (1. - F) + rf * F;
    float nh = max(dot(n2, normalize(V + uSun)), 0.);
    G += uSunCol * pow(nh, 900.) * 14. * F * sh * step(.001, sn);
    // lamps are switched on under a black sky too, where they show far less
    vec3 E = lc * litw * roomE * max(uNight, uRain * .30) * (k < 2.5 ? .38 : k < 3.5 ? .27 : k < 4.5 ? .31 : .32) * (1. + .3 * uNight);
    if (k < 2.5) E *= .5 + 1.1 * h11(floor(u / 3.4) * 3.7 + floor(v / 3.2) * 11.3 + s * 50.);
    vec3 wl2 = lit(alb, N, P, rough, metal, f0, ao);
    return mix(wl2, G, gl) + E * gl + emis;
  }
  return lit(alb, N, P, rough, metal, f0, ao) + emis;
}
`;

// The same buildings for Windows, whose compiler needs minutes for the ones above (see WIN in common.js): one grid of windows with
// measures and colours after the kind of building, no rooms behind the glass, no goods in the shops, and the light worked out once.
// Slopes and texture2D() stand at the top, outside every branch.
const SLIM = `
uniform sampler2D tPhoto;
uniform vec4 uPh;
varying vec3 vP;
varying vec2 vU;
varying vec3 vN;
flat varying vec4 vS;
flat varying vec4 vI;
flat varying vec3 vC;
flat varying vec2 vT;
vec3 pal(float s) {
  vec3 c = mix(vec3(.80, .78, .73), vec3(.66, .66, .65), step(.22, s));
  c = mix(c, vec3(.78, .70, .56), step(.36, s));
  c = mix(c, vec3(.62, .60, .56), step(.48, s));
  c = mix(c, vec3(.74, .64, .55), step(.58, s));
  c = mix(c, vec3(.60, .66, .62), step(.70, s));
  return mix(c, vec3(.84, .83, .81), step(.80, s));
}
${IN_TOWN}
vec3 building() {
  float k = vI.x, s = vI.y, L = vS.x, W = vS.y, H = vS.z;
  vec3 N = normalize(vN), P = vP, V = uCam - P;
  float dist = length(V);
  V /= dist;
  bool roof = vI.z > 3.5, box = vT.x > .5 || k > 9.5, flatR = vS.w <= 0.;
  float s2 = h11(s * 91.7 + k), s3 = h11(s * 57.3 + 3.);
  vec3 rc = pow(vC, vec3(2.2));
  float u = vU.x, v = vU.y, wl = vI.z < 1.5 ? W : L;
  vec2 fw = vec2(length(vec2(dFdx(u), dFdy(u))), length(vec2(dFdx(v), dFdy(v)))) + 1e-4;
  vec4 nB = ns(P.xz * .11), st = ns(vec2(u * .045 + s * 9., v * .011)), sg = ns(vec2(u * .23 + s, v * .19));
  vec3 photo = pow(texture2D(tPhoto, (P.xz - uPh.xy) * uPh.z).rgb, vec3(2.2)) * 1.12;
  vec3 wall = pal(s2);
  wall = box && k > 1.5 && k < 4.5 ? rc : mix(wall, wall * rc / max(dot(rc, vec3(.333)), .05), .22);
  wall *= (1. - .40 * smoothstep(.48, .78, st.r * .6 + st.g * .5 + .12 * smoothstep(H - 5., H, v)) * (k > 2.5 && k < 4.5 ? .45 : 1.)) * (.9 + .2 * sg.r);
  vec3 alb = wall, lc = vec3(1., .80, .54), gc = vec3(.03, .045, .05), tint = vec3(1.), emis = vec3(0.);
  float rough = .9, f0 = .04, ao = 1., gl = 0., on = 0., refl = .06, wr = .5, bright = .38;
  bool town = inTown(P.xz);
  bool shop = k < .5 || (k > 1.5 && k < 2.5 && (s < .5 || H < 19. || town)) || (k > .5 && k < 1.5 && town) || (k > 4.5 && k < 5.5 && H > 6. && (town || s < .5));
  if (roof) {
    float tall = step(26., P.y), seam = pulse((abs(N.x) > abs(N.z) ? v : u) / .4, 0., .18, max(fw.x, fw.y) / .4);
    vec3 con = mix(vec3(.42, .40, .37), vec3(.58, .56, .52), s2) * (.62 + .5 * nB.r + .25 * nB.g);
    vec3 tile = s3 < .30 ? vec3(.44, .15, .08) : s3 < .42 ? vec3(.10, .17, .33) : s3 < .54 ? vec3(.10, .26, .17) : s3 < .72 ? vec3(.34, .30, .27) : vec3(.52, .51, .49);
    alb = flatR ? mix(con, rc, .40) : mix(rc, tile, k < 1.5 ? .55 : .35) * (.82 + .3 * nB.r) * (1. - .22 * seam);
    float e = min(L * .5 - abs(u), W * .5 - abs(v));
    if (uPh.w > .5 && k < 8.5 && (!flatR || tall < .5)) alb = flatR ? photo : mix(photo, rc, .12);
    if (k > 6.5 && k < 7.5) {  // temple halls: orange tiles in a green border
      alb = mix(s3 < .7 ? vec3(.55, .20, .04) : vec3(.42, .10, .05), vec3(.05, .26, .10), smoothstep(1.5, 1.1, e));
      alb = mix(alb, vec3(.75, .50, .12), smoothstep(.45, .25, e));
      rough = .35;
      f0 = .08;
    }
    ao = mix(.72, 1., smoothstep(0., 16., P.y));
  } else {
    // the grid: size of a bay, and the window inside it as shares of the bay (left, bottom, right, top)
    vec2 bay = vec2(3.4, 3.2);
    vec4 hole = vec4(.22, .28, .78, .82);
    float some = .34, ground = 0.;
    if (shop) { bay = vec2(4.1, 3.3); hole = vec4(.10, .30, .90, .80); ground = 3.7; some = .40; }
    else if (k < 1.5) { some = .42; }
    else if (k < 3.5) { bay = vec2(mix(3.2, 4.3, s3), mix(3., 3.25, s2)); hole = vec4(.07, .10, .93, .94); some = .42; bright = .27; }
    else if (k < 4.5) { bay = vec2(mix(1.25, 1.75, s2), mix(3.8, 4.3, s3)); hole = s < .4 ? vec4(-.1, .36, 1.1, .97) : vec4(.04, .03, .97, .985); some = .52; refl = mix(.18, .36, s2); bright = .31; }
    else if (k < 5.5) { bay = vec2(5.2, 5.); hole = vec4(.2, .74, .8, .90); some = .10; }
    else if (k < 6.5) { bay = vec2(5.4, 5.2); hole = vec4(.04, .06, .96, .55); some = .5; refl = .14; ground = 5.; bright = .32; }
    else if (k < 7.5) { bay = vec2(4.2, max(H, 4.)); hole = vec4(.34, .18, .66, .70); some = .10; }
    else { bay = vec2(3., .4); hole = vec4(0., .2, 1., .75); some = 0.; }
    float nb = max(floor(wl / bay.x + .5), 1.);
    bay.x = wl / nb;
    float up = max(v - ground, 0.) / bay.y;
    vec2 c = vec2((u + wl * .5) / bay.x, up), i = floor(c), w = fw / bay;
    bool low = v < ground;
    float r = h21(i + vec2(floor(N.x * 3.7 + N.z * 8.3) * 13., s * 61.)), r2 = h11(r * 91.), own = h11(i.x * 3.1 + s * 47.);
    wr = r;
    float win = pulse(c.x, hole.x, hole.z, w.x) * pulse(c.y, hole.y, hole.w, w.y), top = smoothstep(H - .9, H - .7, v);
    win *= 1. - top;
    if (shop) {  // every house of a row has its own paint
      vec3 own_ = pal(own);
      alb = mix(alb, own_ * (.72 + .3 * st.r), .6);
      alb *= 1. - .30 * pulse(c.x + .03, 0., .06, w.x);
      float mull = pulse(c.x * 4., 0., .16, w.x * 4.);
      win *= 1. - mull;
      if (low) {  // the shop: open and lit, or behind a rolling shutter
        float open_ = step(.38, own), door = pulse(c.x, .06, .94, w.x) * smoothstep(3.1 + fw.y, 3.1 - fw.y, v), band = smoothstep(3.1 - fw.y, 3.1 + fw.y, v);
        vec3 sign_ = own < .3 ? vec3(.55, .06, .05) : own < .55 ? vec3(.70, .52, .10) : own < .75 ? vec3(.07, .20, .42) : vec3(.10, .34, .20);
        vec3 shut = mix(vec3(.42, .44, .45), vec3(.30, .42, .50), step(.2, own)) * (1. - .25 * pulse(v / .12, 0., .4, fw.y / .12));
        vec3 goods = mix(vec3(.16, .12, .09), vec3(.42, .30, .20), h21(floor(vec2(u / .45, v / .4)) + s * 9.));
        alb = mix(alb, mix(shut, goods, open_), door);
        alb = mix(alb, sign_, band * .85);
        emis = (goods * 1.5 * door * open_ * vec3(1., .82, .58) + sign_ * band * open_ * .9) * uLitP * uNight * smoothstep(420., 160., dist);
        emis = mix(emis, vec3(.20, .13, .07) * open_ * uLitP * uNight, smoothstep(160., 420., dist));
        win = 0.;
      }
    } else if (k > 1.5 && k < 3.5) {  // flats: a balcony with a parapet before a dark recess
      float bal = mod(i.x + floor(s3 * 2.), 2.) * step(.25, s), rail = pulse(c.y, .06, .38, w.y) * pulse(c.x, .05, .95, w.x);
      alb = mix(alb, wall * .34, win * bal);
      alb = mix(alb, wall * (s < .6 ? .92 : .55), rail * bal);
      win *= mix(pulse(c.x, .2, .8, w.x), pulse(c.x, .22, .78, w.x) * (1. - rail), bal);
      alb *= 1. - .16 * pulse(c.y, .94, 1., w.y);
    } else if (k > 3.5 && k < 4.5) {  // offices
      tint = s2 < .3 ? vec3(.86, .96, 1.) : s2 < .5 ? vec3(.86, 1., .95) : s2 < .75 ? vec3(1.) : vec3(1., .86, .66);
      gc = s2 < .3 ? vec3(.075, .125, .160) : s2 < .5 ? vec3(.055, .115, .105) : s2 < .75 ? vec3(.10, .11, .12) : vec3(.12, .085, .05);
      float ten = h11(floor(i.y / 2.) * 3.7 + 1.3 + s * 53.), zone = h21(vec2(floor(c.x / 5.), i.y) + s * 17.);
      on = step(ten, uLitP * .55) * step(.25, zone);
      alb = mix(alb, gc, step(.4, s) * .6);
    } else if (k > 4.5 && k < 5.5) {  // sheds: ribbed sheet
      alb = mix(alb, rc, .5) * (1. - .24 * pulse(u / .32, 0., .3, fw.x / .32));
      rough = .5;
      f0 = .1;
    } else if (k > 6.5 && k < 7.5) {  // halls: whitewash, windows framed in gold
      float fr = pulse(c.x, .28, .72, w.x) * pulse(c.y, .14, .76, w.y);
      alb = mix(vec3(.80, .78, .72) * (.85 + .2 * st.r), vec3(.62, .40, .10), fr);
      gc = vec3(.10, .03, .02);
    } else if (k > 9.5) {  // plant on the roofs: louvres
      alb = mix(alb, vec3(.12), win * .7);
      win = 0.;
    }
    if (!(k > 3.5 && k < 4.5)) on = step(r, uLitP * some) * (.35 + .9 * r2);
    // finer than a pixel the windows run together: their average, uneven from place to place
    float far = smoothstep(.4, 1.2, max(w.x, w.y));
    on = mix(on, uLitP * some * (.45 + 1.1 * h21(floor(c / 6.) + s * 31.)), far);
    lc = r2 < .6 ? vec3(1., .74, .42) : r2 < .88 ? vec3(1., .88, .68) : vec3(.78, .9, 1.);
    lc = mix(lc, vec3(1., .79, .52), far);
    gl = win;
    alb *= 1. - .30 * smoothstep(1.2, 0., v);
    ao = mix(.66, 1., smoothstep(0., 9., v));
  }
  vec3 col = lit(alb, N, P, rough, 0., f0, ao) + emis;
  if (gl > .002) {
    vec2 j = h22(vec2(wr * 311., s * 17.)) - .5;
    vec3 n2 = normalize(N + (vec3(N.z, 0., -N.x) * j.x + vec3(0., j.y, 0.)) * .02);
    float F = mix(refl, 1., pow(1. - max(dot(n2, V), .02), 5.)), sn = max(dot(N, uSun), 0.);
    vec3 R = reflect(-V, n2), sky = envMap(R, .04) * tint;
    sky *= mix(.62, 1., smoothstep(-.10, .02, R.y));
    vec3 inside = gc * (uSkyCol * .5 + .1 * uSunCol * sn);
    if (k < 3.5 || k > 5.5) inside = mix(inside * 1.6, vec3(.52, .51, .47) * uSkyCol * .40, step(.45, h11(wr * 173.)) * .55);  // curtains
    vec3 G = inside * (1. - F) + sky * F + uSunCol * pow(max(dot(n2, normalize(V + uSun)), 0.), 900.) * 10. * F * step(.001, sn);
    col = mix(col, G, gl) + lc * on * gl * bright * max(uNight, uRain * .30) * (1. + .3 * uNight);
  }
  return col;
}
`;
export const FACADE = WIN ? SLIM : FULL;
