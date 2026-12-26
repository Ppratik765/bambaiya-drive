import * as THREE from 'three';
import { estimateRenderTargetBytes, FULLSCREEN_VERT_GLSL3, type ToneMapperMode } from './types.ts';

/**
 * Halton low-discrepancy sequence generator in `[0, 1)`.
 */
export function halton(index: number, base: number): number {
  let result = 0;
  let f = 1 / base;
  let i = Math.max(1, Math.floor(index));
  while (i > 0) {
    result += f * (i % base);
    i = Math.floor(i / base);
    f /= base;
  }
  return result;
}

/**
 * Returns sub-pixel Halton(2,3) camera jitter mapped to clip-space NDC offset
 * (`[-0.5/width, +0.5/width]`, `[-0.5/height, +0.5/height]`). Zero allocations.
 */
export function getHaltonJitterNdc(
  frameIndex: number,
  width: number,
  height: number,
  out: THREE.Vector2,
): THREE.Vector2 {
  const seqIdx = (frameIndex % 8) + 1;
  const jx = (halton(seqIdx, 2) - 0.5) * 2.0; // [-1, 1] pixel-space * 0.5 => in [-0.5, 0.5] texel
  const jy = (halton(seqIdx, 3) - 0.5) * 2.0;
  out.set(jx / Math.max(width, 1), jy / Math.max(height, 1));
  return out;
}

const TAA_FRAG_GLSL3 = /* glsl */ `
precision highp float;

in vec2 vUv;
out vec4 fragColor;

uniform sampler2D tCurrent;
uniform sampler2D tHistory;
uniform sampler2D tVelocity;
uniform vec2 uTexelSize;
uniform float uBlendFactor;
uniform int uResetHistory;

vec3 rgbToYCoCg(vec3 c) {
  float y = dot(c, vec3(0.25, 0.5, 0.25));
  float co = dot(c, vec3(0.5, 0.0, -0.5));
  float cg = dot(c, vec3(-0.25, 0.5, -0.25));
  vec3 res = vec3(y, co, cg);
  return res;
}

vec3 yCoCgToRgb(vec3 c) {
  float t = c.x - c.z;
  float r = t + c.y;
  float g = c.x + c.z;
  float b = t - c.y;
  vec3 res = max(vec3(r, g, b), vec3(0.0));
  return res;
}

void main() {
  vec3 current = max(textureLod(tCurrent, vUv, 0.0).rgb, vec3(0.0));

  if (uResetHistory != 0) {
    fragColor = vec4(current, 1.0);
    return;
  }

  vec2 vel = textureLod(tVelocity, vUv, 0.0).rg;
  vec2 histUv = vUv - vel;

  if (histUv.x < 0.0 || histUv.x > 1.0 || histUv.y < 0.0 || histUv.y > 1.0) {
    fragColor = vec4(current, 1.0);
    return;
  }

  vec3 history = max(textureLod(tHistory, histUv, 0.0).rgb, vec3(0.0));

  // 3x3 neighborhood YCoCg variance clamp
  vec3 m1 = vec3(0.0);
  vec3 m2 = vec3(0.0);
  for (int y = -1; y <= 1; y++) {
    for (int x = -1; x <= 1; x++) {
      vec2 suv = clamp(vUv + vec2(float(x), float(y)) * uTexelSize, vec2(0.001), vec2(0.999));
      vec3 c = rgbToYCoCg(max(textureLod(tCurrent, suv, 0.0).rgb, vec3(0.0)));
      m1 += c;
      m2 += c * c;
    }
  }
  vec3 mu = m1 / 9.0;
  vec3 sigma = sqrt(max(m2 / 9.0 - mu * mu, vec3(0.0)));
  float gamma = 1.25;
  vec3 boxMin = mu - gamma * sigma;
  vec3 boxMax = mu + gamma * sigma;

  vec3 histY = clamp(rgbToYCoCg(history), boxMin, boxMax);
  vec3 clampedHist = yCoCgToRgb(histY);

  float speed = length(vel) * 40.0;
  float alpha = clamp(uBlendFactor + speed * 0.25, uBlendFactor, 0.65);
  vec3 resolved = mix(clampedHist, current, alpha);

  fragColor = vec4(resolved, 1.0);
}
`;

