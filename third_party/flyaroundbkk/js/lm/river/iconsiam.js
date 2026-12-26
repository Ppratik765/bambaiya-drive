// ICONSIAM: a wavy front to the river in three steps (pleated glass, a terrace, more glass, a gilded screen), the big white hall behind it.
// Plan from the footprint and the colour photograph; the glass wall is 300 m long and about 24 m high.
import { M, U, spline, shift, ribbon, sheet, prism, cap, every, frame, lengths, hash, cos, sin, PI, min, max, round } from './lib.js'; // prettier-ignore
import { pleats, raisePleats } from './pleats.js';
import { BASIN } from './fountain.js';
import { palms, lean, girth } from './palm.js';
// the front line, from the south side round the river front to the north side
const FRONT = [[-2204, -2075.6], [-2180, -2074.4], [-2158, -2072.5], [-2146, -2066], [-2134, -2061.5], [-2120, -2062.5], [-2109, -2069], [-2098, -2070.5], [-2089, -2064], [-2085.6, -2052], [-2088, -2039], [-2090.5, -2028], [-2089, -2016], [-2091.5, -2003], [-2093, -1990], [-2091, -1977], [-2084.5, -1965], [-2077.5, -1954], [-2074.6, -1941], [-2077.5, -1928.5], [-2087, -1922.8], [-2100, -1925.5], [-2113, -1932], [-2122.5, -1941], [-2130, -1950.5], [-2142, -1954], [-2166, -1954.4], [-2190, -1955]]; // prettier-ignore
const STEP2 = [[-2200, -2066], [-2160, -2062.5], [-2132, -2053], [-2114, -2054], [-2101, -2047], [-2099, -2031], [-2102.5, -2014], [-2105, -1996], [-2103.5, -1978], [-2096, -1962], [-2087.5, -1946], [-2089.5, -1936], [-2101, -1936], [-2114, -1945], [-2128, -1957], [-2160, -1959.5], [-2190, -1960]]; // prettier-ignore
const STEP3 = [[-2200, -2058], [-2162, -2055], [-2136, -2046], [-2121, -2038], [-2116, -2020], [-2119, -2000], [-2118.5, -1982], [-2111, -1966], [-2104.5, -1953], [-2112, -1950], [-2128, -1960.5], [-2160, -1964], [-2190, -1965]]; // prettier-ignore
const HALL = [[-2288.7, -2080.9], [-2176, -2074.6], [-2181, -1954.8], [-2194.5, -1954.8], [-2214.1, -1871.6], [-2221.9, -1868.4], [-2307.7, -1885.3], [-2307.6, -1893.7], [-2297.1, -1996.2], [-2291.1, -2053.8]]; // prettier-ignore
const H1 = 22.6, // terrace over the pleated wall
  H2 = 35.4,
  H3 = 49.5,
  HALLH = 45;
const F1 = spline(FRONT, 2.15),
  F2 = spline(STEP2, 3),
  F3 = spline(STEP3, 1.7),
  FOLDS = shift(spline(FRONT, 1.02), -1.05), // one line per fold of the glass
  back1 = [[-2184, -1960], [-2178, -2068]], // prettier-ignore
  closed = (P) => [...P, ...back1.map((p) => p)];
