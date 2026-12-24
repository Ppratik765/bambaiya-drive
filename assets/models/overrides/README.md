# Model Overrides (`assets/models/overrides/`)

Drop an optional glTF Binary (`.glb`) file named `<name>.glb` into this directory to override the corresponding deterministic code-generated asset from `scripts/assets/`.

## Conventions

- **Format:** glTF 2.0 Binary (`.glb`), meshopt-compatible, embedded textures (WebP/PNG, mip-mappable, `<= 1024x1024` or `<= 2048x2048` for hero landmarks).
- **Scale:** `1 unit = 1 metre`.
- **Axes & Facing:** Right-handed `+Y` up, `+Z` forward, `+X` left (matches Three.js vehicle/world local frame and left-hand traffic kerb semantics).
- **Origin:** Ground-level base centre `(0, 0, 0)` so placement snaps cleanly onto terrain/road raycasts.
- **Materials:** At most **2 materials** per landmark override to hold the `< 250` draw-call budget on Low.
- **Triangles:** Hero landmarks `<= ~15,000` tris; small landmarks `<= ~3,000` tris.
- **Licensing:** Every override file **must** be logged in `assets/ASSETS.md` with verified source, licence, and date. Omit the State Emblem of India, real brand logos, political/religious banners, and prohibited third-party branding.

## Supported Override Names

- **Landmarks:** `gateway-of-india`, `taj-mahal-palace`, `csmt`, `rajabai-clock-tower`, `mumbai-university-high-court`, `flora-fountain`, `oval-maidan-frontage`, `wankhede-stadium`, `marine-drive-promenade`, `haji-ali-dargah`, `mahalaxmi-racecourse`, `worli-sea-face-sea-link-south`, `kemps-corner-flyover`, `jj-flyover`
- **Vehicles:** `taxi`, `bus`, `car`, `scooter`, `motorbike`
- **Props:** `best-bus-stop`, `chai-stall`, `tetrapod`, `hoarding`, `bench`, `bollard`, `planter`
