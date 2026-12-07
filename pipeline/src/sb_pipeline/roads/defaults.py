"""Default tables, tag parsers, and deterministic ID hashing for OSM roads & rail."""

from __future__ import annotations

import math
import re
import zlib

from sb_pipeline.contracts import HighwayClass, LampStyle, RailwayClass, TurnRestrictionKind

VALID_HIGHWAY_CLASSES: frozenset[str] = frozenset(
    {
        "motorway",
        "trunk",
        "primary",
        "secondary",
        "tertiary",
        "unclassified",
        "residential",
        "service",
        "living_street",
        "pedestrian",
        "footway",
        "cycleway",
        "motorway_link",
        "trunk_link",
        "primary_link",
        "secondary_link",
        "tertiary_link",
        "track",
    }
)

DRIVABLE_HIGHWAY_CLASSES: frozenset[str] = frozenset(
    {
        "motorway",
        "trunk",
        "primary",
        "secondary",
        "tertiary",
        "unclassified",
        "residential",
        "service",
        "living_street",
        "motorway_link",
        "trunk_link",
        "primary_link",
        "secondary_link",
        "tertiary_link",
        "track",
    }
)

LAMP_HIGHWAY_TIER: dict[str, str] = {
    "motorway": "primary",
    "motorway_link": "primary",
    "trunk": "primary",
    "trunk_link": "primary",
    "primary": "primary",
    "primary_link": "primary",
    "secondary": "secondary",
    "secondary_link": "secondary",
    "tertiary": "tertiary",
    "tertiary_link": "tertiary",
}

VALID_RAILWAY_CLASSES: frozenset[str] = frozenset(
    {"rail", "subway", "light_rail", "monorail", "tram", "platform"}
)

# (two_way_lanes, one_way_lanes)
DEFAULT_LANES: dict[str, tuple[int, int]] = {
    "motorway": (6, 3),
    "trunk": (4, 2),
    "primary": (4, 2),
    "secondary": (2, 2),
    "tertiary": (2, 1),
    "unclassified": (2, 1),
    "residential": (2, 1),
    "motorway_link": (2, 2),
    "trunk_link": (1, 1),
    "primary_link": (1, 1),
    "secondary_link": (1, 1),
    "tertiary_link": (1, 1),
    "living_street": (1, 1),
    "service": (1, 1),
    "track": (1, 1),
    "pedestrian": (1, 1),
    "footway": (1, 1),
    "cycleway": (1, 1),
}

# (lane_width_m, edge_margin_m) — see docs/decisions/ADR-0004-road-widths.md
ROAD_WIDTH_PARAMS: dict[str, tuple[float, float]] = {
    "motorway": (3.50, 2.00),
    "trunk": (3.50, 2.00),
    "primary": (3.50, 2.00),
    "motorway_link": (3.50, 0.50),
    "trunk_link": (3.50, 0.50),
    "primary_link": (3.50, 0.50),
    "secondary": (3.25, 0.50),
    "secondary_link": (3.25, 0.25),
    "tertiary": (3.00, 0.50),
    "tertiary_link": (3.00, 0.25),
    "unclassified": (2.75, 0.50),
    "residential": (2.75, 0.50),
    "living_street": (3.00, 0.50),
    "service": (3.00, 0.00),
    "track": (3.00, 0.00),
    "pedestrian": (4.00, 0.00),
    "footway": (2.00, 0.00),
    "cycleway": (2.00, 0.00),
}

DEFAULT_MAXSPEED_KPH: dict[str, int] = {
    "motorway": 80,
    "motorway_link": 50,
    "trunk": 65,
    "trunk_link": 45,
    "primary": 50,
    "primary_link": 40,
    "secondary": 40,
    "secondary_link": 35,
    "tertiary": 35,
    "tertiary_link": 30,
    "unclassified": 30,
    "residential": 25,
    "service": 20,
    "living_street": 15,
    "track": 15,
    "pedestrian": 10,
    "footway": 10,
    "cycleway": 10,
}

RESTRICTION_MAP: dict[str, TurnRestrictionKind] = {
    "no_left_turn": "no_left_turn",
    "no_right_turn": "no_right_turn",
    "no_u_turn": "no_u_turn",
    "no_straight_on": "no_straight_on",
    "only_left_turn": "only_left_turn",
    "only_right_turn": "only_right_turn",
    "only_straight_on": "only_straight_on",
}

