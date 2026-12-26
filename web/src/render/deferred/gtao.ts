import * as THREE from 'three';
import {
  DEPTH_RECONSTRUCT_GLSL3,
  estimateRenderTargetBytes,
  FULLSCREEN_VERT_GLSL3,
  OCTAHEDRAL_GLSL3,
} from './types.ts';

const GTAO_FRAG_GLSL3 = /* glsl */ `
precision highp float;

in vec2 vUv;
out vec4 fragColor;

uniform sampler2D tDepth;
uniform sampler2D tNormalRoughMetal;
uniform mat4 uInvProj;
uniform mat4 uViewMatrix;
uniform vec2 uTexelSize;
uniform float uNear;
uniform float uFar;
uniform float uRadius;
uniform float uBias;
uniform float uIntensity;
uniform int uFrameIndex;

${OCTAHEDRAL_GLSL3}
${DEPTH_RECONSTRUCT_GLSL3}

float interleavedGradientNoise(vec2 p) {
  float res = fract(52.9829189 * fract(dot(p, vec2(0.06711056, 0.00583715))));
  return res;
}

float computeHorizonAo(
  vec2 uv,
  vec3 viewPos,
  vec3 viewNormal,
  float viewDepth,
  vec2 stepDir,
  float radiusPx
) {
  float occ = 0.0;
  float invRadSq = 1.0 / max(uRadius * uRadius, 1e-4);
  for (int s = 1; s <= 4; s++) {
    float frac = float(s) * 0.25;
    vec2 sampleUv = clamp(uv + stepDir * (frac * radiusPx) * uTexelSize, vec2(0.001), vec2(0.999));
    float sDepth = textureLod(tDepth, sampleUv, 0.0).r;
    if (sDepth < 0.99999) {
      vec3 sViewPos = reconstructViewPos(sampleUv, sDepth, uInvProj);
      vec3 delta = sViewPos - viewPos;
      float distSq = dot(delta, delta);
      if (distSq > 1e-5) {
        float dist = sqrt(distSq);
        float ndotd = dot(viewNormal, delta / dist) - uBias;
        float atten = clamp(1.0 - distSq * invRadSq, 0.0, 1.0);
        occ = max(occ, clamp(ndotd, 0.0, 1.0) * atten);
      }
    }
  }
  float res = occ;
  return res;
}

void main() {
  float rawDepth = textureLod(tDepth, vUv, 0.0).r;
  float aoOut = 1.0;

  if (rawDepth < 0.99999) {
    vec3 viewPos = reconstructViewPos(vUv, rawDepth, uInvProj);
    float viewDepth = linearizeDepth(rawDepth, uNear, uFar);
    vec2 encN = textureLod(tNormalRoughMetal, vUv, 0.0).rg;
    vec3 worldNormal = octDecode(encN);
    vec3 viewNormal = normalize(mat3(uViewMatrix) * worldNormal);

    float noise = interleavedGradientNoise(gl_FragCoord.xy + float(uFrameIndex & 7) * 5.588238);
    float baseAngle = noise * 3.14159265;
    float radiusPx = clamp((uRadius * 160.0) / max(viewDepth, 1.0), 3.0, 28.0);

    float totalOcc = 0.0;
    // 4 slice directions x opposite hemispheres (8 horizon rays)
    for (int i = 0; i < 4; i++) {
      float ang = baseAngle + float(i) * 0.78539816;
      vec2 dir = vec2(cos(ang), sin(ang));
      totalOcc += computeHorizonAo(vUv, viewPos, viewNormal, viewDepth, dir, radiusPx);
      totalOcc += computeHorizonAo(vUv, viewPos, viewNormal, viewDepth, -dir, radiusPx);
    }

    float avgOcc = totalOcc / 8.0;
    float distFade = 1.0 - smoothstep(140.0, 420.0, viewDepth);
    aoOut = clamp(1.0 - avgOcc * uIntensity * distFade, 0.12, 1.0);
  }

  fragColor = vec4(aoOut, rawDepth, 0.0, 1.0);
}
`;

