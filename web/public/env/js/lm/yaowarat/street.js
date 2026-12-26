// Life on the road: pavements, stalls and supper tables along the kerb, lanterns from wall to wall, the night market, people.
import { Vector3 } from 'three';
import { hooks } from '../../hooks.js';
import { H } from '../../hero/solid.js';
import { LANES } from './lanes-data.js';
import { kinds } from '../../hero/furniture.js';
import * as people from '../../mod/people.js';
import { run, service } from '../../mod/cables.js';
import { along, at, dice, facade, houses, KERB, KEY, LENGTH } from './road.js';
import { lights, lin, shops, sign, word } from './signs.js';

const PI = Math.PI,
  UP = 0.11; // height of the pavement
export { KEY };
const CANVAS = [0xc8201a, 0x1f5fa8, 0xd8a020, 0x2a7a4a, 0xe8e4d8, 0xc8501a, 0xb01a4a, 0x2a8a9a];
const warm = [1, 0.7, 0.38],
  tubes = [0.8, 1, 0.96];
export const glow = (x, y, h, c, q) => lights.push([x, y, h, c[0] * q, c[1] * q, c[2] * q]);
const rows = {}; // for the shared furniture of the city: [x, y, z, yaw, size, size, size, kind, r, g, b, seed]
export const share = (name, x, y, h, a, c = 0xffffff, seed = 0.5, s = 1) =>
  (rows[name] ??= []).push(x, h, -y, a, s, s, s, 0, ...lin(c), seed);
// supper tables in front of a stall, with company
export const seats = [];
const table = (put, x, y, a, r) => {
  put('table', x, y, UP, { a: a + r() * 0.4 });
  for (const [u, v, f] of [
    [0.78, 0.1, 1],
    [-0.8, -0.05, -1],
    [0.08, 0.82, 0],
    [-0.1, -0.8, 2],
  ])
    // prettier-ignore
    if (r.is(0.72)) {
      const c = Math.cos(a),
        s = Math.sin(a),
        X = x + c * u + s * v,
        Y = y + s * u - c * v;
      seats.push([X, Y, UP, Math.atan2(y - Y, x - X)]);
    }
};
// Signs that belong to the stalls; laid out before the sign meshes are built. The same dice as in street(), so they agree.
const stops = [];
export function planStalls() {
  for (const side of [1, -1])
    for (let s = side > 0 ? 104 : 46, i = 0; s < LENGTH - 30; i++) {
      const r = dice(i * 2 + (side > 0 ? 30001 : 30000)),
        f = facade(s, side);
      if (mouth(...at(s, side * (KERB + 0.8))) || mouth(...at(s + 5, side * (KERB + 0.8)))) {
        s += 3;
        continue;
      }
      const room = f ? f.t - KERB : 3.6,
        kind = r.is(0.32) ? 'supper' : r.is(0.45) ? 'cart' : r.is(0.4) ? 'heap' : 'gap',
        L = kind === 'supper' ? 15 : kind === 'cart' ? 5.5 : kind === 'heap' ? 5 : 3.5;
      stops.push({ s: s + L / 2, L, side, kind, room, seed: i * 2 + (side > 0 ? 1 : 0) });
      if (kind === 'supper') {
        const [x, y, a] = at(s + 3.2, side * (KERB + 0.7)),
          b = side > 0 ? a + Math.PI : a, // faces the road
          red = r.is(0.6),
          dish = r.pick(['ซีฟู้ด', 'กุ้งเผา ปูเผา', 'หอยทอด', 'ก๋วยจั๊บ', 'ข้าวต้มปลา', 'เกาเหลา']);
        sign({ x: x + Math.sin(b) * 0.62, y: y - Math.cos(b) * 0.62, h: 2.42, a: b, w: 3.3, H: 0.62, d: 0.12, both: true, style: 'box', look: red ? [0xd01208, 0xffe9a0] : [0x0d8a3c, 0xfff6c8], seed: r(),
          art: (F, w, H) => word(F, dish, 'fat', 0, 0, w - 0.5, H * 0.68) }); // prettier-ignore
        glow(x, y, 2, red ? [1, 0.35, 0.2] : [0.5, 1, 0.5], 5);
        for (const u of [6.5, 10.5]) glow(...at(s + u, side * (KERB + 0.4)).slice(0, 2), 2.4, warm, 6);
      } else if (kind !== 'gap') glow(...at(s + L / 2, side * (KERB + 0.8)).slice(0, 2), 1.8, kind === 'cart' ? warm : tubes, 4);
      s += L;
    }
  // light that falls out of the shops
  for (const p of shops)
    glow(
      p.x + Math.sin(p.a) * 1.2,
      p.y - Math.cos(p.a) * 1.2,
      2.2,
      p.kind === 'gold' ? [1, 0.55, 0.22] : p.r < 0.62 ? tubes : warm,
      p.kind === 'gold' ? 3.8 : 3.2,
    );
}
// Raised pavements with kerbs painted red and white, open where a lane comes in.
const mouths = LANES.filter(([c]) => c < 7).map(([, w, d]) => {
  const P = [[d[0], d[1]]];
  for (let i = 2; i < d.length; i += 2) P.push([P.at(-1)[0] + d[i], P.at(-1)[1] + d[i + 1]]);
  return [w / 20 + 0.6, P];
});
export const mouth = (x, y) =>
  mouths.some(([r, P]) =>
    P.some(([ax, ay], i) => {
      if (!i) return false;
      const [bx, by] = P[i - 1],
        t = Math.max(0, Math.min(1, ((x - ax) * (bx - ax) + (y - ay) * (by - ay)) / ((bx - ax) ** 2 + (by - ay) ** 2 || 1)));
      return Math.hypot(ax + (bx - ax) * t - x, ay + (by - ay) * t - y) < r;
    }),
  );
