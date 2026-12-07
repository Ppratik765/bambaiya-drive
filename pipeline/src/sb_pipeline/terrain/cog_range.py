"""HTTP Range-based Cloud Optimized GeoTIFF (COG) window fetcher.

Uses ``requests`` (OpenSSL + ``REQUESTS_CA_BUNDLE``) so remote COGs can be
cropped over HTTPS without downloading multi-hundred-megabyte full tiles and
without relying on GDAL's Schannel ``/vsicurl/`` backend on Windows.
"""

from __future__ import annotations

import math
import struct
from pathlib import Path

import requests
from pyproj import Transformer

from sb_pipeline.contracts import BBox
from sb_pipeline.terrain.config import http_session

_TYPE_SIZES: dict[int, int] = {
    1: 1,  # BYTE
    2: 1,  # ASCII
    3: 2,  # SHORT
    4: 4,  # LONG
    5: 8,  # RATIONAL
    6: 1,  # SBYTE
    7: 1,  # UNDEFINED
    8: 2,  # SSHORT
    9: 4,  # SLONG
    10: 8,  # SRATIONAL
    11: 4,  # FLOAT
    12: 8,  # DOUBLE
    16: 8,  # LONG8 (BigTIFF)
    17: 8,  # SLONG8
    18: 8,  # IFD8
}

_TYPE_FMT: dict[int, str] = {
    3: "H",
    4: "I",
    12: "d",
    16: "Q",
}


def _extract_epsg_from_geokeys(geokeys: list[int]) -> int | None:
    """Extract ProjectedCSTypeGeoKey (3072) or GeographicTypeGeoKey (2048)."""
    if len(geokeys) < 4:
        return None
    n_keys = geokeys[3]
    projected: int | None = None
    geographic: int | None = None
    for idx in range(n_keys):
        base = 4 + idx * 4
        if base + 4 > len(geokeys):
            break
        key_id, location, count, val_offset = geokeys[base : base + 4]
        if location == 0 and count == 1:
            if key_id == 3072:
                projected = val_offset
            elif key_id == 2048:
                geographic = val_offset
    return projected or geographic


