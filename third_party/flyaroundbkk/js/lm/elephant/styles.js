// Facades of the site. Every entry is a kit style (js/hero/README.md); `far` is its colour from kilometres away, `plain` a wall without windows.
import { M } from '../../build.js';
const none = [0, 0, 0],
  flush = { corner: 0, crown: 0, street: 'none', ground: 0 };
export const PALE = 0xd3ccbd, // the grey concrete of the legs and the back, warmed by thirty years of sun
  YELLOW = 0xd69a2c,
  EAR = 0x755747;
/* prettier-ignore */
const LIST = {
  // ---- the elephant: one window to a bay, three metres by three, from the car park to the roof ----
  'el-leg': { from: 'hotel-grid', ...flush, bay: 3, floor: 3.125, side: .56, sill: .82, head: .5, recess: .42, panes: [2, 1], frame: .07, mat: 'plaster', wall: PALE, trim: 0xb5ad9f, glass: 0x2a3a43, shine: .16, slab: [.34, .2], fins: [1, .4, .2], joint: [0, 0], dirt: .55, vary: .22, night: 'office', room: 'office', lit: .82, warm: .45, curtain: .45, relief: { ac: .05, canopy: 0 }, far: 0xc9c2b3 },
  'el-home': { from: 'el-leg', side: .42, sill: .5, head: .45, panes: [3, 1], night: 'flat', room: 'flat', lit: .95, warm: .8, curtain: .6, relief: { ac: .16, plants: .1, laundry: .03, canopy: 0 }, far: 0xc9c2b3 },
  'el-back': { from: 'el-home', crown: 1.25, sill: .36, side: .4, recess: .5, panes: [3, 1], far: 0xcdc6b7 },
  'el-gap': { from: 'el-leg', bay: 3.1, side: .7, dirt: .7, far: 0xbdb6a8 },
  'el-well': { from: 'el-home', bay: 2.7, side: .3, sill: .3, wall: 0xe0dacc, trim: 0x8d9290, relief: { ac: .1, canopy: 0 }, far: 0xb9b2a4 },
  'el-trunk': { from: 'el-leg', bay: 6.4, floor: 3.125, side: 1.15, sill: 1.05, head: .85, recess: .5, panes: [4, 1], wall: YELLOW, trim: 0x8c6a26, glass: 0x252c30, slab: [.62, .34], fins: none, joint: [1.5, 0], gap: .02, dirt: .45, vary: .1, lit: 1, warm: .8, night: 'all', room: 'lobby', far: 0xd29a34 },
  'el-front': { from: 'el-leg', bay: 3.05, wall: 0xd9b468, trim: 0xa98a4a, far: 0xd0ae68 },
  'el-tail': { from: 'el-trunk', bay: 4.4, side: 1.2, slab: [.5, .24], far: 0xd29a34 },
  'el-tusk': { from: 'office-blue', ...flush, bay: 1.55, floor: 2.6, side: .05, sill: .62, head: .22, recess: .08, panes: [1, 1], mat: 'metal', spandrel: 'wall', wall: 0xf1efe8, trim: 0xe9e8e2, glass: 0x86a9b4, shine: .3, slab: [.3, .16], fins: [1, .08, .12], joint: [1.55, 0], night: 'all', room: 'office', lit: 1.25, warm: .5, dirt: .12, vary: .06, relief: { ac: 0, canopy: 0 }, far: 0xe6e8e6 },
  'el-smoke': { from: 'office-dark', ...flush, bay: 1.75, floor: 3.125, side: .06, sill: .35, head: .14, recess: .1, panes: [1, 1], glass: 0x2b221b, wall: 0x9a7430, trim: 0x4a3a28, mat: 'metal', shine: .34, slab: [0, 0], fins: none, night: 'flat', room: 'flat', lit: 1.1, warm: .8, dirt: .2, relief: { ac: 0, canopy: 0 }, far: 0x4a3f33 },
  'el-ear': { from: 'el-home', night: 'all', room: 'lobby', roomBays: 3, depth: 8, curtain: 0, warm: .85, bay: 2.3, side: .12, sill: .1, head: .35, recess: .1, wall: 0x7c6d62, slab: [0, 0], fins: none, lit: 1.3, relief: { ac: 0, plants: 0, laundry: 0, canopy: 0 }, far: 0x57504a },
  'el-park': { from: 'carpark', ...flush, bay: 6.1, floor: 3.1, side: .24, sill: .95, head: .3, recess: .7, wall: 0xc3bcae, trim: 0xa39c8e, slab: [.34, .42], fins: [1, .5, .5], dirt: .8, lit: .62, warm: .3, relief: { plants: .25, ac: 0, canopy: 0, drain: .3 }, far: 0xa9a294 },
  'el-shops': { from: 'mall-glass', ...flush, bay: 6.1, floor: 5.2, street: 'shop', ground: 5.2, streetBay: 6.1, mat: 'plaster', wall: 0xc9c2b4, spandrel: 'wall', fins: none, slab: [.4, 1.5], relief: { canopy: 0 }, far: 0x9c958a },
  'el-hall': { from: 'mall-glass', ...flush, bay: 3, floor: 4.75, side: .12, sill: .3, head: .5, mat: 'plaster', spandrel: 'wall', wall: 0xd3ccbd, trim: 0x7c8286, glass: 0x35505a, shine: .2, slab: [.7, .5], fins: [1, .3, .4], street: 'lobby', ground: 5, streetBay: 6, night: 'all', room: 'lobby', lit: 1, warm: .8, dirt: .35, relief: { canopy: 0 }, far: 0xb3ab9c },
  'el-house': { from: 'house', bay: 2.6, floor: 3, side: .3, sill: .2, head: .4, wall: 0xe9e2d2, trim: 0x5a4030, lit: 1.1, far: 0xd8d0c0 },
  'el-blank': { from: 'blank-plaster', wall: PALE, dirt: .7, far: 0xc9c2b3, plain: 1 },
  'el-yellow': { from: 'blank-plaster', wall: YELLOW, joint: [3, 3.125], gap: .03, dirt: .5, far: 0xd29a34, plain: 1 },
  // ---- the neighbours ----
  'rt-dark': { from: 'office-dark', ...flush, bay: 1.5, floor: 4.1, sill: .5, head: .1, glass: 0x16262e, wall: 0x1c2a31, trim: 0x55646b, shine: .42, slab: [.12, .06], fins: [2, .09, .22], night: 'office', lit: 1.05, dirt: .08, far: 0x3c4d56, glassy: 1 },
  'rt-dark-foot': { from: 'rt-dark', floor: 4.6, bay: 3, sill: .3, fins: [1, .2, .5], room: 'shop', night: 'all', street: 'lobby', ground: 7, streetBay: 6, lit: 1, warm: .6, far: 0x46565e, glassy: 1 },
  'rt-band': { from: 'rt-dark', floor: 4.8, sill: .3, spandrel: 'louvre', louvres: [9, .06, .16], night: 'dark', trim: 0x9aa6aa, far: 0x7d898d },
  'kb-white': { from: 'condo-balcony', ...flush, bay: 3.3, floor: 3.05, wall: 0xe4e4df, trim: 0x5b6468, glass: 0x33454d, rail: 'glass', slab: [.24, 1.05], balcony: 1.05, dirt: .22, lit: .95, relief: { ac: .5, plants: .3, laundry: .12, canopy: 0 }, far: 0xcfd0cb },
  'kb-dark': { from: 'condo-glass', ...flush, bay: 1.65, floor: 3.05, wall: 0x343d43, glass: 0x24353d, trim: 0x8b959a, slab: [.24, .16], lit: .9, far: 0x59656b },
  'kb-foot': { from: 'carpark', ...flush, bay: 5.5, floor: 3, wall: 0xcfd0ca, louvres: [6, .08, .2], street: 'lobby', ground: 5, streetBay: 5.5, dirt: .3, far: 0xb4b6b0 },
  'pp-body': { from: 'office-stone', ...flush, bay: 3.05, floor: 3.85, side: .5, sill: 1.15, head: .5, recess: .3, panes: [2, 1], mat: 'stone', wall: 0xcabfb0, trim: 0x90867a, glass: 0x2c4350, shine: .26, slab: [.3, .1], fins: none, joint: [1.5, .95], night: 'office', lit: .95, dirt: .35, far: 0xbdb3a6 },
  'pp-glass': { from: 'office-blue', ...flush, bay: 1.5, floor: 3.85, glass: 0x2a5364, wall: 0x3d626f, trim: 0xa9b7bb, shine: .36, lit: 1, far: 0x55737e, glassy: 1 },
  'pp-crown': { from: 'crown-screen', wall: 0xbfb5a7, trim: 0xb4aa9c, far: 0xaaa092 },
  'pp-foot': { from: 'office-stone', ...flush, bay: 6, floor: 4.6, side: .5, sill: .7, wall: 0xc2b7a8, glass: 0x2b424c, street: 'arcade', ground: 6, streetBay: 6, lit: .9, dirt: .4, far: 0xaba194 },
  'fl-white': { from: 'block-balcony', bay: 3.4, floor: 3, wall: 0xe2ded2, dirt: .75, relief: { ac: .7, laundry: .4, plants: .3, drain: .6, canopy: 0 }, street: 'mixed', ground: 3.6, far: 0xc9c5ba },
  'fl-side': { from: 'sh-back', bay: 3.2, floor: 3, wall: 0xd2ccbe, relief: { ac: .5, drain: .8, laundry: .05 }, far: 0xb9b3a6 },
  'lo-shop': { from: 'sh-paint', bay: 3.6, floor: 3.6, wall: 0xd8d4c8, street: 'shop', ground: 3.5, far: 0xb5b0a4 },
  'st-side': { from: 'blank-concrete', wall: 0xb8b5ac, joint: [3, 1.3], dirt: .6, far: 0xa5a29a, plain: 1 },
};
// colour and material of the prisms: rooms (a grid of windows that light up), glass or plain wall
export const LOOK = Object.fromEntries(
  Object.entries(LIST).map(([n, s]) => [n, [s.far, s.plain ? M.white : s.glassy ? M.glass : M.rooms]]),
);
export function styles(k) {
  for (const [name, { far, plain, glassy, ...s }] of Object.entries(LIST)) k.style({ name, ...s });
  k.style({ name: 'el-stone', from: 'paving', wall: 0xb9b0a0, joint: [1.2, 0.6], dirt: 0.4 });
  k.style({ name: 'el-tile', from: 'paving', wall: 0xa8a59c, joint: [0.6, 0.6], gap: 0.012, dirt: 0.45 });
  k.style({ name: 'el-tar', from: 'paving', wall: 0x4a4b4b, joint: [0, 0], dirt: 0.6 });
  k.style({ name: 'el-slab', from: 'paving', wall: 0xa6a093, joint: [4, 4], gap: 0.04, dirt: 0.8 });
  k.style({ name: 'el-lawn', from: 'lawn', wall: 0x4c6a2c });
  k.style({ name: 'el-scrub', from: 'lawn', wall: 0x5f5f34 });
  k.style({ name: 'el-soil', from: 'roof-screed', wall: 0x80664e, dirt: 0.9 });
  k.style({ name: 'el-rubble', from: 'roof-gravel', wall: 0x9d9486, dirt: 0.8 });
  k.style({ name: 'el-puddle', from: 'pool', wall: 0x4a4438 });
  k.style({ name: 'el-tiles', from: 'roof-sheet', wall: 0xb8582a, dirt: 0.4 });
}
