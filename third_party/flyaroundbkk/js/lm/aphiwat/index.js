// Krung Thep Aphiwat Central Terminal, the depot beside it and the viaducts that lead to it.
// plan.js holds the measures, hall.js the roof and walls, wings.js the colonnades, decks.js the viaducts, inside.js the platforms,
// yard.js the depot, trains.js the rolling stock, fine.js and life.js what is seen close by; stage.js decides what is drawn when.
import { from, later } from '../../hooks.js';
import { camera, hour, shadowsDirty } from '../../engine.js';
import { Mk, lettering, uHour } from './mat.js';
import { world, ANG, O } from './plan.js';
import { here } from './shape.js';
import * as hall from './hall.js';
import * as wings from './wings.js';
import * as decks from './decks.js';
import * as inside from './inside.js';
import * as yard from './yard.js';
import * as fine from './fine.js';
import * as life from './life.js';
import { STOCK, plain, slab } from './trains.js';
import { FADE, WAGONS, showFar, showLod, showNear, copies, watch } from './stage.js';
import { row } from './yard.js';
export const at = O;
export const range = 1400;
export const replaces = ['Krung Thep Aphiwat Station'];
export const landmarks = [];
const kit = () => here(new Mk());
export const count = {};
const put = (s, y, t, yaw = 0, size, kind = 0, colour = 0xffffff, seed = 0) => {
  const [x, n] = world(s, t);
  return row(x, y, -n, ANG + yaw, kind, colour, seed, size);
};
function* far() {
  const b = kit(),
    lod = kit();
  hall.far(b);
  yield;
  wings.far(b);
  decks.far(b);
  yield;
  yard.far(b);
  count.far = b.tris;
  showFar(b);
  yield;
  hall.lod(lod);
  wings.lod(lod);
  decks.lod(lod);
  count.lod = lod.tris;
  showLod(lod);
}
function* close() {
  const b = kit();
  for (const f of [fine.near, inside.near, yard.near]) {
    const it = f(b);
    if (it) for (const _ of it) yield;
    yield;
  }
  count.near = b.tris;
  showNear(b);
  yield;
  const piers = kit();
  decks.near(piers);
  count.piers = piers.tris;
  yield;
  showNear(piers, { size: 600, name: 'piers' });
  yield;
  const bed = new Mk(),
    steel = new Mk();
  yield* yard.tracks(bed, steel);
  count.tracks = bed.tris + steel.tris;
  yard.rakes(bed);
  yard.pavement(bed);
  showNear(bed, { reach: [2400, 3000], shade: false, name: 'beds' });
  showNear(steel, { reach: [110, 170], shade: false, size: 1100, name: 'rails' });
  yield;
  const stock = {};
  yard.wagons(stock);
  life.standing(stock);
  yield;
  // near by every kind has its model; further off all share two plain ones
  const round = [],
    square = [];
  for (const kind in stock) {
    const R = stock[kind],
      s = STOCK[kind].L / 19.8;
    // goods wagons borrow the plainest livery
    if (kind === 'van' || kind === 'flat' || kind === 'tank') for (let i = 7; i < R.length; i += 12) R[i] = 9;
    copies(R, [[STOCK[kind].near, 0, 220]], { name: 'aphiwat ' + kind });
    for (let i = 0; i < R.length; i += 12) {
      const r = R.slice(i, i + 12);
      r[4] = s;
      (kind === 'tank' ? round : square).push(...r);
    }
    count[kind] = R.length / 12;
    yield;
  }
  copies(
    round,
    [
      [plain(true), 220, 640, false],
      [slab(true), 640, WAGONS, false],
    ],
    { name: 'aphiwat tanks far' },
  );
  copies(
    square,
    [
      [plain(false), 220, 640, false],
      [slab(false), 640, WAGONS, false],
    ],
    { name: 'aphiwat wagons far' },
  );
  yield;
  copies(inside.PILLARS.flatMap(([s, t, y, h]) => put(s, y, t, 0, [0.72, h, 0.72], 16)), [[(b) => inside.pillar(b, 8), 0, 330]], { name: 'aphiwat pillars', shade: false }); // prettier-ignore
  copies(wings.COLUMNS.flatMap(([s, t, h]) => put(s, 0.3, t, 0, [0.95, h, 0.95])), [[inside.pillar, 0, FADE[1]]], { name: 'aphiwat columns' }); // prettier-ignore
  yield;
  copies(
    life.LAMPS.flatMap(([s, t, a]) => put(s, 0, t, a)),
    [[fine.lamp, 0, 420]],
    { name: 'aphiwat lamps' },
  );
  copies(yard.stops().flatMap(([x, y, a]) => row(x, 0.05, -y, a, 0, 0xffffff, 0)), [[yard.stop, 0, 240]], { name: 'aphiwat stops', shade: false }); // prettier-ignore
  yield;
  const wires = new Mk(),
    masts = [];
  for (const [P, side, a, c] of life.WIRED) decks.overhead(wires, P, side, (x, y, h, yaw) => masts.push(...row(x, h, -y, yaw, 0, 0xffffff, 0)), a, c); // prettier-ignore
  count.wires = wires.tris;
  showNear(wires, { reach: [200, 300], shade: false, size: 1100, name: 'wires' });
  copies(masts, [[fine.catenary, 0, 520]], { name: 'aphiwat masts', shade: false });
  yield;
}
function* build() {
  yield* far();
  yield* close();
  life.schedule();
  yield;
  life.vehicles();
  life.people();
  yield;
  life.green();
  life.light();
  shadowsDirty();
}
export async function init(ctx) {
  await lettering();
  const it = build(),
    step = () => !it.next().done && later(step);
  if (ctx?.still) while (!it.next().done);
  else from('aphiwat', () => later(step));
}
export function update(dt, eye) {
  uHour.value = hour % 12;
  watch(eye, camera);
  life.run(dt, eye);
}
