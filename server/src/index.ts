// The game server. One process, one port, serving:
//   /api/...     the server's own endpoints
//   /socket.io   live two-way connections (see realtime.ts)
//   /dm          the DM console (laptop)
//   /play      the player app (phone)
//
// During development, Vite runs *inside* this server as middleware, so the DM
// console, the player app and the API all share one address. That matters in
// Step 6: a Cloudflare Tunnel exposes a single address, and phones need to
// reach everything through it.

import { createServer } from 'node:http';
import { fileURLToPath } from 'node:url';
import express from 'express';
import { createServer as createViteServer } from 'vite';
import type { HealthResponse } from '@ur/shared/types';
import { attachRealtime } from './realtime.ts';

// Configuration comes from the environment (.env), never hard-coded paths.
const port = Number(process.env.PORT ?? 3000);

// Folder paths are worked out relative to this file, so they work on any machine.
const clientRoot = fileURLToPath(new URL('../../client', import.meta.url));

const app = express();
const httpServer = createServer(app);

app.get('/api/health', (_req, res) => {
  const body: HealthResponse = { ok: true, serverTime: new Date().toISOString() };
  res.json(body);
});

// The counter lives in memory for now, so it resets when the server restarts.
// Step 3 stores it in the database.
attachRealtime(httpServer);

// Vite turns the React/TypeScript client code into something the browser can
// run, and reloads the page when files change. `hmr.server` lets its live-reload
// connection share our port instead of opening a second one.
const vite = await createViteServer({
  root: clientRoot,
  configFile: fileURLToPath(new URL('../../client/vite.config.ts', import.meta.url)),
  // Load the config with Node's own TypeScript support. The default loader writes
  // a temporary copy of the config into node_modules, which Node's --watch mode
  // sees as a change and restarts the server forever.
  configLoader: 'native',
  server: { middlewareMode: true, hmr: { server: httpServer } },
  appType: 'spa',
});
app.use(vite.middlewares);

httpServer.listen(port, () => {
  console.log(`\nThe Unwritten Realms server is running.`);
  console.log(`  DM console:  http://localhost:${port}/dm`);
  console.log(`  Player app:  http://localhost:${port}/play\n`);
});
