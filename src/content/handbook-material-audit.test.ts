import assert from "node:assert/strict";
import test from "node:test";
import handbooks from "@/data/handbooks.json";
import rawMaterials from "@/data/raw-materials.json";

const topics = handbooks.flatMap((handbook) => handbook.topics);
const validation = topics.find((topic) => topic.title.en === "Process validation")!;

test("blend uniformity distinguishes historical examples from current acceptance criteria", () => {
  const point = validation.points.find((point) => point.en.startsWith("Blend uniformity:"))!;
  assert.match(point.en, /historical examples.*withdrawn 2003 FDA draft/);
  assert.match(point.en, /not universal acceptance/);
  assert.match(point.en, /all replicates/);
  assert.match(point.fa, /تاریخی/);
  assert.match(point.fa, /همگانی/);
  assert.match(point.fa, /همه نمونه/);
});

test("blend uniformity cites the current FDA CGMP Q&A and historical PQRI recommendation", () => {
  assert.ok(validation.refs.some((ref) => ref.includes("https://www.fda.gov/drugs/guidances-drugs/questions-and-answers-current-good-manufacturing-practice-regulations-production-and-process")));
  assert.ok(validation.refs.some((ref) => ref.includes("https://pqri.org/wp-content/uploads/2015/08/pdf/123002samold.pdf#page=8")));
});

test("premix sampling criteria are product-specific, not a blanket numeric limit", () => {
  const topic = topics.find((topic) => topic.title.en === "Premix design")!;
  const point = topic.points.find((point) => point.en.startsWith("Mixer and validation:"))!;
  for (const locale of ["en", "fa"] as const) {
    assert.doesNotMatch(point[locale], /90–110/);
  }
  assert.match(point.en, /product-specific/);
  assert.match(point.fa, /اختصاصی محصول/);
});

test("levothyroxine distinguishes anhydrous molecular weight from hydrated raw material", () => {
  const item = rawMaterials.items.find((item) => item.cas === "55-03-8")!;
  assert.equal(item.name, "Levothyroxine sodium");
  assert.equal(item.mw, "798.86");
  assert.match(item.note.en, /anhydrous sodium salt basis/);
  assert.match(item.note.en, /pentahydrate/);
  assert.match(item.note.en, /supplier CoA/);
  assert.match(item.note.fa, /پنتاهیدرات/);
});

test("ciprofloxacin hydrochloride identifies the monohydrate explicitly and preserves canonical name", () => {
  const item = rawMaterials.items.find((item) => item.cas === "86393-32-0")!;
  assert.equal(item.name, "Ciprofloxacin hydrochloride");
  assert.equal(item.formula, "C17H19ClFN3O3·H2O");
  assert.equal(item.mw, "385.82");
  assert.match(item.synonyms, /monohydrate/i);
  assert.match(item.synonyms, /مونوهیدرات/);
  assert.match(item.note.en, /hydrochloride monohydrate/);
  assert.match(item.note.fa, /مونوهیدرات/);
});

test("apixaban BCS III is retained with the dose and FDA review context", () => {
  const item = rawMaterials.items.find((item) => item.name === "Apixaban")!;
  assert.equal(item.bcs, "3");
  assert.match(item.note.en, /NDA 202155.*2\.5 and 5 mg/);
  assert.match(item.note.en, /dose-dependent/);
  assert.match(item.note.fa, /NDA 202155/);
});

test("stability handbook describes the consolidated guideline without implying immediate regional adoption", () => {
  const topic = topics.find((item) => item.title.en === "Stability study design")!;
  assert.match(topic.summary.en, /consolidates.*regional Step 5/);
  assert.match(topic.summary.fa, /ادغام.*گذار منطقه‌ای/);
  assert.match(topic.summary.en, /takes effect/);
  assert.match(topic.summary.fa, /لازم‌الاجرا/);
});
