// Walls of the high city: condominiums, offices, malls, rooftop plant rooms. Each string is the body of one branch of building() in facade.js.
// Styles, colours and shapes are dealt out by js/massing.js; here every style is drawn, by day and by night.
// Shared words: u, v metres along and up the face, fw their size in pixels, wl the face's length, c bays and floors, i their number,
// gl share of glass, litw how much of the room behind is lit, lc its lamp colour, roomE what the lit room looks like (1 = evenly bright).
// lamps, rooms and mirror images, also used by the glass of the landmarks (lmshade.js)
export const ROOM_FN = `
// a yes or no per cell that settles to its average once the cells are smaller than a pixel
float some(float h, float p, float w) { return mix(step(h, p), p, smoothstep(.40, 1.2, w)); }
vec3 officeLamp(float r) {
  return r < .40   ? vec3(1., .90, .70)
         : r < .68 ? vec3(1., .78, .50)
         : r < .88 ? vec3(.88, .97, .90)
                   : vec3(.74, .89, 1.);
}
vec3 homeLamp(float r) {
  return r < .46    ? vec3(1., .62, .28)
         : r < .72  ? vec3(1., .78, .50)
         : r < .93  ? vec3(.86, .96, 1.)
         : r < .965 ? vec3(.42, .60, 1.)
         : r < .985 ? vec3(1., .40, .60)
                    : vec3(.50, 1., .74);
}
float limb(vec2 p, vec2 a, vec2 b, float r) {
  vec2 q = p - a, d = b - a;
  return length(q - d * clamp(dot(q, d) / dot(d, d), 0., 1.)) - r;
}
// A person as a flat picture: legs, arms, clothes. p metres from between the feet, n who, w a pixel in metres. Colour and coverage.
vec4 someone(vec2 p, float n, float w) {
  float a = h11(n * 91.), b = h11(n * 57.), step_ = .13 * h11(n * 23.), bend = step(.55, b);
  p *= mix(1.10, .96, a);
  p.x *= n < .5 ? -1. : 1.;
  float leg = min(limb(p, vec2(.075, .88), vec2(.06 + step_, .06), .058), limb(p, vec2(-.075, .88), vec2(-.06 - step_ * .5, .06), .058));
  float skirt = limb(vec2(p.x * mix(.80, .62, smoothstep(.95, .5, p.y)), p.y), vec2(0., .60), vec2(0., .9), .11), top = limb(vec2(p.x * .80, p.y), vec2(0., .98), vec2(0., 1.33), .125);
  float arm = min(limb(p, vec2(.185, 1.36), vec2(.225, 1.10), .042), limb(p, vec2(.225, 1.10), mix(vec2(.22, .84), vec2(.07, 1.16), bend), .035));
  arm = min(arm, min(limb(p, vec2(-.185, 1.36), vec2(-.235, 1.10), .042), limb(p, vec2(-.235, 1.10), vec2(-.22, .84), .035)));
  float head = min(length((p - vec2(.01, 1.60)) * vec2(1.18, 1.)) - .108, limb(p, vec2(0., 1.42), vec2(0., 1.54), .048));
  bool dress = a > .62;
  vec3 shirt = b < .35 ? vec3(.62, .62, .60) : b < .55 ? vec3(.05, .055, .07) : b < .75 ? vec3(.16, .22, .32) : b < .88 ? vec3(.40, .30, .22) : vec3(.38, .10, .10);
  vec3 low = dress ? shirt * .6 : mix(vec3(.05, .05, .06), vec3(.14, .16, .21), step(.5, a * 1.6)), skin = vec3(.40, .25, .17);
  float d = min(min(leg, top), min(arm, head));
  vec3 c = p.y < .5 && dress ? skin : low;
  if (dress) d = min(d, skirt);
  if (top < .004 && p.y > .92) c = shirt;
  if (arm < .004 && p.y > .8) c = p.y > 1.12 && bend < .5 || b < .55 && p.y > .92 ? shirt * .85 : skin;
  if (head < .004) c = p.y > 1.625 || p.x < -.045 ? vec3(.035, .028, .025) : skin;
  if (leg < .004 && p.y < .07) c = vec3(.05);
  return vec4(c * (.55 + .45 * smoothstep(0., -.05, d)) * (.75 + .25 * p.y), smoothstep(w * .7, -w * .7, d));
}
// An office floor seen through its glass: rows of light panels, desks with screens, columns, the core wall behind.
// p metres along and up from the floor, d the view (along, up, in), head the ceiling's height, s which floor and tenant.
vec3 officeRoom(vec2 p, vec3 d, float head, float s) {
  d.z = max(d.z, .05);
  float tw = (6. + 6. * h11(s * 3.1)) / d.z, w = .0016 * length(uCam - vP), look = h11(s * 9.7);
  vec3 c, h;
  float tc = (head - p.y) / max(d.y, 1e-3), tf = p.y / max(-d.y, 1e-3);
  if (d.y > 0. && tc < tw) {  // ceiling: square panels, long strips or continuous lines
    h = vec3(p, 0.) + d * tc;
    vec2 g = look < .4 ? vec2(2.4, 2.4) : look < .75 ? vec2(2.4, 1.6) : vec2(9., 2.2);
    float l = pulse(h.x / g.x, .12, look < .4 ? .42 : look < .75 ? .74 : .97, w / g.x) * pulse(h.z / g.y, .40, look < .4 ? .72 : .58, w * 2. / g.y);
    c = vec3(.36 + 2.5 * l) * (1. - .15 * pulse(h.x / 1.2, 0., .02, w / 1.2));
  } else if (d.y <= 0. && tf < tw) {
    float td = max(p.y - .74, 0.) / max(-d.y, 1e-3);
    h = vec3(p, 0.) + d * td;
    vec2 g = vec2(mix(3.2, 4.8, look), 3.1), q = vec2(h.x, h.z - .9) / g, i = floor(q), f = q - i;
    float n = h21(i + s * 17.), e = w / g.x,
          desk = step(.24, n) * step(.75, p.y) * step(0., q.y) * smoothstep(.10 - e, .10 + e, f.x) * smoothstep(.90 + e, .90 - e, f.x) * smoothstep(.22 - e, .22 + e, f.y) * smoothstep(.70 + e, .70 - e, f.y);
    vec3 top = mix(vec3(.62, .60, .56), vec3(.46, .34, .22), step(.6, h11(s * 13.)));
    float seat = floor(f.x * 4.), on = step(.45, h11(seat * 3.1 + n * 91.)), scr = pulse(f.x * 4., .22, .80, w * 4. / g.x) * smoothstep(.42 - e, .42 + e, f.y) * smoothstep(.52 + e, .52 - e, f.y);
    top = mix(top, mix(vec3(.03), vec3(.45, .75, 1.15), on), scr);
    h = vec3(p, 0.) + d * tf;
    c = mix(vec3(.17, .175, .185), vec3(.26, .22, .17), step(.5, h11(s * 5.))) * (.85 + .3 * h21(floor(h.xz / 1.2)));
    c *= 1. - .45 * step(.24, h21(floor(vec2(h.x, h.z - .9) / g) + s * 17.)) * step(.9, h.z);  // shade under the desks
    c = mix(c, top, desk);
  } else {
    h = vec3(p, 0.) + d * tw;
    float q = h11(floor(h.x / 3.3) + s * 40.), door = pulse(h.x / 3.3, .1, .36, w / 3.3) * step(h.y, 2.2) * step(.5, q);
    c = mix(vec3(.62), .5 + .5 * cos(6.283 * (vec3(0., .1, .2) + q)), .30 * step(.7, q)) * (.55 + .5 * h.y / head) * mix(1., .45, door);
  }
  c *= exp(-h.z * .05);
  float x = p.x + d.x * 1.3 / d.z;  // columns a step behind the glass
  c = mix(c, vec3(.52, .51, .49), pulse(x / 8.4, 0., .09, w / 8.4));
  if (w < .30) {
    vec2 a = p + d.xy * 2.2 / d.z;
    float i = floor(a.x / 2.6), n = h11(i * 7.3 + s * 31.);
    if (n > .86 && a.y < 2.) {
      vec4 q = someone(vec2(a.x - (i + .5) * 2.6, a.y), fract(n * 61.7), w);
      c = mix(c, q.rgb, q.a);
    }
  }
  return c;
}
// Light along one floor: zones fully lit, dimmed, or dark with the lamps next door spilling in. x in zones, who the floor, w a pixel in zones.
float zones(float x, float who, float w) {
  float i = floor(x), f = x - i;
  vec2 l = vec2(h21(vec2(i, who)), h21(vec2(i + (f < .5 ? -1. : 1.), who)));
  l = mix(.80 + .35 * fract(l * 57.), mix(vec2(0.), vec2(.40), step(.20, l)), step(l, vec2(.35)));
  return mix(max(l.x, l.y * .55 * exp(-min(f, 1. - f) * 6.)), .67, smoothstep(.4, 1.2, w));
}
// Glass also mirrors the towers across the street: a skyline standing 90 and 260 m away, sampled where the reflected ray gets there.
vec3 mirrorCity(vec3 P, vec3 R, vec3 sky, float dist) {
  float a = smoothstep(2200., 700., dist) * smoothstep(-.35, -.05, R.y);
  // below the horizon it sees streets and roofs: darker than the plain bounce light, and after dark a scatter of lamps
  if (R.y < .02) sky = mix(sky, sky * vec3(.62, .66, .72) + uSkyCol * .05, smoothstep(.02, -.10, R.y));
  if (R.y > .75 || a <= 0.) return R.y < .10 ? mix(sky, uSkyCol * .15, .5 * smoothstep(.10, -.02, R.y)) : sky;
  vec3 c = sky;
  float l = 1. / max(length(R.xz), .2);
  for (int j = 0; j < 2; j++) {
    float t = j == 0 ? 260. : 90., g = j == 0 ? 46. : 27.;
    vec3 q = P + R * t * l;
    vec2 i = floor(q.xz / g);
    float r = h21(i + 3.7), h = r * r * (j == 0 ? 190. : 120.);
    if (q.y > h || q.y < 0.) continue;
    float x = (q.x + q.z) / 3.1, e = max(fwidth(q.y) / 3.6, .003), ex = max(fwidth(x), .003), z = h11(r * 57.);
    float w = pulse(q.y / 3.6, .3, .85, e) * pulse(x, .14, .82, ex);
    vec3 wall = mix(vec3(.42, .39, .34), vec3(.16, .19, .22), step(.6, z)) * (uSkyCol * .34 + uSunCol * .16 * step(.5, fract(z * 7.)));
    c = mix(wall * (1. - .5 * w), sky, j == 0 ? .35 : .12) +
        uNight * w * step(.89, h21(floor(vec2(x, q.y / 3.6)) + r)) * smoothstep(.40, .08, max(e, ex)) * vec3(.095, .070, .042);
  }
  return mix(sky, c, a);
}
`;
export const HIGH_FN = `${ROOM_FN}
// Light and dark patches never smaller than a pixel and a half, 1 on average. c in windows, w a pixel in windows.
float glitter(vec2 c, float w, float s) {
  float l = max(log2(w * 1.5), 0.), i = floor(l);
  float a = h21(floor(c / exp2(i)) + s + i * 17.), b = h21(floor(c / exp2(i + 1.)) + s + i * 17. + 17.);
  a = mix(a * a * a, b * b * b, l - i);
  return .30 + 2.8 * a;
}
// A shop or a lobby at street level. p metres across and up; goods 1: shelves and dressed figures, 0: a stone wall with a desk and planters.
vec3 shopRoom(vec2 p, vec3 d, float s, float goods) {
  d.z = max(d.z, .05);
  float deep = mix(9., 4. + 4. * h11(s * 3.7), goods), ty = d.y > 0. ? (4.2 - p.y) / max(d.y, 1e-3) : p.y / max(-d.y, 1e-3), tz = deep / d.z;
  vec3 h = vec3(p, 0.) + d * min(ty, tz);
  float w = .0016 * length(uCam - vP), far = exp(-max(h.z, 0.) * .05);
  vec3 c;
  if (ty < tz && d.y > 0.) {
    vec2 q = fract(h.xz / 1.8) - .5;
    c = vec3(.55 + 2.6 * smoothstep(.12 + w, .08, length(q)));
  } else if (ty < tz) c = vec3(.46, .43, .39) * (.8 + .3 * step(.5, h21(floor(h.xz / 1.2) + s)));
  else if (goods > .5) {  // bays of shelves or of clothes on rails, a lit panel above them
    float bay = floor(h.x / 1.3), what = h11(bay * 2.9 + s * 19.), rail = step(.55, what), high_ = mix(.42, 1.12, rail), wide = mix(.17, .10, rail);
    vec3 hue = mix(vec3(.66, .62, .56), .5 + .5 * cos(6.283 * (vec3(0., .12, .25) + h11(bay * 5.3 + s))), .28);
    float n = h21(vec2(floor(h.x / wide), floor(h.y / high_)) + s * 7.);
    c = hue * mix(.60, .22 + .80 * n, 1. - smoothstep(.3, 1.1, w / wide));
    c = mix(c, vec3(.88, .84, .78), pulse(h.y / high_, 0., mix(.13, .04, rail), w / high_));
    c *= 1. - .55 * pulse(h.x / 1.3, 0., .06, w / 1.3);
    vec3 panel = mix(vec3(.80, .76, .70), .5 + .4 * cos(6.283 * (vec3(0., .14, .3) + h11(s * 5.3))), .35) * 1.25;
    c = mix(c, panel, smoothstep(2.42 - w, 2.42 + w, h.y) * (1. - .4 * pulse(h.x / 2.6, 0., .02, w / 2.6)));
  } else {
    float pan = h11(floor(h.x / 1.6) * 3.1 + s);
    c = vec3(.86, .74, .58) * (.55 + .30 * pan) * (.6 + .5 * smoothstep(0., 4., h.y)) * (1. - .4 * pulse(h.x / 1.6, 0., .03, w / 1.6));
    c = mix(c, vec3(.20, .13, .08), step(h.y, 1.15) * step(.55, h11(floor(h.x / 7.) + s * 3.)));
  }
  c *= far;
  // two rows of people behind the glass, some of them only passing
  for (int j = 0; j < 2; j++) {
    float back = j == 0 ? 3.4 : 1.1, wide = j == 0 ? 2.3 : 1.7;
    vec2 a = p + d.xy * back / d.z;
    float i = floor(a.x / wide), n = h11(i * 7.3 + s * 31. + float(j) * 5.7);
    if (back > deep - .4 || n < mix(.72, .50, goods) || a.y > 2.) continue;
    vec4 q = someone(vec2(a.x - (i + .5 + (h11(n * 19.) - .5) * .5) * wide, a.y), fract(n * 61.7), w);
    c = mix(c, q.rgb, q.a);
  }
  return c;
}
// One flat: a window with curtains drawn to a varying degree, a lamp somewhere in the room. f 0..1 across and up.
vec3 homeRoom(vec2 f, vec3 d, float r, float near) {
  float open = h11(r * 57.) * 1.25, side = step(.5, h11(r * 13.)), x = mix(f.x, 1. - f.x, side);
  float cloth = smoothstep(open - .02, open + .02, x);
  vec2 lamp = vec2(h11(r * 83.), .25 + .6 * h11(r * 29.));
  vec2 q = f + d.xy / max(d.z, .3) * .5 - lamp;
  float glow = .35 + 1.5 * exp(-dot(q, q) * 7.);
  vec3 bare = vec3(1.05) * glow;
  vec3 veil = mix(vec3(1., .92, .80), .5 + .5 * cos(6.283 * (vec3(.02, .16, .30) + h11(r * 7.))), .45) *
              (.62 + .10 * sin(f.x * 70.) * near) * (.6 + .6 * glow);
  return mix(bare, veil, cloth);
}
// Follow the view through an opening to a wall set back by dep metres. m: metres from the opening's lower left corner, sz: its size.
// Returns the point on the back wall; inside = 0 where the ray meets floor, ceiling or a side instead.
vec2 setBack(vec2 m, vec3 d, float dep, vec2 sz, out float inside) {
  vec2 h = m + d.xy * dep / max(d.z, .06), e = smoothstep(vec2(-.02), vec2(.02), h) * smoothstep(sz + .02, sz - .02, h);
  inside = e.x * e.y;
  return h;
}
// Red beacons fade in and out, every tower at its own pace, some burn steadily. js/mod/rooftops.js uses the same sums for the lamps themselves.
float beat(float s) {
  float t = fract(uTime / mix(1.7, 3.6, fract(s * 37.3)) + s * 11.);
  return fract(s * 5.3) < .3 ? .7 : smoothstep(0., .16, t) * smoothstep(.62, .22, t);
}
// On one roof in three the plant stands in the light of a few lamps left on for the night shift. P in the world, s the tower's seed.
vec3 roofLamps(vec3 P, float s) {
  float a = h11(s * 233.);
  if (a > .36) return vec3(0.);
  vec2 q = P.xz / 11. + s * 5., f = fract(q) - .5;
  float pool = step(.42, h21(floor(q) + s * 7.)) * max(1. / (1. + 28. * dot(f, f)) - .125, 0.);
  return mix(vec3(1., .74, .44), vec3(.88, .96, 1.), step(.2, a)) * (.05 + .55 * pool) * max(uNight, uRain * .35);
}
// Two towers in five show their tops in the evening, one in six all night: warm lamps washing up the walls, or a thin line of
// light. y metres above the roof edge (negative).
vec3 crownLight(float y, vec3 body, float s, float u, float wl, vec2 fw) {
  float a = h11(s * 409.), b = h11(s * 83.);
  if (uNight < .02 || a > .16 + .24 * smoothstep(.3, .9, uLitP)) return vec3(0.);  // some are switched off when the offices empty
  if (a < .14 || a > .30) {
    float h = mix(7., 16., b), t = (y + h) / h;
    float lamps = mix(.55 + .6 * pow(.5 + .5 * cos(u * 6.283 / 4.), 2.), .8, smoothstep(.8, 2.5, fw.x));
    return body * mix(vec3(1., .66, .34), vec3(1., .88, .70), step(.6, b)) * step(0., t) * exp(-t * 2.4) * lamps * uNight * .40 / max(.45, max(body.r, body.g));
  }
  vec3 c = b < .55 ? vec3(1., .74, .44) : b < .80 ? vec3(.92, .96, 1.) : b < .90 ? vec3(.45, .90, .85) : vec3(1., .56, .24);
  return c * pulse((y + 1.5) / 400., 0., .4 / 400., fw.y / 400.) * uNight * 1.1;
}
`;

