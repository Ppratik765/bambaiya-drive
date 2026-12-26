// The landmarks the page knows by name: those in js/city.js, or else a handful chosen from data/places.json.
// SPOTS: id, name, local name, east, north, look-at height, distance, turn, tilt, best hour, fact, height of the label, weather
import { CITY } from './city.js';
import { START, SUNSET } from './place.js';
export const SPOTS = CITY.spots || [];
export const MORE = CITY.more || []; // the same, found by search and by link only: no button and no label
export const PASSING = CITY.passing || []; // named on the way past: name, local name, east, north, how near
export const TOUR = CITY.tour ? [...CITY.tour] : [];
// every place there is for the search: name, local name, east, north, distance to see it from, kind (b t s p d)
export const places = fetch('data/places.json')
  .then((r) => (r.ok ? r.json() : []))
  .catch(() => []);
const BEST = { b: [14, 7], p: [8, 2], d: [6, 2], s: [3, 1], t: [6, 2] }; // which kinds make a good stop: how much sooner, how many
/** Resolves when SPOTS is complete */
export const spotted = CITY.spots
  ? Promise.resolve()
  : places.then((all) => {
      const [x, y] = START,
        far = (p) => Math.hypot(p[2] - x, p[3] - y);
      // the largest near the opening view, no two of them close together and not all of one kind
      const ranked = all
          .filter((p) => p[0] && BEST[p[5]] && far(p) < 9000 && p[4] < 4000)
          .map((p) => [(BEST[p[5]][0] * Math.sqrt(p[4])) / (1 + far(p) / 3000), p])
          .sort((a, b) => b[0] - a[0]),
        many = {};
      for (const [, p] of ranked) {
        if (SPOTS.length > 11) break;
        if (many[p[5]] >= BEST[p[5]][1] || SPOTS.some((s) => s[1] === p[0] || Math.hypot(s[3] - p[2], s[4] - p[3]) < 500))
          continue;
        const i = SPOTS.length;
        many[p[5]] = (many[p[5]] || 0) + 1;
        let id = p[0].toLowerCase().normalize('NFD').replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, ''); // prettier-ignore
        if (!id || SPOTS.some((s) => s[0] === id)) id = 'place-' + i;
        const tall = p[5] === 'b',
          d = Math.max(420, Math.min(1500, p[4] * 1.3));
        // round the clock from the late afternoon to the night, each from another side
        const hour = SUNSET + [-1.2, 0.35, -0.4, 1.2, 0.1][i % 5];
        SPOTS.push([
          id,
          p[0],
          p[1] || '',
          p[2],
          p[3],
          tall ? 60 : 15,
          d,
          ((i * 137) % 360) - 180,
          tall ? 12 : 20,
          hour,
          '',
          tall ? 150 : 40,
        ]);
      }
      // the tour goes to the nearest next, so that it wanders instead of jumping about
      const left = [...SPOTS];
      let [px, py] = START;
      while (left.length) {
        left.sort((a, b) => Math.hypot(a[3] - px, a[4] - py) - Math.hypot(b[3] - px, b[4] - py));
        const s = left.shift();
        [px, py] = [s[3], s[4]];
        TOUR.push(s[0]);
      }
    });
