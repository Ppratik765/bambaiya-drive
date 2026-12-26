// The towers round Lumphini Park: Dusit Central Park, One Bangkok, Thai Wah, Q House, Sukhothai.
import { plan, grow, mid, frame, dec } from './both.js';
import { band, len, plate, along, ribbon } from './masonry.js';
import { crown, parts, quiet, title } from './towers.js';
import { garden, GREENS } from './life.js';
import { box, ccw, circle, inset, insideP, edgeDist, rnd, cut } from '../../hero/util.js';
import { TALL } from './plan.js';

// ---- Dusit Central Park: offices, flats and the new hotel with its golden spire, on a mall whose roof is a hill of gardens ----
export function dusit(t) {
  const M = ccw(plan('centralPark').foot),
    [mx, my] = mid(M);
  t.mass(M, 0, 14, 'dc-mall', { roof: { ...quiet, parapet: 0.4, surface: 'si-lawn' } });
  // garden terraces climb away from the park
  const park = Math.atan2(1200 + my + 420, 1500 - mx),
    [cx, cy] = [Math.cos(park), Math.sin(park)];
  let H = 14,
    summit = M;
  const levels = [[M, H]];
  for (let i = 1; i <= 4; i++) {
    const s = M.map(([x, y]) => x * cx + y * cy),
      hi = Math.max(...s),
      lo = Math.min(...s),
      P = cut(inset(M, i * 1.2), -cx, -cy, -(hi - (hi - lo) * i * 0.14));
    summit = ccw(P);
    levels.push([summit, H + 5.5]);
    t.mass(P, H, H + 5.5, 'dc-mall', { roof: { ...quiet, parapet: 0.4, surface: 'si-lawn' }, relief: false });
    H += 5.5;
    t.fine((k) => {
      const r = rnd(i * 3.3);
      along(ccw(P), 5.5, (x, y, a) => {
        const [u, v] = [x - Math.sin(a) * -2.6, y + Math.cos(a) * -2.6];
        if (r.is(0.55)) k.tree(u, v, H - 6 + 0.3, r.in(3, 6.5));
        k.shrub(x - Math.sin(a) * -1.2, y + Math.cos(a) * -1.2, H - 5.8, r.in(0.9, 1.7), r.pick([0x4e7a34, 0x5f8a3c, 0x3f6b2a]));
      }, true); // prettier-ignore
    });
  }
  t.fine((k) => {
    // the hill itself: winding paths, groves, a pond that looks over the park
    const r = rnd(4.4),
      b = box(M),
      f = frame(b.x, b.y, b.a),
      top = H - 0.35,
      on = (x, y, d) => insideP(summit, x, y) && edgeDist(summit, x, y) > d;
    for (const [q, w] of [
      [0.16, 3.2],
      [-0.2, 2.4],
    ]) {
      // prettier-ignore
      const path = Array.from({ length: 25 }, (_, i) => f((i / 24 - 0.5) * b.L * 0.74, b.W * (q + 0.1 * Math.sin(i * 0.8 + q * 9)))).filter((p) => on(...p, w / 2 + 1));
      if (path.length < 2) continue;
      k.flat(ribbon(path, w), top + 0.05, 'si-stone');
      along(path, 9, (x, y, a, i) =>
        k.lamp(x - Math.sin(a) * 2, y + Math.cos(a) * 2, top + 1.1, { size: 0.24, color: 0xffd49a, power: 1.5 }),
      );
    }
    const pond = mid(summit);
    k.flat(
      circle(pond[0], pond[1], 7.5, 28).map(([x, y], i) => [x + Math.cos(i * 0.9) * 0.8, y + Math.sin(i * 0.7) * 0.8]),
      top + 0.06,
      'si-pond',
    );
    // groves on every level, on whatever the next one leaves open
    levels.forEach(([P, y], l) => {
      const next = levels[l + 1]?.[0],
        peak = !next;
      for (let i = 0; i < 300; i++) {
        const [x, y0] = f(r.in(-0.5, 0.5) * b.L, r.in(-0.5, 0.5) * b.W);
        if (!insideP(P, x, y0) || edgeDist(P, x, y0) < 1.5 || (next && (insideP(next, x, y0) || edgeDist(next, x, y0) < 1.2)))
          continue;
        if (peak && Math.hypot(x - pond[0], y0 - pond[1]) < 9) continue;
        i % 3 ? k.tree(x, y0, y - 0.35, r.in(5, 11)) : k.shrub(x, y0, y - 0.35, r.in(1, 2.4), r.pick(GREENS));
      }
    });
    k.glow(mx, my, 60, 0xffd9a8, 0.7, H);
  });
  // offices: a glass slab with gilt fins, cut back at the head
  const O = ccw(plan('parkOffices').foot),
    o = box(O),
    of = frame(o.x, o.y, o.a);
  t.mass(O, 0, 30, 'dc-mall', { roof: { program: 'garden', parapet: 1 } });
  t.mass(grow(O, 0.9), 30, 188, 'dc-office', { roof: { ...quiet, parapet: 1.2 } });
  t.mass(of.rect(-o.L * 0.41, -o.W * 0.41, o.L * 0.3, o.W * 0.41), 188, 203, 'dc-office', {
    roof: { program: 'office', parapet: 3, beacons: true },
  });
  // flats: two slim halves with a dark joint, 299 m
  const D = box(plan('dusitResidences').foot),
    df = frame(D.x, D.y, D.a),
    [L, W] = [D.L * 0.3, D.W * 0.36];
  t.mass(plan('dusitResidences').foot, 0, 26, 'dc-mall', { roof: { program: 'garden', parapet: 1, surface: 'si-deck' } });
  const side = { 1: 'dc-slim', 3: 'dc-slim' };
  t.mass(df.rect(-L, -W, -2.5, W), 26, 291, 'dc-flat', { styles: side, roof: { ...quiet, parapet: 2, beacons: true } });
  t.mass(df.rect(2.5, -W, L, W), 26, 299, 'dc-flat', { styles: side, roof: { ...quiet, parapet: 2, beacons: true } });
  t.mass(df.rect(-2.6, -W + 2.5, 2.6, W - 2.5), 26, 294, 'in-core', { roof: { ...quiet } });
  t.solid((b) => {
    // open frames as a crown
    b.ink(0xd8c49a, 34);
    for (const [u, y] of [[-L, 291], [2.5, 299]]) for (const [w, d] of [[-W, 1], [W, -1]]) b.at(...df(u + (L - 2.5) / 2, w + d * 0.4), df.a, y - 0.2).box(0, 3.4, 0, L - 2.5, 0.9, 0.8).box(-(L - 2.5) / 2 + 0.5, 0, 0, 1, 3.6, 0.8).box((L - 2.5) / 2 - 0.5, 0, 0, 1, 3.6, 0.8); // prettier-ignore
  });
  crown(t, df.rect(-L, -W, L, W), 291, { high: 16, color: 0xffcf8c });
  // hotel: framed rooms in pale gold that all look to the park; the spire of the old house on top
  const T = ccw(plan('dusitHotel').foot),
    h = box(T),
    hf = frame(h.x, h.y, h.a);
  t.mass(T, 0, 24, 'dc-mall', { roof: { ...quiet, parapet: 1, surface: 'si-stone' } });
  t.mass(hf.rect(-h.L * 0.44, -h.W * 0.3, h.L * 0.44, h.W * 0.3), 24, 148, 'dc-hotel', {
    roof: { program: 'hotel', parapet: 1.2 },
  });
  t.mass(hf.rect(-h.L * 0.3, -h.W * 0.24, h.L * 0.3, h.W * 0.24), 148, 160, 'dc-hotel', { roof: { ...quiet, parapet: 1 } });
  t.solid((b) => {
    const n = t.near ? 12 : 6;
    b.at(h.x, h.y, h.a, 160).ink(0xd8a44a, 32);
    b.loft([[5.2, 0], [4.8, 1.2], [3.4, 1.6], [3.2, 3.6], [2.4, 4], [2.2, 6.4], [1.5, 6.8], [1.3, 9.6], [0.8, 10], [0.6, 14], [0.25, 15], [0.12, 23], [0.02, 25]], n); // prettier-ignore
  });
  t.fine((k) => {
    k.beacon(h.x, h.y, 185, { size: 0.7, period: 1.9 });
    garden(k, T, 23, [hf.rect(-h.L * 0.44, -h.W * 0.3, h.L * 0.44, h.W * 0.3)], { seed: 9, n: 12, people: 10, edge: 1.4 });
    garden(k, O, 29, [grow(O, 0.9)], { seed: 11, n: 10, people: 6, edge: 0.6 });
  });
  crown(t, hf.rect(-h.L * 0.3, -h.W * 0.24, h.L * 0.3, h.W * 0.24), 160, { high: 12, color: 0xffc878, power: 3 });
  title(t, hf.rect(-h.L * 0.3, -h.W * 0.24, h.L * 0.3, h.W * 0.24), 60, 'DUSIT THANI', 151, 4, { color: 0xffdc9a });
}

