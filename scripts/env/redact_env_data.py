#!/usr/bin/env python3
"""Deterministically redact restricted Mumbai sites from flyaroundbkk data.

Reads built `flyaroundbkk` intermediate + exported files from `--source`
(read-only — NEVER mutates `--source`), applies `cities/mumbai/redact.yaml`
polygons in EPSG:32643:
  1. Removes every entry in `places.json` whose `[origin[0] + x, origin[1] + y]`
     is covered by any redacted polygon.
  2. Anonymizes every building in a staging copy of `shapes.parquet` whose
     centroid (or polygon footprint) is covered by / intersects any redacted
     polygon: sets `kind = 2.0` and neutral grey RGB `(128, 128, 128)`.
  3. Re-runs `third_party/flyaroundbkk/pipeline/export.py` against the staging
     copy to regenerate `t*_*.png`, `sky.png`, `major.png`, and `index.json`
     into `--out`.
  4. Copies static runtime data files (`g0.webp`, `g0s.webp`, `g1.webp`,
     `g1s.webp`, `river.json`, `water.png`, `watercut.png`, `trees2.webp`).
  5. Writes `--out/env-manifest.json` with SHA-256 checksums for every file,
     `city_origin`, `redacted_places_removed`, and `redacted_buildings_anonymized`.

Usage:
  python scripts/env/redact_env_data.py \\
    --source third_party/flyaroundbkk/.work/mumbai \\
    --redact cities/mumbai/redact.yaml \\
    --out web/public/env/data
"""

from __future__ import annotations

import argparse
import hashlib
import json
import os
import shutil
import sys
import tempfile
from pathlib import Path
from typing import Any

import numpy as np
import pyarrow as pa
import pyarrow.parquet as pq
import shapely
from pyproj import Transformer
from shapely.affinity import translate
from shapely.geometry import Point, Polygon
from shapely.ops import unary_union
from shapely.prepared import prep
import yaml

REPO_ROOT = Path(__file__).resolve().parents[2]
VENDOR_PIPELINE = REPO_ROOT / "third_party" / "flyaroundbkk" / "pipeline"

STATIC_DATA_FILES = (
    "g0.webp",
    "g0s.webp",
    "g1.webp",
    "g1s.webp",
    "river.json",
    "water.png",
    "watercut.png",
    "trees2.webp",
)

STAGING_INPUT_FILES = (
    "city.json",
    "roads.parquet",
    "trees.npy",
    "wet.json",
    "satellite.npz",
)

ANONYMOUS_KIND = 2.0
ANONYMOUS_GREY = 128.0


def load_redaction_polygons(redact_path: Path, epsg: int) -> tuple[list[tuple[str, Polygon]], Any]:
    """Load redaction polygons from YAML and project WGS84 rings to EPSG."""
    raw = yaml.safe_load(redact_path.read_text(encoding="utf-8"))
    zones = raw.get("zones", [])
    transformer = Transformer.from_crs(4326, epsg, always_xy=True)
    named_polys: list[tuple[str, Polygon]] = []
    for zone in zones:
        ring = zone["polygon_wgs84"]
        xs, ys = transformer.transform([p[0] for p in ring], [p[1] for p in ring])
        poly = Polygon(zip(xs, ys))
        if not poly.is_valid:
            poly = poly.buffer(0)
        named_polys.append((str(zone["id"]), poly))
    merged = unary_union([p for _, p in named_polys])
    return named_polys, merged


def sha256_file(path: Path) -> str:
    """Return lowercase hex SHA-256 digest of a file."""
    h = hashlib.sha256()
    with path.open("rb") as f:
        for chunk in iter(lambda: f.read(1 << 20), b""):
            h.update(chunk)
    return h.hexdigest()


def link_or_copy(src: Path, dst: Path) -> None:
    """Hardlink a read-only staging file when possible, falling back to copy."""
    if dst.exists():
        dst.unlink()
    try:
        os.link(src, dst)
    except OSError:
        shutil.copy2(src, dst)


