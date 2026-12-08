# Mumbai v1 Realism Audit (M1.5)

Read-only audit of M1 datasets (`data/processed/`). No extraction logic was modified in M1.5.

## 12-Spot Neighbourhood Sample (400 m Radius)

| Spot | Buildings | Coverage | Height p10/p50/p90/max (m) | Heuristic % | Archetype Mix (Top 3) | Lane Mix | Lamps | Trees | Primary Sidewalks | PNG |
|---|---|---|---|---|---|---|---|---|---|---|
| Gateway of India | 176 | 21.8% | 5.4 / 12.9 / 39.6 / 46.3 | 82.4% | midrise_concrete:28%, victorian_gothic:16%, highrise_glass:15% | 1L:60%, 2L:30%, 6L:6% | 0 | 367 | n/a (no primary) | `data/reports/realism/gateway-of-india.png` |
| Colaba Causeway | 436 | 21.0% | 5.0 / 7.9 / 21.2 / 47.0 | 87.2% | informal:33%, midrise_concrete:25%, victorian_gothic:14% | 1L:52%, 2L:45%, 6L:3% | 0 | 265 | n/a (no primary) | `data/reports/realism/colaba-causeway.png` |
| CSMT | 447 | 38.7% | 6.1 / 13.3 / 33.2 / 56.6 | 98.7% | victorian_gothic:33%, midrise_concrete:21%, informal:17% | 1L:59%, 2L:41% | 14 | 509 | 0/43 (no) | `data/reports/realism/csmt.png` |
| Flora Fountain | 271 | 32.6% | 7.0 / 19.2 / 38.3 / 53.0 | 92.3% | highrise_glass:27%, midrise_concrete:21%, victorian_gothic:21% | 1L:53%, 2L:43%, 6L:2% | 5 | 561 | 1/27 (yes) | `data/reports/realism/flora-fountain.png` |
| Marine Drive Curve (Chowpatty) | 510 | 22.0% | 5.2 / 10.5 / 19.1 / 41.6 | 99.4% | chawl:35%, midrise_concrete:35%, informal:28% | 2L:52%, 1L:40%, 4L:5% | 48 | 301 | 1/3 (yes) | `data/reports/realism/marine-drive-chowpatty.png` |
| Wankhede Stadium | 165 | 23.5% | 6.8 / 21.2 / 37.0 / 53.3 | 92.1% | highrise_glass:44%, midrise_concrete:18%, art_deco:16% | 1L:61%, 2L:32%, 3L:7% | 22 | 502 | 5/10 (yes) | `data/reports/realism/wankhede.png` |
| Girgaon Chowpatty | 194 | 11.4% | 5.3 / 13.9 / 29.7 / 81.1 | 98.5% | midrise_concrete:37%, chawl:25%, informal:22% | 2L:49%, 1L:46%, 3L:5% | 41 | 214 | 2/12 (yes) | `data/reports/realism/girgaon-chowpatty.png` |
| Haji Ali | 29 | 1.2% | 5.7 / 6.3 / 16.2 / 90.4 | 100.0% | informal:62%, midrise_concrete:31%, highrise_glass:3% | 2L:60%, 1L:20%, 4L:20% | 83 | 0 | n/a (no primary) | `data/reports/realism/haji-ali.png` |
| Mahalaxmi Racecourse | 142 | 5.6% | 5.2 / 9.1 / 19.9 / 94.5 | 95.8% | informal:37%, midrise_concrete:36%, highrise_glass:14% | 1L:100% | 0 | 319 | n/a (no primary) | `data/reports/realism/mahalaxmi-racecourse.png` |
| Worli Sea Face | 276 | 15.6% | 4.7 / 18.6 / 48.0 / 113.5 | 72.1% | highrise_glass:45%, informal:31%, midrise_concrete:19% | 2L:57%, 1L:41%, 4L:1% | 106 | 592 | 11/20 (yes) | `data/reports/realism/worli-sea-face.png` |
| Lower Parel Mills | 320 | 27.9% | 5.4 / 19.2 / 74.0 / 142.6 | 95.0% | highrise_glass:48%, informal:21%, industrial:18% | 1L:51%, 2L:49% | 0 | 416 | 6/10 (yes) | `data/reports/realism/lower-parel-mills.png` |
| Kemps Corner | 383 | 24.8% | 7.1 / 21.7 / 46.8 / 82.5 | 85.6% | highrise_glass:48%, midrise_concrete:38%, generic:12% | 2L:63%, 1L:36%, 4L:1% | 0 | 952 | 0/10 (no) | `data/reports/realism/kemps-corner.png` |

