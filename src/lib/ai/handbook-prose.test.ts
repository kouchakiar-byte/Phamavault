import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { chapterTitle, extractProse, freeHandbookDrafts } from "./handbook-prose.ts";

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

  it("reads a defectChapter title instead of falling back to the file name", () => {
    const source = `export default () => defectChapter({
  eyebrow: "فصل 2",
  title: "Capping (جدا شدن کلاهک قرص)",
  en: "Capping",
});`;
    assert.deepEqual(chapterTitle(source), { fa: "Capping (جدا شدن کلاهک قرص)", en: "Capping" });
    const drafts = freeHandbookDrafts();
    for (const id of ["ch02", "ch03", "ch04", "ch05", "ch06", "ch07"]) {
      const draft = drafts.find((item) => item.path === `free-handbooks/tablet-defects#${id}`);
      assert.ok(draft, id);
      assert.equal(draft.title.includes(`tablet-defects ${id}`), false);
      assert.match(draft.title, /[A-Za-z\u0600-\u06FF]/);
    }
    assert.match(drafts.find((item) => item.path === "free-handbooks/tablet-defects#ch02")?.title ?? "", /Capping/);
  });
});
