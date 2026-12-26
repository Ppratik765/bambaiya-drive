// The entrance drum of the big mall: a jewel of folded glass between a curved lobby and a wide white disc.
import { gridOf } from '../style.js';
import { band, ngon } from './common.js';
const { cos, sin, PI, hypot } = Math;
export const DRUM = { x: 375.7, y: 186.7, r: 17, rim: 24.3, top: 56 };
const FOOT = 7.4, // the glass starts above the entrance canopy
  HEAD = 51.6,
  ROWS = 8,
  COLS = 16, // of the 20 that would close the circle; the rest lies inside the mall
  STEP = PI / 10,
  FROM = 2.1; // where the glass comes out of the west front
const ROWH = (HEAD - FOOT) / ROWS;

// lattice of the folds: rows stand half a step apart, and every third point is pushed out, so each facet looks its own way
const raised = (i, j) => (((i - j) % 3) + 3) % 3 === 0 && j > 0 && j < ROWS;
function knot(i, j, more = 0) {
  const t = FROM + (i + j / 2 - Math.floor(j / 2)) * STEP,
    q = DRUM.r + (raised(i - Math.floor(j / 2), j) ? 1.7 : 0) + more;
  return [DRUM.x + cos(t) * q, DRUM.y + sin(t) * q, FOOT + j * ROWH, (t - FROM) * DRUM.r];
}
// violet below, blue and cyan towards the disc, a breath of rose on the side of the street
export function jewel(u, v) {
  const S = [[0xff, 0x4c, 0xb8], [0xa0, 0x58, 0xff], [0x4a, 0x78, 0xff], [0x46, 0xd2, 0xff], [0xd8, 0xf0, 0xff]], // prettier-ignore
    k = Math.min(3.999, Math.max(0, (v * 0.86 + 0.16 * sin(u * 5.2 + 0.6)) * 4)),
    i = Math.floor(k),
    c = S[i].map((a, n) => Math.round(a + (S[i + 1][n] - a) * (k - i)));
  return (c[0] << 16) | (c[1] << 8) | c[2];
}

