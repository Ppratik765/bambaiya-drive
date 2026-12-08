"""Pydantic v2 models for cities/<city>/landmark_anchors.yaml."""

from __future__ import annotations

from typing import Literal

from pydantic import BaseModel, ConfigDict, Field

AnchorKind = Literal["building", "open_space", "road_structure", "waterfront"]
AnchorGeometryOut = Literal["point", "line", "polygon"]
AnchorSnapLayer = Literal["roads", "land", "places", "buildings"]


class AnchorModel(BaseModel):
    """Base model forbidding unexpected keys in landmark_anchors.yaml."""

    model_config = ConfigDict(extra="forbid", populate_by_name=True)


class AnchorSeedSource(AnchorModel):
    """Provenance for approximate WGS84 seed coordinates."""

    url: str = Field(min_length=1)
    note: str = Field(min_length=1)


class AnchorExtraSeed(AnchorModel):
    """Additional approximate WGS84 seed coordinate for multi-point snapping."""

    lat: float = Field(ge=-90, le=90)
    lon: float = Field(ge=-180, le=180)
    note: str = Field(min_length=1)


class AnchorExcludePoint(AnchorModel):
    """Point that resolved polygon centroid must stay away from."""

    name: str = Field(min_length=1)
    lat: float = Field(ge=-90, le=90)
    lon: float = Field(ge=-180, le=180)
    min_distance_m: float = Field(gt=0)


class AnchorSnapRule(AnchorModel):
    """Offline layer matching and geometry snapping specification."""

    layer: AnchorSnapLayer
    fallback_layers: list[AnchorSnapLayer] = Field(default_factory=list)
    name_regex: str | None = None
    aliases: list[str] = Field(default_factory=list)
    search_radius_m: float = Field(gt=0)
    corridor_half_width_m: float | None = Field(default=None, gt=0)
    corridor_start_place_regex: str | None = None
    corridor_end_lat: float | None = Field(default=None, ge=-90, le=90)
    corridor_end_lon: float | None = Field(default=None, ge=-180, le=180)
    bridge: bool | None = None
    min_layer: int | None = None
    highway_in: list[str] = Field(default_factory=list)
    highway_not_in: list[str] = Field(default_factory=list)
    land_class_in: list[str] = Field(default_factory=list)
    union_adjacent: bool = False
    merge_lines: bool = False
    select_seaward_carriageway: bool = False
    clip_to_bbox_edge: bool = False
    secondary_name_regex: str | None = None
    secondary_highway_in: list[str] = Field(default_factory=list)


class AnchorExpect(AnchorModel):
    """Machine-checked validation assertions for a resolved landmark anchor."""

    min_area_m2: float | None = Field(default=None, gt=0)
    max_area_m2: float | None = Field(default=None, gt=0)
    min_length_m: float | None = Field(default=None, gt=0)
    max_length_m: float | None = Field(default=None, gt=0)
    bridge: bool | None = None
    max_snap_distance_m: float | None = Field(default=None, ge=0)
    max_sea_distance_m: float | None = Field(default=None, gt=0)
    min_sea_fraction: float | None = Field(default=None, ge=0, le=1)
    exclude_points: list[AnchorExcludePoint] = Field(default_factory=list)


class LandmarkAnchor(AnchorModel):
    """Single landmark anchor entry matching one id in cities/<city>/landmarks.yaml."""

    id: str = Field(min_length=1)
    kind: AnchorKind
    seed_lat: float | None = Field(default=None, ge=-90, le=90)
    seed_lon: float | None = Field(default=None, ge=-180, le=180)
    extra_seeds: list[AnchorExtraSeed] = Field(default_factory=list)
    derive_seed_from: list[str] = Field(default_factory=list)
    seed_source: AnchorSeedSource
    snap: AnchorSnapRule
    expect: AnchorExpect
    geometry_out: AnchorGeometryOut


class LandmarkAnchorsConfig(AnchorModel):
    """Sidecar landmark anchor configuration for cities/<city>/landmark_anchors.yaml."""

    city_id: str = Field(min_length=1)
    anchors: list[LandmarkAnchor] = Field(min_length=1)
