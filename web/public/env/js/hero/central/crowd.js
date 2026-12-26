// People on the square and on the roof terraces. They come from the module that fills the pavements, where it is there to ask.
import * as people from '../../mod/people.js';
import { edge } from './mall.js';
const out = (y, d) => [edge(y) + d, y - 0.13 * d],
  floor = 0.36,
  west = Math.PI - 0.137;
export function crowds() {
  const stand = (...a) => people.crowd?.('centralworld', ...a),
    walk = (...a) => people.walkway?.('centralworld', ...a);
  // in front of the stage, about the stalls, round the tree of lights, under the canopy of the pavilion
  stand(...out(158, 26), 0.06, 70, 8, west);
  stand(...out(188, 15.4), floor, 22, 4.5);
  stand(...out(205, 15.4), floor, 20, 4.5);
  for (const [y, d] of [[260, 14], [276, 15], [268, 5.5]]) stand(...out(y, d), floor, 9, 2.4); // prettier-ignore
  stand(993, 54.8, 0.36, 24, 9);
  const along = (d, a, b) => [a, (a + b) / 2, b].map((y) => [...out(y, d), floor]);
  walk(along(8.6, 128, 236), { width: 3.4, perMetre: 0.7 });
  walk(along(8.6, 254, 275), { width: 3, perMetre: 0.7 });
  walk(along(17, 212, 252), { width: 3, perMetre: 0.4 });
  // terrace of the southern tower, the pool deck and the bar on top of the hotel
  stand(909, 66, 77.6, 20, 5);
  stand(834.4, 354.4, 215.1, 12, 6);
}
