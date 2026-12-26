import * as THREE from 'three';
import { estimateRenderTargetBytes } from './types.ts';

export const MAX_CSM_CASCADES = 4;
export const DEFAULT_CSM_LAMBDA = 0.72;

export interface CsmAtlasRect {
  readonly uOffset: number;
  readonly vOffset: number;
  readonly uScale: number;
  readonly vScale: number;
}

/**
 * Pure PSSM (Practical Split Scheme) cascade split calculation.
 * Returns `cascadeCount` far split distances in view-space meters `[d0, d1, ..., maxDistance]`.
 */
export function computeCsmSplits(
  near: number,
  maxDistance: number,
  cascadeCount: number,
  lambda = DEFAULT_CSM_LAMBDA,
): number[] {
  const count = Math.max(1, Math.min(MAX_CSM_CASCADES, Math.floor(cascadeCount)));
  const n = Math.max(near, 0.1);
  const f = Math.max(maxDistance, n + 1);
  const l = Math.max(0, Math.min(1, lambda));
  const splits: number[] = [];

  for (let i = 1; i <= count; i++) {
    const p = i / count;
    const logSplit = n * Math.pow(f / n, p);
    const uniSplit = n + (f - n) * p;
    const d = l * logSplit + (1 - l) * uniSplit;
    splits.push(i === count ? f : d);
  }
  return splits;
}

/**
 * Atlas layout for up to 4 cascades inside a single DepthTexture (avoids GLSL ES 3.00
 * non-constant sampler array indexing on ANGLE/D3D11).
 */
export function getCsmAtlasRect(cascadeIndex: number, cascadeCount: number): CsmAtlasRect {
  if (cascadeCount <= 1) {
    return { uOffset: 0, vOffset: 0, uScale: 1, vScale: 1 };
  }
  if (cascadeCount === 2) {
    return {
      uOffset: cascadeIndex === 0 ? 0 : 0.5,
      vOffset: 0,
      uScale: 0.5,
      vScale: 1,
    };
  }
  const col = cascadeIndex % 2;
  const row = Math.floor(cascadeIndex / 2);
  return {
    uOffset: col * 0.5,
    vOffset: row * 0.5,
    uScale: 0.5,
    vScale: 0.5,
  };
}

// Pre-allocated scratch math objects for zero-allocation CSM matrix updates
const _frustumCorners: THREE.Vector3[] = Array.from({ length: 8 }, () => new THREE.Vector3());
const _center = new THREE.Vector3();
const _up = new THREE.Vector3(0, 1, 0);
const _altUp = new THREE.Vector3(0, 0, 1);
const _lightPos = new THREE.Vector3();
const _lightView = new THREE.Matrix4();
const _lightProj = new THREE.Matrix4();
const _cornerLs = new THREE.Vector3();

export interface CascadeMatrixInfo {
  readonly viewMatrix: THREE.Matrix4;
  readonly projMatrix: THREE.Matrix4;
  readonly worldTexelSize: number;
}

/**
 * Computes a texel-snapped orthographic light view-projection matrix for one cascade
 * covering the camera sub-frustum `[sliceNear, sliceFar]`. Zero heap allocations.
 */
