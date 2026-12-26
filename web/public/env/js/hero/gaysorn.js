// Gaysorn, from the Ratchaprasong corner north to the canal. Every tower and large building is made by hand in js/hero/gaysorn/;
// outlines, heights and roofs are measured from the two slanted photographs in plan/.
import hotel from './gaysorn/hotel.js';
import tower from './gaysorn/tower.js';
import village from './gaysorn/village.js';
import president from './gaysorn/president.js';
import arnoma from './gaysorn/arnoma.js';
import bigc from './gaysorn/bigc.js';
import holiday from './gaysorn/holiday.js';
import north from './gaysorn/north.js';
import ground from './gaysorn/ground.js';
import foot from './gaysorn/foot.js';
import night from './gaysorn/night.js';
export default function* (k) {
  // white sheet metal for lids, sheds and lift houses all over the block
  k.style({ name: 'ic-white', from: 'blank-metal', wall: 0xe9e8e2, joint: [3, 1.2], dirt: 0.2 });
  // weathered boards, dark planting beds, pale stone: the decks people use up there
  k.style({ name: 'gy-deck', from: 'roof-deck', wall: 0x8f8678, dirt: 0.5 });
  k.style({ name: 'gy-bed', from: 'lawn', wall: 0x2b3422 });
  // flat roofs: grey felt in long sheets over a six-metre grid of joints, clean enough that the plant reads against it
  k.style({ name: 'gy-roof', from: 'roof-membrane', wall: 0x9c9d99, joint: [6, 6], gap: 0.06, dirt: 0.25 });
  k.style({ name: 'gy-roof-pale', from: 'gy-roof', wall: 0xb9b9b3, dirt: 0.2 });
  k.style({ name: 'gy-lawn', from: 'lawn', wall: 0x43552c });
  k.style({ name: 'gy-stone', from: 'roof-white', wall: 0xcfcabf, dirt: 0.4 });
  for (const build of [tower, hotel, village, president, arnoma, bigc, holiday, north, ground, foot, night]) {
    build(k);
    yield;
  }
  // the small ones: heights from the photographs
  k.autoRest({
    292: { h: 14 },
    460: { h: 13.5 },
    461: { h: 7.5 },
    634: { h: 9.5 },
    586: { h: 9 },
    // sheds and shafts beside the hotels
    1030: { h: 6.5 },
    1194: { h: 7.5 },
    1399: { h: 5 },
    1400: { h: 9 },
    1469: { h: 3.4 },
  });
}
