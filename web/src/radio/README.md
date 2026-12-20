# radio/

Hold-Q radial station wheel UI (`web/src/ui/radio/`), manifest parser/kill-switch, and resilient HLS/AAC/MP3 stream manager. `hls.js` is strictly lazy-loaded via `await import('hls.js')` so it never enters the main JS bundle.

## Wiring in `web/src/main.ts`

```ts
import { initRadioDemo, initRadioSystem } from './radio/index.ts';

// Standalone demo mode:
if (new URLSearchParams(window.location.search).has('radio-demo')) {
  initRadioDemo(document.body);
} else {
  const radio = initRadioSystem();
  // Pass `radio.audio` into VehicleController options or `vehicle.setAudioHook(radio.audio)`
}
```

## Controls

- **Hold `Q`:** Open radial wheel over blurred backdrop; move mouse angle to highlight station disc; release `Q` to tune & confirm.
- **`N`:** Next station.
- **`TAB`:** Cycle volume (`OFF` / `LOW` / `MEDIUM` / `HIGH`).
- **Power button / Escape / Arrow keys:** Full keyboard & pointer accessibility.

## CORS Routing Rule

- `stream.cors === true`: sets `crossOrigin = 'anonymous'` and routes `<audio>` through `AudioEngine`'s WebAudio `music` bus (enabling interior low-pass filtering).
- `stream.cors === false`: uses plain `<audio>.volume` only and NEVER connects to WebAudio (avoids silent cross-origin output).

## Station Manifest & Validator

- Runtime manifest: `web/public/stations.json` (strictly conforms to frozen `contracts/stations.schema.json`).
- Refresh & validate live: `node scripts/stations/validate.mjs` (outputs `web/public/stations.json` and `docs/reports/stations.md`).