function pavement(k) {
  const keep = hooks.clearLot; // the ground is cleared once for each side, not for every slab
  hooks.clearLot = null;
  for (const side of [1, -1]) {
    let L = [];
    const lay = () => {
      if (L.length > 1) {
        const a = L.map(([s]) => at(s, side * (KERB - 0.3)).slice(0, 2)),
          b = L.map(([s, o]) => at(s, side * o).slice(0, 2)).reverse();
        k.flat([...a, ...b], UP, 'paving', { tint: [0.66, 0.6, 0.55], a: at(L[0][0])[2], dirt: 0.8 });
        const from = L[0][0],
          to = L.at(-1)[0];
        k.solid((b) => {
          for (let s = from, i = 0; s < to; s += 1.5, i++) {
            const [x0, y0, a] = at(s, side * (KERB - 0.3)),
              [x1, y1] = at(Math.min(to, s + 1.5), side * (KERB - 0.3)),
              l = Math.hypot(x1 - x0, y1 - y0);
            b.at((x0 + x1) / 2, (y0 + y1) / 2, a).ink(i % 2 ? 0xd8d4c8 : 0xb02318, H.white);
            const z = side * -0.12; // towards the houses: local -z is left of the road's run
            b.quad(...(side > 0 ? [[-l / 2, UP + 0.02, 0], [l / 2, UP + 0.02, 0], [l / 2, UP + 0.02, 2 * z], [-l / 2, UP + 0.02, 2 * z]] : [[-l / 2, UP + 0.02, 2 * z], [l / 2, UP + 0.02, 2 * z], [l / 2, UP + 0.02, 0], [-l / 2, UP + 0.02, 0]]).map((p) => new Vector3(...p))); // prettier-ignore
            b.quad(...(side > 0 ? [[-l / 2, 0, 0], [l / 2, 0, 0], [l / 2, UP + 0.02, 0], [-l / 2, UP + 0.02, 0]] : [[l / 2, 0, 0], [-l / 2, 0, 0], [-l / 2, UP + 0.02, 0], [l / 2, UP + 0.02, 0]]).map((p) => new Vector3(...p))); // prettier-ignore
          }
        });
      }
      L = [];
    };
    const edge = [];
    for (let s = 34; s <= LENGTH - 6; s += 2.5) {
      const f = facade(s, side),
        o = Math.min(f ? f.t + 0.6 : KERB + 3.6, KERB + 9);
      if (mouth(...at(s, side * (KERB + 0.8)))) lay();
      else L.push([s, o]);
      if (Math.round((s - 34) / 2.5) % 8 === 0) edge.push([s, o]);
    }
    lay();
    keep?.([
      ...edge.map(([s]) => at(s, side * KERB).slice(0, 2)),
      ...edge.map(([s, o]) => at(s, side * o).slice(0, 2)).reverse(),
    ]);
  }
  hooks.clearLot = keep;
}
export function* street(k, put) {
  pavement(k);
  yield;
  for (const t of stops) {
    const r = dice(t.seed + 31000),
      [x, y, a0] = at(t.s, t.side * (KERB + 0.75)),
      a = t.side > 0 ? a0 + Math.PI : a0,
      go = (u, v) => [x + Math.cos(a) * u - Math.sin(a) * v, y + Math.sin(a) * u + Math.cos(a) * v]; // u along the kerb, v towards the houses
    if (t.kind === 'supper') {
      const [cx, cy] = at(t.s - t.L / 2 + 3.2, t.side * (KERB + 0.7));
      put('ice', cx, cy, UP, { a, color: r.pick(CANVAS) });
      for (const u of [-0.8, 0.7]) share('steam', cx + u, cy, UP, r() * 3, 0xffffff, r(), 1.15);
      const c = r.pick(CANVAS),
        deep = t.room > 5.4 ? [0, 2.6] : [0];
      const f = t.side > 0 ? -1 : 1;
      for (const u of [-1.2, 1.9, 5]) for (const v of deep) table(put, ...go(u * f, v), a, r);
      if (r.is(0.7)) for (const u of [-0.2, 3.5]) put('tent', ...go(u * f, 0.2), UP, { a, color: c, seed: r() });
      else for (const u of [-1.2, 1.9, 5]) put('parasol', ...go(u * f + 0.6, 0.5), UP, { color: c, seed: r() });
      people.crowd(KEY, cx, cy, UP, 3, 1.6, undefined);
    } else if (t.kind === 'cart') {
      put('cart', x, y, UP, { a: a + (r.is(0.5) ? 0 : Math.PI), color: r.pick(CANVAS), seed: r() });
      share('steam', ...go(-0.2, 0), UP + 0.15, a, 0xffffff, r(), 1.1);
      if (r.is(0.6)) put('parasol', ...go(-0.6, 0.3), UP, { color: r.pick(CANVAS), seed: r() });
      people.crowd(KEY, ...go(0, 1.4), UP, 1 + Math.floor(r() * 3), 1, undefined);
    } else if (t.kind === 'heap') {
      put('heap', x, y, UP, { a, seed: r() });
      if (r.is(0.7)) put('tent', x, y, UP, { a, color: r.pick(CANVAS), seed: r() });
    } else if (r.is(0.5)) share(r.is(0.7) ? 'scooters' : 'bin', x, y, UP, a, 0x8c8c88, r());
  }
  yield;
  for (const p of shops) {
    if (p.kind === 'gold') put('gold', p.x, p.y, 0.05, { a: p.a, size: [p.w / 4.3, 1, 1] });
    else if (p.r > 0.7)
      put('stock', p.x + Math.sin(p.a) * 0.6, p.y - Math.cos(p.a) * 0.6, UP, {
        a: p.a,
        color: CANVAS[Math.floor(p.r * 80) % 8],
      });
  }
  // lanterns across the road, and along the gutters of some houses
  let n = 0;
  for (let s = 52; s < LENGTH - 20; s += 15 + (n % 4) * 3, n++) {
    const p = facade(s, 1),
      q = facade(s + 3, -1);
    if (!p || !q) continue;
    const r = dice(n + 33000),
      h0 = Math.min(p.b.h - 0.3, r.in(8.8, 11)), // high enough for the great boards to hang below
      h1 = Math.min(q.b.h - 0.3, r.in(8.8, 11)),
      l = Math.hypot(p.x - q.x, p.y - q.y),
      m = Math.round(l / 1.35),
      P = (t) => [p.x + (q.x - p.x) * t, p.y + (q.y - p.y) * t, h0 + (h1 - h0) * t - 1.4 * t * (1 - t)];
    service(KEY, P(0), P(1));
    for (let i = 0; i < m; i++) put('lantern', ...P((i + 0.5) / m), { color: 0xff3a18, a: i, s: r.in(0.9, 1.15) });
    glow((p.x + q.x) / 2, (p.y + q.y) / 2, 8.5, [1, 0.16, 0.06], 5);
  }
  // telephone and power cables in fat bundles along the fronts, over the shop signs (cables.js hangs them some 8 m above the height given)
  for (const side of [1, -1]) {
    let L = [];
    const hang = () => {
      if (L.length > 1) run(KEY, L, L.length + side, 0.55);
      L = [];
    };
    for (let s = 40; s < LENGTH - 20; s += 13) {
      const f = facade(s, side);
      if (!f || (L.length && Math.abs(f.t - L.at(-1)[3]) > 2)) hang();
      if (f) L.push([...at(s, side * (f.t - 0.55)).slice(0, 2), -2.7, f.t]);
    }
    hang();
  }
  for (const b of houses)
    if (b.n % 3 === 0)
      for (const f of b.front.slice(0, 1)) for (let u = 0.8; u < f.l; u += 1.6) put('lantern', f.p[0] + Math.cos(f.a) * u + Math.sin(f.a) * 1.5, f.p[1] + Math.sin(f.a) * u - Math.cos(f.a) * 1.5, 3.62, { color: 0xff3a18, a: u, s: 0.8 }); // prettier-ignore
  yield;
  dress(put);
  market(k, put);
  // walkers: close to the shops, along the kerb, and in the gutter where the pavement is full
  for (const side of [1, -1])
    for (const [o, per] of [
      [KERB + 0.9, 0.35],
      [KERB + 2.1, 0.5],
      [KERB - 0.9, 0.22],
    ]) {
      // prettier-ignore
      let L = [];
      for (let s = side > 0 ? 100 : 44; s < LENGTH - 30; s += 12) L.push([...at(s, side * o).slice(0, 2), UP]);
      people.walkway(KEY, L, { width: 1.1, perMetre: per });
    }
  people.seat(KEY, seats);
}
// side walls down the lanes at eye level: pipes, meters, bills, plants
function dress(put) {
  for (const b of houses)
    for (const w of b.wall) {
      if ('fb'.includes(w.k) || w.l < 3.5 || w.next > 3) continue;
      const r = dice(b.n * 7 + Math.round(w.l * 10) + 35000);
      for (let u = 1.7; u < w.l - 1.2; u += r.in(2.8, 4.6))
        put(r.pick(['pipes', 'pots', 'pots']), w.p[0] + Math.cos(w.a) * u, w.p[1] + Math.sin(w.a) * u, 0.03, { a: w.a, seed: r(), color: r.pick(CANVAS) }); // prettier-ignore
    }
}
// the open ground at the bend: rows of white tents, bulbs overhead, tables in between
const O = [-2031, -556],
  TURN = Math.atan2(50, 48), // the tents stand square to the lane on their west side
  spot = (u, v) => [O[0] + Math.cos(TURN) * u - Math.sin(TURN) * v, O[1] + Math.sin(TURN) * u + Math.cos(TURN) * v];
