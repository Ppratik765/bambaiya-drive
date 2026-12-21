"""Export compact vector map and left-hand navigation graph for the web map/minimap UI."""

from __future__ import annotations

import argparse
import gzip
import json
import math
from dataclasses import dataclass
from pathlib import Path
from typing import Any

import geopandas as gpd
import pandas as pd
import shapely
import yaml
from pyproj import Transformer
from shapely.geometry import LineString, MultiLineString, Polygon
from shapely.geometry.base import BaseGeometry

from sb_pipeline.contracts import CityConfig
from sb_pipeline.geo import latlon_to_utm, utm_to_local

PARK_CLASSES: frozenset[str] = frozenset(
    {"park", "maidan", "garden", "grass", "recreation", "forest"}
)
COAST_CLASSES: frozenset[str] = frozenset({"beach", "wetland"})

HIGHWAY_SIMPLIFY_M: dict[str, float] = {
    "motorway": 2.0,
    "motorway_link": 2.0,
    "trunk": 2.0,
    "trunk_link": 2.0,
    "primary": 2.0,
    "primary_link": 2.0,
    "secondary": 2.5,
    "secondary_link": 2.5,
    "tertiary": 3.0,
    "tertiary_link": 3.0,
    "unclassified": 3.5,
    "residential": 3.5,
    "living_street": 3.5,
    "service": 4.0,
    "track": 5.0,
    "footway": 4.0,
    "pedestrian": 3.5,
    "cycleway": 4.0,
}

MAP_ROAD_CLASSES: frozenset[str] = frozenset(
    {
        "motorway",
        "motorway_link",
        "trunk",
        "trunk_link",
        "primary",
        "primary_link",
        "secondary",
        "secondary_link",
        "tertiary",
        "tertiary_link",
        "unclassified",
        "residential",
        "living_street",
        "pedestrian",
    }
)

RANKED_PLACE_CATEGORIES: frozenset[str] = frozenset(
    {
        "historic_site",
        "landmark",
        "museum",
        "park",
        "beach",
        "train_station",
        "ferry_terminal",
        "hospital",
        "college_university",
        "university",
        "stadium_arena",
        "theater",
        "cinema",
        "hotel",
        "shopping_mall",
        "market",
        "art_gallery",
        "library",
        "plaza",
        "temple",
        "church",
        "mosque",
        "poi",
    }
)


@dataclass(frozen=True, slots=True)
class MapExportSummary:
    """Output paths and raw/gzipped byte sizes for vector map and nav graph."""

    map_path: Path
    map_gz_path: Path
    nav_path: Path
    nav_gz_path: Path
    map_raw_bytes: int
    map_gz_bytes: int
    nav_raw_bytes: int
    nav_gz_bytes: int
    landmarks_count: int
    areas_count: int
    nav_nodes_count: int
    nav_edges_count: int
    turn_restrictions_count: int


def _clean_str(val: Any) -> str | None:
    if val is None or bool(pd.isna(val)):
        return None
    s = str(val).strip()
    if not s or s.lower() in ("none", "nan", "null", "<na>"):
        return None
    return s


def _coords_to_flat_local(
    coords: Any,
    origin_e: float,
    origin_n: float,
    *,
    decimals: int = 1,
) -> list[float]:
    out: list[float] = []
    for pt in coords:
        wx, _, wz = utm_to_local(float(pt[0]), float(pt[1]), origin_e, origin_n)
        out.append(round(wx, decimals))
        out.append(round(wz, decimals))
    return out


def _extract_polygons(geom: BaseGeometry | None, min_area_m2: float) -> list[Polygon]:
    if geom is None or geom.is_empty:
        return []
    if not geom.is_valid:
        geom = shapely.make_valid(geom)
    if geom.geom_type == "Polygon":
        return [geom] if geom.area >= min_area_m2 else []
    if geom.geom_type in ("MultiPolygon", "GeometryCollection"):
        return [g for g in geom.geoms if g.geom_type == "Polygon" and g.area >= min_area_m2]
    return []


