// Bangkok: the ground that belongs to hand-made parts. Read by the workers too, so nothing here may need the page or three.js.
import { cleared } from '../../lm/clear.js';
export { cleared };
// the temple in js/hero/pathum/temple.js, and the ones in js/lm
export const precinct = (x, y) => (x > 595 && x < 760 && y > 75 && y < 215) || cleared(x, y);
export { inHero } from '../../hero/area.js';
export { paved } from '../../lm/silom/clear.js';
export { replaced } from '../../hero/list.js';
export { outside, inStation, clearStations } from '../../rail/line.js';
export { arch, decked, pieces } from '../../lm/bridges/clear.js';
