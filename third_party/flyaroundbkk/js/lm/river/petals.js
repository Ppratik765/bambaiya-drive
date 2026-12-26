// The two tall neighbours of ICONSIAM: Magnolias Waterfront Residences (318 m, two petals that close towards the top)
// and The Residences at Mandarin Oriental (272 m, a pale rounded lens under a lantern).
import { M, U, flood, frame, skin, strip, tube, ribbon, oval, prism, cap, masses, cos, sin, PI, min, max, hypot } from './lib.js'; // prettier-ignore
const AX = frame(-2172.5, -1899, -1.391); // u runs south along the broad side, v towards the river
// one petal: its plan is a lens between two edges that move with the height, its head slants down from the tip. flip: tip on the north side
const petal = ({ top, e0, e1, v0, thick, drop, flip }) => {
  const P = (t, r) => {
    const front = t < 0.5,
      s = front ? t * 2 : 2 - t * 2, // 0..1 from the north edge to the south edge and back
      w = flip ? s : 1 - s,
      h = r * (top - drop * w ** 1.7),
      a = e0(h),
      b = e1(h),
      q = 0.5 - 0.5 * cos(s * PI) * (0.55 + 0.45 * abs2(cos(s * PI))), // points crowd at the rounded ends
      v = thick * max(0, 1 - abs2(2 * q - 1) ** 2.3) ** 0.62;
    return [...AX(a + (b - a) * q, v0 + (front ? -v * 0.72 : v)), h];
  };
  return P; // runs counter-clockwise, outside on the right, as k.surface wants it
};
const abs2 = Math.abs,
  E = (h, from, H, d, p = 2.1) => d * max(0, (h - from) / (H - from)) ** p;
const FRONT = petal({ top: 291, e0: (h) => -25 + E(h, 130, 291, 25), e1: (h) => 19.5 + (3 * h) / 291, v0: 6.6, thick: 8.2, drop: 30, flip: false }); // prettier-ignore
const BACK = petal({ top: 318, e0: (h) => -20 - (3 * h) / 318, e1: (h) => 25.5 - E(h, 150, 318, 27), v0: -7.4, thick: 8.2, drop: 34, flip: true }); // prettier-ignore
const LENS = oval(-2116.5, -1859.5, 0.955, 27.5, 13.2, 2.9, 44),
  LENS2 = oval(-2116.5, -1859.5, 0.955, 23.5, 10.4, 2.9, 44),
  LENS3 = oval(-2116.5, -1859.5, 0.955, 18.5, 7.8, 2.9, 44);
