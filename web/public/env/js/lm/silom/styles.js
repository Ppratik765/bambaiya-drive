// Facades of the skyline. Every entry is a kit style (js/hero/README.md); `far` is the colour it has from kilometres away.
import { M } from '../../build.js';
const none = [0, 0, 0],
  flush = { corner: 0, crown: 0, street: 'none', ground: 0 };
/* prettier-ignore */
const LIST = {
  // ---- MahaNakhon: one bay is one cell of its grid, one floor one storey ----
  'mn-skin': { from: 'office-dark', ...flush, bay: 1.8186, floor: 4, side: .02, sill: .42, head: .1, recess: .03, frame: .035, mullion: 0, wall: 0x5d707b, trim: 0xb9c3c8, glass: 0x3b5564, shine: .36, slab: [.16, .05], fins: none, night: 'hotel', room: 'office', roomBays: 3, warm: .84, lit: .8, curtain: .34, dirt: .03, vary: .5, top: 'plain', relief: { canopy: 0 }, far: 0x55707f },
  'mn-pixel': { from: 'mn-skin', sill: .06, head: .3, recess: .1, glass: 0x4a5e68, shine: .15, slab: [.42, .1], trim: 0xe4e8e8, wall: 0x8d999e, lit: 1.5, warm: .9, curtain: .16, room: 'hotel', night: 'hotel', far: 0x6d8390, ribbon: 1 },
  'mn-skin-hi': { from: 'mn-skin', floor: 4.4, far: 0x55707f },
  'mn-pixel-hi': { from: 'mn-pixel', floor: 4.4, far: 0x6d8390 },
  'mn-top': { from: 'mn-skin', floor: 4.4, night: 'all', room: 'lobby', roomBays: 6, lit: 1.5, warm: .95, far: 0x55707f },
  'mn-lobby': { from: 'mall-glass', ...flush, bay: 1.8186, floor: 4.85, sill: .05, head: .4, side: .02, slab: [.5, .5], fins: none, glass: 0x5b6a6e, wall: 0x737f84, trim: 0xe6e8e6, shine: .12, night: 'all', room: 'lobby', roomBays: 5, depth: 10, lit: 1.5, warm: .9, curtain: 0, p: 0, far: 0x7a8c94 },
  'mn-screen': { from: 'crown-screen', bay: 1.8186, floor: 2.93, trim: 0xc8d0d2, wall: 0x8b979c, far: 0x7c8e98 },
  // ---- State Tower ----
  'st-body': { from: 'hotel-grid', ...flush, bay: 3.95, floor: 3.36, side: .72, sill: .18, head: .55, recess: .5, round: .5, mat: 'plaster', wall: 0xd8c8a8, trim: 0xf3e8d2, glass: 0x37444a, shine: .12, panes: [2, 1], slab: [.3, .5], fins: [1, .5, .22], joint: [0, 0], dirt: .5, night: 'hotel', room: 'hotel', lit: .85, far: 0xd8cbb2 },
  'st-frieze': { from: 'st-body', floor: 6, side: 1.05, sill: .9, head: 1.1, round: .95, recess: .7, slab: [.6, .8], fins: [1, .7, .3], lit: 1.3, far: 0xdccfb8 },
  'st-hall': { from: 'st-body', bay: 3.95, floor: 13, side: .3, sill: 1.4, head: .5, round: 0, recess: .12, panes: [3, 4], slab: none.slice(0, 2), fins: none, glass: 0x4a4a44, night: 'all', room: 'lobby', roomBays: 3, depth: 9, warm: 1, lit: 1.15, far: 0xdccfb8 },
  'st-round': { from: 'st-body', bay: 2.65, floor: 3.4, side: .42, sill: .3, slab: [.3, .3], fins: [1, .34, .2], far: 0xdccfb4 },
  'st-podium': { from: 'st-frieze', floor: 5, sill: .8, head: .9, street: 'arcade', ground: 7, streetBay: 3.95, lit: 1, far: 0xcfc2a8 },
  'st-blank': { from: 'blank-plaster', wall: 0xe2d5bb, far: 0xd8cbb2 },
  // ---- the robot ----
  'rb-body': { from: 'blank-plaster', wall: 0xb9c6cd, joint: [3, 2.1], gap: .05, dirt: .25, vary: .03, far: 0xaab8c0, plain: 1 },
  'rb-glass': { from: 'office-blue', ...flush, bay: 1.5, floor: 3.9, sill: .5, glass: 0x2c5f86, wall: 0x2f5f80, trim: 0x9fb0b8, shine: .34, fins: [1, .07, .1], far: 0x3a6d92 },
  'rb-side': { from: 'office-bands', ...flush, bay: 3, floor: 3.9, sill: 1.5, head: .8, side: .5, mat: 'plaster', wall: 0xb9c6cd, trim: 0x8b979d, glass: 0x2c4a5e, joint: [3, 3.9], vary: .03, dirt: .25, recess: .3, far: 0xaab8c0 },
  // ---- Baiyoke Tower II ----
  'by-shaft': { from: 'hotel-grid', ...flush, bay: 2.2, floor: 3.35, side: .5, sill: .95, head: .5, recess: .22, panes: [1, 1], mat: 'plaster', wall: 0xe4dcc9, trim: 0xb8a98c, glass: 0x39434a, slab: none.slice(0, 2), joint: [2.2, 3.35], gap: .03, dirt: .4, night: 'hotel', lit: .85, far: 0xdcd4c2 },
  'by-gold': { from: 'hotel-glass', ...flush, bay: 1.55, floor: 3.35, side: .03, sill: .7, head: .1, recess: .06, wall: 0x5e4522, trim: 0x8f6c34, glass: 0x4e3a1a, shine: .4, slab: none.slice(0, 2), fins: [1, .07, .1], lit: 1.25, warm: .95, dirt: .1, far: 0x674d26 },
  'by-crown': { from: 'by-gold', floor: 5.4, sill: .3, glass: 0x5a4218, wall: 0x6b4f24, slab: [.3, .3], fins: [1, .1, .25], lit: 1.7, night: 'all', room: 'lobby', roomBays: 6, led: [0xffc878, 'slabs', 1, .5], far: 0x6b5128 },
  'by-ribs': { from: 'by-shaft', bay: 2.6, floor: 13, side: .85, sill: .8, head: .8, panes: [1, 4], recess: .7, far: 0xdcd4c2 },
  'by-base': { from: 'hotel-grid', ...flush, bay: 3.3, floor: 3.3, side: .75, sill: .9, head: .75, recess: .45, panes: [1, 1], mat: 'plaster', wall: 0xcfcac0, trim: 0x9a978f, glass: 0x23292c, night: 'office', lit: .5, dirt: .8, slab: none.slice(0, 2), joint: [3.3, 3.3], gap: .03, street: 'mixed', ground: 5, streetBay: 5, far: 0xc6c1b6 },
  'by-blank': { from: 'blank-plaster', wall: 0xcfcac0, joint: [3.3, 3.3], far: 0xc6c1b6, plain: 1 },
  'b1-body': { from: 'condo-slim', ...flush, bay: 3.2, floor: 3.4, side: .55, sill: .9, head: .5, recess: .35, panes: [2, 1], wall: 0xc4bcb0, trim: 0xa8a094, balcony: 0, rail: 'none', slab: [.26, .22], dirt: .7, relief: { ac: .3, laundry: 0 }, far: 0xb4aca0 },
  'b1-slots': { from: 'by-ribs', bay: 3.2, floor: 13, side: .6, wall: 0xc4bcb0, dirt: .6, far: 0xb4aca0 },
  // ---- Sathorn ----
  'em-glass': { from: 'office-blue', corner: .5, crown: 5, bay: 1.5, floor: 4, sill: 1.05, side: .03, glass: 0x24485c, wall: 0x54707e, trim: 0xb4c0c4, shine: .38, slab: [.3, .08], fins: [2, .1, .14], top: 'glass', glow: [0xcfe2ff, .5], far: 0x3f6072 },
  'em-stone': { from: 'office-stone', corner: .6, crown: 5, bay: 3, floor: 4, side: .5, sill: 1, head: .4, wall: 0xb6b8b4, glass: 0x24485c, trim: 0x8d9799, shine: .3, joint: [1.5, 1], far: 0x9aa4a6 },
  'em-podium': { from: 'office-stone', bay: 4.2, floor: 4.6, wall: 0xb6b2a8, glass: 0x2a3c46, ground: 6.5, street: 'lobby', far: 0xa8a69c },
  'sq-glass': { from: 'office-dark', ...flush, bay: 1.5, floor: 4.15, sill: .75, glass: 0x1c3646, wall: 0x2a4656, trim: 0x7f929c, shine: .42, slab: [.1, .05], fins: [1, .05, .1], lit: 1.05, far: 0x2f4c5c },
  'sq-shell': { from: 'sq-glass', sill: .45, glass: 0x34566a, wall: 0x4c6a7a, trim: 0xd6dee0, slab: [.36, .32], fins: [3, .1, .32], far: 0x55707e },
  'cy-white': { from: 'office-bands', corner: .5, crown: 2.4, bay: 1.6, floor: 3.75, sill: 1.35, head: .3, mat: 'tile', wall: 0xe4e2da, glass: 0x2a4a58, shine: .3, slab: [.2, .12], far: 0xd2d2ca },
  'cy-pier': { from: 'office-stone', corner: .3, crown: 2, bay: 3.2, floor: 3.75, side: .9, sill: .5, head: .4, wall: 0xe8e6de, glass: 0x2a4a58, trim: 0x9aa4a8, joint: [1.6, 1.25], far: 0xd8d6ce },
  'met-flat': { from: 'condo-glass', ...flush, bay: 4.7, floor: 3.29, side: .3, sill: .1, head: .35, recess: .25, panes: [4, 1], mat: 'tile', wall: 0xa89c8a, trim: 0xe0d8c8, spandrel: 'wall', glass: 0x3a4c50, shine: .24, slab: [.3, .3], joint: [.5, 1.1], relief: { ac: 0, laundry: 0 }, lit: .95, warm: .88, far: 0x8f8778 },
  'met-side': { from: 'met-flat', bay: 3.7, side: 1.15, recess: .3, panes: [2, 1], wall: 0xc9c0b0, slab: [.18, .1], far: 0xb3aa9a },
  'met-foot': { from: 'condo-glass', bay: 4.5, floor: 4.4, wall: 0x5c574e, trim: 0xb0a690, slab: [.4, .6], louvres: [6, .07, .3], ground: 6, street: 'lobby', far: 0x6c675c },
  'grid-white': { from: 'condo-white', bay: 3.3, floor: 3.2, wall: 0xe6e4dc, far: 0xd2d0c8 },
  'in-glass': { from: 'office-dark', ...flush, bay: 1.5, floor: 4.05, sill: .5, glass: 0x4c6b78, wall: 0x7e949c, trim: 0xe2e8ea, shine: .3, slab: [.4, .5], fins: [2, .08, .3], far: 0x7d929a },
  'in-core': { from: 'in-glass', glass: 0x1e3440, wall: 0x2c424e, trim: 0x64757c, slab: [.12, .06], fins: [1, .06, .16], far: 0x33495a },
  'wh-glass': { from: 'hotel-glass', bay: 1.8, floor: 3.4, corner: 0, crown: 2, glass: 0x26323a, wall: 0x37444c, trim: 0x8e9aa0, pattern: 'widths', slab: [.2, .1], fins: [2, .1, .2], shine: .36, led: [0x9fb8ff, 'corners', 1, .3], far: 0x3c4a54 },
  'sn-tile': { from: 'office-stone', bay: 3.3, floor: 3.8, wall: 0xc2a690, glass: 0x24404c, trim: 0x8a7a6c, shine: .26, side: .45, sill: .95, far: 0xa8917e },
  'th-bands': { from: 'office-bands', bay: 1.5, floor: 3.6, wall: 0xdcd6c8, sill: 1.25, glass: 0x2a3436, far: 0xc6c0b2 },
  'tr-glass': { from: 'office-green', bay: 1.6, floor: 3.9, glass: 0x2c5650, wall: 0x47706a, trim: 0xd8dcd6, slab: [.4, .2], far: 0x4c7068 },
  'as-dark': { from: 'office-dark', corner: .4, bay: 1.5, floor: 4, sill: .8, glass: 0x18303c, wall: 0x24404c, trim: 0xb8c2c4, fins: [3, .14, .3], shine: .4, far: 0x2c4452 },
  'ho-cream': { from: 'hotel-grid', bay: 3.8, floor: 3.4, wall: 0xdccfb6, glass: 0x34444a, slab: [.24, .3], far: 0xc8bca4 },
  'pl-classic': { from: 'condo-balcony', bay: 3.8, floor: 3.35, wall: 0xe3d8c2, trim: 0xb9a888, rail: 'solid', slab: [.26, .9], balcony: .9, far: 0xccc2ac },
  // ---- Silom ----
  'bb-piers': { from: 'office-stone', ...flush, bay: 2.1, floor: 3.6, side: .5, sill: .7, head: .2, recess: .75, mat: 'concrete', wall: 0xece8de, trim: 0x6c6a62, glass: 0x231f1c, shine: .22, spandrel: 'glass', fins: [1, .85, .6], slab: none.slice(0, 2), panes: [1, 1], joint: [0, 0], dirt: .4, far: 0xc6c1b4 },
  'bb-crown': { from: 'blank-concrete', wall: 0xece8de, joint: [2.1, 0], far: 0xd6d2c6, plain: 1 },
  'bb-base': { from: 'office-sun', bay: 4.2, floor: 4.4, wall: 0xe4dfd2, ground: 6.5, street: 'lobby', slab: [.5, 1], far: 0xcdc8ba },
  'cp-bands': { from: 'office-bands', corner: .8, crown: 4, bay: 1.6, floor: 3.72, sill: 1.3, wall: 0xcfc6b4, glass: 0x2c4654, shine: .28, slab: [.24, .14], far: 0xb4ada0 },
  'un-rose': { from: 'office-stone', crown: 3.5, bay: 3.2, floor: 3.75, side: .55, sill: .95, wall: 0xcbb09c, glass: 0x22485a, trim: 0x8f8a84, shine: .34, joint: [1.6, .95], far: 0xae9c8e },
  'un-glass': { from: 'office-blue', crown: 3.5, corner: 0, bay: 1.5, floor: 3.75, glass: 0x285268, wall: 0x3c6478, trim: 0xc0c8ca, shine: .4, slab: [.24, .1], far: 0x42687c },
  'jt-stone': { from: 'office-stone', corner: .4, crown: 3, bay: 3, floor: 3.65, side: .5, sill: .9, wall: 0xd8c8b4, glass: 0x26485a, trim: 0x9c948a, shine: .32, far: 0xb8ac9c },
  'jt-glass': { from: 'un-glass', floor: 3.65, crown: 3, far: 0x42687c },
  'ab-stone': { from: 'office-stone', corner: .4, crown: 2.5, bay: 3, floor: 4, side: .5, sill: .9, wall: 0xc4a48e, glass: 0x1f4a4c, trim: 0x877468, shine: .34, far: 0xa08a7c },
  'ab-glass': { from: 'office-green', corner: .2, crown: 2.5, bay: 1.5, floor: 4, glass: 0x22504e, wall: 0x356662, trim: 0xb8c4be, shine: .4, far: 0x3e6a66 },
  'uc-grid': { from: 'office-blue', corner: .3, crown: 3, bay: 1.6, floor: 3.95, glass: 0x2a5a62, wall: 0x4c7a80, trim: 0xdde2e0, shine: .36, slab: [.3, .14], fins: [4, .3, .16], far: 0x5a7e84 },
  'sc-stone': { from: 'office-stone', corner: .4, crown: 1.6, bay: 3, floor: 3.55, wall: 0xdcd2c2, glass: 0x24485a, trim: 0x8f8f8c, shine: .32, far: 0xbeb6a8 },
  'sc-mall': { from: 'mall-panels', wall: 0xd2cabc, far: 0xc0b9ac },
  'lb-screen': { from: 'office-fins', bay: 1.4, floor: 3.9, glass: 0x20343e, trim: 0xd2d6d4, fins: [1, .1, .6], far: 0x5c6c72 },
  'ct-stone': { from: 'office-stone', corner: .6, crown: 4, bay: 3.1, floor: 4, wall: 0xbfa891, glass: 0x24464e, trim: 0x84766a, shine: .32, far: 0x9f907f },
  'pk-glass': { from: 'office-dark', corner: 0, bay: 1.5, floor: 4.2, sill: .6, glass: 0x40606c, wall: 0x64808a, trim: 0xe0e4e4, shine: .34, fins: [2, .1, .35], slab: [.22, .1], far: 0x5f7a84 },
  // ---- Rama IV ----
  'dc-office': { from: 'office-dark', ...flush, bay: 1.5, floor: 4.5, sill: .6, glass: 0x3e5a64, wall: 0x68828a, trim: 0xd9c9a4, shine: .3, slab: [.24, .1], fins: [1, .1, .42], lit: 1.05, far: 0x6a7f84 },
  'dc-flat': { from: 'condo-glass', ...flush, bay: 3.2, floor: 4.1, side: .1, sill: .06, head: .28, recess: .4, panes: [2, 1], mat: 'metal', spandrel: 'glass', wall: 0x9c8a6c, trim: 0xd8c49a, glass: 0x34444a, shine: .28, slab: [.34, .9], balcony: .9, rail: 'glass', pattern: 'grid', relief: { ac: 0, laundry: 0, plants: .3 }, warm: .92, far: 0x8f8674 },
  'dc-slim': { from: 'dc-flat', slab: [.3, .3], balcony: 0, rail: 'none', pattern: 'grid', far: 0x968e80 },
  'dc-hotel': { from: 'hotel-grid', ...flush, bay: 4.4, floor: 3.95, side: .42, sill: .18, head: .4, recess: 1, panes: [2, 1], mat: 'metal', wall: 0xbfac88, trim: 0x927a50, glass: 0x3a4648, shine: .2, joint: [0, 0], slab: [.3, .35], fins: [1, .3, .35], warm: .95, lit: 1.1, dirt: .1, led: [0xffcf8a, 'fins', 1, .28], far: 0xa59878 },
  'dc-mall': { from: 'mall-glass', bay: 3, floor: 5.4, glass: 0x4a5c60, wall: 0x7c8a8a, trim: 0xd8ccb4, slab: [.7, 1.1], far: 0x93958c },
  'ob-a': { from: 'office-dark', ...flush, bay: 1.5, floor: 4.6, sill: .5, glass: 0x3a5664, wall: 0x5e7884, trim: 0xe6e8e4, shine: .36, slab: [.26, .12], fins: [2, .1, .5], lit: 1.1, far: 0x647c88 },
  'ob-b': { from: 'ob-a', glass: 0x2c4656, wall: 0x486270, trim: 0xb9a480, fins: [1, .08, .32], slab: [.18, .08], far: 0x50687a },
  'ob-c': { from: 'ob-a', bay: 3, floor: 4.5, side: .2, recess: .4, panes: [2, 1], mat: 'metal', spandrel: 'wall', wall: 0xc9c2b2, trim: 0xe4dfd2, glass: 0x34464e, slab: [.4, .5], fins: [1, .3, .5], far: 0xa8a498 },
  'ob-hotel': { from: 'dc-hotel', floor: 4.05, bay: 4.2, wall: 0xb7a994, trim: 0xd2c6b0, glass: 0x34444a, led: null, slab: [.36, .5], far: 0x9c9284 },
  'ob-andaz': { from: 'hotel-grid', ...flush, bay: 3.9, floor: 4.2, side: .5, sill: .3, head: .4, recess: .6, mat: 'stone', wall: 0xa27c64, trim: 0x5a463a, glass: 0x34403e, shine: .18, pattern: 'widths', warm: .95, far: 0x8c705e },
  'ob-base': { from: 'mall-glass', bay: 3, floor: 5.6, glass: 0x52636a, wall: 0x84908f, trim: 0xe2ddd0, slab: [.8, 1.4], fins: [2, .16, .8], far: 0x9a9d94 },
  'qh-glass': { from: 'office-green', ...flush, bay: 1.55, floor: 3.78, sill: .9, glass: 0x2e5a66, wall: 0x4a7480, trim: 0xd2dad8, shine: .4, slab: [.26, .12], fins: [2, .08, .16], far: 0x557a86 },
  'qh-corner': { from: 'qh-glass', glass: 0x20424c, trim: 0x8b9c9c, fins: [1, .06, .1], far: 0x35545e },
  'tw-slab': { from: 'office-bands', corner: .4, crown: 1.4, bay: 1.7, floor: 3.4, sill: 1.05, head: .35, mat: 'tile', wall: 0xbdb7aa, glass: 0x27363c, shine: .28, slab: [.2, .12], night: 'hotel', room: 'hotel', warm: .9, far: 0xa29d92 },
  'tw-end': { from: 'blank-concrete', wall: 0xc9c4b8, joint: [3.4, 3.4], dirt: .5, far: 0xb4afa4, plain: 1 },
  'tw-old': { from: 'office-blue', bay: 1.6, floor: 3.7, glass: 0x33535e, wall: 0x567680, trim: 0xb0babb, far: 0x5a747c },
  'su-flat': { from: 'condo-glass', bay: 3.6, floor: 3.5, side: .16, sill: .1, recess: .3, panes: [3, 1], wall: 0xb4ab9a, trim: 0xece6d8, spandrel: 'wall', mat: 'stone', glass: 0x34464c, slab: [.42, 1.3], balcony: 1.3, rail: 'glass', relief: { ac: 0, laundry: 0, plants: .4 }, far: 0xb0a898 },
  // ---- the rest of the skyline: walls and glass vary from tower to tower ----
  'c-white': { from: 'condo-white', wall: 0xe6e2d8, far: 0xcfcbc0 },
  'c-cream': { from: 'condo-balcony', wall: 0xdccdb2, far: 0xc2b69e },
  'c-grey': { from: 'condo-slim', wall: 0xb4b2ac, bay: 3.3, floor: 3.05, far: 0x9f9d97 },
  'c-brown': { from: 'condo-brown', far: 0x8c7862 },
  'c-glass': { from: 'condo-glass', far: 0x52656c },
  'c-dark': { from: 'condo-glass', wall: 0x2c3338, trim: 0xc8ccc8, glass: 0x26363e, slab: [.34, .6], pattern: 'alternate', far: 0x465258 },
  'c-frame': { from: 'condo-balcony', bay: 4.4, wall: 0xf0eee8, trim: 0x4c5052, slab: [.4, 1.2], fins: [1, .4, 1.2], rail: 'glass', far: 0x8f918f },
  'o-blue': { from: 'office-blue', corner: .3, far: 0x3c5c6c },
  'o-green': { from: 'office-green', far: 0x44625c },
  'o-bands': { from: 'office-bands', far: 0xb0aca2 },
  'o-stone': { from: 'office-stone', far: 0x9f9280 },
  'o-fins': { from: 'office-fins', far: 0x66767c },
  'h-grid': { from: 'hotel-grid', far: 0xb4aa98 },
  'h-glass': { from: 'hotel-glass', far: 0x54646c },
  'h-dark': { from: 'hotel-grid', wall: 0x5c5650, trim: 0xb09a78, side: .4, glass: 0x2c383c, far: 0x605c56 },
  'p-grey': { from: 'block-ribbon', wall: 0xcac6bc, far: 0xb2aea4 },
  'p-shop': { from: 'mall-panels', wall: 0xc8c2b6, far: 0xb2ada2 },
  // the unfinished tower beside the expressway: bare frame, black openings, balconies gone green
  'gh-frame': { from: 'condo-balcony', bay: 3.6, floor: 3.55, side: .3, sill: .05, head: .4, recess: 1.6, panes: [1, 1], mullion: 0, frame: 0, mat: 'bare', wall: 0xa9a294, trim: 0x8d8678, glass: 0x0d0f10, shine: 0, rail: 'solid', slab: [.3, 1.1], balcony: 1.1, night: 'dark', lit: 0, room: 'none', dirt: 1, street: 'shutter', relief: { ac: 0, plants: .25, laundry: 0, canopy: 0 }, far: 0x98917f },
};
const glassy = (n) => {
  const s = LIST[n];
  if (!s) return /office-(dark|blue|green|fins)|-glass/.test(n);
  return s.mat ? s.mat === 'glass' : glassy(s.from);
};
const trimOf = (n) => LIST[n]?.trim ?? (LIST[n] ? trimOf(LIST[n].from) : 0xb8bfc0),
  mix = (a, b, k) => [16, 8, 0].reduce((c, s) => c + (Math.round(((a >> s) & 255) * (1 - k) + ((b >> s) & 255) * k) << s), 0);