export const CONDO = `
    bool box = vT.x > .5;
    float sty = box ? vT.x : 1. + floor(h11(s * 71.3) * 5.99), rnd = vT.y, face = floor(N.x * 3.7 + N.z * 8.3 + .37);
    vec3 body = box ? rc * (1. - .30 * grime) * (.93 + .14 * sg.r) : wall;
    float top = H + (vS.w < 0. ? vS.w * .5 : 0.), fh = mix(3.0, 3.25, s2), mid = smoothstep(900., 350., dist), near = smoothstep(260., 120., dist);
    bool end = box && vI.z < 1.5 && L > W * mix(1.5, 2.6, s) || wl < 3.;  // the short ends of a slab are mostly blank
    float bw = sty > 5.5 ? mix(2.6, 3.4, s3) : mix(3.2, 4.3, s3), nb = max(1., floor(wl / bw + .5));
    bw = wl / nb;
    float ux = u + wl * .5, deck = box && vI.w < .5 && H > 45. ? 3. + floor(s2 * 5.) : 0.;  // parking floors
    vec2 c = vec2(ux / bw, v / fh), i = floor(c), f = c - i, w = fw / vec2(bw, fh);
    float flat_ = floor(i.x * .5), r = h21(vec2(i.x + face * 17., i.y) + rnd * 37.), rf = h21(vec2(flat_ + face * 7., i.y) + rnd * 91.);
    wr = r;
    vec3 shade = body * .30, dark = mix(body * .55, vec3(.23, .21, .20), step(.45, s3));
    float built = 0.;  // near by, the balconies are real (see walls() in js/mod/rooftops.js) and the painted ones make way
    float slab = pulse(c.y + .035, 0., .07, w.y), op = 0., rail = 0., solid = 0., win = 0., dep = 1.4;
    vec2 lo = vec2(.05, .07), hi = vec2(.95, .96);  // the balcony opening inside a bay
    float bay = h11(mod(i.x, max(2., floor(nb * .5))) * 1.7 + floor(s * 50.)), sym = min(i.x, nb - 1. - i.x);
    vec3 accent = mix(dark, body * vec3(.62, .50, .40), step(.5, s2));
    alb = body;
    if (sty < 1.5) {  // white, balcony and window bays in turn, a strip of colour between the flats
      float b2 = mod(sym + floor(s3 * 2.), 2.);
      op = b2;
      win = (1. - b2) * pulse(c.x, .16, .84, w.x) * pulse(c.y, .24, .84, w.y);
      alb = mix(alb, accent, (1. - b2) * pulse(c.y, .0, .24, w.y) * step(.4, s2) * .8);
      solid = step(.55, s);
    } else if (sty < 2.5) {  // deep balconies all along, slab edges like a stack of plates
      op = 1.;
      lo = vec2(mod(i.x, 2.) < .5 ? .05 : -.01, .09);
      hi = vec2(mod(i.x, 2.) < .5 ? 1.01 : .95, .97);
      solid = step(.6, s3);
      built = box ? smoothstep(640., 540., dist) : 0.;
      dep = mix(1.9, .30, built);
      slab = pulse(c.y + .05, 0., .12, w.y);
    } else if (sty < 3.5) {  // the nineties: paired windows under hoods, flat pilasters, a cornice every tenth floor
      float pil = pulse(c.x * .5 + .05, 0., .10, w.x * .5);
      float b2 = step(.68, bay);
      op = b2 * step(1.5, nb);
      lo = vec2(.12, .08);
      hi = vec2(.88, .84);
      solid = 1.;
      win = (1. - op) * (pulse(c.x, .14, .46, w.x) + pulse(c.x, .54, .86, w.x)) * pulse(c.y, .26, .80, w.y);
      float hood = pulse(c.y, .80, .88, w.y) * pulse(c.x, .10, .90, w.x);
      alb = mix(alb, body * 1.18, max(pil, hood * mid));
      alb = mix(alb, body * .62, pulse(c.y, .72, .80, w.y) * pulse(c.x, .10, .90, w.x) * mid * (1. - win) * .5);
      float cor = pulse(v / (fh * 10.) + .02, 0., .04, fw.y / (fh * 10.));
      alb = mix(alb, body * 1.2, cor);
      win *= 1. - pil;
      slab *= .4;
    } else if (sty < 4.5) {  // dark glass behind white frames that skip from bay to bay every two or three floors
      float n = 2. + floor(s2 * 2.), g = floor(i.y / n), sh = h21(vec2(g, face) + s * 9.), q = fract((i.x + floor(sh * 3.)) / 3.) * 3.;
      float fx = pulse((c.x + floor(sh * 3.)) / 3., 0., .05, w.x / 3.), fy = pulse(c.y / n, 0., .12 / n * 1.6, w.y / n);
      float fr = max(fx, fy);
      op = step(1.5, q);
      win = (1. - op) * pulse(c.x, .03, .97, w.x) * pulse(c.y, .08, .98, w.y);
      alb = mix(vec3(.10, .105, .11), body, fr);
      shade = vec3(.05);
      win *= 1. - fr;
      op *= 1. - fr;
      lo = vec2(.02, .08);
      hi = vec2(.98, .99);
      slab *= .2;
    } else if (sty < 5.5) {  // old block: an open corridor on one side, small windows with air conditioners on the other
      bool gal = !end && mod(face, 2.) < 1.;
      if (gal) {
        op = 1.;
        solid = 1.;
        lo = vec2(-.01, .05);
        hi = vec2(1.01, .90);
        dep = 1.7;
      } else
        win = pulse(c.x, .24, .76, w.x) * pulse(c.y, .32, .76, w.y);
      alb = body * (1. - .30 * smoothstep(.5, .75, st.g + .25 * sg.g));  // decades of rain
    } else if (sty < 6.5) {  // glass from floor to ceiling, thin white slabs, a dark joint between the flats
      float j = pulse(c.x * .5 + .03, 0., .06, w.x * .5);
      op = step(.62, bay);
      win = (1. - op) * pulse(c.x, .02, .98, w.x) * pulse(c.y, .06, .99, w.y);
      alb = mix(body, vec3(.06), j);
      win *= 1. - j;
      lo = vec2(.02, .06);
      hi = vec2(.98, .99);
    } else {  // slim and dark, some bays veiled by upright bars
      float veil = step(.5, h21(vec2(i.x, floor(i.y / 3.)) + s * 5.));
      float bar = pulse(ux / .28, 0., .45, fw.x / .28);
      win = pulse(c.x, .05, .95, w.x) * pulse(c.y, .08, .97, w.y) * (1. - veil * bar);
      alb = mix(body, body * 1.35, veil * bar);
    }
    if (end) {  // blank wall, a column of corridor windows, a band of colour
      float e = floor(nb * .5), on = 1. - min(abs(i.x - e), 1.);
      if (s2 < .5) on = max(on, step(sym, .5) * step(3., nb));
      op = 0.;
      win = on * pulse(c.x, .30, .70, w.x) * pulse(c.y, .24, .82, w.y);
      alb = mix(body, accent, step(.35, s3) * on * .85);
      alb *= 1. - .10 * pulse(c.y, 0., .035, w.y) * mid;
      slab *= .3;
    }
    vec2 sz = (hi - lo) * vec2(bw, fh), m = (f - lo) * vec2(bw, fh);
    float hole = op * pulse(c.x, lo.x, hi.x, w.x) * pulse(c.y, lo.y, hi.y, w.y), in_ = 0.;
    vec2 bk = setBack(m, dT, dep, sz, in_) / sz;
    float door = in_ * smoothstep(.09, .11, bk.x) * smoothstep(.91, .89, bk.x) * smoothstep(.0, .02, bk.y) * smoothstep(.84, .82, bk.y);
    if (hole > 0.) {
      vec3 rec = mix(body * .62, body * .5, in_) * (.50 + .5 * smoothstep(1.2, .0, f.y));
      rec = mix(rec, body * .34, (1. - in_) * step(1., bk.y));  // underside of the slab above
      if (near > 0. && sty != 5.) {  // what people keep out there: a condenser, plants, washing
        float junk = h11(r * 71.);
        vec2 q = bk * sz;
        float ac = step(.35, junk) * step(abs(q.x - .75), .42) * step(q.y, .62) * in_;
        rec = mix(rec, vec3(.62, .62, .59) * (.55 + .45 * step(.24, length(q - vec2(.75, .31)))), ac * near);
        // washing: whites, greys, faded blues, the odd dull red, each piece its own length
        float pc = floor(bk.x * 11.), hu = h11(pc + r * 9.), cl = step(.82, junk) * step(.40, bk.x) * step(bk.x, .80) *
                   step(bk.y, .78) * step(.74 - .30 * h11(pc * 3. + r), bk.y) * step(.12, fract(bk.x * 11.));
        rec = mix(rec, hu < .4 ? vec3(.62) : hu < .6 ? vec3(.12, .13, .15) : hu < .85 ? vec3(.16, .22, .34) : vec3(.34, .12, .10), cl * near);
        door *= (1. - ac * near) * (1. - cl * near);
      }
      alb = mix(alb, mix(shade, rec, mid), hole);
      gl = hole * mix(.40, door, mid);
    }
    float edge = hole * smoothstep(.36, .34, f.y);
    rail = (1. - built) * op * pulse(c.y, .04, .35, w.y) * pulse(c.x, max(lo.x, 0.), min(hi.x, 1.), w.x);
    if (solid > .5) {
      alb = mix(alb, body * (sty > 2.5 && sty < 3.5 ? 1.08 : .92), rail);
      gl *= 1. - rail;
    } else {
      float bars = s3 < .3 ? mix(.45, pulse(ux / .14, 0., .35, fw.x / .14), near) : 0.;
      alb = mix(alb, s3 < .3 ? body * .5 : vec3(.36, .44, .44), rail * (s3 < .3 ? bars : .42));
      gl *= 1. - rail * bars;
      alb = mix(alb, body * .8, op * pulse(c.y, .335, .36, w.y) * mid * (1. - built));
    }
    gl = max(gl, win);
    float mull = max(pulse(c.x * 2. + .02, 0., .05, w.x * 2.), pulse(c.y, .66, .685, w.y)) * near;
    alb = mix(alb, vec3(.24), win * mull);
    gl *= 1. - mull * .9;
    alb = mix(alb, sty > 3.5 && sty < 4.5 ? alb : body * 1.05, slab);
    gl *= 1. - slab;
    if (win > 0. && sty < 5.6 && near > 0.) {  // a condenser under the sill, with the stain it leaves
      float ac = step(.55, h11(r * 37.)) * step(abs(f.x - .5) * bw, .42) * step(abs(f.y - .13) * fh, .28);
      alb = mix(alb, vec3(.62, .61, .58), ac * near);
    }
    alb *= 1. - .30 * (1. - slab) * smoothstep(.93, 1., f.y) * mid * (1. - op);  // shade under each slab edge
    refl = sty > 3.5 && sty != 5. ? .13 : .07;
    gc = sty > 3.5 && sty != 5. ? vec3(.030, .040, .046) : vec3(.04, .05, .055);
    // one flat spans two bays: a bedroom may be dark while the living room is lit
    float live = mix(.30, .52, h11(rnd * 31.)) * (1. + .15 * uNight) * uLitP;
    litw = some(rf, live, w.x * .5) * mix(some(h11(r * 77.), .74, w.x), .74, 0.) * mix(.30 + 1.25 * pow(h11(r * 19.), 2.), .72, smoothstep(.4, 1.2, w.x));
    lc = mix(homeLamp(h11(rf * 191.)), vec3(1., .76, .47), smoothstep(.5, 1.4, w.x));
    float tv = h11(rf * 353.);
    if (uNight > .3 && tv > .92 && w.x < 1.2) {  // only the television is on, and its scenes change
      lc = mix(vec3(.40, .58, 1.), lc, smoothstep(.6, 1.2, w.x));
      litw *= mix(.4 + .8 * h11(floor(uTime * 2.6 + tv * 90.) * .37 + tv * 57.), 1., smoothstep(.6, 1.2, w.x));
    }
    if (near > 0.) roomE = mix(vec3(1.), homeRoom(op > .5 ? bk : f, dT, r, near), near);
    if (end || sty == 5. && op > .5) {  // corridors and stairs burn all night
      float all = end ? .92 : .85;
      litw = max(litw * step(.5, op), some(h11(i.y * 3.1 + rnd * 19.), all, w.y) * (end ? .55 : .42));
      lc = mix(vec3(.80, 1., .90), vec3(1., .82, .55), step(.6, h11(rnd * 9.)));
      if (!end) {
        gl = max(gl, hole * .5);
        roomE = vec3(.35 + .9 * smoothstep(.45, .95, f.y));
      }
    }
    if (i.y >= floor(top / fh)) {  // what is left above the last floor is a plain parapet
      alb = body;
      gl = 0.;
    }
    if (i.y < deck) {  // parking behind slats, tube lights inside
      float o = pulse(c.y, .34, .90, w.y) * pulse(c.x, .04, .96, w.x), sl = pulse(v / .30, 0., .42, fw.y / .30);
      alb = mix(body * .9, mix(vec3(.05), body * .7, sl * .8), o);
      gl = o * (1. - sl * .8);
      litw = .36 * some(h21(i + rnd), .8, w.x);
      lc = vec3(.84, 1., .88);
      roomE = vec3(.25 + 1.2 * smoothstep(.55, .9, f.y));
      refl = .0;
    }
    if (box && vI.w < .5 && v < 5.2) {  // the lobby
      float q = pulse(c.x, .05, .95, w.x) * smoothstep(.4, .5, v) * smoothstep(4.4, 4.3, v);
      alb = mix(body * .7, vec3(.05), q);
      gl = q;
      litw = .9;
      lc = vec3(1., .76, .46);
      roomE = vec3(.55 + .6 * smoothstep(1., 4., v));
      if (dist < 220.) roomE = mix(shopRoom(vec2(u, v), dT, floor(rnd * 97.) * .13, 0.), roomE, smoothstep(120., 220., dist));
    }
    ao = mix(.6, 1., min(v / 30., 1.)) * (1. - .22 * hole * (1. - mid));
    if (H > 60.) emis += crownLight(v - top, body, s, u, wl, fw);
`;