export function computeTexelSnappedCascadeMatrix(
  camera: THREE.PerspectiveCamera,
  lightDirToSource: THREE.Vector3,
  sliceNear: number,
  sliceFar: number,
  tileResolution: number,
  outViewProj: THREE.Matrix4,
  outWorldTexelSize?: { value: number },
  outLightView?: THREE.Matrix4,
  outLightProj?: THREE.Matrix4,
): THREE.Matrix4 {
  // Compute frustum corners directly from Three.js FOV convention (vertical degrees)
  const halfHNear = Math.tan(THREE.MathUtils.degToRad(camera.fov * 0.5)) * Math.max(sliceNear, 0.1);
  const halfWNear = halfHNear * camera.aspect;
  const halfHFar = Math.tan(THREE.MathUtils.degToRad(camera.fov * 0.5)) * Math.max(sliceFar, 0.6);
  const halfWFar = halfHFar * camera.aspect;
  const zNear = -Math.max(sliceNear, 0.1);
  const zFar = -Math.max(sliceFar, 0.6);

  // Build corners directly in camera view space then transform by camera.matrixWorld
  _frustumCorners[0]!.set(-halfWNear, -halfHNear, zNear).applyMatrix4(camera.matrixWorld);
  _frustumCorners[1]!.set(halfWNear, -halfHNear, zNear).applyMatrix4(camera.matrixWorld);
  _frustumCorners[2]!.set(-halfWNear, halfHNear, zNear).applyMatrix4(camera.matrixWorld);
  _frustumCorners[3]!.set(halfWNear, halfHNear, zNear).applyMatrix4(camera.matrixWorld);
  _frustumCorners[4]!.set(-halfWFar, -halfHFar, zFar).applyMatrix4(camera.matrixWorld);
  _frustumCorners[5]!.set(halfWFar, -halfHFar, zFar).applyMatrix4(camera.matrixWorld);
  _frustumCorners[6]!.set(-halfWFar, halfHFar, zFar).applyMatrix4(camera.matrixWorld);
  _frustumCorners[7]!.set(halfWFar, halfHFar, zFar).applyMatrix4(camera.matrixWorld);

  _center.set(0, 0, 0);
  for (let i = 0; i < 8; i++) {
    _center.add(_frustumCorners[i]!);
  }
  _center.multiplyScalar(1 / 8);

  let radius = 0;
  for (let i = 0; i < 8; i++) {
    const d = _frustumCorners[i]!.distanceTo(_center);
    if (d > radius) {
      radius = d;
    }
  }
  // Round radius up slightly so camera rotation doesn't wobble world texel size
  radius = Math.ceil(radius * 16) / 16;

  const worldUnitsPerTexel = (radius * 2) / Math.max(tileResolution, 1);
  if (outWorldTexelSize) {
    outWorldTexelSize.value = worldUnitsPerTexel;
  }

  const upVec = Math.abs(lightDirToSource.y) > 0.96 ? _altUp : _up;
  const pullBack = Math.max(radius * 2.5, 220);
  _lightPos.copy(_center).addScaledVector(lightDirToSource, pullBack);
  _lightView.lookAt(_lightPos, _center, upVec);
  _lightView.setPosition(_lightPos);
  _lightView.invert();

  // Texel-snap the frustum center in light space to eliminate shadow shimmer
  _cornerLs.copy(_center).applyMatrix4(_lightView);
  const snappedX = Math.floor(_cornerLs.x / worldUnitsPerTexel) * worldUnitsPerTexel;
  const snappedY = Math.floor(_cornerLs.y / worldUnitsPerTexel) * worldUnitsPerTexel;
  const offsetX = snappedX - _cornerLs.x;
  const offsetY = snappedY - _cornerLs.y;

  const left = _cornerLs.x - radius + offsetX;
  const right = _cornerLs.x + radius + offsetX;
  const bottom = _cornerLs.y - radius + offsetY;
  const top = _cornerLs.y + radius + offsetY;
  const orthoNear = 1.0;
  const orthoFar = pullBack + radius * 2.0 + 180.0;

  _lightProj.makeOrthographic(left, right, top, bottom, orthoNear, orthoFar);
  outViewProj.multiplyMatrices(_lightProj, _lightView);
  if (outLightView) {
    outLightView.copy(_lightView);
  }
  if (outLightProj) {
    outLightProj.copy(_lightProj);
  }
  return outViewProj;
}

/**
 * Single-exit GLSL3 CSM sampling library: rotated Poisson-disk PCF, normal-offset bias,
 * and smooth cross-cascade split blending.
 */
