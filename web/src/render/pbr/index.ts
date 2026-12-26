export {
  FACADE_LAYER_INDEX,
  FACADE_LAYER_NAMES,
  M7R_MAT_FLAG_FOLIAGE,
  M7R_MAT_FLAG_GLASS,
  M7R_MAT_FLAG_ROAD_WET,
  M7R_MAT_FLAG_STANDARD,
  M7R_MAT_FLAG_UNLIT,
  M7R_PASS_FORWARD_TRANSPARENT,
  M7R_PASS_GBUFFER,
  SURFACE_LAYER_INDEX,
  SURFACE_LAYER_NAMES,
  type FacadeLayerName,
  type M7rPassTag,
  type PbrLayerMaps,
  type PbrManifestLayerEntry,
  type PbrRendererMode,
  type PbrSharedUniforms,
  type PbrSyncParams,
  type PbrTextureManifest,
  type SurfaceLayerName,
  type TextureArrayBank,
} from './pbrTypes.ts';

export {
  createFacadeTextureArrayBank,
  createTextureArrayBank,
  estimateArrayTextureGpuBytes,
  loadFromManifest,
  replaceLayerFromImageData,
  synthesizeFacadeLayer,
  synthesizeSurfaceLayer,
  type CreateTextureArrayBankOptions,
} from './textureArrayBank.ts';

export { PBR_COMMON_GLSL, PBR_MRT_OUTPUTS_GLSL } from './pbrCommon.glsl.ts';

export {
  createPbrGroundDeferredMaterial,
  createPbrGroundForwardMaterial,
  createPbrGroundMaterial,
  PBR_GROUND_DEFERRED_FRAG,
  PBR_GROUND_DEFERRED_VERT,
} from './pbrGroundMaterial.ts';

export {
  buildPbrRoadDeferredFrag,
  createPbrRoadDeferredMaterial,
  createPbrRoadForwardMaterial,
  createPbrRoadMaterial,
  PBR_ROAD_DEFERRED_VERT,
} from './pbrRoadMaterial.ts';

export {
  buildPbrBuildingDeferredFrag,
  createPbrBuildingDeferredMaterial,
  createPbrBuildingForwardMaterial,
  createPbrBuildingMaterial,
  PBR_BUILDING_DEFERRED_VERT,
} from './pbrBuildingMaterial.ts';

export {
  createPbrSeaMaterial,
  createPbrSeaPlaneMesh,
  PBR_SEA_FRAG,
  PBR_SEA_VERT,
  setPbrSeaEnvironmentProbe,
} from './pbrSeaMaterial.ts';

export {
  getPbrTierResolutions,
  PbrMaterialFactory,
  type PbrMaterialFactoryOptions,
  type PbrPackLoadResult,
} from './pbrFactory.ts';

export {
  createHdrDataTexture,
  HDRI_SLOTS,
  HdriEnvironmentBank,
  parseRgbeHdr,
  selectHdriSlot,
  type HdriManifest,
  type HdriManifestEntry,
  type HdriSlot,
  type ParsedHdrImage,
} from './hdriLoader.ts';
