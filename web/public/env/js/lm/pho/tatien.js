// Shop fronts, windows, rooms and signs of the market at Tha Tien, made with the building kit on the bodies in market.js.
import { SHOPS } from '../../hero/sign.js';
import { BLOCK, H, FRONT, RIVER, mix, len } from './market.js';
export default function (k) {
  k.style({
    name: 'tatien', from: 'sh-paint', wall: 0xe4d2a0, trim: 0xf2ecdc, bay: FRONT.bay, corner: FRONT.corner, ground: FRONT.ground, floor: 4.4, crown: 0.2,
    side: 0.55, sill: 1.0, head: 1.25, recess: 0.2, panes: [2, 2], glass: 0x2f3a36, slab: [0, 0], dirt: 0.4, street: 'mixed', streetBay: 4.2,
    relief: { ac: 0.04, awning: 0, plants: 0.3, lamps: 0.6, shade: 0, cage: 0, dish: 0, eave: 0, drain: 0.2, laundry: 0 },
  }); // prettier-ignore
  k.style({ name: 'tatien-back', from: 'sh-back', wall: 0xd8cba6, ground: 3.6, street: 'mixed', floor: 3 });
  BLOCK.forEach(({ a, b, c, d, gate }, i) => {
    const l = len(a, b),
      cut = gate ? 3.3 / l : 0;
    if (gate) {
      k.wall([a, mix(a, b, 0.5 - cut)], 0, H - 0.2, 'tatien', { seed: 0.1 + i * 0.17 });
      k.wall([mix(a, b, 0.5 + cut), b], 0, H - 0.2, 'tatien', { seed: 0.2 + i * 0.17 });
      k.sign({
        text: 'THA TIEN MARKET',
        th: 'ตลาดท่าเตียน',
        wall: [a, b],
        t: 0.5,
        h: 6.6,
        out: 0.86,
        w: 3.2,
        high: 1.0,
        style: 'painted',
        bg: 0x24463a,
        color: 0xf2e6c0,
      });
      const p = mix(a, b, 0.5);
      k.glow(p[0], p[1], 7, 0xffc27a, 1.2);
    } else k.wall([a, b], 0, H - 0.2, 'tatien', { seed: 0.33 + i * 0.1 });
    if (len(c, d) > 1) k.wall([mix(c, d, 0.02), mix(c, d, 0.98)], 0, 5.3, 'tatien-back', { seed: 0.6 + i * 0.07, relief: false });
    // shop signs, every second house
    const n = Math.floor(l / 8.4);
    for (let j = 0; j < n; j++) {
      const t = (j + 0.5) / n;
      if (gate && Math.abs(t - 0.5) * l < 5) continue;
      k.sign({ shop: SHOPS[(i * 11 + j * 3) % SHOPS.length], wall: [a, b], t, h: 3.55, w: 3.4, high: 0.62, out: 0.16 });
    }
  });
  k.sign({
    text: 'THA TIEN PIER',
    th: 'ท่าเตียน',
    at: [-4305.8, 22.6, 4.6],
    a: RIVER + Math.PI / 2,
    w: 5,
    high: 1,
    style: 'painted',
    bg: 0x1d3f6a,
    color: 0xffffff,
  });
}
