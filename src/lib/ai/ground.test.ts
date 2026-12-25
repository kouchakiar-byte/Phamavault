import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { groundAnswer } from "./ground.ts";

describe("answer grounding", () => {
  it("drops a citation that does not name a supplied passage and keeps a real one", () => {
    const out = groundAnswer("The Binder level is 2% [1]. A limit of 99% [8] is not supported.", {
      locale: "en",
      passageCount: 1,
      passages: "Binder level is 2%.",
      authority: "",
      stated: "",
    });
    assert.match(out.text, /\[1\]/);
    assert.equal(out.text.includes("[8]"), false);
    assert.equal(out.text.includes("99%"), false);
    assert.match(out.text, /verify in the official source/);
    assert.deepEqual(out.cited, [1]);
  });

  it("keeps a formula mass that the engine stated and flags one it did not", () => {
    const out = groundAnswer("The unit contains 400.00 mg of API, the market tablet is 250 mg, and 12.50 mg was added.", {
      locale: "en",
      passageCount: 0,
      passages: "",
      authority: "API 400.00 mg\nMCC 50.00 mg",
      stated: "market tablet 250 mg",
    });
    assert.match(out.text, /400\.00 mg/);
    assert.match(out.text, /250 mg/);
    assert.equal(out.text.includes("12.50"), false);
    assert.match(out.text, /verify in the official source/);
  });

  it("accepts a rounded restatement of an engine figure", () => {
    const out = groundAnswer("Drug load is 88.9%.", {
      locale: "fa",
      passageCount: 0,
      passages: "",
      authority: "88.89%",
      stated: "",
    });
    assert.match(out.text, /88\.9%/);
    assert.equal(out.text.includes("تطبیق شود"), false);
  });

  it("checks a cited quantity against that passage, not against a number in another passage", () => {
    const out = groundAnswer("The Binder level is 2% [1]. The unrelated figure 8% [1] is not in that passage.", {
      locale: "en",
      passageCount: 2,
      passages: "Binder level is 2%.\nA different test uses 8%.",
      passageList: [
        { title: "QC — Binder", text: "Binder level is 2%.", section: "Quality Control (QC)" },
        { title: "Handbook — other", text: "A different test uses 8%." },
      ],
      authority: "",
      stated: "",
    });
    assert.match(out.text, /2%/);
    assert.equal(out.text.includes("8%"), false);
    assert.match(out.text, /verify in the official source/);
  });
});
