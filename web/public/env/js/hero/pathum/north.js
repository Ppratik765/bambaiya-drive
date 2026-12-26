// North of the temple: teaching halls with big tiled roofs, the school, the nursery sheds, and the narrow car park between temple and mall.
import { frame, frameOf, pitched, lodge, canopy } from './shared.js';
const { PI } = Math;
export function north(k) {
  const F = (id, g) => frameOf(k, k.take(id).foot, g);
  // dhamma hall: broad red roof with white barge boards
  let f = F(177);
  k.tower(f.sub(1, 1, f.L - 2, f.W - 2), 0, 7.2, 'temple-office', { seed: 0.3, roof: false });
  // hipped below, a gabled upper tier riding on it
  pitched(k, f, 7.1, 6.2, { hip: 0.75, color: 0x8e4f42, caps: 0xf0e4d4, over: 1 });
  pitched(k, f.in(6.4, 5, f.L - 12.8, f.W - 10), 10.3, 4.2, {
    hip: 0,
    color: 0x8e4f42,
    caps: 0xf0e4d4,
    over: 0.4,
    gable: 0xd8b060,
  });
  f = F(256);
  k.tower(f.sub(0.6, 0.6, f.L - 1.2, 12), 0, 6.4, 'temple-office', { seed: 0.6, roof: false });
  pitched(k, f.in(0, 0, f.L, 13), 6.3, 3.6, { hip: 0.4, color: 0x8a4e42, caps: 0xf0e4d4, over: 0.8 });
  k.tower(f.sub(14, 12, f.L - 15, f.W - 12.6), 0, 6.4, 'temple-office', { seed: 0.61, roof: false });
  pitched(k, f.in(14, 8, f.L - 14, f.W - 8), 6.35, 3.4, { ns: true, hip: 0, color: 0x94584a, caps: 0xf0e4d4, over: 0.6 });
  // school: four floors with open corridors, a cream sheet roof and a cross gable in the middle
  k.take(203);
  f = frame(634.2, 324.4, 75, 14.6, -0.04);
  k.style({ name: 'school', from: 'block-balcony', bay: 3.5, floor: 3.4, wall: 0xece6d6, slab: [0.2, 1.6], balcony: 1.6, street: 'none', night: 'office', lit: 0.35, relief: { ac: 0.1, laundry: 0, plants: 0.3 } }); // prettier-ignore
  k.tower(f.all, 0, 14.2, 'school', { seed: 0.44, styles: { 1: 'wall-cream', 3: 'wall-cream' }, roof: false });
  pitched(k, f, 14.2, 3.2, { hip: 0.5, mat: 'sheet', color: 0xe0d9c8, caps: 0xf4eee0, over: 1.1 });
  pitched(k, f.in(32, -1.4, 10, f.W + 3.4), 14.4, 3.3, {
    ns: true,
    hip: 0,
    mat: 'sheet',
    color: 0xe6e0d0,
    caps: 0xf4eee0,
    over: 0.3,
  });
  k.sign({ th: 'โรงเรียนวัดปทุมวนาราม', text: 'WAT PATHUM WANARAM SCHOOL', wall: [f.at(0, f.W), f.at(f.L, f.W)], h: 10.6, w: 17, high: 2, out: 1.7, style: 'letters', color: 0x2c4a78, bright: 0.7 }); // prettier-ignore
  f = F(1023);
  k.tower(f.all, 0, 12, 'school', { seed: 0.4, roof: { program: 'small', parapet: 0.6 } });
  // canteen wing: a long narrow block with a pale roof
  f = frame(713.4, 351.6, 8.4, 42, -0.03);
  k.take(480);
  k.take(1295);
  k.tower(f.all, 0, 11.4, 'school', { seed: 0.7, roof: false });
  pitched(k, f.in(0, 12, f.L, f.W - 12), 11.4, 1.3, { ns: true, hip: 0, mat: 'sheet', color: 0xe4e2da, caps: null, over: 0.5 });
  pitched(k, f.in(0, 0, f.L, 12), 11.4, 1.9, { ns: true, hip: 0, mat: 'sheet', color: 0x5d5a55, caps: null, over: 0.5 });
  // library: hipped red roof, white awning along its south side
  f = F(283, 0.6);
  lodge(k, f, 7.4, 3.8, 'temple-office', { hip: 0.35, color: 0x955246, caps: 0xf0ddd0, over: 1, seed: 0.9 });
  canopy(k, f.in(2, f.W + 1, 31, 7), 4.2, { color: 0xe9e6dc, mat: 'sheet', thick: 0.2, posts: 5 });
  // school yard: a painted court
  k.flat(frame(654, 357, 34, 27, -0.03).all, 0.2, 'roof-green', { a: -0.03 });
  // nursery: striped shade cloth on posts over cars and plants
  f = F(149);
  for (let i = 0; i < 6; i++) canopy(k, f.in((i * f.L) / 6 + 0.3, 1, f.L / 6 - 0.6, f.W - 2), 4 + (i % 2) * 0.5, { color: i % 2 ? 0xb9bdb8 : 0xdadcd4, mat: 'sheet', thick: 0.16, posts: 6, under: i === 2 }); // prettier-ignore
  k.take(153); // the narrow oval building beside the mall is modelled with CentralWorld
}
