# Bambaiya Drive — Map, Minimap & Left-Hand Routing (`web/src/map/`)

Lazy-loaded Canvas 2D rotating minimap, interactive full-screen Mumbai map (`M`),
and edge-state A* left-hand routing over the baked compact navigation graph.

## Assets

Generated via `pipeline/make/tiler.mk`:

- `make map-fixture` -> `web/public/map/fixture-{map,nav}.json(.gz)` (`2.7 KB` + `0.5 KB` raw)
- `make map` -> `web/public/map/world-{map,nav}.json.gz` (`333.3 KB` + `753.7 KB` = `1.06 MB` gzip)

## Usage

```ts
const map = initMapSystem({
  prefix: worldName === 'world' ? 'world' : 'fixture',
  baseUrl: '/map',
  onTeleport: (pose) => playerMode.teleportTo(pose.x, pose.z, pose.headingRad),
  onNavigationChange: (nav) => ui.setNavigationState(nav),
  onAutodriveRoute: (route) => startAutodrive(route), // optional Phase C hook
  onFullMapToggle: (isOpen) => setPausedForMap(isOpen),
});

// In animation loop:
map.update(playerPos, headingRad, speedMps);

// Phase C hooks:
map.setTrafficDots(dots);
const navGraph = map.getNavGraph(); // reusable by traffic & pedestrian agents

// Settings remap hook:
map.setActionKeyMatcher((action, code) => settings.matchesAction(action, code));
```

## Public Handle Methods

- `update(playerPos, headingRad, speedMps)`
- `openFullMap()`, `closeFullMap()`, `toggleFullMap()`, `isFullMapOpen()`
- `setMinimapVisible(visible)`
- `setWaypoint(x, z, label?)`, `clearWaypoint()`, `travelToWaypoint()`
- `getNavigationState()`, `getLandmarks()`, `getActiveRoute()`
- `setTrafficDots(dots)`, `setActionKeyMatcher(fn)`, `getNavGraph()`
- `ready()`, `dispose()`
