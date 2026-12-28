import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { analyseCoa, coaPrompt, judgeResult, parseLimit } from "./coa-spec.ts";

const CERT = `Certificate of Analysis
Test | Specification | Result
Assay | 98.0–102.0% | 97.4%
Water | NMT 0.5% | 0.48%
Dissolution | NLT 80% | 92%
Appearance | White powder | White powder
Unknown | see method | 
`;

describe("CoA specification check", () => {
  it("reads ranges, NMT, NLT and inequality limits", () => {
    assert.deepEqual(parseLimit("98.0–102.0%"), { min: 98, max: 102 });
    assert.deepEqual(parseLimit("NMT 0.5%"), { max: 0.5 });
    assert.deepEqual(parseLimit("NLT 80%"), { min: 80 });
    assert.deepEqual(parseLimit("≤ 0.5%"), { max: 0.5 });
    assert.deepEqual(parseLimit("≥ 95%"), { min: 95 });
  });

  it("flags Pass, OOS, Near-Limit and Unparseable", () => {
    assert.equal(judgeResult("98.0–102.0%", "99.4%"), "pass");
    assert.equal(judgeResult("98.0–102.0%", "97.4%"), "oos");
    assert.equal(judgeResult("NMT 0.5%", "0.48%"), "near");
    assert.equal(judgeResult("NMT 0.5%", "0.62%"), "oos");
    assert.equal(judgeResult("NLT 80%", "92%"), "pass");
    assert.equal(judgeResult("NLT 80%", "81%"), "near");
    assert.equal(judgeResult("White powder", "White powder"), "pass");
    assert.equal(judgeResult("see method", ""), "unparseable");
  });

  it("detects a pasted CoA table and writes an authoritative prompt", () => {
    const checks = analyseCoa(CERT, []);
    assert.equal(checks.length, 1);
    assert.equal(checks[0]?.oos, 1);
    assert.ok((checks[0]?.near ?? 0) >= 1);
    const prompt = coaPrompt(checks);
    assert.match(prompt, /OOS/);
    assert.match(prompt, /authoritative/);
    assert.match(prompt, /Assay/);
  });
});

