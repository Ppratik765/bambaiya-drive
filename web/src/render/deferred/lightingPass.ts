import * as THREE from 'three';
import { CSM_SHADOW_GLSL3, MAX_CSM_CASCADES, type CsmSystem } from './csm.ts';
import { SKY_VIS_GLSL3 } from './skyvis.ts';
import {
  DEPTH_RECONSTRUCT_GLSL3,
  estimateRenderTargetBytes,
  FULLSCREEN_VERT_GLSL3,
  OCTAHEDRAL_GLSL3,
  type DeferredFrameContext,
} from './types.ts';

const LIGHTING_FRAG_GLSL3 = /* glsl */ `
precision highp float;

in vec2 vUv;
out vec4 fragColor;

uniform sampler2D tAlbedoAo;
uniform sampler2D tNormalRoughMetal;
uniform sampler2D tEmissiveFlags;
uniform sampler2D tDepth;
uniform sampler2D tGtao;
uniform sampler2D tEnvProbe;
uniform sampler2D tCsmAtlas;
uniform sampler2D tVolumetrics;

uniform mat4 uInvViewProj;
uniform mat4 uCsmMatrices[4];
uniform vec4 uCsmAtlasRects[4];
uniform vec4 uCsmSplits;
uniform vec4 uCsmTexelSizes;
uniform vec2 uCsmAtlasInvSize;
uniform int uCsmCount;

uniform vec3 uCameraPos;
uniform vec3 uSunDir;
uniform vec3 uSunColor;
uniform float uSunIntensity;
uniform vec3 uZenithColor;
uniform vec3 uHorizonColor;
uniform vec3 uGroundColor;
uniform vec3 uFogColor;
uniform float uFogDensity;
uniform float uNightFactor;
uniform float uSunsetFactor;
uniform float uWetness;
uniform float uEnvMaxLod;
uniform int uGtaoEnabled;
uniform int uVolumetricsEnabled;
uniform int uDebugColorMode;
uniform float uNear;
uniform float uFar;

const float PI = 3.14159265;

${OCTAHEDRAL_GLSL3}
${DEPTH_RECONSTRUCT_GLSL3}
${SKY_VIS_GLSL3}
${CSM_SHADOW_GLSL3}

vec2 dirToEquirect(vec3 dir) {
  vec3 d = normalize(dir);
  float phi = atan(d.z, d.x);
  float u = phi / (2.0 * PI) + 0.5;
  float v = 1.0 - acos(clamp(d.y, -1.0, 1.0)) / PI;
  vec2 res = vec2(u, v);
  return res;
}

float distributionGgx(float ndoth, float roughness) {
  float a = roughness * roughness;
  float a2 = a * a;
  float d = ndoth * ndoth * (a2 - 1.0) + 1.0;
  float res = a2 / max(PI * d * d, 1e-5);
  return res;
}

float geometrySchlickGgx(float ndotx, float roughness) {
  float r = roughness + 1.0;
  float k = (r * r) / 8.0;
  float res = ndotx / max(ndotx * (1.0 - k) + k, 1e-5);
  return res;
}

float geometrySmith(float ndotv, float ndotl, float roughness) {
  float g1 = geometrySchlickGgx(ndotv, roughness);
  float g2 = geometrySchlickGgx(ndotl, roughness);
  float res = g1 * g2;
  return res;
}

vec3 fresnelSchlick(float cosTheta, vec3 f0) {
  float m = clamp(1.0 - cosTheta, 0.0, 1.0);
  float m2 = m * m;
  vec3 res = f0 + (1.0 - f0) * (m2 * m2 * m);
  return res;
}

vec3 fresnelSchlickRoughness(float cosTheta, vec3 f0, float roughness) {
  float m = clamp(1.0 - cosTheta, 0.0, 1.0);
  float m2 = m * m;
  vec3 maxRef = max(vec3(1.0 - roughness), f0);
  vec3 res = f0 + (maxRef - f0) * (m2 * m2 * m);
  return res;
}

vec3 applyAerialPerspective(
  vec3 baseColor,
  vec3 viewDir,
  float distM,
  vec3 sunDir,
  vec3 fogColor,
  vec3 sunColor,
  float fogDensity,
  float sunsetFactor,
  float nightFactor
) {
  // Rayleigh + Mie coastal haze tuned for Mumbai humidity
  float rayleighT = 1.0 - exp(-distM * fogDensity * 1.15);
  float heightScale = mix(1.0, 0.55, smoothstep(10.0, 120.0, uCameraPos.y));
  float miePhase = pow(max(dot(-viewDir, sunDir), 0.0), 6.0);
  vec3 mieTint = mix(vec3(0.92, 0.94, 0.98), sunColor, 0.45 + 0.4 * sunsetFactor);
  vec3 hazeCol = mix(fogColor, mieTint, clamp(miePhase * 0.42 * (1.0 - nightFactor * 0.8), 0.0, 0.65));
  vec3 res = mix(baseColor, hazeCol, clamp(rayleighT * heightScale, 0.0, 0.96));
  return res;
}

void main() {
  float rawDepth = textureLod(tDepth, vUv, 0.0).r;
  if (rawDepth >= 0.999995) {
    // Preserve cleared background so forward sky dome renders behind deferred geometry
    discard;
  }

  vec4 rt0 = textureLod(tAlbedoAo, vUv, 0.0);
  vec4 rt1 = textureLod(tNormalRoughMetal, vUv, 0.0);
  vec4 rt2 = textureLod(tEmissiveFlags, vUv, 0.0);

  vec3 albedo = max(rt0.rgb, vec3(0.0));
  float bakedAo = clamp(rt0.a, 0.0, 1.0);
  vec3 N = octDecode(rt1.rg);
  float roughness = clamp(rt1.b, 0.04, 1.0);
  float metalness = clamp(rt1.a, 0.0, 1.0);
  vec3 emissive = max(rt2.rgb, vec3(0.0));
  float matFlag = rt2.a;

  // Unlit / debug visualization mode (materialFlag >= 0.90)
  if (matFlag >= 0.90 || uDebugColorMode != 0) {
    fragColor = vec4(albedo + emissive, 1.0);
    return;
  }

  bool isFoliage = matFlag >= 0.15 && matFlag < 0.375;
  bool isRoadWet = matFlag >= 0.375 && matFlag < 0.625;
  bool isGlass = matFlag >= 0.625 && matFlag < 0.90;

  vec3 worldPos = reconstructWorldPos(vUv, rawDepth, uInvViewProj);
  vec3 toCam = uCameraPos - worldPos;
  float distM = length(toCam);
  vec3 V = toCam / max(distM, 1e-4);
  vec3 L = normalize(uSunDir);
  vec3 H = normalize(V + L);

  float ndotv = max(dot(N, V), 0.001);
  float ndotlRaw = dot(N, L);
  float ndotl = max(ndotlRaw, 0.0);
  float ndoth = max(dot(N, H), 0.0);
  float hdotv = max(dot(H, V), 0.0);

  // Subtle wet-road puddle sheen reinforcement even beyond material roughness packing
  float wetBoost = isRoadWet ? clamp(uWetness * 0.75 + (1.0 - roughness) * 0.25, 0.0, 1.0) : 0.0;
  float effRoughness = isRoadWet ? mix(roughness, 0.08, wetBoost * 0.4) : roughness;
  vec3 baseF0 = isGlass ? vec3(0.08) : vec3(0.04);
  vec3 F0 = mix(baseF0, albedo, metalness);

  // Cascaded shadow visibility
  float viewDepth = linearizeDepth(rawDepth, uNear, uFar);
  float shadow = evaluateCsmShadow(
    tCsmAtlas,
    uCsmMatrices,
    uCsmAtlasRects,
    uCsmSplits,
    uCsmTexelSizes,
    uCsmCount,
    worldPos,
    N,
    viewDepth,
    max(ndotlRaw, 0.0),
    gl_FragCoord.xy,
    uCsmAtlasInvSize
  );

  // Direct Cook-Torrance GGX sun/moon contribution
  float D = distributionGgx(ndoth, effRoughness);
  float G = geometrySmith(ndotv, max(ndotl, 0.001), effRoughness);
  vec3 F = fresnelSchlick(hdotv, F0);
  vec3 specular = (D * G * F) / max(4.0 * ndotv * max(ndotl, 0.001), 1e-4);

  vec3 kD = (vec3(1.0) - F) * (1.0 - metalness);
  float diffuseLobe = isFoliage ? clamp((ndotlRaw + 0.35) / 1.35, 0.0, 1.0) : ndotl;
  vec3 radiance = uSunColor * uSunIntensity;
  vec3 direct = (kD * albedo / PI * diffuseLobe + specular * ndotl) * radiance * shadow;

  // Subsurface foliage back-lit glow when looking toward sun
  if (isFoliage) {
    float backScatter = pow(clamp(dot(V, -L), 0.0, 1.0), 3.0) * 0.32;
    direct += albedo * uSunColor * uSunIntensity * backScatter * mix(0.45, 1.0, shadow);
  }

  // GTAO + hemisphere sky visibility
  float gtaoAo = uGtaoEnabled != 0 ? textureLod(tGtao, vUv, 0.0).r : 1.0;
  float skyVis = computeSkyVisibility(N, bakedAo, gtaoAo);
  vec3 skyIrradiance = evaluateSkyHemisphere(N, uZenithColor, uHorizonColor, uGroundColor, skyVis);
  vec3 diffuseIbl = skyIrradiance * albedo * (1.0 - metalness) * 0.58;

  // Reflection probe IBL with roughness mipmap LOD
  vec3 R = reflect(-V, N);
  float mipLod = effRoughness * uEnvMaxLod;
  vec3 envSpec = textureLod(tEnvProbe, dirToEquirect(R), mipLod).rgb;
  vec3 Fenv = fresnelSchlickRoughness(ndotv, F0, effRoughness);
  float specScale = isGlass ? 1.35 : (isRoadWet ? (0.85 + 0.65 * wetBoost) : 0.72);
  float specOcc = mix(0.35, 1.0, skyVis);
  vec3 specIbl = envSpec * Fenv * specScale * specOcc;

  vec3 color = direct + diffuseIbl + specIbl + emissive;

  // Apply Rayleigh/Mie Mumbai coastal aerial perspective
  color = applyAerialPerspective(
    color,
    V,
    distM,
    L,
    uFogColor,
    uSunColor,
    uFogDensity,
    uSunsetFactor,
    uNightFactor
  );

  // Additive half-res volumetric sun shafts (when enabled)
  if (uVolumetricsEnabled != 0) {
    color += textureLod(tVolumetrics, vUv, 0.0).rgb;
  }

  fragColor = vec4(max(color, vec3(0.0)), 1.0);
}
`;

