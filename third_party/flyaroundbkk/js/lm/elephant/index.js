// Ratchayothin: the Elephant Building, the bank towers across the junction and the Skytrain station at its feet.
// Every building is one function that takes `t` (both.js): with a Far it gives the prisms seen from kilometres away, with a Near the kit model.
import { Far, Near } from './both.js';
import { styles } from './styles.js';
import chang from './chang.js';
import roof from './roof.js';
import { bank, darkTower, flats, rows } from './towers.js';
import stations from './station.js';
import foot from './foot.js';
import { Q, shadowsDirty } from '../../engine.js';
import { hero } from '../../hero/index.js';
export const at = [3960, 9000]; // centre of the site, plan metres
export let range = 2300; // metres from the eye within which the fine part below is built (once)
export const replaces = ['Elephant Building'];
const PARTS = [chang, roof, foot, stations, darkTower, flats, rows, bank];
const attempt = (f, ...a) => {
  try {
    return f(...a);
  } catch (e) {
    console.error('elephant:', f.name, e.stack || e);
  }
};
export const landmarks = [
  { name: 'Elephant Building', x: 4011, y: 8970, f: (b) => { const t = new Far(b); for (const f of PARTS) attempt(f, t); } }, // prettier-ignore
];
export function init() {
  if (Q.near < 2000) range = 1150; // phones
}
export default function* fine(k) {
  styles(k);
  yield;
  const t = new Near(k);
  for (const f of PARTS) {
    attempt(f, t);
    yield;
  }
}
// The prisms stand until the fine part is complete, and again when the site is far away.
let close = false;
export function update(dt, eye) {
  const k = hero.kits?.elephant;
  if (!k?.stat) return;
  const now = Math.hypot(at[0] - eye.x, at[1] + eye.z, eye.y) < range * (close ? 1.26 : 1.1);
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
