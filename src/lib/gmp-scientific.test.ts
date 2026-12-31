import assert from "node:assert/strict";
import { test } from "node:test";
import { readFileSync } from "node:fs";
import { qc } from "@/content/quality";
import { calculations } from "@/content/calculations";

const component = readFileSync(new URL("../components/calc/gmp.tsx", import.meta.url), "utf8");

test("WHO p and r plans identify samples of all N containers before full testing", () => {
  for (const plan of ["p", "r"]) {
    const row = qc.sampling.find((x) => x.plan === plan)!;
    assert.match(row.use.en, /all N containers/i);
  }
  assert.match(qc.sampling.find((x) => x.plan === "p")!.use.en, /p pooled samples/i);
  assert.match(qc.sampling.find((x) => x.plan === "r")!.use.en, /r individual samples/i);
  assert.match(qc.samplingNote.en, /not recommended.*manufactur/i);
  assert.match(component, /p plan.*all N containers/i);
  assert.match(component, /r plan.*all N containers/i);
});

test("WHO n plan rounds normally, with every container sampled for N ≤ 4; p and r round up", () => {
  assert.match(qc.samplingNote.en, /nearest integer/i);
  assert.match(qc.samplingNote.en, /N ≤ 4/i);
  assert.match(qc.samplingNote.en, /p and r round up/i);
});

test("overall sample SD must be described as performance indices and not Cpk or capability verdict", () => {
  const descriptor = calculations.find((x) => x.key === "cpk")!;
  assert.match(descriptor.title.en, /performance.*Ppk/i);
  assert.match(descriptor.equation, /Ppk/);
  assert.match(component, /label: bi\("Ppk"/);
  assert.match(component, /normal-assumption OOS estimate/i);
  assert.doesNotMatch(component, /Capable \(Cpk/);
});

test("FDA Phase I terminology is distinguished from MHRA Phase Ia/Ib", () => {
  assert.match(qc.oos[0].title.en, /FDA Phase I/);
  assert.match(qc.oos[1].title.en, /FDA Phase I/);
  assert.match(qc.oosRef.en, /MHRA.*Phase Ia.*Phase Ib/);
});

test("new ICH Q1 long-term frequency is qualified by shelf life, sterility and implementation date", () => {
  assert.match(qc.stabTitle.en, /10 June 2027/);
  assert.ok(qc.stabFreq.some((x) => /less than 12 months/i.test(x.study.en) && /monthly.*first 3 months/i.test(x.when.en)));
  assert.ok(qc.stabFreq.some((x) => /sterility/i.test(x.study.en) && /CCIT.*release/i.test(x.when.en)));
});

test("WHO 5.1 sample counts distinguish original identity samples from final full testing", async () => {
  const { samplingPlan } = await import("./gmp-scientific.ts");
  assert.deepEqual(samplingPlan(18), { nIdentity: 5, pIdentity: 18, pComposite: 2, rIdentity: 18, rIndividual: 7 });
  assert.deepEqual(samplingPlan(4), { nIdentity: 4, pIdentity: 4, pComposite: 1, rIdentity: 4, rIndividual: 3 });
  assert.deepEqual(samplingPlan(1), { nIdentity: 1, pIdentity: 1, pComposite: 1, rIdentity: 1, rIndividual: 1 });
  assert.equal(samplingPlan(4.5), null);
  assert.equal(samplingPlan(Infinity), null);
  assert.equal(samplingPlan(0), null);
});

test("FDA OOS retesting uses original homogeneous sample and does not invalidate a result solely by an outlier test", () => {
  assert.match(qc.oos[2].text.en, /original homogeneous sample/i);
  assert.match(qc.oos[3].text.en, /outlier tests.*invalidate/i);
  assert.match(qc.oos[3].text.en, /all original data/i);
});

test("educational Cpk guidance requires stable process and within-subgroup variation, not a universal cutoff", async () => {
  const { qaMore } = await import("@/content/quality-more");
  const metric = qaMore.metrics.find((x) => x.k === "Cp · Cpk")!;
  assert.match(metric.v.en, /statistically stable/i);
  assert.match(metric.v.en, /within-subgroup/i);
  assert.match(metric.v.en, /not a universal/i);
  assert.match(metric.v.en, /Ppk/);
});

test("WHO p composite samples are for retention or full testing if needed, not mandatory full tests", () => {
  const p = qc.sampling.find((x) => x.plan === "p")!.use.en;
  assert.match(p, /main purpose.*identity/i);
  assert.match(p, /retention or full testing if required/i);
  assert.match(qc.samplingNote.en, /regulatory.*procurement/i);
  assert.match(component, /retention or full testing if required/i);
  assert.doesNotMatch(component, /p plan: pooled samples for full testing/);
  assert.match(component, /regulatory.*procurement/i);
});

test("Ppk reference comparison explicitly uses the unrounded index", () => {
  assert.match(component, /Reference comparison \(unrounded Ppk; not capability\)/i);
});
