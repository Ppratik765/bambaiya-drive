// Asok junction on Sukhumvit Road: Terminal 21 and its hotel, Exchange Tower, Interchange 21, the hotels around them, the Skytrain station
// with its walkways, Soi Cowboy, Korean Town, and the towers up Asok Montri Road.
// Every building is one function of `t` (both.js): with a Far it gives the prisms seen from kilometres away, with a Near the kit model.
import { Far, Near } from './both.js';
import { styles } from './styles.js';
import mall, { DECK, hotel } from './t21.js';
import { TREES } from './life.js';
import { plant } from '../../trees.js';
import * as offices from './exchange.js';
import * as hotels from './hotels.js';
import * as towers from './towers.js';
import station from './station.js';
import lane, { korea } from './cowboy.js';
import junction, { around, rows } from './street.js';
import { G, Q, shadowsDirty } from '../../engine.js';
import { hero } from '../../hero/index.js';

export const at = [3220, -810];
export let range = 4600;
export function init() {
  if (Q.near < 2000) range = 2300; // phones build it when they are really there
}
export const replaces = [];
const ALL = [
  mall,
  hotel,
  offices.exchange,
  offices.interchange,
  offices.continent,
  offices.citi,
  station,
  hotels.westin,
  hotels.sheraton,
  hotels.times,
  hotels.solaria,
  hotels.jasmine,
  hotels.edge,
  hotels.glashaus,
  hotels.radisson,
  towers.ashton,
  towers.hilton,
  towers.colinas,
  ...towers.others,
  rows,
  lane,
  korea,
];
const attempt = (f, t, where) => {
  try {
    f(t);
  } catch (e) {
    console.error('asok,', where, f.name, e.stack || e);
  }
};
export const landmarks = [
  {
    name: 'Asok',
    x: 3215,
    y: -810,
    f: (b) => {
      const t = new Far(b);
      for (const f of ALL) attempt(f, t, 'from afar:');
    },
  },
];
export default function* fine(k) {
  styles(k);
  const t = new Near(k);
  for (const f of ALL) {
    attempt(f, t, 'near:');
    yield;
  }
  attempt(junction, k, 'street:');
  yield;
  attempt(around, k, 'street:');
  yield;
  plant('asok streets', TREES.street);
  plant('asok roof garden', TREES.roof, { ground: () => DECK - 1 });
}
// The prisms stand until the fine part is complete, and again when the whole site is far away.
let close = false,
  dry = null;
export function update(dt, eye) {
  const k = hero.kits?.asok;
  if (!k?.stat) return;
  // umbrellas come out with the rain
  const brolly = hero.sys.field.pools.get('aq-brolly');
  if (brolly && G.uWet.value < 0.2 !== dry) brolly.mesh.layers.mask = (dry = G.uWet.value < 0.2) ? 0 : 1;
  const d = Math.hypot(at[0] - eye.x, at[1] + eye.z),
    now = d < range + (close ? 600 : 100);
  if (now === close && !landmarks.some((l) => l.o && l.o.a.visible === close)) return;
  close = now;
  const show = (o, on) => {
    if (!o) return;
    o.a.visible = on;
    if (o.b) o.b.visible = on;
  };
  for (const l of landmarks) show(l.o, !close);
  for (const m of [k.wallMesh, k.solidMesh, k.washMesh, k.screenMesh]) show(m, close);
  shadowsDirty();
}
