// How it flies. Partly a glider: height and speed are traded for each other and turning costs lift; the jets add the energy, and a lot
// of it on boost. The visitor's hand sets how far to bank and which way to point; the air does the rest.
//
//   start(p, yaw, speed)  begin        step(dt, hand)  one frame; hand = { x, y, flap, dive, land, idle }
//   S                     the state, for the camera, the sound and the interface
import { Vector3, Quaternion, Matrix4 } from 'three';
import * as solid from './solid.js';
import { Route } from './route.js';
import { EDGE } from '../place.js';
import { LEG } from './body.js';
const { sin, cos, tan, abs, max, min, exp, PI, hypot, atan2, asin, sqrt } = Math,
  cl = (x, a, b) => max(a, min(b, x)),
  mix = (a, b, t) => a + (b - a) * t,
  ss = (a, b, x) => ((x = cl((x - a) / (b - a), 0, 1)), x * x * (3 - 2 * x)),
  wrap = (a) => a - 2 * PI * Math.round(a / (2 * PI)),
  G = 9.81;
export const S = {
  p: new Vector3(), // where the body is
  vel: new Vector3(), // over the ground, m/s
  v: 16, // through the air, m/s
  yaw: 0, // heading; 0 is north, as the camera controls have it
  gam: 0, // angle of climb, radians
  bank: 0, // positive to the right
  load: 1, // what the wheels carry, in g
  q: new Quaternion(),
  beat: 0, // throttle, 0..1
  tuck: 0,
  slow: 0,
  flare: 0,
  stand: 0,
  turn: 0,
  look: 0,
  ruffle: 0,
  rough: 0, // of the air, 0..1
  rise: 0, // metres a second of rising air
  wall: 0, // how close something solid is, 0..1
  mode: 'air', // air, land (coming in), perch
  auto: false,
  height: 0, // above whatever is below
};
export const route = new Route();
export const weather = { gust: 0.3, sun: 0 }; // set by bird.js each frame: strength of gusts, heat of the roofs
let t = 0,
  br = 0, // rate of roll and of pitch
  gr = 0,
  burst = 0, // seconds of throttle left
  rest = 0,
  think = 0,
  spot = null, // where it means to land
  from = null,
  leap = 0,
  tries = 0, // seconds spent on trying
  still = 0,
  planned = -9,
  peek = 0,
  peekTo = 0;
const D = new Vector3(),
  N = new Vector3(),
  R = new Vector3(),
  U = new Vector3(),
  M = new Matrix4(),
  A = new Vector3();
const heading = (yaw, gam, out) => out.set(-sin(yaw) * cos(gam), sin(gam), -cos(yaw) * cos(gam));
// slow noise without a table
const drift = (x) => sin(x) * 0.55 + sin(x * 2.17 + 1.3) * 0.3 + sin(x * 4.73 + 4.1) * 0.15;

