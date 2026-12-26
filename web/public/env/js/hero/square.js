// Siam Square: low shop rows of the 1960s behind new fronts, the open-air mall Siam Square One, Siamscape, the Novotel, Lido and the lanes
// between them. Heights and outlines were measured on the two slanted photographs (plan/square-raw.jpg). One file per part in square/.
import { styles } from './square/shops.js';
import { rows } from './square/rows.js';
import { one } from './square/one.js';
import { scape } from './square/scape.js';
import { novotel, kitti } from './square/tall.js';
import { places } from './square/places.js';
export default function* (k) {
  k.take(35); // the station belongs to the railway
  styles(k);
  for (const part of [scape, one, novotel, kitti, rows, places]) {
    const it = part(k);
    if (it?.next) while (!it.next().done) yield;
    yield;
  }
  k.autoRest();
}
