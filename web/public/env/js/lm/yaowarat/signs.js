// The signs of Yaowarat Road: some four hundred, no two alike, each put together from a panel, its lights and single letters.
// They are two instanced meshes. Every sign also reports the light it throws, which glow.js paints on the houses, roofs and wet asphalt.
import * as THREE from 'three';
import { scene, shadowScene, Q } from '../../engine.js';
import { service } from '../../mod/cables.js';
import { houses, dice, along, facade, KEY, LENGTH } from './road.js';
import { glyph, letters, MARGIN, uv } from './glyphs.js';
import { FIRM, TRADE, LUCK } from './words.js';
import { STYLE, SHAPE, panelMat, panelShade, textMat } from './signmat.js';

const PI = Math.PI;
export const lights = []; // [east, north, height, r, g, b] with the colour as linear light
const panels = [],
  texts = [];
export const lin = (c) => [((c >> 16) / 255) ** 2.2, (((c >> 8) & 255) / 255) ** 2.2, ((c & 255) / 255) ** 2.2];
const panel = (x, y, h, a, w, H, d, style, shape, bg, c1, c2, seed) =>
  panels.push(x, h, -y, a, w, H, d, STYLE[style] + 8 * SHAPE[shape], bg, c1, c2, seed);
export const bar = (x, y, h, a, l, H, d, c = 0x2a2c2e) => panel(x, y, h, a, l, H, d, 'steel', 'rect', c, 0, 0, 0.5);

// ---- schemes: panel, letters, first and second tube ----
const RED = [0x8c0a08, 0xffcf45, 0xffe07a, 0xff2a16],
  RUBY = [0x7a0610, 0xffe9b0, 0xff3a28, 0xffc23a],
  GREEN = [0x07401f, 0xffe45c, 0x4dff96, 0xffd84a],
  JADE = [0x054a3a, 0xe8ffe0, 0x5affc8, 0xff5a3a],
  BLUE = [0x0a1c60, 0xf0f8ff, 0x4aa8ff, 0xff3a5a],
  VIOLET = [0x230a34, 0xffd8ff, 0xff4ad0, 0x46e0ff],
  AMBER = [0x4a1c04, 0xffd060, 0xff9a26, 0xffe48a];
// back-lit sheets: panel, letters
const SHEET = [[0xd01208, 0xfff3c0], [0xffb814, 0xb00606], [0x0d8a3c, 0xfff6c8], [0xf6efdc, 0xc20a0a], [0xe0480a, 0xfffbe0], [0x1246b4, 0xffffff], [0xf6efdc, 0x0a6a34], [0xc80a3a, 0xffe9a0]]; // prettier-ignore
const TUBES = [RED, GREEN, RED, RUBY, BLUE, RED, AMBER, GREEN, VIOLET, RED, JADE, RUBY];

// ---- lettering on one face ----
// F: { x, y, h (middle), a, off (from the middle of the panel), style, face, line, seed, mode }
function put(F, g, u, v, hh, ww, part = 0) {
  const c = Math.cos(F.a),
    s = Math.sin(F.a),
    m = hh * MARGIN * 2,
    W = ww + (ww / (hh * g.k)) * m;
  texts.push(
    F.x + c * u + s * F.off,
    F.h + v,
    -(F.y + s * u - c * F.off),
    F.a,
    W,
    hh + m,
    F.style,
    part,
    ...uv(g),
    F.face,
    F.line,
    F.seed,
    F.mode || 0,
  );
}
// characters one below another inside w x h around u, v
export function column(F, t, kind, u, v, w, h) {
  const L = typeof t === 'string' ? letters(t) : t,
    step = h / L.length,
    s = Math.min(w, step * 0.94);
  L.forEach((q, i) => {
    const g = glyph(q, kind),
      k = Math.min(1.12, w / (s * g.k), 1.12);
    put(F, g, u, v + h / 2 - (i + 0.5) * step, s, s * g.k * Math.max(k, 0.6), (i + 1) / L.length);
  });
}
export function row(F, t, kind, u, v, w, h) {
  const L = [...t],
    step = Math.min(w / L.length, h * 1.2),
    s = Math.min(h, step * 0.96);
  L.forEach((q, i) => put(F, glyph(q, kind), u + (i - (L.length - 1) / 2) * step, v, s, s, (i + 1) / L.length));
}
// words side by side on one line; each word is one piece on the sheet
export function word(F, t, kind, u, v, w, h) {
  const G = t.split(' ').map((q) => glyph(q, kind)),
    gap = 0.4,
    k = G.reduce((n, g) => n + g.k, gap * (G.length - 1)),
    s = Math.min(h, w / k),
    wide = Math.min(1.15, w / (s * k));
  let x = u - (s * k * wide) / 2;
  for (const g of G) {
    const l = s * g.k * wide;
    put(F, g, x + l / 2, v, s, l, 0.5);
    x += l + gap * s * wide;
  }
}

