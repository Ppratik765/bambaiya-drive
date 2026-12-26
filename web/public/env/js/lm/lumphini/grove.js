// Everything that grows: the trees of the plan and, on the mound between the avenues, palms on a slope.
import { plant } from '../../trees.js';
import * as PLAN from './plan.js';
import { mound, lights } from './lay.js';
const KINDS = PLAN.KINDS.split(' ');
export function grove(trees, small) {
  const flat = [],
    hill = [];
  // after dark a crown shows as far as a lamp stands under it: bright over the paths, black in the thickets
  const B = 16,
    cells = new Map();
  for (const l of lights()) {
    const k = Math.floor(l[0] / B) * 1e4 + Math.floor(l[1] / B);
    cells.get(k)?.push(l) ?? cells.set(k, [l]);
  }
  const lamp = (x, y) => {
    let s = 0;
    for (let i = -1; i < 2; i++)
      for (let j = -1; j < 2; j++)
        for (const [u, v, low] of cells.get((Math.floor(x / B) + i) * 1e4 + Math.floor(y / B) + j) ?? [])
          s += (low ? 0.35 : 1) * Math.exp(-((x - u) ** 2 + (y - v) ** 2) / 70);
    return Math.max(1, Math.min(15, Math.round(15 * (1 - Math.exp(-1.5 * s)))));
  };
  trees.forEach(([x, y, h, k, wide], i) => {
    if (small && h < 6 && i % 2) return;
    (mound(x, y) > 0.05 ? hill : flat).push([x, -y, h, KINDS[k], (i * 2.399) % 6.283, lamp(x, y), wide]);
  });
  plant('lumphini', flat);
  plant('lumphini mound', hill, { ground: (x, z) => mound(x, -z) - 0.05 });
}
