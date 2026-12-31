import { drugs, type Drug } from "@/data/interactions";
import names from "@/data/supplement-ingredients.json";
import { extraDrugs, ingredientRules, type IngredientRule, type SupplementSeverity } from "@/data/supplement-rules";
import { normalize } from "./interactions";

/*
 * Turns the ingredients of the chosen products into interactions. An ingredient is
 * "confirmed" (from the licence list, the registered group, the name on the box, or
 * ticked by the pharmacist) or "possible" (usual for that group of products, e.g. a
 * multivitamin), and each result says which, so a guess is never shown as a fact.
 */

export type BrandBasis = "listed" | "samename" | "group" | "name" | "broad" | "none";

export type BrandProduct = {
  id: number;
  en: string;
  fa: string;
  company: string;
  kind: "supplement" | "natural" | "traditional";
  licence: "" | "domestic" | "licence" | "import";
  /** In the Iran FDA list of active products (Aban 1404). */
  active: boolean;
  basis: BrandBasis;
  /** Ingredient ids; "~Latin name" for one the interaction data does not cover. */
  ingredients: string[];
  possible: string[];
  topical: boolean;
  irc: string;
  packs: number;
  /** Composition or a related claim still needs label verification. */
  verify?: boolean;
};

export type Ingredient = { id: string; en: string; fa: string; aka?: string[] };
export const ingredients = names as Ingredient[];
const byId = new Map(ingredients.map((i) => [i.id, i]));
export const ingredient = (id: string): Ingredient => byId.get(id) ?? { id, en: id.replace(/^~/, ""), fa: id.replace(/^~/, "") };

export const severityRank: Record<SupplementSeverity, number> = { contraindicated: 0, major: 1, moderate: 2, minor: 3 };
const evidenceRank = { label: 0, clinical: 1, theoretical: 2 } as const;

/** Every medicine this tool can check: the drug–drug list and the ones only supplements need. */
export const checkDrugs: Drug[] = [...drugs.filter((d) => d.id !== "stjohns" && d.id !== "curcumin" && d.id !== "grapefruit"), ...extraDrugs.map((d) => ({ ...d, classes: [] }))];
const drugIndex = checkDrugs.flatMap((drug) => [drug.en, drug.fa, drug.id, ...(drug.aliases ?? [])].map((n) => ({ drug, key: normalize(n) })));

export function suggestDrugs(text: string, limit = 7): Drug[] {
  // Strip only a trailing strength. Keep combination names and B12-style names intact.
  const name = normalize(text
    .replace(/[\u0660-\u0669]/g, (c) => String(c.charCodeAt(0) - 0x660))
    .replace(/\s+[0-9\u06f0-\u06f9]+(?:[.\u066b][0-9\u06f0-\u06f9]+)?\s*(?:mg|mcg|µg|μg|g|میلی[ ‌-]?گرم|میکرو[ ‌-]?گرم|گرم)?\s*$/i, ""));
  const q = name === "اسپیرین" ? "اسپرین" : name;
  if (q.length < 2) return [];
  const hits = [
    ...drugIndex.filter((e) => e.key === q),
    ...drugIndex.filter((e) => e.key !== q && e.key.startsWith(q)),
    ...drugIndex.filter((e) => !e.key.startsWith(q) && e.key.includes(q)),
  ];
  return [...new Map(hits.map((e) => [e.drug.id, e.drug])).values()].slice(0, limit);
}

const concerns = (rule: IngredientRule, drug: Drug) =>
  rule.to.some((ref) => (ref.startsWith("d:") ? ref.slice(2) === drug.id : (drug.classes as string[]).includes(ref.slice(2))));

export const hasDrugRules = (drug: Drug) => ingredientRules.some((rule) => concerns(rule, drug));

/** What is on the box, after the pharmacist's corrections. */
export type Contents = { confirmed: string[]; possible: string[] };

export type Finding = {
  rule: IngredientRule;
  /** The ingredients that trigger the rule. */
  via: string[];
  confirmed: boolean;
  /** Dose is unknown or the rule applies only above a cited threshold. */
  doseConditional: boolean;
  /** The patient's medicines it applies to (empty when none were entered). */
  drugs: Drug[];
};

/** Interactions of these contents; with medicines entered, only the ones that concern them. */
export function findInteractions(list: Contents[], patient: Drug[] = []): Finding[] {
  const sure = new Set(list.flatMap((c) => c.confirmed));
  const maybe = new Set(list.flatMap((c) => c.possible).filter((id) => !sure.has(id)));
  const out: Finding[] = [];
  for (const rule of ingredientRules) {
    const certain = rule.ing.filter((id) => sure.has(id));
    const guessed = rule.ing.filter((id) => maybe.has(id));
    if (!certain.length && !guessed.length) continue;
    const hit = patient.filter((d) => concerns(rule, d));
    // Lab interference persists even when the selected medicines are unrelated.
    if (patient.length && !hit.length && rule.id !== "biotin-tests") continue;
    out.push({
      rule,
      via: certain.length ? certain : guessed,
      confirmed: certain.length > 0,
      doseConditional: Boolean(rule.dose),
      drugs: hit,
    });
  }
  return out.sort(
    (a, b) =>
      severityRank[a.rule.severity] - severityRank[b.rule.severity] ||
      Number(b.confirmed) - Number(a.confirmed) ||
      evidenceRank[a.rule.evidence] - evidenceRank[b.rule.evidence],
  );
}

/** Entered medicines for which nothing was found: not proof that they are safe together. */
export const withoutFinding = (patient: Drug[], found: Finding[]) => patient.filter((d) => !found.some((f) => f.drugs.some((x) => x.id === d.id)));

/** The same ingredient in more than one product: the doses add up. */
export function duplicates(list: Contents[]): string[] {
  const count = new Map<string, number>();
  for (const c of list) for (const id of new Set(c.confirmed)) if (!id.startsWith("~")) count.set(id, (count.get(id) ?? 0) + 1);
  return [...count].filter(([, n]) => n > 1).map(([id]) => id);
}

export const hasRules = (id: string) => ingredientRules.some((r) => r.ing.includes(id));
