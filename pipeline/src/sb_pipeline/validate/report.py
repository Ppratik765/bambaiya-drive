"""Matplotlib overlay visualizations and HTML report generator for M1 validation."""

from __future__ import annotations

import base64
import html
import io
import json
from datetime import UTC, datetime
from pathlib import Path

import geopandas as gpd
import matplotlib
import numpy as np
import rasterio
from matplotlib.collections import LineCollection
from matplotlib.patches import Patch
from rasterio.enums import Resampling
from rasterio.windows import from_bounds
from shapely.geometry import box

matplotlib.use("Agg")
import matplotlib.pyplot as plt  # noqa: E402

from sb_pipeline.contracts import RoadGraph  # noqa: E402
from sb_pipeline.geo import local_to_utm  # noqa: E402
from sb_pipeline.validate.config import (  # noqa: E402
    UtmBounds,
    ValidationContext,
    ZoomViewport,
    find_output_file,
)
from sb_pipeline.validate.models import (  # noqa: E402
    CheckStatus,
    OverlayPlot,
    ValidationReport,
)

ARCHETYPE_COLORS: dict[str, str] = {
    "art_deco": "#f59e0b",
    "victorian_gothic": "#b45309",
    "chawl": "#dc2626",
    "midrise_concrete": "#9ca3af",
    "highrise_glass": "#38bdf8",
    "informal": "#a855f7",
    "industrial": "#78716c",
    "heritage_landmark": "#facc15",
    "religious": "#ec4899",
    "generic": "#6b7280",
}

HIGHWAY_STYLE: dict[str, tuple[str, float]] = {
    "motorway": ("#f97316", 2.0),
    "trunk": ("#fb923c", 1.8),
    "primary": ("#fbbf24", 1.5),
    "secondary": ("#fde047", 1.2),
    "tertiary": ("#e5e7eb", 0.9),
}


def _fig_to_base64(fig: plt.Figure) -> str:
    buf = io.BytesIO()
    fig.savefig(buf, format="png", dpi=130, bbox_inches="tight")
    plt.close(fig)
    buf.seek(0)
    return base64.b64encode(buf.read()).decode("ascii")


def _read_raster_window(
    path: Path, bounds: UtmBounds, max_dim: int = 720
) -> tuple[np.ndarray | None, tuple[float, float, float, float] | None]:
    """Read a clipped, downsampled window from a GeoTIFF inside bounds."""
    with rasterio.open(path) as src:
        rb = src.bounds
        ix0 = max(rb.left, bounds.min_x)
        iy0 = max(rb.bottom, bounds.min_y)
        ix1 = min(rb.right, bounds.max_x)
        iy1 = min(rb.top, bounds.max_y)
        if ix1 <= ix0 or iy1 <= iy0:
            return None, None

        win = from_bounds(ix0, iy0, ix1, iy1, transform=src.transform)
        win_w = max(1, int(round(win.width)))
        win_h = max(1, int(round(win.height)))
        scale = min(1.0, max_dim / max(win_w, win_h))
        out_w = max(1, int(round(win_w * scale)))
        out_h = max(1, int(round(win_h * scale)))

        if src.count >= 3:
            data = src.read(
                [1, 2, 3],
                window=win,
                out_shape=(3, out_h, out_w),
                resampling=Resampling.bilinear,
            )
            arr = np.moveaxis(data, 0, -1)
        else:
            arr = src.read(
                1,
                window=win,
                out_shape=(out_h, out_w),
                resampling=Resampling.bilinear,
            ).astype(np.float32)
            if src.nodata is not None:
                arr = np.where(arr == src.nodata, np.nan, arr)

        return arr, (ix0, ix1, iy0, iy1)


def _load_clipped_gdf(path: Path | None, bounds: UtmBounds) -> gpd.GeoDataFrame | None:
    if path is None:
        return None
    gdf = gpd.read_parquet(path)
    if gdf.empty:
        return gdf
    clip_box = box(bounds.min_x, bounds.min_y, bounds.max_x, bounds.max_y)
    return gdf[gdf.geometry.intersects(clip_box)]


