# ADR-0009: M7R Custom WebGL2 Deferred Pipeline & Quality Tier Budgets

- **Status:** Accepted
- **Date:** 2026-12-26
- **Milestone:** M7R (Realism Pivot — replaces M7 Phases B and C; `m7a-complete` stays intact)

## Context

`m7a-complete` established procedural ground classification, road geometry fixes, and procedural building facade atlases on Three.js's forward `WebGLRenderer`, constrained by Intel Iris Plus iGPU budgets (`< 160 MB` textures, `< 600 KB` gzip main JS, no deferred lighting, no real HDRIs, no CC0 photographic PBR sets). Visual inspection of `docs/reports/m7-screens/phase-a/pairs/*.png` shows that true photorealism requires a custom deferred WebGL2 PBR pipeline, cascaded shadow maps, GTAO, sky visibility, reflection probes, aerial perspective, volumetric light shafts, TAA + CAS + bloom + AgX/ACES + auto-exposure, plus real CC0 PBR textures, HDRIs, and models in subsequent phases.

Because `reference/sunlit-engine/` and `reference/sunlit-descent/` are not present in this repository, the user explicitly approved building the custom WebGL2 deferred pipeline from scratch inside `web/src/render/deferred/` and `web/src/render/pbr/`.

## Decisions

1. **Custom WebGL2 Deferred MRT Architecture (`web/src/render/deferred/`):**
   - Built on Three.js `0.187.0` using `THREE.GLSL3` and a 4-attachment MRT `WebGLRenderTarget` (`count: 4`, `HalfFloatType`, plus hardware `DepthTexture` `DepthFormat` / `UnsignedIntType`).
   - Exact G-buffer layout:
     - `layout(location = 0) out vec4 gAlbedoAo;` — `rgb = linear albedo`, `a = baked/micro AO (0..1)`
     - `layout(location = 1) out vec4 gNormalRoughMetal;` — `rg = octahedral world normal in [0,1]`, `b = roughness (0.04..1.0)`, `a = metalness (0..1)`
     - `layout(location = 2) out vec4 gEmissiveFlags;` — `rgb = linear HDR emissive`, `a = materialFlags (0.0=standard PBR, 0.25=foliage, 0.50=road/wet-puddle, 0.75=glass, 1.0=unlit/debug)`
     - `layout(location = 3) out vec4 gVelocity;` — `rg = screen-space velocity (currNdc - prevNdc) * 0.5`, `ba = vec2(0.0, 1.0)`
   - Pass routing uses `mesh.userData.m7rPass`:
     - `'gbuffer'`: opaque deferred meshes (merged tile terrain, buildings, roads, instanced trees/lamps/props).
     - `'forward-transparent'` (or default for non-MRT meshes): sky dome, Arabian Sea, additive glow/headlight pools, rain particles, vehicles/traffic/pedestrians — depth-tested against the G-buffer hardware depth so nothing turns black or loses occlusion.
   - Standard deferred passes on `medium`, `high`, and `ultra`:
     1. Cascaded Shadow Maps (`csm.ts`: `2` cascades Medium, `3` High, `4` Ultra; texel-snapped frustums, PCF rotated-Poisson filter, normal-offset bias).
     2. G-Buffer MRT pass (`gbuffer.ts`).
     3. Horizon-based GTAO + 2-pass bilateral denoise (`gtao.ts`: half-res Medium/High, full-res Ultra).
     4. Procedural prefiltered reflection probe (`probe.ts`, with `setEnvironmentTexture(tex)` hook for Phase B Poly Haven HDRIs) + hemisphere sky visibility (`skyvis.ts`).
     5. Deferred Cook-Torrance GGX lighting + Rayleigh/Mie aerial perspective (`lightingPass.ts`) + half-res volumetric sun shafts (`volumetrics.ts`).
     6. Forward transparent/overlay composite sharing G-buffer depth.
     7. Post stack (`postStack.ts`): Halton(2,3) jitter + TAA with YCoCg variance clamping, log-luminance auto-exposure, 4-mip dual-filter Kawase bloom, AgX (default) / ACES tone mapping, and CAS sharpening.
   - `low` tier keeps a zero-RT-allocation forward fallback path so Intel iGPU hardware remains playable (`p50 >= 45 fps`, `< 160 MB` textures).

2. **PBR Texture Array Bank & Dual-Mode Materials (`web/src/render/pbr/`):**
   - `THREE.DataArrayTexture` banks (`albedoArray` sRGB, `normalArray` linear, `ormhArray` linear packed R=AO, G=Roughness, B=Metalness, A=Height) with hex/stochastic anti-tiling, triplanar slope blending, monsoon wetness/puddle pooling, and clean `replaceLayerFromImageData()` / `loadFromManifest()` hooks for Phase B CC0 photographic textures.
   - Zero changes to frozen `contracts/*.schema.json` or `cities/mumbai.yaml` (`additionalProperties: false` in `city.schema.json`). Extended tier config lives in `web/src/core/cityConfig.ts`.

3. **New M7R Quality Tier & Budget Table:**

| Tier | Renderer | GPU Mem Budget | Texture Budget | CSM Cascades | GTAO | TAA | Volumetrics | Bloom | PBR Res | Target |
| --- | --- | ---: | ---: | ---: | --- | --- | --- | --- | ---: | --- |
| `low` | `forward` | `256 MB` | `160 MB` | `1` | off | off | off | off | `512` | iGPU fallback `p50 >= 45 fps` |
| `medium` | `deferred` | `512 MB` | `320 MB` | `2` | on (half) | on | off | on | `1024` | Mid-range GPU |
| `high` | `deferred` | `1024 MB` | `512 MB` | `3` | on (half) | on | on | on | `2048` | Discrete GPU `1080p`, `p50 >= 60 fps` |
| `ultra` | `deferred` | `1536 MB` | `768 MB` | `4` | on (full) | on | on | on | `2048` | `1440p/4K` report-only |

- Full-world download budget: `<= 1 GB`.
- Start-view ring (`3x3`+ biased ahead): `<= 120 MB`.
- Main JS bundle budget: `< 900 KB` gzip (raised from `600 KB` in `scripts/check-bundle-size.mjs`).
- Pre-start loading screen (Phase D): async shader compilation (`warmUp`), near-ring + HDRI + texture preload, shadow/probe/TAA priming before "Press to start".

## Consequences

- `m7a-complete` stays intact as the starting tag and Low-tier visual/perf floor.
- Zero contract schema changes; zero native KTX2 CLI requirements.
- If MRT `HalfFloatType` fails on any WebGL2 implementation, `gbuffer.ts` may fall back RT0 to `UnsignedByteType` while keeping RT1–3 `HalfFloatType`/`RGBA16F`, logged explicitly in stats.
