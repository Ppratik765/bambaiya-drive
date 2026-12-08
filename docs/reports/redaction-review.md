# Mumbai v1 Redaction Review Report

- **Source OSM PBF scanned:** `mumbai-full.osm.pbf`
- **Bounding box (WGS84):** `lat 18.89..19.02`, `lon 72.8..72.86`
- **Auto-redacted defence/military zones (`cities/mumbai/redact.yaml`):** 26 (2.211 km2 total footprint)
- **Needs Human Review (ports/harbours/ambiguous):** 33

> **Note on PBF source:** `mumbai-v1-261206.osm.pbf` was clipped during M1 roads extraction with `KeyFilter(highway, railway)` only and contains 0 landuse/military areas. This scan therefore ran on `mumbai-full.osm.pbf` (clipped from `western-zone-261206.osm.pbf` with `landuse`, `military`, `amenity`, `industrial`, `waterway`, `leisure`, `natural`).

## Auto-Redacted Zones (`action: anonymous_block`)

| id | name | key tags | area_m2 | approx centre lat/lon |
|---|---|---|---:|---|
| `osm-r-5275142` | S & T Complex | `military=office, building=apartments` | 1,184.7 | 18.90683, 72.81522 |
| `osm-r-5283465-p1` | Assaye Buildings | `military=office, building=yes` | 2,236.3 | 18.90955, 72.81905 |
| `osm-r-5283465-p2` | Assaye Buildings | `military=office, building=yes` | 569.2 | 18.91013, 72.81959 |
| `osm-w-1191847025` | New Navy Nagar | `landuse=military` | 432,560.3 | 18.90988, 72.81006 |
| `osm-w-1288781456` | INHS Asvini Naval Hospital | `landuse=Hospital, amenity=hospital` | 150,156.8 | 18.90008, 72.81513 |
| `osm-w-1357688337` | Principal Controller of Defence Accounts Navy | `landuse=government` | 4,750.8 | 18.92356, 72.82972 |
| `osm-w-1358974730` | Naval Transport Pool | `landuse=military` | 20,792.5 | 18.91655, 72.82603 |
| `osm-w-1358974731` | Talwar Camp | `landuse=military` | 7,658.5 | 18.91585, 72.82520 |
| `osm-w-1361137093` | (unnamed) | `landuse=military` | 15,365.6 | 18.90984, 72.81895 |
| `osm-w-1408717268` | (unnamed) | `landuse=military` | 6,200.4 | 18.92254, 72.82835 |
| `osm-w-1409120827` | (unnamed) | `military=office, building=yes` | 2,009.2 | 18.93325, 72.83997 |
| `osm-w-1472415858` | INS Ttrata | `landuse=military` | 9,031.6 | 19.01554, 72.81685 |
| `osm-w-1553960164` | Western Naval Command Polo & Equestrian Contingent | `landuse=military` | 7,462.4 | 19.01557, 72.81875 |
| `osm-w-206817482` | Mumbai Naval Base and Dockyard | `landuse=military, military=naval_base, operator=Indian Navy` | 1,037,106.7 | 18.92672, 72.83932 |
| `osm-w-22825783` | Oyster Rock | `landuse=military` | 7,740.7 | 18.90233, 72.82739 |
| `osm-w-22825785` | Middle Ground Coastal Battery | `landuse=military, building=yes` | 8,445.9 | 18.91867, 72.84774 |
| `osm-w-260798128` | (unnamed) | `landuse=military` | 12,971.8 | 18.90793, 72.81699 |
| `osm-w-353188405` | (unnamed) | `landuse=military, military=base` | 1,274.9 | 19.01564, 72.81720 |
| `osm-w-353188427` | (unnamed) | `landuse=military, military=base` | 682.5 | 19.01539, 72.81647 |
| `osm-w-353423464` | Base Victualling Yard | `military=office, building=yes` | 1,316.3 | 18.90635, 72.81569 |
| `osm-w-353996916` | (unnamed) | `landuse=military, military=base` | 504.9 | 19.01602, 72.81718 |
| `osm-w-49480362` | Defence Station Colaba | `landuse=military` | 285,671.7 | 18.90476, 72.81252 |
| `osm-w-53350663` | INS Trata | `landuse=military` | 19,047.8 | 19.01423, 72.81828 |
| `osm-w-625740733` | Cotton Green Air Force Station | `landuse=military` | 120,765.7 | 18.98971, 72.84872 |
| `osm-w-906971944` | INS Shikra | `landuse=military, military=airfield` | 47,295.9 | 18.91401, 72.82882 |
| `osm-w-980647062` | Headquarters, Indian Coast Guard Region West | `landuse=military, military=base, amenity=coast_guard, operator=Indian Coast Guard` | 7,834.4 | 19.01683, 72.81688 |

## Needs Human Review

