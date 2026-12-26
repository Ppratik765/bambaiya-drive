import * as THREE from 'three';
import type { QualityPreset, RendererMode } from '../../core/worldInterfaces.ts';
import { CsmSystem } from './csm.ts';
import {
  collectScenePasses,
  createScenePassLists,
  GBufferManager,
  restoreSceneVisibility,
  setPassVisibility,
} from './gbuffer.ts';
import { GtaoPass } from './gtao.ts';
import { DeferredLightingPass } from './lightingPass.ts';
import { getHaltonJitterNdc, PostStack } from './postStack.ts';
import { ReflectionProbe } from './probe.ts';
import type {
  DeferredFrameContext,
  DeferredStats,
  SharedDeferredUniforms,
  ToneMapperMode,
} from './types.ts';
import { VolumetricsPass } from './volumetrics.ts';

export interface DeferredPipelineHandle {
  readonly enabled: boolean;
  getRendererMode(): RendererMode;
  setPreset(preset: QualityPreset): void;
  resize(width: number, height: number, pixelRatio: number): void;
  setToneMapper(mode: ToneMapperMode): void;
  getToneMapper(): ToneMapperMode;
  setEnvironmentTexture(tex: THREE.Texture | null): void;
  getProbeTexture(): THREE.Texture | null;
  getSharedUniforms(): SharedDeferredUniforms;
  syncFrameContext(ctx: DeferredFrameContext): void;
  resetTemporalHistory(): void;
  warmUp(
    scene: THREE.Scene,
    camera: THREE.PerspectiveCamera,
    onProgress?: (fraction: number, label: string) => void,
  ): Promise<void>;
  render(scene: THREE.Scene, camera: THREE.PerspectiveCamera): boolean;
  getStats(): DeferredStats;
  dispose(): void;
}

interface ActiveGpuResources {
  gbuffer: GBufferManager;
  csm: CsmSystem;
  probe: ReflectionProbe;
  gtao: GtaoPass;
  volumetrics: VolumetricsPass;
  lighting: DeferredLightingPass;
  post: PostStack;
}

/**
 * Full WebGL2 deferred rendering pipeline orchestrator.
 * - `low` (`rendererMode === 'forward'`): ZERO deferred RT allocations; `render()` returns `false`
 *   so `worldScene.ts` falls back to its lightweight forward path.
 * - `medium` / `high` / `ultra` (`rendererMode === 'deferred'`):
 *   CSM -> G-Buffer MRT -> Reflection Probe -> GTAO (+2-pass bilateral denoise) ->
 *   Volumetrics (optional half-res) -> Deferred Cook-Torrance GGX Lighting ->
 *   Hardware Depth Blit -> Forward Transparent/Fallback Composite ->
 *   Post Stack (TAA + Log-Luma Auto-Exposure + 4-mip Kawase Bloom + AgX/ACES + CAS).
 */
export class DeferredPipeline implements DeferredPipelineHandle {
  private readonly renderer: THREE.WebGLRenderer;
  private preset: QualityPreset;
  private width: number;
  private height: number;
  private pixelRatio = 1;
  private toneMapper: ToneMapperMode = 'agx';
  private externalEnvTex: THREE.Texture | null = null;
  private gpu: ActiveGpuResources | null = null;
  private disposed = false;

  private frameIndex = 0;
  private hasPrevViewProj = false;
  private readonly currViewProj = new THREE.Matrix4();
  private readonly jitterNdc = new THREE.Vector2();
  private readonly savedProj = new THREE.Matrix4();
  private readonly passLists = createScenePassLists();
  private readonly activePassesScratch: string[] = [];

  private readonly sharedUniforms: SharedDeferredUniforms = {
    uPrevViewProj: { value: new THREE.Matrix4() },
    uJitterOffset: { value: new THREE.Vector2() },
    uTimeSec: { value: 0 },
    uNightFactor: { value: 0 },
    uWetness: { value: 0 },
    uDebugColorMode: { value: 0 },
  };

  private readonly frameCtx: DeferredFrameContext = {
    timeSec: 0,
    dtSec: 0.016,
    nightFactor: 0,
    sunsetFactor: 0,
    wetness: 0,
    cloudCover: 0.1,
    debugColorMode: 0,
    sunDirection: new THREE.Vector3(0.46, 0.84, 0.3),
    sunColor: new THREE.Color(0xfff2d8),
    sunIntensity: 2.2,
    moonDirection: new THREE.Vector3(-0.4, 0.8, -0.3),
    zenithColor: new THREE.Color(0x1b60b0),
    horizonColor: new THREE.Color(0xc9dfee),
    groundColor: new THREE.Color(0x2b3340),
    fogColor: new THREE.Color(0xc9dfee),
    fogDensity: 0.0012,
    drawDistanceM: 1800,
    lightningFlash: 0,
  };

