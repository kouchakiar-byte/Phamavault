import table from "../data/supplement-brands.json" with { type: "json" };
import { checkPair } from "./interactions.ts";
import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { drugs } from "../data/interactions.ts";
import { extraDrugs, ingredientRules } from "../data/supplement-rules.ts";
import { brandCount, foldBrand, searchBrands } from "./supplement-brands.ts";
import { checkDrugs, confirmIngredient, duplicates, findInteractions, findingAction, hasDrugRules, ingredients, initialContents, suggestDrugs, withoutFinding } from "./supplement-check.ts";

const drug = (id: string) => checkDrugs.find((d) => d.id === id)!;
const first = (q: string) => searchBrands(q).products[0];

describe("supplement rules", () => {
  it("name only known ingredients, drugs and classes, and cite a source", () => {
    const ids = new Set(ingredients.map((i) => i.id));
    const known = new Set([...drugs.map((d) => d.id), ...extraDrugs.map((d) => d.id)]);
    const classes = new Set<string>(drugs.flatMap((d) => d.classes));
    for (const rule of ingredientRules) {
      for (const id of rule.ing) assert.ok(ids.has(id), `${rule.id}: ingredient ${id}`);
      for (const ref of rule.to) assert.ok(ref.startsWith("d:") ? known.has(ref.slice(2)) : classes.has(ref.slice(2)), `${rule.id}: ${ref}`);
      assert.ok(rule.refs.length > 0 && rule.refs.every((r) => r.url.startsWith("https://")), `${rule.id}: source`);
      assert.equal(new Set(rule.refs.map((r) => r.url)).size, rule.refs.length, `${rule.id}: repeated source`);
    }
    assert.equal(new Set(ingredientRules.map((r) => r.id)).size, ingredientRules.length, "ids are unique");
    assert.equal(new Set(ingredients.map((i) => i.id)).size, ingredients.length);
  });
});

describe("brand search", () => {
  it("holds the licensed products", () => assert.ok(brandCount() > 16_000));

  it("finds a brand in Persian and in English", () => {
    for (const q of ["لیورگل", "Livergol", "livergol"]) {
      const product = first(q);
      assert.ok([...product.ingredients, ...product.possible].includes("milkthistle"), q);
    }
    assert.ok(first("Osteocare").ingredients.includes("calcium"));
  });

  it("finds a name typed joined or with Arabic letters", () => {
    assert.equal(foldBrand("كلسيم"), foldBrand("کلسیم"));
    assert.ok(searchBrands("لیور گل").products.some((p) => [...p.ingredients, ...p.possible].includes("milkthistle")));
  });

  it("finds a product by its IRC", () => {
    const p = first("Osteocare");
    assert.equal(first(p.irc).id, p.id);
  });

  it("offers near names for a misspelling and nothing for nonsense", () => {
    const near = searchBrands("feroglobinn");
    assert.ok(near.approximate && /feroglobin/i.test(near.products[0].en));
    assert.equal(searchBrands("qqqqzzzz").total, 0);
  });

  it("does not present a multivitamin's usual contents as confirmed", () => {
    const p = first("Wellwoman");
    assert.equal(p.basis, "broad");
    assert.equal(p.ingredients.length, 0);
    assert.ok(p.possible.includes("iron"));
  });
});

describe("interactions of a product", () => {
  const of = (...confirmed: string[]) => [{ confirmed, possible: [] }];

  it("St John's wort with a contraceptive and with sertraline", () => {
    assert.equal(findInteractions(of("sjw"), [drug("coc")])[0].rule.severity, "contraindicated");
    assert.equal(findInteractions(of("sjw"), [drug("sertraline")])[0].rule.severity, "major");
  });

  it("iron with levothyroxine, ciprofloxacin and levodopa", () => {
    for (const id of ["levothyroxine", "ciprofloxacin", "levodopa"]) assert.ok(findInteractions(of("iron"), [drug(id)]).length > 0, id);
  });

  it("keeps possible ingredients apart from confirmed ones", () => {
    const [f] = findInteractions([{ confirmed: [], possible: ["vitk"] }], [drug("warfarin")]);
    assert.equal(f.confirmed, false);
  });

  it("names the medicines with nothing recorded", () => {
    const patient = [drug("warfarin"), drug("amoxicillin")];
    assert.deepEqual(withoutFinding(patient, findInteractions(of("ginkgo"), patient)).map((d) => d.id), ["amoxicillin"]);
  });

  it("warns when two products share an ingredient", () => {
    assert.deepEqual(duplicates([...of("zinc", "vitc"), ...of("zinc")]), ["zinc"]);
  });

  it("suggests medicines in both languages", () => {
    assert.equal(suggestDrugs("وارف")[0].id, "warfarin");
    assert.equal(suggestDrugs("sinemet")[0].id, "levodopa");
  });
});

