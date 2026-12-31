/*
 * Supplements, natural and traditional products licensed in Iran, searched by the
 * brand on the box (Persian or English), the company, the IRC, or an ingredient
 * name / synonym. The table is compiled from the lists the Iran FDA publishes
 * (see `about` in the data file). Server only: the table is about 2 MB and stays off the page.
 */

import data from "@/data/supplement-brands.json";
import names from "@/data/supplement-ingredients.json";
import type { BrandBasis, BrandProduct } from "./supplement-check";

type Row = [string, string, string, number, number, number, number, number, string, string, number, string];
type IngredientName = { id: string; en: string; fa: string; aka?: string[] };

const BASIS: BrandBasis[] = ["listed", "samename", "group", "name", "broad", "none"];
const KIND = ["supplement", "natural", "traditional"] as const;
const LICENCE = ["", "domestic", "licence", "import"] as const;
const ingredients = names as IngredientName[];

/** Lower case, Arabic letters and digits unified, joiners and marks removed, one letter for ژ/ج and ث/س as brands vary. */
export function foldBrand(s: string): string {
  return s
    .toLowerCase()
    .replace(/[يى]/g, "ی")
    .replace(/ك/g, "ک")
    .replace(/[أإآ]/g, "ا")
    .replace(/[ۀة]/g, "ه")
    .replace(/ژ/g, "ج")
    .replace(/ث/g, "س")
    .replace(/ئ/g, "ی")
    .replace(/ؤ/g, "و")
    .replace(/[ً-ْٰ]/g, "")
    .replace(/[۰-۹]/g, (d) => String("۰۱۲۳۴۵۶۷۸۹".indexOf(d)))
    .replace(/[٠-٩]/g, (d) => String("٠١٢٣٤٥٦٧٨٩".indexOf(d)))
    .replace(/[^a-z0-9؀-ۿ]+/g, " ")
    .trim();
}
const squeeze = (s: string) => s.replace(/ /g, "");
const tokensOf = (s: string) => foldBrand(s).split(" ").filter(Boolean);

const EXTRA_ALIAS: Record<string, string[]> = {
  iron: ["iron", "آهن", "آیرون", "ایرون"],
  zinc: ["zinc", "زینک", "روی"],
  calcium: ["calcium", "کلسیم"],
  magnesium: ["magnesium", "منیزیم"],
  potassium: ["potassium", "پتاسیم"],
  sjw: ["hypericum", "هایپریکوم", "علف چای", "گل راعی", "st john wort", "st johns wort"],
  garlic: ["garlic", "سیر"],
  grapefruit: ["grapefruit", "گریپ فروت", "گریپفروت"],
  vite: ["vitamin e", "ویتامین e"],
  vitk: ["vitamin k", "ویتامین k"],
  vitd: ["vitamin d", "ویتامین d"],
  vitc: ["vitamin c", "ویتامین c", "ویتامین ث"],
};

function aliasesOf(ing: IngredientName): string[] {
  const extra = EXTRA_ALIAS[ing.id] ?? [];
  return [...new Set([ing.en, ing.fa, ...(ing.aka ?? []), ...extra].map(foldBrand).filter(Boolean))];
}

const NEGATORS = ["without", "no", "free of", "free from", "بدون", "فاقد"];

/** Ingredient ids whose names are negated on the box (without iron, iron-free, بدون آهن). */
export function negatedIngredients(en: string, fa: string): string[] {
  const text = ` ${foldBrand(`${en} ${fa}`)} `;
  const hit: string[] = [];
  for (const ing of ingredients) {
    for (const alias of aliasesOf(ing)) {
      if (alias.length < 2) continue;
      const escaped = alias.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
      const negated =
        NEGATORS.some((n) => text.includes(` ${n} ${alias} `) || text.includes(` ${n} ${alias}`)) ||
        text.includes(` ${alias} free `) ||
        new RegExp(`(?:^| )${escaped} free(?: |$)`).test(text);
      if (negated) {
        hit.push(ing.id);
        break;
      }
    }
  }
  return hit;
}

const VERIFY_NAME = [
  /sanostol omega/i,
  /سانستول امگا/,
  /feroglobin b12/i,
  /فروگلوبین ب\s*12/,
  /sanostol plus zinc/i,
  /سانستول پلاس زینک/,
  /sanostol energy/i,
  /سانستول انرژی/,
  /fefol spansule/i,
  /ففول اسپانسول/,
  /^cardiotonic$/i,
  /^cardiatonic$/i,
  /^garcin$/i,
  /^herbalife$/i,
  /immune system biotix/i,
  /^mycocin$/i,
  /^stragol$/i,
  /^strauss$/i,
  /^strauss heart$/i,
  /vitamin house sawpalmetto complex/i,
];

