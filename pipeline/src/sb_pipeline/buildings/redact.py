"""Restricted-zone redaction rules from cities/<city>/redact.yaml."""

from __future__ import annotations

from dataclasses import dataclass
from pathlib import Path
from typing import Any

import geopandas as gpd
import yaml
from pyproj import Transformer
from shapely.geometry import Polygon


@dataclass(frozen=True, slots=True)
class RedactZone:
    """Projected redaction polygon and action."""

    id: str
    action: str  # "anonymous_block" | "omit"
    polygon: Polygon


def load_redact_zones(redact_yaml_path: Path, target_crs: str = "EPSG:32643") -> list[RedactZone]:
    """Load and project redaction zones from cities/<city>/redact.yaml."""
    data: dict[str, Any] = yaml.safe_load(redact_yaml_path.read_text(encoding="utf-8")) or {}
    transformer = Transformer.from_crs("EPSG:4326", target_crs, always_xy=True)

    zones: list[RedactZone] = []
    for entry in data.get("zones") or []:
        ring = entry["polygon_wgs84"]
        xs, ys = zip(*ring, strict=True)
        px, py = transformer.transform(list(xs), list(ys))
        poly = Polygon(list(zip(px, py, strict=True)))
        zones.append(
            RedactZone(
                id=str(entry["id"]),
                action=str(entry["action"]),
                polygon=poly,
            )
        )
    return zones


def apply_redactions(
    buildings_gdf: gpd.GeoDataFrame,
    parts_gdf: gpd.GeoDataFrame,
    places_gdf: gpd.GeoDataFrame,
    zones: list[RedactZone],
) -> tuple[gpd.GeoDataFrame, gpd.GeoDataFrame, gpd.GeoDataFrame]:
    """Apply omit and anonymous_block redactions to buildings, parts, and place linkages."""
    b_out = buildings_gdf.copy()
    bp_out = parts_gdf.copy()
    p_out = places_gdf.copy()

    if not zones:
        return b_out, bp_out, p_out

    omit_ids: set[str] = set()
    anon_ids: set[str] = set()

    for zone in zones:
        if zone.action == "omit":
            if not b_out.empty:
                mask = b_out.geometry.intersects(zone.polygon)
                omit_ids.update(str(bid) for bid in b_out.loc[mask, "id"])
                b_out = b_out.loc[~mask].copy()
            if not bp_out.empty:
                part_mask = bp_out.geometry.intersects(zone.polygon)
                if "building_id" in bp_out.columns:
                    part_mask = part_mask | bp_out["building_id"].isin(omit_ids)
                bp_out = bp_out.loc[~part_mask].copy()
            if not p_out.empty:
                p_mask = p_out.geometry.intersects(zone.polygon) | p_out["building_id"].isin(
                    omit_ids
                )
                p_out.loc[p_mask, "building_id"] = None

        elif zone.action == "anonymous_block":
            if not b_out.empty:
                mask = b_out.geometry.intersects(zone.polygon)
                anon_ids.update(str(bid) for bid in b_out.loc[mask, "id"])
                b_out.loc[mask, "archetype"] = "generic"
                b_out.loc[mask, "name"] = None
                b_out.loc[mask, "is_landmark_id"] = None
            if not bp_out.empty:
                part_mask = bp_out.geometry.intersects(zone.polygon)
                if "building_id" in bp_out.columns:
                    part_mask = part_mask | bp_out["building_id"].isin(anon_ids)
                bp_out.loc[part_mask, "archetype"] = "generic"
                bp_out.loc[part_mask, "name"] = None
                bp_out.loc[part_mask, "is_landmark_id"] = None
            if not p_out.empty:
                p_mask = p_out.geometry.intersects(zone.polygon) | p_out["building_id"].isin(
                    anon_ids
                )
                p_out.loc[p_mask, "building_id"] = None

    return (
        b_out.reset_index(drop=True),
        bp_out.reset_index(drop=True),
        p_out.reset_index(drop=True),
    )
