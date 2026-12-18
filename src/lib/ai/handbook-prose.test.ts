import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { chapterTitle, extractProse } from "./handbook-prose.ts";

describe("handbook prose extraction", () => {
  it("keeps a chapter paragraph and drops figure markup", () => {
    const source = `export default () => \`
\${chapter("فصل 1", "مبانی جداسازی و پارامترهای کروماتوگرافی", "Chapter 1 — Separation fundamentals")}
\${p("HPLC روشی جداسازی است که در واحد کنترل کیفیت برای Assay و Impurities و Dissolution به کار می‌رود و نتیجه آن باید تکرارپذیر باشد.")}
\${svg(1, 1, "<path stroke=\\"#000\\" />")}
\``;
    const text = extractProse(source);
    assert.match(text, /Assay/);
    assert.equal(text.includes("stroke"), false);
    assert.deepEqual(chapterTitle(source), {
      fa: "مبانی جداسازی و پارامترهای کروماتوگرافی",
      en: "Chapter 1 — Separation fundamentals",
    });
  });
});
