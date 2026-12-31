import { Pool, type PoolClient } from "pg";

/**
 * Tables for accounts, sessions, orders, subscriptions and catalog updates. Created on first
 * use, so a fresh PostgreSQL database needs no manual migration.
 * Amounts are in Toman; mobiles are stored as 09xxxxxxxxx.
 */
const SCHEMA = `
create table if not exists users (
  id bigserial primary key,
  mobile text not null unique,
  name text not null,
  password_hash text not null,
  failed_logins int not null default 0,
  locked_until timestamptz,
  created_at timestamptz not null default now()
);
create table if not exists sessions (
  token_hash text primary key,
  user_id bigint not null references users(id) on delete cascade,
  ip text,
  user_agent text,
  created_at timestamptz not null default now(),
  expires_at timestamptz not null
);
create index if not exists sessions_user_idx on sessions(user_id);
-- The browser (pv_gid cookie) of each session, so blocking an account can lock its browsers out.
alter table sessions add column if not exists gid text;
-- One web session and one mobile session may stay open together. Existing rows are web sessions.
alter table sessions add column if not exists channel text not null default 'web';
create table if not exists blocked_devices (
  gid text primary key,
  user_id bigint references users(id) on delete cascade,
  created_at timestamptz not null default now()
);
-- Sign-up details: email (for password recovery), account kind and the company or pharmacy name.
alter table users add column if not exists email text;
-- Existing accounts and shared mailboxes remain intact. New inserts lock and check this canonical address.
alter table users add column if not exists email_verified_at timestamptz;
alter table users add column if not exists password_changed_at timestamptz;
create index if not exists users_email_ci_idx on users(lower(btrim(email)));
create table if not exists registration_email_codes (
  email text primary key,
  code_hash text not null,
  sent_at timestamptz not null,
  expires_at timestamptz not null
);
create table if not exists email_recovery_links (
  token_hash text primary key,
  email text not null,
  created_at timestamptz not null,
  expires_at timestamptz not null
);
create index if not exists email_recovery_expiry_idx on email_recovery_links(expires_at);
create index if not exists email_recovery_recent_idx on email_recovery_links(email, created_at);

alter table users add column if not exists kind text not null default 'individual';
alter table users add column if not exists org text;
-- An admin can block an account: it can no longer sign in and its sessions end.
alter table users add column if not exists blocked boolean not null default false;
alter table users add column if not exists ref_code text unique;
alter table users add column if not exists referred_by bigint references users(id) on delete set null;
create table if not exists password_resets (
  token_hash text primary key,
  user_id bigint not null references users(id) on delete cascade,
  expires_at timestamptz not null,
  used boolean not null default false,
  created_at timestamptz not null default now()
);
-- Handbook PDF downloads: one row per download (repeats from the same address within 10 minutes are not counted).
create table if not exists handbook_downloads (
  id bigserial primary key,
  slug text not null,
  ip_hash text not null,
  user_id bigint references users(id) on delete set null,
  created_at timestamptz not null default now()
);
create index if not exists handbook_downloads_slug_idx on handbook_downloads(slug, created_at desc);
-- What happened to each password-recovery request and test email, so the admin can see why a mail did not arrive.
create table if not exists mail_log (
  id bigserial primary key,
  kind text not null,
  recipient text,
  user_id bigint references users(id) on delete set null,
  ok boolean not null,
  detail text,
  created_at timestamptz not null default now()
);
create index if not exists mail_log_created_idx on mail_log(created_at desc);
create table if not exists subscriptions (
  id bigserial primary key,
  owner_id bigint not null references users(id),
  plan text not null,
  sections text[] not null,
  seats int not null,
  starts_at timestamptz not null,
  ends_at timestamptz not null,
  revoked boolean not null default false,
  created_at timestamptz not null default now()
);
create index if not exists subscriptions_owner_idx on subscriptions(owner_id);
create table if not exists subscription_members (
  subscription_id bigint not null references subscriptions(id) on delete cascade,
  mobile text not null,
  primary key (subscription_id, mobile)
);
create index if not exists subscription_members_mobile_idx on subscription_members(mobile);
create table if not exists orders (
  id bigserial primary key,
  user_id bigint not null references users(id),
  plan text not null,
  sections text[] not null,
  seats int not null,
  months int not null,
  amount bigint not null,
  method text not null,
  status text not null default 'pending',
  locale text not null default 'fa',
  renews bigint references subscriptions(id),
  authority text unique,
  ref_id text,
  card_pan text,
  subscription_id bigint references subscriptions(id),
  note text,
  created_at timestamptz not null default now(),
  paid_at timestamptz
);
create index if not exists orders_user_idx on orders(user_id);
-- Free reading days of signed-in readers without the section: 2 Tehran days per Jalali month.
create table if not exists trial_days (
  user_id bigint not null references users(id) on delete cascade,
  day text not null,
  month text not null,
  ip_hash text,
  created_at timestamptz not null default now(),
  primary key (user_id, day)
);
create index if not exists trial_days_month_idx on trial_days(month, user_id);
-- SOPs a subscriber copied: 10 per Jalali month in each bucket (qa, qc); copying the same SOP again in the month is free.
create table if not exists sop_copies (
  user_id bigint not null references users(id) on delete cascade,
  month text not null,
  bucket text not null,
  code text not null,
  created_at timestamptz not null default now(),
  primary key (user_id, month, code)
);
-- Admin-only gateway tests: a small real payment that checks request, return and verify, and grants nothing.
create table if not exists test_payments (
  id bigserial primary key,
  user_id bigint references users(id) on delete set null,
  amount bigint not null,
  status text not null default 'pending',
  authority text unique,
  ref_id text,
  card_pan text,
  detail text,
  created_at timestamptz not null default now(),
  finished_at timestamptz
);
create table if not exists catalog_entries (
  kind text not null,
  key text not null,
  data jsonb,
  hidden boolean not null default false,
  updated_at timestamptz not null default now(),
  primary key (kind, key)
);
create table if not exists catalog_pending (
  id bigserial primary key,
  kind text not null,
  key text not null,
  data jsonb,
  hide boolean not null default false,
  created_by bigint references users(id),
  created_at timestamptz not null default now(),
  published_at timestamptz
);
create table if not exists catalog_runs (
  day text primary key,
  started_at timestamptz not null default now(),
  finished_at timestamptz,
  published int not null default 0,
  checked int not null default 0,
  unreachable int not null default 0
);
create table if not exists iran_drug_cache (
  term text primary key,
  result jsonb not null,
  fetched_at timestamptz not null default now(),
  asked int not null default 0
);
create table if not exists iran_drug_products (
  product_code text primary key,
  search text not null,
  data jsonb not null,
  seen_at timestamptz not null default now()
);
alter table iran_drug_products add column if not exists first_seen timestamptz not null default now();
create table if not exists iran_drug_seeded (
  term text primary key,
  found int not null default 0,
  at timestamptz not null default now()
);
-- Licensed products kept on the site. A failed sync never deletes rows.
-- price_read_at is the time the current price was read; it stays put when a later read sees the same price.
-- withdrawn_at is set only after a full sync finishes and did not see that IRC.
alter table iran_drug_products add column if not exists price_read_at timestamptz;
alter table iran_drug_products add column if not exists withdrawn_at timestamptz;
alter table iran_drug_products add column if not exists last_sync_id bigint;
create index if not exists iran_drug_products_sync_idx on iran_drug_products (last_sync_id);
create index if not exists iran_drug_products_active_idx on iran_drug_products (product_code) where withdrawn_at is null;
-- One row per generic name the sync has asked the register for, so the nightly pass can re-read the oldest first.
create table if not exists iran_drug_terms (
  term text primary key,
  fetched_at timestamptz,
  products int not null default 0,
  last_sync_id bigint
);
-- One row per sync run: full snapshot or the nightly price refresh.
create table if not exists iran_drug_sync (
  id bigserial primary key,
  started_at timestamptz not null default now(),
  finished_at timestamptz,
  heartbeat_at timestamptz not null default now(),
  status text not null,
  kind text not null,
  strategy text not null default '',
  checkpoint jsonb not null default '{}'::jsonb,
  product_count int not null default 0,
  error text
);
create index if not exists iran_drug_sync_kind_idx on iran_drug_sync (kind, id desc);
create table if not exists page_views (
  id bigserial primary key,
  at timestamptz not null default now(),
  path text not null,
  visitor text not null,
  ref text,
  device text not null
);
create index if not exists page_views_at_idx on page_views(at);
-- A stable one-way hash of the visitor's IP, to count distinct IPs over any period (no IP kept).
alter table page_views add column if not exists ip text;
create table if not exists supplier_links (
  url text primary key,
  fails int not null default 0,
  checked_at timestamptz not null default now()
);
create table if not exists service_requests (
  id bigserial primary key,
  kind text not null,
  name text not null,
  company text,
  phone text not null,
  email text,
  product text,
  message text,
  locale text not null default 'fa',
  handled boolean not null default false,
  created_at timestamptz not null default now()
);
create index if not exists service_requests_created_idx on service_requests(created_at);
create table if not exists supplier_alerts (
  id bigserial primary key,
  user_id bigint not null references users(id) on delete cascade,
  query text not null,
  query_key text not null,
  email text,
  locale text not null default 'fa',
  created_at timestamptz not null default now(),
  found_at timestamptz,
  found int not null default 0,
  mailed_at timestamptz,
  unique (user_id, query_key)
);
create index if not exists supplier_alerts_open_idx on supplier_alerts(found_at) where found_at is null;
-- CoA builder: each user's saved specifications (tests and acceptance criteria per material).
create table if not exists rnd_projects (
  id text primary key,
  data jsonb not null,
  version int not null default 1,
  created_by bigint references users(id) on delete set null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  deleted_at timestamptz
);
create table if not exists rnd_members (
  id bigserial primary key,
  user_id bigint not null unique references users(id) on delete cascade,
  unit text not null,
  role text not null default 'member',
  title text not null default '',
  added_by bigint references users(id) on delete set null,
  created_at timestamptz not null default now(),
  revoked_at timestamptz
);
create table if not exists rnd_invites (
  id bigserial primary key,
  token_hash text not null unique,
  unit text not null,
  role text not null default 'member',
  label text not null default '',
  created_by bigint references users(id) on delete set null,
  created_at timestamptz not null default now(),
  expires_at timestamptz not null,
  used_by bigint references users(id) on delete set null,
  used_at timestamptz,
  revoked_at timestamptz
);
create table if not exists rnd_audit (
  id bigserial primary key,
  project_id text not null,
  user_id bigint references users(id) on delete set null,
  unit text not null default '',
  action text not null,
  at timestamptz not null default now()
);
create index if not exists rnd_audit_project on rnd_audit (project_id, at desc);
create table if not exists rnd_notices (
  id bigserial primary key, user_id bigint not null references users(id) on delete cascade,
  project_id text not null, item_id text not null default '', text text not null,
  at timestamptz not null default now(), read_at timestamptz);
create index if not exists rnd_notices_user on rnd_notices (user_id, read_at, at desc);
create table if not exists coa_specs (
  id bigserial primary key,
  user_id bigint not null references users(id) on delete cascade,
  name text not null,
  material text not null,
  data jsonb not null,
  updated_at timestamptz not null default now(),
  unique (user_id, name)
);
-- Guests (not signed in): a few free uses per section and Jalali month, by hashed IP and browser id.
create table if not exists guest_uses (
  id bigserial primary key,
  ip_hash text not null,
  gid text,
  month text not null,
  section text not null,
  item text not null,
  created_at timestamptz not null default now(),
  unique (ip_hash, month, section, item)
);
create index if not exists guest_uses_month_idx on guest_uses(month, section);
create index if not exists guest_uses_gid_idx on guest_uses(gid, month) where gid is not null;
-- Referral rewards: 7 days for the referrer when someone they invited makes a first paid order; 3 a Jalali month.
create table if not exists referral_rewards (
  id bigserial primary key,
  referrer_id bigint not null references users(id) on delete cascade,
  referee_id bigint not null unique references users(id) on delete cascade,
  order_id bigint references orders(id) on delete set null,
  subscription_id bigint references subscriptions(id) on delete set null,
  month text not null,
  days int not null,
  status text not null,
  created_at timestamptz not null default now()
);
create index if not exists referral_rewards_referrer_idx on referral_rewards(referrer_id, month);
-- PharmaVault AI: daily quota per account (or hashed address) and a metadata log. Question text and keys are not stored.
create table if not exists ai_usage (
  actor text not null,
  day text not null,
  requests int not null default 0,
  tokens int not null default 0,
  cost_micro bigint not null default 0,
  primary key (actor, day)
);
create table if not exists ai_requests (
  id bigserial primary key,
  at timestamptz not null default now(),
  actor text not null,
  slot text,
  fallback boolean not null default false,
  status text not null,
  input_tokens int,
  output_tokens int,
  latency_ms int,
  attachments int not null default 0,
  detail text
);
create index if not exists ai_requests_at_idx on ai_requests(at desc);
-- Saved PharmaVault AI conversations. Question text stays on the owner's account only.
create table if not exists ai_conversations (
  id text primary key,
  user_id bigint not null references users(id) on delete cascade,
  title text not null default '',
  messages jsonb not null default '[]'::jsonb,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index if not exists ai_conversations_user_idx on ai_conversations(user_id, updated_at desc);
-- R&D project workspace. One JSON document per project; share_sub opens it to that team subscription.
create table if not exists pm_projects (
  id text primary key,
  owner_id bigint not null references users(id) on delete cascade,
  share_sub bigint references subscriptions(id) on delete set null,
  version int not null default 1,
  data jsonb not null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index if not exists pm_projects_owner_idx on pm_projects(owner_id);
create index if not exists pm_projects_share_idx on pm_projects(share_sub);
`;

