"""Domain sanity checks for DEM, sea share, roadgraph connectivity, lamps, trees, and buildings."""

from __future__ import annotations

import json
import math
from collections import Counter, defaultdict, deque

import geopandas as gpd
import numpy as np
import rasterio
from shapely.geometry import Polygon
from shapely.strtree import STRtree

from sb_pipeline.contracts import RoadGraph
from sb_pipeline.geo import latlon_to_utm
from sb_pipeline.validate.config import ValidationContext, find_output_file
from sb_pipeline.validate.models import (
    CheckStatus,
    NeighbourhoodArchetypeStats,
    SanityCheckItem,
    SanityResult,
)

NON_DRIVABLE_HIGHWAYS = frozenset({"footway", "cycleway", "pedestrian"})


def _worst_status(statuses: list[CheckStatus]) -> CheckStatus:
    if "fail" in statuses:
        return "fail"
    if "warn" in statuses:
        return "warn"
    if any(s == "pass" for s in statuses):
        return "pass"
    return "skipped"


def _check_dem_sanity(ctx: ValidationContext) -> SanityCheckItem | None:
    path = find_output_file(ctx, "terrain.tif")
    if path is None:
        return None
    with rasterio.open(path) as src:
        nodata = src.nodata
        samples: list[np.ndarray] = []
        for _, window in src.block_windows(1):
            arr = src.read(1, window=window)
            mask = np.isfinite(arr)
            if nodata is not None and not (isinstance(nodata, float) and math.isnan(nodata)):
                mask &= arr != nodata
            if np.any(mask):
                samples.append(arr[mask].astype(np.float64))

    if not samples:
        return SanityCheckItem(
            name="DEM elevation range",
            status="fail",
            value="no valid pixels",
            threshold="-2..65 m (Island City ~0..60 m)",
        )

    vals = np.concatenate(samples)
    vmin = float(np.min(vals))
    vmax = float(np.max(vals))
    p01 = float(np.percentile(vals, 1))
    p50 = float(np.percentile(vals, 50))
    p95 = float(np.percentile(vals, 95))
    p99 = float(np.percentile(vals, 99))

    status: CheckStatus = "pass"
    details = f"p01={p01:.2f} m, p50={p50:.2f} m, p95={p95:.2f} m, p99={p99:.2f} m"
    if p01 < -10.0 or p99 > 100.0 or vmin < -50.0 or vmax > 200.0 or vmax < vmin:
        status = "fail"
    elif vmin < -2.0 or vmax > 65.0:
        status = "warn"

    return SanityCheckItem(
        name="DEM elevation range",
        status=status,
        value=f"{vmin:.2f} .. {vmax:.2f} m (p01..p99: {p01:.2f} .. {p99:.2f} m)",
        threshold="p01..p99 in -2..65 m (Island City ~0..60 m)",
        details=details,
    )


def _check_sea_sanity(ctx: ValidationContext) -> SanityCheckItem | None:
    path = find_output_file(ctx, "water.parquet")
    if path is None:
        return None
    gdf = gpd.read_parquet(path)
    if gdf.empty:
        return SanityCheckItem(
            name="Sea polygon area share",
            status="fail",
            value="0 water polygons",
            threshold="5%..85% of active bbox",
        )

    sea_gdf = gdf[(gdf["water_type"] == "sea").fillna(False)]
    if sea_gdf.empty:
        return SanityCheckItem(
            name="Sea polygon area share",
            status="fail",
            value="0 sea polygons",
            threshold=">= 1 closed sea polygon (5%..85% share)",
        )

    active_box = ctx.active_utm_bounds.to_shapely()
    sea_clipped = sea_gdf.geometry.intersection(active_box)
    sea_area = float(sea_clipped.area.sum())
    share_pct = 100.0 * sea_area / max(1.0, ctx.active_utm_bounds.area_m2)

    all_closed = bool(sea_gdf.geometry.is_valid.all() and (~sea_gdf.geometry.is_empty).all())
    status: CheckStatus = "pass"
    if not all_closed or share_pct < 1.0 or share_pct > 95.0:
        status = "fail"
    elif share_pct < 5.0 or share_pct > 85.0:
        status = "warn"

    return SanityCheckItem(
        name="Sea polygon area share",
        status=status,
        value=f"{share_pct:.1f}% ({len(sea_gdf)} sea polys, closed={all_closed})",
        threshold="5%..85% of active bbox (fail <1% or >95%)",
    )


