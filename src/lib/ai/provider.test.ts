import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { answerWasCut } from "./finish.ts";

describe("truncated answers", () => {
  it("notices an output limit and ignores a normal stop", () => {
    assert.equal(answerWasCut("length"), true);
    assert.equal(answerWasCut("max_tokens"), true);
    assert.equal(answerWasCut("stop"), false);
    assert.equal(answerWasCut(null), false);
  });
});