// ---- a whole sign ----
// o: { x, y, h (foot), a, w, H, d, style, shape, look: [panel, letters, tube, tube], both, seed, mode, art(F, w, H, r) }
export function sign(o) {
  const { x, y, h, a, w, H, d = 0.28, style, shape = 'rect', look, seed } = o,
    [bg, face, c1 = face, c2 = face] = look;
  if (!o.bare) panel(x, y, h, a, w, H, d, style, shape, bg, c1, c2, seed);
  for (let i = 0; i < (o.both ? 2 : 1); i++)
    o.art({ x, y, h: h + H / 2, a: a + i * PI, off: d / 2 + (style === 'gilt' || style === 'open' ? 0.05 : 0.025), style: STYLE[style], face, line: c1, seed, mode: o.mode }, w, H); // prettier-ignore
  const A = lin(style === 'box' ? bg : c1),
    B = lin(style === 'box' ? bg : c2),
    C = lin(bg),
    q = Math.min(w * H, 40) * (style === 'box' ? 0.95 : style === 'gilt' ? 0.35 : 0.6) * (o.both ? 1.3 : 1);
  lights.push([x, y, h + H / 2, ...A.map((v, i) => (v * 0.5 + B[i] * 0.3 + C[i] * 0.3) * q)]);
}
// arms that carry an upright sign, and a stay to its head
function arms(x, y, h, a, gap, w, H) {
  const u = [Math.cos(a), Math.sin(a)],
    m = -w / 2 - gap / 2;
  for (const t of H > 6 ? [0.1, 0.5, 0.9] : [0.15, 0.85]) bar(x + u[0] * m, y + u[1] * m, h + H * t, a, gap + 0.3, 0.09, 0.09);
}

