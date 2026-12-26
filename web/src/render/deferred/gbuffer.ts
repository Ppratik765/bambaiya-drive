import * as THREE from 'three';
import {
  checkFramebufferComplete,
  estimateRenderTargetBytes,
  M7R_PASS_USER_DATA_KEY,
} from './types.ts';

/**
 * Exact G-buffer MRT attachment indices matching ADR-0009 and Phase A contract.
 * - RT0 (gAlbedoAo):         rgb = linear albedo, a = baked/micro AO (0..1)
 * - RT1 (gNormalRoughMetal): rg = oct world normal [0,1], b = roughness, a = metalness
 * - RT2 (gEmissiveFlags):    rgb = linear HDR emissive, a = materialFlags
 * - RT3 (gVelocity):         rg = screen-space velocity (currNdc - prevNdc) * 0.5, ba = (0,1)
 */
export const GBUFFER_RT_ALBEDO_AO = 0;
export const GBUFFER_RT_NORMAL_ROUGH_METAL = 1;
export const GBUFFER_RT_EMISSIVE_FLAGS = 2;
export const GBUFFER_RT_VELOCITY = 3;
export const GBUFFER_ATTACHMENT_COUNT = 4;

/**
 * Returns true if a material is a GLSL3 MRT-compatible G-buffer material.
 * Standard Three.js materials (MeshStandardMaterial, etc.) return false so they
 * never render black into the 4-attachment MRT pass.
 */
export function isDeferredGbufferMaterial(material: THREE.Material | THREE.Material[]): boolean {
  if (Array.isArray(material)) {
    if (material.length === 0) {
      return false;
    }
    for (let i = 0; i < material.length; i++) {
      const m = material[i];
      if (!m || !isDeferredGbufferMaterial(m)) {
        return false;
      }
    }
    return true;
  }
  const ud = material.userData as { m7rGbuffer?: boolean; m7rPass?: string } | undefined;
  if (ud?.m7rPass === 'forward-transparent' || ud?.m7rGbuffer === false) {
    return false;
  }
  if (ud?.m7rGbuffer === true) {
    return true;
  }
  const sm = material as THREE.ShaderMaterial;
  // RawShaderMaterial extends ShaderMaterial in Three.js, so isShaderMaterial covers both.
  if (sm.glslVersion === THREE.GLSL3 && sm.isShaderMaterial) {
    return true;
  }
  return false;
}

/**
 * Pre-allocated reusable container for zero-allocation per-frame scene segregation.
 */
export interface ScenePassLists {
  readonly gbufferObjects: THREE.Object3D[];
  readonly forwardObjects: THREE.Object3D[];
  readonly savedObjects: THREE.Object3D[];
  readonly savedVisible: boolean[];
  readonly traversalStack: THREE.Object3D[];
}

export function createScenePassLists(): ScenePassLists {
  return {
    gbufferObjects: [],
    forwardObjects: [],
    savedObjects: [],
    savedVisible: [],
    traversalStack: [],
  };
}

/**
 * Determines whether a renderable object belongs in the G-buffer MRT pass or
 * the depth-tested forward composite pass.
 */
export function classifyObjectPass(obj: THREE.Object3D): 'gbuffer' | 'forward' {
  const ud = obj.userData as Record<string, unknown> | undefined;
  const tag = ud?.[M7R_PASS_USER_DATA_KEY];
  if (tag !== 'gbuffer') {
    return 'forward';
  }
  const mesh = obj as THREE.Mesh;
  if (!mesh.material) {
    return 'forward';
  }
  return isDeferredGbufferMaterial(mesh.material) ? 'gbuffer' : 'forward';
}

/**
 * Iteratively traverses visible scene renderables and partitions them into
 * `gbufferObjects` and `forwardObjects` with zero heap allocations.
 */
export function collectScenePasses(scene: THREE.Scene, lists: ScenePassLists): void {
  const gbuf = lists.gbufferObjects;
  const fwd = lists.forwardObjects;
  const savedObj = lists.savedObjects;
  const savedVis = lists.savedVisible;
  const stack = lists.traversalStack;

  gbuf.length = 0;
  fwd.length = 0;
  savedObj.length = 0;
  savedVis.length = 0;
  stack.length = 0;

  if (!scene.visible) {
    return;
  }

  for (let i = scene.children.length - 1; i >= 0; i--) {
    const child = scene.children[i];
    if (child && child.visible) {
      stack.push(child);
    }
  }

  while (stack.length > 0) {
    const node = stack.pop()!;
    if (!node.visible) {
      continue;
    }

    const asRenderable = node as THREE.Object3D & {
      isMesh?: boolean;
      isPoints?: boolean;
      isLine?: boolean;
      isSprite?: boolean;
      material?: THREE.Material | THREE.Material[];
    };

    const isLeafRenderable =
      asRenderable.isMesh === true ||
      asRenderable.isPoints === true ||
      asRenderable.isLine === true ||
      asRenderable.isSprite === true;

    if (isLeafRenderable) {
      savedObj.push(node);
      savedVis.push(node.visible);
      if (asRenderable.isMesh === true && classifyObjectPass(node) === 'gbuffer') {
        gbuf.push(node);
      } else {
        fwd.push(node);
      }
    }

    const children = node.children;
    for (let i = children.length - 1; i >= 0; i--) {
      const child = children[i];
      if (child && child.visible) {
        stack.push(child);
      }
    }
  }
}

