// The way in to each tower: a glass hall breaking out of the podium, a thin canopy with lit battens on two posts, the name on its edge,
// planting in raised beds either side. Without them the towers stand on the pavement like cartons.
import * as U from '../util.js';
import { H } from '../solid.js';
import { onWall, len } from './tools.js';
// building, name (made up where the survey has none), place along the street side (0..1), width, colours of the canopy: edge and underside
const LIST = [
  [132, 'CHIDLOM HEIGHTS', 0.5, 12, 0xe9e4d8, 0x8a5f3c],
  [214, 'THE LANTERN', 0.5, 10, 0x2a2c2d, 0x9a744c],
  [181, 'SOMKID GARDENS', 0.5, 11, 0xefece4, 0x7d5a3e],
  [47, 'CHIDLOM PLACE', 0.35, 16, 0xecebe5, 0x3a3f42],
  [79, 'MALI COURT', 0.3, 13, 0x1d2224, 0x8f6a45],
  [202, 'THE TOWER', 0.5, 14, 0xd9d6cc, 0x33383a],
  [200, 'THE VILLA', 0.5, 10, 0xefece4, 0x8a6443],
  [219, 'THE OVAL', 0.5, 13, 0x33302c, 0xa07a50],
  [141, null, 0.5, 10, 0xd9d6cc, 0x3a3f42],
  [169, 'PHETCHABURI ONE', 0.5, 11, 0x2a2c2d, 0x7d5a3e],
  [176, null, 0.5, 9, 0xefece4, 0x6f563e],
  [179, 'BAAN SUAN THONG', 0.5, 10, 0xe2ddd0, 0x8a6443],
  [46, 'PLOENCHIT COURT', 0.4, 13, 0xf0eee7, 0x2f3437],
  [92, null, 0.5, 16, 0xe6e2d8, 0x33383a],
  [95, 'LANGSUAN 24', 0.5, 11, 0xefece4, 0x8a6443],
  [189, null, 0.5, 10, 0x33302c, 0x9a744c],
  [291, 'SUAN COURT', 0.5, 9, 0xe2ddd0, 0x7d5a3e],
  [215, 'BAAN NA VARANG', 0.5, 13, 0xe9e4d8, 0x8a5f3c],
  [266, 'CAPE HOUSE', 0.5, 11, 0xefece4, 0x7d5a3e],
  [221, null, 0.5, 11, 0x2a2c2d, 0x8f6a45],
  [167, 'LANGSUAN LODGE', 0.5, 10, 0xe2ddd0, 0x6f563e],
  [97, null, 0.5, 13, 0xe9e7de, 0x33383a],
  [100, null, 0.5, 14, 0xe4e4df, 0x3a3f42],
];
// longest side that looks to a street, as [from, to]
function front(b) {
  let best = null,
    m = 0;
  b.foot.forEach((p, i) => {
    const q = b.foot[(i + 1) % b.foot.length],
      l = len(p, q) * (b.edges?.[i] === '1' ? 3 : b.edges?.[i] === '0' ? 1 : 0.2);
    if (l > m) ((m = l), (best = [p, q]));
  });
  const area = b.foot.reduce((s, p, i) => {
    const q = b.foot[(i + 1) % b.foot.length];
    return s + p[0] * q[1] - q[0] * p[1];
  }, 0);
  return area > 0 ? best : [best[1], best[0]];
}
export default function (k) {
  k.style({ name: 'ch-hall', from: 'ch-lobby', bay: 1.6, floor: 2.4, ground: 5.6, streetBay: 3.2, corner: 0.15, crown: 0.3, slab: [0.2, 0.15], fins: [1, 0.1, 0.25], lit: 1.4, dirt: 0.05 }); // prettier-ignore
  LIST.forEach(([id, text, t, w, edge, under], n) => {
    const b = k.b(id),
      [p, q] = front(b),
      L = len(p, q);
    w = Math.min(w, L - 2);
    const u = U.clamp(t * L, w / 2 + 1, L - w / 2 - 1),
      ex = (q[0] - p[0]) / L,
      ey = (q[1] - p[1]) / L,
      at = (a, o) => [p[0] + ex * a + ey * o, p[1] + ey * a - ex * o],
      h = 4.7;
    k.tower(
      [at(u - w / 2 + 1, 1.3), at(u + w / 2 - 1, 1.3), at(u + w / 2 - 1, -0.4), at(u - w / 2 + 1, -0.4)],
      0,
      8.2,
      'ch-hall',
      {
        skip: [2],
        seed: (n * 0.618) % 1,
        roof: { program: 'none', surface: 'ch-roof-grey', parapet: 0.25, beacons: false },
      },
    );
    k.solid((s) => {
      onWall(s, p, q);
      s.ink(edge, H.white).box(u, h, 3, w, 0.32, 4.4);
      s.ink(under, H.plain).box(u, h - 0.05, 3, w - 0.3, 0.05, 4.1);
      s.ink(0xffe0b4, H.lamp);
      const m = Math.round(w / 1.7);
      for (let i = 0; i < m; i++) s.box(u + ((i + 0.5) / m - 0.5) * (w - 1), h - 0.1, 3, 0.1, 0.06, 3.5);
      s.ink(edge, H.steel);
      for (const c of [-1, 1]) s.rod([u + c * (w / 2 - 0.9), 0, 4.5], [u + c * (w / 2 - 0.9), h, 4.5], 0.13, 0.13, 8);
      // raised beds, a step of light under their lip
      for (const c of [-1, 1]) {
        const l = Math.min(7, (c < 0 ? u : L - u) - w / 2 - 0.4);
        if (l < 1.6) continue;
        const x = u + c * (w / 2 + 0.4 + l / 2);
        s.ink(0x8d8a82, H.stone).box(x, 0, 1.5, l, 0.62, 1.5);
        s.ink(0x3a2f24, H.bed).box(x, 0.62, 1.5, l - 0.3, 0.05, 1.2);
        s.ink(0xffd9a6, H.lamp).box(x, 0.44, 2.27, l - 0.2, 0.05, 0.03);
        for (let i = 0; i < l / 0.95; i++) {
          const [sx, sy] = at(x - l / 2 + 0.5 + i * 0.95, 1.5 + ((i * 0.618) % 1) * 0.4 - 0.2);
          k.shrub(sx, sy, 0.55, 0.85 + 0.5 * ((i * 0.382 + n * 0.2) % 1), [0x3f6b2c, 0x57803a, 0x6f8f3e, 0x35582c][(i + n) % 4]);
        }
      }
    });
    if (text) k.sign({ text, wall: [p, q], t: u / L, h: h + 0.42, w: Math.min(w * 0.7, text.length * 0.55), high: 0.62, out: 5.1, style: 'letters', color: 0xfff0d8, depth: 0.08, bright: 1.3 }); // prettier-ignore
    k.glow(...at(u, 3.2), w * 0.75, 0xffd6a0, 1.7);
  });
}