// ---- what goes on them ----
const firm = (r) => FIRM[Math.floor(r() * FIRM.length)];
const KINDS = Object.keys(TRADE);
const ART = {
  // Chinese down the middle, Thai in small below
  han: (f, t, kai) => (F, w, H) => {
    const foot = Math.min(H * 0.16, w * 0.55);
    column(F, f[0] + t[0], kai, 0, foot * 0.55, w * 0.72, H - 0.7 - foot);
    word({ ...F, line: F.face }, t[1], 'th', 0, -H / 2 + foot * 0.62 + 0.18, w - 0.6, foot * 0.62);
  },
  // Thai letters one below another
  thai: (f, t) => (F, w, H) => column(F, t[2], 'thai', 0, 0, w * 0.62, H - 0.8),
  // Chinese large, Thai down its side
  duo: (f, t, kai) => (F, w, H) => {
    column(F, f[0] + t[0], kai, -w * 0.15, 0, w * 0.5, H - 0.7);
    column({ ...F, face: 0xffffff }, t[2], 'thai', w * 0.28, 0, w * 0.19, H - 1);
  },
  // a lucky character in the head, the trade below
  luck: (f, t, kai, r) => {
    const c = LUCK[Math.floor(r() * LUCK.length)];
    return (F, w, H) => {
      put(F, glyph(c, kai), 0, H / 2 - w * 0.55, w * 0.62, w * 0.62, 0.1);
      column(F, t[2], 'thai', 0, -w * 0.45, w * 0.55, H - w * 1.1 - 0.5);
    };
  },
  // two lines across: Chinese over Thai
  two: (f, t, kai) => (F, w, H) => {
    row(F, f[0] + t[0], kai, 0, H * 0.13, w - 0.5, H * 0.52);
    word({ ...F, line: F.face }, t[1] + ' ' + f[1], 'th', 0, -H * 0.3, w - 0.7, H * 0.2);
  },
  // name on the left, trade in Thai on the right
  side: (f, t, kai) => (F, w, H) => {
    row(F, f[0] + t[0], kai, -w * 0.2, 0, w * 0.52, H * 0.66);
    word({ ...F, line: F.face }, t[1], 'fat', w * 0.28, H * 0.13, w * 0.36, H * 0.34);
    word({ ...F, line: F.face }, f[1], 'soft', w * 0.28, -H * 0.22, w * 0.34, H * 0.22);
  },
  // a picture bent from tube over the trade
  pic: (f, t, kai, r) => {
    const p = r.pick(t[4] || ['ingot']);
    return (F, w, H) => {
      if (w > H * 1.4) {
        put(F, glyph(p, 'pic'), -w * 0.5 + H * 0.52, 0, H * 0.8, H * 0.8, 0.1);
        row(F, t[0], kai, H * 0.42, H * 0.12, w - H * 1.2, H * 0.46);
        word({ ...F, line: F.face }, t[1], 'th', H * 0.42, -H * 0.29, w - H * 1.3, H * 0.2);
      } else {
        put(F, glyph(p, 'pic'), 0, H / 2 - w * 0.52, w * 0.8, w * 0.8, 0.1);
        column(F, H > w * 2.6 ? f[0] + t[0] : t[0], kai, 0, -w * 0.42, w * 0.66, H - w * 1.1);
      }
    };
  },
  // small plate at head height: the trade in Chinese over its Thai name
  plate: (f, t, kai) => (F, w, H) => {
    if (H > w * 1.1) column(F, t[0], kai, 0, H * 0.1, w * 0.72, H * 0.62);
    else row(F, t[0], kai, 0, H * 0.13, w * 0.8, H * 0.46);
    word({ ...F, line: F.face }, t[2], 'fat', 0, -H * 0.33, w * 0.8, H * 0.17);
  },
  latin: (f, t, kai) => (F, w, H) => {
    row(F, f[0], kai, -w * 0.33, 0, w * 0.26, H * 0.62);
    word(F, t[3], 'th', w * 0.14, 0, w * 0.6, H * 0.42);
  },
  one: (f, t, kai, r) => {
    const c = LUCK[Math.floor(r() * LUCK.length)];
    return (F, w, H) => put(F, glyph(c, kai), 0, 0, Math.min(w, H) * 0.62, Math.min(w, H) * 0.62);
  },
};
const lookFor = (style, r, trade) => (style === 'box' ? SHEET[Math.floor(r() * SHEET.length)] : style === 'gilt' ? [r.is(0.7) ? 0x7a0a08 : 0x120a08, 0xffc040] : trade === 'gold' ? [RED, RUBY, RED, AMBER][Math.floor(r() * 4)] : TUBES[Math.floor(r() * TUBES.length)]); // prettier-ignore

