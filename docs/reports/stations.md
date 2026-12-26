# Radio Stations Validation Report

- **Validated on:** `2026-12-26T19:50:20Z` (M7E Phase C re-verification; prior baseline `2026-12-20T06:03:50Z`)
- **Test Origin header:** `https://bambaiya-drive.example`
- **Active HTTPS stations in `web/public/stations.json`:** **10** (2 real terrestrial FM broadcasts via Akashvani HTTPS HLS, 8 web radio / internet relay streams tagged `"WEB RADIO"` with no fabricated FM frequency)
- **Plain-HTTP policy:** Dropped from the active default manifest (mixed-content blocked on HTTPS pages).
- **Access-control / honesty policy:** Only official public streaming pages and previously indexed public un-tokenized endpoints were probed. No tokenised player APIs were scraped, and no access controls or bot checks were bypassed.
- **Geoblocking disclaimer:** Validation ran from this machine's network only. Geoblocking from other countries/regions is **untested**.
- **Schema note:** `contracts/stations.schema.json` sets `additionalProperties: false` and `frequency_mhz.exclusiveMinimum: 0` and is frozen. Web-only stations use `region` starting with `"Web"` and placeholder `frequency_mhz: 1.0` strictly for schema compatibility; `radioWheel.ts` displays `"WEB RADIO"` (and `"WEB"` on wheel discs) and hides the placeholder frequency everywhere in the UI.

## Summary Table (Active Manifest)

| Station | Display Badge | Region | Category | Result | Codec | HTTPS | CORS | HTTP / Notes |
|---|---|---|---|---|---|---|---|---|
| AIR Vividh Bharati | `102.8 FM` | Mumbai | mumbai_fm | **PASS** | hls | yes | yes (`*`) | `200`, CHILD `200`, SEG `200` (`pbaudio001`); old CloudFront URL returned `404` and was removed |
| AIR FM Rainbow | `107.1 FM` | India (AIR FM Rainbow) | mumbai_fm | **PASS** | hls | yes | yes (`*`) | `200`, CHILD `200`, SEG `200` (`pbaudio031`) |
| Radio City Chennai (relay) | `WEB RADIO` | Web (India, Chennai relay) | web_relay | **PASS** | aac | yes | yes (echoes Origin) | `302` -> fresh OpenStream redirect (`NOT` Mumbai 91.1 FM; relabeled honestly) |
| Bollywood 2010s | `WEB RADIO` | Web (India) | web_radio | **PASS** | mp3 | yes | yes (`*`) | `200`, `audio/mpeg` |
| Retro 90s | `WEB RADIO` | Web (India) | web_radio | **PASS** | mp3 | yes | yes (`*`) | `302` -> fresh Zeno redirect (replaced stale 2026-12-20 JWT URL) |
| Radio Udaan | `WEB RADIO` | Web (India) | web_radio | **PASS** | mp3 | yes | yes (echoes Origin) | `200`, `audio/mpeg` |
| Groove Salad | `WEB RADIO` | Web (International CC/Indie) | web_radio | **PASS** | mp3 | yes | yes (`*`) | `200`, `audio/mpeg` |
| Indie Pop Rocks | `WEB RADIO` | Web (International CC/Indie) | web_radio | **PASS** | mp3 | yes | yes (`*`) | `200`, `audio/mpeg` |
| Lush Radio | `WEB RADIO` | Web (International CC/Indie) | web_radio | **PASS** | mp3 | yes | yes (`*`) | `200`, `audio/mpeg` |
| Drone Zone | `WEB RADIO` | Web (International CC/Indie) | web_radio | **PASS** | mp3 | yes | yes (`*`) | `200`, `audio/mpeg` |

## M7E Phase C Re-Check: All 8 Unavailable Mumbai FM Stations

Every URL below was probed with `Origin: https://bambaiya-drive.example`, `redirect: manual`, `timeout: 8000 ms` on `2026-12-26`:

