import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { diversifySources, isSynthesisQuery, synthesisPrompt, synthesisTopics } from "./synthesis.ts";
import type { Ranked } from "./rank.ts";

const hit = (kind: string, id: string, score: number): Ranked => ({
  score,
  chunk: { id, kind, title: kind, text: kind, path: id },
});

describe("multi-section synthesis", () => {
  it("detects a question that combines formulation, compatibility, QC and ICH/CTD", () => {
    const question = "For an Ibuprofen tablet, summarise the formulation, API-excipient compatibility, QC dissolution tests and the ICH Q1A / CTD module 3 references.";
    assert.equal(isSynthesisQuery(question), true);
    assert.deepEqual(synthesisTopics(question).sort(), ["compatibility", "ctd", "formulation", "ich", "qc"]);
    assert.match(synthesisPrompt(question, "en"), /multi-section/);
  });

  it("does not treat a single-topic question as a synthesis", () => {
    assert.equal(isSynthesisQuery("نقش Disintegrant چیست؟"), false);
  });

  it("keeps a passage from each asked Knowledge Center topic", () => {
    const hits = [hit("supplier", "s", 20), hit("handbook", "h", 18), hit("compatibility", "c", 10), hit("qc", "q", 9), hit("ich", "i", 8), hit("ctd", "t", 7)];
    const picked = diversifySources("formulation compatibility QC ICH CTD", hits, 5);
    const kinds = picked.map((item) => item.chunk.kind);
    for (const kind of ["handbook", "compatibility", "qc", "ich", "ctd"]) assert.equal(kinds.includes(kind), true, kind);
  });
});
