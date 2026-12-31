import { createHash, randomBytes } from "node:crypto";
import type { Pool } from "pg";
import { cache } from "react";
import { cookies, headers } from "next/headers";
import { databaseConfigured, db, transaction } from "./db";
import { createVerifiedSession, type SessionResult } from "./account-session";
import { markBlockedDevice } from "./blocked-devices";
import { GUEST_COOKIE } from "./guest-cookie";
import { allow } from "./rate-limit";
import { hashPassword, isStoredPassword, newPasswordError, verifyPassword, PASSWORD_VERIFY_MAX } from "./password";

export { hashPassword };

const SESSION_COOKIE = "pv_session";
const SESSION_DAYS = 30;
const MAX_FAILED_LOGINS = 5;
const LOCK_MINUTES = 15;

export type User = { id: string; mobile: string; name: string; isAdmin: boolean };

export { normalizeMobile } from "./account-phone";
import { adminMobile, normalizeMobile } from "./account-phone";

/** Mobiles listed in ADMIN_MOBILES (comma separated) can open the admin page. */
const isAdminMobile = (mobile: string): boolean =>
  (process.env.ADMIN_MOBILES ?? "")
    .split(/[,\s]+/)
    .map(adminMobile)
    .includes(mobile);

const sha256 = (value: string) => createHash("sha256").update(value).digest("hex");

/** Counts a wrong password the same way sign-in does, and locks the account after repeated failures. */
async function recordFailedPassword(pool: Pool, userId: string, checkedHash: string): Promise<void> {
  await pool.query(
    `update users set failed_logins = failed_logins + 1,
       locked_until = case when failed_logins + 1 >= $2 then now() + make_interval(mins => $3) else locked_until end
     where id = $1 and password_hash = $4`,
    [userId, MAX_FAILED_LOGINS, LOCK_MINUTES, checkedHash],
  );
}

async function clientInfo() {
  const h = await headers();
  return {
    ip: h.get("x-forwarded-for")?.split(",")[0]?.trim() || h.get("x-real-ip") || null,
    userAgent: h.get("user-agent")?.slice(0, 300) ?? null,
    secure: h.get("x-forwarded-proto") === "https",
  };
}

/**
 * Signs the user in on this device and signs them out everywhere else:
 * a licence allows one website session and one mobile session at the same time.
 * A new website login replaces only the previous website session.
 */
export async function startSession(userId: string, verifiedHash: string): Promise<SessionResult> {
  const token = randomBytes(32).toString("base64url");
  const { ip, userAgent, secure } = await clientInfo();
  const gid = (await cookies()).get(GUEST_COOKIE)?.value ?? null;
  const result = await transaction((client) => createVerifiedSession(client, {
    userId, verifiedHash, tokenHash: sha256(token), ip, userAgent, gid, days: SESSION_DAYS, channel: "web",
  }));
  if (result !== "ok") return result;
  (await cookies()).set(SESSION_COOKIE, token, {
    httpOnly: true,
    sameSite: "lax",
    secure,
    path: "/",
    maxAge: SESSION_DAYS * 24 * 60 * 60,
  });
  return "ok";
}

export async function endSession(): Promise<void> {
  const store = await cookies();
  const token = store.get(SESSION_COOKIE)?.value;
  if (token && databaseConfigured()) {
    await (await db()).query("delete from sessions where token_hash = $1", [sha256(token)]);
  }
  store.delete(SESSION_COOKIE);
}

const SESSION_TOKEN = /^[A-Za-z0-9_-]{43}$/;

/** Cookie first (the website), then `Authorization: Bearer` (the mobile app). */
async function requestSessionToken(): Promise<string | undefined> {
  const cookie = (await cookies()).get(SESSION_COOKIE)?.value;
  if (cookie) return cookie;
  const header = (await headers()).get("authorization") ?? "";
  const match = /^Bearer\s+(\S+)$/i.exec(header);
  const token = match?.[1];
  return token && SESSION_TOKEN.test(token) ? token : undefined;
}

/** The signed-in user for this request, or null. Reads the session cookie or a Bearer token. */
export const getUser = cache(async (): Promise<User | null> => {
  const token = await requestSessionToken();
  if (!token || !databaseConfigured()) return null;
  const { rows } = await (await db()).query<{ id: string; mobile: string; name: string; blocked: boolean }>(
    `select u.id, u.mobile, u.name, u.blocked from sessions s join users u on u.id = s.user_id
     where s.token_hash = $1 and s.expires_at > now()`,
    [sha256(token)],
  );
  const row = rows[0];
  if (!row) return null;
  if (row.blocked) {
    // A blocked account still holding a session: lock this browser out of the whole site.
    await markBlockedDevice((await cookies()).get(GUEST_COOKIE)?.value, row.id);
    return null;
  }
  return { id: row.id, mobile: row.mobile, name: row.name, isAdmin: isAdminMobile(row.mobile) };
});