export const OFFICE = `
    bool box = vT.x > .5;
    float sty = box ? vT.x : 1. + floor(h11(s * 71.3) * 6.99), rnd = vT.y, face = floor(N.x * 3.7 + N.z * 8.3 + .37);
    vec3 body = box ? rc * (1. - .30 * grime) * (.93 + .14 * sg.r) : wall;
    float top = H + (vS.w < 0. ? vS.w * .5 : 0.), fh = mix(3.8, 4.3, s3), mid = smoothstep(1100., 450., dist), near = smoothstep(420., 180., dist);
    float pw = sty == 5. ? mix(2.6, 3.6, s2) : mix(1.25, 1.75, s2), np = max(1., floor(wl / pw + .5));
    pw = wl / np;
    float ux = u + wl * .5;
    vec2 c = vec2(ux / pw, v / fh), i = floor(c), f = c - i, w = fw / vec2(pw, fh);
    float r = h21(i + vec2(face * 13., s * 29.));
    wr = r;
    vec3 tint = s2 < .24   ? vec3(.075, .125, .160)
                : s2 < .44 ? vec3(.055, .115, .105)
                : s2 < .64 ? vec3(.110, .120, .125)
                : s2 < .80 ? vec3(.060, .090, .140)
                           : vec3(.085, .095, .100);
    float open_ = 1., span = 0., m;  // open_: glass, span: the part of it that hides a floor slab
    vec3 frame = body;
    refl = mix(.20, .38, s2);
    if (sty < 1.5) {  // curtain wall: fine and heavy mullions in a rhythm of two to five panes
      float n = 2. + floor(s3 * 4.), half_ = step(.6, s);
      m = pulse(c.x + .03, 0., .06, w.x) * mix(.6, .35, half_);
      m = max(m, pulse(c.x / n + .07 / n, 0., .14 / n, w.x / n));
      if (half_ > .5) m = max(m, pulse(c.x / n + .32, 0., .07 / n, w.x / n) * .8);
      float t = max(pulse(c.y + .012, 0., .03, w.y), pulse(c.y, .235, .26, w.y));
      span = pulse(c.y, 0., .245, w.y);
      if (fract(s * 7.) > .55) {  // a belt every few floors
        float k5 = 4. + floor(s2 * 5.);
        t = max(t, pulse(c.y / k5, 0., .22 / k5, w.y / k5));
      }
      open_ = 1. - max(m, t);
    } else if (sty < 2.5) {  // ribbons of window between pale parapets
      float a = mix(.36, .50, s), cn = smoothstep(wl * .5 - .9, wl * .5 - .8, abs(u)) * step(.4, s3);
      m = pulse(c.x + .03, 0., .06, w.x) * .7;
      float b = pulse(c.y, a, .97, w.y);
      open_ = b * (1. - m) * (1. - cn);
      alb = body * (1. - .16 * pulse(c.y, .97, .995, w.y) - .25 * pulse(c.y, a - .03, a, w.y) * mid);
      alb *= 1. - .12 * pulse(c.x * .5, 0., .02, w.x * .5) * mid;
      frame = alb;
      frame = mix(frame, vec3(.25), m * b * (1. - cn));
      refl = .16;
    } else if (sty < 3.5) {  // bronze glass between granite piers
      float n = 4. + floor(s3 * 3.), p = pulse(c.x / n + .32 / n, 0., .64 / n, w.x / n);
      m = pulse(c.x + .035, 0., .07, w.x) * .7;
      span = pulse(c.y, 0., .30, w.y);
      float band = pulse(c.y / 8., 0., .07, w.y / 8.);
      open_ = (1. - max(p, band)) * (1. - m) * (1. - pulse(c.y + .015, 0., .03, w.y) * .7);
      tint = mix(vec3(.135, .085, .045), vec3(.10, .075, .055), s2);
      reflTint = mix(vec3(1., .74, .48), vec3(.92, .78, .64), s2);
      refl = .30;
      frame = mix(vec3(.10, .07, .05), body, max(p, band));
    } else if (sty < 4.5) {  // dark and slim, proud fins, a planted break every dozen floors
      float n = 1. + floor(s3 * 2.);
      m = pulse(c.x / n + .09 / n, 0., .18 / n, w.x / n);
      float fine_ = pulse(c.y + .02, 0., .04, w.y);
      span = pulse(c.y, 0., .16, w.y);
      open_ = (1. - m) * (1. - fine_);
      tint = vec3(.050, .062, .072);
      refl = .24;
      frame = mix(vec3(.05), mix(body, vec3(.55, .42, .28), step(.75, s)), m);
    } else if (sty < 5.5) {  // stone grid, windows half a metre back
      vec2 lo = vec2(mix(.10, .20, s), .20), hi = vec2(1. - lo.x, .92), sz = (hi - lo) * vec2(pw, fh);
      float in_, a = pulse(c.x, lo.x, hi.x, w.x) * pulse(c.y, lo.y, hi.y, w.y);
      setBack((f - lo) * vec2(pw, fh), dT, .55, sz, in_);
      m = pulse(c.x * 2., .97, 1.03, w.x * 2.) * near;
      open_ = a * mix(.80, in_, mid) * (1. - m);
      frame = mix(body * (1. - .12 * pulse(c.y, .10, .115, w.y) * mid), body * .50, a);
      refl = .12;
    } else if (sty < 6.5) {
      if (s > .8) {  // a net of steel across the glass
        float D_ = 13., a = max(pulse((ux + v) / D_, 0., .055, (fw.x + fw.y) / D_), pulse((ux - v) / D_, 0., .055, (fw.x + fw.y) / D_));
        m = pulse(c.x + .03, 0., .06, w.x) * .4;
        open_ = (1. - a) * (1. - m) * (1. - pulse(c.y + .015, 0., .03, w.y) * .7);
        frame = mix(vec3(.2), body * 1.1, a);
        span = pulse(c.y, 0., .18, w.y);
      } else {  // three sunshade blades to a floor
        float bl = pulse(v / fh * 3., 0., mix(.22, .36, s3), fw.y / fh * 3.);
        open_ = 1. - bl;
        m = pulse(c.x / 3. + .02, 0., .04, w.x / 3.);
        open_ *= 1. - m;
        refl = .14;
      }
    } else {  // postmodern: a bay of glass between walls of granite with square windows
      float bay = wl > 14. ? smoothstep(.19, .185, abs(u) / wl) : 0.;
      float sq = pulse(c.x * .5, .16, .84, w.x * .5) * pulse(c.y, .24, .82, w.y);
      m = pulse(c.x + .03, 0., .06, w.x) * .7;
      open_ = mix(sq * (1. - m * .6), (1. - m) * (1. - pulse(c.y + .015, 0., .03, w.y)), bay);
      span = bay * pulse(c.y, 0., .22, w.y);
      float str = pulse(c.y, .0, .10, w.y) * (1. - bay);
      frame = mix(body * (1. + .22 * str), vec3(.16), bay);
      frame = mix(frame, body * 1.2, pulse(c.y / 6., 0., .05, w.y / 6.));
      refl = mix(.14, .30, bay);
    }
    // machine floors: louvres half way up; on some towers a planted gap instead
    float mf = floor(top * (.40 + .2 * s2) / fh), belt = H > 85. ? step(mf - .1, i.y) * step(i.y, mf + 1.1) : 0., garden = 0.;
    float g0 = floor(top / fh * mix(.38, .66, h11(s * 63.))), hgt = c.y - g0;
    if (sty > 3.5 && sty < 4.5 && H > 70. && s2 > .62) {
      garden = step(g0, i.y) * step(i.y, g0 + 1.5);
      belt = 0.;
    }
    gl = open_;
    gc = tint * mix(1., 1.5, span) * (.85 + .3 * h11(r * 7.));
    alb = frame;
    // panes sit a hair out of true and bulge a little, so each one mirrors its own patch of sky
    vec2 pr = h22(i + s * 13. + face) - .5;
    float wob = 1. - smoothstep(700., 3000., dist);
    n2 = normalize(N + (T * (pr.x * .020 + (f.x - .5) * .012 * mid) + vec3(0., pr.y * .020 + (f.y - .5) * .010 * mid, 0.)) * wob);
    // blinds, drawn floor by floor and tenant by tenant
    float ten = h21(vec2(floor((i.y + floor(rnd * 4.)) / (1. + floor(h11(rnd * 5.1) * 4.))), rnd * 97.)), fl = h21(vec2(i.y, rnd * 53.));
    float hand = h21(vec2(floor(c.x / 2.), i.y) + s * 5. + face);  // whoever sits there: most leave the blinds as the floor has them
    float drop = step(.45, ten) * clamp(fl * .75 + (hand - .5) * .12 + step(.90, hand) - step(hand, .14), 0., 1.);
    blind = (1. - span) * smoothstep(1. - drop - .02, 1. - drop + .02, f.y) * .40 * mix(1., .4, step(3.5, sty)) * smoothstep(1.3, .5, w.x);
    // who is still at work: a tenant holds one to four floors, a floor is split into zones, a stray lamp burns here and there
    float occ = mix(.35, 1.15, h11(rnd * 23.7)) * step(.14, h11(rnd * 77.)), zw = wl > 26. ? 9. : 5.5, zx = u / zw + fl * 9.;
    float on = some(ten, uLitP * occ * (.74 + .16 * uNight), w.y * .4) * some(fl, .84, w.y) * zones(zx, i.y + face * 57. + rnd * 31., fw.x / zw);
    vec2 lone = vec2(floor(c.x / 7. + fl * 3.), i.y + face * 3.);  // somebody working late: one to five panes
    float lh = h21(lone + rnd * 7.), lx = fract(c.x / 7. + fl * 3.) * 7. - floor(h11(lh * 331.) * 3.);
    float stray = mix(step(lh, uLitP * .085) * step(0., lx) * step(lx, 1. + floor(h11(lh * 733.) * 4.5)), uLitP * .034, smoothstep(.4, 1.2, w.x * .4)) * .8;
    float pane = mix((.60 + .42 * h11(r * 43.)) * mix(.40, 1., step(.07, h11(r * 91.))), .77, smoothstep(.5, 1.5, w.x));
    litw = max(on * (.34 + .85 * h11(ten * 37.) * h11(fl * 7. + 2.) + .30 * fl), stray) * pane * (1. - span) + .012 * uLitP;
    lc = officeLamp(h11(ten * 113. + .3));
    float look = mix(.42, .85, smoothstep(-.25, .3, dT.y));
    roomE = vec3(look * mix(mix(.38, 1.55, smoothstep(.25, .95, f.y)), 1., smoothstep(.35, 1., w.y)));  // ceiling lamps: brightest at the top of the window
    if (near > 0. && litw > .02) {
      vec2 q = vec2(ux, (f.y - .05) * fh);
      roomE = mix(roomE, officeRoom(q, dT, fh * .92, ten + fl) * 1.15, near);
    }
    litw *= 1. - blind * .8;
    if (belt > .5) {
      float lv = pulse(v / .42, 0., .55, fw.y / .42);
      alb = mix(vec3(.05), mix(body, vec3(.42), .5) * .7, lv);
      gl = 0.;
    }
    if (garden > .5) {
      // a loggia two floors high: planters along the edge, columns, a dim back wall
      float in_ = pulse(c.x / 4. + .02, .04, 1., w.x / 4.) * step(.06, hgt);
      vec4 lf = ns(vec2(u, v) * .23 + s), lg = ns(vec2(u, v) * .05 + s);
      float green = smoothstep(-.12, .06, .12 + 1.1 * lg.r * lf.r * 2. - hgt * .75);
      vec3 back = vec3(.16, .15, .14) * mix(1., .35, smoothstep(.6, 2., hgt));
      alb = mix(alb, mix(back, vec3(.045, .062, .032) * (.35 + 1.3 * lf.g * lf.a * 2.), green), in_);
      gl = 0.;
      emis += in_ * uNight * vec3(1., .80, .50) * mix(.004, .034, smoothstep(.5, 2., hgt)) * (1. - green * .5);
    }
    // the crown: a plain screen, louvres or nothing at all above the last floor
    float cr = s < .22 ? 0. : top - floor((top - mix(1.5, 7.5, h11(s * 17.))) / fh) * fh;
    if (v > top - cr) {
      float ls = h11(s * 27.), p = ls < .4 ? pulse(ux / .9, 0., .42, fw.x / .9) : pulse(v / .55, 0., .55, fw.y / .55);
      alb = mix(body * .34, body, ls > .75 ? 1. : p);
      gl = ls > .75 && sty < 1.5 ? .85 * (1. - m) : 0.;
      litw = 0.;
    }
    alb = mix(alb, body * 1.1, smoothstep(top - .1, top, v));
    if (vI.w < .5 && v < 7.5) {  // the lobby: tall panes, warm stone behind
      float q = pulse(ux / 3., .03, .97, fw.x / 3.) * smoothstep(6.6, 6.5, v);
      alb = mix(body * .8, vec3(.05), q);
      gl = q;
      litw = .95;
      lc = vec3(1., .80, .54);
      roomE = vec3(.35 + .8 * smoothstep(2., 6., v)) * (.75 + .5 * h11(floor(ux / 3.) + s));
      if (dist < 220.) roomE = mix(shopRoom(vec2(ux, v), dT, floor(s * 97.) * .13, 0.) * 1.1, roomE, smoothstep(120., 220., dist));
      refl = .10;
      blind = 0.;
    }
    f0 = .08;
    ao = mix(.65, 1., min(v / 40., 1.));
    if (H > 60.) emis += crownLight(v - top, body, s, u, wl, fw);
`;

