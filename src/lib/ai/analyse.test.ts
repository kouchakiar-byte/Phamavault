import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { analyseTable, analysisPrompt, columnStats, specFromQuestion, toNumber } from "./analyse.ts";

const near = (actual: number, expected: number, tolerance = 1e-9) =>
  assert.ok(Math.abs(actual - expected) < tolerance, `${actual} is not within ${tolerance} of ${expected}`);

describe("data analysis", () => {
  it("reads numbers written with Persian digits, separators or a unit", () => {
    // "99.4" in Persian digits with the Arabic decimal separator.
    assert.equal(toNumber(String.fromCharCode(0x06f9, 0x06f9, 0x066b, 0x06f4)), 99.4);
    assert.equal(toNumber("1,250"), 1250);
    assert.equal(toNumber("99.4 %"), 99.4);
    assert.equal(toNumber("B-01"), null);
    assert.equal(toNumber(""), null);
  });

  it("computes mean, SD, RSD, median and range", () => {
    const stats = columnStats("Assay", [99, 100, 101], { lsl: null, usl: null })!;
    assert.equal(stats.n, 3);
    near(stats.mean, 100);
    near(stats.sd, 1);
    near(stats.rsd, 1);
    assert.equal(stats.median, 100);
    assert.equal(stats.min, 99);
    assert.equal(stats.max, 101);
  });

  it("finds a rising trend and no trend in a flat series", () => {
    near(columnStats("x", [1, 2, 3, 4], { lsl: null, usl: null })!.slope!, 1);
    near(columnStats("x", [5, 5, 5], { lsl: null, usl: null })!.slope!, 0);
    assert.equal(columnStats("x", [1, 2], { lsl: null, usl: null })!.slope, null);
  });

  it("counts results outside the limits and computes Cp and Cpk", () => {
    const stats = columnStats("Assay", [94, 100, 100, 106], { lsl: 95, usl: 105 })!;
    assert.equal(stats.outOfSpec, 2);
    near(stats.cp!, 10 / (6 * stats.sd));
    // The data are centred on the middle of the range, so the two indices agree.
    near(stats.cpk!, stats.cp!);
  });

  it("gives a Cpk below Cp when the mean sits off centre", () => {
    const stats = columnStats("Assay", [103, 104, 103, 104], { lsl: 95, usl: 105 })!;
    assert.ok(stats.cpk! < stats.cp!, "an off-centre mean lowers Cpk");
  });

  it("analyses the numeric columns of a table and leaves identifiers alone", () => {
    const table = { name: "Batches", head: ["Batch", "Assay"], rows: [["B-01", "99.4"], ["B-02", "100.6"], ["B-03", "99.9"]] };
    const stats = analyseTable(table, { lsl: null, usl: null })!;
    assert.equal(stats.columns.length, 1);
    assert.equal(stats.columns[0].name, "Assay");
    assert.equal(stats.columns[0].n, 3);
  });

  it("reads specification limits from the question", () => {
    assert.deepEqual(specFromQuestion("حد پذیرش 95 تا 105 است"), { lsl: 95, usl: 105 });
    assert.deepEqual(specFromQuestion("limits 98.0 to 102.0"), { lsl: 98, usl: 102 });
    assert.deepEqual(specFromQuestion("LSL 90"), { lsl: 90, usl: null });
    assert.deepEqual(specFromQuestion("no limits here"), { lsl: null, usl: null });
  });

  it("writes a prompt block that states the figures and marks them authoritative", () => {
    const table = { name: "Assay", head: ["Result"], rows: [["99"], ["100"], ["101"]] };
    const stats = analyseTable(table, { lsl: 95, usl: 105 })!;
    const prompt = analysisPrompt([stats], { lsl: 95, usl: 105 });
    assert.match(prompt, /computed by PharmaVault/);
    assert.match(prompt, /mean=100/);
    assert.match(prompt, /LSL=95/);
  });

  it("writes nothing when no table was analysed", () => {
    assert.equal(analysisPrompt([], { lsl: null, usl: null }), "");
  });
});
