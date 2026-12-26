// Shrewsbury International School Bangkok, the riverside campus: where everything stands. Numbers only; the workers read this through clear.js.
// All of it is in the campus' own grid: u metres along the long front (east-south-east), v metres across it (north-north-east), z metres up.
// Outlines come from OpenStreetMap; heights and everything the map lacks were measured in photographs whose cameras were solved from it.
export const O = [-2330, -3870],
  A = 0.3045;
const c = Math.cos(A),
  s = Math.sin(A);
export const W = ([u, v]) => [O[0] + u * c + v * s, O[1] - u * s + v * c]; // to city metres: east, north
export const at = W([10, 25]).map(Math.round);
// what makes way: the grounds, two strides back from the river, without the plots of the neighbours along Charoen Krung Road
// the edge of the river, from the mouth of the canal to the hotel's quay
export const BANK = [[-160.5, -44.6], [-153.1, -20.7], [-148.5, -9.9], [-145.4, -3], [-141.6, 6.7], [-137.9, 16], [-131.8, 32.7], [-130, 38.2], [-126.7, 48], [-120, 67.4], [-114.8, 82.7], [-110.4, 95.3], [-105.1, 110.6]]; // prettier-ignore
export const SITE = [...BANK.slice(0, 1), [-154.2, -49], [-131.5, -49], [-115.7, -54.2], [-37.5, -87.8], [-31.2, -87.7], [-5.2, -82.9], [6.5, -82.9], [10.5, -79.5], [47, -89], [56, -82], [103, -97.5], [106.5, -90], [108.6, -85.2], [92.5, -78.6], [98.8, -65.2], [113.4, -69.8], [140.4, -20.6], [152, 0], [152, 113], [140, 133.5], [-27, 136], [-85, 145], [-103.6, 112.4], ...BANK.slice(1).reverse()]; // prettier-ignore
// the running track: its middle line. The east side as the drone saw it, the rest along the edge of the grass on the map
export const TRACK = [[-49.4, 15.9], [-44, 15.4], [-38.9, 14.9], [-34.7, 14.3], [-31, 13.1], [-28.4, 11], [-26.6, 8.5], [-25, 6], [-23.7, 2.9], [-23.1, -0.5], [-23.1, -4], [-23.8, -8.4], [-24.4, -13], [-25.3, -17], [-27.5, -20.2], [-29.6, -23.5], [-30.9, -28], [-31.8, -36], [-32.7, -46], [-33.8, -56], [-34.7, -62.5], [-36.2, -65.8], [-38.8, -68.2], [-42.6, -70], [-47, -70.4], [-52, -69], [-66, -62.9], [-84, -54.9], [-102, -46.9], [-120.5, -38.6], [-128.5, -34.4], [-135, -29.4], [-140.5, -22.7], [-143.3, -15], [-144, -7.8], [-143.2, -1], [-140.3, 7.4], [-134.9, 14.9], [-129.5, 18.8], [-123.4, 21.2], [-117, 22.2], [-110.5, 21.9], [-99.8, 20.3], [-76, 17.6], [-62, 16.6]]; // prettier-ignore
export const LANE = 1.16;
// the pitch: middle, turn, half length, half width
export const PITCH = { c: [-92.9, -18.2], a: -0.41, l: 33, w: 25 };
export const POOLS = {
  north: [[-0.3, 33], [24.7, 33.2], [24.8, 20.7], [-0.2, 20.4]],
  south: [[-0.7, 15.3], [25.5, 15.7], [25.7, -0.8], [-0.5, -1.2]],
  learner: [[-10.6, 34.6], [-3.6, 34.8], [-3.5, 27.6], [-10.5, 27.4]],
}; // prettier-ignore
// the Innovation Centre: a pinwheel of glass and white walls, the same again after half a turn about its middle
export const MID = [4.85, -42.45];
export const half = ([u, v]) => [2 * MID[0] - u, 2 * MID[1] - v];
const arm = [
    [-23.4, -63.3],
    [-11.7, -74.3],
  ], // a b
  wing = [
    [7.2, -11.4],
    [6.8, -15.3],
    [-7.6, -16],
    [-17.6, -27],
    [-14.7, -30.7],
    [-23.3, -39.5],
    [-23.7, -54.8],
    [-16.3, -55.4],
  ]; // l m n o p q r s
export const BODY = [...arm, ...wing.map(half), ...arm.map(half), ...wing]; // a b | l' m' n' o' f g h i | j k | l m n o p q r s
// the glass storey on top of it, with a notch at two corners
export const TOP = [[-19.9, -59.5], [-12.8, -69.6], [4.6, -68.6], [4.6, -63.8], [13.7, -62.8], [23.1, -54.3], [19.8, -50.3], [28.7, -42.7], [29.3, -30.3], [26, -29.5], [29.6, -25.4], [23, -16], [9.3, -16.4], [9.6, -21.1], [-4, -22.1], [-13.4, -30.6], [-10.1, -34.6], [-19, -42.2], [-19.6, -54.6], [-16.3, -55.4]]; // prettier-ignore
export const TAIL = [[2.5, -73.5], [12, -73.1], [38.9, -79.9], [42.6, -78.2], [44.3, -74.5], [23.8, -54.6], [27.3, -57.9], [17.3, -68.9], [2.9, -69.6]]; // prettier-ignore
