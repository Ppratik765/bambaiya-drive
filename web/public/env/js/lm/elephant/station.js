// The two Skytrain stations on this stretch of Phahonyothin Road: a hall under the tracks, a platform on either side, one long white roof in
// two curved halves with a gap for the hot air between them. The viaduct itself is generated; its rails lie 19 m above the road here.
// Frame of a station: u along the line to the north-east, v to its left.
import { Vector3 } from 'three';
import { frame, prism } from './both.js';
import { bench, folk } from '../silom/life.js';
import { rnd } from '../../hero/util.js';
const RAIL = 19,
  PLAT = RAIL + 1.05,
  HALL = 11.9, // floor of the hall
  HALF = 75, // of the platforms
  EDGE = 4.05,
  BACK = 10.6;
const LINE = Math.atan2(127.2, 71.2);
export const STATIONS = [
  { x: 3805.6, y: 8829.4, en: 'PHAHON YOTHIN 24', th: 'พหลโยธิน 24', no: 'N10', stairs: [[1, 1], [1, -1], [-1, 1], [-1, -1]], seed: 1 }, // prettier-ignore
  { x: 4157.6, y: 9453.4, en: 'RATCHAYOTHIN', th: 'รัชโยธิน', no: 'N11', stairs: [[1, 1], [1, -1], [-1, 1], [-1, -1]], seed: 2 }, // prettier-ignore
];
const WHITE = 0xeceeea,
  PALE = 0xc9c7bf,
  CONC = 0xaaa79e,
  STEEL = 0x8f999d,
  GREEN = 0x3d8a4e;
// height of the roof at a distance v from the middle
const vault = (v) => 28.9 - 3.4 * Math.pow(Math.max(0, Math.abs(v) - 0.9) / 11.6, 1.9);
const EAVE = 12.5;