def _largest_wcc_share(rg: RoadGraph) -> tuple[float, float, int]:
    """Return (largest_wcc_share_pct, total_drivable_km, component_count)."""
    drivable = [e for e in rg.edges if e.highway not in NON_DRIVABLE_HIGHWAYS]
    if not drivable:
        drivable = list(rg.edges)
    if not drivable:
        return 0.0, 0.0, 0

    adj: dict[str, list[tuple[str, float]]] = defaultdict(list)
    nodes_in_drivable: set[str] = set()
    total_len = 0.0
    edge_lens: dict[tuple[str, str], float] = defaultdict(float)

    for e in drivable:
        nodes_in_drivable.add(e.from_node)
        nodes_in_drivable.add(e.to_node)
        adj[e.from_node].append((e.to_node, e.length_m))
        adj[e.to_node].append((e.from_node, e.length_m))
        key = (min(e.from_node, e.to_node), max(e.from_node, e.to_node))
        edge_lens[key] += e.length_m
        total_len += e.length_m

    visited: set[str] = set()
    comp_lengths: list[float] = []
    for start in nodes_in_drivable:
        if start in visited:
            continue
        comp_nodes: set[str] = {start}
        q = deque([start])
        visited.add(start)
        while q:
            cur = q.popleft()
            for nxt, _ in adj[cur]:
                if nxt not in visited:
                    visited.add(nxt)
                    comp_nodes.add(nxt)
                    q.append(nxt)
        # Sum drivable edge lengths inside this component
        comp_len = sum(
            e.length_m for e in drivable if e.from_node in comp_nodes and e.to_node in comp_nodes
        )
        comp_lengths.append(comp_len)

    largest = max(comp_lengths) if comp_lengths else 0.0
    share = 100.0 * largest / max(1e-6, total_len)
    return share, total_len / 1000.0, len(comp_lengths)


def _check_roadgraph_sanity(ctx: ValidationContext) -> list[SanityCheckItem]:
    path = find_output_file(ctx, "roadgraph.json")
    if path is None:
        return []
    rg = RoadGraph.model_validate(json.loads(path.read_text(encoding="utf-8")))
    share_pct, drivable_km, comp_count = _largest_wcc_share(rg)

    conn_status: CheckStatus = "pass" if share_pct >= 95.0 else "fail"
    details = f"drivable={drivable_km:.2f} km across {comp_count} connected component(s)"

    conn_report_path = find_output_file(ctx, "roadgraph_connectivity.json")
    if conn_report_path is not None:
        details += f"; companion report found ({conn_report_path.name})"

    items = [
        SanityCheckItem(
            name="Roadgraph connectivity (largest WCC)",
            status=conn_status,
            value=f"{share_pct:.2f}%",
            threshold=">= 95.0% of drivable length",
            details=details,
        )
    ]

    # Left-hand traffic verification
    left_count = sum(1 for e in rg.edges if e.side == "left")
    right_count = sum(1 for e in rg.edges if e.side == "right")
    lht_ok = rg.traffic_side == "left" and left_count >= right_count
    items.append(
        SanityCheckItem(
            name="Left-hand traffic configuration",
            status="pass" if lht_ok else "fail",
            value=f"traffic_side={rg.traffic_side} (left={left_count}, right={right_count})",
            threshold="traffic_side='left'",
        )
    )
    return items


def _check_lamp_sanity(ctx: ValidationContext) -> SanityCheckItem | None:
    path = find_output_file(ctx, "lamps.parquet")
    if path is None:
        return None
    gdf = gpd.read_parquet(path)
    if gdf.empty:
        return SanityCheckItem(
            name="Street lamp spacing & count",
            status="warn",
            value="0 lamps",
            threshold="median spacing 10..80 m",
        )

    geoms = gdf.geometry.values
    spacings: list[float] = []
    if len(geoms) >= 2:
        tree = STRtree(geoms)
        indices, dists = tree.query_nearest(geoms, exclusive=True, return_distance=True)
        # query_nearest may return multiple ties; take minimum per query index
        min_per_lamp: dict[int, float] = {}
        for q_idx, dist in zip(indices[0], dists, strict=True):
            qi = int(q_idx)
            d = float(dist)
            if qi not in min_per_lamp or d < min_per_lamp[qi]:
                min_per_lamp[qi] = d
        spacings = list(min_per_lamp.values())

    if spacings:
        arr = np.array(spacings, dtype=np.float64)
        p50 = float(np.percentile(arr, 50))
        p95 = float(np.percentile(arr, 95))
        vmin = float(np.min(arr))
        vmax = float(np.max(arr))
        status: CheckStatus = "pass" if 10.0 <= p50 <= 80.0 else "warn"
        value = f"count={len(gdf)}, median={p50:.1f} m (p95={p95:.1f} m)"
        details = f"min={vmin:.1f} m, max={vmax:.1f} m"
    else:
        status = "warn"
        value = f"count={len(gdf)} (too few for spacing)"
        details = ""

    return SanityCheckItem(
        name="Street lamp spacing & count",
        status=status,
        value=value,
        threshold="median spacing 10..80 m",
        details=details,
    )


