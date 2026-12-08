"""Read-only realism audit across 12 named Mumbai spots and 6 slice-wide anomaly checks."""

from __future__ import annotations

import math
from dataclasses import dataclass
from pathlib import Path
from typing import Any

import geopandas as gpd
import matplotlib

matplotlib.use("Agg")
import matplotlib.pyplot as plt
import numpy as np
import yaml
from matplotlib.lines import Line2D
from matplotlib.patches import Circle, Patch
from pyproj import Transformer
from shapely import transform as shp_transform
from shapely.geometry import Point, Polygon, box
from shapely.ops import unary_union
from shapely.strtree import STRtree

from sb_pipeline.contracts import CityConfig
from sb_pipeline.geo import latlon_to_utm, utm_to_latlon
from sb_pipeline.landmarks.report import add_scale_bar_and_north_arrow


@dataclass(frozen=True, slots=True)
class AuditSpot:
    """Named 400 m radius Mumbai spot for realism metrics and PNG snapshot."""

    slug: str
    name: str
    lat: float
    lon: float


AUDIT_SPOTS: tuple[AuditSpot, ...] = (
    AuditSpot("gateway-of-india", "Gateway of India", 18.9220, 72.8347),
    AuditSpot("colaba-causeway", "Colaba Causeway", 18.9185, 72.8315),
    AuditSpot("csmt", "CSMT", 18.9398, 72.8355),
    AuditSpot("flora-fountain", "Flora Fountain", 18.9323, 72.8316),
    AuditSpot("marine-drive-chowpatty", "Marine Drive Curve (Chowpatty)", 18.9535, 72.8170),
    AuditSpot("wankhede", "Wankhede Stadium", 18.9389, 72.8258),
    AuditSpot("girgaon-chowpatty", "Girgaon Chowpatty", 18.9545, 72.8125),
    AuditSpot("haji-ali", "Haji Ali", 18.9827, 72.8090),
    AuditSpot("mahalaxmi-racecourse", "Mahalaxmi Racecourse", 18.9840, 72.8200),
    AuditSpot("worli-sea-face", "Worli Sea Face", 19.0055, 72.8150),
    AuditSpot("lower-parel-mills", "Lower Parel Mills", 18.9985, 72.8285),
    AuditSpot("kemps-corner", "Kemps Corner", 18.9635, 72.8075),
)

SPOT_RADIUS_M = 400.0
HIGHRISE_ZONE_IDS = frozenset({"nariman-point", "worli", "lower-parel"})


def _fmt_mix(counts: dict[str, int], top_n: int = 3) -> str:
    if not counts:
        return "-"
    total = max(1, sum(counts.values()))
    ordered = sorted(counts.items(), key=lambda kv: (-kv[1], kv[0]))[:top_n]
    return ", ".join(f"{k}:{100.0 * v / total:.0f}%" for k, v in ordered)


