#!/usr/bin/env python3
"""Downloads the map from Overture Maps: buildings, roads, water, names. Each theme becomes one parquet file in the work folder."""

import os
import re
import urllib.request
from concurrent.futures import ThreadPoolExecutor
from urllib.parse import urlencode

import pyarrow as pa
import pyarrow.compute as pc
import pyarrow.dataset as ds
import pyarrow.parquet as pq
import shapely
from pyarrow import fs

from common import alone, grown, say

BUCKET = "overturemaps-us-west-2"
DROP = {"sources", "bbox", "theme", "type", "version"}
THEMES = [
    ("buildings", "building"),
    ("buildings", "building_part"),
    ("transportation", "segment"),
    ("base", "water"),
    ("base", "infrastructure"),
    ("base", "land_use"),
    ("divisions", "division_area"),
]
# Countries and territories that drive on the left, to check the setting against the map
LEFT = set(
    "AG AI AU BB BD BM BN BS BT BW CC CK CX CY DM FJ FK GB GD GG GY HK ID IE IM IN JE JM JP KE KI KN KY LC LK LS MO MS MT MU MV MW MY MZ "
    "NA NF NP NR NU NZ PG PK PN SB SC SG SH SR SZ TC TH TK TL TO TT TV TZ UG VC VG VI WS ZA ZM ZW".split()
)


def newest():
    url = f"https://{BUCKET}.s3.us-west-2.amazonaws.com/?" + urlencode({"list-type": 2, "delimiter": "/", "prefix": "release/"})
    with urllib.request.urlopen(url, timeout=40) as r:
        return sorted(re.findall(r"<Prefix>release/([^<]+)/</Prefix>", r.read().decode()))[-1]


def run(city):
    todo = [t for t in THEMES if not (city.work / f"{t[1]}.parquet").exists()]
    if not todo:
        return
    release = os.environ.get("OVERTURE_RELEASE") or newest()
    say("Overture release", release)
    s3 = fs.S3FileSystem(
        anonymous=True,
        region="us-west-2",
        proxy_options=os.environ.get("HTTPS_PROXY") or os.environ.get("https_proxy") or None,
        tls_ca_file_path=os.environ.get("AWS_CA_BUNDLE") or os.environ.get("SSL_CERT_FILE") or None,
    )
    side = lambda k: pc.field("bbox", k)
    for theme, kind in todo:
        w, s, e, n = city.degrees(city.sea if kind == "water" else grown(city.box, 300))
        inside = (side("xmin") < e) & (side("xmax") > w) & (side("ymin") < n) & (side("ymax") > s)
        if kind == "water":
            # everything near, only what is large far away
            W, S, E, N = city.degrees(city.wide)
            near = (side("xmin") < E) & (side("xmax") > W) & (side("ymin") < N) & (side("ymax") > S)
            inside &= near | (pc.subtract(side("xmax"), side("xmin")) > 0.02) | (pc.subtract(side("ymax"), side("ymin")) > 0.02)
        d = ds.dataset(f"{BUCKET}/release/{release}/theme={theme}/type={kind}/", filesystem=s3, format="parquet")
        columns = [c for c in d.schema.names if c not in DROP]

        def read(file):
            # each file as a set of its own: together they would keep gigabytes of tables of contents in memory
            return ds.dataset(file, schema=d.schema, filesystem=s3, format="parquet").to_table(columns=columns, filter=inside)

        with ThreadPoolExecutor(12) as ex:
            t = pa.concat_tables(ex.map(read, d.files))
        part = city.work / f"{kind}.part"
        pq.write_table(t, part)
        part.rename(city.work / f"{kind}.parquet")
        say(f"{kind}: {t.num_rows:,}, {(city.work / f'{kind}.parquet').stat().st_size / 1e6:.0f} MB")
        if kind == "division_area":
            middle = shapely.points(city.start["lon"], city.start["lat"])
            inside = shapely.contains(shapely.from_wkb(t["geometry"].to_numpy(zero_copy_only=False)), middle)
            here = {c for c, i in zip(t["country"].to_pylist(), inside) if i}
            hand = "left" if here & LEFT else "right"
            if here and hand != city.drive:
                say(f"Note: in {', '.join(here)} they drive on the {hand}. Run init.py again with --drive {hand}.")
        del t
        pa.default_memory_pool().release_unused()


if __name__ == "__main__":
    alone(run, __doc__)
