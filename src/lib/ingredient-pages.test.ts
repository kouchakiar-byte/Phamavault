import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { ingredientPage, ingredientPages, relatedPages } from "./ingredient-pages.ts";
import { brandsWith } from "./supplement-brands.ts";

describe("ingredient interaction pages", () => {
  it("give every ingredient with a rule its own address", () => {
    assert.ok(ingredientPages.length > 80);
    assert.equal(new Set(ingredientPages.map((p) => p.slug)).size, ingredientPages.length);
    for (const p of ingredientPages) {
      assert.match(p.slug, /^[a-z0-9]+(-[a-z0-9]+)*$/, p.ingredient.id);
      assert.ok(p.findings.length > 0, p.slug);
    }
  });

  it("put the most serious interaction first", () => {
    assert.equal(ingredientPage("st-johns-wort")?.findings[0].rule.severity, "contraindicated");
    assert.ok(ingredientPage("ginkgo"));
    assert.equal(ingredientPage("not-a-herb"), undefined);
  });

  it("link to other pages, never to themselves", () => {
    const page = ingredientPage("ginkgo")!;
    const related = relatedPages(page);
    assert.ok(related.length > 2 && !related.includes(page));
  });

  it("name licensed products that hold the ingredient", () => {
    const { total, names } = brandsWith("milkthistle", 5);
    assert.ok(total > 20);
    assert.equal(names.length, 5);
  });
});
