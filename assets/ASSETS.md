# Asset Provenance Log

Every 3D model, texture, audio clip, and font committed or bundled into Bambaiya Drive must be recorded below before commit. No unknown-licence assets are permitted.

| ID | Path | Category | Source / Author | Licence | Date | Tool & Prompt (if generated) | Notes |
|---|---|---|---|---|---|---|---|
| kaali-peeli-taxi-mesh | `web/src/vehicles/taxiModel.ts` | 3D Vehicle Mesh | Procedural (Three.js) | MIT | 2026-12-20 | Primitive geometry composition (black lower chassis, yellow roof, tinted cabin, 4 wheels, headlights, brake lights, roof taxi sign) | Shared geometries/materials via `TaxiSharedResources` |
| on-foot-capsule-mesh | `web/src/vehicles/playerMode.ts` | 3D Character Proxy | Procedural (Three.js) | MIT | 2026-12-20 | Primitive capsule/cylinder+sphere proxy | On-foot player representation near Gateway spawn |
