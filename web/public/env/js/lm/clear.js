// Ground cleared for hand-made landmarks. Only this file and the lists it reads are loaded by the workers.
import arun from './arun/clear.js';
import palace from './palace/clear.js';
import pho from './pho/clear.js';
import oldtown from './oldtown/clear.js';
import silom from './silom/clear.js';
import river from './river/clear.js';
import bridges from './bridges/clear.js';
import elephant from './elephant/clear.js';
import asok from './asok/clear.js';
import stadium from './stadium/clear.js';
import chatuchak from './chatuchak/clear.js';
import aphiwat from './aphiwat/clear.js';
import lumphini from './lumphini/clear.js';
import yaowarat from './yaowarat/clear.js';
import shrewsbury from './shrewsbury/clear.js';
const L = [
  arun,
  palace,
  pho,
  oldtown,
  silom,
  river,
  bridges,
  elephant,
  asok,
  stadium,
  chatuchak,
  aphiwat,
  lumphini,
  yaowarat,
  shrewsbury,
]
  .flat()
  .map((foot) => {
    const X = foot.map((p) => p[0]),
      Y = foot.map((p) => p[1]);
    return [Math.min(...X), Math.min(...Y), Math.max(...X), Math.max(...Y), foot];
  });
// which outlines reach into each 256 m square: this is asked for every house and tree
const near = new Map(),
  sq = (x, y) => Math.floor(x / 256) * 4096 + Math.floor(y / 256);
for (const l of L)
  for (let x = Math.floor(l[0] / 256); x <= Math.floor(l[2] / 256); x++)
    for (let y = Math.floor(l[1] / 256); y <= Math.floor(l[3] / 256); y++) {
      const k = x * 4096 + y;
      near.get(k)?.push(l) || near.set(k, [l]);
    }
export const cleared = (x, y) => {
  const here = near.get(sq(x, y));
  if (!here) return false;
  for (const [a, b, c, d, foot] of here) {
    if (x < a || x > c || y < b || y > d) continue;
    let q = false;
    for (let i = 0, j = foot.length - 1; i < foot.length; j = i++) {
      const [e, f] = foot[i],
        [g, h] = foot[j];
      if (f > y !== h > y && x < ((g - e) * (y - f)) / (h - f) + e) q = !q;
    }
    if (q) return true;
  }
  return false;
};
