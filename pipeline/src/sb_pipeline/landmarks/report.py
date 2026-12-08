"""Per-anchor overlay PNG renderer and Markdown report for M1.5 landmarks."""

from __future__ import annotations

import json
import math
from pathlib import Path
from typing import Any

import geopandas as gpd
import matplotlib

matplotlib.use("Agg")
import matplotlib.pyplot as plt
from matplotlib.lines import Line2D
from matplotlib.patches import Patch
from shapely import wkt as shapely_wkt
from shapely.geometry import Point

from sb_pipeline.contracts import CityConfig
from sb_pipeline.geo import latlon_to_utm
from sb_pipeline.landmarks.schema import LandmarkAnchorsConfig


def add_scale_bar_and_north_arrow(ax: Any, x0: float, x1: float, y0: float, y1: float) -> None:
    """Draw a clean scale bar (bottom-left) and north arrow (top-right) in UTM metres."""
    span = max(x1 - x0, 1.0)
    raw_len = span * 0.22
    nice_steps = (25, 50, 100, 200, 250, 500, 1000, 2000)
    bar_len = min(nice_steps, key=lambda v: abs(v - raw_len))

    bx = x0 + span * 0.05
    by = y0 + (y1 - y0) * 0.06
    ax.plot([bx, bx + bar_len], [by, by], color="#0f172a", linewidth=3.0, zorder=20)
    ax.plot([bx, bx], [by - span * 0.01, by + span * 0.01], color="#0f172a", lw=2.0, zorder=20)
    ax.plot(
        [bx + bar_len, bx + bar_len],
        [by - span * 0.01, by + span * 0.01],
        color="#0f172a",
        lw=2.0,
        zorder=20,
    )
    label = f"{bar_len} m" if bar_len < 1000 else f"{bar_len / 1000:.1f} km"
    ax.text(
        bx + bar_len * 0.5,
        by + (y1 - y0) * 0.02,
        label,
        ha="center",
        va="bottom",
        fontsize=8,
        fontweight="bold",
        color="#0f172a",
        bbox={"facecolor": "white", "alpha": 0.78, "edgecolor": "none", "pad": 1.5},
        zorder=21,
    )

    nx = x1 - span * 0.06
    ny = y1 - (y1 - y0) * 0.14
    dy = (y1 - y0) * 0.08
    ax.annotate(
        "N",
        xy=(nx, ny + dy),
        xytext=(nx, ny),
        ha="center",
        va="center",
        fontsize=9,
        fontweight="bold",
        color="#0f172a",
        arrowprops={"arrowstyle": "-|>", "lw": 2.0, "color": "#0f172a"},
        bbox={"facecolor": "white", "alpha": 0.75, "edgecolor": "none", "pad": 1.0},
        zorder=21,
    )


