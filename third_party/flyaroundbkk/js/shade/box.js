// Vertex shaders for the city: instanced boxes with roofs, and real footprints.
// Instanced buildings. Template: position = corner in a unit box, aF = face (0-3 walls, 4-7 roof planes)
export const BOX_VS = `
attribute vec4 aA, aB;
attribute float aF;
uniform vec3 uCell;
uniform vec4 uLod;
uniform vec3 uCnt;
uniform vec3 uEye, uFace;
varying vec3 vP;
varying vec2 vU;
varying vec3 vN;
flat varying vec4 vS;
flat varying vec4 vI;
flat varying vec3 vC;
flat varying vec2 vT;  // towers: style 1 to 7 (see massing.js), and a number that differs from box to box
void main() {
  float L = aA.z / 50., W = aA.w / 50., H = aB.y / 20., ang = aB.x / 65535. * 3.14159265, lo = mod(aB.w, 256.), k = mod(lo, 16.),
        base = floor(aB.w / 256.) * .25;
  vec2 c = vec2(uCell.x + aA.x / 65535. * uCell.z, uCell.y - aA.y / 65535. * uCell.z);
  float id = float(gl_InstanceID);
  float far = id < uCnt.x ? uLod.x : id < uCnt.y ? uLod.y : uLod.z, ds = length(vec3(c.x, 0., c.y) - uEye);
  float g = 1. - smoothstep(far * .82, far, ds);
  vec2 ax = vec2(cos(ang), -sin(ang)), az = vec2(sin(ang), cos(ang));  // length axis, width axis on the map
  // The template has one long and one short wall: the two of the four that can be seen. They turn to the eye, or to the sun in the shadow maps.
  vec2 to = dot(uFace, uFace) > .5 ? uFace.xz : uEye.xz - c;
  vec3 at = position, nm = normal;
  float fc = aF;
  if (aF < 3.5 && dot(to, aF < 1.5 ? ax : az) < 0.) {
    at.xz = -at.xz;
    nm.xz = -nm.xz;
    fc += 1.;
  }
  bool tower = k > 2.5 && k < 4.5;
  float own = fract(aA.x * .01371 + aA.y * .02713 + aB.x * .0077);
  // all parts of one tower share colour and angle, hence the seed that picks bay width, tint and crown
  float seed = tower || k > 9.5 ? floor(mod(aB.z * 37. + aB.x * 101., 1021.) + .5) / 1021. : own;
  float slope = tower && lo > 127.5 ? min(L * .3, 13.) : 0.;  // a roof cut at a slant
  float hr = 0., rl = .5, ov = 0., par = 0., wt = H;
  if (k < .5) {
    par = seed > .35 ? .7 : 0.;
    if (seed < .22) {
      hr = min(W * .22, 1.6);
      ov = .25;
      rl = .5;
    }
  } else if (k < 1.5) {
    hr = min(W * mix(.24, .38, seed), 4.2);
    ov = .65;
    wt = max(H - hr * .55, 2.2);
    rl = seed > .55 ? .5 : max(.5 - W / L * .45, .02);
  } else if (k < 2.5) {
    par = .8;
    if (seed < .18 && W < 16.) {
      hr = W * .13;
      ov = .4;
      par = 0.;
    }
  } else if (k < 4.5) {
    par = 1.3;
  } else if (k < 5.5) {
    hr = min(W * .11, 4.);
    ov = .35;
  } else if (k < 6.5) {
    par = 1.2;
  } else if (k < 7.5) {
    hr = W * .62;
    ov = .9;
    wt = H * .55;
  } else if (k < 8.5) {
    base = max(H - .22, 2.);
    hr = seed > .5 ? min(W * .1, 1.2) : 0.;
  } else if (k < 9.5) {
    base = max(H - base * 4. - .3, 0.);
  } else {
    base = max(H - base - .3, 0.);
  }
  if (k < .5 || (k > 1.5 && k < 6.5)) par *= 1. - smoothstep(500., 1100., ds);
  vec3 p = at, n;
  vec2 uv;
  if (aF < 3.5) {
    float y = mix(base, wt + par, p.y);
    n = nm;
    uv = vec2(abs(nm.x) > .5 ? p.z * W * nm.x * -1. : p.x * L * nm.z, y);
    p = vec3(p.x * L, y, p.z * W);
  } else {
    float rid = step(1.5, p.y);
    float X = rid > .5 ? sign(p.x) * rl * L : p.x * (L + 2. * (rl > .49 ? ov * .6 : ov)),
          Z = rid > .5 ? 0. : p.z * (W + 2. * ov);
    if (rid > .5 && rl > .49) X = sign(p.x) * (.5 * L + ov * .6);
    float drop = hr > 0. ? ov * hr / (W * .5) : 0.;
    p = vec3(X, wt + (rid > .5 ? hr : -drop), Z);
    if (aF < 4.5)
      n = normalize(vec3(0., W * .5 + 1e-3, hr));
    else if (aF < 5.5)
      n = normalize(vec3(0., W * .5 + 1e-3, -hr));
    else {
      float e = max(L * (.5 - rl), 0.);
      n = hr > 0. ? normalize(vec3(hr, e, 0.)) : vec3(0., 1., 0.);
      if (aF > 6.5) n.x *= -1.;
    }
    uv = vec2(X, Z);
  }
  if (slope > 0. && (aF > 3.5 || p.y > base + .01)) {
    p.y -= slope * (.5 - p.x / L);
    if (aF > 3.5)
      n = normalize(vec3(-slope / L, 1., 0.));
    else
      uv.y = p.y;
  }
  p.y = mix(-2., p.y, g);
  vec3 w = vec3(c.x + ax.x * p.x + az.x * p.z, p.y, c.y + ax.y * p.x + az.y * p.z);
  vP = w;
  vN = vec3(ax.x * n.x + az.x * n.z, n.y, ax.y * n.x + az.y * n.z);
  vU = uv;
  vS = vec4(L, W, wt, slope > 0. ? -slope : hr);
  vT = vec2(tower ? floor(mod(lo, 128.) / 16.) : 0., fract(own + aB.y * .0173));
  vI = vec4(k, seed, fc, base);
  float q = aB.z;
  vC = vec3(floor(q / 2048.) / 31., mod(floor(q / 32.), 64.) / 63., mod(q, 32.) / 31.);
  gl_Position = projectionMatrix * viewMatrix * vec4(w, 1.);
}
`;

export const POLY_VS = `
attribute vec3 aQ0;
attribute vec2 aQ1;
uniform vec3 uCell;
varying vec3 vP;
varying vec2 vU;
varying vec3 vN;
flat varying vec4 vS;
flat varying vec4 vI;
flat varying vec3 vC;
flat varying vec2 vT;  // towers: style 1 to 7 (see massing.js), and a number that differs from box to box
void main() {
  vec3 w = vec3(position.x + uCell.x + uCell.z * .5, position.y, position.z + uCell.y - uCell.z * .5);
  bool r = normal.y > .5;
  vP = w;
  vN = normal;
  vU = r ? w.xz : vec2(aQ0.x, position.y);
  float k = floor(aQ1.x);
  vS = vec4(r ? 40. : 14., r ? 40. : aQ0.y, aQ1.y, 0.);
  vI = vec4(k, fract(aQ1.x), r ? 4. : 0., 0.);
  vT = vec2(0., fract(aQ1.x * 7.31));
  float q = aQ0.z;
  vC = vec3(floor(q / 2048.) / 31., mod(floor(q / 32.), 64.) / 63., mod(q, 32.) / 31.);
  gl_Position = projectionMatrix * viewMatrix * vec4(w, 1.);
}
`;