def _extract_lines(geom: BaseGeometry | None) -> list[LineString]:
    if geom is None or geom.is_empty:
        return []
    if isinstance(geom, LineString):
        return [geom]
    if isinstance(geom, MultiLineString):
        return [g for g in geom.geoms if not g.is_empty]
    if hasattr(geom, "geoms"):
        return [g for g in geom.geoms if isinstance(g, LineString) and not g.is_empty]
    return []


def _write_json_and_gz(
    payload: dict[str, Any],
    json_path: Path,
    gz_path: Path,
    *,
    write_plain: bool = True,
) -> tuple[int, int]:
    raw_bytes = json.dumps(payload, separators=(",", ":"), ensure_ascii=False).encode("utf-8")
    gz_bytes = gzip.compress(raw_bytes, compresslevel=9, mtime=0)
    json_path.parent.mkdir(parents=True, exist_ok=True)
    if write_plain:
        json_path.write_bytes(raw_bytes)
    gz_path.write_bytes(gz_bytes)
    return len(raw_bytes), len(gz_bytes)


def _export_areas(
    areas_yaml_path: Path | None,
    origin_e: float,
    origin_n: float,
    crs: str,
) -> list[dict[str, Any]]:
    if areas_yaml_path is None or not areas_yaml_path.is_file():
        return []
    data = yaml.safe_load(areas_yaml_path.read_text(encoding="utf-8")) or {}
    tf = Transformer.from_crs("EPSG:4326", crs, always_xy=True)
    areas: list[dict[str, Any]] = []
    for entry in data.get("areas") or []:
        ring = entry.get("polygon_wgs84") or []
        if len(ring) < 4:
            continue
        lons, lats = zip(*ring, strict=True)
        es, ns = tf.transform(list(lons), list(lats))
        poly = Polygon(list(zip(es, ns, strict=True)))
        c = poly.centroid
        cx, _, cz = utm_to_local(float(c.x), float(c.y), origin_e, origin_n)
        flat = _coords_to_flat_local(poly.exterior.coords, origin_e, origin_n, decimals=0)
        areas.append(
            {
                "id": str(entry["id"]),
                "name": str(entry.get("name", entry["id"])),
                "x": round(cx, 1),
                "z": round(cz, 1),
                "p": flat,
            }
        )
    areas.sort(key=lambda a: a["id"])
    return areas


