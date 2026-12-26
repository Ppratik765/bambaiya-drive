// Mumbai extras: Bambaiya Drive mounts custom landmark GLBs via LandmarkManager.
// Strip any distant 5 km sky.png stand-in boxes overlapping the cleared landmark plots
// so coarse stand-ins never poke through the custom GLBs.
import { hooks } from '../../hooks.js';
import { cleared } from './ground.js';

export const mods = {};
export const landmarks = [];

hooks.data.push((D, x0, z0, size, file) => {
  if (!file || !D || !D.a || !D.b || D.a.length < 4 || D.b.length !== D.a.length) return;
  const a = D.a;
  const b = D.b;
  const n = a.length >> 2;
  const y0 = -z0; // engine.js passes z0 = -y0_north for both cells and 5 km stand-ins
  const keep = [];
  for (let i = 0; i < n; i++) {
    const px = x0 + (a[i * 4] / 65535) * size;
    const py = y0 + (a[i * 4 + 1] / 65535) * size;
    if (!cleared(px, py)) keep.push(i);
  }
  if (keep.length === n) return;
  const nextA = new Uint16Array(keep.length * 4);
  const nextB = new Uint16Array(keep.length * 4);
  for (let j = 0; j < keep.length; j++) {
    const src = keep[j] * 4;
    const dst = j * 4;
    nextA[dst] = a[src];
    nextA[dst + 1] = a[src + 1];
    nextA[dst + 2] = a[src + 2];
    nextA[dst + 3] = a[src + 3];
    nextB[dst] = b[src];
    nextB[dst + 1] = b[src + 1];
    nextB[dst + 2] = b[src + 2];
    nextB[dst + 3] = b[src + 3];
  }
  D.a = nextA;
  D.b = nextB;
});
