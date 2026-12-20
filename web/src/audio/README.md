# audio/

Procedural WebAudio engine implementing `VehicleAudioHook` (`web/src/core/worldInterfaces.ts`). Zero external audio asset files required.

## Public API

```ts
import { AudioEngine } from './audio/index.ts';

const audio = new AudioEngine({ initialVolumes: { master: 0.85, music: 0.6 } });
audio.unlock(); // call inside first user gesture (autoplay-policy safe)

// Vehicle hook (pass into VehicleControllerOptions.audio or setAudioHook)
audio.setEngine(2400, 0.55);
audio.setHorn(true, 'taxi'); // 'taxi' | 'bus' | 'scooter'
audio.horn('bus'); // 240 ms one-shot
audio.setTireSkid(0.6); // 0..1 handbrake/drift noise
audio.setInterior(true); // low-pass cabin filter (hood camera)

// Ambient bed (weather + waterfront)
audio.setAmbientMix({ seaLevel: 0.8, trafficLevel: 0.5, rainIntensity: 0.7 });
audio.triggerThunder(0.9);

// Bus volume control ('master' | 'music' | 'sfx' | 'ambient')
audio.setBusVolume('music', 0.5);

// Radio CORS-safe routing ONLY (never call for cors: false streams!)
audio.connectMediaElement(audioEl);

// Cleanup
audio.dispose();
```

## Buses

- `master` -> `AudioContext.destination`
- `music` -> `musicInteriorFilter` (`1450 Hz` interior / `20 kHz` exterior) -> `master`
- `sfx` (engine, horn, tire skid) -> `worldInteriorFilter` (`760 Hz` interior / `20 kHz` exterior) -> `master`
- `ambient` (sea surf, distant traffic, rain loop, thunder) -> `worldInteriorFilter` -> `master`
