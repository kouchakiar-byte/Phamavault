import assert from "node:assert/strict";
import { test } from "node:test";
import { conclusion, conformity, type CoaRow, type CoaState } from "./coa-doc.ts";
import { compareSpec, readCertificate, reviewCertificate } from "./coa-check.ts";

const row = (spec: string, result: string): CoaRow => ({ key: "test", name: "Impurity", method: "", spec, result, conf: "auto" });

test("standalone CoA verdict never passes incompatible units or a strict limit", () => {
  assert.equal(conformity(row("NMT 500 ppm w/w", "0.1% w/w")), "fail");
  assert.equal(conformity(row("NMT 0.1% w/w", "500 ppm w/w")), "ok");
  assert.equal(conformity(row("NMT 0.5%", "0.4 mg")), null);
  assert.equal(conformity(row("< 10 ppm", "10 ppm")), "fail");
  assert.equal(conformity(row("NMT 0.5%", "ND")), null);
});

test("certificate conclusion remains pending when nonempty results cannot be compared", () => {
  const state = { ph: "usp", rows: [row("NMT 0.5%", "manual review required")] } as CoaState;
  assert.match(conclusion(state), /pending|review/i);
  assert.doesNotMatch(conclusion(state), /batch COMPLIES/);
});

test("standalone specification comparison preserves strictness and avoids unknown-unit equivalence", () => {
  assert.equal(compareSpec("NMT 0.5 mg", "NMT 0.5 mL"), "manual");
  assert.equal(compareSpec("NMT 0.5%", "< 0.5%"), "looser");
});

test("a blank specification cannot establish automatic conformity", () => {
  assert.equal(conformity(row("", "Complies")), null);
});

test("conclusion never certifies a whole pharmacopoeial monograph from entered rows alone", () => {
  const state = { ph: "usp", rows: [row("NMT 0.5%", "0.1%")] } as CoaState;
  assert.match(conclusion(state), /entered|recorded/i);
  assert.match(conclusion(state), /review/i);
  assert.doesNotMatch(conclusion(state), /batch COMPLIES/);
});

test("descriptive CoA results cannot pass unrelated criteria or a qualified compliance claim", () => {
  assert.equal(conformity(row("White powder", "Clear solution")), null);
  assert.equal(conformity(row("Absent", "Positive")), "fail");
  assert.equal(conformity(row("Sterile", "Sterile, growth observed")), null);
  assert.equal(conformity(row("White powder", "Complies except for colour")), null);
  assert.equal(conformity(row("White powder", "White powder")), "ok");
});


test("standalone CoA parser keeps incomplete known-header rows open instead of guessing or dropping", () => {
  const sample = "Test | Method | Specification | Result\nAssay | NMT 0.5% | 0.1%";
  const rows = readCertificate(sample);
  assert.equal(rows.length, 1);
  assert.equal(reviewCertificate(rows, [], "usp", sample).rows[0].result, "open");
  const missing = readCertificate("Test | Specification | Result\nAssay | NMT 0.5% |");
  assert.equal(missing.length, 1);
  assert.equal(missing[0].result, "");
});

test("a named Product assay row is not mistaken for certificate metadata", () => {
  const sample = "Test | Specification | Result\nProduct assay | NMT 0.5% | 0.8%";
  const rows = readCertificate(sample);
  assert.equal(rows.length, 1);
  assert.equal(reviewCertificate(rows, [], "usp", sample).rows[0].result, "fail");
});