def _render_spot_png(
    *,
    spot: AuditSpot,
    cx: float,
    cy: float,
    radius_m: float,
    water_gdf: gpd.GeoDataFrame,
    land_gdf: gpd.GeoDataFrame,
    buildings_gdf: gpd.GeoDataFrame,
    roads_gdf: gpd.GeoDataFrame,
    lamps_gdf: gpd.GeoDataFrame,
    trees_gdf: gpd.GeoDataFrame,
    out_png: Path,
) -> None:
    half = radius_m + 60.0
    x0, x1 = cx - half, cx + half
    y0, y1 = cy - half, cy + half

    fig, ax = plt.subplots(figsize=(7.2, 6.4), dpi=135)
    ax.set_facecolor("#f8fafc")

    for df, kw in (
        (water_gdf, {"color": "#bae6fd", "edgecolor": "#38bdf8", "linewidth": 0.6, "zorder": 1}),
        (
            land_gdf,
            {
                "color": "#dcfce7",
                "edgecolor": "#4ade80",
                "linewidth": 0.4,
                "alpha": 0.7,
                "zorder": 2,
            },
        ),
        (
            buildings_gdf,
            {"color": "#94a3b8", "edgecolor": "#475569", "linewidth": 0.35, "zorder": 3},
        ),
    ):
        sub = df.cx[x0:x1, y0:y1]
        if not sub.empty:
            sub.plot(ax=ax, **kw)

    r_sub = roads_gdf.cx[x0:x1, y0:y1]
    if not r_sub.empty:
        non_br = r_sub[~r_sub["bridge"].fillna(False)]
        br = r_sub[r_sub["bridge"].fillna(False)]
        if not non_br.empty:
            non_br.plot(ax=ax, color="#334155", linewidth=1.0, alpha=0.8, zorder=4)
        if not br.empty:
            br.plot(ax=ax, color="#f59e0b", linewidth=2.0, alpha=0.95, zorder=5)

    t_sub = trees_gdf.cx[x0:x1, y0:y1]
    if not t_sub.empty:
        t_sub.plot(ax=ax, color="#15803d", markersize=5, alpha=0.65, zorder=6)

    l_sub = lamps_gdf.cx[x0:x1, y0:y1]
    if not l_sub.empty:
        l_sub.plot(ax=ax, color="#eab308", markersize=7, alpha=0.85, zorder=7)

    circle = Circle(
        (cx, cy),
        radius_m,
        fill=False,
        edgecolor="#dc2626",
        linewidth=1.8,
        linestyle="--",
        zorder=9,
    )
    ax.add_patch(circle)
    ax.scatter([cx], [cy], color="#dc2626", s=35, zorder=10)

    ax.set_xlim(x0, x1)
    ax.set_ylim(y0, y1)
    ax.set_aspect("equal")
    ax.set_xticks([])
    ax.set_yticks([])
    ax.set_title(f"{spot.name} — 400 m Audit Radius", fontsize=11, fontweight="bold")
    add_scale_bar_and_north_arrow(ax, x0, x1, y0, y1)

    handles = [
        Patch(facecolor="#bae6fd", edgecolor="#38bdf8", label="Water"),
        Patch(facecolor="#dcfce7", edgecolor="#4ade80", label="Land"),
        Patch(facecolor="#94a3b8", edgecolor="#475569", label="Buildings"),
        Line2D([0], [0], color="#334155", lw=1.2, label="Roads"),
        Line2D([0], [0], color="#f59e0b", lw=2.0, label="Bridges"),
        Line2D(
            [0], [0], marker="o", color="w", markerfacecolor="#15803d", markersize=6, label="Trees"
        ),
        Line2D(
            [0], [0], marker="o", color="w", markerfacecolor="#eab308", markersize=6, label="Lamps"
        ),
        Line2D([0], [0], color="#dc2626", lw=1.6, ls="--", label="400 m circle"),
    ]
    fig.legend(handles=handles, loc="lower center", ncol=4, fontsize=7.5, framealpha=0.92)
    fig.tight_layout(rect=(0, 0.08, 1, 0.95))
    fig.savefig(out_png)
    plt.close(fig)