def _check_tree_sanity(
    ctx: ValidationContext,
) -> tuple[SanityCheckItem | None, SanityCheckItem | None, list[str]]:
    trees_path = find_output_file(ctx, "trees.parquet")
    if trees_path is None:
        return None, None, []

    trees_gdf = gpd.read_parquet(trees_path)
    if trees_gdf.empty:
        return (
            SanityCheckItem(
                name="Tree density per km2",
                status="fail",
                value="0 trees",
                threshold="> 0 and < 50,000 trees/km2",
            ),
            None,
            [],
        )

    # Land area = bbox area minus sea area (fallback to bbox area if no water layer)
    land_area_km2 = max(0.01, ctx.active_utm_bounds.area_km2)
    water_path = find_output_file(ctx, "water.parquet")
    if water_path is not None:
        water_gdf = gpd.read_parquet(water_path)
        sea_gdf = water_gdf[(water_gdf["water_type"] == "sea").fillna(False)]
        if not sea_gdf.empty:
            sea_km2 = (
                float(sea_gdf.geometry.intersection(ctx.active_utm_bounds.to_shapely()).area.sum())
                / 1_000_000.0
            )
            land_area_km2 = max(0.01, land_area_km2 - sea_km2)

    density = len(trees_gdf) / land_area_km2
    dens_status: CheckStatus = "pass"
    if density <= 0 or density > 50_000:
        dens_status = "fail"
    elif density < 10 or density > 25_000:
        dens_status = "warn"

    density_item = SanityCheckItem(
        name="Tree density per km2",
        status=dens_status,
        value=f"{density:.1f} / km2 ({len(trees_gdf)} trees / {land_area_km2:.2f} km2 land)",
        threshold="10..25,000 trees/km2 (fail <=0 or >50,000)",
    )

    # Check trees inside building footprints
    offending_ids: list[str] = []
    overlap_item: SanityCheckItem | None = None
    buildings_path = find_output_file(ctx, "buildings.parquet")
    if buildings_path is not None:
        bldgs_gdf = gpd.read_parquet(buildings_path)
        if not bldgs_gdf.empty:
            tree_geoms = trees_gdf.geometry.values
            bldg_tree = STRtree(bldgs_gdf.geometry.values)
            hits = bldg_tree.query(tree_geoms, predicate="within")
            inside_tree_indices = sorted({int(i) for i in hits[0]})
            overlap_count = len(inside_tree_indices)
            overlap_pct = 100.0 * overlap_count / max(1, len(trees_gdf))
            for idx in inside_tree_indices[:20]:
                offending_ids.append(str(trees_gdf.iloc[idx]["id"]))
            ov_status: CheckStatus = "pass"
            if overlap_pct > 5.0:
                ov_status = "fail"
            elif overlap_pct > 1.0:
                ov_status = "warn"
            overlap_item = SanityCheckItem(
                name="Trees inside building footprints",
                status=ov_status,
                value=f"{overlap_count} ({overlap_pct:.2f}%)",
                threshold="<= 1.0% (fail > 5.0%)",
                details=(
                    f"Sample offending IDs: {', '.join(offending_ids[:5])}"
                    if offending_ids
                    else "All trees outside building footprints"
                ),
            )

    return density_item, overlap_item, offending_ids


