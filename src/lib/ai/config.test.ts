import assert from "node:assert/strict";
import { after, describe, it } from "node:test";
import { aiLimits, modelConfig, normalizeBaseUrl, publicAiStatus } from "./config.ts";
import { actorKey, decideQuota, tehranDay } from "./quota-rules.ts";

const KEYS = [
  "PV_AI_MODEL1_BASE_URL",
  "PV_AI_MODEL1_API_KEY",
  "PV_AI_MODEL1_MODEL",
  "PV_AI_MODEL2_BASE_URL",
  "PV_AI_MODEL2_API_KEY",
  "PV_AI_MODEL2_MODEL",
  "PV_AI_MODEL3_BASE_URL",
  "PV_AI_MODEL3_API_KEY",
  "PV_AI_MODEL3_MODEL",
  "PV_AI_EMBED_BASE_URL",
  "PV_AI_EMBED_API_KEY",
  "PV_AI_EMBED_MODEL",
  "PV_AI_REQUIRE_ACCOUNT",
  "PV_AI_DAILY_REQUESTS",
  "PV_AI_DAILY_USD",
] as const;

describe("PharmaVault AI configuration", () => {
  const saved = Object.fromEntries(KEYS.map((key) => [key, process.env[key]]));
  after(() => {
    for (const key of KEYS) {
      if (saved[key] === undefined) delete process.env[key];
      else process.env[key] = saved[key];
    }
  });

  it("treats a partial slot as not configured and hides secrets", () => {
    for (const key of KEYS) delete process.env[key];
    process.env.PV_AI_MODEL1_BASE_URL = "https://gateway.example/v1/chat/completions";
    process.env.PV_AI_MODEL1_MODEL = "pharmavault-reasoner";
    assert.equal(modelConfig("model1"), null);
    assert.equal(publicAiStatus().configured, false);
    assert.equal(publicAiStatus().requireAccount, true);

    process.env.PV_AI_MODEL1_API_KEY = "test-key";
    const model = modelConfig("model1");
    assert.equal(model?.baseUrl, "https://gateway.example/v1");
    assert.equal(model?.model, "pharmavault-reasoner");
    const status = publicAiStatus();
    assert.equal(status.configured, true);
    assert.equal(status.models.model1, true);
    assert.equal(JSON.stringify(status).includes("test-key"), false);
    assert.equal(JSON.stringify(status).includes("gateway.example"), false);
  });

  it("rejects a non-http base URL", () => {
    assert.equal(normalizeBaseUrl("file:///tmp/model"), null);
    assert.equal(normalizeBaseUrl("https://user:secret@gateway.example/v1"), null);
  });

  it("defaults the account requirement to on", () => {
    delete process.env.PV_AI_REQUIRE_ACCOUNT;
    assert.equal(aiLimits().requireAccount, true);
    process.env.PV_AI_REQUIRE_ACCOUNT = "off";
    assert.equal(aiLimits().requireAccount, false);
  });

});

describe("quota rules", () => {
  const limits = { dailyRequests: 2, dailyTokens: 100, dailyUsdMicro: 50 };

  it("stops on requests, tokens and cost", () => {
    assert.equal(decideQuota({ requests: 2, tokens: 0, costMicro: 0 }, limits, true), "requests");
    assert.equal(decideQuota({ requests: 1, tokens: 100, costMicro: 0 }, limits, true), "tokens");
    assert.equal(decideQuota({ requests: 1, tokens: 10, costMicro: 50 }, limits, true), "cost");
    assert.equal(decideQuota({ requests: 1, tokens: 10, costMicro: 50 }, limits, false), "ok");
  });

  it("hashes the address and keeps the account id", () => {
    assert.equal(actorKey("42", "1.2.3.4"), "u:42");
    assert.match(actorKey(null, "1.2.3.4"), /^ip:[a-f0-9]{32}$/);
    assert.notEqual(actorKey(null, "1.2.3.4"), actorKey(null, "5.6.7.8"));
  });

  it("formats the Tehran day with English digits", () => {
    assert.match(tehranDay(new Date("2026-03-21T20:30:00.000Z")), /^\d{4}-\d{2}-\d{2}$/);
  });
});
