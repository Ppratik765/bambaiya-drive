# Tile & Binary Asset Conventions

**Status:** Frozen at M0. Changes require an ADR in `docs/decisions/`.

---

## 1. Local Coordinate Frame & Tile Addressing

- **Pipeline CRS:** `EPSG:32643` (WGS 84 / UTM Zone 43N), units in metres.
- **Runtime Local Frame:** Origin at `city.origin` (`lat`, `lon` converted to UTM `(origin_easting, origin_northing)`):
  - `+x` = East (`easting - origin_easting`)
  - `+y` = Up (elevation in metres above sea level / datum)
  - `+z` = South (`-(northing - origin_northing)`), so **North is `-z`**.
- **Tile Grid (`tile_size_m = 256`):**
  - Tile address `(tx, tz)` is computed by `tx = floor(x / 256)`, `tz = floor(z / 256)`.
  - Tile `(tx, tz)` spans local bounds `[tx * 256, (tx + 1) * 256)` on `x` and `[tz * 256, (tz + 1) * 256)` on `z`.
  - Vertex positions inside a tile's glTF meshes are stored **tile-local** relative to the tile centre `(cx, 0, cz)` where `cx = (tx + 0.5) * 256` and `cz = (tz + 0.5) * 256`. This preserves single-precision float accuracy and simplifies floating-origin shifting.

---

## 2. Directory & File Naming

Relative to the baked world root (e.g. `world/` or `world-fixture/`):

```text
manifest.json
tiles/
  t_{tx}_{tz}/
    l0_terrain.glb
    l0_buildings.glb
    l0_roads.glb
    l0_water.glb
    l0_collider.glb
    l1_terrain.glb
    l1_buildings.glb
    l1_roads.glb
    l2_buildings.glb
    trees.bin
    lamps.bin
    props.bin
    roadgraph.json
    macrocolor.ktx2
```

- Negative tile indices keep the minus sign literally, e.g. `tiles/t_-3_4/l0_buildings.glb`.
- Empty layers in a tile are omitted from the directory and from `manifest.json`.
- Geometry `.glb` files use binary glTF 2.0 with `EXT_meshopt_compression` (or `meshopt` quantization) and textures use KTX2 (`BasisU`).

---

## 3. LOD Naming & Distance Bands

| LOD | Suffix | Default Distance Band | Hysteresis | Contents |
|---|---|---|---|---|
| LOD0 | `l0` | `0 .. 400 m` | `40 m` | Full tile terrain (10 m + skirts), merged archetype buildings, road ribbons + sidewalks + crosswalks, water, colliders, instances (`trees.bin`, `lamps.bin`, `props.bin`) |
| LOD1 | `l1` | `400 .. 1200 m` | `40 m` | Simplified terrain, merged simplified building shells, arterial roads only |
| LOD2 | `l2` | `> 1200 m` | `40 m` | Low-poly block silhouettes for skyline & Marine Drive horizon |

Actual thresholds are read at runtime from `manifest.json` `lod_thresholds` (`lod0_max_m`, `lod1_max_m`, `lod2_max_m`, `hysteresis_m`).

---

## 4. glTF Node Naming, Material Slots & Custom Vertex Attributes

### Node Names

| Layer | glTF Node Name Pattern | Notes |
|---|---|---|
| Terrain | `terrain_t_{tx}_{tz}` | Heightfield mesh with boundary skirts (`-4 m`) to hide seams |
| Buildings | `buildings_{material_group}_t_{tx}_{tz}` | One merged mesh per material group per tile; **never** one node/draw-call per building |
| Roads | `roads_{surface}_t_{tx}_{tz}` | `surface` in `{asphalt, concrete, crosswalk, sidewalk, bridge_deck, bridge_pier}` |
| Rail | `rail_t_{tx}_{tz}` | Track bed and viaduct piers |
| Water | `water_t_{tx}_{tz}` | Arabian Sea / harbour / lakes |
| Colliders | `collider_buildings_t_{tx}_{tz}`, `collider_ground_t_{tx}_{tz}` | Simplified static shapes for Rapier |

### Node `extras`

