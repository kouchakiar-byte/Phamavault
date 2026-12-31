import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { describe, it } from "node:test";

const numbered = /Model [123]|PharmaVault Model|مدل جایگزین/;

const read = (path: string) => readFileSync(new URL(path, import.meta.url), "utf8");

describe("user-visible PharmaVault AI names", () => {
  const copy = read("../../content/ai.ts");
  const chat = read("../../components/ai-chat.tsx");
  const page = read("../../app/[lang]/ai/page.tsx");
  const support = read("../../content/support.ts") + read("../../components/support-chat.tsx");

  it("replaces the introduction that numbered the three models", () => {
    assert.match(copy, /PharmaVault AI reviews each question and prepares the answer using the material on this site\./);
    assert.match(copy, /هر پرسش را بررسی می‌کند و پاسخ را با استفاده از مطالب سایت آماده می‌کند/);
    assert.match(copy, /eyebrow: bi\("PharmaVault Router", "PharmaVault Router"\)/);
    assert.equal(copy.includes("models: ["), false);
    assert.equal(numbered.test(copy), false);
  });

  it("names PharmaVault AI when an answer fails or comes from another slot", () => {
    assert.match(copy, /PharmaVault AI did not answer just now\. Please try again shortly\./);
    assert.match(copy, /در این لحظه \$\{ltr\("PharmaVault AI"\)\} پاسخ نداد/);
    assert.match(copy, /The answer was given by PharmaVault AI\./);
    assert.equal(copy.includes("fallback PharmaVault"), false);
    assert.equal(copy.includes("fallback model"), false);
    assert.match(copy, /پاسخ توسط \$\{ltr\("PharmaVault AI"\)\} داده شد/);
  });

  it("shows PharmaVault AI above an answer from any slot", () => {
    assert.equal(numbered.test(chat), false);
    assert.equal(numbered.test(page), false);
    assert.match(chat, /model1: "PharmaVault AI"/);
    assert.match(chat, /model2: "PharmaVault AI"/);
    assert.match(chat, /model3: "PharmaVault AI"/);
  });

  it("names the support panel PharmaVault AI and never a vendor", () => {
    assert.match(support, /پشتیبانی فارماوالت/);
    assert.match(support, /PharmaVault AI/);
    assert.equal(/\b(openai|chatgpt|claude|gemini|gpt-4)\b/i.test(support), false);
  });
});
