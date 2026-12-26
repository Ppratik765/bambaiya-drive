// What can be seen through a pane: a box of a room traced by the eye's ray, with furniture and people as flat cards standing in it.
export const ROOMS = `
#define R_NONE 0
#define R_OFFICE 1
#define R_HOTEL 2
#define R_FLAT 3
#define R_SHOP 4
#define R_PARK 5
#define R_LOBBY 6
float rect(vec2 p, vec2 a, vec2 b, float w) {
  vec2 e = min(p - a, b - p);
  return cov(min(e.x, e.y), w);
}
vec3 tone(float r) {  // colours of goods and clothes: mostly cream, sand, red, navy, a little of everything else
  float k = fract(r * 7.31), v = .35 + .65 * fract(r * 91.7);
  return mix(vec3(v), .5 + .5 * cos(6.2831 * (k * .55 + vec3(0., .09, .20) * (1. + step(.7, k) * 1.6))), .62 * step(.32, fract(r * 23.9)));
}
// a potted palm: pointed fronds of unequal length, the outer ones hang lower
float fronds(vec2 q, float r, float w) {
  float a = atan(q.x, q.y + 1e-4) * 2.1 + r * 40., n = floor(a), f = 1. - abs(fract(a) - .5) * 2.;
  return cov((.18 + (.75 + .5 * h11(n + r * 17.)) * f * sqrt(f)) * (1. - .2 * abs(atan(q.x, q.y + 1e-4))) - length(q), w);
}
float person(vec2 p, float h, float w) {  // p from the feet
  float head = length((p - vec2(0., h * .925)) * vec2(1.15, 1.)) - h * .068;
  vec2 q = abs(p - vec2(0., h * .64)) - vec2(h * .105 + .03 * (p.y / h - .64), h * .19);
  float torso = length(max(q, 0.)) + min(max(q.x, q.y), 0.) - h * .025;
  vec2 r = abs(vec2(abs(p.x) - h * .055, p.y - h * .235)) - vec2(h * .042, h * .235);
  float legs = max(r.x, r.y);
  return cov(-min(head, min(torso, legs)), w);
}
// q: metres in the room (from its left wall, from its floor); d: the ray, z going in; R: room width, height, depth; s: seed
// day: daylight at the window; lamp: colour and strength of the electric light; w: one pixel in metres
vec3 roomSeen(vec2 q, vec3 d, vec3 R, int kind, float s, vec3 day, vec3 lamp, float w) {
  float fine = 1. - smoothstep(.12, .7, w);
  vec3 mean = (kind == R_PARK ? .18 : .34) * day * .55 + lamp * (kind == R_SHOP || kind == R_LOBBY ? .85 : kind == R_PARK ? .20 : .58);
  if (fine < .01) return mean;
  float s1 = h11(s * 17.3 + 1.), s2 = h11(s * 41.9 + 2.), s3 = h11(s * 73.1 + 3.);
  vec3 iv = 1. / max(abs(d), vec3(1e-3));
  float tx = max(d.x > 0. ? R.x - q.x : q.x, 0.) * iv.x, ty = max(d.y > 0. ? R.y - q.y : q.y, 0.) * iv.y, tz = R.z * iv.z;
  float t = min(tx, min(ty, tz));
  vec3 h = vec3(q, 0.) + d * t;
  w *= 1. + h.z * .25;
  vec3 wall = kind == R_OFFICE ? vec3(.62, .62, .60)
              : kind == R_HOTEL ? mix(vec3(.56, .46, .34), vec3(.50, .47, .42), s1)
              : kind == R_PARK  ? vec3(.40, .40, .38)
              : kind == R_LOBBY ? mix(vec3(.62, .54, .42), vec3(.42, .27, .16), s1)
              : kind == R_SHOP  ? mix(vec3(.80, .78, .74), vec3(.24, .24, .27), step(.68, s1))
              : s1 < .4 ? vec3(.68, .63, .52) : s1 < .6 ? vec3(.50, .60, .58) : s1 < .75 ? vec3(.66, .50, .42) : vec3(.70, .70, .68);
  vec3 a = wall, e = vec3(0.);
  if (t == ty && d.y > 0.) {  // ceiling
    a = vec3(.72);
    if (kind == R_OFFICE) {
      vec2 g = vec2(h.x / 2.4 + s1, h.z / 1.8 + .2), f = fract(g);
      float p = s2 < .6 ? rect(f, vec2(.24, .32), vec2(.76, .66), w * .5) : rect(f, vec2(.0, .42), vec2(1., .58), w * .5);
      e = lamp * p * (s2 < .6 ? 3.6 : 4.2) * step(.04, h21(floor(g) + s));
      a *= 1. - .25 * pulse(h.x / .6, 0., .05, w / .6) - .25 * pulse(h.z / .6, 0., .05, w / .6);
    } else if (kind == R_SHOP) {
      vec2 f = fract(vec2(h.x / 1.1, h.z / 1.25)) - .5;
      e = lamp * smoothstep(.17, .05, length(f)) * 7.;
      a = mix(vec3(.75), vec3(.08), step(.55, s3));
    } else if (kind == R_PARK) {
      e = lamp * rect(vec2(fract(h.x / 4.2), fract(h.z / 5.)), vec2(.46, .2), vec2(.54, .8), w * .3) * 7.;
      a = vec3(.36) * (1. - .3 * pulse(h.z / 4., 0., .12, w / 4.));
    } else if (kind == R_LOBBY) {
      float r = length(vec2(fract(h.x / 3.6) - .5, (h.z - R.z * .4) / 3.6));
      e = lamp * (smoothstep(.05, .0, abs(r - .36) - .03) * 4.5 + smoothstep(.9, 0., R.z - h.z) * 1.5);
    } else {
      float r = length(h.xz - R.xz * vec2(.5, .42));
      e = lamp * (kind == R_HOTEL ? smoothstep(.7, 0., min(min(h.x, R.x - h.x), R.z - h.z)) * 1.1 + smoothstep(.16, .1, r) * 4.
                                  : smoothstep(.30, .22, s2 < .5 ? r : max(abs(h.x - R.x * .5) - .5, abs(h.z - R.z * .42)) + .18) * 6.);
    }
  } else if (t == ty) {  // floor
    a = kind == R_OFFICE ? mix(vec3(.16, .18, .21), vec3(.30, .27, .24), step(.5, s3)) * (.85 + .3 * h21(floor(h.xz / .6) + s))
        : kind == R_LOBBY || (kind == R_SHOP && s3 < .6) ? vec3(.58, .55, .50)
        : kind == R_PARK ? vec3(.24) + .5 * rect(vec2(fract(h.x / 2.5), h.z), vec2(0., .4), vec2(.04, 5.), w)
                         : vec3(.33, .21, .12) * (.8 + .4 * h11(floor(h.x / .14) + s));
  } else if (t == tz) {  // back wall
    vec2 p = h.xy;
    if (kind == R_OFFICE) {
      float c = floor(p.x / 1.2 + s1), r = h11(c * 3.1 + s * 9.);
      if (r < .22) a = mix(a, vec3(.20, .13, .08), rect(vec2(fract(p.x / 1.2 + s1) * 1.2, p.y), vec2(.12, 0.), vec2(1.06, 2.1), w));
      else if (r < .5) a = mix(a, .15 + .6 * vec3(h21(vec2(floor(p.x / .09), floor(p.y / .36))), h21(vec2(floor(p.x / .09), 3.)), .4), rect(vec2(.5, p.y), vec2(0., .1), vec2(1., 1.9), w) * .8);
      if (s2 > .72) a *= s3 < .5 ? vec3(.25, .5, .75) : vec3(.9, .45, .2);
    } else if (kind == R_HOTEL || kind == R_FLAT) {
      float x = p.x / R.x;
      if (kind == R_HOTEL) a = mix(a, vec3(.26, .15, .09), rect(vec2(x, p.y), vec2(.16, .2), vec2(.84, 1.35), w));
      a = mix(a, .25 + .5 * h22(vec2(s * 91., floor(x * 5.))).xyx, rect(vec2(x, p.y), vec2(.38, 1.5), vec2(.62, 2.05), w) * .9);
      for (float k = -1.; k < 2.; k += 2.) {
        vec2 l = p - vec2(R.x * (.5 + .38 * k), 1.05);
        e += lamp * (exp(-dot(l, l) * 5.) * .9 + smoothstep(.13, .09, length(l)) * 4.);
      }
    } else if (kind == R_SHOP) {
      vec2 g = vec2(p.x / .34, p.y / .42), i = floor(g);
      float r = h21(i + s * 31.), r2 = h21(vec2(i.y, floor(i.x / 5.)) + s * 7.);
      vec3 goods = .08 + .74 * tone(r2) * (.5 + .6 * r);
      a = mix(a, goods, rect(fract(g), vec2(.08, .1), vec2(.92, .72 + .2 * r), w * 2.5) * step(p.y, 2.2) * .92);
      e += lamp * .9 * rect(vec2(.5, p.y), vec2(0., 2.25), vec2(1., 2.75), w) * (.4 + a);
      e += lamp * .35 * pulse(g.y, .74, .84, w / .42) * step(p.y, 2.2);
    } else if (kind == R_LOBBY) {
      a *= .75 + .25 * pulse(p.x / .45, 0., .9, w / .45);
      e += lamp * exp(-pow(p.y - 2.6, 2.) * 2.5) * .9 * a;
      e += lamp * rect(p, vec2(R.x * .3, 1.5), vec2(R.x * .7, 2.3), w) * vec3(.9, .8, .65) * .8;
    }
    a *= .82;
  } else {  // side walls
    a *= .9;
    if (kind == R_FLAT || kind == R_HOTEL) {
      float tv = rect(h.zy, vec2(R.z * .35, .95), vec2(R.z * .35 + 1.2, 1.65), w);
      a = mix(a, vec3(.02), tv);
      float on = step(.62, s3);
      e += tv * on * (.4 + .6 * h11(floor(uTime * 1.7 + s * 90.))) * mix(vec3(.35, .55, 1.), vec3(.8, .7, .9), h11(floor(uTime * .6 + s * 50.))) * uNight * 1.5;
    } else if (kind == R_SHOP) {
      vec2 g = vec2(h.z / .5, h.y / .42);
      a = mix(a, .08 + .74 * tone(h21(floor(g * vec2(.25, 1.)) + s)) * (.6 + .5 * h21(floor(g) + s)), rect(fract(g), vec2(.06, .1), vec2(.94, .8), w * 2.) * step(h.y, 2.2) * .85);
      e += lamp * .8 * rect(vec2(.5, h.y), vec2(0., 2.25), vec2(1., 2.7), w) * a;
    }
  }
  float fall = exp(-h.z * (kind == R_PARK ? .25 : .42)), cor = .72 + .28 * smoothstep(0., .7, min(min(h.x, R.x - h.x) + step(t, tx - .001) * 0. + .25, R.z - h.z + .25));
  float pool_ = 1.;
  if (kind == R_PARK) {  // bare concrete: a painted band, soot, and light that lies in pools under the tubes
    float u = t == tz ? h.x : h.z;
    if (t != ty) {
      a = mix(a, s1 < .5 ? vec3(.42, .30, .05) : vec3(.07, .16, .22), rect(vec2(.5, h.y), vec2(0., .12), vec2(1., .95), w) * .85);
      a *= .55 + .6 * ns(vec2(u * .11 + s, h.y * .05)).x;
      a *= .55 + .45 * smoothstep(0., 1.4, R.y - h.y);
    }
    vec2 l = vec2(abs(fract(h.x / 4.2) - .5) * 4.2, max(abs(fract(h.z / 5.) - .5) * 5. - 1.2, 0.));
    pool_ = (.25 + .95 * exp(-dot(l, l) * .55)) * (.45 + .55 * step(.25, h21(floor(vec2(h.x / 4.2, h.z / 5.)) + s))) * mix(1., .55, smoothstep(4., 14., h.z));
  }
  vec3 c = a * (day * fall * .8 + lamp * .78 * cor * pool_) + e;
  if (kind == R_NONE) return mix(mean, c, fine);
  // cards, far one first
  for (int k = 1; k >= 0; k--) {
    float z = kind == R_OFFICE ? (k == 0 ? 1.1 + s1 * .5 : 3.7) : kind == R_SHOP ? (k == 0 ? .55 : 2.3) : kind == R_PARK ? (k == 0 ? 1.0 : 7.5)
              : kind == R_LOBBY ? (k == 0 ? 1.8 : 5.) : (k == 0 ? .9 : R.z * .56);
    if (z > h.z) continue;
    vec2 p = q + d.xy * (z / d.z);
    float m = 0.;
    vec3 ca = vec3(.2), ce = vec3(0.);
    float r;
    if (kind == R_OFFICE) {
      float n = floor(p.x / 1.6 + s2);
      vec2 g = vec2((fract(p.x / 1.6 + s2) - .5) * 1.6, p.y);
      r = h11(n * 7.7 + float(k) * 31. + s * 60.);
      m = rect(g, vec2(-.8, 0.), vec2(.8, .74 + .36 * step(.5, s3)), w);
      ca = mix(vec3(.55, .53, .50), vec3(.30, .34, .40), step(.5, s3)) * (.9 + .1 * step(.72, g.y));
      float mo = rect(g, vec2(-.28 + r * .2, .86), vec2(.26 + r * .2, 1.2), w) * step(.2, r);
      ca = mix(ca, vec3(.03), mo);
      m = max(m, mo);
      ce = mo * step(.55, h11(r * 77.)) * mix(vec3(.45, .65, 1.), vec3(.9, .95, 1.), h11(r * 13.)) * (.35 + .65 * step(.35, fract(g.y * 11. + r))) * dot(lamp, vec3(.4)) * 1.6;
      if (h11(r * 53.) < .20) {
        float pe = person(g - vec2(.35 - r * .5, h11(r * 9.) < .6 ? -.42 : 0.), 1.68, w);
        ca = mix(ca, h11(r * 31.) < .5 ? vec3(.62, .64, .68) : vec3(.12, .13, .18), pe);
        ce *= 1. - pe;
        m = max(m, pe);
      }
    } else if (kind == R_SHOP) {
      float n = floor(p.x / 1.15 + s2);
      vec2 g = vec2((fract(p.x / 1.15 + s2) - .5) * 1.15, p.y);
      r = h11(n * 5.3 + float(k) * 17. + s * 33.);
      if (k == 0 && r < .55) {
        m = person(g - vec2(0., .32), 1.7, w);
        ca = (.05 + .75 * tone(h11(r * 71.)) * (.4 + .6 * h11(r * 37.))) * step(g.y, 1.75) + vec3(.5, .42, .36) * step(1.75, g.y);
        float pl = rect(g, vec2(-.42, 0.), vec2(.42, .32), w);
        ca = mix(ca, vec3(.75), pl);
        m = max(m, pl);
      } else if (k == 1) {
        m = rect(g, vec2(-.5, 0.), vec2(.5, .55 + r * .85), w);
        ca = .10 + .7 * tone(h21(floor(g * vec2(9., 5.)) + r));
        float pe = person(g - vec2(r - .5, 0.), 1.66, w) * step(.62, r);
        ca = mix(ca, vec3(.18, .16, .20), pe);
        m = max(m, pe);
      }
    } else if (kind == R_PARK) {
      float n = floor(p.x / 2.5);
      vec2 g = vec2((fract(p.x / 2.5) - .5) * 2.5, p.y);
      r = h11(n * 3.3 + float(k) * 11. + s * 21.);
      if (r < .78) {
        float body = rect(g, vec2(-.88, .22), vec2(.88, .92), w), cab = rect(g + vec2(0., 0.), vec2(-.66 + (g.y - .9) * .35, .9), vec2(.66 - (g.y - .9) * .35, 1.42), w);
        m = max(body, cab);
        float cr = h11(r * 91.);
        ca = cr < .4 ? vec3(.62) : cr < .7 ? vec3(.05) : cr < .85 ? vec3(.28, .30, .33) : vec3(.35, .05, .04);
        ca = mix(ca, vec3(.03, .04, .05), rect(g, vec2(-.55, .95), vec2(.55, 1.34), w));
        ca = mix(ca, vec3(.45, .02, .01), rect(vec2(abs(g.x), g.y), vec2(.55, .62), vec2(.84, .78), w));
        ca = mix(ca, vec3(.6), rect(g, vec2(-.24, .45), vec2(.24, .57), w));
      }
      float col = rect(vec2(fract(p.x / 7.5) * 7.5, p.y), vec2(0., 0.), vec2(.6, 9.), w) * float(k);
      ca = mix(ca, vec3(.42), col);
      m = max(m, col);
    } else if (kind == R_LOBBY) {
      float n = floor(p.x / 2.1 + s2);
      vec2 g = vec2((fract(p.x / 2.1 + s2) - .5) * 2.1, p.y);
      r = h11(n * 9.1 + float(k) * 13. + s * 47.);
      if (r < .34) {
        m = person(g - vec2(r - .1, 0.), 1.6 + r * .4, w);
        ca = mix(vec3(.55, .56, .6), vec3(.09, .09, .12), step(.17, r));
      } else if (r < .52) {
        m = max(rect(g, vec2(-.22, 0.), vec2(.22, .5), w), fronds(g - vec2(0., .45), r, w));
        ca = g.y < .5 ? vec3(.5, .48, .44) : vec3(.05, .13, .04);
      } else if (k == 1 && r > .8) {
        m = rect(g, vec2(-1.05, 0.), vec2(1.05, 1.08), w);
        ca = vec3(.40, .26, .16);
        ce = lamp * .7 * rect(g, vec2(-1.05, .96), vec2(1.05, 1.04), w);
      }
    } else {
      r = h11(s * 131. + float(k) * 5.);
      if (k == 1 && kind == R_HOTEL) {
        m = rect(p, vec2(R.x * .5 - 1., 0.), vec2(R.x * .5 + 1., .62), w);
        ca = mix(vec3(.28, .20, .15), vec3(.80, .78, .74), step(.34, p.y));
      } else if (k == 1) {
        m = rect(p, vec2(R.x * .15, 0.), vec2(R.x * .15 + 1.7, .8), w);
        ca = .15 + .45 * h22(vec2(s * 77., 2.)).xyy;
      }
      if (r < (k == 0 ? .09 : .16)) {
        float pe = person(p - vec2(R.x * (.25 + r * 4.), 0.), 1.66, w);
        ca = mix(ca, vec3(.35, .30, .32), pe);
        m = max(m, pe);
      }
    }
    vec3 cc = ca * (day * exp(-z * .42) * .8 + lamp * .72) + ce;
    c = mix(c, cc, m);
  }
  return mix(mean, c, fine);
}
`;
