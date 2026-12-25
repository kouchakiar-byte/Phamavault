import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { groundingClean, isRegulatoryQuestion, isShortQuestion, needsReviewPass } from "./review.ts";

describe("conditional review pass", () => {
  it("skips a short technical question whose grounding already passed", () => {
    const draft = "Disintegrant به باز شدن قرص کمک می‌کند.";
    assert.equal(isShortQuestion("نقش Disintegrant چیست؟"), true);
    assert.equal(
      needsReviewPass({
        slot: "model1",
        question: "نقش Disintegrant چیست؟",
        draft,
        grounded: draft,
        formula: false,
        files: 0,
        stats: false,
      }),
      false,
    );
  });

  it("skips a longer draft when every figure and citation is already grounded", () => {
    const draft = "The Binder level in the passage is 2% [1].";
    assert.equal(groundingClean(draft, draft), true);
    assert.equal(
      needsReviewPass({
        slot: "model1",
        question: "What Binder level is stated for this wet granulation process on the handbook page?",
        draft,
        grounded: draft,
        formula: false,
        files: 0,
        stats: false,
      }),
      false,
    );
  });

  it("reviews a formula answer", () => {
    assert.equal(
      needsReviewPass({
        slot: "model1",
        question: "Propose a starting formula for Ibuprofen 400 mg.",
        draft: "API 400 mg.",
        grounded: "API 400 mg.",
        formula: true,
        files: 0,
        stats: false,
      }),
      true,
    );
  });

  it("reviews a regulatory question", () => {
    assert.equal(isRegulatoryQuestion("ICH Q1A storage conditions for the CTD stability section"), true);
    assert.equal(
      needsReviewPass({
        slot: "model1",
        question: "ICH Q1A storage conditions for the CTD stability section",
        draft: "Store at 25 °C.",
        grounded: "Store at 25 °C.",
        formula: false,
        files: 0,
        stats: false,
      }),
      true,
    );
  });

  it("reviews a draft whose grounding removed an unsupported quantity", () => {
    const draft = "The unspecified limit is 12.50 mg.";
    const grounded = "The unspecified limit is (verify in the official source).";
    assert.equal(groundingClean(draft, grounded), false);
    assert.equal(
      needsReviewPass({
        slot: "model1",
        question: "What fill weight should this capsule use according to the handbook?",
        draft,
        grounded,
        formula: false,
        files: 0,
        stats: false,
      }),
      true,
    );
  });

  it("never reviews plain calculator arithmetic", () => {
    assert.equal(
      needsReviewPass({
        slot: "model3",
        question: "Calculate the Carr index.",
        draft: "Carr index is 22.",
        grounded: "Carr index is 22.",
        formula: false,
        files: 0,
        stats: false,
      }),
      false,
    );
  });
});