export function start(p, yaw, v = 16, gam = 0) {
  S.p.copy(p);
  Object.assign(S, { yaw, v, gam, bank: 0, load: 1, tuck: 0, slow: 0, flare: 0, stand: 0, ruffle: 0, mode: 'air', beat: 0 });
  br = gr = burst = leap = 0;
  spot = null;
  heading(yaw, gam, S.vel).multiplyScalar(v);
}
/** Hand the controls to the pilot: it finds its way to the route and goes round. fresh: start at the beginning of it */
export function glide(fresh) {
  S.auto = true;
  if (S.mode === 'perch') takeOff();
  if (fresh) {
    const a = route.at((route.s = 0)),
      b = route.at(4);
    start(new Vector3(a.x, a.h, a.z), atan2(-(b.x - a.x), -(b.z - a.z)), 16.5, 0);
  } else route.join(S.p);
}
export function takeOff() {
  if (S.mode !== 'perch') return;
  S.mode = 'air';
  S.v = 6.5;
  S.gam = 0.34;
  gr = br = 0;
  leap = 1.7;
}
/** Look for a flat roof (or the ground) to come down on, ahead rather than behind, near rather than far */
export function findPerch(reach = 85) {
  let best = 1e9,
    at = null;
  for (let r = 6; r < reach; r += 5)
    for (let a = -1.5; a <= 1.5; a += 0.15) {
      const x = S.p.x - sin(S.yaw + a) * r,
        z = S.p.z - cos(S.yaw + a) * r,
        h = solid.top(x, z);
      if (h > S.p.y - 1 || S.p.y - h > r * 1.1 + 6 || !solid.flat(x, z)) continue;
      // the edge of a roof has the view
      let edge = 9;
      for (let d = 2.5; d < 9; d += 1.6) if (solid.top(x - sin(S.yaw) * d, z - cos(S.yaw) * d) < h - 4) edge = min(edge, d);
      const c = r + abs(a) * 26 + edge * 2.2 + (S.p.y - h) * 0.35;
      if (c < best) [best, at] = [c, new Vector3(x, h, z)];
    }
  return at;
}
export function land() {
  if (S.mode !== 'air') return false;
  spot = findPerch();
  if (!spot) return false;
  S.mode = 'land';
  from = null;
  tries = 0;
  return true;
}
// what steers when nobody does
function pilot(dt, hand) {
  const near = S.v * 1.05 + 9,
    a = route.aim(S.p, near);
  if (t - planned > 2.2) {
    planned = t;
    if (route.off < 160) route.clear();
  }
  A.set(a.x - S.p.x, a.h - S.p.y, a.z - S.p.z);
  const lost = route.off > 90;
  if (lost) A.y = max(A.y, max(70, solid.top(S.p.x + S.vel.x * 2, S.p.z + S.vel.z * 2) + 18) - S.p.y);
  const l = hypot(A.x, A.z),
    dy = wrap(atan2(-A.x, -A.z) - S.yaw),
    // the bank that carries it round the arc through that point
    need = atan2((2 * sin(cl(dy, -1.5, 1.5)) * S.v * S.v) / max(l, 8), G);
  hand.x = cl(-need / 1.05, -0.8, 0.8);
  const climb = atan2(A.y, l);
  hand.y = climb > 0 ? min(1, climb / 0.6) : max(-1, climb / 0.95);
  hand.flap = climb > 0.16 ? 0.6 : 0;
  hand.dive = climb < -0.26 ? 0.35 : 0;
}
export function step(dt, hand) {
  dt = min(dt, 0.1);
  for (let n = Math.ceil(dt / 0.021), i = 0; i < n; i++) tick(dt / n, hand);
}
const own = { x: 0, y: 0, flap: 0, dive: 0 };
function tick(dt, hand) {
  t += dt;
  if (S.auto && S.mode !== 'perch') {
    pilot(dt, own);
    hand = own;
  }
  if (S.mode === 'perch') return perch(dt, hand);
  let { x, y, flap, dive } = hand;
  const p = S.p,
    below = solid.top(p.x, p.z);
  S.height = p.y - (p.y > below - 1 ? max(below, 0) : 0);

  // ---- coming in to land ----
  let brake = 0;
  if (S.mode === 'land' && (tries += dt) > 14) S.mode = 'air'; // it cannot be reached; give up
  if (S.mode === 'land') {
    A.set(spot.x - p.x, spot.y + LEG - p.y, spot.z - p.z);
    const l = hypot(A.x, A.z),
      d = A.length();
    if (hand.flap > 0.5 && !S.auto) S.mode = 'air';
    else if (!from && d < 24) from = glidepath(d);
    if (from) return touchDown(dt);
    x = cl((-wrap(atan2(-A.x, -A.z) - S.yaw) * 2.6) / 1.05, -1, 1);
    const g = atan2(A.y + min(l * 0.12, 3), l);
    y = g > 0 ? g / 0.6 : g / 0.95;
    brake = ss(60, 12, d);
    flap = S.v < 7 ? 0.7 : 0;
    dive = 0;
    // gone past it: look for another
    if (abs(wrap(atan2(-A.x, -A.z) - S.yaw)) > 1.9 && !(spot = findPerch())) S.mode = 'air';
  }

  // ---- see what is coming ----
  let bankT = x * 1.08,
    gamT = y > 0 ? y * 0.62 : y * 0.95;
  gamT += flap * 0.24 - dive * 0.75;
  think -= dt;
  const far = max(20, S.v * 1.9);
  heading(S.yaw, S.gam, D);
  let danger = 0;
  // on the planned way everything has been thought of already; reflexes would only spoil it
  const sure = S.auto && route.off < 6;
  S.wall = 0;
  if (!sure && (S.mode !== 'land' || S.height > 6)) {
    const f = solid.free(p.x, p.y, p.z, D.x, D.y, D.z, far);
    if (f < far) {
      danger = 1 - f / far;
      const hx = p.x + D.x * (f + 3),
        hz = p.z + D.z * (f + 3),
        over = solid.top(hx, hz) + 3 - p.y; // how much higher it would have to be
      if (over < f * 0.55 + 1.5 && over < 14) gamT = max(gamT, atan2(over + 2.5, max(f - 2, 3)) * 1.25);
      else {
        // turn to the side that is open
        let side = 0;
        for (const a of [0.35, 0.7, 1.1, 1.6]) {
          heading(S.yaw + a, 0, N);
          const l = solid.free(p.x, p.y, p.z, N.x, 0, N.z, far * 1.4);
          heading(S.yaw - a, 0, N);
          const r = solid.free(p.x, p.y, p.z, N.x, 0, N.z, far * 1.4);
          side += (r - l) / a;
        }
        // stay with a turn already begun
        side = side + S.bank * 60 + x * 25 > 0 ? 1 : -1;
        const k = ss(0.12, 0.75, danger);
        bankT = mix(bankT, side * 1.2, k);
        gamT = mix(gamT, max(gamT, 0.12), k);
        brake = max(brake, k * 0.6);
      }
    }
    // and a gentle shoulder away from walls alongside
    S.wall = solid.away(p, 9, N);
    if (S.wall > 0) {
      const r = N.x * cos(S.yaw) - N.z * sin(S.yaw); // how far to the right "away" points
      bankT = cl(bankT + r * S.wall * 0.55, -1.2, 1.2);
    }
  }
  // never into the street
  const floor = S.mode === 'land' ? -9 : 1.6 + S.v * 0.05,
    fall = p.y - (p.y > below ? max(below, 0) : 0);
  if (fall < floor + 7 && S.mode !== 'land') gamT = max(gamT, mix(0.1, -0.5, ss(floor, floor + 7, fall)));

  // ---- the air ----
  const g = weather.gust,
    roll = drift(t * 1.9) * g,
    heave = drift(t * 1.3 + 40) * g;
  S.rough = g * (0.4 + 0.6 * abs(drift(t * 0.6 + 9)));
  if ((peek -= dt) < 0) {
    peek = 1.1;
    peekTo = weather.sun > 0.02 && S.height > 6 && p.y < 420 ? solid.roofs(p.x, p.z) : 0;
  }
  // over a wide hot roof the air goes up, and it goes up in lumps
  const lump = 0.55 + 0.45 * sin(p.x * 0.021 + 1.7) * sin(p.z * 0.019 + 0.4);
  S.rise += (peekTo * weather.sun * 3.4 * lump - S.rise) * (1 - exp(-dt * 0.9));

  // ---- turning and pitching ----
  const agile = 0.55 + 0.45 * ss(5, 13, S.v);
  br += ((bankT + roll * 0.22 - S.bank) * 26 * agile - br * 8.2) * dt;
  S.bank += br * dt;
  if (S.v < 9.5) gamT -= (9.5 - S.v) * 0.2 * (1 - 0.35 * S.beat); // too slow: the nose drops, however hard it pushes
  gr += ((gamT - S.gam) * 13 * agile - gr * 6.4) * dt;
  S.gam = cl(S.gam + gr * dt, -1.25, 0.85);
  const dyaw = (G * tan(cl(S.bank, -1.25, 1.25))) / max(S.v, 7.5);
  S.yaw = wrap(S.yaw - dyaw * dt);
  S.load += (cl(cos(S.gam) / max(cos(S.bank), 0.3) + (gr * S.v) / G, -0.5, 4) - S.load) * (1 - exp(-dt * 9));

  // ---- throttle: to climb, to gather speed, and in short bursts on the level ----
  const want = cl(flap, 0, 1),
    climb = ss(0.05, 0.3, S.gam) * ss(21, 15, S.v);
  if (S.v < 13.2 && burst <= 0 && !dive && brake < 0.3) burst = 1.6 + 1.4 * abs(sin(t * 3.1));
  if (rest > 0) rest -= dt;
  burst -= dt;
  leap -= dt;
  const power = max(want, climb, burst > 0 ? 0.62 : 0, leap > 0 ? 1 : 0, S.mode === 'land' ? brake * 0.35 : 0) * (1 - dive);
  S.beat += (power - S.beat) * (1 - exp(-dt * (power > S.beat ? 9 : 4.5)));
  S.tuck += (cl(max(dive, ss(-0.55, -1, S.gam) * 0.8) * ss(9, 14, S.v), 0, 1) - S.tuck) * (1 - exp(-dt * 5));

  // ---- energy ----
  const v = S.v,
    n = S.load;
  let drag =
    0.00185 * v * v * (1 - 0.42 * S.tuck) * (want > 0.5 ? 0.6 : 1) +
    (66 * n * n) / (v * v) +
    (v > 38 ? 0.02 * (v - 38) ** 2 : 0) +
    brake * (0.02 * v * v + 1);
  const push = S.beat * 4.6 * ss(24, 17, v) + (want > 0.5 ? 7 * ss(48, 30, v) : 0);
  S.v = cl(v + (-G * sin(S.gam) - drag + push) * dt, 3.6, 55);

  heading(S.yaw, S.gam, D);
  S.vel.copy(D).multiplyScalar(S.v);
  S.vel.y += S.rise + heave * 1.1 - 0.35 * (1 - S.beat);
  S.vel.x += drift(t * 0.7 + 3) * g * 1.3;
  S.vel.z += drift(t * 0.8 + 17) * g * 1.3;
  move(dt);
  p.x = cl(p.x, EDGE.west, EDGE.east);
  p.z = cl(p.z, EDGE.north, EDGE.south);
  if (p.y > 850) {
    p.y = 850;
    S.gam = min(S.gam, 0);
  }
  if (p.y < 1.1) {
    p.y = 1.1;
    S.gam = max(S.gam, 0.05);
  }
  S.ruffle *= exp(-dt * 2.2);

  // ---- slow and close above a roof: come down on it ----
  if (S.mode === 'air' && !S.auto && leap < -1 && !flap && y < 0.35 && S.v < 9.5 && S.height < 5 && solid.flat(p.x, p.z)) {
    spot = findPerch(14) || new Vector3(p.x, below, p.z);
    S.mode = 'land';
    from = null;
  }
  S.slow += (ss(14, 8, S.v) - S.slow) * (1 - exp(-dt * 3));
  S.flare += ((S.mode === 'land' ? ss(14, 3, hypot(spot.x - p.x, spot.z - p.z)) : 0) - S.flare) * (1 - exp(-dt * 5));
  S.stand += (0 - S.stand) * (1 - exp(-dt * 6));
  S.turn = cl(S.bank / 0.9, -1, 1);
  S.look += (cl(x, -1, 1) * 0.5 - S.look) * (1 - exp(-dt * 3));
  face(S.yaw, S.gam + 0.045 + S.slow * 0.06 + S.flare * 0.2 - S.tuck * 0.03 - S.beat * 0.05, S.bank);
}
// One step through the air. Whatever is solid is never entered: it keeps the part of its motion that leads along
// the wall, turns to follow it, and is carried up over a ledge that is within reach.
const SIZE = 1.05,
  ROUND = Array.from({ length: 6 }, (_, i) => [1.6 * cos((i * PI) / 3), 1.6 * sin((i * PI) / 3)]), // room for its length
  CIRCLE = Array.from({ length: 24 }, (_, i) => [cos((i * PI) / 12), sin((i * PI) / 12)]);