/**
 * Deferred Cook-Torrance GGX lighting target (HDR RGBA16F + hardware DepthTexture
 * matching G-buffer format so `gl.blitFramebuffer` copies depth cleanly for forward passes).
 */
export class DeferredLightingPass {
  readonly hdrTarget: THREE.WebGLRenderTarget;
  private readonly material: THREE.ShaderMaterial;
  private readonly scene: THREE.Scene;
  private readonly camera: THREE.OrthographicCamera;
  private readonly quadGeo: THREE.PlaneGeometry;
  private readonly invViewProjScratch = new THREE.Matrix4();
  private width: number;
  private height: number;
  private disposed = false;

  constructor(width: number, height: number) {
    this.width = Math.max(Math.floor(width), 2);
    this.height = Math.max(Math.floor(height), 2);

    const depthTexture = new THREE.DepthTexture(this.width, this.height, THREE.UnsignedIntType);
    depthTexture.format = THREE.DepthFormat;
    depthTexture.minFilter = THREE.NearestFilter;
    depthTexture.magFilter = THREE.NearestFilter;
    depthTexture.generateMipmaps = false;

    this.hdrTarget = new THREE.WebGLRenderTarget(this.width, this.height, {
      format: THREE.RGBAFormat,
      type: THREE.HalfFloatType,
      minFilter: THREE.LinearFilter,
      magFilter: THREE.LinearFilter,
      wrapS: THREE.ClampToEdgeWrapping,
      wrapT: THREE.ClampToEdgeWrapping,
      depthBuffer: true,
      stencilBuffer: false,
      depthTexture,
      generateMipmaps: false,
    });
    this.hdrTarget.texture.name = 'm7rDeferredHdr';
    this.hdrTarget.texture.colorSpace = THREE.LinearSRGBColorSpace;

    this.quadGeo = new THREE.PlaneGeometry(2, 2);
    this.camera = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1);

