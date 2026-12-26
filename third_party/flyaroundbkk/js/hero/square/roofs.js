// What stands on the flat roofs of the shop rows: condensers, tanks, cafes, plant beds, and the lit huts people built up there.
import { rnd, H } from './lib.js';
const { cos, sin, PI, max, min, round } = Math;
// a hut of corrugated sheet with a light in it, its door towards the middle of the roof (local z)
function hut(k, x, y, d, a, L, W, r) {
  const c = r.pick([0xb8bfc0, 0x8f9a9c, 0x6f8fa0, 0xa8785a, 0xd8d2c0, 0x5f7f74]),
    h = r.in(2.3, 2.7),
    lit = r.is(0.75);
  k.solid((b) => {
    b.at(x, y, a, d).ink(c, H.sheet).box(0, 0, 0, L, h, W);
    b.ink(r.pick([0x9aa09f, 0x7d5a44, 0xc4c6c0, 0x4f7f9a]), H.sheet).quad(b.P(-L / 2 - 0.3, h, W / 2 + 0.9), b.P(L / 2 + 0.3, h, W / 2 + 0.9), b.P(L / 2 + 0.3, h + 0.7, -W / 2 - 0.2), b.P(-L / 2 - 0.3, h + 0.7, -W / 2 - 0.2), null, [[0, 0], [L, 0], [L, W], [0, W]]); // prettier-ignore
    b.ink(0x55595a, H.sheet).quad(b.P(L / 2 + 0.3, h - 0.06, W / 2 + 0.9), b.P(-L / 2 - 0.3, h - 0.06, W / 2 + 0.9), b.P(-L / 2 - 0.3, h + 0.62, -W / 2 - 0.2), b.P(L / 2 + 0.3, h + 0.62, -W / 2 - 0.2)); // prettier-ignore
    b.ink(lit ? r.pick([0xffc987, 0xffe0b0, 0xdff0ff]) : 0x2a3236, lit ? H.lamp : H.glass)
      .box(-L * 0.2, 0.95, W / 2 + 0.01, L * 0.34, 1, 0.04)
      .ink(0x3b3f40, H.plain)
      .box(L * 0.24, 0, W / 2 + 0.01, 0.85, 1.95, 0.05);
    if (lit) b.ink(0xfff2d8, H.neon).box(0, h - 0.12, W / 2 + 0.5, min(L * 0.5, 1.3), 0.06, 0.06);
  });
  const p = (u, z) => [x + cos(a) * u + sin(a) * z, y + sin(a) * u - cos(a) * z];
  if (lit) k.glow(...p(0, W / 2 + 1.6), 4.2, 0xffd2a0, 1.5, d + 0.1);
  if (r.is(0.6)) k.part('washing', ...p(r.in(-1, 1), W / 2 + 2.4), d, { a });
  for (let i = 0; i < 4; i++) k.shrub(...p((i - 1.5) * L * 0.27, W / 2 + 1.3), d, r.in(0.5, 0.9));
}
// repairs in tar and cement, a boardwalk to the machines, crates, boards and pots left lying
function litter(k, at, L, W, d, a, r) {
  k.solid((b) => {
    for (let i = r.int(2, 5); i-- > 0;) {
      const [x, y] = at(r.in(0.2, 0.8) * L, r.in(-0.6, 0.6) * W),
        l = r.in(0.12, 0.3) * L,
        w = r.in(0.6, 2.6);
      b.at(x, y, a, d + 0.02 + i * 0.006).ink(r.pick([0x4a4a48, 0x6a6863, 0xb9b6ab, 0x8d857a, 0x57534d]), H.concrete);
      b.quad(b.P(-l, 0, w), b.P(l, 0, w), b.P(l, 0, -w), b.P(-l, 0, -w), null, [[0, 0], [l, 0], [l, w], [0, w]]); // prettier-ignore
    }
    if (r.is(0.4)) {
      const [x, y] = at(L / 2, r.in(-0.5, 0.5) * W);
      b.at(x, y, a, d + 0.08)
        .ink(r.pick([0x7d7466, 0x8a7a62, 0x6f6a62]), H.deck)
        .box(0, 0, 0, L * 0.8, 0.08, 0.9);
    }
  });
  for (let i = r.int(0, 2); i-- > 0;) {
    const u = r.in(0.15, 0.85) * L,
      v = r.in(-0.75, 0.75) * W;
    for (let j = r.int(2, 4); j-- > 0; )
      k.part('block', ...at(u + r.in(-0.9, 0.9), v + r.in(-0.7, 0.7)), d, { a: a + r.in(-0.3, 0.3), size: [r.in(0.4, 1.3), r.in(0.2, 0.9), r.in(0.4, 0.9)], color: r.pick([0x8a6a44, 0x3f6f9a, 0xa33c30, 0xc9c2b2, 0x6f7472, 0xd8b23a]) }); // prettier-ignore
  }
}
// things on one roof, by letter: a: rows of condensers, c: roof cafe, p: planting, t: tanks, h: stair hut, d: ducts, o: solar, k: skylights,
// j: junk, B: barrel skylights, x: nothing
export function furnish(k, g, u, W, r, huts = 0) {
  const d = u.h - 0.7,
    L = u.b - u.a,
    at = (x, v) => g(u.a + x, v),
    a = g.a;
  if (W > 5 && !/[coB]/.test(u.top))
    for (let x = 0; L - x > 5.5; x += 11) {
      if (!r.is(huts)) continue;
      const w = min(L - x, 11),
        l = min(w - 1.4, r.in(3.6, 6.5)),
        side = r.pick([-1, 1]);
      hut(k, ...at(x + w / 2, side * (W - 2.6)), d, a + (side > 0 ? 0 : PI), l, r.in(2.8, 3.6), r);
    }
  // pipes along the parapet, a dish, drums of water: what no roof here is without
  if (L > 5) {
    const v = r.pick([-1, 1]) * (W - 0.8);
    if (r.is(0.36)) k.pipes([at(0.6, v), at(L - 0.6, v)], d, { w: 0.7 });
    if (r.is(0.5)) k.part('dish', ...at(r.in(1, L - 1), -v * 0.94), d, { a: a + r.in(-1, 1), s: r.in(1, 1.7) });
    if (r.is(0.42)) k.part('tankPlastic', ...at(r.in(1, L - 1), r.in(-0.8, 0.8) * W), d, { s: r.in(0.7, 1), color: r.pick([0x3a6fa8, 0xaab0b2, 0xaab0b2, 0xd9d4c4]) }); // prettier-ignore
  }
  litter(k, at, L, W, d, a, r);
  for (const c of u.top) {
    if (c === 'a')
      for (const s of r.is(0.5) ? [-1, 1] : [r.is(0.5) ? 1 : -1])
        for (let x = 1.2; x < L - 1; x += 1.15) r.is(0.82) && k.part('vrf', ...at(x, s * (W - 1.2)), d, { a: a + PI / 2 });
    if (c === 'c') {
      k.flat(g.rect(u.a + 0.4, -W + 0.6, u.b - 0.4, W - 0.6), d + 0.06, 'roof-deck', { a, tint: [0.92, 0.9, 0.86] });
      for (let x = 2; x < L - 1.5; x += 3.1)
        for (let v = -W + 2.2; v < W - 1.8; v += 3.1)
          if (r.is(0.8))
            k.part('parasol', ...at(x + r.in(-0.3, 0.3), v), d + 0.06, {
              color: r.pick([0xf0e6d0, 0xe8d9b8, 0xdedad0]),
              s: 0.85,
              a: r() * 3,
            });
      for (let v = -W + 1; v < W; v += 2.6)
        k.bulbs(g.at(u.a + 0.5, v, d + 3.4), g.at(u.b - 0.5, v, d + 3.4), { n: max(5, round(L / 1.1)), sag: 0.5 });
      k.glow(...at(L / 2, 0), max(L, W * 2) * 0.55, 0xffb060, 2, d + 0.12);
      for (let x = 0.8; x < L; x += 1.7) for (const s of [-1, 1]) k.shrub(...at(x, s * (W - 0.7)), d, r.in(0.8, 1.4));
    }
    if (c === 'p') for (let x = 0.9; x < L - 0.4; x += 1.3) for (const s of [-1, 1]) r.is(0.75) && k.shrub(...at(x, s * (W - 0.8)), d, r.in(0.7, 1.6)); // prettier-ignore
    if (c === 't')
      for (let i = 0; i < 3; i++)
        k.tank(...at(1.4 + i * 1.9, r.pick([-1, 1]) * (W - 2.6)), d, r.in(0.65, 0.85), 1.8, { steel: r.is(0.7) });
    if (c === 'h') k.stairHut(...at(L * r.in(0.3, 0.7), r.in(-0.4, 0.4) * W), d, { a, L: 3.4, W: 2.6 });
    if (c === 'd') {
      const v = r.in(-0.4, 0.4) * W;
      k.duct([at(1, v), at(L - 1, v)], d, { w: r.in(0.7, 1.3) });
      k.duct([at(L * 0.4, v + 0.8), at(L * 0.4, W - 1)], d, { w: 0.8 });
    }
    if (c === 'o') {
      // modules in rows across the roof, as long as it allows
      const n = max(1, round((2 * W - 2.4) / 7)),
        w = (2 * W - 2.6) / n;
      for (let i = 0; i < n; i++)
        for (let x = 1.8; x < L - 1; x += 2.1) k.part('solar', ...at(x, (i - (n - 1) / 2) * (w + 0.3)), d + 0.15, { a: a + PI / 2, size: [w / 2, 1.5, 1.9] }); // prettier-ignore
    }
    if (c === 'k')
      for (let x = 2.5; x < L - 2; x += 4.2) for (const v of [-0.4, 0.4]) k.part('hatch', ...at(x, v * W), d, { a, s: 1.9 });
    if (c === 'j')
      for (let i = 0; i < L * 0.7; i++)
        k.part(
          r.pick(['hatch', 'mushroom', 'turbine', 'block', 'vrf']),
          ...at(r.in(1, max(1.1, L - 1)), r.in(-1, 1) * (W - 1.4)),
          d,
          {
            a: a + r.pick([0, PI / 2]),
            size: undefined,
            s: r.in(0.6, 1.2),
            color: r.pick([0xb8bcbc, 0x8a7f70, 0x6f7d84, 0xc9c2b2]),
          },
        );
    if (c === 'B')
      k.solid((b) => {
        for (let i = 0; i < 5; i++) {
          const [x, y] = at(L * 0.5, ((i + 0.5) / 5 - 0.5) * W * 1.7);
          b.at(x, y, a, d).ink(0xe8ebea, H.white);
          for (let j = 0; j < 6; j++) {
            const p = (j / 6) * PI, q = ((j + 1) / 6) * PI, e = L * 0.38; // prettier-ignore
            b.quad(b.P(-e, sin(p) * 1.1, cos(p) * 1.1), b.P(e, sin(p) * 1.1, cos(p) * 1.1), b.P(e, sin(q) * 1.1, cos(q) * 1.1), b.P(-e, sin(q) * 1.1, cos(q) * 1.1)); // prettier-ignore
          }
        }
      });
    if (c === 'f')
      k.fence([at(0.2, -W + 0.2), at(L - 0.2, -W + 0.2)], d + 0.7, {}).fence(
        [at(0.2, W - 0.2), at(L - 0.2, W - 0.2)],
        d + 0.7,
        {},
      );
  }
}
