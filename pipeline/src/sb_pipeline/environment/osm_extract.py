"""Geofabrik OSM PBF caching, bbox clipping, and feature extraction via pyosmium."""

from __future__ import annotations

from dataclasses import dataclass
from pathlib import Path
from typing import Any

import osmium
import osmium.geom
import shapely
from shapely.geometry.base import BaseGeometry

from sb_pipeline.contracts import BBox
from sb_pipeline.terrain.config import download_cached, http_session

GEOFABRIK_WESTERN_INDIA_URL = "https://download.geofabrik.de/asia/india/western-zone-latest.osm.pbf"


@dataclass(frozen=True, slots=True)
class OsmTreePoint:
    """Raw OSM tree node in WGS84."""

    osm_id: int
    lon: float
    lat: float
    height_m: float | None
    tags: dict[str, str]


@dataclass(frozen=True, slots=True)
class OsmAreaFeature:
    """Raw OSM polygon/multipolygon feature in WGS84."""

    osm_id: str
    tags: dict[str, str]
    geometry: BaseGeometry


def ensure_osm_pbf_clip(
    bbox: BBox,
    raw_dir: Path,
    clip_name: str,
    *,
    source_pbf: Path | None = None,
    pbf_url: str = GEOFABRIK_WESTERN_INDIA_URL,
) -> Path:
    """Download Geofabrik western-zone extract (if needed) and clip to ``bbox``."""
    osm_dir = raw_dir / "osm"
    clipped_path = osm_dir / f"{clip_name}.osm.pbf"
    if clipped_path.exists() and clipped_path.stat().st_size > 0:
        return clipped_path

    if source_pbf is None:
        source_pbf = osm_dir / "western-zone-latest.osm.pbf"
        with http_session() as sess:
            download_cached(pbf_url, source_pbf, session=sess, timeout_s=600.0)

    if not source_pbf.exists():
        raise FileNotFoundError(f"Source OSM PBF not found: {source_pbf}")

    # Low-RAM C++-filtered extraction using IdTracker (no flex_mem node-location index).
    osm_dir.mkdir(parents=True, exist_ok=True)
    tmp_path = osm_dir / f"tmp-{clip_name}.osm.pbf"
    if tmp_path.exists():
        tmp_path.unlink()

    env_keys = (
        "landuse",
        "leisure",
        "natural",
        "waterway",
        "amenity",
        "military",
        "industrial",
    )
    keep = osmium.IdTracker()
    candidate_nodes = osmium.IdTracker()

    # 1. Collect member ways of tagged environment relations.
    rel_ways = osmium.IdTracker()
    has_rel_ways = False
    for obj in (
        osmium.FileProcessor(source_pbf)
        .with_filter(osmium.filter.EntityFilter(osmium.osm.RELATION))
        .with_filter(osmium.filter.KeyFilter(*env_keys))
    ):
        for m in obj.members:
            if m.type == "w":
                rel_ways.add_way(m.ref)
                has_rel_ways = True

    def _sample_node_refs(way_obj: Any) -> list[int]:
        nodes = way_obj.nodes
        n_len = len(nodes)
        if n_len == 0:
            return []
        if n_len <= 2:
            return [n.ref for n in nodes]
        return [nodes[0].ref, nodes[n_len // 2].ref, nodes[-1].ref]

    # 2. Collect sampled node references -> way IDs for tagged env ways and relation member ways.
    ref_to_ways: dict[int, list[int]] = {}
    for obj in (
        osmium.FileProcessor(source_pbf)
        .with_filter(osmium.filter.EntityFilter(osmium.osm.WAY))
        .with_filter(osmium.filter.KeyFilter(*env_keys))
    ):
        for ref in _sample_node_refs(obj):
            candidate_nodes.add_node(ref)
            ref_to_ways.setdefault(ref, []).append(obj.id)

    if has_rel_ways:
        for obj in (
            osmium.FileProcessor(source_pbf)
            .with_filter(osmium.filter.EntityFilter(osmium.osm.WAY))
            .with_filter(rel_ways.id_filter())
        ):
            for ref in _sample_node_refs(obj):
                candidate_nodes.add_node(ref)
                ref_to_ways.setdefault(ref, []).append(obj.id)

    # 3. Check bbox on natural=tree nodes and sampled way nodes.
    matched_ways = osmium.IdTracker()
    has_matched_ways = False
    for obj in (
        osmium.FileProcessor(source_pbf)
        .with_filter(osmium.filter.EntityFilter(osmium.osm.NODE))
        .with_filter(osmium.filter.TagFilter(("natural", "tree")))
    ):
        loc = obj.location
        if loc.valid() and (
            bbox.west <= loc.lon <= bbox.east and bbox.south <= loc.lat <= bbox.north
        ):
            keep.add_node(obj.id)

    for obj in (
        osmium.FileProcessor(source_pbf)
        .with_filter(osmium.filter.EntityFilter(osmium.osm.NODE))
        .with_filter(candidate_nodes.id_filter())
    ):
        loc = obj.location
        if loc.valid() and (
            bbox.west <= loc.lon <= bbox.east and bbox.south <= loc.lat <= bbox.north
        ):
            for wid in ref_to_ways.get(obj.id, ()):
                matched_ways.add_way(wid)
                keep.add_way(wid)
                has_matched_ways = True
    ref_to_ways.clear()

    # 4. Add all node references of matched ways via C++ id_filter.
    if has_matched_ways:
        for obj in (
            osmium.FileProcessor(source_pbf)
            .with_filter(osmium.filter.EntityFilter(osmium.osm.WAY))
            .with_filter(matched_ways.id_filter())
        ):
            keep.add_references(obj)

    # 5. Keep relations touching kept ways/nodes.
    for obj in (
        osmium.FileProcessor(source_pbf)
        .with_filter(osmium.filter.EntityFilter(osmium.osm.RELATION))
        .with_filter(osmium.filter.KeyFilter(*env_keys))
    ):
        if keep.contains_any_references(obj):
            keep.add_relation(obj.id)

    # 6. Stream matching objects via C++ id_filter into SimpleWriter.
    try:
        writer = osmium.SimpleWriter(str(tmp_path))
        try:
            for obj in osmium.FileProcessor(source_pbf).with_filter(keep.id_filter()):
                writer.add(obj)
        finally:
            writer.close()
        tmp_path.replace(clipped_path)
    finally:
        if tmp_path.exists():
            tmp_path.unlink(missing_ok=True)

    return clipped_path


def _parse_osm_height_m(tags: dict[str, str]) -> float | None:
    raw = tags.get("height") or tags.get("est_height")
    if not raw:
        return None
    cleaned = raw.strip().lower().removesuffix("m").strip()
    try:
        val = float(cleaned)
        return val if 0.5 <= val <= 80.0 else None
    except ValueError:
        return None


def extract_osm_environment(
    pbf_path: Path,
    bbox: BBox,
) -> tuple[list[OsmAreaFeature], list[OsmAreaFeature], list[OsmTreePoint]]:
    """Extract OSM land polygons, water polygons, and tree nodes from a PBF/OSM file."""
    wkb_factory = osmium.geom.WKBFactory()
    land_features: list[OsmAreaFeature] = []
    water_features: list[OsmAreaFeature] = []
    tree_points: list[OsmTreePoint] = []

    land_keys = ("landuse", "leisure", "natural", "amenity", "military", "industrial")
    water_natural = {"water", "bay", "wetland"}

    # Stream nodes for natural=tree
    for obj in (
        osmium.FileProcessor(pbf_path)
        .with_filter(osmium.filter.EntityFilter(osmium.osm.NODE))
        .with_filter(osmium.filter.TagFilter(("natural", "tree")))
    ):
        loc = obj.location
        if not loc.valid():
            continue
        if not (bbox.west <= loc.lon <= bbox.east and bbox.south <= loc.lat <= bbox.north):
            continue
        tags = dict(obj.tags)
        tree_points.append(
            OsmTreePoint(
                osm_id=int(obj.id),
                lon=float(loc.lon),
                lat=float(loc.lat),
                height_m=_parse_osm_height_m(tags),
                tags=tags,
            )
        )

    # Stream multipolygon areas for landuse and water
    proc = osmium.FileProcessor(pbf_path).with_areas().with_filter(osmium.filter.EmptyTagFilter())
    for obj in proc:
        if not obj.is_area():
            continue
        tags = dict(obj.tags)
        is_water = (
            tags.get("natural") in water_natural
            or tags.get("waterway") in {"riverbank", "dock", "canal", "reservoir"}
            or tags.get("landuse") in {"reservoir", "basin"}
            or "water" in tags
        )
        is_land = any(k in tags for k in land_keys)
        if not is_water and not is_land:
            continue

        try:
            wkb_hex: Any = wkb_factory.create_multipolygon(obj)
            geom = shapely.from_wkb(bytes.fromhex(str(wkb_hex)))
        except Exception:
            continue

        if geom.is_empty:
            continue
        if not geom.is_valid:
            geom = shapely.make_valid(geom)
        if geom.is_empty or geom.geom_type not in ("Polygon", "MultiPolygon"):
            continue

        prefix = "w" if obj.from_way() else "r"
        feat = OsmAreaFeature(
            osm_id=f"osm-{prefix}-{obj.orig_id()}",
            tags=tags,
            geometry=geom,
        )
        if is_water and tags.get("natural") != "wetland":
            water_features.append(feat)
        if is_land and tags.get("natural") != "water":
            land_features.append(feat)

    tree_points.sort(key=lambda t: t.osm_id)
    land_features.sort(key=lambda f: f.osm_id)
    water_features.sort(key=lambda f: f.osm_id)
    return land_features, water_features, tree_points
