// Automatic buildings from a footprint record: good enough to stand next to hand-made ones, and never two neighbours alike.
//   auto(k, b, o)   o: { type, h, podium, style, seed, tint, sign: false }
import { rnd, box, rect, cut, tidy, ccw, inset, insideP, clamp, mix, area2, edgeDist } from './util.js';
import { H } from './solid.js';
import { SHOPS } from './sign.js';
// ---- colours ----
const PLASTER = [
    0xd8d0bf, 0xc9bfaa, 0xe4dfd2, 0xbfb7a6, 0xd9c7a0, 0xc6cbb8, 0xd7bfa8, 0xb7bdbb, 0xe0d4b4, 0xc7a98c, 0xa9b3a4, 0xd4b7b0,
    0xe8e4da, 0x9fa39c,
  ],
  PAINT = [0x7fa39a, 0xe0b04a, 0xb8503c, 0x2f4a55, 0xe8e2d0, 0x8a9a6a, 0xd88a6a, 0x40404a, 0x5f86a0, 0xf0ead8, 0xc9738a],
  TOWERC = [0xe6e2d8, 0xd2c9b8, 0xc7b69c, 0xb9b4aa, 0xa58f78, 0xdcd3c0, 0xc4c8c6, 0x8f8478, 0xe9e6df, 0xb98d72],
  GLASS = [0x18242c, 0x1c3440, 0x24443f, 0x2a3038, 0x1f3a4c, 0x33404a, 0x202a26, 0x3a3630],
  TILES = [0x9a4a2c, 0x7c3b28, 0x5d4a40, 0x3f5a50, 0x8a6a52, 0x4a5560, 0xa8603c, 0x6b2f2a],
  SHEETS = ['roof-sheet', 'roof-sheet', 'roof-sheet-blue', 'roof-sheet-red', 'roof-sheet-green'];
