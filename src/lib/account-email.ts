import { createHash, randomBytes } from "node:crypto";
import type { PoolClient, Pool } from "pg";

type Queryable = Pick<Pool | PoolClient, "query">;
const digest = (value: string) => createHash("sha256").update(value).digest("hex");
const validToken = (s: string) => /^[A-Za-z0-9_-]{43}$/.test(s);
const validCode = (s: string) => /^[A-Za-z0-9_-]{16}$/.test(s);

/** Canonical account email; do not strip plus aliases/dots or truncate addresses. */
export function normalizeEmail(value: string): string | null {
  const v = value.trim().toLowerCase();
  // The current SMTP transport does not support SMTPUTF8 or quoted mailbox syntax.
  return v.length <= 160 && /^[a-z0-9!#$%&'*+/=?^_`{|}~.-]+@[a-z0-9.-]+\.[a-z]{2,}$/.test(v) ? v : null;
}

/** Never put a reset token in a link derived from an untrusted request Host header. */
export function recoveryOrigin(configured = process.env.SITE_URL): string {
  if (configured) {
    try {
      const url = new URL(configured);
      if (url.protocol === "https:" && !url.username && !url.password && !url.search && !url.hash && url.pathname === "/") return url.origin;
    } catch { /* use the canonical public site */ }
  }
  return "https://pharmavault.ir";
}

export function maskAccountMobile(value: string): string {
  return value.length > 5 ? value.slice(0, 3) + "••••" + value.slice(-2) : "••••";
}

/** Shared lock for every application insert (public and admin), held until transaction commit.
 * Separate lookup statement after locking gives a fresh READ COMMITTED snapshot.
 * Legacy duplicates are left alone, but no additional account can use that address.
 */
type NewUser = { email: string | null; mobile: string; name: string; passwordHash: string; kind: string; org: string | null; referredBy?: string | null; verificationCode?: string };
type InsertResult = { id: string } | { error: "email" | "takenEmail" | "taken" | "emailCode" };
export async function insertUniqueEmailUser(client: PoolClient, input: NewUser): Promise<InsertResult> {
  const email = input.email === null ? null : normalizeEmail(input.email);
  if (input.email !== null && !email) return { error: "email" };
  if (email) {
    await client.query("select pg_advisory_xact_lock(hashtextextended($1, 172695186))", [email]);
    if (input.verificationCode !== undefined) {
      if (!validCode(input.verificationCode)) return { error: "emailCode" };
      const code = await client.query("select 1 from registration_email_codes where email = $1 and code_hash = $2 and expires_at > now() for update", [email, digest(input.verificationCode)]);
      if (!code.rows.length) return { error: "emailCode" };
    }
    const existing = await client.query("select id from users where lower(btrim(email)) = $1", [email]);
    if (existing.rows.length) return { error: "takenEmail" };
  }
  const { rows } = await client.query<{ id: string }>(
    `insert into users (mobile, name, password_hash, email, kind, org, referred_by, email_verified_at)
     values ($1, $2, $3, $4, $5, $6, $7, case when $8::boolean then clock_timestamp() else null end)
     on conflict (mobile) do nothing returning id`,
    [input.mobile, input.name, input.passwordHash, email, input.kind, input.org, input.referredBy ?? null, input.verificationCode !== undefined],
  );
  if (!rows[0]) return { error: "taken" };
  if (email && input.verificationCode !== undefined) await client.query("delete from registration_email_codes where email = $1", [email]);
  return { id: rows[0].id };
}

/** A 96-bit, copy/paste code. Store only the hash; enforce durable cooldown even across processes. */
export async function issueRegistrationCode(client: Queryable, email: string): Promise<string | null> {
  await client.query("delete from registration_email_codes where expires_at <= now()");
  const code = randomBytes(12).toString("base64url");
  const { rows } = await client.query(
    `insert into registration_email_codes (email, code_hash, sent_at, expires_at)
     values ($1, $2, now(), now() + interval '15 minutes')
     on conflict (email) do update set code_hash = excluded.code_hash, sent_at = excluded.sent_at, expires_at = excluded.expires_at
     where registration_email_codes.sent_at < now() - interval '1 minute' returning email`,
    [email, digest(code)],
  );
  return rows.length ? code : null;
}

export async function issueRecoveryLink(client: PoolClient, email: string): Promise<string | null> {
  await client.query("select pg_advisory_xact_lock(hashtextextended($1, 90283421))", [email]);
  const recent = await client.query("select 1 from email_recovery_links where email = $1 and created_at > now() - interval '1 minute' limit 1", [email]);
  if (recent.rows.length) return null;
  const count = await client.query<{ n: number }>("select count(*)::int as n from email_recovery_links where email = $1 and expires_at > now()", [email]);
  if ((count.rows[0]?.n ?? 0) >= 5) return null;
  const token = randomBytes(32).toString("base64url");
  await client.query("delete from email_recovery_links where expires_at <= now()");
  await client.query("insert into email_recovery_links (token_hash, email, created_at, expires_at) values ($1, $2, clock_timestamp(), now() + interval '1 hour')", [digest(token), email]);
  return token;
}

export type RecoveryChoice = { id: string; name: string; mobile: string };

/** Proof of inbox ownership gates the account list. No arbitrary limit; blocked and new
 * accounts, different email addresses and previously reset passwords are excluded.
 * A link remains usable for each other eligible account until it expires.
 */
export async function chooseRecoveryAccounts(client: Queryable, token: string): Promise<RecoveryChoice[]> {
  if (!validToken(token)) return [];
  const { rows } = await client.query<RecoveryChoice>(
    `select u.id, u.name, u.mobile from email_recovery_links r join users u on lower(btrim(u.email)) = r.email
     where r.token_hash = $1 and r.expires_at > now() and not u.blocked and u.created_at <= r.created_at
       and (u.password_changed_at is null or u.password_changed_at < r.created_at)
     order by u.id`,
    [digest(token)],
  );
  return rows.map((u) => ({ ...u, mobile: maskAccountMobile(u.mobile) }));
}

/** One atomic conditional update per selected account. A second concurrent submission
 * rechecks password_changed_at after the row lock and can never consume it twice.
 * Explicitly compare email, status, expiry and creation time at redemption, not just page render.
 * Call within a transaction so session and legacy reset-token revocation are atomic.
 */
export async function resetEmailAccount(client: PoolClient, token: string, userId: string, passwordHash: string): Promise<string | null> {
  if (!validToken(token) || !/^\d{1,19}$/.test(userId)) return null;
  const { rows } = await client.query<{ id: string }>(
    `update users u set password_hash = $3, failed_logins = 0, locked_until = null, password_changed_at = clock_timestamp(), email_verified_at = coalesce(u.email_verified_at, clock_timestamp())
     from email_recovery_links r
     where r.token_hash = $1 and u.id::text = $2 and lower(btrim(u.email)) = r.email and r.expires_at > now()
       and not u.blocked and u.created_at <= r.created_at and (u.password_changed_at is null or u.password_changed_at < r.created_at)
     returning u.id`,
    [digest(token), userId, passwordHash],
  );
  const id = rows[0]?.id ?? null;
  if (id) {
    await client.query("delete from password_resets where user_id = $1", [id]);
    await client.query("delete from sessions where user_id = $1", [id]);
  }
  return id;
}
