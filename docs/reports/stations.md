# Radio Stations Validation Report

- **Validated on:** `2026-12-20T06:03:50Z`
- **Test Origin header:** `https://bambaiya-drive.example`
- **Active HTTPS stations in `web/public/stations.json`:** **10** (2 Mumbai FM, 8 independent/CC)
- **Plain-HTTP policy:** Dropped from the active default manifest (mixed-content blocked on HTTPS pages).
- **Geoblocking disclaimer:** Validation ran from this machine's network only. Geoblocking from other countries/regions is **untested**.
- **Schema note:** `contracts/stations.schema.json` sets `additionalProperties: false` and is frozen, so `validated_on`, TTFB, and source URLs are recorded in this report rather than inside `stations.json` (see `docs/decisions/ADR-0007-radio-audio.md`).

## Summary Table

| Station | Freq (MHz) | Category | Result | Codec | HTTPS | CORS | ICY | TTFB (ms) | Reason / Notes |
|---|---:|---|---|---|---|---|---|---:|---|
| AIR FM Gold | 100.1 | mumbai_fm | **FAIL** | - | yes | - | - | - | HLS invalid: HLS segment probe failed (404); HLS invalid: HLS segment probe failed (404) |
| AIR Vividh Bharati | 102.8 | mumbai_fm | **PASS** | hls | yes | yes | no | 564 | OK (media playlist->segment OK) |
| AIR FM Rainbow | 107.1 | mumbai_fm | **PASS** | hls | yes | yes | no | 671 | OK (master->variant->segment OK) |
| Radio Mirchi | 98.3 | mumbai_fm | **FAIL** | - | yes | - | - | - | HLS invalid: HLS child failed (404); HLS invalid: HLS child failed (404); HLS invalid: HLS child failed (404) |
| Radio City | 91.1 | mumbai_fm | **FAIL** | - | no | - | - | - | Dropped: plain HTTP stream (mixed-content blocked on HTTPS page) |
| Radio City (Chennai) | 91.1 | independent_cc | **PASS** | aac | yes | yes | yes | 4384 | OK |
| Radio Nasha | 91.9 | mumbai_fm | **FAIL** | - | no | - | - | - | HT Media station; no public static HTTPS stream indexed in radio-browser.info (app/web player only). |
| BIG FM | 92.7 | mumbai_fm | **FAIL** | - | no | - | - | - | Dropped: plain HTTP stream (mixed-content blocked on HTTPS page) |
| Red FM | 93.5 | mumbai_fm | **FAIL** | - | no | - | - | - | Dropped: plain HTTP stream (mixed-content blocked on HTTPS page) |
| Radio One | 94.3 | mumbai_fm | **FAIL** | - | no | - | - | - | HT Media station; no public static HTTPS stream indexed in radio-browser.info (app/web player only). |
| Fever 104 | 104.0 | mumbai_fm | **FAIL** | - | no | - | - | - | HT Media station; no public static HTTPS stream indexed in radio-browser.info (app/web player only). |
| Bollywood 2010s | 95.5 | independent_cc | **PASS** | mp3 | yes | yes | yes | 269 | OK |
| Retro 90s | 96.7 | independent_cc | **PASS** | mp3 | yes | yes | yes | 2340 | OK |
| Radio Udaan | 97.5 | independent_cc | **PASS** | mp3 | yes | yes | yes | 857 | OK |
| Groove Salad | 101.5 | independent_cc | **PASS** | mp3 | yes | yes | yes | 1043 | OK |
| Indie Pop Rocks | 103.3 | independent_cc | **PASS** | mp3 | yes | yes | yes | 1013 | OK |
| Lush Radio | 105.7 | independent_cc | **PASS** | mp3 | yes | yes | yes | 988 | OK |
| Drone Zone | 106.5 | independent_cc | **PASS** | mp3 | yes | yes | yes | 917 | OK |

## Failed / Unavailable Mumbai FM Stations

