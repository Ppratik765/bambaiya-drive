/**
 * Shared GLSL3 PBR helper library for M7R deferred & forward materials.
 *
 * ALL helper functions strictly follow single-exit style (`res = ...; return res;`)
 * to guarantee zero ANGLE/D3D11 HLSL `warning X4000` diagnostics across GPUs.
 */

export const PBR_MRT_OUTPUTS_GLSL = /* glsl */ `
layout(location = 0) out vec4 gAlbedoAo;
layout(location = 1) out vec4 gNormalRoughMetal;
layout(location = 2) out vec4 gEmissiveFlags;
layout(location = 3) out vec4 gVelocity;
`;

export const PBR_COMMON_GLSL = /* glsl */ `
// Exact octahedral world-normal encode/decode (shared Phase A contract with engine).
vec2 octEncode(vec3 n) {
  vec3 v = n / (abs(n.x) + abs(n.y) + abs(n.z) + 1e-6);
  if (v.z < 0.0) {
    v.xy = (1.0 - abs(v.yx)) * vec2(v.x >= 0.0 ? 1.0 : -1.0, v.y >= 0.0 ? 1.0 : -1.0);
  }
  vec2 res = v.xy * 0.5 + 0.5;
  return res;
}

vec3 octDecode(vec2 f) {
  vec2 p = f * 2.0 - 1.0;
  vec3 n = vec3(p.x, p.y, 1.0 - abs(p.x) - abs(p.y));
  float t = clamp(-n.z, 0.0, 1.0);
  n.x += n.x >= 0.0 ? -t : t;
  n.y += n.y >= 0.0 ? -t : t;
  vec3 res = normalize(n);
  return res;
}

vec3 pbrSrgbToLinear(vec3 c) {
  vec3 res = pow(max(c, vec3(0.0)), vec3(2.2));
  return res;
}

float pbrHash12(vec2 p) {
  vec3 p3 = fract(vec3(p.xyx) * 0.1031);
  p3 += dot(p3, p3.yzx + 33.33);
  float res = fract((p3.x + p3.y) * p3.z);
  return res;
}

vec2 pbrHash22(vec2 p) {
  vec3 p3 = fract(vec3(p.xyx) * vec3(0.1031, 0.1030, 0.0973));
  p3 += dot(p3, p3.yzx + 33.33);
  vec2 res = fract((p3.xx + p3.yz) * p3.zy);
  return res;
}

float pbrValueNoise(vec2 p) {
  vec2 i = floor(p);
  vec2 f = fract(p);
  vec2 u = f * f * (3.0 - 2.0 * f);
  float a = pbrHash12(i + vec2(0.0, 0.0));
  float b = pbrHash12(i + vec2(1.0, 0.0));
  float c = pbrHash12(i + vec2(0.0, 1.0));
  float d = pbrHash12(i + vec2(1.0, 1.0));
  float res = mix(mix(a, b, u.x), mix(c, d, u.x), u.y);
  return res;
}

float pbrFbm2(vec2 p) {
  float sum = 0.0;
  sum += 0.55 * pbrValueNoise(p);
  sum += 0.30 * pbrValueNoise(p * 2.03 + vec2(13.7, 7.1));
  sum += 0.15 * pbrValueNoise(p * 4.11 + vec2(-5.3, 19.4));
  float res = sum;
  return res;
}

// Compute jitter-free screen-space velocity: (currNdc - prevNdc) * 0.5.
vec2 pbrComputeVelocity(vec4 currClip, vec4 prevClip, vec2 jitterOffset) {
  float invCurrW = 1.0 / (abs(currClip.w) > 1e-5 ? currClip.w : 1e-5);
  float invPrevW = 1.0 / (abs(prevClip.w) > 1e-5 ? prevClip.w : 1e-5);
  vec2 currNdc = currClip.xy * invCurrW - jitterOffset;
  vec2 prevNdc = prevClip.xy * invPrevW;
  vec2 res = (currNdc - prevNdc) * 0.5;
  return res;
}

// Hex/simplex-grid stochastic anti-tiling sample for a texture2DArray layer.
// Eliminates visible repeating grid seams across Oval Maidan, Racecourse & large plazas.
vec4 sampleArrayHexAntiTile(
  sampler2DArray texArr,
  vec2 uv,
  float layerIdx,
  vec2 dpdx,
  vec2 dpdy
) {
  // Skew into triangular/hex lattice
  vec2 s = uv * 0.57735027;
  vec2 skewed = vec2(uv.x + s.y, uv.y * 1.15470054);
  vec2 baseId = floor(skewed);
  vec2 f = fract(skewed);

  vec2 o1 = vec2(0.0);
  vec2 o2 = f.x > f.y ? vec2(1.0, 0.0) : vec2(0.0, 1.0);
  vec2 o3 = vec2(1.0, 1.0);

  vec2 id1 = baseId + o1;
  vec2 id2 = baseId + o2;
  vec2 id3 = baseId + o3;

  // Barycentric-like smooth weights inside triangle cell
  float w1 = min(1.0 - f.x, 1.0 - f.y);
  float w2 = abs(f.x - f.y);
  float w3 = min(f.x, f.y);
  float wSum = w1 + w2 + w3 + 1e-5;
  w1 = pow(w1 / wSum, 3.0);
  w2 = pow(w2 / wSum, 3.0);
  w3 = pow(w3 / wSum, 3.0);
  float invW = 1.0 / (w1 + w2 + w3 + 1e-5);
  w1 *= invW;
  w2 *= invW;
  w3 *= invW;

  vec2 h1 = pbrHash22(id1);
  vec2 h2 = pbrHash22(id2);
  vec2 h3 = pbrHash22(id3);

  vec4 s1 = textureGrad(texArr, vec3(uv + h1, layerIdx), dpdx, dpdy);
  vec4 s2 = textureGrad(texArr, vec3(uv + h2, layerIdx), dpdx, dpdy);
  vec4 s3 = textureGrad(texArr, vec3(uv + h3, layerIdx), dpdx, dpdy);

  vec4 res = s1 * w1 + s2 * w2 + s3 * w3;
  return res;
}

// Blend world-space tangent normal decoded from [0,1] onto a geometric world normal.
vec3 pbrPerturbWorldNormal(vec3 geomN, vec3 mapN, float strength) {
  vec3 nrm = mapN * 2.0 - 1.0;
  nrm.xy *= strength;
  vec3 upRef = abs(geomN.y) < 0.99 ? vec3(0.0, 1.0, 0.0) : vec3(1.0, 0.0, 0.0);
  vec3 tangent = normalize(cross(upRef, geomN));
  vec3 bitangent = cross(geomN, tangent);
  vec3 res = normalize(tangent * nrm.x + bitangent * nrm.y + geomN * nrm.z);
  return res;
}

// Triplanar projection sample for steep terrain/rock/wall slopes with world-space normal output.
// Accepts explicit world-position derivatives (computed in uniform control flow) to use
// textureGrad and avoid ANGLE/D3D11 warning X3595 when called inside slope branches.
void sampleArrayTriplanar(
  sampler2DArray albedoArr,
  sampler2DArray normalArr,
  sampler2DArray ormhArr,
  vec3 worldPos,
  vec3 worldN,
  vec3 dpdxPos,
  vec3 dpdyPos,
  float scale,
  float layerIdx,
  out vec3 outAlbedo,
  out vec3 outNormal,
  out vec4 outOrmh
) {
  vec3 blendW = pow(abs(worldN), vec3(4.0));
  blendW /= (blendW.x + blendW.y + blendW.z + 1e-5);

  vec2 uvX = worldPos.zy * scale;
  vec2 uvY = worldPos.xz * scale;
  vec2 uvZ = worldPos.xy * scale;

  vec2 dxX = clamp(dpdxPos.zy * scale, vec2(-0.18), vec2(0.18));
  vec2 dyX = clamp(dpdyPos.zy * scale, vec2(-0.18), vec2(0.18));
  vec2 dxY = clamp(dpdxPos.xz * scale, vec2(-0.18), vec2(0.18));
  vec2 dyY = clamp(dpdyPos.xz * scale, vec2(-0.18), vec2(0.18));
  vec2 dxZ = clamp(dpdxPos.xy * scale, vec2(-0.18), vec2(0.18));
  vec2 dyZ = clamp(dpdyPos.xy * scale, vec2(-0.18), vec2(0.18));

  vec3 aX = textureGrad(albedoArr, vec3(uvX, layerIdx), dxX, dyX).rgb;
  vec3 aY = textureGrad(albedoArr, vec3(uvY, layerIdx), dxY, dyY).rgb;
  vec3 aZ = textureGrad(albedoArr, vec3(uvZ, layerIdx), dxZ, dyZ).rgb;
  outAlbedo = aX * blendW.x + aY * blendW.y + aZ * blendW.z;

  vec4 oX = textureGrad(ormhArr, vec3(uvX, layerIdx), dxX, dyX);
  vec4 oY = textureGrad(ormhArr, vec3(uvY, layerIdx), dxY, dyY);
  vec4 oZ = textureGrad(ormhArr, vec3(uvZ, layerIdx), dxZ, dyZ);
  outOrmh = oX * blendW.x + oY * blendW.y + oZ * blendW.z;

  vec3 tX = textureGrad(normalArr, vec3(uvX, layerIdx), dxX, dyX).xyz * 2.0 - 1.0;
  vec3 tY = textureGrad(normalArr, vec3(uvY, layerIdx), dxY, dyY).xyz * 2.0 - 1.0;
  vec3 tZ = textureGrad(normalArr, vec3(uvZ, layerIdx), dxZ, dyZ).xyz * 2.0 - 1.0;

  // Whiteout-style world-axis projection
  vec3 nX = vec3(worldN.x, worldN.y + tX.y, worldN.z + tX.x);
  vec3 nY = vec3(worldN.x + tY.x, worldN.y, worldN.z + tY.y);
  vec3 nZ = vec3(worldN.x + tZ.x, worldN.y + tZ.y, worldN.z);
  outNormal = normalize(nX * blendW.x + nY * blendW.y + nZ * blendW.z);
}

// Monsoon wet/dry porosity darkening + dynamic puddle pooling.
// Updates albedo, world normal (flattened in puddles), roughness (0.04 in puddles), and flag (0.50).
void applyWetnessAndPuddles(
  vec2 worldXZ,
  float wetness,
  float upDot,
  float porosity,
  inout vec3 albedo,
  inout vec3 worldN,
  inout float roughness,
  inout float matFlag
) {
  float w = clamp(wetness, 0.0, 1.0);
  if (w > 0.001) {
    float flatMask = smoothstep(0.75, 0.96, upDot);
    float puddleNoise = pbrFbm2(worldXZ * 0.075 + vec2(3.1, 7.4));
    float puddleMask = smoothstep(0.54, 0.72, puddleNoise) * w * flatMask;

    // Porous darkening when wet (dry -> damp -> soaked)
    float darken = mix(1.0, 1.0 - 0.44 * porosity, w);
    albedo *= darken;
    albedo = mix(albedo, albedo * 0.78, puddleMask * 0.55);

    // Roughness drops sharply in soaked areas and reaches mirror-like 0.04 in puddles
    float dampRough = mix(roughness, max(0.14, roughness * 0.42), w);
    roughness = mix(dampRough, 0.04, puddleMask);

    // Flatten surface normal toward skyward (0, 1, 0) in standing water puddles
    worldN = normalize(mix(worldN, vec3(0.0, 1.0, 0.0), puddleMask * 0.92));

    // Tag wet/puddle pixels for deferred lighting reflection boost (0.50)
    if (puddleMask > 0.15) {
      matFlag = 0.5;
    }
  }
}
`;
