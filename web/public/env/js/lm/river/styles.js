// Facades of the riverside, shared by its towers.
export function styles(k) {
  const S = (name, from, o) => k.style({ name, from, ...o });
  // Magnolias: glass between champagne-coloured fins that climb the whole height
  S('rv-magnolia', 'condo-glass', { bay: 3, floor: 4.05, corner: 0.2, crown: 0.4, side: 0.06, sill: 0.3, head: 0.12, mat: 'metal', spandrel: 'wall', wall: 0xcfc4b0, trim: 0xe3d2ac, glass: 0x33444c, shine: 0.26, fins: [1, 0.2, 0.55], slab: [0.42, 0.5], night: 'flat', room: 'flat', roomBays: 2, depth: 7, lit: 0.62, warm: 0.96, dirt: 0.08, joint: [0, 0] }); // prettier-ignore
  S('rv-goldscreen', 'crown-screen', { bay: 1.5, floor: 6, mat: 'metal', wall: 0xd2a95c, trim: 0xe6c070, glass: 0x5c4420, louvres: [10, 0.08, 0.2], fins: [1, 0.2, 0.45], dirt: 0.05, top: 'glass', glow: [0xffb85c, 3] }); // prettier-ignore
  // the lit lanterns on hotel roofs: a glass band that glows
  S('rv-lantern', 'crown-screen', { bay: 2.2, floor: 7, crown: 40, mat: 'metal', wall: 0xd8c49a, trim: 0xe2cda0, glass: 0xffe0a8, top: 'glass', glow: [0xffb765, 2.4], panes: [2, 1], fins: [1, 0.3, 0.6], dirt: 0.05 }); // prettier-ignore
  // Residences at Mandarin Oriental: pale stone piers, bronze glass, a curved balcony on every floor
  S('rv-mor', 'condo-glass', { bay: 4.4, floor: 4.3, corner: 0.3, crown: 0.6, side: 0.5, sill: 0.12, head: 0.3, recess: 0.35, mat: 'stone', spandrel: 'wall', wall: 0xddd2bc, trim: 0xcfc2a6, glass: 0x3a3f3e, shine: 0.2, fins: [1, 0.5, 0.5], slab: [0.5, 0.95], night: 'flat', room: 'flat', roomBays: 1, depth: 8, lit: 0.68, warm: 0.96, dirt: 0.12 }); // prettier-ignore
  S('rv-mor-bay', 'condo-glass', { bay: 1.7, floor: 4.3, mat: 'metal', wall: 0x6d5636, trim: 0xa98a52, glass: 0x2c3232, shine: 0.3, fins: [1, 0.12, 0.3], slab: [0.3, 0.15], night: 'flat', room: 'flat', roomBays: 3, lit: 1.1, warm: 0.92, dirt: 0.05 }); // prettier-ignore
  // hotels
  S('rv-hilton', 'hotel-grid', { bay: 3.9, floor: 3.35, side: 0.55, sill: 0.55, head: 0.5, recess: 0.3, wall: 0xe4dbc6, trim: 0x8a7a60, mat: 'plaster', glass: 0x37474c, slab: [0.16, 0.1], ground: 6, streetBay: 5, joint: [0, 0], lit: 0.95 }); // prettier-ignore
  S('rv-drum', 'hotel-glass', { bay: 1.6, floor: 3.35, wall: 0x5a6a70, glass: 0x3a5058, shine: 0.32, trim: 0xd8d8d0, fins: [2, 0.14, 0.25], slab: [0.4, 0.2], roomBays: 3, lit: 1.1, street: 'none' }); // prettier-ignore
  S('rv-peninsula', 'hotel-grid', { bay: 4.1, floor: 3.55, corner: 0.5, crown: 1.2, side: 0.42, sill: 0.85, head: 0.35, recess: 0.24, mat: 'stone', wall: 0xe0d5bb, trim: 0xcabd9d, glass: 0x3b5054, shine: 0.22, slab: [0.5, 0.16], ground: 7, joint: [1.2, 0.6], lit: 1.05, warm: 0.95 }); // prettier-ignore
  S('rv-pen-crown', 'crown-screen', { bay: 2, floor: 5, crown: 40, mat: 'metal', wall: 0x3c6f6a, trim: 0x8fb0a4, glass: 0x9fd8c8, top: 'glass', glow: [0x5fe0c0, 1.5], panes: [2, 2], fins: [1, 0.22, 0.35], dirt: 0.1 }); // prettier-ignore
  S('rv-cream', 'hotel-grid', { bay: 4, floor: 3.2, wall: 0xdfd3ba, trim: 0x8b7a5e, mat: 'plaster', side: 0.6, sill: 0.8, slab: [0.2, 0.9], balcony: 0.8, rail: 'solid', railH: 0.95, lit: 0.95, ground: 6, dirt: 0.35 }); // prettier-ignore
  S('rv-white', 'hotel-grid', { bay: 4, floor: 3.3, wall: 0xeae7de, trim: 0x9a9a92, mat: 'plaster', side: 0.4, sill: 0.5, slab: [0.24, 1.2], balcony: 1.1, rail: 'glass', lit: 1, ground: 6, dirt: 0.1 }); // prettier-ignore
  // residential towers
  S('rv-river', 'condo-glass', { bay: 3.4, floor: 3.55, corner: 0.6, crown: 0.6, side: 0.14, sill: 0.1, head: 0.3, mat: 'metal', spandrel: 'wall', wall: 0xeceae4, trim: 0xf2f0ea, glass: 0x35464e, shine: 0.24, slab: [0.36, 1.3], balcony: 1.2, rail: 'glass', night: 'flat', room: 'flat', roomBays: 2, lit: 0.75, warm: 0.8, dirt: 0.12, relief: { ac: 0.06, laundry: 0, plants: 0.25 } }); // prettier-ignore
  S('rv-frame', 'blank-plaster', { wall: 0xf0eee8, dirt: 0.12, joint: [0, 3.55] });
  S('rv-fspr', 'condo-glass', { bay: 3, floor: 4, corner: 0.4, crown: 0.5, side: 0.12, sill: 0.15, head: 0.2, mat: 'stone', spandrel: 'wall', wall: 0xb9a78a, trim: 0xcdb88e, glass: 0x34403f, shine: 0.25, slab: [0.45, 0.35], fins: [2, 0.45, 0.6], night: 'flat', room: 'flat', roomBays: 2, lit: 0.68, warm: 0.88, dirt: 0.1, relief: { ac: 0.06, laundry: 0, plants: 0.25 } }); // prettier-ignore
  S('rv-condo', 'condo-balcony', {
    wall: 0xddd5c4,
    trim: 0xcac2b0,
    rail: 'solid',
    bay: 3.8,
    floor: 3.05,
    lit: 0.6,
    relief: { ac: 0.12, laundry: 0.05, plants: 0.2 },
  });
  // old brick and plaster, piers, warehouses
  S('rv-brick', 'shed', { bay: 4.5, floor: 5, corner: 0.5, crown: 0.6, side: 1.5, sill: 2.4, head: 0.9, recess: 0.25, mat: 'plaster', wall: 0xd2c3a4, trim: 0x6a4630, joint: [0, 0], panes: [3, 2], street: 'shutter', ground: 4, streetBay: 4.5, dirt: 0.7, night: 'all', room: 'shop', lit: 0.6, warm: 0.95, relief: { eave: 0, drain: 0.3 } }); // prettier-ignore
  S('rv-ware', 'shed', { bay: 4, floor: 5, corner: 0.4, crown: 0.5, side: 0.8, sill: 1.6, head: 0.6, recess: 0.2, mat: 'metal', wall: 0x9c9a90, trim: 0x59584f, joint: [0.6, 0], panes: [4, 2], street: 'shop', ground: 4.2, streetBay: 4, dirt: 0.5, night: 'shop', room: 'shop', lit: 1.2, warm: 0.92, relief: { eave: 0, drain: 0.3 } }); // prettier-ignore
  S('rv-colonial', 'house', { bay: 3.4, floor: 4.4, corner: 0.7, crown: 0.9, side: 1, sill: 0.9, head: 0.8, recess: 0.3, round: 1, mat: 'plaster', wall: 0xead9b2, trim: 0xf4ecd8, glass: 0x3a3a30, panes: [2, 3], slab: [0.3, 0.25], fins: [1, 0.45, 0.25], night: 'hotel', room: 'lobby', lit: 1.1, warm: 0.97, dirt: 0.35, relief: { ac: 0, shade: 0, plants: 0 } }); // prettier-ignore
  S('rv-church', 'blank-plaster', { wall: 0xe9dfc6, dirt: 0.25 });
  S('rv-concrete', 'blank-concrete', { wall: 0xa39c8e, dirt: 0.9 });
  S('rv-podium', 'mall-panels', { bay: 4, floor: 5.5, wall: 0xd8ccb2, trim: 0xb09a70, mat: 'stone', joint: [1.2, 0.8], street: 'lobby', ground: 6, streetBay: 5, night: 'hotel', room: 'lobby', lit: 1.2, warm: 0.92, side: 0.6, sill: 0.4, head: 0.6, slab: [0.3, 0.3], relief: { ac: 0 } }); // prettier-ignore
  S('rv-lawn', 'lawn', { wall: 0x3f5a2a });
  S('rv-boards', 'roof-deck', { wall: 0x8a6c4c });
  S('rv-paving', 'paving', { wall: 0xb5a88f, joint: [1.2, 0.6], shift: 0.5 });
}
