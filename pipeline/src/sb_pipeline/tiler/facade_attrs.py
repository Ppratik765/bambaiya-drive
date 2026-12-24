"""Additive facade vertex attributes and deterministic rooftop prop placement (ADR-0008).

This module exposes pure Python/NumPy/Shapely helpers designed to be wired into
``sb_pipeline.tiler.buildings_mesh`` and ``sb_pipeline.tiler.baker`` without
changing frozen contract schemas.

Additive building attributes emitted as contiguous float32 1D arrays:
  - ``_STOREY_COUNT``: estimated storey count (``max(1.0, round(height_m / floor_h))``)
  - ``_GROUND_FLOOR``: ``1.0`` for lower wall band (``y - base_y <= 4.2 m``), else ``0.0``
  - ``_FACADE_WIDTH``: horizontal wall segment length in metres (clamped >= 0.1 m)
  - ``_BASE_AO``: vertical contact darkening factor in ``[0.45, 1.0]`` near base
"""

from __future__ import annotations

import hashlib
import math
import random
from dataclasses import dataclass

import numpy as np
from numpy.typing import NDArray
from shapely.geometry import Point, Polygon

from sb_pipeline.geo import utm_to_local

GROUND_FLOOR_BAND_M: float = 4.2
BASE_AO_MIN: float = 0.45
BASE_AO_MAX: float = 1.0
MIN_FACADE_WIDTH_M: float = 0.1

# Matches ARCHETYPE_IDS in sb_pipeline.tiler.buildings_mesh
DEFAULT_FLOOR_HEIGHT_BY_ARCHETYPE: dict[int, float] = {
    0: 3.4,  # art_deco
    1: 4.2,  # victorian_gothic
    2: 3.0,  # chawl
    3: 3.2,  # midrise_concrete
    4: 3.5,  # highrise_glass
    5: 2.7,  # informal
    6: 4.2,  # industrial
    7: 4.4,  # heritage_landmark
    8: 4.5,  # religious
    9: 3.2,  # generic
}

# Rooftop prop type IDs shared with web/src/render/roofProps.ts
ROOF_PROP_TYPE_IDS: dict[str, int] = {
    "water_tank_cyl": 0,  # Sintex-style dark/blue cylindrical tank
    "water_tank_box": 1,  # Molded rectangular tank on plinth blocks
    "ac_condenser": 2,  # Split/package AC condenser box
    "tv_antenna": 3,  # Simple Yagi TV antenna mast
    "telecom_mast": 4,  # Tall rooftop telecom monopole w/ beacon tip
}

# Respectful exclusion: never clutter Victorian Gothic, heritage landmarks, or religious roofs
EXCLUDED_ROOF_PROP_ARCHETYPES: frozenset[int] = frozenset({1, 7, 8})

# Only place rooftop props on flat (0) or corrugated (4) roofs
ELIGIBLE_ROOF_IDS_FOR_PROPS: frozenset[int] = frozenset({0, 4})

MIN_ROOF_AREA_FOR_PROPS_M2: float = 18.0
MIN_BUILDING_HEIGHT_FOR_PROPS_M: float = 3.5
ROOF_EDGE_INSET_M: float = 1.4
TWO_PI: float = 2.0 * math.pi


@dataclass(frozen=True, slots=True)
class RoofPropInstance:
    """Single deterministic rooftop prop placement in tile-local coordinates."""

    x: float
    y: float
    z: float
    yaw: float
    scale: float
    prop_type_id: int
    seed16: int
    archetype_id: int


def estimate_floor_height_m(archetype_id: int) -> float:
    """Return representative floor-to-floor height in metres for ``archetype_id``."""
    return DEFAULT_FLOOR_HEIGHT_BY_ARCHETYPE.get(int(archetype_id), 3.2)


def estimate_storey_count(height_m: float, archetype_id: int) -> int:
    """Estimate integer storey count (at least 1) from height and archetype."""
    floor_h = estimate_floor_height_m(archetype_id)
    safe_h = max(float(height_m) if math.isfinite(height_m) else floor_h, 1.0)
    return max(1, int(round(safe_h / floor_h)))


