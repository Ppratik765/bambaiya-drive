// Facades round Asok junction. Every entry is a kit style (js/hero/README.md); `far` is the colour it has from kilometres away.
import { M } from '../../build.js';
const none = [0, 0, 0],
  flush = { corner: 0, crown: 0, street: 'none', ground: 0 };
/* prettier-ignore */
const LIST = {
  // ---- Terminal 21 and its hotel ----
  'aq-hall': { from: 'mall-glass', ...flush, bay: 3, floor: 5.6, sill: .04, head: .55, side: .05, slab: [.5, .3], fins: none, glass: 0x5b6d74, wall: 0x9aa3a6, trim: 0xf2f2ee, shine: .1, night: 'all', room: 'shop', roomBays: 2, depth: 9, lit: 1.5, warm: .72, curtain: 0, p: 0, far: 0x9aabb0, ribbon: 1 },
  'aq-front': { from: 'mall-glass', ...flush, bay: 1.5, floor: 5.6, sill: .04, head: .35, side: .02, slab: [.42, .5], fins: [2, .12, .35], glass: 0x445a63, wall: 0x76848a, trim: 0xf2f2ee, shine: .24, night: 'all', room: 'lobby', roomBays: 4, depth: 12, lit: 1.35, warm: .8, curtain: 0, p: 0, far: 0x90a2a8, ribbon: 1 },
  'aq-east': { from: 'mall-glass', bay: 4.2, floor: 5.6, sill: .5, head: 1.1, side: .5, slab: [.5, .25], fins: [2, .5, .5], glass: 0x3c4f57, wall: 0xd9dcda, trim: 0xf0f0ec, shine: .22, spandrel: 'wall', street: 'shop', ground: 6, streetBay: 5, night: 'shop', lit: 1.1, warm: .75, far: 0xb7bfc0 },
  'aq-panel': { from: 'mall-panels', wall: 0xe4e5e1, trim: 0xb0b5b6, joint: [6, 2.8], dirt: .35, far: 0xd4d5d1, plain: 1 },
  'aq-hotel': { from: 'hotel-glass', ...flush, bay: 1.5, floor: 3.45, sill: .3, head: .12, side: .02, recess: .04, glass: 0x24323a, wall: 0x3a464d, trim: 0xe9ebe9, shine: .34, slab: [.34, .34], fins: none, night: 'hotel', lit: 1.05, warm: .92, far: 0x54636b },
  'aq-tip': { from: 'hotel-glass', ...flush, bay: 1, floor: 3.45, sill: .3, head: .12, side: .02, recess: .04, glass: 0x2c3c45, wall: 0x46535a, trim: 0xf2f3f0, shine: .3, slab: [.5, .55], fins: [1, .16, .5], night: 'hotel', lit: 1.1, warm: .9, far: 0x8b979c },
  // ---- Exchange Tower: grey stone with small square windows, fine-lined glass to north and south ----
  'aq-ex-stone': { from: 'office-stone', ...flush, bay: 2.55, floor: 4.02, side: .5, sill: 1.1, head: .95, recess: .28, mat: 'stone', wall: 0xb3ada1, trim: 0x8b8a84, glass: 0x1e3a48, shine: .34, joint: [1.27, 1.34], gap: .02, panes: [1, 1], slab: [.18, .05], fins: [2, .5, .14], lit: 1.05, night: 'office', far: 0x9b968c },
  'aq-ex-glass': { from: 'office-blue', ...flush, bay: 1.35, floor: 4.02, sill: .95, side: .02, head: .1, glass: 0x24465a, wall: 0x47616e, trim: 0xb9c2c5, shine: .4, slab: [.2, .1], fins: [1, .07, .16], lit: 1.1, far: 0x486676 },
  'aq-ex-crown': { from: 'aq-ex-glass', floor: 4.6, sill: .4, glass: 0x3a5a68, trim: 0xe8e6de, night: 'all', room: 'lobby', roomBays: 5, lit: 1.35, warm: .85, slab: [.4, .2], far: 0x6a828c, ribbon: 1 },
  'aq-ex-base': { from: 'office-stone', corner: .6, crown: 1.4, bay: 5.1, floor: 5.6, side: .7, sill: .6, head: .8, recess: .5, mat: 'stone', wall: 0xc3bcae, glass: 0x27414c, trim: 0x8f8d86, panes: [3, 1], street: 'lobby', ground: 7, streetBay: 5.1, night: 'shop', lit: 1.2, far: 0xaea89b },
  // ---- Interchange 21 ----
  'aq-ic-grid': { from: 'office-dark', ...flush, bay: 1.5, floor: 4.1, sill: .55, head: .1, side: .02, glass: 0x1f3440, wall: 0x35474f, trim: 0xd9dedf, shine: .38, slab: [.3, .22], fins: [2, .08, .14], lit: 1.2, far: 0x3e505a },
  'aq-ic-pod': { from: 'office-bands', ...flush, bay: 2, floor: 4.6, sill: 1.35, head: .25, side: .04, mat: 'tile', wall: 0xe6e6e0, trim: 0xb7bcbd, glass: 0x2b4450, shine: .28, slab: [.45, .7], joint: [2, 1.2], street: 'lobby', ground: 6.4, streetBay: 6, night: 'shop', room: 'office', lit: 1.25, warm: .8, far: 0xc3c6c3 },
  'aq-ic-veil': { from: 'office-dark', ...flush, bay: 2.2, floor: 4.3, sill: .3, head: .15, side: .03, glass: 0x1b2c36, wall: 0x2c3c44, trim: 0xb9c2c5, shine: .4, slab: [.22, .1], fins: [1, .08, .3], night: 'all', room: 'office', roomBays: 4, lit: 1.15, warm: .8, far: 0x3c4c55, ribbon: 1 },
  'aq-ic-park': { from: 'carpark', wall: 0xc9c7bf, lit: .8, warm: .3, far: 0xaaa89f },
  'aq-cont': { from: 'condo-glass', ...flush, bay: 3, floor: 3.4, side: .12, sill: .08, head: .3, recess: .4, panes: [2, 1], mat: 'metal', wall: 0x2e3337, trim: 0x8f8a80, glass: 0x26343c, shine: .3, slab: [.32, .7], balcony: .7, rail: 'glass', relief: { ac: 0, laundry: 0 }, lit: .95, far: 0x4a545a },
  'aq-citi': { from: 'hotel-grid', ...flush, bay: 3, floor: 3.25, side: .85, sill: .7, head: .55, recess: .3, panes: [2, 1], mat: 'plaster', wall: 0xe6e0d2, trim: 0x9c958a, glass: 0x34444a, slab: [.18, .12], fins: [1, .4, .3], lit: 1, far: 0xc9c3b6 },
  // ---- the Westin, Robinson, Sheraton Grande, Times Square ----
  'aq-westin': { from: 'hotel-grid', ...flush, bay: 3.6, floor: 3.3, side: .2, sill: 1.15, head: .3, recess: .35, panes: [3, 1], mat: 'tile', wall: 0xe9e2d3, trim: 0xf6f1e6, glass: 0x35434a, shine: .2, slab: [.55, .3], fins: none, joint: [1.2, .6], night: 'hotel', lit: 1.05, warm: .95, far: 0xcfc9bb },
  'aq-westin-end': { from: 'blank-plaster', mat: 'tile', wall: 0xe9e2d3, joint: [2.4, 1.65], dirt: .4, far: 0xd8d2c4, plain: 1 },
  'aq-robin': { from: 'mall-panels', wall: 0xd9d2c4, trim: 0xa8a297, joint: [3, 1.5], far: 0xc2bcaf },
  'aq-sheraton': { from: 'hotel-grid', ...flush, bay: 2.35, floor: 3.35, side: .55, sill: .95, head: .5, recess: .3, panes: [1, 1], mat: 'plaster', wall: 0xe9e4d6, trim: 0xcfc7b4, glass: 0x2e3b40, slab: none.slice(0, 2), joint: [2.35, 3.35], gap: .03, night: 'hotel', lit: 1, warm: .95, far: 0xcdc8ba },
  'aq-blank': { from: 'blank-plaster', wall: 0xe9e4d6, joint: [4.7, 3.35], far: 0xd6d1c4, plain: 1 },
  'aq-times': { from: 'office-stone', ...flush, bay: 3, floor: 3.7, side: .45, sill: 1, head: .35, mat: 'tile', wall: 0xd6cdbd, glass: 0x23424e, trim: 0x99938a, shine: .32, joint: [1.5, .9], lit: 1.05, far: 0xb3ac9e },
  'aq-times-pod': { from: 'office-blue', corner: .4, crown: 1.6, bay: 1.6, floor: 4.2, glass: 0x234a58, wall: 0x4a6a76, trim: 0xd2d8d6, shine: .34, slab: [.3, .2], street: 'shop', ground: 6, streetBay: 5, night: 'shop', lit: 1.15, far: 0x5d7a84 },
  'aq-solaria': { from: 'hotel-grid', ...flush, bay: 2.6, floor: 3.35, side: .3, sill: .5, head: .4, recess: .25, panes: [2, 1], mat: 'tile', wall: 0xd9d2c4, trim: 0x6d6257, glass: 0x33424a, slab: [.24, .16], pattern: 'widths', street: 'lobby', ground: 5.5, lit: 1, far: 0xb1aba0 },
  // ---- east side ----
  'aq-jasmine': { from: 'hotel-grid', ...flush, bay: 3.05, floor: 3.3, side: .75, sill: .8, head: .35, recess: .35, panes: [2, 1], mat: 'plaster', wall: 0xf0ece2, trim: 0xdcd6c8, glass: 0x232c31, slab: none.slice(0, 2), fins: [3, .9, .5], lit: 1.05, warm: .94, far: 0xd2cdc2 },
  'aq-edge': { from: 'condo-white', ...flush, bay: 2.4, floor: 3.15, side: .6, sill: .7, head: .4, recess: .4, panes: [1, 1], mat: 'plaster', wall: 0xf2efe7, trim: 0xd6d2c6, glass: 0x222b30, slab: [.12, .06], relief: { ac: .1, laundry: 0 }, lit: .95, far: 0xd6d3ca },
  'aq-glas': { from: 'office-bands', ...flush, bay: 1.6, floor: 3.75, sill: 1.1, head: .2, side: .03, mat: 'tile', wall: 0xecebe6, glass: 0x1d2f38, trim: 0x9aa2a4, shine: .34, slab: [.3, .4], street: 'shop', ground: 5.5, lit: 1.15, far: 0xa9b0b2 },
  'aq-radi': { from: 'hotel-glass', ...flush, bay: 1.7, floor: 3.4, glass: 0x2a4a5c, wall: 0x4c6876, trim: 0xe4e6e2, shine: .34, slab: [.3, .16], fins: [3, .3, .25], lit: 1.05, far: 0x5a7380 },
  // ---- the towers along Asok Montri Road ----
  'aq-ashton': { from: 'condo-glass', ...flush, bay: 3.1, floor: 3.35, side: .1, sill: .05, head: .3, recess: .35, panes: [2, 1], mat: 'metal', wall: 0x23282c, trim: 0xd8d6cc, glass: 0x24303a, shine: .34, slab: [.2, .45], balcony: .45, rail: 'glass', fins: [2, .22, .5], relief: { ac: 0, laundry: 0 }, lit: 1, warm: .92, far: 0x465158 },
  'aq-hilton': { from: 'hotel-glass', ...flush, bay: 1.6, floor: 3.5, glass: 0x33454e, wall: 0x596a72, trim: 0xf4f4ef, shine: .28, slab: [.6, .7], fins: none, lit: 1.15, warm: .95, far: 0xa9b2b3 },
  'aq-sail': { from: 'blank-metal', wall: 0xf2f2ec, joint: [2, 3.5], dirt: .15, far: 0xdadad4, plain: 1 },
  'aq-celes': { from: 'condo-glass', ...flush, bay: 3.2, floor: 3.35, wall: 0x3b3a38, trim: 0xb8a78a, glass: 0x27343a, shine: .28, slab: [.3, .8], balcony: .8, rail: 'glass', fins: [2, .3, .8], relief: { ac: 0, laundry: 0 }, lit: 1, far: 0x55585a },
  'aq-ribs': { from: 'condo-balcony', ...flush, bay: 3.4, floor: 3.15, wall: 0xe4dfd2, trim: 0xf4f0e6, glass: 0x35434a, slab: [.24, .9], balcony: .9, rail: 'bars', fins: [2, .5, 1], relief: { ac: .35, laundry: .1 }, lit: .95, far: 0xbdb8ac },
  'aq-white': { from: 'condo-white', bay: 3.2, floor: 3.1, wall: 0xe8e4da, far: 0xcdc9be },
  'aq-cream': { from: 'condo-balcony', bay: 3.6, floor: 3.1, wall: 0xdccfb6, trim: 0xb8a98c, far: 0xc0b69f },
  'aq-dark': { from: 'condo-glass', bay: 3.2, floor: 3.3, wall: 0x34393c, trim: 0xc9c5ba, slab: [.3, .6], pattern: 'alternate', far: 0x4d565b },
  'aq-blue': { from: 'office-blue', corner: .3, crown: 3, bay: 1.5, floor: 3.8, lit: 1.1, far: 0x44616f },
  'aq-bands': { from: 'office-bands', corner: .3, crown: 2, bay: 1.6, floor: 3.7, wall: 0xd8d3c7, lit: 1.1, far: 0xb4b0a5 },
  'aq-grid': { from: 'hotel-grid', bay: 3.4, floor: 3.3, wall: 0xdcd4c4, lit: 1, far: 0xb9b2a4 },
  'aq-pod': { from: 'mall-glass', bay: 4, floor: 4.6, wall: 0xc8c5bc, street: 'lobby', ground: 5.5, lit: 1.15, far: 0xa5a7a4 },
  // ---- the station ----
  'aq-bts': { from: 'mall-glass', ...flush, bay: 2.5, floor: 4.4, sill: .95, head: .5, side: .05, slab: none.slice(0, 2), fins: [1, .09, .1], mat: 'metal', glass: 0x6d7d82, wall: 0xd6d8d4, trim: 0x8d9698, shine: .08, night: 'all', room: 'lobby', roomBays: 6, depth: 10, lit: 1.25, warm: .45, curtain: 0, p: 0, far: 0xa0a6a6, ribbon: 1 },
  'aq-louvre': { from: 'plant-louvre', far: 0x9a9c97, plain: 1 },
  // ---- Soi Cowboy, Korean Town and the rows ----
  'aq-bar': { from: 'sh-paint', bay: 1.9, floor: 3.4, wall: 0x6e5a60, trim: 0x2e2630, glass: 0x1a1820, night: 'flat', lit: .5, street: 'none', ground: 0, far: 0x7c6c70 },
  'aq-row': { from: 'sh-balcony', bay: 2.1, floor: 3.4, wall: 0xcfc4b2, street: 'mixed', ground: 4, streetBay: 4.2, far: 0xb6ac9c },
  'aq-kor': { from: 'sh-solid', bay: 2.4, floor: 3.6, wall: 0xd8cfc2, trim: 0x8a4a3c, street: 'shop', ground: 4.2, streetBay: 4.8, lit: 1.1, far: 0xb9b1a5 },
};
const glassy = (n) => {
  const s = LIST[n];
  if (!s) return /office-(dark|blue|green|fins)|-glass/.test(n);
  return s.mat ? s.mat === 'glass' : glassy(s.from);
};
const trimOf = (n) => LIST[n]?.trim ?? (LIST[n] ? trimOf(LIST[n].from) : 0xb8bfc0),
  mix = (a, b, k) => [16, 8, 0].reduce((c, s) => c + (Math.round(((a >> s) & 255) * (1 - k) + ((b >> s) & 255) * k) << s), 0);