export const MALL = `
    vec2 c = vec2(u / 6. + .5, v / 5.), i = floor(c), f = c - i, w = fw / vec2(6., 5.);
    float r = h21(i + s * 29.), rnd = h11(s * 171.), mid = smoothstep(800., 300., dist);
    wr = r;
    float z = h21(vec2(floor(u / 24.), floor(s * 20.))), kind = h11(s * 311.);
    vec3 body = mix(wall, mix(vec3(.72, .71, .68), vec3(.40, .37, .35), step(.72, s3)), .6);
    alb = body * (1. - .16 * pulse(u / 1.5, 0., .04, fw.x / 1.5) - .16 * pulse(v / 1.25, 0., .04, fw.y / 1.25));
    lc = vec3(1., .84, .62);
    if (kind < .40) {  // hospitals, schools, ministries: floors of windows with a shading ledge
      float fh = 3.7, fy = v / fh, yy = fract(fy), wy = fw.y / fh, bx = u / 3. + .5, wx = fw.x / 3.;
      vec2 j = vec2(floor(bx), floor(fy));
      float q = h21(j + s * 77.);
      gl = pulse(bx, .08, .92, wx) * pulse(fy, .30, .82, wy);
      alb = mix(body, body * 1.15, pulse(fy, .86, 1., wy));
      alb *= 1. - .35 * smoothstep(.86, .60, yy) * smoothstep(.3, .8, yy) * mid * (1. - gl);
      litw = max(some(h21(vec2(floor(bx / 5.), j.y) + rnd * 9.), uLitP * .30, wy), some(q, uLitP * .12, wx)) * mix(.5 + .6 * h11(q * 9.), .8, smoothstep(.5, 1.5, wx));
      lc = mix(vec3(.90, 1., .95), vec3(1., .84, .60), step(.55, h11(rnd * 5.)));
      blind = step(.5, h11(q * 31.)) * .4;
      if (dist < 260.) {
        vec3 rm = officeRoom(vec2(u, (yy - .22) * fh), dT, fh * .70, floor(bx / 5.) + j.y * 7.) * 1.1;
        roomE = mix(rm, vec3(1.), smoothstep(150., 260., dist));
      }
    } else if (kind < .62) {  // parking floors behind slats
      float fh = 3.1, fy = v / fh, wy = fw.y / fh, sl = pulse(u / .5, 0., .4, fw.x / .5);
      float o = pulse(fy, .36, .92, wy) * step(6., v);
      alb = mix(alb, mix(vec3(.05), body * .8, sl * step(.5, s2)), o);
      gl = o * (1. - sl * step(.5, s2)) * .9;
      litw = .42 * some(h21(vec2(floor(u / 7.), floor(fy)) + rnd), .85, fw.x / 7.);
      lc = vec3(.86, 1., .90);
      roomE = vec3(.3 + 1.1 * smoothstep(.6, .92, fract(fy)));
      refl = 0.;
    } else {  // shops: glass fronts below; above them panels, ribbed screens and tall glazed bays by turns
      float up = step(6., v), flat_ = smoothstep(1.2, .4, max(fw.x / 3., fw.y / 1.5));
      gl = pulse(c.x, .03, .97, w.x) * pulse(c.y, .08, .94, w.y) * (v < 6. ? 1. : step(.66, z));
      litw = mix(step(r, uLitP * .9 + .10), 1., smoothstep(.5, 1.5, w.x)) * .8;
      roomE = vec3(.45 + .8 * smoothstep(.45, .95, f.y));
      alb *= 1. + (.20 * h21(floor(vec2(u / 3., v / 1.5)) + s * 9.) - .10) * flat_;
      alb *= 1. - .35 * pulse(u / 3., 0., .025, fw.x / 3.) * up - .35 * pulse(v / 3., 0., .03, fw.y / 3.) * up;
      if (z < .30) {
        float rib = pulse(u / .7, 0., .45, fw.x / .7);
        alb = mix(alb, body * mix(.42, 1.05, rib), up * smoothstep(H - 1.6, H - 1.7, v));
        emis += up * body * vec3(1., .74, .46) * uNight * .28 * exp(-(v - 6.) * .16) * rib;
      } else if (z < .44) {  // folded metal: every facet catches the light its own way, thin lines of light run along some of the folds
        vec2 g = vec2(u / 2.6, (v - 6.) / 3.4), gi = floor(g), q = g - gi;
        if (mod(gi.x + gi.y, 2.) < 1.) q.x = 1. - q.x;
        float half_ = step(1., q.x + q.y), r2 = h21(gi * 2. + half_ + s * 9.), on = up * smoothstep(H - 1.6, H - 1.7, v), e = max(fw.x / 2.6, fw.y / 3.4);
        float fold = smoothstep(.012 + e, 0., abs(q.x + q.y - 1.) * .7);
        alb = mix(alb, mix(vec3(.17, .16, .15), vec3(.36, .25, .16), step(.5, s2)) * mix(1., .55 + .9 * r2, flat_), on);
        N = normalize(N + on * flat_ * .22 * (T * (r2 - .5) + vec3(0., h11(r2 * 91.) - .5, 0.)));
        emis += on * lc * fold * step(.55, h21(gi + s * 3.)) * uNight * .26 * smoothstep(.5, .05, e);
      } else if (z < .66) {  // a slot of windows under each ceiling
        float o = up * pulse(v / 5., .50, .80, fw.y / 5.) * pulse(u / 2., .03, .97, fw.x / 2.) * step(v, H - 2.);
        gl = max(gl, o);
        litw = mix(litw, .75 * some(h21(vec2(floor(u / 9.), i.y) + rnd * 5.), .62, fw.x / 9.), up);
      }
      alb = mix(alb, body * 1.15, smoothstep(H - 1.3, H - 1.2, v));
    }
    if (v < 6. && kind < .62) {
      gl = pulse(c.x, .04, .96, w.x) * pulse(v / 5., .04, .80, fw.y / 5.);
      alb = mix(body * .8, vec3(.06), gl);
      litw = step(.35, h11(i.x + rnd * 20.)) * .9;
      roomE = vec3(.4 + .7 * smoothstep(1., 4., v));
    }
    if (v < 6. && kind <= .40 && dist < 220.) roomE = mix(shopRoom(vec2(u, v - .2), dT, floor(rnd * 97.) * .13, 0.), roomE, smoothstep(120., 220., dist));
    if (v < 6. && kind > .40) {  // each bay a different shop: its own light, its own goods, a few shut for the night
      float q = h11(i.x * 3.7 + rnd * 41. + floor(vI.z) * 7.);
      litw *= mix(.45, 1.15, h11(q * 71.)) * step(.10, q);
      lc = mix(lc, q < .4 ? vec3(1., .72, .42) : q < .8 ? vec3(1., .93, .82) : vec3(.84, .95, 1.), smoothstep(1.6, .4, w.x));
      if (dist < 220.) roomE = mix(shopRoom(vec2(f.x * 6., v - .3), dT, q * 13., 1.), roomE, smoothstep(120., 220., dist));
    }
    if (v >= 6. && kind >= .62 && gl > .1 && dist < 260.) {  // sales floors upstairs, each bay with something else in it
      float q = h21(vec2(floor(c.x / 2.), i.y) + rnd * 41.);
      litw *= mix(.55, 1.1, h11(q * 71.));
      vec3 rm = shopRoom(vec2(u + 3., f.y * 5. - .4), dT, q * 13., 1.);
      roomE = mix(rm, roomE, smoothstep(140., 260., dist));
    }
    alb *= 1. - .30 * smoothstep(1.2, 0., H - v) * grime;
    ao = mix(.6, 1., min(v / 15., 1.));
`;

export const PLANT = `
    vec3 body = mix(rc, vec3(.52, .52, .50), step(.55, h11(vT.y * 37.)) * .6) * (.85 + .22 * sg.r) * (1. - .25 * grime);
    float how = h11(vT.y * 91.), near = 1. - smoothstep(250., 700., dist), lv;
    if (how < .45)
      lv = pulse(v / .34, 0., .5, fw.y / .34) * step(.35, h11(floor(u / 3.6) + s * 9.));
    else
      lv = pulse(u / .42, 0., .45, fw.x / .42) * step(.2, s2);
    alb = body * (1. - .45 * mix(.4, lv, near));
    float door = step(abs(u - wl * (h11(vT.y * 11.) - .5) * .7), .55) * step(v, vI.w + 2.5);
    alb = mix(alb, vec3(.20, .21, .22), door * near);
    emis += body * (vec3(1., .04, .02) * beat(s) * uNight * .022 * step(50., H) + roofLamps(P + N * 1.5, s));
    ao = .85;
`;
