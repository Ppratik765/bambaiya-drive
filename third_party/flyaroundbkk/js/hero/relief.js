// Real geometry on the walls close to the eye. The shader already draws slabs, fins, louvres and balconies at any distance on the same grid
// (gridOf in style.js); this puts solid copies in front of them, and adds what hangs on Bangkok's walls: condensers, cages, awnings, pipes, plants.
import { lin } from './style.js';
import { rnd } from './util.js';
const CAGE = [0xd8d6cc, 0x2c3b30, 0x4a2f22, 0x1d1f21, 0x7c8286, 0x9fb0a8].map(lin),
  CLOTH = [0xa8322a, 0x1f5c3a, 0x23497a, 0xc98a2b, 0x7a2f4a, 0x3a3a3c, 0xd2662a].map(lin),
  TIN = [0x8f9698, 0x4d7a8c, 0x8a4a34, 0x5f7d63, 0xa8a9a4].map(lin),
  PIPE = lin(0xc9c8c0);
// the shader's own random numbers, so that both agree on which bays are walled up
const fract = (x) => x - Math.floor(x);
export const h21 = (x, y) => {
  let a = fract(x * 0.1031),
    b = fract(y * 0.1031),
    c = a;
  const d = a * (b + 33.33) + b * (c + 33.33) + c * (a + 33.33);
  a += d;
  b += d;
  c += d;
  return fract((a + b) * c);
};
// strip: { P: plan points, cum: distances along them, L, y0, H, s: style, g: grid, seed, tint }
export function along(st, u) {
  const { P, cum } = st;
  let i = 1;
  while (i < P.length - 1 && cum[i] < u) i++;
  const a = P[i - 1],
    b = P[i],
    l = cum[i] - cum[i - 1] || 1,
    t = (u - cum[i - 1]) / l,
    dx = (b[0] - a[0]) / l,
    dy = (b[1] - a[1]) / l;
  return { x: a[0] + (b[0] - a[0]) * t, y: a[1] + (b[1] - a[1]) * t, yaw: Math.atan2(dy, dx), nx: dy, ny: -dx };
}
export function reliefOf(field, st) {
  const { s, g, L, H, y0, cum } = st,
    r = s.relief,
    flat = st.P.length === 2;
  if (L < 0.8 || H < 1.6) return;
  const chunk = 36,
    nc = flat ? Math.max(1, Math.round(L / chunk)) : Math.max(1, Math.round(L / 20)),
    perF = 10,
    nr = Math.max(1, Math.ceil(g.ny / perF));
  for (let c = 0; c < nc; c++)
    for (let q = 0; q < nr; q++) {
      const i0 = Math.round((c * g.nx) / nc),
        i1 = Math.round(((c + 1) * g.nx) / nc),
        j0 = q * perF,
        j1 = Math.min(g.ny, (q + 1) * perF),
        u0 = c ? g.cor + i0 * g.bw : 0,
        u1 = c === nc - 1 ? L : g.cor + i1 * g.bw,
        lo = q ? y0 + g.gnd + j0 * g.fh : y0,
        hi = q === nr - 1 ? y0 + H : y0 + g.gnd + j1 * g.fh,
        m = along(st, (u0 + u1) / 2),
        rad = Math.hypot(u1 - u0, hi - lo) / 2 + 1;
      field.site({
        x: m.x,
        y: m.y,
        h: (lo + hi) / 2,
        r: rad,
        n: [m.nx, m.ny],
        slack: flat ? 1 : rad,
        make: (put) => fill(put, st, i0, i1, j0, j1, u0, u1, q === 0, q === nr - 1, rnd(st.seed * 91 + c * 7.3 + q * 3.1)),
      });
    }
  // a length of something horizontal, broken where the wall turns
  function run(put, name, a, b, h, high, out, col) {
    let i = 1;
    while (i < cum.length - 1 && cum[i] <= a + 1e-3) i++;
    for (let u = a; u < b - 1e-3;) {
      const e = Math.min(b, cum[i] ?? b),
        p = along(st, (u + e) / 2);
      put(name, p.x, p.y, h, p.yaw, e - u + (flat ? 0 : out * 0.12), high, out, col);
      u = e;
      i++;
    }
  }
  function fill(put, st, i0, i1, j0, j1, u0, u1, first, last, R) {
    const wall = lin(s.wall).map((c, i) => Math.min(0.95, c * st.tint[i] * 2 * (1 - 0.22 * s.dirt))),
      trim = lin(s.trim),
      base = y0 + g.gnd,
      out = Math.max(s.slab[1], s.balcony),
      own = g.blank ? null : trim,
      floorH = (j) => base + j * g.fh;
    if (s.slab[0] > 0 && out > 0.02 && !g.blank)
      for (let j = j0; j < j1; j++)
        run(
          put,
          'bar',
          Math.max(u0, s.balcony ? g.cor : 0),
          Math.min(u1, s.balcony ? L - g.cor : L),
          floorH(j),
          s.slab[0],
          out,
          s.spandrel === 'trim' || s.mat === 'glass' ? trim : wall,
        );
    if (own && s.louvres[2] > 0) {
      const n = s.louvres[0],
        per = g.fh / n;
      for (let j = j0; j < j1; j++)
        for (let k = 0; k < n; k++) run(put, 'barM', u0, u1, floorH(j) + per * (k + 0.5), s.louvres[1], s.louvres[2], trim);
    }
    if (own && s.fins[2] > 0) {
      const bot = floorH(j0),
        high = floorH(j1) - bot;
      for (let i = Math.ceil(i0 / s.fins[0]) * s.fins[0]; i <= i1 && i <= g.nx + 0.01; i += s.fins[0]) {
        if (i === i1 && i1 < g.nx) break;
        const p = along(st, g.cor + i * g.bw);
        put('barM', p.x, p.y, bot, p.yaw, s.fins[1], high, s.fins[2], trim);
      }
    }
    if (g.blank) {
      if (r.drain && first && R.is(r.drain)) {
        const p = along(st, u0 + (u1 - u0) * R.in(0.2, 0.8));
        put('drain', p.x, p.y, y0, p.yaw, 1, H - 0.4, 1, PIPE);
      }
      return;
    }
    const cage = CAGE[Math.floor(R() * CAGE.length)],
      solidBay = (i, j) =>
        s.pattern === 'alternate'
          ? i % 2 === 1
          : s.pattern === 'random'
            ? h21(i + st.seed * 77, j + st.seed * 77) < s.p
            : s.pattern === 'strips'
              ? h21(i, st.seed * 77) < s.p
              : s.pattern !== 'grid',
      w = g.bw - 2 * s.side,
      wh = g.fh - s.sill - s.head;
    for (let j = j0; j < j1; j++)
      for (let i = i0; i < i1; i++) {
        const p = along(st, g.cor + (i + 0.5) * g.bw),
          h = floorH(j),
          at = (name, du, dh, sx = 1, sy = 1, sz = 1, col = wall, dz = 0) =>
            put(
              name,
              p.x + Math.cos(p.yaw) * du + p.nx * dz,
              p.y + Math.sin(p.yaw) * du + p.ny * dz,
              h + dh,
              p.yaw,
              sx,
              sy,
              sz,
              col,
              R(),
            );
        if (s.balcony > 0) {
          if (s.rail !== 'none')
            at(
              s.rail === 'glass' ? 'railGlass' : s.rail === 'bars' ? 'railBars' : 'railSolid',
              0,
              s.slab[0],
              g.bw - 0.06,
              s.railH,
              s.balcony,
              s.rail === 'solid' || s.rail === 'block' ? wall : trim,
            );
          if (r.plants && R.is(r.plants))
            at(R.is(0.5) ? 'planter' : 'pot', R.in(-0.3, 0.3) * g.bw, s.slab[0], 1, 1, 1, wall, s.balcony - 0.5);
          if (r.laundry && R.is(r.laundry)) at('laundry', R.in(-0.2, 0.2) * g.bw, s.slab[0] + 1.75);
          if (r.ac && R.is(r.ac)) at('acu', (R.is(0.5) ? -0.5 : 0.5) * (g.bw - 1.1), s.slab[0] + 0.36);
          continue;
        }
        if (solidBay(i, j) || w < 0.3) continue;
        const caged = r.cage && R.is(r.cage);
        if (caged) at('cage', 0, s.sill - 0.05, w + 0.08, wh + 0.1, R.in(0.28, 0.5), cage);
        else if (s.recess > 0.07 && r.sill !== 0 && !s.fins[2] && s.sill > 0.2)
          at('sill', 0, s.sill - 0.07, w + 0.14, 0.07, 0.08);
        if (r.hood && R.is(r.hood)) at('eave', 0, g.fh - s.head + 0.28, w + 0.5, 0.7, 0.55, TIN[Math.floor(st.seed * 50) % 5]);
        if (r.shade && R.is(r.shade)) at('awning', 0, g.fh - s.head + 0.1, w + 0.2, 1, 0.8, CLOTH[Math.floor(st.seed * 90) % 7]);
        if (r.ac && s.sill > 0.35 && R.is(r.ac))
          at(
            'acu',
            (R.is(0.5) ? -1 : 1) * Math.max(0, g.bw / 2 - 0.6) * R.in(0.4, 1),
            caged ? -0.05 : s.sill - 0.8,
            1,
            1,
            1,
            wall,
          );
        if (r.plants && !caged && R.is(r.plants * 0.4)) at('planter', 0, s.sill - 0.24, Math.min(w, 1.3));
        if (r.dish && R.is(r.dish)) at('dish', g.bw * 0.4, g.fh * 0.6);
      }
    if (r.drain && first && R.is(r.drain)) {
      const p = along(st, R.is(0.5) ? Math.min(0.18, L * 0.1) : L - Math.min(0.18, L * 0.1));
      put('drain', p.x, p.y, y0, p.yaw, 1, H - 0.4, 1, PIPE);
    }
    if (!first || !g.gnd || s.street === 'none') return;
    // the street storey: lips round the shop signs, awnings, canopies
    const n = Math.max(1, Math.floor((L - 2 * g.cor) / s.streetBay + 0.5)),
      b = (L - 2 * g.cor) / n,
      shop = s.street === 'shop' || s.street === 'mixed' || s.street === 'shutter' || s.street === 'arcade';
    for (let i = 0; i < n; i++) {
      const u = g.cor + (i + 0.5) * b;
      if (u < u0 || u >= u1) continue;
      const p = along(st, u),
        hd = Math.min(1.15, g.gnd * 0.3);
      if (shop) {
        put('sill', p.x, p.y, y0 + g.gnd - 0.14, p.yaw, b - 0.1, 0.06, 0.16, trim);
        put('sill', p.x, p.y, y0 + g.gnd - hd + 0.05, p.yaw, b - 0.1, 0.05, 0.16, trim);
        if (r.awning && R.is(r.awning))
          put('awning', p.x, p.y, y0 + g.gnd - hd, p.yaw, b - 0.2, 1, R.in(1.1, 1.9), CLOTH[Math.floor(R() * 7)], R());
        else if (r.eave && R.is(r.eave))
          put('eave', p.x, p.y, y0 + g.gnd - hd * 0.9, p.yaw, b, 1, R.in(1.2, 2.2), TIN[Math.floor(R() * 5)], R());
        if (r.lamps && R.is(r.lamps))
          for (const d of [-0.25, 0.25])
            put('lampArm', p.x + Math.cos(p.yaw) * d * b, p.y + Math.sin(p.yaw) * d * b, y0 + g.gnd - 0.05, p.yaw, 1, 1, 1);
      } else if (s.street === 'lobby' && r.canopy && i === Math.floor(n / 2))
        put('canopy', p.x, p.y, y0 + g.gnd - 0.7, p.yaw, Math.min(b * 1.6, 9), 0.35, r.canopy, trim);
      else if (s.street === 'blank' && R.is(0.4))
        put('louvre', p.x, p.y, y0 + 0.4, p.yaw, Math.min(b * 0.6, 2.4), 1.8, 0.25, trim);
    }
  }
}