  constructor(
    renderer: THREE.WebGLRenderer,
    initialPreset: QualityPreset,
    width: number,
    height: number,
  ) {
    this.renderer = renderer;
    this.preset = initialPreset;
    this.width = Math.max(Math.floor(width), 2);
    this.height = Math.max(Math.floor(height), 2);
    this.pixelRatio = renderer.getPixelRatio() || 1;

    if (initialPreset.rendererMode === 'deferred') {
      this.allocateResources();
    }
  }

  get enabled(): boolean {
    return this.preset.rendererMode === 'deferred' && this.gpu !== null && !this.disposed;
  }

  getRendererMode(): RendererMode {
    return this.preset.rendererMode;
  }

  private getRenderSize(): { rw: number; rh: number } {
    return {
      rw: Math.max(Math.floor(this.width * this.pixelRatio), 2),
      rh: Math.max(Math.floor(this.height * this.pixelRatio), 2),
    };
  }

  private allocateResources(): void {
    if (this.gpu || this.disposed) {
      return;
    }
    const { rw, rh } = this.getRenderSize();
    const cascades = Math.max(1, Math.min(4, this.preset.shadowCascades));
    const fullGtao = this.preset.name === 'ultra';
    const csmTileSize = this.preset.name === 'medium' ? 512 : 1024;

    const gbuffer = new GBufferManager(this.renderer, rw, rh);
    const csm = new CsmSystem(cascades, this.preset.shadowDistanceM, csmTileSize);
    const probe = new ReflectionProbe(this.renderer);
    if (this.externalEnvTex) {
      probe.setEnvironmentTexture(this.externalEnvTex);
    }
    const gtao = new GtaoPass(rw, rh, fullGtao);
    const volumetrics = new VolumetricsPass(rw, rh);
    const lighting = new DeferredLightingPass(rw, rh);
    const post = new PostStack(rw, rh);
    post.setToneMapper(this.toneMapper);

    this.gpu = { gbuffer, csm, probe, gtao, volumetrics, lighting, post };
    this.hasPrevViewProj = false;
  }

  private releaseResources(): void {
    if (!this.gpu) {
      return;
    }
    this.gpu.gbuffer.dispose();
    this.gpu.csm.dispose();
    this.gpu.probe.dispose();
    this.gpu.gtao.dispose();
    this.gpu.volumetrics.dispose();
    this.gpu.lighting.dispose();
    this.gpu.post.dispose();
    this.gpu = null;
    this.hasPrevViewProj = false;
  }

  setPreset(preset: QualityPreset): void {
    const prevMode = this.preset.rendererMode;
    const prevCascades = this.preset.shadowCascades;
    const prevName = this.preset.name;
    this.preset = preset;

    if (preset.rendererMode === 'forward') {
      this.releaseResources();
      return;
    }

    if (!this.gpu) {
      this.allocateResources();
      return;
    }

    const { rw, rh } = this.getRenderSize();
    if (prevCascades !== preset.shadowCascades || prevName !== preset.name) {
      const csmTileSize = preset.name === 'medium' ? 512 : 1024;
      this.gpu.csm.dispose();
      this.gpu.csm = new CsmSystem(
        Math.max(1, Math.min(4, preset.shadowCascades)),
        preset.shadowDistanceM,
        csmTileSize,
      );
    } else {
      this.gpu.csm.updateConfig(preset.shadowCascades, preset.shadowDistanceM);
    }

    this.gpu.gtao.setResolutionMode(rw, rh, preset.name === 'ultra');
    if (prevMode !== preset.rendererMode) {
      this.gpu.post.resetHistory();
    }
  }

  resize(width: number, height: number, pixelRatio: number): void {
    this.width = Math.max(Math.floor(width), 2);
    this.height = Math.max(Math.floor(height), 2);
    this.pixelRatio = Math.max(pixelRatio || 1, 0.5);

    if (!this.gpu) {
      return;
    }
    const { rw, rh } = this.getRenderSize();
    this.gpu.gbuffer.resize(rw, rh);
    this.gpu.gtao.resize(rw, rh);
    this.gpu.volumetrics.resize(rw, rh);
    this.gpu.lighting.resize(rw, rh);
    this.gpu.post.resize(rw, rh);
    this.hasPrevViewProj = false;
  }

