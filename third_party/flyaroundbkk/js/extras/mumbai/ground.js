// Ground cleared for Mumbai's custom GLB building landmarks (and the stray Worli ramp building).
// Workers import this too: numbers only, no three.js, nothing from the page.
// Coordinates are flyaroundbkk plan metres: [west, south, east, north] where
//   bkk_x       = local_x + 3.015
//   bkk_y_north = -(local_z - 1254.310)
export const PLOTS = [
  // gateway-of-india: manifest bounds [419.6, -2427.1, 457.6, -2398.1], padded 8 m
  [412, -2435, 466, -2390],
  // taj-mahal-palace: manifest bounds [252.2, -2430.6, 324.2, -2379.5], padded 8 m
  [244, -2439, 332, -2372],
  // csmt: manifest bounds [616.7, -436.8, 724.7, -373.6], padded 10 m
  [607, -447, 735, -364],
  // rajabai-clock-tower: manifest bounds [-50.5, -1554.1, -4.2, -1534.1], padded 6 m
  [-56, -1560, 2, -1528],
  // mumbai-university-high-court: manifest bounds [7.0, -1596.1, 104.0, -1572.1], padded 8 m
  [-1, -1604, 112, -1564],
  // flora-fountain: manifest bounds [120.4, -1277.5, 152.4, -1245.5], padded 6 m
  [114, -1284, 158, -1240],
  // wankhede-stadium: manifest bounds [-568.8, -614.9, -358.8, -428.9], padded 10 m
  [-579, -625, -349, -419],
  // haji-ali-dargah: manifest bounds [-2213.6, 4322.2, -2059.6, 4386.2], padded 10 m
  [-2224, 4312, -2050, 4396],
  // stray Worli ramp building at bkk_x = -1628.1, bkk_z = -7114.9 (bkk_y_north = +7114.9), +/-25 m
  [-1653, 7090, -1603, 7140],
];

export const cleared = (x, y) => PLOTS.some(([w, s, e, n]) => x > w && x < e && y > s && y < n);