def redact_places(
    places: list[Any],
    origin: tuple[float, float],
    prepared_union: Any,
) -> tuple[list[Any], int]:
    """Remove every place whose UTM coordinates fall inside/on any redaction polygon."""
    ox, oy = origin
    kept: list[Any] = []
    removed = 0
    for entry in places:
        px = float(entry[2]) + ox
        py = float(entry[3]) + oy
        if prepared_union.covers(Point(px, py)):
            removed += 1
        else:
            kept.append(entry)
    return kept, removed


def redact_shapes_table(
    table: pa.Table,
    origin: tuple[float, float],
    merged_union: Any,
    prepared_union: Any,
) -> tuple[pa.Table, int]:
    """Anonymize buildings inside redaction polygons (kind=2, neutral grey RGB)."""
    ox, oy = origin
    xs = table["x"].to_numpy().astype(np.float64)
    ys = table["y"].to_numpy().astype(np.float64)
    kinds = table["kind"].to_numpy().astype(np.float32).copy()
    rs = table["r"].to_numpy().astype(np.float32).copy()
    gs = table["g"].to_numpy().astype(np.float32).copy()
    bs = table["b"].to_numpy().astype(np.float32).copy()
    is_poly = table["poly"].to_numpy(zero_copy_only=False)
    wkbs = table["geometry"].to_numpy(zero_copy_only=False)

    minx, miny, maxx, maxy = merged_union.bounds
    in_bbox = (xs + ox >= minx - 200.0) & (xs + ox <= maxx + 200.0) & (ys + oy >= miny - 200.0) & (ys + oy <= maxy + 200.0)
    candidate_indices = np.nonzero(in_bbox)[0]

    hit_mask = np.zeros(len(xs), dtype=bool)
    for idx in candidate_indices:
        ux = xs[idx] + ox
        uy = ys[idx] + oy
        if prepared_union.covers(Point(ux, uy)):
            hit_mask[idx] = True
            continue
        if is_poly[idx] and wkbs[idx] is not None:
            geom = shapely.from_wkb(wkbs[idx])
            if geom is not None and not geom.is_empty:
                world_geom = translate(geom, xoff=ox, yoff=oy)
                if prepared_union.intersects(world_geom):
                    hit_mask[idx] = True

    count = int(hit_mask.sum())
    if count > 0:
        kinds[hit_mask] = ANONYMOUS_KIND
        rs[hit_mask] = ANONYMOUS_GREY
        gs[hit_mask] = ANONYMOUS_GREY
        bs[hit_mask] = ANONYMOUS_GREY

    out = table
    out = out.set_column(out.schema.get_field_index("kind"), pa.field("kind", table.schema.field("kind").type), pa.array(kinds, type=table.schema.field("kind").type))
    out = out.set_column(out.schema.get_field_index("r"), pa.field("r", table.schema.field("r").type), pa.array(rs, type=table.schema.field("r").type))
    out = out.set_column(out.schema.get_field_index("g"), pa.field("g", table.schema.field("g").type), pa.array(gs, type=table.schema.field("g").type))
    out = out.set_column(out.schema.get_field_index("b"), pa.field("b", table.schema.field("b").type), pa.array(bs, type=table.schema.field("b").type))
    return out, count


def build_manifest(
    out_dir: Path,
    origin: list[float],
    zones_count: int,
    places_before: int,
    places_removed: int,
    buildings_total: int,
    buildings_anonymized: int,
) -> dict[str, Any]:
    """Build deterministic manifest with SHA-256 of every file in out_dir."""
    files: dict[str, dict[str, Any]] = {}
    for p in sorted(out_dir.iterdir(), key=lambda x: x.name):
        if not p.is_file() or p.name == "env-manifest.json":
            continue
        files[p.name] = {
            "bytes": p.stat().st_size,
            "sha256": sha256_file(p),
        }
    return {
        "city_origin": [float(origin[0]), float(origin[1])],
        "redact_zones": zones_count,
        "places_total_before": places_before,
        "redacted_places_removed": places_removed,
        "places_total_after": places_before - places_removed,
        "buildings_total": buildings_total,
        "redacted_buildings_anonymized": buildings_anonymized,
        "files": files,
    }


