// Riders' clothes, helmets, and the open wheels of motorbikes and tuk-tuks.
export const BIKE = `
bool wear(inout Skin s, inout vec3 N, int m, float d, float fw) {
  vec3 L = vL;
  if (m == 9) {
    // cloth: folds that gather at waist and elbow, a weave close by
    s.ro = .9;
    s.f0 = .025;
    float k = smoothstep(22., 6., d);
    vec4 n = ns(vec2(L.x * .9 + L.z * .7, L.y * .55) + vS.w * 5.), n2 = ns(vec2(L.y * 1.9 + L.x, L.z * 1.3) + vS.w * 3.);
    N = normalize(N + (n.rgb - .5) * .38 * k + (n2.gbr - .5) * .30 * k);
    s.a = vC * (.90 + .20 * n2.r) * (1. + .12 * (n.g - .5));
    s.ao = mix(.45, 1., smoothstep(.2, 1.1, L.y)) * mix(.55, 1., smoothstep(-.8, .4, N.y));
    bool win = vS.y > .5 && vS.y < 1.5 && vC.r > .7 && vC.b < .1;
    if (win && L.y > .9 && L.y < 1.36) {   // the vest of the motorbike taxi: pale bands, a number on the back
      s.a = mix(s.a, vec3(.70, .72, .55), line(L.y - 1.03, .02, fw) * .9);
      float bk = step(vO.x, -.2);
      vec2 p = vec2((L.z + .10) / .20, (L.y - 1.11) / .13), g = vec2(p.x * 2., p.y);
      vec2 dx = vec2(dFdx(L.z) / .10, dFdx(L.y) / .13), dy = vec2(dFdy(L.z) / .10, dFdy(L.y) / .13);
      float num = ink(vec4(floor(fract(vS.w * (g.x < 1. ? 173. : 57.)) * 9.99), 0., 1., 1.), vec2(fract(g.x), g.y), dx, dy) * step(0., p.x) * step(p.x, 1.);
      float pan = cov(bx(vec2(L.z, L.y), vec2(0., 1.175), vec2(.12, .075), .01), fw) * bk;
      s.a = mix(s.a, mix(vec3(.72), vec3(.05, .05, .25), num), pan);
    } else if (vS.y > .5 && vC.g < .45 && vC.r + vC.g > .25 && L.y > .9 && L.y < 1.3) s.a = mix(s.a, vec3(.70), line(L.y - 1.06, .014, fw) * .8);
    return true;
  }
  if (m == 10) {
    s.ro = .55;
    s.f0 = .03;
    s.a = vC * mix(.75, 1.45, fract(vS.w * 57.)) * (.92 + .16 * ns(L.xy * 2. + L.z).g);
    s.ao *= mix(.6, 1., smoothstep(-.6, .3, N.y));
    return true;
  }
  if (m == 16) {   // helmet: gloss, a stripe on some, a dark rim
    s.a = vC;
    float k = fract(vS.w * 83.);
    if (k < .45) s.a = mix(s.a, k < .2 ? vec3(.7) : vec3(.02), line(L.z + (k - .2) * .06, .016, fw));
    s.coat = 1.;
    s.ao = mix(.6, 1., smoothstep(-.7, .2, N.y));
    return true;
  }
  if (m == 5 && uLod > .5) {
    // look through between the spokes
    float l = length(vW), an = atan(vW.y, vW.x) - vB.w, w = fwidth(l) + 1e-4;
    bool wire = vC.r < .5;
    float n = wire ? 32. : 5., sg = 6.2832 / n, a = (fract(an / sg + (wire ? (l - .5) * .8 * (mod(floor(an / sg), 2.) * 2. - 1.) : 0.) + .5) - .5) * sg;
    float half_ = wire ? .010 : .085 + .05 * abs(l - .5), sp = wire ? line(abs(a) * l, .010, w) : cov(abs(a) * l - half_, w);
    float disc = cov(l - .60, w) * cov(.34 - l, w) * step(.5, fract(an * 3.18 + l * 3.) + .28), solid_ = max(max(cov(l - .26, w), cov(.90 - l, w)), disc);
    float k = max(sp, solid_);
    if (k < .35 + .3 * (ign() - .5)) discard;
    vec3 al = wire ? vec3(.55, .56, .57) : fract(vS.w * 13.) < .55 ? vec3(.035) : vec3(.36, .365, .37);
    s.a = disc > .5 && sp < .5 ? vec3(.42, .41, .40) : l < .26 && !wire ? al * .7 : al;
    s.me = dot(al, vec3(1.)) < .2 && disc < .5 ? .1 : .85;
    s.ro = .3;
    s.ao = 1.;
    return true;
  }
  return false;
}
`;