  setToneMapper(mode: ToneMapperMode): void {
    this.toneMapper = mode;
    this.gpu?.post.setToneMapper(mode);
  }

  getToneMapper(): ToneMapperMode {
    return this.toneMapper;
  }

  setEnvironmentTexture(tex: THREE.Texture | null): void {
    this.externalEnvTex = tex;
    this.gpu?.probe.setEnvironmentTexture(tex);
  }

  getProbeTexture(): THREE.Texture | null {
    if (this.externalEnvTex) {
      return this.externalEnvTex;
    }
    return this.gpu ? this.gpu.probe.getProbeTexture() : null;
  }

  getSharedUniforms(): SharedDeferredUniforms {
    return this.sharedUniforms;
  }

  syncFrameContext(ctx: DeferredFrameContext): void {
    const dst = this.frameCtx as {
      -readonly [K in keyof DeferredFrameContext]: DeferredFrameContext[K];
    };
    dst.timeSec = ctx.timeSec;
    dst.dtSec = ctx.dtSec;
    dst.nightFactor = ctx.nightFactor;
    dst.sunsetFactor = ctx.sunsetFactor;
    dst.wetness = ctx.wetness;
    dst.cloudCover = ctx.cloudCover;
    dst.debugColorMode = ctx.debugColorMode;
    dst.sunDirection.copy(ctx.sunDirection);
    dst.sunColor.copy(ctx.sunColor);
    dst.sunIntensity = ctx.sunIntensity;
    dst.moonDirection.copy(ctx.moonDirection);
    dst.zenithColor.copy(ctx.zenithColor);
    dst.horizonColor.copy(ctx.horizonColor);
    dst.groundColor.copy(ctx.groundColor);
    dst.fogColor.copy(ctx.fogColor);
    dst.fogDensity = ctx.fogDensity;
    dst.drawDistanceM = ctx.drawDistanceM;
    dst.lightningFlash = ctx.lightningFlash;

    this.sharedUniforms.uTimeSec.value = ctx.timeSec;
    this.sharedUniforms.uNightFactor.value = ctx.nightFactor;
    this.sharedUniforms.uWetness.value = ctx.wetness;
    this.sharedUniforms.uDebugColorMode.value = ctx.debugColorMode;
  }

  resetTemporalHistory(): void {
    this.hasPrevViewProj = false;
    this.gpu?.post.resetHistory();
  }

  async warmUp(
    scene: THREE.Scene,
    camera: THREE.PerspectiveCamera,
    onProgress?: (fraction: number, label: string) => void,
  ): Promise<void> {
    if (this.disposed) {
      return;
    }
    onProgress?.(0.15, 'Compiling scene shaders');
    await Promise.resolve();
    this.renderer.compile(scene, camera);

    if (!this.gpu) {
      onProgress?.(1.0, 'Forward mode ready');
      return;
    }

    onProgress?.(0.55, 'Priming reflection probe');
    await Promise.resolve();
    this.gpu.probe.update(this.renderer, this.frameCtx, true);

    onProgress?.(0.85, 'Priming deferred passes');
    await Promise.resolve();
    this.render(scene, camera);

    onProgress?.(1.0, 'Renderer ready');
  }

  private blitGbufferDepthToHdr(
    gbufTarget: THREE.WebGLRenderTarget,
    hdrTarget: THREE.WebGLRenderTarget,
  ): void {
    const gl = this.renderer.getContext() as WebGL2RenderingContext;
    const prevTarget = this.renderer.getRenderTarget();

    this.renderer.setRenderTarget(gbufTarget);
    const srcFbo = gl.getParameter(gl.FRAMEBUFFER_BINDING) as WebGLFramebuffer | null;
    this.renderer.setRenderTarget(hdrTarget);
    const dstFbo = gl.getParameter(gl.FRAMEBUFFER_BINDING) as WebGLFramebuffer | null;

    if (srcFbo && dstFbo) {
      const w = gbufTarget.width;
      const h = gbufTarget.height;
      gl.bindFramebuffer(gl.READ_FRAMEBUFFER, srcFbo);
      gl.bindFramebuffer(gl.DRAW_FRAMEBUFFER, dstFbo);
      gl.blitFramebuffer(0, 0, w, h, 0, 0, w, h, gl.DEPTH_BUFFER_BIT, gl.NEAREST);
      gl.bindFramebuffer(gl.FRAMEBUFFER, dstFbo);
    } else {
      this.renderer.clearDepth();
    }

    this.renderer.setRenderTarget(prevTarget);
  }

