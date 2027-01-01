import assert from "node:assert/strict";
import { test } from "node:test";
import { catalogDetail, searchCatalog } from "./mobile-catalog.ts";
import { getAmarnamehCatalog } from "./amarnameh.ts";

test("API search finds acetylsalicylic acid", async () => {
  const hits = await searchCatalog("materials", "Acetylsalicylic", "", "en");
  assert.ok(hits.some((hit) => hit.title === "Acetylsalicylic acid"));
});

test("Amarnameh detail uses only available periods and keeps CAGR and IDL off", async () => {
  const catalog = getAmarnamehCatalog();
  assert.equal(catalog.cagr_4y_enabled, false);
  assert.equal(catalog.idl_gate_enabled, false);
  const detail = await catalogDetail("amarnameh", "25268", "fa");
  assert.ok(detail && "periods" in detail);
  if (detail && "periods" in detail) {
    assert.ok(detail.periods.every((row) => catalog.available_periods.includes(row.period)));
    assert.equal(detail.cagrEnabled, false);
    assert.equal(detail.idlEnabled, false);
  }
});
