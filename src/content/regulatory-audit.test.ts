import assert from "node:assert/strict";
import test from "node:test";
import { pillars, officialSources } from "@/content/regulatory";
import { be } from "@/content/bioequivalence";
import { referenceSections, referenceLabels } from "@/content/references";
import regulatory from "@/data/regulatory.json";
import { qcMore } from "@/content/quality-more";
import { planNotes } from "@/content/formulation-plan";
import { copy } from "@/content/site";
import sop from "@/data/sop-extended/x04.json";

const finalM13B = "https://ich.org/wp-content/uploads/2026/10/ICH_M13B-Final-Guideline_2026_0717.pdf";
const m13bQA = "https://ich.org/wp-content/uploads/2026/10/ICH_M13B-QAs_August-04-2026_0805.pdf";
const emaQ1 = "https://www.ema.europa.eu/en/documents/scientific-guideline/ich-q1-guideline-stability-testing-drug-substances-drug-products-step-5_en.pdf";

test("M13B content distinguishes the final document date from the ICH overview date", () => {
  const section = pillars.flatMap(p => p.sections).find(s => s.id === "be-series")!;
  const row = section.table!.rows.find(r => r[0] === "M13B")!;
  const entry = regulatory.ich.find(row => row.code === "M13B")!;
  for (const content of [JSON.stringify(row), JSON.stringify(be.strengths), JSON.stringify(entry.status)]) {
    assert.match(content, /4 August 2026/);
    assert.match(content, /23 July 2026/);
  }
  assert.ok(section.links?.some(link => link.href === finalM13B));
  assert.ok(officialSources.some(link => link.url === finalM13B));
  assert.ok(officialSources.some(link => link.url === m13bQA));
  assert.ok(be.refs.some(ref => ref.includes(finalM13B)));
});

test("Q1 distinguishes ICH adoption from EU adoption and entry into force", () => {
  const pillar = pillars.find(p => p.slug === "stability")!;
  const entry = regulatory.ich.find(row => row.code === "Q1")!;
  for (const locale of ["en", "fa"] as const) {
    for (const content of [pillar.lead[locale], entry.status[locale]]) {
      assert.match(content, /17 November 2026/);
      assert.match(content, /10 December 2026/);
      assert.match(content, /10 June 2027/);
    }
  }
  assert.ok(pillar.sections.flatMap(s => s.links ?? []).some(link => link.href === emaQ1));
  assert.ok(officialSources.some(link => link.url === emaQ1));
  const ich = referenceSections.find(section => section.key === "ich")!;
  assert.ok(ich.links.some(link => link.url === emaQ1));
});

test("Ph. Eur. December 2026 snapshot separates effective and latest published issues", () => {
  const ep = referenceSections.find(section => section.key === "ep")!;
  const inForce = ep.editions!.find(row => row.label === referenceLabels.inForce)!;
  const latest = ep.editions!.find(row => row.label === referenceLabels.latest)!;
  assert.match(inForce.value.en, /12\.3/);
  assert.match(latest.value.en, /13\.3.*1 October 2026.*1 July 2027/);
  assert.match(latest.value.fa, /13\.3/);
  assert.ok(ep.links.some(link => link.url === "https://www.edqm.eu/en/-/european-pharmacopoeia-issue-13.3-now-available"));
});

test("CTD teaching table includes reference standards between 3.2.P.5 and 3.2.P.7", () => {
  const module3 = pillars.find(p => p.slug === "ctd")!.sections.find(s => s.id === "module3")!;
  const rows = module3.table!.rows;
  const index = rows.findIndex(row => row[0] === "3.2.P.6");
  assert.ok(index > 0);
  assert.equal(rows[index - 1][0], "3.2.P.5");
  assert.equal(rows[index + 1][0], "3.2.P.7");
  assert.match(JSON.stringify(rows[index]), /reference standards/i);
  assert.ok(module3.links?.some(link => link.href === "https://ich.org/guidelines/m4q/"));
});

test("QC, development plan and SOP distinguish adoption from regional effective requirements", () => {
  assert.match(qcMore.condNote.en, /consolidates.*regional/);
  assert.match(qcMore.condNote.fa, /ادغام.*منطقه/);
  assert.match(planNotes.dStability.en, /applicable.*requirements/);
  assert.match(planNotes.dStability.fa, /الزامات.*قابل اعمال/);
  assert.doesNotMatch(planNotes.dStability.en, /Zone IVa/);
  assert.doesNotMatch(planNotes.dStability.fa, /Zone IVa/);
  assert.match(sop["QC-022"].purpose, /الزامات.*قابل اعمال/);
  assert.match(sop["QC-022"].references[0], /regional.*implementation/);
});

test("site marketing describes saved Iranian records and supplier documentation, not qualification", () => {
  const content = JSON.stringify(copy);
  assert.doesNotMatch(content, /with the Iranian manufacturers|همراه با تولیدکنندگان داخلی|Credibility-ranked/);
  assert.match(content, /saved Iranian product-register records/);
  assert.match(content, /Ranked by record documentation and completeness/);
});
