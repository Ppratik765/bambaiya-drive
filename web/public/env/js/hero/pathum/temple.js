// The temple precinct north of Rama I: ordination hall, white chedi, assembly hall and Bodhi terrace in one line on a paved court inside a
// white wall; pavilions, monks' houses and halls round it; the lotus pond towards the street.
import { square } from '../../build.js';
import { model } from '../../props.js';
import { thaiRoof, pieces, mould, LOTUS, WHITE, GOLD, DOOR, MORTAR } from './thai.js';
import { frame, frameOf, pitched, lodge, canopy, along, stepped, cos, sin, PI, round, max, hypot } from './shared.js';
export function* temple(k) {
  const P = props(k);
  court(k, P);
  yield;
  shrines(k, P);
  yield;
  pavilions(k, P);
  yield;
  pond(k, P);
  houses(k);
}
// ---- small things of the court and the pond ----
function props(k) {
  const H = k.H;
  return {
    ...pieces(k),
    // boundary stone under its little spired shelter
    sema: k.prop('boundary stone', (b) => {
      b.ink(WHITE, H.limelit).box(0, 0, 0, 1.3, 0.5, 1.3).box(0, 0.5, 0, 1, 0.3, 1);
      for (const x of [-0.4, 0.4]) for (const z of [-0.4, 0.4]) b.box(x, 0.8, z, 0.12, 1.3, 0.12);
      b.ink(GOLD, H.gilt).box(0, 0.8, 0, 0.5, 0.8, 0.12, 0.5);
      b.ink(WHITE, H.limelit).loft([[0.72, 2.1], [0.6, 2.25], [0.4, 2.35], [0.42, 2.5], [0.22, 2.7], [0.02, 3.7]], square); // prettier-ignore
    }, { range: 420 }), // prettier-ignore
    // clipped tree in a glazed pot
    pot: k.prop(
      'clipped tree',
      (b) => {
        b.ink(0x5a3a2c, H.stone).loft([[0.3, 0], [0.34, 0.06], [0.5, 0.36], [0.42, 0.62], [0.5, 0.66], [0.5, 0.74], [0.4, 0.74]], 12); // prettier-ignore
        b.ink(0x54483a, H.plain)
          .rod([0, 0.6, 0], [0.16, 1.15, 0.05], 0.075, 0.06, 6)
          .rod([0.16, 1.15, 0.05], [-0.04, 1.75, 0], 0.06, 0.04, 6);
        // cushions of leaves at the ends of bent branches
        for (const [x, y, z, r] of [
          [-0.02, 2.02, 0, 0.42],
          [0.62, 1.5, 0.12, 0.34],
          [-0.5, 1.42, 0.3, 0.33],
          [-0.32, 1.66, -0.5, 0.29],
          [0.34, 1.2, -0.5, 0.28],
        ]) {
          b.ink(0x54483a, H.plain).rod([0.08, 1.1 + (y - 1.2) * 0.3, 0.02], [x, y - r * 0.3, z], 0.035, 0.02, 4);
          b.ink(0xffffff, H.leaf).loft([[0.03, y - r * 0.42], [r * 0.86, y - r * 0.26], [r, y + r * 0.08], [r * 0.72, y + r * 0.42], [0.03, y + r * 0.58]], 8, x, 0, z); // prettier-ignore
          b.ink(0xffffff, H.leaves);
          for (let i = 0; i < 3; i++) {
            const g = i * 1.05,
              c = cos(g) * r * 1.25,
              s = sin(g) * r * 1.25;
            b.quad(b.P(x - c, y - r * 0.5, z - s), b.P(x + c, y - r * 0.5, z + s), b.P(x + c, y + r * 0.72, z + s), b.P(x - c, y + r * 0.72, z - s), null, [[-1, -0.7], [1, -0.7], [1, 0.8], [-1, 0.8]]); // prettier-ignore
          }
        }
      },
      {
        range: 460,
        near: 60,
        far: model((b) => {
          b.ink(0x5a3a2c, H.stone).box(0, 0, 0, 0.8, 0.72, 0.8).ink(0x54483a, H.plain).box(0.05, 0.7, 0, 0.1, 1, 0.1);
          b.ink(0xffffff, H.leaf);
          for (const [x, y, z, r] of [[0, 2.02, 0, 0.44], [0.6, 1.45, 0.1, 0.34], [-0.46, 1.42, 0.2, 0.34], [-0.1, 1.5, -0.5, 0.3]]) b.loft([[0.03, y - r * 0.5], [r, y], [0.03, y + r * 0.6]], 6, x, 0, z); // prettier-ignore
        }),
      },
    ),
    // stone lantern on a post
    lantern: k.prop('court lantern', (b) => {
      b.ink(0xd8d2c4, H.white).loft([[0.2, 0], [0.09, 0.2], [0.07, 1.7], [0.22, 1.85]], 8); // prettier-ignore
      b.ink(0xffdf9e, H.lamp).box(0, 1.85, 0, 0.3, 0.38, 0.3);
      b.ink(GOLD, H.gold).loft([[0.34, 2.23], [0.16, 2.4], [0.02, 2.75]], square); // prettier-ignore
    }, { range: 360 }), // prettier-ignore
    pad: k.prop('lotus pad', (b) => {
      const n = 9;
      b.ink(0xffffff, H.leaf);
      for (let i = 0; i < n - 1; i++) {
        const g = (i / n) * 2 * PI,
          j = ((i + 1) / n) * 2 * PI;
        b.tri(b.P(0, 0, 0), b.P(cos(j), 0.09, sin(j)), b.P(cos(g), 0.09, sin(g)));
      }
    }, { range: 260, max: 2500, shade: null }), // prettier-ignore
    flower: k.prop('lotus flower', (b) => {
      b.ink(0x5a7a3a, H.plain).rod([0, -0.2, 0], [0, 0.42, 0], 0.02, 0.02, 4);
      b.ink(0xffffff, H.plain);
      for (let i = 0; i < 7; i++) {
        const g = (i / 7) * 2 * PI,
          r = (q, t, y) => b.P(cos(g + q) * t, y, sin(g + q) * t);
        b.tri(r(0, 0.02, 0.4), r(-0.4, 0.17, 0.56), r(0, 0.26, 0.74));
        b.tri(r(0, 0.02, 0.4), r(0, 0.26, 0.74), r(0.4, 0.17, 0.56));
      }
      b.ink(0xe8c050, H.plain).loft([[0.05, 0.42], [0.07, 0.55]], 6); // prettier-ignore
    }, { range: 200, max: 900, shade: null }), // prettier-ignore
  };
}
// A temple hall: moulded plinth, white walls with gilded windows, pillars all round, layered roof.
// L, W: size over the pillars; base: height of the floor; wall: height from floor to roof plate; rise: height of the roof;
// orn: size of the ornaments; stairs: ends with steps
function hall(k, P, x, y, a, o) {
  const { L, W, base = 1.2, wall = 5, rise = 6, inner = [0.74, 0.62], open = false, over = 1.1, pillar = 0.62, gap = 3.2, orn = 1, stairs = [-1, 1] } = o, // prettier-ignore
    H = k.H,
    y0 = o.y ?? 0,
    c = cos(a),
    s = sin(a),
    at = (p, q) => [x + p * c + q * s, y + p * s - q * c],
    [l, w] = [L * inner[0], W * inner[1]],
    top = base + wall;
  k.solid((b) => {
    b.at(x, y, a, y0).ink(WHITE, H.limelit);
    mould(b, L + 1.7, W + 1.7, LOTUS(base));
    if (!open) {
      // white walls with corner piers, a stone foot and a gilded cornice in three steps
      mould(b, l, w, [[0.2, base], [0.2, base + 0.35], [0.06, base + 0.5], [0, base + 0.55], [0, top - 0.75], [0.12, top - 0.65], [0.12, top - 0.1]]); // prettier-ignore
      for (const p of [-1, 1]) for (const q of [-1, 1]) b.box(p * (l / 2 - 0.3), base, q * (w / 2 - 0.3), 0.86, wall - 0.4, 0.86);
      b.ink(GOLD, H.gilt)
        .box(0, top - 0.62, 0, l + 0.32, 0.16, w + 0.32)
        .box(0, top - 0.34, 0, l + 0.5, 0.2, w + 0.5);
    }
    // roof plate and the beam over the pillars
    b.ink(0x7a2a1c, H.plain).box(0, top - 0.05, 0, L - 0.2, 0.25, W - 0.2);
    b.ink(GOLD, H.gilt);
    for (const t of [-1, 1])
      b.box(0, top - 0.36, t * (W / 2 - 0.4), L - 0.3, 0.36, 0.46).box(t * (L / 2 - 0.4), top - 0.36, 0, 0.46, 0.36, W - 0.3);
    // stairs between low side walls that end in a scroll
    for (const t of stairs) {
      const n = Math.ceil(base / 0.18),
        q = W * 0.3,
        d = n * 0.3;
      b.ink(0xe2dccd, H.limelit);
      for (let i = 0; i < n; i++) b.box(t * (L / 2 + 0.95 + (n - i - 0.5) * 0.3), 0, 0, 0.3, (base * (i + 1)) / n, q);
      b.ink(WHITE, H.limelit);
      for (const e of [-1, 1]) {
        const z = e * (q / 2 + 0.22),
          X = L / 2 + 0.85;
        for (const f of [-1, 1]) b.quad(b.P(t * X, 0, z + f * 0.2), b.P(t * (X + d + 0.25), 0, z + f * 0.2), b.P(t * (X + d + 0.25), 0.55, z + f * 0.2), b.P(t * X, base + 0.5, z + f * 0.2)); // prettier-ignore
        b.quad(b.P(t * X, base + 0.5, z - 0.2), b.P(t * X, base + 0.5, z + 0.2), b.P(t * (X + d + 0.25), 0.55, z + 0.2), b.P(t * (X + d + 0.25), 0.55, z - 0.2)); // prettier-ignore
        b.loft([[0.3, 0], [0.24, 0.12], [0.24, 0.7], [0.32, 0.78], [0.2, 0.95], [0.26, 1.1], [0.02, 1.5]], 8, t * (X + d + 0.45), 0, z); // prettier-ignore
      }
    }
  });
  thaiRoof(k, P, at, a, { ...o, y: y0 + top + 0.15, floor: y0 + base, L: L + over * 2, W: W + over * 2, rise, orn, glass: o.glass ?? 0x6d1c18, rim: o.rim ?? 0x3d5a40 }); // prettier-ignore
  // pillars round the edge, a bracket out of each to the eave, lace between them
  const nx = max(2, round(L / gap)),
    nz = max(1, round(W / gap)),
    size = [pillar, wall - 0.34, pillar],
    [X, Z] = [L / 2 - 0.4, W / 2 - 0.4],
    dx = (2 * X) / nx,
    dz = (2 * Z) / nz,
    out = over + 0.55,
    B = [out * 0.92, out * 0.95, 1],
    eave = y0 + top - 0.1 - rise * (0.09 + 0.026 * ((o.tiers ?? 3) - 1));
  for (let i = 0; i <= nx; i++)
    for (const t of [-1, 1]) {
      const p = -X + i * dx;
      P.pillar(...at(p, t * Z), y0 + base, { a, size });
      P.bracket(...at(p, t * (Z + pillar * 0.4)), eave - B[1], { a: a - (t * PI) / 2, size: B });
      if (i) P.lace(...at(p - dx / 2, t * Z), y0 + top - 0.36, { a, size: [dx - pillar * 0.9, orn * 0.85, 1] });
    }
  for (let i = 0; i <= nz; i++)
    for (const t of [-1, 1]) {
      const q = -Z + i * dz;
      if (i && i < nz) P.pillar(...at(t * X, q), y0 + base, { a, size });
      P.bracket(...at(t * (X + pillar * 0.4), q), eave - B[1], { a: t > 0 ? a : a + PI, size: B });
      if (i) P.lace(...at(t * X, q - dz / 2), y0 + top - 0.36, { a: a + PI / 2, size: [dz - pillar * 0.9, orn, 1] });
    }
  if (!open) {
    const n = max(2, round(l / 3.4)),
      h = wall * 0.6;
    for (let i = 0; i < n; i++) for (const t of [-1, 1]) P.window(...at((((i + 0.5) / n) * 2 - 1) * (l / 2 - 0.5), t * (w / 2)), y0 + base + wall * 0.16, { a: t > 0 ? a : a + PI, size: [1.5, h, 1] }); // prettier-ignore
    for (const t of [-1, 1]) for (const [q, m] of W > 9 ? [[-0.29, 1], [0, 1.2], [0.29, 1]] : [[0, 1.1]]) P.window(...at(t * (l / 2), q * w), y0 + base + 0.12, { a: a + (t * PI) / 2, size: [1.55 * m, wall * 0.68 * m, 1] }); // prettier-ignore
  } else
    k.solid((b) => {
      // an open pavilion has a boarded ceiling, a low bench on both sides and a small gilded altar
      b.at(x, y, a, y0 + base).ink(0x8a2a1e, H.plain).box(0, 0, 0, L * 0.3, 0.7, W * 0.3).ink(GOLD, H.gilt).box(0, 0.7, 0, L * 0.2, 0.3, W * 0.18, 0.9).loft([[0.5, 1], [0.6, 1.15], [0.3, 1.3], [0.34, 1.55], [0.2, 1.8], [0.02, 2.3]], 10); // prettier-ignore
      b.ink(0x7a5534, H.deck);
      for (const t of [-1, 1]) b.box(0, 0.36, t * (W / 2 - 1.1), L * 0.7, 0.09, 0.5);
    });
  // lamps under the eaves
  for (let i = 0; i < nx; i++) for (const t of [-1, 1]) k.lamp(...at(-X + (i + 0.5) * dx, t * (Z - 0.5)), y0 + top - 0.5, { color: 0xffc67a, size: 0.13, power: 1.3 }); // prettier-ignore
  k.glow(...at(0, W / 2 + 1.6), max(L * 0.34, 4), 0xffb870, 1.1, y0 + 0.12).glow(...at(0, -W / 2 - 1.6), max(L * 0.34, 4), 0xffb870, 1.1, y0 + 0.12); // prettier-ignore
  return at;
}
// ---- the walled court: paving, wall with lotus posts, four gates, rows of clipped trees ----
function court(k, P) {
  const H = k.H,
    wall = [[598, 182.4], [642, 180.6], [700, 178.4], [729.6, 177.4], [729.6, 153], [728, 129.6], [692, 131.4], [596.4, 135], [597, 159], [598, 182.4]]; // prettier-ignore
  k.flat(wall.slice(0, -1), 0.26, 'ground-court', { a: -0.02 });
  // the raised marble floor that carries the four monuments
  const F = frame(601, 169.6, 113, 27, -0.035);
  k.tower(F.all, 0.2, 0.62, 'coping', { blank: true, up: true, relief: false, roof: false });
  k.flat(F.all, 0.62, 'ground-marble', { a: F.a });
  const gates = [[597, 159, PI / 2, 1], [642.4, 180.6, -0.04, 1], [700.4, 178.4, -0.04, 1], [729.6, 153, PI / 2, 1], [692, 131.4, -0.04, 0.8]]; // prettier-ignore
  for (let i = 1; i < wall.length; i++) {
    const [p, q] = [wall[i - 1], wall[i]],
      L = hypot(q[0] - p[0], q[1] - p[1]),
      a = Math.atan2(q[1] - p[1], q[0] - p[0]),
      n = round(L / 3.2);
    for (let j = 0; j < n; j++) {
      const m = along(p, q, (j + 0.5) / n),
        clear = gates.every((g) => hypot(g[0] - m[0], g[1] - m[1]) > 2.7);
      P.bud(...along(p, q, j / n), 0, { a });
      if (clear)
        k.solid((b) => {
          const l = L / n;
          b.at(m[0], m[1], a, 0).ink(WHITE, H.limelit).box(0, 0, 0, l, 0.5, 0.42).box(0, 0.5, 0, l, 0.72, 0.24).box(0, 1.22, 0, l, 0.14, 0.44).box(0, 1.36, 0, l, 0.12, 0.26); // prettier-ignore
        });
    }
  }
  for (const [x, y, a, s] of gates) gate(k, x, y, a, s);
  // clipped trees in two rows on the north side, one on the south, as the photos show them
  const green = [0x4f7030, 0x5c7c38, 0x476a34];
  let i = 0;
  for (const [x, y] of [
    [627, 172.6],
    [632, 177],
    [637, 172],
    [643.7, 171.7],
    [647.5, 175.6],
    [651.8, 171.2],
    [677.4, 175.4],
    [683.5, 175],
    [690.8, 174.8],
    [677, 171.2],
    [685.6, 170.6],
    [694.8, 170.4],
    [705.8, 174.2],
    [712.3, 173.6],
    [701.4, 170],
    [709.7, 169.4],
    [634, 142],
    [643, 141.8],
    [675, 141],
    [684.5, 140.8],
    [693, 140.4],
    [700, 140],
    [708, 139.6],
    [716, 143],
  ])
    // prettier-ignore
    P.pot(x, y, 0.26, { s: 0.95 + 0.25 * ((i * 0.618) % 1), color: green[i++ % 3], a: i });
  for (let u = 4; u < 112; u += 12)
    for (const w of [-1.4, 28.4]) (P.lantern(...F.at(u, w), 0.26), k.glow(...F.at(u, w), 3.6, 0xffcf96, 0.7, 0.3));
}
// gate in the precinct wall: two piers, an arch and a spire in five steps
function gate(k, x, y, a, s = 1) {
  const H = k.H;
  k.solid((b) => {
    b.at(x, y, a, 0).size(s).ink(WHITE, H.limelit);
    for (const t of [-1, 1]) b.box(t * 1.6, 0, 0, 1.3, 0.5, 2).box(t * 1.6, 0.5, 0, 1, 3, 1.7).box(t * 1.6, 3.5, 0, 1.25, 0.25, 2); // prettier-ignore
    b.box(0, 3, 0, 2.4, 0.75, 1.5).box(0, 3.75, 0, 4.6, 0.3, 2.1);
    b.ink(DOOR, H.plain).box(-0.85, 0.1, 0, 0.5, 2.8, 0.14).box(0.85, 0.1, 0, 0.5, 2.8, 0.14);
    const Q = stepped(2, 0.16);
    b.ink(WHITE, H.limelit).loft([[1.5, 4.05], [1.4, 4.5], [1.15, 4.6], [1.2, 5], [0.9, 5.1], [0.92, 5.5], [0.62, 5.6], [0.62, 5.95], [0.36, 6.1]], Q); // prettier-ignore
    b.ink(GOLD, H.gilt).loft([[0.36, 6.1], [0.2, 6.6], [0.24, 6.7], [0.08, 7.4], [0.01, 8.6]], 10); // prettier-ignore
    for (const t of [-1, 1]) b.ink(GOLD, H.gilt).box(0, 3.4, t * 0.8, 1.7, 0.5, 0.12, 0.5);
  });
  k.glow(x, y, 3.4, 0xffc890, 1.1, 0.3).lamp(x, y, 2.8, { color: 0xffd090, size: 0.2, power: 2 });
}
// ---- the four monuments ----
function shrines(k, P) {
  const H = k.H,
    a = -0.035,
    y = 0.6;
  for (const id of [311, 484, 546, 551]) k.take(id);
  // ordination hall at the east end: the smallest of the row and the finest, dark brown tiles, eight boundary stones
  const u = [696.2, 153.2];
  terrace(k, P, u, a, 26, 16.2, y, 1.3, { gaps: [[-1, 0, 3.6], [1, 0, 3.6]] }); // prettier-ignore
  hall(k, P, u[0] - 0.4, u[1], a, { y: y + 1.3, L: 16.6, W: 9.6, base: 1.2, wall: 5.2, rise: 6.4, field: 0x5e4238, glass: 0x1c3a62, tiers: 3, step: 0.19, inner: [0.76, 0.62], pillar: 0.62, gap: 2.75, over: 1.15, orn: 0.9 }); // prettier-ignore
  for (const [p, q] of [[-11.2, -6.4], [0, -6.8], [11.2, -6.4], [11.6, 3.4], [11.2, 6.4], [0, 6.8], [-11.2, 6.4], [-11.6, -3.4]]) P.sema(u[0] + p, u[1] + q, y + 1.3, { a, s: 0.86 }); // prettier-ignore
  // the chedi: square redented base, a gallery of niches, bell, ringed spire, all white
  const c = [668.4, 154.2];
  terrace(k, P, c, a, 17.2, 16.6, y, 1.5, { gaps: [[0, -1, 3], [0, 1, 3]] }); // prettier-ignore
  k.solid((b) => {
    b.at(c[0], c[1], a, y + 1.5).ink(0xf6f3ea, H.limelit);
    const R = stepped(3, 0.09);
    b.loft([[6.7, 0], [6.7, 0.5], [6.4, 0.62], [6.4, 0.8], [6.55, 0.95], [6.3, 1.1], [5.9, 1.25], [5.9, 3.7], [6.05, 3.8], [6.3, 4.05], [6.4, 4.1], [6.4, 4.4], [5.9, 4.5], [5.5, 4.7], [5.4, 4.75], [5.4, 5.2], [5.65, 5.4], [5.65, 5.55], [5, 5.65]], R); // prettier-ignore
    // rings and a lotus moulding under the bell; every stage starts at its own height 0, because floodlights stand on each ledge
    b.at(c[0], c[1], a, y + 7.1);
    b.loft([[4.95, 0], [5.05, 0.25], [4.95, 0.5], [4.5, 0.6], [4.62, 0.85], [4.5, 1.1], [4.1, 1.2], [4.24, 1.4], [4.12, 1.6], [3.8, 1.7], [3.95, 1.85]], 40); // prettier-ignore
    const bell = [];
    for (let i = 0; i <= 14; i++) {
      const t = i / 14;
      bell.push([3.78 - 1.8 * t ** 2.2 - 0.4 * max(0, (t - 0.72) / 0.28) ** 2 - 0.16 * Math.sin(Math.min(1, t * 2.4) * PI), 1.85 + 5.5 * t]); // prettier-ignore
    }
    b.loft(bell, 40);
    b.at(c[0], c[1], a, y + 14.45);
    b.loft([[1.75, 0], [1.75, 0.25], [1.6, 0.35], [1.6, 1.05], [1.75, 1.15], [1.95, 1.35], [1.95, 1.65]], square); // prettier-ignore
    for (let i = 0; i < 12; i++) b.rod([cos(i * 0.5236) * 0.95, 1.65, sin(i * 0.5236) * 0.95], [cos(i * 0.5236) * 0.95, 2.55, sin(i * 0.5236) * 0.95], 0.09, 0.09, 5); // prettier-ignore
    b.at(c[0], c[1], a, y + 17);
    const spire = [[1.25, 0]];
    for (let i = 0; i < 20; i++) {
      const r = 1.24 * (1 - i / 23) ** 1.1,
        h = 0.1 + i * 0.35;
      spire.push([r, h], [r, h + 0.13], [r * 0.8, h + 0.22]);
    }
    b.loft(spire, 18).loft([[0.17, 7.1], [0.24, 7.4], [0.1, 8.7]], 10); // prettier-ignore
    b.ink(GOLD, H.gilt).loft([[0.1, 8.7], [0.24, 8.95], [0.2, 9.2], [0.05, 9.9], [0.01, 11.1]], 8); // prettier-ignore
    b.at(c[0], c[1], a, y + 1.5);
    // niche on every side under a small gable of its own
    for (let i = 0; i < 4; i++) {
      b.push().turn((i * PI) / 2).ink(0xf6f3ea, H.limelit).box(0, 0, 6.3, 4.4, 1.1, 1.4).box(0, 1.1, 6, 3.6, 0.24, 1.5).box(-1.25, 1.34, 6.1, 0.5, 2.5, 1.1).box(1.25, 1.34, 6.1, 0.5, 2.5, 1.1).box(0, 1.34, 5.9, 2.2, 2.6, 0.9).box(0, 3.84, 6.1, 3.5, 0.3, 1.3); // prettier-ignore
      b.box(0, 4.14, 6, 2.9, 0.95, 0.9, 0.35).box(0, 4.14, 6.3, 2.1, 1.25, 0.5, 0.12).box(0, 5.09, 6, 0.8, 1.7, 0.5, 0.05);
      b.ink(GOLD, H.gilt)
        .box(-0.86, 1.34, 6.42, 0.16, 2.1, 0.12)
        .box(0.86, 1.34, 6.42, 0.16, 2.1, 0.12)
        .box(0, 3.4, 6.42, 1.9, 0.44, 0.12, 0.3);
      b.ink(0x2a1a12, H.plain).box(0, 1.34, 6.34, 1.6, 2.1, 0.06);
      // the standing figure in it, gilded
      b.ink(GOLD, H.gilt).loft([[0.26, 1.34], [0.3, 1.5], [0.2, 1.6], [0.24, 2.3], [0.27, 2.62], [0.09, 2.74], [0.13, 2.9], [0.02, 3.2]], 8, 0, 0, 6.46); // prettier-ignore
      b.pop();
    }
    // corner chedis on the base
    for (const p of [-1, 1]) for (const q of [-1, 1]) b.ink(0xf6f3ea, H.limelit).loft([[0.85, 0], [0.85, 0.6], [0.7, 0.7], [0.7, 0.95], [0.6, 1.05], [0.64, 1.35], [0.54, 1.55], [0.42, 2.2], [0.2, 2.45], [0.2, 2.65], [0.15, 2.75], [0.02, 4.6]], 12, p * 7, 0, q * 6.9); // prettier-ignore
  });
  for (let i = 0; i < 4; i++) k.glow(c[0] + cos(i * 1.571 + 0.78) * 8.2, c[1] + sin(i * 1.571 + 0.78) * 8.2, 5, 0xffd6a0, 1.8, y + 1.6); // prettier-ignore
  // assembly hall: a broad roof of red-brown tiles, porch and white stairs to the west
  const v = [638.4, 155.6];
  terrace(k, P, v, a, 29, 19.8, y, 1.1, { gaps: [[-1, 0, 7.6], [1, 0, 3.6]] }); // prettier-ignore
  hall(k, P, v[0] + 1.6, v[1], a, { y: y + 1.1, L: 22.8, W: 14.2, base: 1.1, wall: 6, rise: 8.4, field: 0x8a5040, glass: 0x5e1a16, tiers: 3, step: 0.19, inner: [0.78, 0.66], pillar: 0.78, gap: 3.2, over: 1.25, orn: 1.15 }); // prettier-ignore
  k.solid((b) => {
    // west porch: steps rise on both sides of a white landing, as the photographs show
    b.at(v[0] - 16.6, v[1], a, y).ink(WHITE, H.limelit);
    b.box(0.2, 0, 0, 3.4, 1.1, 4.6);
    for (const t of [-1, 1]) {
      for (let i = 0; i < 6; i++) b.box(0.4, 0, t * (2.3 + (5.5 - i) * 0.36), 2.6, 0.183 * (i + 1), 0.36);
      b.box(-1.25, 0, t * 3.4, 0.36, 1.2, 2.6).box(-1.25, 0, t * 4.75, 0.5, 1.7, 0.5);
      b.loft([[0.24, 1.7], [0.3, 1.85], [0.12, 2.1], [0.01, 2.5]], 8, -1.25, 0, t * 4.75); // prettier-ignore
    }
    b.box(-1.35, 0, 0, 0.36, 2, 4.8).box(-1.35, 2, 0, 0.5, 0.14, 5);
    // a small shrine against the landing wall
    b.ink(GOLD, H.gilt).box(-1.6, 0.6, 0, 0.14, 1.1, 1.3).box(-1.6, 1.7, 0, 0.12, 0.6, 1.1, 0.1);
  });
  // Bodhi terrace: white square balustrade open to the east, the tree inside
  const t = frame(602.4, 163.4, 16.4, 15.4, -0.03);
  terrace(k, P, t.mid, t.a, 16.4, 15.4, y, 0.9, { gaps: [[1, 0, 5]] }); // prettier-ignore
  bodhi(k, P, t.mid, y + 0.9);
  for (const q of [[2.4, 2.4], [14, 2.4], [2.4, 13], [14, 13]]) P.sema(...t.at(...q), y + 0.9, { a: t.a, s: 0.74 }); // prettier-ignore
  k.glow(...t.mid, 6, 0xffcf96, 1.3, y + 1);
}
// The Bodhi tree: a fluted trunk that splits low into six limbs, leaves in sprays round the ends of the branches, prayer cloths round the trunk
function bodhi(k, P, [x, y], h) {
  const H = k.H,
    r = k.U.rnd(5),
    tips = [];
  k.solid((b) => {
    b.at(x, y, 0.3, h).ink(0xd8d0be, H.stone).loft([[2.6, 0], [2.6, 0.55], [2.75, 0.62], [2.75, 0.8], [2.4, 0.85]], 24); // prettier-ignore
    const bark = 0x7a6d5c,
      limb = (A, B, r0, r1, n) => {
        // each limb forks into thinner ones towards the crown
        b.ink(bark, H.plain).rod(A, B, r0, r1, n > 1 ? 8 : 5);
        if (!n) return tips.push(B);
        const d = B.map((v, i) => v - A[i]),
          l = hypot(...d);
        for (let i = 0; i < (n > 2 ? 3 : 2); i++) {
          const g = r.in(0, 6.283),
            s = l * r.in(0.34, 0.5),
            q = [d[0] * 0.62 + cos(g) * s, d[1] * r.in(0.42, 0.7) + 0.35, d[2] * 0.62 + sin(g) * s];
          limb(B, B.map((v, j) => v + q[j]), r1 * 0.9, r1 * 0.5, n - 1); // prettier-ignore
        }
      };
    b.rod([0, 0.7, 0], [0.1, 2.9, 0.05], 0.78, 0.56, 10);
    for (let i = 0; i < 7; i++) b.ink(bark, H.plain).rod([cos(i * 0.9) * 1.15, 0.72, sin(i * 0.9) * 1.15], [cos(i * 0.9) * 0.42, 2.3 + 0.5 * (i % 2), sin(i * 0.9) * 0.42], 0.24, 0.12, 5); // prettier-ignore
    for (let i = 0; i < 6; i++) {
      const g = i * 1.047 + r.in(-0.25, 0.25),
        o = r.in(1.8, 2.6);
      limb([cos(g) * 0.22, 2.7, sin(g) * 0.22], [cos(g) * o, r.in(4.6, 5.8), sin(g) * o], 0.36, 0.2, 2);
    }
    limb([0.1, 2.8, 0], [0.3, 6, 0.2], 0.4, 0.22, 2);
    for (const [q, c] of [[1.5, 0xd8b23a], [1.75, 0xc8641e], [2, 0xe8d8a8]]) b.ink(c, H.plain).loft([[0.86, q - 0.12], [0.86, q + 0.12]], 12); // prettier-ignore
    // sprays need the tips, so they are set in the same step
    const [ca, sa] = [cos(0.3), sin(0.3)];
    for (const [i, T] of tips.entries())
      for (let j = 0; j < 2; j++) {
        const p = T[0] + r.in(-0.7, 0.7),
          q = T[2] + r.in(-0.7, 0.7);
        P.spray(x + p * ca + q * sa, y + p * sa - q * ca, h + T[1] + r.in(-0.7, 0.5), { a: r.in(0, 6.28), s: r.in(1.25, 1.9), color: r.pick([0x6c8432, 0x7e9a3a, 0x5e782c, 0x90a846]), seed: (i * 0.37 + j * 0.5) % 1 }); // prettier-ignore
      }
  });
}
// stepped white platform with mouldings; a balustrade of glazed panels and lotus posts runs round it, open where gaps are given:
// [side along the length, side across it, width]
function terrace(k, P, [x, y], a, L, W, y0, h, { gaps = [], rail = 0.82 } = {}) {
  const H = k.H,
    at = (p, q) => [x + p * cos(a) + q * sin(a), y + p * sin(a) - q * cos(a)],
    out = [L / 2 - 0.35, W / 2 - 0.35];
  k.solid((b) => {
    b.at(x, y, a, y0 - 0.1).ink(WHITE, H.limelit);
    mould(b, L - 0.5, W - 0.5, LOTUS(h + 0.1).map(([o, v]) => [o * 1.6, v])); // prettier-ignore
    // steps through every gap
    b.ink(0xe2dccd, H.limelit);
    for (const [i, j, w] of gaps) {
      const n = Math.ceil(h / 0.18);
      for (let s = 0; s < n; s++) {
        const d = 0.15 + (n - s - 0.5) * 0.3,
          v = (h * (s + 1)) / n + 0.1;
        i ? b.box(i * (L / 2 + d), 0, 0, 0.3, v, w) : b.box(0, 0, j * (W / 2 + d), w, v, 0.3);
      }
    }
  });
  for (const [i, j] of [
    [0, 1],
    [1, 0],
    [0, -1],
    [-1, 0],
  ]) {
    // prettier-ignore
    const l = i ? out[1] : out[0],
      g = gaps.find((q) => q[0] === i && q[1] === j),
      runs = g ? [[-l, -g[2] / 2 - 0.1], [g[2] / 2 + 0.1, l]] : [[-l, l]], // prettier-ignore
      pt = (t) => (i ? at(i * out[0], t) : at(t, j * out[1]));
    for (const [s, e] of runs) {
      const n = max(1, round((e - s) / 2.3)),
        d = (e - s) / n;
      for (let m = 0; m < n; m++) {
        P.rail(...pt(s + (m + 0.5) * d), y0 + h, { a: i ? a + PI / 2 : a, size: [d - 0.2, rail, 0.8] });
        P.bud(...pt(s + m * d), y0 + h, { a, size: [0.72, 0.66, 0.72] });
      }
      if (g && s < 0) P.bud(...pt(e), y0 + h, { a, size: [0.72, 0.66, 0.72] });
    }
  }
}
// ---- pavilions, open halls and the long row of halls on the east side ----
function pavilions(k, P) {
  const sala = (id, o) => {
    const b = k.take(id),
      F = frameOf(k, b.foot);
    return hall(k, P, ...F.mid, F.a, {
      L: F.L - 1.6,
      W: F.W - 1.6,
      base: 0.7,
      wall: 3.4,
      rise: F.W * 0.46,
      tiers: 2,
      pillar: 0.42,
      gap: 3,
      ...o,
    });
  };
  sala(602, { field: 0x784a3c, rim: 0x3a5c40, open: true, wall: 3.8 });
  sala(615, { field: 0x7a4c3e, rim: 0x3a5c40, open: true });
  sala(724, { field: 0x84503f, rim: 0x3a5c40, open: true, tiers: 3 });
  sala(894, { field: 0x84503f, rim: 0x3a5c40, open: true });
  // small shade house and two white monuments south of the court
  k.take(1189);
  k.take(1424);
  k.take(1457);
  const shade = frame(650.6, 139.8, 10, 4.6, -0.02);
  pitched(k, shade, 2.9, 1.5, { color: 0x4c6650, caps: MORTAR, over: 0.55, fascia: 0xe8e2d4 });
  k.solid((b) => {
    for (let i = 0; i < 4; i++) for (const w of [0.4, 4.2]) b.at(...shade.at(0.4 + i * 3.07, w), shade.a, 0).ink(WHITE, k.H.limelit).box(0, 0, 0, 0.4, 0.35, 0.4).box(0, 0.35, 0, 0.24, 2.5, 0.24); // prettier-ignore
    b.at(...shade.mid, shade.a, 0).ink(0x6a4a34, k.H.deck).box(0, 0.42, 0, 8.6, 0.08, 0.9).ink(WHITE, k.H.limelit).box(-3, 0, 0, 0.3, 0.42, 0.7).box(3, 0, 0, 0.3, 0.42, 0.7); // prettier-ignore
  });
  k.lamp(...shade.mid, 2.75, { color: 0xffe2b0, size: 0.18 }).glow(...shade.mid, 5, 0xffd8a0, 0.8);
  for (const [x, y] of [
    [638.6, 131.4],
    [697.4, 127.6],
  ])
    k.solid((b) => {
      b.at(x, y, -0.03, 0.2).ink(WHITE, k.H.limelit).loft([[1.9, 0], [1.9, 0.6], [1.5, 0.7], [1.5, 1.9], [1.7, 2], [1.2, 2.2]], stepped(2, 0.12)).loft([[1, 2.2], [1.05, 2.6], [0.9, 3.4], [0.4, 4], [0.36, 4.4], [0.05, 6.4]], 16); // prettier-ignore
    });
  // reclining shelter in the middle of the north side
  hall(k, P, 661.8, 178.6, -0.04, { L: 5.4, W: 3.6, base: 0.5, wall: 2.6, rise: 2.4, tiers: 2, open: true, field: 0x84503f, rim: 0x3a5c40, pillar: 0.28, gap: 2.4, stairs: [] }); // prettier-ignore
  // ---- east row, terracotta roofs with their ridges north-south ----
  const TC = 0x8f6152,
    CAP = 0xe9cdb8,
    east = (id, f, eave, rise, o) => {
      k.take(id);
      k.tower(f.sub(0.6, 0.6, f.L - 1.2, f.W - 1.2), 0, eave, o.style || 'temple-office', { seed: (id * 0.31) % 1, roof: false });
      pitched(k, f, eave - 0.05, rise, { ns: true, hip: 0, color: TC, caps: CAP, over: 0.6, ...o });
      k.glow(...f.at(-1.4, f.W / 2), f.W * 0.4, 0xffc890, 0.8);
    };
  k.style({ name: 'temple-office', from: 'block-grid', bay: 2.9, floor: 3.6, side: 0.55, sill: 0.8, head: 0.5, wall: 0xf0ebdd, trim: 0x7a4a30, slab: [0, 0], street: 'none', dirt: 0.4, lit: 0.9, warm: 0.85, relief: { ac: 0.12, cage: 0, awning: 0, plants: 0.2, drain: 0.3 } }); // prettier-ignore
  east(723, frame(739.2, 176.6, 13.4, 15.4, -0.02), 6.4, 3.4, {});
  pitched(k, frame(736.8, 172.4, 8, 6, -0.02), 5.4, 2.4, { hip: 0, color: TC, caps: CAP, over: 0.4 });
  k.take(619);
  canopy(k, frame(735.2, 160.4, 14.4, 16, -0.02), 4.6, { color: 0xa9a59c, mat: 'steel', thick: 0.3, posts: 4.8 });
  for (let i = 0; i < 4; i++) k.part('vrf', 746, 147.6 + i * 3, 4.6, { a: PI / 2 });
  east(722, frame(736.6, 143.6, 12, 14.6, -0.03), 6, 3.2, { color: 0x5f3c34 });
  pitched(k, frame(734.4, 139.6, 6.4, 5.4, -0.03), 5.2, 2, { hip: 0, color: 0x5f3c34, caps: CAP, over: 0.4 });
  east(509, frame(734, 130.4, 12.6, 25.6, -0.03), 6.6, 4, { hip: 0.62 });
  k.take(694);
  k.tower(frame(747, 131.4, 5, 24, -0.03).all, 0, 4.6, 'temple-office', { seed: 0.4, roof: false });
  pitched(k, frame(746.6, 131.6, 6, 24.6, -0.03), 4.6, 0.7, { ns: true, hip: 0, mat: 'sheet', color: 0xd9a08c, caps: null, over: 0.3 }); // prettier-ignore
  east(510, frame(731, 102.6, 12.4, 23, -0.1), 6.8, 4.2, {});
  pitched(k, frame(727.6, 96.4, 9, 7.6, -0.1), 5.8, 2.8, { hip: 0, color: TC, caps: CAP, over: 0.5 });
  for (const [x, y] of [[727.8, 89.4], [727.8, 95.6], [724.6, 89.8], [724.6, 96]]) P.pillar(x, y, 0, { size: [0.4, 5.6, 0.4], a: -0.1 }); // prettier-ignore
  // museum and the long hall behind the court
  k.take(538);
  hall(k, P, 724.8, 195, PI / 2 - 0.12, {
    L: 15,
    W: 10.4,
    base: 1,
    wall: 4.6,
    rise: 5,
    tiers: 3,
    field: 0x9c7462,
    rim: 0x3a5c40,
    stairs: [-1],
    gap: 3,
  });
}
// ---- lotus pond in its garden, street wall and gates ----
function pond(k, P) {
  const H = k.H,
    Q = [[608.5, 106.7], [664.1, 104.6], [666.2, 112], [665.5, 117], [662, 119], [608.9, 121], [606.2, 118], [605.8, 112.8]], // prettier-ignore
    r = k.U.rnd(7),
    lip = k.U.inset(Q, -1.1);
  k.flat(Q, 0.34, 'pond', {});
  k.tower(lip, 0, 0.62, 'coping', { blank: true, relief: false, roof: false });
  k.wall([...Q].reverse(), 0.3, 0.62, 'coping', { closed: true, blank: true, up: true, relief: false });
  k.ring(k.U.ccw(lip), k.U.ccw(Q), 0.62, 'ground-marble');
  // pads crowd the edges and leave open water in the middle, pink and white flowers stand over them
  for (let i = 0; i < 760; i++) {
    const x = r.in(606, 666),
      y = r.in(104, 121);
    if (!k.U.insideP(Q, x, y)) continue;
    const e = k.U.edgeDist(Q, x, y);
    if (e < 0.4 || r() < e / 7 - 0.1) continue;
    P.pad(x, y, 0.36 + r() * 0.05, {
      s: r.in(0.34, 0.8),
      a: r.in(0, 6),
      color: r.pick([0x5f8a3a, 0x6f9444, 0x4f7a34, 0x86a050]),
    });
    if (r.is(0.28)) P.flower(x + 0.3, y, 0.4, { s: r.in(0.9, 1.4), color: r.pick([0xe88aa6, 0xf0a8bc, 0xf4eee6, 0xd86a92]) });
  }
  k.solid((b) => {
    // small white islet with a lantern shrine and a plank walk to it
    b.at(626, 111, 0, 0.2).ink(WHITE, H.limelit).loft([[2.3, 0], [2.3, 0.6], [2, 0.65]], 24).loft([[1.1, 0.6], [1.1, 1.1], [0.8, 1.2], [0.8, 2.4], [1.1, 2.5], [0.5, 3], [0.3, 3.6], [0.02, 5]], stepped(2, 0.15)); // prettier-ignore
    b.at(626, 107, PI / 2, 0.6)
      .ink(0x9a7a58, H.deck)
      .box(-0.4, 0, 0, 5.6, 0.12, 1.4);
  });
  k.glow(626, 111, 7, 0xffd9a8, 1.1, 0.5);
  for (let i = 0; i < 14; i++) {
    const p = along(...(i < 5 ? [Q[0], Q[1]] : i < 7 ? [Q[1], Q[3]] : i < 12 ? [Q[4], Q[5]] : [Q[5], Q[7]]), [0.1, 0.3, 0.5, 0.7, 0.9, 0.3, 0.75, 0.1, 0.3, 0.5, 0.7, 0.9, 0.3, 0.75][i]); // prettier-ignore
    P.lantern(p[0], p[1], 0.62);
  }
  // lawn and shrubs round the water; a drive runs round the garden
  const garden = [[611.4, 103.2], [663.4, 99.5], [666.4, 100.8], [667.5, 103.7], [666.7, 119.2], [662.9, 122.3], [609, 123], [601.3, 117], [600.1, 114.4], [601.2, 107.6], [603.5, 105.3]]; // prettier-ignore
  k.flat(garden, 0.2, 'grass', { holes: [k.U.ccw(lip)] });
  for (let i = 0; i < 150; i++) {
    const x = r.in(599, 669),
      y = r.in(99, 124);
    if (k.U.insideP(garden, x, y) && !k.U.insideP(lip, x, y) && k.U.edgeDist(garden, x, y) > 0.5) k.shrub(x, y, 0.2, r.in(0.7, 1.7), r.pick([0x5a7a34, 0x6b8a3c, 0x7d9a46, 0x9a4a52, 0x4d6c33])); // prettier-ignore
  }
  // white wall and two gates on Rama I
  const W = [[597.4, 98.9], [671.4, 87.4], [721, 79.4], [742, 75.6]]; // prettier-ignore
  for (let i = 1; i < W.length; i++) {
    const [p, q] = [W[i - 1], W[i]],
      l = hypot(q[0] - p[0], q[1] - p[1]),
      a = Math.atan2(q[1] - p[1], q[0] - p[0]),
      n = round(l / 3.4);
    for (let j = 0; j < n; j++) {
      const m = along(p, q, (j + 0.5) / n);
      if (hypot(m[0] - 671.4, m[1] - 87.4) < 4.6 || hypot(m[0] - 721, m[1] - 79.4) < 4.6) continue;
      P.bud(...along(p, q, j / n), 0, { a });
      k.solid((b) => {
        b.at(m[0], m[1], a, 0)
          .ink(WHITE, H.limelit)
          .box(0, 0, 0, l / n, 0.62, 0.4)
          .box(0, 1.5, 0, l / n, 0.14, 0.36);
        b.ink(0xe9e4d6, H.bars).box(0, 0.62, 0, l / n - 0.4, 0.9, 0.08);
      });
    }
  }
  for (const [x, y, a] of [
    [671.4, 87.4, -0.16],
    [721, 79.4, -0.16],
  ]) {
    for (const t of [-1, 1])
      k.solid((b) => {
        b.at(x + cos(a) * t * 4.3, y + sin(a) * t * 4.3, a, 0).ink(WHITE, H.limelit).loft([[0.9, 0], [0.9, 0.6], [0.7, 0.7], [0.7, 3.4], [0.95, 3.6], [0.95, 3.9], [0.6, 4.2], [0.5, 4.8], [0.2, 5.2]], stepped(2, 0.14)); // prettier-ignore
        b.ink(GOLD, H.gilt).loft([[0.2, 5.2], [0.1, 5.8], [0.01, 6.8]], 8); // prettier-ignore
      });
    k.glow(x, y, 5, 0xffcf9a, 1);
  }
  k.sign({ th: 'วัดปทุมวนาราม', text: 'WAT PATHUM WANARAM', wall: [along(W[0], W[1], 0.72), along(W[0], W[1], 0.86)], h: 0.72, w: 8, high: 0.84, out: 0.3, style: 'painted', bg: 0x5a1a14, color: 0xf0c860 }); // prettier-ignore
  for (const [x, y, s] of [[604, 107.4, 9], [603, 115.6, 8], [609, 121.4, 9], [664.4, 101.6, 9], [665.4, 111, 8], [664, 120.4, 9], [640, 121.4, 7], [628, 102.8, 8]]) k.palm(x, y, 0.2, s); // prettier-ignore
}
// ---- monks' houses: small tiled roofs in a dense row behind the court ----
function houses(k) {
  const B = [
    [912, 0x6a564c, 5.6], [911, 0x74584c, 5.4], [910, 0x3d4246, 6.4], [906, 0x5c4840, 6], [907, 0x6e5548, 6.6], [903, 0x5a4a42, 7],
    [904, 0x8c5c4c, 8], [909, 0x4a4442, 8], [908, 0xa07564, 6.4], [905, 0x98604f, 8.6],
  ]; // prettier-ignore
  k.style({ name: 'kuti', from: 'house', wall: 0xf2ecdd, trim: 0x7a4a2c, bay: 2.6, floor: 3.2, street: 'none', slab: [0, 0], warm: 0.95, lit: 0.8, relief: { ac: 0.1, plants: 0.4 } }); // prettier-ignore
  B.forEach(([id, color, h], i) => {
    const F = frameOf(k, k.take(id).foot, -0.7),
      ns = i % 3 === 1;
    k.tower(F.all, 0, h - 1.6, 'kuti', { seed: (i * 0.37) % 1, roof: false });
    pitched(k, F, h - 1.65, 2.9, { ns, hip: 0.55, color, caps: 0xe0cbb4, over: 0.75 });
    // porch towards the court
    pitched(k, F.in(F.L * 0.24, F.W - 0.6, F.L * 0.52, 2.6), h - 2.7, 1.3, {
      ns: true,
      hip: 0,
      color,
      caps: 0xe0cbb4,
      over: 0.25,
    });
    canopy(k, F.in(F.L * 0.26, F.W, F.L * 0.48, 2), h - 2.7, { thick: 0.12, posts: 3, color: 0xe9e0cc, under: false });
    k.lamp(...F.at(F.L / 2, F.W + 1), h - 3, { color: 0xffb868, size: 0.16, power: 1.6 }).glow(...F.at(F.L / 2, F.W + 1.6), 3, 0xffb868, 0.8); // prettier-ignore
  });
  // cloister: one long dark roof
  const F = frameOf(k, k.take(383).foot);
  lodge(k, F, 5.6, 3.6, 'kuti', { hip: 0.7, color: 0x5c4038, caps: 0xe6d3bd, over: 1, seed: 0.2 });
}
