# What the pipeline writes and what the engine reads

Everything is in metres from the `origin` in `js/city.js` (UTM), x to the east and y to the north; in three.js z = -y.

## js/city.js, written by `pipeline/init.py`

```js
export const CITY = {
  "id": "miami", "name": "Miami", "title": "Miami in 3D",
  "utm": 17, "south": false,
  "origin": [581000, 2850500],
  "grid": { "x": -5000, "y": -5000, "nx": 2, "ny": 2 },   // files of 5 km = 4 x 4 cells of 1250 m
  "start": { "lat": 25.77, "lon": -80.19, "at": [222, -37], "d": 2600, "yaw": 0.35, "pit": 0.34 },  // at: the same point in metres
  "drive": "right",                                        // side of the road, "left" or "right"
  "ground": [                                              // where the two satellite pictures lie:
    [-25000, -25000, 50000, 50000],                        //   g0: west edge x, north edge z, width, depth
    [-8000, -8000, 16000, 16000]                           //   g1: the same, drawn on top of g0
  ],
  "extras": null,
  "credit": "© OpenStreetMap contributors, ...",                // the line in the corner
  "credits": ["Buildings, roads, water and places: Overture Maps Foundation, OpenStreetMap contributors", "..."],
  "timeZone": "America/New_York"                           // only with --time-zone
};
```

Everything else in the settings of Bangkok (`js/city.js` in the repository) may be added by hand: landmarks, a tour, parks, taxis.

## Files always written to data/

| file | what it is |
| --- | --- |
| `index.json` | `files` (the `t` tiles that exist: empty ones are left out), `gx`, `gy`, `s` = 1250, `photo` and `syn` (empty lists without photographs), and three keys Bangkok's file does not have: `city` (the id), `wet` and `water` |
| `t{x}_{y}.png` | buildings, roads and trees of one 5 km square |
| `sky.png` | tall buildings of the whole city. May hold no buildings at all: every array has length 0 |
| `major.png` | main roads and rail of the whole city |
| `water.png`, `watercut.png` | outlines of the water and their triangles. Both exist even in a dry city, with no shapes in them |
| `river.json` | course of the main river, `[[x, y, half width], ...]`. **`[]` when there is no river**: no boats, no quay |
| `places.json` | `[name, local name, x, y, viewing distance, kind]`, kind one of `b t s p d` |
| `g0.webp`, `g0s.webp`, `g1.webp`, `g1s.webp` | satellite pictures of the ground; the `s` ones are small. Their pixel sizes differ from city to city and need not be square |
| `trees2.webp` | leaves, the same for every city (made by `tools/leaves.py`). Copied from the repository's data/ when missing |

`wet` in index.json lists the 600 m squares with wide water in them, as strings `"kx,kz"` with `kx = Math.round(x / 600)` and
`kz = Math.round(z / 600)`: the keys of the set `wet` in `js/engine.js`. It includes the sea, bays and lakes, which `river.json` does not.
`water` is the usual colour of that water from space, `[red, green, blue]` from 0 to 255 on screen; it is missing in a dry city. The engine may
use it to tint the water, which is a brown river's otherwise.

## Only with photographs (`pipeline/photos.py`)

| file | what it is |
| --- | --- |
| `p{x}_{y}.webp` | sharp photograph of one 1250 m cell, 2048 px, north up. Listed in `index.photo` as `"x_y"` |
| `o{x}_{y}.webp` | overview of one 5 km square, 2048 px. Listed in `index.photo` as `"ox_y"` |

Without them `index.photo` is `[]` and the ground is `g0`/`g1` everywhere.

## Never written: the engine must do without

`temples.json`, `hero.json`, `hero-ground.json`, `s*.webp`, `q*.webp` (and `syn`, `quad` in index.json).

## Layout of the PNG tables

8-bit grey PNGs 4096 px wide, used as compressed containers: see `js/data.js`. Header length (u32), JSON header, then the arrays; 16-bit
arrays are stored as all low bytes, then all high bytes. `c` in the header of a `t` tile holds eight counts for each of the 16 cells:
tall, middle and small boxes, polygons, polygon points, roads, road points, trees.

- boxes `bx by` (0 to 65535 across the cell) `bl bw` (1/50 m) `ba` (0 to 65535 = 0 to pi) `bh` (1/20 m) `bb` foot (1/4 m) `bk` kind `bc` colour 565
- polygons `pr` rings, `pn` points of each ring, `px py` (1/20 m from the middle of the cell), `ph` (1/20 m) `pk` `pc`
- roads `rn` points, `rc` class, `rf` flags (1 link, 2 one-way, 4 has heights) `rw` (1/10 m) `rx ry` (1/10 m from the middle) `rh` (1/4 m)
- trees `tx ty` (0 to 65535 across the cell) `th` (1/7 m)

Kinds of building: 0 row house, 1 house with a pitched roof, 2 plain low building, 3 flats, 4 offices, 5 hall, 6 large and broad, 7 temple
(Bangkok only), 8 shed or roof. Classes of road: 0 motorway, 1 trunk, 2 primary, 3 secondary, 4 tertiary, 5 residential, 6 service,
8 railway, 9 metro and light rail, 10 monorail.
