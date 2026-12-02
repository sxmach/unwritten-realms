// Set the DM password:  npm run dm-password -- <new password>
// Stores only a hash of it in .env (DM_PASSWORD_HASH). Restart the server afterwards.

import { existsSync, readFileSync, writeFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { hashPassword } from '../auth.ts';

const password = process.argv[2];
if (!password || password.length < 4) {
  console.error('Usage: npm run dm-password -- <new password>   (at least 4 characters)');
  process.exit(1);
}

const envPath = fileURLToPath(new URL('../../../.env', import.meta.url));
const examplePath = fileURLToPath(new URL('../../../.env.example', import.meta.url));
let text = existsSync(envPath) ? readFileSync(envPath, 'utf8') : existsSync(examplePath) ? readFileSync(examplePath, 'utf8') : '';
const line = `DM_PASSWORD_HASH=${hashPassword(password)}`;
text = /^DM_PASSWORD_HASH=.*$/m.test(text) ? text.replace(/^DM_PASSWORD_HASH=.*$/m, line) : `${text.trimEnd()}\n${line}\n`;
writeFileSync(envPath, text);
console.log('DM password saved (as a hash) in .env. Restart the server to use it.');