const LUMA_LOG_FRAG_GLSL3 = /* glsl */ `
precision highp float;

in vec2 vUv;
out vec4 fragColor;

uniform sampler2D tColor;

void main() {
  vec3 c = max(texture(tColor, vUv).rgb, vec3(0.0));
  float luma = dot(c, vec3(0.2126, 0.7152, 0.0722));
  float logL = log(clamp(luma, 0.001, 64.0));
  fragColor = vec4(logL, luma, 0.0, 1.0);
}
`;

const LUMA_DOWN_FRAG_GLSL3 = /* glsl */ `
precision highp float;

in vec2 vUv;
out vec4 fragColor;

uniform sampler2D tSrc;
uniform vec2 uTexelSize;

void main() {
  float sum = 0.0;
  sum += texture(tSrc, vUv + vec2(-uTexelSize.x, -uTexelSize.y)).r;
  sum += texture(tSrc, vUv + vec2(uTexelSize.x, -uTexelSize.y)).r;
  sum += texture(tSrc, vUv + vec2(-uTexelSize.x, uTexelSize.y)).r;
  sum += texture(tSrc, vUv + vec2(uTexelSize.x, uTexelSize.y)).r;
  fragColor = vec4(sum * 0.25, 0.0, 0.0, 1.0);
}
`;

const LUMA_ADAPT_FRAG_GLSL3 = /* glsl */ `
precision highp float;

in vec2 vUv;
out vec4 fragColor;

uniform sampler2D tAvgLogLuma;
uniform sampler2D tPrevExposure;
uniform float uDtSec;
uniform float uKeyValue;
uniform float uMinExposure;
uniform float uMaxExposure;
uniform int uReset;

void main() {
  float avgLogL = textureLod(tAvgLogLuma, vec2(0.5), 0.0).r;
  float avgLuma = clamp(exp(avgLogL), 0.02, 16.0);
  float targetExp = clamp(uKeyValue / avgLuma, uMinExposure, uMaxExposure);

  float finalExp = targetExp;
  if (uReset == 0) {
    float prevExp = clamp(textureLod(tPrevExposure, vec2(0.5), 0.0).r, uMinExposure, uMaxExposure);
    float rate = targetExp > prevExp ? 1.8 : 2.8;
    float alpha = 1.0 - exp(-uDtSec * rate);
    finalExp = mix(prevExp, targetExp, clamp(alpha, 0.02, 1.0));
  }
  fragColor = vec4(finalExp, avgLuma, 0.0, 1.0);
}
`;

const BLOOM_PREFILTER_FRAG_GLSL3 = /* glsl */ `
precision highp float;

in vec2 vUv;
out vec4 fragColor;

uniform sampler2D tColor;
uniform vec2 uTexelSize;
uniform float uThreshold;

void main() {
  vec3 c = texture(tColor, vUv).rgb * 0.25;
  c += texture(tColor, vUv + vec2(-uTexelSize.x, -uTexelSize.y)).rgb * 0.1875;
  c += texture(tColor, vUv + vec2(uTexelSize.x, -uTexelSize.y)).rgb * 0.1875;
  c += texture(tColor, vUv + vec2(-uTexelSize.x, uTexelSize.y)).rgb * 0.1875;
  c += texture(tColor, vUv + vec2(uTexelSize.x, uTexelSize.y)).rgb * 0.1875;
  float luma = dot(c, vec3(0.2126, 0.7152, 0.0722));
  float knee = 0.45;
  float soft = clamp((luma - uThreshold + knee) / (2.0 * knee), 0.0, 1.0);
  soft = soft * soft;
  float weight = max(luma - uThreshold, soft * knee) / max(luma, 1e-4);
  fragColor = vec4(max(c * clamp(weight, 0.0, 2.0), vec3(0.0)), 1.0);
}
`;

