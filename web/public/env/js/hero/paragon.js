// Siam: the big mall with its glass drum, the two older centres beside it, the office tower, the garden hotel and its residences.
// Outlines come from plan/paragon.json; heights, roofs and facades were measured on the two slanted photographs in plan/paragon-raw.jpg.
import { mall } from './paragon/mall.js';
import { center } from './paragon/center.js';
import { discovery, tower } from './paragon/discovery.js';
import { hotel } from './paragon/hotel.js';
import { rest } from './paragon/rest.js';
export default function* (k) {
  for (const f of [mall, tower, discovery, center, hotel, rest]) {
    yield* f(k);
    yield;
  }
  // everything else is low; the wooded grounds in the middle stay plain and nameless
  const quiet = {};
  for (const b of k.list) quiet[b.id] = { sign: b.c[1] > 505 && b.kind === 'shophouse' };
  for (const id of [298, 330, 300, 308, 354, 511]) quiet[id] = { type: 'house', sign: false };
  Object.assign(quiet[279], { type: 'shed', h: 13 });
  Object.assign(quiet[432], { type: 'shed', h: 12 });
  Object.assign(quiet[533], { type: 'shed', h: 11 });
  k.autoRest(quiet);
}