def _plot_window(
    ax: Any,
    *,
    x0: float,
    x1: float,
    y0: float,
    y1: float,
    water_gdf: gpd.GeoDataFrame | None,
    land_gdf: gpd.GeoDataFrame | None,
    buildings_gdf: gpd.GeoDataFrame | None,
    roads_gdf: gpd.GeoDataFrame | None,
    seed_pts: list[Point],
    resolved_geom: Any,
    seawall_geom: Any = None,
    subtitle: str = "",
) -> None:
    ax.set_facecolor("#f8fafc")
    if water_gdf is not None and not water_gdf.empty:
        sub = water_gdf.cx[x0:x1, y0:y1]
        if not sub.empty:
            sub.plot(ax=ax, color="#bae6fd", edgecolor="#38bdf8", linewidth=0.6, zorder=1)

    if land_gdf is not None and not land_gdf.empty:
        sub = land_gdf.cx[x0:x1, y0:y1]
        if not sub.empty:
            sub.plot(
                ax=ax, color="#dcfce7", edgecolor="#4ade80", linewidth=0.5, alpha=0.75, zorder=2
            )

    if buildings_gdf is not None and not buildings_gdf.empty:
        sub = buildings_gdf.cx[x0:x1, y0:y1]
        if not sub.empty:
            sub.plot(ax=ax, color="#cbd5e1", edgecolor="#64748b", linewidth=0.35, zorder=3)

    if roads_gdf is not None and not roads_gdf.empty:
        sub = roads_gdf.cx[x0:x1, y0:y1]
        if not sub.empty:
            non_br = sub[~sub["bridge"].fillna(False)]
            br = sub[sub["bridge"].fillna(False)]
            if not non_br.empty:
                non_br.plot(ax=ax, color="#475569", linewidth=0.9, alpha=0.7, zorder=4)
            if not br.empty:
                br.plot(ax=ax, color="#f59e0b", linewidth=2.2, alpha=0.95, zorder=5)

    if seawall_geom is not None and not seawall_geom.is_empty:
        gpd.GeoSeries([seawall_geom]).plot(
            ax=ax, color="#0284c7", linewidth=2.5, linestyle="--", zorder=7
        )

    if resolved_geom is not None and not resolved_geom.is_empty:
        gs = gpd.GeoSeries([resolved_geom])
        if resolved_geom.geom_type in ("Polygon", "MultiPolygon"):
            gs.plot(
                ax=ax,
                facecolor=(0.86, 0.15, 0.15, 0.28),
                edgecolor="#dc2626",
                linewidth=2.4,
                zorder=8,
            )
        elif resolved_geom.geom_type in ("LineString", "MultiLineString"):
            gs.plot(ax=ax, color="#dc2626", linewidth=3.0, zorder=8)
        else:
            gs.plot(
                ax=ax,
                color="#dc2626",
                markersize=110,
                edgecolor="white",
                linewidth=1.5,
                zorder=9,
            )

    for sp in seed_pts:
        ax.scatter(
            [sp.x],
            [sp.y],
            marker="*",
            s=170,
            color="#facc15",
            edgecolors="#0f172a",
            linewidths=0.9,
            zorder=10,
        )

    ax.set_xlim(x0, x1)
    ax.set_ylim(y0, y1)
    ax.set_aspect("equal")
    ax.set_xticks([])
    ax.set_yticks([])
    if subtitle:
        ax.set_title(subtitle, fontsize=10)
    add_scale_bar_and_north_arrow(ax, x0, x1, y0, y1)


