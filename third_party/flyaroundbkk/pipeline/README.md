# Building another city

The pipeline turns open map data into the files in `data/`. It needs a place on the map and nothing else: no account, no key.

```bash
pip install -r pipeline/requirements.txt          # Python 3.12 or newer
python pipeline/init.py "Miami" --lat 25.77 --lon -80.19 --size 10 --time-zone America/New_York
python pipeline/build.py --replace                # --replace: Bangkok's files in data/ make way
npm start                                         # and fly
```

`init.py` writes the settings, `.work/miami/city.json` for the pipeline and `js/city.js` for the page; the `js/city.js` that was there is kept
in `.work/`. Add `--drive left` where they drive on the left (the first step tells you if you got it wrong). `build.py` runs the steps below,
leaves out what is done, and can be stopped and started again at any time. To look at a city without touching Bangkok's:

```bash
python pipeline/init.py "Miami" --lat 25.77 --lon -80.19 --js /tmp/miami/city.js
python pipeline/build.py --out /tmp/miami/data
```

## Steps

Each is also a program of its own: `python pipeline/roads.py`. `build.py --from roads` does that step and all after it again.

| step | what it does | from |
| --- | --- | --- |
| `fetch.py` | buildings, roads, water, stops, parks and districts of the area, as parquet | Overture Maps |
| `water.py` | one outline of all water, its triangles, the course of the largest river | Overture |
| `satellite.py` | a cloudless picture at 10 m, 20 km beyond the map on every side; colours of roofs, greenery | Sentinel-2 |
| `heights.py` | heights measured from space, where they exist | Open Buildings 2.5D |
| `buildings.py` | a box or an outline for every building, with height, kind and colour | the steps before |
| `roads.py` | centre lines with width and class; heights of bridges and viaducts | Overture |
| `trees.py` | single trees with their height | Meta / WRI canopy map, Sentinel-2 |
| `places.py` | names to search for | Overture |
| `photos.py` | optional: sharp photographs of the ground (`build.py --photos`) | Maxar Open Data |
| `export.py` | packs it all into tiles of 5 km | |

The height of a building comes from the first of these that knows it: the map itself, the number of floors, the measurement from space, the
buildings of the same size around it, a guess from use and footprint. The step says how many of each there were. Many cities in North
America have mapped heights for nearly every house, in Europe it varies; Africa, South and South-East Asia and Latin America are covered from space. Where a
city has neither, most of it is a guess and the skyline will be wrong.

To find a place by its name, with its outline, height and position in the city's own metres: `python pipeline/lookup.py "erasmus"`.

`FORMAT.md` describes the finished files. Everything about looks beyond that (landmarks, a tour, parks, taxis) goes into `js/city.js` by hand.

## Time and room

Measured on a machine with 4 processors and a fast line:

| city | buildings | time | downloads and work files | result |
| --- | --- | --- | --- | --- |
| Miami, 10 x 10 km | 36,000 | under 2 minutes | 160 MB | 6 MB |
| Rotterdam, 10 x 10 km | 109,000 | 4 minutes | 230 MB | 8 MB |
| Bangkok's north, 5 x 5 km | 47,000 | 2.5 minutes | 110 MB | 7 MB |
| the same with photographs, 16 cells | 47,000 | 4.5 minutes more | 110 MB | 18 MB |

Memory: 3 GB for Miami. Larger maps take proportionally more; 25 km across has not been tried with this version.

## Photographs

Sharp pictures of the ground that may be used freely are rare. Maxar releases some after disasters, and those are what `photos.py` finds:

```bash
python pipeline/photos.py --list                          # what there is of this city: date, sharpness, angle, clouds
python pipeline/photos.py --use 10400100A39C6A00          # or build.py --photos for the clearest four
python pipeline/build.py --from export
```

Look at the date: a picture from after the disaster shows the damage. Prefer one from before it, taken from nearly overhead. The licence is
CC BY-NC 4.0: no commercial use, and `js/city.js` must name the source, so add to `credits`: "Sharp imagery: Maxar Open Data Program (CC BY-NC
4.0, non-commercial use only)". Do not take pictures from commercial web maps: their terms forbid it.

If you have aerial photographs of your own (many cities publish theirs), write them as `data/p{column}_{row}.webp`, 2048 x 2048 pixels for each
cell of 1250 m, north up, column 0 and row 0 in the south-west corner of the map, and run the last step again.

## Sources and licences

- [Overture Maps](https://overturemaps.org): buildings, transportation, base and divisions are under the ODbL because they hold OpenStreetMap
  data. Credit "© OpenStreetMap contributors, Overture Maps Foundation".
- [Open Buildings 2.5D Temporal](https://sites.research.google/gr/open-buildings/temporal/) by Google: CC BY 4.0. Add it to `credits` if `heights.py` found any.
- [Sentinel-2](https://registry.opendata.aws/sentinel-2-l2a-cogs/): free to use, with "contains modified Copernicus Sentinel data".
- [Canopy height](https://registry.opendata.aws/dataforgood-fb-forests/) by Meta and the World Resources Institute: CC BY 4.0.
- [Maxar Open Data](https://registry.opendata.aws/maxar-open-data/): CC BY-NC 4.0.

`init.py` writes the credits for the sources that are always used.

## Known limits

- **The ground is flat.** There are no hills: choose a flat city. San Francisco or Rio will look wrong.
- Fronts are generated from a building's size, use and height. They are not what stands there, and their styles were drawn for Bangkok.
- Bridges are as high as their level on the map suggests: 7.6 m for the first. High bridges over shipping come out too low.
- No tunnels, no metro below ground, no trams.
- The map must lie within one UTM zone (or a little beyond its edge).
- Water is flat and at street level, canals under 9 m wide have a usual width.
- The first run asks for the newest Overture release. Set `OVERTURE_RELEASE=2026-12-16.0` to stay with one.

Behind a proxy the usual variables are honoured: `HTTPS_PROXY`, `SSL_CERT_FILE`, `CURL_CA_BUNDLE`.
