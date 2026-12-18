import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { parseMarkdown } from "./markdown.ts";

describe("answer markdown", () => {
  it("reads a heading, a list and a table", () => {
    const blocks = parseMarkdown(["## محدوده", "", "- Binder در گرانول", "", "| جزء | mg |", "| --- | --- |", "| API | 400 |", "| MCC | 120 |"].join("\n"));
    assert.equal(blocks[0]?.kind, "h");
    if (blocks[0]?.kind === "h") assert.equal(blocks[0].text, "محدوده");
    assert.equal(blocks[1]?.kind, "ul");
    assert.equal(blocks[2]?.kind, "table");
    if (blocks[2]?.kind === "table") {
      assert.deepEqual(blocks[2].header, ["جزء", "mg"]);
      assert.deepEqual(blocks[2].rows[1], ["MCC", "120"]);
    }
  });
});
