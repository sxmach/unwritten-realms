// DM sign-in. The DM password is stored only as a hash in .env (DM_PASSWORD_HASH),
// made with `npm run dm-password -- <new password>`. A hash can check a password
// but can't be turned back into it, so .env never holds the password itself.

import { createHmac, randomBytes, scryptSync, timingSafeEqual } from 'node:crypto';

export function hashPassword(password: string): string {
  const salt = randomBytes(16).toString('hex');
  const hash = scryptSync(password, salt, 32).toString('hex');
  return `scrypt:${salt}:${hash}`;
}

export function checkPassword(password: string, stored: string): boolean {
  const [scheme, salt, hash] = stored.split(':');
  if (scheme !== 'scrypt' || !salt || !hash) return false;
  const candidate = scryptSync(password, salt, 32);
  const expected = Buffer.from(hash, 'hex');
  return candidate.length === expected.length && timingSafeEqual(candidate, expected);
}

/**
 * The DM's sign-in token, kept by the DM's browser so a reload stays signed in.
 * It is derived from the password hash, so it keeps working after a server
 * restart and stops working as soon as the password changes.
 */
export function dmToken(storedHash: string): string {
  return createHmac('sha256', storedHash).update('unwritten-realms:dm').digest('base64url');
}

export function checkDmToken(token: string, storedHash: string): boolean {
  const expected = Buffer.from(dmToken(storedHash));
  const given = Buffer.from(token);
  return given.length === expected.length && timingSafeEqual(given, expected);
}
