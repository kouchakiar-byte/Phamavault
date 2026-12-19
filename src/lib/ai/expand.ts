import { containsPhrase } from "./names.ts";
import { normalizeAi } from "./rank.ts";

export type PhraseGroup = { phrases: string[] };

/** Adds the other-language name of a drug or a technical term the question already uses. */
export function expandAgainst(query: string, known: PhraseGroup[]): string {
  const hay = normalizeAi(query);
  if (hay.length < 2) return query;
  const extra: string[] = [];
  let budget = 480;
  for (const group of known) {
    if (!group.phrases.some((phrase) => phrase.length >= 3 && containsPhrase(hay, phrase))) continue;
    const latin = group.phrases.filter((phrase) => /[a-z]/i.test(phrase)).sort((a, b) => b.length - a.length)[0];
    const persian = group.phrases.filter((phrase) => /[\u0600-\u06FF]/.test(phrase)).sort((a, b) => b.length - a.length)[0];
    for (const phrase of [latin, persian]) {
      if (!phrase || phrase.length + 1 > budget) continue;
      if (containsPhrase(hay, phrase) || extra.some((item) => item === phrase)) continue;
      extra.push(phrase);
      budget -= phrase.length + 1;
    }
    if (budget < 16) break;
  }
  return extra.length ? `${query}\n${extra.join(" ")}` : query;
}