// ---- One Bangkok ----
export function oneBangkok(t) {
  const green = { program: 'garden', parapet: 1.1, surface: 'si-stone' },
    shape = (P, k = 1, l = k) => {
      const b = box(P),
        f = frame(b.x, b.y, b.a);
      return { b, f, R: f.rect((-b.L / 2) * k, (-b.W / 2) * l, (b.L / 2) * k, (b.W / 2) * l) };
    };
  for (const [n, y] of [['post1928', 27], ['storeys', 27], ['parade', 38], ['forum', 24]]) t.mass(plan(n).foot, 0, y, 'ob-base', { smooth: 30, roof: { ...green, program: 'none', beacons: false } }); // prettier-ignore
  const post = plan('post1928');
  // hotel and flats, two leaves of different height
  {
    const { b, f } = shape(post.P(32)),
      [u, v] = [b.L * 0.42, b.W * 0.4];
    t.mass(f.rect(-u, -v, -1.6, v), 27, 206, 'ob-hotel', { roof: { program: 'hotel', parapet: 2, beacons: true } });
    t.mass(f.rect(1.6, -v, u, v), 27, 216, 'ob-hotel', { roof: { ...quiet, parapet: 2, beacons: true } });
    t.mass(f.rect(-1.7, -v + 2.4, 1.7, v - 2.4), 27, 203, 'in-core', { roof: quiet });
  }
  t.mass(post.P(112), 27, 114, 'ob-andaz', { roof: { program: 'hotel', parapet: 1.4 } });
  crownTower(t, shape(post.P(8), 0.9, 0.82), 27, 167, 'ob-b', 0.5);
  terraces(t, shape(plan('tower4').foot, 0.86, 0.82), 27, 214);
  sails(t, shape(plan('tower3').foot, 0.78, 0.8), 38, 243);
  crownTower(t, shape(plan('tower2').foot, 0.6, 0.86), 38, 196, 'ob-c', 0.5);
  t.mass(plan('onePower').foot, 0, 58, 'ob-c', { roof: { program: 'office', parapet: 1.4 } });
  for (const n of ['storeysW', 'storeysE']) t.mass(plan(n).foot, 27, 40, 'ob-c', { roof: green });
  title(t, shape(plan('tower3').foot, 0.78, 0.8).R, 10, 'ONE BANGKOK', 232, 4);
  t.fine((k) => {
    // trees in rows along the edge of the podiums, gardens between the towers
    for (const [n, y] of [['post1928', 26], ['storeys', 26], ['parade', 37]]) along(inset(ccw(plan(n).foot), 3.4), 8, (x, y0, a, i) => i % 5 < 4 && k.tree(x, y0, y, 3.6 + (i % 3)), true); // prettier-ignore
    const up = [post.P(32), post.P(112), post.P(8), plan('tower4').foot, plan('tower3').foot, plan('tower2').foot, plan('storeysW').foot, plan('storeysE').foot, plan('onePower').foot].map(ccw); // prettier-ignore
    [['post1928', 27, 26], ['storeys', 27, 20], ['parade', 38, 32], ['forum', 24, 14]].forEach(([n, y, m], i) => garden(k, plan(n).foot, y - 1.1, up, { seed: i + 2, n: m, people: m, edge: 6.5 })); // prettier-ignore
  });
}
// Tower 3: two sails of glass, back to back and set off from each other. Each bellies out in plan, its free edge bends in towards the head,
// as the sails of a junk do. Battens cross them every few storeys. The roof between is a shaded garden.
function sails(t, { b, f }, y0, y1) {
  const [L, W] = [b.L / 2, b.W / 2],
    n = t.near ? 9 : 5,
    m = t.near ? 11 : 6;
  for (const [s, top] of [
    [1, y1],
    [-1, y1 - 22],
  ]) {
    // the outline at height q (0..1): straight back wall, bellied front
    const slice = (q) => {
      const free = L * (0.98 - 0.46 * q ** 2.3),
        fix = -L * (0.9 - 0.06 * q),
        P = [[fix, 0.4], [free, 0.4]]; // prettier-ignore
      for (let i = 0; i <= n; i++) {
        const w = i / n;
        P.push([free + (fix - free) * w, W * (0.62 + 0.36 * Math.sin(Math.PI * (0.12 + 0.8 * w)) - 0.1 * q)]);
      }
      return P.map(([u, v]) => f(u * s, v * s)); // half a turn for the second one
    };
    const S = Array.from({ length: m }, (_, i) => ({ y: y0 + ((top - y0) * i) / (m - 1), pts: slice(i / (m - 1)) }));
    t.shell(S, 'ob-b', { smooth: 34, seed: 0.3 + s * 0.05, roof: { program: 'none', parapet: 0.4, surface: 'si-lawn', beacons: s > 0 } }); // prettier-ignore
    t.solid((g) => {
      g.ink(0xd9ddda, t.near ? 33 : 3);
      // rim that runs over the head and stands above the garden, lower at the free edge
      const P = ccw(slice(1));
      band(g, P, [[0.1, top - 1], [0.7, top - 0.6], [0.7, top + 4.6], [0, top + 4.6], [-0.2, top]]); // prettier-ignore
      if (!t.near) return;
      for (let y = y0 + 23; y < top - 6; y += 23) band(g, ccw(slice((y - y0) / (top - y0))), [[-0.1, y - 0.55], [0.62, y - 0.3], [0.62, y + 0.3], [-0.1, y + 0.55]]); // prettier-ignore
      // shading beams over the garden
      const [a, e] = [P.map((p) => f.back(...p)[0]), P.map((p) => f.back(...p)[1])],
        [u0, u1, v0, v1] = [Math.min(...a), Math.max(...a), Math.min(...e), Math.max(...e)];
      for (let u = u0 + 3; u < u1 - 2; u += 3.2)
        g.at(...f(u, (v0 + v1) / 2), f.a, top + 4).box(0, 0, 0, 0.3, 0.5, (v1 - v0) * 0.82);
    });
    t.fine((k) => {
      const r = rnd(3 + s),
        P = slice(1);
      for (let i = 0; i < 26; i++) {
        const [u, v] = [r.in(-0.8, 0.5) * L * s, r.in(0.1, 0.8) * W * s];
        if (insideP(P, ...f(u, v)) && edgeDist(P, ...f(u, v)) > 1.6)
          i % 2 ? k.tree(...f(u, v), top - 0.4, r.in(2.6, 4)) : k.shrub(...f(u, v), top - 0.4, r.in(0.9, 1.7), r.pick(GREENS));
      }
      const Q = ccw(P);
      Q.forEach((p, i) => len(p, Q[(i + 1) % Q.length]) > 4 && k.wash(p, Q[(i + 1) % Q.length], top - 14, 18, { step: 5, out: 0.9, power: 0.7, color: 0xffe2b8 })); // prettier-ignore
    });
  }
}
// Tower 4: upright ribs over every storey, and gardens cut into its corners at three heights; the head steps back behind a glass lounge
function terraces(t, { b, f }, y0, y1) {
  const [L, W] = [b.L / 2, b.W / 2],
    c = Math.min(L, W) * 0.52,
    whole = [[-L, -W], [L, -W], [L, W], [-L, W]], // prettier-ignore
    // the outline without some of its corners
    less = (...gone) =>
      whole.flatMap(([u, v], i) => {
        if (!gone.includes(i)) return [[u, v]];
        const [a, d] = [[u - Math.sign(u) * c, v], [u, v - Math.sign(v) * c]], // prettier-ignore
          e = [u - Math.sign(u) * c, v - Math.sign(v) * c];
        return i % 2 ? [a, e, d] : [d, e, a];
      }),
    tiers = [
      [y0, 72, []],
      [72, 86, [1]],
      [86, 122, []],
      [122, 136, [3, 1]],
      [136, 168, []],
      [168, 182, [0, 2]],
      [182, y1 - 14, [0]],
    ],
    roof = { program: 'none', parapet: 1, surface: 'si-lawn', beacons: false };
  for (const [a, e, gone] of tiers) {
    const P = ccw(f.all(less(...gone)));
    t.mass(P, a, e, 'ob-a', { seed: 0.31, up: a > y0, roof });
    if (gone.length) {
      t.solid((s) => (s.ink(0xe2ddd0, t.near ? 33 : 3), plate(s, f.all(whole), e, true)));
      t.fine((k) => {
        const r = rnd(a);
        for (const i of gone) {
          const [u, v] = [whole[i][0] - (Math.sign(whole[i][0]) * c) / 2, whole[i][1] - (Math.sign(whole[i][1]) * c) / 2],
            [su, sv] = [Math.sign(u), Math.sign(v)];
          for (let j = 0; j < 7; j++) k.tree(...f(u + r.in(-0.32, 0.36) * c * su, v + r.in(-0.32, 0.36) * c * sv), a - 0.8, r.in(3.4, 7)); // prettier-ignore
          for (let j = 0; j < 12; j++) k.shrub(...f(u + (j % 2 ? 0.42 * c * su : r.in(-0.4, 0.4) * c), v + (j % 2 ? r.in(-0.4, 0.4) * c : 0.42 * c * sv)), a - 0.6, r.in(0.9, 1.6), r.pick(GREENS)); // prettier-ignore
          k.glow(...f(u, v), c * 0.8, 0xffd29a, 1.6, a + 0.1);
          k.solid((s) => s.at(...f(whole[i][0] - su * 0.7, whole[i][1] - sv * 0.7), f.a, a).ink(0xe2ddd0, 33).box(0, 0, 0, 1, e - a, 1)); // prettier-ignore
        }
      });
    }
  }
  // glass lounge and its open deck, under a thin roof on posts
  t.mass(f.rect(-L + 5, -W + 5, L - 5, W - 5), y1 - 15, y1 - 5, 'ob-base', { up: true, relief: false, roof: { program: 'office', parapet: 1, beacons: true } }); // prettier-ignore
  t.solid((s) => {
    const R = ccw(f.all(whole));
    s.ink(0xe2ddd0, t.near ? 34 : 3);
    band(s, R, [[0, y1 - 1.1], [0.3, y1 - 1.1], [0.3, y1], [-3.4, y1], [-3.4, y1 - 0.7], [0, y1 - 1.1]]); // prettier-ignore
    along(R, t.near ? 6 : 16, (x, y, a) => s.at(x, y, a, y1 - 14.2).box(0, 0, 0.5, 0.5, 13.4, 0.9), true);
  });
}
// an office tower in two halves: one stops short, the other ends in a slanted glass screen that is lit from inside
function crownTower(t, { b, f }, y0, y1, style, split) {
  const [L, W] = [(b.L / 2) * 0.86, (b.W / 2) * 0.84],
    u = -L + 2 * L * split,
    c = (y1 - y0) * 0.09;
  t.mass(f.rect(-L, -W, u, W), y0, y1 - c * 1.6, style, { roof: { program: 'office', parapet: 1.4 }, seed: 0.3 });
  t.mass(f.rect(u, -W + 1.2, L, W - 1.2), y0, y1 - c * 0.55, style, {
    roof: { program: 'office', parapet: 0.8, beacons: true },
    seed: 0.3,
  });
  const P = ccw(f.rect(u, -W + 1.2, L, W - 1.2)),
    lo = y1 - c * 0.55,
    tops = P.map((p) => (f.back(p[0], p[1])[0] > (u + L) / 2 ? y1 : lo + 1.2));
  t.fine((k) => {
    k.wallTo([...P, P[0]], lo, [...tops, tops[0]], style, { up: true, seed: 0.3 });
    P.forEach((p, i) => k.wash(p, P[(i + 1) % 4], lo + 0.3, c * 0.7, { step: 5, out: -0.4, power: 0.8, color: 0xffe0b0 }));
  });
  t.far((s) => {
    s.at(...f((u + L) / 2 + (L - u) * 0.25, 0), f.a, lo - 1)
      .ink(0x6c8490, 2)
      .box(0, 0, 0, (L - u) / 2, c * 0.45, 2 * W - 2.4);
  });
}

