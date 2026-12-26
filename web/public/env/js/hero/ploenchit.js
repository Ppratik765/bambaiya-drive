// Ploenchit: Central Embassy, the towers on the south side of Ploenchit Road, the Athenee, Nai Lert Park and the hotel in its garden.
// Heights and outlines were measured from plan/ploenchit-raw.jpg: things lean 0.4775 m east and 0.156 m north there for every metre of height.
import { embassy } from './ploenchit/embassy.js';
import { bridge } from './ploenchit/bridge.js';
import { occ, krungsri, ventures, wave } from './ploenchit/offices.js';
import { athenee, point, residence, stepped, steps } from './ploenchit/hotels.js';
import { homes } from './ploenchit/homes.js';
import { field } from './ploenchit/field.js';
import { night } from './ploenchit/night.js';
import { grounds } from './ploenchit/grounds.js';
export default function* (k) {
  k.style({ name: 'pl-lawn', from: 'lawn', wall: 0x3d5226 });
  k.style({ name: 'pl-deck', from: 'roof-deck', wall: 0x7b6b5a });
  k.style({ name: 'pl-mirror', from: 'pool', wall: 0x0d1517 });
  k.style({ name: 'pl-pad', from: 'helipad', wall: 0x8b8781 });
  k.style({ name: 'pl-pad-red', from: 'helipad', wall: 0x786457 });

  yield* embassy(k);
  yield* bridge(k);
  yield* occ(k);
  yield* krungsri(k);
  yield* ventures(k);
  yield* wave(k);
  yield* athenee(k);
  yield* point(k);
  yield* residence(k);
  yield* stepped(k);
  yield* steps(k);
  yield* homes(k);
  yield* grounds(k);
  yield* field(k);
  yield* night(k);
  // slivers of the outline data that stand inside bigger things, or where the photo shows nothing
  for (const id of [864, 871, 130]) k.take(id);
  k.autoRest({
    392: { h: 7 },
    456: { h: 5 },
    659: { h: 5 },
    669: { h: 12 },
    442: { h: 5 },
  });
}
