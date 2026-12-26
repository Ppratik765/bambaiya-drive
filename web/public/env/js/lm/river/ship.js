// The three-masted sailing ship that lies at the Asiatique quay as a restaurant: dark hull with a white band of gun ports, furled sails,
// shrouds and stays, bulbs strung from the bowsprit over the mast heads to the stern.
import { cos, sin, PI, hypot } from './lib.js';
const LEN = 42, // hull without the bowsprit
  BEAM = 9.4;
const M3 = [
  // [place along the hull, height of the truck, yards: [height, half length]]
  [11.5, 31, [[10.5, 8.6], [17.4, 7], [23, 5.2], [27.4, 3.4]]], // prettier-ignore
  [-1.5, 34, [[11, 9.2], [18.4, 7.4], [24.8, 5.6], [29.8, 3.6]]], // prettier-ignore
  [-13.5, 27, [[10.4, 6.4], [16.4, 5], [21.4, 3.6]]], // prettier-ignore
];
// half breadth at s (-1 stern .. 1 bow) and t (0 waterline .. 1 rail), sheer line
const half = (s, t) => {
  const bow = Math.max(0, 1 - Math.max(0, (s - 0.15) / 0.85) ** 2.3),
    aft = 1 - 0.42 * Math.max(0, (-s - 0.45) / 0.55) ** 2;
  return (BEAM / 2) * bow ** (0.75 - 0.25 * t) * aft * (0.84 + 0.2 * Math.sin(t * 2.2));
};
const sheer = (s) => 3.3 + 0.75 * Math.max(0, s) ** 2 + 1.5 * Math.max(0, -s - 0.15) ** 1.3;
// x, y: plan point of the middle of the ship; a: bearing of the bow; wl: height of the water
export function ship(k, x, y, a, wl) {
  const H = k.H,
    n = 26,
    m = 7,
    P = (b, i, j, side) => {
      const s = (i / n) * 2 - 1,
        t = j / m;
      return b.P((s * LEN) / 2 + (s > 0.7 ? (s - 0.7) * 6 * t : 0), -0.5 + (sheer(s) + 0.5) * t, side * half(s, t));
    };
  k.solid((b) => {
    b.at(x, y, a, wl);
    for (let i = 0; i < n; i++)
      for (let j = 0; j < m; j++)
        for (const s of [-1, 1]) {
          b.ink(j === 0 ? 0x5a2a1e : j === 4 ? 0xe9e4d4 : 0x1c1d20, H.clean);
          const q = [P(b, i, j, s), P(b, i + 1, j, s), P(b, i + 1, j + 1, s), P(b, i, j + 1, s)];
          s > 0 ? b.quad(...q) : b.quad(q[1], q[0], q[3], q[2]);
        }
    // stern: a flat transom with lit cabin windows under a carved rail
    const S = [P(b, 0, 0, -1), P(b, 0, 0, 1), P(b, 0, m, 1), P(b, 0, m, -1)];
    b.ink(0x1c1d20, H.clean).quad(...S);
    b.ink(0xc89a44, H.gilt)
      .box(-LEN / 2 - 0.12, sheer(-1) - 0.25, 0, 0.25, 0.4, 2 * half(-1, 1) + 0.3)
      .box(-LEN / 2 - 0.12, 1.9, 0, 0.2, 0.18, 2 * half(-1, 0.6));
    b.ink(0xffb65c, H.neon);
    for (let i = -2; i <= 2; i++) b.box(-LEN / 2 - 0.1, 2.35, i * 1.05, 0.1, 1.1, 0.7);
    // deck, gun ports, rail
    b.ink(0x9a7a54, H.deck);
    for (let i = 0; i < n; i++) b.quad(P(b, i, m - 1, 1), P(b, i + 1, m - 1, 1), P(b, i + 1, m - 1, -1), P(b, i, m - 1, -1));
    for (let i = 3; i < n - 5; i += 2)
      for (const s of [-1, 1]) {
        const p = P(b, i, 4.5, s),
          q = P(b, i + 0.75, 4.5, s);
        b.ink(i % 4 === 1 ? 0xffb050 : 0x7a4a20, H.neon).rod([p.x, p.y, p.z], [q.x, q.y, q.z], 0.27, 0.27, 4);
      }
    for (const s of [-1, 1])
      for (let i = 0; i < n; i++) {
        const p = P(b, i, m, s),
          q = P(b, i + 1, m, s);
        b.ink(0x6a4326, H.clean).rod([p.x, p.y, p.z], [q.x, q.y, q.z], 0.12, 0.12, 5);
        b.ink(0xffc070, H.neon).rod([p.x, p.y - 0.28, p.z * 1.02], [q.x, q.y - 0.28, q.z * 1.02], 0.045, 0.045, 3);
      }
    // deck house and quarterdeck with lit windows, awning over the tables amidships
    for (const [u, L, W, h, y0] of [
      [-15.6, 9, 6.4, 2.4, 3.6],
      [4.8, 8, 4, 2.3, 2.6],
    ]) {
      // prettier-ignore
      b.ink(0x6e4526, H.clean).box(u, y0, 0, L, h, W).ink(0xe8dfc8, H.clean).box(u, y0 + h, 0, L + 0.7, 0.18, W + 0.7);
      b.ink(0xffbe6c, H.neon);
      for (let i = 0; i < L / 1.3 - 1; i++)
        for (const s of [-1, 1]) b.box(u - L / 2 + 1.1 + i * 1.3, y0 + 0.75, (s * W) / 2, 0.8, 1.05, 0.08);
    }
    // masts, yards with furled sails, tops
    const rope = (p, q, r = 0.035) => b.ink(0x4a4238, H.plain).rod(p, q, r, r, 3);
    for (const [u, top, yards] of M3) {
      b.ink(0xb98a54, H.clean)
        .rod([u, 2, 0], [u - 0.5, top * 0.52, 0], 0.36, 0.28, 8)
        .rod([u - 0.5, top * 0.5, 0], [u - 1, top, 0], 0.2, 0.09, 6);
      b.ink(0x2a2622, H.clean).box(u - 0.45, top * 0.5, 0, 1.7, 0.22, 2.6);
      for (const [h, l] of yards) {
        const c = u - (h / top) * 1 + 0.35;
        b.ink(0x3a2c20, H.clean).rod([c, h, -l], [c, h, 0], 0.07, 0.17, 6).rod([c, h, 0], [c, h, l], 0.17, 0.07, 6);
        // the sail, rolled up and tied: fat in the middle, bulging between its gaskets
        const N = 9;
        b.ink(0xe9dfc6, H.clean);
        for (let i = 0; i < N; i++) {
          const r = (q) => 0.17 + 0.34 * (1 - Math.abs((q / N) * 2 - 1) ** 1.6),
            z = (q) => (-1 + (2 * q) / N) * l * 0.94;
          b.rod([c + 0.08, h + 0.24, z(i)], [c + 0.08, h + 0.24 - 0.05, z(i + 0.5)], r(i) * 0.75, r(i + 0.5) * 1.1, 6);
          b.rod([c + 0.08, h + 0.19, z(i + 0.5)], [c + 0.08, h + 0.24, z(i + 1)], r(i + 0.5) * 1.1, r(i + 1) * 0.75, 6);
        }
        b.ink(0xffd9a0, H.neon);
        for (let i = 0; i <= 8; i++) b.loft([[0.01, -0.06], [0.07, 0], [0.01, 0.06]], 4, c + 0.2, h - 0.2, (-1 + i / 4) * l * 0.92); // prettier-ignore
        rope([c, h, -l], [u - 0.8, h + (top - h) * 0.45, 0]);
        rope([c, h, l], [u - 0.8, h + (top - h) * 0.45, 0]);
      }
      // shrouds with ratlines
      for (const s of [-1, 1]) {
        const hb = half((u / LEN) * 2, 1) + 0.15;
        for (let i = 0; i < 5; i++) rope([u + 1 - i * 0.95, 3.4, s * hb], [u - 0.5, top * 0.52, s * 0.3], 0.03);
        for (let j = 1; j < 9; j++) {
          const t = j / 9.5,
            w = (q, e) => q + (e - q) * t;
          rope(
            [w(u + 1, u - 0.5), w(3.4, top * 0.52), s * w(hb, 0.3)],
            [w(u - 2.8, u - 0.5), w(3.4, top * 0.52), s * w(hb, 0.3)],
            0.02,
          );
        }
      }
    }
    // bowsprit, stays, jibs furled along them
    const bow = [LEN / 2 + 1.6, sheer(1) - 0.2, 0],
      tip = [LEN / 2 + 12, sheer(1) + 4.4, 0];
    b.ink(0xb98a54, H.clean).rod(bow, tip, 0.3, 0.1, 7);
    const head = M3.map(([u, t]) => [u - 1, t - 0.4, 0]),
      line = [tip, head[0], head[1], head[2], [-LEN / 2 - 1, sheer(-1) + 0.6, 0]];
    for (const t of [0.45, 0.75, 1]) {
      const p = [bow[0] + (tip[0] - bow[0]) * t, bow[1] + (tip[1] - bow[1]) * t, 0],
        q = [head[0][0] + 0.6, 13 + 17 * t, 0];
      rope(p, q);
      b.ink(0xe9dfc6, H.clean).rod(
        [p[0] + (q[0] - p[0]) * 0.04, p[1] + (q[1] - p[1]) * 0.04, 0],
        [p[0] + (q[0] - p[0]) * 0.5, p[1] + (q[1] - p[1]) * 0.5, 0],
        0.24,
        0.05,
        5,
      );
    }
    // bulbs from end to end and down to the rails
    const string = (p, q, gap, sag) => {
      const l = hypot(p[0] - q[0], p[1] - q[1], p[2] - q[2]),
        N = Math.round(l / gap);
      let last = p;
      for (let i = 0; i <= N; i++) {
        const t = i / N,
          c = [p[0] + (q[0] - p[0]) * t, p[1] + (q[1] - p[1]) * t - sag * 4 * t * (1 - t), p[2] + (q[2] - p[2]) * t];
        if (i) rope(last, c, 0.02);
        b.ink(0xffdca6, H.neon).loft([[0.01, -0.1], [0.095, 0], [0.01, 0.1]], 4, ...c); // prettier-ignore
        last = c;
      }
    };
    for (let i = 0; i < line.length - 1; i++) string(line[i], line[i + 1], 0.9, i === 1 || i === 2 ? 1.1 : 0.7);
    for (const [u, t] of M3)
      for (const s of [-1, 1]) string([u - 1, t - 0.6, 0], [u - 2.4, 3.8, s * (half((u / LEN) * 2, 1) + 0.1)], 1.3, 0.4);
  });
  const c = cos(a),
    s = sin(a);
  for (const u of [-14, -4, 6]) k.lamp(x + u * c, y + u * s, wl + 5.2, { color: 0xffc27a, size: 0.35, power: 2 });
  k.glow(x, y, 20, 0xffb768, 1.2, wl + 3);
}
