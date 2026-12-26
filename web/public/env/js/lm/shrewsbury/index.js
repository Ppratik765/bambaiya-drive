// Shrewsbury International School Bangkok, the riverside campus on Charoen Krung Road. plan.js holds the measurements; the models:
//   white.js the buildings of 2003; halls.js sports halls, pools, footbridge; innov.js the Innovation Centre of 2021;
//   ground.js + skin.js the ground and every surface; site.js trees, hedges, goals, lamps, people; sign.js the name at the entrance.
import * as E from '../../engine.js';
import { later } from '../../hooks.js';
import { paint, flatPaint } from './skin.js';
import { Site } from './mk.js';
import { ground } from './ground.js';
import * as white from './white.js';
import * as halls from './halls.js';
import { innovation } from './innov.js';
import * as site from './site.js';
import { names, sign } from './sign.js';
import { at } from './plan.js';
export { at };
export const range = 0;
export const replaces = [];
export const landmarks = [];
export const stat = {};
const NEAR = E.Q.near < 2000 ? 330 : 620; // metres from the middle within which railings, fences and frames are drawn
let still, plain, fine, planted, alive;
// a slow builder in small steps between frames; at once for a still
function run(steps, m, done) {
  const L = [...steps];
  const go = () => {
    L.shift()(m);
    L.length ? later(go) : done(m);
  };
  if (still) {
    for (const f of L) f(m);
    done(m);
  } else later(go);
}
const soon = (f) => (still ? f() : later(f));
const body = (f) => [white.field, white.link, white.north, white.entrance, white.court, (m) => halls.sports(m, f), (m) => halls.pools(m, f), (m) => halls.bridge(m, f), (m) => innovation(m, f), (m) => site.things(m, f)]; // prettier-ignore
export function init(ctx) {
  still = ctx.still;
  later(() => E.add(ground().geo(), flatPaint(), null, -4.5, 'shrewsbury ground'));
  run(body(false), new Site(), (m) => {
    stat.far = m.tris;
    plain = E.add(m.geo(), ...paint(), 0, 'shrewsbury');
    E.shadowsDirty();
  });
}
// the same again with its railings, fences and window frames; it takes the place of the plain one from close by
function near() {
  run([...body(true), (m) => m.rails.forEach(([P, y]) => m.tubes(P, y))], new Site(), (m) => {
    stat.near = m.tris;
    fine = E.add(m.geo(), paint()[0], null, 0, 'shrewsbury near');
  });
}
export function update(dt, eye) {
  const d = Math.hypot(eye.x - at[0], eye.z + at[1]);
  if (!planted && d < 4200) {
    planted = true;
    soon(site.trees);
    soon(site.lamps);
  }
  if (!alive && d < 900) {
    alive = true;
    near();
    names();
    soon(site.people);
  }
  if (fine) {
    fine.a.visible = d < NEAR;
    plain.a.visible = !fine.a.visible;
  }
  if (sign) sign.visible = d < NEAR;
}