def _render_composite_viewport(
    ctx: ValidationContext,
    viewport: ZoomViewport,
    report: ValidationReport,
) -> OverlayPlot:
    bounds = viewport.utm_bounds
    fig, ax = plt.subplots(figsize=(8.5, 7.5))
    ax.set_facecolor("#0f172a")

    # Background raster: prefer macrocolor, fallback terrain
    macro_path = find_output_file(ctx, "macrocolor.tif")
    terrain_path = find_output_file(ctx, "terrain.tif")
    bg_plotted = False
    if macro_path is not None:
        rgb, extent = _read_raster_window(macro_path, bounds)
        if rgb is not None and extent is not None:
            ax.imshow(rgb, extent=extent, origin="upper", alpha=0.72, zorder=1)
            bg_plotted = True
    if not bg_plotted and terrain_path is not None:
        dem, extent = _read_raster_window(terrain_path, bounds)
        if dem is not None and extent is not None:
            ax.imshow(dem, extent=extent, origin="upper", cmap="terrain", alpha=0.65, zorder=1)

    feature_counts: list[str] = []

    water_gdf = _load_clipped_gdf(find_output_file(ctx, "water.parquet"), bounds)
    if water_gdf is not None and not water_gdf.empty:
        water_gdf.plot(
            ax=ax, color="#2563eb", edgecolor="#60a5fa", alpha=0.45, linewidth=0.6, zorder=2
        )
        feature_counts.append(f"water:{len(water_gdf)}")

    land_gdf = _load_clipped_gdf(find_output_file(ctx, "land.parquet"), bounds)
    if land_gdf is not None and not land_gdf.empty:
        land_gdf.plot(
            ax=ax, color="#22c55e", edgecolor="#4ade80", alpha=0.25, linewidth=0.4, zorder=3
        )
        feature_counts.append(f"land:{len(land_gdf)}")

    bldgs_gdf = _load_clipped_gdf(find_output_file(ctx, "buildings.parquet"), bounds)
    if bldgs_gdf is not None and not bldgs_gdf.empty:
        plot_bldgs = bldgs_gdf
        if len(plot_bldgs) > 15000:
            # Simplify slightly for full-slice overview rendering speed
            plot_bldgs = plot_bldgs.copy()
            plot_bldgs["geometry"] = plot_bldgs.geometry.simplify(1.5, preserve_topology=False)
        colors = [ARCHETYPE_COLORS.get(str(a), "#6b7280") for a in plot_bldgs["archetype"]]
        plot_bldgs.plot(
            ax=ax,
            color=colors,
            edgecolor="none" if len(plot_bldgs) > 5000 else "#1e293b",
            linewidth=0.25,
            alpha=0.88,
            rasterized=len(plot_bldgs) > 3000,
            zorder=4,
        )
        feature_counts.append(f"bldgs:{len(bldgs_gdf)}")

    parts_gdf = _load_clipped_gdf(find_output_file(ctx, "building_parts.parquet"), bounds)
    if parts_gdf is not None and not parts_gdf.empty:
        parts_gdf.plot(
            ax=ax, color="#cbd5e1", edgecolor="#475569", linewidth=0.2, alpha=0.5, zorder=4
        )

    roads_gdf = _load_clipped_gdf(find_output_file(ctx, "roads.parquet"), bounds)
    if roads_gdf is not None and not roads_gdf.empty:
        for hw, group in roads_gdf.groupby("highway"):
            color, lw = HIGHWAY_STYLE.get(str(hw), ("#94a3b8", 0.55))
            group.plot(ax=ax, color=color, linewidth=lw, alpha=0.9, zorder=5)
        feature_counts.append(f"roads:{len(roads_gdf)}")

    rail_gdf = _load_clipped_gdf(find_output_file(ctx, "rail.parquet"), bounds)
    if rail_gdf is not None and not rail_gdf.empty:
        rail_gdf.plot(ax=ax, color="#ef4444", linestyle="--", linewidth=1.1, alpha=0.9, zorder=6)
        feature_counts.append(f"rail:{len(rail_gdf)}")

    trees_gdf = _load_clipped_gdf(find_output_file(ctx, "trees.parquet"), bounds)
    if trees_gdf is not None and not trees_gdf.empty:
        ax.scatter(
            trees_gdf.geometry.x.to_numpy(),
            trees_gdf.geometry.y.to_numpy(),
            c="#16a34a",
            s=4 if len(trees_gdf) < 5000 else 1,
            alpha=0.75,
            rasterized=len(trees_gdf) > 3000,
            zorder=7,
        )
        feature_counts.append(f"trees:{len(trees_gdf)}")

    lamps_gdf = _load_clipped_gdf(find_output_file(ctx, "lamps.parquet"), bounds)
    if lamps_gdf is not None and not lamps_gdf.empty:
        ax.scatter(
            lamps_gdf.geometry.x.to_numpy(),
            lamps_gdf.geometry.y.to_numpy(),
            c="#fde047",
            s=3 if len(lamps_gdf) < 5000 else 1,
            alpha=0.85,
            rasterized=len(lamps_gdf) > 3000,
            zorder=8,
        )
        feature_counts.append(f"lamps:{len(lamps_gdf)}")

    places_gdf = _load_clipped_gdf(find_output_file(ctx, "places.parquet"), bounds)
    if places_gdf is not None and not places_gdf.empty:
        ax.scatter(
            places_gdf.geometry.x.to_numpy(),
            places_gdf.geometry.y.to_numpy(),
            c="#06b6d4",
            marker="^",
            s=10 if len(places_gdf) < 2000 else 2,
            alpha=0.85,
            rasterized=len(places_gdf) > 2000,
            zorder=9,
        )
        feature_counts.append(f"places:{len(places_gdf)}")

    # Plot resolved landmarks inside viewport
    if report.alignment is not None:
        for entry in report.alignment.entries:
            if entry.resolved_x is None or entry.resolved_y is None:
                continue
            if (
                bounds.min_x <= entry.resolved_x <= bounds.max_x
                and bounds.min_y <= entry.resolved_y <= bounds.max_y
            ):
                ax.scatter(
                    [entry.resolved_x],
                    [entry.resolved_y],
                    marker="*",
                    s=110,
                    color="#f43f5e",
                    edgecolor="#ffffff",
                    linewidth=0.7,
                    zorder=10,
                )
                ax.annotate(
                    entry.landmark_id,
                    (entry.resolved_x, entry.resolved_y),
                    xytext=(4, 4),
                    textcoords="offset points",
                    fontsize=7,
                    color="#ffffff",
                    bbox={"boxstyle": "round,pad=0.15", "facecolor": "#0f172a", "alpha": 0.75},
                    zorder=11,
                )

    ax.set_xlim(bounds.min_x, bounds.max_x)
    ax.set_ylim(bounds.min_y, bounds.max_y)
    ax.set_aspect("equal")
    ax.set_xlabel("Easting (m, EPSG:32643)", fontsize=8)
    ax.set_ylabel("Northing (m, EPSG:32643)", fontsize=8)
    ax.tick_params(labelsize=7)
    ax.set_title(viewport.title, fontsize=11, fontweight="bold")

    legend_items = [
        Patch(facecolor="#2563eb", alpha=0.6, label="Water"),
        Patch(facecolor="#22c55e", alpha=0.4, label="Land"),
        Patch(facecolor="#f59e0b", label="Art Deco"),
        Patch(facecolor="#b45309", label="Victorian Gothic"),
        Patch(facecolor="#38bdf8", label="Highrise"),
        Patch(facecolor="#facc15", label="Landmark Bldg"),
    ]
    ax.legend(handles=legend_items, loc="upper right", fontsize=6.5, framealpha=0.8)

    subtitle = ", ".join(feature_counts) if feature_counts else "No vector features in viewport"
    return OverlayPlot(
        key=viewport.key,
        title=viewport.title,
        subtitle=subtitle,
        png_base64=_fig_to_base64(fig),
    )


