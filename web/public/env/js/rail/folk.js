// People of the stations. Every one follows a route with a timetable: in from the street, through the gates, up the moving stairway, into a queue
// before a platform door, aboard when the train comes; others get off and leave the same way. They are drawn with the people of the streets
// (../mod/people.js); the simple figure at the top rides in the trains.
import * as engine from '../engine.js';
import { lead, outfitOf, strideOf } from '../mod/people.js';
import { ACT } from '../traffic/wardrobe.js';
import { time } from './shape.js';
export const moving = engine.moving || ((m) => m); // lets the antialiasing know that these things move
export const PART = { skin: 0, shirt: 1, legs: 2, hair: 3, shoe: 4, bag: 5 };
// A person 1.68 m tall facing +u in frame F. sit = 1: on a seat 0.45 m high
export function figure(B, F, { sit = 0, li = 1, step = 0, sides = 6 } = {}) {
  const ring = (part, rows, limb = 0) => {
    B.part = part + limb * 16;
    B.col = [255, 255, 255];
    B.light = li;
    const o = B.at;
    rows.forEach(([u, v, h, a, b], r) => {
      const p = rows[Math.max(r - 1, 0)],
        q = rows[Math.min(r + 1, rows.length - 1)],
        O = F(0, 0, 0);
      for (let i = 0; i <= sides; i++) {
        const t = (i / sides) * 2 * Math.PI,
          c = Math.cos(t),
          s = Math.sin(t),
          n = F(c / (a + 0.02), s / (b + 0.02), (-(q[3] - p[3]) / Math.max(q[2] - p[2], 0.02)) * 6).map((x, k) => x - O[k]),
          l = Math.hypot(...n);
        B.put(
          F(u + c * a, v + s * b, h),
          n.map((x) => x / l),
          t,
          h,
        );
      }
    });
    for (let r = 0; r + 1 < rows.length; r++)
      for (let i = 0; i < sides; i++) {
        const a = o + r * (sides + 1) + i,
          b = a + sides + 1;
        B.i.push(a, a + 1, b + 1, a, b + 1, b);
      }
  };
  const y = sit ? -0.38 : 0,
    P = PART;
  for (const s of [-1, 1]) {
    const v = s * 0.095,
      k = s * step * 0.16;
    if (sit) {
      ring(P.legs, [
        [0.4, v, 0.05, 0.05, 0.05],
        [0.38, v, 0.46, 0.065, 0.065],
        [0.34, v, 0.5, 0.06, 0.06],
      ]);
      ring(P.legs, [
        [0.4, v, 0.44, 0.03, 0.07],
        [0.0, v, 0.52, 0.09, 0.085],
      ]);
    } else
      ring(
        P.legs,
        [
          [k, v, 0.04, 0.05, 0.05],
          [k * 0.5, v, 0.48, 0.062, 0.062],
          [0, v * 0.95, 0.88, 0.085, 0.085],
        ],
        s < 0 ? 1 : 2,
      );
    ring(
      P.shoe,
      [
        [k + 0.04, v, 0, 0.12, 0.05],
        [k + 0.02, v, 0.07, 0.07, 0.045],
      ],
      sit ? 0 : s < 0 ? 1 : 2,
    );
    // short sleeves
    ring(P.shirt, [
      [0.012 - k * 0.3, s * 0.222, y + 1.19, 0.056, 0.054],
      [0, s * 0.195, y + 1.4, 0.066, 0.058],
    ]);
    ring(P.skin, [
      [0.12 - k, s * 0.23, y + 0.86, 0.032, 0.03],
      [0.02 - k * 0.5, s * 0.235, y + 1.12, 0.04, 0.04],
      [0, s * 0.2, y + 1.38, 0.055, 0.05],
    ]);
  }
  ring(P.shirt, [
    [0, 0, y + 0.84, 0.1, 0.155],
    [0.01, 0, y + 1.05, 0.095, 0.14],
    [0, 0, y + 1.3, 0.115, 0.19],
    [-0.01, 0, y + 1.42, 0.07, 0.13],
    [0, 0, y + 1.46, 0.045, 0.05],
  ]);
  ring(P.skin, [
    [0.005, 0, y + 1.44, 0.045, 0.045],
    [0.015, 0, y + 1.52, 0.075, 0.065],
    [0.015, 0, y + 1.6, 0.085, 0.075],
    [0, 0, y + 1.68, 0.04, 0.04],
  ]);
  ring(P.hair, [
    [-0.045, 0, y + 1.49, 0.05, 0.07],
    [-0.02, 0, y + 1.58, 0.088, 0.086],
    [-0.012, 0, y + 1.66, 0.082, 0.078],
    [-0.01, 0, y + 1.72, 0.02, 0.02],
  ]);
  B.part = 0;
}
// colours of clothes, by a number per person
export const DRESS = `
vec3 dress(float part, float h) {
  vec3 q = vec3(fract(h * 7.13), fract(h * 23.7), fract(h * 61.9));
  if (part < .5) return mix(vec3(.34, .19, .12), vec3(.60, .39, .27), q.x);
  if (part < 1.5) {
    if (q.x < .34) return vec3(.70, .70, .68) * (.7 + .3 * q.y);
    if (q.x < .52) return vec3(.03, .035, .045) + .04 * q.y;
    if (q.x < .64) return vec3(.10, .17, .33);
    if (q.x < .74) return vec3(.36, .47, .60);
    if (q.x < .82) return vec3(.62, .30, .34);
    if (q.x < .89) return vec3(.55, .13, .08);
    if (q.x < .95) return vec3(.16, .32, .22);
    return vec3(.70, .52, .12);
  }
  if (part < 2.5) return q.y < .4 ? vec3(.025, .03, .04) : q.y < .72 ? vec3(.06, .09, .17) : q.y < .88 ? vec3(.30, .26, .20) : vec3(.18, .18, .19);
  if (part < 3.5) return q.z < .9 ? vec3(.012, .010, .009) : vec3(.10, .05, .03);
  return q.y < .5 ? vec3(.02) : vec3(.55);
}
`;