def _compute_anomalies(
    *,
    city_cfg: CityConfig,
    areas_yaml_path: Path,
    buildings_gdf: gpd.GeoDataFrame,
    roads_gdf: gpd.GeoDataFrame,
    water_gdf: gpd.GeoDataFrame,
    land_gdf: gpd.GeoDataFrame,
    trees_gdf: gpd.GeoDataFrame,
    lamps_gdf: gpd.GeoDataFrame,
) -> dict[str, dict[str, Any]]:
    crs = city_cfg.crs
    to_utm = Transformer.from_crs("EPSG:4326", crs, always_xy=True)

    # 1. Buildings > 120 m outside Nariman Point, Worli, and Lower Parel high-rise zones
    areas_raw = yaml.safe_load(areas_yaml_path.read_text(encoding="utf-8"))
    hr_polys: list[Polygon] = []
    for area in areas_raw.get("areas", []):
        if area.get("id") in HIGHRISE_ZONE_IDS and area.get("polygon_wgs84"):
            poly_wgs = Polygon(area["polygon_wgs84"])
            hr_polys.append(
                shp_transform(
                    poly_wgs,
                    lambda coords: np.column_stack(to_utm.transform(coords[:, 0], coords[:, 1])),
                )
            )
    hr_union = unary_union(hr_polys) if hr_polys else None

    tall = buildings_gdf[buildings_gdf["height_m"] > 120.0].copy()
    tall_outliers: list[tuple[float, str, float, float, str]] = []
    if not tall.empty:
        cents = tall.geometry.centroid
        for row, c in zip(tall.itertuples(index=False), cents, strict=True):
            if hr_union is not None and hr_union.covers(c):
                continue
            lat, lon = utm_to_latlon(float(c.x), float(c.y), crs=crs)
            tall_outliers.append(
                (float(row.height_m), str(row.id), lat, lon, f"height={row.height_m:.1f} m")
            )
    tall_outliers.sort(key=lambda item: -item[0])

    # 2. 250 m tiles on land with zero buildings
    sw_x, sw_y = latlon_to_utm(city_cfg.bbox.south, city_cfg.bbox.west, crs=crs)
    ne_x, ne_y = latlon_to_utm(city_cfg.bbox.north, city_cfg.bbox.east, crs=crs)
    tile_step = 250.0
    sea_rows = water_gdf[water_gdf["water_type"] == "sea"]
    sea_union = unary_union(list(sea_rows.geometry)) if not sea_rows.empty else None
    land_tree = STRtree(list(land_gdf.geometry)) if not land_gdf.empty else None
    bldg_geoms = list(buildings_gdf.geometry)
    bldg_tree = STRtree(bldg_geoms)

    empty_land_tiles: list[tuple[float, str, float, float, str]] = []
    x0 = math.floor(sw_x / tile_step) * tile_step
    y0 = math.floor(sw_y / tile_step) * tile_step
    ix = 0
    while x0 + ix * tile_step < ne_x:
        tx0 = x0 + ix * tile_step
        iy = 0
        while y0 + iy * tile_step < ne_y:
            ty0 = y0 + iy * tile_step
            cell = box(tx0, ty0, tx0 + tile_step, ty0 + tile_step)
            if land_tree is not None and len(land_tree.query(cell, predicate="intersects")) > 0:
                sea_frac = (
                    float(cell.intersection(sea_union).area / cell.area)
                    if sea_union is not None
                    else 0.0
                )
                if sea_frac < 0.75:
                    has_bldg = any(
                        bldg_geoms[idx].intersects(cell)
                        for idx in bldg_tree.query(cell, predicate="intersects")
                    )
                    if not has_bldg:
                        c = cell.centroid
                        lat, lon = utm_to_latlon(float(c.x), float(c.y), crs=crs)
                        land_frac = 1.0 - sea_frac
                        empty_land_tiles.append(
                            (
                                land_frac,
                                f"tile_{int(tx0)}_{int(ty0)}",
                                lat,
                                lon,
                                f"land_share={land_frac * 100:.0f}%",
                            )
                        )
            iy += 1
        ix += 1
    empty_land_tiles.sort(key=lambda item: -item[0])

    # 3. Primary roads with single lane
    single_prim = roads_gdf[
        roads_gdf["highway"].isin(["primary", "primary_link"]) & (roads_gdf["lanes"] == 1)
    ]
    single_lane_list: list[tuple[float, str, float, float, str]] = []
    for row in single_prim.itertuples(index=False):
        c = row.geometry.centroid
        lat, lon = utm_to_latlon(float(c.x), float(c.y), crs=crs)
        single_lane_list.append(
            (
                float(row.geometry.length),
                str(row.osm_id),
                lat,
                lon,
                f"len={row.geometry.length:.1f} m name={row.name!r}",
            )
        )
    single_lane_list.sort(key=lambda item: -item[0])

    # 4a. Non-bridge/non-tunnel roads crossing water (> 5 m inside water polygon)
    water_geoms = list(water_gdf.geometry)
    water_tree = STRtree(water_geoms) if water_geoms else None
    road_water_crossings: list[tuple[float, str, float, float, str]] = []
    if water_tree is not None:
        surface_roads = roads_gdf[
            ~roads_gdf["bridge"].fillna(False) & ~roads_gdf["tunnel"].fillna(False)
        ]
        for row in surface_roads.itertuples(index=False):
            hits = water_tree.query(row.geometry, predicate="intersects")
            if len(hits) == 0:
                continue
            overlap_len = sum(float(row.geometry.intersection(water_geoms[i]).length) for i in hits)
            if overlap_len > 5.0:
                c = row.geometry.centroid
                lat, lon = utm_to_latlon(float(c.x), float(c.y), crs=crs)
                road_water_crossings.append(
                    (
                        overlap_len,
                        str(row.osm_id),
                        lat,
                        lon,
                        f"water_overlap={overlap_len:.1f} m hw={row.highway}",
                    )
                )
    road_water_crossings.sort(key=lambda item: -item[0])

    # 4b. Non-tunnel/non-bridge roads crossing building footprints (> 2 m inside building)
    road_bldg_crossings: list[tuple[float, str, float, float, str]] = []
    surface_roads_b = roads_gdf[
        ~roads_gdf["tunnel"].fillna(False) & ~roads_gdf["bridge"].fillna(False)
    ]
    for row in surface_roads_b.itertuples(index=False):
        hits = bldg_tree.query(row.geometry, predicate="intersects")
        if len(hits) == 0:
            continue
        overlap_len = sum(float(row.geometry.intersection(bldg_geoms[i]).length) for i in hits)
        if overlap_len > 2.0:
            c = row.geometry.centroid
            lat, lon = utm_to_latlon(float(c.x), float(c.y), crs=crs)
            road_bldg_crossings.append(
                (
                    overlap_len,
                    str(row.osm_id),
                    lat,
                    lon,
                    f"bldg_overlap={overlap_len:.1f} m hw={row.highway}",
                )
            )
    road_bldg_crossings.sort(key=lambda item: -item[0])

    # 5. Trees on roads (inside non-bridge road carriageway buffer)
    drivable_roads = roads_gdf[
        ~roads_gdf["bridge"].fillna(False)
        & ~roads_gdf["tunnel"].fillna(False)
        & ~roads_gdf["highway"].isin(["footway", "pedestrian", "cycleway", "track"])
    ]
    road_bufs = [
        g.buffer(max(float(w) * 0.5, 1.5))
        for g, w in zip(drivable_roads.geometry, drivable_roads["width_m"], strict=True)
    ]
    road_buf_tree = STRtree(road_bufs) if road_bufs else None
    trees_on_roads: list[tuple[float, str, float, float, str]] = []
    if road_buf_tree is not None and not trees_gdf.empty:
        for row in trees_gdf.itertuples(index=False):
            pt = row.geometry
            hits = road_buf_tree.query(pt, predicate="within")
            if len(hits) > 0:
                lat, lon = utm_to_latlon(float(pt.x), float(pt.y), crs=crs)
                trees_on_roads.append(
                    (
                        float(row.height_m),
                        str(row.id),
                        lat,
                        lon,
                        f"source={row.source} h={row.height_m:.1f} m",
                    )
                )
    trees_on_roads.sort(key=lambda item: (-item[0], item[1]))

    # 6. Lamps inside building footprints
    lamps_in_bldgs: list[tuple[float, str, float, float, str]] = []
    if not lamps_gdf.empty:
        for row in lamps_gdf.itertuples(index=False):
            pt = row.geometry
            hits = bldg_tree.query(pt, predicate="within")
            if len(hits) > 0:
                lat, lon = utm_to_latlon(float(pt.x), float(pt.y), crs=crs)
                lamps_in_bldgs.append(
                    (
                        float(row.height_m),
                        str(row.id),
                        lat,
                        lon,
                        f"style={row.style} src={row.source}",
                    )
                )
    lamps_in_bldgs.sort(key=lambda item: item[1])

    def _pack(items: list[tuple[float, str, float, float, str]]) -> dict[str, Any]:
        return {
            "count": len(items),
            "top20": [
                {"id": i[1], "lat": round(i[2], 6), "lon": round(i[3], 6), "detail": i[4]}
                for i in items[:20]
            ],
        }

    return {
        "tall_outside_highrise_zones": _pack(tall_outliers),
        "empty_250m_land_tiles": _pack(empty_land_tiles),
        "primary_single_lane": _pack(single_lane_list),
        "roads_crossing_water": _pack(road_water_crossings),
        "roads_crossing_buildings": _pack(road_bldg_crossings),
        "trees_on_roads": _pack(trees_on_roads),
        "lamps_inside_buildings": _pack(lamps_in_bldgs),
    }