def _render_thematic_grid(ctx: ValidationContext) -> OverlayPlot:
    """Render a 2x2 diagnostic panel of DEM, Macrocolor, Canopy+Trees, and Roadgraph."""
    bounds = ctx.active_utm_bounds
    fig, axes = plt.subplots(2, 2, figsize=(10.0, 8.5))

    # 1. DEM
    ax_dem = axes[0, 0]
    terrain_path = find_output_file(ctx, "terrain.tif")
    if terrain_path is not None:
        dem, extent = _read_raster_window(terrain_path, bounds)
        if dem is not None and extent is not None:
            im = ax_dem.imshow(dem, extent=extent, origin="upper", cmap="terrain")
            fig.colorbar(im, ax=ax_dem, fraction=0.046, pad=0.04, label="m")
    ax_dem.set_title("terrain.tif (DEM Elevation)", fontsize=9.5)
    ax_dem.tick_params(labelsize=7)

    # 2. Macrocolor
    ax_mac = axes[0, 1]
    macro_path = find_output_file(ctx, "macrocolor.tif")
    if macro_path is not None:
        rgb, extent = _read_raster_window(macro_path, bounds)
        if rgb is not None and extent is not None:
            ax_mac.imshow(rgb, extent=extent, origin="upper")
    ax_mac.set_title("macrocolor.tif (Sentinel-2 RGB8)", fontsize=9.5)
    ax_mac.tick_params(labelsize=7)

    # 3. Canopy + Trees
    ax_can = axes[1, 0]
    canopy_path = find_output_file(ctx, "canopy.tif")
    if canopy_path is not None:
        canopy, extent = _read_raster_window(canopy_path, bounds)
        if canopy is not None and extent is not None:
            im_c = ax_can.imshow(canopy, extent=extent, origin="upper", cmap="YlGn")
            fig.colorbar(im_c, ax=ax_can, fraction=0.046, pad=0.04, label="m")
    trees_gdf = _load_clipped_gdf(find_output_file(ctx, "trees.parquet"), bounds)
    if trees_gdf is not None and not trees_gdf.empty:
        trees_gdf.plot(ax=ax_can, color="#052e16", markersize=3, alpha=0.8)
    ax_can.set_title("canopy.tif + trees.parquet", fontsize=9.5)
    ax_can.tick_params(labelsize=7)

    # 4. Roadgraph
    ax_rg = axes[1, 1]
    ax_rg.set_facecolor("#0f172a")
    rg_path = find_output_file(ctx, "roadgraph.json")
    if rg_path is not None:
        rg = RoadGraph.model_validate(json.loads(rg_path.read_text(encoding="utf-8")))
        segments: list[list[tuple[float, float]]] = []
        seg_colors: list[str] = []
        for edge in rg.edges:
            pts = [
                local_to_utm(pt[0], pt[2], ctx.origin_easting, ctx.origin_northing)
                for pt in edge.geometry
            ]
            segments.append(pts)
            seg_colors.append("#38bdf8" if edge.side == "left" else "#f43f5e")
        if segments:
            lc = LineCollection(segments, colors=seg_colors, linewidths=0.9, alpha=0.85)
            ax_rg.add_collection(lc)
        if rg.signals:
            sig_pts = [
                local_to_utm(s.x, s.z, ctx.origin_easting, ctx.origin_northing) for s in rg.signals
            ]
            ax_rg.scatter(
                [p[0] for p in sig_pts],
                [p[1] for p in sig_pts],
                color="#facc15",
                s=12,
                zorder=4,
            )
    ax_rg.set_xlim(bounds.min_x, bounds.max_x)
    ax_rg.set_ylim(bounds.min_y, bounds.max_y)
    ax_rg.set_aspect("equal")
    ax_rg.set_title("roadgraph.json (LHT edges + signals)", fontsize=9.5)
    ax_rg.tick_params(labelsize=7)

    fig.suptitle("Layer Diagnostics (Rasters & Navigation Graph)", fontsize=11, fontweight="bold")
    fig.tight_layout()
    return OverlayPlot(
        key="thematic_diagnostics",
        title="Raster & Roadgraph Diagnostics",
        subtitle=(
            "DEM elevation, Sentinel-2 RGB macrocolor, canopy height + trees, and LHT roadgraph"
        ),
        png_base64=_fig_to_base64(fig),
    )


