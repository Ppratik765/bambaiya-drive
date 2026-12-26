import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import zlib from 'node:zlib';
import { describe, expect, it } from 'vitest';
import {
  OFF_ROUTE_THRESHOLD_M,
  RoadRouter,
  buildNavigationState,
  buildTeleportPose,
  cullOverlappingLabels,
  estimateLabelWidthPx,
  localToWgs84,
  minimapNorthUnitVector,
  projectOntoRoute,
  screenToFullMapWorld,
  worldToMinimapScreen,
  type LabelBox,
  type NavGraphData,
  type VectorMapData,
} from '../../src/map/index.ts';

const TEST_DIR = path.dirname(fileURLToPath(import.meta.url));
const MAP_PUBLIC_DIR = path.resolve(TEST_DIR, '../../public/map');

function makeTurnRestrictionNav(): NavGraphData {
  // T-intersection at node 1 (0, 0):
  //   0 (0, 100) -> 1 (0, 0)         [edge 0: heading North (0, -1)]
  //   1 (0, 0)   -> 2 (100, 0)       [edge 1: RIGHT turn East (banned via no_right_turn!)]
  //   1 (0, 0)   -> 3 (0, -100)      [edge 2: straight North]
  //   3 (0, -100)-> 4 (100, -100)    [edge 3: detour East]
  //   4 (100,-100)-> 2 (100, 0)      [edge 4: south into node 2]
  return {
    v: 1,
    city_id: 'mumbai',
    traffic_side: 'left',
    highways: ['primary'],
    names: ['Main Marg', 'Cross Marg'],
    names_hi: ['मुख्य मार्ग', ''],
    names_mr: ['', ''],
    nodes: [0, 100, 0, 0, 100, 0, 0, -100, 100, -100],
    edges: [
      [0, 1, 0, 0, 1, 40, 1, 0, 0, 4, 100, 0, 1],
      [1, 2, 0, 0, 1, 40, 1, 0, 0, 4, 100, 1, 2],
      [1, 3, 0, 0, 1, 40, 1, 0, 0, 4, 100, 0, 3],
      [3, 4, 0, 0, 1, 40, 1, 0, 0, 4, 100, 1, 4],
      [4, 2, 0, 0, 1, 40, 1, 0, 0, 4, 100, 1, 5],
    ],
    // Ban direct right turn 0 -> 1 -> 2
    turn_restrictions: [[0, 1, 1, 'no_right_turn']],
    signals: [],
    crossings: [],
  };
}

describe('left-hand routing & turn restrictions', () => {
  it('avoids illegal no_right_turn and routes around the block', () => {
    const router = new RoadRouter(makeTurnRestrictionNav(), [
      { id: 'fort', name: 'Fort', x: 0, z: 0, p: [-200, -200, 200, -200, 200, 200, -200, 200] },
    ]);

    // Target (100, -5) lies on edge 4 (4 -> 2), so legal route must detour [0, 2, 3, 4]
    const route = router.findRoute(0, 90, 100, -5, 'Cross Marg');
    expect(route).not.toBeNull();
    // Must take detour [0, 2, 3, 4] and NEVER transition directly 0 -> 1
    expect(route!.edgeIndices).toEqual([0, 2, 3, 4]);
    expect(route!.totalDistanceM).toBeGreaterThan(300);

    // Direct target on edge 1 (1 -> 2) is unreachable because 0 -> 1 is banned by no_right_turn
    expect(router.findRoute(0, 90, 50, 0)).toBeNull();

    const navState = buildNavigationState(0, 80, 10, router, route);
    expect(navState.placeName).toBe('Fort');
    expect(navState.roadName).toBe('Main Marg');
    expect(navState.hasWaypoint).toBe(true);
    expect(navState.waypointLabel).toBe('Cross Marg');
    expect(navState.nextTurn).toBe('right');
    expect(navState.etaSec).toBeGreaterThan(0);

    // Off-route deviation > 35 m detected cleanly
    const offProj = projectOntoRoute(-60, 0, route!);
    expect(offProj.deviationM).toBeGreaterThan(OFF_ROUTE_THRESHOLD_M);
    const onProj = projectOntoRoute(0, 50, route!);
    expect(onProj.deviationM).toBeLessThan(1.0);
  });

  it('respects only_straight_on and prefers lane_index==0 on ties', () => {
    const nav: NavGraphData = {
      v: 1,
      city_id: 'mumbai',
      traffic_side: 'left',
      highways: ['primary'],
      names: ['Marine Drive'],
      names_hi: [''],
      names_mr: [''],
      nodes: [0, 50, 0, 0, 50, 0, 0, -50],
      edges: [
        [0, 1, 0, 0, 2, 40, 1, 0, 0, 3.5, 50, 0, 1],
        [0, 1, 0, 1, 2, 40, 1, 0, 0, 3.5, 50, 0, 1], // lane 1 identical coords
        [1, 2, 0, 0, 1, 40, 1, 0, 0, 3.5, 50, 0, 2],
        [1, 3, 0, 0, 1, 40, 1, 0, 0, 3.5, 50, 0, 3],
      ],
      turn_restrictions: [[0, 1, 3, 'only_straight_on']],
      signals: [],
      crossings: [],
    };
    const router = new RoadRouter(nav);
    const snap = router.snapToRoad(0, 25, true);
    expect(snap).not.toBeNull();
    expect(snap!.edgeIndex).toBe(0); // leftmost lane chosen on tie

    // With only_straight_on pointing to edge 3, turning onto edge 2 from edge 0 is illegal
    const blocked = router.findRoute(0, 45, 45, 0);
    expect(blocked).toBeNull();

    const pose = buildTeleportPose(0, 25, router, 'Marine Drive');
    expect(pose.x).toBeCloseTo(0, 2);
    expect(pose.z).toBeCloseTo(25, 2);
    expect(pose.headingRad).toBeCloseTo(Math.PI, 2); // North = (0, -1) -> atan2(0, -1) = PI
  });
});

