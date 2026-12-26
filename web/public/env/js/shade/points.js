// Lamps seen as points: red aviation beacons and the scattered small lights of the whole city. Drawn after the haze, so a lamp on a
// roof edge glows against the sky as well, with its own test against the depth picture and its own share of haze.
export const POINT_VS = `
precision highp float;
attribute vec4 aP;  // where, and strength
attribute vec4 aC;  // colour, and rhythm: 0 steady lamp of the city, 1 main beacon, 2 steady one, 3 one of the lesser ones; the fraction is the tower's seed
uniform sampler2D tD;
uniform vec3 uEye;
uniform vec4 uNF;  // near, far, picture width and height
uniform vec4 uAir;  // haze per metre, how dark it is, how thick the air is 0..1, time
varying vec3 vC;
varying vec3 vK;  // radius of the bright core as a share of the sprite, share of light in the halo, how far the dot covers what is behind
float Z(vec2 u) {
  float z = textureLod(tD, u, 0.).r;
  return uNF.x * uNF.y / (uNF.y - z * (uNF.y - uNF.x));
}
void main() {
  gl_Position = vec4(2., 2., 2., 1.);
  gl_PointSize = 1.;
  vC = vec3(0.);
  if (aP.w <= 0.) return;
  vec3 v = aP.xyz - uEye;
  float d = length(v);
  bool red = aC.w >= 1.;
  float reach = mix(3500., 26000., smoothstep(.40, .72, aP.w));  // the lamps of lower towers do not carry as far
  float on = red ? smoothstep(reach, reach * .6, d) : smoothstep(420., 1100., d) * smoothstep(21000., 12000., d);
  float s = fract(aC.w);
  if (aC.w >= 2.) on *= smoothstep(2400., 1100., d);  // far away one lamp stands for the tower
  if (red) {  // the same rhythm as beat() in shade/high.js
    float t = fract(uAir.w / mix(1.7, 3.6, fract(s * 37.3)) + s * 11.);
    on *= (aC.w >= 2. && aC.w < 3.) || fract(s * 5.3) < .3 ? .7 : smoothstep(0., .16, t) * smoothstep(.62, .22, t);
  }
  else on *= 1. + 4.6 * uAir.z;  // with the walls gone grey, lamps are what is left of the city
  on *= uAir.y * aP.w;
  if (on < .003) return;
  vec4 q = projectionMatrix * viewMatrix * vec4(aP.xyz, 1.);
  if (q.w < 1. || abs(q.x) > q.w * 1.05 || abs(q.y) > q.w * 1.05) return;
  // four looks at the depth picture: a lamp half behind an edge is half there
  vec2 u = q.xy / q.w * .5 + .5, px = 1. / uNF.zw;
  float zl = q.w * .997 - 1.2, seen = 0.;
  seen += step(zl, Z(u + vec2(-.8, .5) * px)) + step(zl, Z(u + vec2(.9, .4) * px));
  seen += step(zl, Z(u + vec2(-.4, -.9) * px)) + step(zl, Z(u + vec2(.5, 1.6) * px));
  if (seen < .5) return;
  float H = 850., y0 = max(uEye.y, 0.), dy = v.y;
  float I = abs(dy) > 1. ? H * (exp(-y0 / H) - exp(-max(aP.y, 0.) / H)) / dy * d : exp(-y0 / H) * d;
  // light that the haze scatters aside still arrives as a glow, so lamps outlast the walls they hang on, most of all in rain
  float hz = min(uAir.x, 1.2e-4) + .30 * max(uAir.x - 1.2e-4, 0.);
  vec3 T = exp(-I * hz * vec3(.62, .84, 1.16));
  float k = uNF.w / 1080., core = red ? clamp(1500. * k / d, 1.35 * k + .4, 4.5 * k + .8) : clamp(1700. * k / d, 1.1 * k + .35, 3.2 * k + .6);
  float halo = (red ? 5.5 : 3.6) + 3.5 * uAir.z;
  gl_PointSize = min(core * 2. * halo, 90.);
  gl_Position = q;
  // a lamp smaller than the smallest dot is drawn dimmer instead, but never as faint as it truly is: the eye picks lamps out of the dark
  float far = red ? 1. / (1. + pow(d / 7000., 1.4)) : 1. / (1. + pow(d / 5200., 1.4));
  if (red) far *= 1. + .9 * smoothstep(1500., 5000., d);
  vC = aC.rgb * T * on * seen * .25 * far;
  vK = vec3(1. / halo, (red ? .05 : .022) + .05 * uAir.z, (red ? .85 : .5) * min(on * 3., 1.) * seen * .25 * T.g);
}
`;
export const POINT_FS = `
precision highp float;
varying vec3 vC, vK;
void main() {
  float r = length(gl_PointCoord - .5) * 2., c = r / vK.x;
  float core = exp(-c * c * 1.1), a = core + vK.y * pow(max(1. - r, 0.), 2.5);
  gl_FragColor = vec4(vC * a, core * vK.z);
}
`;
