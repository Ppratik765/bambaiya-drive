// Ground that belongs to the hand-made parts. The workers read this too: numbers only, no three.js, nothing from the page.
import { cut } from '../cut.js';
// The bridge's piers, mapped as buildings: west, south, east, north
const PLOTS = [
  [295, -560, 315, -540],
  [381, -607, 401, -583],
  [439, -647, 459, -627],
  [53, -412, 73, -392],
  [522, -646, 542, -624],
];
export const cleared = (x, y) => PLOTS.some(([w, s, e, n]) => x > w && x < e && y > s && y < n);
// The main span of the Erasmus Bridge hangs from its stays, so the generated deck stops there and page.js brings the road.
// Along the deck from the pylon, and across it:
const A = Math.atan2(258, -420),
  along = (x, y) => (x - 305) * Math.cos(A) + (y + 550) * Math.sin(A),
  across = (x, y) => (x - 305) * Math.sin(A) - (y + 550) * Math.cos(A);
export const { decked, pieces } = cut((x, y) => along(x, y) > -98 && along(x, y) < 282 && Math.abs(across(x, y) - 0.9) < 19);
