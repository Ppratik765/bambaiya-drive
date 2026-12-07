"""Building height resolution waterfall (Overture -> OSM -> Google 2.5D -> heuristic)."""

from __future__ import annotations

import logging
import math
from typing import Any

import geopandas as gpd
import pandas as pd

from sb_pipeline.buildings.areas import AreaPrior, AreasIndex
from sb_pipeline.contracts import BuildingHeightSource

logger = logging.getLogger(__name__)

FLOOR_HEIGHT_M = 3.2
MIN_HEIGHT_CLEARANCE_M = 1.0
DEFAULT_MIN_BUILDING_HEIGHT_M = 2.8

_SMALL_CLASSES = frozenset({"kiosk", "shed", "garage", "garages", "hut", "outbuilding", "roof"})
_RELIGIOUS_TOKENS = (
    "religious",
    "temple",
    "mosque",
    "dargah",
    "church",
    "cathedral",
    "chapel",
    "synagogue",
    "gurudwara",
    "shrine",
    "agairy",
)
_INDUSTRIAL_TOKENS = (
    "industrial",
    "warehouse",
    "factory",
    "mill",
    "manufacturing",
    "workshop",
    "depot",
)
_COMMERCIAL_TOWER_TOKENS = ("hotel", "office", "commercial", "bank", "corporate")


def _safe_float(val: Any) -> float | None:
    if val is None or pd.isna(val):
        return None
    try:
        num = float(val)
    except (TypeError, ValueError):
        return None
    if not math.isfinite(num):
        return None
    return num


def _safe_int(val: Any) -> int | None:
    num = _safe_float(val)
    if num is None:
        return None
    rounded = int(round(num))
    return rounded if rounded >= 0 else None


def _base_area_height_m(area_m2: float) -> float:
    """Piecewise smooth height baseline from footprint area in m^2."""
    area = max(area_m2, 3.0)
    if area < 45.0:
        return 3.5 + 0.05 * area
    if area < 150.0:
        return 6.4 + ((area - 45.0) / 105.0) * 6.4
    if area < 600.0:
        return 12.8 + ((area - 150.0) / 450.0) * 9.6
    return 22.4 + min(30.0, 8.0 * math.log2(area / 600.0 + 1.0))


def compute_heuristic_height_m(
    area_m2: float,
    seed: int,
    area_prior: AreaPrior | None = None,
    building_class: str | None = None,
    subtype: str | None = None,
    place_category: str | None = None,
    min_height_m: float = 0.0,
) -> float:
    """Compute a deterministic building height from area, neighbourhood prior, and class."""
    base_h = _base_area_height_m(area_m2)

    if area_prior is not None:
        t = (math.log10(max(area_m2, 10.0)) - 1.5) / 2.0
        t = max(0.0, min(1.0, t))
        h_min = area_prior.min_height_m
        h_med = area_prior.median_height_m
        h_max = area_prior.max_height_m
        if t <= 0.5:
            prior_h = h_min + (2.0 * t) * (h_med - h_min)
        else:
            prior_h = h_med + (2.0 * (t - 0.5)) * (h_max - h_med)
        height = 0.55 * base_h + 0.45 * prior_h
        height = max(max(3.0, h_min * 0.75), min(height, h_max))
    else:
        height = base_h

    tokens = " ".join(
        part.lower()
        for part in (building_class, subtype, place_category)
        if isinstance(part, str) and part
    )
    cls_lower = building_class.lower() if isinstance(building_class, str) else ""

    if cls_lower in _SMALL_CLASSES:
        height = min(max(DEFAULT_MIN_BUILDING_HEIGHT_M, height * 0.55), 4.5)
    elif any(tok in tokens for tok in _RELIGIOUS_TOKENS):
        height = max(height, 9.6) * 1.15
    elif any(tok in tokens for tok in _INDUSTRIAL_TOKENS):
        height = min(max(5.5, height * 0.85), 18.0)
    elif (
        any(tok in tokens for tok in _COMMERCIAL_TOWER_TOKENS)
        and area_m2 >= 500.0
        and area_prior is not None
        and area_prior.median_height_m >= 25.0
    ):
        height = min(height * 1.2, area_prior.max_height_m)
    elif ("apartments" in tokens or "residential" in tokens) and area_m2 >= 60.0:
        height = max(height, 6.4)

    # Deterministic +/-7% variation from uint32 seed so adjacent footprints vary naturally
    jitter = 1.0 + (((seed % 1000) / 1000.0) - 0.5) * 0.14
    height = round(height * jitter, 2)
    min_allowed = round(min_height_m + MIN_HEIGHT_CLEARANCE_M, 2)
    return max(height, min_allowed, DEFAULT_MIN_BUILDING_HEIGHT_M)


