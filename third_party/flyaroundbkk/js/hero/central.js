// CentralWorld: the mall and its square, the convention centre, the hotel with its two glass petals, the office tower and the southern tower.
// Measured from plan/central.json (outlines) and from the two slanted views in plan/central-raw.jpg (heights, facades, roofs).
import { surfaces } from './central/lib.js';
import { office, officeStyles } from './central/office.js';
import { hotel, hotelStyles } from './central/hotel.js';
import { podium, podiumStyles } from './central/podium.js';
import { mall, mallStyles } from './central/mall.js';
import { zen, zenStyles } from './central/zen.js';
import { low } from './central/low.js';
import { plaza } from './central/plaza.js';
// built here although they stand in the lists of neighbouring blocks: the plant building in the western lane, the two shrines on the square
export const claims = [153, 1298, 1310];
export default function* (k) {
  for (const f of [surfaces, podiumStyles, mallStyles, officeStyles, hotelStyles, zenStyles]) f(k);
  for (const part of [mall, podium, office, hotel, zen, low, plaza]) {
    part(k);
    yield;
  }
  k.autoRest();
}