## Automatic Anomaly Detectors (Full v1 Slice)

### 1. Buildings > 120 m Outside Nariman Point, Worli & Lower Parel

- **Total flagged:** `18`

| # | Feature ID | Lat | Lon | Detail |
|---|---|---|---|---|
| 1 | `d34a5a7d-84e3-49e2-ab12-e00d8244ed9b` | 18.959176 | 72.838271 | height=500.0 m |
| 2 | `79d7d789-1757-4b3c-a6a3-77817658972e` | 18.977372 | 72.840982 | height=282.0 m |
| 3 | `d889461d-2726-4bee-98f4-c4c1336f9478` | 19.008496 | 72.833420 | height=240.0 m |
| 4 | `44dd7ef9-724b-4bc6-9201-b4a3a6c64e2d` | 18.970622 | 72.812818 | height=210.0 m |
| 5 | `faec1324-da12-4e9e-84e7-197d9042b16b` | 18.971449 | 72.812775 | height=210.0 m |
| 6 | `1cb2adf0-9310-4b51-8355-c1c19e5dd869` | 18.978043 | 72.840771 | height=206.6 m |
| 7 | `25356bcd-a1c1-4757-a66b-b07a04a88802` | 19.011417 | 72.849984 | height=197.6 m |
| 8 | `2bff18b4-d059-4a9f-94a4-29ff55cca2d3` | 18.978973 | 72.840522 | height=193.0 m |
| 9 | `916b0bb6-9ad9-4e33-95fe-887bc9109661` | 18.980877 | 72.830607 | height=181.0 m |
| 10 | `40de4d21-0083-48a2-81ba-fc2ad4d1030f` | 18.967482 | 72.823668 | height=176.0 m |
| 11 | `8ba22063-c8f6-4f1c-a1eb-6203bf81dc11` | 18.968080 | 72.809599 | height=170.0 m |
| 12 | `573e59ee-0ef4-4b7a-80f5-3f7dd2f94176` | 19.018662 | 72.829577 | height=150.4 m |
| 13 | `a74587ad-8c76-4b56-ba71-a8d464cbc5e2` | 18.914442 | 72.817350 | height=150.0 m |
| 14 | `3e5880ac-983b-4968-abe0-fcba66f4eff0` | 18.963413 | 72.831454 | height=134.4 m |
| 15 | `251e36fe-22e3-4c0a-bcc3-d139a4cb143a` | 19.011012 | 72.851389 | height=131.2 m |
| 16 | `110fd2e7-4f42-43eb-bbaa-7785db4f9156` | 18.959384 | 72.821828 | height=128.0 m |
| 17 | `391664f5-94a0-4c55-9ab3-d36e670bfa64` | 18.962565 | 72.812130 | height=128.0 m |
| 18 | `7ade1234-0e03-493d-bb35-37307e02cd4d` | 18.959677 | 72.830639 | height=128.0 m |

### 2. 250 m Land Tiles with Zero Buildings

- **Total flagged:** `7`

