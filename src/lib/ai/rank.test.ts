import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { buildIndex, searchIndex } from "./rank.ts";
import { windowChunks } from "./chunks.ts";

const chunks = [
  {
    id: "1",
    kind: "handbook",
    title: "Magnesium stearate lubrication",
    text: "Magnesium stearate is a lubricant. Over-mixing spreads a hydrophobic film and slows dissolution.",
    path: "handbooks#hb-solid",
  },
  {
    id: "2",
    kind: "excipient",
    title: "Lactose monohydrate",
    text: "Lactose monohydrate is a filler used in tablets and capsules.",
    path: "excipients/lactose-monohydrate",
  },
  {
    id: "3",
    kind: "sop",
    title: "QA-001 Preparation of SOPs",
    text: "Each SOP has a code, a revision number and a controlled copy.",
    path: "qa/qa-001",
  },
];

describe("PharmaVault Knowledge Base ranking", () => {
  const index = buildIndex(chunks);

  it("ranks the passage that contains the query above the others", () => {
    const hits = searchIndex(index, "magnesium stearate lubricant dissolution");
    assert.ok(hits.length >= 1);
    assert.equal(hits[0]?.chunk.path, "handbooks#hb-solid");
  });

  it("finds an SOP by its code", () => {
    const hits = searchIndex(index, "QA-001");
    assert.equal(hits[0]?.chunk.kind, "sop");
  });

  it("returns nothing for an empty query", () => {
    assert.deepEqual(searchIndex(index, "و از به"), []);
  });

  it("splits a long passage into a bounded number of windows", () => {
    const parts = windowChunks([{ kind: "sop", title: "Long", path: "qa/x", text: "step\n".repeat(2000), maxWindows: 3 }], 500);
    assert.equal(parts.length, 3);
    assert.ok(parts.every((part) => part.text.length <= 500));
  });
});