export function needsVerification(en: string, fa: string): boolean {
  return VERIFY_NAME.some((re) => re.test(en) || re.test(fa));
}

type Entry = { row: Row; id: number; en: string; fa: string; spoken: string; company: string; hay: string; tight: string; tokens: Set<string>; ingredients: string[]; possible: string[] };
let built: { entries: Entry[]; irc: Map<string, number>; companies: string[] } | undefined;

function table() {
  if (built) return built;
  const rows = data.rows as unknown as Row[];
  const companies = data.companies as string[];
  const irc = new Map<string, number>();
  const entries = rows.map((row, id): Entry => {
    const en = foldBrand(row[0]);
    const fa = foldBrand(row[1] || row[2]);
    const spoken = foldBrand(row[2] || "");
    const company = foldBrand(companies[row[3]] ?? "");
    for (const code of row[11].split(" ")) if (code) irc.set(code, id);
    const hay = ` ${en} | ${fa} | ${spoken} | ${company} `;
    return {
      row,
      id,
      en,
      fa,
      spoken,
      company,
      hay,
      tight: `${squeeze(en)}|${squeeze(fa)}|${squeeze(spoken)}`,
      tokens: new Set([...tokensOf(row[0]), ...tokensOf(row[1] || row[2]), ...tokensOf(row[2] || ""), ...tokensOf(companies[row[3]] ?? "")]),
      ingredients: row[8] ? row[8].split(";") : [],
      possible: row[9] ? row[9].split(";") : [],
    };
  });
  built = { entries, irc, companies };
  return built;
}

function tokenHit(tokens: Set<string>, word: string): boolean {
  if (tokens.has(word)) return true;
  if (word.length >= 4) {
    for (const token of tokens) if (token.startsWith(word)) return true;
  }
  return false;
}

function ingredientHits(q: string): Set<string> {
  const words = q.split(" ").filter(Boolean);
  const ids = new Set<string>();
  if (!words.length) return ids;
  for (const ing of ingredients) {
    const bag = new Set(aliasesOf(ing).flatMap((a) => a.split(" ").filter(Boolean)));
    if (words.every((w) => tokenHit(bag, w) || [...bag].some((alias) => alias === q || (q.length >= 4 && alias.startsWith(q))))) ids.add(ing.id);
  }
  return ids;
}

function product({ row, id }: Entry, companies: string[], matchedIrc?: string): BrandProduct {
  const codes = row[11].split(" ").filter(Boolean);
  const basis = BASIS[row[7]];
  const ingredientsOnBox = row[8] ? row[8].split(";") : [];
  const possible = row[9] ? row[9].split(";") : [];
  const en = foldBrand(row[0]);
  const fa = foldBrand(row[1] || row[2]);
  // Inferred rows can mistake the end of اکسیر or بواسیر for سیر (garlic).
  // Keep a possible alert pending label verification, without changing listed formulas.
  if (
    (basis === "name" || basis === "group") &&
    ingredientsOnBox.includes("garlic") &&
    fa.includes("سیر") &&
    !/(?:^|[^\p{L}])سیر(?!\p{L})/u.test(fa) &&
    !/garlic|allium sativum/.test(en)
  ) {
    ingredientsOnBox.splice(ingredientsOnBox.indexOf("garlic"), 1);
    if (!possible.includes("garlic")) possible.push("garlic");
  }
  for (const gone of negatedIngredients(row[0], `${row[1]} ${row[2]}`)) {
    const at = ingredientsOnBox.indexOf(gone);
    if (at >= 0) ingredientsOnBox.splice(at, 1);
    const maybe = possible.indexOf(gone);
    if (maybe >= 0) possible.splice(maybe, 1);
  }
  return {
    id,
    en: row[0],
    fa: row[1],
    company: companies[row[3]],
    kind: KIND[row[4]],
    licence: LICENCE[row[5]],
    active: row[6] === 1,
    basis,
    // An exact IRC identifies a product, not the composition of a different
    // product of the same name. Preserve all inferred ingredients as possible.
    ingredients: basis === "samename" ? [] : ingredientsOnBox,
    possible: basis === "samename" ? [...new Set([...ingredientsOnBox, ...possible])] : possible,
    topical: row[10] === 1,
    irc: matchedIrc ?? codes[0] ?? "",
    packs: codes.length,
    verify: needsVerification(row[0], `${row[1]} ${row[2]}`),
  };
}