const KAWASE_DOWN_FRAG_GLSL3 = /* glsl */ `
precision highp float;

in vec2 vUv;
out vec4 fragColor;

uniform sampler2D tSrc;
uniform vec2 uHalfPixel;

void main() {
  vec3 sum = texture(tSrc, vUv).rgb * 4.0;
  sum += texture(tSrc, vUv - uHalfPixel).rgb;
  sum += texture(tSrc, vUv + uHalfPixel).rgb;
  sum += texture(tSrc, vUv + vec2(uHalfPixel.x, -uHalfPixel.y)).rgb;
  sum += texture(tSrc, vUv - vec2(uHalfPixel.x, -uHalfPixel.y)).rgb;
  fragColor = vec4(sum / 8.0, 1.0);
}
`;

const KAWASE_UP_FRAG_GLSL3 = /* glsl */ `
precision highp float;

in vec2 vUv;
out vec4 fragColor;

uniform sampler2D tSrc;
uniform sampler2D tBase;
uniform vec2 uHalfPixel;
uniform float uWeight;

void main() {
  vec3 sum = texture(tSrc, vUv + vec2(-uHalfPixel.x * 2.0, 0.0)).rgb;
  sum += texture(tSrc, vUv + vec2(-uHalfPixel.x, uHalfPixel.y)).rgb * 2.0;
  sum += texture(tSrc, vUv + vec2(0.0, uHalfPixel.y * 2.0)).rgb;
  sum += texture(tSrc, vUv + vec2(uHalfPixel.x, uHalfPixel.y)).rgb * 2.0;
  sum += texture(tSrc, vUv + vec2(uHalfPixel.x * 2.0, 0.0)).rgb;
  sum += texture(tSrc, vUv + vec2(uHalfPixel.x, -uHalfPixel.y)).rgb * 2.0;
  sum += texture(tSrc, vUv + vec2(0.0, -uHalfPixel.y * 2.0)).rgb;
  sum += texture(tSrc, vUv + vec2(-uHalfPixel.x, -uHalfPixel.y)).rgb * 2.0;
  vec3 base = texture(tBase, vUv).rgb;
  fragColor = vec4(base + (sum / 12.0) * uWeight, 1.0);
}
`;

