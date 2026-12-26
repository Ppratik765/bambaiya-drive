// Asok station over Sukhumvit Road: concourse, plant floor, two platforms under pale vaulted roofs on either side of the tracks that run
// on the city's viaduct, and the walkways that lead from it to the shops, the underground railway and the far side of the junction.
import { plate } from '../silom/masonry.js';
import { person, stream } from './life.js';
import { stairs, walk } from './walks.js';
import { beam, foot, frame, lengths, pane, V, U } from './both.js';
export const S = frame(3213.93, -810.5, -0.62134); // u towards Phrom Phong, v towards Terminal 21
const HALL = 7.2, // floor of the concourse
  LID = 13.4, // its roof
  PLAT = 20.15, // platforms, for the rails of the city's viaduct at 19 m
  IN = 4.32, // inner and outer edge of the platforms, from the middle between the tracks
  OUT = 11.5,
  LONG = 75;
const quiet = { program: 'none', beacons: false };
const sides = [-1, 1];
export default function station(t) {
  t.mass(S.rect(-48, -10.4, 48, 10.4), HALL, LID, 'aq-bts', {
    seed: 0.27,
    roof: { ...quiet, parapet: 0.4, surface: 'roof-screed' },
  });
  t.mass(S.rect(-30, -7, 34, 7), LID - 0.5, 16.9, 'aq-louvre', { seed: 0.3, roof: false });
  t.solid((b) => {
    b.ink(0xc9c7bf, 33);
    // slab of the concourse
    slab(b, S.rect(-49, -11, 49, 11), HALL - 1.1, HALL + 0.1);
    slab(b, S.rect(-48.6, -10.9, 48.6, 10.9), LID - 0.2, LID + 0.35);
    for (const s of sides) {
      const [a, c] = s > 0 ? [IN, OUT] : [-OUT, -IN];
      b.ink(0xd2d0c8, 33);
      slab(b, S.rect(-LONG, a, LONG, c), PLAT - 1.5, PLAT);
      // the vault: a gutter at the tracks, a crown, a long fall to the street
      b.ink(0xdfe1dc, 33);
      const E = [[2.1, 25.2], [4.6, 26.3], [8, 26.5], [11, 25.6], [13, 24.2]]; // prettier-ignore
      for (let i = 1; i < E.length; i++) {
        const [p, q] = [E[i - 1], E[i]],
          A = [S(-LONG - 1, s * p[0]), S(LONG + 1, s * p[0]), S(LONG + 1, s * q[0]), S(-LONG - 1, s * q[0])];
        b.at(0, 0).quad(V(...A[0], p[1]), V(...A[1], p[1]), V(...A[2], q[1]), V(...A[3], q[1]));
      }
      // sheets a stride and a half wide between raised seams, a broader joint over every second frame
      if (t.near)
        for (let u = -LONG, n = 0; u <= LONG; u += 2.5, n++) {
          const wide = n % 8 === 0;
          b.ink(wide ? 0xb9bdba : 0xcfd2cd, 33);
          for (let i = 1; i < E.length; i++) beam(b, [...S(u, s * E[i - 1][0]), E[i - 1][1] + 0.07], [...S(u, s * E[i][0]), E[i][1] + 0.07], wide ? 0.5 : 0.09, 0.09); // prettier-ignore
        }
      b.ink(0xf0f0ec, 33);
      for (const [v, h] of [E[0], E[4]])
        beam(b, [...S(-LONG - 1, s * v), h + 0.12], [...S(LONG + 1, s * v), h + 0.12], 0.16, 0.5);
      // a line of light along the eaves draws the long roofs after dark
      if (t.near) b.ink(0xffe9cc, 28);
      if (t.near) beam(b, [...S(-LONG - 1, s * 13.02), 24.12], [...S(LONG + 1, s * 13.02), 24.12], 0.14, 0.24);
    }
  });
  // the hall over the way down to the underground
  t.mass(foot('link'), HALL - 1, 14.4, 'aq-bts', { seed: 0.71, roof: { ...quiet, parapet: 0.6, surface: 'roof-white' } });
  t.fine(body).fine(platforms).fine(walkways).fine(under);
}
function slab(b, P, h0, h1) {
  b.at(0, 0);
  P.forEach((p, i) => {
    const q = P[(i + 1) % P.length];
    b.quad(V(...p, h0), V(...q, h0), V(...q, h1), V(...p, h1));
  });
  plate(b, P, h1);
  plate(b, P, h0, true);
}
function body(k) {
  const { concrete, clean, steel, neon } = k.H;
  // portal frames: legs on the pavement side of each carriageway carry the hall and the platforms
  k.solid((b) => {
    for (let u = -72; u <= 72; u += 18) {
      const inside = Math.abs(u) < 49;
      b.ink(0xb4b2aa, concrete);
      for (const s of sides) {
        const [x, y] = S(u, s * 9.2);
        b.at(x, y, S.a, 0).box(0, 0, 0, 1.2, inside ? HALL - 1 : 17, 1.1);
        if (inside) b.at(x, y, S.a, LID).box(0, 0, 0, 1, 17 - LID, 0.9);
      }
      const [x, y] = S(u, 0);
      b.at(x, y, S.a, 16.7).box(0, 0, 0, 1.2, 1.95, 21.6, 1);
      if (!inside) b.at(x, y, S.a, 5.6).box(0, 0, 0, 0.9, 0.9, 18);
    }
    // ribs under the platforms and a strip of light along both edges of the concourse
    b.ink(0xbdbbb3, clean);
    for (let u = -73; u <= 73; u += 4) for (const s of sides) b.at(...S(u, s * 9), S.a, PLAT - 2.1).box(0, 0, 0, 0.35, 0.65, 5.2);
    b.ink(0xffe6c4, neon);
    for (const s of sides) {
      beam(b, [...S(-48, s * 10.95), HALL - 0.35], [...S(48, s * 10.95), HALL - 0.35], 0.08, 0.12);
      beam(b, [...S(-LONG, s * 9.4), PLAT - 1.58], [...S(LONG, s * 9.4), PLAT - 1.58], 0.24, 0.06);
      beam(b, [...S(-48, s * 7.4), HALL - 1.14], [...S(48, s * 7.4), HALL - 1.14], 0.2, 0.06);
    }
    // escalators and stairs inside, seen between the roof of the hall and the platforms
    b.ink(0xc7ccce, steel);
    for (const s of sides)
      for (const [u0, u1] of [
        [-40, -22],
        [42, 24],
      ])
        // prettier-ignore
        beam(b, [...S(u0, s * 7.8), LID - 0.5], [...S(u1 + (u1 - u0) * -0.35, s * 7.8), PLAT - 0.9], 3.4, 1.5);
  });
  // the name of the station on the long sides and over the road
  for (const s of sides) {
    const wall = s > 0 ? [S(48, 11), S(-48, 11)] : [S(-48, -11), S(48, -11)];
    k.sign({ th: 'อโศก', text: 'ASOK  E4', wall, t: 0.5, h: 11.6, w: 11, high: 1.7, bg: 0x1c5a34, color: 0xffffff, bright: 1.1 });
    for (const [t, seed] of [[0.14, 0.2], [0.84, 0.6]]) k.screen({ wall, t, h: 8.6, w: 15, high: 3.6, power: 0.9, seed: seed + s * 0.1, frame: false }); // prettier-ignore
    k.board({
      wall: s > 0 ? [S(75, 11.6), S(49, 11.6)] : [S(49, -11.6), S(75, -11.6)],
      h: 14.4,
      w: 20,
      high: 3.4,
      seed: 0.4 + s * 0.2,
    });
    k.board({ wall: s > 0 ? [S(-49, 11.6), S(-75, 11.6)] : [S(-75, -11.6), S(-49, -11.6)], h: 14.4, w: 20, high: 3.4, seed: 0.15 + s * 0.1 }); // prettier-ignore
  }
}
function platforms(k) {
  const { clean, steel, neon, pane: clear, led } = k.H,
    r = U.rnd(88);
  for (const s of sides) {
    const wall = (a, c) => (s > 0 ? [S(c, OUT + 0.02), S(a, OUT + 0.02)] : [S(a, -OUT - 0.02), S(c, -OUT - 0.02)]);
    k.flat(S.rect(-LONG, s > 0 ? IN : -OUT, LONG, s > 0 ? OUT : -IN), PLAT + 0.03, 'aq-floor', { a: S.a });
    k.solid((b) => {
      // the edge: a yellow line and a dark one, tubes of light under the roof
      b.ink(0xe8c02a, clean);
      beam(b, [...S(-LONG, s * (IN + 0.75)), PLAT + 0.05], [...S(LONG, s * (IN + 0.75)), PLAT + 0.05], 0.3, 0.03);
      b.ink(0xe4f0ff, neon);
      for (const v of [5.6, 9.6]) for (let u = -72; u < 72; u += 8) beam(b, [...S(u, s * v), 24.9 + (v < 7 ? 0.7 : 0.2)], [...S(u + 5.6, s * v), 24.9 + (v < 7 ? 0.7 : 0.2)], 0.14, 0.08); // prettier-ignore
    });
    k.solid((b) => {
      for (let u = -70; u <= 70; u += 10) {
        // a post with two arms carries the vault
        const [x, y] = S(u, s * 9.4);
        b.ink(0xe6e8e4, steel).at(x, y, S.a, PLAT).box(0, 0, 0, 0.34, 5, 0.34);
        beam(b, [...S(u, s * 9.4), 24.2], [...S(u, s * 2.3), 25.2], 0.22, 0.36);
        beam(b, [...S(u, s * 9.4), 24.9], [...S(u, s * 12.8), 24.2], 0.2, 0.3);
      }
      // wind screens on the outer edge
      b.ink(0xb9cdd0, clear);
      for (let u = -74; u < 74; u += 4) pane(b, [...S(u, s * OUT), PLAT + 0.2], [...S(u + 3.8, s * OUT), PLAT + 0.2], 1.7);
      b.ink(0xd9dbd7, clean);
      beam(b, [...S(-LONG, s * OUT), PLAT + 0.3], [...S(LONG, s * OUT), PLAT + 0.3], 0.16, 0.4);
      beam(b, [...S(-LONG, s * OUT), PLAT + 1.98], [...S(LONG, s * OUT), PLAT + 1.98], 0.1, 0.08);
      // heads of the stairs, benches, boards with the time of the next train
      for (const u of [-26, 28]) b.at(...S(u, s * 8), S.a, PLAT).ink(0xcfd8da, clear).box(0, 0, 0, 13, 1.15, 3.2).ink(0x2a2e30, clean).box(0, 0.02, 0, 12.6, 0.06, 2.9); // prettier-ignore
      for (const u of [-52, -8, 8, 52]) b.at(...S(u, s * 10.6), S.a, PLAT).ink(0x9aa0a2, steel).box(0, 0.4, 0, 5, 0.08, 0.5).box(-2, 0, 0, 0.1, 0.4, 0.4).box(2, 0, 0, 0.1, 0.4, 0.4); // prettier-ignore
      for (const u of [-44, 0, 44]) b.at(...S(u, s * 6.6), S.a, 23.2).ink(0x101416, clean).box(0, 0, 0, 2.6, 0.7, 0.2).ink(0xffa030, led).box(-0.3, 0.2, 0, 1.7, 0.12, 0.24).box(-0.3, 0.42, 0, 1.2, 0.12, 0.24); // prettier-ignore
    });
    for (const u of [-56, -18, 18, 56]) {
      k.sign({ th: 'อโศก', text: 'Asok', wall: wall(u - 3, u + 3), h: PLAT + 0.55, w: 3.6, high: 1.1, bg: 0xf4f4f0, color: 0x1c5a34, out: -0.25, bright: 1.1 }); // prettier-ignore
      k.sign({ th: 'อโศก', text: 'Asok', wall: s > 0 ? [S(u - 3, 10.8), S(u + 3, 10.8)] : [S(u + 3, -10.8), S(u - 3, -10.8)], h: PLAT + 1.5, w: 3.2, high: 1, bg: 0x1c5a34, color: 0xffffff, bright: 1.2 }); // prettier-ignore
    }
    for (let i = 0; i < 70; i++) {
      // people wait in twos and threes where the doors will be
      const d = Math.round(r.in(-10.4, 10.4)) * 6.6 + r.in(-1.4, 1.4),
        v = IN + 1.3 + r() ** 1.6 * 4.6;
      person(k, ...S(d, s * v), PLAT + 0.04, S.a + (s > 0 ? -1.57 : 1.57) + r.in(-0.7, 0.7), r, r.is(0.2));
    }
    for (let u = -66; u <= 66; u += 12) k.glow(...S(u, s * 8), 8, 0xe8f0ff, 1.5, PLAT + 0.08);
  }
}
// ---- the walkways ----
export const EXIT = [3359, -913]; // where the walkway under the viaduct divides, south-east of the junction
function walkways(k) {
  const H = HALL + 0.1,
    axis = [S(49, 0), S(75, 0), S(100, 0), S(130, -0.6), [3341, -900.4], EXIT],
    east = lengths(axis).at(-1);
  // under the viaduct over the whole junction, then to Interchange 21 on one side and Exchange Tower on the other
  walk(k, axis, H, { w: 7.4, roof: 3.6, open: [[east - 6, east + 1, -1], [east - 5, east + 1, 1]] }); // prettier-ignore
  walk(k, [EXIT, [3366.5, -900.5], [3370.4, -896], [3371.6, -885]], H, { w: 4.6, legs: [15] });
  walk(k, [EXIT, [3369, -920], [3369.6, -932], [3367.4, -944]], H, { w: 5, legs: [12] });
  stairs(k, [3347.6, -923.6], [3364.6, -935.8], 0.2, H, 2.6);
  stairs(k, [3386.5, -911.5], [3371.8, -899.4], 0.2, H, 2.2);
  // across the road at the end of the concourse, with flights down to both pavements
  walk(k, [S(44, -11), S(44, -15.4)], H, { w: 5 });
  walk(k, [S(39.4, -15.4), S(61, -15.4)], H, { w: 3.6, legs: [3, 20], open: [[2, 8, -1]] });
  stairs(k, S(20.5, -15.4), S(39.4, -15.4), 0.2, H, 3);
  stairs(k, S(80.5, -15.6), S(61, -15.4), 0.2, H, 3);
  walk(k, [S(44, 11), S(44, 28.5)], H, { w: 6, legs: [9.6], glass: true });
  stairs(k, S(24, 16.4), S(41, 16.4), 0.2, H, 2.6);
  stairs(k, S(64, 16), S(47, 16.2), 0.2, H, 2.6);
  // the west end, down to Soi 19
  walk(k, [S(-36, 11), S(-36, 13.6)], H, { w: 5 });
  stairs(k, S(-56, 13.8), S(-38.4, 13.8), 0.2, H, 2.8);
  // to the glass front of Terminal 21
  const A = S(-22, 11),
    B = [3209.6, -757.6];
  walk(k, [A, B], H, { w: 7, roof: 4, glass: true, legs: [12] });
  k.sign({ text: 'TERMINAL 21', wall: [S(-18, 24), S(-26, 24)], h: H + 4.8, w: 8, high: 1.1, style: 'letters', color: 0xffffff });
  // the bent covered way along the glass front and round the nose of the building to the link hall
  walk(k, [[3199.4, -757.4], [3206, -761], [3213, -767.6], [3219.6, -776.2], [3225.4, -783.8], [3232, -789.4], [3240, -792.6], [3245.4, -796], [3249, -801.4], [3250.4, -808], [3254.4, -813.6], [3260, -817]], H, { w: 3.6, legs: [3, 24, 37, 50, 63], open: [[7, 15, 1]] }); // prettier-ignore
  // west along the viaduct towards Soi 12 and across to Robinson
  const west = [S(-49, 0), S(-75, 0), S(-110, 0), S(-164, 0)];
  walk(k, west, H, { w: 6.4, roof: 3.6 });
  walk(k, [S(-160, 3.2), S(-160, 22)], H, { w: 4, legs: [13] });
  stairs(k, S(-136, 15.4), S(-157.6, 15.4), 0.2, H, 2.4);
  // walkers
  stream(k, axis, H, 2.6, 2.6, 3);
  stream(k, west, H, 4.2, 2.2, 4);
  stream(k, [A, B], H, 1.9, 2.6, 5);
  stream(k, [S(44, 11), S(44, 28)], H, 1.8, 2.2, 6);
  stream(k, [EXIT, [3366.5, -900.5], [3371.6, -885]], H, 3, 1.5, 7);
  stream(k, [EXIT, [3369, -920], [3367.4, -944]], H, 3, 1.6, 8);
  // signs hung in the walkway: which way to what
  const guide = (text, th, x, y, face) => k.sign({ text, th, at: [x, y, H + 2.55], face, w: 4.6, high: 0.62, bg: 0x20262a, color: 0xffffff, bright: 1.1 }); // prettier-ignore
  const [gx, gy] = S(52, 0);
  guide('EXCHANGE TOWER   INTERCHANGE 21', 'ทางออก 3  4', gx, gy, 305);
  guide('TERMINAL 21   SOI 19', 'ทางออก 1', ...S(-52, 0), 125);
  guide('MRT SUKHUMVIT', 'รถไฟฟ้าใต้ดิน', ...S(44, 14), 215);
}
// ---- the entrances of the underground railway ----
function under(k) {
  const { clean, steel, pane: clear, neon, stone } = k.H;
  // a glass box with a bent roof over stairs that go down; number: its exit
  const mouth = (x, y, a, number) => {
    const f = frame(x, y, a);
    k.solid((b) => {
      b.at(x, y, a, 0).ink(0xb9b4a8, stone).box(0, 0, 0, 11.4, 0.45, 5.2);
      b.ink(0x15181a, clean).box(1, 0.46, 0, 8, 0.05, 3.4);
      b.ink(0xb5c9cc, clear);
      pane(b, [...f(-5.2, -2.4), 0.45], [...f(5.2, -2.4), 0.45], 2.6);
      pane(b, [...f(5.2, -2.4), 0.45], [...f(5.2, 2.4), 0.45], 2.6);
      pane(b, [...f(5.2, 2.4), 0.45], [...f(-5.2, 2.4), 0.45], 2.6);
      b.ink(0xe4e6e3, steel);
      for (const u of [-5.2, -1.8, 1.8, 5.2]) for (const v of [-2.4, 2.4]) b.at(...f(u, v), a, 0.4).box(0, 0, 0, 0.14, 2.9, 0.14); // prettier-ignore
      // roof: a shallow wave
      const n = 8,
        z = (i) => 3.35 + Math.sin((i / n) * Math.PI) * 0.7;
      b.ink(0xf1f2ef, clean);
      for (let i = 0; i < n; i++) beam(b, [...f(-6.6 + (i * 12.8) / n, 0), z(i)], [...f(-6.6 + ((i + 1) * 12.8) / n, 0), z(i + 1)], 5.9, 0.18); // prettier-ignore
      b.ink(0xf4faff, neon);
      for (const v of [-1.3, 1.3]) beam(b, [...f(-4.8, v), 3.24], [...f(4.8, v), 3.24], 0.16, 0.06);
      b.ink(0x1d3f8f, clean);
      b.at(...f(-7.6, 2.8), a, 0).box(0, 0, 0, 0.18, 5.2, 0.18);
    });
    k.sign({ text: 'MRT  ' + number, th: 'สุขุมวิท', at: [...f(-7.6, 2.8), 4], a: a - Math.PI / 2, w: 2.2, high: 1.3, bg: 0x1d3f8f, color: 0xffffff, bright: 1.3 }); // prettier-ignore
    k.sign({ text: 'SUKHUMVIT  EXIT ' + number, th: 'สุขุมวิท ทางออก ' + number, at: [...f(-5.5, 0), 2.7], a: a - Math.PI / 2, w: 4.2, high: 0.56, bg: 0x1d3f8f, color: 0xffd84a, bright: 1.2 }); // prettier-ignore
    k.glow(...f(-6, 0), 7, 0xeaf3ff, 2.4);
    k.glow(...f(1, 0), 6, 0xeaf3ff, 1.6, 0.5);
    const r = U.rnd(x);
    for (let i = 0; i < 7; i++)
      person(k, ...f(r.in(-13, -6), r.in(-3, 3)), 0.15, a + (i % 2 ? 0 : Math.PI) + r.in(-0.4, 0.4), r, true);
  };
  mouth(3342.4, -834.4, 1.36, 2);
  mouth(3310.4, -789, 1.36, 1);
  // under the link hall: open ground floor on round columns with escalators down
  const L = foot('link');
  k.solid((b) => {
    b.ink(0xb9b7af, k.H.concrete);
    for (const [x, y] of [[3261, -818], [3269, -814], [3268.6, -820.4], [3279, -828], [3282, -822.4], [3296.6, -829.6], [3297.4, -825]]) b.at(x, y, 0, 0).loft([[0.55, 0], [0.55, HALL - 1]], 12); // prettier-ignore
    slab(b, L, HALL - 1.3, HALL - 0.9);
  });
  stairs(k, [3297, -826.6], [3284, -824], 0.2, HALL, 3, { roof: false });
  k.sign({ text: 'MRT  BTS', th: 'รถไฟฟ้า สุขุมวิท อโศก', wall: [L[6], L[7]], h: 12, w: 7, high: 1.4, bg: 0x1d3f8f, color: 0xffffff, bright: 1.2 }); // prettier-ignore
  k.sign({ text: 'SUKHUMVIT  EXIT 3', th: 'สุขุมวิท ทางออก 3', wall: [L[5], L[6]], t: 0.5, h: 5, w: 6, high: 0.8, bg: 0x1d3f8f, color: 0xffd84a, bright: 1.2 }); // prettier-ignore
  k.glow(3290, -827, 9, 0xf2f6ff, 2.2);
}
