import assert from "node:assert/strict";
import { test } from "node:test";
import { calculations } from "../../content/calculations.ts";
import { calcDefaults, calcExamples } from "./defaults.ts";
import { runCalculator } from "./engine.ts";
import { calcFields } from "./fields.ts";
import { friabilityEdits } from "./friability.ts";

const salts = [{ en: "Tofacitinib Citrate", n: 1, w: 0, ms: 504.5, mb: 312.377 }];

test("every site calculator has fields and runs offline from the worked-example defaults", () => {
  assert.equal(calculations.length, 57);
  for (const calc of calculations) {
    assert.ok(calcFields[calc.key], `missing fields for ${calc.key}`);
    const result = runCalculator(calc.key, { ...calcDefaults, ...calcExamples[calc.key] }, "en", { salts });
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

const verdict = (key: string, values: Record<string, string>) =>
  runCalculator(key, values, "en").results.find((r) => r.label.en.startsWith("Conclusion"))?.value;

test("actual LAL starts without example measurements, limit, or pass control", () => {
  for (const key of ["la-c", "la-t", "la-ts", "la-tp", "la-sp", "la-d", "la-lim"]) assert.equal(calcDefaults[key], "");
  assert.equal(calcDefaults["la-control"], "unknown");
  const enteredLimitOnly = runCalculator("lal", { ...calcDefaults, "la-lim": "1" }, "en");
  assert.equal(enteredLimitOnly.results.find(r => r.label.en === "Endotoxin in the product")?.value, "–");
  assert.doesNotMatch(verdict("lal", { ...calcDefaults, "la-lim": "1" }) ?? "", /Below the entered product limit/);
});

const validFri = {
  "fr-m": "250", "fr-w1": "6.5", "fr-w2": "6.48", "fr-limit": "1", "fr-approved": "yes",
  "fr-appearance": "clear", "fr-doubtful": "no",
};

test("actual friability has no example masses or assumed approved criterion", () => {
  for (const key of ["fr-m", "fr-w1", "fr-w2", "fr-w1-2", "fr-w2-2", "fr-w1-3", "fr-w2-3"]) assert.equal(calcDefaults[key], "");
  assert.equal(calcDefaults["fr-approved"], "unknown");
  assert.equal(calcDefaults["fr-appearance"], "unknown");
  assert.doesNotMatch(verdict("fri", calcDefaults) ?? "", /Meets|Acceptable/);
});

test("friability requires explicitly observed appearance and the approved product-specific target", () => {
  assert.match(verdict("fri", validFri) ?? "", /Meets entered target/);
  assert.match(verdict("fri", { ...validFri, "fr-appearance": "unknown" }) ?? "", /document appearance/i);
  assert.match(verdict("fri", { ...validFri, "fr-approved": "unknown" }) ?? "", /confirm the approved target/i);
  assert.match(verdict("fri", { ...validFri, "fr-doubtful": "unknown" }) ?? "", /document whether/i);
});

test("friability visible damage independently fails even without a target or valid weight", () => {
  for (const values of [
    { ...validFri, "fr-appearance": "damaged" },
    { "fr-appearance": "damaged" },
    { ...validFri, "fr-appearance2": "damaged" },
    { ...validFri, "fr-appearance3": "damaged" },
  ]) assert.match(verdict("fri", values) ?? "", /fails: visible damage/i);
});

test("friability invalid measurement is not accepted, including malformed scalar and missing weight", () => {
  for (const patch of [{ "fr-m": "0" }, { "fr-w1": "6.5g" }, { "fr-w2": "" }, { "fr-w2": "6.6" }, { "fr-w2": "-1" }]) {
    assert.doesNotMatch(verdict("fri", { ...validFri, ...patch }) ?? "", /Meets|Acceptable/);
  }
});

test("friability first result above target or difficult to interpret requires two complete repeat tests", () => {
  for (const first of [{ "fr-w2": "6.37" }, { "fr-doubtful": "yes" }]) {
    assert.match(verdict("fri", { ...validFri, ...first }) ?? "", /two repeat tests/i);
  }
  const repeats = { "fr-w1-2": "6.5", "fr-w2-2": "6.4675", "fr-appearance2": "clear", "fr-w1-3": "6.5", "fr-w2-3": "6.4675", "fr-appearance3": "clear" };
  assert.match(verdict("fri", { ...validFri, "fr-w2": "6.37", ...repeats }) ?? "", /Meets entered target.*mean of three/i);
  assert.match(verdict("fri", { ...validFri, "fr-w2": "6.37", ...repeats, "fr-w2-3": "6.46749" }) ?? "", /Exceeds entered target.*mean of three/i);
  assert.match(verdict("fri", { ...validFri, "fr-w2": "6.37", ...repeats, "fr-appearance3": "unknown" }) ?? "", /two repeat tests/i);
});

test("locked examples are distinct immutable records; native actual values remain blank", () => {
  const examples = { lal: calcExamples.lal!, fri: calcExamples.fri! };
  assert.ok(Object.isFrozen(examples.lal) && Object.isFrozen(examples.fri));
  assert.equal(examples.lal["la-control"], "pass");
  assert.equal(calcDefaults["la-control"], "unknown");
  assert.match(verdict("lal", { ...examples.lal, "la-lim": "1" }) ?? "", /Below the entered product limit/);
  assert.match(verdict("fri", examples.fri) ?? "", /Meets entered target/);
  assert.equal(calcDefaults["fr-appearance"], "unknown");
});

test("native LAL rejects malformed scalar measurement instead of treating it as a valid prefix", () => {
  const values = { "la-c": "5 0.5 0.05 0.005", "la-t": "671 1185 2120 3755", "la-ts": "2480abc",
    "la-tp": "1220", "la-sp": "0.5", "la-d": "20", "la-lim": "1", "la-control": "pass" };
  assert.match(verdict("lal", values) ?? "", /Incomplete or invalid inputs/);
});

test("a changed friability target requires a new approval, and changed measurements require new observations", () => {
  const change = friabilityEdits;
  assert.deepEqual(change("fr-limit", "2", "1"), { "fr-limit": "2", "fr-approved": "unknown" });
  assert.deepEqual(change("fr-limit", "1", "1"), { "fr-limit": "1" });
  assert.deepEqual(change("fr-w2", "6.47", "6.48"), { "fr-w2": "6.47", "fr-appearance": "unknown", "fr-doubtful": "unknown" });
  assert.deepEqual(change("fr-w1-2", "6.51", "6.5"), { "fr-w1-2": "6.51", "fr-appearance2": "unknown" });
});
