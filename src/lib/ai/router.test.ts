import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { FALLBACK_ORDER, pickModel, routeChain } from "./router.ts";

describe("PharmaVault Router", () => {
  it("keeps the preferred model when it is configured", () => {
    assert.deepEqual(pickModel("model1", ["model1", "model3"]), { slot: "model1", fallback: false });
    assert.deepEqual(pickModel("model3", ["model3"]), { slot: "model3", fallback: false });
  });

  it("falls back when the preferred model is missing", () => {
    assert.deepEqual(pickModel("model2", ["model1"]), { slot: "model1", fallback: true });
    assert.deepEqual(pickModel("model1", ["model2"]), { slot: "model2", fallback: true });
    assert.deepEqual(pickModel("model3", ["model1", "model2"]), { slot: "model1", fallback: true });
  });

  it("returns null when nothing is configured", () => {
    assert.equal(pickModel("model1", []), null);
    assert.deepEqual(routeChain("model2", []), []);
  });

  it("tries the document model first for an upload, then the text models", () => {
    assert.deepEqual(routeChain("model2", ["model1", "model2", "model3"]), ["model2", "model1", "model3"]);
    assert.deepEqual(FALLBACK_ORDER.model1, ["model1", "model3", "model2"]);
  });
});
