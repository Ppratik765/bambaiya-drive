# Bambaiya Drive — Playable Alpha (`m6-complete`)

A free-roam South Mumbai driving toy built from open data (OpenStreetMap, Overture Maps, Copernicus DEM, Sentinel-2, Meta/WRI canopy). No violence, no accounts, desktop keyboard + mouse.

1. **Run locally:** `make dev` (or `pnpm --dir web run dev`) and open the URL printed by Vite (defaults to full `world` if baked in `web/public/world/`, else committed `world-fixture/`).
2. **Start driving:** Wait for the loading bar, click **Play**, and you start inside a kaali-peeli taxi at the Gateway of India.
3. **Driving & camera:** `W/A/S/D` or arrows drive, `Space` handbrake slide, `E` horn, `H` headlights (auto-on at night), `B` flip upright, `V` cycle camera (chase/hood/bumper), hold `C` look behind, `F` exit/enter taxi.
4. **Radio:** Hold `Q` for the station wheel, move mouse and release `Q` to tune, `N` next station, `TAB` cycle volume (2 AIR FM + 8 fallback HTTPS streams; neutral wordmark discs).
5. **Map & travel:** Press `M` for the South Mumbai vector map, click anywhere to set a left-hand route (`Del`/right-click clears), `T` teleports to the waypoint, or pick any of the 14 landmarks; `R` respawns on the nearest road.
6. **Menu, time & weather:** `Esc` pauses (Settings, Respawn, Landmarks, Credits & issue link); settings persist locally and `reduceFlashes` starts ON. Time advances automatically (`1 min = 10 game min`) with optional monsoon rain mode.
7. **Ambient life:** Left-hand AI traffic (taxis, cars, BEST-style red buses, scooters — no auto-rickshaws), 541 traffic signals, and sidewalk/crossing pedestrians that sidestep approaching vehicles.
8. **Remote world URL:** Pass `?world=https://<cdn>/world` (or set `VITE_WORLD_BASE_URL`) to load tiles/maps from Cloudflare R2 / S3; see [docs/DEPLOY.md](DEPLOY.md).
9. **What to expect (alpha):** Procedural boxy proxy meshes for taxis/traffic/pedestrians/landmarks, faceted night headlight cones, tiny seam at the Gateway bend, and overlapping map labels when zoomed out (planned for M7 art pass).
10. **Performance & safety:** Low preset targets `>= 45 fps` free-fly / `>= 40 fps` driving on integrated GPUs; press `` ` `` (backtick) or add `?debug` to toggle the live telemetry overlay.