export type LoginResult = "ok" | "invalid" | "locked" | "blocked";

/** Checks the password, locking the account for a while after repeated failures. */
export async function checkLogin(mobile: string, password: string): Promise<
  { result: "ok"; userId: string; passwordHash: string } | { result: Exclude<LoginResult, "ok"> }
> {
  const pool = await db();
  const { rows } = await pool.query<{ id: string; password_hash: string; locked: boolean; blocked: boolean }>(
    "select id, password_hash, coalesce(locked_until > now(), false) as locked, blocked from users where mobile = $1",
    [mobile],
  );
  const user = rows[0];
  if (!user) {
    // Same work as a real check, so timing doesn't reveal which mobiles exist.
    await hashPassword(password);
    return { result: "invalid" };
  }
  if (user.blocked) {
    await markBlockedDevice((await cookies()).get(GUEST_COOKIE)?.value, user.id);
    return { result: "blocked" };
  }
  if (user.locked) return { result: "locked" };
  if (!(await verifyPassword(password, user.password_hash))) {
    await recordFailedPassword(pool, user.id, user.password_hash);
    return { result: "invalid" };
  }
  return { result: "ok", userId: user.id, passwordHash: user.password_hash };
}

/**
 * Mobile sign-in: email or Iranian/international mobile, same password rules as the website.
 * Several accounts may share an email; that case is reported so the app can ask for the mobile.
 */
export async function checkLoginIdentifier(identifier: string, password: string): Promise<
  { result: "ok"; userId: string; passwordHash: string } | { result: Exclude<LoginResult, "ok"> | "ambiguous" }
> {
  const trimmed = identifier.trim();
  const mobile = normalizeMobile(trimmed);
  if (mobile) return checkLogin(mobile, password);
  const email = trimmed.toLowerCase();
  if (!email.includes("@") || email.length > 160) {
    await hashPassword(password);
    return { result: "invalid" };
  }
  const pool = await db();
  const { rows } = await pool.query<{ mobile: string }>(
    "select mobile from users where lower(btrim(email)) = $1 order by id",
    [email],
  );
  if (rows.length === 0) {
    await hashPassword(password);
    return { result: "invalid" };
  }
  if (rows.length > 1) return { result: "ambiguous" };
  return checkLogin(rows[0].mobile, password);
}

/**
 * Creates a mobile session and returns the raw token for the app.
 * Replaces only the previous mobile session. The website session stays open.
 * The token is not written to a cookie. The session is not bound to an IP.
 */
export async function startMobileSession(userId: string, verifiedHash: string): Promise<
  { result: "ok"; token: string } | { result: Exclude<SessionResult, "ok"> }
> {
  const token = randomBytes(32).toString("base64url");
  const { ip, userAgent } = await clientInfo();
  const result = await transaction((client) => createVerifiedSession(client, {
    userId, verifiedHash, tokenHash: sha256(token), ip, userAgent, gid: null, days: SESSION_DAYS, channel: "mobile",
  }));
  if (result !== "ok") return { result };
  return { result: "ok", token };
}

/** Ends the session identified by the Bearer token or the cookie. */
export async function endRequestSession(): Promise<void> {
  const token = await requestSessionToken();
  if (token && databaseConfigured()) {
    await (await db()).query("delete from sessions where token_hash = $1", [sha256(token)]);
  }
  try {
    (await cookies()).delete(SESSION_COOKIE);
  } catch {
    /* Route handlers that never set a cookie can ignore this. */
  }
}

export type PasswordChangeResult = "ok" | "invalid" | "locked" | "same" | "none" | "blocked" | "limited" | "short" | "long";

/**
 * Replaces the signed-in user's own password.
 * The current password is checked with the same scrypt hash as sign-in. Wrong attempts use the
 * sign-in lock (5 failures, 15 minutes) plus a short in-memory burst limit. Nothing here is logged.
 * On success this browser's session stays; every other session and any reset link is deleted.
 */
