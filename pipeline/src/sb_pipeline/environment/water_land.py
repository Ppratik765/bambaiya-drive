"""Water and land-use GeoParquet extraction (Overture base + OSM)."""

from __future__ import annotations

import argparse
from pathlib import Path
from typing import Any

import duckdb
import geopandas as gpd
import pandas as pd
import shapely
from pyproj import Transformer
from shapely.geometry import box
from shapely.geometry.base import BaseGeometry
from shapely.ops import transform as shp_transform

from sb_pipeline.contracts import (
    BBox,
    CityConfig,
    LandClass,
    LandRecord,
    WaterRecord,
    WaterType,
)
from sb_pipeline.environment.osm_extract import (
    OsmAreaFeature,
    ensure_osm_pbf_clip,
    extract_osm_environment,
)
from sb_pipeline.terrain.config import (
    DEFAULT_MARGIN_M,
    bbox_to_utm_bounds,
    find_repo_root,
    load_city_config,
    setup_duckdb_s3,
    utm_bounds_to_wgs84,
)

OVERTURE_RELEASE = "2026-11-18.0"
OVERTURE_S3_BUCKET = "s3://overturemaps-us-west-2/release"


def _project_geom(geom: BaseGeometry, transformer: Transformer) -> BaseGeometry:
    return shp_transform(transformer.transform, geom)


def _ensure_polygonal(geom: BaseGeometry) -> BaseGeometry | None:
    if geom.is_empty:
        return None
    if not geom.is_valid:
        geom = shapely.make_valid(geom)
    if geom.geom_type in ("Polygon", "MultiPolygon"):
        return geom if not geom.is_empty else None
    if geom.geom_type == "GeometryCollection":
        polys = [
            g for g in geom.geoms if g.geom_type in ("Polygon", "MultiPolygon") and not g.is_empty
        ]
        if not polys:
            return None
        return shapely.unary_union(polys)
    return None


def _fetch_overture_base(
    theme_type: str,
    bbox: BBox,
    cache_path: Path,
    release: str = OVERTURE_RELEASE,
) -> pd.DataFrame:
    """Query Overture base/{water|land_use} for ``bbox`` via DuckDB and cache locally."""
    if cache_path.exists() and cache_path.stat().st_size > 0:
        return pd.read_parquet(cache_path)

    cache_path.parent.mkdir(parents=True, exist_ok=True)
    s3_glob = f"{OVERTURE_S3_BUCKET}/{release}/theme=base/type={theme_type}/*"
    con = duckdb.connect()
    try:
        setup_duckdb_s3(con, memory_limit="2GB")
        is_salt_col = "is_salt" if theme_type == "water" else "CAST(NULL AS BOOLEAN) AS is_salt"
        query = f"""
        SELECT
            id,
            subtype,
            class,
            names.primary AS name,
            {is_salt_col},
            ST_AsWKB(geometry) AS wkb
        FROM read_parquet('{s3_glob}', hive_partitioning=1)
        WHERE bbox.xmin <= ?
          AND bbox.xmax >= ?
          AND bbox.ymin <= ?
          AND bbox.ymax >= ?
        """
        df = con.execute(query, [bbox.east, bbox.west, bbox.north, bbox.south]).df()
    finally:
        con.close()

    tmp_path = cache_path.with_suffix(".parquet.part")
    try:
        df.to_parquet(tmp_path, index=False)
        tmp_path.replace(cache_path)
    finally:
        if tmp_path.exists():
            tmp_path.unlink(missing_ok=True)
    return df


def _map_overture_water_type(subtype: str | None, cls: str | None) -> WaterType | None:
    st = (subtype or "").lower()
    c = (cls or "").lower()
    if st == "ocean" or c == "ocean":
        return "sea"
    if c == "dock" or "harbour" in c or "harbor" in c:
        return "harbour"
    if c == "bay":
        return "harbour"
    if st == "canal" or c in ("canal", "drain"):
        return "canal"
    if st == "river" or c == "river":
        return "river"
    if st == "pond" or c == "pond":
        return "pond"
    if st == "reservoir" or c == "reservoir":
        return "reservoir"
    if c == "basin":
        return "basin"
    if st == "lake" or c == "lake":
        return "lake"
    if st == "water" and c == "water":
        return "pond"
    if c == "swimming_pool" or st == "human_made" or c == "shoal":
        return None
    return "pond"