const swell = (i) => 0.9 * sin(i * 0.085 + 0.6) + 0.5 * sin(i * 0.19);
// ---- seen from afar ----
export function icsFar(b) {
  const A = shift(spline(FRONT, 9), -2),
    B = shift(spline(STEP2, 9), -0.5),
    C = shift(spline(STEP3, 9), -1.8);
  b.at(0, 0);
  b.ink(0xa88a55, M.glass);
  prism(b, closed(A), 0, H1 - 0.5);
  b.ink(0x8d8468, M.glass);
  prism(b, closed(B), H1 - 1, H2 - 0.5);
  b.ink(0xd9a040, M.gold);
  prism(b, closed(C), H2 - 1, H3 - 0.5, false);
  b.ink(0xe9e4d8, M.white);
  cap(b, U.ccw(closed(C)), H3 - 0.5);
  ribbon(b, A, H1 - 0.6, { out: 0.9, inn: 2, h: 0.4 });
  ribbon(b, B, H2 - 0.3, { out: 1, inn: 2, h: 0.6 });
  ribbon(b, C, H3 - 0.4, { out: 4, inn: 3, h: 0.5 });
  b.ink(0xd9cfb8, M.stone);
  prism(b, U.inset(U.ccw(HALL), 0.5), 0, HALLH - 0.6);
}
// ---- close up ----
export function icsStyles(k) {
  k.style({ name: 'ic-upper', from: 'mall-glass', bay: 1.5, floor: 6.2, corner: 0, crown: 0.6, sill: 0.1, head: 0.3, wall: 0x6a5232, trim: 0xd8a44c, glass: 0x3c4644, shine: 0.16, fins: [2, 0.16, 0.7], slab: [0.3, 0.5], street: 'none', ground: 0, night: 'all', room: 'lobby', roomBays: 6, depth: 12, lit: 1.5, warm: 0.95, led: [0xffb45a, 'fins', 1, 0.8], dirt: 0.05 }); // prettier-ignore
  k.style({ name: 'ic-door', from: 'mall-glass', bay: 2, floor: 4.2, corner: 0, crown: 0.2, sill: 0.05, head: 0.1, wall: 0x6a5232, trim: 0xd8a44c, fins: [1, 0.12, 0.2], slab: [0.2, 0.1], street: 'none', ground: 0, night: 'all', room: 'lobby', roomBays: 5, depth: 12, lit: 1.6, warm: 0.95, dirt: 0 }); // prettier-ignore
  k.style({ name: 'ic-lining', from: 'blank-metal', wall: 0x7a5c30, joint: [1.2, 3.4], dirt: 0.05 });
  k.style({ name: 'ic-panel', from: 'blank-metal', wall: 0xd6c9ae, joint: [2.4, 1.2], dirt: 0.2, rough: 0.5 });
  k.style({ name: 'ic-road', from: 'mall-panels', bay: 3.2, floor: 7.2, corner: 1, crown: 3, side: 1, sill: 0.8, head: 0.6, wall: 0xcdbd9c, trim: 0xc8923e, glass: 0x33403e, mat: 'metal', joint: [1.6, 1.2], fins: [1, 0.35, 1.1], slab: [0.4, 0.3], street: 'shop', ground: 7, streetBay: 8, night: 'shop', room: 'shop', lit: 0.9, warm: 0.85, led: [0xffb050, 'fins', 2, 0.9], relief: { ac: 0, canopy: 6 } }); // prettier-ignore
  k.style({ name: 'ic-dock', from: 'mall-panels', bay: 6, floor: 8, wall: 0xc9c0ac, trim: 0x9a8f78, mat: 'metal', joint: [3, 1.2], pattern: 'random', p: 0.7, street: 'mixed', ground: 6, streetBay: 7, night: 'shop', lit: 0.5 }); // prettier-ignore
  k.style({ name: 'ic-deck', from: 'roof-deck', wall: 0x8a6c4c });
  k.style({ name: 'ic-white', from: 'roof-sheet', wall: 0xe9e4d8, dirt: 0.25 });
  k.style({ name: 'ic-soffit', from: 'blank-plaster', wall: 0xf0e6d2, dirt: 0 });
  k.style({ name: 'ic-paving', from: 'paving', wall: 0xb9a78c, joint: [1.2, 0.6], shift: 0.5 });
}
export const wall = () =>
  pleats(FOLDS, { y0: 0.12, roof: H1 - 0.2, top: (i) => H1 + 1.1 + swell(i * 0.47) + (i % 2 ? 0.75 : 0) });
