// Sathorn Road, from the Naradhiwas crossing to Suan Phlu.
import { plan, grow, mid, frame, dec } from './both.js';
import { band, plate, len } from './masonry.js';
import { crown, parts, quiet, title } from './towers.js';
import { garden } from './life.js';
import { rnd, box, ccw } from '../../hero/util.js';
import { TALL } from './plan.js';

// ---- Empire Tower: three bodies of blue glass with bevelled corners, the middle one highest, stone piers at the ends ----
export function empire(t) {
  const glass = { ...quiet, parapet: 2.2, beacons: true };
  const p = parts(t, 'empire', [
    [7, 0, 40, 'em-podium', { program: 'garden', parapet: 1.2 }],
    [223, 40, 176, 'em-stone', glass],
    [251, 40, 183, 'em-glass', glass],
    [287, 40, 192, 'em-glass', glass],
    [134, 40, 201, 'em-stone', { ...glass, program: 'office' }],
    [130, 40, 222, 'em-glass', false],
    [192, 40, 214, 'em-stone', glass],
  ]);
  const top = p.P(130);
  t.mass(grow(top, 0.86), 222, 229, 'em-glass', { roof: { ...glass, program: 'office' } });
  t.flat(top, 221, 'roof-screed');
  t.solid((b) => {
    b.ink(0xc9d1d2, 33);
    for (const [id, y] of [[223, 176], [251, 183], [287, 192], [134, 201], [130, 222], [192, 214]]) band(b, ccw(p.P(id)), [[0, y - 1.2], [0.5, y - 1], [0.5, y + 0.1], [-0.5, y + 0.12]]); // prettier-ignore
  });
  crown(t, grow(top, 0.86), 229, { high: 7, color: 0xdfeaff, power: 3.4 });
  crown(t, top, 222, { high: 16, color: 0xcfe0ff, line: true });
  for (const [id, y] of [[223, 176], [251, 183], [287, 192], [134, 201]]) crown(t, p.P(id), y, { high: 9, color: 0xdfe8ff, power: 1.8 }); // prettier-ignore
  title(t, top, 335, 'EMPIRE TOWER', 214.5, 3);
  title(t, p.P(134), 155, 'EMPIRE TOWER', 194, 3);
}

// ---- Sathorn Square: two curved glass shells that hold a taller body, their upper edges cut on a slant ----
export function sathornSquare(t) {
  const p = parts(t, 'sathornSquare', [
    [133, 0, 181, 'sq-glass', { ...quiet, parapet: 2.5, beacons: true, program: 'office' }],
    [214, 0, 158, 'sq-shell', { ...quiet, parapet: 1.5, program: 'office' }],
    [497, 0, 166, 'sq-shell'],
    [496, 0, 166, 'sq-shell'],
    [411, 0, 160, 'sq-shell'],
    [493, 0, 156, 'sq-shell'],
    [485, 0, 152, 'sq-shell'],
    [395, 0, 148, 'sq-shell'],
    [489, 0, 148, 'sq-shell'],
    [506, 0, 156, 'sq-shell'],
  ]);
  t.solid((b) => {
    b.ink(0xdde4e6, 34);
    band(b, ccw(p.P(133)), [[0, 179.6], [0.4, 179.8], [0.4, 181.1], [-0.4, 181.12]]); // prettier-ignore
  });
  t.fine((k) => {
    const P = ccw(p.P(133));
    P.forEach(
      (q, i) =>
        len(q, P[(i + 1) % P.length]) > 4 &&
        k.wash(q, P[(i + 1) % P.length], 166.5, 14, { step: 5, out: 0.5, power: 1.1, color: 0xbfdcff }),
    );
  });
  crown(t, p.P(133), 181, { high: 12, color: 0xc4dcff, line: true });
  title(t, p.P(133), 65, 'SATHORN SQUARE', 172, 2.6);
}

// ---- Sathorn City Tower: white tile, set back three times towards the top ----
export function sathornCity(t) {
  const p = plan('sathornCity'),
    plain = { ...quiet, parapet: 1 };
  p.all.forEach((q) => {
    if (q.y1 < 40) return t.mass(q.P, q.y0, q.y1, 'em-podium', { roof: { program: 'garden', parapet: 1 } });
    const core = q.y0 === 0 && q.y1 === 94,
      up = q.y0 > 90;
    t.mass(q.P, q.y0, q.y1, core || up ? 'cy-white' : 'cy-pier', { seed: 0.31, roof: up && q.y1 > 104 ? { ...plain, program: 'office', beacons: true } : plain }); // prettier-ignore
  });
}

