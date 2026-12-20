# ADR-0007: Radio Stream Manifest, CORS Routing, Lazy HLS, and Procedural WebAudio Engine

- **Status:** Accepted
- **Date:** 2026-12-20
- **Milestone:** M4

## Context

`contracts/stations.schema.json` is frozen at M0 with `additionalProperties: false` on root, station, and stream objects. The M4 radio requirements ask for:
1. Validation metadata (`validated_on`, TTFB, CORS header, ICY presence, source URL provenance).
2. Safe playback of both HTTPS HLS (`.m3u8`) and direct AAC/MP3 streams while keeping the initial main JS bundle under 600 KB gzip.
3. Correct WebAudio routing for cross-origin streams (which yield silence if connected without CORS headers).
4. Zero-asset procedural vehicle/horn/skid/ambient audio.
5. Neutral typographic station discs (`use_logos = false`) pending written permission from broadcasters.

## Decisions

1. **Keep `web/public/stations.json` strictly compliant with frozen `contracts/stations.schema.json`:**
   - Do **not** add `validated_on`, `ttfb_ms`, or `source_url` fields inside `stations.json` because `additionalProperties: false` rejects extra properties.
   - Instead, record all validation metadata, source URLs, failed Mumbai FM explanations, TTFB timings, CORS headers, and geoblocking disclaimers in `docs/reports/stations.md`, generated automatically by `scripts/stations/validate.mjs`.
   - `stations.json` uses the frozen `updated_at` timestamp, `kill_switch`, per-station `enabled`, `https`, `cors`, and `codec`.

2. **Plain-HTTP streams dropped from active manifest:**
   - HTTPS deployments block plain-HTTP audio as mixed content. Any HTTP-only or HTTPS→HTTP downgraded candidate is logged as `FAIL` in `docs/reports/stations.md` and excluded from `web/public/stations.json`.

3. **Lazy-load `hls.js` via dynamic `import('hls.js')`:**
   - `web/src/radio/streamManager.ts` never statically imports `hls.js`. It loads `hls.js` only when playing an HLS station, keeping it in a separate lazy Vite chunk outside the initial bundle budget.

4. **Strict CORS-gated WebAudio routing:**
   - If `stream.cors === true`, `<audio>` sets `crossOrigin = 'anonymous'` and connects to `AudioEngine`'s `music` bus so interior cabin low-pass filtering applies.
   - If `stream.cors === false`, `<audio>` never connects to WebAudio (and detaches any previously bound CORS element) and controls gain exclusively through `audioElement.volume`.

5. **Procedural WebAudio engine (`web/src/audio/audioEngine.ts`):**
   - Separate `master`, `music`, `sfx`, and `ambient` buses.
   - Engine synth (dual oscillators + filtered pink noise), multi-profile Mumbai two-tone horn (`taxi`, `bus`, `scooter`), tire-skid bandpass noise, ambient sea/traffic/rain loops, and synthesized thunder one-shot require zero downloaded audio files.
   - `VehicleController` accepts an optional `audio?: VehicleAudioHook` (and `setAudioHook(...)`) while preserving its built-in fallback `HornSynth` when no hook is attached.

6. **Neutral typographic discs (`use_logos = false` default):**
   - No station logos are downloaded or bundled. The radial wheel renders high-contrast monogram + frequency discs on each station's `wordmark_color`.

## Consequences

- `web/public/stations.json` validates against the frozen contract in both TypeScript (`vitest`) and JSON Schema validators.
- Adding a new station or flipping the remote kill-switch requires only updating `stations.json` (no app rebuild).
- `docs/reports/stations.md` must be regenerated via `node scripts/stations/validate.mjs` periodically to detect link rot; geoblocking outside the validator's network remains untested.
