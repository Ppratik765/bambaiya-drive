// Pieces that the station and the raised walkways are put together from: decks with their balustrades and roofs, stairs, pillars.
import { along, shift } from '../silom/masonry.js';
import { beam, lengths, on, pane, V } from './both.js';
// a walkway along points at height h. o: w width, roof (height above the floor, 0 for none), glass (walls of glass up to the roof),
// legs: chainages of pillars, open: [[from, to, side]] stretches without a balustrade
export function walk(k, P, h, { w = 4.4, roof = 3.3, glass = false, legs = [], open = [], light = 0xffe2b8, thick = 0.9 } = {}) {
  const { clean, steel, pane: clear, neon, concrete } = k.H,
    [L, R] = [shift(P, -w / 2), shift(P, w / 2)],
    s = lengths(P),
    m = s[s.length - 1];
  for (let i = 1; i < P.length; i++) k.flat([R[i - 1], R[i], L[i], L[i - 1]], h, 'aq-floor', { a: Math.atan2(P[i][1] - P[i - 1][1], P[i][0] - P[i - 1][0]) }); // prettier-ignore
  k.solid((b) => {
    for (let i = 1; i < P.length; i++) {
      const [a, c, d, e] = [R[i - 1], R[i], L[i], L[i - 1]];
      b.at(0, 0).ink(0xd2d0c8, clean);
      b.quad(V(...a, h - thick), V(...c, h - thick), V(...c, h + 0.12), V(...a, h + 0.12));
      b.quad(V(...d, h - thick), V(...e, h - thick), V(...e, h + 0.12), V(...d, h + 0.12));
      b.ink(0xa9a79f, concrete).quad(V(...a, h - thick), V(...e, h - thick), V(...d, h - thick), V(...c, h - thick));
      if (roof) {
        const y = h + roof,
          [a1, c1, d1, e1] = [shift(P, w / 2 + 0.7)[i - 1], shift(P, w / 2 + 0.7)[i], shift(P, -w / 2 - 0.7)[i], shift(P, -w / 2 - 0.7)[i - 1]]; // prettier-ignore
        // a flat vault: two falls to a ridge
        b.ink(0xe2e4e0, clean);
        b.quad(V(...a1, y), V(...c1, y), V(...P[i], y + 0.55), V(...P[i - 1], y + 0.55));
        b.quad(V(...P[i - 1], y + 0.55), V(...P[i], y + 0.55), V(...d1, y), V(...e1, y));
        b.quad(V(...a1, y - 0.22), V(...c1, y - 0.22), V(...c1, y), V(...a1, y));
        b.quad(V(...d1, y - 0.22), V(...e1, y - 0.22), V(...e1, y), V(...d1, y));
        b.ink(light, neon);
        for (const e of w > 5 ? [-0.55, 0.55] : [0]) {
          const M = shift(P, e * (w / 2));
          beam(b, [...M[i - 1], y + 0.2], [...M[i], y + 0.2], 0.3, 0.08);
        }
      }
    }
  });
  // balustrades and posts
  for (const [Q, side] of [
    [R, 1],
    [L, -1],
  ])
    // prettier-ignore
    k.solid((b) => {
      const n = Math.max(1, Math.round(m / 3)),
        z = lengths(Q),
        e = z[z.length - 1] / m;
      for (let i = 0; i < n; i++) {
        const [d0, d1] = [(i / n) * m, ((i + 1) / n) * m];
        if (open.some(([a, c, o]) => o === side && d1 > a + 0.1 && d0 < c - 0.1)) continue;
        const p = on(Q, d0 * e, z),
          q = on(Q, d1 * e, z);
        b.ink(0xb9cdd0, clear);
        pane(b, [p[0], p[1], h + 0.1], [q[0], q[1], h + 0.1], glass && roof ? roof - 0.2 : 1.05);
        b.ink(0xb4b9ba, steel);
        beam(b, [p[0], p[1], h + 1.18], [q[0], q[1], h + 1.18], 0.08, 0.07);
        if (roof && i % 2 === 0) b.at(p[0], p[1], p[2], h).box(0, 0, 0, 0.16, roof, 0.16);
        else b.at(p[0], p[1], p[2], h).box(0, 0, 0, 0.05, 1.15, 0.05);
      }
    });
  k.solid((b) => {
    b.ink(0xb0aea6, concrete);
    for (const d of legs) {
      const p = on(P, d, s);
      b.at(p[0], p[1], p[2], 0).box(0, 0, 0, 0.9, h - thick - 0.7, 1.1).box(0, h - thick - 0.7, 0, 1, 0.7, Math.max(1.2, w * 0.86)); // prettier-ignore
    }
  });
  along(P, 9, (x, y) => {
    k.glow(x, y, w * 0.9, light, 2.2, h + 0.06);
    k.glow(x, y, w * 1.5, 0xffe6c8, 0.8);
  });
}
// a straight flight from p (height h0) up to q (height h1), w wide; roof: a sloping sheet over it
export function stairs(k, p, q, h0, h1, w = 2.4, { roof = true, color = 0xb9b6ad } = {}) {
  const { stone, clean, steel, pane: clear, neon } = k.H,
    n = Math.max(3, Math.round((h1 - h0) / 0.36)),
    at = (t) => [p[0] + (q[0] - p[0]) * t, p[1] + (q[1] - p[1]) * t],
    l = Math.hypot(q[0] - p[0], q[1] - p[1]),
    a = Math.atan2(q[1] - p[1], q[0] - p[0]),
    x = (Math.sin(a) * w) / 2,
    y = (-Math.cos(a) * w) / 2;
  k.solid((b) => {
    b.ink(color, stone);
    for (let i = 0; i < n; i++) {
      const m = at((i + 0.5) / n);
      b.at(m[0], m[1], a, h0 + ((h1 - h0) * i) / n).box(0, -0.1, 0, l / n + 0.02, (h1 - h0) / n + 0.1, w);
    }
    b.ink(0xcfccc3, clean);
    beam(b, [p[0], p[1], h0 + 0.05], [q[0], q[1], h1 + 0.05], w * 0.7, 0.55);
    for (const s of [-1, 1]) {
      const [c, d] = [p, q].map((v) => [v[0] + x * s, v[1] + y * s]);
      b.ink(0xd9d7cf, clean);
      beam(b, [...c, h0 + 0.34], [...d, h1 + 0.34], 0.14, 0.75);
      b.ink(0xb9cdd0, clear);
      pane(b, [...c, h0 + 0.34], [...d, h1 + 0.34], 0.75);
      b.ink(0xaeb3b4, steel);
      beam(b, [...c, h0 + 1.16], [...d, h1 + 1.16], 0.07, 0.07);
      if (roof) for (const t of [0.04, 0.35, 0.66, 0.97]) b.at(c[0] + (d[0] - c[0]) * t, c[1] + (d[1] - c[1]) * t, a, h0 + (h1 - h0) * t).box(0, 0, 0, 0.12, 2.9, 0.12); // prettier-ignore
    }
    if (roof) {
      const e = 0.6 / l;
      b.ink(0xe2e4e0, clean);
      beam(b, [...at(-e), h0 + 3 - (h1 - h0) * e], [...at(1 + e), h1 + 3 + (h1 - h0) * e], w + 0.9, 0.12);
      b.ink(0xffe2b8, neon);
      beam(b, [...at(0), h0 + 2.86], [...at(1), h1 + 2.86], 0.2, 0.06);
    }
  });
  k.glow(p[0], p[1], 4.5, 0xffe4c0, 1.4);
}
