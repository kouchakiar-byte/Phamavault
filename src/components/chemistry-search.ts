import { lessons } from "./chemistry-models";

type Model = (typeof lessons)[number];

export const chemistryFormula = (m: Model) => m.formula.replace(/\d/g, n => "₀₁₂₃₄₅₆₇₈₉"[Number(n)]);

export function normalizeChemistrySearch(value: string) {
  return value.toLowerCase()
    .replace(/[\u0660-\u0669]/g, char => String(char.charCodeAt(0) - 0x0660))
    .replace(/[\u06f0-\u06f9]/g, char => String(char.charCodeAt(0) - 0x06f0))
    .replace(/ي/g, "ی").replace(/ك/g, "ک").replace(/آ/g, "ا")
    // Ignore copied CAS separators and the bidi formatting often used for RTL text.
    .replace(/[\s\u200c\u061c\u200e\u200f\u202a-\u202e\u2066-\u2069\-\u058a\u05be\u1400\u1806\u2010-\u2015\u2212\u2e17\u2e1a\u2e3a-\u2e3b\u2e40\u2e5d\u301c\u3030\u30a0\ufe31-\ufe32\ufe58\ufe63\uff0d\u{10ead}]/gu, "");
}

export function matchingChemistryLessons(query: string) {
  const normalized = normalizeChemistrySearch(query);
  return lessons.flatMap((m, i) => {
    const aliases = [m.name.fa, m.name.en, m.cas, m.formula, chemistryFormula(m), ...m.groups.flatMap(g => [g.en, g.fa])];
    if (i === 3) aliases.push("Acetaminophen", "پاراستامول");
    if (i === 0) aliases.push("Acetylsalicylic acid", "استیل سالیسیلیک اسید");
    if (i === 6) aliases.push("Niacinamide", "نیاسینامید");
    return aliases.some(a => normalizeChemistrySearch(a).includes(normalized)) ? [i] : [];
  });
}
