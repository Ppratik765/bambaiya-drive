"""City config, bounding boxes, and path resolution for validation."""

from __future__ import annotations

from dataclasses import dataclass
from pathlib import Path
from typing import Any, Literal

import yaml
from shapely.geometry import box

from sb_pipeline.contracts import BBox, CityConfig, LandmarksConfig
from sb_pipeline.geo import latlon_to_utm

REPO_ROOT = Path(__file__).resolve().parents[4]

EXPECTED_OUTPUT_FILES: tuple[str, ...] = (
    "buildings.parquet",
    "building_parts.parquet",
    "places.parquet",
    "roads.parquet",
    "rail.parquet",
    "roadgraph.json",
    "lamps.parquet",
    "water.parquet",
    "land.parquet",
    "trees.parquet",
    "terrain.tif",
    "macrocolor.tif",
    "canopy.tif",
    "landmarks.resolved.json",
)

REQUIRED_ALIGNMENT_LANDMARK_IDS: tuple[str, ...] = (
    "gateway-of-india",
    "csmt",
    "wankhede-stadium",
    "haji-ali-dargah",
)


@dataclass(frozen=True, slots=True)
class UtmBounds:
    """Axis-aligned bounds in projected EPSG:32643 metres."""

    min_x: float
    min_y: float
    max_x: float
    max_y: float

    @property
    def width_m(self) -> float:
        return self.max_x - self.min_x

    @property
    def height_m(self) -> float:
        return self.max_y - self.min_y

    @property
    def area_m2(self) -> float:
        return max(0.0, self.width_m) * max(0.0, self.height_m)

    @property
    def area_km2(self) -> float:
        return self.area_m2 / 1_000_000.0

    def buffered(self, margin_m: float) -> UtmBounds:
        return UtmBounds(
            min_x=self.min_x - margin_m,
            min_y=self.min_y - margin_m,
            max_x=self.max_x + margin_m,
            max_y=self.max_y + margin_m,
        )

    def to_shapely(self):
        return box(self.min_x, self.min_y, self.max_x, self.max_y)


@dataclass(frozen=True, slots=True)
class ZoomViewport:
    """Named map viewport for HTML report overlay plots."""

    key: str
    title: str
    wgs84_bbox: BBox
    utm_bounds: UtmBounds


@dataclass(frozen=True, slots=True)
class AreaPrior:
    """Neighbourhood polygon and archetype/height priors from areas.yaml."""

    id: str
    name: str
    polygon_wgs84: list[tuple[float, float]]
    archetype_priors: dict[str, float]
    typical_height_m: dict[str, float]


@dataclass(frozen=True, slots=True)
class ValidationContext:
    """Resolved city configs, bounds, and search paths for a validation run."""

    repo_root: Path
    mode: Literal["smoke", "full"]
    city: CityConfig
    landmarks: LandmarksConfig
    areas: list[AreaPrior]
    active_bbox_wgs84: BBox
    active_utm_bounds: UtmBounds
    active_utm_bounds_with_margin: UtmBounds
    full_utm_bounds: UtmBounds
    margin_m: float
    origin_easting: float
    origin_northing: float
    contracts_dir: Path
    data_dirs: list[Path]
    report_path: Path
    allow_missing: bool
    zoom_viewports: list[ZoomViewport]


def bbox_to_utm(bbox: BBox, crs: str) -> UtmBounds:
    """Convert a WGS84 bounding box to conservative projected UTM min/max bounds."""
    corners = [
        latlon_to_utm(bbox.south, bbox.west, crs=crs),
        latlon_to_utm(bbox.south, bbox.east, crs=crs),
        latlon_to_utm(bbox.north, bbox.west, crs=crs),
        latlon_to_utm(bbox.north, bbox.east, crs=crs),
    ]
    xs = [c[0] for c in corners]
    ys = [c[1] for c in corners]
    return UtmBounds(min_x=min(xs), min_y=min(ys), max_x=max(xs), max_y=max(ys))


def resolve_path(path: Path, repo_root: Path) -> Path:
    """Resolve a path relative to cwd first, falling back to repo_root."""
    if path.is_absolute():
        return path
    if path.exists():
        return path.resolve()
    candidate = repo_root / path
    return candidate.resolve()


def _load_areas(areas_path: Path) -> list[AreaPrior]:
    raw: dict[str, Any] = yaml.safe_load(areas_path.read_text(encoding="utf-8"))
    areas: list[AreaPrior] = []
    for entry in raw.get("areas", []):
        coords = [(float(pt[0]), float(pt[1])) for pt in entry.get("polygon_wgs84", [])]
        areas.append(
            AreaPrior(
                id=str(entry["id"]),
                name=str(entry["name"]),
                polygon_wgs84=coords,
                archetype_priors={
                    str(k): float(v) for k, v in entry.get("archetype_priors", {}).items()
                },
                typical_height_m={
                    str(k): float(v) for k, v in entry.get("typical_height_m", {}).items()
                },
            )
        )
    return areas