const FINAL_COMPOSITE_FRAG_GLSL3 = /* glsl */ `
precision highp float;

in vec2 vUv;
out vec4 fragColor;

uniform sampler2D tColor;
uniform sampler2D tBloom;
uniform sampler2D tExposure;
uniform vec2 uTexelSize;
uniform float uBloomStrength;
uniform int uBloomEnabled;
uniform int uToneMapper; // 0 = AgX, 1 = ACES
uniform float uCasSharpness;
uniform float uExposureBias;

vec3 agxDefaultContrastApprox(vec3 x) {
  vec3 x2 = x * x;
  vec3 x4 = x2 * x2;
  vec3 res = + 15.5 * x4 * x2
    - 40.14 * x4 * x
    + 31.96 * x4
    - 6.868 * x2 * x
    + 0.4298 * x2
    + 0.1191 * x
    - 0.00232;
  return res;
}

vec3 toneMapAgx(vec3 color) {
  const mat3 agxIn = mat3(
    0.842479062253094, 0.0423282422610123, 0.0423756549057051,
    0.0784335999999992, 0.878468636469772, 0.0784336,
    0.0792237451477643, 0.0791661274605434, 0.879142973793104
  );
  const mat3 agxOut = mat3(
    1.19687900512017, -0.0528968517574562, -0.0529716355144438,
    -0.0980208811401368, 1.15190312990417, -0.0980434501171241,
    -0.0990297440797205, -0.0989611768448433, 1.15107367264116
  );

  vec3 val = agxIn * max(color, vec3(0.0));
  val = clamp(log2(max(val, vec3(1e-6))), -12.47393, 4.026069);
  val = (val - (-12.47393)) / (4.026069 - (-12.47393));
  val = agxDefaultContrastApprox(val);
  vec3 outCol = agxOut * val;
  // Convert AgX sigmoid output (display/sRGB-encoded) back to linear before final linearToSrgb()
  vec3 lin = pow(clamp(outCol, vec3(0.0), vec3(1.0)), vec3(2.2));
  vec3 res = lin;
  return res;
}

vec3 toneMapAces(vec3 color) {
  vec3 x = max(color, vec3(0.0)) * 0.6;
  vec3 num = x * (2.51 * x + 0.03);
  vec3 den = x * (2.43 * x + 0.59) + 0.14;
  vec3 res = clamp(num / max(den, vec3(1e-5)), vec3(0.0), vec3(1.0));
  return res;
}

vec3 linearToSrgb(vec3 c) {
  vec3 lo = c * 12.92;
  vec3 hi = 1.055 * pow(max(c, vec3(0.0)), vec3(1.0 / 2.4)) - 0.055;
  vec3 res = mix(lo, hi, step(vec3(0.0031308), c));
  return res;
}

vec3 sampleHdr(vec2 uv) {
  vec3 col = max(textureLod(tColor, clamp(uv, vec2(0.001), vec2(0.999)), 0.0).rgb, vec3(0.0));
  if (uBloomEnabled != 0) {
    col += max(textureLod(tBloom, uv, 0.0).rgb, vec3(0.0)) * uBloomStrength;
  }
  return col;
}

vec3 applyToneMap(vec3 hdr, float exposure) {
  vec3 exposed = hdr * exposure * uExposureBias;
  vec3 mapped = uToneMapper == 0 ? toneMapAgx(exposed) : toneMapAces(exposed);
  return mapped;
}

void main() {
  float exposure = clamp(textureLod(tExposure, vec2(0.5), 0.0).r, 0.35, 1.6);

  // Contrast Adaptive Sharpening (CAS) in post-tonemap perceptual space
  vec3 c = applyToneMap(sampleHdr(vUv), exposure);
  vec3 n = applyToneMap(sampleHdr(vUv + vec2(0.0, -uTexelSize.y)), exposure);
  vec3 s = applyToneMap(sampleHdr(vUv + vec2(0.0, uTexelSize.y)), exposure);
  vec3 w = applyToneMap(sampleHdr(vUv + vec2(-uTexelSize.x, 0.0)), exposure);
  vec3 e = applyToneMap(sampleHdr(vUv + vec2(uTexelSize.x, 0.0)), exposure);

  vec3 mn = min(min(min(n, s), min(w, e)), c);
  vec3 mx = max(max(max(n, s), max(w, e)), c);
  vec3 amp = clamp(min(mn, 1.0 - mx) / max(mx, vec3(1e-4)), vec3(0.0), vec3(1.0));
  amp = sqrt(amp);
  float peak = -1.0 / mix(8.0, 5.0, clamp(uCasSharpness, 0.0, 1.0));
  vec3 wgt = amp * peak;
  vec3 sharpened = clamp((c + (n + s + w + e) * wgt) / max(1.0 + 4.0 * wgt, vec3(1e-4)), vec3(0.0), vec3(1.0));

  fragColor = vec4(linearToSrgb(sharpened), 1.0);
}
`;

const BLOOM_MIPS = 4;

/**
 * Full M7R deferred post-processing stack:
 * 1. TAA with velocity reprojection & 3x3 YCoCg variance clamping
 * 2. GPU log-luminance auto-exposure with temporal adaptation
 * 3. 4-mip dual-filter Kawase bloom
 * 4. AgX (default) or ACES Filmic tone mapping + Contrast Adaptive Sharpening (CAS)
 */
export class PostStack {
  private width: number;
  private height: number;
  private toneMapper: ToneMapperMode = 'agx';
  private lastExposure = 1.0;
  private taaReset = true;
  private expReset = true;
  private histIdx = 0;
  private expIdx = 0;

  private readonly taaTargets: [THREE.WebGLRenderTarget, THREE.WebGLRenderTarget];
  private readonly lumaTargets: THREE.WebGLRenderTarget[]; // 64 -> 16 -> 4 -> 1
  private readonly exposureTargets: [THREE.WebGLRenderTarget, THREE.WebGLRenderTarget]; // 1x1 ping-pong
  private readonly bloomDownTargets: THREE.WebGLRenderTarget[] = [];
  private readonly bloomUpTargets: THREE.WebGLRenderTarget[] = [];

