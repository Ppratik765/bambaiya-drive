# Licences of the data

The code is MIT (`LICENSE`). The files in `data/`, and pictures and films made from them (`load.jpg`, `load.mp4`, `docs/`), are made from
sources with terms of their own. The strictest one decides:
**Bangkok's ground pictures may not be used commercially.**

| files in `data/` | made from | licence |
| --- | --- | --- |
| `p*.webp`, `o*.webp`, `s*.webp`, `q*.webp`, `g*.webp`: the ground | Maxar Open Data Program, 2025, and modified Copernicus Sentinel-2 data, 2026. The `s` and `q` tiles are no photographs: they borrow texture from the Maxar pictures | [CC BY-NC 4.0](https://creativecommons.org/licenses/by-nc/4.0/), non-commercial |
| `t*.png`, `hero*.json`, `temples.json`, `places.json`, `river.json`, `major.png`, `water.png`, `watercut.png`, `sky.png`: buildings, roads, water, places | [Overture Maps](https://overturemaps.org), © OpenStreetMap contributors, with footprints by Google and Microsoft | [ODbL 1.0](https://opendatacommons.org/licenses/odbl/1-0/) |
| building heights inside `t*.png` | Google Open Buildings 2.5D Temporal | [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/) |
| tree heights inside `t*.png` | Canopy height map by Meta and the World Resources Institute | [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/) |
| `trees2.webp`: leaves | drawn by `tools/leaves.py` | MIT, like the code |

Want to use it commercially? Leave the Maxar pictures out: build a city with `pipeline/`, which only uses them when asked to (`--photos`).

Keep the credits on the page (`credit` and `credits` in `js/city.js`) when you publish a city: every licence above asks for it.

`lib/three.module.min.js` is [three.js](https://threejs.org) (MIT) and `lib/earcut.js` is [earcut](https://github.com/mapbox/earcut) (ISC).
