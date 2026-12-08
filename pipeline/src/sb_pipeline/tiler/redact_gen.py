"""Streaming pyosmium redaction zone scanner for defence/military compounds."""

from __future__ import annotations

import argparse
import re
from dataclasses import dataclass
from pathlib import Path
from typing import Any

import numpy as np
import osmium
import osmium.geom
import shapely
import yaml
from pyproj import Transformer
from shapely.geometry import Polygon
from shapely.geometry.base import BaseGeometry

from sb_pipeline.contracts import BBox, CityConfig

_MILITARY_NAME_RE = re.compile(
    r"\b(naval base|naval dockyard|coast guard|coastguard|defence station|"
    r"defense station|air force station|talwar camp|naval transport pool|"
    r"inhs\b|ins\b|defence accounts|victualling yard|coastal battery)\b",
    re.IGNORECASE,
)
_PORT_REVIEW_NAME_RE = re.compile(
    r"\b(port|dock|dockyard|harbour|harbor|wharf|mbpt|bpt|bunder|berth|basin|navy|naval)\b",
    re.IGNORECASE,
)
_TAG_DISPLAY_KEYS = (
    "landuse",
    "military",
    "amenity",
    "industrial",
    "waterway",
    "harbour",
    "operator",
    "building",
)


@dataclass(frozen=True, slots=True)
class ScannedZone:
    """Extracted OSM area candidate for redaction or human review."""

    id: str
    osm_ref: str
    name: str | None
    tags: dict[str, str]
    area_m2: float
    centre_lat: float
    centre_lon: float
    polygon_wgs84: list[list[float]]
    reason: str


def _is_explicit_military(tags: dict[str, str]) -> bool:
    lu = (tags.get("landuse") or "").strip().lower()
    mil = (tags.get("military") or "").strip().lower()
    amenity = (tags.get("amenity") or "").strip().lower()
    name = (tags.get("name") or "").strip()
    operator = (tags.get("operator") or "").strip()

    if lu == "military" or bool(mil) or amenity == "coast_guard":
        return True
    if _MILITARY_NAME_RE.search(name):
        return True
    if "indian navy" in operator.lower() or "indian coast guard" in operator.lower():
        return True
    return False


def _is_port_or_review(tags: dict[str, str]) -> bool:
    lu = (tags.get("landuse") or "").strip().lower()
    ind = (tags.get("industrial") or "").strip().lower()
    ww = (tags.get("waterway") or "").strip().lower()
    harb = (tags.get("harbour") or "").strip().lower()
    name = (tags.get("name") or "").strip()
    operator = (tags.get("operator") or "").strip()

    if lu in ("port", "harbour") or ind == "port" or ww == "dock" or harb == "yes":
        return True
    if _PORT_REVIEW_NAME_RE.search(name) or _PORT_REVIEW_NAME_RE.search(operator):
        return True
    return False


def _extract_outer_polygons(geom: BaseGeometry) -> list[Polygon]:
    if geom.is_empty:
        return []
    if not geom.is_valid:
        geom = shapely.make_valid(geom)
    if geom.geom_type == "Polygon":
        return [geom] if not geom.is_empty else []
    if geom.geom_type in ("MultiPolygon", "GeometryCollection"):
        return [g for g in geom.geoms if g.geom_type == "Polygon" and not g.is_empty]
    return []


def _format_ring(poly: Polygon) -> list[list[float]]:
    coords = [[round(float(x), 7), round(float(y), 7)] for x, y in poly.exterior.coords]
    if coords and coords[0] != coords[-1]:
        coords.append(list(coords[0]))
    return coords


def _format_key_tags(tags: dict[str, str]) -> str:
    pairs = [f"{k}={tags[k]}" for k in _TAG_DISPLAY_KEYS if k in tags and tags[k]]
    return ", ".join(pairs) if pairs else "(none)"


def _slug_id(osm_prefix: str, orig_id: int, part_idx: int, total_parts: int) -> str:
    base = f"osm-{osm_prefix}-{orig_id}"
    return base if total_parts == 1 else f"{base}-p{part_idx + 1}"


