// Street lamps: every one a little different in colour, strength and age. Near ones have a body, a glare and, in thick air, a halo; far ones are soft points.
export const LAMP_VS = `
attribute vec3 aL;  // x: strength, 1 for a tall trunk-road lamp
uniform vec3 uEye;
uniform float uNight, uRain, uWet, uTime, uHaze;
uniform vec2 uRes;
varying vec3 vC;
varying vec4 vS;   // share of the sprite taken by the lamp, strength of the halo, softness, turn
float h(float n) { return fract(sin(n) * 43758.5453); }
void main() {
  vec4 q = projectionMatrix * viewMatrix * vec4(position, 1.);
  gl_Position = q;
  float n = dot(floor(position.xz * 2.), vec2(12.9898, 78.233)) * .01, a = h(n), b = h(n + 1.7), c = h(n + 5.1), e = h(n + 9.3);
  float street = h(dot(floor(position.xz / 420.), vec2(3.17, 7.93)));  // whole streets were relamped together
  vec3 col = street < .42 ? vec3(1., .56, .21) : street < .72 ? vec3(1., .80, .56) : street < .9 ? vec3(.92, .96, 1.) : vec3(.80, 1., .86);
  col = mix(col, b < .5 ? vec3(1., .60, .26) : vec3(.96, .95, .92), step(.86, a));
  float d = length(position - uEye), thick = clamp(uHaze + uRain * .7, 0., 1.);
  float s = uRes.y * projectionMatrix[1][1] * .5 / d;   // pixels to a metre
  float bright = mix(.45, 1.7, b * b) * (c > .965 ? .0 : 1.) * (c < .02 ? .55 + .45 * step(.2, sin(uTime * 17. + a * 90.) * sin(uTime * 5.3)) : 1.);
  float k = sqrt(aL.x);
  if (aL.x < .4) col = mix(col, a < .5 ? vec3(.86, 1., .92) : vec3(1., .70, .38), .8);  // tubes and small bulbs on the lanes
  float core = clamp(s * k * mix(.34, .62, e), 1.5 + (.4 + .9 * k) * b * b, 22.);
  float halo = (2.3 + 3.8 * thick) * mix(.75, 1.35, a);
  float px = min(core * halo, 150.);
  gl_PointSize = px;
  vS = vec4(core / px, mix(.045, .20, thick), mix(1.6, 3.4, e), a * 6.28);
  // seen from above or far away the shade hides most of the bulb
  vec3 v = normalize(uEye - position);
  float cut = mix(1., .40, smoothstep(.05, .75, v.y));
  // a lamp smaller than its dot is dimmed by the share it fills; one that fills many pixels is a lit panel, not a spark
  float dim = clamp(s * .85 / core, .02, 1.);
  vC = col * uNight * bright * mix(.5, 1., k) * cut * mix(34., 9., smoothstep(2., 12., core)) * (dim * mix(.62, 1., smoothstep(.03, .22, dim)) + .010);
  vC *= mix(.38, 1., max(smoothstep(.3, .9, aL.x), smoothstep(.08, .4, dim)));  // small lamps far away keep their colour instead of burning out
  vC *= exp(-d * (.00003 + .00032 * thick)) * smoothstep(26000., 9000., d);
  if (uNight < .02 || bright < .01 || d > 26000.) gl_Position = vec4(2., 2., 2., 1.);
}
`;
export const LAMP_FS = `precision highp float;
varying vec3 vC;
varying vec4 vS;
void main() {
  vec2 p = gl_PointCoord * 2. - 1.;
  float r = length(p);
  if (r > 1.) discard;
  float x = r / vS.x;
  float a = exp(-pow(x, vS.z) * 1.1);
  float h = (1. - r) * (1. - r) / (1. + x * x * .22);
  // six faint blades, as an eye or a lens draws them
  float t = atan(p.y, p.x) + vS.w, st = pow(abs(cos(t * 3.)), 60.) * (1. - r) * (1. - r) * .22 * step(.02, 1. - vS.x * 1.2);
  gl_FragColor = vec4(vC * a + vC * (h + st) * vS.y * mix(vec3(1.), vec3(1., .92, .84), r), 0.);
}
`;