// what every shop sells, unit by unit; street.js puts the right goods and stalls in front
export const shops = [];
function facades() {
  for (const b of houses)
    for (const f of b.front) {
      const n = Math.max(1, Math.round(f.l / 4.3)),
        w = f.l / n,
        r = dice(b.n * 31 + Math.round(f.p[0]));
      for (let i = 0; i < n; i++) {
        const x = f.p[0] + Math.cos(f.a) * (i + 0.5) * w,
          y = f.p[1] + Math.sin(f.a) * (i + 0.5) * w,
          big = ['orchid', 'lotus', 'empire'].includes(b.name),
          kind = big ? 'inn' : r.is(0.34) ? 'gold' : r.pick(KINDS);
        shops.push({ x, y, a: f.a, w, kind, house: b, r: r() });
      }
    }
  // boards over the shops: one firm may own two or three doors in a row
  for (let i = 0; i < shops.length;) {
    const s = shops[i],
      r = dice(i + 900);
    let n = 1;
    while (n < 3 && shops[i + n]?.house === s.house && shops[i + n].a === s.a && r.is(s.kind === 'gold' ? 0.6 : 0.3)) n++;
    for (let j = 1; j < n; j++) shops[i + j].kind = s.kind;
    const x = s.x + (Math.cos(s.a) * s.w * (n - 1)) / 2,
      y = s.y + (Math.sin(s.a) * s.w * (n - 1)) / 2,
      style =
        s.kind === 'gold' ? r.pick(['bulbs', 'gilt', 'neon', 'gilt']) : r.pick(['box', 'box', 'neon', 'box', 'gilt', 'bulbs']),
      t = TRADE[s.kind],
      H = r.in(0.95, 1.5),
      w = s.w * n - r.in(0.15, 0.7),
      out = 0.24 + r() * 0.5;
    sign({
      x: x + Math.sin(s.a) * out, y: y - Math.cos(s.a) * out, h: 3.72 + r() * 0.35, a: s.a, w, H, d: 0.2 + out * 0.4, style,
      shape: style === 'gilt' ? 'notch' : 'rect', look: lookFor(style, r, s.kind), seed: r(),
      art: ART[w / H > 5 ? r.pick(['side', 'latin']) : r.pick(['two', 'side', 'two'])](firm(r), t, r.is(0.5) ? 'kai' : 'song', r),
    }); // prettier-ignore
    i += n;
  }
}
// upright signs and great boards hung out over the road; busy: what is taken along each side, as [from, to, foot, head]
const busy = { 1: [], [-1]: [] };
const free = (side, s0, s1, h0, h1) => !busy[side].some(([a, b, c, d]) => s1 > a && s0 < b && h1 > c && h0 < d);
function hung() {
  // great boards first: they reach out over the lanes on trusses, first from one side, then from the other
  let n = 0;
  for (let s = 58; s < LENGTH - 40; s += 27 + (n % 3) * 6) {
    const side = n % 2 ? 1 : -1,
      r = dice(n++ + 4000);
    const q = facade(s, side) || facade(s + 7, side);
    if (!q) continue;
    const wide = r.is(0.55),
      w = wide ? r.in(5.6, 7.6) : r.in(3, 3.9),
      H = wide ? r.in(2.5, 3.6) : r.in(7.5, 10.5),
      gap = Math.max(0.5, q.t - 8.6 + r() * 1.5),
      h = Math.max(6.2, Math.min(q.b.h - (wide ? 3 : 7), 11)) + r() * 1.4,
      a = q.a - PI / 2,
      m = gap + w / 2,
      x = q.x + Math.cos(a) * m,
      y = q.y + Math.sin(a) * m,
      kind = r.pick(['feast', 'gold', 'nest', 'sea', 'inn', 'gold', 'soup', 'gem']),
      style = r.pick(['neon', 'bulbs', 'neon', 'box', 'bulbs']);
    if (!free(side, s - 4, s + 4, h - 0.5, h + H + 0.5)) continue;
    busy[side].push([s - 3, s + 3, h - 0.5, h + H + 0.5]);
    sign({ x, y, h, a, w, H, d: 0.42, both: true, style, shape: r.pick(wide ? ['rect', 'round', 'crown', 'rect'] : ['arch', 'rect', 'crown', 'rect']), look: lookFor(style, r, kind), seed: r(), mode: r.is(0.25) ? 1 : 0,
      art: ART[wide ? r.pick(['two', 'pic']) : r.pick(['han', 'duo', 'luck', 'pic'])](firm(r), TRADE[kind], r.is(0.4) ? 'kai' : 'song', r) }); // prettier-ignore
    // a mast on the house where the board stands higher than its roof, and stays from its head to the outer end
    const top = h + H + 0.13;
    if (top > q.b.h - 0.5) {
      const mx = q.x - Math.cos(a) * 0.5,
        my = q.y - Math.sin(a) * 0.5;
      for (const e of [-0.5, 0.5]) {
        const p = [mx + Math.sin(a) * e, my - Math.cos(a) * e];
        bar(...p, q.b.h - 1, a, 0.16, top + 1.6 - q.b.h + 1, 0.16);
        service(KEY, [...p, top + 1.5], [q.x + Math.cos(a) * (m + w / 2), q.y + Math.sin(a) * (m + w / 2), top]); // prettier-ignore
      }
      for (let v = q.b.h; v < top + 1.4; v += 1.1) bar(mx, my, v, a, 0.08, 0.08, 1);
    }
    // truss: two chords and their posts
    for (const v of [h + H + 0.12, h - 0.2]) for (const e of [-0.3, 0.3]) bar(q.x + Math.cos(a) * (m * 0.5 + w * 0.25) + Math.sin(a) * e, q.y + Math.sin(a) * (m * 0.5 + w * 0.25) - Math.cos(a) * e, v, a, m + w / 2, 0.1, 0.1); // prettier-ignore
    for (let u = 0.8; u < m + w / 2; u += 1.5)
      bar(q.x + Math.cos(a) * u, q.y + Math.sin(a) * u, h + H + 0.13, a, 0.07, 0.07, 0.6);
  }
  // then upright ones, close together, their feet at different heights
  for (const side of [1, -1])
    for (let s = 42 + (side > 0 ? 58 : 0), i = 0; s < LENGTH - 16; i++) {
      const r = dice(i * 2 + (side > 0 ? 7001 : 6000)),
        q = facade(s, side);
      s += r.in(3.2, 6.6);
      if (!q) continue;
      const tall = r.is(0.62),
        H = tall ? r.in(5.5, 10.5) : r.in(2.4, 4.6),
        w = tall ? Math.min(r.in(1.3, 2.5), H * 0.32) : r.in(1.1, 1.9),
        h = r.in(4.4, tall ? 6.6 : 9.5),
        gap = r.in(0.35, 0.9) + (q.t > 10 ? r() * 1.8 : 0),
        a = q.a - PI / 2;
      if (h + H > q.b.h + 5.5 || !free(side, s - 1, s + 1, h - 0.3, h + H + 0.3)) continue;
      busy[side].push([s - 1, s + 1, h - 0.3, h + H + 0.3]);
      const x = q.x + Math.cos(a) * (gap + w / 2),
        y = q.y + Math.sin(a) * (gap + w / 2),
        kind = r.is(0.25) ? 'gold' : r.pick(KINDS),
        style = r.pick(['neon', 'neon', 'box', 'neon', 'bulbs', 'box']);
      sign({ x, y, h, a, w, H, d: 0.3, both: true, style, shape: r.pick(['rect', 'rect', 'round', 'arch', 'rect']), look: lookFor(style, r, kind), seed: r(), mode: r.is(0.12) ? 1 : r.is(0.07) ? 2 : 0,
        art: ART[w > 1.9 && H > 5 ? r.pick(['duo', 'han', 'pic']) : r.pick(['han', 'thai', 'luck', 'han', 'pic'])](firm(r), TRADE[kind], r.is(0.4) ? 'kai' : 'song', r) }); // prettier-ignore
      arms(x, y, h, a, gap, w, H);
    }
  // small plates at head height and a little above, one to every other shop
  for (const [i, p] of shops.entries()) {
    const r = dice(i + 12000);
    if (r.is(0.42)) continue;
    const a = p.a - PI / 2,
      disc = r.is(0.4),
      w = disc ? 0.95 : r.in(0.7, 1.05),
      H = disc ? 0.95 : r.in(0.8, 1.5),
      e = (r() - 0.5) * p.w * 0.8,
      x = p.x + Math.cos(p.a) * e + Math.cos(a) * (0.5 + w / 2),
      y = p.y + Math.sin(p.a) * e + Math.sin(a) * (0.5 + w / 2),
      style = r.is(0.7) ? 'box' : 'neon';
    const s = along(x, y)[0];
    if (!free(p.house.side, s - 0.4, s + 0.4, 2.9, 3.2 + H)) continue;
    sign({ x, y, h: 2.7 + r() * 0.3, a, w, H, d: 0.16, both: true, style, shape: disc ? 'disc' : 'round', look: lookFor(style, r, p.kind), seed: r(), art: ART[disc || r.is(0.3) ? 'one' : r.is(0.25) && TRADE[p.kind][4] ? 'pic' : 'plate'](firm(r), TRADE[p.kind], 'song', r) }); // prettier-ignore
    bar(x - Math.cos(a) * (w / 2 + 0.25), y - Math.sin(a) * (w / 2 + 0.25), 2.9 + H * 0.7, a, 0.55, 0.05, 0.05);
  }
}
// letters on the roofs, turned along the road, and flat signs high on the walls
function high() {
  let last = { 1: -99, [-1]: -99 };
  for (const b of houses) {
    const f = b.front[0],
      r = dice(b.n + 15000);
    if (!f || f.l < 5) continue;
    const s = (b.s0 + b.s1) / 2,
      x = (f.p[0] + f.q[0]) / 2,
      y = (f.p[1] + f.q[1]) / 2;
    if (b.h > 13 && s - last[b.side] > 34) {
      last[b.side] = s;
      const w = Math.min(f.l * 0.94, 12),
        H = Math.min(w * 0.36, 4.2),
        kind = r.pick(['inn', 'feast', 'gold', 'gem', 'song']),
        turn = r.is(0.5),
        a = turn ? f.a + (b.side > 0 ? 0.5 : -0.5) : f.a,
        X = x - Math.sin(f.a) * (turn ? 3.4 : 1.2),
        Y = y + Math.cos(f.a) * (turn ? 3.4 : 1.2),
        style = r.pick(['open', 'open', 'neon', 'bulbs']);
      sign({ x: X, y: Y, h: b.h + 1.5, a, w, H, d: 0.3, style, shape: 'rect', both: turn, look: lookFor(style, r, kind), seed: r(), mode: r.is(0.4) ? 1 : 0, art: ART[r.pick(['two', 'pic', 'latin'])](firm(r), TRADE[kind], r.is(0.5) ? 'kai' : 'song', r) }); // prettier-ignore
      for (let u = -w / 2 + 0.3; u <= w / 2; u += Math.max(1.4, w / 6)) {
        const p = [X + Math.cos(a) * u - Math.sin(a) * 0.25, Y + Math.sin(a) * u + Math.cos(a) * 0.25];
        bar(p[0], p[1], b.h - 0.6, a, 0.1, H + 2.2, 0.1);
      }
      for (const v of [0.2, 0.55, 0.9]) bar(X - Math.sin(a) * 0.22, Y + Math.cos(a) * 0.22, b.h + 1.5 + H * v, a, w, 0.08, 0.08);
    } else if (r.is(0.4) && b.h > 11.5) {
      const w = Math.min(f.l * 0.8, 7),
        H = r.in(1.6, 2.6),
        style = r.pick(['neon', 'box', 'gilt', 'open']),
        kind = r.pick(KINDS);
      sign({ x: x + Math.sin(f.a) * 0.55, y: y - Math.cos(f.a) * 0.55, h: Math.min(b.h - H - 0.6, 7 + r() * 5), a: f.a, w, H, d: 0.3, style, shape: r.pick(['rect', 'round', 'notch']), look: lookFor(style, r, kind), seed: r(), art: ART.two(firm(r), TRADE[kind], r.is(0.5) ? 'kai' : 'song', r) }); // prettier-ignore
    }
  }
}
// great painted or lit walls where a side of a house stands free towards the road
function gables() {
  for (const b of houses)
    for (const w of b.wall) {
      if (!'xs'.includes(w.k) || w.l < 6 || w.next > b.h - 6) continue;
      const x = (w.p[0] + w.q[0]) / 2,
        y = (w.p[1] + w.q[1]) / 2,
        r = dice(b.n * 13 + 17000),
        foot = Math.max(4.2, w.next + 1),
        W = Math.min(w.l * 0.72, 9),
        H = Math.min(b.h - foot - 1.2, W * r.in(0.5, 1.1));
      if (Math.abs(along(x, y)[1]) > 24 || H < 1.8) continue;
      const kind = r.pick(KINDS),
        style = r.pick(['box', 'neon', 'gilt', 'box', 'open']);
      sign({ x: x + Math.sin(w.a) * 0.3, y: y - Math.cos(w.a) * 0.3, h: foot + (b.h - foot - H) * 0.4, a: w.a, w: W, H, d: 0.24, style, shape: 'rect', look: lookFor(style, r, kind), seed: r(), art: ART.two(firm(r), TRADE[kind], r.is(0.5) ? 'kai' : 'song', r) }); // prettier-ignore
    }
}
export function plan() {
  facades();
  gables();
  hung();
  high();
}
// ---- the two meshes ----
export let meshes = [];
export function build() {
  const g = new THREE.InstancedBufferGeometry(),
    box = new THREE.BoxGeometry(1, 1, 1).translate(0, 0.5, 0);
  g.index = box.index;
  for (const n of ['position', 'normal']) g.setAttribute(n, box.attributes[n]);
  const split = (geo, a, size, names) => {
    const buf = new THREE.InstancedInterleavedBuffer(new Float32Array(a), size);
    names.forEach((n, i) => geo.setAttribute(n, new THREE.InterleavedBufferAttribute(buf, 4, i * 4)));
    geo.instanceCount = a.length / size;
    geo.boundingSphere = new THREE.Sphere(new THREE.Vector3(-2250, 0, 480), 560);
  };
  split(g, panels, 12, ['iA', 'iB', 'iC']);
  const q = new THREE.InstancedBufferGeometry();
  q.setAttribute(
    'position',
    new THREE.BufferAttribute(new Float32Array([-0.5, -0.5, 0, 0.5, -0.5, 0, 0.5, 0.5, 0, -0.5, 0.5, 0]), 3),
  );
  q.setIndex([0, 1, 2, 0, 2, 3]);
  split(q, texts, 16, ['iA', 'iB', 'iU', 'iC']);
  const P = new THREE.Mesh(g, panelMat()),
    T = new THREE.Mesh(q, textMat()),
    H = new THREE.Mesh(g, panelShade());
  T.renderOrder = 5;
  for (const m of [P, T, H]) m.matrixAutoUpdate = false;
  scene.add(P, T);
  shadowScene.add(H);
  meshes = [P, T, H];
  return { panels: panels.length / 12, letters: texts.length / 16, lights: lights.length };
}
export function show(on) {
  for (const m of meshes) m.visible = on;
}