- **AIR FM Gold (100.1 FM):** Akashvani / Prasar Bharati official public HLS stream for Mumbai 100.1 FM. (`https://airhlspush.pc.cdn.bitgravity.com/httppush/hlspbaudio007/hlspbaudio007_Auto.m3u8` -> HLS invalid: HLS segment probe failed (404); `https://airhlspush.pc.cdn.bitgravity.com/httppush/hlspbaudio005/hlspbaudio005_Auto.m3u8` -> HLS invalid: HLS segment probe failed (404))
- **Radio Mirchi (98.3 FM):** Terrestrial 98.3 FM is player/token-gated; testing public Mirchi Mumbai Akamai HLS web streams. (`https://mirchiplaylive.akamaized.net/hls/live/2036929-b/MUM/CLUBMI_Auto.m3u8` -> HLS invalid: HLS child failed (404); `https://mirchiplaylive.akamaized.net/hls/live/2036929/MUM/MTOP20_Auto.m3u8` -> HLS invalid: HLS child failed (404); `https://mirchiplaylive.akamaized.net/hls/live/2036929/MUM/MEETHI_Auto.m3u8` -> HLS invalid: HLS child failed (404))
- **Radio City (91.1 FM):** Mumbai 91.1 public endpoint found is plain HTTP only (mixed-content blocked); private web player uses rotating tokens. Radio City Chennai HTTPS relay tested separately as a fallback. (`http://prclive1.listenon.in:8994/;` -> Dropped: plain HTTP stream (mixed-content blocked on HTTPS page))
- **Radio Nasha (91.9 FM):** HT Media station; no public static HTTPS stream indexed in radio-browser.info (app/web player only). (No un-tokenized public HTTPS stream endpoint located.)
- **BIG FM (92.7 FM):** Only plain-HTTP non-Mumbai mirror (Big FM Tamil) found in radio-browser.info; Mumbai 92.7 feed is not publicly exposed. (`http://radios.crabdance.com:8002/4` -> Dropped: plain HTTP stream (mixed-content blocked on HTTPS page))
- **Red FM (93.5 FM):** No public HTTPS Mumbai 93.5 feed found; only a plain-HTTP Delhi relay exists in community lists. (`http://radionation.hidtechs.com:8001/delhi-93_5-ist.mp3` -> Dropped: plain HTTP stream (mixed-content blocked on HTTPS page))
- **Radio One (94.3 FM):** HT Media station; no public static HTTPS stream indexed in radio-browser.info (app/web player only). (No un-tokenized public HTTPS stream endpoint located.)
- **Fever 104 (104.0 FM):** HT Media station; no public static HTTPS stream indexed in radio-browser.info (app/web player only). (No un-tokenized public HTTPS stream endpoint located.)

## Per-Stream Probe Details & Source Provenance

