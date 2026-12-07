"""Data models for M1 pipeline validation results and configuration."""

from __future__ import annotations

from dataclasses import dataclass, field
from pathlib import Path
from typing import Literal

CheckStatus = Literal["pass", "warn", "fail", "skipped"]


@dataclass(slots=True)
class LayerValidationResult:
    """Validation metrics and findings for a single vector, JSON, or raster output."""

    name: str
    filename: str
    kind: Literal["geoparquet", "parquet", "json", "raster"]
    status: CheckStatus
    exists: bool
    row_count: int = 0
    crs: str | None = None
    crs_ok: bool = False
    schema_errors: int = 0
    invalid_geometries: int = 0
    empty_geometries: int = 0
    out_of_bbox_count: int = 0
    null_rates: dict[str, float] = field(default_factory=dict)
    enum_distributions: dict[str, dict[str, int]] = field(default_factory=dict)
    raster_stats: dict[str, float | int | str] = field(default_factory=dict)
    messages: list[str] = field(default_factory=list)
    warnings: list[str] = field(default_factory=list)
    offending_ids: list[str] = field(default_factory=list)
    source_path: str | None = None


@dataclass(slots=True)
class LandmarkAlignmentEntry:
    """Alignment result for one landmark entry."""

    landmark_id: str
    name: str
    osm_name_query: str
    status: CheckStatus
    in_active_bbox: bool
    matched_name: str | None = None
    resolved_x: float | None = None
    resolved_y: float | None = None
    linked_building_count: int = 0
    nearest_building_dist_m: float | None = None
    message: str = ""
    warning: str | None = None


@dataclass(slots=True)
class AlignmentResult:
    """Overall landmark alignment summary."""

    status: CheckStatus
    required_checked: int = 0
    required_passed: int = 0
    entries: list[LandmarkAlignmentEntry] = field(default_factory=list)
    warnings: list[str] = field(default_factory=list)
    errors: list[str] = field(default_factory=list)


@dataclass(slots=True)
class NeighbourhoodArchetypeStats:
    """Observed vs prior archetype distribution inside a neighbourhood polygon."""

    area_id: str
    area_name: str
    building_count: int
    median_height_m: float | None
    expected_median_height_m: float | None
    archetype_shares: dict[str, float] = field(default_factory=dict)
    prior_shares: dict[str, float] = field(default_factory=dict)


@dataclass(slots=True)
class SanityCheckItem:
    """Single domain sanity check outcome."""

    name: str
    status: CheckStatus
    value: str
    threshold: str
    details: str = ""


@dataclass(slots=True)
class SanityResult:
    """Aggregated sanity check results across M1 layers."""

    status: CheckStatus
    checks: list[SanityCheckItem] = field(default_factory=list)
    height_source_counts: dict[str, int] = field(default_factory=dict)
    height_source_pcts: dict[str, float] = field(default_factory=dict)
    neighbourhood_archetypes: list[NeighbourhoodArchetypeStats] = field(default_factory=list)
    offending_tree_ids: list[str] = field(default_factory=list)
    warnings: list[str] = field(default_factory=list)
    errors: list[str] = field(default_factory=list)


@dataclass(slots=True)
class DeterminismFileResult:
    """Hash comparison for one file across two independent runs."""

    relative_path: str
    sha256_run1: str | None
    sha256_run2: str | None
    matches: bool


@dataclass(slots=True)
class DeterminismResult:
    """Determinism verification summary."""

    status: CheckStatus
    command: str | None = None
    files: list[DeterminismFileResult] = field(default_factory=list)
    message: str = ""


@dataclass(slots=True)
class OverlayPlot:
    """Rendered matplotlib overlay figure encoded as PNG bytes / base64."""

    key: str
    title: str
    subtitle: str
    png_base64: str


@dataclass(slots=True)
class ValidationReport:
    """Complete M1 validation run result."""

    mode: Literal["smoke", "full"]
    city_id: str
    crs: str
    data_dirs: list[Path]
    report_path: Path
    overall_status: CheckStatus
    layers: list[LayerValidationResult] = field(default_factory=list)
    alignment: AlignmentResult | None = None
    sanity: SanityResult | None = None
    determinism: DeterminismResult | None = None
    warnings: list[str] = field(default_factory=list)
    errors: list[str] = field(default_factory=list)
    plots: list[OverlayPlot] = field(default_factory=list)
