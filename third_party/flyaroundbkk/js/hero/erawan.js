// South of the Ratchaprasong crossing: the shrine at the corner, the Grand Hyatt with its white bays, Amarin, Maneeya, the Renaissance,
// the petals of Magnolias, the two Centre Point towers, the Anantara round its courts and the lanes behind them.
// Outlines from plan/erawan.json, shapes and heights from the two slanted views in plan/erawan-raw.jpg.
import magnolias from './erawan/magnolias.js';
import hyatt from './erawan/hyatt.js';
import shrine from './erawan/shrine.js';
import { amarin, maneeya } from './erawan/amarin.js';
import renaissance from './erawan/renaissance.js';
import { ratchadamri, prestige } from './erawan/centrepoint.js';
import { hansar, courts, courtyard, annex, residence, drum, terrace } from './erawan/lanes.js';
import anantara from './erawan/anantara.js';
import grounds from './erawan/grounds.js';
export default function* (k) {
  // the old rain trees of this quarter are duller and deeper than the kit's roof planting
  const { tree, shrub } = k,
    dull = (c) => {
      const f = (s) => (c >> s) & 255,
        m = (f(16) + f(8) + f(0)) / 3,
        g = (s) => Math.round((f(s) * 0.55 + m * 0.45) * 0.74);
      return (g(16) << 16) | (g(8) << 8) | g(0);
    };
  k.tree = (x, y, h, H = 6, c = [0x4a7a30, 0x3a6528, 0x6a7a3a, 0x557f45][k.made % 4]) => tree.call(k, x, y, h, H, dull(c));
  k.shrub = (x, y, h, s = 1, c = [0x4a7a30, 0x3a6528, 0x6a8a3a, 0x557f45][k.made % 4]) => shrub.call(k, x, y, h, s, dull(c));
  k.style({ name: 'er-pool', from: 'pool', wall: 0x1c7788 });
  k.style({ name: 'er-deck', from: 'roof-deck', wall: 0x75675a, dirt: 0.3 });
  k.style({ name: 'er-lawn', from: 'lawn', wall: 0x47552f });
  k.style({ name: 'er-roof-lawn', from: 'lawn', wall: 0x2f3a22 });
  for (const f of [
    magnolias,
    hyatt,
    shrine,
    amarin,
    renaissance,
    ratchadamri,
    prestige,
    maneeya,
    hansar,
    anantara,
    courts,
    courtyard,
    annex,
    residence,
    drum,
    terrace,
    grounds,
  ]) {
    // prettier-ignore
    f(k);
    yield;
  }
  k.autoRest({ 452: { h: 12 }, 870: { h: 11 } });
}
