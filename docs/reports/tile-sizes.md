# Mumbai v1 Tile Sizes & Bake Report

- **City / CRS:** `mumbai` / `EPSG:32643` (`traffic_side: left`)
- **Tile grid:** `1456` non-empty tiles (`tx=-13..12`, `tz=-28..27`, `tile_size_m=256`)
- **Total baked world size (compressed):** `146.14 MB` (`153,237,394` bytes)
- **Manifest `content_hash`:** `5b43c781c37a77ed`
- **Start-view ring around Gateway of India (`t_1_14`, +/-3 tiles, 49 tiles):** `5.36 MB` (`5,619,430` bytes) vs `<= 25 MB` budget -> **PASS**
- **DEM range (raw -> clamped):** `-15.667..72.75 m` -> `0.0..72.75 m`
- **Road-snap max residual error:** `1.8202 m`
- **Peak bake RAM:** `807.75 MB`

## Size by LOD

| LOD | Tiles with payload | Total MB | Total bytes |
|---|---:|---:|---:|
| `l0` | 1456 | 91.53 | 95,980,814 |
| `l1` | 975 | 31.35 | 32,869,672 |
| `l2` | 835 | 23.26 | 24,386,908 |

## Size by Layer / Kind

| LOD:Kind | File count | Total MB | Total bytes |
|---|---:|---:|---:|
| `l0:buildings_glb` | 835 | 28.20 | 29,571,936 |
| `l0:collider_glb` | 975 | 11.81 | 12,385,076 |
| `l0:lamps_bin` | 145 | 0.04 | 44,128 |
| `l0:macrocolor_ktx2` | 975 | 0.21 | 222,404 |
| `l0:props_bin` | 194 | 0.04 | 42,152 |
| `l0:roadgraph_json` | 860 | 20.39 | 21,383,238 |
| `l0:roads_glb` | 869 | 16.78 | 17,590,848 |
| `l0:terrain_glb` | 975 | 10.79 | 11,315,932 |
| `l0:trees_bin` | 816 | 1.40 | 1,471,752 |
| `l0:water_glb` | 839 | 1.86 | 1,953,348 |
| `l1:buildings_glb` | 835 | 25.88 | 27,137,000 |
| `l1:roads_glb` | 523 | 2.21 | 2,318,352 |
| `l1:terrain_glb` | 975 | 3.26 | 3,414,320 |
| `l2:buildings_glb` | 835 | 23.26 | 24,386,908 |

## Top-10 Largest Tiles

| Rank | Tile | Total KB | LOD0 KB | LOD1 KB | LOD2 KB |
|---:|---|---:|---:|---:|---:|
| 1 | `t_-5_-28` | 766.9 | 384.2 | 197.4 | 185.2 |
| 2 | `t_-4_-28` | 743.6 | 352.9 | 192.7 | 197.9 |
| 3 | `t_-4_-27` | 621.0 | 348.2 | 139.4 | 133.5 |
| 4 | `t_-1_17` | 547.8 | 251.2 | 151.2 | 145.5 |
| 5 | `t_-6_-28` | 490.8 | 244.0 | 124.3 | 122.5 |
| 6 | `t_-6_-20` | 473.4 | 240.2 | 128.3 | 104.9 |
| 7 | `t_-7_18` | 454.8 | 204.8 | 127.4 | 122.6 |
| 8 | `t_-6_18` | 450.4 | 223.4 | 117.4 | 109.6 |
| 9 | `t_-5_-17` | 449.3 | 204.3 | 129.1 | 115.8 |
| 10 | `t_-1_-1` | 423.9 | 221.2 | 106.8 | 95.9 |

## Bake Warnings (Unresolved Landmarks)

- None (0 unresolved landmark anchor warnings).
