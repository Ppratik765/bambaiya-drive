// What stands on the roofs of the skyline: plant rooms, cooling cells, chillers, ducts, tanks. It is part of the one solid mesh of this
// site: about a hundred roofs spread over five kilometres would otherwise wake every instanced model of the kit for a few copies each,
// and those would come and go at the edge of their range.
import { box, ccw, clamp, rnd, rect, insideP, edgeDist, area2 } from '../../hero/util.js';
import { frame } from './both.js';
const PLANT = new Set(['office', 'condo', 'hotel', 'mall']);
// splits a roof order into what the kit makes (deck, parapet, beacons) and what is made here
export const split = (P, o) => {
  if (o === false || (o && !PLANT.has(o.program ?? 'condo'))) return [o, null];
  const program = o?.program ?? (Math.abs(area2(P)) > 1500 ? 'mall' : 'condo');
  return [{ ...o, program: 'none' }, program];
};
export function gear(k, foot, y1, o, program) {
  const P = ccw(foot),
    area = Math.abs(area2(P));
  if (area < 40) return;
  const b = box(P),
    f = frame(b.x, b.y, b.a),
    h = y1 - (o.parapet ?? clamp(0.5 + area / 400, 0.55, 1.25)),
    r = rnd((Math.abs(b.x * 3.7 + b.y * 1.3 + y1) % 97) + 1),
    used = [];
  // a free rectangle on the deck; near: 0..1 pull towards the middle
  const put = (L, W, near = 0) => {
    for (let i = 0; i < 18; i++) {
      const turn = !near && r.is(0.35),
        [l, w] = turn ? [W, L] : [L, W],
        pull = 1 - near * (1 - i / 18),
        u = (r() - 0.5) * Math.max(0, b.L - l - 1.6) * pull,
        v = (r() - 0.5) * Math.max(0, b.W - w - 1.6) * pull;
      if (used.some((q) => Math.abs(u - q[0]) < (l + q[2]) / 2 + 0.6 && Math.abs(v - q[1]) < (w + q[3]) / 2 + 0.6)) continue;
      const fits = [
        [-1, -1],
        [0, -1],
        [1, -1],
        [1, 0],
        [1, 1],
        [0, 1],
        [-1, 1],
        [-1, 0],
      ].every(([s, t]) => {
        // prettier-ignore
        const p = f(u + (s * l) / 2, v + (t * w) / 2);
        return insideP(P, ...p) && edgeDist(P, ...p) > 0.7;
      });
      if (!fits) continue;
      used.push([u, v, l, w]);
      return [...f(u, v), b.a + (turn ? Math.PI / 2 : 0)];
    }
  };
  const room = (L, W, H, style) => {
    const q = put(L, W, 0.9);
    if (!q) return;
    k.tower(rect(q[0], q[1], L, W, q[2]), h, h + H, style, {
      seed: r(),
      roof: { program: 'none', parapet: 0.3, beacons: false },
    });
    k.solid((s) => s.at(...q, h + H - 0.3).ink(0xc2bdb2, k.H.concrete).box(L * 0.22, 0, 0, Math.min(5, L * 0.4), 2.7, W * 0.6)); // prettier-ignore
  };
  const { clean, grille, steel } = k.H,
    many = (n, g) => {
      for (let i = 0; i < Math.round(n); i++) g();
    };
  // cooling cells in a row under one casing, a fan ring on each
  const cells = () => {
    const s = area > 500 ? 3.4 : 2.5,
      n = r.int(2, 3),
      q = put(n * s, s);
    if (!q) return;
    k.solid((c) => {
      c.at(...q, h).ink(0xaeb2ac, grille).box(0, 0.4, 0, n * s, s * 0.72, s).ink(0xd2d1c8, clean).box(0, 0.4 + s * 0.72, 0, n * s + 0.1, s * 0.22, s + 0.1); // prettier-ignore
      for (let i = 0; i < n; i++)
        c.ink(0x596062, clean).loft([[s * 0.43, 0], [s * 0.36, 0.42]], 7, (i - (n - 1) / 2) * s, 0.4 + s * 0.94, 0); // prettier-ignore
    });
  };
  const chiller = () => {
    const L = r.pick([4.6, 6.2, 7.6]),
      q = put(L, 2.3);
    if (!q) return;
    k.solid((c) => {
      c.at(...q, h)
        .ink(0xb9b8ac, grille)
        .box(0, 0.25, 0, L, 1.9, 2.1)
        .ink(0x4a5052, clean)
        .box(0, 2.15, 0, L * 0.92, 0.2, 1.5);
    });
  };
  const duct = () => {
    const L = r.in(5, 13),
      w = r.in(0.6, 1.3),
      q = put(L, w + 0.3);
    if (q)
      k.solid((c) =>
        c
          .at(...q, h)
          .ink(0xb4b8ba, steel)
          .box(0, 0.35, 0, L, w * 0.8, w)
          .box(L / 2 - w / 2, 0, 0, w, 0.4, w * 0.9),
      );
  };
  const tank = () => {
    const s = r.in(0.9, 1.6),
      q = put(s * 2.1, s * 2.1);
    if (q) k.solid((c) => c.at(...q, h).ink(r.is(0.7) ? 0xc6cacc : 0x3a6a9a, steel).loft([[s, 0], [s, s * 2], [0.05, s * 2.35]], 8)); // prettier-ignore
  };
  const vrf = () => {
    const n = r.int(3, 6),
      q = put(n * 1.1, 0.9);
    if (q)
      k.solid((c) =>
        c
          .at(...q, h)
          .ink(0xd8d8d0, grille)
          .box(0, 0.15, 0, n * 1.1, 1.65, 0.8),
      );
  };
  const vent = () => {
    const q = put(1, 1),
      s = r.in(0.6, 1.1);
    if (q)
      k.solid((c) =>
        c
          .at(...q, h)
          .ink(r.pick([0xb8bcbc, 0xd4d4cc, 0x9a9c98]), steel)
          .box(0, 0, 0, s, s * 1.1, s),
      );
  };
  if (program === 'condo') {
    many(area > 320 ? 2 : 1, () => room(clamp(b.L * 0.24, 3.6, 9), clamp(b.W * 0.4, 3.2, 7), r.in(3, 4.4), 'plant-concrete'));
    many(clamp(area / 500, 1, 2), tank);
    many(clamp(area / 400, 1, 3), vrf);
    many(clamp(area / 400, 1, 3), vent);
    return;
  }
  // a pool on the roof belongs to hotels
  if (program === 'hotel' && area > 420) {
    const L = clamp(b.L * 0.45, 9, 24),
      W = clamp(b.W * 0.5, 6, 12),
      q = put(L, W);
    if (q) k.poolDeck(q[0], q[1], h, { L, W, a: q[2], seed: r() });
  }
  if (program === 'mall')
    many(clamp(area / 1500, 1, 5), () => room(r.in(7, 15), r.in(5, 8), r.in(3, 4.6), r.pick(['plant-louvre', 'plant-concrete']))); // prettier-ignore
  else room(clamp(b.L * 0.42, 5, 26), clamp(b.W * 0.36, 4, 14), r.in(3.6, 5.4), 'plant-louvre');
  many(clamp(area / 1100, 1, 2), cells);
  many(clamp(area / 1000, 0, 2), chiller);
  many(clamp(area / 800, 1, 3), duct);
  many(clamp(area / 800, 1, 3), vent);
}
