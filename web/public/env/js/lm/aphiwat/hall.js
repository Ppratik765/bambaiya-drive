// The hall itself: roof shells, the arch over the entrance, the folded roof beside it, walls and ends.
// far(b): the whole of it, always drawn; lod(b): stand-ins that make way for near(b) close by.
import { M } from './mat.js';
import { END, RIBS, STEP, shell, top, ARCH, arch } from './plan.js';
import { floor, wall, block } from './shape.js';
const WHITE = 0xf3f1ec,
  TRIM = 0xf6f6f4,
  PANE = 0x2c3a42,
  GLOW = 0xffe2b0;
const S = (u) => END - 2 * END * u;
export const FOLDS = Array.from({ length: 7 }, (_, i) => 71.5 + 29.65 * i); // tips of the folded roof
const TIP = 4.4,
  EDGE = 82, // where the folds have run out
  BED = 22.7;
function shells(b, nu, a, c) {
  RIBS.forEach(([w, e], k) => {
    const l = e - w,
      q0 = k ? 7.2 / l : 0,
      put = (from, to, n, mat, panel, ink, ink2) => {
        const len = [0];
        for (let i = 1; i <= 40; i++) {
          const [t0, d0] = shell(k, from + ((to - from) * (i - 1)) / 40),
            [t1, d1] = shell(k, from + ((to - from) * i) / 40);
          len.push(len[i - 1] + Math.hypot(t1 - t0, d1 - d0));
        }
        const V = (q) => len[Math.round(q * 40)];
        b.ink(ink, mat, ink2).panel(...panel);
        b.sheet(
          (u, q) => {
            // more rows where the curve is tight
            const p = from + (to - from) * (k ? q : q ** 1.5),
              [t, d] = shell(k, p);
            return [S(u), top(S(u)) + d, t];
          },
          nu,
          n,
          (u, q) => [S(u), V(k ? q : q ** 1.5)],
        );
      };
    if (k) put(0.004, q0, a, M.strip, [1.6, 0], PANE, GLOW);
    put(q0, 1 + 0.9 / l, c + (k ? 0 : 3), M.roof, [0.6, 13], WHITE);
  });
}
export function far(b) {
  shells(b, 26, 4, 2);
  // eastern edges: a white border and the glass below it
  RIBS.forEach(([, e], k) => {
    const y = (o) => (p) => top(-END + 2 * END * p) + o;
    b.ink(TRIM, M.paint).panel(6, 0);
    wall(b, [-END, e + 0.9], [END, e + 0.9], y(-1.25), y(-0.34), 22);
    if (k < 5) {
      b.ink(PANE, M.strip, GLOW).panel(1.6, 0);
      wall(b, [-END, e], [END, e], y(-STEP), y(-0.6), 22);
    }
  });
  // above the entrance hall and the folded roof
  const T = (s0, s1) => (p) => top(s0 + (s1 - s0) * p) - 0.6;
  b.ink(PANE, M.strip, GLOW).panel(1.6, 0);
  wall(b, [-113, 47], [43, 47], 16, T(-113, 43), 10);
  wall(b, [43, 47], [END, 47], BED - 0.4, T(43, END), 10);
  b.ink(PANE, M.glass, GLOW).panel(3.2, 4.4);
  wall(b, [-END, 47], [-113, 47], 8.5, T(-END, -113), 8);
  // west front
  wall(b, [END, -97], [-END, -97], 8.5, (p) => top(END - 2 * END * p) - 9.2, 22);
  b.ink(0xb9b2a6, M.room, GLOW).panel(8, 7.3);
  wall(b, [END, -97], [-END, -97], 0, 7.5);
  wall(b, [-END, 47], [-113, 47], 0, 7.5);
  b.ink(TRIM, M.paint).panel(8, 0);
  block(b, -END, END, -97.6, -96.4, 7.4, 8.6);
  block(b, -END, -113, 46.4, 47.6, 7.4, 8.6);
  vault(b, 30);
  folds(b);
  // floors of the two track levels, seen at the ends
  b.ink(0xaaa498, M.concrete).panel(8, 0);
  for (const e of [-1, 1]) {
    const w = (t0, t1, y0, y1, s = END) => (e > 0 ? wall(b, [s, t1], [s, t0], y0, y1) : wall(b, [-s, t0], [-s, t1], y0, y1));
    w(-97, 47, 8.1, 9.7, END + 0.4);
    w(-97, 47, 15.6, 17.8, END + 0.4);
    floor(b, e > 0 ? END - 8 : -END - 0.4, e > 0 ? END + 0.4 : -END + 8, -97, 47, 17.6);
    b.push().ink(0x9d988e, M.room, GLOW).panel(10.5, 7.8);
    w(-97, 47, 0, 8.1, END - 1.5);
    b.pop();
  }
  // caps over the ends of the shells
  b.ink(TRIM, M.paint).panel(0, 0);
  for (const e of [-1, 1])
    RIBS.forEach((_, k) => {
      const n = 8,
        y = top(e * END),
        s = e * (END + 0.5);
      for (let i = 0; i < n; i++) {
        const [t0, d0] = shell(k, (i / n) ** 1.7),
          [t1, d1] = shell(k, ((i + 1) / n) ** 1.7),
          P = [[s, y + d0 - 0.75, t0], [s, y + d1 - 0.75, t1], [s, y + d1 + 0.12, t1], [s, y + d0 + 0.12, t0]]; // prettier-ignore
        b.poly(e < 0 ? P : P.reverse());
      }
    });
  // plant block at the south-west corner
  b.ink(0xb9b5ab, M.concrete).panel(6, 0);
  block(b, -326, -276, -126, -103, 0, 3.2, { lid: false });
  b.ink(0xd3d5d2, M.paint).panel(3.3, 0.5); // louvres
  block(b, -325.8, -276.2, -125.8, -103.2, 3.2, 16.6, { lid: false });
  b.ink(TRIM, M.paint).panel(6.6, 0);
  for (const [s0, s1, t0, t1] of [[-326.3, -275.7, -126.3, -125.6], [-326.3, -275.7, -103.4, -102.7], [-326.3, -325.6, -125.6, -103.4], [-276.4, -275.7, -125.6, -103.4]]) block(b, s0, s1, t0, t1, 16.6, 17.5, { bottom: true }); // prettier-ignore
  b.ink(0x4a4a48, M.dark);
  floor(b, -326, -276, -126, -103, 15.6);
}
// the way in under the roof at both ends, as a picture of a lit hall
export function lod(b) {
  b.ink(0x8f8a80, M.room, GLOW);
  for (const e of [-1, 1])
    for (const [y0, y1, t0] of [
      [9.7, 15.6, -97],
      [17.8, 25.6, -88], // the outermost shell comes down in front of the rest
    ]) {
      b.panel(10.5, y1 - y0);
      const s = e * (END - 7);
      b.push().move(0, y0, 0);
      e > 0 ? wall(b, [s, 47], [s, t0], 0, y1 - y0) : wall(b, [s, t0], [s, 47], 0, y1 - y0);
      b.pop();
    }
  // rows of cooling fans on the plant block
  for (let s = -319; s < -280; s += 9) {
    b.ink(0xb9bbb6, M.ribbed).panel(1, 0).box(s, 15.6, -114.5, 7, 2.6, 19.8);
    b.ink(0x3c3f40, M.dark).panel(0, 0);
    for (const t of [-120.2, -108.8]) b.poly(Array.from({ length: 8 }, (_, i) => [s + 2.5 * Math.cos(i * 0.785), 18.24, t - 2.5 * Math.sin(i * 0.785)])); // prettier-ignore
  }
}
function vault(b, n) {
  const { s: c, r, y, h, t0, t1 } = ARCH,
    at = (u, o = 0) => {
      const a = Math.PI * u;
      return [c + (r + o) * Math.cos(a), y + (h + o) * Math.sin(a)];
    },
    len = (r + h) * 1.62,
    over = 4.6; // the roof reaches out in front of the glass
  b.ink(0xc3c6c9, M.roof).panel(0.6, 16);
  // finer towards the feet, where the curve is tight
  const even = (u) => u - 0.12 * Math.sin(2 * Math.PI * u) * 0.6;
  b.sheet((u, q) => { const [s, z] = at(even(u)); return [s, z, t0 + (t1 + over - t0) * q]; }, n, 1, (u, q) => [q * (t1 + over - t0), u * len]); // prettier-ignore
  // six rooflights side by side
  for (let i = 0; i < 6; i++) {
    const t = 51 + i * 5,
      m = 12,
      s0 = 20,
      s1 = -88,
      s = (u) => s0 + (s1 - s0) * u;
    b.ink(0xe8edef, M.strip, GLOW).panel(2.4, 0);
    b.sheet(
      (u, q) => [s(u), arch(s(u)) + 0.45, t + 1.7 * q],
      m,
      1,
      (u, q) => [s(u), q * 1.3],
    );
    b.ink(TRIM, M.paint).panel(0, 0);
    wall(b, [s1, t + 1.75], [s0, t + 1.75], (p) => arch(s1 + (s0 - s1) * p) - 0.1, (p) => arch(s1 + (s0 - s1) * p) + 0.5, m); // prettier-ignore
    wall(b, [s0, t - 0.05], [s1, t - 0.05], (p) => arch(s(p)) - 0.1, (p) => arch(s(p)) + 0.5, m); // prettier-ignore
  }
  // the great window
  b.ink(0x33454f, M.glass, GLOW).panel(3.2, 4.2);
  b.flood(0.1, 9, 60);
  b.sheet((u, q) => { const [s, z] = at(even(1 - u), -0.6); return [s, 8.6 + (z - 8.6) * q, t1]; }, n, 1, (u, q) => { const [s, z] = at(even(1 - u), -0.6); return [s, 8.6 + (z - 8.6) * q]; }); // prettier-ignore
  // its rim and the ceiling under the overhang
  b.ink(TRIM, M.paint).panel(0, 0).flood(0.55, 8, 90);
  b.sheet((u, q) => { const [s, z] = at(even(1 - u), -1.7 + 1.9 * q); return [s, z, t1 + over]; }, n, 1); // prettier-ignore
  b.panel(3, 3);
  b.sheet((u, q) => { const [s, z] = at(even(1 - u), -1.7); return [s, z, t1 + over * q]; }, n, 1, (u, q) => [u * len, q * over]); // prettier-ignore
  b.flood(0);
  // where the vault stands higher than the hall behind it
  b.ink(PANE, M.strip, GLOW).panel(1.6, 0);
  wall(b, [c - r, t0 + 0.05], [c + r, t0 + 0.05], (p) => Math.min(top(c - r + 2 * r * p) - 0.5, arch(c - r + 2 * r * p)), (p) => arch(c - r + 2 * r * p), 14); // prettier-ignore
  // lower part: shops and doors along the front, glass towards the south court
  b.ink(0xc9c0b0, M.room, GLOW).panel(6.4, 7.4);
  wall(b, [-113, 98], [43, 98], 0, 7.6);
  b.ink(TRIM, M.paint).panel(6.4, 0);
  block(b, -113.4, 43, 97.2, 99.4, 7.5, 8.7);
  b.ink(PANE, M.glass, GLOW).panel(3.4, 4.2);
  wall(b, [-113, 47], [-113, 98], 0, 16.2);
}
function folds(b) {
  // the bed
  b.ink(0xd4d2cd, M.roof).panel(0.6, 12);
  floor(b, 36, END, 46.5, EDGE, BED, false);
  b.ink(0xe6e4df, M.roof);
  floor(b, 34, END, EDGE, 98.6, BED - 0.5, false);
  // plates that rise from the eastern edge to a tip under the hall roof
  const plate = (P, lit) => {
    b.ink(0xf7f4ee, M.roof).panel(0.6, 12);
    b.poly(P, P.map(([s, , t]) => [s, t])); // prettier-ignore
    for (const [i, glass] of lit) {
      const p = P[i],
        q = P[(i + 1) % P.length];
      b.ink(glass ? 0x5a666c : TRIM, glass ? M.strip : M.paint, GLOW).panel(1.6, 0);
      b.poly([[p[0], BED, p[2]], [q[0], BED, q[2]], q, p], [[0, 0], [30, 0], [30, q[1] - BED], [0, p[1] - BED]]); // prettier-ignore
    }
  };
  const e = BED + 0.15;
  plate([[34, e, EDGE], [55.8, e, EDGE], [43.5, BED + TIP, 46.6], [20, BED + TIP, 46.6]], [[1, 1], [3, 0]]); // prettier-ignore
  for (const s of FOLDS) plate([[s - 14.7, e, EDGE], [s + 14.7, e, EDGE], [s + 1.6, BED + TIP, 46.6], [s - 1.6, BED + TIP, 46.6]], [[1, 1], [3, 0]]); // prettier-ignore
  // front, end wall
  b.ink(PANE, M.glass, GLOW).panel(3.2, 4.4);
  wall(b, [43, 98], [END, 98], 8.6, BED - 1.6);
  wall(b, [END, 98], [END, 47], 8.6, BED - 1.6);
  b.ink(0xc9c0b0, M.room, GLOW).panel(7.4, 7.4);
  wall(b, [43, 98], [END, 98], 0, 7.6);
  wall(b, [END, 98], [END, 47], 0, 7.6);
  b.ink(TRIM, M.paint).panel(7.4, 0);
  block(b, 43, END + 0.6, 97.2, 98.9, 7.5, 8.7);
  block(b, 40, END + 0.8, 97.6, 99.4, BED - 1.7, BED - 0.3);
  block(b, END - 0.4, END + 0.8, 46.8, 99.4, BED - 1.7, BED - 0.3);
}
