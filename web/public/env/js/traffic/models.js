// Every vehicle of the city: which shapes there are, how big, and where their lamps sit. The shapes themselves:
//   cars.js   saloons, hatchbacks, pickups, vans;   bikes.js   motorbikes, their riders, tuk-tuks, vendors' side-cars;   big.js   buses, lorries
// Local axes: +x forward, +y up, +z the right-hand side, where the driver sits. mesh.js is the modelling kit, shade.js the paint.
import { Mesh } from './mesh.js';
import { CARS, car, trimOf, lampsOf } from './cars.js';
import { taxiSign, load } from './extras.js';
import { moto, scoot, cart, tuk } from './bikes.js';
import { bus, truck, BUS, LORRY, STYLES } from './big.js';
export { skin } from './skin.js';
const make = (f) => (lod) => {
  const b = new Mesh([700, 4000, 16000][lod]);
  f(b, lod);
  return b;
};
const auto = (name, extra, o = {}) => ({
  make: make((b, lod) => car(b, CARS[name], lod, extra)),
  size: CARS[name].size,
  trim: trimOf(CARS[name]),
  lamps: lampsOf(CARS[name]),
  shader: { cars: true },
  ...o,
});
// a motorbike, or something else that carries its people in the open
const open = (f, size, r, lamps, o) => ({
  make: make(f),
  size,
  trim: [[99, 99, r, r * 1.16], [size[0] / 2, -size[0] / 2, 0.2, 0.6], ...Array(13).fill([0, 0, 0, 0]), [0, 0, 0, size[2]]],
  lamps,
  shader: { bikes: true, people: true },
  axles: [0.62, -0.61, 0],
  low: [0.75, -0.9, 0.11, 0.85],
  high: [0.12, -0.42, 0.2, 1.62],
  ...o,
});
const large = (f, B, size, lamps, styles, o) => ({
  make: make(f),
  size,
  trim: [[...B.axles, B.r, B.R], [B.front, B.back ?? B.rear, 0.32, size[2]], ...Array(12).fill([0, 0, 0, 0]), [size[1] / 2, 0, 0, 0], [0, 0, 0, size[2]]], // prettier-ignore
  lamps,
  shader: { bigs: true },
  styles,
  big: 1.5, // seen from further off, so the good models reach further
  axles: [...B.axles, size[1] / 2 - 0.2],
  ...o,
});
// name: make(level of detail 0 far .. 2 near), size [length, width, height], shader measurements, lamps, most of them at once [near, mid, far]
export const MODELS = {
  taxi: auto('taxi', taxiSign, { max: [24, 160, 1000] }),
  sedan: auto('sedan', null, { max: [24, 160, 800] }),
  hatch: auto('hatch', null, { max: [16, 100, 800] }),
  suv: auto('suv', null, { max: [16, 100, 800] }),
  pickup: auto('pickup', load, { max: [16, 100, 800] }),
  van: auto('van', null, { max: [12, 60, 500] }),
  bus: large(bus, BUS, [11.95, 2.5, 3.1], [5.95, 0.76, 0.9, -5.98, 1.1, 1.05], STYLES.bus, { max: [10, 40, 200], low: [5.9, -5.9, 1.2, 1.6], high: [5.6, -5.8, 1.1, 3.1] }), // prettier-ignore
  truck: large(truck, LORRY, [7.25, 2.3, 3.1], [3.6, 0.88, 0.8, -3.62, 0.69, 0.82], STYLES.truck, { max: [8, 40, 200], low: [3.5, -3.6, 1.05, 2.3], high: [1.7, -3.6, 1.1, 3.05] }), // prettier-ignore
  tuk: open(tuk, [3.1, 1.46, 1.95], 0.265, [1.5, 0.82, 0.02, -1.46, 0.68, 0.47], {
    max: [12, 60, 200],
    axles: [1.27, -0.95, 0.57],
    low: [1.3, -1.42, 0.6, 0.95],
    high: [1.05, -1.42, 0.7, 1.9],
  }),
  moto: open(moto, [1.9, 0.7, 1.62], 0.285, [0.52, 0.985, 0, -0.88, 0.715, 0], { max: [40, 220, 1600] }),
  scoot: open(scoot, [1.9, 0.7, 1.62], 0.25, [0.6, 0.72, 0.07, -0.92, 0.76, 0], { max: [40, 220, 600], share: { far: 'moto' } }), // prettier-ignore
  cart: open(cart, [1.95, 1.5, 2.2], 0.285, [0.52, 0.985, 0, -0.88, 0.715, 0], { max: [6, 20, 60], low: [0.7, -0.8, 0.6, 0.85] }),
};
// what the simulation steers: name and size
const of = (m) => ({ size: MODELS[m].size, wheel: MODELS[m].trim[0][2] });
export const TYPES = {
  sedan: of('taxi'),
  hatch: of('hatch'),
  suv: of('suv'),
  pickup: of('pickup'),
  van: of('van'),
  bus: of('bus'),
  truck: of('truck'),
  tuk: of('tuk'),
  moto: { size: [1.85, 0.7, 1.55], wheel: 0.28 },
};
export const LAMPS = Object.fromEntries(Object.entries(MODELS).map(([k, m]) => [k, m.lamps]));
// the model for a vehicle of the simulation: kind, variant, tone of its second colour, its own random number
export const modelOf = (k, vr, tone, sd) =>
  k === 'sedan'
    ? vr === 1 || (sd * 97.3) % 1 < 0.35
      ? 'taxi'
      : 'sedan'
    : k === 'moto'
      ? (sd * 61.7) % 1 < 0.5
        ? 'moto'
        : 'scoot'
      : k;
