"""Ground surface classification and additive terrain vertex attribute builder (ADR-0008)."""

from __future__ import annotations

from sb_pipeline.ground.classifier import (
    GROUND_CLASS_BEACH_SAND,
    GROUND_CLASS_BUILT_UP,
    GROUND_CLASS_INDUSTRIAL_DIRT,
    GROUND_CLASS_MAIDAN_TURF,
    GROUND_CLASS_PARK_GRASS,
    GROUND_CLASS_PLAZA_PAVED,
    GROUND_CLASS_RAIL_BALLAST,
    GROUND_CLASS_WET_SAND,
    GroundAttributes,
    GroundClassifier,
    build_ground_classifier,
    classify_land_class_name,
)

__all__ = [
    "GROUND_CLASS_BEACH_SAND",
    "GROUND_CLASS_BUILT_UP",
    "GROUND_CLASS_INDUSTRIAL_DIRT",
    "GROUND_CLASS_MAIDAN_TURF",
    "GROUND_CLASS_PARK_GRASS",
    "GROUND_CLASS_PLAZA_PAVED",
    "GROUND_CLASS_RAIL_BALLAST",
    "GROUND_CLASS_WET_SAND",
    "GroundAttributes",
    "GroundClassifier",
    "build_ground_classifier",
    "classify_land_class_name",
]
