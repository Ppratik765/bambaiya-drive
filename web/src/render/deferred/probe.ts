import * as THREE from 'three';
import {
  checkFramebufferComplete,
  estimateRenderTargetBytes,
  FULLSCREEN_VERT_GLSL3,
  type DeferredFrameContext,
} from './types.ts';

const PROBE_WIDTH = 256;
const PROBE_HEIGHT = 128;

const PROBE_FRAG_GLSL3 = /* glsl */ `
precision highp float;

in vec2 vUv;
out vec4 fragColor;

uniform vec3 uZenithColor;
uniform vec3 uHorizonColor;
uniform vec3 uGroundColor;
uniform vec3 uSunDir;
uniform vec3 uSunColor;
uniform vec3 uMoonDir;
uniform float uNightFactor;
uniform float uSunsetFactor;
uniform float uCloudCover;
uniform float uLightningFlash;

const float PI = 3.14159265;

vec3 dirFromEquirect(vec2 uv) {
  float phi = (uv.x - 0.5) * 2.0 * PI;
  float theta = (1.0 - uv.y) * PI;
  float sinT = sin(theta);
  vec3 res = vec3(sinT * cos(phi), cos(theta), sinT * sin(phi));
  return res;
}

void main() {
  vec3 dir = normalize(dirFromEquirect(vUv));
  float h = clamp(dir.y, -1.0, 1.0);

  vec3 col = mix(uHorizonColor, uZenithColor, pow(max(h, 0.0), 0.48));
  if (h < 0.0) {
    // Ground bounce mixes subtle warm urban concrete/road bounce with Arabian Sea dark tint
    vec3 bounce = mix(uHorizonColor * 0.52, uGroundColor, smoothstep(0.0, 0.42, -h));
    col = bounce;
  }

  vec3 sunN = normalize(uSunDir);
  float sunDot = max(dot(dir, sunN), 0.0);
  float mieGlow = pow(sunDot, 7.0) * (0.3 + 0.8 * uSunsetFactor) * (1.0 - 0.65 * uCloudCover);
  float sunDisc = smoothstep(0.996, 0.9992, sunDot) * smoothstep(-0.02, 0.03, h) * (1.0 - 0.8 * uCloudCover);
  vec3 amber = mix(vec3(1.0, 0.78, 0.48), vec3(1.0, 0.46, 0.16), uSunsetFactor);
  col += (amber * mieGlow + uSunColor * sunDisc * 4.0) * (1.0 - uNightFactor * 0.88);

  // Night city sky-glow keeps wet asphalt and glass buildings luminous
  float nightCityGlow = exp(-max(h, 0.0) * 4.5) * uNightFactor * 0.28;
  col += vec3(0.55, 0.36, 0.20) * nightCityGlow;

  float moonDot = max(dot(dir, normalize(uMoonDir)), 0.0);
  float moonVis = smoothstep(0.15, 0.75, uNightFactor) * smoothstep(-0.02, 0.06, h) * (1.0 - 0.75 * uCloudCover);
  col += vec3(0.8, 0.88, 1.0) * (pow(moonDot, 48.0) * 0.55) * moonVis;

  // Seamless horizon band and monsoon flash
  col = mix(col, uHorizonColor, exp(-abs(h) * 12.0) * 0.45);
  col += vec3(0.65, 0.75, 0.95) * uLightningFlash * (0.35 + 0.65 * smoothstep(0.0, 0.6, h));

  fragColor = vec4(max(col, vec3(0.0)), 1.0);
}
`;

/**
 * Procedural equirectangular reflection probe with roughness mipmap pyramid.
 * Supports swapping in a Phase B Poly Haven HDRI via `setEnvironmentTexture(tex)`.
 */
export class ReflectionProbe {
  readonly target: THREE.WebGLRenderTarget;
  readonly maxMipLevel: number;
  private readonly material: THREE.ShaderMaterial;
  private readonly scene: THREE.Scene;
  private readonly camera: THREE.OrthographicCamera;
  private readonly quadGeo: THREE.PlaneGeometry;
  private externalEnvTex: THREE.Texture | null = null;
  private dirty = true;
  private lastSunY = 99;
  private lastNight = -1;
  private lastCloud = -1;
  private lastFlash = -1;
  private readonly isHalfFloat: boolean;
  private disposed = false;

