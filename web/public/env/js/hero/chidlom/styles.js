// Facades of the Chidlom block that more than one building uses. The rest are defined beside their buildings.
export default function (k) {
  // dark curtain walls
  k.style({ name: 'ch-ink', from: 'office-dark', bay: 1.5, floor: 4.3, sill: 0.8, head: 0.1, glass: 0x0d151b, wall: 0x111a20, trim: 0x2c3237, crown: 0, corner: 0, shine: 0.36, slab: [0.2, 0.05], fins: [0, 0, 0], street: 'none', warm: 0.35, lit: 0.85, roomBays: 4 }); // prettier-ignore
  // plain end walls of slabs, with the seams of every lift of concrete
  k.style({ name: 'ch-gable', from: 'blank-plaster', wall: 0xb6b1a7, joint: [6, 3.3], gap: 0.03, vary: 0.08, dirt: 0.7 });
  k.style({ name: 'ch-gable-white', from: 'ch-gable', wall: 0xe4e2da, dirt: 0.5 });
  // the same with a file of bathroom windows up the wall
  k.style({ name: 'ch-gable-bath', from: 'condo-white', bay: 6.4, floor: 3.2, corner: 0.6, crown: 1.2, side: 2.85, sill: 1.55, head: 0.75, recess: 0.14, panes: [1, 1], wall: 0xb6b1a7, trim: 0x6f7274, glass: 0x59676a, joint: [0, 3.2], gap: 0.03, slab: [0, 0], fins: [0, 0, 0], balcony: 0, rail: 'none', street: 'none', lit: 0.35, dirt: 0.7, relief: { ac: 0.15 } }); // prettier-ignore
  // penthouse and lift-house walls washed from the roof after dark
  k.style({ name: 'ch-lit', from: 'ch-gable-white', floor: 0.5, crown: 5, glow: [0xffc88e, 0.5] });
  k.style({ name: 'ch-lit-cool', from: 'ch-lit', glow: [0xd6e4ff, 0.42] });
  // white condominium with deep balconies
  k.style({ name: 'ch-deck', from: 'condo-balcony', bay: 3.9, floor: 3.1, wall: 0xe2ded3, trim: 0x6d7274, rail: 'solid', balcony: 1.5, slab: [0.22, 1.5], street: 'none', crown: 1.2, lit: 0.95 }); // prettier-ignore
  // parking floors under the towers
  k.style({
    name: 'ch-park',
    from: 'carpark',
    floor: 3,
    bay: 7.5,
    louvres: [5, 0.09, 0.16],
    trim: 0xb9b5aa,
    wall: 0xc4bfb2,
    lit: 0.3,
  });
  k.style({ name: 'ch-lobby', from: 'mall-glass', bay: 1.8, floor: 5, ground: 5.4, street: 'lobby', streetBay: 5.4, crown: 0.9, wall: 0x27323a, trim: 0xb7ab94, glass: 0x26333a, slab: [0.3, 0.35], fins: [3, 0.14, 0.35], night: 'hotel', room: 'lobby', warm: 0.85, lit: 1.1 }); // prettier-ignore
  k.style({ name: 'ch-garden-wall', from: 'blank-plaster', wall: 0xd8d2c4, dirt: 0.8 });
  // roof plant behind louvres, darker than the kit's
  k.style({ name: 'ch-grille', from: 'plant-louvre', wall: 0x8d9290, trim: 0x71777a, dirt: 0.35 });
  // roofs as the aerial photo shows them: paler and greyer than the kit's, planting darker
  k.style({ name: 'ch-roof', from: 'roof-membrane', wall: 0xc9c9c3, dirt: 0.36 });
  k.style({ name: 'ch-roof-grey', from: 'roof-screed', wall: 0xa3a29c, dirt: 0.42 });
  k.style({ name: 'ch-planks', from: 'roof-deck', wall: 0x7d7264, dirt: 0.3 });
  k.style({ name: 'ch-sheet', from: 'roof-sheet-red', wall: 0x74483b, dirt: 0.5 });
  k.style({ name: 'ch-lawn', from: 'lawn', wall: 0x44592c });
}
