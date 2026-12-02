import { fileURLToPath } from 'node:url';
import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import tailwindcss from '@tailwindcss/vite';

// The game server loads this file and runs Vite inside itself (see server/src/index.ts),
// so there is no separate Vite port to open.
export default defineConfig({
  plugins: [react(), tailwindcss()],
  // Vite normally keeps its cache inside node_modules. The server's watch mode
  // treats writes there as code changes and restarts, so the cache lives in
  // .cache/ at the repo root instead (git-ignored).
  cacheDir: fileURLToPath(new URL('../.cache/vite', import.meta.url)),
});
