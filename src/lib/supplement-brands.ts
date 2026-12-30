/*
 * Supplements, natural and traditional products licensed in Iran, searched by the
 * brand on the box (Persian or English), the company or the IRC. The table is
 * compiled from the lists the Iran FDA publishes (see `about` in the data file).
 * Server only: the table is about 2 MB and stays off the page.
 */

import data from "@/data/supplement-brands.json";
import type { BrandBasis, BrandProduct } from "./supplement-check";

type Row = [string, string, string, number, number, number, number, number, string, string, number, string];

const BASIS: BrandBasis[] = ["listed", "samename", "group", "name", "broad", "none"];
const KIND = ["supplement", "natural", "traditional"] as const;
const LICENCE = ["", "domestic", "licence", "import"] as const;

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

type Entry = { row: Row; id: number; en: string; fa: string; hay: string; tight: string };
let built: { entries: Entry[]; irc: Map<string, number>; companies: string[] } | undefined;

function table() {
  if (built) return built;
  const rows = data.rows as unknown as Row[];
  const companies = data.companies as string[];
  const irc = new Map<string, number>();
  const entries = rows.map((row, id): Entry => {
    const en = foldBrand(row[0]);
    const fa = foldBrand(row[1] || row[2]);
    for (const code of row[11].split(" ")) if (code) irc.set(code, id);
    return { row, id, en, fa, hay: ` ${en} | ${fa} | ${foldBrand(companies[row[3]])} `, tight: `${squeeze(en)}|${squeeze(fa)}` };
  });
  built = { entries, irc, companies };
  return built;
}

function product({ row, id, en, fa }: Entry, companies: string[], matchedIrc?: string): BrandProduct {
  const codes = row[11].split(" ").filter(Boolean);
  const basis = BASIS[row[7]];
  const ingredients = row[8] ? row[8].split(";") : [];
  const possible = row[9] ? row[9].split(";") : [];
  // Inferred rows can mistake the end of اکسیر or بواسیر for سیر (garlic).
  // Keep a possible alert pending label verification, without changing listed formulas.
  if (
    (basis === "name" || basis === "group") &&
    ingredients.includes("garlic") &&
    fa.includes("سیر") &&
    !/(?:^|[^\p{L}])سیر(?!\p{L})/u.test(fa) &&
    !/garlic|allium sativum/.test(en)
  ) {
    ingredients.splice(ingredients.indexOf("garlic"), 1);
    if (!possible.includes("garlic")) possible.push("garlic");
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
    ingredients,
    possible,
    topical: row[10] === 1,
    irc: matchedIrc ?? codes[0] ?? "",
    packs: codes.length,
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

  const words = q.split(" ");
  const tight = squeeze(q);
  const scored: [number, Entry][] = [];
  for (const e of entries) {
    const all = words.every((w) => e.hay.includes(w.length < 3 ? ` ${w} ` : w));
    const joined = tight.length >= 4 && e.tight.includes(tight);
    if (!all && !joined) continue;
    let score = 0;
    if (e.en === q || e.fa === q) score = 100;
    else if (e.en.startsWith(`${q} `) || e.fa.startsWith(`${q} `)) score = 80;
    else if (e.en.startsWith(q) || e.fa.startsWith(q) || e.tight.startsWith(tight) || e.tight.includes(`|${tight}`)) score = 60;
    else if (` ${e.en} ${e.fa} `.includes(` ${q} `)) score = 50;
    else if (joined || `${e.en} ${e.fa}`.includes(q)) score = 40;
    else if (words.every((w) => e.en.includes(w) || e.fa.includes(w))) score = 30;
    else score = 10; // matched through the company name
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
