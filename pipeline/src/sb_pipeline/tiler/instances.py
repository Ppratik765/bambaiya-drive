"""BDIN binary instance file writer (trees.bin, lamps.bin, props.bin)."""

from __future__ import annotations

import hashlib
import json
import math
import struct
from dataclasses import dataclass
from pathlib import Path
from typing import Any

import shapely.wkt
from pyproj import Transformer
from shapely.geometry import LineString, MultiLineString

from sb_pipeline.geo import utm_to_local, world_to_tile

BDIN_MAGIC = b"BDIN"
BDIN_VERSION = 1
BDIN_STRIDE = 24
BDIN_HEADER_SIZE = 16
BDIN_HEADER_STRUCT = struct.Struct("<4sHHII")
BDIN_RECORD_STRUCT = struct.Struct("<fffffHH")

TREE_TYPE_IDS: dict[str, int] = {
    "palm": 0,
    "rain_tree": 1,
    "gulmohar": 2,
    "banyan": 3,
    "mangrove": 4,
    "generic_broadleaf": 5,
}

LAMP_TYPE_IDS: dict[str, int] = {
    "marine_drive": 0,
    "arterial_twin": 1,
    "street_single": 2,
    "heritage": 3,
    "high_mast": 4,
}

PROP_TYPE_IDS: dict[str, int] = {
    "best_bus_stop": 0,
    "chai_stall": 1,
    "tetrapod": 2,
    "hoarding_small": 3,
    "parked_scooter": 4,
    "traffic_signal_post": 5,
    "promenade_bollard": 6,
}

TWO_PI = 2.0 * math.pi


@dataclass(frozen=True, slots=True)
class InstanceRecord:
    """Single 24-byte tile-local instance record."""

    x: float
    y: float
    z: float
    yaw: float
    scale: float
    type_id: int
    seed16: int


def stable_seed32(key: str) -> int:
    """Deterministic uint32 hash from a stable identifier."""
    digest = hashlib.sha256(key.encode("utf-8")).digest()
    return int.from_bytes(digest[:4], "little")


def write_bdin(path: Path, records: list[InstanceRecord]) -> int:
    """Write ``records`` in exact BDIN 24-byte LE format and return byte count."""
    count = len(records)
    expected_bytes = BDIN_HEADER_SIZE + count * BDIN_STRIDE
    buf = bytearray(expected_bytes)
    BDIN_HEADER_STRUCT.pack_into(buf, 0, BDIN_MAGIC, BDIN_VERSION, BDIN_STRIDE, count, 0)

    offset = BDIN_HEADER_SIZE
    for rec in records:
        BDIN_RECORD_STRUCT.pack_into(
            buf,
            offset,
            float(rec.x),
            float(rec.y),
            float(rec.z),
            float(rec.yaw % TWO_PI),
            float(rec.scale),
            int(rec.type_id) & 0xFFFF,
            int(rec.seed16) & 0xFFFF,
        )
        offset += BDIN_STRIDE

    path.parent.mkdir(parents=True, exist_ok=True)
    tmp_path = path.with_suffix(".bin.part")
    try:
        tmp_path.write_bytes(buf)
        tmp_path.replace(path)
    finally:
        if tmp_path.exists():
            tmp_path.unlink(missing_ok=True)

    actual_bytes = path.stat().st_size
    if actual_bytes != expected_bytes:
        raise RuntimeError(f"BDIN byte count mismatch: {actual_bytes} != {expected_bytes}")
    return actual_bytes