def generate_landmarks_report(
    *,
    city_cfg: CityConfig,
    anchors_cfg: LandmarkAnchorsConfig,
    processed_dir: Path,
    png_dir: Path,
    report_md_path: Path,
) -> dict[str, Any]:
    """Render per-anchor PNG overlays (600-1000 m zoom) and write docs/reports/landmarks.md."""
    resolved_path = processed_dir / "landmarks.resolved.json"
    payload = json.loads(resolved_path.read_text(encoding="utf-8"))
    by_id = {entry["id"]: entry for entry in payload["landmarks"]}

    def _load(name: str) -> gpd.GeoDataFrame | None:
        fpath = processed_dir / name
        return gpd.read_parquet(fpath) if fpath.is_file() else None

    buildings_gdf = _load("buildings.parquet")
    roads_gdf = _load("roads.parquet")
    land_gdf = _load("land.parquet")
    water_gdf = _load("water.parquet")

    png_dir.mkdir(parents=True, exist_ok=True)
    report_md_path.parent.mkdir(parents=True, exist_ok=True)

    legend_handles = [
        Patch(facecolor="#bae6fd", edgecolor="#38bdf8", label="Water"),
        Patch(facecolor="#dcfce7", edgecolor="#4ade80", label="Land use"),
        Patch(facecolor="#cbd5e1", edgecolor="#64748b", label="Buildings"),
        Line2D([0], [0], color="#475569", lw=1.2, label="Roads"),
        Line2D([0], [0], color="#f59e0b", lw=2.2, label="Bridges"),
        Line2D(
            [0],
            [0],
            marker="*",
            color="w",
            markerfacecolor="#facc15",
            markeredgecolor="#0f172a",
            markersize=11,
            label="Seed point",
        ),
        Line2D([0], [0], color="#dc2626", lw=2.8, label="Resolved anchor"),
        Line2D([0], [0], color="#0284c7", lw=2.2, ls="--", label="Promenade / seawall"),
    ]

    rows_md: list[str] = []
    details_md: list[str] = []

    for anchor in anchors_cfg.anchors:
        entry = by_id.get(anchor.id, {})
        wkt_str = entry.get("geometry_epsg32643_wkt")
        geom = shapely_wkt.loads(wkt_str) if isinstance(wkt_str, str) and wkt_str else None
        seawall_wkt = entry.get("promenade_seawall_epsg32643_wkt")
        seawall = (
            shapely_wkt.loads(seawall_wkt) if isinstance(seawall_wkt, str) and seawall_wkt else None
        )

        seed_pts: list[Point] = []
        if anchor.seed_lat is not None and anchor.seed_lon is not None:
            sx, sy = latlon_to_utm(anchor.seed_lat, anchor.seed_lon, crs=city_cfg.crs)
            seed_pts.append(Point(sx, sy))
        for ex in anchor.extra_seeds:
            sx, sy = latlon_to_utm(ex.lat, ex.lon, crs=city_cfg.crs)
            seed_pts.append(Point(sx, sy))
        if not seed_pts and anchor.derive_seed_from:
            pts_ref = []
            for ref_id in anchor.derive_seed_from:
                ref_e = by_id.get(ref_id)
                if ref_e and ref_e.get("x") is not None and ref_e.get("y") is not None:
                    pts_ref.append((float(ref_e["x"]), float(ref_e["y"])))
            if pts_ref:
                seed_pts.append(
                    Point(
                        sum(p[0] for p in pts_ref) / len(pts_ref),
                        sum(p[1] for p in pts_ref) / len(pts_ref),
                    )
                )

        if entry.get("x") is not None and entry.get("y") is not None:
            cx, cy = float(entry["x"]), float(entry["y"])
        elif seed_pts:
            cx, cy = seed_pts[0].x, seed_pts[0].y
        else:
            cx, cy = latlon_to_utm(city_cfg.origin.lat, city_cfg.origin.lon, crs=city_cfg.crs)

        png_path = png_dir / f"{anchor.id}.png"
        half_w = 400.0  # 800 m wide zoom window (within 600-1000 m spec)
        if geom is not None and geom.geom_type in ("Polygon", "MultiPolygon"):
            minx, miny, maxx, maxy = geom.bounds
            span = max(maxx - minx, maxy - miny) * 1.35
            half_w = max(400.0, min(700.0, span * 0.5))
            cx = (minx + maxx) * 0.5
            cy = (miny + maxy) * 0.5

        is_long_line = geom is not None and geom.length > 900.0
        if is_long_line and geom is not None:
            fig, axes = plt.subplots(1, 2, figsize=(13, 6.2), dpi=140)
            minx, miny, maxx, maxy = geom.bounds
            pad = max(250.0, max(maxx - minx, maxy - miny) * 0.12)
            gx0, gx1 = minx - pad, maxx + pad
            gy0, gy1 = miny - pad, maxy + pad
            _plot_window(
                axes[0],
                x0=gx0,
                x1=gx1,
                y0=gy0,
                y1=gy1,
                water_gdf=water_gdf,
                land_gdf=land_gdf,
                buildings_gdf=buildings_gdf,
                roads_gdf=roads_gdf,
                seed_pts=seed_pts,
                resolved_geom=geom,
                seawall_geom=seawall,
                subtitle="Full corridor overview",
            )
            _plot_window(
                axes[1],
                x0=cx - 400.0,
                x1=cx + 400.0,
                y0=cy - 400.0,
                y1=cy + 400.0,
                water_gdf=water_gdf,
                land_gdf=land_gdf,
                buildings_gdf=buildings_gdf,
                roads_gdf=roads_gdf,
                seed_pts=seed_pts,
                resolved_geom=geom,
                seawall_geom=seawall,
                subtitle="800 m detail window at anchor",
            )
        else:
            fig, ax = plt.subplots(figsize=(7.5, 6.5), dpi=140)
            _plot_window(
                ax,
                x0=cx - half_w,
                x1=cx + half_w,
                y0=cy - half_w,
                y1=cy + half_w,
                water_gdf=water_gdf,
                land_gdf=land_gdf,
                buildings_gdf=buildings_gdf,
                roads_gdf=roads_gdf,
                seed_pts=seed_pts,
                resolved_geom=geom,
                seawall_geom=seawall,
            )

        status_lbl = "PASS" if not entry.get("checks_failed") and entry.get("resolved") else "FAIL"
        fig.suptitle(
            f"{anchor.id} ({anchor.kind}, imp={entry.get('importance')}) — {status_lbl}",
            fontsize=12,
            fontweight="bold",
        )
        fig.legend(
            handles=legend_handles,
            loc="lower center",
            ncol=4,
            fontsize=8,
            framealpha=0.92,
        )
        fig.tight_layout(rect=(0, 0.08, 1, 0.94))
        fig.savefig(png_path)
        plt.close(fig)

        passed = entry.get("checks_passed", [])
        failed = entry.get("checks_failed", [])
        geom_metric = "-"
        if "length_m" in entry:
            geom_metric = f"{entry['length_m']:.1f} m"
        elif "area_m2" in entry:
            geom_metric = f"{entry['area_m2']:,.0f} m²"
        elif entry.get("building_id"):
            geom_metric = f"bldg `{str(entry['building_id'])[:12]}…`"

        checks_str = (
            f"PASS ({len(passed)})" if not failed else f"FAIL: {', '.join(str(f) for f in failed)}"
        )
        snap_d = entry.get("snap_distance_m")
        snap_str = f"{snap_d:.1f} m" if snap_d is not None else "-"
        rows_md.append(
            f"| `{anchor.id}` | `{anchor.kind}` | {entry.get('importance', '-')} | "
            f"`{entry.get('method') or '-'}` | {snap_str} | {geom_metric} | {checks_str} | "
            f"`data/reports/landmarks/{anchor.id}.png` |"
        )

        extra_notes: list[str] = []
        if entry.get("matched_name"):
            extra_notes.append(f"matched `{entry['matched_name']}`")
        if entry.get("sea_fraction") is not None:
            extra_notes.append(f"sea-proximity fraction `{entry['sea_fraction'] * 100:.1f}%`")
        if entry.get("promenade_seawall_length_m") is not None:
            extra_notes.append(
                f"promenade/seawall line `{entry['promenade_seawall_length_m']:.1f} m`"
            )
        if entry.get("bbox_edge_intersection_wgs84"):
            coords = entry["bbox_edge_intersection_wgs84"]["coordinates"]
            extra_notes.append(f"bbox edge anchor `({coords[1]:.5f}, {coords[0]:.5f})`")
        details_md.append(
            f"- **`{anchor.id}`** (`{anchor.kind}`): "
            + ("; ".join(extra_notes) if extra_notes else "resolved")
            + f" — seed source: {anchor.seed_source.url}"
        )

    resolved_total = sum(1 for a in anchors_cfg.anchors if by_id.get(a.id, {}).get("resolved"))
    passed_total = sum(
        1
        for a in anchors_cfg.anchors
        if by_id.get(a.id, {}).get("resolved") and not by_id.get(a.id, {}).get("checks_failed")
    )

    md_lines = [
        "# Mumbai v1 Landmark Resolution Report (M1.5)",
        "",
        f"- **City:** `{city_cfg.id}` (`{city_cfg.crs}`)",
        f"- **Resolved offline:** `{resolved_total}/{len(anchors_cfg.anchors)}` anchors",
        f"- **Passing all `expect` checks:** `{passed_total}/{len(anchors_cfg.anchors)}` anchors",
        "- **Network calls:** `0` (strictly offline using local processed layers + "
        "`cities/mumbai/landmark_anchors.yaml`)",
        "",
        "## Summary Table",
        "",
        "| ID | Kind | Imp | Method | Snap Dist | Geometry Metric | Checks | Overlay PNG |",
        "|---|---|---|---|---|---|---|---|",
        *rows_md,
        "",
        "## Anchor Notes & Provenance",
        "",
        *details_md,
        "",
    ]
    report_md_path.write_text("\n".join(md_lines), encoding="utf-8")
    return {
        "total": len(anchors_cfg.anchors),
        "resolved": resolved_total,
        "passed": passed_total,
        "report_md": str(report_md_path),
        "png_dir": str(png_dir),
    }


def _check_math_import() -> None:
    _ = math.isfinite(1.0)