// ---- routes ----
// P: rows of [u, v, h, seconds to wait there, heading while waiting, speed on the way there, 1 = carried by a moving stairway].
// Returns [t, x, y, h, heading, carried] for every corner, t from t0 on.
export function route(F, ang, t0, P) {
  const K = [];
  let t = t0,
    last = null;
  for (const [u, v, h, wait = 0, face = 0, speed = 1.3, ride = 0] of P) {
    const q = F(u, v, h);
    if (last) t += Math.hypot(q[0] - last[0], q[1] - last[1]) / speed;
    K.push(t, ...q, ang + face, ride);
    if (wait) K.push((t += wait), ...q, ang + face, 0);
    last = q;
  }
  return K;
}
const span = (K) => K[K.length - 6] - K[0];
// the same route begun so that it ends at t
export const ending = (F, ang, t, P) => {
  const K = route(F, ang, 0, P),
    d = t - K[K.length - 6];
  for (let i = 0; i < K.length; i += 6) K[i] += d;
  return K;
};
export { span };
const crowds = new Map(); // station -> { x, y, half, who: [{ K, T, clock, off, seed, who: outfit, li }] }
// T = the route starts again after so many seconds; clock() tells the time on that round, otherwise the station's own clock plus off
export function add(S, K, { T = span(K), clock = null, off = 0, li = 0.8, seed = 0.5, phone = 0, sit = 0 } = {}) {
  crowds.has(S) || crowds.set(S, { x: S.x, y: S.y, half: S.half, who: [] });
  const who = outfitOf(Math.abs((Math.sin(seed * 9187.3) * 43758.5453) % 1), sit ? 'sit' : 'walk', phone ? ACT.phone : null);
  crowds.get(S).who.push({ K: Float64Array.from(K), n: K.length / 6, T, clock, off, li, seed, who, sit, i: 0 });
}
export const count = () => [...crowds.values()].reduce((n, c) => n + c.who.length, 0);

let built = false;
export const build = () => (built = true);
export const stats = { shown: 0 };
const P = [0, 0, 0, 0, 0];
// where a person is at time t of the round: x, y, h, heading, carried; false while out of sight
function at(w, t) {
  const { K, n } = w;
  const end = K[(n - 1) * 6];
  if (t > end) t -= w.T;
  if (t < K[0]) t += w.T;
  if (t > end) return false;
  let i = w.i;
  if (K[i * 6] > t) i = 0;
  while (i < n - 2 && K[(i + 1) * 6] <= t) i++;
  w.i = i;
  const a = i * 6,
    b = a + 6,
    f = Math.max(0, Math.min(1, (t - K[a]) / Math.max(K[b] - K[a], 1e-6)));
  for (let k = 0; k < 4; k++) P[k] = K[a + 1 + k] + (K[b + 1 + k] - K[a + 1 + k]) * f;
  P[4] = K[b + 5];
  return true;
}
export function update(dt, eye, range, share) {
  stats.shown = 0;
  if (!built) return;
  const now = time();
  for (const c of crowds.values()) {
    if (Math.hypot(c.x - eye.x, eye.y - 15, c.y + eye.z) > c.half + range) continue;
    const m = Math.floor(c.who.length * share);
    for (let j = 0; j < m; j++) {
      const w = c.who[j],
        t = w.clock ? w.clock() : (now + w.off) % w.T;
      // a look a little ahead and a little back rounds the corners and gives heading and pace
      if (!at(w, t + 0.35)) continue;
      const x1 = P[0],
        y1 = P[1],
        h1 = P[2];
      if (!at(w, t)) continue;
      const still = P[3],
        ride = P[4];
      let x = P[0],
        y = P[1],
        h = P[2];
      const dx = x1 - x,
        dy = y1 - y,
        pace = Math.hypot(dx, dy) / 0.35;
      x += dx * 0.5;
      y += dy * 0.5;
      h += (h1 - h) * 0.5;
      const yaw = pace > 0.25 ? Math.atan2(dy, dx) : still,
        d = Math.hypot(x - eye.x, h + 1 - eye.y, y + eye.z);
      if (d > range) continue;
      if (w.yaw === undefined || pace > 6) w.yaw = yaw;
      let turn = ((yaw - w.yaw + 9.42478) % 6.28319) - 3.14159;
      if (turn < -3.14159) turn += 6.28319;
      w.yaw += turn * 0.12;
      const walk = ride || pace > 6 ? 0 : Math.min(1, pace / 0.7),
        v = Math.min(pace, 2);
      w.step = ((w.step ?? w.seed) + (walk * v * dt) / strideOf(v, w.seed, w.who)) % 64;
      lead(x, h, -y, w.yaw, walk, w.step, v, w.li, w.seed, w.who, w.sit ? 7 : 0);
      stats.shown++;
    }
  }
}