export function drum(k) {
  const { x, y, r, rim, top } = DRUM;
  k.style({
    name: 'pg-gem',
    from: 'mall-glass',
    bay: 1.37,
    floor: ROWH,
    corner: 0,
    crown: 0,
    side: 0.012,
    sill: 0.24,
    head: 0.02,
    recess: 0.04,
    panes: [1, 3],
    mullion: 0.035,
    frame: 0.025,
    wall: 0x55656e,
    glass: 0x2c4a5c,
    trim: 0xe6ecee,
    shine: 0.42,
    fins: [0, 0, 0],
    slab: [0.2, 0.06],
    room: 'shop',
    night: 'all',
    depth: 11,
    roomBays: 5,
    lit: 0.62,
    warm: 0.86,
    street: 'none',
    led: [0xb9a6ff, 'pixels', 1, 0.7],
    dirt: 0.06,
  });
  // coated glass: facets that look up are aqua, the others blue or violet, depending on which way they turn
  k.style({ name: 'pg-gem-up', from: 'pg-gem', glass: 0x3f8088, led: [0x8ff0ff, 'pixels', 1, 0.7] });
  k.style({ name: 'pg-gem-side', from: 'pg-gem', glass: 0x5a4f8c, led: [0xff9ae0, 'pixels', 1, 0.7] });
  k.style({ name: 'pg-gate', from: 'pg-drum', street: 'lobby', ground: FOOT, streetBay: 2.7, relief: { canopy: 0 } });
  facets(k);
  const arc = (q, a = FROM, b = FROM + COLS * STEP, n = 40) => Array.from({ length: n + 1 }, (_, i) => [x + cos(a + ((b - a) * i) / n) * q, y + sin(a + ((b - a) * i) / n) * q]); // prettier-ignore
  k.wall(arc(r - 0.2), 0, FOOT, 'pg-gate', { seed: 0.62, street: true });
  k.wall(ngon(x, y, r + 0.6, 20, 0), HEAD, 52.6, 'blank-metal', { closed: true, blank: true, relief: false });
  k.solid((b) => {
    b.at(x, y, 0, 0).ink(0xf1f0ea, k.H.white);
    // the disc: soffit, fascia with a shadow gap, rounded edge
    b.loft([[r + 0.5, 52.1], [rim - 4.5, 52.7], [rim - 0.35, 53.1], [rim, 53.4], [rim, 53.95]], 72); // prettier-ignore
    b.ink(0x6a6e70, k.H.metal).loft([[rim - 0.16, 53.95], [rim - 0.16, 54.3]], 72); // prettier-ignore
    b.ink(0xf1f0ea, k.H.white).loft([[rim - 0.16, 54.3], [rim, 54.32], [rim, 55.6], [rim - 0.3, 56], [rim - 1.1, 56], [rim - 1.2, 55.5]], 72); // prettier-ignore
    b.ink(0xcfc0ff, k.H.neon).loft([[rim - 0.1, 54.02], [rim - 0.05, 54.12], [rim - 0.1, 54.24]], 72); // prettier-ignore
    b.ink(0xffe2b8, k.H.neon);
    for (const [q, n, h] of [
      [rim - 1.8, 40, 52.86],
      [rim - 4.2, 30, 52.62],
    ])
      for (let i = 0; i < n; i++) {
        const t = (i / n) * 2 * PI;
        b.at(x + cos(t) * q, y + sin(t) * q, t, h).box(0, 0, 0, 0.42, 0.1, 0.42);
      }
    // tapering ribs carry the overhang
    b.ink(0xe4e6e2, k.H.white).at(0, 0, 0, 0);
    for (let i = 0; i < 20; i++) {
      const t = FROM + (i + 0.5) * STEP,
        c = cos(t),
        s = sin(t),
        v = (q, h, e) => b.P(x + c * q - s * e, h, -(y + s * q + c * e));
      for (const e of [-0.09, 0.09]) b.quad(v(r + 0.2, 49.6, e), v(rim - 1.4, 52.6, e), v(rim - 1.4, 53, e), v(r + 0.2, 52.4, e));
      b.quad(v(r + 0.2, 49.6, -0.09), v(r + 0.2, 49.6, 0.09), v(rim - 1.4, 52.6, 0.09), v(rim - 1.4, 52.6, -0.09));
    }
  });
  k.flat(k.U.circle(x, y, rim - 1.1, 64), 55.5, 'pg-disc', { seed: 0.2 });
  const A = 0.16 + PI / 10,
    I = ngon(x, y, 18.6, 10, A);
  k.solid((b) => band(b.ink(0x4b5052, k.H.metal), I, 55.5, 55.72, 0.22, 0.22, true));
  k.flat(ngon(x, y, 18.3, 10, A), 55.62, 'pg-disc', { seed: 0.7, tint: [1.06, 1.06, 1.06] });
  for (let i = 0; i < 36; i++) {
    const t = (i / 36) * 2 * PI;
    k.lamp(x + cos(t) * (rim - 0.5), y + sin(t) * (rim - 0.5), 56.15, { color: 0xd8ccff, size: 0.2, power: 1.3 });
  }
  canopy(k);
}

