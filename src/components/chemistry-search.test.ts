import assert from "node:assert/strict";
import { test } from "node:test";
import { lessons } from "./chemistry-models.ts";
import { chemistryFormula, matchingChemistryLessons } from "./chemistry-search.ts";

test("Search finds each of the ten models' CAS identifiers in ASCII, Persian and Arabic numerals", () => {
  assert.equal(lessons.length, 10);
  for (const [index, lesson] of lessons.entries()) {
    const toPersian = lesson.cas.replace(/\d/g, d => String.fromCharCode(0x06f0 + Number(d)));
    const toArabic = lesson.cas.replace(/\d/g, d => String.fromCharCode(0x0660 + Number(d)));
    for (const cas of [lesson.cas, toPersian, toArabic]) {
      assert.deepEqual(matchingChemistryLessons(cas), [index], cas);
    }
  }
});

test("CAS search accepts copied Unicode dashes and an isolated mixed RTL CAS", () => {
  for (const dash of ["\u2010", "\u2011", "\u2012", "\u2013", "\u2014", "\u2212", "\ufe63", "\uff0d"]) {
    assert.deepEqual(matchingChemistryLessons("50" + dash + "78" + dash + "2"), [0], dash);
  }
  assert.deepEqual(matchingChemistryLessons("\u2066\u06f5\u06f0\u2013\u0667\u0668\u2212\u06f2\u2069"), [0]);
});

test("Existing search aliases, formulas, partial matches and empty search continue to work", () => {
  assert.deepEqual(matchingChemistryLessons(""), lessons.map((_, index) => index));
  assert.deepEqual(matchingChemistryLessons("Aspirin"), [0]);
  assert.deepEqual(matchingChemistryLessons("استیل سالیسیلیک اسید"), [0]);
  assert.deepEqual(matchingChemistryLessons("Acetaminophen"), [3]);
  assert.deepEqual(matchingChemistryLessons("پاراستامول"), [3]);
  assert.deepEqual(matchingChemistryLessons("Niacinamide"), [6]);
  assert.deepEqual(matchingChemistryLessons(chemistryFormula(lessons[0])), [0]);
  assert.deepEqual(matchingChemistryLessons(lessons[0].formula), [0]);
  assert.ok(matchingChemistryLessons("ester").includes(0));
  assert.deepEqual(matchingChemistryLessons("made-up-identifier"), []);
});