export function* ics(k) {
  k.step(() => (k.own = raisePleats(wall())));
  const A = closed(shift(F1, -1.3)),
    // terraces
    C2 = closed(F2),
    C3 = closed(F3);
  k.flat(A, H1, 'ic-deck');
  k.wall(shift(F1, -1.45).reverse(), H1, H1 + 1.6, 'ic-lining', { blank: true, relief: false });
  k.wall(F2, H1, H2 - 0.4, 'ic-upper', { seed: 0.3 });
  k.flat(C2, H2, 'ic-deck');
  k.fence(shift(F2, -0.3).filter((_, i) => i > 2 && i < F2.length - 3), H2, { glass: true }); // prettier-ignore
  yield;
  // gilded screen of the top floors: folded sheets again, metal this time, over a glass band
  k.wall(shift(F3, -1.2), H2, H2 + 4.4, 'ic-upper', { seed: 0.7 });
  k.solid((b) => {
    b.at(0, 0);
    const N = shift(F3, 0.0),
      I = shift(F3, -1.15),
      at = (i, out, y) => [...(out ? N[i] : I[i]), y],
      q3 = (p) => b.P(p[0], p[2], -p[1]);
    for (let i = 0; i < F3.length - 1; i++) {
      const o = i % 2,
        lo = H2 + 3.6 + 0.8 * sin(i * 0.12),
        t = (j) => H3 - 1.4 + (j % 2 ? 0 : 1.5);
      const a = at(i, o, lo), c = at(i + 1, !o, lo), d = at(i + 1, o, t(i + 1)), e = at(i, !o, t(i)); // prettier-ignore
      const u = (p) => [0, p[2] - lo];
      b.ink(0xcdb88e, k.H.flood);
      if (o) (b.tri(q3(a), q3(c), q3(d), null, [u(a), u(c), u(d)]), b.tri(q3(a), q3(d), q3(e), null, [u(a), u(d), u(e)]));
      else (b.tri(q3(a), q3(c), q3(e), null, [u(a), u(c), u(e)]), b.tri(q3(c), q3(d), q3(e), null, [u(c), u(d), u(e)]));
    }
    // white ribbons that sweep along every terrace, with a line of light under their lips
    const R = (P, y, o) => {
      b.ink(0xf3efe6, k.H.white);
      ribbon(b, P, y, o);
      b.ink(0xffc070, k.H.neon);
      ribbon(b, P, (t, i) => (typeof y === 'function' ? y(t, i) : y) - 0.09, { out: (o.lead ?? o.out) - 0.22, inn: -((o.lead ?? o.out) - 0.42), h: 0.08 }); // prettier-ignore
    };
    const w2 = (t, i) => H2 - 0.35 + 0.9 * sin(i * 0.075 + 1.2) + 0.35 * sin(i * 0.2);
    R(F2, w2, { out: 1.9, inn: 0.8, h: 0.75 });
    R(F3, (t, i) => H3 + 0.3 + 2.3 * sin(i * 0.052 - 0.5) + 0.7 * sin(i * 0.13), { out: 4.6, inn: 3.6, h: 0.85, lip: 0.5 });
    // slim masts that carry the top ribbon
    b.ink(0xe8dcc0, k.H.metal);
    for (const [x, y] of every(shift(F3, 3.2), 11)) b.rod([x, H2, -y], [x, H3 + 1, -y], 0.16, 0.12, 6);
  });
  k.flat(C3, H3 - 0.6, 'roof-white');
  yield;
  // life on the terraces: planters, trees, parasols with tables, lamps
  const deck = (P, y, d, seed) => {
    every(P, 4.4).forEach(([x, z, a], i) => {
      const r = hash(i, seed),
        s = hash(i, seed + 9);
      if (r < 0.3) k.tree(x, z, y, 3.6 + s * 2.6);
      else if (r < 0.42) k.palm(x, z, y, 5 + s * 2);
      else if (r < 0.78) {
        k.part('parasol', x, z, y, { a, color: s < 0.6 ? 0xf1e8d6 : 0xc7963e, s: 1.05 });
        k.lamp(x, z, y + 2.1, { color: 0xffc27a, size: 0.14, power: 1.4 });
      } else k.shrub(x, z, y, 1 + s);
      if (i % 2) k.glow(x, z, 4.5, 0xffc88a, 1.1, y + 0.1);
    });
    every(shift(P, d), 2.6).forEach(([x, z], i) => k.shrub(x, z, y, 0.9 + 0.5 * hash(i, seed)));
  };
  deck(shift(F1, -5.2).slice(12, -14), H1, 2.6, 3);
  deck(shift(F2, -3.4).slice(8, -8), H2, 2.2, 5);
  yield;
  // ---- the hall ----
  const P = U.ccw(HALL);
  k.tower(P, 0, HALLH, 'ic-dock', {
    seed: 0.42,
    styles: Object.fromEntries(P.map((p, i) => [i, p]).filter(([i]) => { const a = P[i], b = P[(i + 1) % P.length]; return max(a[0], b[0]) < -2288; }).map(([i]) => [i, 'ic-road'])), // prettier-ignore
    roof: { program: 'none', surface: 'roof-white', parapet: 1.4, edge: 'ic-panel' },
  });
  // eleven long skylights run across the white roof, each with a dark gable to the west
  k.solid((b) => {
    for (let i = 0; i < 11; i++) {
      const y = -1908.5 - i * 14.4,
        x0 = -2291 + i * 1.35,
        x1 = -2196 + i * 0.35,
        a = 0.05,
        L = x1 - x0;
      b.at((x0 + x1) / 2, y + (a * L) / 2 - 2, a, HALLH - 1.4);
      const h = 3.2,
        w = 3.4,
        q = [[-L / 2, 0, w], [-L / 2, 0, -w], [-L / 2, h, 0], [L / 2, 0, 0.3], [L / 2, 0.2, 0]]; // prettier-ignore
      b.ink(0x2a3334, k.H.mirror).tri(b.P(...q[1]), b.P(...q[0]), b.P(...q[2]));
      b.ink(0xf0ebdf, k.H.white);
      b.quad(b.P(-L / 2, 0, w), b.P(L / 2, 0, 0.4), b.P(L / 2, 0.3, 0), b.P(-L / 2, h, 0));
      b.quad(b.P(L / 2, 0, -0.4), b.P(-L / 2, 0, -w), b.P(-L / 2, h, 0), b.P(L / 2, 0.3, 0));
      b.ink(0xffdca8, k.H.neon).box(-L / 2 - 0.06, 0.1, 0, 0.05, 0.12, w * 1.7);
    }
  });
  // plant between the hall and the front
  const slot = [[-2176.6, -2070], [-2160, -2066], [-2163, -1966], [-2181, -1962]]; // prettier-ignore
  k.tower(slot, H3 - 2, H3 + 3.2, 'plant-louvre', { roof: { program: 'mall', surface: 'roof-dark' } });
  // name on the river front and over the road, screens on both sides
  const mid = [[-2120.6, -2024], [-2122.8, -1986]]; // prettier-ignore
  k.sign({ text: 'ICONSIAM', wall: mid, t: 0.5, out: 6.6, h: H3 + 4.6, w: 40, high: 6.4, style: 'letters', color: 0xffe2b0, bright: 1.5, depth: 0.6 }); // prettier-ignore
  k.solid((b) => {
    const f = frame(-2121.7, -2005, Math.atan2(38, -2.2));
    b.at(0, 0).ink(0xcfc4a8, k.H.steel);
    for (let i = -6; i <= 6; i++) {
      const [x, y] = f(i * 3.1, -6.2);
      b.rod([x, H3 - 0.6, -y], [x, H3 + 11, -y], 0.12, 0.1, 5);
    }
    for (const h of [4.9, 10.7]) { const [p, q] = [f(-19, -6.2), f(19, -6.2)]; b.rod([p[0], H3 + h, -p[1]], [q[0], H3 + h, -q[1]], 0.1, 0.1, 5); } // prettier-ignore
  });
  k.screen({ wall: [[-2299.5, -1972], [-2293.6, -2030]], t: 0.4, h: 13, w: 34, high: 19, power: 0.8, out: 1.6 }); // prettier-ignore
  k.sign({ text: 'ICONSIAM', wall: [[-2303.5, -1930], [-2298, -1988]], t: 0.4, h: 35, w: 34, high: 5.6, style: 'letters', color: 0xffe2b0, out: 1.7 }); // prettier-ignore
  yield;
  doors(k);
  yield;
  park(k);
}
// ---- four doors to the river: a slim bronze portal in front of the folds, a bright vestibule, a canopy like a leaf ----
function doors(k) {
  const line = every(shift(F1, 0.2), 1).filter((p) => p[0] > -2100);
  for (const [y0, w, h] of [
    [-2047, 5, 5],
    [-2009, 8.5, 9.4],
    [-1978, 5, 5],
    [-1941, 5, 5],
  ]) {
    const [x, y, a] = line.reduce((m, p) => (Math.abs(p[1] - y0) < Math.abs(m[1] - y0) ? p : m)),
      f = frame(x, y, a);
    k.wall([f(-w, -1.7), f(w, -1.7)], 0.16, h - 0.4, 'ic-door', { seed: 0.1 }); // prettier-ignore
    k.solid((b) => {
      b.at(x, y, a, 0).ink(0x8a6a40, k.H.metal);
      for (const s of [-1, 1]) b.box(s * (w + 0.25), 0, 0.7, 0.5, h, 3.4);
      b.box(0, h - 0.5, 0.7, 2 * w + 1, 0.5, 3.4);
      b.ink(0xffe0b4, k.H.neon);
      for (const s of [-1, 1]) b.box(s * (w - 0.03), 0.2, 2.34, 0.05, h - 0.8, 0.08);
      // the canopy: one long leaf with a raised midrib, thin at the edge, its gilded underside lit from the door
      const W = w + 3.4,
        n = 14,
        leaf = (t, r, d) => {
          const e = (1 - t * t) ** 0.55, // t: -1..1 across the door, r: 0 at the wall .. 1 at the tip
            z = 1.2 + r * (1.2 + 7.2 * e);
          return b.P(t * W, h + 0.35 + 0.9 * e * (0.35 + 0.65 * r) - 1.1 * t * t * r + d * (1 - 0.8 * r), z);
        };
      for (let i = 0; i < n; i++)
        for (let j = 0; j < 5; j++) {
          const [t, u] = [(i / n) * 2 - 1, ((i + 1) / n) * 2 - 1],
            [r, q] = [j / 5, (j + 1) / 5];
          b.ink(0xf1ece0, k.H.clean).quad(leaf(t, q, 0.3), leaf(u, q, 0.3), leaf(u, r, 0.3), leaf(t, r, 0.3));
          b.ink([0x7a5222, 0x6a451c, 0x5a3a17, 0x4a2f13, 0x3c260f][j], k.H.neon).quad(
            leaf(t, r, 0),
            leaf(u, r, 0),
            leaf(u, q, 0),
            leaf(t, q, 0),
          );
        }
      b.ink(0xd8a850, k.H.gilt);
      for (let i = 0; i < n; i++) {
        const [t, u] = [(i / n) * 2 - 1, ((i + 1) / n) * 2 - 1],
          [p, q] = [leaf(t, 1, 0.3), leaf(u, 1, 0.3)];
        b.rod([p.x, p.y, p.z], [q.x, q.y, q.z], 0.09, 0.09, 5);
      }
      // hung from the fins
      b.ink(0xd8d4c8, k.H.steel);
      for (const s of [-0.45, 0.45]) {
        const q = leaf(s, 0.75, 0.3);
        b.rod([s * W, h + 6.5, 0.9], [q.x, q.y, q.z], 0.04, 0.04, 4);
      }
    });
    const [gx, gy] = f(0, -7);
    k.glow(gx, gy, 11, 0xffd6a0, 2.6, 0.24);
    for (const s of [-1, 1]) { const [lx, ly] = f(s * (w + 1.4), -2.9); k.lamp(lx, ly, 2.6, { color: 0xffd6a4, size: 0.3, power: 2 }); } // prettier-ignore
    if (h > 8) k.sign({ text: 'ไอคอนสยาม', wall: [f(-w, -2.42), f(w, -2.42)], t: 0.5, h: h - 1.25, w: 8, high: 1.1, style: 'letters', color: 0xfff0d6, bright: 1.3 }); // prettier-ignore
  }
}
// ---- River Park: paving, steps to the water, pavilions with leaf roofs, lamp standards ----
function park(k) {
  const F = shift(spline(FRONT.slice(6, 23), 5), 0.4),
    west = U.ccw(BASIN).filter((p) => p[0] < -2050).sort((p, q) => q[1] - p[1]).map(([x, y]) => [x - 0.8, y]), // prettier-ignore
    edge = [[-2104, -1905], [-2049.8, -1905], [-2045.9, -1959], ...west, [-2043.5, -2062], [-2038.8, -2064], [-2038.2, -2078], [-2108, -2078]]; // prettier-ignore
  k.flat([...shift(F, -2.2), ...edge], 0.16, 'ic-paving');
  k.style({ name: 'ic-basin', from: 'pool', wall: 0x16303a });
  k.flat(BASIN, 0.02, 'ic-basin');
  k.solid((b) => {
    // a stone rim to sit on, lit under its lip
    b.at(0, 0).ink(0xcabda2, k.H.white);
    ribbon(b, U.ccw(BASIN), 0.02, { out: 0.9, inn: 0, h: 0.42, closed: true });
    b.ink(0xffc070, k.H.neon);
    ribbon(b, U.ccw(BASIN), 0.3, { out: 0.96, inn: -0.8, h: 0.06, closed: true });
  });
  // light from the shops lies on the paving in front of the glass
  every(shift(F, 4), 7).forEach(([x, y]) => k.glow(x, y, 9.5, 0xffd9ae, 4.5, 0.22));
  // the walk between the fountain basin and the river
  k.flat([[-2045.4, -1958], [-2041.2, -1958], [-2039, -2062], [-2043.6, -2062]], 0.3, 'ic-deck'); // prettier-ignore
  const leaf = k.prop('river leaf roof', (b) => {
    // a pavilion under one folded leaf of gilded sheet
    b.ink(0x5a4a38, k.H.steel);
    for (const s of [-1, 1]) for (const t of [-1, 1]) b.rod([s * 2.6, 0, t * 0.5], [s * 3.2, 3.6, t * 1.7], 0.07, 0.06, 5);
    const n = 10;
    for (const s of [-1, 1])
      for (let i = 0; i < n; i++) {
        const f = (u, v) => b.P(-5 + 10 * u, 3.4 + 1.1 * sin(u * PI) - v * 0.9 + (i % 2 ? 0 : 0), s * v * 2.6 * sin(u * PI) ** 0.7),
          [u, w] = [i / n, (i + 1) / n];
        b.ink(i % 2 ? 0xd9b060 : 0xe9cf98, k.H.metal).quad(f(u, 0), f(w, 0), f(w, 1), f(u, 1));
      }
    b.ink(0xffc070, k.H.neon).box(0, 3.2, 0, 6, 0.05, 0.12);
    b.ink(0x6a4a30, k.H.deck).box(0, 0, 0, 6, 0.45, 1.6);
  }, { range: 900, shade: 'box', lift: 0.7 }); // prettier-ignore
  const lamp = k.prop('river lamp', (b) => {
    b.ink(0x2f2c28, k.H.steel).rod([0, 0, 0], [0, 5.4, 0], 0.09, 0.05, 6);
    b.ink(0xc79a45, k.H.gold).loft([[0.02, 4.9], [0.34, 5.5], [0.5, 6.3], [0.42, 6.35], [0.1, 5.6]], 8); // prettier-ignore
    b.ink(0xffd090, k.H.neon).loft([[0.26, 5.6], [0.3, 6.2], [0.02, 6.5]], 8); // prettier-ignore
  }, { range: 1200 }); // prettier-ignore
  // little lights in the crowns of the trees and wound round the palms; one unit high, as the plants are
  const bulb = (b, x, y, z, r = 0.006) => b.ink(0xffd9a0, k.H.neon).rod([x, y - r, z], [x, y + r, z], r, r * 0.6, 3);
  const fairy = k.prop('river tree lights', (b) => {
    for (const [x, y, z, r, n] of [[0, 0.72, 0, 0.3, 34], [0.2, 0.58, 0.08, 0.22, 18], [-0.17, 0.6, -0.12, 0.23, 18], [0.02, 0.6, 0.2, 0.2, 16], [-0.04, 0.86, -0.02, 0.2, 16]]) // prettier-ignore
      for (let i = 0; i < n; i++) {
        const u = 1 - (2 * (i + 0.5)) / n,
          t = i * 2.4 + x * 9,
          c = Math.sqrt(1 - u * u) * r;
        bulb(b, x + c * cos(t), y + u * r, z + c * sin(t));
      }
    for (let i = 0; i < 26; i++) bulb(b, 0.034 * cos(i * 1.2), 0.03 + i * 0.015, 0.034 * sin(i * 1.2), 0.004);
  }, { range: 420 }); // prettier-ignore
  const palm = palms(k);
  const wound = k.prop('river palm lights', (b) => {
    for (let i = 0; i < 64; i++) {
      const y = 0.03 + (i * 0.78) / 64,
        r = girth(y) + 0.003;
      bulb(b, lean(y) + r * cos(i * 1.15), y, lean(y) / 2 + r * sin(i * 1.15), 0.0045);
    }
  }, { range: 420 }); // prettier-ignore
  for (let i = 0; i < 5; i++) leaf(-2077 + 3 * sin(i), -1936 - i * 31, 0.16, { a: PI / 2 + 0.2 * sin(i * 2) });
  for (let i = 0; i < 17; i++) {
    const y = -1908 - i * 10,
      x = -2066 - 4 * sin(((y + 1955) / -100) * PI) * (y < -1955 && y > -2055 ? 1 : 0);
    lamp(x, y, 0.16);
    k.lamp(x, y, 6.2, { color: 0xffca86, size: 0.3, power: 2.6 });
    k.glow(x, y, 7, 0xffc07a, 3.6, 0.24);
    const h = i % 2 ? 8 + 3 * hash(i) : 6 + 3 * hash(i, 4);
    if (i % 2) (palm(x - 5, y + 4, 0.16, h, i), wound(x - 5, y + 4, 0.16, { s: h, a: i * 2.4 + x - 5 }));
    else (k.tree(x - 6, y + 3, 0.16, h), fairy(x - 6, y + 3, 0.16, { s: h, a: i }));
  }
  // rail along the river, open where the gangways land
  for (const P of [[[-2049.6, -1911], [-2045.8, -1957]], [[-2041.4, -1959], [-2040.4, -1987]], [[-2040.3, -1991], [-2039.2, -2053]], [[-2039, -2057], [-2038.4, -2077]]]) k.fence(P, 0.25, { glass: true }); // prettier-ignore
}