def compute_base_ao(
    y_vals: NDArray[np.floating] | np.ndarray,
    *,
    base_y: float,
    height_m: float,
    min_ao: float = BASE_AO_MIN,
) -> NDArray[np.float32]:
    """Compute vertical contact darkening in ``[min_ao, 1.0]`` from base upward."""
    ys = np.asarray(y_vals, dtype=np.float32)
    ao_lo = float(np.clip(min_ao, BASE_AO_MIN, BASE_AO_MAX))
    safe_h = max(float(height_m) if math.isfinite(height_m) else 4.0, 1.0)
    ao_span = min(max(safe_h * 0.28, 2.8), 6.0)
    t = np.clip((ys - float(base_y)) / ao_span, 0.0, 1.0)
    # Smoothstep curve for natural ground contact falloff
    smooth = t * t * (3.0 - 2.0 * t)
    ao = ao_lo + (BASE_AO_MAX - ao_lo) * smooth
    return np.clip(ao, ao_lo, BASE_AO_MAX).astype(np.float32, copy=False)


def split_ground_floor_band_y(
    base_y: float,
    top_y: float,
    ground_floor_band_m: float = GROUND_FLOOR_BAND_M,
) -> list[tuple[float, float, float]]:
    """Split a vertical wall span into ``(y0, y1, ground_floor_flag)`` strips.

    Allows ``buildings_mesh.py`` to emit a crisp non-interpolated ground-floor quad
    band (flag ``1.0``) up to ``ground_floor_band_m`` above ``base_y`` and an upper
    facade band (flag ``0.0``) above it.
    """
    b = float(base_y)
    t = float(top_y)
    if t <= b + 0.05:
        return []
    split_y = b + max(float(ground_floor_band_m), 0.5)
    if t <= split_y + 0.25:
        return [(b, t, 1.0)]
    return [(b, split_y, 1.0), (split_y, t, 0.0)]


def compute_facade_attributes(
    y_vals: NDArray[np.floating] | np.ndarray,
    *,
    base_y: float,
    top_y: float,
    height_m: float,
    archetype_id: int,
    segment_lengths: NDArray[np.floating] | np.ndarray | float,
    ground_floor_band_m: float = GROUND_FLOOR_BAND_M,
    ground_floor_override: float | None = None,
) -> dict[str, NDArray[np.float32]]:
    """Compute additive ADR-0008 float32 vertex attributes for building wall vertices.

    Parameters
    ----------
    y_vals:
        1D array of vertex Y elevations (same coordinate frame as ``base_y``/``top_y``).
    base_y, top_y:
        Bottom and top elevations of the building wall span in metres.
    height_m:
        Building height in metres (used for ``_STOREY_COUNT`` and AO gradient span).
    archetype_id:
        Archetype integer ID (0..9 matching ``ARCHETYPE_IDS``).
    segment_lengths:
        Scalar or per-vertex 1D array of horizontal wall run lengths in metres.
    ground_floor_band_m:
        Height threshold (m) above ``base_y`` flagged as ``_GROUND_FLOOR = 1.0``.
    ground_floor_override:
        Optional explicit constant ``0.0`` or ``1.0`` when emitting pre-split wall strips.
    """
    ys = np.asarray(y_vals, dtype=np.float32).reshape(-1)
    n = int(ys.shape[0])
    if n == 0:
        empty = np.empty((0,), dtype=np.float32)
        return {
            "_STOREY_COUNT": empty.copy(),
            "_GROUND_FLOOR": empty.copy(),
            "_FACADE_WIDTH": empty.copy(),
            "_BASE_AO": empty.copy(),
        }

    eff_height = max(float(height_m), max(float(top_y) - float(base_y), 1.0))
    storey_val = float(estimate_storey_count(eff_height, archetype_id))
    storeys = np.full((n,), storey_val, dtype=np.float32)

    if ground_floor_override is not None:
        gf_val = 1.0 if float(ground_floor_override) > 0.5 else 0.0
        ground_floor = np.full((n,), gf_val, dtype=np.float32)
    else:
        rel_y = ys - float(base_y)
        ground_floor = (rel_y <= float(ground_floor_band_m) + 1e-4).astype(np.float32)

    if np.ndim(segment_lengths) == 0:
        seg_val = max(float(segment_lengths), MIN_FACADE_WIDTH_M)
        facade_width = np.full((n,), seg_val, dtype=np.float32)
    else:
        seg_arr = np.asarray(segment_lengths, dtype=np.float32).reshape(-1)
        if seg_arr.shape[0] != n:
            raise ValueError(
                f"segment_lengths length {seg_arr.shape[0]} does not match y_vals length {n}"
            )
        facade_width = np.maximum(
            np.nan_to_num(seg_arr, nan=MIN_FACADE_WIDTH_M, posinf=MIN_FACADE_WIDTH_M),
            MIN_FACADE_WIDTH_M,
        ).astype(np.float32, copy=False)

    base_ao = compute_base_ao(ys, base_y=base_y, height_m=eff_height)

    return {
        "_STOREY_COUNT": storeys,
        "_GROUND_FLOOR": ground_floor,
        "_FACADE_WIDTH": facade_width,
        "_BASE_AO": base_ao,
    }