const g = globalThis as unknown as { pvPool?: Pool; pvSchema?: Promise<unknown> };

export const databaseConfigured = (): boolean => Boolean(process.env.DATABASE_URL);

/** The shared connection pool, with the schema in place. */
export async function db(): Promise<Pool> {
  if (!g.pvPool) {
    if (!process.env.DATABASE_URL) throw new Error("DATABASE_URL is not set");
    g.pvPool = new Pool({ connectionString: process.env.DATABASE_URL, max: 5 });
  }
  g.pvSchema ??= g.pvPool
    .query(SCHEMA)
    .then(() => ensureIranTrigram(g.pvPool!))
    .catch((error) => {
      g.pvSchema = undefined;
      throw error;
    });
  await g.pvSchema;
  return g.pvPool;
}

/**
 * Speeds up “contains” search when the server allows pg_trgm. A host that
 * refuses the extension keeps the same LIKE query and scans the table.
 */
async function ensureIranTrigram(pool: Pool): Promise<void> {
  try {
    await pool.query("create extension if not exists pg_trgm");
    await pool.query(
      "create index if not exists iran_drug_products_search_trgm on iran_drug_products using gin (search gin_trgm_ops)",
    );
  } catch (error) {
    console.error("pg_trgm unavailable; Iran drug search scans the table", error);
  }
}

/** Runs `fn` in a transaction, rolling back if it throws. */
export async function transaction<T>(fn: (client: PoolClient) => Promise<T>): Promise<T> {
  const client = await (await db()).connect();
  try {
    await client.query("begin");
    const result = await fn(client);
    await client.query("commit");
    return result;
  } catch (error) {
    await client.query("rollback");
    throw error;
  } finally {
    client.release();
  }
}