export const CSM_SHADOW_GLSL3 = /* glsl */ `
const int CSM_MAX_CASCADES = 4;

vec2 csmPoissonDisk(int i) {
  vec2 res = vec2(0.0);
  if (i == 0) res = vec2(-0.94201624, -0.39906216);
  else if (i == 1) res = vec2(0.94558609, -0.76890725);
  else if (i == 2) res = vec2(-0.09418410, -0.92938870);
  else if (i == 3) res = vec2(0.34495938, 0.29387760);
  else if (i == 4) res = vec2(-0.91588581, 0.45771432);
  else if (i == 5) res = vec2(-0.81544232, -0.87912464);
  else if (i == 6) res = vec2(-0.38277543, 0.27676845);
  else if (i == 7) res = vec2(0.97484398, 0.75648379);
  else if (i == 8) res = vec2(0.44323325, -0.97511554);
  else if (i == 9) res = vec2(0.53742981, -0.47373420);
  else if (i == 10) res = vec2(-0.26496911, -0.41893023);
  else res = vec2(0.79197514, 0.19090188);
  return res;
}

float csmHashAngle(vec2 p) {
  vec3 p3 = fract(vec3(p.xyx) * 0.1031);
  p3 += dot(p3, p3.yzx + 33.33);
  float res = fract((p3.x + p3.y) * p3.z) * 6.2831853;
  return res;
}

float sampleCsmCascade(
  sampler2D atlasTex,
  mat4 lightViewProj,
  vec4 atlasRect,
  vec3 worldPos,
  vec3 worldNormal,
  float worldTexelSize,
  float ndotl,
  float rotAngle,
  vec2 atlasInvSize
) {
  float normalBias = worldTexelSize * (1.25 + 1.8 * (1.0 - clamp(ndotl, 0.0, 1.0)));
  vec3 biasedPos = worldPos + worldNormal * normalBias;
  vec4 lp = lightViewProj * vec4(biasedPos, 1.0);
  vec3 proj = lp.xyz / max(lp.w, 1e-6);
  vec2 localUv = proj.xy * 0.5 + 0.5;
  float compareDepth = proj.z * 0.5 + 0.5;
  float res = 1.0;

  if (
    localUv.x >= 0.002 && localUv.x <= 0.998 &&
    localUv.y >= 0.002 && localUv.y <= 0.998 &&
    compareDepth >= 0.0 && compareDepth <= 1.0
  ) {
    float slopeBias = max(0.00045 * (1.0 - ndotl), 0.00018);
    float s = sin(rotAngle);
    float c = cos(rotAngle);
    mat2 rot = mat2(c, -s, s, c);
    vec2 filterRadius = atlasInvSize * 1.65;
    vec2 uvMin = atlasRect.xy + atlasInvSize;
    vec2 uvMax = atlasRect.xy + atlasRect.zw - atlasInvSize;
    float lit = 0.0;
    for (int i = 0; i < 12; i++) {
      vec2 ofs = (rot * csmPoissonDisk(i)) * filterRadius;
      vec2 uv = clamp(atlasRect.xy + localUv * atlasRect.zw + ofs, uvMin, uvMax);
      float mapDepth = textureLod(atlasTex, uv, 0.0).r;
      lit += (compareDepth - slopeBias <= mapDepth) ? 1.0 : 0.0;
    }
    res = lit / 12.0;
  }
  return res;
}

float evaluateCsmShadow(
  sampler2D atlasTex,
  mat4 matrices[CSM_MAX_CASCADES],
  vec4 atlasRects[CSM_MAX_CASCADES],
  vec4 splits,
  vec4 texelSizes,
  int cascadeCount,
  vec3 worldPos,
  vec3 worldNormal,
  float viewDepth,
  float ndotl,
  vec2 fragCoord,
  vec2 atlasInvSize
) {
  float res = 1.0;
  if (cascadeCount > 0 && viewDepth <= splits[cascadeCount - 1]) {
    int idx = 0;
    if (cascadeCount > 1 && viewDepth > splits.x) idx = 1;
    if (cascadeCount > 2 && viewDepth > splits.y) idx = 2;
    if (cascadeCount > 3 && viewDepth > splits.z) idx = 3;

    float rotAngle = csmHashAngle(fragCoord);
    float shadowA = sampleCsmCascade(
      atlasTex,
      matrices[idx],
      atlasRects[idx],
      worldPos,
      worldNormal,
      texelSizes[idx],
      ndotl,
      rotAngle,
      atlasInvSize
    );

    float blended = shadowA;
    if (idx < cascadeCount - 1) {
      float splitEnd = splits[idx];
      float blendBand = max(splitEnd * 0.14, 4.0);
      float t = clamp((viewDepth - (splitEnd - blendBand)) / blendBand, 0.0, 1.0);
      if (t > 0.001) {
        int nextIdx = idx + 1;
        float shadowB = sampleCsmCascade(
          atlasTex,
          matrices[nextIdx],
          atlasRects[nextIdx],
          worldPos,
          worldNormal,
          texelSizes[nextIdx],
          ndotl,
          rotAngle,
          atlasInvSize
        );
        blended = mix(shadowA, shadowB, t);
      }
    }

    float maxDist = splits[cascadeCount - 1];
    float fadeOut = smoothstep(maxDist * 0.88, maxDist, viewDepth);
    res = mix(blended, 1.0, fadeOut);
  }
  return res;
}
`;