  private readonly quadGeo: THREE.PlaneGeometry;
  private readonly camera: THREE.OrthographicCamera;

  private readonly taaMat: THREE.ShaderMaterial;
  private readonly lumaLogMat: THREE.ShaderMaterial;
  private readonly lumaDownMat: THREE.ShaderMaterial;
  private readonly lumaAdaptMat: THREE.ShaderMaterial;
  private readonly bloomPreMat: THREE.ShaderMaterial;
  private readonly kawaseDownMat: THREE.ShaderMaterial;
  private readonly kawaseUpMat: THREE.ShaderMaterial;
  private readonly compositeMat: THREE.ShaderMaterial;

  private readonly taaScene: THREE.Scene;
  private readonly lumaLogScene: THREE.Scene;
  private readonly lumaDownScene: THREE.Scene;
  private readonly lumaAdaptScene: THREE.Scene;
  private readonly bloomPreScene: THREE.Scene;
  private readonly kawaseDownScene: THREE.Scene;
  private readonly kawaseUpScene: THREE.Scene;
  private readonly compositeScene: THREE.Scene;

  private disposed = false;

  constructor(width: number, height: number) {
    this.width = Math.max(Math.floor(width), 2);
    this.height = Math.max(Math.floor(height), 2);

    const hdrOpts: THREE.RenderTargetOptions = {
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

    this.taaTargets = [
      new THREE.WebGLRenderTarget(this.width, this.height, hdrOpts),
      new THREE.WebGLRenderTarget(this.width, this.height, hdrOpts),
    ];
    this.taaTargets[0].texture.name = 'm7rTaaA';
    this.taaTargets[1].texture.name = 'm7rTaaB';

    const lumaSizes = [64, 16, 4, 1];
    this.lumaTargets = lumaSizes.map((s) => {
      const rt = new THREE.WebGLRenderTarget(s, s, hdrOpts);
      rt.texture.name = `m7rLuma${s}`;
      return rt;
    });

    this.exposureTargets = [
      new THREE.WebGLRenderTarget(1, 1, hdrOpts),
      new THREE.WebGLRenderTarget(1, 1, hdrOpts),
    ];
    this.exposureTargets[0].texture.name = 'm7rExpA';
    this.exposureTargets[1].texture.name = 'm7rExpB';

    for (let i = 0; i < BLOOM_MIPS; i++) {
      const scale = Math.pow(0.5, i + 1);
      const mw = Math.max(Math.floor(this.width * scale), 1);
      const mh = Math.max(Math.floor(this.height * scale), 1);
      const dRt = new THREE.WebGLRenderTarget(mw, mh, hdrOpts);
      const uRt = new THREE.WebGLRenderTarget(mw, mh, hdrOpts);
      dRt.texture.name = `m7rBloomDown${i}`;
      uRt.texture.name = `m7rBloomUp${i}`;
      this.bloomDownTargets.push(dRt);
      this.bloomUpTargets.push(uRt);
    }

    this.quadGeo = new THREE.PlaneGeometry(2, 2);
    this.camera = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1);

    const makeMat = (
      fragmentShader: string,
      uniforms: Record<string, THREE.IUniform<unknown>>,
    ): THREE.ShaderMaterial =>
      new THREE.ShaderMaterial({
        glslVersion: THREE.GLSL3,
        vertexShader: FULLSCREEN_VERT_GLSL3,
        fragmentShader,
        depthTest: false,
        depthWrite: false,
        uniforms,
      });

    this.taaMat = makeMat(TAA_FRAG_GLSL3, {
      tCurrent: { value: null },
      tHistory: { value: null },
      tVelocity: { value: null },
      uTexelSize: { value: new THREE.Vector2(1 / this.width, 1 / this.height) },
      uBlendFactor: { value: 0.14 },
      uResetHistory: { value: 1 },
    });

    this.lumaLogMat = makeMat(LUMA_LOG_FRAG_GLSL3, {
      tColor: { value: null },
    });

    this.lumaDownMat = makeMat(LUMA_DOWN_FRAG_GLSL3, {
      tSrc: { value: null },
      uTexelSize: { value: new THREE.Vector2(1 / 64, 1 / 64) },
    });

    this.lumaAdaptMat = makeMat(LUMA_ADAPT_FRAG_GLSL3, {
      tAvgLogLuma: { value: null },
      tPrevExposure: { value: null },
      uDtSec: { value: 0.016 },
      uKeyValue: { value: 0.22 },
      uMinExposure: { value: 0.65 },
      uMaxExposure: { value: 1.35 },
      uReset: { value: 1 },
    });

    this.bloomPreMat = makeMat(BLOOM_PREFILTER_FRAG_GLSL3, {
      tColor: { value: null },
      uTexelSize: { value: new THREE.Vector2(1 / this.width, 1 / this.height) },
      uThreshold: { value: 1.15 },
    });

    this.kawaseDownMat = makeMat(KAWASE_DOWN_FRAG_GLSL3, {
      tSrc: { value: null },
      uHalfPixel: { value: new THREE.Vector2(0.002, 0.002) },
    });

    this.kawaseUpMat = makeMat(KAWASE_UP_FRAG_GLSL3, {
      tSrc: { value: null },
      tBase: { value: null },
      uHalfPixel: { value: new THREE.Vector2(0.002, 0.002) },
      uWeight: { value: 0.65 },
    });

    this.compositeMat = makeMat(FINAL_COMPOSITE_FRAG_GLSL3, {
      tColor: { value: null },
      tBloom: { value: this.bloomUpTargets[0]!.texture },
      tExposure: { value: this.exposureTargets[0].texture },
      uTexelSize: { value: new THREE.Vector2(1 / this.width, 1 / this.height) },
      uBloomStrength: { value: 0.16 },
      uBloomEnabled: { value: 1 },
      uToneMapper: { value: 0 },
      uCasSharpness: { value: 0.42 },
      uExposureBias: { value: 1.0 },
    });

    const wrapScene = (mat: THREE.ShaderMaterial): THREE.Scene => {
      const s = new THREE.Scene();
      s.add(new THREE.Mesh(this.quadGeo, mat));
      return s;
    };

    this.taaScene = wrapScene(this.taaMat);
    this.lumaLogScene = wrapScene(this.lumaLogMat);
    this.lumaDownScene = wrapScene(this.lumaDownMat);
    this.lumaAdaptScene = wrapScene(this.lumaAdaptMat);
    this.bloomPreScene = wrapScene(this.bloomPreMat);
    this.kawaseDownScene = wrapScene(this.kawaseDownMat);
    this.kawaseUpScene = wrapScene(this.kawaseUpMat);
    this.compositeScene = wrapScene(this.compositeMat);
  }