export function setPassVisibility(lists: ScenePassLists, activePass: 'gbuffer' | 'forward'): void {
  const gbuf = lists.gbufferObjects;
  const fwd = lists.forwardObjects;
  const showGbuf = activePass === 'gbuffer';
  for (let i = 0; i < gbuf.length; i++) {
    gbuf[i]!.visible = showGbuf;
  }
  for (let i = 0; i < fwd.length; i++) {
    fwd[i]!.visible = !showGbuf;
  }
}

export function restoreSceneVisibility(lists: ScenePassLists): void {
  const savedObj = lists.savedObjects;
  const savedVis = lists.savedVisible;
  for (let i = 0; i < savedObj.length; i++) {
    savedObj[i]!.visible = savedVis[i]!;
  }
}

/**
 * Manages the 4-attachment WebGL2 MRT G-buffer render target + hardware DepthTexture.
 * Falls back RT0 to UnsignedByteType if HalfFloat MRT fails framebuffer completeness.
 */
export class GBufferManager {
  readonly target: THREE.WebGLRenderTarget;
  readonly rt0FallbackUnsignedByte: boolean;
  private width: number;
  private height: number;
  private disposed = false;

  constructor(renderer: THREE.WebGLRenderer, width: number, height: number) {
    this.width = Math.max(Math.floor(width), 2);
    this.height = Math.max(Math.floor(height), 2);

    const depthTexture = new THREE.DepthTexture(this.width, this.height, THREE.UnsignedIntType);
    depthTexture.format = THREE.DepthFormat;
    depthTexture.minFilter = THREE.NearestFilter;
    depthTexture.magFilter = THREE.NearestFilter;
    depthTexture.generateMipmaps = false;

    this.target = new THREE.WebGLRenderTarget(this.width, this.height, {
      count: GBUFFER_ATTACHMENT_COUNT,
      type: THREE.HalfFloatType,
      format: THREE.RGBAFormat,
      minFilter: THREE.NearestFilter,
      magFilter: THREE.NearestFilter,
      wrapS: THREE.ClampToEdgeWrapping,
      wrapT: THREE.ClampToEdgeWrapping,
      depthBuffer: true,
      stencilBuffer: false,
      depthTexture,
      generateMipmaps: false,
    });

    const names = ['gAlbedoAo', 'gNormalRoughMetal', 'gEmissiveFlags', 'gVelocity'];
    for (let i = 0; i < GBUFFER_ATTACHMENT_COUNT; i++) {
      const tex = this.target.textures[i];
      if (tex) {
        tex.name = names[i]!;
        tex.minFilter = THREE.NearestFilter;
        tex.magFilter = THREE.NearestFilter;
        tex.generateMipmaps = false;
        tex.colorSpace = THREE.NoColorSpace;
      }
    }

    let fallbackUsed = false;
    if (!checkFramebufferComplete(renderer, this.target)) {
      const rt0 = this.target.textures[GBUFFER_RT_ALBEDO_AO];
      if (rt0) {
        rt0.type = THREE.UnsignedByteType;
        rt0.needsUpdate = true;
      }
      fallbackUsed = true;
    }
    this.rt0FallbackUnsignedByte = fallbackUsed;
  }

  get albedoAoTexture(): THREE.Texture {
    return this.target.textures[GBUFFER_RT_ALBEDO_AO]!;
  }

  get normalRoughMetalTexture(): THREE.Texture {
    return this.target.textures[GBUFFER_RT_NORMAL_ROUGH_METAL]!;
  }

  get emissiveFlagsTexture(): THREE.Texture {
    return this.target.textures[GBUFFER_RT_EMISSIVE_FLAGS]!;
  }

  get velocityTexture(): THREE.Texture {
    return this.target.textures[GBUFFER_RT_VELOCITY]!;
  }

  get depthTexture(): THREE.DepthTexture {
    return this.target.depthTexture!;
  }

  getSize(): { readonly width: number; readonly height: number } {
    return { width: this.width, height: this.height };
  }

  resize(width: number, height: number): void {
    const nextW = Math.max(Math.floor(width), 2);
    const nextH = Math.max(Math.floor(height), 2);
    if (nextW === this.width && nextH === this.height) {
      return;
    }
    this.width = nextW;
    this.height = nextH;
    this.target.setSize(nextW, nextH);
  }

  getEstimatedBytes(): number {
    // RT0 = 4 bytes if UnsignedByte fallback else 8 bytes (RGBA16F); RT1-3 = 8 bytes; Depth = 4 bytes
    const rt0Bytes = this.rt0FallbackUnsignedByte ? 4 : 8;
    const otherBytes = (GBUFFER_ATTACHMENT_COUNT - 1) * 8;
    return estimateRenderTargetBytes(this.width, this.height, 1, rt0Bytes + otherBytes, 4);
  }

  dispose(): void {
    if (this.disposed) {
      return;
    }
    this.disposed = true;
    this.target.depthTexture?.dispose();
    this.target.dispose();
  }
}