const CSM_DEPTH_VERT = /* glsl */ `
uniform mat4 uLightViewProj;

void main() {
  vec4 worldPos = modelMatrix * vec4(position, 1.0);
  #ifdef USE_INSTANCING
    worldPos = modelMatrix * instanceMatrix * vec4(position, 1.0);
  #endif
  gl_Position = uLightViewProj * worldPos;
}
`;

const CSM_DEPTH_FRAG = /* glsl */ `
void main() {
  // Depth-only pass: hardware writes gl_FragCoord.z into DepthTexture
}
`;

/**
 * Cascaded Shadow Map renderer using a single hardware DepthTexture atlas.
 */
export class CsmSystem {
  readonly atlasTarget: THREE.WebGLRenderTarget;
  readonly depthMat: THREE.ShaderMaterial;
  readonly matrices: THREE.Matrix4[] = Array.from(
    { length: MAX_CSM_CASCADES },
    () => new THREE.Matrix4(),
  );
  readonly atlasRects: THREE.Vector4[] = Array.from(
    { length: MAX_CSM_CASCADES },
    () => new THREE.Vector4(0, 0, 1, 1),
  );
  readonly splitsVec = new THREE.Vector4(20, 60, 140, 280);
  readonly texelSizesVec = new THREE.Vector4(0.1, 0.25, 0.5, 1.0);
  readonly atlasInvSize = new THREE.Vector2(1 / 2048, 1 / 2048);

