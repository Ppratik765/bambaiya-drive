// Lumphini Park: 57 hectares of lakes, lawns and old trees between Silom and Wireless Road.
//   plan.js     outlines, trees, lamps and seats, from the map and measured crown heights     lay.js      reads them; heights, bridges
//   ground.js   the ground, the banks of the lakes, bridge decks and the cycle lane           grove.js    the trees
//   halls.js    the larger houses       pavilions.js  clock tower, salas, kiosks              works.js    bridges, gates, Green Mile, play
//   lake.js     fountains, swan boats, lizards, mist                                          life.js     runners, dancers, picnics
//   furniture.js lamps, seats, fence, lotus     make.js  walls and roofs     skin.js  how models are shown: near by, far away, in copies
import * as E from '../../engine.js';
import { later } from '../../hooks.js';
import { addLamps } from '../../lights.js';
import { Mason } from '../bridges/mason.js';
import * as ground from './ground.js';
import * as halls from './halls.js';
import * as P from './pavilions.js';
import * as W from './works.js';
import { grove } from './grove.js';
import { furnish } from './furniture.js';
import { lakes, lakesUpdate } from './lake.js';
import { people, lifeUpdate } from './life.js';
import { turf, turfUpdate } from './turf.js';
import { beams, beamsUpdate } from './light.js';
import { names, namesUpdate } from './names.js';
import { lights, layShores, level, MOUND_TOP } from './lay.js';
import { K, Quarter, distant, pickCopies, hideCopies } from './skin.js';
export const at = [1200, -1550];
export const range = 0;
export const replaces = [];
export const landmarks = [];
// the parts of the park, each a list of things to build
const southWest = (x, y) => x < 1075 && y < -1560,
  northWest = (x, y) => x < 1190 && y > -1560,
  south = (x, y) => x >= 1075 && y < -1560;
const PARTS = [
  [halls.sports, (b) => P.huts(b, southWest)],
  [halls.hall, halls.library, halls.food],
  [halls.bandstand, P.clock, P.chinese, P.friendship, W.gym, W.crossing, (b) => P.huts(b, south)],
  [halls.north, halls.nursery],
  [halls.offices, W.mile],
  [halls.greenhouse, P.lanna, W.landing, (b) => P.huts(b, northWest)],
  [
    halls.centres,
    P.sculptures,
    (b) => P.octagon(b, 1187.7, -1476, 16, 7.8, 3.9, MOUND_TOP - 0.1),
    (b) => P.octagon(b, 1231, -1438, 22, 6.3, 3.6, MOUND_TOP - 0.1, 0xb5442b, false),
    (b) => P.octagon(b, 975.3, -1297.4, 10, 6, 3.6, 0),
    (b) => W.playground(b, 1238, -1322, 8, true),
    (b) => W.playground(b, 1270, -1801, 90, false),
    (b) => P.huts(b, (x, y) => !southWest(x, y) && !northWest(x, y) && !south(x, y)),
  ],
  [W.bridges, W.hedges, W.circle],
  [W.gates, (b) => W.mile(b, 1)],
];
const quarters = [],
  small = () => E.Q.near < 2000;
let far = null,
  low = [], // what lies in or on the ground and is too fine to see from high up
  still = false;
function* build() {
  const few = small(),
    trees = ground.trees(),
    lamps = lights();
  yield;
  yield* layShores();
  yield* ground.paint(
    few,
    trees,
    lamps.map(([x, y, k]) => (k ? [x, y, 7, 0.75] : [x, y, 15, 1])),
  );
  yield ground.flat();
  const [Q, raised] = ground.lane(low);
  yield;
  const shapes = [ground.hills()];
  yield shapes.push(ground.banks());
  shapes.push(ground.decks(), raised);
  yield low.push(ground.solid(shapes));
  yield grove(trees, few);
  yield beams(trees, few);
  addLamps(
    'lumphini',
    lamps.map(([x, y, k]) => [x, level(x, y) + (k ? 0.85 : 4.3), -y, k ? 0.1 : 0.36]),
  );
  yield;
  // plain models first, then one part after the other in full
  const plain = [];
  for (const [i, L] of PARTS.entries()) {
    const b = new Mason(2048);
    b.fine = false;
    for (const f of L) f(b);
    plain.push([b, i]);
    yield;
  }
  far = distant(plain);
  yield;
  for (const [i, L] of PARTS.entries()) {
    const b = new Mason(16384);
    for (const f of L) yield f(b);
    quarters.push(new Quarter(b, i));
    yield;
  }
  const { seats } = yield* furnish(few);
  yield;
  yield* lakes(few);
  yield;
  yield* people(Q, seats, trees, few);
  yield;
  turf(few);
  names();
  E.shadowsDirty();
}
export function init(ctx) {
  still = !!ctx?.still;
  // the lakes mirror their trees
  E.setRiver([
    [1000, -1350],
    [1250, -1500],
    [1400, -1750],
  ]);
  const it = build(),
    step = () => it.next().done || later(step);
  later(step);
}
export function update(dt, eye) {
  if (!far) return;
  K.v = small() ? 0.55 : 1;
  // metres from the edge of the park
  const d = Math.hypot(Math.max(0, Math.abs(eye.x - 1190) - 430), eye.y, Math.max(0, Math.abs(eye.z - 1550) - 420)),
    here = d < 900 * K.v;
  for (const o of low) o.a.visible = here;
  for (const q of quarters) q.update(eye, dt, still);
  if (d < 1100) pickCopies(eye);
  else hideCopies();
  lakesUpdate(dt, eye, here);
  lifeUpdate(dt, eye, here);
  namesUpdate(eye);
  turfUpdate(eye, here);
  beamsUpdate(eye, here);
}