def compute_roof_attributes(
    n_verts: int,
    *,
    height_m: float,
    archetype_id: int,
) -> dict[str, NDArray[np.float32]]:
    """Compute matching additive ADR-0008 float32 attributes for building roof cap vertices."""
    count = max(0, int(n_verts))
    if count == 0:
        empty = np.empty((0,), dtype=np.float32)
        return {
            "_STOREY_COUNT": empty.copy(),
            "_GROUND_FLOOR": empty.copy(),
            "_FACADE_WIDTH": empty.copy(),
            "_BASE_AO": empty.copy(),
        }
    storey_val = float(estimate_storey_count(height_m, archetype_id))
    return {
        "_STOREY_COUNT": np.full((count,), storey_val, dtype=np.float32),
        "_GROUND_FLOOR": np.zeros((count,), dtype=np.float32),
        "_FACADE_WIDTH": np.zeros((count,), dtype=np.float32),
        "_BASE_AO": np.ones((count,), dtype=np.float32),
    }


def _seed_rng(poly_utm: Polygon, archetype_id: int, seed_norm: float) -> tuple[random.Random, int]:
    """Build a deterministic PRNG + 16-bit seed from stable building geometry and metadata."""
    c = poly_utm.centroid
    key = f"{round(float(c.x), 2):.2f}:{round(float(c.y), 2):.2f}:{archetype_id}:{seed_norm:.8f}"
    digest = hashlib.sha256(key.encode("utf-8")).digest()
    seed_int = int.from_bytes(digest[:8], "little")
    seed16 = int.from_bytes(digest[8:10], "little")
    return random.Random(seed_int), seed16


def _sample_interior_points(
    poly: Polygon,
    rng: random.Random,
    target_count: int,
    min_spacing_m: float,
) -> list[tuple[float, float]]:
    """Sample well-spaced deterministic points strictly inside ``poly``."""
    if poly.is_empty or target_count <= 0:
        return []
    minx, miny, maxx, maxy = poly.bounds
    if maxx <= minx or maxy <= miny:
        return []

    chosen: list[tuple[float, float]] = []
    min_sq = min_spacing_m * min_spacing_m
    max_attempts = max(24, target_count * 18)

    for _ in range(max_attempts):
        if len(chosen) >= target_count:
            break
        px = rng.uniform(minx, maxx)
        py = rng.uniform(miny, maxy)
        if not poly.contains(Point(px, py)):
            continue
        if any((px - ox) ** 2 + (py - oy) ** 2 < min_sq for ox, oy in chosen):
            continue
        chosen.append((px, py))

    # Fallback: guarantee at least representative point if sampling missed a skinny polygon
    if not chosen and poly.area >= 4.0:
        rp = poly.representative_point()
        chosen.append((float(rp.x), float(rp.y)))

    return chosen


def _choose_prop_type(archetype_id: int, height_m: float, rng: random.Random) -> int:
    """Pick an archetype-appropriate rooftop prop type ID."""
    roll = rng.random()
    if archetype_id == 4:  # highrise_glass
        if height_m >= 28.0 and roll < 0.16:
            return ROOF_PROP_TYPE_IDS["telecom_mast"]
        if roll < 0.85:
            return ROOF_PROP_TYPE_IDS["ac_condenser"]
        return ROOF_PROP_TYPE_IDS["water_tank_box"]
    if archetype_id == 6:  # industrial
        if roll < 0.42:
            return ROOF_PROP_TYPE_IDS["water_tank_box"]
        if roll < 0.72:
            return ROOF_PROP_TYPE_IDS["water_tank_cyl"]
        return ROOF_PROP_TYPE_IDS["ac_condenser"]
    if archetype_id == 5:  # informal
        if roll < 0.78:
            return ROOF_PROP_TYPE_IDS["water_tank_cyl"]
        return ROOF_PROP_TYPE_IDS["tv_antenna"]
    if archetype_id == 0:  # art_deco (keep skyline clean and discreet)
        if roll < 0.48:
            return ROOF_PROP_TYPE_IDS["water_tank_cyl"]
        if roll < 0.82:
            return ROOF_PROP_TYPE_IDS["ac_condenser"]
        return ROOF_PROP_TYPE_IDS["tv_antenna"]
    # chawl (2), midrise_concrete (3), generic (9)
    if roll < 0.42:
        return ROOF_PROP_TYPE_IDS["water_tank_cyl"]
    if roll < 0.62:
        return ROOF_PROP_TYPE_IDS["water_tank_box"]
    if roll < 0.86:
        return ROOF_PROP_TYPE_IDS["ac_condenser"]
    return ROOF_PROP_TYPE_IDS["tv_antenna"]


