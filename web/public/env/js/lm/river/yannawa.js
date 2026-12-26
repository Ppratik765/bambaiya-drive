// Wat Yannawa, the temple of the ship, below Taksin Bridge: two halls with orange and red roofs on the river, the ordination hall behind them,
// and behind that the shrine shaped like a Chinese junk, 42 m long, with two white chedis for masts.
import { M, U, PI, cos, sin, spots, stained } from './lib.js';
import { thaiRoof } from '../../build.js';
import { floodlit } from './floodlit.js';
import { palms } from './palm.js';
const HALLS = [
  // [east, north, bearing of the ridge, length, width, wall, roof, bays, tiers, tiles]
  [-1914.4, -2994.6, -0.238, 34, 14.4, 8.4, 7.6, 7, 3, 0xc8702e],
  [-1924.4, -3032.8, -0.203, 32, 13, 6.8, 6.6, 6, 3, 0xa8402c],
  [-1874, -3014, -0.252, 32, 13.6, 7.2, 7.4, 6, 3, 0xb85a2c],
];
const SHIP = [-1837.6, -3020.6, -1.841]; // her bow looks south
export function yannawaFar(b) {
  for (const [x, y, a, L, W, h, r, , , c] of HALLS) {
    b.at(x, y, a).ink(0xece6d6, M.white).box(0, 0, 0, L - 5, h, W - 4).ink(c, M.stone); // prettier-ignore
    for (const s of [-1, 1]) b.quad(b.P(-L * 0.5 * s, h - 0.6, W * 0.52 * s), b.P(L * 0.5 * s, h - 0.6, W * 0.52 * s), b.P(L * 0.5 * s, h + r, 0), b.P(-L * 0.5 * s, h + r, 0)); // prettier-ignore
  }
}
export function yannawa(k) {
  const H = k.H,
    white = 0xf4f0e4,
    warm = { color: 0xffd09a, power: 0.8, wide: 0.8, near: 5.5 };
  k.flat([[-1937, -2976], [-1826, -2990], [-1836, -3044], [-1905, -3046], [-1944, -3040]], 0.14, 'rv-paving'); // prettier-ignore
  const lamps = HALLS.flatMap(([x, y, a, L, W]) => [
    ...spots([x, y, a], [-0.3, 0, 0.3].flatMap((u) => [-1, 1].map((s) => [u * L, s * (W / 2 + 3), 0.4, u * L, (s * W) / 2, 5])), warm), // prettier-ignore
    ...spots(
      [x, y, a],
      [-1, 1].map((s) => [s * (L / 2 + 6), 0, 0.4, (s * L) / 2, 0, 9]),
      { ...warm, color: 0xffdcae, near: 9 },
    ),
  ]);
  floodlit(
    k,
    lamps,
    (b) => {
      for (const [x, y, a, L, W, h, hr, n, segs, tile] of HALLS) {
        const l = L - 5,
          w = W - 4.4;
        b.at(x, y, a, 0)
          .ink(0xd9d2c0, H.clean)
          .box(0, 0, 0, L + 0.8, 1, W + 0.8)
          .ink(white, H.clean)
          .box(0, 1, 0, l, h - 1, w);
        for (let i = 0; i <= n; i++)
          for (const s of [-1, 1]) {
            const u = -L / 2 + 0.7 + (i * (L - 1.4)) / n;
            b.ink(white, H.clean).box(u, 1, s * (W / 2 - 0.6), 0.56, h - 0.9, 0.56);
            b.ink(0xc89a3c, H.gilt).box(u, h - 0.8, s * (W / 2 - 0.6), 0.74, 0.5, 0.74);
          }
        for (const s of [-1, 1])
          for (const v of [-0.36, -0.13, 0.13, 0.36]) b.ink(white, H.clean).box(s * (L / 2 - 0.7), 1, v * W, 0.56, h - 0.9, 0.56);
        // windows between gilded frames, a pointed crown over each; doors at the ends
        const open = (P, w0, h0) => {
          const box = (s0, s1, t0, t1, o) => b.quad(P(s0, t0, o), P(s1, t0, o), P(s1, t1, o), P(s0, t1, o));
          b.ink(0xc8963c, H.gilt);
          box(-w0 * 0.68, w0 * 0.68, 1.5, h0 + 0.5, 0.05);
          b.tri(P(-w0 * 0.75, h0 + 0.45, 0.07), P(w0 * 0.75, h0 + 0.45, 0.07), P(0, h0 + 1.9, 0.07));
          b.ink(0x8a5a2a, H.neon);
          box(-w0 / 2, w0 / 2, 1.8, h0, 0.09);
        };
        for (let i = 0; i < n; i++) for (const s of [-1, 1]) open((p, t, o) => b.P(-l / 2 + ((i + 0.5) * l) / n + p * s, t, s * (w / 2 + o)), 1.2, h * 0.56); // prettier-ignore
        for (const s of [-1, 1]) for (const v of [-0.24, 0.24]) open((p, t, o) => b.P(s * (l / 2 + o), t, v * w - p * s), 1.5, h * 0.62); // prettier-ignore
        thaiRoof(b, L + 1.4, W + 1.8, h, hr, { segs, field: tile, rim: 0x2f6b4c, gable: 0xc8952e });
        for (const s of [-1, 1]) b.ink(white, H.clean).box(s * (l / 2 - 0.2), h - 0.2, 0, 0.4, hr * 0.42, w * 0.6, 0.2);
      }
    },
    { cut: 4.5 },
  );
  junk(k);
  const palm = palms(k);
  for (let i = 0; i < 9; i++) palm(-1938.5 + i * 0.2 + (i > 3 ? -4 : 0), -2980 - i * 7, 0.16, 7 + (i % 3), i);
  for (const [x, y] of [[-1893, -2986], [-1899, -3020], [-1889, -3034], [-1852, -3022], [-1872, -2988]]) k.tree(x, y, 0.14, 7 + (-x % 3)); // prettier-ignore
}
function junk(k) {
  const H = k.H,
    L = 42,
    lamps = [
      ...spots(SHIP, [-15, -5, 5, 15].flatMap((x) => [-1, 1].map((s) => [x, s * 7.6, 0.3, x, s * 4, 3])), { color: 0xffd8a8, power: 0.9, wide: 0.85, near: 4.5 }), // prettier-ignore
      ...spots(SHIP, [-1, 1].flatMap((s) => [[10.4, s * 3, 3.6, 7, 0, 10], [-10.4, s * 3, 3.6, -7, 0, 9]]), { color: 0xffe6c4, power: 0.9, wide: 0.7, near: 5.5 }), // prettier-ignore
    ];
  floodlit(
    k,
    lamps,
    (b) => {
      b.at(...SHIP);
      const n = 26,
        m = 5,
        half = (s, t) => 4.4 * Math.max(0.16, 1 - Math.max(0, (Math.abs(s) - 0.35) / 0.65) ** 2 * 0.8) * (0.72 + 0.3 * t),
        rail = (s) => 3.1 + 3.4 * Math.max(0, s) ** 2.4 + 2.6 * Math.max(0, -s) ** 2,
        P = (i, j, d) => {
          const s = (i / n) * 2 - 1,
            t = j / m;
          return b.P((s * L * (0.86 + 0.14 * t)) / 2, rail(s) * t, d * half(s, t));
        };
      for (let i = 0; i < n; i++)
        for (let j = 0; j < m; j++)
          for (const d of [-1, 1]) {
            b.ink(j === 4 ? 0x8f3024 : j === 3 ? 0xe9e2cf : 0xa9aa9c, H.clean);
            const q = [P(i, j, d), P(i + 1, j, d), P(i + 1, j + 1, d), P(i, j + 1, d)];
            if (d > 0) b.quad(...q);
            else b.quad(q[1], q[0], q[3], q[2]);
          }
      // rubbing strakes along the hull and a green cap on the rail
      for (const [j, r, ink] of [
        [1.6, 0.09, 0x7f8074],
        [3, 0.12, 0x8f3024],
        [4, 0.1, 0xc89a3c],
        [5, 0.17, 0x2f6b4c],
      ])
        // prettier-ignore
        for (let i = 0; i < n; i++)
          for (const d of [-1, 1]) {
            const [p, q] = [P(i, j, d), P(i + 1, j, d)];
            b.ink(ink, H.clean).rod([p.x, p.y, p.z], [q.x, q.y, q.z], r, r, 4);
          }
      b.ink(0xcfc6b2, H.clean);
      for (let i = 0; i < n; i++) b.quad(P(i, 4, 1), P(i + 1, 4, 1), P(i + 1, 4, -1), P(i, 4, -1));
      // flat bow and stern, as a junk has them; an eye on each side of the bow
      b.ink(0x8f3024, H.clean).quad(P(n, 0, 1), P(n, 0, -1), P(n, m, -1), P(n, m, 1));
      b.quad(P(0, 0, -1), P(0, 0, 1), P(0, m, 1), P(0, m, -1));
      for (const d of [-1, 1]) {
        const c = P(22, 3.4, d);
        for (const [r, o, ink] of [
          [0.8, 0.1, 0xf6f2e6],
          [0.42, 0.16, 0x141414],
        ])
          // prettier-ignore
          for (let i = 0; i < 12; i++) {
            const e = (q) => b.P(0, 0, 0).set(c.x + r * cos(q), c.y + r * sin(q), c.z + d * (o + 0.32 - 0.22 * r * cos(q)));
            b.ink(ink, H.clean).tri(e(0).set(c.x, c.y, c.z + d * (o + 0.32)), e((i / 6) * PI), e(((i + 1) / 6) * PI));
          }
      }
      // two chedis for masts, the taller one forward
      for (const [x, h] of [
        [7, 14.5],
        [-7, 12.4],
      ]) {
        // prettier-ignore
        const s = h / 11.5,
          sq = Array.from({ length: 20 }, (_, i) => {
            const t = (i / 20) * 2 * PI,
              q = 1 / Math.max(Math.abs(cos(t)), Math.abs(sin(t)));
            return [cos(t) * q * (i % 5 === 0 ? 0.86 : 1) * 0.8, -sin(t) * q * (i % 5 === 0 ? 0.86 : 1) * 0.8];
          });
        b.ink(0xf6f2e6, H.clean);
        b.loft([[2.1 * s, 2.2], [2.1 * s, 3.2], [1.8 * s, 3.3], [1.75 * s, 4], [1.5 * s, 4.1], [1.42 * s, 4.8], [1.2 * s, 4.9]], sq, x); // prettier-ignore
        b.loft([[1.2 * s, 4.9], [1.16 * s, 5.4], [0.98 * s, 6.4], [0.6 * s, 7], [0.42 * s, 7.1]], sq, x); // prettier-ignore
        b.loft([[0.46 * s, 7.1], [0.46 * s, 7.5], [0.34 * s, 7.6], [0.3 * s, 8.6], [0.12 * s, h], [0.02, h + 1.6]], 10, x); // prettier-ignore
        b.ink(0xe8c878, H.gilt).loft([[0.14, h], [0.02, h + 1.8]], 6, x); // prettier-ignore
      }
      // the shrine on the stern: round-headed windows under a curved tile roof
      b.ink(0xf0e8d4, H.clean).box(-16.4, 3.4, 0, 4, 3, 4);
      for (const s of [-1, 1])
        stained(b, H, (p, t, o) => b.P(-16.4 + p * s, 4 + t, s * (2 + o)), 1.1, 1.9, {
          round: true,
          frame: 0x8f3024,
          thick: 0.08,
        });
      b.ink(0xb85a2c, H.tile);
      for (const s of [-1, 1]) {
        b.quad(b.P(-16.4 - 2.7 * s, 6.3, 2.7 * s), b.P(-16.4 + 2.7 * s, 6.3, 2.7 * s), b.P(-16.4 + 2.3 * s, 7.2, 1.2 * s), b.P(-16.4 - 2.3 * s, 7.2, 1.2 * s), null, [[0, 0], [5.4, 0], [5, 1.8], [0.4, 1.8]]); // prettier-ignore
        b.quad(b.P(-16.4 - 2.3 * s, 7.2, 1.2 * s), b.P(-16.4 + 2.3 * s, 7.2, 1.2 * s), b.P(-16.4 + 2.3 * s, 8.4, 0), b.P(-16.4 - 2.3 * s, 8.4, 0), null, [[0, 0], [4.6, 0], [4.6, 1.7], [0, 1.7]]); // prettier-ignore
      }
      b.ink(0x2f6b4c, H.clean).box(-16.4, 8.3, 0, 5, 0.3, 0.3);
    },
    { cut: 2.6 },
  );
}
