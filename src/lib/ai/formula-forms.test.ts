import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { presentFormula } from "./formula.ts";
import { answerDocx, answerXlsx } from "./export.ts";

describe("semi-solid and liquid formula reports", () => {
  it("builds a cream table with percent, pack mass, batch quantity, IPC and stability notes", () => {
    const presented = presentFormula([{ role: "user", content: "Propose a starting formula for a Hydrocortisone cream at 1%." }], "en");
    assert.equal(presented?.mode, "explain");
    if (presented?.mode !== "explain" || !presented.card) return;
    assert.ok(presented.card.columns.includes("% w/w"));
    assert.ok(presented.card.columns.some((column) => /pack|unit/i.test(column)));
    assert.ok(presented.card.rows.length >= 4);
    assert.match(presented.prompt, /IPC|Process parameters/i);
    assert.match(presented.prompt, /ICH Q1A/);
    assert.match(presented.card.brief, /Hydrocortisone|hydrocortisone/i);
  });

  it("builds an oral suspension report in Persian", () => {
    const presented = presentFormula([{ role: "user", content: "فرمول سوسپانسیون خوراکی ایبوپروفن 2% را بده" }], "fa");
    assert.equal(presented?.mode, "explain");
    if (presented?.mode !== "explain" || !presented.card) return;
    assert.ok(presented.card.columns.includes("% w/w"));
    assert.match(presented.card.sourceNote, /الگو/);
    assert.match(presented.prompt, /پایداری|IPC|فرایند/);
  });

  it("exports a semi-solid formula table to Word and Excel", async () => {
    const presented = presentFormula([{ role: "user", content: "Give me a formula for a Hydrocortisone ointment 1%." }], "en");
    assert.equal(presented?.mode, "explain");
    if (presented?.mode !== "explain" || !presented.card) return;
    assert.ok(presented.card.rows.every((row) => row.length === presented.card!.columns.length));
    assert.ok(presented.card.columns.length >= 5);
    const copy = {
      brand: "PharmaVault",
      question: "Question",
      answer: "Answer",
      sources: "Sources",
      disclaimer: "Informational.",
      statistics: "Statistics",
      column: "Column",
      metric: "Metric",
      value: "Value",
    };
    const book = answerXlsx({ locale: "en", answer: "Starting template.", stats: [], formula: presented.card, copy });
    assert.ok(book);
    assert.match(book!.name, /\.xlsx$/);
    const doc = await answerDocx({
      locale: "en",
      question: "Give me a formula for a Hydrocortisone ointment 1%.",
      answer: "Starting template.",
      sources: [],
      origin: "https://pharmavault.ir",
      copy,
      formula: presented.card,
    });
    assert.match(doc.name, /\.docx$/);
    assert.ok(doc.data.length > 100);
  });
});
