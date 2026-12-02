// The game server. One process, one port, serving:
//   /api/...     the server's own endpoints
//   /socket.io   live two-way connections (see realtime.ts)
//   /dm          the DM console (laptop)
//   /play        the player app (phone)
//
// Development (`npm run dev`): Vite runs inside this server and live-reloads.
// Play night (`npm run play`): the client is pre-built (fast on phones) and a
// Cloudflare tunnel gives phones a public address.

import { mkdirSync } from 'node:fs';
import { createServer } from 'node:http';
import { networkInterfaces } from 'node:os';
import { fileURLToPath } from 'node:url';
import express from 'express';
import type { HealthResponse } from '@ur/shared/types';
import { BotRunner } from './bots.ts';
import { openStore } from './db.ts';
import { Hub } from './realtime.ts';
import { startTunnel } from './tunnel.ts';

// Configuration comes from the environment (.env), never hard-coded paths.
const port = Number(process.env.PORT ?? 3000);
const production = process.env.NODE_ENV === 'production';
const useTunnel = process.env.TUNNEL === '1';
const dataDir = process.env.DATA_DIR ?? fileURLToPath(new URL('../data', import.meta.url));
const clientRoot = fileURLToPath(new URL('../../client', import.meta.url));

/** This laptop's address on the local Wi-Fi, for phones on the same network. */
function lanAddress(): string {
  for (const list of Object.values(networkInterfaces())) {
    for (const net of list ?? []) {
      if (net.family === 'IPv4' && !net.internal && !net.address.startsWith('169.254')) return net.address;
    }
  }
  return 'localhost';
}

let publicUrl = process.env.PUBLIC_URL ?? `http://${lanAddress()}:${port}`;

mkdirSync(dataDir, { recursive: true });
const store = openStore(`${dataDir}/game.sqlite`);

const app = express();
const httpServer = createServer(app);

app.get('/api/health', (_req, res) => {
  const body: HealthResponse = { ok: true, serverTime: new Date().toISOString() };
  res.json(body);
});

const hub = new Hub(httpServer, {
  store,
  dmPasswordHash: process.env.DM_PASSWORD_HASH ?? '',
  publicUrl: () => publicUrl,
});
new BotRunner(hub);

if (production) {
  // Serve the pre-built client; any page address falls back to index.html.
  const dist = `${clientRoot}/dist`;
  app.use(express.static(dist, { maxAge: '1h', index: false }));
  app.get(/^\/(?!api|socket\.io).*/, (_req, res) => res.sendFile(`${dist}/index.html`));
} else {
  // Loaded only in development: Vite isn't needed (or installed) on play night.
  const { createServer: createViteServer } = await import('vite');
  const vite = await createViteServer({
    root: clientRoot,
    configFile: `${clientRoot}/vite.config.ts`,
    // Load the config with Node's own TypeScript support. The default loader
    // writes a temporary copy into node_modules, which --watch sees as a change.
    configLoader: 'native',
    server: { middlewareMode: true, hmr: { server: httpServer }, allowedHosts: true },
    appType: 'spa',
  });
  app.use(vite.middlewares);
}

httpServer.listen(port, () => {
  console.log(`\nThe Unwritten Realms server is running${production ? ' (play mode)' : ''}.`);
  console.log(`  DM console:  http://localhost:${port}/dm`);
  console.log(`  Player app:  http://localhost:${port}/play  (same Wi-Fi: ${publicUrl}/play)`);
  if (!process.env.DM_PASSWORD_HASH) console.log('  ! No DM password set. Run: npm run dm-password -- yourpassword');
  if (useTunnel) {
    console.log('  Starting the Cloudflare tunnel for phones on any network...');
    const child = startTunnel(port, (url) => {
      publicUrl = url;
      console.log(`\n  Public address: ${url}`);
      console.log('  The QR code on the DM console now points there.\n');
      hub.broadcast();
    });
    const stop = () => child.kill();
    process.on('exit', stop);
  }
  console.log('');
});

// Save a final snapshot when the server is stopped with Ctrl+C.
for (const signal of ['SIGINT', 'SIGTERM'] as const) {
  process.on(signal, () => {
    void hub.close();
    store.close();
    process.exit(0);
  });
}
