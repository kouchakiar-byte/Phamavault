import type { PoolClient } from "pg";

export type SessionResult = "ok" | "invalid" | "blocked" | "locked";
type VerifiedSession = {
  userId: string;
  verifiedHash: string;
  tokenHash: string;
  ip: string | null;
  userAgent: string | null;
  gid: string | null;
  days: number;
};

/** Called inside a transaction, with the exact hash that was verified or newly
 * stored. The row lock serializes session creation against all password
 * updates and account blocking. A stale check must not create a new session
 * after a reset has committed or clear the newer account's failed attempts.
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
  await client.query("update users set failed_logins = 0, locked_until = null where id = $1", [info.userId]);
  await client.query("delete from sessions where user_id = $1", [info.userId]);
  await client.query(
    `insert into sessions (token_hash, user_id, ip, user_agent, expires_at, gid)
     values ($1, $2, $3, $4, now() + make_interval(days => $5), $6)`,
    [info.tokenHash, info.userId, info.ip, info.userAgent, info.days, info.gid],
  );
  return "ok";
}
