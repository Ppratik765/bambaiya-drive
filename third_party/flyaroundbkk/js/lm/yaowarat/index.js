// Yaowarat Road: Bangkok's Chinatown from the gate in the Odeon circle to the canal, 1.2 km of shophouses, signs, stalls and lanterns.
//   road.js, lots.js   the road's line and the 148 measured house fronts        houses.js  their walls and styles
//   signs.js + words.js, glyphs.js, signmat.js   the signs, two draw calls      glow.js    what they shed on everything near
//   street.js, lanes.js, goods.js   life on the pavement, in the lanes, on the roofs     named.js, temple.js   the buildings with a name
import { Q, shadowsDirty } from '../../engine.js';
import { from, later } from '../../hooks.js';
import { hero } from '../../hero/index.js';
import * as houses from './houses.js';
import * as named from './named.js';
import * as signs from './signs.js';
import * as glow from './glow.js';
import { crawl } from '../../traffic/sim.js';
import { along, LENGTH } from './road.js';
import { load, paint } from './glyphs.js';
import { ALL } from './words.js';
import { shelf } from './goods.js';
import { furnish, marketLights, planStalls, street } from './street.js';
import { fill, laneLights } from './lanes.js';
import { farTemple, nearTemple, templeLights } from './temple.js';

export const at = [-2250, -470];
export const range = 1500;
export const replaces = [];
export const landmarks = [
  { name: 'Yaowarat Road', x: -2250, y: -470, f: houses.far },
  { name: 'Yaowarat, halls and hotels', x: -2250, y: -400, f: (b) => (named.far(b), farTemple(b)) },
];
const took = { plan: 0, near: 0, longest: 0 };
const slow = [];
const clocked = (what, f, n) => {
  const t = performance.now(),
    v = f();
  const d = performance.now() - t;
  took[what] += d;
  took.longest = Math.max(took.longest, d);
  if (d > 25) slow.push([what, d | 0, n ?? f.name]);
  return v;
};
export default function* fine(k) {
  const put = shelf(k),
    parts = [
      () => houses.styles(k),
      () => named.near(k),
      houses.near(k),
      () => nearTemple(k, put),
      street(k, put),
      fill(k, put),
      furnish,
    ];
  for (const [i, p] of parts.entries()) {
    let n = 0;
    if (typeof p === 'function') clocked('near', p, i);
    else while (!clocked('near', () => p.next(), i + '.' + n++).done) yield;
    yield;
  }
}
crawl.push((x, y) => {
  const [s, o] = along(x, y);
  return Math.abs(o) < 14 && s > 0 && s < LENGTH ? 1.9 : 1;
});
let ready = false;
export async function init() {
  await load(ALL + '華都大酒店蘭花大旅社龍蓮寺中門唐人街');
  from('yaowarat', plan);
}
function plan() {
  const jobs = [signs.plan, () => named.signs(signs.word, signs.column), planStalls, marketLights, laneLights, templeLights];
  for (const f of jobs) later(() => clocked('plan', f));
  later(() => {
    const n = clocked('plan', signs.build);
    signs.show(false);
    ready = true;
    paint();
    glow.map.build(signs.lights, (top) => {
      n.brightest = top;
      glow.mist();
      Object.assign(took, n);
    });
  });
}
// Prisms until the fine part is complete, and again far away; the signs reach a little further than the walls.
let close = false,
  lettered = false;
export function update(dt, eye) {
  const d = Math.hypot(at[0] - eye.x, at[1] + eye.z, eye.y * 0.7),
    phone = Q.near < 2000 ? 0.6 : 1;
  if (ready && d < (lettered ? 3000 : 2800) * phone !== lettered) signs.show((lettered = !lettered));
  const k = hero.kits?.yaowarat;
  if (!k?.stat) return;
  const now = d < (close ? 1750 : 1600);
  if (now === close && !landmarks.some((l) => l.o && l.o.a.visible === close)) return;
  if (now && !close)
    window.__yaowarat = {
      ...took,
      ...k.stat,
      slow,
      far: landmarks.map((l) => (l.o.a.geometry.index || l.o.a.geometry.attributes.position).count / 3),
    };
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
