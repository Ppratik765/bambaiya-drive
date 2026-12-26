// Roofs: the deck behind its parapet, and everything Bangkok keeps up there. roof() furnishes a whole roof from a programme;
// the functions in `plant` place single things where a photo shows them.
import { rnd, inset, insideP, edgeDist, box, rect, clamp, tidy, ccw, circle } from './util.js';
import { H } from './solid.js';
// places rectangles on a roof without overlap, in the frame of its longest side
class Layout {
  constructor(P, holes, keep, seed) {
    this.P = P;
    this.holes = holes;
    this.f = box(P);
    this.r = rnd(seed * 977 + 3);
    this.used = [];
    this.c = Math.cos(this.f.a);
    this.s = Math.sin(this.f.a);
    for (const [x, y, r] of keep) {
      const [p, q] = this.local(x, y);
      this.used.push([p, q, r * 2, r * 2]);
    }
  }
  local(x, y) {
    const dx = x - this.f.x,
      dy = y - this.f.y;
    return [dx * this.c + dy * this.s, -dx * this.s + dy * this.c];
  }
  world(p, q) {
    return [this.f.x + p * this.c - q * this.s, this.f.y + p * this.s + q * this.c];
  }
  free(p, q, L, W, m) {
    for (const [a, b, l, w] of this.used)
      if (Math.abs(p - a) < (L + l) / 2 + 0.5 && Math.abs(q - b) < (W + w) / 2 + 0.5) return false;
    const n = Math.max(1, Math.ceil(Math.max(L, W) / 6));
    for (let i = 0; i <= n; i++)
      for (let j = 0; j <= n; j++) {
        if (i % n && j % n) continue;
        const [x, y] = this.world(p + (i / n - 0.5) * L, q + (j / n - 0.5) * W);
        if (!insideP(this.P, x, y) || edgeDist(this.P, x, y) < m) return false;
        if (this.holes.some((h) => insideP(h, x, y) || edgeDist(h, x, y) < m)) return false;
      }
    return true;
  }
  // near: 0..1 pull towards the middle; edge: along an edge instead
  put(L, W, { m = 0.8, near = 0, tries = 24, turn = true } = {}) {
    for (let i = 0; i < tries; i++) {
      const t = turn && this.r.is(0.35),
        l = t ? W : L,
        w = t ? L : W,
        k = 1 - near * (1 - i / tries),
        p = (this.r() - 0.5) * Math.max(0, this.f.L - l) * k,
        q = (this.r() - 0.5) * Math.max(0, this.f.W - w) * k;
      if (!this.free(p, q, l, w, m)) continue;
      this.used.push([p, q, l, w]);
      const [x, y] = this.world(p, q);
      return { x, y, a: this.f.a + (t ? Math.PI / 2 : 0), L, W };
    }
    return null;
  }
}
// what each programme puts up. area in square metres, r: random numbers
const PROGRAMS = {
  none() {},
  plain(k, l, d, area, r) {
    if (area > 60) hatch(k, l, d);
  },
  // tower offices: big plant room, cooling towers in a row, chillers, ducts, crane, dishes
  office(k, l, d, area, r) {
    const f = l.f,
      core = l.put(clamp(f.L * 0.42, 5, 26), clamp(f.W * 0.36, 4, 14), { near: 0.9, turn: false });
    if (core) {
      const h = r.in(3.6, 5.6);
      k.plantRoom(core.x, core.y, d, { L: core.L, W: core.W, H: h, a: core.a, seed: r() });
      k.liftOverrun(core.x + Math.cos(core.a) * core.L * 0.22, core.y + Math.sin(core.a) * core.L * 0.22, d + h, {
        a: core.a,
        L: Math.min(5.5, core.L * 0.5),
        W: Math.min(4.4, core.W * 0.7),
        H: 3.2,
      });
      if (r.is(0.7))
        k.dish(core.x - Math.cos(core.a) * core.L * 0.3, core.y - Math.sin(core.a) * core.L * 0.3, d + h, r.in(1, 1.7));
      if (r.is(0.6)) k.mast(core.x, core.y, d + h, r.in(8, 18));
    }
    rows(k, l, d, r, clamp(Math.floor(area / 260), 1, 3), area > 500 ? 3.6 : 2.6);
    many(clamp(Math.round(area / 330), 1, 5), () => chill(k, l, d, r));
    ducts(k, l, d, r, clamp(Math.round(area / 220), 1, 7));
    if (area > 380) crane(k, l, d);
    small(k, l, d, r, area / 90);
    if (r.is(0.4)) cell(k, l, d);
  },
  condo(k, l, d, area, r) {
    const f = l.f;
    many(area > 320 ? 2 : 1, () => {
      const c = l.put(clamp(f.L * 0.24, 3.6, 9), clamp(f.W * 0.4, 3.2, 7), { near: 0.7, turn: false });
      if (!c) return;
      const h = r.in(3, 4.4);
      k.plantRoom(c.x, c.y, d, { L: c.L, W: c.W, H: h, a: c.a, seed: r(), style: 'plant-concrete' });
      if (r.is(0.5)) k.tank(c.x, c.y, d + h, r.in(1.1, 1.6), 2.6);
      else k.liftOverrun(c.x, c.y, d + h, { a: c.a, L: c.L * 0.5, W: c.W * 0.6, H: 2.2 });
    });
    if (area > 420 && r.is(0.55)) terrace(k, l, d, r);
    many(clamp(Math.round(area / 160), 1, 4), () => tankAt(k, l, d, r));
    vrfs(k, l, d, r, clamp(Math.round(area / 45), 3, 18));
    small(k, l, d, r, area / 110);
    if (r.is(0.5)) cell(k, l, d);
  },
  hotel(k, l, d, area, r) {
    if (area > 260) terrace(k, l, d, r);
    PROGRAMS.office(k, l, d, area * 0.7, r);
    many(2, () => tankAt(k, l, d, r));
  },
  // shopping centres and other wide low roofs
  mall(k, l, d, area, r) {
    many(clamp(Math.round(area / 1400), 1, 14), () => {
      const c = l.put(r.in(7, 16), r.in(5, 9), { tries: 12 });
      if (c)
        k.plantRoom(c.x, c.y, d, {
          L: c.L,
          W: c.W,
          H: r.in(3, 5),
          a: c.a,
          seed: r(),
          style: r.pick(['plant-louvre', 'plant-metal', 'plant-concrete']),
        });
    });
    if (area > 900) {
      const s = l.put(Math.min(l.f.L * 0.32, 34), Math.min(l.f.W * 0.24, 15), { tries: 20 });
      if (s) (r.is(0.55) ? k.solar : k.skylight).call(k, rect(s.x, s.y, s.L, s.W, s.a), d, { a: s.a });
    }
    rows(k, l, d, r, clamp(Math.round(area / 900), 1, 14), 4.2);
    many(clamp(Math.round(area / 520), 1, 30), () => chill(k, l, d, r));
    ducts(k, l, d, r, clamp(Math.round(area / 260), 2, 70));
    vrfs(k, l, d, r, clamp(Math.round(area / 110), 3, 130));
    small(k, l, d, r, Math.min(area / 160, 130));
  },
  // flat roofs of walk-ups and small blocks: tanks, washing, a stair hut
  small(k, l, d, area, r) {
    const f = l.f;
    if (area > 45) {
      const c = l.put(Math.min(3.4, f.L * 0.5), Math.min(2.7, f.W * 0.5), { near: 0.3, turn: false });
      if (c) k.stairHut(c.x, c.y, d, { a: c.a, L: c.L, W: c.W });
    }
    many(clamp(Math.round(area / 90), 1, 4), () => tankAt(k, l, d, r, true));
    if (area > 70) vrfs(k, l, d, r, clamp(Math.round(area / 50), 1, 8));
    if (r.is(0.5)) {
      const w = l.put(3.2, 0.9);
      if (w) k.part('washing', w.x, w.y, d, { a: w.a });
    }
    if (r.is(0.5)) {
      const q = l.put(1.4, 1.4, { m: 0.4 });
      if (q) k.dish(q.x, q.y, d, r.in(0.5, 0.95));
    }
    if (area > 120 && r.is(0.35)) cell(k, l, d);
    greens(k, l, d, r, area > 60 ? r.int(1, 5) : 1);
  },
  garden(k, l, d, area, r) {
    terrace(k, l, d, r);
    greens(k, l, d, r, clamp(Math.round(area / 25), 3, 40));
  },
};
const many = (n, f) => {
  for (let i = 0; i < n; i++) f(i);
};
const hatch = (k, l, d) => {
  const h = l.put(1.6, 1.6);
  if (h) k.part('hatch', h.x, h.y, d, { a: h.a, s: 1.4, color: 0xa9adae });
};
const cell = (k, l, d) => {
  const c = l.put(1.8, 1.8, { m: 0.5 });
  if (c) k.part('cell', c.x, c.y, d, { a: c.a });
};
const crane = (k, l, d) => {
  const c = l.put(5, 3.4, { m: 1.2 });
  if (c) k.gondola(c.x, c.y, d, { a: c.a });
};
const tankAt = (k, l, d, r, low) => {
  const q = r.in(0.75, low ? 1.05 : 1.6),
    c = l.put(q * 2.1, q * 2.1, { m: 0.5 });
  if (c) k.tank(c.x, c.y, d, q, q * 2.1, { steel: r.is(0.65) });
};
const chill = (k, l, d, r) => {
  const n = r.pick([4.6, 6.2, 8.4]),
    c = l.put(n + 0.6, 2.9);
  if (c) k.chiller(c.x, c.y, d, { a: c.a, L: n });
};
// cooling towers stand in rows of equals
const rows = (k, l, d, r, n, s) =>
  many(n, () => {
    const m = r.int(2, 5),
      round = r.is(0.4),
      z = s * r.in(0.8, 1.15);
    for (let q = m; q >= 1; q--) {
      const c = l.put(q * (z + 0.35), z + 0.5, { tries: 10 });
      if (!c) continue;
      for (let i = 0; i < q; i++) {
        const t = (i - (q - 1) / 2) * (z + 0.35),
          x = c.x + Math.cos(c.a) * t,
          y = c.y + Math.sin(c.a) * t;
        if (round) k.coolingTower(x, y, d + 0.5, z / 2, { h: z * 0.95 });
        else k.coolingCell(x, y, d + 0.4, z, { a: c.a, h: z * 1.05 });
      }
      break;
    }
  });