| Station | URL Tried | HTTP Status | Content-Type | CORS (`ACAO`) | TTFB / Error | Outcome |
|---|---|---:|---|---|---:|---|
| AIR FM Gold (100.1) | `https://airhlspush.pc.cdn.bitgravity.com/httppush/hlspbaudio007/hlspbaudio007_Auto.m3u8` | 200 | `application/vnd.apple.mpegurl` | `*` | 887 ms | FAIL: `CHILD=200 (*)`, `SEG=404` |
| AIR FM Gold (100.1) | `https://airhlspush.pc.cdn.bitgravity.com/httppush/hlspbaudio005/hlspbaudio005_Auto.m3u8` | 200 | `application/vnd.apple.mpegurl` | `*` | 293 ms | FAIL: `CHILD=200 (*)`, `SEG=404` |
| AIR FM Gold (100.1) | `https://air.pc.cdn.bitgravity.com/air/live/pbaudio005/playlist.m3u8` | 404 | `(none)` | `*` | 4433 ms | FAIL: HTTP 404 |
| AIR FM Gold (100.1) | `https://air.pc.cdn.bitgravity.com/air/live/pbaudio007/playlist.m3u8` | 404 | `(none)` | `*` | 4407 ms | FAIL: HTTP 404 |
| AIR FM Gold (100.1) | `https://akashvani.gov.in/` | 200 | `text/html; charset=UTF-8` | `SAMEORIGIN` | 775 ms | Official HTML portal only (no CORS audio stream) |
| Radio Mirchi (98.3) | `https://www.mirchi.in/` | 403 | `text/html` | `(none)` | 553 ms | FAIL: HTTP 403 (not accessible to automated fetch) |
| Radio Mirchi (98.3) | `https://mirchiplaylive.akamaized.net/hls/live/2036929-b/MUM/CLUBMI_Auto.m3u8` | 200 | `application/x-mpegURL` | `*` | 594 ms | FAIL: `CHILD=404 (*)` |
| Radio Mirchi (98.3) | `https://mirchiplaylive.akamaized.net/hls/live/2036929/MUM/MTOP20_Auto.m3u8` | 200 | `application/x-mpegURL` | `*` | 1164 ms | FAIL: `CHILD=404 (*)` |
| Radio Mirchi (98.3) | `https://mirchiplaylive.akamaized.net/hls/live/2036929/MUM/MEETHI_Auto.m3u8` | 200 | `application/x-mpegURL` | `*` | 1271 ms | FAIL: `CHILD=404 (*)` |
| Radio City (91.1) | `https://www.radiocity.in/` | 200 | `text/html; charset=utf-8` | `(none)` | 550 ms | Official HTML portal only (no public un-tokenized CORS audio URL) |
| Radio City (91.1) | `http://prclive1.listenon.in:8994/;` *(prior baseline)* | - | - | `(none)` | - | Dropped: plain HTTP (mixed-content blocked on HTTPS pages) |
| BIG FM (92.7) | `https://bigfmindia.com/` | - | - | `(none)` | timeout (8 s) | `ERR AbortError: This operation was aborted` |
| BIG FM (92.7) | `https://www.bigfmindia.com/` | - | - | `(none)` | timeout (8 s) | `ERR AbortError: This operation was aborted` |
| BIG FM (92.7) | `http://radios.crabdance.com:8002/4` *(prior baseline)* | - | - | `(none)` | - | Dropped: plain HTTP non-Mumbai mirror |
| Red FM (93.5) | `https://www.redfmindia.in/mumbai` | 301 | `text/html` | `(none)` | 738 ms | Redirects to `https://www.redfmindia.in/mumbai/home` |
| Red FM (93.5) | `https://www.redfmindia.in/mumbai/home` | 200 | `text/html` | `(none)` | - | Official HTML portal only (no public un-tokenized CORS audio URL) |
| Red FM (93.5) | `http://radionation.hidtechs.com:8001/delhi-93_5-ist.mp3` *(prior baseline)* | - | - | `(none)` | - | Dropped: plain HTTP Delhi relay |
| Radio Nasha (91.9) | `https://www.radionasha.in/` | 200 | `text/html` | `(none)` | 593 ms | Official HTML portal only (no public un-tokenized CORS audio URL) |
| Radio One (94.3) | `https://www.radioone.in/` | - | - | `(none)` | timeout (8 s) | `ERR AbortError: This operation was aborted` |
| Fever 104 (104.0) | `https://www.fever.fm/` | - | - | `(none)` | timeout (8 s) | `ERR AbortError: This operation was aborted` |

## Active Stream Probe Details (`2026-12-26T19:50:20Z`)

| Station | Stream URL | HTTP Status | Content-Type | CORS (`ACAO`) | TTFB (ms) | Notes |
|---|---|---:|---|---|---:|---|
| AIR Vividh Bharati *(removed)* | `https://d1cvqgmbcpg5yn.cloudfront.net/146ed6ec6dea5a24/146ed6ec6dea5a24.m3u8` | 404 | `text/html` | `(none)` | 184 | Dead — removed from manifest |
| AIR Vividh Bharati | `https://air.pc.cdn.bitgravity.com/air/live/pbaudio001/playlist.m3u8` | 200 | `application/vnd.apple.mpegurl` | `*` | 202 | PASS (`CHILD=200 (*)`, `SEG=200`) |
| AIR FM Rainbow | `https://air.pc.cdn.bitgravity.com/air/live/pbaudio031/playlist.m3u8` | 200 | `application/vnd.apple.mpegurl` | `*` | 153 | PASS (`CHILD=200 (*)`, `SEG=200`) |
| Radio City Chennai (relay) | `https://listen.openstream.co/4426/audio` | 302 | `text/html; charset=UTF-8` | `https://bambaiya-drive.example` | 1091 | PASS (redirects to fresh `strw3.openstream.co/1311?...` AAC relay; **Chennai feed, not Mumbai 91.1 FM**) |
| Bollywood 2010s | `https://drive.uber.radio/uber/bollywood2010s/icecast.audio` | 200 | `audio/mpeg` | `*` | 658 | PASS |
| Retro 90s | `https://stream-143.zeno.fm/fdgs82xkzhhvv` | 302 | `(none)` | `*` | 1475 | PASS (redirects to fresh `stream-290.surfernetwork.com` JWT URL) |
| Radio Udaan | `https://stream.radioudaan.com/listen/radio_udaan/radio.mp3` | 200 | `audio/mpeg` | `https://bambaiya-drive.example` | 1552 | PASS |
| Groove Salad | `https://ice4.somafm.com/groovesalad-128-mp3` | 200 | `audio/mpeg` | `*` | 1473 | PASS |
| Indie Pop Rocks | `https://ice4.somafm.com/indiepop-128-mp3` | 200 | `audio/mpeg` | `*` | 864 | PASS |
| Lush Radio | `https://ice1.somafm.com/lush-128-mp3` | 200 | `audio/mpeg` | `*` | 1386 | PASS |
| Drone Zone | `https://ice4.somafm.com/dronezone-128-mp3` | 200 | `audio/mpeg` | `*` | 871 | PASS |

## Legal Reminder (`docs/PLAN.md` §4.6)

- Third-party live broadcasts belong to their respective broadcasters and rights holders.
- Bambaiya Drive streams directly from broadcasters' public endpoints and never records, caches, or re-broadcasts audio.
- Neutral typographic wordmark discs are rendered by default (`use_logos = false`); no station logos are bundled.
- Global `kill_switch` and per-station `enabled` flags in `web/public/stations.json` allow instant disabling without redeploying the app.
