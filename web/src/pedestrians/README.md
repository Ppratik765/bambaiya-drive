# pedestrians/

Instanced low-poly Mumbai pedestrians with vertex-shader walk cycle (4 silhouettes, 4 draw calls total, zero per-frame allocations) plus deploy base-URL resolution helpers.

## Wiring in `web/src/main.ts`

```ts
import {
  DEFAULT_ISSUE_REPORT_URL,
  initPedestrianSystem,
  resolveMapBaseUrl,
  resolveWorldBaseUrl,
} from './pedestrians/index.ts';

const worldBase = resolveWorldBaseUrl(
  window.location.search,
  import.meta.env.VITE_WORLD_BASE_URL,
  __DEFAULT_WORLD_DIR__,
);
const mapBase = resolveMapBaseUrl(worldBase);

const peds = initPedestrianSystem({
  scene,
  preset: activePreset,
  raycastGround: (x, z, fromY) => physics.raycastGround(x, z, fromY),
});
// Once map loads:
peds.setNavGraph(map.getNavGraph()!, mapData);
// Per frame:
peds.update(dtSec, playerPos, playerSpeedMps, clock.getHour(), vehiclePositions);
// Pass DEFAULT_ISSUE_REPORT_URL into initGameUi({ issueReportUrl: DEFAULT_ISSUE_REPORT_URL })
```

## Budgets & Safety

- Low: `60`, Medium: `120`, High: `200`, Ultra: `240`.
- Pedestrians walk along building-masked sidewalk offsets and marked crossings, stopping/sidestepping smoothly near vehicles and the player (zero violence, zero injury/ragdoll).
