import { latLonToUtm } from './geo.ts';
import type { BookmarkPose, QualityPreset, QualityPresetName } from './worldInterfaces.ts';

const ORIGIN_LAT = 18.955;
const ORIGIN_LON = 72.83;
const ORIGIN_UTM = latLonToUtm(ORIGIN_LAT, ORIGIN_LON, 'EPSG:32643');

export interface CityRuntimeConfig {
  readonly id: string;
  readonly name: string;
  readonly crs: string;
  readonly tileSizeM: number;
  readonly trafficSide: 'left' | 'right';
  readonly origin: {
    readonly lat: number;
    readonly lon: number;
    readonly utmEasting: number;
    readonly utmNorthing: number;
  };
  readonly qualityPresets: Readonly<Record<QualityPresetName, QualityPreset>>;
}

/**
 * Runtime mirror of `cities/mumbai.yaml` (keeps runtime zero-YAML-dependency).
 */
export const MUMBAI_CONFIG: CityRuntimeConfig = {
  id: 'mumbai',
  name: 'Mumbai',
  crs: 'EPSG:32643',
  tileSizeM: 256,
  trafficSide: 'left',
  origin: {
    lat: ORIGIN_LAT,
    lon: ORIGIN_LON,
    utmEasting: ORIGIN_UTM.easting,
    utmNorthing: ORIGIN_UTM.northing,
  },
  qualityPresets: {
    low: {
      name: 'low',
      renderScale: 0.75,
      drawDistanceM: 600,
      shadowDistanceM: 80,
      shadowCascades: 1,
      trafficDensity: 0.35,
      reflections: false,
    },
    medium: {
      name: 'medium',
      renderScale: 1.0,
      drawDistanceM: 1200,
      shadowDistanceM: 160,
      shadowCascades: 2,
      trafficDensity: 0.7,
      reflections: true,
    },
    high: {
      name: 'high',
      renderScale: 1.0,
      drawDistanceM: 1800,
      shadowDistanceM: 240,
      shadowCascades: 3,
      trafficDensity: 1.0,
      reflections: true,
    },
    ultra: {
      name: 'ultra',
      renderScale: 1.25,
      drawDistanceM: 2500,
      shadowDistanceM: 350,
      shadowCascades: 4,
      trafficDensity: 1.0,
      reflections: true,
    },
  },
};

/**
 * Camera bookmarks anchored from M1.5 `data/processed/landmarks.resolved.json` local coordinates.
 */
export const CAMERA_BOOKMARKS: Readonly<Record<BookmarkPose['id'], BookmarkPose>> = {
  gateway: {
    id: 'gateway',
    label: 'Gateway of India',
    position: [515, 28, 3725],
    lookAt: [435.63, 8, 3663.45],
  },
  'marine-drive': {
    id: 'marine-drive',
    label: 'Marine Drive',
    position: [-1070, 26, 1340],
    lookAt: [-985.91, 6, 1247.87],
  },
  worli: {
    id: 'worli',
    label: 'Worli Sea Face & Sea Link',
    position: [-1840, 42, -7080],
    lookAt: [-1714.8, 10, -7235.47],
  },
  csmt: {
    id: 'csmt',
    label: 'CSMT Heritage Precinct',
    position: [770, 36, 1780],
    lookAt: [667.67, 14, 1673.93],
  },
};

export function parsePresetName(raw: string | null): QualityPresetName {
  if (raw === 'low' || raw === 'medium' || raw === 'high' || raw === 'ultra') {
    return raw;
  }
  return 'low';
}

export function getQualityPreset(name: QualityPresetName): QualityPreset {
  return MUMBAI_CONFIG.qualityPresets[name];
}
