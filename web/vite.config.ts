import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { defineConfig, type Plugin } from 'vite';

const WEB_DIR = path.dirname(fileURLToPath(import.meta.url));
const HAS_FULL_WORLD = fs.existsSync(path.join(WEB_DIR, 'public', 'world', 'manifest.json'));

/**
 * Guarantee a single shared `three` ES module instance across the Vite app,
 * `three/examples/jsm/*`, and unbundled `/env/js/*` modules (ADR-0011 Rule E).
 */
function singleThreeImportMapPlugin(): Plugin {
  return {
    name: 'bambaiya-single-three',
    enforce: 'pre',
    resolveId(id) {
      if (id === 'three') {
        return { id: '/env/lib/three.module.js', external: true };
      }
      return null;
    },
    configureServer(server) {
      server.middlewares.use((req, res, next) => {
        if (req.url?.startsWith('/env/data/')) {
          res.setHeader('Cache-Control', 'public, max-age=3600');
        }
        next();
      });
    },
    configurePreviewServer(server) {
      server.middlewares.use((req, res, next) => {
        if (req.url?.startsWith('/env/data/')) {
          res.setHeader('Cache-Control', 'public, max-age=31536000, immutable');
        }
        next();
      });
    },
  };
}

export default defineConfig(({ mode }) => {
  const isTest = mode === 'test' || Boolean(process.env.VITEST);
  return {
    envPrefix: ['VITE_'],
    define: {
      __DEFAULT_WORLD_DIR__: JSON.stringify(HAS_FULL_WORLD ? 'world' : 'world-fixture'),
      __VITE_WORLD_BASE_URL__: JSON.stringify(process.env.VITE_WORLD_BASE_URL ?? ''),
    },
    plugins: isTest ? [] : [singleThreeImportMapPlugin()],
    server: {
      watch: {
        ignored: ['**/public/world/**', '**/public/env/data/**'],
      },
    },
    build: {
      target: 'es2022',
      sourcemap: false,
      rollupOptions: isTest
        ? undefined
        : {
            external: ['three'],
            output: {
              paths: {
                three: '/env/lib/three.module.js',
              },
            },
          },
    },
    optimizeDeps: {
      exclude: ['@dimforge/rapier3d-compat', ...(isTest ? [] : ['three'])],
    },
  };
});
