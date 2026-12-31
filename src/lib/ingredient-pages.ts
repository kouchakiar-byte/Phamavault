import { findInteractions, hasRules, ingredients, type Finding, type Ingredient } from "./supplement-check";

/*
 * One public page per supplement or herbal ingredient that has interaction rules, at
 * /supplement-interactions/<slug>: what people search for ("turmeric with warfarin").
 * The slug comes from the English name and must stay the same once published.
 */

/** The name without its bracketed synonym: "Turmeric / curcumin" stays, "Kelp (…)" becomes "Kelp". */
export const shortName = (name: string) => name.replace(/\s*\([^)]*\)/g, "").replace(/\s{2,}/g, " ").trim();

export const ingredientSlug = (i: Ingredient) =>
  shortName(i.en)
    .toLowerCase()
    .replace(/['’]/g, "")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-|-$/g, "");

export type IngredientPage = { ingredient: Ingredient; slug: string; findings: Finding[] };

export const ingredientPages: IngredientPage[] = ingredients
  .filter((i) => hasRules(i.id))
  .map((ingredient) => ({ ingredient, slug: ingredientSlug(ingredient), findings: findInteractions([{ confirmed: [ingredient.id], possible: [] }]) }));

export const ingredientPage = (slug: string) => ingredientPages.find((p) => p.slug === slug);

/** Pages that share a medicine group with this one, closest first, for the "see also" links. */
export function relatedPages(page: IngredientPage, limit = 8): IngredientPage[] {
  const own = new Set(page.findings.flatMap((f) => f.rule.to));
  return ingredientPages
    .filter((p) => p.slug !== page.slug)
    .map((p) => ({ p, score: p.findings.filter((f) => f.rule.to.some((ref) => own.has(ref))).length }))
    .filter((x) => x.score > 0)
    .sort((a, b) => b.score - a.score)
    .slice(0, limit)
    .map((x) => x.p);
}