const tents = [];
for (let i = -3; i <= 4; i++)
  for (let j = -7; j <= 2; j++) {
    const [x, y] = spot(i * 5.6 + (j % 2) * 0.6, j * 6.4),
      [s, o] = along(x, y);
    // north of the road, inside the plot, and not where the middle is kept free
    if (o > -(KERB + 6) || s < 150 || x > -1968 || y > -528 || (y > -547 && x > -2017 - (y + 528) * 0.35) || (j === -3 && i > -2))
      continue;
    tents.push([i, j, x, y]);
  }
function market(k, put) {
  for (const [i, j, x, y] of tents) {
    const r = dice(i * 11 + j + 34000);
    put('tent', x, y, 0.05, { a: TURN, color: r.is(0.4) ? 0xf0ece0 : r.pick(CANVAS), s: 1.25, seed: r() });
    put(r.is(0.5) ? 'cart' : 'heap', x, y, 0.05, { a: TURN + (r.is(0.5) ? 0 : Math.PI), color: r.pick(CANVAS), seed: r() });
    for (const u of [-1.3, 1.3]) if (r.is(0.7)) table(put, ...spot(i * 5.6 + u, j * 6.4 + 3.2), TURN, r);
    if (r.is(0.5)) share('steam', x, y, 0.1, 0, 0xffffff, r(), 1.2);
    if (j % 2) put('bulbs', ...spot(i * 5.6, j * 6.4 + 3.1), 0.6, { a: TURN + 0.05 });
    k.lamp(x, y, 2.4, { color: 0xffc98a, size: 0.3, power: 1.6 });
    people.crowd(KEY, ...spot(i * 5.6 + 2.6, j * 6.4 + 3), 0.03, 3, 2, undefined);
    // long rows of supper tables wherever there is no tent beside
    if (!tents.some(([p, q]) => q === j && p === i + 1))
      for (const v of [-1.6, 1.2]) table(put, ...spot(i * 5.6 + 4.6, j * 6.4 + v), TURN, r);
  }
  // the guests' cars in the north corner, four rows as on the photograph
  for (let row = 0; row < 4; row++)
    for (let i = 0; i < 7; i++) {
      const r = dice(row * 9 + i + 90000);
      if (r.is(0.85)) hooks.park?.(-2010 + row * 6.1 + i * 0.73, -524 - i * 2.55, 0.03, 0.28 + (r.is(0.6) ? 0 : PI), lin(r.pick([0xe8e8e4, 0x16181a, 0x8a8e92, 0xb8bcc0, 0x7a1a14, 0x1f2a4a]))); // prettier-ignore
    }
}
export const marketLights = () => {
  for (const [, , x, y] of tents) glow(x, y, 2.2, [1, 0.72, 0.42], 11);
};
// hand the shared pieces to the city's own furniture
export function furnish() {
  for (const n in rows) kinds[n]?.set(KEY, new Float32Array(rows[n]));
}
