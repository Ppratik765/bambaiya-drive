// Chidlom, from Phetchaburi Road down Soi Chidlom to Ploenchit Road and Langsuan. Modelled by area in chidlom/; what is left over is built by rule.
import styles from './chidlom/styles.js';
import centre from './chidlom/centre.js';
import north from './chidlom/north.js';
import soi from './chidlom/soi.js';
import ploenchit from './chidlom/ploenchit.js';
import langsuan from './chidlom/langsuan.js';
import grounds from './chidlom/grounds.js';
import porches from './chidlom/porches.js';
import rest from './chidlom/rest.js';
export default function* (k) {
  styles(k);
  yield* centre(k);
  yield;
  yield* north(k);
  yield;
  yield* soi(k);
  yield;
  yield* ploenchit(k);
  yield;
  yield* langsuan(k);
  yield;
  porches(k);
  yield;
  grounds(k);
  rest(k);
}