    this.material = new THREE.ShaderMaterial({
      glslVersion: THREE.GLSL3,
      vertexShader: FULLSCREEN_VERT_GLSL3,
      fragmentShader: LIGHTING_FRAG_GLSL3,
      depthTest: false,
      depthWrite: false,
      uniforms: {
        tAlbedoAo: { value: null },
        tNormalRoughMetal: { value: null },
        tEmissiveFlags: { value: null },
        tDepth: { value: null },
        tGtao: { value: null },
        tEnvProbe: { value: null },
        tCsmAtlas: { value: null },
        tVolumetrics: { value: null },
        uInvViewProj: { value: new THREE.Matrix4() },
        uCsmMatrices: {
          value: Array.from({ length: MAX_CSM_CASCADES }, () => new THREE.Matrix4()),
        },
        uCsmAtlasRects: {
          value: Array.from({ length: MAX_CSM_CASCADES }, () => new THREE.Vector4(0, 0, 1, 1)),
        },
        uCsmSplits: { value: new THREE.Vector4(20, 60, 140, 280) },
        uCsmTexelSizes: { value: new THREE.Vector4(0.1, 0.25, 0.5, 1.0) },
        uCsmAtlasInvSize: { value: new THREE.Vector2(1 / 2048, 1 / 2048) },
        uCsmCount: { value: 0 },
        uCameraPos: { value: new THREE.Vector3() },
        uSunDir: { value: new THREE.Vector3(0.46, 0.84, 0.3) },
        uSunColor: { value: new THREE.Color(0xfff2d8) },
        uSunIntensity: { value: 2.2 },
        uZenithColor: { value: new THREE.Color(0x1b60b0) },
        uHorizonColor: { value: new THREE.Color(0xc9dfee) },
        uGroundColor: { value: new THREE.Color(0x2b3340) },
        uFogColor: { value: new THREE.Color(0xc9dfee) },
        uFogDensity: { value: 0.0012 },
        uNightFactor: { value: 0 },
        uSunsetFactor: { value: 0 },
        uWetness: { value: 0 },
        uEnvMaxLod: { value: 6 },
        uGtaoEnabled: { value: 0 },
        uVolumetricsEnabled: { value: 0 },
        uDebugColorMode: { value: 0 },
        uNear: { value: 0.25 },
        uFar: { value: 3600 },
      },
    });

