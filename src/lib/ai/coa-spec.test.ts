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
