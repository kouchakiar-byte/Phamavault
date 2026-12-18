import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { contextMessages, isContinuation, parseHistory, retrievalText } from "./history.ts";

describe("chat history", () => {
  it("trims a long thread instead of rejecting it", () => {
    const messages = Array.from({ length: 30 }, (_, index) => ({
      role: index % 2 === 0 ? "user" : "assistant",
      content: `m${index}`,
    }));
    messages[29] = { role: "user", content: "latest" };
    const parsed = parseHistory(messages);
    assert.ok(parsed);
    assert.equal(parsed.length, 24);
    assert.equal(parsed[parsed.length - 1]?.content, "latest");
    assert.equal(parsed[0]?.content, "m6");
  });

  it("still rejects a thread that does not end with the user", () => {
    assert.equal(parseHistory([{ role: "assistant", content: "only" }]), null);
    assert.equal(parseHistory([]), null);
  });

  it("recognises a continuation and keeps the question underneath it", () => {
    assert.equal(isContinuation("ادامه پاسخ"), true);
    assert.equal(isContinuation("Continue the answer"), true);
    assert.equal(isContinuation("فرمول قرص را بده"), false);
    const messages = [
      { role: "user" as const, content: "انحلال را توضیح بده" },
      { role: "assistant" as const, content: "پاسخ ناقص" },
      { role: "user" as const, content: "ادامه پاسخ" },
    ];
    assert.equal(contextMessages(messages).at(-1)?.content, "پاسخ ناقص");
  });

  it("uses the previous turn when the new question is short", () => {
    const text = retrievalText([
      { role: "user", content: "نقش Croscarmellose در قرص چیست و محدوده مصرف آن کدام است؟" },
      { role: "assistant", content: "Croscarmellose یک Superdisintegrant است." },
      { role: "user", content: "و برای کپسول؟" },
    ]);
    assert.match(text, /Croscarmellose/);
    assert.match(text, /کپسول/);
  });
});