| # | Feature ID | Lat | Lon | Detail |
|---|---|---|---|---|
| 1 | `tile_273000_2097250` | 18.956270 | 72.845382 | land_share=100% |
| 2 | `tile_274750_2102500` | 19.003877 | 72.861387 | land_share=100% |
| 3 | `tile_274750_2102750` | 19.006135 | 72.861359 | land_share=100% |
| 4 | `tile_274750_2103500` | 19.012908 | 72.861272 | land_share=100% |
| 5 | `tile_274750_2103750` | 19.015166 | 72.861243 | land_share=100% |
| 6 | `tile_274750_2104000` | 19.017424 | 72.861214 | land_share=100% |
| 7 | `tile_269500_2097000` | 18.953623 | 72.812190 | land_share=33% |

### 3. Primary Roads with Single Lane (`lanes == 1`)

- **Total flagged:** `132`

| # | Feature ID | Lat | Lon | Detail |
|---|---|---|---|---|
| 1 | `51511248` | 18.997506 | 72.827026 | len=904.1 m name='Senapati Bapat Marg' |
| 2 | `72549125` | 18.955223 | 72.833021 | len=575.5 m name=nan |
| 3 | `48891174` | 18.955055 | 72.832916 | len=528.8 m name=nan |
| 4 | `1058092323` | 18.995779 | 72.826310 | len=486.9 m name='Senapati Bapat Marg' |
| 5 | `22850512` | 19.013701 | 72.820727 | len=428.8 m name='Prabhadevi New Road' |
| 6 | `790938553` | 19.013994 | 72.820633 | len=381.1 m name='Prabhadevi New Road' |
| 7 | `151748092` | 18.999647 | 72.828311 | len=362.5 m name='Senapati Bapat Marg' |
| 8 | `1235442600` | 19.003438 | 72.830278 | len=332.3 m name='Senapati Bapat Marg' |
| 9 | `212159261` | 18.975871 | 72.842778 | len=317.6 m name=nan |
| 10 | `135730922` | 19.003372 | 72.830079 | len=303.7 m name='Senapati Bapat Marg' |
| 11 | `216492436` | 18.947367 | 72.835181 | len=233.4 m name=nan |
| 12 | `72289562` | 18.951874 | 72.834386 | len=215.8 m name='Muhammad Ali Road' |
| 13 | `89185455` | 18.947255 | 72.835377 | len=211.0 m name='Ramabai Ambedkar Marg (Paltan Road)' |
| 14 | `236258598` | 18.975251 | 72.844640 | len=187.7 m name=nan |
| 15 | `194654621` | 19.015933 | 72.817985 | len=172.0 m name='Khan Abdul Gaffar Khan Marg' |
| 16 | `1327232010` | 18.951639 | 72.834301 | len=166.1 m name='Muhammad Ali Road' |
| 17 | `89197716` | 18.949190 | 72.834835 | len=151.2 m name='Muhammad Ali Road' |
| 18 | `1291208113` | 18.949175 | 72.835006 | len=141.6 m name='Muhammad Ali Road' |
| 19 | `1237761237` | 19.015685 | 72.819086 | len=131.4 m name='Prabhadevi New Road' |
| 20 | `790938552` | 19.016137 | 72.818079 | len=116.4 m name='Khan Abdul Gaffar Khan Marg' |

### 4a. Non-Bridge/Non-Tunnel Road Segments Crossing Water (> 5 m)

- **Total flagged:** `4`

| # | Feature ID | Lat | Lon | Detail |
|---|---|---|---|---|
| 1 | `993825480` | 18.944731 | 72.849376 | water_overlap=1138.5 m hw=service |
| 2 | `993825482` | 18.942844 | 72.853431 | water_overlap=658.7 m hw=service |
| 3 | `993825481` | 18.943571 | 72.851669 | water_overlap=396.1 m hw=service |
| 4 | `1426305711` | 18.996152 | 72.810777 | water_overlap=99.2 m hw=cycleway |

### 4b. Non-Bridge/Non-Tunnel Road Segments Crossing Building Footprints (> 2 m)

- **Total flagged:** `252`

