// Bangkok's hand-made parts: the Skytrain with its stations (js/rail), the district from Siam to Ploenchit house by house (js/hero),
// fourteen places outside it (js/lm), and the plainer models of other landmarks.
import * as rail from '../../hero/rail.js';
import * as hero from '../../hero/index.js';
import * as sites from '../../lm/index.js';
import { old } from '../../landmarks-old.js';
import { modern } from '../../landmarks-new.js';
// parts with init(ctx) and update(dt, eye), by the names they have in js/mods.js
export const mods = { rail, hero, sites };
// models that are always there: { name, x, y, f(build) }
export const landmarks = sites.merge([...old, ...modern]);
