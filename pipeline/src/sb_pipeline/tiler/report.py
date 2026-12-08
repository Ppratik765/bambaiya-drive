"""Generate docs/reports/tile-sizes.md from a baked world directory."""

from __future__ import annotations

import argparse
import json
from collections import defaultdict
from pathlib import Path
from typing import Any

from sb_pipeline.geo import latlon_to_local, world_to_tile

GATEWAY_LAT = 18.9220
GATEWAY_LON = 72.8347
START_RING_BUDGET_MB = 25.0


def generate_tile_sizes_report(
    world_dir: Path,
    out_path: Path,
    stats_json_path: Path | None = None,
) -> dict[str, Any]:
    """Compute exact per-LOD/per-layer sizes, Gateway ring budget, and top-10 tiles."""
    manifest = json.loads((world_dir / "manifest.json").read_text(encoding="utf-8"))
    stats: dict[str, Any] = {}
    if stats_json_path is not None and stats_json_path.is_file():
        stats = json.loads(stats_json_path.read_text(encoding="utf-8"))

    origin = manifest["origin"]
    tile_size_m = float(manifest["tile_size_m"])
    gx, _, gz = latlon_to_local(
        GATEWAY_LAT,
        GATEWAY_LON,
        float(origin["lat"]),
        float(origin["lon"]),
        crs=str(manifest["crs"]),
    )
    gtx, gtz = world_to_tile(gx, gz, tile_size_m=tile_size_m)

    total_bytes = 0
    lod_bytes: dict[str, int] = defaultdict(int)
    lod_counts: dict[str, int] = defaultdict(int)
    layer_bytes: dict[str, int] = defaultdict(int)
    layer_counts: dict[str, int] = defaultdict(int)
    tile_totals: list[tuple[int, int, int, int, int, int]] = []
    ring_bytes = 0
    ring_tiles = 0

    for tile in manifest["tiles"]:
        tx, tz = int(tile["tx"]), int(tile["tz"])
        t_l0 = 0
        t_l1 = 0
        t_l2 = 0
        for lod_key in ("l0", "l1", "l2"):
            lod = tile["lods"].get(lod_key)
            if not lod:
                continue
            b = int(lod["total_bytes"])
            lod_bytes[lod_key] += b
            lod_counts[lod_key] += 1
            if lod_key == "l0":
                t_l0 = b
            elif lod_key == "l1":
                t_l1 = b
            else:
                t_l2 = b
            for f_entry in lod["files"]:
                fb = int(f_entry["bytes"])
                kind = str(f_entry["kind"])
                layer_bytes[f"{lod_key}:{kind}"] += fb
                layer_counts[f"{lod_key}:{kind}"] += 1
        t_sum = t_l0 + t_l1 + t_l2
        total_bytes += t_sum
        tile_totals.append((t_sum, tx, tz, t_l0, t_l1, t_l2))
        if max(abs(tx - gtx), abs(tz - gtz)) <= 3:
            ring_bytes += t_sum
            ring_tiles += 1

    tile_totals.sort(key=lambda r: (-r[0], r[1], r[2]))
    top10 = tile_totals[:10]

    total_mb = total_bytes / (1024.0 * 1024.0)
    ring_mb = ring_bytes / (1024.0 * 1024.0)
    ring_status = "PASS" if ring_mb <= START_RING_BUDGET_MB else "FAIL"

    bnds = manifest["bounds"]
    lines: list[str] = [
        "# Mumbai v1 Tile Sizes & Bake Report",
        "",
        (
            f"- **City / CRS:** `{manifest['city_id']}` / `{manifest['crs']}` "
            f"(`traffic_side: {manifest['traffic_side']}`)"
        ),
        (
            f"- **Tile grid:** `{len(manifest['tiles'])}` non-empty tiles "
            f"(`tx={bnds['min_tx']}..{bnds['max_tx']}`, "
            f"`tz={bnds['min_tz']}..{bnds['max_tz']}`, `tile_size_m={tile_size_m:.0f}`)"
        ),
        f"- **Total baked world size (compressed):** `{total_mb:.2f} MB` (`{total_bytes:,}` bytes)",
        f"- **Manifest `content_hash`:** `{manifest['content_hash']}`",
        (
            f"- **Start-view ring around Gateway of India (`t_{gtx}_{gtz}`, +/-3 tiles, "
            f"{ring_tiles} tiles):** `{ring_mb:.2f} MB` (`{ring_bytes:,}` bytes) "
            f"vs `<= {START_RING_BUDGET_MB:.0f} MB` budget -> **{ring_status}**"
        ),
    ]
    if stats:
        lines.extend(
            [
                (
                    f"- **DEM range (raw -> clamped):** `{stats.get('raw_dem_min_m')}.."
                    f"{stats.get('raw_dem_max_m')} m` -> "
                    f"`{stats.get('clamped_dem_min_m')}..{stats.get('clamped_dem_max_m')} m`"
                ),
                f"- **Road-snap max residual error:** `{stats.get('max_snap_residual_m')} m`",
                f"- **Peak bake RAM:** `{stats.get('peak_ram_mb')} MB`",
            ]
        )

    lines.extend(
        [
            "",
            "## Size by LOD",
            "",
            "| LOD | Tiles with payload | Total MB | Total bytes |",
            "|---|---:|---:|---:|",
        ]
    )
    for lod_key in ("l0", "l1", "l2"):
        b = lod_bytes.get(lod_key, 0)
        lines.append(
            f"| `{lod_key}` | {lod_counts.get(lod_key, 0)} | {b / (1024.0 * 1024.0):.2f} | {b:,} |"
        )

    lines.extend(
        [
            "",
            "## Size by Layer / Kind",
            "",
            "| LOD:Kind | File count | Total MB | Total bytes |",
            "|---|---:|---:|---:|",
        ]
    )
    for k in sorted(layer_bytes):
        b = layer_bytes[k]
        lines.append(f"| `{k}` | {layer_counts[k]} | {b / (1024.0 * 1024.0):.2f} | {b:,} |")

    lines.extend(
        [
            "",
            "## Top-10 Largest Tiles",
            "",
            "| Rank | Tile | Total KB | LOD0 KB | LOD1 KB | LOD2 KB |",
            "|---:|---|---:|---:|---:|---:|",
        ]
    )
    for idx, (t_sum, tx, tz, t_l0, t_l1, t_l2) in enumerate(top10, start=1):
        lines.append(
            f"| {idx} | `t_{tx}_{tz}` | {t_sum / 1024.0:,.1f} | {t_l0 / 1024.0:,.1f} | "
            f"{t_l1 / 1024.0:,.1f} | {t_l2 / 1024.0:,.1f} |"
        )

    warnings = stats.get("warnings") or []
    lines.extend(["", "## Bake Warnings (Unresolved Landmarks)", ""])
    if warnings:
        for w in warnings:
            lines.append(f"- {w}")
    else:
        lines.append("- None (0 unresolved landmark anchor warnings).")

    out_path.parent.mkdir(parents=True, exist_ok=True)
    out_path.write_text("\n".join(lines) + "\n", encoding="utf-8")
    return {
        "total_bytes": total_bytes,
        "ring_bytes": ring_bytes,
        "tile_count": len(manifest["tiles"]),
    }


def main(argv: list[str] | None = None) -> int:
    """CLI entrypoint for tile-sizes.md generation."""
    parser = argparse.ArgumentParser(description="Generate docs/reports/tile-sizes.md")
    parser.add_argument("--world-dir", type=Path, required=True)
    parser.add_argument("--out", type=Path, required=True)
    parser.add_argument("--stats-json", type=Path, default=None)
    args = parser.parse_args(argv)
    generate_tile_sizes_report(args.world_dir, args.out, args.stats_json)
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
