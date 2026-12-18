import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { PASSAGE_CHARS, systemPrompt } from "./messages.ts";

describe("expert prompt", () => {
  it("asks for a structured technical answer and keeps the safety rules", () => {
    const prompt = systemPrompt("fa", [{ title: "Binder", path: "/fa/handbooks#x", text: "x".repeat(1500) }]);
    assert.match(prompt, /senior formulation, analytical and regulatory scientist/);
    assert.match(prompt, /short direct answer/);
    assert.match(prompt, /Do not invent numeric limits/);
    assert.match(prompt, /PharmaVault AI/);
    assert.match(prompt, /formal written Persian/);
    assert.equal(prompt.includes("language of the question"), false);
    assert.equal(prompt.includes("x".repeat(1500)), true);
    assert.equal(PASSAGE_CHARS >= 1500, true);
  });

  it("does not pass a passage longer than the budget", () => {
    const prompt = systemPrompt("en", [{ title: "Long", path: "/en/handbooks", text: "y".repeat(PASSAGE_CHARS + 400) }]);
    assert.equal(prompt.includes("y".repeat(PASSAGE_CHARS + 1)), false);
    assert.equal(prompt.includes("y".repeat(PASSAGE_CHARS)), true);
  });

  it("includes the formulation block when one was calculated", () => {
    const prompt = systemPrompt("fa", [], { formula: "API: Ibuprofen\n400.00 mg" });
    assert.match(prompt, /400\.00 mg/);
    assert.match(prompt, /authoritative formulation block/);
  });
});