def _export_landmarks(
    landmarks_resolved_path: Path | None,
    landmarks_yaml_path: Path | None,
    origin_e: float,
    origin_n: float,
    crs: str,
) -> list[dict[str, Any]]:
    by_id: dict[str, dict[str, Any]] = {}
    tf_to_wgs = Transformer.from_crs(crs, "EPSG:4326", always_xy=True)
    tf_to_utm = Transformer.from_crs("EPSG:4326", crs, always_xy=True)

    if landmarks_resolved_path is not None and landmarks_resolved_path.is_file():
        raw = json.loads(landmarks_resolved_path.read_text(encoding="utf-8"))
        for item in raw.get("landmarks") or []:
            lid = str(item.get("id", "")).strip()
            if not lid:
                continue
            lx = item.get("local_x")
            lz = item.get("local_z")
            lat = item.get("lat")
            lon = item.get("lon")
            if lx is None or lz is None:
                if item.get("x") is not None and item.get("y") is not None:
                    wx, _, wz = utm_to_local(float(item["x"]), float(item["y"]), origin_e, origin_n)
                    lx, lz = wx, wz
                elif lat is not None and lon is not None:
                    e, n = tf_to_utm.transform(float(lon), float(lat))
                    wx, _, wz = utm_to_local(float(e), float(n), origin_e, origin_n)
                    lx, lz = wx, wz
                else:
                    continue
            if lat is None or lon is None:
                e = origin_e + float(lx)
                n = origin_n - float(lz)
                lon, lat = tf_to_wgs.transform(e, n)
            by_id[lid] = {
                "id": lid,
                "name": str(item.get("name", lid)),
                "x": round(float(lx), 2),
                "z": round(float(lz), 2),
                "lat": round(float(lat), 6),
                "lon": round(float(lon), 6),
                "imp": int(item.get("importance", 5) or 5),
                "heading": 0.0,
            }

    # Ensure every landmark listed in landmarks.yaml is represented if it has coordinates
    if landmarks_yaml_path is not None and landmarks_yaml_path.is_file():
        raw_yaml = yaml.safe_load(landmarks_yaml_path.read_text(encoding="utf-8")) or {}
        for item in raw_yaml.get("landmarks") or []:
            lid = str(item.get("id", "")).strip()
            if not lid or lid in by_id:
                continue
            lat, lon = item.get("lat"), item.get("lon")
            if lat is None or lon is None:
                continue
            e, n = tf_to_utm.transform(float(lon), float(lat))
            wx, _, wz = utm_to_local(float(e), float(n), origin_e, origin_n)
            by_id[lid] = {
                "id": lid,
                "name": str(item.get("name", lid)),
                "x": round(float(wx), 2),
                "z": round(float(wz), 2),
                "lat": round(float(lat), 6),
                "lon": round(float(lon), 6),
                "imp": int(item.get("importance", 5) or 5),
                "heading": 0.0,
            }

    result = sorted(by_id.values(), key=lambda lm: (-lm["imp"], lm["id"]))
    return result


def _export_places(
    places_gdf: gpd.GeoDataFrame | None,
    origin_e: float,
    origin_n: float,
    *,
    max_places: int = 250,
) -> list[dict[str, Any]]:
    if places_gdf is None or places_gdf.empty:
        return []
    candidates: list[tuple[float, str, dict[str, Any]]] = []
    seen_names: set[str] = set()
    for row in places_gdf.itertuples(index=False):
        name = _clean_str(getattr(row, "name", None))
        if not name:
            continue
        cat = (_clean_str(getattr(row, "category", None)) or "poi").lower()
        if cat not in RANKED_PLACE_CATEGORIES:
            continue
        conf_raw = getattr(row, "confidence", 0.5)
        conf = float(conf_raw) if conf_raw is not None and math.isfinite(float(conf_raw)) else 0.5
        if conf < 0.55 and cat != "historic_site":
            continue
        name_key = name.lower()
        if name_key in seen_names:
            continue
        seen_names.add(name_key)
        px = getattr(row, "x", None)
        py = getattr(row, "y", None)
        if px is None or py is None or not math.isfinite(float(px)) or not math.isfinite(float(py)):
            geom = getattr(row, "geometry", None)
            if geom is None or geom.is_empty:
                continue
            px, py = float(geom.centroid.x), float(geom.centroid.y)
        wx, _, wz = utm_to_local(float(px), float(py), origin_e, origin_n)
        score = conf + (
            0.25 if cat in ("historic_site", "train_station", "museum", "park") else 0.0
        )
        entry: dict[str, Any] = {
            "n": name,
            "c": cat,
            "x": round(wx, 1),
            "z": round(wz, 1),
            "r": round(conf, 2),
        }
        hi = _clean_str(getattr(row, "name_hi", None))
        mr = _clean_str(getattr(row, "name_mr", None))
        if hi:
            entry["hi"] = hi
        if mr:
            entry["mr"] = mr
        candidates.append((score, name_key, entry))
    candidates.sort(key=lambda t: (-t[0], t[1]))
    return [t[2] for t in candidates[:max_places]]