function move(dt) {
  const p = S.p,
    { x: vx, y: vy, z: vz } = S.vel,
    clear = (x, y, z) => !solid.hit(x, y, z, SIZE) && !ROUND.some(([a, b]) => solid.hit(x + a, y, z + b, SIZE)),
    go = (x, y, z) => clear(p.x + x * dt, p.y + y * dt, p.z + z * dt) && p.set(p.x + x * dt, p.y + y * dt, p.z + z * dt);
  if (go(vx, vy, vz)) return;
  S.ruffle = 1;
  // which way is open
  let nx = 0,
    nz = 0;
  for (const [c, s] of CIRCLE)
    for (const r of [1.8, 3.4])
      if (clear(p.x + c * r, p.y, p.z + s * r)) {
        nx += c / r;
        nz += s / r;
      }
  const l = hypot(nx, nz);
  if (!clear(p.x, p.y, p.z)) {
    // the map has just learnt of something here: leave it quickly, but by flying, the shortest way
    const up = solid.top(p.x, p.z) + SIZE + 0.05 - p.y;
    let r = 3.2,
      out = null;
    for (; !out && r < 40; r += 1.4) out = CIRCLE.find(([c, s]) => clear(p.x + c * r, p.y, p.z + s * r));
    if (out && r < up) p.set(p.x + out[0] * 16 * dt, p.y, p.z + out[1] * 16 * dt);
    else p.y += min(16 * dt, max(up, 0));
    return;
  }
  if (l > 0.02) {
    nx /= l;
    nz /= l;
    const into = min(vx * nx + vz * nz, 0),
      tx = vx - nx * into,
      tz = vz - nz * into,
      ledge = solid.top(p.x + vx * 0.12, p.z + vz * 0.12) + SIZE + 0.1 - p.y;
    // a parapet: scramble up it
    if (ledge > 0 && ledge < 3.4 && !(vy < -3) && go(tx * 0.5, 7, tz * 0.5)) {
      S.gam = max(S.gam, 0.2);
      gr = max(gr, 0);
    } else if (!go(tx, vy, tz) && !go(tx + nx, 0, tz + nz) && !go(nx * 3, 0, nz * 3)) go(0, 3, 0) || go(0, -3, 0);
    // follow the wall rather than lean on it
    const turn = hypot(tx, tz) > 0.3 ? wrap(atan2(-tx, -tz) - S.yaw) : 0.6;
    S.yaw = wrap(S.yaw + cl(turn, -3.2 * dt, 3.2 * dt));
    S.v = max(S.v + (into * 1.6 - 1) * dt, 7);
  } else {
    // a floor or the underside of a bridge
    S.gam += (0 - S.gam) * min(1, dt * 10);
    gr = 0;
    if (!go(vx, 0, vz) && !go(vx, 2.5, vz)) go(vx, -2.5, vz);
  }
}
// orientation: x forward, y up, z right
function face(yaw, pitch, bank) {
  heading(yaw, pitch, D);
  R.set(cos(yaw), 0, -sin(yaw));
  U.crossVectors(R, D);
  // lean over: the right side goes down in a right turn
  const c = cos(bank),
    s = sin(bank);
  N.copy(R).multiplyScalar(c).addScaledVector(U, -s);
  U.multiplyScalar(c).addScaledVector(R, s);
  M.makeBasis(D, U, N);
  S.q.setFromRotationMatrix(M);
}
// the last stretch is one curve that leaves with the speed it has and arrives with almost none; null if something is in the way
function glidepath(d) {
  const T = cl((2 * d) / (S.v + 1.5), 0.9, 3.4),
    f = { p: S.p.clone(), v: S.vel.clone(), to: new Vector3(spot.x, spot.y + LEG, spot.z), T, t: 0 };
  f.end = new Vector3().subVectors(f.to, f.p).setY(0).normalize().multiplyScalar(1.4).setY(-1.6);
  for (let k = 0.08; k < 0.9; k += 0.08) if (along(f, k, A) && solid.hit(A.x, A.y, A.z, 0.1)) return null;
  return f;
}
const along = (f, k, out) => {
  const a = k * k,
    b = a * k;
  return out
    .copy(f.p)
    .multiplyScalar(2 * b - 3 * a + 1)
    .addScaledVector(f.v, (b - 2 * a + k) * f.T)
    .addScaledVector(f.to, 3 * a - 2 * b)
    .addScaledVector(f.end, (b - a) * f.T);
};
function touchDown(dt) {
  const f = from;
  f.t += dt / f.T;
  const k = min(f.t, 1);
  S.vel.copy(S.p);
  along(f, k, S.p);
  S.vel.subVectors(S.p, S.vel).divideScalar(max(dt, 1e-3));
  S.v = S.vel.length();
  const way = hypot(S.vel.x, S.vel.z),
    turn = wrap(atan2(-S.vel.x, -S.vel.z) - S.yaw) * ss(1, 4, way) * (1 - exp(-dt * 6));
  S.yaw = wrap(S.yaw + turn);
  S.beat = mix(0.85, 0.2, k * k);
  S.flare = ss(0.1, 0.5, k) * (1 - ss(0.88, 1, k));
  S.stand = ss(0.8, 1, k);
  S.bank += (cl((-turn / max(dt, 1e-3)) * 0.35, -0.7, 0.7) - S.bank) * (1 - exp(-dt * 6));
  S.turn = S.bank;
  S.tuck *= exp(-dt * 6);
  S.slow = 1;
  S.gam *= exp(-dt * 3);
  S.height = S.p.y - spot.y;
  face(S.yaw, S.gam * (1 - S.flare) + 0.03 + S.flare * 0.24, S.bank);
  if (k >= 1) {
    S.mode = 'perch';
    S.v = 0;
    S.vel.set(0, 0, 0);
    S.beat = 0;
    still = 0;
    from = null;
  }
}
let glance = 0,
  gaze = 0;
function perch(dt, hand) {
  still += dt;
  S.stand += (1 - S.stand) * (1 - exp(-dt * 5));
  S.flare *= exp(-dt * 6);
  S.beat *= exp(-dt * 6);
  S.slow *= exp(-dt * 3);
  S.load = 1;
  S.rise = 0;
  S.wall = 0;
  S.gam = S.bank = 0;
  S.height = 0;
  S.p.y = spot.y + LEG;
  // the pilot looks about
  if ((glance -= dt) < 0) {
    glance = 0.7 + Math.random() * 2.6;
    gaze = (Math.random() - 0.5) * 1.7;
  }
  S.look += (gaze - S.look) * (1 - exp(-dt * 9));
  S.ruffle *= exp(-dt * 1.7);
  face(S.yaw, 0, 0);
  if (still > 0.9 && (hand.flap > 0.3 || hand.y > 0.75)) takeOff();
}