def fetch_cog_crop(
    url: str,
    bbox_wgs84: BBox,
    dest: Path,
    crs_epsg: int | None = None,
    session: requests.Session | None = None,
    pad_pixels: int = 4,
    timeout_s: float = 60.0,
) -> Path:
    """Download only the COG strips/tiles intersecting ``bbox_wgs84`` into a valid local GeoTIFF.

    The output file preserves the original TIFF header, GeoKeys, CRS, transform,
    dtype, compression, and predictor while packing only the blocks overlapping
    ``bbox_wgs84`` (setting non-overlapping block offsets/byte-counts to 0).
    """
    if dest.exists() and dest.stat().st_size > 0:
        return dest

    dest.parent.mkdir(parents=True, exist_ok=True)
    own_session = session is None
    sess = session or http_session()
    try:
        r0 = sess.get(url, headers={"Range": "bytes=0-65535"}, timeout=timeout_s)
        r0.raise_for_status()
        hdr = bytearray(r0.content)

        if len(hdr) < 16:
            raise ValueError(f"TIFF header too short ({len(hdr)} bytes) for {url}")

        endian = "<" if hdr[:2] == b"II" else ">" if hdr[:2] == b"MM" else ""
        if not endian:
            raise ValueError(f"Unrecognized TIFF byte order in {url}: {hdr[:2]!r}")

        magic = struct.unpack(endian + "H", hdr[2:4])[0]
        is_big = magic == 43
        if magic not in (42, 43):
            raise ValueError(f"Unsupported TIFF magic {magic} in {url}")

        if is_big:
            _, _, ifd_off = struct.unpack(endian + "HHQ", hdr[4:16])
            if len(hdr) < ifd_off + 8:
                r_ifd = sess.get(
                    url,
                    headers={"Range": f"bytes={len(hdr)}-{ifd_off + 4095}"},
                    timeout=timeout_s,
                )
                r_ifd.raise_for_status()
                hdr.extend(r_ifd.content)
            n_ent = struct.unpack(endian + "Q", hdr[ifd_off : ifd_off + 8])[0]
            ent_start, ent_size, inline_limit, off_fmt = ifd_off + 8, 20, 8, "Q"
        else:
            ifd_off = struct.unpack(endian + "I", hdr[4:8])[0]
            if len(hdr) < ifd_off + 2:
                r_ifd = sess.get(
                    url,
                    headers={"Range": f"bytes={len(hdr)}-{ifd_off + 4095}"},
                    timeout=timeout_s,
                )
                r_ifd.raise_for_status()
                hdr.extend(r_ifd.content)
            n_ent = struct.unpack(endian + "H", hdr[ifd_off : ifd_off + 2])[0]
            ent_start, ent_size, inline_limit, off_fmt = ifd_off + 2, 12, 4, "I"

        next_ifd_pos = ent_start + n_ent * ent_size
        max_end = next_ifd_pos + (8 if is_big else 4)
        if max_end > len(hdr):
            r_ent = sess.get(
                url,
                headers={"Range": f"bytes={len(hdr)}-{max_end + 4095}"},
                timeout=timeout_s,
            )
            r_ent.raise_for_status()
            hdr.extend(r_ent.content)

        entries: dict[int, tuple[int, int, bytes, int]] = {}
        for i in range(n_ent):
            p = ent_start + i * ent_size
            if is_big:
                tag, typ, cnt, val_raw = struct.unpack(endian + "HHQ8s", hdr[p : p + 20])
            else:
                tag, typ, cnt, val_u32 = struct.unpack(endian + "HHII", hdr[p : p + 12])
                val_raw = hdr[p + 8 : p + 12]
                _ = val_u32
            sz = _TYPE_SIZES[typ] * cnt
            if sz > inline_limit:
                off = struct.unpack(endian + off_fmt, val_raw)[0]
                max_end = max(max_end, off + sz)
            entries[tag] = (typ, cnt, val_raw, p)

        if max_end > len(hdr):
            r_tail = sess.get(
                url,
                headers={"Range": f"bytes={len(hdr)}-{max_end - 1}"},
                timeout=timeout_s,
            )
            r_tail.raise_for_status()
            hdr.extend(r_tail.content)

        def read_vals(tag: int) -> list[int | float]:
            typ, cnt, val_raw, _ = entries[tag]
            sz = _TYPE_SIZES[typ] * cnt
            fmt = endian + str(cnt) + _TYPE_FMT[typ]
            if sz <= inline_limit:
                return list(struct.unpack(fmt, val_raw[:sz]))
            off = struct.unpack(endian + off_fmt, val_raw)[0]
            return list(struct.unpack(fmt, hdr[off : off + sz]))

        img_w = int(read_vals(256)[0])
        img_h = int(read_vals(257)[0])
        pixel_scale = read_vals(33550)
        tiepoint = read_vals(33922)
        sx, sy = float(pixel_scale[0]), float(pixel_scale[1])
        ox = float(tiepoint[3]) - float(tiepoint[0]) * sx
        oy = float(tiepoint[4]) + float(tiepoint[1]) * sy

        resolved_epsg = crs_epsg
        if resolved_epsg is None and 34735 in entries:
            resolved_epsg = _extract_epsg_from_geokeys([int(v) for v in read_vals(34735)])
        if resolved_epsg is None:
            resolved_epsg = 4326

        if resolved_epsg == 4326:
            minx, miny, maxx, maxy = (
                bbox_wgs84.west,
                bbox_wgs84.south,
                bbox_wgs84.east,
                bbox_wgs84.north,
            )
        else:
            tr = Transformer.from_crs("EPSG:4326", f"EPSG:{resolved_epsg}", always_xy=True)
            xs, ys = tr.transform(
                [bbox_wgs84.west, bbox_wgs84.east, bbox_wgs84.west, bbox_wgs84.east],
                [bbox_wgs84.south, bbox_wgs84.south, bbox_wgs84.north, bbox_wgs84.north],
            )
            minx, maxx = min(xs), max(xs)
            miny, maxy = min(ys), max(ys)

        col0 = max(0, int(math.floor((minx - ox) / sx)) - pad_pixels)
        col1 = min(img_w - 1, int(math.ceil((maxx - ox) / sx)) + pad_pixels)
        row0 = max(0, int(math.floor((oy - maxy) / sy)) - pad_pixels)
        row1 = min(img_h - 1, int(math.ceil((oy - miny) / sy)) + pad_pixels)

        if 324 in entries:
            tw, th = int(read_vals(322)[0]), int(read_vals(323)[0])
            nx = math.ceil(img_w / tw)
            offsets = [int(v) for v in read_vals(324)]
            counts = [int(v) for v in read_vals(325)]
            off_tag, cnt_tag = 324, 325
            needed = [
                r * nx + c
                for r in range(row0 // th, row1 // th + 1)
                for c in range(col0 // tw, col1 // tw + 1)
            ]
        else:
            rps = int(read_vals(278)[0]) if 278 in entries else img_h
            offsets = [int(v) for v in read_vals(273)]
            counts = [int(v) for v in read_vals(279)]
            off_tag, cnt_tag = 273, 279
            needed = list(range(row0 // rps, row1 // rps + 1))

        spans = sorted(
            (offsets[idx], counts[idx], idx)
            for idx in needed
            if 0 <= idx < len(offsets) and counts[idx] > 0 and offsets[idx] > 0
        )

        groups: list[tuple[int, int, list[tuple[int, int, int]]]] = []
        for off, cnt, idx in spans:
            if (
                groups
                and off - (groups[-1][0] + groups[-1][1]) <= 65536
                and (off + cnt - groups[-1][0]) <= 8 * 1024 * 1024
            ):
                g_start, g_len, items = groups[-1]
                groups[-1] = (g_start, max(g_len, off + cnt - g_start), [*items, (off, cnt, idx)])
            else:
                groups.append((off, cnt, [(off, cnt, idx)]))

        new_offsets = [0] * len(offsets)
        new_counts = [0] * len(counts)
        payload = bytearray()
        base = len(hdr)
        for g_start, g_len, items in groups:
            rg = sess.get(
                url,
                headers={"Range": f"bytes={g_start}-{g_start + g_len - 1}"},
                timeout=timeout_s,
            )
            rg.raise_for_status()
            buf = rg.content
            for off, cnt, idx in items:
                rel = off - g_start
                new_offsets[idx] = base + len(payload)
                new_counts[idx] = cnt
                payload.extend(buf[rel : rel + cnt])

        def write_vals(tag: int, vals: list[int]) -> None:
            typ, cnt, _, p = entries[tag]
            sz = _TYPE_SIZES[typ] * cnt
            packed = struct.pack(endian + str(cnt) + _TYPE_FMT[typ], *vals)
            val_pos = p + (12 if is_big else 8)
            if sz <= inline_limit:
                hdr[val_pos : val_pos + sz] = packed
            else:
                off = struct.unpack(endian + off_fmt, hdr[val_pos : val_pos + inline_limit])[0]
                hdr[off : off + len(packed)] = packed

        write_vals(off_tag, new_offsets)
        write_vals(cnt_tag, new_counts)
        hdr[next_ifd_pos : next_ifd_pos + (8 if is_big else 4)] = b"\x00" * (8 if is_big else 4)

        tmp = dest.with_suffix(dest.suffix + ".part")
        try:
            with tmp.open("wb") as fh:
                fh.write(hdr)
                fh.write(payload)
            tmp.replace(dest)
        finally:
            if tmp.exists():
                tmp.unlink(missing_ok=True)
    finally:
        if own_session:
            sess.close()

    return dest
