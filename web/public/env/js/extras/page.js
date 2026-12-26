// The hand-made parts of the city in js/city.js: a folder in js/extras/ with page.js (what is built) and ground.js (what makes way for it).
import { CITY } from '../city.js';
export const extras = () => import(`./${CITY.extras || 'none'}/page.js`); // -> { mods, landmarks }