def parse_args() -> argparse.Namespace:
    p = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    p.add_argument("--source", type=Path, required=True, help="Existing flyaroundbkk .work/<city> directory (read-only)")
    p.add_argument("--redact", type=Path, default=REPO_ROOT / "cities" / "mumbai" / "redact.yaml")
    p.add_argument("--out", type=Path, default=REPO_ROOT / "web" / "public" / "env" / "data")
    return p.parse_args()


def main() -> None:
    args = parse_args()
    source: Path = args.source.resolve()
    source_data = source / "data"
    out_dir: Path = args.out.resolve()

    city_meta = json.loads((source / "city.json").read_text(encoding="utf-8"))
    origin_list = city_meta["origin"]
    origin = (float(origin_list[0]), float(origin_list[1]))
    epsg = (32700 if city_meta.get("south") else 32600) + int(city_meta["utm"])

    named_polys, merged_union = load_redaction_polygons(args.redact.resolve(), epsg)
    prepared_union = prep(merged_union)
    print(f"[redact] loaded {len(named_polys)} redaction polygons (EPSG:{epsg})")

    out_dir.mkdir(parents=True, exist_ok=True)
    # Clean stale tiles from previous runs
    for old_tile in out_dir.glob("t*_*.png"):
        old_tile.unlink()

    # Stage copy so source .work/mumbai is NEVER modified.
    with tempfile.TemporaryDirectory(prefix="bambaiya-env-redact-") as tmp_str:
        staging = Path(tmp_str)
        for fname in STAGING_INPUT_FILES:
            link_or_copy(source / fname, staging / fname)

        shapes_table = pq.read_table(source / "shapes.parquet")
        redacted_shapes, anonymized_count = redact_shapes_table(shapes_table, origin, merged_union, prepared_union)
        pq.write_table(redacted_shapes, staging / "shapes.parquet")
        print(f"[redact] buildings anonymized: {anonymized_count} / {shapes_table.num_rows}")

        # Re-export tiles, sky.png, major.png, index.json from staging into out_dir.
        sys.path.insert(0, str(VENDOR_PIPELINE))
        import common as fb_common  # type: ignore[import-not-found]
        import export as fb_export  # type: ignore[import-not-found]

        fb_city = fb_common.City(staging / "city.json", out_dir)
        fb_export.run(fb_city)

    # Copy static runtime assets from source/data.
    for fname in STATIC_DATA_FILES:
        src_file = source_data / fname
        if src_file.exists():
            shutil.copy2(src_file, out_dir / fname)

    # Redact places.json deterministically.
    places_raw = json.loads((source_data / "places.json").read_text(encoding="utf-8"))
    places_kept, removed_count = redact_places(places_raw, origin, prepared_union)
    (out_dir / "places.json").write_text(
        json.dumps(places_kept, ensure_ascii=False, separators=(",", ":")),
        encoding="utf-8",
    )
    print(f"[redact] places removed: {removed_count} / {len(places_raw)} (kept {len(places_kept)})")

    manifest = build_manifest(
        out_dir=out_dir,
        origin=origin_list,
        zones_count=len(named_polys),
        places_before=len(places_raw),
        places_removed=removed_count,
        buildings_total=shapes_table.num_rows,
        buildings_anonymized=anonymized_count,
    )
    manifest_path = out_dir / "env-manifest.json"
    manifest_path.write_text(json.dumps(manifest, indent=2, sort_keys=True) + "\n", encoding="utf-8")
    total_bytes = sum(v["bytes"] for v in manifest["files"].values())
    print(f"[redact] wrote {len(manifest['files'])} files ({total_bytes / (1024 * 1024):.2f} MiB) + env-manifest.json -> {out_dir}")


if __name__ == "__main__":
    main()
