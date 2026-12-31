import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { describe, it } from "node:test";
import { supportCopy } from "../../content/support.ts";
import { detectQuestionLanguage } from "./language.ts";
import { isMedicalSupportQuestion, supportSystemPrompt, wantsHumanSupport } from "./support-rules.ts";
import { supportContact, supportKnowledge } from "./support-knowledge.ts";

const read = (path: string) => readFileSync(new URL(path, import.meta.url), "utf8");

describe("online support knowledge", () => {
  it("grounds answers in published nav, prices and contact details", () => {
    const text = supportKnowledge("fa");
    assert.match(text, /\/fa\/tools/);
    assert.match(text, /\/fa\/excipients/);
    assert.match(text, /\/fa\/materials/);
    assert.match(text, /\/fa\/suppliers/);
    assert.match(text, /1,200,000/);
    assert.match(text, /7,450,000/);
    assert.match(text, /4,250,000/);
    assert.match(text, /14,900,000/);
    assert.match(text, /email-only/);
    assert.match(text, /account\/forgot/);
    assert.match(text, /info@pharmavault\.ir/);
    assert.match(text, /0938 941 1123/);
    assert.match(text, /021 8605 3484/);
    assert.match(text, /Outside Iran/);
  });

  it("exposes the existing contact page as the human fallback", () => {
    const contact = supportContact("en");
    assert.equal(contact.page, "/en/contact");
    assert.equal(contact.email, "info@pharmavault.ir");
    assert.deepEqual(contact.phones, ["021 8605 3484", "0938 941 1123"]);
  });
});

describe("online support rules", () => {
  it("answers in the language of the question, not the page locale", () => {
    assert.equal(detectQuestionLanguage("چگونه رمز عبور را بازیابی کنم؟", "en"), "fa");
    assert.equal(detectQuestionLanguage("How do I reset my password?", "fa"), "en");
    assert.match(supportSystemPrompt("fa"), /language of the question is Persian/);
    assert.match(supportSystemPrompt("en"), /language of the question is English/);
  });

  it("keeps the support prompt on site facts and off vendor names", () => {
    const prompt = supportSystemPrompt("fa");
    assert.match(prompt, /پشتیبانی فارماوالت/);
    assert.match(prompt, /PharmaVault AI/);
    assert.match(prompt, /Do not invent a price/);
    assert.equal(/\b(openai|chatgpt|claude|gemini|gpt-4)\b/i.test(prompt), false);
  });

  it("redirects medical and dosing questions and leaves navigation alone", () => {
    assert.equal(isMedicalSupportQuestion("برای بیمار 70 kg چه دوزی تجویز کنم؟"), true);
    assert.equal(isMedicalSupportQuestion("What dose of metformin should I take?"), true);
    assert.equal(isMedicalSupportQuestion("ماشین‌حساب دوز کودکان کجاست؟"), false);
    assert.equal(isMedicalSupportQuestion("Where is the excipient database?"), false);
  });

  it("recognises a request for a person", () => {
    assert.equal(wantsHumanSupport("می‌خواهم با پشتیبان انسانی صحبت کنم"), true);
    assert.equal(wantsHumanSupport("I want to talk to a person"), true);
    assert.equal(wantsHumanSupport("قیمت اشتراک فردی چقدر است؟"), false);
  });

  it("shows only PharmaVault support names in the widget copy", () => {
    assert.equal(supportCopy.button.fa, "پشتیبانی آنلاین");
    assert.equal(supportCopy.title.fa.includes("پشتیبانی فارماوالت"), true);
    assert.equal(supportCopy.title.en, "PharmaVault AI");
    const widget = read("../../components/support-chat.tsx");
    const route = read("../../app/api/ai/support/route.ts");
    assert.equal(/\b(openai|chatgpt|claude|gemini|gpt-4)\b/i.test(widget + route + supportCopy.title.fa), false);
  });
});
