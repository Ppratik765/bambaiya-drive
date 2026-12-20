# Mumbai v1 Tile Sizes & Bake Report

- **City / CRS:** `mumbai` / `EPSG:32643` (`traffic_side: left`)
- **Tile grid:** `1456` non-empty tiles (`tx=-13..12`, `tz=-28..27`, `tile_size_m=256`)
- **Total baked world size (compressed):** `143.97 MB` (`150,958,666` bytes)
- **Manifest `content_hash`:** `0ab4730b71861b3e`
- **Start-view ring around Gateway of India (`t_1_14`, +/-3 tiles, 49 tiles):** `5.22 MB` (`5,478,468` bytes) vs `<= 25 MB` budget -> **PASS**
- **DEM range (raw -> clamped):** `-15.667..72.75 m` -> `-1.5..72.75 m`
- **Road-snap max residual error:** `1.6049 m`
- **Peak bake RAM:** `575.62 MB`

## Size by LOD

| LOD | Tiles with payload | Total MB | Total bytes |
|---|---:|---:|---:|
| `l0` | 1456 | 90.12 | 94,493,290 |
| `l1` | 887 | 30.77 | 32,266,988 |
| `l2` | 835 | 23.08 | 24,198,388 |

## Size by Layer / Kind

| LOD:Kind | File count | Total MB | Total bytes |
|---|---:|---:|---:|
| `l0:buildings_glb` | 835 | 28.66 | 30,047,224 |
| `l0:collider_glb` | 975 | 11.74 | 12,311,616 |
| `l0:lamps_bin` | 144 | 0.04 | 43,200 |
| `l0:macrocolor_ktx2` | 881 | 0.20 | 214,792 |
| `l0:props_bin` | 194 | 0.04 | 42,152 |
| `l0:roadgraph_json` | 860 | 20.39 | 21,383,238 |
| `l0:roads_glb` | 869 | 16.78 | 17,591,828 |
| `l0:terrain_glb` | 881 | 9.22 | 9,667,172 |
| `l0:trees_bin` | 815 | 1.18 | 1,238,720 |
| `l0:water_glb` | 839 | 1.86 | 1,953,348 |
| `l1:buildings_glb` | 835 | 25.69 | 26,940,724 |
| `l1:roads_glb` | 523 | 2.21 | 2,318,392 |
| `l1:terrain_glb` | 880 | 2.87 | 3,007,872 |
| `l2:buildings_glb` | 835 | 23.08 | 24,198,388 |

## Top-10 Largest Tiles

| Rank | Tile | Total KB | LOD0 KB | LOD1 KB | LOD2 KB |
|---:|---|---:|---:|---:|---:|
| 1 | `t_-5_-28` | 742.6 | 376.4 | 189.0 | 177.2 |
| 2 | `t_-4_-28` | 736.2 | 347.7 | 191.3 | 197.1 |
| 3 | `t_-4_-27` | 619.3 | 348.9 | 138.2 | 132.2 |
| 4 | `t_-1_17` | 542.7 | 249.2 | 149.6 | 143.9 |
| 5 | `t_-6_-20` | 473.2 | 240.1 | 128.1 | 104.9 |
| 6 | `t_-6_-28` | 463.5 | 230.7 | 117.2 | 115.5 |
| 7 | `t_-7_18` | 454.1 | 204.2 | 127.3 | 122.6 |
| 8 | `t_-6_18` | 452.4 | 225.9 | 117.1 | 109.4 |
| 9 | `t_-5_-17` | 449.3 | 204.3 | 129.1 | 115.8 |
| 10 | `t_-1_-1` | 422.5 | 221.3 | 105.8 | 95.4 |

## Bake Warnings (Unresolved Landmarks)

- None (0 unresolved landmark anchor warnings).
