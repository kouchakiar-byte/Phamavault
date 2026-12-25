import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { fuseRrf, fuseWeighted, rankByCosine } from "./hybrid.ts";

const a = { chunk: { id: "a" }, score: 4 };
const b = { chunk: { id: "b" }, score: 3 };
const c = { chunk: { id: "c" }, score: 2 };

describe("hybrid retrieval ranking", () => {
  it("lets a vector neighbour outrank a weaker lexical-only hit", () => {
    const fused = fuseRrf([a, b], [c, a], 3);
    assert.equal(fused[0]?.chunk.id, "a");
    assert.ok(fused.some((hit) => hit.chunk.id === "c"));
  });

  it("ranks cosine neighbours and ignores near-orthogonal vectors", () => {
    const hits = rankByCosine(
      [1, 0],
      [
        { id: "near", vector: [0.9, 0.1] },
        { id: "far", vector: [0, 1] },
      ],
      2,
    );
    assert.equal(hits[0]?.id, "near");
    assert.equal(hits.some((hit) => hit.id === "far"), false);
  });

  it("blends lexical and vector scores", () => {
    assert.ok(fuseWeighted(1, 0) < fuseWeighted(1, 1));
    assert.ok(fuseWeighted(0, 1) > fuseWeighted(0.2, 0));
  });
});
