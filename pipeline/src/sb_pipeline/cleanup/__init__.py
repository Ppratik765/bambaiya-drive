"""Deterministic bake-time cleanup rules for Bambaiya Drive."""

from sb_pipeline.cleanup.cleanup import (
    BUILDING_DROP_OVERLAP_FRACTION,
    DRIVABLE_HIGHWAYS,
    FALLBACK_OUTSIDE_AREA_CAP_M,
    GLOBAL_MAX_HEIGHT_M,
    HIGH_RISE_ZONES,
    NON_HIGHRISE_MAX_HEIGHT_M,
    TREE_CORRIDOR_BUFFER_M,
    CappedBuildingRecord,
    CleanupReport,
    CleanupResult,
    ZonePrior,
    load_zone_priors,
    run_cleanup,
    write_cleanup_report,
)

__all__ = [
    "BUILDING_DROP_OVERLAP_FRACTION",
    "DRIVABLE_HIGHWAYS",
    "FALLBACK_OUTSIDE_AREA_CAP_M",
    "GLOBAL_MAX_HEIGHT_M",
    "HIGH_RISE_ZONES",
    "NON_HIGHRISE_MAX_HEIGHT_M",
    "TREE_CORRIDOR_BUFFER_M",
    "CappedBuildingRecord",
    "CleanupReport",
    "CleanupResult",
    "ZonePrior",
    "load_zone_priors",
    "run_cleanup",
    "write_cleanup_report",
]