// ---- The Met: three towers in a row, each a core with one wing to the north and one shifted sideways to the south. Bare fins 2.4 m deep
// divide the flats and rise past the roofs; bridges with gardens tie the towers together every few storeys ----
export function met(t) {
  const F = frame(383.4, -2485.5, 0.3254),
    STEP = 4.49, // from fin to fin
    Y0 = 27,
    Y1 = 221,
    CROWN = 230.4,
    green = { program: 'none', parapet: 1.1, surface: 'si-deck', beacons: false };
  t.mass(plan('met').P(9), 0, Y0, 'met-foot', { roof: { ...quiet, parapet: 1.1, surface: 'si-deck' } });
  const wing = [];
  for (const c of [-27, 0, 27]) {
    t.mass(F.rect(c - 7.8, -6.7, c + 7.8, 6.7), Y0, Y1 - 0.3, 'met-side', { seed: 0.2, roof: { ...green, program: 'condo' } });
    // u0, u1, back, front, direction
    for (const [u0, back, front, d] of [
      [c - 14.1, 5.1, 12.7, 1],
      [c - 4.9, -5.1, -12.7, -1],
    ]) {
      const u1 = u0 + 4 * STEP + 0.9;
      wing.push({ u0, front, d });
      t.mass(F.rect(u0, Math.min(back, front), u1, Math.max(back, front)), Y0, Y1, 'met-side', { seed: 0.4 + c / 90, styles: { [d > 0 ? 2 : 0]: 'met-flat' }, roof: green }); // prettier-ignore
    }
  }
  t.solid((b) => {
    b.at(F.x, F.y, F.a, 0);
    for (const { u0, front, d } of wing) {
      b.ink(0xe2dacb, 33);
      for (let i = 0; i <= 4; i++) {
        const u = u0 + 0.45 + i * STEP;
        b.box(u, Y0, -(front + d * 1.2), 0.5, CROWN - Y0, 2.5).box(u, Y1, -(front - d * 3.8), 0.5, CROWN - Y1, 7.6);
      }
      // the light frame that joins the fins at the top
      b.box(u0 + 2 * STEP + 0.45, CROWN, -(front - d * 6.2), 4 * STEP + 0.9, 0.4, 1).box(u0 + 2 * STEP + 0.45, CROWN, -(front + d * 1.9), 4 * STEP + 0.9, 0.4, 0.7); // prettier-ignore
    }
  });
  // creepers on wires climb strips of the end walls from the pool deck to the roof, thick here, thin there
  t.solid((b) => {
    const r = rnd(2.7),
      n = t.near ? 13 : 1;
    b.at(F.x, F.y, F.a, 0);
    for (const { u0, front, d } of wing)
      for (const [u, s] of [[u0, -1], [u0 + 4 * STEP + 0.9, 1]]) // prettier-ignore
        for (let i = 0, h = (Y1 - Y0 - 6) / n; i < n; i++)
          b.ink(t.near ? r.pick([0x3f5a2e, 0x4a6634, 0x36502a, 0x55703c]) : 0x475f36, t.near ? 15 : 6)
            .box(u + s * 0.12, Y0 + 1 + i * h, -(front - d * (3.7 + (t.near ? r.in(-0.6, 0.6) : 0))), t.near ? r.in(0.2, 0.55) : 0.3, h * (t.near ? r.in(0.8, 1.02) : 1), t.near ? r.in(1.7, 3.4) : 2.7); // prettier-ignore
  });
  const gaps = [[-22, 5.1, -13, 12.7], [5, 5.1, 13.1, 12.7], [-13.1, -12.7, -5, -5.1], [14, -12.7, 22, -5.1]], // prettier-ignore
    levels = [49, 68, 87, 111, 130, 149, 173, 192];
  t.solid((b) => {
    b.at(F.x, F.y, F.a, 0).ink(0xcfc4b0, 33);
    for (const [u0, v0, u1, v1] of gaps)
      for (const y of levels) b.box((u0 + u1) / 2, y - 0.7, -(v0 + v1) / 2, u1 - u0, 0.8, v1 - v0 + 1.6);
  });
  t.fine((k) => {
    const r = rnd(4);
    // staggered balconies between the fins: slab, glass, a planter on some
    const balcony = k.prop(
      'met-balcony',
      (b) => {
        b.ink(0xc9bfae, k.H.clean).box(0, -0.18, 1.05, 3.99, 0.26, 2.1);
        b.ink(0xa9c0be, k.H.pane).box(0, 0.08, 2.05, 3.99, 1.05, 0.03);
        b.ink(0xded6c8, k.H.steel).box(0, 1.12, 2.05, 3.99, 0.05, 0.06);
      },
      { range: 420, max: 900, shade: 'box' },
    );
    for (const { u0, front, d } of wing)
      for (let f = 0; f < 58; f++)
        for (let i = 0; i < 4; i++) {
          if ((f + i * 2) % 4 > 1) continue;
          const [x, y] = F(u0 + 0.45 + (i + 0.5) * STEP, front),
            h = Y0 + ((f + 1) * (Y1 - Y0)) / 59;
          balcony(x, y, h, { a: d > 0 ? F.a + Math.PI : F.a });
          if (r.is(0.25))
            k.shrub(...F(u0 + 0.45 + (i + r.in(0.2, 0.8)) * STEP, front + d * 1.6), h + 0.1, r.in(0.7, 1.4), 0x4f7a35);
        }
    for (const [u0, v0, u1, v1] of gaps)
      for (const y of levels) {
        const m = (u0 + u1) / 2;
        k.flat(F.rect(u0, v0 - 0.7, u1, v1 + 0.7), y + 0.12, 'lawn');
        for (const v of [v0 - 0.7, v1 + 0.7]) k.fence([F(u0, v), F(u1, v)], y + 0.1, { glass: true });
        k.tree(...F(m + r.in(-2, 2), (v0 + v1) / 2 + r.in(-2, 2)), y + 0.1, r.in(4, 6.5));
        for (let i = 0; i < 4; i++) k.shrub(...F(r.in(u0 + 0.8, u1 - 0.8), r.in(v0, v1)), y + 0.1, r.in(1, 1.9), r.pick([0x4e7a34, 0x5f8a3c, 0x3f6b2a])); // prettier-ignore
        k.lamp(...F(m, (v0 + v1) / 2), y - 1.1, { size: 0.45, color: 0xffc880, power: 1.5 });
        k.glow(...F(m, (v0 + v1) / 2), 6, 0xffd9a0, 1.4, y + 0.15);
      }
    for (const c of [-27, 27]) k.beacon(...F(c, 0), CROWN, { size: 0.9, period: 1.9, phase: c > 0 ? 0.6 : 0 });
    k.poolDeck(...F(-52, 0), Y0 - 1, { L: 26, W: 11, a: F.a });
    garden(k, plan('met').P(9), Y0 - 1.05, [F.rect(-43, -14, 43, 14), F.rect(-67, -8, -37, 8)], { seed: 6, n: 18, people: 14 }); // prettier-ignore
  });
}