def _export_vector_map(
    *,
    city: CityConfig,
    origin_e: float,
    origin_n: float,
    roads_gdf: gpd.GeoDataFrame | None,
    water_gdf: gpd.GeoDataFrame | None,
    land_gdf: gpd.GeoDataFrame | None,
    rail_gdf: gpd.GeoDataFrame | None,
    buildings_gdf: gpd.GeoDataFrame | None,
    places_gdf: gpd.GeoDataFrame | None,
    areas_yaml_path: Path | None,
    landmarks_resolved_path: Path | None,
    landmarks_yaml_path: Path | None,
    is_fixture: bool,
) -> dict[str, Any]:
    roads_out: list[dict[str, Any]] = []
    min_x, max_x = float("inf"), float("-inf")
    min_z, max_z = float("inf"), float("-inf")

    def _expand_bounds(flat_xz: list[float]) -> None:
        nonlocal min_x, max_x, min_z, max_z
        for i in range(0, len(flat_xz), 2):
            xv, zv = flat_xz[i], flat_xz[i + 1]
            if xv < min_x:
                min_x = xv
            if xv > max_x:
                max_x = xv
            if zv < min_z:
                min_z = zv
            if zv > max_z:
                max_z = zv

    if roads_gdf is not None and not roads_gdf.empty:
        # Sort deterministically by osm_id
        r_sorted = roads_gdf.sort_values(by="osm_id", kind="mergesort")
        for row in r_sorted.itertuples(index=False):
            hw = (_clean_str(getattr(row, "highway", None)) or "residential").lower()
            if hw not in MAP_ROAD_CLASSES:
                continue
            simp_tol = 0.5 if is_fixture else HIGHWAY_SIMPLIFY_M.get(hw, 3.0)
            name = _clean_str(getattr(row, "name", None))
            name_hi = _clean_str(getattr(row, "name_hi", None))
            name_mr = _clean_str(getattr(row, "name_mr", None))
            oneway = 1 if bool(getattr(row, "oneway", False)) else 0
            bridge = 1 if bool(getattr(row, "bridge", False)) else 0
            for line in _extract_lines(row.geometry):
                sl = line.simplify(simp_tol, preserve_topology=False) if simp_tol > 0 else line
                if not isinstance(sl, LineString) or len(sl.coords) < 2:
                    continue
                flat = _coords_to_flat_local(
                    sl.coords, origin_e, origin_n, decimals=1 if is_fixture else 0
                )
                if len(flat) < 4:
                    continue
                _expand_bounds(flat)
                rec: dict[str, Any] = {"c": hw, "p": flat}
                if name:
                    rec["n"] = name
                if name_hi:
                    rec["hi"] = name_hi
                if name_mr:
                    rec["mr"] = name_mr
                if oneway:
                    rec["o"] = 1
                if bridge:
                    rec["b"] = 1
                roads_out.append(rec)

    water_out: list[dict[str, Any]] = []
    if water_gdf is not None and not water_gdf.empty:
        for row in water_gdf.itertuples(index=False):
            w_type = _clean_str(getattr(row, "water_type", None)) or "sea"
            min_a = 10.0 if is_fixture else 500.0
            simp_tol = 1.0 if is_fixture else 8.0
            for poly in _extract_polygons(row.geometry, min_a):
                sp = poly.simplify(simp_tol, preserve_topology=True)
                for sub in _extract_polygons(sp, min_a):
                    ext = _coords_to_flat_local(
                        sub.exterior.coords, origin_e, origin_n, decimals=1 if is_fixture else 0
                    )
                    if len(ext) < 6:
                        continue
                    item: dict[str, Any] = {"t": w_type, "p": ext}
                    holes = []
                    for interior in sub.interiors:
                        h_flat = _coords_to_flat_local(
                            interior.coords, origin_e, origin_n, decimals=1 if is_fixture else 0
                        )
                        if len(h_flat) >= 6:
                            holes.append(h_flat)
                    if holes:
                        item["h"] = holes
                    water_out.append(item)

    parks_out: list[dict[str, Any]] = []
    if land_gdf is not None and not land_gdf.empty:
        for row in land_gdf.itertuples(index=False):
            lc = (_clean_str(getattr(row, "land_class", None)) or "other").lower()
            if lc not in PARK_CLASSES and lc not in COAST_CLASSES:
                continue
            min_a = 50.0 if is_fixture else 800.0
            simp_tol = 1.0 if is_fixture else 6.0
            name = _clean_str(getattr(row, "name", None))
            for poly in _extract_polygons(row.geometry, min_a):
                sp = poly.simplify(simp_tol, preserve_topology=True)
                for sub in _extract_polygons(sp, min_a):
                    ext = _coords_to_flat_local(
                        sub.exterior.coords, origin_e, origin_n, decimals=1 if is_fixture else 0
                    )
                    if len(ext) < 6:
                        continue
                    p_rec: dict[str, Any] = {"t": lc, "p": ext}
                    if name:
                        p_rec["n"] = name
                    parks_out.append(p_rec)

    rail_out: list[dict[str, Any]] = []
    if rail_gdf is not None and not rail_gdf.empty:
        for row in rail_gdf.itertuples(index=False):
            if bool(getattr(row, "tunnel", False)):
                continue
            name = _clean_str(getattr(row, "name", None))
            simp_tol = 1.0 if is_fixture else 5.0
            for line in _extract_lines(row.geometry):
                sl = line.simplify(simp_tol, preserve_topology=False) if simp_tol > 0 else line
                if not isinstance(sl, LineString) or len(sl.coords) < 2:
                    continue
                flat = _coords_to_flat_local(
                    sl.coords, origin_e, origin_n, decimals=1 if is_fixture else 0
                )
                if len(flat) >= 4:
                    r_rec: dict[str, Any] = {"p": flat}
                    if name:
                        r_rec["n"] = name
                    rail_out.append(r_rec)

    # Compact simplified building footprints for map block context (strictly budgeted)
    buildings_out: list[list[float]] = []
    if buildings_gdf is not None and not buildings_gdf.empty:
        min_b_area = 20.0 if is_fixture else 280.0
        simp_tol = 1.0 if is_fixture else 5.0
        b_list: list[tuple[float, list[float]]] = []
        for row in buildings_gdf.itertuples(index=False):
            geom = row.geometry
            if geom is None or geom.is_empty:
                continue
            for poly in _extract_polygons(geom, min_b_area):
                sp = poly.simplify(simp_tol, preserve_topology=True)
                for sub in _extract_polygons(sp, min_b_area):
                    ext = _coords_to_flat_local(sub.exterior.coords, origin_e, origin_n, decimals=0)
                    # Drop closing duplicate vertex for polygons (renderer closes automatically)
                    if len(ext) >= 8 and ext[0] == ext[-2] and ext[1] == ext[-1]:
                        ext = ext[:-2]
                    if len(ext) >= 6:
                        b_list.append((float(sub.area), ext))
        b_list.sort(key=lambda t: -t[0])
        cap = 500 if is_fixture else 6000
        buildings_out = [t[1] for t in b_list[:cap]]

    areas_out = _export_areas(areas_yaml_path, origin_e, origin_n, city.crs)
    landmarks_out = _export_landmarks(
        landmarks_resolved_path, landmarks_yaml_path, origin_e, origin_n, city.crs
    )
    places_out = _export_places(
        places_gdf, origin_e, origin_n, max_places=50 if is_fixture else 250
    )

    if not math.isfinite(min_x):
        min_x, max_x, min_z, max_z = -500.0, 500.0, -500.0, 500.0

    return {
        "v": 1,
        "city_id": city.id,
        "crs": city.crs,
        "traffic_side": city.traffic_side,
        "origin": {
            "lat": city.origin.lat,
            "lon": city.origin.lon,
            "utm_easting": round(origin_e, 3),
            "utm_northing": round(origin_n, 3),
        },
        "bounds": {
            "min_x": round(min_x, 1),
            "max_x": round(max_x, 1),
            "min_z": round(min_z, 1),
            "max_z": round(max_z, 1),
        },
        "roads": roads_out,
        "water": water_out,
        "parks": parks_out,
        "rail": rail_out,
        "buildings": buildings_out,
        "areas": areas_out,
        "landmarks": landmarks_out,
        "places": places_out,
    }


