// North of Big C: the old four- and five-storey rows between Ratchadamri and the canal, two plain blocks, a drive-in block behind Arnoma,
// and the open plot by the railway. Roof colours follow the photographs.
import { rect, inQuad, quadPart, lerp, dir, len } from './shape.js';
const { PI } = Math;
export default function (k) {
  // ---- 137: white block with a dark lid ----
  {
    k.take(137);
    const P = [[1201.3, 196.1], [1240.4, 188.9], [1246.9, 223.6], [1207.8, 230.8]], // prettier-ignore
      a = dir(P[0], P[1]);
    k.style({
      name: 'gn-white',
      from: 'block-ribbon',
      bay: 3.4,
      floor: 3.8,
      wall: 0xe8e6de,
      sill: 1.5,
      head: 0.5,
      street: 'shutter',
      dirt: 0.65,
    });
    k.tower(P, 0, 21, 'gn-white', { blind: [3], roof: { program: 'none', parapet: 1, surface: 'gy-roof-pale' } });
    k.tower(quadPart(P, 0.42, 0.34, 0.78, 0.78), 20, 22.6, 'blank-plaster', { up: true, roof: { program: 'none', parapet: 0.3, surface: 'roof-dark', beacons: false } }); // prettier-ignore
    for (let i = 0; i < 8; i++) k.part('vrf', ...inQuad(P, 0.12 + (i % 4) * 0.04, 0.15 + (i >> 2) * 0.07), 20, { a });
    for (let i = 0; i < 3; i++) k.coolingCell(...inQuad(P, 0.18, 0.5 + i * 0.12), 20, 3.2, { a });
    k.stairHut(...inQuad(P, 0.88, 0.2), 20, { a })
      .tank(...inQuad(P, 0.88, 0.62), 20, 1.4, 2.4)
      .tank(...inQuad(P, 0.88, 0.74), 20, 1.4, 2.4);
  }
  // ---- 124: long block, white roof in front, sheds behind ----
  {
    k.take(124);
    const P = [[1139.3, 450.2], [1194.2, 439.5], [1198.9, 467.8], [1143, 477.8]], // prettier-ignore
      a = dir(P[0], P[1]),
      A = quadPart(P, 0, 0, 0.55, 1),
      B = quadPart(P, 0.55, 0, 1, 1);
    k.style({ name: 'gn-long', from: 'block-grid', bay: 3.8, floor: 3.6, wall: 0xdcd6c8, dirt: 0.75 });
    k.tower(A, 0, 15.6, 'gn-long', {
      skip: [1],
      roof: { program: 'none', parapet: 0.9, surface: 'roof-white', beacons: false, tint: [0.86, 0.85, 0.83] },
    });
    k.wall([A[1], A[2]], 9, 15.6, 'blank-plaster', { up: true, dirt: 0.7 });
    k.tower(B, 0, 10.4, 'gn-long', {
      skip: [3],
      roof: { program: 'none', parapet: 0.8, surface: 'roof-screed', beacons: false },
    });
    for (const [s, t, s1, t1, st] of [[0.08, 0.08, 0.92, 0.44, 'roof-sheet'], [0.08, 0.54, 0.58, 0.92, 'roof-sheet'], [0.66, 0.56, 0.94, 0.9, 'roof-sheet-blue']]) gable(k, quadPart(B, s, t, s1, t1), 9.6, 2.6, 1.5, st); // prettier-ignore
    for (let i = 0; i < 14; i++)
      k.part(i % 4 ? 'vrf' : 'hatch', ...inQuad(A, 0.1 + (i % 7) * 0.05, 0.12 + (i > 6) * 0.08), 14.7, { a });
    for (let i = 0; i < 4; i++) k.tank(...inQuad(A, 0.84, 0.2 + i * 0.1), 14.7, 1.1, 2);
    k.stairHut(...inQuad(A, 0.5, 0.86), 14.7, { a }).pipes([inQuad(A, 0.2, 0.4), inQuad(A, 0.8, 0.4)], 14.7, { w: 0.6 }).solar(quadPart(A, 0.12, 0.5, 0.62, 0.8), 14.7, { a }); // prettier-ignore
  }
  // ---- 123: brown roof ----
  {
    k.take(123);
    const P = [[1141.4, 486.1], [1197, 477.2], [1201.6, 505.4], [1146, 514.3]], // prettier-ignore
      a = dir(P[0], P[1]);
    k.style({ name: 'gn-brown', from: 'block-sun', bay: 3.6, floor: 3.4, wall: 0xcfc5b2, dirt: 0.8 });
    k.tower(P, 0, 13.4, 'gn-brown', {
      roof: { program: 'none', parapet: 0.8, surface: 'roof-screed', beacons: false, tint: [0.72, 0.66, 0.6] },
    });
    k.tower(quadPart(P, 0.3, 0.015, 0.58, 0.08), 12.6, 13.6, 'coping', { up: true, blank: true, relief: false, roof: { program: 'none', parapet: 0, surface: 'roof-white', beacons: false } }); // prettier-ignore
    for (let i = 0; i < 22; i++) k.part(['vrf', 'vrf', 'mushroom', 'hatch', 'tankPlastic'][i % 5], ...inQuad(P, 0.06 + ((i * 0.37) % 0.88), i % 2 ? 0.28 : 0.7), 12.6, { a }); // prettier-ignore
    gable(k, quadPart(P, 0.66, 0.56, 0.94, 0.82), 12.6, 2.4, 1.1, 'roof-sheet');
  }
  // ---- 416: black roof in a white frame ----
  {
    k.take(416);
    const P = [[1203.4, 440], [1204.4, 437.8], [1223.2, 434.9], [1225.4, 436.5], [1227.2, 446.8], [1225.8, 449.2], [1206.4, 452], [1204.4, 450.6]]; // prettier-ignore
    k.style({ name: 'gn-frame', from: 'block-sun', bay: 3.1, floor: 3.4, wall: 0xf0efe9, corner: 0.8, crown: 1.6, dirt: 0.4 });
    k.tower(P, 0, 18, 'gn-frame', { roof: { program: 'none', parapet: 1.1, surface: 'roof-dark', beacons: false } });
    for (let i = 0; i < 6; i++) k.part('vrf', 1209 + i * 1.3, 445.4 - i * 0.2, 16.9, { a: -0.15 });
    k.stairHut(1220, 441, 16.9, { a: -0.15 })
      .tank(1213, 440.6, 16.9, 1.2, 2.2)
      .fence(
        [
          [1206, 440.4],
          [1207.6, 450],
        ],
        16.9,
        {},
      );
  }
  // ---- 425, 346: plain blocks on Ratchadamri; 262: a low house under big trees ----
  for (const [id, h, tint] of [
    [425, 13, 0.72],
    [346, 13.5, 0.86],
  ]) {
    // prettier-ignore
    const Q = k.take(id).foot,
      a = dir(Q[0], Q[1]);
    k.tower(Q, 0, h, 'gn-brown', {
      roof: { program: 'small', parapet: 0.8, surface: 'roof-screed', beacons: false, tint: [tint, tint * 0.95, tint * 0.9] },
    });
    for (let i = 0; i < 6; i++) k.part('vrf', ...inQuad(Q, 0.12 + i * 0.12, 0.2), h - 0.8, { a });
  }
  const yard = k.take(262).foot;
  gable(k, quadPart(yard, 0.1, 0.1, 0.9, 0.9), 0, 6, 1.8, 'roof-sheet');
  for (const [x, y, h] of [[1211, 470, 11], [1208, 482, 13], [1214, 494, 10], [1206, 498, 12], [1218, 505, 9], [1238, 462, 9]]) k.tree(x, y, 0.1, h); // prettier-ignore
  // ---- one deep block of joined houses behind the rows ----
  for (const id of [718, 837, 846, 892, 1378, 1090]) k.take(id);
  {
    const P = [[1201, 394.5], [1228, 391], [1231.5, 423], [1204.5, 426]]; // prettier-ignore
    row(k, P, 3, true, [[2, 'roof-screed', 15, 0.8], [1, 'roof-sheet', 14.4], [3, 'roof-gravel', 15.2]]); // prettier-ignore
    endWall(k, P[0], P[1], 14.4, { text: 'DOK RAK SOAP', th: 'สบู่ดอกรัก', color: 0xf4ead0, bg: 0x2f5a63 });
  }
  // ---- two back-to-back terraces between Ratchadamri and the lane ----
  for (const id of [393, 766, 641, 836]) k.take(id);
  row(k, [[1133.5, 421], [1190.5, 412], [1193.5, 426.5], [1137, 436.4]], 11, false, [[4, 'roof-white', 14.6, 0.86], [2, 'roof-screed', 12.6, 0.7], [1, 'roof-sheet-red', 13.8], [2, 'roof-dark', 13], [5, 'roof-white', 15.4, 0.95]]); // prettier-ignore
  row(k, [[1128.5, 404.4], [1187.5, 394.9], [1190, 411.2], [1133.5, 420.2]], 23, false, [[1, 'roof-sheet-red', 12.6], [6, 'roof-white', 14.2, 0.92], [4, 'roof-sheet', 13], [1, 'roof-screed', 15.8, 0.8], [3, 'roof-screed', 12.4, 0.66]]); // prettier-ignore
  // ---- narrow houses on Ratchadamri: the northern ones share a newly painted white roof ----
  const R = [1012, 1013, 1015, 1016, 1017, 1018, 1019, 1020, 1021, 1022];
  for (const id of R) k.take(id);
  row(k, [[1118.6, 481.6], [1135.8, 478.6], [1142.4, 519.6], [1124.8, 522.6]], 7, true, [[3, 'roof-screed', 16.4, 0.86], [2, 'roof-gravel', 13], [1, 'roof-sheet', 12.4], [4, 'roof-white', 17.4]]); // prettier-ignore
  // ---- open plot by the lane: grass, old trees, a site hut ----
  k.take(60);
  const lot = [[1236.7, 13.9], [1259, -6], [1274.5, -6.3], [1292, 59.6], [1253.8, 67.8]]; // prettier-ignore
  // rough grass in ragged patches: bare earth shows between them, so the plot has no ruled edge
  k.style({ name: 'gn-field', from: 'lawn', wall: 0x4f5236 });
  const r = k.U.rnd(60),
    inner = k.U.inset(lot, 4);
  for (let i = 0; i < 70; i++) {
    const [x, y] = [r.in(1240, 1290), r.in(-4, 64)],
      s = r.in(4, 10),
      p = r() * 6;
    if (!k.U.insideP(inner, x, y)) continue;
    const ring = Array.from({ length: 16 }, (_, j) => {
      const t = (j / 16) * 2 * Math.PI,
        d = s * (0.72 + 0.2 * Math.sin(3 * t + p) + 0.14 * Math.sin(5 * t + 2 * p));
      return [x + Math.cos(t) * d * 1.3, y + Math.sin(t) * d];
    });
    k.flat(ring, 0.06 + i * 0.003, 'gn-field', { tint: [r.in(0.8, 1.15), r.in(0.85, 1), r.in(0.7, 0.9)] });
    for (let j = 0; j < 2; j++)
      k.shrub(x + r.in(-s, s) * 0.9, y + r.in(-s, s) * 0.8, 0.1, r.in(0.7, 1.7), r.pick([0x4d5a2c, 0x5c6536, 0x3f5028]));
  }
  for (let i = 0; i < 17; i++) {
    const p = [r.in(1240, 1292), r.in(-6, 67)];
    if (k.U.insideP(k.U.inset(lot, 2), ...p) && Math.hypot(p[0] - 1262, p[1] - 32) > 9) k.tree(...p, 0.1, r.in(4.5, 9));
  }
  gable(k, rect(1262, 32, 14, 6, -0.17), 0, 3.4, 1.4, 'roof-sheet');
}
// what gathers on the bare end wall of a terrace: a faded painted advert, small odd windows with hoods, drain pipes, condensers
function endWall(k, p, q, h, advert) {
  const A = dir(p, q),
    L = len(p, q),
    r = k.U.rnd(Math.round(p[0] * 7 + p[1]));
  k.sign({ ...advert, wall: [p, q], t: 0.36, h: h - 6.4, w: 11, high: 4.6, style: 'painted', out: 0.05 });
  k.solid((b) => {
    for (const t of [0.03, 0.66, 0.97]) {
      b.at(...lerp(p, q, t), A, 0).ink(0x8f8c82, k.H.plain);
      b.rod([0, 0.2, 0.12], [0, h - 0.6, 0.12], 0.07, 0.07, 6);
    }
    for (let f = 0; f < 4; f++)
      for (const t of [0.73, 0.82, 0.91]) {
        if (r.is(0.3)) continue;
        b.at(...lerp(p, q, t), A, 2.2 + f * 3.4);
        b.ink(0xd9d4c6, k.H.plain).box(0, 0, 0.03, 1.2, 1.25, 0.1);
        b.ink(0x20282a, k.H.mirror).box(0, 0.1, 0.06, 1, 1.05, 0.08);
        b.ink(0xb9b2a0, k.H.plain).box(0, 1.35, 0.28, 1.5, 0.07, 0.6);
        if (r.is(0.5)) b.ink(0xdcdcd6, k.H.acu).box(0.1, -0.85, 0.3, 0.85, 0.6, 0.36);
      }
  });
}
// shed with a pitched roof, ridge along the longer side
function gable(k, P, y, wall, rise, style) {
  const L01 = len(P[0], P[1]),
    Q = L01 >= len(P[1], P[2]) ? P : [P[1], P[2], P[3], P[0]],
    m0 = lerp(Q[0], Q[3], 0.5),
    m1 = lerp(Q[1], Q[2], 0.5),
    e = y + wall,
    r = e + rise;
  k.wall(Q, y, e, 'blank-metal', { closed: true, up: true, blank: true, relief: false, tint: [0.9, 0.9, 0.88] });
  const side = (a, b, c, d) =>
    k.surface((t, u) => [...lerp(lerp(a, b, t), lerp(d, c, t), u), e + (r - e) * u], 1, 1, style, { blank: true, up: true });
  side(Q[0], Q[1], m1, m0);
  side(Q[2], Q[3], m0, m1);
  k.solid((b) => {
    const v = (p, h) => b.P(p[0], h, -p[1]);
    b.at(0, 0, 0, 0).ink(0xb9bab4, k.H.metal);
    b.tri(v(Q[3], e), v(Q[0], e), v(m0, r));
    b.tri(v(Q[1], e), v(Q[2], e), v(m1, r));
  });
}
const COATS = [[1, 0.98, 0.94], [1, 0.98, 0.94], [0.96, 0.9, 0.8], [0.8, 0.9, 0.88], [1, 0.86, 0.8], [0.82, 0.87, 0.94], [0.98, 0.9, 0.7], [0.78, 0.78, 0.78], [0.86, 0.94, 0.82]]; // prettier-ignore
const FACES = ['sh-steel', 'sh-balcony', 'sh-solid', 'sh-crate', 'sh-blocks', 'sh-clad', 'sh-paint'];
// a terrace of houses along P; runs of [number, roof, height, shade of the roof]; deep: the houses follow the second side of P
function row(k, P, seed, deep, runs) {
  const r = k.U.rnd(seed * 977 + 13),
    n = runs.reduce((s, q) => s + q[0], 0),
    base = r.int(0, 3);
  let i = -1;
  for (const [count, surface, h, shade = 1] of runs)
    for (let j = 0; j < count; j++) {
      i++;
      const Q = deep ? quadPart(P, 0, i / n, 1, (i + 1) / n) : quadPart(P, i / n, 0, (i + 1) / n, 1),
        y = h + (r.is(0.16) ? 3.1 : r.in(-0.15, 0.15)),
        face = FACES[r.is(0.6) ? base : r.int(0, FACES.length - 1)],
        t = r.pick(COATS).map((c) => c * r.in(0.88, 1.04)), // one colour of lime wash per house
        ends = deep ? [1, 3] : [0, 2],
        styles = {},
        sheet = surface.startsWith('roof-sheet'),
        low = sheet ? 0.35 : 0.9;
      for (let e = 0; e < 4; e++) if (!ends.includes(e)) styles[e] = 'blank-plaster';
      k.tower(Q, 0, y, face, { styles, seed: r(), tint: t, roof: { program: 'none', parapet: low, surface, beacons: false, tint: [shade, shade * 0.97, shade * 0.93] } }); // prettier-ignore
      const d = y - low,
        a = dir(Q[0], Q[1]) + (deep ? PI / 2 : 0),
        part = (s0, t0, s1, t1) => (deep ? quadPart(Q, t0, s0, t1, s1) : quadPart(Q, s0, t0, s1, t1)),
        at = (s, t) => (deep ? inQuad(Q, t, s) : inQuad(Q, s, t));
      if (!sheet) {
        // stair hut, water tanks, a lean-to, plants and washing
        const T = r.in(0.3, 0.7);
        if (r.is(0.6)) k.tower(part(0.08, T - 0.09, 0.6, T + 0.09), d, d + 2.5, 'blank-plaster', { up: true, blank: true, tint: t, roof: { program: 'none', parapet: 0, surface, beacons: false, tint: [shade, shade, shade] } }); // prettier-ignore
        if (r.is(0.6)) k.part('tankPlastic', ...at(0.8, T), d, { s: 1.1 });
        if (r.is(0.22)) gable(k, part(0.05, 0.02, 0.95, 0.2), d, 2.2, 0.5, r.pick(['roof-sheet', 'roof-sheet', 'roof-sheet-green', 'roof-sheet-blue'])); // prettier-ignore
        if (r.is(0.5)) k.part('washing', ...at(0.5, 0.86), d, { a });
        for (let q = 0; q < 3; q++) if (r.is(0.6)) k.part('pot', ...at(0.2 + q * 0.25, 0.93), d, { s: 1.3 });
      }
      if (r.is(0.85)) k.part('vrf', ...at(0.3, 0.8), d, { a });
      if (r.is(0.7)) k.part('dish', ...at(0.7, 0.1), y, { s: 1.1 });
    }
}