const GTAO_DENOISE_FRAG_GLSL3 = /* glsl */ `
precision highp float;

in vec2 vUv;
out vec4 fragColor;

uniform sampler2D tAo;
uniform vec2 uDir;
uniform vec2 uTexelSize;
uniform float uNear;
uniform float uFar;

${DEPTH_RECONSTRUCT_GLSL3}

void main() {
  vec2 centerSample = textureLod(tAo, vUv, 0.0).rg;
  float centerAo = centerSample.r;
  float centerDepth = linearizeDepth(centerSample.g, uNear, uFar);

  float sum = centerAo * 0.28;
  float weightSum = 0.28;

  for (int i = -2; i <= 2; i++) {
    if (i != 0) {
      float fi = float(i);
      vec2 suv = clamp(vUv + uDir * fi * uTexelSize, vec2(0.001), vec2(0.999));
      vec2 s = textureLod(tAo, suv, 0.0).rg;
      float sd = linearizeDepth(s.g, uNear, uFar);
      float depthDiff = abs(sd - centerDepth) / max(centerDepth * 0.08, 0.35);
      float spatialW = exp(-(fi * fi) * 0.35);
      float depthW = exp(-depthDiff * depthDiff * 2.5);
      float w = spatialW * depthW;
      sum += s.r * w;
      weightSum += w;
    }
  }

  float aoOut = clamp(sum / max(weightSum, 1e-4), 0.12, 1.0);
  fragColor = vec4(aoOut, centerSample.g, 0.0, 1.0);
}
`;

/**
 * Horizon-based GTAO with 2-pass separable depth-aware bilateral denoise.
 * Half-res on Medium/High, full-res on Ultra.
 */
export class GtaoPass {
  private readonly rawTarget: THREE.WebGLRenderTarget;
  private readonly tempTarget: THREE.WebGLRenderTarget;
  private readonly outTarget: THREE.WebGLRenderTarget;
  private readonly aoMat: THREE.ShaderMaterial;
  private readonly denoiseMat: THREE.ShaderMaterial;
  private readonly aoScene: THREE.Scene;
  private readonly denoiseScene: THREE.Scene;
  private readonly camera: THREE.OrthographicCamera;
  private readonly quadGeo: THREE.PlaneGeometry;
  private readonly invProjScratch = new THREE.Matrix4();
  private width: number;
  private height: number;
  private fullRes: boolean;
  private disposed = false;

  constructor(fullWidth: number, fullHeight: number, fullRes: boolean) {
    this.fullRes = fullRes;
    const scale = fullRes ? 1 : 0.5;
    this.width = Math.max(Math.floor(fullWidth * scale), 2);
    this.height = Math.max(Math.floor(fullHeight * scale), 2);

    const opts: THREE.RenderTargetOptions = {
      format: THREE.RGBAFormat,
      type: THREE.HalfFloatType,
      minFilter: THREE.LinearFilter,
      magFilter: THREE.LinearFilter,
      wrapS: THREE.ClampToEdgeWrapping,
      wrapT: THREE.ClampToEdgeWrapping,
      depthBuffer: false,
      stencilBuffer: false,
      generateMipmaps: false,
    };

    this.rawTarget = new THREE.WebGLRenderTarget(this.width, this.height, opts);
    this.tempTarget = new THREE.WebGLRenderTarget(this.width, this.height, opts);
    this.outTarget = new THREE.WebGLRenderTarget(this.width, this.height, opts);
    this.rawTarget.texture.name = 'gtaoRaw';
    this.tempTarget.texture.name = 'gtaoDenoiseH';
    this.outTarget.texture.name = 'gtaoFinal';

    this.quadGeo = new THREE.PlaneGeometry(2, 2);
    this.camera = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1);

    this.aoMat = new THREE.ShaderMaterial({
      glslVersion: THREE.GLSL3,
      vertexShader: FULLSCREEN_VERT_GLSL3,
      fragmentShader: GTAO_FRAG_GLSL3,
      depthTest: false,
      depthWrite: false,
      uniforms: {
        tDepth: { value: null },
        tNormalRoughMetal: { value: null },
        uInvProj: { value: new THREE.Matrix4() },
        uViewMatrix: { value: new THREE.Matrix4() },
        uTexelSize: { value: new THREE.Vector2(1 / this.width, 1 / this.height) },
        uNear: { value: 0.25 },
        uFar: { value: 3600 },
        uRadius: { value: 2.2 },
        uBias: { value: 0.12 },
        uIntensity: { value: 1.35 },
        uFrameIndex: { value: 0 },
      },
    });