def _export_nav_graph(
    *,
    city: CityConfig,
    roadgraph: dict[str, Any],
    roads_gdf: gpd.GeoDataFrame | None,
) -> dict[str, Any]:
    # Build osm_id -> (name, name_hi, name_mr) lookup from roads.parquet
    osm_names: dict[int, tuple[str, str, str]] = {}
    if roads_gdf is not None and not roads_gdf.empty:
        for row in roads_gdf.itertuples(index=False):
            oid = int(getattr(row, "osm_id", 0) or 0)
            if oid == 0:
                continue
            n = _clean_str(getattr(row, "name", None)) or ""
            hi = _clean_str(getattr(row, "name_hi", None)) or ""
            mr = _clean_str(getattr(row, "name_mr", None)) or ""
            if n or hi or mr:
                osm_names[oid] = (n, hi, mr)

    node_id_to_idx: dict[str, int] = {}
    nodes_flat: list[float] = []
    for raw_n in sorted(roadgraph.get("nodes", []), key=lambda x: str(x["id"])):
        nid = str(raw_n["id"])
        node_id_to_idx[nid] = len(node_id_to_idx)
        nodes_flat.append(round(float(raw_n["x"]), 1))
        nodes_flat.append(round(float(raw_n["z"]), 1))

    hw_to_idx: dict[str, int] = {}
    hw_list: list[str] = []

    name_to_idx: dict[tuple[str, str, str], int] = {}
    names_en: list[str] = []
    names_hi: list[str] = []
    names_mr: list[str] = []

    edge_id_to_idx: dict[str, int] = {}
    edges_out: list[list[Any]] = []
    raw_edges_sorted = sorted(roadgraph.get("edges", []), key=lambda x: str(x["id"]))

    for raw_e in raw_edges_sorted:
        fn = str(raw_e["from_node"])
        tn = str(raw_e["to_node"])
        if fn not in node_id_to_idx or tn not in node_id_to_idx:
            continue
        f_idx = node_id_to_idx[fn]
        t_idx = node_id_to_idx[tn]
        hw = str(raw_e.get("highway", "residential")).lower()
        if hw not in hw_to_idx:
            hw_to_idx[hw] = len(hw_list)
            hw_list.append(hw)
        hw_idx = hw_to_idx[hw]

        oid = int(raw_e.get("osm_id", 0) or 0)
        n_tup = osm_names.get(oid, ("", "", ""))
        name_idx = -1
        if n_tup[0] or n_tup[1] or n_tup[2]:
            if n_tup not in name_to_idx:
                name_to_idx[n_tup] = len(names_en)
                names_en.append(n_tup[0])
                names_hi.append(n_tup[1])
                names_mr.append(n_tup[2])
            name_idx = name_to_idx[n_tup]

        geom = raw_e.get("geometry") or []
        mid_flat: list[float] = []
        if len(geom) > 2:
            for pt in geom[1:-1]:
                mid_flat.append(round(float(pt[0]), 1))
                mid_flat.append(round(float(pt[-1]), 1))

        eid = str(raw_e["id"])
        edge_id_to_idx[eid] = len(edges_out)
        edge_rec: list[Any] = [
            f_idx,
            t_idx,
            hw_idx,
            int(raw_e.get("lane_index", 0)),
            int(raw_e.get("lanes", 1)),
            round(float(raw_e.get("speed_kph", 30.0)), 1),
            1 if bool(raw_e.get("oneway", False)) else 0,
            1 if bool(raw_e.get("bridge", False)) else 0,
            1 if bool(raw_e.get("tunnel", False)) else 0,
            round(float(raw_e.get("width_m", 3.5)), 2),
            round(float(raw_e.get("length_m", 1.0)), 1),
            name_idx,
            oid,
        ]
        if mid_flat:
            edge_rec.append(mid_flat)
        edges_out.append(edge_rec)

    tr_out: list[list[Any]] = []
    for tr in sorted(roadgraph.get("turn_restrictions", []), key=lambda x: str(x.get("id", ""))):
        fe = str(tr.get("from_edge", ""))
        vn = str(tr.get("via_node", ""))
        te = str(tr.get("to_edge", ""))
        if fe not in edge_id_to_idx or vn not in node_id_to_idx or te not in edge_id_to_idx:
            continue
        tr_out.append(
            [
                edge_id_to_idx[fe],
                node_id_to_idx[vn],
                edge_id_to_idx[te],
                str(tr.get("restriction", "")),
            ]
        )

    signals_out: list[list[Any]] = []
    for sig in sorted(roadgraph.get("signals", []), key=lambda x: str(x.get("id", ""))):
        nid = str(sig.get("node_id", ""))
        n_idx = node_id_to_idx.get(nid, -1)
        signals_out.append(
            [
                n_idx,
                round(float(sig.get("x", 0.0)), 1),
                round(float(sig.get("z", 0.0)), 1),
                round(float(sig.get("cycle_s", 90.0)), 1),
                round(float(sig.get("green_s", 40.0)), 1),
                round(float(sig.get("amber_s", 4.0)), 1),
                round(float(sig.get("phase_offset_s", 0.0)), 1),
            ]
        )

    crossings_out: list[list[Any]] = []
    for cx in sorted(roadgraph.get("crossings", []), key=lambda x: str(x.get("id", ""))):
        eid = str(cx.get("edge_id", ""))
        e_idx = edge_id_to_idx.get(eid, -1)
        crossings_out.append(
            [
                round(float(cx.get("x", 0.0)), 1),
                round(float(cx.get("z", 0.0)), 1),
                e_idx,
                1 if bool(cx.get("controlled", False)) else 0,
                round(float(cx.get("width_m", 3.5)), 1),
            ]
        )

    return {
        "v": 1,
        "city_id": city.id,
        "traffic_side": str(roadgraph.get("traffic_side", city.traffic_side)),
        "highways": hw_list,
        "names": names_en,
        "names_hi": names_hi,
        "names_mr": names_mr,
        "nodes": nodes_flat,
        "edges": edges_out,
        "turn_restrictions": tr_out,
        "signals": signals_out,
        "crossings": crossings_out,
    }


