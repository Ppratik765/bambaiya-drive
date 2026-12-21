# game/

Loading screen, title screen, pause menu (`Esc`), first-run controls card, pointer-lock loss hint, world clock, centralized strings (`strings.en.ts`), and auto-generated credits (`creditsData.generated.ts`).

## Wiring in `web/src/main.ts`

```ts
import { initGameUi, WorldClock } from './game/index.ts';

const clock = new WorldClock({ initialHour: 10.5, clockScale: 10 });
const ui = initGameUi({
  onPlay: () => {
    /* unlock audio, enable input */
  },
  onResume: () => {
    /* restore input */
  },
  onQuitToTitle: () => {
    /* reset camera/state */
  },
  onRespawn: () => {
    /* snap to nearest road */
  },
  onTeleportLandmark: (lm) => playerMode.teleportTo(lm.x, lm.z, lm.headingRad),
  onSettingsChanged: (s) => {
    // apply audio volumes, quality preset, renderScale, mouse sensitivity/invert, fov
    // clock.setClockScale(s.clockScale); clock.setPaused(s.clockPaused);
    // weather.setReducedLightning(s.reduceFlashes);
    // monsoonScheduler.setEnabled(s.monsoonSchedule);
    // playerMode.setActionKeyMatcher(ui.settingsStore.getActionMatcher());
  },
});

// Feed real tile progress on startup:
ui.setLoadingProgress(stats.loadedTiles, totalExpected, ready);
// Per-frame updates:
ui.setTelemetry(telemetry);
ui.setClockTime(clock.step(dtSec));
ui.setWeatherKind(weather.getKind());
ui.setNavigationState(map.getNavigationState());
// Supply landmarks once map finishes loading:
ui.setLandmarks(map.getLandmarks());
```

## Regenerating Credits

Run `node scripts/generate-credits.mjs` whenever `data/SOURCES.yaml` changes to refresh `web/src/game/creditsData.generated.ts`.

## Title Bypass Flags

`shouldBypassTitleScreen(window.location.search)` returns `true` for `?bench`, `?bm=`, `?autodrive=`, `?radio-demo`, or `?autostart=1`.