  setToneMapper(mode: ToneMapperMode): void {
    this.toneMapper = mode;
    this.compositeMat.uniforms.uToneMapper!.value = mode === 'agx' ? 0 : 1;
  }

  getToneMapper(): ToneMapperMode {
    return this.toneMapper;
  }

  resetHistory(): void {
    this.taaReset = true;
  }

  getExposure(): number {
    return this.lastExposure;
  }

  resize(width: number, height: number): void {
    const nextW = Math.max(Math.floor(width), 2);
    const nextH = Math.max(Math.floor(height), 2);
    if (nextW === this.width && nextH === this.height) {
      return;
    }
    this.width = nextW;
    this.height = nextH;

    this.taaTargets[0].setSize(nextW, nextH);
    this.taaTargets[1].setSize(nextW, nextH);
    (this.taaMat.uniforms.uTexelSize!.value as THREE.Vector2).set(1 / nextW, 1 / nextH);
    (this.bloomPreMat.uniforms.uTexelSize!.value as THREE.Vector2).set(1 / nextW, 1 / nextH);
    (this.compositeMat.uniforms.uTexelSize!.value as THREE.Vector2).set(1 / nextW, 1 / nextH);

    for (let i = 0; i < BLOOM_MIPS; i++) {
      const scale = Math.pow(0.5, i + 1);
      const mw = Math.max(Math.floor(nextW * scale), 1);
      const mh = Math.max(Math.floor(nextH * scale), 1);
      this.bloomDownTargets[i]!.setSize(mw, mh);
      this.bloomUpTargets[i]!.setSize(mw, mh);
    }

    this.taaReset = true;
  }