def generate_overlay_plots(
    ctx: ValidationContext,
    report: ValidationReport,
) -> list[OverlayPlot]:
    """Generate composite viewport overlays and thematic diagnostic plots."""
    plots: list[OverlayPlot] = []
    for viewport in ctx.zoom_viewports:
        plots.append(_render_composite_viewport(ctx, viewport, report))
    plots.append(_render_thematic_grid(ctx))
    return plots


def _badge(status: CheckStatus) -> str:
    colors = {
        "pass": ("#dcfce7", "#166534"),
        "warn": ("#fef9c3", "#854d0e"),
        "fail": ("#fee2e2", "#991b1b"),
        "skipped": ("#f1f5f9", "#475569"),
    }
    bg, fg = colors[status]
    return (
        f'<span style="background:{bg};color:{fg};padding:2px 8px;border-radius:999px;'
        f'font-weight:600;font-size:12px;text-transform:uppercase;">{html.escape(status)}</span>'
    )


def write_html_report(ctx: ValidationContext, report: ValidationReport) -> Path:
    """Write a self-contained HTML verification report with metric tables and overlay PNGs."""
    report.report_path.parent.mkdir(parents=True, exist_ok=True)
    generated_at = datetime.now(UTC).strftime("%Y-%m-%d %H:%M:%S UTC")

    layer_rows = []
    for layer in report.layers:
        top_nulls = (
            ", ".join(f"{k}:{v}%" for k, v in sorted(layer.null_rates.items()) if v > 0) or "0%"
        )
        enums_html = "<br>".join(
            f"<b>{html.escape(col)}</b>: "
            + ", ".join(f"{html.escape(k)}={v}" for k, v in dist.items())
            for col, dist in layer.enum_distributions.items()
        )
        if layer.raster_stats:
            stats_txt = ", ".join(f"{k}={v}" for k, v in layer.raster_stats.items())
            enums_html = (enums_html + "<br>" if enums_html else "") + html.escape(stats_txt)

        notes = [*layer.messages, *layer.warnings]
        if layer.offending_ids:
            notes.append("offending: " + ", ".join(layer.offending_ids[:6]))
        layer_rows.append(
            f"<tr>"
            f"<td><code>{html.escape(layer.filename)}</code></td>"
            f"<td>{_badge(layer.status)}</td>"
            f"<td>{layer.row_count:,}</td>"
            f"<td>{html.escape(layer.crs or 'N/A')}</td>"
            f"<td>{layer.schema_errors}</td>"
            f"<td>{layer.invalid_geometries + layer.empty_geometries}</td>"
            f"<td>{layer.out_of_bbox_count}</td>"
            f"<td>{html.escape(top_nulls)}</td>"
            f"<td>{enums_html or '-'}</td>"
            f"<td>{html.escape('; '.join(notes)) if notes else '-'}</td>"
            f"</tr>"
        )

    align_rows = []
    if report.alignment is not None:
        for entry in report.alignment.entries:
            coords = (
                f"({entry.resolved_x:.1f}, {entry.resolved_y:.1f})"
                if entry.resolved_x is not None and entry.resolved_y is not None
                else "-"
            )
            dist = (
                f"{entry.nearest_building_dist_m:.1f} m"
                if entry.nearest_building_dist_m is not None
                else "-"
            )
            align_rows.append(
                f"<tr>"
                f"<td><code>{html.escape(entry.landmark_id)}</code></td>"
                f"<td>{html.escape(entry.name)}</td>"
                f"<td>{_badge(entry.status)}</td>"
                f"<td>{html.escape(entry.matched_name or '-')}</td>"
                f"<td>{coords}</td>"
                f"<td>{entry.linked_building_count}</td>"
                f"<td>{dist}</td>"
                f"<td>{html.escape(entry.message)}</td>"
                f"</tr>"
            )

    sanity_rows = []
    area_rows = []
    if report.sanity is not None:
        for item in report.sanity.checks:
            sanity_rows.append(
                f"<tr>"
                f"<td>{html.escape(item.name)}</td>"
                f"<td>{_badge(item.status)}</td>"
                f"<td>{html.escape(item.value)}</td>"
                f"<td>{html.escape(item.threshold)}</td>"
                f"<td>{html.escape(item.details or '-')}</td>"
                f"</tr>"
            )
        for area in report.sanity.neighbourhood_archetypes:
            obs = ", ".join(f"{k}:{v}%" for k, v in area.archetype_shares.items())
            pri = ", ".join(f"{k}:{v}%" for k, v in area.prior_shares.items())
            exp_med = (
                f"{area.expected_median_height_m} m"
                if area.expected_median_height_m is not None
                else "-"
            )
            obs_med = f"{area.median_height_m} m" if area.median_height_m is not None else "-"
            area_rows.append(
                f"<tr>"
                f"<td>{html.escape(area.area_name)}</td>"
                f"<td>{area.building_count:,}</td>"
                f"<td>{obs_med}</td>"
                f"<td>{exp_med}</td>"
                f"<td>{html.escape(obs)}</td>"
                f"<td>{html.escape(pri)}</td>"
                f"</tr>"
            )

    det_section = ""
    if report.determinism is not None:
        det_rows = "".join(
            f"<tr><td><code>{html.escape(f.relative_path)}</code></td>"
            f"<td><code>{html.escape((f.sha256_run1 or '-')[:16])}</code></td>"
            f"<td><code>{html.escape((f.sha256_run2 or '-')[:16])}</code></td>"
            f"<td>{_badge('pass' if f.matches else 'fail')}</td></tr>"
            for f in report.determinism.files
        )
        det_section = (
            f"<h2>Determinism Check</h2>"
            f"<p>{_badge(report.determinism.status)} {html.escape(report.determinism.message)}</p>"
            + (
                f"<table><thead><tr><th>File</th><th>Run 1 SHA-256</th>"
                f"<th>Run 2 SHA-256</th><th>Match</th></tr></thead>"
                f"<tbody>{det_rows}</tbody></table>"
                if det_rows
                else ""
            )
        )

    warnings_html = (
        "<ul>" + "".join(f"<li>{html.escape(w)}</li>" for w in report.warnings) + "</ul>"
        if report.warnings
        else "<p>None.</p>"
    )
    errors_html = (
        "<ul>" + "".join(f"<li>{html.escape(e)}</li>" for e in report.errors) + "</ul>"
        if report.errors
        else "<p>None.</p>"
    )

    plots_html = "".join(
        f'<div class="plot-card">'
        f"<h3>{html.escape(p.title)}</h3>"
        f'<p class="muted">{html.escape(p.subtitle)}</p>'
        f'<img src="data:image/png;base64,{p.png_base64}" alt="{html.escape(p.title)}">'
        f"</div>"
        for p in report.plots
    )

    empty_areas_row = '<tr><td colspan="6">No buildings intersected areas.yaml polygons.</td></tr>'
    dirs_str = ", ".join(str(d) for d in report.data_dirs)
    doc = f"""<!DOCTYPE html>
<html lang="en">
<head>
<meta charset="utf-8">
<title>Bambaiya Drive M1 Validation Report ({html.escape(report.mode)})</title>
<style>
  body {{
    font-family: system-ui, -apple-system, sans-serif;
    margin: 24px auto; max-width: 1280px;
    color: #0f172a; background: #f8fafc; line-height: 1.45;
  }}
  h1, h2, h3 {{ margin-top: 24px; color: #0f172a; }}
  .meta {{
    background: #ffffff; border: 1px solid #e2e8f0; border-radius: 8px;
    padding: 16px; display: grid;
    grid-template-columns: repeat(auto-fit, minmax(220px, 1fr)); gap: 10px;
  }}
  .callout {{ border-radius: 8px; padding: 12px 16px; margin: 14px 0; border: 1px solid; }}
  .callout-warn {{ background: #fefce8; border-color: #fde047; }}
  .callout-fail {{ background: #fef2f2; border-color: #fca5a5; }}
  table {{
    width: 100%; border-collapse: collapse; background: #ffffff;
    font-size: 13px; margin: 12px 0; border: 1px solid #cbd5e1;
  }}
  th, td {{ border: 1px solid #e2e8f0; padding: 7px 9px; text-align: left; vertical-align: top; }}
  th {{ background: #f1f5f9; font-weight: 600; }}
  code {{ background: #f1f5f9; padding: 1px 4px; border-radius: 4px; font-size: 12px; }}
  .plots-grid {{
    display: grid; grid-template-columns: repeat(auto-fit, minmax(520px, 1fr)); gap: 16px;
  }}
  .plot-card {{
    background: #ffffff; border: 1px solid #e2e8f0; border-radius: 8px; padding: 12px;
  }}
  .plot-card img {{ width: 100%; height: auto; border-radius: 4px; }}
  .muted {{ color: #475569; font-size: 12.5px; }}
</style>
</head>
<body>
  <h1>Bambaiya Drive — M1 Data Verification Report</h1>
  <div class="meta">
    <div><b>Overall Status:</b> {_badge(report.overall_status)}</div>
    <div><b>Mode:</b> {html.escape(report.mode.upper())}</div>
    <div><b>City / CRS:</b> {html.escape(report.city_id)} / {html.escape(report.crs)}</div>
    <div><b>Generated:</b> {html.escape(generated_at)}</div>
    <div style="grid-column: 1 / -1;">
      <b>Data Directories:</b> <code>{html.escape(dirs_str)}</code>
    </div>
  </div>

  <div class="callout callout-fail">
    <strong>Errors ({len(report.errors)})</strong>
    {errors_html}
  </div>
  <div class="callout callout-warn">
    <strong>Warnings ({len(report.warnings)})</strong>
    {warnings_html}
  </div>

  <h2>1. Output Contract &amp; Geometry Validation</h2>
  <table>
    <thead>
      <tr>
        <th>File</th><th>Status</th><th>Rows / Valid Px</th><th>CRS</th>
        <th>Schema Errs</th><th>Bad Geom</th><th>Out of BBox</th>
        <th>Non-zero Nulls</th><th>Distributions / Raster Stats</th><th>Notes</th>
      </tr>
    </thead>
    <tbody>{"".join(layer_rows)}</tbody>
  </table>

  <h2>2. Landmark Alignment (150 m Tolerance)</h2>
  <table>
    <thead>
      <tr>
        <th>ID</th><th>Landmark</th><th>Status</th><th>Matched Name</th>
        <th>UTM Coords</th><th>Linked Bldgs</th><th>Nearest Dist</th><th>Details</th>
      </tr>
    </thead>
    <tbody>{"".join(align_rows)}</tbody>
  </table>

  <h2>3. Domain Sanity Checks</h2>
  <table>
    <thead>
      <tr><th>Check</th><th>Status</th><th>Measured</th><th>Threshold</th><th>Details</th></tr>
    </thead>
    <tbody>{"".join(sanity_rows)}</tbody>
  </table>

  <h2>4. Neighbourhood Archetype &amp; Height Summary</h2>
  <table>
    <thead>
      <tr>
        <th>Neighbourhood</th><th>Buildings</th><th>Observed Median H</th>
        <th>Prior Median H</th><th>Observed Archetypes</th><th>Configured Priors</th>
      </tr>
    </thead>
    <tbody>{"".join(area_rows) if area_rows else empty_areas_row}</tbody>
  </table>

  {det_section}

  <h2>5. Spatial Layer Overlays</h2>
  <div class="plots-grid">
    {plots_html}
  </div>
</body>
</html>
"""
    report.report_path.write_text(doc, encoding="utf-8")
    return report.report_path
