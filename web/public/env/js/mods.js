// The parts that sit on top of the bare city. Each file in mod/ may export init(ctx) and update(dt, eye).
import { updateProps } from './props.js';
import { guard } from './hooks.js';
import * as weather from './mod/weather.js';
import * as rooftops from './mod/rooftops.js';
import * as signs from './mod/signs.js';
import * as streets from './mod/streets.js';
import * as people from './mod/people.js';
import * as air from './mod/air.js';
import * as lens from './mod/lens.js';
import * as bird from './mod/bird.js';
import * as sound from './mod/sound.js';
import { extras } from './extras/page.js';
// in the order they are set up; rail, hero and sites are hand-made and belong to one city (js/extras/page.js)
export const mods = { weather, rooftops, signs, rail: {}, streets, people, air, lens, bird, sound, hero: {}, sites: {} };
/** Fetches the hand-made parts of this city. -> the landmarks among them that are always there */
export const handmade = () =>
  extras().then((m) => {
    Object.assign(mods, m.mods);
    return m.landmarks;
  });
export async function initMods(ctx) {
  for (const k in mods)
    try {
      await mods[k].init?.(ctx);
    } catch (e) {
      console.error('mod', k, e.stack || e);
    }
}
const update1 = guard('mod', (k, dt, eye) => mods[k].update?.(dt, eye));
export function updateMods(dt, eye) {
  for (const k in mods) update1(k, dt, eye);
  updateProps(eye);
}
