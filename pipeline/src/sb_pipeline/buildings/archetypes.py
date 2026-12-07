"""Deterministic rules-based archetype and roof classifier."""

from __future__ import annotations

import math
from typing import Any

import geopandas as gpd
import pandas as pd

from sb_pipeline.buildings.areas import AreaPrior, AreasIndex
from sb_pipeline.contracts import BuildingArchetype, BuildingRoof

_RELIGIOUS_TOKENS = (
    "religious",
    "temple",
    "mandir",
    "mosque",
    "masjid",
    "dargah",
    "church",
    "cathedral",
    "chapel",
    "synagogue",
    "gurudwara",
    "agairy",
    "agiary",
    "shrine",
)
_CHRISTIAN_TOKENS = ("church", "cathedral", "chapel")
_INDUSTRIAL_TOKENS = (
    "industrial",
    "warehouse",
    "factory",
    "mill",
    "manufacturing",
    "workshop",
    "depot",
    "power_plant",
    "substation",
)
_SMALL_CLASSES = frozenset({"kiosk", "shed", "garage", "garages", "hut", "outbuilding", "roof"})

_OVERTURE_ROOF_MAP: dict[str, BuildingRoof] = {
    "flat": "flat",
    "skillion": "flat",
    "gabled": "gabled",
    "saltbox": "gabled",
    "sawtooth": "gabled",
    "hipped": "hipped",
    "half-hipped": "hipped",
    "pyramidal": "hipped",
    "mansard": "hipped",
    "dome": "dome",
    "onion": "dome",
    "round": "corrugated",
    "gambrel": "corrugated",
}

_VALID_ARCHETYPES: frozenset[str] = frozenset(
    {
        "art_deco",
        "victorian_gothic",
        "chawl",
        "midrise_concrete",
        "highrise_glass",
        "informal",
        "industrial",
        "heritage_landmark",
        "religious",
        "generic",
    }
)


def _map_explicit_roof(
    roof_shape: Any,
    roof_material: Any,
) -> BuildingRoof | None:
    if isinstance(roof_material, str):
        mat = roof_material.strip().lower()
        if "tarp" in mat:
            return "tarp"
        if "corrugated" in mat or mat == "metal":
            return "corrugated"
    if isinstance(roof_shape, str):
        mapped = _OVERTURE_ROOF_MAP.get(roof_shape.strip().lower())
        if mapped is not None:
            return mapped
    return None


def _pick_from_priors(
    priors: dict[str, float],
    height_m: float,
    area_m2: float,
    seed: int,
) -> BuildingArchetype | None:
    """Deterministically sample a plausible archetype from neighbourhood priors."""
    eligible: list[tuple[str, float]] = []
    for arch in sorted(priors):
        weight = priors[arch]
        if weight <= 0 or arch not in _VALID_ARCHETYPES:
            continue
        if arch == "highrise_glass" and height_m < 18.0:
            continue
        if arch == "informal" and (height_m > 12.0 or area_m2 > 120.0):
            continue
        if arch == "industrial" and height_m > 22.0:
            continue
        if arch == "chawl" and height_m > 22.0:
            continue
        if arch in ("art_deco", "victorian_gothic") and (height_m < 6.0 or height_m > 45.0):
            continue
        if arch == "heritage_landmark" and (area_m2 < 120.0 or height_m < 8.0):
            continue
        if arch == "religious":
            # Religious buildings are classified explicitly from tags/places, not random prior
            continue
        eligible.append((arch, weight))

    total = sum(w for _, w in eligible)
    if total <= 0:
        return None
    u = ((seed % 10000) / 10000.0) * total
    acc = 0.0
    for arch, w in eligible:
        acc += w
        if u <= acc:
            return arch  # type: ignore[return-value]
    return eligible[-1][0]  # type: ignore[return-value]


def _default_roof_for_archetype(
    archetype: BuildingArchetype,
    area_m2: float,
    seed: int,
    tokens: str,
) -> BuildingRoof:
    if archetype == "religious":
        return "gabled" if any(t in tokens for t in _CHRISTIAN_TOKENS) else "dome"
    if archetype == "heritage_landmark":
        if "palace" in tokens or "terminus" in tokens or "csmt" in tokens:
            return "dome"
        return "hipped"
    if archetype == "victorian_gothic":
        return "gabled" if (seed % 2 == 0) else "hipped"
    if archetype == "chawl":
        rem = seed % 3
        if rem == 0:
            return "corrugated"
        if rem == 1:
            return "hipped"
        return "flat"
    if archetype == "informal":
        return "tarp" if (seed % 3 == 0) else "corrugated"
    if archetype == "industrial":
        return "gabled" if area_m2 >= 600.0 else "corrugated"
    return "flat"


