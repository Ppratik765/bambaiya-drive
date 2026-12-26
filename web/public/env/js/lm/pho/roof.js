// Roofs in the old way: steep tiers that lap over one another across the slope and step down along the ridge, gilded barge boards with
// a comb of leaves, a horn at every peak, scrollwork gables, and a hipped skirt over the colonnade.
// Local frame: x along the ridge, y up, z across.
import { Q, lerp } from './mesh.js';
export const TILE = { orange: 0xd5681f, green: 0x31503a, dark: 0x2c4430, grey: 0x5f5c55, red: 0xa8432a, yellow: 0xd99a2c },
  EDGE = { green: 0, orange: 1, red: 2, cream: 3, yellow: 4 };
const sag = (a, b, t) => {
  // tiers hang a little between their edges
  const p = lerp(a, b, t),
    l = Math.hypot(b[0] - a[0], b[1] - a[1]),
    s = 0.12 * l * t * (1 - t);
  return [p[0] - (s * (a[1] - b[1])) / l, p[1] - (s * (b[0] - a[0])) / l];
};
// one tier of one slope, from x0 to x1; t = [z upper, y upper, z lower, y lower]; mit: how far each end shifts per metre of z, for mitred corners
function tier(g, x0, x1, t, side, fine, mit = [0, 0]) {
  const A = [t[0], t[1]],
    B = [t[2], t[3]],
    n = fine ? 3 : 1,
    len = Math.hypot(t[0] - t[2], t[1] - t[3]),
    P = Array.from({ length: n + 1 }, (_, i) => sag(A, B, i / n)),
    nrm = P.map((_, i) => {
      const a = P[Math.max(0, i - 1)],
        b = P[Math.min(n, i + 1)];
      return [0, b[0] - a[0], side * (a[1] - b[1])];
    });
  for (let i = 0; i < n; i++) {
    const [z0, y0] = P[i],
      [z1, y1] = P[i + 1],
      up = (len * i) / n,
      low = (len * (n - 1 - i)) / n,
      l = [x0 + mit[0] * side * z1, y1, side * z1],
      r = [x1 + mit[1] * side * z1, y1, side * z1],
      ru = [x1 + mit[1] * side * z0, y0, side * z0],
      lu = [x0 + mit[0] * side * z0, y0, side * z0],
      N = [nrm[i + 1], nrm[i + 1], nrm[i], nrm[i]],
      U = [[x0, low], [x1, low], [x1, low + len / n], [x0, low + len / n]], // prettier-ignore
      s = [0, 0, low, up];
    if (side > 0) g.quad(l, r, ru, lu, { N, U, s });
    else g.quad(r, l, lu, ru, { N, U: [U[1], U[0], U[3], U[2]], s });
  }
}
// carved board along a tier at x, with its comb; o = +1 or -1: the way it looks out
function board(g, x, t, side, fine, w, gold) {
  const A = [t[0], t[1]],
    B = [t[2], t[3]],
    slim = w < 0.32, // on the small roofs
    n = fine ? (slim ? 2 : 4) : 1,
    P = Array.from({ length: n + 1 }, (_, i) => sag(A, B, i / n)),
    k = w * 0.32;
  g.ink(gold, Q.gold, 0.55);
  for (let i = 0; i < n; i++) {
    const [z0, y0] = P[i],
      [z1, y1] = P[i + 1],
      f = (s, h0, h1) =>
        g.quad(
          [x + s * k, y1 + h0, side * z1],
          [x + s * k, y0 + h0, side * z0],
          [x + s * k, y0 + h1, side * z0],
          [x + s * k, y1 + h1, side * z1],
          { E: false },
        );
    f(1, -w * 0.6, w * 0.7);
    g.quad(
      [x - k, y1 + w * 0.7, side * z1],
      [x + k, y1 + w * 0.7, side * z1],
      [x + k, y0 + w * 0.7, side * z0],
      [x - k, y0 + w * 0.7, side * z0],
      { E: false },
    );
  }
  if (!fine) return;
  const len = Math.hypot(B[0] - A[0], B[1] - A[1]),
    m = Math.max(3, Math.round(len / (w * 1.1)));
  for (let i = 0; i < m; i++) {
    const a = sag(A, B, (i + 0.12) / m),
      b = sag(A, B, (i + 0.98) / m),
      h = w * 1.05,
      tip = [a[0] * 0.65 + b[0] * 0.35 - h * 0.12, Math.max(a[1], b[1]) + h * 1.25];
    g.tri([x, a[1] + w * 0.6, side * a[0]], [x, b[1] + w * 0.6, side * b[0]], [x, tip[1], side * tip[0]], { E: false });
  }
  // the lower end curls up like a serpent's head
  const s = w * 1.15,
    [z, y] = B;
  g.tube(
    [
      [x, y, side * (z - s * 0.4), s * 0.3],
      [x, y + s * 0.05, side * (z + s * 0.35), s * 0.32],
      [x, y + s * 0.6, side * (z + s * 0.8), s * 0.24],
      [x, y + s * 1.35, side * (z + s * 0.62), s * 0.14],
      [x, y + s * 2.0, side * (z + s * 0.8), 0],
    ].filter((_, i) => !slim || i !== 1),
    slim ? 3 : 4,
  );
}
export function horn(g, x, y, z, h, o, gold = 0xffffff) {
  g.ink(gold, Q.gold, 0.7).tube(
    [
      [x - o * h * 0.1, y - h * 0.06, z, h * 0.1],
      [x + o * h * 0.12, y + h * 0.1, z, h * 0.1],
      [x + o * h * 0.3, y + h * 0.3, z, h * 0.105],
      [x + o * h * 0.26, y + h * 0.52, z, h * 0.06],
      [x + o * h * 0.13, y + h * 0.78, z, h * 0.035],
      [x + o * h * 0.14, y + h * 1.05, z, h * 0.02],
      [x + o * h * 0.26, y + h * 1.3, z, 0],
    ],
    4,
  );
}
// the same horn from afar
const spike = (g, x, y, h, o) =>
  g.ink(0xffffff, Q.gold, 0.7).tri([x - o * h * 0.12, y, 0], [x + o * h * 0.16, y, 0], [x + o * h * 0.2, y + h, 0], { E: false });
