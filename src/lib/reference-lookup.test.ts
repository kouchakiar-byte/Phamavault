import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { advisorCatalogue } from "../content/formulation-advisor.ts";
import { componentsFromLabel, noFlags, parseLabel, rankRoutes, type Flags } from "./formulation-advisor.ts";
import { extractInactiveFromText, lookupReference, mapDosageForm, normalizeQuery, parseOpenFdaRecord, searchCurated } from "./reference-lookup.ts";

const flags = (patch: Partial<Flags> = {}): Flags => ({ ...noFlags, ...patch });

describe("reference brand lookup", () => {
  it("normalizes Persian brand and API aliases", () => {
    assert.equal(normalizeQuery("مونجارو"), "Mounjaro");
    assert.equal(normalizeQuery("منجا"), "Mounjaro");
    assert.equal(normalizeQuery("تیرزپاتاید"), "Tirzepatide");
    assert.equal(normalizeQuery("اوزمپیک"), "Ozempic");
    assert.equal(normalizeQuery("سماگلوتاید"), "Semaglutide");
    assert.equal(normalizeQuery("لانتوس"), "Lantus");
    assert.equal(normalizeQuery("هومیرا"), "Humira");
  });

  it("finds Mounjaro from English, Persian and the API name", () => {
    for (const q of ["Mounjaro", "مونجارو", "Tirzepatide", "تیرزپاتید"]) {
      const hits = searchCurated(q);
      assert.ok(hits.some((h) => h.brandName === "Mounjaro"), q);
      const m = hits.find((h) => h.brandName === "Mounjaro")!;
      assert.equal(m.genericName, "Tirzepatide");
      assert.equal(m.dosageForm, "inj_sol");
      assert.ok(m.inactiveIngredients.includes("sodium chloride"));
      assert.ok(m.inactiveIngredients.includes("sodium phosphate dibasic heptahydrate"));
      assert.equal(m.strengths.find((s) => s.label.startsWith("5 mg"))?.fillMl, 0.5);
      assert.equal(m.recommendedRoute, "af");
      assert.equal(m.inferredFlags.heat, true);
      assert.equal(m.amountsMg?.["sodium chloride"], 8.2);
      assert.equal(m.amountsMg?.["sodium phosphate dibasic heptahydrate"], 1.4);
      assert.equal(m.multiDose, false);
      assert.equal(m.application, "NDA");
      assert.ok(m.links.orangeBook);
      assert.equal(m.links.purpleBook, undefined);
    }
  });

  it("keeps Mounjaro multi-dose as a separate labelled composition", () => {
    const hits = searchCurated("Mounjaro");
    const multi = hits.find((h) => h.id === "mounjaro-multi");
    assert.ok(multi);
    assert.equal(multi!.multiDose, true);
    assert.ok(multi!.inactiveIngredients.includes("benzyl alcohol"));
    assert.ok(multi!.inactiveIngredients.includes("phenol"));
    assert.ok(multi!.inactiveIngredients.includes("glycerin"));
    assert.equal(multi!.amountsMg?.["benzyl alcohol"], 9);
    assert.equal(multi!.strengths.find((s) => s.label.startsWith("5 mg"))?.fillMl, 2.4);
  });

  it("sends BLA biologics to the Purple Book and NDA products to the Orange Book", () => {
    const humira = searchCurated("Humira")[0];
    const lovenox = searchCurated("Lovenox")[0];
    assert.equal(humira.application, "BLA");
    assert.ok(humira.links.purpleBook);
    assert.equal(humira.links.orangeBook, undefined);
    assert.equal(lovenox.application, "NDA");
    assert.ok(lovenox.links.orangeBook);
    assert.equal(lovenox.links.purpleBook, undefined);
  });

  it("returns curated hits without a live network call", async () => {
    const result = await lookupReference("مونجارو", { live: false });
    assert.equal(result.normalized, "Mounjaro");
    assert.ok(result.results.some((r) => r.brandName === "Mounjaro" && r.origin === "curated"));
  });

  it("parses a non-curated openFDA label record", () => {
    const hit = parseOpenFdaRecord({
      set_id: "aaaaaaaa-bbbb-cccc-dddd-eeeeeeeeeeee",
      effective_time: "20240115",
      description: [
        "EXAMPLEMAB injection is a sterile solution. Each 1 mL contains the following inactive ingredients: sodium chloride, histidine, polysorbate 80, and water for injection. Store in a refrigerator at 2°C to 8°C.",
      ],
      openfda: { brand_name: ["EXAMPLEMAB"], generic_name: ["EXAMPLEMAB"], route: ["INTRAVENOUS"] },
      dosage_forms_and_strengths: ["Injection: 100 mg/4 mL"],
    });
    assert.ok(hit);
    assert.equal(hit!.brandName, "Examplemab");
    assert.equal(hit!.dosageForm, "inj_sol");
    assert.ok(hit!.inactiveIngredients.some((x) => /sodium chloride/i.test(x)));
    assert.ok(hit!.inactiveIngredients.some((x) => /histidine/i.test(x)));
    assert.equal(hit!.inferredFlags.heat, true);
    assert.equal(hit!.recommendedRoute, "af");
    assert.equal(hit!.links.orangeBook, undefined);
    assert.equal(hit!.links.purpleBook, undefined);
    assert.equal(hit!.links.dailymed.includes("aaaaaaaa-bbbb-cccc-dddd-eeeeeeeeeeee"), true);
    assert.equal(hit!.sourceRevision, "2024-01-15");
  });

  it("extracts inactive ingredients from SPL description text", () => {
    const list = extractInactiveFromText("Each 1 mL contains the following inactive ingredients: disodium phosphate dihydrate, 1.42 mg; propylene glycol, 14 mg; phenol, 5.5 mg; and water for injection.");
    assert.ok(list.some((x) => /propylene glycol/i.test(x)));
    assert.ok(list.some((x) => /phenol/i.test(x)));
  });

  it("drops pharmacopoeia grade tokens from an openFDA inactive-ingredient list", () => {
    const hit = parseOpenFdaRecord({
      set_id: "bbbbbbbb-bbbb-cccc-dddd-eeeeeeeeeeee",
      effective_time: "20240415",
      inactive_ingredient: ["calcium carbonate, USP; candelilla wax, FCC; croscarmellose sodium, NF"],
      openfda: { brand_name: ["LIPITOR"], generic_name: ["ATORVASTATIN CALCIUM"], route: ["ORAL"] },
      dosage_forms_and_strengths: ["Film-coated tablet: 10 mg"],
    });
    assert.ok(hit);
    assert.deepEqual(hit!.inactiveIngredients, ["calcium carbonate", "candelilla wax", "croscarmellose sodium"]);
    assert.equal(hit!.dosageForm, "fc");
  });
});

