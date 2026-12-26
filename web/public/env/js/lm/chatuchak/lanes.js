// Below the roofs: stalls on both sides of every alley, what they hang out and pile up in front, posts and lamps, and the tents in the lane.
// Everything here is seen from close by only.
import { W, C, B, PITCH } from './plan.js';
import { PIECES, LANE, H, at, front, rail, dice } from './sheds.js';
import { S } from './skin.js';
import { PLACE, wide } from './signs.js';
import { sign } from './halls.js';
import { lin } from './models.js';
const IN = 1.15;
const CLOTH = [0xd9d3c6, 0x2a3350, 0x9c2f2f, 0x2f5a46, 0xd8a23a, 0x6a3a6a, 0x3a6f8a, 0xc87a8a, 0x3a3a3c, 0xe9e4da, 0x8a5a34, 0x5f7f4a].map(lin), // prettier-ignore
  UNIT = [0xd9d6cc, 0xc9c5b9, 0xe4e2da, 0xb5b0a3, 0xcfc4ae].map(lin),
  GREEN = [0x4f7f2a, 0x3b6a26, 0x6f9238, 0x587a3c, 0x7a5a3a].map(lin),
  PETAL = [0xd83a6a, 0xf0b21c, 0xe8622a, 0xf4f0ea, 0x9a3ab0, 0xe83a3a].map(lin),
  FRUIT = [0xd98a1c, 0xc23a24, 0x7fa032, 0xe0b83a, 0x8a5a2a].map(lin);