export default function stations(t) {
  for (const s of STATIONS) station(t, s);
}
function station(t, s) {
  const S = frame(s.x, s.y, LINE),
    slab = (b, u0, u1, v0, v1, y0, y1, o) => prism(b, S.rect(u0, v0, u1, v1), y0, y1, o);
  const p = (u, v, y) => {
    const [x, z] = S(u, v);
    return new Vector3(x, y, -z);
  };
  t.solid((b) => {
    // roof: two shells, thin, seen from both sides
    const n = t.near ? 9 : 3,
      m = t.near ? 25 : 1;
    b.at(0, 0);
    for (const q of [-1, 1])
      for (let i = 0; i < n; i++) {
        const [a, c] = [i, i + 1].map((j) => 0.9 + ((EAVE - 0.9) * j) / n),
          // a strip of opal panes near the ridge on the east side lets daylight on to the tracks
          pane = q < 0 && i < n * 0.34;
        for (let j = 0; j < m; j++) {
          const [u0, u1] = [j, j + 1].map((k) => -HALF - 1.5 + ((2 * HALF + 3) * k) / m);
          for (const [dy, up] of [
            [0, 1],
            [-0.14, 0],
          ]) {
            // prettier-ignore
            if (!t.near && !up) continue;
            b.ink(up ? (pane ? 0xcfdccb : WHITE) : pane ? 0xe4ecd8 : 0xdfe1dc, !t.near ? 3 : up ? 33 : 34);
            const Q = [p(u0, a * q, vault(a) + dy), p(u1, a * q, vault(a) + dy), p(u1, c * q, vault(c) + dy), p(u0, c * q, vault(c) + dy)]; // prettier-ignore
            if (q > 0 === !!up) Q.reverse();
            // after dark the lamps on the platforms light it from below
            b.quad(Q[3], Q[2], Q[1], Q[0], null, [[u0, c], [u1, c], [u1, a], [u0, a]].map(([x, y]) => (up ? [x, y] : [x + 99, 1.1]))); // prettier-ignore
          }
        }
        if (!t.near) continue;
        // seams of the sheets
        b.ink(0xc9ccc8, 33);
        for (let j = 0; j <= m; j++) {
          const u = -HALF - 1.5 + ((2 * HALF + 3) * j) / m;
          b.rod(p(u, a * q, vault(a) + 0.03).toArray(), p(u, c * q, vault(c) + 0.03).toArray(), 0.05, 0.05, 4);
        }
      }
    // ridge vent, gutters
    b.ink(0xd9dcd8, 33);
    slab(b, -HALF - 1.5, HALF + 1.5, -1.5, 1.5, 29.35, 29.6);
    for (const q of [-1, 1])
      slab(b, -HALF - 1.6, HALF + 1.6, q * EAVE - 0.16, q * EAVE + 0.16, vault(EAVE) - 0.3, vault(EAVE) + 0.1);
  });
  t.solid((b) => {
    // platforms and the hall below
    b.ink(PALE, 33);
    for (const q of [-1, 1]) slab(b, -HALF, HALF, Math.min(q * EDGE, q * BACK), Math.max(q * EDGE, q * BACK), PLAT - 0.75, PLAT);
    b.ink(CONC, t.near ? 19 : 0);
    slab(b, -46, 46, -11.2, 11.2, HALL - 0.8, HALL);
    slab(b, -46, 46, -11.2, 11.2, RAIL - 1.9, RAIL - 1.35);
    if (!t.near) {
      b.ink(0x7f8a8e, 8);
      slab(b, -44, 44, -10.8, 10.8, HALL, RAIL - 1.8);
      b.ink(0xb9bcb8, 0);
      for (const q of [-1, 1]) slab(b, -HALF, HALF, q * BACK - 0.1, q * BACK + 0.1, PLAT, PLAT + 1.5);
    }
  });
  if (!t.near) return;
  t.solid((b) => {
    // hammerheads on the piers in the central reserve carry the hall
    b.ink(CONC, 19);
    for (let u = -37.5; u <= 37.6; u += 25) {
      slab(b, u - 1.1, u + 1.1, -1.2, 1.2, 0, HALL - 0.8);
      const f = [[-10.4, HALL - 1.4], [-1.6, HALL - 3.1], [1.6, HALL - 3.1], [10.4, HALL - 1.4], [10.4, HALL - 0.8], [-10.4, HALL - 0.8]]; // prettier-ignore
      for (const [d, r] of [
        [-1, 1],
        [1, 0],
      ]) {
        // prettier-ignore
        const P = f.map(([v, y]) => p(u + d, v, y));
        if (r) P.reverse();

        for (let i = 1; i < 5; i++) b.tri(P[0], P[i], P[i + 1]);
      }
      for (let i = 0; i < 3; i++) b.quad(p(u - 1, ...f[i + 1]), p(u + 1, ...f[i + 1]), p(u + 1, ...f[i]), p(u - 1, ...f[i]));
    }
    // brackets under the ends of the platforms
    for (const u of [-68, -56, 56, 68]) slab(b, u - 0.5, u + 0.5, -BACK, BACK, PLAT - 1.9, PLAT - 0.75);
  });
  t.solid((b) => {
    // yellow line along the edge, parapets with a steel rail, posts and ribs
    for (const q of [-1, 1]) {
      const v = (a, c) => [Math.min(q * a, q * c), Math.max(q * a, q * c)];
      slab(b.ink(0xe0b030, 33), -HALF, HALF, ...v(EDGE + 0.9, EDGE + 1.3), PLAT, PLAT + 0.012, { foot: false });
      slab(b.ink(0xf0efe8, 33), -HALF, HALF, ...v(EDGE, EDGE + 0.12), PLAT, PLAT + 0.012, { foot: false });
      slab(b.ink(0xd2d3cd, 33), -HALF, HALF, ...v(BACK - 0.12, BACK + 0.06), PLAT - 0.9, PLAT + 1.05);
      slab(b.ink(GREEN, 33), -HALF, HALF, ...v(BACK + 0.05, BACK + 0.1), PLAT - 0.35, PLAT + 0.05);
      for (let i = 0; i <= 12; i++) {
        const u = -HALF + 1.5 + i * 12.25;
        b.ink(STEEL, 33).rod(p(u, q * 8.9, PLAT).toArray(), p(u, q * 8.9, vault(8.9) - 0.3).toArray(), 0.17, 0.15, 8);
        b.rod(p(u, q * 8.9, PLAT + 3.4).toArray(), p(u, q * 3.4, vault(3.4) - 0.25).toArray(), 0.09, 0.09, 6);
        b.rod(p(u, q * 8.9, PLAT + 3.4).toArray(), p(u, q * 12.1, vault(12.1) - 0.2).toArray(), 0.09, 0.09, 6);
        for (let k = 0; k < 4; k++) {
          const [a, c] = [k, k + 1].map((j) => 0.9 + (11.6 * j) / 4);
          b.rod(p(u, q * a, vault(a) - 0.22).toArray(), p(u, q * c, vault(c) - 0.22).toArray(), 0.12, 0.12, 5);
        }
      }
      // light tubes, one row above each platform and one above the hall floor
      b.ink(0xf4f8ff, 28);
      for (let u = -HALF + 4; u < HALF; u += 6.1)
        slab(b, u - 1.2, u + 1.2, q * 6.9 - 0.09, q * 6.9 + 0.09, vault(6.9) - 0.62, vault(6.9) - 0.5);
      for (let u = -42; u < 43; u += 6) slab(b, u - 1.2, u + 1.2, q * 7 - 0.09, q * 7 + 0.09, RAIL - 2.08, RAIL - 1.98);
      // hall: parapet, slender posts, screen of louvres over half of the opening
      slab(b.ink(0xd2d3cd, 33), -46, 46, ...v(11.05, 11.25), HALL - 0.8, HALL + 1.1);
      slab(b.ink(GREEN, 33), -46, 46, ...v(11.25, 11.31), HALL - 0.3, HALL + 0.1);
      b.ink(STEEL, 12);
      for (const [u0, u1] of [[-46, -30], [-12, 12], [30, 46]]) slab(b, u0, u1, ...v(11, 11.12), HALL + 1.1, RAIL - 1.9); // prettier-ignore
      b.ink(STEEL, 33);
      for (let u = -46; u <= 46; u += 11.5) slab(b, u - 0.14, u + 0.14, ...v(10.9, 11.15), HALL, RAIL - 1.9);
    }
    // its ceiling, lit from the floor
    b.at(0, 0).ink(0xe6e8e2, 34);
    for (const q of [-1, 1]) b.quad(p(-46, q < 0 ? -11 : 3.5, RAIL - 1.92), p(-46, q < 0 ? -3.5 : 11, RAIL - 1.92), p(46, q < 0 ? -3.5 : 11, RAIL - 1.92), p(46, q < 0 ? -11 : 3.5, RAIL - 1.92), null, [[0, 0.8], [0, 0.8], [92, 0.8], [92, 0.8]]); // prettier-ignore
    // the hall itself: ticket office and a kiosk in the middle, gates either side
    slab(b.ink(0xe6e6e0, 34), -14, 14, -3.4, 3.4, HALL, HALL + 3.4);
    slab(b.ink(GREEN, 33), -14.1, 14.1, -3.5, 3.5, HALL + 2.7, HALL + 3.1);
    b.ink(0x59636a, 33);
    for (const u of [-20, 20])
      for (let v = -8.4; v < 8.5; v += 1.2) slab(b, u - 0.8, u + 0.8, v - 0.12, v + 0.12, HALL, HALL + 1);
  });
  for (const [e, q] of s.stairs) t.solid((b) => stair(b, S, p, e, q));
  t.fine((k) => furnish(k, S, s));
}
const FOOT_U = 24; // plan length of a flight
// from the hall's edge down to the pavement, alongside the road, under a glass roof
function stair(b, S, p, e, q) {
  const [u0, u1] = [e * 40, e * (40 + FOOT_U)],
    [v0, v1] = [q * 11.4, q * 14.4],
    run = (y0, y1, a, c, h, ink, m) => {
      // a sloping box from (u0, y0) to (u1, y1), h thick, between v = a and c
      b.at(0, 0).ink(ink, m);
      const Q = [[u0, y0], [u1, y1], [u1, y1 - h], [u0, y0 - h]]; // prettier-ignore
      for (let i = 0; i < 4; i++) {
        const [f, g] = [Q[i], Q[(i + 1) % 4]];
        b.quad(p(f[0], a, f[1]), p(g[0], a, g[1]), p(g[0], c, g[1]), p(f[0], c, f[1]));
      }
      for (const v of [a, c]) b.quad(...Q.map(([u, y]) => p(u, v, y)));
    };
  prism(
    b.ink(CONC, 19),
    S.rect(Math.min(e * 37, u0), Math.min(q * 11, v1), Math.max(e * 37, u0), Math.max(q * 11, v1)),
    HALL - 0.6,
    HALL,
  );
  run(HALL, 0.15, v0, v1, 0.5, 0xa9a69d, 19);
  for (const v of [v0, v1]) run(HALL + 1.1, 1.25, v - 0.05, v + 0.05, 1.3, 0xd2d3cd, 33);
  for (const v of [v0, v1]) run(HALL + 1.2, 1.35, v - 0.06, v + 0.06, 0.1, STEEL, 33);
  run(HALL + 3.9, 4.05, q * 11.1, q * 14.7, 0.08, 0xb8c8c6, 27);
  b.ink(STEEL, 33);
  for (let i = 0; i <= 5; i++) {
    const u = u0 + ((u1 - u0) * i) / 5,
      y = HALL + ((0.15 - HALL) * i) / 5;
    for (const v of [v0, v1]) b.rod(p(u, v, y).toArray(), p(u, v, y + 3.9).toArray(), 0.07, 0.07, 6);
    b.rod(p(u, v0, y + 3.82).toArray(), p(u, v1, y + 3.82).toArray(), 0.07, 0.07, 6);
  }
  // steps, dark lines from afar and treads from close by
  b.ink(0x86837b, 33);
  for (let i = 1; i < 72; i += 2) {
    const u = u0 + ((u1 - u0) * i) / 72,
      y = HALL + ((0.15 - HALL) * i) / 72;
    b.quad(p(u - 0.14 * e, v0, y + 0.13), p(u + 0.14 * e, v0, y + 0.03), p(u + 0.14 * e, v1, y + 0.03), p(u - 0.14 * e, v1, y + 0.13)); // prettier-ignore
  }
  // lift tower beside the landing
  const L = S.rect(
    Math.min(e * 34.2, e * 37),
    Math.min(q * 11.4, q * 14),
    Math.max(e * 34.2, e * 37),
    Math.max(q * 11.4, q * 14),
  );
  prism(b.ink(0x9fb4b8, 27), L, 0, HALL + 4);
  b.ink(STEEL, 33);
  for (const [x, y] of L) b.rod([x, 0, -y], [x, HALL + 4.2, -y], 0.11, 0.11, 6);
  for (const h of [3.2, 7.4, HALL, HALL + 4]) prism(b, L, h, h + 0.22, { holes: [] });
}
function furnish(k, S, s) {
  const r = rnd(s.seed * 5.1),
    few = k.sys.small ? 0.5 : 1,
    sit = bench(k),
    man = folk(k),
    CLOTHES = [0xd8d4cc, 0x3a4a66, 0xa83a34, 0xe0c060, 0x2f2f33, 0x6a8a7a, 0xc8a8b0, 0x88a0b8, 0xf0f0ea];
  for (const q of [-1, 1]) {
    // tiled floors
    const tile = (u, a, b, y) => k.flat(S.rect(-u, Math.min(q * a, q * b), u, Math.max(q * a, q * b)), y, 'el-tile', { a: S.a });
    tile(HALF, EDGE + 1.3, BACK - 0.12, PLAT + 0.01);
    tile(46, 3.5, 11, HALL + 0.01);
    const a = S.a + (q < 0 ? Math.PI : 0);
    for (let i = 0; i < 6; i++) sit(...S(-62 + i * 24.8, q * 7.4), PLAT, { a: S.a });
    // waiting where the doors will be
    for (let i = 0; i < 30 * few; i++) man(...S(r.in(-0.9, 0.9) * HALF, q * r.in(5.7, 8.3)), PLAT, { a: S.a - q * 1.57 + r.in(-0.7, 0.7), s: r.in(0.92, 1.05), color: r.pick(CLOTHES) }); // prettier-ignore
    for (let i = 0; i < 9 * few; i++) man(...S(r.in(-40, 40), q * r.in(4.5, 10)), HALL, { a: r() * 6.28, s: r.in(0.92, 1.05), color: r.pick(CLOTHES) }); // prettier-ignore
    // name boards: at right angles to nothing, along the back of the platform and on the hall's side
    const board = (u, h, w, high) => k.sign({ text: s.en, th: s.th, at: [...S(u, q * (h > PLAT ? BACK - 0.4 : 11.4)), h], a: h > PLAT ? a : a + Math.PI, w, high, style: 'lightbox', bg: 0x20303a, color: 0xffffff }); // prettier-ignore
    for (const u of [-50, 0, 50]) board(u, PLAT + 1.5, 6, 1);
    board(0, HALL + 1.3, 11, 1.5);
    for (let u = -66; u < 70; u += 12) k.glow(...S(u, q * 7), 7.5, 0xe8f0ff, 1.7, PLAT + 0.05);
    for (let u = -40; u < 42; u += 13) k.glow(...S(u, q * 7), 7, 0xf4f0e4, 1.6, HALL + 0.05);
  }
  for (const [e, q] of s.stairs) {
    k.glow(...S(e * (41 + FOOT_U), q * 12.9), 5, 0xf0f4ff, 1.4);
    k.sign({ text: s.no, at: [...S(e * (40.6 + FOOT_U), q * 10.9), 2.6], a: S.a + (e > 0 ? Math.PI / 2 : -Math.PI / 2), w: 1.6, high: 0.8, style: 'lightbox', bg: 0x2f7d43, color: 0xffffff }); // prettier-ignore
  }
}
