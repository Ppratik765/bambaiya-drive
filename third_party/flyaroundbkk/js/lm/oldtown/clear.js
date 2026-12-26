// Outlines (plan metres, east and north) whose generated buildings and trees make way for the models here. Read by the workers: numbers only.
import { HOUSES } from './kuti.js';
const box = (x, y, l, w, a) => {
  const c = Math.cos(a),
    s = Math.sin(a);
  return [[1, 1], [-1, 1], [-1, -1], [1, -1]].map(([i, j]) => [x + (c * i * l - s * j * w) / 2, y + (s * i * l + c * j * w) / 2]); // prettier-ignore
};
const round = (x, y, a, b, t) =>
  Array.from({ length: 24 }, (_, i) => {
    const p = Math.cos((i / 24) * 6.2832) * a,
      q = Math.sin((i / 24) * 6.2832) * b;
    return [x + p * Math.cos(t) - q * Math.sin(t), y + p * Math.sin(t) + q * Math.cos(t)];
  });
export default [
  // monks' houses: only the generic temple that stands on each spot
  ...HOUSES.map(([x, y]) => box(x, y, 1, 1, 0)),
  // Golden Mount and Wat Saket
  round(-2602.6, 1013.3, 62, 51, 0.1165),
  box(-2486.5, 1008.3, 27, 37, 0.1165),
  box(-2422.8, 1018, 84, 60, 0.145),
  box(-2528.6, 1021.5, 26, 47, 0.1165),
  box(-2678, 1004, 17, 38, 0.1165),
  box(-2617.5, 1066.8, 33, 15, 0.1165),
  // Loha Prasat and its halls, the pavilion, Wat Thepthidaram
  box(-2872, 1120.5, 56, 56, -0.2566),
  // the open lane along the south wall of its court
  [[-2908, 1101], [-2846, 1087], [-2846, 1077], [-2864, 1083.5], [-2876, 1087.5], [-2908, 1094.5]], // prettier-ignore
  box(-2830.7, 1109.8, 27, 42, -0.2566),
  box(-2819.4, 1144.6, 30, 20, -0.2566),
  box(-2837, 1075.1, 30, 20, -0.2566),
  box(-2837, 1202, 24, 24, -0.2566),
  [[-2826, 1187.5], [-2768, 1167], [-2766, 1221], [-2826, 1232.5]], // prettier-ignore
  box(-2868.4, 963.1, 62, 62, -0.262),
  box(-2858, 996.6, 30, 18, -0.262),
  box(-2874.2, 924.5, 30, 18, -0.262),
  // Mahakan fort, the park behind the city wall, the bridge
  round(-2728.8, 1207.9, 23, 23, 0),
  [[-2742, 1184], [-2780, 1020], [-2772, 1019], [-2735, 1183]], // prettier-ignore
  box(-2653.8, 1194.5, 15, 48, 0),
  // the canal beside the park: trees drawn over the water in the photographs stand on its bank
  [[-2704, 1235], [-2697, 1215], [-2692, 1196], [-2692, 1172], [-2699, 1145], [-2705, 1120], [-2713, 1092], [-2694, 1092], [-2687, 1120], [-2681, 1145], [-2675, 1165], [-2676, 1179], [-2662, 1181], [-2662, 1213], [-2668, 1215], [-2673, 1226], [-2681, 1236]], // prettier-ignore
  // Wat Suthat, the swing, the square of the City Hall
  [[-3153, 583], [-3140, 764], [-3257, 774], [-3278, 586]], // prettier-ignore
  round(-3185.8, 785, 38, 12, -0.116),
  [[-3207, 823], [-3118, 812], [-3108, 926], [-3205, 934]], // prettier-ignore
  // Democracy Monument and the matching blocks along the avenue
  round(-3126.6, 1324.3, 31, 31, 0),
  box(-3029, 1262, 100, 26, -0.198 + 3.1416),
  box(-3230, 1392, 98, 24, -0.2),
  box(-3015.7, 1343, 98, 26, -0.198),
  box(-3243, 1303, 98, 22, -0.206),
  box(-2913, 1237, 104, 30, -0.195),
  box(-3098, 1258, 38, 20, -0.38),
  box(-3158.5, 1392, 34, 18, 0.35),
];
