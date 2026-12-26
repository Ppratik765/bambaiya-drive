// Lawns, courts and the light on the ground, drawn with the hero kit when the eye first comes near.
import { C as MOUNT } from './mount.js';
import { C as LOHA, TURN as LT, GARDEN, BEDS } from './loha.js';
import { C as DEMO } from './demo.js';
const box = (x, y, l, w, a) => {
  const c = Math.cos(a),
    s = Math.sin(a);
  return [[-1, -1], [1, -1], [1, 1], [-1, 1]].map(([i, j]) => [x + (c * i * l - s * j * w) / 2, y + (s * i * l + c * j * w) / 2]); // prettier-ignore
};
export function grounds(k) {
  const y = 0.03;
  k.style({ name: 'ot-lawn', from: 'lawn', wall: 0x41562a });
  k.flat(box(...LOHA, 53, 53, LT), y, 'paving');
  k.flat(box(-2832, 1109.5, 30, 88, LT), y - 0.01, 'paving');
  // the garden with the pavilion
  k.flat(GARDEN, y, 'paving');
  for (const P of BEDS) k.flat(P, y + 0.04, 'ot-lawn');
  k.flat(box(-2868.4, 963.1, 62, 62, -0.262), y, 'paving');
  k.flat(box(-2422.8, 1018, 70, 46, 0.145), y, 'paving');
  k.flat(box(-2486.5, 1008.3, 27, 37, 0.1165), y, 'paving');
  // the park between the city wall and the canal, with a walk along the water
  k.flat([[-2736, 1180], [-2743, 1157], [-2749.6, 1133], [-2757.8, 1096], [-2766, 1057], [-2773, 1022], [-2742, 1022], [-2734.5, 1044], [-2698.5, 1180]], y, 'ot-lawn'); // prettier-ignore
  k.flat([[-2742, 1022], [-2734.5, 1044], [-2698.5, 1180], [-2694, 1180], [-2730, 1044], [-2738, 1020]], y, 'paving'); // prettier-ignore
  k.flat(box(-2727, 1206, 50, 50, -0.13), y - 0.01, 'paving');
  k.flat([[-3205, 822], [-3114, 811], [-3107, 924], [-3203, 932]], y, 'paving'); // prettier-ignore
}
export function lights(k) {
  const warm = [1, 0.7, 0.38];
  k.glow(...DEMO, 34, warm, 0.7);
  k.glow(...LOHA, 38, warm, 0.8);
  k.glow(-3183.4, 784.5, 20, warm, 0.8);
  for (const s of [1, -1]) k.glow(-3209, 703 + s * 33, 22, warm, 0.5);
  k.glow(MOUNT[0] + 62, MOUNT[1] - 20, 16, warm, 0.4);
}
