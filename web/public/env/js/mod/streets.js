// The ground people walk and drive on, and what stands on it.
//   hero/ground.js      the hero district: asphalt, paint, kerbs, paving, canal banks, bridges, and the map of lamplight that falls on them
//   hero/furniture.js   its lamps, signals, signs, shelters, stalls, scooters, parked cars and what stands in the yards
//   hero/lots.js        walls, fences and gates round the lots
//   skywalk.js          the elevated walkway with its stairs and canopies
//   cables.js           the tangle of wires, here and in the ordinary streets
//   citystreets.js      pavements, lamps, poles and stalls everywhere else, near the eye
// Others can use:  ground.groundY(x, z), ground.isRaised(x, z), ground.inArea(x, -z), ground.lanes, ground.signalPhase(i, t), ground.addPool(x, y, r, colour)
// before init is through, cables.run(key, points), furniture.setClock(() => seconds), hooks.groundY,
// hooks.clearLot(ring) for ground that is furnished by somebody else, and hooks.park(...) for cars that somebody else parks.
import { hooks } from '../hooks.js';
import * as ground from '../hero/ground.js';
import * as furniture from '../hero/furniture.js';
import * as lots from '../hero/lots.js';
import * as skywalk from './skywalk.js';
import * as cables from './cables.js';
import * as city from './citystreets.js';
export { ground, furniture, cables };
// a part that lays its own ground says so, and the lots in general use clear out of it (kit.flat() in the hero blocks does this by itself)
hooks.clearLot = (ring) => lots.clear(furniture.clear(ring));
// park(x, y, height, angle, [r, g, b], [scale x, y, z]) for its cars; every kit.prop() of a block whose name ends in -car comes here
hooks.park = furniture.park;
export async function init(ctx) {
  city.init();
  if (!(await ground.init(ctx))) return;
  await skywalk.init(ctx);
  await furniture.init();
  await lots.init();
  ground.bakeLight();
}
export function update(dt, eye) {
  ground.update(dt, eye);
  furniture.update(dt);
  lots.update(dt, eye);
  skywalk.update(dt, eye);
  cables.update(eye);
  city.update(eye);
}
