import type { User } from "@/lib/auth";
import { databaseConfigured } from "@/lib/db";
import { subscriptionStatus, subscriptionsFor } from "@/lib/subscriptions";
import { highestPlan, type AiPlan } from "./plan-quota.ts";

/** Active subscription plan, or free when the account has none or the database is unavailable. */
export async function aiPlanFor(user: User | null): Promise<AiPlan> {
  if (!user || !databaseConfigured()) return "free";
  try {
    const rows = await subscriptionsFor(user.id, user.mobile);
    const active = rows.filter((row) => subscriptionStatus(row) === "active").map((row) => row.plan);
    return highestPlan(active);
  } catch {
    return "free";
  }
}