  render(scene: THREE.Scene, camera: THREE.PerspectiveCamera): boolean {
    if (!this.gpu || this.preset.rendererMode !== 'deferred' || this.disposed) {
      return false;
    }

    const gpu = this.gpu;
    const { rw, rh } = this.getRenderSize();
    camera.updateMatrixWorld();

    // Update unjittered view-proj for motion vectors BEFORE applying TAA jitter
    this.currViewProj.multiplyMatrices(camera.projectionMatrix, camera.matrixWorldInverse);
    if (!this.hasPrevViewProj) {
      this.sharedUniforms.uPrevViewProj.value.copy(this.currViewProj);
      this.hasPrevViewProj = true;
    }

    // Halton(2,3) camera sub-pixel jitter when TAA is enabled
    this.savedProj.copy(camera.projectionMatrix);
    if (this.preset.taaEnabled) {
      getHaltonJitterNdc(this.frameIndex, rw, rh, this.jitterNdc);
      this.sharedUniforms.uJitterOffset.value.copy(this.jitterNdc);
      camera.projectionMatrix.elements[8] =
        (camera.projectionMatrix.elements[8] ?? 0) + this.jitterNdc.x;
      camera.projectionMatrix.elements[9] =
        (camera.projectionMatrix.elements[9] ?? 0) + this.jitterNdc.y;
    } else {
      this.jitterNdc.set(0, 0);
      this.sharedUniforms.uJitterOffset.value.set(0, 0);
    }

    const lightDir =
      this.frameCtx.sunDirection.y > -0.02
        ? this.frameCtx.sunDirection
        : this.frameCtx.moonDirection;

    const prevAutoClear = this.renderer.autoClear;
    const prevToneMapping = this.renderer.toneMapping;
    const prevOutputColorSpace = this.renderer.outputColorSpace;
    const prevBackground = scene.background;

    // Segregate deferred GLSL3 MRT meshes from forward/transparent/fallback meshes
    collectScenePasses(scene, this.passLists);

    try {
      // Three.js WebGLBackground.render force-clears color+depth whenever scene.background
      // is a THREE.Color, ignoring autoClear=false and wiping the G-buffer / blitted depth.
      scene.background = null;

      // 1. Cascaded Shadow Maps (only gbuffer opaque casters)
      setPassVisibility(this.passLists, 'gbuffer');
      gpu.csm.render(this.renderer, scene, camera, lightDir, this.passLists.gbufferObjects);

      // 2. G-Buffer MRT pass (4 color attachments + hardware DepthTexture)
      this.renderer.toneMapping = THREE.NoToneMapping;
      this.renderer.setRenderTarget(gpu.gbuffer.target);
      this.renderer.setClearColor(0x000000, 0);
      this.renderer.clear(true, true, false);
      this.renderer.autoClear = false;
      if (this.passLists.gbufferObjects.length > 0) {
        this.renderer.render(scene, camera);
      }

      // 3. Procedural reflection probe (lazy update on sky/weather deltas)
      gpu.probe.update(this.renderer, this.frameCtx);

      // 4. GTAO + 2-pass bilateral denoise
      const useGtao = this.preset.gtaoEnabled;
      if (useGtao) {
        gpu.gtao.render(
          this.renderer,
          gpu.gbuffer.depthTexture,
          gpu.gbuffer.normalRoughMetalTexture,
          camera,
          this.frameIndex,
        );
      }

      // 5. Optional half-res volumetric sun shafts
      const useVolumetrics = this.preset.volumetricsEnabled;
      if (useVolumetrics) {
        gpu.volumetrics.render(
          this.renderer,
          gpu.gbuffer.depthTexture,
          gpu.csm,
          camera,
          this.frameCtx,
          this.frameIndex,
        );
      }

      // 6. Deferred Cook-Torrance GGX lighting -> HDR target (discards sky pixels)
      gpu.lighting.render(
        this.renderer,
        gpu.gbuffer.albedoAoTexture,
        gpu.gbuffer.normalRoughMetalTexture,
        gpu.gbuffer.emissiveFlagsTexture,
        gpu.gbuffer.depthTexture,
        useGtao ? gpu.gtao.getTexture() : null,
        gpu.probe.getProbeTexture(),
        gpu.probe.maxMipLevel,
        useVolumetrics ? gpu.volumetrics.getTexture() : null,
        gpu.csm,
        camera,
        this.frameCtx,
      );

      // 7. Blit hardware G-buffer depth into HDR target for exact forward occlusion
      this.blitGbufferDepthToHdr(gpu.gbuffer.target, gpu.lighting.hdrTarget);

      // 8. Forward transparent & fallback opaque pass (sky dome, sea, rain, glow, cars, peds)
      setPassVisibility(this.passLists, 'forward');
      this.renderer.autoClear = false;
      this.renderer.setRenderTarget(gpu.lighting.hdrTarget);
      if (this.passLists.forwardObjects.length > 0) {
        this.renderer.render(scene, camera);
      }

      // 9. Post stack: TAA -> Log-Luma Auto-Exposure -> 4-mip Kawase Bloom -> AgX/ACES + CAS
      gpu.post.render(this.renderer, gpu.lighting.hdrTarget.texture, gpu.gbuffer.velocityTexture, {
        taaEnabled: this.preset.taaEnabled,
        bloomEnabled: this.preset.bloomEnabled,
        nightFactor: this.frameCtx.nightFactor,
        sunsetFactor: this.frameCtx.sunsetFactor,
        dtSec: this.frameCtx.dtSec,
        outputTarget: null,
      });
    } finally {
      restoreSceneVisibility(this.passLists);
      scene.background = prevBackground;
      camera.projectionMatrix.copy(this.savedProj);
      this.renderer.autoClear = prevAutoClear;
      this.renderer.toneMapping = prevToneMapping;
      this.renderer.outputColorSpace = prevOutputColorSpace;
      this.renderer.setRenderTarget(null);
    }

    // Store unjittered matrix for next frame velocity calculation
    this.sharedUniforms.uPrevViewProj.value.copy(this.currViewProj);
    this.frameIndex = (this.frameIndex + 1) & 0x7fffffff;
    return true;
  }