// ---- the round glass tower at the crossing, its two walls sweeping past the body in white bands ----
export function infinity(t) {
  const p = plan('infinity');
  for (const id of [327, 323])
    t.mass(p.P(id), 0, 20, 'pk-glass', { roof: { program: 'garden', parapet: 1, surface: 'si-stone' } });
  t.mass(p.P(168), 0, 134, 'in-glass', { smooth: 30, roof: { ...quiet, parapet: 1.2 } });
  t.mass(p.P(317), 134, 140, 'in-core', { roof: { ...quiet, program: 'office' } });
  crown(t, p.P(168), 134, { high: 12, color: 0xe4eeff, line: true });
  for (const id of [408, 507, 508])
    t.mass(p.P(id), 134, p.part(id).y1, 'in-glass', { smooth: 30, roof: { ...quiet, parapet: 0.2, beacons: true } });
}
export function wHotel(t) {
  const p = plan('wHotel');
  t.mass(p.P(189), 0, 20, 'dc-mall', { roof: { program: 'garden', parapet: 1, surface: 'si-deck' } });
  t.mass(p.P(155), 0, 100, 'wh-glass', { smooth: 32, roof: { ...quiet, parapet: 1, beacons: true, program: 'hotel' } });
  // the sail on its long side
  if (p.part(511)) t.mass(p.P(511), 100, 111, 'wh-glass', { smooth: 32, roof: { ...quiet, parapet: 0 } });
  t.fine((k) => {
    const [x, y] = mid(p.P(155));
    k.glow(x, y - 30, 16, 0xb08cff, 1.2);
  });
}
// ---- the neighbours ----
export function neighbours(t) {
  parts(t, 'sathornNakorn', plan('sathornNakorn').all.length ? [...ids('sathornNakorn')].map(([id, y1]) => [id, null, null, 'sn-tile', { program: y1 > 100 ? 'office' : 'none', parapet: 1.2, beacons: y1 > 100 }]) : []); // prettier-ignore
  parts(
    t,
    'sathornThani',
    ids('sathornThani').map(([id]) => [id, null, null, 'th-bands', { program: 'office' }]),
  );
  t.mass(plan('sathornThani').foot, 0, 9, 'p-shop', { roof: { program: 'office' } });
  // the terraced tower: curved bays on both long sides
  parts(t, 'terraced', ids('terraced').map(([id, y1]) => [id, null, null, y1 < 40 ? 'em-podium' : 'tr-glass', { program: y1 > 126 ? 'office' : y1 < 40 ? 'garden' : 'none', parapet: 1.1, beacons: y1 > 126 }]), { smooth: 30 }); // prettier-ignore
  parts(t, 'southSathorn', ids('southSathorn').map(([id, y1]) => [id, null, null, y1 < 30 ? 'p-grey' : y1 > 112 ? 'o-stone' : 'o-bands', { program: y1 > 105 ? 'office' : 'none', parapet: 1.1 }])); // prettier-ignore
  parts(t, 'asiaCentre', [[53, 0, 113, 'as-dark', { program: 'office', parapet: 3 }], [185, 0, 20, 'as-dark', { program: 'garden' }]]); // prettier-ignore
  title(t, plan('asiaCentre').P(53), 335, 'ASIA CENTRE', 104, 2);
  parts(t, 'cityTower', [[128, 0, 117, 'ho-cream', { program: 'office', parapet: 1.4 }], [142, 0, 57, 'o-blue', { program: 'office' }], [44, 0, 20, 'em-podium', { program: 'garden' }]]); // prettier-ignore
  parts(t, 'rajanakarn', [[82, 0, 130, 'pl-classic', { program: 'none', parapet: 1.1 }], [146, 130, 136, 'st-blank', { program: 'hotel', parapet: 1 }], [31, 0, 11, 'p-shop', { program: 'mall' }], [306, 0, 11, 'p-shop', { program: 'none' }]]); // prettier-ignore
  parts(t, 'empirePlace', ids('empirePlace').map(([id, y1]) => [id, null, null, y1 < 30 ? 'p-shop' : y1 > 165 ? 'st-blank' : 'pl-classic', { program: y1 < 30 ? 'garden' : 'none', parapet: 0.6 }])); // prettier-ignore
  parts(t, 'address', [[144, 0, 151, 'grid-white', { program: 'condo', parapet: 1.3 }], [473, 0, 110, 'c-dark', { program: 'none' }], [404, 0, 110, 'c-dark', { program: 'none' }]]); // prettier-ignore
  parts(
    t,
    'suanPhlu',
    ids('suanPhlu').map(([id]) => [id, null, null, 'c-cream', { program: 'condo' }]),
  );
  parts(t, 'sathornGardens', [[4, 0, 18, 'p-grey', { program: 'garden' }], [131, 0, 141, 'c-cream', { program: 'condo' }], [132, 0, 141, 'c-cream', { program: 'condo' }]]); // prettier-ignore
  // Supalai Icon: twin blades on one deck
  const P = dec(TALL[22]),
    b = box(P),
    f = frame(b.x, b.y, b.a);
  t.mass(P, 0, 24, 'met-foot', { roof: { program: 'garden', parapet: 1, surface: 'si-deck' } });
  t.mass(f.rect(-b.L * 0.44, -b.W * 0.2, -2, b.W * 0.2), 24, 203, 'c-frame', { roof: { program: 'condo', parapet: 3 } });
  t.mass(f.rect(2, -b.W * 0.2, b.L * 0.44, b.W * 0.2), 24, 203, 'c-frame', { roof: { program: 'condo', parapet: 3 } });
  t.mass(f.rect(-2.2, -b.W * 0.15, 2.2, b.W * 0.15), 24, 208, 'c-dark', { roof: { ...quiet, beacons: true } });
}
// part numbers of a building with their tops
export const ids = (name) => {
  const p = plan(name);
  return p.ids.map((id) => [id, p.part(id).y1]);
};