| # | Feature ID | Lat | Lon | Detail |
|---|---|---|---|---|
| 1 | `1314987851` | 18.940478 | 72.835835 | bldg_overlap=177.9 m hw=footway |
| 2 | `1544036899` | 18.947411 | 72.834420 | bldg_overlap=161.5 m hw=footway |
| 3 | `426750554` | 18.948298 | 72.836018 | bldg_overlap=132.4 m hw=footway |
| 4 | `1544036884` | 18.947648 | 72.834447 | bldg_overlap=114.6 m hw=footway |
| 5 | `1544036867` | 18.947703 | 72.834424 | bldg_overlap=110.5 m hw=footway |
| 6 | `1544036887` | 18.947783 | 72.834373 | bldg_overlap=107.3 m hw=footway |
| 7 | `1568509200` | 19.010428 | 72.830583 | bldg_overlap=101.3 m hw=service |
| 8 | `1536738669` | 18.974401 | 72.825569 | bldg_overlap=97.7 m hw=residential |
| 9 | `672004191` | 18.956352 | 72.849309 | bldg_overlap=96.0 m hw=footway |
| 10 | `1511463882` | 18.999455 | 72.823514 | bldg_overlap=94.9 m hw=service |
| 11 | `1190944569` | 18.939879 | 72.836843 | bldg_overlap=94.5 m hw=service |
| 12 | `726269652` | 19.005975 | 72.852144 | bldg_overlap=91.1 m hw=service |
| 13 | `1568509202` | 19.010480 | 72.830599 | bldg_overlap=90.9 m hw=service |
| 14 | `258362623` | 18.969606 | 72.819469 | bldg_overlap=89.1 m hw=footway |
| 15 | `31783448` | 18.948067 | 72.832826 | bldg_overlap=86.2 m hw=residential |
| 16 | `1138702021` | 18.990952 | 72.831620 | bldg_overlap=82.5 m hw=secondary |
| 17 | `1575359577` | 19.011702 | 72.825313 | bldg_overlap=81.1 m hw=residential |
| 18 | `1052761685` | 18.976491 | 72.837575 | bldg_overlap=81.0 m hw=footway |
| 19 | `658365046` | 18.984613 | 72.829911 | bldg_overlap=80.7 m hw=secondary |
| 20 | `1121215136` | 18.983918 | 72.829409 | bldg_overlap=80.7 m hw=secondary |

### 5. Trees Inside Drivable Road Carriageways

- **Total flagged:** `7861`

| # | Feature ID | Lat | Lon | Detail |
|---|---|---|---|---|
| 1 | `tree-canopy-273839-2103935` | 19.015590 | 72.851404 | source=canopy_raster h=34.0 m |
| 2 | `tree-canopy-271547-2094419` | 18.929403 | 72.830742 | source=canopy_raster h=33.0 m |
| 3 | `tree-canopy-272363-2099101` | 18.971771 | 72.837948 | source=canopy_raster h=33.0 m |
| 4 | `tree-canopy-272919-2104771` | 19.023041 | 72.842562 | source=canopy_raster h=33.0 m |
| 5 | `tree-canopy-270023-2093033` | 18.916715 | 72.816447 | source=canopy_raster h=32.0 m |
| 6 | `tree-canopy-271459-2097653` | 18.958596 | 72.829542 | source=canopy_raster h=32.0 m |
| 7 | `tree-canopy-272493-2101007` | 18.989005 | 72.838959 | source=canopy_raster h=32.0 m |
| 8 | `tree-canopy-272927-2104021` | 19.016269 | 72.842727 | source=canopy_raster h=32.0 m |
| 9 | `tree-canopy-269325-2092559` | 18.912359 | 72.809875 | source=canopy_raster h=31.0 m |
| 10 | `tree-canopy-272073-2101061` | 18.989444 | 72.834963 | source=canopy_raster h=31.0 m |
| 11 | `tree-canopy-272891-2098647` | 18.967735 | 72.843008 | source=canopy_raster h=31.0 m |
| 12 | `tree-canopy-271687-2104653` | 19.021843 | 72.830887 | source=canopy_raster h=30.0 m |
| 13 | `tree-canopy-268451-2097959` | 18.961021 | 72.800952 | source=canopy_raster h=29.0 m |
| 14 | `tree-canopy-270265-2098247` | 18.963823 | 72.818139 | source=canopy_raster h=29.0 m |
| 15 | `tree-canopy-269971-2098409` | 18.965257 | 72.815321 | source=canopy_raster h=28.0 m |
| 16 | `tree-canopy-270057-2097499` | 18.957051 | 72.816244 | source=canopy_raster h=28.0 m |
| 17 | `tree-canopy-271553-2103135` | 19.008114 | 72.829793 | source=canopy_raster h=28.0 m |
| 18 | `tree-canopy-272341-2095259` | 18.937071 | 72.838186 | source=canopy_raster h=28.0 m |
| 19 | `tree-canopy-272621-2099199` | 18.972684 | 72.840383 | source=canopy_raster h=28.0 m |
| 20 | `tree-canopy-272623-2101433` | 18.992862 | 72.840146 | source=canopy_raster h=28.0 m |