def scan_osm_redactions(
    pbf_path: Path,
    bbox: BBox,
    crs: str = "EPSG:32643",
) -> tuple[list[ScannedZone], list[ScannedZone]]:
    """Stream-scan an OSM PBF for defence/military zones and port/review zones inside ``bbox``."""
    wkb_factory = osmium.geom.WKBFactory()
    to_utm = Transformer.from_crs("EPSG:4326", crs, always_xy=True)

    auto_zones: list[ScannedZone] = []
    review_zones: list[ScannedZone] = []

    proc = (
        osmium.FileProcessor(str(pbf_path)).with_areas().with_filter(osmium.filter.EmptyTagFilter())
    )
    for obj in proc:
        if not obj.is_area():
            continue
        tags = dict(obj.tags)
        mil = _is_explicit_military(tags)
        port_review = (not mil) and _is_port_or_review(tags)
        if not (mil or port_review):
            continue

        try:
            wkb_hex: Any = wkb_factory.create_multipolygon(obj)
            geom = shapely.from_wkb(bytes.fromhex(str(wkb_hex)))
        except Exception:
            continue

        polys = _extract_outer_polygons(geom)
        if not polys:
            continue

        prefix = "w" if obj.from_way() else "r"
        name = tags.get("name")
        key_tags_str = _format_key_tags(tags)

        # Keep parts whose centroid is inside the active bbox.
        in_bbox_polys: list[Polygon] = []
        for poly in polys:
            c = poly.centroid
            if bbox.south <= c.y <= bbox.north and bbox.west <= c.x <= bbox.east:
                in_bbox_polys.append(poly)
        if not in_bbox_polys:
            continue

        for idx, poly in enumerate(in_bbox_polys):
            c = poly.centroid
            utm_poly = shapely.transform(
                poly,
                lambda coords: np.column_stack(to_utm.transform(coords[:, 0], coords[:, 1])),
            )
            area_m2 = round(float(utm_poly.area), 1)
            if area_m2 < 10.0:
                continue
            ring = _format_ring(poly)
            if len(ring) < 4:
                continue
            zone_id = _slug_id(prefix, int(obj.orig_id()), idx, len(in_bbox_polys))
            label = name or "Unnamed military/defence area"
            reason = f"{label} ({key_tags_str})"
            item = ScannedZone(
                id=zone_id,
                osm_ref=f"{prefix}/{obj.orig_id()}",
                name=name,
                tags=tags,
                area_m2=area_m2,
                centre_lat=round(float(c.y), 6),
                centre_lon=round(float(c.x), 6),
                polygon_wgs84=ring,
                reason=reason,
            )
            if mil:
                auto_zones.append(item)
            else:
                review_zones.append(item)

    auto_zones.sort(key=lambda z: z.id)
    review_zones.sort(key=lambda z: z.id)
    return auto_zones, review_zones


def write_redact_yaml(city_id: str, zones: list[ScannedZone], out_path: Path) -> None:
    """Write ``cities/<city>/redact.yaml`` matching its documented schema."""
    header = (
        "# Redaction zones for restricted defence, naval, and port-restricted sites.\n"
        "#\n"
        "# Schema:\n"
        "#   city_id: string (must match cities/<city>.yaml id)\n"
        "#   zones: list of zone objects:\n"
        "#     - id: string (unique slug)\n"
        "#       reason: string (human-readable reason, e.g. naval dockyard / restricted port)\n"
        "#       category: defence | port_restricted | critical_infrastructure | other\n"
        "#       action: anonymous_block | omit\n"
        "#       polygon_wgs84: list of [lon, lat] closed ring coordinates (first == last)\n"
        "#       notes: string | null\n"
        "#\n"
        "# Matching buildings inside an `anonymous_block` zone are rendered with\n"
        "# archetype=generic, name=null, and no Overture place signage.\n\n"
    )
    payload = {
        "city_id": city_id,
        "zones": [
            {
                "id": z.id,
                "reason": z.reason,
                "category": "defence",
                "action": "anonymous_block",
                "polygon_wgs84": z.polygon_wgs84,
                "notes": "auto-generated, needs review",
            }
            for z in zones
        ],
    }
    body = yaml.safe_dump(payload, sort_keys=False, allow_unicode=True, default_flow_style=None)
    out_path.parent.mkdir(parents=True, exist_ok=True)
    out_path.write_text(header + body, encoding="utf-8")