def _sample_linestring_points(
    line: LineString,
    spacing_m: float,
) -> list[tuple[float, float, float]]:
    """Sample ``(easting, northing, yaw_tangent_rad)`` every ``spacing_m`` along a line."""
    length = float(line.length)
    if length <= 0.0:
        return []
    n_samples = max(1, int(length // spacing_m) + 1)
    out: list[tuple[float, float, float]] = []
    for i in range(n_samples):
        d = min(length, i * spacing_m)
        p0 = line.interpolate(max(0.0, d - 0.5))
        p1 = line.interpolate(min(length, d + 0.5))
        dx = float(p1.x - p0.x)
        dn = float(p1.y - p0.y)
        # In local frame: +x = east (+dx), +z = south (-dn); yaw around +y
        yaw = math.atan2(dx, -dn) % TWO_PI
        pt = line.interpolate(d)
        out.append((float(pt.x), float(pt.y), yaw))
    return out


def _extract_marine_drive_lines(rec: dict[str, Any]) -> list[LineString]:
    seawall_wkt = rec.get("promenade_seawall_epsg32643_wkt")
    geom = None
    if isinstance(seawall_wkt, str) and seawall_wkt.strip():
        geom = shapely.wkt.loads(seawall_wkt)
    elif isinstance(rec.get("geometry_epsg32643_wkt"), str):
        geom = shapely.wkt.loads(rec["geometry_epsg32643_wkt"])
    if isinstance(geom, LineString):
        return [geom]
    if isinstance(geom, MultiLineString):
        return list(geom.geoms)
    return []


def extract_marine_drive_lamps(
    landmarks_path: Path | None,
    *,
    origin_easting: float,
    origin_northing: float,
    tile_size_m: float,
    sample_ground_y: Any,
    spacing_m: float = 20.0,
    inland_offset_m: float = 2.8,
) -> dict[tuple[int, int], list[InstanceRecord]]:
    """Generate Queen's Necklace warm-glow lamp row along ``marine-drive-promenade``."""
    by_tile: dict[tuple[int, int], list[InstanceRecord]] = {}
    if landmarks_path is None or not landmarks_path.is_file():
        return by_tile

    raw = json.loads(landmarks_path.read_text(encoding="utf-8"))
    entries = raw.get("landmarks", []) if isinstance(raw, dict) else []
    lamp_idx = 0
    for rec in entries:
        if not isinstance(rec, dict) or rec.get("resolved") is False:
            continue
        if str(rec.get("id") or "") != "marine-drive-promenade":
            continue
        for line in _extract_marine_drive_lines(rec):
            for east, north, yaw in _sample_linestring_points(line, spacing_m=spacing_m):
                # Offset slightly eastward (inland from Arabian Sea along Back Bay curve)
                lx_off = math.cos(yaw) * inland_offset_m
                lz_off = math.sin(yaw) * inland_offset_m
                # Keep offset toward +x (landward side of Marine Drive)
                if lx_off < 0.0:
                    lx_off = -lx_off
                    lz_off = -lz_off
                wx, _, wz = utm_to_local(east, north, origin_easting, origin_northing)
                wx += lx_off
                wz += lz_off
                tx, tz = world_to_tile(wx, wz, tile_size_m=tile_size_m)
                cx = (tx + 0.5) * tile_size_m
                cz = (tz + 0.5) * tile_size_m
                seed = stable_seed32(f"queens-necklace:lamp:{lamp_idx}")
                lamp_idx += 1
                gy = float(sample_ground_y(origin_easting + wx, origin_northing - wz))
                by_tile.setdefault((tx, tz), []).append(
                    InstanceRecord(
                        x=wx - cx,
                        y=max(1.5, gy),
                        z=wz - cz,
                        yaw=yaw % TWO_PI,
                        scale=1.18,
                        type_id=LAMP_TYPE_IDS["marine_drive"],
                        seed16=seed & 0xFFFF,
                    )
                )
    return by_tile


def extract_landmark_and_signal_props(
    landmarks_path: Path | None,
    roadgraph_data: dict[str, Any] | None,
    *,
    origin_easting: float,
    origin_northing: float,
    crs: str,
    tile_size_m: float,
    sample_ground_y: Any,
) -> tuple[dict[tuple[int, int], list[InstanceRecord]], list[str]]:
    """Generate tile-bucketed prop instances from landmarks.resolved.json and signals."""
    by_tile: dict[tuple[int, int], list[InstanceRecord]] = {}
    warnings: list[str] = []
    to_utm = Transformer.from_crs("EPSG:4326", crs, always_xy=True)

    if landmarks_path is not None and landmarks_path.is_file():
        raw = json.loads(landmarks_path.read_text(encoding="utf-8"))
        entries = raw.get("landmarks", []) if isinstance(raw, dict) else []
        for idx, rec in enumerate(entries):
            if not isinstance(rec, dict):
                continue
            lm_id = str(rec.get("id") or f"landmark-{idx}")
            if rec.get("resolved") is False:
                warnings.append(f"Skipping unresolved landmark anchor '{lm_id}' (resolved=false)")
                continue

            if lm_id == "marine-drive-promenade":
                lines = _extract_marine_drive_lines(rec)
                tetrapod_idx = 0
                bollard_idx = 0
                for line in lines:
                    for east, north, yaw in _sample_linestring_points(line, spacing_m=3.8):
                        wx, _, wz = utm_to_local(east, north, origin_easting, origin_northing)
                        tx, tz = world_to_tile(wx, wz, tile_size_m=tile_size_m)
                        cx = (tx + 0.5) * tile_size_m
                        cz = (tz + 0.5) * tile_size_m
                        seed = stable_seed32(f"{lm_id}:tetrapod:{tetrapod_idx}")
                        tetrapod_idx += 1
                        jitter_yaw = ((seed % 628) / 100.0) * 0.25
                        scale = 0.85 + ((seed >> 8) % 35) / 100.0
                        # Place slightly below seawall edge at shoreline
                        gy = float(sample_ground_y(east, north))
                        prop_y = max(0.25, min(gy, 1.8) - 0.35)
                        by_tile.setdefault((tx, tz), []).append(
                            InstanceRecord(
                                x=wx - cx,
                                y=prop_y,
                                z=wz - cz,
                                yaw=(yaw + jitter_yaw) % TWO_PI,
                                scale=scale,
                                type_id=PROP_TYPE_IDS["tetrapod"],
                                seed16=seed & 0xFFFF,
                            )
                        )
                    # Promenade bollards & kerb posts landward of seawall
                    for east, north, yaw in _sample_linestring_points(line, spacing_m=6.0):
                        lx_off = math.cos(yaw) * 1.6
                        lz_off = math.sin(yaw) * 1.6
                        if lx_off < 0.0:
                            lx_off = -lx_off
                            lz_off = -lz_off
                        wx, _, wz = utm_to_local(east, north, origin_easting, origin_northing)
                        wx += lx_off
                        wz += lz_off
                        tx, tz = world_to_tile(wx, wz, tile_size_m=tile_size_m)
                        cx = (tx + 0.5) * tile_size_m
                        cz = (tz + 0.5) * tile_size_m
                        seed = stable_seed32(f"{lm_id}:bollard:{bollard_idx}")
                        bollard_idx += 1
                        gy = float(sample_ground_y(origin_easting + wx, origin_northing - wz))
                        by_tile.setdefault((tx, tz), []).append(
                            InstanceRecord(
                                x=wx - cx,
                                y=max(1.5, gy),
                                z=wz - cz,
                                yaw=yaw % TWO_PI,
                                scale=1.0,
                                type_id=PROP_TYPE_IDS["promenade_bollard"],
                                seed16=seed & 0xFFFF,
                            )
                        )
            elif lm_id == "worli-sea-face-sea-link-south":
                seawall_wkt = rec.get("promenade_seawall_epsg32643_wkt")
                if isinstance(seawall_wkt, str) and seawall_wkt.strip():
                    geom = shapely.wkt.loads(seawall_wkt)
                    lines = (
                        [geom]
                        if isinstance(geom, LineString)
                        else (list(geom.geoms) if isinstance(geom, MultiLineString) else [])
                    )
                    t_idx = 0
                    for line in lines:
                        for east, north, yaw in _sample_linestring_points(line, spacing_m=6.0):
                            wx, _, wz = utm_to_local(east, north, origin_easting, origin_northing)
                            tx, tz = world_to_tile(wx, wz, tile_size_m=tile_size_m)
                            cx = (tx + 0.5) * tile_size_m
                            cz = (tz + 0.5) * tile_size_m
                            seed = stable_seed32(f"{lm_id}:tetrapod:{t_idx}")
                            t_idx += 1
                            gy = float(sample_ground_y(east, north))
                            by_tile.setdefault((tx, tz), []).append(
                                InstanceRecord(
                                    x=wx - cx,
                                    y=max(0.25, min(gy, 1.8) - 0.35),
                                    z=wz - cz,
                                    yaw=yaw,
                                    scale=0.9 + ((seed % 20) / 100.0),
                                    type_id=PROP_TYPE_IDS["tetrapod"],
                                    seed16=seed & 0xFFFF,
                                )
                            )
            elif rec.get("x") is None and rec.get("lat") is not None and rec.get("lon") is not None:
                # Validate coordinates if only lat/lon provided
                to_utm.transform(float(rec["lon"]), float(rec["lat"]))

    # Traffic signal posts from roadgraph signals
    if roadgraph_data is not None:
        for sig in roadgraph_data.get("signals", []):
            wx = float(sig["x"])
            wz = float(sig["z"])
            tx, tz = world_to_tile(wx, wz, tile_size_m=tile_size_m)
            cx = (tx + 0.5) * tile_size_m
            cz = (tz + 0.5) * tile_size_m
            east = origin_easting + wx
            north = origin_northing - wz
            gy = float(sample_ground_y(east, north))
            seed = stable_seed32(str(sig.get("id") or f"sig:{wx:.2f}:{wz:.2f}"))
            by_tile.setdefault((tx, tz), []).append(
                InstanceRecord(
                    x=wx - cx,
                    y=gy,
                    z=wz - cz,
                    yaw=0.0,
                    scale=1.0,
                    type_id=PROP_TYPE_IDS["traffic_signal_post"],
                    seed16=seed & 0xFFFF,
                )
            )

    for recs in by_tile.values():
        recs.sort(key=lambda r: (round(r.x, 3), round(r.z, 3), r.type_id, r.seed16))
    return by_tile, warnings