def _read_parquet_opt(path: Path) -> gpd.GeoDataFrame | None:
    if not path.is_file():
        return None
    return gpd.read_parquet(path)


def export_map_and_nav(
    *,
    city_path: Path,
    data_dir: Path,
    out_dir: Path,
    prefix: str = "world",
    write_plain_json: bool = True,
) -> MapExportSummary:
    """Export compact ``<prefix>-map.json(.gz)`` and ``<prefix>-nav.json(.gz)``."""
    city_raw = yaml.safe_load(city_path.read_text(encoding="utf-8"))
    city = CityConfig.model_validate(city_raw)
    origin_e, origin_n = latlon_to_utm(city.origin.lat, city.origin.lon, crs=city.crs)

    roads_gdf = _read_parquet_opt(data_dir / "roads.parquet")
    water_gdf = _read_parquet_opt(data_dir / "water.parquet")
    land_gdf = _read_parquet_opt(data_dir / "land.parquet")
    rail_gdf = _read_parquet_opt(data_dir / "rail.parquet")
    buildings_gdf = _read_parquet_opt(data_dir / "buildings.parquet")
    places_gdf = _read_parquet_opt(data_dir / "places.parquet")

    areas_yaml_path = city_path.parent / city.config_files.areas
    landmarks_yaml_path = city_path.parent / city.config_files.landmarks
    landmarks_resolved_path = data_dir / "landmarks.resolved.json"

    is_fixture = prefix == "fixture"
    map_payload = _export_vector_map(
        city=city,
        origin_e=origin_e,
        origin_n=origin_n,
        roads_gdf=roads_gdf,
        water_gdf=water_gdf,
        land_gdf=land_gdf,
        rail_gdf=rail_gdf,
        buildings_gdf=buildings_gdf,
        places_gdf=places_gdf,
        areas_yaml_path=areas_yaml_path,
        landmarks_resolved_path=landmarks_resolved_path,
        landmarks_yaml_path=landmarks_yaml_path,
        is_fixture=is_fixture,
    )

    rg_path = data_dir / "roadgraph.json"
    if not rg_path.is_file():
        raise FileNotFoundError(f"Missing roadgraph.json in {data_dir}")
    roadgraph = json.loads(rg_path.read_text(encoding="utf-8"))
    nav_payload = _export_nav_graph(city=city, roadgraph=roadgraph, roads_gdf=roads_gdf)

    map_path = out_dir / f"{prefix}-map.json"
    map_gz_path = out_dir / f"{prefix}-map.json.gz"
    nav_path = out_dir / f"{prefix}-nav.json"
    nav_gz_path = out_dir / f"{prefix}-nav.json.gz"

    map_raw_b, map_gz_b = _write_json_and_gz(
        map_payload, map_path, map_gz_path, write_plain=write_plain_json
    )
    nav_raw_b, nav_gz_b = _write_json_and_gz(
        nav_payload, nav_path, nav_gz_path, write_plain=write_plain_json
    )

    return MapExportSummary(
        map_path=map_path,
        map_gz_path=map_gz_path,
        nav_path=nav_path,
        nav_gz_path=nav_gz_path,
        map_raw_bytes=map_raw_b,
        map_gz_bytes=map_gz_b,
        nav_raw_bytes=nav_raw_b,
        nav_gz_bytes=nav_gz_b,
        landmarks_count=len(map_payload["landmarks"]),
        areas_count=len(map_payload["areas"]),
        nav_nodes_count=len(nav_payload["nodes"]) // 2,
        nav_edges_count=len(nav_payload["edges"]),
        turn_restrictions_count=len(nav_payload["turn_restrictions"]),
    )