_NUM_RE = re.compile(r"([0-9]+(?:\.[0-9]+)?)")
_TRUTHY = frozenset({"yes", "true", "1"})
_FALSY = frozenset({"no", "false", "0"})
_LIT_TRUTHY = frozenset({"yes", "true", "1", "automatic", "24/7", "sunset-sunrise"})


def stable_seed_u32(identifier: str) -> int:
    """Compute a deterministic uint32 seed from a stable string identifier."""
    return zlib.crc32(identifier.encode("utf-8")) & 0xFFFFFFFF


def normalize_highway(raw_highway: str | None) -> HighwayClass | None:
    """Map an OSM ``highway`` tag into the frozen ``HighwayClass`` enum, or ``None``."""
    if not raw_highway:
        return None
    val = raw_highway.strip().lower()
    if val in VALID_HIGHWAY_CLASSES:
        return val  # type: ignore[return-value]
    if val == "road":
        return "unclassified"
    return None


def normalize_railway(raw_railway: str | None) -> RailwayClass | None:
    """Map an OSM ``railway`` tag into the frozen ``RailwayClass`` enum, or ``None``."""
    if not raw_railway:
        return None
    val = raw_railway.strip().lower()
    if val in VALID_RAILWAY_CLASSES:
        return val  # type: ignore[return-value]
    return None


def parse_oneway(
    tags: dict[str, str], highway: HighwayClass, junction: str | None
) -> tuple[bool, bool]:
    """Return ``(is_oneway, reverse_geometry)`` from OSM tags."""
    raw = tags.get("oneway", "").strip().lower()
    if raw == "-1":
        return True, True
    if raw in _TRUTHY:
        return True, False
    if raw in _FALSY:
        return False, False
    if highway in {"motorway", "motorway_link"}:
        return True, False
    if junction in {"roundabout", "circular"}:
        return True, False
    return False, False


def parse_lanes(tags: dict[str, str], highway: HighwayClass, oneway: bool) -> int:
    """Parse OSM ``lanes`` tag or fall back to ``DEFAULT_LANES``."""
    raw = tags.get("lanes")
    if raw:
        m = _NUM_RE.search(raw)
        if m:
            parsed = round(float(m.group(1)))
            if parsed >= 1:
                return min(parsed, 16)
    two_way_default, one_way_default = DEFAULT_LANES[highway]
    return one_way_default if oneway else two_way_default


def parse_maxspeed_kph(tags: dict[str, str], highway: HighwayClass) -> int:
    """Parse OSM ``maxspeed`` tag in kph, clamping to ``[5, 140]``."""
    raw = tags.get("maxspeed", "").strip().lower()
    if raw:
        if raw in {"in:urban", "urban"}:
            return 50
        m = _NUM_RE.search(raw)
        if m:
            val = float(m.group(1))
            if "mph" in raw:
                val *= 1.60934
            return max(5, min(140, round(val)))
    return DEFAULT_MAXSPEED_KPH[highway]


def parse_width_m(tags: dict[str, str], highway: HighwayClass, lanes: int) -> float:
    """Parse OSM ``width`` / ``est_width`` in metres or compute from ``ROAD_WIDTH_PARAMS``."""
    for key in ("width", "est_width"):
        raw = tags.get(key, "").strip().lower()
        if not raw:
            continue
        m = _NUM_RE.search(raw)
        if m:
            val = float(m.group(1))
            if "ft" in raw or "'" in raw:
                val *= 0.3048
            elif "cm" in raw:
                val *= 0.01
            if 1.0 <= val <= 60.0:
                return round(val, 2)
    lane_w, margin_m = ROAD_WIDTH_PARAMS[highway]
    return round(max(1.5, lanes * lane_w + margin_m), 2)


def parse_bool_flag(raw: str | None, *, default: bool = False) -> bool:
    """Parse an OSM boolean-like tag."""
    if not raw:
        return default
    val = raw.strip().lower()
    if val in _FALSY:
        return False
    if val in _TRUTHY or len(val) > 0:
        return True
    return default


