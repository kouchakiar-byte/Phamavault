import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { showMixed } from "../bidi.ts";

describe("mixed answer text", () => {
  it("keeps a citation marker as one left-to-right run", () => {
    const out = showMixed("افزوده می‌شود. [1]");
    assert.ok(out.includes("\u2066[1]\u2069"));
    assert.equal(out.includes("[\u2066"), false);
  });

  it("still isolates an English term beside the citation", () => {
    const out = showMixed("یک Lubricant است. [1]");
    assert.ok(out.includes("\u2066Lubricant\u2069"));
    assert.ok(out.includes("\u2066[1]\u2069"));
  });
});
