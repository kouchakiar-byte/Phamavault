/*
 * Folding and query expansion for the licensed-product snapshot. No database
 * and no catalogue import, so the tests can load it on their own.
 */

/** Lower case, Arabic ي/ك as Persian ی/ک, Persian digits as Latin, no ZWNJ. */
export const foldName = (s: string) =>
  s
    .replace(/[۰-۹]/g, (d) => String("۰۱۲۳۴۵۶۷۸۹".indexOf(d)))
    .replace(/[٠-٩]/g, (d) => String("٠١٢٣٤٥٦٧٨٩".indexOf(d)))
    .toLowerCase()
    .replace(/ي/g, "ی")
    .replace(/ك/g, "ک")
    .replace(/[‌‎‏]/g, " ")
    .replace(/\s+/g, " ")
    .trim();

/** A LIKE pattern that matches the token anywhere, with % and _ taken literally. */
export function likeContains(token: string): string {
  return `%${token.replace(/[\\%_]/g, (ch) => `\\${ch}`)}%`;
}

const MAX_EXPANSIONS = 32;

/**
 * A search word plus every known name it starts, each with its other spellings.
 * `spell("epinephrine")` includes "adrenaline", so "epi" reaches both.
 */
export function expandNames(token: string, names: readonly string[], spell: (name: string) => readonly string[]): string[] {
  const word = foldName(token);
  if (word.length < 3) return [];
  const out = new Set<string>(spell(word));
  for (const name of names) {
    if (out.size >= MAX_EXPANSIONS) break;
    if (name.length <= word.length || !name.startsWith(word)) continue;
    for (const spelling of spell(name)) {
      out.add(foldName(spelling));
      if (out.size >= MAX_EXPANSIONS) break;
    }
  }
  return [...out];
}

/** Up to five words. Words under 3 characters are dropped. */
export function expandWords(raw: string, names: readonly string[], spell: (name: string) => readonly string[]): string[][] {
  return foldName(raw)
    .split(" ")
    .filter((word) => word.length >= 3)
    .slice(0, 5)
    .map((word) => expandNames(word, names, spell));
}
