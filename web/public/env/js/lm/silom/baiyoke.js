// Baiyoke Tower II, 304 m: four cream corner shafts round a body of bronze glass, buttresses on the four sides that end at 120 and 180 m,
// arcaded turrets, and a golden drum with the open revolving deck on top. Measured in the slanted aerial views.
import { Vector3 } from 'three';
import { plan, frame } from './both.js';
import { band, along, plate } from './masonry.js';
import { crowd } from './life.js';
import { arc, box, ccw, circle, rnd } from '../../hero/util.js';
const CREAM = 0xe6decb,
  F = frame(1041.8, 1113.6, -0.209), // the shaft's own axes
  R = 14.7;
const turret = (i) => {
  // one corner, turned into place
  const G = frame(F.x, F.y, F.a + (i * Math.PI) / 2);
  return G.all([[9.4, 6.8], [18.1, 6.8], [18.1, 12.7], [16.6, 16.6], [12.7, 18.1], [6.8, 18.1], [6.8, 9.4]]); // prettier-ignore
};
export default function baiyoke(t) {
  const flat = { program: 'none', beacons: false, parapet: 0.6 };
  base(t);
  // the body between the corners, then the drum
  t.mass(F.rect(-15.4, -15.4, 15.4, 15.4), 24, 262, 'by-gold', { roof: { ...flat, parapet: 0.2 } });
  t.mass(circle(F.x, F.y, R - 0.6, t.near ? 48 : 20), 262, 288, 'by-gold', { roof: false });
  t.mass(circle(F.x, F.y, R - 2.6, t.near ? 48 : 20), 288.6, 300.6, 'by-crown', { roof: false });
  for (let i = 0; i < 4; i++) {
    const P = turret(i);
    t.mass(P, 24, 248, 'by-shaft', { roof: false });
    t.mass(P, 248, 261, 'by-ribs', { roof: false });
    t.mass(P, 261, 274.4, 'by-shaft', { roof: { ...flat, parapet: 0.1, surface: 'roof-screed' } });
    t.solid((b) => (head(b, P, t.near), t.near && dressing(b, P)));
    // buttresses on the four sides, the inner one higher
    const G = frame(F.x, F.y, F.a + (i * Math.PI) / 2),
      tall = i !== 0;
    t.mass(G.rect(15.6, -6.7, 21.4, 6.7), 24, 120, 'by-shaft', { roof: { ...flat, program: 'none', parapet: 1 } });
    if (tall) t.mass(G.rect(15.5, -6.7, 18, 6.7), 120, 180, 'by-shaft', { roof: { ...flat, parapet: 1 } });
    t.solid((b) => (tall ? lean(b, G, t.near) : lift(b, G, t.near)));
    t.fine((k) => {
      // sky gardens where they end
      const r = rnd(i + 2);
      for (let q = -5; q <= 5; q += 2) {
        k.shrub(...G(20.6, q), 119.2, r.in(1.2, 2.2), 0x4a6f30);
        if (tall) k.tree(...G(16.8, q + 0.6), 179, r.in(2.6, 3.8));
      }
      for (const y of [119.6, 179.6]) k.lamp(...G(18.6, 0), y + 2, { size: 0.5, color: 0xffd090, power: 1.2 });
    });
  }
  t.solid((b) => top(b, t.near));
  t.fine(light);
}
const V = ([x, y], h) => new Vector3(x, h, -y);
// The head of a corner shaft is open to the sky: tall white posts round a dark well, a ring beam over them, struts to a core in the middle.
function head(b, P, near) {
  const y0 = 274.4,
    y1 = 284,
    c = P.reduce((s, p) => [s[0] + p[0] / P.length, s[1] + p[1] / P.length], [0, 0]),
    well = P.map(([x, y]) => [x + (c[0] - x) * 0.3, y + (c[1] - y) * 0.3]);
  b.at(0, 0).ink(0x1d1a17, near ? 33 : 0);
  band(b, well, [[0, y0], [0, y1 - 1.6]]); // prettier-ignore
  plate(b, P, y0 + 0.12);
  plate(b, well, y1 - 1.7);
  b.ink(CREAM, 33);
  band(b, P, [[0, y1 - 1.2], [0.5, y1 - 1], [0.5, y1], [-1.1, y1 + 0.01], [-1.1, y1 - 1.2], [0, y1 - 1.2]]); // prettier-ignore
  if (!near) return along(P, 4.4, (x, y, a) => b.at(x, y, a, y0).ink(CREAM, 33).box(0, 0, 0.1, 1.3, y1 - y0 - 1, 0.8), true); // prettier-ignore
  band(b, P, [[0, y0 - 1], [0.45, y0 - 0.7], [0.45, y0 + 0.9], [-0.3, y0 + 0.92], [-0.3, y0]]); // prettier-ignore
  along(P, 1.75, (x, y, a, i, l) => {
    b.at(x, y, a, y0).ink(CREAM, 33).box(-l / 2, 0, 0.12, 0.62, y1 - y0 - 1, 0.95).box(0, 4.2, 0.12, l, 0.5, 0.5); // prettier-ignore
    if (i % 2) return;
    // struts over the well
    const L = Math.hypot(x - c[0], y - c[1]) * 0.72;
    b.at(x + (c[0] - x) * 0.36, y + (c[1] - y) * 0.36, Math.atan2(c[1] - y, c[0] - x), y1 - 1.1).box(0, 0, 0, L, 0.7, 0.42);
  }, true); // prettier-ignore
  b.at(c[0], c[1], F.a, y1 - 1.8)
    .ink(0xbdb6a6, 33)
    .box(0, 0, 0, 2.6, 2.3, 2.6)
    .ink(0x4b4d4e, 33)
    .box(0, 2.3, 0, 1.2, 1.4, 1.2);
}
// piers on the edges of a corner shaft and belts round it, so the long cream walls have a scale
function dressing(b, P) {
  b.ink(CREAM, 33);
  P.forEach(([x, y], i) => {
    if (i === 0 || i === 6) return;
    b.at(x, y, F.a, 24).box(0, 0, 0, 0.95, 224, 0.95);
  });
  for (const y of [58, 90.5, 121, 151, 181, 214.5]) band(b, P, [[0, y - 0.5], [0.5, y - 0.35], [0.5, y + 0.45], [0, y + 0.6]]); // prettier-ignore
}
// where the inner buttress stops, bronze glass leans back to the body in a tall gable; a dark seam runs down the middle of the wall below
function lean(b, G, near) {
  const [u0, u1] = [15.45, 18],
    A = [[-6.6, 180], [6.6, 180], [6.6, 191], [0, 201], [-6.6, 191]], // prettier-ignore
    at = ([v, y]) => V(G(u1 - ((y - 180) / 21) * (u1 - u0), v), y);
  b.at(0, 0).ink(0x3d2c16, near ? 20 : 2);
  for (let i = 1; i < 4; i++) b.tri(at(A[0]), at(A[i]), at(A[i + 1]));
  b.at(...G(18, 0), G.a, 121).ink(0x2b2218, near ? 20 : 0).box(0.02, 0, 0, 0.1, 58, 1.5); // prettier-ignore
  if (!near) return;
  b.at(...G(18, 0), G.a, 121).ink(CREAM, 33).box(0.1, 0, 1, 0.5, 58, 0.4).box(0.1, 0, -1, 0.5, 58, 0.4); // prettier-ignore
  b.at(0, 0).ink(0xb58a4a, 32);
  const p = (v, y) => {
    const q = at([v, y]);
    return [q.x, q.y + 0.06, q.z];
  };
  for (const v of [-6.6, -4.4, -2.2, 0, 2.2, 4.4, 6.6]) b.rod(p(v, 180), p(v, 201 - (Math.abs(v) * 10) / 6.6), 0.11, 0.11, 4);
  for (const y of [184, 188]) b.rod(p(-6.6, y), p(6.6, y), 0.08, 0.08, 4);
  for (const s of [-1, 1]) b.rod(p(s * 6.6, 191), p(0, 201), 0.16, 0.16, 4);
}
// the lift climbs the outside of the one side without a high buttress, behind glass
function lift(b, G, near) {
  b.at(...G(16.1, 0), G.a, 119).ink(0x51401f, near ? 20 : 2).box(0, 0, 0, 1.7, 143, 3.4); // prettier-ignore
  if (!near) return;
  b.ink(CREAM, 33).box(0.5, 0, 1.95, 1.2, 143.6, 0.5).box(0.5, 0, -1.95, 1.2, 143.6, 0.5).box(0.2, 142.6, 0, 2, 1, 4.4);
  b.ink(0xb58a4a, 32);
  for (let y = 3.35; y < 142; y += 6.7) b.box(0.9, y, 0, 0.12, 0.18, 3.4);
  b.ink(0xffe0a8, 10).box(0.84, 93, 0, 0.12, 2.5, 2.6);
}
function top(b, near) {
  const n = near ? 56 : 20,
    put = (y = 0) => b.at(F.x, F.y, 0, y),
    ring = (m, c, prof) => b.ink(c, m).loft(prof, n);
  put();
  // collar under the drum, bright rings that catch the light
  ring(34, CREAM, [[R - 0.6, 286.4], [R + 0.9, 287.6], [R + 1.1, 288.2], [R + 1.1, 288.8], [R - 2.7, 288.8]]); // prettier-ignore
  // the disc overhangs the drum; its underside is in shade by day and glows by night
  ring(33, 0x5d5245, [[R - 2.7, 299], [R - 0.3, 300.7]]); // prettier-ignore
  ring(32, 0xa67c38, [[R - 0.3, 300.7], [R, 300.8], [R, 301.15], [R - 0.4, 301.2]]); // prettier-ignore
  // the turning deck: a disc with a lit joint under it, open to the sky inside its cage
  ring(33, 0xb9b4a8, [[R - 0.5, 301.2], [R - 0.5, 301.7]]); // prettier-ignore
  ring(10, 0xffcf86, [[R - 0.42, 301.62], [R - 0.42, 301.78]]); // prettier-ignore
  ring(33, 0x8d8a83, [[R - 0.5, 301.8], [R, 301.85], [R, 302.25], [R - 0.3, 302.3], [6.6, 302.3]]); // prettier-ignore
  if (near) {
    ring(16, 0x9aa0a2, [[R - 0.25, 302.3], [R - 0.25, 304.2], [R - 1.3, 305]]); // prettier-ignore
    ring(11, 0xe0d2b0, [[R - 0.15, 304.12], [R - 0.15, 304.24], [R - 0.33, 304.24]]); // prettier-ignore
    ring(11, 0xe0d2b0, [[R - 1.22, 304.94], [R - 1.22, 305.06], [R - 1.4, 305.06]]); // prettier-ignore
  }
  // the fixed core with its plant and dishes
  ring(33, 0x8f8a80, [[6.6, 300], [6.6, 304.6], [6.1, 305], [0.1, 305]]); // prettier-ignore
  put(305).ink(0xeeeae0, 33).loft([[2.6, 0], [2.3, 1.2], [1.3, 2.1], [0.05, 2.5]], near ? 24 : 8); // prettier-ignore
  b.ink(0xd23a2c, near ? 11 : 7).loft([[0.42, 2.3], [0.3, 12]], 6); // prettier-ignore
  b.ink(0xf0efec, near ? 11 : 7).loft(
    [
      [0.3, 12],
      [0.12, 24],
    ],
    6,
  );
}
function light(k) {
  const r = rnd(5);
  // warm wash on the corner shafts and rings of lamps on the deck
  for (let i = 0; i < 4; i++) {
    const P = turret(i);
    for (const [a, b] of [[1, 2], [2, 3], [3, 4], [4, 5]]) k.wash(P[a], P[b], 248.5, 26, { step: 3.2, out: 0.5, power: 1.5, color: 0xffb860 }).wash(P[a], P[b], 274.6, 11, { step: 1.75, out: 0.75, power: 2.2, color: 0xffc070 }); // prettier-ignore
    k.lamp(...P[3], 284.6, { size: 0.5, color: 0xffd9a0, power: 1.6 });
    k.beacon(...P[3], 284, { size: 0.9, period: 1.9 });
  }
  arc(F.x, F.y, R - 0.6, 0, 6.2, 26).forEach(([x, y]) => k.lamp(x, y, 303.8, { size: 0.2, color: 0xffce86, power: 1.8 }));
  arc(F.x, F.y, R + 1.2, 0, 6.2, 30).forEach(([x, y]) => k.lamp(x, y, 288.4, { size: 0.24, color: 0xffb45a, power: 1.6 }));
  k.glow(F.x, F.y, 15, 0xffc880, 1.8, 302.35);
  k.dish(...F(4, 2), 305, 1.5);
  k.dish(...F(-3.6, -2.6), 305, 1.9);
  k.beacon(F.x, F.y, 329, { size: 1.1, period: 1.9 });
  k.beacon(F.x, F.y, 317, { size: 0.8, period: 1.9, phase: 0.4 });
  // the deck itself: radial joints, benches and coin telescopes round the edge
  k.solid((b) => {
    for (let i = 0; i < 24; i++) {
      const a = (i / 24) * 2 * Math.PI,
        [c, s] = [Math.cos(a), Math.sin(a)];
      b.at(F.x + c * 9.6, F.y + s * 9.6, a, 302.3)
        .ink(0x7f796e, k.H.clean)
        .box(0, 0, 0, 5.4, 0.015, 0.09);
      if (i % 3 === 0) b.at(F.x + c * (R - 1.6), F.y + s * (R - 1.6), a, 302.3).ink(0x3a4a58, k.H.clean).box(0, 0, 0, 0.12, 1.15, 0.12).box(0.1, 1.15, 0, 0.6, 0.26, 0.26); // prettier-ignore
      else if (i % 3 === 1) b.at(F.x + c * 8, F.y + s * 8, a, 302.3).ink(0x8a5a34, k.H.clean).box(0, 0.35, 0, 0.5, 0.1, 1.9).ink(0x55504a, k.H.clean).box(0, 0, 0.7, 0.4, 0.35, 0.1).box(0, 0, -0.7, 0.4, 0.35, 0.1); // prettier-ignore
    }
  });
  // plant, cable trays and people crowd the place
  k.solid((b) => {
    for (let i = 0; i < 11; i++) {
      const a = i * 0.571 + r() * 0.2,
        q = r.in(3.4, 5.4);
      b.at(F.x + Math.cos(a) * q, F.y + Math.sin(a) * q, a, 305).ink(r.pick([0x9ea2a2, 0xb7b4aa, 0x777b7c]), k.H.grille).box(0, 0, 0, r.in(0.8, 1.9), r.in(0.7, 1.9), r.in(0.7, 1.6)); // prettier-ignore
    }
    for (let i = 0; i < 28; i++) {
      const a = (i / 28) * 2 * Math.PI;
      b.at(F.x + Math.cos(a) * (R - 0.25), F.y + Math.sin(a) * (R - 0.25), a, 302.3)
        .ink(0x5d6264, k.H.clean)
        .box(0, 0, 0, 0.09, 1.95, 0.09);
    }
  });
  crowd(k, 16, 302.32, () => {
    const a = r() * 6.28,
      q = r.in(9, 12.8);
    return [F.x + Math.cos(a) * q, F.y + Math.sin(a) * q];
  }, r); // prettier-ignore
  // telecom drums on the ring of the core
  for (let i = 0; i < 9; i++) {
    const a = r() * 6.28;
    k.part('dish', F.x + Math.cos(a) * 6.8, F.y + Math.sin(a) * 6.8, 303.4, { a: a + 1.57, s: r.in(0.9, 1.6) });
  }
  k.sign({ text: 'BAIYOKE SKY', wall: [F(-6, -15.5), F(6, -15.5)], h: 252, w: 11.4, high: 2.3, out: 0.3, style: 'letters', color: 0xffe0a0 }); // prettier-ignore
  k.sign({ text: 'BAIYOKE SKY', wall: [F(-15.5, 6), F(-15.5, -6)], h: 252, w: 11.4, high: 2.3, out: 0.3, style: 'letters', color: 0xffe0a0 }); // prettier-ignore
}
// the lower block: two tall wings on the west and north street sides, shops and parking between them and the shaft, a round garden on top
function base(t) {
  const P = plan('baiyoke').foot,
    [a, b] = [
      [997.9, 1081],
      [1029.6, 1156.1],
    ], // west side
    c = [1078.8, 1146], // north-east corner
    dir = (p, q) => {
      const l = Math.hypot(q[0] - p[0], q[1] - p[1]);
      return [(q[0] - p[0]) / l, (q[1] - p[1]) / l];
    },
    [wx, wy] = dir(a, b),
    [nx, ny] = dir(b, c),
    W = 8.5;
  t.mass(P, 0, 24.4, 'by-base', { roof: { program: 'none', parapet: 1, surface: 'roof-screed', beacons: false } });
  const west = [a, [a[0] + wy * W, a[1] - wx * W], [b[0] + wy * W - wx * 1, b[1] - wx * W - wy * 1], b],
    north = [[b[0] + ny * W * 1.05, b[1] - nx * W * 1.05], [c[0] + ny * W, c[1] - nx * W], c, b]; // prettier-ignore
  t.mass(west, 24.4, 62, 'by-base', { roof: { program: 'none', parapet: 1, beacons: false } });
  t.mass(north, 24.4, 61.4, 'by-base', { roof: { program: 'office', parapet: 1, beacons: false } });
  // round garden over the shops, one floor below the top of the wings
  const g = [1036.5 + 6, 1136 + 1.2],
    disc = circle(g[0], g[1], 9.2, t.near ? 32 : 12);
  t.mass(disc, 24, 42, 'by-base', { up: true, roof: { program: 'none', parapet: 0.9, surface: 'roof-green', beacons: false } });
  t.solid((s) => {
    s.ink(0xd8d3c8, 33);
    band(s, k3(west), [[0, 60.9], [0.55, 61.2], [0.55, 62.1], [-0.5, 62.12]]); // prettier-ignore
    band(s, k3(north), [[0, 60.3], [0.55, 60.6], [0.55, 61.5], [-0.5, 61.52]]); // prettier-ignore
  });
  t.fine((k) => {
    const r = rnd(8);
    k.poolDeck(g[0], g[1], 41.1, { L: 10, W: 6, a: F.a });
    for (let i = 0; i < 12; i++) {
      const q = r() * 6.28;
      k.palm(g[0] + Math.cos(q) * 7.6, g[1] + Math.sin(q) * 7.6, 41.1, r.in(3, 4.5));
    }
    k.sign({
      text: 'BAIYOKE SKY HOTEL',
      th: 'โรงแรมใบหยกสกาย',
      wall: [b, a],
      h: 56,
      w: 26,
      high: 3,
      style: 'letters',
      color: 0xffdf9a,
    });
  });
}
// Baiyoke Tower I next door, 151 m: a cross-shaped block of 1987 painted in the colours of the rainbow, red at the foot, violet at the top
export function rainbow(t) {
  const p = plan('baiyokeOne'),
    P = ccw(p.P(5)),
    quiet = { program: 'none', beacons: false },
    HUES = [[1.05, 0.42, 0.32], [1.15, 0.58, 0.32], [1.2, 0.8, 0.36], [1.15, 1, 0.45], [0.8, 0.98, 0.5], [0.5, 0.88, 0.62], [0.42, 0.78, 0.86], [0.45, 0.6, 0.95], [0.62, 0.52, 0.86]], // prettier-ignore
    n = HUES.length,
    y0 = 31,
    y1 = 131,
    at = (i) => y0 + ((y1 - y0) * i) / n;
  t.mass(p.P(1), 0, y0 + 1, 'p-shop', { roof: { program: 'mall', parapet: 1.2, beacons: false } });
  for (let i = 0; i < n; i++)
    t.mass(P, at(i), at(i + 1), 'b1-body', { seed: 0.3, up: true, tint: HUES[i].map((c) => 0.36 + c * 0.58), roof: false });
  t.mass(P, y1, 146, 'b1-slots', { tint: [0.78, 0.68, 0.92], roof: { ...quiet, parapet: 1, beacons: true } });
  const b = box(P),
    f = frame(b.x, b.y, b.a);
  t.solid((s) => {
    // the open square frame over the lift tower
    s.at(b.x, b.y, b.a, 145).ink(0xd8d2c6, 33).box(0, 0, 0, 7, 3.4, 7);
    for (const [u, v] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) s.box(u * 4.6, 0, v * 4.6, 0.9, 8.4, 0.9); // prettier-ignore
    for (const w of [-1, 1]) s.box(0, 7.6, w * 4.6, 10.1, 0.9, 0.9).box(w * 4.6, 7.6, 0, 0.9, 0.9, 10.1);
  });
  t.fine((k) => k.dish(...f(3, 2), 148.4, 1.4));
}
const k3 = (P) => (P.reduce((s, p, i) => s + p[0] * P[(i + 1) % P.length][1] - P[(i + 1) % P.length][0] * p[1], 0) < 0 ? [...P].reverse() : P); // prettier-ignore
