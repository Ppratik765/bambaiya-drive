# ADR-0010: M7R Phase B CC0 PBR Texture Packs, HDRI Slots & Array VRAM Budgets

- **Status:** Accepted
- **Date:** 2026-12-26
- **Milestone:** M7R Phase B (Content — CC0 PBR Textures & HDRIs)

## Context

Phase A (`m7r-a-complete`) established the dual-mode WebGL2 deferred pipeline and `THREE.DataArrayTexture` PBR material bank with deterministic procedural starter textures (`256x256`, `33.33 MB` GPU RAM). Visual inspection (`docs/status/M7R_A.md`) identified flat heritage stone facades (`csmt`), subtle grass striping (`oval-maidan`, `racecourse`), and washed-out twilight/sunset sky lighting.

Phase B replaces starter arrays with real CC0-1.0 photographic PBR textures and sky HDRIs sourced from **Poly Haven** (`scripts/assets/fetch-pbr-packs.py`), keeping repository size compact, runtime RAM safe (no multi-GB array OOM), and offline fallback lossless.

## Decisions

1. **Tier-Aware Texture Array Resolutions (`getPbrTierResolutions`):**
   - `surfaceBank`: `12` layers × `3` RGBA8 mip-mapped arrays (`albedoArray` sRGB, `normalArray`, `ormhArray`).
   - `facadeBank`: `16` layers × `4` RGBA8 mip-mapped arrays (`albedoArray` sRGB, `normalArray`, `ormhArray`, `maskArray`).

   | Tier | Surface Res | Facade Res | Surface VRAM | Facade VRAM | Total Array VRAM | ADR-0009 Texture Budget |
   | --- | ---: | ---: | ---: | ---: | ---: | ---: |
   | `low` | `256` | `512` | `12.00 MB` | `85.33 MB` | `97.33 MB` | `160 MB` |
   | `medium` | `512` | `512` | `48.00 MB` | `85.33 MB` | `133.33 MB` | `320 MB` |
   | `high` | `512` | `512` | `48.00 MB` | `85.33 MB` | `133.33 MB` | `512 MB` |
   | `ultra` | `1024` | `1024` | `192.00 MB` | `341.33 MB` | `533.33 MB` | `768 MB` |

   - `2048x2048` uncompressed RGBA8 arrays are **explicitly disallowed** for `16`-layer facade banks (would consume `~1.36 GB` GPU RAM and exceed `768 MB` Ultra budget).

2. **Compact Runtime Asset Budgets:**
   - `web/public/pbr/`: WebP Q82 (`albedo`), Q88 (`normal`), Q85 (`ormh`/`mask`), total committed size **`<= 14 MB`**.
   - `web/public/hdri/`: `5` Radiance RGBE `.hdr` slots (`clear`, `hazy`, `sunset`, `monsoon`, `night`) downsampled to `1024x512`, total committed size **`<= 8 MB`**.
   - Runtime HDRI textures decode as `THREE.HalfFloatType` (`EquirectangularReflectionMapping`, mip-mapped): `~5.33 MB` per slot (`~26.67 MB` if all 5 preloaded).

3. **Non-Blocking Graceful Fallback:**
   - Starter procedural arrays always populate synchronously so the first frame never blocks on network fetches.
   - `PbrMaterialFactory.loadPbrPacks(baseUrl)` upgrades layers in place via `replaceLayerFromImageData()` with bounded concurrency (`4`) and swallows offline/404 errors safely.
   - `HdriEnvironmentBank` loads `.hdr` slots lazily or during warm-up and returns `null` offline so `probe.ts` continues using its procedural sky reflection probe.

## Consequences

- Zero changes to frozen `contracts/*.schema.json` or `cities/mumbai.yaml`.
- Real CC0-1.0 Poly Haven provenance recorded in `docs/reports/phase-b-textures-provenance.md` for merging into `assets/ASSETS.md` and `data/SOURCES.yaml`.
- Every tier remains safely within its ADR-0009 texture VRAM budget.
