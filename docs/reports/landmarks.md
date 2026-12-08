# Mumbai v1 Landmark Resolution Report (M1.5)

- **City:** `mumbai` (`EPSG:32643`)
- **Resolved offline:** `14/14` anchors
- **Passing all `expect` checks:** `14/14` anchors
- **Network calls:** `0` (strictly offline using local processed layers + `cities/mumbai/landmark_anchors.yaml`)

## Summary Table

| ID | Kind | Imp | Method | Snap Dist | Geometry Metric | Checks | Overlay PNG |
|---|---|---|---|---|---|---|---|
| `gateway-of-india` | `building` | 10 | `anchor_buildings_name` | 0.0 m | bldg `a95c538d-291…` | PASS (2) | `data/reports/landmarks/gateway-of-india.png` |
| `taj-mahal-palace` | `building` | 10 | `anchor_buildings_name` | 0.0 m | bldg `95a05d15-43e…` | PASS (2) | `data/reports/landmarks/taj-mahal-palace.png` |
| `csmt` | `building` | 10 | `anchor_buildings_name` | 54.7 m | bldg `ad731946-3d5…` | PASS (2) | `data/reports/landmarks/csmt.png` |
| `rajabai-clock-tower` | `building` | 8 | `anchor_places_to_building` | 12.5 m | bldg `3f694b8b-ec9…` | PASS (2) | `data/reports/landmarks/rajabai-clock-tower.png` |
| `mumbai-university-high-court` | `building` | 8 | `anchor_places_to_building` | 92.5 m | bldg `49432a93-f7a…` | PASS (2) | `data/reports/landmarks/mumbai-university-high-court.png` |
| `flora-fountain` | `building` | 8 | `anchor_places_to_building` | 4.3 m | bldg `2cc138bb-68d…` | PASS (2) | `data/reports/landmarks/flora-fountain.png` |
| `oval-maidan-frontage` | `open_space` | 7 | `anchor_land_polygon(derived_from:rajabai-clock-tower+mumbai-university-high-court)` | 97.0 m | 94,609 m² | PASS (6) | `data/reports/landmarks/oval-maidan-frontage.png` |
| `wankhede-stadium` | `building` | 9 | `anchor_places_to_building` | 2.5 m | bldg `da8f95cd-329…` | PASS (2) | `data/reports/landmarks/wankhede-stadium.png` |
| `marine-drive-promenade` | `waterfront` | 10 | `anchor_waterfront_line` | 31.1 m | 3387.5 m | PASS (5) | `data/reports/landmarks/marine-drive-promenade.png` |
| `haji-ali-dargah` | `building` | 10 | `anchor_buildings_name` | 0.0 m | bldg `3cdaf313-9bf…` | PASS (2) | `data/reports/landmarks/haji-ali-dargah.png` |
| `mahalaxmi-racecourse` | `open_space` | 8 | `anchor_land_polygon(seed)` | 0.0 m | 856,521 m² | PASS (4) | `data/reports/landmarks/mahalaxmi-racecourse.png` |
| `worli-sea-face-sea-link-south` | `waterfront` | 9 | `anchor_waterfront_line` | 70.4 m | 1614.6 m | PASS (5) | `data/reports/landmarks/worli-sea-face-sea-link-south.png` |
| `kemps-corner-flyover` | `road_structure` | 6 | `anchor_roads_bridge_merge` | 27.0 m | 166.5 m | PASS (5) | `data/reports/landmarks/kemps-corner-flyover.png` |
| `jj-flyover` | `road_structure` | 7 | `anchor_roads_bridge_merge` | 32.3 m | 2228.0 m | PASS (5) | `data/reports/landmarks/jj-flyover.png` |

## Anchor Notes & Provenance

- **`gateway-of-india`** (`building`): matched `Gateway of India - गेटवे ऑफ इंडिया` — seed source: https://en.wikipedia.org/wiki/Gateway_of_India
- **`taj-mahal-palace`** (`building`): matched `Taj Mahal Palace` — seed source: https://en.wikipedia.org/wiki/Taj_Mahal_Palace_Hotel
- **`csmt`** (`building`): matched `Chhatrapati Shivaji Maharaj Terminus` — seed source: https://en.wikipedia.org/wiki/Chhatrapati_Shivaji_Terminus
- **`rajabai-clock-tower`** (`building`): matched `Rajabai Clock Tower` — seed source: https://en.wikipedia.org/wiki/Rajabai_Clock_Tower
- **`mumbai-university-high-court`** (`building`): matched `University of Mumbai` — seed source: https://en.wikipedia.org/wiki/Bombay_High_Court
- **`flora-fountain`** (`building`): matched `Flora Fountain` — seed source: https://en.wikipedia.org/wiki/Flora_Fountain
- **`oval-maidan-frontage`** (`open_space`): matched `Oval Maidan` — seed source: https://en.wikipedia.org/wiki/Oval_Maidan
- **`wankhede-stadium`** (`building`): matched `Wankhede Stadium` — seed source: https://en.wikipedia.org/wiki/Wankhede_Stadium
- **`marine-drive-promenade`** (`waterfront`): matched `Marine Drive`; sea-proximity fraction `76.5%`; promenade/seawall line `2225.4 m` — seed source: https://en.wikipedia.org/wiki/Marine_Drive,_Mumbai
- **`haji-ali-dargah`** (`building`): matched `haji ali` — seed source: https://en.wikipedia.org/wiki/Haji_Ali_Dargah
- **`mahalaxmi-racecourse`** (`open_space`): matched `Mahalaxmi Racecourse` — seed source: https://en.wikipedia.org/wiki/Mahalaxmi_Racecourse
- **`worli-sea-face-sea-link-south`** (`waterfront`): matched `Rajiv Gandhi Sea Link`; promenade/seawall line `3599.9 m`; bbox edge anchor `(19.02015, 72.81287)` — seed source: https://en.wikipedia.org/wiki/Bandra%E2%80%93Worli_Sea_Link
- **`kemps-corner-flyover`** (`road_structure`): matched `Kemps Corner Flyover` — seed source: https://en.wikipedia.org/wiki/Kemps_Corner
- **`jj-flyover`** (`road_structure`): matched `J. J. Flyover` — seed source: https://en.wikipedia.org/wiki/JJ_Flyover