function facets(k) {
  const L = COLS * STEP * DRUM.r,
    s = k.style('pg-gem'),
    g = gridOf(s, L, HEAD - FOOT, true),
    tone = ['pg-gem', 'pg-gem-up', 'pg-gem-side'].map((n) =>
      k.meta(k.style(n), g, L, HEAD - FOOT, 0.62, [0.5, 0.5, 0.5], 0, false),
    ),
    W = k.walls,
    K = knot;
  const face = (a, b, c) => {
    // a, b, c run counter-clockwise seen from outside: [east, north, height, metres along]
    const u = b.map((v, i) => v - a[i]),
      v = c.map((q, i) => q - a[i]);
    let nx = u[1] * v[2] - u[2] * v[1],
      ny = u[2] * v[0] - u[0] * v[2],
      nh = u[0] * v[1] - u[1] * v[0];
    const l = hypot(nx, ny, nh),
      turn = (nx * (a[1] - DRUM.y) - ny * (a[0] - DRUM.x)) / l / DRUM.r, // to the left or the right of straight out
      m = tone[nh / l > 0.1 ? 1 : turn > 0.05 ? 2 : 0];
    W.tri(...[a, b, c].map((p) => W.v(p[0], p[2], p[1], nx / l, nh / l, ny / l, p[3], p[2] - FOOT, m)));
  };
  const tubes = [],
    lines = [],
    edge = (a, b, up) => (up ? tubes : lines).push([a, b]);
  for (let j = 0; j < ROWS; j++) {
    const odd = j % 2;
    for (let i = 0; i <= COLS; i++) {
      // rows with an odd number start half a step further on
      const p = (n, q, e) => K(i + n, q, e),
        A = [0, j],
        B = [1, j],
        C = odd ? [1, j + 1] : [0, j + 1],
        D = odd ? [0, j + 1] : [-1, j + 1];
      if (i < COLS) face(p(...A), p(...B), p(...C));
      if (odd || i > 0) face(p(...A), p(...C), p(...D));
      const up = ([n, q]) => raised(i + n - Math.floor(q / 2), q);
      for (const [P, Q] of [
        [A, B],
        [A, C],
        [A, D],
      ]) {
        if ((P === A && Q === B && i === COLS) || (Q === D && !odd && i === 0)) continue;
        const star = up(P) || up(Q);
        edge(p(...P, 0.07), p(...Q, 0.07), star);
      }
    }
  }
  k.solid((b) => {
    b.at(0, 0, 0, 0);
    const v = (p) => [p[0], p[2], -p[1]];
    b.ink(0xe9eded, k.H.steel);
    for (const [p, q] of tubes) b.rod(v(p), v(q), 0.075, 0.075, 5);
    b.ink(0xf2f4f3, k.H.steel);
    for (const [p, q] of lines) b.rod(v(p), v(q), 0.13, 0.13, 6);
    // light runs in the folds that lie back, its colour climbs with the height
    for (const [p, q] of lines) {
      const c = jewel(p[3] / L, ((p[2] + q[2]) / 2 - FOOT) / (HEAD - FOOT)),
        o = (z) => {
          const d = hypot(z[0] - DRUM.x, z[1] - DRUM.y);
          return [z[0] + ((z[0] - DRUM.x) / d) * 0.16, z[2], -(z[1] + ((z[1] - DRUM.y) / d) * 0.16)];
        };
      b.ink(c, k.H.neon).rod(o(p), o(q), 0.085, 0.085, 4);
    }
  });
  // a cut stone sparkles at its points
  for (let j = 1; j < ROWS; j++)
    for (let i = 0; i <= COLS; i++)
      if (raised(i - Math.floor(j / 2), j)) {
        const p = K(i, j, 0.25);
        k.lamp(p[0], p[1], p[2], { color: jewel(p[3] / L, j / ROWS), size: 0.42, power: 3.2 });
      }
}

