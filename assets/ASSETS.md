# Asset Provenance Log

Every 3D model, texture, audio clip, and font committed or bundled into Bambaiya Drive must be recorded below before commit. No unknown-licence assets are permitted.

| ID | Path | Category | Source / Author | Licence | Date | Tool & Prompt (if generated) | Notes |
|---|---|---|---|---|---|---|---|
| kaali-peeli-taxi-mesh | `web/src/vehicles/taxiModel.ts` | 3D Vehicle Mesh | Procedural (Three.js) | MIT | 2026-12-20 | Primitive geometry composition (black lower chassis, yellow roof, tinted cabin, 4 wheels, headlights, brake lights, roof taxi sign) | Shared geometries/materials via `TaxiSharedResources` |
| on-foot-capsule-mesh | `web/src/vehicles/playerMode.ts` | 3D Character Proxy | Procedural (Three.js) | MIT | 2026-12-20 | Primitive capsule/cylinder+sphere proxy | On-foot player representation near Gateway spawn |
| procedural-audio-engine | `web/src/audio/audioEngine.ts` | Procedural Audio | Procedural (WebAudio API) | MIT | 2026-12-20 | Seeded PRNG noise buffers + oscillator synthesis | Engine synth, taxi/bus/scooter horns, tire skid, sea/traffic/rain ambience, thunder one-shot; zero external audio files |
| radio-wordmark-discs | `web/src/ui/radio/radioWheel.ts` | UI Graphics | Procedural (HTML/CSS typography) | MIT | 2026-12-20 | Neutral typographic monogram discs (`use_logos = false`) | No broadcaster logos downloaded or bundled |
| pedestrian-instanced-meshes | `web/src/pedestrians/pedestrianMesh.ts` | 3D Character Proxies | Procedural (Three.js) | MIT | 2026-12-21 | 4 low-poly silhouette BoxGeometry compositions sharing vertex-animated ShaderMaterial + muted attire palette | Max 4 draw calls for up to 240 instanced pedestrians; zero external assets |
| traffic-instanced-meshes | `web/src/traffic/meshes.ts` | 3D Vehicle Proxies & Signals | Procedural (Three.js) | MIT | 2026-12-21 | Procedural BoxGeometry/CylinderGeometry/SphereGeometry batches for kaali-peeli taxi, private car, BEST-style red bus (no logos), commuter scooter, and 3-aspect traffic signal | Max 4 vehicle + 5 signal instanced draw calls for up to 160 AI vehicles; zero auto-rickshaws, zero external assets |
