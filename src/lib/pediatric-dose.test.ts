import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { pedDrugs } from "@/content/pharmacy-tools";
import {
  computePediatricDose,
  ibuprofenAgeDivergence,
  roundVolumeMl,
  volumeStepMl,
} from "./pediatric-dose.ts";

const drops = { mg: 100, ml: 1 };
const syrup = { mg: 120, ml: 5 };
const ibuSusp = { mg: 100, ml: 5 };

describe("pediatric drop volume precision", () => {
  it("uses 0.1 mL steps for 100 mg/mL drops and 0.5 mL for syrup", () => {
    assert.equal(volumeStepMl(drops), 0.1);
    assert.equal(volumeStepMl(syrup), 0.5);
    assert.equal(volumeStepMl(ibuSusp), 0.5);
  });

  it("keeps 0.75 mL of 100 mg/mL drops at 0.1 mL precision instead of flooring to 0.5 mL", () => {
    assert.equal(roundVolumeMl(0.75, 0.1), 0.8);
    assert.notEqual(roundVolumeMl(0.75, 0.1), 0.5);
    const para = pedDrugs.find((d) => d.key === "paracetamol")!;
    // 5 kg × 15 mg/kg = 75 mg = 0.75 mL of 100 mg/mL
    const dose = computePediatricDose({ drug: para, weightKg: 5, months: 4, form: drops });
    assert.equal(dose.hiMg, 75);
    assert.equal(dose.hiMl, 0.8);
    assert.equal(dose.loMl, 0.5);
    assert.equal(dose.drops, true);
  });

  it("still floors syrup volumes to 0.5 mL", () => {
    assert.equal(roundVolumeMl(2.4, 0.5), 2);
    assert.equal(roundVolumeMl(2.5, 0.5), 2.5);
  });
});

describe("ibuprofen 3–6 month reference divergence", () => {
  it("flags ages 3 months up to but not including 6 months", () => {
    assert.equal(ibuprofenAgeDivergence("ibuprofen", 3), true);
    assert.equal(ibuprofenAgeDivergence("ibuprofen", 5), true);
    assert.equal(ibuprofenAgeDivergence("ibuprofen", 6), false);
    assert.equal(ibuprofenAgeDivergence("ibuprofen", 2), false);
    assert.equal(ibuprofenAgeDivergence("paracetamol", 4), false);
  });

  it("sets the warning on a calculated ibuprofen dose at 4 months and 6 kg", () => {
    const ibu = pedDrugs.find((d) => d.key === "ibuprofen")!;
    const dose = computePediatricDose({ drug: ibu, weightKg: 6, months: 4, form: ibuSusp });
    assert.equal(dose.tooYoung, false);
    assert.equal(dose.ibuprofenAgeWarning, true);
  });
});

describe("adolescent daily maximum caps", () => {
  it("caps acetaminophen at 4000 mg/day from 12 years", () => {
    const para = pedDrugs.find((d) => d.key === "paracetamol")!;
    const dose = computePediatricDose({ drug: para, weightKg: 70, months: 180, form: syrup });
    assert.equal(dose.adolescentCapMg, 4000);
    assert.ok(dose.dayMg <= 4000);
  });

  it("caps OTC ibuprofen at 1200 mg/day from 12 years", () => {
    const ibu = pedDrugs.find((d) => d.key === "ibuprofen")!;
    const dose = computePediatricDose({ drug: ibu, weightKg: 70, months: 180, form: ibuSusp });
    assert.equal(dose.adolescentCapMg, 1200);
    assert.equal(dose.dayMg, 1200);
  });
});
