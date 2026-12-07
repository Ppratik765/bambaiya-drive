"""OSM acquisition and streaming bbox clipping via Geofabrik PBF + pyosmium."""

from __future__ import annotations

from pathlib import Path

import osmium
import requests

from sb_pipeline.contracts import BBox

GEOFABRIK_VERSION = "261206"
GEOFABRIK_FILENAME = f"western-zone-{GEOFABRIK_VERSION}.osm.pbf"
GEOFABRIK_URL = f"https://download.geofabrik.de/asia/india/western-zone/{GEOFABRIK_FILENAME}"
MIN_EXPECTED_BYTES = 100_000_000
USER_AGENT = "BambaiyaDrivePipeline/0.1 (open-data pipeline; contact=dev@bambaiyadrive.local)"

_INTERESTING_NODE_HIGHWAYS = frozenset({"traffic_signals", "crossing", "street_lamp"})


def ensure_western_zone_pbf(raw_osm_dir: Path, url: str = GEOFABRIK_URL) -> Path:
    """Ensure the pinned Geofabrik western-zone ``.osm.pbf`` is cached locally."""
    raw_osm_dir.mkdir(parents=True, exist_ok=True)
    target = raw_osm_dir / GEOFABRIK_FILENAME
    if target.is_file() and target.stat().st_size >= MIN_EXPECTED_BYTES:
        return target

    tmp_path = raw_osm_dir / f"{GEOFABRIK_FILENAME}.tmp"
    with requests.get(
        url,
        stream=True,
        timeout=60,
        headers={"User-Agent": USER_AGENT},
    ) as resp:
        resp.raise_for_status()
        with tmp_path.open("wb") as fh:
            for chunk in resp.iter_content(chunk_size=1024 * 1024):
                if chunk:
                    fh.write(chunk)
    tmp_path.replace(target)
    return target


def clip_pbf_to_bbox(src_pbf: Path, dst_pbf: Path, bbox: BBox) -> Path:
    """Stream-clip ``src_pbf`` using C++ pyosmium filters to keep memory and runtime low."""
    dst_pbf.parent.mkdir(parents=True, exist_ok=True)
    keep = osmium.IdTracker()

    south, north, west, east = bbox.south, bbox.north, bbox.west, bbox.east

    # 1. C++-filtered node pass: only nodes carrying 'highway' or 'crossing' tags reach Python.
    node_proc = (
        osmium.FileProcessor(str(src_pbf))
        .with_filter(osmium.filter.EntityFilter(osmium.osm.NODE))
        .with_filter(osmium.filter.KeyFilter("highway", "crossing"))
    )
    for n in node_proc:
        loc = n.location
        if not loc.valid():
            continue
        if south <= loc.lat <= north and west <= loc.lon <= east:
            tags = n.tags
            if tags.get("highway") in _INTERESTING_NODE_HIGHWAYS or "crossing" in tags:
                keep.add_node(n.id)

    # 2. C++-cached node locations + KeyFilter('highway', 'railway') on ways only.
    way_proc = (
        osmium.FileProcessor(str(src_pbf))
        .with_locations("flex_mem")
        .with_filter(osmium.filter.EntityFilter(osmium.osm.WAY))
        .with_filter(osmium.filter.KeyFilter("highway", "railway"))
    )
    is_large_extract = src_pbf.stat().st_size > 50_000_000
    for w in way_proc:
        nodes = w.nodes
        n_nodes = len(nodes)
        if n_nodes < 2:
            continue
        if is_large_extract and n_nodes > 5:
            step = max(1, (n_nodes - 1) // 4)
            sample_indices = range(0, n_nodes, step)
            candidates = [nodes[i] for i in sample_indices]
            if (n_nodes - 1) not in sample_indices:
                candidates.append(nodes[-1])
        else:
            candidates = list(nodes)

        in_bbox = False
        for nd in candidates:
            loc = nd.location
            if loc.valid() and south <= loc.lat <= north and west <= loc.lon <= east:
                in_bbox = True
                break
        if in_bbox:
            keep.add_way(w.id)
            keep.add_references(w)

    # 3. C++-filtered turn-restriction relations referencing kept ways/nodes.
    rel_proc = (
        osmium.FileProcessor(str(src_pbf))
        .with_filter(osmium.filter.EntityFilter(osmium.osm.RELATION))
        .with_filter(osmium.filter.TagFilter(("type", "restriction")))
    )
    for r in rel_proc:
        if keep.contains_any_references(r):
            keep.add_relation(r.id)

    # 4. Stream matching objects in C++ id_filter into SimpleWriter.
    tmp_dst = dst_pbf.with_name(f"tmp-{dst_pbf.name}")
    if tmp_dst.exists():
        tmp_dst.unlink()
    writer = osmium.SimpleWriter(str(tmp_dst))
    try:
        for obj in osmium.FileProcessor(str(src_pbf)).with_filter(keep.id_filter()):
            writer.add(obj)
    finally:
        writer.close()

    tmp_dst.replace(dst_pbf)
    return dst_pbf


def obtain_osm_extract(raw_osm_dir: Path, bbox: BBox, *, tag: str) -> Path:
    """Return a cached bbox-clipped ``.osm.pbf`` for ``tag`` (e.g. ``smoke`` or ``v1``)."""
    clipped = raw_osm_dir / f"mumbai-{tag}-{GEOFABRIK_VERSION}.osm.pbf"
    if clipped.is_file() and clipped.stat().st_size > 0:
        return clipped
    full_pbf = ensure_western_zone_pbf(raw_osm_dir)
    return clip_pbf_to_bbox(full_pbf, clipped, bbox)
