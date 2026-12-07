"""City configuration and path resolution for the roads pipeline."""

from __future__ import annotations

from dataclasses import dataclass
from pathlib import Path

import yaml

from sb_pipeline.contracts import BBox, CityConfig

DEFAULT_MARGIN_M = 500.0
DEG_PER_M_LAT = 1.0 / 111_320.0


def find_repo_root(start: Path | None = None) -> Path:
    """Locate the repository root containing ``cities/`` and ``contracts/``."""
    anchor = (start or Path(__file__)).resolve()
    for parent in (anchor, *anchor.parents):
        if (parent / "cities").is_dir() and (parent / "contracts").is_dir():
            return parent
    raise FileNotFoundError("Could not locate repository root containing cities/ and contracts/")


def resolve_input_path(path_str: str | Path, repo_root: Path | None = None) -> Path:
    """Resolve a CLI path against CWD first, then repository root."""
    p = Path(path_str)
    if p.is_absolute() or p.exists():
        return p.resolve()
    root = repo_root or find_repo_root()
    candidate = root / p
    if candidate.exists():
        return candidate.resolve()
    return p.resolve()


def load_city_config(city_path: str | Path) -> tuple[CityConfig, Path]:
    """Load and validate ``cities/<city>.yaml`` and return ``(CityConfig, repo_root)``."""
    repo_root = find_repo_root()
    resolved = resolve_input_path(city_path, repo_root=repo_root)
    raw = yaml.safe_load(resolved.read_text(encoding="utf-8"))
    return CityConfig.model_validate(raw), repo_root


def expand_bbox_deg(bbox: BBox, margin_m: float = DEFAULT_MARGIN_M) -> BBox:
    """Expand a WGS84 bounding box by ``margin_m`` metres in all directions."""
    import math

    mid_lat_rad = math.radians(0.5 * (bbox.south + bbox.north))
    dlat = margin_m * DEG_PER_M_LAT
    dlon = margin_m * DEG_PER_M_LAT / max(0.1, math.cos(mid_lat_rad))
    return BBox(
        south=max(-90.0, bbox.south - dlat),
        north=min(90.0, bbox.north + dlat),
        west=max(-180.0, bbox.west - dlon),
        east=min(180.0, bbox.east + dlon),
    )


@dataclass(frozen=True, slots=True)
class RoadsRunPaths:
    """Resolved input and output paths for a roads pipeline run."""

    repo_root: Path
    raw_osm_dir: Path
    out_dir: Path
    roads_parquet: Path
    rail_parquet: Path
    roadgraph_json: Path
    connectivity_json: Path
    lamps_parquet: Path

    @classmethod
    def for_run(cls, repo_root: Path, *, smoke: bool, out_dir: Path | None = None) -> RoadsRunPaths:
        """Construct standard paths for smoke or full v1 output directories."""
        resolved_out = (
            out_dir.resolve()
            if out_dir is not None
            else (repo_root / "data" / "processed" / ("smoke" if smoke else "")).resolve()
        )
        return cls(
            repo_root=repo_root,
            raw_osm_dir=(repo_root / "data" / "raw" / "osm").resolve(),
            out_dir=resolved_out,
            roads_parquet=resolved_out / "roads.parquet",
            rail_parquet=resolved_out / "rail.parquet",
            roadgraph_json=resolved_out / "roadgraph.json",
            connectivity_json=resolved_out / "roadgraph_connectivity.json",
            lamps_parquet=resolved_out / "lamps.parquet",
        )
