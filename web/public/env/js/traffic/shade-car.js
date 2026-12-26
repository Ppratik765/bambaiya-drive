// The body shell of a car: paint, shut lines, grille, lamps; and its cabin, seen through the glass by following the line of sight
// to seats, people, dashboard and out of the windows on the other side.
// shared with buses and lorries: rays against people and boxes, head and tail lamps
export const INSIDE = `
// signed distance to an outline of six corners, given two to a vec4
float six(vec2 p, vec4 a, vec4 b, vec4 c) {
  vec2 v[6] = vec2[6](a.xy, a.zw, b.xy, b.zw, c.xy, c.zw);
  float d = dot(p - v[0], p - v[0]), s = 1.;
  for (int i = 0, j = 5; i < 6; j = i, i++) {
    vec2 e = v[j] - v[i], w = p - v[i], q = w - e * clamp(dot(w, e) / max(dot(e, e), 1e-6), 0., 1.);
    d = min(d, dot(q, q));
    bvec3 k = bvec3(p.y >= v[i].y, p.y < v[j].y, e.x * w.y > e.y * w.x);
    if (all(k) || !any(k)) s = -s;
  }
  return s * sqrt(d);
}
float egg(vec3 o, vec3 d, vec3 c, vec3 r) {  // where a ray meets an ellipsoid, or far off
  vec3 p = (o - c) / r, q = d / r;
  float a = dot(q, q), b = dot(p, q), k = b * b - a * (dot(p, p) - 1.);
  return k < 0. ? 1e3 : (-b - sqrt(k)) / a;
}
float crate(vec3 o, vec3 d, vec3 c, vec3 h, out vec3 n) {
  vec3 i = 1. / (d + sign(d) * 1e-5 + 1e-9), a = i * (c - o), k = abs(i) * h, t0 = a - k, t1 = a + k;
  float tn = max(max(t0.x, t0.y), t0.z), tf = min(min(t1.x, t1.y), t1.z);
  n = -sign(d) * step(t0.yzx, t0.xyz) * step(t0.zxy, t0.xyz);
  return tn > tf || tn < 0. ? 1e3 : tn;
}
struct Eye { float t; vec3 a, n; };
void near_(inout Eye e, float t, vec3 a, vec3 n) { if (t < e.t && t > .0) { e.t = t; e.a = a; e.n = n; } }
void body_(inout Eye e, vec3 o, vec3 d, vec3 p, float sd, bool wheel) {   // somebody seated: hips at p
  vec3 skin = mix(vec3(.36, .20, .115), vec3(.55, .35, .22), h11(sd * 57.)), hair = vec3(.012, .010, .009);
  float r = fract(sd * 7.31);
  vec3 shirt = r < .3 ? vec3(.55, .56, .55) : r < .45 ? vec3(.30, .42, .62) : r < .6 ? vec3(.05, .06, .09) : r < .75 ? vec3(.50, .10, .09) : r < .9 ? vec3(.62, .52, .30) : vec3(.15, .30, .22);
  vec3 c = p + vec3(.06, .66, 0.);
  float t = egg(o, d, c, vec3(.098, .125, .08));
  if (t < 90.) {
    vec3 n = normalize((o + d * t - c) / vec3(.098, .125, .08));
    near_(e, t, n.y > .28 + n.x * .50 - .55 * step(.55, fract(sd * 91.)) * step(n.x, .15) ? hair : skin, n);
  }
  // chest, shoulders, neck: rounded as one, so that no seam shows between them
  float t2 = egg(o, d, p + vec3(.01, .16, 0.), vec3(.125, .36, .175)), t3 = egg(o, d, p + vec3(.01, .385, 0.), vec3(.095, .10, .225));
  t = min(t2, t3);
  if (t < 90. && o.y + d.y * t > p.y - .04) {
    c = o + d * t - p;
    near_(e, t, shirt * (1. - .10 * smoothstep(.014, .004, abs(c.z)) * step(0., c.x)) * (.82 + .18 * smoothstep(-.05, .3, c.y)), normalize(vec3((c.x - .01) * 9., (c.y - .22) * 1.1 + smoothstep(.36, .47, c.y) * 1.2, c.z * 5.)));
  }
  if (uLod > 1.5) {
    c = p + vec3(.035, .51, 0.);
    t = egg(o, d, c, vec3(.052, .11, .05));
    if (t < 90.) near_(e, t, skin * .8, normalize((o + d * t - c) / vec3(.052, .11, .05)));
    if (!wheel)
      for (float k = -1.; k < 2.; k += 2.) {   // arms hanging, bare below the sleeve
        c = p + vec3(.035, .235, k * .205);
        t = egg(o, d, c, vec3(.058, .185, .050));
        if (t < 90.) near_(e, t, mix(skin, shirt * .93, smoothstep(-.035, -.025, (o + d * t - c).y)), normalize((o + d * t - c) / vec3(.058, .37, .050)));
      }
  }
#ifdef CARS
  if (wheel && uLod > 1.5)
    for (int k = 0; k < 2; k++) {   // arms to the wheel
      vec3 a = p + vec3(.06, .44, k == 0 ? .2 : -.2), b = vec3(uT[12].w - .12, uT[14].z + .02, p.z + (k == 0 ? .15 : -.15)), m_ = (a + b) * .5 - vec3(0., .05, 0.), ax = normalize(b - a);
      // a stretched ball, turned along the arm by shearing height and depth
      vec3 q = o - m_, u = d;
      float l = length(b - a) * .56, sy = ax.y / max(ax.x, .1), sz = ax.z / max(ax.x, .1);
      q -= vec3(0., q.x * sy, q.x * sz);
      u -= vec3(0., u.x * sy, u.x * sz);
      t = egg(q, u, vec3(0.), vec3(l, .045, .042));
      if (t < 90.) near_(e, t, (q + u * t).x > -.05 ? skin : shirt, vec3(0., .8, .3));
    }
#endif
}
`;
export const LAMPS = `// bright bowls, a projector and a strip of light behind a clear lens. p metres from the middle of the lamp, H half size, st pattern
void headlamp(inout Skin s, inout vec3 N, vec2 p, vec2 H, vec3 vt, float fw, float side, vec3 T) {
  vec2 q = p - vt.xy / max(vt.z, .35) * .055;   // the inside lies five centimetres behind the lens
  float sd = vS.w, st = LAMP_STYLE, w = fw;
  bool lit_ = on(8.), old = st < 1.5;
  vec3 base = old ? vec3(.50, .51, .52) : vec3(.045);
  base *= .55 + .45 * smoothstep(.3, .7, fract(q.y * 70.));
  s.a = base;
  s.me = .85;
  s.ro = .22;
  s.coat = 1.;
  // main bowl or lens, second bowl, indicator
  vec2 c0 = vec2(old ? -H.x * .18 : -H.x * .12, -.004), c1 = vec2(-H.x * .62, -.008), c2 = vec2(H.x * .52, .012);
  float R = min(H.y * .82, LAMP_R), r0 = length(q - c0), r1 = length(q - c1), r2 = length(q - c2);
  vec2 bulb = vec2(0.);
  float in0 = cov(r0 - R, w), in1 = cov(r1 - R * .8, w), in2 = cov(r2 - R * .75, w);
  vec2 tip = in0 * (q - c0) / R + in1 * (q - c1) / R + in2 * (q - c2) / R;
  if (old) {
    s.a = mix(s.a, vec3(.80), max(in0, in1));
    s.a = mix(s.a, vec3(.62, .22, .02), in2 * .8);
    s.a *= 1. - .55 * max(in0 * cov(r0 - .016, w), in1 * cov(r1 - .012, w));
    s.a *= 1. - .5 * (line(r0 - R, .003, w) + line(r1 - R * .8, .003, w));
  } else {
    float lens = cov(r0 - R * .72, w);
    s.a = mix(s.a, vec3(.35), line(r0 - R * .80, .006, w));
    s.a = mix(s.a, vec3(.02, .022, .03), lens);
    s.me = mix(s.me, 0., lens);
    tip = in0 * (q - c0) / R * -.9 + in1 * (q - c1) / R;
    s.a = mix(s.a, vec3(.7), in1 * .8);
    s.a = mix(s.a, vec3(.55, .20, .02), in2 * .5);
  }
  float strip = old ? 0. : line(q.y + H.y * .72 - (q.x + H.x) * .10, .0075, w) * step(-H.x * .9, q.x);
  s.a = mix(s.a, vec3(.7), strip);
  vec3 out_ = normalize(vec3(vO.x, 0., vO.z));
  N = normalize(N - world(T * tip.x + vec3(0., 1., 0.) * tip.y) * .75);
  float g0 = exp(-dot(q - c0, q - c0) / (R * R * .30)), g1 = exp(-dot(q - c1, q - c1) / (R * R * .25));
  vec3 col = beamCol();
  if (lit_) s.e = col * (g0 * 14. + in0 * .7 + (sd > .5 ? g1 * 6. : in1 * .4) + .06) * mix(.35, 1., uNight);
  s.e += strip * col * (lit_ || !on(16.) && !old ? 3.2 : 0.);
  if (winks()) s.e += vec3(1., .40, .02) * (in2 * 4.5 + .25);
}
void taillamp(inout Skin s, inout vec3 N, vec2 p, vec2 H, vec3 vt, float fw, float dist_) {
  vec2 q = p - vt.xy / max(vt.z, .35) * .035, c = q / H;
  float st = LAMP_STYLE, sd = vS.w;
  // red lens; a clear band for reversing, amber beside it; ribs moulded inside
  float clear_ = st < 1.5 ? cov(abs(c.y + .18) - .16, fwidth(c.y)) * step(c.x, .15) : cov(abs(c.y + .45) - .14, fwidth(c.y)) * step(-.5, c.x);
  float rib = .5 + .5 * sin(q.x * 420.), fade = smoothstep(9., 3., length(vE - vL));
  s.a = mix(vec3(.26, .006, .005) * (1. - .25 * rib * fade), vec3(.50, .48, .47), clear_);
  s.me = 0.;
  s.ro = .25;
  s.f0 = .08;
  s.coat = 1.;
  float edge_ = smoothstep(-.012, -.022, dist_) * smoothstep(-.050, -.036, dist_), core = exp(-dot(c, c) * 1.6);
  bool run = on(8.);
  vec3 red = vec3(1., .028, .012);
  s.e = red * (1. - clear_) * ((run ? .28 + 2.1 * edge_ : 0.) + (on(1.) ? 1.2 + 5. * (st < 2.5 ? core : smoothstep(.5, .2, abs(c.y - .25))) : 0.));
  if (winks()) s.e = mix(s.e, vec3(1., .38, .02) * 4.2, clear_ * .9 + .1 * step(c.x, .0));
  s.a *= 1. - .6 * smoothstep(-.010, -.002, dist_);
}
`;
export const CAR = `
// Looks into the cabin from the point o along d. Gives what the eye meets there; film = share of light the panes let through on the way out
vec3 cabin(vec3 o, vec3 d, float film) {
  vec4 S = uT[12], X = uT[13], Y = uT[14];
  float sd = vS.w, rise = Y.w - Y.z, belt = Y.z;
  bool taxi = vS.x > .5 && vS.x < 1.5 && uT[1].x > 2.29 && uT[1].x < 2.32 && uT[15].y < .5, empty = on(16.);
  // where the line of sight leaves again: sides leaning in, sloping screens, roof, floor
  float ks = (Y.x - Y.y) / rise, sg = d.z > 0. ? 1. : -1.;
  float ts = (Y.x - ks * max(o.y - belt, 0.) - sg * o.z) / max(sg * d.z + (o.y + d.y > belt ? ks * d.y : 0.), 1e-3);
  float kx = d.x > 0. ? (X.x - X.y) / rise : (X.z - X.w) / rise;
  float tx = d.x > 0. ? (X.x - kx * (o.y - belt) - o.x) / max(d.x + kx * d.y, 1e-3) : (o.x - X.w - kx * (o.y - belt)) / max(-d.x + kx * d.y, 1e-3);
  if (ts < .02) ts = 1e3;
  if (tx < .02) tx = 1e3;
  float ty = d.y > 0. ? (Y.w - o.y) / d.y : (.35 - o.y) / min(d.y, -1e-3), t = min(ts, min(tx, ty));
  vec3 q = o + d * t, amb = (uSkyCol * .30 + uGndCol * .10 + uSunCol * max(uSun.y, 0.) * .028) * (.35 + .65 * film) + uNight * vec3(.020, .017, .014);
  if (uNight > .02) amb += localLight(vP, vec3(0., 1., 0.)) * .16;
  vec3 trim_ = fract(sd * 17.) < .55 ? vec3(.05, .05, .053) : fract(sd * 17.) < .8 ? vec3(.24, .20, .155) : vec3(.12, .12, .125);
  if (taxi) trim_ = fract(sd * 17.) < .5 ? vec3(.17, .165, .16) : vec3(.20, .035, .04);
  vec3 out_ = vec3(0.);
  Eye e = Eye(t, vec3(.02), vec3(0., 1., 0.));
  bool through = false;
  if (t == ts || t == tx) {
    float v = (q.y - belt) / rise;
    bool post = t == ts && (abs(q.x - uT[11].y + .02) < .05 || q.x < uT[11].z - .04 && uT[15].w < 1.7 && uT[15].w > 1.45 && uT[1].x > 2.2) ;
    through = v > .02 && v < .93 && !post;
    e.a = trim_ * (v < .02 ? .8 : 1.3);
    e.n = t == ts ? vec3(0., .2, -sg) : vec3(-sign(d.x), .3, 0.);
  } else if (t == ty) {
    e.a = d.y > 0. ? vec3(.34, .33, .31) : vec3(.02);
    e.n = vec3(0., -sign(d.y), 0.);
  }
  // seats, leaning back
  float lean = .24;
  vec3 n, os = o, ds = d;
  os.x += (os.y - S.z) * lean;
  ds.x += ds.y * lean;
  float w0 = Y.x - .08, k;
  for (int i = 0; i < 2; i++) {
    float s = i == 0 ? 1. : -1.;
    k = crate(os, ds, vec3(S.x - .03, S.z + .30, s * .37), vec3(.055, .33, .235), n);
    near_(e, k, trim_, n);
    k = crate(os, ds, vec3(S.x - .02, S.z + .735, s * .37), vec3(.045, .085, .125), n);
    near_(e, k, trim_ * .9, n);
  }
  k = crate(os, ds, vec3(S.y - .05, S.z + .28, 0.), vec3(.06, .33, w0), n);
  near_(e, k, trim_, n);
  for (int i = 0; i < 2; i++) {
    k = crate(os, ds, vec3(S.y - .03, S.z + .69, i == 0 ? .34 : -.34), vec3(.04, .075, .115), n);
    near_(e, k, trim_ * .9, n);
  }
  if (uT[15].w > 1.9 && uLod > .5) {   // more rows in a van
    k = crate(os, ds, vec3(S.y - .95, S.z + .28, 0.), vec3(.06, .40, w0), n);
    near_(e, k, trim_, n);
    k = crate(os, ds, vec3(S.y - 1.85, S.z + .28, 0.), vec3(.06, .40, w0), n);
    near_(e, k, trim_, n);
  }
  // dashboard and wheel
  k = crate(o, d, vec3(S.w + .4, belt - .26, 0.), vec3(.40, .27, w0 + .05), n);
  near_(e, k, vec3(.028), n);
  k = crate(o, d, vec3(S.w + .08, belt + .035, .37), vec3(.11, .045, .2), n);
  near_(e, k, vec3(.02), n);
  {
    float xw = S.w - .13, tilt = .38;   // plane x + tilt * (y - y0) = xw
    float y0 = belt - .01, tw = (xw - o.x - tilt * (o.y - y0)) / (d.x + tilt * d.y + 1e-5);
    vec3 p = o + d * tw;
    float r = length(vec2(p.z - .37, (p.y - y0) * 1.07));
    if (tw > 0. && (abs(r - .182) < .016 || r < .06 || r < .18 && abs(p.y - y0 + .02) < .014)) near_(e, tw, vec3(.022), vec3(-.9, .4, 0.));
  }
  if (!empty) body_(e, o, d, vec3(S.x + .13, S.z, .37), sd, true);
  if (!empty && fract(sd * 3.7) < .38) body_(e, o, d, vec3(S.x + .13, S.z, -.37), sd * .7 + .1, false);
  if (!empty && fract(sd * 5.9) < (taxi ? .55 : uT[15].w > 1.9 ? .8 : .22)) body_(e, o, d, vec3(S.y + .11, S.z, -.33), sd * .5 + .3, false);
  if (!empty && uT[15].w > 1.9 && uLod > .5) {
    if (fract(sd * 9.1) < .7) body_(e, o, d, vec3(S.y + .11, S.z, .34), sd * .3 + .2, false);
    if (fract(sd * 11.3) < .7) body_(e, o, d, vec3(S.y - .80, S.z, -.4), sd * .4 + .1, false);
    if (fract(sd * 15.7) < .6) body_(e, o, d, vec3(S.y - .80, S.z, .3), sd * .6 + .1, false);
  }
  vec3 col;
  if (through && e.t >= t) {
    vec3 R = world(d);
    // out on the far side: the street again, through a second pane
    col = street(R, vP + world(d * t), max(q.y, .1), .12) * film;
  } else {
    float up_ = .45 + .55 * e.n.y, side = abs(e.n.z) * .35 + abs(e.n.x) * .25;
    float deep = smoothstep(S.z - .25, belt + .25, o.y + d.y * e.t);
    col = e.a * amb * (up_ + side) * (.25 + .9 * deep);
    // sun through the glass on whatever faces it
    float nl = dot(world(e.n), uSun);
    if (nl > 0. && uLod > .5 && uSunCol.r > 1e-3) col += e.a * uSunCol * nl * film * .16 * deep * shadow(vP, vec3(0., 1., 0.)) * cloudSh(vP.xz);
    // dials after dark
    if (e.t < 90. && uNight > .02 && on(8.)) {
      vec3 p = o + d * e.t;
      col += vec3(.30, .55, 1.) * .22 * uNight * exp(-40. * dot(p - vec3(S.w, belt + .04, .37), p - vec3(S.w, belt + .04, .37)));
    }
  }
  if (taxi && uLod > .5) {
    // a garland under the mirror
    vec3 c = vec3(X.y + .06, Y.w - .22, .02);
    k = egg(o, d, c, vec3(.017, .05, .017));
    if (k < e.t) col = mix(vec3(.75, .42, .03), vec3(.62, .07, .10), step(c.y - .022, o.y + d.y * k)) * amb * 1.4;
    k = crate(o, d, vec3(X.y + .05, Y.w - .09, .0), vec3(.012, .03, .11), n);
    if (k < e.t) col = vec3(.03) * amb;
  }
  return col;
}
void pane(inout Skin s, inout vec3 N, vec3 vl, float d, float fw, out vec3 glass, out float shine) {
  float w = vC.x, hh = vC.y, sd = vS.w;
  int id = int(vC.z + .5);
  bool screen = id == 0 || id == 3;
  float u = screen ? (1. - abs(vW.x)) * w * .5 : min(vW.x, 1. - vW.x) * w, v = vW.y * hh;
  // black band round the glass, a bright strip at its foot, painted metal over it
  float rub = screen ? .035 : .014, headr = screen ? .97 : .935;
  float fu = fwidth(u) + 1e-4, fv = fwidth(v) + 1e-4;
  float g = min(min(u, v - .012) - rub, headr * hh - v - rub);
  float k = cov(-g, max(fu, fv) * .7 + fwidth(g) * .3);
  shine = 1.;
  bool trim_ = !screen && v < .024 && fract(sd * 23.) < .5;
  if (k < .995) {
    s.a = vW.y > headr ? vK.rgb : trim_ ? vec3(.5) : vec3(.011);
    s.me = trim_ ? 1. : 0.;
    s.ro = trim_ ? .18 : .5;
    s.coat = vW.y > headr ? 1. : .35;
    if (vW.y > headr) s.a *= 1. - .85 * line(v - headr * hh, .004, fv);
  }
  if (k < .005) return;
  // film: hardly any on the windscreen, dark on the sides of private cars, darkest behind
  float dark_ = fract(sd * 41.), film = id == 0 ? mix(.62, .40, dark_) : mix(.50, .13, dark_);
  bool taxi = vS.x > .5 && vS.x < 1.5 && uT[1].x > 2.29 && uT[1].x < 2.32 && uT[15].y < .5;
  if (taxi) film = id == 0 ? .66 : mix(.52, .34, dark_);
  if (id == 4 || id == 3) film *= .8;
  vec3 tint = mix(vec3(.90, 1., .97), vec3(.92, .96, 1.), step(.5, fract(sd * 19.)));
  vec3 c;
  if (uLod > .5) c = cabin(vL, -vl, film) * film * tint;
  else {
    // far away: seats dark against the light of the other side
    vec3 R = world(-vl);
    c = (uSkyCol * .010 + uSunCol * max(uSun.y, 0.) * .002) * film + envMap(vec3(R.x, .08, R.z), .5) * film * film * .22 * smoothstep(.35, .6, vW.y);
  }
  if (id == 0) c *= 1. - .75 * smoothstep(.86, .93, vW.y);  // sun strip
  // dust in the corners the wipers leave, stickers of the yearly tax
  if (id == 0) {
    vec2 q = vec2(vW.x, vW.y);
    float swept = min(length((q - vec2(-.72, -.12)) * vec2(.95, 1.)) , length((q - vec2(.02, -.12)) * vec2(.95, 1.)));
    c = mix(c, vec3(.10, .095, .085) * (uSkyCol * .5 + uSunCol * max(uSun.y, 0.) * .2), .07 * smoothstep(.72, .86, swept) + .02);
    float st = cov(bx(vec2((vW.x + .84) * w * .5, v - .09), vec2(0.), vec2(.033, .036), .006), fw);
    c = mix(c, vec3(.35, .40, .42) * (uSkyCol * .4 + .06 * uNight), st * .55);
    if (taxi) {
      // the red lamp that says the cab is free
      vec2 p = vec2((vL.z + .30) / .26 + vl.z / max(vl.x, .3) * .12, (vL.y - uT[14].z - .115) / .085);
      vec4 dd = vec4(dFdx(p), dFdy(p));
      float on_ = step(.42, sd) * (on(16.) ? 0. : 1.), t = ink(vec4(0., 3., 3., 1.), p, dd.xy, dd.zw);
      float box_ = cov(bx(p, vec2(.5), vec2(.56, .56), .1), fwidth(p.y));
      c = mix(c, vec3(.012), box_ * .85);
      c += on_ * vec3(1., .035, .018) * (t * 3.4 + box_ * .10) * (1. + 1.2 * uNight);
    }
  }
  if (id == 3 && fract(sd * 31.) < .8) c = mix(c, c * .6, smoothstep(.45, .55, fract(vW.y * hh / .028)) * smoothstep(9., 4., d));  // heating wires
  glass = mix(vec3(-1.), c, 1.);
  if (k < .995) { glass = mix(s.a * (uSkyCol * .5 + uSunCol * max(uSun.y, 0.) * .1), c, k); }
  // slight waves in the pane
  N = normalize(N + (ns(vL.xy * .8 + vL.z).rgb - .5) * .012);
}
void grille(inout Skin s, inout vec3 N, vec2 p, vec2 H, vec3 vt, float fw, float e, vec3 T) {
  float st = uT[15].x;
  s.a = vec3(.011);
  s.ro = .5;
  s.coat = 0.;
  s.f0 = .02;
  vec2 q = p - vt.xy / max(vt.z, .35) * .05;
  float near_ = smoothstep(30., 9., length(vE - vL)), bar = 0., up_ = 0.;
  if (st < 1.5) { float f = fract(p.y / .029) - .5; bar = cov(abs(f) - .26, fw / .029); up_ = f * 2.; }
  else if (st < 2.5) {   // honeycomb behind one broad bar
    vec2 g = p / vec2(.030, .024);
    g.x += .5 * mod(floor(g.y), 2.);
    vec2 f = abs(fract(g) - .5);
    bar = cov(.40 - max(f.x, f.y), fw / .026) * .35;
    float top = cov(abs(p.y - H.y * .55) - .014, fw);
    bar = max(bar, top);
    up_ = (p.y - H.y * .55) / .014 * top;
  } else if (st < 3.5) { float f = fract(p.y / .058) - .5; bar = cov(abs(f) - .30, fw / .058); up_ = f * 2.; }
  else {
    float f = fract(p.y / .075) - .5, g = fract(p.x / .11) - .5;
    bar = max(cov(abs(f) - .20, fw / .075), cov(abs(g) - .08, fw / .11));
    up_ = f * 1.5;
  }
  bool black = fract(vS.w * 37.) < (st > 1.5 ? .5 : .15);
  float rimm = cov(abs(e + .007) - .007, fw);   // surround
  float metal = max(bar, rimm);
  s.a = mix(s.a, black ? vec3(.03) : vec3(.62, .625, .63), metal * mix(.55, 1., near_));
  s.me = black ? 0. : metal;
  s.ro = mix(.6, .2, metal);
  s.coat = black ? metal : 0.;
  s.ao *= mix(.25, 1., metal);
  N = normalize(N + vec3(0., up_ * .8 * bar, 0.));
}
void shell(inout Skin s, inout vec3 N, inout vec3 G, vec3 vl, float d, float fw, vec3 fd) {
  vec3 L = vL;
  float w = vW.x, az = abs(L.z), sd = vS.w, side = L.z > 0. ? 1. : -1.;
  bool top = vC.z < .75, two = vS.y > .5;
  float y = L.y, sill = uT[1].z, dw = min(length(L.xy - vec2(uT[0].x, uT[0].z)), length(L.xy - vec2(uT[0].y, uT[0].z)));
  float fx = fd.x, fy = fd.y, neark = smoothstep(60., 22., d);
  if (!top && az > uT[14].x * .62 && y < uT[0].w * 2.) {
    if (uLod > .5 && dw < uT[0].w) discard;
    s.ao *= mix(1., .30, (1. - step(.5, uLod)) * cov(dw - uT[0].w, fw));
  }
  // ---- paint ----
  s.a = two ? mix(vB.rgb, vK.rgb, top ? 1. : cov(uT[1].w + .02 - y + (w < 1.6 || w > 2.4 ? 9. : 0.), fy)) : vB.rgb;
  float lum = dot(s.a, vec3(.3, .55, .15)), old = smoothstep(.72, .98, fract(sd * 61.));  // a few have seen better days
  bool solid_ = vS.x > .5 && uT[1].x > 2.29 && uT[1].x < 2.32 || lum > .60 || max(s.a.r, max(s.a.g, s.a.b)) - min(s.a.r, min(s.a.g, s.a.b)) > .22;
  s.coat = 1. - .55 * old;
  s.me = solid_ ? 0. : .45;   // white and the taxi colours are plain, the rest holds flakes
  s.ro = .42;
  if (!solid_ && d < 9.) s.a *= 1. + (ns(L.xy * 2.3 + L.z * 1.7).a - .5) * .35 * smoothstep(7., 3., d) * step(.02, lum);
  s.a = mix(s.a, vec3(lum) * 1.05 + .02, old * .35 * (top ? 1. : .4));
  // orange peel and the odd dent
  vec4 n1 = ns(L.xy * vec2(1., 1.4) * 1.9 + L.z), n2 = ns(L.zy * .23 + L.x * .19 + sd * 3.);
  N = normalize(N + (n1.rgb - .5) * .006 * smoothstep(14., 4., d) + (n2.gbr - .5) * (.018 + .10 * old * (top ? .3 : 1.)));
  // ---- dirt: road film over the sill, spray behind the wheels ----
  float worn = .25 + .75 * fract(sd * 43.), film = smoothstep(.62, .18, y) * .55 + exp(-dw * dw * 9.) * .5 * smoothstep(.8, .3, y);
  film = clamp(film * worn * (.55 + .9 * ns(vec2(L.x * .5 + sd * 9., y * 1.3)).g), 0., .75);
  s.a = mix(s.a, vec3(.13, .115, .095), film * .62);
  s.coat *= 1. - film * .8;
  // ---- unpainted sill ----
  float low = cov(y - sill - (uT[15].z > .5 ? .16 : .055), fy);
  if (uT[15].z > .5) low = max(low, cov(dw - uT[0].w - .055, fw) * step(uT[14].x * .62, az));   // cladding round the arches as well
  if (top) low = 0.;
  s.a = mix(s.a, vec3(.022, .022, .023) + film * .03, low * .92);
  s.coat *= 1. - .85 * low;
  s.me *= 1. - low;
  float gap = 0., lit_ = 0.;   // shut lines: dark in the joint, a glint on the turned edge
  if (!top && w > 1.2 && w < 2.8) {
    // doors: front edge a little bowed, the rear one follows the wheel
    vec4 D = uT[11];
    float yb = sill + .085, bow = .045 * (y - D.w) * (y - D.w) / .2;
    float in_ = max(L.x - D.x + bow, max(D.z - L.x, uT[0].w + .045 - length(L.xy - vec2(uT[0].y, uT[0].z))));
    in_ = max(in_, yb - y);
    gap = line(in_, .0042, fw) + line(L.x - D.y, .0042, fx) * step(in_, 0.);
    lit_ = line(in_ + .007, .003, fw) + line(L.x - D.y + .007, .003, fx) * step(in_, 0.);
    s.ao *= 1. - .22 * smoothstep(.022, .0, abs(in_)) - .22 * smoothstep(.022, 0., abs(L.x - D.y)) * step(in_, 0.);
    if (uT[15].y > .5) gap += line(L.x - uT[1].y - 1.71, .006, fx);   // the bed is a body of its own
    // hollows behind the handles
    for (int i = 0; i < 2; i++) {
      vec2 hp = vec2((i == 0 ? D.y + .16 : D.z + .20), D.w);
      float h = length((L.xy - hp) / vec2(1., .62));
      s.ao *= 1. - .45 * smoothstep(.062, .03, h) * neark;
      if (uLod < 1.5) s.a = mix(s.a, s.a * .45, cov(bx(L.xy, hp - vec2(0., .02), vec2(.09, .010), .008), fw) * neark);
      gap += .6 * line(length(L.xy - hp - vec2(-.125, 0.)) - .006, .003, fw);   // key hole
    }
    // flap over the filler, on the left
    if (side < 0.) gap += line(bx(L.xy, vec2(D.z - (uT[15].y > .5 ? .32 : .28), D.w - .02), vec2(.075, .08), .025), .002, fw);
    // side repeater
    float rep = cov(bx(L.xy, vec2(D.x + .16, D.w - .08), vec2(.03, .011), .01), fw);
    s.a = mix(s.a, vec3(.60, .24, .03), rep);
    if (winks()) s.e += rep * vec3(1., .42, .03) * 3.;
#ifdef CARS
    if (vS.x > .5 && vS.x < 1.5 && uT[1].x > 2.29 && uT[1].x < 2.32) {
      // lettering of the cab firm on the doors
      float pick = floor(fract(sd * 71.) * 3.);
      vec2 p = vec2((side > 0. ? 1. : -1.) * (L.x - mix(D.x, D.y, .5)) / .74 + .5, (y - .60) / .105), e2 = p;
      vec2 a = vec2(dFdx(L.x), dFdy(L.x)) / .74, b = vec2(dFdx(y), dFdy(y)) / .105;
      vec4 row = pick < .5 ? vec4(0., 4., 8., 1.) : pick < 1.5 ? vec4(8., 4., 8., 1.) : vec4(0., 5., 8., 1.);
      float t = ink(row, p, vec2(a.x, b.x), vec2(a.y, b.y));
      p = vec2((side > 0. ? 1. : -1.) * (L.x - mix(D.y, D.z, .42)) / .60 + .5, (y - .655) / .085);
      t = max(t, ink(vec4(8., 2., 8., 1.), p, vec2(a.x * 1.233, b.x * 1.235), vec2(a.y * 1.233, b.y * 1.235)));
      p.y = (y - .545) / .075;
      t = max(t, ink(vec4(8., 5., 8., 1.), p, vec2(a.x * 1.233, b.x * 1.4), vec2(a.y * 1.233, b.y * 1.4)));
      s.a = mix(s.a, dot(s.a, vec3(1.)) > .9 ? vec3(.02, .03, .10) : vec3(.72), t * .92);
    }
#endif
  }
  if (top) {
    // bonnet and boot lid stand off the wings by a finger
    float ze = uT[14].x, hx = uT[13].x;
    if (L.x > 0.) gap += line(az - mix(ze * .86, ze * .90, smoothstep(uT[1].x, hx, L.x)), .0042, fd.z);
    else if (uT[15].y < .5) gap += line(az - ze * .84, .0042, fd.z) * step(uT[1].y + .1, L.x);
    if (uT[15].y < .5 && L.x < 0.) gap += line(L.x - uT[13].w + .10, .003, fx) * step(az, ze * .84);
  }
  vec3 T = normalize(vec3(-abs(vO.z) * (w < 2. ? 1. : -1.), 0., side * abs(vO.x) + 1e-4));  // along the outline, away from the middle
  vec3 F = normalize(vec3(vO.x, 0., vO.z));
  vec3 vt = vec3(dot(vl, T), vl.y, max(dot(vl, F), 0.));
  float fs = fwidth(w) + fy;
  if (w < 1.9) {
    // ---- the face ----
    vec2 q = vec2(w, y);
    float up_ = clamp((y - uT[8].x) / (uT[8].y - uT[8].x), 0., 1.), hw = mix(uT[8].z, uT[8].w, up_);
    float e = max(w - hw, abs(y - (uT[8].x + uT[8].y) * .5) - (uT[8].y - uT[8].x) * .5);
    vec4 I = uT[9];
    float iw = mix(I.z, I.w, clamp((y - I.x) / (I.y - I.x), 0., 1.)), e2 = max(w - iw, abs(y - (I.x + I.y) * .5) - (I.y - I.x) * .5);
    float e3 = bx(q, uT[10].xy, uT[10].zw, .03);
    if (!top) {
      gap += line(max(w - uT[14].x * 1.2, y - uT[8].x + .008) , .002, fs) * step(uT[8].x - .05, y);
      if (e < .0) grille(s, N, vec2(w * side, y - (uT[8].x + uT[8].y) * .5), vec2(hw, (uT[8].y - uT[8].x) * .5), vec3(vt.x * side, vt.yz), fs, e, T);
      else if (e2 < 0. || e3 < 0.) {
        // lower intake and lamp pockets: slats fading into the dark
        float e4 = min(e2, e3), dp = clamp(-e4 / .03, 0., 1.);
        s.a = vec3(.016);
        s.me = 0.;
        s.coat = 0.;
        s.ro = .6;
        s.ao *= 1. - .8 * dp;
        if (e2 < 0.) s.a += .035 * cov(abs(fract((y - vt.y / max(vt.z, .4) * .02) / .036) - .5) - .16, fs / .036) * neark;
        if (e3 < 0.) {
          vec2 q2 = (q - uT[10].xy) - vt.xy / max(vt.z, .4) * .02;
          float r = length(q2), g = cov(r - .036, fs);
          s.a = mix(s.a, vec3(.55), g);
          s.me = g;
          s.coat = g;
          s.ro = mix(.6, .2, g);
          s.ao = mix(s.ao, 1., g);
          N = normalize(N - world(T * q2.x + vec3(0., q2.y, 0.)) * 14. * g);
          if (on(8.) && fract(sd * 47.) < .35) s.e = beamCol() * exp(-r * r * 1800.) * 4.;
        }
      } else {
        lit_ += .5 * line(e2 - .006, .004, fs);
        s.ao *= 1. - .3 * smoothstep(.03, 0., min(e2, e3));
      }
    }
    if (w > uT[2].x - .05) {
      float hl = six(q, uT[2], uT[3], uT[4]) - .024;
      if (hl < 0. && !(top && y < uT[3].w - .06)) {
        vec2 c = vec2(uT[2].x + uT[3].z, uT[2].y + uT[3].w) * .5 + vec2(0., -.004), H = vec2(uT[3].z - uT[2].x, uT[3].w - uT[2].y) * .5;
        c.y = (uT[2].y + uT[2].w + uT[3].y + uT[3].w + uT[4].y + uT[4].w) / 6.;
        s.me = 0.;
        s.ao = 1.;
        headlamp(s, N, vec2(q.x - c.x, q.y - c.y), H * vec2(1., .75), vt, fs, side, T);
        gap = line(hl + .002, .004, fs);
        lit_ = 0.;
      } else gap += line(hl - .001, .003, fs);
    }
  } else if (w > 2.1) {
    // ---- the back ----
    float r = 4. - w;
    vec2 q = vec2(r, y);
    vt.x = dot(vl, normalize(vec3(abs(vO.z), 0., side * abs(vO.x) + 1e-4)));
    float tl = r > uT[5].x - .05 ? six(q, uT[5], uT[6], uT[7]) - .022 : 1.;
    if (tl < 0.) {
      vec2 lo = min(min(uT[5].xy, uT[5].zw), min(min(uT[6].xy, uT[6].zw), min(uT[7].xy, uT[7].zw))), hi = max(max(uT[5].xy, uT[5].zw), max(max(uT[6].xy, uT[6].zw), max(uT[7].xy, uT[7].zw)));
      s.ao = 1.;
      taillamp(s, N, q - (lo + hi) * .5, (hi - lo) * .5, vt, fs, tl);
      gap = 0.;
      lit_ = 0.;
    } else if (!top) {
      gap += line(tl - .001, .003, fs);
      // tailgate or boot lid, bumper joint, recess for the plate
      float tall = uT[15].w, yb = uT[12].z;
      float jb = mix(uT[1].z, uT[14].z, uT[15].y > .5 ? .27 : tall > 1.49 ? .42 : .50);
      if (uT[15].y > .5 || tall > 1.49) gap += line(max(r - uT[14].x * .93, jb + .012 - y), .003, fs);
      else gap += line(max(r - uT[5].x - .03, jb + .10 - y), .003, fs);
      gap += line(y - jb, .0025, fy);
      vec2 pc = vec2(0., uT[1].z);
      // brake lamp in the glass is on the cabin; a black strip and two reflectors low down
      float bl = cov(y - uT[1].z - .11, fy);
      s.a = mix(s.a, vec3(.022), bl * .9);
      s.coat *= 1. - .8 * bl;
      s.me *= 1. - bl;
      float rf = cov(bx(q, vec2(uT[14].x * .86, uT[1].z + .16), vec2(.07, .014), .008), fs);
      s.a = mix(s.a, vec3(.42, .012, .01), rf);
      if (uT[15].y > .5) {   // a handle and maker's embossing in plain bars on the tailgate
        float hb = bx(q, vec2(0., uT[14].z - .10), vec2(.09, .028), .02);
        s.a = mix(s.a, vec3(.03), cov(hb, fs));
      }
    }
  }
  gap = min(gap, 1.) * (top ? 1. : neark);
  s.a *= 1. - .93 * gap;
  s.coat *= 1. - gap;
  s.ao *= 1. - .6 * gap;
  s.a += lit_ * .05 * (1. - gap) * smoothstep(14., 5., d) * (.3 + lum);
}
`;
