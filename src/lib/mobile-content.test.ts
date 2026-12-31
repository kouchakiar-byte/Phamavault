import assert from "node:assert/strict";
import { test } from "node:test";
import { mobileContentBundle } from "./mobile-content.ts";

test("the content bundle is versioned and includes nav, news, calculators and pharmacy data", () => {
  const bundle = mobileContentBundle();
  assert.equal(bundle.version, "1");
  assert.equal(bundle.revision.length, 16);
  assert.equal(bundle.nav.length, 9);
  assert.ok(bundle.news.articles.length >= 1);
  assert.equal(bundle.calculators.items.length, 57);
  assert.ok(bundle.pharmacy.supplements.length >= 100);
  assert.ok(bundle.pharmacy.drugs.length >= 10);
  const sjw = bundle.pharmacy.supplements.find((rule) => rule.id.startsWith("sjw"));
  assert.ok(sjw?.grade);
  assert.ok((sjw?.refs.length ?? 0) > 0);
  assert.equal(mobileContentBundle().revision, bundle.revision);
});