def _check_buildings_and_neighbourhoods(
    ctx: ValidationContext,
) -> tuple[
    SanityCheckItem | None, dict[str, int], dict[str, float], list[NeighbourhoodArchetypeStats]
]:
    path = find_output_file(ctx, "buildings.parquet")
    if path is None:
        return None, {}, {}, []

    gdf = gpd.read_parquet(path)
    if gdf.empty:
        return (
            SanityCheckItem(
                name="Building count & height_source",
                status="fail",
                value="0 buildings",
                threshold="> 0 buildings",
            ),
            {},
            {},
            [],
        )

    total = len(gdf)
    hs_counts = {str(k): int(v) for k, v in Counter(gdf["height_source"]).items()}
    hs_pcts = {k: round(100.0 * v / total, 2) for k, v in sorted(hs_counts.items())}
    heights = gdf["height_m"].to_numpy(dtype=np.float64)
    summary_str = ", ".join(f"{k}={pct:.1f}%" for k, pct in hs_pcts.items())

    bldg_item = SanityCheckItem(
        name="Building count & height_source",
        status="pass",
        value=f"{total} buildings ({summary_str})",
        threshold="> 0 buildings with valid heights",
        details=(
            f"height_m min={heights.min():.1f} m, median={np.median(heights):.1f} m, "
            f"p95={np.percentile(heights, 95):.1f} m, max={heights.max():.1f} m"
        ),
    )

    # Neighbourhood archetype breakdown
    centroids = gdf.geometry.centroid
    centroid_tree = STRtree(centroids.values)
    area_stats: list[NeighbourhoodArchetypeStats] = []

    for area in ctx.areas:
        if len(area.polygon_wgs84) < 3:
            continue
        utm_pts = [latlon_to_utm(lat, lon, crs=ctx.city.crs) for lon, lat in area.polygon_wgs84]
        area_poly = Polygon(utm_pts)
        idx_hits = centroid_tree.query(area_poly, predicate="contains")
        if len(idx_hits) == 0:
            continue
        sub = gdf.iloc[idx_hits]
        arch_counts = Counter(str(a) for a in sub["archetype"])
        sub_total = len(sub)
        arch_shares = {k: round(100.0 * v / sub_total, 1) for k, v in sorted(arch_counts.items())}
        med_h = round(float(np.median(sub["height_m"].to_numpy(dtype=np.float64))), 1)
        exp_med = area.typical_height_m.get("median")
        prior_pcts = {k: round(v * 100.0, 1) for k, v in area.archetype_priors.items()}

        area_stats.append(
            NeighbourhoodArchetypeStats(
                area_id=area.id,
                area_name=area.name,
                building_count=sub_total,
                median_height_m=med_h,
                expected_median_height_m=exp_med,
                archetype_shares=arch_shares,
                prior_shares=prior_pcts,
            )
        )

    return bldg_item, hs_counts, hs_pcts, area_stats


def run_sanity_checks(ctx: ValidationContext) -> SanityResult:
    """Execute all M1 domain sanity checks and neighbourhood summaries."""
    checks: list[SanityCheckItem] = []
    warnings: list[str] = []
    errors: list[str] = []

    dem_item = _check_dem_sanity(ctx)
    if dem_item:
        checks.append(dem_item)

    sea_item = _check_sea_sanity(ctx)
    if sea_item:
        checks.append(sea_item)

    checks.extend(_check_roadgraph_sanity(ctx))

    lamp_item = _check_lamp_sanity(ctx)
    if lamp_item:
        checks.append(lamp_item)

    tree_dens_item, tree_overlap_item, offending_tree_ids = _check_tree_sanity(ctx)
    if tree_dens_item:
        checks.append(tree_dens_item)
    if tree_overlap_item:
        checks.append(tree_overlap_item)

    bldg_item, hs_counts, hs_pcts, area_stats = _check_buildings_and_neighbourhoods(ctx)
    if bldg_item:
        checks.append(bldg_item)

    for item in checks:
        if item.status == "fail":
            errors.append(f"{item.name}: {item.value} (expected {item.threshold})")
        elif item.status == "warn":
            warnings.append(f"{item.name}: {item.value} (expected {item.threshold})")

    overall = _worst_status([c.status for c in checks])
    return SanityResult(
        status=overall,
        checks=checks,
        height_source_counts=hs_counts,
        height_source_pcts=hs_pcts,
        neighbourhood_archetypes=area_stats,
        offending_tree_ids=offending_tree_ids,
        warnings=warnings,
        errors=errors,
    )
