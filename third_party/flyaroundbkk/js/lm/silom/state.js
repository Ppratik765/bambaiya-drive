// State Tower: a cream wedge at the corner of Silom and Charoen Krung, curved balconies on every storey, arcades and cornices below the
// roof, and the golden dome on its ring of columns 247 m up. The open-air bar stands on the round bastion beside it.
import { plan } from './both.js';
import { band, balustrade, along, len, plate } from './masonry.js';
import { circle, arc, ccw, inset, insideP, rnd } from '../../hero/util.js';
import { column, order, pediment, arcade, dentils, wallFrame, cornerDir, ring, ringFar } from './classic.js';
import { crowd, table } from './life.js';
import { model } from '../../props.js';
import { lin } from '../../hero/style.js';
const CREAM = 0xe6d9bf,
  PALE = 0xf1e7d2;
const D = [-1480.2, -2581.6], // the dome
  BODY = 216,
  DECK = 220;
const TOP = { stone: [PALE, 33], plain: true };
// colossal orders on the street walls of the base: [edge of the outline, bays]
const ORDERS = [
    [0, 11],
    [1, 3],
    [2, 14],
    [8, 11],
  ],
  FOOT = 8,
  HEAD = 36.5;
const WINGS = [[294, 210], [226, 170], [300, 160], [257, 150]]; // prettier-ignore
const TURRET = 3.4,
  TURNS = [1, 2, 3, 4]; // corners of the body with a round bay
