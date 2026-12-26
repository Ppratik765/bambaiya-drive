// The Skytrain through the hero district: viaduct, stations, trains and the people who wait for them.
import { Q, camera } from '../engine.js';
import { later } from '../hooks.js';
import { uniforms, slide } from '../rail/shape.js';
import { draw } from '../rail/sheet.js';
import * as viaduct from '../rail/viaduct.js';
import * as station from '../rail/station.js';
import * as train from '../rail/train.js';
import * as line from '../rail/line.js';
import * as folk from '../rail/folk.js';
import { mods } from '../mods.js';
import { heroData } from './list.js';

const small = () => Q.near < 2000 && Q.load > 2000;
export const stats = {
  ms: 0,
  longest: 0,
  people: 0,
  viaduct: viaduct.tris,
  stations: station.tris,
  trains: train.stats,
  folk: folk.stats,
};
export const trains = train.list;
export { line };
export async function init(ctx) {
  const street = !!mods.streets?.ground, // the detailed streets bring their own walkway, and stairs at two of the stations
    timed = (f) =>
      later(() => {
        const t = performance.now();
        f();
        const d = performance.now() - t;
        stats.ms += d;
        stats.longest = Math.max(stats.longest, d);
      });
  // the stations in the list of buildings are modelled here: the automatic ones stay away
  const blocks = await heroData();
  for (const k in blocks) for (let i = blocks[k].length; i--;) if (/BTS/.test(blocks[k][i].name || '')) blocks[k].splice(i, 1);
  // before the streets bake their light map
  const light = mods.streets?.ground?.addPool;
  if (light) Object.assign(uniforms, mods.streets.ground.lampUniforms);
  if (light) for (const q of [...viaduct.glow(), ...station.glow()]) light(...q);
  // the sheet waits for its typeface; nothing else has to
  const sheet = draw().then((t) => (uniforms.tSheet.value = t));
  if (ctx.still) await sheet;
  [...viaduct.build({ walkway: street }), ...station.build(street), ...train.build()].forEach(timed);
  timed(() => viaduct.finish().forEach(timed));
  timed(() => {
    folk.build();
    stats.people = folk.count();
  });
  // the generated trains stop where these run, out to the ends of the timetable
  timed(() => {
    const cell = (x, y) => Math.floor(x / 14) * 65536 + Math.floor(y / 14),
      own = new Set();
    for (const k of 'ABCD') {
      const t = train.along(k);
      for (let i = 0; i < t.n; i++)
        for (let a = -1; a < 2; a++) for (let b = -1; b < 2; b++) own.add(cell(t.x[i] + a * 14, t.y[i] + b * 14));
    }
    ctx.Tr?.skipTrains?.((x, z) => own.has(cell(x, -z)));
  });
}
export function update(dt, eye) {
  const s = small();
  slide(dt, eye);
  viaduct.update(eye, s ? 200 : 420);
  station.update(eye, s ? 160 : 420);
  train.update(dt, eye, camera, s ? 110 : 260);
  folk.update(dt, eye, s ? 90 : 240, s ? 0.5 : 1);
}
