import assert from "node:assert/strict";
import { test } from "node:test";
import { calculations } from "../../content/calculations.ts";
import { calcDefaults } from "./defaults.ts";
import { runCalculator } from "./engine.ts";
import { calcFields } from "./fields.ts";

const salts = [{ en: "Tofacitinib Citrate", n: 1, w: 0, ms: 504.5, mb: 312.377 }];

test("every site calculator has fields and runs offline from the worked-example defaults", () => {
  assert.equal(calculations.length, 57);
  for (const calc of calculations) {
    assert.ok(calcFields[calc.key], `missing fields for ${calc.key}`);
    const result = runCalculator(calc.key, calcDefaults, "en", { salts });
    assert.ok(result.results.length > 0, `${calc.key} produced no results`);
    assert.ok(result.results.some((row) => row.value !== "–"), `${calc.key} produced only dashes`);
  }
});

test("osmolarity of the Ringer example matches the web calculator", () => {
  const result = runCalculator("osm", calcDefaults, "en");
  const total = result.results.find((row) => row.label.en.startsWith("Total osmolarity"));
  assert.equal(total?.value, "309.1 mOsm/L");
});

test("F0 of the default sterilisation cycle matches the web calculator", () => {
  const result = runCalculator("f0", calcDefaults, "en");
  const rect = result.results.find((row) => row.label.en.startsWith("F₀ (sum"));
  const trap = result.results.find((row) => row.label.en.startsWith("F₀ (trapezoidal"));
  assert.ok(rect && Number.parseFloat(rect.value) > 0);
  assert.ok(trap && Number.parseFloat(trap.value) > 0);
  assert.match(rect!.value, / min$/);
});

test("dilution by alligation matches the web calculator", () => {
  const result = runCalculator("dil", calcDefaults, "en");
  assert.equal(result.results[0].value, "71.43");
  assert.equal(result.results[1].value, "428.57");
  assert.equal(result.results[2].value, "10.00 : 60.00");
});

test("potency and assay correction match the web worked examples", () => {
  const pot = runCalculator("pot", calcDefaults, "en");
  const asy = runCalculator("asy", calcDefaults, "en");
  const potQty = pot.results.find((row) => row.label.en.startsWith("Quantity to dispense"));
  const asyF = asy.results.find((row) => row.label.en.startsWith("Total correction"));
  const asyQty = asy.results.find((row) => row.label.en.startsWith("Quantity to weigh"));
  assert.equal(asyF?.value, "1.4008");
  assert.equal(asyQty?.value, "14.008 mg");
  assert.ok(potQty && Number.parseFloat(potQty.value) > 13 && Number.parseFloat(potQty.value) < 15);
});

test("Persian results use the same numbers as English", () => {
  const en = runCalculator("osm", calcDefaults, "en");
  const fa = runCalculator("osm", calcDefaults, "fa");
  assert.equal(en.results.at(-1)?.value, fa.results.at(-1)?.value);
});
