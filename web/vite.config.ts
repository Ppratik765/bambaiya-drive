import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { defineConfig } from 'vite';

const WEB_DIR = path.dirname(fileURLToPath(import.meta.url));
const HAS_FULL_WORLD = fs.existsSync(path.join(WEB_DIR, 'public', 'world', 'manifest.json'));

export default defineConfig({
  define: {
    __DEFAULT_WORLD_DIR__: JSON.stringify(HAS_FULL_WORLD ? 'world' : 'world-fixture'),
  },
  server: {
    watch: {
      ignored: ['**/public/world/**'],
    },
  },
  build: {
    target: 'es2022',
    sourcemap: false,
  },
  optimizeDeps: {
    exclude: ['@dimforge/rapier3d-compat'],
  },
});
