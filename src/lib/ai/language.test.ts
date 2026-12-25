import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { answerLanguage, detectQuestionLanguage } from "./language.ts";

describe("question language", () => {
  it("reads a Persian question as Persian even when the page is English", () => {
    assert.equal(detectQuestionLanguage("چرا انحلال قرص بعد از گرانولاسیون مرطوب کند می‌شود؟", "en"), "fa");
  });

  it("reads an English question as English even when the page is Persian", () => {
    assert.equal(detectQuestionLanguage("Why does over-wetting slow dissolution of the tablet?", "fa"), "en");
  });

  it("keeps Persian when a Persian sentence also names an English technical term", () => {
    assert.equal(detectQuestionLanguage("نقش Disintegrant در قرص چیست؟", "en"), "fa");
  });

  it("falls back to the page locale when the question has no letters", () => {
    assert.equal(detectQuestionLanguage("400 mg", "fa"), "fa");
    assert.equal(detectQuestionLanguage("400 mg", "en"), "en");
    assert.equal(detectQuestionLanguage("   ", "en"), "en");
  });

  it("keeps the continued question language on a continuation turn", () => {
    assert.equal(
      answerLanguage(
        [
          { role: "user", content: "Explain wet granulation over-wetting." },
          { role: "assistant", content: "Over-wetting slows dissolution." },
          { role: "user", content: "Continue the answer" },
        ],
        "fa",
      ),
      "en",
    );
  });
});
