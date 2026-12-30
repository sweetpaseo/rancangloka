import { defineConfig } from 'astro/config';
import cloudflare from '@astrojs/cloudflare';
import tailwind from '@astrojs/tailwind';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

// Guard: Unapproved experimental media candidates must NEVER be bundled into production deployment artifacts
const purgeExperimentalMediaIntegration = () => ({
  name: 'purge-experimental-media-guard',
  hooks: {
    'astro:build:done': async ({ dir }) => {
      const distDir = fileURLToPath(dir);
      const target = path.join(distDir, 'experimental-media');
      if (fs.existsSync(target)) {
        console.log(`[Safety Invariant] Purging unapproved experimental media from production dist: ${target}`);
        fs.rmSync(target, { recursive: true, force: true });
        console.log('[Safety Invariant] Production dist is guaranteed free of unapproved media candidates.');
      }
    }
  }
});

// https://astro.build/config
export default defineConfig({
  site: 'https://rancangloka.com',
  output: 'server',
  compressHTML: true,
  build: {
    assets: 'assets',
    inlineStylesheets: 'always'
  },
  adapter: cloudflare({
    imageService: 'passthrough',
    mode: 'advanced'
  }),
  server: {
    host: true,
    port: 4321
  },
  integrations: [
    tailwind({
      applyBaseStyles: false
    }),
    purgeExperimentalMediaIntegration()
  ],
  vite: {
    optimizeDeps: {
      exclude: ['@jsquash/avif']
    },
    ssr: {
      external: [
        'node:zlib', 'zlib',
        'node:crypto', 'crypto',
        'node:dns', 'dns',
        'node:url', 'url',
        'node:net', 'net',
        'node:tls', 'tls',
        'node:http', 'http',
        'node:https', 'https',
        'node:stream', 'stream',
        'node:buffer', 'buffer',
        'node:events', 'events',
        'node:fs', 'fs',
        'node:path', 'path',
        'undici',
        'sharp'
      ]
    }
  }
});
