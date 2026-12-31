import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { test } from "node:test";
import catalog from "../data/amarnameh/catalog.json" with { type: "json" };
import { foldAmarnamehQuery, hemmatFromIrr, searchAmarnameh } from "./amarnameh.ts";

const market = JSON.parse(readFileSync(new URL("../../tools/amarnameh/processed/market_summary.json", import.meta.url), "utf8")) as {
  periods: { period: string; total_value_consumer_irr: number; total_units: number }[];
  available_periods: string[];
  cagr_4y_enabled: boolean;
};

test("dashboard totals match market_summary.json exactly", () => {
  assert.deepEqual(catalog.available_periods, market.available_periods);
  assert.equal(catalog.cagr_4y_enabled, false);
  assert.equal(catalog.idl_gate_enabled, false);
  assert.equal(catalog.market_status_label.fa, "در آمارنامه");
  for (const period of market.periods) {
    const shown = catalog.overview[period.period as keyof typeof catalog.overview];
    assert.equal(shown.totals.total_value_consumer_irr, period.total_value_consumer_irr);
    assert.equal(shown.totals.total_units, period.total_units);
    const official = catalog.market_summary.periods.find((row) => row.period === period.period);
    assert.equal(official?.total_value_consumer_irr, period.total_value_consumer_irr);
  }
  assert.equal(hemmatFromIrr(market.periods[0].total_value_consumer_irr), 63.56);
  assert.equal(hemmatFromIrr(market.periods[1].total_value_consumer_irr), 106.25);
  assert.equal(hemmatFromIrr(market.periods[2].total_value_consumer_irr), 368.81);
});

test("missing years stay in the span and are not treated as available", () => {
  assert.deepEqual(catalog.year_span, ["1400", "1401", "1402", "1403", "1404"]);
  assert.equal(catalog.available_periods.includes("1402"), false);
  assert.equal(catalog.available_periods.includes("1403"), false);
  assert.equal("1402" in catalog.overview, false);
});

test("Persian and English search find pantoprazole and atorvastatin", async () => {
  const fa = await searchAmarnameh("پانتوپرازول");
  const faOfficial = await searchAmarnameh("پنتوپرازول");
  const en = await searchAmarnameh("Atorvastatin");
  assert.ok(fa.some((hit) => hit.code === "02333"));
  assert.ok(faOfficial.some((hit) => hit.code === "02333"));
  assert.ok(en.some((hit) => hit.name.includes("ATORVASTATIN") && hit.code === "01911"));
  assert.equal(foldAmarnamehQuery("Atorvastatin"), "atorvastatin");
});
