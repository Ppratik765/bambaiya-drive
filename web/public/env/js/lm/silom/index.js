// The skyline of Silom, Sathorn and Rama IV, and Baiyoke Tower II north of the canal: about 110 towers on their surveyed outlines.
// Every tower is one function that takes `t` (both.js): with a Far it gives the prisms seen from kilometres away, with a Near the kit model.
import { Far, Near } from './both.js';
import { styles } from './styles.js';
import * as maha from './maha.js';
import state from './state.js';
import robot from './robot.js';
import baiyoke, { rainbow } from './baiyoke.js';
import * as sathorn from './sathorn.js';
import * as silom from './silom.js';
import * as rama4 from './rama4.js';
import { one, OTHERS } from './others.js';
import { shadowsDirty } from '../../engine.js';
import { hero } from '../../hero/index.js';

export const at = [500, -1500];
export const range = 5600;
export const replaces = ['MahaNakhon', 'Baiyoke Tower II', 'State Tower', 'Robot Building'];
const TOWERS = [
  state,
  robot,
  sathorn.empire,
  sathorn.sathornSquare,
  sathorn.sathornCity,
  sathorn.met,
  sathorn.infinity,
  sathorn.wHotel,
  sathorn.neighbours,
  silom.bangkokBank,
  silom.cpTower,
  silom.unitedCenter,
  silom.jewelry,
  silom.abdulrahim,
  silom.uChuLiang,
  silom.silomComplex,
  silom.neighbours,
  silom.screens,
  silom.ghost,
  rama4.dusit,
  rama4.oneBangkok,
  rama4.qHouse,
  rama4.thaiWah,
  rama4.sukhothai,
  rama4.insurance,
  ...OTHERS.map((id) => (t) => one(t, id)),
];
const far =
  (...list) =>
  (b) => {
    const t = new Far(b);
    for (const f of list)
      try {
        f(t);
      } catch (e) {
        console.error('silom, from afar:', f.name, e.stack || e);
      }
  };
export const landmarks = [
  { name: 'MahaNakhon', x: -253, y: -2346, f: far(maha.far) },
  { name: 'Baiyoke Tower II', x: 1042, y: 1114, f: far(baiyoke, rainbow) },
  { name: 'Silom and Sathorn', x: 200, y: -2200, f: far(...TOWERS) },
];
// fine part, spread over many short steps
export default function* fine(k) {
  styles(k);
  const t = new Near(k);
  yield* maha.near(t);
  for (const f of [baiyoke, rainbow, ...TOWERS]) {
    try {
      f(t);
    } catch (e) {
      console.error('silom:', f.name, e.stack || e);
    }
    yield;
  }
}
// The prisms stand until the fine part is complete, and again when the whole skyline is far away.
let close = false;
export function update(dt, eye) {
  const k = hero.kits?.silom;
  if (!k?.stat) return;
  const d = Math.hypot(at[0] - eye.x, at[1] + eye.z),
    now = d < (close ? 6600 : 6000);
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