Every top-level layer node in a tile `.glb` MUST include `extras`:

```json
{
  "tx": -1,
  "tz": 2,
  "lod": "l0",
  "layer": "buildings",
  "content_hash": "sha256-prefix-or-manifest-hash"
}
```

### Material Slot Names

- `mat_terrain_macro` — terrain ground + Sentinel-2 `macrocolor.ktx2` + detail noise
- `mat_building_facade` — procedural shader windows, archetype palette, night emissive, wetness
- `mat_building_roof` — flat, gabled/hipped, blue tarp, corrugated metal, heritage dome
- `mat_road_asphalt`, `mat_road_concrete`, `mat_road_sidewalk`, `mat_road_marking`
- `mat_water_sea` — animated normals, shoreline foam, sky reflection

### Custom Vertex Attributes (Buildings)

All merged building primitives carry these float32/normalized attributes alongside `POSITION`, `NORMAL`, `TEXCOORD_0`:

| Attribute Name | Type | Description |
|---|---|---|
| `_ARCHETYPE_ID` | `FLOAT` (scalar) | Integer encoded as float (`0..9`): `0=art_deco`, `1=victorian_gothic`, `2=chawl`, `3=midrise_concrete`, `4=highrise_glass`, `5=informal`, `6=industrial`, `7=heritage_landmark`, `8=religious`, `9=generic` |
| `_ROOF_ID` | `FLOAT` (scalar) | Integer encoded as float (`0..5`): `0=flat`, `1=gabled`, `2=hipped`, `3=tarp`, `4=corrugated`, `5=dome` |
| `_BUILDING_HEIGHT` | `FLOAT` (scalar) | Total building height in metres (used for UV/floor-count scaling in fragment shader) |
| `_BUILDING_SEED` | `FLOAT` (scalar) | Normalized deterministic seed in `[0, 1]` derived from `seed / 4294967295.0` |

---

## 5. Instance `.bin` Layout (`trees.bin`, `lamps.bin`, `props.bin`)

All multi-byte fields are **little-endian**.

### Header (16 bytes)

| Offset | Size | Type | Field | Value / Notes |
|---|---|---|---|---|
| `0` | `4` | `char[4]` | `magic` | ASCII `"BDIN"` (`0x4E494442` LE) |
| `4` | `2` | `uint16` | `version` | `1` |
| `6` | `2` | `uint16` | `stride` | `24` (bytes per instance record) |
| `8` | `4` | `uint32` | `count` | Number of instance records following the header |
| `12` | `4` | `uint32` | `flags` | `0` (reserved; `bit 0` = tile-local coordinates when set, default `0` = tile-local) |

### Record (24 bytes each, `count` records starting at byte offset 16)

| Offset | Size | Type | Field | Description |
|---|---|---|---|---|
| `0` | `4` | `float32` | `x` | Tile-local X position in metres (`[-128, +128)`) |
| `4` | `4` | `float32` | `y` | Elevation in metres (`+y` up) |
| `8` | `4` | `float32` | `z` | Tile-local Z position in metres (`[-128, +128)`) |
| `12` | `4` | `float32` | `yaw` | Rotation around `+y` in radians (`[0, 2*pi)`) |
| `16` | `4` | `float32` | `scale` | Uniform scale factor (`1.0` = nominal height) |
| `20` | `2` | `uint16` | `type` | Asset variant ID (see tables below) |
| `22` | `2` | `uint16` | `seed16` | Deterministic variation bits (`seed & 0xFFFF`) |

Total file size MUST equal `16 + count * 24` bytes.

### `type` ID Tables

- **`trees.bin`:** `0=palm`, `1=rain_tree`, `2=gulmohar`, `3=banyan`, `4=mangrove`, `5=generic_broadleaf`
- **`lamps.bin`:** `0=marine_drive`, `1=arterial_twin`, `2=street_single`, `3=heritage`, `4=high_mast`
- **`props.bin`:** `0=best_bus_stop`, `1=chai_stall`, `2=tetrapod`, `3=hoarding_small`, `4=parked_scooter`, `5=traffic_signal_post`