def _map_osm_water_type(tags: dict[str, str]) -> WaterType | None:
    water = (tags.get("water") or "").lower()
    waterway = (tags.get("waterway") or "").lower()
    natural = (tags.get("natural") or "").lower()
    landuse = (tags.get("landuse") or "").lower()
    if waterway == "dock" or tags.get("harbour") == "yes":
        return "harbour"
    if natural == "bay":
        return "harbour"
    if water in ("lake", "oxbow"):
        return "lake"
    if water in ("pond", "reflecting_pool"):
        return "pond"
    if water == "reservoir" or landuse == "reservoir":
        return "reservoir"
    if water == "basin" or landuse == "basin":
        return "basin"
    if water in ("canal", "drain") or waterway == "canal":
        return "canal"
    if water == "river" or waterway == "riverbank":
        return "river"
    if water == "lagoon":
        return "creek"
    if natural == "water":
        return "pond"
    return None


def _map_osm_land_class(tags: dict[str, str]) -> LandClass:
    name = (tags.get("name") or "").lower()
    leisure = (tags.get("leisure") or "").lower()
    landuse = (tags.get("landuse") or "").lower()
    natural = (tags.get("natural") or "").lower()
    amenity = (tags.get("amenity") or "").lower()

    if "maidan" in name and (leisure or landuse in ("recreation_ground", "grass", "village_green")):
        return "maidan"
    if natural in ("beach", "sand"):
        return "beach"
    if landuse in ("port", "harbour") or tags.get("industrial") == "port" or tags.get("harbour"):
        return "port"
    if landuse == "cemetery" or amenity == "grave_yard":
        return "cemetery"
    if leisure == "garden":
        return "garden"
    if leisure in ("park", "dog_park"):
        return "park"
    if (
        leisure
        in (
            "recreation_ground",
            "pitch",
            "playground",
            "stadium",
            "sports_centre",
            "golf_course",
        )
        or landuse == "recreation_ground"
    ):
        return "recreation"
    if natural == "wetland" or "wetland" in tags:
        return "wetland"
    if natural in ("wood", "scrub") or landuse == "forest":
        return "forest"
    if landuse in ("grass", "meadow", "village_green") or natural == "grassland":
        return "grass"
    if landuse == "industrial":
        return "industrial"
    if landuse in ("commercial", "retail"):
        return "commercial"
    if landuse == "residential":
        return "residential"
    if landuse == "military" or "military" in tags:
        return "military"
    if landuse in ("institutional", "education", "religious") or amenity in (
        "school",
        "college",
        "university",
        "hospital",
        "courthouse",
        "place_of_worship",
        "public_building",
    ):
        return "institutional"
    return "other"


def _map_overture_land_class(subtype: str | None, cls: str | None) -> LandClass | None:
    st = (subtype or "").lower()
    c = (cls or "").lower()
    if st == "residential" and c == "residential":
        return "residential"
    if c == "commercial" or c == "retail":
        return "commercial"
    if c == "industrial":
        return "industrial"
    if st == "park" or c in ("park", "dog_park"):
        return "park"
    if c == "garden" or st == "horticulture":
        return "garden"
    if st == "cemetery" or c in ("cemetery", "grave_yard"):
        return "cemetery"
    if st == "military":
        return "military"
    if st in ("education", "medical", "religious") or c == "institutional":
        return "institutional"
    if st == "recreation" or c in ("recreation_ground", "playground", "stadium", "pitch", "track"):
        return "recreation"
    if c == "grass":
        return "grass"
    return None


