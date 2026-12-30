import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { drugs } from "../data/interactions.ts";
import { extraDrugs, ingredientRules } from "../data/supplement-rules.ts";
import { brandCount, foldBrand, searchBrands } from "./supplement-brands.ts";
import { checkDrugs, duplicates, findInteractions, ingredients, suggestDrugs, withoutFinding } from "./supplement-check.ts";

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
    for (const q of ["لیورگل", "Livergol", "livergol"]) assert.ok(first(q).ingredients.includes("milkthistle"), q);
    assert.ok(first("Osteocare").ingredients.includes("calcium"));
  });

  it("finds a name typed joined or with Arabic letters", () => {
    assert.equal(foldBrand("كلسيم"), foldBrand("کلسیم"));
    assert.ok(searchBrands("لیور گل").products.some((p) => p.ingredients.includes("milkthistle")));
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