describe("supplement safety regressions", () => {
  const check = (term: string, id: string) => {
    const p = first(term);
    return findInteractions([{ confirmed: p.ingredients, possible: p.possible }], [drug(id)]);
  };

  it("preserves the requested IRC for every pack, including Persian digits", () => {
    for (const row of table.rows) {
      for (const code of String(row[11]).split(" ").filter(Boolean)) assert.equal(first(code).irc, code);
    }
    assert.equal(first("\u06f5\u06f0\u06f7\u06f0\u06f2\u06f7\u06f7\u06f1\u06f8\u06f9\u06f8\u06f6\u06f5\u06f4\u06f4\u06f5").irc, "5070277189865445");
  });

  it("requires label confirmation for garlic inferred from an embedded word", () => {
    const p = first("8159217547556163");
    assert.ok(!p.ingredients.includes("garlic") && p.possible.includes("garlic"));
    assert.ok(first("9635036557547095").ingredients.includes("garlic"));
  });

  it("recognizes strengths, spelling variants and prioritizes exact names", () => {
    for (const [name, id] of [["وارفارین \u06f5", "warfarin"], ["warfarin 2.5 mg", "warfarin"], ["لووتیروکسین \u06f1\u06f0\u06f0", "levothyroxine"], ["آسپیرین", "aspirin"], ["magnesium", "magnesium"]]) {
      assert.equal(suggestDrugs(name)[0]?.id, id, name);
    }
    assert.deepEqual(suggestDrugs("warfarin 5 mg aspirin"), []);
    assert.equal(hasDrugRules(drug("contrast")), false);
  });

  it("retains general biotin lab warnings without attributing them to warfarin", () => {
    const lab = check("8867749154251650", "warfarin").find(f => f.rule.id === "biotin-tests");
    assert.ok(lab && lab.drugs.length === 0);
  });

  it("puts possible high-severity findings ahead of confirmed minor ones", () => {
    const found = findInteractions([{ confirmed: ["zinc"], possible: ["vitk"] }], [drug("levothyroxine"), drug("warfarin")]);
    assert.equal(found[0].rule.id, "vitk-warfarin");
    assert.equal(found[0].confirmed, false);
    assert.ok(found.some(f => f.routeStatus === "unconfirmed" && f.ingredientConfirmed));
    assert.ok(check("Wellwoman", "warfarin").some(f => !f.confirmed && f.rule.severity === "major"));
  });

  it("flags St John's wort in both engines and avoids the generic reduced-effect rule for clopidogrel", () => {
    const herb = drugs.find(d => d.id === "stjohns")!;
    assert.ok(check("8915218884533447", "voriconazole").some(f => f.rule.severity === "contraindicated"));
    const hits = check("8049540271503322", "clopidogrel");
    assert.ok(hits.some(f => f.rule.id === "sjw-clopidogrel" && f.rule.evidence === "clinical"));
    assert.ok(!hits.some(f => f.rule.id === "sjw-3a4"));
    assert.ok(checkPair(herb, drug("voriconazole")).some(r => r.severity === "contraindicated"));
    assert.ok(checkPair(herb, drug("clopidogrel")).some(r => r.id === "sjw-clopidogrel"));
  });

  it("uses drug-specific oral quinolone timings with zinc", () => {
    for (const [id, before, after] of [["moxifloxacin","4","8"], ["ofloxacin","2","2"], ["ciprofloxacin","2","6"], ["levofloxacin","2","2"]]) {
      const intervals = new RegExp(before + ".*" + after);
      assert.ok(findInteractions([{ confirmed: ["zinc"], possible: [] }], [{ ...drug(id), route: "oral" }]).some(f => intervals.test(findingAction(f).en)), id);
      assert.ok(checkPair(drug("zinc"), drug(id)).some(r => intervals.test(r.management.en)), id);
    }
  });

  it("does not treat without-iron names as iron products", () => {
    for (const q of ["BRONSON THERAPEUTIC FORMULA WITHOUT IRON", "BRONSON MULTIVITAMIN WITHOUT IRON", "PERFORMANCE EDGE MULTIVITAMIN WITHOUT IRON", "بدون آهن"]) {
      const hits = searchBrands(q).products.filter((p) => /without iron|بدون آهن/i.test(`${p.en} ${p.fa}`));
      assert.ok(hits.length > 0, q);
      for (const p of hits) {
        assert.ok(!p.ingredients.includes("iron") && !p.possible.includes("iron"), p.en);
      }
    }
  });

  it("finds St John's wort products from ingredient synonyms and keeps token matching", () => {
    for (const q of ["گل راعی", "علف چای", "هايپيران"]) {
      const hit = searchBrands(q);
      assert.ok(hit.products.some((p) => p.ingredients.includes("sjw") || p.possible.includes("sjw") || /hypericum|هایپیران|hypiran/i.test(`${p.en} ${p.fa}`)), q);
    }
    assert.ok(!searchBrands("سیر").products.some((p) => /syraflex|سیرافلکس/i.test(`${p.en} ${p.fa}`)));
    assert.ok(!searchBrands("روی").products.some((p) => /royal jelly|رویال ژلی/i.test(`${p.en} ${p.fa}`) && !p.ingredients.includes("zinc")));
    assert.equal(foldBrand("سنبل‌الطیب"), foldBrand("سنبل الطیب"));
  });

  it("keeps flagged brand compositions and marks them for verification", () => {
    const p = searchBrands("سانستول امگا3").products[0] ?? searchBrands("SANOSTOL OMEGA3").products[0];
    assert.ok(p?.verify);
    assert.deepEqual(p?.ingredients, ["omega3"]);
  });

  it("shows dose-dependent vitamin E as conditional when the amount is unknown", () => {
    const [f] = findInteractions([{ confirmed: [], possible: ["vite"] }], [drug("warfarin")]);
    assert.equal(f.rule.id, "vite-bleeding");
    assert.equal(f.doseConditional, true);
  });

  it("checks the 1405 medicines against cited supplement rules", () => {
    assert.equal(suggestDrugs("abemaciclib")[0]?.id, "abemaciclib");
    assert.ok(findInteractions([{ confirmed: ["grapefruit"], possible: [] }], [drug("abemaciclib")]).some((f) => f.rule.id === "grapefruit-abemaciclib"));
    assert.ok(findInteractions([{ confirmed: ["grapefruit"], possible: [] }], [drug("deflazacort")]).some((f) => f.rule.id === "grapefruit-deflazacort"));
    assert.ok(findInteractions([{ confirmed: ["potassium"], possible: [] }], [drug("finerenone")]).some((f) => f.rule.id === "potassium-finerenone"));
    assert.ok(findInteractions([{ confirmed: ["sjw"], possible: [] }], [drug("flibanserin")]).some((f) => f.rule.id === "sjw-flibanserin"));
    assert.ok(findInteractions([{ confirmed: ["licorice"], possible: [] }], [drug("torsemide")]).some((f) => f.rule.id === "licorice-potassium"));
    assert.ok(findInteractions([{ confirmed: ["sjw"], possible: [] }], [drug("frovatriptan")]).some((f) => f.rule.id === "sjw-sero"));
    assert.ok(findInteractions([{ confirmed: ["licorice"], possible: [] }], [drug("deflazacort")]).some((f) => f.rule.id === "licorice-potassium"));
    assert.ok(!findInteractions([{ confirmed: ["sjw"], possible: [] }], [drug("abemaciclib")]).some((f) => f.rule.ing.includes("sjw")));
    assert.equal(checkPair(drug("phenelzine"), drug("deutetrabenazine"))[0]?.severity, "contraindicated");
  });

  it("checks bictegravir combination therapy against minerals and St John's wort", () => {
    assert.equal(suggestDrugs("Biktarvy")[0]?.id, "biktarvy");
    for (const id of ["sjw", "iron", "calcium", "magnesium"]) {
      assert.ok(findInteractions([{ confirmed: [id], possible: [] }], [drug("biktarvy")]).length > 0);
    }
  });
});