const POD1 = [[-2179.1, -1858.2], [-2205.3, -1863.6], [-2191.5, -1931.9], [-2187.2, -1935.0], [-2161.7, -1934.4], [-2141.2, -1912.2], [-2145.7, -1892.8], [-2171.8, -1873.4]]; // prettier-ignore
const POD2 = [[-2096.3, -1832.4], [-2135.0, -1837.3], [-2161.6, -1854.7], [-2157.3, -1867.0], [-2134.4, -1888.8], [-2128.9, -1887.2], [-2098.6, -1851.6]]; // prettier-ignore
export function petalsFar(b) {
  b.at(0, 0);
  for (const f of [FRONT, BACK]) {
    b.ink(0xa9b0ac, M.glass);
    skin(b, f, 28, 18, 0.6);
    b.ink(0xd8a544, M.gold);
    crest(b, f, 20, -0.5);
    b.ink(0xf0cf90, M.lamp);
    for (const [t, w] of [[0, 0.75], [0.5, 0.75], [0.25, 0.4], [0.75, 0.4]]) tube(b, Array.from({ length: 15 }, (_, j) => f(t, j / 14)), w, 4); // prettier-ignore
  }
  masses(b, [
    [POD1, 0, 17.5, 0xd8cdb6, M.rooms],
    [POD2, 0, 13.5, 0xdcd2bc, M.rooms],
    [LENS, 13, 236, 0xd9cfba, M.rooms],
    [LENS2, 235, 258, 0xe0b768, M.gold],
    [LENS3, 257, 270, 0xe0b768, M.gold],
  ]);
  b.ink(0xffcf90, M.lamp);
  for (const [P, y] of [[LENS, 234.4], [LENS2, 255.5], [LENS3, 267.5]]) ribbon(b, P, y, { out: 0.2, inn: 0.4, h: 1.6, closed: true }); // prettier-ignore
}
// closes a petal's head: gilded sheet between its two faces
function crest(b, f, n, dy) {
  const q = (t) => {
    const [x, y, h] = f(t, 1);
    return b.P(x, h + dy, -y);
  };
  for (let i = 0; i < n; i++) {
    const [s, t] = [(i / n) * 0.5, ((i + 1) / n) * 0.5];
    b.quad(q(s), q(t), q(1 - t), q(1 - s));
  }
}
export function* petals(k) {
  for (const [i, f] of [FRONT, BACK].entries()) {
    k.step(() => k.surface(f, 56, 30, 'rv-magnolia', { y0: 0, H: 320, L: 106, seed: 0.2 + i * 0.5, up: false }));
    // golden screens close the heads: a second skin, a little outside, over the top seven floors
    const g = (t, r) => {
      const a = f(t, 1),
        z = 1 - (17 * (1 - r)) / a[2] + r * 0.012,
        p = f(t, min(z, 1)),
        n = f((t + 0.004) % 1, 0.9),
        m = f((t + 0.996) % 1, 0.9),
        l = hypot(n[0] - m[0], n[1] - m[1]) || 1;
      return [p[0] + ((n[1] - m[1]) / l) * 0.6, p[1] - ((n[0] - m[0]) / l) * 0.6, a[2] * z];
    };
    k.step(() => k.surface(g, 56, 3, 'rv-goldscreen', { y0: 272, H: 52, L: 106, seed: 0.4, up: true }));
    k.step(() =>
      k.solid((b) => {
        b.at(0, 0).ink(0xd9ae5e, k.H.gilt);
        crest(b, f, 28, 1.2);
        const n = 32,
          line = (t, r, out) =>
            Array.from({ length: n + 1 }, (_, j) => {
              const p = f(t, j / n),
                q = f((t + 0.003) % 1, j / n),
                o = f((t + 0.997) % 1, j / n),
                l = hypot(q[0] - o[0], q[1] - o[1]) || 1;
              return [p[0] + ((q[1] - o[1]) / l) * out, p[1] - ((q[0] - o[0]) / l) * out, p[2] + (j === n ? 1.4 : 0)];
            });
        // edges of the petals: thick gilded ribs with a line of light, then slimmer ribs over both faces
        for (let j = 0; j < 14; j++) {
          const t = j / 14,
            edge = j % 7 === 0;
          b.ink(0xdcb468, k.H.gilt);
          tube(b, line(t, 0, 0.45), edge ? 0.55 : 0.26, 5);
          b.ink(edge ? 0xc99a5a : 0x7a5e38, k.H.neon);
          tube(b, line(t, 0, edge ? 1.0 : 0.72), edge ? 0.16 : 0.07, 4);
        }
      }),
    );
    yield;
  }
  for (const [u, v, h] of [[-21, -7, 318], [20, 6, 291]]) { const p = AX(u, v); k.beacon(p[0], p[1], h + 1.2, { size: 0.9 }); } // prettier-ignore
  // podium: stone and glass, a garden with a long pool on top
  k.tower(POD1, 0, 18, 'rv-podium', { roof: { surface: 'roof-deck', program: 'none' } });
  k.garden(U.inset(U.ccw(POD1), 2), 17.2, { grass: 'rv-lawn', trees: 0.012, shrubs: 0.05 });
  k.poolDeck(-2158, -1914, 17.3, { L: 26, W: 10, a: 1.75 });
  yield;
  // ---- the Residences ----
  k.tower(POD2, 0, 14, 'rv-podium', { roof: { surface: 'roof-deck', program: 'none' } });
  k.garden(U.inset(U.ccw(POD2), 2), 13.2, { grass: 'rv-lawn', trees: 0.015, shrubs: 0.06 });
  k.poolDeck(-2140, -1853, 13.3, { L: 20, W: 9, a: 0.955 });
  k.tower(LENS, 14, 236, 'rv-mor', { up: true, smooth: 40, roof: { surface: 'roof-deck', program: 'none', parapet: 1.3 } });
  k.solid((b) => {
    b.at(0, 0);
    // bronze bays up the middle of both long sides
    const f = frame(-2116.5, -1859.5, 0.955);
    for (const s of [-1, 1])
      for (const u of [-6.6, 6.6]) {
        const [x, y] = f(u, s * 13.5);
        b.push().at(x, y, 0.955).ink(0xb08a4a, k.H.metal).box(0, 14, 0, 0.7, 224, 1.7);
        b.ink(0xffc27a, k.H.neon)
          .box(0, 14, -s * 0.95, 0.22, 224, 0.12)
          .pop();
      }
    // stone belts, one every ten floors, and the lit rings under the lantern
    b.at(0, 0);
    for (let i = 0; i < 6; i++) {
      b.ink(0xefe6d2, k.H.white);
      ribbon(b, LENS, 13.4 + i * 44.5, { out: 1, inn: 0.1, h: 0.7, closed: true });
      b.ink(0xffc27a, k.H.neon);
      if (i > 3 || !i) ribbon(b, LENS, 13.2 + i * 44.5, { out: 1.05, inn: -0.8, h: 0.14, closed: true });
    }
  });
  yield;
  k.tower(LENS2, 236, 257, 'rv-lantern', { up: true, smooth: 40, roof: { surface: 'roof-dark', program: 'none' } });
  k.tower(LENS3, 257, 269, 'rv-lantern', { up: true, smooth: 40, roof: { surface: 'roof-dark', program: 'none' } });
  k.solid((b) => {
    b.at(0, 0);
    for (const [P, y, o] of [[LENS2, 256.6, 1.6], [LENS3, 268.8, 1.8]]) { b.ink(0xe0bd76, k.H.gilt); ribbon(b, P, y, { out: o, inn: 0.6, h: 0.7, closed: true }); } // prettier-ignore
    // stone piers run past the roof and hold the lantern like fingers
    LENS.forEach((p, i) => {
      if (i % 2) return;
      const q = LENS2[i];
      b.ink(0xe6dbc4, k.H.white);
      tube(b, [[p[0], p[1], 234], [p[0] + (q[0] - p[0]) * 0.25, p[1] + (q[1] - p[1]) * 0.25, 252], [q[0], q[1], 260]], 0.38, 4); // prettier-ignore
    });
  });
  k.beacon(-2116.5, -1859.5, 270, { size: 0.9 });
  flood(k, LENS, 14.4, 60, { color: 0xffd9a0, power: 1, step: 4 }, 1);
}