def build_water_and_land(
    city: CityConfig,
    out_dir: Path,
    raw_dir: Path,
    *,
    smoke: bool = False,
    margin_m: float = DEFAULT_MARGIN_M,
    overture_water_df: pd.DataFrame | None = None,
    overture_land_df: pd.DataFrame | None = None,
    osm_pbf_path: Path | None = None,
) -> tuple[Path, Path]:
    """Build ``water.parquet`` and ``land.parquet`` in ``city.crs``."""
    mode = "smoke" if smoke else "full"
    target_bbox = city.smoke_bbox if smoke else city.bbox
    utm_bounds = bbox_to_utm_bounds(target_bbox, margin_m=margin_m, crs=city.crs)
    clip_poly_utm = box(*utm_bounds)
    wgs84_expanded = utm_bounds_to_wgs84(utm_bounds, crs=city.crs)
    to_utm = Transformer.from_crs("EPSG:4326", city.crs, always_xy=True)

    if overture_water_df is None:
        overture_water_df = _fetch_overture_base(
            "water",
            wgs84_expanded,
            raw_dir / "overture" / f"base_water_{mode}.parquet",
        )
    if overture_land_df is None:
        overture_land_df = _fetch_overture_base(
            "land_use",
            wgs84_expanded,
            raw_dir / "overture" / f"base_land_use_{mode}.parquet",
        )
    if osm_pbf_path is None:
        osm_pbf_path = ensure_osm_pbf_clip(
            wgs84_expanded,
            raw_dir,
            f"mumbai-{mode}",
        )

    osm_land_raw, osm_water_raw, _ = extract_osm_environment(osm_pbf_path, wgs84_expanded)

    # --- WATER ---
    water_rows: list[dict[str, Any]] = []
    water_geoms: list[BaseGeometry] = []
    sea_parts: list[BaseGeometry] = []
    non_sea_water_geoms: list[BaseGeometry] = []

    for row in overture_water_df.to_dict("records"):
        wtype = _map_overture_water_type(row.get("subtype"), row.get("class"))
        if wtype is None:
            continue
        geom_wgs = shapely.from_wkb(bytes(row["wkb"]))
        geom_utm = _ensure_polygonal(_project_geom(geom_wgs, to_utm))
        if geom_utm is None:
            continue
        clipped = _ensure_polygonal(geom_utm.intersection(clip_poly_utm))
        if clipped is None or clipped.area < 10.0:
            continue

        if wtype == "sea":
            sea_parts.append(clipped)
            continue

        name_val = row.get("name")
        name_str = str(name_val) if pd.notna(name_val) and str(name_val).strip() else None
        is_salt = row.get("is_salt")
        tidal = wtype in ("sea", "harbour", "creek") or (
            bool(is_salt) if pd.notna(is_salt) else False
        )
        rec = WaterRecord(
            id=f"water-ov-{row['id']}",
            water_type=wtype,
            name=name_str,
            source="overture",
            is_tidal=tidal,
            area_m2=round(float(clipped.area), 3),
        )
        water_rows.append(rec.model_dump())
        water_geoms.append(clipped)
        non_sea_water_geoms.append(clipped)

    # Merge Overture sea tiles into one clean closed sea polygon covering the sea side.
    if sea_parts:
        sea_union = _ensure_polygonal(shapely.unary_union(sea_parts).intersection(clip_poly_utm))
        if sea_union is not None and sea_union.area > 0:
            rec = WaterRecord(
                id="water-sea-arabian-01",
                water_type="sea",
                name="Arabian Sea",
                source="overture" if len(sea_parts) == 1 else "derived",
                is_tidal=True,
                area_m2=round(float(sea_union.area), 3),
            )
            water_rows.append(rec.model_dump())
            water_geoms.append(sea_union)

    # Supplement with OSM water polygons that don't heavily overlap existing non-sea water.
    existing_non_sea_union = (
        shapely.unary_union(non_sea_water_geoms) if non_sea_water_geoms else None
    )
    for feat in osm_water_raw:
        wtype = _map_osm_water_type(feat.tags)
        if wtype is None:
            continue
        geom_utm = _ensure_polygonal(_project_geom(feat.geometry, to_utm))
        if geom_utm is None:
            continue
        clipped = _ensure_polygonal(geom_utm.intersection(clip_poly_utm))
        if clipped is None or clipped.area < 25.0:
            continue
        if existing_non_sea_union is not None:
            inter = clipped.intersection(existing_non_sea_union).area
            if inter / max(clipped.area, 1.0) > 0.5:
                continue
        name_raw = feat.tags.get("name")
        rec = WaterRecord(
            id=f"water-{feat.osm_id}",
            water_type=wtype,
            name=name_raw.strip() if name_raw and name_raw.strip() else None,
            source="osm",
            is_tidal=wtype in ("sea", "harbour", "creek"),
            area_m2=round(float(clipped.area), 3),
        )
        water_rows.append(rec.model_dump())
        water_geoms.append(clipped)

    water_cols = ["id", "water_type", "name", "source", "is_tidal", "area_m2"]
    if water_rows:
        water_gdf = gpd.GeoDataFrame(water_rows, geometry=water_geoms, crs=city.crs)
        water_gdf = water_gdf.sort_values("id", kind="mergesort").reset_index(drop=True)
    else:
        water_gdf = gpd.GeoDataFrame(
            {c: pd.Series(dtype="object") for c in water_cols},
            geometry=gpd.GeoSeries([], crs=city.crs),
            crs=city.crs,
        )

    # --- LAND ---
    land_rows: list[dict[str, Any]] = []
    land_geoms: list[BaseGeometry] = []
    osm_land_geoms: list[BaseGeometry] = []

    def _add_osm_land(feat: OsmAreaFeature) -> None:
        geom_utm = _ensure_polygonal(_project_geom(feat.geometry, to_utm))
        if geom_utm is None:
            return
        clipped = _ensure_polygonal(geom_utm.intersection(clip_poly_utm))
        if clipped is None or clipped.area < 10.0:
            return
        lclass = _map_osm_land_class(feat.tags)
        name_raw = feat.tags.get("name")
        rec = LandRecord(
            id=f"land-{feat.osm_id}",
            land_class=lclass,
            name=name_raw.strip() if name_raw and name_raw.strip() else None,
            source="osm",
            area_m2=round(float(clipped.area), 3),
        )
        land_rows.append(rec.model_dump())
        land_geoms.append(clipped)
        osm_land_geoms.append(clipped)

    for feat in osm_land_raw:
        _add_osm_land(feat)

    # Supplement gaps with Overture base/land_use where OSM lacks coverage.
    osm_land_union = shapely.unary_union(osm_land_geoms) if osm_land_geoms else None
    for row in overture_land_df.to_dict("records"):
        lclass = _map_overture_land_class(row.get("subtype"), row.get("class"))
        if lclass is None:
            continue
        geom_wgs = shapely.from_wkb(bytes(row["wkb"]))
        geom_utm = _ensure_polygonal(_project_geom(geom_wgs, to_utm))
        if geom_utm is None:
            continue
        clipped = _ensure_polygonal(geom_utm.intersection(clip_poly_utm))
        if clipped is None or clipped.area < 250.0:
            continue
        if osm_land_union is not None:
            overlap = clipped.intersection(osm_land_union).area
            if overlap / max(clipped.area, 1.0) > 0.35:
                continue
        name_val = row.get("name")
        name_str = str(name_val) if pd.notna(name_val) and str(name_val).strip() else None
        if name_str and "maidan" in name_str.lower() and lclass in ("park", "recreation", "grass"):
            lclass = "maidan"
        rec = LandRecord(
            id=f"land-ov-{row['id']}",
            land_class=lclass,
            name=name_str,
            source="overture",
            area_m2=round(float(clipped.area), 3),
        )
        land_rows.append(rec.model_dump())
        land_geoms.append(clipped)

    land_cols = ["id", "land_class", "name", "source", "area_m2"]
    if land_rows:
        land_gdf = gpd.GeoDataFrame(land_rows, geometry=land_geoms, crs=city.crs)
        land_gdf = land_gdf.sort_values("id", kind="mergesort").reset_index(drop=True)
    else:
        land_gdf = gpd.GeoDataFrame(
            {c: pd.Series(dtype="object") for c in land_cols},
            geometry=gpd.GeoSeries([], crs=city.crs),
            crs=city.crs,
        )

    out_dir.mkdir(parents=True, exist_ok=True)
    water_out = out_dir / "water.parquet"
    land_out = out_dir / "land.parquet"
    water_gdf.to_parquet(water_out, index=False, compression="zstd")
    land_gdf.to_parquet(land_out, index=False, compression="zstd")
    return water_out, land_out


