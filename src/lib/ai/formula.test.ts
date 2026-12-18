import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { advise, type CatalogueItem } from "../formulation-advisor.ts";
import { readFormula, type FormulaDeps } from "./formula-engine.ts";
import { formulaCsv, formulaHtml } from "./formula-report.ts";

const catalogue: CatalogueItem[] = [
  { key: "mcc", name: "Microcrystalline cellulose", label: "MCC", roles: { dil: [20, 90, 30] }, wet: true },
  { key: "lactose-sd", name: "Lactose, spray-dried", label: "Lactose SD", roles: { dil: null }, reducing: true },
  { key: "mannitol", name: "Mannitol", label: "Mannitol", roles: { dil: [10, 90, 40] } },
  { key: "dcp", name: "Dibasic calcium phosphate", label: "DCP", roles: { dil: null }, alkaline: true },
  { key: "ccs", name: "Croscarmellose sodium", label: "CCS", roles: { dis: [0.5, 5, 3] }, anionic: true },
  { key: "crospovidone", name: "Crospovidone", label: "Crospovidone", roles: { dis: [2, 5, 4] } },
  { key: "lhpc", name: "Low-substituted HPC", label: "L-HPC", roles: { dis: [2, 10, 5] } },
  { key: "silica", name: "Colloidal silicon dioxide", label: "Silica", roles: { gli: [0.1, 1, 0.5] } },
  { key: "mgst", name: "Magnesium stearate", label: "Magnesium Stearate", roles: { lub: [0.25, 5, 1] }, hydrophobic: true },
  { key: "ssf", name: "Sodium stearyl fumarate", label: "SSF", roles: { lub: [0.5, 2, 1.5] } },
  { key: "sls", name: "Sodium lauryl sulfate", label: "SLS", roles: { wet: [1, 2, 1] }, anionic: true },
  { key: "poloxamer", name: "Poloxamer", label: "Poloxamer", roles: { wet: [0.01, 5, 1] } },
  { key: "pvp", name: "Povidone K30", label: "PVP", roles: { bin: [0.5, 5, 3] } },
  { key: "hpc", name: "Hydroxypropyl cellulose", label: "HPC", roles: { bin: [2, 6, 3] } },
  { key: "copovidone", name: "Copovidone", label: "Copovidone", roles: { bin: [2, 5, 4] } },
];

const deps: FormulaDeps = {
  apis: [
    { name: "Ibuprofen", bcs: "2", synonyms: "ایبوپروفن" },
    { name: "Paracetamol", bcs: "1", synonyms: "استامینوفن, Acetaminophen" },
    { name: "Hydrocortisone", bcs: "", synonyms: "هیدروکورتیزون" },
  ],
  catalogue,
  templates: [
    {
      name: { en: "Cream — oil-in-water (O/W) emulsion", fa: "کرم" },
      rows: [
        { fn: "api", material: null, pct: 1 },
        { fn: "veh", material: "Purified water", pct: null },
      ],
    },
  ],
};

describe("formula requests", () => {
  it("runs the engine and keeps its numbers", () => {
    const fourHundred = String.fromCharCode(0x06f4, 0x06f0, 0x06f0);
    const read = readFormula([{ role: "user", content: `فرمول قرص فیلم‌کوت ایبوپروفن ${fourHundred} میلی‌گرم را بده` }], deps);
    assert.equal(read.kind, "engine");
    if (read.kind !== "engine") return;
    assert.equal(read.api, "Ibuprofen");
    assert.equal(read.form, "fc");
    assert.equal(read.strengthMg, 400);
    assert.equal(read.flags.poorlySoluble, true);
    assert.equal(read.assumedCoat, true);
    assert.equal(read.coatGain, 3);
    const again = advise(read.input, catalogue);
    assert.equal(read.result.apiMg, 400);
    assert.deepEqual(
      read.result.rows.map((row) => row.mg),
      again.rows.map((row) => row.mg),
    );
    assert.deepEqual(
      read.result.batch.rows.map((row) => row.kg),
      again.batch.rows.map((row) => row.kg),
    );
    const html = formulaHtml({
      title: "فرمول شروع — PharmaVault",
      sourceNote: "خروجی موتور فرمولاسیون هوشمند",
      disclaimer: "فرمول شروع است.",
      inputs: [{ label: "API", value: read.api }],
      columns: ["جزء", "mg / unit"],
      rows: [[read.api, read.result.apiMg.toFixed(2)]],
      sections: [],
    });
    assert.match(html, /lang="fa"/);
    assert.match(html, /dir="rtl"/);
    assert.match(html, /400\.00/);
    assert.equal(html.includes("9999"), false);
    const csv = formulaCsv(["section", "component", "mg_per_unit"], [["unit", read.api, read.result.apiMg.toFixed(2)]]);
    assert.match(csv, /400\.00/);
  });

  it("accepts a strength in grams and a later dosage form from the same thread", () => {
    const grams = readFormula([{ role: "user", content: "Give me a formula for an Ibuprofen tablet, 0.4 g" }], deps);
    assert.equal(grams.kind, "engine");
    if (grams.kind === "engine") assert.equal(grams.strengthMg, 400);
    const follow = readFormula(
      [
        { role: "user", content: "فرمول قرص ایبوپروفن 400 mg را بده" },
        { role: "assistant", content: "فرمول شروع آماده شد." },
        { role: "user", content: "برای کپسول 200 mg هم بساز" },
      ],
      deps,
    );
    assert.equal(follow.kind, "engine");
    if (follow.kind === "engine") {
      assert.equal(follow.api, "Ibuprofen");
      assert.equal(follow.form, "cap");
      assert.equal(follow.strengthMg, 200);
    }
  });

  it("asks when the strength is missing and does not invent one", () => {
    const read = readFormula([{ role: "user", content: "فرمول قرص ایبوپروفن را پیشنهاد کن" }], deps);
    assert.equal(read.kind, "ask");
    if (read.kind === "ask") assert.deepEqual(read.missing, ["strength"]);
  });

  it("uses a site template for a cream and refuses an uncovered dosage form", () => {
    const cream = readFormula([{ role: "user", content: "فرمول کرم هیدروکورتیزون 1% را بده" }], deps);
    assert.equal(cream.kind, "template");
    if (cream.kind === "template") {
      assert.equal(cream.template.rows[0]?.pct, 1);
      assert.equal(cream.template.rows[1]?.pct, null);
    }
    const injection = readFormula([{ role: "user", content: "فرمول آمپول ایبوپروفن 10 mg را بساز" }], deps);
    assert.equal(injection.kind, "unsupported");
  });

  it("does not treat an explanation as a request for a new formula", () => {
    const read = readFormula([{ role: "user", content: "چرا Magnesium stearate در فرمولاسیون انحلال را کند می‌کند؟" }], deps);
    assert.equal(read.kind, "none");
  });
});
