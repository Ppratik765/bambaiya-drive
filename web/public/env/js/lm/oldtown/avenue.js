// Ratchadamnoen Klang: the matching blocks of the 1940s along the avenue. Outlines measured from the plan.
import { inset } from './mk.js';
// prettier-ignore
export const BLOCKS = [
  { // south-east of the monument
    foot: [[-3002.8, 1240.8], [-2993.8, 1239.5], [-2991.6, 1242.8], [-2989, 1246], [-2985.2, 1249.8], [-2983.6, 1249.9], [-2981.5, 1251.5], [-2980.7, 1252.9], [-2980.5, 1254.8], [-2980.8, 1256.3], [-2981.6, 1258], [-2983.1, 1259.3], [-2985.4, 1260.4], [-2985.2, 1261.9], [-3073.2, 1279.5], [-3073.7, 1277.9], [-3075.9, 1278.3], [-3077.4, 1278], [-3079, 1276.9], [-3080.3, 1275], [-3080.8, 1273.3], [-3080.7, 1271.6], [-3079.9, 1270.1], [-3078.9, 1268.9], [-3077.2, 1267.9], [-3076.1, 1267.3], [-3076.9, 1262.8], [-3074.3, 1262.2], [-3075.2, 1255.5], [-3059.9, 1252.6], [-3059.6, 1254]],
    front: [[-2985.2, 1261.9], [-3073.2, 1279.5]],
  },
  { // north-west
    foot: [[-3275, 1393], [-3272.3, 1391.5], [-3186.1, 1374], [-3181.7, 1374.3], [-3179.5, 1377.4], [-3180.6, 1381.5], [-3184.2, 1382.8], [-3182.2, 1393.5], [-3192.8, 1395.9], [-3203.8, 1398.1], [-3205, 1392.3], [-3229.5, 1397.6], [-3228.3, 1402.9], [-3235.7, 1404.6], [-3236.9, 1399.2], [-3245.1, 1401.1], [-3243.8, 1406.2], [-3250.5, 1407.7], [-3251.8, 1402.6], [-3258.3, 1404.1], [-3257, 1409.2], [-3265, 1411.1], [-3266.4, 1405.3], [-3269.2, 1406], [-3270.4, 1400.2], [-3273.2, 1400.4], [-3276, 1398.6], [-3276.6, 1395.6]],
    front: [[-3272.3, 1391.5], [-3186.1, 1374]],
    hip: true, // the only one with a pitched roof
  },
  { // north-east
    foot: [[-3063.5, 1347.7], [-3061.6, 1345.1], [-2968.8, 1326.9], [-2966.9, 1328.2], [-2966.7, 1332.3], [-2970.1, 1335.4], [-2970.2, 1340.6], [-2969.4, 1346.8], [-2990.9, 1351.3], [-2992.2, 1345.4], [-3016.7, 1350.5], [-3015.5, 1355.9], [-3022.8, 1357.5], [-3024.1, 1351.6], [-3032.4, 1353.3], [-3031.4, 1358.9], [-3037.8, 1360.1], [-3039, 1354.2], [-3045.1, 1355.6], [-3044.4, 1361.7], [-3052.5, 1363.3], [-3054.1, 1356.5], [-3056.7, 1357.1], [-3057.8, 1353], [-3060.3, 1352.5], [-3063.2, 1351.3]],
    front: [[-3061.6, 1345.1], [-2968.8, 1326.9]],
  },
  { // south-west
    foot: [[-3209.1, 1303], [-3211.7, 1304], [-3275.4, 1317.1], [-3284, 1318.2], [-3287.3, 1318.6], [-3290, 1317.5], [-3290.9, 1314], [-3289.1, 1311.4], [-3289, 1308.7], [-3289.6, 1306.7], [-3284.5, 1305.7], [-3285.7, 1298.4], [-3278.8, 1297.3], [-3277.4, 1305], [-3213.4, 1291.4], [-3211.6, 1291.1], [-3212.8, 1284.5], [-3206.1, 1283.1], [-3205.2, 1288.7], [-3200.7, 1287.8], [-3199.7, 1293], [-3197.8, 1293.2], [-3195.4, 1293.9], [-3194.3, 1295.5], [-3193.7, 1298.2], [-3195.3, 1300.2], [-3198.2, 1301.2], [-3203.5, 1302.3]],
    front: [[-3209.1, 1303], [-3284, 1318.2]],
  },
  { // further east, opposite the lawn: the exhibition hall
    foot: [[-2958, 1226.1], [-2927.5, 1219.9], [-2926.2, 1225.5], [-2913.3, 1223], [-2904, 1220.3], [-2902, 1227.3], [-2897.9, 1226.5], [-2899.4, 1220], [-2890.6, 1217.8], [-2888.9, 1225.2], [-2884.5, 1224.2], [-2885.8, 1218.1], [-2876.8, 1215.7], [-2874.7, 1223.2], [-2869.5, 1223], [-2864.6, 1223.5], [-2863.2, 1225.3], [-2861.6, 1228.4], [-2861.4, 1231.5], [-2861.9, 1234.3], [-2864.4, 1239.8], [-2906.1, 1247.7], [-2915.5, 1248.1], [-2956.3, 1257.9], [-2959.9, 1256], [-2963.7, 1253.8], [-2965.1, 1252], [-2965.5, 1250.1], [-2965.3, 1247.3], [-2964.6, 1245.8], [-2963.3, 1244.2], [-2961.7, 1242.7], [-2961, 1239.5], [-2959.1, 1238.9], [-2960.1, 1232]],
    front: [[-2864.4, 1239.8], [-2956.3, 1257.9]],
    solar: [17, 75.2], // from and to, metres along the front
  },
  { // corner houses whose fronts follow the circle
    foot: [[-3084.1, 1271.8], [-3116.9, 1258.7], [-3113.5, 1250.9], [-3095.2, 1246.3], [-3089, 1247.5], [-3085.8, 1249.8], [-3082.2, 1253.2], [-3081.1, 1255.5], [-3080.6, 1258], [-3082, 1262.6]],
    front: [[-3084.1, 1271.8], [-3116.9, 1258.7]],
    low: true,
  },
  {
    foot: [[-3174.5, 1397.5], [-3171.5, 1387.1], [-3168.6, 1382.1], [-3162.6, 1385.5], [-3156.2, 1388.4], [-3150.9, 1390.4], [-3145.8, 1392], [-3143.1, 1392.6], [-3142.8, 1397.4], [-3147.6, 1396.7], [-3156, 1393.9], [-3158.7, 1399.2], [-3167.6, 1401.9], [-3170.9, 1401.8]],
    front: [[-3168.6, 1382.1], [-3143.1, 1392.6]],
    low: true,
  },
];
const H = (B) => (B.low ? 10.6 : 14.4);
// bodies for the view from afar, their windows drawn by the shader; close by they stand hidden behind the walls of the kit
export function plain(S, T) {
  for (const B of BLOCKS) {
    const h = H(B),
      [p, q] = B.front,
      l = Math.hypot(q[0] - p[0], q[1] - p[1]);
    S.far.ink(0xdccaa0, T.block).panel(3.3, h - 1.9).flood(0.12, 0, 9).prism(inset(B.foot, 0.6), 0, h - 1.2, { lid: false }).ink(0xd2cfc6, T.paving).panel(6, 6).flat(inset(B.foot, 0.6), h - 1.2).panel(0, 0).flood(0); // prettier-ignore
    // local x along the front, z out of it
    S.at((p[0] + q[0]) / 2, (p[1] + q[1]) / 2, Math.atan2(q[1] - p[1], q[0] - p[0]));
    const w = B.low ? 5 : 8.6,
      z = -1.7,
      x = l / 2 - 4.1,
      y = h - 1.1,
      t = y + w * 0.27;
    if (B.hip) {
      S.far.ink(0x7d4a3a, T.paving).panel(0.5, 9);
      S.far.poly([[-x, y, z], [x, y, z], [x - w / 2, t, z - w / 2], [w / 2 - x, t, z - w / 2]]).poly([[x, y, z - w], [-x, y, z - w], [w / 2 - x, t, z - w / 2], [x - w / 2, t, z - w / 2]]); // prettier-ignore
      S.far.poly([[x, y, z], [x, y, z - w], [x - w / 2, t, z - w / 2]]).poly([[-x, y, z - w], [-x, y, z], [w / 2 - x, t, z - w / 2]]); // prettier-ignore
    }
    if (B.solar) {
      const [f, g] = B.solar.map((v) => v - l / 2);
      S.far.ink(0x141a26, T.china).panel(0, 0);
      for (const d of [-10.3, -15.8]) S.far.poly([[f, h - 1, d + 4.5], [g, h - 1, d + 4.5], [g, h - 1, d], [f, h - 1, d]]); // prettier-ignore
    }
    if (!B.low)
      for (const [m, wide, up, out] of forward(l))
        S.far.ink(0xe9dcbc, T.block).panel(2.2, h + up - 3).box(m - l / 2, 0, (out - 5.8) / 2, wide - 0.9, h + up - 0.5, out + 4.4); // prettier-ignore
    S.far.panel(0, 0);
  }
}
// parts of a front that stand forward: [middle, width, extra height, depth]
const forward = (l) => [[l / 2, 13, 3.6, 1.1], [9, 8.4, 1.5, 0.7], [l - 9, 8.4, 1.5, 0.7]]; // prettier-ignore
// the piers between the windows, on the same bays as the kit's walls. Solids, so that they throw real shadows close up
export function piers(S, T) {
  const b = S.near;
  for (const B of BLOCKS) {
    const [p, q] = B.front,
      l = Math.hypot(q[0] - p[0], q[1] - p[1]),
      F = B.low ? [] : forward(l),
      row = (from, wide, bay, z, y1, w, d) => {
        const n = Math.max(1, Math.floor((wide - 0.8) / bay + 0.5));
        for (let i = 0; i <= n; i++) {
          const t = from + 0.4 + ((wide - 0.8) * i) / n;
          if (!z && F.some((f) => Math.abs(t - f[0]) < f[1] / 2 + 0.2)) continue;
          b.box(t - l / 2, 4.1, z + d / 2, w, y1 - 4.1, d, 1, { lid: false });
        }
      };
    S.at((p[0] + q[0]) / 2, (p[1] + q[1]) / 2, Math.atan2(q[1] - p[1], q[0] - p[0]));
    b.ink(0xefe3c6, T.plaster).panel(0.7, 0).flood(0.35, 3, 12);
    row(0, l, 3.3, 0, H(B) - 1.5, 0.36, 0.26);
    for (const [t, wide, up, out] of F) row(t - wide / 2, wide, 2.2, out, H(B) + up - 2.4, 0.42, 0.5);
  }
  b.panel(0, 0).flood(0);
}
export function* avenue(k) {
  const cream = 0xe2cfa4,
    pale = 0xefe3c6;
  k.style({ name: 'deco', from: 'block-grid', wall: cream, trim: pale, bay: 3.3, floor: 3.35, side: 0.62, sill: 0.95, head: 0.55, recess: 0.32, panes: [3, 2], mullion: 0.05, frame: 0.07, slab: [0.16, 0.4], ground: 4.1, crown: 1.5, street: 'shop', lit: 0.3, warm: 0.9, dirt: 0.35, night: 'flat', relief: { ac: 0.1, drain: 0.1 } }); // prettier-ignore
  k.style({ name: 'deco-back', from: 'block-grid', wall: 0xd6c49c, bay: 3.6, floor: 3.35, ground: 4.1, crown: 1.2, street: 'blank', lit: 0.25, warm: 0.7, dirt: 0.6 }); // prettier-ignore
  k.style({ name: 'deco-tower', from: 'block-grid', wall: pale, trim: cream, bay: 2.2, floor: 3.35, side: 0.5, sill: 0.4, head: 0.3, recess: 0.4, panes: [2, 3], frame: 0.07, ground: 4.1, crown: 2.4, street: 'lobby', lit: 0.4, warm: 0.95, night: 'flat', dirt: 0.3 }); // prettier-ignore
  k.style({ name: 'deco-roof', from: 'roof-sheet-red', wall: 0x7d4a3a, dirt: 0.7 });
  for (const B of BLOCKS) {
    const h = H(B),
      [p, q] = B.front,
      l = Math.hypot(q[0] - p[0], q[1] - p[1]),
      u = [(q[0] - p[0]) / l, (q[1] - p[1]) / l],
      n = [u[1], -u[0]], // outwards
      on = (t, d) => [p[0] + u[0] * t + n[0] * d, p[1] + u[1] * t + n[1] * d];
    k.tower(B.foot, 0, h, 'deco', {
      roof: { program: B.hip || B.solar ? 'none' : 'small', parapet: 1.1, surface: B.hip ? 'roof-screed' : 'roof-white', beacons: false }, // prettier-ignore
    });
    if (B.solar)
      for (let i = 0; i < 6; i++)
        for (const d of [-10.3, -15.8]) {
          const t = B.solar[0] + i * 9.75;
          k.solar([on(t, d), on(t + 9, d), on(t + 9, d + 4.5), on(t, d + 4.5)].reverse(), h - 1.1, { a: Math.atan2(u[1], u[0]), pitch: 2.15 }); // prettier-ignore
        }
    if (B.hip) {
      // hipped sheet roof behind the parapet
      const w = B.low ? 5 : 8.6,
      a = 1.6,
      R = [on(4, -a), on(l - 4, -a), on(l - 4, -a - w), on(4, -a - w)],
      r = [on(4 + w / 2, -a - w / 2), on(l - 4 - w / 2, -a - w / 2)],
      y = h - 0.9,
      top = y + w * 0.27,
      f = (P) => k.slope(P, 'deco-roof', {}); // prettier-ignore
      f([[...R[0], y], [...R[1], y], [...r[1], top], [...r[0], top]]); // prettier-ignore
      f([[...R[2], y], [...R[3], y], [...r[0], top], [...r[1], top]]); // prettier-ignore
      f([
        [...R[1], y],
        [...R[2], y],
        [...r[1], top],
      ]);
      f([
        [...R[3], y],
        [...R[0], y],
        [...r[0], top],
      ]);
    }
    if (!B.low) {
      // the middle stands forward and higher, with tall fins and a flagpole; lesser ones near the ends
      for (const [t, wide, up, out] of forward(l))
        k.tower([on(t - wide / 2, out), on(t - wide / 2, -5), on(t + wide / 2, -5), on(t + wide / 2, out)].reverse(), 0, h + up, 'deco-tower', { roof: { program: 'none', parapet: 1.3 } }); // prettier-ignore
      const [x, z] = on(l / 2, -1);
      k.mast(x, z, h + 2.4, 6);
      const c = on(l / 2, 1.1);
      k.wash(on(6, 0.1), on(l - 6, 0.1), 4.3, h - 5, { step: 6.6, out: 0.5, power: 0.4, color: [1, 0.72, 0.4] });
      k.glow(c[0], c[1], 9, [1, 0.75, 0.45], 0.5);
    }
    yield;
  }
}