def parse_lit(tags: dict[str, str]) -> bool:
    """Parse OSM ``lit`` tag strictly."""
    raw = tags.get("lit", "").strip().lower()
    return raw in _LIT_TRUTHY


def parse_layer(tags: dict[str, str], bridge: bool, tunnel: bool) -> int:
    """Parse OSM ``layer`` tag clamped to ``[-5, 10]`` with bridge/tunnel defaults."""
    raw = tags.get("layer", "").strip()
    if raw:
        try:
            val = int(float(raw))
            return max(-5, min(10, val))
        except ValueError:
            pass
    if bridge:
        return 1
    if tunnel:
        return -1
    return 0


def parse_sidewalk(tags: dict[str, str]) -> str | None:
    """Normalize OSM sidewalk tags into a concise string or ``None``."""
    raw = tags.get("sidewalk", "").strip().lower()
    if raw:
        return raw
    left = tags.get("sidewalk:left", "").strip().lower() in _TRUTHY
    right = tags.get("sidewalk:right", "").strip().lower() in _TRUTHY
    both = tags.get("sidewalk:both", "").strip().lower() in _TRUTHY
    if both or (left and right):
        return "both"
    if left:
        return "left"
    if right:
        return "right"
    return None


def parse_gauge_mm(tags: dict[str, str], railway: RailwayClass) -> int | None:
    """Parse OSM railway ``gauge`` tag (>= 600 mm) or provide Mumbai default."""
    raw = tags.get("gauge", "").strip()
    if raw:
        m = _NUM_RE.search(raw)
        if m:
            val = round(float(m.group(1)))
            if val >= 600:
                return val
    if railway == "rail":
        return 1676  # Indian Broad Gauge
    if railway in {"subway", "light_rail", "tram"}:
        return 1435  # Standard Gauge (Mumbai Metro)
    return None


def parse_tracks(tags: dict[str, str]) -> int:
    """Parse OSM ``tracks`` tag (>= 1)."""
    raw = tags.get("tracks", "").strip()
    if raw:
        m = _NUM_RE.search(raw)
        if m:
            val = round(float(m.group(1)))
            if val >= 1:
                return min(val, 16)
    return 1


def parse_turn_restriction(tags: dict[str, str]) -> TurnRestrictionKind | None:
    """Extract canonical turn restriction kind from an OSM restriction relation."""
    for key in ("restriction", "restriction:motorcar", "restriction:hgv"):
        raw = tags.get(key, "").strip().lower()
        if not raw:
            continue
        base = raw.split("@", 1)[0].strip()
        if base in RESTRICTION_MAP:
            return RESTRICTION_MAP[base]
    return None


def compute_elevation_transitions(
    *,
    length_m: float,
    bridge: bool,
    layer: int,
    start_connects_ground: bool,
    end_connects_ground: bool,
) -> tuple[float | None, float | None]:
    """Compute ramp transition lengths (metres) for elevated bridges and flyovers."""
    if not bridge and layer <= 0:
        return None, None
    ramp_cap = min(50.0, max(12.0, 0.25 * length_m))
    ramp_len = round(min(ramp_cap, 0.45 * length_m), 2)
    start_m = ramp_len if start_connects_ground else 0.0
    end_m = ramp_len if end_connects_ground else 0.0
    return start_m, end_m


def classify_lamp_style(
    *,
    road_name: str | None,
    highway: str | None,
    lanes: int,
    osm_lamp_type: str | None = None,
) -> tuple[LampStyle, float]:
    """Return ``(style, height_m)`` for an OSM or procedural street lamp."""
    if osm_lamp_type:
        lt = osm_lamp_type.strip().lower()
        if "high_mast" in lt or "floodlight" in lt:
            return "high_mast", 18.0
    if road_name:
        lower_name = road_name.lower()
        if "marine drive" in lower_name or "netaji subhash chandra bose" in lower_name:
            return "marine_drive", 8.5
    if highway in {"motorway", "trunk", "primary"} and lanes >= 4:
        return "arterial_twin", 10.0
    return "street_single", 8.0


def normalize_yaw_rad(angle_rad: float) -> float:
    """Wrap an angle in radians into ``[0, 2*pi)``."""
    two_pi = 2.0 * math.pi
    wrapped = angle_rad % two_pi
    if wrapped < 0.0:
        wrapped += two_pi
    return wrapped