// the wall under a gable: tiers from the top down, at x
export function pediment(g, x, T, ground, glow = 0.8, foot = null) {
  const P = [];
  for (const t of T) P.push([t[0], t[1]], [t[2], t[3]]);
  const base = foot ?? P[P.length - 1][1];
  if (foot !== null) P.push([P[P.length - 1][0], foot]);
  const tall = P[0][1] - base; // big gables carry big scrolls round a pointed medallion
  g.ink(ground, Q.carved, glow, Math.max(0, Math.min(1, tall / 7 - 0.4)), tall > 2.4 ? tall / 40 : 0);
  for (let i = 0; i + 1 < P.length; i++) {
    const [z0, y0] = P[i],
      [z1, y1] = P[i + 1];
    if (y0 - y1 < 0.02) continue;
    const last = i + 2 === P.length,
      o = { s: [0, 0, last ? 0 : 99, 99], U: [[-z1, y1 - base], [z1, y1 - base], [z0, y0 - base], [-z0, y0 - base]] }; // prettier-ignore
    if (z0 < 0.02) g.quad([x, y1, z1], [x, y1, -z1], [x, y0, -0.01], [x, y0, 0.01], o);
    else g.quad([x, y1, z1], [x, y1, -z1], [x, y0, -z0], [x, y0, z0], o);
  }
}
/* A whole roof.
   tiers   [[z upper, y upper, z lower, y lower], ...] from the ridge down
   runs    [[x0, x1, drop], ...] the middle first, then the pairs that step down from it
   skirt   { x0, x1, z, y,  xi0, xi1, zi, yi } hipped roof all round: outer eave, then its upper edge; or null
   field, edge, bw   tile colour, border colours (EDGE), border width in metres
   ground  glass behind the scrollwork of the gables */
