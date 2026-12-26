// From how it is flying to how it looks: wheels up or down, the bars turned into the bend, jets opening, a body that hangs and sways.
import * as THREE from 'three';
import { bird, setPose, mark } from './draw.js';
const { sin, max, min, abs, exp } = Math,
  mix = (a, b, t) => a + (b - a) * t,
  cl = (x, a = 0, b = 1) => max(a, min(b, x)),
  V3 = THREE.Vector3;
export const LEG = 0.92; // height of the point it turns about above the road when it stands, metres
// all eased here, so callers may jump
const st = { beat: 0, tuck: 0, bank: 0, stand: 0, flare: 0, turn: 0, slow: 0, wind: 0, v: 0.5 };
const O = { fold: 1, steer: 0, spin: 0, roll: 0, thrust: 0.3, lift: 1, brake: 0, wind: 0.5 };
const M = new THREE.Matrix4(),
  X = new V3(),
  Y = new V3(),
  Z = new V3(),
  tmp = new V3();
let clock = 0;
const wob = (t, s) => sin(t * 1.3 + s) * 0.5 + sin(t * 2.1 + s * 2.7) * 0.3 + sin(t * 3.7 + s * 5.1) * 0.2;
/**
 * f: { beat: 0..1 of the throttle, tuck: 0..1 diving, bank: radians, stand: 0..1, flare: 0..1 braking to land, turn: -1..1,
 *      slow: 0..1, wind: 0..1 roughness of the air, v: speed in m/s }
 * at: the point it turns about; q: orientation (x forward, y up, z right)
 */
export function hold(f, at, q, dt) {
  clock += dt;
  const e = (k, r, x = f[k] ?? 0) => (st[k] += (x - st[k]) * (dt > 0 ? 1 - exp(-dt * r) : 1));
  e('beat', 5);
  e('tuck', 4);
  e('bank', 8);
  e('stand', 4);
  e('flare', 4);
  e('turn', 5);
  e('slow', 3);
  e('wind', 2);
  e('v', 3, cl((f.v ?? 16) / 34));
  const s = st,
    down = max(s.stand, s.flare);
  O.fold = 1 - cl(down * 1.25);
  O.steer = -s.turn * 0.42;
  O.spin += dt * mix(3, 26, O.fold);
  O.roll += dt * (f.v ?? 0) * 3.6 * s.stand;
  O.thrust = (0.3 + 0.7 * s.beat + 0.12 * s.v) * (1 - 0.92 * s.stand) * (1 - 0.4 * s.tuck) * (1 + 0.06 * sin(clock * 41));
  O.lift = mix(1, 0.16, s.stand) * (0.92 + 0.08 * sin(clock * 9));
  O.brake = max(s.flare, s.stand * 0.5, s.slow * 0.6 * (1 - s.beat));
  O.wind = s.v * (1 - s.stand);
  setPose(O);
  M.makeRotationFromQuaternion(q);
  M.extractBasis(X, Y, Z);
  // it hangs from its wheels like a boat at a mooring, and the engine shakes it a little
  const air = 1 - s.stand,
    bob = air * (0.035 * wob(clock * 1.5, 1) * (1 + 2 * s.wind)) + 0.0016 * sin(clock * 70) * (0.4 + s.beat),
    sway = air * 0.022 * wob(clock * 1.2, 5) * (1 + 1.5 * s.wind);
  const c = Math.cos(sway),
    d = sin(sway);
  tmp.copy(Y);
  Y.multiplyScalar(c).addScaledVector(Z, d);
  Z.multiplyScalar(c).addScaledVector(tmp, -d);
  M.makeBasis(X, Y, Z);
  tmp.copy(at).addScaledVector(Y, -LEG);
  tmp.y += bob;
  M.setPosition(tmp);
  bird.matrix.copy(M);
  bird.radius = 2.35;
  bird.centre.copy(at).addScaledVector(Y, 0.2);
  bird.way.set(X.x, X.z).normalize();
  mark(dt);
  return st;
}