def generate_realism_audit(
    *,
    city_cfg: CityConfig,
    areas_yaml_path: Path,
    processed_dir: Path,
    png_dir: Path,
    report_md_path: Path,
) -> dict[str, Any]:
    """Run read-only realism audit across 12 spots + 6 anomaly checks and write PNGs + Markdown."""
    buildings_gdf = gpd.read_parquet(processed_dir / "buildings.parquet")
    roads_gdf = gpd.read_parquet(processed_dir / "roads.parquet")
    lamps_gdf = gpd.read_parquet(processed_dir / "lamps.parquet")
    trees_gdf = gpd.read_parquet(processed_dir / "trees.parquet")
    water_gdf = gpd.read_parquet(processed_dir / "water.parquet")
    land_gdf = gpd.read_parquet(processed_dir / "land.parquet")

    png_dir.mkdir(parents=True, exist_ok=True)
    report_md_path.parent.mkdir(parents=True, exist_ok=True)

    circle_area = math.pi * SPOT_RADIUS_M * SPOT_RADIUS_M
    spot_rows_md: list[str] = []
    spot_metrics: list[dict[str, Any]] = []

    for spot in AUDIT_SPOTS:
        cx, cy = latlon_to_utm(spot.lat, spot.lon, crs=city_cfg.crs)
        center = Point(cx, cy)
        buf = center.buffer(SPOT_RADIUS_M)

        b_in = buildings_gdf[buildings_gdf.geometry.intersects(buf)]
        b_count = len(b_in)
        clipped_b_area = float(b_in.geometry.intersection(buf).area.sum()) if b_count > 0 else 0.0
        cov_pct = 100.0 * clipped_b_area / circle_area

        if b_count > 0:
            hs = b_in["height_m"].to_numpy(dtype=float)
            p10, p50, p90 = np.percentile(hs, [10, 50, 90])
            hmax = float(hs.max())
            heur_pct = 100.0 * float((b_in["height_source"] == "heuristic").sum()) / b_count
            arch_counts = {str(k): int(v) for k, v in b_in["archetype"].value_counts().items()}
            h_str = f"{p10:.1f} / {p50:.1f} / {p90:.1f} / {hmax:.1f}"
        else:
            heur_pct = 0.0
            arch_counts = {}
            h_str = "-"

        r_in = roads_gdf[roads_gdf.geometry.intersects(buf)]
        lane_counts = (
            {f"{int(k)}L": int(v) for k, v in r_in["lanes"].value_counts().items()}
            if not r_in.empty
            else {}
        )

        prim = r_in[r_in["highway"].isin(["primary", "primary_link"])]
        if not prim.empty:
            with_sw = int(
                prim["sidewalk"].notna().astype(bool).sum() if "sidewalk" in prim.columns else 0
            )
            # Exclude literal 'no' or 'none'
            with_sw = int(
                sum(
                    1
                    for v in prim["sidewalk"]
                    if isinstance(v, str) and v.strip().lower() not in ("", "no", "none")
                )
            )
            sw_str = f"{with_sw}/{len(prim)} ({'yes' if with_sw > 0 else 'no'})"
        else:
            sw_str = "n/a (no primary)"

        l_count = int(lamps_gdf.geometry.within(buf).sum()) if not lamps_gdf.empty else 0
        t_count = int(trees_gdf.geometry.within(buf).sum()) if not trees_gdf.empty else 0

        spot_rows_md.append(
            f"| {spot.name} | {b_count} | {cov_pct:.1f}% | {h_str} | {heur_pct:.1f}% | "
            f"{_fmt_mix(arch_counts)} | {_fmt_mix(lane_counts)} | {l_count} | {t_count} | "
            f"{sw_str} | `data/reports/realism/{spot.slug}.png` |"
        )
        spot_metrics.append(
            {"slug": spot.slug, "buildings": b_count, "lamps": l_count, "trees": t_count}
        )

        _render_spot_png(
            spot=spot,
            cx=cx,
            cy=cy,
            radius_m=SPOT_RADIUS_M,
            water_gdf=water_gdf,
            land_gdf=land_gdf,
            buildings_gdf=buildings_gdf,
            roads_gdf=roads_gdf,
            lamps_gdf=lamps_gdf,
            trees_gdf=trees_gdf,
            out_png=png_dir / f"{spot.slug}.png",
        )

    anomalies = _compute_anomalies(
        city_cfg=city_cfg,
        areas_yaml_path=areas_yaml_path,
        buildings_gdf=buildings_gdf,
        roads_gdf=roads_gdf,
        water_gdf=water_gdf,
        land_gdf=land_gdf,
        trees_gdf=trees_gdf,
        lamps_gdf=lamps_gdf,
    )

    anomaly_sections: list[str] = []
    titles = (
        (
            "tall_outside_highrise_zones",
            "1. Buildings > 120 m Outside Nariman Point, Worli & Lower Parel",
        ),
        ("empty_250m_land_tiles", "2. 250 m Land Tiles with Zero Buildings"),
        ("primary_single_lane", "3. Primary Roads with Single Lane (`lanes == 1`)"),
        ("roads_crossing_water", "4a. Non-Bridge/Non-Tunnel Road Segments Crossing Water (> 5 m)"),
        (
            "roads_crossing_buildings",
            "4b. Non-Bridge/Non-Tunnel Road Segments Crossing Building Footprints (> 2 m)",
        ),
        ("trees_on_roads", "5. Trees Inside Drivable Road Carriageways"),
        ("lamps_inside_buildings", "6. Street Lamps Inside Building Footprints"),
    )
    for key, heading in titles:
        info = anomalies[key]
        anomaly_sections.append(f"### {heading}\n\n- **Total flagged:** `{info['count']}`")
        if info["top20"]:
            anomaly_sections.append("")
            anomaly_sections.append("| # | Feature ID | Lat | Lon | Detail |")
            anomaly_sections.append("|---|---|---|---|---|")
            for idx, item in enumerate(info["top20"], start=1):
                row_md = (
                    f"| {idx} | `{item['id']}` | {item['lat']:.6f} | "
                    f"{item['lon']:.6f} | {item['detail']} |"
                )
                anomaly_sections.append(row_md)
        anomaly_sections.append("")

    spot_header = (
        "| Spot | Buildings | Coverage | Height p10/p50/p90/max (m) | "
        "Heuristic % | Archetype Mix (Top 3) | Lane Mix | Lamps | Trees | "
        "Primary Sidewalks | PNG |"
    )
    md = [
        "# Mumbai v1 Realism Audit (M1.5)",
        "",
        "Read-only audit of M1 datasets (`data/processed/`). "
        "No extraction logic was modified in M1.5.",
        "",
        "## 12-Spot Neighbourhood Sample (400 m Radius)",
        "",
        spot_header,
        "|---|---|---|---|---|---|---|---|---|---|---|",
        *spot_rows_md,
        "",
        "## Automatic Anomaly Detectors (Full v1 Slice)",
        "",
        *anomaly_sections,
    ]
    report_md_path.write_text("\n".join(md), encoding="utf-8")
    return {"spots": spot_metrics, "anomalies": {k: v["count"] for k, v in anomalies.items()}}
