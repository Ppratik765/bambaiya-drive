// Riveted through trusses with an arched top chord, as on the Memorial and Krung Thon bridges: laced posts and diagonals, wind bracing overhead,
// portals at both ends. From afar each side is one see-through sheet between two chords.
import { S } from './mason.js';
import { sub, unit, cross, dist } from './mason.js';
// place on a path: s along it, u to the right, h above the road; in world coordinates
const place = (M, s, u, h) => {
  const p = M.at(s);
  return [p.x + p.t[1] * u, p.h + h, -(p.y - p.t[0] * u)];
};
// member of two flanges with lacing between them; q: direction in which the flanges stand apart
function laced(b, a, c, q, gap, colour, wide = 0.34) {
  const d = unit(sub(c, a)),
    e = unit(cross(cross(d, q), d)).map((v) => (v * gap) / 2),
    P = (o, k) => o.map((v, i) => v + e[i] * k),
    l = dist(a, c),
    n = cross(d, unit(e)).map((v) => (v * wide) / 2);
  b.ink(colour, S.steel);
  for (const k of [-1, 1]) {
    // flange: a thin plate standing across the truss, with its narrow edges left out
    const A = P(a, k),
      C = P(c, k);
    b.quad(
      A.map((v, i) => v - n[i]),
      A.map((v, i) => v + n[i]),
      C.map((v, i) => v + n[i]),
      C.map((v, i) => v - n[i]),
    );
    for (const z of [-1, 1]) {
      const o = n.map((v) => v * z),
        t = unit(e).map((v) => v * 0.09 * -k);
      const w = [A, A.map((v, i) => v + t[i]), C.map((v, i) => v + t[i]), C].map((p) => p.map((v, i) => v + o[i]));
      z * k > 0 ? b.quad(...w) : b.quad(...w.reverse());
    }
  }
  b.ink(colour, S.lattice);
  const g = 0.9 / gap;
  for (const z of [-1, 1])
    b.quad(...[P(a, -1), P(a, 1), P(c, 1), P(c, -1)].map((p) => p.map((v, i) => v + n[i] * z * 0.9)), [
      [0, 0],
      [gap * g, 0],
      [gap * g, l * g],
      [0, l * g],
    ]);
}
export function truss(b, M, s0, s1, o) {
  const { n = 10, w, h, colour, y0 = 0.2, inset = 0, chord = 0.5 } = o,
    f = b.fine,
    N = f ? n : Math.max(4, Math.round(n / 2)),
    at = (i) => s0 + ((s1 - s0) * i) / N,
    H = (i) => h(i / N);
  b.push().at(0, 0, 0);
  for (const z of [-1, 1]) {
    const T = (i) => place(M, i === 0 ? at(0) + inset : i === N ? at(N) - inset : at(i), z * w, H(i)),
      B = (i) => place(M, at(i), z * w, y0);
    b.ink(colour, S.steel);
    for (let i = 0; i < N; i++) {
      b.ink(colour, S.steel).beam(T(i), T(i + 1), chord, chord * 0.9);
      if (f) b.beam(B(i), B(i + 1), chord * 0.9, chord * 0.9);
      if (!f) {
        const k = 0.9 / 6.2,
          a = at(i) - s0,
          c = at(i + 1) - s0;
        b.ink(colour, S.lattice).quad(B(i), B(i + 1), T(i + 1), T(i), [
          [a * k, 0],
          [c * k, 0],
          [c * k, H(i + 1) * k],
          [a * k, H(i) * k],
        ]);
      }
    }
    if (!f) continue;
    const along_ = unit(sub(B(N), B(0)));
    for (let i = 0; i <= N; i++) {
      const end = i === 0 || i === N;
      if (end) b.ink(colour, S.steel).beam(B(i), T(i), chord, chord);
      else laced(b, B(i), T(i), along_, 0.36, colour, 0.3);
      // the diagonals fall towards the middle
      if (i < N) {
        const L = i < N / 2;
        if (i > 0 && i < N - 1) laced(b, L ? T(i) : B(i), L ? B(i + 1) : T(i + 1), along_, 0.34, colour, 0.26);
        else laced(b, i ? B(i) : T(i), i ? T(i + 1) : B(i + 1), along_, 0.34, colour, 0.26);
      }
      // gusset plates with their rivets
      b.small((t) => {
        t.ink(colour, S.steel);
        const d = unit(sub(T(i), B(i)));
        for (const [p, r] of [
          [B(i), 0.62],
          [T(i), 0.52],
        ])
          for (const k of [-0.27, 0.27]) {
            const q = place(M, at(i), z * w + k, 0),
              c = place(M, at(i), z * w, 0),
              m = p.map((v, j) => v + q[j] - c[j]);
            const c4 = [
              [-1, -0.7],
              [1, -0.7],
              [0.72, 0.95],
              [-0.72, 0.95],
            ].map(([x, y]) => m.map((v, j) => v + along_[j] * x * r + d[j] * y * r * (p === B(i) || r > 0.6 ? 1 : -1)));
            t.quad(...c4);
          }
      });
    }
  }
  // wind bracing between the top chords: struts at every panel, crosses between; deeper frames at the ends
  for (let i = 0; i <= N; i++) {
    const s = i === 0 ? at(0) + inset : i === N ? at(N) - inset : at(i),
      a = place(M, s, -w, H(i)),
      c = place(M, s, w, H(i));
    b.ink(colour, S.steel).beam(a, c, 0.3, 0.4);
    if (f) {
      const e = i === 0 || i === N,
        dp = e ? 1.5 : 0.8,
        s2 = i === 0 ? at(0) + inset * (1 - dp / H(i)) : i === N ? at(N) - inset * (1 - dp / H(i)) : s,
        a2 = place(M, s2, -w, H(i) - dp),
        c2 = place(M, s2, w, H(i) - dp);
      b.beam(a2, c2, 0.2, 0.24);
      b.ink(colour, S.lattice).quad(a2, c2, c, a, [
        [0, 0],
        [2 * w * (0.9 / dp), 0],
        [2 * w * (0.9 / dp), 0.9],
        [0, 0.9],
      ]);
      // knees in the corners
      b.ink(colour, S.steel);
      for (const z of [-1, 1]) b.beam(place(M, s2, z * w, H(i) - dp - 1.3), place(M, s2, z * (w - 1.5), H(i) - dp), 0.16, 0.2);
      if (i < N) {
        const t = i + 1 === N ? at(N) - inset : at(i + 1);
        b.beam(a, place(M, t, w, H(i + 1)), 0.16, 0.18).beam(c, place(M, t, -w, H(i + 1)), 0.16, 0.18);
      }
    }
  }
  b.pop();
}