  getStats(): DeferredStats {
    if (!this.gpu || this.preset.rendererMode !== 'deferred') {
      return {
        rendererMode: this.preset.rendererMode,
        rtMemoryMb: 0,
        activePasses: ['forward'],
        cascadeCount: 0,
        gbufferObjectCount: 0,
        forwardObjectCount: this.passLists.forwardObjects.length,
        rt0FallbackUnsignedByte: false,
        exposure: 1.0,
        jitterFrame: this.frameIndex,
      };
    }

    const bytes =
      this.gpu.gbuffer.getEstimatedBytes() +
      this.gpu.csm.getEstimatedBytes() +
      this.gpu.probe.getEstimatedBytes() +
      this.gpu.gtao.getEstimatedBytes() +
      this.gpu.volumetrics.getEstimatedBytes() +
      this.gpu.lighting.getEstimatedBytes() +
      this.gpu.post.getEstimatedBytes();

    this.activePassesScratch.length = 0;
    this.activePassesScratch.push('csm', 'gbuffer', 'probe');
    if (this.preset.gtaoEnabled) this.activePassesScratch.push('gtao');
    if (this.preset.volumetricsEnabled) this.activePassesScratch.push('volumetrics');
    this.activePassesScratch.push('lighting', 'forward-composite');
    if (this.preset.taaEnabled) this.activePassesScratch.push('taa');
    this.activePassesScratch.push('auto-exposure');
    if (this.preset.bloomEnabled) this.activePassesScratch.push('bloom');
    this.activePassesScratch.push(`tonemap-${this.toneMapper}`, 'cas');

    return {
      rendererMode: 'deferred',
      rtMemoryMb: bytes / (1024 * 1024),
      activePasses: this.activePassesScratch.slice(),
      cascadeCount: this.gpu.csm.getCascadeCount(),
      gbufferObjectCount: this.passLists.gbufferObjects.length,
      forwardObjectCount: this.passLists.forwardObjects.length,
      rt0FallbackUnsignedByte: this.gpu.gbuffer.rt0FallbackUnsignedByte,
      exposure: this.gpu.post.getExposure(),
      jitterFrame: this.frameIndex,
    };
  }

  dispose(): void {
    if (this.disposed) {
      return;
    }
    this.disposed = true;
    this.releaseResources();
  }
}
