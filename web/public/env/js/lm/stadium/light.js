// What changes with the hour: the floodlights, how full the stands are, the phones held up in them. Shared by every material of the site.
import * as THREE from 'three';
import { Q } from '../../engine.js';
import { C, MASTS, HALF, FRONT, ROW, R, world } from './plan.js';
const v = (x) => ({ value: x });
const V = ([p, q], h) => {
  const [e, n] = world(p, q);
  return new THREE.Vector3(e, h, -n);
};
export const HEADS = MASTS.map((m) => V(m.at, m.h + 2.5));
export const U = {
  uFl: v(HEADS),
  uFlood: v(0), // the four masts, 0 .. 1
  uFull: v(0), // share of the seats taken
  uPhone: v(0), // share of the crowd with a light in the hand
  uCheer: v(0), // how much the crowd moves
  uClose: v(0), // 1 while the eye is among the seats: ribbons near it give way to close.js
  tBoard: v(null),
};
const f = (x) => x.toFixed(3),
  mid = V(C, 0),
  spot = V([0, 0], 0);
export const LIGHT = `
uniform vec3 uFl[4];
uniform float uFlood, uFull, uPhone, uCheer, uClose;
const vec3 MID = vec3(${f(mid.x)}, 0., ${f(mid.z)}), SPOT = vec3(${f(spot.x)}, 0., ${f(spot.z)}), COOL = vec3(1., .985, .94);
const float FRONT = ${f(FRONT)}, ROW = ${f(ROW)}, SEAT = .52, STRAIGHT = ${f(HALF / 6)};
// light from the four masts at P; a little of it comes back from the grass and the stands
vec3 flood(vec3 P, vec3 N) {
  if (uFlood < .003) return vec3(0.);
  float s = 0.;
  for (int i = 0; i < 4; i++) {
    vec3 L = uFl[i] - P, A = normalize(uFl[i] - SPOT);
    float d2 = dot(L, L);
    L /= sqrt(d2);
    s += smoothstep(.70, .97, dot(L, A)) * max(dot(N, L), 0.) * 23000. / d2;
  }
  float r = length(P.xz - MID.xz);
  s *= mix(1., .07, smoothstep(${f(R + 0.5)}, ${f(R + 4)}, r) * smoothstep(34., 24., P.y));  // the stands keep it from the streets
  return COOL * uFlood * (s * .62 + .10 * smoothstep(${f(R + 1)}, ${f(R - 4)}, r) * smoothstep(75., 30., P.y));
}
`;
const ss = (a, b, x) => {
  x = Math.max(0, Math.min(1, (x - a) / (b - a)));
  return x * x * (3 - 2 * x);
};
// a match in the evening: gates open after five, players warm up from half past six, kick-off at seven, everybody gone by eleven
export function evening(h, night) {
  U.uFull.value = 0.92 * ss(17.2, 18.7, h) * (1 - ss(21.2, 22.7, h));
  U.uFlood.value = ss(17.5, 18, h) * (1 - ss(22.6, 23.2, h));
  U.uPhone.value = 0.026 * ss(18.2, 18.9, h) * (1 - ss(21.4, 22.4, h));
  U.uCheer.value = ss(18.6, 19, h) * (1 - ss(21, 21.4, h));
}
// how far round the eye the seats and people are modelled one by one (close.js), less on phones; and the melting of one into the other
export const CLOSE = Q.near < 2000 ? 7.5 : 11.5;
export const MELT = `smoothstep(${(CLOSE * 0.78).toFixed(2)}, ${CLOSE.toFixed(1)}, `;
// eyes, brows and a mouth on a head; h: to the side, up from the middle, forward; metres
export const FACE = `
vec3 face(vec3 a, vec3 h) {
  if (h.z < .03) return a;
  float x = abs(h.x), px = 1.2 * fwidth(h.y) / .008;
  a = mix(a, vec3(.016, .013, .012), .92 * smoothstep(1.2 + px, .7, length(vec2(x - .035, h.y - .016) / vec2(.0135, .0085))) / (1. + px));
  a = mix(a, vec3(.03, .022, .018), .75 * smoothstep(1.2 + px, .6, length(vec2(x - .036, h.y - .039 + x * .12) / vec2(.018, .0045))) / (1. + px));
  return mix(a, a * vec3(.62, .36, .34), .85 * smoothstep(1.2 + px, .7, length(vec2(x, h.y + .055 - x * x * 6.) / vec2(.025, .0065))) / (1. + px));
}
`;
