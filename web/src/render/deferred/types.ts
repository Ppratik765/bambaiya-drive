import type * as THREE from 'three';
import type { RendererMode } from '../../core/worldInterfaces.ts';

export type M7rPassName = 'gbuffer' | 'forward-transparent';
export type ToneMapperMode = 'agx' | 'aces';

export const M7R_PASS_USER_DATA_KEY = 'm7rPass' as const;

export const MATERIAL_FLAG_STANDARD = 0.0;
export const MATERIAL_FLAG_FOLIAGE = 0.25;
export const MATERIAL_FLAG_ROAD_WET = 0.5;
export const MATERIAL_FLAG_GLASS = 0.75;
export const MATERIAL_FLAG_UNLIT = 1.0;

/**
 * Shared uniforms mirrored between DeferredPipeline and GLSL3 G-buffer materials.
 * Uniform object references are stable for the lifetime of the pipeline.
 */
export interface SharedDeferredUniforms {
  readonly uPrevViewProj: { value: THREE.Matrix4 };
  readonly uJitterOffset: { value: THREE.Vector2 };
  readonly uTimeSec: { value: number };
  readonly uNightFactor: { value: number };
  readonly uWetness: { value: number };
  readonly uDebugColorMode: { value: number };
}

export interface DeferredFrameContext {
  readonly timeSec: number;
  readonly dtSec: number;
  readonly nightFactor: number;
  readonly sunsetFactor: number;
  readonly wetness: number;
  readonly cloudCover: number;
  readonly debugColorMode: number;
  readonly sunDirection: THREE.Vector3;
  readonly sunColor: THREE.Color;
  readonly sunIntensity: number;
  readonly moonDirection: THREE.Vector3;
  readonly zenithColor: THREE.Color;
  readonly horizonColor: THREE.Color;
  readonly groundColor: THREE.Color;
  readonly fogColor: THREE.Color;
  readonly fogDensity: number;
  readonly drawDistanceM: number;
  readonly lightningFlash: number;
}

export interface DeferredStats {
  readonly rendererMode: RendererMode;
  readonly rtMemoryMb: number;
  readonly activePasses: readonly string[];
  readonly cascadeCount: number;
  readonly gbufferObjectCount: number;
  readonly forwardObjectCount: number;
  readonly rt0FallbackUnsignedByte: boolean;
  readonly exposure: number;
  readonly jitterFrame: number;
}

/**
 * Fullscreen triangle/quad vertex shader in GLSL3 using clip-space plane positions.
 */
export const FULLSCREEN_VERT_GLSL3 = /* glsl */ `
out vec2 vUv;

void main() {
  vUv = uv;
  gl_Position = vec4(position.xy, 0.0, 1.0);
}
`;

/**
 * Shared octahedral normal encode/decode helpers (matches Phase A contract exactly).
 * Single-exit to prevent ANGLE/D3D11 warning X4000.
 */
export const OCTAHEDRAL_GLSL3 = /* glsl */ `
vec2 octEncode(vec3 n) {
  vec3 v = n / (abs(n.x) + abs(n.y) + abs(n.z) + 1e-6);
  if (v.z < 0.0) {
    float sx = v.x >= 0.0 ? 1.0 : -1.0;
    float sy = v.y >= 0.0 ? 1.0 : -1.0;
    v.xy = (1.0 - abs(v.yx)) * vec2(sx, sy);
  }
  vec2 res = v.xy * 0.5 + 0.5;
  return res;
}

vec3 octDecode(vec2 f) {
  vec2 e = f * 2.0 - 1.0;
  vec3 n = vec3(e.x, e.y, 1.0 - abs(e.x) - abs(e.y));
  float t = clamp(-n.z, 0.0, 1.0);
  n.x += n.x >= 0.0 ? -t : t;
  n.y += n.y >= 0.0 ? -t : t;
  vec3 res = normalize(n);
  return res;
}
`;

/**
 * Depth linearization & world/view position reconstruction helpers (GLSL3, single-exit).
 */
export const DEPTH_RECONSTRUCT_GLSL3 = /* glsl */ `
float linearizeDepth(float depthSample, float nearZ, float farZ) {
  float ndcZ = depthSample * 2.0 - 1.0;
  float denom = max(farZ + nearZ - ndcZ * (farZ - nearZ), 1e-5);
  float res = (2.0 * nearZ * farZ) / denom;
  return res;
}

vec3 reconstructWorldPos(vec2 uv, float depthSample, mat4 invViewProj) {
  vec4 clip = vec4(uv * 2.0 - 1.0, depthSample * 2.0 - 1.0, 1.0);
  vec4 world = invViewProj * clip;
  float invW = 1.0 / (abs(world.w) > 1e-6 ? world.w : 1.0);
  vec3 res = world.xyz * invW;
  return res;
}

vec3 reconstructViewPos(vec2 uv, float depthSample, mat4 invProj) {
  vec4 clip = vec4(uv * 2.0 - 1.0, depthSample * 2.0 - 1.0, 1.0);
  vec4 viewP = invProj * clip;
  float invW = 1.0 / (abs(viewP.w) > 1e-6 ? viewP.w : 1.0);
  vec3 res = viewP.xyz * invW;
  return res;
}
`;

/**
 * Estimates GPU byte usage of a WebGLRenderTarget (all color attachments + optional depth).
 */
export function estimateRenderTargetBytes(
  width: number,
  height: number,
  colorAttachmentCount: number,
  bytesPerColorPixel: number,
  depthBytesPerPixel = 0,
): number {
  const px = Math.max(width, 0) * Math.max(height, 0);
  return px * (colorAttachmentCount * bytesPerColorPixel + depthBytesPerPixel);
}

/**
 * Safe helper to check whether a WebGL2 program/context reported warnings via console.
 */
export function checkFramebufferComplete(
  renderer: THREE.WebGLRenderer,
  target: THREE.WebGLRenderTarget,
): boolean {
  const prev = renderer.getRenderTarget();
  renderer.setRenderTarget(target);
  const gl = renderer.getContext() as WebGL2RenderingContext;
  const status = gl.checkFramebufferStatus(gl.FRAMEBUFFER);
  renderer.setRenderTarget(prev);
  return status === gl.FRAMEBUFFER_COMPLETE;
}