Ordinary port, harbour, dockyard, and adjacent civilian-named facilities were **not** auto-redacted and require human review before restricting any additional polygons:

| id | name | key tags | area_m2 | approx centre lat/lon |
|---|---|---|---:|---|
| `osm-w-1030994809` | (unnamed) | `waterway=dock` | 6,322.4 | 18.92665, 72.83709 |
| `osm-w-1030994810` | (unnamed) | `waterway=dock` | 13,356.2 | 18.92502, 72.83951 |
| `osm-w-1343414935` | MbPA Staff Car Parking | `amenity=parking, operator=Mumbai Port Authority` | 1,572.2 | 19.01259, 72.85679 |
| `osm-w-1357201227` | Navy Nagar Gurudwara | `amenity=place_of_worship, building=yes` | 1,410.5 | 18.90564, 72.80977 |
| `osm-w-1472415855` | Cleveland Bunder | `landuse=industrial, industrial=port` | 4,777.6 | 19.01607, 72.81710 |
| `osm-w-206817484` | Mumbai Port Trust | `landuse=industrial, industrial=port` | 1,507,306.8 | 18.94646, 72.84335 |
| `osm-w-206817491` | Clerk Basin | `waterway=dock, operator=Bombay Port Trust` | 13,717.8 | 18.96323, 72.84838 |
| `osm-w-206817493` | (unnamed) | `waterway=dock` | 11,354.9 | 18.95859, 72.84723 |
| `osm-w-207415956` | Sassoon Docks | `waterway=dock, operator=Mumbai Port Trust` | 30,362.9 | 18.91176, 72.82610 |
| `osm-w-258336986` | (unnamed) | `waterway=dock` | 4,930.1 | 18.96597, 72.84913 |
| `osm-w-258336988` | (unnamed) | `waterway=dock` | 4,159.3 | 18.96525, 72.84891 |
| `osm-w-258336989` | (unnamed) | `waterway=dock` | 4,994.4 | 18.96562, 72.84908 |
| `osm-w-258336991` | Haji Bandar | `waterway=dock` | 76,202.7 | 18.97880, 72.85345 |
| `osm-w-258336993` | (unnamed) | `waterway=dock` | 54,687.8 | 18.97459, 72.85253 |
| `osm-w-258336994` | (unnamed) | `waterway=dock` | 73,056.2 | 18.97674, 72.85238 |
| `osm-w-258336996` | (unnamed) | `waterway=dock` | 3,591.4 | 18.96809, 72.84969 |
| `osm-w-258336997` | (unnamed) | `waterway=dock` | 3,927.5 | 18.96455, 72.84924 |
| `osm-w-258356485` | (unnamed) | `waterway=dock` | 19,153.3 | 18.92863, 72.83589 |
| `osm-w-258356486` | (unnamed) | `waterway=dock` | 3,110.4 | 18.92738, 72.83570 |
| `osm-w-258356487` | (unnamed) | `waterway=dock` | 3,880.8 | 18.92756, 72.83549 |
| `osm-w-436231918` | Mazagon Dock Shipbuilders Limited | `landuse=industrial` | 376,740.5 | 18.96735, 72.84886 |
| `osm-w-436231947` | Kanhoji Angre wet basin | `waterway=dock, operator=Mazgoan Dock` | 23,800.4 | 18.96669, 72.85153 |
| `osm-w-49176399` | Mumbai Port Trust Garden | `(none)` | 55,999.1 | 18.91049, 72.82383 |
| `osm-w-49176878` | MBPT Colaba Fish Market | `amenity=marketplace, building=yes` | 1,279.2 | 18.91384, 72.82380 |
| `osm-w-49480385` | Navy Children School | `amenity=school` | 18,287.2 | 18.90970, 72.80761 |
| `osm-w-55783470` | Wadi Bunder Rail Yard | `landuse=railway` | 273,954.1 | 18.96121, 72.84139 |
| `osm-w-55783856` | (unnamed) | `waterway=dock` | 13,233.8 | 18.96897, 72.84923 |
| `osm-w-55785538` | Indira Dock | `waterway=dock` | 11,939.6 | 18.93683, 72.84223 |
| `osm-w-625740742` | Sewri Dockyard | `landuse=industrial` | 40,946.1 | 18.99834, 72.85578 |
| `osm-w-625740777` | Sewri Dockyard | `landuse=industrial` | 1,070,538.8 | 18.98517, 72.85202 |
| `osm-w-753842125` | Berth- 1 | `landuse=industrial, industrial=port` | 10,517.4 | 18.93817, 72.84065 |
| `osm-w-841044965` | Indira Dock | `waterway=dock` | 239,073.6 | 18.94227, 72.84269 |
| `osm-w-979386026` | Marine Engineering and Research Institute - Mumbai Port Campus | `amenity=university` | 26,558.6 | 18.98133, 72.85989 |
