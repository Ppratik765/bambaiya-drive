// MBK and the west side of Pathumwan junction: MBK Center, the National Stadium, the art centre, Kasemsan lanes, Jim Thompson House.
import { mbk } from './mbk/center.js';
import { north1 } from './mbk/arts.js';
import { stadium } from './mbk/stadium.js';
import { north2 } from './mbk/north.js';
import { lanes } from './mbk/lanes.js';
import { infill } from './mbk/infill.js';
import { grounds } from './mbk/grounds.js';
import { night } from './mbk/night.js';
export default function* (k) {
  // the Skywalk (36, 638), its stair (1364) and the station (40) are modelled with the streets and the railway
  for (const id of [36, 638, 1364, 40]) k.take(id);
  yield* mbk(k);
  yield* north1(k);
  yield* stadium(k);
  yield* north2(k);
  yield* lanes(k);
  infill(k);
  grounds(k);
  night(k);
  k.autoRest();
}