describe("CoA conservative numeric checks", () => {
  it("rejects incompatible, missing and ambiguous units", () => {
    for (const [spec, result] of [
      ["NMT 0.5%", "0.48 mg"],
      ["NMT 0.5%", "0.48"],
      ["NMT 0.5", "0.48"],
      ["NMT 0.5% w/w", "0.48% w/v"],
      ["NMT 0.5% w/w", "0.48%"],
      ["NMT 0.5%", "4000 ppm"],
      ["NMT 0.5% w/w", "4000 ppm w/v"],
      ["NMT 0.5% w/w", "4000 ppm"],
      ["NMT 0.5% unknown basis", "0.48% unknown basis"],
      ["NMT 0.5% dried basis", "0.48% as is"],
    ]) assert.equal(judgeResult(spec, result), "unparseable", `${spec} vs ${result}`);
  });

  it("converts percent and ppm when their bases match explicitly", () => {
    assert.equal(judgeResult("NMT 0.5% w/w", "4000 ppm w/w"), "pass");
    assert.equal(judgeResult("NMT 0.5% w/w", "4800 ppm w/w"), "near");
    assert.equal(judgeResult("NMT 0.5% w/w", "6000 ppm w/w"), "oos");
    assert.equal(judgeResult("NMT 5000 ppm w/w", "0.48% w/w"), "near");
    assert.equal(judgeResult("NMT 700 ppm w/w", "0.07% w/w"), "near");
  });

  it("applies strict boundaries rather than treating equality as in-spec", () => {
    assert.equal(judgeResult("< 0.5%", "0.5%"), "oos");
    assert.equal(judgeResult("> 95%", "95%"), "oos");
    assert.equal(judgeResult("≤ 0.5%", "0.5%"), "near");
    assert.equal(judgeResult("≥ 95%", "95%"), "near");
  });

  it("does not infer numeric compliance from ambiguous expressions or missing measurements", () => {
    for (const [spec, result] of [
      ["NMT 0.5% and NLT 0.1%", "0.48%"],
      ["NMT 0.5%", "Conforms"],
      ["NMT 0.5%", "ND"],
      ["NMT 0.5%", "< 0.48 mg"],
      ["< 0.5%", "≤ 0.5%"],
      ["0.1–0.5%", "< 0.4%"],
      ["NMT 0.5%", "0.48% (other basis)"],
      ["NMT 0.5%", "0.48% and complies"],
      ["NMT 0.5%", "0.48% to 0.52%"],
      ["98–102%", "99.2% / extra sample"],
    ]) assert.equal(judgeResult(spec, result), "unparseable", `${spec} vs ${result}`);
    assert.equal(judgeResult("< 0.5%", "< 0.5%"), "pass");
  });

  it("retains and reports a late failing row beyond the old 40-row cap", () => {
    const table = ["Certificate of Analysis", "Test | Specification | Result", ...Array.from({ length: 40 }, (_, i) => `Test ${i} | NMT 0.5% | 0.1%`), "Late impurity | NMT 0.5% | 0.8%"].join("\n");
    const [check] = analyseCoa(table, []);
    assert.equal(check?.rows.length, 41);
    assert.equal(check?.oos, 1);
    assert.equal(check?.rows[40]?.verdict, "oos");
    assert.match(coaPrompt([check]), /Late impurity[^\n]*Verdict OOS/);
  });

  it("reports near-limit as a heuristic, not as evidence of statistical OOT", () => {
    const prompt = coaPrompt(analyseCoa(CERT, []));
    assert.doesNotMatch(prompt, /OOT warning/);
    assert.match(prompt, /not (?:itself )?(?:evidence of )?statistical OOT/i);
  });
});

describe("CoA reporting and conservative range parsing", () => {
  it("keeps rows with blank measurements visible instead of dropping them", () => {
    const [check] = analyseCoa(CERT, []);
    assert.equal(check?.unparseable, 1);
    assert.equal(check?.rows.at(-1)?.name, "Unknown");
  });

  it("checks every row but bounds the model prompt and discloses omitted detail", () => {
    const table = ["Certificate of Analysis", "Test | Specification | Result", ...Array.from({ length: 60 }, (_, i) => `Test ${i} | NMT 0.5% | 0.1%`), "Late impurity | NMT 0.5% | 0.8%"].join("\n");
    const [check] = analyseCoa(table, []);
    assert.equal(check?.pass, 60);
    assert.equal(check?.oos, 1);
    const prompt = coaPrompt([check]);
    assert.match(prompt, /21 rows omitted from this prompt/);
    assert.match(prompt, /Late impurity[^\n]*Verdict OOS/);
    assert.equal((prompt.match(/; Verdict /g) ?? []).length, 40);
  });

  it("rejects malformed basis annotations", () => {
    assert.equal(judgeResult("NMT 0.5% w/w)", "0.48% w/w"), "unparseable");
    assert.equal(judgeResult("NMT 0.5% (w/w", "0.48% w/w"), "unparseable");
    assert.equal(judgeResult("NMT 0.5% (w/w)", "0.48% w/w"), "near");
  });

  it("uses the absolute distance to a negative limit for near-limit checks", () => {
    assert.equal(judgeResult("NMT -10°C", "-10.5°C"), "near");
  });
});