def fetch_google25d_heights(
    gdf: gpd.GeoDataFrame,
    enable_google25d: bool = False,
) -> dict[str, float]:
    """Optionally query Google Open Buildings 2.5D Temporal via Earth Engine.

    Skips gracefully if disabled, if ``earthengine-api`` is not installed, or if
    Earth Engine credentials are unavailable.
    """
    if not enable_google25d or gdf.empty:
        return {}
    try:
        import ee  # type: ignore[import-not-found]
    except ImportError:
        logger.warning(
            "Skipping Google Open Buildings 2.5D Temporal lookup: 'ee' package not installed"
        )
        return {}

    try:
        ee.Initialize()
    except Exception as exc:  # noqa: BLE001
        logger.warning(
            "Skipping Google Open Buildings 2.5D Temporal lookup: "
            "Earth Engine auth unavailable (%s)",
            exc,
        )
        return {}

    # Placeholder query path if EE is configured in the user's environment
    try:
        col = ee.ImageCollection("GOOGLE/Research/open-buildings-temporal/v1")
        latest = col.sort("system:time_start", False).first()
        _ = latest.select("building_height")
        logger.info("Earth Engine initialized; Google 2.5D collection reachable")
    except Exception as exc:  # noqa: BLE001
        logger.warning("Google 2.5D Earth Engine query skipped: %s", exc)
    return {}


def assign_heights(
    gdf: gpd.GeoDataFrame,
    areas_index: AreasIndex,
    place_category_by_building: dict[str, str] | None = None,
    landmark_height_overrides: dict[str, float] | None = None,
    enable_google25d: bool = False,
) -> gpd.GeoDataFrame:
    """Resolve height_m, height_source, levels, and min_height_m for buildings or parts."""
    out = gdf.copy()
    if out.empty:
        out["height_m"] = pd.Series(dtype="float64")
        out["height_source"] = pd.Series(dtype="object")
        out["levels"] = pd.Series(dtype="Int64")
        out["min_height_m"] = pd.Series(dtype="float64")
        return out

    place_cats = place_category_by_building or {}
    overrides = landmark_height_overrides or {}
    google_heights = fetch_google25d_heights(out, enable_google25d=enable_google25d)

    heights: list[float] = []
    sources: list[BuildingHeightSource] = []
    levels_out: list[int | None] = []
    min_heights: list[float] = []

    centroids = out.geometry.centroid
    has_landmark_col = "is_landmark_id" in out.columns

    for idx, raw_dict in enumerate(out.drop(columns=["geometry"]).to_dict(orient="records")):
        row_dict = {
            k: (
                None if (v is None or v is pd.NA or (isinstance(v, float) and math.isnan(v))) else v
            )
            for k, v in raw_dict.items()
        }
        bid = str(row_dict["id"])
        area_m2 = float(row_dict["footprint_area_m2"])
        seed = int(row_dict["seed"])

        raw_min_h = _safe_float(row_dict.get("min_height"))
        min_h = round(max(0.0, raw_min_h), 2) if raw_min_h is not None else 0.0

        lvl = _safe_int(row_dict.get("num_floors"))
        raw_h = _safe_float(row_dict.get("height"))

        lm_id = row_dict.get("is_landmark_id") if has_landmark_col else None
        lm_override = overrides.get(lm_id) if isinstance(lm_id, str) else None

        src: BuildingHeightSource
        if lm_override is not None and lm_override > 0:
            final_h = round(float(lm_override), 2)
            src = "overture" if (raw_h is not None and raw_h > 0) else "heuristic"
        elif raw_h is not None and raw_h > 0:
            final_h = round(max(raw_h, min_h + MIN_HEIGHT_CLEARANCE_M, 1.5), 2)
            src = "overture"
        elif lvl is not None and lvl >= 1:
            final_h = round(max(lvl * FLOOR_HEIGHT_M, min_h + MIN_HEIGHT_CLEARANCE_M), 2)
            src = "osm"
        elif bid in google_heights and google_heights[bid] > 0:
            final_h = round(
                max(
                    google_heights[bid],
                    min_h + MIN_HEIGHT_CLEARANCE_M,
                    DEFAULT_MIN_BUILDING_HEIGHT_M,
                ),
                2,
            )
            src = "google25d"
        else:
            pt = centroids.iloc[idx]
            prior = areas_index.lookup(float(pt.x), float(pt.y))
            final_h = compute_heuristic_height_m(
                area_m2=area_m2,
                seed=seed,
                area_prior=prior,
                building_class=row_dict.get("class"),
                subtype=row_dict.get("subtype"),
                place_category=place_cats.get(bid),
                min_height_m=min_h,
            )
            src = "heuristic"

        heights.append(final_h)
        sources.append(src)
        levels_out.append(lvl)
        min_heights.append(min_h)

    out["height_m"] = heights
    out["height_source"] = sources
    out["levels"] = pd.Series(levels_out, index=out.index, dtype="Int64")
    out["min_height_m"] = min_heights
    return out
