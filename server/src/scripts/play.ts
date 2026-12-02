// Play night:  npm run play
//   1. builds the client (small, fast files for phones),
//   2. starts the server in play mode,
//   3. opens a Cloudflare tunnel so phones anywhere can join (the QR code uses it).
//
// Options:  npm run play -- --no-build    skip step 1 (if nothing changed)
//           npm run play -- --no-tunnel   phones on the same Wi-Fi only
//
// Written as a script (instead of "NODE_ENV=production ..." in package.json)
// because that syntax doesn't work in Windows PowerShell.

import { spawn, spawnSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';

const root = fileURLToPath(new URL('../../../', import.meta.url));
const args = new Set(process.argv.slice(2));
const npm = process.platform === 'win32' ? 'npm.cmd' : 'npm';

if (!args.has('--no-build')) {
  console.log('Building the client…');
  const build = spawnSync(npm, ['run', 'build', '-w', 'client'], { cwd: root, stdio: 'inherit', shell: process.platform === 'win32' });
  if (build.status !== 0) {
    console.error('The client build failed. See the errors above.');
    process.exit(1);
  }
}

const server = spawn(process.execPath, ['--env-file-if-exists=.env', 'server/src/index.ts'], {
  cwd: root,
  stdio: 'inherit',
  env: { ...process.env, NODE_ENV: 'production', TUNNEL: args.has('--no-tunnel') ? '0' : '1' },
});

// Pass Ctrl+C on to the server so it can save a snapshot before it stops.
for (const sig of ['SIGINT', 'SIGTERM'] as const) process.on(sig, () => server.kill(sig));
server.on('exit', (code) => process.exit(code ?? 0));
