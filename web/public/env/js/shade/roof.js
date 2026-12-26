// Roofs of every ordinary building. ROOF is the body of the roof branch of building() in facade.js and must return a colour.
// Helper functions this file needs, placed before building().
export const ROOF_FN = `
// white ring and H of a helipad. q metres from its centre, r its radius
vec4 helipad(vec2 q, float r, float w) {
  float d = length(q), ring = smoothstep(w, -w, abs(d - r * .86) - .22);
  vec2 a = abs(q);
  float h = max(step(abs(a.x - r * .26), .28) * step(a.y, r * .42), step(a.x, r * .26) * step(a.y, .28));
  vec3 c = mix(vec3(.085, .10, .095), vec3(.05, .13, .075), step(d, r * .86));
  return vec4(mix(c, vec3(.78), max(ring, h * smoothstep(.6, .2, w))), smoothstep(w, -w, d - r));
}
// The flat roof of anything too tall to trust the aerial photograph on: slabs, membrane, green paint, gutters, ponding, pipes.
vec3 towerRoof(vec2 q, vec2 half_, vec3 body, float s, float fw, inout float rough, inout float f0, out float puddle) {
  float e = min(half_.x - abs(q.x), half_.y - abs(q.y)), how = h11(s * 53.);
  vec4 a = ns(q * .035 + s * 7.), b = ns(q * .19 + s);
  vec3 c = how < .34   ? vec3(.46, .44, .41)
           : how < .52 ? vec3(.16, .27, .20)
           : how < .70 ? vec3(.34, .34, .35)
           : how < .86 ? vec3(.55, .53, .49)
                       : vec3(.40, .27, .21);
  c = mix(c, body * .8, .15) * (.66 + .45 * b.r + .2 * b.a);
  float g = how < .34 ? 4. : how < .70 ? 1.05 : 2.4;  // casting joints or membrane seams
  float seam = max(pulse(q.x / g, 0., .05, fw / g), how < .70 && how > .34 ? 0. : pulse(q.y / g, 0., .05, fw / g));
  c *= 1. - .30 * seam;
  c *= 1. - .38 * smoothstep(.52, .70, a.b);                                 // where water stood
  c *= 1. - .45 * smoothstep(1.4, .5, e) * smoothstep(.25, .45, e);          // gutter
  c = mix(c, body * 1.05, smoothstep(.42 + fw, .42 - fw, e));                // coping
  float walk = smoothstep(.55 + fw, .55 - fw, abs(q.y - half_.y * (.55 * h11(s * 5.)))) * step(1.6, e) * step(.4, h11(s * 77.));
  c = mix(c, vec3(.60, .58, .54) * (.9 + .2 * step(.5, fract(q.x * .8))), walk * .8);
  puddle = smoothstep(.50, .60, a.b + .10 * smoothstep(2.5, .6, e)) * step(.5, e);
  return c;
}
`;
export const ROOF = `
    bool flatR = vS.w <= 0., high = flatR && k > 1.5 && (P.y > 26. || k > 9.5) && k < 10.5 && vS.x > .01;
    bool box = vT.x > .5 || k > 9.5;
    vec2 q = vU;
    float fw = length(fwidth(q)), puddle = 0.;
    if (uPh.w > .5 && k < 8.5 && !high) {
      vec2 u = (P.xz - uPh.xy) * uPh.z;
      alb = pow(texture2D(tPhoto, u).rgb, vec3(2.2));
      if (!flatR) alb = mix(alb, rc, .12);
      alb *= 1.12;
    } else if (high) {
      vec2 half_ = vec2(L, W) * .5;
      if (k < 9.5 && !box) half_ = vec2(1e4);  // a traced outline: its edges are not known here
      alb = towerRoof(q, half_, box ? rc : mix(rc, vec3(.55), .5), s + vT.y * .1, fw, rough, f0, puddle);
      float r = min(half_.x, half_.y) - .4;
      if (k > 9.5 && r > 5.5 && P.y > 90. && h11(s * 19.) < .55) {
        vec4 h = helipad(q, min(r, 9.5), fw * .7);
        alb = mix(alb, h.rgb, h.a);
      }
      // dark wells and grilles of plant that is too far away to be modelled
      if (box && dist > 500. && k < 9.5) {
        vec2 c = q / 3.4 + s * 17., f = fract(c) - .5;
        float n = h21(floor(c) + s * 31.), e = min(half_.x - abs(q.x), half_.y - abs(q.y));
        float t = step(.72, n) * step(2., e) * smoothstep(.40, .34, max(abs(f.x), abs(f.y) * 1.4));
        alb = mix(alb, n > .9 ? vec3(.56, .57, .58) : vec3(.22, .22, .22), t * .8 * smoothstep(500., 700., dist) * smoothstep(3.4, 1.7, fw));
      }
      float wet = uWet * puddle;
      alb *= 1. - .14 * uWet * (1. - puddle * .5);  // lit() darkens whatever the rain reaches as well
      rough = mix(mix(.9, .42, uWet), .06, wet);
      f0 = mix(f0, .04, wet);
      if (P.y > 45.) {  // the red lamps on two corners light the roof around them
        vec2 e = half_ - abs(q) - .7;
        float d2 = dot(e, e) + 1.2, red = q.x * q.y > 0. ? 1. / d2 + uNight * .9 / (d2 * .3 + 4.) : 0.;
        if (k > 9.5) red = .010;
        emis += alb * vec3(1., .035, .02) * red * beat(s) * max(uNight, uRain * .3) * 3.;
        if (box) emis += alb * roofLamps(P, s);
      }
    } else {
      alb = rc;
      if (flatR) {
        vec3 con = mix(vec3(.42, .40, .37), vec3(.58, .56, .52), s2) * (.62 + .5 * nA.r + .25 * nB.g);
        con *= 1. - .35 * smoothstep(.55, .72, ns(q * .035 + s).b);
        alb = mix(con, rc * (.75 + .5 * nB.r), .45);
      } else {
        float seam = k > 4.5 && k < 5.5 || s2 > .6 ? .5 : .32;
        float ln = pulse((abs(vN.x) > abs(vN.z) * 1.0 ? q.y : q.x) / seam, 0., .18, fw / seam);
        vec3 tile = s3 < .30   ? vec3(.44, .15, .08)
                    : s3 < .42 ? vec3(.10, .17, .33)
                    : s3 < .54 ? vec3(.10, .26, .17)
                    : s3 < .72 ? vec3(.34, .30, .27)
                               : vec3(.52, .51, .49);
        if (k > 4.5 && k < 5.5)
          tile = s3 < .18 ? vec3(.12, .25, .40) : s3 < .28 ? vec3(.16, .36, .27) : vec3(.60, .60, .58);
        alb = mix(rc, tile, k < 1.5 ? .55 : .35) * (.82 + .3 * nB.r) * (1. - .22 * ln);
      }
    }
    if (k > 4.5 && k < 5.5 || (!flatR && s2 > .6)) {
      rough = .45;
      f0 = .12;
    }
    if (k > 6.5 && k < 7.5) {
      float e = min(L * .5 - abs(q.x), W * .5 - abs(q.y));
      alb = mix(s3 < .7 ? vec3(.55, .20, .04) : vec3(.42, .10, .05), vec3(.05, .26, .10), smoothstep(1.5, 1.1, e));
      alb = mix(alb, vec3(.75, .50, .12), smoothstep(.45, .25, e));
      rough = .35;
      f0 = .08;
    }
    if (P.y < 27. && k < 7.5)
      lowRoof(P, q, k, s, vS, vI.z, !flatR, vS.w > 0. || abs(L - 40.) + abs(W - 40.) > .01, dist, rc, alb, N, rough, f0);
    // rooftop clutter: tanks, plant rooms and condensers, drawn as patches with their own shade
    if (flatR && !high && dist < 1400. && uPh.w < .5) {
      vec2 c = q / 3.1 + s * 17., i = floor(c), f = fract(c) - .5;
      float r = h21(i + s * 31.);
      if (r > .80 && min(L * .5 - abs(q.x), W * .5 - abs(q.y)) > 1.6) {
        float rr = length(f);
        float t = r > .93 ? smoothstep(.36, .30, rr) : smoothstep(.02, -.02, max(abs(f.x) - .34, abs(f.y) - .24));
        alb = mix(alb, r > .93 ? vec3(.62, .64, .66) : vec3(.38, .37, .36), t * .9);
      }
    }
    ao = mix(.72, 1., smoothstep(0., 16., P.y));
    return lit(alb, N, P, rough, 0., f0, ao) + emis;
`;
