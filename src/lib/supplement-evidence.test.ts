import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { contradictedRules, gradeFromRefs, PRIMARY_UNVERIFIED, sourceSummary } from "../data/supplement-evidence.ts";
import { ingredientRules } from "../data/supplement-rules.ts";

describe("supplement evidence layer", () => {
  it("gives every rule a grade, a URL on every reference, and a qualifying source for a strong grade", () => {
    assert.ok(ingredientRules.length > 0);
    for (const rule of ingredientRules) {
      assert.ok(rule.grade === "strong" || rule.grade === "moderate" || rule.grade === "weak", `${rule.id}: grade`);
      assert.ok(rule.primarySource === "verified" || rule.primarySource === PRIMARY_UNVERIFIED, `${rule.id}: primary source`);
      assert.ok(rule.refs.length > 0, `${rule.id}: refs`);
      for (const ref of rule.refs) {
        assert.ok(ref.url && ref.url.startsWith("https://"), `${rule.id}: reference URL`);
        if (ref.kind === "article") assert.ok(ref.doi && ref.url === `https://doi.org/${ref.doi}`, `${rule.id}: DOI ${ref.doi}`);
      }
      if (rule.grade === "strong") {
        const qualifying = rule.refs.some((ref) =>
          ref.supportsClaim !== false && (
            ref.kind === "fda-label" || ref.kind === "smpc" || ref.kind === "ema-hmpc" || ref.kind === "cochrane" ||
            (ref.kind === "article" && (ref.design === "controlled-human" || ref.design === "systematic-review"))
          ),
        );
        assert.ok(qualifying, `${rule.id}: strong grade without a qualifying source`);
      }
      const labelOnly = rule.refs.filter((ref) => (ref.kind === "fda-label" || ref.kind === "smpc") && ref.supportsClaim !== false);
      if (rule.grade === "strong" && labelOnly.length === rule.refs.filter((ref) => ref.supportsClaim !== false && (ref.kind === "fda-label" || ref.kind === "smpc" || ref.kind === "ema-hmpc" || ref.kind === "cochrane" || (ref.kind === "article" && (ref.design === "controlled-human" || ref.design === "systematic-review")))).length) {
        assert.ok(labelOnly.length > 0, `${rule.id}: strong label grade without a label that states the claim`);
      }
      assert.equal(rule.grade, gradeFromRefs(rule.refs), `${rule.id}: grade matches attached sources`);
    }
  });

  it("counts only source categories that the rules actually use", () => {
    const summary = sourceSummary(ingredientRules);
    assert.equal(summary.total, ingredientRules.length);
    assert.equal(summary.grades.strong + summary.grades.moderate + summary.grades.weak, ingredientRules.length);
    for (const row of summary.categories) assert.ok(row.rulesUsing > 0, row.kind);
    assert.ok(summary.categories.some((row) => row.kind === "fda-label"));
    assert.ok(!summary.categories.some((row) => row.kind === "cochrane"), "Cochrane is not attached to any rule");
  });

  it("keeps contradicted rules in the list for review", () => {
    const ids = new Set(ingredientRules.map((rule) => rule.id));
    for (const row of contradictedRules) assert.ok(ids.has(row.id), row.id);
  });

  it("does not grade a rule strong from a label that does not state the interaction", () => {
    const glucosamine = ingredientRules.find((rule) => rule.id === "glucosamine-warfarin");
    const digoxin = ingredientRules.find((rule) => rule.id === "calcium-digoxin");
    assert.ok(glucosamine && glucosamine.grade !== "strong");
    assert.ok(digoxin && digoxin.grade !== "strong");
    assert.equal(glucosamine?.primarySource, "verified");
  });
});