| Station | Stream URL | Status | Content-Type | CORS Header | Redirects | TTFB (ms) | Result | Source URL |
|---|---|---|---|---|---:|---:|---|---|
| AIR FM Gold | `https://airhlspush.pc.cdn.bitgravity.com/httppush/hlspbaudio007/hlspbaudio007_Auto.m3u8` | 200 | application/vnd.apple.mpegurl | * | 0 | 764 | FAIL: HLS invalid: HLS segment probe failed (404) | https://de1.api.radio-browser.info/json/stations/search?name=FM%20Gold&countrycode=IN |
| AIR FM Gold | `https://airhlspush.pc.cdn.bitgravity.com/httppush/hlspbaudio005/hlspbaudio005_Auto.m3u8` | 200 | application/vnd.apple.mpegurl | * | 0 | 502 | FAIL: HLS invalid: HLS segment probe failed (404) | https://de1.api.radio-browser.info/json/stations/search?name=FM%20Gold&countrycode=IN |
| AIR Vividh Bharati | `https://airhlspush.pc.cdn.bitgravity.com/httppush/hlspbaudio011/hlspbaudio011_Auto.m3u8` | 200 | application/vnd.apple.mpegurl | * | 0 | 281 | FAIL: HLS invalid: HLS segment probe failed (404) | https://de1.api.radio-browser.info/json/stations/search?name=Vividh&countrycode=IN |
| AIR Vividh Bharati | `https://radio.wavespb.com/live/146ed6ec6dea5a24/146ed6ec6dea5a24.m3u8` | 200 | application/vnd.apple.mpegurl | * | 1 | 564 | PASS | https://de1.api.radio-browser.info/json/stations/search?name=Vividh&countrycode=IN |
| AIR Vividh Bharati | `https://air.pc.cdn.bitgravity.com/air/live/pbaudio001/playlist.m3u8` | 200 | application/vnd.apple.mpegurl | * | 0 | 570 | PASS | https://de1.api.radio-browser.info/json/stations/search?name=Vividh&countrycode=IN |
| AIR FM Rainbow | `https://airhlspush.pc.cdn.bitgravity.com/httppush/hlspbaudio008/hlspbaudio008_Auto.m3u8` | 200 | application/vnd.apple.mpegurl | * | 0 | 183 | FAIL: HLS invalid: HLS segment probe failed (404) | https://de1.api.radio-browser.info/json/stations/search?name=FM%20Rainbow&countrycode=IN |
| AIR FM Rainbow | `https://air.pc.cdn.bitgravity.com/air/live/pbaudio031/playlist.m3u8` | 200 | application/vnd.apple.mpegurl | * | 0 | 671 | PASS | https://de1.api.radio-browser.info/json/stations/search?name=FM%20Rainbow&countrycode=IN |
| Radio Mirchi | `https://mirchiplaylive.akamaized.net/hls/live/2036929-b/MUM/CLUBMI_Auto.m3u8` | 200 | application/x-mpegURL | * | 0 | 1005 | FAIL: HLS invalid: HLS child failed (404) | https://de1.api.radio-browser.info/json/stations/search?name=Mirchi&countrycode=IN |
| Radio Mirchi | `https://mirchiplaylive.akamaized.net/hls/live/2036929/MUM/MTOP20_Auto.m3u8` | 200 | application/x-mpegURL | * | 0 | 455 | FAIL: HLS invalid: HLS child failed (404) | https://de1.api.radio-browser.info/json/stations/search?name=Mirchi&countrycode=IN |
| Radio Mirchi | `https://mirchiplaylive.akamaized.net/hls/live/2036929/MUM/MEETHI_Auto.m3u8` | 200 | application/x-mpegURL | * | 0 | 864 | FAIL: HLS invalid: HLS child failed (404) | https://de1.api.radio-browser.info/json/stations/search?name=Mirchi&countrycode=IN |
| Radio City | `http://prclive1.listenon.in:8994/;` | - | - | (none) | 0 | - | FAIL: Dropped: plain HTTP stream (mixed-content blocked on HTTPS page) | https://github.com/ (community index referencing prclive1.listenon.in:8994) |
| Radio City (Chennai) | `https://listen.openstream.co/4426/audio` | 200 | audio/aacp | https://bambaiya-drive.example | 1 | 4384 | PASS | https://de1.api.radio-browser.info/json/stations/search?name=Radio%20City&countrycode=IN |
| Radio Nasha | _(none)_ | - | - | - | 0 | - | NO_URL | https://de1.api.radio-browser.info/json/stations/search?name=Radio%20Nasha |
| BIG FM | `http://radios.crabdance.com:8002/4` | - | - | (none) | 0 | - | FAIL: Dropped: plain HTTP stream (mixed-content blocked on HTTPS page) | https://de1.api.radio-browser.info/json/stations/search?name=Big%20FM&countrycode=IN |
| Red FM | `http://radionation.hidtechs.com:8001/delhi-93_5-ist.mp3` | - | - | (none) | 0 | - | FAIL: Dropped: plain HTTP stream (mixed-content blocked on HTTPS page) | https://github.com/ (community index referencing radionation.hidtechs.com:8001/delhi-93_5-ist.mp3) |
| Radio One | _(none)_ | - | - | - | 0 | - | NO_URL | https://de1.api.radio-browser.info/json/stations/search?name=Radio%20One |
| Fever 104 | _(none)_ | - | - | - | 0 | - | NO_URL | https://de1.api.radio-browser.info/json/stations/search?name=Fever%20104 |
| Bollywood 2010s | `https://drive.uber.radio/uber/bollywood2010s/icecast.audio` | 200 | audio/mpeg | * | 0 | 269 | PASS | https://de1.api.radio-browser.info/json/stations/search?countrycode=IN&tag=bollywood |
| Retro 90s | `https://stream-143.zeno.fm/fdgs82xkzhhvv` | 200 | audio/mpeg | * | 1 | 2340 | PASS | https://de1.api.radio-browser.info/json/stations/search?countrycode=IN&tag=bollywood |
| Radio Udaan | `https://stream.radioudaan.com/listen/radio_udaan/radio.mp3` | 200 | audio/mpeg | https://bambaiya-drive.example | 0 | 857 | PASS | https://de1.api.radio-browser.info/json/stations/search?countrycode=IN&tag=bollywood |
| Groove Salad | `https://ice4.somafm.com/groovesalad-128-mp3` | 200 | audio/mpeg | * | 0 | 1043 | PASS | https://somafm.com/groovesalad/ |
| Groove Salad | `https://ice1.somafm.com/groovesalad-128-mp3` | 200 | audio/mpeg | * | 0 | 944 | PASS | https://somafm.com/groovesalad/ |
| Indie Pop Rocks | `https://ice4.somafm.com/indiepop-128-mp3` | 200 | audio/mpeg | * | 0 | 1013 | PASS | https://somafm.com/indiepop/ |
| Indie Pop Rocks | `https://ice1.somafm.com/indiepop-128-mp3` | 200 | audio/mpeg | * | 0 | 1099 | PASS | https://somafm.com/indiepop/ |
| Lush Radio | `https://ice1.somafm.com/lush-128-mp3` | 200 | audio/mpeg | * | 0 | 988 | PASS | https://somafm.com/lush/ |
| Lush Radio | `https://ice4.somafm.com/lush-128-mp3` | 200 | audio/mpeg | * | 0 | 971 | PASS | https://somafm.com/lush/ |
| Drone Zone | `https://ice4.somafm.com/dronezone-128-mp3` | 200 | audio/mpeg | * | 0 | 917 | PASS | https://somafm.com/dronezone/ |
| Drone Zone | `https://ice2.somafm.com/dronezone-128-mp3` | 200 | audio/mpeg | * | 0 | 975 | PASS | https://somafm.com/dronezone/ |

## Legal Reminder (`docs/PLAN.md` §4.6)

- Third-party live broadcasts belong to their respective broadcasters and rights holders.
- Bambaiya Drive streams directly from broadcasters' public endpoints and never records or re-broadcasts audio.
- Neutral typographic wordmark discs are rendered by default (`use_logos = false`); no station logos are bundled.
- Global `kill_switch` and per-station `enabled` flags in `web/public/stations.json` allow instant disabling without redeploying the app.