// From afar the frames of a glass tower outweigh its mirror (see silom/styles.js). `ribbon`: rooms that all light up after dark.
export const LOOK = Object.fromEntries(
  Object.entries(LIST).map(([n, s]) => [
    n,
    glassy(n)
      ? [mix(s.far, trimOf(n), 0.45), s.ribbon ? M.lamp : M.glass]
      : [s.far, s.plain ? M.white : s.ribbon ? M.lamp : M.rooms],
  ]),
);
export function styles(k) {
  for (const [name, { far, plain, ribbon, ...s }] of Object.entries(LIST)) {
    const [high, out] = s.slab || k.sys.styles.get(s.from).slab;
    // ledges of a few centimetres are drawn by the shader alone
    if (out < 0.15) s.slab = [high, Math.min(out, 0.02)];
    k.style({ name, ...s });
  }
  k.style({ name: 'aq-court', from: 'roof-green', wall: 0x8d948a });
  k.style({ name: 'aq-court2', from: 'roof-green', wall: 0x57565f });
  k.style({ name: 'aq-lawn', from: 'lawn', wall: 0x56692f });
  k.style({ name: 'aq-deck', from: 'roof-deck', wall: 0x8a7560 });
  k.style({ name: 'aq-pool', from: 'pool', wall: 0x3a8a96 });
  k.style({ name: 'aq-pave', from: 'paving', wall: 0xb4aea2, joint: [0.9, 0.45] });
  k.style({ name: 'aq-dark-pave', from: 'paving', wall: 0x5c5a58, joint: [0.6, 0.6] });
  k.style({ name: 'aq-floor', from: 'paving', wall: 0xa9a79f, joint: [0.6, 0.6] });
}