def main(argv: list[str] | None = None) -> int:
    """CLI entrypoint for water and land GeoParquet extraction."""
    repo_root = find_repo_root()
    parser = argparse.ArgumentParser(description="Build water.parquet and land.parquet")
    parser.add_argument("--city", type=Path, default=repo_root / "cities" / "mumbai.yaml")
    parser.add_argument("--raw-dir", type=Path, default=repo_root / "data" / "raw")
    parser.add_argument("--out-dir", type=Path, default=None)
    parser.add_argument("--smoke", action="store_true")
    parser.add_argument("--margin-m", type=float, default=DEFAULT_MARGIN_M)
    args = parser.parse_args(argv)

    city = load_city_config(args.city)
    out_dir = args.out_dir or (repo_root / "data" / "processed" / ("smoke" if args.smoke else ""))
    water_out, land_out = build_water_and_land(
        city,
        out_dir=out_dir,
        raw_dir=args.raw_dir,
        smoke=args.smoke,
        margin_m=args.margin_m,
    )
    w_gdf = gpd.read_parquet(water_out)
    l_gdf = gpd.read_parquet(land_out)
    print(f"Water written: {water_out} ({len(w_gdf)} rows)")
    print(f"Land written: {land_out} ({len(l_gdf)} rows)")
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