def build_zoom_viewports(
    city: CityConfig, active_bbox_wgs84: BBox, active_bounds: UtmBounds
) -> list[ZoomViewport]:
    """Construct full-bbox and named Mumbai neighbourhood zoom viewports."""
    colaba_fort = BBox(south=18.905, north=18.944, west=72.815, east=72.845)
    marine_nariman = BBox(south=18.920, north=18.954, west=72.814, east=72.828)
    worli_parel = BBox(south=18.990, north=19.019, west=72.810, east=72.838)
    return [
        ZoomViewport(
            key="full",
            title="Active Bounding Box Overview",
            wgs84_bbox=active_bbox_wgs84,
            utm_bounds=active_bounds,
        ),
        ZoomViewport(
            key="colaba_fort",
            title="Colaba / Fort",
            wgs84_bbox=colaba_fort,
            utm_bounds=bbox_to_utm(colaba_fort, city.crs),
        ),
        ZoomViewport(
            key="marine_drive_nariman",
            title="Marine Drive to Nariman Point",
            wgs84_bbox=marine_nariman,
            utm_bounds=bbox_to_utm(marine_nariman, city.crs),
        ),
        ZoomViewport(
            key="worli_lower_parel",
            title="Worli / Lower Parel",
            wgs84_bbox=worli_parel,
            utm_bounds=bbox_to_utm(worli_parel, city.crs),
        ),
    ]


def load_validation_context(
    mode: Literal["smoke", "full"] = "smoke",
    data_dirs: list[Path] | None = None,
    report_path: Path | None = None,
    city_config_path: Path | None = None,
    margin_m: float = 600.0,
    allow_missing: bool = False,
    repo_root: Path = REPO_ROOT,
) -> ValidationContext:
    """Load city configuration and construct a ValidationContext."""
    city_path = (
        resolve_path(city_config_path, repo_root)
        if city_config_path is not None
        else (repo_root / "cities" / "mumbai.yaml").resolve()
    )
    city_raw = yaml.safe_load(city_path.read_text(encoding="utf-8"))
    city = CityConfig.model_validate(city_raw)

    cities_dir = city_path.parent
    landmarks_path = cities_dir / city.config_files.landmarks
    landmarks_raw = yaml.safe_load(landmarks_path.read_text(encoding="utf-8"))
    landmarks = LandmarksConfig.model_validate(landmarks_raw)

    areas_path = cities_dir / city.config_files.areas
    areas = _load_areas(areas_path)

    active_bbox = city.smoke_bbox if mode == "smoke" else city.bbox
    active_utm = bbox_to_utm(active_bbox, city.crs)
    full_utm = bbox_to_utm(city.bbox, city.crs)
    origin_e, origin_n = latlon_to_utm(city.origin.lat, city.origin.lon, crs=city.crs)

    if data_dirs:
        resolved_dirs = [resolve_path(p, repo_root) for p in data_dirs]
    else:
        sub = Path("data/processed/smoke") if mode == "smoke" else Path("data/processed")
        resolved_dirs = [(repo_root / sub).resolve()]

    if report_path is not None:
        resolved_report = (
            report_path if report_path.is_absolute() else (repo_root / report_path).resolve()
        )
    else:
        default_name = "m1-smoke.html" if mode == "smoke" else "m1.html"
        resolved_report = (repo_root / "data" / "reports" / default_name).resolve()

    return ValidationContext(
        repo_root=repo_root,
        mode=mode,
        city=city,
        landmarks=landmarks,
        areas=areas,
        active_bbox_wgs84=active_bbox,
        active_utm_bounds=active_utm,
        active_utm_bounds_with_margin=active_utm.buffered(margin_m),
        full_utm_bounds=full_utm,
        margin_m=margin_m,
        origin_easting=origin_e,
        origin_northing=origin_n,
        contracts_dir=(repo_root / "contracts").resolve(),
        data_dirs=resolved_dirs,
        report_path=resolved_report,
        allow_missing=allow_missing,
        zoom_viewports=build_zoom_viewports(city, active_bbox, active_utm),
    )


def find_output_file(ctx: ValidationContext, filename: str) -> Path | None:
    """Locate an output file across configured data_dirs (last matching dir wins)."""
    found: Path | None = None
    for directory in ctx.data_dirs:
        candidate = directory / filename
        if candidate.is_file():
            found = candidate
    return found