    this.denoiseMat = new THREE.ShaderMaterial({
      glslVersion: THREE.GLSL3,
      vertexShader: FULLSCREEN_VERT_GLSL3,
      fragmentShader: GTAO_DENOISE_FRAG_GLSL3,
      depthTest: false,
      depthWrite: false,
      uniforms: {
        tAo: { value: this.rawTarget.texture },
        uDir: { value: new THREE.Vector2(1, 0) },
        uTexelSize: { value: new THREE.Vector2(1 / this.width, 1 / this.height) },
        uNear: { value: 0.25 },
        uFar: { value: 3600 },
      },
    });

    this.aoScene = new THREE.Scene();
    this.aoScene.add(new THREE.Mesh(this.quadGeo, this.aoMat));
    this.denoiseScene = new THREE.Scene();
    this.denoiseScene.add(new THREE.Mesh(this.quadGeo, this.denoiseMat));
  }

  getTexture(): THREE.Texture {
    return this.outTarget.texture;
  }

  setResolutionMode(fullWidth: number, fullHeight: number, fullRes: boolean): void {
    this.fullRes = fullRes;
    this.resize(fullWidth, fullHeight);
  }

  resize(fullWidth: number, fullHeight: number): void {
    const scale = this.fullRes ? 1 : 0.5;
    const nextW = Math.max(Math.floor(fullWidth * scale), 2);
    const nextH = Math.max(Math.floor(fullHeight * scale), 2);
    if (nextW === this.width && nextH === this.height) {
      return;
    }
    this.width = nextW;
    this.height = nextH;
    this.rawTarget.setSize(nextW, nextH);
    this.tempTarget.setSize(nextW, nextH);
    this.outTarget.setSize(nextW, nextH);
    (this.aoMat.uniforms.uTexelSize!.value as THREE.Vector2).set(1 / nextW, 1 / nextH);
    (this.denoiseMat.uniforms.uTexelSize!.value as THREE.Vector2).set(1 / nextW, 1 / nextH);
  }

  render(
    renderer: THREE.WebGLRenderer,
    depthTexture: THREE.DepthTexture,
    normalRoughMetalTexture: THREE.Texture,
    camera: THREE.PerspectiveCamera,
    frameIndex: number,
  ): void {
    this.invProjScratch.copy(camera.projectionMatrix).invert();

    const aoU = this.aoMat.uniforms;
    aoU.tDepth!.value = depthTexture;
    aoU.tNormalRoughMetal!.value = normalRoughMetalTexture;
    (aoU.uInvProj!.value as THREE.Matrix4).copy(this.invProjScratch);
    (aoU.uViewMatrix!.value as THREE.Matrix4).copy(camera.matrixWorldInverse);
    aoU.uNear!.value = camera.near;
    aoU.uFar!.value = camera.far;
    aoU.uFrameIndex!.value = frameIndex;

    const prevTarget = renderer.getRenderTarget();

    // Pass 1: horizon-based GTAO
    renderer.setRenderTarget(this.rawTarget);
    renderer.render(this.aoScene, this.camera);

    // Pass 2: bilateral horizontal denoise
    const denU = this.denoiseMat.uniforms;
    denU.uNear!.value = camera.near;
    denU.uFar!.value = camera.far;
    denU.tAo!.value = this.rawTarget.texture;
    (denU.uDir!.value as THREE.Vector2).set(1, 0);
    renderer.setRenderTarget(this.tempTarget);
    renderer.render(this.denoiseScene, this.camera);

    // Pass 3: bilateral vertical denoise
    denU.tAo!.value = this.tempTarget.texture;
    (denU.uDir!.value as THREE.Vector2).set(0, 1);
    renderer.setRenderTarget(this.outTarget);
    renderer.render(this.denoiseScene, this.camera);

    renderer.setRenderTarget(prevTarget);
  }

  getEstimatedBytes(): number {
    return estimateRenderTargetBytes(this.width, this.height, 3, 8);
  }

  dispose(): void {
    if (this.disposed) {
      return;
    }
    this.disposed = true;
    this.rawTarget.dispose();
    this.tempTarget.dispose();
    this.outTarget.dispose();
    this.quadGeo.dispose();
    this.aoMat.dispose();
    this.denoiseMat.dispose();
  }
}
