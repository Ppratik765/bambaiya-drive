// The slim paint of vehicles for Windows, where Microsoft's compiler needs half a minute for the full one (see WIN in shade/common.js).
// Same models, same measurements, same vertex stage as in shade.js. Colours, doors, lamps, plates and boards are kept; cabins and
// saloons are not looked into, a pane is dark glass that mirrors the sky and the fronts. Rules here: derivatives once at the top of main,
// every lookup by textureLod, light, shade, lettering and the outline of a lamp worked out once each, after the branches have chosen.
// shadow() of shade/common.js with one lookup in place of five, softened by the hardware alone
export const SHADE1 = `
float shade1(vec3 P, vec3 N) {
  float o = 2.8 - 1.9 * max(dot(N, uSun), 0.);
  vec3 a = (uSM0 * vec4(P + N * uTx.x * o, 1.)).xyz, b = (uSM1 * vec4(P + N * uTx.y * o, 1.)).xyz, c = (uSM2 * vec4(P + N * uTx.z * o, 1.)).xyz;
  float ea = max(abs(a.x - .5), abs(a.y - .5)), eb = max(abs(b.x - .5), abs(b.y - .5)), ec = max(abs(c.x - .5), abs(c.y - .5));
  float sa = textureLod(tS0, a - vec3(0., 0., uBias.x), 0.), sb = textureLod(tS1, b - vec3(0., 0., uBias.y), 0.), sc = textureLod(tS2, c - vec3(0., 0., uBias.z), 0.);
  return ea < .485 && a.z < 1. ? sa : eb < .485 && b.z < 1. ? sb : ec < .49 && c.z < 1. ? mix(sc, 1., smoothstep(.40, .49, ec)) : 1.;
}
`;
const HEAD = `
varying vec3 vP, vN, vL, vO;
varying vec2 vW;
flat varying vec4 vS, vK, vB;
flat varying vec3 vC, vE;
flat varying vec2 vF;
uniform vec4 uT[16];
uniform float uLod, uLights;
uniform sampler2D tInk;
#ifdef BIGS
uniform vec4 uB[36];
vec4 B(int i) { return uB[(vS.x < .5 ? 3 : min(int(vS.x + .5), 4) - 1) * 9 + i]; }
#endif
float bx(vec2 p, vec2 c, vec2 h, float r) { vec2 q = abs(p - c) - h + r; return length(max(q, 0.)) + min(max(q.x, q.y), 0.) - r; }
float cov(float d, float w) { return clamp(.5 - d / max(w, 1e-4), 0., 1.); }
float line(float d, float h, float w) { return clamp(h * 2. / max(w, h), 0., 1.) * clamp(1.2 - abs(d) / max(h, w), 0., 1.); }
float bit(float b) { return step(.5, fract(floor(vS.z / b) * .5)); }
${SHADE1}`;
// how far outside the outline of a lamp a place on the body lies: the six corners go once round
const SIX = `
float edge(vec2 p, vec2 a, vec2 b) { vec2 e = b - a; return dot(p - a, vec2(e.y, -e.x)) / max(length(e), .001); }
float six(vec2 p, vec4 a, vec4 b, vec4 c) {
  return max(max(max(edge(p, a.xy, a.zw), edge(p, a.zw, b.xy)), max(edge(p, b.xy, b.zw), edge(p, b.zw, c.xy))), max(edge(p, c.xy, c.zw), edge(p, c.zw, a.xy)));
}
`;
const CAR = `
  if (m == 0) {
    float w = vW.x, y = L.y, sill = uT[1].z, dw = min(length(L.xy - uT[0].xz), length(L.xy - uT[0].yz));
    bool top = vC.z < .75;
    float up_ = top ? 0. : 1., arch = up_ * step(uT[14].x * .62, az);
    if (arch * step(.5, uLod) > .5 && y < uT[0].w * 2. && dw < uT[0].w) discard;
    ao *= mix(1., .3, arch * (1. - step(.5, uLod)) * cov(dw - uT[0].w, fw));
    a = mix(vB.rgb, vK.rgb, vS.y > .5 ? (top ? 1. : w < 1.6 || w > 2.4 ? 0. : cov(uT[1].w + .02 - y, fd.y)) : 0.);
    float lum = dot(a, vec3(.3, .55, .15)), old = smoothstep(.72, .98, fract(sd * 61.));
    me = cab || lum > .60 || max(a.r, max(a.g, a.b)) - min(a.r, min(a.g, a.b)) > .22 ? 0. : .45;
    ro = .42;
    coat = 1. - .55 * old;
    a = mix(a, vec3(lum) * 1.05 + .02, old * .35 * (top ? 1. : .4));
    float film = clamp((smoothstep(.62, .18, y) * .55 + exp(-dw * dw * 9.) * .5 * smoothstep(.8, .3, y)) * (.25 + .75 * fract(sd * 43.)) * (.55 + .9 * nz.g), 0., .75);
    a = mix(a, vec3(.13, .115, .095), film * .62);
    float low = cov(y - sill - (uT[15].z > .5 ? .16 : .055), fd.y);
    low = max(low, cov(dw - uT[0].w - .055, fw) * arch * step(.5, uT[15].z)) * up_;
    a = mix(a, vec3(.022) + film * .03, low * .92);
    coat *= (1. - film * .8) * (1. - .85 * low);
    me *= 1. - low;
    float gap = 0.;
    if (top) {
      float ze = uT[14].x;
      gap = line(az - ze * (L.x > 0. ? .88 : .84), .0042, fd.z) * step(uT[15].y, .5);
    } else if (w > 1.2 && w < 2.8) {
      vec4 D = uT[11];
      float in_ = max(max(L.x - D.x + .225 * (y - D.w) * (y - D.w), max(D.z - L.x, uT[0].w + .045 - length(L.xy - uT[0].yz))), sill + .085 - y);
      gap = line(in_, .0042, fw) + line(L.x - D.y, .0042, fd.x) * step(in_, 0.);
      a *= 1. - .55 * near_ * max(cov(bx(L.xy, vec2(D.y + .16, D.w - .02), vec2(.09, .010), .008), fw), cov(bx(L.xy, vec2(D.z + .20, D.w - .02), vec2(.09, .010), .008), fw));
      if (cab) {
        ip = vec2(side * (L.x - mix(D.x, D.y, .5)) / .74 + .5, (y - .60) / .105);
        ic = fract(sd * 71.) < .33 ? vec4(0., 4., 8., 1.) : fract(sd * 71.) < .66 ? vec4(8., 4., 8., 1.) : vec4(0., 5., 8., 1.);
        if (L.x < D.y) { ip = vec2(side * (L.x - mix(D.y, D.z, .42)) / .60 + .5, (y - .655) / .085); ic = vec4(8., 2., 8., 1.); }
        il = fw * 640.;
        inkC = lum > .3 ? vec3(.02, .03, .10) : vec3(.72);
      }
    } else if (w < 1.9) {
      float hw = mix(uT[8].z, uT[8].w, clamp((y - uT[8].x) / (uT[8].y - uT[8].x), 0., 1.));
      float e = max(w - hw, abs(y - (uT[8].x + uT[8].y) * .5) - (uT[8].y - uT[8].x) * .5);
      float e2 = min(max(w - uT[9].z, abs(y - (uT[9].x + uT[9].y) * .5) - (uT[9].y - uT[9].x) * .5), bx(vec2(w, y), uT[10].xy, uT[10].zw, .03));
      float g = cov(e, fs), k = max(g, cov(e2, fs)), bar = max(cov(abs(fract(y / .034) - .5) - .25, fs / .034) * .6, cov(abs(e + .007) - .007, fw)) * g;
      a = mix(a, mix(vec3(.013), fract(sd * 37.) < .4 ? vec3(.03) : vec3(.60), bar), k);
      me = mix(me, bar, k);
      coat *= 1. - k;
      ao *= mix(1., .4 + .6 * bar, k);
    } else {
      float bl = cov(y - sill - .11, fd.y), jb = mix(sill, uT[14].z, uT[15].y > .5 ? .27 : .45);
      a = mix(a, vec3(.022), bl * .9);
      coat *= 1. - .8 * bl;
      me *= 1. - bl;
      gap = line(y - jb, .003, fd.y);
      a = mix(a, vec3(.42, .012, .01), cov(bx(vec2(4. - w, y), vec2(uT[14].x * .86, sill + .16), vec2(.07, .014), .008), fs));
    }
    gap = min(gap, 1.) * near_;
    a *= 1. - .93 * gap;
    coat *= 1. - gap;
    // lamps: their outline in two halves, front and rear
    bool back = w > 2.;
    vec2 q = vec2(back ? 4. - w : w, y);
    vec4 A = back ? uT[5] : uT[2], B_ = back ? uT[6] : uT[3], C = back ? uT[7] : uT[4];
    vec2 lo = min(min(min(A.xy, A.zw), min(B_.xy, B_.zw)), min(C.xy, C.zw)), hi = max(max(max(A.xy, A.zw), max(B_.xy, B_.zw)), max(C.xy, C.zw));
    float o = six(q, A, B_, C) - .02;
    if (w < 1.9 || w > 2.1) { lk = cov(o, fs) * (top && y < B_.w - .06 && !back ? 0. : 1.); lr = back ? 1. : 0.; ld = o; lp = q - (lo + hi) * .5; lh = (hi - lo) * .5; }
  } else if (m == 1) {
    float w = vC.x, hh = vC.y, id = floor(vC.z + .5), dark_ = fract(sd * 41.);
    bool screen = id < .5 || id > 2.5 && id < 3.5;
    float u = screen ? (1. - abs(vW.x)) * w * .5 : min(vW.x, 1. - vW.x) * w, v = vW.y * hh, rub = screen ? .035 : .014, headr = screen ? .97 : .935;
    pane = cov(-min(min(u, v - .012) - rub, headr * hh - v - rub), max(fw, dW.y * hh) * .7);
    a = vW.y > headr ? vK.rgb : vec3(.011);
    coat = vW.y > headr ? 1. : .35;
    float film = cab ? (id < .5 ? .66 : mix(.52, .34, dark_)) : id < .5 ? mix(.62, .40, dark_) : mix(.50, .13, dark_);
    // seats dark against the light of the other side
    see = (uSkyCol * .012 + uSunCol * max(uSun.y, 0.) * .002) * film + horizon * film * film * .22 * smoothstep(.35, .6, vW.y);
    if (id < .5) {
      see *= 1. - .75 * smoothstep(.86, .93, vW.y);
      if (cab) {   // the red lamp that says the cab is free
        ip = vec2((L.z + .30) / .26, (L.y - uT[14].z - .115) / .085);
        ic = vec4(0., 3., 3., 1.);
        il = fw * 750.;
        inkE = vec3(1., .035, .018) * step(.42, sd) * (1. - bit(16.)) * 3.4 * (1. + 1.2 * uNight);
      }
    }
  } else
`;
const BIG = `
  if (m == 14) {
    int c = int(vC.x + .5);
    vec4 W = B(0), E = B(1), D = B(2), F = B(3), X = B(4), Q = B(7), Z = B(8);
    float y = L.y, st = E.z, gap = 0., worn = .25 + .75 * fract(sd * 43.), lamp = uLights * (1. - bit(16.)), film_ = F.w * (.8 + .4 * fract(sd * 41.));
    bool old = st < 1.5, coach = st > 3.5 && st < 4.5, lorry = st > 4.5;
    a = vB.rgb;
    coat = .8;
    float w1 = L.x * .55 + y * .9 + 2.6, u = c == 1 ? 6. : c == 2 ? -6. : L.x, w2 = y - 1. - .5 * sin(u * .42 + sd * 9.) - .06 * (6. - u);
    if (old) {
      a = mix(vK.rgb, a, cov(Q.w - y, fd.y));   // cream over red
      a = mix(a, vK.rgb, .95 * max(line(y - Q.w - .10, .022, fd.y), line(y - 2.52, .02, fd.y)));
      coat = .45;
    } else if (st < 2.5) {
      a = mix(a, vK.rgb, cov(y - Q.w - .06 * sin(L.x * .4), fd.y) * step(.5, vS.y));
      coat = .9;
    } else if (st < 3.5) {
      float k = c == 0 || c == 2 ? cov(w1, fw) : 0.;
      a = mix(a, vec3(.60, .64, .66), k * .9);
      a = mix(a, vec3(.02, .30, .42), c == 0 ? line(w1 - .12, .06, fw) : 0.);
      a = mix(a, vec3(.022), cov(y - .52, fd.y) * (c < 3 ? 1. : 0.));
      coat = 1.;
    } else if (coach) {
      vec3 h1_ = .45 + .45 * cos(6.283 * (sd * 3. + vec3(.0, .33, .67)));
      a = mix(a, h1_ * h1_, cov(-w2 - .32 - .025 * (6. - u), fw) * .95);
      a = mix(a, vS.y > .5 ? vK.rgb : vec3(.68), cov(abs(w2 + .1) - .09 - .01 * (6. - u), fw));
      coat = 1.;
    }
    float dw = min(length(L.xy - uT[0].xz), length(L.xy - uT[0].yz));
    see = (uSkyCol * .014 + uSunCol * max(uSun.y, 0.) * .003) * film_;
    vec3 inside = (old ? vec3(1., .97, .80) : coach ? vec3(.62, .55, 1.) * .2 : vec3(.90, .98, 1.)) * lamp * .34 * mix(film_, 1., .3) * (lorry ? 0. : 1.);
    float rowk = .55 + .45 * step(.4, h11(floor(L.x / .82) + sd * 91.)), bd = 9.;
    vec2 bp = vec2(0.), bh = vec2(1.);
    if (c == 0) {
      if (!(lorry && L.x < 2.)) {
        if (uLod > .5 && dw < uT[0].w) discard;
        ao *= mix(1., .25, (1. - step(.5, uLod)) * cov(dw - uT[0].w, fw));
      }
      bool kerb_ = L.z < 0. && !lorry;
      if (lorry) {
        float q = max(max(L.x - E.x - (2.1 - y) * .16, E.y - L.x), max(W.x - y, y - W.y));
        pane = cov(q, fw);
        a = mix(a, vec3(.015), cov(q - .035, fw));
        gap = line(max(bx(L.xy, vec2(2.62, 1.46), vec2(.74, .80), .08), uT[0].w + .04 - dw), .005, fw);
      } else {
        float d1 = abs(L.x - D.x) - D.y, d2 = D.w > 0. ? abs(L.x - D.z) - D.w : 1e3, door_ = kerb_ ? max(min(d1, d2), max(y - F.x, (old ? .42 : .40) - y)) : 1e3;
        float f = fract((E.x - L.x) / W.z) * W.z, g = max(max(W.w - min(f, W.z - f), max(L.x - E.x, E.y - L.x)), max(W.x - y, y - W.y));
        g = max(g, .07 - door_);
        if (L.z > 0.) g = min(g, max(max(L.x - uT[1].x + .52 + Z.y * smoothstep(1., 3.1, y), E.x + .10 - L.x), max(max(W.x - .22, 1.18) - y, y - W.y)));
        float leaf = abs(abs(L.x - (d1 < 0. ? D.x : D.z)) - (d1 < 0. ? D.y : D.w) * .5);
        if (door_ < 0.) g = max(leaf - (d1 < 0. ? D.y : D.w) * .5 + .045, max(.74 - y, y - F.x + .10));
        float band = max(max(L.x - E.x - .06, E.y - .06 - L.x), max(W.x - .05 - y, y - W.y - .05));
        a = mix(a, old ? vec3(.36) : vec3(.008), max(old ? cov(g - .035, fw) : cov(band, fw), door_ < 0. ? 1. : 0.));
        pane = cov(g, fw);
        gap = kerb_ ? line(door_ - .01, .008, fw) : 0.;
        see = see * rowk + horizon * film_ * film_ * .2 * smoothstep(W.x, W.y, y) * rowk + inside * mix(rowk * .5, 1., smoothstep(W.x + .1, W.y, y));
        if (y < W.x) {
          gap += line(y - Z.z, .006, fd.y) * .8;
          float wide = coach ? 3.6 : 2.4, h = coach ? .44 : .26, yc = coach ? 1.52 : old ? 1.20 : Q.w + .16, xc = !coach ? -1.9 : kerb_ && D.w > 0. ? D.z - D.w - 2. : -.4;
          ip = vec2(side * (L.x - xc) / wide + .5, (y - yc) / h + .5);
          ic = coach ? vec4(sd < .5 ? 0. : 8., 9., 8., 1.) : old ? vec4(0., 2., 8., 1.) : vec4(st < 2.5 ? 0. : 8., 8., 8., 1.);
          il = fw * 250.;
          inkC = dot(a, vec3(1.)) > .9 ? vec3(.02, .04, .16) : vec3(.74);
        }
        if (!old && !coach && kerb_) { bp = vec2(-(L.x - E.x + .70), y - W.y + .145); bh = vec2(.62, .09); bd = 0.; }
        e = vec3(1., .42, .03) * .9 * uLights * bit(8.) * cov(bx(vec2(fract(L.x / 2.3 + .2) * 2.3 - 1.15, y), vec2(0., uT[1].z + .22), vec2(.05, .018), .01), fw);
      }
    } else if (c == 1) {
      float g = bx(L.zy, vec2(0., (X.x + X.y) * .5), vec2(X.z, (X.y - X.x) * .5), .10);
      pane = cov(g, fw);
      a = mix(a, vec3(.010), cov(g - (old || lorry ? .03 : .10), fw));
      see = (see * 1.5 + horizon * .02 + inside * .6) * (1. - .6 * smoothstep(X.y - .22, X.y - .12, y));
      lp = vec2(az, y) - B(5).xy;
      lh = B(5).zw;
      ld = bx(lp, vec2(0.), lh, .05);
      lk = cov(ld, fw);
      if (y < X.x) {
        a = mix(a, old ? vec3(.40) : vec3(.02), cov(ld - .022, fw) * .9);
        float gr = old || lorry ? bx(L.zy, vec2(0., lorry ? 1.12 : .86), vec2(lorry ? .78 : .46, lorry ? .10 : .17), .03) : bx(L.zy, vec2(0., .46), vec2(.60, .055), .03);
        a = mix(a, mix(vec3(.010), old ? vec3(.30, .28, .22) : vec3(.05), cov(abs(fract(y / .045) - .5) - .26, fd.y / .045)), cov(gr, fw));
        if (lorry) a = mix(a, vec3(.035), cov(y - .70, fd.y) * .9);
        gap = line(y - (lorry ? 1.30 : old ? 1.26 : .60), .005, fd.y);
      }
      if (Z.w > .1) { bp = vec2(-L.z, y - X.w); bh = vec2(Z.w, .105); bd = 0.; }
    } else if (c == 2) {
      float g = bx(L.zy, vec2(0., (Q.x + Q.y) * .5), vec2(Q.z, (Q.y - Q.x) * .5), .08);
      if (!lorry) {
        pane = cov(g, fw);
        a = mix(a, vec3(.010), cov(g - (old ? .03 : .10), fw));
        lp = (vec2(az, y) - B(6).xy).yx;
        lh = B(6).wz;
        ld = bx(lp, vec2(0.), lh, .03);
        lk = cov(ld, fw);
        lr = 1.;
        float lv = cov(bx(L.zy, vec2(0., .5 * (Q.x + .72) - .10), vec2(old ? .55 : .74, .20), .02), fw);
        a *= 1. - .85 * lv * cov(.24 - abs(fract(y / .05) - .5), fd.y / .05);
        gap = line(bx(L.zy, vec2(0., .5 * (Q.x + .72) - .06), vec2(.88, .5 * (Q.x - .72) - .10), .05), .006, fw);
        if (Z.w > .1 && !old) { bp = vec2(L.z, y - Q.y + .13); bh = vec2(.40, .09); bd = 0.; }
      }
      see = see * .6 + inside * .5;
    } else {
      a = mix(a, vec3(.5), c == 3 ? (old || lorry ? .2 : .6) : 0.) * (.8 + .3 * nz.g);
      a *= 1. - .35 * near_ * (c == 4 && abs(vO.y) < .5 && abs(vO.x) < .5 ? smoothstep(.12, .18, abs(fract(L.x / .24) - .5)) * smoothstep(.36, .24, abs(fract(L.x / .24) - .5)) : 0.);
      coat = .4;
    }
    // boards: amber letters on black, or paint with a lamp over it
    if (bd < 1. && abs(bp.x) < bh.x + .03 && abs(bp.y) < bh.y + .02) {
      float row = floor(fract(sd * 37.) * 3.99);
      ip = bp / bh * .5 + .5;
      ic = vec4(mod(row, 2.) * 8., 6. + floor(row / 2.), 8., 1.);
      il = fw * 340.;
      pane = 0.;
      a = old ? vec3(.70, .66, .52) : vec3(.008);
      e = old ? a * lamp * .5 : vec3(0.);
      inkC = old ? vec3(.03, .04, .18) : a;
      inkE = old ? -e * .9 : vec3(1., .42, .05) * 2.6 * (1. - bit(16.));
    }
    float film = clamp((smoothstep(.95, .30, y) * .6 + exp(-dw * dw * 5.) * .5 * smoothstep(1.2, .4, y) + (c == 2 ? .30 * smoothstep(2.2, .6, y) : 0.)) * worn * (.5 + nz.g), 0., .7);
    a = mix(a, vec3(.13, .115, .095), c == 3 ? 0. : film * .6);
    coat *= 1. - film * .7;
    gap = min(gap, 1.) * near_ * (1. - pane);
    a *= 1. - .9 * gap;
    coat *= 1. - gap;
  } else
`;
const BIKE = `
  if (m == 9) {   // cloth
    ro = .9;
    f0 = .025;
    a = vC * (.82 + .36 * nz.r);
    ao = mix(.45, 1., smoothstep(.2, 1.1, L.y)) * mix(.55, 1., smoothstep(-.8, .4, N.y));
    N = normalize(N + (nz.rgb - .5) * .38 * smoothstep(22., 6., d));
    if (vS.y > .5 && vS.y < 1.5 && vC.r > .7 && vC.b < .1 && L.y > .9 && L.y < 1.36) {   // the vest of the motorbike taxi
      a = mix(a, vec3(.70, .72, .55), line(L.y - 1.03, .02, fw) * .9);
      a = mix(a, vec3(.72), cov(bx(L.zy, vec2(0., 1.175), vec2(.12, .075), .01), fw) * step(vO.x, -.2));
      float g = (L.z + .10) / .10;
      ip = vec2(fract(g), vO.x < -.2 && g > 0. && g < 2. ? (L.y - 1.11) / .13 : -1.);
      ic = vec4(floor(fract(vS.w * (g < 1. ? 173. : 57.)) * 9.99), 0., 1., 1.);
      il = fw * 600.;
      inkC = vec3(.05, .05, .25);
    } else if (vS.y > .5 && vC.g < .45 && vC.r + vC.g > .25 && L.y > .9 && L.y < 1.3) a = mix(a, vec3(.70), line(L.y - 1.06, .014, fw) * .8);
  } else if (m == 10) {
    ro = .55;
    f0 = .03;
    a = vC * mix(.75, 1.45, fract(sd * 57.));
    ao *= mix(.6, 1., smoothstep(-.6, .3, N.y));
  } else if (m == 16) {   // helmet
    float k = fract(sd * 83.);
    a = mix(vC, k < .2 ? vec3(.7) : vec3(.02), k < .45 ? line(L.z + (k - .2) * .06, .016, fw) : 0.);
    coat = 1.;
    ao = mix(.6, 1., smoothstep(-.7, .2, N.y));
  } else if (m == 5 && uLod > .5) {   // look through between the spokes
    bool wire = vC.r < .5;
    float n = wire ? 5.0929 : .7958, sp = cov((abs(fract((atan(vW.y, vW.x) - vB.w) * n + .5) - .5) / n - (wire ? .010 : .11)) * rl, frl);
    if (max(sp, max(cov(rl - .26, frl), cov(.90 - rl, frl))) < .35 + .3 * (ign() - .5)) discard;
    a = wire ? vec3(.55) : fract(sd * 13.) < .55 ? vec3(.035) : vec3(.36);
    me = .8;
    ro = .3;
    ao = 1.;
  } else if (m == 2 && vC.r > .99) {   // screen of a tuk-tuk: clear but for its rubber
    if (vW.y < .84 && min(1. - abs(vW.x), min(vW.y, 1. - vW.y) * 2.) > .05) discard;
    a = vec3(.015);
    coat = 1.;
  } else if (m == 2) {   // visor, half of them with a mask behind it
    vec3 q = L - (vC - vec3(.5, .25, .5)) * 4.;
    float k = fract(sd * 47.);
    a = vec3(.27, .15, .085) * mix(.75, 1.45, fract(sd * 57.)) * smoothstep(.06, .05, q.y);
    if (fract(sd * 31.) < .5 && q.y < -.012) a = fract(sd * 67.) < .5 ? vec3(.035) : vec3(.45, .52, .58);
    a = mix(vec3(.011), a, k < .4 ? .80 : k < .7 ? .35 : .06);
    coat = 1.;
    ro = .4;
  } else
`;
const MAIN = `
void main() {
  // everything that needs its neighbours, first
  vec3 L = vL, fd = fwidth(vL) + 1e-5, N = normalize(vN), G, V = uCam - vP;
  vec2 dW = fwidth(vW);
  float rl = length(vW), frl = fwidth(rl) + 1e-4;
  float sd = vS.w, fw = max(max(fd.x, fd.y), fd.z), fs = dW.x + fd.y, az = abs(L.z), side = L.z > 0. ? 1. : -1., d = length(V);
  vec4 nz = texture2D(tNoise, L.xy * vec2(.5, .7) + L.z * .6 + sd * 3.);
  V /= d;
  N = normalize(N + V * max(.03 - dot(N, V), 0.));
  G = N;
  int m = int(vK.w + .5);
  vec3 vl = normalize(vE - L), paint = vC.b > .75 ? vK.rgb : vB.rgb;
  float near_ = smoothstep(60., 22., d), h = max(L.y, .03);
  bool code = vC.r > .99 && vC.g > .99;
  // what the branches choose: the ground, its own light, a pane and what is seen in it, a lamp, a line of lettering
  vec3 a = vC, e = vec3(0.), see = vec3(0.), inkC = vec3(-1.), inkE = vec3(0.), horizon = uSkyCol * .30 + uSunCol * max(uSun.y, 0.) * .02;
  float ro = .5, me = 0., f0 = .04, ao = mix(.40, 1., smoothstep(.0, .75, L.y)) * mix(.55, 1., smoothstep(-.9, .1, N.y)), coat = 0., pane = 0.;
  float lk = 0., lr = 0., ld = 0., il = 1.;
  vec2 lp = vec2(0.), lh = vec2(1.), ip = vec2(-1.);
  vec4 ic = vec4(0.);
#ifdef CARS
  bool cab = vS.x > .5 && vS.x < 1.5 && uT[1].x > 2.29 && uT[1].x < 2.32 && uT[15].y < .5;
  CAR_
#endif
#ifdef BIGS
  BIG_
#endif
#ifdef BIKES
  BIKE_
#endif
  if (m == 2) {
    a = vec3(.015);
    coat = 1.;
  } else if (m == 3) {
    ro = .55;
    f0 = .03;
    a = mix(vC * (1. + .5 * nz.b), vec3(.07, .064, .056), .35 * smoothstep(.6, .1, L.y));
  } else if (m == 4) {
    ro = .88;
    f0 = .02;
    a = mix(vec3(.022), vec3(.062, .056, .048), .45 * nz.g) * (1. - .35 * line(vW.x - .86, .01, dW.x));
    ao *= mix(.55, 1., smoothstep(-.1, .1, L.y));
  } else if (m == 5 || m == 12) {
    if (m == 12 && rl > 1.) discard;
    float k = m == 12 ? 1. / vC.r : 1., l = rl * k, w = frl * k, pick = fract(sd * 13.7);
#ifdef BIGS
    float n = 1.5915, hw = .26;
    vec3 al = fract(sd * 29.) > .5 ? vec3(.33) : vec3(.42, .36, .26);
#else
    float n = pick < .34 ? .7958 : pick < .6 ? 1.5915 : pick < .82 ? 1.1141 : .7958, hw = pick < .34 ? .15 : pick < .6 ? .07 : pick < .82 ? .09 : .13;
    vec3 al = fract(sd * 29.) > .80 ? vec3(.06) : fract(sd * 29.) > .55 ? vec3(.24) : vec3(.50);
#endif
    float sp = max(cov(abs(fract((atan(vW.y, vW.x) - vB.w) * n + .5) - .5) / n * l - hw, w), max(cov(l - .24, w), cov(.88 - l, w)));
    float disc = cov(l - .66, w) * cov(.26 - l, w), tyre = step(1., l);
    a = mix(mix(vec3(.010), vec3(.18), disc), al * (1. - .4 * smoothstep(.94, .99, l)), sp);
    me = mix(disc * .8, .85, sp);
    ro = mix(.45, .30, sp);
    ao *= mix(.30 + .25 * disc, 1., sp);
    a = mix(a, vec3(.055, .048, .04), .30 * fract(sd * 5.3));
    if (m == 12) { a = mix(a, vec3(.03), tyre); me *= 1. - tyre; ro = mix(ro, .9, tyre); }
  } else if (m == 6) {
    a = mix(vec3(.55), vec3(.22), smoothstep(.88, .98, max(abs(vW.x), abs(vW.y))));
    me = .8;
    ro = .25;
    coat = 1.;
    e = (exp(-rl * rl * 5.) * 11. + .9) * bit(8.) * mix(.30, 1., uNight) * (sd < .62 ? vec3(.86, .94, 1.) : vec3(1., .80, .50));
    e += vec3(1., .40, .03) * smoothstep(.65, .9, abs(vW.x)) * 3. * wink;
  } else if (m == 7) {
    float ring = smoothstep(.35, .8, max(abs(vW.x), abs(vW.y)));
    a = vec3(.30, .008, .006);
    ro = .2;
    coat = 1.;
    e = vec3(1., .03, .012) * (bit(8.) * (.45 + ring) + bit(1.) * 5. * (1. - .4 * ring));
    e = mix(e, vec3(1., .40, .02) * 4., smoothstep(.1, .5, abs(vW.x)) * wink);
  } else if (m == 8) {
    a = vC.r > .55 ? vec3(.76, .77, .78) : vC * 1.5;
    me = 1.;
    ro = .22;
    ao = max(ao, .7);
  } else if (m == 11) {
    ip = vW.x > 1.5 ? vW - vec2(2., 0.) : vW;
    ic = vW.x > 1.5 ? vec4(0., 14., 4., 1.) : vec4(8., 2., 8., 1.);
    il = max(dW.x * 400., dW.y * 64.);
    a = vec3(.80, .56, .05);
    ro = .3;
    coat = 1.;
    e = vec3(1., .66, .16) * (.12 + 1.9 * uNight) * (1. - bit(16.));
    inkC = vec3(.03, .02, .02);
    inkE = -e * .95;
  } else if (m == 13) {
    ro = .42;
    a = (vC.b > .99 && vC.r < .01 && vC.g < .01 ? vK.rgb : vC) * (.8 + .35 * nz.g);
  } else if (m == 15) {
    a = vec3(.6);
    e = (sd < .3 ? vec3(.05, .35, 1.) : sd < .55 ? vec3(1., .08, .55) : sd < .8 ? vec3(.10, 1., .35) : vec3(.6, .15, 1.)) * uLights * (3.2 + 1.2 * sin(uTime * 3. + sd * 40. + L.x * 4.));
  } else if (m == 18) {
    ip = vW;
    ic = vec4(0., 0., 16., 16.);
    il = max(dW.x, dW.y) * 1024.;
    a = code ? paint : vC;
    inkC = dot(vC, vec3(1.)) > 1.2 ? vec3(.03, .03, .05) : vec3(.8);
    ro = .35;
    coat = .6;
  } else if (m == 19) {
    a = mix(code ? paint : vC, vec3(.10, .088, .072), .22 * smoothstep(.75, .2, L.y));
    coat = 1.;
  } else if (m == 20) {
    me = 1. - smoothstep(.86, .97, max(abs(vW.x), abs(vW.y)));
    a = mix(vec3(.02), vec3(.62, .66, .70), me);
    ro = .03;
  } else if (m == 21) {   // plate: two letters behind a figure, four figures
    float qx = vW.x * 7.6 - .3, i = floor(qx), k = h11(i * 7.3 + sd * 977.);
    ip = vec2(qx - i, i >= 0. && i < 7. && abs(i - 3.) > .1 ? (vW.y - .30) / .62 : -1.);
    ic = i < .5 || i > 2.5 ? vec4(floor(k * 9.99), 0., 1., 1.) : k < .3 ? vec4(10. + floor(k * 19.9), 0., 1., 1.) : vec4(floor((k - .3) * 22.8), 1., 1., 1.);
    il = max(dW.x * 486., dW.y * 103.);
    a = vec3(.72);
    inkC = vec3(.02);
#ifdef CARS
    if (cab) a = vec3(.72, .46, .02);
    if (uT[15].y > .5) inkC = vec3(.01, .16, .05);
#endif
    ro = .4;
    e = a * .4 * uLights * bit(8.) * step(L.x, 0.);
  } else if (m > 21 || m == 17) {
    ro = .8;
    a = vC * (.8 + .4 * nz.g);
  }
  // ---- lettering ----
  float t = ip.x > 0. && ip.x < 1. && ip.y > 0. && ip.y < 1. ? 1. : 0.;
  t *= textureLod(tInk, vec2(ic.x, 16. - ic.y - ic.w) / 16. + clamp(ip, 0., 1.) * ic.zw / 16., max(log2(max(il, .01)) - .3, 0.)).r;
  a = mix(a, inkC.r < 0. ? a : inkC, t);
#ifndef BIKES
  // ---- head and tail lamps let into the body ----
  {
    vec2 q = lp / lh;
    vec3 beam = sd < .62 ? vec3(.86, .94, 1.) : vec3(1., .80, .50);
    float R = min(lh.y * .75, .08), r0 = length(lp + vec2(lh.x * .15, 0.)), r1 = length(lp - vec2(lh.x * .5, 0.));
    vec3 ha = mix(mix(vec3(.30), vec3(.70), cov(r0 - R, fs)), vec3(.62, .22, .02), cov(r1 - R * .75, fs) * .6);
    vec3 he = beam * (exp(-r0 * r0 / (R * R * .3)) * 14. + cov(r0 - R, fs) * .7 + .06) * bit(8.) * mix(.35, 1., uNight);
    he += beam * .8 * line(q.y + .75, .08, fs / lh.y) * step(uT[15].x, 9.) * bit(8.) + vec3(1., .40, .02) * (cov(r1 - R * .75, fs) * 4.5 + .25) * wink;
    float clear_ = cov((abs(q.y + .30) - .15) * lh.y, fs) * step(q.x, .15);
    vec3 ta = mix(vec3(.24, .006, .005), vec3(.48), clear_);
    vec3 te = vec3(1., .028, .012) * (1. - clear_) * (bit(8.) * (.28 + 2.1 * smoothstep(-.012, -.022, ld) * smoothstep(-.050, -.036, ld)) + bit(1.) * (1.2 + 5. * exp(-dot(q, q) * 1.6)));
    te = mix(te, vec3(1., .38, .02) * 4.2, clear_ * .9 * wink);
    a = mix(a, mix(ha, ta, lr), lk);
    e = mix(e, mix(he, te, lr), lk);
    me = mix(me, .85 * (1. - lr), lk);
    ro = mix(ro, .25, lk);
    ao = mix(ao, 1., lk);
    coat = mix(coat, 1., lk);
    pane *= 1. - lk;
  }
#endif
  // ---- light, once for everything ----
  e = mix(e, see, pane) + inkE * t;
  a *= 1. - pane;
  me *= 1. - pane;
  coat = mix(coat, 1., pane);
  ao = mix(ao, 1., pane);
  float dry = 1. - uWet * step(coat, .5);
  a *= .65 + .35 * dry;
  ro = mix(min(ro, .35), ro, max(dry, .2));
  N = normalize(N + V * max(.03 - dot(N, V), 0.));
  vec3 R = reflect(-V, N), grey = uSkyCol * .15 + uGndCol * .17 + uSunCol * max(uSun.y, 0.) * .035, sun = vec3(0.), H = normalize(V + uSun);
  // the street in paint and glass: fronts along both sides, shops at their foot, asphalt below
  float mr = coat > .1 ? .03 : ro, rz = R.x * vF.y + R.z * vF.x, rx = R.x * vF.x - R.z * vF.y, far = 13. / max(abs(rz), .06), ry = vP.y + R.y * far, soft = .5 + mr * 14. + far * .06;
  float hs = h11(floor((dot(vP.xz, vec2(vF.x, -vF.y)) + rx * far) / 8.3) * 1.73 + (rz > 0. ? 31. : -31.)), top_ = vP.y > 6. ? 9. : 8. + 7. * hs + 40. * step(.86, hs);
  float shop = smoothstep(4.2 + soft, 3.2 - soft * .4, ry), dn = h / max(-R.y, .015);
  vec3 refl = envMap(vec3(R.x, max(R.y, .015), R.z), mr);
  vec3 wall = grey * mix(.62, 1.15, hs) * mix(1., .75, shop) + uNight * (shop * vec3(1., .72, .45) * (.10 + .55 * step(.45, hs)) + vec3(1., .72, .40) * .02);
  refl = mix(refl, wall, smoothstep(top_ + soft, top_ - soft, ry) * smoothstep(420., 160., far));
  vec3 near2 = localLight(vP, N);
  vec3 road = (uSkyCol * .30 + uSunCol * max(uSun.y, 0.) * .16) * .122 + uNight * vec3(1., .80, .55) * .075 + near2 * .11;
  refl = mix(refl, road * mix(.22, 1., smoothstep(.10, 1.3, dn)), smoothstep(.02 + mr * .2, -.03 - mr * .3, R.y));
  float nl = max(dot(N, uSun), 0.);
  if (dot(G, uSun) > 0. && uSunCol.r + uSunCol.b > 1e-4) sun = uSunCol * nl * shade1(vP, G) * cloudSh(vP.xz) * gVis;
  vec3 F0 = mix(vec3(f0), a, me), dif = a * (1. - me);
  vec3 c = dif * (sun + mix(uGndCol, uSkyCol, N.y * .5 + .5) * ao);
  c += dif * uNight * vec3(1., .68, .40) * (.115 * exp(-max(vP.y, 0.) / 6.) + .018) * ao * (.6 + .4 * N.y + .3 * (1. - abs(N.y))) *
       (.35 + 1.5 * smoothstep(.42, .72, textureLod(tNoise, vP.xz * .0061, 0.).g));
  c += (dif + F0 * .35) * near2 * ao;
  float nv = max(dot(N, V), 1e-3), nh = max(dot(N, H), 0.), vh = pow(1. - max(dot(V, H), 0.), 5.), fr = pow(1. - nv, 5.);
  float al2 = max(ro * ro, .0025), q1 = nh * nh * (al2 * al2 - 1.) + 1., q2 = nh * nh * (.000036 - 1.) + 1., gg = 1. / ((nv * .85 + .15) * (nl * .85 + .15) * 4. * PI);
  c += sun * min(al2 * al2 / (q1 * q1) * gg, 120.) * (F0 + (1. - F0) * vh) * (1. - pane);
  float lac = step(.01, coat), F = (.055 + .945 * fr) * coat;
  c += lac * step(.05, me) * mix(uGndCol * .5, uSkyCol, smoothstep(-.4, .7, R.y)) * F0 * ao * .75;
  vec3 Fe = F0 + (max(vec3(1. - ro), F0) - F0) * fr;
  c = (c + e * pane) * (1. - F) + refl * mix(Fe * ao * (1. - ro * .5), vec3(F * mix(ao, 1., .35) * 1.25), lac);
  c += sun * min(.000036 / (q2 * q2) * gg * 1.6, 160.) * (.045 + .955 * vh) * coat * mix(1., .05, pane);
  c += FLASH * uFlash * (dif * ao * (.20 + .14 * N.y + .60 * max(dot(N, uStrike), 0.)) + Fe * .30 * (1. - ro * .5));
  gl_FragColor = vec4(max(c + e * (1. - pane), 0.), 1.);
}
`;
export const SLIM = (o) =>
  HEAD +
  (o.cars ? SIX : '') +
  MAIN.replace('CAR_\n', () => (o.cars ? CAR : '') + '\n')
    .replace('BIG_\n', () => (o.bigs ? BIG : '') + '\n')
    .replace('BIKE_\n', () => (o.bikes ? BIKE : '') + '\n')
    .replace('int m = int(vK.w + .5);', 'int m = int(vK.w + .5);\n  float wink = step(.5, L.z > 0. ? bit(4.) : bit(2.)) * step(.5, fract(uTime * 1.45 + sd));');
