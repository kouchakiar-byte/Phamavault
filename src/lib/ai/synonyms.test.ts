import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { describe, it } from "node:test";
import { expandAgainst } from "./expand.ts";
import { nameBases } from "./names.ts";

describe("bilingual retrieval synonyms", () => {
  it("strips a salt so the short Persian name still matches", () => {
    assert.ok(nameBases("متفورمین هیدروکلراید").includes("متفورمین"));
    assert.ok(nameBases("Amoxicillin trihydrate").includes("amoxicillin"));
    assert.ok(nameBases("آموکسی‌سیلین تری‌هیدرات").includes("اموکسی سیلین"));
  });

  it("adds the English drug name and a technical term to the query", () => {
    const drugs = expandAgainst("فرمول قرص متفورمین", [
      { phrases: ["metformin hydrochloride", "metformin", "متفورمین هیدروکلراید", "متفورمین"] },
    ]);
    assert.match(drugs, /metformin hydrochloride/);
    const term = expandAgainst("گرانولاسیون مرطوب چه اثری دارد؟", [{ phrases: ["wet granulation", "گرانولاسیون مرطوب"] }]);
    assert.match(term, /wet granulation/);
  });

  it("finds the short name inside the salt synonyms stored on the site", () => {
    const raw = JSON.parse(readFileSync(new URL("../../data/raw-materials.json", import.meta.url), "utf8")) as {
      items: { name: string; synonyms?: string }[];
    };
    const metformin = raw.items.find((item) => item.name === "Metformin hydrochloride");
    const amoxicillin = raw.items.find((item) => item.name === "Amoxicillin trihydrate");
    assert.ok(metformin);
    assert.ok(amoxicillin);
    const bases = (item: { name: string; synonyms?: string }) => [item.name, ...(item.synonyms ?? "").split(",")].flatMap((alias) => nameBases(alias));
    assert.ok(bases(metformin).includes("متفورمین"));
    assert.ok(bases(amoxicillin).includes("اموکسی سیلین"));
    assert.ok(bases(amoxicillin).includes("amoxicillin"));
  });
});