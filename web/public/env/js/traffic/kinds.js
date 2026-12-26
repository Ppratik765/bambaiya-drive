// What a surface of a vehicle is made of; the numbers are read by shade.js.
export const K = {
  paint: 0, // body shell: aW.x = way round the car (0 front centre .. 2 flank .. 4 rear centre), aC.z = 1 upright, 0.5 bonnet and boot
  glass: 1, // window: aW = 0..1 along and up the pane, aC = (width, height in metres, 0 windscreen 1 front door 2 rear door 3 rear 4 quarter)
  pane: 2, // plain flat glass: aW = (-1..1 across, 0..1 up)
  dark: 3, // rubber and black plastic
  tyre: 4, // aW = (radius, way round)
  rim: 5, // aW = place on the disc, 1 at the edge of the rim; aC = (wheel centre x, y, half width sign)
  head: 6, // lamp of its own: aW = place on the lens, -1..1
  tail: 7,
  chrome: 8,
  cloth: 9,
  skin: 10,
  sign: 11, // lit box with lettering: aW = place in the ink atlas, or x < 0 for plain
  disc: 12, // a whole wheel on one quad, for distant copies
  vinyl: 13,
  flank: 14, // side of a bus: aW = (x, y)
  neon: 15,
  helmet: 16,
  led: 17, // destination board
  ink: 18, // printed panel: aW = place in the ink atlas, aC = ground colour
  flat: 19, // painted sheet metal; aC (1,1,1) upper colour, (1,1,0.5) body colour
  mirror: 20,
  plate: 21, // number plate: aW = 0..1
  rough: 22, // aC = colour: goods, sacks, baskets, tarpaulin
};
