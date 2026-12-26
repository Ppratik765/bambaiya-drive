// The ground between the towers: the walk from Ploenchit Road to One City Centre, forecourts, pools, planting.
import { frame, spline, rounded, evenly } from './plan.js';
export function* grounds(k) {
  const { H } = k;
  // ---- long white leaf over the garden path, seen from above as a paper dart ----
  const spine = spline([
      [1732, -113],
      [1731.6, -122],
      [1729.5, -132],
      [1726, -146],
      [1723, -164],
      [1720.4, -184],
      [1717.6, -204],
      [1716.5, -211],
    ]),
    half = spline([
      [0.9, 0],
      [3.2, 0],
      [4.3, 0],
      [3, 0],
      [2, 0],
      [1.9, 0],
      [2.2, 0],
      [2.8, 0],
    ]),
    N = 40,
    at = (t) => {
      const p = spine(t),
        q = spine(Math.min(1, t + 0.01)),
        r = spine(Math.max(0, t - 0.01)),
        l = Math.hypot(q[0] - r[0], q[1] - r[1]),
        n = [-(q[1] - r[1]) / l, (q[0] - r[0]) / l],
        w = half(t)[0],
        h = 4.6 + 0.7 * Math.sin(t * 9);
      return { p, n, w, h };
    };
  k.solid((b) => {
    b.at(0, 0, 0, 0);
    const v = (g, s, y) => b.P(g.p[0] + g.n[0] * g.w * s, g.h + y, -(g.p[1] + g.n[1] * g.w * s));
    for (let i = 0; i < N; i++) {
      const a = at(i / N),
        c = at((i + 1) / N);
      b.ink(0xeceae4, H.white);
      for (const [s0, y0, s1, y1] of [
        [1, 0.35, 0, 0],
        [0, 0, -1, 0.35],
      ]) {
        b.quad(v(a, s0, y0), v(c, s0, y0), v(c, s1, y1), v(a, s1, y1));
        b.quad(v(a, s1, y1 - 0.16), v(c, s1, y1 - 0.16), v(c, s0, y0 - 0.16), v(a, s0, y0 - 0.16));
      }
      b.quad(v(a, 1, 0.19), v(c, 1, 0.19), v(c, 1, 0.35), v(a, 1, 0.35));
      b.quad(v(c, -1, 0.19), v(a, -1, 0.19), v(a, -1, 0.35), v(c, -1, 0.35)); // prettier-ignore
      b.ink(0xffdfb4, H.neon).quad(v(a, 0.05, -0.18), v(c, 0.05, -0.18), v(c, -0.05, -0.18), v(a, -0.05, -0.18));
      if (i % 4 === 2 && i > 2) b.ink(0xb9bdbd, H.steel).rod([a.p[0], 0, -a.p[1]], [a.p[0], a.h, -a.p[1]], 0.13, 0.1, 7);
    }
  });
  const mid = evenly(spine, 0, 1, 2).filter((p) => p[1] < -123); // the tip hangs over the kerb
  k.flat([...mid.map((p) => [p[0] - 3.4, p[1]]), ...mid.map((p) => [p[0] + 3.4, p[1]]).reverse()], 0.26, 'paving', {
    tint: [1.12, 1.1, 1.05],
  });
  for (let i = 3; i < mid.length; i += 9) k.glow(mid[i][0], mid[i][1], 5, 0xffd9a4, 1.3);
  yield;
  // lawns on both sides, dark mirror pools, trees in rows
  k.flat([[1697.5, -122], [1721, -126], [1712, -209], [1692, -205]], 0.2, 'pl-lawn'); // prettier-ignore
  const pool = (P) => {
    P = k.U.ccw(P);
    k.flat(P, 0.3, 'pl-mirror', {});
    const O = k.U.inset(P, -0.5);
    k.ring(O, P, 0.38, 'coping', { tint: [0.7, 0.7, 0.7] });
    k.wall(O, 0, 0.38, 'coping', { closed: true, blank: true, relief: false });
  };
  pool([[1707.6, -128.4], [1712.2, -129.2], [1710, -144.6], [1705.6, -143.8]]); // prettier-ignore
  pool([[1705.4, -172], [1716.4, -174], [1713, -190], [1709.6, -209], [1702, -207.6], [1704.6, -190]]); // prettier-ignore
  const S = frame(1700, -128, -1.4);
  for (let i = 0; i < 13; i++) {
    k.tree(...S(i * 6.2, 1.2 * Math.sin(i * 2.2)), 0, 6.5 + ((i * 0.37) % 1) * 3.5);
    if (i % 2) k.shrub(...S(i * 6.2 + 3, 3.4), 0, 1.2).shrub(...S(i * 6.2 + 1.6, 2.6), 0, 0.9);
  }
  for (const [x, y, h] of [
    [1716, -138, 7],
    [1714, -152, 8.5],
    [1711.5, -163, 7.6],
    [1705, -242, 11],
    [1698, -236, 9],
    [1713, -240, 8],
  ])
    k.tree(x, y, 0, h);
  // lights float on the water
  for (const [x, y] of [[1711, -186], [1708.6, -188.4], [1711.2, -191.6], [1707, -193.4], [1709.6, -196.6], [1706, -200], [1708.4, -204], [1704.8, -206], [1713, -178]]) k.lamp(x, y, 0.42, { color: 0xfff0d2, size: 0.16, power: 1.5 }); // prettier-ignore
  // ---- behind the pavilion: a second lawn, a long basin beside it, a deck with parasols in a grove ----
  k.flat([[1696, -222.6], [1718.4, -226.4], [1713.6, -252], [1692.4, -249]], 0.2, 'pl-lawn'); // prettier-ignore
  pool([[1692.6, -215], [1695.2, -215.4], [1691.8, -250.6], [1687, -250]]); // prettier-ignore
  for (let i = 0; i < 8; i++) k.lamp(1693 - i * 0.55, -218.6 - i * 4.2, 0.42, { color: 0xfff0d2, size: 0.15, power: 1.4 });
  k.flat([[1699.4, -226], [1715, -228.6], [1713.4, -237.4], [1698, -234.8]], 0.32, 'pl-deck', { a: -0.17 }); // prettier-ignore
  for (let i = 0; i < 4; i++) {
    k.part('parasol', 1701.6 + i * 3.7, -230 - i * 0.6 - (i % 2) * 2.6, 0.32, { color: 0xeee6d4 });
    k.lamp(1700 + i * 4.4, -227 - i * 0.7, 1, { color: 0xffcf98, size: 0.12, power: 1.4 });
  }
  k.glow(1706, -231, 8, 0xffd09a, 1.6);
  for (const [x, y, h] of [[1700, -240, 8], [1704, -246, 9], [1709, -243, 7.4], [1711, -249, 8.6], [1696, -245, 7], [1697.6, -227, 6.4], [1716.4, -234, 7.2]]) k.tree(x, y, 0.1, h); // prettier-ignore
  annex(k);
  yield;
  // garden pavilion at the end of the walk
  const R = frame(1707.6, -217, -0.17);
  k.style({
    name: 'gv-glass',
    from: 'mall-glass',
    bay: 2,
    floor: 4,
    crown: 0.4,
    ground: 4,
    street: 'shop',
    warm: 0.95,
    trim: 0xe9e6dc,
    lit: 1.1,
  });
  k.tower(
    R.poly([
      [-7, -4.6],
      [7, -4.6],
      [7, 4.6],
      [-7, 4.6],
    ]),
    0,
    4.4,
    'gv-glass',
    { roof: false },
  );
  k.solid((b) =>
    b
      .at(...R(0, 0), R.a, 4.4)
      .ink(0xe9e8e3, H.white)
      .box(0, 0, 0, 17, 0.4, 12.4)
      .ink(0xffe0b0, H.lamp)
      .box(0, -0.05, 0, 15.6, 0.05, 0.25),
  );
  k.garden(
    R.poly([
      [-7.6, -5.4],
      [7.6, -5.4],
      [7.6, 5.4],
      [-7.6, 5.4],
    ]),
    4.8,
    { grass: 'pl-lawn', trees: 0, shrubs: 0.16 },
  );
  k.glow(...R(0, 7), 8, 0xffd29a, 1.5);
  yield;
  // ---- forecourt of the sail tower: oval beds in pale paving ----
  const F = frame(1753, -128, -0.17);
  k.flat(
    F.poly([
      [-3, -21],
      [52, -21],
      [52, 2],
      [-3, 2],
    ]),
    0.22,
    'paving',
    { a: F.a, tint: [1.12, 1.09, 1.02] },
  );
  const oval = (u, v, a, b, r) => Array.from({ length: 24 }, (_, i) => {
    const t = (i / 24) * 2 * Math.PI, x = Math.cos(t) * a, y = Math.sin(t) * b; // prettier-ignore
    return F(u + x * Math.cos(r) - y * Math.sin(r), v + x * Math.sin(r) + y * Math.cos(r));
  }); // prettier-ignore
  for (const [u, v, a, b, r] of [
    [3, -6.6, 2.6, 5, 0.4],
    [19, -6.4, 7.6, 3.8, -0.3],
    [36.5, -6.2, 6, 4.4, 0.35],
    [47, -9, 3, 6, 0],
  ]) {
    const P = oval(u, v, a, b, r);
    k.wall(P, 0, 0.5, 'coping', { closed: true, blank: true, relief: false, tint: [1.25, 1.24, 1.2] });
    k.garden(P, 0.5, { grass: 'pl-lawn', trees: 0.02, shrubs: 0.3, seed: u * 0.017, tall: [5, 8] });
  }
  for (const u of [10, 28, 43]) k.part('planter', ...F(u, -14), 0.1, { a: F.a });
  // open ground under big trees, south of the white residence
  for (let i = 0; i < 17; i++) {
    const q = (i * 0.618) % 1;
    k.tree(1724 + q * 34, -340 - ((i * 0.37) % 1) * 36, 0, 9 + q * 5);
  }
  yield;
}
// low buildings behind the stepped block: a hall under a white roof, a loading deck, a yard of condensers
function annex(k) {
  const a = -0.17,
    hall = k.take(322).foot;
  k.take(231);
  k.style({ name: 'an-wall', from: 'mall-panels', wall: 0xc6c7c2, mat: 'metal', joint: [1.2, 0], bay: 5.4, floor: 4.8, ground: 4.4, corner: 0.4, crown: 0.8, street: 'lobby', streetBay: 5.4, trim: 0x8e9494, lit: 0.9, warm: 0.7, dirt: 0.3 }); // prettier-ignore
  k.tower(hall, 0, 6, 'an-wall', { seed: 0.35, roof: { program: 'none', parapet: 0.7, surface: 'roof-white', beacons: false } });
  k.solar([[1658.6, -176], [1667, -177.4], [1663.4, -199], [1655, -197.6]], 5.35, { a: a - PI_2 }); // prettier-ignore
  for (let i = 0; i < 4; i++) k.part('vrf', 1659 + i * 2, -203.6 - i * 0.34, 5.35, { a, s: 1.2 });
  const deck = [[1674.2, -159.2], [1677.4, -159.6], [1679.2, -155.6], [1690.6, -157.8], [1687, -179.6], [1671.4, -177.4]]; // prettier-ignore
  k.tower(deck, 0, 4.6, 'an-wall', { seed: 0.52, roof: { program: 'none', parapet: 1, surface: 'roof-screed', beacons: false } });
  k.duct(
    [
      [1674, -164],
      [1674, -173],
      [1684, -174.6],
    ],
    3.9,
    { w: 0.9, h: 0.8 },
  ).stairHut(1686.4, -162, 3.9, { a });
  for (let i = 0; i < 3; i++) k.coolingTower(1678 + i * 3.4, -168.4 - i * 0.6, 3.9, 1.3, { h: 2 });
  // yard, screened towards the lane
  k.flat([[1671, -179], [1682.4, -180.8], [1679, -212], [1665, -209.6]], 0.2, 'roof-screed', { a }); // prettier-ignore
  for (let i = 0; i < 4; i++) k.coolingTower(1671.6 - i * 0.55, -183 - i * 3.4, 0.2, 1.25, { h: 2.2 });
  for (let i = 0; i < 3; i++) k.part('vrf', 1676.4 - i * 0.4, -183.4 - i * 2.6, 0.2, { a, s: 1.3 });
  const cube = (P, h, seed) =>
    k.tower(P, 0, h, 'an-wall', { seed, roof: { program: 'small', parapet: 0.5, surface: 'roof-white', beacons: false } });
  cube([[1674.4, -191.6], [1681.6, -192.8], [1680, -203.6], [1672.8, -202.4]], 5, 0.61); // prettier-ignore
  cube([[1664.6, -212.8], [1674.6, -214.6], [1673.2, -223], [1663.2, -221.2]], 5.2, 0.74); // prettier-ignore
}
const PI_2 = Math.PI / 2;
