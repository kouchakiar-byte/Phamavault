import { normalizeAi } from "./rank.ts";

/**
 * Drug-name matching. A stored synonym is often the salt ("متفورمین هیدروکلراید",
 * "Amoxicillin trihydrate"). The base name still has to match a short question.
 */

const SALT_SOURCE = [
  "dihydrochloride",
  "hydrochloride",
  "hydrobromide",
  "trihydrate",
  "monohydrate",
  "dihydrate",
  "hemihydrate",
  "besylate",
  "mesylate",
  "tartrate",
  "fumarate",
  "maleate",
  "citrate",
  "acetate",
  "succinate",
  "phosphate",
  "sulphate",
  "sulfate",
  "sodium",
  "potassium",
  "calcium",
  "magnesium",
  "hcl",
  "هیدروکلراید",
  "تری‌هیدرات",
  "تری هیدرات",
  "مونوهیدرات",
  "مونو هیدرات",
  "دی‌هیدرات",
  "دی هیدرات",
  "سدیم",
  "پتاسیم",
  "کلسیم",
  "منیزیم",
  "سولفات",
  "فسفات",
  "مالئات",
  "فومارات",
  "تارتارات",
  "سیترات",
  "استات",
];

const SALTS = [...new Set(SALT_SOURCE.map((word) => normalizeAi(word)).filter((word) => word.length >= 2))].sort((a, b) => b.length - a.length);

function isWordChar(ch: string | undefined): boolean {
  return Boolean(ch && /[\p{L}\p{N}]/u.test(ch));
}

/** First index of needle as a whole phrase, or -1. */
export function phraseIndex(hay: string, needle: string): number {
  if (!needle) return -1;
  let from = 0;
  while (from <= hay.length) {
    const index = hay.indexOf(needle, from);
    if (index < 0) return -1;
    const before = index === 0 || !isWordChar(hay[index - 1]);
    const afterAt = index + needle.length;
    const after = afterAt >= hay.length || !isWordChar(hay[afterAt]);
    if (before && after) return index;
    from = index + 1;
  }
  return -1;
}

export function containsPhrase(hay: string, needle: string): boolean {
  return phraseIndex(hay, needle) >= 0;
}

/** The alias, then the same name with trailing salt or hydrate words removed. */
export function nameBases(alias: string): string[] {
  let current = normalizeAi(alias);
  const out: string[] = [];
  const push = (value: string) => {
    if (value.length >= 4 && !out.includes(value)) out.push(value);
  };
  push(current);
  for (let guard = 0; guard < 4; guard++) {
    const salt = SALTS.find((item) => current.endsWith(` ${item}`) && current.length > item.length + 5);
    if (!salt) break;
    current = current.slice(0, -(salt.length + 1)).trim();
    push(current);
  }
  return out;
}
