import assert from "node:assert/strict";
import { test } from "node:test";
import { orangeBook, iranDrugs, pharmacyPage } from "./pharmacy.ts";
import { pages } from "./pages.ts";

// The saved register cannot establish domestic manufacturing or clinical equivalence.
test("Iranian register copy distinguishes records, roles and substitution", () => {
  assert.doesNotMatch(orangeBook.iranTitle.en, /manufacturers/i);
  assert.doesNotMatch(orangeBook.iranTitle.fa, /تولیدکنندگان داخلی/);
  assert.equal(orangeBook.iranCols.company.en, "Brand owner");
  assert.match(orangeBook.iranSource.en, /not.*manufactur/i);
  assert.match(iranDrugs.lead.en, /coverage.*incomplete/i);
  assert.match(iranDrugs.lead.fa, /پوشش.*ناقص/);
  assert.match(iranDrugs.lead.en, /does not.*equivalence/i);
  assert.match(iranDrugs.lead.fa, /هم‌ارزی.*اثبات نمی‌کند/);
  assert.doesNotMatch(JSON.stringify([orangeBook, iranDrugs, pharmacyPage]), /irc\.fda\.gov\.ir\/nfi|nfi\.ttac\.ir/i);
});

test("Supplier ranking and maintenance dates are not qualification or record freshness", () => {
  const t = pages.suppliers;
  assert.doesNotMatch(t.sorts.cred.en, /credibility|reliable/i);
  assert.doesNotMatch(t.sorts.cred.fa, /اعتبار|معتبر/);
  assert.match(t.orderText.en, /not.*qualification/i);
  assert.match(t.orderText.fa, /تأیید صلاحیت/);
  assert.match(t.about.map(x => x.en).join(" "), /stock/i);
  assert.match(t.about.map(x => x.en).join(" "), /GMP/);
  assert.match(t.about.map(x => x.en).join(" "), /link check/i);
  assert.match(t.about.map(x => x.fa).join(" "), /موجودی/);
});

test("a missing brand field is not evidence that the drug is sold as generic", () => {
  assert.match(iranDrugs.genericOnly.en, /not recorded/i);
  assert.match(iranDrugs.genericOnly.fa, /ثبت نشده/);
});