def main(argv: list[str] | None = None) -> int:
    """CLI entrypoint for exporting compact vector map and left-hand nav graph."""
    repo_root = Path(__file__).resolve().parents[4]
    parser = argparse.ArgumentParser(description="Export vector map and navigation graph.")
    parser.add_argument("--city", type=Path, default=repo_root / "cities" / "mumbai.yaml")
    parser.add_argument("--data-dir", type=Path, default=repo_root / "data" / "processed")
    parser.add_argument("--out-dir", type=Path, default=repo_root / "web" / "public" / "map")
    parser.add_argument("--prefix", type=str, default="world")
    parser.add_argument("--gz-only", action="store_true")
    args = parser.parse_args(argv)

    summary = export_map_and_nav(
        city_path=args.city.resolve(),
        data_dir=args.data_dir.resolve(),
        out_dir=args.out_dir.resolve(),
        prefix=args.prefix,
        write_plain_json=not args.gz_only,
    )
    print(
        f"Exported {args.prefix} map: raw={summary.map_raw_bytes / 1024:.1f} KB, "
        f"gz={summary.map_gz_bytes / 1024:.1f} KB | "
        f"nav: raw={summary.nav_raw_bytes / 1024:.1f} KB, "
        f"gz={summary.nav_gz_bytes / 1024:.1f} KB | "
        f"landmarks={summary.landmarks_count}, areas={summary.areas_count}, "
        f"nodes={summary.nav_nodes_count}, edges={summary.nav_edges_count}, "
        f"tr={summary.turn_restrictions_count}"
    )
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
