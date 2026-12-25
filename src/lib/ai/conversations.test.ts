import assert from "node:assert/strict";
import { describe, it } from "node:test";
import {
  conversationTitle,
  isConversationId,
  listConversations,
  ownsConversation,
  sanitizeTurns,
} from "./conversations.ts";

describe("saved chat ownership and fallback", () => {
  it("accepts only a conversation that belongs to the signed-in account", () => {
    assert.equal(ownsConversation({ userId: "7" }, "7"), true);
    assert.equal(ownsConversation({ userId: "7" }, "8"), false);
    assert.equal(ownsConversation(null, "7"), false);
  });

  it("rejects a malformed history and keeps a short title from the first question", () => {
    assert.equal(sanitizeTurns([{ role: "system", content: "no" }]), null);
    const turns = sanitizeTurns([
      { role: "user", content: "  Assay of Ibuprofen  " },
      { role: "assistant", content: "The assay is a QC test." },
    ]);
    assert.equal(turns?.[0]?.content, "Assay of Ibuprofen");
    assert.equal(conversationTitle(turns ?? []), "Assay of Ibuprofen");
    assert.equal(isConversationId("not-an-id"), false);
    assert.equal(isConversationId("2c1e0b6a-4d3f-4a21-9c8e-1b7a6d5e4f30"), true);
  });

  it("falls back to an empty list when the database is not configured", async () => {
    const previous = process.env.DATABASE_URL;
    delete process.env.DATABASE_URL;
    const listed = await listConversations("7");
    assert.equal(listed.persisted, false);
    assert.deepEqual(listed.conversations, []);
    if (previous === undefined) delete process.env.DATABASE_URL;
    else process.env.DATABASE_URL = previous;
  });
});
