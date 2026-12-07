"""Neighbourhood area priors loader and spatial lookup."""

from __future__ import annotations

from dataclasses import dataclass
from pathlib import Path
from typing import Any

import yaml
from pyproj import Transformer
from shapely.geometry import Point, Polygon
from shapely.strtree import STRtree


@dataclass(frozen=True, slots=True)
class AreaPrior:
    """Projected neighbourhood polygon with archetype and height priors."""

    id: str
    name: str
    polygon: Polygon
    area_m2: float
    archetype_priors: dict[str, float]
    min_height_m: float
    median_height_m: float
    max_height_m: float


class AreasIndex:
    """Spatial index of neighbourhood priors in projected coordinates."""

    def __init__(self, areas: list[AreaPrior]) -> None:
        # Sort smallest-polygon-first, then id ascending, for deterministic tie-breaking
        self.areas = sorted(areas, key=lambda a: (a.area_m2, a.id))
        self._polys = [a.polygon for a in self.areas]
        self._tree = STRtree(self._polys) if self._polys else None

    def lookup(self, x: float, y: float) -> AreaPrior | None:
        """Return the highest-specificity area containing (x, y), or None."""
        if self._tree is None:
            return None
        pt = Point(x, y)
        matches = sorted(self._tree.query(pt, predicate="intersects"))
        for idx in matches:
            if self.areas[idx].polygon.covers(pt):
                return self.areas[idx]
        return None


def load_areas_index(areas_yaml_path: Path, target_crs: str = "EPSG:32643") -> AreasIndex:
    """Load cities/<city>/areas.yaml and project polygons to target_crs."""
    data: dict[str, Any] = yaml.safe_load(areas_yaml_path.read_text(encoding="utf-8")) or {}
    transformer = Transformer.from_crs("EPSG:4326", target_crs, always_xy=True)

    items: list[AreaPrior] = []
    for entry in data.get("areas", []):
        ring = entry["polygon_wgs84"]
        xs, ys = zip(*ring, strict=True)
        px, py = transformer.transform(list(xs), list(ys))
        poly = Polygon(list(zip(px, py, strict=True)))
        typical = entry.get("typical_height_m", {})
        priors = {str(k): float(v) for k, v in (entry.get("archetype_priors") or {}).items()}
        items.append(
            AreaPrior(
                id=str(entry["id"]),
                name=str(entry.get("name", entry["id"])),
                polygon=poly,
                area_m2=float(poly.area),
                archetype_priors=priors,
                min_height_m=float(typical.get("min", 6.0)),
                median_height_m=float(typical.get("median", 16.0)),
                max_height_m=float(typical.get("max", 45.0)),
            )
        )
    return AreasIndex(items)