  render(
    renderer: THREE.WebGLRenderer,
    hdrColorTex: THREE.Texture,
    velocityTex: THREE.Texture,
    options: {
      readonly taaEnabled: boolean;
      readonly bloomEnabled: boolean;
      readonly nightFactor: number;
      readonly sunsetFactor?: number;
      readonly dtSec: number;
      readonly outputTarget?: THREE.WebGLRenderTarget | null;
    },
  ): void {
    const prevTarget = renderer.getRenderTarget();

    // 1. Optional TAA resolve
    let resolvedTex: THREE.Texture = hdrColorTex;
    if (options.taaEnabled) {
      const readIdx = this.histIdx;
      const writeIdx = 1 - readIdx;
      const taaU = this.taaMat.uniforms;
      taaU.tCurrent!.value = hdrColorTex;
      taaU.tHistory!.value = this.taaTargets[readIdx]!.texture;
      taaU.tVelocity!.value = velocityTex;
      taaU.uResetHistory!.value = this.taaReset ? 1 : 0;

      renderer.setRenderTarget(this.taaTargets[writeIdx]!);
      renderer.render(this.taaScene, this.camera);

      this.histIdx = writeIdx;
      this.taaReset = false;
      resolvedTex = this.taaTargets[writeIdx]!.texture;
    } else {
      this.taaReset = true;
    }

    // 2. GPU log-luminance auto-exposure pyramid + temporal adaptation
    this.lumaLogMat.uniforms.tColor!.value = resolvedTex;
    renderer.setRenderTarget(this.lumaTargets[0]!);
    renderer.render(this.lumaLogScene, this.camera);

    for (let i = 1; i < this.lumaTargets.length; i++) {
      const prevLuma = this.lumaTargets[i - 1]!;
      const nextLuma = this.lumaTargets[i]!;
      this.lumaDownMat.uniforms.tSrc!.value = prevLuma.texture;
      (this.lumaDownMat.uniforms.uTexelSize!.value as THREE.Vector2).set(
        0.5 / prevLuma.width,
        0.5 / prevLuma.height,
      );
      renderer.setRenderTarget(nextLuma);
      renderer.render(this.lumaDownScene, this.camera);
    }

    const sunsetFactor = options.sunsetFactor ?? 0;
    const expReadIdx = this.expIdx;
    const expWriteIdx = 1 - expReadIdx;
    const adaptU = this.lumaAdaptMat.uniforms;
    adaptU.tAvgLogLuma!.value = this.lumaTargets[this.lumaTargets.length - 1]!.texture;
    adaptU.tPrevExposure!.value = this.exposureTargets[expReadIdx]!.texture;
    adaptU.uDtSec!.value = Math.min(Math.max(options.dtSec, 0.001), 0.2);
    adaptU.uKeyValue!.value = THREE.MathUtils.lerp(
      THREE.MathUtils.lerp(0.22, 0.2, sunsetFactor),
      0.09,
      options.nightFactor,
    );
    adaptU.uMinExposure!.value = THREE.MathUtils.lerp(0.65, 0.8, options.nightFactor);
    adaptU.uMaxExposure!.value = THREE.MathUtils.lerp(
      THREE.MathUtils.lerp(1.35, 1.15, sunsetFactor),
      1.2,
      options.nightFactor,
    );
    adaptU.uReset!.value = this.expReset ? 1 : 0;
    renderer.setRenderTarget(this.exposureTargets[expWriteIdx]!);
    renderer.render(this.lumaAdaptScene, this.camera);
    this.expIdx = expWriteIdx;
    this.expReset = false;

    // 3. 4-mip dual-filter Kawase bloom
    if (options.bloomEnabled) {
      this.bloomPreMat.uniforms.tColor!.value = resolvedTex;
      this.bloomPreMat.uniforms.uThreshold!.value = THREE.MathUtils.lerp(
        1.25,
        0.72,
        options.nightFactor,
      );
      renderer.setRenderTarget(this.bloomDownTargets[0]!);
      renderer.render(this.bloomPreScene, this.camera);

      for (let i = 1; i < BLOOM_MIPS; i++) {
        const src = this.bloomDownTargets[i - 1]!;
        const dst = this.bloomDownTargets[i]!;
        this.kawaseDownMat.uniforms.tSrc!.value = src.texture;
        (this.kawaseDownMat.uniforms.uHalfPixel!.value as THREE.Vector2).set(
          0.5 / src.width,
          0.5 / src.height,
        );
        renderer.setRenderTarget(dst);
        renderer.render(this.kawaseDownScene, this.camera);
      }

      // Copy bottom mip upward through Kawase upsample filter
      let prevUp = this.bloomDownTargets[BLOOM_MIPS - 1]!;
      for (let i = BLOOM_MIPS - 2; i >= 0; i--) {
        const base = this.bloomDownTargets[i]!;
        const dst = this.bloomUpTargets[i]!;
        this.kawaseUpMat.uniforms.tSrc!.value = prevUp.texture;
        this.kawaseUpMat.uniforms.tBase!.value = base.texture;
        (this.kawaseUpMat.uniforms.uHalfPixel!.value as THREE.Vector2).set(
          0.5 / prevUp.width,
          0.5 / prevUp.height,
        );
        this.kawaseUpMat.uniforms.uWeight!.value = 0.62;
        renderer.setRenderTarget(dst);
        renderer.render(this.kawaseUpScene, this.camera);
        prevUp = dst;
      }
    }

    // 4. Final tone mapping (AgX default / ACES) + CAS sharpening + linear-to-sRGB output
    const compU = this.compositeMat.uniforms;
    compU.tColor!.value = resolvedTex;
    compU.tBloom!.value = this.bloomUpTargets[0]!.texture;
    compU.tExposure!.value = this.exposureTargets[expWriteIdx]!.texture;
    compU.uBloomEnabled!.value = options.bloomEnabled ? 1 : 0;
    compU.uBloomStrength!.value = THREE.MathUtils.lerp(0.14, 0.28, options.nightFactor);
    compU.uExposureBias!.value = THREE.MathUtils.lerp(1.0, 1.05, options.nightFactor);
    compU.uToneMapper!.value = this.toneMapper === 'agx' ? 0 : 1;

    renderer.setRenderTarget(options.outputTarget ?? null);
    renderer.render(this.compositeScene, this.camera);
    if (options.outputTarget !== undefined) {
      renderer.setRenderTarget(prevTarget);
    }

    this.lastExposure = THREE.MathUtils.lerp(1.0, 1.18, options.nightFactor);
  }

