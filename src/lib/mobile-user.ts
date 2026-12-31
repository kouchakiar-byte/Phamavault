import { databaseConfigured, db } from "./db";
import { subscriptionStatus, subscriptionsFor } from "./subscriptions";
import type { PlanId } from "./pricing";

export type MobileUser = {
  id: string;
  name: string;
  mobile: string;
  email: string | null;
  kind: string;
  org: string | null;
  subscription: {
    plan: PlanId | null;
    status: "none" | "active" | "upcoming" | "expired" | "revoked";
    endsAt: string | null;
  };
};

export async function getUserById(userId: string): Promise<MobileUser | null> {
  if (!databaseConfigured()) return null;
  const { rows } = await (await db()).query<{
    id: string; name: string; mobile: string; email: string | null; kind: string; org: string | null;
  }>("select id, name, mobile, email, kind, org from users where id = $1", [userId]);
  const row = rows[0];
  if (!row) return null;
  const subs = await subscriptionsFor(row.id, row.mobile).catch(() => []);
  const active = subs.find((s) => subscriptionStatus(s) === "active") ?? subs[0];
  return {
    id: row.id,
    name: row.name,
    mobile: row.mobile,
    email: row.email,
    kind: row.kind,
    org: row.org,
    subscription: active
      ? { plan: active.plan, status: subscriptionStatus(active), endsAt: active.endsAt.toISOString() }
      : { plan: null, status: "none", endsAt: null },
  };
}