### 6. Street Lamps Inside Building Footprints

- **Total flagged:** `43`

| # | Feature ID | Lat | Lon | Detail |
|---|---|---|---|---|
| 1 | `proc-lamp-102161600-21-4-0` | 19.012283 | 72.843612 | style=arterial_twin src=procedural |
| 2 | `proc-lamp-102161600-21-5-0` | 19.012513 | 72.843763 | style=arterial_twin src=procedural |
| 3 | `proc-lamp-1136678225-103-0-0` | 18.936491 | 72.833750 | style=street_single src=procedural |
| 4 | `proc-lamp-1136678225-103-4-0` | 18.937525 | 72.834092 | style=street_single src=procedural |
| 5 | `proc-lamp-1136697414-104-9-0` | 18.927973 | 72.824441 | style=street_single src=procedural |
| 6 | `proc-lamp-1138675561-111-3-0` | 18.955290 | 72.813842 | style=marine_drive src=procedural |
| 7 | `proc-lamp-1139181305-121-3-0` | 19.011863 | 72.851786 | style=street_single src=procedural |
| 8 | `proc-lamp-1139181305-121-4-0` | 19.011968 | 72.851373 | style=street_single src=procedural |
| 9 | `proc-lamp-1201074268-132-3-0` | 19.019998 | 72.836413 | style=street_single src=procedural |
| 10 | `proc-lamp-1235802717-146-1-0` | 19.013342 | 72.844290 | style=street_single src=procedural |
| 11 | `proc-lamp-1253607122-155-4-0` | 19.009055 | 72.847606 | style=street_single src=procedural |
| 12 | `proc-lamp-1253607122-155-5-0` | 19.009348 | 72.847732 | style=street_single src=procedural |
| 13 | `proc-lamp-1253607122-155-6-0` | 19.009640 | 72.847857 | style=street_single src=procedural |
| 14 | `proc-lamp-1253607122-155-8-0` | 19.010228 | 72.848100 | style=street_single src=procedural |
| 15 | `proc-lamp-1253607122-155-9-0` | 19.010523 | 72.848221 | style=street_single src=procedural |
| 16 | `proc-lamp-1266293263-156-9-0` | 19.007027 | 72.813758 | style=street_single src=procedural |
| 17 | `proc-lamp-1303229189-162-0-0` | 19.012407 | 72.821865 | style=street_single src=procedural |
| 18 | `proc-lamp-1424381922-194-6-0` | 18.983704 | 72.813463 | style=arterial_twin src=procedural |
| 19 | `proc-lamp-1424381932-197-25-0` | 18.981145 | 72.813131 | style=street_single src=procedural |
| 20 | `proc-lamp-1424381932-197-26-0` | 18.980935 | 72.812952 | style=street_single src=procedural |
