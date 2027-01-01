import assert from "node:assert/strict";
import { test } from "node:test";
import { navGroups } from "./nav-groups.ts";
import { issues } from "./weekly.ts";

test("Education links to the Persian bulletin", () => {
  const item = navGroups.find(g => g.key === "education")?.items.find(i => i.key === "weekly");
  assert.equal(item?.absoluteHref, "/fa/weekly");
});

test("Friday issues are newest first with distinct, referenced papers", () => {
  assert.ok(issues.length);
  const seen = new Set<string>();
  for (const [index, issue] of issues.entries()) {
    assert.equal(new Date(issue.date).getUTCDay(), 5);
    if (index) assert.ok(issues[index - 1].date > issue.date);
    for (const paper of issue.papers) {
      const doi = paper.doi.toLowerCase();
      assert.match(doi, /^10\.\d{4,9}\/\S+$/);
      assert.ok(!seen.has(doi), doi);
      seen.add(doi);
      for (const field of Object.values(paper)) assert.ok(field.trim(), doi);
    }
  }
});
