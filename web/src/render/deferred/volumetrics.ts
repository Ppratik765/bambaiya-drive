import * as THREE from 'three';
import { MAX_CSM_CASCADES, type CsmSystem } from './csm.ts';
import {
  DEPTH_RECONSTRUCT_GLSL3,
  estimateRenderTargetBytes,
  FULLSCREEN_VERT_GLSL3,
  type DeferredFrameContext,
} from './types.ts';

const VOLUMETRICS_FRAG_GLSL3 = /* glsl */ `
precision highp float;

in vec2 vUv;
out vec4 fragColor;

uniform sampler2D tDepth;
uniform sampler2D tCsmAtlas;
uniform mat4 uInvViewProj;
uniform mat4 uCsmMatrices[4];
uniform vec4 uCsmAtlasRects[4];
uniform vec4 uCsmSplits;
uniform int uCsmCount;
uniform vec3 uCameraPos;
uniform vec3 uSunDir;
uniform vec3 uSunColor;
uniform float uSunIntensity;
uniform float uFogDensity;
uniform float uNightFactor;
uniform float uSunsetFactor;
uniform float uNear;
uniform float uFar;
uniform int uFrameIndex;

${DEPTH_RECONSTRUCT_GLSL3}

float interleavedGradientNoise(vec2 p) {
  float res = fract(52.9829189 * fract(dot(p, vec2(0.06711056, 0.00583715))));
  return res;
}

float henyeyGreenstein(float cosTheta, float g) {
  float g2 = g * g;
  float denom = max(1.0 + g2 - 2.0 * g * cosTheta, 0.05);
  float res = (1.0 - g2) / (4.0 * 3.14159265 * pow(denom, 1.5));
  return res;
}

float sampleShadowVisibility(vec3 worldPos, float viewDist) {
  float res = 1.0;
  if (uCsmCount > 0 && viewDist <= uCsmSplits[uCsmCount - 1]) {
    int idx = 0;
    if (uCsmCount > 1 && viewDist > uCsmSplits.x) idx = 1;
    if (uCsmCount > 2 && viewDist > uCsmSplits.y) idx = 2;
    if (uCsmCount > 3 && viewDist > uCsmSplits.z) idx = 3;

    vec4 lp = uCsmMatrices[idx] * vec4(worldPos, 1.0);
    vec3 proj = lp.xyz / max(lp.w, 1e-6);
    vec2 localUv = proj.xy * 0.5 + 0.5;
    float cmpZ = proj.z * 0.5 + 0.5;
    if (
      localUv.x > 0.0 && localUv.x < 1.0 &&
      localUv.y > 0.0 && localUv.y < 1.0 &&
      cmpZ > 0.0 && cmpZ < 1.0
    ) {
      vec4 rect = uCsmAtlasRects[idx];
      float mapDepth = textureLod(tCsmAtlas, rect.xy + localUv * rect.zw, 0.0).r;
      res = (cmpZ - 0.0012 <= mapDepth) ? 1.0 : 0.0;
    }
  }
  return res;
}

void main() {
  float rawDepth = textureLod(tDepth, vUv, 0.0).r;
  vec3 targetPos = reconstructWorldPos(vUv, min(rawDepth, 0.9995), uInvViewProj);
  vec3 rayVec = targetPos - uCameraPos;
  float maxRayDist = min(length(rayVec), 220.0);
  vec3 rayDir = rayVec / max(length(rayVec), 1e-4);

  vec3 sunN = normalize(uSunDir);
  float cosTheta = dot(rayDir, sunN);
  float phase = henyeyGreenstein(cosTheta, 0.68);
  float jitter = interleavedGradientNoise(gl_FragCoord.xy + float(uFrameIndex & 15) * 3.17);

  const int STEPS = 12;
  float stepLen = maxRayDist / float(STEPS);
  float accum = 0.0;

  for (int i = 0; i < STEPS; i++) {
    float dist = (float(i) + jitter) * stepLen;
    vec3 samplePos = uCameraPos + rayDir * dist;
    float vis = sampleShadowVisibility(samplePos, dist);
    // Mumbai coastal boundary layer haze concentrates near sea level
    float heightFalloff = exp(-max(samplePos.y, 0.0) * 0.018);
    accum += vis * heightFalloff;
  }

  float densityScale = clamp(uFogDensity * 220.0, 0.15, 1.8);
  float scatter = (accum / float(STEPS)) * (maxRayDist / 220.0) * phase * densityScale;
  float sunActive = smoothstep(-0.02, 0.14, sunN.y) * (1.0 - uNightFactor);
  float shaftBoost = mix(0.28, 0.85, uSunsetFactor);
  vec3 inscatter = uSunColor * uSunIntensity * scatter * shaftBoost * sunActive;

  fragColor = vec4(min(inscatter, vec3(2.0)), 1.0);
}
`;

/**
 * Half-resolution volumetric sun light shafts raymarched against CSM atlas depth.
 */
export class VolumetricsPass {
  private readonly target: THREE.WebGLRenderTarget;
  private readonly material: THREE.ShaderMaterial;
  private readonly scene: THREE.Scene;
  private readonly camera: THREE.OrthographicCamera;
  private readonly quadGeo: THREE.PlaneGeometry;
  private readonly invViewProjScratch = new THREE.Matrix4();
  private width: number;
  private height: number;
  private disposed = false;