  getEstimatedBytes(): number {
    let bytes = estimateRenderTargetBytes(this.width, this.height, 2, 8);
    for (const rt of this.lumaTargets) {
      bytes += estimateRenderTargetBytes(rt.width, rt.height, 1, 8);
    }
    bytes += 2 * estimateRenderTargetBytes(1, 1, 1, 8);
    for (let i = 0; i < BLOOM_MIPS; i++) {
      const d = this.bloomDownTargets[i]!;
      bytes += estimateRenderTargetBytes(d.width, d.height, 2, 8);
    }
    return bytes;
  }

  dispose(): void {
    if (this.disposed) {
      return;
    }
    this.disposed = true;
    this.taaTargets[0].dispose();
    this.taaTargets[1].dispose();
    for (const rt of this.lumaTargets) {
      rt.dispose();
    }
    this.exposureTargets[0].dispose();
    this.exposureTargets[1].dispose();
    for (const rt of this.bloomDownTargets) {
      rt.dispose();
    }
    for (const rt of this.bloomUpTargets) {
      rt.dispose();
    }
    this.quadGeo.dispose();
    this.taaMat.dispose();
    this.lumaLogMat.dispose();
    this.lumaDownMat.dispose();
    this.lumaAdaptMat.dispose();
    this.bloomPreMat.dispose();
    this.kawaseDownMat.dispose();
    this.kawaseUpMat.dispose();
    this.compositeMat.dispose();
  }
}
