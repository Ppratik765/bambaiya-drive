// What the generated city has to leave out because a hand-made part stands there. The page and the workers both ask; without extras in
// js/city.js the answer is always no. Import the questions from here, and wait for `surveyed` once before the first of them.
import { CITY } from '../city.js';
let G = {};
export const surveyed = import(`./${CITY.extras || 'none'}/ground.js`).then((m) => {
  G = m;
});
// places are plan metres, east and north
export const cleared = (x, y) => !!G.cleared && G.cleared(x, y); // the plot of a hand-made landmark
export const precinct = (x, y) => !!G.precinct && G.precinct(x, y); // a temple modelled by hand
export const inHero = (x, y) => !!G.inHero && G.inHero(x, y); // a district modelled house by house
export const paved = (x, y) => !!G.paved && G.paved(x, y); // a square that a mapped lane runs across
// buildings: resolves to { at(x, y, slack), ring(outline) }, true where a modelled one takes the place of a generated one
// (unless ground.js says so itself: whatever has its middle on a cleared plot)
export const replaced = async () =>
  G.replaced
    ? G.replaced()
    : {
        at: (x, y) => cleared(x, y),
        ring: (p) => cleared(p.reduce((n, q) => n + q[0], 0) / p.length, p.reduce((n, q) => n + q[1], 0) / p.length),
      };
// roads and rails, as lines { x, y, h, w, c, f }; ox, oy: where their 0, 0 lies
export const outside = (line, ox, oy) => (G.outside ? G.outside(line, ox, oy) : [line]); // the pieces that are not modelled
export const pieces = (line, ox, oy) => (G.pieces ? G.pieces(line, ox, oy) : [{ name: null, whole: true }]); // cut where a modelled bridge brings its own deck
export const arch = (line, ox, oy) => G.arch?.(line, ox, oy); // lifts a line on to a bridge that climbs higher than the data says
export const decked = (x, y, h) => !!G.decked && G.decked(x, y, h); // on such a bridge
export const inStation = (x, y) => !!G.inStation && G.inStation(x, y);
export const clearStations = (tile, id) => G.clearStations?.(tile, id); // folds the mapped outlines of modelled stations away
