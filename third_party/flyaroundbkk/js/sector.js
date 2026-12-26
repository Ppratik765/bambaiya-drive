// Which way the eye looks, for the lists of small things around it that are filled only now and then: what lies well behind stays out.
// A list is good for a wider angle than the picture, so there is time to fill it again when the eye turns.
import { camera } from './engine.js';
const SPARE = 0.5, // radians beyond the edge of the picture
  TURN = 0.2; // a new look round after turning this far
let x = 0,
  z = 0,
  cos = -2, // of the half angle; -2: everything
  fov = 0,
  ver = 0,
  tick = 0;
// once a frame
export function lookRound() {
  tick++;
  const m = camera.matrixWorld.elements,
    // the horizontal direction of the view; looking steeply down or tilted (the stork banks) everything around may show
    dx = -m[8],
    dz = -m[10],
    l = Math.hypot(dx, dz),
    tilt = Math.abs(m[1]) + Math.max(0, 0.87 - l),
    f = 1 / camera.projectionMatrix.elements[0],
    half = Math.atan(f / Math.max(l - 0.1, 0.3)) + SPARE + tilt,
    now = half > 3 || l < 0.6 ? -2 : Math.cos(half);
  if (cos === -2 && now === -2) return;
  if (now !== -2 && cos !== -2 && (dx * x + dz * z) / l > Math.cos(TURN) && Math.abs(f - fov) < 0.1 && Math.abs(now - cos) < 0.15)
    return;
  // a turn that the spare angle does not cover (the view has jumped): all lists at once
  ver += now === -2 || cos === -2 || (dx * x + dz * z) / l > Math.cos(SPARE * 0.7) ? 1 : 2;
  x = dx / l;
  z = dz / l;
  cos = now;
  fov = f;
}
// is a list made at version v due again? The lists take turns, by their number
export const stale = (v, number) => v !== ver && (ver - v > 1 || (tick + number) % 5 === 0);
export const version = () => ver;
// offset from the eye, metres; what is nearer than about 60 m counts always
export const ahead = (dx, dz, r = 0) => cos === -2 || dx * x + dz * z + r + 60 > cos * Math.hypot(dx, dz);