const ducts = (k, l, d, r, n) =>
  many(n, () => {
    const L = r.in(5, 16),
      w = r.in(0.6, 1.5),
      c = l.put(L, w + 0.3, { tries: 10, m: 0.6 });
    if (!c) return;
    const e = [Math.cos(c.a) * L * 0.5, Math.sin(c.a) * L * 0.5];
    if (r.is(0.4)) k.pipes([[c.x - e[0], c.y - e[1]], [c.x + e[0], c.y + e[1]]], d, { w: w * 0.9 }); // prettier-ignore
    else k.duct([[c.x - e[0], c.y - e[1]], [c.x + e[0], c.y + e[1]]], d, { w, h: w * 0.8 }); // prettier-ignore
  });
const vrfs = (k, l, d, r, n) => {
  while (n > 0) {
    const m = Math.min(n, r.int(2, 6)),
      c = l.put(m * 1.12, 1, { tries: 10, m: 0.5 });
    n -= m;
    if (!c) continue;
    for (let i = 0; i < m; i++) {
      const t = (i - (m - 1) / 2) * 1.12;
      k.part('vrf', c.x + Math.cos(c.a) * t, c.y + Math.sin(c.a) * t, d, { a: c.a });
    }
  }
};
const small = (k, l, d, r, n) =>
  many(Math.round(n), () => {
    const c = l.put(0.8, 0.8, { m: 0.4, tries: 6 });
    if (c)
      k.part(r.pick(['turbine', 'mushroom', 'mushroom', 'hatch']), c.x, c.y, d, {
        a: c.a,
        s: r.in(0.8, 1.6),
        color: r.pick([0xb8bcbc, 0xd4d4cc, 0x9a9c98]),
      });
  });