export async function changeOwnPassword(userId: string, currentPassword: string, newPassword: string): Promise<PasswordChangeResult> {
  const size = newPasswordError(newPassword);
  if (size) return size;

  const pool = await db();
  const { rows } = await pool.query<{ password_hash: string | null; locked: boolean; blocked: boolean }>(
    "select password_hash, coalesce(locked_until > now(), false) as locked, blocked from users where id = $1",
    [userId],
  );
  const user = rows[0];
  if (!user) return "invalid";
  if (user.blocked) return "blocked";
  if (user.locked) return "locked";
  // Eight tries per lock window, so a burst stops even before the database counter commits.
  if (!allow(`pw-change:${userId}`, 8, LOCK_MINUTES * 60_000)) return "limited";

  if (!isStoredPassword(user.password_hash)) {
    // Same cost as a real check, then tell the caller there is nothing to change.
    await hashPassword("password-change");
    return "none";
  }
  const tooLong = currentPassword.length > PASSWORD_VERIFY_MAX;
  if (tooLong || !(await verifyPassword(currentPassword, user.password_hash))) {
    await recordFailedPassword(pool, userId, user.password_hash);
    return "invalid";
  }
  if (currentPassword === newPassword) {
    await pool.query("update users set failed_logins = 0, locked_until = null where id = $1 and password_hash = $2", [userId, user.password_hash]);
    return "same";
  }

  const nextHash = await hashPassword(newPassword);
  const token = (await cookies()).get(SESSION_COOKIE)?.value;
  const keep = token ? sha256(token) : null;
  const changed = await transaction(async (client) => {
    const updated = await client.query(
      `update users set password_hash = $2, failed_logins = 0, locked_until = null, password_changed_at = clock_timestamp()
       where id = $1 and password_hash = $3 and not blocked
       returning id`,
      [userId, nextHash, user.password_hash],
    );
    if (!updated.rows[0]) return false;
    if (keep) await client.query("delete from sessions where user_id = $1 and token_hash <> $2", [userId, keep]);
    else await client.query("delete from sessions where user_id = $1", [userId]);
    await client.query("delete from password_resets where user_id = $1", [userId]);
    return true;
  });
  return changed ? "ok" : "invalid";
}

/** False for an account with no scrypt password (for example a future OTP-only account). */
export async function userHasPassword(userId: string): Promise<boolean> {
  if (!databaseConfigured()) return false;
  const { rows } = await (await db()).query<{ password_hash: string | null }>("select password_hash from users where id = $1", [userId]);
  return isStoredPassword(rows[0]?.password_hash);
}

const RESET_MINUTES = 60;

/** A one-time password-reset link token for the user, valid for an hour; only its hash is stored. */
export async function createPasswordReset(userId: string): Promise<string> {
  const token = randomBytes(32).toString("base64url");
  const pool = await db();
  await pool.query("delete from password_resets where user_id = $1 or expires_at < now()", [userId]);
  await pool.query("insert into password_resets (token_hash, user_id, expires_at) values ($1, $2, now() + make_interval(mins => $3))", [
    sha256(token),
    userId,
    RESET_MINUTES,
  ]);
  return token;
}

/** Whether a reset link is still usable. */
export async function resetTokenValid(token: string): Promise<boolean> {
  if (!token || !databaseConfigured()) return false;
  const { rows } = await (await db()).query(
    `select 1 from password_resets r join users u on u.id = r.user_id
     where r.token_hash = $1 and not r.used and r.expires_at > now() and not u.blocked
       and (u.password_changed_at is null or u.password_changed_at < r.created_at)`, [sha256(token)]);
  return rows.length > 0;
}

/** Legacy individual link: redemption and user/session changes are one transaction. */
export async function applyPasswordReset(token: string, passwordHash: string): Promise<string | null> {
  if (!/^[A-Za-z0-9_-]{43}$/.test(token)) return null;
  return transaction(async (client) => {
    const { rows } = await client.query<{ id: string }>(
      `update users u set password_hash = $2, failed_logins = 0, locked_until = null, password_changed_at = clock_timestamp()
       from password_resets r where r.token_hash = $1 and not r.used and r.expires_at > now()
         and u.id = r.user_id and not u.blocked and (u.password_changed_at is null or u.password_changed_at < r.created_at)
       returning u.id`, [sha256(token), passwordHash]);
    const userId = rows[0]?.id;
    if (!userId) return null;
    await client.query("delete from password_resets where user_id = $1", [userId]);
    await client.query("delete from sessions where user_id = $1", [userId]);
    return userId;
  });
}