def write_redaction_review_report(
    pbf_path: Path,
    bbox: BBox,
    auto_zones: list[ScannedZone],
    review_zones: list[ScannedZone],
    out_path: Path,
) -> None:
    """Write ``docs/reports/redaction-review.md`` with auto-redacted and review tables."""
    total_auto_area = sum(z.area_m2 for z in auto_zones)
    lines: list[str] = [
        "# Mumbai v1 Redaction Review Report",
        "",
        f"- **Source OSM PBF scanned:** `{pbf_path.name}`",
        (
            f"- **Bounding box (WGS84):** `lat {bbox.south}..{bbox.north}`, "
            f"`lon {bbox.west}..{bbox.east}`"
        ),
        (
            f"- **Auto-redacted defence/military zones (`cities/mumbai/redact.yaml`):** "
            f"{len(auto_zones)} ({total_auto_area / 1_000_000:.3f} km2 total footprint)"
        ),
        f"- **Needs Human Review (ports/harbours/ambiguous):** {len(review_zones)}",
        "",
        "> **Note on PBF source:** `mumbai-v1-261206.osm.pbf` was clipped during M1 roads "
        "extraction with `KeyFilter(highway, railway)` only and contains 0 landuse/military areas. "
        "This scan therefore ran on `mumbai-full.osm.pbf` (clipped from "
        "`western-zone-261206.osm.pbf` with `landuse`, `military`, `amenity`, `industrial`, "
        "`waterway`, `leisure`, `natural`).",
        "",
        "## Auto-Redacted Zones (`action: anonymous_block`)",
        "",
        "| id | name | key tags | area_m2 | approx centre lat/lon |",
        "|---|---|---|---:|---|",
    ]
    for z in auto_zones:
        name_disp = (z.name or "(unnamed)").replace("|", "/")
        tags_disp = _format_key_tags(z.tags).replace("|", "/")
        lines.append(
            f"| `{z.id}` | {name_disp} | `{tags_disp}` | {z.area_m2:,.1f} | "
            f"{z.centre_lat:.5f}, {z.centre_lon:.5f} |"
        )

    lines.extend(
        [
            "",
            "## Needs Human Review",
            "",
            "Ordinary port, harbour, dockyard, and adjacent civilian-named facilities were **not** "
            "auto-redacted and require human review before restricting any additional polygons:",
            "",
            "| id | name | key tags | area_m2 | approx centre lat/lon |",
            "|---|---|---|---:|---|",
        ]
    )
    for z in review_zones:
        name_disp = (z.name or "(unnamed)").replace("|", "/")
        tags_disp = _format_key_tags(z.tags).replace("|", "/")
        lines.append(
            f"| `{z.id}` | {name_disp} | `{tags_disp}` | {z.area_m2:,.1f} | "
            f"{z.centre_lat:.5f}, {z.centre_lon:.5f} |"
        )

    out_path.parent.mkdir(parents=True, exist_ok=True)
    out_path.write_text("\n".join(lines) + "\n", encoding="utf-8")


def main(argv: list[str] | None = None) -> int:
    """CLI entrypoint for generating redact.yaml and redaction-review.md."""
    repo_root = Path(__file__).resolve().parents[4]
    parser = argparse.ArgumentParser(
        description="Auto-generate redaction zones from OSM PBF via pyosmium."
    )
    parser.add_argument("--city", type=Path, default=repo_root / "cities" / "mumbai.yaml")
    parser.add_argument("--pbf", type=Path, required=True)
    parser.add_argument(
        "--redact-out", type=Path, default=repo_root / "cities" / "mumbai" / "redact.yaml"
    )
    parser.add_argument(
        "--report-out",
        type=Path,
        default=repo_root / "docs" / "reports" / "redaction-review.md",
    )
    args = parser.parse_args(argv)

    city_raw = yaml.safe_load(args.city.read_text(encoding="utf-8"))
    city = CityConfig.model_validate(city_raw)
    auto_zones, review_zones = scan_osm_redactions(args.pbf, city.bbox, crs=city.crs)
    write_redact_yaml(city.id, auto_zones, args.redact_out)
    write_redaction_review_report(args.pbf, city.bbox, auto_zones, review_zones, args.report_out)
    print(
        f"Redaction scan complete: auto={len(auto_zones)}, review={len(review_zones)} -> "
        f"{args.redact_out}, {args.report_out}"
    )
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
