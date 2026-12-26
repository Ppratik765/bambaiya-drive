// Facade styles of the police compound, the hospital and the temple precinct.
export function styles(k) {
  const add = (name, from, o) => k.style({ name, from, ...o });
  // ---- police headquarters tower ----
  add('rtp-glass', 'office-dark', {
    bay: 1.5, floor: 3.9, sill: 0.9, head: 0.1, crown: 1.2, corner: 0.3, glass: 0x1a2830, wall: 0x26333b, trim: 0x66727a,
    slab: [0.16, 0.12], fins: [0, 0, 0], shine: 0.26, street: 'none', top: 'panel', roomBays: 4, warm: 0.34, lit: 1.05,
  }); // prettier-ignore
  add('rtp-slits', 'office-bands', {
    bay: 2.5, floor: 3.9, side: 0.92, sill: 0.5, head: 0.35, recess: 0.32, panes: [1, 1], wall: 0xd9d6cc, trim: 0xb9b8b0, mat: 'metal',
    joint: [2.5, 1.95], gap: 0.02, crown: 2, corner: 0.5, street: 'none', dirt: 0.35, lit: 0.8, glass: 0x222c32,
  }); // prettier-ignore
  add('rtp-louvre', 'plant-louvre', { bay: 6, floor: 3.9, sill: 1.5, head: 0.7, side: 0.25, wall: 0xd3d1c8, trim: 0xaeb1ad, louvres: [5, 0.12, 0.35], crown: 1.5 }); // prettier-ignore
  add('rtp-panel', 'office-bands', {
    bay: 4.6, floor: 3.9, side: 0.4, sill: 1.7, head: 0.9, recess: 0.24, panes: [3, 1], wall: 0xd6d3c9, mat: 'metal', joint: [2.3, 1.95],
    street: 'none', crown: 1, dirt: 0.3, lit: 0.9,
  }); // prettier-ignore
  add('rtp-podium', 'office-dark', {
    bay: 2.4, floor: 1.1, sill: 0.1, head: 0.05, frame: 0.05, crown: 1.7, wall: 0x2c363b, trim: 0x7a8488, glass: 0x18242b, shine: 0.3,
    slab: [0.12, 0.1], fins: [0, 0, 0], street: 'lobby', ground: 5, streetBay: 4.8, warm: 0.5, roomBays: 3, top: 'panel', relief: { canopy: 0 },
  }); // prettier-ignore
  add('rtp-dots', 'block-grid', {
    bay: 2.1, floor: 2.6, side: 0.72, sill: 1.05, head: 0.9, recess: 0.22, wall: 0xdad7cd, mat: 'metal', joint: [2.1, 2.6], glass: 0x20282c,
    street: 'none', slab: [0, 0], night: 'office', dirt: 0.35, lit: 0.6, relief: { sill: 0, ac: 0, cage: 0, drain: 0, awning: 0, plants: 0 },
  }); // prettier-ignore
  // ---- hospital, wards of 2010-2020 ----
  add('ph-bands', 'hospital', {
    bay: 1.9, floor: 3.8, sill: 1.1, head: 0.55, wall: 0xe9e4d8, trim: 0xf2f0ea, slab: [0.55, 0.75], recess: 0.3, glass: 0x2a4450,
    street: 'lobby', ground: 5.4, streetBay: 5.4, crown: 1.2, dirt: 0.28, warm: 0.42, lit: 1.3, relief: { sill: 0, ac: 0.02, drain: 0.2 },
  }); // prettier-ignore
  add('ph-slats', 'ph-bands', { floor: 3.8, bay: 3.8, slab: [1.15, 1.1], sill: 1.3, head: 0.2, glass: 0x202a2e, lit: 0.8 });
  add('ph-dark', 'office-dark', {
    bay: 1.9, floor: 3.8, sill: 1, wall: 0x2a4250, glass: 0x1a3a4e, trim: 0x93a2a8, slab: [0.2, 0.15], fins: [0, 0, 0], street: 'none',
    night: 'all', warm: 0.32, lit: 0.42, room: 'office', roomBays: 2, crown: 1, top: 'panel',
  }); // prettier-ignore
  add('ph-plain', 'hospital', {
    bay: 3, floor: 3.8, side: 1.12, sill: 1.5, head: 1.4, recess: 0.2, wall: 0xe6e0d3, joint: [3, 1.9], mat: 'metal', pattern: 'random', p: 0.8,
    street: 'none', slab: [0, 0], dirt: 0.3, relief: { ac: 0, drain: 0 },
  }); // prettier-ignore
  add('ph-lattice', 'block-screen', {
    bay: 1.3, floor: 1.9, side: 0.2, sill: 0.25, head: 0.2, recess: 0.45, wall: 0xe4dfd2, trim: 0xe9e5da, slab: [0.18, 0.2], fins: [1, 0.16, 0.2],
    louvres: [0, 0, 0], glass: 0x23292b, night: 'office', lit: 0.55, street: 'none', dirt: 0.3, relief: { ac: 0, cage: 0, drain: 0, awning: 0, plants: 0 },
  }); // prettier-ignore
  add('ph-frames', 'ph-lattice', { bay: 4.2, floor: 3.8, side: 0.3, sill: 0.4, head: 0.3, recess: 0.8, fins: [1, 0.35, 0.7], slab: [0.4, 0.7], panes: [3, 1], lit: 1.1, night: 'hotel', warm: 0.4 }); // prettier-ignore
  add('ph-ward', 'ph-bands', {
    bay: 3.6, floor: 3.75, sill: 1, head: 0.35, side: 0.18, slab: [0.45, 1.25], balcony: 1.25, rail: 'solid', railH: 0.95, wall: 0xe4e8e6,
    trim: 0xf0eee8, glass: 0x27343a, panes: [3, 1], relief: { ac: 0.35, laundry: 0, plants: 0.05 },
  }); // prettier-ignore
  add('ph-check', 'ph-bands', { floor: 1.9, bay: 4, sill: 0.5, head: 0.2, slab: [0.22, 1.3], fins: [1, 0.2, 1.3], pattern: 'stagger', glass: 0x1f282c, lit: 0.8 }); // prettier-ignore
  add('ph-foot', 'ph-bands', {
    bay: 3.6, floor: 4.2, street: 'lobby', ground: 5.4, streetBay: 5.4, slab: [0.9, 0.9], wall: 0xe9e5da, relief: { canopy: 0 }, lit: 1.35, warm: 0.38,
  }); // prettier-ignore
  add('ph-cream', 'hospital', {
    bay: 3.6, floor: 3.5, side: 0.75, sill: 1.05, head: 0.75, recess: 0.22, panes: [3, 1], wall: 0xe6d6b4, trim: 0x8c9092, slab: [0.16, 0.12],
    street: 'lobby', ground: 4, streetBay: 3.6, dirt: 0.5, relief: { ac: 0.25, drain: 0.4 }, night: 'hotel', lit: 1.1,
  }); // prettier-ignore
  add('ph-dots', 'block-grid', {
    bay: 3, floor: 3.6, side: 0.95, sill: 1.2, head: 0.95, recess: 0.22, panes: [2, 1], wall: 0xf0ede4, glass: 0x222b30, slab: [0, 0], street: 'lobby', ground: 5.4, streetBay: 5.4,
    night: 'office', dirt: 0.35, lit: 0.75, relief: { sill: 0, ac: 0.1, cage: 0, drain: 0.3, awning: 0, plants: 0 },
  }); // prettier-ignore
  // ---- older compound blocks ----
  add('pc-bands', 'block-ribbon', {
    bay: 1.7, floor: 3.5, wall: 0xe0e3e0, trim: 0x8c9092, slab: [0.5, 0.9], sill: 1, street: 'lobby', ground: 4, streetBay: 4.4, dirt: 0.7, glass: 0x2f3c42, relief: { ac: 0.12, awning: 0 },
  }); // prettier-ignore
  add('pc-foot', 'pc-bands', { street: 'arcade', ground: 4, streetBay: 4.4 });
  add('pc-old', 'block-grid', { wall: 0xe2d2ab, bay: 3.4, floor: 3.6, street: 'none', slab: [0.16, 0.7], trim: 0x6b5a48, panes: [3, 2], dirt: 0.7, relief: { ac: 0.35, cage: 0.05, awning: 0 } }); // prettier-ignore
  add('pc-lattice', 'block-screen', { bay: 1.8, floor: 3.25, side: 0.16, wall: 0xe2ddd0, trim: 0xded8ca, louvres: [4, 0.1, 0.35], fins: [2, 0.16, 0.4], slab: [0.25, 0.45], street: 'arcade', ground: 4, streetBay: 4.4, dirt: 0.6, relief: { awning: 0, cage: 0 } }); // prettier-ignore
  add('pc-flats', 'block-balcony', { bay: 3.5, floor: 3.05, wall: 0xe7e2d6, trim: 0x7a7e80, slab: [0.2, 1.2], street: 'park', ground: 3.4, streetBay: 5.2, dirt: 0.7, relief: { awning: 0, ac: 0.6, laundry: 0.45, plants: 0.35 } }); // prettier-ignore
  add('pc-gable', 'block-grid', {
    bay: 4.5, floor: 3.9, side: 1.5, sill: 1.35, head: 1.3, recess: 0.28, wall: 0xf1efe8, street: 'none', slab: [0, 0], night: 'office', dirt: 0.4, lit: 0.8,
    relief: { sill: 0, ac: 0, cage: 0, drain: 0.4, awning: 0, plants: 0 },
  }); // prettier-ignore
  add('pc-hall', 'house', { bay: 3.6, floor: 4.4, side: 0.7, sill: 1, head: 0.8, wall: 0xe8dcbe, slab: [0, 0], street: 'none', night: 'office', lit: 0.7 }); // prettier-ignore
  add('pc-carpark', 'carpark', { floor: 3.1, wall: 0xe0dccf });
  add('cabin', 'plant-louvre', {
    bay: 3.4,
    floor: 3,
    side: 0.5,
    sill: 0.7,
    head: 0.7,
    wall: 0xe4e4de,
    trim: 0xb9bcb8,
    dirt: 0.3,
  });
  // ---- plain surfaces ----
  add('wall-cream', 'blank-plaster', { wall: 0xe6e0d2, dirt: 0.45 });
  add('wall-white', 'blank-plaster', { wall: 0xf0eee7, dirt: 0.35 });
  add('wall-dark', 'blank-metal', { wall: 0x3a4145, dirt: 0.3 });
  add('roof-pale', 'roof-membrane', { wall: 0xcfccc2, dirt: 0.35 });
  add('roof-rib', 'roof-sheet', { wall: 0xdadbd6, dirt: 0.25 });
  add('roof-rib-old', 'roof-sheet', { wall: 0xa9a59a, dirt: 0.7 });
  add('roof-brown', 'roof-sheet', { wall: 0x4c4440, dirt: 0.5 });
  add('ground-asphalt', 'roof-screed', { wall: 0x55565a, dirt: 0.55 });
  add('ground-concrete', 'paving', { wall: 0x9a958a, joint: [3, 3], dirt: 0.55 });
  add('ground-court', 'paving', { wall: 0xa9a093, joint: [0.6, 0.6], gap: 0.015, dirt: 0.35 });
  add('ground-marble', 'paving', { mat: 'screed', wall: 0x99958c, joint: [0.8, 0.8], dirt: 0.25 });
  add('ground-red', 'paving', { wall: 0x8f6656, joint: [0.4, 0.2], gap: 0.01, dirt: 0.45 });
  add('grass', 'lawn', { wall: 0x5c6844 });
  add('pond', 'pool', { wall: 0x2c3a30 });
}
