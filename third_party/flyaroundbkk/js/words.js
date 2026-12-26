// Signage strings for Mumbai street signs, shop boards, stalls, buses, and number plates.
// All businesses and phone numbers are fictional. `CITY.words` overrides this table if provided.
import { CITY } from './city.js';

const EN = {};
const all = { ...EN, ...CITY.words };

/** Returns mapped city signage text when overridden in CITY.words, otherwise the text itself (with any stray Thai script stripped). */
export const word =
  CITY.lang === 'th' ? (t) => t : (t) => (typeof t !== 'string' ? t : (all[t] ?? t.replace(/[\u0e00-\u0e7f]+/g, '').trim()));