describe("sterile label parsing", () => {
  it("maps Mounjaro, Ozempic, Veklury and Keytruda inactives onto catalogue rows", () => {
    const cases: { form: "inj_sol" | "lyo"; text: string; keys: string[] }[] = [
      {
        form: "inj_sol",
        text: "sodium chloride, sodium phosphate dibasic heptahydrate, hydrochloric acid, sodium hydroxide, water for injection",
        keys: ["nacl", "phosphate", "hcl", "naoh", "wfi"],
      },
      {
        form: "inj_sol",
        text: "disodium phosphate dihydrate, propylene glycol, phenol, hydrochloric acid, sodium hydroxide, water for injection",
        keys: ["phosphate", "pg", "phenol", "hcl", "naoh", "wfi"],
      },
      {
        form: "lyo",
        text: "betadex sulfobutyl ether sodium, hydrochloric acid, sodium hydroxide, water for injection",
        keys: ["sbecd", "hcl", "naoh", "wfi"],
      },
      {
        form: "inj_sol",
        text: "L-histidine, polysorbate 80, sucrose, water for injection",
        keys: ["his", "ps80", "sucrose", "wfi"],
      },
    ];
    for (const c of cases) {
      const matches = parseLabel(c.text, advisorCatalogue, c.form);
      for (const key of c.keys) assert.ok(matches.some((m) => m.key === key), `${c.text} -> ${key}`);
      assert.equal(matches.some((m) => m.coating), false);
      const rows = componentsFromLabel(matches, advisorCatalogue, c.form, c.form === "lyo" ? "lyo" : "af");
      for (const key of c.keys) assert.ok(rows.some((r) => r.key === key), `row ${key}`);
    }
  });

  it("does not treat propylene glycol as a coating on an injectable label", () => {
    const matches = parseLabel("propylene glycol, phenol, water for injection", advisorCatalogue, "inj_sol");
    assert.ok(matches.some((m) => m.key === "pg" && !m.coating));
  });
});

describe("dosage-form mapping and sterilization route", () => {
  it("maps injectable, lyophilized, ophthalmic, enteric and XR labels", () => {
    assert.equal(mapDosageForm({ route: ["SUBCUTANEOUS"], description: "sterile solution for subcutaneous use" }), "inj_sol");
    assert.equal(mapDosageForm({ route: ["INTRAVENOUS"], description: "lyophilized powder for injection" }), "lyo");
    assert.equal(mapDosageForm({ route: ["OPHTHALMIC"], description: "sterile ophthalmic solution" }), "oph_sol");
    assert.equal(mapDosageForm({ description: "delayed-release capsules" }), "dr");
    assert.equal(mapDosageForm({ description: "extended-release tablets" }), "er");
  });

  it("ranks aseptic filtration first for a refrigerated peptide injection", () => {
    const ranked = rankRoutes({ form: "inj_sol", strength: 10, flags: flags({ heat: true }), components: [], units: 1000, fillMl: 0.5, admin: "sc" });
    assert.equal(ranked[0].route, "af");
  });

  it("ranks terminal sterilization first for a heat-stable injectable", () => {
    const ranked = rankRoutes({ form: "inj_sol", strength: 10, flags: flags(), components: [], units: 1000, fillMl: 2 });
    assert.equal(ranked[0].route, "ts");
  });

  it("uses the lyophilization route for a freeze-dried vial", () => {
    const ranked = rankRoutes({ form: "lyo", strength: 100, flags: flags({ hydrolysable: true }), components: [], units: 1000, fillMl: 20 });
    assert.equal(ranked[0].route, "lyo");
  });
});
