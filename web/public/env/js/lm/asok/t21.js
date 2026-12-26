// Terminal 21: a shopping centre behind a blank western wall and a curved front of clear glass, with escalators climbing between its
// floors, gardens and ball courts on its roof, and the three-armed hotel tower that stands on it.
import { shift, band, along } from '../silom/masonry.js';
import { person, tree } from './life.js';
import { beam, cut, foot, lengths, on, pane, round, V, U } from './both.js';
export const DECK = 52, // the roof garden
  WALL = 57.6, // the western wall stands higher
  LEVEL = 5.6; // one shopping floor
const F = foot('t21'),
  FRONT = F.slice(15, 26), // the glass front between the drum on the south-west corner and the nose
  NOSE = [...F.slice(25), F[0]],
  DRUM = [3177.2, -739.6, 8.6];
const quiet = { program: 'none', beacons: false };
export default function mall(t) {
  const n = F.length,
    styles = {};
  for (let i = 0; i < 4; i++) styles[i] = 'aq-east';
  for (let i = 15; i < n; i++) styles[i] = 'aq-front';
  t.mass(F, 0, DECK, 'aq-panel', { styles, seed: 0.31, skip: t.near ? [...Array(10).keys()].map((i) => i + 15) : [], roof: { ...quiet, parapet: 1.1, surface: 'aq-deck' } }); // prettier-ignore
  // the western wall and the plant building over the car park ramps
  const W = [F[7], F[8], [F[8][0] + 3.4, F[8][1] - 0.4], [F[7][0] + 3.4, F[7][1] - 0.6]];
  t.mass(W, DECK - 1, WALL, 'aq-panel', { seed: 0.31, roof: quiet });
  t.mass([[3250.5, -646], [3266.6, -648.6], [3258.8, -689.5], [3242.6, -686.6]], DECK - 1, 62.5, 'aq-panel', { roof: { program: 'office', parapet: 1.2, beacons: false } }); // prettier-ignore
  // the drum of glass on the corner of Soi 19
  t.mass(round(...DRUM, 18), 0, 59, 'aq-front', { seed: 0.31, roof: quiet });
  t.solid((b) => {
    b.ink(0xf4f3ee, 33);
    for (const h of [22.4, 39.2, 57.4]) band(b, round(...DRUM, 22), [[0, h - 0.6], [0.9, h - 0.4], [0.9, h + 0.7], [0, h + 0.9]]); // prettier-ignore
    // the white eyebrow over the front: it grows out of the wall and widens towards the nose
    const L = [...FRONT.slice(1), ...NOSE.slice(1, -1)],
      s = lengths(L),
      m = s[s.length - 1],
      ring = (o, h) => shift(L, 0).map((p, i) => [...shift(L, o * Math.min(1, 0.25 + (s[i] / m) * 1.5))[i], h]),
      R = [ring(0, 43.6), ring(2.8, 44.4), ring(3.1, 46.6), ring(0, 48.4)];
    b.at(0, 0).ink(0xf4f3ee, 34);
    for (let k = 1; k < 4; k++)
      for (let i = 1; i < L.length; i++) b.quad(V(...R[k - 1][i - 1]), V(...R[k - 1][i]), V(...R[k][i]), V(...R[k][i - 1]));
    // tubes of light under its lip and under the rings of the drum
    if (!t.near) return;
    b.ink(0xffeccc, 28);
    for (let i = 1; i < L.length; i++) beam(b, [...R[1][i - 1].slice(0, 2), 44.38], [...R[1][i].slice(0, 2), 44.38], 0.16, 0.2);
    for (const h of [22.4, 39.2, 57.4]) band(b, round(...DRUM, 22), [[0.7, h - 0.72], [0.92, h - 0.56]]); // prettier-ignore
  });
  t.fine(front).fine(roofs).fine(signs);
}
// Behind the glass: galleries on every floor, shops at the back, escalators in the open space between
function front(k) {
  const { clean, pane: glass, steel, neon, led } = k.H,
    back = shift(FRONT, -9.5),
    edge = shift(FRONT, -4.9),
    s = lengths(FRONT),
    L = s[s.length - 1];
  k.wall(back, 0, 9 * LEVEL, 'aq-hall', { seed: 0.52, up: true });
  // the ends of the hall
  for (const i of [0, FRONT.length - 1]) k.wall(i ? [back[i], FRONT[i]] : [FRONT[0], back[0]], 0, DECK, 'aq-panel', { blank: true }); // prettier-ignore
  for (let l = 1; l <= 9; l++) {
    const h = l * LEVEL;
    k.solid((b) => {
      // gallery floor, a light strip under its edge, a glass balustrade
      for (let i = 1; i < FRONT.length; i++) {
        const [p, q, r, u] = [back[i - 1], edge[i - 1], edge[i], back[i]];
        b.at(0, 0).ink(0xe9e6dd, clean);
        b.quad(V(...p, h), V(...q, h), V(...r, h), V(...u, h));
        b.quad(V(...q, h - 0.55), V(...r, h - 0.55), V(...r, h + 0.06), V(...q, h + 0.06));
        b.ink(0xd8d4c8, clean).quad(V(...q, h - 0.55), V(...p, h - 0.55), V(...u, h - 0.55), V(...r, h - 0.55));
        b.ink(0xffe2b4, neon);
        beam(b, [q[0], q[1], h - 0.2], [r[0], r[1], h - 0.2], 0.14, 0.26);
        if (l === 9) continue;
        b.ink(0xcfdedd, glass);
        pane(b, [...q, h], [...r, h], 1.05);
        b.ink(0xb9bdbd, steel);
        beam(b, [...q, h + 1.1], [...r, h + 1.1], 0.07, 0.07);
      }
    });
  }
  // the glass skin on its white frame
  k.solid((b) => {
    b.ink(0xaec2c6, glass);
    for (let i = 1; i < FRONT.length; i++) pane(b, [...FRONT[i - 1], 5.2], [...FRONT[i], 5.2], 44.6);
    b.ink(0xf0f0ec, steel);
    for (let h = LEVEL; h < DECK - 1; h += LEVEL)
      for (let i = 1; i < FRONT.length; i++) beam(b, [...FRONT[i - 1], h + 0.2], [...FRONT[i], h + 0.2], 0.5, 0.35);
  });
  k.solid((b) => {
    b.ink(0xe8e9e6, steel);
    along(FRONT, 3, (x, y, a, i) => b.at(x, y, a, 0).box(0, i % 4 ? 5.4 : 0, 0, 0.12, DECK - (i % 4 ? 7.6 : 2.2), i % 4 ? 0.36 : 0.7)); // prettier-ignore
  });
  // escalators: pairs from floor to floor, and one long flight over three storeys
  const flight = (d0, d1, h0, h1, off) =>
    k.solid((b) => {
      const P = shift(FRONT, -off),
        z = lengths(P)[P.length - 1] / L,
        [p, q] = [on(P, d0 * z), on(P, d1 * z)].map((v, i) => [v[0], v[1], [h0, h1][i]]);
      b.ink(0xdfe2e2, steel);
      beam(b, p, q, 1.25, 0.75);
      b.ink(0x33383a, steel);
      beam(b, [p[0], p[1], p[2] + 0.05], [q[0], q[1], q[2] + 0.05], 0.9, 0.06);
      const l = Math.hypot(q[0] - p[0], q[1] - p[1]),
        nx = ((q[1] - p[1]) / l) * 0.6,
        ny = (-(q[0] - p[0]) / l) * 0.6;
      for (const s of [-1, 1]) {
        const [a, c] = [p, q].map((v) => [v[0] + nx * s, v[1] + ny * s, v[2]]);
        b.ink(0xcfdedd, glass);
        pane(b, a, c, 0.95);
        b.ink(0x1c1f21, steel);
        beam(b, [a[0], a[1], a[2] + 1], [c[0], c[1], c[2] + 1], 0.09, 0.09);
        b.ink(s > 0 ? 0xfff0d0 : 0xbfe4ff, led);
        beam(b, [a[0], a[1], a[2] - 0.3], [c[0], c[1], c[2] - 0.3], 0.06, 0.1);
      }
    });
  const run = LEVEL * 1.73;
  for (let l = 0; l < 8; l++) {
    const d = 12 + ((l * 11.5) % (L - 34));
    if (l !== 2 && l !== 3 && l !== 4) flight(d, d + run, l * LEVEL, (l + 1) * LEVEL, 2.1);
    flight(d + run + 1.5, d + 1.5, l * LEVEL, (l + 1) * LEVEL, 3.6);
  }
  flight(16, 16 + run * 3, 2 * LEVEL, 5 * LEVEL, 1.9);
  // people on the galleries
  const r = U.rnd(21),
    G = shift(FRONT, -5.9);
  for (let l = 1; l < 9; l++)
    for (let i = 0; i < 9; i++) {
      const [x, y, a] = on(G, r.in(2, lengths(G)[G.length - 1] - 2));
      person(k, x, y, l * LEVEL, a - Math.PI / 2 + r.in(-0.8, 0.8), r);
    }
  // the entrance canopy over the drop-off, lit from below
  const C = cut(FRONT, 14, 58);
  k.flat([...shift(C, 6), ...shift(C, 0.2).reverse()], 5.4, 'roof-white');
  k.solid((b) => {
    const [o, i] = [shift(C, 6), shift(C, 0.2)];
    b.ink(0xf4f3ee, clean).at(0, 0);
    for (let j = 1; j < C.length; j++) {
      b.quad(V(...o[j - 1], 4.9), V(...o[j], 4.9), V(...o[j], 5.6), V(...o[j - 1], 5.6));
      b.quad(V(...o[j - 1], 4.9), V(...i[j - 1], 4.9), V(...i[j], 4.9), V(...o[j], 4.9));
    }
    b.ink(0xffd9a0, neon);
    for (let j = 1; j < C.length; j++) b.quad(V(...o[j - 1], 4.92), V(...o[j], 4.92), V(...o[j], 5.06), V(...o[j - 1], 5.06));
  });
  along(shift(C, 3), 7, (x, y) => k.glow(x, y, 7, 0xffe0b4, 2.6));
}
function roofs(k) {
  const d = DECK - 1.05,
    { steel, wire, clean, neon } = k.H,
    r = U.rnd(5);
  // three courts side by side behind nets: a pale one, a dark one, and a dark one with looping tracks
  const A = Math.atan2(8.7, -51.6) + Math.PI, // the northern wall, going east
    f = (u, v) => [3199.6 + u * Math.cos(A) + v * Math.sin(A), -640 + u * Math.sin(A) - v * Math.cos(A)],
    w = 15.6;
  [1, 17.6, 34.2].forEach((u, n) => {
    const R = [f(u, 2), f(u, 32), f(u + w, 32), f(u + w, 2)];
    k.flat(R, d + 0.08, n ? 'aq-court2' : 'aq-court', { a: A });
    k.solid((b) => {
      b.ink(0xd8d8d2, clean);
      const line = (p, q) => beam(b, [...p, d + 0.13], [...q, d + 0.13], 0.12, 0.03);
      if (n < 2) {
        for (const c of [3, 17, 31]) line(f(u + 1, c), f(u + w - 1, c));
        for (const a of [1, w - 1]) line(f(u + a, 3), f(u + a, 31));
        for (const c of [3, 31])
          for (let i = 0; i < 8; i++) {
            const p = (i) =>
              f(u + w / 2 + Math.cos((i / 8) * Math.PI) * 5, c + (c < 9 ? 1 : -1) * Math.sin((i / 8) * Math.PI) * 5.6);
            line(p(i), p(i + 1));
          }
      } else
        for (const [c, s] of [
          [7, 1],
          [16.5, -1],
          [26, 1],
        ])
          // prettier-ignore
          for (let i = 0; i < 18; i++) {
            const p = (i) => {
              const t = (i / 18) * 6.2832,
                r = 1 - 0.28 * Math.cos(t - (s > 0 ? 0 : Math.PI));
              return f(u + w / 2 + Math.cos(t) * r * 5.6, c + Math.sin(t) * 4.1);
            };
            line(p(i), p(i + 1));
          }
      b.ink(0x9aa4a0, wire);
      R.forEach((p, i) => pane(b, [...p, d], [...R[(i + 1) % 4], d], 5));
      b.ink(0x3c4a46, steel);
      R.forEach((p) => b.at(...p, 0, d).box(0, 0, 0, 0.14, 8, 0.14));
      b.ink(0xf4f8ff, neon);
      R.forEach((p) => b.at(...p, A, d).box(0, 8, 0, 1.1, 0.3, 0.3));
    });
    k.glow(...f(u + w / 2, 17), 12, 0xeaf2ff, 1.7, d + 0.14);
  });
  // the garden: an oval lawn with a hedge, planted beds, a path of lamps
  const O = U.ccw(Array.from({ length: 26 }, (_, i) => f(25 + Math.cos((i / 26) * 6.283) * 22, 54 + Math.sin((i / 26) * 6.283) * 9.5))); // prettier-ignore
  k.flat(O, d + 0.3, 'aq-lawn');
  k.solid((b) => (b.ink(0x5a7a38, k.H.bed), band(b, O, [[0, d], [0.9, d + 0.1], [0.9, d + 1.1], [0, d + 1.1]]))); // prettier-ignore
  for (let i = 0; i < 22; i++)
    tree(...f(r.in(2, 7), r.in(38, 94)), r.in(4, 7.5), r.pick(['mango', 'frangipani', 'angsana']), 'roof');
  for (let i = 0; i < 10; i++) tree(...f(r.in(10, 46), r.in(66, 70)), r.in(6, 9), r.pick(['coconut', 'frangipani']), 'roof');
  for (let i = 0; i < 60; i++) k.shrub(...f(r.in(1.5, 9), r.in(37, 96)), d, r.in(0.7, 1.6), 0x4e7a34);
  for (let i = 0; i < 13; i++) k.lamp(...O[i * 2], d + 1.3, { color: 0xffd8a0, size: 0.22, power: 2 });
  for (let i = 0; i < 16; i++) person(k, ...f(r.in(8, 44), r.in(46, 63)), d + 0.3, r() * 6.28, r);
  // the hotel's pool in the nose of the building
  const P = [[3226.5, -752.5], [3240.6, -755.3], [3239.4, -776], [3236.6, -781.5], [3231.6, -780.4]]; // prettier-ignore
  k.solid((b) => (b.ink(0xe8e2d4, clean), band(b, U.ccw(P), [[0.6, d], [0.6, d + 0.6], [0, d + 0.6], [0, d + 0.4]]))); // prettier-ignore
  k.flat(P, d + 0.5, 'aq-pool');
  k.glow(3234, -767, 9, 0x7fe4e0, 1.6, d + 0.62);
  for (let i = 0; i < 7; i++) {
    const y = -756 - i * 3.3;
    k.solid((b) => b.at(3243.2 - i * 0.12, y, 0.1, d).ink(0xf2efe6, clean).box(0, 0.28, 0, 1.9, 0.12, 0.7).box(-0.8, 0.4, 0, 0.5, 0.35, 0.7)); // prettier-ignore
  }
  const rail = [...FRONT, ...NOSE.slice(1)];
  k.solid((b) => (b.ink(0xf4f3ee, 33), band(b, shift(rail, 0), [[0, DECK - 1], [0.5, DECK - 0.8], [0.5, DECK + 0.2], [0, DECK + 0.3]], false))); // prettier-ignore
}
function signs(k) {
  // the name on the front, on the western wall and towards Asok Montri Road
  k.sign({ text: 'TERMINAL 21', wall: [FRONT[5], FRONT[8]], t: 0.5, h: 45.1, w: 17, high: 1.9, out: 3.6, style: 'letters', color: 0xffffff }); // prettier-ignore
  k.sign({
    text: 'TERMINAL 21',
    wall: [F[7], F[8]],
    t: 0.78,
    h: 49,
    w: 30,
    high: 4.4,
    out: 0.3,
    style: 'letters',
    color: 0xff5a3a,
  });
  k.sign({
    text: 'TERMINAL 21',
    wall: [F[3], F[4]],
    t: 0.45,
    h: 44,
    w: 26,
    high: 3.6,
    out: 0.5,
    style: 'letters',
    color: 0xffffff,
  });
  // a screen bent round the nose, seen from the whole junction
  k.screen({ path: NOSE.slice(0, 6).map((p, i, a) => shift(a, 1)[i]), h: 24, high: 13, power: 1, seed: 0.37 });
  k.screen({ wall: [F[1], F[3]], t: 0.4, h: 14, w: 26, high: 15, power: 1.1, seed: 0.71 });
  k.board({ wall: [F[3], F[4]], t: 0.22, h: 14, w: 14, high: 20, seed: 0.13 });
  k.board({ wall: [F[7], F[8]], t: 0.35, h: 18, w: 24, high: 15, seed: 0.55 });
  for (const [a, c] of [[F[3], F[4]], [F[7], F[8]]]) k.wash(a, c, 40, 15, { step: 9, out: 0.9, power: 1.6, color: 0xffe0bc }); // prettier-ignore
}
// ---- the hotel: three arms with rounded tips round one core ----
/* prettier-ignore */
const Y = U.ccw([[3199,-716.5],[3199.2,-713.6],[3200.8,-711.4],[3204,-710.4],[3210,-709.5],[3218,-709],[3226,-709],[3230,-708],[3239,-701.6],[3248,-696],[3252.6,-694.6],[3256.2,-695.6],[3258,-698.4],[3257.6,-702.4],[3255.4,-707],[3244,-716.6],[3240.4,-722],[3243.2,-732],[3248,-743],[3249.8,-750.4],[3249,-756],[3246,-758.6],[3241.6,-758.8],[3238,-756.6],[3233,-748],[3227.4,-735],[3222,-726],[3213,-726],[3204,-724],[3200.4,-721]]);
const TOP = 151.5;
export function hotel(t) {
  const tips = [[3203, -716], [3253, -700], [3245, -754]], // prettier-ignore
    styles = {};
  Y.forEach((p, i) => {
    const q = Y[(i + 1) % Y.length],
      m = [(p[0] + q[0]) / 2, (p[1] + q[1]) / 2];
    if (tips.some(([x, y]) => Math.hypot(m[0] - x, m[1] - y) < 7.6)) styles[i] = 'aq-tip';
  });
  t.mass(Y, DECK - 1.5, TOP, 'aq-hotel', { styles, seed: 0.44, roof: { program: 'none', parapet: 1.4, beacons: false } });
  const core = [[3219, -712.5], [3232, -711.5], [3241.5, -705.5], [3245, -710], [3236.5, -718.5], [3240, -731], [3234, -733.5], [3226.5, -722], [3219, -721.5]]; // prettier-ignore
  t.mass(core, TOP - 1.4, TOP + 7, 'aq-tip', { seed: 0.44, roof: { program: 'office', parapet: 1, beacons: true } });
  t.solid((b) => {
    // a white cap round the parapet
    b.ink(0xf2f2ee, 33);
    band(b, Y, [[0, TOP - 1.6], [0.9, TOP - 1.3], [0.9, TOP + 0.5], [0, TOP + 0.6]]); // prettier-ignore
  });
  t.fine((k) => {
    k.solid((b) => {
      b.ink(0xf2f3f0, 33);
      // upright blades on the three tips, tubes of light in front of them
      tips.forEach(([x, y], j) => {
        const out = Math.atan2(y + 719, x - 3231);
        for (const d of [-0.9, -0.3, 0.3, 0.9]) {
          const e = [x + Math.cos(out + d) * 0.1, y + Math.sin(out + d) * 0.1],
            // the skin in that direction
            q = hit(e, out + d);
          b.at(q[0], q[1], out + d, DECK).ink(0xf2f3f0, 33).box(0.4, 0, 0, 1.1, TOP - DECK + 2.4, 0.22); // prettier-ignore
          b.ink(j === 1 ? 0xb8d4ff : 0xcfe0ff, k.H.neon).box(1, 6, 0, 0.1, TOP - DECK - 6, 0.12);
        }
      });
    });
    // pale hoops bend round every tip, two and two, all the way up; their undersides glow
    const runs = [];
    Y.forEach((p, i) => {
      if (!styles[i]) return;
      const last = runs[runs.length - 1];
      if (last && last.end === i) last.P.push(Y[(i + 1) % Y.length]);
      else runs.push({ P: [p, Y[(i + 1) % Y.length]] });
      runs[runs.length - 1].end = i + 1;
    });
    if (runs.length > 1 && runs[runs.length - 1].end === Y.length && styles[0]) runs[0].P.unshift(...runs.pop().P.slice(0, -1));
    k.solid((b) => {
      for (const { P } of runs)
        for (let h = DECK + 9; h < TOP - 6; h += 13.8)
          for (const d of [0, 2.2]) {
            b.ink(0xf2f3f0, 33);
            band(b, P, [[0, h + d - 0.2], [1.5, h + d - 0.2], [1.5, h + d + 0.35], [0, h + d + 0.35]], false); // prettier-ignore
            if (d) continue;
            b.ink(0xdfe9ff, k.H.neon);
            band(b, P, [[1.52, h - 0.16], [1.56, h + 0.06]], false); // prettier-ignore
          }
    });
    k.sign({ text: 'GRANDE CENTRE POINT', at: [3246.7, -737, TOP - 8], face: 66, w: 21, high: 2.3, style: 'letters', color: 0xfff2dc }); // prettier-ignore
    k.sign({ text: 'GRANDE CENTRE POINT', at: [3229.1, -742, TOP - 8], face: 247, w: 21, high: 2.3, style: 'letters', color: 0xfff2dc }); // prettier-ignore
    for (let i = 0; i < Y.length; i++) {
      const [p, q] = [Y[i], Y[(i + 1) % Y.length]];
      if (Math.hypot(q[0] - p[0], q[1] - p[1]) > 7.5)
        k.wash(p, q, TOP - 9, 10, { step: 4.5, out: 0.9, power: 1.9, color: 0xdfe8ff });
    }
  });
}
const hit = ([x, y], a) => {
  // where a ray from inside meets the outline
  const c = Math.cos(a),
    s = Math.sin(a);
  let best = 9;
  Y.forEach((p, i) => {
    const q = Y[(i + 1) % Y.length],
      ex = q[0] - p[0],
      ey = q[1] - p[1],
      d = c * ey - s * ex;
    if (Math.abs(d) < 1e-6) return;
    const t = ((p[0] - x) * ey - (p[1] - y) * ex) / d,
      u = ((p[0] - x) * s - (p[1] - y) * c) / d;
    if (t > 0 && u >= 0 && u <= 1 && t < 14) best = Math.max(best === 9 ? 0 : best, t);
  });
  return [x + c * best, y + s * best];
};
