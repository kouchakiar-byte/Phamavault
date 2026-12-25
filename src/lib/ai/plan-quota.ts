import type { PlanId } from "@/lib/pricing";
import type { AiLimits } from "./types.ts";

/** Signed-in plan used only to scale per-account request and token allowances. */
export type AiPlan = "free" | PlanId;

const FACTOR: Record<AiPlan, number> = {
  free: 1,
  individual: 2,
  pharmacy: 2,
  team: 3,
};

/**
 * Higher plans receive a higher daily request and token allowance.
 * The shared USD cap is copied unchanged: it stays the site-wide hard ceiling.
 */
export function planAllowances(plan: AiPlan, base: AiLimits): AiLimits {
  const factor = FACTOR[plan] ?? 1;
  return {
    ...base,
    dailyRequests: Math.min(500, Math.max(1, base.dailyRequests * factor)),
    dailyTokens: Math.min(2_000_000, Math.max(1_000, base.dailyTokens * factor)),
    dailyUsdMicro: base.dailyUsdMicro,
  };
}

export function highestPlan(plans: readonly string[]): AiPlan {
  if (plans.includes("team")) return "team";
  if (plans.includes("pharmacy")) return "pharmacy";
  if (plans.includes("individual")) return "individual";
  return "free";
}
