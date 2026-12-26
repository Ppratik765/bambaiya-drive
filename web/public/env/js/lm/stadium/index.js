// Rajamangala National Stadium and the Hua Mak sports complex. Measures in plan.js and places.js; the models:
//   bowl.js the stands; frame.js ribs, concourses, stairs; roof.js roof, masts, board, flags; field.js goals, benches, boards, the video picture;
//   turf.js + ground.js the ground; around.js + blocks.js the neighbours; site.js lamps, fence, trees, people; close.js seats and people next to the eye; match.js what moves on the field.
// light.js knows what the hour changes: a match under floodlights every evening, training by day.
import * as THREE from 'three';
import * as E from '../../engine.js';
import { later } from '../../hooks.js';
import { paint } from './skin.js';
import { ground as turf } from './turf.js';
import { ground } from './ground.js';
import { evening, U } from './light.js';
import * as bowl from './bowl.js';
import * as frame from './frame.js';
import * as roof from './roof.js';
import * as around from './around.js';
import * as field from './field.js';
import * as match from './match.js';
import * as site from './site.js';
import * as close from './close.js';
import { whenBuilt } from './blocks.js';
import { mid } from './places.js';
export { default } from './blocks.js';
export const at = [Math.round(mid[0]), Math.round(mid[1])];
export const range = 2600;
export const replaces = ['Rajamangala Stadium'];
export const landmarks = [];
const small = E.Q.near < 2000,
  K = small ? 0.55 : 1, // phones: half the ranges
  FADE = [250 * K, 340 * K],
  FINE = [520 * K, 680 * K];
const near = []; // { o, reach, needs }: what is drawn only from close by
let built = false,
  hour = -1,
  still = false,
  people = false;
// The far mesh is in three parts: ribs, stairs and small things, left out from afar; the bowl; plain blocks, left out once the kit has built the real ones.
let far, thin, ours, kit, remote;
function trim() {
  if (!far) return;
  const from = remote ? thin : 0;
  far.g.setDrawRange(from, kit ? ours - from : Infinity);
  E.shadowsDirty();
}
function show(o, on) {
  if (o.a.visible === on) return;
  o.a.visible = on;
  if (o.b) {
    o.b.visible = on;
    E.shadowsDirty();
  }
}
// runs a slow builder in small steps between frames; at once for a still
function run(gen, m, done) {
  const it = gen(m);
  if (still) {
    let r;
    while (!(r = it.next()).done) m = r.value || m;
    return done(m);
  }
  const go = () => {
    const r = it.next();
    m = r.value || m;
    r.done ? done(m) : later(go);
  };
  later(go);
}
export function init(ctx) {
  still = ctx.still;
  run(
    function* (m) {
      frame.ribs(m);
      frame.shell(m, true);
      roof.masts(m, true);
      bowl.walls(m, true);
      thin = m.i;
      yield;
      bowl.slope(m);
      bowl.walls(m);
      yield;
      frame.shell(m);
      yield;
      roof.roof(m);
      roof.masts(m);
      roof.board(m);
      yield;
      around.indoor(m);
      around.velodrome(m);
      around.pool(m);
      around.skate(m);
      ours = m.i; // what follows gives way to the kit's buildings
      around.blocks(m);
    },
    bowl.site(),
    (m) => {
      far = E.add(m.geo(), ...paint({ band: [0, 0, ...FADE] }), 0, 'stadium');
      trim();
    },
  );
  whenBuilt(() => {
    kit = true;
    trim();
  });
  run(
    function* () {
      yield ground();
    },
    null,
    (m) => E.add(m.geo(), turf(), null, -4.5, 'stadium ground'),
  );
}
const put =
  (band, needs, shade, wide = 0) =>
  (m) => {
    const [a, b] = paint({ band }),
      o = E.add(m.geo(), a, shade ? b : null, 0, 'stadium near');
    show(o, false);
    near.push({ o, reach: band[1] + wide, needs });
  };
function build() {
  const seats = [...FADE, 0, 0],
    fine = [...FINE, 0, 0];
  run(bowl.steps, bowl.site(), put(seats));
  run(bowl.seats, bowl.site(), put(seats));
  run(
    function* (m) {
      yield* bowl.folk(m);
      bowl.banners(m);
    },
    bowl.site(),
    put(seats, () => U.uFull.value > 0.001),
  );
  run(
    function* (m) {
      bowl.rails(m);
      yield;
      yield* frame.fine(m);
      yield* roof.gear(m);
      yield* roof.rigging(m);
      yield* roof.flags(m, 2.6);
      yield* field.gear(m);
    },
    bowl.site(),
    put(fine),
  );
  run(
    function* () {
      let m = null;
      for (m of site.extras()) yield m;
      around.porch(m);
      yield m;
    },
    null,
    put(fine, null, true, 330),
  );
  match.init();
  close.init();
  site.trees();
  site.lamps();
}
export function update(dt, eye) {
  if (E.hour !== hour) {
    hour = E.hour;
    evening(hour, E.G.uNight.value);
  }
  const d = Math.max(0, Math.hypot(eye.x - at[0], eye.z + at[1]) - 130); // from the rim of the bowl
  if (remote !== d > 2500) {
    remote = d > 2500;
    trim();
  }
  if (!built) {
    if (d > 5200) return;
    built = true;
    build();
  }
  field.board(hour);
  for (const { o, reach, needs } of near) show(o, d < reach && (!needs || needs()));
  close.update(eye, E.camera, d < 20);
  match.update(dt, hour, d < 700 * K, d);
  if (d < 900 && !people) people = true;
  if (people) site.people(U.uFull.value);
}
