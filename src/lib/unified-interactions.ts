import { ingredientRules, type IngredientRule } from "@/data/supplement-rules";
import { drugs, type Drug } from "@/data/interactions";
import { ingredients } from "@/lib/supplement-check";
import { checkAll, findDrug, normalize, parseQuery, type PairResult } from "@/lib/interactions";

/*
 * One counter search over drug–drug rules and the supplement / herbal ingredient rules.
 * Supplement names that are also in the drug list (magnesium, zinc, grapefruit)
 * match both; curcumin and melatonin are listed as drugs so they can be paired.
 */

const ingredientName = (id: string) => ingredients.find((i) => i.id === id);

const hay = (rule: IngredientRule) =>
  normalize(
    [
      rule.id,
      rule.drugs.en,
      rule.drugs.fa,
      ...rule.ing.flatMap((id) => {
        const ing = ingredientName(id);
        return ing ? [ing.en, ing.fa, ...(ing.aka ?? []), id] : [id];
      }),
    ].join(" "),
  );

const supplementHay = (rule: IngredientRule) =>
  normalize(
    rule.ing
      .flatMap((id) => {
        const ing = ingredientName(id);
        return ing ? [ing.en, ing.fa, ...(ing.aka ?? []), id] : [id];
      })
      .join(" "),
  );

const SUPPLEMENT_IDS = new Set(["curcumin", "melatonin", "magnesium", "zinc", "grapefruit", "calcium", "iron", "stjohns", "potassiumchloride"]);

export function matchSupplementRules(query: string, chosen: Drug[] = []): IngredientRule[] {
  const q = normalize(query);
  const names = chosen.flatMap((d) => [d.en, d.fa, d.id, ...(d.aliases ?? [])].map(normalize));
  const queryNamesSupplement = ingredientRules.some((rule) => {
    const name = supplementHay(rule);
    return q.length >= 3 && (name.includes(q) || rule.ing.some((id) => {
      const ing = ingredientName(id);
      return ing ? q.includes(normalize(ing.en)) || q.includes(normalize(ing.fa)) : false;
    }));
  });
  const chosenSupplement = chosen.some((d) => SUPPLEMENT_IDS.has(d.id));
  // A pair of ordinary medicines should not dump every warfarin–herb rule.
  if (chosen.length >= 2 && !queryNamesSupplement && !chosenSupplement) return [];
  const named = ingredients.filter((ing) => {
    const keys = [ing.en, ing.fa, ing.id, ...(ing.aka ?? [])].map(normalize).filter((k) => k.length >= 2);
    return q.length >= 2 && keys.some((k) => (` ${q} `).includes(` ${k} `) || k === q);
  });
  return ingredientRules.filter((rule) => {
    if (named.length && !rule.ing.some((id) => named.some((ing) => ing.id === id))) return false;
    const text = hay(rule);
    if (q.length >= 2 && text.includes(q)) return true;
    if (named.length) return chosen.length === 0 || chosen.some((d) => rule.to.some((ref) => (ref.startsWith("d:") ? ref.slice(2) === d.id : (d.classes as string[]).includes(ref.slice(2)))));
    return names.some((n) => n.length >= 2 && text.includes(n));
  });
}

export type UnifiedHit = {
  drugs: Drug[];
  unknown: string[];
  pairs: PairResult[];
  clear: [Drug, Drug][];
  supplements: IngredientRule[];
};

/** Free-text counter search: parse medicines, check pairs, and collect matching supplement rules. */
export function searchUnified(query: string): UnifiedHit {
  const parsed = parseQuery(query);
  const extra: Drug[] = [];
  if (parsed.found.length < 2) {
    for (const part of query.split(/\s+/).filter(Boolean)) {
      const drug = findDrug(part);
      if (drug && !parsed.found.some((d) => d.id === drug.id) && !extra.some((d) => d.id === drug.id)) extra.push(drug);
    }
    if (!parsed.found.length && !extra.length) {
      const one = findDrug(query);
      if (one) extra.push(one);
    }
  }
  const list = parsed.found.length >= 2 ? parsed.found : [...parsed.found, ...extra];
  const checked = list.length >= 2 ? checkAll(list) : { pairs: [] as PairResult[], clear: [] as [Drug, Drug][] };
  return {
    drugs: list,
    unknown: parsed.unknown,
    pairs: checked.pairs,
    clear: checked.clear,
    supplements: matchSupplementRules(query, list),
  };
}

export const drugKnown = (id: string) => drugs.some((d) => d.id === id);
