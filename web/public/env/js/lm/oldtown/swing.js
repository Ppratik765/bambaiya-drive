// The Giant Swing on its island in the traffic: two teak masts, each held by a pair of raking props, and the carved crest that joins their heads.
import { T, SHEET, square } from './halls.js';
const PI = Math.PI,
  { cos, sin, hypot } = Math,
  RED = 0x86210f,
  DEEP = 0x6b180b;
export function* swing(S, TURN) {
  const b = S.far;
  // the island in the roundabout: orange tiles, a stone kerb, a wheel of pale stone at either end
  const Q = [-3185.8, 785],
    oval = Array.from({ length: 48 }, (_, i) => {
      const t = (i / 48) * 2 * PI,
        x = Math.sign(cos(t)) * 26 + cos(t) * 9.2,
        y = sin(t) * 9.2;
      return [Q[0] + x * cos(TURN) - y * sin(TURN), Q[1] + x * sin(TURN) + y * cos(TURN)];
    });
  S.at(0, 0, 0);
  b.ink(0xcfc6b4, T.stone).prism(oval, 0, 0.24);
  b.ink(0x9a5844, T.paving).panel(0.5, 0.5).flood(0.12, 0, 4).flat(oval, 0.24, [], TURN).flood(0);
  for (const s of [1, -1]) {
    S.at(Q[0] + s * 20.8 * cos(TURN), Q[1] + s * 20.8 * sin(TURN), TURN);
    for (const [r, w] of [[3.6, 0.5], [1.7, 0.4]]) b.ink(0xc9a58c, T.paving).loft([[r, 0.25], [r - w, 0.25]], 24); // prettier-ignore
  }
  b.panel(0, 0);
  S.at(-3183.4, 784.5, 1.45);
  // round stone base with two steps, a ring of posts
  b.ink(0xe2dccb, T.stone).flood(0.8, 0, 9).loft([[7.4, 0.2], [7.4, 0.5], [6.9, 0.52], [6.9, 0.82], [6.3, 0.84], [6.3, 1.68]], 32); // prettier-ignore
  S.near.ink(0xe2dccb, T.stone).flood(0.8, 0, 9).loft([[6.32, 1.4], [6.5, 1.5], [6.5, 1.72], [6.1, 1.74]], 32).flood(0); // prettier-ignore
  b.ink(0xcfc4b0, T.paving).panel(0.8, 0.8).poly(Array.from({ length: 32 }, (_, i) => [cos((i / 32) * 2 * PI) * 6.3, 1.69, -sin((i / 32) * 2 * PI) * 6.3])).panel(0, 0); // prettier-ignore
  for (let i = 0; i < 16; i++) if (i % 4) S.put('post', cos((i / 16) * 2 * PI) * 5.95, 1.7, -sin((i / 16) * 2 * PI) * 5.95, (i / 16) * 2 * PI, [0.8, 0.9, 0.8], { tint: 0xe2dccb, light: 0.8 }); // prettier-ignore
  // the frame lies in the local x-y plane: two tall masts on tapering plinths, each held by two raking props
  const Y = 1.7,
    top = 24,
    F = 0.5;
  S.folk(0, 0.25, 12, 10, 7, 7).folk(0, 0.25, -12, 10, 7, 6);
  S.both((b, fine) => frame(b, fine, Y, top, F));
  for (let i = 0; i < 8; i++)
    S.put(
      'spot',
      cos((i / 8) * 2 * PI + 0.4) * 5.3,
      1.72,
      -sin((i / 8) * 2 * PI + 0.4) * 5.3,
      (i / 8) * 2 * PI + 0.4 - PI / 2,
      1.3,
    );
  yield;
}
// ---- carving ----
// A ragged edge of flames along the points of a line (the side to the left of its direction): heights h, tips swept forward by lean.
function flames(P, n, h, lean = 0.5) {
  const L = [0];
  for (let i = 1; i < P.length; i++) L.push(L[i - 1] + hypot(P[i][0] - P[i - 1][0], P[i][1] - P[i - 1][1]));
  const at = (u) => {
    const d = Math.max(0, Math.min(1, u)) * L[L.length - 1];
    let i = 1;
    while (i < P.length - 1 && L[i] < d) i++;
    const f = (d - L[i - 1]) / (L[i] - L[i - 1] || 1),
      [a, c] = [P[i - 1], P[i]],
      l = L[i] - L[i - 1] || 1;
    return [a[0] + (c[0] - a[0]) * f, a[1] + (c[1] - a[1]) * f, (c[0] - a[0]) / l, (c[1] - a[1]) / l];
  };
  const O = [];
  for (let i = 0; i < n; i++) {
    const H = typeof h === 'function' ? h((i + 0.5) / n) : h;
    for (const [u, q, s] of [
      [0, 0, 0],
      [0.12, 0.3, 0],
      [0.34, 0.5, 0.12],
      [0.5, 0.86, 0.35 + lean * 0.3],
      [0.52, 1.05, lean],
      [0.62, 0.56, 0.3 + lean * 0.2],
      [0.8, 0.2, 0.1],
    ]) {
      // prettier-ignore
      const [x, y, tx, ty] = at((i + u) / n);
      O.push([x - ty * q * H + tx * s * Math.abs(H), y + tx * q * H + ty * s * Math.abs(H)]);
    }
  }
  O.push(P[P.length - 1].slice(0, 2));
  return O;
}
const both = (R) => [...R, ...R.map(([x, y]) => [-x, y]).reverse()]; // right half of an outline, from the bottom up
// the leaf-shaped crest over the middle, h high and w wide to either side
const crest = (w, h, fine) => {
  const E = [[1, 0], [0.93, 0.13], [0.72, 0.26], [0.5, 0.38], [0.33, 0.53], [0.2, 0.7]].map(([x, y]) => [x * w, y * h]), // prettier-ignore
    tip = [[0.15 * w, 0.76 * h], [0.17 * w, 0.84 * h], [0.05 * w, 0.95 * h], [0.004, 1.12 * h]]; // prettier-ignore
  // left of the upward line is the inside, so the flames are thrown out by a negative height
  return both(
    fine ? [...flames(E, 6, (t) => -0.19 * h * (1.15 - 0.6 * t), 1.15), ...tip] : [...E.filter((_, i) => i % 2 === 0), tip[3]],
  );
};
// a tail of flames that curls up from the end of the beam
const TAIL = [[1.7, 0.42, 0.3], [2.35, 0.36, 0.32], [2.9, 0.5, 0.31], [3.24, 0.92, 0.27], [3.28, 1.45, 0.21], [3.08, 1.95, 0.15], [3.02, 2.45, 0.1], [3.2, 2.95, 0.05], [3.52, 3.3, 0.005]]; // prettier-ignore
const tail = (s, fine) => {
  const side = (k) =>
    TAIL.map(([x, y, r], i) => {
      const a = TAIL[Math.max(0, i - 1)],
        c = TAIL[Math.min(TAIL.length - 1, i + 1)],
        l = hypot(c[0] - a[0], c[1] - a[1]);
      return [x + (k * (c[1] - a[1]) * r) / l, y - (k * (c[0] - a[0]) * r) / l];
    });
  const out = side(1),
    inn = side(-1).reverse(),
    O = fine
      ? [
          ...flames(out.slice(0, 6), 3, (t) => -0.62 * (1.1 - 0.5 * t), 1.2),
          ...out.slice(6),
          ...inn.slice(0, 3),
          ...flames(inn.slice(3), 3, (t) => -0.24 * (0.5 + t), -1),
        ]
      : [...out, ...inn].filter((_, i) => i % 2 === 0);
  return O.map(([x, y]) => [s * x, y]);
};
// bracket in the corner below a beam, its long edge cut into flames
const bracket = (s, w, h, fine) => {
  const E = [[w, -h], [w * 0.62, -h * 0.72], [w * 0.4, -h * 0.4], [w * 0.16, -h * 0.17], [-w * 0.1, 0]]; // prettier-ignore
  return [[w, 0], ...(fine ? flames(E, 5, (t) => 0.32 * h * (0.85 - 0.45 * t), -0.6) : E)].map(([x, y]) => [s * x, y]);
};
function frame(b, fine, Y, top, F) {
  const seg = fine ? 18 : 5,
    foot = 2.9,
    head = 2.15,
    mast = (s, t) => [s * (foot + (head - foot) * t), Y + 1.7 + (top - Y - 1.7) * t, 0],
    red = (c = RED) => b.ink(c, T.lacquer).flood(F, 4, 30);
  for (const s of [1, -1]) {
    b.ink(0xe2dccb, T.stone).flood(F * 1.3, 1, 8).loft([[1.0, Y], [1.0, Y + 0.3], [0.8, Y + 0.45], [0.72, Y + 1.5], [0.84, Y + 1.6], [0.84, Y + 1.75], [0.6, Y + 1.75]], square, s * foot); // prettier-ignore
    red().rod(mast(s, -0.01), mast(s, 1), 0.54, 0.38, seg);
    for (const z of [1, -1]) {
      b.ink(0xe2dccb, T.stone).flood(F * 1.3, 1, 8).loft([[0.72, Y], [0.72, Y + 0.25], [0.55, Y + 0.4], [0.5, Y + 0.9], [0.4, Y + 0.95]], square, s * 3.7, 0, z * 3.5); // prettier-ignore
      red().rod([s * 3.7, Y + 0.8, z * 3.5], [s * 2.6, 13.6, z * 0.33], 0.38, 0.27, fine ? 14 : 4);
      if (fine) red(DEEP).rod([s * 3.68, Y + 1.0, z * 3.43], [s * 3.65, Y + 1.32, z * 3.35], 0.43, 0.42, 14);
    }
    // turned mouldings on the masts, one above the heads of the props
    red(DEEP);
    if (fine)
      for (const [q, r, l] of [[0.0, 0.6, 0.014], [0.022, 0.575, 0.006], [0.475, 0.56, 0.02], [0.505, 0.53, 0.007], [0.7, 0.475, 0.012]])
        b.rod(mast(s, q), mast(s, q + l), r, r, seg); // prettier-ignore
    // heads of the masts: turned like a lotus bud, with a lightning rod
    red().loft([[0.38, top - 0.05], [0.5, top + 0.04], [0.5, top + 0.16], [0.3, top + 0.3], [0.28, top + 0.42], [0.4, top + 0.56], [0.42, top + 0.72], [0.3, top + 1.0], [0.12, top + 1.3], [0.03, top + 1.6], [0.02, top + 2.5]], fine ? 14 : 4, s * head); // prettier-ignore
  }
  // the head: three ties with openwork between them, brackets in the corners, the great beam, crest and tails
  const B = top - 0.95,
    x = (y) => mast(1, (y - Y - 1.7) / (top - Y - 1.7))[0];
  b.push().move(0, B, 0);
  red();
  for (const [y, over, h, d] of [
    [0, 1.05, 0.52, 0.62],
    [-1.55, 0.62, 0.3, 0.42],
    [-2.75, 0.5, 0.36, 0.46],
  ]) {
    // prettier-ignore
    const w = 2 * (x(B + y) + over);
    b.box(0, y, 0, w, h, d);
    if (fine) {
      red(DEEP).box(0, y + h, 0, w + 0.16, 0.09, d + 0.16).box(0, y - 0.07, 0, w + 0.1, 0.07, d + 0.1); // prettier-ignore
      for (const s of [1, -1]) b.box(s * x(B + y), y - 0.04, 0, 0.98, h + 0.1, d + 0.24);
      red();
    }
  }
  const carve = (look) => b.ink(0x9a2814, T.carve, 0).panel(SHEET.scroll, look).flood(F, 12, 20),
    U = ([x, y]) => [x / 1.5 + 0.5, y / 1.5];
  for (const z of [1, -1]) {
    // scrollwork between the ties, open to the sky
    const Q = (P, V) => b.poly(z > 0 ? P : P.map((p) => [-p[0], p[1], -p[2]]), V);
    for (const [y0, y1] of [
      [-2.39, -1.55],
      [-1.25, 0],
    ]) {
      // prettier-ignore
      const w = 1.86,
        n = Math.round((2 * w) / ((y1 - y0) * 1.35));
      carve(fine ? 3 : 1);
      if (fine) Q([[-w, y0, 0.12], [w, y0, 0.12], [w, y1, 0.12], [-w, y1, 0.12]], [[0, 0], [n, 0], [n, 1], [0, 1]]); // prettier-ignore
      else if (z > 0) Q([[-w, y0 + 0.2, 0], [w, y0 + 0.2, 0], [w, y1 - 0.2, 0], [-w, y1 - 0.2, 0]], [[0, 0], [n, 0], [n, 1], [0, 1]]); // prettier-ignore
    }
    if (fine)
      // a smaller leaf laid on the crest
      carve(1).cut(crest(1.05, 1.9, true).map(([x, y]) => [x * z, y + 0.6]), z * 0.13, z * 0.21, { U, back: false, side: T.lacquer }); // prettier-ignore
  }
  const plate = (P, d) => (carve(1), fine ? b.cut(P, -d, d, { U, side: T.lacquer }) : b.cut(P, 0, 0.01, { U, back: false }));
  plate(crest(1.75, 3.35, fine).map(([x, y]) => [x, y + 0.6]), 0.13); // prettier-ignore
  for (const s of [1, -1]) {
    plate(tail(s, fine), 0.12);
    if (!fine) continue;
    plate(bracket(s, 1.85, 1.15, true).map(([x, y]) => [x, y - 2.8]), 0.1); // prettier-ignore
    plate(bracket(-s, 1.0, 1.0, true).map(([x, y]) => [x + s * 3.36, y]), 0.08); // prettier-ignore
  }
  b.pop().panel(0, 0).flood(0);
}
