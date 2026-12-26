// Throne halls of the outer court: the European palace with three Thai spires, the white cross-shaped hall, the old audience halls.
import { P, CUT, redent, square } from './make.js';
import { thai, skirt, pitch, hipped, ceiling, dip } from './roof.js';
import { prasat, small } from './spire.js';
import { pillar, bracket, around, opening, steps, balustrade, lion, sala, pot, WHITE, MARBLE } from './parts.js';
import { win, front, block, column, hips, CREAM } from './euro.js';
const W = 0xffffff,
  PI = Math.PI,
  G0 = 0.3;
// half lengths of telescoped parts: the longest, how many, how much each is shorter
const arms = (a, n, step) => Array.from({ length: n }, (_, i) => a - (n - 1 - i) * step).filter((v) => v > 1);
// cross of tiled roofs with a spire: arms [east, north, west, south] from the crossing, half span w, eave y0, ridge y1
function crossRoof(
  m,
  A,
  w,
  y0,
  y1,
  {
    pal,
    n = 3,
    secs = 3,
    step = 2,
    drop = 0.75,
    glass = 0x1d3f7a,
    board = 0.36,
    inset = 0.7,
    spire,
    tiers = 7,
    body,
    r = 2.6,
    lite,
  } = {},
) {
  // prettier-ignore
  A.forEach((a, k) => {
    if (!a) return;
    m.push().turn((k * PI) / 2);
    thai(m, { secs: arms(a, secs, step), start: 0, side: 1, tiers: pitch(w, y0, y1, n), drop, pal, glass, board, inset, lite });
    m.pop();
  });
  if (!spire) return;
  const S = m.fine ? redent(2, 0.12) : square;
  // drum over the crossing: dark glass between gilded lips, most of it buried in the roofs
  m.ink(0x3a2a12, P.lattice).loft([[r * 1.02, y1 - r * 0.9], [r * 1.02, y1 + 0.1]], S); // prettier-ignore
  m.ink(W, P.gilt).loft([[r * 1.08, y1 + 0.05], [r * 1.14, y1 + 0.2], [r * 1.14, y1 + 0.42], [r * 0.7, y1 + 0.45]], S); // prettier-ignore
  prasat(m, { r: r * 1.1, y: y1 + 0.45, h: spire - y1 - 0.45, n: tiers, pal, body, share: 0.52 });
}
// ---- the European palace; its front looks along local +z ----
export function chakri(m) {
  const f = m.fine,
    F = [
      { h: 4.7, win: [1.5, 2.3, 0.5], arch: true, rust: true },
      { h: 6.1, win: [1.45, 3.5, 0.9], ped: 1, pil: true },
      { h: 4.0, win: [1.35, 2.1, 0.8], ped: 0, pil: true },
    ],
    top = 14.8;
  m.at(-4266.9, 583.6, 0.067 + PI, G0);
  m.ink(MARBLE, P.stone).box(0, 0, 0.4, 89, 0.5, 22.6);
  m.move(0, 0.5, 0);
  // two long wings between three pavilions
  for (const s of [1, -1]) {
    front(m, s * 18.6, 6.2, 22.4, 7, F);
    m.push().turn(PI);
    front(m, s * 18.6, 6.6, 22.4, 7, F, { lite: true });
    m.pop();
    balustrade(m, s > 0 ? [[7.4, 6.6], [29.8, 6.6]] : [[-29.8, 6.6], [-7.4, 6.6]], top + 0.35, 0.95, { c: CREAM }); // prettier-ignore
    m.push().move(s * 18.6, 0, -0.3);
    thai(m, { secs: [9.4, 11.6], tiers: pitch(6.3, top + 0.5, 20.4, 2), drop: 0.7, pal: 4, glass: 0x7a2a1c, board: 0.34, inset: 0.8, horns: 0.8 }); // prettier-ignore
    m.pop();
    // end pavilions
    m.push().move(s * 36.9, 0, 0);
    pavilion(m, 7.2, 10.6, F, top, s);
    crossRoof(m, [7.9, 11.4, 7.9, 11.2], 6.2, top + 0.6, 21.8, { pal: 4, glass: 0x7a2a1c, secs: 3, step: 1.7, spire: 37.4, r: 3, drop: 0.65, lite: true }); // prettier-ignore
    m.pop();
  }
  // middle pavilion, a little wider and higher
  pavilion(m, 7.6, 11.2, F, top, 0);
  crossRoof(m, [8.6, 12, 8.6, 12.4], 6.7, top + 0.8, 22.8, { pal: 4, glass: 0x7a2a1c, secs: 3, step: 1.8, spire: 43.6, r: 3.5, drop: 0.7 }); // prettier-ignore
  // porch with columns over the carriage way, and the pair of stairs
  m.ink(CREAM, P.ashlar);
  for (const s of [1, -1]) for (const z of [12.6, 16.2]) m.box(s * 5.4, 0, z, 1.3, 4.4, 1.3, { open: true });
  m.box(0, 4.4, 14.2, 12.6, 0.7, 6.2, { under: true, cap: [MARBLE, P.stone] });
  for (const x of [-5.4, -2.3, 2.3, 5.4]) column(m, x, 16.4, 5.1, 10.6, 0.36, CREAM);
  for (const x of [-5.4, 5.4]) column(m, x, 12.2, 5.1, 10.6, 0.36, CREAM);
  m.ink(CREAM, P.plaster).box(0, 10.6, 14.2, 12.6, 1.1, 6.2, { under: true });
  m.box(0, 11.7, 14.4, 13.4, 0.35, 6.6, { under: true });
  if (f) balustrade(m, [[-6, 11.2], [-6, 17.2], [6, 17.2], [6, 11.2]], 12.05, 0.9, { c: CREAM }); // prettier-ignore
  balustrade(
    m,
    [
      [-3.4, 17.1],
      [3.4, 17.1],
    ],
    5.1,
    0.95,
    { c: CREAM },
  );
  for (const s of [1, -1]) {
    // each stair climbs along the front towards the porch
    m.push()
      .move(s * 6.3, 0, 14.3)
      .turn((s * PI) / 2);
    steps(m, 0, 5.1, 0, 3.6, { rise: 0.18, run: 0.34, cheek: 0.5, c: CREAM, rail: 0.85 });
    m.pop();
    m.ink(CREAM, P.ashlar).face([s * 6.3, 0, 16.35], [s * 15.9, 0, 16.35], [s * 6.3, 5, 16.35]);
  }
  if (f)
    for (const s of [1, -1])
      for (const x of [7.6, 20.4]) {
        m.push().move(s * x, -0.5, 18.8);
        lion(m, 1.9);
        m.pop();
      }
  // the older wings behind, round two dark courts
  m.move(0, -0.5, 0);
  const B = [
    { h: 4.6, win: [1.2, 2.3, 0.7], arch: true, rust: true },
    { h: 4.8, win: [1.2, 2.6, 0.8], ped: 0 },
  ];
  block(m, 26.6, -25, 34.6, 14.6, 10, 4, B, { lite: true, roof: 0x8a4a34, rise: 0.3, gable: 0.7 });
  block(m, -26.6, -23.6, 34, 14.6, 10, 4, B, { lite: true, roof: 0x8a4a34, rise: 0.3, gable: 0.7 });
  block(m, 0, -20, 18, 24, 4, 6, [...B, { h: 2.6, win: [1.1, 1.4, 0.6] }], {
    lite: true,
    roof: 0x9c5a3e,
    rise: 0.22,
    sides: 'sew',
  });
}
// projecting pavilion of the palace: half width w, half depth d
function pavilion(m, w, d, F, top, s) {
  for (const a of [0, PI]) {
    m.push().turn(a);
    front(m, 0, d, w * 2, 3, F, { skip: s ? [] : a ? [] : ['0,1'], lite: a > 0 });
    if (m.fine && !a)
      for (const x of [-w + 0.6, -w / 3, w / 3, w - 0.6]) {
        m.push();
        column(m, x, d + 0.5, 4.7, 10.5, 0.3, CREAM);
        m.pop();
      }
    m.pop();
  }
  for (const a of [PI / 2, -PI / 2]) {
    m.push().turn(a);
    front(m, 0, w, d * 2, 6, F, { lite: a * s <= 0 });
    m.pop();
  }
  if (m.fine) balustrade(m, [[-w, d + 0.1], [w, d + 0.1], [w, -d - 0.1], [-w, -d - 0.1]], top + 0.35, 0.95, { closed: true, c: CREAM }); // prettier-ignore
}
// ---- white hall on a cross plan with a seven-tier spire ----
export function dusit(m) {
  const f = m.fine,
    A = [18.6, 19, 18.8, 19.4],
    y0 = 2.6;
  m.at(-4350, 594, 0.12, G0);
  A.forEach((a, k) => {
    m.push().turn((k * PI) / 2);
    const h = 5.9;
    // base mouldings, white walls with gilded windows
    m.ink(MARBLE, P.stone).box(a / 2, 0, 0, a + 1.6, 0.8, h * 2 + 3.4);
    m.ink(WHITE, P.plaster).box(a / 2, 0.8, 0, a + 0.6, 0.9, h * 2 + 2);
    m.box(a / 2, 1.7, 0, a - 0.2, 0.9, h * 2 + 0.7);
    // lower towards the end, where the roof steps down
    m.shade(0.72).box((a - 2.4) / 2, y0, 0, a - 2.4, 8.7, h * 2 - 0.4, { open: true, sides: 'sne' });
    if (f) m.box((a - 7) / 2, y0 + 8.6, 0, a - 7, 0.8, h * 2 - 0.4, { open: true, sides: 'sn' });
    m.shade();
    for (const s of [0, 1]) {
      m.push().turn(s * PI);
      const g = s ? -1 : 1;
      for (let i = 0; i < 3; i++) opening(m, g * (7.6 + i * 3.4), y0 + 1.6, h - 0.17, 1.35, 3.2, { crown: 1.5 });
      m.pop();
    }
    m.push().turn(PI / 2);
    if (k !== 3) {
      opening(m, 0, y0, a - 2.37, 1.9, 4.2, { crown: 1.7 });
      for (const x of [-3.6, 3.6]) opening(m, x, y0 + 0.4, a - 2.37, 1.3, 3.4, { crown: 1.5 });
    }
    if (k === 1 || k === 0) {
      steps(m, -3.4, y0, a, 2.8, { cheek: 0.4 });
      steps(m, 3.4, y0, a, 2.8, { cheek: 0.4 });
    }
    m.pop();
    if (f) {
      ceiling(m, arms(a + 0.3, 4, 2.3), 0.8, 11.8, h * 2 + 1.4, 5);
      m.shade(0.8);
      for (const z of [-5.4, -1.9, 1.9, 5.4]) pillar(m, a - 0.7, z, y0, 10.55, 0.36, WHITE, P.plaster);
      m.shade();
      // small attached half pillars between the windows
      m.ink(WHITE, P.plaster);
      for (let i = 0; i < 4; i++)
        for (const s of [1, -1])
          m.box(5.9 + i * 3.4, y0, s * (h - 0.1), 0.5, 9.2 - Math.max(0, i - 1) * 0.55, 0.3, { open: true });
      // each carries a bracket that reaches out to the eave
      for (let i = 0; i < 4; i++)
        for (const s of [1, -1]) {
          const x = 5.9 + i * 3.4;
          bracket(m, x, 9.7 - dip(arms(a, 4, 2.3), 0.8)(x), s * (h + 0.04), 0, s, 0.85, 1.7);
        }
    }
    m.pop();
  });
  crossRoof(m, [18.9, 19.3, 19.1, 19.7], 6.9, 12, 21.4, { pal: 1, n: 3, secs: 4, step: 2.3, drop: 0.8, spire: 50.6, r: 3.7, tiers: 7, glass: 0x8a2a1c, board: 0.42 }); // prettier-ignore
}
// slender pavilion on the wall where the sedan chairs stopped, and the halls around the white one
export function pavilions(m) {
  const f = m.fine;
  m.at(-4326.3, 608.2, 0.12 + PI / 2, G0);
  m.ink(WHITE, P.plaster).box(0, 0, 0, 16.4, 1.5, 9).ink(MARBLE, P.stone).box(0, 1.5, 0, 15, 0.7, 7.4);
  around(6.6, 2.7, 6, 3, (x, z, dx, dz) => {
    pillar(m, x, z, 2.2, 6.25 - (Math.abs(x) > 5 ? 0.27 : 0), 0.2, 0xb98f45, P.lattice);
    bracket(m, x + dx * 0.15, 5.4, z + dz * 0.15, dx, dz, 0.7, 0.95);
  });
  for (const x of [-2, 2]) for (const z of [-2.7, 2.7]) pillar(m, x, z, 2.2, 7, 0.2, 0xb98f45, P.lattice);
  ceiling(m, arms(8.3, 3, 1.5), 0.5, 6.25, 6.4);
  crossRoof(m, [8.3, 4.9, 8.3, 4.9], 3.5, 6.3, 10.6, { pal: 1, n: 2, secs: 3, step: 1.5, drop: 0.5, spire: 21, r: 1.35, tiers: 5, board: 0.26, inset: 0.5, lite: true }); // prettier-ignore
  m.push().turn(PI / 2);
  steps(m, 0, 2.2, 7.6, 2.6);
  m.pop();
  // robing hall east of the white hall, link and long hall south of it
  m.at(-4323.3, 578.4, 0.12 + PI / 2, G0);
  plain(m, { L: 16.4, W: 10.4, eave: 7.6, ridge: 13.4, pal: 3, n: 3, glass: 0x7a2a1c });
  m.at(-4345.6, 566.8, 0.13 + PI / 2, G0);
  plain(m, { L: 15, W: 9, eave: 7, ridge: 12, pal: 3, n: 2, glass: 0x7a2a1c, bays: 3 });
  m.at(-4342.4, 547.6, 0.14 + PI / 2, G0);
  plain(m, { L: 36, W: 18.4, eave: 7.2, ridge: 15.4, pal: 3, n: 3, glass: 0x7a2a1c, secs: 3 });
  m.at(-4358.6, 508.6, 0.16 + PI / 2, G0);
  plain(m, { L: 24.6, W: 14, eave: 6.6, ridge: 12.6, pal: 5, n: 3, glass: 0x7a2a1c });
  m.at(-4335.6, 505.6, 0.17, G0);
  plain(m, { L: 24, W: 12, eave: 6.4, ridge: 12, pal: 3, n: 3, glass: 0x7a2a1c });
  m.at(-4338.6, 519.6, 0.16, G0);
  plain(m, { L: 19, W: 8, eave: 5.6, ridge: 9.6, pal: 5, n: 2, glass: 0x7a2a1c, bays: 3 });
}
// white-walled hall under a tiled roof
function plain(m, { L, W: w, eave, ridge, pal, n = 3, glass, bays, secs = 3, c = WHITE, base = 1.1, posts = false, drop = 0.7 }) {
  const a = L / 2,
    b = w / 2;
  m.ink(MARBLE, P.stone).box(0, 0, 0, L, base, w);
  const iw = w * (posts ? 0.62 : 0.84);
  m.ink(c, P.plaster)
    .shade(0.7)
    .box(0, base, 0, L * 0.88, eave - base + 0.1, iw, { open: true })
    .shade();
  bays ??= Math.max(3, Math.round(L / 4.6));
  // low halls get smaller windows and doors, so that their gables stay under the eaves
  const room = eave - base + (posts ? 0.9 : 0.15),
    sill = Math.min(1.1, room * 0.2),
    k = Math.min(1, (room - sill) / 4.2),
    kd = Math.min(1, (eave - base) / 4.5),
    fit = (g, x, y, z, ...o) => {
      m.push().move(x, y, z).size(g);
      opening(m, 0, 0, 0, ...o);
      m.pop();
    };
  for (const s of [0, 1]) {
    m.push().turn(s * PI);
    for (let i = 0; i < bays; i++) fit(k, -L * 0.38 + ((i + 0.5) * L * 0.76) / bays, base + sill, iw / 2 + 0.02, 1.2, 2.5);
    m.pop();
    m.push().turn(PI / 2 + s * PI);
    fit(kd, 0, base, L * 0.44 + 0.02, 1.5, 3.1, { crown: kd < 1 ? 0.6 : 1.4 });
    if (m.fine) steps(m, 0, base, a, 2.4);
    m.pop();
  }
  const S = arms(a * 1.02, secs, Math.min(2.6, a * 0.17)),
    low = dip(S, drop);
  if (posts)
    around(a * 0.92, b * 0.86, Math.round(L / 3.4), 4, (x, z) => pillar(m, x, z, base, eave + 0.05 - low(x), 0.27, c, P.plaster));
  ceiling(m, S, drop, eave + 0.05, w * 0.98);
  thai(m, { secs: S, tiers: pitch(b * 1.08, eave, ridge, n), drop, pal, glass, board: 0.34, inset: 0.8, lite: L < 26 });
}
// the oldest group: audience hall, transverse hall, three roofs side by side, dwelling hall on a cross, chapels at the sides
export function audience(m) {
  const f = m.fine;
  m.at(-4187.7, 621.5, 0.02 + PI / 2, G0);
  plain(m, { L: 33, W: 23, eave: 8, ridge: 17.6, pal: 3, n: 3, glass: 0x7a2418, base: 1.6, posts: true });
  m.at(-4186.7, 593.8, 0.02, G0);
  plain(m, { L: 36.6, W: 26, eave: 7.4, ridge: 17.4, pal: 3, n: 4, glass: 0x7a2418, base: 1.6, posts: true, secs: 4 });
  m.push().turn(PI / 2);
  thai(m, { secs: [12.2, 14.4], tiers: pitch(11.8, 7.8, 17.4, 4), drop: 0.6, pal: 3, glass: 0x7a2418, board: 0.34, inset: 0.8 });
  m.pop();
  m.at(-4186.4, 575.4, 0.02 + PI / 2, G0);
  plain(m, { L: 18, W: 12.4, eave: 7, ridge: 13.4, pal: 3, n: 3, glass: 0x7a2418, secs: 2, bays: 3 });
  for (const [x, w, r] of [
    [0, 14.6, 15.4],
    [-13.2, 12, 13.6],
    [13.2, 12, 13.6],
  ]) {
    // prettier-ignore
    m.at(-4186.4 + x, 557.8, 0.02 + PI / 2, G0);
    plain(m, { L: x ? 21 : 24, W: w, eave: 7.4, ridge: r, pal: 3, n: 2, glass: 0x7a2418, secs: 2, bays: 4 });
  }
  // dwelling hall
  m.at(-4185.4, 531.6, 0.02, G0);
  m.ink(MARBLE, P.stone).box(0, 0, 0, 43, 1, 24);
  m.ink(WHITE, P.plaster).box(0, 1, 0, 38, 5.4, 19, { open: true });
  hipped(m, 21.6, 12.2, 6, 12.6, 0xa85238, { gable: 0.62, mat: P.slate });
  if (f) hips(m, 21.6, 12.2, 6, 12.6, 0.62);
  m.push().move(0, 0, -11);
  m.ink(WHITE, P.plaster).box(0, 1, 0, 12, 5.4, 12, { open: true });
  hipped(m, 6.8, 9, 6, 12.4, 0xa85238, { gable: 0.9, mat: P.slate });
  m.pop();
  // chapels and side pavilions
  for (const [x, y, L, w, e, r, p] of [
    [-4210.3, 584.8, 12.6, 6.6, 4.4, 8, 3],
    [-4162.5, 585.2, 12.6, 6.4, 4.2, 7.8, 3],
    [-4164, 631, 13.6, 9.6, 5, 9, 3],
    [-4163.9, 610.7, 12.6, 7.2, 4, 7.6, 1],
    [-4211.6, 629.1, 11, 7.2, 3.8, 7.4, 1],
  ]) {
    // prettier-ignore
    m.at(x, y, PI / 2 + 0.02, G0);
    y > 600 && y < 630 ? sala(m, L, w, { pal: p, h: e, rise: r - e, posts: 4, base: 1 }) : plain(m, { L, W: w, eave: e, ridge: r, pal: p, n: 2, glass: 0x7a2418, secs: 2, bays: 3 }); // prettier-ignore
  }
  // small hall with a spire on the garden wall
  m.at(-4147.6, 553.8, PI / 2 + 0.02, G0);
  m.ink(WHITE, P.plaster).box(0, 0, 0, 16, 2.6, 7);
  m.shade(0.7).box(0, 2.6, 0, 11.4, 3.4, 4.6, { open: true }).shade();
  around(6.9, 2.8, 6, 3, (x, z) => pillar(m, x, z, 2.6, 5.6, 0.2, WHITE, P.plaster));
  crossRoof(m, [8, 4, 8, 4], 3.5, 5.9, 9.8, { pal: 1, n: 2, secs: 2, step: 1.7, drop: 0.5, spire: 18, r: 1.2, tiers: 5, board: 0.26, inset: 0.5, lite: true }); // prettier-ignore
}
// large modern hall south of the European palace: many gables, terracotta edged with green
export function court(m) {
  m.at(-4264.4, 517, 0.07, G0);
  const wall = [
    { h: 4.6, win: [1.4, 2.4, 0.6], arch: true, rust: true },
    { h: 5.4, win: [1.4, 3, 0.9], ped: 0, pil: true },
  ];
  const wing = (x, z, l, d, nx, nz, along) => {
    m.push().move(x, 0, z);
    let Y = 0;
    for (const [a, w, dep, n] of [
      [0, l, d / 2, nx],
      [PI, l, d / 2, nx],
      [PI / 2, d, l / 2, nz],
      [-PI / 2, d, l / 2, nz],
    ]) {
      // prettier-ignore
      m.push().turn(a);
      Y = front(m, 0, dep, w, n, wall, { c: 0xe9dcc4, lite: true });
      m.pop();
    }
    if (!along) m.turn(PI / 2);
    const L = along ? l : d,
      w = along ? d : l;
    thai(m, { secs: [L / 2 - 4.4, L / 2 - 1.8, L / 2 + 0.8], tiers: pitch(w / 2 + 0.7, Y, Y + w * 0.5, 2), drop: 0.7, pal: 4, glass: 0x7a2a1c, board: 0.36, inset: 0.8, horns: 0.7, lite: true }); // prettier-ignore
    m.pop();
  };
  wing(0, -16, 58, 15, 14, 3, true);
  wing(0, 2.6, 52, 20, 12, 4, true);
  wing(-22.6, 0, 13, 55, 3, 13, false);
  wing(22.6, 0, 13, 55, 3, 13, false);
  m.push().move(0, 0, -4);
  crossRoof(m, [0, 26, 0, 20], 8.4, 11.4, 21.4, { pal: 4, n: 3, secs: 3, step: 2.4, glass: 0x7a2a1c });
  m.pop();
}
// European house among lawns east of the audience halls: slate roofs, stuccoed fronts
export function villa(m) {
  const F = [
    { h: 4.6, win: [1.4, 2.4, 0.5], arch: true, rust: true },
    { h: 5, win: [1.3, 2.9, 0.8], ped: 1, pil: true },
  ];
  m.at(-4093.5, 627.6, 0.07, G0);
  block(m, -4, 0, 38, 15, 11, 4, F, { lite: true, roof: 0x585a5e, rise: 0.34 });
  block(m, 13.6, -7, 9.6, 26, 3, 7, F, { lite: true, roof: 0x585a5e, rise: 0.42 });
  block(m, -21, 0.4, 9, 20, 3, 5, F, { lite: true, roof: 0x585a5e, rise: 0.36 });
  block(m, 27, 3, 18, 10, 5, 3, F, { lite: true, roof: 0x585a5e, rise: 0.4 });
  block(m, 34, 0, 9.4, 34, 3, 9, F, { lite: true, roof: 0x585a5e, rise: 0.4 });
  block(m, 39, 20, 8, 24, 2, 7, [F[0]], { lite: true, roof: 0x585a5e, rise: 0.3 });
  // porch towards the gate
  m.push().move(13.6, 0, -22.6);
  for (const x of [-3.4, 3.4]) for (const z of [-2.6, 2.6]) column(m, x, z, 0, 4.6, 0.34, CREAM);
  m.ink(CREAM, P.plaster).box(0, 4.6, 0, 8.4, 0.8, 6.6, { under: true });
  balustrade(m, [[4, 3], [4, -3], [-4, -3], [-4, 3]].reverse(), 5.4, 0.9, { c: CREAM }); // prettier-ignore
  m.pop();
  // temple hall in the garden, pavilion on the lawn, hall and spire on the east wall
  m.at(-4100.7, 555, 0.04, G0);
  plain(m, { L: 23, W: 12.8, eave: 5.4, ridge: 11.6, pal: 3, n: 3, glass: 0x1f4a86, posts: true });
  m.at(-4101.4, 590.3, 0.11, G0);
  sala(m, 8.4, 6.6, { pal: 0, h: 3.6, rise: 3 });
  m.at(-4051.5, 474.3, 0.08, G0);
  plain(m, { L: 44, W: 16, eave: 7, ridge: 13.6, pal: 3, n: 2, glass: 0x1f4a86, posts: true, secs: 4 });
  m.at(-3995, 511.5, PI / 2 + 0.15, G0);
  m.ink(WHITE, P.plaster).box(0, 0, 0, 57, 4.6, 8).box(0, 4.6, 0, 50, 3, 5, { open: true });
  around(27, 3.4, 20, 3, (x, z) =>
    pillar(m, x, z, 4.6, 7.5 - (Math.abs(x) > 21 ? 0.88 : Math.abs(x) > 13.6 ? 0.44 : 0), 0.2, WHITE, P.plaster),
  );
  thai(m, { secs: [14, 21.6, 28.6], tiers: pitch(4.6, 7.6, 12, 2), drop: 0.8, pal: 1, glass: 0x7a2a1c, board: 0.28, inset: 0.6 });
  m.push().turn(PI / 2);
  thai(m, {
    secs: [3.8, 5.6],
    tiers: pitch(3.8, 7.9, 12, 2),
    drop: 0.6,
    pal: 1,
    glass: 0x7a2a1c,
    board: 0.28,
    inset: 0.6,
    lite: true,
  });
  m.pop();
  m.ink(W, P.gilt).loft([[1.7, 11], [1.7, 12.6]], redent(1, 0.2)); // prettier-ignore
  prasat(m, { r: 1.75, y: 12.6, h: 10.5, n: 5, pal: 1 });
}
export const HALLS = [chakri, dusit, pavilions, audience, court, villa];
export { small, CUT, plain };