export function roof(g, o) {
  const { tiers, runs, fine } = o,
    bw = Math.min(1, (o.bw ?? 0.5) / 1.2),
    glow = o.glow ?? 0.14,
    gold = o.gold ?? 0xffffff,
    w = o.board ?? 0.42,
    last = tiers[tiers.length - 1],
    mit = o.mitre || [0, 0];
  const down = (T, d, k) => T.map((t) => [t[0] * k, t[1] - d, t[2] * k, t[3] - d]);
  runs.forEach(([x0, x1, drop], r) => {
    const T = down(tiers, drop, 1 - 0.012 * r),
      over = r && runs[r - 1],
      parts = over
        ? [
            [x0, Math.min(over[0] + 0.5, x1)],
            [Math.max(over[1] - 0.5, x0), x1],
          ].filter(([a, b]) => b - a > 0.55)
        : [[x0, x1]];
    for (const [a, b] of parts)
      for (const s of [1, -1])
        for (const t of T) {
          g.ink(o.field, Q.tile, glow, bw, o.edge / 255);
          tier(g, a, b, t, s, fine, mit);
          if (fine) {
            // drip edge with its row of end tiles, and the underside
            g.ink(o.drip ?? 0xe9d9b0, Q.clean, glow);
            const p = a + mit[0] * s * t[2],
              q = b + mit[1] * s * t[2],
              y = t[3];
            g.quad([p, y - 0.2, s * t[2]], [q, y - 0.2, s * t[2]], [q, y + 0.02, s * t[2]], [p, y + 0.02, s * t[2]], {
              E: false,
            });
          }
        }
    // boards that close the gaps between the tiers
    g.ink(o.drip ?? 0xc9b98e, Q.clean, glow);
    for (const [a, b] of parts)
      for (const s of [1, -1])
        for (let i = 1; i < T.length; i++) {
          const [zu, yu] = T[i],
            t = T[i - 1],
            top = t[3] + ((t[2] - zu) * (t[1] - t[3])) / (t[2] - t[0]);
          const p = a + mit[0] * s * zu,
            q = b + mit[1] * s * zu;
          g.quad([p, yu - 0.05, s * zu], [q, yu - 0.05, s * zu], [q, top, s * zu], [p, top, s * zu], { E: false });
        }
    for (const [x, q] of [
      [x0, -1],
      [x1, 1],
    ]) {
      if (over && Math.abs(x - (q < 0 ? over[0] : over[1])) < 0.6) continue;
      if (o.open?.includes(q)) continue;
      if (fine || w > 0.3) for (const s of [1, -1]) for (const t of T) board(g, x, t, s, fine, w, gold);
      pediment(
        g,
        x - q * 0.3,
        T,
        o.ground ?? 0x7a1c16,
        o.gable ?? 0.8,
        o.skirt && r === runs.length - 1 ? o.skirt.yi - 0.3 : null,
      );
      if (fine) horn(g, x, T[0][1] + w * 0.5, 0, o.horn ?? w * 5.2, q, gold);
      else spike(g, x, T[0][1], (o.horn ?? w * 5.2) * 1.2, q);
    }
    // ridge
    g.ink(o.cap ?? 0xeadfc6, Q.clean, glow);
    for (const [a, b] of parts)
      if (fine) g.box((a + b) / 2, T[0][1] - 0.08, 0, b - a, 0.3, 0.34, 0.8, { E: false });
      else
        for (const s of [1, -1])
          g.quad([a, T[0][1] - 0.15, s * 0.26], [b, T[0][1] - 0.15, s * 0.26], [b, T[0][1] + 0.25, 0], [a, T[0][1] + 0.25, 0], {
            E: false,
          });
  });
  const k = o.skirt;
  if (!k) return g;
  const O = [
      [k.x0, k.z],
      [k.x1, k.z],
      [k.x1, -k.z],
      [k.x0, -k.z],
    ],
    I = [
      [k.xi0, k.zi],
      [k.xi1, k.zi],
      [k.xi1, -k.zi],
      [k.xi0, -k.zi],
    ];
  for (let i = 0; i < 4; i++) {
    const j = (i + 1) % 4;
    const lo = last[3] - runs[runs.length - 1][2] + 0.4;
    if (i % 2 === 0) g.ink(o.drip ?? 0xc9b98e, Q.clean, glow).quad([I[i][0], k.yi - 0.1, I[i][1]], [I[j][0], k.yi - 0.1, I[j][1]], [I[j][0], lo + runs[runs.length - 1][2], I[j][1]], [I[i][0], lo + runs[runs.length - 1][2], I[i][1]], { E: false }); // prettier-ignore
    g.ink(o.field, Q.tile, glow, bw, o.edge / 255);
    g.quad([O[i][0], k.y, O[i][1]], [O[j][0], k.y, O[j][1]], [I[j][0], k.yi, I[j][1]], [I[i][0], k.yi, I[i][1]]);
    if (fine) {
      g.ink(o.drip ?? 0xe9d9b0, Q.clean, glow);
      g.quad(
        [O[i][0], k.y - 0.22, O[i][1]],
        [O[j][0], k.y - 0.22, O[j][1]],
        [O[j][0], k.y + 0.02, O[j][1]],
        [O[i][0], k.y + 0.02, O[i][1]],
        { E: false },
      );
      g.ink(gold, Q.gold, 0.4).tube(
        [
          [I[i][0], k.yi + 0.1, I[i][1], 0.16],
          [O[i][0], k.y + 0.12, O[i][1], 0.18],
          [O[i][0] * 1.005 + Math.sign(O[i][0] - (k.x0 + k.x1) / 2) * 0.5, k.y + 0.75, O[i][1] + Math.sign(O[i][1]) * 0.5, 0.12],
          [O[i][0] + Math.sign(O[i][0] - (k.x0 + k.x1) / 2) * 0.4, k.y + 1.5, O[i][1] + Math.sign(O[i][1]) * 0.4, 0],
        ],
        4,
      );
    }
  }
  // underside: painted boards, lamps among the rafters
  if (last && fine) g.ink(0x7a2416, Q.wood, 0.5, 1).floor([[k.x0, k.z], [k.x1, k.z], [k.x1, -k.z], [k.x0, -k.z]], k.y - 0.2); // prettier-ignore
  return g;
}
// two pitched roofs crossing, as over the corners of the cloisters
export function cross(g, hx, hz, tiers, o) {
  for (const [a, h] of [
    [0, hx],
    [Math.PI / 2, hz],
  ]) {
    g.push().turn(a);
    roof(g, {
      ...o,
      tiers: tiers.map((t) => [t[0], t[1] + (a ? 0.03 : 0), t[2], t[3] + (a ? 0.03 : 0)]),
      runs: [[-h, h, 0]],
      skirt: null,
    });
    g.pop();
  }
  return g;
}
