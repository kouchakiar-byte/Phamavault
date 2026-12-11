import { randomBytes, scrypt, timingSafeEqual } from "node:crypto";
import { promisify } from "node:util";

const scryptAsync = promisify(scrypt) as (password: string, salt: Buffer, keylen: number) => Promise<Buffer>;

/** Same minimum as sign-up, the reset link and the admin password form. */
export const PASSWORD_MIN_LENGTH = 8;

/**
 * Longest password the change form will store. Sign-up has no maximum; this
 * stops an oversized body from reaching scrypt. The error text in
 * src/content/account.ts names this same number.
 */
export const PASSWORD_MAX_LENGTH = 256;

/** Never pass a longer string to scrypt, including when checking the current password. */
export const PASSWORD_VERIFY_MAX = 4096;

export function newPasswordError(password: string): "short" | "long" | null {
  if (password.length < PASSWORD_MIN_LENGTH) return "short";
  if (password.length > PASSWORD_MAX_LENGTH) return "long";
  return null;
}

/** A scrypt hash this app produced (`scrypt$salt$hash`), not an empty or foreign value. */
export function isStoredPassword(stored: string | null | undefined): stored is string {
  if (!stored) return false;
  const parts = stored.split("$");
  if (parts.length !== 3) return false;
  const [scheme, salt, hash] = parts;
  if (scheme !== "scrypt" || !salt || !hash) return false;
  return Buffer.from(salt, "base64").length >= 8 && Buffer.from(hash, "base64").length >= 16;
}

export async function hashPassword(password: string): Promise<string> {
  const salt = randomBytes(16);
  const hash = await scryptAsync(password, salt, 64);
  return `scrypt$${salt.toString("base64")}$${hash.toString("base64")}`;
}

/** Checks a password against a stored scrypt hash. Malformed hashes are simply not a match. */
export async function verifyPassword(password: string, stored: string): Promise<boolean> {
  if (!isStoredPassword(stored)) return false;
  const [, salt, hash] = stored.split("$");
  try {
    const expected = Buffer.from(hash!, "base64");
    const actual = await scryptAsync(password, Buffer.from(salt!, "base64"), expected.length);
    if (actual.length !== expected.length) return false;
    return timingSafeEqual(actual, expected);
  } catch {
    return false;
  }
}
