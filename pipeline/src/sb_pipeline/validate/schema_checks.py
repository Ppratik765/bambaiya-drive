"""Schema, CRS, geometry validity, null-rate, enum, and bbox checks for M1 outputs."""

from __future__ import annotations

import json
import math
from collections import Counter
from typing import Any

import geopandas as gpd
import numpy as np
import pyarrow.parquet as pq
import rasterio
from jsonschema import Draft202012Validator, FormatChecker
from pydantic import TypeAdapter, ValidationError
from pyproj import CRS

from sb_pipeline.contracts import CONTRACT_MODELS, RoadGraph
from sb_pipeline.geo import latlon_to_utm, local_to_utm
from sb_pipeline.validate.config import ValidationContext, find_output_file
from sb_pipeline.validate.models import CheckStatus, LayerValidationResult

VECTOR_LAYER_CONTRACTS: tuple[tuple[str, str, str], ...] = (
    ("buildings", "buildings.parquet", "buildings"),
    ("building_parts", "building_parts.parquet", "buildings"),
    ("places", "places.parquet", "places"),
    ("roads", "roads.parquet", "roads"),
    ("rail", "rail.parquet", "rail"),
    ("lamps", "lamps.parquet", "lamps"),
    ("water", "water.parquet", "water"),
    ("land", "land.parquet", "land"),
    ("trees", "trees.parquet", "trees"),
)


def _row_id(row: dict[str, Any], index: int) -> str:
    for key in ("id", "osm_id"):
        if key in row and row[key] is not None:
            return str(row[key])
    return f"row[{index}]"


def _normalize_py_value(val: Any) -> Any:
    if isinstance(val, float) and math.isnan(val):
        return None
    if isinstance(val, np.generic):
        item = val.item()
        if isinstance(item, float) and math.isnan(item):
            return None
        return item
    return val


def _extract_enum_columns(schema: dict[str, Any]) -> dict[str, list[str]]:
    enums: dict[str, list[str]] = {}
    for prop, prop_schema in schema.get("properties", {}).items():
        if "enum" in prop_schema:
            enums[prop] = [str(v) for v in prop_schema["enum"]]
    return enums


