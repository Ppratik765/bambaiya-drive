# Deploying Bambaiya Drive

Bambaiya Drive ships as a static shell (Cloudflare Pages or Vercel) backed by zero-egress object storage (Cloudflare R2) for the baked world tiles and vector map. No backend game state is required.

## 1. Create the Cloudflare R2 bucket & CORS policy

```bash
# Install wrangler if needed: npm i -g wrangler
wrangler login
wrangler r2 bucket create bambaiya-world
wrangler r2 bucket cors put bambaiya-world --file scripts/deploy/r2-cors.json
```

Attach a custom domain in the Cloudflare dashboard (e.g. `https://assets.bambaiyadrive.example`) pointing at `bambaiya-world` so immutable tile caching runs at the edge.

## 2. Upload the baked world & map assets

Always dry-run first to inspect SHA-256 hashes, content types, and cache headers:

```bash
node scripts/deploy/upload-world.mjs --dry-run --dir=web/public/world --prefix=world
node scripts/deploy/upload-world.mjs --dry-run --dir=web/public/map --prefix=map
```

Set credentials in your shell (never commit secrets!):

```bash
export R2_BUCKET="bambaiya-world"
export R2_ENDPOINT="https://<account-id>.r2.cloudflarestorage.com"
export R2_ACCESS_KEY_ID="<your-r2-access-key>"
export R2_SECRET_ACCESS_KEY="<your-r2-secret-key>"

node scripts/deploy/upload-world.mjs --dir=web/public/world --prefix=world --resume
node scripts/deploy/upload-world.mjs --dir=web/public/map --prefix=map --resume
```

Verify uploaded sizes and SHA-256 state in `web/public/world/.r2-upload-state.json`.

## 3. Deploy the web shell

### Option A — Cloudflare Pages
- Build command: `pnpm --dir web run build`
- Output directory: `web/dist`
- Environment variable: `VITE_WORLD_BASE_URL=https://assets.bambaiyadrive.example/world`
- Cache headers are picked up automatically from `web/public/_headers`.

### Option B — Vercel
- Root directory: `web`
- Build command: `pnpm run build`
- Output directory: `dist`
- Environment variable: `VITE_WORLD_BASE_URL=https://assets.bambaiyadrive.example/world`

## 4. Test cross-origin loading locally (two origins)

Start the CORS asset server on port `4180`:

```bash
node scripts/deploy/serve-world-cors.mjs --port=4180 --world-dir=web/public/world --map-dir=web/public/map
```

Serve the built app on port `4173`:

```bash
pnpm --dir web run preview --host 127.0.0.1 --port 4173
```

Open `http://127.0.0.1:4173/?world=http://127.0.0.1:4180/world` and verify zero CORS errors in DevTools.

## 5. Rollback by previous manifest hash

1. Upload versioned tile releases under immutable prefixes (e.g. `--prefix=world-<content_hash>`), or keep the previous `manifest.json` copy backed up in R2 as `world/manifest.<old_hash>.json`.
2. To roll back instantly, copy `world/manifest.<old_hash>.json` back over `world/manifest.json` (its short 300 s TTL expires quickly across edge nodes).
3. Update `VITE_WORLD_BASE_URL` or roll back the Pages/Vercel deployment if shell JS needs reverting.

## 6. Flip the radio kill-switch (`PLAN.md` §4.6)

`web/public/stations.json` is served with `Cache-Control: public, max-age=60, must-revalidate`.
To disable all radio streams immediately without rebuilding the app:

1. Edit `stations.json` on the host and set `"kill_switch": true` (or set `"enabled": false` on an individual station).
2. Redeploy the static file — clients re-fetch `stations.json` with `cache: 'no-store'` and stop playback immediately.