/** Share of three-letter pieces two names have in common, for a misspelt name. */
function likeness(a: string, b: string): number {
  const grams = (s: string) => new Set(Array.from({ length: Math.max(1, s.length - 1) }, (_, i) => s.slice(i, i + 2)));
  const x = grams(a);
  const y = grams(b);
  let same = 0;
  for (const g of x) if (y.has(g)) same++;
  return (2 * same) / (x.size + y.size);
}

export type BrandSearch = { term: string; total: number; approximate: boolean; products: BrandProduct[] };

export function searchBrands(raw: string, limit = 40): BrandSearch {
  const term = raw.trim().slice(0, 80);
  const { entries, irc, companies } = table();
  const q = foldBrand(term);
  const code = squeeze(q);
  if (/^\d{16}$/.test(code)) {
    const at = irc.get(code);
    return { term, total: at === undefined ? 0 : 1, approximate: false, products: at === undefined ? [] : [product(entries[at], companies, code)] };
  }
  if (code.length < 2) return { term, total: 0, approximate: false, products: [] };

  const words = q.split(" ").filter(Boolean);
  const tight = squeeze(q);
  const byIngredient = ingredientHits(q);
  const scored: [number, Entry][] = [];
  for (const e of entries) {
    const allTokens = words.every((w) => tokenHit(e.tokens, w));
    const joined = tight.length >= 4 && e.tight.includes(tight);
    const ingredientMatch = byIngredient.size > 0 && [...byIngredient].some((id) => e.ingredients.includes(id));
    if (!allTokens && !joined && !ingredientMatch) continue;
    let score = 0;
    if (e.en === q || e.fa === q) score = 100;
    else if (e.en.startsWith(`${q} `) || e.fa.startsWith(`${q} `)) score = 80;
    else if (e.en.startsWith(q) || e.fa.startsWith(q) || e.tight.startsWith(tight) || e.tight.includes(`|${tight}`)) score = 60;
    else if (allTokens) score = 50;
    else if (joined) score = 40;
    else if (ingredientMatch && [...byIngredient].some((id) => e.ingredients.includes(id))) score = 35;
    else if (ingredientMatch) score = 20;
    else score = 10;
    if (e.row[6]) score += 5;
    if (e.row[7] < 4) score += 2;
    scored.push([score - Math.min(4, (e.en || e.fa).length / 40), e]);
  }
  if (scored.length) {
    scored.sort((a, b) => b[0] - a[0] || a[1].id - b[1].id);
    return { term, total: scored.length, approximate: false, products: scored.slice(0, limit).map(([, e]) => product(e, companies)) };
  }
  if (tight.length < 4) return { term, total: 0, approximate: false, products: [] };
  const near = entries
    .map((e): [number, Entry] => {
      const [en, fa] = e.tight.split("|");
      return [Math.max(likeness(tight, en), likeness(tight, fa)), e];
    })
    .filter(([s]) => s >= 0.6)
    .sort((a, b) => b[0] - a[0])
    .slice(0, 8);
  return { term, total: near.length, approximate: near.length > 0, products: near.map(([, e]) => product(e, companies)) };
}

export const brandCount = () => table().entries.length;

/** Active products recorded with an ingredient: how many, and a few different names, listed compositions first. */
export function brandsWith(id: string, limit: number): { total: number; names: { en: string; fa: string }[] } {
  const { entries } = table();
  const hits = entries.filter((e) => e.row[6] === 1 && e.row[10] !== 1 && BASIS[e.row[7]] !== "samename" && e.ingredients.includes(id) && !negatedIngredients(e.row[0], e.row[1]).includes(id));
  const names = new Map<string, { en: string; fa: string }>();
  for (const e of [...hits].sort((a, b) => a.row[7] - b.row[7] || a.en.length - b.en.length)) {
    if (names.size >= limit) break;
    // Long registry names are descriptions rather than brands.
    const readable = /^[\p{L}\p{N} .‌-]{3,24}$/u.test(e.row[1]) && (e.row[1].match(/\p{L}/gu)?.length ?? 0) >= 3;
    if (readable && e.en.length <= 28 && !names.has(e.fa)) names.set(e.fa, { en: e.row[0], fa: e.row[1] });
  }
  return { total: hits.length, names: [...names.values()] };
}
