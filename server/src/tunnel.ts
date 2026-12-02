// Cloudflare quick tunnel (Step 6). `cloudflared` makes a temporary public
// https address that forwards to this laptop, so phones on any network
// (including mobile data) can reach the game. No Cloudflare account needed.
// The address changes every time the tunnel starts.

import { spawn, type ChildProcess } from 'node:child_process';
import { existsSync } from 'node:fs';

/** Where cloudflared usually lives on Windows, in case it isn't on PATH. */
const KNOWN_PATHS = ['C:\\Program Files (x86)\\cloudflared\\cloudflared.exe', 'C:\\Program Files\\cloudflared\\cloudflared.exe'];

function cloudflaredCommand(): string {
  if (process.env.CLOUDFLARED_PATH) return process.env.CLOUDFLARED_PATH;
  return KNOWN_PATHS.find((p) => existsSync(p)) ?? 'cloudflared';
}

export function startTunnel(port: number, onUrl: (url: string) => void): ChildProcess {
  const child = spawn(cloudflaredCommand(), ['tunnel', '--no-autoupdate', '--url', `http://localhost:${port}`], {
    stdio: ['ignore', 'pipe', 'pipe'],
  });

  let found = false;
  const scan = (chunk: Buffer) => {
    const match = chunk.toString().match(/https:\/\/[a-z0-9-]+\.trycloudflare\.com/);
    if (match && !found) {
      found = true;
      onUrl(match[0]);
    }
  };
  child.stdout.on('data', scan);
  child.stderr.on('data', scan); // cloudflared prints its address on stderr

  child.on('error', (err) => {
    console.error(`\nCould not start cloudflared (${err.message}). Phones outside this Wi-Fi won't be able to join.`);
  });
  child.on('exit', (code) => {
    if (code !== null && code !== 0) console.error(`\ncloudflared stopped (exit code ${code}). The public address no longer works.`);
  });
  return child;
}