export default function state(t) {
  const p = plan('stateTower'),
    body = ccw(p.P(14)),
    flat = { program: 'none', parapet: 0.3, beacons: false };
  t.mass(p.P(2), 0, 50, 'st-podium', { roof: { program: 'garden', parapet: 1.1 } });
  t.mass(body, 50, 197, 'st-body', { roof: false });
  // the great hall under the roof: close by a real arcade stands in front of its glass
  if (t.near) t.mass(inset(body, 1.35), 196.5, 210.5, 'st-hall', { roof: false, relief: false });
  else t.mass(body, 197, 210, 'st-frieze', { roof: false });
  t.mass(body, 210, BODY, 'st-blank', { roof: { ...flat, surface: 'si-stone', parapet: 0.3 } });
  for (const i of TURNS)
    t.mass(circle(...body[i], TURRET, t.near ? 22 : 8), 50, 213, 'st-round', {
      smooth: 60,
      roof: { ...flat, parapet: 0.1 },
      seed: 0.4,
    });
  // the wing behind steps down towards the river
  for (const [id, y] of WINGS) {
    t.mass(p.P(id), 50, y - 6.7, 'st-body', { roof: false });
    t.mass(p.P(id), y - 6.7, y, 'st-frieze', { roof: { program: id === 294 ? 'none' : 'condo', parapet: 1.1, beacons: false } });
  }
  const bar = p.P(95);
  t.mass(bar, BODY, DECK, 'st-blank', { roof: { ...flat, surface: 'si-stone' } });
  t.solid((b) => dress(b, p, body, t.near));
  t.solid((b) => orders(b, ccw(p.P(2)), t.near));
  t.solid((b) => dome(b, t.near));
  if (t.near) t.solid((b) => upper(b, body, bar));
  t.fine((k) => details(k, p, body, bar));
}
const cornice = (y, s = 1) => [[0, y - 1.5 * s], [0.35 * s, y - 1.2 * s], [0.4 * s, y - 0.7 * s], [1.2 * s, y - 0.25 * s], [1.25 * s, y], [0, y + 0.02]]; // prettier-ignore
const string = (y) => [[0, y - 1.1], [0.5, y - 0.8], [0.95, y - 0.4], [1, y], [0, y + 0.1]]; // prettier-ignore
function dress(b, p, body, near) {
  b.ink(PALE, 34);
  band(b, body, cornice(BODY + 0.05, 1.3));
  b.ink(PALE, 33);
  band(b, body, cornice(197.6));
  band(b, p.P(2), cornice(50.05, 1.1));
  for (const i of TURNS)
    b.at(...body[i], 0, 0).loft([[TURRET, 211.6], [TURRET + 0.9, 212.6], [TURRET + 1, 213.2], [TURRET - 0.3, 213.3]], near ? 22 : 8).loft([[TURRET - 0.6, 213], [TURRET - 0.5, 215.6], [TURRET - 1.2, 217.4], [0.9, 218.6], [0.5, 219.2], [0.75, 219.8], [0.4, 220.6], [0.02, 222.4]], near ? 16 : 6); // prettier-ignore
  if (!near) return;
  band(b, body, cornice(210.2, 0.7));
  for (const y of [83.4, 116.8, 150.2]) band(b, body, string(y));
  for (const [id, y] of WINGS) (band(b, p.P(id), cornice(y + 0.05)), band(b, p.P(id), cornice(y - 6.7, 0.6)));
}
function orders(b, P, near) {
  const M = {
    shaft: [PALE, near ? 33 : 0],
    stone: [near ? 0xeadfc8 : 0xd8cbb2, near ? 33 : 0],
    leaf: [0xe0cfa4, 33],
    dark: [0xcdbf9f, 33],
    gilt: [0xe0a848, 32],
  };
  for (const [e, n] of ORDERS) {
    const [q, r] = [P[e], P[(e + 1) % P.length]];
    order(b, q, r, FOOT, HEAD, n, { mats: M, fine: near });
    if (n > 10 && near) pediment(b, q, r, len(q, r) / 2, (len(q, r) / n) * 2 + 1.4, HEAD + 3.25, 6.4, 4.3, M);
  }
}
// arches of the hall, colossal pilasters down the shaft, teeth under the cornices
function upper(b, body) {
  const M = TOP;
  body.forEach((p, i) => {
    const q = body[(i + 1) % body.length],
      L = len(p, q),
      m = Math.max(1, Math.round(L / 3.95)),
      n = Math.max(1, Math.round(m / 2));
    arcade(b, p, q, 197.1, 210.1, n, { pier: 1.9, sill: 1.3, deep: 1.35, over: 1.9, face: [PALE, 35], inner: [0xe2d3b4, 34] });
    wallFrame(b, p, q);
    for (let j = 1; j < n; j++) column(b, (j * L) / n, 0.35, 198.1, 208.6, 0.5, M);
    b.ink(PALE, 33);
    dentils(b, 1, L - 1, BODY - 1.75, 0.45, 0.6, 1.5);
    // sunk panels between small pilasters on the attic
    for (let j = 0; j <= n; j++) b.box(Math.min(L - 0.7, Math.max(0.7, (j * L) / n)), 210.3, 0.12, 1.3, BODY - 2 - 210.3, 0.34);
    // every fourth pier of the shaft runs through all storeys
    if (L < 20) return;
    const step = Math.max(2, Math.round(m / Math.max(1, Math.round(L / 15.8))));
    for (let j = step; j < m - 1; j += step) {
      const x = (j * L) / m;
      b.ink(PALE, 33).box(x, 50, 0.4, 1.5, 144.6, 0.9).box(x, 194.6, 0.5, 2, 0.7, 1.2).box(x, 195.3, 0.6, 2.3, 0.6, 1.5).box(x, 50, 0.55, 2, 2.4, 1.2); // prettier-ignore
    }
  });
}
function dome(b, near) {
  const n = near ? 48 : 18,
    at = (h = 0) => b.at(D[0], D[1], 0, DECK + h);
  at().ink(PALE, 34);
  // stepped plinth, inner drum, ring of columns, the entablature they carry
  b.loft([[15, 0], [15, 0.9], [14.2, 1.1], [14.2, 1.9], [0.1, 1.9]], n); // prettier-ignore
  b.ink(0x5a4a32, near ? 33 : 0).loft([[10, 1.9], [10, 10.6]], n); // prettier-ignore
  b.ink(PALE, 34).loft([[0.1, 10.3], [12.9, 10.3], [13.4, 10.6], [13.5, 11.5], [14.3, 12], [14.4, 12.5], [13, 12.6], [12.9, 13.3], [12.5, 13.5]], n); // prettier-ignore
  const m = 20;
  for (let i = 0; i < m; i++) {
    const a = ((i + 0.5) / m) * 2 * Math.PI,
      [c, s] = [Math.cos(a), Math.sin(a)];
    b.at(D[0] + c * 12.6, D[1] + s * 12.6, a, DECK);
    if (near) column(b, 0, 0, 1.9, 10.4, 0.52, { stone: [PALE, 34], plain: true });
    else if (i % 2) b.ink(PALE, 34).box(0, 1.9, 0, 1.6, 8.6, 1.6);
    if (!near) continue;
    b.box(0, 11.95, 1.4, 0.4, 0.4, 0.5);
    // tall windows with warm light behind the columns
    const w = (i / m) * 2 * Math.PI;
    b.at(D[0] + Math.cos(w) * 10, D[1] + Math.sin(w) * 10, w, DECK + 1.9).ink(0xffb45e, 10).box(0, 0.7, 0, 0.12, 5.4, 1.5); // prettier-ignore
    b.ink(PALE, 34).box(0.06, 0.4, 0, 0.2, 0.3, 2).box(0.06, 6.1, 0, 0.3, 0.35, 2.1).box(0.06, 0.7, 0, 0.18, 5.4, 0.1).box(0.06, 3.6, 0, 0.18, 0.1, 1.5); // prettier-ignore
  }
  // the dome: gilded, ribbed. Its material shines from the foot upwards after dark; the foot is set 7 m lower to keep that light soft
  const R = 12.4,
    Hd = 12.3,
    K = near ? 14 : 6,
    prof = Array.from({ length: K + 1 }, (_, i) => {
      const q = (i / K) * 1.44;
      return [R * Math.cos(q), Math.sin(q) * Hd];
    });
  at(13.4 - 7)
    .ink(0xd9a040, 32)
    .loft(prof, n, 0, 7, 0);
  if (near) {
    at(13.4);
    b.loft([[R + 0.05, -0.1], [R + 0.45, 0.15], [R + 0.4, 0.6], [R - 0.1, 0.75]], n); // prettier-ignore
    for (let i = 0; i < 24; i++) {
      const a = (i / 24) * 2 * Math.PI,
        [c, s] = [Math.cos(a), Math.sin(a)],
        w = i % 3 ? 0.11 : 0.24;
      for (let j = 1; j < prof.length; j++)
        b.rod([prof[j - 1][0] * c * 1.004, prof[j - 1][1], prof[j - 1][0] * s * 1.004], [prof[j][0] * c * 1.004, prof[j][1], prof[j][0] * s * 1.004], w, w * 0.92, 3); // prettier-ignore
      b.loft([[0.3, 0.6], [0.42, 1], [0.12, 1.7], [0.02, 2]], 5, c * (R + 0.15), 0, s * (R + 0.15)); // prettier-ignore
    }
  }
  at(13.4 + Hd - 0.25);
  b.ink(0xe0a848, 32).loft([[1.95, -0.2], [2, 0.5], [1.5, 0.7]], near ? 18 : 7); // prettier-ignore
  if (near) {
    b.ink(0xffcf86, 10).loft([[1.05, 0.7], [1.05, 2.1]], 10); // prettier-ignore
    b.ink(0xe0a848, 32);
    for (let i = 0; i < 8; i++) b.box(Math.cos(i * 0.7854) * 1.3, 0.7, Math.sin(i * 0.7854) * 1.3, 0.24, 1.5, 0.24);
  }
  b.loft([[1.5, 2.1], [1.8, 2.4], [1.7, 2.6], [1.15, 3.4], [0.4, 4], [0.2, 4.5], [0.34, 4.9], [0.08, 5.3], [0.03, 7]], near ? 16 : 6); // prettier-ignore
}
function details(k, p, body, bar) {
  // half-round balconies in stacks, every second bay
  const half = (n) => Array.from({ length: n }, (_, i) => [Math.cos(Math.PI + (i * Math.PI) / (n - 1)), -Math.sin(Math.PI + (i * Math.PI) / (n - 1)) * 0.82]), // prettier-ignore
    shell = (b, S) => {
      b.ink(CREAM, k.H.clean).loft([[1.05, -0.62], [1.55, -0.16], [1.6, 0.04], [0.05, 0.05]], S); // prettier-ignore
      b.ink(PALE, k.H.clean).loft([[1.6, 0.9], [1.6, 1.05], [1.38, 1.05]], S); // prettier-ignore
      return b;
    },
    // turned stone balusters for those who stand close, a plain railing from further off
    simple = (b) => {
      const S = half(4);
      b.ink(CREAM, k.H.clean).loft([[1.05, -0.62], [1.6, 0.04], [0.05, 0.05]], S); // prettier-ignore
      b.ink(PALE, k.H.clean).loft([[1.6, 0.9], [1.6, 1.05], [1.38, 1.05]], S); // prettier-ignore
      b.ink(0xcfc2a6, k.H.bars).loft([[1.5, 0.05], [1.5, 0.92]], S); // prettier-ignore
    },
    SHELL = lin(0xd0d0cc);
  k.prop(
    'st-balcony',
    (b) => {
      shell(b, half(8)).ink(PALE, k.H.clean);
      for (let i = 0; i < 9; i++) {
        const a = Math.PI + ((i + 0.5) * Math.PI) / 9;
        b.loft([[0.055, 0.04], [0.105, 0.2], [0.1, 0.36], [0.05, 0.66], [0.08, 0.9]], 6, Math.cos(a) * 1.5, 0, -Math.sin(a) * 1.23); // prettier-ignore
      }
    },
    { range: 640, max: 1540, shade: 'box', near: 45, far: model(simple) }, // prettier-ignore
  );
  const near = (x, y) => TURNS.some((i) => Math.hypot(body[i][0] - x, body[i][1] - y) < TURRET + 2.1), // no room beside the round bays
    stack = (P, y0, y1) => {
      const n = Math.round((y1 - y0) / 3.36),
        f = (y1 - y0) / n;
      P.forEach((a, i) => {
        const q = P[(i + 1) % P.length],
          l = len(a, q),
          m = Math.max(1, Math.round(l / 3.95)),
          g = Math.atan2(q[1] - a[1], q[0] - a[0]);
        if (l < 7) return;
        const bays = [];
        for (let c = m % 2 ? 0 : 1; c < m; c += 2) {
          const s = (c + 0.5) / m,
            [x, y] = [a[0] + (q[0] - a[0]) * s, a[1] + (q[1] - a[1]) * s];
          // walls inside the next wing need none
          if (near(x, y) || inner(p, P, x + Math.sin(g) * 1.5, y - Math.cos(g) * 1.5)) continue;
          bays.push([x, y]);
        }
        // one entry per wall and dozen of storeys, with the way it faces: balconies on the far side of the tower are not drawn
        if (bays.length)
          for (let j0 = 0; j0 < n; j0 += 12) {
            const j1 = Math.min(n, j0 + 12),
              [x, y] = bays[bays.length >> 1];
            k.sys.field.site({
              x,
              y,
              h: y0 + ((j0 + j1) / 2) * f,
              r: Math.hypot(l / 2 + 2, ((j1 - j0) * f) / 2 + 1),
              n: [Math.sin(g), -Math.cos(g)],
              slack: 2,
              make: (put) => {
                for (const [e, o] of bays)
                  for (let j = j0; j < j1; j++) put('st-balcony', e, o, y0 + j * f + 0.12, g, 1, 1, 1, SHELL);
              },
            });
          }
      });
    };
  stack(body, 50, 197);
  // ring balconies round the corner bays
  const INK = [CREAM, k.H.clean];
  k.prop('st-ring', (b) => ring(b, TURRET, INK), { range: 700, max: 260, near: 50, shade: 'box', far: model((b) => ringFar(b, TURRET, INK, [0xcfc2a6, k.H.bars])) }); // prettier-ignore
  for (const i of TURNS) {
    const a = cornerDir(body, i),
      [x, y] = body[i],
      n = 48,
      f = 163 / n;
    for (let j = 0; j < n; j += 12)
      k.sys.field.site({
        x,
        y,
        h: 50 + (j + 6) * f,
        r: 6 * f + 5,
        n: [Math.cos(a), Math.sin(a)],
        slack: 14,
        make: (put) => {
          for (let q = j; q < j + 12; q++) q && put('st-ring', x, y, 50 + q * f + 0.12, a, 1, 1, 1, SHELL);
        },
      });
  }
  for (const [id, y] of [[294, 210], [226, 170], [300, 160], [257, 150]]) stack(k.U.ccw(p.P(id)), 50, y - 6.7); // prettier-ignore
  const edge = k.U.inset(k.U.ccw(body), 0.5),
    B = k.U.inset(k.U.ccw(bar), 0.3);
  balustrade(k, edge, BODY + 0.05, PALE, true);
  balustrade(k, B, DECK + 0.02, PALE, true);
  balustrade(k, circle(D[0], D[1], 13.7, 40), DECK + 12.5, PALE, true);
  balustrade(k, k.U.inset(k.U.ccw(p.P(2)), 0.6), 50, PALE, true);
  // urns on the corners of the main cornice
  k.solid((b) => {
    b.ink(PALE, k.H.washed);
    edge.forEach(([x, y]) => b.at(x, y, 0, BODY).box(0, 0, 0, 1.6, 2.2, 1.6).loft([[0.35, 2.2], [0.9, 3], [1, 3.6], [0.5, 3.9], [0.6, 4.3], [0.1, 5]], 12)); // prettier-ignore
  });
  // the round bar at the tip of the bastion: a glowing drum that changes colour, tables with candles, stairs down from the dome
  const tip = B.reduce((m, q) => (q[0] > m[0] ? q : m)),
    dir = Math.atan2(tip[1] - D[1], tip[0] - D[0]),
    c = [tip[0] - Math.cos(dir) * 5, tip[1] - Math.sin(dir) * 5];
  k.solid((b) => {
    b.at(c[0], c[1], 0, DECK).ink(0x6fb7ff, k.H.neon).loft([[2.2, 0], [2.2, 1]], 24); // prettier-ignore
    b.ink(0xdfe6ea, k.H.clean).loft([[2.5, 1], [2.5, 1.08], [0.1, 1.08]], 24); // prettier-ignore
    b.ink(0xd8b070, k.H.gilt).loft([[0.5, 1.08], [0.4, 2.6], [1.6, 3], [0.05, 3.2]], 16); // prettier-ignore
    // steps from the dome's plinth down to the terrace
    for (let i = 0; i < 9; i++) {
      const q = 14.6 + i * 0.6;
      b.at(D[0] + Math.cos(dir) * q, D[1] + Math.sin(dir) * q, dir, DECK).ink(PALE, k.H.clean).box(0, 0, 0, 0.62, 2 - i * 0.22, 7); // prettier-ignore
      b.ink(0xffc880, k.H.lamp).box(0.3, 2 - i * 0.22 - 0.05, 0, 0.03, 0.03, 6.8);
    }
  });
  k.glow(c[0], c[1], 9, 0x9ac4ff, 2.6, DECK + 0.05);
  k.glow(D[0], D[1], 24, 0xffc070, 3.6, DECK + 0.05);
  // what the lit columns and candles throw on tables, guests and balustrades
  k.sys.signs.light({ x: D[0], y: D[1], h: DECK + 11, r: 13, power: 0.9, color: [1, 0.6, 0.26], seed: -1 });
  arc(c[0], c[1], 5.5, dir + 1.8, dir + 4.4, 7).forEach(([x, y]) =>
    k.lamp(x, y, DECK + 0.9, { size: 0.16, color: 0xffb050, power: 2 }),
  );
  along(
    k.U.ccw(body),
    7,
    (x, y, a) => k.lamp(x + Math.sin(a) * 1.2, y - Math.cos(a) * 1.2, 198.4, { size: 0.3, color: 0xffc880, power: 1.4 }),
    true,
  );
  // clipped trees in tubs along the terraces, dinner tables in two rings round the dome and on the terrace below
  const r = rnd(2.4),
    dine = table(k),
    P1 = inset(body, 2.6);
  along(P1, 5, (x, y, a, i) => (i % 4 === 3 ? k.palm(x, y, BODY, 3.2) : k.shrub(x, y, BODY + 0.1, 1.5, 0x44692e)), true);
  along(inset(body, 5.2), 4.6, (x, y, a, i) => !insideP(k.U.ccw(bar), x, y) && dine(x, y, BODY + 0.02, { a: i * 0.7 }), true);
  along(inset(k.U.ccw(bar), 1.9), 2.9, (x, y, a, i) => Math.hypot(x - D[0], y - D[1]) > 16.4 && Math.hypot(x - c[0], y - c[1]) > 4 && dine(x, y, DECK + 0.02, { a: i * 0.4 }), true); // prettier-ignore
  crowd(k, 46, DECK + 0.02, () => {
    const a = r() * 6.28,
      q = r.in(16, 21),
      [x, y] = [D[0] + Math.cos(a) * q, D[1] + Math.sin(a) * q];
    return insideP(B, x, y) && [x, y];
  }, r); // prettier-ignore
  crowd(k, 24, DECK + 0.02, () => [c[0] + Math.cos((r.t = r() * 6.28)) * r.in(3, 4.6), c[1] + Math.sin(r.t) * 3.4], r);
  // warm light on the paving, stronger near the walls of the dome
  along(inset(k.U.ccw(bar), 2.6), 8, (x, y) => k.glow(x, y, 8, 0xffb868, 2.6, DECK + 0.05), true);
  along(inset(body, 4), 11, (x, y) => k.glow(x, y, 10, 0xffb868, 2.2, BODY + 0.06), true);
  k.solid((b) => (b.ink(0xffd090, k.H.lamp), plate(b, circle(D[0], D[1], 12.4, 24), DECK + 10.28, true)));
  // floodlights on the arcaded storeys under the cornice
  const W = k.U.ccw(body);
  W.forEach((q, i) => len(q, W[(i + 1) % W.length]) > 8 && k.wash(q, W[(i + 1) % W.length], 197.8, 17, { step: 7.9, out: 1.5, power: 1.1, color: 0xffb668 })); // prettier-ignore
  // and on the columns of the base
  const F2 = k.U.ccw(p.P(2));
  for (const [e, n] of ORDERS) {
    const [q, w] = [F2[e], F2[(e + 1) % F2.length]];
    k.wash(q, w, FOOT + 0.3, 30, { step: len(q, w) / n, out: 0.4, power: 1.5, color: 0xffbc74 });
  }
  k.beacon(D[0], D[1], DECK + 32.3, { size: 0.42, period: 1.9 });
  const P2 = k.U.ccw(p.P(2)),
    e = P2.reduce((m, q, i) => (len(q, P2[(i + 1) % P2.length]) > len(P2[m], P2[(m + 1) % P2.length]) ? i : m), 0);
  k.sign({ text: 'STATE TOWER', wall: [P2[e], P2[(e + 1) % P2.length]], h: 44.5, w: 18, high: 1.9, style: 'letters', color: 0xffe2a8 }); // prettier-ignore
}
const inner = (p, own, x, y) => [14, 294, 226, 300, 257].some((id) => p.P(id) !== own && inside(p.P(id), x, y));
function inside(P, x, y) {
  let c = false;
  for (let i = 0, j = P.length - 1; i < P.length; j = i++)
    if (P[i][1] > y !== P[j][1] > y && x < ((P[j][0] - P[i][0]) * (y - P[i][1])) / (P[j][1] - P[i][1]) + P[i][0]) c = !c;
  return c;
}