  constructor(renderer: THREE.WebGLRenderer) {
    this.maxMipLevel = Math.floor(Math.log2(Math.min(PROBE_WIDTH, PROBE_HEIGHT)));

    this.target = new THREE.WebGLRenderTarget(PROBE_WIDTH, PROBE_HEIGHT, {
      format: THREE.RGBAFormat,
      type: THREE.HalfFloatType,
      minFilter: THREE.LinearMipmapLinearFilter,
      magFilter: THREE.LinearFilter,
      wrapS: THREE.RepeatWrapping,
      wrapT: THREE.ClampToEdgeWrapping,
      depthBuffer: false,
      stencilBuffer: false,
      generateMipmaps: true,
    });
    this.target.texture.name = 'm7rReflectionProbe';
    this.target.texture.colorSpace = THREE.LinearSRGBColorSpace;

    let halfOk = checkFramebufferComplete(renderer, this.target);
    if (!halfOk) {
      this.target.texture.type = THREE.UnsignedByteType;
      this.target.texture.needsUpdate = true;
      halfOk = false;
    }
    this.isHalfFloat = halfOk;

    this.quadGeo = new THREE.PlaneGeometry(2, 2);
    this.camera = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1);
    this.material = new THREE.ShaderMaterial({
      glslVersion: THREE.GLSL3,
      vertexShader: FULLSCREEN_VERT_GLSL3,
      fragmentShader: PROBE_FRAG_GLSL3,
      depthTest: false,
      depthWrite: false,
      uniforms: {
        uZenithColor: { value: new THREE.Color(0x1b60b0) },
        uHorizonColor: { value: new THREE.Color(0xc9dfee) },
        uGroundColor: { value: new THREE.Color(0x2b3340) },
        uSunDir: { value: new THREE.Vector3(0.46, 0.84, 0.3) },
        uSunColor: { value: new THREE.Color(0xfff2d8) },
        uMoonDir: { value: new THREE.Vector3(-0.4, 0.8, -0.3) },
        uNightFactor: { value: 0 },
        uSunsetFactor: { value: 0 },
        uCloudCover: { value: 0.1 },
        uLightningFlash: { value: 0 },
      },
    });
    this.scene = new THREE.Scene();
    this.scene.add(new THREE.Mesh(this.quadGeo, this.material));
  }

  /**
   * Override the procedural probe with an external equirectangular HDRI texture
   * (e.g. Phase B Poly Haven sky). Pass `null` to restore procedural sky probe.
   */
  setEnvironmentTexture(tex: THREE.Texture | null): void {
    this.externalEnvTex = tex;
    if (!tex) {
      this.dirty = true;
    }
  }

  getProbeTexture(): THREE.Texture {
    return this.externalEnvTex ?? this.target.texture;
  }

  hasExternalEnvironment(): boolean {
    return this.externalEnvTex !== null;
  }

  markDirty(): void {
    this.dirty = true;
  }

  update(renderer: THREE.WebGLRenderer, ctx: DeferredFrameContext, force = false): void {
    if (this.externalEnvTex) {
      return;
    }

    const sunChanged = Math.abs(ctx.sunDirection.y - this.lastSunY) > 0.008;
    const nightChanged = Math.abs(ctx.nightFactor - this.lastNight) > 0.01;
    const cloudChanged = Math.abs(ctx.cloudCover - this.lastCloud) > 0.02;
    const flashChanged = Math.abs(ctx.lightningFlash - this.lastFlash) > 0.02;

    if (!force && !this.dirty && !sunChanged && !nightChanged && !cloudChanged && !flashChanged) {
      return;
    }

    this.dirty = false;
    this.lastSunY = ctx.sunDirection.y;
    this.lastNight = ctx.nightFactor;
    this.lastCloud = ctx.cloudCover;
    this.lastFlash = ctx.lightningFlash;

    const u = this.material.uniforms;
    (u.uZenithColor!.value as THREE.Color).copy(ctx.zenithColor);
    (u.uHorizonColor!.value as THREE.Color).copy(ctx.horizonColor);
    (u.uGroundColor!.value as THREE.Color).copy(ctx.groundColor);
    (u.uSunDir!.value as THREE.Vector3).copy(ctx.sunDirection);
    (u.uSunColor!.value as THREE.Color).copy(ctx.sunColor);
    (u.uMoonDir!.value as THREE.Vector3).copy(ctx.moonDirection);
    u.uNightFactor!.value = ctx.nightFactor;
    u.uSunsetFactor!.value = ctx.sunsetFactor;
    u.uCloudCover!.value = ctx.cloudCover;
    u.uLightningFlash!.value = ctx.lightningFlash;

    const prevTarget = renderer.getRenderTarget();
    renderer.setRenderTarget(this.target);
    renderer.render(this.scene, this.camera);
    renderer.setRenderTarget(prevTarget);
  }

  getEstimatedBytes(): number {
    const bpp = this.isHalfFloat ? 8 : 4;
    // Mipmap chain adds ~1/3 overhead
    return Math.ceil(estimateRenderTargetBytes(PROBE_WIDTH, PROBE_HEIGHT, 1, bpp) * 1.333);
  }

  dispose(): void {
    if (this.disposed) {
      return;
    }
    this.disposed = true;
    this.target.dispose();
    this.quadGeo.dispose();
    this.material.dispose();
  }
}
