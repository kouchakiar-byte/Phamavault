import assert from "node:assert/strict";
import { test } from "node:test";
import { parseMeasurementList } from "./measurement-list.ts";
import { evaluateKineticLal } from "./lal-scientific.ts";

const fixture = {
  standardConcentrations: [0.1, 1, 10],
  standardTimes: [1000, 100, 10],
  sampleTime: 2000,
  spikedTime: 100,
  spike: 1,
  dilution: 10,
  limit: 1,
  negativeControl: "pass",
} as const;

test("below-range sample above MVD cannot be accepted, even with a valid curve and PPC", () => {
  const result = evaluateKineticLal({ ...fixture, dilution: 100 });
  assert.equal(result.status, "beyondMvd");
  assert.equal(result.mvd, 10);
  assert.equal(result.sample?.range, "below");
  assert.equal(result.product?.value, 10);
  assert.equal(result.recovery, 100);
});

test("below-range result at MVD can demonstrate less than the entered limit", () => {
  const result = evaluateKineticLal(fixture);
  assert.equal(result.status, "belowLimit");
  assert.equal(result.sample?.range, "below");
  assert.equal(result.product?.value, 1);
});

test("negative control is required and cannot be assumed", () => {
  assert.equal(evaluateKineticLal({ ...fixture, negativeControl: "unknown" }).status, "controlPending");
  assert.equal(evaluateKineticLal({ ...fixture, negativeControl: "fail" }).status, "controlFailed");
});

test("a dilution below 1 and invalid or absent limits cannot pass", () => {
  for (const dilution of [0, 0.5, Infinity, NaN]) {
    assert.notEqual(evaluateKineticLal({ ...fixture, dilution }).status, "belowLimit");
  }
  for (const limit of [-1, Infinity, NaN]) {
    assert.notEqual(evaluateKineticLal({ ...fixture, limit }).status, "belowLimit");
  }
  assert.equal(evaluateKineticLal({ ...fixture, limit: 0 }).status, "noLimit");
});

test("sample and PPC values outside the upper calibration range cannot be extrapolated to a verdict", () => {
  const above = evaluateKineticLal({ ...fixture, sampleTime: 5 });
  assert.equal(above.status, "sampleAboveRange");
  assert.equal(above.sample?.range, "above");
  assert.equal(above.sample?.value, 10);
  assert.equal(evaluateKineticLal({ ...fixture, spikedTime: 5 }).status, "ppcOutOfRange");
  assert.equal(evaluateKineticLal({ ...fixture, spikedTime: 2000 }).status, "ppcOutOfRange");
});

test("curve must have at least three distinct concentrations and physically negative slope", () => {
  assert.equal(evaluateKineticLal({ ...fixture, standardTimes: [10, 100, 1000] }).status, "invalidCurve");
  assert.equal(evaluateKineticLal({ ...fixture, standardConcentrations: [1, 1, 10] }).status, "invalidCurve");
  assert.equal(evaluateKineticLal({ ...fixture, standardTimes: [100, 100, 100] }).status, "invalidCurve");
});

test("report the measured concentration and separate an equality from a strict below-limit result", () => {
  const measured = { ...fixture, sampleTime: 100, spikedTime: 50, dilution: 1 };
  assert.equal(evaluateKineticLal({ ...measured, limit: 2 }).status, "belowLimit");
  assert.equal(evaluateKineticLal(measured).status, "atLimit");
  assert.equal(evaluateKineticLal({ ...measured, limit: .5 }).status, "aboveLimit");
  assert.equal(evaluateKineticLal({ ...measured, spikedTime: 100 }).status, "invalidRecovery");
});

test("numeric overflow cannot produce a passing result", () => {
  assert.notEqual(evaluateKineticLal({ ...fixture, dilution: 1e308, limit: 1e308, standardConcentrations: [10, 100, 1000] }).status, "belowLimit");
});

test("unquantifiable background that could take PPC recovery below 50% remains inconclusive", () => {
  const result = evaluateKineticLal({ ...fixture, spikedTime: 1000, spike: .2 });
  assert.equal(result.recovery, 50);
  assert.equal(result.recoveryLowerBound, 0);
  assert.equal(result.status, "recoveryUncertain");
});

test("explicitly missing standard cells and non-decimal numbers cannot be silently realigned", () => {
  for (const [c, t] of [["0.1,,1,10", "1000,100,,10"], ["0x1,2,3", "1000,100,10"]]) {
    assert.equal(evaluateKineticLal({ ...fixture, standardConcentrations: parseMeasurementList(c), standardTimes: parseMeasurementList(t) }).status, "invalidCurve");
  }
});