// the curved canopy over the doors, with the name of the house standing on it
function canopy(k) {
  const { x, y } = DRUM,
    A0 = PI * 0.93,
    A1 = PI * 1.62,
    n = 24,
    arc = (q, a = A0, b = A1) => Array.from({ length: n + 1 }, (_, i) => [x + cos(a + ((b - a) * i) / n) * q, y + sin(a + ((b - a) * i) / n) * q]); // prettier-ignore
  k.solid((b) => {
    b.at(0, 0, 0, 0).ink(0xf0efe8, k.H.white);
    band(b, arc(17), 6.75, 7.05, 6.6);
    band(b, arc(17), 7.05, 7.4, 6.2);
    // cove of light in the edge, two rings in the soffit
    b.ink(0xffe6c0, k.H.neon);
    band(b, arc(17), 7.06, 7.14, 6.42, -6.2);
    band(b, arc(17), 6.66, 6.74, 5.9, -5.55);
    band(b, arc(17), 6.66, 6.74, 3.2, -2.95);
    b.ink(0xdadbd6, k.H.steel);
    for (let i = 0; i <= n; i += 4) {
      const t = A0 + ((A1 - A0) * i) / n;
      b.at(x + cos(t) * 22.5, y + sin(t) * 22.5, 0, 0).loft([[0.34, 0], [0.34, 0.12], [0.17, 0.2], [0.15, 6.5], [0.3, 6.75]], 10); // prettier-ignore
    }
    // mullions and doors of the lobby stand in front of the glass
    b.ink(0xc8cccb, k.H.steel);
    for (let i = 0; i <= 18; i++) {
      const t = A0 + ((A1 - A0) * i) / 18;
      b.at(x + cos(t) * 16.98, y + sin(t) * 16.98, t, 0).box(0, 0, 0, 0.32, 6.7, 0.12);
    }
    for (const t of [1.12, 1.22, 1.32].map((q) => q * PI)) {
      // revolving doors: posts, a flat drum on top, four leaves of glass
      const X = x + cos(t) * 17.8,
        Y = y + sin(t) * 17.8;
      b.at(X, Y, t, 0.66).ink(0xd4d7d5, k.H.steel).loft([[1.72, 0], [1.72, 0.12], [1.6, 0.12]], 20); // prettier-ignore
      b.loft([[1.6, 2.6], [1.76, 2.6], [1.76, 3.05], [0, 3.07]], 20); // prettier-ignore
      for (let i = 0; i < 10; i++) b.box(cos(i * 0.628) * 1.68, 0.12, sin(i * 0.628) * 1.68, 0.07, 2.5, 0.07);
      b.ink(0xffe6c0, k.H.neon).loft([[1.2, 2.58], [1.1, 2.56], [1, 2.58]], 16); // prettier-ignore
      b.ink(0x4c6a74, k.H.pane).box(0, 0.12, 0, 3.1, 2.45, 0.03).box(0, 0.12, 0, 0.03, 2.45, 3.1);
      b.ink(0x33383a, k.H.steel).box(0, 0.12, 0, 0.12, 2.5, 0.12);
    }
  });
  // letters follow the curve, one word at a time
  const R = 23.1,
    mid = 1.2 * PI;
  for (const [text, w, at] of [
    ['SIAM', 5.8, -5.7],
    ['PARAGON', 10.8, 3.1],
  ]) {
    const t = mid + at / R;
    k.sign({ text, at: [x + cos(t) * (R - 0.25), y + sin(t) * (R - 0.25), 7.35], face: 90 - (t * 180) / PI, w, high: 2.5, style: 'letters', color: 0xfff1d8, bright: 2, depth: 0.3 }); // prettier-ignore
  }
  for (let i = 0; i < 9; i++) {
    const t = A0 + ((A1 - A0) * (i + 0.5)) / 9;
    k.glow(x + cos(t) * 23, y + sin(t) * 23, 9.5, i % 2 ? 0xffe0b4 : 0xdcd0ff, 1.7, 0.25);
  }
  // the jewel throws its colours far over the square
  for (const [q, c] of [
    [0.98, 0xff70c8],
    [1.12, 0xa070ff],
    [1.26, 0x7088ff],
    [1.4, 0xa070ff],
    [1.55, 0xff70c8],
  ])
    k.glow(x + cos(q * PI) * 32, y + sin(q * PI) * 32, 15, c, 2.2, 0.26);
}
