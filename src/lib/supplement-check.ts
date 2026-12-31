import { drugs, type Drug } from "@/data/interactions";
import names from "@/data/supplement-ingredients.json";
import { extraDrugs, ingredientRules, type IngredientRule, type SupplementSeverity } from "@/data/supplement-rules";
import { normalize } from "./interactions";
import { bi } from "@/i18n/bi";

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

export type MedicineRoute = "unknown" | "oral" | "ophthalmic" | "other";
export type SelectedMedicine = Drug & { route?: MedicineRoute };
export type RouteStatus = "applies" | "unconfirmed" | "not-applicable";

/** Also guard against cached/legacy API payloads that supplied same-name ingredients as recorded. */
export function initialContents(product: BrandProduct): Contents {
  return product.basis === "samename"
    ? { confirmed: [], possible: [...new Set([...product.ingredients, ...product.possible])] }
    : { confirmed: [...product.ingredients], possible: [...product.possible] };
}

/** Promote one ingredient only after the user explicitly checks it on the actual package. */
export function confirmIngredient(contents: Contents, id: string): Contents {
  return { confirmed: [...new Set([...contents.confirmed, id])], possible: contents.possible.filter((i) => i !== id) };
}

function routeStatus(rule: IngredientRule, medicine?: SelectedMedicine): RouteStatus {
  if (!rule.oralOnly || medicine?.route === "oral") return "applies";
  if (medicine?.route === "ophthalmic" || medicine?.route === "other") return "not-applicable";
  return "unconfirmed";
}

export type Finding = {
  rule: IngredientRule;
  /** The ingredients that trigger the rule. */
  via: string[];
  /** Confirmed ingredient AND applicable route, not clinical proof. */
  confirmed: boolean;
  ingredientConfirmed: boolean;
  routeStatus: RouteStatus;
  /** Dose is unknown or the rule applies only above a cited threshold. */
  doseConditional: boolean;
  /** The patient's medicines it applies to (empty when none were entered). */
  drugs: SelectedMedicine[];
};

/** Interactions of these contents; with medicines entered, only the ones that concern them. */
export function findInteractions(list: Contents[], patient: SelectedMedicine[] = []): Finding[] {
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
    // Do not bundle a confirmed oral formulation with unknown or non-oral
    // formulations of other medicines targeted by a class-wide rule.
    const groups: { status: RouteStatus; medicines: SelectedMedicine[] }[] = hit.length
      ? (["applies", "unconfirmed", "not-applicable"] as const)
        .map((status) => ({ status, medicines: hit.filter((d) => routeStatus(rule, d) === status) }))
        .filter((g) => g.medicines.length > 0)
      : [{ status: routeStatus(rule), medicines: [] }];
    for (const { status, medicines } of groups) out.push({
      rule,
      via: certain.length ? certain : guessed,
      confirmed: certain.length > 0 && status === "applies",
      ingredientConfirmed: certain.length > 0,
      routeStatus: status,
      doseConditional: Boolean(rule.dose),
      drugs: medicines,
    });
  }
  return out.sort(
    (a, b) =>
      Number(a.routeStatus === "not-applicable") - Number(b.routeStatus === "not-applicable") ||
      severityRank[a.rule.severity] - severityRank[b.rule.severity] ||
      Number(b.confirmed) - Number(a.confirmed) ||
      evidenceRank[a.rule.evidence] - evidenceRank[b.rule.evidence],
  );
}

/** For uncertain/other routes, do not present an oral timing as patient-specific advice. */
export function findingAction(finding: Finding) {
  if (finding.routeStatus === "applies") return finding.rule.action;
  return finding.routeStatus === "unconfirmed"
    ? bi(
      "Check whether the medicine is oral and verify its label with a pharmacist before applying any interval. Do not change treatment on this warning alone.",
      "پیش از رعایت هر فاصله زمانی، خوراکی بودن دارو و برچسب آن را با داروساز بررسی کنید. صرفاً بر اساس این هشدار درمان را تغییر ندهید.",
    )
    : bi(
      "Do not apply this oral-form timing rule to the selected non-oral route. This is not proof that the combination is safe; check the actual formulation and other risks with a pharmacist.",
      "این فاصله زمانی مربوط به شکل خوراکی را برای راه مصرف غیرخوراکی انتخاب‌شده به کار نبرید. این به معنی ایمن بودن مصرف هم‌زمان نیست؛ شکل دارو و سایر خطرات را با داروساز بررسی کنید.",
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
