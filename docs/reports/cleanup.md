# Bake-Time Cleanup Report

Deterministic cleanup applied during tile baking (`sb_pipeline.cleanup`).

## Summary Counts

| Rule | Input | Affected | Remaining |
|---|---:|---:|---:|
| Buildings dropped (`> 40%` road overlap, non-landmark) | 54,780 | 619 | 54,161 |
| Buildings clipped at kerb (`<= 40%` or landmark) | 54,780 | 7,208 | — |
| Landmark-linked buildings protected (clipped, never dropped) | — | 4 | — |
| Building parts dropped (`> 40%` road overlap) | 116 | 4 | 112 |
| Building parts clipped at kerb | 116 | 14 | — |
| Trees dropped in road corridor (`+1.0 m`) | 68,197 | 10,636 | 57,561 |
| Street lamps dropped inside cleaned building footprints | 1,929 | 39 | 1,890 |
| Building heights capped (`> 120 m` / `> 320 m`) | 54,780 | 19 | — |

- **Global 320 m cap applied:** `1`
- **Non-high-rise zone cap applied (`> 120 m`):** `18`
- **Landmark clip-empty fallbacks (kept original):** `0`

## Capped Buildings Table

| # | Building ID | Lat | Lon | Original (m) | Capped (m) | Zone | Source | Reason |
|---:|---|---:|---:|---:|---:|---|---|---|
| 1 | `d34a5a7d-84e3-49e2-ab12-e00d8244ed9b` | 18.959179 | 72.838272 | 500.0 | 60.0 | `outside_named_areas` | `overture` | global >320 m & non-high-rise zone cap 60 m |
| 2 | `79d7d789-1757-4b3c-a6a3-77817658972e` | 18.977372 | 72.840982 | 282.0 | 60.0 | `outside_named_areas` | `overture` | non-high-rise zone cap 60 m |
| 3 | `d889461d-2726-4bee-98f4-c4c1336f9478` | 19.008496 | 72.833415 | 240.0 | 60.0 | `outside_named_areas` | `overture` | non-high-rise zone cap 60 m |
| 4 | `44dd7ef9-724b-4bc6-9201-b4a3a6c64e2d` | 18.970622 | 72.812818 | 210.0 | 60.0 | `outside_named_areas` | `overture` | non-high-rise zone cap 60 m |
| 5 | `faec1324-da12-4e9e-84e7-197d9042b16b` | 18.971449 | 72.812775 | 210.0 | 60.0 | `outside_named_areas` | `overture` | non-high-rise zone cap 60 m |
| 6 | `1cb2adf0-9310-4b51-8355-c1c19e5dd869` | 18.978043 | 72.840771 | 206.6 | 60.0 | `outside_named_areas` | `overture` | non-high-rise zone cap 60 m |
| 7 | `25356bcd-a1c1-4757-a66b-b07a04a88802` | 19.011417 | 72.849984 | 197.6 | 60.0 | `outside_named_areas` | `overture` | non-high-rise zone cap 60 m |
| 8 | `2bff18b4-d059-4a9f-94a4-29ff55cca2d3` | 18.978973 | 72.840522 | 193.0 | 60.0 | `outside_named_areas` | `overture` | non-high-rise zone cap 60 m |
| 9 | `916b0bb6-9ad9-4e33-95fe-887bc9109661` | 18.980878 | 72.830607 | 181.0 | 60.0 | `outside_named_areas` | `overture` | non-high-rise zone cap 60 m |
| 10 | `40de4d21-0083-48a2-81ba-fc2ad4d1030f` | 18.967482 | 72.823668 | 176.0 | 60.0 | `outside_named_areas` | `osm` | non-high-rise zone cap 60 m |
| 11 | `8ba22063-c8f6-4f1c-a1eb-6203bf81dc11` | 18.968080 | 72.809599 | 170.0 | 60.0 | `outside_named_areas` | `overture` | non-high-rise zone cap 60 m |
| 12 | `573e59ee-0ef4-4b7a-80f5-3f7dd2f94176` | 19.018662 | 72.829577 | 150.4 | 60.0 | `outside_named_areas` | `osm` | non-high-rise zone cap 60 m |
| 13 | `9df6c616-3227-3fbb-9714-a35dfd956101` (part) | 18.915249 | 72.817067 | 150.0 | 45.0 | `colaba` | `overture` | non-high-rise zone cap 45 m |
| 14 | `a74587ad-8c76-4b56-ba71-a8d464cbc5e2` | 18.914442 | 72.817350 | 150.0 | 45.0 | `colaba` | `overture` | non-high-rise zone cap 45 m |
| 15 | `3e5880ac-983b-4968-abe0-fcba66f4eff0` | 18.963413 | 72.831454 | 134.4 | 60.0 | `outside_named_areas` | `osm` | non-high-rise zone cap 60 m |
| 16 | `251e36fe-22e3-4c0a-bcc3-d139a4cb143a` | 19.011010 | 72.851389 | 131.2 | 60.0 | `outside_named_areas` | `osm` | non-high-rise zone cap 60 m |
| 17 | `110fd2e7-4f42-43eb-bbaa-7785db4f9156` | 18.959384 | 72.821828 | 128.0 | 40.0 | `girgaon` | `osm` | non-high-rise zone cap 40 m |
| 18 | `391664f5-94a0-4c55-9ab3-d36e670bfa64` | 18.962565 | 72.812130 | 128.0 | 120.0 | `malabar-hill` | `osm` | non-high-rise zone cap 120 m |
| 19 | `7ade1234-0e03-493d-bb35-37307e02cd4d` | 18.959674 | 72.830639 | 128.0 | 60.0 | `outside_named_areas` | `osm` | non-high-rise zone cap 60 m |
