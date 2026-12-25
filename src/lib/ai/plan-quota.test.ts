import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { highestPlan, planAllowances } from "./plan-quota.ts";
import type { AiLimits } from "./types.ts";

const base: AiLimits = {
  dailyRequests: 40,
  dailyTokens: 120_000,
  dailyUsdMicro: 2_000_000,
  rpm: 8,
  requireAccount: true,
};

describe("plan-aware AI quotas", () => {
  it("gives paid plans a higher request and token allowance", () => {
    assert.equal(planAllowances("free", base).dailyRequests, 40);
    assert.equal(planAllowances("individual", base).dailyRequests, 80);
    assert.equal(planAllowances("pharmacy", base).dailyTokens, 240_000);
    assert.equal(planAllowances("team", base).dailyRequests, 120);
  });

  it("never raises the shared daily USD cap", () => {
    for (const plan of ["free", "individual", "pharmacy", "team"] as const) {
      assert.equal(planAllowances(plan, base).dailyUsdMicro, 2_000_000);
    }
  });

  it("picks the highest active plan", () => {
    assert.equal(highestPlan([]), "free");
    assert.equal(highestPlan(["individual", "team"]), "team");
    assert.equal(highestPlan(["pharmacy"]), "pharmacy");
  });
});