    this.scene = new THREE.Scene();
    this.scene.add(new THREE.Mesh(this.quadGeo, this.material));
  }

  resize(width: number, height: number): void {
    const nextW = Math.max(Math.floor(width), 2);
    const nextH = Math.max(Math.floor(height), 2);
    if (nextW === this.width && nextH === this.height) {
      return;
    }
    this.width = nextW;
    this.height = nextH;
    this.hdrTarget.setSize(nextW, nextH);
  }

  render(
    renderer: THREE.WebGLRenderer,
    albedoAoTex: THREE.Texture,
    normalRoughMetalTex: THREE.Texture,
    emissiveFlagsTex: THREE.Texture,
    depthTex: THREE.DepthTexture,
    gtaoTex: THREE.Texture | null,
    envProbeTex: THREE.Texture,
    envMaxLod: number,
    volumetricsTex: THREE.Texture | null,
    csm: CsmSystem | null,
    camera: THREE.PerspectiveCamera,
    ctx: DeferredFrameContext,
  ): void {
    this.invViewProjScratch
      .multiplyMatrices(camera.projectionMatrix, camera.matrixWorldInverse)
      .invert();

    const u = this.material.uniforms;
    u.tAlbedoAo!.value = albedoAoTex;
    u.tNormalRoughMetal!.value = normalRoughMetalTex;
    u.tEmissiveFlags!.value = emissiveFlagsTex;
    u.tDepth!.value = depthTex;
    u.tGtao!.value = gtaoTex ?? albedoAoTex;
    u.tEnvProbe!.value = envProbeTex;
    u.tVolumetrics!.value = volumetricsTex ?? albedoAoTex;
    u.uGtaoEnabled!.value = gtaoTex ? 1 : 0;
    u.uVolumetricsEnabled!.value = volumetricsTex ? 1 : 0;
    u.uEnvMaxLod!.value = envMaxLod;
    (u.uInvViewProj!.value as THREE.Matrix4).copy(this.invViewProjScratch);

    if (csm) {
      u.tCsmAtlas!.value = csm.getDepthTexture();
      const mats = u.uCsmMatrices!.value as THREE.Matrix4[];
      const rects = u.uCsmAtlasRects!.value as THREE.Vector4[];
      for (let i = 0; i < MAX_CSM_CASCADES; i++) {
        mats[i]!.copy(csm.matrices[i]!);
        rects[i]!.copy(csm.atlasRects[i]!);
      }
      (u.uCsmSplits!.value as THREE.Vector4).copy(csm.splitsVec);
      (u.uCsmTexelSizes!.value as THREE.Vector4).copy(csm.texelSizesVec);
      (u.uCsmAtlasInvSize!.value as THREE.Vector2).copy(csm.atlasInvSize);
      u.uCsmCount!.value = csm.getCascadeCount();
    } else {
      u.tCsmAtlas!.value = depthTex;
      u.uCsmCount!.value = 0;
    }

    (u.uCameraPos!.value as THREE.Vector3).copy(camera.position);
    (u.uSunDir!.value as THREE.Vector3).copy(ctx.sunDirection);
    (u.uSunColor!.value as THREE.Color).copy(ctx.sunColor);
    u.uSunIntensity!.value = ctx.sunIntensity;
    (u.uZenithColor!.value as THREE.Color).copy(ctx.zenithColor);
    (u.uHorizonColor!.value as THREE.Color).copy(ctx.horizonColor);
    (u.uGroundColor!.value as THREE.Color).copy(ctx.groundColor);
    (u.uFogColor!.value as THREE.Color).copy(ctx.fogColor);
    u.uFogDensity!.value = ctx.fogDensity;
    u.uNightFactor!.value = ctx.nightFactor;
    u.uSunsetFactor!.value = ctx.sunsetFactor;
    u.uWetness!.value = ctx.wetness;
    u.uDebugColorMode!.value = ctx.debugColorMode;
    u.uNear!.value = camera.near;
    u.uFar!.value = camera.far;

    const prevAutoClear = renderer.autoClear;
    renderer.autoClear = false;
    renderer.setRenderTarget(this.hdrTarget);
    renderer.setClearColor(ctx.fogColor, 1);
    renderer.clearColor();
    renderer.render(this.scene, this.camera);
    renderer.autoClear = prevAutoClear;
  }

  getEstimatedBytes(): number {
    // RGBA16F (8 bytes) + DepthTexture (4 bytes)
    return estimateRenderTargetBytes(this.width, this.height, 1, 8, 4);
  }

  dispose(): void {
    if (this.disposed) {
      return;
    }
    this.disposed = true;
    this.hdrTarget.depthTexture?.dispose();
    this.hdrTarget.dispose();
    this.quadGeo.dispose();
    this.material.dispose();
  }
}
