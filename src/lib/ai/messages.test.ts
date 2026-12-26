import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { PASSAGE_CHARS, languageRule, reviewMessages, systemPrompt } from "./messages.ts";

describe("expert prompt", () => {
  it("asks for a structured technical answer and keeps the safety rules", () => {
    const prompt = systemPrompt("fa", [{ title: "Binder", path: "/fa/handbooks#x", text: "x".repeat(1500) }]);
    assert.match(prompt, /senior formulation, analytical and regulatory scientist/);
    assert.match(prompt, /short direct answer/);
    assert.match(prompt, /Do not invent numeric limits/);
    assert.match(prompt, /PharmaVault AI/);
    assert.match(prompt, /formal written Persian/);
    assert.match(prompt, /language of the question is Persian/);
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

describe("language rule", () => {
  it("keeps the English answer rule unchanged", () => {
    assert.equal(languageRule("en"), "Answer in clear professional English. The language of the question is English.");
    assert.equal(languageRule("en").includes("می‌باشد"), false);
    assert.equal(languageRule("en").includes("Persian writing quality"), false);
  });

  it("keeps the Persian language-of-question rule and adds the writing-quality block", () => {
    const rule = languageRule("fa");
    assert.match(rule, /formal written Persian/);
    assert.match(rule, /experienced Iranian industrial pharmacist/);
    assert.match(rule, /language of the question is Persian/);
    assert.match(rule, /Use English digits/);
    assert.match(rule, /10 mg or 900 mL/);
    assert.match(rule, /Accuracy, citations, numbers and pharmaceutical terminology always win over style/);
    assert.match(rule, /«است» and «می‌شود»/);
    assert.match(rule, /«می‌باشد»/);
    assert.match(rule, /«لازم به ذکر است»/);
    assert.match(rule, /«شایان ذکر است»/);
    assert.match(rule, /«در راستای»/);
    assert.match(rule, /«نقش بسزایی ایفا می‌کند»/);
    assert.match(rule, /«از اهمیت ویژه‌ای برخوردار است»/);
    assert.match(rule, /«در دنیای امروز»/);
    assert.match(rule, /«در نهایت می‌توان گفت»/);
    assert.match(rule, /«مورد استفاده قرار می‌گیرد»/);
    assert.match(rule, /«دارای \.\.\. است»/);
    assert.match(rule, /Disintegrant مناسبی است/);
    assert.match(rule, /suggests is not «ثابت می‌کند»/);
    assert.match(rule, /associated with is not «باعث می‌شود»/);
    assert.match(rule, /«حدود»/);
    assert.match(rule, /«ممکن است»/);
    assert.match(rule, /«حداقل»/);
    assert.match(rule, /ZWNJ/);
    assert.match(rule, /«می‌شود»/);
    assert.match(rule, /«قرص‌ها»/);
    assert.match(rule, /«بزرگ‌تر»/);
    assert.match(rule, /«به‌عنوان»/);
    assert.match(rule, /never Arabic «ي» or «ك»/);
    assert.match(rule, /no em dash/);
    assert.match(rule, /«آزمون Dissolution»/);
    assert.match(rule, /100 mL, 10 mg, 900 mL, 25 °C, 0\.5 mg\/mL, 2 ppm/);
    assert.match(rule, /mL, not ml/);
    for (const term of ["Disintegrant", "Binder", "Lubricant", "Glidant", "Medium", "Assay", "System suitability", "HPLC", "SOP", "SmPC", "Excipient", "CQA", "CPP"]) {
      assert.equal(rule.includes(term), true, term);
    }
  });

  it("feeds the Persian writing-quality block into both draft and review prompts", () => {
    const draft = systemPrompt("fa", []);
    const review = String(reviewMessages("fa", "پیش‌نویس", [])[0]?.content ?? "");
    assert.match(draft, /Persian writing quality/);
    assert.match(review, /Persian writing quality/);
    assert.match(draft, /language of the question is Persian/);
    assert.match(review, /language of the question is Persian/);
  });

  it("does not put the Persian writing-quality block into an English prompt", () => {
    const draft = systemPrompt("en", []);
    const review = String(reviewMessages("en", "Draft.", [])[0]?.content ?? "");
    assert.match(draft, /language of the question is English/);
    assert.match(review, /language of the question is English/);
    assert.equal(draft.includes("Persian writing quality"), false);
    assert.equal(review.includes("Persian writing quality"), false);
  });
});
