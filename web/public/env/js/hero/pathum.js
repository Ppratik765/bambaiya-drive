// The block south and north of Rama I between Henri Dunant Road and Ratchadamri: the temple precinct with its lotus pond, the police
// headquarters and the police hospital. Everything is placed from the photographs in plan/; each part has its own file in pathum/.
import { styles } from './pathum/styles.js';
import { police } from './pathum/police.js';
import { temple } from './pathum/temple.js';
import { north } from './pathum/north.js';
import { hospital } from './pathum/hospital.js';
import { golf } from './pathum/golf.js';
export default function* (k) {
  styles(k);
  yield* police(k);
  yield;
  yield* hospital(k);
  yield;
  yield* temple(k);
  yield;
  north(k);
  golf(k);
  yield;
  // small leftovers: plain service blocks inside the walled compounds, no shops there; houses in the lane behind the canal
  const o = {};
  for (const id of [759, 781, 783, 768, 1176, 992, 1032, 1185, 979]) o[id] = { type: 'block', sign: false };
  for (const id of [1039, 1230, 1138, 1162, 1465, 1286]) o[id] = { type: 'hall', sign: false };
  for (const id of [549, 901, 1050]) o[id] = { type: 'block', sign: false };
  for (const id of [988, 999, 1033, 1055, 1088, 1108, 1149, 1161, 1251]) o[id] = { type: 'house', sign: false };
  // the survey's heights are wrong for these two: a plant nursery under shade nets and a low white annex
  o[260] = { type: 'shed', h: 4, sign: false };
  o[1032] = { type: 'hall', h: 5.5, sign: false };
  k.autoRest(o);
}
