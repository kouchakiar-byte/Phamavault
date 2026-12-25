import assert from "node:assert/strict";
import { afterEach, describe, it } from "node:test";
import {
  clearEmbedCache,
  embedKey,
  getPassageEmbedding,
  getQueryEmbedding,
  missingEmbeddings,
  passageCacheSize,
  setPassageEmbedding,
  setQueryEmbedding,
} from "./embed-cache.ts";

describe("passage embedding cache", () => {
  afterEach(() => clearEmbedCache());

  it("keys a passage by a stable hash of its text", () => {
    assert.equal(embedKey("Binder 2%"), embedKey("Binder 2%"));
    assert.notEqual(embedKey("Binder 2%"), embedKey("Binder 3%"));
  });

  it("returns a cached passage and reports only the misses", () => {
    setQueryEmbedding("dissolution", [1, 0]);
    setPassageEmbedding("passage a", [0, 1]);
    assert.deepEqual(getQueryEmbedding("dissolution"), [1, 0]);
    assert.deepEqual(getPassageEmbedding("passage a"), [0, 1]);
    assert.deepEqual(missingEmbeddings("dissolution", ["passage a", "passage b"]), {
      query: false,
      passages: ["passage b"],
    });
    assert.equal(passageCacheSize(), 1);
  });

  it("asks for the query again when only passages are cached", () => {
    setPassageEmbedding("passage a", [0.2, 0.8]);
    assert.deepEqual(missingEmbeddings("new question", ["passage a"]), {
      query: true,
      passages: [],
    });
  });
});