const GREEN = [0x4a7a30, 0x3a6528, 0x6a8a3a, 0x557f45];
const greens = (k, l, d, r, n) =>
  many(n, () => {
    const c = l.put(0.9, 0.9, { m: 0.25, tries: 6 });
    if (c) k.shrub(c.x, c.y, d, r.in(0.6, 1.5), r.pick(GREEN));
  });
// pool with loungers, parasols and palms on a deck
const terrace = (k, l, d, r) => {
  const f = l.f,
    L = clamp(f.L * 0.5, 9, 26),
    W = clamp(f.W * 0.55, 6, 13),
    c = l.put(L, W, { tries: 40, m: 0.9 });
  if (!c) return;
  k.poolDeck(c.x, c.y, d, { L, W, a: c.a, seed: r() });
};

// o: { program, parapet: height, thick, surface: style, cap: colour, holes, keep: [[x, y, r]], beacons, seed, deck }
// y is the top of the wall below; the deck lies a parapet's height under it. Returns { deck, inner } for adding things by hand.
export function roof(k, foot, y, o = {}) {
  const P = tidy(ccw(foot)),
    area = Math.abs(area2of(P)),
    ph = o.parapet ?? clamp(0.5 + area / 400, 0.55, 1.25),
    th = o.thick ?? (area > 250 ? 0.32 : 0.18),
    deck = o.deck ?? y - ph,
    seed = o.seed ?? (k.made++ * 0.618) % 1,
    inner = ph > 0.05 && P.length > 2 ? inset(P, th) : P,
    r = rnd(seed * 71 + 1);
  k.flat(inner, deck, o.surface || r.pick(['roof-screed', 'roof-gravel', 'roof-membrane']), {
    holes: o.holes,
    seed,
    tint: o.tint,
  });
  if (ph > 0.05) {
    const st = o.edge || 'parapet',
      tint = o.edgeTint;
    // seen from inside the roof, so the outline runs the other way
    k.wall([...inner].reverse(), deck, y, st, { closed: true, up: true, blank: true, relief: false, seed, tint });
    k.ring(P, inner, y, st === 'parapet' ? 'coping' : o.cap || 'coping', { tint, seed });
  }
  if (area > 14 && o.program !== 'none') {
    const l = new Layout(inner, o.holes || [], o.keep || [], seed),
      go = PROGRAMS[o.program || (area > 1500 ? 'mall' : area > 260 ? 'condo' : 'small')];
    if (!go) throw new Error(`roof program "${o.program}" is not one of ${Object.keys(PROGRAMS).join(', ')}`);
    go(k, l, deck, area, l.r);
  }
  if (o.beacons ?? y > 48) {
    const b = box(P),
      C = [];
    for (const [cx, cy] of rect(b.x, b.y, b.L, b.W, b.a)) {
      let best = null,
        m = 1e9;
      for (const p of inset(P, 0.4)) {
        const q = Math.hypot(p[0] - cx, p[1] - cy);
        if (q < m) ((m = q), (best = p));
      }
      if (best && !C.includes(best)) C.push(best);
    }
    const phase = r();
    C.forEach(([x, y_]) => k.beacon(x, y_, y, { phase, period: y > 150 ? 1.9 : 1.5, size: y > 150 ? 0.8 : 0.55 }));
  }
  return { deck, inner };
}
const area2of = (P) => P.reduce((a, p, i) => a + p[0] * P[(i + 1) % P.length][1] - P[(i + 1) % P.length][0] * p[1], 0) / 2;
// copies along a line, each about `step` long
const run = (P, step, f) => {
  for (let i = 1; i < P.length; i++) {
    const [a, b] = [P[i - 1], P[i]],
      l = Math.hypot(b[0] - a[0], b[1] - a[1]),
      n = Math.max(1, Math.round(l / step)),
      ang = Math.atan2(b[1] - a[1], b[0] - a[0]);
    for (let j = 0; j < n; j++) f(a[0] + ((b[0] - a[0]) * (j + 0.5)) / n, a[1] + ((b[1] - a[1]) * (j + 0.5)) / n, ang, l / n);
  }
};
// All of these are methods of the kit. x, y: plan metres; h: the deck they stand on; a: direction of their length
export const plant = {
  coolingTower(x, y, h, r = 1.8, { h: H_ = r * 1.9, color = 0xd9d6c8, a = 0 } = {}) {
    return this.part('coolRound', x, y, h, { a, size: [r, H_, r], color });
  },
  coolingCell(x, y, h, s = 3, { h: H_ = s, color = 0xcfcfc6, a = 0 } = {}) {
    return this.part('coolSquare', x, y, h, { a, size: [s, H_, s], color });
  },
  chiller(x, y, h, { L = 6.2, W = 2.3, H: H_ = 2.4, a = 0, color = 0xc9c8bc } = {}) {
    return this.part('chiller', x, y, h, { a, size: [L, H_, W], color });
  },
  tank(x, y, h, r = 1.1, H_ = r * 2, { steel = true, color } = {}) {
    return this.part(steel ? 'tank' : 'tankPlastic', x, y, h, {
      size: [r, H_, r],
      color: color ?? (steel ? 0xc6cacc : [0x2f5f9a, 0x1f7a6a, 0xb9a98a][this.made % 3]),
    });
  },
  // sheet-metal duct along plan points
  duct(P, h, { w = 1, h: H_ = 0.8, color = 0xb4b8ba } = {}) {
    run(P, 1.9, (x, y, a, l) => this.part('duct', x, y, h, { a, size: [l, H_ / 0.65, w], color }));
    return this;
  },
  pipes(P, h, { w = 1 } = {}) {
    run(P, 3, (x, y, a, l) => this.part('pipes', x, y, h, { a, size: [l, Math.max(0.8, w), w] }));
    return this;
  },
  // box with louvred walls and its own little roof
  plantRoom(x, y, h, { L = 10, W = 6, H: H_ = 4, a = 0, style = 'plant-louvre', seed = (this.made++ * 0.618) % 1, tint } = {}) {
    const P = rect(x, y, L, W, a);
    this.tower(P, h, h + H_, style, { seed, tint, roof: { program: 'none', parapet: 0.3, beacons: false, seed } });
    this.part('vrf', x + Math.cos(a) * L * 0.3, y + Math.sin(a) * L * 0.3, h + H_ - 0.3, { a });
    this.part('mushroom', x - Math.cos(a) * L * 0.25, y - Math.sin(a) * L * 0.25, h + H_ - 0.3, { s: 1.6 });
    return this;
  },
  liftOverrun(x, y, h, { L = 5, W = 4, H: H_ = 3, a = 0, tint } = {}) {
    this.tower(rect(x, y, L, W, a), h, h + H_, 'plant-concrete', { tint, roof: { program: 'none', parapet: 0, beacons: false } });
    return this;
  },
  stairHut(x, y, h, { L = 3.2, W = 2.6, H: H_ = 2.5, a = 0, tint } = {}) {
    this.tower(rect(x, y, L, W, a), h, h + H_, 'stair-hut', {
      tint,
      up: true,
      roof: { program: 'none', parapet: 0, beacons: false },
    });
    return this;
  },
  // solar modules filling a polygon; a: direction of the rows (default: facing south)
  solar(P, h, { a = 0, pitch = 2.6 } = {}) {
    const f = box(P),
      R = Math.hypot(f.L, f.W) / 2,
      c = Math.cos(a),
      s = Math.sin(a);
    for (let q = -R; q < R; q += pitch)
      for (let p = -R; p < R; p += 8.4) {
        const x = f.x + p * c - q * s,
          y = f.y + p * s + q * c,
          ok = [-4, 0, 4].every((t) => insideP(P, x + t * c, y + t * s));
        if (ok) this.part('solar', x, y, h, { a, size: [4, 1.5, 2] });
      }
    return this;
  },
  // ridge skylight over a mall's atrium
  skylight(P, h, { a = box(P).a, H: H_ = 1.8 } = {}) {
    const f = box(P);
    return this.solid((b) => {
      b.at(f.x, f.y, a, h).ink(0xd8dad6, H.white).box(0, 0, 0, f.L, 0.6, f.W);
      const n = Math.max(1, Math.round(f.W / 5)),
        w = f.W / n;
      for (let i = 0; i < n; i++) {
        const z = -f.W / 2 + w * (i + 0.5);
        b.push().move(0, 0.6, z);
        for (const s of [-1, 1]) {
          const q = [[(-f.L / 2) * s, 0, (w / 2) * s], [(f.L / 2) * s, 0, (w / 2) * s], [(f.L / 2) * s, H_, 0], [(-f.L / 2) * s, H_, 0]]; // prettier-ignore
          b.ink(0x5a7076, H.glass).quad(...q.map((p) => b.P(...p)), null, [[0, 0], [f.L, 0], [f.L, w / 2], [0, w / 2]]); // prettier-ignore
        }
        b.pop();
      }
    });
  },
  // timber deck with a lit pool, loungers, parasols and palms
  poolDeck(x, y, h, { L = 18, W = 9, a = 0, seed = 0.5 } = {}) {
    const r = rnd(seed * 311),
      c = Math.cos(a),
      s = Math.sin(a),
      at = (p, q) => [x + p * c - q * s, y + p * s + q * c],
      pl = L * 0.72,
      pw = W * 0.42,
      off = -W * 0.2;
    this.tower(rect(x, y, L, W, a), h, h + 0.45, 'coping', { blank: true, up: true, relief: false, roof: false });
    const hole = rect(...at(0, off), pl, pw, a);
    this.flat(rect(x, y, L, W, a), h + 0.45, 'roof-deck', { a, holes: [hole], seed });
    this.flat(hole, h + 0.36, 'pool', { a, seed });
    this.ring(rect(...at(0, off), pl + 0.7, pw + 0.7, a), hole, h + 0.47, 'coping');
    const n = Math.floor(L / 2.1);
    for (let i = 0; i < n; i++) {
      const p = (i + 0.5 - n / 2) * 2.1,
        [px, py] = at(p, W * 0.24);
      this.part('lounger', px, py, h + 0.45, { a: a + Math.PI, seed: r() });
      if (i % 2) this.part('parasol', ...at(p + 1, W * 0.31), h + 0.45, { color: 0xe6ddca, s: 0.85 });
    }
    for (const [p, q] of [[-0.46, 0.42], [0.46, 0.42], [-0.46, -0.4], [0.46, -0.4], [0.1, 0.44]]) this.palm(...at(p * L, q * W), h + 0.45, r.in(3.2, 5.5)); // prettier-ignore
    this.fence([at(-L / 2, -W / 2), at(L / 2, -W / 2)], h + 0.45, { glass: true });
    this.glow(...at(0, off), Math.max(pl, pw) * 0.62, 0x39c8d8, 1.4, h + 0.6);
    for (let i = 0; i < 6; i++)
      this.lamp(...at((i - 2.5) * L * 0.18, W * 0.44), h + 0.9, { color: 0xffc27a, size: 0.12, power: 1.1 });
    return this;
  },
  garden(P, h, { trees = 0.02, shrubs = 0.12, seed = 0.4, grass = 'lawn', tall = [3, 6] } = {}) {
    const r = rnd(seed * 517),
      f = box(P);
    if (grass) this.flat(P, h, grass);
    const n = f.L * f.W;
    many(Math.round(n * shrubs), () => {
      const x = f.x + (r() - 0.5) * f.L,
        y = f.y + (r() - 0.5) * f.L;
      if (insideP(P, x, y) && edgeDist(P, x, y) > 0.4) this.shrub(x, y, h, r.in(0.6, 1.6), r.pick(GREEN));
    });
    many(Math.round(n * trees), () => {
      const x = f.x + (r() - 0.5) * f.L,
        y = f.y + (r() - 0.5) * f.L;
      if (insideP(P, x, y) && edgeDist(P, x, y) > 1)
        r.is(0.3) ? this.palm(x, y, h, r.in(...tall)) : this.tree(x, y, h, r.in(...tall));
    });
    return this;
  },
  helipad(x, y, h, r = 10, { a = 0, color = 0x5a6468, surface = 'helipad' } = {}) {
    this.tower(circle(x, y, r, 40), h, h + 0.7, 'coping', { blank: true, up: true, relief: false, roof: false });
    this.flat(circle(x, y, r, 40), h + 0.7, surface, { a });
    this.solid((b) => {
      b.at(x, y, a, h + 0.74).ink(0xf2f0e6, H.plain);
      const bar = (x0, z0, x1, z1) => b.quad(b.P(x0, 0, z1), b.P(x1, 0, z1), b.P(x1, 0, z0), b.P(x0, 0, z0));
      const s = r * 0.3;
      bar(-s * 0.75, -s, -s * 0.4, s);
      bar(s * 0.4, -s, s * 0.75, s);
      bar(-s * 0.4, -s * 0.17, s * 0.4, s * 0.17);
      for (const [q, col] of [[r * 0.62, 0xe8b820], [r * 0.93, 0xf2f0e6]]) {
        b.ink(col, H.plain);
        for (let i = 0; i < 48; i++) {
          const p = (i / 48) * 6.28319, t = ((i + 1) / 48) * 6.28319, w = r * 0.035;
          b.quad(b.P(Math.cos(p) * q, 0, Math.sin(p) * q), b.P(Math.cos(p) * (q - w), 0, Math.sin(p) * (q - w)), b.P(Math.cos(t) * (q - w), 0, Math.sin(t) * (q - w)), b.P(Math.cos(t) * q, 0, Math.sin(t) * q));
        }
      }
    }); // prettier-ignore
    for (let i = 0; i < 12; i++)
      this.lamp(x + Math.cos(i * 0.5236) * r, y + Math.sin(i * 0.5236) * r, h + 0.95, {
        color: 0x7dff9a,
        size: 0.12,
        power: 1.4,
      });
    return this;
  },
  mast(x, y, h, H_ = 14, { w = clamp(H_ * 0.08, 0.7, 1.6), color, beacon = true } = {}) {
    // painted in red and white bands when tall
    const n = color ? 1 : Math.max(1, Math.round(H_ / 5));
    if (n === 1) this.part('mast', x, y, h, { size: [w, H_, w], color: color ?? 0xb8bcbc });
    else {
      this.part('mast', x, y, h, { size: [w, H_, w], color: 0xb03a28 });
      this.part('pole', x, y, h + H_ * 0.5, { size: [0.07, H_ * 0.62, 0.07], color: 0xe4e2da });
    }
    if (beacon) this.beacon(x, y, h + H_ * (n === 1 ? 1 : 1.12), { size: 0.5 });
    return this;
  },
  pole(x, y, h, H_ = 6, r = 0.06, color = 0xb8bcbc) {
    return this.part('pole', x, y, h, { size: [r, H_, r], color });
  },
  dish(x, y, h, r = 1.2, { face = 215, color = 0xd6d6d0 } = {}) {
    return this.part('bigDish', x, y, h, { face, s: r, color });
  },
  gondola(x, y, h, { a = 0, color = 0xc98a22 } = {}) {
    return this.part('crane', x, y, h, { a, color });
  },
  tree(x, y, h, H_ = 6, color = GREEN[this.made % 4]) {
    return this.part('tree', x, y, h, { a: (this.made * 2.4) % 6.28, size: [H_ * 0.95, H_, H_ * 0.95], color });
  },
  palm(x, y, h, H_ = 7) {
    return this.part('palm', x, y, h, { a: (this.made * 2.4) % 6.28, size: [Math.max(H_, 5.5), H_, Math.max(H_, 5.5)] });
  },
  shrub(x, y, h, s = 1, color = GREEN[this.made % 4]) {
    return this.part('shrub', x, y, h, { a: (this.made * 2.4) % 6.28, s, color });
  },
  // balustrade along plan points
  fence(P, h, { glass = false, H: H_ = 1.1, color = 0x8a8e90 } = {}) {
    run(P, glass ? 1.5 : 2.4, (x, y, a, l) => this.part(glass ? 'fenceGlass' : 'fence', x, y, h, { a, size: [l, H_, 1], color }));
    return this;
  },
  // string of bulbs between two points
  bulbs(a, b, { n = 10, sag = 0.6, color = 0xffc070, size = 0.1 } = {}) {
    for (let i = 0; i <= n; i++) {
      const t = i / n;
      this.lamp(a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t - sag * 4 * t * (1 - t), {
        color,
        size,
        power: 1.2,
      });
    }
    return this;
  },
};