def _desired_prop_count(archetype_id: int, roof_area_m2: float, max_props: int) -> int:
    if archetype_id == 5:  # informal
        return min(1, max_props) if roof_area_m2 >= 26.0 else 0
    if archetype_id == 0:  # art_deco
        base = int(round(roof_area_m2 / 140.0))
        return max(1, min(3, base, max_props))
    if archetype_id == 4:  # highrise_glass
        base = int(round(roof_area_m2 / 110.0))
        return max(1, min(5, base, max_props))
    # midrise / chawl / industrial / generic
    base = int(round(roof_area_m2 / 85.0))
    return max(1, min(max_props, base))


def generate_roof_prop_instances(
    poly_utm: Polygon,
    *,
    top_y: float,
    archetype_id: int,
    roof_id: int,
    height_m: float,
    seed_norm: float,
    origin_easting: float,
    origin_northing: float,
    cx: float,
    cz: float,
    max_props_per_roof: int = 8,
) -> list[RoofPropInstance]:
    """Generate deterministic tile-local rooftop prop placements for one building roof.

    Returns an empty list for heritage/religious/Victorian-Gothic landmarks, pitched or
    domed roofs, tiny roofs (< 18 m2), and low sheds (< 3.5 m).
    """
    if poly_utm is None or poly_utm.is_empty or not poly_utm.is_valid:
        return []
    if int(archetype_id) in EXCLUDED_ROOF_PROP_ARCHETYPES:
        return []
    if int(roof_id) not in ELIGIBLE_ROOF_IDS_FOR_PROPS:
        return []
    if float(height_m) < MIN_BUILDING_HEIGHT_FOR_PROPS_M:
        return []
    roof_area = float(poly_utm.area)
    if roof_area < MIN_ROOF_AREA_FOR_PROPS_M2 or max_props_per_roof <= 0:
        return []

    inset = poly_utm.buffer(-ROOF_EDGE_INSET_M)
    if inset.is_empty:
        inset = poly_utm.buffer(-0.6)
    if inset.is_empty:
        return []
    if inset.geom_type == "MultiPolygon":
        inset_poly = max(inset.geoms, key=lambda g: g.area)
    elif inset.geom_type == "Polygon":
        inset_poly = inset
    else:
        return []

    if inset_poly.area < 4.0:
        return []

    rng, base_seed16 = _seed_rng(poly_utm, int(archetype_id), float(seed_norm))
    target_count = _desired_prop_count(int(archetype_id), roof_area, int(max_props_per_roof))
    if target_count <= 0:
        return []

    pts = _sample_interior_points(inset_poly, rng, target_count, min_spacing_m=2.6)
    out: list[RoofPropInstance] = []
    has_telecom = False
    for idx, (easting, northing) in enumerate(pts):
        wx, _, wz = utm_to_local(easting, northing, origin_easting, origin_northing)
        prop_type = _choose_prop_type(int(archetype_id), float(height_m), rng)
        # Keep at most one telecom mast per tower roof
        if prop_type == ROOF_PROP_TYPE_IDS["telecom_mast"]:
            if has_telecom:
                prop_type = ROOF_PROP_TYPE_IDS["ac_condenser"]
            else:
                has_telecom = True

        # Slightly conservative scale variation seeded deterministically
        if prop_type in (
            ROOF_PROP_TYPE_IDS["water_tank_cyl"],
            ROOF_PROP_TYPE_IDS["water_tank_box"],
        ):
            scale = rng.uniform(0.85, 1.30)
        elif prop_type == ROOF_PROP_TYPE_IDS["ac_condenser"]:
            scale = rng.uniform(0.85, 1.22)
        elif prop_type == ROOF_PROP_TYPE_IDS["telecom_mast"]:
            scale = rng.uniform(0.95, 1.35)
        else:
            scale = rng.uniform(0.85, 1.15)

        out.append(
            RoofPropInstance(
                x=float(wx - cx),
                y=float(top_y),
                z=float(wz - cz),
                yaw=float(rng.uniform(0.0, TWO_PI)),
                scale=float(round(scale, 4)),
                prop_type_id=prop_type,
                seed16=(base_seed16 + idx * 7919) & 0xFFFF,
                archetype_id=int(archetype_id),
            )
        )
    return out
