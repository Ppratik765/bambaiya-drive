export * from './types.ts';

/**
 * Mapping from contracts/<name>.schema.json stem to the root TypeScript interface name
 * in web/src/contracts/types.ts. Used by the schema drift test.
 */
export const CONTRACT_ROOT_TYPE_MAP: Record<string, string> = {
  city: 'CityConfig',
  buildings: 'BuildingRecord',
  roads: 'RoadRecord',
  rail: 'RailRecord',
  water: 'WaterRecord',
  land: 'LandRecord',
  roadgraph: 'RoadGraph',
  trees: 'TreeRecord',
  lamps: 'LampRecord',
  places: 'PlaceRecord',
  'tile-manifest': 'TileManifest',
  stations: 'StationsManifest',
  landmarks: 'LandmarksConfig',
};