// ---- Q House Lumpini: glass with darker sunk corners, and a frame of posts held clear of the top ----
export function qHouse(t) {
  const p = plan('qLumpini');
  t.mass(p.P(21), 0, 24, 'dc-mall', { roof: { program: 'garden', parapet: 1 } });
  t.mass(p.P(197), 0, 28, 'dc-mall', { smooth: 34, roof: { program: 'none', parapet: 1 } });
  t.mass(grow(p.P(28), 0.985), 0, 138, 'qh-glass', { roof: { ...quiet, parapet: 0.8 } });
  for (const id of [320, 321, 324, 328]) t.mass(p.P(id), 0, 140, 'qh-corner', { roof: { ...quiet, parapet: 0.3 } });
  t.mass(p.P(30), 137, 146, 'in-core', { roof: { program: 'office', parapet: 1 } });
  t.solid((b) => {
    b.ink(0xe6ece9, 34);
    for (const q of p.all) if (q.y1 > 149) post(b, q.P, 98, 152);
    const R = ccw(outer(p.P(28)));
    band(b, R, [[0.2, 150.6], [0.2, 152.4], [-1.4, 152.4], [-1.4, 150.6], [0.2, 150.6]]); // prettier-ignore
  });
  crown(t, p.P(28), 138, { high: 16, color: 0xd4ecff });
  title(t, p.P(28), 340, 'Q.HOUSE LUMPINI', 130, 2.8);
  t.fine((k) => p.P(28).forEach(([x, y], i) => i % 3 === 0 && k.beacon(x, y, 152.4, { size: 0.7 })));
}
const post = (b, P, y0, y1) => band(b, ccw(P), [[0, y0], [0, y1]]); // prettier-ignore
const outer = (P) => {
  const b = box(P);
  return frame(b.x, b.y, b.a).rect(-b.L / 2, -b.W / 2, b.L / 2, b.W / 2);
};