describe('minimap projection, rotation & WGS84 math', () => {
  it('rotates world points and North rim marker accurately for heading-up minimap', () => {
    // Facing North (h = PI): point North (0, -100) is UP (sy < half), East (+100, 0) is RIGHT (sx > half)
    const pN = worldToMinimapScreen(0, -100, 0, 0, Math.PI, 0.5, 100);
    expect(pN.sx).toBeCloseTo(100, 4);
    expect(pN.sy).toBeCloseTo(50, 4);
    const pE = worldToMinimapScreen(100, 0, 0, 0, Math.PI, 0.5, 100);
    expect(pE.sx).toBeCloseTo(150, 4);
    expect(pE.sy).toBeCloseTo(100, 4);
    const nFacingN = minimapNorthUnitVector(Math.PI);
    expect(nFacingN.nx).toBeCloseTo(0, 4);
    expect(nFacingN.ny).toBeCloseTo(-1, 4);

    // Facing East (h = +PI/2): North is to the LEFT (-1, 0)
    const nFacingE = minimapNorthUnitVector(Math.PI / 2);
    expect(nFacingE.nx).toBeCloseTo(-1, 4);
    expect(nFacingE.ny).toBeCloseTo(0, 4);

    // Facing South (h = 0): East (+100, 0) is to the LEFT (sx < half), North is DOWN (0, +1)
    const pEFacingS = worldToMinimapScreen(100, 0, 0, 0, 0, 0.5, 100);
    expect(pEFacingS.sx).toBeCloseTo(50, 4);
    expect(pEFacingS.sy).toBeCloseTo(100, 4);
    const nFacingS = minimapNorthUnitVector(0);
    expect(nFacingS.nx).toBeCloseTo(0, 4);
    expect(nFacingS.ny).toBeCloseTo(1, 4);

    const wPos = screenToFullMapWorld(
      400,
      300,
      { centerX: 10, centerZ: -20, zoomPxPerM: 0.5 },
      800,
      600,
    );
    expect(wPos.wx).toBeCloseTo(10, 4);
    expect(wPos.wz).toBeCloseTo(-20, 4);

    const origin = { lat: 18.955, lon: 72.83, utm_easting: 271490, utm_northing: 2097240 };
    const wgs = localToWgs84(435.6, 3663.5, origin);
    expect(wgs.lat).toBeCloseTo(18.9219, 3);
    expect(wgs.lon).toBeCloseTo(72.8341, 3);
  });
});

