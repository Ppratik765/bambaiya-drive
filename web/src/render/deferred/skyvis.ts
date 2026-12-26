/**
 * Hemisphere sky visibility helper combining world normal, baked vertex/material AO,
 * and screen-space GTAO horizon occlusion.
 */

export interface SkyVisibilityParams {
  readonly normalY: number;
  readonly bakedAo: number;
  readonly gtao: number;
}

/**
 * CPU mirror of the GLSL sky-visibility factor for unit testing and calibration.
 */
export function computeSkyVisibility(params: SkyVisibilityParams): number {
  const hemi = Math.max(0.0, Math.min(1.0, params.normalY * 0.5 + 0.5));
  const baked = Math.max(0.0, Math.min(1.0, params.bakedAo));
  const gtao = Math.max(0.0, Math.min(1.0, params.gtao));
  // Bent hemisphere term preserves subtle upward fill even in urban canyons
  const upTerm = 0.28 + 0.72 * hemi;
  const combinedAo = baked * gtao;
  const res = Math.max(0.08, Math.min(1.0, upTerm * (0.35 + 0.65 * combinedAo)));
  return res;
}

/**
 * GLSL3 single-exit hemisphere sky-visibility helpers (zero ANGLE X4000 warnings).
 */
export const SKY_VIS_GLSL3 = /* glsl */ `
float computeSkyVisibility(vec3 worldNormal, float bakedAo, float gtaoAo) {
  float hemi = clamp(worldNormal.y * 0.5 + 0.5, 0.0, 1.0);
  float upTerm = 0.28 + 0.72 * hemi;
  float combinedAo = clamp(bakedAo, 0.0, 1.0) * clamp(gtaoAo, 0.0, 1.0);
  float res = clamp(upTerm * (0.35 + 0.65 * combinedAo), 0.08, 1.0);
  return res;
}

vec3 evaluateSkyHemisphere(
  vec3 worldNormal,
  vec3 skyZenith,
  vec3 skyHorizon,
  vec3 groundColor,
  float skyVis
) {
  float ny = clamp(worldNormal.y, -1.0, 1.0);
  vec3 upper = mix(skyHorizon, skyZenith, pow(max(ny, 0.0), 0.65));
  vec3 lower = mix(skyHorizon * 0.65, groundColor, pow(max(-ny, 0.0), 0.6));
  vec3 env = ny >= 0.0 ? upper : lower;
  vec3 res = env * skyVis;
  return res;
}
`;