// ---- Thai Wah II: a 60-storey slab only a room deep on each side, with a window for the wind cut through it near the top ----
export function thaiWah(t) {
  const p = plan('thaiWah2'),
    B = box(p.P(283)),
    C = box(p.P(284)),
    a = Math.atan2(C.y - B.y, C.x - B.x),
    f = frame((B.x + C.x) / 2, (B.y + C.y) / 2, a),
    all = [...p.P(283), ...p.P(284)].map(([x, y]) => f.back(x, y)),
    [u0, u1] = [Math.min(...all.map((q) => q[0])), Math.max(...all.map((q) => q[0]))],
    [v0, v1] = [Math.min(...all.map((q) => q[1])), Math.max(...all.map((q) => q[1]))],
    s = { 1: 'tw-end', 3: 'tw-end' },
    // the hole
    [g0, g1] = [-(u1 - u0) * 0.155, (u1 - u0) * 0.155],
    slab = (a0, a1, y0, y1, o) => t.mass(f.rect(a0, v0, a1, v1), y0, y1, 'tw-slab', { styles: s, seed: 0.37, roof: false, ...o });
  t.mass(p.P(224), 0, 30.8, 'th-bands', { roof: { program: 'garden', parapet: 1 } });
  for (const id of p.ids) {
    const q = p.part(id),
      b = box(q.P);
    if (q.y1 > 40 && q.y1 < 70 && b.L * b.W > 200)
      t.mass(q.P, Math.min(q.y0, 30), q.y1, 'tw-slab', { roof: { program: 'office', parapet: 1 } });
  }
  slab(u0, u1, 0, 155.6, { roof: { ...quiet, parapet: 0.1, surface: 'si-stone' } });
  slab(u0, g0, 155.6, 167.7);
  slab(g1, u1, 155.6, 167.7);
  slab(u0, u1, 167.7, 188, { roof: { ...quiet, parapet: 1.2, surface: 'si-deck' } });
  const mid_ = f.rect(-(u1 - u0) * 0.27, v0 + 0.6, (u1 - u0) * 0.27, v1 - 0.6);
  t.mass(mid_, 187, 194, 'tw-slab', { styles: s, roof: { ...quiet, parapet: 1.2, surface: 'si-deck', beacons: true } });
  t.solid((b) => {
    b.ink(0xe2dccd, 34);
    plate(b, f.rect(g0, v0, g1, v1), 167.68, true);
    b.ink(0xd8d2c4, 33);
    band(b, f.rect(u0, v0, u1, v1), [[0, 186.6], [0.6, 186.9], [0.6, 188.1], [-0.4, 188.12]]); // prettier-ignore
  });
  t.fine((k) => {
    // garden in the opening and the open-air restaurant on the roof
    const r = rnd(6);
    for (let i = 0; i < 9; i++) k.tree(...f(r.in(g0 + 2, g1 - 2), r.in(v0 + 2, v1 - 2)), 155.6, r.in(3, 5));
    for (let i = 0; i < 14; i++)
      k.part('parasol', ...f(((i % 7) / 6 - 0.5) * (u1 - u0) * 0.45, i < 7 ? -2.6 : 2.6), 193, { color: 0xf4efe2 });
    for (let i = 0; i < 20; i++)
      k.lamp(...f((i / 19 - 0.5) * (u1 - u0) * 0.52, i % 2 ? v0 + 1 : v1 - 1), 194.2, { size: 0.2, color: 0xffb860, power: 1.8 });
    k.glow(...f(0, 0), 13, 0xffc070, 1.8, 193);
    k.glow(...f(0, 0), 10, 0xffd8a0, 1.6, 155.7);
  });
  // the older tower next door
  const w = plan('thaiWah1');
  for (const id of w.ids) {
    const q = w.part(id);
    if (q.y1 < 5) continue;
    t.mass(q.P, q.y0, q.y1, q.y1 < 40 ? 'em-podium' : 'tw-old', { seed: 0.5, roof: { ...quiet, program: q.y1 === 90 && box(q.P).L > 15 ? 'office' : 'none', parapet: 0.8 } }); // prettier-ignore
  }
}
// ---- Sukhothai Residences: two broad slabs with deep decks under their balconies ----
export function sukhothai(t) {
  const P = ccw(dec(TALL[144]));
  t.mass(P, 0, 146, 'su-flat', { smooth: 20, roof: { program: 'condo', parapet: 1.4 } });
  t.mass(grow(P, 0.7), 145, 152, 'in-core', { roof: { program: 'office', parapet: 1, beacons: true } });
  const q = P.reduce((m, p, i) => (len(p, P[(i + 1) % P.length]) > m[0] ? [len(p, P[(i + 1) % P.length]), i] : m), [0, 0])[1];
  t.fine((k) => {
    const [a, b] = [P[q], P[(q + 1) % P.length]];
    k.wash(a, b, 1, 26, { step: 6, out: 0.8, power: 0.7, color: 0xffd9a0 });
  });
}
export function insurance(t) {
  parts(t, 'insurance', plan('insurance').ids.map((id) => [id, null, null, plan('insurance').part(id).y1 < 110 ? 'uc-grid' : 'as-dark', { program: id === 208 ? 'office' : 'none', parapet: 1.2, beacons: id === 208 }])); // prettier-ignore
}
