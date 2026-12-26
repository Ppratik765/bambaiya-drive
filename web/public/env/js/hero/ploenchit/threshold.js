// What stands between a front door and the pavement: thin glazed canopies with downlights, stone troughs with hedges, a low step, small paved courts.
const { hypot, atan2, max } = Math;
// canopy in front of the wall p → q (outside on the right), reaching `deep` metres out at height h
export function canopy(
  k,
  p,
  q,
  { h = 4.6, deep = 3.6, from = 0.2, to = 0.8, posts = true, color = 0x9aa1a3, lights = 0xffdcb0 } = {},
) {
  const { H } = k,
    l = hypot(q[0] - p[0], q[1] - p[1]),
    a = atan2(q[1] - p[1], q[0] - p[0]),
    m = (from + to) / 2,
    L = l * (to - from),
    c = [p[0] + (q[0] - p[0]) * m, p[1] + (q[1] - p[1]) * m],
    n = max(2, Math.round(L / 2.6));
  k.solid((b) => {
    // local x runs along the wall, z out of it
    b.at(c[0], c[1], a, h);
    b.ink(0xa9bcbc, H.pane).box(0, 0.24, deep / 2 + 0.1, L - 0.2, 0.04, deep - 0.2);
    b.ink(color, H.steel);
    b.box(0, 0, deep, L, 0.32, 0.14).box(0, 0, 0.16, L, 0.32, 0.14);
    for (let i = 0; i <= n; i++) b.box((i / n - 0.5) * (L - 0.14), 0.04, deep / 2, 0.09, 0.2, deep);
    if (posts)
      for (const s of [-1, 1]) b.rod([s * (L / 2 - 0.5), -h, deep - 0.4], [s * (L / 2 - 0.5), 0, deep - 0.4], 0.09, 0.09, 8);
    b.ink(lights, H.neon).box(0, -0.03, deep - 0.02, L - 0.3, 0.03, 0.05);
    for (let i = 0; i < n; i++) b.ink(lights, H.lamp).box(((i + 0.5) / n - 0.5) * (L - 0.14), 0.0, deep * 0.55, 0.22, 0.05, 0.22);
    // a broad stone step under it
    b.ink(0xb9b3a6, H.stone).box(0, 0.16 - h, deep / 2 - 0.2, L - 1, 0.13, deep - 0.6);
  });
  const o = [Math.sin(a), -Math.cos(a)];
  for (let i = 0; i < Math.ceil(L / 7); i++) {
    const t = ((i + 0.5) / Math.ceil(L / 7) - 0.5) * L;
    k.glow(c[0] + Math.cos(a) * t + o[0] * deep * 0.6, c[1] + Math.sin(a) * t + o[1] * deep * 0.6, 4.6, 0xffd6a2, 1.5);
  }
}
// hedge in a stone trough from p to q
export function trough(k, p, q, { w = 0.9, h = 0.55, tall = 0.8, tint = 0xb4aea2 } = {}) {
  const l = hypot(q[0] - p[0], q[1] - p[1]),
    a = atan2(q[1] - p[1], q[0] - p[0]);
  k.solid((b) => {
    b.at((p[0] + q[0]) / 2, (p[1] + q[1]) / 2, a, 0)
      .ink(tint, k.H.stone)
      .box(0, 0.1, 0, l, h, w);
    b.ink(0x3d3428, k.H.plain).box(0, 0.1 + h, 0, l - 0.16, 0.01, w - 0.16);
  });
  const n = max(1, Math.round(l / 0.75));
  for (let i = 0; i < n; i++) {
    const t = (i + 0.5) / n;
    k.shrub(
      p[0] + (q[0] - p[0]) * t,
      p[1] + (q[1] - p[1]) * t,
      h - 0.05,
      tall * (0.9 + ((i * 0.618) % 1) * 0.35),
      [0x3f6b2a, 0x4a7830, 0x547d38][i % 3],
    );
  }
}
// row of trees in square grates, uplit
export function row(k, p, q, n, { h = 7, lit = true, spread = 2.5 } = {}) {
  for (let i = 0; i < n; i++) {
    const t = n === 1 ? 0.5 : i / (n - 1),
      x = p[0] + (q[0] - p[0]) * t,
      y = p[1] + (q[1] - p[1]) * t;
    k.tree(x, y, 0.1, h + ((i * 0.618) % 1) * spread);
    if (lit && i % 2 === 0) k.lamp(x + 0.7, y + 0.3, 0.28, { color: 0xffd9a0, size: 0.1, power: 1.3 });
  }
}