def _validate_vector_layer(
    ctx: ValidationContext,
    name: str,
    filename: str,
    contract_name: str,
) -> LayerValidationResult:
    path = find_output_file(ctx, filename)
    if path is None:
        status: CheckStatus = "skipped" if ctx.allow_missing else "fail"
        msg = f"Missing required file: {filename}"
        return LayerValidationResult(
            name=name,
            filename=filename,
            kind="geoparquet",
            status=status,
            exists=False,
            messages=[msg],
        )

    schema = json.loads((ctx.contracts_dir / f"{contract_name}.schema.json").read_text("utf-8"))
    validator = Draft202012Validator(schema, format_checker=FormatChecker())
    model_cls = CONTRACT_MODELS[contract_name]

    messages: list[str] = []
    warnings: list[str] = []
    offending_ids: list[str] = []
    status: CheckStatus = "pass"

    table = pq.read_table(path)
    geom_col_name: str | None = None
    crs_str: str | None = None
    crs_ok = False
    invalid_geometries = 0
    empty_geometries = 0
    out_of_bbox_count = 0

    try:
        gdf = gpd.read_parquet(path)
        geom_col_name = gdf.geometry.name
        if gdf.crs is not None:
            crs_str = gdf.crs.to_string()
            target_crs = CRS.from_user_input(ctx.city.crs)
            crs_ok = gdf.crs == target_crs or gdf.crs.to_epsg() == target_crs.to_epsg()
        if not crs_ok:
            status = "fail"
            messages.append(f"CRS mismatch: got {crs_str!r}, expected {ctx.city.crs}")
    except Exception as exc:  # noqa: BLE001
        gdf = None
        status = "fail"
        messages.append(f"Failed to read GeoParquet geometry metadata: {exc}")

    drop_cols = [geom_col_name] if geom_col_name and geom_col_name in table.column_names else []
    attr_table = table.drop(drop_cols) if drop_cols else table
    raw_rows = attr_table.to_pylist()
    rows = [{k: _normalize_py_value(v) for k, v in r.items()} for r in raw_rows]
    row_count = len(rows)

    # Null rates per attribute column
    null_rates: dict[str, float] = {}
    if row_count > 0:
        for col in attr_table.column_names:
            null_count = attr_table[col].null_count
            null_rates[col] = round(100.0 * null_count / row_count, 2)
    else:
        for col in attr_table.column_names:
            null_rates[col] = 0.0

    # Enum distributions
    enum_cols = _extract_enum_columns(schema)
    enum_distributions: dict[str, dict[str, int]] = {}
    for col in enum_cols:
        if col in attr_table.column_names:
            counts = Counter(str(r.get(col)) for r in rows if r.get(col) is not None)
            enum_distributions[col] = dict(sorted(counts.items()))

    # Validate rows against Pydantic model + JSON Schema
    schema_errors = 0
    if row_count > 0:
        list_adapter = TypeAdapter(list[model_cls])  # type: ignore[valid-type]
        try:
            list_adapter.validate_python(rows)
        except ValidationError:
            for idx, row in enumerate(rows):
                try:
                    model_cls.model_validate(row)
                except ValidationError as exc:
                    schema_errors += 1
                    rid = _row_id(row, idx)
                    if len(offending_ids) < 20:
                        offending_ids.append(rid)
                    if len(messages) < 15:
                        err_msg = exc.errors()[0]["msg"]
                        loc = ".".join(str(p) for p in exc.errors()[0]["loc"])
                        messages.append(f"Schema error {rid} ({loc}): {err_msg}")
        # Also run jsonschema on a bounded sample to catch JSON Schema-only nuances
        sample_step = max(1, row_count // 200)
        for idx in range(0, row_count, sample_step):
            js_errs = list(validator.iter_errors(rows[idx]))
            if js_errs:
                schema_errors += len(js_errs)
                rid = _row_id(rows[idx], idx)
                if len(offending_ids) < 20 and rid not in offending_ids:
                    offending_ids.append(rid)
                if len(messages) < 15:
                    messages.append(f"JSON Schema error {rid}: {js_errs[0].message}")

    if schema_errors > 0:
        status = "fail"

    # Geometry checks
    if gdf is not None and row_count > 0:
        geoms = gdf.geometry
        is_null_or_empty = geoms.isna() | geoms.is_empty
        empty_geometries = int(is_null_or_empty.sum())
        if empty_geometries > 0:
            status = "fail"
            bad_idx = np.flatnonzero(is_null_or_empty.to_numpy())[:10]
            for i in bad_idx:
                rid = _row_id(rows[int(i)], int(i))
                if len(offending_ids) < 20 and rid not in offending_ids:
                    offending_ids.append(rid)
            messages.append(f"Found {empty_geometries} null/empty geometries")

        non_empty_mask = ~is_null_or_empty
        if non_empty_mask.any():
            valid_series = geoms[non_empty_mask].is_valid
            invalid_mask = ~valid_series
            invalid_geometries = int(invalid_mask.sum())
            if invalid_geometries > 0:
                status = "fail"
                bad_positions = geoms[non_empty_mask].index[invalid_mask.to_numpy()][:10]
                for idx_pos in bad_positions:
                    pos = (
                        int(gdf.index.get_loc(idx_pos)) if not isinstance(idx_pos, int) else idx_pos
                    )
                    rid = _row_id(rows[pos], pos)
                    if len(offending_ids) < 20 and rid not in offending_ids:
                        offending_ids.append(rid)
                messages.append(f"Found {invalid_geometries} invalid geometries")

            # Bbox + margin containment check
            margin_poly = ctx.active_utm_bounds_with_margin.to_shapely()
            within_mask = geoms[non_empty_mask].within(margin_poly)
            outside_mask = ~within_mask
            out_of_bbox_count = int(outside_mask.sum())
            if out_of_bbox_count > 0:
                status = "fail"
                bad_positions = geoms[non_empty_mask].index[outside_mask.to_numpy()][:10]
                for idx_pos in bad_positions:
                    pos = (
                        int(gdf.index.get_loc(idx_pos)) if not isinstance(idx_pos, int) else idx_pos
                    )
                    rid = _row_id(rows[pos], pos)
                    if len(offending_ids) < 20 and rid not in offending_ids:
                        offending_ids.append(rid)
                messages.append(
                    f"{out_of_bbox_count} features extend outside active bbox + "
                    f"{ctx.margin_m:.0f} m margin"
                )

            # Building slivers check (< 3 m2)
            if name == "buildings":
                sliver_mask = geoms[non_empty_mask].area < 3.0
                sliver_count = int(sliver_mask.sum())
                if sliver_count > 0:
                    status = "fail"
                    messages.append(f"Found {sliver_count} building slivers with area < 3 m2")

            # Coordinate consistency for x/y point layers
            if name in ("places", "lamps", "trees") and "x" in attr_table.column_names:
                xs = gdf.geometry.x.to_numpy()
                ys = gdf.geometry.y.to_numpy()
                col_x = np.array([float(r["x"]) for r in rows])
                col_y = np.array([float(r["y"]) for r in rows])
                max_diff = float(np.nanmax(np.hypot(xs - col_x, ys - col_y)))
                if max_diff > 0.5:
                    if status == "pass":
                        status = "warn"
                    warnings.append(
                        f"{filename}: geometry (x, y) differs from x/y columns "
                        f"by up to {max_diff:.2f} m"
                    )

    if row_count == 0 and name not in ("building_parts", "rail"):
        if status == "pass":
            status = "warn"
        warnings.append(f"{filename} has 0 rows")

    return LayerValidationResult(
        name=name,
        filename=filename,
        kind="geoparquet",
        status=status,
        exists=True,
        row_count=row_count,
        crs=crs_str,
        crs_ok=crs_ok,
        schema_errors=schema_errors,
        invalid_geometries=invalid_geometries,
        empty_geometries=empty_geometries,
        out_of_bbox_count=out_of_bbox_count,
        null_rates=null_rates,
        enum_distributions=enum_distributions,
        messages=messages,
        warnings=warnings,
        offending_ids=offending_ids,
        source_path=str(path),
    )


def _validate_roadgraph(ctx: ValidationContext) -> LayerValidationResult:
    filename = "roadgraph.json"
    path = find_output_file(ctx, filename)
    if path is None:
        status: CheckStatus = "skipped" if ctx.allow_missing else "fail"
        return LayerValidationResult(
            name="roadgraph",
            filename=filename,
            kind="json",
            status=status,
            exists=False,
            messages=[f"Missing required file: {filename}"],
        )

    messages: list[str] = []
    warnings: list[str] = []
    offending_ids: list[str] = []
    status: CheckStatus = "pass"

    data = json.loads(path.read_text(encoding="utf-8"))
    schema = json.loads((ctx.contracts_dir / "roadgraph.schema.json").read_text(encoding="utf-8"))
    validator = Draft202012Validator(schema, format_checker=FormatChecker())

    schema_errors = 0
    for err in validator.iter_errors(data):
        schema_errors += 1
        if len(messages) < 15:
            messages.append(f"roadgraph.json schema error: {err.message}")

    try:
        rg = RoadGraph.model_validate(data)
    except ValidationError as exc:
        schema_errors += len(exc.errors())
        for err in exc.errors()[:10]:
            messages.append(f"roadgraph.json model error {err['loc']}: {err['msg']}")
        return LayerValidationResult(
            name="roadgraph",
            filename=filename,
            kind="json",
            status="fail",
            exists=True,
            schema_errors=schema_errors,
            messages=messages,
            source_path=str(path),
        )

    if schema_errors > 0:
        status = "fail"

    crs_ok = rg.crs == ctx.city.crs
    if not crs_ok:
        status = "fail"
        messages.append(f"roadgraph.json CRS mismatch: {rg.crs!r} != {ctx.city.crs!r}")

    if rg.traffic_side != ctx.city.traffic_side:
        status = "fail"
        messages.append(
            f"roadgraph.json traffic_side mismatch: "
            f"{rg.traffic_side!r} != {ctx.city.traffic_side!r}"
        )

    if rg.city_id != ctx.city.id:
        status = "fail"
        messages.append(f"roadgraph.json city_id mismatch: {rg.city_id!r} != {ctx.city.id!r}")

    node_ids = {n.id for n in rg.nodes}
    edge_ids = {e.id for e in rg.edges}

    missing_refs = 0
    for edge in rg.edges:
        if edge.from_node not in node_ids or edge.to_node not in node_ids:
            missing_refs += 1
            if len(offending_ids) < 20:
                offending_ids.append(edge.id)
    for sig in rg.signals:
        if sig.node_id not in node_ids:
            missing_refs += 1
            if len(offending_ids) < 20:
                offending_ids.append(sig.id)
    for cx in rg.crossings:
        if cx.node_id not in node_ids or cx.edge_id not in edge_ids:
            missing_refs += 1
            if len(offending_ids) < 20:
                offending_ids.append(cx.id)
    for tr in rg.turn_restrictions:
        if (
            tr.from_edge not in edge_ids
            or tr.to_edge not in edge_ids
            or tr.via_node not in node_ids
        ):
            missing_refs += 1
            if len(offending_ids) < 20:
                offending_ids.append(tr.id)

    if missing_refs > 0:
        status = "fail"
        messages.append(f"roadgraph.json has {missing_refs} broken node/edge references")

    # Local -> UTM bbox containment check on nodes
    b = ctx.active_utm_bounds_with_margin
    out_of_bbox = 0
    for node in rg.nodes:
        easting, northing = local_to_utm(node.x, node.z, ctx.origin_easting, ctx.origin_northing)
        if not (b.min_x <= easting <= b.max_x and b.min_y <= northing <= b.max_y):
            out_of_bbox += 1
            if len(offending_ids) < 20:
                offending_ids.append(node.id)
    if out_of_bbox > 0:
        status = "fail"
        messages.append(
            f"{out_of_bbox} roadgraph nodes map outside active bbox + {ctx.margin_m:.0f} m margin"
        )

    edge_side_counts = Counter(e.side for e in rg.edges)
    edge_hw_counts = Counter(e.highway for e in rg.edges)

    return LayerValidationResult(
        name="roadgraph",
        filename=filename,
        kind="json",
        status=status,
        exists=True,
        row_count=len(rg.edges),
        crs=rg.crs,
        crs_ok=crs_ok,
        schema_errors=schema_errors,
        out_of_bbox_count=out_of_bbox,
        enum_distributions={
            "edge_side": dict(sorted(edge_side_counts.items())),
            "edge_highway": dict(sorted(edge_hw_counts.items())),
        },
        raster_stats={
            "nodes": len(rg.nodes),
            "edges": len(rg.edges),
            "signals": len(rg.signals),
            "crossings": len(rg.crossings),
            "turn_restrictions": len(rg.turn_restrictions),
        },
        messages=messages,
        warnings=warnings,
        offending_ids=offending_ids,
        source_path=str(path),
    )


def parse_resolved_landmarks(data: Any, crs: str) -> list[dict[str, Any]]:
    """Normalize landmarks.resolved.json across list, {landmarks: [...]}, or {id: {...}} shapes."""
    entries: list[dict[str, Any]] = []
    if isinstance(data, dict) and isinstance(data.get("landmarks"), list):
        raw_list = data["landmarks"]
    elif isinstance(data, list):
        raw_list = data
    elif isinstance(data, dict):
        raw_list = [
            dict(v, id=v.get("id", k)) if isinstance(v, dict) else {"id": k}
            for k, v in data.items()
        ]
    else:
        return []

    for item in raw_list:
        if not isinstance(item, dict):
            continue
        rec = dict(item)
        x = rec.get("x") or rec.get("easting_m") or rec.get("utm_x")
        y = rec.get("y") or rec.get("northing_m") or rec.get("utm_y")
        lat = rec.get("lat")
        lon = rec.get("lon")
        if (x is None or y is None) and lat is not None and lon is not None:
            x, y = latlon_to_utm(float(lat), float(lon), crs=crs)
        rec["_x"] = float(x) if x is not None else None
        rec["_y"] = float(y) if y is not None else None
        entries.append(rec)
    return entries


def _validate_landmarks_resolved(ctx: ValidationContext) -> LayerValidationResult:
    filename = "landmarks.resolved.json"
    path = find_output_file(ctx, filename)
    if path is None:
        status: CheckStatus = "skipped" if ctx.allow_missing else "fail"
        return LayerValidationResult(
            name="landmarks_resolved",
            filename=filename,
            kind="json",
            status=status,
            exists=False,
            messages=[f"Missing required file: {filename}"],
        )

    messages: list[str] = []
    warnings: list[str] = []
    offending_ids: list[str] = []
    status: CheckStatus = "pass"

    data = json.loads(path.read_text(encoding="utf-8"))
    entries = parse_resolved_landmarks(data, ctx.city.crs)
    if not entries:
        status = "fail"
        messages.append("landmarks.resolved.json contains 0 parsed landmark entries")

    b = ctx.full_utm_bounds.buffered(ctx.margin_m)
    out_of_bbox = 0
    schema_errors = 0
    for idx, rec in enumerate(entries):
        lid = str(rec.get("id") or f"idx[{idx}]")
        if not rec.get("id") or not rec.get("name"):
            schema_errors += 1
            offending_ids.append(lid)
        rx, ry = rec.get("_x"), rec.get("_y")
        if rx is not None and ry is not None:
            if not (b.min_x <= rx <= b.max_x and b.min_y <= ry <= b.max_y):
                out_of_bbox += 1
                offending_ids.append(lid)

    if schema_errors > 0:
        status = "fail"
        messages.append(f"{schema_errors} landmark entries missing id or name")
    if out_of_bbox > 0:
        status = "fail"
        messages.append(f"{out_of_bbox} resolved landmarks fall outside city bbox + margin")

    return LayerValidationResult(
        name="landmarks_resolved",
        filename=filename,
        kind="json",
        status=status,
        exists=True,
        row_count=len(entries),
        crs=ctx.city.crs,
        crs_ok=True,
        schema_errors=schema_errors,
        out_of_bbox_count=out_of_bbox,
        messages=messages,
        warnings=warnings,
        offending_ids=offending_ids[:20],
        source_path=str(path),
    )


def _validate_raster(ctx: ValidationContext, name: str, filename: str) -> LayerValidationResult:
    path = find_output_file(ctx, filename)
    if path is None:
        status: CheckStatus = "skipped" if ctx.allow_missing else "fail"
        return LayerValidationResult(
            name=name,
            filename=filename,
            kind="raster",
            status=status,
            exists=False,
            messages=[f"Missing required file: {filename}"],
        )

    messages: list[str] = []
    warnings: list[str] = []
    status: CheckStatus = "pass"

    with rasterio.open(path) as src:
        crs_str = src.crs.to_string() if src.crs is not None else None
        target_crs = CRS.from_user_input(ctx.city.crs)
        crs_ok = src.crs is not None and (
            src.crs == target_crs or src.crs.to_epsg() == target_crs.to_epsg()
        )
        if not crs_ok:
            status = "fail"
            messages.append(f"CRS mismatch: got {crs_str!r}, expected {ctx.city.crs}")

        if src.width <= 0 or src.height <= 0:
            status = "fail"
            messages.append(f"Empty raster dimensions: {src.width}x{src.height}")

        if name == "macrocolor":
            if src.count != 3:
                status = "fail"
                messages.append(f"macrocolor.tif expected 3 RGB bands, got {src.count}")
            if str(src.dtypes[0]) != "uint8":
                status = "fail"
                messages.append(f"macrocolor.tif expected uint8 dtype, got {src.dtypes[0]}")
        elif src.count < 1:
            status = "fail"
            messages.append(f"{filename} has 0 bands")

        # Bounds check: raster must intersect active bbox and stay within reasonable margin
        rb = src.bounds
        ab = ctx.active_utm_bounds
        intersects_active = not (
            rb.right < ab.min_x or rb.left > ab.max_x or rb.top < ab.min_y or rb.bottom > ab.max_y
        )
        if not intersects_active:
            status = "fail"
            messages.append(f"{filename} bounds {rb} do not intersect active UTM bbox")

        # Check coverage of active bbox (warn if partial coverage)
        covers_active = (
            rb.left <= ab.min_x + 20.0
            and rb.right >= ab.max_x - 20.0
            and rb.bottom <= ab.min_y + 20.0
            and rb.top >= ab.max_y - 20.0
        )
        if not covers_active:
            if status == "pass":
                status = "warn"
            warnings.append(f"{filename} does not fully cover active bbox")

        # Windowed scan for min/max/nodata stats
        nodata = src.nodata
        total_pixels = src.width * src.height
        valid_pixels = 0
        min_val = math.inf
        max_val = -math.inf
        sum_val = 0.0

        for _, window in src.block_windows(1):
            arr = src.read(1, window=window)
            mask = np.isfinite(arr)
            if nodata is not None and not (isinstance(nodata, float) and math.isnan(nodata)):
                mask &= arr != nodata
            if np.any(mask):
                vals = arr[mask].astype(np.float64)
                valid_pixels += int(vals.size)
                vmin = float(vals.min())
                vmax = float(vals.max())
                if vmin < min_val:
                    min_val = vmin
                if vmax > max_val:
                    max_val = vmax
                sum_val += float(vals.sum())

        if valid_pixels == 0:
            status = "fail"
            messages.append(f"{filename} has 0 valid non-nodata pixels")
            mean_val = 0.0
            min_val = 0.0
            max_val = 0.0
        else:
            mean_val = sum_val / valid_pixels

        if name == "canopy" and valid_pixels > 0 and min_val < -0.5:
            status = "fail"
            messages.append(f"canopy.tif contains negative canopy heights (min={min_val:.2f} m)")

        nodata_pct = round(100.0 * (total_pixels - valid_pixels) / max(1, total_pixels), 2)
        raster_stats: dict[str, float | int | str] = {
            "width": src.width,
            "height": src.height,
            "bands": src.count,
            "dtype": str(src.dtypes[0]),
            "res_m": round(float(abs(src.res[0])), 2),
            "min": round(min_val, 3),
            "max": round(max_val, 3),
            "mean": round(mean_val, 3),
            "nodata_pct": nodata_pct,
        }

    return LayerValidationResult(
        name=name,
        filename=filename,
        kind="raster",
        status=status,
        exists=True,
        row_count=valid_pixels,
        crs=crs_str,
        crs_ok=crs_ok,
        raster_stats=raster_stats,
        messages=messages,
        warnings=warnings,
        source_path=str(path),
    )


def validate_all_layers(ctx: ValidationContext) -> list[LayerValidationResult]:
    """Run contract, CRS, geometry, and bounds checks across all M1 outputs."""
    results: list[LayerValidationResult] = []
    for name, filename, contract_name in VECTOR_LAYER_CONTRACTS:
        results.append(_validate_vector_layer(ctx, name, filename, contract_name))

    results.append(_validate_roadgraph(ctx))
    results.append(_validate_landmarks_resolved(ctx))
    results.append(_validate_raster(ctx, "terrain", "terrain.tif"))
    results.append(_validate_raster(ctx, "macrocolor", "macrocolor.tif"))
    results.append(_validate_raster(ctx, "canopy", "canopy.tif"))
    return results
