// The way in from the west: a tube of white shingles that carries shoppers over the lane from the store next door, the stairs and the covered
// walk that come down from it, and the drive in front of the western nose of the mall.
import { spline, evenly, rounded } from './plan.js';
const { cos, sin, PI, hypot, atan2, max, min } = Math;
export function* bridge(k) {
  const H = k.H,
    floor = 7.7,
    line = spline([[1596, -0.6], [1602.6, -4.6], [1609.6, -10.2], [1617, -14.6], [1624.6, -18.6], [1630.4, -23], [1634.6, -26.6]]); // prettier-ignore
  k.style({ name: 'br-skin', from: 'ce-skin', joint: [0.8, 0.4], glow: [0xffe6c8, 0.42] });
  k.style({ name: 'br-glass', from: 'mall-glass', bay: 1.5, floor: 2.1, corner: 0, crown: 0, side: 0.03, sill: 0.04, head: 0.04, glass: 0x4b5d62, wall: 0xd9dbd8, trim: 0xe4e6e3, fins: [1, 0.05, 0.12], shine: 0.14, street: 'none', night: 'all', room: 'lobby', curtain: 0, warm: 0.86, lit: 1.25 }); // prettier-ignore
  const L = 48,
    dir = (t) => {
      const a = line(max(0, t - 0.01)),
        b = line(min(1, t + 0.01)),
        l = hypot(b[0] - a[0], b[1] - a[1]);
      return [(b[0] - a[0]) / l, (b[1] - a[1]) / l];
    },
    // section: an egg 5.6 m wide and 4.9 m high, a little fatter in the middle of the span; angle 0 on the right, 90 on top
    shell = (t, a, s = 1) => {
      const p = line(t),
        d = dir(t),
        w = (2.6 + 0.35 * sin(PI * t)) * s,
        x = cos(a) * w;
      return [p[0] + d[1] * x, p[1] - d[0] * x, floor + 1.75 + sin(a) * (sin(a) > 0 ? 2.75 : 1.95) * s];
    },
    deg = PI / 180;
  k.skin(
    (t, r) => shell(t, (28 + 124 * r) * deg),
    40,
    12,
    'br-skin',
    (t, r) => 40 + r * 7.6,
    { L, seed: 0.2 },
  );
  k.skin(
    (t, r) => shell(t, (196 + 148 * r) * deg),
    40,
    10,
    'br-skin',
    (t, r) => 60 + r * 7.2,
    { L, seed: 0.7 },
  );
  for (const [a, b] of [
    [-16, 28],
    [152, 196],
  ]) {
    const f = (t, r) => shell(t, (a + (b - a) * r) * deg, 0.975);
    // the left side runs the other way so that it faces outwards
    k.surface(a < 0 ? f : (t, r) => f(1 - t, 1 - r), 40, 3, 'br-glass', { L, y0: floor + 1.2, H: 2.1, seed: 0.33, up: true });
  }
  yield;
  k.solid((b) => {
    b.at(0, 0, 0, 0);
    const v = (p) => [p[0], p[2], -p[1]];
    // lips along the glass, hoops, light under the belly
    for (const a of [28, 152, -16, 196])
      for (let i = 0; i < 24; i++) b.ink(0xf0f1ee, H.white).rod(v(shell(i / 24, a * deg, 1.01)), v(shell((i + 1) / 24, a * deg, 1.01)), 0.09, 0.09, 5); // prettier-ignore
    b.ink(0xffe0b4, H.neon);
    for (let i = 0; i < 24; i++) {
      const [p, q] = [shell(i / 24, -PI / 2, 1.015), shell((i + 1) / 24, -PI / 2, 1.015)];
      b.rod(v(p), v(q), 0.05, 0.05, 4);
    }
    // two pairs of leaning legs
    b.ink(0xdfe1de, H.white);
    for (const t of [0.27, 0.72]) {
      const p = line(t),
        d = dir(t);
      for (const s of [-1, 1]) b.rod([p[0] + d[0] * 0.4 * s, 0, -(p[1] + d[1] * 0.4 * s)], [p[0] + d[0] * 2.6 * s + d[1] * 0.9 * s, floor + 0.2, -(p[1] + d[1] * 2.6 * s - d[0] * 0.9 * s)], 0.36, 0.28, 9); // prettier-ignore
      b.at(p[0], p[1], atan2(d[1], d[0]), 0).ink(0xb7b5ae, H.concrete).box(0, 0, 0, 2.6, 0.45, 1.6).ink(0xdfe1de, H.white).at(0, 0, 0, 0); // prettier-ignore
    }
  });
  for (const t of [0.12, 0.42, 0.6, 0.88]) k.glow(...line(t), 6, 0xffdcb0, 1.3);
  yield;
  // ---- stairs from the bridge to the forecourt, with a landing half way ----
  const flight = (p, q, z0, z1, w) =>
    k.solid((b) => {
      const l = hypot(q[0] - p[0], q[1] - p[1]),
        a = atan2(q[1] - p[1], q[0] - p[0]),
        n = max(1, Math.round(Math.abs(z1 - z0) / 0.17));
      b.at(p[0], p[1], a, 0).ink(0xc9c7bf, H.stone);
      for (let i = 0; i < n; i++) b.box(((i + 0.5) * l) / n, z0 + ((z1 - z0) * (i + 1)) / n - 0.36, 0, l / n + 0.02, 0.36, w);
      for (const s of [-1, 1]) {
        const P = (x, z, y) => b.P(x, z + y, (s * w) / 2);
        b.ink(0xe8eae6, H.white).quad(P(0, z0, -0.45), P(l, z1, -0.45), P(l, z1, 0.12), P(0, z0, 0.12));
        b.ink(0xa9c0c0, H.pane).quad(P(0, z0, 0.12), P(l, z1, 0.12), P(l, z1, 1.05), P(0, z0, 1.05));
        b.ink(0xb9bdbd, H.steel).rod([0, z0 + 1.08, (s * w) / 2], [l, z1 + 1.08, (s * w) / 2], 0.035, 0.035, 5);
        b.ink(0xffdca8, H.neon).rod([0, z0 + 0.98, (s * (w - 0.1)) / 2], [l, z1 + 0.98, (s * (w - 0.1)) / 2], 0.02, 0.02, 4);
      }
    });
  flight([1627.2, -22.4], [1622.8, -35.2], floor, 4.2, 3.4);
  flight([1622.8, -35.2], [1623.2, -40.4], 4.2, 4.2, 3.6);
  flight([1623.2, -40.4], [1624.6, -49.6], 4.2, 0.15, 3.4);
  k.solid((b) => {
    b.at(1623, -37.8, -PI / 2, 0)
      .ink(0xc7c5bd, H.concrete)
      .box(0, 0, 0, 1.1, 3.9, 1.6);
  });
  // ---- covered walk to the road: a folded white roof on single posts, light along its spine ----
  const way = [[1619.4, -18.6], [1616.4, -42.4], [1622.4, -55.6], [1625.6, -68]]; // prettier-ignore
  k.solid((b) => {
    b.at(0, 0, 0, 0);
    const n = way.map((p, i) => {
        const a = way[max(0, i - 1)],
          c = way[min(way.length - 1, i + 1)],
          l = hypot(c[0] - a[0], c[1] - a[1]);
        return [-(c[1] - a[1]) / l, (c[0] - a[0]) / l];
      }),
      P = (i, s, y) => b.P(way[i][0] + n[i][0] * s, 3.5 + y, -(way[i][1] + n[i][1] * s));
    for (let i = 0; i < way.length - 1; i++) {
      b.ink(0xf0f0ec, H.white);
      for (const [s0, y0, s1, y1] of [
        [1.7, 0.34, 0, 0],
        [0, 0, -1.7, 0.34],
      ]) {
        b.quad(P(i, s0, y0), P(i + 1, s0, y0), P(i + 1, s1, y1), P(i, s1, y1));
        b.quad(P(i, s1, y1 - 0.14), P(i + 1, s1, y1 - 0.14), P(i + 1, s0, y0 - 0.14), P(i, s0, y0 - 0.14));
      }
      for (const s of [1.7, -1.7]) b.quad(P(i, s, 0.2), P(i + 1, s, 0.2), P(i + 1, s, 0.34), P(i, s, 0.34));
      b.ink(0xffe2b8, H.neon).quad(P(i, 0.06, -0.16), P(i + 1, 0.06, -0.16), P(i + 1, -0.06, -0.16), P(i, -0.06, -0.16));
      const [p, q] = [way[i], way[i + 1]],
        m = Math.max(2, Math.round(hypot(q[0] - p[0], q[1] - p[1]) / 5));
      b.ink(0xb3b8b8, H.steel);
      for (let j = 0; j < m; j++) {
        const t = (j + 0.5) / m,
          x = p[0] + (q[0] - p[0]) * t,
          y = -(p[1] + (q[1] - p[1]) * t);
        b.rod([x, 0, y], [x, 3.5, y], 0.09, 0.07, 7);
      }
    }
  });
  for (let i = 0; i < 6; i++) k.glow(...evenly(spline(way), 0, 1, 9)[i], 5, 0xffdcac, 1.3);
  yield;
  // ---- white vault over the walkway that leaves the glass front for the station (the deck itself belongs to the streets) ----
  const v0 = [1790.9, -80.6],
    v1 = [1790.1, -113.4],
    along = (t, x, z) => [v0[0] + (v1[0] - v0[0]) * t - x, v0[1] + (v1[1] - v0[1]) * t, z];
  k.skin((t, r) => along(t, 2.9 * cos(PI * r), 9.5 + 1.25 * sin(PI * r)), 12, 10, 'br-skin', (t, r) => 20 + r * 6.6, { L: 33, seed: 0.44 }); // prettier-ignore
  k.solid((b) => {
    b.at(0, 0, 0, 0);
    const v = (t, x, z) => {
      const p = along(t, x, z);
      return [p[0], p[2], -p[1]];
    };
    for (let i = 0; i < 12; i++) {
      const [s, t] = [i / 12, (i + 1) / 12];
      b.ink(0xeceee9, H.white).quad(b.P(...v(s, 2.8, 9.46)), b.P(...v(t, 2.8, 9.46)), b.P(...v(t, -2.8, 9.46)), b.P(...v(s, -2.8, 9.46))); // prettier-ignore
      b.ink(0xffe2b6, H.neon).quad(
        b.P(...v(s, 0.1, 9.43)),
        b.P(...v(t, 0.1, 9.43)),
        b.P(...v(t, -0.1, 9.43)),
        b.P(...v(s, -0.1, 9.43)),
      );
    }
    for (const x of [-2.88, 2.88]) {
      b.ink(0xf0f1ee, H.white).rod(v(0, x, 9.48), v(1, x, 9.48), 0.12, 0.12, 6);
      b.ink(0xc4c8c7, H.steel);
      for (let i = 0; i <= 7; i++)
        b.rod(v(0.03 + (i / 7) * 0.94, x * 0.86, 6.6), v(0.03 + (i / 7) * 0.94, x * 0.94, 9.46), 0.07, 0.07, 6);
    }
  });
  yield;
  // ---- the drive: pale paving, a glass roof on white ribs along the western nose, an island of palms ----
  const lot = [[1613, -14], [1613, -46], [1618, -58], [1622, -72], [1650, -77], [1664, -78], [1646, -58], [1638, -40], [1636, -26], [1630, -18], [1620, -12]]; // prettier-ignore
  k.flat(lot, 0.2, 'paving', { a: -0.18, tint: [1.14, 1.1, 1.03] });
  const near = spline([[1637.6, -29.6], [1640.4, -40], [1645.8, -50.6], [1653.4, -60]]),
    far = spline([[1630.6, -30.6], [1632.8, -42.6], [1638.6, -54.8], [1647.6, -65]]); // prettier-ignore
  k.solid((b) => {
    b.at(0, 0, 0, 0);
    const n = 13,
      v = (f, t, h) => {
        const p = f(t);
        return [p[0], h, -p[1]];
      },
      hn = 6.7,
      hf = 5.7;
    for (let i = 0; i < n; i++) {
      const [s, t] = [i / n, (i + 1) / n];
      b.ink(0x9fb6b6, H.pane).quad(b.P(...v(far, s, hf + 0.16)), b.P(...v(far, t, hf + 0.16)), b.P(...v(near, t, hn + 0.16)), b.P(...v(near, s, hn + 0.16))); // prettier-ignore
      b.ink(0xeef0ec, H.white).rod(v(far, s, hf), v(far, t, hf), 0.16, 0.16, 6);
      b.ink(0xffdfb0, H.neon).rod(v(far, s, hf - 0.17), v(far, t, hf - 0.17), 0.035, 0.035, 4);
    }
    for (let i = 0; i <= n; i++) {
      b.ink(0xeef0ec, H.white).rod(v(near, i / n, hn), v(far, i / n, hf), 0.13, 0.09, 6);
      if (i % 4 === 1) b.rod(v((t) => { const p = near(t), q = far(t); return [p[0] * 0.25 + q[0] * 0.75, p[1] * 0.25 + q[1] * 0.75]; }, i / n, 0), v(far, i / n, hf), 0.13, 0.1, 8); // prettier-ignore
    }
  });
  for (let i = 0; i < 4; i++) k.glow(...far((i + 0.5) / 4), 6, 0xffd9a4, 1.7);
  const isle = rounded([[1629, -58, 2], [1633.6, -57, 2], [1641, -68.6, 2.4], [1634, -70.6, 3]], 5); // prettier-ignore
  k.wall(k.U.ccw(isle), 0, 0.55, 'coping', { closed: true, blank: true, relief: false, tint: [1.2, 1.2, 1.16] });
  k.garden(isle, 0.5, { grass: 'pl-lawn', trees: 0, shrubs: 0.5, seed: 0.31 });
  for (const [x, y, h] of [[1631.4, -60, 7], [1634.4, -63.6, 8.5], [1636, -67, 6.6], [1633, -66.4, 7.6]]) k.palm(x, y, 0.5, h); // prettier-ignore
  // cars waiting under the glass and bollards along the kerb
  const post = k.prop('kerb post', (b) => b.ink(0xc9cccb, H.steel).loft([[0.09, 0], [0.09, 0.85], [0.05, 0.92]], 9).ink(0xffe0b0, H.lamp).loft([[0.092, 0.7], [0.092, 0.78]], 9), { range: 170 }); // prettier-ignore
  evenly((t) => { const p = near(t), q = far(t); return [p[0] * 0.72 + q[0] * 0.28, p[1] * 0.72 + q[1] * 0.28]; }, 0.06, 1, 1.9).forEach((p) => post(p[0], p[1], 0.2)); // prettier-ignore
  yield;
}
