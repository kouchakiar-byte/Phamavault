/**
 * Projects live in pm_projects. The owner always has the row. A team-plan member
 * can open it only when the owner has shared that subscription id.
 */

import { db } from "@/lib/db";
import { can, projectAccess, type Membership, type ProjectRole } from "./access.ts";
import type { ClientProject, ProjectDoc } from "./model.ts";
import { projectTooLarge, sanitizeProject } from "./validate.ts";

const ID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const MAX_PROJECTS = 80;

export type PmUser = { id: string; mobile: string; name: string };

type Row = {
  id: string;
  owner_id: string;
  share_sub: string | null;
  version: number;
  data: unknown;
};

export async function membershipsOf(mobile: string): Promise<Membership[]> {
  const { rows } = await (await db()).query<{ id: string; plan: string; active: boolean }>(
    `select s.id::text as id, s.plan,
            (not s.revoked and s.starts_at <= now() and s.ends_at > now()) as active
     from subscriptions s
     join subscription_members m on m.subscription_id = s.id
     where m.mobile = $1`,
    [mobile],
  );
  return rows.map((r) => ({ subscriptionId: r.id, plan: r.plan, active: r.active }));
}

export async function teamOptions(mobile: string): Promise<{ id: string; label: string }[]> {
  const { rows } = await (await db()).query<{ id: string; owner_name: string }>(
    `select s.id::text as id, coalesce(u.name, '') as owner_name
     from subscriptions s
     join subscription_members m on m.subscription_id = s.id
     left join users u on u.id = s.owner_id
     where m.mobile = $1 and s.plan = 'team' and not s.revoked and s.starts_at <= now() and s.ends_at > now()
     order by s.id`,
    [mobile],
  );
  return rows.map((r) => ({ id: r.id, label: r.owner_name }));
}

function visibleSql() {
  return `owner_id = $1 or (
    share_sub is not null and share_sub in (
      select s.id from subscriptions s
      join subscription_members m on m.subscription_id = s.id
      where m.mobile = $2 and s.plan = 'team' and not s.revoked and s.starts_at <= now() and s.ends_at > now()
    )
  )`;
}

function toClient(row: Row, viewerId: string, memberships: Membership[]): ClientProject | null {
  const doc = sanitizeProject(row.data);
  if (!doc) return null;
  const role: ProjectRole = projectAccess(viewerId, { ownerId: row.owner_id, shareSub: row.share_sub }, memberships);
  if (!can(role, "read") || role === "none") return null;
  return { id: row.id, ownerId: row.owner_id, shareSub: row.share_sub, version: row.version, role, doc };
}

export async function listProjects(user: PmUser): Promise<ClientProject[]> {
  const memberships = await membershipsOf(user.mobile);
  const { rows } = await (await db()).query<Row>(
    `select id, owner_id::text, share_sub::text, version, data from pm_projects
     where ${visibleSql()} order by updated_at desc`,
    [user.id, user.mobile],
  );
  return rows.flatMap((row) => {
    const project = toClient(row, user.id, memberships);
    return project ? [project] : [];
  });
}

async function loadRow(id: string): Promise<Row | null> {
  if (!ID.test(id)) return null;
  const { rows } = await (await db()).query<Row>(
    "select id, owner_id::text, share_sub::text, version, data from pm_projects where id = $1",
    [id],
  );
  return rows[0] ?? null;
}

export async function createProject(user: PmUser, input: unknown): Promise<{ ok: true; project: ClientProject } | { ok: false; error: "invalid" | "limit" }> {
  const doc = sanitizeProject(input);
  if (!doc || projectTooLarge(doc)) return { ok: false, error: "invalid" };
  const { rows } = await (await db()).query<{ n: number }>("select count(*)::int as n from pm_projects where owner_id = $1", [user.id]);
  if ((rows[0]?.n ?? 0) >= MAX_PROJECTS) return { ok: false, error: "limit" };
  const id = crypto.randomUUID();
  const { rows: inserted } = await (await db()).query<Row>(
    `insert into pm_projects (id, owner_id, data) values ($1, $2, $3::jsonb)
     returning id, owner_id::text, share_sub::text, version, data`,
    [id, user.id, JSON.stringify(doc)],
  );
  const project = toClient(inserted[0], user.id, []);
  if (!project) return { ok: false, error: "invalid" };
  return { ok: true, project };
}

export async function saveProject(
  user: PmUser,
  id: string,
  input: unknown,
  version: number,
): Promise<{ ok: true; version: number; doc: ProjectDoc } | { ok: false; error: "notfound" | "invalid" | "conflict" | "denied" }> {
  const doc = sanitizeProject(input);
  if (!doc || !Number.isInteger(version) || projectTooLarge(doc)) return { ok: false, error: "invalid" };
  const memberships = await membershipsOf(user.mobile);
  const row = await loadRow(id);
  if (!row) return { ok: false, error: "notfound" };
  const role = projectAccess(user.id, { ownerId: row.owner_id, shareSub: row.share_sub }, memberships);
  if (!can(role, "write")) return { ok: false, error: "notfound" };
  if (row.version !== version) return { ok: false, error: "conflict" };
  const { rowCount } = await (await db()).query(
    "update pm_projects set data = $3::jsonb, version = version + 1, updated_at = now() where id = $1 and version = $2",
    [id, version, JSON.stringify(doc)],
  );
  if (!rowCount) return { ok: false, error: "conflict" };
  return { ok: true, version: version + 1, doc };
}

export async function deleteProject(user: PmUser, id: string): Promise<{ ok: true } | { ok: false; error: "notfound" }> {
  const memberships = await membershipsOf(user.mobile);
  const row = await loadRow(id);
  if (!row) return { ok: false, error: "notfound" };
  const role = projectAccess(user.id, { ownerId: row.owner_id, shareSub: row.share_sub }, memberships);
  if (!can(role, "delete")) return { ok: false, error: "notfound" };
  await (await db()).query("delete from pm_projects where id = $1 and owner_id = $2", [id, user.id]);
  return { ok: true };
}

export async function setProjectShare(
  user: PmUser,
  id: string,
  shareSub: string | null,
): Promise<{ ok: true; shareSub: string | null } | { ok: false; error: "notfound" | "invalid" | "denied" }> {
  if (shareSub !== null && !/^\d+$/.test(shareSub)) return { ok: false, error: "invalid" };
  const memberships = await membershipsOf(user.mobile);
  if (shareSub && !memberships.some((m) => m.active && m.plan === "team" && m.subscriptionId === shareSub)) return { ok: false, error: "denied" };
  const row = await loadRow(id);
  if (!row) return { ok: false, error: "notfound" };
  const role = projectAccess(user.id, { ownerId: row.owner_id, shareSub: row.share_sub }, memberships);
  if (!can(role, "share")) return { ok: false, error: "notfound" };
  await (await db()).query("update pm_projects set share_sub = $2, updated_at = now() where id = $1 and owner_id = $3", [id, shareSub, user.id]);
  return { ok: true, shareSub };
}