def classify_building(
    *,
    height_m: float,
    area_m2: float,
    seed: int,
    building_class: str | None = None,
    subtype: str | None = None,
    name: str | None = None,
    place_category: str | None = None,
    is_landmark_id: str | None = None,
    roof_shape: str | None = None,
    roof_material: str | None = None,
    area_prior: AreaPrior | None = None,
) -> tuple[BuildingArchetype, BuildingRoof]:
    """Deterministically assign (archetype, roof) matching contracts/buildings.schema.json."""
    tokens = " ".join(
        p.lower()
        for p in (building_class, subtype, name, place_category, is_landmark_id)
        if isinstance(p, str) and p
    )
    cls_lower = building_class.strip().lower() if isinstance(building_class, str) else ""
    explicit_roof = _map_explicit_roof(roof_shape, roof_material)

    archetype: BuildingArchetype
    if is_landmark_id:
        if any(tok in tokens for tok in _RELIGIOUS_TOKENS):
            archetype = "religious"
        else:
            archetype = "heritage_landmark"
    elif any(tok in tokens for tok in _RELIGIOUS_TOKENS):
        archetype = "religious"
    elif any(tok in tokens for tok in _INDUSTRIAL_TOKENS):
        archetype = "industrial"
    elif cls_lower in _SMALL_CLASSES or (area_m2 < 30.0 and height_m <= 6.5):
        archetype = "informal"
    elif (
        area_m2 < 45.0
        and height_m <= 7.5
        and (area_prior is None or area_prior.archetype_priors.get("informal", 0.0) > 0.0)
    ):
        archetype = "informal"
    elif height_m >= 32.0 or (
        height_m >= 24.0
        and area_prior is not None
        and area_prior.archetype_priors.get("highrise_glass", 0.0) >= 0.40
    ):
        archetype = "highrise_glass"
    elif "chawl" in tokens:
        archetype = "chawl"
    elif area_prior is not None:
        picked = _pick_from_priors(
            area_prior.archetype_priors,
            height_m=height_m,
            area_m2=area_m2,
            seed=seed,
        )
        if picked is not None:
            archetype = picked
        elif height_m >= 28.0:
            archetype = "highrise_glass"
        elif height_m >= 10.0:
            archetype = "midrise_concrete"
        else:
            archetype = "generic"
    elif height_m >= 28.0:
        archetype = "highrise_glass"
    elif height_m >= 10.0:
        archetype = "midrise_concrete"
    else:
        archetype = "generic"

    roof = explicit_roof or _default_roof_for_archetype(
        archetype=archetype,
        area_m2=area_m2,
        seed=seed,
        tokens=tokens,
    )
    return archetype, roof


def assign_archetypes(
    gdf: gpd.GeoDataFrame,
    areas_index: AreasIndex,
    place_category_by_building: dict[str, str] | None = None,
    parent_archetypes: dict[str, BuildingArchetype] | None = None,
) -> gpd.GeoDataFrame:
    """Assign deterministic archetype and roof columns to buildings or building_parts."""
    out = gdf.copy()
    if out.empty:
        out["archetype"] = pd.Series(dtype="object")
        out["roof"] = pd.Series(dtype="object")
        return out

    place_cats = place_category_by_building or {}
    parent_archs = parent_archetypes or {}
    centroids = out.geometry.centroid

    archetypes: list[BuildingArchetype] = []
    roofs: list[BuildingRoof] = []

    for idx, raw_dict in enumerate(out.drop(columns=["geometry"]).to_dict(orient="records")):
        row_dict = {
            k: (
                None if (v is None or v is pd.NA or (isinstance(v, float) and math.isnan(v))) else v
            )
            for k, v in raw_dict.items()
        }
        bid = str(row_dict["id"])
        pt = centroids.iloc[idx]
        prior = areas_index.lookup(float(pt.x), float(pt.y))

        parent_id = row_dict.get("building_id")
        if isinstance(parent_id, str) and parent_id in parent_archs:
            arch = parent_archs[parent_id]
            explicit_roof = _map_explicit_roof(
                row_dict.get("roof_shape"), row_dict.get("roof_material")
            )
            roof = explicit_roof or _default_roof_for_archetype(
                archetype=arch,
                area_m2=float(row_dict["footprint_area_m2"]),
                seed=int(row_dict["seed"]),
                tokens=(row_dict.get("name") or "").lower(),
            )
        else:
            arch, roof = classify_building(
                height_m=float(row_dict["height_m"]),
                area_m2=float(row_dict["footprint_area_m2"]),
                seed=int(row_dict["seed"]),
                building_class=row_dict.get("class"),
                subtype=row_dict.get("subtype"),
                name=row_dict.get("name"),
                place_category=place_cats.get(bid),
                is_landmark_id=row_dict.get("is_landmark_id"),
                roof_shape=row_dict.get("roof_shape"),
                roof_material=row_dict.get("roof_material"),
                area_prior=prior,
            )

        archetypes.append(arch)
        roofs.append(roof)

    out["archetype"] = archetypes
    out["roof"] = roofs
    return out