describe('2D AABB label collision culling', () => {
  it('keeps highest-priority non-overlapping labels and culls colliding boxes', () => {
    const candidates: LabelBox[] = [
      { id: 'area-fort', text: 'FORT', x: 100, y: 100, width: 60, height: 14, priority: 60 },
      {
        id: 'lm-flora',
        text: 'Flora Fountain',
        x: 112,
        y: 102,
        width: 90,
        height: 14,
        priority: 100,
      },
      { id: 'lm-far', text: 'Gateway', x: 260, y: 102, width: 60, height: 14, priority: 100 },
      {
        id: 'lm-pad-collide',
        text: 'Too Close',
        x: 204,
        y: 102,
        width: 50,
        height: 14,
        priority: 80,
      },
    ];
    const kept = cullOverlappingLabels(candidates, 4);
    expect(kept.map((l) => l.id)).toEqual(['lm-flora', 'lm-far']);
  });

  it('guarantees zero pairwise overlaps on zoomed-out South Mumbai labels', () => {
    const wMapGzPath = path.join(MAP_PUBLIC_DIR, 'world-map.json.gz');
    if (!fs.existsSync(wMapGzPath)) return;
    const worldMap = JSON.parse(
      zlib.gunzipSync(fs.readFileSync(wMapGzPath)).toString('utf8'),
    ) as VectorMapData;
    const zoom = 0.08;
    const boxes: LabelBox[] = [
      ...worldMap.landmarks.map((lm) => {
        const sx = 640 + lm.x * zoom + 8;
        const sy = 360 + lm.z * zoom - 7;
        return {
          id: `lm:${lm.id}`,
          text: lm.name,
          x: sx,
          y: sy,
          width: estimateLabelWidthPx(lm.name, 11),
          height: 14,
          priority: 100,
        };
      }),
      ...worldMap.areas.map((a) => {
        const text = a.name.toUpperCase();
        const w = estimateLabelWidthPx(text, 12);
        return {
          id: `area:${a.id}`,
          text,
          x: 640 + a.x * zoom - w * 0.5,
          y: 360 + a.z * zoom - 7,
          width: w,
          height: 14,
          priority: 60,
        };
      }),
    ];
    const kept = cullOverlappingLabels(boxes, 6);
    expect(kept.length).toBeGreaterThan(0);
    expect(kept.length).toBeLessThanOrEqual(boxes.length);
    for (let i = 0; i < kept.length; i += 1) {
      for (let j = i + 1; j < kept.length; j += 1) {
        const a = kept[i]!;
        const b = kept[j]!;
        const overlaps =
          a.x < b.x + b.width &&
          a.x + a.width > b.x &&
          a.y < b.y + b.height &&
          a.y + a.height > b.y;
        expect(overlaps, `overlap between ${a.id} and ${b.id}`).toBe(false);
      }
    }
  });
});

describe('committed map & nav file budgets and real world routing', () => {
  it('validates fixture sizes and routes across real South Mumbai nav graph', () => {
    const fxMapPath = path.join(MAP_PUBLIC_DIR, 'fixture-map.json');
    const fxNavPath = path.join(MAP_PUBLIC_DIR, 'fixture-nav.json');
    expect(fs.existsSync(fxMapPath)).toBe(true);
    expect(fs.existsSync(fxNavPath)).toBe(true);
    const fxBytes = fs.statSync(fxMapPath).size + fs.statSync(fxNavPath).size;
    expect(fxBytes).toBeLessThanOrEqual(200 * 1024);

    const wMapGzPath = path.join(MAP_PUBLIC_DIR, 'world-map.json.gz');
    const wNavGzPath = path.join(MAP_PUBLIC_DIR, 'world-nav.json.gz');
    if (fs.existsSync(wMapGzPath) && fs.existsSync(wNavGzPath)) {
      const gzTotal = fs.statSync(wMapGzPath).size + fs.statSync(wNavGzPath).size;
      expect(gzTotal).toBeLessThan(3 * 1024 * 1024);

      const worldMap = JSON.parse(
        zlib.gunzipSync(fs.readFileSync(wMapGzPath)).toString('utf8'),
      ) as VectorMapData;
      const worldNav = JSON.parse(
        zlib.gunzipSync(fs.readFileSync(wNavGzPath)).toString('utf8'),
      ) as NavGraphData;
      expect(worldMap.landmarks.length).toBe(14);
      expect(worldNav.traffic_side).toBe('left');

      const router = new RoadRouter(worldNav, worldMap.areas);
      const gw = worldMap.landmarks.find((l) => l.id === 'gateway-of-india')!;
      const md = worldMap.landmarks.find((l) => l.id === 'marine-drive-promenade')!;
      const route = router.findRoute(gw.x, gw.z, md.x, md.z, md.name);
      expect(route).not.toBeNull();
      expect(route!.totalDistanceM).toBeGreaterThan(1000);
      expect(route!.totalDistanceM).toBeLessThan(8000);
    }
  });
});
