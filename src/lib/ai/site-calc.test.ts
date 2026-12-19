import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { solveCalculation } from "./site-calc.ts";

describe("site calculators used by PharmaVault AI", () => {
  it("uses the powder-flow equations for bulk and tapped density", () => {
    const text = "شاخص Carr و نسبت Hausner را برای دانسیته توده 0.45 g/mL و دانسیته ضربه‌ای 0.58 g/mL حساب کنید.";
    const solved = solveCalculation(text);
    assert.ok(solved);
    assert.match(solved.prompt, /22\.413793/);
    assert.match(solved.prompt, /Passable/);
    assert.match(solved.prompt, /1\.288888/);
    const carr = (100 * (0.58 - 0.45)) / 0.58;
    const hausner = 0.58 / 0.45;
    assert.match(solved.prompt, new RegExp(String(carr)));
    assert.match(solved.prompt, new RegExp(String(hausner)));
  });

  it("uses the sample standard deviation for an RSD", () => {
    const solved = solveCalculation("RSD این اعداد را حساب کن: 10, 12, 14");
    assert.ok(solved);
    assert.match(solved.prompt, /mean: 12/);
    assert.match(solved.prompt, /16\.6666/);
  });

  it("converts units and dilutes with the site relations", () => {
    const converted = solveCalculation("5 g را به mg تبدیل کن");
    assert.ok(converted);
    assert.match(converted.prompt, /5000/);
    const diluted = solveCalculation("10 mL of 5% diluted to 100 mL");
    assert.ok(diluted);
    assert.match(diluted.prompt, /C2 = C1 × V1 \/ V2 = 0.5%/);
    const potency = solveCalculation("برای 100 mg با خلوص 98% چقدر وزن کنیم؟");
    assert.ok(potency);
    assert.match(potency.prompt, /102\.040816/);
  });
});