// From 6 km the frames, ledges and blinds of a glass tower outweigh its mirror, and a low sun turns the whole face pale. The glass of
// the landmark shader mostly reflects, so it gets a tone close to the frames. `ribbon`: rooms that all light up after dark (MahaNakhon).
export const LOOK = Object.fromEntries(
  Object.entries(LIST).map(([n, s]) => [
    n,
    glassy(n) ? [mix(s.far, trimOf(n), 0.75), s.ribbon ? M.lamp : M.glass] : [s.far, s.plain ? M.white : M.rooms],
  ]),
);
export function styles(k) {
  for (const [name, { far, plain, ribbon, ...s }] of Object.entries(LIST)) {
    // the shader draws ledges of a few centimetres by itself; as separate bars they would be a sixth of all triangles here
    const [high, out] = s.slab || k.sys.styles.get(s.from).slab;
    if (out < 0.15) s.slab = [high, Math.min(out, 0.02)];
    k.style({ name, ...s });
  }
  k.style({ name: 'si-deck', from: 'roof-deck', wall: 0x7d6c58 });
  k.style({ name: 'si-lawn', from: 'lawn', wall: 0x525a34 });
  k.style({ name: 'si-pond', from: 'pool', wall: 0x35564c });
  k.style({ name: 'si-stone', from: 'paving', wall: 0xc4beb2, joint: [1.2, 0.6] });
  k.style({ name: 'si-dark', from: 'paving', wall: 0x6c6a66, joint: [1.8, 0.45] });
}
