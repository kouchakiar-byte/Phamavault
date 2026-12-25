import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { windowChunks } from "./chunks.ts";
import { knowledgeCenterDrafts, orangeBookDraft } from "./knowledge-center.ts";
import { buildIndex, searchIndex } from "./rank.ts";
import { citeTitle } from "./sections.ts";

describe("Knowledge Center indexing", () => {
  const drafts = knowledgeCenterDrafts();
  const chunks = windowChunks(drafts);
  const index = buildIndex(chunks);

  it("indexes the previously missing site sections with bilingual section names", () => {
    const kinds = new Set(chunks.map((chunk) => chunk.kind));
    for (const kind of ["qc", "coa", "pharmacy", "interaction", "leaflet", "supplement", "pediatric", "reference", "orange-book", "compatibility", "bioequivalence", "salt", "solubility", "calculator", "ich", "ctd"]) {
      assert.equal(kinds.has(kind), true, kind);
    }
    assert.ok(drafts.length > 50);
    assert.ok(drafts.every((draft) => draft.sectionFa && draft.sectionEn));
  });

  it("finds QC, compatibility, bioequivalence and ICH body text", () => {
    assert.ok(searchIndex(index, "USP 905 acceptance value AV uniformity", 8).some((hit) => hit.chunk.kind === "qc" || hit.chunk.kind === "calculator"));
    assert.ok(searchIndex(index, "Maillard reaction lactose amine", 8).some((hit) => hit.chunk.kind === "compatibility"));
    assert.ok(searchIndex(index, "ICH M13A washout half-lives", 8).some((hit) => hit.chunk.kind === "bioequivalence" || hit.chunk.kind === "ich"));
    assert.ok(searchIndex(index, "ICH Q1A accelerated 40 °C", 8).some((hit) => /40/.test(hit.chunk.text)));
    assert.ok(chunks.some((chunk) => chunk.kind === "ich" && /PDE/.test(chunk.text)));
  });

  it("puts the Knowledge Center section on a citation title", () => {
    const hit = chunks.find((chunk) => chunk.kind === "qc" && chunk.sectionFa);
    assert.ok(hit);
    assert.match(citeTitle(hit!, "fa"), /کنترل کیفیت/);
    assert.match(citeTitle(hit!, "en"), /Quality Control/);
  });

  it("builds a compact Orange Book passage for a named ingredient", () => {
    const draft = orangeBookDraft("atorvastatin");
    assert.ok(draft);
    assert.equal(draft?.kind, "orange-book");
    assert.match(draft?.text ?? "", /ATORVASTATIN|atorvastatin/i);
  });
});