const SHIRT = [0xf0eee8, 0xf0eee8, 0x26262a, 0x2c4a7a, 0xc23a3a, 0xe0b84a, 0x5a8a6a, 0xd88aa0, 0x8aa8c8, 0x6a6a6c].map(lin); // prettier-ignore
const pick = (r, a) => a[Math.floor(r() * a.length)];
// a place in a block for a copy: along the shed, across it, turned
const spot = (b, u, v) => b.f(u, v);
// whether shed i of a block ends at u on one of the wide alleys
const wideAt = (b, i, u) => b.caps.some(([c, w, rows]) => rows.includes(i) && Math.abs(Math.abs(c - u) - w / 2) < 1);
export function* lanes(blocks, K) {
  const r = dice(90210);
  let sec = 0;
  for (let bi = 0; bi < PIECES.length; bi++) {
    const { b, sheds, caps } = PIECES[bi],
      m = blocks(bi);
    for (const p of sheds) {
      const l = p.u1 - p.u0,
        mid = (p.u0 + p.u1) / 2,
        lit = b.name === 'south' || (bi < 2 && p.r % 3 === 0) ? 1 : 0;
      for (const s of [1, -1]) {
        // stalls along the alley, a board above them
        at(m, b, mid, p.v + s * IN, s > 0 ? 0 : Math.PI, p.y + 0.12);
        front(m, l, 2.55, (p.seed + (s > 0 ? 0.31 : 0)) % 1, lit);
        m.ink([0xa79c88, 0x8f8a7c, 0xb7ab95, 0x7d8a86][(p.k + (s > 0 ? 1 : 0)) % 4], S.board).panel(2.5, r());
        m.poly([[-l / 2, 2.55, 0], [l / 2, 2.55, 0], [l / 2, H.shoulder - 0.15, 0], [-l / 2, H.shoulder - 0.15, 0]]); // prettier-ignore
        for (let u = -l / 2 + 1.4; u < l / 2 - 1; u += 2.5) {
          // a sign over the stall, or a small one that sticks out into the alley
          const q = r(),
            i = PLACE.stall + Math.floor(r() * PLACE.stalls);
          if (q < 0.34) sign(m, i, 0.36, u, 2.66 + r() * 0.2, 0.06, r() < 0.4 ? 0.6 : 0);
          else if (q < 0.5) {
            m.push()
              .move(u, 2.62 + r() * 0.3, 0.42)
              .turn(Math.PI / 2);
            sign(m, i, 0.2, 0, 0, 0.012, 0.5, 0.78).turn(Math.PI);
            sign(m, i, 0.2, 0, 0, 0.012, 0.5, 0.78).pop();
          }
        }
        // the head of the row, on the crossing alley
        for (const z of [2.33, -2.33]) {
          at(m, b, s > 0 ? p.u1 : p.u0, p.v + z, s > 0 ? Math.PI / 2 : -Math.PI / 2, 0.12);
          front(m, 2.35, 2.7, r(), lit);
          if (r() < 0.4) sign(m, PLACE.stall + Math.floor(r() * PLACE.stalls), 0.36, 0, 2.78, 0.05, r() < 0.4 ? 0.6 : 0);
          // wares spill out into the wide alleys
          const u = s > 0 ? p.u1 : p.u0;
          if (wideAt(b, p.r, u) && r() < 0.62) {
            const q = r(),
              kind = q < 0.34 ? 'rack' : q < 0.66 ? 'table' : q < 0.86 ? 'basket' : 'bags';
            K.put(kind, ...spot(b, u + s * 0.5, p.v + z + (r() - 0.5) * 0.7), 0.12, b.f.a + (s * Math.PI) / 2, pick(r, kind === 'rack' || kind === 'bags' ? CLOTH : FRUIT), { seed: r(), s: 0.9 }); // prettier-ignore
          }
        }
      }
      // posts and tie beams
      m.at(...b.f(mid, p.v), b.f.a, 0.1)
        .ink(0x6f6a62, S.steel)
        .panel(0, 0);
      for (let u = -l / 2 + 0.06; u < l / 2 + 0.05; u += Math.max(3.7, (l - 0.12) / Math.max(1, Math.round(l / 5)))) {
        for (const z of [IN, -IN]) m.box(u, 0, z, 0.09, H.shoulder, 0.09, 1, { lid: false });
        m.box(u, 3.55, 0, 0.06, 0.1, 2 * IN, 1, { lid: false, bottom: true });
      }
      // a tube of light every few metres, burning by day too
      m.ink(0xf2f6f4, S.lamp).panel(1, 0);
      for (let u = -l / 2 + 1.5; u < l / 2 - 1; u += 5) m.box(u + r(), 3.46, 0, 1.2, 0.05, 0.05, 1, { bottom: true });
      // cloth strung under the roof here and there, cables along it
      for (let u = -l / 2 + 1; u < l / 2 - 3; u += 3.4)
        if (r() < 0.24) {
          const c = pick(r, [0xe9e4d6, 0xd8cdb4, 0x9fb6bc, 0xc98a6a, 0xb8c49a]),
            w = 2.2 + r(),
            y = 3.1 + r() * 0.3;
          m.ink(c, S.canvas).panel(0, 0);
          m.poly([[u, y, 1.05], [u + w, y + 0.1, 1.05], [u + w, y - 0.14, 0], [u, y - 0.2, 0]]); // prettier-ignore
          m.poly([[u, y - 0.2, 0], [u + w, y - 0.14, 0], [u + w, y + 0.06, -1.05], [u, y, -1.05]]); // prettier-ignore
        }
      m.ink(0x1c1c1c, S.steel).panel(0, 0);
      m.rod([-l / 2, 3.64, 0.7], [l / 2, 3.64, 0.7], 0.018, 0.018, 3).rod([-l / 2, 3.66, 0.62], [l / 2, 3.66, 0.62], 0.012, 0.012, 3); // prettier-ignore
      // what stands in front of the stalls
      for (let u = p.u0 + 0.9; u < p.u1 - 0.8; u += 1.5 + r() * 1.6)
        for (const s of [1, -1]) {
          if (r() < 0.42) K.put('hung', ...spot(b, u + 0.9, p.v + s * (IN - 0.1)), 0.14 + r() * 0.12, b.f.a + (s > 0 ? 0 : Math.PI), pick(r, CLOTH), { seed: r(), s: 0.8 + r() * 0.25, sy: 1, sz: 1 }); // prettier-ignore
          if (r() < 0.36) continue;
          const q = r(),
            a = b.f.a + (s > 0 ? 0 : Math.PI),
            [e, n] = spot(b, u + r() * 0.5, p.v + s * (IN - 0.3)),
            seed = r();
          if (q < 0.32) K.put('rack', e, n, 0.12, a + (r() - 0.5) * 0.1, pick(r, CLOTH), { seed, s: 0.92 });
          else if (q < 0.66) K.put('table', e, n, 0.12, a, pick(r, FRUIT), { seed, s: 0.8, sz: 0.62, sy: 1 });
          else if (q < 0.84) K.put('basket', e, n, 0.12, a + r() * 6, pick(r, FRUIT), { seed, s: 0.85 });
          else K.put('bags', e, n, 0.12, a + r() * 6, pick(r, CLOTH), { seed, s: 0.9 });
        }
      // cooling units in the gutters between the roofs
      for (let u = p.u0 + 0.6; u < p.u1 - 0.5; u += 1.25 + r() * 1.9) {
        const s = r() < 0.55 ? 1 : -1,
          off = PITCH / 2 - 0.42 - r() * 0.75,
          q = r();
        const o = [...spot(b, u, p.v + s * off), H.gutter + p.y + (PITCH / 2 - off) * 0.4];
        if (q < 0.76) {
          const a = b.f.a + (r() < 0.75 ? 0 : Math.PI / 2) + (r() < 0.5 ? Math.PI : 0),
            c = pick(r, UNIT),
            z = { s: 0.85 + r() * 0.35 };
          K.put('ac', ...o, a, c, z);
          K.put('acNear', ...o, a, c, z);
        } else if (q < 0.94)
          K.put('junk', ...o, b.f.a + r(), pick(r, [...UNIT, lin(0x6a4a3a), lin(0x4a4a4c)]), { s: 0.7 + r() * 0.8, seed: r() });
      }
    }
    // numbers of the sections where an alley meets the lane or the road
    for (const c of caps) {
      const R = b.rows,
        ends = [[R[0][0] + 3.6, 1], [R[R.length - 1][0] - 3.6, -1]]; // prettier-ignore
      for (const [v, s] of ends)
        if (Math.abs(c.v - v) < 4 && c.w > 2.4) {
          at(m, b, c.u, v, s > 0 ? Math.PI : 0, 0);
          m.move(0, 0, 0.35);
          sign(m, PLACE.section + (sec++ % 27), 0.62, 0, 3.3, 0, 1, Math.min(c.w, 0.62 * wide(PLACE.section)));
        }
      m.at(...b.f(c.u, c.v), b.f.a, 0.1)
        .ink(0x6f6a62, S.steel)
        .panel(0, 0);
      for (const z of [3.4, -3.4]) m.box(0, H.cap - 0.35, z, c.w, 0.12, 0.1, 1, { bottom: true });
      m.ink(0xf2f6f4, S.lamp)
        .panel(1, 0)
        .box(0, H.cap - 0.5, 0, 0.05, 0.05, 1.4, 1, { bottom: true });
    }
    yield;
  }
  yield* ring(blocks(1), K, r);
  outside(K, r);
  souls(K);
}
// the lane: posts and ribs of the canopies, tents and umbrellas down the middle, food and flowers
function* ring(m, K, r) {
  for (const P of [LANE.inner, LANE.outer, LANE.inner2, LANE.outer2]) {
    const R = rail(P);
    for (let i = 1; i < R.length; i++) {
      const [p, q] = [R[i - 1], R[i]],
        l = q.s - p.s,
        a = Math.atan2(q.p[1] - p.p[1], q.p[0] - p.p[0]);
      for (let s = 0.4; s < l; s += 4.6) {
        const t = s / l;
        m.at(p.p[0] + (q.p[0] - p.p[0]) * t, p.p[1] + (q.p[1] - p.p[1]) * t, a, 0.08);
        m.ink(0x5c7f7c, S.steel).panel(0, 0);
        for (const z of [2.7, -2.7])
          m.rod([0, 0, z], [0, 4.65, z], 0.06, 0.06, 6).rod([0, 3.7, z], [0, 4.7, z * 0.62], 0.035, 0.035, 4);
        m.wire([[0, 4.3, 3.1], [0, 4.85, 2.45], [0, 5.28, 1.4], [0, 5.42, 0], [0, 5.28, -1.4], [0, 4.85, -2.45], [0, 4.3, -3.1]], 0.035, 4); // prettier-ignore
        m.rod([0, 4.55, 2.8], [0, 4.55, -2.8], 0.025, 0.025, 4);
        const [x, n] = [p.p[0] + ((q.p[0] - p.p[0]) * t), p.p[1] + (q.p[1] - p.p[1]) * t]; // prettier-ignore
        for (const o of [-1.8, 1.8]) K.put('bulb', x - Math.sin(a) * o, n + Math.cos(a) * o, 4.1, 0, [1, 1, 1]);
      }
      yield;
    }
  }
  const R = rail(LANE.mid),
    walk = (from, to, step, f) => {
      for (let i = 1; i < R.length; i++) {
        const [p, q] = [R[i - 1], R[i]],
          l = q.s - p.s;
        for (let s = 3; s < l - 3; s += step * (0.8 + r() * 0.4)) {
          if (p.s + s < from || p.s + s > to) continue;
          const t = s / l,
            a = Math.atan2(q.p[1] - p.p[1], q.p[0] - p.p[0]);
          f((o) => [p.p[0] + (q.p[0] - p.p[0]) * t - Math.sin(a) * o, p.p[1] + (q.p[1] - p.p[1]) * t + Math.cos(a) * o], a, p.s + s); // prettier-ignore
        }
      }
    },
    TOWERAT = R[1].s + Math.hypot(W(52, 0)[0] - LANE.mid[1][0], W(52, 0)[1] - LANE.mid[1][1]);
  const TENT = [0xf2f0ea, 0xf2f0ea, 0xe8e4da, 0x3f7fb8, 0xe58aa4, 0xf0d060].map(lin),
    BROLLY = [0xc23a34, 0x2f6fb0, 0xf0c22c, 0x2f8a56, 0xe8e4da, 0xe07a2a, 0xd85a8a].map(lin);
  walk(0, R.at(-1).s, 3.4, (at, a, s) => {
    if (Math.abs(s - TOWERAT) < 12) return;
    const busy = s > TOWERAT ? 0.95 : 0.66,
      o = (r() < 0.5 ? 1 : -1) * (0.7 + r() * 1.1);
    if (r() < busy) {
      const tent = r() < 0.55,
        c = tent ? pick(r, TENT) : pick(r, BROLLY);
      K.put(tent ? 'tent' : 'umbrella', ...at(o), 0.09, a + (r() - 0.5) * 0.12, c, {
        seed: r(),
        s: tent ? 0.95 + r() * 0.4 : 1.05 + r() * 0.35,
        sy: 1,
      });
      for (const k of [1, -1]) if (r() < 0.8) K.put(r() < 0.5 ? 'table' : 'basket', ...at(o + k * 1.05), 0.09, a + (k > 0 ? Math.PI : 0), pick(r, FRUIT), { seed: r() }); // prettier-ignore
      if (r() < 0.5) K.put('bulb', ...at(o), 2.05, 0, [1, 1, 1]);
    }
  });
  // strings of bulbs from canopy to canopy
  walk(0, R.at(-1).s, 8.6, (at, a, s) => {
    if (Math.abs(s - TOWERAT) < 9) return;
    const H = (t) => 4.62 - 0.75 * (1 - t * t),
      O = [-4, -3, -2, -1, 0, 1, 2, 3, 4].map((i) => i / 4);
    m.at(0, 0).ink(0x1c1c1c, S.steel).panel(0, 0);
    m.wire(O.map((t) => ((q) => [q[0], H(t), -q[1]])(at(t * 4.3))), 0.012, 3); // prettier-ignore
    for (const t of O) for (const d of [0, 0.125]) if (t + d < 1) K.put('spark', ...at((t + d) * 4.3), H(t + d) - 0.07, 0, [1, 1, 1]); // prettier-ignore
  });
  // awnings and wares in front of the stalls that face the lane
  walk(0, R.at(-1).s, 2.6, (at, a) => {
    for (const k of [1, -1]) {
      const q = r();
      if (q > 0.85) continue;
      const kind = q < 0.3 ? 'rack' : q < 0.55 ? 'table' : q < 0.7 ? 'basket' : q < 0.78 ? 'pots' : 'bags';
      K.put(kind, ...at(k * (10.2 + r() * 0.7)), 0.09, a + (k > 0 ? 0 : Math.PI) + (r() - 0.5) * 0.2, kind === 'pots' ? pick(r, GREEN) : pick(r, kind === 'rack' || kind === 'bags' ? CLOTH : FRUIT), { seed: r() }); // prettier-ignore
    }
  });
}
// round the outside: plants and flowers, umbrellas over the pavement, stalls spilling out
function outside(K, r) {
  const line = (f, u0, u1, v, a, step, what) => {
    for (let u = u0; u < u1; u += step * (0.75 + r() * 0.5)) what(...f(u, v + (r() - 0.5) * 0.5), f.a + a);
  };
  const green = (e, n, a) => {
      const q = r();
      if (q < 0.62) K.put('pots', e, n, 0.1, a + r() * 6, pick(r, GREEN), { seed: r(), s: 0.8 + r() * 0.7 });
      else if (q < 0.9) K.put('blooms', e, n, 0.1, a, pick(r, PETAL), { seed: r() });
    },
    wares = (e, n, a) => {
      const q = r();
      if (q > 0.72) return;
      K.put(q < 0.26 ? 'rack' : q < 0.46 ? 'table' : q < 0.6 ? 'bags' : 'basket', e, n, 0.14, a, pick(r, q < 0.26 ? CLOTH : FRUIT), { seed: r() }); // prettier-ignore
    },
    shade = (e, n, a) => r() < 0.4 && K.put('umbrella', e, n, 0.1, a, pick(r, [0xc23a34, 0x2f6fb0, 0xf0c22c, 0x2f8a56, 0xe8e4da].map(lin)), { seed: r(), s: 0.95 }); // prettier-ignore
  // nursery stalls on Kamphaeng Phet 2 Road
  const N2 = [[(u, v) => [1885 - v - (u - 6140) * 0.045, u], 6176, 6298], [(u, v) => [1893 - v - (u - 5945) * 0.012, u], 5946, 6074]]; // prettier-ignore
  for (const [f, u0, u1] of N2) {
    f.a = Math.PI / 2;
    for (const v of [0, 0.9, 1.8]) line(f, u0, u1, v, Math.PI / 2, 1.3, green);
    line(f, u0, u1, 1.2, 0, 7, shade);
  }
  line(C, -48, 61, -72.5, 0, 1.4, green);
  const side = (u, v) => C(v, u);
  side.a = C.a + Math.PI / 2;
  line(side, -44, 60, -72.6, 0, 1.3, green);
  line(W, -44, 262, 38.4, Math.PI, 2.4, wares);
  line(W, -44, 262, 39.6, 0, 5.4, shade);
  line(W, -110, 150, -96.4, 0, 2.4, wares);
  line(W, -110, 150, -97.4, 0, 5.4, shade);
  line(C, -58, 92, -64.4, 0, 2.6, wares);
  line(B, -84, 82, -11.6, 0, 2.8, wares);
}
// specks of people for the view from afar: the lane, the alleys that cross, the pavements outside
function souls(K) {
  const r = dice(1234),
    put = (e, n, a) => K.put('soul', e, n, 0.1, a + (r() < 0.5 ? Math.PI : 0), pick(r, SHIRT), { seed: r() }),
    way = (f, u0, u1, v, w, each) => {
      for (let u = u0; u < u1; u += each * (0.4 + r() * 1.2)) put(...f(u, v + (r() - 0.5) * w), f.a);
    };
  const R = rail(LANE.mid);
  for (let i = 1; i < R.length; i++) {
    const [p, q] = [R[i - 1], R[i]],
      l = q.s - p.s,
      a = Math.atan2(q.p[1] - p.p[1], q.p[0] - p.p[0]);
    for (let s = 0; s < l; s += 0.42 * (0.4 + r() * 1.2)) {
      const o = (r() - 0.5) * 7.6;
      put(p.p[0] + ((q.p[0] - p.p[0]) * s) / l - Math.sin(a) * o, p.p[1] + ((q.p[1] - p.p[1]) * s) / l + Math.cos(a) * o, a);
    }
  }
  way(W, -46, 262, 40.4, 5, 0.9);
  way(W, -110, 150, -98.4, 5, 0.9);
  way(C, -60, 92, -66.4, 5, 0.9);
  way(B, -84, 82, -13.4, 5, 1);
  const up = (u, v) => C(v, u);
  up.a = C.a + Math.PI / 2;
  way(up, -48, 60, -74, 4, 0.8);
}