  private cascadeCount: number;
  private maxDistance: number;
  private readonly atlasWidth: number;
  private readonly atlasHeight: number;
  private readonly texelScratch = { value: 0.1 };
  private readonly dummyOrtho = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1);
  private readonly savedViewport = new THREE.Vector4();
  private readonly savedScissor = new THREE.Vector4();
  private disposed = false;

  constructor(cascadeCount: number, maxDistance: number, tileSize = 1024) {
    this.cascadeCount = Math.max(1, Math.min(MAX_CSM_CASCADES, Math.floor(cascadeCount)));
    this.maxDistance = Math.max(maxDistance, 40);
    const cols = this.cascadeCount <= 1 ? 1 : 2;
    const rows = this.cascadeCount <= 2 ? 1 : 2;
    this.atlasWidth = tileSize * cols;
    this.atlasHeight = tileSize * rows;
    this.atlasInvSize.set(1 / this.atlasWidth, 1 / this.atlasHeight);

    const depthTexture = new THREE.DepthTexture(
      this.atlasWidth,
      this.atlasHeight,
      THREE.UnsignedIntType,
    );
    depthTexture.format = THREE.DepthFormat;
    depthTexture.minFilter = THREE.NearestFilter;
    depthTexture.magFilter = THREE.NearestFilter;
    depthTexture.generateMipmaps = false;

    this.atlasTarget = new THREE.WebGLRenderTarget(this.atlasWidth, this.atlasHeight, {
      minFilter: THREE.NearestFilter,
      magFilter: THREE.NearestFilter,
      format: THREE.RGBAFormat,
      type: THREE.UnsignedByteType,
      depthBuffer: true,
      stencilBuffer: false,
      depthTexture,
      generateMipmaps: false,
    });
    this.atlasTarget.texture.name = 'csmAtlasColorDummy';
    this.atlasTarget.depthTexture!.name = 'csmAtlasDepth';

    this.depthMat = new THREE.ShaderMaterial({
      vertexShader: CSM_DEPTH_VERT,
      fragmentShader: CSM_DEPTH_FRAG,
      uniforms: {
        uLightViewProj: { value: new THREE.Matrix4() },
      },
      colorWrite: false,
      depthWrite: true,
      depthTest: true,
      side: THREE.FrontSide,
    });
    this.updateRects();
  }

  private updateRects(): void {
    for (let i = 0; i < MAX_CSM_CASCADES; i++) {
      const r = getCsmAtlasRect(Math.min(i, this.cascadeCount - 1), this.cascadeCount);
      this.atlasRects[i]!.set(r.uOffset, r.vOffset, r.uScale, r.vScale);
    }
  }

  getCascadeCount(): number {
    return this.cascadeCount;
  }

  getDepthTexture(): THREE.DepthTexture {
    return this.atlasTarget.depthTexture!;
  }

  getEstimatedBytes(): number {
    // 4-byte dummy color + 4-byte depth (on WebGL2 we only sample depth)
    return estimateRenderTargetBytes(this.atlasWidth, this.atlasHeight, 1, 4, 4);
  }

  updateConfig(cascadeCount: number, maxDistance: number): void {
    this.cascadeCount = Math.max(1, Math.min(MAX_CSM_CASCADES, Math.floor(cascadeCount)));
    this.maxDistance = Math.max(maxDistance, 40);
    this.updateRects();
  }

  render(
    renderer: THREE.WebGLRenderer,
    scene: THREE.Scene,
    camera: THREE.PerspectiveCamera,
    lightDirToSource: THREE.Vector3,
    gbufferObjects: readonly THREE.Object3D[],
  ): void {
    if (gbufferObjects.length === 0) {
      return;
    }

    const splits = computeCsmSplits(camera.near, this.maxDistance, this.cascadeCount);
    for (let i = 0; i < MAX_CSM_CASCADES; i++) {
      const d = splits[Math.min(i, splits.length - 1)]!;
      this.splitsVec.setComponent(i, d);
    }

    const prevTarget = renderer.getRenderTarget();
    const prevOverride = scene.overrideMaterial;
    const prevAutoClear = renderer.autoClear;
    const prevScissorTest = renderer.getScissorTest();
    renderer.getViewport(this.savedViewport);
    renderer.getScissor(this.savedScissor);

    renderer.autoClear = false;
    renderer.setRenderTarget(this.atlasTarget);
    renderer.setScissorTest(false);
    renderer.clearDepth();
    scene.overrideMaterial = this.depthMat;

    camera.updateMatrixWorld();

    let prevSplit = camera.near;
    for (let i = 0; i < this.cascadeCount; i++) {
      const splitFar = splits[i]!;
      const rect = this.atlasRects[i]!;
      const vx = Math.floor(rect.x * this.atlasWidth);
      const vy = Math.floor(rect.y * this.atlasHeight);
      const vw = Math.floor(rect.z * this.atlasWidth);
      const vh = Math.floor(rect.w * this.atlasHeight);

      computeTexelSnappedCascadeMatrix(
        camera,
        lightDirToSource,
        prevSplit,
        splitFar,
        vw,
        this.matrices[i]!,
        this.texelScratch,
        this.dummyOrtho.matrixWorldInverse,
        this.dummyOrtho.projectionMatrix,
      );
      this.dummyOrtho.projectionMatrixInverse.copy(this.dummyOrtho.projectionMatrix).invert();
      this.dummyOrtho.matrixWorld.copy(this.dummyOrtho.matrixWorldInverse).invert();
      this.texelSizesVec.setComponent(i, this.texelScratch.value);
      (this.depthMat.uniforms.uLightViewProj!.value as THREE.Matrix4).copy(this.matrices[i]!);

      renderer.setViewport(vx, vy, vw, vh);
      renderer.setScissor(vx, vy, vw, vh);
      renderer.setScissorTest(true);
      renderer.clearDepth();
      renderer.render(scene, this.dummyOrtho);

      prevSplit = splitFar;
    }

    scene.overrideMaterial = prevOverride;
    renderer.setScissorTest(prevScissorTest);
    renderer.setScissor(this.savedScissor);
    renderer.setViewport(this.savedViewport);
    renderer.autoClear = prevAutoClear;
    renderer.setRenderTarget(prevTarget);
  }

  dispose(): void {
    if (this.disposed) {
      return;
    }
    this.disposed = true;
    this.atlasTarget.depthTexture?.dispose();
    this.atlasTarget.dispose();
    this.depthMat.dispose();
  }
}