describe("route and exact-product confirmation", () => {
  it("does not present an oral quinolone mineral interval as confirmed for ophthalmic or unknown routes", () => {
    for (const id of ["moxifloxacin", "ofloxacin", "ciprofloxacin", "levofloxacin"]) {
      const contents = [{ confirmed: ["zinc"], possible: [] }];
      const checkRoute = (route: "oral" | "ophthalmic" | "unknown") =>
        findInteractions(contents, [{ ...drug(id), route }]).find((f) => f.rule.id === `cation-${id}`)!;
      assert.equal(checkRoute("oral").confirmed, true, id);
      assert.equal(checkRoute("oral").routeStatus, "applies", id);
      assert.equal(checkRoute("ophthalmic").confirmed, false, id);
      assert.equal(checkRoute("ophthalmic").routeStatus, "not-applicable", id);
      assert.equal(checkRoute("unknown").confirmed, false, id);
      assert.equal(checkRoute("unknown").routeStatus, "unconfirmed", id);
      assert.doesNotMatch(findingAction(checkRoute("unknown")).en, /\d+ hours/);
      assert.doesNotMatch(findingAction(checkRoute("ophthalmic")).en, /\d+ hours/);
      assert.equal(findInteractions(contents, [drug(id)])[0].routeStatus, "unconfirmed", id);
      assert.equal(findInteractions(contents, []).find((f) => f.rule.id === `cation-${id}`)?.routeStatus, "unconfirmed", id);
    }
  });

  it("keeps same-name copied ingredients provisional even for an exact IRC", () => {
    const product = first("7879199047765934");
    assert.equal(product.irc, "7879199047765934");
    assert.equal(product.basis, "samename");
    assert.deepEqual(product.ingredients, []);
    assert.ok(product.possible.includes("ginkgo"));
    const result = findInteractions([{ confirmed: product.ingredients, possible: product.possible }], [drug("warfarin")]);
    assert.equal(result.find((f) => f.rule.id === "ginkgo-bleeding")?.confirmed, false);
    const verified = confirmIngredient(initialContents(product), "ginkgo");
    assert.deepEqual(verified.confirmed, ["ginkgo"]);
    assert.ok(!verified.possible.includes("ginkgo") && verified.possible.includes("blackcohosh"));
    assert.equal(findInteractions([verified], [drug("warfarin")]).find((f) => f.rule.id === "ginkgo-bleeding")?.confirmed, true);
    // Old API payloads, if cached, cannot re-introduce false confirmation.
    assert.deepEqual(initialContents({ ...product, ingredients: ["ginkgo"], possible: ["ginkgo"] }), { confirmed: [], possible: ["ginkgo"] });
  });

  it("keeps systemic and laboratory alerts even when the patient selects a non-oral route", () => {
    const found = findInteractions([{ confirmed: ["zinc", "licorice", "biotin"], possible: [] }], [{ ...drug("moxifloxacin"), route: "ophthalmic" }]);
    assert.ok(found.some((f) => f.rule.id === "biotin-tests" && f.routeStatus === "applies" && f.confirmed));
    assert.ok(found.some((f) => f.rule.id === "cation-moxifloxacin" && f.routeStatus === "not-applicable" && !f.confirmed));
    const systemic = findInteractions([{ confirmed: ["sjw"], possible: [] }], [{ ...drug("voriconazole"), route: "other" }]);
    assert.ok(systemic.some((f) => f.rule.id === "sjw-voriconazole" && f.confirmed));
  });

  it("separates oral, unknown and non-oral matches to one class-wide rule", () => {
    const matches = findInteractions([{ confirmed: ["zinc"], possible: [] }], [
      { ...drug("doxycycline"), route: "oral" },
      { ...drug("tetracycline"), route: "unknown" },
      { ...drug("tetracycline"), id: "minocycline", en: "Minocycline", fa: "مینوسایکلین", route: "other" },
    ]).filter((f) => f.rule.id === "cation-tetracycline");
    assert.deepEqual(matches.map((f) => [f.routeStatus, f.drugs.map((d) => d.id)]), [
      ["applies", ["doxycycline"]], ["unconfirmed", ["tetracycline"]], ["not-applicable", ["minocycline"]],
    ]);
  });
});