// a member of a style's family: the same idea with other bays, colours and habits
export function variant(k, name, n, r) {
  const id = name + '~' + n;
  if (k.sys.styles.byName.has(id)) return k.sys.styles.get(id);
  const b = k.style(name),
    q = rnd(n * 13.7 + name.length * 3.1 + name.charCodeAt(1)),
    o = { name: id, from: name };
  o.bay = b.bay * q.in(0.86, 1.2);
  o.floor = b.floor * q.in(0.95, 1.06);
  o.lit = b.lit * q.in(0.7, 1.25);
  o.warm = clamp(b.warm + q.in(-0.2, 0.18), 0, 1);
  o.dirt = clamp(b.dirt * q.in(0.6, 1.25), 0, 1);
  o.curtain = clamp(b.curtain + q.in(-0.2, 0.2), 0, 1);
  if (b.sill > 0.3) o.sill = b.sill * q.in(0.75, 1.2);
  if (b.side > 0.15) o.side = b.side * q.in(0.7, 1.3);
  o.panes = b.panes[0] > 1 ? [q.int(1, 3), q.is(0.3) ? 2 : 1] : b.panes;
  if (name.startsWith('office') || name.endsWith('glass')) {
    o.glass = q.pick(GLASS);
    o.shine = b.shine * q.in(0.8, 1.2);
    if (b.mat === 'glass') o.wall = q.pick(GLASS);
    if (q.is(0.4)) o.trim = q.pick([0xc9ccca, 0x3a3f42, 0x8d979b, 0xb09a72]);
    if (q.is(0.35)) o.slab = [0.3, q.in(0.08, 0.3)];
  }
  if (name.startsWith('condo') && b.balcony) {
    o.rail = q.pick(['glass', 'bars', 'solid', b.rail]);
    o.balcony = b.balcony * q.in(0.8, 1.15);
    o.slab = [b.slab[0], o.balcony];
    if (q.is(0.3)) o.pattern = q.pick(['alternate', 'stagger']);
  }
  if (b.mat !== 'glass' && !name.startsWith('sh-') && !name.startsWith('office'))
    o.wall = q.pick(name.startsWith('condo') || name.startsWith('hotel') ? TOWERC : PLASTER);
  return k.style(o);
}
const VARIANTS = 6;
const vary = (k, names, r) => variant(k, r.pick(names), r.int(0, VARIANTS - 1), r);
const shade = (r, a = 0.12) => {
  const g = 1 + (r() - 0.5) * a * 2;
  return [g * (1 + (r() - 0.5) * a), g, g * (1 + (r() - 0.5) * a)];
};
// ---- what is it? ----
const is = (re, b) => re.test(b.name || '');
function typeOf(b, r) {
  if (b.kind === 'temple hall') return 'temple';
  if (is(/BTS|รถไฟฟ้า/, b)) return 'station';
  if (b.kind === 'canopy') return 'canopy';
  if (is(/park(ing)? ?(build|garage)|parking|จอดรถ/i, b)) return 'carpark';
  if (is(/gymnasium|stadium|pool|โรงยิม|สนาม/i, b)) return 'hall';
  if (
    is(
      /hotel|hyatt|marriott|novotel|holiday inn|hostel|continental|anantara|kempinski|athenee|waldorf|renaissance|m[oö]venpick|centara|centre point|โรงแรม/i,
      b,
    )
  )
    return 'hotel';
  if (is(/hospital|clinic|medical|แพทย์|พยาบาล|เฉลิมพระเกียรติ|มงคล/i, b)) return 'hospital';
  const T = Math.max(b.h, ...b.towers.map((t) => t[5]), b.listed || 0),
    per = b.floors > 5 ? T / b.floors : 0;
  if (b.kind === 'condominium') return 'condo';
  if (b.kind === 'glass office') return 'office';
  if (is(/condo|residen|villa|baan|mansion|apartment|langsuan|park view|เฮ้าส์|บ้าน|คอนโด/i, b)) return T > 24 ? 'condo' : 'block';
  if (is(/office|bank|tower|plaza|centre$|สำนักงาน|ธนาคาร|การไฟฟ้า/i, b)) return T > 24 ? 'office' : 'block';
  if (is(/mall|center|centre|paragon|discovery|world|village|siam|chidlom|embassy|big c|market|square/i, b) && b.area > 1500)
    return 'mall';
  if (b.kind === 'warehouse') return b.area > 260 ? 'shed' : 'block';
  if (b.kind === 'house') return 'house';
  if (b.kind === 'shophouse') return 'shophouse';
  if (T > 34) return per > 3.75 ? 'office' : per > 1 && per < 3.45 ? 'condo' : r.is(0.55) ? 'condo' : 'office';
  if (b.kind === 'mall or big block') return b.area > 4200 && !b.name ? 'mall' : 'block';
  // small blocks: narrow ones along a street are shophouses in all but name
  const f = box(b.foot);
  return f.W < 17 && b.h > 7 && b.h < 20 && b.edges && [...b.edges].some((e) => e === '1') ? 'shophouse' : 'block';
}
export function auto(k, b, o = {}) {
  const r = rnd((o.seed ?? 0) + b.id * 1.37 + b.block.charCodeAt(0) + b.block.length * 11.3),
    P = tidy(ccw(b.foot)),
    type = o.type || typeOf(b, r);
  if (P.length < 3) return;
  // edge codes follow the outline as stored; tidy() may have dropped points, so look them up by place
  const codes = P.map((p, i) => {
    const q = P[(i + 1) % P.length];
    return codeAt(b, (p[0] + q[0]) / 2, (p[1] + q[1]) / 2);
  });
  const c = { k, b, o, r, P, codes, type, f: box(P), seed: r() };
  c.H = o.h || b.listed || (b.towers.length ? b.h : Math.max(b.h, b.floors > 3 ? b.floors * 3.2 + 2 : 0));
  (MAKE[type] || MAKE.block)(c);
}
function codeAt(b, x, y) {
  let m = 1e9,
    c = 0;
  for (let i = 0; i < b.foot.length; i++) {
    const p = b.foot[i],
      q = b.foot[(i + 1) % b.foot.length],
      dx = q[0] - p[0],
      dy = q[1] - p[1],
      t = clamp(((x - p[0]) * dx + (y - p[1]) * dy) / (dx * dx + dy * dy || 1), 0, 1),
      d = Math.hypot(x - p[0] - dx * t, y - p[1] - dy * t);
    if (d < m) ((m = d), (c = +(b.edges?.[i] ?? 0)));
  }
  return m < 1 ? c : -1; // -1: not on the outline
}
// courtyards get walls too
const courts = (c, y1, style, tint) => {
  for (const h of c.b.holes) if (h.length > 2) c.k.wall(ccw(h).reverse(), 0, y1, style, { closed: true, seed: c.seed, tint });
};
const blind = (c) => c.codes.map((e, i) => (e === 2 ? i : -1)).filter((i) => i >= 0);
// longest edge facing a street, for the name of the house
function front(c) {
  let best = null,
    m = 0;
  c.P.forEach((p, i) => {
    const q = c.P[(i + 1) % c.P.length],
      l = Math.hypot(q[0] - p[0], q[1] - p[1]) * (c.codes[i] === 1 ? 3 : c.codes[i] === 0 ? 1 : 0.1);
    if (l > m) ((m = l), (best = [p, q, i]));
  });
  return best;
}
function nameSign(c, h, high, style = 'letters') {
  const t = c.b.name;
  if (!t || c.o.sign === false || t.length > 34 || c.b.area < 160) return;
  const f = front(c),
    l = Math.hypot(f[1][0] - f[0][0], f[1][1] - f[0][1]),
    w = Math.min(l * 0.7, t.length * high * 0.62);
  if (w < 1.5) return;
  c.k.sign({
    text: t,
    wall: [f[0], f[1]],
    h,
    w,
    high: Math.min(high, (w / t.length) * 1.9),
    style,
    color: c.r.pick([0xfff4e0, 0xffffff, 0xffe2b0, 0xcfe6ff]),
    depth: 0.2,
    out: 0.25,
  });
}
// one tall volume with its roof
function tower(c, P, y0, y1, style, program, o = {}) {
  c.k.tower(P, y0, y1, style, {
    seed: c.r(),
    tint: o.tint,
    blind: o.blind,
    up: y0 > 2,
    roof: { program, seed: c.r(), parapet: 1.3, surface: c.r.pick(['roof-gravel', 'roof-screed', 'roof-membrane']) },
  });
}
// podium from the footprint, towers from the surveyed volumes
function tall(c, styles, base, program) {
  const { k, b, r, P } = c,
    A = Math.abs(area2(P)) / 2,
    st = c.o.style ? k.style(c.o.style) : vary(k, styles, r),
    tint = c.o.tint || shade(r, 0.06);
  let T = b.towers.filter((t) => t[5] > 14).map(([x, y, L, W, a, h]) => ({ x, y, L, W, a, h: c.o.h || h }));
  const whole = c.H;
  if (!T.length && whole > 42 && A > 1500) {
    // nothing surveyed: a slab of believable size on the footprint
    const L = clamp(c.f.L * 0.66, 18, 58),
      W = clamp(c.f.W * 0.62, 14, 27);
    T = [{ x: c.f.x, y: c.f.y, L, W, a: c.f.a, h: whole }];
  }
  const TA = T.reduce((s, t) => Math.max(s, t.L * t.W), 0);
  if (!T.length || (TA > A * 0.62 && T.length === 1)) {
    const top = T.length ? Math.max(T[0].h, b.listed || 0) : whole;
    crowned(c, P, 0, top, st, program, tint);
    courts(c, top, st, tint);
    nameSign(c, Math.min(top * 0.5, k.style(st).ground + 0.8), 1);
    return;
  }
  const low =
    c.o.podium ||
    clamp(b.h < 39 ? b.h : 0, 0, Math.min(...T.map((t) => t.h)) * 0.5) ||
    clamp(Math.min(...T.map((t) => t.h)) * 0.22, 7, 20);
  k.tower(P, 0, low, base === 'carpark' ? 'carpark' : vary(k, [base], r), {
    seed: r(),
    tint: shade(r, 0.06),
    blind: blind(c),
    roof: {
      program: low > 5 && A - TA > 260 ? (program === 'office' ? 'mall' : 'garden') : 'none',
      beacons: false,
      keep: T.map((t) => [t.x, t.y, Math.hypot(t.L, t.W) / 2]),
      holes: b.holes,
      seed: r(),
    },
  });
  courts(c, low, 'block-grid');
  for (const t of T)
    crowned(
      c,
      rect(t.x, t.y, t.L, t.W, t.a),
      Math.max(0, low - 1.5),
      Math.max(t.h, T.length === 1 && b.listed ? b.listed : 0),
      st,
      program,
      tint,
    );
  nameSign(c, low * 0.62, 1.2);
}
// a tower body with a crown that differs: set-back lantern, screen wall, stepped corners or a plain parapet
function crowned(c, P, y0, y1, st, program, tint) {
  const { k, r } = c,
    f = box(P),
    kind = y1 - y0 > 45 && f.W > 15 ? r.int(0, 3) : 3;
  if (kind === 0) {
    // two upper floors stand back
    const h = r.in(6, 11),
      Q = inset(P, Math.min(f.W * 0.14, 3.2));
    k.tower(P, y0, y1 - h, st, { seed: c.seed, tint, up: y0 > 2, roof: { program: 'none', parapet: 1.1, beacons: false } });
    tower(c, Q, y1 - h - 1.1, y1, st, program, { tint });
  } else if (kind === 1) {
    // open screen round the plant
    k.tower(P, y0, y1 - 5, st, { seed: c.seed, tint, up: y0 > 2, roof: { program, parapet: 0.4, beacons: false, seed: r() } });
    k.tower(P, y1 - 5, y1, 'crown-screen', { seed: c.seed, tint, up: true, roof: false });
    k.wall([...inset(P, 0.35)].reverse(), y1 - 5.4, y1, 'crown-screen', { closed: true, up: true, tint, relief: false });
    k.ring(P, inset(P, 0.35), y1, 'coping');
    for (const p of inset(P, 0.3)) if (P.length < 9) k.beacon(p[0], p[1], y1, { phase: c.seed });
  } else if (kind === 2) {
    // a blind fin on the narrow ends rises over the roof
    tower(c, P, y0, y1 - 3, st, program, { tint });
    for (const s of [-1, 1]) {
      const x = f.x + Math.cos(f.a) * s * (f.L / 2 - 0.6),
        y = f.y + Math.sin(f.a) * s * (f.L / 2 - 0.6);
      k.tower(rect(x, y, 1.6, f.W * 0.5, f.a), y1 - 26, y1 + 1.5, 'blank-concrete', {
        tint,
        roof: { program: 'none', parapet: 0, beacons: false },
      });
    }
  } else tower(c, P, y0, y1, st, program, { tint, blind: P === c.P ? blind(c) : undefined });
}
// ---- shophouses ----
const FRONTS = [
  'sh-steel',
  'sh-steel',
  'sh-steel',
  'sh-balcony',
  'sh-solid',
  'sh-crate',
  'sh-blocks',
  'sh-clad',
  'sh-paint',
  'sh-brick',
];
function shophouse(c) {
  const { k, b, r, P, codes, f } = c,
    cs = Math.cos(f.a),
    sn = Math.sin(f.a);
  // does the street run along the length or past the narrow end?
  let along = 0,
    ends = 0;
  P.forEach((p, i) => {
    const q = P[(i + 1) % P.length],
      l = Math.hypot(q[0] - p[0], q[1] - p[1]) || 1,
      t = Math.abs((q[0] - p[0]) * cs + (q[1] - p[1]) * sn) / l;
    if (codes[i] === 1) t > 0.7 ? (along += l) : (ends += l);
  });
  const deep = f.W < 7 && ends > along,
    n = deep ? 1 : Math.max(1, Math.round(f.L / r.in(3.8, 4.3))),
    H0 = clamp(c.H, 6.5, 22),
    base = r.pick(FRONTS.slice(0, 7)),
    n0 = r.int(0, VARIANTS - 1),
    back = variant(k, 'sh-back', r.int(0, 3), r),
    col = r.pick(PLASTER),
    dx = cs,
    dy = sn;
  let run = 0,
    look = null;
  const unit = [];
  for (let i = 0; i < n; i++) {
    const lo = f.x * dx + f.y * dy - f.L / 2 + (f.L * i) / n,
      hi = lo + f.L / n;
    let Q = P;
    if (i > 0) Q = cut(Q, dx, dy, lo);
    if (i < n - 1) Q = cut(Q, -dx, -dy, -hi);
    Q = tidy(Q, 0.08);
    if (Q.length < 3 || Math.abs(area2(Q)) < 6) continue;
    // built in runs of a few units; single owners have changed theirs since
    if (run-- <= 0) {
      run = r.int(2, 6);
      look = {
        h: H0 + r.pick([0, 0, 0, -0.4, 0.5]),
        n: r.is(0.7) ? n0 : r.int(0, VARIANTS - 1),
        col: r.is(0.6) ? col : r.pick(PLASTER),
      };
    }
    const odd = r.is(0.34),
      name = odd ? r.pick(FRONTS) : base,
      extra = r.is(0.16) ? 3.1 : 0;
    unit.push({
      Q,
      i,
      h: clamp(look.h, 6, 24) + (odd && r.is(0.5) ? 3.2 : 0),
      style: variant(k, name, odd ? r.int(0, VARIANTS - 1) : look.n, r),
      name,
      extra,
      tint: colour(k, name, odd ? r.pick(r.is(0.35) ? PAINT : PLASTER) : look.col, r),
      seed: r(),
    });
  }
  unit.forEach((u, i) => {
    const { Q } = u;
    let fr = null,
      fl = 0;
    Q.forEach((p, j) => {
      const q = Q[(j + 1) % Q.length],
        l = Math.hypot(q[0] - p[0], q[1] - p[1]);
      if (l < 0.05) return;
      const code = codeAt(b, (p[0] + q[0]) / 2, (p[1] + q[1]) / 2);
      if (code === -1) {
        // party wall inside the row: only what rises above the neighbour shows
        const side =
            ((p[0] + q[0]) / 2) * dx + ((p[1] + q[1]) / 2) * dy > f.x * dx + f.y * dy - f.L / 2 + (f.L * (u.i + 0.5)) / n
              ? 1
              : -1,
          v = unit.find((w) => w.i === u.i + side),
          low = v ? v.h : 0;
        if (u.h > low + 0.05) k.wall([p, q], low, u.h, 'blank-plaster', { up: true, tint: u.tint, seed: u.seed, dirt: 0.5 });
        return;
      }
      const main = code === 1 || (code === 0 && ends + along < 3 && l < 9 && j === 0);
      k.wall([p, q], 0, u.h, code === 2 || (!main && l > 9 && r.is(0.5)) ? 'blank-plaster' : main ? u.style : back, {
        tint: u.tint,
        seed: (u.seed + j * 0.17) % 1,
        dirt: main ? 0 : 0.35,
      });
      if (main && l > fl) ((fr = [p, q]), (fl = l));
    });
    crownUnit(c, u, fr);
    if (fr && fl > 2) fronts(c, u, fr, fl);
  });
}
// paint a style by its tint: colour wanted over colour given
function colour(k, name, want, r) {
  const s = k.style(name);
  if (s.mat === 'metal' || s.mat === 'brick') return shade(r, 0.15);
  const t = (c, s_) => (((c >> s_) & 255) / 255) ** 2.2;
  return [16, 8, 0].map((q) => clamp((t(want, q) / t(s.wall, q)) * r.in(0.93, 1.07), 0.2, 1.95));
}
// flat roof of one unit with whatever its owner has put there
function crownUnit(c, u, fr) {
  const { k, r } = c,
    d = u.h - 0.75,
    f = box(u.Q),
    at = (p, q) => [f.x + Math.cos(f.a) * p - Math.sin(f.a) * q, f.y + Math.sin(f.a) * p + Math.cos(f.a) * q];
  k.roof(u.Q, u.h, {
    parapet: 0.75,
    thick: 0.14,
    program: 'none',
    surface: r.pick(['roof-screed', 'roof-screed', 'roof-screed', 'roof-green']),
    seed: u.seed,
    edgeTint: u.tint,
    beacons: false,
  });
  if (f.L < 5 || f.W < 2.6) return;
  let from = -0.5;
  if (u.extra) {
    // an added storey of steel posts, block walls and sheet
    const L = f.L * r.in(0.45, 0.85),
      p = (r.is(0.5) ? -1 : 1) * (f.L - L) * 0.42;
    addOn(c, ...at(p, 0), d, L, f.W * 0.94, f.a, u.extra, u.tint);
    from = p > 0 ? -0.5 : L / f.L - 0.42;
  } else {
    const p = r.in(-0.3, 0.3) * f.L;
    if (r.is(0.7))
      k.stairHut(...at(p, f.W * 0.12), d, { a: f.a, L: Math.min(3, f.L * 0.35), W: Math.min(2.3, f.W * 0.62), tint: u.tint });
    if (r.is(0.35)) k.tank(...at(p + 0.2, f.W * 0.12), d + 2.5, 0.62, 1.5, { steel: r.is(0.7) });
    else if (r.is(0.6))
      k.tank(...at(clamp(p + (p > 0 ? -3.6 : 3.6), -f.L / 2 + 1, f.L / 2 - 1), 0), d, r.in(0.6, 0.85), r.in(1.5, 2.1), {
        steel: r.is(0.6),
      });
  }
  const q = (from + r.in(0.08, 0.2)) * f.L;
  if (Math.abs(q) < f.L / 2 - 1.8 && r.is(0.4))
    k.part('washing', ...at(q, -f.W * 0.1), d, { a: f.a + (f.W > 3.4 ? Math.PI / 2 : 0), s: 0.95 });
  if (r.is(0.4)) k.part('vrf', ...at(q + 1.6, f.W * 0.3), d, { a: f.a, s: 0.8 });
  if (r.is(0.3)) k.dish(...at(-q, -f.W * 0.32), d + 0.4, 0.55);
  if (fr && r.is(0.4))
    for (let i = 0; i < 3; i++) {
      const t = r.in(0.15, 0.85),
        l = Math.hypot(fr[1][0] - fr[0][0], fr[1][1] - fr[0][1]);
      k.shrub(
        mix(fr[0][0], fr[1][0], t) - ((fr[1][1] - fr[0][1]) / l) * 0.55,
        mix(fr[0][1], fr[1][1], t) + ((fr[1][0] - fr[0][0]) / l) * 0.55,
        d + 0.2,
        r.in(0.5, 1.1),
      );
    }
}
function addOn(c, x, y, d, L, W, a, h, tint) {
  const { k, r } = c,
    P = rect(x, y, L, W, a);
  k.tower(P, d, d + h, r.pick(['sh-back', 'stair-hut', 'blank-metal']), {
    tint: r.is(0.5) ? tint : shade(r, 0.25),
    up: true,
    seed: r(),
    roof: false,
  });
  shedRoof(c, x, y, d + h, L + 0.8, W + 0.3, a, r.pick([0x8f9698, 0x4d7a8c, 0x8a4a34, 0x5f7d63, 0xa8a9a4]), 0.35);
}
// single slope or gable of corrugated sheet
function shedRoof(c, x, y, h, L, W, a, color, rise, mat = H.sheet) {
  c.k.solid((b) => {
    b.at(x, y, a, h).ink(color, mat);
    const l = L / 2,
      w = W / 2,
      s = Math.hypot(w, rise),
      ridge = rise > 0.9;
    if (ridge) {
      b.quad(b.P(-l, 0, w), b.P(l, 0, w), b.P(l, rise, 0), b.P(-l, rise, 0), null, [[0, 0], [L, 0], [L, s], [0, s]]);
      b.quad(b.P(l, 0, -w), b.P(-l, 0, -w), b.P(-l, rise, 0), b.P(l, rise, 0), null, [[0, 0], [L, 0], [L, s], [0, s]]);
      b.ink(0xb9b2a4, H.plain);
      const e = l - 0.35;
      b.tri(b.P(e, 0, w - 0.3), b.P(e, 0, -w + 0.3), b.P(e, rise - 0.1, 0));
      b.tri(b.P(-e, 0, -w + 0.3), b.P(-e, 0, w - 0.3), b.P(-e, rise - 0.1, 0));
    } else {
      b.quad(b.P(-l, 0, w), b.P(l, 0, w), b.P(l, rise, -w), b.P(-l, rise, -w), null, [[0, 0], [L, 0], [L, W], [0, W]]);
      b.ink(0x6a6d6e, H.steel);
      b.quad(b.P(-l, -0.12, w), b.P(l, -0.12, w), b.P(l, 0, w), b.P(-l, 0, w));
      b.quad(b.P(l, rise - 0.12, -w), b.P(-l, rise - 0.12, -w), b.P(-l, rise, -w), b.P(l, rise, -w));
      // boards that close the gap between the level wall tops and the slope
      const e = l - 0.4, z = 0.15 - w, t = rise - 0.03; b.ink(0xb9b2a4, H.plain).quad(b.P(e, 0, z), b.P(-e, 0, z), b.P(-e, t, z), b.P(e, t, z)); // prettier-ignore
      for (const d of [e, -e]) b.tri(b.P(d, 0, -z), b.P(d, 0, z), b.P(d, t, z));
    }
  }); // prettier-ignore
}
// projecting signs, boards across the first floor, a few of them neon
function fronts(c, u, [p, q], l) {
  const { k, r } = c;
  if (c.o.sign === false) return;
  const S = r.pick(SHOPS),
    t = r.is(0.5) ? 0.06 : 0.94,
    hx = (s) => parseInt(s.slice(1), 16);
  if (r.is(0.42)) {
    // few shapes, so that the whole district shares some sixty pictures
    const high = u.h > 11 ? 4.2 : 2.8;
    k.sign({
      text: S[1].length < 13 ? S[1] : S[0].split(' ')[0],
      upright: true,
      side: true,
      wall: [p, q],
      t,
      h: 4.2,
      w: high * 0.3,
      high,
      bg: hx(S[2]),
      color: hx(S[3]),
      style: 'lightbox',
      bright: r.in(0.6, 1.2),
      flicker: r.is(0.05) ? 0.8 : 0,
    });
  } else if (r.is(0.25))
    k.sign({
      shop: S,
      side: true,
      wall: [p, q],
      t,
      h: 4.1,
      w: 1.5,
      high: 1.1,
      style: r.is(0.7) ? 'lightbox' : 'painted',
      bright: r.in(0.6, 1.1),
    });
  if (u.h > 9 && l > 3.5 && r.is(0.14))
    k.sign({
      shop: S,
      wall: [p, q],
      h: 7.4,
      w: 3.4,
      high: 1.6,
      out: u.style.slab[1] + 0.05,
      style: r.is(0.5) ? 'lightbox' : 'painted',
    });
  else if (r.is(0.07))
    k.sign({
      text: S[1],
      wall: [p, q],
      h: 4.3,
      w: 2.8,
      high: 0.75,
      out: u.style.slab[1] + 0.12,
      style: 'neon',
      color: r.pick([0xff3a6a, 0x36d6ff, 0xffb347, 0x8dff6a]),
      bright: 1,
      depth: 0.08,
    });
}
const MAKE = {
  shophouse,
  temple() {}, // drawn with the temples of the whole city
  office: (c) =>
    tall(
      c,
      ['office-dark', 'office-blue', 'office-green', 'office-bands', 'office-stone', 'office-fins', 'office-sun'],
      c.r.is(0.3) ? 'carpark' : 'mall-panels',
      'office',
    ),
  condo: (c) =>
    tall(
      c,
      ['condo-balcony', 'condo-white', 'condo-slim', 'condo-glass', 'condo-brown', 'condo-balcony'],
      c.r.is(0.55) ? 'carpark' : 'block-grid',
      'condo',
    ),
  hotel: (c) =>
    c.H > 14 || c.b.towers.length
      ? tall(c, ['hotel-grid', 'hotel-glass', 'hotel-grid', 'condo-white'], 'hotel-grid', 'hotel')
      : MAKE.block(c),
  hospital: (c) => tall(c, ['hospital', 'block-sun', 'block-ribbon'], 'hospital', 'condo'),
  carpark(c) {
    c.k.tower(c.P, 0, c.H, 'carpark', {
      seed: c.seed,
      tint: shade(c.r),
      blind: blind(c),
      roof: { program: 'plain', holes: c.b.holes },
    });
    courts(c, c.H, 'carpark');
  },
  mall(c) {
    const { k, b, r, P } = c,
      h = Math.max(8, Math.min(c.H, 46)),
      st = vary(k, ['mall-panels', 'mall-glass', 'mall-panels'], r);
    const up = b.towers.filter((t) => t[5] > h + 6);
    if (up.length) return tall(c, ['office-dark', 'office-bands', 'hotel-grid', 'office-blue'], 'mall-panels', 'office');
    k.tower(P, 0, h, st, { seed: c.seed, tint: shade(r, 0.05), blind: blind(c), roof: { program: 'mall', holes: b.holes } });
    courts(c, h, 'block-grid');
    nameSign(c, h * 0.66, 1.6);
  },
  block(c) {
    const { k, b, r, P, f } = c;
    if (c.H > 38 || b.towers.length)
      return tall(c, ['block-grid', 'block-sun', 'block-balcony', 'office-bands', 'condo-brown'], 'block-grid', 'condo');
    const h = clamp(c.H, 3.2, 38),
      A = Math.abs(area2(P)) / 2,
      low = h < 5.5;
    if (low) {
      // sheds, kiosks and guard houses
      k.tower(P, 0, h, r.pick(['house', 'sh-back', 'shed']), {
        seed: c.seed,
        tint: shade(r, 0.2),
        blind: blind(c),
        roof: A < 90 && P.length < 6 ? false : { program: A > 200 ? 'small' : 'plain', beacons: false },
      });
      if (A < 90 && P.length < 6)
        shedRoof(
          c,
          f.x,
          f.y,
          h,
          f.L + 1,
          f.W + 0.8,
          f.a,
          r.pick([0x8f9698, 0x4d7a8c, 0x8a4a34, 0x5f7d63]),
          f.W > 4 && r.is(0.5) ? f.W * 0.2 + 0.6 : 0.5,
        );
      return;
    }
    const st = c.o.style
        ? k.style(c.o.style)
        : vary(
            k,
            A > 700
              ? ['block-ribbon', 'block-sun', 'block-screen', 'office-bands', 'block-grid']
              : ['block-ribbon', 'block-grid', 'block-sun', 'block-screen', 'block-balcony', 'office-bands', 'sh-clad'],
            r,
          ),
      tint = shade(r, 0.08);
    k.tower(P, 0, h, st, {
      seed: c.seed,
      tint,
      blind: blind(c),
      roof: { program: A > 1200 ? 'mall' : A > 420 ? 'condo' : 'small', holes: b.holes, edgeTint: tint },
    });
    courts(c, h, st, tint);
    nameSign(c, Math.min(st.ground || 4, h * 0.5) + 0.3, 0.8);
  },
  shed(c) {
    const { k, r, P, f } = c,
      h = clamp(c.H, 5, 14),
      A = Math.abs(area2(P)) / 2;
    if (A < f.L * f.W * 0.72) return MAKE.block(c);
    k.tower(P, 0, h, vary(k, ['shed'], r), { seed: c.seed, tint: shade(r, 0.15), blind: blind(c), roof: false });
    const n = Math.max(1, Math.round(f.W / 16)),
      w = f.W / n,
      color = r.pick([0x9aa2a4, 0x9aa2a4, 0x4a7898, 0x96452f, 0x4d7a5c]);
    for (let i = 0; i < n; i++) {
      const q = -f.W / 2 + w * (i + 0.5);
      shedRoof(
        c,
        f.x - Math.sin(f.a) * q,
        f.y + Math.cos(f.a) * q,
        h,
        f.L + 0.8,
        w + (n === 1 ? 0.8 : 0.02),
        f.a,
        color,
        w * 0.17 + 0.6,
      );
      for (let j = 0; j < f.L / 9; j++) {
        const p = -f.L / 2 + 5 + j * 9;
        k.part(
          'turbine',
          f.x + Math.cos(f.a) * p - Math.sin(f.a) * q,
          f.y + Math.sin(f.a) * p + Math.cos(f.a) * q,
          h + w * 0.17 + 0.45,
          { s: 1.5 },
        );
      }
    }
  },
  // barrel roof over a gymnasium or a pool
  hall(c) {
    const { k, r, P, f } = c,
      h = clamp(c.H * 0.6, 6, 18),
      rise = clamp(f.W * 0.18, 2, 9);
    k.tower(P, 0, h, vary(k, ['shed'], r), { seed: c.seed, tint: shade(r, 0.1), roof: { program: 'none', parapet: 0.6 } });
    const n = 12;
    k.solid((b) => {
      b.at(f.x, f.y, f.a, h - 0.3).ink(r.pick([0xb8c0c0, 0x6d8fa0, 0xc4c2b8]), H.sheet);
      const at = (i) => {
        const t = -1 + (2 * i) / n;
        return [rise * (1 - t * t), -t * (f.W / 2 - 1)];
      };
      for (let i = 0; i < n; i++) {
        const [y0, z0] = at(i),
          [y1, z1] = at(i + 1),
          l = f.L / 2 - 1;
        b.quad(b.P(-l, y0, z0), b.P(l, y0, z0), b.P(l, y1, z1), b.P(-l, y1, z1), null, [[0, i * 2], [f.L, i * 2], [f.L, i * 2 + 2], [0, i * 2 + 2]]);
        for (const s of [-1, 1]) b.tri(b.P(s * l, 0, s > 0 ? z0 : z1), b.P(s * l, y1 * (s > 0 ? 1 : 0) + y0 * (s > 0 ? 0 : 1), s > 0 ? z1 : z0), b.P(s * l, s > 0 ? y0 : y1, s > 0 ? z0 : z1));
      }
    }); // prettier-ignore
    nameSign(c, h * 0.55, 1.2);
  },
  house(c) {
    const { k, b, r, P, f } = c,
      A = Math.abs(area2(P)) / 2,
      fits = A > f.L * f.W * 0.7 && f.W > 3.2 && f.W < 22,
      eave = clamp(c.H - (fits ? f.W * 0.2 : 0), 3, 9.6),
      wood = r.is(0.14),
      st = variant(k, wood ? 'house-wood' : 'house', r.int(0, VARIANTS - 1), r),
      body = fits ? rect(f.x, f.y, f.L * 0.97, f.W * 0.97, f.a) : P;
    if (!fits) return MAKE.block({ ...c, H: Math.max(c.H, 5.6), o: { ...c.o, style: st } });
    k.tower(body, 0, eave, st, { seed: c.seed, tint: shade(r, 0.08), roof: false });
    const color = r.pick(TILES),
      over = r.in(0.6, 1.1),
      rise = (f.W / 2 + over) * r.in(0.42, 0.62),
      hip = r.is(0.7);
    k.solid((q) => {
      q.at(f.x, f.y, f.a, eave - 0.05);
      const l = f.L / 2 + over,
        w = f.W / 2 + over,
        e = hip ? Math.max(0, l - w) : l,
        s = Math.hypot(w, rise);
      q.ink(color, H.tile);
      const U = (x0, x1, a, b_) => [[x0, 0], [x1, 0], [b_, s], [a, s]];
      q.quad(q.P(-l, 0, w), q.P(l, 0, w), q.P(e, rise, 0), q.P(-e, rise, 0), null, U(-l, l, -e, e));
      q.quad(q.P(l, 0, -w), q.P(-l, 0, -w), q.P(-e, rise, 0), q.P(e, rise, 0), null, U(-l, l, -e, e));
      if (hip)
        for (const t of [-1, 1]) q.tri(q.P(t * l, 0, t * w), q.P(t * l, 0, -t * w), q.P(t * e, rise, 0), null, [[-w, 0], [w, 0], [0, s]]);
      else {
        q.ink(0xe0d8c6, H.plain);
        for (const t of [-1, 1]) q.tri(q.P(t * (l - over), 0.05, t * w * 0.88), q.P(t * (l - over), 0.05, -t * w * 0.88), q.P(t * (l - over), rise * 0.96, 0));
      }
      // soffit and gutter
      q.ink(0xd8d2c4, H.plain).quad(q.P(-l, -0.02, -w), q.P(l, -0.02, -w), q.P(l, -0.02, w), q.P(-l, -0.02, w));
      q.ink(0x6d6f70, H.steel).box(0, -0.12, w, 2 * l, 0.12, 0.1).box(0, -0.12, -w, 2 * l, 0.12, 0.1);
    }); // prettier-ignore
    if (r.is(0.5))
      k.tank(f.x + Math.cos(f.a) * (f.L / 2 + 0.9), f.y + Math.sin(f.a) * (f.L / 2 + 0.9), 0, 0.6, 1.7, { steel: r.is(0.6) });
  },
  // roofs on posts: markets, walkways, petrol stations, shrines
  canopy(c) {
    const { k, r, P, f } = c,
      h = clamp(c.H, 2.6, 7);
    k.flat(P, h, r.pick(SHEETS), { a: f.a, seed: c.seed });
    k.tower(P, h - 0.45, h + 0.02, 'blank-metal', { blank: true, up: true, relief: false, roof: false, tint: shade(r, 0.2) });
    k.solid((b) => {
      const I = inset(P, Math.min(0.6, f.W * 0.1)),
        F = ccw(P);
      for (let i = 1; i + 1 < F.length && F.length < 7; i++) {
        b.at(0, 0, 0, h - 0.45).ink(0x9a9a94, H.steel);
        b.tri(b.P(F[0][0], 0, -F[0][1]), b.P(F[i + 1][0], 0, -F[i + 1][1]), b.P(F[i][0], 0, -F[i][1]));
      }
      I.forEach((p, i) => {
        const q = I[(i + 1) % I.length],
          l = Math.hypot(q[0] - p[0], q[1] - p[1]),
          n = Math.max(1, Math.round(l / 6));
        for (let j = 0; j < n; j++)
          b.at(mix(p[0], q[0], j / n), mix(p[1], q[1], j / n), f.a, 0)
            .ink(0x8d9294, H.steel)
            .box(0, 0, 0, 0.16, h - 0.4, 0.16);
      });
    });
    k.glow(f.x, f.y, Math.max(f.L, 6) * 0.5, 0xffd9a0, 0.8);
    for (let p = -f.L / 2 + 2; p < f.L / 2; p += 5)
      k.lamp(f.x + Math.cos(f.a) * p, f.y + Math.sin(f.a) * p, h - 0.6, { color: 0xfff0d0, size: 0.16 });
  },
  // elevated station: concourse under the track, platform roof over it; the viaduct itself belongs to the railway
  station(c) {
    const { k, r, f } = c,
      L = f.L,
      W = Math.min(f.W, 24),
      top = clamp(c.H, 14, 22) + 2.5,
      n = Math.max(4, Math.round(L / 6)),
      side = (s, w) =>
        [-1, 1].map((e) => [
          f.x + Math.cos(f.a) * e * s * (L / 2) + Math.sin(f.a) * s * w,
          f.y + Math.sin(f.a) * e * s * (L / 2) - Math.cos(f.a) * s * w,
        ]);
    k.solid((b) => {
      b.at(f.x, f.y, f.a, 0);
      const m = 10;
      for (const s of [-1, 1]) {
        // each side of the roof curves up and stays open in the middle over the track
        b.ink(0xd4d7d4, H.sheet);
        for (let i = 0; i < m; i++) {
          const p = (t) => [top - 3.2 * (1 - Math.sin((t * Math.PI) / 2)) - 1.2 * t * t, s * (W / 2 - t * (W / 2 - 1.6))],
            [y0, z0] = p(i / m),
            [y1, z1] = p((i + 1) / m);
          const A = [b.P(-L / 2, y0, z0), b.P(L / 2, y0, z0), b.P(L / 2, y1, z1), b.P(-L / 2, y1, z1)],
            U = [[0, i], [L, i], [L, i + 1], [0, i + 1]];
          s > 0 ? b.quad(...A, null, U) : b.quad(A[1], A[0], A[3], A[2], null, [U[1], U[0], U[3], U[2]]);
        }
        b.ink(0x8a9094, H.steel);
        for (let i = 0; i <= n; i++) {
          const x = -L / 2 + (L * i) / n;
          b.rod([x, 6, s * (W / 2 - 3)], [x, top - 2.2, s * (W / 2 - 3)], 0.16, 0.12, 6).rod([x, top - 3, s * (W / 2 - 3)], [x, top - 3.4, s * (W / 2 - 0.3)], 0.08, 0.06, 4);
        }
        b.ink(0xb8b4a8, H.concrete).box(0, top - 7.6, s * (W / 2 - 2.6), L, 0.5, 4.6);
      }
    }); // prettier-ignore
    for (const s of [-1, 1])
      k.wall(side(s, W / 2), top - 8, top - 5.6, 'mall-panels', { blank: true, up: true, seed: c.seed, relief: false });
    k.sign({
      text: c.b.name.replace(/ ?BTS Station/, ''),
      wall: side(1, W / 2 + 0.1),
      h: top - 7.5,
      w: 9,
      high: 1.3,
      style: 'letters',
      color: 0xffffff,
    });
    for (let i = 0; i < n; i++)
      for (const s of [-1, 1])
        k.lamp(
          f.x + Math.cos(f.a) * (-L / 2 + (L * (i + 0.5)) / n) + Math.sin(f.a) * s * (W / 2 - 4),
          f.y + Math.sin(f.a) * (-L / 2 + (L * (i + 0.5)) / n) - Math.cos(f.a) * s * (W / 2 - 4),
          top - 2.4,
          { color: 0xfff4e0, size: 0.2, power: 2 },
        );
  },
};
