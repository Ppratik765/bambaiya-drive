// The monks' quarter across the lane: rows of white houses under grey tiles, close together.
import { Q } from './mesh.js';
import { rnd } from '../../hero/util.js';
import { KUTI } from './plan.js';
export function house(g, [x, y, L, W, a, h, red], fine, R) {
  const X = L / 2,
    Z = W / 2,
    rise = Math.min(3.4, W * 0.4),
    o = 0.35;
  g.push().at(x, y, a);
  g.ink(0xe6e0d2, Q.rooms, 0.12).box(0, 0, 0, L - 0.5, h, W - 0.7, 1, { top: false });
  g.ink(0xeee8da, Q.white, 0.12);
  for (const s of [1, -1]) {
    const q = s * (X - 0.25);
    g.tri([q, h, s * (Z - 0.35)], [q, h, -s * (Z - 0.35)], [q, h + rise * (1 - 0.35 / Z), 0], { E: false });
  }
  const tone = red ? 0xa9482c : [0x55534d, 0x4d504b, 0x5e5850, 0x49504c][Math.floor(R() * 4)];
  for (const s of [1, -1]) {
    g.ink(tone, Q.tile, 0, fine ? 0.02 : 0.18, 3 / 255);
    const p = [[-X, h - 0.18, s * (Z + o)], [X, h - 0.18, s * (Z + o)], [X, h + rise, 0], [-X, h + rise, 0]]; // prettier-ignore
    if (s > 0) g.quad(...p);
    else g.quad(p[1], p[0], p[3], p[2]);
  }
  if (fine) {
    // mortar ridge and verges; long rows are cut into dwellings
    const n = L > 18 ? Math.round(L / 6.2) : 1,
      t = Math.hypot(rise + 0.18, Z + o);
    g.ink(0xefe9db, Q.white, 0.1).box(0, h + rise - 0.1, 0, L + 0.1, 0.28, 0.34, 0.8, { E: false });
    for (let i = 0; i <= n; i++)
      for (const s of [1, -1]) {
        const q = -X + (L * i) / n,
          w = 0.16;
        g.quad(
          [q - w, h - 0.06, s * (Z + o)],
          [q + w, h - 0.06, s * (Z + o)],
          [q + w, h + rise + 0.12, 0],
          [q - w, h + rise + 0.12, 0],
          { E: false },
        );
        for (const e of [1, -1])
          g.quad(
            [q + w * e, h - 0.2, s * (Z + o)],
            [q + w * e, h + rise, 0],
            [q + w * e, h + rise + 0.12, 0],
            [q + w * e, h - 0.06, s * (Z + o)],
            { E: false },
          );
      }
    // eave boards, a lean-to over the doors on one side
    g.ink(0x6d4a34, Q.wood);
    for (const s of [1, -1]) g.box(0, h - 0.34, s * (Z + o), L, 0.2, 0.06, 1, { E: false });
    const s = R() < 0.5 ? 1 : -1;
    g.ink([0x8f9a92, 0x9c8f7c, 0x7f8f98][Math.floor(R() * 3)], Q.cloth);
    g.quad(
      [-X + 0.5, 2.5, s * (Z + 0.6)],
      [X - 0.5, 2.5, s * (Z + 0.6)],
      [X - 0.5, 2.95, s * (Z - 0.4)],
      [-X + 0.5, 2.95, s * (Z - 0.4)],
      { E: false },
    );
    void t;
  }
  g.pop();
}
export function quarter(g, fine) {
  const R = rnd(31);
  for (const k of KUTI) house(g, k, fine, R);
  // awnings over the yard between the two long rows
  if (fine) g.ink(0xeceae2, Q.cloth, 0.1);
  if (fine)
    for (let i = 0; i < 9; i++) {
      const x = -4062 + i * 9.4 + R(),
        y = -10 + i * 4.55 + R();
      g.push()
        .at(x, y, 0.45)
        .box(0, 3 + R() * 0.5, i % 2 ? 1.6 : -1.4, 5 + R() * 1.6, 0.07, 3.4, 1, { E: false })
        .pop();
    }
}
