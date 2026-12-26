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
      rendererMode: 'forward',
      gpuMemoryBudgetMb: 256,
      textureBudgetMb: 160,
      gtaoEnabled: false,
      taaEnabled: false,
      volumetricsEnabled: false,
      bloomEnabled: false,
      pbrTextureResolution: 512,
    },
    medium: {
      name: 'medium',
      renderScale: 1.0,
      drawDistanceM: 1200,
      shadowDistanceM: 160,
      shadowCascades: 2,
      trafficDensity: 0.7,
      reflections: true,
      rendererMode: 'deferred',
      gpuMemoryBudgetMb: 512,
      textureBudgetMb: 320,
      gtaoEnabled: true,
      taaEnabled: true,
      volumetricsEnabled: false,
      bloomEnabled: true,
      pbrTextureResolution: 1024,
    },
    high: {
      name: 'high',
      renderScale: 1.0,
      drawDistanceM: 1800,
      shadowDistanceM: 240,
      shadowCascades: 3,
      trafficDensity: 1.0,
      reflections: true,
      rendererMode: 'deferred',
      gpuMemoryBudgetMb: 1024,
      textureBudgetMb: 512,
      gtaoEnabled: true,
      taaEnabled: true,
      volumetricsEnabled: true,
      bloomEnabled: true,
      pbrTextureResolution: 2048,
    },
    ultra: {
      name: 'ultra',
      renderScale: 1.25,
      drawDistanceM: 2500,
      shadowDistanceM: 350,
      shadowCascades: 4,
      trafficDensity: 1.0,
      reflections: true,
      rendererMode: 'deferred',
      gpuMemoryBudgetMb: 1536,
      textureBudgetMb: 768,
      gtaoEnabled: true,
      taaEnabled: true,
      volumetricsEnabled: true,
      bloomEnabled: true,
      pbrTextureResolution: 2048,
    },
  },
};

/**
 * Camera bookmarks anchored from M1.5 `data/processed/landmarks.resolved.json` local coordinates.
 * Covers all 14 M7 hero shots (each with default time-of-day and weather).
 */
export const CAMERA_BOOKMARKS: Readonly<Record<BookmarkPose['id'], BookmarkPose>> = {
  gateway: {
    id: 'gateway',
    label: 'Gateway of India',
    position: [515, 28, 3725],
    lookAt: [435.63, 8, 3663.45],
    defaultTimeOfDay: 10.5,
    defaultWeather: 'clear',
  },
  taj: {
    id: 'taj',
    label: 'Taj Mahal Palace',
    position: [395, 32, 3615],
    lookAt: [285.2, 18, 3670.9],
    defaultTimeOfDay: 16.8,
    defaultWeather: 'clear',
  },
  csmt: {
    id: 'csmt',
    label: 'CSMT Heritage Precinct',
    position: [770, 36, 1780],
    lookAt: [667.67, 14, 1673.93],
    defaultTimeOfDay: 10.5,
    defaultWeather: 'clear',
  },
  'rajabai-highcourt': {
    id: 'rajabai-highcourt',
    label: 'Rajabai & High Court',
    position: [-175, 40, 2875],
    lookAt: [15, 24, 2815],
    defaultTimeOfDay: 10.0,
    defaultWeather: 'clear',
  },
  'flora-fountain': {
    id: 'flora-fountain',
    label: 'Flora Fountain',
    position: [95, 24, 2595],
    lookAt: [133.4, 10, 2515.8],
    defaultTimeOfDay: 10.5,
    defaultWeather: 'clear',
  },
  'oval-maidan': {
    id: 'oval-maidan',
    label: 'Oval Maidan',
    position: [-155, 58, 3040],
    lookAt: [-120, 4, 2760],
    defaultTimeOfDay: 11.0,
    defaultWeather: 'clear',
  },
  'marine-drive-sunset': {
    id: 'marine-drive-sunset',
    label: 'Marine Drive (Sunset)',
    position: [-910, 28, 1460],
    lookAt: [-1015, 8, 1160],
    defaultTimeOfDay: 18.3,
    defaultWeather: 'clear',
  },
  'marine-drive-night': {
    id: 'marine-drive-night',
    label: 'Marine Drive (Night)',
    position: [-935, 28, 1470],
    lookAt: [-1005, 8, 1150],
    defaultTimeOfDay: 22.0,
    defaultWeather: 'clear',
  },
  'queens-necklace': {
    id: 'queens-necklace',
    label: "Queen's Necklace (Night)",
    position: [-1240, 105, 1080],
    lookAt: [-940, 8, 1520],
    defaultTimeOfDay: 22.0,
    defaultWeather: 'clear',
  },
  'haji-ali': {
    id: 'haji-ali',
    label: 'Haji Ali Dargah',
    position: [-1980, 38, -2960],
    lookAt: [-2184.6, 8, -3099.9],
    defaultTimeOfDay: 17.2,
    defaultWeather: 'clear',
  },
  'worli-seaface': {
    id: 'worli-seaface',
    label: 'Worli Sea Face & Sea Link',
    position: [-1840, 42, -7080],
    lookAt: [-1714.8, 10, -7235.47],
    defaultTimeOfDay: 17.5,
    defaultWeather: 'clear',
  },
  wankhede: {
    id: 'wankhede',
    label: 'Wankhede Stadium',
    position: [-630, 68, 1930],
    lookAt: [-466.8, 12, 1776.2],
    defaultTimeOfDay: 16.0,
    defaultWeather: 'clear',
  },
  racecourse: {
    id: 'racecourse',
    label: 'Mahalaxmi Racecourse',
    position: [-880, 85, -3100],
    lookAt: [-1065, 4, -3310],
    defaultTimeOfDay: 10.5,
    defaultWeather: 'clear',
  },
  'kemps-flyover': {
    id: 'kemps-flyover',
    label: 'Kemps Corner Flyover',
    position: [-2420, 96, -1120],
    lookAt: [-2350.9, 10, -1038.4],
    defaultTimeOfDay: 10.5,
    defaultWeather: 'clear',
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
