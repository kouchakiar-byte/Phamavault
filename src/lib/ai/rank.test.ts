import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { buildIndex, preferFormulation, searchIndex, selectPassages } from "./rank.ts";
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

  it("keeps two windows of one document and still returns another document", () => {
    const hits = [
      { chunk: chunks[0], score: 3 },
      { chunk: { ...chunks[0], id: "1b", text: "second window of the same handbook topic" }, score: 2 },
      { chunk: { ...chunks[0], id: "1c", text: "third window" }, score: 1 },
      { chunk: chunks[1], score: 1.5 },
    ];
    const picked = selectPassages(hits, 6, 2);
    assert.deepEqual(
      picked.map((chunk) => chunk.id),
      ["1", "1b", "2"],
    );
  });

  it("prefers a handbook passage for a formulation question when the scores are close", () => {
    const hits = [
      { chunk: chunks[2], score: 10 },
      { chunk: chunks[0], score: 8 },
    ];
    assert.equal(preferFormulation("فرمولاسیون قرص و Lubricant", hits)[0]?.chunk.kind, "handbook");
    assert.equal(preferFormulation("QA-001", hits)[0]?.chunk.kind, "sop");
    const far = [
      { chunk: chunks[2], score: 10 },
      { chunk: chunks[0], score: 3 },
    ];
    assert.equal(preferFormulation("فرمولاسیون قرص", far)[0]?.chunk.kind, "sop");
  });

  it("splits a long passage into a bounded number of windows", () => {
    const parts = windowChunks([{ kind: "sop", title: "Long", path: "qa/x", text: "step\n".repeat(2000), maxWindows: 3 }], 500);
    assert.equal(parts.length, 3);
    assert.ok(parts.every((part) => part.text.length <= 500));
  });
});
