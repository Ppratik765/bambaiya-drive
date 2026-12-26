// Tracked fallback Mumbai city config for flyaroundbkk runtime (see scripts/env/sync-env.mjs).
export const CITY = {
  id: 'mumbai',
  name: 'Mumbai',
  title: 'Mumbai in 3D',
  utm: 43,
  south: false,
  origin: [271500, 2096000],
  grid: { x: -7500, y: -7500, nx: 3, ny: 3 },
  start: { lat: 18.945, lon: 72.83, at: [-11, 147], d: 2600, yaw: 0.35, pit: 0.34 },
  drive: 'left',
  ground: [
    [-27500, -27500, 55000, 55000],
    [-11250, -11250, 22500, 22500],
  ],
  "extras": "mumbai",
  credit: '© OpenStreetMap contributors, Overture, Copernicus, Meta/WRI',
  credits: [
    'Buildings, roads, water and place names: Overture Maps Foundation, OpenStreetMap contributors (ODbL)',
    'Colours and the ground: contains modified Copernicus Sentinel-2 data',
    'Trees: canopy height by Meta and the World Resources Institute (CC BY 4.0)',
  ],
  timeZone: 'Asia/Kolkata',
};