describe("CoA input coverage", () => {
  it("does not silently drop a pasted CoA when three file attachments are present", () => {
    const files = Array.from({ length: 3 }, (_, i) => ({
      name: `coa-${i}.csv`, mime: "text/csv" as const,
      bytes: new TextEncoder().encode("Test,Specification,Result\nAssay,NMT 0.5%,0.48 mg\nWater,NMT 0.5%,0.1%"),
    }));
    const checks = analyseCoa(CERT, files);
    assert.equal(checks.length, 4);
    assert.equal(checks[0]?.unparseable, 1);
    assert.equal(checks[0]?.pass, 1);
    assert.equal(checks.at(-1)?.source, "pasted table");
    assert.equal(checks.at(-1)?.oos, 1);
  });

  it("does not guess missing columns in a row after a header is known", () => {
    const [check] = analyseCoa("Certificate of Analysis\nTest | Method | Specification | Result\nAssay | NMT 0.5% | 0.1%", []);
    assert.equal(check?.rows[0]?.verdict, "unparseable");
  });
});

describe("CoA qualitative checks", () => {
  it("flags explicit contradictory absence and presence results", () => {
    assert.equal(judgeResult("Absent", "Positive"), "oos");
    assert.equal(judgeResult("Not detected", "Present"), "oos");
    assert.equal(judgeResult("Negative", "Detected"), "oos");
    assert.equal(judgeResult("Sterile", "Growth observed"), "oos");
  });

  it("does not infer compliance from a result word with contradicting or unrelated content", () => {
    assert.equal(judgeResult("Sterile", "Sterile, growth observed"), "unparseable");
    assert.equal(judgeResult("White powder", "Complies except discoloration"), "unparseable");
    assert.equal(judgeResult("White powder", "Positive"), "unparseable");
    assert.equal(judgeResult("See method", "See method"), "unparseable");
    assert.equal(judgeResult("As specified", "As specified"), "unparseable");
  });

  it("accepts meaningful exact matching and unqualified explicit conformity", () => {
    assert.equal(judgeResult("White powder", "white powder"), "pass");
    assert.equal(judgeResult("Sterile", "Sterile"), "pass");
    assert.equal(judgeResult("Not detected", "Absent"), "pass");
    assert.equal(judgeResult("White powder", "Complies"), "pass");
    assert.equal(judgeResult("White powder", "Does not comply"), "oos");
  });
});

it("does not map fields from a CSV record with a different number of columns", () => {
  const [check] = analyseCoa("Certificate of Analysis", [{ name: "coa.csv", mime: "text/csv", bytes: new TextEncoder().encode("Test,Specification,Result\nAssay,NMT 0.5%,0.1%,extra") }]);
  assert.equal(check?.rows[0]?.verdict, "unparseable");
});

it("rejects negative values and limits for inherently nonnegative units", () => {
  assert.equal(judgeResult("NMT 0.1%", "-3%"), "unparseable");
  assert.equal(judgeResult("NMT 100 ppm w/w", "-10 ppm w/w"), "unparseable");
  assert.equal(judgeResult("NMT 0.5 mg", "-0.1 mg"), "unparseable");
  assert.equal(judgeResult("NLT -1 mg", "1 mg"), "unparseable");
  assert.equal(judgeResult("NMT -10°C", "-12°C"), "pass");
});

it("retains named analytical rows after a header even with metadata-like names or blank fields", () => {
  const [check] = analyseCoa("Certificate of Analysis\nTest | Specification | Result\nProduct assay | NLT 98% | 97%\nStorage-related impurity | NMT 0.1% | 0.5%\nAppearance | |", []);
  assert.equal(check?.rows.length, 3);
  assert.equal(check?.oos, 2);
  assert.equal(check?.unparseable, 1);
  const [csv] = analyseCoa("Certificate of Analysis", [{ name: "coa.csv", mime: "text/csv", bytes: new TextEncoder().encode("Test,Specification,Result\nAppearance,,") }]);
  assert.equal(csv?.unparseable, 1);
});

it("stops the recognized table context at an explicit report footer", () => {
  const [check] = analyseCoa("Certificate of Analysis\nTest | Specification | Result\nAssay | NLT 98% | 97%\nEnd of report\nCustomer | |", []);
  assert.equal(check?.rows.length, 1);
  assert.equal(check?.oos, 1);
});
