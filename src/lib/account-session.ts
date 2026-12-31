import type { PoolClient } from "pg";

export type SessionResult = "ok" | "invalid" | "blocked" | "locked";
export type SessionChannel = "web" | "mobile";

type VerifiedSession = {
  userId: string;
  verifiedHash: string;
  tokenHash: string;
  ip: string | null;
  userAgent: string | null;
  gid: string | null;
  days: number;
  /** Website cookie session or mobile Bearer session. Defaults to web. */
  channel?: SessionChannel;
};

/** SQL that replaces only the previous session of the same channel. IP is not part of the match. */
export const REPLACE_CHANNEL_SESSION_SQL =
  "delete from sessions where user_id = $1 and coalesce(channel, 'web') = $2";

/** Called inside a transaction, with the exact hash that was verified or newly
 * stored. The row lock serializes session creation against all password
 * updates and account blocking. A stale check must not create a new session
 * after a reset has committed or clear the newer account's failed attempts.
 *
 * A new login replaces only the previous session of the same channel, so the
 * website and the app can stay signed in together. Sessions are not bound to IP.
 */
export async function createVerifiedSession(client: PoolClient, info: VerifiedSession): Promise<SessionResult> {
  const { rows } = await client.query<{ password_hash: string; blocked: boolean; locked: boolean }>(
    "select password_hash, blocked, coalesce(locked_until > now(), false) as locked from users where id = $1 for update",
    [info.userId],
  );
  const user = rows[0];
  if (!user || user.password_hash !== info.verifiedHash) return "invalid";
  if (user.blocked) return "blocked";
  if (user.locked) return "locked";
  const channel: SessionChannel = info.channel === "mobile" ? "mobile" : "web";
  await client.query("update users set failed_logins = 0, locked_until = null where id = $1", [info.userId]);
  await client.query(REPLACE_CHANNEL_SESSION_SQL, [info.userId, channel]);
  await client.query(
    `insert into sessions (token_hash, user_id, ip, user_agent, expires_at, gid, channel)
     values ($1, $2, $3, $4, now() + make_interval(days => $5), $6, $7)`,
    [info.tokenHash, info.userId, info.ip, info.userAgent, info.days, info.gid, channel],
  );
  return "ok";
}
