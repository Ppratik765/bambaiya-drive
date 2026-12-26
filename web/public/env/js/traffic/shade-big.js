// Buses and lorries: everything on the hull is painted in metres along the side and up. Behind the glass stand rows of seats with people in
// them, found by following the line of sight, under strip lights after dark.
export const BIG_HEAD = `
uniform vec4 uB[36];   // see STYLES in big.js
vec4 B(int i) { return uB[(vS.x < .5 ? 3 : min(int(vS.x + .5), 4) - 1) * 9 + i]; }
#define LAMP_STYLE B(1).w
#define LAMP_R .095
`;
export const BIG = `
vec3 saloon(vec3 o, vec3 d, float film, float lamp) {
  vec4 W = B(0), E = B(1), F = B(3), X = B(4);
  bool cab = E.z > 4.5, old = E.z < 1.5, coach = E.z > 3.5 && !cab;
  float sd = vS.w, y0 = F.y, y1 = F.z, hw = uT[14].x - .07, xf = uT[1].x - .30, xr = uT[1].y + .20;
  vec3 i = 1. / (d + (step(0., d) * 2. - 1.) * 1e-4);
  float tx = ((d.x > 0. ? xf : xr) - o.x) * i.x, ty = ((d.y > 0. ? y1 : y0) - o.y) * i.y, tz = ((d.z > 0. ? hw : -hw) - o.z) * i.z;
  if (tx < .01) tx = 1e3;
  if (ty < .01) ty = 1e3;
  if (tz < .01) tz = 1e3;
  float t = min(tx, min(ty, tz));
  vec3 q = o + d * t, n, wall_ = old ? vec3(.42, .43, .36) : coach ? vec3(.22, .20, .18) : cab ? vec3(.10) : vec3(.46, .47, .48);
  Eye e = Eye(t, wall_, vec3(0., 1., 0.));
  bool through = false;
  float tube_ = 0.;
  if (t == tz) {
    e.n = vec3(0., 0., -sign(d.z));
    float f = (E.x - q.x) / W.z, g = min(fract(f), 1. - fract(f)) * W.z;
    through = q.y > W.x && q.y < W.y && q.x < E.x && q.x > E.y && g > W.w + .02;
    if (coach && fract(f) < .16) { through = false; e.a = vec3(.25, .06, .07); }   // drawn curtains
    if (q.y < W.x) e.a *= .7;
  } else if (t == tx) {
    e.n = vec3(-sign(d.x), 0., 0.);
    through = d.x > 0. ? q.y > X.x && q.y < X.y && abs(q.z) < X.z : cab ? q.y > 1.6 && abs(q.z) < .55 : false;
  } else {
    e.n = vec3(0., -sign(d.y), 0.);
    if (d.y > 0.) {
      e.a = vec3(.62, .62, .60);
      tube_ = smoothstep(.055, .045, abs(abs(q.z) - .52)) * step(.18, fract(q.x / 1.6)) * step(q.x, xf - 1.6);
    } else e.a = old ? vec3(.16, .11, .07) : vec3(.10, .105, .11);
  }
  vec3 seat = old ? vec3(.10, .03, .025) : coach ? mix(vec3(.16, .03, .05), vec3(.04, .06, .18), step(.5, fract(sd * 9.))) : E.z < 2.5 ? vec3(.05, .07, .22) : vec3(.05, .20, .22);
  float k, pitch = .82, x0 = xr + .35, xe = E.x - .35, rate = on(16.) ? 0. : coach ? .62 : .72;
  if (cab) { xe = xr + 1.; pitch = 5.; x0 = xr - 1.75; rate = .5; seat = vec3(.05); }
  // the four rows of seats along the bus, met where the line of sight crosses them, and the people standing between
  for (int c = 0; c < 5; c++) {
    if (c == 4 && (coach || cab || uLod < 1.5)) break;
    float z = c == 0 ? .92 : c == 1 ? .50 : c == 2 ? -.50 : c == 3 ? -.92 : 0.;
    if (cab) { if (c > 1) break; z = c == 0 ? .55 : -.55; }
    float ta = clamp((z - o.z) * i.z, 0., t), x = o.x + d.x * ta;
    float r = floor((x - x0) / pitch), cx = x0 + (r + .5) * pitch, h = h21(vec2(r * 1.7 + 3., float(c) * 5.3 + floor(sd * 997.)));
    if (cx > xe + .5 || cx < xr) continue;
    if (c < 4) {
      float lean = .16;
      vec3 os = o, ds = d;
      os.x += (os.y - y0 - .5) * lean;
      ds.x += ds.y * lean;
      k = crate(os, ds, vec3(cx - .20, y0 + (coach ? .86 : .74), z), vec3(.05, coach ? .42 : .30, .20), n);
      near_(e, k, seat, n);
      if (h < rate || cab && c == 0 && !on(16.)) {
        body_(e, o, d, vec3(cx - .06, y0 + .46, z), h * 7.7 + sd, false);
        if (uLod > 1.5) { k = crate(o, d, vec3(cx + .13, y0 + .44, z), vec3(.23, .075, .15), n); near_(e, k, mix(vec3(.03, .035, .06), vec3(.10, .08, .06), step(.6, fract(h * 13.))), n); }
      }
    } else if (h < .42) {
      cx += (h - .2) * 1.3;
      body_(e, o, d, vec3(cx, y0 + .92, z + (h - .2) * .6), h * 5.1 + sd, false);
      k = crate(o, d, vec3(cx + .02, y0 + .5, z + (h - .2) * .6), vec3(.09, .48, .14), n);
      near_(e, k, vec3(.03, .035, .06), n);
    }
  }
  if (!cab) {
    // from the front: the first rows behind the driver, and the driver
    if (abs(d.x) > .55 && uLod > .5)
      for (int c = 0; c < 3; c++) {
        float cx = d.x < 0. ? xe - pitch * (float(c) + .5) : xr + .4 + pitch * (float(c) + .5), ta = (cx - o.x) * i.x, z = o.z + d.z * ta;
        if (ta < 0. || ta > t) continue;
        float zc = (abs(z) < .30 ? 0. : abs(z) < .71 ? .50 : .92) * sign(z), h = h21(vec2(float(c) * 1.7 + 41., zc * 5.3 + floor(sd * 997.)));
        if (zc == 0. && (coach || h > .45)) continue;
        if (zc != 0.) { k = crate(o, d, vec3(cx - .2, y0 + .78, zc), vec3(.05, .34, .20), n); near_(e, k, seat, n); }
        if (h < rate) body_(e, o, d, vec3(cx, y0 + (zc == 0. ? .92 : .46), zc), h * 7.7 + sd, false);
      }
    if (!on(16.)) body_(e, o, d, vec3(xf - .95, y0 + .50, .66), sd, false);
    k = crate(o, d, vec3(xf - 1.15, y0 + .6, .66), vec3(.06, .55, .28), n);
    near_(e, k, vec3(.04), n);
    // steel poles
    if (uLod > 1.5 && !coach) {
      float tp = (.30 * sign(d.z) - o.z) * i.z, xp = o.x + d.x * tp;
      if (tp > 0. && tp < e.t && abs(fract(xp / 1.64) - .5) * 1.64 < .017 * (1. + tp * .3)) near_(e, tp, old ? vec3(.5, .5, .5) : vec3(.70, .50, .05), vec3(0., .3, -sign(d.z)));
    }
  }
  k = crate(o, d, vec3(xf - .12, X.x - .22, 0.), vec3(.25, .24, hw), n);   // dashboard
  near_(e, k, vec3(.035), n);
  {
    float xw = xf - (cab ? .50 : .42), tw = (xw - o.x - .5 * (o.y - X.x)) / (d.x + .5 * d.y + 1e-5);
    vec3 p = o + d * tw;
    float r = length(vec2(p.z - (cab ? .55 : .66), (p.y - X.x) * 1.12));
    if (tw > 0. && (abs(r - .23) < .018 || r < .06)) near_(e, tw, vec3(.02), vec3(-.8, .5, 0.));
  }
  vec3 amb = (uSkyCol * .30 + uGndCol * .12 + uSunCol * max(uSun.y, 0.) * .03) * (.30 + .70 * film);
  if (uNight > .02) amb += localLight(vP, vec3(0., 1., 0.)) * .10 + vec3(.012);
  vec3 white = old ? vec3(1., .97, .80) : coach ? vec3(.62, .55, 1.) : vec3(.90, .98, 1.);
  float in_ = cab ? 0. : lamp * (coach ? .16 : .80);
  if (through && e.t >= t) return street(world(d), vP + world(d * t), max(q.y, .1), .12) * film;
  float up_ = .5 + .5 * e.n.y, side = abs(e.n.z) * .30 + abs(e.n.x) * .25;
  vec3 p = o + d * e.t;
  float deep = smoothstep(y0 - .1, W.x + .3, p.y);
  vec3 c = e.a * amb * (.25 + .6 * up_ + side) * (.30 + .85 * deep);
  c += e.a * white * in_ * (.30 + .75 * up_ + side) * mix(.45, 1., deep);
  if (e.t >= t) c += tube_ * white * (in_ * 4. + .05);
  float nl = dot(world(e.n), uSun);
  if (nl > 0. && uLod > .5 && uSunCol.r > 1e-3) c += e.a * uSunCol * nl * film * .15 * deep * shadow(vP, vec3(0., 1., 0.)) * cloudSh(vP.xz);
  return c;
}
// amber lamps on a black board: number of the line, then where it goes
vec3 ledBoard(vec2 p, vec2 H, float fw) {   // p metres from the middle, reading direction x
  vec2 q = p / H * .5 + .5;
  float sd = vS.w, n = H.x / H.y;
  vec2 dx = dFdx(q), dy = dFdy(q);
  float row = floor(fract(sd * 37.) * 3.99), a = .17, t = 0.;
  if (q.x < a) {
    vec2 g = vec2((q.x - .02) / (a - .02) * 2., q.y), s_ = vec2(2. / (a - .02), 1.);
    float i = floor(g.x), dig = floor(fract(sd * (i < .5 ? 91.3 : 517.7)) * 9.) + (i < .5 ? 1. : 0.);
    if (i >= 0. && i < 2.) t = ink(vec4(dig, 0., 1., 1.), vec2(fract(g.x), g.y), dx * s_, dy * s_);
  } else {
    vec2 s_ = vec2(1. / (1. - a), 1.);
    t = ink(vec4(mod(row, 2.) * 8., 6. + floor(row / 2.), 8., 1.), vec2((q.x - a) * s_.x, q.y), dx * s_, dy * s_);
  }
  vec2 dot_ = abs(fract(q * vec2(n * 15., 15.)) - .5);
  float grid = mix(1., 1.55 * smoothstep(.48, .28, max(dot_.x, dot_.y)), smoothstep(.55, .25, max(dx.x * n, abs(dy.y)) * 15.));
  return vec3(1., .42, .05) * t * grid * 2.6;
}
void flank(inout Skin s, inout vec3 N, vec3 vl, float d, float fw, out vec3 glass, out float shine) {
  glass = vec3(-1.);
  shine = 1.;
  vec3 L = vL, fd = fwidth(L) + 1e-5;
  int c = int(vC.x + .5);
  vec4 W = B(0), E = B(1), D = B(2), F = B(3), X = B(4), Q = B(7), Z = B(8);
  float y = L.y, st = E.z, sd = vS.w, side = L.z > 0. ? 1. : -1., fx = fd.x, fy = fd.y, fz = fd.z, az = abs(L.z), gap = 0., neark = smoothstep(80., 26., d);
  bool old = st < 1.5, coach = st > 3.5 && st < 4.5, cab = st > 4.5;
  vec3 lo = vB.rgb, hi = vK.rgb, red = vec3(1., .03, .012);
  // ---- paint ----
  float worn = .25 + .75 * fract(sd * 43.);
  s.a = lo;
  if (old) {
    s.a = mix(hi, lo, cov(Q.w - y, fy));                                             // cream over red
    s.a = mix(s.a, hi, .95 * line(y - Q.w - .10, .022, fy) + .95 * line(y - 2.52, .02, fy));
    s.coat = .45;
  } else if (st < 2.5) {
    s.a = mix(lo, hi, cov(y - Q.w - .06 * sin(L.x * .4), fy) * (vS.y > .5 ? 1. : 0.));   // coloured skirt
    s.coat = .9;
  } else if (st < 3.5) {
    float w1 = L.x * .55 + y * .9 + 2.6, k = c == 0 || c == 2 ? cov(w1, fwidth(w1)) : 0.;
    s.a = mix(lo, vec3(.60, .64, .66), k * .9);
    s.a = mix(s.a, vec3(.02, .30, .42), line(w1 - .12, .06, fwidth(w1)) * (c == 0 ? 1. : 0.));
    s.a = mix(s.a, vec3(.02, .022, .025), cov(y - .52, fy) * (c < 3 ? 1. : 0.));
    s.coat = 1.;
  } else if (coach) {
    // broad ribbons sweeping up to the tail
    vec3 h1_ = .45 + .45 * cos(6.283 * (sd * 3. + vec3(.0, .33, .67)));
    h1_ = h1_ * h1_;
    float u = c == 1 ? 6. : c == 2 ? -6. : L.x, w1 = y - 1.0 - .5 * sin(u * .42 + sd * 9.) - .06 * (6. - u), w2 = w1 + .32 + .05 * (6. - u) * .5;
    s.a = mix(s.a, h1_, cov(-w2, fwidth(w2)) * .95);
    s.a = mix(s.a, vS.y > .5 ? hi : vec3(.68), cov(abs(w1 + .1) - .09 - .01 * (6. - u), fwidth(w1)));
    s.coat = 1.;
  } else s.coat = .8;
  if (c == 3) { s.a = mix(s.a, vec3(.5, .5, .49), old || cab ? .2 : .6) * (.75 + .3 * ns(L.xz * .6).g); s.coat *= .4; }
  // panels are never quite flat
  vec4 n2 = ns(L.xy * vec2(.33, .55) + L.z * .4 + sd * 3.);
  N = normalize(N + (n2.gbr - .5) * (old ? .10 : .035));
  float dw = min(length(L.xy - uT[0].xz), length(L.xy - uT[0].yz));
  if (c == 0 && !(cab && L.x < 2.)) {
    if (uLod > .5 && dw < uT[0].w) discard;
    s.ao *= mix(1., .25, (1. - step(.5, uLod)) * cov(dw - uT[0].w, fw));
    s.a = mix(s.a, vec3(.02), line(dw - uT[0].w - .02, .02, fw) * .9);
  }
  vec3 o = L, R = -vl;
  float fl = F.w * (.8 + .4 * fract(sd * 41.)), lamp = on(16.) ? 0. : uLights, w_ = 0.;   // w_: how much of the pixel is window
  bool open_ = false;
  if (c == 4) {
    // box of a lorry: ribs, rivets, streaks of rust and rain
    float r = fract(L.x / .24) - .5, end_ = abs(vO.x);
    if (abs(vO.y) < .5) {
      if (end_ < .5) { N = normalize(N + world(vec3(sign(r) * smoothstep(.12, .18, abs(r)) * smoothstep(.30, .24, abs(r)), 0., 0.)) * .5 * smoothstep(40., 14., d)); }
      else gap = line(L.z, .008, fz) + line(az - 1.05, .006, fz) + line(y - 1.05, .005, fy);
      float st_ = ns(vec2(L.x * .9 + L.z, y * .08)).g;
      s.a = mix(s.a, vec3(.20, .12, .07), .30 * worn * smoothstep(.55, .8, st_) * smoothstep(1., 3.1, y));
    }
    s.coat = .4;
  } else if (c == 0) {
    float door_ = 1e3, dy = 0.;
    bool kerb_ = side < 0. && !cab;
    float d1 = abs(L.x - D.x) - D.y, d2 = D.w > 0. ? abs(L.x - D.z) - D.w : 1e3;
    if (kerb_) door_ = max(min(d1, d2), max(F.x > y ? -1. : 1., (old ? .42 : .40) - y));
    if (cab) {
      // door with its window
      float q = max(max(L.x - E.x - (2.1 - y) * .16, E.y - L.x), max(W.x - y, y - W.y));
      w_ = cov(q, fw);
      s.a = mix(s.a, vec3(.015), cov(q - .035, fw) * (1. - w_));
      float dr = bx(L.xy, vec2(2.62, 1.46), vec2(.74, .80), .08);
      gap += line(max(dr, uT[0].w + .04 - dw), .005, fw);
      float hd = cov(bx(L.xy, vec2(2.02, 1.26), vec2(.085, .02), .015), fw);
      s.a = mix(s.a, vec3(.03), hd);
    } else if (door_ < .0) {
      float a = d1 < 0. ? D.x : D.z, hw = d1 < 0. ? D.y : D.w, u = abs(abs(L.x - a) - hw * .5) - hw * .5;
      if (old) {   // folded back: one looks straight in, past a handrail
        w_ = 1.;
        open_ = true;
        s.a = vec3(.35, .33, .28);
        float leaf = cov(hw * .86 - abs(L.x - a), fx);
        w_ = 1. - leaf;
      } else {
        float g = max(max(u + .045, .74 - y), y - F.x + .10);
        w_ = cov(g, fw);
        s.a = mix(vec3(.016), s.a, cov(g - .02, fw) * 0.);
        s.a = mix(s.a, vec3(.70, .48, .03), line(abs(L.x - a) - .10, .012, fx) * step(.8, y) * step(y, 1.7) * w_);
        s.coat = .3;
      }
      gap = 0.;
    } else {
      if (kerb_) gap += line(door_ - .01, .008, fw);
      float u = (E.x - L.x) / W.z, f = fract(u) * W.z, id = floor(u), post = min(f, W.z - f) - W.w;
      float g = max(max(-post, max(L.x - E.x, E.y - L.x)), max(W.x - y, y - W.y));
      if (kerb_) g = max(g, .07 - door_);
      // the driver's own window, on the right
      if (side > 0.) g = min(g, max(max(L.x - uT[1].x + .52 + Z.y * smoothstep(1., 3.1, y), E.x + .10 - L.x), max(max(W.x - .22, 1.18) - y, y - W.y)));
      w_ = cov(g, fw);
      if (old) {
        float fr = cov(g - .035, fw) * (1. - w_);
        s.a = mix(s.a, vec3(.36, .365, .37), fr);
        s.me = fr * .7;
        s.coat *= 1. - fr;
        // sashes: most of them pushed up, hands and air go through the lower half
        float half_ = mix(W.x, W.y, .52), up_ = step(.28, h11(id * 3.1 + floor(sd * 531.)));
        open_ = up_ > .5 && y < half_;
        float bar = line(y - half_, .016, fy) * step(g, 0.);
        w_ *= 1. - bar;
        s.a = mix(s.a, vec3(.40), bar);
        if (!open_) fl = .55;
      } else {
        // one dark band from end to end, the joints hardly seen in it
        float band = max(max(L.x - E.x - .06, E.y - .06 - L.x), max(W.x - .05 - y, y - W.y - .05));
        float k = cov(band, fw) * (1. - w_);
        s.a = mix(s.a, vec3(.008), k);
        s.coat = mix(s.coat, 1., k);
        // tip-up vents along the top
        if (st < 2.5) w_ *= 1. - .8 * line(y - mix(W.x, W.y, .74), .010, fy);
      }
      // below the windows: skirts in panels, flaps, lettering
      if (y < W.x) {
        gap += line(y - Z.z, .006, fy) * .8 + (y < Z.z ? line((fract(L.x / 1.55) - .5) * 1.55, .005, fx) * .8 : 0.);
        if (coach) gap += line(y - .62, .006, fy);
        if (old) s.a = mix(s.a, s.a * .4 + .02, line(y - 1.02, .022, fy) * .7);
        float wide = coach ? 3.6 : 2.4, h = coach ? .44 : .26, yc = coach ? 1.52 : old ? 1.20 : Q.w + .16, xc = !coach ? -1.9 : kerb_ && D.w > 0. ? D.z - D.w - 2. : -.4;   // clear of the doors
        vec2 p = vec2(side * (L.x - xc) / wide + .5, (y - yc) / h + .5);
        vec2 a = vec2(dFdx(L.x), dFdy(L.x)) * side / wide, b = vec2(dFdx(y), dFdy(y)) / h;
        vec4 row = coach ? vec4(sd < .5 ? 0. : 8., 9., 8., 1.) : old ? vec4(0., 2., 8., 1.) : vec4(st < 2.5 ? 0. : 8., 8., 8., 1.);
        float t = ink(row, p, vec2(a.x, b.x), vec2(a.y, b.y));
        s.a = mix(s.a, dot(s.a, vec3(1.)) > .9 ? vec3(.02, .04, .16) : vec3(.74), t * .92);
      }
      // side board by the front door
      if (!old && !coach && kerb_ && y > W.y - .26 && y < W.y - .03 && L.x < E.x - .06 && L.x > E.x - 1.34) {
        s.a = vec3(.008);
        s.e = ledBoard(vec2(-(L.x - E.x + .70), y - W.y + .145), vec2(.62, .09), fw) * (on(16.) ? 0. : 1.);
        w_ = 0.;
      }
    }
    // marker lamps and reflectors along the skirt
    float mk = cov(bx(vec2(fract(L.x / 2.3 + .2) * 2.3 - 1.15, y), vec2(0., uT[1].z + .22), vec2(.05, .018), .01), fw);
    if (!cab) { s.a = mix(s.a, vec3(.55, .20, .01), mk); if (on(8.)) s.e += vec3(1., .42, .03) * mk * .9 * uLights; }
    if (winks()) s.e += vec3(1., .42, .03) * 3. * cov(bx(L.xy, vec2(uT[1].x - (cab ? .34 : .5), cab ? 1.1 : .95), vec2(.05, .03), .01), fw);
  } else if (c == 1) {
    // ---- the face ----
    float g = bx(vec2(L.z, y), vec2(0., (X.x + X.y) * .5), vec2(X.z, (X.y - X.x) * .5), .10);
    vec3 vt = vec3(vl.z * side, vl.y, max(vl.x, 0.)), T = vec3(0., 0., side);
    w_ = cov(g, fw);
    float rub = cov(g - (old || cab ? .03 : .10), fw) * (1. - w_);
    s.a = mix(s.a, vec3(.010), rub);
    s.coat = mix(s.coat, .8, rub);
    if (old) { float p = line(L.z, .022, fz); w_ *= 1. - p; s.a = mix(s.a, vec3(.02), p * step(g, 0.)); }
    fl = max(fl, .55);
    vec2 hp = vec2(az - B(5).x, y - B(5).y), H = B(5).zw;
    float hl = bx(hp, vec2(0.), H, min(H.y, .07));
    if (hl < 0.) {
      s.me = 0.;
      s.ao = 1.;
      headlamp(s, N, hp, H, vt, fw, side, T);
      gap = line(hl + .003, .006, fw);
      w_ = 0.;
    } else if (y < X.x) {
      s.a = mix(s.a, old ? vec3(.40) : vec3(.02), cov(hl - .022, fw) * .9);
      if (old || cab) {
        // radiator behind slats
        float gr = bx(vec2(L.z, y), vec2(0., cab ? 1.12 : .86), vec2(cab ? .78 : .46, cab ? .10 : .17), .03);
        if (gr < 0.) { float f = fract((y - vt.y * .02) / .045), k = cov(abs(f - .5) - .26, fy / .045); s.a = mix(vec3(.010), old ? vec3(.30, .28, .22) : vec3(.05), k); s.coat = .2; s.ao *= mix(.4, 1., k); }
        gap += line(gr - .006, .006, fw);
        gap += line(y - (cab ? 1.30 : 1.26), .004, fy);
        if (cab) { float bp = cov(y - .70, fy); s.a = mix(s.a, vec3(.035), bp * .9); s.coat *= 1. - bp; }
        else {
          // the number in big figures on a board behind the glass foot is painted on the panel here
          vec2 p = vec2((-L.z) / .42 + .5, (y - 1.13) / .19 + .5);
          if (abs(p.x - .5) < .5 && abs(p.y - .5) < .56) {
            float i = floor(p.x * 2.), dig = floor(fract(sd * (i < .5 ? 91.3 : 517.7)) * 9.) + (i < .5 ? 1. : 0.);
            float t = ink(vec4(dig, 0., 1., 1.), vec2(fract(p.x * 2.), p.y), vec2(-dFdx(L.z) * 4.76, dFdx(y) * 5.26), vec2(-dFdy(L.z) * 4.76, dFdy(y) * 5.26));
            s.a = mix(vec3(.72, .70, .60), vec3(.02, .03, .12), t);
          }
        }
      } else {
        float bp = coach ? .56 : .60;
        gap += line(y - bp, .006, fy);
        float in_ = bx(vec2(L.z, y), vec2(0., .46), vec2(.60, .055), .03);
        s.a = mix(s.a, vec3(.012), cov(in_, fw));
        s.coat *= 1. - cov(in_, fw);
        float fg = length(vec2(az - .95, y - .47)) - .045;
        s.a = mix(s.a, vec3(.5), cov(fg, fw) * .8);
      }
    }
    float yb = X.w;
    if (Z.w > .1) {
      float bd = bx(vec2(L.z, y), vec2(0., yb), vec2(Z.w + .04, .125), .03);
      if (bd < .0) {
        w_ = 0.;
        gap = 0.;
        if (old) {   // painted board, a lamp over it
          vec2 p = vec2(-L.z / (Z.w * 2.) + .5, (y - yb) / .20 + .5);
          float row = floor(fract(sd * 37.) * 3.99), t = ink(vec4(mod(row, 2.) * 8., 6. + floor(row / 2.), 8., 1.), p, vec2(-dFdx(L.z) / (Z.w * 2.), dFdx(y) * 5.), vec2(-dFdy(L.z) / (Z.w * 2.), dFdy(y) * 5.));
          s.a = mix(vec3(.70, .66, .52), vec3(.03, .04, .18), t);
          s.e = s.a * lamp * .5;
        } else {
          s.a = vec3(.008);
          s.coat = 1.;
          s.e = ledBoard(vec2(-L.z, y - yb), vec2(Z.w, .105), fw) * (on(16.) ? 0. : 1.);
        }
      }
    }
  } else if (c == 2) {
    // ---- the back ----
    vec3 vt = vec3(vl.z * side, vl.y, max(-vl.x, 0.));
    float g = bx(vec2(L.z, y), vec2(0., (Q.x + Q.y) * .5), vec2(Q.z, (Q.y - Q.x) * .5), .08);
    w_ = cov(g, fw);
    s.a = mix(s.a, vec3(.010), cov(g - (old ? .03 : .10), fw) * (1. - w_));
    vec2 tp = vec2(az - B(6).x, y - B(6).y), H = B(6).zw;
    float tl = bx(tp, vec2(0.), H, .03);
    if (cab) { w_ = 0.; }
    else if (tl < 0.) {
      s.ao = 1.;
      taillamp(s, N, tp.yx * vec2(1., 1.), H.yx, vec3(vt.y, vt.x, vt.z), fw, tl);
      w_ = 0.;
    } else {
      gap += line(tl - .003, .006, fw);
      // engine lid with its louvres
      float lid = bx(vec2(L.z, y), vec2(0., .5 * (Q.x + .72) - .06), vec2(.88, .5 * (Q.x - .72) - .10), .05);
      gap += line(lid, .006, fw);
      float lv = bx(vec2(L.z, y), vec2(0., .5 * (Q.x + .72) - .10), vec2(old ? .55 : .74, .20), .02);
      if (lv < 0.) { float f = fract(y / .05), k = cov(abs(f - .5) - .24, fy / .05); s.a *= mix(.12, 1., k); s.ao *= mix(.5, 1., k); }
      gap += line(y - .56, .006, fy);
      if (Z.w > .1 && !old) {
        float bd = bx(vec2(L.z, y), vec2(0., Q.y - .13), vec2(.40, .10), .02);
        if (bd < 0.) { w_ = 0.; s.a = vec3(.008); s.e = ledBoard(vec2(L.z, y - Q.y + .13), vec2(.62, .09), fw) * (on(16.) ? 0. : 1.); }
      }
    }
    fl *= .6;
  }
  // road film, and spray behind the wheels
  if (c < 3 || c == 4) {
    float film = smoothstep(.95, .30, y) * .6 + exp(-dw * dw * 5.) * .5 * smoothstep(1.2, .4, y) + (c == 2 ? .30 * smoothstep(2.2, .6, y) : 0.) + (old ? .10 : 0.);
    film = clamp(film * worn * (.5 + ns(vec2(L.x * .35 + L.z * .4 + sd * 9., y * .9)).g), 0., .7);
    s.a = mix(s.a, vec3(.13, .115, .095), film * .6 * (1. - w_));
    s.coat *= 1. - film * .7;
  }
  gap = min(gap, 1.) * neark * (1. - w_);
  s.a *= 1. - .9 * gap;
  s.coat *= 1. - gap;
  s.ao *= 1. - .5 * gap;
  if (w_ > .004) {
    vec3 g;
    if (open_) { fl = 1.; shine = 0.; }
    if (uLod > .5) g = saloon(o, R, fl, lamp) * (open_ ? 1. : fl * 1.15);
    else {
      vec3 Rw = world(R);
      float rowk = .55 + .45 * step(.4, h11(floor(L.x / .82) + sd * 91.));
      g = (uSkyCol * .014 + uSunCol * max(uSun.y, 0.) * .003) * fl * rowk + envMap(vec3(Rw.x, .08, Rw.z), .5) * fl * fl * .20 * smoothstep(W.x, W.y, y) * rowk;
      if (!cab) g += (old ? vec3(1., .97, .80) : coach ? vec3(.62, .55, 1.) * .2 : vec3(.90, .98, 1.)) * lamp * .34 * mix(rowk * .5, 1., smoothstep(W.x + .1, W.y, y)) * mix(fl, 1., .3);
    }
    if (!open_) g *= mix(vec3(.88, 1., .95), vec3(1.), .4);
    if (c == 1) g *= 1. - .6 * smoothstep(X.y - .22, X.y - .12, y);
    glass = w_ > .995 ? g : mix(s.a * (uSkyCol * .5 + uSunCol * max(uSun.y, 0.) * .15 + localLight(vP, N) * .5) + s.e, g, w_);
  }
}
`;
