import { supplementRules, type SupplementRule } from "@/content/pharmacy-tools";
import { drugs, type Drug } from "@/data/interactions";
import { checkAll, findDrug, normalize, parseQuery, type PairResult } from "@/lib/interactions";

/*
 * One counter search over drug–drug rules and supplement / herbal rules.
 * Supplement names that are also in the drug list (magnesium, zinc, grapefruit)
 * match both; curcumin and melatonin are listed as drugs so they can be paired.
 */

const hay = (rule: SupplementRule) =>
  normalize([rule.supplement.en, rule.supplement.fa, rule.drugs.en, rule.drugs.fa, rule.id].join(" "));

const supplementHay = (rule: SupplementRule) => normalize([rule.supplement.en, rule.supplement.fa, rule.id].join(" "));

const SUPPLEMENT_IDS = new Set(["curcumin", "melatonin", "magnesium", "zinc", "grapefruit", "calcium", "iron", "stjohns", "potassiumchloride"]);

export function matchSupplementRules(query: string, chosen: Drug[] = []): SupplementRule[] {
  const q = normalize(query);
  const names = chosen.flatMap((d) => [d.en, d.fa, d.id, ...(d.aliases ?? [])].map(normalize));
  const queryNamesSupplement = supplementRules.some((rule) => {
    const name = supplementHay(rule);
    return q.length >= 3 && (name.includes(q) || q.includes(normalize(rule.supplement.en)) || q.includes(normalize(rule.supplement.fa)));
  });
  const chosenSupplement = chosen.some((d) => SUPPLEMENT_IDS.has(d.id));
  // A pair of ordinary medicines should not dump every warfarin–herb rule.
  if (chosen.length >= 2 && !queryNamesSupplement && !chosenSupplement) return [];
  return supplementRules.filter((rule) => {
    const text = hay(rule);
    if (q.length >= 2 && text.includes(q)) return true;
    return names.some((n) => n.length >= 2 && text.includes(n));
  });
}

export type UnifiedHit = {
  drugs: Drug[];
  unknown: string[];
  pairs: PairResult[];
  clear: [Drug, Drug][];
  supplements: SupplementRule[];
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
