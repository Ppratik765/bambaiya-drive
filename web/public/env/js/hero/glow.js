// What Siam and Asok shed on themselves after dark. When the blocks stand, every sign, screen, street lamp, shop front and platform is added up
// on a map of its quarter (js/lightmap.js), three metres to a dot, and from then on colours the walls, roofs, tracks, trains and streets round it.
import { G } from '../engine.js';
import { LightMap } from '../lightmap.js';
import { addLights } from '../shade/rain.js';
import { STATIONS } from '../rail/line.js';
import { inHero } from './area.js';
import * as ground from './ground.js';
import { scenePal, STYLES } from './sign.js';
const CELL = 3;
// share of its face that is light: bare tubes and letters give less than a lit box of the same size
const FACE = { [STYLES.painted]: 0.1, [STYLES.lightbox]: 0.85, [STYLES.letters]: 0.4, [STYLES.neon]: 0.6, [STYLES.ticker]: 0.5 };
const SHOP = [
  [1, 0.84, 0.62],
  [0.9, 0.95, 1],
  [1, 0.68, 0.36],
  [0.72, 0.94, 1],
  [1, 0.55, 0.72],
];
const maps = [
  {
    place: { slot: 1, x: -300, y: 602, cell: CELL, w: 750, h: 374, at: [0, 512], gain: 0.62, vivid: 1.9 },
    ready: (hero) => hero.ready && ground.fronts(),
    streets: (x, y) => (inHero(x, y) ? 0.2 : 1),
  },
  {
    place: { slot: 2, x: 2810, y: -250, cell: CELL, w: 270, h: 374, at: [752, 512], gain: 0.58, vivid: 1.8 },
    ready: (hero) => hero.kits.asok?.stat,
    streets: (x, y) => (Math.hypot(x - 3230, y + 810) < 200 ? 0.6 : 1),
  },
];
const middle = (c) => {
  const l = (c[0] + c[1] + c[2]) / 3;
  return c.map((v) => l + (v - l) * 0.8);
};
function gather({ x, y, cell, w, h }, signs) {
  const L = [],
    R = 60,
    here = (px, py) => px > x - R && px < x + w * cell + R && py < y + R && py > y - h * cell - R,
    put = (px, py, up, c, q, far) => here(px, py) && q > 0.05 && L.push([px, py, up, c[0] * q, c[1] * q, c[2] * q, far]);
  for (const r of signs.rows) {
    const [px, up, z, yaw, wide, high, , style] = r,
      face = r.board && style === STYLES.lightbox ? r.board.map((v, i) => v * 0.8 + r[12 + i] * 0.25) : [r[12], r[13], r[14]];
    // the light lies before the sign, not in the wall behind it
    put(px + Math.sin(yaw) * 3, -z - Math.cos(yaw) * 3, up, middle(face), Math.min(wide * high, 60) * FACE[style] * r[16] * 0.8);
  }
  for (const [px, up, z, r, ...c] of signs.pools) if (c[3] < 0) put(px, -z, up + 3, c, Math.min(r, 14) * 0.3);
  for (const s of signs.screens) {
    // the pictures change all the time: a pale mean of what a screen shows, with a lean to its first scenes
    const k = Math.floor((s.seed ?? 0) * 400),
      c = s.color ?? [0, 1, 2].map((i) => 0.42 + 0.35 * scenePal(k)[i] + 0.2 * scenePal(k + 1)[i]);
    put(s.x, s.y, s.h, c, Math.min(s.power * s.r * s.r * 0.75, 170), Math.min(45 + s.r * 5, 115));
  }
  for (const [px, py, r, c] of ground.pools) put(px, py, 7, c, Math.min(r, 14) * 0.055);
  const f = ground.fronts() || [];
  for (let i = 0; i < f.length; i += 5) {
    const [ax, ay, bx, by, k] = f.slice(i, i + 5),
      l = Math.hypot(bx - ax, by - ay) || 1,
      ox = ((by - ay) / l) * 2.5,
      oy = (-(bx - ax) / l) * 2.5; // outside is to the right of the wall
    for (let s = 4.5; s < l; s += 9) {
      const q = (Math.imul(i + s, 2654435761) >>> 24) / 255;
      put(
        ax + ((bx - ax) * s) / l + ox,
        ay + ((by - ay) * s) / l + oy,
        3.5,
        SHOP[Math.floor(q * 4.99)],
        (1.2 + 1.3 * k) * (0.3 + 1.1 * q),
      );
    }
  }
  // tubes over the platforms, and what falls through their open sides
  for (const s of STATIONS)
    for (let u = -s.half; u <= s.half; u += 9) {
      const a = s.id === 'ratchadamri' ? [0.17, -0.985] : [0.986, -0.167];
      put(s.at[0] + a[0] * u, s.at[1] + a[1] * u, s.two ? 17 : 15, [1, 0.88, 0.68], s.two ? 8 : 5, 48);
    }
  return L;
}
// the strongest of them hang low enough over the street to be mirrored in it
function mirror(L) {
  const near = L.filter((l) => l[2] > 4 && l[2] < 45 && l[3] + l[4] + l[5] > 9).sort(
    (a, b) => b[3] + b[4] + b[5] - a[3] - a[4] - a[5],
  );
  near.length = Math.min(near.length, 220);
  const col = near.flatMap((l) => {
    const m = Math.max(l[3], l[4], l[5]);
    return [l[3], l[4], l[5]].map((v) => (v / m) * Math.min(0.5 + m / 14, 3));
  });
  addLights(new Float32Array(near.flatMap((l) => [l[0], l[2], -l[1]])), new Float32Array(col), { height: true, power: 1 });
}
export const stats = {};
export function update(hero) {
  // nothing is spent on it by day
  if (!maps.length || G.uNight.value < 0.01) return;
  for (const m of maps)
    if (m.ready(hero)) {
      maps.splice(maps.indexOf(m), 1);
      const L = gather(m.place, hero.signs);
      mirror(L);
      new LightMap({ ...m.place, streets: m.streets }).build(L, (top) => (stats[m.place.slot] = { lights: L.length, top }));
      return;
    }
}
