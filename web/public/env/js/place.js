// What follows from js/city.js: longitude and latitude to metres, the season's sun, the local time, the side of the road.
import { CITY } from './city.js';
const R = Math.PI / 180,
  A = 6378137, // the WGS 84 ellipsoid
  F = 1 / 298.257223563,
  E2 = F * (2 - F),
  K = 0.9996, // scale of a UTM zone along its middle
  MIDDLE = CITY.utm * 6 - 183, // longitude there
  [EAST, NORTH] = CITY.origin,
  FALSE_NORTH = CITY.south ? 1e7 : 0; // south of the equator northings count from ten million
// where a longitude and latitude lie: [x, z] in the scene, metres east and minus north of the origin (transverse Mercator, UTM)
export const ll = (lon, lat) => {
  const p = lat * R,
    l = (lon - MIDDLE) * R,
    ep = E2 / (1 - E2),
    N = A / Math.sqrt(1 - E2 * Math.sin(p) ** 2),
    t = Math.tan(p) ** 2,
    c = ep * Math.cos(p) ** 2,
    a = l * Math.cos(p),
    M =
      A *
      ((1 - E2 / 4 - (3 * E2 * E2) / 64 - (5 * E2 ** 3) / 256) * p -
        ((3 * E2) / 8 + (3 * E2 * E2) / 32 + (45 * E2 ** 3) / 1024) * Math.sin(2 * p) +
        ((15 * E2 * E2) / 256 + (45 * E2 ** 3) / 1024) * Math.sin(4 * p) -
        ((35 * E2 ** 3) / 3072) * Math.sin(6 * p));
  return [
    K * N * (a + ((1 - t + c) * a ** 3) / 6 + ((5 - 18 * t + t * t + 72 * c - 58 * ep) * a ** 5) / 120) + 500000 - EAST,
    -(
      K *
        (M +
          N *
            Math.tan(p) *
            ((a * a) / 2 +
              ((5 - t + 9 * c + 4 * c * c) * a ** 4) / 24 +
              ((61 - 58 * t + t * t + 600 * c - 330 * ep) * a ** 6) / 720)) +
      FALSE_NORTH -
      NORTH
    ),
  ];
};
// the place the page opens at, metres east and north
export const START = CITY.start.at || (([x, z]) => [x, -z])(ll(CITY.start.lon, CITY.start.lat));
// near enough for the sun: a degree of latitude is 111 km
export const LATITUDE = CITY.climate?.latitude ?? (NORTH - FALSE_NORTH) / K / 110950;
export const LONGITUDE = MIDDLE + (EAST - 500000) / (111320 * Math.cos(LATITUDE * R));
// can this pair be a longitude and a latitude in this city? Anything else is metres
export const isLonLat = (x, y) => Math.abs(x - LONGITUDE) < 2 && Math.abs(y - LATITUDE) < 2;
const C = CITY.climate || {};
// The sun of one fixed day. In the tropics it is a day of the dry season, with a high and golden sun; further north or south the
// equinox, because in February a street there would never see it.
export const SUN = {
  declination: C.declination ?? (Math.abs(LATITUDE) < 30 ? -12 * Math.sign(LATITUDE || 1) : 0),
  noon: C.noon ?? 12.4,
};
// when the sun goes down, by the clock, and the hour after which the lamps are lit
export const SUNSET =
  SUN.noon +
  Math.acos(Math.max(-1, Math.min(1, -Math.tan(Math.max(-60, Math.min(60, LATITUDE)) * R) * Math.tan(SUN.declination * R)))) /
    R /
    15;
export const DUSK = CITY.start.hour ?? +(SUNSET + 0.35).toFixed(2);
// what the clock on the wall says there now, in hours
export const localTime = () => {
  if (!CITY.timeZone) return (Date.now() / 3.6e6 + Math.round(LONGITUDE / 15) + 48) % 24;
  const p = new Intl.DateTimeFormat('en-GB', {
      timeZone: CITY.timeZone,
      hour: '2-digit',
      minute: '2-digit',
      hourCycle: 'h23',
    }).formatToParts(new Date()),
    g = (k) => +p.find((q) => q.type === k).value;
  return g('hour') + g('minute') / 60;
};
// 1 where traffic keeps to the left, -1 where it keeps to the right
export const KEEP = CITY.drive === 'left' ? 1 : -1;
// The end of the world, in the scene's x and z: where the buildings or the ground picture stop, whichever comes first
const { x: GX, y: GY, nx, ny } = CITY.grid,
  // the ground pictures, and a plain ground as wide as the data where a city has none
  WHOLE = [GX, -GY - ny * 5000, nx * 5000, ny * 5000];
export const GROUND = CITY.ground?.length ? CITY.ground : [WHOLE];
const [X, Z, WIDE, DEEP] = GROUND[0];
export const EDGE = {
  west: Math.max(GX, X) + 300,
  east: Math.min(GX + nx * 5000, X + WIDE) - 300,
  north: Math.max(-GY - ny * 5000, Z) + 300,
  south: Math.min(-GY, Z + DEEP) - 300,
};
