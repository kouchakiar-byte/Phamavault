import assert from "node:assert/strict";
import { test } from "node:test";
import { assessResidualSolvents } from "./residual-solvents.ts";
import { parseMeasurementList } from "./measurement-list.ts";

const q3c = (masses: number[], ppms: number[], dose = 5, pde = 4.1) =>
  assessResidualSolvents({ masses, ppms, dose, pde });

test("ICH Q3C(R9) section 3.3: an incomplete acetonitrile subtotal isn't within PDE", () => {
  const a = q3c([0.3], [800]);
  assert.equal(a.status, "incomplete");
  assert.equal(a.componentMass, 0.3);
  assert.equal(a.intake, 0.24);
});

test("ICH Q3C(R9) examples give 3.64 and 5.08 mg/day for complete 5 g products", () => {
  const pass = q3c([0.3, 0.9, 3.8], [800, 400, 800]);
  assert.equal(pass.status, "within");
  assert.ok(Math.abs(pass.intake! - 3.64) < 1e-12);
  const fail = q3c([0.3, 0.9, 3.8], [800, 2000, 800]);
  assert.equal(fail.status, "exceeds");
  assert.ok(Math.abs(fail.intake! - 5.08) < 1e-12);
});

test("an incomplete subtotal already above the PDE cannot demonstrate compliance", () => {
  const a = q3c([1], [5000]);
  assert.equal(a.status, "incomplete-exceeds");
  assert.equal(a.intake, 5);
});

test("mass reconciliation uses only floating-point tolerance", () => {
  assert.equal(q3c([0.1, 0.2], [0, 50], 0.3).status, "within");
  assert.equal(q3c([0.1, 0.199999999], [0, 50], 0.3).status, "incomplete");
  assert.equal(q3c([0.1, 0.200000001], [0, 50], 0.3).status, "mass-exceeds-dose");
  assert.equal(q3c([5.01], [0]).status, "mass-exceeds-dose");
});

test("missing entries don't imply zero, and unequal lists cannot be paired", () => {
  assert.equal(q3c([], []).status, "not-entered");
  assert.equal(q3c([5], []).status, "unpaired");
  assert.equal(q3c([], [0]).status, "unpaired");
  assert.equal(q3c([1, 4], [500]).status, "unpaired");
  assert.equal(q3c([5], [0]).status, "within");
});

test("invalid dose, PDE, mass and ppm never produce a compliance conclusion", () => {
  for (const dose of [0, -1, NaN, Infinity]) assert.equal(q3c([5], [1], dose).status, "invalid");
  for (const pde of [0, -1, NaN, Infinity]) assert.equal(q3c([5], [1], 5, pde).status, "invalid");
  for (const mass of [-1, 0, NaN, Infinity]) assert.equal(q3c([mass, 5], [1, 1]).status, "invalid");
  for (const ppm of [-1, NaN, Infinity]) assert.equal(q3c([5], [ppm]).status, "invalid");
  assert.equal(q3c([1e308], [1e308], 1e308).status, "invalid");
});

test("comparison uses unrounded intake, and Option 1 applies only to a valid dose of at most 10 g/day", () => {
  assert.equal(q3c([1], [4100], 1).status, "within");
  assert.equal(q3c([1], [4100.00001], 1).status, "exceeds");
  assert.equal(q3c([10], [1], 10).option1Applicable, true);
  assert.equal(q3c([10.01], [1], 10.01).option1Applicable, false);
  assert.equal(q3c([5], [1], NaN).option1Applicable, false);
});

test("strict decimal list parsing accepts Persian and Arabic digits but rejects nonnumeric and ambiguous empty fields", () => {
  assert.deepEqual(parseMeasurementList("\u06f0\u066b\u06f3، \u0660.\u0669\n3.8"), [0.3, 0.9, 3.8]);
  assert.deepEqual(parseMeasurementList("0 1e3 2E-4"), [0, 1000, 0.0002]);
  for (const input of ["0x10", "ND", "1,,3", "1, ,3", ",1", "1;", "1،؛2", "1,\n,2"]) {
    assert.ok(parseMeasurementList(input).some(Number.isNaN), input);
  }
  assert.deepEqual(parseMeasurementList(""), []);
});
