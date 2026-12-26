# Phase B — Models Provenance & Integration Notes

All 13 landmark Meshopt GLBs in `web/public/models/landmarks/` were generated deterministically via `node scripts/assets/build-models.mjs` using `@gltf-transform/core`, `@gltf-transform/extensions` (`EXTMeshoptCompression` + `KHRMeshQuantization`), `@gltf-transform/functions`, and `meshoptimizer`.
Anchor coordinates and polygon/line geometry come directly from `data/processed/landmarks.resolved.json` (`EPSG:32643`, origin `271503.015 E, 2097254.310 N`).

- **Zero external network downloads** in this slice; **override slot** supported at `assets/models/overrides/<id>.glb`.
- **Zero State Emblem of India**, zero real logos, zero auto-rickshaws, respectful treatment of religious sites (`haji-ali-dargah` and `mumbai-university-high-court` flagged `respectful_no_jokes: true`).
- Total committed GLB pack size: **`356.0 KB`** (budget `<= 12 MB`).

## Exact `assets/ASSETS.md` rows to append

| Asset | Source / Tool | Licence | Date | Notes |
| --- | --- | --- | --- | --- |
| `web/public/models/landmarks/gateway-of-india.glb` | Code-authored parametric GLB (`scripts/assets/build-models.mjs`) | Project original / CC0-equivalent | 2026-12-26 | `needs-review` — Indo-Saracenic basalt arch, 4 turrets, steps (`1,352` tris, `2` mats, `36.3 KB`) |
| `web/public/models/landmarks/taj-mahal-palace.glb` | Code-authored parametric GLB (`scripts/assets/build-models.mjs`) | Project original / CC0-equivalent | 2026-12-26 | `needs-review` — Heritage wing, central onion dome, 4 chhatris, Taj Tower (`1,956` tris, `2` mats, `48.1 KB`) |
| `web/public/models/landmarks/csmt.glb` | Code-authored parametric GLB (`scripts/assets/build-models.mjs`) | Project original / CC0-equivalent | 2026-12-26 | `needs-review` — Victorian Gothic facade, ribbed dome, train shed (`1,588` tris, `2` mats, `42.2 KB`) |
| `web/public/models/landmarks/rajabai-clock-tower.glb` | Code-authored parametric GLB (`scripts/assets/build-models.mjs`) | Project original / CC0-equivalent | 2026-12-26 | `needs-review` — 85 m sandstone clock tower, 4 dials, Library hall (`280` tris, `2` mats, `12.4 KB`) |
| `web/public/models/landmarks/mumbai-university-high-court.glb` | Code-authored parametric GLB (`scripts/assets/build-models.mjs`) | Project original / CC0-equivalent | 2026-12-26 | `needs-review` — `respectful_no_jokes: true`, zero State Emblem (`744` tris, `2` mats, `26.0 KB`) |
| `web/public/models/landmarks/flora-fountain.glb` | Code-authored parametric GLB (`scripts/assets/build-models.mjs`) | Project original / CC0-equivalent | 2026-12-26 | `needs-review` — Multi-tier circular fountain & plaza (`616` tris, `2` mats, `22.9 KB`) |
| `web/public/models/landmarks/wankhede-stadium.glb` | Code-authored parametric GLB (`scripts/assets/build-models.mjs`) | Project original / CC0-equivalent | 2026-12-26 | `needs-review` — Elliptical bowl, `y=+0.4m` outfield deck, 4 floodlights (`988` tris, `2` mats, `34.1 KB`) |
| `web/public/models/landmarks/haji-ali-dargah.glb` | Code-authored parametric GLB (`scripts/assets/build-models.mjs`) | Project original / CC0-equivalent | 2026-12-26 | `needs-review` — `respectful_no_jokes: true`, white marble Dargah + causeway (`1,056` tris, `2` mats, `29.1 KB`) |
| `web/public/models/landmarks/worli-sea-face-sea-link-south.glb` | Code-authored parametric GLB (`scripts/assets/build-models.mjs`) | Project original / CC0-equivalent | 2026-12-26 | `needs-review` — Twin A-frame pylons + stay cables (`344` tris, `2` mats, `11.6 KB`) |
| `web/public/models/landmarks/mahalaxmi-racecourse.glb` | Code-authored parametric GLB (`scripts/assets/build-models.mjs`) | Project original / CC0-equivalent | 2026-12-26 | `needs-review` — Oval white rail + colonial grandstand (`524` tris, `1` mat, `15.7 KB`) |
| `web/public/models/landmarks/oval-maidan-frontage.glb` | Code-authored parametric GLB (`scripts/assets/build-models.mjs`) | Project original / CC0-equivalent | 2026-12-26 | `needs-review` — Low heritage railing + cricket practice nets (`552` tris, `2` mats, `17.8 KB`) |
| `web/public/models/landmarks/kemps-corner-flyover.glb` | Code-authored parametric GLB (`scripts/assets/build-models.mjs`) | Project original / CC0-equivalent | 2026-12-26 | `needs-review` — Elevated viaduct + cylindrical piers from resolved WKT (`172` tris, `1` mat, `8.1 KB`) |
| `web/public/models/landmarks/jj-flyover.glb` | Code-authored parametric GLB (`scripts/assets/build-models.mjs`) | Project original / CC0-equivalent | 2026-12-26 | `needs-review` — Elevated viaduct + cylindrical piers from resolved WKT (`1,976` tris, `1` mat, `60.2 KB`) |
| `web/src/vehicles/taxiModel.ts` | Procedural Three.js (Premier Padmini silhouette + RHD interior) | Project original / CC0-equivalent | 2026-12-26 | Kaali-peeli taxi w/ grille, round lamps, steering wheel on `-x` right |
| `web/src/traffic/meshes.ts` | Procedural Three.js (taxi, car, BEST-style red bus, scooter) | Project original / CC0-equivalent | 2026-12-26 | Zero real logos, zero auto-rickshaws |
| `web/src/pedestrians/pedestrianMesh.ts` | Procedural Three.js (8 Mumbai silhouette variants) | Project original / CC0-equivalent | 2026-12-26 | Opposite-phase arm/leg walk swing + distance fade |
| `web/src/render/propModels.ts` | Procedural Three.js (6 tree species + 8 street props) | Project original / CC0-equivalent | 2026-12-26 | Fictional hoarding brands only |

## Coordinator Integration Hookups (outside `models` owned paths)

1. **`web/src/pedestrians/pedestrianSystem.ts`:** Update 2 lines so all 8 new variants spawn (currently hardcoded to `4`):
   - `variant: i % 8` (line 69)
   - `const variantCounts = new Int32Array(8);` (line 97)
2. **`web/src/main.ts` / `worldScene.ts`:** Instantiate `LandmarkManager({ scene: world.scene, drawRadiusM: preset.drawDistanceM })`, call `await landmarks.loadManifest()`, call `landmarks.update(camera.position)` per frame, and optionally feed `landmarks.getCollisionBoxes()` into Rapier static colliders.
3. **`web/src/render/materials.ts`:** Optional switch to `createUpgradedTreeGeometries()` / `createUpgradedPropGeometries()` from `web/src/render/propModels.ts`.
