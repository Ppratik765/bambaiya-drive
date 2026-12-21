# Bambaiya Drive — Ambient Left-Hand Traffic & Signals (`web/src/traffic/`)

Instanced left-hand ambient traffic AI reusing `NavGraphData` directly from `map.getNavGraph()`.
Zero auto-rickshaws in South Mumbai v1; zero violence/damage/ragdoll physics.

## Vehicle Mix

- `taxi` (kaali-peeli): ~50%
- `car` (private sedan/hatchback, 5 muted body colours via `instanceColor`): ~25%
- `bus` (BEST-style red city bus, zero real brand logos): ~10%
- `scooter` (commuter two-wheeler + rider silhouette): ~15%

All 4 archetypes are grouped into 4 `InstancedMesh` batches (`TRAFFIC_MODEL_REGISTRY`), plus
instanced traffic signal poles, housings, and live Red/Amber/Green lenses.

## Usage

```ts
const traffic = initTrafficSystem({
  parentGroup: worldScene.worldRoot,
  preset: worldScene.getPreset(),
  raycastGround: (x, z, fromY) => physics.raycastGround(x, z, fromY),
  audio: radio.audio,
  createKinematicBody: (spec) => /* optional Rapier kinematic body within <= 90 m */,
});

// Reuse nav graph from map system (zero duplicate fetch):
map.ready().then(() => traffic.setNavGraph(map.getNavGraph()));

// In animation loop:
traffic.update(dtSec, playerPos, camera, playerSpeedMps, nightFactor);
map.setTrafficDots(traffic.getMinimapDots());
```

## Public API

- `update(dtSec, playerPos, camera, playerSpeedMps, nightFactor?)` — zero heap allocations
- `setNavGraph(nav)`
- `getMinimapDots()`
- `getStats()` -> `{ activeCount, budget, wrongWayCount, signalCount, kinematicBodyCount, hornCount }`
- `setPreset(preset)` — budgets: `low: 40`, `medium: 80`, `high: 140`, `ultra: 160`
- `setAudioHook(audio)`
- `dispose()`
