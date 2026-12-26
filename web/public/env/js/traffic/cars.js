// Cars, pickups and vans. A body is one skin: stations run round the car from the middle of the front to the middle of the rear, and at
// every station a line climbs from the sill over the shoulder to the centre of the bonnet or boot. The cabin is a second skin on top.
// Lamps, grilles, doors and everything behind the glass are painted by shade.js from the measurements in trim().
import { mix, ss, curve } from './mesh.js';
import { K } from './kinds.js';
const UP = [1, 1, 1], // upper colour of a two-tone car
  LOW = [1, 1, 0.5], // body colour
  BLACK = [0.012, 0.012, 0.013],
  GREY = [0.05, 0.05, 0.052],
  SIDE = [1, 1, 1],
  TOP = [1, 1, 0.5];
// Heights in metres; profiles as [share of the height, metres inwards from the widest outline]
const FLANK = [[0, 0.12], [0.02, 0.05], [0.07, 0.016], [0.13, 0.018], [0.24, 0.03], [0.36, 0.014], [0.5, 0.004], [0.62, 0.01], [0.72, 0.015], [0.77, 0.002], [0.8, 0.0], [0.83, 0.014], [0.9, 0.044], [0.96, 0.068], [1, 0.1]]; // prettier-ignore
const NOSE = [[0, 0.16], [0.03, 0.07], [0.1, 0.03], [0.2, 0.025], [0.38, 0.02], [0.48, 0.002], [0.6, 0], [0.7, 0.02], [0.8, 0.045], [0.9, 0.08], [0.96, 0.12], [1, 0.18]]; // prettier-ignore
const TAIL = [[0, 0.14], [0.05, 0.04], [0.12, 0.01], [0.25, 0], [0.4, 0], [0.46, 0.012], [0.5, 0.045], [0.55, 0.06], [0.75, 0.07], [0.88, 0.075], [0.94, 0.06], [1, 0.1]]; // prettier-ignore
const BOX = [[0, 0.1], [0.05, 0.03], [0.12, 0.005], [0.3, 0], [0.38, 0.012], [0.42, 0.045], [0.5, 0.05], [0.9, 0.055], [1, 0.07]]; // prettier-ignore
export const CARS = {
  // the saloon that most taxis are: tall cabin, short nose
  taxi: {
    size: [4.62, 1.78, 1.47],
    ax: [1.37, -1.27],
    r: 0.315,
    nose: [0.6, 2.7],
    tail: [0.38, 3.2],
    top: [[2.31, 0.775], [2.1, 0.805], [1.7, 0.85], [1.1, 0.905], [0.4, 0.925], [-0.8, 0.95], [-1.7, 0.985], [-2.1, 0.99], [-2.31, 0.97]], // prettier-ignore
    mid: [[2.31, 0.775], [2.13, 0.825], [1.9, 0.875], [1.5, 0.93], [1.05, 0.975], [-1.6, 1.03], [-2.0, 1.035], [-2.22, 1.025], [-2.31, 0.99]], // prettier-ignore
    low: [
      [2.31, 0.19],
      [1.8, 0.17],
      [-1.7, 0.18],
      [-2.31, 0.25],
    ],
    cab: { front: [1.13, 1.0, 0.3, 0.2], rear: [-1.76, -1.62, -1.13, -1.03], zt: 0.56, bulge: 0.028 },
    side: [[1.0, 0.2, 'p'], [0.88, 0.1, 1], [-0.12, -0.13, 'b'], [-0.23, -0.235, 2], [-1.1, -0.86, 'p'], [-1.62, -1.03, 0]], // prettier-ignore
    edge: [
      [0.3, 1.36],
      [0, 1.395],
      [-0.4, 1.41],
      [-0.9, 1.395],
      [-1.13, 1.365],
    ],
    roof: [
      [0.3, 1.385],
      [0, 1.445],
      [-0.4, 1.47],
      [-0.8, 1.455],
      [-1.13, 1.395],
    ],
    head: [0.53, 0.655, 0.72, 0.625, 1.12, 0.72, 1.22, 0.805, 0.84, 0.785, 0.55, 0.725],
    tailp: [0.6, 0.7, 0.9, 0.675, 1.16, 0.74, 1.14, 0.93, 0.86, 0.95, 0.62, 0.92],
    grille: [0.625, 0.735, 0.44, 0.41, 1], // foot, top, half width at the foot and at the top, pattern
    intake: [0.27, 0.41, 0.58, 0.52],
    fog: [0.86, 0.36, 0.09, 0.05],
    door: [0.86, -0.18, -1.12, 0.8],
    plate: [0.46, 0.79],
    seats: [-0.2, -1.05, 0.5, 0.62], // front and rear backrest, height of the cushion, dashboard
  },
  // a newer, lower one
  sedan: {
    size: [4.55, 1.79, 1.46],
    ax: [1.39, -1.26],
    r: 0.32,
    nose: [0.66, 2.5],
    tail: [0.42, 2.9],
    top: [[2.275, 0.745], [2.1, 0.78], [1.7, 0.84], [1.1, 0.9], [0.4, 0.925], [-0.8, 0.965], [-1.7, 1.02], [-2.05, 1.035], [-2.275, 1.02]], // prettier-ignore
    mid: [[2.275, 0.745], [2.1, 0.8], [1.85, 0.86], [1.5, 0.915], [1.1, 0.955], [-1.6, 1.055], [-2.0, 1.07], [-2.2, 1.07], [-2.275, 1.04]], // prettier-ignore
    low: [
      [2.275, 0.17],
      [1.8, 0.16],
      [-1.7, 0.17],
      [-2.275, 0.24],
    ],
    cab: { front: [1.24, 1.09, 0.22, 0.1], rear: [-1.86, -1.7, -1.02, -0.92], zt: 0.545, bulge: 0.028 },
    side: [[1.09, 0.1, 'p'], [0.93, -0.02, 1], [-0.18, -0.19, 'b'], [-0.29, -0.295, 2], [-1.3, -0.8, 'p'], [-1.7, -0.92, 0]], // prettier-ignore
    edge: [
      [0.22, 1.35],
      [-0.1, 1.385],
      [-0.5, 1.395],
      [-0.9, 1.365],
      [-1.02, 1.35],
    ],
    roof: [
      [0.22, 1.375],
      [-0.1, 1.435],
      [-0.45, 1.46],
      [-0.8, 1.435],
      [-1.02, 1.385],
    ],
    head: [0.5, 0.66, 0.8, 0.635, 1.16, 0.7, 1.3, 0.775, 0.9, 0.75, 0.52, 0.71],
    tailp: [0.42, 0.77, 1.1, 0.75, 1.3, 0.86, 1.2, 0.94, 0.8, 0.93, 0.42, 0.89],
    grille: [0.6, 0.715, 0.46, 0.46, 2],
    intake: [0.24, 0.4, 0.62, 0.5],
    fog: [0.9, 0.32, 0.11, 0.06],
    door: [0.9, -0.24, -1.18, 0.82],
    plate: [0.44, 0.62],
    seats: [-0.22, -1.08, 0.48, 0.63],
  },
  // compact five-door
  hatch: {
    size: [3.95, 1.71, 1.5],
    ax: [1.23, -1.29],
    r: 0.3,
    nose: [0.58, 2.6],
    tail: [0.34, 3.2],
    top: [[1.975, 0.74], [1.8, 0.78], [1.45, 0.85], [1.0, 0.915], [0.4, 0.94], [-0.7, 0.975], [-1.5, 1.03], [-1.975, 1.04]], // prettier-ignore
    mid: [
      [1.975, 0.74],
      [1.8, 0.8],
      [1.55, 0.87],
      [1.2, 0.94],
      [0.95, 0.98],
      [-1.5, 1.05],
      [-1.975, 1.06],
    ],
    low: [
      [1.975, 0.19],
      [1.5, 0.17],
      [-1.4, 0.18],
      [-1.975, 0.26],
    ],
    tailRows: BOX,
    cab: { front: [1.2, 1.05, 0.3, 0.18], rear: [-1.86, -1.68, -1.56, -1.45], zt: 0.545, bulge: 0.028 },
    side: [[1.05, 0.18, 'p'], [0.88, 0.06, 1], [-0.1, -0.12, 'b'], [-0.21, -0.225, 2], [-1.12, -1.02, 'b'], [-1.17, -1.08, 4], [-1.42, -1.28, 'p'], [-1.68, -1.45, 0]], // prettier-ignore
    edge: [
      [0.3, 1.39],
      [0, 1.425],
      [-0.5, 1.435],
      [-1.2, 1.41],
      [-1.56, 1.385],
    ],
    roof: [
      [0.3, 1.415],
      [0, 1.475],
      [-0.5, 1.5],
      [-1.1, 1.485],
      [-1.56, 1.42],
    ],
    head: [0.42, 0.66, 0.6, 0.62, 1.05, 0.72, 1.12, 0.83, 0.72, 0.785, 0.42, 0.72],
    tailp: [0.72, 0.74, 0.96, 0.74, 1.12, 0.9, 1.06, 1.05, 0.82, 1.03, 0.68, 0.88],
    grille: [0.62, 0.7, 0.4, 0.42, 2],
    intake: [0.27, 0.45, 0.6, 0.5],
    fog: [0.82, 0.36, 0.09, 0.055],
    door: [0.86, -0.15, -1.06, 0.84],
    plate: [0.5, 0.62],
    seats: [-0.15, -1.0, 0.54, 0.64],
    spoiler: 1,
  },
  suv: {
    size: [4.72, 1.86, 1.78],
    ax: [1.42, -1.33],
    r: 0.37,
    flare: 0.028,
    nose: [0.52, 3],
    tail: [0.34, 3.6],
    top: [[2.36, 0.94], [2.2, 0.97], [1.8, 1.02], [1.1, 1.08], [0.4, 1.1], [-0.8, 1.12], [-1.8, 1.16], [-2.36, 1.16]], // prettier-ignore
    mid: [
      [2.36, 0.94],
      [2.2, 1.0],
      [1.9, 1.06],
      [1.5, 1.105],
      [1.1, 1.135],
      [-1.8, 1.18],
      [-2.36, 1.18],
    ],
    low: [
      [2.36, 0.33],
      [1.9, 0.27],
      [-1.7, 0.29],
      [-2.36, 0.4],
    ],
    tailRows: BOX,
    cab: { front: [1.24, 1.08, 0.5, 0.37], rear: [-2.24, -2.08, -1.98, -1.86], zt: 0.63, bulge: 0.028 },
    side: [[1.08, 0.37, 'p'], [0.93, 0.26, 1], [-0.12, -0.14, 'b'], [-0.24, -0.25, 2], [-1.16, -1.1, 'b'], [-1.24, -1.17, 4], [-1.86, -1.68, 'p'], [-2.08, -1.86, 0]], // prettier-ignore
    edge: [
      [0.5, 1.63],
      [0.2, 1.675],
      [-0.5, 1.7],
      [-1.4, 1.68],
      [-1.98, 1.63],
    ],
    roof: [
      [0.5, 1.655],
      [0.2, 1.72],
      [-0.5, 1.76],
      [-1.4, 1.745],
      [-1.98, 1.67],
    ],
    head: [0.5, 0.79, 0.68, 0.775, 1.16, 0.83, 1.22, 0.93, 0.86, 0.915, 0.5, 0.89],
    tailp: [0.66, 0.98, 1.0, 0.93, 1.2, 0.96, 1.2, 1.12, 0.9, 1.11, 0.62, 1.06],
    grille: [0.7, 0.9, 0.42, 0.47, 3],
    intake: [0.42, 0.58, 0.6, 0.66],
    fog: [0.9, 0.52, 0.1, 0.06],
    door: [0.92, -0.18, -1.14, 0.97],
    plate: [0.62, 0.86],
    seats: [-0.12, -1.0, 0.72, 0.8],
    spoiler: 1,
    rails: 1,
    clad: 1,
  },
  // double-cab pickup
  pickup: {
    size: [5.3, 1.86, 1.79],
    ax: [1.62, -1.47],
    r: 0.38,
    flare: 0.03,
    nose: [0.5, 3.1],
    tail: [0.12, 6],
    top: [
      [2.65, 0.96],
      [2.45, 0.99],
      [2.0, 1.03],
      [1.3, 1.08],
      [0.4, 1.09],
      [-0.9, 1.1],
      [-2.65, 1.12],
    ],
    mid: [
      [2.65, 0.96],
      [2.45, 1.02],
      [2.1, 1.08],
      [1.6, 1.125],
      [1.3, 1.145],
      [-0.9, 1.12],
      [-2.65, 1.13],
    ],
    low: [
      [2.65, 0.38],
      [2.2, 0.31],
      [-1.0, 0.33],
      [-2.65, 0.47],
    ],
    tailRows: [[0, 0.1], [0.06, 0.02], [0.14, 0], [0.24, 0.002], [0.27, 0.05], [0.33, 0.06], [0.9, 0.06], [1, 0.07]], // prettier-ignore
    bed: [-0.93, -2.57, 0.74],
    cab: { front: [1.42, 1.28, 0.74, 0.62], rear: [-0.86, -0.82, -0.72, -0.68], zt: 0.635, bulge: 0.024 },
    side: [[1.28, 0.62, 'p'], [1.12, 0.5, 1], [0.16, 0.13, 'b'], [0.05, 0.02, 2], [-0.64, -0.55, 'p'], [-0.82, -0.68, 0]], // prettier-ignore
    edge: [
      [0.74, 1.64],
      [0.4, 1.69],
      [0, 1.705],
      [-0.5, 1.69],
      [-0.72, 1.65],
    ],
    roof: [
      [0.74, 1.665],
      [0.4, 1.735],
      [0, 1.77],
      [-0.5, 1.745],
      [-0.72, 1.69],
    ],
    head: [0.5, 0.79, 0.7, 0.775, 1.16, 0.84, 1.2, 0.96, 0.9, 0.935, 0.5, 0.9],
    tailp: [0.86, 0.72, 1.06, 0.72, 1.06, 0.74, 1.06, 1.05, 0.86, 1.06, 0.85, 0.9],
    grille: [0.68, 0.92, 0.46, 0.47, 4],
    intake: [0.45, 0.6, 0.6, 0.66],
    fog: [0.92, 0.54, 0.09, 0.06],
    door: [1.06, 0.1, -0.76, 0.96],
    plate: [0.62, 0.6],
    seats: [0.16, -0.62, 0.74, 0.86],
  },
  // twelve-seat commuter van
  van: {
    size: [5.38, 1.9, 2.26],
    ax: [1.72, -1.4],
    r: 0.335,
    nose: [0.44, 3],
    tail: [0.22, 5],
    top: [
      [2.69, 0.98],
      [2.5, 1.04],
      [2.3, 1.1],
      [1.8, 1.17],
      [0, 1.18],
      [-2.69, 1.18],
    ],
    mid: [
      [2.69, 0.98],
      [2.55, 1.07],
      [2.35, 1.15],
      [2.0, 1.2],
      [-2.69, 1.2],
    ],
    low: [
      [2.69, 0.25],
      [2.2, 0.2],
      [-2, 0.21],
      [-2.69, 0.33],
    ],
    tailRows: [
      [0, 0.09],
      [0.06, 0.03],
      [0.12, 0],
      [0.24, 0],
      [0.28, 0.03],
      [0.34, 0.045],
      [1, 0.05],
    ],
    cab: { front: [2.33, 2.16, 1.58, 1.44], rear: [-2.6, -2.5, -2.5, -2.4], zt: 0.735, bulge: 0.03 },
    side: [[2.16, 1.44, 'p'], [1.98, 1.36, 1], [1.02, 0.98, 'b'], [0.9, 0.88, 2], [-0.62, -0.62, 'b'], [-0.7, -0.7, 4], [-2.28, -2.24, 'p'], [-2.5, -2.4, 0]], // prettier-ignore
    edge: [
      [1.58, 2.02],
      [1.2, 2.1],
      [0.6, 2.125],
      [-2.2, 2.125],
      [-2.5, 2.08],
    ],
    roof: [
      [1.58, 2.06],
      [1.2, 2.18],
      [0.6, 2.25],
      [-2.1, 2.25],
      [-2.5, 2.14],
    ],
    head: [0.52, 0.8, 0.74, 0.79, 1.08, 0.84, 1.14, 1.0, 0.96, 1.0, 0.52, 0.93],
    tailp: [0.84, 0.86, 0.98, 0.86, 1.0, 0.9, 1.0, 1.22, 0.86, 1.22, 0.84, 1.0],
    grille: [0.72, 0.88, 0.48, 0.5, 1],
    intake: [0.32, 0.5, 0.62, 0.7],
    fog: [0.88, 0.42, 0.09, 0.055],
    door: [1.94, 0.92, -0.66, 1.02],
    plate: [0.55, 0.72],
    seats: [1.02, 0.1, 0.85, 1.02],
  },
};
// level of detail: 2 close by, 1 across the street, 0 far away
const LEVELS = [
    [0, 0.4, 0.82, 1],
    [0, 0.06, 0.2, 0.44, 0.6, 0.77, 0.83, 0.92, 1],
    [0, 0.025, 0.07, 0.13, 0.24, 0.36, 0.45, 0.5, 0.56, 0.68, 0.76, 0.795, 0.83, 0.89, 0.95, 1],
  ],
  DECK = [[0.55, 0], [0.8, 0.4, 0], [0.9, 0.74, 0.5, 0.25, 0]],
  ROWS = [[0, 1], [0, 0.35, 0.7, 1], [0, 0.18, 0.38, 0.6, 0.82, 1]],
  COLS = [[0, 1], [0, 0.12, 0.45, 1], [0, 0.05, 0.16, 0.36, 0.66, 1]]; // prettier-ignore