  constructor(fullWidth: number, fullHeight: number) {
    this.width = Math.max(Math.floor(fullWidth * 0.5), 2);
    this.height = Math.max(Math.floor(fullHeight * 0.5), 2);

    this.target = new THREE.WebGLRenderTarget(this.width, this.height, {
      format: THREE.RGBAFormat,
      type: THREE.HalfFloatType,
      minFilter: THREE.LinearFilter,
      magFilter: THREE.LinearFilter,
      wrapS: THREE.ClampToEdgeWrapping,
      wrapT: THREE.ClampToEdgeWrapping,
      depthBuffer: false,
      stencilBuffer: false,
      generateMipmaps: false,
    });
    this.target.texture.name = 'm7rVolumetricsHalf';

    this.quadGeo = new THREE.PlaneGeometry(2, 2);
    this.camera = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1);

    this.material = new THREE.ShaderMaterial({
      glslVersion: THREE.GLSL3,
      vertexShader: FULLSCREEN_VERT_GLSL3,
      fragmentShader: VOLUMETRICS_FRAG_GLSL3,
      depthTest: false,
      depthWrite: false,
      uniforms: {
        tDepth: { value: null },
        tCsmAtlas: { value: null },
        uInvViewProj: { value: new THREE.Matrix4() },
        uCsmMatrices: {
          value: Array.from({ length: MAX_CSM_CASCADES }, () => new THREE.Matrix4()),
        },
        uCsmAtlasRects: {
          value: Array.from({ length: MAX_CSM_CASCADES }, () => new THREE.Vector4(0, 0, 1, 1)),
        },
        uCsmSplits: { value: new THREE.Vector4(20, 60, 140, 280) },
        uCsmCount: { value: 0 },
        uCameraPos: { value: new THREE.Vector3() },
        uSunDir: { value: new THREE.Vector3(0.46, 0.84, 0.3) },
        uSunColor: { value: new THREE.Color(0xfff2d8) },
        uSunIntensity: { value: 2.2 },
        uFogDensity: { value: 0.0012 },
        uNightFactor: { value: 0 },
        uSunsetFactor: { value: 0 },
        uNear: { value: 0.25 },
        uFar: { value: 3600 },
        uFrameIndex: { value: 0 },
      },
    });

    this.scene = new THREE.Scene();
    this.scene.add(new THREE.Mesh(this.quadGeo, this.material));
  }

  getTexture(): THREE.Texture {
    return this.target.texture;
  }

  resize(fullWidth: number, fullHeight: number): void {
    const nextW = Math.max(Math.floor(fullWidth * 0.5), 2);
    const nextH = Math.max(Math.floor(fullHeight * 0.5), 2);
    if (nextW === this.width && nextH === this.height) {
      return;
    }
    this.width = nextW;
    this.height = nextH;
    this.target.setSize(nextW, nextH);
  }

  render(
    renderer: THREE.WebGLRenderer,
    depthTexture: THREE.DepthTexture,
    csm: CsmSystem,
    camera: THREE.PerspectiveCamera,
    ctx: DeferredFrameContext,
    frameIndex: number,
  ): void {
    this.invViewProjScratch
      .multiplyMatrices(camera.projectionMatrix, camera.matrixWorldInverse)
      .invert();

    const u = this.material.uniforms;
    u.tDepth!.value = depthTexture;
    u.tCsmAtlas!.value = csm.getDepthTexture();
    (u.uInvViewProj!.value as THREE.Matrix4).copy(this.invViewProjScratch);

    const mats = u.uCsmMatrices!.value as THREE.Matrix4[];
    const rects = u.uCsmAtlasRects!.value as THREE.Vector4[];
    for (let i = 0; i < MAX_CSM_CASCADES; i++) {
      mats[i]!.copy(csm.matrices[i]!);
      rects[i]!.copy(csm.atlasRects[i]!);
    }
    (u.uCsmSplits!.value as THREE.Vector4).copy(csm.splitsVec);
    u.uCsmCount!.value = csm.getCascadeCount();
    (u.uCameraPos!.value as THREE.Vector3).copy(camera.position);
    (u.uSunDir!.value as THREE.Vector3).copy(ctx.sunDirection);
    (u.uSunColor!.value as THREE.Color).copy(ctx.sunColor);
    u.uSunIntensity!.value = ctx.sunIntensity;
    u.uFogDensity!.value = ctx.fogDensity;
    u.uNightFactor!.value = ctx.nightFactor;
    u.uSunsetFactor!.value = ctx.sunsetFactor;
    u.uNear!.value = camera.near;
    u.uFar!.value = camera.far;
    u.uFrameIndex!.value = frameIndex;

    const prevTarget = renderer.getRenderTarget();
    renderer.setRenderTarget(this.target);
    renderer.render(this.scene, this.camera);
    renderer.setRenderTarget(prevTarget);
  }

  getEstimatedBytes(): number {
    return estimateRenderTargetBytes(this.width, this.height, 1, 8);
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
