import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { searchUnified } from "./unified-interactions.ts";

describe("unified drug and supplement interaction search", () => {
  it("finds the warfarin–ibuprofen drug pair", () => {
    const hit = searchUnified("warfarin with ibuprofen");
    assert.ok(hit.drugs.some((d) => d.id === "warfarin"));
    assert.ok(hit.drugs.some((d) => d.id === "ibuprofen"));
    assert.ok(hit.pairs.length >= 1);
    assert.ok(hit.pairs[0].rules.some((r) => r.topic === "bleeding" || r.id.includes("nsaid") || r.severity === "major"));
    assert.equal(hit.supplements.length, 0);
  });

  it("returns supplement rules for curcumin with warfarin", () => {
    const hit = searchUnified("warfarin and curcumin");
    assert.ok(hit.supplements.some((r) => r.id === "turmeric-bleeding" || r.ing.includes("turmeric")));
  });

  it("returns magnesium–levothyroxine and zinc cation rules", () => {
    const mg = searchUnified("levothyroxine magnesium");
    assert.ok(mg.pairs.some((p) => p.rules.some((r) => r.id === "levo-cation")));
    const zn = searchUnified("ciprofloxacin zinc");
    assert.ok(zn.pairs.some((p) => p.rules.some((r) => r.id === "fq-cation")));
  });

  it("finds grapefruit with simvastatin and melatonin with warfarin", () => {
    const grape = searchUnified("simvastatin grapefruit");
    assert.ok(grape.pairs.length >= 1);
    const mel = searchUnified("melatonin warfarin");
    assert.ok(mel.supplements.some((r) => r.id.startsWith("melatonin")));
  });

  it("uses the ingredient-rule engine for vitamin K and warfarin", () => {
    const hit = searchUnified("vitamin K warfarin");
    assert.ok(hit.supplements.some((r) => r.id === "vitk-warfarin" && r.severity === "major"));
    assert.ok(hit.supplements.every((r) => r.ing.includes("vitk")));
    assert.ok(!hit.supplements.some((r) => r.id === "vite-bleeding"));
  });

  it("finds grapefruit with abemaciclib from the new labels", () => {
    const hit = searchUnified("abemaciclib grapefruit");
    assert.ok(hit.pairs.some((p) => p.rules.some((r) => r.id === "grapefruit-abemaciclib")));
    assert.ok(hit.supplements.some((r) => r.id === "grapefruit-abemaciclib"));
  });

  it("flags GLP-1 delayed gastric emptying with an oral medicine", () => {
    const hit = searchUnified("semaglutide warfarin");
    assert.ok(hit.pairs.some((p) => p.rules.some((r) => r.topic === "gastric-emptying")));
  });

  it("flags SGLT2 inhibitor volume depletion with a loop diuretic", () => {
    const hit = searchUnified("empagliflozin furosemide");
    assert.ok(hit.pairs.some((p) => p.rules.some((r) => r.topic === "volume")));
  });
});
