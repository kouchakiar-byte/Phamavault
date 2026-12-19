import { excipients, rawMaterials } from "@/data";
import { expandAgainst } from "./expand.ts";
import { nameBases } from "./names.ts";
import { normalizeAi } from "./rank.ts";

/**
 * Bilingual aliases for retrieval. A Persian drug name should still find the
 * English monograph, and a Persian process word should still find the English heading.
 * These phrases are search text only. They are not shown to the reader.
 */

type Group = { phrases: string[] };

const TECHNICAL: string[][] = [
  ["tablet", "قرص"],
  ["capsule", "کپسول"],
  ["granulation", "گرانولاسیون", "گرانول‌سازی"],
  ["wet granulation", "گرانولاسیون مرطوب", "گرانول‌سازی مرطوب"],
  ["direct compression", "پرس مستقیم", "فشرده‌سازی مستقیم"],
  ["dry granulation", "گرانولاسیون خشک"],
  ["coating", "film coat", "film-coated", "روکش", "فیلم کوت"],
  ["dissolution", "انحلال"],
  ["disintegration", "disintegrant", "superdisintegrant"],
  ["stability", "پایداری"],
  ["impurity", "ناخالصی"],
  ["validation", "صحه‌گذاری", "صحه گذاری"],
  ["hardness", "breaking force", "سختی"],
  ["friability", "فریابیلیتی"],
  ["content uniformity", "یکنواختی محتوا"],
  ["capping", "کپینگ"],
  ["lamination", "لامیناسیون"],
  ["sticking", "استیکینگ"],
  ["picking", "پیکینگ"],
  ["croscarmellose", "کراس کارملوز", "کروسکارملوز"],
  ["magnesium stearate", "منیزیم استئارات", "استئارات منیزیم"],
  ["povidone", "پوویدون"],
  ["lactose", "لاکتوز"],
  ["microcrystalline cellulose", "سلولز میکروکریستالین", "MCC"],
  ["binder", "بایندر"],
  ["lubricant", "لوبیکانت"],
  ["glidant", "گلایدنت"],
];

let cached: Group[] | null = null;

function phrasesOf(aliases: string[]): string[] {
  const phrases = new Set<string>();
  for (const alias of aliases) {
    const norm = normalizeAi(alias);
    if (norm.length >= 3) phrases.add(norm);
    for (const base of nameBases(alias)) phrases.add(base);
  }
  return [...phrases];
}

function groups(): Group[] {
  if (cached) return cached;
  const built: Group[] = [];
  const items = [
    ...rawMaterials.items.map((item) => [item.name, item.synonyms ?? ""]),
    ...excipients.items.map((item) => [item.name, item.synonyms ?? ""]),
  ];
  for (const [name, synonyms] of items) {
    const phrases = phrasesOf([name, ...synonyms.split(",")]);
    if (phrases.length) built.push({ phrases });
  }
  for (const row of TECHNICAL) {
    const phrases = phrasesOf(row);
    if (phrases.length >= 2) built.push({ phrases });
  }
  cached = built;
  return built;
}

export function expandQuery(query: string): string {
  return expandAgainst(query, groups());
}