const cached = new Map();
// everything about a shape that all three levels share
function shape(C) {
  if (cached.has(C)) return cached.get(C);
  const [L, W] = C.size,
    xf = L / 2,
    xr = -L / 2,
    w = W / 2,
    [a, n] = C.nose,
    [b, m] = C.tail,
    wide = (x) => w - 0.022 * (x / xf) ** 2,
    P = [];
  for (let k = 0; k <= 70; k++) {
    const t = (k / 70) * Math.PI * 0.5,
      x = xf - a + a * Math.max(Math.cos(t), 0) ** (2 / n);
    P.push([x, wide(x) * Math.sin(t) ** (2 / n)]);
  }
  for (let k = 1; k < 60; k++) {
    const x = mix(xf - a, xr + b, k / 60);
    P.push([x, wide(x)]);
  }
  for (let k = 70; k >= 0; k--) {
    const t = (k / 70) * Math.PI * 0.5,
      x = xr + b - b * Math.max(Math.cos(t), 0) ** (2 / m);
    P.push([x, wide(x) * Math.sin(t) ** (2 / m)]);
  }
  const S = [0];
  for (let i = 1; i < P.length; i++) S.push(S[i - 1] + Math.hypot(P[i][0] - P[i - 1][0], P[i][1] - P[i - 1][1]));
  const len = S[S.length - 1],
    sN = S[70],
    sT = len - S[P.length - 71],
    f = { flank: curve(C.flankRows || FLANK), nose: curve(C.noseRows || NOSE), tail: curve(C.tailRows || TAIL) },
    top = curve([...C.top].reverse()),
    mid = curve([...C.mid].reverse()),
    low = curve([...C.low].reverse()),
    Ra = C.r * 1.13;
  const sample = (s) => {
    let i = 1;
    while (i < P.length - 1 && S[i] < s) i++;
    const t = (s - S[i - 1]) / (S[i] - S[i - 1] || 1),
      p = P[i - 1],
      q = P[i],
      // the way out, from a slightly wider stretch so that the corners stay round
      p0 = P[Math.max(0, i - 3)],
      q0 = P[Math.min(P.length - 1, i + 2)],
      l = Math.hypot(q0[0] - p0[0], q0[1] - p0[1]) || 1;
    let nx = (q0[1] - p0[1]) / l,
      nz = -(q0[0] - p0[0]) / l;
    if (s < 1e-6) [nx, nz] = [1, 0];
    if (s > len - 1e-6) [nx, nz] = [-1, 0];
    return {
      s,
      x: mix(p[0], q[0], t),
      z: mix(p[1], q[1], t),
      nx,
      nz,
      F: 1 - ss(sN * 0.52, sN * 1.02, s),
      R: 1 - ss(sT * 0.6, sT * 1.02, len - s),
    };
  };
  const atX = (x) => {
    let i = 1;
    while (i < P.length - 1 && P[i][0] > x) i++;
    const t = (P[i - 1][0] - x) / (P[i - 1][0] - P[i][0] || 1);
    return sample(mix(S[i - 1], S[i], Math.max(0, Math.min(1, t))));
  };
  // point of the shell at a station, h = share of the height there
  const at = (q, h) => {
    const yB = low(q.x),
      y = mix(yB, top(q.x), h);
    let o = q.F * f.nose(h) + q.R * f.tail(h) + (1 - q.F - q.R) * f.flank(h);
    for (const ax of C.ax) {
      const d = Math.hypot(q.x - ax, y - C.r);
      if (y > C.r * 0.5 && Math.abs(d - Ra) < 0.3)
        o -= (C.flare || 0.012) * Math.exp(-(((d - Ra) / 0.075) ** 2)) * (1 - q.F) * (1 - q.R) * ss(1, 0.85, h);
    }
    return [q.x - q.nx * o, y, Math.max(0, q.z - q.nz * o)];
  };
  // height of bonnet, roof line foot and boot over the point (x, z)
  const over = (x, z, ze) => top(x) + (mid(x) - top(x)) * (1 - Math.min(1, Math.abs(z) / ze) ** 2.4);
  const edge = (x) => at(atX(x), 1);
  // half width of the shell at (x, y), for whatever is fixed to the flank
  const wall = (x, y) => {
    let X = x,
      p;
    for (let k = 0; k < 4; k++) {
      const q = atX(X);
      p = at(q, Math.max(0, Math.min(1, (y - low(q.x)) / (top(q.x) - low(q.x)))));
      X += x - p[0];
    }
    return p[2];
  };
  const o = { C, sample, atX, at, over, edge, wall, len, sN, sT, top, mid, low, Ra };
  cached.set(C, o);
  return o;
}
function stations(o, lod) {
  const { len, sN, sT } = o,
    n = [3, 7, 13][lod],
    m = [2, 5, 11][lod],
    k = [4, 12, 26][lod],
    S = [];
  for (let i = 0; i < n; i++) S.push((sN * i) / n);
  for (let i = 0; i < k; i++) S.push(sN + ((len - sT - sN) * i) / k);
  for (let i = 0; i <= m; i++) S.push(len - sT + (sT * i) / m);
  return S.map(o.sample);
}
const round = (o, s) => (s < 2 ? s : o.len - s < 2 ? 4 - (o.len - s) : 2); // way round the car as the shader wants it
export function car(b, C, lod, extra) {
  const o = shape(C),
    { ax, r } = C,
    cab = C.cab,
    [L, W] = C.size,
    Ra = o.Ra;
  // ---- shell ----
  const Q = stations(o, lod),
    H = LEVELS[lod],
    D = DECK[lod],
    nh = H.length,
    bed = C.bed,
    shell = Q.map((q) => {
      const line = H.map((h) => o.at(q, h)),
        e = line[nh - 1];
      for (const t of D) line.push([e[0], o.over(e[0], e[2] * t, e[2] || 1), e[2] * t]);
      return line;
    }),
    open = (i) => {
      // bonnet and boot are drawn, what lies under the cabin or in the bed is not
      const x = shell[i][nh - 1][0],
        x2 = shell[i + 1][nh - 1][0];
      return x2 > cab.front[1] - 0.22 || (bed ? x < bed[1] : x < cab.rear[1] + 0.2);
    };
  b.ink(SIDE, K.paint);
  b.sheet(shell, {
    mirror: true,
    mat: (i, j) => (j >= nh - 1 && !open(i) ? -1 : K.paint),
    ink: (i, j) => (j >= nh - 1 ? TOP : SIDE),
    uv: (i, j) => [round(o, Q[i].s), j < nh ? H[j] : 1],
    hardJ: bed ? [nh - 1] : undefined,
    out: [0, 0.55, 0],
  });
  // ---- cabin ----
  const c = COLS[lod],
    nc = c.length - 1,
    rows = ROWS[lod],
    edgeY = curve([...C.edge].reverse()),
    roofY = curve([...C.roof].reverse()),
    base = (x, z, dz = 0.012) => {
      const e = o.edge(x);
      return [x, o.over(x, z ?? e[2], e[2]) - 0.008, z ?? e[2] - dz];
    },
    bowF = cab.front[2] - cab.front[3],
    bowR = cab.rear[2] - cab.rear[3],
    topX = (xe, z) => {
      const k = 1 - (z / cab.zt) ** 2;
      return xe + k * (bowF * Math.max(0, 1 - (cab.front[3] - xe) / 0.45) + bowR * Math.max(0, 1 - (xe - cab.rear[3]) / 0.45));
    },
    topY = (x, z) => edgeY(x) + (roofY(x) - edgeY(x)) * (1 - (z / cab.zt) ** 2.6),
    head = (xe, z) => {
      const x = topX(xe, z);
      return [x, topY(x, z), z];
    };
  // foot and head of every line, from the middle of the windscreen round to the middle of the rear window
  const lines = [],
    zF = o.edge(cab.front[1])[2] - 0.012,
    zR = o.edge(cab.rear[1])[2] - 0.012;
  for (let i = nc; i > 0; i--) {
    const f = 1 - c[i];
    lines.push([base(mix(cab.front[0], cab.front[1], f * f), zF * f), head(cab.front[3], cab.zt * f), 0, 1 - f]);
  }
  for (const [xb, xt, kind] of C.side) lines.push([base(xb), head(xt, cab.zt), kind, 0]);
  for (let i = 1; i <= nc; i++) {
    const f = 1 - c[i];
    lines.push([base(mix(cab.rear[0], cab.rear[1], f * f), zR * f), head(cab.rear[3], cab.zt * f), 3, c[i]]);
  }
  const nl = lines.length,
    first = nc,
    last = nl - 1 - nc;
  // extra lines inside the long panes, so that the glass keeps its curve
  const grid = lines.map(([p, q], i) =>
    rows.map((v) => {
      const k = 4 * v * (1 - v) * cab.bulge,
        side = i >= first && i <= last ? 1 : 0,
        d = i < first ? 1 : i > last ? -1 : 0;
      return [mix(p[0], q[0], v) + d * k * 0.8, mix(p[1], q[1], v) + (d ? k * 0.8 : 0), mix(p[2], q[2], v) + side * k];
    }),
  );
  const paneOf = (i) => (i < first ? 0 : i >= last ? 3 : typeof lines[i][2] === 'number' ? lines[i][2] : -1);
  const dist = (p, q) => Math.hypot(p[0] - q[0], p[1] - q[1], p[2] - q[2]);
  const inkOf = lines.map((l, i) => {
    const k = paneOf(i);
    if (k < 0) return l[2] === 'b' ? BLACK : UP;
    if (k === 0 || k === 3) {
      const e = k ? last : first;
      return [zF * 2, dist(lines[e][0], lines[e][1]), k];
    }
    return [(dist(lines[i][0], lines[i + 1][0]) + dist(lines[i][1], lines[i + 1][1])) / 2, dist(lines[i][0], lines[i][1]), k];
  });
  b.sheet(grid, {
    mirror: true,
    mat: (i) => (paneOf(i) >= 0 ? K.glass : lines[i][2] === 'b' ? K.dark : K.flat),
    ink: (i) => inkOf[i],
    uv: (i, j, qi, qj) => {
      const k = paneOf(qi);
      if (k === 0 || k === 3) return [lines[i][0][2] / (k ? zR : zF), rows[j]];
      return [i - qi, rows[j]];
    },
    hardI: [first, first + 1, last - 1, last],
    out: [cab.front[1] * 0.3, 0.9, 0],
  });
  // roof: from the windscreen to the rear window, edge to edge
  const edges = C.side.map((s) => s[1]),
    fill = [edges[0]];
  for (let i = 1; i < edges.length; i++) {
    const gap = edges[i - 1] - edges[i],
      n = lod ? Math.max(1, Math.round(gap / (lod > 1 ? 0.3 : 0.8))) : 1;
    for (let k = 1; k <= n; k++) fill.push(mix(edges[i - 1], edges[i], k / n));
  }
  const roofG = (lod ? fill : [edges[0], mix(edges[0], edges[edges.length - 1], 0.4), edges[edges.length - 1]]).map((xe) =>
    c.map((q) => head(xe, cab.zt * (1 - q))),
  );
  b.ink(UP, K.flat).sheet(roofG, { mirror: true, out: [0, 0, 0] });
  // ---- wheels, their wells and the lips of the arches ----
  for (const x of ax) for (const s of [1, -1]) wheel(b, x, r, s * (W / 2 - 0.118), 0.205, lod);
  const seg = [0, 8, 16][lod],
    a0 = -0.25,
    a1 = Math.PI + 0.25;
  if (lod)
    for (const x of ax) {
      const on = (R, k, dz) => {
          const a = mix(a0, a1, k / seg),
            px = x + Math.cos(a) * R,
            py = Math.max(r + Math.sin(a) * R, o.low(x) - 0.01);
          return [px, py, o.wall(px, py) + dz];
        },
        lip = Array.from({ length: seg + 1 }, (_, k) =>
          (lod > 1
            ? [[Ra + 0.03, 0.001], [Ra + 0.012, 0.009], [Ra - 0.004, 0.004], [Ra - 0.01, -0.05]] // prettier-ignore
            : [[Ra + 0.012, 0.004], [Ra - 0.008, -0.03]]) // prettier-ignore
            .map(([R, d]) => on(R, k, d)),
        );
      b.ink(C.clad ? GREY : LOW, C.clad ? K.dark : K.flat).sheet(lip, { mirror: true, out: [x, r, -9] });
      const well = Array.from({ length: seg + 1 }, (_, k) => {
        const p = on(Ra - 0.006, k, -0.03);
        return [p, [p[0], p[1], W / 2 - 0.36], [x, r, W / 2 - 0.37]];
      });
      b.ink(BLACK, K.dark).sheet(well, { mirror: true, hardJ: [1], out: [x, r + 2, 0.4] });
    }
  // underside
  const y0 = o.low(0) + 0.02;
  b.ink(BLACK, K.dark);
  if (lod) b.box(0, y0, 0, L - 0.7, 0.28, W - 0.72).box((ax[0] + ax[1]) / 2, y0, 0, ax[0] - ax[1] - 2 * Ra, 0.05, W - 0.24);
  else b.box((ax[0] + ax[1]) / 2, y0, 0, ax[0] - ax[1], 0.2, W * 0.84);
  if (bed) trough(b, C, o, lod);
  if (lod) fittings(b, C, o, lod);
  extra?.(b, lod, C, o);
}
// Wheel: tyre turned from its profile, and a dish on which the shader draws spokes, disc and caliper with depth behind them
export function wheel(b, x, r, z, w, lod, seg = [0, 14, 26][lod], rim = 0.68) {
  const s = Math.sign(z) || 1,
    o = z + (s * w) / 2,
    i = z - (s * w) / 2,
    c = [x, r, s];
  if (!lod) {
    const q = [[-1, -1], [1, -1], [1, 1], [-1, 1]]; // prettier-ignore
    b.ink([rim, 1, s], K.disc);
    b.quad(...q.map(([u, v]) => [x + u * r, r + v * r, o]), q, [0, 0, s]);
    return b;
  }
  const R = r * rim,
    prof =
      lod > 1
        ? [[R, o - s * 0.012], [mix(R, r, 0.3), o + s * 0.004], [mix(R, r, 0.7), o + s * 0.002], [r * 0.985, o - s * 0.018], [r, o - s * 0.045], [r, i + s * 0.04], [r * 0.95, i]] // prettier-ignore
        : [[R, o - s * 0.01], [mix(R, r, 0.55), o + s * 0.003], [r, o - s * 0.035], [r, i + s * 0.03]]; // prettier-ignore
  b.ink([0.016, 0.016, 0.017], K.tyre).lathe([x, r, 0], 2, prof, seg, {
    uv: (a, k) => [prof[a][0] / r, k / seg],
    out: [x, r, z],
  });
  const dish = [[R, o - s * 0.012], [R * 0.95, o - s * 0.006], [R * 0.9, o - s * 0.03], [R * 0.3, o - s * 0.016], [0, o - s * 0.012]]; // prettier-ignore
  const D = lod > 1 ? dish : [dish[0], dish[2], dish[4]];
  b.ink(c, K.rim).lathe([x, r, 0], 2, D, seg, {
    uv: (a, k) => {
      const t = (k / seg) * 2 * Math.PI;
      return [(Math.cos(t) * D[a][0]) / R, (Math.sin(t) * D[a][0]) / R];
    },
    out: [x, r, z - s],
  });
  return b;
}
// load bed of a pickup
function trough(b, C, o, lod) {
  const [x0, x1, y] = C.bed,
    e = (x, dz, dy) => {
      const p = o.edge(x);
      return [x, p[1] + dy, p[2] - dz];
    },
    X = lod > 1 ? [x0, mix(x0, x1, 0.33), mix(x0, x1, 0.66), x1] : [x0, x1];
  // rail, inner wall, floor
  b.ink(LOW, K.flat);
  b.sheet(
    X.map((x) => [e(x, 0, 0), e(x, 0.02, 0.012), e(x, 0.07, 0.008)]),
    { mirror: true, out: [0, 0, 0.5] },
  );
  b.ink([0.03, 0.03, 0.032], K.dark);
  b.sheet(
    X.map((x) => [e(x, 0.07, 0.008), [x, y, o.edge(x)[2] - 0.09], [x, y, 0]]),
    { mirror: true, hardJ: [1], out: [(x0 + x1) / 2, 3, 0] },
  );
  const h = o.top(x1),
    w = o.edge(x1)[2] - 0.02;
  b.ink(LOW, K.flat).box(x1 - 0.005, y, 0, 0.03, h - y + 0.012, 2 * w);
  b.box(x0 + 0.02, y, 0, 0.04, h - y + 0.02, 2 * w);
}
// mirrors, handles, wipers, plates, exhaust and what stands on the roof
function fittings(b, C, o, lod) {
  const near = lod > 1,
    x0 = C.side[1][0] - 0.06,
    e = o.edge(x0),
    s2 = [1, -1],
    [L, W] = C.size;
  for (const s of s2) {
    const z = e[2] + 0.115,
      y = e[1] + 0.085,
      big = C.size[2] > 1.6 ? 1.18 : 1;
    b.ink(UP, K.flat);
    // housing: an egg cut flat towards the driver
    b.put([x0, y, s * z], [s * 0.18, 0, 0], big, (m) => {
      const P = (
        near
          ? [
              [0.075, 0.02],
              [0.062, 0.5],
              [0.035, 0.82],
              [0, 0.97],
              [-0.035, 1],
              [-0.05, 0.96],
            ]
          : [
              [0.07, 0.2],
              [0.02, 0.92],
              [-0.05, 0.98],
            ]
      ).map(([x, k]) =>
        // prettier-ignore
        Array.from({ length: (near ? 12 : 7) + 1 }, (_, i) => {
          const a = (i / (near ? 12 : 7)) * 2 * Math.PI,
            c = Math.cos(a),
            n = Math.sin(a),
            q = 1 / (Math.abs(c) ** 2.6 + Math.abs(n) ** 2.6) ** (1 / 2.6);
          return [x, n * q * 0.074 * k, c * q * 0.118 * k * s];
        }),
      );
      m.sheet(P, { loop: true, out: [0, 0, 0] });
      const q = [[-0.052, -0.068, -0.11], [-0.052, -0.068, 0.11], [-0.052, 0.068, 0.11], [-0.052, 0.068, -0.11]]; // prettier-ignore
      m.ink([1, 1, 1], K.mirror).quad(
        ...q,
        [
          [-1, -1],
          [1, -1],
          [1, 1],
          [-1, 1],
        ],
        [-1, 0, 0],
      );
    });
    b.ink(BLACK, K.dark).box(x0 + 0.005, y - 0.1, s * (z - 0.1), 0.06, 0.05, 0.12);
    if (near) {
      // handles stand a little off the doors
      for (const hx of [C.door[1] + 0.16, C.door[2] + 0.2]) {
        const hy = C.door[3],
          hz = o.wall(hx, hy);
        b.ink(C.clad || C.bed ? [0.26, 0.26, 0.27] : LOW, C.clad || C.bed ? K.chrome : K.flat);
        b.soft(hx, hy, s * (hz + 0.018), 0.19, 0.03, 0.022, 0.01);
      }
    }
  }
  // wipers at rest on the glass
  const cab = C.cab,
    on = (z, v) => {
      const f = Math.abs(z) / 0.8,
        xb = mix(cab.front[0], cab.front[1], f * f) + 0.02,
        xt = cab.front[2];
      return [mix(xb, xt, v) + 0.03, mix(o.over(xb, z, 0.8), C.edge[0][1], v) + 0.022, z];
    };
  b.ink(BLACK, K.dark);
  if (near)
    for (const [z0, z1] of [
      [-0.62, -0.02],
      [0.06, 0.62],
    ]) {
      // prettier-ignore
      b.tube([on(z0 + 0.52, 0.0), on(mix(z0, z1, 0.45), 0.09)], 0.007, 3);
      b.tube([on(z0, 0.1), on(mix(z0, z1, 0.5), 0.085), on(z1, 0.06)], 0.008, 3);
    }
  // plates
  const pz = 0.2,
    ph = 0.052,
    front = o.at(o.sample(0), (C.plate[0] - o.low(L / 2)) / (o.top(L / 2) - o.low(L / 2)))[0] + 0.012,
    rear = o.at(o.sample(o.len), (C.plate[1] - o.low(-L / 2)) / (o.top(-L / 2) - o.low(-L / 2)))[0] - 0.012;
  for (const [x, y, s] of [
    [front, C.plate[0], 1],
    [rear, C.plate[1], -1],
  ]) {
    // prettier-ignore
    if (near) b.ink(BLACK, K.dark).box(x - s * 0.008, y - ph - 0.012, 0, 0.02, 2 * ph + 0.024, 2 * pz + 0.03);
    const X = x + s * 0.004;
    b.ink([1, 1, 1], K.plate).quad([X, y - ph, s * pz], [X, y - ph, -s * pz], [X, y + ph, -s * pz], [X, y + ph, s * pz], [[0, 0], [1, 0], [1, 1], [0, 1]], [s, 0, 0]); // prettier-ignore
  }
  if (near) {
    b.ink([0.35, 0.35, 0.36], K.chrome).tube([[-L / 2 + 0.3, o.low(-L / 2) + 0.03, -0.52], [-L / 2 + 0.06, o.low(-L / 2) + 0.03, -0.52]], 0.028, 8); // prettier-ignore
    // aerial
    const rx = C.cab.rear[2] + 0.12;
    if (!C.bed) b.ink(UP, K.flat).put([rx, curve([...C.roof].reverse())(rx) - 0.004, 0], null, 1, (m) => m.sheet([[[0.09, 0, 0], [0.09, 0, 0]], [[0, 0, 0.018], [-0.02, 0.055, 0.004]], [[-0.06, 0, 0.018], [-0.06, 0.06, 0.003]]], { mirror: true, out: [0, 0, 0] })); // prettier-ignore
  }
  if (C.rails)
    for (const s of s2) {
      const x1 = C.cab.front[3] - 0.25,
        x2 = C.cab.rear[3] + 0.25,
        y = curve([...C.edge].reverse()),
        z = s * (C.cab.zt - 0.03);
      b.ink([0.4, 0.4, 0.41], K.chrome).tube([[x1, y(x1) + 0.03, z], [x1 - 0.12, y(x1) + 0.075, z], [x2 + 0.12, y(x2) + 0.085, z], [x2, y(x2) + 0.04, z]], 0.014, near ? 6 : 4); // prettier-ignore
    }
  if (C.spoiler) {
    const xe = C.cab.rear[2],
      y = curve([...C.roof].reverse())(xe),
      zt = C.cab.zt,
      row = (x, dy, k) => [0, 0.5, 0.92, 1].map((f) => [x - (f > 0.9 ? -0.03 : 0), y + dy - 0.03 * f * f, zt * f * k]);
    b.ink(UP, K.flat).sheet([row(xe + 0.2, 0.004, 1), row(xe - 0.04, 0.012, 0.99), row(xe - 0.09, 0, 0.98), row(xe + 0.04, -0.045, 0.97)], { mirror: true, out: [xe, y - 0.02, 0] }); // prettier-ignore
  }
}
// ---- the measurements the shader needs ----
export const trimOf = (C) => {
  const o = shape(C),
    [L] = C.size,
    // the cabin as seen from inside: half width at the belt and under the roof, heights
    e = o.edge(0)[2];
  return [
    [C.ax[0], C.ax[1], C.r, o.Ra],
    [L / 2, -L / 2, o.low(0), mix(o.low(0), o.top(0), 0.795)],
    C.head.slice(0, 4),
    C.head.slice(4, 8),
    C.head.slice(8, 12),
    C.tailp.slice(0, 4),
    C.tailp.slice(4, 8),
    C.tailp.slice(8, 12),
    C.grille.slice(0, 4),
    [...C.intake],
    [...C.fog],
    [...C.door],
    [...C.seats],
    [C.cab.front[0], C.cab.front[2], C.cab.rear[2], C.cab.rear[0]],
    [e - 0.05, C.cab.zt - 0.03, o.top(0), Math.max(...C.roof.map((q) => q[1])) - 0.05],
    [C.grille[4], C.bed ? 1 : 0, C.clad ? 1 : 0, C.size[2]],
  ];
};
// where the lamps sit [forward, up, half gap], front and rear, for the light sprites, the beams and the pools on the road
export const lampsOf = (C) => {
  const o = shape(C),
    mean = (P, k) => (P[k] + P[k + 2] + P[k + 4] + P[k + 6] + P[k + 8] + P[k + 10]) / 6,
    spot = (P, rear) => {
      const s = mean(P, 0),
        y = mean(P, 1),
        q = o.sample(rear ? o.len - s : s);
      return [q.x + (rear ? 0.04 : -0.04), y, q.z];
    };
  return [...spot(C.head, false), ...spot(C.tailp, true)].map((x) => Math.round(x * 100) / 100);
};
